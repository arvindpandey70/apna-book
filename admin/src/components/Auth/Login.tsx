import React, { useState, useRef, useEffect } from 'react';
import { useAdmin } from '../../hooks/useAdmin';
import { gsap } from 'gsap';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import AuthFrame from './AuthFrame';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import api from '../../services/api';

const Login: React.FC = () => {
  const { login } = useAdmin();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tl = gsap.timeline();

    tl.fromTo(containerRef.current,
      { opacity: 0 },
      { opacity: 1, duration: 0.5, ease: "power2.out" }
    );

    tl.fromTo(formRef.current,
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, ease: "power2.out" }
    );
  }, []);

  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    try {
      const endpoint = isLogin ? '/api/admin/login' : '/api/admin/signup';
      const response = await api.post(endpoint, {
        email: formData.email,
        password: formData.password
      });

      const data = response.data;

      Swal.fire({
        icon: 'success',
        title: 'Success',
        text: data.message,
        timer: 1500,
        showConfirmButton: false
      }).then(() => {
        login(data.token, data.user);
        navigate('/dashboard');
      });
    } catch (error: any) {
      console.error('Auth Error:', error);
      setErrors({ submit: error.response?.data?.message || (isLogin ? 'Invalid email or password' : 'Error creating account') });
    } finally {
      setIsLoading(false);
    }
  };

  const fieldClass =
    'h-12 w-full rounded-xl border border-[#e1e6f2] bg-[#f7f8fc] pl-11 pr-11 text-sm text-[#10182c] outline-none transition placeholder:text-[#8b97b0] focus:border-[#3f4fe0] focus:bg-white focus:ring-4 focus:ring-[#3f4fe0]/10';

  return (
    <div ref={containerRef}>
      <AuthFrame
        title={isLogin ? 'Welcome back' : 'Create account'}
        subtitle={isLogin ? 'Sign in to the ApnaBook admin desk.' : 'Set up a new admin account.'}
      >
        <div ref={formRef}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {errors.submit && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {errors.submit}
              </div>
            )}

            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8492ab]" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className={fieldClass}
                placeholder="Email address"
                required
              />
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8492ab]" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className={fieldClass}
                placeholder="Password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8492ab] hover:text-[#10182c]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {isLogin && (
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-sm text-[#45526c]">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    className="h-4 w-4 rounded border-[#d5dced] text-[#3f4fe0] focus:ring-[#3f4fe0]"
                    onChange={(e) => setFormData({ ...formData, rememberMe: e.target.checked })}
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-sm font-medium text-[#3f4fe0] hover:text-[#303db8]"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-[#3f4fe0] text-sm font-semibold text-white shadow-sm transition hover:bg-[#303db8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (isLogin ? 'Signing in...' : 'Creating account...') : isLogin ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setErrors({});
            }}
            className="mt-5 w-full text-center text-sm font-medium text-[#45526c] hover:text-[#10182c]"
          >
            {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </button>

          <div className="mt-5 rounded-2xl bg-[#f4f6fb] px-4 py-3 text-center text-xs leading-5 text-[#5d6b86]">
            Demo · admin@apnabook.com · admin123
          </div>
        </div>
      </AuthFrame>
    </div>
  );
};

export default Login;
