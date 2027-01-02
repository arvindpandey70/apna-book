const db = require('../db');

/** Canonical permission roles used by Admin UI */
const PERMISSION_ROLES = ['user', 'accountant', 'ca'];

/**
 * Map JWT / login role strings onto permission buckets.
 * User = trader/employee & company users
 * Accountant = accountant
 * CA = ca / new_ca / ca_employee
 */
function mapRoleToPermissionRole(roleOrType) {
  const role = String(roleOrType || '').trim().toLowerCase();
  if (!role) return null;
  if (role === 'employee' || role === 'company_user' || role === 'user') return 'user';
  if (role === 'accountant') return 'accountant';
  if (role === 'ca' || role === 'new_ca' || role === 'ca_employee') return 'ca';
  if (role === 'super_admin' || role === 'admin') return 'admin';
  return null;
}

/** Seed catalog — keys match frontend VouchersIndex module ids */
const MODULE_CATALOG = [
  { module_key: 'payment', module_name: 'Payment', module_section: 'Accounting Vouchers', sort_order: 10 },
  { module_key: 'receipt', module_name: 'Receipt', module_section: 'Accounting Vouchers', sort_order: 20 },
  { module_key: 'contra', module_name: 'Contra', module_section: 'Accounting Vouchers', sort_order: 30 },
  { module_key: 'journal', module_name: 'Journal', module_section: 'Accounting Vouchers', sort_order: 40 },
  { module_key: 'sales', module_name: 'Sales', module_section: 'Trading Vouchers', sort_order: 50 },
  { module_key: 'purchase', module_name: 'Purchase', module_section: 'Trading Vouchers', sort_order: 60 },
  { module_key: 'sales-order', module_name: 'Sales Order', module_section: 'Trading Vouchers', sort_order: 70 },
  { module_key: 'purchase-order', module_name: 'Purchase Order', module_section: 'Trading Vouchers', sort_order: 80 },
  { module_key: 'quotation', module_name: 'Quotation', module_section: 'Trading Vouchers', sort_order: 90 },
  { module_key: 'debit-note', module_name: 'Debit Note from Creditor', module_section: 'Credit/Debit Notes', sort_order: 100 },
  { module_key: 'credit-note', module_name: 'Credit Note from Creditor', module_section: 'Credit/Debit Notes', sort_order: 110 },
  { module_key: 'debit-note-debtor', module_name: 'Debit Note to Debtor', module_section: 'Credit/Debit Notes', sort_order: 112 },
  { module_key: 'credit-note-debtor', module_name: 'Credit Note to Debtor', module_section: 'Credit/Debit Notes', sort_order: 114 },
  { module_key: 'stock-journal', module_name: 'Stock Journal', module_section: 'Inventory Vouchers', sort_order: 120 },
  { module_key: 'delivery-note', module_name: 'Delivery Note', module_section: 'Inventory Vouchers', sort_order: 130 },
  { module_key: 'import-vouchers', module_name: 'Import Vouchers', module_section: 'Import Vouchers', sort_order: 140 },
  { module_key: 'bank-statement-import', module_name: 'Bank Statement', module_section: 'Import Vouchers', sort_order: 150 },
  { module_key: 'purchase-import', module_name: 'Purchase Import', module_section: 'Import Vouchers', sort_order: 160 },
  { module_key: 'sales-import', module_name: 'Sales Import', module_section: 'Import Vouchers', sort_order: 170 },
  { module_key: 'credit-debit-import', module_name: 'Credit Note from Creditor Import', module_section: 'Import Vouchers', sort_order: 180 },
  { module_key: 'debit-note-import', module_name: 'Debit Note from Creditor Import', module_section: 'Import Vouchers', sort_order: 190 },
  { module_key: 'credit-note-debtor-import', module_name: 'Credit Note to Debtor Import', module_section: 'Import Vouchers', sort_order: 192 },
  { module_key: 'debit-note-debtor-import', module_name: 'Debit Note to Debtor Import', module_section: 'Import Vouchers', sort_order: 194 },
  { module_key: 'ats-168-import', module_name: 'ATS 168', module_section: 'Report Data Imports', sort_order: 200 },
  { module_key: 'ais-import', module_name: 'AIS', module_section: 'Report Data Imports', sort_order: 210 },
  { module_key: 'gstr1-import', module_name: 'GSTR1', module_section: 'Report Data Imports', sort_order: 220 },
  { module_key: 'gstr3b-import', module_name: 'GSTR3B', module_section: 'Report Data Imports', sort_order: 230 },
  { module_key: 'gstr2a-import', module_name: 'GSTR2A', module_section: 'Report Data Imports', sort_order: 240 },
  { module_key: 'gstr2b-import', module_name: 'GSTR2B', module_section: 'Report Data Imports', sort_order: 250 },
];

