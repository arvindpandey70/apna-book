import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Printer, Download, Settings, Calendar } from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import { useCompany } from "../../context/CompanyContext";
import { useAuth } from "../../home/context/AuthContext";
import { useFinancialYear, getFinancialYearRange, getAvailableFinYears } from "../../hooks/useFinancialYear";

interface Ledger {
  id: number;
  name: string;
  groupId: number;
  openingBalance: number;
  balanceType: "debit" | "credit";
  groupName: string;
  groupType: string | null;
  companyId: number;
  companyName: string;
  closing_balance?: number;
}

interface LedgerGroup {
  id: number;
  name: string;
  type: string | null;
  parent: number | null;
  companyId: number;
}

type PeriodKey = "previous" | "current";

interface PeriodData {
  debitCreditData: Record<string, { debit: number; credit: number }>;
  sales: number;
  purchase: number;
}

const PERIODS: PeriodKey[] = ["previous", "current"];

const emptyPeriod: PeriodData = { debitCreditData: {}, sales: 0, purchase: 0 };

const formatINR = (value: number) => {
  if (value === undefined || value === null || isNaN(value)) return "₹0.00";
  return "₹" + Math.abs(value).toLocaleString("en-IN", { minimumFractionDigits: 2 });
};

const formatDiff = (value: number) => {
  if (Math.abs(value) < 0.005) return "₹0.00";
  return (value > 0 ? "+" : "−") + formatINR(value);
};

const previousFinYear = (finYear: string) => {
  const start = parseInt(finYear.match(/\d{4}/)?.[0] || String(new Date().getFullYear()), 10) - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
};

