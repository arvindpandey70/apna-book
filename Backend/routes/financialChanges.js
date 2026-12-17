const express = require("express");
const router = express.Router();
const pool = require("../db");

/**
 * Parse financial year string into start/end calendar years.
 * Accepts: "2026-27", "2026-2027", "26-27"
 */
function parseFinancialYear(financialYear) {
  const raw = String(financialYear || "").trim();
  const match = raw.match(/(\d{2,4})\s*[-/]\s*(\d{2,4})/);
  if (!match) {
    const now = new Date();
    const startYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
    return { startYear, endYear: startYear + 1 };
  }

  let startYear = parseInt(match[1], 10);
  let endYear = parseInt(match[2], 10);

  if (startYear < 100) startYear += 2000;
  if (endYear < 100) {
    // "2026-27" → endYear 27 → 2027
    endYear += Math.floor(startYear / 100) * 100;
    if (endYear < startYear) endYear += 100;
  }

  return { startYear, endYear };
}

function fyLabel(startYear, endYear) {
  return `${startYear}-${String(endYear).slice(-2)}`;
}

function fyFullLabel(startYear, endYear) {
  return `${startYear}-${endYear}`;
}

async function getClosingBalancesAsOn(companyId, ownerType, ownerId, asOnDate) {
  const endDate = `${asOnDate} 23:59:59`;

  const [ledgerGroups] = await pool.query(
    `SELECT id, name, type, parent 
     FROM ledger_groups 
     WHERE (company_id = ? AND owner_type = ? AND owner_id = ?)
        OR (company_id = ? AND company_id > 0)
        OR (company_id = 0 AND owner_type = 'employee' AND owner_id = 0)`,
    [companyId, ownerType, ownerId, companyId]
  );

  const [ledgers] = await pool.query(
    `SELECT 
       l.id, 
       l.name, 
       l.group_id,
       CAST(l.opening_balance AS DECIMAL(15,2)) AS opening_balance,
       l.balance_type,
       g.name AS group_name
     FROM ledgers l
     LEFT JOIN ledger_groups g ON l.group_id = g.id
     WHERE (l.company_id = ? AND ((l.owner_type = ? AND l.owner_id = ?) OR l.owner_id = 0))
        OR (l.company_id = ? AND l.company_id > 0)`,
    [companyId, ownerType, ownerId, companyId]
  );

  const [txRows] = await pool.query(
    `SELECT ve.ledger_id,
            SUM(CASE WHEN ve.entry_type = 'debit' THEN ve.amount ELSE 0 END) AS total_debit,
            SUM(CASE WHEN ve.entry_type = 'credit' THEN ve.amount ELSE 0 END) AS total_credit
     FROM voucher_entries ve
     JOIN voucher_main vm ON ve.voucher_id = vm.id AND ve.voucher_type = vm.voucher_type
     WHERE vm.company_id = ? AND vm.date <= ?
     GROUP BY ve.ledger_id`,
    [companyId, endDate]
  );

  const txMap = {};
  txRows.forEach((r) => {
    txMap[r.ledger_id] = {
      debit: parseFloat(r.total_debit) || 0,
      credit: parseFloat(r.total_credit) || 0,
    };
  });

  const getSubGroupIds = (parentGroupId) => {
    const ids = [Number(parentGroupId)];
    const traverse = (pId) => {
      ledgerGroups
        .filter((g) => Number(g.parent) === Number(pId))
        .forEach((c) => {
          ids.push(Number(c.id));
          traverse(Number(c.id));
        });
    };
    traverse(parentGroupId);
    return ids;
  };

  const categories = [
    { key: "CapitalAccount", name: "Capital Account", groupId: -4, isLiability: true, section: "liabilities" },
    { key: "LoanLiability", name: "Loan (Liability)", groupId: -13, isLiability: true, section: "liabilities" },
    { key: "CurrentLiability", name: "Current Liabilities", groupId: -6, isLiability: true, section: "liabilities" },
    { key: "FixedAssets", name: "Fixed Assets", groupId: -9, isLiability: false, section: "assets" },
    { key: "CurrentAssets", name: "Current Assets", groupId: -5, isLiability: false, section: "assets" },
  ];

  const result = {};

  categories.forEach((cat) => {
    const groupIds = getSubGroupIds(cat.groupId);
    const catLedgers = ledgers.filter((l) => groupIds.includes(Number(l.group_id)));

    let categoryTotal = 0;
    const items = catLedgers.map((l) => {
      const ob = parseFloat(l.opening_balance) || 0;
      const openSigned = l.balance_type === "debit" ? ob : -ob;
      const tx = txMap[l.id] || { debit: 0, credit: 0 };
      const closingSigned = openSigned + tx.debit - tx.credit;
      categoryTotal += closingSigned;

      // Liabilities shown as positive credit amounts; assets as positive debit amounts
      const display = cat.isLiability ? -closingSigned : closingSigned;
      return {
        id: l.id,
        name: l.name,
        amount: Number(display.toFixed(2)),
      };
    });

    const displayTotal = cat.isLiability ? -categoryTotal : categoryTotal;
    result[cat.key] = {
      key: cat.key,
      name: cat.name,
      section: cat.section,
      isLiability: cat.isLiability,
      amount: Number(displayTotal.toFixed(2)),
      items: items.filter((i) => Math.abs(i.amount) >= 0.01),
    };
  });

  return result;
}

