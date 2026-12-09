import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Mail, Phone, CreditCard, MapPin, Search, Settings2, Calendar, X, Eye, Trash2 } from 'lucide-react';
import CompanyUsageModal from './CompanyUsageModal';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import Swal from 'sweetalert2';

type StatusFilter = 'all' | 'trial' | 'purchased' | 'expired' | 'active';

const formatDate = (value?: string | null) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const initialsOf = (first?: string, last?: string) => {
    const a = (first || '').trim().charAt(0);
    const b = (last || '').trim().charAt(0);
    return (a + b).toUpperCase() || 'T';
};

const TraderDetail: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { theme } = useTheme();
    const isDark = theme === 'dark';
    const [details, setDetails] = useState<{ info: any, companies: any[] } | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedCompany, setSelectedCompany] = useState<any>(null);
    const [showManageModal, setShowManageModal] = useState(false);
    const [viewCompany, setViewCompany] = useState<any>(null);
    const [newStartDate, setNewStartDate] = useState('');
    const [newEndDate, setNewEndDate] = useState('');
    const [newIsTrial, setNewIsTrial] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [yearFilter, setYearFilter] = useState('all');

    const fetchDetails = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/api/traders/${id}`);
            setDetails(res.data);
        } catch (err: any) {
            Swal.fire({ icon: 'error', title: 'Could not load trader', text: err.response?.data?.error || 'Try again from the trader list.' });
            navigate('/trader');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) fetchDetails();
    }, [id]);

    const nextFinancialYearEnd = (customDate?: Date) => {
        const today = customDate || new Date();
        const year = today.getFullYear();
        // January, February and March belong to the year that ends on 31 March.
        if (today.getMonth() < 3) return `${year}-03-31`;
        return `${year + 1}-03-31`;
    };

    const handleManageSubscription = (company: any) => {
        setSelectedCompany(company);
        setNewStartDate(company.start_date || company.purchaseDate
            ? new Date(company.start_date || company.purchaseDate).toISOString().split('T')[0]
            : new Date().toISOString().split('T')[0]);
        setNewEndDate(company.end_date
            ? new Date(company.end_date).toISOString().split('T')[0]
            : nextFinancialYearEnd());
        setNewIsTrial(Number(company.is_trial) === 1);
        setShowManageModal(true);
    };

    const handleUpdateSubscription = async () => {
        if (!newStartDate || !newEndDate) return Swal.fire('Missing dates', 'Choose a start date and an expiry date.', 'error');
        if (new Date(newStartDate) >= new Date(newEndDate)) return Swal.fire('Invalid dates', 'Expiry must be after the start date.', 'error');
        try {
            setUpdating(true);
            await api.patch(`/api/traders/company/${selectedCompany.id}/subscription`, {
                startDate: newStartDate,
                endDate: newEndDate,
                isTrial: newIsTrial,
                status: 'active'
            });
            Swal.fire({ icon: 'success', title: 'Subscription saved', timer: 1600, showConfirmButton: false });
            setShowManageModal(false);
            fetchDetails();
        } catch (err: any) {
            Swal.fire('Could not save', err.response?.data?.error || err.message, 'error');
        } finally {
            setUpdating(false);
        }
    };

    const handleDeleteCompany = async (company: any) => {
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

        setDetails((prev) =>
            prev
                ? {
                    ...prev,
                    companies: (prev.companies || []).filter((item) => item.id !== company.id),
                }
                : prev
        );
        if (viewCompany?.id === company.id) setViewCompany(null);
        if (selectedCompany?.id === company.id) {
            setShowManageModal(false);
            setSelectedCompany(null);
        }
        Swal.fire({ icon: 'success', title: 'Company deleted', timer: 1600, showConfirmButton: false });
    };

    const setFYDate = (endYear: number) => {
        setNewStartDate(`${endYear - 1}-04-01`);
        setNewEndDate(`${endYear}-03-31`);
    };

    const years = useMemo(() => {
        const values = new Set<string>();
        (details?.companies || []).forEach((company) => {
            if (company.financial_year) values.add(String(company.financial_year));
        });
        return Array.from(values).sort();
    }, [details]);

    const filteredCompanies = useMemo(() => {
        const query = search.trim().toLowerCase();
        return (details?.companies || []).filter((company) => {
            const expired = Number(company.daysRemaining) <= 0 && !!company.end_date;
            const trial = Number(company.is_trial) === 1;
            const matchesStatus =
                statusFilter === 'all' ||
                (statusFilter === 'trial' && trial) ||
                (statusFilter === 'purchased' && !trial) ||
                (statusFilter === 'expired' && expired) ||
                (statusFilter === 'active' && !expired && !!company.end_date);
            const matchesYear = yearFilter === 'all' || String(company.financial_year || '') === yearFilter;
            const matchesSearch = !query || [
                company.name,
                company.gst_number,
                company.pan_number,
                company.state,
                company.email,
                company.username,
                company.address,
            ].some((value) => String(value || '').toLowerCase().includes(query));
            return matchesStatus && matchesYear && matchesSearch;
        });
    }, [details, search, statusFilter, yearFilter]);

    if (loading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
                Loading trader...
            </div>
        );
    }

    if (!details) return null;

    const info = details.info || {};
    const card = isDark ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900';
    const muted = isDark ? 'text-slate-400' : 'text-slate-500';
    const inputClass = `h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-indigo-500 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white'}`;

    return (
        <div className="space-y-5">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={() => navigate('/trader')}
                    className={`rounded-xl border p-2 ${isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 bg-white text-slate-700'}`}
                    aria-label="Back to traders"
                >
                    <ArrowLeft className="h-4 w-4" />
                </button>
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Trader</p>
                    <h1 className={`text-2xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {info.firstName || 'Unnamed'} {info.lastName || ''}
                    </h1>
                </div>
            </div>

            <section className={`rounded-2xl border p-5 ${card}`}>
                <div className="flex flex-col gap-5 md:flex-row md:items-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-semibold text-white">
                        {initialsOf(info.firstName, info.lastName)}
                    </div>
                    <div className="grid flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {[
                            { icon: Mail, label: 'Email', value: info.email || '—' },
                            { icon: Phone, label: 'Phone', value: info.phoneNumber || '—' },
                            { icon: CreditCard, label: 'PAN', value: info.pan || '—' },
                            { icon: Building2, label: 'Companies', value: String(details.companies.length) },
                        ].map((item) => (
                            <div key={item.label} className={`rounded-xl border px-3 py-2 ${isDark ? 'border-slate-800' : 'border-slate-100 bg-slate-50'}`}>
                                <p className={`flex items-center gap-1.5 text-xs ${muted}`}><item.icon className="h-3.5 w-3.5" />{item.label}</p>
                                <p className="mt-1 truncate text-sm font-medium">{item.value}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className={`overflow-hidden rounded-2xl border ${card}`}>
                <div className="space-y-3 border-b border-inherit p-4">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <h2 className="text-lg font-semibold">Companies</h2>
                        <p className={`text-sm ${muted}`}>{filteredCompanies.length} of {details.companies.length} shown</p>
                    </div>
                    <div className="grid gap-3 lg:grid-cols-[1fr_180px_180px]">
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search name, GST, PAN, state, email or login"
                                className={`${inputClass} pl-10`}
                            />
                        </div>
                        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)} className={inputClass} aria-label="Subscription status">
                            <option value="all">All statuses</option>
                            <option value="active">Active</option>
                            <option value="trial">Trial</option>
                            <option value="purchased">Purchased</option>
                            <option value="expired">Expired</option>
                        </select>
                        <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className={inputClass} aria-label="Financial year">
                            <option value="all">All financial years</option>
                            {years.map((year) => <option key={year} value={year}>{year}</option>)}
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] text-left text-sm">
                        <thead className={isDark ? 'bg-slate-950 text-slate-400' : 'bg-slate-50 text-slate-500'}>
                            <tr>
                                <th className="px-4 py-3 font-medium">Company</th>
                                <th className="px-4 py-3 font-medium">Tax and place</th>
                                <th className="px-4 py-3 font-medium">Contact</th>
                                <th className="px-4 py-3 font-medium">Subscription</th>
                                <th className="px-4 py-3 font-medium">Login</th>
                                <th className="px-4 py-3 text-right font-medium">Manage</th>
                            </tr>
                        </thead>
                        <tbody className={isDark ? 'divide-y divide-slate-800' : 'divide-y divide-slate-100'}>
                            {filteredCompanies.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-14 text-center text-slate-500">
                                        {details.companies.length === 0
                                            ? 'No company is linked to this trader.'
                                            : 'No company matches these filters.'}
                                    </td>
                                </tr>
                            ) : filteredCompanies.map((company) => {
                                const expired = Number(company.daysRemaining) <= 0 && !!company.end_date;
                                const trial = Number(company.is_trial) === 1;
                                return (
                                    <tr key={company.id}>
                                        <td className="px-4 py-4">
                                            <p className="font-medium">{company.name || 'Unnamed company'}</p>
                                            <p className={`mt-1 text-xs ${muted}`}>
                                                {company.company_type || 'Type not set'} · FY {company.financial_year || '—'}
                                            </p>
                                        </td>
                                        <td className="px-4 py-4">
                                            <p>GST {company.gst_number || '—'}</p>
                                            <p className={`mt-1 text-xs ${muted}`}>PAN {company.pan_number || '—'}</p>
                                            <p className={`mt-1 flex items-center gap-1 text-xs ${muted}`}>
                                                <MapPin className="h-3 w-3" />
                                                {[company.address, company.state, company.pin].filter(Boolean).join(', ') || 'Address not set'}
                                            </p>
                                        </td>
                                        <td className="px-4 py-4">
                                            <p>{company.phone_number || '—'}</p>
                                            <p className={`mt-1 text-xs ${muted}`}>{company.email || 'No email'}</p>
                                        </td>
                                        <td className="px-4 py-4">
                                            <span className={`rounded-full px-2 py-1 text-xs font-semibold ${expired ? 'bg-red-100 text-red-700' : trial ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                                                {expired ? 'Expired' : trial ? 'Trial' : 'Purchased'}
                                            </span>
                                            <p className={`mt-2 text-xs ${muted}`}>
                                                {formatDate(company.purchaseDate)} to {formatDate(company.end_date)}
                                            </p>
                                            <p className={`text-xs ${expired ? 'text-red-500' : muted}`}>
                                                {company.end_date
                                                    ? (expired ? 'Validity over' : `${company.daysRemaining} days left`)
                                                    : 'No subscription dates'}
                                            </p>
                                        </td>
                                        <td className="px-4 py-4 font-medium">{company.username || 'No login'}</td>
                                        <td className="px-4 py-4 text-right">
                                            <div className="inline-flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setViewCompany(company)}
                                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                    View
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleManageSubscription(company)}
                                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
                                                >
                                                    <Settings2 className="h-4 w-4" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    title="Delete company"
                                                    onClick={() => handleDeleteCompany(company)}
                                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>

            {viewCompany && (
                <CompanyUsageModal
                    companyId={viewCompany.id}
                    companyName={viewCompany.name}
                    onClose={() => setViewCompany(null)}
                />
            )}

            {showManageModal && selectedCompany && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
                    <div className={`w-full max-w-md rounded-2xl border shadow-xl ${card}`}>
                        <div className="flex items-start justify-between border-b border-inherit px-5 py-4">
                            <div>
                                <h3 className="text-lg font-semibold">Subscription</h3>
                                <p className={`text-sm ${muted}`}>{selectedCompany.name}</p>
                            </div>
                            <button type="button" onClick={() => setShowManageModal(false)} aria-label="Close" className={muted}>
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="space-y-4 px-5 py-4">
                            <div className={`flex items-center justify-between rounded-xl border px-3 py-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                                <div>
                                    <p className="text-sm font-medium">{newIsTrial ? 'Trial' : 'Purchased'}</p>
                                    <p className={`text-xs ${muted}`}>Switch the plan type</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setNewIsTrial(!newIsTrial)}
                                    className={`relative h-6 w-11 rounded-full ${newIsTrial ? 'bg-amber-500' : 'bg-emerald-600'}`}
                                    aria-label="Toggle trial"
                                >
                                    <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${newIsTrial ? 'left-1' : 'left-6'}`} />
                                </button>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="text-xs font-medium">
                                    <span className={`mb-1 flex items-center gap-1 ${muted}`}><Calendar className="h-3 w-3" /> Start</span>
                                    <input type="date" value={newStartDate} onChange={(e) => setNewStartDate(e.target.value)} className={inputClass} />
                                </label>
                                <label className="text-xs font-medium">
                                    <span className={`mb-1 flex items-center gap-1 ${muted}`}><Calendar className="h-3 w-3" /> Expiry</span>
                                    <input type="date" value={newEndDate} onChange={(e) => setNewEndDate(e.target.value)} className={inputClass} />
                                </label>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <button type="button" onClick={() => setFYDate(2026)} className={`rounded-xl border px-3 py-2 text-xs font-medium ${newEndDate === '2026-03-31' ? 'border-indigo-600 bg-indigo-600 text-white' : isDark ? 'border-slate-700' : 'border-slate-200'}`}>FY 2025-26</button>
                                <button type="button" onClick={() => setFYDate(2027)} className={`rounded-xl border px-3 py-2 text-xs font-medium ${newEndDate === '2027-03-31' ? 'border-indigo-600 bg-indigo-600 text-white' : isDark ? 'border-slate-700' : 'border-slate-200'}`}>FY 2026-27</button>
                            </div>
                        </div>
                        <div className="flex gap-2 border-t border-inherit px-5 py-4">
                            <button type="button" onClick={() => setShowManageModal(false)} className={`h-11 flex-1 rounded-xl border text-sm font-medium ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>Cancel</button>
                            <button type="button" onClick={handleUpdateSubscription} disabled={updating} className="h-11 flex-1 rounded-xl bg-indigo-600 text-sm font-medium text-white disabled:opacity-60">
                                {updating ? 'Saving...' : 'Save'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TraderDetail;
