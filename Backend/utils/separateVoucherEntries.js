const db = require("../db");

const UNTYPED = `(ve.voucher_type IS NULL OR TRIM(ve.voucher_type) = '' OR LOWER(TRIM(ve.voucher_type)) = 'accounting')`;

function amountOf(row) {
  return Number(row.amount) || 0;
}

function isCredit(row) {
  return String(row.entry_type || "").toLowerCase() === "credit";
}

function isTransfer(row) {
  const narration = String(row.narration || "");
  return narration.startsWith("PROFIT_TR:") || narration.startsWith("LOSS_TR:");
}

function sums(rows) {
  let debit = 0;
  let credit = 0;
  for (const row of rows) {
    const amount = amountOf(row);
    if (isCredit(row)) credit += amount;
    else debit += amount;
  }
  return {
    debit,
    credit,
    balanced: Math.abs(debit - credit) < 0.05,
  };
}

function invoiceTotal(row) {
  const total = Number(row.total);
  if (total > 0) return total;
  const computed =
    Number(row.subtotal || 0) +
    Number(row.cgstTotal || 0) +
    Number(row.sgstTotal || 0) +
    Number(row.igstTotal || 0) -
    Number(row.discountTotal || 0);
  return computed > 0 ? computed : 0;
}

function findBalancedSlice(entries, target, partyId) {
  const count = entries.length;
  if (!target || count < 2) return null;

  let best = null;
  const consider = (take, rest) => {
    if (!take.length || !rest.length) return;
    const takeSum = sums(take);
    const restSum = sums(rest);
    if (!takeSum.balanced || !restSum.balanced) return;
    if (Math.abs(takeSum.debit - target) >= 0.05) return;
    const hasParty =
      partyId &&
      take.some((row) => Number(row.ledger_id) === Number(partyId));
    if (
      !best ||
      (hasParty && !best.hasParty) ||
      (hasParty === best.hasParty && take.length < best.take.length)
    ) {
      best = { take, rest, hasParty };
    }
  };

  if (count <= 18) {
    const limit = 1 << count;
    for (let mask = 1; mask < limit - 1; mask += 1) {
      const take = [];
      const rest = [];
      for (let index = 0; index < count; index += 1) {
        if (mask & (1 << index)) take.push(entries[index]);
        else rest.push(entries[index]);
      }
      consider(take, rest);
    }
    return best;
  }

  for (let start = 0; start < count; start += 1) {
    let debit = 0;
    let credit = 0;
    for (let end = start; end < count; end += 1) {
      const amount = amountOf(entries[end]);
      if (isCredit(entries[end])) credit += amount;
      else debit += amount;
      if (end === count - 1 && start === 0) continue;
      if (Math.abs(debit - credit) >= 0.05 || Math.abs(debit - target) >= 0.05) {
        continue;
      }
      consider(entries.slice(start, end + 1), [
        ...entries.slice(0, start),
        ...entries.slice(end + 1),
      ]);
    }
  }
  return best;
}

async function ensureVoucherTypeColumn() {
  const [columns] = await db.query(
    "SHOW COLUMNS FROM voucher_entries LIKE 'voucher_type'"
  );
  if (columns.length) return;
  await db.query(
    "ALTER TABLE voucher_entries ADD COLUMN voucher_type VARCHAR(50) NULL DEFAULT 'accounting'"
  );
}

async function tagExclusiveRows() {
  await db.query(`
    UPDATE voucher_entries ve
    JOIN voucher_main vm ON vm.id = ve.voucher_id
    LEFT JOIN purchase_vouchers pv
      ON pv.id = ve.voucher_id AND LOWER(pv.mode) = 'accounting-invoice'
    LEFT JOIN sales_vouchers sv
      ON sv.id = ve.voucher_id AND LOWER(sv.mode) = 'accounting-invoice'
    SET ve.voucher_type = vm.voucher_type
    WHERE pv.id IS NULL
      AND sv.id IS NULL
      AND vm.voucher_type IS NOT NULL
      AND TRIM(vm.voucher_type) <> ''
      AND ${UNTYPED}
  `);

  await db.query(`
    UPDATE voucher_entries ve
    JOIN purchase_vouchers pv
      ON pv.id = ve.voucher_id AND LOWER(pv.mode) = 'accounting-invoice'
    LEFT JOIN voucher_main vm ON vm.id = ve.voucher_id
    LEFT JOIN sales_vouchers sv
      ON sv.id = ve.voucher_id AND LOWER(sv.mode) = 'accounting-invoice'
    SET ve.voucher_type = 'purchase'
    WHERE vm.id IS NULL
      AND sv.id IS NULL
      AND ${UNTYPED}
  `);

  await db.query(`
    UPDATE voucher_entries ve
    JOIN sales_vouchers sv
      ON sv.id = ve.voucher_id AND LOWER(sv.mode) = 'accounting-invoice'
    LEFT JOIN voucher_main vm ON vm.id = ve.voucher_id
    LEFT JOIN purchase_vouchers pv
      ON pv.id = ve.voucher_id AND LOWER(pv.mode) = 'accounting-invoice'
    SET ve.voucher_type = 'sales'
    WHERE vm.id IS NULL
      AND pv.id IS NULL
      AND ${UNTYPED}
  `);
}

