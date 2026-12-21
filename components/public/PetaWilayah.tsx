'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Compass,
  Download,
  ExternalLink,
  Map,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
} from 'lucide-react';
import type { PetaWilayahMapProps } from './PetaWilayahMap';

const PetaWilayahMap = dynamic<PetaWilayahMapProps>(
  () => import('./PetaWilayahMap'),
  {
    ssr: false,
    loading: () => (
      <div className="relative flex h-[440px] w-full flex-col items-center justify-center overflow-hidden bg-slate-100 sm:h-[500px] lg:h-[540px]">
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-slate-200/80 via-slate-100 to-emerald-50/70" />
        <div className="relative z-10 flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-primary shadow-sm ring-1 ring-slate-200">
            <MapPin className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-700">Memuat Peta Wilayah...</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Menyiapkan citra satelit Desa Khepong Jaya
            </p>
          </div>
        </div>
      </div>
    ),
  }
);

export default function PetaWilayah() {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasGeoJson, setHasGeoJson] = useState(false);

  const handleGeoJsonStatus = useCallback((available: boolean) => {
    setHasGeoJson(available);
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === cardRef.current);
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    const element = cardRef.current;
    if (!element) return;

    try {
      if (document.fullscreenElement === element) {
        await document.exitFullscreen();
      } else {
        await element.requestFullscreen();
      }
    } catch {
      // Fallback jika browser membatasi Fullscreen API
      setIsFullscreen((prev) => !prev);
    }
  };

  return (
    <section
      id="peta-wilayah"
      className="relative overflow-hidden border-t border-slate-100 bg-white py-16 sm:py-20"
    >
      <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-45" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mb-8 max-w-3xl">
          <span className="inline-flex items-center rounded-md border border-slate-200/80 bg-slate-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600">
            Geografi &amp; Administrasi
          </span>
          <h2 className="mt-4 font-heading text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Peta &amp; Batas Wilayah Desa Khepong Jaya
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-500 sm:text-base">
            Pemetaan batas wilayah desa berbasis citra satelit interaktif dan informasi
            geografis Desa Khepong Jaya.
          </p>
        </div>

        {/* Main Map Card */}
        <div
          ref={cardRef}
          className={`overflow-hidden border border-slate-200/70 bg-white shadow-soft ${
            isFullscreen ? 'rounded-none' : 'rounded-[2rem]'
          }`}
        >
          <PetaWilayahMap
            isFullscreen={isFullscreen}
            onGeoJsonStatusChange={handleGeoJsonStatus}
          />

          {/* Action Bar */}
          <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:px-6">
            <p className="text-xs font-medium text-slate-500">
              Sumber: Esri World Imagery &amp;{' '}
              {hasGeoJson ? 'Data Batas Wilayah GeoJSON' : 'Koordinat Referensi Wilayah'}
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="https://www.google.com/maps/search/?api=1&query=-5.6067,105.1128"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                <Map className="h-3.5 w-3.5 text-slate-500" />
                <span>Buka di Google Maps</span>
                <ExternalLink className="h-3 w-3 text-slate-400" />
              </a>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5 text-slate-500" />
                    <span>Keluar Layar Penuh</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5 text-slate-500" />
                    <span>Buka Layar Penuh</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* 4 Summary Info Cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-soft">
            <div className="flex items-center gap-2.5 text-xs font-bold text-slate-700">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-primary">
                <MapPin className="h-4 w-4" />
              </span>
              <span>Luas Wilayah</span>
            </div>
            <p className="mt-3 font-heading text-xl font-black text-slate-900">
              843 Hektar
            </p>
            <p className="mt-1 text-xs text-slate-500">Terdiri atas 5 dusun</p>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-soft">
            <div className="flex items-center gap-2.5 text-xs font-bold text-slate-700">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-primary">
                <Compass className="h-4 w-4" />
              </span>
              <span>Koordinat Wilayah</span>
            </div>
            <p className="mt-3 font-heading text-lg font-black text-slate-900">
              5°36&prime;24&Prime; LS, 105°06&prime;46&Prime; BT
            </p>
            <p className="mt-1 text-xs text-slate-500">Titik referensi wilayah desa</p>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-soft">
            <div className="flex items-center gap-2.5 text-xs font-bold text-slate-700">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-primary">
                <Navigation className="h-4 w-4" />
              </span>
              <span>Batas Administratif</span>
            </div>
            <p className="mt-3 text-sm font-extrabold text-slate-900">
              Kec. Padang Cermin
            </p>
            <p className="mt-1 text-xs text-slate-500">Kab. Pesawaran, Prov. Lampung</p>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/70 bg-white p-5 shadow-soft">
            <div className="flex items-center gap-2.5 text-xs font-bold text-slate-700">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-primary">
                <Download className="h-4 w-4" />
              </span>
              <span>Data Geospasial</span>
            </div>
            {hasGeoJson ? (
              <a
                href="/data/khepong-jaya.geojson"
                download="khepong-jaya.geojson"
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:border-primary/30 hover:bg-primary-light/60 hover:text-primary"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh GeoJSON</span>
              </a>
            ) : (
              <div className="mt-3 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-400">
                <Download className="h-3.5 w-3.5" />
                <span>GeoJSON Belum Tersedia</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
