export type KategoriLokasi = 'pemerintahan' | 'kesehatan' | 'pendidikan';

export interface TitikLokasiPenting {
  id: string;
  nama: string;
  kategori: KategoriLokasi;
  alamat: string;
  lat: number;
  lng: number;
}

export const TITIK_LOKASI_PENTING: TitikLokasiPenting[] = [
  {
    id: 'kantor-desa-khepong-jaya',
    nama: 'Kantor Desa Khepong Jaya',
    kategori: 'pemerintahan',
    alamat: 'Desa Khepong Jaya, Kec. Padang Cermin, Kab. Pesawaran',
    lat: -5.6086758,
    lng: 105.1303858,
  },
  {
    id: 'puskesmas-padang-cermin',
    nama: 'Puskesmas Padang Cermin',
    kategori: 'kesehatan',
    alamat: 'Jl. Kesehatan No. 1, Desa Padang Cermin, Kec. Padang Cermin',
    lat: -5.6010028,
    lng: 105.1384156,
  },
  {
    id: 'paud-asy-syifa',
    nama: 'PAUD Asy Syifa',
    kategori: 'pendidikan',
    alamat: 'Jl. Way Ratai, Desa Khepong Jaya, Kec. Padang Cermin',
    lat: -5.6037757,
    lng: 105.1361482,
  },
  {
    id: 'sdn-11-padang-cermin',
    nama: 'SDN 11 Padang Cermin',
    kategori: 'pendidikan',
    alamat: 'Jl. Raya Way Ratai, Desa Khepong Jaya, Kec. Padang Cermin',
    lat: -5.6044,
    lng: 105.144,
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
};

export function getGoogleMapsUrl(lokasi: TitikLokasiPenting): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${lokasi.lat},${lokasi.lng}`
  )}`;
}
