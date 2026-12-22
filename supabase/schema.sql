-- ========================================================
-- SISTEM INFORMASI DESA KHEPONG JAYA
-- MASTER DATABASE SCHEMA & SEED DATA (SUPABASE POSTGRESQL)
-- ========================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. USER PROFILES & ROLES
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('super_admin', 'editor')),
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger to create profile on Supabase auth user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, role)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'full_name', 'Operator Desa'),
        'editor'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. GLOBAL SETTINGS & THEME (JSONB STORE)
CREATE TABLE IF NOT EXISTS public.site_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. HOMEPAGE BUILDER (SECTIONS)
CREATE TABLE IF NOT EXISTS public.homepage_sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    section_type TEXT NOT NULL CHECK (section_type IN ('hero_slider', 'greeting_kades', 'statistics', 'custom_section', 'latest_news', 'apbdes_summary', 'featured_umkm', 'official_carousel')),
    title TEXT,
    subtitle TEXT,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    order_index INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. DYNAMIC PAGES BUILDER (CATCH-ALL /[SLUG])
CREATE TABLE IF NOT EXISTS public.pages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    seo_description TEXT,
    seo_keywords TEXT,
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
    blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. PERANGKAT & STRUKTUR ORGANISASI
CREATE TABLE IF NOT EXISTS public.village_officials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    nip TEXT,
    position TEXT NOT NULL,
    period TEXT DEFAULT '2021 - 2027',
    photo_url TEXT,
    order_index INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. KATEGORI & BERITA/ARTIKEL/PENGUMUMAN
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    thumbnail_url TEXT,
    content TEXT NOT NULL,
    gallery_urls JSONB DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
    published_at TIMESTAMPTZ DEFAULT NOW(),
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    views_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. TRANSPARANSI ANGGARAN (APBDES)
CREATE TABLE IF NOT EXISTS public.apbdes_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fiscal_year INT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('pendapatan', 'belanja', 'pembiayaan')),
    subcategory TEXT NOT NULL,
    activity_name TEXT NOT NULL,
    budgeted_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    realized_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. POTENSI & PRODUK UMKM DESA
CREATE TABLE IF NOT EXISTS public.umkm_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    price NUMERIC(12, 2) NOT NULL DEFAULT 0,
    owner_name TEXT NOT NULL,
    whatsapp_number TEXT NOT NULL,
    images JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. GALERI FOTO & VIDEO KEGIATAN
CREATE TABLE IF NOT EXISTS public.gallery_albums (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    cover_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.gallery_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    album_id UUID NOT NULL REFERENCES public.gallery_albums(id) ON DELETE CASCADE,
    media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
    media_url TEXT NOT NULL,
    caption TEXT,
    order_index INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. LAYANAN PENGADUAN & ASPIRASI WARGA
CREATE TABLE IF NOT EXISTS public.public_complaints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    citizen_name TEXT NOT NULL,
    citizen_nik TEXT,
    citizen_phone TEXT,
    citizen_email TEXT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    photo_proof_url TEXT,
    status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'diproses', 'selesai')),
    official_response TEXT,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================
-- STORAGE BUCKET CONFIGURATION (desa-media)
-- ========================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('desa-media', 'desa-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage Policy: Public Read
CREATE POLICY "Public media access" ON storage.objects
FOR SELECT USING (bucket_id = 'desa-media');

-- Storage Policy: CMS roles Upload/Edit/Delete
CREATE POLICY "CMS roles media upload" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'desa-media' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('super_admin', 'editor')
));

CREATE POLICY "CMS roles media update" ON storage.objects
FOR UPDATE USING (bucket_id = 'desa-media' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('super_admin', 'editor')
)) WITH CHECK (bucket_id = 'desa-media' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('super_admin', 'editor')
));

CREATE POLICY "CMS roles media delete" ON storage.objects
FOR DELETE USING (bucket_id = 'desa-media' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('super_admin', 'editor')
));

-- ========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.village_officials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apbdes_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.umkm_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_complaints ENABLE ROW LEVEL SECURITY;