async function tagIds(ids, voucherType) {
  if (!ids.length || !voucherType) return;
  const placeholders = ids.map(() => "?").join(",");
  await db.query(
    `UPDATE voucher_entries SET voucher_type = ? WHERE id IN (${placeholders})`,
    [voucherType, ...ids]
  );
}

async function splitOne(voucherId, entries, invoice, invoiceType) {
  if (!invoice || !entries.length) return entries;

  const matched = findBalancedSlice(
    entries,
    invoiceTotal(invoice),
    invoice.partyId
  );
  if (matched) {
    await tagIds(
      matched.take.map((row) => row.id),
      invoiceType
    );
    return matched.rest;
  }

  const blankLedger = entries.filter((row) => !Number(row.ledger_id));
  const namedLedger = entries.filter((row) => Number(row.ledger_id));
  if (blankLedger.length && namedLedger.length) {
    await tagIds(
      blankLedger.map((row) => row.id),
      invoiceType
    );
    return namedLedger;
  }
  if (blankLedger.length && !namedLedger.length) {
    await tagIds(
      blankLedger.map((row) => row.id),
      invoiceType
    );
    return [];
  }

  return entries;
}

async function splitCollisions() {
  const [rows] = await db.query(`
    SELECT DISTINCT ve.voucher_id
    FROM voucher_entries ve
    JOIN voucher_main vm ON vm.id = ve.voucher_id
    WHERE ${UNTYPED}
      AND (
        EXISTS (
          SELECT 1 FROM purchase_vouchers pv
          WHERE pv.id = ve.voucher_id AND LOWER(pv.mode) = 'accounting-invoice'
        )
        OR EXISTS (
          SELECT 1 FROM sales_vouchers sv
          WHERE sv.id = ve.voucher_id AND LOWER(sv.mode) = 'accounting-invoice'
        )
      )
  `);

  for (const row of rows) {
    const voucherId = row.voucher_id;
    const [entries] = await db.query(
      `SELECT id, ledger_id, ledger_name, amount, entry_type, narration
       FROM voucher_entries ve
       WHERE ve.voucher_id = ? AND ${UNTYPED}
       ORDER BY ve.id ASC`,
      [voucherId]
    );
    if (!entries.length) continue;

    const [mainRows] = await db.query(
      "SELECT voucher_type FROM voucher_main WHERE id = ? LIMIT 1",
      [voucherId]
    );
    const mainType = mainRows[0]?.voucher_type || "payment";

    const transfers = entries.filter(isTransfer);
    let pool = entries.filter((entry) => !isTransfer(entry));
    if (transfers.length) {
      await tagIds(
        transfers.map((entry) => entry.id),
        mainType
      );
    }

    const [purchaseRows] = await db.query(
      `SELECT total, subtotal, cgstTotal, sgstTotal, igstTotal, discountTotal, partyId
       FROM purchase_vouchers
       WHERE id = ? AND LOWER(mode) = 'accounting-invoice'
       LIMIT 1`,
      [voucherId]
    );
    const [salesRows] = await db.query(
      `SELECT total, subtotal, cgstTotal, sgstTotal, igstTotal, discountTotal, partyId
       FROM sales_vouchers
       WHERE id = ? AND LOWER(mode) = 'accounting-invoice'
       LIMIT 1`,
      [voucherId]
    );

    const beforePurchase = pool.length;
    pool = await splitOne(voucherId, pool, purchaseRows[0], "purchase");
    const beforeSales = pool.length;
    pool = await splitOne(voucherId, pool, salesRows[0], "sales");
    const claimed = pool.length !== beforePurchase || pool.length !== beforeSales;

    if (!pool.length) continue;

    if (claimed || (!purchaseRows[0] && !salesRows[0])) {
      await tagIds(
        pool.map((entry) => entry.id),
        mainType
      );
    } else {
      console.warn(
        `voucher_entries id ${voucherId} overlaps another voucher and could not be split safely`
      );
    }
  }
}

async function separateVoucherEntries() {
  await ensureVoucherTypeColumn();
  await tagExclusiveRows();
  await splitCollisions();
}

module.exports = { separateVoucherEntries };
