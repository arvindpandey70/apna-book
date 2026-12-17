import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  Loader2,
  Printer,
  RefreshCw,
} from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import { useCompany } from "../../context/CompanyContext";
import {
  getAvailableFinYears,
  useFinancialYear,
} from "../../hooks/useFinancialYear";

interface LineItem {
  id: number;
  name: string;
  previous: number;
  current: number;
  difference: number;
}

interface ChangeRow {
  key: string;
  name: string;
  section: string;
  isLiability: boolean;
  previous: number;
  current: number;
  difference: number;
  items: LineItem[];
}

interface SectionTotals {
  previous: number;
  current: number;
  difference: number;
}

interface ReportSection {
  key: string;
  title: string;
  rows: ChangeRow[];
  totals: SectionTotals;
}

interface YearMeta {
  label: string;
  fullLabel: string;
  closingDate: string;
  closingLabel: string;
}

const formatAmount = (amount: number) => {
  if (Math.abs(amount) < 0.005) return "—";
  return Math.abs(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const FinancialChanges: React.FC = () => {
  const { theme } = useAppContext();
  const { activeCompanyId, companyInfo } = useCompany();
  const { selectedFinYear, setSelectedFinYear } = useFinancialYear();
  const navigate = useNavigate();

  const isDark = theme === "dark";
  const companyId = activeCompanyId ?? localStorage.getItem("company_id") ?? "";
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

  const [sections, setSections] = useState<ReportSection[]>([]);
  const [previous, setPrevious] = useState<YearMeta | null>(null);
  const [current, setCurrent] = useState<YearMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const finYears = useMemo(() => getAvailableFinYears(2020), []);

  const fetchData = async () => {
    if (!companyId || !ownerType || !ownerId) {
      setError("Missing company / tenant information.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const url = new URL(`${import.meta.env.VITE_API_URL}/api/financial-changes`);
      url.searchParams.set("company_id", companyId);
      url.searchParams.set("owner_type", ownerType);
      url.searchParams.set("owner_id", ownerId);
      url.searchParams.set("financialYear", selectedFinYear);

      const res = await fetch(url.toString());
      if (!res.ok) throw new Error(`Failed to load financial changes (${res.status})`);
      const data = await res.json();

      setPrevious(data.previous || null);
      setCurrent(data.current || null);
      setSections(data.sections || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load report");
      setSections([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, ownerType, ownerId, selectedFinYear]);

  const toggleRow = (key: string) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePrint = () => window.print();

  const handleDownload = () => {
    if (!previous || !current) return;

    const lines: string[] = [
      "Particulars,Previous Closing,Current Closing,Difference",
    ];

    sections.forEach((section) => {
      lines.push(`"${section.title}",,,`);
      section.rows.forEach((row) => {
        lines.push(
          `"${row.name}",${row.previous},${row.current},${row.difference}`
        );
        row.items.forEach((item) => {
          lines.push(
            `"  ${item.name}",${item.previous},${item.current},${item.difference}`
          );
        });
      });
      lines.push(
        `"Total ${section.title}",${section.totals.previous},${section.totals.current},${section.totals.difference}`
      );
    });

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Financial_Changes_${previous.fullLabel}_vs_${current.fullLabel}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const amountClass = (value: number, emphasize = false) => {
    const base = emphasize ? "font-semibold" : "";
    if (Math.abs(value) < 0.005) {
      return `${base} ${isDark ? "text-gray-500" : "text-gray-400"}`;
    }
    if (value > 0) return `${base} text-emerald-600 dark:text-emerald-400`;
    return `${base} text-rose-600 dark:text-rose-400`;
  };

  const cardClass = isDark
    ? "bg-gray-800 border-gray-700"
    : "bg-white border-gray-200 shadow-sm";

  const renderSidePanel = (
    side: "previous" | "current",
    yearMeta: YearMeta | null
  ) => {
    const isPrev = side === "previous";
    const accent = isPrev
      ? isDark
        ? "from-slate-900/60 to-gray-800 border-slate-600"
        : "from-slate-50 to-white border-slate-300"
      : isDark
        ? "from-blue-950/50 to-gray-800 border-blue-700"
        : "from-blue-50 to-white border-blue-300";
    const badge = isPrev
      ? "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100"
      : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100";

    return (
      <div className={`flex-1 min-w-0 rounded-xl border bg-gradient-to-b ${accent} overflow-hidden`}>
        <div
          className={`px-4 py-3 border-b ${
            isDark ? "border-gray-700" : "border-gray-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${badge}`}>
              {isPrev ? "Left Partition" : "Right Partition"}
            </span>
            <span className={`text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>
              {isPrev ? "Previous FY" : "Current FY"}
            </span>
          </div>
          <h3 className="text-lg font-bold">{yearMeta?.fullLabel || "—"}</h3>
          <p className={`text-sm ${isDark ? "text-gray-300" : "text-gray-600"}`}>
            Closing as on{" "}
            <span className="font-semibold">{yearMeta?.closingLabel || "—"}</span>
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={isDark ? "bg-gray-900/50" : "bg-white/70"}>
                <th className="p-3 text-left text-sm font-semibold">Particulars</th>
                <th className="p-3 text-right text-sm font-semibold">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              {sections.map((section) => (
                <React.Fragment key={`${side}-${section.key}`}>
                  <tr className={isDark ? "bg-gray-900/40" : "bg-gray-100/80"}>
                    <td
                      colSpan={2}
                      className={`p-2.5 font-bold uppercase tracking-wide text-xs ${
                        isDark ? "text-blue-300" : "text-blue-800"
                      }`}
                    >
                      Part {section.key === "liabilities" ? "A" : "B"} — {section.title}
                    </td>
                  </tr>

                  {section.rows.map((row) => {
                    const amount = isPrev ? row.previous : row.current;
                    return (
                      <React.Fragment key={`${side}-${row.key}`}>
                        <tr
                          className={`border-b cursor-pointer ${
                            isDark
                              ? "border-gray-700 hover:bg-gray-900/30"
                              : "border-gray-200 hover:bg-gray-50"
                          }`}
                          onClick={() => toggleRow(row.key)}
                        >
                          <td className="p-2.5 font-semibold text-sm">
                            <span className="inline-flex items-center gap-1">
                              {expanded[row.key] ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronRight size={14} />
                              )}
                              {row.name}
                            </span>
                          </td>
                          <td className="p-2.5 text-right tabular-nums text-sm font-medium">
                            {formatAmount(amount)}
                          </td>
                        </tr>

                        {expanded[row.key] &&
                          row.items.map((item) => (
                            <tr
                              key={`${side}-${row.key}-${item.id}`}
                              className={`border-b ${
                                isDark
                                  ? "border-gray-800 bg-gray-900/30"
                                  : "border-gray-100 bg-gray-50/70"
                              }`}
                            >
                              <td className="p-2 pl-8 text-xs opacity-90">{item.name}</td>
                              <td className="p-2 text-right text-xs tabular-nums">
                                {formatAmount(isPrev ? item.previous : item.current)}
                              </td>
                            </tr>
                          ))}
                      </React.Fragment>
                    );
                  })}

                  <tr
                    className={`border-b font-bold ${
                      isDark ? "bg-gray-900/60 border-gray-600" : "bg-gray-100 border-gray-300"
                    }`}
                  >
                    <td className="p-2.5 text-sm">Total {section.title}</td>
                    <td className="p-2.5 text-right tabular-nums text-sm">
                      {formatAmount(
                        isPrev ? section.totals.previous : section.totals.current
                      )}
                    </td>
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="pt-[56px] px-4 pb-8 print:pt-0">
      <div className="flex items-center mb-6 print:hidden">
        <button
          type="button"
          title="Back to Reports"
          onClick={() => navigate("/app/reports")}
          className={`mr-4 p-2 rounded-full ${
            isDark ? "hover:bg-gray-700" : "hover:bg-gray-200"
          }`}
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Financial Changes</h1>
          <p className={`text-sm ${isDark ? "text-gray-400" : "text-gray-500"}`}>
            Previous vs current financial year — split partition view
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedFinYear}
            onChange={(e) => setSelectedFinYear(e.target.value)}
            className={`px-3 py-2 rounded-lg border text-sm ${
              isDark
                ? "bg-gray-800 border-gray-600 text-white"
                : "bg-white border-gray-300"
            }`}
            title="Select current financial year"
          >
            {finYears.map((y) => (
              <option key={y} value={y}>
                Current FY: {y}
              </option>
            ))}
          </select>
          <button
            type="button"
            title="Refresh"
            onClick={fetchData}
            className={`p-2 rounded-lg ${
              isDark ? "bg-gray-700 hover:bg-gray-600" : "bg-gray-100 hover:bg-gray-200"
            }`}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <button
            type="button"
            title="Print"
            onClick={handlePrint}
            className={`p-2 rounded-lg ${
              isDark ? "bg-gray-700 hover:bg-gray-600" : "bg-gray-100 hover:bg-gray-200"
            }`}
          >
            <Printer size={16} />
          </button>
          <button
            type="button"
            title="Download CSV"
            onClick={handleDownload}
            className={`p-2 rounded-lg ${
              isDark ? "bg-gray-700 hover:bg-gray-600" : "bg-gray-100 hover:bg-gray-200"
            }`}
          >
            <Download size={16} />
          </button>
        </div>
      </div>

      {(companyInfo as { companyName?: string } | null)?.companyName && (
        <div className="text-center mb-4 print:block">
          <h2 className="text-lg font-semibold">
            {(companyInfo as { companyName?: string }).companyName}
          </h2>
          <p className="text-sm opacity-70">Statement of Financial Changes</p>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-16 gap-2 opacity-80">
          <Loader2 className="animate-spin" size={20} />
          <span>Loading financial changes…</span>
        </div>
      )}

      {error && !loading && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 text-rose-700 p-4 mb-4">
          {error}
        </div>
      )}

      {!loading && !error && sections.length > 0 && (
        <>
          {/* Left | long partition line | Right */}
          <div className="flex flex-col lg:flex-row items-stretch gap-0 mb-6">
            {renderSidePanel("previous", previous)}

            {/* Long vertical partition line (full height) */}
            <div
              className="hidden lg:flex w-10 flex-shrink-0 relative items-center justify-center self-stretch"
              aria-hidden
            >
              <div
                className={`absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] rounded-full ${
                  isDark ? "bg-gray-400" : "bg-gray-700"
                }`}
              />
              <div
                className={`relative z-10 px-2 py-1 rounded text-[10px] font-bold tracking-widest shadow ${
                  isDark ? "bg-gray-700 text-gray-200" : "bg-gray-800 text-white"
                }`}
              >
                VS
              </div>
            </div>

            {/* Mobile / print horizontal long line */}
            <div className="lg:hidden flex items-center gap-3 my-4 px-1" aria-hidden>
              <div className={`h-[3px] flex-1 rounded-full ${isDark ? "bg-gray-400" : "bg-gray-700"}`} />
              <span
                className={`px-2 py-1 rounded text-[10px] font-bold tracking-widest ${
                  isDark ? "bg-gray-700 text-gray-200" : "bg-gray-800 text-white"
                }`}
              >
                VS
              </span>
              <div className={`h-[3px] flex-1 rounded-full ${isDark ? "bg-gray-400" : "bg-gray-700"}`} />
            </div>

            {renderSidePanel("current", current)}
          </div>

          {/* Difference strip */}
          <div className={`rounded-xl border overflow-hidden ${cardClass}`}>
            <div
              className={`px-4 py-3 border-b ${
                isDark ? "border-gray-700 bg-amber-950/30" : "border-gray-200 bg-amber-50"
              }`}
            >
              <h3 className="font-bold">Difference (Current − Previous)</h3>
              <p className={`text-xs mt-0.5 ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                {current?.closingLabel} − {previous?.closingLabel}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px]">
                <thead>
                  <tr className={isDark ? "bg-gray-900/40" : "bg-gray-50"}>
                    <th className="p-3 text-left text-sm font-semibold">Particulars</th>
                    <th className="p-3 text-right text-sm font-semibold">
                      Previous
                      <div className="text-[10px] font-normal opacity-70">{previous?.fullLabel}</div>
                    </th>
                    <th className="p-3 text-right text-sm font-semibold">
                      Current
                      <div className="text-[10px] font-normal opacity-70">{current?.fullLabel}</div>
                    </th>
                    <th className="p-3 text-right text-sm font-semibold">Difference</th>
                  </tr>
                </thead>
                <tbody>
                  {sections.map((section) => (
                    <React.Fragment key={`diff-${section.key}`}>
                      <tr className={isDark ? "bg-gray-900/30" : "bg-blue-50/70"}>
                        <td
                          colSpan={4}
                          className={`p-2.5 font-bold uppercase tracking-wide text-xs ${
                            isDark ? "text-blue-300" : "text-blue-800"
                          }`}
                        >
                          Part {section.key === "liabilities" ? "A" : "B"} — {section.title}
                        </td>
                      </tr>
                      {section.rows.map((row) => (
                        <tr
                          key={`diff-${row.key}`}
                          className={`border-b ${
                            isDark ? "border-gray-700" : "border-gray-200"
                          }`}
                        >
                          <td className="p-2.5 text-sm font-medium">{row.name}</td>
                          <td className="p-2.5 text-right text-sm tabular-nums">
                            {formatAmount(row.previous)}
                          </td>
                          <td className="p-2.5 text-right text-sm tabular-nums">
                            {formatAmount(row.current)}
                          </td>
                          <td
                            className={`p-2.5 text-right text-sm tabular-nums ${amountClass(
                              row.difference,
                              true
                            )}`}
                          >
                            {row.difference > 0 ? "+" : row.difference < 0 ? "−" : ""}
                            {formatAmount(row.difference)}
                          </td>
                        </tr>
                      ))}
                      <tr
                        className={`border-b font-bold ${
                          isDark ? "bg-gray-900/50 border-gray-600" : "bg-gray-100 border-gray-300"
                        }`}
                      >
                        <td className="p-2.5 text-sm">Total {section.title}</td>
                        <td className="p-2.5 text-right text-sm tabular-nums">
                          {formatAmount(section.totals.previous)}
                        </td>
                        <td className="p-2.5 text-right text-sm tabular-nums">
                          {formatAmount(section.totals.current)}
                        </td>
                        <td
                          className={`p-2.5 text-right text-sm tabular-nums ${amountClass(
                            section.totals.difference,
                            true
                          )}`}
                        >
                          {section.totals.difference > 0
                            ? "+"
                            : section.totals.difference < 0
                              ? "−"
                              : ""}
                          {formatAmount(section.totals.difference)}
                        </td>
                      </tr>
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {!loading && !error && sections.length === 0 && (
        <div className={`rounded-xl border p-8 text-center ${cardClass}`}>
          No financial change data found for the selected year.
        </div>
      )}

      <div
        className={`mt-6 p-4 rounded-lg text-sm ${
          isDark ? "bg-gray-800 text-gray-300" : "bg-blue-50 text-gray-700"
        }`}
      >
        <span className="font-semibold">Note:</span> Left partition = previous FY closing
        (31 March). Right partition = current FY closing (31 March). Beech ki lamba line dono
        years ko alag karti hai; neeche difference (Current − Previous) dikhta hai.
      </div>
    </div>
  );
};

export default FinancialChanges;
