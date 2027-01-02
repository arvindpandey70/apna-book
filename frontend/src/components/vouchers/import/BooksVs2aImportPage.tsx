import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  ArrowLeft,
  FileJson,
  RefreshCw,
  ArrowRight,
  Building2,
  Calendar,
  FileText,
  CheckCircle,
  Database,
  AlertCircle,
  Upload,
  Search,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useAppContext } from "../../../context/AppContext";
import { useCompany } from "../../../context/CompanyContext";
import {
  parseGstr2aJson,
  saveGstr2aToDatabase,
  fetchLatestGstr2aFromDatabase,
  type ParsedGstr2aData,
} from "../../../services/gstr2aImportService";
import { getApiErrorMessage } from "../../../utils/authToken";

const formatCurrency = (val: number | null | undefined): string => {
  const num = Number(val || 0);
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const BooksVs2aImportPage: React.FC = () => {
  const navigate = useNavigate();
  const { theme } = useAppContext();
  const { activeCompanyId, companyInfo } = useCompany();
  const isDark = theme === "dark";

  const [persistedData, setPersistedData] = useState<ParsedGstr2aData | null>(null);
  const [stagedData, setStagedData] = useState<ParsedGstr2aData | null>(null);
  const [rawJsonText, setRawJsonText] = useState<string | undefined>(undefined);
  const [isSaved, setIsSaved] = useState<boolean>(true);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"b2b" | "cdnr">("b2b");
  const [searchTerm, setSearchTerm] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  const loadSavedGstr2a = useCallback(
    async (showToast = false) => {
      const companyId = activeCompanyId ?? localStorage.getItem("company_id");
      if (!companyId) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const latest = await fetchLatestGstr2aFromDatabase(companyId);
        setPersistedData(latest);
        if (showToast) {
          Swal.fire({
            toast: true,
            position: "top-end",
            icon: "info",
            title: latest ? "GSTR-2A data refreshed" : "No saved GSTR-2A import found",
            showConfirmButton: false,
            timer: 2000,
          });
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to load GSTR-2A data";
        setErrorMessage(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [activeCompanyId]
  );

  useEffect(() => {
    loadSavedGstr2a(false);
  }, [loadSavedGstr2a]);

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) {
      setErrorMessage("Please upload a valid GSTR-2A .json file.");
      return;
    }
    setErrorMessage(null);
    try {
      const text = await file.text();
      const parsed = parseGstr2aJson(text, file.name, file.size);
      if (parsed.b2bInvoices.length === 0 && parsed.cdnrNotes.length === 0) {
        setErrorMessage("No B2B invoices or CDNR notes found in this GSTR-2A JSON file.");
        return;
      }
      setStagedData(parsed);
      setRawJsonText(text);
      setIsSaved(false);
      setActiveTab(parsed.b2bInvoices.length > 0 ? "b2b" : "cdnr");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to parse GSTR-2A JSON";
      setErrorMessage(msg);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSaveToDatabase = async () => {
    const companyId = activeCompanyId ?? localStorage.getItem("company_id");
    if (!companyId || !stagedData) return;

    setIsSaving(true);
    setErrorMessage(null);
    try {
      let ownerType = localStorage.getItem("supplier");
      if (!ownerType) {
        ownerType = localStorage.getItem("employee_id") ? "employee" : "user";
      }
      const ownerId =
        localStorage.getItem(ownerType === "employee" ? "employee_id" : "user_id") ?? null;

      const res = await saveGstr2aToDatabase(stagedData, companyId, {
        ownerType,
        ownerId,
        rawJson: rawJsonText,
      });

      if (res.success) {
        setIsSaved(true);
        setStagedData(null);
        setRawJsonText(undefined);
        await loadSavedGstr2a(false);

        const result = await Swal.fire({
          icon: "success",
          title: "GSTR-2A Saved for Reconciliation",
          text: `${stagedData.b2bInvoices.length} B2B invoice(s) and ${stagedData.cdnrNotes.length} CDNR note(s) saved separately in GSTR-2A tables (not in Voucher Register).`,
          showCancelButton: true,
          confirmButtonText: "Open Books vs 2A Report",
          cancelButtonText: "Stay Here",
        });

        if (result.isConfirmed) {
          navigate("/app/reports/books-vs-2a");
        }
      } else {
        setErrorMessage(res.message || "Failed to save GSTR-2A data");
      }
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, "Error saving GSTR-2A data");
      setErrorMessage(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const displayData = stagedData || persistedData;

  const filteredB2b = (displayData?.b2bInvoices || []).filter((row) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      row.inum.toLowerCase().includes(q) ||
      row.ctin.toLowerCase().includes(q) ||
      row.trdnm.toLowerCase().includes(q) ||
      row.idt.toLowerCase().includes(q)
    );
  });

  const filteredCdnr = (displayData?.cdnrNotes || []).filter((row) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      row.ntnum.toLowerCase().includes(q) ||
      row.ctin.toLowerCase().includes(q) ||
      row.trdnm.toLowerCase().includes(q) ||
      row.dt.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className={`min-h-screen p-4 md:p-6 ${
        isDark ? "bg-gray-900 text-gray-100" : "bg-gray-50 text-gray-900"
      }`}
    >
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/app/vouchers")}
              className={`p-2 rounded-lg border transition ${
                isDark
                  ? "border-gray-700 bg-gray-800 hover:bg-gray-700"
                  : "border-gray-200 bg-white hover:bg-gray-100"
              }`}
              title="Back to Vouchers"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
                <FileJson className="text-indigo-500" size={24} />
                GSTR-2A JSON Import (Reconciliation Only)
              </h1>
              <p className={`text-sm ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                Saves GSTR-2A data separately for Books vs 2A matching with original JSON invoice
                numbers (does not affect Voucher Entry Register).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadSavedGstr2a(true)}
              disabled={isLoading}
              className={`px-3 py-2 rounded-lg text-sm font-medium border flex items-center gap-2 transition ${
                isDark
                  ? "border-gray-700 bg-gray-800 hover:bg-gray-700"
                  : "border-gray-300 bg-white hover:bg-gray-50"
              }`}
            >
              <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              onClick={() => navigate("/app/reports/books-vs-2a")}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 transition"
            >
              Books vs 2A Report
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Error Banner */}
        {errorMessage && (
          <div className="p-4 rounded-xl border border-red-400 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-200 flex items-center gap-3">
            <AlertCircle size={20} className="shrink-0" />
            <span className="text-sm">{errorMessage}</span>
          </div>
        )}

        {/* Upload Card */}
        <div
          className={`rounded-xl border-2 border-dashed p-6 text-center transition ${
            isDark
              ? "border-gray-700 bg-gray-800/60 hover:border-indigo-500"
              : "border-gray-300 bg-white hover:border-indigo-400"
          }`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0] || null;
            handleFileChange(f);
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
          />
          <Upload className="mx-auto mb-3 text-indigo-500" size={32} />
          <h2 className="text-base font-semibold mb-1">Upload GSTR-2A Portal JSON File</h2>
          <p className={`text-xs mb-4 ${isDark ? "text-gray-400" : "text-gray-500"}`}>
            Original invoice numbers (<code>inum</code>) and note numbers (<code>ntnum</code>) from
            the JSON will be preserved as-is.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition"
            >
              Choose JSON File
            </button>
            {stagedData && !isSaved && (
              <button
                onClick={handleSaveToDatabase}
                disabled={isSaving}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium flex items-center gap-2 transition disabled:opacity-50"
              >
                <Database size={16} />
                {isSaving ? "Saving..." : "Save GSTR-2A to Database"}
              </button>
            )}
          </div>
        </div>

        {/* Status & Summary Cards */}
        {displayData && (
          <>
            <div
              className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-4 ${
                stagedData && !isSaved
                  ? isDark
                    ? "border-amber-600/60 bg-amber-900/20"
                    : "border-amber-300 bg-amber-50"
                  : isDark
                  ? "border-emerald-700/60 bg-emerald-900/20"
                  : "border-emerald-200 bg-emerald-50"
              }`}
            >
              <div className="flex items-center gap-3">
                {stagedData && !isSaved ? (
                  <AlertCircle className="text-amber-500" size={20} />
                ) : (
                  <CheckCircle className="text-emerald-500" size={20} />
                )}
                <div className="text-sm">
                  <div className="font-semibold">
                    {stagedData && !isSaved
                      ? `Previewing: ${displayData.fileName} (Not saved yet)`
                      : `Saved in Database: ${displayData.fileName}`}
                  </div>
                  <div className={`text-xs ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                    Company: {companyInfo?.name || "Active Company"} • GSTIN:{" "}
                    {displayData.metadata?.gstin || "N/A"} • Period:{" "}
                    {displayData.metadata?.fp || "N/A"}
                  </div>
                </div>
              </div>

              {stagedData && !isSaved && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setStagedData(null);
                      setRawJsonText(undefined);
                      setIsSaved(true);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                      isDark
                        ? "border-gray-600 hover:bg-gray-700"
                        : "border-gray-300 bg-white hover:bg-gray-100"
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveToDatabase}
                    disabled={isSaving}
                    className="px-4 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5"
                  >
                    <Database size={14} />
                    {isSaving ? "Saving..." : "Save to Database"}
                  </button>
                </div>
              )}
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div
                className={`p-4 rounded-xl border ${
                  isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
                }`}
              >
                <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <Building2 size={14} /> GSTIN / Period
                </div>
                <div className="font-semibold text-sm truncate">
                  {displayData.metadata?.gstin || "—"}
                </div>
                <div className="text-xs text-indigo-500 flex items-center gap-1 mt-0.5">
                  <Calendar size={12} /> {displayData.metadata?.fp || "—"}
                </div>
              </div>

              <div
                className={`p-4 rounded-xl border ${
                  isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
                }`}
              >
                <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <FileText size={14} /> Records
                </div>
                <div className="font-bold text-lg">{displayData.b2bInvoices.length} B2B</div>
                <div className="text-xs text-gray-500">{displayData.cdnrNotes.length} CDNR Notes</div>
              </div>

              <div
                className={`p-4 rounded-xl border ${
                  isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
                }`}
              >
                <div className="text-xs text-gray-500 mb-1">Total Taxable Value</div>
                <div className="font-bold text-lg text-indigo-600 dark:text-indigo-400">
                  ₹{formatCurrency(displayData.totalB2bTaxable + displayData.totalCdnrTaxable)}
                </div>
                <div className="text-xs text-gray-500">
                  Tax: ₹{formatCurrency(displayData.totalB2bTax + displayData.totalCdnrTax)}
                </div>
              </div>

              <div
                className={`p-4 rounded-xl border ${
                  isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
                }`}
              >
                <div className="text-xs text-gray-500 mb-1">Total Invoice Value</div>
                <div className="font-bold text-lg text-emerald-600 dark:text-emerald-400">
                  ₹{formatCurrency(displayData.totalB2bVal + displayData.totalCdnrVal)}
                </div>
              </div>
            </div>

            {/* Tabs & Search */}
            <div
              className={`rounded-xl border overflow-hidden ${
                isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
              }`}
            >
              <div
                className={`p-4 border-b flex flex-wrap items-center justify-between gap-3 ${
                  isDark ? "border-gray-700" : "border-gray-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab("b2b")}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                      activeTab === "b2b"
                        ? "bg-indigo-600 text-white"
                        : isDark
                        ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    B2B Invoices ({displayData.b2bInvoices.length})
                  </button>
                  <button
                    onClick={() => setActiveTab("cdnr")}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                      activeTab === "cdnr"
                        ? "bg-indigo-600 text-white"
                        : isDark
                        ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    CDNR Notes ({displayData.cdnrNotes.length})
                  </button>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search invoice no, GSTIN, name..."
                    className={`w-full pl-9 pr-3 py-1.5 rounded-lg text-sm border outline-none ${
                      isDark
                        ? "bg-gray-900 border-gray-700 text-gray-100"
                        : "bg-gray-50 border-gray-300 text-gray-900"
                    }`}
                  />
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                {activeTab === "b2b" ? (
                  <table className="w-full text-xs text-left">
                    <thead className={isDark ? "bg-gray-900/60 text-gray-300" : "bg-gray-50 text-gray-600"}>
                      <tr>
                        <th className="px-3 py-2.5">#</th>
                        <th className="px-3 py-2.5">Invoice No (JSON)</th>
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3 py-2.5">Supplier GSTIN</th>
                        <th className="px-3 py-2.5">Supplier Name</th>
                        <th className="px-3 py-2.5">POS</th>
                        <th className="px-3 py-2.5 text-right">Taxable</th>
                        <th className="px-3 py-2.5 text-right">IGST</th>
                        <th className="px-3 py-2.5 text-right">CGST</th>
                        <th className="px-3 py-2.5 text-right">SGST</th>
                        <th className="px-3 py-2.5 text-right">Invoice Val</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredB2b.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="px-4 py-8 text-center text-gray-500">
                            No B2B invoices found.
                          </td>
                        </tr>
                      ) : (
                        filteredB2b.map((r) => (
                          <tr key={`${r.sno}-${r.inum}`} className="hover:bg-indigo-50/40 dark:hover:bg-gray-700/40">
                            <td className="px-3 py-2">{r.sno}</td>
                            <td className="px-3 py-2 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                              {r.inum || "—"}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">{r.idt || "—"}</td>
                            <td className="px-3 py-2 font-mono">{r.ctin || "—"}</td>
                            <td className="px-3 py-2 max-w-[200px] truncate" title={r.trdnm}>
                              {r.trdnm || "—"}
                            </td>
                            <td className="px-3 py-2">{r.pos || "—"}</td>
                            <td className="px-3 py-2 text-right">{formatCurrency(r.txval)}</td>
                            <td className="px-3 py-2 text-right">{formatCurrency(r.iamt)}</td>
                            <td className="px-3 py-2 text-right">{formatCurrency(r.camt)}</td>
                            <td className="px-3 py-2 text-right">{formatCurrency(r.samt)}</td>
                            <td className="px-3 py-2 text-right font-semibold">
                              {formatCurrency(r.val)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-xs text-left">
                    <thead className={isDark ? "bg-gray-900/60 text-gray-300" : "bg-gray-50 text-gray-600"}>
                      <tr>
                        <th className="px-3 py-2.5">#</th>
                        <th className="px-3 py-2.5">Note No (JSON)</th>
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3 py-2.5">Type</th>
                        <th className="px-3 py-2.5">Supplier GSTIN</th>
                        <th className="px-3 py-2.5">Supplier Name</th>
                        <th className="px-3 py-2.5 text-right">Taxable</th>
                        <th className="px-3 py-2.5 text-right">IGST</th>
                        <th className="px-3 py-2.5 text-right">CGST</th>
                        <th className="px-3 py-2.5 text-right">SGST</th>
                        <th className="px-3 py-2.5 text-right">Note Val</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredCdnr.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="px-4 py-8 text-center text-gray-500">
                            No CDNR notes found.
                          </td>
                        </tr>
                      ) : (
                        filteredCdnr.map((r) => (
                          <tr key={`${r.sno}-${r.ntnum}`} className="hover:bg-indigo-50/40 dark:hover:bg-gray-700/40">
                            <td className="px-3 py-2">{r.sno}</td>
                            <td className="px-3 py-2 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                              {r.ntnum || "—"}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">{r.dt || "—"}</td>
                            <td className="px-3 py-2">{r.typ || "—"}</td>
                            <td className="px-3 py-2 font-mono">{r.ctin || "—"}</td>
                            <td className="px-3 py-2 max-w-[200px] truncate" title={r.trdnm}>
                              {r.trdnm || "—"}
                            </td>
                            <td className="px-3 py-2 text-right">{formatCurrency(r.txval)}</td>
                            <td className="px-3 py-2 text-right">{formatCurrency(r.iamt)}</td>
                            <td className="px-3 py-2 text-right">{formatCurrency(r.camt)}</td>
                            <td className="px-3 py-2 text-right">{formatCurrency(r.samt)}</td>
                            <td className="px-3 py-2 text-right font-semibold">
                              {formatCurrency(r.val)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default BooksVs2aImportPage;
