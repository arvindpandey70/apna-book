const express = require("express");
const db = require("../db");

const router = express.Router();

async function ensureDebitNoteDebtorTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS debit_note_debtor_vouchers LIKE debit_note_vouchers
  `);
}

router.use(async (req, res, next) => {
  try {
    await ensureDebitNoteDebtorTable();
    next();
  } catch (error) {
    console.error("Failed to ensure debit note to debtor table:", error);
    res.status(500).json({
      success: false,
      message: "Failed to prepare Debit Note to Debtor storage",
    });
  }
});

/* ======================================================
   🔹 POST : SAVE DEBIT NOTE (Voucher + Entries)
====================================================== */
router.post("/", async (req, res) => {
  try {
    const {
      companyId,
      ownerType,
      ownerId,
      date,
      number,
      mode,
      partyId,
      salesLedgerId,
      narration,
      entries,
    } = req.body;

    if (!companyId || !ownerType || !ownerId || !date || !mode) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    /* =========================
       🧠 PREPARE FINAL NARRATION
    ========================= */
    let finalNarration = narration || "";

    if (mode === "accounting-invoice" && Array.isArray(entries)) {
      const cleanAccountingEntries = entries
        .filter(
          (e) =>
            e.ledgerId &&
            Number(e.amount) > 0 &&
            (e.type === "debit" || e.type === "credit")
        )
        .map((e) => ({
          ledgerId: Number(e.ledgerId),
          type: e.type,
          amount: Number(e.amount),
        }));

      finalNarration = JSON.stringify({
        accountingEntries: cleanAccountingEntries,
        note: narration || "",
      });
    }

    /* =========================
       INSERT INTO SAME TABLE
    ========================= */
    const [voucherResult] = await db.query(
      `
      INSERT INTO debit_note_debtor_vouchers
      (company_id, owner_type, owner_id, date, number, mode, party_id, sales_ledger_id, narration)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        companyId,
        ownerType,
        ownerId,
        date,
        number || null,
        mode,
        partyId || null,
        salesLedgerId || null,
        finalNarration,
      ]
    );

    res.status(200).json({
      success: true,
      message: "Debit Note to Debtor saved successfully",
      voucherId: voucherResult.insertId,
    });
  } catch (error) {
    console.error("Error saving debit note to debtor:", error);
    res.status(500).json({
      success: false,
      message: "Error saving debit note to debtor",
      error: error.message,
    });
  }
});

/* ======================================================
   🔹 GET : FETCH DEBIT NOTES (with entries)
====================================================== */
router.get("/", async (req, res) => {
  try {
    const { companyId, ownerType, ownerId, fromDate, toDate, page, limit } = req.query;

    let whereClause = "WHERE 1=1";
    const params = [];

    if (companyId) {
      whereClause += " AND dnv.company_id = ?";
      params.push(companyId);
    }
    if (ownerType) {
      whereClause += " AND dnv.owner_type = ?";
      params.push(ownerType);
    }
    if (ownerId) {
      whereClause += " AND dnv.owner_id = ?";
      params.push(ownerId);
    }
    if (fromDate) {
      whereClause += " AND dnv.date >= ?";
      params.push(fromDate);
    }
    if (toDate) {
      whereClause += " AND dnv.date <= ?";
      params.push(toDate);
    }

    let sql = `
      SELECT
        dnv.id,
        dnv.date,
        dnv.number,
        dnv.mode,
        dnv.party_id AS partyId,
        dnv.sales_ledger_id AS salesLedgerId,
        dnv.narration
      FROM debit_note_debtor_vouchers dnv
      ${whereClause}
      ORDER BY dnv.date ASC, dnv.id ASC
      `;

    let totalCount = 0;
    if (limit && parseInt(limit) > 0) {
      const parsedLimit = parseInt(limit);
      const parsedPage = parseInt(page) || 1;
      const offset = (parsedPage - 1) * parsedLimit;
      const [countRows] = await db.query(
        `SELECT COUNT(*) as total FROM debit_note_debtor_vouchers dnv ${whereClause}`,
        params
      );
      totalCount = countRows[0].total;
      sql += ` LIMIT ${parsedLimit} OFFSET ${offset}`;
    }

    const [rows] = await db.query(sql, params);

    const data = rows.map((r) => {
      let entries = [];
      let narrationText = "";

      if (r.mode === "accounting-invoice" && r.narration) {
        try {
          const parsed = JSON.parse(r.narration);
          entries = parsed.accountingEntries || [];
          narrationText = parsed.note || "";
        } catch {
          narrationText = r.narration;
        }
      } else {
        narrationText = r.narration || "";
      }

      return {
        id: r.id,
        date: r.date,
        number: r.number,
        mode: r.mode,
        partyId: r.partyId,
        salesLedgerId: r.salesLedgerId,
        narration: narrationText,
        entries,
        total: entries.reduce((s, e) => s + Number(e.amount || 0), 0),
      };
    });

    if (limit && parseInt(limit) > 0) {
      res.json({
        success: true,
        data,
        total: totalCount,
        page: parseInt(page) || 1,
        limit: parseInt(limit)
      });
    } else {
      res.json({
        success: true,
        data,
        count: data.length,
      });
    }
  } catch (error) {
    console.error("Error fetching debit note to debtors:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch Debit Note to Debtors",
      error: error.message,
    });
  }
});