-- Helper check functions for role authorization
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'super_admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_admin_or_editor()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        auth.role() = 'authenticated' AND
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('super_admin', 'editor')
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Profiles: users can read their own profile; only super_admin can manage profiles/roles
CREATE POLICY "User read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Super admin manage profiles" ON public.profiles FOR ALL
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

-- Site Settings: Public SELECT, Admin FULL
CREATE POLICY "Public read settings" ON public.site_settings FOR SELECT USING (true);
CREATE POLICY "Super admin manage settings" ON public.site_settings FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Homepage Sections: Public SELECT active, Admin FULL
CREATE POLICY "Public read active homepage sections" ON public.homepage_sections FOR SELECT USING (is_active = true OR public.is_admin_or_editor());
CREATE POLICY "Admin manage homepage sections" ON public.homepage_sections FOR ALL USING (public.is_admin_or_editor());

-- Pages: Public SELECT published, Admin FULL
CREATE POLICY "Public read published pages" ON public.pages FOR SELECT USING (status = 'published' OR public.is_admin_or_editor());
CREATE POLICY "Admin manage pages" ON public.pages FOR ALL USING (public.is_admin_or_editor());

-- Village Officials: Public SELECT active, Admin FULL
CREATE POLICY "Public read active officials" ON public.village_officials FOR SELECT USING (is_active = true OR public.is_admin_or_editor());
CREATE POLICY "Admin manage officials" ON public.village_officials FOR ALL USING (public.is_admin_or_editor());

-- Categories: Public SELECT, Admin FULL
CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Admin manage categories" ON public.categories FOR ALL USING (public.is_admin_or_editor());

-- Posts: Public SELECT published, Admin FULL
CREATE POLICY "Public read published posts" ON public.posts FOR SELECT USING (status = 'published' OR public.is_admin_or_editor());
CREATE POLICY "Admin manage posts" ON public.posts FOR ALL USING (public.is_admin_or_editor());

-- APBDes: Public SELECT, Admin FULL
CREATE POLICY "Public read apbdes" ON public.apbdes_records FOR SELECT USING (true);
CREATE POLICY "Admin manage apbdes" ON public.apbdes_records FOR ALL USING (public.is_admin_or_editor());

-- UMKM Products: Public SELECT active, Admin FULL
CREATE POLICY "Public read active umkm" ON public.umkm_products FOR SELECT USING (is_active = true OR public.is_admin_or_editor());
CREATE POLICY "Admin manage umkm" ON public.umkm_products FOR ALL USING (public.is_admin_or_editor());

-- Gallery: Public SELECT, Admin FULL
CREATE POLICY "Public read gallery albums" ON public.gallery_albums FOR SELECT USING (true);
CREATE POLICY "Admin manage gallery albums" ON public.gallery_albums FOR ALL USING (public.is_admin_or_editor());
CREATE POLICY "Public read gallery items" ON public.gallery_items FOR SELECT USING (true);
CREATE POLICY "Admin manage gallery items" ON public.gallery_items FOR ALL USING (public.is_admin_or_editor());

-- Public Complaints: Public INSERT, Public SELECT if is_public, Admin FULL
CREATE POLICY "Public insert complaint" ON public.public_complaints FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read public complaints" ON public.public_complaints FOR SELECT USING (is_public = true AND auth.role() = 'anon');
CREATE POLICY "Super admin read complaints" ON public.public_complaints FOR SELECT USING (public.is_super_admin());
CREATE POLICY "Super admin manage complaints" ON public.public_complaints FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());


-- ========================================================
-- SEED DATA (DESA KHEPONG JAYA INITIAL CONTENT)
-- ========================================================

