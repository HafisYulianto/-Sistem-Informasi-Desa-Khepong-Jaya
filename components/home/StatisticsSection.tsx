'use client';

import { useRef } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  HeartHandshake,
  Home,
  MapPin,
  ShoppingBag,
  Sprout,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import {
  gsap,
  ScrollTrigger,
  useGsap,
  MOTION_QUERY,
  afterSplash,
  makeContextSafe,
  createCounterFromText,
} from '@/lib/motion/gsap';

interface StatItem {
  label: string;
  value: string;
  unit: string;
  icon?: string;
}

interface AgeGroup {
  label: string;
  value: number;
}

interface LandShare {
  label: string;
  value: number;
  color?: string;
}

interface StatisticsContent {
  stats?: StatItem[];
  populationGrowth?: string;
  householdAverage?: string;
  landSummary?: string;
  dusunRange?: string;
  demographics?: {
    male?: number;
    female?: number;
    ageGroups?: AgeGroup[];
  };
  landDistribution?: LandShare[];
  ctaLabel?: string;
  ctaHref?: string;
}

interface StatisticsSectionProps {
  title?: string | null;
  subtitle?: string | null;
  content: StatisticsContent;
}

const iconMap: Record<string, LucideIcon> = {
  Users,
  Home,
  MapPin,
  ShoppingBag,
  Award,
  HeartHandshake,
};

const DEFAULT_DEMOGRAPHICS = {
  male: 51.2,
  female: 48.8,
  ageGroups: [
    { label: 'Anak', value: 18 },
    { label: 'Produktif', value: 28 },
    { label: 'Lansia', value: 7 },
  ],
};

const DEFAULT_LAND_DISTRIBUTION: LandShare[] = [
  { label: 'Pertanian', value: 68, color: '#34d399' },
  { label: 'Pemukiman', value: 22, color: '#fbbf24' },
  { label: 'Hutan/Lainnya', value: 10, color: '#5eead4' },
];

type StatType = 'population' | 'household' | 'area' | 'hamlet' | 'generic';

function formatPercent(value: number): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return `${Number.isInteger(safeValue) ? safeValue : safeValue.toFixed(1)}%`;
}

function resolveStatType(stat: StatItem, index: number): StatType {
  const label = `${stat.label || ''}`.toLowerCase();
  if (label.includes('penduduk') || stat.icon === 'Users') return 'population';
  if (label.includes('keluarga') || stat.icon === 'Home') return 'household';
  if (label.includes('luas') || label.includes('wilayah') || stat.icon === 'MapPin') return 'area';
  if (label.includes('dusun') || stat.icon === 'Award') return 'hamlet';
  return (['population', 'household', 'area', 'hamlet'][index] as StatType) || 'generic';
}

