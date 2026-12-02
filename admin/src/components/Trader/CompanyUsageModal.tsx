import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronRight, Trash2, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import Swal from 'sweetalert2';

interface UsageResponse {
    company: {
        id: number;
        name: string;
        gst_number?: string | null;
        pan_number?: string | null;
        state?: string | null;
        financial_year?: string | null;
        books_beginning_year?: string | null;
        created_at?: string | null;
    };
    database: string | null;
    masters: { label: string; count: number }[];
    sales: { count: number; amount: number; itemCount: number; accountingCount: number; lastDate: string | null };
    purchase: { count: number; amount: number; itemCount: number; accountingCount: number; lastDate: string | null };
    otherVouchers: { label: string; count: number; lastDate: string | null }[];
    extraVouchers: { label: string; count: number }[];
    logins: { id: number; username: string; email: string; status: string; last_login: string | null }[];
    entries: { source: string; id: number; number: string; date: string | null; amount: number | null; detail: string | null }[];
    totals: { vouchers: number; masters: number };
}

const money = (value: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0);

const when = (value?: string | null) => {
    if (!value) return 'No entry yet';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'No entry yet';
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const EntryGroup: React.FC<{
    title: string;
    rows: UsageResponse['entries'];
    muted: string;
    isDark: boolean;
    deletingKey: string;
    onDelete: (entry: UsageResponse['entries'][number]) => void;
    onDeleteAll: () => void;
}> = ({ title, rows, muted, isDark, deletingKey, onDelete, onDeleteAll }) => {
    const [open, setOpen] = useState(false);
    return (
    <div className={`overflow-hidden rounded-xl border ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
        <div className="flex items-center justify-between px-3 py-2">
            <button type="button" onClick={() => setOpen((value) => !value)} className="flex items-center gap-2 text-left text-sm font-medium capitalize">
                {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                {title} <span className={muted}>({rows.length})</span>
            </button>
            <button type="button" onClick={onDeleteAll} disabled={!!deletingKey} className="text-xs font-medium text-red-600 disabled:opacity-50">
                Delete all
            </button>
        </div>
        {open && (
        <div className="max-h-56 overflow-y-auto">
            <table className="w-full text-left text-sm">
                <tbody className={isDark ? 'divide-y divide-slate-800' : 'divide-y divide-slate-100'}>
                    {rows.map((entry) => (
                        <tr key={`${entry.source}-${entry.id}`}>
                            <td className="px-3 py-2 font-medium">{entry.number || `#${entry.id}`}</td>
                            <td className={`px-3 py-2 ${muted}`}>{when(entry.date)}</td>
                            <td className="px-3 py-2">{entry.amount != null ? money(entry.amount) : entry.detail || '—'}</td>
                            <td className="px-3 py-2 text-right">
                                <button
                                    type="button"
                                    onClick={() => onDelete(entry)}
                                    disabled={!!deletingKey}
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Delete
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        )}
    </div>
    );
};

