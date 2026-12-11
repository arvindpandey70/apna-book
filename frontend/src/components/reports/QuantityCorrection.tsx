import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownCircle,
  ArrowLeft,
  ArrowUpCircle,
  Edit,
  FileText,
  Loader2,
  Package,
  RefreshCw,
  Save,
  Search,
  X,
} from "lucide-react";
import Swal from "sweetalert2";
import { useAppContext } from "../../context/AppContext";
import PeriodFilter from "../common/PeriodFilter";

type Side = "inward" | "outward";

interface QuantityRow {
  id: string;
  side: Side;
  itemLineId: number;
  voucherId: number;
  itemId: number | null;
  date: string;
  voucherNo: string;
  partyName: string;
  itemName: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface EditState {
  row: QuantityRow;
  quantity: string;
  rate: string;
}

const formatDate = (value: string) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatNumber = (value: number, digits = 2) =>
  Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const isAccountingVoucher = (voucher: any) => {
  const mode = String(voucher?.mode || "").toLowerCase().trim();
  return mode === "accounting-invoice" || mode === "accounting";
};

const isAccountingLine = (item: any) => {
  const id = String(item?.id ?? "");
  if (id.startsWith("acc-")) return true;

  const hasStockRef =
    (item?.itemId != null && item?.itemId !== "" && Number(item.itemId) !== 0) ||
    Boolean(item?.itemName || item?.stockItemName || item?.name);

  if (hasStockRef) return false;
  if (item?.quantity != null || item?.qty != null || item?.rate != null) {
    return false;
  }

  return Boolean(
    item?.salesLedgerName || item?.purchaseLedgerName || item?.ledgerName
  );
};

const flattenVoucherItems = (
  rows: any[],
  side: Side
): QuantityRow[] => {
  const result: QuantityRow[] = [];

  rows.forEach((voucher, voucherIndex) => {
    if (isAccountingVoucher(voucher)) return;

    const date = voucher.date ? String(voucher.date) : "";
    const voucherNo =
      voucher.voucherNo ||
      voucher.number ||
      voucher.bill_no ||
      voucher.referenceNo ||
      "-";
    const partyName =
      voucher.partyName ||
      voucher.supplierName ||
      voucher.customerName ||
      "Unknown Party";

    const itemSource = Array.isArray(voucher.items)
      ? voucher.items
      : Array.isArray(voucher.itemDetails)
      ? voucher.itemDetails
      : [];

    const stockItems = itemSource.filter((item: any) => !isAccountingLine(item));

    stockItems.forEach((item: any, itemIndex: number) => {
      const itemLineId = Number(item.id);
      if (!itemLineId) return;

      const quantity = Number(item.quantity ?? item.qty ?? 0);
      const rate = Number(item.rate ?? 0);
      const amount = Number(
        item.amount ?? (quantity && rate ? quantity * rate : 0)
      );

      result.push({
        id: `${side}-${voucher.id || voucherIndex}-${itemLineId || itemIndex}`,
        side,
        itemLineId,
        voucherId: Number(voucher.id) || 0,
        itemId: item.itemId != null ? Number(item.itemId) : null,
        date,
        voucherNo,
        partyName,
        itemName:
          item.itemName ||
          item.name ||
          item.stockItemName ||
          item.salesLedgerName ||
          item.purchaseLedgerName ||
          "-",
        quantity,
        rate,
        amount,
      });
    });
  });

  const voucherNoKey = (value: string) => {
    const match = String(value || "").match(/(\d+)/g);
    if (!match) return String(value || "").toLowerCase();
    return match[match.length - 1].padStart(12, "0");
  };

  return result.sort((a, b) => {
    const dateA = new Date(a.date).getTime() || 0;
    const dateB = new Date(b.date).getTime() || 0;
    if (dateA !== dateB) return dateA - dateB;

    const voucherCmp = voucherNoKey(a.voucherNo).localeCompare(
      voucherNoKey(b.voucherNo),
      undefined,
      { numeric: true }
    );
    if (voucherCmp !== 0) return voucherCmp;

    return String(a.itemName || "").localeCompare(String(b.itemName || ""), undefined, {
      sensitivity: "base",
    });
  });
};

const QuantityCorrection: React.FC = () => {
  const { theme } = useAppContext();
  const navigate = useNavigate();

  const companyId = localStorage.getItem("company_id") || "";
  const ownerType = localStorage.getItem("supplier") || "";
  const ownerId =
    localStorage.getItem(
      ownerType === "employee" ? "employee_id" : "user_id"
    ) || "";

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSide, setActiveSide] = useState<Side>("inward");