-- A. SITE SETTINGS
INSERT INTO public.site_settings (key, value)
VALUES
(
    'identity',
    '{
        "village_name": "Desa Khepong Jaya",
        "subdistrict": "Padang Cermin",
        "district": "Pesawaran",
        "province": "Lampung",
        "tagline": "Menuju Desa Khepong Jaya Sejahtera, Maju, dan Bermartabat",
        "logo_url": "/logo.png",
        "favicon_url": "/logo.png",
        "meta_title": "Portal Resmi Desa Khepong Jaya - Transparan & Melayani",
        "meta_description": "Website resmi Desa Khepong Jaya, menyajikan informasi pemerintahan, transparansi APBDes, potensi UMKM, layanan warga, dan berita terkini."
    }'::jsonb
),
(
    'theme',
    '{
        "primary_color": "#15803d",
        "primary_hover": "#166534",
        "primary_light": "#dcfce7",
        "primary_foreground": "#ffffff",
        "accent_color": "#f59e0b",
        "accent_hover": "#d97706",
        "accent_light": "#fef3c7",
        "accent_foreground": "#ffffff",
        "font_family": "Inter"
    }'::jsonb
),
(
    'navigation',
    '{
        "menus": [
            { "id": "m1", "title": "Beranda", "href": "/", "order": 1 },
            { 
                "id": "m2", 
                "title": "Profil Desa", 
                "href": "#", 
                "order": 2,
                "children": [
                    { "id": "m2_1", "title": "Visi & Misi", "href": "/visi-misi" },
                    { "id": "m2_2", "title": "Sejarah Desa", "href": "/sejarah" },
                    { "id": "m2_3", "title": "Pemerintah Desa", "href": "/pemerintahan" }
                ]
            },
            { "id": "m3", "title": "Berita & Agenda", "href": "/berita", "order": 3 },
            { "id": "m4", "title": "Transparansi APBDes", "href": "/apbdes", "order": 4 },
            { "id": "m5", "title": "Potensi & UMKM", "href": "/umkm", "order": 5 },
            { "id": "m6", "title": "Galeri", "href": "/galeri", "order": 6 },
            { "id": "m7", "title": "Pengaduan Warga", "href": "/pengaduan", "order": 7 }
        ]
    }'::jsonb
),
(
    'footer',
    '{
        "about_text": "Website resmi Pemerintahan Desa Khepong Jaya yang dikembangkan sebagai wujud transparansi publik dan pelayanan prima kepada seluruh warga masyarakat.",
        "office_address": "Khepong Jaya, Kec. Padang Cermin, Kab. Pesawaran, Lampung 35451",
        "whatsapp": "",
        "email": "",
        "maps_embed": "https://maps.google.com/maps?q=Khepong+Jaya%2C+Kec.+Padang+Cermin%2C+Kab.+Pesawaran%2C+Lampung+35451&t=&z=14&ie=UTF8&iwloc=&output=embed",
        "social_media": {}
    }'::jsonb
)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- B. HOMEPAGE SECTIONS
INSERT INTO public.homepage_sections (section_type, title, subtitle, content, order_index, is_active)
VALUES
(
    'hero_slider',
    'Selamat Datang di Portal Desa Khepong Jaya',
    'Mewujudkan Desa yang Maju, Transparan, Berdaya Saing, dan Berkelanjutan',
    '{
        "slides": [
            {
                "title": "Khepong Jaya Menuju Desa Digital",
                "subtitle": "Akses informasi pemerintahan, anggaran desa, dan layanan publik secara mudah dari mana saja.",
                "bg_image": "/images/hero-gotong-royong.jpg",
                "bg_position": "50% 68%",
                "cta_text": "Layanan Pengaduan",
                "cta_link": "/pengaduan"
            },
            {
                "title": "Transparansi Dana Desa & APBDes",
                "subtitle": "Keterbukaan informasi realisasi anggaran desa untuk kemakmuran seluruh warga.",
                "bg_image": "/images/hero-kantor-desa.jpg",
                "cta_text": "Lihat Anggaran",
                "cta_link": "/apbdes"
            }
        ]
    }'::jsonb,
    1,
    true
),
(
    'greeting_kades',
    'Sambutan Kepala Desa',
    'Pemerintah Desa Khepong Jaya',
    '{
        "kades_name": "Dedek Aris Syahputra",
        "kades_position": "Kepala Desa Khepong Jaya",
        "kades_photo": "",
        "greeting_text": "Assalamu’alaikum Warahmatullahi Wabarakatuh. Selamat datang di portal web resmi Desa Khepong Jaya. Website ini kami bangun sebagai jembatan komunikasi dan keterbukaan informasi publik antara pemerintah desa dengan seluruh elemen masyarakat desa, perantau, maupun khalayak umum. Mari kita bersama-sama mewujudkan Desa Khepong Jaya yang mandiri, berkeadilan, dan sejahtera."
    }'::jsonb,
    2,
    true
),
(
    'statistics',
    'Infografis & Statistik Desa',
    'Data Semester II 2024 (BPS Kecamatan Padang Cermin Dalam Angka 2025)',
    '{
        "stats": [
            { "label": "Jumlah Penduduk", "value": "1.225", "unit": "Jiwa", "icon": "Users" },
            { "label": "Kepala Keluarga", "value": "411", "unit": "KK", "icon": "Home" },
            { "label": "Luas Wilayah", "value": "843", "unit": "Hektar", "icon": "MapPin" },
            { "label": "Jumlah Dusun", "value": "5", "unit": "Dusun", "icon": "Award" }
        ]
    }'::jsonb,
    3,
    true
);

