'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isDemoAuthMode, setDemoAdminSession } from '@/lib/auth/demo-session';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const demoMode = isDemoAuthMode();

  const goToAdmin = () => {
    const redirectParam = new URLSearchParams(window.location.search).get('redirect');
    const target =
      redirectParam && redirectParam.startsWith('/admin') ? redirectParam : '/admin';
    router.push(target);
    router.refresh();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // Mode demo lokal: anggap verifikasi berhasil dan buat sesi login.
      if (demoMode) {
        setDemoAdminSession();
        goToAdmin();
        return;
      }
      setErrorMsg(error.message);
      setLoading(false);
    } else {
      goToAdmin();
    }
  };

  const handleDemoBypass = () => {
    if (!demoMode) {
      setErrorMsg('Mode demo tidak tersedia. Silakan masuk dengan akun administrator.');
      return;
    }
    setDemoAdminSession();
    goToAdmin();
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-10 pr-4 text-sm text-slate-800 transition-all placeholder:text-slate-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20';

  return (
    <div className="relative flex min-h-[80vh] items-center justify-center overflow-hidden px-4 py-14">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-50/70 via-background to-background" />
      <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white shadow-card">
        <div className="h-2 w-full bg-gradient-to-r from-primary via-emerald-400 to-accent" />
        <div className="space-y-7 p-8 sm:p-10">
          <div className="space-y-2 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-emerald-700 text-white shadow-glow">
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="font-heading text-2xl font-black tracking-tight text-slate-900">
              Portal Administrator Desa
            </h1>
            <p className="mx-auto max-w-xs text-xs leading-relaxed text-slate-500 sm:text-sm">
              Masuk untuk mengelola seluruh konten dan layanan Desa Khepong Jaya
            </p>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-sm">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Email Administrator
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Masukkan email administrator"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Kata Sandi</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-extrabold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-glow disabled:translate-y-0 disabled:bg-slate-300"
            >
              <span>{loading ? 'Memverifikasi...' : 'Masuk ke Dashboard'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="space-y-3 border-t border-slate-100 pt-5 text-center">
            {demoMode && (
              <button
                type="button"
                onClick={handleDemoBypass}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700 transition-all hover:bg-slate-200"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Masuk Langsung (Mode Demo / Pratinjau)</span>
              </button>
            )}
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-primary"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali ke Beranda Publik</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
