import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, Edit, Trash2, Building2, Mail, Smartphone,
    Eye, ChevronDown, ChevronRight, Users, AlertCircle, Filter
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { format } from 'date-fns';
import api from '../../services/api';
import Swal from 'sweetalert2';
import CompanyUsageModal from './CompanyUsageModal';

interface CompanyPreview {
    id: number;
    name: string;
    gst_number?: string | null;
    financial_year?: string | null;
    state?: string | null;
}

interface Trader {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    pan: string;
    userLimit: number;
    created_at: string;
    company_count: number;
    companies?: CompanyPreview[];
}

type CompanyFilter = 'all' | 'with' | 'without' | 'full';
type SortKey = 'newest' | 'name' | 'companies';

const formatJoined = (value?: string) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return format(date, 'dd MMM yyyy');
};

const initialsOf = (first?: string, last?: string) => {
    const a = (first || '').trim().charAt(0);
    const b = (last || '').trim().charAt(0);
    return (a + b).toUpperCase() || 'T';
};

const escapeHtml = (value?: string | null) =>
    String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const Traders: React.FC = () => {
    const { theme } = useTheme();
    const isDark = theme === 'dark';
    const navigate = useNavigate();
    const [traders, setTraders] = useState<Trader[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState<CompanyFilter>('all');
    const [sortKey, setSortKey] = useState<SortKey>('newest');
    const [loading, setLoading] = useState(true);
    const [openIds, setOpenIds] = useState<number[]>([]);
    const [viewCompany, setViewCompany] = useState<CompanyPreview | null>(null);

    const fetchTraders = async () => {
        try {
            setLoading(true);
            const res = await api.get('/api/traders');
            const rows = Array.isArray(res.data) ? res.data : res.data?.data || [];
            setTraders(rows);
        } catch (err: any) {
            console.error(err);
            Swal.fire({
                icon: 'error',
                title: 'Could not load traders',
                text: err.response?.data?.error || err.message,
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTraders();
    }, []);

    const stats = useMemo(() => {
        const total = traders.length;
        const totalCompanies = traders.reduce((acc, t) => acc + (t.company_count || 0), 0);
        const atLimit = traders.filter((t) => (t.company_count || 0) >= (t.userLimit || 0) && (t.userLimit || 0) > 0).length;
        const without = traders.filter((t) => (t.company_count || 0) === 0).length;
        return { total, totalCompanies, atLimit, without };
    }, [traders]);

    const handleUpdateLimit = async (id: number, currentLimit: number) => {
        const { value: newLimit } = await Swal.fire({
            title: 'Company limit',
            input: 'number',
            inputLabel: 'Maximum companies this trader can create',
            inputValue: currentLimit,
            showCancelButton: true,
            confirmButtonColor: '#4f46e5',
            inputValidator: (value) => {
                if (!value || parseInt(value, 10) < 1) {
                    return 'Enter a limit of at least 1';
                }
            }
        });

        if (newLimit) {
            try {
                await api.patch(`/api/traders/${id}/limit`, { userLimit: parseInt(newLimit, 10) });
                setTraders(prev => prev.map(t => t.id === id ? { ...t, userLimit: parseInt(newLimit, 10) } : t));
                Swal.fire({
                    icon: 'success',
                    title: 'Limit updated',
                    timer: 1600,
                    showConfirmButton: false
                });
            } catch (err: any) {
                Swal.fire({
                    icon: 'error',
                    title: 'Update failed',
                    text: err.response?.data?.error || err.message,
                });
            }
        }
    };

    const handleDeleteTrader = async (trader: Trader) => {
        const companies = trader.companies || [];
        const companyList = companies.length
            ? companies
                .map((company) => `<li><strong>${escapeHtml(company.name || 'Unnamed company')}</strong>${company.gst_number ? ` (GST ${escapeHtml(company.gst_number)})` : ''}</li>`)
                .join('')
            : '<li>No company linked</li>';

        const result = await Swal.fire({
            title: `Delete ${trader.firstName || 'trader'} ${trader.lastName || ''}?`.trim(),
            html: `
                <div style="text-align:left;font-size:14px;line-height:1.5">
                    <p style="margin:0 0 10px"><strong>This is a permanent delete.</strong> Not only the trader login — every company under this trader and all related data will also be deleted.</p>
                    <p style="margin:0 0 6px"><strong>What will be deleted:</strong></p>
                    <ul style="margin:0 0 10px;padding-left:18px">
                        <li>Trader login / account</li>
                        <li>All companies under this trader (${companies.length})</li>
                        <li>Vouchers, masters, GST/TDS data, users, and subscriptions for each company</li>
                    </ul>
                    <p style="margin:0 0 6px"><strong>Companies:</strong></p>
                    <ul style="margin:0 0 12px;padding-left:18px">${companyList}</ul>
                    <p style="margin:0;padding:10px 12px;border-radius:8px;background:#fef2f2;color:#991b1b;font-weight:600">
                        Warning: Once companies are deleted, the data cannot be recovered. Restore is not possible.
                    </p>
                </div>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc2626',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Delete trader + all companies',
            cancelButtonText: 'Cancel',
            showLoaderOnConfirm: true,
            allowOutsideClick: () => !Swal.isLoading(),
            preConfirm: async () => {
                try {
                    await api.delete(`/api/traders/${trader.id}`);
                    return true;
                } catch (err: any) {
                    Swal.showValidationMessage(err.response?.data?.error || err.message || 'Delete failed');
                    return false;
                }
            },
        });

        if (!result.isConfirmed) return;

        setTraders((prev) => prev.filter((item) => item.id !== trader.id));
        if (viewCompany && companies.some((company) => company.id === viewCompany.id)) {
            setViewCompany(null);
        }
        Swal.fire({
            icon: 'success',
            title: 'Trader and companies deleted',
            text: companies.length
                ? `${companies.length} company and related data were permanently removed.`
                : 'Trader was permanently removed.',
            timer: 2200,
            showConfirmButton: false,
        });
    };

    const handleDeleteCompany = async (traderId: number, company: CompanyPreview) => {
        const result = await Swal.fire({
            title: `Delete ${company.name || 'company'}?`,
            html: `
                <div style="text-align:left;font-size:14px;line-height:1.5">
                    <p style="margin:0 0 10px"><strong>This is a permanent delete.</strong> Related data for this company will be removed first, then the company itself.</p>
                    <ul style="margin:0 0 12px;padding-left:18px">
                        <li>All vouchers, masters, and GST/TDS data</li>
                        <li>Company users and subscription</li>
                        <li>Then the company itself</li>
                    </ul>
                    <p style="margin:0 0 10px">Other companies under this trader will stay untouched.</p>
                    <p style="margin:0;padding:10px 12px;border-radius:8px;background:#fef2f2;color:#991b1b;font-weight:600">
                        Warning: Once this company is deleted, the data cannot be recovered. Restore is not possible.
                    </p>
                </div>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc2626',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Delete related data & company',
            cancelButtonText: 'Cancel',
            showLoaderOnConfirm: true,
            allowOutsideClick: () => !Swal.isLoading(),
            preConfirm: async () => {
                try {
                    await api.delete(`/api/traders/company/${company.id}`);
                    return true;
                } catch (err: any) {
                    Swal.showValidationMessage(err.response?.data?.error || err.message || 'Delete failed');
                    return false;
                }
            },
        });

        if (!result.isConfirmed) return;

        setTraders((prev) =>
            prev.map((trader) => {
                if (trader.id !== traderId) return trader;
                const nextCompanies = (trader.companies || []).filter((item) => item.id !== company.id);
                return {
                    ...trader,
                    companies: nextCompanies,
                    company_count: nextCompanies.length,
                };
            })
        );
        if (viewCompany?.id === company.id) setViewCompany(null);
        Swal.fire({ icon: 'success', title: 'Company deleted', timer: 1600, showConfirmButton: false });
    };

    const filteredTraders = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        const rows = traders.filter((trader) => {
            const companyText = (trader.companies || [])
                .map((company) => `${company.name || ''} ${company.gst_number || ''} ${company.state || ''}`)
                .join(' ')
                .toLowerCase();
            const matchesSearch = !query || [
                trader.firstName,
                trader.lastName,
                trader.email,
                trader.pan,
                trader.phone,
                companyText,
            ].some((value) => String(value || '').toLowerCase().includes(query));

            const count = trader.company_count || 0;
            const limit = trader.userLimit || 0;
            const matchesFilter =
                companyFilter === 'all' ||
                (companyFilter === 'with' && count > 0) ||
                (companyFilter === 'without' && count === 0) ||
                (companyFilter === 'full' && limit > 0 && count >= limit);

            return matchesSearch && matchesFilter;
        });

        rows.sort((a, b) => {
            if (sortKey === 'name') {
                return `${a.firstName || ''} ${a.lastName || ''}`.localeCompare(`${b.firstName || ''} ${b.lastName || ''}`);
            }
            if (sortKey === 'companies') {
                return (b.company_count || 0) - (a.company_count || 0);
            }
            return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        });
        return rows;
    }, [traders, searchTerm, companyFilter, sortKey]);

    const toggleOpen = (id: number) => {
        setOpenIds((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
    };

    const card = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
    const muted = isDark ? 'text-slate-400' : 'text-slate-500';
    const inputClass = `h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`;

    const filterButtons: { id: CompanyFilter; label: string; count: number }[] = [
        { id: 'all', label: 'All traders', count: stats.total },
        { id: 'with', label: 'With companies', count: stats.total - stats.without },
        { id: 'without', label: 'No company', count: stats.without },
        { id: 'full', label: 'Limit reached', count: stats.atLimit },
    ];

    return (
        <div className="space-y-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Admin</p>
                    <h1 className={`mt-1 text-2xl font-semibold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        Trader management
                    </h1>
                    <p className={`mt-1 text-sm ${muted}`}>
                        Traders, the companies they own, and how many more they can create.
                    </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                        { label: 'Traders', value: stats.total, icon: Users },
                        { label: 'Companies', value: stats.totalCompanies, icon: Building2 },
                        { label: 'No company', value: stats.without, icon: AlertCircle },
                        { label: 'At limit', value: stats.atLimit, icon: Filter },
                    ].map((item) => (
                        <div key={item.label} className={`rounded-2xl border px-4 py-3 ${card}`}>
                            <div className="flex items-center justify-between">
                                <p className={`text-xs font-medium ${muted}`}>{item.label}</p>
                                <item.icon className="h-4 w-4 text-indigo-500" />
                            </div>
                            <p className="mt-2 text-2xl font-semibold">{item.value}</p>
                        </div>
                    ))}
                </div>
            </div>

            <div className={`rounded-2xl border p-4 ${card}`}>
                <div className="grid gap-3 lg:grid-cols-[1fr_220px]">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            placeholder="Search trader, email, phone, PAN, company or GST"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={`${inputClass} pl-10`}
                        />
                    </div>
                    <select
                        value={sortKey}
                        onChange={(e) => setSortKey(e.target.value as SortKey)}
                        className={inputClass}
                        aria-label="Sort traders"
                    >
                        <option value="newest">Newest first</option>
                        <option value="name">Name A to Z</option>
                        <option value="companies">Most companies</option>
                    </select>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                    {filterButtons.map((button) => {
                        const active = companyFilter === button.id;
                        return (
                            <button
                                key={button.id}
                                type="button"
                                onClick={() => setCompanyFilter(button.id)}
                                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${active
                                    ? 'border-indigo-600 bg-indigo-600 text-white'
                                    : isDark
                                        ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                            >
                                {button.label}
                                <span className={`ml-2 ${active ? 'text-indigo-100' : muted}`}>{button.count}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className={`overflow-hidden rounded-2xl border ${card}`}>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[920px] text-left text-sm">
                        <thead className={isDark ? 'bg-slate-950 text-slate-400' : 'bg-slate-50 text-slate-500'}>
                            <tr>
                                <th className="px-4 py-3 font-medium">Trader</th>
                                <th className="px-4 py-3 font-medium">Contact</th>
                                <th className="px-4 py-3 font-medium">PAN</th>
                                <th className="px-4 py-3 font-medium">Companies</th>
                                <th className="px-4 py-3 font-medium">Limit</th>
                                <th className="px-4 py-3 font-medium">Joined</th>
                                <th className="px-4 py-3 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className={isDark ? 'divide-y divide-slate-800' : 'divide-y divide-slate-100'}>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-16 text-center text-slate-500">Loading traders...</td>
                                </tr>
                            ) : filteredTraders.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-16 text-center text-slate-500">
                                        No trader matches these filters.
                                    </td>
                                </tr>
                            ) : filteredTraders.map((trader) => {
                                const companies = trader.companies || [];
                                const open = openIds.includes(trader.id);
                                const atLimit = (trader.userLimit || 0) > 0 && (trader.company_count || 0) >= trader.userLimit;
                                return (
                                    <React.Fragment key={trader.id}>
                                        <tr className={isDark ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'}>
                                            <td className="px-4 py-4">
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleOpen(trader.id)}
                                                        className={`rounded-lg p-1 ${isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'}`}
                                                        aria-label={open ? 'Hide companies' : 'Show companies'}
                                                    >
                                                        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                                    </button>
                                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
                                                        {initialsOf(trader.firstName, trader.lastName)}
                                                    </div>
                                                    <div>
                                                        <p className="font-medium">{trader.firstName || '—'} {trader.lastName || ''}</p>
                                                        <p className={`text-xs ${muted}`}>ID {trader.id}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4">
                                                <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-slate-400" />{trader.email || 'No email'}</p>
                                                <p className={`mt-1 flex items-center gap-2 text-xs ${muted}`}><Smartphone className="h-3.5 w-3.5" />{trader.phone || 'No phone'}</p>
                                            </td>
                                            <td className="px-4 py-4 font-medium tracking-wide">{trader.pan || '—'}</td>
                                            <td className="px-4 py-4">
                                                <button type="button" onClick={() => toggleOpen(trader.id)} className="text-left">
                                                    <span className={`font-semibold ${atLimit ? 'text-red-500' : 'text-emerald-600'}`}>{trader.company_count || 0}</span>
                                                    <span className={`ml-2 text-xs ${muted}`}>
                                                        {companies[0]?.name || 'No company yet'}
                                                        {companies.length > 1 ? ` +${companies.length - 1}` : ''}
                                                    </span>
                                                </button>
                                            </td>
                                            <td className="px-4 py-4">
                                                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${atLimit ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                                                    {trader.company_count || 0} / {trader.userLimit || 0}
                                                </span>
                                            </td>
                                            <td className={`px-4 py-4 ${muted}`}>{formatJoined(trader.created_at)}</td>
                                            <td className="px-4 py-4">
                                                <div className="flex justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        title="Open trader"
                                                        onClick={() => navigate(`/trader/${trader.id}`)}
                                                        className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        title="Change company limit"
                                                        onClick={() => handleUpdateLimit(trader.id, trader.userLimit)}
                                                        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        title="Delete trader"
                                                        onClick={() => handleDeleteTrader(trader)}
                                                        className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                        {open && (
                                            <tr className={isDark ? 'bg-slate-950' : 'bg-slate-50'}>
                                                <td colSpan={7} className="px-6 py-4">
                                                    {companies.length === 0 ? (
                                                        <p className={`text-sm ${muted}`}>This trader has no company yet.</p>
                                                    ) : (
                                                        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                                                            {companies.map((company) => (
                                                                <div
                                                                    key={company.id}
                                                                    className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}
                                                                >
                                                                    <p className="font-medium">{company.name || 'Unnamed company'}</p>
                                                                    <p className={`mt-1 text-xs ${muted}`}>
                                                                        GST {company.gst_number || 'not set'} · FY {company.financial_year || '—'}
                                                                    </p>
                                                                    <p className={`text-xs ${muted}`}>{company.state || 'State not set'}</p>
                                                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setViewCompany(company)}
                                                                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
                                                                        >
                                                                            <Eye className="h-4 w-4" />
                                                                            View books
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            title="Delete company"
                                                                            onClick={() => handleDeleteCompany(trader.id, company)}
                                                                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-red-600 hover:bg-red-50"
                                                                        >
                                                                            <Trash2 className="h-4 w-4" />
                                                                            Delete company
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <div className={`flex items-center justify-between border-t px-4 py-3 text-sm ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'}`}>
                    <span>Showing {filteredTraders.length} of {traders.length}</span>
                    <span>Open a row to see every company</span>
                </div>
            </div>

            {viewCompany && (
                <CompanyUsageModal
                    companyId={viewCompany.id}
                    companyName={viewCompany.name}
                    onClose={() => setViewCompany(null)}
                />
            )}
        </div>
    );
};

export default Traders;