const CompanyUsageModal: React.FC<{ companyId: number; companyName?: string; onClose: () => void }> = ({ companyId, companyName, onClose }) => {
    const { theme } = useTheme();
    const isDark = theme === 'dark';
    const [data, setData] = useState<UsageResponse | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [deletingKey, setDeletingKey] = useState('');

    const loadUsage = () => {
        setLoading(true);
        setError('');
        return api.get(`/api/traders/company/${companyId}/usage`)
            .then((res) => setData(res.data))
            .catch((err) => setError(err.response?.data?.error || 'Could not load company books'))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        loadUsage();
    }, [companyId]);

    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onCloseRef.current();
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener('keydown', onKey);
        };
    }, []);

    const removeEntries = async (payload: { source: string; id?: number; all?: boolean; voucherType?: string }, label: string) => {
        const result = await Swal.fire({
            title: `Delete ${label}?`,
            text: 'This removes the voucher and its lines for this company only.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc2626',
            confirmButtonText: 'Delete',
        });
        if (!result.isConfirmed) return;
        const key = payload.all ? `${payload.source}-all-${payload.voucherType || ''}` : `${payload.source}-${payload.id}`;
        try {
            setDeletingKey(key);
            await api.delete(`/api/traders/company/${companyId}/entries`, { data: payload });
            await loadUsage();
        } catch (err: any) {
            Swal.fire('Delete failed', err.response?.data?.error || err.message, 'error');
        } finally {
            setDeletingKey('');
        }
    };

    const card = isDark ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900';
    const muted = isDark ? 'text-slate-400' : 'text-slate-500';
    const tile = isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50';

    return createPortal(
        <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#080d18]/60 p-3 backdrop-blur-[3px] sm:p-6"
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className={`flex max-h-[min(860px,calc(100vh-32px))] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border shadow-2xl ${card}`} role="dialog" aria-modal="true">
                <div className={`flex shrink-0 items-start justify-between gap-4 border-b px-5 py-4 sm:px-6 ${isDark ? 'border-white/10' : 'border-[#e7ecf6]'}`}>
                    <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3f4fe0]">Company books</p>
                        <h3 className="mt-1 truncate text-xl font-semibold tracking-tight">{data?.company?.name || companyName || 'Company'}</h3>
                        <p className={`mt-1 text-sm ${muted}`}>Company ID {companyId}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className={`rounded-xl p-2 ${isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-500 hover:bg-[#f3f5fb]'}`}
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
                    {loading && <p className={`text-sm ${muted}`}>Loading company data...</p>}
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    {data && (
                        <>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                <div className={`rounded-xl border p-3 ${tile}`}>
                                    <p className={`text-xs ${muted}`}>Database</p>
                                    <p className="mt-1 font-medium">{data.database || 'App database'}</p>
                                </div>
                                <div className={`rounded-xl border p-3 ${tile}`}>
                                    <p className={`text-xs ${muted}`}>Financial year</p>
                                    <p className="mt-1 font-medium">{data.company.financial_year || '—'}</p>
                                    <p className={`text-xs ${muted}`}>Books from {data.company.books_beginning_year || '—'}</p>
                                </div>
                                <div className={`rounded-xl border p-3 ${tile}`}>
                                    <p className={`text-xs ${muted}`}>Master records</p>
                                    <p className="mt-1 text-2xl font-semibold">{data.totals.masters}</p>
                                </div>
                                <div className={`rounded-xl border p-3 ${tile}`}>
                                    <p className={`text-xs ${muted}`}>Voucher entries</p>
                                    <p className="mt-1 text-2xl font-semibold">{data.totals.vouchers}</p>
                                </div>
                            </div>

                            <section>
                                <h4 className="text-sm font-semibold">Master data in use</h4>
                                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                                    {data.masters.map((item) => (
                                        <div key={item.label} className={`rounded-xl border px-3 py-3 ${tile}`}>
                                            <p className={`text-xs ${muted}`}>{item.label}</p>
                                            <p className="mt-1 text-xl font-semibold">{item.count}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section>
                                <h4 className="text-sm font-semibold">Sales and purchase</h4>
                                <div className="mt-2 grid gap-3 md:grid-cols-2">
                                    {[
                                        ['Sales', data.sales],
                                        ['Purchase', data.purchase],
                                    ].map(([label, row]) => {
                                        const entry = row as UsageResponse['sales'];
                                        return (
                                            <div key={String(label)} className={`rounded-xl border p-4 ${tile}`}>
                                                <div className="flex items-start justify-between gap-3">
                                                    <p className="font-medium">{String(label)}</p>
                                                    <p className={`text-xs ${muted}`}>Last {when(entry.lastDate)}</p>
                                                </div>
                                                <p className="mt-2 text-2xl font-semibold">{entry.count}</p>
                                                <p className={`text-sm ${muted}`}>{money(entry.amount)}</p>
                                                <p className={`mt-2 text-xs ${muted}`}>
                                                    Item invoice {entry.itemCount} · Accounting invoice {entry.accountingCount}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>

                            <section className="space-y-4">
                                <h4 className="text-sm font-semibold">Entries an admin can delete</h4>
                                {(data.entries || []).length === 0 ? (
                                    <p className={`text-sm ${muted}`}>No voucher entry is saved for this company.</p>
                                ) : (
                                    [
                                        ['sales', 'Sales'],
                                        ['purchase', 'Purchase'],
                                        ['debit_note', 'Debit notes'],
                                        ['credit_note', 'Credit notes'],
                                        ['stock_journal', 'Stock journal'],
                                        ['sales_order', 'Sales orders'],
                                        ['purchase_order', 'Purchase orders'],
                                    ].map(([source, title]) => {
                                        const rows = (data.entries || []).filter((entry) => entry.source === source);
                                        if (!rows.length) return null;
                                        return (
                                            <EntryGroup
                                                key={source}
                                                title={title}
                                                rows={rows}
                                                muted={muted}
                                                isDark={isDark}
                                                deletingKey={deletingKey}
                                                onDelete={(entry) => removeEntries({ source, id: entry.id }, `${title} ${entry.number || entry.id}`)}
                                                onDeleteAll={() => removeEntries({ source, all: true }, `all ${title.toLowerCase()}`)}
                                            />
                                        );
                                    })
                                )}
                                {Array.from(new Set((data.entries || []).filter((entry) => entry.source === 'voucher').map((entry) => entry.detail || 'other'))).map((type) => {
                                    const rows = (data.entries || []).filter((entry) => entry.source === 'voucher' && (entry.detail || 'other') === type);
                                    return (
                                        <EntryGroup
                                            key={type}
                                            title={type}
                                            rows={rows}
                                            muted={muted}
                                            isDark={isDark}
                                            deletingKey={deletingKey}
                                            onDelete={(entry) => removeEntries({ source: 'voucher', id: entry.id }, `${type} ${entry.number || entry.id}`)}
                                            onDeleteAll={() => removeEntries({ source: 'voucher', all: true, voucherType: type }, `all ${type} entries`)}
                                        />
                                    );
                                })}
                            </section>

                            <section>
                                <h4 className="text-sm font-semibold">Logins for this company</h4>
                                {data.logins.length === 0 ? (
                                    <p className={`mt-2 text-sm ${muted}`}>No user login is saved for this company.</p>
                                ) : (
                                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                        {data.logins.map((login) => (
                                            <div key={login.id} className={`rounded-xl border px-3 py-3 ${tile}`}>
                                                <p className="font-medium">{login.username || 'No username'}</p>
                                                <p className={`text-xs ${muted}`}>{login.email || 'No email'} · {login.status || 'active'}</p>
                                                <p className={`text-xs ${muted}`}>Last login {when(login.last_login)}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default CompanyUsageModal;
