const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middlewares/authMiddleware');
const { deleteEntriesFor } = require('../utils/voucherEntryScope');

// Get all traders (employees from tbemployees) with their details and company counts
router.get('/', authMiddleware, async (req, res) => {
    try {
        const { role } = req.user;
        if (role !== 'super_admin') {
            return res.status(403).json({ error: 'Unauthorized. Super Admin only.' });
        }

        const [traders] = await db.query(`
      SELECT 
        e.id, 
        e.firstName, 
        e.lastName, 
        e.email, 
        e.phoneNumber as phone, 
        e.pan, 
        e.userLimit, 
        e.created_at
      FROM tbemployees e
      ORDER BY e.created_at DESC
    `);

        const [companies] = await db.query(`
      SELECT
        c.id,
        c.name,
        c.gst_number,
        c.financial_year,
        c.state,
        c.employee_id,
        c.email
      FROM tbcompanies c
      ORDER BY c.name ASC
    `);

        const withCompanies = traders.map((trader) => {
            const owned = companies.filter((company) => {
                if (Number(company.employee_id) === Number(trader.id)) return true;
                const unassigned = company.employee_id == null || Number(company.employee_id) === 0;
                const traderEmail = String(trader.email || '').trim().toLowerCase();
                const companyEmail = String(company.email || '').trim().toLowerCase();
                return unassigned && traderEmail && traderEmail === companyEmail;
            });

            return {
                ...trader,
                company_count: owned.length,
                companies: owned.map((company) => ({
                    id: company.id,
                    name: company.name,
                    gst_number: company.gst_number,
                    financial_year: company.financial_year,
                    state: company.state,
                })),
            };
        });

        res.json(withCompanies);
    } catch (err) {
        console.error('Error fetching traders:', err);
        res.status(500).json({ error: err.message });
    }
});

