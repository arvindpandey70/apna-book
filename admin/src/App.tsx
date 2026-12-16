import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AdminProvider } from './context/AdminContext';
import { useAdmin } from './hooks/useAdmin';
import { useTheme } from './context/ThemeContext';
import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';
import ProtectedRoute from './routes/ProtectedRoute';

const Login = lazy(() => import('./components/Auth/Login'));
const ForgotPassword = lazy(() => import('./components/Auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./components/Auth/ResetPassword'));
const Dashboard = lazy(() => import('./components/Dashboard/Dashboard'));
const Ledgers = lazy(() => import('./components/Ledgers/Ledgers'));
const Groups = lazy(() => import('./components/Groups/Groups'));
const UserManagement = lazy(() => import('./components/Users/UserManagement'));
const CAManagement = lazy(() => import('./components/Users/CAManagement'));
const Traders = lazy(() => import('./components/Trader/Traders'));
const TraderDetail = lazy(() => import('./components/Trader/TraderDetail'));
const VoucherImportPermissions = lazy(() => import('./components/Trader/VoucherImportPermissions'));
const SubscriptionManagement = lazy(() => import('./components/Subscriptions/SubscriptionManagement'));
const PaymentHistory = lazy(() => import('./components/Payments/PaymentHistory'));
const Settings = lazy(() => import('./components/Settings/Settings'));

const PageLoader: React.FC = () => (
  <div className="flex items-center justify-center min-h-[40vh]">
    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
  </div>
);

const PageContent: React.FC = () => {
  const contentRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    el.classList.remove('page-enter');
    // Force reflow so the enter animation restarts on navigation
    void el.offsetWidth;
    el.classList.add('page-enter');
  }, [location.pathname]);

  return (
    <main className="flex-1 overflow-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
      <div ref={contentRef} className="page-enter">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/ledgers" element={<Ledgers />} />
              <Route path="/groups" element={<Groups />} />
              <Route path="/users" element={<UserManagement />} />
              <Route path="/ca-management" element={<CAManagement />} />
              <Route path="/trader" element={<Traders />} />
              <Route path="/trader/:id" element={<TraderDetail />} />
              <Route path="/voucher-permissions" element={<VoucherImportPermissions />} />
              <Route path="/subscriptions" element={<SubscriptionManagement />} />
              <Route path="/payments" element={<PaymentHistory />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Routes>
        </Suspense>
      </div>
    </main>
  );
};

const MainContent: React.FC = () => {
  const { theme } = useTheme();
  const { isAuthenticated } = useAdmin();

  if (!isAuthenticated) {
    return (
      <div className={`admin-shell min-h-screen ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </div>
    );
  }

  return (
    <div className={`admin-shell flex h-screen overflow-hidden ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <PageContent />
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <ThemeProvider>
        <AdminProvider>
          <MainContent />
        </AdminProvider>
      </ThemeProvider>
    </Router>
  );
};

export default App;
