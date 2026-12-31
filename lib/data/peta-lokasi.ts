export type KategoriLokasi =
  | 'pemerintahan'
  | 'kesehatan'
  | 'pendidikan'
  | 'ibadah'
  | 'fasilitas'
  | 'tpu';

export interface TitikLokasiPenting {
  id: string;
  nama: string;
  kategori: KategoriLokasi;
  alamat: string;
  lat: number;
  lng: number;
  sumber?: string;
}

export interface LokasiMenungguKoordinat {
  id: string;
  nama: string;
  kategori: KategoriLokasi;
  alamat: string;
  catatan: string;
}

export const TITIK_LOKASI_PENTING: TitikLokasiPenting[] = [
  {
    id: 'kantor-desa-khepong-jaya',
    nama: 'Kantor Desa Khepong Jaya',
    kategori: 'pemerintahan',
    alamat: 'Desa Khepong Jaya, Kec. Padang Cermin, Kab. Pesawaran',
    lat: -5.6086758,
    lng: 105.1303858,
    sumber: 'Data Desa Khepong Jaya',
  },
  {
    id: 'puskesmas-padang-cermin',
    nama: 'Puskesmas Padang Cermin',
    kategori: 'kesehatan',
    alamat: 'Jl. Kesehatan No. 1, Desa Padang Cermin, Kec. Padang Cermin',
    lat: -5.6010028,
    lng: 105.1384156,
    sumber: 'BNPB / BIG',
  },
  {
    id: 'paud-asy-syifa',
    nama: 'PAUD Asy Syifa',
    kategori: 'pendidikan',
    alamat: 'Jl. Way Ratai, Desa Khepong Jaya, Kec. Padang Cermin',
    lat: -5.6037757,
    lng: 105.1361482,
    sumber: 'Kemendikdasmen',
  },
  {
    id: 'sdn-11-padang-cermin',
    nama: 'SDN 11 Padang Cermin',
    kategori: 'pendidikan',
    alamat: 'Jl. Raya Way Ratai, Desa Khepong Jaya, Kec. Padang Cermin (NPSN 10800189)',
    lat: -5.6044,
    lng: 105.144,
    sumber: 'Kemendikdasmen',
  },
  {
    id: 'mi-al-ridlo-banjaran',
    nama: 'MI Al Ridlo Banjaran',
    kategori: 'pendidikan',
    alamat: 'Desa Banjaran (berbatasan langsung dengan Khepong Jaya), Kec. Padang Cermin',
    lat: -5.60668,
    lng: 105.13825,
    sumber: 'BNPB / BIG',
  },
  {
    id: 'tpa-ranterejo-ii',
    nama: 'TPA Ranterejo II',
    kategori: 'ibadah',
    alamat: 'Desa Banjaran (sekitar perbatasan Khepong Jaya), Kec. Padang Cermin',
    lat: -5.60596,
    lng: 105.13877,
    sumber: 'BNPB / BIG',
  },
  {
    id: 'pertashop-padang-cermin',
    nama: 'Pertashop Pertamina',
    kategori: 'fasilitas',
    alamat: 'Jl. Lempasing – Padang Cermin, Kec. Padang Cermin',
    lat: -5.5908909,
    lng: 105.1430073,
    sumber: 'OpenStreetMap',
  },
];

/**
 * Lokasi terverifikasi ada di Desa Khepong Jaya dari berita/dokumen daerah,
 * tetapi titik GPS eksaknya belum tersedia di database GIS publik.
 * Tambahkan lat & lng ke TITIK_LOKASI_PENTING setelah terkonfirmasi dari lapangan/Google Maps.
 */
export const LOKASI_MENUNGGU_KOORDINAT: LokasiMenungguKoordinat[] = [
  {
    id: 'tpu-kampung-tua',
    nama: 'TPU Kampung Tua Desa Khepong Jaya',
    kategori: 'tpu',
    alamat: 'Dusun Kebon Kelapa, Desa Khepong Jaya, Kec. Padang Cermin',
    catatan: 'Terdata di berita daerah; menunggu titik koordinat GPS eksak dari desa.',
  },
];

export const KATEGORI_LOKASI: Record<
  KategoriLokasi,
  { label: string; color: string; badgeClass: string; iconBgClass: string }
> = {
  pemerintahan: {
    label: 'Pemerintahan',
    color: '#059669',
    badgeClass: 'bg-emerald-50 text-emerald-700',
    iconBgClass: 'bg-emerald-100 text-emerald-700',
  },
  kesehatan: {
    label: 'Kesehatan',
    color: '#e11d48',
    badgeClass: 'bg-rose-50 text-rose-700',
    iconBgClass: 'bg-rose-100 text-rose-700',
  },
  pendidikan: {
    label: 'Pendidikan',
    color: '#2563eb',
    badgeClass: 'bg-blue-50 text-blue-700',
    iconBgClass: 'bg-blue-100 text-blue-700',
  },
  ibadah: {
    label: 'Keagamaan',
    color: '#0d9488',
    badgeClass: 'bg-teal-50 text-teal-700',
    iconBgClass: 'bg-teal-100 text-teal-700',
  },
  fasilitas: {
    label: 'Fasilitas Umum',
    color: '#d97706',
    badgeClass: 'bg-amber-50 text-amber-700',
    iconBgClass: 'bg-amber-100 text-amber-700',
  },
  tpu: {
    label: 'TPU / Pemakaman',
    color: '#475569',
    badgeClass: 'bg-slate-100 text-slate-700',
    iconBgClass: 'bg-slate-200 text-slate-700',
  },
};

export function getGoogleMapsUrl(lokasi: TitikLokasiPenting): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${lokasi.lat},${lokasi.lng}`
  )}`;
}