/** API path / operation → module_key for backend enforcement */
const API_MODULE_MAP = {
  'ats-168': 'ats-168-import',
  '26as': 'ats-168-import',
  'ais': 'ais-import',
  'gstr1': 'gstr1-import',
  'gstr3b': 'gstr3b-import',
  'gstr2a': 'gstr2a-import',
  'gstr2b': 'gstr2b-import',
  'payment_import': 'import-vouchers',
  'receipt_import': 'import-vouchers',
  'contra_import': 'bank-statement-import',
  'journal_import': 'bank-statement-import',
  'credit_note_import': 'credit-debit-import',
  'debit_note_import': 'debit-note-import',
  'credit_note_debtor_import': 'credit-note-debtor-import',
  'debit_note_debtor_import': 'debit-note-debtor-import',
  'purchase_summary_import': 'purchase-import',
  'sales_summary_import': 'sales-import',
  'purchase_import': 'purchase-import',
  'sales_import': 'sales-import',
  'bank_import': 'bank-statement-import',
};

let tableEnsured = false;

function normalizeCompanyId(companyId) {
  if (companyId === undefined || companyId === null) return null;
  const value = String(companyId).trim();
  if (!value || value === '0' || value === 'null' || value === 'undefined') return null;
  return value;
}

function parseAllowedRoles(value) {
  if (Array.isArray(value)) {
    return value.map((r) => String(r).toLowerCase()).filter((r) => PERMISSION_ROLES.includes(r));
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parseAllowedRoles(parsed);
    } catch {
      return [];
    }
  }
  return [];
}

function extractCompanyIdFromRequest(req) {
  if (!req) return null;
  return normalizeCompanyId(
    req.body?.company_id ||
      req.body?.companyId ||
      req.query?.company_id ||
      req.query?.companyId ||
      req.params?.companyId ||
      req.params?.company_id ||
      req.user?.companyId ||
      null
  );
}

async function ensurePermissionsTable() {
  if (tableEnsured) return;

  await db.query(`
    CREATE TABLE IF NOT EXISTS tb_voucher_import_permissions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id VARCHAR(64) NOT NULL,
      module_key VARCHAR(64) NOT NULL,
      module_name VARCHAR(128) NOT NULL,
      module_section VARCHAR(64) DEFAULT 'general',
      allowed_roles TEXT NOT NULL,
      is_enabled TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_company_module (company_id, module_key),
      INDEX idx_company_enabled_sort (company_id, is_enabled, sort_order)
    )
  `);

  try {
    const [cols] = await db.query('SHOW COLUMNS FROM tb_voucher_import_permissions');
    const colMap = Object.fromEntries(cols.map((c) => [c.Field, c]));

    if (!colMap.company_id) {
      await db.query(
        `ALTER TABLE tb_voucher_import_permissions
         ADD COLUMN company_id VARCHAR(64) NOT NULL DEFAULT '0' AFTER id`
      );
      // Remove leftover universal rows (company_id = 0) so each company is configured separately
      await db.query(`DELETE FROM tb_voucher_import_permissions WHERE company_id = '0' OR company_id = ''`);
    }

    if (colMap.allowed_roles && String(colMap.allowed_roles.Type).toLowerCase().includes('json')) {
      await db.query(
        'ALTER TABLE tb_voucher_import_permissions MODIFY allowed_roles TEXT NOT NULL'
      );
    }

    const [indexes] = await db.query('SHOW INDEX FROM tb_voucher_import_permissions');
    const hasOldUnique = indexes.some(
      (idx) => idx.Key_name === 'uq_module_key' && Number(idx.Non_unique) === 0
    );
    const hasCompanyUnique = indexes.some(
      (idx) => idx.Key_name === 'uq_company_module' && Number(idx.Non_unique) === 0
    );

    if (hasOldUnique) {
      await db.query('ALTER TABLE tb_voucher_import_permissions DROP INDEX uq_module_key');
    }
    if (!hasCompanyUnique) {
      await db.query(
        'ALTER TABLE tb_voucher_import_permissions ADD UNIQUE KEY uq_company_module (company_id, module_key)'
      );
    }
  } catch (err) {
    console.warn('voucher import permissions migrate skipped:', err.message);
  }

  tableEnsured = true;
}

