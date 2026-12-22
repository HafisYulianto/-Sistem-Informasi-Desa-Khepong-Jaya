'use client';

import { useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  gsap,
  ScrollTrigger,
  SplitText,
  useGsap,
  MOTION_QUERY,
  SPLASH_HIDDEN_EVENT,
  afterSplash,
  finalizeReveal,
  makeContextSafe,
  setupStaggerBatch,
} from '@/lib/motion/gsap';

const EXCLUDED_PREFIXES = ['/admin', '/login'];

interface RevealVariant {
  from: gsap.TweenVars;
  to: gsap.TweenVars;
}

const REVEAL_VARIANTS: Record<string, RevealVariant> = {
  up: { from: { y: 28, autoAlpha: 0 }, to: { y: 0, autoAlpha: 1 } },
  down: { from: { y: -24, autoAlpha: 0 }, to: { y: 0, autoAlpha: 1 } },
  left: { from: { x: -36, autoAlpha: 0 }, to: { x: 0, autoAlpha: 1 } },
  right: { from: { x: 36, autoAlpha: 0 }, to: { x: 0, autoAlpha: 1 } },
  scale: {
    from: { scale: 0.94, autoAlpha: 0, transformOrigin: '50% 50%' },
    to: { scale: 1, autoAlpha: 1 },
  },
  fade: { from: { autoAlpha: 0 }, to: { autoAlpha: 1 } },
  line: {
    from: { scaleX: 0, autoAlpha: 0, transformOrigin: 'left center' },
    to: { scaleX: 1, autoAlpha: 1 },
  },
};

