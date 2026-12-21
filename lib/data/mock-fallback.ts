import {
  SiteIdentity,
  SiteTheme,
  SiteNavigation,
  SiteFooter,
  HomepageSection,
  VillageOfficial,
  Post,
  APBDesRecord,
  UMKMProduct,
  GalleryAlbum,
  PublicComplaint,
  PageRecord,
} from '@/lib/types/database';

export const fallbackIdentity: SiteIdentity = {
  village_name: 'Desa Khepong Jaya',
  subdistrict: 'Padang Cermin',
  district: 'Pesawaran',
  province: 'Lampung',
  tagline: 'Menuju Desa Khepong Jaya Sejahtera, Maju, dan Bermartabat',
  logo_url: '/logo.png',
  favicon_url: '/logo.png',
  meta_title: 'Portal Resmi Desa Khepong Jaya - Transparan & Melayani',
  meta_description: 'Website resmi Desa Khepong Jaya menyajikan informasi pemerintahan, transparansi APBDes, produk UMKM, layanan aspirasi warga, dan berita desa.',
};

export const fallbackTheme: SiteTheme = {
  primary_color: '#15803d',
  primary_hover: '#166534',
  primary_light: '#dcfce7',
  primary_foreground: '#ffffff',
  accent_color: '#f59e0b',
  accent_hover: '#d97706',
  accent_light: '#fef3c7',
  accent_foreground: '#ffffff',
  font_family: 'Inter',
};

export const fallbackNavigation: SiteNavigation = {
  menus: [
    { id: 'm1', title: 'Beranda', href: '/', order: 1 },
    {
      id: 'm2',
      title: 'Profil Desa',
      href: '#',
      order: 2,
      children: [
        { id: 'm2_1', title: 'Visi & Misi', href: '/visi-misi', order: 1 },
        { id: 'm2_2', title: 'Sejarah Desa', href: '/sejarah', order: 2 },
        { id: 'm2_3', title: 'Pemerintah Desa', href: '/pemerintahan', order: 3 },
      ],
    },
    { id: 'm3', title: 'Berita & Pengumuman', href: '/berita', order: 3 },
    { id: 'm4', title: 'Transparansi APBDes', href: '/apbdes', order: 4 },
    { id: 'm5', title: 'Potensi & UMKM', href: '/umkm', order: 5 },
    { id: 'm6', title: 'Galeri', href: '/galeri', order: 6 },
    { id: 'm7', title: 'Pengaduan Warga', href: '/pengaduan', order: 7 },
  ],
};

export const fallbackFooter: SiteFooter = {
  about_text: 'Website resmi Pemerintahan Desa Khepong Jaya yang dikembangkan sebagai sarana transparansi publik, publikasi potensi desa, dan pelayanan prima kepada seluruh warga masyarakat.',
  office_address: 'Khepong Jaya, Kec. Padang Cermin, Kab. Pesawaran, Lampung 35451',
  whatsapp: '',
  email: '',
  maps_embed: 'https://maps.google.com/maps?q=Khepong+Jaya%2C+Kec.+Padang+Cermin%2C+Kab.+Pesawaran%2C+Lampung+35451&t=&z=14&ie=UTF8&iwloc=&output=embed',
  social_media: {},
};

