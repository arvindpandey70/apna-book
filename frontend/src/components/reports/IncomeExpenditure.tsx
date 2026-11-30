import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import { useCompany } from "../../context/CompanyContext";
import * as XLSX from "xlsx-js-style";
import {
  ArrowLeft,
  Download,
  FileText,
  Printer,
  RefreshCw,
  Search,
  Calendar,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import {
  buildAllGroups,
  getGroupParent,
  isDescendant,
  type PlGroup,
} from "../../utils/plGroupHelpers";

type SectionName =
  | "Direct Expenses"
  | "Indirect Expenses"
  | "Direct Income"
  | "Indirect Income";

interface IeLine {
  key: string;
  ledgerId?: number;
  name: string;
  groupName: string;
  section: SectionName;
  amount: number;
  link?: string;
}

const EXP_SECTIONS: SectionName[] = ["Direct Expenses", "Indirect Expenses"];
const INC_SECTIONS: SectionName[] = ["Direct Income", "Indirect Income"];

const norm = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const GROUP_BUCKETS: {
  id: number;
  names: string[];
  side: "expenditure" | "income";
  section: SectionName;
}[] = [
  { id: -7, names: ["directexpenses", "directexpense"], side: "expenditure", section: "Direct Expenses" },
  { id: -10, names: ["indirectexpenses", "indirectexpense"], side: "expenditure", section: "Indirect Expenses" },
  { id: -8, names: ["directincome", "directincomes"], side: "income", section: "Direct Income" },
  { id: -11, names: ["indirectincome", "indirectincomes"], side: "income", section: "Indirect Income" },
];

/** Ledger sits in Direct/Indirect Expenses or Income, including subgroups and company copies. */
const classifyLedger = (ledger: any, allGroups: PlGroup[]) => {
  const hints = [
    ledger.group_type,
    ledger.parent_group_type,
    ledger.group_name,
    ledger.parent_group_name,
    ledger.groupName,
    ledger.parent_group_name,
  ].map((value) => norm(String(value || "")));

  for (const bucket of GROUP_BUCKETS) {
    if (hints.some((hint) => bucket.names.includes(hint))) return bucket;
    if (isDescendant(allGroups, ledger.group_id, bucket.id)) return bucket;
  }

  const visited = new Set<string>();
  let current: number | string | null = ledger.group_id;
  while (current !== null && current !== undefined && current !== "" && !visited.has(String(current))) {
    visited.add(String(current));
    const group = allGroups.find((g) => String(g.id) === String(current));
    if (!group) break;
    const name = norm(group.name || "");
    const type = norm(String(group.type || ""));
    const match = GROUP_BUCKETS.find(
      (bucket) =>
        Number(group.id) === bucket.id || bucket.names.includes(name) || bucket.names.includes(type)
    );
    if (match) return match;
    current = getGroupParent(group);
  }

  return null;
};

const fmtMoney = (val: number) => {
  const num = Number(val) || 0;
  const formatted = Math.abs(num).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-₹${formatted}` : `₹${formatted}`;
};

const netExpense = (bal?: { debit: number; credit: number }) =>
  (Number(bal?.debit) || 0) - (Number(bal?.credit) || 0);

const netIncome = (bal?: { debit: number; credit: number }) =>
  (Number(bal?.credit) || 0) - (Number(bal?.debit) || 0);

const IncomeExpenditure: React.FC = () => {
  const { theme, ledgerGroups } = useAppContext();
  const { companyInfo, activeCompanyId } = useCompany();
  const navigate = useNavigate();
  const isDark = theme === "dark";

  const [searchTerm, setSearchTerm] = useState("");
  const [periodMode, setPeriodMode] = useState<"all" | "fy" | "custom">("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expenditure, setExpenditure] = useState<IeLine[]>([]);
  const [income, setIncome] = useState<IeLine[]>([]);

  const companyId =
    activeCompanyId || companyInfo?.id || localStorage.getItem("company_id") || "";
  const rawOwnerType = localStorage.getItem("supplier") || "";
  const employeeId = localStorage.getItem("employee_id");
  const userId = localStorage.getItem("user_id") || "";
  const ownerType =
    rawOwnerType === "ca" ||
    rawOwnerType === "ca_employee" ||
    rawOwnerType === "new_ca" ||
    rawOwnerType === "employee" ||
    employeeId
      ? "employee"
      : rawOwnerType || "employee";
  const ownerId =
    rawOwnerType === "ca" ||
    rawOwnerType === "ca_employee" ||
    rawOwnerType === "new_ca" ||
    rawOwnerType === "employee" ||
    employeeId
      ? employeeId || userId
      : userId;

  const companyName =
    companyInfo?.name ||
    (companyInfo as { companyName?: string })?.companyName ||
    "Income & Expenditure";

  const fyStartYear = useMemo(() => {
    const fy = localStorage.getItem("selectedFinYear") || "";
    const m = fy.match(/(\d{4})/);
    if (m) return parseInt(m[1], 10);
    const now = new Date();
    return now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  }, []);

  const handlePeriodPreset = (mode: "all" | "fy" | "custom") => {
    setPeriodMode(mode);
    if (mode === "all") {
      setFromDate("");
      setToDate("");
    } else if (mode === "fy") {
      setFromDate(`${fyStartYear}-04-01`);
      setToDate(`${fyStartYear + 1}-03-31`);
    }
  };

  const fetchReport = useCallback(async () => {
    if (!companyId) {
      setError("Please select a company first.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const apiBase = import.meta.env.VITE_API_URL || "";
      const tenant = `company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`;
      const summaryRes = await fetch(`${apiBase}/api/group-summary?${tenant}`);
      if (!summaryRes.ok) {
        throw new Error(`Failed to load ledgers (${summaryRes.status})`);
      }
      const summaryJson = await summaryRes.json();
      const ledgers: any[] = summaryJson.ledgers || [];
      const allGroups = buildAllGroups(summaryJson.ledgerGroups || [], ledgerGroups || []);

      const expLines: IeLine[] = [];
      const incLines: IeLine[] = [];
      const nominalIds: number[] = [];

      ledgers.forEach((ledger) => {
        const bucket = classifyLedger(ledger, allGroups);
        if (!bucket) return;
        nominalIds.push(Number(ledger.id));
        const line: IeLine = {
          key: `l-${ledger.id}`,
          ledgerId: Number(ledger.id),
          name: ledger.name || "Ledger",
          groupName: (() => {
            const own = String(ledger.group_name || ledger.groupName || "").trim();
            if (!own || norm(own) === norm(bucket.section)) return bucket.section;
            return `${bucket.section} · ${own}`;
          })(),
          section: bucket.section,
          amount: 0,
          link: `/app/reports/ledger/${ledger.id}`,
        };
        if (bucket.side === "expenditure") expLines.push(line);
        else incLines.push(line);
      });

      const balances: Record<number, { debit: number; credit: number }> = {};
      if (nominalIds.length) {
        const params = new URLSearchParams({
          company_id: String(companyId),
          owner_type: ownerType,
          owner_id: String(ownerId),
          ledgerIds: nominalIds.join(","),
        });
        if (fromDate) params.set("fromDate", fromDate);
        if (toDate) params.set("toDate", toDate);
        const balRes = await fetch(`${apiBase}/api/group?${params.toString()}`);
        if (!balRes.ok) {
          throw new Error(`Failed to load balances (${balRes.status})`);
        }
        const balJson = await balRes.json();
        if (balJson?.success && balJson.data) {
          Object.assign(balances, balJson.data);
        }
      }

      expLines.forEach((line) => {
        if (line.ledgerId != null) line.amount = netExpense(balances[line.ledgerId]);
      });
      incLines.forEach((line) => {
        if (line.ledgerId != null) line.amount = netIncome(balances[line.ledgerId]);
      });

      const bySectionThenName = (sections: SectionName[]) => (a: IeLine, b: IeLine) => {
        const sectionDiff = sections.indexOf(a.section) - sections.indexOf(b.section);
        if (sectionDiff !== 0) return sectionDiff;
        return a.name.localeCompare(b.name);
      };
      expLines.sort(bySectionThenName(EXP_SECTIONS));
      incLines.sort(bySectionThenName(INC_SECTIONS));

      setExpenditure(expLines);
      setIncome(incLines);
    } catch (err) {
      console.error("Income & Expenditure load error:", err);
      setError(err instanceof Error ? err.message : "Failed to load Income & Expenditure");
      setExpenditure([]);
      setIncome([]);
    } finally {
      setLoading(false);
    }
  }, [companyId, ownerType, ownerId, ledgerGroups, fromDate, toDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const matches = useCallback(
    (line: IeLine) => {
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;
      return (
        line.name.toLowerCase().includes(q) ||
        line.groupName.toLowerCase().includes(q) ||
        line.section.toLowerCase().includes(q)
      );
    },
    [searchTerm]
  );

  const filteredExp = useMemo(() => expenditure.filter(matches), [expenditure, matches]);
  const filteredInc = useMemo(() => income.filter(matches), [income, matches]);

  const expTotal = useMemo(
    () => filteredExp.reduce((sum, line) => sum + line.amount, 0),
    [filteredExp]
  );
  const incTotal = useMemo(
    () => filteredInc.reduce((sum, line) => sum + line.amount, 0),
    [filteredInc]
  );
  const surplus = incTotal - expTotal;

  const periodLabel =
    fromDate || toDate
      ? `${fromDate || "Start"} to ${toDate || "Latest"}`
      : "All ledgers under Direct and Indirect groups";

  const handleExportExcel = () => {
    const expRows = filteredExp.map((line) => ({
      Section: line.section,
      Particulars: line.name,
      Group: line.groupName,
      "Amount (₹)": Number(line.amount.toFixed(2)),
    }));
    expRows.push({
      Section: "Total",
      Particulars: "Total Expenditure",
      Group: "",
      "Amount (₹)": Number(expTotal.toFixed(2)),
    });

    const incRows = filteredInc.map((line) => ({
      Section: line.section,
      Particulars: line.name,
      Group: line.groupName,
      "Amount (₹)": Number(line.amount.toFixed(2)),
    }));
    incRows.push({
      Section: "Total",
      Particulars: "Total Income",
      Group: "",
      "Amount (₹)": Number(incTotal.toFixed(2)),
    });

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expRows), "Expenditure");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(incRows), "Income");
    XLSX.writeFile(
      wb,
      `Income_Expenditure_${fromDate || "all"}_to_${toDate || "latest"}.xlsx`
    );
  };

  const renderSide = (
    title: string,
    tone: "expense" | "income",
    lines: IeLine[],
    grandLabel: string,
    grandAmount: number
  ) => {
    const headerClass =
      tone === "expense"
        ? "bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200"
        : "bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-900 text-green-900 dark:text-green-200";
    const badgeClass =
      tone === "expense"
        ? "bg-red-100 dark:bg-red-900/60 text-red-700 dark:text-red-300"
        : "bg-green-100 dark:bg-green-900/60 text-green-700 dark:text-green-300";
    const amountClass =
      tone === "expense"
        ? "text-red-600 dark:text-red-400"
        : "text-green-600 dark:text-green-400";
    const sideTotal = lines.reduce((sum, line) => sum + line.amount, 0);

    return (
      <div
        className={`border rounded-xl overflow-hidden flex flex-col min-w-0 ${
          isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200 shadow-sm"
        }`}
      >
        <div className={`p-3.5 border-b flex items-center justify-between ${headerClass}`}>
          <span className="font-bold text-sm">{title}</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded ${badgeClass}`}>
            {fmtMoney(sideTotal)}
          </span>
        </div>
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-3 py-2.5">Particulars</th>
                <th className="px-3 py-2.5">Group</th>
                <th className="px-3 py-2.5 text-right font-bold">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                    Loading...
                  </td>
                </tr>
              ) : lines.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                    No ledgers under Direct or Indirect groups.
                  </td>
                </tr>
              ) : (
                lines.map((line) => (
                  <tr
                    key={line.key}
                    onClick={() => line.link && navigate(line.link)}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                  >
                    <td className="px-3 py-2 font-medium text-blue-700 dark:text-blue-300 underline">
                      {line.name}
                    </td>
                    <td className="px-3 py-2 text-gray-500">{line.groupName}</td>
                    <td className={`px-3 py-2 text-right font-semibold whitespace-nowrap ${amountClass}`}>
                      {fmtMoney(line.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-gray-100 dark:bg-gray-900 border-t-2 border-gray-300 dark:border-gray-600 font-bold">
              <tr>
                <td colSpan={2} className="px-3 py-2.5 text-right">
                  {grandLabel}
                </td>
                <td className={`px-3 py-2.5 text-right whitespace-nowrap ${amountClass}`}>
                  {fmtMoney(grandAmount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`pt-[56px] px-4 min-h-[calc(100vh-64px)] pb-12 ${
        isDark ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-800"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pt-2 border-b border-gray-200 dark:border-gray-800 pb-4 print:border-0">
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => navigate("/app/reports")}
            title="Back to Reports"
            className={`p-2 rounded-lg mr-3 transition-colors print:hidden ${
              isDark
                ? "bg-gray-800 hover:bg-gray-700 text-white border border-gray-700"
                : "bg-white hover:bg-gray-100 text-gray-700 border shadow-sm"
            }`}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 text-gray-900 dark:text-white">
              <FileText className="text-blue-600 dark:text-blue-400" size={26} />
              Income and Expenditure
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {companyName} · {periodLabel}
              {surplus >= 0
                ? ` · Surplus ${fmtMoney(surplus)}`
                : ` · Deficit ${fmtMoney(Math.abs(surplus))}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={fetchReport}
            disabled={loading}
            className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center gap-1.5"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center gap-1.5"
          >
            <Printer size={15} /> Print
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition-colors shadow-sm flex items-center gap-1.5"
          >
            <Download size={15} /> Export Excel
          </button>
        </div>
      </div>

      <div
        className={`p-3.5 rounded-xl border mb-5 flex flex-wrap items-center gap-3 print:hidden ${
          isDark ? "bg-gray-800/80 border-gray-700" : "bg-white border-gray-200 shadow-sm"
        }`}
      >
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-900 p-1 rounded-lg">
          {(
            [
              ["all", "All Time"],
              ["fy", `FY ${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`],
              ["custom", "Custom"],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => handlePeriodPreset(mode)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                periodMode === mode
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Calendar size={14} className="text-gray-400" />
          <input
            type="date"
            aria-label="From Date"
            value={fromDate}
            onChange={(e) => {
              setPeriodMode("custom");
              setFromDate(e.target.value);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
          />
          <span className="text-gray-400">to</span>
          <input
            type="date"
            aria-label="To Date"
            value={toDate}
            onChange={(e) => {
              setPeriodMode("custom");
              setToDate(e.target.value);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
          />
        </div>

        <div className="relative w-64">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search ledger or group..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 pr-3 py-1.5 w-full border border-gray-300 dark:border-gray-700 rounded-lg text-xs bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {error && (
        <div className="mb-5 p-4 rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/40 dark:border-red-900 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <div
          className={`p-4 rounded-xl border ${
            isDark ? "bg-gray-800 border-gray-700" : "bg-white border-red-100 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-red-600 dark:text-red-400 font-semibold uppercase tracking-wider">
            <span>Expenditure</span>
            <TrendingDown size={15} />
          </div>
          <div className="text-2xl font-extrabold mt-1.5 text-red-600 dark:text-red-400">
            {fmtMoney(expTotal)}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">{filteredExp.length} lines</div>
        </div>
        <div
          className={`p-4 rounded-xl border ${
            isDark ? "bg-gray-800 border-gray-700" : "bg-white border-green-100 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-green-600 dark:text-green-400 font-semibold uppercase tracking-wider">
            <span>Income</span>
            <TrendingUp size={15} />
          </div>
          <div className="text-2xl font-extrabold mt-1.5 text-green-600 dark:text-green-400">
            {fmtMoney(incTotal)}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">{filteredInc.length} lines</div>
        </div>
        <div
          className={`p-4 rounded-xl border ${
            surplus >= 0
              ? isDark
                ? "bg-green-950/30 border-green-900"
                : "bg-green-50 border-green-200 shadow-sm"
              : isDark
                ? "bg-red-950/30 border-red-900"
                : "bg-red-50 border-red-200 shadow-sm"
          }`}
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
            {surplus >= 0 ? "Surplus" : "Deficit"}
          </div>
          <div
            className={`text-2xl font-extrabold mt-1.5 ${
              surplus >= 0 ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"
            }`}
          >
            {fmtMoney(Math.abs(surplus))}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            {surplus >= 0
              ? "Excess of income over expenditure"
              : "Excess of expenditure over income"}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 items-stretch">
        {renderSide("Expenditure (Dr)", "expense", filteredExp, "Total", expTotal)}
        {renderSide("Income (Cr)", "income", filteredInc, "Total", incTotal)}
      </div>
    </div>
  );
};

export default IncomeExpenditure;
