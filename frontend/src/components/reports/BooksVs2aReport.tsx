import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useAppContext } from "../../context/AppContext";
import { useCompany } from "../../context/CompanyContext";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Upload,
  Calendar,
  Search,
  RefreshCw,
  AlertCircle,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Trash2,
} from "lucide-react";
import Swal from "sweetalert2";
import { getReportData, clearReportData, type StoredReportData } from "../../services/reportImportService";
import {
  fetchLatestGstr2aFromDatabase,
  listGstr2aImports,
  deleteGstr2aFromDatabase,
  type ParsedGstr2aData,
} from "../../services/gstr2aImportService";
import { isDateInRange } from "./gst-scanner/GstJsonScanner";
import MonthWiseSummary, { useMonthDrill, MonthDrillScope,
  GST_MONTH_COLUMNS,
  VALUE_TAX_COLUMNS,
} from "./MonthWiseSummary";

export interface BookPurchaseRecord {
  id: string;
  date: string;
  invoiceNumber: string;
  value: number;
  tax: number;
  igst?: number;
  cgst?: number;
  sgst?: number;
  total: number;
  partyName?: string;
  partyGSTIN?: string;
}

const BooksVs2aReport: React.FC = () => {
  const { theme } = useAppContext();
  const { companyInfo, activeCompanyId } = useCompany();
  const navigate = useNavigate();

  // Stored / Imported GSTR-2A Data
  const [reportData, setReportData] = useState<StoredReportData | null>(null);

  // Books Purchase Data
  const [booksPurchases, setBooksPurchases] = useState<BookPurchaseRecord[]>([]);
  const [isLoadingBooks, setIsLoadingBooks] = useState(true);
  const [booksError, setBooksError] = useState<string | null>(null);

  // Current Month & Financial Year defaults
  const initialPeriod = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const monthIdx = now.getMonth();
    const monthNames = [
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
    const name = monthNames[monthIdx];
    const mm = String(monthIdx + 1).padStart(2, "0");
    const lastDay = new Date(year, monthIdx + 1, 0).getDate();
    const dd = String(lastDay).padStart(2, "0");
    const fyStart = monthIdx >= 3 ? year : year - 1;
    return {
      name,
      preset: `month-${name.toLowerCase()}`,
      from: `${year}-${mm}-01`,
      to: `${year}-${mm}-${dd}`,
      fyStart,
    };
  }, []);

  // Filter States (default to current month)
  const [searchTerm, setSearchTerm] = useState("");
  const [periodPreset, setPeriodPreset] = useState<string>("all");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const drill = useMonthDrill(`${fromDate}|${toDate}`);
  const { inMonth } = drill;
  const [selectedQuarter, setSelectedQuarter] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [isQuarterOpen, setIsQuarterOpen] = useState(false);
  const [isMonthOpen, setIsMonthOpen] = useState(false);
  const quarterRef = useRef<HTMLDivElement>(null);
  const monthRef = useRef<HTMLDivElement>(null);
  const [fyYear, setFyYear] = useState<number>(initialPeriod.fyStart);

  // Click outside and ESC key listener for Quarter dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (quarterRef.current && !quarterRef.current.contains(e.target as Node)) {
        setIsQuarterOpen(false);
      }
      if (monthRef.current && !monthRef.current.contains(e.target as Node)) {
        setIsMonthOpen(false);
      }
      if (monthRef.current && !monthRef.current.contains(e.target as Node)) {
        setIsMonthOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsQuarterOpen(false);
        setIsMonthOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // 4 Quarters definition for selected FY
  const quartersList = useMemo(() => {
    const nextYear = fyYear + 1;
    return [
      { id: "Q1", label: "Q1 (Apr - Jun)", monthsLabel: "Apr – Jun", from: `${fyYear}-04-01`, to: `${fyYear}-06-30` },
      { id: "Q2", label: "Q2 (Jul - Sep)", monthsLabel: "Jul – Sep", from: `${fyYear}-07-01`, to: `${fyYear}-09-30` },
      { id: "Q3", label: "Q3 (Oct - Dec)", monthsLabel: "Oct – Dec", from: `${fyYear}-10-01`, to: `${fyYear}-12-31` },
      { id: "Q4", label: "Q4 (Jan - Mar)", monthsLabel: "Jan – Mar", from: `${nextYear}-01-01`, to: `${nextYear}-03-31` },
    ];
  }, [fyYear]);

  // 12 FY Months definition (April to March) for selected FY
  const monthsList = useMemo(() => {
    const nextYear = fyYear + 1;
    const defs = [
      { name: "April", short: "Apr", mNum: 4, year: fyYear },
      { name: "May", short: "May", mNum: 5, year: fyYear },
      { name: "June", short: "Jun", mNum: 6, year: fyYear },
      { name: "July", short: "Jul", mNum: 7, year: fyYear },
      { name: "August", short: "Aug", mNum: 8, year: fyYear },
      { name: "September", short: "Sep", mNum: 9, year: fyYear },
      { name: "October", short: "Oct", mNum: 10, year: fyYear },
      { name: "November", short: "Nov", mNum: 11, year: fyYear },
      { name: "December", short: "Dec", mNum: 12, year: fyYear },
      { name: "January", short: "Jan", mNum: 1, year: nextYear },
      { name: "February", short: "Feb", mNum: 2, year: nextYear },
      { name: "March", short: "Mar", mNum: 3, year: nextYear },
    ];
    return defs.map((d) => {
      const lastDay = new Date(d.year, d.mNum, 0).getDate();
      const mm = String(d.mNum).padStart(2, "0");
      const dd = String(lastDay).padStart(2, "0");
      return { name: d.name, short: d.short, from: `${d.year}-${mm}-01`, to: `${d.year}-${mm}-${dd}`, year: d.year };
    });
  }, [fyYear]);

  const handleSelectQuarter = (quarterId: string) => {
    const q = quartersList.find((x) => x.id === quarterId);
    if (!q) return;
    setSelectedQuarter(quarterId);
    setSelectedMonth("");
    setPeriodPreset(`quarter-${quarterId.toLowerCase()}`);
    setFromDate(q.from);
    setToDate(q.to);
    setIsQuarterOpen(false);
  };

  const handleSelectMonth = (monthName: string) => {
    const m = monthsList.find((x) => x.name.toLowerCase() === monthName.toLowerCase());
    if (!m) return;
    setSelectedMonth(m.name);
    setSelectedQuarter("");
    setPeriodPreset(`month-${m.name.toLowerCase()}`);
    setFromDate(m.from);
    setToDate(m.to);
    setIsQuarterOpen(false);
    setIsMonthOpen(false);
  };

  const handleFyYearChange = (newYear: number) => {
    setFyYear(newYear);
    const nextYear = newYear + 1;
    if (selectedQuarter) {
      const qDates: Record<string, { from: string; to: string }> = {
        Q1: { from: `${newYear}-04-01`, to: `${newYear}-06-30` },
        Q2: { from: `${newYear}-07-01`, to: `${newYear}-09-30` },
        Q3: { from: `${newYear}-10-01`, to: `${newYear}-12-31` },
        Q4: { from: `${nextYear}-01-01`, to: `${nextYear}-03-31` },
      };
      const range = qDates[selectedQuarter];
      if (range) {
        setFromDate(range.from);
        setToDate(range.to);
      }
    } else if (selectedMonth) {
      const mDefs: Record<string, { mNum: number; yr: number }> = {
        April: { mNum: 4, yr: newYear },
        May: { mNum: 5, yr: newYear },
        June: { mNum: 6, yr: newYear },
        July: { mNum: 7, yr: newYear },
        August: { mNum: 8, yr: newYear },
        September: { mNum: 9, yr: newYear },
        October: { mNum: 10, yr: newYear },
        November: { mNum: 11, yr: newYear },
        December: { mNum: 12, yr: newYear },
        January: { mNum: 1, yr: nextYear },
        February: { mNum: 2, yr: nextYear },
        March: { mNum: 3, yr: nextYear },
      };
      const def = mDefs[selectedMonth];
      if (def) {
        const lastDay = new Date(def.yr, def.mNum, 0).getDate();
        const mm = String(def.mNum).padStart(2, "0");
        const dd = String(lastDay).padStart(2, "0");
        setFromDate(`${def.yr}-${mm}-01`);
        setToDate(`${def.yr}-${mm}-${dd}`);
      }
    } else if (periodPreset === "this-fy") {
      setFromDate(`${newYear}-04-01`);
      setToDate(`${newYear + 1}-03-31`);
    }
  };

  // Helpers
  const formatCurrency = (val: number | string | undefined | null): string => {
    const num = typeof val === "number" ? val : parseFloat(String(val || 0));
    if (isNaN(num)) return "₹0.00";
    return `₹${num.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const getPresetRange = (preset: string): { from: string; to: string } => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const fmt = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };

    if (preset === "this-month") {
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 0);
      return { from: fmt(start), to: fmt(end) };
    }
    if (preset === "last-month") {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      return { from: fmt(start), to: fmt(end) };
    }
    if (preset === "this-quarter") {
      let startMonth = 0;
      if (month >= 3 && month <= 5) startMonth = 3;
      else if (month >= 6 && month <= 8) startMonth = 6;
      else if (month >= 9 && month <= 11) startMonth = 9;
      else startMonth = 0;
      const start = new Date(year, startMonth, 1);
      const end = new Date(year, startMonth + 3, 0);
      return { from: fmt(start), to: fmt(end) };
    }
    if (preset === "this-fy") {
      const fyStart = month >= 3 ? year : year - 1;
      return {
        from: `${fyStart}-04-01`,
        to: `${fyStart + 1}-03-31`,
      };
    }
    return { from: "", to: "" };
  };

  // Load imported GSTR-2A comparison data (from DB gstr2a_* tables, with local fallback)
  const [dbGstr2aData, setDbGstr2aData] = useState<ParsedGstr2aData | null>(null);

  const fetchGstr2aFromDb = useCallback(async () => {
    const companyId =
      activeCompanyId || companyInfo?.id || localStorage.getItem("company_id");
    if (!companyId) return;
    try {
      const latest = await fetchLatestGstr2aFromDatabase(companyId);
      setDbGstr2aData(latest);
    } catch (err) {
      console.error("Error fetching persisted GSTR-2A:", err);
    }
  }, [activeCompanyId, companyInfo]);

  const [isDeleting2a, setIsDeleting2a] = useState(false);

  const handleDeleteGstr2a = async () => {
    const companyId =
      activeCompanyId || companyInfo?.id || localStorage.getItem("company_id");
    if (!companyId || isDeleting2a) return;
    try {
      const imports = await listGstr2aImports(companyId);
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
      ];
      const inputOptions: Record<string, string> = {};
      imports.forEach((imp) => {
        const fp = String(imp.return_period || "");
        if (!fp) return;
        const m = /^\d{6}$/.test(fp) ? Number(fp.slice(0, 2)) : 0;
        inputOptions[fp] =
          m >= 1 && m <= 12 ? `${monthNames[m - 1]} ${fp.slice(2)}` : fp;
      });
      inputOptions.ALL = "All Months";

      const confirm = await Swal.fire({
        title: "Delete GSTR-2A Data",
        text: "Select which month's GSTR-2A data to delete:",
        icon: "warning",
        input: "select",
        inputOptions,
        showCancelButton: true,
        confirmButtonColor: "#dc2626",
        confirmButtonText: "Yes, Delete",
        cancelButtonText: "Cancel",
      });
      if (!confirm.isConfirmed || !confirm.value) return;
      const selected = String(confirm.value);
      setIsDeleting2a(true);
      await deleteGstr2aFromDatabase(companyId, selected);
      if (selected === "ALL") {
        clearReportData("books-vs-2a", String(companyId));
        setReportData(null);
      }
      await fetchGstr2aFromDb();
      Swal.fire({
        icon: "success",
        title: "Deleted",
        text:
          selected === "ALL"
            ? "All GSTR-2A data deleted successfully."
            : `${inputOptions[selected] || selected} GSTR-2A data deleted successfully.`,
      });
    } catch (err: any) {
      console.error("Error deleting GSTR-2A data:", err);
      Swal.fire({
        icon: "error",
        title: "Delete Failed",
        text: err?.response?.data?.message || err?.response?.data?.error || "Failed to delete GSTR-2A data",
      });
    } finally {
      setIsDeleting2a(false);
    }
  };

  useEffect(() => {
    const data = getReportData("books-vs-2a");
    setReportData(data);
    fetchGstr2aFromDb();
  }, [fetchGstr2aFromDb]);

  // Fetch actual Books Purchase records from backend API
  const fetchBooksPurchases = useCallback(
    async (from?: string, to?: string) => {
      setIsLoadingBooks(true);
      setBooksError(null);
      try {
        const companyId =
          activeCompanyId ||
          companyInfo?.id ||
          localStorage.getItem("company_id") ||
          "1";
        const ownerType = localStorage.getItem("supplier") || "employee";
        const ownerId =
          localStorage.getItem(
            ownerType === "employee" ? "employee_id" : "user_id"
          ) || "1";

        const apiBase = import.meta.env.VITE_API_URL || "";
        let url = `${apiBase}/api/purchase-report?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`;
        if (from && to) {
          url += `&from_date=${from}&to_date=${to}`;
        }

        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`Failed to load purchase records (${res.status})`);
        }
        const json = await res.json();
        const rows = Array.isArray(json)
          ? json
          : Array.isArray(json?.data)
          ? json.data
          : [];

        const records: BookPurchaseRecord[] = rows.map((r: any) => {
          const taxable = Number(r.taxableAmount ?? r.subtotal ?? 0);
          const cgst = Number(r.cgstAmount ?? r.cgstTotal ?? 0);
          const sgst = Number(r.sgstAmount ?? r.sgstTotal ?? 0);
          const igst = Number(r.igstAmount ?? r.igstTotal ?? 0);
          const tax = cgst + sgst + igst || Number(r.taxAmount ?? 0);
          const total = Number(r.total ?? r.netAmount ?? taxable + tax);

          return {
            id: String(r.id || r.voucherNo || Math.random()),
            date: r.date ? String(r.date) : "",
            invoiceNumber:
              r.voucherNo || r.number || r.bill_no || r.referenceNo || "-",
            value: taxable,
            tax: tax,
            igst,
            cgst,
            sgst,
            total: total,
            partyName: r.partyName || "",
            partyGSTIN: r.partyGSTIN || "",
          };
        });

        setBooksPurchases(records);
      } catch (err: any) {
        console.error("Books purchase fetch error:", err);
        setBooksError(err.message || "Failed to load purchase records from Books");
      } finally {
        setIsLoadingBooks(false);
      }
    },
    [activeCompanyId, companyInfo]
  );

  useEffect(() => {
    fetchBooksPurchases(fromDate, toDate);
  }, [fetchBooksPurchases, fromDate, toDate]);

  const handlePresetChange = (preset: string) => {
    drill.setMonth(null);
    setSelectedQuarter("");
    setSelectedMonth("");
    setIsQuarterOpen(false);
    setPeriodPreset(preset);
    if (preset === "all") {
      setFromDate("");
      setToDate("");
    } else {
      const range = getPresetRange(preset);
      setFromDate(range.from);
      setToDate(range.to);
    }
  };

  // Merge Books data
  const effectiveBooksRecords = useMemo<BookPurchaseRecord[]>(() => {
    if (booksPurchases.length > 0) {
      return booksPurchases;
    }
    if (reportData?.rows && reportData.rows.length > 0) {
      const imported = reportData.rows
        .filter(
          (r) =>
            r["Book Invoice No"] ||
            r.bookInvoiceNo ||
            r["Book Taxable Value"] ||
            r.bookTaxable
        )
        .map((r, i) => {
          const val =
            parseFloat(r["Book Taxable Value"] || r.bookTaxable || 0) || 0;
          const tax =
            parseFloat(r["Book Tax Amount"] || r.bookTaxAmount || 0) || 0;
          return {
            id: `import-${i}`,
            date: r["Invoice Date"] || r.invoiceDate || "",
            invoiceNumber: r["Book Invoice No"] || r.bookInvoiceNo || "-",
            value: val,
            tax: tax,
            total: val + tax,
            partyName: r["Supplier Name"] || r.supplierName || "",
            partyGSTIN: r["Supplier GSTIN"] || r.supplierGstin || "",
          };
        });
      if (imported.length > 0) return imported;
    }
    return [];
  }, [booksPurchases, reportData]);

  // Filter Books by date range & search term
  const filteredBooksRecords = useMemo(() => {
    let list = effectiveBooksRecords;
    list = list.filter((r) => inMonth(r.date));
    if (fromDate || toDate) {
      list = list.filter((r) => isDateInRange(r.date, fromDate, toDate));
    }
    if (!searchTerm.trim()) return list;
    const term = searchTerm.toLowerCase();
    return list.filter(
      (r) =>
        r.invoiceNumber.toLowerCase().includes(term) ||
        r.date.toLowerCase().includes(term) ||
        (r.partyName && r.partyName.toLowerCase().includes(term)) ||
        (r.partyGSTIN && r.partyGSTIN.toLowerCase().includes(term)) ||
        r.value.toString().includes(term) ||
        r.tax.toString().includes(term) ||
        r.total.toString().includes(term)
    );
  }, [effectiveBooksRecords, fromDate, toDate, searchTerm, inMonth]);

  // Books totals
  const totalBookValue = useMemo(
    () => filteredBooksRecords.reduce((acc, r) => acc + r.value, 0),
    [filteredBooksRecords]
  );
  const totalBookTax = useMemo(
    () => filteredBooksRecords.reduce((acc, r) => acc + r.tax, 0),
    [filteredBooksRecords]
  );
  const totalBookTotal = useMemo(
    () => filteredBooksRecords.reduce((acc, r) => acc + r.total, 0),
    [filteredBooksRecords]
  );

  // GSTR-2A rows (prefer DB gstr2a_* tables, fallback to local reportData)
  const gstr2aRows = useMemo<Record<string, any>[]>(() => {
    if (dbGstr2aData) {
      const b2b = (dbGstr2aData.b2bInvoices || []).map((r) => {
        const tax = (r.camt || 0) + (r.samt || 0) + (r.iamt || 0) + (r.csamt || 0);
        return {
          "Supplier GSTIN": r.ctin,
          "Supplier Name": r.trdnm,
          "2A Invoice No": r.inum,
          "Invoice Date": r.idt,
          "2A Taxable Value": r.txval,
          "2A Tax Amount": tax,
          invoiceTotal: r.val,
          igst: r.iamt || 0,
          cgst: r.camt || 0,
          sgst: r.samt || 0,
        };
      });
      const cdnr = (dbGstr2aData.cdnrNotes || []).map((r) => {
        const tax = (r.camt || 0) + (r.samt || 0) + (r.iamt || 0) + (r.csamt || 0);
        return {
          "Supplier GSTIN": r.ctin,
          "Supplier Name": r.trdnm,
          "2A Invoice No": r.ntnum,
          "Invoice Date": r.dt,
          tag: String(r.typ || "C").toUpperCase().startsWith("D") ? "Debit Note" : "Credit Note",
          "2A Taxable Value": r.txval,
          "2A Tax Amount": tax,
          invoiceTotal: r.val,
          igst: r.iamt || 0,
          cgst: r.camt || 0,
          sgst: r.samt || 0,
        };
      });
      return [...b2b, ...cdnr];
    }
    return reportData?.rows || [];
  }, [dbGstr2aData, reportData]);

  const filteredGstr2aRows = useMemo(() => {
    let list = gstr2aRows;
    list = list.filter((r) => inMonth(r["Invoice Date"] || r.invoiceDate));
    if (fromDate || toDate) {
      list = list.filter((r) =>
        isDateInRange(r["Invoice Date"] || r.invoiceDate, fromDate, toDate)
      );
    }
    if (!searchTerm.trim()) return list;
    const term = searchTerm.toLowerCase();
    return list.filter((r) =>
      JSON.stringify(r).toLowerCase().includes(term)
    );
  }, [gstr2aRows, fromDate, toDate, searchTerm, inMonth]);

  const total2aTaxable = useMemo(
    () =>
      filteredGstr2aRows.reduce(
        (acc, r) =>
          acc +
          (parseFloat(r["2A Taxable Value"] || r.twoATaxable || 0) || 0),
        0
      ),
    [filteredGstr2aRows]
  );

  const total2aTax = useMemo(
    () =>
      filteredGstr2aRows.reduce(
        (acc, r) =>
          acc +
          (parseFloat(r["2A Tax Amount"] || r.twoATax || 0) || 0),
        0
      ),
    [filteredGstr2aRows]
  );

  const taxVariance = totalBookTax - total2aTax;
  const isReconciled =
    Math.abs(taxVariance) < 0.01 &&
    filteredBooksRecords.length > 0 &&
    filteredGstr2aRows.length > 0;

  return (
    <div
      className={`pt-[56px] px-4 min-h-[calc(100vh-64px)] pb-12 ${
        theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-800"
      }`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pt-2 border-b border-gray-200 dark:border-gray-800 pb-4">
        <div className="flex items-center">
          <button
            onClick={() => navigate("/app/reports")}
            title="Back to Reports"
            className={`p-2 rounded-lg mr-3 transition-colors ${
              theme === "dark"
                ? "bg-gray-800 hover:bg-gray-700 text-white border border-gray-700"
                : "bg-white hover:bg-gray-100 text-gray-700 border shadow-sm"
            }`}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BookOpen className="text-teal-600 dark:text-teal-400" size={28} />
              Books vs GSTR-2A Report
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Purchase Register (Books) vs GSTR-2A Auto-Drafted ITC Matching (50% - 50% Split Partition)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              fetchBooksPurchases(fromDate, toDate);
              fetchGstr2aFromDb();
            }}
            title="Refresh Books & GSTR-2A Data"
            className={`p-2 rounded-lg border transition-colors flex items-center gap-1.5 text-sm ${
              theme === "dark"
                ? "bg-gray-800 hover:bg-gray-700 text-gray-200 border-gray-700"
                : "bg-white hover:bg-gray-100 text-gray-700 border-gray-300 shadow-sm"
            }`}
          >
            <RefreshCw size={16} className={isLoadingBooks ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            onClick={() => navigate("/app/vouchers/import/books-vs-2a")}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors flex items-center gap-2"
          >
            <Upload size={16} />
            Import / Update GSTR-2A
          </button>
          {(dbGstr2aData || reportData) && (
            <button
              onClick={handleDeleteGstr2a}
              disabled={isDeleting2a}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg shadow-sm transition-colors flex items-center gap-2"
            >
              <Trash2 size={16} />
              {isDeleting2a ? "Deleting..." : "Delete GSTR-2A"}
            </button>
          )}
        </div>
      </div>

      {/* Reporting Period & Filter Bar */}
      <div
        className={`p-4 rounded-xl border mb-6 flex flex-col gap-3 ${
          theme === "dark" ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200 shadow-sm"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 flex items-center gap-1 mr-1">
              <Calendar size={14} /> Period:
            </span>

            {/* All Records */}
            <button
              onClick={() => handlePresetChange("all")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                periodPreset === "all"
                  ? "bg-blue-600 text-white shadow-xs"
                  : theme === "dark"
                  ? "bg-gray-700 hover:bg-gray-600 text-gray-300"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-700"
              }`}
            >
              All Records
            </button>

            {/* Quarter Dropdown (4 Quarters) */}
            <div className="relative" ref={quarterRef}>
              <button
                type="button"
                onClick={() => {
                  setIsQuarterOpen((prev) => !prev);
                  setIsMonthOpen(false);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                  periodPreset.startsWith("quarter-")
                    ? "bg-blue-600 text-white shadow-xs"
                    : theme === "dark"
                    ? "bg-gray-700 hover:bg-gray-600 text-gray-300"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                }`}
              >
                <span>{selectedQuarter ? `Quarter: ${selectedQuarter}` : "Quarter"}</span>
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-200 ${isQuarterOpen ? "rotate-180" : ""}`}
                />
              </button>

              {isQuarterOpen && (
                <div
                  className={`absolute left-0 top-full mt-1.5 w-64 rounded-xl shadow-xl border p-2.5 z-40 animate-in fade-in-50 zoom-in-95 ${
                    theme === "dark"
                      ? "bg-gray-800 border-gray-700 text-gray-200"
                      : "bg-white border-gray-200 text-gray-800"
                  }`}
                >
                  <div className="flex items-center justify-between px-1 py-1 mb-2 border-b border-gray-200 dark:border-gray-700 text-xs">
                    <span className="font-semibold text-gray-600 dark:text-gray-300">Select Quarter</span>
                    <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded-md">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFyYearChange(fyYear - 1);
                        }}
                        className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        title="Previous FY"
                      >
                        <ChevronLeft size={11} />
                      </button>
                      <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                        FY {fyYear}-{String(fyYear + 1).slice(2)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFyYearChange(fyYear + 1);
                        }}
                        className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        title="Next FY"
                      >
                        <ChevronRight size={11} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {quartersList.map((q) => {
                      const isSelected = selectedQuarter === q.id;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => handleSelectQuarter(q.id)}
                          className={`p-2 rounded-lg text-left transition-all flex flex-col justify-between ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-xs"
                              : theme === "dark"
                              ? "bg-gray-700 hover:bg-gray-600 text-gray-200"
                              : "bg-gray-50 hover:bg-gray-100 text-gray-800 border border-gray-200/60"
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-bold text-xs">{q.id}</span>
                            {isSelected && <Check size={12} className="stroke-[3]" />}
                          </div>
                          <span className={`text-[10px] mt-0.5 ${isSelected ? "text-blue-100" : "text-gray-500 dark:text-gray-400"}`}>
                            {q.monthsLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Month Dropdown (Apr - Mar) */}
            <div className="relative" ref={monthRef}>
              <button
                type="button"
                onClick={() => {
                  setIsMonthOpen((prev) => !prev);
                  setIsQuarterOpen(false);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 ${
                  periodPreset.startsWith("month-") || selectedMonth
                    ? "bg-blue-600 text-white shadow-xs"
                    : theme === "dark"
                    ? "bg-gray-700 hover:bg-gray-600 text-gray-300"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                }`}
              >
                <span>{selectedMonth ? `Month: ${selectedMonth}` : "Month"}</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${
                    isMonthOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isMonthOpen && (
                <div
                  className={`absolute left-0 top-full mt-1.5 w-72 rounded-xl shadow-xl border p-2.5 z-50 ${
                    theme === "dark"
                      ? "bg-gray-800 border-gray-700 text-gray-200"
                      : "bg-white border-gray-200 text-gray-800"
                  }`}
                >
                  <div className="flex items-center justify-between px-1 py-1 mb-2 border-b border-gray-200 dark:border-gray-700 text-xs">
                    <span className="font-semibold text-gray-600 dark:text-gray-300">
                      Select Month (Apr – Mar)
                    </span>
                    <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded-md">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFyYearChange(fyYear - 1);
                        }}
                        className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        title="Previous FY"
                      >
                        <ChevronLeft size={12} />
                      </button>
                      <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                        FY {fyYear}-{String(fyYear + 1).slice(2)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFyYearChange(fyYear + 1);
                        }}
                        className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        title="Next FY"
                      >
                        <ChevronRight size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {monthsList.map((m) => {
                      const isSelected = selectedMonth === m.name;
                      return (
                        <button
                          key={m.name}
                          type="button"
                          onClick={() => handleSelectMonth(m.name)}
                          className={`px-2 py-1.5 rounded-lg text-center transition-all ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-xs font-bold"
                              : theme === "dark"
                              ? "bg-gray-700 hover:bg-gray-600 text-gray-200 font-medium"
                              : "bg-gray-50 hover:bg-gray-100 text-gray-800 border border-gray-200/60 font-medium"
                          }`}
                        >
                          <div className="text-xs">{m.name}</div>
                          <div
                            className={`text-[9px] ${
                              isSelected ? "text-blue-100" : "text-gray-400"
                            }`}
                          >
                            {m.year}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* FY Year Switcher */}
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-md">
              <button
                type="button"
                onClick={() => handleFyYearChange(fyYear - 1)}
                className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                title="Previous FY"
              >
                <ChevronLeft size={12} />
              </button>
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400 px-0.5">
                FY {fyYear}-{String(fyYear + 1).slice(2)}
              </span>
              <button
                type="button"
                onClick={() => handleFyYearChange(fyYear + 1)}
                className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                title="Next FY"
              >
                <ChevronRight size={12} />
              </button>
            </div>
          </div>

          {/* Date Pickers & Search */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-gray-500">From:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setSelectedQuarter("");
                  setSelectedMonth("");
                  setPeriodPreset("custom");
                }}
                className="px-2 py-1 border border-gray-300 dark:border-gray-700 rounded text-xs bg-white dark:bg-gray-900"
              />
              <span className="text-gray-500">To:</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setSelectedQuarter("");
                  setSelectedMonth("");
                  setPeriodPreset("custom");
                }}
                className="px-2 py-1 border border-gray-300 dark:border-gray-700 rounded text-xs bg-white dark:bg-gray-900"
              />
            </div>

            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search invoice, supplier, amount..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg text-xs bg-white dark:bg-gray-900 w-56 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 50% - 50% Summary Header Partition */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Left Partition (50%): Books Summary */}
        <div
          className={`p-5 rounded-xl border relative overflow-hidden ${
            theme === "dark"
              ? "bg-gradient-to-r from-blue-950/40 to-gray-800 border-blue-900/60"
              : "bg-gradient-to-r from-blue-50 to-white border-blue-200 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950">
              Left Partition (50%)
            </span>
            <span className="text-xs font-semibold text-gray-500">
              {filteredBooksRecords.length} Purchase Records
            </span>
          </div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            📘 Books Purchase Register
          </h3>
          <div className="text-3xl font-extrabold text-blue-600 dark:text-blue-400 mt-2">
            {formatCurrency(totalBookValue)}
          </div>
          <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mt-2">
            <span>ITC / Tax: <strong>{formatCurrency(totalBookTax)}</strong></span>
            <span>•</span>
            <span>Total: <strong>{formatCurrency(totalBookTotal)}</strong></span>
          </div>
        </div>

        {/* Right Partition (50%): GSTR-2A Summary */}
        <div
          className={`p-5 rounded-xl border relative overflow-hidden ${
            theme === "dark"
              ? "bg-gradient-to-r from-teal-950/40 to-gray-800 border-teal-900/60"
              : "bg-gradient-to-r from-teal-50 to-white border-teal-200 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950">
              Right Partition (50%)
            </span>
            <span className="text-xs font-semibold text-gray-500">
              {filteredGstr2aRows.length} GSTR-2A Entries
            </span>
          </div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            📊 GSTR-2A Statement
          </h3>
          <div className="text-3xl font-extrabold text-teal-600 dark:text-teal-400 mt-2">
            {formatCurrency(total2aTaxable)}
          </div>
          <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mt-2">
            <span>ITC / Tax: <strong>{formatCurrency(total2aTax)}</strong></span>
            <span>•</span>
            <span>
              ITC Variance:{" "}
              <strong
                className={
                  Math.abs(taxVariance) < 0.01
                    ? "text-green-600"
                    : "text-amber-600"
                }
              >
                {formatCurrency(taxVariance)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Variance Alert Banner */}
      {filteredGstr2aRows.length > 0 && filteredBooksRecords.length > 0 && (
        <div
          className={`p-3.5 rounded-lg mb-6 border flex items-center justify-between text-xs ${
            isReconciled
              ? "bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800 text-green-800 dark:text-green-300"
              : "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {isReconciled ? (
              <CheckCircle2 size={18} className="text-green-600" />
            ) : (
              <AlertTriangle size={18} className="text-amber-600" />
            )}
            <span>
              <strong>ITC Reconciliation:</strong>{" "}
              {isReconciled
                ? "Books Purchase ITC matches GSTR-2A statement."
                : `ITC Variance of ${formatCurrency(Math.abs(taxVariance))} detected between Books (${formatCurrency(totalBookTax)}) and GSTR-2A (${formatCurrency(total2aTax)}).`}
            </span>
          </div>
          <span className="font-semibold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded bg-white/60 dark:bg-gray-800">
            {isReconciled ? "Matched" : "Variance Detected"}
          </span>
        </div>
      )}

      {/* 50% - 50% Split Content Partition */}
      <MonthDrillScope drill={drill}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Partition Table (50%): Books Side */}
        <div
          className={`border rounded-xl overflow-hidden flex flex-col ${
            theme === "dark"
              ? "bg-gray-800 border-gray-700"
              : "bg-white border-gray-200 shadow-sm"
          }`}
        >
          <div className="p-3.5 bg-blue-50 dark:bg-blue-950/50 border-b border-blue-200 dark:border-blue-900 flex items-center justify-between">
            <span className="font-bold text-sm text-blue-900 dark:text-blue-200 flex items-center gap-2">
              📘 Books Purchase Records (50% Partition)
            </span>
            <span className="text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 rounded">
              {filteredBooksRecords.length}{" "}
              {filteredBooksRecords.length === 1 ? "Record" : "Records"}
            </span>
          </div>

          <div className="overflow-x-auto flex-1 min-h-[320px]">
            {isLoadingBooks ? (
              <div className="flex flex-col items-center justify-center p-16 text-gray-500">
                <Loader2 className="animate-spin mb-2 text-blue-600" size={32} />
                <p className="text-sm font-medium">Loading purchase records from Books...</p>
              </div>
            ) : booksError ? (
              <div className="p-10 text-center">
                <div className="inline-flex p-3 rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 mb-3">
                  <AlertCircle size={24} />
                </div>
                <p className="text-sm font-semibold text-red-600 dark:text-red-400 mb-2">
                  {booksError}
                </p>
                <button
                  onClick={() => fetchBooksPurchases(fromDate, toDate)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <RefreshCw size={12} />
                  Retry
                </button>
              </div>
            ) : !drill.month && filteredBooksRecords.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-16 text-gray-500 text-center">
                <FileText className="mb-2 text-gray-400" size={36} />
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  No purchase records found in Books
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {searchTerm || fromDate || toDate
                    ? "Try adjusting your filters or date range"
                    : "No purchase vouchers recorded in the accounting books"}
                </p>
              </div>
            ) : (
              <MonthWiseSummary
                detailLabel="Invoice / Supplier"
                columns={
                  filteredBooksRecords.some((r) => r.igst !== undefined)
                    ? GST_MONTH_COLUMNS
                    : VALUE_TAX_COLUMNS
                }
                entries={filteredBooksRecords.map((r) => ({
                  date: r.date,
                  ref: r.invoiceNumber,
                  party: r.partyName,
                  partyId: r.partyGSTIN,
                  total: r.total,
                  value: r.value,
                  tax: r.tax,
                  igst: r.igst,
                  cgst: r.cgst,
                  sgst: r.sgst,
                }))}
              />
            )}
          </div>
        </div>

        {/* Right Partition Table (50%): GSTR-2A Side */}
        <div
          className={`border rounded-xl overflow-hidden flex flex-col ${
            theme === "dark"
              ? "bg-gray-800 border-gray-700"
              : "bg-white border-gray-200 shadow-sm"
          }`}
        >
          <div className="p-3.5 bg-teal-50 dark:bg-teal-950/50 border-b border-teal-200 dark:border-teal-900 flex items-center justify-between">
            <span className="font-bold text-sm text-teal-900 dark:text-teal-200 flex items-center gap-2">
              📊 GSTR-2A Statement (50% Partition)
            </span>
            <span className="text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-100 dark:bg-teal-900/60 px-2 py-0.5 rounded">
              {filteredGstr2aRows.length}{" "}
              {filteredGstr2aRows.length === 1 ? "Invoice" : "Invoices"}
            </span>
          </div>

          <div className="overflow-x-auto flex-1 min-h-[320px]">
            {(drill.month ? gstr2aRows : filteredGstr2aRows).length === 0 ? (
              <div className="flex flex-col items-center justify-center p-16 text-gray-500 text-center">
                <FileText className="mb-2 text-gray-400" size={36} />
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  No GSTR-2A statement records imported yet
                </p>
                <p className="text-xs text-gray-400 mt-1 max-w-xs mb-4">
                  Import your supplier-filed GSTR-2A statement spreadsheet to match with accounting books
                </p>
                <button
                  onClick={() => navigate("/app/vouchers/import/books-vs-2a")}
                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Upload size={14} />
                  Import GSTR-2A Data
                </button>
              </div>
            ) : (
              <MonthWiseSummary
                detailLabel="Invoice / Supplier"
                columns={
                  filteredGstr2aRows.some((r) => r.igst !== undefined)
                    ? GST_MONTH_COLUMNS
                    : VALUE_TAX_COLUMNS
                }
                entries={filteredGstr2aRows.map((r) => ({
                  date: r["Invoice Date"] || r.invoiceDate,
                  ref: r["2A Invoice No"] || r.twoAInvoiceNo,
                  party: r["Supplier Name"] || r.supplierName,
                  partyId: r["Supplier GSTIN"] || r.supplierGstin,
                  tag: r.tag || r["Match Status"] || r.matchStatus,
                  total: r.invoiceTotal,
                  value: r["2A Taxable Value"] || r.twoATaxable,
                  tax: r["2A Tax Amount"] || r.twoATax,
                  igst: r.igst,
                  cgst: r.cgst,
                  sgst: r.sgst,
                }))}
              />
            )}
          </div>
        </div>
      </div>
      </MonthDrillScope>
    </div>
  );
};

export default BooksVs2aReport;
