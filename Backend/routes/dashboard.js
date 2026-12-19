const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/dashboard-data', async (req, res) => {
  const { employee_id, company_id, user_type, user_id, owner_type, owner_id } = req.query;

  if (!employee_id && !user_id && !company_id) {
    return res.status(400).json({ success: false, error: 'employee_id or user_id required' });
  }

  try {
    let companyInfoQuery;
    let queryParams = [];

    const isAccountant = user_type === 'accountant' || user_type === 'ca' || user_type === 'new_ca';
    const effectiveUserId = user_id || employee_id;

    if (company_id) {
      companyInfoQuery = 'SELECT * FROM tbcompanies WHERE id = ?';
      queryParams = [company_id];
    } else if (isAccountant) {
      companyInfoQuery = `SELECT c.* FROM tbcompanies c INNER JOIN ca_company cc ON c.id = cc.company_id WHERE cc.ca_id = ? ORDER BY c.id DESC LIMIT 1`;
      queryParams = [effectiveUserId];
    } else {
      companyInfoQuery = 'SELECT * FROM tbcompanies WHERE employee_id = ? ORDER BY id DESC LIMIT 1';
      queryParams = [employee_id];
    }

    let companiesQuery;
    let companiesQueryParams = [];

    if (isAccountant) {
      companiesQuery = `SELECT DISTINCT c.*, 0 as isLocked 
        FROM tbcompanies c 
        INNER JOIN ca_company cc ON c.id = cc.company_id 
        WHERE cc.ca_id = ?`;
      companiesQueryParams = [effectiveUserId];
      if (company_id) {
        companiesQuery += ' AND c.id = ?';
        companiesQueryParams.push(company_id);
      }
    } else {
      companiesQuery = `SELECT c.*, 
        (SELECT COUNT(*) FROM tbusers u WHERE u.company_id = c.id) > 0 as isLocked 
        FROM tbcompanies c WHERE c.employee_id = ?`;
      companiesQueryParams = [employee_id];
      if (company_id) {
        companiesQuery += ' AND c.id = ?';
        companiesQueryParams.push(company_id);
      }
    }

    const [[companyInfo]] = await db.query(companyInfoQuery, queryParams);
    const [userLimitRows] = await db.query('SELECT userLimit FROM tbemployees WHERE id = ?', [employee_id || 0]);
    const userLimit = userLimitRows && userLimitRows.length > 0 ? userLimitRows[0].userLimit : 100;
    const [companies] = await db.query(companiesQuery, companiesQueryParams);

    // Fetch ledgers and vouchers for the specific company (using the first one found or the company_id provided)
    const activeCompanyId = company_id || (companyInfo ? companyInfo.id : null);
    let ledgers = [];
    let vouchers = [];
    let stats = {
      salesMonthly: 0,
      purchaseMonthly: 0,
      inputTaxMonthly: 0,
      outputTaxMonthly: 0,
      monthly: []
    };

    if (activeCompanyId) {
      const [ledgerRows] = await db.query('SELECT * FROM ledgers WHERE company_id = ?', [activeCompanyId]);
      
      const { financialYear } = req.query; // e.g. "2025-26" or "2025-2026"

      // Must match the owner scoping used by the voucher registers, otherwise
      // the dashboard counts vouchers the user can neither see nor delete.
      const ownerFilter = owner_type && owner_id ? ' AND owner_type = ? AND owner_id = ?' : '';
      const ownerParams = owner_type && owner_id ? [owner_type, owner_id] : [];

      let vQuery = `SELECT * FROM voucher_main WHERE company_id = ?${ownerFilter}`;
      let vParams = [activeCompanyId, ...ownerParams];

      if (financialYear) {
        const match = financialYear.match(/\d{4}/);
        const year = match ? parseInt(match[0], 10) : new Date().getFullYear();
        const startDate = `${year}-04-01`;
        const endDate = `${year + 1}-03-31`;
        vQuery += ' AND date >= ? AND date <= ?';
        vParams.push(startDate, endDate);
      }

      const [voucherRows] = await db.query(vQuery, vParams);
      ledgers = ledgerRows;
      vouchers = voucherRows;

      // Calculate stats based on financialYear
      let dateFilter = '';
      const queryParams = [activeCompanyId, ...ownerParams];

      if (financialYear) {
        // Filter by financial year range
        const match = financialYear.match(/\d{4}/);
        const year = match ? parseInt(match[0], 10) : new Date().getFullYear();
        const startDate = `${year}-04-01`;
        const endDate = `${year + 1}-03-31`;

        dateFilter = ' AND date >= ? AND date <= ?';
        queryParams.push(startDate, endDate);
      } else if (financialYear === undefined) {
        // Default: Current Month (original behavior)
        const currentMonth = new Date().getMonth() + 1;
        const currentYear = new Date().getFullYear();
        dateFilter = ' AND MONTH(date) = ? AND YEAR(date) = ?';
        queryParams.push(currentMonth, currentYear);
      } else {
        // financialYear === "" (Clear) -> All time, no more filters needed
      }

      const salesWhere = `WHERE company_id = ?${ownerFilter}${dateFilter} AND (isQuotation = 0 OR isQuotation IS NULL)`;
      const purchaseWhere = `WHERE company_id = ?${ownerFilter}${dateFilter}`;

      const [salesStats] = await db.query(
        `SELECT SUM(total) as totalSales, SUM(cgstTotal + sgstTotal + igstTotal) as totalOutputTax
         FROM sales_vouchers ${salesWhere}`,
        queryParams
      );
      const [purchaseStats] = await db.query(
        `SELECT SUM(total) as totalPurchases, SUM(cgstTotal + sgstTotal + igstTotal) as totalInputTax
         FROM purchase_vouchers ${purchaseWhere}`,
        queryParams
      );

      const [salesByMonth] = await db.query(
        `SELECT MONTH(date) as month, SUM(total) as total, SUM(cgstTotal + sgstTotal + igstTotal) as tax
         FROM sales_vouchers ${salesWhere} GROUP BY MONTH(date)`,
        queryParams
      );
      const [purchaseByMonth] = await db.query(
        `SELECT MONTH(date) as month, SUM(total) as total, SUM(cgstTotal + sgstTotal + igstTotal) as tax
         FROM purchase_vouchers ${purchaseWhere} GROUP BY MONTH(date)`,
        queryParams
      );

      const monthly = Array.from({ length: 12 }, (_, i) => ({
        month: i + 1,
        sales: 0,
        purchase: 0,
        outputTax: 0,
        inputTax: 0
      }));
      salesByMonth.forEach((r) => {
        if (!r.month) return;
        monthly[r.month - 1].sales = Number(r.total || 0);
        monthly[r.month - 1].outputTax = Number(r.tax || 0);
      });
      purchaseByMonth.forEach((r) => {
        if (!r.month) return;
        monthly[r.month - 1].purchase = Number(r.total || 0);
        monthly[r.month - 1].inputTax = Number(r.tax || 0);
      });

      stats = {
        salesMonthly: salesStats[0]?.totalSales || 0,
        purchaseMonthly: purchaseStats[0]?.totalPurchases || 0,
        outputTaxMonthly: salesStats[0]?.totalOutputTax || 0,
        inputTaxMonthly: purchaseStats[0]?.totalInputTax || 0,
        monthly
      };
    }

    res.json({
      success: true,
      companyInfo: companyInfo || null,
      companies: companies || [],
      userLimit,
      ledgers,
      vouchers,
      stats
    });
  } catch (err) {
    console.error('Error fetching dashboard data:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

router.get('/companies-by-employee', async (req, res) => {
  const { employee_id } = req.query;


  if (!employee_id) {
    return res.status(400).json({ success: false, error: 'employee_id required' });
  }

  try {
    const [companies] = await db.query(
      `SELECT c.id, c.name, 
       (SELECT COUNT(*) FROM tbusers u WHERE u.company_id = c.id) > 0 as isLocked 
       FROM tbcompanies c WHERE c.employee_id = ?`,
      [employee_id]
    );

    res.json({ success: true, companies });
  } catch (err) {
    console.error('Error fetching companies by employee:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});
// Assuming CA's ID is available as req.query.ca_id
router.get('/companies-by-ca', async (req, res) => {
  const caId = req.query.ca_id;
  const { financialYear } = req.query;
  if (!caId) return res.status(400).json({ message: 'Missing ca_id' });

  let connection;
  try {
    connection = await db.getConnection();

    // 1. Look up the CA's name using their ID (fdSiNo)
    const [caRows] = await connection.query('SELECT fdname FROM tbca WHERE fdSiNo = ?', [caId]);

    const caName = caRows.length > 0 ? caRows[0].fdname.trim() : null;

    // 2. Find companies linked to this CA (via accountant name or ca_company)
    const [rows] = await connection.query(
      `SELECT id, name, assessee_name, company_type, employee_id, pan_number, gst_number, address,
       (SELECT COUNT(*) FROM tbusers u WHERE u.company_id = tbcompanies.id) > 0 as isLocked
       FROM tbcompanies 
       WHERE (fdAccountantName = ? AND fdAccountantName IS NOT NULL AND fdAccountantName != '') 
          OR id IN (SELECT company_id FROM ca_company WHERE ca_id = ?)`,
      [caName, caId]
    );

    if (financialYear) {
      const match = financialYear.match(/\d{4}/);
      const year = match ? parseInt(match[0], 10) : new Date().getFullYear();
      const startDate = `${year}-04-01`;
      const endDate = `${year + 1}-03-31`;

      for (let company of rows) {
        const [salesStats] = await connection.query(
          `SELECT SUM(total) as totalSales FROM sales_vouchers WHERE company_id = ? AND date >= ? AND date <= ?`,
          [company.id, startDate, endDate]
        );
        const [purchaseStats] = await connection.query(
          `SELECT SUM(total) as totalPurchases FROM purchase_vouchers WHERE company_id = ? AND date >= ? AND date <= ?`,
          [company.id, startDate, endDate]
        );
        const [voucherStats] = await connection.query(
          `SELECT COUNT(*) as totalVouchers FROM voucher_main WHERE company_id = ? AND date >= ? AND date <= ?`,
          [company.id, startDate, endDate]
        );

        company.fyTotalSales = salesStats[0]?.totalSales || 0;
        company.fyTotalPurchases = purchaseStats[0]?.totalPurchases || 0;
        company.fyTotalVouchers = voucherStats[0]?.totalVouchers || 0;
      }
    }

    res.json({ companies: rows });
  } catch (err) {
    console.error('Error fetching companies by CA ID:', err);
    res.status(500).json({ message: err.message });
  } finally {
    if (connection) connection.release();
  }
});



router.get('/companies-by-new-ca', async (req, res) => {
  const caId = req.query.ca_id;
  if (!caId) return res.status(400).json({ message: 'Missing ca_id' });

  try {
    const [companies] = await db.query(
      `SELECT c.id, c.name, 
       (SELECT COUNT(*) FROM tbusers u WHERE u.company_id = c.id) > 0 as isLocked 
       FROM tbcompanies c
       INNER JOIN ca_company cc ON c.id = cc.company_id
       WHERE cc.ca_id = ?`,
      [caId]
    );

    res.json({ companies });
  } catch (err) {
    console.error('Error fetching companies for new ca:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
