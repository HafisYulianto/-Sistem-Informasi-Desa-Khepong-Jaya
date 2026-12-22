'use client';

import { useRef } from 'react';
import Link from 'next/link';
import {
  ArrowDownLeft,
  ArrowRight,
  Building2,
  Gauge,
  ShieldCheck,
} from 'lucide-react';
import { APBDesRecord } from '@/lib/types/database';
import {
  gsap,
  useGsap,
  MOTION_QUERY,
  afterSplash,
  makeContextSafe,
  createCounterFromText,
} from '@/lib/motion/gsap';

interface APBDesBannerProps {
  records: APBDesRecord[];
}

interface AllocationDefinition {
  key: string;
  label: string;
  color: string;
  pattern: RegExp;
}

const ALLOCATION_DEFINITIONS: AllocationDefinition[] = [
  {
    key: 'pembangunan',
    label: 'Pembangunan',
    color: '#34d399',
    pattern: /pembangunan/i,
  },
  {
    key: 'penyelenggaraan',
    label: 'Penyelenggaraan',
    color: '#38bdf8',
    pattern: /penyelenggaraan/i,
  },
  {
    key: 'pemberdayaan',
    label: 'Pemberdayaan',
    color: '#fbbf24',
    pattern: /pemberdayaan/i,
  },
  {
    key: 'pembinaan',
    label: 'Pembinaan',
    color: '#c084fc',
    pattern: /pembinaan/i,
  },
  {
    key: 'darurat',
    label: 'Darurat & Mendesak',
    color: '#fb7185',
    pattern: /bencana|darurat|mendesak/i,
  },
];

const CHART_RADIUS = 54;
const CHART_CENTER = 70;

function formatCompactRupiah(value: number): string {
  if (value >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toLocaleString('id-ID', {
      maximumFractionDigits: 2,
    })} M`;
  }
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toLocaleString('id-ID', {
      maximumFractionDigits: 2,
    })} jt`;
  }
  if (value >= 1_000) {
    return `Rp ${(value / 1_000).toLocaleString('id-ID', {
      maximumFractionDigits: 1,
    })} rb`;
  }
  return `Rp ${value.toLocaleString('id-ID')}`;
}

function polarToCartesian(angle: number) {
  const radians = ((angle - 90) * Math.PI) / 180;
  return [
    CHART_CENTER + CHART_RADIUS * Math.cos(radians),
    CHART_CENTER + CHART_RADIUS * Math.sin(radians),
  ] as const;
}

interface AllocationSlice {
  key: string;
  label: string;
  color: string;
  value: number;
}

interface ChartArc extends AllocationSlice {
  d: string;
  fullCircle: boolean;
}