//  GET NEXT DEBIT NOTE NUMBER
router.get("/next-number", async (req, res) => {
  try {
    const { company_id, owner_type, owner_id, date } = req.query;

    if (!company_id || !owner_type || !owner_id || !date) {
      return res.status(400).json({
        success: false,
        message: "Missing required parameters",
      });
    }

    const { getFinancialYear } = require("../utils/financialYear");

    const fy = getFinancialYear(date);
    const prefix = "DND";

    const [rows] = await db.query(
      `
      SELECT number
      FROM debit_note_debtor_vouchers
      WHERE company_id = ?
        AND owner_type = ?
        AND owner_id = ?
        AND number LIKE ?
      ORDER BY id DESC
      LIMIT 1
      `,
      [company_id, owner_type, owner_id, `${prefix}/${fy}/%`]
    );

    let nextNo = 1;

    if (rows.length > 0 && rows[0].number) {
      const lastNumber = rows[0].number;
      const lastSeq = Number(lastNumber.split("/").pop());
      nextNo = (isNaN(lastSeq) ? 0 : lastSeq) + 1;
    }

    const voucherNumber = `${prefix}/${fy}/${String(nextNo).padStart(6, "0")}`;

    res.json({
      success: true,
      voucherNumber,
    });
  } catch (err) {
    console.error("Debit Note to Debtor next-number error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to generate Debit Note to Debtor number",
    });
  }
});

router.get("/:id", async (req, res) => {
  const { companyId, ownerType, ownerId } = req.query;

  if (!companyId || !ownerType || !ownerId) {
    return res.status(400).json({
      success: false,
      message: "companyId, ownerType, ownerId required",
    });
  }

  const [rows] = await db.query(
    `
    SELECT *
    FROM debit_note_debtor_vouchers
    WHERE id = ?
      AND company_id = ?
      AND owner_type = ?
      AND owner_id = ?
    `,
    [req.params.id, companyId, ownerType, ownerId]
  );

  if (!rows.length) {
    return res.status(404).json({ success: false, message: "Not found" });
  }

  const v = rows[0];
  let entries = [];
  let narrationText = "";

  try {
    const parsed = JSON.parse(v.narration);
    entries = parsed.accountingEntries || [];
    narrationText = parsed.note || "";
  } catch {
    narrationText = v.narration;
  }

  res.json({
    success: true,
    data: {
      ...v,
      narration: narrationText,
      entries,
    },
  });
});

router.put("/:id", async (req, res) => {
  try {
    const {
      companyId,
      ownerType,
      ownerId,
      date,
      number,
      mode,
      narration,
      entries,
    } = req.body;

    if (!companyId || !ownerType || !ownerId || !mode) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    /* =========================
       🧠 PREPARE FINAL NARRATION
    ========================= */
    let finalNarration = narration || "";

    if (mode === "accounting-invoice" && Array.isArray(entries)) {
      const cleanAccountingEntries = entries
        .filter(
          (e) =>
            e.ledgerId &&
            Number(e.amount) > 0 &&
            (e.type === "debit" || e.type === "credit")
        )
        .map((e) => ({
          ledgerId: Number(e.ledgerId),
          type: e.type,
          amount: Number(e.amount),
        }));

      finalNarration = JSON.stringify({
        accountingEntries: cleanAccountingEntries,
        note: narration || "",
      });
    }

    /* =========================
       ✅ UPDATE ALL FIELDS
    ========================= */
    await db.query(
      `
      UPDATE debit_note_debtor_vouchers
      SET
        date = ?,
        number = ?,
        mode = ?,
        narration = ?
      WHERE id = ?
        AND company_id = ?
        AND owner_type = ?
        AND owner_id = ?
      `,
      [
        date,
        number || null,
        mode,
        finalNarration,
        req.params.id,
        companyId,
        ownerType,
        ownerId,
      ]
    );

    res.json({
      success: true,
      message: "Debit Note to Debtor updated successfully",
    });
  } catch (error) {
    console.error("Error updating debit note to debtor:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update Debit Note to Debtor",
      error: error.message,
    });
  }
});

router.delete("/:id", async (req, res) => {
  const { companyId, ownerType, ownerId } = req.query;

  if (!companyId || !ownerType || !ownerId) {
    return res.status(400).json({ success: false });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      `
      DELETE FROM debit_note_debtor_vouchers
      WHERE id = ?
        AND company_id = ?
        AND owner_type = ?
        AND owner_id = ?
      `,
      [req.params.id, companyId, ownerType, ownerId]
    );

    await conn.commit();
    res.json({ success: true, message: "Debit Note to Debtor deleted" });
  } catch (error) {
    if (conn) await conn.rollback();
    console.error("Error deleting debit note to debtor:", error);
    res.status(500).json({ success: false, message: "Error deleting Debit Note to Debtor", error: error.message });
  } finally {
    if (conn) conn.release();
  }
});

module.exports = router;
