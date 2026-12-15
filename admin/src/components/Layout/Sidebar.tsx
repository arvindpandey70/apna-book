import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAdmin } from '../../hooks/useAdmin';
import { useTheme } from '../../context/ThemeContext';
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  Users,
  Building2,
  CreditCard,
  Receipt,
  Settings,
  Shield,
  Moon,
  Sun,
  X,
  LogOut
} from 'lucide-react';

import api from '../../services/api';

const Sidebar: React.FC = () => {
  const { sidebarOpen, setSidebarOpen, logout } = useAdmin();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { id: 'ledgers', label: 'Ledgers', icon: BookOpen, path: '/ledgers' },
    { id: 'groups', label: 'Groups', icon: Layers, path: '/groups' },
    { id: 'users', label: 'Accountant Management', icon: Users, path: '/users' },
    { id: 'ca-management', label: 'CA Management', icon: Users, path: '/ca-management' },
    { id: 'trader', label: 'Trader Management', icon: Building2, path: '/trader' },
    { id: 'voucher-permissions', label: 'Voucher Permissions', icon: Shield, path: '/voucher-permissions' },
    { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard, path: '/subscriptions' },
    { id: 'payments', label: 'Payment History', icon: Receipt, path: '/payments' },
    { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' }
  ];

  const handleMenuClick = (path: string) => {
    navigate(path);
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/api/admin/logout');
    } catch (error) {
      console.error('Logout error:', error);
    }
    logout();
    navigate('/');
  };

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#080d18]/55 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-full shrink-0 flex-col overflow-hidden bg-[#10182c] text-white transition-[width] duration-300 ease-out lg:relative ${
          sidebarOpen ? 'w-[272px]' : 'w-0'
        }`}
      >
        <div className="flex h-full w-[272px] flex-col">
          <div className="flex items-center justify-between px-5 pb-4 pt-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6d7bff] to-[#3f4fe0] shadow-lg shadow-[#3f4fe0]/30">
                <LayoutDashboard className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-[15px] font-semibold tracking-tight text-white">ApnaBook</h1>
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/45">Admin</p>
              </div>
            </div>
            <button
              title="Close Sidebar"
              onClick={() => setSidebarOpen(false)}
              className="rounded-xl p-2 text-white/70 hover:bg-white/10 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 pb-4">
            <p className="px-3 pb-2 pt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/35">
              Menu
            </p>
            <ul className="space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => handleMenuClick(item.path)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-medium transition-colors ${
                        active
                          ? 'bg-white text-[#1a2460] shadow-sm'
                          : 'text-white/72 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-[#3f4fe0]' : 'text-white/55'}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="space-y-1 border-t border-white/10 p-3">
            <button
              onClick={toggleTheme}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium text-white/72 hover:bg-white/8 hover:text-white"
            >
              {isDark ? <Sun className="h-[18px] w-[18px] text-white/55" /> : <Moon className="h-[18px] w-[18px] text-white/55" />}
              {isDark ? 'Light mode' : 'Dark mode'}
            </button>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium text-rose-200 hover:bg-rose-500/15"
            >
              <LogOut className="h-[18px] w-[18px]" />
              Logout
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
