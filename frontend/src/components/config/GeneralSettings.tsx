import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCompany } from '../../context/CompanyContext';
import Swal from 'sweetalert2';

function isTruthyFlag(val: unknown): boolean {
  return val === true || val === 1 || val === '1' || val === 'true';
}

const FY_MONTHS = [
  { value: 4, label: 'Apr' },
  { value: 5, label: 'May' },
  { value: 6, label: 'Jun' },
  { value: 7, label: 'Jul' },
  { value: 8, label: 'Aug' },
  { value: 9, label: 'Sep' },
  { value: 10, label: 'Oct' },
  { value: 11, label: 'Nov' },
  { value: 12, label: 'Dec' },
  { value: 1, label: 'Jan' },
  { value: 2, label: 'Feb' },
  { value: 3, label: 'Mar' }
];

function parseMonth(val: unknown): number | null {
  if (val === undefined || val === null || val === '') return null;
  const n = Number(val);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

const GeneralSettings = () => {
  const navigate = useNavigate();
  const { companyInfo, updateCompany, activeCompanyId } = useCompany();
  const [backDateAllowed, setBackDateAllowed] = useState(false);
  const [backDateMonth, setBackDateMonth] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const updateCompanyRef = useRef(updateCompany);
  updateCompanyRef.current = updateCompany;

  useEffect(() => {
    if (companyInfo) {
      const legacyFlag = (companyInfo as Record<string, unknown>).back_date_allowed;
      const legacyMonth = (companyInfo as Record<string, unknown>).back_date_month;
      setBackDateAllowed(isTruthyFlag(companyInfo.backDateAllowed ?? legacyFlag));
      setBackDateMonth(parseMonth(companyInfo.backDateMonth ?? legacyMonth));
    }
  }, [companyInfo]);

  useEffect(() => {
    if (!activeCompanyId) return;
    let cancelled = false;

    const loadSettings = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL;
        const response = await fetch(`${apiUrl}/api/company/company/${activeCompanyId}`, {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        if (!response.ok || cancelled) return;
        const data: Record<string, unknown> = await response.json();
        const isAllowed = isTruthyFlag(data.backDateAllowed ?? data.back_date_allowed);
        const month = isAllowed ? parseMonth(data.backDateMonth ?? data.back_date_month) : null;
        if (!cancelled) {
          setBackDateAllowed(isAllowed);
          setBackDateMonth(month);
          updateCompanyRef.current(activeCompanyId, { backDateAllowed: isAllowed, backDateMonth: month });
        }
      } catch (err) {
        console.error('Failed to load general settings:', err);
      }
    };

    loadSettings();
    return () => {
      cancelled = true;
    };
  }, [activeCompanyId]);

  const saveSettings = async (nextAllowed: boolean, nextMonth: number | null) => {
    if (!activeCompanyId) return;

    const prevAllowed = backDateAllowed;
    const prevMonth = backDateMonth;
    const normalizedMonth = nextAllowed ? nextMonth : null;

    setBackDateAllowed(nextAllowed);
    setBackDateMonth(normalizedMonth);
    setIsSaving(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const response = await fetch(`${apiUrl}/api/company/company/${activeCompanyId}/general-settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          backDateAllowed: nextAllowed,
          backDateMonth: normalizedMonth
        })
      });

      const data = await response.json().catch(() => ({})) as { message?: string };

      if (response.ok) {
        updateCompany(activeCompanyId, { backDateAllowed: nextAllowed, backDateMonth: normalizedMonth });
        Swal.fire({
          icon: 'success',
          title: 'Success',
          text: 'Setting updated',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 2000
        });
      } else {
        throw new Error(data.message || 'Failed to update');
      }
    } catch (error: unknown) {
      console.error('Save error:', error);
      setBackDateAllowed(prevAllowed);
      setBackDateMonth(prevMonth);
      const message = error instanceof Error ? error.message : 'Failed to save';
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: message
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="pt-[56px] px-4">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <button
              title='Back to Reports'
              type='button'
              onClick={() => navigate('/app/config')}
              className="mr-4 p-2 rounded-full hover:bg-gray-200 transition-colors"
            >
              <ArrowLeft size={20} />
            </button>
            <h2 className="text-xl font-semibold text-gray-900">General Settings</h2>
          </div>
          {isSaving && (
            <div className="flex items-center gap-2 text-blue-600 text-sm font-medium">
              <Loader2 className="animate-spin" size={16} />
              Saving...
            </div>
          )}
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-1">System Configuration</h3>
            <p className="text-sm text-gray-600 mb-6">Configure basic system settings and company-wide rules</p>
            
            <div className="space-y-6">
              <div className="p-4 rounded-lg bg-gray-50 border border-gray-100 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="flex items-center h-5">
                    <input
                      id="backdate_allow"
                      name="backdate_allow"
                      type="checkbox"
                      disabled={isSaving}
                      checked={backDateAllowed}
                      onChange={(e) => saveSettings(e.target.checked, e.target.checked ? backDateMonth : null)}
                      className="h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer disabled:opacity-50"
                    />
                  </div>
                  <div className="flex flex-col">
                    <label htmlFor="backdate_allow" className="font-medium text-gray-900 cursor-pointer">
                      Allow Back-Dated Vouchers
                    </label>
                    <p className="text-sm text-gray-500">
                      If disabled, users will only be able to record vouchers for the current date. 
                      Historical entries will be restricted.
                    </p>
                  </div>
                </div>

                <div className="pl-9 pt-2 border-t border-gray-200">
                  <p className="text-sm font-medium text-gray-800 mb-2">
                    Month-Wise Allow (Optional)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => saveSettings(true, null)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors disabled:opacity-50 ${
                        backDateAllowed && backDateMonth === null
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                      }`}
                    >
                      All Months
                    </button>
                    {FY_MONTHS.map((m) => {
                      const active = backDateAllowed && backDateMonth === m.value;
                      return (
                        <button
                          key={m.value}
                          type="button"
                          disabled={isSaving}
                          onClick={() => saveSettings(true, active ? null : m.value)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors disabled:opacity-50 ${
                            active
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                          }`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Click a month to allow back-dated vouchers only in that month.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneralSettings;