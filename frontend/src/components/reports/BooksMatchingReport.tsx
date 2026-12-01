import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import { useCompany } from '../../context/CompanyContext';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  RefreshCw,
  Upload,
  Download,
  Printer,
  ClipboardCheck,
  History,
  Check,
  RotateCcw,
  Eye,
  Trash2,
  X,
  FileSpreadsheet,
  ArrowDownUp,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';

interface LastVerificationInfo {
  voucherDate: string | null;
  voucherNumber: string;
  physicalQty: number;
  bookQty: number;
  varianceQty: number;
  status: string;
}

interface BookMatchingItem {
  id: number;
  name: string;
  unit: string;
  hsnCode: string;
  barcode: string;
  stockGroupId: string | number | null;
  stockGroupName: string;
  categoryId: string | number | null;
  categoryName: string;
  godownId: number | null;
  godownName: string;
  batchNo: string;
  openingQty: number;
  inwardQty: number;
  outwardQty: number;
  adjustmentInQty: number;
  adjustmentOutQty: number;
  bookQty: number;
  valuationRate: number;
  bookValue: number;
  lastVerification: LastVerificationInfo | null;
}

interface PhysicalCountEntry {
  physicalQtyStr: string;
  rateStr?: string;
  reason: string;
}

interface RegisterVoucher {
  id: number;
  voucher_number: string;
  voucher_date: string;
  voucher_date_ymd: string;
  godown_id: number | null;
  godown_name: string | null;
  narration: string | null;
  total_items: number;
  matched_items: number;
  shortage_items: number;
  excess_items: number;
  total_book_qty: number;
  total_physical_qty: number;
  net_variance_qty: number;
  net_variance_value: number;
  stock_journal_voucher_id: number | null;
  created_at: string;
}

interface RegisterEntryDetail {
  id: number;
  stock_item_id: number;
  item_name: string;
  unit: string;
  godown_name: string;
  batch_no: string;
  book_qty: number;
  physical_qty: number;
  variance_qty: number;
  rate: number;
  variance_value: number;
  status: string;
  reason: string;
}

const REASON_PRESETS = [
  'Damage / Breakage',
  'Shrinkage / Wastage',
  'Pilferage / Missing',
  'Unrecorded Purchase',
  'Unrecorded Sale',
  'Counting / Entry Error',
  'Unit Mismatch',
  'Free Sample / Scheme',
];

type StatusFilter = 'all' | 'pending' | 'matched' | 'mismatch' | 'shortage' | 'excess';

const round3 = (n: number) => {
  const r = Math.round(n * 1000) / 1000;
  return Math.abs(r) < 0.0005 ? 0 : r;
};

const round2 = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return Math.abs(r) < 0.005 ? 0 : r;
};

const fmtQty = (n: number) =>
  Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });

