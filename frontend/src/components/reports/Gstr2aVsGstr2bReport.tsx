import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useAppContext } from "../../context/AppContext";
import { useCompany } from "../../context/CompanyContext";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Upload,
  Search,
  Download,
  RefreshCw,
  Printer,
  X,
  PieChart,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Trash2,
} from "lucide-react";
import { isDateInRange } from "./gst-scanner/GstJsonScanner";
import MonthWiseSummary, { useMonthDrill, MonthDrillScope } from "./MonthWiseSummary";
import * as XLSX from "xlsx-js-style";
import Swal from "sweetalert2";
import {
  fetchLatestGstr2bFromDatabase,
  listGstr2bImports,
  saveGstr2bToDatabase,
  deleteGstr2bImport,
  type ParsedGstr2bData,
  type Gstr2bB2bInvoiceRow,
} from "../../services/gstr2bImportService";
import { parseGstr2bJson } from "../vouchers/import/gstr2b-scanner/Gstr2bJsonScanner";
import {
  fetchLatestGstr2aFromDatabase,
  listGstr2aImports,
  saveGstr2aToDatabase,
  deleteGstr2aFromDatabase,
  parseGstr2aJson,
  type ParsedGstr2aData,
  type Gstr2aB2bInvoiceRow,
} from "../../services/gstr2aImportService";
import { getReportData, type StoredReportData } from "../../services/reportImportService";

interface SplitDoc {
  ctin: string;
  trdnm: string;
  docNumber: string;
  docDate: string;
  txval: number;
  igst: number;
  cgst: number;
  sgst: number;
  cess: number;
  totalTax: number;
  val?: number | null;
  itcavl?: string;
}

const round2 = (n: number) => {
  const r = Math.round((Number(n) || 0) * 100) / 100;
  return Math.abs(r) < 0.005 ? 0 : r;
};