function buildChartArcs(slices: AllocationSlice[], total: number): ChartArc[] {
  let cursor = 0;

  return slices.map((slice) => {
    const sweep = (slice.value / total) * 360;
    const gap = slices.length > 1 ? Math.min(2.4, sweep * 0.25) : 0;
    const startAngle = cursor + gap / 2;
    const endAngle = cursor + sweep - gap / 2;
    cursor += sweep;

    if (endAngle - startAngle >= 359.99) {
      return { ...slice, d: '', fullCircle: true };
    }

    const [x1, y1] = polarToCartesian(startAngle);
    const [x2, y2] = polarToCartesian(endAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    const d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${CHART_RADIUS} ${CHART_RADIUS} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;

    return { ...slice, d, fullCircle: false };
  });
}

export default function APBDesBanner({ records }: APBDesBannerProps) {
  const bannerRef = useRef<HTMLDivElement>(null);
  const pendapatanRecords = records.filter((record) => record.category === 'pendapatan');
  const belanjaRecords = records.filter((record) => record.category === 'belanja');

  const totalPendapatanAnggaran = pendapatanRecords.reduce(
    (total, record) => total + Number(record.budgeted_amount),
    0
  );
  const totalBelanjaAnggaran = belanjaRecords.reduce(
    (total, record) => total + Number(record.budgeted_amount),
    0
  );
  const totalBelanjaRealisasi = belanjaRecords.reduce(
    (total, record) => total + Number(record.realized_amount),
    0
  );

  const allocationTotals = new Map<string, number>(
    ALLOCATION_DEFINITIONS.map((definition) => [definition.key, 0])
  );
  let otherAllocation = 0;

  for (const record of belanjaRecords) {
    const searchableText = `${record.subcategory ?? ''} ${record.activity_name ?? ''}`;
    const definition = ALLOCATION_DEFINITIONS.find((item) =>
      item.pattern.test(searchableText)
    );

    if (definition) {
      allocationTotals.set(
        definition.key,
        (allocationTotals.get(definition.key) ?? 0) + Number(record.budgeted_amount)
      );
    } else {
      otherAllocation += Number(record.budgeted_amount);
    }
  }

  const slices: AllocationSlice[] = ALLOCATION_DEFINITIONS.map((definition) => ({
    key: definition.key,
    label: definition.label,
    color: definition.color,
    value: allocationTotals.get(definition.key) ?? 0,
  })).filter((slice) => slice.value > 0);

  if (otherAllocation > 0) {
    slices.push({
      key: 'lainnya',
      label: 'Lainnya',
      color: '#94a3b8',
      value: otherAllocation,
    });
  }

  const pembangunanAnggaran =
    allocationTotals.get('pembangunan') ?? 0;
  const realisasiRatio =
    totalBelanjaAnggaran > 0
      ? Math.min(100, (totalBelanjaRealisasi / totalBelanjaAnggaran) * 100)
      : 0;
  const realisasiPercent = Math.round(realisasiRatio);
  const hasChartData = totalBelanjaAnggaran > 0 && slices.length > 0;
  const arcs = hasChartData ? buildChartArcs(slices, totalBelanjaAnggaran) : [];

  useGsap(
    () => {
      const root = bannerRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);
        const restores: Array<() => void> = [];

        const build = safe(() => {
          const chartCard = root.querySelector<HTMLElement>('[data-apbdes-chart]');
          if (!chartCard) return;

          /* Busur donat digambar bertahap saat kartu chart terlihat */
          const arcs = gsap.utils.toArray<SVGGeometryElement>('[data-donut-arc]', chartCard);
          arcs.forEach((arc) => {
            const length = arc.getTotalLength();
            if (!length) return;
            gsap.set(arc, { strokeDasharray: length, strokeDashoffset: length });
          });
          if (arcs.length) {
            gsap.to(arcs, {
              strokeDashoffset: 0,
              duration: 1.25,
              stagger: 0.14,
              ease: 'power2.inOut',
              scrollTrigger: { trigger: chartCard, start: 'top 82%', once: true },
            });
          }

          /* Angka ringkasan anggaran count-up */
          gsap.utils
            .toArray<HTMLElement>('[data-counter]', chartCard)
            .forEach((el) => {
              const counter = createCounterFromText(el, {
                trigger: chartCard,
                start: 'top 80%',
                duration: 1.5,
                delay: 0.15,
              });
              if (counter) restores.push(counter.restore);
            });

          /* Progress realisasi */
          const bar = chartCard.querySelector<HTMLElement>('[data-grow-bar]');
          if (bar) {
            gsap.set(bar, { scaleX: 0, transformOrigin: 'left center' });
            gsap.to(bar, {
              scaleX: 1,
              duration: 1.25,
              delay: 0.45,
              ease: 'power3.out',
              scrollTrigger: { trigger: chartCard, start: 'top 80%', once: true },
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
    bannerRef
  );

  return (
    <div
      ref={bannerRef}
      className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 p-8 text-white shadow-card sm:p-12"
    >
      <div className="pointer-events-none absolute inset-0 bg-soft-grid opacity-30" />
      <div
        data-parallax="30"
        className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl"
      />
      <div
        data-parallax="-22"
        className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-accent/15 blur-3xl"
      />

      <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-2">
        {/* Left: copy & CTA */}
        <div className="space-y-5">
          <div
            data-reveal="up"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-200 backdrop-blur-sm"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Keterbukaan Anggaran Desa</span>
          </div>
          <h2
            data-heading-reveal
            className="font-heading text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl"
          >
            Transparansi APBDes Tahun Anggaran 2026
          </h2>
          <p
            data-reveal="up"
            data-reveal-delay="0.12"
            className="max-w-xl text-base leading-relaxed text-emerald-100/80"
          >
            Rincian Pendapatan, Belanja Pembangunan, dan Pembiayaan APBDes Tahun Anggaran 2026
            dipublikasikan setelah dokumen resmi tersedia.
          </p>
          <div data-reveal="up" data-reveal-delay="0.2" className="pt-2">
            <Link
              href="/apbdes"
              className="group inline-flex items-center gap-2.5 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_18px_40px_-18px_rgba(251,191,36,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-amber-300"
            >
              <span>Buka Rincian &amp; Grafik APBDes</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        {/* Right: dark glassmorphism preview */}
        <div
          data-apbdes-chart
          data-reveal="scale"
          data-reveal-delay="0.1"
          className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_24px_60px_-32px_rgba(2,6,23,0.8)] backdrop-blur-md sm:p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="whitespace-nowrap text-[10px] font-extrabold uppercase tracking-[0.1em] text-emerald-100/70 sm:text-[11px] sm:tracking-[0.14em]">
              Ringkasan Alokasi 2026
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-300/20 bg-emerald-400/10 px-2 py-1 text-[10px] font-bold text-emerald-200 sm:px-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              <span>Data APBDes</span>
            </span>
          </div>

          {!hasChartData ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-white/[0.03] px-5 py-8 text-center">
              <Gauge className="h-8 w-8 text-emerald-200/60" />
              <p className="mt-3 text-sm font-bold text-white">
                Ringkasan APBDes 2026 belum tersedia
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-emerald-100/60">
                Data akan ditampilkan setelah rincian anggaran desa tersedia.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
                {/* Donut chart */}
                <div className="relative mx-auto h-44 w-44 sm:h-48 sm:w-48">
                  <svg
                    viewBox="0 0 140 140"
                    className="h-full w-full overflow-visible"
                    role="img"
                    aria-label="Grafik donat proporsi alokasi belanja APBDes Tahun Anggaran 2026"
                  >
                    <circle
                      cx={CHART_CENTER}
                      cy={CHART_CENTER}
                      r={CHART_RADIUS}
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="14"
                    />
                    {arcs.map((arc) =>
                      arc.fullCircle ? (
                        <circle
                          key={arc.key}
                          data-donut-arc
                          cx={CHART_CENTER}
                          cy={CHART_CENTER}
                          r={CHART_RADIUS}
                          fill="none"
                          stroke={arc.color}
                          strokeWidth="14"
                        />
                      ) : (
                        <path
                          key={arc.key}
                          data-donut-arc
                          d={arc.d}
                          fill="none"
                          stroke={arc.color}
                          strokeWidth="14"
                          strokeLinecap="butt"
                        />
                      )
                    )}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-emerald-200/65">
                      Total APBDes
                    </span>
                    <span
                      data-counter
                      className="mt-1 font-heading text-lg font-black leading-none text-white tabular-nums sm:text-xl"
                    >
                      {formatCompactRupiah(totalBelanjaAnggaran)}
                    </span>
                    <span className="mt-1 text-[9px] font-medium text-emerald-100/50">
                      Alokasi Belanja
                    </span>
                  </div>
                </div>

                {/* Mini summary cards */}
                <div data-stagger data-stagger-y="18" data-stagger-step="0.09" className="space-y-2.5">
                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-300/20">
                      <ArrowDownLeft className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-100/60">
                        Pendapatan Desa
                      </p>
                      <p
                        data-counter
                        className="mt-0.5 truncate font-heading text-sm font-black text-white tabular-nums sm:text-base"
                        title={`Rp ${totalPendapatanAnggaran.toLocaleString('id-ID')}`}
                      >
                        {formatCompactRupiah(totalPendapatanAnggaran)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-400/15 text-sky-300 ring-1 ring-sky-300/20">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-100/60">
                        Belanja Pembangunan
                      </p>
                      <p
                        data-counter
                        className="mt-0.5 truncate font-heading text-sm font-black text-white tabular-nums sm:text-base"
                        title={`Rp ${pembangunanAnggaran.toLocaleString('id-ID')}`}
                      >
                        {formatCompactRupiah(pembangunanAnggaran)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-300/20">
                        <Gauge className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-100/60">
                          Realisasi Anggaran
                        </p>
                        <p
                          data-counter
                          className="mt-0.5 truncate font-heading text-sm font-black text-white tabular-nums sm:text-base"
                        >
                          {realisasiPercent}%
                        </p>
                      </div>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        data-grow-bar
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-lime-300 to-amber-400"
                        style={{ width: `${realisasiRatio}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Legend */}
              <div
                data-reveal="fade"
                data-reveal-delay="0.35"
                className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-3"
              >
                {slices.map((slice) => (
                  <div key={slice.key} className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="text-[10px] font-medium text-emerald-50/75">
                      {slice.label}
                    </span>
                    <span className="text-[10px] font-bold text-white/85">
                      {(Math.round((slice.value / totalBelanjaAnggaran) * 1000) / 10).toLocaleString(
                        'id-ID'
                      )}
                      %
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
