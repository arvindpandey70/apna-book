const db = require('../db');
const {
  ensurePermissionsTable,
  seedMissingModulesForCompany,
  listCompanyPermissions,
} = require('../utils/voucherImportPermissions');

(async () => {
  await ensurePermissionsTable();

  const companyId = process.argv[2];
  if (!companyId) {
    const [companies] = await db.query('SELECT id, name FROM tbcompanies ORDER BY id ASC LIMIT 5');
    console.log('Usage: node scripts/seed-voucher-permissions.js <company_id>');
    console.log('Sample companies:', companies);
    process.exit(0);
  }

  await seedMissingModulesForCompany(companyId);
  const rows = await listCompanyPermissions(companyId);
  console.log(`Seeded ${rows.length} modules for company ${companyId}`);
  console.log(
    rows
      .filter((r) => r.module_section === 'Report Data Imports')
      .map((r) => ({ k: r.module_key, roles: r.allowed_roles }))
  );
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
