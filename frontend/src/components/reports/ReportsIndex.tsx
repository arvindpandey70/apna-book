import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useAppContext } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart2,
  BookOpen,
  Calendar,
  DollarSign,
  FileText,
  PieChart,
  TrendingUp,
  AlertTriangle,
  BookCopy,
  ShieldCheck,
  Users,
  PackageX,
  Search,
  X
} from 'lucide-react';

interface ReportItem {
  icon: React.ReactNode;
  name: string;
  path: string;
  isPending?: boolean;
  isRed?: boolean;
}

interface ReportCategory {
  title: string;
  items: ReportItem[];
}

const ReportsIndex: React.FC = () => {
  const { theme } = useAppContext(); // 👈 get role here
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Read role from localStorage (always lowercase for safety)
  const role: string | null = localStorage.getItem("supplier")?.toLowerCase() || null;
  const reportCategories: ReportCategory[] = [
    {
      title: 'Accounting Reports',
      items: [
        { icon: <BookOpen size={20} />, name: 'Day Book', path: '/app/reports/day-book' },
        { icon: <FileText size={20} />, name: 'Ledger', path: '/app/reports/ledger' },
        { icon: <FileText size={20} />, name: 'Ledger Confirmation', path: '/app/reports/ledger-confirmation' },
        { icon: <Users size={20} />, name: 'Creditors Statement', path: '/app/reports/creditors-statement' },
        { icon: <FileText size={20} />, name: 'Group Summary', path: '/app/reports/group-summary' },
        { icon: <BarChart2 size={20} />, name: 'Trial Balance', path: '/app/reports/trial-balance' },
        { icon: <TrendingUp size={20} />, name: 'Profit & Loss', path: '/app/reports/profit-loss' },
        { icon: <DollarSign size={20} />, name: 'Balance Sheet', path: '/app/reports/balance-sheet' },
        { icon: <PieChart size={20} />, name: 'Cash Flow', path: '/app/reports/cash-flow' },
        { icon: <PieChart size={20} />, name: 'Fund Flow', path: '/app/reports/fund-flow' },
        { icon: <AlertTriangle size={20} />, name: 'Outstanding', path: '/app/reports/outstanding' },
        { icon: <BookCopy size={20} />, name: 'Consolidation', path: '/app/reports/consolidation' },
        { icon: <FileText size={20} />, name: 'Schedule of Fixed Assets', path: '/app/reports/fixed-assets-schedule' },
        { icon: <FileText size={20} />, name: 'Ledger Correction', path: '/app/reports/ledger-caraction' },
        { icon: <FileText size={20} />, name: 'Quantity Correction', path: '/app/reports/quantity-correction' },
        { icon: <FileText size={20} />, name: 'Account Summary', path: '/app/reports/account-summary' },
        { icon: <ShieldCheck size={20} />, name: 'Books vs ATS 168', path: '/app/reports/books-vs-ats-168', isPending: false },
        { icon: <FileText size={20} />, name: 'Books vs AIS', path: '/app/reports/books-vs-ais', isPending: false },
        { icon: <BookCopy size={20} />, name: 'Books Status', path: '/app/reports/books-status', isPending: false },
        { icon: <FileText size={20} />, name: 'Income and Expenditure', path: '/app/reports/income-expenditure', isPending: false },
        { icon: <FileText size={20} />, name: 'Capital Account', path: '/app/reports/capital-account' },
        { icon: <BarChart2 size={20} />, name: 'GST Assessment', path: '/app/reports/gst-analysis' },
        { icon: <FileText size={20} />, name: 'Receipt and Payment Account', path: '/app/reports/receipt-payment-account', isPending: false },
        { icon: <FileText size={20} />, name: 'Tax Status', path: '/app/reports/tax-status', isPending: false },
        { icon: <BarChart2 size={20} />, name: 'Financial Analysis', path: '/app/reports/financial-analysis', isPending: true },
        { icon: <TrendingUp size={20} />, name: 'Ratio Analysis', path: '/app/reports/ratio-analysis' },
        { icon: <Activity size={20} />, name: 'Financial Changes', path: '/app/reports/financial-changes' },
        { icon: <PackageX size={20} />, name: 'Dead Stock Report', path: '/app/reports/ded-stock', isPending: false, isRed: false }
      ]
    },
    {
      title: 'Voucher Report',
      items: [
        { icon: <FileText size={20} />, name: 'Payment', path: '/app/reports/voucher/payment' },
        { icon: <FileText size={20} />, name: 'Receipt', path: '/app/reports/voucher/receipt' },
        { icon: <FileText size={20} />, name: 'Contra', path: '/app/reports/voucher/contra' },
        { icon: <FileText size={20} />, name: 'Journal', path: '/app/reports/voucher/journal' },
        { icon: <FileText size={20} />, name: 'Sales', path: '/app/reports/voucher/sales' },
        { icon: <FileText size={20} />, name: 'Purchase', path: '/app/reports/voucher/purchase' }
      ]
    },
    {
      title: 'Inventory Reports',
      items: [
        { icon: <BookOpen size={20} />, name: 'Stock Summary', path: '/app/reports/stock-summary' },
        { icon: <Activity size={20} />, name: 'Movement Analysis', path: '/app/reports/movement-analysis' },
        { icon: <Calendar size={20} />, name: 'Ageing Analysis', path: '/app/reports/ageing-analysis' },
        { icon: <BarChart2 size={20} />, name: 'Godown Summary', path: '/app/reports/godown-summary' },
        { icon: <FileText size={20} />, name: 'Attribute summary', path: '/app/reports/attribute-summary' },
        { icon: <FileText size={20} />, name: 'Stock Matching Report', path: '/app/reports/books-matching', isPending: false }
      ]
    },
    {
      title: 'Sales Reports',
      items: [
        // { icon: <BookOpen size={20} />, name: 'Extract Sales', path: '/app/reports/extract-sales' },
        { icon: <Activity size={20} />, name: 'Sales Report', path: '/app/reports/sales-report' },
        { icon: <Calendar size={20} />, name: 'Sales Invoice Matching', path: '/app/reports/sales-invoice-matching' },
        { icon: <Calendar size={20} />, name: 'B2B', path: '/app/reports/b2b' },
        { icon: <Calendar size={20} />, name: 'B2C', path: '/app/reports/b2c' },
        { icon: <Calendar size={20} />, name: 'B2B HSN', path: '/app/reports/b2bhsn' },
        { icon: <Calendar size={20} />, name: 'B2C HSN', path: '/app/reports/b2chsn' },
        { icon: <BookOpen size={20} />, name: 'All HSN', path: '/app/reports/allhsn' },
        { icon: <FileText size={20} />, name: 'Books vs GSTR1', path: '/app/reports/books-vs-gstr1' },
        { icon: <FileText size={20} />, name: 'Books vs GSTR3B', path: '/app/reports/books-vs-gstr3b', isPending: false },
        { icon: <FileText size={20} />, name: 'GSTR1 vs GSTR3B', path: '/app/reports/gstr1-vs-gstr3b', isPending: false }
      ]
    },
    {
      title: 'Purchase Reports',
      items: [
        // { icon: <BookOpen size={20} />, name: 'Extract Purchase', path: '/app/reports/extract-purchase' },
        { icon: <Activity size={20} />, name: 'Purchase Report', path: '/app/reports/purchase-report' },
        { icon: <Calendar size={20} />, name: 'Purchase Invoice Matching', path: '/app/reports/purchase-invoice-matching' },
        { icon: <Calendar size={20} />, name: 'B2B', path: '/app/reports/b2bpurchase' },
        { icon: <Calendar size={20} />, name: 'B2C', path: '/app/reports/b2cpurchase' },
        { icon: <Calendar size={20} />, name: 'B2B HSN', path: '/app/reports/b2bhsnpurchase' },
        { icon: <Calendar size={20} />, name: 'B2C HSN', path: '/app/reports/b2chsnpurchase' },
        { icon: <BookOpen size={20} />, name: 'All HSN', path: '/app/reports/allhsnpurchase' },
        { icon: <FileText size={20} />, name: 'Books vs GSTR2A', path: '/app/reports/books-vs-2a', isPending: false },
        { icon: <FileText size={20} />, name: 'Books vs GSTR2B', path: '/app/reports/books-vs-2b' },
        { icon: <FileText size={20} />, name: 'GSTR2A vs GSTR2B', path: '/app/reports/gstr2a-vs-gstr2b', isPending: false },
        { icon: <FileText size={20} />, name: 'RCM Report', path: '/app/reports/rcm-report' }
      ]
    }
  ];

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];

    return reportCategories.flatMap((category) =>
      category.items
        .filter(
          (item) =>
            !((role === 'ca' || role === 'ca_employee') && item.name === 'Consolidation') &&
            (item.name.toLowerCase().includes(query) ||
              category.title.toLowerCase().includes(query))
        )
        .map((item) => ({
          ...item,
          categoryTitle: category.title
        }))
    );
  }, [searchQuery, role]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectReport = (path: string) => {
    setSearchQuery('');
    setIsSearchOpen(false);
    navigate(path);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isSearchOpen || searchResults.length === 0) {
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = searchResults[highlightedIndex];
      if (selected) {
        handleSelectReport(selected.path);
      }
    } else if (e.key === 'Escape') {
      setIsSearchOpen(false);
    }
  };

  return (
    <div className='pt-[56px] px-4 '>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold">Reports</h1>

        <div ref={searchContainerRef} className="relative w-full sm:w-80">
          <div className="relative">
            <Search
              size={18}
              className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              onFocus={() => {
                if (searchQuery.trim()) setIsSearchOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search reports..."
              aria-label="Search reports"
              className={`w-full pl-10 pr-9 py-2 rounded-lg border text-sm outline-none transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-gray-100 placeholder-gray-400 focus:border-blue-500'
                  : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-blue-500 shadow-sm'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setIsSearchOpen(false);
                }}
                aria-label="Clear search"
                className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded ${
                  theme === 'dark'
                    ? 'text-gray-400 hover:text-gray-200'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <X size={16} />
              </button>
            )}
          </div>

          {isSearchOpen && searchQuery.trim() && (
            <div
              className={`absolute left-0 right-0 mt-1.5 rounded-lg border shadow-lg z-50 max-h-80 overflow-y-auto ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700'
                  : 'bg-white border-gray-200'
              }`}
            >
              {searchResults.length > 0 ? (
                searchResults.map((item, idx) => (
                  <button
                    key={`${item.categoryTitle}-${item.path}-${idx}`}
                    type="button"
                    onClick={() => handleSelectReport(item.path)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`w-full px-3 py-2.5 flex items-center gap-3 text-left text-sm transition-colors ${
                      idx === highlightedIndex
                        ? theme === 'dark'
                          ? 'bg-gray-700 text-white'
                          : 'bg-blue-50 text-blue-900'
                        : theme === 'dark'
                          ? 'text-gray-200 hover:bg-gray-700'
                          : 'text-gray-800 hover:bg-gray-50'
                    }`}
                  >
                    <span
                      className={`p-1.5 rounded-full shrink-0 ${
                        theme === 'dark'
                          ? 'bg-gray-600 text-gray-200'
                          : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{item.name}</div>
                      <div
                        className={`text-xs truncate ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`}
                      >
                        {item.categoryTitle}
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <div
                  className={`px-4 py-3 text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}
                >
                  No reports found for &ldquo;{searchQuery}&rdquo;
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {reportCategories.map((category, index) => (
          <div
            key={index}
            className={`p-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-white shadow'}`}
          >
            <h2 className="text-xl font-semibold mb-4">{category.title}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
              {category.items
                .filter(item =>
                  // 🚫 hide Consolidation for CA + CA Employee
                  !((role === 'ca' || role === 'ca_employee') && item.name === 'Consolidation')
                )
                .map((item, itemIndex) => (
                  <button
                    key={itemIndex}
                    onClick={() => navigate(item.path)}
                    className={`p-4 rounded-lg flex flex-col items-center text-center transition-colors ${
                      item.isPending || item.isRed
                        ? theme === 'dark'
                          ? 'bg-red-950/30 border border-red-800/50 hover:bg-red-900/40 text-red-400'
                          : 'bg-red-50 border border-red-200 hover:bg-red-100 text-red-600'
                        : theme === 'dark'
                          ? 'bg-gray-700 hover:bg-gray-600 text-gray-200'
                          : 'bg-gray-50 hover:bg-gray-100 text-gray-800'
                    }`}
                  >
                    <div className={`p-2 rounded-full mb-2 ${
                      item.isPending || item.isRed
                        ? theme === 'dark'
                          ? 'bg-red-900/60 text-red-300'
                          : 'bg-red-100 text-red-600'
                        : theme === 'dark'
                          ? 'bg-gray-600'
                          : 'bg-blue-50'
                    }`}>
                      {item.icon}
                    </div>
                    <span className={item.isPending || item.isRed ? 'font-medium text-red-600 dark:text-red-400' : ''}>
                      {item.name}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>

      <div className={`mt-6 p-4 rounded ${theme === 'dark' ? 'bg-gray-800' : 'bg-blue-50'
        }`}>
        <p className="text-sm">
          <span className="font-semibold">Pro Tip:</span> Press Alt+F9 to quickly access Reports, or use F5 to refresh the current report.
        </p>
      </div>
    </div>
  );
};

export default ReportsIndex;
