'use client';

import { useRef } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  FilePlus2,
  MessagesSquare,
  Newspaper,
  Palette,
  PieChart,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {
  gsap,
  ScrollTrigger,
  useGsap,
  MOTION_QUERY,
  createCounterFromText,
  makeContextSafe,
} from '@/lib/motion/gsap';

export interface DashboardCounts {
  posts: number;
  umkm: number;
  officials: number;
  apbdes: number;
}

interface AdminDashboardProps {
  counts: DashboardCounts;
}

interface MetricDefinition {
  key: keyof DashboardCounts;
  title: string;
  legendLabel: string;
  hint: string;
  href: string;
  icon: LucideIcon;
  iconClass: string;
  glowColor: string;
  chartColor: string;
}

interface ShortcutDefinition {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  iconClass: string;
  glowColor: string;
  accentColor: string;
}

const METRIC_DEFINITIONS: MetricDefinition[] = [
  {
    key: 'posts',
    title: 'Berita & Artikel',
    legendLabel: 'Berita',
    hint: 'Publikasi informasi & kegiatan desa',
    href: '/admin/berita',
    icon: Newspaper,
    iconClass: 'bg-blue-50 text-blue-600',
    glowColor: 'rgba(59, 130, 246, 0.2)',
    chartColor: '#60a5fa',
  },
  {
    key: 'umkm',
    title: 'Produk UMKM',
    legendLabel: 'UMKM',
    hint: 'Katalog produk warga desa',
    href: '/admin/umkm',
    icon: ShoppingBag,
    iconClass: 'bg-amber-50 text-amber-600',
    glowColor: 'rgba(245, 158, 11, 0.2)',
    chartColor: '#fbbf24',
  },
  {
    key: 'officials',
    title: 'Perangkat Desa',
    legendLabel: 'Aparatur',
    hint: 'Struktur aparatur pemerintahan',
    href: '/admin/aparatur',
    icon: Users,
    iconClass: 'bg-emerald-50 text-emerald-600',
    glowColor: 'rgba(16, 185, 129, 0.2)',
    chartColor: '#34d399',
  },
  {
    key: 'apbdes',
    title: 'Item APBDes 2026',
    legendLabel: 'APBDes',
    hint: 'Rincian anggaran & realisasi',
    href: '/admin/apbdes',
    icon: PieChart,
    iconClass: 'bg-purple-50 text-purple-600',
    glowColor: 'rgba(168, 85, 247, 0.2)',
    chartColor: '#c084fc',
  },
];

const SHORTCUT_DEFINITIONS: ShortcutDefinition[] = [
  {
    title: 'Ubah Warna Tema & Font',
    description: 'Kustomisasi CSS variables Primary & Accent.',
    href: '/admin/settings',
    icon: Palette,
    iconClass: 'bg-emerald-50 text-emerald-600',
    glowColor: 'rgba(16, 185, 129, 0.16)',
    accentColor: '#10b981',
  },
  {
    title: 'Buat Halaman Dinamis Baru',
    description: 'Gunakan modular block editor untuk URL baru.',
    href: '/admin/pages',
    icon: FilePlus2,
    iconClass: 'bg-amber-50 text-amber-600',
    glowColor: 'rgba(245, 158, 11, 0.16)',
    accentColor: '#f59e0b',
  },
  {
    title: 'Tanggapi Aspirasi Warga',
    description: 'Perbarui status laporan dan beri jawaban resmi.',
    href: '/admin/pengaduan',
    icon: MessagesSquare,
    iconClass: 'bg-sky-50 text-sky-600',
    glowColor: 'rgba(14, 165, 233, 0.16)',
    accentColor: '#0ea5e9',
  },
];

const DONUT_RADIUS = 74;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const DONUT_GAP = 5;