  const [inwardRows, setInwardRows] = useState<QuantityRow[]>([]);
  const [outwardRows, setOutwardRows] = useState<QuantityRow[]>([]);
  const [loadingInward, setLoadingInward] = useState(false);
  const [loadingOutward, setLoadingOutward] = useState(false);
  const [inwardError, setInwardError] = useState<string | null>(null);
  const [outwardError, setOutwardError] = useState<string | null>(null);

  const [editState, setEditState] = useState<EditState | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchInward = useCallback(async () => {
    if (!companyId || !ownerType || !ownerId) return;
    setLoadingInward(true);
    setInwardError(null);
    try {
      let url = `${import.meta.env.VITE_API_URL}/api/purchase-report?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`;
      if (fromDate && toDate) {
        url += `&from_date=${fromDate}&to_date=${toDate}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to load purchase data (${res.status})`);
      const json = await res.json();
      const rows = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
        ? json.data
        : [];
      setInwardRows(flattenVoucherItems(rows, "inward"));
    } catch (err: any) {
      console.error("Inward fetch error:", err);
      setInwardError(err.message || "Failed to load purchase data");
      setInwardRows([]);
    } finally {
      setLoadingInward(false);
    }
  }, [companyId, ownerType, ownerId, fromDate, toDate]);

  const fetchOutward = useCallback(async () => {
    if (!companyId || !ownerType || !ownerId) return;
    setLoadingOutward(true);
    setOutwardError(null);
    try {
      let url = `${import.meta.env.VITE_API_URL}/api/sales-report?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`;
      if (fromDate && toDate) {
        url += `&from_date=${fromDate}&to_date=${toDate}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to load sales data (${res.status})`);
      const json = await res.json();
      const rows = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
        ? json.data
        : [];
      setOutwardRows(flattenVoucherItems(rows, "outward"));
    } catch (err: any) {
      console.error("Outward fetch error:", err);
      setOutwardError(err.message || "Failed to load sales data");
      setOutwardRows([]);
    } finally {
      setLoadingOutward(false);
    }
  }, [companyId, ownerType, ownerId, fromDate, toDate]);

  useEffect(() => {
    fetchInward();
    fetchOutward();
  }, [fetchInward, fetchOutward]);

