const express = require('express');
const router = express.Router();
const pool = require('../db');

function normalizeName(name) {
  return String(name || '').trim().toLowerCase();
}

function toDateStr(value) {
  if (!value) return null;
  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseBatches(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function roundQty(n) {
  const num = Number(n) || 0;
  const r = Math.round(num * 1000) / 1000;
  return Math.abs(r) < 0.0005 ? 0 : r;
}

function roundAmt(n) {
  const num = Number(n) || 0;
  const r = Math.round(num * 100) / 100;
  return Math.abs(r) < 0.005 ? 0 : r;
}

function getFinancialYearLabel(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const y = Number.isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  const m = Number.isNaN(d.getTime()) ? new Date().getMonth() : d.getMonth();
  const startYear = m >= 3 ? y : y - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

let tablesEnsured = false;
async function ensurePhysicalStockTables() {
  if (tablesEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS physical_stock_vouchers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      voucher_number VARCHAR(64) NOT NULL,
      voucher_date DATE NOT NULL,
      godown_id INT NULL,
      narration TEXT NULL,
      total_items INT DEFAULT 0,
      matched_items INT DEFAULT 0,
      shortage_items INT DEFAULT 0,
      excess_items INT DEFAULT 0,
      total_book_qty DECIMAL(14,3) DEFAULT 0.000,
      total_physical_qty DECIMAL(14,3) DEFAULT 0.000,
      net_variance_qty DECIMAL(14,3) DEFAULT 0.000,
      net_variance_value DECIMAL(14,2) DEFAULT 0.00,
      stock_journal_voucher_id INT NULL,
      company_id INT NOT NULL,
      owner_type VARCHAR(50) NOT NULL,
      owner_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS physical_stock_entries (
      id INT AUTO_INCREMENT PRIMARY KEY,
      physical_voucher_id INT NOT NULL,
      stock_item_id INT NOT NULL,
      item_name VARCHAR(255) NOT NULL,
      unit VARCHAR(50) NULL,
      godown_id INT NULL,
      godown_name VARCHAR(120) NULL,
      batch_no VARCHAR(120) NULL,
      book_qty DECIMAL(14,3) DEFAULT 0.000,
      physical_qty DECIMAL(14,3) DEFAULT 0.000,
      variance_qty DECIMAL(14,3) DEFAULT 0.000,
      rate DECIMAL(14,2) DEFAULT 0.00,
      variance_value DECIMAL(14,2) DEFAULT 0.00,
      status VARCHAR(32) NOT NULL DEFAULT 'matched',
      reason VARCHAR(255) NULL,
      INDEX idx_psv_id (physical_voucher_id),
      INDEX idx_psv_item (stock_item_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);
  tablesEnsured = true;
}

/**
 * GET /api/books-matching/items
 * Computes Book Stock (Opening + Purchases + Stock Journal In - Sales - Stock Journal Out)
 * as of `asOnDate` for Tally-style Book vs Physical Stock Verification.
 */
router.get('/api/books-matching/items', async (req, res) => {
  try {
    await ensurePhysicalStockTables();

    const {
      company_id,
      companyId: cId,
      owner_type,
      ownerType: oType,
      owner_id,
      ownerId: oId,
      asOnDate,
      stockGroupId,
      categoryId,
      godownId,
      search,
    } = req.query;

    const company = company_id || cId;
    const ownerT = owner_type || oType;
    const ownerI = owner_id || oId;

    if (!company) {
      return res.status(400).json({ success: false, error: 'company_id is required' });
    }

    const targetDate = toDateStr(asOnDate) || new Date().toISOString().slice(0, 10);

    let itemsSql = `
      SELECT
        si.id,
        si.name,
        si.unit,
        su.name AS unitName,
        su.symbol AS unitSymbol,
        si.categoryId,
        sc.name AS categoryName,
        sc.parent AS stockGroupId,
        sg.name AS stockGroupName,
        si.godown_id,
        g.name AS godownName,
        si.hsnCode,
        si.barcode,
        si.batches,
        si.createdAt
      FROM stock_items si
      LEFT JOIN stock_units su ON si.unit = su.id OR si.unit = su.name
      LEFT JOIN stock_categories sc ON si.categoryId = sc.id
      LEFT JOIN stock_groups sg ON sc.parent = sg.id
      LEFT JOIN godowns g ON si.godown_id = g.id
      WHERE si.company_id = ?
        AND COALESCE(si.is_visible, 1) = 1
    `;
    const itemsParams = [company];

    if (ownerT && ownerI) {
      itemsSql += ` AND (si.owner_type = ? AND si.owner_id = ?)`;
      itemsParams.push(ownerT, ownerI);
    }
    if (stockGroupId) {
      itemsSql += ` AND sc.parent = ?`;
      itemsParams.push(stockGroupId);
    }
    if (categoryId) {
      itemsSql += ` AND si.categoryId = ?`;
      itemsParams.push(categoryId);
    }
    if (godownId) {
      itemsSql += ` AND (si.godown_id = ? OR EXISTS (SELECT 1 FROM godown_allocations ga WHERE ga.stockItemId = si.id AND ga.godownId = ? AND ga.company_id = ?))`;
      itemsParams.push(godownId, godownId, company);
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      itemsSql += ` AND (si.name LIKE ? OR si.hsnCode LIKE ? OR si.barcode LIKE ?)`;
      itemsParams.push(q, q, q);
    }
    itemsSql += ` ORDER BY si.name ASC, si.id ASC`;

    const [stockItems] = await pool.query(itemsSql, itemsParams);

    if (!stockItems || stockItems.length === 0) {
      return res.json({
        success: true,
        asOnDate: targetDate,
        summary: {
          totalItems: 0,
          totalBookQty: 0,
          totalBookValue: 0,
        },
        data: [],
      });
    }

    const nameCounts = {};
    for (const item of stockItems) {
      const key = normalizeName(item.name);
      nameCounts[key] = (nameCounts[key] || 0) + 1;
    }

    // Godown lookup map
    const godownNameById = new Map();
    try {
      let gSql = `SELECT id, name FROM godowns WHERE company_id = ?`;
      const gParams = [company];
      if (ownerT && ownerI) {
        gSql += ` AND owner_type = ? AND owner_id = ?`;
        gParams.push(ownerT, ownerI);
      }
      const [gRows] = await pool.query(gSql, gParams);
      for (const g of gRows || []) {
        godownNameById.set(Number(g.id), g.name);
      }
    } catch {
      // ignore
    }

    // Godown allocations lookup map (stockItemId -> Set of godownIds)
    const allocGodownsByItemId = new Map();
    try {
      let gaSql = `SELECT stockItemId, godownId FROM godown_allocations WHERE company_id = ? AND godownId IS NOT NULL`;
      const gaParams = [company];
      if (ownerT && ownerI) {
        gaSql += ` AND owner_type = ? AND owner_id = ?`;
        gaParams.push(ownerT, ownerI);
      }
      const [gaRows] = await pool.query(gaSql, gaParams);
      for (const ga of gaRows || []) {
        const sid = Number(ga.stockItemId);
        const gid = Number(ga.godownId);
        if (!sid || !gid) continue;
        if (!allocGodownsByItemId.has(sid)) allocGodownsByItemId.set(sid, new Set());
        allocGodownsByItemId.get(sid).add(gid);
      }
    } catch {
      // ignore
    }

    // 1. Purchase Vouchers
    let purchaseVouchers = [];
    try {
      let pvSql = `
        SELECT pvi.itemId, pvi.quantity, pvi.rate, pvi.godownId, pv.date AS voucherDate, pv.number AS voucherNumber
        FROM purchase_voucher_items pvi
        JOIN purchase_vouchers pv ON pvi.voucherId = pv.id
        WHERE pv.company_id = ? AND pv.date <= ?
      `;
      const pvParams = [company, targetDate];
      if (ownerT && ownerI) {
        pvSql += ` AND pv.owner_type = ? AND pv.owner_id = ?`;
        pvParams.push(ownerT, ownerI);
      }
      const [rows] = await pool.query(pvSql, pvParams);
      purchaseVouchers = rows || [];
    } catch {
      purchaseVouchers = [];
    }

    // 2. Purchase History
    let purchaseHistory = [];
    try {
      let phSql = `
        SELECT itemName, purchaseQuantity AS quantity, rate, purchaseDate AS voucherDate, voucherNumber, godownId
        FROM purchase_history
        WHERE companyId = ? AND purchaseDate <= ?
      `;
      const phParams = [company, targetDate];
      if (ownerT && ownerI) {
        phSql += ` AND ownerType = ? AND ownerId = ?`;
        phParams.push(ownerT, ownerI);
      }
      const [rows] = await pool.query(phSql, phParams);
      purchaseHistory = rows || [];
    } catch {
      purchaseHistory = [];
    }

    // 3. Sales Vouchers
    let salesVouchers = [];
    try {
      let svSql = `
        SELECT svi.itemId, svi.quantity, svi.rate, svi.godownId, sv.date AS voucherDate, sv.number AS voucherNumber
        FROM sales_voucher_items svi
        JOIN sales_vouchers sv ON svi.voucherId = sv.id
        WHERE sv.company_id = ? AND sv.date <= ?
      `;
      const svParams = [company, targetDate];
      if (ownerT && ownerI) {
        svSql += ` AND sv.owner_type = ? AND sv.owner_id = ?`;
        svParams.push(ownerT, ownerI);
      }
      const [rows] = await pool.query(svSql, svParams);
      salesVouchers = rows || [];
    } catch {
      salesVouchers = [];
    }

    // 4. Sale History
    let saleHistory = [];
    try {
      let shSql = `
        SELECT itemName, ABS(qtyChange) AS quantity, rate, movementDate AS voucherDate, voucherNumber, godownId
        FROM sale_history
        WHERE companyId = ? AND movementDate <= ?
      `;
      const shParams = [company, targetDate];
      if (ownerT && ownerI) {
        shSql += ` AND ownerType = ? AND ownerId = ?`;
        shParams.push(ownerT, ownerI);
      }
      const [rows] = await pool.query(shSql, shParams);
      saleHistory = rows || [];
    } catch {
      saleHistory = [];
    }

    // 5. Stock Journal / Physical Stock Adjustment entries (ledger_id holds stock_item id)
    let stockJournalRows = [];
    try {
      let sjSql = `
        SELECT sje.ledger_id AS itemId, sje.type, sje.quantity, sje.rate, sje.amount, sjv.date AS voucherDate
        FROM stock_journal_entries sje
        JOIN stock_journal_vouchers sjv ON sje.voucher_id = sjv.id
        WHERE sjv.company_id = ? AND sjv.date <= ?
      `;
      const sjParams = [company, targetDate];
      if (ownerT && ownerI) {
        sjSql += ` AND sjv.owner_type = ? AND sjv.owner_id = ?`;
        sjParams.push(ownerT, ownerI);
      }
      const [rows] = await pool.query(sjSql, sjParams);
      stockJournalRows = rows || [];
    } catch {
      stockJournalRows = [];
    }

    // 6. Latest physical verification record per stock_item_id
    const lastPhysicalByItemId = new Map();
    try {
      let lpSql = `
        SELECT
          pse.stock_item_id,
          pse.physical_qty,
          pse.book_qty,
          pse.variance_qty,
          pse.status,
          psv.voucher_date,
          psv.voucher_number
        FROM physical_stock_entries pse
        JOIN physical_stock_vouchers psv ON pse.physical_voucher_id = psv.id
        WHERE psv.company_id = ?
      `;
      const lpParams = [company];
      if (ownerT && ownerI) {
        lpSql += ` AND psv.owner_type = ? AND psv.owner_id = ?`;
        lpParams.push(ownerT, ownerI);
      }
      lpSql += ` ORDER BY psv.voucher_date DESC, psv.id DESC`;
      const [lpRows] = await pool.query(lpSql, lpParams);
      for (const r of lpRows || []) {
        const sid = Number(r.stock_item_id);
        if (!lastPhysicalByItemId.has(sid)) {
          lastPhysicalByItemId.set(sid, {
            voucherDate: toDateStr(r.voucher_date),
            voucherNumber: r.voucher_number,
            physicalQty: Number(r.physical_qty) || 0,
            bookQty: Number(r.book_qty) || 0,
            varianceQty: Number(r.variance_qty) || 0,
            status: r.status,
          });
        }
      }
    } catch {
      // ignore
    }

    // Group transactions by itemId / itemName
    const purchasesByItemId = new Map();
    for (const r of purchaseVouchers) {
      const id = Number(r.itemId);
      if (!purchasesByItemId.has(id)) purchasesByItemId.set(id, []);
      purchasesByItemId.get(id).push(r);
    }
    const salesByItemId = new Map();
    for (const r of salesVouchers) {
      const id = Number(r.itemId);
      if (!salesByItemId.has(id)) salesByItemId.set(id, []);
      salesByItemId.get(id).push(r);
    }
    const purchasesByName = new Map();
    for (const r of purchaseHistory) {
      const key = normalizeName(r.itemName);
      if (!key) continue;
      if (!purchasesByName.has(key)) purchasesByName.set(key, []);
      purchasesByName.get(key).push(r);
    }
    const salesByName = new Map();
    for (const r of saleHistory) {
      const key = normalizeName(r.itemName);
      if (!key || key === '-') continue;
      if (!salesByName.has(key)) salesByName.set(key, []);
      salesByName.get(key).push(r);
    }
    const journalByItemId = new Map();
    for (const r of stockJournalRows) {
      const id = Number(r.itemId);
      if (!id) continue;
      if (!journalByItemId.has(id)) journalByItemId.set(id, []);
      journalByItemId.get(id).push(r);
    }

    const resultRows = [];
    let totalBookQty = 0;
    let totalBookValue = 0;

    for (const item of stockItems) {
      const itemId = Number(item.id);
      const nameKey = normalizeName(item.name);
      const canUseNameHistory = nameCounts[nameKey] === 1;

      let openingQty = 0;
      let openingValue = 0;
      let batchPurchaseQty = 0;
      let batchPurchaseValue = 0;
      let fallbackBatchRate = 0;
      const batchNames = [];

      const batches = parseBatches(item.batches);
      for (const b of batches) {
        if (b.batchName) batchNames.push(b.batchName);
        const qty = parseFloat(b.batchQuantity || b.openingBalance || 0) || 0;
        const rate = parseFloat(b.openingRate || b.batchRate || b.rate || 0) || 0;
        const val = parseFloat(b.openingValue || 0) || qty * rate;
        if (rate > 0 && fallbackBatchRate === 0) fallbackBatchRate = rate;

        if (b.mode === 'purchase') {
          if (qty > 0) {
            batchPurchaseQty += qty;
            batchPurchaseValue += val;
          }
        } else if (!b.mode || b.mode === 'opening') {
          if (qty !== 0) {
            openingQty += qty;
            openingValue += val;
          }
        }
      }

      // Purchases (Inward)
      let inwardQty = 0;
      let inwardValue = 0;
      let lastPurchaseRate = 0;
      let lastPurchaseDate = null;
      const usedPurchaseVouchers = new Set();
      const pRows = purchasesByItemId.get(itemId) || [];

      for (const p of pRows) {
        const qty = parseFloat(p.quantity || 0) || 0;
        if (qty <= 0) continue;
        const rate = parseFloat(p.rate || 0) || 0;
        inwardQty += qty;
        inwardValue += qty * rate;
        if (p.voucherNumber) usedPurchaseVouchers.add(String(p.voucherNumber));
        const pDate = toDateStr(p.voucherDate);
        if (pDate && (!lastPurchaseDate || pDate >= lastPurchaseDate)) {
          lastPurchaseDate = pDate;
          if (rate > 0) lastPurchaseRate = rate;
        }
      }

      if (canUseNameHistory) {
        for (const p of purchasesByName.get(nameKey) || []) {
          const vNum = p.voucherNumber ? String(p.voucherNumber) : null;
          if (vNum && usedPurchaseVouchers.has(vNum)) continue;
          const qty = parseFloat(p.quantity || 0) || 0;
          if (qty <= 0) continue;
          const rate = parseFloat(p.rate || 0) || 0;
          inwardQty += qty;
          inwardValue += qty * rate;
          if (vNum) usedPurchaseVouchers.add(vNum);
          const pDate = toDateStr(p.voucherDate);
          if (pDate && (!lastPurchaseDate || pDate >= lastPurchaseDate)) {
            lastPurchaseDate = pDate;
            if (rate > 0) lastPurchaseRate = rate;
          }
        }
      }

      if (inwardQty <= 0 && batchPurchaseQty > 0) {
        inwardQty += batchPurchaseQty;
        inwardValue += batchPurchaseValue;
      }

      // Sales (Outward)
      let outwardQty = 0;
      let outwardValue = 0;
      let lastSaleRate = 0;
      const usedSaleVouchers = new Set();
      const sRows = salesByItemId.get(itemId) || [];

      for (const s of sRows) {
        const qty = Math.abs(parseFloat(s.quantity || 0) || 0);
        if (qty <= 0) continue;
        const rate = parseFloat(s.rate || 0) || 0;
        outwardQty += qty;
        outwardValue += qty * rate;
        if (s.voucherNumber) usedSaleVouchers.add(String(s.voucherNumber));
        if (rate > 0) lastSaleRate = rate;
      }

      if (canUseNameHistory) {
        for (const s of salesByName.get(nameKey) || []) {
          const vNum = s.voucherNumber ? String(s.voucherNumber) : null;
          if (vNum && usedSaleVouchers.has(vNum)) continue;
          const qty = Math.abs(parseFloat(s.quantity || 0) || 0);
          if (qty <= 0) continue;
          const rate = parseFloat(s.rate || 0) || 0;
          outwardQty += qty;
          outwardValue += qty * rate;
          if (vNum) usedSaleVouchers.add(vNum);
          if (rate > 0) lastSaleRate = rate;
        }
      }

      // Stock Journal / Physical Stock Adjustments
      let adjustmentInQty = 0;
      let adjustmentInValue = 0;
      let adjustmentOutQty = 0;
      for (const j of journalByItemId.get(itemId) || []) {
        const qty = Math.abs(parseFloat(j.quantity || 0) || 0);
        if (qty <= 0) continue;
        const rate = parseFloat(j.rate || 0) || 0;
        const amt = parseFloat(j.amount || 0) || qty * rate;
        if (String(j.type).toLowerCase() === 'debit') {
          adjustmentInQty += qty;
          adjustmentInValue += amt;
        } else {
          adjustmentOutQty += qty;
        }
      }

      const bookQty = roundQty(
        openingQty + inwardQty + adjustmentInQty - outwardQty - adjustmentOutQty
      );

      // Weighted average valuation rate (Tally Avg Cost style)
      const costDenominator = openingQty + inwardQty + adjustmentInQty;
      const costNumerator = openingValue + inwardValue + adjustmentInValue;
      let valuationRate = costDenominator > 0 ? costNumerator / costDenominator : 0;
      if (valuationRate <= 0) {
        valuationRate = lastPurchaseRate || fallbackBatchRate || lastSaleRate || 0;
      }
      valuationRate = roundAmt(valuationRate);
      const bookValue = roundAmt(bookQty * valuationRate);

      // Resolve actual godown name(s) from DB only (no hardcoded fallback)
      let resolvedGodownId = item.godown_id ? Number(item.godown_id) : null;
      const godownNamesSet = new Set();
      if (item.godownName) godownNamesSet.add(item.godownName);
      if (resolvedGodownId && godownNameById.has(resolvedGodownId)) {
        godownNamesSet.add(godownNameById.get(resolvedGodownId));
      }

      const allocIds = allocGodownsByItemId.get(itemId);
      if (allocIds && allocIds.size > 0) {
        for (const gid of allocIds) {
          if (!resolvedGodownId) resolvedGodownId = gid;
          const gName = godownNameById.get(gid);
          if (gName) godownNamesSet.add(gName);
        }
      }

      if (godownNamesSet.size === 0) {
        const pickGodown = (rows) => {
          for (let i = rows.length - 1; i >= 0; i--) {
            const gid = rows[i]?.godownId ? Number(rows[i].godownId) : null;
            if (gid && godownNameById.has(gid)) {
              if (!resolvedGodownId) resolvedGodownId = gid;
              godownNamesSet.add(godownNameById.get(gid));
              return true;
            }
          }
          return false;
        };
        if (!pickGodown(pRows) && canUseNameHistory) {
          pickGodown(purchasesByName.get(nameKey) || []);
        }
        if (godownNamesSet.size === 0) {
          if (!pickGodown(sRows) && canUseNameHistory) {
            pickGodown(salesByName.get(nameKey) || []);
          }
        }
      }

      const resolvedGodownName = Array.from(godownNamesSet).join(', ');

      totalBookQty += bookQty;
      totalBookValue += bookValue;

      resultRows.push({
        id: itemId,
        name: item.name,
        unit: item.unitSymbol || item.unitName || item.unit || '',
        hsnCode: item.hsnCode || '',
        barcode: item.barcode || '',
        stockGroupId: item.stockGroupId || null,
        stockGroupName: item.stockGroupName || '',
        categoryId: item.categoryId || null,
        categoryName: item.categoryName || '',
        godownId: resolvedGodownId,
        godownName: resolvedGodownName,
        batchNo: batchNames[0] || '',
        openingQty: roundQty(openingQty),
        inwardQty: roundQty(inwardQty),
        outwardQty: roundQty(outwardQty),
        adjustmentInQty: roundQty(adjustmentInQty),
        adjustmentOutQty: roundQty(adjustmentOutQty),
        bookQty,
        valuationRate,
        bookValue,
        lastVerification: lastPhysicalByItemId.get(itemId) || null,
      });
    }

    res.json({
      success: true,
      asOnDate: targetDate,
      summary: {
        totalItems: resultRows.length,
        totalBookQty: roundQty(totalBookQty),
        totalBookValue: roundAmt(totalBookValue),
      },
      data: resultRows,
    });
  } catch (error) {
    console.error('Error in GET /api/books-matching/items:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal Server Error',
    });
  }
});

/**
 * GET /api/books-matching/next-number
 * Generates next Physical Stock voucher number (e.g. PS/2026-27/001).
 */
router.get('/api/books-matching/next-number', async (req, res) => {
  try {
    await ensurePhysicalStockTables();
    const { company_id, owner_type, owner_id, date } = req.query;
    if (!company_id) {
      return res.status(400).json({ success: false, error: 'company_id is required' });
    }

    const fy = getFinancialYearLabel(date);
    const prefix = `PS/${fy}/`;
    let sql = `
      SELECT voucher_number
      FROM physical_stock_vouchers
      WHERE company_id = ? AND voucher_number LIKE ?
    `;
    const params = [company_id, `${prefix}%`];
    if (owner_type && owner_id) {
      sql += ` AND owner_type = ? AND owner_id = ?`;
      params.push(owner_type, owner_id);
    }

    const [rows] = await pool.query(sql, params);
    let maxSeq = 0;
    for (const r of rows || []) {
      const m = String(r.voucher_number || '').match(/(\d+)$/);
      if (m) {
        const num = parseInt(m[1], 10);
        if (num > maxSeq) maxSeq = num;
      }
    }
    const nextNum = `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
    res.json({ success: true, voucherNumber: nextNum });
  } catch (error) {
    console.error('Error generating physical stock voucher number:', error);
    res.status(500).json({ success: false, error: error.message || 'Internal Server Error' });
  }
});

/**
 * POST /api/books-matching/reconcile
 * Saves a Tally-style Physical Stock Verification Voucher and optionally posts
 * Shortage/Excess variance entries into Stock Journal so Book Stock aligns with Physical Stock.
 */
router.post('/api/books-matching/reconcile', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await ensurePhysicalStockTables();
    const {
      company_id,
      owner_type = 'employee',
      owner_id = 0,
      voucher_date,
      voucher_number,
      godown_id = null,
      narration = '',
      applyToStockJournal = true,
      entries = [],
    } = req.body || {};

    if (!company_id) {
      conn.release();
      return res.status(400).json({ success: false, error: 'company_id is required' });
    }
    if (!Array.isArray(entries) || entries.length === 0) {
      conn.release();
      return res.status(400).json({ success: false, error: 'At least one counted item entry is required' });
    }

    const vDate = toDateStr(voucher_date) || new Date().toISOString().slice(0, 10);
    const vNum = String(voucher_number || '').trim() || `PS/${getFinancialYearLabel(vDate)}/001`;

    let matchedItems = 0;
    let shortageItems = 0;
    let excessItems = 0;
    let totalBookQty = 0;
    let totalPhysicalQty = 0;
    let netVarianceQty = 0;
    let netVarianceValue = 0;

    const normalizedEntries = entries.map((e) => {
      const bookQty = roundQty(e.book_qty ?? e.bookQty ?? 0);
      const physicalQty = roundQty(e.physical_qty ?? e.physicalQty ?? 0);
      const varianceQty = roundQty(physicalQty - bookQty);
      const rate = roundAmt(e.rate ?? e.valuationRate ?? 0);
      const varianceValue = roundAmt(varianceQty * rate);

      let status = 'matched';
      if (varianceQty < -0.0005) {
        status = 'shortage';
        shortageItems += 1;
      } else if (varianceQty > 0.0005) {
        status = 'excess';
        excessItems += 1;
      } else {
        matchedItems += 1;
      }

      totalBookQty += bookQty;
      totalPhysicalQty += physicalQty;
      netVarianceQty += varianceQty;
      netVarianceValue += varianceValue;

      return {
        stock_item_id: Number(e.stock_item_id ?? e.id),
        item_name: String(e.item_name ?? e.name ?? ''),
        unit: String(e.unit || 'Pcs'),
        godown_id: e.godown_id ?? e.godownId ? Number(e.godown_id ?? e.godownId) : null,
        godown_name: String(e.godown_name ?? e.godownName ?? ''),
        batch_no: String(e.batch_no ?? e.batchNo ?? ''),
        book_qty: bookQty,
        physical_qty: physicalQty,
        variance_qty: varianceQty,
        rate,
        variance_value: varianceValue,
        status,
        reason: String(e.reason || '').slice(0, 255),
      };
    });

    await conn.beginTransaction();

    let stockJournalVoucherId = null;
    const mismatchedEntries = normalizedEntries.filter((e) => Math.abs(e.variance_qty) > 0.0005);

    if (applyToStockJournal && mismatchedEntries.length > 0) {
      const sjNarration = narration
        ? `[Physical Stock ${vNum}] ${narration}`
        : `[Physical Stock Adjustment ${vNum}] Shortage/Excess reconciliation`;

      const [sjRes] = await conn.query(
        `INSERT INTO stock_journal_vouchers (date, number, narration, company_id, owner_type, owner_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [vDate, vNum, sjNarration, Number(company_id), String(owner_type), Number(owner_id)]
      );
      stockJournalVoucherId = sjRes.insertId;

      const sjValues = mismatchedEntries.map((e) => [
        stockJournalVoucherId,
        e.stock_item_id,
        e.variance_qty > 0 ? 'debit' : 'credit', // debit = inward excess, credit = outward shortage
        Math.abs(e.variance_qty),
        e.rate,
        roundAmt(Math.abs(e.variance_qty) * e.rate),
        e.batch_no || '',
      ]);

      await conn.query(
        `INSERT INTO stock_journal_entries (voucher_id, ledger_id, type, quantity, rate, amount, batch_no)
         VALUES ?`,
        [sjValues]
      );
    }

    const [psvRes] = await conn.query(
      `INSERT INTO physical_stock_vouchers (
        voucher_number, voucher_date, godown_id, narration,
        total_items, matched_items, shortage_items, excess_items,
        total_book_qty, total_physical_qty, net_variance_qty, net_variance_value,
        stock_journal_voucher_id, company_id, owner_type, owner_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        vNum,
        vDate,
        godown_id ? Number(godown_id) : null,
        narration || null,
        normalizedEntries.length,
        matchedItems,
        shortageItems,
        excessItems,
        roundQty(totalBookQty),
        roundQty(totalPhysicalQty),
        roundQty(netVarianceQty),
        roundAmt(netVarianceValue),
        stockJournalVoucherId,
        Number(company_id),
        String(owner_type),
        Number(owner_id),
      ]
    );
    const physicalVoucherId = psvRes.insertId;

    const entryRows = normalizedEntries.map((e) => [
      physicalVoucherId,
      e.stock_item_id,
      e.item_name,
      e.unit,
      e.godown_id,
      e.godown_name,
      e.batch_no,
      e.book_qty,
      e.physical_qty,
      e.variance_qty,
      e.rate,
      e.variance_value,
      e.status,
      e.reason,
    ]);

    await conn.query(
      `INSERT INTO physical_stock_entries (
        physical_voucher_id, stock_item_id, item_name, unit,
        godown_id, godown_name, batch_no,
        book_qty, physical_qty, variance_qty, rate, variance_value, status, reason
      ) VALUES ?`,
      [entryRows]
    );

    await conn.commit();
    res.json({
      success: true,
      message: stockJournalVoucherId
        ? `Physical Stock Voucher ${vNum} saved and Stock Journal adjustment posted`
        : `Physical Stock Verification ${vNum} saved`,
      data: {
        id: physicalVoucherId,
        voucher_number: vNum,
        voucher_date: vDate,
        stock_journal_voucher_id: stockJournalVoucherId,
        total_items: normalizedEntries.length,
        matched_items: matchedItems,
        shortage_items: shortageItems,
        excess_items: excessItems,
        net_variance_qty: roundQty(netVarianceQty),
        net_variance_value: roundAmt(netVarianceValue),
      },
    });
  } catch (error) {
    await conn.rollback();
    console.error('Error in POST /api/books-matching/reconcile:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to save physical stock reconciliation',
    });
  } finally {
    conn.release();
  }
});

/**
 * GET /api/books-matching/register
 * Lists saved Physical Stock Vouchers (Physical Stock Register).
 */
router.get('/api/books-matching/register', async (req, res) => {
  try {
    await ensurePhysicalStockTables();
    const { company_id, owner_type, owner_id } = req.query;
    if (!company_id) {
      return res.status(400).json({ success: false, error: 'company_id is required' });
    }

    let sql = `
      SELECT
        psv.*,
        DATE_FORMAT(psv.voucher_date, '%Y-%m-%d') AS voucher_date_ymd,
        g.name AS godown_name
      FROM physical_stock_vouchers psv
      LEFT JOIN godowns g ON psv.godown_id = g.id
      WHERE psv.company_id = ?
    `;
    const params = [company_id];
    if (owner_type && owner_id) {
      sql += ` AND psv.owner_type = ? AND psv.owner_id = ?`;
      params.push(owner_type, owner_id);
    }
    sql += ` ORDER BY psv.voucher_date DESC, psv.id DESC`;

    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows || [] });
  } catch (error) {
    console.error('Error in GET /api/books-matching/register:', error);
    res.status(500).json({ success: false, error: error.message || 'Internal Server Error' });
  }
});

/**
 * GET /api/books-matching/register/:id
 * Fetches a single Physical Stock Voucher with all its item entries.
 */
router.get('/api/books-matching/register/:id', async (req, res) => {
  try {
    await ensurePhysicalStockTables();
    const { id } = req.params;
    const { company_id } = req.query;

    let vSql = `
      SELECT psv.*, DATE_FORMAT(psv.voucher_date, '%Y-%m-%d') AS voucher_date_ymd, g.name AS godown_name
      FROM physical_stock_vouchers psv
      LEFT JOIN godowns g ON psv.godown_id = g.id
      WHERE psv.id = ?
    `;
    const vParams = [id];
    if (company_id) {
      vSql += ` AND psv.company_id = ?`;
      vParams.push(company_id);
    }

    const [vRows] = await pool.query(vSql, vParams);
    if (!vRows || vRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Physical Stock Voucher not found' });
    }

    const [entries] = await pool.query(
      `SELECT * FROM physical_stock_entries WHERE physical_voucher_id = ? ORDER BY id ASC`,
      [id]
    );

    res.json({
      success: true,
      voucher: vRows[0],
      entries: entries || [],
    });
  } catch (error) {
    console.error('Error in GET /api/books-matching/register/:id:', error);
    res.status(500).json({ success: false, error: error.message || 'Internal Server Error' });
  }
});

/**
 * DELETE /api/books-matching/register/:id
 * Reverses a Physical Stock Voucher and its linked Stock Journal adjustment (if any).
 */
router.delete('/api/books-matching/register/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await ensurePhysicalStockTables();
    const { id } = req.params;
    const { company_id } = req.query;

    let selSql = `SELECT id, stock_journal_voucher_id FROM physical_stock_vouchers WHERE id = ?`;
    const selParams = [id];
    if (company_id) {
      selSql += ` AND company_id = ?`;
      selParams.push(company_id);
    }

    const [rows] = await conn.query(selSql, selParams);
    if (!rows || rows.length === 0) {
      conn.release();
      return res.status(404).json({ success: false, error: 'Physical Stock Voucher not found' });
    }

    const sjId = rows[0].stock_journal_voucher_id;

    await conn.beginTransaction();
    await conn.query(`DELETE FROM physical_stock_entries WHERE physical_voucher_id = ?`, [id]);
    await conn.query(`DELETE FROM physical_stock_vouchers WHERE id = ?`, [id]);
    if (sjId) {
      await conn.query(`DELETE FROM stock_journal_entries WHERE voucher_id = ?`, [sjId]);
      await conn.query(`DELETE FROM stock_journal_vouchers WHERE id = ?`, [sjId]);
    }
    await conn.commit();

    res.json({ success: true, message: 'Physical Stock Verification voucher reversed successfully' });
  } catch (error) {
    await conn.rollback();
    console.error('Error in DELETE /api/books-matching/register/:id:', error);
    res.status(500).json({ success: false, error: error.message || 'Internal Server Error' });
  }
});

module.exports = router;
