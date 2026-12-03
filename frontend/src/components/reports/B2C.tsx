import React, { useState, useMemo, useRef, useEffect, type Key, type ReactNode } from 'react';
import { useAppContext } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { formatSingleQuantity, formatAggregatedQuantities } from '../../utils/formatQuantity';
import axios from 'axios';
import {
  ArrowLeft,
  Download,
  Filter,
  Eye,
  User,
  ShoppingBag,
  TrendingUp,
  DollarSign,
  Star,
  ListFilter
} from 'lucide-react';
import * as XLSX from 'xlsx';
import './reports.css';
import PeriodFilter from '../common/PeriodFilter';
interface Customer {
  totalSpent: number;
  id: Key | null | undefined;
  name: ReactNode;
  totalOrders: ReactNode;
  status: string;
  customerId: number;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  registrationDate: string;
  lastActivity: string;
  customerSegment: string;
  loyaltyPoints: number;
}

interface FilterState {
  dateRange: string;
  fromDate: string;
  toDate: string;
  customerFilter: string;
  paymentMethod: string;
  orderStatus: string;
  customerSegment: string;
  source: string;
  amountRangeMin: string;
  amountRangeMax: string;
}
interface Order {
  source: string;
  totalAmount: any;
  discount: any;
  taxAmount: any;
  paymentStatus: any;
  loyaltyPointsEarned: any;
  id: Key | null | undefined;
  items: any[];
  loyaltyPointsUsed: number;
  paymentMethod: string;
  orderId: number;
  orderNumber: string;
  orderDate: string;
  customerName: string;
  netAmount: number;
  orderStatus: string;
  gstNumber?: string | null; // For filtering - should always be null/empty for B2C
}

type ViewType = 'detailed' | 'columnar' | 'extract' | 'summary' | 'partywise' | 'analytics';

