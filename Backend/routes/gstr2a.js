const express = require('express');
const router = express.Router();
const db = require('../db');
const requireVoucherModulePermission = require('../middlewares/requireVoucherModulePermission');

function normalizeDate(str) {
  if (!str) return null;
  const s = String(str).trim();
  if (!s || s === '-' || s === 'null' || s === 'undefined') return null;

  const isoMatch = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }

  const dmyMatch = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }

  try {
    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toISOString().slice(0, 10);
    }
  } catch {
    // ignore
  }
  return null;
}

function getFinancialYearFromPeriod(period) {
  if (!period) return null;
  const s = String(period).trim();
  if (s.length === 6 && /^\d{6}$/.test(s)) {
    const m = parseInt(s.slice(0, 2), 10);
    const y = parseInt(s.slice(2), 10);
    if (!Number.isNaN(m) && !Number.isNaN(y)) {
      const fyStart = m >= 4 ? y : y - 1;
      return `${fyStart}-${String(fyStart + 1).slice(-2)}`;
    }
  }
  return null;
}

let tablesEnsured = false;
async function ensureGstr2aTables() {
  if (tablesEnsured) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS gstr2a_imports (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      owner_type VARCHAR(50) DEFAULT 'company',
      owner_id INT NULL,
      gstin VARCHAR(32) NULL,
      return_period VARCHAR(32) NOT NULL DEFAULT 'UNKNOWN',
      financial_year VARCHAR(16) NULL,
      file_name VARCHAR(255) NOT NULL,
      file_size_bytes INT DEFAULT 0,
      total_b2b_taxable DECIMAL(16,2) DEFAULT 0.00,
      total_b2b_tax DECIMAL(16,2) DEFAULT 0.00,
      total_b2b_val DECIMAL(16,2) DEFAULT 0.00,
      total_cdnr_taxable DECIMAL(16,2) DEFAULT 0.00,
      total_cdnr_tax DECIMAL(16,2) DEFAULT 0.00,
      total_cdnr_val DECIMAL(16,2) DEFAULT 0.00,
      b2b_count INT DEFAULT 0,
      cdnr_count INT DEFAULT 0,
      raw_json LONGTEXT NULL,
      imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_gstr2a_company_period (company_id, return_period)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS gstr2a_b2b_invoices (
      id INT AUTO_INCREMENT PRIMARY KEY,
      import_id INT NOT NULL,
      company_id INT NOT NULL,
      sno INT DEFAULT 1,
      ctin VARCHAR(32) NULL,
      trdnm VARCHAR(255) NULL,
      cfs VARCHAR(16) NULL,
      inum VARCHAR(100) NULL,
      idt VARCHAR(32) NULL,
      idt_norm DATE NULL,
      inv_typ VARCHAR(16) DEFAULT 'R',
      pos VARCHAR(16) NULL,
      rchrg VARCHAR(8) DEFAULT 'N',
      txval DECIMAL(14,2) DEFAULT 0.00,
      camt DECIMAL(14,2) DEFAULT 0.00,
      samt DECIMAL(14,2) DEFAULT 0.00,
      iamt DECIMAL(14,2) DEFAULT 0.00,
      csamt DECIMAL(14,2) DEFAULT 0.00,
      val DECIMAL(14,2) NULL,
      INDEX idx_gstr2a_b2b_imp (import_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS gstr2a_cdnr_notes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      import_id INT NOT NULL,
      company_id INT NOT NULL,
      sno INT DEFAULT 1,
      ctin VARCHAR(32) NULL,
      trdnm VARCHAR(255) NULL,
      cfs VARCHAR(16) NULL,
      ntnum VARCHAR(100) NULL,
      dt VARCHAR(32) NULL,
      dt_norm DATE NULL,
      typ VARCHAR(16) DEFAULT 'C',
      pos VARCHAR(16) NULL,
      rchrg VARCHAR(8) DEFAULT 'N',
      txval DECIMAL(14,2) DEFAULT 0.00,
      camt DECIMAL(14,2) DEFAULT 0.00,
      samt DECIMAL(14,2) DEFAULT 0.00,
      iamt DECIMAL(14,2) DEFAULT 0.00,
      csamt DECIMAL(14,2) DEFAULT 0.00,
      val DECIMAL(14,2) NULL,
      INDEX idx_gstr2a_cdnr_imp (import_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  tablesEnsured = true;
}

/**
 * POST /api/gstr2a/import
 */
router.post('/import', ...requireVoucherModulePermission('gstr2a-import'), async (req, res) => {
  let conn;
  try {
    await ensureGstr2aTables();

    const {
      company_id,
      companyId,
      owner_type = 'company',
      owner_id = null,
      file_name,
      file_size_bytes = 0,
      metadata = {},
      b2b_invoices = [],
      cdnr_notes = [],
      total_b2b_taxable = 0,
      total_b2b_tax = 0,
      total_b2b_val = 0,
      total_cdnr_taxable = 0,
      total_cdnr_tax = 0,
      total_cdnr_val = 0,
      raw_json = null,
    } = req.body || {};

    const targetCompanyId = company_id || companyId;
    if (!targetCompanyId) {
      return res.status(400).json({ success: false, message: 'Missing company_id' });
    }
    if (!file_name) {
      return res.status(400).json({ success: false, message: 'Missing file_name' });
    }

    const gstin = String(metadata.gstin || '').trim();
    const returnPeriod = String(metadata.fp || metadata.rtnprd || 'UNKNOWN').trim();
    const financialYear = getFinancialYearFromPeriod(returnPeriod) || null;

    conn = await db.getConnection();
    await conn.beginTransaction();

    let existingQuery = 'SELECT id FROM gstr2a_imports WHERE company_id = ? AND return_period = ?';
    let existingParams = [targetCompanyId, returnPeriod];
    if (!returnPeriod || returnPeriod === 'UNKNOWN') {
      existingQuery = 'SELECT id FROM gstr2a_imports WHERE company_id = ? AND file_name = ?';
      existingParams = [targetCompanyId, file_name];
    }
    const [existing] = await conn.query(existingQuery, existingParams);
    for (const oldImp of existing || []) {
      await conn.query('DELETE FROM gstr2a_b2b_invoices WHERE import_id = ?', [oldImp.id]);
      await conn.query('DELETE FROM gstr2a_cdnr_notes WHERE import_id = ?', [oldImp.id]);
      await conn.query('DELETE FROM gstr2a_imports WHERE id = ?', [oldImp.id]);
    }

    const rawJsonStr = raw_json
      ? typeof raw_json === 'string'
        ? raw_json
        : JSON.stringify(raw_json)
      : null;

    const [impRes] = await conn.query(
      `INSERT INTO gstr2a_imports (
        company_id, owner_type, owner_id, gstin, return_period, financial_year,
        file_name, file_size_bytes, total_b2b_taxable, total_b2b_tax, total_b2b_val,
        total_cdnr_taxable, total_cdnr_tax, total_cdnr_val, b2b_count, cdnr_count, raw_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        targetCompanyId,
        owner_type,
        owner_id,
        gstin,
        returnPeriod,
        financialYear,
        file_name,
        file_size_bytes,
        total_b2b_taxable,
        total_b2b_tax,
        total_b2b_val,
        total_cdnr_taxable,
        total_cdnr_tax,
        total_cdnr_val,
        b2b_invoices.length,
        cdnr_notes.length,
        rawJsonStr,
      ]
    );
    const importId = impRes.insertId;

    if (Array.isArray(b2b_invoices) && b2b_invoices.length > 0) {
      const chunkSize = 500;
      for (let i = 0; i < b2b_invoices.length; i += chunkSize) {
        const chunk = b2b_invoices.slice(i, i + chunkSize);
        const values = chunk.map((r, idx) => [
          importId,
          targetCompanyId,
          Number(r.sno || i + idx + 1),
          String(r.ctin || '').trim(),
          String(r.trdnm || '').trim(),
          String(r.cfs || '').trim(),
          String(r.inum || '').trim(),
          String(r.idt || '').trim(),
          normalizeDate(r.idt),
          String(r.inv_typ || 'R').trim(),
          String(r.pos || '-').trim(),
          String(r.rchrg || r.rev || 'N').trim(),
          Number(r.txval || 0),
          Number(r.camt || 0),
          Number(r.samt || 0),
          Number(r.iamt || 0),
          Number(r.csamt || 0),
          r.val !== undefined && r.val !== null ? Number(r.val) : null,
        ]);
        await conn.query(
          `INSERT INTO gstr2a_b2b_invoices (
            import_id, company_id, sno, ctin, trdnm, cfs, inum, idt, idt_norm,
            inv_typ, pos, rchrg, txval, camt, samt, iamt, csamt, val
          ) VALUES ?`,
          [values]
        );
      }
    }

    if (Array.isArray(cdnr_notes) && cdnr_notes.length > 0) {
      const chunkSize = 500;
      for (let i = 0; i < cdnr_notes.length; i += chunkSize) {
        const chunk = cdnr_notes.slice(i, i + chunkSize);
        const values = chunk.map((r, idx) => [
          importId,
          targetCompanyId,
          Number(r.sno || i + idx + 1),
          String(r.ctin || '').trim(),
          String(r.trdnm || '').trim(),
          String(r.cfs || '').trim(),
          String(r.ntnum || '').trim(),
          String(r.dt || '').trim(),
          normalizeDate(r.dt),
          String(r.typ || 'C').trim(),
          String(r.pos || '-').trim(),
          String(r.rchrg || r.rev || 'N').trim(),
          Number(r.txval || 0),
          Number(r.camt || 0),
          Number(r.samt || 0),
          Number(r.iamt || 0),
          Number(r.csamt || 0),
          r.val !== undefined && r.val !== null ? Number(r.val) : null,
        ]);
        await conn.query(
          `INSERT INTO gstr2a_cdnr_notes (
            import_id, company_id, sno, ctin, trdnm, cfs, ntnum, dt, dt_norm,
            typ, pos, rchrg, txval, camt, samt, iamt, csamt, val
          ) VALUES ?`,
          [values]
        );
      }
    }

    await conn.commit();
    conn.release();
    return res.json({
      success: true,
      message: 'GSTR-2A imported successfully',
      importId,
      b2bCount: b2b_invoices.length,
      cdnrCount: cdnr_notes.length,
      returnPeriod,
    });
  } catch (err) {
    if (conn) {
      try {
        await conn.rollback();
        conn.release();
      } catch {
        // ignore
      }
    }
    console.error('GSTR-2A Import Error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to save GSTR-2A' });
  }
});

/**
 * GET /api/gstr2a/latest
 */
router.get('/latest', async (req, res) => {
  try {
    await ensureGstr2aTables();
    const { company_id, companyId, return_period } = req.query;
    const targetCompanyId = company_id || companyId;
    if (!targetCompanyId) {
      return res.status(400).json({ success: false, message: 'Missing company_id' });
    }

    let sql = `SELECT * FROM gstr2a_imports WHERE company_id = ?`;
    const params = [targetCompanyId];
    if (return_period) {
      sql += ` AND return_period = ? ORDER BY id DESC LIMIT 1`;
      params.push(return_period);
    } else {
      sql += ` ORDER BY id DESC`;
    }

    const [imports] = await db.query(sql, params);
    if (!imports || imports.length === 0) {
      return res.json({ success: true, data: null });
    }

    const imp = imports[0];
    const importIds = imports.map((r) => r.id);
    const [b2bRows] = await db.query(
      `SELECT * FROM gstr2a_b2b_invoices WHERE import_id IN (?) ORDER BY idt_norm ASC, sno ASC`,
      [importIds]
    );
    const [cdnrRows] = await db.query(
      `SELECT * FROM gstr2a_cdnr_notes WHERE import_id IN (?) ORDER BY dt_norm ASC, sno ASC`,
      [importIds]
    );

    const sumField = (field) => imports.reduce((s, r) => s + (parseFloat(r[field]) || 0), 0);

    return res.json({
      success: true,
      data: {
        id: imp.id,
        companyId: imp.company_id,
        metadata: {
          gstin: imp.gstin || '',
          fp: return_period ? imp.return_period || '' : 'ALL',
        },
        b2bInvoices: b2bRows.map((r) => ({
          sno: r.sno,
          ctin: r.ctin,
          trdnm: r.trdnm,
          cfs: r.cfs,
          inum: r.inum,
          idt: r.idt,
          inv_typ: r.inv_typ,
          pos: r.pos,
          rchrg: r.rchrg,
          txval: parseFloat(r.txval) || 0,
          camt: parseFloat(r.camt) || 0,
          samt: parseFloat(r.samt) || 0,
          iamt: parseFloat(r.iamt) || 0,
          csamt: parseFloat(r.csamt) || 0,
          val: r.val !== null ? parseFloat(r.val) : null,
        })),
        cdnrNotes: cdnrRows.map((r) => ({
          sno: r.sno,
          ctin: r.ctin,
          trdnm: r.trdnm,
          cfs: r.cfs,
          ntnum: r.ntnum,
          dt: r.dt,
          typ: r.typ,
          pos: r.pos,
          rchrg: r.rchrg,
          txval: parseFloat(r.txval) || 0,
          camt: parseFloat(r.camt) || 0,
          samt: parseFloat(r.samt) || 0,
          iamt: parseFloat(r.iamt) || 0,
          csamt: parseFloat(r.csamt) || 0,
          val: r.val !== null ? parseFloat(r.val) : null,
        })),
        totalB2bTaxable: sumField('total_b2b_taxable'),
        totalB2bTax: sumField('total_b2b_tax'),
        totalB2bVal: sumField('total_b2b_val'),
        totalCdnrTaxable: sumField('total_cdnr_taxable'),
        totalCdnrTax: sumField('total_cdnr_tax'),
        totalCdnrVal: sumField('total_cdnr_val'),
        fileName: imp.file_name,
        fileSizeBytes: Number(imp.file_size_bytes) || 0,
        importedAt: imp.imported_at,
      },
    });
  } catch (err) {
    console.error('Error fetching latest GSTR-2A:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to fetch GSTR-2A' });
  }
});

/**
 * GET /api/gstr2a/list
 */
router.get('/list', async (req, res) => {
  try {
    await ensureGstr2aTables();
    const { company_id, companyId } = req.query;
    const targetCompanyId = company_id || companyId;
    if (!targetCompanyId) {
      return res.status(400).json({ success: false, message: 'Missing company_id' });
    }
    const [rows] = await db.query(
      `SELECT id, company_id, gstin, return_period, financial_year, file_name,
              total_b2b_taxable, total_b2b_tax, total_b2b_val, b2b_count, cdnr_count, imported_at
       FROM gstr2a_imports
       WHERE company_id = ?
       ORDER BY id DESC`,
      [targetCompanyId]
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Error listing GSTR-2A imports:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to list GSTR-2A imports' });
  }
});

/**
 * DELETE /api/gstr2a
 */
router.delete('/', ...requireVoucherModulePermission('gstr2a-import'), async (req, res) => {
  let conn;
  try {
    await ensureGstr2aTables();
    const targetCompanyId = req.query.company_id || req.query.companyId;
    const returnPeriod = req.query.return_period;
    if (!targetCompanyId) {
      return res.status(400).json({ success: false, message: 'Missing company_id' });
    }
    conn = await db.getConnection();
    await conn.beginTransaction();
    if (returnPeriod && returnPeriod !== 'ALL') {
      const [imps] = await conn.query(
        'SELECT id FROM gstr2a_imports WHERE company_id = ? AND return_period = ?',
        [targetCompanyId, returnPeriod]
      );
      const ids = (imps || []).map((r) => r.id);
      if (ids.length > 0) {
        await conn.query('DELETE FROM gstr2a_b2b_invoices WHERE import_id IN (?)', [ids]);
        await conn.query('DELETE FROM gstr2a_cdnr_notes WHERE import_id IN (?)', [ids]);
        await conn.query('DELETE FROM gstr2a_imports WHERE id IN (?)', [ids]);
      }
    } else {
      await conn.query('DELETE FROM gstr2a_b2b_invoices WHERE company_id = ?', [targetCompanyId]);
      await conn.query('DELETE FROM gstr2a_cdnr_notes WHERE company_id = ?', [targetCompanyId]);
      await conn.query('DELETE FROM gstr2a_imports WHERE company_id = ?', [targetCompanyId]);
    }
    await conn.commit();
    conn.release();
    return res.json({ success: true, message: 'GSTR-2A data deleted successfully' });
  } catch (err) {
    if (conn) {
      try {
        await conn.rollback();
        conn.release();
      } catch {
        // ignore
      }
    }
    console.error('Error deleting GSTR-2A data:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to delete GSTR-2A data' });
  }
});

module.exports = router;
