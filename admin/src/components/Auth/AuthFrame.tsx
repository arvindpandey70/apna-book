import React from 'react';
import { LayoutDashboard } from 'lucide-react';

interface AuthFrameProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const AuthFrame: React.FC<AuthFrameProps> = ({ title, subtitle, children }) => {
  return (
    <div className="min-h-screen bg-[#f3f5fb] lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden overflow-hidden bg-[#10182c] text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-24 top-[-80px] h-72 w-72 rounded-full bg-[#3f4fe0]/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-[-60px] right-[-40px] h-80 w-80 rounded-full bg-[#38bdf8]/20 blur-3xl" />

        <div className="relative z-10 p-12">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8b96ff] to-[#3f4fe0] shadow-lg shadow-[#3f4fe0]/40">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-semibold tracking-tight">ApnaBook</p>
              <p className="text-xs uppercase tracking-[0.16em] text-white/45">Admin console</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-md p-12">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">
            Run books, users, and subscriptions from one calm desk.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/65">
            A clearer workspace for accountants, companies, and payments.
          </p>
        </div>

        <div className="relative z-10 p-12 text-sm text-white/40">ApnaBook · Secure admin access</div>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-10">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#3f4fe0] text-white">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <p className="text-lg font-semibold text-[#10182c]">ApnaBook Admin</p>
          </div>

          <div className="rounded-3xl border border-[#e6ebf5] bg-white p-7 shadow-[0_24px_60px_rgba(16,24,44,0.08)] sm:p-8">
            <h1 className="text-[28px] font-semibold tracking-tight text-[#10182c]">{title}</h1>
            <p className="mt-1.5 text-sm text-[#5d6b86]">{subtitle}</p>
            <div className="mt-7">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuthFrame;