// GET /api/financial-changes
router.get("/", async (req, res) => {
  const { company_id, owner_type, owner_id, financialYear } = req.query;

  if (!company_id || !owner_type || !owner_id) {
    return res.status(400).json({
      error: "Missing tenant parameters (company_id, owner_type, owner_id)",
    });
  }

  try {
    const { startYear, endYear } = parseFinancialYear(financialYear);

    // Current FY: startYear-endYear → closing 31 Mar endYear
    // Previous FY: (startYear-1)-startYear → closing 31 Mar startYear
    const previous = {
      label: fyLabel(startYear - 1, startYear),
      fullLabel: fyFullLabel(startYear - 1, startYear),
      closingDate: `${startYear}-03-31`,
      closingLabel: `31-Mar-${startYear}`,
    };
    const current = {
      label: fyLabel(startYear, endYear),
      fullLabel: fyFullLabel(startYear, endYear),
      closingDate: `${endYear}-03-31`,
      closingLabel: `31-Mar-${endYear}`,
    };

    const [previousBalances, currentBalances] = await Promise.all([
      getClosingBalancesAsOn(company_id, owner_type, owner_id, previous.closingDate),
      getClosingBalancesAsOn(company_id, owner_type, owner_id, current.closingDate),
    ]);

    const keys = Object.keys(previousBalances);
    const rows = keys.map((key) => {
      const prev = previousBalances[key];
      const curr = currentBalances[key];
      const previousAmount = prev?.amount || 0;
      const currentAmount = curr?.amount || 0;
      const difference = Number((currentAmount - previousAmount).toFixed(2));

      // Merge ledger items from both years
      const itemMap = new Map();
      (prev?.items || []).forEach((item) => {
        itemMap.set(item.id, {
          id: item.id,
          name: item.name,
          previous: item.amount,
          current: 0,
          difference: 0,
        });
      });
      (curr?.items || []).forEach((item) => {
        const existing = itemMap.get(item.id);
        if (existing) {
          existing.current = item.amount;
          existing.difference = Number((item.amount - existing.previous).toFixed(2));
        } else {
          itemMap.set(item.id, {
            id: item.id,
            name: item.name,
            previous: 0,
            current: item.amount,
            difference: item.amount,
          });
        }
      });

      return {
        key,
        name: prev?.name || curr?.name || key,
        section: prev?.section || curr?.section || "assets",
        isLiability: !!(prev?.isLiability || curr?.isLiability),
        previous: previousAmount,
        current: currentAmount,
        difference,
        items: Array.from(itemMap.values()).sort((a, b) =>
          a.name.localeCompare(b.name)
        ),
      };
    });

    const liabilities = rows.filter((r) => r.section === "liabilities");
    const assets = rows.filter((r) => r.section === "assets");

    const sum = (list, field) =>
      Number(list.reduce((acc, r) => acc + (r[field] || 0), 0).toFixed(2));

    res.json({
      success: true,
      previous,
      current,
      sections: [
        {
          key: "liabilities",
          title: "Liabilities",
          rows: liabilities,
          totals: {
            previous: sum(liabilities, "previous"),
            current: sum(liabilities, "current"),
            difference: sum(liabilities, "difference"),
          },
        },
        {
          key: "assets",
          title: "Assets",
          rows: assets,
          totals: {
            previous: sum(assets, "previous"),
            current: sum(assets, "current"),
            difference: sum(assets, "difference"),
          },
        },
      ],
    });
  } catch (err) {
    console.error("Financial Changes API error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

module.exports = router;
