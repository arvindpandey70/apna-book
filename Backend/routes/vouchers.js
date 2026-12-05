const express = require("express");
const router = express.Router();
const db = require("../db"); // mysql2/promise pool

const { getFinancialYear } = require("../utils/financialYear");
const { generateVoucherNumber, renumberVouchers } = require("../utils/generateVoucherNumber");
const { separateVoucherEntries } = require("../utils/separateVoucherEntries");

let separateEntriesPromise = null;
function ensureVoucherEntriesSeparated() {
  if (!separateEntriesPromise) {
    separateEntriesPromise = separateVoucherEntries().catch((error) => {
      separateEntriesPromise = null;
      console.error("Failed to separate shared voucher entries:", error.message);
    });
  }
  return separateEntriesPromise;
}

router.post("/", async (req, res) => {
  let {
    type,
    mode,
    date,
    narration,
    referenceNo,
    supplierInvoiceDate,
    entries = [],
    owner_type,
    owner_id,
    companyId,
  } = req.body;

  entries = entries.filter((entry) => Number(entry.ledgerId) > 0);

  // REQUIRED validation
  if (
    !type ||
    !date ||
    !entries.length ||
    !owner_type ||
    !owner_id ||
    !companyId
  ) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  // SINGLE ENTRY AUTO BALANCE FIX
  if (mode === "single-entry" && entries.length === 1) {
    const e = entries[0];
    entries.push({
      ledgerId: e.ledgerId,
      ledgerName: e.ledgerName || null,
      amount: e.amount,
      type: e.type === "credit" ? "debit" : "credit",
      narration: e.narration || null,
      bankName: e.bankName || null,
      chequeNumber: e.chequeNumber || null,
      costCentreId: e.costCentreId || null,
    });
  }

  const conn = await db.getConnection();
  await conn.beginTransaction();

  try {
    // 🔐 Generate voucher number (FINAL)
    const voucherNumber = await generateVoucherNumber({
      companyId: Number(companyId),
      ownerType: String(owner_type),
      ownerId: Number(owner_id),
      voucherType: type, // payment / receipt / contra / journal
      date,
    });

    if (!voucherNumber) {
      throw new Error("Voucher number generation failed");
    }

    // INSERT voucher_main (✅ PERFECT ORDER)
    const [mainResult] = await conn.execute(
      `
      INSERT INTO voucher_main
      (voucher_type, voucher_number, date, narration, reference_no,
       supplier_invoice_date, owner_type, owner_id, company_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        type,
        voucherNumber,
        date,
        narration || null,
        referenceNo || null,
        supplierInvoiceDate || null,
        owner_type,
        Number(owner_id),
        Number(companyId),
      ]
    );

    const voucherId = mainResult.insertId;

    // INSERT voucher_entries
    const entryValues = entries.map((e) => [
      voucherId,
      Number(e.ledgerId),
      e.ledgerName || null,
      Number(e.amount) || 0,
      e.type || "credit",
      e.narration || null,
      e.bankName || null,
      e.chequeNumber || null,
      e.costCentreId || null,
      type,
    ]);

    await conn.query(
      `
      INSERT INTO voucher_entries
      (voucher_id, ledger_id, ledger_name, amount, entry_type,
       narration, bank_name, cheque_number, cost_centre_id, voucher_type)
      VALUES ?
      `,
      [entryValues]
    );

    await conn.commit();
    conn.release();

    // ================= CHRONOLOGICAL RENUMBERING =================
    await renumberVouchers({
      companyId: Number(companyId),
      ownerType: String(owner_type),
      ownerId: Number(owner_id),
      voucherType: type,
      date,
    });

    return res.status(200).json({
      success: true,
      message: "Voucher saved successfully",
      voucherNumber,
      voucherId,
    });
  } catch (err) {
    await conn.rollback();
    conn.release();

    console.error("❌ Insert Failed:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to save voucher",
      error: err.message,
    });
  }
});

// next voucher number get
router.get("/next-number", async (req, res) => {
  try {
    const { company_id, owner_type, owner_id, voucherType, date } = req.query;

    if (!company_id || !owner_type || !owner_id || !voucherType || !date) {
      return res.status(400).json({ success: false, message: "Missing required params" });
    }

    const voucherNumber = await generateVoucherNumber({
      companyId: Number(company_id),
      ownerType: String(owner_type),
      ownerId: Number(owner_id),
      voucherType: voucherType,
      date
    });

    return res.json({
      success: true,
      voucherNumber,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false });
  }
});

router.get("/", async (req, res) => {
  // Accept both camelCase and underscore query names for compatibility
  const ownerType = req.query.ownerType || req.query.owner_type;
  const ownerId = req.query.ownerId || req.query.owner_id;
  const voucherType = req.query.voucherType || req.query.voucher_type;
  // Accept both company_id and companyId for flexibility
  const company_id = req.query.company_id || req.query.companyId;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || null;

  if (!ownerType || !ownerId || !voucherType || !company_id) {
    return res.status(400).json({ message: "ownerType, ownerId, voucherType and company_id required" });
  }

  try {
    await ensureVoucherEntriesSeparated();
    // Create ledger_name column if missing (without IF NOT EXISTS for full support)
    await db
      .query(
        `
      ALTER TABLE voucher_entries 
      ADD COLUMN ledger_name VARCHAR(255) NULL;
    `
      )
      .catch(() => { }); // ignore error if column already exists

    let sql = `SELECT 
        v.id, 
        v.voucher_number AS number, 
        v.voucher_type AS type, 
        v.date, 
        v.reference_no, 
        v.narration,
        v.supplier_invoice_date,
        v.due_date,
        v.company_id,
        v.owner_type,
        v.owner_id
   FROM voucher_main v
   WHERE v.owner_type = ? 
     AND v.owner_id = ? 
     AND v.voucher_type = ?
     AND v.company_id = ?
   ORDER BY v.date ASC, v.id ASC`;

    let totalCount = 0;
    if (limit && limit > 0) {
      const offset = (page - 1) * limit;
      const [countRows] = await db.execute(
        `SELECT COUNT(*) as total FROM voucher_main v WHERE v.owner_type = ? AND v.owner_id = ? AND v.voucher_type = ? AND v.company_id = ?`,
        [ownerType, ownerId, voucherType, company_id]
      );
      totalCount = countRows[0].total;
      sql += ` LIMIT ${limit} OFFSET ${offset}`;
    }

    // 1️⃣ Fetch vouchers
    const [vouchers] = await db.execute(sql, [ownerType, ownerId, voucherType, company_id]);

    const voucherIds = vouchers.map((v) => v.id);
    let entries = [];

    // 2️⃣ Fetch entries including ledgerName
    if (voucherIds.length > 0) {
      const placeholders = voucherIds.map(() => "?").join(",");

      const [entryRows] = await db.query(
        `
        SELECT 
          e.id,
          e.voucher_id,
          e.ledger_id,
          e.ledger_name,  
          e.amount,
          e.entry_type AS type,
          e.narration,
          e.bank_name,
          e.cheque_number,
          e.cost_centre_id
        FROM voucher_entries e
        WHERE e.voucher_id IN (${placeholders})
          AND (
            e.voucher_type = ?
            OR (
              (e.voucher_type IS NULL OR e.voucher_type = '' OR e.voucher_type = 'accounting')
              AND NOT EXISTS (
                SELECT 1 FROM purchase_vouchers pv
                WHERE pv.id = e.voucher_id AND LOWER(pv.mode) = 'accounting-invoice'
              )
              AND NOT EXISTS (
                SELECT 1 FROM sales_vouchers sv
                WHERE sv.id = e.voucher_id AND LOWER(sv.mode) = 'accounting-invoice'
              )
            )
          )
        ORDER BY e.id
        `,
        [...voucherIds, voucherType]
      );

      entries = entryRows;
    }

    // 3️⃣ Attach entries to vouchers
    const result = vouchers.map((voucher) => ({
      ...voucher,
      entries: entries
        .filter((e) => e.voucher_id === voucher.id)
        .map(({ voucher_id, ...rest }) => rest),
    }));

    if (limit && limit > 0) {
      res.status(200).json({ success: true, data: result, total: totalCount, page, limit });
    } else {
      res.status(200).json({ data: result });
    }
  } catch (error) {
    console.error("Error fetching vouchers:", error);
    return res
      .status(500)
      .json({ message: "Failed to fetch vouchers", error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  const conn = await db.getConnection();

  try {
    if (!id) {
      return res.status(400).json({ message: "id is required" });
    }

    await ensureVoucherEntriesSeparated();
    await conn.beginTransaction();

    // 1️⃣ Get voucher details before deletion
    const [rows] = await conn.execute(
      "SELECT voucher_number, voucher_type, company_id, owner_type, owner_id, date FROM voucher_main WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Voucher not found" });
    }

    const {
      voucher_number: deletedNumber,
      voucher_type,
      company_id: companyId,
      owner_type: ownerType,
      owner_id: ownerId,
      date
    } = rows[0];

    // Extract prefix, FY, and sequence: PV/25-26/000002 -> ["PV", "25-26", "000002"]
    const parts = deletedNumber.split("/");
    if (parts.length < 3) {
      // Normal delete if format is unexpected
      await conn.execute(
        `DELETE FROM voucher_entries
         WHERE voucher_id = ?
           AND (
             voucher_type = ?
             OR (
               (voucher_type IS NULL OR voucher_type = '' OR voucher_type = 'accounting')
               AND NOT EXISTS (
                 SELECT 1 FROM purchase_vouchers pv
                 WHERE pv.id = voucher_entries.voucher_id AND LOWER(pv.mode) = 'accounting-invoice'
               )
               AND NOT EXISTS (
                 SELECT 1 FROM sales_vouchers sv
                 WHERE sv.id = voucher_entries.voucher_id AND LOWER(sv.mode) = 'accounting-invoice'
               )
             )
           )`,
        [id, voucher_type]
      );
      await conn.execute("DELETE FROM voucher_main WHERE id = ?", [id]);
      await conn.commit();
      return res.json({ success: true, message: "Voucher deleted successfully" });
    }

    const prefix = parts[0];
    const fy = parts[1];
    const deletedSeq = parseInt(parts[2]);

    // 2️⃣ Delete current voucher and entries
    await conn.execute(
      `DELETE FROM voucher_entries
       WHERE voucher_id = ?
         AND (
           voucher_type = ?
           OR (
             (voucher_type IS NULL OR voucher_type = '' OR voucher_type = 'accounting')
             AND NOT EXISTS (
               SELECT 1 FROM purchase_vouchers pv
               WHERE pv.id = voucher_entries.voucher_id AND LOWER(pv.mode) = 'accounting-invoice'
             )
             AND NOT EXISTS (
               SELECT 1 FROM sales_vouchers sv
               WHERE sv.id = voucher_entries.voucher_id AND LOWER(sv.mode) = 'accounting-invoice'
             )
           )
         )`,
      [id, voucher_type]
    );
    await conn.execute("DELETE FROM voucher_main WHERE id = ?", [id]);

    // 3️⃣ Renumber all vouchers of this type and FY chronologically
    await renumberVouchers({
      companyId,
      ownerType,
      ownerId,
      voucherType: voucher_type,
      date: date || new Date(),
    }, conn);

    await conn.commit();

    res.status(200).json({
      success: true,
      message: "Voucher deleted and vouchers renumbered chronologically",
    });
  } catch (error) {
    await conn.rollback();
    console.error("Error deleting voucher:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete and renumber vouchers",
    });
  } finally {
    conn.release();
  }
});

router.post("/bulk-delete", async (req, res) => {
  const { ids, ownerType, ownerId, companyId, voucherType } = req.body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ message: "ids array is required" });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    let mainTable, entriesTable, itemsTable, historyTable, numField;

    if (voucherType === "sales") {
      mainTable = "sales_vouchers";
      entriesTable = "voucher_entries";
      itemsTable = "sales_voucher_items";
      historyTable = "sale_history";
      numField = "number";
    } else if (voucherType === "purchase") {
      mainTable = "purchase_vouchers";
      entriesTable = "voucher_entries";
      itemsTable = "purchase_voucher_items";
      historyTable = "purchase_history";
      numField = "number";
    } else if (voucherType === "stock_journal") {
      mainTable = "stock_journal_vouchers";
      entriesTable = "stock_journal_entries";
      itemsTable = null;
      historyTable = null;
      numField = "number";
    } else if (voucherType === "credit_note") {
      mainTable = "credit_vouchers";
      entriesTable = "credit_voucher_items";
      itemsTable = "credit_voucher_accounts";
      historyTable = "credit_voucher_double_entry";
      numField = "number";
    } else if (voucherType === "debit_note") {
      mainTable = "debit_note_vouchers";
      entriesTable = "debit_note_entries";
      itemsTable = null;
      historyTable = null;
      numField = "number";
    } else if (voucherType === "delivery_note") {
      mainTable = "delivery_items";
      entriesTable = "delivery_entries";
      itemsTable = null;
      historyTable = null;
      numField = "number";
    } else {
      mainTable = "voucher_main";
      entriesTable = "voucher_entries";
      itemsTable = null;
      historyTable = null;
      numField = "voucher_number";
    }

    // 1️⃣ Identify affected groups (prefix/FY or sales_type_id) for renumbering
    let selectCols = `id, date, ${numField} AS voucher_number`;
    if (voucherType === "sales") selectCols += ", sales_type_id";

    const [vouchers] = await conn.query(
      `SELECT ${selectCols} FROM ${mainTable} WHERE id IN (?)`,
      [ids]
    );

    const affectedGroups = new Set();
    const affectedSalesTypes = new Set();

    vouchers.forEach((v) => {
      if (voucherType === "sales" && v.sales_type_id) {
        affectedSalesTypes.add(v.sales_type_id);
      } else if (v.voucher_number && v.voucher_number.includes("/")) {
        const parts = v.voucher_number.split("/");
        if (parts.length >= 3) {
          affectedGroups.add(`${parts[0]}/${parts[1]}`);
        }
      }
    });

    // Revert stock batch quantities before deletion
    if (voucherType === "sales") {
      const [items] = await conn.query(
        "SELECT itemId, quantity, batchNumber FROM sales_voucher_items WHERE voucherId IN (?)",
        [ids]
      );
      for (const item of items) {
        if (!item.itemId) continue;
        const [stockRows] = await conn.query(
          "SELECT batches FROM stock_items WHERE id = ? AND company_id = ? AND owner_type = ? AND owner_id = ?",
          [item.itemId, companyId, ownerType, ownerId]
        );
        if (stockRows.length > 0) {
          const stockItem = stockRows[0];
          let batches = [];
          try {
            batches = stockItem.batches ? JSON.parse(stockItem.batches) : [];
          } catch (e) {
            batches = [];
          }

          const bName = item.batchNumber || "";
          const isEmptyBatchName = bName === "" || bName === null;

          const index = isEmptyBatchName
            ? batches.findIndex(b => b.batchName === null || b.batchName === "" || b.batchName === undefined)
            : batches.findIndex(b => String(b.batchName ?? "") === String(bName));

          if (index !== -1) {
            batches[index].batchQuantity = Number(batches[index].batchQuantity || 0) + Number(item.quantity || 0);
            await conn.query(
              "UPDATE stock_items SET batches = ? WHERE id = ?",
              [JSON.stringify(batches), item.itemId]
            );
          }
        }
      }
    } else if (voucherType === "purchase") {
      const numbers = vouchers.map((v) => v.voucher_number);
      if (numbers.length > 0) {
        const [historyRows] = await conn.query(
          "SELECT itemName, batchNumber, purchaseQuantity FROM purchase_history WHERE voucherNumber IN (?) AND companyId = ? AND ownerType = ? AND ownerId = ?",
          [numbers, companyId, ownerType, ownerId]
        );

        for (const hRow of historyRows) {
          const [itemRows] = await conn.query(
            "SELECT id, batches FROM stock_items WHERE name = ? AND company_id = ? AND owner_type = ? AND owner_id = ?",
            [hRow.itemName, companyId, ownerType, ownerId]
          );
          if (itemRows.length > 0) {
            const stockItem = itemRows[0];
            let batches = [];
            try {
              batches = stockItem.batches ? JSON.parse(stockItem.batches) : [];
            } catch (e) {
              batches = [];
            }

            const bName = hRow.batchNumber || "";
            const isEmptyBatchName = bName === "" || bName === null;

            const index = isEmptyBatchName
              ? batches.findIndex(b => b.batchName === null || b.batchName === "" || b.batchName === undefined)
              : batches.findIndex(b => String(b.batchName ?? "") === String(bName));

            if (index !== -1) {
              const newQty = Number(batches[index].batchQuantity || 0) - Number(hRow.purchaseQuantity || 0);
              batches[index].batchQuantity = newQty;
              
              if (newQty <= 0 && batches[index].mode === "purchase") {
                batches.splice(index, 1);
              }

              await conn.query(
                "UPDATE stock_items SET batches = ? WHERE id = ?",
                [JSON.stringify(batches), stockItem.id]
              );
            }
          }
        }
      }
    }

    // 2️⃣ Delete vouchers and related data
    if (voucherType === "sales" || voucherType === "purchase") {
      await conn.query(
        `DELETE FROM ${entriesTable} WHERE voucher_id IN (?) AND voucher_type = ?`,
        [ids, voucherType]
      );
      if (itemsTable)
        await conn.query(`DELETE FROM ${itemsTable} WHERE voucherId IN (?)`, [
          ids,
        ]);
      if (historyTable) {
        const numbers = vouchers.map((v) => v.voucher_number);
        await conn.query(`DELETE FROM ${historyTable} WHERE voucherNumber IN (?)`, [
          numbers,
        ]);
      }
      await conn.query(`DELETE FROM ${mainTable} WHERE id IN (?)`, [ids]);
    } else if (voucherType === "stock_journal") {
      await conn.query(`DELETE FROM stock_journal_entries WHERE voucher_id IN (?)`, [ids]);
      await conn.query(`DELETE FROM stock_journal_vouchers WHERE id IN (?)`, [ids]);
    } else if (voucherType === "credit_note") {
      await conn.query(`DELETE FROM credit_voucher_items WHERE voucher_id IN (?)`, [ids]);
      await conn.query(`DELETE FROM credit_voucher_accounts WHERE voucher_id IN (?)`, [ids]);
      await conn.query(`DELETE FROM credit_voucher_double_entry WHERE voucher_id IN (?)`, [ids]);
      await conn.query(`DELETE FROM credit_vouchers WHERE id IN (?)`, [ids]);
    } else if (voucherType === "debit_note") {
      await conn.query(`DELETE FROM debit_note_entries WHERE voucher_id IN (?)`, [ids]);
      await conn.query(`DELETE FROM debit_note_vouchers WHERE id IN (?)`, [ids]);
    } else if (voucherType === "delivery_note") {
      await conn.query(`DELETE FROM delivery_entries WHERE delivery_item_id IN (?)`, [ids]);
      await conn.query(`DELETE FROM delivery_items WHERE id IN (?)`, [ids]);
    } else {
      await conn.query(
        `DELETE FROM voucher_entries WHERE voucher_id IN (?) AND voucher_type = ?`,
        [ids, voucherType]
      );
      await conn.query(`DELETE FROM voucher_main WHERE id IN (?)`, [ids]);
    }

    // 3️⃣ Renumber for each affected group
    // Case A: Custom Sales Types
    for (const salesTypeId of affectedSalesTypes) {
      const sampleVoucher = vouchers.find((v) => v.sales_type_id === salesTypeId);
      await renumberVouchers(
        {
          companyId,
          ownerType,
          ownerId,
          voucherType: "sales",
          date: sampleVoucher?.date || new Date(),
          salesTypeId,
        },
        conn
      );
    }

    // Case B: Standard groups (PV, RV, etc.)
    for (const groupKey of affectedGroups) {
      const parts = groupKey.split("/");
      const prefix = parts[0];
      const fy = parts[1];

      // Find a voucher date for this FY to pass to renumberVouchers
      const sampleVoucher = vouchers.find((v) =>
        v.voucher_number.startsWith(`${prefix}/${fy}/`)
      );
      const sampleDate = sampleVoucher?.date || new Date();

      await renumberVouchers(
        {
          companyId,
          ownerType,
          ownerId,
          voucherType:
            voucherType === "sales" || voucherType === "purchase"
              ? voucherType
              : voucherType,
          date: sampleDate,
        },
        conn
      );
    }

    await conn.commit();
    res.status(200).json({
      success: true,
      message: `${ids.length} vouchers deleted and renumbered successfully`,
    });
  } catch (error) {
    if (conn) await conn.rollback();
    console.error("Error bulk deleting vouchers:", error);
    res.status(500).json({
      success: false,
      message: "Failed to bulk delete vouchers",
      error: error.message
    });
  } finally {
    if (conn) conn.release();
  }
});

router.put("/:id", async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: "Voucher ID is required" });
  }
  let {
    type,
    mode,
    date,
    number,
    narration,
    referenceNo,
    supplierInvoiceDate,
    entries = [],
    ownerType,
    ownerId,
    owner_type,
    owner_id,
  } = req.body;

  entries = entries.filter((entry) => Number(entry.ledgerId) > 0);

  // FINAL merged owner values (जो भी आए use करो)
  const finalOwnerType = ownerType || owner_type;
  const finalOwnerId = ownerId || owner_id;

  // VALIDATION FIXED
  if (!type || !date || !entries.length || !finalOwnerType || !finalOwnerId) {
    return res.status(400).json({
      message: "Missing required fields (ownerType or ownerId is missing)",
    });
  }

  // Auto-fix for single-entry mode
  if (mode === "single-entry" && entries.length === 1) {
    const debitEntry = entries[0];

    const balancingEntry = {
      id: "auto",
      ledgerId: debitEntry.ledgerId,
      amount: debitEntry.amount,
      type: debitEntry.type === "debit" ? "credit" : "debit",
      narration: debitEntry.narration || null,
      bankName: debitEntry.bankName || null,
      chequeNumber: debitEntry.chequeNumber || null,
      costCentreId: debitEntry.costCentreId || null,
    };

    entries.push(balancingEntry);
  }

  await ensureVoucherEntriesSeparated();
  const conn = await db.getConnection();
  await conn.beginTransaction();

  try {
    // ---------------------------------------
    // 1️⃣ UPDATE voucher_main
    // ---------------------------------------
    await conn.execute(
      `
      UPDATE voucher_main
      SET voucher_type = ?, voucher_number = ?, date = ?, narration = ?, 
          reference_no = ?, supplier_invoice_date = ?, owner_type = ?, owner_id = ?
      WHERE id = ?
      `,
      [
        type,
        number || null,
        date,
        narration || null,
        referenceNo || null,
        supplierInvoiceDate || null,
        finalOwnerType, // FIXED
        finalOwnerId, // FIXED
        id,
      ]
    );

    // ---------------------------------------
    // 2️⃣ DELETE old entries
    // ---------------------------------------
    await conn.execute(
      `DELETE FROM voucher_entries
       WHERE voucher_id = ?
         AND (
           voucher_type = ?
           OR (
             (voucher_type IS NULL OR voucher_type = '' OR voucher_type = 'accounting')
             AND NOT EXISTS (
               SELECT 1 FROM purchase_vouchers pv
               WHERE pv.id = voucher_entries.voucher_id AND LOWER(pv.mode) = 'accounting-invoice'
             )
             AND NOT EXISTS (
               SELECT 1 FROM sales_vouchers sv
               WHERE sv.id = voucher_entries.voucher_id AND LOWER(sv.mode) = 'accounting-invoice'
             )
           )
         )`,
      [id, type]
    );

    // ---------------------------------------
    // 3️⃣ INSERT updated entries
    // ---------------------------------------
    const entryValues = entries.map((entry) => [
      id,
      Number(entry.ledgerId),
      parseFloat(entry.amount || 0),
      entry.type || "debit",
      entry.narration || null,
      entry.bankName || null,
      entry.chequeNumber || null,
      entry.costCentreId || null,
      type,
    ]);

    await conn.query(
      `
      INSERT INTO voucher_entries
      (voucher_id, ledger_id, amount, entry_type, narration, bank_name, cheque_number, cost_centre_id, voucher_type)
      VALUES ?
      `,
      [entryValues]
    );

    await conn.commit();
    conn.release();

    // ================= CHRONOLOGICAL RENUMBERING =================
    // We need companyId here, but it might not be in req.body.
    // Try to get it from query if missing.
    const company_id = req.body.companyId || req.query.company_id;
    if (company_id) {
      await renumberVouchers({
        companyId: Number(company_id),
        ownerType: finalOwnerType,
        ownerId: Number(finalOwnerId),
        voucherType: type,
        date,
      });
    }

    res.status(200).json({
      success: true,
      message: "Voucher updated successfully",
      voucherId: id,
    });
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error("❌ Update failed:", err);

    res.status(500).json({
      success: false,
      message: "Failed to update voucher",
      error: err.message,
    });
  }
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;
  // Validate
  if (!id) {
    return res.status(400).json({ message: "Voucher ID is required" });
  }

  try {
    await ensureVoucherEntriesSeparated();
    // ---------------------------------------
    // 1️⃣ Get voucher_main record
    // ---------------------------------------
    // optional: require company_id to ensure company-scoped access
    // Accept both query names for company id
    const company_id = req.query.company_id || req.query.companyId;

    const [voucherRows] = await db.execute(
      `
      SELECT 
        v.id,
        v.voucher_number AS number,
        v.voucher_type AS type,
        v.date,
        v.narration,
        v.reference_no,
        v.supplier_invoice_date,
        v.owner_type,
        v.owner_id,
        v.company_id
      FROM voucher_main v 
      WHERE v.id = ?
      ${company_id ? ' AND v.company_id = ?' : ''}
      `,
      company_id ? [id, company_id] : [id]
    );

    if (voucherRows.length === 0) {
      return res.status(404).json({ message: "Voucher not found" });
    }

    const voucher = voucherRows[0];

    // ---------------------------------------
    // 2️⃣ Get entries for this voucher
    // ---------------------------------------
    const [entryRows] = await db.execute(
      `
      SELECT 
        e.id,
        e.ledger_id,
        e.amount,
        e.entry_type AS type,
        e.narration,
        e.bank_name,
        e.cheque_number,
        e.cost_centre_id
      FROM voucher_entries e
      WHERE e.voucher_id = ?
        AND (
          e.voucher_type = ?
          OR (
            (e.voucher_type IS NULL OR e.voucher_type = '' OR e.voucher_type = 'accounting')
            AND NOT EXISTS (
              SELECT 1 FROM purchase_vouchers pv
              WHERE pv.id = e.voucher_id AND LOWER(pv.mode) = 'accounting-invoice'
            )
            AND NOT EXISTS (
              SELECT 1 FROM sales_vouchers sv
              WHERE sv.id = e.voucher_id AND LOWER(sv.mode) = 'accounting-invoice'
            )
          )
        )
      ORDER BY e.id ASC
      `,
      [id, voucher.type]
    );

    // ---------------------------------------
    // 3️⃣ Final response
    // ---------------------------------------
    return res.status(200).json({
      data: {
        ...voucher,
        entries: entryRows,
      },
    });
  } catch (error) {
    console.error("❌ Error fetching voucher:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch voucher",
      error: error.message,
    });
  }
});

router.post("/renumber-manual", async (req, res) => {
  const { companyId, ownerType, ownerId, voucherType, date } = req.body;
  
  if (!companyId || !ownerType || !ownerId || !voucherType || !date) {
    return res.status(400).json({ success: false, message: "Missing required fields" });
  }

  try {
    await renumberVouchers({
      companyId,
      ownerType,
      ownerId,
      voucherType,
      date
    });
    res.json({ success: true, message: "Manual renumbering completed successfully" });
  } catch (error) {
    console.error("Manual renumbering error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
