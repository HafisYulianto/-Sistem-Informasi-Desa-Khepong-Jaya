'use client';

import { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { SiteIdentity } from '@/lib/types/database';
import { SPLASH_EXIT_EVENT, SPLASH_HIDDEN_EVENT } from '@/lib/motion/events';

interface SplashScreenProps {
  identity: SiteIdentity;
}

const DISPLAY_DURATION_MS = 1650;
const EXIT_DURATION_MS = 550;

export default function SplashScreen({ identity }: SplashScreenProps) {
  const pathname = usePathname();
  const isDashboardRoute =
    pathname?.startsWith('/admin') || pathname?.startsWith('/login');

  const [isVisible, setIsVisible] = useState(!isDashboardRoute);
  const [isExiting, setIsExiting] = useState(false);

  const dismiss = useCallback(() => {
    setIsExiting((prev) => {
      if (prev) return prev;
      return true;
    });
  }, []);

  useEffect(() => {
    if (isDashboardRoute) {
      setIsVisible(false);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const displayTime = prefersReducedMotion ? 500 : DISPLAY_DURATION_MS;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      dismiss();
    }, displayTime);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismiss();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isDashboardRoute, dismiss]);

  useEffect(() => {
    if (!isExiting) return;

    window.dispatchEvent(new Event(SPLASH_EXIT_EVENT));

    const exitTimer = window.setTimeout(() => {
      setIsVisible(false);
      document.body.style.overflow = '';
      window.dispatchEvent(new Event(SPLASH_HIDDEN_EVENT));
    }, EXIT_DURATION_MS);

    return () => window.clearTimeout(exitTimer);
  }, [isExiting]);

  if (!isVisible) return null;

  const logoSrc = identity.logo_url || '/logo.png';
  const locationParts = [
    identity.subdistrict ? `Kec. ${identity.subdistrict}` : null,
    identity.district ? `Kab. ${identity.district}` : null,
  ].filter(Boolean);

  return (
    <div
      data-splash-screen="true"
      role="status"
      aria-live="polite"
      aria-label={`Memuat ${identity.village_name}`}
      aria-hidden={isExiting}
      onClick={dismiss}
      className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-950 px-6 text-center transition-all duration-500 ease-out ${
        isExiting
          ? 'pointer-events-none scale-105 opacity-0'
          : 'scale-100 opacity-100'
      }`}
    >
      {/* Subtle decorative grid */}
      <div className="pointer-events-none absolute inset-0 bg-soft-grid opacity-70" />

      {/* Ambient radial glows */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-28 right-1/2 h-[360px] w-[360px] translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)' }}
      />

      {/* Main lockup */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Emblem wrapper with subtle pulse ring */}
        <div className="relative mb-7 flex items-center justify-center">
          <div className="animate-splashRing absolute -inset-4 rounded-[36px] border border-emerald-400/25" />
          <div className="absolute -inset-2 rounded-[32px] bg-gradient-to-br from-primary/35 via-emerald-400/15 to-accent/35 blur-xl" />

          <div className="animate-splashPop relative rounded-[28px] bg-gradient-to-br from-emerald-400 via-primary to-accent p-[2.5px] shadow-2xl shadow-emerald-950/80">
            <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-[26px] bg-white p-2.5 sm:h-32 sm:w-32">
              <Image
                src={logoSrc}
                alt={`Logo ${identity.village_name}`}
                fill
                priority
                sizes="(max-width: 640px) 112px, 128px"
                className="object-contain p-2.5"
              />
            </div>
          </div>
        </div>

        {/* Subtitle / portal label */}
        <p
          className="animate-fadeIn text-[11px] font-bold uppercase tracking-[0.28em] text-amber-300/90 sm:text-xs"
          style={{ animationDelay: '120ms' }}
        >
          Sistem Informasi Desa
        </p>

        {/* Village name */}
        <h1
          className="animate-fadeIn mt-2 font-heading text-3xl font-black tracking-tight text-white sm:text-4xl"
          style={{ animationDelay: '220ms' }}
        >
          {identity.village_name}
        </h1>

        {/* Location */}
        {locationParts.length > 0 && (
          <p
            className="animate-fadeIn mt-2 text-xs font-medium text-slate-300/85 sm:text-sm"
            style={{ animationDelay: '320ms' }}
          >
            {locationParts.join(' • ')}
            {identity.province ? ` — ${identity.province}` : ''}
          </p>
        )}

        {/* Loading bar */}
        <div
          className="animate-fadeIn mt-8 h-1 w-48 overflow-hidden rounded-full bg-white/10 sm:w-56"
          style={{ animationDelay: '360ms' }}
        >
          <div className="animate-splashProgress h-full rounded-full bg-gradient-to-r from-primary via-emerald-400 to-accent" />
        </div>
      </div>

      {/* Subtle footer hint */}
      <span
        className="animate-fadeIn pointer-events-none absolute bottom-7 text-[11px] font-medium tracking-wide text-slate-400/75"
        style={{ animationDelay: '550ms' }}
      >
        Ketuk layar untuk melewati
      </span>
    </div>
  );
}
