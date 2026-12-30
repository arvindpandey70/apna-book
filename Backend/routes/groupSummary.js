const express = require('express');
const router = express.Router();
const pool = require('../db');




router.get("/api/group", async (req, res) => {
  try {

    const { company_id, owner_type, owner_id, ledgerIds, fromDate, toDate } = req.query;


    if (!company_id || !ledgerIds) {
      return res.status(400).json({
        success: false,
        message: "Missing Query Params",
      });
    }

    const idArray = ledgerIds
      .split(",")
      .map(id => Number(id))
      .filter(id => !isNaN(id));

    if (!idArray.length) {
      return res.json({
        success: true,
        data: {},
      });
    }

    // Optional period filter (YYYY-MM-DD)
    const from = fromDate ? String(fromDate).slice(0, 10) : null;
    const to = toDate ? String(toDate).slice(0, 10) : null;
    const dateSql = (alias) => {
      let sql = "";
      const params = [];
      if (from) {
        sql += ` AND ${alias}.date >= ?`;
        params.push(from);
      }
      if (to) {
        sql += ` AND ${alias}.date <= ?`;
        params.push(to);
      }
      return { sql, params };
    };
    const pvDate = dateSql("pv");
    const svDate = dateSql("sv");
    const vmDate = dateSql("vm");
    const pack = (base, datePart) => [...base, ...datePart.params];

    // 0️⃣ Resolve GST ledgers and calculate tax debits/credits accurately
    const [targetLedgers] = await pool.query(
      `SELECT id, name, group_id FROM ledgers WHERE id IN (?)`,
      [idArray]
    );

    const cgstRateMap = {};
    const sgstRateMap = {};
    const igstRateMap = {};

    targetLedgers.forEach((l) => {
      const name = String(l.name || "").toLowerCase();
      const pctMatch = name.match(/(\d+(\.\d+)?)/);
      const rate = pctMatch ? parseFloat(pctMatch[1]) : null;

      const isCgst = name.includes("cgst") || l.group_id === -117;
      const isSgst = name.includes("sgst") || name.includes("utgst") || l.group_id === -118;
      const isIgst = name.includes("igst") || l.group_id === -116;

      if (rate !== null) {
        if (isCgst) cgstRateMap[rate] = l.id;
        else if (isSgst) sgstRateMap[rate] = l.id;
        else if (isIgst) igstRateMap[rate] = l.id;
      }
    });

    // Calculate Purchase Tax (Debit)
    const [pTaxItems] = await pool.query(
      `SELECT pvi.amount, pvi.cgstRate, pvi.sgstRate, pvi.igstRate
       FROM purchase_voucher_items pvi
       JOIN purchase_vouchers pv ON pvi.voucherId = pv.id
       WHERE pv.company_id = ? AND pv.owner_type = ? AND pv.owner_id = ?
         AND pv.mode != 'accounting-invoice'${pvDate.sql}`,
      pack([company_id, owner_type, owner_id], pvDate)
    );

    const taxData = {};
    pTaxItems.forEach((item) => {
      const amt = parseFloat(item.amount) || 0;
      const cRate = parseFloat(item.cgstRate) || 0;
      const sRate = parseFloat(item.sgstRate) || 0;
      const iRate = parseFloat(item.igstRate) || 0;

      if (cRate > 0) {
        const lid = cRate > 40 && idArray.includes(Number(cRate)) ? Number(cRate) : cgstRateMap[cRate];
        if (lid) {
          taxData[lid] = taxData[lid] || { debit: 0, credit: 0 };
          taxData[lid].debit += Math.round((amt * cRate / 100) * 100) / 100;
        }
      }
      if (sRate > 0) {
        const lid = sRate > 40 && idArray.includes(Number(sRate)) ? Number(sRate) : sgstRateMap[sRate];
        if (lid) {
          taxData[lid] = taxData[lid] || { debit: 0, credit: 0 };
          taxData[lid].debit += Math.round((amt * sRate / 100) * 100) / 100;
        }
      }
      if (iRate > 0) {
        const lid = iRate > 40 && idArray.includes(Number(iRate)) ? Number(iRate) : igstRateMap[iRate];
        if (lid) {
          taxData[lid] = taxData[lid] || { debit: 0, credit: 0 };
          taxData[lid].debit += Math.round((amt * iRate / 100) * 100) / 100;
        }
      }
    });

    // Calculate Sales Tax (Credit)
    const [sTaxItems] = await pool.query(
      `SELECT svi.amount, svi.cgstRate, svi.sgstRate, svi.igstRate
       FROM sales_voucher_items svi
       JOIN sales_vouchers sv ON svi.voucherId = sv.id
       WHERE sv.company_id = ? AND sv.owner_type = ? AND sv.owner_id = ?
         AND sv.mode != 'accounting-invoice'${svDate.sql}`,
      pack([company_id, owner_type, owner_id], svDate)
    );

    sTaxItems.forEach((item) => {
      const amt = parseFloat(item.amount) || 0;
      const cRate = parseFloat(item.cgstRate) || 0;
      const sRate = parseFloat(item.sgstRate) || 0;
      const iRate = parseFloat(item.igstRate) || 0;

      if (cRate > 0) {
        const lid = cRate > 40 && idArray.includes(Number(cRate)) ? Number(cRate) : cgstRateMap[cRate];
        if (lid) {
          taxData[lid] = taxData[lid] || { debit: 0, credit: 0 };
          taxData[lid].credit += Math.round((amt * cRate / 100) * 100) / 100;
        }
      }
      if (sRate > 0) {
        const lid = sRate > 40 && idArray.includes(Number(sRate)) ? Number(sRate) : sgstRateMap[sRate];
        if (lid) {
          taxData[lid] = taxData[lid] || { debit: 0, credit: 0 };
          taxData[lid].credit += Math.round((amt * sRate / 100) * 100) / 100;
        }
      }
      if (iRate > 0) {
        const lid = iRate > 40 && idArray.includes(Number(iRate)) ? Number(iRate) : igstRateMap[iRate];
        if (lid) {
          taxData[lid] = taxData[lid] || { debit: 0, credit: 0 };
          taxData[lid].credit += Math.round((amt * iRate / 100) * 100) / 100;
        }
      }
    });

    const [rows] = await pool.query(

      `
      SELECT
        ledgerId,
        SUM(debit)  AS debit,
        SUM(credit) AS credit

      FROM (

        /* ================= PURCHASE (ITEM-INVOICE MODE) ================= */

        /* Purchase Ledger - per item amount (correct, item-level) */
        SELECT
          CAST(pvi.purchaseLedgerId AS UNSIGNED) AS ledgerId,
          pvi.amount AS debit,
          0 AS credit
        FROM purchase_voucher_items pvi
        JOIN purchase_vouchers pv ON pvi.voucherId = pv.id
        WHERE pvi.purchaseLedgerId IN (?)
          AND pv.company_id = ?
          AND pv.owner_type = ?
          AND pv.owner_id = ?
          AND pv.mode != 'accounting-invoice'
          ${pvDate.sql}

        UNION ALL

        /* Purchase Ledger - voucher level fallback if item level not set */
        SELECT
          CAST(pv.purchaseLedgerId AS UNSIGNED) AS ledgerId,
          pv.subtotal AS debit,
          0 AS credit
        FROM purchase_vouchers pv
        WHERE pv.purchaseLedgerId IN (?)
          AND pv.purchaseLedgerId > 0
          AND pv.company_id = ?
          AND pv.owner_type = ?
          AND pv.owner_id = ?
          AND pv.mode != 'accounting-invoice'
          ${pvDate.sql}
          AND NOT EXISTS (
            SELECT 1 FROM purchase_voucher_items pvi 
            WHERE pvi.voucherId = pv.id AND pvi.purchaseLedgerId > 0
          )

        UNION ALL

        /* TDS - one row per voucher */
        SELECT
          CAST(pvi_agg.tdsRate AS UNSIGNED) AS ledgerId,
          0 AS debit,
          pv.tdsTotal AS credit
        FROM purchase_vouchers pv
        JOIN (
          SELECT DISTINCT voucherId, tdsRate
          FROM purchase_voucher_items
          WHERE tdsRate IN (?) AND tdsRate > 0
        ) pvi_agg ON pvi_agg.voucherId = pv.id
        WHERE pv.company_id = ?
          AND pv.owner_type = ?
          AND pv.owner_id = ?
          AND pv.mode != 'accounting-invoice'
          ${pvDate.sql}

        /* ================= PURCHASE DISCOUNT (GLOBAL) ================= */
        UNION ALL

        SELECT
          CAST(pvi_agg.discountLedgerId AS UNSIGNED) AS ledgerId,
          0 AS debit,
          pv.discountTotal AS credit
        FROM purchase_vouchers pv
        JOIN (
          SELECT DISTINCT voucherId, discountLedgerId
          FROM purchase_voucher_items
          WHERE discountLedgerId IN (?) AND discountLedgerId > 0
        ) pvi_agg ON pvi_agg.voucherId = pv.id
        WHERE pv.company_id = ?
          AND pv.owner_type = ?
          AND pv.owner_id = ?
          AND pv.mode != 'accounting-invoice'
          AND pv.discountTotal > 0
          ${pvDate.sql}

        /* ================= SALES (ITEM-INVOICE MODE) ================= */

        UNION ALL

        /* Sales Ledger - per item amount */
        SELECT
          CAST(svi.salesLedgerId AS UNSIGNED) AS ledgerId,
          0 AS debit,
          svi.amount AS credit
        FROM sales_voucher_items svi
        JOIN sales_vouchers sv ON svi.voucherId = sv.id
        WHERE svi.salesLedgerId IN (?)
          AND sv.company_id = ?
          AND sv.owner_type = ?
          AND sv.owner_id = ?
          AND sv.mode != 'accounting-invoice'
          ${svDate.sql}

        UNION ALL

        /* Sales Ledger - voucher level fallback if item level not set */
        SELECT
          CAST(sv.salesLedgerId AS UNSIGNED) AS ledgerId,
          0 AS debit,
          sv.subtotal AS credit
        FROM sales_vouchers sv
        WHERE sv.salesLedgerId IN (?)
          AND sv.salesLedgerId > 0
          AND sv.company_id = ?
          AND sv.owner_type = ?
          AND sv.owner_id = ?
          AND sv.mode != 'accounting-invoice'
          ${svDate.sql}
          AND NOT EXISTS (
            SELECT 1 FROM sales_voucher_items svi 
            WHERE svi.voucherId = sv.id AND svi.salesLedgerId > 0
          )

        /* ================= SALES DISCOUNT (ITEM-WISE) ================= */

        UNION ALL

        SELECT
          CAST(svi.discountLedgerId AS UNSIGNED) AS ledgerId,
          SUM(svi.discount) AS debit,
          0 AS credit
        FROM sales_voucher_items svi
        JOIN sales_vouchers sv ON svi.voucherId = sv.id
        WHERE svi.discountLedgerId IN (?)
          AND sv.company_id = ?
          AND sv.owner_type = ?
          AND sv.owner_id = ?
          AND svi.discount > 0
          AND sv.mode != 'accounting-invoice'
          ${svDate.sql}
        GROUP BY svi.discountLedgerId


        /* ================= SALES OVERALL DISCOUNT (MANUAL) ================= */

        UNION ALL

        SELECT
          CAST(sv.overallDiscountLedgerId AS UNSIGNED) AS ledgerId,
          sv.overallDiscountAmount AS debit,
          0 AS credit
        FROM sales_vouchers sv
        WHERE sv.overallDiscountLedgerId IN (?)
          AND sv.company_id = ?
          AND sv.owner_type = ?
          AND sv.owner_id = ?
          AND sv.overallDiscountAmount > 0
          AND sv.mode != 'accounting-invoice'
          ${svDate.sql}


        /* ================= PARTY ================= */

        UNION ALL

        SELECT
          CAST(pv.partyId AS UNSIGNED) AS ledgerId,
          0 AS debit,
          pv.total AS credit
        FROM purchase_vouchers pv
        WHERE pv.partyId IN (?)
          AND pv.company_id = ?
          AND pv.owner_type = ?
          AND pv.owner_id = ?
          AND pv.mode != 'accounting-invoice'
          ${pvDate.sql}

        UNION ALL

        SELECT
          CAST(sv.partyId AS UNSIGNED) AS ledgerId,
          sv.total AS debit,
          0 AS credit
        FROM sales_vouchers sv
        WHERE sv.partyId IN (?)
          AND sv.company_id = ?
          AND sv.owner_type = ?
          AND sv.owner_id = ?
          AND sv.mode != 'accounting-invoice'
          ${svDate.sql}


        /* ================= JOURNAL / CONTRA / PAYMENT / RECEIPT ================= */

        UNION ALL

        SELECT
          CAST(ve.ledger_id AS UNSIGNED) AS ledgerId,

          CASE
            WHEN ve.entry_type = 'debit' THEN ve.amount
            ELSE 0
          END AS debit,

          CASE
            WHEN ve.entry_type = 'credit' THEN ve.amount
            ELSE 0
          END AS credit

        FROM voucher_entries ve
        JOIN voucher_main vm ON vm.id = ve.voucher_id AND ve.voucher_type = vm.voucher_type

        WHERE ve.ledger_id IN (?)
          AND vm.voucher_type IN ('journal','contra','payment','receipt')
          AND vm.company_id = ?
          AND vm.owner_type = ?
          AND vm.owner_id = ?
          ${vmDate.sql}

        /* ================= ACCOUNTING-MODE PURCHASE VOUCHER ENTRIES ================= */
        /* These entries have voucher_id = purchase_vouchers.id (not voucher_main.id) */

        UNION ALL

        SELECT
          CAST(ve.ledger_id AS UNSIGNED) AS ledgerId,

          CASE
            WHEN ve.entry_type = 'debit' THEN ve.amount
            ELSE 0
          END AS debit,

          CASE
            WHEN ve.entry_type = 'credit' THEN ve.amount
            ELSE 0
          END AS credit

        FROM voucher_entries ve
        JOIN purchase_vouchers pv ON pv.id = ve.voucher_id AND ve.voucher_type = 'purchase'

        WHERE ve.ledger_id IN (?)
          AND pv.company_id = ?
          AND pv.owner_type = ?
          AND pv.owner_id = ?
          ${pvDate.sql}

        /* ================= ACCOUNTING-MODE SALES VOUCHER ENTRIES ================= */
        /* These entries have voucher_id = sales_vouchers.id (not voucher_main.id) */

        UNION ALL

        SELECT
          CAST(ve.ledger_id AS UNSIGNED) AS ledgerId,

          CASE
            WHEN ve.entry_type = 'debit' THEN ve.amount
            ELSE 0
          END AS debit,

          CASE
            WHEN ve.entry_type = 'credit' THEN ve.amount
            ELSE 0
          END AS credit

        FROM voucher_entries ve
        JOIN sales_vouchers sv ON sv.id = ve.voucher_id AND ve.voucher_type = 'sales'

        WHERE ve.ledger_id IN (?)
          AND sv.company_id = ?
          AND sv.owner_type = ?
          AND sv.owner_id = ?
          ${svDate.sql}

      ) AS final_data

      GROUP BY ledgerId
      `,

      [
        // Purchase item-invoice mode
        ...pack([idArray, company_id, owner_type, owner_id], pvDate),
        ...pack([idArray, company_id, owner_type, owner_id], pvDate),
        ...pack([idArray, company_id, owner_type, owner_id], pvDate),
        ...pack([idArray, company_id, owner_type, owner_id], pvDate),

        // Sales item-invoice mode
        ...pack([idArray, company_id, owner_type, owner_id], svDate),
        ...pack([idArray, company_id, owner_type, owner_id], svDate),
        ...pack([idArray, company_id, owner_type, owner_id], svDate),
        ...pack([idArray, company_id, owner_type, owner_id], svDate),

        // Party
        ...pack([idArray, company_id, owner_type, owner_id], pvDate),
        ...pack([idArray, company_id, owner_type, owner_id], svDate),

        // Normal vouchers
        ...pack([idArray, company_id, owner_type, owner_id], vmDate),

        // Accounting-mode Purchase / Sales
        ...pack([idArray, company_id, owner_type, owner_id], pvDate),
        ...pack([idArray, company_id, owner_type, owner_id], svDate),
      ]
    );

    /* =====================================================
       5️⃣ INCLUDE DEBIT / CREDIT NOTES (JSON PARSING)
    ===================================================== */
    // Fetch Debit Notes
    const [dnRows] = await pool.query(
      `SELECT narration FROM debit_note_vouchers 
       WHERE company_id = ? AND owner_type = ? AND owner_id = ?`,
      [company_id, owner_type, owner_id]
    );

    // Fetch Credit Notes
    const [cnRows] = await pool.query(
      `SELECT narration FROM credit_vouchers 
       WHERE company_id = ? AND owner_type = ? AND owner_id = ?`,
      [company_id, owner_type, owner_id]
    );

    const noteRows = [...dnRows, ...cnRows];
    const notesData = {};

    noteRows.forEach(row => {
      if (!row.narration) return;
      try {
        const parsed = JSON.parse(row.narration);
        if (Array.isArray(parsed.accountingEntries)) {
          parsed.accountingEntries.forEach(entry => {
            const lid = Number(entry.ledgerId);
            if (!lid || !idArray.includes(lid)) return;

            if (!notesData[lid]) notesData[lid] = { debit: 0, credit: 0 };
            if (entry.type === 'debit') notesData[lid].debit += Number(entry.amount || 0);
            else if (entry.type === 'credit') notesData[lid].credit += Number(entry.amount || 0);
          });
        }
      } catch (e) {
        // Not a JSON narration, skip
      }
    });

    const result = {};

    rows.forEach(row => {
      const id = Number(row.ledgerId);
      if (!isNaN(id)) {
        const debit = Number(row.debit || 0) + (notesData[id]?.debit || 0) + (taxData[id]?.debit || 0);
        const credit = Number(row.credit || 0) + (notesData[id]?.credit || 0) + (taxData[id]?.credit || 0);
        result[id] = { debit, credit };
      }
    });

    // Include taxData entries that didn't appear in rows
    Object.keys(taxData).forEach(key => {
      const id = Number(key);
      if (!result[id]) {
        result[id] = {
          debit: (taxData[id]?.debit || 0) + (notesData[id]?.debit || 0),
          credit: (taxData[id]?.credit || 0) + (notesData[id]?.credit || 0),
        };
      }
    });

    // Include notesData entries that didn't appear in rows
    Object.keys(notesData).forEach(key => {
      const id = Number(key);
      if (!result[id]) {
        result[id] = {
          debit: notesData[id]?.debit || 0,
          credit: notesData[id]?.credit || 0,
        };
      }
    });

    res.json({
      success: true,
      data: result,
    });

  } catch (err) {

    console.error("Group API Error:", err);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});


// GET /api/group-summary
router.get("/api/group-summary", async (req, res) => {
  const { groupType, company_id, owner_type, owner_id } = req.query;

  if (!company_id || !owner_type || !owner_id) {
    return res.status(400).json({
      error: "Missing tenant parameters (company_id, owner_type, owner_id)",
    });
  }

  try {
    /* =====================================================
       1️⃣ FETCH LEDGER GROUPS (WITH PARENT DATA)
    ===================================================== */
    const [ledgerGroups] = await pool.query(
      `
      SELECT
        g.id,
        g.name,
        g.type,
        g.nature,
        g.parent               AS parent_id,
        pg.name                AS parent_name,
        pg.type                AS parent_type,
        pg.nature              AS parent_nature,
        g.alias,
        g.behavesLikeSubLedger,
        g.nettBalancesForReporting,
        g.usedForCalculation,
        g.allocationMethod,
        g.company_id,
        g.owner_type,
        g.owner_id
      FROM ledger_groups g
      LEFT JOIN ledger_groups pg ON g.parent = pg.id
      WHERE g.company_id = ?
        AND (g.owner_type = ? OR g.company_id > 0)
        AND (g.owner_id = ? OR g.owner_id = 0 OR g.company_id > 0)
      ORDER BY g.name
      `,
      [company_id, owner_type, owner_id]
    );

    // Include ancestor groups that nested subgroups still point to
    // (admin template ids hidden by same-named company copies).
    const groupById = new Map(ledgerGroups.map((g) => [Number(g.id), g]));
    let missingParentIds = [
      ...new Set(
        ledgerGroups
          .map((g) => Number(g.parent_id))
          .filter((id) => id > 0 && !groupById.has(id))
      ),
    ];
    while (missingParentIds.length) {
      const [ancestors] = await pool.query(
        `
        SELECT
          g.id,
          g.name,
          g.type,
          g.nature,
          g.parent               AS parent_id,
          pg.name                AS parent_name,
          pg.type                AS parent_type,
          pg.nature              AS parent_nature,
          g.alias,
          g.behavesLikeSubLedger,
          g.nettBalancesForReporting,
          g.usedForCalculation,
          g.allocationMethod,
          g.company_id,
          g.owner_type,
          g.owner_id
        FROM ledger_groups g
        LEFT JOIN ledger_groups pg ON g.parent = pg.id
        WHERE g.id IN (?)
        `,
        [missingParentIds]
      );
      missingParentIds = [];
      ancestors.forEach((g) => {
        const id = Number(g.id);
        if (groupById.has(id)) return;
        groupById.set(id, g);
        ledgerGroups.push(g);
        const parentId = Number(g.parent_id);
        if (parentId > 0 && !groupById.has(parentId)) {
          missingParentIds.push(parentId);
        }
      });
    }

    /* =====================================================
       2️⃣ BUILD LEDGERS QUERY (WITH GROUP + PARENT GROUP)
    ===================================================== */
    let ledgersSql = `
      SELECT
        l.id,
        l.name,
        l.group_id,
        l.opening_balance,
        l.balance_type,
        l.closing_balance,

        g.name     AS group_name,
        g.type     AS group_type,
        g.nature   AS group_nature,
        g.parent   AS parent_group_id,

        pg.name    AS parent_group_name,
        pg.type    AS parent_group_type,
        pg.nature  AS parent_group_nature
      FROM ledgers l
      LEFT JOIN ledger_groups g  ON l.group_id = g.id
      LEFT JOIN ledger_groups pg ON g.parent = pg.id
      WHERE l.company_id = ?
        AND (l.owner_type = ? OR l.company_id > 0)
        AND (l.owner_id = ? OR l.owner_id = 0 OR l.company_id > 0)
    `;

    const params = [company_id, owner_type, owner_id];

    // Optional filter by group type (Assets / Liabilities / etc.)
    if (groupType) {
      ledgersSql += " AND g.type = ?";
      params.push(groupType);
    }

    ledgersSql += " ORDER BY l.name";

    const [ledgers] = await pool.query(ledgersSql, params);

    /* =====================================================
       3️⃣ NORMALIZE LEDGER DATA
    ===================================================== */
    const normalizedLedgers = ledgers.map((ledger) => ({
      ...ledger,
      opening_balance: parseFloat(ledger.opening_balance) || 0,
    }));

    /* =====================================================
       4️⃣ FINAL RESPONSE
    ===================================================== */
    res.json({
      ledgerGroups,
      ledgers: normalizedLedgers,
    });
  } catch (error) {
    console.error("Error fetching group summary data:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});



// Journal credits → share of profit, receipt credits → additional capital
router.get("/api/capital-movements", async (req, res) => {
  try {
    const { company_id, owner_type, owner_id, ledgerIds } = req.query;

    if (!company_id || !owner_type || !owner_id || !ledgerIds) {
      return res.status(400).json({
        success: false,
        message: "Missing Query Params",
      });
    }

    const idArray = String(ledgerIds)
      .split(",")
      .map((id) => Number(id))
      .filter((id) => !isNaN(id));

    if (!idArray.length) {
      return res.json({ success: true, data: {} });
    }

    const [rows] = await pool.query(
      `SELECT
         CAST(ve.ledger_id AS UNSIGNED) AS ledgerId,
         vm.voucher_type AS voucherType,
         SUM(CASE WHEN ve.entry_type = 'debit' THEN ve.amount ELSE 0 END) AS debit,
         SUM(CASE WHEN ve.entry_type = 'credit' THEN ve.amount ELSE 0 END) AS credit
       FROM voucher_entries ve
       JOIN voucher_main vm ON vm.id = ve.voucher_id AND ve.voucher_type = vm.voucher_type
       WHERE ve.ledger_id IN (?)
         AND vm.voucher_type IN ('journal', 'receipt')
         AND vm.company_id = ?
         AND vm.owner_type = ?
         AND vm.owner_id = ?
       GROUP BY ve.ledger_id, vm.voucher_type`,
      [idArray, company_id, owner_type, owner_id]
    );

    const data = {};
    rows.forEach((row) => {
      const id = Number(row.ledgerId);
      if (!data[id]) {
        data[id] = {
          journalDebit: 0,
          journalCredit: 0,
          receiptDebit: 0,
          receiptCredit: 0,
        };
      }
      const debit = Number(row.debit || 0);
      const credit = Number(row.credit || 0);
      if (row.voucherType === "journal") {
        data[id].journalDebit += debit;
        data[id].journalCredit += credit;
      } else if (row.voucherType === "receipt") {
        data[id].receiptDebit += debit;
        data[id].receiptCredit += credit;
      }
    });

    res.json({ success: true, data });
  } catch (err) {
    console.error("Capital movements API error:", err);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

module.exports = router;