// Update trader limit
router.patch('/:id/limit', authMiddleware, async (req, res) => {
    const { id } = req.params;
    const { userLimit } = req.body;

    try {
        if (req.user.role !== 'super_admin') {
            return res.status(403).json({ error: 'Unauthorized.' });
        }

        await db.query('UPDATE tbemployees SET userLimit = ? WHERE id = ?', [userLimit, id]);
        res.json({ message: 'User limit updated successfully', id, userLimit });
    } catch (err) {
        console.error('Error updating trader limit:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get specific trader details, companies, and credentials
router.get('/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    try {
        if (req.user.role !== 'super_admin') {
            return res.status(403).json({ error: 'Unauthorized.' });
        }

        // Get trader info
        const [trader] = await db.query('SELECT firstName, lastName, email, phoneNumber, pan FROM tbemployees WHERE id = ?', [id]);
        if (trader.length === 0) return res.status(404).json({ error: 'Trader not found' });

        // One user and the latest subscription per company, so a company is not repeated.
        const [companies] = await db.query(`
            SELECT 
                c.id, c.name, c.financial_year, c.address, c.gst_number, c.state,
                c.pan_number, c.phone_number, c.email, c.pin, c.company_type, c.created_at,
                u.username,
                s.start_date as purchaseDate,
                s.is_trial,
                s.status as subscription_status,
                s.end_date,
                DATEDIFF(s.end_date, NOW()) as daysRemaining
            FROM tbcompanies c
            LEFT JOIN tbusers u ON u.id = (
                SELECT MIN(u2.id) FROM tbusers u2 WHERE u2.company_id = c.id
            )
            LEFT JOIN company_subscriptions s ON s.id = (
                SELECT MAX(s2.id) FROM company_subscriptions s2 WHERE s2.company_id = c.id
            )
            WHERE c.employee_id = ?
               OR (
                    (c.employee_id IS NULL OR c.employee_id = 0)
                    AND EXISTS (
                        SELECT 1 FROM tbemployees e
                        WHERE e.id = ?
                          AND e.email IS NOT NULL
                          AND TRIM(e.email) <> ''
                          AND LOWER(TRIM(c.email)) = LOWER(TRIM(e.email))
                    )
               )
            ORDER BY c.name ASC
        `, [id, id]);

        res.json({
            info: trader[0],
            companies: companies
        });
    } catch (err) {
        console.error('Error fetching trader details:', err);
        res.status(500).json({ error: err.message });
    }
});

const safeRows = async (sql, params) => {
    try {
        const [rows] = await db.query(sql, params);
        return rows;
    } catch (err) {
        console.warn('Company usage query skipped:', err.message);
        return [];
    }
};

const firstNumber = (rows, key) => Number(rows[0]?.[key] || 0);

// Company books: which records this company uses, and how many vouchers are saved
router.get('/company/:companyId/usage', authMiddleware, async (req, res) => {
    const { companyId } = req.params;
    try {
        if (req.user.role !== 'super_admin') {
            return res.status(403).json({ error: 'Unauthorized.' });
        }

        const companies = await safeRows(
            `SELECT id, name, gst_number, pan_number, state, financial_year, books_beginning_year, created_at
             FROM tbcompanies WHERE id = ?`,
            [companyId]
        );
        if (!companies.length) return res.status(404).json({ error: 'Company not found' });

        const [databaseRow] = await safeRows('SELECT DATABASE() AS name');
        const sales = await safeRows(
            `SELECT COUNT(*) AS total, COALESCE(SUM(total), 0) AS amount,
                    SUM(CASE WHEN mode = 'accounting-invoice' THEN 1 ELSE 0 END) AS accounting_count,
                    SUM(CASE WHEN mode IS NULL OR mode <> 'accounting-invoice' THEN 1 ELSE 0 END) AS item_count,
                    MAX(date) AS last_date
             FROM sales_vouchers WHERE company_id = ?`,
            [companyId]
        );
        const purchases = await safeRows(
            `SELECT COUNT(*) AS total, COALESCE(SUM(total), 0) AS amount,
                    SUM(CASE WHEN mode = 'accounting-invoice' THEN 1 ELSE 0 END) AS accounting_count,
                    SUM(CASE WHEN mode IS NULL OR mode <> 'accounting-invoice' THEN 1 ELSE 0 END) AS item_count,
                    MAX(date) AS last_date
             FROM purchase_vouchers WHERE company_id = ?`,
            [companyId]
        );
        const voucherTypes = await safeRows(
            `SELECT COALESCE(NULLIF(TRIM(voucher_type), ''), 'other') AS type,
                    COUNT(*) AS total, MAX(date) AS last_date
             FROM voucher_main WHERE company_id = ?
             GROUP BY type ORDER BY total DESC`,
            [companyId]
        );

        const masterTables = [
            ['Ledgers', 'ledgers'],
            ['Ledger groups', 'ledger_groups'],
            ['Stock items', 'stock_items'],
            ['Godowns', 'godowns'],
        ];
        const voucherTables = [
            ['Debit notes', 'debit_note_vouchers'],
            ['Credit notes', 'credit_vouchers'],
            ['Stock journal', 'stock_journal_vouchers'],
            ['Sales orders', 'sales_orders'],
            ['Purchase orders', 'purchase_orders'],
        ];

        const masters = [];
        for (const [label, table] of masterTables) {
            const rows = await safeRows(`SELECT COUNT(*) AS total FROM \`${table}\` WHERE company_id = ?`, [companyId]);
            masters.push({ label, count: firstNumber(rows, 'total') });
        }

        const extraVouchers = [];
        for (const [label, table] of voucherTables) {
            const rows = await safeRows(`SELECT COUNT(*) AS total FROM \`${table}\` WHERE company_id = ?`, [companyId]);
            extraVouchers.push({ label, count: firstNumber(rows, 'total') });
        }

        const logins = await safeRows(
            `SELECT id, username, email, status, last_login FROM tbusers WHERE company_id = ? ORDER BY id`,
            [companyId]
        );

        const salesEntries = await safeRows(
            `SELECT id, number, date, total AS amount, mode
             FROM sales_vouchers WHERE company_id = ? ORDER BY date DESC, id DESC LIMIT 300`,
            [companyId]
        );
        const purchaseEntries = await safeRows(
            `SELECT id, number, date, total AS amount, mode
             FROM purchase_vouchers WHERE company_id = ? ORDER BY date DESC, id DESC LIMIT 300`,
            [companyId]
        );
        const voucherEntries = await safeRows(
            `SELECT id, voucher_number AS number, date, voucher_type AS mode
             FROM voucher_main WHERE company_id = ? ORDER BY date DESC, id DESC LIMIT 300`,
            [companyId]
        );
        const debitEntries = await safeRows(
            `SELECT id, number, date FROM debit_note_vouchers WHERE company_id = ? ORDER BY date DESC, id DESC LIMIT 300`,
            [companyId]
        );
        const creditEntries = await safeRows(
            `SELECT id, number, date FROM credit_vouchers WHERE company_id = ? ORDER BY date DESC, id DESC LIMIT 300`,
            [companyId]
        );
        const stockEntries = await safeRows(
            `SELECT id, number, date FROM stock_journal_vouchers WHERE company_id = ? ORDER BY date DESC, id DESC LIMIT 300`,
            [companyId]
        );
        const salesOrderEntries = await safeRows(
            `SELECT id, number, date FROM sales_orders WHERE company_id = ? ORDER BY date DESC, id DESC LIMIT 300`,
            [companyId]
        );
        const purchaseOrderEntries = await safeRows(
            `SELECT id, number, date FROM purchase_orders WHERE company_id = ? ORDER BY date DESC, id DESC LIMIT 300`,
            [companyId]
        );

        const asEntry = (source, row) => ({
            source,
            id: row.id,
            number: row.number || row.voucher_number || '',
            date: row.date || null,
            amount: row.amount != null ? Number(row.amount) : null,
            detail: row.mode || null,
        });

        const salesRow = sales[0] || {};
        const purchaseRow = purchases[0] || {};
        const otherCount = voucherTypes.reduce((sum, row) => sum + Number(row.total || 0), 0)
            + extraVouchers.reduce((sum, row) => sum + row.count, 0);

        res.json({
            company: companies[0],
            database: databaseRow?.name || null,
            masters,
            sales: {
                count: Number(salesRow.total || 0),
                amount: Number(salesRow.amount || 0),
                itemCount: Number(salesRow.item_count || 0),
                accountingCount: Number(salesRow.accounting_count || 0),
                lastDate: salesRow.last_date || null,
            },
            purchase: {
                count: Number(purchaseRow.total || 0),
                amount: Number(purchaseRow.amount || 0),
                itemCount: Number(purchaseRow.item_count || 0),
                accountingCount: Number(purchaseRow.accounting_count || 0),
                lastDate: purchaseRow.last_date || null,
            },
            otherVouchers: voucherTypes.map((row) => ({
                label: row.type,
                count: Number(row.total || 0),
                lastDate: row.last_date || null,
            })),
            extraVouchers,
            logins,
            entries: [
                ...salesEntries.map((row) => asEntry('sales', row)),
                ...purchaseEntries.map((row) => asEntry('purchase', row)),
                ...voucherEntries.map((row) => asEntry('voucher', row)),
                ...debitEntries.map((row) => asEntry('debit_note', row)),
                ...creditEntries.map((row) => asEntry('credit_note', row)),
                ...stockEntries.map((row) => asEntry('stock_journal', row)),
                ...salesOrderEntries.map((row) => asEntry('sales_order', row)),
                ...purchaseOrderEntries.map((row) => asEntry('purchase_order', row)),
            ],
            totals: {
                vouchers: Number(salesRow.total || 0) + Number(purchaseRow.total || 0) + otherCount,
                masters: masters.reduce((sum, row) => sum + row.count, 0),
            },
        });
    } catch (err) {
        console.error('Error fetching company usage:', err);
        res.status(500).json({ error: err.message });
    }
});

const requireAdmin = (req, res) => {
    if (req.user.role !== 'super_admin') {
        res.status(403).json({ error: 'Unauthorized.' });
        return false;
    }
    return true;
};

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
            await deleteEntriesFor(conn, accountingIds, "sales");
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
            await conn.query(`DELETE FROM purchase_history WHERE companyId = ? AND voucherNumber IN (?)`, [String(companyId), numbers]);
        }
        if (accountingIds.length) {
            await deleteEntriesFor(conn, accountingIds, "purchase");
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

router.delete('/company/:companyId/entries', authMiddleware, async (req, res) => {
    const { companyId } = req.params;
    const source = String(req.body?.source || '');
    const allowed = ['sales', 'purchase', 'voucher', 'debit_note', 'credit_note', 'stock_journal', 'sales_order', 'purchase_order'];
    if (!requireAdmin(req, res)) return;
    if (!allowed.includes(source)) {
        return res.status(400).json({ error: 'Unknown entry type' });
    }

    let conn;
    try {
        let ids = [];
        if (req.body?.all) {
            const tableBySource = {
                sales: ['sales_vouchers', ''],
                purchase: ['purchase_vouchers', ''],
                voucher: ['voucher_main', req.body.voucherType ? 'AND voucher_type = ?' : ''],
                debit_note: ['debit_note_vouchers', ''],
                credit_note: ['credit_vouchers', ''],
                stock_journal: ['stock_journal_vouchers', ''],
                sales_order: ['sales_orders', ''],
                purchase_order: ['purchase_orders', ''],
            };
            const [table, extra] = tableBySource[source];
            const params = [companyId];
            if (source === 'voucher' && req.body.voucherType) params.push(String(req.body.voucherType));
            const [rows] = await db.query(`SELECT id FROM \`${table}\` WHERE company_id = ? ${extra}`, params);
            ids = rows.map((row) => row.id);
        } else {
            const id = Number(req.body?.id);
            if (!id) return res.status(400).json({ error: 'Entry id is required' });
            ids = [id];
        }

        if (!ids.length) return res.json({ success: true, deleted: 0 });

        conn = await db.getConnection();
        await conn.beginTransaction();
        const deleted = await deleteOwnedEntries(conn, companyId, source, ids);
        await conn.commit();
        res.json({ success: true, deleted });
    } catch (err) {
        if (conn) await conn.rollback();
        console.error('Error deleting company entries:', err);
        res.status(500).json({ error: err.message });
    } finally {
        if (conn) conn.release();
    }
});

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

const purgeCompanyData = async (conn, companyId) => {
    const idNum = Number(companyId);
    const idStr = String(companyId);
    const cleared = [];

    // 1) Remove voucher children first (tables that often lack company_id)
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

    // 2) Wipe every table that stores this company id (covers masters, GST, TDS, users, etc.)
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

        // 3) Finally remove the company row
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

// Hard-delete a company: related books/data first, then tbcompanies
router.delete('/company/:companyId', authMiddleware, async (req, res) => {
    const { companyId } = req.params;
    if (!requireAdmin(req, res)) return;

    const idNum = Number(companyId);
    if (!idNum) return res.status(400).json({ error: 'Invalid company id' });

    let conn;
    try {
        const [existing] = await db.query('SELECT id, name FROM tbcompanies WHERE id = ?', [idNum]);
        if (!existing.length) return res.status(404).json({ error: 'Company not found' });

        conn = await db.getConnection();
        await conn.beginTransaction();
        const cleared = await purgeCompanyData(conn, idNum);
        await conn.commit();

        res.json({
            success: true,
            message: 'Company and related data deleted',
            id: idNum,
            name: existing[0].name,
            cleared,
        });
    } catch (err) {
        if (conn) await conn.rollback();
        console.error('Error deleting company:', err);
        res.status(err.status || 500).json({ error: err.message || 'Delete failed' });
    } finally {
        if (conn) conn.release();
    }
});

const findTraderCompanies = async (traderId) => {
    const [rows] = await db.query(
        `SELECT c.id, c.name
         FROM tbcompanies c
         WHERE c.employee_id = ?
            OR (
                (c.employee_id IS NULL OR c.employee_id = 0)
                AND EXISTS (
                    SELECT 1 FROM tbemployees e
                    WHERE e.id = ?
                      AND e.email IS NOT NULL
                      AND TRIM(e.email) <> ''
                      AND LOWER(TRIM(c.email)) = LOWER(TRIM(e.email))
                )
            )
         ORDER BY c.name ASC`,
        [traderId, traderId]
    );
    return rows;
};

// Delete trader + every owned company (related data first, then company, then trader login)
router.delete('/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    if (!requireAdmin(req, res)) return;

    const traderId = Number(id);
    if (!traderId) return res.status(400).json({ error: 'Invalid trader id' });

    let conn;
    try {
        const [traders] = await db.query(
            'SELECT id, firstName, lastName, email FROM tbemployees WHERE id = ?',
            [traderId]
        );
        if (!traders.length) return res.status(404).json({ error: 'Trader not found' });

        const companies = await findTraderCompanies(traderId);

        conn = await db.getConnection();
        await conn.beginTransaction();

        const deletedCompanies = [];
        for (const company of companies) {
            await purgeCompanyData(conn, company.id);
            deletedCompanies.push({ id: company.id, name: company.name });
        }

        await conn.query('DELETE FROM tbemployees WHERE id = ?', [traderId]);
        await conn.commit();

        res.json({
            success: true,
            message: 'Trader, companies, and related data deleted',
            id: traderId,
            deletedCompanies,
        });
    } catch (err) {
        if (conn) await conn.rollback();
        console.error('Error deleting trader:', err);
        res.status(err.status || 500).json({ error: err.message || 'Delete failed' });
    } finally {
        if (conn) conn.release();
    }
});

// Update company subscription (Admin only)
router.patch('/company/:companyId/subscription', authMiddleware, async (req, res) => {
    const { companyId } = req.params;
    const { startDate, endDate, isTrial, status } = req.body;

    try {
        if (req.user.role !== 'super_admin') {
            return res.status(403).json({ error: 'Unauthorized.' });
        }

        // Check if subscription exists
        const [existing] = await db.query('SELECT * FROM company_subscriptions WHERE company_id = ?', [companyId]);

        if (existing.length === 0) {
            // Create if not exists
            await db.query(`
                INSERT INTO company_subscriptions (company_id, plan, is_trial, status, start_date, end_date, payment_id)
                VALUES (?, 'manual', ?, ?, ?, ?, 'ADMIN_MANUAL')
            `, [companyId, isTrial ? 1 : 0, status || 'active', startDate || new Date(), endDate]);
        } else {
            // Update existing
            await db.query(`
                UPDATE company_subscriptions 
                SET start_date = ?, end_date = ?, is_trial = ?, status = ?, payment_id = COALESCE(payment_id, 'ADMIN_MANUAL')
                WHERE company_id = ?
            `, [startDate || existing[0].start_date, endDate, isTrial ? 1 : 0, status || 'active', companyId]);
        }

        res.json({ message: 'Subscription updated successfully' });
    } catch (err) {
        console.error('Error updating subscription:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
