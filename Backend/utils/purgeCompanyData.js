"use strict";

const { deleteEntriesFor } = require('./voucherEntryScope');

const VOUCHER_SOURCES = [
  ['sales', 'sales_vouchers'],
  ['purchase', 'purchase_vouchers'],
  ['voucher', 'voucher_main'],
  ['debit_note', 'debit_note_vouchers'],
  ['credit_note', 'credit_vouchers'],
  ['stock_journal', 'stock_journal_vouchers'],
  ['sales_order', 'sales_orders'],
  ['purchase_order', 'purchase_orders'],
];

const COMPANY_REF_COLUMNS = [
  'company_id',
  'companyId',
  'source_company_id',
  'target_company_id',
  'synced_from_company_id',
  'synced_to_company_id',
];

const deleteOwnedEntries = async (conn, companyId, source, ids) => {
  if (!ids.length) return 0;

  if (source === 'sales') {
    const [rows] = await conn.query(
      `SELECT id, number, mode FROM sales_vouchers WHERE company_id = ? AND id IN (?)`,
      [companyId, ids]
    );
    const found = rows.map((row) => row.id);
    if (!found.length) return 0;
    const numbers = rows.map((row) => row.number).filter(Boolean);
    const accountingIds = rows.filter((row) => row.mode === 'accounting-invoice').map((row) => row.id);
    await conn.query(`DELETE FROM sales_voucher_items WHERE voucherId IN (?)`, [found]);
    if (numbers.length) await conn.query(`DELETE FROM sale_history WHERE voucherNumber IN (?)`, [numbers]);
    if (accountingIds.length) {
      await deleteEntriesFor(conn, accountingIds, 'sales');
    }
    await conn.query(`DELETE FROM sales_vouchers WHERE company_id = ? AND id IN (?)`, [companyId, found]);
    return found.length;
  }

  if (source === 'purchase') {
    const [rows] = await conn.query(
      `SELECT id, number, mode FROM purchase_vouchers WHERE company_id = ? AND id IN (?)`,
      [companyId, ids]
    );
    const found = rows.map((row) => row.id);
    if (!found.length) return 0;
    const numbers = rows.map((row) => row.number).filter(Boolean);
    const accountingIds = rows.filter((row) => row.mode === 'accounting-invoice').map((row) => row.id);
    await conn.query(`DELETE FROM purchase_voucher_items WHERE voucherId IN (?)`, [found]);
    if (numbers.length) {
      await conn.query(
        `DELETE FROM purchase_history WHERE companyId = ? AND voucherNumber IN (?)`,
        [String(companyId), numbers]
      );
    }
    if (accountingIds.length) {
      await deleteEntriesFor(conn, accountingIds, 'purchase');
    }
    await conn.query(`DELETE FROM purchase_vouchers WHERE company_id = ? AND id IN (?)`, [companyId, found]);
    return found.length;
  }

  if (source === 'voucher') {
    const [rows] = await conn.query(
      `SELECT id FROM voucher_main WHERE company_id = ? AND id IN (?)`,
      [companyId, ids]
    );
    const found = rows.map((row) => row.id);
    if (!found.length) return 0;
    await conn.query(
      `DELETE ve FROM voucher_entries ve
       JOIN voucher_main vm ON vm.id = ve.voucher_id AND ve.voucher_type = vm.voucher_type
       WHERE vm.id IN (?)`,
      [found]
    );
    await conn.query(`DELETE FROM voucher_main WHERE company_id = ? AND id IN (?)`, [companyId, found]);
    return found.length;
  }

  if (source === 'debit_note') {
    const [rows] = await conn.query(
      `SELECT id FROM debit_note_vouchers WHERE company_id = ? AND id IN (?)`,
      [companyId, ids]
    );
    const found = rows.map((row) => row.id);
    if (!found.length) return 0;
    await conn.query(`DELETE FROM debit_note_entries WHERE voucher_id IN (?)`, [found]);
    await conn.query(`DELETE FROM debit_note_vouchers WHERE company_id = ? AND id IN (?)`, [companyId, found]);
    return found.length;
  }

  if (source === 'credit_note') {
    const [rows] = await conn.query(
      `SELECT id FROM credit_vouchers WHERE company_id = ? AND id IN (?)`,
      [companyId, ids]
    );
    const found = rows.map((row) => row.id);
    if (!found.length) return 0;
    await conn.query(`DELETE FROM credit_voucher_items WHERE voucher_id IN (?)`, [found]);
    await conn.query(`DELETE FROM credit_voucher_accounts WHERE voucher_id IN (?)`, [found]);
    await conn.query(`DELETE FROM credit_voucher_double_entry WHERE voucher_id IN (?)`, [found]);
    await conn.query(`DELETE FROM credit_vouchers WHERE company_id = ? AND id IN (?)`, [companyId, found]);
    return found.length;
  }

  if (source === 'stock_journal') {
    const [rows] = await conn.query(
      `SELECT id FROM stock_journal_vouchers WHERE company_id = ? AND id IN (?)`,
      [companyId, ids]
    );
    const found = rows.map((row) => row.id);
    if (!found.length) return 0;
    await conn.query(`DELETE FROM stock_journal_entries WHERE voucher_id IN (?)`, [found]);
    await conn.query(`DELETE FROM stock_journal_vouchers WHERE company_id = ? AND id IN (?)`, [companyId, found]);
    return found.length;
  }

  if (source === 'sales_order') {
    const [rows] = await conn.query(
      `SELECT id FROM sales_orders WHERE company_id = ? AND id IN (?)`,
      [companyId, ids]
    );
    const found = rows.map((row) => row.id);
    if (!found.length) return 0;
    await conn.query(`DELETE FROM sales_order_items WHERE salesOrderId IN (?)`, [found]);
    await conn.query(`DELETE FROM sales_orders WHERE company_id = ? AND id IN (?)`, [companyId, found]);
    return found.length;
  }

  if (source === 'purchase_order') {
    const [rows] = await conn.query(
      `SELECT id FROM purchase_orders WHERE company_id = ? AND id IN (?)`,
      [companyId, ids]
    );
    const found = rows.map((row) => row.id);
    if (!found.length) return 0;
    await conn.query(`DELETE FROM purchase_order_items WHERE purchase_order_id IN (?)`, [found]);
    await conn.query(`DELETE FROM purchase_orders WHERE company_id = ? AND id IN (?)`, [companyId, found]);
    return found.length;
  }

  return 0;
};

