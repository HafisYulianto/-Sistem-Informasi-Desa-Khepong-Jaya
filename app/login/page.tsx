'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isDemoAuthMode, setDemoAdminSession } from '@/lib/auth/demo-session';
import { gsap, useGsap, MOTION_QUERY } from '@/lib/motion/gsap';

export default function LoginPage() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Animasi masuk halaman login admin.
  useGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, () => {
        const card = root.querySelector<HTMLElement>('[data-login-card]');
        const stripe = root.querySelector<HTMLElement>('[data-login-stripe]');
        const icon = root.querySelector<HTMLElement>('[data-login-icon]');
        const copy = card ? gsap.utils.toArray<HTMLElement>('h1, p', card) : [];
        const fields = gsap.utils.toArray<HTMLElement>('form > div', root);
        const submit = root.querySelector<HTMLElement>('form > button');
        const footerItems = gsap.utils.toArray<HTMLElement>(
          '[data-login-footer] > *',
          root
        );
        const orbs = gsap.utils.toArray<HTMLElement>('[data-login-orb]', root);

        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

        if (card) {
          tl.fromTo(
            card,
            { y: 26, autoAlpha: 0, scale: 0.985 },
            {
              y: 0,
              autoAlpha: 1,
              scale: 1,
              duration: 0.72,
              clearProps: 'transform,opacity,visibility',
            }
          );
        }

        if (stripe) {
          tl.fromTo(
            stripe,
            { scaleX: 0, transformOrigin: 'left center' },
            { scaleX: 1, duration: 0.7, ease: 'power2.inOut' },
            0.18
          );
        }

        if (icon) {
          tl.fromTo(
            icon,
            { scale: 0.6, rotate: -12, autoAlpha: 0 },
            {
              scale: 1,
              rotate: 0,
              autoAlpha: 1,
              duration: 0.55,
              ease: 'back.out(2.2)',
              clearProps: 'transform,opacity,visibility',
            },
            0.22
          );
        }

        if (copy.length) {
          tl.fromTo(
            copy,
            { y: 14, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.5,
              stagger: 0.08,
              clearProps: 'transform,opacity,visibility',
            },
            0.3
          );
        }

        if (fields.length) {
          tl.fromTo(
            fields,
            { y: 16, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.5,
              stagger: 0.08,
              clearProps: 'transform,opacity,visibility',
            },
            0.42
          );
        }

        if (submit) {
          tl.fromTo(
            submit,
            { y: 14, autoAlpha: 0, scale: 0.96 },
            {
              y: 0,
              autoAlpha: 1,
              scale: 1,
              duration: 0.46,
              ease: 'back.out(1.8)',
              clearProps: 'transform,opacity,visibility',
            },
            0.58
          );
        }

        if (footerItems.length) {
          tl.fromTo(
            footerItems,
            { y: 10, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.42,
              stagger: 0.07,
              clearProps: 'transform,opacity,visibility',
            },
            0.68
          );
        }

        orbs.forEach((orb, index) => {
          gsap.to(orb, {
            x: index === 0 ? 22 : -18,
            y: index === 0 ? 16 : -14,
            scale: index === 0 ? 1.08 : 0.94,
            duration: 7 + index * 1.5,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          });
        });
      });
    },
    [],
    rootRef
  );

  // Getarkan ringan pesan error saat login gagal.
  useGsap(
    () => {
      if (!errorMsg) return;
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, () => {
        const alert = root.querySelector<HTMLElement>('[data-login-error]');
        if (!alert) return;

        gsap.fromTo(
          alert,
          { autoAlpha: 0, y: -10 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.32,
            ease: 'power2.out',
            clearProps: 'opacity,visibility',
          }
        );
        gsap.fromTo(
          alert,
          { x: 0 },
          {
            keyframes: { x: [-5, 5, -3, 0] },
            duration: 0.36,
            delay: 0.04,
            ease: 'power1.inOut',
            clearProps: 'transform',
          }
        );
      });
    },
    [errorMsg],
    rootRef
  );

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
    <div
      ref={rootRef}
      className="relative flex min-h-[80vh] items-center justify-center overflow-hidden px-4 py-14"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-50/70 via-background to-background" />
      <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
      <div
        data-login-orb
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        data-login-orb
        className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-accent/10 blur-3xl"
      />

      <div
        data-login-card
        className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white shadow-card"
      >
        <div
          data-login-stripe
          className="h-2 w-full bg-gradient-to-r from-primary via-emerald-400 to-accent"
        />
        <div className="space-y-7 p-8 sm:p-10">
          <div className="space-y-2 text-center">
            <div
              data-login-icon
              className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-emerald-700 text-white shadow-glow"
            >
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
            <div
              data-login-error
              className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700"
            >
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-extrabold text-white shadow-md transition-colors hover:bg-primary-hover hover:shadow-glow disabled:bg-slate-300"
            >
              <span>{loading ? 'Memverifikasi...' : 'Masuk ke Dashboard'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div data-login-footer className="space-y-3 border-t border-slate-100 pt-5 text-center">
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