async function seedMissingModulesForCompany(companyId) {
  const cid = normalizeCompanyId(companyId);
  if (!cid) throw new Error('company_id is required');

  await ensurePermissionsTable();
  const defaultRoles = JSON.stringify(PERMISSION_ROLES);

  for (const mod of MODULE_CATALOG) {
    await db.query(
      `INSERT INTO tb_voucher_import_permissions
        (company_id, module_key, module_name, module_section, allowed_roles, is_enabled, sort_order)
       VALUES (?, ?, ?, ?, ?, 1, ?)
       ON DUPLICATE KEY UPDATE
         module_name = VALUES(module_name),
         module_section = VALUES(module_section),
         sort_order = VALUES(sort_order)`,
      [cid, mod.module_key, mod.module_name, mod.module_section, defaultRoles, mod.sort_order]
    );
  }
}

/** @deprecated use seedMissingModulesForCompany */
async function seedMissingModules(companyId) {
  if (!companyId) return;
  return seedMissingModulesForCompany(companyId);
}

async function listCompanyPermissions(companyId) {
  const cid = normalizeCompanyId(companyId);
  if (!cid) throw new Error('company_id is required');

  await seedMissingModulesForCompany(cid);
  const [rows] = await db.query(
    `SELECT id, company_id, module_key, module_name, module_section, allowed_roles, is_enabled, sort_order, created_at, updated_at
     FROM tb_voucher_import_permissions
     WHERE company_id = ?
     ORDER BY sort_order ASC, module_name ASC`,
    [cid]
  );
  return rows.map((row) => ({
    ...row,
    company_id: String(row.company_id),
    allowed_roles: parseAllowedRoles(row.allowed_roles),
    is_enabled: !!row.is_enabled,
  }));
}

/** @deprecated use listCompanyPermissions */
async function listAllPermissions(companyId) {
  return listCompanyPermissions(companyId);
}

async function getModulePermission(moduleKey, companyId) {
  const cid = normalizeCompanyId(companyId);
  if (!cid) return null;

  await seedMissingModulesForCompany(cid);
  const [rows] = await db.query(
    `SELECT id, company_id, module_key, module_name, module_section, allowed_roles, is_enabled
     FROM tb_voucher_import_permissions
     WHERE company_id = ? AND module_key = ?
     LIMIT 1`,
    [cid, moduleKey]
  );
  if (!rows.length) return null;
  const row = rows[0];
  return {
    ...row,
    company_id: String(row.company_id),
    allowed_roles: parseAllowedRoles(row.allowed_roles),
    is_enabled: !!row.is_enabled,
  };
}

/**
 * Returns true if the given login role may access the module for this company.
 * If company has no config yet, seed defaults (all roles allowed).
 * Admin / super_admin always allowed.
 */