function PopulationSparkline() {
  return (
    <div className="pointer-events-none absolute right-3 top-[78px] h-14 w-20 opacity-95 sm:right-4 sm:w-20 xl:right-5 xl:w-24">
      <svg
        viewBox="0 0 120 60"
        fill="none"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="statisticsSparklineStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
            <stop offset="55%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#6ee7b7" />
          </linearGradient>
          <linearGradient id="statisticsSparklineFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          data-spark-area
          d="M2 46 C10 44 14 39 22 41 C30 43 32 32 40 35 C48 38 52 25 60 27 C68 29 72 17 81 20 C89 22 93 11 101 12 C108 13 112 6 118 3 L118 60 L2 60 Z"
          fill="url(#statisticsSparklineFill)"
        />
        <path
          data-spark-line
          d="M2 46 C10 44 14 39 22 41 C30 43 32 32 40 35 C48 38 52 25 60 27 C68 29 72 17 81 20 C89 22 93 11 101 12 C108 13 112 6 118 3"
          fill="none"
          stroke="url(#statisticsSparklineStroke)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle data-spark-dot cx="118" cy="3" r="6" fill="#6ee7b7" fillOpacity="0.18" />
        <circle
          data-spark-dot
          cx="118"
          cy="3"
          r="3"
          fill="#6ee7b7"
          stroke="#04170f"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

function TopographicLines() {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      preserveAspectRatio="xMaxYMid slice"
      className="pointer-events-none absolute right-0 top-0 h-full w-44 text-emerald-100/10"
      aria-hidden="true"
    >
      <path
        data-topo-path
        d="M130 -10 C90 20 155 36 105 62 C62 84 125 104 82 132 C50 154 100 172 82 195"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        data-topo-path
        d="M150 -10 C110 20 175 36 125 62 C82 84 145 104 102 132 C70 154 120 172 102 195"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        data-topo-path
        d="M170 -10 C130 20 195 36 145 62 C102 84 165 104 122 132 C90 154 140 172 122 195"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        data-topo-path
        d="M110 -10 C70 20 135 36 85 62 C42 84 105 104 62 132 C30 154 80 172 62 195"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export default function StatisticsSection({ title, subtitle, content }: StatisticsSectionProps) {
  const stats = content?.stats || [];
  const populationGrowth = content?.populationGrowth || '+2.4%';
  const householdAverage = content?.householdAverage || 'Rata-rata 3-4 jiwa/KK';
  const landSummary = content?.landSummary || 'Pertanian & Pemukiman';
  const dusunRange = content?.dusunRange || 'Dusun I - V';
  const ctaLabel = content?.ctaLabel || 'Lihat Statistik Lengkap';
  const ctaHref = content?.ctaHref || '#statistik';

  const demographics = {
    male: content?.demographics?.male ?? DEFAULT_DEMOGRAPHICS.male,
    female: content?.demographics?.female ?? DEFAULT_DEMOGRAPHICS.female,
    ageGroups:
      content?.demographics?.ageGroups && content.demographics.ageGroups.length > 0
        ? content.demographics.ageGroups
        : DEFAULT_DEMOGRAPHICS.ageGroups,
  };
  const landDistribution =
    content?.landDistribution && content.landDistribution.length > 0
      ? content.landDistribution
      : DEFAULT_LAND_DISTRIBUTION;
  const totalGender = demographics.male + demographics.female || 1;
  const maleShare = Math.min(100, Math.max(0, (demographics.male / totalGender) * 100));
  const maxAgeValue = Math.max(...demographics.ageGroups.map((group) => group.value), 1);
  const sectionRef = useRef<HTMLElement>(null);

  useGsap(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);
        const restores: Array<() => void> = [];

        const build = safe(() => {
          /* Counter angka statistik, demografi, dan distribusi lahan */
          gsap.utils
            .toArray<HTMLElement>('[data-counter]', section)
            .forEach((el) => {
              const trigger = el.closest<HTMLElement>('[data-chart-card]') ?? el;
              const counter = createCounterFromText(el, {
                trigger,
                start: 'top 84%',
                duration: 1.5,
              });
              if (counter) restores.push(counter.restore);
            });

          /* Bar & pill bertambah panjang saat kartu masuk layar */
          const growBars = gsap.utils.toArray<HTMLElement>('[data-grow-bar]', section);
          if (growBars.length) {
            gsap.set(growBars, { scaleX: 0, transformOrigin: 'left center' });
            ScrollTrigger.batch(growBars, {
              start: 'top 91%',
              once: true,
              interval: 0.08,
              batchMax: 8,
              onEnter: safe((batch: Element[]) => {
                gsap.to(batch as HTMLElement[], {
                  scaleX: 1,
                  duration: 1.1,
                  stagger: 0.07,
                  ease: 'power3.out',
                  overwrite: true,
                });
              }) as any,
            });
          }

          /* Sparkline penduduk: garis digambar bertahap */
          const sparkLine = section.querySelector<SVGPathElement>('[data-spark-line]');
          if (sparkLine) {
            const trigger = sparkLine.closest('[data-chart-card]') ?? sparkLine;
            const length = sparkLine.getTotalLength();
            gsap.set(sparkLine, { strokeDasharray: length, strokeDashoffset: length });
            gsap.to(sparkLine, {
              strokeDashoffset: 0,
              duration: 1.8,
              ease: 'power2.inOut',
              scrollTrigger: { trigger, start: 'top 82%', once: true },
            });

            const sparkArea = section.querySelector<SVGPathElement>('[data-spark-area]');
            if (sparkArea) {
              gsap.set(sparkArea, { autoAlpha: 0 });
              gsap.to(sparkArea, {
                autoAlpha: 1,
                duration: 0.9,
                delay: 0.7,
                ease: 'power2.out',
                scrollTrigger: { trigger, start: 'top 82%', once: true },
              });
            }

            const sparkDots = gsap.utils.toArray<SVGElement>('[data-spark-dot]', section);
            if (sparkDots.length) {
              gsap.set(sparkDots, { autoAlpha: 0 });
              gsap.to(sparkDots, {
                autoAlpha: 1,
                duration: 0.45,
                delay: 1.5,
                ease: 'power2.out',
                scrollTrigger: { trigger, start: 'top 82%', once: true },
              });
            }
          }

          /* Garis topografi kartu luas wilayah */
          const topoPaths = gsap.utils.toArray<SVGPathElement>('[data-topo-path]', section);
          if (topoPaths.length) {
            const trigger = topoPaths[0].closest('[data-chart-card]') ?? topoPaths[0];
            topoPaths.forEach((path) => {
              const length = path.getTotalLength();
              gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
              gsap.to(path, {
                strokeDashoffset: 0,
                duration: 1.6,
                ease: 'power2.inOut',
                stagger: 0.12,
                scrollTrigger: { trigger, start: 'top 82%', once: true },
              });
            });
          }

          return () => {
            restores.forEach((restore) => restore());
          };
        });

        const stopWaiting = afterSplash(build);
        return () => stopWaiting();
      });
    },
    [],
    sectionRef
  );

  return (
    <section
      ref={sectionRef}
      id="statistik"
      className="relative scroll-mt-24 overflow-hidden bg-[#03130d] py-16 text-white sm:py-20"
    >
      {/* Decorative background */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 55% at 50% 0%, rgba(16,185,129,0.2), transparent 62%), radial-gradient(35% 45% at 88% 62%, rgba(45,212,191,0.1), transparent 68%), linear-gradient(135deg, #020b07 0%, #06261b 48%, #03120c 100%)',
        }}
      />
      <div className="absolute inset-0 bg-soft-grid opacity-40" />
      <div className="pointer-events-none absolute -top-28 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />
      <div
        data-parallax="-24"
        className="pointer-events-none absolute -bottom-32 right-1/5 h-96 w-96 rounded-full bg-accent/10 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl text-center sm:mb-12">
          <div
            data-reveal="up"
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-200/90 backdrop-blur-sm"
          >
            <Award className="h-3.5 w-3.5" />
            <span>Data Desa</span>
          </div>
          <h2
            data-heading-reveal
            className="font-heading text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-[2.6rem]"
          >
            {title || 'Infografis & Statistik Desa'}
          </h2>
          {subtitle && (
            <p
              data-reveal="up"
              data-reveal-delay="0.12"
              className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300/80 sm:text-[15px]"
            >
              {subtitle}
            </p>
          )}
          <div
            data-reveal="line"
            data-reveal-delay="0.2"
            className="mx-auto mt-5 h-1 w-14 rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-400"
          />
        </div>

        {stats.length === 0 ? (
          <div
            data-reveal="up"
            className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-sm text-slate-300 backdrop-blur-sm"
          >
            Data statistik desa belum tersedia.
          </div>
        ) : (
          <div className="space-y-4">
            <div data-stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((stat, index) => {
                const IconComponent = (stat.icon && iconMap[stat.icon]) || Users;
                const statType = resolveStatType(stat, index);
                const hamletCount = Math.min(
                  8,
                  Math.max(1, Number.parseInt(stat.value, 10) || 5)
                );

                return (
                  <div
                    key={index}
                    data-chart-card
                    className="group relative flex h-full flex-col overflow-hidden rounded-[1.35rem] border border-white/10 bg-gradient-to-br from-white/[0.075] via-white/[0.04] to-white/[0.025] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-emerald-400/25 hover:bg-white/[0.07] sm:p-6"
                  >
                    {statType === 'area' && <TopographicLines />}
                    {statType === 'population' && <PopulationSparkline />}

                    <div className="relative mb-5 flex items-start justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-300/15 bg-emerald-400/10 text-emerald-300 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] transition-transform duration-300 group-hover:scale-105">
                        <IconComponent className="h-5 w-5" />
                      </div>
                      <span className="font-heading text-[11px] font-bold tracking-[0.18em] text-white/25">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="relative">
                      <div
                        data-counter
                        className="whitespace-nowrap font-heading text-[2rem] font-black leading-none tracking-tight text-white tabular-nums sm:text-[2.15rem] xl:text-[2.25rem]"
                      >
                        {stat.value}
                      </div>
                      <div className="mt-2 text-[13px] font-semibold leading-tight text-slate-100">
                        {stat.label}
                      </div>
                      <div className="mt-1 text-[11px] font-medium text-emerald-200/55">
                        {stat.unit}
                      </div>
                    </div>

                    <div className="relative mt-auto pt-4">
                      {statType === 'population' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/15 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            <TrendingUp className="h-3 w-3" />
                            <span>{populationGrowth}</span>
                          </span>
                          <span className="text-[10px] text-emerald-100/45">vs tahun lalu</span>
                        </div>
                      )}

                      {statType === 'household' && (
                        <>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-950/70 ring-1 ring-inset ring-white/5">
                            <div
                              data-grow-bar
                              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300"
                              style={{ width: '66%' }}
                            />
                          </div>
                          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-100/50">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300/60" />
                            <span>{householdAverage}</span>
                          </div>
                        </>
                      )}

                      {statType === 'area' && (
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-medium text-emerald-100/70">
                          <Sprout className="h-3 w-3 text-emerald-300" />
                          <span>{landSummary}</span>
                        </div>
                      )}

                      {statType === 'hamlet' && (
                        <>
                          <div className="flex items-center gap-1.5">
                            {Array.from({ length: hamletCount }).map((_, pillIndex) => (
                              <span
                                key={pillIndex}
                                data-grow-bar
                                className="h-1.5 w-5 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-300"
                              />
                            ))}
                          </div>
                          <div className="mt-2 text-[10px] text-emerald-100/45">{dusunRange}</div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom infographic cards */}
            <div data-stagger className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Demographics & age composition */}
              <div
                data-chart-card
                className="rounded-[1.35rem] border border-white/10 bg-gradient-to-br from-white/[0.075] via-white/[0.04] to-white/[0.025] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-md sm:p-6"
              >
                <h3 className="text-sm font-bold tracking-tight text-white sm:text-[15px]">
                  Komposisi Demografi &amp; Usia
                </h3>
                <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        data-grow-bar
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300"
                        style={{ width: `${maleShare}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex items-start justify-between gap-3">
                      <div>
                        <div
                          data-counter
                          className="font-heading text-base font-black leading-none text-white tabular-nums"
                        >
                          {formatPercent(demographics.male)}
                        </div>
                        <div className="mt-1 text-[10px] text-emerald-100/55">Laki-laki</div>
                      </div>
                      <div className="text-right">
                        <div
                          data-counter
                          className="font-heading text-base font-black leading-none text-white tabular-nums"
                        >
                          {formatPercent(demographics.female)}
                        </div>
                        <div className="mt-1 text-[10px] text-emerald-100/55">Perempuan</div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {demographics.ageGroups.map((group) => (
                      <div
                        key={group.label}
                        className="grid grid-cols-[48px_minmax(0,1fr)_32px] items-center gap-2.5"
                      >
                        <span className="text-[10px] text-emerald-100/60">{group.label}</span>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            data-grow-bar
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                            style={{
                              width: `${Math.min(100, Math.max(0, (group.value / maxAgeValue) * 100))}%`,
                            }}
                          />
                        </div>
                        <span
                          data-counter
                          className="text-right text-[11px] font-bold text-white tabular-nums"
                        >
                          {formatPercent(group.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Land distribution */}
              <div
                data-chart-card
                className="flex h-full flex-col justify-between gap-5 rounded-[1.35rem] border border-white/10 bg-gradient-to-br from-white/[0.075] via-white/[0.04] to-white/[0.025] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-md sm:flex-row sm:items-center sm:gap-6 sm:p-6 lg:flex-col lg:items-stretch lg:gap-5 xl:flex-row xl:items-center xl:gap-6"
              >
                <div className="min-w-0">
                  <h3 className="text-sm font-bold tracking-tight text-white sm:text-[15px]">
                    Distribusi Lahan &amp; Tata Wilayah
                  </h3>
                  <div className="mt-4 flex flex-wrap items-start gap-x-7 gap-y-3">
                    {landDistribution.map((item, index) => (
                      <div key={item.label}>
                        <div className="flex items-center gap-1.5 text-[10px] text-emerald-100/55">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                item.color ||
                                DEFAULT_LAND_DISTRIBUTION[index % DEFAULT_LAND_DISTRIBUTION.length]
                                  .color,
                            }}
                          />
                          <span>{item.label}</span>
                        </div>
                        <div
                          data-counter
                          className="mt-1 font-heading text-lg font-black leading-none text-white tabular-nums"
                        >
                          {formatPercent(item.value)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Link
                  href={ctaHref}
                  className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full bg-gradient-to-r from-emerald-400 via-emerald-400 to-amber-400 px-5 py-2.5 text-xs font-extrabold text-white shadow-[0_12px_30px_-12px_rgba(52,211,153,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110 sm:self-auto lg:self-start xl:self-auto"
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
