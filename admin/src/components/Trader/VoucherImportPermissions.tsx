import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Loader2, Save, Shield } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import Swal from 'sweetalert2';

type PermissionRole = 'user' | 'accountant' | 'ca';

interface ModulePermission {
  id?: number;
  company_id?: string | number;
  module_key: string;
  module_name: string;
  module_section: string;
  allowed_roles: PermissionRole[];
  is_enabled: boolean;
  sort_order?: number;
}

interface CompanyOption {
  id: number;
  name: string;
  gst_number?: string | null;
  financial_year?: string | null;
  state?: string | null;
  trader_name?: string | null;
  trader_email?: string | null;
}

const ROLE_COLUMNS: { key: PermissionRole; label: string; hint: string }[] = [
  { key: 'user', label: 'User', hint: 'Trader / company user' },
  { key: 'accountant', label: 'Accountant', hint: 'Accountant role' },
  { key: 'ca', label: 'CA', hint: 'Chartered Accountant' },
];

const VoucherImportPermissions: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [searchParams, setSearchParams] = useSearchParams();

  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [companyId, setCompanyId] = useState<string>(searchParams.get('companyId') || searchParams.get('company_id') || '');
  const [companySearch, setCompanySearch] = useState('');
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modules, setModules] = useState<ModulePermission[]>([]);
  const [dirty, setDirty] = useState(false);

  const card = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const muted = isDark ? 'text-slate-400' : 'text-slate-500';
  const tableHead = isDark ? 'bg-slate-950 text-slate-400' : 'bg-slate-50 text-slate-500';
  const inputClass = `h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`;

  const selectedCompany = useMemo(
    () => companies.find((c) => String(c.id) === String(companyId)) || null,
    [companies, companyId]
  );

  const filteredCompanies = useMemo(() => {
    const q = companySearch.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) =>
      [c.name, c.gst_number, c.trader_name, c.trader_email, c.state, String(c.id)]
        .some((value) => String(value || '').toLowerCase().includes(q))
    );
  }, [companies, companySearch]);

  const fetchCompanies = useCallback(async () => {
    try {
      setLoadingCompanies(true);
      const res = await api.get('/api/voucher-import-permissions/companies');
      const rows: CompanyOption[] = res.data?.companies || [];
      setCompanies(rows);

      setCompanyId((current) => {
        const fromUrl = searchParams.get('companyId') || searchParams.get('company_id') || '';
        if (fromUrl && rows.some((c) => String(c.id) === String(fromUrl))) {
          return String(fromUrl);
        }
        if (current && rows.some((c) => String(c.id) === String(current))) {
          return current;
        }
        if (rows.length === 1) return String(rows[0].id);
        return current;
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Could not load companies',
        text: err.response?.data?.error || err.message,
      });
    } finally {
      setLoadingCompanies(false);
    }
  }, [searchParams]);

  const fetchPermissions = useCallback(async (cid: string) => {
    if (!cid) {
      setModules([]);
      setDirty(false);
      return;
    }
    try {
      setLoading(true);
      const res = await api.get('/api/voucher-import-permissions', {
        params: { company_id: cid },
      });
      const rows: ModulePermission[] = (res.data?.permissions || []).map((row: ModulePermission) => ({
        ...row,
        allowed_roles: Array.isArray(row.allowed_roles) ? row.allowed_roles : [],
        is_enabled: !!row.is_enabled,
      }));
      setModules(rows);
      setDirty(false);
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Could not load permissions',
        text: err.response?.data?.error || err.message,
      });
      setModules([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  useEffect(() => {
    if (!companyId) {
      setModules([]);
      setDirty(false);
      return;
    }
    setSearchParams({ companyId: String(companyId) }, { replace: true });
    fetchPermissions(String(companyId));
  }, [companyId, fetchPermissions, setSearchParams]);

  const sections = useMemo(() => {
    const map = new Map<string, ModulePermission[]>();
    for (const mod of modules) {
      const key = mod.module_section || 'General';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(mod);
    }
    return Array.from(map.entries());
  }, [modules]);

  const toggleRole = (moduleKey: string, role: PermissionRole) => {
    setModules((prev) =>
      prev.map((mod) => {
        if (mod.module_key !== moduleKey) return mod;
        const has = mod.allowed_roles.includes(role);
        const allowed_roles = has
          ? mod.allowed_roles.filter((r) => r !== role)
          : [...mod.allowed_roles, role];
        return { ...mod, allowed_roles };
      })
    );
    setDirty(true);
  };

  const toggleEnabled = (moduleKey: string) => {
    setModules((prev) =>
      prev.map((mod) =>
        mod.module_key === moduleKey ? { ...mod, is_enabled: !mod.is_enabled } : mod
      )
    );
    setDirty(true);
  };

  const setSectionRoles = (section: string, role: PermissionRole, allow: boolean) => {
    setModules((prev) =>
      prev.map((mod) => {
        if ((mod.module_section || 'General') !== section) return mod;
        const has = mod.allowed_roles.includes(role);
        if (allow && !has) return { ...mod, allowed_roles: [...mod.allowed_roles, role] };
        if (!allow && has) return { ...mod, allowed_roles: mod.allowed_roles.filter((r) => r !== role) };
        return mod;
      })
    );
    setDirty(true);
  };

  const handleCompanyChange = (nextId: string) => {
    if (dirty) {
      Swal.fire({
        icon: 'warning',
        title: 'Unsaved changes',
        text: 'Switching company will discard unsaved permission changes for the current company.',
        showCancelButton: true,
        confirmButtonText: 'Switch anyway',
        cancelButtonText: 'Stay',
      }).then((result) => {
        if (result.isConfirmed) {
          setDirty(false);
          setCompanyId(nextId);
        }
      });
      return;
    }
    setCompanyId(nextId);
  };

  const handleSave = async () => {
    if (!companyId) {
      Swal.fire({ icon: 'info', title: 'Select a company first' });
      return;
    }
    try {
      setSaving(true);
      await api.put('/api/voucher-import-permissions', {
        company_id: companyId,
        permissions: modules.map((mod) => ({
          module_key: mod.module_key,
          module_name: mod.module_name,
          module_section: mod.module_section,
          allowed_roles: mod.allowed_roles,
          is_enabled: mod.is_enabled,
          sort_order: mod.sort_order,
        })),
      });
      setDirty(false);
      await Swal.fire({
        icon: 'success',
        title: 'Permissions saved',
        text: `Saved only for ${selectedCompany?.name || `company #${companyId}`}. Other companies are unchanged.`,
        timer: 2000,
        showConfirmButton: false,
      });
      await fetchPermissions(String(companyId));
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Save failed',
        text: err.response?.data?.error || err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Access control</p>
          <h1 className={`mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <Shield className="h-6 w-6 text-indigo-500" />
            Voucher &amp; Import Permissions
          </h1>
          <p className={`mt-1 text-sm ${muted}`}>
            Company-wise access for User, Accountant, and CA — each company is configured separately.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dirty && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              Unsaved changes
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading || loadingCompanies || !dirty || !companyId}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving…' : 'Save for this company'}
          </button>
        </div>
      </div>

      <div className={`rounded-2xl border p-4 ${card}`}>
        <div className="mb-3 flex items-center gap-2">
          <Building2 className="h-4 w-4 text-indigo-500" />
          <h2 className="text-sm font-semibold">Select company</h2>
        </div>
        <div className="grid gap-3 lg:grid-cols-[1fr_1.4fr]">
          <input
            type="search"
            value={companySearch}
            onChange={(e) => setCompanySearch(e.target.value)}
            placeholder="Search company, GST, trader…"
            className={inputClass}
          />
          <select
            value={companyId}
            onChange={(e) => handleCompanyChange(e.target.value)}
            className={inputClass}
            disabled={loadingCompanies}
          >
            <option value="">
              {loadingCompanies ? 'Loading companies…' : 'Choose a company'}
            </option>
            {filteredCompanies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
                {company.trader_name ? ` · ${company.trader_name}` : ''}
                {company.gst_number ? ` · ${company.gst_number}` : ''}
              </option>
            ))}
          </select>
        </div>
        {selectedCompany && (
          <p className={`mt-3 text-xs ${muted}`}>
            Editing: <span className="font-medium text-indigo-500">{selectedCompany.name}</span>
            {selectedCompany.trader_name ? ` · Trader ${selectedCompany.trader_name}` : ''}
            {selectedCompany.gst_number ? ` · GST ${selectedCompany.gst_number}` : ''}
            {' '}· ID {selectedCompany.id}
          </p>
        )}
      </div>

      <div className={`rounded-2xl border p-4 text-sm ${card}`}>
        <p className={muted}>
          Changes apply only to the selected company. Another company can have completely different Allow/Deny settings
          for the same modules.
        </p>
      </div>

      {!companyId ? (
        <div className={`rounded-2xl border px-4 py-16 text-center text-sm ${card} ${muted}`}>
          Select a company above to manage its voucher &amp; import permissions.
        </div>
      ) : loading ? (
        <div className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-20 ${card}`}>
          <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
          <span className={muted}>Loading modules for this company…</span>
        </div>
      ) : (
        <div className="space-y-5">
          {sections.map(([section, rows]) => (
            <div key={section} className={`overflow-hidden rounded-2xl border ${card}`}>
              <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                <div>
                  <h2 className="text-base font-semibold">{section}</h2>
                  <p className={`text-xs ${muted}`}>{rows.length} module{rows.length === 1 ? '' : 's'}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ROLE_COLUMNS.map((role) => (
                    <div key={role.key} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSectionRoles(section, role.key, true)}
                        className={`rounded-lg px-2 py-1 text-xs font-medium ${isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                      >
                        Allow all {role.label}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSectionRoles(section, role.key, false)}
                        className={`rounded-lg px-2 py-1 text-xs font-medium ${isDark ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                      >
                        Deny
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className={tableHead}>
                    <tr>
                      <th className="px-4 py-3 font-medium">Module</th>
                      <th className="px-4 py-3 font-medium">Enabled</th>
                      {ROLE_COLUMNS.map((role) => (
                        <th key={role.key} className="px-4 py-3 font-medium">
                          <div>{role.label}</div>
                          <div className={`text-[11px] font-normal ${muted}`}>{role.hint}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className={isDark ? 'divide-y divide-slate-800' : 'divide-y divide-slate-100'}>
                    {rows.map((mod) => (
                      <tr key={mod.module_key} className={isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}>
                        <td className="px-4 py-3">
                          <p className="font-medium">{mod.module_name}</p>
                          <p className={`text-xs ${muted}`}>{mod.module_key}</p>
                        </td>
                        <td className="px-4 py-3">
                          <label className="inline-flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={mod.is_enabled}
                              onChange={() => toggleEnabled(mod.module_key)}
                              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className="text-xs">{mod.is_enabled ? 'On' : 'Off'}</span>
                          </label>
                        </td>
                        {ROLE_COLUMNS.map((role) => {
                          const checked = mod.allowed_roles.includes(role.key);
                          return (
                            <td key={role.key} className="px-4 py-3">
                              <label className="inline-flex cursor-pointer items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={!mod.is_enabled}
                                  onChange={() => toggleRole(mod.module_key, role.key)}
                                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-40"
                                />
                                <span className={`text-xs font-medium ${checked && mod.is_enabled ? 'text-emerald-600' : muted}`}>
                                  {checked && mod.is_enabled ? 'Allow' : 'Deny'}
                                </span>
                              </label>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VoucherImportPermissions;