function toNumber(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Saat pindah halaman, GSAP mengembalikan elemen yang persisten (mis. Footer)
 * ke kondisi awal animasi. Bersihkan penanda "revealed" agar animasi dapat
 * dijalankan ulang dan elemen tidak tertinggal dalam keadaan tersembunyi.
 */
function resetRevealedElements() {
  document.querySelectorAll<HTMLElement>('[data-revealed]').forEach((el) => {
    el.removeAttribute('data-revealed');
    el.style.removeProperty('opacity');
    el.style.removeProperty('visibility');
    el.style.removeProperty('transform');
    el.style.removeProperty('transform-origin');
    el.style.removeProperty('translate');
    el.style.removeProperty('rotate');
    el.style.removeProperty('scale');
  });
}

export default function ScrollMotion() {
  const pathname = usePathname() || '/';
  const isExcluded = EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const barRef = useRef<HTMLDivElement>(null);

  useGsap(
    () => {
      const root = document.documentElement;
      if (isExcluded) {
        root.classList.remove('motion-ready');
        root.removeAttribute('data-motion-init');
        return;
      }

      const mm = gsap.matchMedia();

      mm.add(MOTION_QUERY, (_context, contextSafe) => {
        // Kelas ini hanya aktif saat animasi benar-benar berjalan
        root.classList.add('motion-ready');
        root.setAttribute('data-motion-init', 'true');

        const safe = makeContextSafe(contextSafe);

        // Indikator progres scroll di bagian paling atas halaman
        const bar = barRef.current;
        if (bar) {
          gsap.set(bar, { scaleX: 0, transformOrigin: 'left center' });
          gsap.to(bar, {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: document.documentElement,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.3,
              invalidateOnRefresh: true,
            },
          });
        }

        const buildAnimations = safe(() => {
          /* 1. Reveal per elemen dengan variasi arah */
          gsap.utils
            .toArray<HTMLElement>('[data-reveal]:not([data-revealed])')
            .forEach((el) => {
              if (el.closest('[data-motion-ignore]')) return;

              const variantKey = (el.dataset.reveal || 'up').trim() || 'up';
              const variant = REVEAL_VARIANTS[variantKey] ?? REVEAL_VARIANTS.up;
              const delay = toNumber(el.dataset.revealDelay, 0);
              const duration = toNumber(el.dataset.revealDuration, 0.85);

              gsap.set(el, variant.from);
              gsap.to(el, {
                ...variant.to,
                duration,
                delay,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: el,
                  start: el.dataset.revealStart || 'top 88%',
                  once: true,
                },
                onComplete: () => finalizeReveal(el),
              });
            });

          /* 2. Stagger grid: muncul bertahap per kelompok saat masuk layar */
          gsap.utils.toArray<HTMLElement>('[data-stagger]').forEach((container) => {
            if (container.closest('[data-motion-ignore]')) return;

            const items = Array.from(container.children).filter(
              (child): child is HTMLElement =>
                child instanceof HTMLElement && !child.hasAttribute('data-revealed')
            );
            if (!items.length) return;

            setupStaggerBatch(
              items,
              {
                y: toNumber(container.dataset.staggerY, 26),
                stagger: toNumber(container.dataset.staggerStep, 0.08),
                duration: toNumber(container.dataset.staggerDuration, 0.8),
              },
              safe
            );
          });

          /* 3. Judul: kata demi kata muncul dari bawah */
          gsap.utils
            .toArray<HTMLElement>('[data-heading-reveal]:not([data-revealed])')
            .forEach((heading) => {
              if (heading.closest('[data-motion-ignore]')) return;

              const split = SplitText.create(heading, {
                type: 'words',
                wordsClass: 'motion-word',
                aria: 'auto',
              });

              // Tampilkan heading (mengalahkan pra-hide CSS), tapi kata-kata masih disembunyikan
              gsap.set(heading, { autoAlpha: 1 });
              gsap.set(split.words, { autoAlpha: 0, yPercent: 55 });

              gsap.to(split.words, {
                autoAlpha: 1,
                yPercent: 0,
                duration: toNumber(heading.dataset.headingDuration, 0.78),
                ease: 'power3.out',
                stagger: toNumber(heading.dataset.headingStagger, 0.035),
                scrollTrigger: {
                  trigger: heading,
                  start: heading.dataset.headingStart || 'top 88%',
                  once: true,
                },
                onComplete: () => {
                  heading.setAttribute('data-revealed', '');
                  split.revert();
                  gsap.set(heading, { clearProps: 'opacity,visibility' });
                },
              });
            });

          /* 4. Parallax ringan untuk elemen dekoratif */
          gsap.utils
            .toArray<HTMLElement>('[data-parallax]')
            .forEach((el) => {
              if (el.closest('[data-motion-ignore]')) return;

              const speed = toNumber(el.dataset.parallax, 20);
              if (!speed) return;

              const trigger = el.closest('section') ?? el;
              gsap.fromTo(
                el,
                { y: speed },
                {
                  y: -speed,
                  ease: 'none',
                  scrollTrigger: {
                    trigger,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: true,
                  },
                }
              );
            });

          /* 5. Refresh posisi trigger setelah layout & gambar stabil */
          let disposed = false;
          const refresh = () => {
            if (!disposed) ScrollTrigger.refresh();
          };

          const rafId = window.requestAnimationFrame(refresh);
          window.addEventListener(SPLASH_HIDDEN_EVENT, refresh);

          const supportsLoadEvent = document.readyState !== 'complete';
          if (supportsLoadEvent) {
            window.addEventListener('load', refresh, { once: true });
          }

          if (document.fonts?.ready) {
            document.fonts.ready.then(refresh).catch(() => {});
          }

          return () => {
            disposed = true;
            window.cancelAnimationFrame(rafId);
            window.removeEventListener(SPLASH_HIDDEN_EVENT, refresh);
            if (supportsLoadEvent) {
              window.removeEventListener('load', refresh);
            }
          };
        });

        const stopWaiting = afterSplash(buildAnimations);
        return () => {
          stopWaiting();
          resetRevealedElements();
          root.classList.remove('motion-ready');
          root.removeAttribute('data-motion-init');
        };
      });
    },
    [pathname, isExcluded]
  );

  if (isExcluded) return null;

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] origin-left scale-x-0 bg-gradient-to-r from-primary via-accent to-primary"
    />
  );
}
