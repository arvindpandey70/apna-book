import React, { useState, useMemo, useRef, useEffect } from "react";
import { useAppContext } from "../../context/AppContext";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Filter, Building2, ListFilter } from "lucide-react";
import * as XLSX from "xlsx";
import { formatAggregatedQuantities } from "../../utils/formatQuantity";
import "./reports.css";
import PeriodFilter from "../common/PeriodFilter";
interface B2BTransactionLine {
  totalAmount: any;
  taxAmount: any;
  priority: any;
  outstanding: any;
  contractDetails?: {
    contractId: string;
    startDate: string;
    endDate: string;
    renewalTerms: string;
    volumeCommitments: number;
  };
  contactPerson: any;
  businessGSTIN: any;
  id: any;
  dueDate: any;
  netAmount: number;
  businessType: string;
  status: string;
  transactionType: string;
  businessName: any;
  voucherId: number;
  voucherNo: string;
  date: string;
  narration: string | null;
  referenceNo: string | null;
  subtotal: string;
  cgstTotal: string;
  sgstTotal: string;
  igstTotal: string;
  discountTotal: string;
  total: string;
  createdAt: string;
  partyId: number;
  partyName: string;
  partyGSTIN: string | null;
  itemId: number;
  itemName: string;
  hsnCode: string | null;
  quantity: string;
  unit: string | null;
  rate: string;
  amount: string;
  cgstRate: string;
  sgstRate: string;
  igstRate: string;
}

interface FilterState {
  dateRange: string;
  fromDate: string;
  toDate: string;
  businessFilter: string;
  transactionType: string;
  statusFilter: string;
  businessTypeFilter: string;
  priorityFilter: string;
  amountRangeMin: string;
  amountRangeMax: string;
}

type ViewType =
  | "detailed"
  | "columnar"
  | "extract"
  | "summary"
  | "partners"
  | "analytics"
  | "contracts";

