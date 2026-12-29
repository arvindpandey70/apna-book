import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { ArrowLeft, FileText } from "lucide-react";
import { useAppContext } from "../../context/AppContext";

export const FY_MONTHS = [
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
  "January",
  "February",
  "March",
];

const CALENDAR_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const NO_DATE_ROW = "No Date";

export interface MonthWiseColumn {
  key: string;
  label: string;
}

// Detail fields (ref, party, partyId, tag, total, link) are only used in the drill-down view
export interface MonthWiseEntry {
  date?: string | Date | null;
  ref?: string | number | null;
  party?: string | null;
  partyId?: string | null;
  tag?: string | null;
  total?: number | string | null;
  link?: string;
  [key: string]: number | string | Date | null | undefined;
}

export const GST_MONTH_COLUMNS: MonthWiseColumn[] = [
  { key: "value", label: "Value" },
  { key: "igst", label: "IGST" },
  { key: "cgst", label: "CGST" },
  { key: "sgst", label: "SGST" },
];

export const VALUE_TAX_COLUMNS: MonthWiseColumn[] = [
  { key: "value", label: "Value" },
  { key: "tax", label: "Tax" },
];

const isUtcTimestamp = (s: string) =>
  /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(s) && !isNaN(new Date(s).getTime());

// Accepts YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, GST return period MMYYYY, ISO timestamps or Date
export const getCalendarMonthIndex = (
  date: string | Date | null | undefined
): number | null => {
  if (!date) return null;
  if (date instanceof Date) {
    return isNaN(date.getTime()) ? null : date.getMonth();
  }
  const s = String(date).trim();
  if (!s || s === "-") return null;

  // Serialized DB dates arrive as UTC timestamps of local midnight
  if (isUtcTimestamp(s)) return new Date(s).getMonth();

  const iso = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (iso) return parseInt(iso[2], 10) - 1;

  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (dmy) return parseInt(dmy[2], 10) - 1;

  const period = s.match(/^(\d{2})(\d{4})$/);
  if (period) {
    const m = parseInt(period[1], 10);
    return m >= 1 && m <= 12 ? m - 1 : null;
  }

  const yearMonth = s.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (yearMonth) {
    const m = parseInt(yearMonth[2], 10);
    return m >= 1 && m <= 12 ? m - 1 : null;
  }

  const named = s.toLowerCase().match(/^([a-z]{3,9})\b/);
  if (named) {
    const idx = CALENDAR_MONTHS.findIndex((m) =>
      m.toLowerCase().startsWith(named[1].slice(0, 3))
    );
    if (idx >= 0) return idx;
  }

  const dt = new Date(s);
  return isNaN(dt.getTime()) ? null : dt.getMonth();
};

// Name of the summary row an entry with this date is counted in
export const getMonthRowName = (date: string | Date | null | undefined): string => {
  const idx = getCalendarMonthIndex(date);
  return idx === null ? NO_DATE_ROW : CALENDAR_MONTHS[idx];
};

export interface MonthDrill {
  month: string | null;
  setMonth: (month: string | null) => void;
  inMonth: (date: string | Date | null | undefined) => boolean;
}

const alwaysInMonth = () => true;

// Shared drill-down state for both sides of a vs report; resets when periodKey changes
export const useMonthDrill = (periodKey: string): MonthDrill => {
  const [state, setState] = useState<{ key: string; month: string | null }>({
    key: periodKey,
    month: null,
  });
  if (state.key !== periodKey) setState({ key: periodKey, month: null });
  const month = state.key === periodKey ? state.month : null;

  const setMonth = useCallback(
    (m: string | null) => setState({ key: periodKey, month: m }),
    [periodKey]
  );
  const inMonth = useCallback(
    (date: string | Date | null | undefined) => getMonthRowName(date) === month,
    [month]
  );
  return useMemo(
    () => ({ month, setMonth, inMonth: month ? inMonth : alwaysInMonth }),
    [month, setMonth, inMonth]
  );
};

const MonthDrillContext = createContext<MonthDrill | null>(null);

