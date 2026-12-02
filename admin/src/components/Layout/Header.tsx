import React from 'react';
import { useAdmin } from '../../hooks/useAdmin';
import { useTheme } from '../../context/ThemeContext';
import { Menu, Bell, Search, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import api from '../../services/api';

const Header: React.FC = () => {
  const { sidebarOpen, setSidebarOpen, logout, adminData } = useAdmin();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const isDark = theme === 'dark';

  const handleLogout = async () => {
    try {
      await api.post('/api/admin/logout');
    } catch (error) {
      console.error('Logout error:', error);
    }
    logout();
    navigate('/');
  };

  const initial = (adminData?.email || 'A').charAt(0).toUpperCase();

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-xl ${
        isDark ? 'border-white/8 bg-[#11192b]/80' : 'border-[#e4e9f4] bg-white/75'
      }`}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            title="Toggle Sidebar"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`rounded-xl p-2 transition-colors ${
              isDark ? 'text-white hover:bg-white/8' : 'text-[#10182c] hover:bg-[#eef1f8]'
            }`}
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="relative hidden sm:block">
            <Search className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
            <input
              type="text"
              placeholder="Search anything..."
              className={`h-10 w-64 rounded-full border pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 lg:w-80 ${
                isDark
                  ? 'border-white/10 bg-white/5 text-white placeholder:text-gray-500'
                  : 'border-[#e4e9f4] bg-[#f6f8fc] text-gray-900 placeholder:text-gray-400'
              }`}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            title="Notifications"
            className={`relative rounded-xl p-2 transition-colors ${
              isDark ? 'text-white hover:bg-white/8' : 'text-[#10182c] hover:bg-[#eef1f8]'
            }`}
          >
            <Bell className="h-5 w-5" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#ef4d6a] ring-2 ring-white dark:ring-[#11192b]" />
          </button>

          <div className={`hidden h-8 w-px md:block ${isDark ? 'bg-white/10' : 'bg-[#e4e9f4]'}`} />

          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#6d7bff] to-[#3f4fe0] text-sm font-semibold text-white">
              {initial}
            </div>
            <div className="hidden min-w-0 md:block">
              <div className={`truncate text-sm font-semibold ${isDark ? 'text-white' : 'text-[#10182c]'}`}>
                {adminData?.email || 'Admin'}
              </div>
              <div className={`text-xs capitalize ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {adminData?.role || 'Administrator'}
              </div>
            </div>
          </div>

          <button
            title="Logout"
            onClick={handleLogout}
            className={`rounded-xl p-2 transition-colors ${
              isDark ? 'text-rose-300 hover:bg-rose-500/15' : 'text-rose-600 hover:bg-rose-50'
            }`}
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
