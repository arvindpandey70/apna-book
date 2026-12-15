const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const db = require('../db');
const {
  listCompanyPermissions,
  upsertPermissions,
  getAllowedModulesMapForRole,
  mapRoleToPermissionRole,
  normalizeCompanyId,
  PERMISSION_ROLES,
  MODULE_CATALOG,
} = require('../utils/voucherImportPermissions');

function requireSuperAdmin(req, res, next) {
  if (req.user?.role !== 'super_admin') {
    return res.status(403).json({ error: 'Unauthorized. Super Admin only.' });
  }
  return next();
}

/**
 * GET /api/voucher-import-permissions/companies
 * Admin: companies list for the company picker
 */
router.get('/companies', authMiddleware, requireSuperAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        c.id,
        c.name,
        c.gst_number,
        c.financial_year,
        c.state,
        c.employee_id,
        e.firstName AS trader_first_name,
        e.lastName AS trader_last_name,
        e.email AS trader_email
      FROM tbcompanies c
      LEFT JOIN tbemployees e ON e.id = c.employee_id
      ORDER BY c.name ASC
    `);

    res.json({
      success: true,
      companies: rows.map((row) => ({
        id: row.id,
        name: row.name || `Company #${row.id}`,
        gst_number: row.gst_number || null,
        financial_year: row.financial_year || null,
        state: row.state || null,
        employee_id: row.employee_id || null,
        trader_name: [row.trader_first_name, row.trader_last_name].filter(Boolean).join(' ').trim() || null,
        trader_email: row.trader_email || null,
      })),
    });
  } catch (err) {
    console.error('Error listing companies for permissions:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/voucher-import-permissions?company_id=
 * Admin: permission matrix for one company
 */
router.get('/', authMiddleware, requireSuperAdmin, async (req, res) => {
  try {
    const companyId = normalizeCompanyId(req.query.company_id || req.query.companyId);
    if (!companyId) {
      return res.status(400).json({
        success: false,
        error: 'company_id is required. Permissions are company-specific.',
      });
    }

    const permissions = await listCompanyPermissions(companyId);
    res.json({
      success: true,
      company_id: companyId,
      roles: PERMISSION_ROLES,
      catalog: MODULE_CATALOG,
      permissions,
    });
  } catch (err) {
    console.error('Error listing voucher import permissions:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * PUT /api/voucher-import-permissions
 * Admin: save/update module permissions for one company
 * Body: { company_id, permissions: [...] }
 */
router.put('/', authMiddleware, requireSuperAdmin, async (req, res) => {
  try {
    const companyId = normalizeCompanyId(
      req.body?.company_id || req.body?.companyId || req.query?.company_id || req.query?.companyId
    );
    if (!companyId) {
      return res.status(400).json({
        success: false,
        error: 'company_id is required. Permissions are company-specific.',
      });
    }

    const updates = req.body?.permissions || req.body?.modules;
    if (!Array.isArray(updates)) {
      return res.status(400).json({
        success: false,
        error: 'Body must include a permissions array.',
      });
    }

    const permissions = await upsertPermissions(companyId, updates);
    res.json({
      success: true,
      message: 'Company voucher & import permissions saved.',
      company_id: companyId,
      permissions,
    });
  } catch (err) {
    console.error('Error saving voucher import permissions:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/voucher-import-permissions/me?company_id=
 * Authenticated end-user: modules allowed for their role in the active company
 */
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const role = req.user?.role || req.user?.userType || req.user?.type;
    const permissionRole = mapRoleToPermissionRole(role);
    const companyId = normalizeCompanyId(
      req.query.company_id || req.query.companyId || req.user?.companyId
    );

    const modules = await getAllowedModulesMapForRole(role, companyId);
    const allowedKeys = Object.keys(modules).filter((key) => modules[key]);

    res.json({
      success: true,
      role,
      permission_role: permissionRole,
      company_id: companyId,
      modules,
      allowed_module_keys: allowedKeys,
    });
  } catch (err) {
    console.error('Error fetching my voucher import permissions:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/voucher-import-permissions/check/:moduleKey?company_id=
 */
router.get('/check/:moduleKey', authMiddleware, async (req, res) => {
  try {
    const role = req.user?.role || req.user?.userType || req.user?.type;
    const companyId = normalizeCompanyId(
      req.query.company_id || req.query.companyId || req.user?.companyId
    );
    const modules = await getAllowedModulesMapForRole(role, companyId);
    const moduleKey = req.params.moduleKey;
    const explicitlyDenied = modules[moduleKey] === false;

    res.json({
      success: true,
      module_key: moduleKey,
      company_id: companyId,
      allowed: explicitlyDenied ? false : modules[moduleKey] === true,
    });
  } catch (err) {
    console.error('Error checking voucher import permission:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