export const useMonthDrillContext = () => useContext(MonthDrillContext);

export const MonthDrillScope: React.FC<{ drill: MonthDrill; children: React.ReactNode }> = ({
  drill,
  children,
}) => {
  const { theme } = useAppContext();
  return (
    <MonthDrillContext.Provider value={drill}>
      {drill.month && (
        <div
          className={`p-3 rounded-xl border mb-4 flex flex-wrap items-center gap-3 ${
            theme === "dark" ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200 shadow-sm"
          }`}
        >
          <button
            type="button"
            onClick={() => drill.setMonth(null)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors flex items-center gap-1.5"
          >
            <ArrowLeft size={14} />
            Back to Month-wise
          </button>
          <span className="text-sm font-semibold">
            {drill.month === NO_DATE_ROW ? "Entries without a date" : `${drill.month} entries`}
          </span>
        </div>
      )}
      {children}
    </MonthDrillContext.Provider>
  );
};

export const toNumber = (v: unknown): number => {
  if (typeof v === "number") return isFinite(v) ? v : 0;
  if (v === null || v === undefined || v === "") return 0;
  const n = parseFloat(String(v).replace(/[₹,\s]/g, ""));
  return isNaN(n) ? 0 : n;
};

const formatAmount = (n: number): string =>
  n
    ? n.toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      })
    : "";

