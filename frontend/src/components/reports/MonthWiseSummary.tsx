import React, { useMemo } from "react";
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

const NO_DATE_ROW = "No Date";

export interface MonthWiseColumn {
  key: string;
  label: string;
}

export interface MonthWiseEntry {
  date?: string | Date | null;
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

const toNumber = (v: unknown): number => {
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

interface MonthWiseSummaryProps {
  entries: MonthWiseEntry[];
  columns?: MonthWiseColumn[];
  onMonthClick?: (month: string) => void;
}

const MonthWiseSummary: React.FC<MonthWiseSummaryProps> = ({
  entries,
  columns = GST_MONTH_COLUMNS,
  onMonthClick,
}) => {
  const { theme } = useAppContext();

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
            onClick={
              onMonthClick && month !== NO_DATE_ROW
                ? () => onMonthClick(month)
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