-- C. SAMPLE DYNAMIC PAGES
INSERT INTO public.pages (title, slug, seo_description, status, blocks)
VALUES
(
    'Visi & Misi Desa',
    'visi-misi',
    'Visi dan Misi Pembangunan Desa Khepong Jaya',
    'published',
    '[
        {
            "type": "rich_text",
            "content": "<h2>VISI DESA KHEPONG JAYA</h2><p><strong>\"Menuju desa Khepong Jaya sejahtera, maju, dan bermartabat.\"</strong></p><h2>MISI DESA KHEPONG JAYA</h2><ol><li>Perbaikan dan peningkatan jalan desa, jalan lingkungan, jembatan, drainase, dan talud.</li><li>Meningkatkan layanan ketersediaan air irigasi dan pemerataan volume air sesuai kebutuhan masyarakat.</li></ol>"
        },
        {
            "type": "split_content",
            "title": "Komitmen Pelayanan Prima",
            "text": "Pemerintah Desa Khepong Jaya senantiasa menempatkan kebutuhan warga sebagai prioritas utama. Seluruh proses perizinan, administrasi surat menyurat, dan alokasi dana bantuan diselenggarakan secara transparan tanpa pungutan liar.",
            "image_url": "https://images.unsplash.com/photo-1577495508048-b635879837f1?w=800&auto=format&fit=crop&q=80",
            "image_position": "right"
        }
    ]'::jsonb
),
(
    'Sejarah Desa',
    'sejarah',
    'Sejarah Berdirinya Desa Khepong Jaya',
    'published',
    '[
        {
            "type": "rich_text",
            "content": "<h2>Sejarah Singkat Desa Khepong Jaya</h2><p>Desa Khepong Jaya dibentuk melalui Peraturan Daerah Kabupaten Pesawaran Nomor 6 Tahun 2012 tentang Pembentukan 11 (Sebelas) Desa di Kabupaten Pesawaran sebagai pemekaran dari Desa Hanau Berak. Pada saat pembentukan, wilayah Desa Khepong Jaya meliputi Dusun Gubuk Genteng dan Dusun Kwini Balak.</p><p>Seiring perkembangan wilayah, saat ini Desa Khepong Jaya terdiri atas lima dusun, yaitu Dusun Khepong Induk, Dusun Gubuk Genteng, Dusun Kebun Kelapa, Dusun Kweni Balak, dan Dusun Pedamaran.</p>"
        }
    ]'::jsonb
);

-- D. PERANGKAT DESA
INSERT INTO public.village_officials (name, nip, position, period, photo_url, order_index, is_active)
VALUES
('Dedek Aris Syahputra', NULL, 'Kepala Desa', 'PAW 2026', NULL, 1, true);

-- E. KATEGORI & BERITA
INSERT INTO public.categories (name, slug)
VALUES
('Pemerintahan', 'pemerintahan'),
('Pembangunan', 'pembangunan'),
('Kegiatan Warga', 'kegiatan-warga'),
('Pengumuman', 'pengumuman');

