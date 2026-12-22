'use client';

import { useRef, useState } from 'react';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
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

interface APBDesViewProps {
  records: APBDesRecord[];
}

export default function APBDesView({ records }: APBDesViewProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'pendapatan' | 'belanja' | 'pembiayaan'>('all');
  const viewRef = useRef<HTMLDivElement>(null);
  const previousTabRef = useRef<string | null>(null);

  /* Ringkasan: angka count-up & progress bar tumbuh saat masuk layar */
  useGsap(
    () => {
      const root = viewRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);
        const restores: Array<() => void> = [];

        const build = safe(() => {
          gsap.utils
            .toArray<HTMLElement>('[data-apbdes-card]', root)
            .forEach((card) => {
              gsap.utils.toArray<HTMLElement>('[data-counter]', card).forEach((el) => {
                const counter = createCounterFromText(el, {
                  trigger: card,
                  start: 'top 86%',
                  duration: 1.5,
                });
                if (counter) restores.push(counter.restore);
              });

              const bar = card.querySelector<HTMLElement>('[data-apbdes-bar]');
              if (!bar) return;
              gsap.set(bar, { scaleX: 0, transformOrigin: 'left center' });
              gsap.to(bar, {
                scaleX: 1,
                duration: 1.15,
                delay: 0.2,
                ease: 'power3.out',
                scrollTrigger: { trigger: card, start: 'top 86%', once: true },
              });
            });

          return () => {
            restores.forEach((restore) => restore());
          };
        });

        const stopWaiting = afterSplash(build);
        return () => stopWaiting();
      });
    },
    [],
    viewRef
  );

  /* Baris tabel muncul bertahap; diulang halus saat tab diganti */
  useGsap(
    () => {
      const root = viewRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);
        const isTabChange =
          previousTabRef.current !== null && previousTabRef.current !== activeTab;
        previousTabRef.current = activeTab;

        const build = safe(() => {
          const tbody = root.querySelector<HTMLElement>('tbody');
          if (!tbody) return;
          const rows = Array.from(tbody.children) as HTMLElement[];
          if (!rows.length) return;

          const fromVars = { autoAlpha: 0, y: isTabChange ? 12 : 18 };
          const toVars = {
            autoAlpha: 1,
            y: 0,
            duration: isTabChange ? 0.42 : 0.55,
            stagger: isTabChange ? 0.035 : 0.05,
            ease: 'power2.out',
            clearProps: 'transform,opacity,visibility',
          };

          if (isTabChange) {
            gsap.fromTo(rows, fromVars, toVars);
            return;
          }

          const rect = tbody.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.9) {
            gsap.fromTo(rows, fromVars, toVars);
          } else {
            gsap.fromTo(rows, fromVars, {
              ...toVars,
              scrollTrigger: { trigger: tbody, start: 'top 90%', once: true },
            });
          }
        });

        const stopWaiting = afterSplash(build);
        return () => stopWaiting();
      });
    },
    [activeTab],
    viewRef
  );

  if (records.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white p-10 text-center shadow-soft sm:p-14">
        <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
        <div className="relative mx-auto max-w-md space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-light text-primary">
            <FileSpreadsheet className="h-8 w-8" />
          </div>
          <h2 className="font-heading text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
            Rincian APBDes Belum Tersedia
          </h2>
          <p className="text-sm leading-relaxed text-slate-500">
            Rincian APBDes Tahun Anggaran 2026 belum tersedia. Dokumen akan dipublikasikan setelah
            data resmi terverifikasi.
          </p>
        </div>
      </div>
    );
  }

  // Calculate totals
  const totalPendapatanAnggaran = records
    .filter((r) => r.category === 'pendapatan')
    .reduce((acc, curr) => acc + Number(curr.budgeted_amount), 0);
  const totalPendapatanRealisasi = records
    .filter((r) => r.category === 'pendapatan')
    .reduce((acc, curr) => acc + Number(curr.realized_amount), 0);

  const totalBelanjaAnggaran = records
    .filter((r) => r.category === 'belanja')
    .reduce((acc, curr) => acc + Number(curr.budgeted_amount), 0);
  const totalBelanjaRealisasi = records
    .filter((r) => r.category === 'belanja')
    .reduce((acc, curr) => acc + Number(curr.realized_amount), 0);

  const totalPembiayaanAnggaran = records
    .filter((r) => r.category === 'pembiayaan')
    .reduce((acc, curr) => acc + Number(curr.budgeted_amount), 0);
  const totalPembiayaanRealisasi = records
    .filter((r) => r.category === 'pembiayaan')
    .reduce((acc, curr) => acc + Number(curr.realized_amount), 0);

  const calcPercentage = (realized: number, budgeted: number) => {
    if (!budgeted || budgeted === 0) return 0;
    return Math.min(100, Math.round((realized / budgeted) * 100));
  };

  const filteredRecords =
    activeTab === 'all' ? records : records.filter((r) => r.category === activeTab);

  const summaryCards = [
    {
      label: 'Pendapatan Desa',
      value: totalPendapatanRealisasi,
      target: totalPendapatanAnggaran,
      targetLabel: 'Dari target',
      percentLabel: 'Realisasi',
      percent: calcPercentage(totalPendapatanRealisasi, totalPendapatanAnggaran),
      badgeClass: 'bg-emerald-50 text-emerald-700',
      iconWrapClass: 'bg-emerald-500/10 text-emerald-600',
      barClass: 'bg-emerald-500',
      icon: ArrowDownLeft,
    },
    {
      label: 'Belanja & Pembangunan',
      value: totalBelanjaRealisasi,
      target: totalBelanjaAnggaran,
      targetLabel: 'Dari alokasi',
      percentLabel: 'Terserap',
      percent: calcPercentage(totalBelanjaRealisasi, totalBelanjaAnggaran),
      badgeClass: 'bg-rose-50 text-rose-700',
      iconWrapClass: 'bg-rose-500/10 text-rose-600',
      barClass: 'bg-rose-500',
      icon: ArrowUpRight,
    },
    {
      label: 'Pembiayaan Desa (SiLPA)',
      value: totalPembiayaanRealisasi,
      target: totalPembiayaanAnggaran,
      targetLabel: 'Dari target',
      percentLabel: 'Realisasi',
      percent: calcPercentage(totalPembiayaanRealisasi, totalPembiayaanAnggaran),
      badgeClass: 'bg-amber-50 text-amber-700',
      iconWrapClass: 'bg-amber-500/10 text-amber-600',
      barClass: 'bg-amber-500',
      icon: Wallet,
    },
  ];

  return (
    <div ref={viewRef} className="space-y-12">
      {/* 3 Summary Cards */}
      <div data-stagger data-stagger-y="24" className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              data-apbdes-card
              className="group relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card sm:p-8"
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider ${card.badgeClass}`}
                >
                  {card.label}
                </span>
                <div
                  className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${card.iconWrapClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div
                data-counter
                className="font-heading text-2xl font-black tracking-tight text-slate-900 tabular-nums sm:text-3xl"
              >
                Rp {card.value.toLocaleString('id-ID')}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {card.targetLabel}: Rp {card.target.toLocaleString('id-ID')}
              </p>

              <div className="mt-6 space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>{card.percentLabel}</span>
                  <span data-counter className="tabular-nums">
                    {card.percent}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    data-apbdes-bar
                    className={`h-full rounded-full ${card.barClass}`}
                    style={{ width: `${card.percent}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Tabs */}
      <div data-reveal="up" className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        {[
          { key: 'all', label: 'Seluruh Transaksi' },
          { key: 'pendapatan', label: 'Pendapatan Desa' },
          { key: 'belanja', label: 'Belanja & Kegiatan' },
          { key: 'pembiayaan', label: 'Pembiayaan' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`rounded-xl px-5 py-2.5 text-xs font-bold transition-all sm:text-sm ${
              activeTab === tab.key
                ? 'bg-primary text-white shadow-md'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Breakdown Table */}
      <div
        data-reveal="up"
        data-reveal-delay="0.08"
        className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-soft"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase text-slate-600">
              <tr>
                <th className="px-6 py-4">Kategori &amp; Sub-Kategori</th>
                <th className="px-6 py-4">Rincian Kegiatan</th>
                <th className="px-6 py-4 text-right">Anggaran (Pagu)</th>
                <th className="px-6 py-4 text-right">Realisasi</th>
                <th className="px-6 py-4 text-center">Persentase</th>
                <th className="px-6 py-4">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((item) => {
                const percent = calcPercentage(
                  Number(item.realized_amount),
                  Number(item.budgeted_amount)
                );
                const categoryBadge =
                  item.category === 'pendapatan'
                    ? 'bg-emerald-50 text-emerald-700'
                    : item.category === 'belanja'
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-amber-50 text-amber-700';

                return (
                  <tr key={item.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-6 py-4">
                      <span
                        className={`mb-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${categoryBadge}`}
                      >
                        {item.category}
                      </span>
                      <div className="text-xs font-semibold text-slate-700">
                        {item.subcategory}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-800">{item.activity_name}</td>
                    <td className="px-6 py-4 text-right font-medium text-slate-600">
                      Rp {Number(item.budgeted_amount).toLocaleString('id-ID')}
                    </td>
                    <td className="px-6 py-4 text-right font-extrabold text-slate-900">
                      Rp {Number(item.realized_amount).toLocaleString('id-ID')}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="inline-flex items-center space-x-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-extrabold text-slate-800">
                        {percent >= 100 ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                        )}
                        <span>{percent}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">{item.notes || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