const fmtMoney = (v: number | null | undefined) =>
  `₹${(Number(v) || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const fmtPeriod = (fp?: string | null) => {
  if (!fp || fp === "UNKNOWN") return "Latest";
  const s = String(fp).trim();
  if (s.length === 6 && /^\d{6}$/.test(s)) {
    const m = parseInt(s.slice(0, 2), 10);
    const y = s.slice(2);
    const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (m >= 1 && m <= 12) return `${names[m - 1]} ${y} (${s})`;
  }
  return s;
};

function map2aRow(r: Gstr2aB2bInvoiceRow): SplitDoc {
  const totalTax = round2((r.iamt || 0) + (r.camt || 0) + (r.samt || 0) + (r.csamt || 0));
  return {
    ctin: r.ctin || "",
    trdnm: r.trdnm || "",
    docNumber: r.inum || "",
    docDate: r.idt || "",
    txval: round2(r.txval),
    igst: round2(r.iamt),
    cgst: round2(r.camt),
    sgst: round2(r.samt),
    cess: round2(r.csamt),
    totalTax,
    val: r.val,
  };
}

function map2bRow(r: Gstr2bB2bInvoiceRow): SplitDoc {
  const totalTax = round2((r.iamt || 0) + (r.camt || 0) + (r.samt || 0) + (r.csamt || 0));
  return {
    ctin: r.ctin || "",
    trdnm: r.trdnm || "",
    docNumber: r.inum || "",
    docDate: r.idt || "",
    txval: round2(r.txval),
    igst: round2(r.iamt),
    cgst: round2(r.camt),
    sgst: round2(r.samt),
    cess: round2(r.csamt),
    totalTax,
    val: r.val,
    itcavl: r.itcavl || "Y",
  };
}

function parseExcelSheetToInvoices(rows: Array<Record<string, unknown>>) {
  if (!rows || rows.length === 0) return [];
  const keys = Object.keys(rows[0] || {});
  const findKey = (patterns: RegExp[]) =>
    keys.find((k) => patterns.some((p) => p.test(k.trim())));

  const ctinKey = findKey([/gstin/i, /ctin/i, /supplier\s*gst/i]);
  const nameKey = findKey([/supplier\s*name/i, /trade\s*name/i, /party\s*name/i, /trdnm/i, /name/i]);
  const inumKey = findKey([/invoice\s*no/i, /invoice\s*number/i, /inv\s*no/i, /inum/i, /doc\s*no/i]);
  const idtKey = findKey([/invoice\s*date/i, /inv\s*date/i, /date/i, /idt/i]);
  const txvalKey = findKey([/taxable/i, /txval/i, /basic\s*value/i]);
  const igstKey = findKey([/igst/i, /iamt/i, /integrated/i]);
  const cgstKey = findKey([/cgst/i, /camt/i, /central/i]);
  const sgstKey = findKey([/sgst/i, /samt/i, /state/i, /utgst/i]);
  const cessKey = findKey([/cess/i, /csamt/i]);
  const valKey = findKey([/invoice\s*val/i, /total\s*val/i, /grand\s*total/i, /^val$/i]);
  const itcKey = findKey([/itc\s*avail/i, /itcavl/i, /eligible/i]);

  return rows
    .filter((r) => (inumKey ? Boolean(r[inumKey]) : Boolean(ctinKey && r[ctinKey])))
    .map((r, idx) => {
      const txval = Number(txvalKey ? r[txvalKey] : 0) || 0;
      const iamt = Number(igstKey ? r[igstKey] : 0) || 0;
      const camt = Number(cgstKey ? r[cgstKey] : 0) || 0;
      const samt = Number(sgstKey ? r[sgstKey] : 0) || 0;
      const csamt = Number(cessKey ? r[cessKey] : 0) || 0;
      const val =
        valKey && r[valKey] !== undefined && r[valKey] !== ""
          ? Number(r[valKey]) || 0
          : txval + iamt + camt + samt + csamt;

      return {
        sno: idx + 1,
        ctin: String(ctinKey ? r[ctinKey] || "" : "").trim(),
        trdnm: String(nameKey ? r[nameKey] || "" : "").trim(),
        inum: String(inumKey ? r[inumKey] || "" : "").trim(),
        idt: String(idtKey ? r[idtKey] || "" : "").trim(),
        txval,
        iamt,
        camt,
        samt,
        csamt,
        val,
        itcavl: itcKey && String(r[itcKey] || "").toUpperCase().startsWith("N") ? "N" : "Y",
      };
    });
}

const Gstr2aVsGstr2bReport: React.FC = () => {
  const { theme } = useAppContext();
  const { activeCompanyId, companyInfo } = useCompany();
  const navigate = useNavigate();
  const isDark = theme === "dark";

  const targetCompanyId = useMemo(
    () => activeCompanyId || companyInfo?.id || localStorage.getItem("company_id") || "",
    [activeCompanyId, companyInfo]
  );

  const [data2a, setData2a] = useState<ParsedGstr2aData | null>(null);
  const [data2b, setData2b] = useState<ParsedGstr2bData | null>(null);
  const [legacyFallback, setLegacyFallback] = useState<StoredReportData | null>(null);

  const [periods2a, setPeriods2a] = useState<string[]>([]);
  const [periods2b, setPeriods2b] = useState<string[]>([]);
  const [selectedPeriod2a, setSelectedPeriod2a] = useState<string>("latest");
  const [selectedPeriod2b, setSelectedPeriod2b] = useState<string>("latest");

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

  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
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

  const quartersList = useMemo(() => {
    const nextYear = fyYear + 1;
    return [
      { id: "Q1", label: "Q1 (Apr - Jun)", monthsLabel: "Apr – Jun", from: `${fyYear}-04-01`, to: `${fyYear}-06-30` },
      { id: "Q2", label: "Q2 (Jul - Sep)", monthsLabel: "Jul – Sep", from: `${fyYear}-07-01`, to: `${fyYear}-09-30` },
      { id: "Q3", label: "Q3 (Oct - Dec)", monthsLabel: "Oct – Dec", from: `${fyYear}-10-01`, to: `${fyYear}-12-31` },
      { id: "Q4", label: "Q4 (Jan - Mar)", monthsLabel: "Jan – Mar", from: `${nextYear}-01-01`, to: `${nextYear}-03-31` },
    ];
  }, [fyYear]);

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
    }
  };

  const handlePresetChange = (preset: string) => {
    drill.setMonth(null);
    setSelectedQuarter("");
    setSelectedMonth("");
    setIsQuarterOpen(false);
    setPeriodPreset(preset);
    if (preset === "all") {
      setFromDate("");
      setToDate("");
    }
  };

  const [uploadTarget, setUploadTarget] = useState<"2a" | "2b" | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const fallback = getReportData("gstr2a-vs-gstr2b");
      setLegacyFallback(fallback);

      if (!targetCompanyId) {
        setLoading(false);
        return;
      }

      const [res2a, res2b, list2a, list2b] = await Promise.allSettled([
        fetchLatestGstr2aFromDatabase(
          targetCompanyId,
          selectedPeriod2a !== "latest" ? selectedPeriod2a : undefined
        ),
        fetchLatestGstr2bFromDatabase(
          targetCompanyId,
          selectedPeriod2b !== "latest" ? selectedPeriod2b : undefined
        ),
        listGstr2aImports(targetCompanyId),
        listGstr2bImports(targetCompanyId),
      ]);

      if (res2a.status === "fulfilled") setData2a(res2a.value ?? null);
      if (res2b.status === "fulfilled") setData2b(res2b.value ?? null);

      if (list2a.status === "fulfilled") {
        setPeriods2a(
          Array.from(
            new Set(
              list2a.value
                .map((r) => String(r.return_period || "").trim())
                .filter((p) => p && p !== "UNKNOWN")
            )
          )
        );
      }
      if (list2b.status === "fulfilled") {
        setPeriods2b(
          Array.from(
            new Set(
              list2b.value
                .map((r: Record<string, unknown>) => String(r.return_period || "").trim())
                .filter((p) => p && p !== "UNKNOWN")
            )
          )
        );
      }
    } catch (err) {
      console.error("Failed loading GSTR-2A / 2B data:", err);
    } finally {
      setLoading(false);
    }
  }, [targetCompanyId, selectedPeriod2a, selectedPeriod2b]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Build Left (2A) & Right (2B) lists
  const { list2a, list2b } = useMemo(() => {
    const out2a: SplitDoc[] = (data2a?.b2bInvoices || []).map(map2aRow);
    const out2b: SplitDoc[] = (data2b?.b2bInvoices || []).map(map2bRow);

    if (
      out2a.length === 0 &&
      out2b.length === 0 &&
      legacyFallback?.rows &&
      legacyFallback.rows.length > 0
    ) {
      legacyFallback.rows.forEach((r, idx) => {
        const ctin = String(r["Supplier GSTIN"] || r.supplierGstin || "").trim();
        const trdnm = String(r["Supplier Name"] || r.supplierName || "").trim();
        const inum = String(r["Invoice Number"] || r.invoiceNumber || `ROW-${idx + 1}`).trim();
        const idt = String(r["Invoice Date"] || r.invoiceDate || "").trim();
        const tx2a = Number(r["2A Taxable Amount"] || r.twoATaxable || 0) || 0;
        const tax2a = Number(r["2A Total Tax"] || r.twoATax || 0) || 0;
        const tx2b = Number(r["2B Taxable Amount"] || r.twoBTaxable || 0) || 0;
        const tax2b = Number(r["2B Total Tax"] || r.twoBTax || 0) || 0;

        if (tx2a > 0 || tax2a > 0) {
          out2a.push({
            ctin,
            trdnm,
            docNumber: inum,
            docDate: idt,
            txval: round2(tx2a),
            igst: round2(tax2a),
            cgst: 0,
            sgst: 0,
            cess: 0,
            totalTax: round2(tax2a),
          });
        }
        if (tx2b > 0 || tax2b > 0) {
          out2b.push({
            ctin,
            trdnm,
            docNumber: inum,
            docDate: idt,
            txval: round2(tx2b),
            igst: round2(tax2b),
            cgst: 0,
            sgst: 0,
            cess: 0,
            totalTax: round2(tax2b),
            itcavl: String(r["ITC Status"] || "").toLowerCase().includes("inelig") ? "N" : "Y",
          });
        }
      });
    }

    return { list2a: out2a, list2b: out2b };
  }, [data2a, data2b, legacyFallback]);

  const filtered2aList = useMemo(() => {
    let list = list2a;
    list = list.filter((r) => inMonth(r.docDate));
    if (fromDate || toDate) {
      list = list.filter((r) => isDateInRange(r.docDate, fromDate, toDate));
    }
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.ctin.toLowerCase().includes(q) ||
        r.trdnm.toLowerCase().includes(q) ||
        r.docNumber.toLowerCase().includes(q) ||
        r.docDate.toLowerCase().includes(q)
    );
  }, [list2a, fromDate, toDate, searchTerm, inMonth]);

  const filtered2bList = useMemo(() => {
    let list = list2b;
    list = list.filter((r) => inMonth(r.docDate));
    if (fromDate || toDate) {
      list = list.filter((r) => isDateInRange(r.docDate, fromDate, toDate));
    }
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.ctin.toLowerCase().includes(q) ||
        r.trdnm.toLowerCase().includes(q) ||
        r.docNumber.toLowerCase().includes(q) ||
        r.docDate.toLowerCase().includes(q)
    );
  }, [list2b, fromDate, toDate, searchTerm, inMonth]);

  const total2aTaxable = useMemo(
    () => round2(filtered2aList.reduce((s, r) => s + r.txval, 0)),
    [filtered2aList]
  );
  const total2aTax = useMemo(
    () => round2(filtered2aList.reduce((s, r) => s + r.totalTax, 0)),
    [filtered2aList]
  );
  const total2bTaxable = useMemo(
    () => round2(filtered2bList.reduce((s, r) => s + r.txval, 0)),
    [filtered2bList]
  );
  const total2bTax = useMemo(
    () => round2(filtered2bList.reduce((s, r) => s + r.totalTax, 0)),
    [filtered2bList]
  );

  const handleDeleteMonthData = async (target: "2a" | "2b") => {
    const companyId = activeCompanyId || companyInfo?.id || localStorage.getItem("company_id");
    if (!companyId) return;
    const label = target === "2a" ? "GSTR-2A" : "GSTR-2B";
    try {
      const imports = (
        target === "2a" ? await listGstr2aImports(companyId) : await listGstr2bImports(companyId)
      ) as Array<Record<string, unknown>>;
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
      ];
      const inputOptions: Record<string, string> = {};
      imports.forEach((imp) => {
        const fp = String(imp.return_period || "");
        if (!fp) return;
        const m = /^\d{6}$/.test(fp) ? Number(fp.slice(0, 2)) : 0;
        inputOptions[fp] = m >= 1 && m <= 12 ? `${monthNames[m - 1]} ${fp.slice(2)}` : fp;
      });
      inputOptions.ALL = "All Months";

      const confirm = await Swal.fire({
        title: `Delete ${label} Data`,
        text: `Select which month's ${label} data to delete:`,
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
      if (target === "2a") {
        await deleteGstr2aFromDatabase(companyId, selected);
      } else {
        const toDelete =
          selected === "ALL"
            ? imports
            : imports.filter((imp) => String(imp.return_period || "") === selected);
        await Promise.all(toDelete.map((imp) => deleteGstr2bImport(Number(imp.id), companyId)));
      }
      await loadAllData();
      Swal.fire({
        icon: "success",
        title: "Deleted",
        text:
          selected === "ALL"
            ? `All ${label} data deleted successfully.`
            : `${inputOptions[selected] || selected} ${label} data deleted successfully.`,
      });
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Delete Failed",
        text: err?.response?.data?.message || err?.response?.data?.error || `Failed to delete ${label} data`,
      });
    }
  };

  // Upload handler (JSON / Excel / CSV)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadTarget) return;

    setUploading(true);
    try {
      const isJson = file.name.toLowerCase().endsWith(".json");

      if (uploadTarget === "2a") {
        let parsed: ParsedGstr2aData;
        let rawObj: unknown = null;

        if (isJson) {
          const text = await file.text();
          rawObj = JSON.parse(text);
          parsed = parseGstr2aJson(text, file.name, file.size);
        } else {
          const buf = await file.arrayBuffer();
          const wb = XLSX.read(buf, { type: "array" });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
          const mapped = parseExcelSheetToInvoices(rows);
          if (mapped.length === 0) {
            throw new Error(
              "No valid rows found in Excel/CSV. Ensure Supplier GSTIN, Invoice Number, Taxable Value columns exist."
            );
          }
          parsed = {
            metadata: { gstin: companyInfo?.gstNumber || "", fp: "" },
            b2bInvoices: mapped.map((m) => ({
              sno: m.sno,
              ctin: m.ctin,
              trdnm: m.trdnm,
              cfs: "Y",
              inum: m.inum,
              idt: m.idt,
              inv_typ: "R",
              pos: "-",
              rchrg: "N",
              txval: m.txval,
              camt: m.camt,
              samt: m.samt,
              iamt: m.iamt,
              csamt: m.csamt,
              val: m.val,
            })),
            cdnrNotes: [],
            totalB2bTaxable: mapped.reduce((s, r) => s + r.txval, 0),
            totalB2bTax: mapped.reduce((s, r) => s + r.iamt + r.camt + r.samt + r.csamt, 0),
            totalB2bVal: mapped.reduce((s, r) => s + r.val, 0),
            totalCdnrTaxable: 0,
            totalCdnrTax: 0,
            totalCdnrVal: 0,
            fileName: file.name,
            fileSizeBytes: file.size,
            scannedAt: new Date().toLocaleTimeString("en-IN"),
          };
        }

        if (targetCompanyId) {
          try {
            await saveGstr2aToDatabase(parsed, targetCompanyId, {
              ownerType: "company",
              rawJson: rawObj,
            });
            await loadAllData();
          } catch (saveErr) {
            console.warn("Could not persist GSTR-2A to backend, kept in UI:", saveErr);
            setData2a(parsed);
          }
        } else {
          setData2a(parsed);
        }
        Swal.fire({
          icon: "success",
          title: "GSTR-2A Loaded",
          text: `Loaded ${parsed.b2bInvoices.length} invoice(s) into Left 50% Partition.`,
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        let parsed: ParsedGstr2bData;
        let rawObj: unknown = null;

        if (isJson) {
          const text = await file.text();
          rawObj = JSON.parse(text);
          parsed = parseGstr2bJson(text);
          parsed.fileName = file.name;
          parsed.fileSizeBytes = file.size;
        } else {
          const buf = await file.arrayBuffer();
          const wb = XLSX.read(buf, { type: "array" });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
          const mapped = parseExcelSheetToInvoices(rows);
          if (mapped.length === 0) {
            throw new Error(
              "No valid rows found in Excel/CSV. Ensure Supplier GSTIN, Invoice Number, Taxable Value columns exist."
            );
          }
          parsed = {
            metadata: { gstin: companyInfo?.gstNumber || "", rtnprd: "" },
            b2bInvoices: mapped.map((m) => ({
              sno: m.sno,
              ctin: m.ctin,
              trdnm: m.trdnm,
              inum: m.inum,
              idt: m.idt,
              inv_typ: "R",
              pos: "-",
              rev: "N",
              itcavl: m.itcavl,
              txval: m.txval,
              camt: m.camt,
              samt: m.samt,
              iamt: m.iamt,
              csamt: m.csamt,
              val: m.val,
            })),
            cdnrNotes: [],
            totalB2bTaxable: mapped.reduce((s, r) => s + r.txval, 0),
            totalB2bTax: mapped.reduce((s, r) => s + r.iamt + r.camt + r.samt + r.csamt, 0),
            totalB2bVal: mapped.reduce((s, r) => s + r.val, 0),
            totalCdnrTaxable: 0,
            totalCdnrTax: 0,
            totalCdnrVal: 0,
            itcAvailableTax: mapped
              .filter((m) => m.itcavl !== "N")
              .reduce((s, r) => s + r.iamt + r.camt + r.samt + r.csamt, 0),
            fileName: file.name,
            fileSizeBytes: file.size,
            scannedAt: new Date().toLocaleTimeString("en-IN"),
          };
        }

        if (targetCompanyId) {
          try {
            await saveGstr2bToDatabase(parsed, targetCompanyId, {
              ownerType: "company",
              rawJson: rawObj,
            });
            await loadAllData();
          } catch (saveErr) {
            console.warn("Could not persist GSTR-2B to backend, kept in UI:", saveErr);
            setData2b(parsed);
          }
        } else {
          setData2b(parsed);
        }
        Swal.fire({
          icon: "success",
          title: "GSTR-2B Loaded",
          text: `Loaded ${parsed.b2bInvoices.length} invoice(s) into Right 50% Partition.`,
          timer: 2000,
          showConfirmButton: false,
        });
      }

      setUploadTarget(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to parse uploaded file.";
      Swal.fire("Upload Failed", msg, "error");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleExportExcel = () => {
    if (filtered2aList.length === 0 && filtered2bList.length === 0) {
      Swal.fire("No Data", "Upload GSTR-2A or GSTR-2B data first to export.", "info");
      return;
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        filtered2aList.map((r, i) => ({
          "S.No": i + 1,
          "Supplier GSTIN": r.ctin || "-",
          "Supplier Name": r.trdnm || "-",
          "Invoice No": r.docNumber,
          Date: r.docDate,
          "2A Taxable": r.txval,
          "2A IGST": r.igst,
          "2A CGST": r.cgst,
          "2A SGST": r.sgst,
          "2A Total Tax": r.totalTax,
        }))
      ),
      "GSTR-2A (50%)"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        filtered2bList.map((r, i) => ({
          "S.No": i + 1,
          "Supplier GSTIN": r.ctin || "-",
          "Supplier Name": r.trdnm || "-",
          "Invoice No": r.docNumber,
          Date: r.docDate,
          "2B Taxable": r.txval,
          "2B IGST": r.igst,
          "2B CGST": r.cgst,
          "2B SGST": r.sgst,
          "2B Total Tax": r.totalTax,
          "ITC Status": r.itcavl === "N" ? "Ineligible" : "Eligible",
        }))
      ),
      "GSTR-2B (50%)"
    );
    XLSX.writeFile(wb, `GSTR2A_vs_GSTR2B_Split.xlsx`);
  };

  const cardBg = isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200 shadow-sm";
  const inputCls = isDark
    ? "bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400"
    : "bg-white border-gray-300 text-gray-900 placeholder-gray-400";

  return (
    <div
      className={`pt-[56px] px-4 pb-12 min-h-screen ${
        isDark ? "bg-gray-900 text-gray-100" : "bg-gray-50 text-gray-900"
      } print:pt-0 print:bg-white print:text-black`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.xlsx,.xls,.csv"
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-4 border-b border-gray-200 dark:border-gray-800 mb-6 print:hidden">
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/app/reports")}
            title="Back to Reports"
            className={`p-2 rounded-lg border transition-colors ${cardBg} hover:opacity-85`}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 tracking-tight">
              <PieChart className="text-blue-600 dark:text-blue-400" size={26} />
              GSTR2A vs GSTR2B Matching Report
            </h1>
            <p className={`text-xs mt-1 ${isDark ? "text-gray-400" : "text-gray-500"}`}>
              Input Tax Credit (ITC) Statement Comparison (50% - 50% Split Partition)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadAllData}
            disabled={loading}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border ${cardBg} hover:opacity-85 transition`}
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setUploadTarget("2a")}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition"
          >
            <Upload size={15} />
            Upload GSTR-2A
          </button>
          <button
            type="button"
            onClick={() => setUploadTarget("2b")}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-green-600 hover:bg-green-700 text-white shadow-sm transition"
          >
            <Upload size={15} />
            Upload GSTR-2B
          </button>
          {data2a && (
            <button
              type="button"
              onClick={() => handleDeleteMonthData("2a")}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white shadow-sm transition"
            >
              <Trash2 size={15} />
              Delete 2A
            </button>
          )}
          {data2b && (
            <button
              type="button"
              onClick={() => handleDeleteMonthData("2b")}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white shadow-sm transition"
            >
              <Trash2 size={15} />
              Delete 2B
            </button>
          )}
          <button
            type="button"
            onClick={handleExportExcel}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border ${cardBg} hover:opacity-85 transition`}
          >
            <Download size={15} />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border ${cardBg} hover:opacity-85 transition`}
          >
            <Printer size={15} />
            Print
          </button>
        </div>
      </div>

      {/* Reporting Period & Filter Bar */}
      <div
        className={`p-4 rounded-xl border mb-6 flex flex-col gap-3 print:hidden ${
          isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200 shadow-sm"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 flex items-center gap-1 mr-1">
              <Calendar size={14} /> Period:
            </span>

            {/* All Records */}
            <button
              type="button"
              onClick={() => handlePresetChange("all")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                periodPreset === "all"
                  ? "bg-blue-600 text-white shadow-xs"
                  : isDark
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
                    : isDark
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
                    isDark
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
                              : isDark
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
        {/* Left Partition (50%): 2A Summary */}
        <div
          className={`p-5 rounded-xl border ${
            isDark
              ? "bg-gradient-to-r from-blue-950/40 to-gray-800 border-blue-900/60"
              : "bg-gradient-to-r from-blue-50 to-white border-blue-200 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950">
              Left Partition (50%)
            </span>
            <span className="text-xs font-semibold opacity-70">
              2A Total ITC • {filtered2aList.length} Invoices
            </span>
          </div>
          <h3 className="text-lg font-bold">GSTR-2A Statement</h3>
          <div className="text-3xl font-extrabold text-blue-600 dark:text-blue-400 mt-2">
            {fmtMoney(total2aTax)}
          </div>
          <p className="text-xs opacity-70 mt-1">
            Taxable: <span className="font-semibold">{fmtMoney(total2aTaxable)}</span>
            {data2a?.fileName ? ` • ${data2a.fileName} (${fmtPeriod(data2a.metadata?.fp)})` : ""}
          </p>
        </div>

        {/* Right Partition (50%): 2B Summary */}
        <div
          className={`p-5 rounded-xl border ${
            isDark
              ? "bg-gradient-to-r from-green-950/40 to-gray-800 border-green-900/60"
              : "bg-gradient-to-r from-green-50 to-white border-green-200 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-green-600 dark:text-green-400 px-2 py-0.5 rounded bg-green-100 dark:bg-green-950">
              Right Partition (50%)
            </span>
            <span className="text-xs font-semibold opacity-70">
              2B Eligible ITC • {filtered2bList.length} Invoices
            </span>
          </div>
          <h3 className="text-lg font-bold">GSTR-2B Statement</h3>
          <div className="text-3xl font-extrabold text-green-600 dark:text-green-400 mt-2">
            {fmtMoney(total2bTax)}
          </div>
          <p className="text-xs opacity-70 mt-1">
            Taxable: <span className="font-semibold">{fmtMoney(total2bTaxable)}</span>
            {data2b?.fileName ? ` • ${data2b.fileName} (${fmtPeriod(data2b.metadata?.rtnprd)})` : ""}
          </p>
        </div>
      </div>

      {/* Return Period Selectors (when multiple imports exist) */}
      {(periods2a.length > 0 || periods2b.length > 0) && (
        <div className="flex flex-wrap items-center justify-end gap-2 mb-4 print:hidden">
          {periods2a.length > 0 && (
            <select
              value={selectedPeriod2a}
              onChange={(e) => setSelectedPeriod2a(e.target.value)}
              aria-label="GSTR-2A Period"
              className={`px-2.5 py-1.5 text-xs rounded-lg border ${inputCls}`}
            >
              <option value="latest">2A: All Months</option>
              {periods2a.map((p) => (
                <option key={p} value={p}>
                  2A: {fmtPeriod(p)}
                </option>
              ))}
            </select>
          )}
          {periods2b.length > 0 && (
            <select
              value={selectedPeriod2b}
              onChange={(e) => setSelectedPeriod2b(e.target.value)}
              aria-label="GSTR-2B Period"
              className={`px-2.5 py-1.5 text-xs rounded-lg border ${inputCls}`}
            >
              <option value="latest">2B: All Months</option>
              {periods2b.map((p) => (
                <option key={p} value={p}>
                  2B: {fmtPeriod(p)}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* 50% - 50% Split Content Partition */}
      {loading ? (
        <div className={`p-16 rounded-xl border text-center ${cardBg}`}>
          <RefreshCw className="animate-spin mx-auto mb-3 text-blue-500" size={28} />
          <p className="text-sm opacity-75">Loading GSTR-2A and GSTR-2B statements...</p>
        </div>
      ) : (
        <MonthDrillScope drill={drill}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Partition Table (50%): GSTR-2A */}
          <div className={`border rounded-xl overflow-hidden flex flex-col ${cardBg}`}>
            <div className="p-3.5 bg-blue-50 dark:bg-blue-950/50 border-b border-blue-200 dark:border-blue-900 flex items-center justify-between">
              <span className="font-bold text-sm text-blue-900 dark:text-blue-200">
                GSTR-2A Invoices (50% Partition)
              </span>
              <span className="text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 rounded">
                2A Side ({filtered2aList.length})
              </span>
            </div>
            <div className="overflow-x-auto flex-1">
              <MonthWiseSummary
                detailLabel="Invoice / Supplier"
                entries={filtered2aList.map((r) => ({
                  date: r.docDate,
                  ref: r.docNumber,
                  party: r.trdnm,
                  partyId: r.ctin,
                  tax: r.totalTax,
                  total: r.val,
                  value: r.txval,
                  igst: r.igst,
                  cgst: r.cgst,
                  sgst: r.sgst,
                }))}
              />
            </div>
          </div>

          {/* Right Partition Table (50%): GSTR-2B */}
          <div className={`border rounded-xl overflow-hidden flex flex-col ${cardBg}`}>
            <div className="p-3.5 bg-green-50 dark:bg-green-950/50 border-b border-green-200 dark:border-green-900 flex items-center justify-between">
              <span className="font-bold text-sm text-green-900 dark:text-green-200">
                GSTR-2B Invoices (50% Partition)
              </span>
              <span className="text-xs font-medium text-green-700 dark:text-green-300 bg-green-100 dark:bg-green-900/60 px-2 py-0.5 rounded">
                2B Side ({filtered2bList.length})
              </span>
            </div>
            <div className="overflow-x-auto flex-1">
              <MonthWiseSummary
                detailLabel="Invoice / Supplier"
                entries={filtered2bList.map((r) => ({
                  date: r.docDate,
                  ref: r.docNumber,
                  party: r.trdnm,
                  partyId: r.ctin,
                  tax: r.totalTax,
                  total: r.val,
                  value: r.txval,
                  igst: r.igst,
                  cgst: r.cgst,
                  sgst: r.sgst,
                }))}
              />
            </div>
          </div>
        </div>
        </MonthDrillScope>
      )}

      {/* Upload Modal for 2A / 2B */}
      {uploadTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${
              isDark ? "bg-gray-800 border-gray-700 text-gray-100" : "bg-white border-gray-200 text-gray-900"
            }`}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-bold">
                Upload {uploadTarget === "2a" ? "GSTR-2A" : "GSTR-2B"} Return
              </h3>
              <button
                type="button"
                onClick={() => setUploadTarget(null)}
                className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs opacity-75">
                Select the GST Portal <strong>.json</strong> file or an <strong>.xlsx / .csv</strong> export containing Supplier GSTIN, Invoice Number, Date, Taxable Value, and Tax columns.
              </p>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full py-8 px-4 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition ${
                  uploadTarget === "2a"
                    ? "border-blue-400 hover:bg-blue-500/10 text-blue-600 dark:text-blue-400"
                    : "border-green-400 hover:bg-green-500/10 text-green-600 dark:text-green-400"
                }`}
              >
                <Upload size={28} />
                <span className="text-sm font-semibold">
                  {uploading
                    ? "Parsing & Saving..."
                    : `Choose ${uploadTarget === "2a" ? "GSTR-2A" : "GSTR-2B"} JSON / Excel File`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Gstr2aVsGstr2bReport;