INSERT INTO public.posts (title, slug, category_id, thumbnail_url, content, status, published_at, views_count)
VALUES
(
    'Dedek Aris Syahputra Dilantik sebagai Kepala Desa Khepong Jaya',
    'pelantikan-kepala-desa-khepong-jaya-2026',
    (SELECT id FROM public.categories WHERE slug = 'pemerintahan' LIMIT 1),
    NULL,
    '<p>Dedek Aris Syahputra dilantik sebagai Kepala Desa Khepong Jaya oleh Bupati Pesawaran Nanda Indira Bastian pada Jumat, 13 Februari 2026 di Lamban Agung, bersama sembilan kepala desa hasil pengganti antar waktu (PAW) lainnya.</p><p>Sebelumnya, Dedek Aris Syahputra memenangi Pemilihan Kepala Desa PAW pada 4 Februari 2026 dengan 89 suara. Ia menggantikan Pj. Kepala Desa Sopri Edwin, S.E.</p>',
    'published',
    '2026-02-14T09:00:00Z',
    0
),
(
    '25 Mahasiswa UTI Bantu Desa Khepong Jaya Olah Sampah Jadi Produk Bernilai',
    'mahasiswa-uti-olah-sampah-khepong-jaya',
    (SELECT id FROM public.categories WHERE slug = 'kegiatan-warga' LIMIT 1),
    '/images/berita-mahasiswa-uti.jpg',
    '<p>Sebanyak 25 mahasiswa Universitas Teknokrat Indonesia melaksanakan Program Aksara Mahasiswa Berdampak 2026 di Desa Khepong Jaya. Mereka menerapkan teknologi Digital Smart Composter untuk mengolah sampah organik menjadi kompos serta mesin pencacah plastik dan pembuatan paving block.</p><p>Program ini menargetkan produksi 150 kg kompos dan 80 kg paving block per bulan melalui BUMDes desa bersama Karang Taruna. Kegiatan tersebut mendapat pendampingan langsung dari Kepala Desa Khepong Jaya.</p>',
    'published',
    '2026-11-20T09:00:00Z',
    0
),
(
    'BLT-DD Tahap 1 Tahun 2025 Disalurkan kepada 10 KPM',
    'blt-dd-tahap-1-2025-10-kpm',
    (SELECT id FROM public.categories WHERE slug = 'pengumuman' LIMIT 1),
    NULL,
    '<p>Pemerintah Desa Khepong Jaya merealisasikan penyaluran Bantuan Langsung Tunai Dana Desa (BLT-DD) Tahap 1 Tahun 2025 kepada 10 Keluarga Penerima Manfaat (KPM) pada 28 Februari 2025.</p><p>Setiap KPM menerima bantuan sebesar Rp300.000 per bulan selama tiga bulan, dengan total Rp900.000 per KPM. Penyaluran tersebut direalisasikan oleh Pj. Kepala Desa Khepong Jaya, Nana Herlena, S.H., M.M.</p>',
    'published',
    '2025-02-28T09:00:00Z',
    0
);