const fmtMoney = (n: number) =>
  `₹${Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const fmtDate = (d?: string | null) => {
  if (!d) return '—';
  const str = String(d).slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, day] = str.split('-');
    return `${day}/${m}/${y}`;
  }
  return str;
};

const BooksMatchingReport: React.FC = () => {
  const { theme } = useAppContext();
  const { activeCompanyId, companyInfo } = useCompany();
  const navigate = useNavigate();
  const isDark = theme === 'dark';

  const companyId = activeCompanyId || companyInfo?.id || localStorage.getItem('company_id') || '';
  const ownerType =
    localStorage.getItem('supplier') ||
    localStorage.getItem('userType') ||
    (localStorage.getItem('employee_id') ? 'employee' : 'user');
  const ownerId =
    localStorage.getItem(ownerType === 'employee' ? 'employee_id' : 'user_id') || '';

  const apiBase = import.meta.env.VITE_API_URL || '';

  // Tabs: matching workbench vs Physical Stock Register
  const [activeTab, setActiveTab] = useState<'matching' | 'register'>('matching');

  // Filters
  const [asOnDate, setAsOnDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [selectedGodown, setSelectedGodown] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Dropdown options
  const [stockGroups, setStockGroups] = useState<{ id: string; name: string }[]>([]);
  const [godowns, setGodowns] = useState<{ id: string; name: string }[]>([]);

  // Items & physical counts state
  const [items, setItems] = useState<BookMatchingItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<number, PhysicalCountEntry>>({});
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Post Physical Stock Voucher modal
  const [showPostModal, setShowPostModal] = useState<boolean>(false);
  const [voucherDate, setVoucherDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [voucherNumber, setVoucherNumber] = useState<string>('');
  const [narration, setNarration] = useState<string>('Physical stock verification & books matching');
  const [applyToStockJournal, setApplyToStockJournal] = useState<boolean>(true);
  const [posting, setPosting] = useState<boolean>(false);

  // Register tab state
  const [registerList, setRegisterList] = useState<RegisterVoucher[]>([]);
  const [registerLoading, setRegisterLoading] = useState<boolean>(false);
  const [detailModal, setDetailModal] = useState<{
    voucher: RegisterVoucher;
    entries: RegisterEntryDetail[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const qtyInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  // Fetch Stock Groups & Godowns
  useEffect(() => {
    if (!companyId) return;
    const fetchOptions = async () => {
      try {
        const params = new URLSearchParams({
          company_id: String(companyId),
          owner_type: ownerType,
          owner_id: String(ownerId),
        });
        const [gRes, gdRes] = await Promise.all([
          fetch(`${apiBase}/api/stock-groups/list?${params.toString()}`),
          fetch(`${apiBase}/api/godowns?${params.toString()}`),
        ]);
        if (gRes.ok) {
          const gJson = await gRes.json();
          const list: Array<{ id: string | number; name: string }> = Array.isArray(gJson)
            ? gJson
            : Array.isArray(gJson?.data)
              ? gJson.data
              : [];
          setStockGroups(list.map((g) => ({ id: String(g.id), name: g.name })));
        }
        if (gdRes.ok) {
          const gdJson = await gdRes.json();
          const list: Array<{ id: string | number; name: string }> =
            gdJson?.success && Array.isArray(gdJson.data)
              ? gdJson.data
              : Array.isArray(gdJson)
                ? gdJson
                : [];
          setGodowns(list.map((g) => ({ id: String(g.id), name: g.name })));
        }
      } catch (err) {
        console.error('Error loading stock options:', err);
      }
    };
    fetchOptions();
  }, [apiBase, companyId, ownerType, ownerId]);

  // Fetch Book Stock items
  const fetchBookItems = useCallback(async () => {
    if (!companyId) {
      setError('Please select a company first.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        company_id: String(companyId),
        owner_type: ownerType,
        owner_id: String(ownerId),
        asOnDate,
      });
      if (selectedGroup) params.append('stockGroupId', selectedGroup);
      if (selectedGodown) params.append('godownId', selectedGodown);

      const res = await fetch(`${apiBase}/api/books-matching/items?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to load Book Stock items');
      }
      setItems(Array.isArray(json.data) ? json.data : []);
    } catch (err: unknown) {
      console.error('Books matching fetch error:', err);
      const message = err instanceof Error ? err.message : 'Unable to load inventory data.';
      setError(message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [apiBase, companyId, ownerType, ownerId, asOnDate, selectedGroup, selectedGodown]);

  useEffect(() => {
    fetchBookItems();
  }, [fetchBookItems]);

  // Fetch Physical Stock Register
  const fetchRegister = useCallback(async () => {
    if (!companyId) return;
    setRegisterLoading(true);
    try {
      const params = new URLSearchParams({
        company_id: String(companyId),
        owner_type: ownerType,
        owner_id: String(ownerId),
      });
      const res = await fetch(`${apiBase}/api/books-matching/register?${params.toString()}`);
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setRegisterList(json.data);
      } else {
        setRegisterList([]);
      }
    } catch (err) {
      console.error('Register fetch error:', err);
      setRegisterList([]);
    } finally {
      setRegisterLoading(false);
    }
  }, [apiBase, companyId, ownerType, ownerId]);

  useEffect(() => {
    if (activeTab === 'register') {
      fetchRegister();
    }
  }, [activeTab, fetchRegister]);

  // Compute enriched rows with variance & status
  const enrichedRows = useMemo(() => {
    return items.map((item) => {
      const entry = counts[item.id];
      const rawStr = entry?.physicalQtyStr ?? '';
      const hasCount = rawStr !== '' && !Number.isNaN(Number(rawStr));
      const physicalQty = hasCount ? round3(Number(rawStr)) : null;
      const rate =
        entry?.rateStr !== undefined && entry.rateStr !== '' && !Number.isNaN(Number(entry.rateStr))
          ? round2(Number(entry.rateStr))
          : item.valuationRate;

      const varianceQty = physicalQty !== null ? round3(physicalQty - item.bookQty) : null;
      const varianceValue = varianceQty !== null ? round2(varianceQty * rate) : null;
      const physicalValue = physicalQty !== null ? round2(physicalQty * rate) : null;

      let status: 'pending' | 'matched' | 'shortage' | 'excess' = 'pending';
      if (varianceQty !== null) {
        if (Math.abs(varianceQty) < 0.0005) status = 'matched';
        else if (varianceQty < 0) status = 'shortage';
        else status = 'excess';
      }

      return {
        ...item,
        rawPhysicalStr: rawStr,
        rawRateStr: entry?.rateStr ?? '',
        reason: entry?.reason ?? '',
        hasCount,
        physicalQty,
        effectiveRate: rate,
        varianceQty,
        varianceValue,
        physicalValue,
        status,
      };
    });
  }, [items, counts]);

  // Search + status filtering
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRows.filter((row) => {
      if (q) {
        const matchesText =
          row.name.toLowerCase().includes(q) ||
          row.hsnCode.toLowerCase().includes(q) ||
          row.barcode.toLowerCase().includes(q) ||
          row.stockGroupName.toLowerCase().includes(q) ||
          row.godownName.toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      if (statusFilter === 'pending') return row.status === 'pending';
      if (statusFilter === 'matched') return row.status === 'matched';
      if (statusFilter === 'shortage') return row.status === 'shortage';
      if (statusFilter === 'excess') return row.status === 'excess';
      if (statusFilter === 'mismatch') return row.status === 'shortage' || row.status === 'excess';
      return true;
    });
  }, [enrichedRows, searchQuery, statusFilter]);

  // Summary metrics across all loaded items
  const stats = useMemo(() => {
    let totalBookQty = 0;
    let totalBookValue = 0;
    let countedCount = 0;
    let matchedCount = 0;
    let shortageCount = 0;
    let shortageQty = 0;
    let shortageValue = 0;
    let excessCount = 0;
    let excessQty = 0;
    let excessValue = 0;
    let totalPhysicalValue = 0;

    for (const r of enrichedRows) {
      totalBookQty += r.bookQty;
      totalBookValue += r.bookValue;
      if (r.hasCount && r.physicalQty !== null) {
        countedCount += 1;
        totalPhysicalValue += r.physicalValue || 0;
        if (r.status === 'matched') {
          matchedCount += 1;
        } else if (r.status === 'shortage') {
          shortageCount += 1;
          shortageQty += Math.abs(r.varianceQty || 0);
          shortageValue += Math.abs(r.varianceValue || 0);
        } else if (r.status === 'excess') {
          excessCount += 1;
          excessQty += r.varianceQty || 0;
          excessValue += r.varianceValue || 0;
        }
      }
    }

    return {
      totalItems: enrichedRows.length,
      totalBookQty: round3(totalBookQty),
      totalBookValue: round2(totalBookValue),
      countedCount,
      pendingCount: enrichedRows.length - countedCount,
      matchedCount,
      shortageCount,
      shortageQty: round3(shortageQty),
      shortageValue: round2(shortageValue),
      excessCount,
      excessQty: round3(excessQty),
      excessValue: round2(excessValue),
      totalPhysicalValue: round2(totalPhysicalValue),
      netVarianceValue: round2(excessValue - shortageValue),
    };
  }, [enrichedRows]);

  // Counted rows ready for posting
  const countedRows = useMemo(
    () => enrichedRows.filter((r) => r.hasCount && r.physicalQty !== null),
    [enrichedRows]
  );

  const rowsToPost = useMemo(() => {
    if (selectedIds.size > 0) {
      return countedRows.filter((r) => selectedIds.has(r.id));
    }
    return countedRows;
  }, [countedRows, selectedIds]);

  // Update physical count inline
  const handlePhysicalQtyChange = (itemId: number, value: string) => {
    setCounts((prev) => ({
      ...prev,
      [itemId]: {
        physicalQtyStr: value,
        rateStr: prev[itemId]?.rateStr ?? '',
        reason: prev[itemId]?.reason ?? '',
      },
    }));
  };

  const handleRateChange = (itemId: number, value: string) => {
    setCounts((prev) => ({
      ...prev,
      [itemId]: {
        physicalQtyStr: prev[itemId]?.physicalQtyStr ?? '',
        rateStr: value,
        reason: prev[itemId]?.reason ?? '',
      },
    }));
  };

  const handleReasonChange = (itemId: number, reason: string) => {
    setCounts((prev) => ({
      ...prev,
      [itemId]: {
        physicalQtyStr: prev[itemId]?.physicalQtyStr ?? '',
        rateStr: prev[itemId]?.rateStr ?? '',
        reason,
      },
    }));
  };

  const handleMatchRowToBook = (item: BookMatchingItem) => {
    handlePhysicalQtyChange(item.id, String(item.bookQty));
  };

  const handleCopyBookToUncounted = () => {
    setCounts((prev) => {
      const next = { ...prev };
      filteredRows.forEach((row) => {
        if (!row.hasCount) {
          next[row.id] = {
            physicalQtyStr: String(row.bookQty),
            rateStr: prev[row.id]?.rateStr ?? '',
            reason: prev[row.id]?.reason ?? '',
          };
        }
      });
      return next;
    });
  };

  const handleClearCounts = () => {
    setCounts({});
    setSelectedIds(new Set());
  };

  const toggleSelectRow = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllCounted = () => {
    const visibleCountedIds = filteredRows.filter((r) => r.hasCount).map((r) => r.id);
    if (visibleCountedIds.length === 0) return;
    const allSelected = visibleCountedIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        visibleCountedIds.forEach((id) => next.delete(id));
      } else {
        visibleCountedIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  // Enter key moves to next physical qty input (Tally-style fast entry)
  const handleQtyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, rowIndex: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const nextRow = filteredRows[rowIndex + 1];
      if (nextRow && qtyInputRefs.current[nextRow.id]) {
        qtyInputRefs.current[nextRow.id]?.focus();
        qtyInputRefs.current[nextRow.id]?.select();
      }
    }
  };

  // Download Sample Physical Stock Count Sheet
  const handleDownloadSampleExcel = () => {
    const sampleRows = (filteredRows.length > 0 ? filteredRows : enrichedRows).map((r) => ({
      'Item Name': r.name,
      Barcode: r.barcode || '',
      'HSN Code': r.hsnCode || '',
      Godown: r.godownName,
      Unit: r.unit,
      'Book Qty': r.bookQty,
      'Physical Qty': r.hasCount && r.physicalQty !== null ? r.physicalQty : '',
      Rate: r.effectiveRate,
      Reason: r.reason || '',
    }));

    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Physical Stock Count');
    XLSX.writeFile(wb, `Physical_Stock_Template_${asOnDate}.xlsx`);
  };

  // Import Physical Stock Count Sheet (Excel / CSV)
  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);

        if (!rows || rows.length === 0) {
          Swal.fire('Empty File', 'The uploaded sheet has no rows.', 'warning');
          return;
        }

        const keys = Object.keys(rows[0] || {});
        const findKey = (patterns: RegExp[]) => keys.find((k) => patterns.some((p) => p.test(k.trim())));

        const nameKey = findKey([/^item\s*name$/i, /^stock\s*item/i, /^product/i, /^name$/i]);
        const barcodeKey = findKey([/^barcode$/i, /^sku$/i]);
        const qtyKey = findKey([/^physical\s*qty$/i, /^physical\s*stock$/i, /^actual\s*qty$/i, /^counted/i, /^qty$/i, /^quantity$/i]);
        const rateKey = findKey([/^rate$/i, /^valuation\s*rate$/i]);
        const reasonKey = findKey([/^reason$/i, /^remarks?$/i, /^note$/i]);

        if (!qtyKey || (!nameKey && !barcodeKey)) {
          Swal.fire(
            'Column Mapping Error',
            'Excel must contain "Item Name" (or "Barcode") and "Physical Qty" columns. Download the Sample Template for the exact format.',
            'error'
          );
          return;
        }

        const byName = new Map<string, BookMatchingItem[]>();
        const byBarcode = new Map<string, BookMatchingItem>();
        items.forEach((it) => {
          const nk = it.name.trim().toLowerCase();
          if (!byName.has(nk)) byName.set(nk, []);
          byName.get(nk)!.push(it);
          if (it.barcode) byBarcode.set(it.barcode.trim().toLowerCase(), it);
        });

        let matched = 0;
        let unmatched = 0;
        const updates: Record<number, PhysicalCountEntry> = {};

        for (const row of rows) {
          const rawQty = row[qtyKey];
          if (rawQty === '' || rawQty === null || rawQty === undefined) continue;
          const numQty = Number(rawQty);
          if (Number.isNaN(numQty)) continue;

          let target: BookMatchingItem | undefined;
          if (barcodeKey && row[barcodeKey]) {
            target = byBarcode.get(String(row[barcodeKey]).trim().toLowerCase());
          }
          if (!target && nameKey && row[nameKey]) {
            const list = byName.get(String(row[nameKey]).trim().toLowerCase());
            if (list && list.length > 0) target = list[0];
          }

          if (target) {
            matched += 1;
            updates[target.id] = {
              physicalQtyStr: String(numQty),
              rateStr:
                rateKey && row[rateKey] !== undefined && row[rateKey] !== ''
                  ? String(row[rateKey])
                  : '',
              reason: reasonKey && row[reasonKey] ? String(row[reasonKey]) : '',
            };
          } else {
            unmatched += 1;
          }
        }

        setCounts((prev) => ({ ...prev, ...updates }));

        Swal.fire({
          icon: matched > 0 ? 'success' : 'warning',
          title: 'Physical Sheet Imported',
          text: `Loaded physical counts for ${matched} item(s)${unmatched > 0 ? `. ${unmatched} row(s) did not match any stock item.` : '.'}`,
        });
      } catch (err: unknown) {
        console.error('Excel import error:', err);
        const message = err instanceof Error ? err.message : 'Could not parse uploaded file.';
        Swal.fire('Import Failed', message, 'error');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  // Export Matching Report to Excel
  const handleExportExcel = () => {
    const exportRows = filteredRows.map((r, idx) => ({
      'S.No': idx + 1,
      'Stock Item': r.name,
      'Stock Group': r.stockGroupName,
      Godown: r.godownName,
      Unit: r.unit,
      'Opening Qty': r.openingQty,
      'Inward Qty': r.inwardQty + r.adjustmentInQty,
      'Outward Qty': r.outwardQty + r.adjustmentOutQty,
      'Book Qty': r.bookQty,
      'Physical Qty': r.physicalQty !== null ? r.physicalQty : '',
      'Variance Qty': r.varianceQty !== null ? r.varianceQty : '',
      'Valuation Rate': r.effectiveRate,
      'Book Value': r.bookValue,
      'Physical Value': r.physicalValue !== null ? r.physicalValue : '',
      'Variance Value': r.varianceValue !== null ? r.varianceValue : '',
      Status: r.status.toUpperCase(),
      Reason: r.reason || '',
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Books Matching Report');
    XLSX.writeFile(wb, `Books_Matching_Report_${asOnDate}.xlsx`);
  };

  // Open Post Physical Stock Modal & fetch next voucher number
  const handleOpenPostModal = async () => {
    if (rowsToPost.length === 0) {
      Swal.fire(
        'No Counted Items',
        'Please enter Physical Qty for at least one item (or import a count sheet) before posting.',
        'info'
      );
      return;
    }

    setVoucherDate(asOnDate);
    setShowPostModal(true);
    try {
      const params = new URLSearchParams({
        company_id: String(companyId),
        owner_type: ownerType,
        owner_id: String(ownerId),
        date: asOnDate,
      });
      const res = await fetch(`${apiBase}/api/books-matching/next-number?${params.toString()}`);
      const json = await res.json();
      if (json?.success && json.voucherNumber) {
        setVoucherNumber(json.voucherNumber);
      }
    } catch {
      setVoucherNumber(`PS/${new Date().getFullYear()}/001`);
    }
  };

  // Save Physical Stock Verification Voucher
  const handlePostReconciliation = async () => {
    if (rowsToPost.length === 0) return;
    if (!voucherNumber.trim()) {
      Swal.fire('Required', 'Please enter a Voucher Number.', 'warning');
      return;
    }

    setPosting(true);
    try {
      const token = localStorage.getItem('token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const payload = {
        company_id: Number(companyId),
        owner_type: ownerType,
        owner_id: Number(ownerId) || 0,
        voucher_date: voucherDate,
        voucher_number: voucherNumber.trim(),
        godown_id: selectedGodown ? Number(selectedGodown) : null,
        narration: narration.trim(),
        applyToStockJournal,
        entries: rowsToPost.map((r) => ({
          stock_item_id: r.id,
          item_name: r.name,
          unit: r.unit,
          godown_id: r.godownId,
          godown_name: r.godownName,
          batch_no: r.batchNo,
          book_qty: r.bookQty,
          physical_qty: r.physicalQty,
          rate: r.effectiveRate,
          reason: r.reason,
        })),
      };

      const res = await fetch(`${apiBase}/api/books-matching/reconcile`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || json.message || 'Failed to post Physical Stock Voucher');
      }

      setShowPostModal(false);
      // Clear posted item inputs and refresh Book Stock
      setCounts((prev) => {
        const next = { ...prev };
        rowsToPost.forEach((r) => delete next[r.id]);
        return next;
      });
      setSelectedIds(new Set());

      await Swal.fire({
        icon: 'success',
        title: 'Reconciliation Posted',
        text: json.message || 'Physical stock verification saved.',
      });

      fetchBookItems();
      if (activeTab === 'register') fetchRegister();
    } catch (err: unknown) {
      console.error('Post physical stock error:', err);
      const message = err instanceof Error ? err.message : 'Failed to save verification voucher.';
      Swal.fire('Error', message, 'error');
    } finally {
      setPosting(false);
    }
  };

  // Register: view details
  const handleViewVoucher = async (v: RegisterVoucher) => {
    setDetailLoading(true);
    try {
      const res = await fetch(
        `${apiBase}/api/books-matching/register/${v.id}?company_id=${companyId}`
      );
      const json = await res.json();
      if (json?.success) {
        setDetailModal({
          voucher: json.voucher,
          entries: json.entries || [],
        });
      }
    } catch (err) {
      console.error('Error fetching register detail:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  // Register: reverse / delete voucher
  const handleDeleteVoucher = async (v: RegisterVoucher) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: `Reverse ${v.voucher_number}?`,
      text: v.stock_journal_voucher_id
        ? 'This will delete the Physical Stock Voucher and reverse its Stock Journal adjustment entry.'
        : 'This will delete the Physical Stock Verification record.',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Yes, Reverse',
    });
    if (!confirm.isConfirmed) return;

    try {
      const token = localStorage.getItem('token');
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(
        `${apiBase}/api/books-matching/register/${v.id}?company_id=${companyId}`,
        { method: 'DELETE', headers }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to reverse voucher');
      }
      Swal.fire('Reversed', json.message || 'Voucher reversed.', 'success');
      fetchRegister();
      fetchBookItems();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not reverse voucher.';
      Swal.fire('Error', message, 'error');
    }
  };

  // Post preview counts
  const postPreview = useMemo(() => {
    const matched = rowsToPost.filter((r) => r.status === 'matched').length;
    const shortage = rowsToPost.filter((r) => r.status === 'shortage');
    const excess = rowsToPost.filter((r) => r.status === 'excess');
    return {
      matched,
      shortageCount: shortage.length,
      shortageQty: round3(shortage.reduce((s, r) => s + Math.abs(r.varianceQty || 0), 0)),
      excessCount: excess.length,
      excessQty: round3(excess.reduce((s, r) => s + (r.varianceQty || 0), 0)),
      netValue: round2(rowsToPost.reduce((s, r) => s + (r.varianceValue || 0), 0)),
    };
  }, [rowsToPost]);

  const cardBg = isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm';
  const inputCls = isDark
    ? 'bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400'
    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400';

  return (
    <div
      className={`pt-[56px] px-4 pb-12 min-h-screen ${
        isDark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'
      } print:pt-0 print:bg-white print:text-black`}
    >
      {/* Hidden file input for Excel/CSV import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={handleImportExcel}
      />

      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-4 border-b border-gray-200 dark:border-gray-800 mb-6 print:hidden">
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/app/reports')}
            title="Back to Reports"
            className={`p-2 rounded-lg border transition-colors ${
              isDark
                ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-200'
                : 'bg-white border-gray-200 hover:bg-gray-100 text-gray-700 shadow-sm'
            }`}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Books Matching Report</h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                Book Stock vs Physical Stock
              </span>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                Tally Physical Stock (Alt+F10 / Ctrl+F7)
              </span>
            </div>
            <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Reconcile Inventory Book Stock (Opening + Inward - Outward ± Stock Journal) with Physical Count &amp; post Shortage/Excess adjustment vouchers.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchBookItems}
            disabled={loading}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border ${cardBg} hover:opacity-85 transition`}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleDownloadSampleExcel}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border ${cardBg} hover:opacity-85 transition`}
          >
            <FileSpreadsheet size={15} />
            Sample Sheet
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
          >
            <Upload size={15} />
            Import Physical Excel
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredRows.length === 0}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border ${cardBg} hover:opacity-85 transition disabled:opacity-50`}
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

      {/* Mode Tabs */}
      <div className="flex items-center gap-2 mb-6 print:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('matching')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
            activeTab === 'matching'
              ? 'bg-blue-600 text-white shadow-sm'
              : isDark
                ? 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <ClipboardCheck size={16} />
          Book vs Physical Matching
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
            activeTab === 'register'
              ? 'bg-blue-600 text-white shadow-sm'
              : isDark
                ? 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <History size={16} />
          Physical Stock Register
        </button>
      </div>

      {activeTab === 'matching' ? (
        <>
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <div className={`p-4 rounded-xl border ${cardBg}`}>
              <div className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Book Stock ({stats.totalItems} Items)
              </div>
              <div className="text-xl font-bold mt-1">{fmtQty(stats.totalBookQty)} Qty</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Value: <span className="font-semibold">{fmtMoney(stats.totalBookValue)}</span>
              </div>
            </div>

            <div className={`p-4 rounded-xl border ${cardBg}`}>
              <div className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Verification Progress
              </div>
              <div className="text-xl font-bold mt-1 text-blue-600 dark:text-blue-400">
                {stats.countedCount} / {stats.totalItems}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Pending Count: <span className="font-semibold">{stats.pendingCount}</span>
              </div>
            </div>

            <div className={`p-4 rounded-xl border ${cardBg}`}>
              <div className="text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Matched Items
              </div>
              <div className="text-xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
                {stats.matchedCount}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Zero variance (Book = Physical)
              </div>
            </div>

            <div className={`p-4 rounded-xl border ${cardBg}`}>
              <div className="text-xs font-medium uppercase tracking-wider text-red-600 dark:text-red-400">
                Shortage ({stats.shortageCount} Items)
              </div>
              <div className="text-xl font-bold mt-1 text-red-600 dark:text-red-400">
                -{fmtQty(stats.shortageQty)} Qty
              </div>
              <div className="text-xs text-red-500/90 mt-1">
                Loss Value: <span className="font-semibold">{fmtMoney(stats.shortageValue)}</span>
              </div>
            </div>

            <div className={`p-4 rounded-xl border ${cardBg}`}>
              <div className="text-xs font-medium uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Excess ({stats.excessCount} Items)
              </div>
              <div className="text-xl font-bold mt-1 text-amber-600 dark:text-amber-400">
                +{fmtQty(stats.excessQty)} Qty
              </div>
              <div className="text-xs text-amber-600/90 dark:text-amber-400/90 mt-1">
                Surplus Value: <span className="font-semibold">{fmtMoney(stats.excessValue)}</span>
              </div>
            </div>
          </div>

          {/* Filter & Action Toolbar */}
          <div className={`p-4 rounded-xl border mb-6 space-y-4 print:hidden ${cardBg}`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1 opacity-75">
                  As On Date (Cut-off)
                </label>
                <input
                  type="date"
                  value={asOnDate}
                  onChange={(e) => setAsOnDate(e.target.value)}
                  className={`w-full px-3 py-2 text-sm rounded-lg border ${inputCls}`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 opacity-75">Stock Group</label>
                <select
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  className={`w-full px-3 py-2 text-sm rounded-lg border ${inputCls}`}
                >
                  <option value="">All Stock Groups</option>
                  {stockGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 opacity-75">Godown</label>
                <select
                  value={selectedGodown}
                  onChange={(e) => setSelectedGodown(e.target.value)}
                  className={`w-full px-3 py-2 text-sm rounded-lg border ${inputCls}`}
                >
                  <option value="">All Godowns</option>
                  {godowns.map((gd) => (
                    <option key={gd.id} value={gd.id}>
                      {gd.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 opacity-75">
                  Search Item / HSN / Barcode
                </label>
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search stock item..."
                    className={`w-full pl-9 pr-3 py-2 text-sm rounded-lg border ${inputCls}`}
                  />
                </div>
              </div>
            </div>

            {/* Status Pills + Bulk Actions */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-gray-200 dark:border-gray-700">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: 'all', label: `All (${stats.totalItems})` },
                    { key: 'pending', label: `Pending (${stats.pendingCount})` },
                    { key: 'matched', label: `Matched (${stats.matchedCount})` },
                    {
                      key: 'mismatch',
                      label: `Mismatch (${stats.shortageCount + stats.excessCount})`,
                    },
                    { key: 'shortage', label: `Shortage (${stats.shortageCount})` },
                    { key: 'excess', label: `Excess (${stats.excessCount})` },
                  ] as { key: StatusFilter; label: string }[]
                ).map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setStatusFilter(pill.key)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                      statusFilter === pill.key
                        ? 'bg-blue-600 text-white'
                        : isDark
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyBookToUncounted}
                  disabled={filteredRows.length === 0}
                  title="Fill Physical Qty = Book Qty for uncounted visible rows"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                    isDark
                      ? 'border-gray-600 hover:bg-gray-700 text-gray-200'
                      : 'border-gray-300 hover:bg-gray-100 text-gray-700'
                  } disabled:opacity-50`}
                >
                  <Check size={14} />
                  Match Uncounted = Book
                </button>
                <button
                  type="button"
                  onClick={handleClearCounts}
                  disabled={stats.countedCount === 0}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                    isDark
                      ? 'border-gray-600 hover:bg-gray-700 text-gray-200'
                      : 'border-gray-300 hover:bg-gray-100 text-gray-700'
                  } disabled:opacity-50`}
                >
                  <RotateCcw size={14} />
                  Clear Counts
                </button>
                <button
                  type="button"
                  onClick={handleOpenPostModal}
                  disabled={rowsToPost.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ClipboardCheck size={15} />
                  Post Physical Stock Voucher ({rowsToPost.length})
                </button>
              </div>
            </div>
          </div>

          {/* Print Header */}
          <div className="hidden print:block mb-4">
            <h2 className="text-xl font-bold">Books Matching Report (Book vs Physical Stock)</h2>
            <p className="text-xs text-gray-600">
              Company: {companyInfo?.name || 'N/A'} | As On Date: {fmtDate(asOnDate)}
            </p>
          </div>

          {/* Main Matching Table */}
          <div className={`rounded-xl border overflow-hidden ${cardBg}`}>
            {loading ? (
              <div className="p-16 flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 rounded-full border-4 border-blue-500/30 border-t-blue-500 animate-spin" />
                <p className="text-sm opacity-70">Calculating Book Stock as on {fmtDate(asOnDate)}...</p>
              </div>
            ) : error ? (
              <div className="p-12 text-center text-red-500">{error}</div>
            ) : filteredRows.length === 0 ? (
              <div className="p-16 text-center opacity-70">
                <ArrowDownUp size={40} className="mx-auto mb-3 opacity-40" />
                <p className="font-medium">No stock items match the selected filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead
                    className={`text-xs uppercase tracking-wider ${
                      isDark ? 'bg-gray-700/70 text-gray-300' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    <tr>
                      <th className="px-3 py-3 text-center print:hidden">
                        <input
                          type="checkbox"
                          title="Select all counted rows"
                          onChange={toggleSelectAllCounted}
                          checked={
                            filteredRows.some((r) => r.hasCount) &&
                            filteredRows.filter((r) => r.hasCount).every((r) => selectedIds.has(r.id))
                          }
                        />
                      </th>
                      <th className="px-3 py-3 text-left">#</th>
                      <th className="px-3 py-3 text-left">Stock Item</th>
                      <th className="px-3 py-3 text-left">Godown</th>
                      <th className="px-3 py-3 text-right">Op / In / Out</th>
                      <th className="px-3 py-3 text-right">Book Qty</th>
                      <th className="px-3 py-3 text-right min-w-[145px]">Physical Qty</th>
                      <th className="px-3 py-3 text-right">Variance</th>
                      <th className="px-3 py-3 text-right min-w-[100px]">Rate (₹)</th>
                      <th className="px-3 py-3 text-right">Diff Value</th>
                      <th className="px-3 py-3 text-center">Status</th>
                      <th className="px-3 py-3 text-left min-w-[170px] print:hidden">Reason / Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {filteredRows.map((row, idx) => {
                      const totalIn = round3(row.inwardQty + row.adjustmentInQty);
                      const totalOut = round3(row.outwardQty + row.adjustmentOutQty);

                      return (
                        <tr
                          key={row.id}
                          className={`transition-colors ${
                            row.status === 'shortage'
                              ? isDark
                                ? 'bg-red-950/20 hover:bg-red-950/30'
                                : 'bg-red-50/40 hover:bg-red-50/70'
                              : row.status === 'excess'
                                ? isDark
                                  ? 'bg-amber-950/20 hover:bg-amber-950/30'
                                  : 'bg-amber-50/40 hover:bg-amber-50/70'
                                : row.status === 'matched'
                                  ? isDark
                                    ? 'bg-emerald-950/15 hover:bg-emerald-950/25'
                                    : 'bg-emerald-50/30 hover:bg-emerald-50/60'
                                  : isDark
                                    ? 'hover:bg-gray-700/40'
                                    : 'hover:bg-blue-50/40'
                          }`}
                        >
                          <td className="px-3 py-2.5 text-center print:hidden">
                            <input
                              type="checkbox"
                              disabled={!row.hasCount}
                              checked={selectedIds.has(row.id)}
                              onChange={() => toggleSelectRow(row.id)}
                            />
                          </td>
                          <td className="px-3 py-2.5 text-xs opacity-60">{idx + 1}</td>
                          <td className="px-3 py-2.5">
                            <div className="font-semibold">{row.name}</div>
                            <div className="text-[11px] opacity-65 flex flex-wrap gap-x-2">
                              {row.stockGroupName && <span>{row.stockGroupName}</span>}
                              {row.hsnCode && <span>{row.stockGroupName ? '• ' : ''}HSN: {row.hsnCode}</span>}
                              {row.barcode && <span>{(row.stockGroupName || row.hsnCode) ? '• ' : ''}{row.barcode}</span>}
                            </div>
                            {row.lastVerification && (
                              <div className="text-[11px] text-blue-600 dark:text-blue-400 mt-0.5">
                                Last verified {fmtDate(row.lastVerification.voucherDate)} ({row.lastVerification.voucherNumber})
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-xs">{row.godownName || '—'}</td>
                          <td className="px-3 py-2.5 text-right text-xs opacity-75 whitespace-nowrap">
                            {fmtQty(row.openingQty)} / +{fmtQty(totalIn)} / -{fmtQty(totalOut)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                            {fmtQty(row.bookQty)}{' '}
                            <span className="text-xs font-normal opacity-70">{row.unit}</span>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <input
                                ref={(el) => {
                                  qtyInputRefs.current[row.id] = el;
                                }}
                                type="number"
                                step="any"
                                value={row.rawPhysicalStr}
                                onChange={(e) => handlePhysicalQtyChange(row.id, e.target.value)}
                                onKeyDown={(e) => handleQtyKeyDown(e, idx)}
                                placeholder="Count"
                                className={`w-24 px-2 py-1 text-right text-sm rounded border ${inputCls} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                              />
                              <button
                                type="button"
                                onClick={() => handleMatchRowToBook(row)}
                                title="Set Physical Qty = Book Qty"
                                className={`px-1.5 py-1 text-xs rounded border print:hidden ${
                                  isDark
                                    ? 'border-gray-600 hover:bg-gray-700 text-gray-300'
                                    : 'border-gray-300 hover:bg-gray-100 text-gray-600'
                                }`}
                              >
                                =
                              </button>
                            </div>
                          </td>
                          <td
                            className={`px-3 py-2.5 text-right font-bold whitespace-nowrap ${
                              row.varianceQty === null
                                ? 'opacity-40'
                                : row.varianceQty < 0
                                  ? 'text-red-600 dark:text-red-400'
                                  : row.varianceQty > 0
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {row.varianceQty === null
                              ? '—'
                              : `${row.varianceQty > 0 ? '+' : ''}${fmtQty(row.varianceQty)} ${row.unit}`}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <input
                              type="number"
                              step="0.01"
                              value={row.rawRateStr !== '' ? row.rawRateStr : String(row.valuationRate)}
                              onChange={(e) => handleRateChange(row.id, e.target.value)}
                              className={`w-24 px-2 py-1 text-right text-xs rounded border ${inputCls}`}
                            />
                          </td>
                          <td
                            className={`px-3 py-2.5 text-right font-semibold whitespace-nowrap ${
                              row.varianceValue === null
                                ? 'opacity-40'
                                : row.varianceValue < 0
                                  ? 'text-red-600 dark:text-red-400'
                                  : row.varianceValue > 0
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {row.varianceValue === null ? '—' : fmtMoney(row.varianceValue)}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            {row.status === 'matched' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                                <CheckCircle2 size={12} /> Matched
                              </span>
                            )}
                            {row.status === 'shortage' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300">
                                <XCircle size={12} /> Shortage
                              </span>
                            )}
                            {row.status === 'excess' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                                <AlertTriangle size={12} /> Excess
                              </span>
                            )}
                            {row.status === 'pending' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 print:hidden">
                            <input
                              type="text"
                              list={`reason-list-${row.id}`}
                              value={row.reason}
                              onChange={(e) => handleReasonChange(row.id, e.target.value)}
                              placeholder={
                                row.status === 'shortage' || row.status === 'excess'
                                  ? 'Reason...'
                                  : 'Optional note'
                              }
                              className={`w-full px-2 py-1 text-xs rounded border ${inputCls}`}
                            />
                            <datalist id={`reason-list-${row.id}`}>
                              {REASON_PRESETS.map((preset) => (
                                <option key={preset} value={preset} />
                              ))}
                            </datalist>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* Physical Stock Register Tab */
        <div className={`rounded-xl border overflow-hidden ${cardBg}`}>
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Physical Stock Register</h2>
              <p className="text-xs opacity-70">
                Historical audit log of Physical Stock Verification &amp; Stock Journal adjustments (Tally Display &gt; Inventory Books &gt; Physical Stock Register)
              </p>
            </div>
            <button
              type="button"
              onClick={fetchRegister}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${cardBg}`}
            >
              <RefreshCw size={14} className={registerLoading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {registerLoading ? (
            <div className="p-12 text-center opacity-70">Loading Physical Stock Register...</div>
          ) : registerList.length === 0 ? (
            <div className="p-16 text-center opacity-70">
              <History size={40} className="mx-auto mb-3 opacity-40" />
              <p className="font-medium">No Physical Stock Vouchers posted yet.</p>
              <p className="text-xs mt-1">
                Count items in the "Book vs Physical Matching" tab and click "Post Physical Stock Voucher".
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead
                  className={`text-xs uppercase tracking-wider ${
                    isDark ? 'bg-gray-700/70 text-gray-300' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  <tr>
                    <th className="px-4 py-3 text-left">Date</th>
                    <th className="px-4 py-3 text-left">Voucher No</th>
                    <th className="px-4 py-3 text-left">Godown</th>
                    <th className="px-4 py-3 text-right">Items</th>
                    <th className="px-4 py-3 text-right">Matched</th>
                    <th className="px-4 py-3 text-right">Shortage</th>
                    <th className="px-4 py-3 text-right">Excess</th>
                    <th className="px-4 py-3 text-right">Net Diff Qty</th>
                    <th className="px-4 py-3 text-right">Net Diff Value</th>
                    <th className="px-4 py-3 text-center">Stock Journal</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {registerList.map((v) => (
                    <tr
                      key={v.id}
                      className={isDark ? 'hover:bg-gray-700/40' : 'hover:bg-blue-50/40'}
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        {fmtDate(v.voucher_date_ymd || v.voucher_date)}
                      </td>
                      <td className="px-4 py-3 font-semibold">{v.voucher_number}</td>
                      <td className="px-4 py-3 text-xs">{v.godown_name || 'All Godowns'}</td>
                      <td className="px-4 py-3 text-right">{v.total_items}</td>
                      <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                        {v.matched_items}
                      </td>
                      <td className="px-4 py-3 text-right text-red-600 dark:text-red-400 font-semibold">
                        {v.shortage_items}
                      </td>
                      <td className="px-4 py-3 text-right text-amber-600 dark:text-amber-400 font-semibold">
                        {v.excess_items}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {Number(v.net_variance_qty) > 0 ? '+' : ''}
                        {fmtQty(Number(v.net_variance_qty))}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold ${
                          Number(v.net_variance_value) < 0
                            ? 'text-red-600 dark:text-red-400'
                            : Number(v.net_variance_value) > 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {fmtMoney(Number(v.net_variance_value))}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {v.stock_journal_voucher_id ? (
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                            Adjusted
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                            Audit Only
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewVoucher(v)}
                            title="View Details"
                            className="p-1.5 rounded hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVoucher(v)}
                            title="Reverse & Delete"
                            className="p-1.5 rounded hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Post Physical Stock Voucher Modal */}
      {showPostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden ${
              isDark ? 'bg-gray-800 border-gray-700 text-gray-100' : 'bg-white border-gray-200 text-gray-900'
            }`}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h3 className="text-lg font-bold">Post Physical Stock Voucher</h3>
                <p className="text-xs opacity-70">
                  Saves verification to Physical Stock Register &amp; adjusts Book Stock
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Voucher Date</label>
                  <input
                    type="date"
                    value={voucherDate}
                    onChange={(e) => setVoucherDate(e.target.value)}
                    className={`w-full px-3 py-2 text-sm rounded-lg border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Voucher Number</label>
                  <input
                    type="text"
                    value={voucherNumber}
                    onChange={(e) => setVoucherNumber(e.target.value)}
                    className={`w-full px-3 py-2 text-sm rounded-lg border ${inputCls}`}
                  />
                </div>
              </div>

              <div
                className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                  isDark ? 'bg-gray-900/60 border-gray-700' : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex justify-between">
                  <span>Items Included:</span>
                  <span className="font-bold">{rowsToPost.length}</span>
                </div>
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Matched (No Variance):</span>
                  <span className="font-bold">{postPreview.matched}</span>
                </div>
                <div className="flex justify-between text-red-600 dark:text-red-400">
                  <span>Shortage Entries (Stock Out):</span>
                  <span className="font-bold">
                    {postPreview.shortageCount} items (-{fmtQty(postPreview.shortageQty)} Qty)
                  </span>
                </div>
                <div className="flex justify-between text-amber-600 dark:text-amber-400">
                  <span>Excess Entries (Stock In):</span>
                  <span className="font-bold">
                    {postPreview.excessCount} items (+{fmtQty(postPreview.excessQty)} Qty)
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-gray-200 dark:border-gray-700 font-bold">
                  <span>Net Variance Value:</span>
                  <span>{fmtMoney(postPreview.netValue)}</span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyToStockJournal}
                  onChange={(e) => setApplyToStockJournal(e.target.checked)}
                  className="mt-1"
                />
                <div>
                  <span className="font-semibold">
                    Auto-post Stock Journal Adjustment (Tally Physical Stock mode)
                  </span>
                  <p className="text-xs opacity-70">
                    Automatically posts Shortage/Excess adjustments to Stock Journal so your Book Stock updates to match Physical Stock.
                  </p>
                </div>
              </label>

              <div>
                <label className="block text-xs font-medium mb-1">Narration</label>
                <textarea
                  rows={2}
                  value={narration}
                  onChange={(e) => setNarration(e.target.value)}
                  className={`w-full px-3 py-2 text-sm rounded-lg border ${inputCls}`}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 px-6 py-4 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePostReconciliation}
                disabled={posting}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
              >
                {posting ? 'Saving...' : 'Confirm & Post'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Register Voucher Detail Modal */}
      {(detailModal || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className={`w-full max-w-4xl max-h-[85vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
              isDark ? 'bg-gray-800 border-gray-700 text-gray-100' : 'bg-white border-gray-200 text-gray-900'
            }`}
          >
            {detailLoading ? (
              <div className="p-12 text-center">Loading voucher details...</div>
            ) : (
              detailModal && (
                <>
                  <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <div>
                      <h3 className="text-lg font-bold">
                        Physical Stock Voucher: {detailModal.voucher.voucher_number}
                      </h3>
                      <p className="text-xs opacity-70">
                        Date: {fmtDate(detailModal.voucher.voucher_date_ymd || detailModal.voucher.voucher_date)} •{' '}
                        {detailModal.voucher.narration || 'No narration'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailModal(null)}
                      className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="overflow-y-auto flex-1">
                    <table className="w-full text-sm border-collapse">
                      <thead
                        className={`text-xs uppercase ${
                          isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        <tr>
                          <th className="px-4 py-2.5 text-left">Item</th>
                          <th className="px-4 py-2.5 text-left">Godown</th>
                          <th className="px-4 py-2.5 text-right">Book Qty</th>
                          <th className="px-4 py-2.5 text-right">Physical Qty</th>
                          <th className="px-4 py-2.5 text-right">Variance</th>
                          <th className="px-4 py-2.5 text-right">Diff Value</th>
                          <th className="px-4 py-2.5 text-center">Status</th>
                          <th className="px-4 py-2.5 text-left">Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {detailModal.entries.map((e) => (
                          <tr key={e.id}>
                            <td className="px-4 py-2.5 font-medium">{e.item_name}</td>
                            <td className="px-4 py-2.5 text-xs">{e.godown_name || '—'}</td>
                            <td className="px-4 py-2.5 text-right">
                              {fmtQty(Number(e.book_qty))} {e.unit}
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold">
                              {fmtQty(Number(e.physical_qty))} {e.unit}
                            </td>
                            <td
                              className={`px-4 py-2.5 text-right font-bold ${
                                Number(e.variance_qty) < 0
                                  ? 'text-red-500'
                                  : Number(e.variance_qty) > 0
                                    ? 'text-amber-500'
                                    : 'text-emerald-500'
                              }`}
                            >
                              {Number(e.variance_qty) > 0 ? '+' : ''}
                              {fmtQty(Number(e.variance_qty))}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {fmtMoney(Number(e.variance_value))}
                            </td>
                            <td className="px-4 py-2.5 text-center capitalize text-xs font-semibold">
                              {e.status}
                            </td>
                            <td className="px-4 py-2.5 text-xs opacity-75">{e.reason || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BooksMatchingReport;