export default function AdminDashboard({ counts }: AdminDashboardProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  const metrics = METRIC_DEFINITIONS.map((definition) => ({
    ...definition,
    count: Math.max(0, counts[definition.key] || 0),
  }));
  const totalItems = metrics.reduce((sum, metric) => sum + metric.count, 0);
  const totalItemsLabel = totalItems.toLocaleString('id-ID');

  let accumulated = 0;
  const segments =
    totalItems > 0
      ? metrics
          .filter((metric) => metric.count > 0)
          .map((metric) => {
            const rawLength = (metric.count / totalItems) * DONUT_CIRCUMFERENCE;
            const gap = rawLength > DONUT_GAP + 2 ? DONUT_GAP : 0;
            const length = Math.max(rawLength - gap, 0);
            const rotation = -90 + (accumulated / totalItems) * 360;
            accumulated += metric.count;
            return {
              key: metric.key,
              color: metric.chartColor,
              length,
              rotation,
            };
          })
      : [];

  useGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();

      /* Animasi masuk, count-up, dan ornamen bergerak */
      mm.add(MOTION_QUERY, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);
        const restores: Array<() => void> = [];

        const hero = root.querySelector<HTMLElement>('[data-dashboard-hero]');
        if (hero) {
          const heroItems = gsap.utils.toArray<HTMLElement>('[data-hero-item]', hero);
          const panel = hero.querySelector<HTMLElement>('[data-hero-panel]');
          const segmentEls = gsap.utils.toArray<SVGCircleElement>('[data-donut-segment]', hero);
          const legendRows = gsap.utils.toArray<HTMLElement>('[data-hero-legend]', hero);
          const orbs = gsap.utils.toArray<HTMLElement>('[data-hero-orb]', hero);
          const sparkle = hero.querySelector<HTMLElement>('[data-hero-sparkle]');
          const pulseRing = hero.querySelector<HTMLElement>('[data-hero-pulse]');
          const totalEl = hero.querySelector<HTMLElement>('[data-donut-total]');

          const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.05 });

          if (heroItems.length) {
            tl.fromTo(
              heroItems,
              { y: 26, autoAlpha: 0 },
              {
                y: 0,
                autoAlpha: 1,
                duration: 0.72,
                stagger: 0.1,
                clearProps: 'transform,opacity,visibility',
              }
            );
          }

          if (panel) {
            tl.fromTo(
              panel,
              { y: 30, autoAlpha: 0, scale: 0.95 },
              {
                y: 0,
                autoAlpha: 1,
                scale: 1,
                duration: 0.82,
                clearProps: 'opacity,visibility',
              },
              '-=0.48'
            );
          }

          segmentEls.forEach((segment, index) => {
            const length = Number(segment.dataset.donutLength || 0);
            if (!length) return;
            gsap.set(segment, { strokeDashoffset: length });
            tl.to(
              segment,
              { strokeDashoffset: 0, duration: 0.95, ease: 'power2.inOut' },
              0.38 + index * 0.11
            );
          });

          if (legendRows.length) {
            tl.fromTo(
              legendRows,
              { x: 12, autoAlpha: 0 },
              {
                x: 0,
                autoAlpha: 1,
                duration: 0.42,
                stagger: 0.06,
                ease: 'power2.out',
                clearProps: 'transform,opacity,visibility',
              },
              0.44
            );
          }

          if (totalEl) {
            const originalTotal = totalEl.textContent ?? totalItemsLabel;
            const totalState = { value: 0 };
            restores.push(() => {
              totalEl.textContent = originalTotal;
            });
            tl.to(
              totalState,
              {
                value: totalItems,
                duration: 1.35,
                ease: 'power2.out',
                onUpdate: () => {
                  totalEl.textContent = Math.round(totalState.value).toLocaleString('id-ID');
                },
                onComplete: () => {
                  totalEl.textContent = originalTotal;
                },
              },
              0.32
            );
          }

          if (sparkle) {
            gsap.to(sparkle, {
              rotate: 18,
              scale: 1.16,
              duration: 2.4,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
              transformOrigin: '50% 50%',
            });
          }

          if (pulseRing) {
            gsap.fromTo(
              pulseRing,
              { scale: 1, opacity: 0.55 },
              {
                scale: 2.6,
                opacity: 0,
                duration: 1.7,
                repeat: -1,
                repeatDelay: 0.25,
                ease: 'power1.out',
              }
            );
          }

          orbs.forEach((orb, index) => {
            gsap.to(orb, {
              x: index === 0 ? -28 : 24,
              y: index === 0 ? 20 : -16,
              scale: index === 0 ? 1.12 : 0.94,
              duration: 6 + index * 1.6,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
              delay: index * 0.5,
            });
          });
        }

        /* Kartu metrik: stagger masuk + angka count-up */
        const cards = gsap.utils.toArray<HTMLElement>('[data-metric-card]', root);
        cards.forEach((card, index) => {
          const counterEl = card.querySelector<HTMLElement>('[data-metric-count]');
          if (!counterEl) return;
          const counter = createCounterFromText(counterEl, {
            trigger: card,
            start: 'top 88%',
            duration: 1.35,
            delay: 0.18 + index * 0.06,
            ease: 'power2.out',
          });
          if (counter) restores.push(counter.restore);
        });

        if (cards.length) {
          gsap.set(cards, { y: 28, autoAlpha: 0, scale: 0.97 });
          ScrollTrigger.batch(cards, {
            start: 'top 90%',
            once: true,
            interval: 0.08,
            batchMax: 4,
            onEnter: safe((batch: Element[]) => {
              const batchCards = batch as HTMLElement[];
              gsap.to(batchCards, {
                y: 0,
                autoAlpha: 1,
                scale: 1,
                duration: 0.75,
                stagger: 0.09,
                ease: 'power3.out',
                overwrite: true,
                clearProps: 'transform,opacity,visibility',
              });

              batchCards.forEach((card, index) => {
                const icon = card.querySelector<HTMLElement>('[data-card-icon]');
                const accent = card.querySelector<HTMLElement>('[data-card-accent]');

                if (icon) {
                  gsap.fromTo(
                    icon,
                    { scale: 0.65, rotate: -10 },
                    {
                      scale: 1,
                      rotate: 0,
                      duration: 0.55,
                      delay: 0.18 + index * 0.09,
                      ease: 'back.out(2)',
                      overwrite: 'auto',
                    }
                  );
                }

                if (accent) {
                  gsap.fromTo(
                    accent,
                    { scaleX: 0, transformOrigin: 'left center' },
                    {
                      scaleX: 1,
                      duration: 0.72,
                      delay: 0.1 + index * 0.09,
                      ease: 'power2.out',
                      overwrite: 'auto',
                    }
                  );
                }
              });
            }) as any,
          });
        }

        /* Tindakan cepat: heading + kartu stagger */
        const shortcutSection = root.querySelector<HTMLElement>('[data-shortcut-section]');
        const shortcutHeading = gsap.utils.toArray<HTMLElement>('[data-shortcut-heading]', root);
        if (shortcutSection && shortcutHeading.length) {
          gsap.fromTo(
            shortcutHeading,
            { y: 18, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.6,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity,visibility',
              scrollTrigger: {
                trigger: shortcutSection,
                start: 'top 88%',
                once: true,
              },
            }
          );
        }

        const shortcutCards = gsap.utils.toArray<HTMLElement>('[data-shortcut-card]', root);
        if (shortcutCards.length) {
          gsap.set(shortcutCards, { y: 24, autoAlpha: 0 });
          ScrollTrigger.batch(shortcutCards, {
            start: 'top 91%',
            once: true,
            interval: 0.08,
            batchMax: 3,
            onEnter: safe((batch: Element[]) => {
              const batchCards = batch as HTMLElement[];
              gsap.to(batchCards, {
                y: 0,
                autoAlpha: 1,
                duration: 0.68,
                stagger: 0.09,
                ease: 'power3.out',
                overwrite: true,
                clearProps: 'transform,opacity,visibility',
              });

              batchCards.forEach((card, index) => {
                const icon = card.querySelector<HTMLElement>('[data-shortcut-icon]');
                const accent = card.querySelector<HTMLElement>('[data-shortcut-accent]');

                if (icon) {
                  gsap.fromTo(
                    icon,
                    { scale: 0.6, rotate: -8 },
                    {
                      scale: 1,
                      rotate: 0,
                      duration: 0.5,
                      delay: 0.16 + index * 0.09,
                      ease: 'back.out(2)',
                      overwrite: 'auto',
                    }
                  );
                }

                if (accent) {
                  gsap.fromTo(
                    accent,
                    { scaleX: 0, transformOrigin: 'left center' },
                    {
                      scaleX: 1,
                      duration: 0.65,
                      delay: 0.12 + index * 0.09,
                      ease: 'power2.out',
                      overwrite: 'auto',
                    }
                  );
                }
              });
            }) as any,
          });
        }

        /* Refresh ScrollTrigger setelah layout & font stabil */
        let disposed = false;
        const refresh = () => {
          if (!disposed) ScrollTrigger.refresh();
        };
        const rafId = window.requestAnimationFrame(refresh);
        if (document.fonts?.ready) {
          document.fonts.ready.then(refresh).catch(() => {});
        }

        return () => {
          disposed = true;
          window.cancelAnimationFrame(rafId);
          restores.forEach((restore) => restore());
        };
      });

      /* Interaksi hover & tilt (khusus perangkat dengan pointer presisi) */
      mm.add(`${MOTION_QUERY} and (hover: hover) and (pointer: fine)`, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);
        const listeners: Array<() => void> = [];

        const addHover = (
          el: HTMLElement,
          onEnter: () => void,
          onLeave: () => void
        ) => {
          const enter = safe(onEnter);
          const leave = safe(onLeave);
          el.addEventListener('pointerenter', enter);
          el.addEventListener('pointerleave', leave);
          listeners.push(() => {
            el.removeEventListener('pointerenter', enter);
            el.removeEventListener('pointerleave', leave);
          });
        };

        /* Kartu metrik: angkat kartu, ikon membesar, panah bergeser */
        gsap.utils.toArray<HTMLElement>('[data-metric-card]', root).forEach((card) => {
          const icon = card.querySelector<HTMLElement>('[data-card-icon]');
          const arrow = card.querySelector<HTMLElement>('[data-card-arrow]');
          const glow = card.querySelector<HTMLElement>('[data-card-glow]');

          addHover(
            card,
            () => {
              gsap.to(card, {
                y: -6,
                scale: 1.015,
                duration: 0.35,
                ease: 'power3.out',
                overwrite: 'auto',
              });
              if (glow) {
                gsap.to(glow, {
                  opacity: 1,
                  scale: 1.25,
                  duration: 0.45,
                  ease: 'power2.out',
                  overwrite: 'auto',
                });
              }
              if (icon) {
                gsap.to(icon, {
                  scale: 1.1,
                  rotate: -7,
                  duration: 0.42,
                  ease: 'back.out(2.2)',
                  overwrite: 'auto',
                });
              }
              if (arrow) {
                gsap.to(arrow, {
                  x: 5,
                  duration: 0.32,
                  ease: 'power2.out',
                  overwrite: 'auto',
                });
              }
            },
            () => {
              gsap.to(card, {
                y: 0,
                scale: 1,
                duration: 0.42,
                ease: 'power3.out',
                overwrite: 'auto',
              });
              if (glow) {
                gsap.to(glow, {
                  opacity: 0,
                  scale: 1,
                  duration: 0.4,
                  ease: 'power2.out',
                  overwrite: 'auto',
                });
              }
              if (icon) {
                gsap.to(icon, {
                  scale: 1,
                  rotate: 0,
                  duration: 0.42,
                  ease: 'power3.out',
                  overwrite: 'auto',
                });
              }
              if (arrow) {
                gsap.to(arrow, {
                  x: 0,
                  duration: 0.3,
                  ease: 'power2.out',
                  overwrite: 'auto',
                });
              }
            }
          );
        });

        /* Pintasan cepat: angkat kartu, ikon & panah bereaksi */
        gsap.utils.toArray<HTMLElement>('[data-shortcut-card]', root).forEach((card) => {
          const icon = card.querySelector<HTMLElement>('[data-shortcut-icon]');
          const arrow = card.querySelector<HTMLElement>('[data-shortcut-arrow]');
          const glow = card.querySelector<HTMLElement>('[data-shortcut-glow]');

          addHover(
            card,
            () => {
              gsap.to(card, {
                y: -4,
                duration: 0.32,
                ease: 'power3.out',
                overwrite: 'auto',
              });
              if (glow) {
                gsap.to(glow, {
                  opacity: 1,
                  scale: 1.2,
                  duration: 0.4,
                  ease: 'power2.out',
                  overwrite: 'auto',
                });
              }
              if (icon) {
                gsap.to(icon, {
                  scale: 1.1,
                  rotate: -6,
                  duration: 0.4,
                  ease: 'back.out(2.2)',
                  overwrite: 'auto',
                });
              }
              if (arrow) {
                gsap.to(arrow, {
                  x: 2,
                  y: -2,
                  scale: 1.04,
                  duration: 0.32,
                  ease: 'power2.out',
                  overwrite: 'auto',
                });
              }
            },
            () => {
              gsap.to(card, {
                y: 0,
                duration: 0.36,
                ease: 'power3.out',
                overwrite: 'auto',
              });
              if (glow) {
                gsap.to(glow, {
                  opacity: 0,
                  scale: 1,
                  duration: 0.4,
                  ease: 'power2.out',
                  overwrite: 'auto',
                });
              }
              if (icon) {
                gsap.to(icon, {
                  scale: 1,
                  rotate: 0,
                  duration: 0.4,
                  ease: 'power3.out',
                  overwrite: 'auto',
                });
              }
              if (arrow) {
                gsap.to(arrow, {
                  x: 0,
                  y: 0,
                  scale: 1,
                  duration: 0.3,
                  ease: 'power2.out',
                  overwrite: 'auto',
                });
              }
            }
          );
        });

        /* Panel ringkasan konten: efek tilt halus mengikuti kursor */
        const panelWrap = root.querySelector<HTMLElement>('[data-hero-panel-wrap]');
        const panel = root.querySelector<HTMLElement>('[data-hero-panel]');
        if (panelWrap && panel) {
          const tiltY = gsap.quickTo(panel, 'rotationY', {
            duration: 0.55,
            ease: 'power3.out',
          });
          const tiltX = gsap.quickTo(panel, 'rotationX', {
            duration: 0.55,
            ease: 'power3.out',
          });

          const onMove = safe((event: PointerEvent) => {
            const rect = panelWrap.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const nx = (event.clientX - rect.left) / rect.width - 0.5;
            const ny = (event.clientY - rect.top) / rect.height - 0.5;
            tiltY(nx * 8);
            tiltX(-ny * 8);
          });

          const onLeave = safe(() => {
            tiltY(0);
            tiltX(0);
          });

          panelWrap.addEventListener('pointermove', onMove);
          panelWrap.addEventListener('pointerleave', onLeave);
          listeners.push(() => {
            panelWrap.removeEventListener('pointermove', onMove);
            panelWrap.removeEventListener('pointerleave', onLeave);
          });
        }

        return () => {
          listeners.forEach((remove) => remove());
        };
      });
    },
    [],
    rootRef
  );

  return (
    <div ref={rootRef} className="space-y-8">
      {/* Top Banner */}
      <section
        data-dashboard-hero
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-6 text-white shadow-xl sm:p-8 xl:p-10"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-soft-grid opacity-25" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent"
        />
        <div
          aria-hidden="true"
          data-hero-orb
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full blur-3xl"
          style={{
            background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)',
            opacity: 0.55,
          }}
        />
        <div
          aria-hidden="true"
          data-hero-orb
          className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full blur-3xl"
          style={{
            background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)',
            opacity: 0.22,
          }}
        />

        <div className="relative z-10 grid gap-8 xl:grid-cols-[minmax(0,1.3fr)_minmax(290px,0.7fr)] xl:items-center">
          <div className="space-y-4">
            <div
              data-hero-item
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200"
            >
              <Sparkles data-hero-sparkle className="h-3.5 w-3.5" />
              <span>Sistem Informasi Desa Khepong Jaya v1.0</span>
            </div>

            <h1
              data-hero-item
              className="text-3xl font-black leading-[1.12] tracking-tight text-white sm:text-4xl"
            >
              Selamat Datang di{' '}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-200 bg-clip-text text-transparent">
                Panel Pengelola
              </span>
            </h1>

            <p
              data-hero-item
              className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base"
            >
              Seluruh data, halaman dinamis, struktur menu navigasi, dan tampilan publik 100%
              dinamis dan tersinkronisasi instan melalui On-Demand Revalidation.
            </p>

            <div data-hero-item className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">
                <span className="relative flex h-2 w-2">
                  <span
                    data-hero-pulse
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-emerald-400"
                  />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Sinkronisasi On-Demand
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                Panel Admin Terproteksi
              </span>
            </div>
          </div>

          {/* Ringkasan konten: donat + legenda */}
          <div data-hero-panel-wrap className="[perspective:1000px]">
            <div
              data-hero-panel
              className="relative rounded-2xl border border-white/10 bg-white/[0.06] p-4 shadow-2xl shadow-slate-950/30 backdrop-blur-md will-change-transform sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300/90 sm:text-[11px]">
                    Ringkasan Konten
                  </p>
                  <h2 className="mt-1 text-sm font-bold text-white">
                    Distribusi Data Terkelola
                  </h2>
                </div>
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-emerald-300">
                  <PieChart className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-4 flex items-center justify-center gap-4 sm:gap-6 xl:justify-start xl:gap-4">
                <div className="relative h-28 w-28 flex-shrink-0">
                  <svg
                    viewBox="0 0 200 200"
                    role="img"
                    aria-label={`Distribusi konten: total ${totalItemsLabel} item terkelola`}
                    className="h-full w-full"
                  >
                    <circle
                      cx="100"
                      cy="100"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.1)"
                      strokeWidth="14"
                    />
                    {segments.map((segment) => (
                      <circle
                        key={segment.key}
                        data-donut-segment
                        data-donut-length={segment.length}
                        cx="100"
                        cy="100"
                        r={DONUT_RADIUS}
                        fill="none"
                        stroke={segment.color}
                        strokeWidth="14"
                        strokeDasharray={`${segment.length} ${DONUT_CIRCUMFERENCE}`}
                        transform={`rotate(${segment.rotation} 100 100)`}
                      />
                    ))}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span
                      data-donut-total
                      className="text-2xl font-black leading-none text-white tabular-nums"
                    >
                      {totalItemsLabel}
                    </span>
                    <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Total item
                    </span>
                  </div>
                </div>

                <ul className="min-w-0 max-w-[190px] flex-1 space-y-2">
                  {metrics.map((metric) => (
                    <li
                      key={metric.key}
                      data-hero-legend
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-slate-300">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 flex-shrink-0 rounded-full"
                          style={{ backgroundColor: metric.chartColor }}
                        />
                        <span className="truncate">{metric.legendLabel}</span>
                      </span>
                      <span className="font-bold text-white tabular-nums">
                        {metric.count.toLocaleString('id-ID')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Link
              key={metric.key}
              href={metric.href}
              data-metric-card
              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-[box-shadow,border-color] duration-300 hover:border-slate-300 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span
                data-card-accent
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-[3px] origin-left rounded-b-full"
                style={{
                  background: `linear-gradient(90deg, ${metric.chartColor}, transparent)`,
                }}
              />
              <span
                data-card-glow
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-0 blur-2xl"
                style={{
                  background: `radial-gradient(circle, ${metric.glowColor} 0%, transparent 70%)`,
                }}
              />

              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {metric.title}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{metric.hint}</p>
                </div>
                <div
                  data-card-icon
                  className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl ${metric.iconClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>

              <div className="relative mt-5 flex items-end justify-between">
                <span
                  data-metric-count
                  className="text-3xl font-black tracking-tight text-slate-800 tabular-nums"
                >
                  {metric.count.toLocaleString('id-ID')}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                  <span>Kelola</span>
                  <ArrowRight data-card-arrow className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Action Shortcuts */}
      <section
        data-shortcut-section
        className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-primary/5 blur-3xl"
        />

        <div className="relative flex flex-wrap items-end justify-between gap-3">
          <div>
            <span
              data-shortcut-heading
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-primary"
            >
              <Zap className="h-3.5 w-3.5" />
              Akses Cepat
            </span>
            <h2
              data-shortcut-heading
              className="mt-1 text-xl font-black tracking-tight text-slate-800 sm:text-2xl"
            >
              Tindakan Cepat (Quick Shortcuts)
            </h2>
          </div>
          <p
            data-shortcut-heading
            className="max-w-xs text-xs font-medium leading-relaxed text-slate-400"
          >
            Pintasan untuk pengelolaan konten dan layanan warga yang paling sering digunakan.
          </p>
        </div>

        <div className="relative mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {SHORTCUT_DEFINITIONS.map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <Link
                key={shortcut.href}
                href={shortcut.href}
                data-shortcut-card
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 shadow-sm transition-[box-shadow,border-color,background-color] duration-300 hover:border-primary/25 hover:bg-white hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <span
                  data-shortcut-glow
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-0 blur-2xl"
                  style={{
                    background: `radial-gradient(circle, ${shortcut.glowColor} 0%, transparent 70%)`,
                  }}
                />
                <span
                  data-shortcut-accent
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left"
                  style={{
                    background: `linear-gradient(90deg, ${shortcut.accentColor}, transparent)`,
                  }}
                />

                <div className="relative flex items-start justify-between gap-3">
                  <span
                    data-shortcut-icon
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${shortcut.iconClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span
                    data-shortcut-arrow
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-sm transition-colors duration-300 group-hover:border-primary/30 group-hover:bg-primary group-hover:text-primary-foreground"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>

                <div className="relative mt-5">
                  <h3 className="text-sm font-bold text-slate-800">{shortcut.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {shortcut.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