export const fallbackSections: HomepageSection[] = [
  {
    id: 's1',
    section_type: 'hero_slider',
    title: 'Selamat Datang di Portal Desa Khepong Jaya',
    subtitle: 'Mewujudkan Desa yang Maju, Transparan, Berdaya Saing, dan Berkelanjutan',
    content: {
      slides: [
        {
          title: 'Khepong Jaya Menuju Desa Digital',
          subtitle: 'Akses informasi pemerintahan, anggaran desa, dan layanan publik secara mudah dari mana saja.',
          bg_image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1600&auto=format&fit=crop&q=80',
          cta_text: 'Layanan Pengaduan',
          cta_link: '/pengaduan',
        },
        {
          title: 'Transparansi Dana Desa & APBDes',
          subtitle: 'Keterbukaan informasi realisasi anggaran desa untuk kemakmuran seluruh warga.',
          bg_image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1600&auto=format&fit=crop&q=80',
          cta_text: 'Lihat Anggaran',
          cta_link: '/apbdes',
        },
      ],
    },
    order_index: 1,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's2',
    section_type: 'greeting_kades',
    title: 'Sambutan Kepala Desa',
    subtitle: 'Pemerintah Desa Khepong Jaya',
    content: {
      kades_name: 'Dedek Aris Syahputra',
      kades_position: 'Kepala Desa Khepong Jaya',
      kades_photo: '',
      greeting_text: 'Assalamu’alaikum Warahmatullahi Wabarakatuh. Selamat datang di portal web resmi Desa Khepong Jaya. Website ini kami bangun sebagai wujud keterbukaan informasi publik dan sarana memajukan potensi desa kita tercinta secara gotong royong.',
    },
    order_index: 2,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's3',
    section_type: 'statistics',
    title: 'Infografis & Statistik Desa',
    subtitle: 'Data Semester II 2024 (BPS Kecamatan Padang Cermin Dalam Angka 2025)',
    content: {
      stats: [
        { label: 'Jumlah Penduduk', value: '1.225', unit: 'Jiwa', icon: 'Users' },
        { label: 'Kepala Keluarga', value: '411', unit: 'KK', icon: 'Home' },
        { label: 'Luas Wilayah', value: '843', unit: 'Hektar', icon: 'MapPin' },
        { label: 'Jumlah Dusun', value: '5', unit: 'Dusun', icon: 'Award' },
      ],
    },
    order_index: 3,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const fallbackOfficials: VillageOfficial[] = [
  {
    id: 'o1',
    name: 'Dedek Aris Syahputra',
    nip: null,
    position: 'Kepala Desa',
    period: 'PAW 2026',
    photo_url: null,
    order_index: 1,
    is_active: true,
    created_at: new Date().toISOString(),
  },
];

export const fallbackPosts: Post[] = [
  {
    id: 'p2',
    title: '25 Mahasiswa UTI Bantu Desa Khepong Jaya Olah Sampah Jadi Produk Bernilai',
    slug: 'mahasiswa-uti-olah-sampah-khepong-jaya',
    category_id: 'c2',
    category_name: 'Kegiatan Warga',
    thumbnail_url: null,
    external_url: 'https://biz.kompas.com/read/2026/11/20/113607328/25-mahasiswa-uti-bantu-desa-khepong-jaya-olah-sampah-jadi-produk-bernilai',
    content: '<p>Sebanyak 25 mahasiswa Universitas Teknokrat Indonesia melaksanakan Program Aksara Mahasiswa Berdampak 2026 di Desa Khepong Jaya. Mereka menerapkan teknologi Digital Smart Composter untuk mengolah sampah organik menjadi kompos serta mesin pencacah plastik dan pembuatan paving block.</p><p>Program ini menargetkan produksi 150 kg kompos dan 80 kg paving block per bulan melalui BUMDes desa bersama Karang Taruna. Kegiatan tersebut mendapat pendampingan langsung dari Kepala Desa Khepong Jaya.</p>',
    gallery_urls: [],
    status: 'published',
    published_at: '2026-11-20T09:00:00Z',
    views_count: 0,
    created_at: '2026-11-20T09:00:00Z',
  },
  {
    id: 'p1',
    title: 'Dedek Aris Syahputra Dilantik sebagai Kepala Desa Khepong Jaya',
    slug: 'pelantikan-kepala-desa-khepong-jaya-2026',
    category_id: 'c1',
    category_name: 'Pemerintahan',
    thumbnail_url: null,
    external_url: null,
    content: '<p>Dedek Aris Syahputra dilantik sebagai Kepala Desa Khepong Jaya oleh Bupati Pesawaran Nanda Indira Bastian pada Jumat, 13 Februari 2026 di Lamban Agung, bersama sembilan kepala desa hasil pengganti antar waktu (PAW) lainnya.</p><p>Sebelumnya, Dedek Aris Syahputra memenangi Pemilihan Kepala Desa PAW pada 4 Februari 2026 dengan 89 suara. Ia menggantikan Pj. Kepala Desa Sopri Edwin, S.E.</p>',
    gallery_urls: [],
    status: 'published',
    published_at: '2026-02-14T09:00:00Z',
    views_count: 0,
    created_at: '2026-02-14T09:00:00Z',
  },
  {
    id: 'p3',
    title: 'BLT-DD Tahap 1 Tahun 2025 Disalurkan kepada 10 KPM',
    slug: 'blt-dd-tahap-1-2025-10-kpm',
    category_id: 'c3',
    category_name: 'Pengumuman',
    thumbnail_url: null,
    external_url: null,
    content: '<p>Pemerintah Desa Khepong Jaya merealisasikan penyaluran Bantuan Langsung Tunai Dana Desa (BLT-DD) Tahap 1 Tahun 2025 kepada 10 Keluarga Penerima Manfaat (KPM) pada 28 Februari 2025.</p><p>Setiap KPM menerima bantuan sebesar Rp300.000 per bulan selama tiga bulan, dengan total Rp900.000 per KPM. Penyaluran tersebut direalisasikan oleh Pj. Kepala Desa Khepong Jaya, Nana Herlena, S.H., M.M.</p>',
    gallery_urls: [],
    status: 'published',
    published_at: '2025-02-28T09:00:00Z',
    views_count: 0,
    created_at: '2025-02-28T09:00:00Z',
  },
];

export const fallbackAPBDes: APBDesRecord[] = [];

export const fallbackUMKM: UMKMProduct[] = [
  {
    id: 'u1',
    name: 'Cilok Tamong',
    category: 'Makanan & Minuman',
    description: 'Usaha cilok rumahan warga Dusun Khepong Induk yang dirintis sejak 2022 oleh Riski Andriantoni. Alamat usaha: Jl. Padang Cermin, Dusun Khepong Induk, Khepong Jaya.',
    price: 0,
    owner_name: 'Riski Andriantoni',
    whatsapp_number: '6283867719661',
    images: [],
    is_active: true,
    created_at: new Date().toISOString(),
  },
];

export const fallbackGallery: GalleryAlbum[] = [];

export const fallbackPages: PageRecord[] = [
  {
    id: 'pg1',
    title: 'Visi & Misi Desa',
    slug: 'visi-misi',
    seo_description: 'Visi dan Misi Pembangunan Desa Khepong Jaya',
    seo_keywords: 'visi, misi, khepong jaya',
    status: 'published',
    blocks: [
      {
        type: 'rich_text',
        content: '<h2>VISI DESA KHEPONG JAYA</h2><p><strong>"Menuju desa Khepong Jaya sejahtera, maju, dan bermartabat."</strong></p><h2>MISI DESA KHEPONG JAYA</h2><ol><li>Perbaikan dan peningkatan jalan desa, jalan lingkungan, jembatan, drainase, dan talud.</li><li>Meningkatkan layanan ketersediaan air irigasi dan pemerataan volume air sesuai kebutuhan masyarakat.</li></ol>',
      },
      {
        type: 'split_content',
        title: 'Komitmen Pelayanan Prima',
        text: 'Pemerintah Desa Khepong Jaya senantiasa menempatkan kebutuhan warga sebagai prioritas utama. Seluruh proses perizinan, administrasi surat menyurat, dan alokasi dana bantuan diselenggarakan secara transparan tanpa pungutan liar.',
        image_url: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=800&auto=format&fit=crop&q=80',
        image_position: 'right',
      },
    ],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'pg2',
    title: 'Sejarah Desa',
    slug: 'sejarah',
    seo_description: 'Sejarah Berdirinya Desa Khepong Jaya',
    seo_keywords: 'sejarah, asal usul, khepong jaya',
    status: 'published',
    blocks: [
      {
        type: 'rich_text',
        content: '<h2>Sejarah Singkat Desa Khepong Jaya</h2><p>Desa Khepong Jaya dibentuk melalui Peraturan Daerah Kabupaten Pesawaran Nomor 6 Tahun 2012 tentang Pembentukan 11 (Sebelas) Desa di Kabupaten Pesawaran sebagai pemekaran dari Desa Hanau Berak. Pada saat pembentukan, wilayah Desa Khepong Jaya meliputi Dusun Gubuk Genteng dan Dusun Kwini Balak.</p><p>Seiring perkembangan wilayah, saat ini Desa Khepong Jaya terdiri atas lima dusun, yaitu Dusun Khepong Induk, Dusun Gubuk Genteng, Dusun Kebun Kelapa, Dusun Kweni Balak, dan Dusun Pedamaran.</p>',
      },
    ],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];
