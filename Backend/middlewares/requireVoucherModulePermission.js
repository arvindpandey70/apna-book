const authMiddleware = require('./authMiddleware');
const {
  isModuleAllowedForRole,
  resolveModuleKeyFromHint,
  extractCompanyIdFromRequest,
} = require('../utils/voucherImportPermissions');

/**
 * Express middleware factory: require JWT + company-scoped module permission.
 */
function requireVoucherModulePermission(moduleKeyOrOptions) {
  const options = Array.isArray(moduleKeyOrOptions)
    ? { moduleKeys: moduleKeyOrOptions }
    : typeof moduleKeyOrOptions === 'string'
      ? { moduleKey: moduleKeyOrOptions }
      : moduleKeyOrOptions || {};

  return [
    authMiddleware,
    async (req, res, next) => {
      try {
        const candidates = [];
        if (options.moduleKey) candidates.push(options.moduleKey);
        if (Array.isArray(options.moduleKeys)) candidates.push(...options.moduleKeys);

        if (!candidates.length && options.fromBody) {
          const resolved = resolveModuleKeyFromHint(req.body?.[options.fromBody]);
          if (resolved) candidates.push(resolved);
        }
        if (!candidates.length && options.fromQuery) {
          const resolved = resolveModuleKeyFromHint(req.query?.[options.fromQuery]);
          if (resolved) candidates.push(resolved);
        }
        if (!candidates.length && options.fromParams) {
          const resolved = resolveModuleKeyFromHint(req.params?.[options.fromParams]);
          if (resolved) candidates.push(resolved);
        }
        if (!candidates.length && options.hint) {
          const resolved = resolveModuleKeyFromHint(options.hint);
          if (resolved) candidates.push(resolved);
        }

        if (!candidates.length) {
          return res.status(400).json({
            success: false,
            error: 'Module permission key could not be resolved for this request.',
          });
        }

        const companyId = extractCompanyIdFromRequest(req);
        if (!companyId) {
          return res.status(400).json({
            success: false,
            error: 'company_id is required for module permission checks.',
          });
        }

        const role = req.user?.role || req.user?.userType || req.user?.type;
        let allowedKey = null;
        for (const key of candidates) {
          // eslint-disable-next-line no-await-in-loop
          if (await isModuleAllowedForRole(key, role, companyId)) {
            allowedKey = key;
            break;
          }
        }

        if (!allowedKey) {
          return res.status(403).json({
            success: false,
            error: 'You do not have permission to access this voucher/import module for this company.',
            module_key: candidates[0],
            module_keys: candidates,
            company_id: companyId,
          });
        }

        req.voucherModuleKey = allowedKey;
        req.voucherPermissionCompanyId = companyId;
        next();
      } catch (err) {
        console.error('requireVoucherModulePermission error:', err);
        return res.status(500).json({
          success: false,
          error: 'Failed to validate module permissions.',
        });
      }
    },
  ];
}

module.exports = requireVoucherModulePermission;