// Returns { sort, label } for full dates and month-only return periods
const parseEntryDate = (date: MonthWiseEntry["date"]): { sort: string; label: string } => {
  if (!date) return { sort: "", label: "-" };
  const pad = (v: string | number) => String(v).padStart(2, "0");
  const full = (y: string | number, m: string | number, d: string | number) => ({
    sort: `${y}-${pad(m)}-${pad(d)}`,
    label: `${pad(d)}/${pad(m)}/${y}`,
  });
  const monthOnly = (y: string, m: string) => ({
    sort: `${y}-${pad(m)}-00`,
    label: `${CALENDAR_MONTHS[parseInt(m, 10) - 1]?.slice(0, 3) || m} ${y}`,
  });
  const fromDate = (dt: Date) => full(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
  if (date instanceof Date) return isNaN(date.getTime()) ? { sort: "", label: "-" } : fromDate(date);

  const s = String(date).trim();
  if (!s) return { sort: "", label: "-" };
  if (isUtcTimestamp(s)) return fromDate(new Date(s));
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return full(m[1], m[2], m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) return full(m[3], m[2], m[1]);
  m = s.match(/^(\d{2})(\d{4})$/);
  if (m) return monthOnly(m[2], m[1]);
  m = s.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (m) return monthOnly(m[1], m[2]);
  if (/^[a-z]/i.test(s) || getMonthRowName(s) === NO_DATE_ROW) return { sort: s, label: s };
  const dt = new Date(s);
  return isNaN(dt.getTime()) ? { sort: s, label: s } : fromDate(dt);
};

const formatEntryAmount = (n: number): string =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TOTAL_COLUMN: MonthWiseColumn = { key: "total", label: "Total" };

const entryAmount = (entry: MonthWiseEntry, key: string, columns: MonthWiseColumn[]): number => {
  if (key !== "total") return toNumber(entry[key]);
  const total = toNumber(entry.total);
  if (total) return total;
  const tax = toNumber(entry.tax);
  if (tax && !columns.some((c) => c.key === "tax")) return toNumber(entry.value) + tax;
  return columns.reduce((acc, c) => acc + toNumber(entry[c.key]), 0);
};

const MonthEntriesTable: React.FC<{
  month: string;
  entries: MonthWiseEntry[];
  columns: MonthWiseColumn[];
  detailLabel: string;
  showTotal: boolean;
  inheritHeight: boolean;
  onEntryClick?: (entry: MonthWiseEntry) => void;
}> = ({ month, entries, columns, detailLabel, showTotal, inheritHeight, onEntryClick }) => {
  const rows = useMemo(
    () =>
      entries
        .filter((e) => getMonthRowName(e.date) === month)
        .map((entry) => ({ entry, ...parseEntryDate(entry.date) }))
        .sort((a, b) => a.sort.localeCompare(b.sort)),
    [entries, month]
  );

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-gray-500 text-center">
        <FileText className="mb-2 text-gray-400" size={36} />
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {month === NO_DATE_ROW ? "No entries without a date" : `No entries found for ${month}`}
        </p>
      </div>
    );
  }

  const amountColumns = showTotal ? [...columns, TOTAL_COLUMN] : columns;
  const cellPad = (i: number) => (i === amountColumns.length - 1 ? "pl-1 pr-2.5" : "px-1");

  return (
    // w-0 + min-w-full keeps wide tables from stretching the surrounding grid
    <div className={`overflow-auto w-0 min-w-full ${inheritHeight ? "max-h-[inherit]" : "max-h-[600px]"}`}>
      <table className="w-full text-[11px] text-left">
        <thead className="sticky top-0 z-10 bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
          <tr>
            <th className="pl-2.5 pr-1 py-2 font-semibold">Date</th>
            <th className="px-1 py-2 font-semibold">{detailLabel}</th>
            {amountColumns.map((c, i) => (
              <th key={c.key} className={`${cellPad(i)} py-2 font-semibold text-right`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
          {rows.map(({ entry: r, label }, idx) => {
            const clickable = Boolean(onEntryClick && r.link);
            return (
              <tr
                key={idx}
                onClick={clickable ? () => onEntryClick?.(r) : undefined}
                className={`hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                  clickable ? "cursor-pointer" : ""
                }`}
              >
                <td className="pl-2.5 pr-1 py-2 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                  {label}
                </td>
                <td className="px-1 py-2">
                  <div className="font-semibold text-gray-900 dark:text-gray-100">
                    {r.ref || "-"}
                    {r.tag && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-[10px] font-medium text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        {r.tag}
                      </span>
                    )}
                  </div>
                  {r.party && (
                    <div
                      className={`text-[11px] text-gray-500 dark:text-gray-400 truncate ${
                        amountColumns.length > 4 ? "max-w-[100px]" : "max-w-[180px]"
                      }`}
                      title={r.party}
                    >
                      {r.party}
                    </div>
                  )}
                  {r.partyId && <div className="text-[10px] text-gray-400">{r.partyId}</div>}
                </td>
                {amountColumns.map((c, i) => {
                  const n = entryAmount(r, c.key, columns);
                  return (
                    <td
                      key={c.key}
                      className={`${cellPad(i)} py-2 text-right whitespace-nowrap ${
                        c.key === "total" ? "font-semibold" : ""
                      }`}
                    >
                      {n ? formatEntryAmount(n) : "-"}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
        <tfoot className="sticky bottom-0 bg-gray-100 dark:bg-gray-900 font-bold border-t border-gray-300 dark:border-gray-600">
          <tr>
            <td className="pl-2.5 pr-1 py-2" colSpan={2}>
              Total ({rows.length} {rows.length === 1 ? "entry" : "entries"})
            </td>
            {amountColumns.map((c, i) => (
              <td key={c.key} className={`${cellPad(i)} py-2 text-right whitespace-nowrap`}>
                {formatEntryAmount(
                  rows.reduce((acc, r) => acc + entryAmount(r.entry, c.key, columns), 0)
                )}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

// Voucher-level GSTR-3B entries from /api/gstr3b?entries=1, falling back to monthly totals
export const mapGstr3bEntries = (json: any): MonthWiseEntry[] => {
  const source = Array.isArray(json?.entries) && json.entries.length > 0 ? json.entries : json?.monthly;
  return (Array.isArray(source) ? source : []).map((m: any) => ({
    date: m.date || m.period,
    ref: m.number || "3.1 Outward Supplies",
    party: m.partyName || "",
    partyId: m.partyGSTIN || "",
    tag: m.section || "",
    value: Number(m.taxable_value || 0),
    igst: Number(m.integrated_tax || 0),
    cgst: Number(m.central_tax || 0),
    sgst: Number(m.state_tax || 0),
  }));
};

interface MonthWiseSummaryProps {
  entries: MonthWiseEntry[];
  columns?: MonthWiseColumn[];
  onMonthClick?: (month: string) => void;
  detailLabel?: string;
  inheritHeight?: boolean;
  onEntryClick?: (entry: MonthWiseEntry) => void;
}

const MonthWiseSummary: React.FC<MonthWiseSummaryProps> = ({
  entries,
  columns = GST_MONTH_COLUMNS,
  onMonthClick: onMonthClickProp,
  detailLabel = "Invoice / Party",
  inheritHeight = false,
  onEntryClick,
}) => {
  const { theme } = useAppContext();
  const drill = useMonthDrillContext();
  const onMonthClick = onMonthClickProp || drill?.setMonth;

  const { byMonth, noDate, totals } = useMemo(() => {
    const empty = () =>
      Object.fromEntries(columns.map((c) => [c.key, 0])) as Record<string, number>;
    const byMonth: Record<string, Record<string, number>> = {};
    FY_MONTHS.forEach((m) => (byMonth[m] = empty()));
    const noDate = empty();
    const totals = empty();
    let hasNoDate = false;

    for (const entry of entries) {
      const idx = getCalendarMonthIndex(entry.date);
      const bucket = idx === null ? noDate : byMonth[CALENDAR_MONTHS[idx]];
      if (idx === null) hasNoDate = true;
      for (const c of columns) {
        const n = toNumber(entry[c.key]);
        bucket[c.key] += n;
        totals[c.key] += n;
      }
    }

    return { byMonth, noDate: hasNoDate ? noDate : null, totals };
  }, [entries, columns]);

  const gridStyle: React.CSSProperties = {
    gridTemplateColumns: `minmax(110px, 1.2fr) repeat(${columns.length}, minmax(100px, 1fr))`,
  };

  const rows: [string, Record<string, number>][] = FY_MONTHS.map((m) => [
    m,
    byMonth[m],
  ]);
  if (noDate) rows.push([NO_DATE_ROW, noDate]);

  if (drill?.month) {
    return (
      <MonthEntriesTable
        month={drill.month}
        entries={entries}
        columns={columns}
        detailLabel={detailLabel}
        showTotal={columns[0]?.key === "value"}
        inheritHeight={inheritHeight}
        onEntryClick={onEntryClick}
      />
    );
  }

  return (
    <div
      className={`overflow-x-auto ${
        theme === "dark" ? "bg-gray-800 text-white" : "bg-white text-black"
      }`}
    >
      <div className="min-w-max border-t border-b border-gray-400">
        <div
          className="grid px-4 py-2 text-sm font-semibold border-b border-gray-400"
          style={gridStyle}
        >
          <div>Particulars</div>
          {columns.map((c) => (
            <div key={c.key} className="text-right">
              {c.label}
            </div>
          ))}
        </div>

        {rows.map(([month, row]) => (
          <div
            key={month}
            onClick={onMonthClick ? () => onMonthClick(month) : undefined}
            role={onMonthClick ? "button" : undefined}
            tabIndex={onMonthClick ? 0 : undefined}
            title={onMonthClick ? `View ${month} entries` : undefined}
            onKeyDown={
              onMonthClick
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onMonthClick(month);
                    }
                  }
                : undefined
            }
            className={`grid px-4 py-2 text-sm ${
              onMonthClick ? "cursor-pointer" : ""
            } ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-100"}`}
            style={gridStyle}
          >
            <div className="font-medium">{month}</div>
            {columns.map((c) => (
              <div key={c.key} className="text-right font-mono">
                {formatAmount(row[c.key])}
              </div>
            ))}
          </div>
        ))}

        <div className="border-t border-gray-400">
          <div className="grid px-4 py-3 text-sm font-bold" style={gridStyle}>
            <div>Grand Total</div>
            {columns.map((c) => (
              <div key={c.key} className="text-right font-mono">
                {totals[c.key]
                  ? totals[c.key].toLocaleString("en-IN", {
                      maximumFractionDigits: 2,
                    })
                  : "—"}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonthWiseSummary;
