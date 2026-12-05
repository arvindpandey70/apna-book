const db = require("../db");

const ACCOUNTING_TYPES = ["payment", "receipt", "contra", "journal", "bank"];

function normalizeEntryType(voucherType) {
  const type = String(voucherType || "").trim().toLowerCase();
  if (type === "purchase_rcm" || type === "rcm") return "purchase";
  if (type === "sale") return "sales";
  return type || "accounting";
}

/**
 * Ledger ids must belong to this company. company_id 0 is the shared template set.
 * Throws Error with status 400 when an id is missing or owned by another company.
 */
async function assertLedgersInCompany(executor, ledgerIds, companyId) {
  const ids = [
    ...new Set(
      (ledgerIds || [])
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0)
    ),
  ];

  if (!ids.length) {
    const err = new Error("At least one ledger is required");
    err.status = 400;
    throw err;
  }

  const [rows] = await executor.query(
    "SELECT id, company_id FROM ledgers WHERE id IN (?)",
    [ids]
  );
  const companyOf = new Map(rows.map((row) => [Number(row.id), Number(row.company_id)]));
  const company = Number(companyId);
  const foreign = ids.filter((id) => {
    if (!companyOf.has(id)) return true;
    const ownerCompany = companyOf.get(id);
    return ownerCompany !== 0 && ownerCompany !== company;
  });

  if (foreign.length) {
    const err = new Error(
      "One or more ledgers do not belong to this company"
    );
    err.status = 400;
    throw err;
  }
}

/**
 * Newly inserted rows keep the column default ("accounting") until tagged.
 * Only untouched default rows are updated, so another voucher family that
 * already has its own type on the same numeric id is left alone.
 */
async function tagNewEntries(executor, voucherId, voucherType) {
  const type = normalizeEntryType(voucherType);
  await executor.query(
    "UPDATE voucher_entries SET voucher_type = ? WHERE voucher_id = ? AND voucher_type = 'accounting'",
    [type, voucherId]
  );
}

async function deleteEntriesFor(executor, voucherIds, voucherType) {
  const ids = (Array.isArray(voucherIds) ? voucherIds : [voucherIds])
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id) && id > 0);
  if (!ids.length) return;
  await executor.query(
    "DELETE FROM voucher_entries WHERE voucher_id IN (?) AND voucher_type = ?",
    [ids, normalizeEntryType(voucherType)]
  );
}

/**
 * Payment, purchase and sales vouchers share voucher_entries and can reuse the
 * same numeric id. Keep each row on the parent whose company owns the ledger,
 * and drop rows that belong to neither parent.
 */
async function repairSharedVoucherEntries(executor = db) {
  await executor.query(
    `UPDATE voucher_entries ve
     JOIN voucher_main vm ON vm.id = ve.voucher_id AND ve.voucher_type = vm.voucher_type
     JOIN ledgers l ON l.id = ve.ledger_id
     LEFT JOIN purchase_vouchers pv ON pv.id = ve.voucher_id AND ve.voucher_type = 'purchase' AND pv.company_id = l.company_id
     LEFT JOIN sales_vouchers sv ON sv.id = ve.voucher_id AND ve.voucher_type = 'sales' AND sv.company_id = l.company_id
     SET ve.voucher_type = vm.voucher_type
     WHERE l.company_id = vm.company_id
       AND ve.voucher_type <> vm.voucher_type
       AND pv.id IS NULL
       AND sv.id IS NULL`
  );

  await executor.query(
    `UPDATE voucher_entries ve
     JOIN purchase_vouchers pv ON pv.id = ve.voucher_id AND ve.voucher_type = 'purchase'
     JOIN ledgers l ON l.id = ve.ledger_id
     LEFT JOIN voucher_main vm ON vm.id = ve.voucher_id AND ve.voucher_type = vm.voucher_type AND vm.company_id = l.company_id
     LEFT JOIN sales_vouchers sv ON sv.id = ve.voucher_id AND ve.voucher_type = 'sales' AND sv.company_id = l.company_id AND sv.mode = 'accounting-invoice'
     SET ve.voucher_type = 'purchase'
     WHERE l.company_id = pv.company_id
       AND ve.voucher_type <> 'purchase'
       AND vm.id IS NULL
       AND sv.id IS NULL`
  );

  await executor.query(
    `UPDATE voucher_entries ve
     JOIN sales_vouchers sv ON sv.id = ve.voucher_id AND ve.voucher_type = 'sales' AND sv.mode = 'accounting-invoice'
     JOIN ledgers l ON l.id = ve.ledger_id
     LEFT JOIN voucher_main vm ON vm.id = ve.voucher_id AND ve.voucher_type = vm.voucher_type AND vm.company_id = l.company_id
     LEFT JOIN purchase_vouchers pv ON pv.id = ve.voucher_id AND ve.voucher_type = 'purchase' AND pv.company_id = l.company_id
     SET ve.voucher_type = 'sales'
     WHERE l.company_id = sv.company_id
       AND ve.voucher_type <> 'sales'
       AND vm.id IS NULL
       AND pv.id IS NULL`
  );

  const [result] = await executor.query(
    `DELETE ve FROM voucher_entries ve
     JOIN voucher_main vm ON vm.id = ve.voucher_id AND ve.voucher_type = vm.voucher_type
     JOIN ledgers l ON l.id = ve.ledger_id
     LEFT JOIN purchase_vouchers pv ON pv.id = ve.voucher_id AND ve.voucher_type = 'purchase' AND pv.company_id = l.company_id
     LEFT JOIN sales_vouchers sv ON sv.id = ve.voucher_id AND ve.voucher_type = 'sales' AND sv.company_id = l.company_id
     WHERE l.company_id <> 0
       AND l.company_id <> vm.company_id
       AND pv.id IS NULL
       AND sv.id IS NULL`
  );

  return { removedForeignEntries: result?.affectedRows || 0 };
}

module.exports = {
  ACCOUNTING_TYPES,
  normalizeEntryType,
  assertLedgersInCompany,
  tagNewEntries,
  deleteEntriesFor,
  repairSharedVoucherEntries,
};
