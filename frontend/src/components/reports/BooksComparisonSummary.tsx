import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import { useCompany } from "../../context/CompanyContext";
import PeriodFilter from "../common/PeriodFilter";
import { getReportData } from "../../services/reportImportService";
import { fetchLatestGstr1FromDatabase } from "../../services/gstr1ImportService";
import { fetchLatestGstr2aFromDatabase } from "../../services/gstr2aImportService";
import { fetchLatestGstr2bFromDatabase } from "../../services/gstr2bImportService";
import { fetchAisEntries } from "../../services/booksVsAisService";

type CompareStatus = "equal" | "mismatch" | "missing" | "loading";

interface CompareRow {
  id: string;
  label: string;
  leftLabel: string;
  rightLabel: string;
  leftTotal: number | null;
  rightTotal: number | null;
  metric: string;
  path: string;
  status: CompareStatus;
}

const TOLERANCE = 1; // ₹1 tolerance for floating diffs

const formatCurrency = (val: number | null | undefined): string => {
  if (val === null || val === undefined || Number.isNaN(val)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(val);
};

const toRows = (json: any): any[] => {
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  return [];
};

const sumBooksSalesOrPurchase = (rows: any[]) => {
  return rows.reduce(
    (acc, r) => {
      const taxable = Number(r.taxableAmount ?? r.subtotal ?? 0) || 0;
      const cgst = Number(r.cgstAmount ?? r.cgstTotal ?? 0) || 0;
      const sgst = Number(r.sgstAmount ?? r.sgstTotal ?? 0) || 0;
      const igst = Number(r.igstAmount ?? r.igstTotal ?? 0) || 0;
      const tax = cgst + sgst + igst || Number(r.taxAmount ?? 0) || 0;
      const total = Number(r.total ?? r.netAmount ?? taxable + tax) || 0;
      return {
        taxable: acc.taxable + taxable,
        tax: acc.tax + tax,
        total: acc.total + total,
      };
    },
    { taxable: 0, tax: 0, total: 0 }
  );
};

const statusOf = (
  left: number | null,
  right: number | null,
  loading: boolean
): CompareStatus => {
  if (loading) return "loading";
  if (left === null || right === null) return "missing";
  return Math.abs(left - right) <= TOLERANCE ? "equal" : "mismatch";
};

const BooksComparisonSummary: React.FC = () => {
  const { theme } = useAppContext();
  const { companyInfo, activeCompanyId } = useCompany();
  const navigate = useNavigate();
  const isDark = theme === "dark";

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [salesTotals, setSalesTotals] = useState<{
    taxable: number;
    tax: number;
    total: number;
  } | null>(null);
  const [purchaseTotals, setPurchaseTotals] = useState<{
    taxable: number;
    tax: number;
    total: number;
  } | null>(null);
  const [gstr1Taxable, setGstr1Taxable] = useState<number | null>(null);
  const [gstr3bTaxable, setGstr3bTaxable] = useState<number | null>(null);
  const [gstr2aTaxable, setGstr2aTaxable] = useState<number | null>(null);
  const [gstr2aTax, setGstr2aTax] = useState<number | null>(null);
  const [gstr2bTaxable, setGstr2bTaxable] = useState<number | null>(null);
  const [aisBooksTotal, setAisBooksTotal] = useState<number | null>(null);
  const [aisTotal, setAisTotal] = useState<number | null>(null);
  const [booksTds, setBooksTds] = useState<number | null>(null);
  const [ats168Tds, setAts168Tds] = useState<number | null>(null);

  const companyId = useMemo(
    () =>
      String(
        activeCompanyId ||
          companyInfo?.id ||
          localStorage.getItem("company_id") ||
          ""
      ),
    [activeCompanyId, companyInfo]
  );

  const ownerType = localStorage.getItem("supplier") || "employee";
  const ownerId =
    localStorage.getItem(
      ownerType === "employee" ? "employee_id" : "user_id"
    ) || "1";

  const apiBase = import.meta.env.VITE_API_URL || "";

  const loadAll = useCallback(async () => {
    if (!companyId) {
      setError("Please select a company first.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const dateQs =
      fromDate && toDate
        ? `&from_date=${encodeURIComponent(fromDate)}&to_date=${encodeURIComponent(toDate)}`
        : "";

    try {
      const [
        salesRes,
        purchaseRes,
        gstr1,
        gstr3bRes,
        gstr2a,
        gstr2b,
        aisEntries,
        booksTdsRes,
      ] = await Promise.all([
        fetch(
          `${apiBase}/api/sales-report?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}${dateQs}`
        )
          .then(async (r) => (r.ok ? toRows(await r.json()) : []))
          .catch(() => []),
        fetch(
          `${apiBase}/api/purchase-report?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}${dateQs}`
        )
          .then(async (r) => (r.ok ? toRows(await r.json()) : []))
          .catch(() => []),
        fetchLatestGstr1FromDatabase(companyId).catch(() => null),
        fetch(
          `${apiBase}/api/gstr3b?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`
        )
          .then(async (r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetchLatestGstr2aFromDatabase(companyId).catch(() => null),
        fetchLatestGstr2bFromDatabase(companyId).catch(() => null),
        fetchAisEntries(companyId).catch(() => []),
        fetch(
          `${apiBase}/api/books-vs-ats-168/books-tds?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}${
            fromDate ? `&from_date=${encodeURIComponent(fromDate)}` : ""
          }${toDate ? `&to_date=${encodeURIComponent(toDate)}` : ""}`
        )
          .then(async (r) => {
            if (!r.ok) return [];
            const json = await r.json();
            return Array.isArray(json?.data) ? json.data : [];
          })
          .catch(() => []),
      ]);

      setSalesTotals(sumBooksSalesOrPurchase(salesRes));
      setPurchaseTotals(sumBooksSalesOrPurchase(purchaseRes));

      if (gstr1) {
        const b2b = (gstr1.b2bInvoices || []).reduce(
          (s: number, r: any) => s + (Number(r.txval) || 0),
          0
        );
        const b2c = (gstr1.b2cSummaries || []).reduce(
          (s: number, r: any) => s + (Number(r.txval) || 0),
          0
        );
        setGstr1Taxable(b2b + b2c);
      } else {
        const imported = getReportData("books-vs-gstr1");
        if (imported?.rows?.length) {
          const t = imported.rows.reduce(
            (acc, r) =>
              acc +
              (parseFloat(
                String(r["GSTR1 Taxable Value"] || r.gstr1Taxable || 0)
              ) || 0),
            0
          );
          setGstr1Taxable(t);
        } else {
          setGstr1Taxable(null);
        }
      }

      if (gstr3bRes) {
        const a = gstr3bRes.a;
        const b = gstr3bRes.b;
        const c = gstr3bRes.c;
        let taxable = 0;
        if (a) taxable += Number(a.taxable_value || 0);
        if (b) taxable += Number(b.total || 0);
        taxable +=
          Number(c?.nil?.total || 0) + Number(c?.exempted?.total || 0);
        setGstr3bTaxable(taxable > 0 ? taxable : null);
      } else {
        const imported = getReportData("books-vs-gstr3b") || getReportData("gstr1-vs-gstr3b");
        if (imported?.rows?.length) {
          const t = imported.rows.reduce(
            (acc, r) =>
              acc +
              (parseFloat(
                String(r["GSTR3B Taxable Value"] || r.gstr3bTaxable || r.taxableValue || 0)
              ) || 0),
            0
          );
          setGstr3bTaxable(t || null);
        } else {
          setGstr3bTaxable(null);
        }
      }

      if (gstr2a) {
        setGstr2aTaxable(
          (Number(gstr2a.totalB2bTaxable) || 0) +
            (Number(gstr2a.totalCdnrTaxable) || 0)
        );
        setGstr2aTax(
          (Number(gstr2a.totalB2bTax) || 0) + (Number(gstr2a.totalCdnrTax) || 0)
        );
      } else {
        const imported = getReportData("books-vs-2a");
        if (imported?.rows?.length) {
          setGstr2aTaxable(
            imported.rows.reduce(
              (acc, r) =>
                acc +
                (parseFloat(String(r["2A Taxable Value"] || r.twoATaxable || 0)) ||
                  0),
              0
            )
          );
          setGstr2aTax(
            imported.rows.reduce(
              (acc, r) =>
                acc +
                (parseFloat(String(r["2A Tax Amount"] || r.twoATax || 0)) || 0),
              0
            )
          );
        } else {
          setGstr2aTaxable(null);
          setGstr2aTax(null);
        }
      }

      if (gstr2b) {
        const b2b = (gstr2b.b2bInvoices || []).reduce(
          (s: number, r: any) => s + (Number(r.txval) || 0),
          0
        );
        const cdnr = (gstr2b.cdnrNotes || []).reduce(
          (s: number, r: any) => s + (Number(r.txval) || 0),
          0
        );
        setGstr2bTaxable(b2b + cdnr);
      } else {
        setGstr2bTaxable(null);
      }

      // AIS: books ≈ sales + purchase invoice totals (main bulk compared on that report)
      const salesSum = sumBooksSalesOrPurchase(salesRes);
      const purchaseSum = sumBooksSalesOrPurchase(purchaseRes);
      setAisBooksTotal(salesSum.total + purchaseSum.total);
      setAisTotal(
        (aisEntries || []).reduce(
          (s: number, e: any) => s + (Number(e.amount) || 0),
          0
        )
      );

      const tdsSum = (booksTdsRes || []).reduce(
        (s: number, r: any) => s + (Number(r.tdsDeducted) || 0),
        0
      );
      setBooksTds(tdsSum);

      const as26 = getReportData("26as");
      if (as26?.rows?.length) {
        setAts168Tds(
          as26.rows.reduce(
            (s, r) =>
              s +
              (parseFloat(
                String(r["TDS Deposited"] || r.tdsDeposited || r["TDS Deducted"] || r.tdsDeducted || 0)
              ) || 0),
            0
          )
        );
      } else {
        setAts168Tds(null);
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to load comparison totals");
    } finally {
      setLoading(false);
    }
  }, [apiBase, companyId, fromDate, toDate, ownerId, ownerType]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const rows: CompareRow[] = useMemo(() => {
    const salesTaxable = salesTotals?.taxable ?? null;
    const salesTax = salesTotals?.tax ?? null;
    const purchaseTaxable = purchaseTotals?.taxable ?? null;
    const purchaseTax = purchaseTotals?.tax ?? null;

    const defs: Omit<CompareRow, "status">[] = [
      {
        id: "books-vs-gstr1",
        label: "Books vs GSTR-1",
        leftLabel: "Books (Sales Taxable)",
        rightLabel: "GSTR-1 Taxable",
        leftTotal: salesTaxable,
        rightTotal: gstr1Taxable,
        metric: "Taxable Value",
        path: "/app/reports/books-vs-gstr1",
      },
      {
        id: "books-vs-gstr3b",
        label: "Books vs GSTR-3B",
        leftLabel: "Books (Sales Taxable)",
        rightLabel: "GSTR-3B Taxable",
        leftTotal: salesTaxable,
        rightTotal: gstr3bTaxable,
        metric: "Taxable Value",
        path: "/app/reports/books-vs-gstr3b",
      },
      {
        id: "gstr1-vs-gstr3b",
        label: "GSTR-1 vs GSTR-3B",
        leftLabel: "GSTR-1 Taxable",
        rightLabel: "GSTR-3B Taxable",
        leftTotal: gstr1Taxable,
        rightTotal: gstr3bTaxable,
        metric: "Taxable Value",
        path: "/app/reports/gstr1-vs-gstr3b",
      },
      {
        id: "books-vs-2a",
        label: "Books vs GSTR-2A",
        leftLabel: "Books (Purchase Tax / ITC)",
        rightLabel: "GSTR-2A Tax / ITC",
        leftTotal: purchaseTax,
        rightTotal: gstr2aTax,
        metric: "Tax / ITC",
        path: "/app/reports/books-vs-2a",
      },
      {
        id: "books-vs-2b",
        label: "Books vs GSTR-2B",
        leftLabel: "Books (Purchase Taxable)",
        rightLabel: "GSTR-2B Taxable",
        leftTotal: purchaseTaxable,
        rightTotal: gstr2bTaxable,
        metric: "Taxable Value",
        path: "/app/reports/books-vs-2b",
      },
      {
        id: "gstr2a-vs-gstr2b",
        label: "GSTR-2A vs GSTR-2B",
        leftLabel: "GSTR-2A Taxable",
        rightLabel: "GSTR-2B Taxable",
        leftTotal: gstr2aTaxable,
        rightTotal: gstr2bTaxable,
        metric: "Taxable Value",
        path: "/app/reports/gstr2a-vs-gstr2b",
      },
      {
        id: "books-vs-ais",
        label: "Books vs AIS",
        leftLabel: "Books (Sales + Purchase Total)",
        rightLabel: "AIS Total",
        leftTotal: aisBooksTotal,
        rightTotal: aisTotal,
        metric: "Amount",
        path: "/app/reports/books-vs-ais",
      },
      {
        id: "books-vs-ats-168",
        label: "Books vs ATS 168 / 26AS",
        leftLabel: "Books TDS",
        rightLabel: "26AS / ATS TDS",
        leftTotal: booksTds,
        rightTotal: ats168Tds,
        metric: "TDS",
        path: "/app/reports/books-vs-ats-168",
      },
    ];

    return defs.map((d) => ({
      ...d,
      status: statusOf(d.leftTotal, d.rightTotal, loading),
    }));
  }, [
    salesTotals,
    purchaseTotals,
    gstr1Taxable,
    gstr3bTaxable,
    gstr2aTaxable,
    gstr2aTax,
    gstr2bTaxable,
    aisBooksTotal,
    aisTotal,
    booksTds,
    ats168Tds,
    loading,
  ]);

  const equalCount = rows.filter((r) => r.status === "equal").length;
  const mismatchCount = rows.filter((r) => r.status === "mismatch").length;
  const missingCount = rows.filter((r) => r.status === "missing").length;

  // Soft pastel bg for every comparison row
  const rowTintById: Record<string, { light: string; dark: string }> = {
    "books-vs-gstr1": { light: "bg-sky-50", dark: "bg-sky-950/40" },
    "books-vs-gstr3b": { light: "bg-violet-50", dark: "bg-violet-950/40" },
    "gstr1-vs-gstr3b": { light: "bg-indigo-50", dark: "bg-indigo-950/40" },
    "books-vs-2a": { light: "bg-cyan-50", dark: "bg-cyan-950/40" },
    "books-vs-2b": { light: "bg-teal-50", dark: "bg-teal-950/40" },
    "gstr2a-vs-gstr2b": { light: "bg-blue-50", dark: "bg-blue-950/40" },
    "books-vs-ais": { light: "bg-rose-50", dark: "bg-rose-950/40" },
    "books-vs-ats-168": { light: "bg-orange-50", dark: "bg-orange-950/40" },
  };

  const statusOverlay = (status: CompareStatus) => {
    if (status === "equal") {
      return isDark ? "bg-emerald-500/15" : "bg-emerald-100/70";
    }
    if (status === "mismatch") {
      return isDark ? "bg-amber-500/15" : "bg-amber-100/70";
    }
    if (status === "missing") {
      return isDark ? "bg-slate-500/20" : "bg-slate-200/60";
    }
    return "";
  };

  const statusPill = (status: CompareStatus) => {
    if (status === "equal") {
      return isDark
        ? "bg-emerald-900/60 text-emerald-300 border border-emerald-700/50"
        : "bg-emerald-100 text-emerald-700 border border-emerald-200";
    }
    if (status === "mismatch") {
      return isDark
        ? "bg-amber-900/60 text-amber-300 border border-amber-700/50"
        : "bg-amber-100 text-amber-700 border border-amber-200";
    }
    if (status === "missing") {
      return isDark
        ? "bg-slate-700/70 text-slate-300 border border-slate-600"
        : "bg-slate-100 text-slate-600 border border-slate-200";
    }
    return isDark
      ? "bg-sky-900/50 text-sky-300 border border-sky-700/50"
      : "bg-sky-100 text-sky-700 border border-sky-200";
  };

  return (
    <div
      className={`pt-[56px] px-4 min-h-[calc(100vh-64px)] pb-12 ${
        isDark
          ? "bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950/40 text-white"
          : "bg-gradient-to-b from-sky-50 via-blue-50/60 to-indigo-50/40 text-gray-800"
      }`}
    >
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pt-3 pb-4 px-3 rounded-xl border ${
          isDark
            ? "bg-indigo-950/40 border-indigo-800/40"
            : "bg-indigo-50/80 border-indigo-100"
        }`}
      >
        <div className="flex items-center">
          <button
            onClick={() => navigate("/app/reports")}
            title="Back to Reports"
            className={`p-2 rounded-lg mr-3 transition-colors ${
              isDark
                ? "bg-sky-950/60 hover:bg-sky-900/70 text-sky-200 border border-sky-800/50"
                : "bg-sky-100 hover:bg-sky-200 text-sky-800 border border-sky-200"
            }`}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <ShieldCheck
                className="text-blue-600 dark:text-blue-400"
                size={28}
              />
              Books Status
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              All Books vs GSTR / AIS / 26AS totals in one place — compare Equal
              or Mismatch
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PeriodFilter
            theme={theme}
            fromDate={fromDate}
            toDate={toDate}
            onDateChange={(from, to) => {
              setFromDate(from);
              setToDate(to);
            }}
            dropdownAlign="responsive-right"
          />
          <button
            onClick={() => loadAll()}
            disabled={loading}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border ${
              isDark
                ? "bg-violet-950/50 border-violet-800/50 hover:bg-violet-900/50 text-violet-200"
                : "bg-violet-50 border-violet-200 hover:bg-violet-100 text-violet-800"
            }`}
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <RefreshCw size={16} />
            )}
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <div
          className={`rounded-lg border p-4 ${
            isDark
              ? "bg-emerald-950/50 border-emerald-800/50"
              : "bg-emerald-50 border-emerald-200"
          }`}
        >
          <div className="text-xs uppercase tracking-wide text-emerald-700/80 dark:text-emerald-300/80 mb-1">
            Equal
          </div>
          <div className="text-2xl font-semibold text-emerald-700 dark:text-emerald-300">
            {equalCount}
          </div>
        </div>
        <div
          className={`rounded-lg border p-4 ${
            isDark
              ? "bg-amber-950/50 border-amber-800/50"
              : "bg-amber-50 border-amber-200"
          }`}
        >
          <div className="text-xs uppercase tracking-wide text-amber-700/80 dark:text-amber-300/80 mb-1">
            Mismatch
          </div>
          <div className="text-2xl font-semibold text-amber-700 dark:text-amber-300">
            {mismatchCount}
          </div>
        </div>
        <div
          className={`rounded-lg border p-4 ${
            isDark
              ? "bg-slate-800/80 border-slate-600/50"
              : "bg-slate-100 border-slate-200"
          }`}
        >
          <div className="text-xs uppercase tracking-wide text-slate-600 dark:text-slate-300 mb-1">
            Data Missing
          </div>
          <div className="text-2xl font-semibold text-slate-600 dark:text-slate-300">
            {missingCount}
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-300 bg-red-50 text-red-700 dark:bg-red-950/40 dark:border-red-800 dark:text-red-300 px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div
        className={`rounded-lg border overflow-hidden ${
          isDark
            ? "bg-slate-800/60 border-slate-700"
            : "bg-white/70 border-sky-100 shadow-sm"
        }`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr
                className={
                  isDark
                    ? "bg-indigo-950/50 text-indigo-200"
                    : "bg-indigo-50 text-indigo-800"
                }
              >
                <th className="text-left font-semibold px-4 py-3">Comparison</th>
                <th className="text-left font-semibold px-4 py-3">Metric</th>
                <th className="text-right font-semibold px-4 py-3">Left Total</th>
                <th className="text-right font-semibold px-4 py-3">Right Total</th>
                <th className="text-right font-semibold px-4 py-3">Difference</th>
                <th className="text-center font-semibold px-4 py-3">Status</th>
                <th className="text-right font-semibold px-4 py-3">Detail</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const diff =
                  row.leftTotal !== null && row.rightTotal !== null
                    ? row.leftTotal - row.rightTotal
                    : null;
                const tint = rowTintById[row.id] || {
                  light: "bg-sky-50",
                  dark: "bg-sky-950/40",
                };
                const baseTint = isDark ? tint.dark : tint.light;
                return (
                  <tr
                    key={row.id}
                    className={`border-t ${
                      isDark ? "border-slate-700/50" : "border-white/90"
                    } ${baseTint} ${statusOverlay(row.status)}`}
                  >
                    <td className="px-4 py-3 font-medium">{row.label}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[11px] ${
                          isDark
                            ? "bg-white/5 text-gray-300"
                            : "bg-white/70 text-gray-600 border border-black/5"
                        }`}
                      >
                        {row.metric}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div
                        className={`inline-block rounded-md px-2.5 py-1 ${
                          isDark ? "bg-sky-900/35" : "bg-sky-100/80"
                        }`}
                      >
                        <div className="font-semibold tabular-nums">
                          {formatCurrency(row.leftTotal)}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          {row.leftLabel}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div
                        className={`inline-block rounded-md px-2.5 py-1 ${
                          isDark ? "bg-violet-900/35" : "bg-violet-100/80"
                        }`}
                      >
                        <div className="font-semibold tabular-nums">
                          {formatCurrency(row.rightTotal)}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          {row.rightLabel}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-md font-semibold tabular-nums ${
                          diff === null
                            ? isDark
                              ? "bg-slate-700/50 text-gray-400"
                              : "bg-slate-100 text-gray-400"
                            : Math.abs(diff) <= TOLERANCE
                            ? isDark
                              ? "bg-emerald-900/50 text-emerald-300"
                              : "bg-emerald-100 text-emerald-700"
                            : isDark
                            ? "bg-amber-900/50 text-amber-300"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {formatCurrency(diff)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {row.status === "loading" && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs ${statusPill(
                            "loading"
                          )}`}
                        >
                          <Loader2 size={14} className="animate-spin" />
                          Loading
                        </span>
                      )}
                      {row.status === "equal" && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${statusPill(
                            "equal"
                          )}`}
                        >
                          <CheckCircle2 size={14} />
                          Equal
                        </span>
                      )}
                      {row.status === "mismatch" && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${statusPill(
                            "mismatch"
                          )}`}
                        >
                          <AlertTriangle size={14} />
                          Not Equal
                        </span>
                      )}
                      {row.status === "missing" && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs ${statusPill(
                            "missing"
                          )}`}
                        >
                          Import pending
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => navigate(row.path)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium ${
                          isDark
                            ? "bg-blue-900/50 text-blue-200 hover:bg-blue-800/60 border border-blue-700/40"
                            : "bg-blue-100 text-blue-700 hover:bg-blue-200 border border-blue-200"
                        }`}
                      >
                        Open
                        <ArrowRight size={12} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        Totals use the same sources as the individual reports. Import GSTR / AIS /
        26AS data if a row shows &quot;Import / data pending&quot;. Difference within ₹1
        is treated as Equal.
      </p>
    </div>
  );
};

export default BooksComparisonSummary;