const B2C: React.FC = () => {
  const { theme, units } = useAppContext();
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);

  // For display (similar to B2CHsn)
  const [selectedView, setSelectedView] = useState<ViewType>('summary');
  const [saleData, setSaleData] = useState<any[]>([]);
  const [partyIds, setPartyIds] = useState<number[]>([]);
  const [ledger, setLedger] = useState<any[]>([]);
  const [rawMatchedSales, setRawMatchedSales] = useState<any[]>([]);
  const [selectedParty, setSelectedParty] = useState<string | null>(null);
  const [salesHistory, setSalesHistory] = useState<any[]>([]);

  // Get auth parameters from localStorage
  // Try multiple keys as different parts of the app may use different keys
  const company_id = localStorage.getItem('company_id') || '';
  const owner_type = localStorage.getItem('userType') || localStorage.getItem('supplier') || localStorage.getItem('owner_type') || '';
  const owner_id = localStorage.getItem('employee_id') || localStorage.getItem('user_id') || '';

  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    dateRange: 'this-year',
    fromDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    toDate: new Date().toISOString().split('T')[0],
    customerFilter: '',
    paymentMethod: '',
    orderStatus: '',
    customerSegment: '',
    source: '',
    amountRangeMin: '',
    amountRangeMax: ''
  });
  useEffect(() => {
    // Validate required parameters before making API calls
    if (!company_id) {
      setError('Company ID is missing. Please log in again.');
      setLoading(false);
      return;
    }

    if (!owner_type) {
      setError('User type is missing. Please log in again.');
      setLoading(false);
      return;
    }

    if (!owner_id) {
      setError('Owner ID is missing. Please log in again.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    axios
      .get(`${import.meta.env.VITE_API_URL}/api/b2c-customers`, {
        params: {
          company_id,
          owner_type,
          owner_id,
        }
      })
      .then(res => {
        setCustomers(res.data as Customer[]);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching B2C customers:', err);
        setError(err.response?.data?.error || err.message || 'Failed to fetch B2C customers');
        setLoading(false);
      });
  }, [company_id, owner_type, owner_id]);

  useEffect(() => {
    if (!company_id || !owner_type || !owner_id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    // Fetch B2C orders (sales without GST numbers)
    // Backend filters: WHERE (l.gst_number IS NULL OR l.gst_number = '')
    axios
      .get(`${import.meta.env.VITE_API_URL}/api/b2c-orders`, {
        params: {
          company_id,
          owner_type,
          owner_id,
          fromDate: filters.fromDate,
          toDate: filters.toDate,
        }
      })
      .then(res => {
        console.log('B2C Orders API Response:', res.data);

        // Backend returns item-level rows, need to group by order
        const rawData = res.data as any[];

        if (!Array.isArray(rawData)) {
          console.error('Expected array but got:', typeof rawData);
          setOrders([]);
          setLoading(false);
          return;
        }

        if (rawData.length === 0) {
          console.log('No B2C orders found for the selected date range');
          setOrders([]);
          setLoading(false);
          return;
        }

        // Group items by orderId to create order objects with items arrays
        const orderMap = new Map<number, Order>();

        rawData.forEach((row: any) => {
          const orderId = row.orderId;

          if (!orderId) {
            console.warn('Row missing orderId:', row);
            return;
          }

          if (!orderMap.has(orderId)) {
            // Create new order object
            orderMap.set(orderId, {
              id: orderId,
              orderId: row.orderId,
              orderNumber: row.orderNumber || '',
              orderDate: row.orderDate || '',
              customerName: row.customerName || '',
              totalAmount: Number(row.totalAmount) || 0,
              discount: Number(row.discount) || 0,
              taxAmount: Number(row.taxAmount) || 0,
              netAmount: Number(row.netAmount) || 0,
              paymentMethod: row.paymentMethod || '',
              paymentStatus: row.paymentStatus || 'paid',
              orderStatus: 'delivered', // Default status
              source: row.source || '',
              loyaltyPointsEarned: Number(row.loyaltyPointsEarned) || 0,
              loyaltyPointsUsed: Number(row.loyaltyPointsUsed) || 0,
              items: [],
              gstNumber: row.gstNumber || null, // Should be null/empty for B2C
            });
          }

          // Add item to order
          const order = orderMap.get(orderId)!;
          if (row.itemId && row.itemName) {
            order.items.push({
              itemId: row.itemId,
              itemName: row.itemName,
              quantity: Number(row.quantity) || 0,
              unitPrice: Number(row.unitPrice) || 0,
              discount: Number(row.discount) || 0,
              amount: Number(row.amount) || 0,
              unit: row.unit || '',
              cgstRate: Number(row.cgstRate) || 0,
              sgstRate: Number(row.sgstRate) || 0,
              igstRate: Number(row.igstRate) || 0,
            });
          }
        });

        // Convert map to array - Backend already filters by GST number
        // Only filter out if GST number exists and is not empty (safety check)
        const ordersArray = Array.from(orderMap.values()).filter(order => {
          // Keep orders that have no GST number or empty GST number
          return !order.gstNumber || String(order.gstNumber).trim() === '';
        });

        console.log(`Processed ${ordersArray.length} B2C orders from ${rawData.length} item rows`);
        setOrders(ordersArray);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching B2C orders:', err);
        setError(err.response?.data?.error || err.message || 'Failed to fetch B2C orders');
        setOrders([]);
        setLoading(false);
      });
  }, [company_id, owner_type, owner_id, filters.fromDate, filters.toDate]);

  // 🔹 Fetch sales vouchers for B2C (similar to B2CHsn)
  useEffect(() => {
    if (!company_id || !owner_type || !owner_id) return;

    const loadSalesVouchers = async () => {
      try {
        // Use sales-report endpoint to get items and ledger details
        const url = `${import.meta.env.VITE_API_URL
          }/api/sales-report?company_id=${company_id}&owner_type=${owner_type}&owner_id=${owner_id}`;

        const res = await fetch(url);
        const json = await res.json();

        let vouchers = [];
        if (Array.isArray(json)) {
          vouchers = json;
        } else if (Array.isArray(json?.data)) {
          vouchers = json.data;
        }

        // Map to expected structure and filter for items
        const mappedVouchers = vouchers.map((v: any) => ({
          ...v,
          id: v.id,
          partyId: v.ledgerId || v.partyId, // Ensure partyId is present
          number: v.voucherNo || v.number, // Map voucherNo from report to number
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
        console.error("Failed to fetch sales vouchers:", err);
        setSaleData([]);
        setPartyIds([]);
      }
    };

    loadSalesVouchers();
  }, [company_id, owner_type, owner_id]);

  // 🔹 Fetch ledger data
  useEffect(() => {
    const fetchLedger = async () => {
      try {
        const ledgerRes = await fetch(
          `${import.meta.env.VITE_API_URL
          }/api/ledger?company_id=${company_id}&owner_type=${owner_type}&owner_id=${owner_id}`
        );
        const ledgerData = await ledgerRes.json();
        setLedger(ledgerData || []);
      } catch (err) {
        console.error("Ledger fetch failed:", err);
        setLedger([]);
      }
    };

    if (company_id && owner_type && owner_id) {
      fetchLedger();
    }
  }, [company_id, owner_type, owner_id]);

  // 🔹 Match B2C sales (ledgers WITHOUT GST numbers)
  useEffect(() => {
    if (!partyIds.length || !ledger.length || !saleData.length) return;

    // 🔹 partyIds → Set (fast lookup)
    const partyIdSet = new Set(partyIds);

    // Filter ledgers to only those WITHOUT GST numbers (B2C)
    const filteredLedgers = ledger.filter((l: any) => {
      // Basic check: Party is used in fetched vouchers AND has no valid GST number
      return (
        partyIdSet.has(l.id) &&
        (!l.gstNumber || String(l.gstNumber).trim() === "" || String(l.gstNumber).length < 5)
      );
    });

    // Get matched ledger ids
    const matchedLedgerIdSet = new Set(filteredLedgers.map((l: any) => l.id));

    // Filter sales to only those with matched ledgers (B2C)
    const filteredSales = saleData.filter((s: any) =>
      matchedLedgerIdSet.has(s.partyId)
    );

    console.log("B2C filteredSales", filteredSales);
    setRawMatchedSales(filteredSales);
  }, [partyIds, ledger, saleData]);

  // 🔹 Ledger quick lookup (id → ledger)
  const ledgerMap = useMemo(() => {
    const map = new Map<number, any>();
    ledger.forEach((l: any) => {
      map.set(l.id, l);
    });
    return map;
  }, [ledger]);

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

  // 🔹 COLUMNAR DATA LOGIC
  const columnarData = useMemo(() => {
    if (!matchedSales.length) return { headers: [], rows: [] };

    const salesColumns = new Set<string>();
    const taxColumns = new Set<string>();

    // 1. Collect Columns
    matchedSales.forEach((voucher: any) => {
      if (voucher.items) {
        voucher.items.forEach((item: any) => {
          if (item.salesLedgerName) salesColumns.add(item.salesLedgerName);
          if (item.cgstLedgerName) taxColumns.add(item.cgstLedgerName);
          if (item.sgstLedgerName) taxColumns.add(item.sgstLedgerName);
          if (item.igstLedgerName) taxColumns.add(item.igstLedgerName);
        });
      }
    });

    const sortedSalesCols = Array.from(salesColumns).sort();
    const sortedTaxCols = Array.from(taxColumns).sort();
    const allDynamicCols = [...sortedSalesCols, ...sortedTaxCols];

    // 2. Prepare Rows
    const rows = matchedSales.map((voucher: any) => {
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

          // Sales Ledger Amount
          if (i.salesLedgerName) {
            row[i.salesLedgerName] =
              (row[i.salesLedgerName] || 0) + Number(i.amount || 0);
          }
        });

        // Taxes
        const vCgstLedgers = new Set<string>();
        const vSgstLedgers = new Set<string>();
        const vIgstLedgers = new Set<string>();

        voucher.items.forEach((item: any) => {
          if (item.cgstLedgerName) vCgstLedgers.add(item.cgstLedgerName);
          if (item.sgstLedgerName) vSgstLedgers.add(item.sgstLedgerName);
          if (item.igstLedgerName) vIgstLedgers.add(item.igstLedgerName);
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
      }

      row.quantity = totalQty;
      row.rate = isMixedRate ? 0 : consistentRate === -1 ? 0 : consistentRate;

      return row;
    });

    rows.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return { headers: allDynamicCols, rows };
  }, [matchedSales, ledgerMap]);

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
  }, [matchedSales, selectedMonth, selectedParty]);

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

  // 🔹 PARTY WISE DATA PREPARATION
  const partyWiseData = useMemo(() => {
    const parties: Record<string, {
      partyName: string;
      gstin: string;
      totalAmount: number;
      totalTax: number;
      count: number;
    }> = {};

    matchedSales.forEach(v => {
      const partyName = v.partyName || ledgerMap.get(v.partyId)?.name || "Unknown Party";
      if (!parties[partyName]) {
        parties[partyName] = {
          partyName: partyName,
          gstin: "N/A", // B2C specifically has no GSTIN
          totalAmount: 0,
          totalTax: 0,
          count: 0
        };
      }
      parties[partyName].totalAmount += Number(v.total || 0);
      parties[partyName].totalTax += Number(v.cgstTotal || 0) + Number(v.sgstTotal || 0) + Number(v.igstTotal || 0);
      parties[partyName].count += 1;
    });

    return Object.values(parties).sort((a, b) => a.partyName.localeCompare(b.partyName));
  }, [matchedSales, ledgerMap]);

  const totalSalesValue = useMemo(() => {
    return matchedSales.reduce((sum, row) => sum + (Number(row.total) || 0), 0);
  }, [matchedSales]);

  // 🔹 EXTRACT LOGIC (Group by Ledger Groups like 'Sales Accounts', 'Duties & Taxes')
  const extractData = useMemo(() => {
    const groups: Record<
      string,
      {
        totalDebit: number;
        totalCredit: number;
        transactionMap: Record<string, { name: string; debit: number; credit: number }>;
      }
    > = {};

    // Helper function to add transactions to groups and aggregate by name
    const addToGroup = (groupName: string, name: string, debit: number, credit: number) => {
      if (!groups[groupName]) {
        groups[groupName] = {
          totalDebit: 0,
          totalCredit: 0,
          transactionMap: {},
        };
      }

      groups[groupName].totalDebit += debit;
      groups[groupName].totalCredit += credit;

      if (!groups[groupName].transactionMap[name]) {
        groups[groupName].transactionMap[name] = {
          name: name,
          debit: 0,
          credit: 0,
        };
      }

      groups[groupName].transactionMap[name].debit += debit;
      groups[groupName].transactionMap[name].credit += credit;
    };

    matchedSales.forEach((voucher: any) => {
      // 1️⃣ PARTY SIDE (Debit / Asset - Sundry Debtors)
      const groupName = voucher.groupName || "Sundry Debtors";
      const partyAmount = Number(voucher.netAmount || voucher.total || 0);
      const partyName = voucher.partyName || "Unknown Party";

      addToGroup(groupName, partyName, partyAmount, 0);

      // 2️⃣ SALES SIDE (Credit / Income) via Items
      if (voucher.items && voucher.items.length > 0) {
        voucher.items.forEach((item: any) => {
          const itemGroupName = "Sales Account";
          const discount = Number(item.discount || 0);
          const netAmount = Number(item.amount || 0);
          const grossAmount = netAmount + discount;
          const salesLedgerName = item.salesLedgerName || "Unknown Sales Ledger";

          addToGroup(itemGroupName, salesLedgerName, 0, grossAmount);
        });
      }

      // 3️⃣ DUTIES & TAXES (Credit / Liability - Output Tax)
      const taxGroupName = "Duties & Taxes";
      const cgst = Number(voucher.cgstTotal || 0);
      const sgst = Number(voucher.sgstTotal || 0);
      const igst = Number(voucher.igstTotal || 0);

      if (cgst > 0 || sgst > 0 || igst > 0) {
        // Collect Tax Ledger Names
        const cgstLedgers = new Set<string>();
        const sgstLedgers = new Set<string>();
        const igstLedgers = new Set<string>();

        if (voucher.items) {
          voucher.items.forEach((i: any) => {
            if (i.cgstLedgerName) cgstLedgers.add(i.cgstLedgerName);
            if (i.sgstLedgerName) sgstLedgers.add(i.sgstLedgerName);
            if (i.igstLedgerName) igstLedgers.add(i.igstLedgerName);
          });
        }

        const cgstName = cgstLedgers.size > 0 ? Array.from(cgstLedgers).join(", ") : "Output CGST";
        const sgstName = sgstLedgers.size > 0 ? Array.from(sgstLedgers).join(", ") : "Output SGST";
        const igstName = igstLedgers.size > 0 ? Array.from(igstLedgers).join(", ") : "Output IGST";

        if (cgst > 0) addToGroup(taxGroupName, cgstName, 0, cgst);
        if (sgst > 0) addToGroup(taxGroupName, sgstName, 0, sgst);
        if (igst > 0) addToGroup(taxGroupName, igstName, 0, igst);
      }

      // 4️⃣ DISCOUNT SIDE (Debit / Expense)
      if (voucher.items) {
        const discountGroupName = "Discount";
        voucher.items.forEach((item: any) => {
          const discount = Number(item.discount || 0);
          if (discount > 0) {
            const discountLedgerName = item.discountLedgerName || "Discount";
            addToGroup(discountGroupName, discountLedgerName, discount, 0);
          }
        });
      }
    });

    // Convert groups with transactionMap back to final structure with transactions array
    const finalExtractData: Record<string, {
      totalDebit: number;
      totalCredit: number;
      transactions: { name: string; debit: number; credit: number }[];
    }> = {};

    Object.entries(groups).forEach(([groupName, group]) => {
      finalExtractData[groupName] = {
        totalDebit: group.totalDebit,
        totalCredit: group.totalCredit,
        transactions: Object.values(group.transactionMap),
      };
    });

    return finalExtractData;
  }, [matchedSales]);


  // 🔹 Fetch sales history for HSN codes (for QTY and Rate)
  useEffect(() => {
    const fetchSalesHistory = async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_API_URL
          }/api/sales-vouchers/sale-history?company_id=${company_id}&owner_type=${owner_type}&owner_id=${owner_id}`
        );
        const resJson = await res.json();
        const rows = Array.isArray(resJson?.data)
          ? resJson.data
          : Array.isArray(resJson)
            ? resJson
            : [];

        setSalesHistory(rows);
      } catch (err) {
        console.error("Sales history fetch failed", err);
        setSalesHistory([]);
      }
    };

    if (company_id && owner_type && owner_id) {
      fetchSalesHistory();
    }
  }, [company_id, owner_type, owner_id]);

  const salesHistoryMap = useMemo(() => {
    return new Map(salesHistory.map((h: any) => [h.voucherNumber, h]));
  }, [salesHistory]);

  const getQtyByVoucher = (voucherNo: string) => {
    const qty = salesHistoryMap.get(voucherNo)?.qtyChange;
    return qty ? Math.abs(qty) : 0;
  };

  const getRateByVoucher = (voucherNo: string) => {
    return salesHistoryMap.get(voucherNo)?.rate || 0;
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
  }, [filteredDetailedData, salesHistoryMap]);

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

  const filteredTransactions = useMemo(() => {
    if (!orders || orders.length === 0) {
      return [];
    }

    return orders.filter(transaction => {
      // Safety filter: Ensure no GST numbers (backend already filters, but double-check)
      const noGstNumber = !transaction.gstNumber || String(transaction.gstNumber).trim() === '';
      if (!noGstNumber) return false;

      // Date filter - data is already filtered by API, but verify for safety
      if (filters.fromDate || filters.toDate) {
        const transactionDate = new Date(transaction.orderDate);
        if (filters.fromDate) {
          const fromDate = new Date(filters.fromDate);
          fromDate.setHours(0, 0, 0, 0);
          if (transactionDate < fromDate) return false;
        }
        if (filters.toDate) {
          const toDate = new Date(filters.toDate);
          toDate.setHours(23, 59, 59, 999);
          if (transactionDate > toDate) return false;
        }
      }

      // Customer name filter (case-insensitive search)
      const customerMatch = !filters.customerFilter ||
        transaction.customerName?.toLowerCase().includes(filters.customerFilter.toLowerCase().trim());
      if (!customerMatch) return false;

      // Payment method filter
      const paymentMatch = !filters.paymentMethod ||
        transaction.paymentMethod?.toLowerCase() === filters.paymentMethod.toLowerCase();
      if (!paymentMatch) return false;

      // Order status filter (note: orderStatus is hardcoded as 'delivered' in current implementation)
      const statusMatch = !filters.orderStatus ||
        transaction.orderStatus?.toLowerCase() === filters.orderStatus.toLowerCase();
      if (!statusMatch) return false;

      // Source filter (note: source is hardcoded as '' in current implementation)
      const sourceMatch = !filters.source ||
        transaction.source?.toLowerCase() === filters.source.toLowerCase();
      if (!sourceMatch) return false;

      // Amount range filter
      const amountMatch = (!filters.amountRangeMin || transaction.netAmount >= Number(filters.amountRangeMin)) &&
        (!filters.amountRangeMax || transaction.netAmount <= Number(filters.amountRangeMax));
      if (!amountMatch) return false;

      return true;
    });
  }, [orders, filters]);

  // Analytics calculations
  const analytics = useMemo(() => {
    const totalOrders = filteredTransactions.length;
    const totalRevenue = filteredTransactions.reduce((sum, t) => sum + t.netAmount, 0);
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const totalCustomers = customers.length;
    const activeCustomers = customers.filter(c => c.status === 'active').length;
    const customerLifetimeValue = totalCustomers > 0 ?
      customers.reduce((sum, c) => sum + c.totalSpent, 0) / totalCustomers : 0;

    const orderStatusCounts = {
      placed: filteredTransactions.filter(t => t.orderStatus === 'placed').length,
      confirmed: filteredTransactions.filter(t => t.orderStatus === 'confirmed').length,
      shipped: filteredTransactions.filter(t => t.orderStatus === 'shipped').length,
      delivered: filteredTransactions.filter(t => t.orderStatus === 'delivered').length,
      cancelled: filteredTransactions.filter(t => t.orderStatus === 'cancelled').length,
      returned: filteredTransactions.filter(t => t.orderStatus === 'returned').length
    };

    const paymentMethodCounts = {
      card: filteredTransactions.filter(t => t.paymentMethod === 'card').length,
      upi: filteredTransactions.filter(t => t.paymentMethod === 'upi').length,
      netbanking: filteredTransactions.filter(t => t.paymentMethod === 'netbanking').length,
      wallet: filteredTransactions.filter(t => t.paymentMethod === 'wallet').length,
      cod: filteredTransactions.filter(t => t.paymentMethod === 'cod').length,
      emi: filteredTransactions.filter(t => t.paymentMethod === 'emi').length
    };

    const sourceCounts = {
      website: filteredTransactions.filter(t => t.source === 'website').length,
      mobile_app: filteredTransactions.filter(t => t.source === 'mobile_app').length,
      marketplace: filteredTransactions.filter(t => t.source === 'marketplace').length,
      social: filteredTransactions.filter(t => t.source === 'social').length,
      referral: filteredTransactions.filter(t => t.source === 'referral').length
    };

    return {
      totalOrders,
      totalRevenue,
      avgOrderValue,
      totalCustomers,
      activeCustomers,
      customerLifetimeValue,
      orderStatusCounts,
      paymentMethodCounts,
      sourceCounts,
      topCustomers: customers.sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 5)
    };
  }, [filteredTransactions, customers]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  // Update progress bar widths after render
  useEffect(() => {
    const progressBars = document.querySelectorAll('.progress-bar[data-percentage]');
    progressBars.forEach((bar) => {
      const percentage = bar.getAttribute('data-percentage');
      if (percentage && bar instanceof HTMLElement) {
        bar.style.width = `${percentage}%`;
      }
    });
  });

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    setFilters({
      dateRange: 'this-year',
      fromDate: new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0],
      toDate: today.toISOString().split('T')[0],
      customerFilter: '',
      paymentMethod: '',
      orderStatus: '',
      customerSegment: '',
      source: '',
      amountRangeMin: '',
      amountRangeMax: ''
    });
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
      case 'today':
        fromDate = toDate = today;
        break;
      case 'this-week':
        fromDate = new Date(today.getTime() - today.getDay() * 24 * 60 * 60 * 1000);
        break;
      case 'this-month':
        fromDate = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
      case 'this-quarter': {
        const quarterStart = Math.floor(today.getMonth() / 3) * 3;
        fromDate = new Date(today.getFullYear(), quarterStart, 1);
        break;
      }
      case 'this-year':
        fromDate = new Date(today.getFullYear(), 0, 1);
        break;
    }

    setFilters(prev => ({
      ...prev,
      dateRange: range,
      fromDate: fromDate.toISOString().split('T')[0],
      toDate: toDate.toISOString().split('T')[0]
    }));
  };

  const handleExport = () => {
    const exportData = filteredTransactions.map(transaction => ({
      'Order Number': transaction.orderNumber,
      'Customer': transaction.customerName,
      'Order Date': transaction.orderDate,
      'Total Amount': transaction.totalAmount,
      'Discount': transaction.discount,
      'Tax Amount': transaction.taxAmount,
      'Net Amount': transaction.netAmount,
      'Payment Method': transaction.paymentMethod,
      'Payment Status': transaction.paymentStatus,
      'Order Status': transaction.orderStatus,
      'Source': transaction.source,
      'Loyalty Points Earned': transaction.loyaltyPointsEarned
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'B2C Orders');
    XLSX.writeFile(wb, `B2C_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const getStatusColor = (status: string) => {
    if (!status || status.trim() === '') {
      return 'text-gray-800 bg-gray-100';
    }
    switch (status.toLowerCase()) {
      case 'delivered':
      case 'paid':
        return 'text-green-800 bg-green-100';
      case 'shipped':
      case 'confirmed':
        return 'text-blue-800 bg-blue-100';
      case 'placed':
      case 'pending':
        return 'text-yellow-800 bg-yellow-100';
      case 'cancelled':
      case 'returned':
      case 'failed':
        return 'text-red-800 bg-red-100';
      default:
        return 'text-gray-800 bg-gray-100';
    }
  };

  return (
    <div className="pt-[56px] px-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <button
            onClick={() => navigate('/app/reports')}
            title="Back to Reports"
            className={`p-2 rounded-lg mr-3 ${theme === 'dark'
              ? 'bg-gray-700 hover:bg-gray-600 text-white'
              : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold flex items-center">
              <User className="mr-2 text-purple-600" size={28} />
              B2C Sales Management
            </h1>
            <p className="text-sm text-gray-600 mt-1">Business-to-Consumer sales and customer management</p>
            <p className="text-xs text-purple-600 mt-1">
              📊 <strong>Showing sales transactions from customers WITHOUT GST numbers</strong> |
              <span className="ml-2">B2B transactions (with GST numbers) are shown in the B2B module</span>
            </p>
          </div>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setShowFilterPanel(!showFilterPanel)}
            title="Toggle Filters"
            className={`p-2 rounded-lg ${showFilterPanel
              ? (theme === 'dark' ? 'bg-purple-600' : 'bg-purple-500 text-white')
              : (theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200')
              }`}
          >
            <Filter size={16} />
          </button>
          <button
            onClick={handleExport}
            title="Export to Excel"
            className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200'
              }`}
          >
            <Download size={16} />
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className={`mb-4 p-4 rounded-lg ${theme === 'dark' ? 'bg-red-900 text-red-100' : 'bg-red-50 text-red-800'
          }`}>
          <p className="font-semibold">Error:</p>
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Loading Message */}
      {loading && (
        <div className={`mb-4 p-4 rounded-lg text-center ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'
          }`}>
          <p>Loading B2C orders...</p>
        </div>
      )}

      {/* No Data Message */}
      {/* {!loading && !error && orders.length === 0 && (
        <div className={`mb-4 p-4 rounded-lg text-center ${
          theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'
        }`}>
          <p>No B2C orders found for the selected date range.</p>
          <p className="text-sm mt-2 opacity-75">B2C orders are sales transactions from customers without GST numbers.</p>
        </div>
      )} */}

      {/* Filter Panel */}
      {showFilterPanel && (
        <div className={`p-4 rounded-xl border mb-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <PeriodFilter
              theme={theme}
              fromDate={filters.fromDate}
              toDate={filters.toDate}
              onDateChange={(f, t) =>
                setFilters((prev) => ({
                  ...prev,
                  fromDate: f,
                  toDate: t,
                  dateRange: !f && !t ? 'all' : 'custom',
                }))
              }
            />
            <button
              onClick={handleClearFilters}
              className={`px-3 py-2 text-xs font-medium rounded-lg ${theme === 'dark'
                ? 'bg-gray-700 hover:bg-gray-600 text-white'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
            >
              Clear All
            </button>
          </div>
          <div className="mt-3 text-xs opacity-75">
            Showing {filteredTransactions.length} of {orders.length} orders
          </div>
        </div>
      )}

      <div ref={printRef}>

        {/* View Selector */}
        <div className="flex space-x-1 mb-6 border-b border-gray-200 dark:border-gray-700">
          {[
            { key: 'summary', label: 'Summary', icon: <ArrowLeft size={16} /> },
            { key: 'detailed', label: 'Detailed', icon: <ListFilter size={16} /> },
            { key: 'columnar', label: 'Columnar', icon: <ListFilter size={16} /> },
            { key: 'extract', label: 'Extract', icon: <ListFilter size={16} /> },
            { key: 'partywise', label: 'Party-wise', icon: <User size={16} /> },
          ].map((view) => (
            <button
              key={view.key}
              onClick={() => {
                setSelectedView(view.key as ViewType);
                if (view.key !== 'detailed') {
                  setSelectedMonth(null);
                  setSelectedParty(null);
                }
              }}
              className={`flex items-center space-x-2 px-4 py-2 rounded-t-lg border-t border-l border-r transition-all duration-200 ${selectedView === view.key
                  ? theme === 'dark'
                    ? 'bg-gray-800 border-gray-700 text-blue-400 font-bold'
                    : 'bg-white border-gray-200 text-blue-600 font-bold'
                  : theme === 'dark'
                    ? 'bg-gray-900 border-transparent text-gray-400 hover:bg-gray-800'
                    : 'bg-gray-50 border-transparent text-gray-500 hover:bg-gray-100'
                }`}
            >
              {view.icon}
              <span className="text-sm">{view.label}</span>
            </button>
          ))}
        </div>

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

                    {/* Debit (Sales Value) */}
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
                    {totalSalesValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <div className="text-right opacity-40">—</div>
                  <div className="text-right font-mono">
                    {totalSalesValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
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
                <h3 className="text-lg font-semibold">Detailed Transactions {selectedMonth ? `(${selectedMonth})` : ''}</h3>
                {selectedParty && (
                  <div className={`px-2 py-1 rounded text-sm flex items-center ${theme === 'dark' ? 'bg-purple-900/40 text-purple-200' : 'bg-purple-50 text-purple-700 border border-purple-100'}`}>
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
                  Clear Filter
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={`${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                  <tr>
                    <th className="text-left p-3">Customer</th>
                    <th className="text-left p-3">Voucher No</th>
                    {/* <th className="text-left p-3">GST No</th> */}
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
                        {/* Customer */}
                        <td className="p-3">
                          <div className="font-medium">{partyLedger?.name || "Unknown Party"}</div>
                        </td>

                        {/* Voucher No */}
                        <td className="p-3 font-mono">{sale.number}</td>

                        {/* GST No - Usually empty for B2C */}
                        {/* <td className="p-3">
                          {partyLedger?.gstNumber || "-"}
                        </td> */}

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
                        <td className="p-3">{Number(sale.igstTotal || 0).toFixed(2)}</td>

                        {/* CGST */}
                        <td className="p-3">{Number(sale.cgstTotal || 0).toFixed(2)}</td>

                        {/* SGST */}
                        <td className="p-3">{Number(sale.sgstTotal || 0).toFixed(2)}</td>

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
                    <td className="p-3">{detailedTotals.qty || 0}</td>
                    <td className="p-3"></td>
                    <td className="p-3">₹{detailedTotals.subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                    <td className="p-3">{Number(detailedTotals.igst || 0).toFixed(2)}</td>
                    <td className="p-3">{Number(detailedTotals.cgst || 0).toFixed(2)}</td>
                    <td className="p-3">{Number(detailedTotals.sgst || 0).toFixed(2)}</td>
                    <td className="p-3 font-semibold">₹{detailedTotals.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                    <td className="p-3"></td>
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
                      <td className="px-2 py-2 font-medium">{row.partyName}</td>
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

        {/* Party Wise View */}
        {selectedView === "partywise" && (
          <div className={`p-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-white shadow'}`}>
            <h3 className="text-lg font-semibold mb-4">Party-wise Sales Summary (B2C)</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={`${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Party Name</th>
                    <th className="px-4 py-3 text-left font-medium">GSTIN</th>
                    <th className="px-4 py-3 text-center font-medium">Transaction</th>
                    <th className="px-4 py-3 text-right font-medium">Total Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {partyWiseData.map((party, index) => (
                    <tr
                      key={index}
                      className={`hover:bg-opacity-50 ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-50"}`}
                    >
                      <td
                        className="px-4 py-3 text-sm font-medium text-blue-600 cursor-pointer hover:underline"
                        onClick={() => {
                          setSelectedParty(party.partyName);
                          setSelectedView("detailed");
                        }}
                      >
                        {party.partyName}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500 italic">{party.gstin}</td>
                      <td className="px-4 py-3 text-sm text-center">{party.count}</td>
                      <td className="px-4 py-3 text-sm text-right font-mono">
                        {party.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  {partyWiseData.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center opacity-50">
                        No party data found.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className={`${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'}`}>
                  <tr className="font-bold">
                    <td colSpan={2} className="px-4 py-3 text-right">Grand Total</td>
                    <td className="px-4 py-3 text-center font-mono">
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {partyWiseData.reduce((sum, p) => sum + p.totalAmount, 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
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
                            <td className="px-4 py-2 pl-8 text-sm italic">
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


      </div>

      {/* Pro Tip */}
      <div className={`mt-6 p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-purple-50'
        }`}>
        <p className="text-sm">
          <span className="font-semibold">Pro Tip:</span> Use the B2C module to track customer behavior,
          analyze purchase patterns, and create targeted marketing campaigns. Leverage loyalty programs to increase retention.
        </p>
      </div>
    </div>
  );
};

export default B2C;
