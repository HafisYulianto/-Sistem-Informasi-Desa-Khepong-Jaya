export type OfficialGroup =
  | 'kades'
  | 'bpd'
  | 'sekdes'
  | 'kaur'
  | 'kasi'
  | 'kadus'
  | 'lainnya';

export interface OfficialGroupMeta {
  key: OfficialGroup;
  label: string;
  sectionTitle: string;
  description: string;
  defaultPosition: string;
  suggestions: string[];
  tone: 'emerald' | 'amber';
}

export const OFFICIAL_GROUP_ORDER: OfficialGroup[] = [
  'kades',
  'bpd',
  'sekdes',
  'kaur',
  'kasi',
  'kadus',
  'lainnya',
];

export const OFFICIAL_GROUPS: Record<OfficialGroup, OfficialGroupMeta> = {
  kades: {
    key: 'kades',
    label: 'Kepala Desa',
    sectionTitle: 'Kepala Desa',
    description: 'Pimpinan tertinggi pemerintah desa, tampil di puncak bagan.',
    defaultPosition: 'Kepala Desa',
    suggestions: ['Kepala Desa'],
    tone: 'emerald',
  },
  bpd: {
    key: 'bpd',
    label: 'BPD',
    sectionTitle: 'BPD (Badan Permusyawaratan Desa)',
    description: 'Lembaga permusyawaratan desa, tampil di sisi kanan bagan.',
    defaultPosition: 'Ketua BPD',
    suggestions: ['Ketua BPD', 'Wakil Ketua BPD', 'Sekretaris BPD', 'Anggota BPD'],
    tone: 'emerald',
  },
  sekdes: {
    key: 'sekdes',
    label: 'Sekretaris Desa',
    sectionTitle: 'Sekretariat Desa',
    description: 'Koordinator sekretariat desa, tampil di bawah Kepala Desa.',
    defaultPosition: 'Sekretaris Desa',
    suggestions: ['Sekretaris Desa'],
    tone: 'emerald',
  },
  kaur: {
    key: 'kaur',
    label: 'KAUR (Kepala Urusan)',
    sectionTitle: 'Unsur Staf / Kepala Urusan (KAUR)',
    description: 'Unsur staf pemerintah desa, tampil pada baris KAUR di bagan.',
    defaultPosition: 'Kaur Tata Usaha & Umum',
    suggestions: [
      'Kaur Tata Usaha & Umum',
      'Kaur Keuangan',
      'Kaur Perencanaan',
      'Kaur Umum & Kepegawaian',
    ],
    tone: 'emerald',
  },
  kasi: {
    key: 'kasi',
    label: 'KASI (Kepala Seksi)',
    sectionTitle: 'Unsur Pelaksana Teknis / Kepala Seksi (KASI)',
    description: 'Unsur pelaksana teknis, tampil pada baris KASI di bagan.',
    defaultPosition: 'Kasi Pemerintahan',
    suggestions: [
      'Kasi Pemerintahan',
      'Kasi Kesejahteraan',
      'Kasi Pelayanan',
      'Kasi Pembangunan',
    ],
    tone: 'amber',
  },
  kadus: {
    key: 'kadus',
    label: 'KADUS (Kepala Dusun)',
    sectionTitle: 'Unsur Kewilayahan / Kepala Dusun (KADUS)',
    description:
      'Unsur kewilayahan, tampil pada baris KADUS. Nama dusun mengikuti jabatan (mis. Kepala Dusun I = Dusun Krajan).',
    defaultPosition: 'Kepala Dusun I',
    suggestions: [
      'Kepala Dusun I',
      'Kepala Dusun II',
      'Kepala Dusun III',
      'Kepala Dusun IV',
    ],
    tone: 'emerald',
  },
  lainnya: {
    key: 'lainnya',
    label: 'Perangkat Lainnya',
    sectionTitle: 'Perangkat Lainnya',
    description:
      'Perangkat desa di luar kelompok bagan utama; tetap tampil di daftar grid dan halaman admin.',
    defaultPosition: 'Perangkat Desa',
    suggestions: ['Perangkat Desa', 'Staf Desa', 'Operator Desa', 'Bendahara Desa'],
    tone: 'emerald',
  },
};

const DUSUN_BY_POSITION: Record<string, string> = {
  'kepala dusun i': 'Dusun Krajan',
  'kepala dusun 1': 'Dusun Krajan',
  'kadus i': 'Dusun Krajan',
  'kadus 1': 'Dusun Krajan',
  'kepala dusun ii': 'Dusun Rejo',
  'kepala dusun 2': 'Dusun Rejo',
  'kadus ii': 'Dusun Rejo',
  'kadus 2': 'Dusun Rejo',
  'kepala dusun iii': 'Dusun Jaya',
  'kepala dusun 3': 'Dusun Jaya',
  'kadus iii': 'Dusun Jaya',
  'kadus 3': 'Dusun Jaya',
};

export function normalizeOfficialText(value: string): string {
  return (value || '')
    .toLowerCase()
    .replace(/[.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function classifyOfficialGroup(position: string): OfficialGroup {
  const value = normalizeOfficialText(position);
  if ((value.includes('kepala desa') && !value.includes('dusun')) || value === 'kades') {
    return 'kades';
  }
  if (value.includes('bpd') || value.includes('permusyawaratan')) {
    return 'bpd';
  }
  if (value.includes('sekretaris desa') || value.includes('sekdes')) {
    return 'sekdes';
  }
  if (
    value.includes('kepala dusun') ||
    value.includes('kadus') ||
    value.includes('kewilayahan')
  ) {
    return 'kadus';
  }
  if (value.includes('kaur') || value.includes('kepala urusan')) {
    return 'kaur';
  }
  if (value.includes('kasi') || value.includes('kepala seksi')) {
    return 'kasi';
  }
  return 'lainnya';
}

function toTitleCase(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function formatDusunName(raw: string): string | null {
  const cleaned = raw.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  if (/^(i|ii|iii|iv|v|vi|vii|viii|ix|x|\d+)$/i.test(cleaned)) {
    return `Dusun ${cleaned.toUpperCase()}`;
  }
  return `Dusun ${toTitleCase(cleaned)}`;
}

/**
 * Menentukan label dusun untuk KADUS.
 * - Kepala Dusun I/II/III mengikuti tiga dusun resmi di data desa.
 * - Nama dusun lain bisa ditulis langsung pada jabatan,
 *   mis. "Kepala Dusun Sukamaju" atau "Kadus Sukamaju".
 */
export function resolveOfficialDusun(position?: string | null): string | null {
  if (!position) return null;
  const normalized = normalizeOfficialText(position);
  const mapped = DUSUN_BY_POSITION[normalized];
  if (mapped) return mapped;

  const explicitDusun = position.match(/\bdusun\s+([a-z0-9][a-z0-9\s'-]*)/i);
  if (explicitDusun) {
    const formatted = formatDusunName(explicitDusun[1]);
    if (formatted) return formatted;
  }

  const kadusMatch = position.match(/\bkadus\s+([a-z0-9][a-z0-9\s'-]*)/i);
  if (kadusMatch) {
    return formatDusunName(kadusMatch[1]);
  }

  return null;
}
