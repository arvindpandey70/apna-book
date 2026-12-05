const express = require("express");
const router = express.Router();
const pool = require("../db"); // your mysql2 connection pool

// GET /api/balance-sheet
router.get("/api/balance-sheet", async (req, res) => {
  const { company_id, owner_type, owner_id } = req.query;
  if (!company_id || !owner_type || !owner_id) {
    return res.status(400).json({ error: "Missing tenant parameters" });
  }

  try {
    // Fetch only groups for this tenant (if groups are tenant-specific)
    // Fetch only groups for this tenant (if groups are tenant-specific)
    const [ledgerGroups] = await pool.query(
      `
      SELECT id, name, type, parent 
      FROM ledger_groups 
      WHERE (company_id = ? AND owner_type = ? AND owner_id = ?)
      OR (company_id = ? AND company_id > 0)
      OR (company_id = 0 AND owner_type = 'employee' AND owner_id = 0)`,
      [company_id, owner_type, owner_id, company_id]
    );

    // Fetch only ledgers for this tenant
    const [ledgers] = await pool.query(
      `
      SELECT 
        l.id, 
        l.name, 
        l.group_id,
        CAST(l.opening_balance AS DECIMAL(15,2)) AS opening_balance,
        l.balance_type,
        l.closing_balance,
        g.name AS group_name,
        g.type AS group_type
      FROM ledgers l
      LEFT JOIN ledger_groups g
        ON l.group_id = g.id
      WHERE (l.company_id = ? AND ((l.owner_type = ? AND l.owner_id = ?) OR l.owner_id = 0))
         OR (l.company_id = ? AND l.company_id > 0)
      ORDER BY g.type, g.name, l.name
    `,
      [company_id, owner_type, owner_id, company_id]
    );

    // Fetch transferred Profit/Loss from voucher_entries narration
    const [transferredEntries] = await pool.query(
      `SELECT narration FROM voucher_entries 
       WHERE (narration LIKE 'PROFIT_TR:%' OR narration LIKE 'LOSS_TR:%')
       AND voucher_id IN (SELECT id FROM voucher_main WHERE company_id = ?)`,
      [company_id]
    );

    let transferredProfit = 0;
    let transferredLoss = 0;
    transferredEntries.forEach(entry => {
      if (entry.narration.startsWith('PROFIT_TR:')) {
        transferredProfit = Math.max(transferredProfit, parseFloat(entry.narration.split(':')[1]) || 0);
      } else if (entry.narration.startsWith('LOSS_TR:')) {
        transferredLoss = Math.max(transferredLoss, parseFloat(entry.narration.split(':')[1]) || 0);
      }
    });

    res.json({ ledgerGroups, ledgers, transferredProfit, transferredLoss });
  } catch (err) {
    console.error("Error fetching balance sheet data", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.get("/api/balance-sheet/group", async (req, res) => {
  try {
    const { company_id, owner_type, owner_id, id } = req.query;

    if (!company_id || !owner_type || !owner_id || !id) {
      return res.status(400).json({
        success: false,
        message: "Missing Params",
      });
    }

    // 1️⃣ Child Groups nikalo
    const [groups] = await pool.query(
      `
      SELECT id, name, parent
      FROM ledger_groups
      WHERE parent = ?
      AND (
        (company_id = ? AND owner_type = ? AND owner_id = ?)
        OR (company_id = ? AND company_id > 0)
        OR (company_id = 0 AND owner_type = 'employee' AND owner_id = 0)
      )
      `,
      [id, company_id, owner_type, owner_id, company_id]
    );

    // 2️⃣ Direct ledgers under parent group
    const [directLedgers] = await pool.query(
      `
      SELECT 
        l.id,
        l.name,
        l.group_id,
        l.opening_balance,
        l.balance_type,
        l.closing_balance,
        g.name AS group_name
      FROM ledgers l
      LEFT JOIN ledger_groups g ON l.group_id = g.id
      WHERE 
        l.group_id = ?
        AND (
          (l.company_id = ? AND ((l.owner_type = ? AND l.owner_id = ?) OR l.owner_id = 0))
          OR (l.company_id = ? AND l.company_id > 0)
        )
      `,
      [id, company_id, owner_type, owner_id, company_id]
    );

    // 3️⃣ Ledgers under child groups
    let ledgers = [...directLedgers];

    if (groups.length > 0) {
      const groupIds = groups.map((g) => g.id);

      const placeholders = groupIds.map(() => "?").join(",");

      const [rows] = await pool.query(
        `
        SELECT 
          l.id,
          l.name,
          l.group_id,
          l.opening_balance,
          l.balance_type,
          l.closing_balance,
          g.name AS group_name
        FROM ledgers l
        LEFT JOIN ledger_groups g ON l.group_id = g.id
        WHERE 
          l.group_id IN (${placeholders})
          AND (
            (l.company_id = ? AND ((l.owner_type = ? AND l.owner_id = ?) OR l.owner_id = 0))
            OR (l.company_id = ? AND l.company_id > 0)
          )
        `,
        [...groupIds, company_id, owner_type, owner_id, company_id]
      );

      ledgers = [...ledgers, ...rows];
    }

    return res.json({
      success: true,
      parentId: id,
      groups,
      ledgers,
    });
  } catch (error) {
    console.error("Balance Sheet Group API Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});

// GET /api/balance-sheet/yearwise - Consolidated year-wise Balance Sheet data
router.get("/api/balance-sheet/yearwise", async (req, res) => {
  const { company_id, owner_type, owner_id, start_year } = req.query;
  if (!company_id || !owner_type || !owner_id) {
    return res.status(400).json({ error: "Missing tenant parameters" });
  }

  try {
    // 1. Determine base start year (default 2024)
    let baseYear = parseInt(start_year, 10);
    if (!baseYear || isNaN(baseYear)) {
      // Try to get company's books_beginning_year or financial_year
      const [compRows] = await pool.query(
        "SELECT books_beginning_year, financial_year FROM companies WHERE id = ?",
        [company_id]
      );
      if (compRows.length > 0) {
        const bby = compRows[0].books_beginning_year;
        const fy = compRows[0].financial_year;
        const match = (bby || fy || "").match(/\d{4}/);
        if (match) {
          baseYear = parseInt(match[0], 10);
        }
      }
    }
    if (!baseYear || isNaN(baseYear)) baseYear = 2024;

    const years = [baseYear, baseYear + 1, baseYear + 2, baseYear + 3];

    // 2. Fetch all groups for tenant & system groups
    const [ledgerGroups] = await pool.query(
      `SELECT id, name, type, parent 
       FROM ledger_groups 
       WHERE (company_id = ? AND owner_type = ? AND owner_id = ?)
          OR (company_id = ? AND company_id > 0)
          OR (company_id = 0 AND owner_type = 'employee' AND owner_id = 0)`,
      [company_id, owner_type, owner_id, company_id]
    );

    // 3. Fetch all ledgers for tenant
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
      [company_id, owner_type, owner_id, company_id]
    );

    // Helper to find all subgroup IDs under a parent group ID
    const getSubGroupIds = (parentGroupId) => {
      let ids = [parentGroupId];
      const traverse = (pId) => {
        const children = ledgerGroups.filter((g) => Number(g.parent) === Number(pId));
        children.forEach((c) => {
          ids.push(Number(c.id));
          traverse(Number(c.id));
        });
      };
      traverse(parentGroupId);
      return ids;
    };

    const capitalGroupIds = getSubGroupIds(-4);
    const loanGroupIds = getSubGroupIds(-13);
    const currentLiabGroupIds = getSubGroupIds(-6);
    const fixedAssetGroupIds = getSubGroupIds(-9);
    const currentAssetGroupIds = getSubGroupIds(-5);

    // Filter ledgers per particular category
    const filterLedgers = (groupIds) =>
      ledgers.filter((l) => groupIds.includes(Number(l.group_id)));

    const categoryLedgers = {
      CapitalAccount: filterLedgers(capitalGroupIds),
      LoanLiability: filterLedgers(loanGroupIds),
      CurrentLiability: filterLedgers(currentLiabGroupIds),
      FixedAssets: filterLedgers(fixedAssetGroupIds),
      CurrentAssets: filterLedgers(currentAssetGroupIds),
    };

    // Calculate closing balance for each year
    // For each year Y, end date is Y-03-31 (or Y+1-03-31 depending on FY definition)
    // We treat year column label Y as ending March 31 of year Y (e.g. 2024 = 2024-03-31)
    const particularsResult = {
      CapitalAccount: { name: "Capital Account", isLiability: true },
      LoanLiability: { name: "Loan (Liability)", isLiability: true },
      CurrentLiability: { name: "Current Liability", isLiability: true },
      FixedAssets: { name: "Fixed Assets", isLiability: false },
      CurrentAssets: { name: "Current Assets", isLiability: false },
    };

    // Initialize totals for each year
    Object.keys(particularsResult).forEach((key) => {
      years.forEach((y) => {
        particularsResult[key][y] = 0;
      });
      particularsResult[key]["amount"] = 0;
    });

    for (const y of years) {
      const endDate = `${y}-03-31 23:59:59`;

      // Fetch cumulative transactions up to endDate
      const [txRows] = await pool.query(
        `SELECT ve.ledger_id,
                SUM(CASE WHEN ve.entry_type = 'debit' THEN ve.amount ELSE 0 END) AS total_debit,
                SUM(CASE WHEN ve.entry_type = 'credit' THEN ve.amount ELSE 0 END) AS total_credit
         FROM voucher_entries ve
         JOIN voucher_main vm ON ve.voucher_id = vm.id AND ve.voucher_type = vm.voucher_type
         WHERE vm.company_id = ? AND vm.date <= ?
         GROUP BY ve.ledger_id`,
        [company_id, endDate]
      );

      const txMap = {};
      txRows.forEach((r) => {
        txMap[r.ledger_id] = {
          debit: parseFloat(r.total_debit) || 0,
          credit: parseFloat(r.total_credit) || 0,
        };
      });

      // Calculate total for each particular group
      Object.keys(categoryLedgers).forEach((catKey) => {
        const ledgersList = categoryLedgers[catKey];
        let categoryTotal = 0;

        ledgersList.forEach((l) => {
          const ob = parseFloat(l.opening_balance) || 0;
          const openSigned = l.balance_type === "debit" ? ob : -ob;
          const tx = txMap[l.id] || { debit: 0, credit: 0 };
          const closingSigned = openSigned + tx.debit - tx.credit;
          categoryTotal += closingSigned;
        });

        // For Liabilities, convert Dr-signed balance to positive credit representation
        const isLiability = particularsResult[catKey].isLiability;
        const displayValue = isLiability ? -categoryTotal : categoryTotal;
        particularsResult[catKey][y] = displayValue;
      });
    }

    // Set "amount" as the latest year (baseYear + 3) balance or current year balance
    const activeYear = years[years.length - 1];
    Object.keys(particularsResult).forEach((key) => {
      particularsResult[key]["amount"] = particularsResult[key][activeYear] || 0;
    });

    res.json({
      success: true,
      years,
      particulars: particularsResult,
    });
  } catch (err) {
    console.error("Yearwise Balance Sheet Error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.patch("/api/profit", async (req, res) => {
  try {
    const {
      profit,
      loss,
      company_id,
      owner_type,
      owner_id,
      capitalAccountId,
      profitId
    } = req.body;

    /* -------------------------------
       1. Validation
    --------------------------------*/
    if (!company_id || !owner_type || !owner_id) {
      return res.status(400).json({
        success: false,
        error: "Missing tenant parameters",
      });
    }

    const nProfit = Number(profit) || 0;
    const nLoss = Number(loss) || 0;

    /* -------------------------------
       2. Resolve Ledger IDs
    --------------------------------*/
    let finalProfitId = profitId;
    let finalCapitalId = capitalAccountId;

    // Resolve IDs if missing
    if (!finalProfitId) {
      const [pRows] = await pool.query(
        "SELECT id FROM ledgers WHERE company_id = ? AND owner_type = ? AND owner_id = ? AND (group_id = -18 OR name LIKE '%Profit%') LIMIT 1",
        [company_id, owner_type, owner_id]
      );
      if (pRows.length > 0) finalProfitId = pRows[0].id;
    }
    if (!finalCapitalId) {
      const [cRows] = await pool.query(
        "SELECT id FROM ledgers WHERE company_id = ? AND owner_type = ? AND owner_id = ? AND (group_id = -4 OR name LIKE '%Capital%') LIMIT 1",
        [company_id, owner_type, owner_id]
      );
      if (cRows.length > 0) finalCapitalId = cRows[0].id;
    }

    /* -------------------------------
       3. Find Voucher
    --------------------------------*/
    // We need at least one valid ledger to find the voucher
    const lookupId = finalProfitId || finalCapitalId;
    if (!lookupId) {
      return res.status(404).json({ success: false, error: "Required ledgers not found" });
    }

    let [vRows] = await pool.query(
      "SELECT voucher_id FROM voucher_entries WHERE ledger_id = ? LIMIT 1",
      [lookupId]
    );

    // If no voucher contains these ledgers specifically, find ANY voucher for this company/tenant
    if (vRows.length === 0) {
      [vRows] = await pool.query(
        "SELECT id as voucher_id FROM voucher_main WHERE company_id = ? AND owner_type = ? AND owner_id = ? ORDER BY id DESC LIMIT 1",
        [company_id, owner_type, owner_id]
      );
    }

    if (vRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: "No vouchers found for this company. Please create at least one voucher (like an opening balance) first.",
      });
    }
    const voucherId = vRows[0].voucher_id;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // ---------------------------------------------------------
      // 4. Handle PROFIT Transfer (Only if profit > 0)
      // ---------------------------------------------------------
      if (finalProfitId && nProfit > 0) {
        const [existing] = await connection.query(
          "SELECT id, amount, narration FROM voucher_entries WHERE voucher_id = ? AND ledger_id = ? AND narration LIKE 'PROFIT_TR:%' LIMIT 1",
          [voucherId, finalProfitId]
        );

        let oldTransferred = 0;
        let entryId = existing.length > 0 ? existing[0].id : null;

        if (entryId) {
          const parts = existing[0].narration.split(':');
          oldTransferred = Number(parts[1]) || 0;
        }

        const delta = nProfit - oldTransferred;

        if (delta !== 0) {
          if (entryId) {
            // Update existing transfer with delta
            await connection.query(
              "UPDATE voucher_entries SET amount = amount + ?, narration = ? WHERE id = ?",
              [delta, `PROFIT_TR:${nProfit}`, entryId]
            );
          } else {
            // New Transfer for this ledger
            const [baseEntry] = await connection.query(
              "SELECT id FROM voucher_entries WHERE voucher_id = ? AND ledger_id = ? LIMIT 1",
              [voucherId, finalProfitId]
            );

            if (baseEntry.length > 0) {
              await connection.query(
                "UPDATE voucher_entries SET amount = amount + ?, narration = ? WHERE id = ?",
                [nProfit, `PROFIT_TR:${nProfit}`, baseEntry[0].id]
              );
            } else {
              await connection.query(
                "INSERT INTO voucher_entries (voucher_id, ledger_id, amount, entry_type, narration, voucher_type) VALUES (?, ?, ?, 'credit', ?, (SELECT voucher_type FROM voucher_main WHERE id = ?))",
                [voucherId, finalProfitId, nProfit, `PROFIT_TR:${nProfit}`, voucherId]
              );
            }
          }
        }
      }

      // ---------------------------------------------------------
      // 5. Handle LOSS Transfer (Only if loss > 0)
      // ---------------------------------------------------------
      if (finalCapitalId && nLoss > 0) {
        const [existing] = await connection.query(
          "SELECT id, amount, narration FROM voucher_entries WHERE voucher_id = ? AND ledger_id = ? AND narration LIKE 'LOSS_TR:%' LIMIT 1",
          [voucherId, finalCapitalId]
        );

        let oldTransferred = 0;
        let entryId = existing.length > 0 ? existing[0].id : null;

        if (entryId) {
          const parts = existing[0].narration.split(':');
          oldTransferred = Number(parts[1]) || 0;
        }

        const delta = nLoss - oldTransferred;

        if (delta !== 0) {
          if (entryId) {
            // Update existing transfer with delta
            await connection.query(
              "UPDATE voucher_entries SET amount = amount + ?, narration = ? WHERE id = ?",
              [delta, `LOSS_TR:${nLoss}`, entryId]
            );
          } else {
            // New Transfer for this ledger
            const [baseEntry] = await connection.query(
              "SELECT id FROM voucher_entries WHERE voucher_id = ? AND ledger_id = ? LIMIT 1",
              [voucherId, finalCapitalId]
            );

            if (baseEntry.length > 0) {
              await connection.query(
                "UPDATE voucher_entries SET amount = amount + ?, narration = ? WHERE id = ?",
                [nLoss, `LOSS_TR:${nLoss}`, baseEntry[0].id]
              );
            } else {
              await connection.query(
                "INSERT INTO voucher_entries (voucher_id, ledger_id, amount, entry_type, narration, voucher_type) VALUES (?, ?, ?, 'debit', ?, (SELECT voucher_type FROM voucher_main WHERE id = ?))",
                [voucherId, finalCapitalId, nLoss, `LOSS_TR:${nLoss}`, voucherId]
              );
            }
          }
        }
      }

      await connection.commit();
      return res.json({ success: true, message: "Transfer adjusted successfully" });

    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

  } catch (err) {
    console.error("Profit API Error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