const purgeCompanyData = async (conn, companyId) => {
  const idNum = Number(companyId);
  const idStr = String(companyId);
  const cleared = [];

  for (const [source, table] of VOUCHER_SOURCES) {
    try {
      const [rows] = await conn.query(`SELECT id FROM \`${table}\` WHERE company_id = ?`, [idNum]);
      const ids = rows.map((row) => row.id);
      if (ids.length) {
        await deleteOwnedEntries(conn, idNum, source, ids);
        cleared.push(`${source}:${ids.length}`);
      }
    } catch (err) {
      console.warn(`Company purge skipped ${source}:`, err.message);
    }
  }

  const [columns] = await conn.query(
    `SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND COLUMN_NAME IN (?)
       AND TABLE_NAME <> 'tbcompanies'`,
    [COMPANY_REF_COLUMNS]
  );

  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  try {
    for (const { tableName, columnName } of columns) {
      try {
        const [result] = await conn.query(
          `DELETE FROM \`${tableName}\` WHERE \`${columnName}\` = ? OR \`${columnName}\` = ?`,
          [idNum, idStr]
        );
        if (result.affectedRows > 0) {
          cleared.push(`${tableName}.${columnName}:${result.affectedRows}`);
        }
      } catch (err) {
        console.warn(`Company purge skipped ${tableName}.${columnName}:`, err.message);
      }
    }

    const [companyResult] = await conn.query('DELETE FROM tbcompanies WHERE id = ?', [idNum]);
    if (!companyResult.affectedRows) {
      const error = new Error('Company not found');
      error.status = 404;
      throw error;
    }
  } finally {
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
  }

  return cleared;
};

module.exports = {
  deleteOwnedEntries,
  purgeCompanyData,
  VOUCHER_SOURCES,
};