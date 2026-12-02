import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import AuthFrame from './AuthFrame';

const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) setError('Invalid or missing token');
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!newPassword) {
      setError('Password is required');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await api.post('/api/auth/reset', { token, newPassword });
      setMessage('Password reset successfully. Redirecting to login...');
      setTimeout(() => navigate('/login'), 2200);
    } catch (err: any) {
      console.error('Reset error', err);
      setError(err?.response?.data?.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const fieldClass =
    'h-12 w-full rounded-xl border border-[#e1e6f2] bg-[#f7f8fc] px-4 text-sm text-[#10182c] outline-none transition placeholder:text-[#8b97b0] focus:border-[#3f4fe0] focus:bg-white focus:ring-4 focus:ring-[#3f4fe0]/10';

  return (
    <AuthFrame title="Reset password" subtitle="Choose a new password for your admin account.">
      {message ? (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>
      ) : null}
      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          type="password"
          placeholder="New password"
          className={fieldClass}
        />
        <input
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          type="password"
          placeholder="Confirm password"
          className={fieldClass}
        />
        <button
          type="submit"
          disabled={loading || !token}
          className="flex h-12 w-full items-center justify-center rounded-xl bg-[#3f4fe0] text-sm font-semibold text-white hover:bg-[#303db8] disabled:opacity-60"
        >
          {loading ? 'Saving...' : 'Reset password'}
        </button>
        <div className="text-center text-sm">
          <Link to="/login" className="font-medium text-[#3f4fe0] hover:text-[#303db8]">Back to login</Link>
        </div>
      </form>
    </AuthFrame>
  );
};

export default ResetPassword;