-- F. ANGGARAN APBDES 2026
-- Data dummy sementara untuk kebutuhan tampilan sebelum dokumen APBDes resmi tersedia.
INSERT INTO public.apbdes_records (fiscal_year, category, subcategory, activity_name, budgeted_amount, realized_amount, notes)
VALUES
(2026, 'pendapatan', 'Dana Transfer', 'Dana Desa (DD) APBN', 252561000, 252561000, 'Sumber: APBN Tahun Anggaran 2026'),
(2026, 'pendapatan', 'Dana Transfer', 'Alokasi Dana Desa (ADD) APBD Kabupaten', 450000000, 337500000, 'Realisasi s.d. Semester II'),
(2026, 'pendapatan', 'Dana Transfer', 'Bagi Hasil Pajak dan Retribusi Daerah', 35000000, 26250000, 'Realisasi 75%'),
(2026, 'pendapatan', 'Pendapatan Asli Desa', 'Pendapatan Asli Desa (PADes)', 25000000, 18750000, 'Realisasi 75%'),
(2026, 'pendapatan', 'Bantuan Keuangan', 'Bantuan Keuangan Provinsi', 50000000, 50000000, 'Realisasi 100%'),
(2026, 'belanja', 'Bidang Penyelenggaraan Pemerintahan Desa', 'Penghasilan Tetap dan Tunjangan Perangkat Desa', 312000000, 234000000, 'Realisasi 75%'),
(2026, 'belanja', 'Bidang Pelaksanaan Pembangunan Desa', 'Peningkatan Jalan Lingkungan dan Drainase', 215000000, 180000000, 'Progres fisik 80%'),
(2026, 'belanja', 'Bidang Pembinaan Kemasyarakatan', 'Kegiatan Keagamaan, Olahraga, dan Kepemudaan', 45000000, 36000000, 'Realisasi 75%'),
(2026, 'belanja', 'Bidang Pemberdayaan Masyarakat', 'Pelatihan UMKM dan Pengelolaan Sampah', 65000000, 52000000, 'Realisasi 80%'),
(2026, 'belanja', 'Bidang Penanggulangan Bencana, Darurat, dan Mendesak', 'Bantuan Langsung Tunai Dana Desa (BLT-DD)', 36000000, 36000000, '10 KPM × Rp300.000 × 12 bulan'),
(2026, 'belanja', 'Bidang Penyelenggaraan Pemerintahan Desa', 'Operasional Kantor dan Kegiatan Desa', 42000000, 31500000, 'Realisasi 75%'),
(2026, 'belanja', 'Bidang Pelaksanaan Pembangunan Desa', 'Pengadaan Sarana dan Prasarana Posyandu', 30000000, 22500000, 'Realisasi 75%'),
(2026, 'pembiayaan', 'Penerimaan Pembiayaan', 'SiLPA Tahun Anggaran Sebelumnya', 40000000, 40000000, 'Tercatat dalam kas desa'),
(2026, 'pembiayaan', 'Pengeluaran Pembiayaan', 'Penyertaan Modal BUMDes', 25000000, 15000000, 'Realisasi 60%');

-- G. PRODUK UMKM DESA
INSERT INTO public.umkm_products (name, category, description, price, owner_name, whatsapp_number, images, is_active)
VALUES
(
    'Lyla Jati Meubel',
    'Mebel & Furnitur',
    'Toko mebel dan furnitur kayu jati yang dikelola Arif Hardianto, menyediakan berbagai perabot rumah tangga berbahan kayu jati. Alamat: Jl. Way Ratai, Dusun Gubuk Genteng, RT 001/002 No. 55, Desa Khepong Jaya.',
    0,
    'Arif Hardianto',
    '6285381487658',
    '["/images/umkm/lyla-jati-meubel.jpg"]'::jsonb,
    true
),
(
    'Kedai Uncu',
    'Makanan & Minuman',
    'Kedai jajanan rumahan yang menyajikan seblak, mie jebew, basreng, tempura chili oil, burger mini, corndog, dan pisang kembung. Bebas bahan pengawet. Alamat: Jl. Padang Cermin, Desa Khepong Jaya No. 47.',
    0,
    'Uncu Ratna',
    '6285893592161',
    '["/images/umkm/kedai-uncu-seblak.jpg"]'::jsonb,
    true
),
(
    'Kios Pakan Burung Pak Rizki',
    'Hewan Peliharaan',
    'Menyediakan aneka pakan burung berbagai merek, milet & biji-bijian mix, kroto segar, sangkar burung berbagai ukuran, vitamin & obat-obatan, serta perlengkapan dan aksesoris burung.',
    0,
    'Pak Rizki',
    '',
    '["/images/umkm/kios-pakan-burung-pak-rizki.jpg"]'::jsonb,
    true
),
(
    'Cilok Tamong',
    'Makanan & Minuman',
    'Usaha cilok rumahan warga Dusun Khepong Induk yang dirintis sejak 2022 oleh Riski Andriantoni. Alamat usaha: Jl. Padang Cermin, Dusun Khepong Induk, Khepong Jaya.',
    0,
    'Riski Andriantoni',
    '6283867719661',
    '["/images/umkm/cilok-tamong-logo.jpg"]'::jsonb,
    true
);

-- H. GALERI KEGIATAN
-- Album galeri belum di-seed karena dokumentasi foto resmi belum tersedia.

-- I. CONTOH PENGADUAN WARGA
-- Data contoh pengaduan tidak di-seed agar tidak menampilkan laporan fiktif.
