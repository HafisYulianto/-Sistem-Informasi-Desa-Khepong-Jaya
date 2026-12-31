'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  BookOpen,
  Building2,
  Compass,
  Download,
  ExternalLink,
  Fuel,
  GraduationCap,
  Map,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Stethoscope,
  TreePine,
} from 'lucide-react';
import type { PetaWilayahMapProps } from './PetaWilayahMap';
import {
  KATEGORI_LOKASI,
  LOKASI_MENUNGGU_KOORDINAT,
  TITIK_LOKASI_PENTING,
  getGoogleMapsUrl,
  type KategoriLokasi,
} from '@/lib/data/peta-lokasi';

const KATEGORI_ICON: Record<KategoriLokasi, typeof Building2> = {
  pemerintahan: Building2,
  kesehatan: Stethoscope,
  pendidikan: GraduationCap,
  ibadah: BookOpen,
  fasilitas: Fuel,
  tpu: TreePine,
};

const ACTIVE_CATEGORIES: Array<KategoriLokasi | 'semua'> = [
  'semua',
  ...Array.from(new Set(TITIK_LOKASI_PENTING.map((lokasi) => lokasi.kategori))),
];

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
              Menyiapkan peta 3D Desa Khepong Jaya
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
  const [selectedKategori, setSelectedKategori] = useState<KategoriLokasi | 'semua'>('semua');

  const filteredLocations =
    selectedKategori === 'semua'
      ? TITIK_LOKASI_PENTING
      : TITIK_LOKASI_PENTING.filter((lokasi) => lokasi.kategori === selectedKategori);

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
          <span
            data-reveal="up"
            className="inline-flex items-center rounded-md border border-slate-200/80 bg-slate-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600"
          >
            Geografi &amp; Administrasi
          </span>
          <h2
            data-heading-reveal
            className="mt-4 font-heading text-3xl font-black tracking-tight text-slate-900 sm:text-4xl"
          >
            Peta &amp; Batas Wilayah Desa Khepong Jaya
          </h2>
          <p
            data-reveal="up"
            data-reveal-delay="0.12"
            className="mt-2.5 text-sm leading-relaxed text-slate-500 sm:text-base"
          >
            Pemetaan batas wilayah desa berbasis citra satelit 3D interaktif dan informasi
            geografis Desa Khepong Jaya. Gunakan tombol 2D / 3D untuk mengubah sudut pandang, lalu
            klik titik lokasi penting pada peta untuk membuka lokasinya di Google Maps.
          </p>
        </div>

        {/* Main Map Card */}
        <div
          ref={cardRef}
          data-reveal="up"
          data-reveal-delay="0.1"
          className={`overflow-hidden border border-slate-200/70 bg-white shadow-soft ${
            isFullscreen ? 'rounded-none' : 'rounded-[2rem]'
          }`}
        >
          <PetaWilayahMap
            isFullscreen={isFullscreen}
            onGeoJsonStatusChange={handleGeoJsonStatus}
            selectedKategori={selectedKategori}
          />

          {/* Action Bar */}
          <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:px-6">
            <p className="text-xs font-medium text-slate-500">
              Sumber: Batas Administrasi BNPB / Rupabumi, Esri World Imagery &amp; AWS Terrain Tiles
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={getGoogleMapsUrl({
                  id: 'desa-khepong-jaya',
                  nama: 'Desa Khepong Jaya',
                  kategori: 'pemerintahan',
                  alamat: '',
                  lat: -5.601806,
                  lng: 105.132674,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 shadow-sm transition-all hover:border-emerald-300 hover:bg-emerald-100 hover:text-emerald-800"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Buka di Google Maps</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>

              <a
                href="https://rupabumi.com/earth/KHEPONG+JAYA"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                <Map className="h-3.5 w-3.5 text-slate-500" />
                <span>Buka di Rupabumi Earth</span>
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

        {/* Titik Lokasi Penting */}
        <div className="mt-5 rounded-[2rem] border border-slate-200/70 bg-white p-5 shadow-soft sm:p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-heading text-base font-black text-slate-900 sm:text-lg">
                Titik Lokasi Penting
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Klik titik pada peta atau kartu lokasi untuk membuka langsung di Google Maps.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600">
              <MapPin className="h-3 w-3 text-primary" />
              {filteredLocations.length} Lokasi
            </span>
          </div>

          {/* Filter kategori */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {ACTIVE_CATEGORIES.map((kat) => {
              const isActive = selectedKategori === kat;
              const label = kat === 'semua' ? 'Semua' : KATEGORI_LOKASI[kat].label;
              return (
                <button
                  key={kat}
                  type="button"
                  onClick={() => setSelectedKategori(kat)}
                  className={`rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                    isActive
                      ? 'border-primary bg-primary text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-primary/30 hover:text-primary'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div
            data-stagger
            data-stagger-y="18"
            data-stagger-step="0.06"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            {filteredLocations.map((lokasi) => {
              const meta = KATEGORI_LOKASI[lokasi.kategori];
              const Icon = KATEGORI_ICON[lokasi.kategori];
              return (
                <a
                  key={lokasi.id}
                  href={getGoogleMapsUrl(lokasi)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-white hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${meta.iconBgClass}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <h4 className="mt-3 font-heading text-sm font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-primary">
                      {lokasi.nama}
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                      {lokasi.alamat}
                    </p>
                    {lokasi.sumber && (
                      <p className="mt-1.5 text-[10px] font-semibold text-slate-400">
                        Sumber: {lokasi.sumber}
                      </p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary">
                    <Navigation className="h-3 w-3" />
                    <span>Buka di Google Maps</span>
                    <ExternalLink className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </a>
              );
            })}
          </div>

          {LOKASI_MENUNGGU_KOORDINAT.length > 0 && (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold text-slate-700">
                Lokasi Terdata (Menunggu Titik GPS Eksak)
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {LOKASI_MENUNGGU_KOORDINAT.map((lokasi) => {
                  const meta = KATEGORI_LOKASI[lokasi.kategori];
                  const Icon = KATEGORI_ICON[lokasi.kategori];
                  return (
                    <div
                      key={lokasi.id}
                      className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-white px-3.5 py-2.5"
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${meta.iconBgClass}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-800">{lokasi.nama}</p>
                        <p className="text-[11px] text-slate-500">{lokasi.alamat}</p>
                        <p className="mt-0.5 text-[10px] text-slate-400">{lokasi.catatan}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 4 Summary Info Cards */}
        <div
          data-stagger
          data-stagger-y="18"
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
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
              5°36&prime;07&Prime; LS, 105°07&prime;58&Prime; BT
            </p>
            <p className="mt-1 text-xs text-slate-500">Kode Desa: 1809052025</p>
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