  const filteredInward = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return inwardRows;
    return inwardRows.filter(
      (row) =>
        row.voucherNo.toLowerCase().includes(q) ||
        row.partyName.toLowerCase().includes(q) ||
        row.itemName.toLowerCase().includes(q) ||
        String(row.quantity).includes(q)
    );
  }, [inwardRows, searchTerm]);

  const filteredOutward = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return outwardRows;
    return outwardRows.filter(
      (row) =>
        row.voucherNo.toLowerCase().includes(q) ||
        row.partyName.toLowerCase().includes(q) ||
        row.itemName.toLowerCase().includes(q) ||
        String(row.quantity).includes(q)
    );
  }, [outwardRows, searchTerm]);

  const inwardQty = useMemo(
    () => filteredInward.reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    [filteredInward]
  );
  const outwardQty = useMemo(
    () => filteredOutward.reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    [filteredOutward]
  );

  // Item-wise purchase vs sales comparison
  const itemComparison = useMemo(() => {
    const map: Record<
      string,
      { itemName: string; purchaseQty: number; salesQty: number }
    > = {};

    inwardRows.forEach((row) => {
      const key = row.itemName.trim().toLowerCase() || `id-${row.itemId}`;
      if (!map[key]) {
        map[key] = { itemName: row.itemName, purchaseQty: 0, salesQty: 0 };
      }
      map[key].purchaseQty += Number(row.quantity || 0);
    });

    outwardRows.forEach((row) => {
      const key = row.itemName.trim().toLowerCase() || `id-${row.itemId}`;
      if (!map[key]) {
        map[key] = { itemName: row.itemName, purchaseQty: 0, salesQty: 0 };
      }
      map[key].salesQty += Number(row.quantity || 0);
    });

    return Object.values(map)
      .map((row) => ({
        ...row,
        diff: row.purchaseQty - row.salesQty,
      }))
      .sort((a, b) => a.itemName.localeCompare(b.itemName));
  }, [inwardRows, outwardRows]);

  const mismatchItems = useMemo(
    () => itemComparison.filter((row) => Math.abs(row.diff) > 0.0001),
    [itemComparison]
  );

  const mismatchNameSet = useMemo(
    () => new Set(mismatchItems.map((r) => r.itemName.trim().toLowerCase())),
    [mismatchItems]
  );

  const openEdit = (row: QuantityRow) => {
    setEditState({
      row,
      quantity: String(row.quantity),
      rate: String(row.rate),
    });
  };

  const closeEdit = () => {
    if (saving) return;
    setEditState(null);
  };

  const editAmount = useMemo(() => {
    if (!editState) return 0;
    const qty = Number(editState.quantity) || 0;
    const rate = Number(editState.rate) || 0;
    return qty * rate;
  }, [editState]);

  const saveCorrection = async () => {
    if (!editState) return;
    const quantity = Number(editState.quantity);
    const rate = Number(editState.rate);

    if (Number.isNaN(quantity) || Number.isNaN(rate)) {
      Swal.fire("Invalid", "Enter valid quantity and rate", "warning");
      return;
    }
    if (quantity < 0 || rate < 0) {
      Swal.fire("Invalid", "Quantity and rate cannot be negative", "warning");
      return;
    }
    if (!editState.row.itemLineId) {
      Swal.fire("Error", "Item line id missing — cannot update", "error");
      return;
    }

    const side = editState.row.side;
    const endpoint =
      side === "inward"
        ? `${import.meta.env.VITE_API_URL}/api/purchase-vouchers/items/${editState.row.itemLineId}/quantity-correction`
        : `${import.meta.env.VITE_API_URL}/api/sales-vouchers/items/${editState.row.itemLineId}/quantity-correction`;

    setSaving(true);
    try {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quantity,
          rate,
          company_id: companyId,
          owner_type: ownerType,
          owner_id: ownerId,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || `Update failed (${res.status})`);
      }

      await Swal.fire({
        icon: "success",
        title: "Updated",
        text: `${side === "inward" ? "Purchase" : "Sales"} quantity/rate corrected`,
        timer: 1400,
        showConfirmButton: false,
      });

      setEditState(null);
      if (side === "inward") await fetchInward();
      else await fetchOutward();
    } catch (err: any) {
      Swal.fire("Error", err.message || "Failed to update", "error");
    } finally {
      setSaving(false);
    }
  };

  const renderPanel = ({
    title,
    subtitle,
    accent,
    icon,
    rows,
    totalQty,
    loading,
    error,
    onRetry,
  }: {
    title: string;
    subtitle: string;
    accent: "blue" | "green";
    icon: React.ReactNode;
    rows: QuantityRow[];
    totalQty: number;
    loading: boolean;
    error: string | null;
    onRetry: () => void;
  }) => {
    const isBlue = accent === "blue";
    const headerBg = isBlue
      ? "bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-900"
      : "bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-900";
    const titleColor = isBlue
      ? "text-blue-900 dark:text-blue-200"
      : "text-green-900 dark:text-green-200";
    const badgeBg = isBlue
      ? "bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300"
      : "bg-green-100 dark:bg-green-900/60 text-green-700 dark:text-green-300";
    const spinnerColor = isBlue ? "text-blue-600" : "text-green-600";

    return (
      <div
        className={`border rounded-xl overflow-hidden flex flex-col min-h-[420px] ${
          theme === "dark"
            ? "bg-gray-800 border-gray-700"
            : "bg-white border-gray-200 shadow-sm"
        }`}
      >
        <div className={`p-3.5 border-b flex items-center justify-between ${headerBg}`}>
          <div>
            <span className={`font-bold text-sm flex items-center gap-2 ${titleColor}`}>
              {icon}
              {title}
            </span>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {subtitle}
            </p>
          </div>
          <div className="text-right">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded ${badgeBg}`}>
              {rows.length} {rows.length === 1 ? "Line" : "Lines"}
            </span>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Qty: <strong>{formatNumber(totalQty, 0)}</strong>
            </div>
          </div>
        </div>

        <div className="overflow-auto flex-1 max-h-[65vh]">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-16 text-gray-500">
              <Loader2 className={`animate-spin mb-2 ${spinnerColor}`} size={32} />
              <p className="text-sm font-medium">Loading {title.toLowerCase()}...</p>
            </div>
          ) : error ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-red-600 dark:text-red-400 mb-2">
                {error}
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium inline-flex items-center gap-1.5"
              >
                <RefreshCw size={12} />
                Retry
              </button>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 text-gray-500 text-center">
              <Package className="mb-2 text-gray-400" size={36} />
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                No {title.toLowerCase()} records found
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Try adjusting period or search
              </p>
            </div>
          ) : (
            <table className="w-full text-xs text-left whitespace-nowrap">
              <thead
                className={`sticky top-0 z-10 border-b ${
                  theme === "dark"
                    ? "bg-gray-900 text-gray-300 border-gray-700"
                    : "bg-gray-100 text-gray-700 border-gray-200"
                }`}
              >
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Date</th>
                  <th className="px-3 py-2.5 font-semibold">Voucher No</th>
                  <th className="px-3 py-2.5 font-semibold">Party</th>
                  <th className="px-3 py-2.5 font-semibold">Item</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Qty</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Rate</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Amount</th>
                  <th className="px-3 py-2.5 font-semibold text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const isMismatch = mismatchNameSet.has(
                    row.itemName.trim().toLowerCase()
                  );
                  return (
                    <tr
                      key={row.id}
                      className={`border-b ${
                        isMismatch
                          ? theme === "dark"
                            ? "bg-amber-950/20 border-amber-900/40"
                            : "bg-amber-50/70 border-amber-100"
                          : theme === "dark"
                          ? "border-gray-700 hover:bg-gray-700/40"
                          : "border-gray-100 hover:bg-gray-50"
                      }`}
                    >
                      <td className="px-3 py-2">{formatDate(row.date)}</td>
                      <td className="px-3 py-2 font-medium">{row.voucherNo}</td>
                      <td
                        className="px-3 py-2 max-w-[120px] truncate"
                        title={row.partyName}
                      >
                        {row.partyName}
                      </td>
                      <td
                        className="px-3 py-2 max-w-[140px] truncate"
                        title={row.itemName}
                      >
                        {row.itemName}
                        {isMismatch && (
                          <span className="ml-1 text-[10px] font-semibold text-amber-600">
                            ≠
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">
                        {formatNumber(row.quantity, 2)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatNumber(row.rate)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatNumber(row.amount)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          title="Edit quantity / rate"
                          onClick={() => openEdit(row)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                            theme === "dark"
                              ? "border-gray-600 hover:bg-gray-700 text-blue-300"
                              : "border-blue-200 hover:bg-blue-50 text-blue-700"
                          }`}
                        >
                          <Edit size={12} />
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`pt-[56px] px-4 min-h-[calc(100vh-64px)] pb-12 ${
        theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-800"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pt-2 border-b border-gray-200 dark:border-gray-800 pb-4">
        <div className="flex items-center">
          <button
            type="button"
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
              <FileText className="text-blue-600 dark:text-blue-400" size={28} />
              Quantity Correction
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Open Inward or Outward full page — edit quantity/rate where needed
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            fetchInward();
            fetchOutward();
          }}
          className={`p-2 rounded-lg border transition-colors flex items-center gap-1.5 text-sm ${
            theme === "dark"
              ? "bg-gray-800 hover:bg-gray-700 text-gray-200 border-gray-700"
              : "bg-white hover:bg-gray-100 text-gray-700 border-gray-300 shadow-sm"
          }`}
        >
          <RefreshCw
            size={16}
            className={loadingInward || loadingOutward ? "animate-spin" : ""}
          />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      <div
        className={`p-4 rounded-xl border mb-4 flex flex-wrap items-end justify-between gap-4 ${
          theme === "dark"
            ? "bg-gray-800 border-gray-700"
            : "bg-white border-gray-200 shadow-sm"
        }`}
      >
        <PeriodFilter
          theme={theme}
          fromDate={fromDate}
          toDate={toDate}
          onDateChange={(f, t) => {
            setFromDate(f);
            setToDate(t);
          }}
        />

        <div className="relative">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder="Search voucher, party, item..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 pr-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg text-xs bg-white dark:bg-gray-900 w-56 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <button
          type="button"
          onClick={() => setActiveSide("inward")}
          className={`px-4 py-2.5 rounded-lg border flex items-center justify-between gap-3 text-left transition-all ${
            activeSide === "inward"
              ? theme === "dark"
                ? "bg-blue-950/50 border-blue-500 ring-2 ring-blue-500/40"
                : "bg-blue-50 border-blue-500 ring-2 ring-blue-200"
              : theme === "dark"
              ? "bg-gray-800 border-gray-700 hover:border-blue-700"
              : "bg-white border-gray-200 hover:border-blue-300 shadow-sm"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <ArrowDownCircle className="text-blue-600 shrink-0" size={16} />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-blue-900 dark:text-blue-200">
                Inward · Purchase Quantity
              </div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400">
                {filteredInward.length} item lines
              </div>
            </div>
          </div>
          <div className="text-xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
            {formatNumber(inwardQty, 0)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSide("outward")}
          className={`px-4 py-2.5 rounded-lg border flex items-center justify-between gap-3 text-left transition-all ${
            activeSide === "outward"
              ? theme === "dark"
                ? "bg-green-950/50 border-green-500 ring-2 ring-green-500/40"
                : "bg-green-50 border-green-500 ring-2 ring-green-200"
              : theme === "dark"
              ? "bg-gray-800 border-gray-700 hover:border-green-700"
              : "bg-white border-gray-200 hover:border-green-300 shadow-sm"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <ArrowUpCircle className="text-green-600 shrink-0" size={16} />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-green-900 dark:text-green-200">
                Outward · Sales Quantity
              </div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400">
                {filteredOutward.length} item lines
              </div>
            </div>
          </div>
          <div className="text-xl font-extrabold text-green-600 dark:text-green-400 tabular-nums">
            {formatNumber(outwardQty, 0)}
          </div>
        </button>
      </div>

      <div className="w-full">
        {activeSide === "inward"
          ? renderPanel({
              title: "Inward (Purchase)",
              subtitle: "Item-invoice purchase — edit qty/rate",
              accent: "blue",
              icon: <ArrowDownCircle size={16} />,
              rows: filteredInward,
              totalQty: inwardQty,
              loading: loadingInward,
              error: inwardError,
              onRetry: fetchInward,
            })
          : renderPanel({
              title: "Outward (Sales)",
              subtitle: "Item-invoice sales — edit qty/rate",
              accent: "green",
              icon: <ArrowUpCircle size={16} />,
              rows: filteredOutward,
              totalQty: outwardQty,
              loading: loadingOutward,
              error: outwardError,
              onRetry: fetchOutward,
            })}
      </div>

      {editState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div
            className={`w-full max-w-md rounded-xl border shadow-xl ${
              theme === "dark"
                ? "bg-gray-800 border-gray-700 text-white"
                : "bg-white border-gray-200 text-gray-900"
            }`}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h3 className="font-bold text-base">Correct Quantity / Rate</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {editState.row.side === "inward" ? "Purchase" : "Sales"} ·{" "}
                  {editState.row.voucherNo}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEdit}
                className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div
                className={`text-xs rounded-lg px-3 py-2 ${
                  theme === "dark" ? "bg-gray-900" : "bg-gray-50"
                }`}
              >
                <div>
                  <span className="text-gray-500">Item:</span>{" "}
                  <strong>{editState.row.itemName}</strong>
                </div>
                <div className="mt-1">
                  <span className="text-gray-500">Party:</span>{" "}
                  {editState.row.partyName}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold">
                  Quantity
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={editState.quantity}
                    onChange={(e) =>
                      setEditState((prev) =>
                        prev ? { ...prev, quantity: e.target.value } : prev
                      )
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Rate
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={editState.rate}
                    onChange={(e) =>
                      setEditState((prev) =>
                        prev ? { ...prev, rate: e.target.value } : prev
                      )
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between text-sm pt-1">
                <span className="text-gray-500">New Amount</span>
                <strong className="tabular-nums">{formatNumber(editAmount)}</strong>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                onClick={closeEdit}
                disabled={saving}
                className={`px-3 py-1.5 rounded-lg text-sm border ${
                  theme === "dark"
                    ? "border-gray-600 hover:bg-gray-700"
                    : "border-gray-300 hover:bg-gray-50"
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveCorrection}
                disabled={saving}
                className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                Save Correction
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuantityCorrection;