const FinancialChanges: React.FC = () => {
  const { theme } = useAppContext();
  const { user } = useAuth();
  const { activeCompanyId, companyInfo } = useCompany();
  const { selectedFinYear, setSelectedFinYear } = useFinancialYear();
  const navigate = useNavigate();

  const employeeId = localStorage.getItem("employee_id") || "";
  const userId = localStorage.getItem("user_id") || "";
  const userType = localStorage.getItem("userType") || "";
  const supplier = localStorage.getItem("supplier") || "employee";
  const ownerId = supplier === "employee" ? employeeId : userId;
  const companyId = Number(activeCompanyId ?? localStorage.getItem("company_id") ?? 0);

  const prevFinYear = previousFinYear(selectedFinYear);
  const yearLabels: Record<PeriodKey, string> = {
    previous: `Previous FY ${prevFinYear}`,
    current: `Current FY ${selectedFinYear}`,
  };

  const [companyName, setCompanyName] = useState("");
  const [ledgers, setLedgers] = useState<Ledger[]>([]);
  const [ledgerGroups, setLedgerGroups] = useState<LedgerGroup[]>([]);
  const [periodData, setPeriodData] = useState<Record<PeriodKey, PeriodData>>({
    previous: emptyPeriod,
    current: emptyPeriod,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDetailedView, setIsDetailedView] = useState(false);

  const [showItemWise, setShowItemWise] = useState(false);
  const [stockItems, setStockItems] = useState<any[]>([]);
  const [purchaseHistory, setPurchaseHistory] = useState<any[]>([]);
  const [salesHistory, setSalesHistory] = useState<any[]>([]);

  useEffect(() => {
    const fetchPeriod = async (finYear: string) => {
      const { startDate, endDate } = getFinancialYearRange(finYear);
      const startStr = startDate.toISOString().split("T")[0];
      const endStr = endDate.toISOString().split("T")[0];
      const url = `${import.meta.env.VITE_API_URL}/api/consolidated-balance-sheet?employee_id=${employeeId}&ca_id=${userId}&ca_employee_id=${userId}&user_type=${userType}&startDate=${startStr}&endDate=${endStr}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to load financial changes data");
      return res.json();
    };

    const fetchData = async () => {
      if (!employeeId && !userId) return;
      if (!companyId) {
        setError("No company selected.");
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const [prevData, currData] = await Promise.all([
          fetchPeriod(prevFinYear),
          fetchPeriod(selectedFinYear),
        ]);

        const company = (currData.companies || []).find((c: { id: number }) => Number(c.id) === companyId);
        if (!company) throw new Error("Selected company not found in your assigned companies.");
        setCompanyName(company.name);

        setLedgers((currData.ledgers || []).filter((l: Ledger) => Number(l.companyId) === companyId));
        setLedgerGroups(currData.ledgerGroups || []);

        const toPeriod = (data: any): PeriodData => ({
          debitCreditData: data.debitCreditData || {},
          sales: Number(data.salesData?.[companyId]) || 0,
          purchase: Number(data.purchaseData?.[companyId]) || 0,
        });
        setPeriodData({ previous: toPeriod(prevData), current: toPeriod(currData) });

        const storedItemWise = localStorage.getItem("PL_SHOW_ITEM_WISE");
        if (storedItemWise !== null) {
          setShowItemWise(storedItemWise === "true");
        }

        const base = import.meta.env.VITE_API_URL;
        const query = `company_id=${companyId}&owner_type=${supplier}&owner_id=${ownerId}`;
        try {
          const stockRes = await fetch(`${base}/api/stock-items?${query}`);
          setStockItems((await stockRes.json()).data || []);
        } catch (err) { console.error("Stock fetch error", err); }
        try {
          const purRes = await fetch(`${base}/api/purchase-vouchers/purchase-history?${query}`);
          setPurchaseHistory((await purRes.json()).data || []);
        } catch (err) { console.error("Purchase fetch error", err); }
        try {
          const saleRes = await fetch(`${base}/api/sales-vouchers/sale-history?${query}`);
          setSalesHistory((await saleRes.json()).data || []);
        } catch (err) { console.error("Sales fetch error", err); }
      } catch (err: any) {
        setError(err.message || "Unknown error occurred");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId, userId, companyId, selectedFinYear]);

  const findSubGroups = (id: number): number[] => {
    let results = [id];
    ledgerGroups.filter((g) => Number(g.parent) === Number(id)).forEach((child) => {
      results = [...results, ...findSubGroups(Number(child.id))];
    });
    return results;
  };

  const calculateClosingBalance = (ledger: Ledger, p: PeriodKey): number => {
    const opening = Number(ledger.openingBalance) || 0;
    const key = `${ledger.companyId}_${ledger.id}`;
    const debit = periodData[p].debitCreditData[key]?.debit || 0;
    const credit = periodData[p].debitCreditData[key]?.credit || 0;

    if (ledger.groupName?.toLowerCase() === "stock-in-hand") {
      return Number(ledger.closing_balance) || 0;
    }

    return ledger.balanceType === "debit" ? (opening + debit - credit) : (opening + credit - debit);
  };

  const calculateGroupTotal = (groupId: number, p: PeriodKey): number => {
    const allGroupIds = findSubGroups(groupId);
    return ledgers
      .filter((l) => allGroupIds.includes(Number(l.groupId)))
      .reduce((sum, ledger) => sum + Math.abs(calculateClosingBalance(ledger, p)), 0);
  };

  const getStockLedgers = () =>
    ledgers.filter((l) => {
      const gname = (l.groupName || "").toLowerCase();
      const gtype = (l.groupType || "").toLowerCase();
      return gname.includes("stock") || gtype.includes("stock");
    });

  const getItemOpening = (item: any) => {
    let qty = 0;
    let value = 0;
    const batches = typeof item.batches === "string" ? JSON.parse(item.batches) : (item.batches || []);
    if (batches.length > 0) {
      batches.forEach((b: any) => {
        qty += Number(b.batchQuantity || 0);
        value += Number(b.batchQuantity || 0) * Number(b.openingRate || 0);
      });
    } else if (Number(item.openingBalance || 0) > 0) {
      qty = Number(item.openingBalance);
      value = qty * Number(item.openingRate || item.rate || 0);
    }
    return { qty, value };
  };

  const getItemStockValue = (itemName: string, isOpening: boolean) => {
    const item = stockItems.find((i) => i.name === itemName);
    if (!item) return 0;
    const opening = getItemOpening(item);
    if (isOpening) return opening.value;
    const purchases = purchaseHistory.filter((ph) => ph.itemName === itemName);
    const inwardQty = purchases.reduce((s, ph) => s + (Number(ph.purchaseQuantity) || 0), 0);
    const inwardVal = purchases.reduce((s, ph) => s + Number(ph.purchaseQuantity) * Number(ph.rate || ph.purchaseRate || 0), 0);
    const outwardQty = salesHistory
      .filter((sh) => sh.itemName === itemName)
      .reduce((s, sh) => s + Math.abs(Number(sh.qtyChange || sh.quantity || 0)), 0);
    const totalInQty = opening.qty + inwardQty;
    const totalInVal = opening.value + inwardVal;
    const avgRate = totalInQty > 0 ? totalInVal / totalInQty : 0;
    return Math.max(0, (totalInQty - outwardQty) * avgRate);
  };

  const getInventoryTotals = () => {
    const names = new Set<string>(stockItems.map((i) => i.name));
    purchaseHistory.forEach((ph) => names.add(ph.itemName));
    let totalOpeningValue = 0;
    let totalClosingValue = 0;
    names.forEach((name) => {
      const item = stockItems.find((i) => i.name === name);
      const opening = item ? getItemOpening(item) : { qty: 0, value: 0 };
      const purchases = purchaseHistory.filter((ph) => ph.itemName === name);
      const inwardQty = purchases.reduce((s, ph) => s + Number(ph.purchaseQuantity || 0), 0);
      const inwardVal = purchases.reduce((s, ph) => s + Number(ph.purchaseQuantity || 0) * Number(ph.rate || ph.purchaseRate || 0), 0);
      const outwardQty = salesHistory
        .filter((sh) => sh.itemName === name)
        .reduce((s, sh) => s + Math.abs(Number(sh.qtyChange || sh.quantity || 0)), 0);
      const totalInQty = opening.qty + inwardQty;
      const totalInValue = opening.value + inwardVal;
      const avgRate = totalInQty > 0 ? totalInValue / totalInQty : 0;
      let closingValue = (totalInQty - outwardQty) * avgRate;
      if (Math.abs(closingValue) < 0.01) closingValue = 0;
      totalOpeningValue += opening.value;
      totalClosingValue += Math.max(0, closingValue);
    });
    return { totalOpeningValue, totalClosingValue };
  };

  const getSales = (p: PeriodKey) => periodData[p].sales;
  const getPurchase = (p: PeriodKey) => periodData[p].purchase;
  const getDirectExpense = (p: PeriodKey) => calculateGroupTotal(-7, p);
  const getDirectIncome = (p: PeriodKey) => calculateGroupTotal(-8, p);
  const getIndirectExpense = (p: PeriodKey) => calculateGroupTotal(-10, p);
  const getIndirectIncome = (p: PeriodKey) => calculateGroupTotal(-11, p);

  const getOpeningStock = (_p: PeriodKey) => {
    if (showItemWise) return getInventoryTotals().totalOpeningValue;
    return getStockLedgers().reduce((sum, l) => sum + (Number(l.openingBalance) || 0), 0);
  };

  const getClosingStock = (p: PeriodKey) => {
    if (getSales(p) === 0 && getPurchase(p) === 0) return 0;
    if (showItemWise) return getInventoryTotals().totalClosingValue;
    return getStockLedgers().reduce((sum, l) => sum + Math.abs(calculateClosingBalance(l, p)), 0);
  };

  const getGrossProfit = (p: PeriodKey) =>
    (getSales(p) + getDirectIncome(p) + getClosingStock(p)) -
    (getPurchase(p) + getOpeningStock(p) + getDirectExpense(p));

  const getProfitLoss = (p: PeriodKey) => (getGrossProfit(p) + getIndirectIncome(p)) - getIndirectExpense(p);

  const liabilityGroups = [
    { id: -4, name: "Capital Account" },
    { id: -13, name: "Loans (Liability)" },
    { id: -6, name: "Current Liabilities" },
    { id: -19, name: "TDS Payable" },
  ];

  const assetGroups = [
    { id: -9, name: "Fixed Assets" },
    { id: -5, name: "Current Assets" },
  ];

  const getTotalLiabilities = (p: PeriodKey) =>
    liabilityGroups.reduce((sum, g) => sum + calculateGroupTotal(g.id, p), 0) + getProfitLoss(p);
  const getTotalAssets = (p: PeriodKey) =>
    assetGroups.reduce((sum, g) => sum + calculateGroupTotal(g.id, p), 0);
  const getCreditSide = (p: PeriodKey) => getSales(p) + getDirectIncome(p) + getClosingStock(p);
  const getDebitSide = (p: PeriodKey) => getPurchase(p) + getOpeningStock(p) + getDirectExpense(p);

  const isDark = theme === "dark";
  const tableClass = `w-full text-sm border-collapse`;
  const thClass = `px-3 py-2 text-left font-semibold border border-gray-300 ${isDark ? "bg-gray-700 border-gray-600" : "bg-gray-100"}`;
  const thRightClass = `px-3 py-2 text-right font-semibold border border-gray-300 ${isDark ? "bg-gray-700 border-gray-600" : "bg-gray-100"}`;
  const tdClass = `px-3 py-2 border border-gray-300 ${isDark ? "border-gray-600" : ""}`;
  const tdRightClass = `px-3 py-2 text-right font-mono border border-gray-300 ${isDark ? "border-gray-600" : ""}`;
  const totalRowClass = `font-bold ${isDark ? "bg-gray-700" : "bg-gray-200"}`;

  const diffCell = (getValue: (p: PeriodKey) => number, extraClass = "font-bold text-indigo-600") => (
    <td className={`${tdRightClass} ${extraClass}`}>
      {formatDiff(getValue("current") - getValue("previous"))}
    </td>
  );

  const renderRowWithLedgers = (
    label: string,
    groupId: number | string,
    getValue: (p: PeriodKey) => number
  ) => {
    const isGroup = typeof groupId === "number";
    const isOpeningStock = label === "Opening Stock";
    const isClosingStock = label === "Closing Stock";

    return (
      <React.Fragment key={label}>
        <tr className={isDark ? "hover:bg-gray-700" : "hover:bg-gray-50"}>
          <td className={tdClass}>{label}</td>
          {PERIODS.map((p) => (
            <td key={p} className={tdRightClass}>{formatINR(getValue(p))}</td>
          ))}
          {diffCell(getValue)}
        </tr>

        {isDetailedView && (
          <>
            {isGroup &&
              Array.from(
                new Set(
                  ledgers
                    .filter((l) => findSubGroups(groupId as number).includes(Number(l.groupId)))
                    .map((l) => l.name)
                )
              ).map((ledgerName) => {
                const ledger = ledgers.find((l) => l.name === ledgerName);
                const ledgerValue = (p: PeriodKey) =>
                  ledger
                    ? Math.abs(isOpeningStock ? Number(ledger.openingBalance) || 0 : calculateClosingBalance(ledger, p))
                    : 0;
                return (
                  <tr key={ledgerName} className={`text-xs ${isDark ? "bg-gray-750" : "bg-gray-50"}`}>
                    <td className={`${tdClass} pl-6 italic text-gray-500`}>↳ {ledgerName}</td>
                    {PERIODS.map((p) => (
                      <td key={p} className={`${tdRightClass} text-gray-400`}>
                        {ledgerValue(p) !== 0 ? formatINR(ledgerValue(p)) : "—"}
                      </td>
                    ))}
                    {diffCell(ledgerValue, "text-indigo-400 font-medium")}
                  </tr>
                );
              })}

            {(isClosingStock || isOpeningStock) &&
              stockItems.length > 0 &&
              Array.from(new Set(stockItems.map((item) => item.name as string))).map((itemName) => {
                const itemValue = () => getItemStockValue(itemName, isOpeningStock);
                return (
                  <tr
                    key={itemName + (isClosingStock ? "_cl" : "_op")}
                    className={`text-xs ${isDark ? "bg-gray-750" : "bg-gray-50"}`}
                  >
                    <td className={`${tdClass} pl-6 italic text-gray-500`}>↳ {itemName} (Item)</td>
                    {PERIODS.map((p) => (
                      <td key={p} className={`${tdRightClass} text-gray-400`}>
                        {itemValue() > 0 ? formatINR(itemValue()) : "—"}
                      </td>
                    ))}
                    {diffCell(itemValue, "text-indigo-400 font-medium")}
                  </tr>
                );
              })}
          </>
        )}
      </React.Fragment>
    );
  };

  const handleDownload = () => {
    const row = (label: string, getValue: (p: PeriodKey) => number) =>
      `"${label}",${getValue("previous").toFixed(2)},${getValue("current").toFixed(2)},${(getValue("current") - getValue("previous")).toFixed(2)}`;
    const lines = [
      `Particulars,${yearLabels.previous},${yearLabels.current},Difference`,
      "Trading Account,,,",
      row("Sales", getSales),
      row("Direct Income", getDirectIncome),
      row("Closing Stock", getClosingStock),
      row("Total of Credit side", getCreditSide),
      row("Purchase", getPurchase),
      row("Opening Stock", getOpeningStock),
      row("Direct Expense", getDirectExpense),
      row("Total of Debit side", getDebitSide),
      row("Gross Profit", getGrossProfit),
      "Profit & Loss Account,,,",
      row("Indirect Income", getIndirectIncome),
      row("Indirect Expense", getIndirectExpense),
      row("Gross Profit (b/f)", getGrossProfit),
      row("Net Profit", getProfitLoss),
      "Liabilities,,,",
      ...liabilityGroups.map((g) => row(g.name, (p) => calculateGroupTotal(g.id, p))),
      row("Profit & Loss A/c", getProfitLoss),
      row("Total Liabilities", getTotalLiabilities),
      "Assets,,,",
      ...assetGroups.map((g) => row(g.name, (p) => calculateGroupTotal(g.id, p))),
      row("Total Assets", getTotalAssets),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Financial_Changes_${prevFinYear}_vs_${selectedFinYear}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="pt-[56px] px-4 text-center py-10">Loading financial changes...</div>;
  if (!employeeId && !userId) return <div className="pt-[56px] px-4 text-center py-10">No employee ID found.</div>;
  if (error) return <div className="pt-[56px] px-4 text-center py-10 text-red-600">{error}</div>;

  const displayCompanyName = companyName || (companyInfo as { companyName?: string } | null)?.companyName || "";
  const balanceDifference = (p: PeriodKey) => getTotalAssets(p) - getTotalLiabilities(p);

  return (
    <div className={`pt-[56px] px-4 pb-8 min-h-screen ${isDark ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"}`}>
      {/* Header */}
      <div className="flex items-center mb-6 flex-wrap gap-2">
        <button
          title="Back to Reports"
          type="button"
          onClick={() => navigate("/app/reports")}
          className={`p-2 rounded-full ${isDark ? "hover:bg-gray-700" : "hover:bg-gray-200"}`}
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1 flex items-center gap-3">
          <div>
            <h1 className="text-xl font-bold">Financial Changes</h1>
            <p className="text-xs text-gray-500">
              {displayCompanyName} — {prevFinYear} vs {selectedFinYear}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <div className="flex items-center gap-2 mr-2">
            <Calendar size={16} className="text-indigo-500" />
            <select
              title="Select current financial year"
              value={selectedFinYear}
              onChange={(e) => setSelectedFinYear(e.target.value)}
              className={`text-xs p-2 rounded border focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all ${isDark ? "bg-gray-800 border-gray-700 text-gray-200" : "bg-white border-gray-300 text-gray-700"
                }`}
            >
              {getAvailableFinYears().map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <button
            title="Toggle Item-wise Mode"
            onClick={() => {
              const newVal = !showItemWise;
              setShowItemWise(newVal);
              localStorage.setItem("PL_SHOW_ITEM_WISE", String(newVal));
            }}
            className={`flex items-center gap-2 px-3 py-2 rounded-md transition-all text-xs font-medium border ${showItemWise
              ? "bg-indigo-600 text-white border-indigo-500 shadow-sm"
              : isDark ? "bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700" : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
              }`}
          >
            <div className={`w-3 h-3 rounded-full ${showItemWise ? "bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" : "bg-gray-400"}`}></div>
            Item-wise
          </button>
          <button
            title="Toggle Detailed View"
            onClick={() => setIsDetailedView(!isDetailedView)}
            className={`p-2 rounded-md transition-all ${isDetailedView ? "bg-blue-600 text-white" : isDark ? "hover:bg-gray-700" : "hover:bg-gray-200"}`}
          >
            <Settings size={18} />
          </button>
          <button title="Print" className={`p-2 rounded-md ${isDark ? "hover:bg-gray-700" : "hover:bg-gray-200"}`} onClick={() => window.print()}><Printer size={18} /></button>
          <button title="Download" className={`p-2 rounded-md ${isDark ? "hover:bg-gray-700" : "hover:bg-gray-200"}`} onClick={handleDownload}><Download size={18} /></button>
        </div>
      </div>

      {isDetailedView && (
        <div className={`mb-4 p-3 rounded border text-sm ${isDark ? "bg-gray-800 border-gray-700" : "bg-blue-50 border-blue-200"}`}>
          <strong>Detailed Mode:</strong> Showing ledger-wise breakdown for each group
        </div>
      )}

      <div className="hidden print:block mb-8 border-b-2 border-gray-800 pb-4">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 uppercase">Financial Changes</h1>
            <p className="text-sm text-indigo-600 font-bold mt-1">{displayCompanyName} — FY: {prevFinYear} vs {selectedFinYear}</p>
            <p className="text-xs text-gray-500 mt-1">Generated on: {new Date().toLocaleDateString("en-IN")} at {new Date().toLocaleTimeString("en-IN")}</p>
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold text-indigo-700">{user?.firstName} {user?.lastName}</h2>
            <p className="text-sm text-gray-700">{user?.address}</p>
            <p className="text-sm text-gray-700">Phone: {user?.phoneNumber} | Email: {user?.email}</p>
            {user?.pan && <p className="text-sm font-semibold text-gray-800">PAN: {user.pan}</p>}
          </div>
        </div>
      </div>

      <div className={`rounded border overflow-hidden shadow-sm ${isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-300"}`}>
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead>
              <tr className={isDark ? "bg-gray-700" : "bg-gray-100"}>
                <th className={thClass} style={{ minWidth: "250px" }}>Particulars</th>
                {PERIODS.map((p) => (
                  <th key={p} className={thRightClass}>{yearLabels[p]}</th>
                ))}
                <th className={`${thRightClass} text-indigo-600`}>Difference</th>
              </tr>
            </thead>
            <tbody>
              {/* TRADING ACCOUNT SECTION */}
              <tr className={`${isDark ? "bg-gray-700/50" : "bg-gray-100/50"} font-bold`}>
                <td colSpan={PERIODS.length + 2} className={tdClass}>Trading Account</td>
              </tr>

              {renderRowWithLedgers("Sales", -16, getSales)}
              {renderRowWithLedgers("Direct Income", -8, getDirectIncome)}
              {renderRowWithLedgers("Closing Stock", "closing_stock", getClosingStock)}

              <tr className={`text-xs ${isDark ? "bg-gray-750" : "bg-blue-50/50"} font-semibold`}>
                <td className={tdClass}>Total of Credit side</td>
                {PERIODS.map((p) => (
                  <td key={p} className={tdRightClass}>{formatINR(getCreditSide(p))}</td>
                ))}
                {diffCell(getCreditSide)}
              </tr>

              {renderRowWithLedgers("Purchase", -15, getPurchase)}
              {renderRowWithLedgers("Opening Stock", "opening_stock", getOpeningStock)}
              {renderRowWithLedgers("Direct Expense", -7, getDirectExpense)}

              <tr className={`text-xs ${isDark ? "bg-gray-750" : "bg-red-50/50"} font-semibold`}>
                <td className={tdClass}>Total of Debit side</td>
                {PERIODS.map((p) => (
                  <td key={p} className={tdRightClass}>{formatINR(getDebitSide(p))}</td>
                ))}
                {diffCell(getDebitSide)}
              </tr>
              <tr className={`${totalRowClass} border-t-2`}>
                <td className={tdClass}>Gross Profit</td>
                {PERIODS.map((p) => {
                  const gp = getGrossProfit(p);
                  return <td key={p} className={`${tdRightClass} ${gp >= 0 ? "text-green-600" : "text-red-600"}`}>{formatINR(gp)}</td>;
                })}
                {diffCell(getGrossProfit)}
              </tr>

              {/* P&L ACCOUNT SECTION */}
              <tr className={`${isDark ? "bg-gray-700/50" : "bg-gray-100/50"} font-bold`}>
                <td colSpan={PERIODS.length + 2} className={tdClass}>Profit & Loss Account</td>
              </tr>

              {renderRowWithLedgers("Indirect Income", -11, getIndirectIncome)}
              {renderRowWithLedgers("Indirect Expense", -10, getIndirectExpense)}
              {renderRowWithLedgers("Gross Profit (b/f)", "gp_bf", getGrossProfit)}

              <tr className={`${totalRowClass} border-t-2`}>
                <td className={tdClass}>Net Profit</td>
                {PERIODS.map((p) => {
                  const np = getProfitLoss(p);
                  return <td key={p} className={`${tdRightClass} ${np >= 0 ? "text-green-600" : "text-red-600"}`}>{formatINR(np)}</td>;
                })}
                {diffCell(getProfitLoss)}
              </tr>

              {/* LIABILITIES SECTION */}
              <tr className={`${isDark ? "bg-gray-700/50" : "bg-gray-100/50"} font-bold`}>
                <td colSpan={PERIODS.length + 2} className={tdClass}>Liabilities</td>
              </tr>
              {liabilityGroups.map((group) => renderRowWithLedgers(group.name, group.id, (p) => calculateGroupTotal(group.id, p)))}

              {renderRowWithLedgers("Profit & Loss A/c", "pl_ac", getProfitLoss)}

              <tr className={`${totalRowClass} border-t-2`}>
                <td className={tdClass}>Total Liabilities</td>
                {PERIODS.map((p) => (
                  <td key={p} className={tdRightClass}>{formatINR(getTotalLiabilities(p))}</td>
                ))}
                {diffCell(getTotalLiabilities)}
              </tr>

              {/* ASSETS SECTION */}
              <tr className={`${isDark ? "bg-gray-700/50" : "bg-gray-100/50"} font-bold`}>
                <td colSpan={PERIODS.length + 2} className={tdClass}>Assets</td>
              </tr>
              {assetGroups.map((group) => renderRowWithLedgers(group.name, group.id, (p) => calculateGroupTotal(group.id, p)))}

              <tr className={`${totalRowClass} border-t-2`}>
                <td className={tdClass}>Total Assets</td>
                {PERIODS.map((p) => (
                  <td key={p} className={tdRightClass}>{formatINR(getTotalAssets(p))}</td>
                ))}
                {diffCell(getTotalAssets)}
              </tr>

              {PERIODS.some((p) => balanceDifference(p) !== 0) && (
                <tr className="bg-red-50 text-red-600 text-xs italic">
                  <td className={tdClass}>Difference</td>
                  {PERIODS.map((p) => (
                    <td key={p} className={tdRightClass}>{formatINR(balanceDifference(p))}</td>
                  ))}
                  {diffCell(balanceDifference, "")}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FinancialChanges;
