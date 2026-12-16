import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import StatsCard from './StatsCard';
import { mockChartData } from '../../data/mockData';
import { Users, Building2, UserCheck, DollarSign } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import api from '../../services/api';

const RevenueChart = lazy(() => import('./RevenueChart'));

interface DashboardStats {
  totalCA: number;
  totalEmployees: number;
  totalCompanies: number;
  monthlyRevenue: number;
  failedPayments: number;
}

interface Activity {
  type: string;
  title: string;
  time: string;
  user: string;
  owner: string;
}

const Dashboard: React.FC = () => {
  const { theme } = useTheme();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(true);

  const fetchDashboardData = async () => {
    setIsLoadingStats(true);
    setIsLoadingCompanies(true);

    const statsPromise = api
      .get('/api/admin/dashboard-stats')
      .then((statsRes) => {
        setStats(statsRes.data.stats);
        setActivities(statsRes.data.recentActivity);
      })
      .catch((error) => {
        console.error('Failed to fetch dashboard stats:', error);
      })
      .finally(() => setIsLoadingStats(false));

    const companiesPromise = api
      .get('/api/admin/all-companies')
      .then((companiesRes) => {
        setCompanies(companiesRes.data);
      })
      .catch((error) => {
        console.error('Failed to fetch companies:', error);
      })
      .finally(() => setIsLoadingCompanies(false));

    await Promise.all([statsPromise, companiesPromise]);
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const filteredCompanies = companies.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className={`text-[28px] font-semibold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-[#10182c]'}`}>Dashboard</h1>
          <p className={`mt-1 text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Welcome back. Here is what is happening today.</p>
        </div>
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <button
            onClick={fetchDashboardData}
            disabled={isLoadingStats || isLoadingCompanies}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primaryDark disabled:opacity-60"
          >
            Refresh Data
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      {isLoadingStats ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
          <StatsCard
            title="Total Admin Users"
            value={stats?.totalCA.toLocaleString() || '0'}
            change="+2 from last week"
            changeType="positive"
            icon={UserCheck}
            color="bg-primary"
          />
          <StatsCard
            title="Total App Users"
            value={stats?.totalEmployees.toLocaleString() || '0'}
            change="+12% from last month"
            changeType="positive"
            icon={Users}
            color="bg-blue-600"
          />
          <StatsCard
            title="Total Companies"
            value={stats?.totalCompanies.toLocaleString() || '0'}
            change="+5 new today"
            changeType="positive"
            icon={Building2}
            color="bg-green-600"
          />
          <StatsCard
            title="Monthly Revenue"
            value={formatCurrency(stats?.monthlyRevenue || 0)}
            change="+15.3% from last month"
            changeType="positive"
            icon={DollarSign}
            color="bg-purple-600"
          />
        </div>
      )}

      {/* Companies List Section */}
      <div className={`rounded-xl shadow-sm border p-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
          <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>All Registered Companies</h3>
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Search companies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-4 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
                }`}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {isLoadingCompanies ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className={`text-left text-xs font-black uppercase tracking-wider ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  <th className="px-4 py-3 border-b border-gray-700/50">Company Name</th>
                  <th className="px-4 py-3 border-b border-gray-700/50">Email</th>
                  <th className="px-4 py-3 border-b border-gray-700/50">PAN</th>
                  <th className="px-4 py-3 border-b border-gray-700/50">Registration Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredCompanies.length > 0 ? filteredCompanies.map((company) => (
                  <tr key={company.id} className={`${theme === 'dark' ? 'hover:bg-gray-700/30' : 'hover:bg-gray-50'} transition-colors group`}>
                    <td className={`px-4 py-4 border-b ${theme === 'dark' ? 'border-gray-700/50' : 'border-gray-100'}`}>
                      <div className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{company.name}</div>
                      <div className="text-xs text-gray-500">ID: #{company.id}</div>
                    </td>
                    <td className={`px-4 py-4 border-b ${theme === 'dark' ? 'border-gray-700/50' : 'border-gray-100'} text-sm text-gray-400`}>
                      {company.email || '—'}
                    </td>
                    <td className={`px-4 py-4 border-b ${theme === 'dark' ? 'border-gray-700/50' : 'border-gray-100'} text-sm text-gray-400 font-mono`}>
                      {company.pan_number || '—'}
                    </td>
                    <td className={`px-4 py-4 border-b ${theme === 'dark' ? 'border-gray-700/50' : 'border-gray-100'} text-sm text-gray-400`}>
                      {company.created_at ? new Date(company.created_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                      No companies found matching your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-6">
        <Suspense
          fallback={
            <div className={`rounded-xl shadow-sm border p-6 h-[22rem] flex items-center justify-center ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          }
        >
          <RevenueChart
            data={mockChartData}
            type="line"
            title="Monthly Revenue Trend"
          />
        </Suspense>
        {/* Recent Activity */}
        <div className={`rounded-xl shadow-sm border p-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Recent Activity</h3>
          <div className="space-y-3">
            {activities.length > 0 ? activities.map((activity, index) => (
              <div key={index} className={`flex items-center justify-between py-3 border-b last:border-0 ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${activity.type === 'company_created' ? 'bg-green-100' : 'bg-blue-100'}`}>
                    {activity.type === 'company_created' ? (
                      <Building2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <Users className="w-5 h-5 text-blue-600" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {activity.title}: <span className="text-primary">{activity.user}</span>
                    </p>
                    <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      {formatDistanceToNow(new Date(activity.time), { addSuffix: true })} • Owner: {activity.owner || 'System'}
                    </p>
                  </div>
                </div>
              </div>
            )) : (
              <p className="text-center py-4 text-gray-500">No recent activity found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;