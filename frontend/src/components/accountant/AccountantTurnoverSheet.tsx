import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import { ArrowLeft, Building2, FileSpreadsheet, Search } from 'lucide-react';

interface TurnoverRow {
  id: number;
  name: string;
  gst_number?: string;
  pan_number?: string;
  financial_year?: string;
  sales: number;
  purchase: number;
  input: number;
  output: number;
}

const fmt = (n: number) =>
  n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

/** output > input → output − input; otherwise blank / 0 */
const payableDiff = (input: number, output: number) =>
  output > input ? output - input : 0;

const AccountantTurnoverSheet: React.FC = () => {
  const { theme } = useAppContext();
  const navigate = useNavigate();
  const isDark = theme === 'dark';

  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<TurnoverRow[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    setLoading(true);
    fetch(`${import.meta.env.VITE_API_URL}/api/accountant/turnover`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setCompanies(data.companies || []);
      })
      .catch((err) => console.error('Error fetching turnover:', err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.gst_number || '').toLowerCase().includes(q) ||
        (c.pan_number || '').toLowerCase().includes(q)
    );
  }, [companies, search]);

  const grand = useMemo(
    () =>
      filtered.reduce(
        (acc, c) => ({
          sales: acc.sales + c.sales,
          purchase: acc.purchase + c.purchase,
          input: acc.input + c.input,
          output: acc.output + c.output,
          payable: acc.payable + payableDiff(c.input, c.output),
        }),
        { sales: 0, purchase: 0, input: 0, output: 0, payable: 0 }
      ),
    [filtered]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5">
            <FileSpreadsheet className="text-indigo-500" size={26} />
            Turnover Sheet
          </h1>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Company-wise Sales, Purchase, Input & Output for all linked clients
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/accountant/dashboard')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            isDark
              ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <ArrowLeft size={15} />
          Back to Dashboard
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Sales', value: grand.sales, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Total Purchase', value: grand.purchase, color: 'text-indigo-600 dark:text-indigo-400' },
          { label: 'Total Input', value: grand.input, color: 'text-amber-600 dark:text-amber-400' },
          { label: 'Total Output', value: grand.output, color: 'text-rose-600 dark:text-rose-400' },
        ].map((card) => (
          <div
            key={card.label}
            className={`p-4 rounded-2xl border ${
              isDark ? 'bg-slate-800/90 border-slate-700' : 'bg-white border-slate-200'
            }`}
          >
            <div className={`text-[10px] uppercase font-bold tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {card.label}
            </div>
            <div className={`text-lg font-black mt-1 ${card.color}`}>₹ {fmt(card.value)}</div>
          </div>
        ))}
      </div>

      <div
        className={`rounded-3xl border overflow-hidden ${
          isDark ? 'bg-slate-800/90 border-slate-700' : 'bg-white border-slate-200'
        }`}
      >
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h2 className="text-sm font-bold">Linked Companies</h2>
            <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {filtered.length} compan{filtered.length === 1 ? 'y' : 'ies'}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search company, GST, PAN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-9 pr-3 py-2 border rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400 font-semibold mt-3">Loading turnover...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Building2 size={36} className="mx-auto text-slate-400 mb-2 opacity-50" />
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">No linked companies found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[900px]">
              <thead>
                <tr className={`text-[10px] uppercase tracking-wider font-bold ${isDark ? 'bg-slate-900/70 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                  <th className="px-4 py-3 font-bold">Company</th>
                  <th className="px-4 py-3 font-bold text-right">Sales</th>
                  <th className="px-4 py-3 font-bold text-right">Purchase</th>
                  <th className="px-4 py-3 font-bold text-right">Input</th>
                  <th className="px-4 py-3 font-bold text-right">Output</th>
                  <th className="px-4 py-3 font-bold text-right">Payable</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const payable = payableDiff(c.input, c.output);
                  return (
                  <tr
                    key={c.id}
                    className={`border-t transition-colors ${
                      isDark
                        ? 'border-slate-700/70 hover:bg-slate-700/30'
                        : 'border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-sm leading-tight">{c.name}</div>
                      <div className={`text-[11px] mt-0.5 font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {c.gst_number || '—'} · FY {c.financial_year || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      ₹ {fmt(c.sales)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                      ₹ {fmt(c.purchase)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm font-semibold text-amber-600 dark:text-amber-400">
                      ₹ {fmt(c.input)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm font-semibold text-rose-600 dark:text-rose-400">
                      ₹ {fmt(c.output)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm font-semibold text-violet-600 dark:text-violet-400">
                      {payable > 0 ? `₹ ${fmt(payable)}` : '—'}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className={`border-t-2 text-sm font-black ${isDark ? 'border-slate-600 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}>
                  <td className="px-4 py-3.5">Grand Total</td>
                  <td className="px-4 py-3.5 text-right text-emerald-600 dark:text-emerald-400">₹ {fmt(grand.sales)}</td>
                  <td className="px-4 py-3.5 text-right text-indigo-600 dark:text-indigo-400">₹ {fmt(grand.purchase)}</td>
                  <td className="px-4 py-3.5 text-right text-amber-600 dark:text-amber-400">₹ {fmt(grand.input)}</td>
                  <td className="px-4 py-3.5 text-right text-rose-600 dark:text-rose-400">₹ {fmt(grand.output)}</td>
                  <td className="px-4 py-3.5 text-right text-violet-600 dark:text-violet-400">
                    {grand.payable > 0 ? `₹ ${fmt(grand.payable)}` : '—'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccountantTurnoverSheet;
