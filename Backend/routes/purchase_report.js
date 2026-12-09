const express = require('express');
const router = express.Router();
const pool = require('../db');


// router.get("/ledger-report", async (req, res) => {
//   try {
//     const { company_id, owner_type, owner_id } = req.query;

//     if (!company_id || !owner_type || !owner_id) {
//       return res.status(400).json({
//         success: false,
//         message: "Missing required parameters",
//       });
//     }

//     // ================================
//     // 1️⃣ GET PURCHASE VOUCHERS
//     // ================================
//     const [purchaseVouchers] = await pool.execute(
//       `SELECT *
//        FROM purchase_vouchers
//        WHERE company_id = ?
//          AND owner_type = ?
//          AND owner_id = ?`,
//       [company_id, owner_type, owner_id]
//     );

//     if (purchaseVouchers.length === 0) {
//       return res.json({
//         success: true,
//         message: "No purchase vouchers found",
//         data: [],
//       });
//     }

//     // ================================
//     // 2️⃣ EXTRACT partyId & purchaseLedgerId
//     // ================================
//     const partyIds = [
//       ...new Set(purchaseVouchers.map(v => v.partyId).filter(Boolean))
//     ];

//     const purchaseLedgerIds = [
//       ...new Set(purchaseVouchers.map(v => v.purchaseLedgerId).filter(Boolean))
//     ];

//     // ================================
//     // 3️⃣ GET PARTY LEDGER DATA
//     // ================================
//     let partyLedgers = [];
//     if (partyIds.length > 0) {
//       const placeholders = partyIds.map(() => "?").join(",");

//       const [rows] = await pool.execute(
//         `SELECT *
//          FROM ledgers
//          WHERE id IN (${placeholders})
//            AND company_id = ?
//            AND owner_type = ?
//            AND owner_id = ?`,
//         [...partyIds, company_id, owner_type, owner_id]
//       );

//       partyLedgers = rows;
//     }

//     // ================================
//     // 4️⃣ GET PURCHASE LEDGER DATA
//     // ================================
//     let purchaseLedgers = [];
//     if (purchaseLedgerIds.length > 0) {
//       const placeholders = purchaseLedgerIds.map(() => "?").join(",");

//       const [rows] = await pool.execute(
//         `SELECT *
//          FROM ledgers
//          WHERE id IN (${placeholders})
//            AND company_id = ?
//            AND owner_type = ?
//            AND owner_id = ?`,
//         [...purchaseLedgerIds, company_id, owner_type, owner_id]
//       );

//       purchaseLedgers = rows;
//     }

//     console.log('partyL', partyLedgers, purchaseLedgers, purchaseVouchers)

//     // ================================
//     // 5️⃣ SEND RESPONSE
//     // ================================
//     res.json({
//       success: true,
//       data: {
//         partyLedgers,          // 🔹 partyId ka pura ledger data
//         purchaseLedgers,       // 🔹 purchaseLedgerId ka pura ledger data
//         purchaseVouchers       // 🔹 original vouchers bhi bhej diya
//       },
//     });

//   } catch (error) {
//     console.error("Ledger Report Error:", error);
//     res.status(500).json({
//       success: false,
//       message: "Internal Server Error",
//     });
//   }
// });