async function isModuleAllowedForRole(moduleKey, roleOrType, companyId) {
  const permissionRole = mapRoleToPermissionRole(roleOrType);
  if (permissionRole === 'admin') return true;
  if (!permissionRole) return false;

  const cid = normalizeCompanyId(companyId);
  // Without company context, deny mutating operations (secure default)
  if (!cid) return false;

  const module = await getModulePermission(moduleKey, cid);
  if (!module) return true;
  if (!module.is_enabled) return false;
  return module.allowed_roles.includes(permissionRole);
}

async function getAllowedModulesMapForRole(roleOrType, companyId) {
  const permissionRole = mapRoleToPermissionRole(roleOrType);
  const cid = normalizeCompanyId(companyId);

  if (!cid) {
    // No company selected — no voucher modules until company context exists
    return Object.fromEntries(MODULE_CATALOG.map((m) => [m.module_key, false]));
  }

  const modules = await listCompanyPermissions(cid);

  if (permissionRole === 'admin') {
    return Object.fromEntries(modules.map((m) => [m.module_key, true]));
  }

  const map = {};
  for (const m of modules) {
    if (!permissionRole) {
      map[m.module_key] = false;
      continue;
    }
    map[m.module_key] = !!m.is_enabled && m.allowed_roles.includes(permissionRole);
  }
  return map;
}

async function upsertPermissions(companyId, updates) {
  const cid = normalizeCompanyId(companyId);
  if (!cid) throw new Error('company_id is required');
  await ensurePermissionsTable();
  if (!Array.isArray(updates) || updates.length === 0) {
    throw new Error('permissions array is required');
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    for (const item of updates) {
      const moduleKey = String(item.module_key || '').trim();
      if (!moduleKey) continue;

      const catalog = MODULE_CATALOG.find((m) => m.module_key === moduleKey);
      const moduleName = String(item.module_name || catalog?.module_name || moduleKey).trim();
      const moduleSection = String(item.module_section || catalog?.module_section || 'general').trim();
      const sortOrder = Number.isFinite(Number(item.sort_order))
        ? Number(item.sort_order)
        : catalog?.sort_order || 0;

      let roles = parseAllowedRoles(item.allowed_roles);
      if (item.allow_user === true && !roles.includes('user')) roles.push('user');
      if (item.allow_user === false) roles = roles.filter((r) => r !== 'user');
      if (item.allow_accountant === true && !roles.includes('accountant')) roles.push('accountant');
      if (item.allow_accountant === false) roles = roles.filter((r) => r !== 'accountant');
      if (item.allow_ca === true && !roles.includes('ca')) roles.push('ca');
      if (item.allow_ca === false) roles = roles.filter((r) => r !== 'ca');

      const isEnabled = item.is_enabled === undefined || item.is_enabled === null
        ? 1
        : item.is_enabled
          ? 1
          : 0;

      await connection.query(
        `INSERT INTO tb_voucher_import_permissions
          (company_id, module_key, module_name, module_section, allowed_roles, is_enabled, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           module_name = VALUES(module_name),
           module_section = VALUES(module_section),
           allowed_roles = VALUES(allowed_roles),
           is_enabled = VALUES(is_enabled),
           sort_order = VALUES(sort_order)`,
        [cid, moduleKey, moduleName, moduleSection, JSON.stringify(roles), isEnabled, sortOrder]
      );
    }
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }

  return listCompanyPermissions(cid);
}

function resolveModuleKeyFromHint(hint) {
  if (!hint) return null;
  const key = String(hint).trim().toLowerCase();
  if (MODULE_CATALOG.some((m) => m.module_key === key)) return key;
  return API_MODULE_MAP[key] || null;
}

module.exports = {
  PERMISSION_ROLES,
  MODULE_CATALOG,
  API_MODULE_MAP,
  mapRoleToPermissionRole,
  normalizeCompanyId,
  extractCompanyIdFromRequest,
  ensurePermissionsTable,
  seedMissingModules,
  seedMissingModulesForCompany,
  listAllPermissions,
  listCompanyPermissions,
  getModulePermission,
  isModuleAllowedForRole,
  getAllowedModulesMapForRole,
  upsertPermissions,
  resolveModuleKeyFromHint,
  parseAllowedRoles,
};
