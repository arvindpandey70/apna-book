import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AuthFrame from './AuthFrame';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!email.trim()) {
      setError('Email is required');
      return;
    }

    setLoading(true);
    try {
      // Backend /api/auth/forgot (or wherever the main auth route is accessible for admin). 
      // Wait, is it /api/admin/forgot? Let's check where the backend is mounted.
      // Wait, the regular user forgotPassword routes are in /auth/forgot.
      const response = await api.post('/api/auth/forgot', { email: email.trim() });
      if (response.data.otpToken) {
        setOtpToken(response.data.otpToken);
        setStep(2);
        setMessage('An OTP has been sent to your email.');
      } else {
        setMessage(response.data.message || 'If an account exists, a reset email has been sent.');
      }
    } catch (err: any) {
      console.error('Forgot error', err);
      setError(err?.response?.data?.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!otp.trim() || otp.length !== 4) {
      setError('Valid 4-digit OTP is required');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/api/auth/verify-otp', { otpToken, otp: otp.trim() });
      if (response.data.resetToken) {
        setMessage('OTP verified successfully! Redirecting...');
        setTimeout(() => {
          navigate(`/reset-password?token=${response.data.resetToken}`);
        }, 1000);
      }
    } catch (err: any) {
      console.error('Verify OTP error', err);
      setError(err?.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const fieldClass =
    'h-12 w-full rounded-xl border border-[#e1e6f2] bg-[#f7f8fc] px-4 text-sm text-[#10182c] outline-none transition placeholder:text-[#8b97b0] focus:border-[#3f4fe0] focus:bg-white focus:ring-4 focus:ring-[#3f4fe0]/10';

  return (
    <AuthFrame
      title="Forgot password"
      subtitle={step === 1 ? 'We will email you a 4-digit code.' : 'Enter the code from your email.'}
    >
      {message ? (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>
      ) : null}
      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
      ) : null}

      {step === 1 ? (
        <form onSubmit={handleSendEmail} className="space-y-4">
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            placeholder="Email address"
            className={fieldClass}
          />
          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#3f4fe0] text-sm font-semibold text-white hover:bg-[#303db8] disabled:opacity-60"
          >
            {loading ? 'Sending...' : 'Send OTP'}
          </button>
          <div className="text-center text-sm">
            <Link to="/login" className="font-medium text-[#3f4fe0] hover:text-[#303db8]">Back to login</Link>
          </div>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <input
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            type="text"
            maxLength={4}
            placeholder="4-digit OTP"
            className={`${fieldClass} text-center text-lg tracking-[0.4em]`}
          />
          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#3f4fe0] text-sm font-semibold text-white hover:bg-[#303db8] disabled:opacity-60"
          >
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>
          <div className="text-center text-sm">
            <button
              type="button"
              onClick={() => { setStep(1); setOtp(''); setMessage(''); setError(''); }}
              className="font-medium text-[#3f4fe0] hover:text-[#303db8]"
            >
              Change email / resend
            </button>
          </div>
        </form>
      )}
    </AuthFrame>
  );
};

export default ForgotPassword;