const B2BPurchase: React.FC = () => {
  const { theme, units } = useAppContext();
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement | null>(null);

  const [transactions, setTransactions] = useState<B2BTransactionLine[]>([]);
  const [, setLoading] = useState(false);
  const [, setError] = useState<string | null>(null);

  // Example filters — can be moved to state and UI controlled
  const companyId = localStorage.getItem("company_id") || "";
  const ownerType = localStorage.getItem("supplier") || "";
  const ownerId =
    localStorage.getItem(
      ownerType === "employee" ? "employee_id" : "user_id"
    ) || "";

  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedView, setSelectedView] = useState<ViewType>("summary");
  const [selectedParty, setSelectedParty] = useState<string | null>(null);
  const [columnarDrillDown, setColumnarDrillDown] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    dateRange: "this-year",
    fromDate: new Date(new Date().getFullYear(), 0, 1)
      .toISOString()
      .split("T")[0],
    toDate: new Date().toISOString().split("T")[0],
    businessFilter: "",
    transactionType: "",
    statusFilter: "",
    businessTypeFilter: "",
    priorityFilter: "",
    amountRangeMin: "",
    amountRangeMax: "",
  });

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      // Safety filter: Ensure GST number exists (backend already filters, but double-check)
      const hasGstNumber =
        transaction.businessGSTIN &&
        String(transaction.businessGSTIN).trim() !== "";

      const transactionDate = new Date(transaction.date);
      const fromOk = !filters.fromDate || transactionDate >= new Date(filters.fromDate);
      const toOk = !filters.toDate || transactionDate <= new Date(filters.toDate);
      const dateInRange = fromOk && toOk;
      const businessMatch =
        !filters.businessFilter ||
        transaction.businessName
          .toLowerCase()
          .includes(filters.businessFilter.toLowerCase());
      const typeMatch =
        !filters.transactionType ||
        transaction.transactionType === filters.transactionType;
      const statusMatch =
        !filters.statusFilter || transaction.status === filters.statusFilter;
      const businessTypeMatch =
        !filters.businessTypeFilter ||
        transaction.businessType === filters.businessTypeFilter;
      // Implement amountRange filter if needed (parsing)
      if (
        filters.amountRangeMin &&
        transaction.netAmount < parseFloat(filters.amountRangeMin)
      )
        return false;
      if (
        filters.amountRangeMax &&
        transaction.netAmount > parseFloat(filters.amountRangeMax)
      )
        return false;

      return (
        hasGstNumber &&
        dateInRange &&
        businessMatch &&
        typeMatch &&
        statusMatch &&
        businessTypeMatch
      );
    });
  }, [transactions, filters]);

  // Update progress bar widths after render
  useEffect(() => {
    const progressBars = document.querySelectorAll(
      ".progress-bar[data-percentage]"
    );
    progressBars.forEach((bar) => {
      const percentage = bar.getAttribute("data-percentage");
      if (percentage && bar instanceof HTMLElement) {
        bar.style.width = `${percentage}%`;
      }
    });
  });

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleDateRangeChange = (range: string) => {
    if (range === "custom") {
      setFilters((prev) => ({
        ...prev,
        dateRange: range,
      }));
      return;
    }

    const today = new Date();
    let fromDate = new Date();
    let toDate = new Date();

    switch (range) {
      case "today":
        fromDate = toDate = today;
        break;
      case "this-week":
        fromDate = new Date(
          today.getTime() - today.getDay() * 24 * 60 * 60 * 1000
        );
        break;
      case "this-month":
        fromDate = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
      case "this-quarter": {
        const quarterStart = Math.floor(today.getMonth() / 3) * 3;
        fromDate = new Date(today.getFullYear(), quarterStart, 1);
        break;
      }
      case "this-year":
        fromDate = new Date(today.getFullYear(), 0, 1);
        break;
    }

    setFilters((prev) => ({
      ...prev,
      dateRange: range,
      fromDate: fromDate.toISOString().split("T")[0],
      toDate: toDate.toISOString().split("T")[0],
    }));
  };

  const handleExport = () => {
    const exportData = filteredTransactions.map((transaction) => ({
      "Transaction ID": transaction.id,
      Type: transaction.transactionType,
      "Business Name": transaction.businessName,
      GSTIN: transaction.businessGSTIN,
      "Contact Person": transaction.contactPerson,
      Date: transaction.date,
      "Total Amount": transaction.totalAmount,
      "Tax Amount": transaction.taxAmount,
      "Net Amount": transaction.netAmount,
      Status: transaction.status,
      Priority: transaction.priority,
      Outstanding: transaction.outstanding,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "B2B Transactions");
    XLSX.writeFile(
      wb,
      `B2B_Report_${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  //disabled block
  const isTabDisabled = (view: ViewType) => {
    return (
      view !== "columnar" &&
      view !== "extract" &&
      view !== "summary" &&
      view !== "detailed" &&
      view !== "partywise"
    );
  };

  const [saleData, setSaleData] = useState<any[]>([]);
  const [partyIds, setPartyIds] = useState<number[]>([]);

  const [ledger, setLedger] = useState<any[]>([]);
  const [matchedLedgers, setMatchedLedgers] = useState<any[]>([]);

  const [rawMatchedSales, setRawMatchedSales] = useState<any[]>([]);

  useEffect(() => {
    if (!companyId || !ownerType || !ownerId) return;

    const loadPurchaseVouchers = async () => {
      try {
        // Use purchase-report endpoint for detailed item data
        const url = `${import.meta.env.VITE_API_URL
          }/api/purchase-report?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`;

        const res = await fetch(url);
        const json = await res.json();

        let vouchers = [];
        if (Array.isArray(json)) {
          vouchers = json;
        } else if (Array.isArray(json?.data)) {
          vouchers = json.data;
        }

        // Map to expected structure
        const mappedVouchers = vouchers.map((v: any) => ({
          ...v,
          id: v.id,
          partyId: v.ledgerId || v.partyId,
          number: v.voucherNo || v.number,
          subtotal: v.taxableAmount || v.subtotal,
          total: v.netAmount || v.total,
          cgstTotal: v.cgstAmount || v.cgstTotal,
          sgstTotal: v.sgstAmount || v.sgstTotal,
          igstTotal: v.igstAmount || v.igstTotal,
        }));

        const allPartyIds = mappedVouchers
          .map((v: any) => v.partyId)
          .filter((id: any) => id !== null && id !== undefined);

        setSaleData(mappedVouchers);
        setPartyIds(allPartyIds);
      } catch (err) {
        console.error("Failed to fetch purchase report data:", err);
        setSaleData([]);
        setPartyIds([]);
      }
    };

    loadPurchaseVouchers();
  }, [companyId, ownerType, ownerId]);

  // ledger get

  useEffect(() => {
    const fetchLedger = async () => {
      try {
        const ledgerRes = await fetch(
          `${import.meta.env.VITE_API_URL
          }/api/ledger?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`
        );
        const ledgerData = await ledgerRes.json();
        setLedger(ledgerData || []);
      } catch (err) {
        console.error("Ledger fetch failed:", err);
        setLedger([]);
      }
    };

    fetchLedger();
  }, [companyId, ownerType, ownerId]);

  useEffect(() => {
    if (!partyIds.length || !ledger.length || !saleData.length) return;

    // 🔹 partyIds → Set (fast lookup)
    const partyIdSet = new Set(partyIds);

    const filteredLedgers = ledger.filter((l: any) => {
      return (
        partyIdSet.has(l.id) && l.gstNumber && String(l.gstNumber).trim() !== ""
      );
    });

    setMatchedLedgers(filteredLedgers);

    // 🔹 matched ledger ids ka Set
    const matchedLedgerIdSet = new Set(filteredLedgers.map((l: any) => l.id));

    const filteredSales = saleData.filter((s: any) =>
      matchedLedgerIdSet.has(s.partyId)
    );

    setRawMatchedSales(filteredSales);

  }, [partyIds, ledger, saleData]);

  const matchedSales = useMemo(() => {
    return rawMatchedSales.filter((s: any) => {
      if (!filters.fromDate && !filters.toDate) return true;
      if (!s.date) return false;
      const saleDate = new Date(s.date);
      saleDate.setHours(0, 0, 0, 0);

      if (filters.fromDate) {
        const from = new Date(filters.fromDate);
        from.setHours(0, 0, 0, 0);
        if (saleDate < from) return false;
      }

      if (filters.toDate) {
        const to = new Date(filters.toDate);
        to.setHours(23, 59, 59, 999);
        if (saleDate > to) return false;
      }

      return true;
    });
  }, [rawMatchedSales, filters.fromDate, filters.toDate]);

  // 🔹 Fetch purchase history for QTY and Rate
  const [purchaseHistory, setPurchaseHistory] = useState<any[]>([]);

  useEffect(() => {
    const fetchPurchaseHistory = async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_API_URL
          }/api/purchase-vouchers/purchase-history?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`
        );
        const resJson = await res.json();
        const rows = Array.isArray(resJson?.data)
          ? resJson.data
          : Array.isArray(resJson)
            ? resJson
            : [];

        setPurchaseHistory(rows);
      } catch (err) {
        console.error("Purchase history fetch failed", err);
        setPurchaseHistory([]);
      }
    };

    fetchPurchaseHistory();
  }, [companyId, ownerType, ownerId]);

  const purchaseHistoryMap = useMemo(() => {
    return new Map(purchaseHistory.map((h: any) => [h.voucherNumber, h]));
  }, [purchaseHistory]);

  const getQtyByVoucher = (voucherNo: string) => {
    const qty = purchaseHistoryMap.get(voucherNo)?.purchaseQuantity;
    return qty ? Math.abs(qty) : 0;
  };

  const getRateByVoucher = (voucherNo: string) => {
    return purchaseHistoryMap.get(voucherNo)?.rate || 0;
  };

  const getRateFromItems = (items: any[]) => {
    if (!items || !items.length) return 0;
    let consistentRate = -1;
    let isMixedRate = false;

    items.forEach((i: any) => {
      const rate = Number(i.rate || 0);
      if (consistentRate === -1) {
        consistentRate = rate;
      } else if (consistentRate !== rate) {
        isMixedRate = true;
      }
    });

    return isMixedRate ? 0 : (consistentRate === -1 ? 0 : consistentRate);
  };


  // 🔹 Ledger quick lookup (id → ledger)
  const ledgerMap = useMemo(() => {
    const map = new Map<number, any>();
    ledger.forEach((l: any) => {
      map.set(l.id, l);
    });
    return map;
  }, [ledger]);

  // 🔹 COLUMNAR DATA LOGIC
  const columnarData = useMemo(() => {
    let vouchersToProcess = matchedSales;
    if (columnarDrillDown) {
      vouchersToProcess = matchedSales.filter(v => {
        const partyName = v.partyName || ledgerMap.get(v.partyId)?.name;
        if (partyName === columnarDrillDown) return true;
        if (v.items) {
          return v.items.some((item: any) =>
            item.purchaseLedgerName === columnarDrillDown ||
            item.cgstLedgerName === columnarDrillDown ||
            item.sgstLedgerName === columnarDrillDown ||
            item.igstLedgerName === columnarDrillDown ||
            item.tdsLedgerName === columnarDrillDown
          );
        }
        return false;
      });
    }

    if (!vouchersToProcess.length) return { headers: [], rows: [] };

    const purchaseColumns = new Set<string>();
    const taxColumns = new Set<string>();

    // 1. Collect Columns
    matchedSales.forEach((voucher: any) => {
      if (voucher.items) {
        voucher.items.forEach((item: any) => {
          if (item.purchaseLedgerName)
            purchaseColumns.add(item.purchaseLedgerName);
          if (item.cgstLedgerName) taxColumns.add(item.cgstLedgerName);
          if (item.sgstLedgerName) taxColumns.add(item.sgstLedgerName);
          if (item.igstLedgerName) taxColumns.add(item.igstLedgerName);
          if (item.tdsLedgerName) taxColumns.add(item.tdsLedgerName);
        });
      }
    });

    const sortedPurchaseCols = Array.from(purchaseColumns).sort();
    const sortedTaxCols = Array.from(taxColumns).sort();
    const allDynamicCols = [...sortedPurchaseCols, ...sortedTaxCols];

    // 2. Prepare Rows
    const rows = vouchersToProcess.map((voucher: any) => {
      const row: any = {
        id: voucher.id,
        date: voucher.date,
        partyName: voucher.partyName || ledgerMap.get(voucher.partyId)?.name,
        voucherNo: voucher.number,
        total: Number(voucher.total || 0),
        quantity: 0,
        rate: 0,
        items: voucher.items,
      };

      let totalQty = 0;
      let consistentRate = -1;
      let isMixedRate = false;

      if (voucher.items) {
        voucher.items.forEach((i: any) => {
          const qty = Number(i.quantity || 0);
          const rate = Number(i.rate || 0);
          totalQty += qty;

          if (consistentRate === -1) {
            consistentRate = rate;
          } else if (consistentRate !== rate) {
            isMixedRate = true;
          }

          // Purchase Ledger Amount
          if (i.purchaseLedgerName) {
            row[i.purchaseLedgerName] =
              (row[i.purchaseLedgerName] || 0) + Number(i.amount || 0);
          }
        });

        // Taxes
        const vCgstLedgers = new Set<string>();
        const vSgstLedgers = new Set<string>();
        const vIgstLedgers = new Set<string>();
        const vTdsLedgers = new Set<string>();

        voucher.items.forEach((item: any) => {
          if (item.cgstLedgerName) vCgstLedgers.add(item.cgstLedgerName);
          if (item.sgstLedgerName) vSgstLedgers.add(item.sgstLedgerName);
          if (item.igstLedgerName) vIgstLedgers.add(item.igstLedgerName);
          if (item.tdsLedgerName) vTdsLedgers.add(item.tdsLedgerName);
        });

        if (vCgstLedgers.size > 0) {
          const first = Array.from(vCgstLedgers)[0];
          row[first] = (row[first] || 0) + Number(voucher.cgstTotal || 0);
        }
        if (vSgstLedgers.size > 0) {
          const first = Array.from(vSgstLedgers)[0];
          row[first] = (row[first] || 0) + Number(voucher.sgstTotal || 0);
        }
        if (vIgstLedgers.size > 0) {
          const first = Array.from(vIgstLedgers)[0];
          row[first] = (row[first] || 0) + Number(voucher.igstTotal || 0);
        }
        if (vTdsLedgers.size > 0) {
          const first = Array.from(vTdsLedgers)[0];
          // TDS is usually a deduction, but for columnar expense booking it might be shown positively or negatively.
          // In purchase report, TDS is deducted from total payable but is a liability.
          // Let's just show the amount.
          row[first] = (row[first] || 0) + Number(voucher.tdsAmount || 0);
        }
      }

      row.quantity = totalQty;
      row.rate = isMixedRate ? 0 : consistentRate === -1 ? 0 : consistentRate;

      return row;
    });

    rows.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return { headers: allDynamicCols, rows };
  }, [matchedSales, ledgerMap, columnarDrillDown]);

  // 🔹 MONTHLY DATA LOGIC
  const MONTHS = [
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

  const monthIndexToName: Record<number, string> = {
    0: "January",
    1: "February",
    2: "March",
    3: "April",
    4: "May",
    5: "June",
    6: "July",
    7: "August",
    8: "September",
    9: "October",
    10: "November",
    11: "December",
  };

  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  const filteredDetailedData = useMemo(() => {
    let data = [...matchedSales];

    if (selectedMonth) {
      data = data.filter((item) => {
        if (!item.date) return false;
        const d = new Date(item.date);
        const monthName = monthIndexToName[d.getMonth()];
        return monthName === selectedMonth;
      });
    }

    if (selectedParty) {
      data = data.filter((item) => {
        const partyName = item.partyName || ledgerMap.get(item.partyId)?.name;
        return partyName === selectedParty;
      });
    }

    data.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return data;
  }, [matchedSales, selectedMonth, selectedParty, ledgerMap]);

  const summaryData = useMemo(() => {
    const map: Record<string, { debit: number; closingBalance: number }> = {};
    MONTHS.forEach((m) => {
      map[m] = { debit: 0, closingBalance: 0 };
    });

    matchedSales.forEach((row) => {
      if (!row.date || !row.total) return;

      const d = new Date(row.date);
      const monthName = monthIndexToName[d.getMonth()];
      const amount = Number(row.total) || 0;

      if (map[monthName]) {
        map[monthName].debit += amount;
      }
    });

    let runningTotal = 0;
    MONTHS.forEach((m) => {
      runningTotal += map[m].debit;
      map[m].closingBalance = runningTotal;
    });

    return map;
  }, [matchedSales]);

  const totalPurchaseValue = useMemo(() => {
    return matchedSales.reduce((sum, row) => sum + (Number(row.total) || 0), 0);
  }, [matchedSales]);

  // 🔹 EXTRACT LOGIC (Group by Ledger Groups like 'Purchase Accounts', 'Duties & Taxes')
  const extractData = useMemo(() => {
    const groups: Record<
      string,
      {
        totalDebit: number;
        totalCredit: number;
        transactions: {
          name: string;
          debit: number;
          credit: number;
        }[];
      }
    > = {};

    const addToGroup = (groupName: string, name: string, debit: number, credit: number) => {
      if (!groups[groupName]) {
        groups[groupName] = {
          totalDebit: 0,
          totalCredit: 0,
          transactions: [],
        };
      }

      groups[groupName].totalDebit += debit;
      groups[groupName].totalCredit += credit;

      const existing = groups[groupName].transactions.find((t) => t.name === name);
      if (existing) {
        existing.debit += debit;
        existing.credit += credit;
      } else {
        groups[groupName].transactions.push({
          name: name,
          debit: debit,
          credit: credit,
        });
      }
    };

    matchedSales.forEach((voucher: any) => {
      // 1️⃣ PARTY SIDE (Credit / Liability - Sundry Creditors)
      const groupName = voucher.groupName || "Sundry Creditors";
      const partyAmount = Number(voucher.netAmount || voucher.total || 0);
      addToGroup(groupName, voucher.partyName || "Unknown Party", 0, partyAmount);

      // 2️⃣ PURCHASE SIDE (Debit / Expense) via Items
      const seenTaxInItems = { cgst: false, sgst: false, igst: false };

      if (voucher.items && voucher.items.length > 0) {
        voucher.items.forEach((item: any) => {
          const lName = (item.purchaseLedgerName || "").toLowerCase();
          const gName = (item.purchaseLedgerGroupName || "").toLowerCase();

          let itemGroupName = "Purchase Account";
          const isTax = gName.includes("duties") || gName.includes("tax") ||
            lName.includes("cgst") || lName.includes("sgst") || lName.includes("igst") || lName.includes("utgst");

          if (isTax) {
            itemGroupName = "Duties & Taxes";
            if (lName.includes("cgst")) seenTaxInItems.cgst = true;
            if (lName.includes("sgst") || lName.includes("utgst")) seenTaxInItems.sgst = true;
            if (lName.includes("igst")) seenTaxInItems.igst = true;
          }

          const itemAmount = Number(item.amount || 0);
          addToGroup(itemGroupName, item.purchaseLedgerName || "Unknown Purchase Ledger", itemAmount, 0);
        });
      }

      // 3️⃣ DUTIES & TAXES (Debit / Asset - Input Tax)
      const taxGroupName = "Duties & Taxes";

      // Extract Unique Tax Ledger Names from Items
      const cgstLedgers = new Set<string>();
      const sgstLedgers = new Set<string>();
      const igstLedgers = new Set<string>();
      const tdsLedgers = new Set<string>();

      if (voucher.items) {
        voucher.items.forEach((i: any) => {
          if (i.cgstLedgerName) cgstLedgers.add(i.cgstLedgerName);
          if (i.sgstLedgerName) sgstLedgers.add(i.sgstLedgerName);
          if (i.igstLedgerName) igstLedgers.add(i.igstLedgerName);
          if (i.tdsLedgerName) tdsLedgers.add(i.tdsLedgerName);
        });
      }

      const cgst = seenTaxInItems.cgst ? 0 : Number(voucher.cgstTotal || 0);
      const sgst = seenTaxInItems.sgst ? 0 : Number(voucher.sgstTotal || 0);
      const igst = seenTaxInItems.igst ? 0 : Number(voucher.igstTotal || 0);
      const tds = Number(voucher.tdsAmount || 0);

      let cgstName = "Input CGST";
      let sgstName = "Input SGST";
      let igstName = "Input IGST";

      if (voucher.items && voucher.items.length > 0) {
        const cItem = voucher.items.find((i: any) => i.cgstLedgerName);
        if (cItem) cgstName = cItem.cgstLedgerName;

        const sItem = voucher.items.find((i: any) => i.sgstLedgerName);
        if (sItem) sgstName = sItem.sgstLedgerName;

        const iItem = voucher.items.find((i: any) => i.igstLedgerName);
        if (iItem) igstName = iItem.igstLedgerName;
      }

      const finalCgstName = cgstLedgers.size > 0 ? Array.from(cgstLedgers).join(", ") : cgstName;
      const finalSgstName = sgstLedgers.size > 0 ? Array.from(sgstLedgers).join(", ") : sgstName;
      const finalIgstName = igstLedgers.size > 0 ? Array.from(igstLedgers).join(", ") : igstName;

      if (cgst > 0) {
        addToGroup(taxGroupName, finalCgstName, cgst, 0);
      }
      if (sgst > 0) {
        addToGroup(taxGroupName, finalSgstName, sgst, 0);
      }
      if (igst > 0) {
        addToGroup(taxGroupName, finalIgstName, igst, 0);
      }
      if (tds > 0) {
        addToGroup(taxGroupName, Array.from(tdsLedgers).join(", ") || "TDS Payable", 0, tds);
      }
    });

    return groups;
  }, [matchedSales]);

  // 🔹 PARTY WISE DATA LOGIC
  const partyWiseData = useMemo(() => {
    const parties: Record<string, {
      partyName: string;
      gstin: string;
      totalAmount: number;
      count: number;
    }> = {};

    matchedSales.forEach(v => {
      const partyName = v.partyName || ledgerMap.get(v.partyId)?.name || "Unknown Party";
      if (!parties[partyName]) {
        parties[partyName] = {
          partyName: partyName,
          gstin: ledgerMap.get(v.partyId)?.gstNumber || "N/A",
          totalAmount: 0,
          count: 0
        };
      }
      parties[partyName].totalAmount += Number(v.netAmount || v.total || 0);
      parties[partyName].count += 1;
    });

    return Object.values(parties).sort((a, b) => a.partyName.localeCompare(b.partyName));
  }, [matchedSales, ledgerMap]);

  const detailedTotals = useMemo(() => {
    return filteredDetailedData.reduce((acc, sale) => {
      acc.qty += Number(getQtyByVoucher(sale.number)) || 0;
      acc.subtotal += Number(sale.subtotal || 0);
      acc.igst += Number(sale.igstTotal || 0);
      acc.cgst += Number(sale.cgstTotal || 0);
      acc.sgst += Number(sale.sgstTotal || 0);
      acc.total += Number(sale.total || 0);
      return acc;
    }, { qty: 0, subtotal: 0, igst: 0, cgst: 0, sgst: 0, total: 0 });
  }, [filteredDetailedData, purchaseHistoryMap]);

  const columnarTotals = useMemo(() => {
    const totals: any = { quantity: 0, total: 0 };
    columnarData.headers.forEach(h => totals[h] = 0);

    columnarData.rows.forEach(row => {
      totals.quantity += Number(row.quantity || 0);
      totals.total += Number(row.total || 0);
      columnarData.headers.forEach(h => {
        totals[h] += Number(row[h] || 0);
      });
    });
    return totals;
  }, [columnarData]);

  return (
    <div className="pt-[56px] px-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <button
            onClick={() => navigate("/app/reports")}
            title="Back to Reports"
            className={`p-2 rounded-lg mr-3 ${theme === "dark"
              ? "bg-gray-700 hover:bg-gray-600 text-white"
              : "bg-gray-100 hover:bg-gray-200 text-gray-700"
              }`}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold flex items-center">
              <Building2 className="mr-2 text-blue-600" size={28} />
              B2B Pruchase Management
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Business-to-Business transactions and partnerships
            </p>
            <p className="text-xs text-blue-600 mt-1">
              📊{" "}
              <strong>
                Auto-populated from Ledgers with GSTIN/UIN numbers
              </strong>{" "}
              |
              <span className="ml-2">
                B2C transactions come from ledgers without GSTIN/UIN
              </span>
            </p>
          </div>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setShowFilterPanel(!showFilterPanel)}
            title="Toggle Filters"
            className={`p-2 rounded-lg ${showFilterPanel
              ? theme === "dark"
                ? "bg-blue-600"
                : "bg-blue-500 text-white"
              : theme === "dark"
                ? "bg-gray-700 hover:bg-gray-600"
                : "bg-gray-100 hover:bg-gray-200"
              }`}
          >
            <Filter size={16} />
          </button>
          <button
            onClick={handleExport}
            title="Export to Excel"
            className={`p-2 rounded-lg ${theme === "dark"
              ? "bg-gray-700 hover:bg-gray-600"
              : "bg-gray-100 hover:bg-gray-200"
              }`}
          >
            <Download size={16} />
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilterPanel && (
        <div
          className={`p-4 rounded-xl border mb-6 ${
            theme === "dark" ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200 shadow-sm"
          }`}
        >
          <PeriodFilter
            theme={theme}
            fromDate={filters.fromDate}
            toDate={filters.toDate}
            onDateChange={(f, t) =>
              setFilters((prev) => ({
                ...prev,
                fromDate: f,
                toDate: t,
                dateRange: !f && !t ? "all" : "custom",
              }))
            }
          />
        </div>
      )}

      {/* View Selector */}
      <div className="flex space-x-2 mb-6 overflow-x-auto">
        {(
          [
            "summary",
            "detailed",
            "extract",
            "columnar",
            "partywise",
            "partners",
            "analytics",
            "contracts",
          ] as ViewType[]
        ).map((view) => {
          const disabled = isTabDisabled(view);

          return (
            <button
              key={view}
              disabled={disabled}
              onClick={() => {
                if (!disabled) {
                  setSelectedView(view);
                  if (view !== 'detailed') {
                    setSelectedMonth(null);
                    setSelectedParty(null);
                  }
                  if (view !== 'detailed' && view !== 'columnar') {
                    setColumnarDrillDown(null);
                  }
                }
              }}
              className={`px-4 py-2 rounded-lg capitalize whitespace-nowrap
          ${selectedView === view
                  ? theme === "dark"
                    ? "bg-blue-600 text-white"
                    : "bg-blue-500 text-white"
                  : theme === "dark"
                    ? "bg-gray-700"
                    : "bg-gray-200"
                }
          ${disabled
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-blue-400 hover:text-white"
                }
        `}
              title={disabled ? "Coming soon" : view}
            >
              {view}
            </button>
          );
        })}
      </div>

      <div ref={printRef}>

        {/* Summary View */}
        {selectedView === "summary" && (
          <div
            className={`rounded-lg overflow-hidden mb-6 ${theme === "dark"
              ? "bg-gray-800 text-white"
              : "bg-white text-black"
              }`}
          >
            {/* 🔹 TOP BORDER */}
            <div className="border-t border-b border-gray-400">
              {/* Header */}
              <div className="grid grid-cols-4 px-4 py-2 font-semibold border-b border-gray-400">
                <div>Particulars</div>
                <div className="text-right">Debit</div>
                <div className="text-right">Credit</div>
                <div className="text-right">Closing</div>
              </div>

              {/* Month Rows */}
              {MONTHS.map((month) => {
                const row = summaryData[month] || {
                  debit: 0,
                  closingBalance: 0,
                };

                return (
                  <div
                    key={month}
                    onClick={() => {
                      setSelectedMonth(month);
                      setSelectedView("detailed");
                    }}
                    className={`grid grid-cols-4 px-4 py-2 text-sm cursor-pointer ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
                  >
                    <div className="font-medium">{month}</div>

                    {/* Debit (Purchase Value) */}
                    <div className="text-right font-mono">
                      {row.debit ? row.debit.toLocaleString("en-IN", { minimumFractionDigits: 2 }) : ""}
                    </div>

                    {/* Credit (Empty) */}
                    <div className="text-right opacity-40"></div>

                    {/* Closing */}
                    <div className="text-right font-mono">
                      {row.closingBalance
                        ? row.closingBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })
                        : ""}
                    </div>
                  </div>
                );
              })}

              {/* 🔹 BOTTOM BORDER + GRAND TOTAL */}
              <div className="border-t border-gray-400">
                <div className="grid grid-cols-4 px-4 py-3 font-bold">
                  <div>Grand Total</div>
                  <div className="text-right font-mono">
                    {totalPurchaseValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <div className="text-right opacity-40">—</div>
                  <div className="text-right font-mono">
                    {totalPurchaseValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Detailed (Transactions) View */}
        {selectedView === 'detailed' && (
          <div className={`p-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-white shadow'
            }`}>
            <div className="flex justify-between items-center mb-4">
              <div className="flex flex-wrap items-center gap-4">
                <h3 className="text-lg font-semibold">
                  Detailed Transactions {selectedMonth ? `(${selectedMonth})` : ''}
                </h3>
                {selectedParty && (
                  <div className={`px-2 py-1 rounded text-sm flex items-center ${theme === 'dark' ? 'bg-blue-900/40 text-blue-200' : 'bg-blue-50 text-blue-700 border border-blue-100'}`}>
                    <span className="font-medium">Party: {selectedParty}</span>
                    <button onClick={() => setSelectedParty(null)} className="ml-2 hover:text-red-500 font-bold">×</button>
                  </div>
                )}
              </div>
              {(selectedMonth || selectedParty) && (
                <button
                  onClick={() => {
                    setSelectedMonth(null);
                    setSelectedParty(null);
                  }}
                  className="text-sm text-blue-500 hover:text-blue-700 underline"
                >
                  Clear All Filters
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={`${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                  <tr>
                    <th className="text-left p-3">Supplier</th>
                    <th className="text-left p-3">Voucher No</th>
                    <th className="text-left p-3">GST No</th>
                    <th className="text-left p-3">QTY</th>
                    <th className="text-left p-3">Rate</th>
                    <th className="text-left p-3">Amount</th>
                    <th className="text-left p-3">IGST</th>
                    <th className="text-left p-3">CGST</th>
                    <th className="text-left p-3">SGST</th>
                    <th className="text-left p-3">Total Amount</th>
                    <th className="text-left p-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDetailedData.map((sale: any, index: number) => {
                    const partyLedger = ledgerMap.get(sale.partyId);

                    return (
                      <tr key={sale.id || index} className={`border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                        }`}>
                        {/* Supplier */}
                        <td className="p-3">
                          <div className="font-medium">{partyLedger?.name || "Unknown Party"}</div>
                        </td>

                        {/* Voucher No */}
                        <td className="p-3 font-mono">{sale.number}</td>

                        {/* GST No */}
                        <td className="p-3">
                          {partyLedger?.gstNumber || "-"}
                        </td>

                        {/* QTY */}
                        <td className="p-3">{formatAggregatedQuantities(sale.items, units)}</td>

                        {/* Rate */}
                        <td className="p-3">
                          {getRateFromItems(sale.items) > 0
                            ? getRateFromItems(sale.items).toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                              })
                            : "-"}
                        </td>

                        {/* Amount (Taxable) */}
                        <td className="p-3">₹{Number(sale.subtotal || 0).toFixed(2)}</td>

                        {/* IGST */}
                        <td className="p-3">{sale.igstTotal || 0}</td>

                        {/* CGST */}
                        <td className="p-3">{sale.cgstTotal || 0}</td>

                        {/* SGST */}
                        <td className="p-3">{sale.sgstTotal || 0}</td>

                        {/* Total Amount */}
                        <td className="p-3 font-semibold">₹{Number(sale.total || 0).toFixed(2)}</td>

                        {/* Date */}
                        <td className="p-3">{new Date(sale.date).toLocaleDateString('en-IN')}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className={`${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'}`}>
                  <tr className="font-bold border-t border-gray-400">
                    <td className="p-3">Grand Total</td>
                    <td className="p-3"></td>
                    <td className="p-3"></td>
                    <td className="p-3">{detailedTotals.qty}</td>
                    <td className="p-3"></td>
                    <td className="p-3">₹{detailedTotals.subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                    <td className="p-3">{detailedTotals.igst || 0}</td>
                    <td className="p-3">{detailedTotals.cgst || 0}</td>
                    <td className="p-3">{detailedTotals.sgst || 0}</td>
                    <td className="p-3 font-semibold">₹{detailedTotals.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                    <td className="p-3"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}


        {/* Extract View */}
        {selectedView === "extract" && (
          <div
            className={`p-6 rounded-lg ${theme === "dark" ? "bg-gray-800" : "bg-white shadow"
              }`}
          >
            <h3 className="text-lg font-semibold mb-4">Account Head-wise Extract</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead
                  className={`${theme === "dark" ? "bg-gray-700" : "bg-gray-50"
                    }`}
                >
                  <tr>
                    <th className="px-4 py-3 text-left font-medium w-1/2">
                      Particulars
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Debit
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Credit
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {Object.entries(extractData).map(
                    ([groupName, group]) => (
                      <React.Fragment key={groupName}>
                        {/* 🔹 Group Header */}
                        <tr
                          className={`${theme === "dark" ? "bg-gray-700/50" : "bg-gray-100"
                            } font-bold`}
                        >
                          <td className="px-4 py-3 text-left text-blue-600">
                            {groupName}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {group.totalDebit > 0
                              ? group.totalDebit.toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                              })
                              : "-"}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {group.totalCredit > 0
                              ? group.totalCredit.toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                              })
                              : "-"}
                          </td>
                        </tr>

                        {/* 🔹 Transactions Under Group */}
                        {group.transactions.map((txn, index) => (
                          <tr
                            key={`${groupName}-${index}`}
                            className={`hover:bg-opacity-50 ${theme === "dark"
                              ? "hover:bg-gray-700"
                              : "hover:bg-gray-50"
                              }`}
                          >
                            <td
                              className="px-4 py-2 pl-8 text-sm italic cursor-pointer text-blue-600 hover:underline"
                              onClick={() => {
                                setColumnarDrillDown(txn.name);
                                setSelectedView("columnar");
                              }}
                            >
                              {txn.name}
                            </td>

                            <td className="px-4 py-2 text-right text-sm font-mono">
                              {txn.debit > 0
                                ? txn.debit.toLocaleString("en-IN", {
                                  minimumFractionDigits: 2,
                                })
                                : "-"}
                            </td>

                            <td className="px-4 py-2 text-right text-sm font-mono">
                              {txn.credit > 0
                                ? txn.credit.toLocaleString("en-IN", {
                                  minimumFractionDigits: 2,
                                })
                                : "-"}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    )
                  )}

                  {/* No Data */}
                  {Object.keys(extractData).length === 0 && (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-8 text-center opacity-50"
                      >
                        No extraction data available.
                      </td>
                    </tr>
                  )}
                </tbody>
                {/* 🔹 Grand Total */}
                <tfoot
                  className={`${theme === "dark" ? "bg-gray-700" : "bg-gray-100"
                    }`}
                >
                  <tr className="font-semibold">
                    <td className="px-4 py-3">Grand Total</td>

                    <td className="px-4 py-3 text-right font-mono">
                      {Object.values(extractData)
                        .reduce((sum, group) => sum + group.totalDebit, 0)
                        .toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                        })}
                    </td>

                    <td className="px-4 py-3 text-right font-mono">
                      {Object.values(extractData)
                        .reduce((sum, group) => sum + group.totalCredit, 0)
                        .toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                        })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Columnar View */}
        {selectedView === "columnar" && (
          <div
            className={`p-6 rounded-lg ${theme === "dark" ? "bg-gray-800" : "bg-white shadow"
              }`}
          >
            <h3 className="text-lg font-semibold mb-4">Columnar Report</h3>
            {columnarDrillDown && (
              <div className="p-2 mb-4 bg-blue-50 dark:bg-blue-900/20 rounded flex items-center justify-between">
                <span className="text-sm font-medium">
                  Filtered by: <span className="font-bold">{columnarDrillDown}</span>
                </span>
                <button
                  onClick={() => setColumnarDrillDown(null)}
                  className={`text-xs px-2 py-1 border rounded hover:bg-opacity-80 ${theme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}
                >
                  Clear Filter
                </button>
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead
                  className={`${theme === "dark" ? "bg-gray-700" : "bg-gray-50"
                    }`}
                >
                  <tr>
                    <th className="px-2 py-3 text-left font-medium min-w-[100px]">
                      Date
                    </th>
                    <th className="px-2 py-3 text-left font-medium min-w-[200px]">
                      Particulars
                    </th>
                    <th className="px-2 py-3 text-left font-medium">Vch No.</th>
                    <th className="px-2 py-3 text-right font-medium">
                      Quantity
                    </th>
                    <th className="px-2 py-3 text-right font-medium">Rate</th>
                    <th className="px-2 py-3 text-right font-medium">Total</th>
                    {columnarData.headers.map((col) => (
                      <th
                        key={col}
                        className="px-2 py-3 text-right font-medium whitespace-nowrap"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {columnarData.rows.map((row, index) => (
                    <tr
                      key={row.id || index}
                      className={`hover:bg-opacity-50 ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-50"
                        }`}
                    >
                      <td className="px-2 py-2">
                        {new Date(row.date).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-2 py-2 text-right font-medium">{row.partyName}</td>
                      <td className="px-2 py-2">{row.voucherNo}</td>
                      <td className="px-2 py-2 text-right">{formatAggregatedQuantities(row.items, units)}</td>
                      <td className="px-2 py-2 text-right">
                        {row.rate > 0
                          ? row.rate.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                          })
                          : "-"}
                      </td>
                      <td className="px-2 py-2 text-right font-semibold">
                        {row.total?.toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      {columnarData.headers.map((col) => (
                        <td key={col} className="px-2 py-2 text-right text-xs">
                          {row[col]
                            ? Number(row[col]).toLocaleString("en-IN", {
                              minimumFractionDigits: 2,
                            })
                            : "-"}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {columnarData.rows.length === 0 && (
                    <tr>
                      <td
                        colSpan={6 + columnarData.headers.length}
                        className="px-4 py-8 text-center opacity-50"
                      >
                        No transactions found.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className={`${theme === "dark" ? "bg-gray-700" : "bg-gray-100"}`}>
                  <tr className="font-bold border-t border-gray-400">
                    <td className="px-2 py-3" colSpan={3}>Grand Total</td>
                    <td className="px-2 py-3 text-right">{columnarTotals.quantity}</td>
                    <td className="px-2 py-3 text-right"></td>
                    <td className="px-2 py-3 text-right font-semibold">
                      {columnarTotals.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    {columnarData.headers.map((h) => (
                      <td key={h} className="px-2 py-3 text-right">
                        {columnarTotals[h] ? columnarTotals[h].toLocaleString("en-IN", { minimumFractionDigits: 2 }) : "-"}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}


        {/* Transactions View */}

        {/* Party-wise View */}
        {selectedView === "partywise" && (
          <div className={`p-6 rounded-lg ${theme === "dark" ? "bg-gray-800" : "bg-white shadow"}`}>
            <h3 className="text-lg font-semibold mb-4">Party-wise Summary</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className={`${theme === "dark" ? "bg-gray-700" : "bg-gray-50"}`}>
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Party Name</th>
                    <th className="px-4 py-3 text-left font-medium">GSTIN</th>
                    <th className="px-4 py-3 text-right font-medium">Transactions</th>
                    <th className="px-4 py-3 text-right font-medium">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {partyWiseData.map((party, index) => (
                    <tr key={index} className={`hover:bg-opacity-50 ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-50"}`}>
                      <td
                        className="px-4 py-3 font-medium text-blue-600 cursor-pointer hover:underline"
                        onClick={() => {
                          setSelectedParty(party.partyName);
                          setSelectedView("detailed");
                        }}
                      >
                        {party.partyName}
                      </td>
                      <td className="px-4 py-3">{party.gstin}</td>
                      <td className="px-4 py-3 text-right">{party.count}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold">
                        ₹{party.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  {partyWiseData.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center opacity-50">No party data available.</td>
                    </tr>
                  )}
                </tbody>
                <tfoot className={`${theme === "dark" ? "bg-gray-700" : "bg-gray-100"}`}>
                  <tr className="font-bold">
                    <td colSpan={3} className="px-4 py-3 text-right">Grand Total</td>
                    <td className="px-4 py-3 text-right font-mono">
                      ₹{partyWiseData.reduce((sum, p) => sum + p.totalAmount, 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Partners View */}
        {selectedView === "partners" && <></>}

        {/* Analytics View */}
        {selectedView === "analytics" && <></>}

        {/* Contracts View */}
        {selectedView === "contracts" && <></>}
      </div>

      {/* Pro Tip */}
      <div
        className={`mt-6 p-4 rounded-lg ${theme === "dark" ? "bg-gray-800" : "bg-blue-50"
          }`}
      >
        <p className="text-sm">
          <span className="font-semibold">Pro Tip:</span> Use the B2B module to
          manage large-scale business relationships, track contract performance,
          and analyze partnership profitability. Set up automated workflows for
          better efficiency.
        </p>
      </div>
    </div>
  );
};

export default B2BPurchase;