router.get("/", async (req, res) => {
  try {
    const finalCompanyId = req.query.company_id || req.body?.companyId;
    const finalOwnerType = req.query.owner_type || req.body?.ownerType;
    const finalOwnerId = req.query.owner_id || req.body?.ownerId;
    const fromDate = req.query.from_date;
    const toDate = req.query.to_date;

    if (!finalCompanyId || !finalOwnerType || !finalOwnerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    let query = `SELECT 
          pv.id,
          pv.number AS voucherNo,
          pv.date,
          pv.total AS netAmount,
          pv.total,
          pv.discountTotal,
          pv.subtotal AS taxableAmount,
          pv.cgstTotal AS cgstAmount,
          pv.sgstTotal AS sgstAmount,
          pv.igstTotal AS igstAmount,
          pv.tdsTotal AS tdsAmount,
          pv.mode,

          l.id AS ledgerId,
          l.name AS partyName,
          l.group_id AS groupId,
          lg.name AS groupName,
          l.gst_number AS partyGSTIN

        FROM purchase_vouchers pv
        LEFT JOIN ledgers l 
          ON pv.partyId = l.id
        LEFT JOIN ledger_groups lg 
          ON l.group_id = lg.id

        WHERE pv.company_id = ?
          AND pv.owner_type = ?
          AND pv.owner_id = ?`;

    const queryParams = [finalCompanyId, finalOwnerType, finalOwnerId];

    if (fromDate && toDate) {
      query += ` AND pv.date BETWEEN ? AND ?`;
      queryParams.push(fromDate, toDate);
    }

    query += ` ORDER BY pv.date DESC`;

    const [rows] = await pool.execute(query, queryParams);

    // =========================================================
    // 🔹 FETCH ITEMS & ENTRIES FOR THESE VOUCHERS
    // =========================================================
    if (rows.length > 0) {
      const voucherIds = rows.map(row => row.id);

      // 1. Fetch Item Invoice Items
      const [items] = await pool.query(
        `SELECT 
            pvi.id, pvi.voucherId, pvi.itemId, 
            pvi.quantity, pvi.rate, pvi.amount,
            pvi.cgstRate, pvi.sgstRate, pvi.igstRate, pvi.tdsRate,
            pvi.discount, 
            pvi.purchaseLedgerId,
            pvi.discountLedgerId,
            
            i.name AS itemName,
            i.hsnCode,
            i.gstRate,
            u.symbol AS unit,

            pl.name AS purchaseLedgerName, 
            pl.group_id AS purchaseLedgerGroupId,
            lg.name AS purchaseLedgerGroupName,

            l_cgst.name AS cgstLedgerName,
            l_sgst.name AS sgstLedgerName,
            l_igst.name AS igstLedgerName,
            l_tds.name  AS tdsLedgerName,
            dl.name AS discountLedgerName

         FROM purchase_voucher_items pvi
         LEFT JOIN stock_items i ON pvi.itemId = i.id
         LEFT JOIN stock_units u ON i.unit = u.id
         LEFT JOIN ledgers pl ON pvi.purchaseLedgerId = pl.id
         LEFT JOIN ledger_groups lg ON pl.group_id = lg.id
         LEFT JOIN ledgers dl ON pvi.discountLedgerId = dl.id

         LEFT JOIN ledgers l_cgst ON pvi.cgstRate = l_cgst.id AND pvi.cgstRate > 40
         LEFT JOIN ledgers l_sgst ON pvi.sgstRate = l_sgst.id AND pvi.sgstRate > 40
         LEFT JOIN ledgers l_igst ON pvi.igstRate = l_igst.id AND pvi.igstRate > 40
         LEFT JOIN ledgers l_tds  ON pvi.tdsRate  = l_tds.id

         WHERE pvi.voucherId IN (?)`,
        [voucherIds]
      );

      // 2. Fetch Accounting Voucher Entries
      const accVoucherIds = rows
        .filter(row => row.mode === "accounting-invoice")
        .map(row => row.id);

      let accEntries = [];
      if (accVoucherIds.length > 0) {
        const [entriesResult] = await pool.query(
          `SELECT 
              ve.id, ve.voucher_id as voucherId, ve.ledger_id as ledgerId,
              ve.amount, ve.entry_type, ve.narration,
              l.name AS ledgerName,
              lg.name AS groupName,
              lg.id AS groupId
           FROM voucher_entries ve
           LEFT JOIN ledgers l ON ve.ledger_id = l.id
           LEFT JOIN ledger_groups lg ON l.group_id = lg.id
           WHERE ve.voucher_id IN (?)
             AND ve.voucher_type = 'purchase'`,
          [accVoucherIds]
        );
        accEntries = entriesResult;
      }

      // Resolve legacy percentage-stored tax rates to ledger names
      const needsPctResolve = items.some((i) =>
        (!i.cgstLedgerName && Number(i.cgstRate) > 0 && Number(i.cgstRate) <= 40) ||
        (!i.sgstLedgerName && Number(i.sgstRate) > 0 && Number(i.sgstRate) <= 40) ||
        (!i.igstLedgerName && Number(i.igstRate) > 0 && Number(i.igstRate) <= 40)
      );
      if (needsPctResolve) {
        const [taxLedgers] = await pool.execute(
          `SELECT id, name FROM ledgers
           WHERE company_id = ?
             AND (LOWER(name) LIKE '%cgst%' OR LOWER(name) LIKE '%sgst%'
                  OR LOWER(name) LIKE '%utgst%' OR LOWER(name) LIKE '%igst%')`,
          [finalCompanyId]
        );
        const findTaxByPct = (prefix, pct) => {
          const p = Number(pct);
          return taxLedgers.find((l) => {
            const n = String(l.name || "").toLowerCase();
            if (!n.includes(prefix)) return false;
            return n.includes(`${p}%`) || n.includes(`${p} %`) || n.includes(`@${p}`) || n.includes(` ${p}`);
          });
        };
        items.forEach((item) => {
          if (!item.cgstLedgerName && Number(item.cgstRate) > 0 && Number(item.cgstRate) <= 40) {
            item.cgstLedgerName = findTaxByPct("cgst", item.cgstRate)?.name || null;
          }
          if (!item.sgstLedgerName && Number(item.sgstRate) > 0 && Number(item.sgstRate) <= 40) {
            item.sgstLedgerName = findTaxByPct("sgst", item.sgstRate)?.name ||
              findTaxByPct("utgst", item.sgstRate)?.name || null;
          }
          if (!item.igstLedgerName && Number(item.igstRate) > 0 && Number(item.igstRate) <= 40) {
            item.igstLedgerName = findTaxByPct("igst", item.igstRate)?.name || null;
          }
        });
      }

      // Attach items to their respective vouchers with numeric conversion
      const itemsMap = {};
      
      // Process regular items
      items.forEach(item => {
        if (!itemsMap[item.voucherId]) {
          itemsMap[item.voucherId] = [];
        }

        itemsMap[item.voucherId].push({
          ...item,
          quantity: Number(item.quantity) || 0,
          rate: Number(item.rate) || 0,
          amount: Number(item.amount) || 0,
          discount: Number(item.discount) || 0,
          gstRate: Number(item.gstRate) || 0,
          discountLedgerName: item.discountLedgerName || null,
        });
      });

      // Process accounting entries and map them to "pseudo-items"
      const accEntriesMap = {};
      accEntries.forEach(entry => {
        if (!accEntriesMap[entry.voucherId]) accEntriesMap[entry.voucherId] = [];
        accEntriesMap[entry.voucherId].push(entry);
      });

      rows.forEach(row => {
        if (!row.items) row.items = itemsMap[row.id] || [];

        // For accounting vouchers, we populate pseudo-items
        const vEntries = accEntriesMap[row.id] || [];
        if (vEntries.length > 0) {
          let purchaseEntries = [];
          let taxEntries = { cgst: [], sgst: [], igst: [], tds: [], discount: [] };

          let subtotal = 0;
          let cgst = 0;
          let sgst = 0;
          let igst = 0;
          let discount = 0;

          vEntries.forEach(e => {
            const amt = Number(e.amount || 0);
            const lName = (e.ledgerName || "").toLowerCase();
            const gName = (e.groupName || "").toLowerCase();

            if (e.entry_type === "debit") {
              const isTax = (gName && (gName.includes("duties") || /\btax(es)?\b/.test(gName) || gName.includes("gst"))) ||
                            (lName.includes("cgst") || lName.includes("sgst") || lName.includes("utgst") || lName.includes("igst") || (lName.includes("gst") && !lName.includes("purchase")));

              if (isTax) {
                if (lName.includes("cgst")) {
                  taxEntries.cgst.push(e);
                  cgst += amt;
                } else if (lName.includes("sgst") || lName.includes("utgst")) {
                  taxEntries.sgst.push(e);
                  sgst += amt;
                } else if (lName.includes("igst")) {
                  taxEntries.igst.push(e);
                  igst += amt;
                }
              } else {
                purchaseEntries.push(e);
                subtotal += amt;
              }
            } else {
              const isDiscount = lName.includes("discount") || (gName && gName.includes("discount"));
              const isTds = lName.includes("tds") || (gName && gName.includes("tds"));
              
              if (isDiscount) {
                taxEntries.discount.push(e);
                discount += amt;
              } else if (isTds) taxEntries.tds.push(e);
            }
          });

          purchaseEntries.forEach((pe, idx) => {
            const pseudoItem = {
              id: `acc-${pe.id}`,
              voucherId: pe.voucherId,
              amount: Number(pe.amount) || 0,
              purchaseLedgerName: pe.ledgerName,
              purchaseLedgerGroupName: pe.groupName,
              purchaseLedgerGroupId: pe.groupId,
              itemName: pe.ledgerName, 
              quantity: 0,
              rate: 0
            };

            if (idx === 0) {
              if (taxEntries.cgst.length > 0) pseudoItem.cgstLedgerName = taxEntries.cgst[0].ledgerName;
              if (taxEntries.sgst.length > 0) pseudoItem.sgstLedgerName = taxEntries.sgst[0].ledgerName;
              if (taxEntries.igst.length > 0) pseudoItem.igstLedgerName = taxEntries.igst[0].ledgerName;
              if (taxEntries.tds.length > 0) pseudoItem.tdsLedgerName = taxEntries.tds[0].ledgerName;
              if (taxEntries.discount.length > 0) pseudoItem.discountLedgerName = taxEntries.discount[0].ledgerName;
            }
            row.items.push(pseudoItem);
          });
          
          if (purchaseEntries.length === 0 && (taxEntries.cgst.length > 0 || taxEntries.sgst.length > 0 || taxEntries.igst.length > 0)) {
             row.items.push({
               id: `acc-tax-${row.id}`,
               voucherId: row.id,
               amount: 0,
               purchaseLedgerName: "Purchase (Accounting)",
               cgstLedgerName: taxEntries.cgst[0]?.ledgerName,
               sgstLedgerName: taxEntries.sgst[0]?.ledgerName,
               igstLedgerName: taxEntries.igst[0]?.ledgerName,
               tdsLedgerName: taxEntries.tds[0]?.ledgerName,
               discountLedgerName: taxEntries.discount[0]?.ledgerName
             });
          }

          row.taxableAmount = subtotal;
          row.cgstAmount = cgst;
          row.sgstAmount = sgst;
          row.igstAmount = igst;
          row.discountTotal = discount;
        }

        row.netAmount = Number(row.netAmount) || 0;
        row.total = Number(row.total) || 0;
        row.discountTotal = Number(row.discountTotal) || 0;
        row.taxableAmount = Number(row.taxableAmount) || 0;
        row.cgstAmount = Number(row.cgstAmount) || 0;
        row.sgstAmount = Number(row.sgstAmount) || 0;
        row.igstAmount = Number(row.igstAmount) || 0;
        row.tdsAmount = Number(row.tdsAmount) || 0;
      });
    }

    // console.log(
    //   "ROWS WITH ITEMS:\n",
    //   JSON.stringify(rows, null, 2)
    // );

    res.json({
      success: true,
      data: rows,
    });

  } catch (err) {
    console.error("Purchase Report Error:", err);
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});


module.exports = router;





