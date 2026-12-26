/**
 * Sinkronisasi konten resmi Desa Khepong Jaya ke Supabase.
 *
 * Sumber data: lib/data/mock-fallback.ts (konten yang sudah diverifikasi).
 * Script ini idempoten: memperbarui data yang ada, menghapus sisa seed lama
 * yang tidak valid, dan tidak menyentuh akun auth/profiles.
 *
 * Pemakaian:
 *   node scripts/seed-supabase.mjs
 *
 * Kredensial dibaca dari environment atau .env.local:
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function loadEnvFile() {
  const envPath = path.join(rootDir, '.env.local');
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const index = trimmed.indexOf('=');
    const key = trimmed.slice(0, index).trim();
    const rawValue = trimmed.slice(index + 1).trim();
    const value = rawValue.replace(/^["']|["']$/g, '');
    if (!(key in process.env)) process.env[key] = value;
  }
}

async function loadFallbackData() {
  const sourcePath = path.join(rootDir, 'lib/data/mock-fallback.ts');
  const source = fs.readFileSync(sourcePath, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  return import(`data:text/javascript;base64,${Buffer.from(output).toString('base64')}`);
}

function ensureNoError(error, action) {
  if (error) {
    throw new Error(`${action}: ${error.message}`);
  }
}

async function fetchAll(supabase, table) {
  const { data, error } = await supabase.from(table).select('*');
  ensureNoError(error, `Gagal membaca ${table}`);
  return data || [];
}

function isUuid(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function detectPostExternalUrlColumn(url, key) {
  try {
    const response = await fetch(`${url}/rest/v1/`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!response.ok) return false;
    const spec = await response.json();
    return Boolean(spec?.definitions?.posts?.properties?.external_url);
  } catch {
    return false;
  }
}

async function main() {
  loadEnvFile();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Env wajib belum lengkap: NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const fallback = await loadFallbackData();
  const hasExternalUrlColumn = await detectPostExternalUrlColumn(supabaseUrl, serviceRoleKey);
  const now = () => new Date().toISOString();

  // 1. Site settings (identity, theme, navigation, footer)
  const settings = [
    ['identity', fallback.fallbackIdentity],
    ['theme', fallback.fallbackTheme],
    ['navigation', fallback.fallbackNavigation],
    ['footer', fallback.fallbackFooter],
  ].map(([key, value]) => ({ key, value, updated_at: now() }));

  {
    const { error } = await supabase
      .from('site_settings')
      .upsert(settings, { onConflict: 'key' });
    ensureNoError(error, 'Gagal menyimpan site_settings');
  }

  // 2. Homepage sections (hero, greeting, statistics)
  {
    const existingSections = await fetchAll(supabase, 'homepage_sections');

    for (const section of fallback.fallbackSections) {
      const payload = {
        section_type: section.section_type,
        title: section.title,
        subtitle: section.subtitle,
        content: section.content,
        order_index: section.order_index,
        is_active: section.is_active,
        updated_at: now(),
      };

      const matches = existingSections
        .filter((row) => row.section_type === section.section_type)
        .sort((a, b) => (a.order_index || 0) - (b.order_index || 0));

      if (matches.length > 0) {
        const { error } = await supabase
          .from('homepage_sections')
          .update(payload)
          .eq('id', matches[0].id);
        ensureNoError(error, `Gagal memperbarui section ${section.section_type}`);

        for (const duplicate of matches.slice(1)) {
          const { error: deleteError } = await supabase
            .from('homepage_sections')
            .delete()
            .eq('id', duplicate.id);
          ensureNoError(deleteError, `Gagal menghapus duplikat section ${section.section_type}`);
        }
      } else {
        const { error } = await supabase.from('homepage_sections').insert(payload);
        ensureNoError(error, `Gagal menambah section ${section.section_type}`);
      }
    }
  }

  // 3. Categories
  const categorySeed = [
    { name: 'Pemerintahan', slug: 'pemerintahan' },
    { name: 'Pembangunan', slug: 'pembangunan' },
    { name: 'Kegiatan Warga', slug: 'kegiatan-warga' },
    { name: 'Pengumuman', slug: 'pengumuman' },
  ];

  {
    const existingCategories = await fetchAll(supabase, 'categories');

    for (const category of categorySeed) {
      const existing = existingCategories.find((row) => row.slug === category.slug);
      if (existing) {
        const { error } = await supabase
          .from('categories')
          .update({ name: category.name })
          .eq('id', existing.id);
        ensureNoError(error, `Gagal memperbarui kategori ${category.slug}`);
      } else {
        const { error } = await supabase.from('categories').insert(category);
        ensureNoError(error, `Gagal menambah kategori ${category.slug}`);
      }
    }
  }

  const categories = await fetchAll(supabase, 'categories');
  const categoryIdByName = new Map(categories.map((row) => [row.name, row.id]));

  // 4. Posts
  {
    const legacySlugs = [
      'resmikan-saluran-irigasi-tersier-dusun-ii',
      'pelatihan-digitalisasi-produk-umkm-kopi',
      'pengumuman-penyaluran-blt-dd-triwulan-i',
    ];

    for (const slug of legacySlugs) {
      const { error } = await supabase.from('posts').delete().eq('slug', slug);
      ensureNoError(error, `Gagal menghapus berita lama ${slug}`);
    }

    const existingPosts = await fetchAll(supabase, 'posts');

    for (const post of fallback.fallbackPosts) {
      const payload = {
        title: post.title,
        slug: post.slug,
        category_id: categoryIdByName.get(post.category_name) || post.category_id || null,
        thumbnail_url: post.thumbnail_url,
        content: post.content,
        gallery_urls: post.gallery_urls || [],
        status: post.status,
        published_at: post.published_at,
        views_count: post.views_count ?? 0,
        updated_at: now(),
      };

      if (hasExternalUrlColumn) {
        payload.external_url = post.external_url || null;
      }

      const existing = existingPosts.find((row) => row.slug === post.slug);
      if (existing) {
        const { error } = await supabase.from('posts').update(payload).eq('id', existing.id);
        ensureNoError(error, `Gagal memperbarui berita ${post.slug}`);
      } else {
        const { error } = await supabase.from('posts').insert(payload);
        ensureNoError(error, `Gagal menambah berita ${post.slug}`);
      }
    }
  }

  // 5. Dynamic pages
  {
    const existingPages = await fetchAll(supabase, 'pages');

    for (const page of fallback.fallbackPages) {
      const payload = {
        title: page.title,
        slug: page.slug,
        seo_description: page.seo_description,
        seo_keywords: page.seo_keywords,
        status: page.status,
        blocks: page.blocks,
        updated_at: now(),
      };

      const existing = existingPages.find((row) => row.slug === page.slug);
      if (existing) {
        const { error } = await supabase.from('pages').update(payload).eq('id', existing.id);
        ensureNoError(error, `Gagal memperbarui halaman ${page.slug}`);
      } else {
        const { error } = await supabase.from('pages').insert(payload);
        ensureNoError(error, `Gagal menambah halaman ${page.slug}`);
      }
    }
  }

  // 6. Village officials
  {
    const legacyNames = [
      'H. Bambang Irawan, S.Pd.',
      'Ahmad Fauzi, S.Kom.',
      'Siti Rahmawati, S.E.',
      'Rudi Hermawan',
      'Dewi Lestari',
    ];

    for (const name of legacyNames) {
      const { error } = await supabase.from('village_officials').delete().eq('name', name);
      ensureNoError(error, `Gagal menghapus aparatur lama ${name}`);
    }

    const existingOfficials = await fetchAll(supabase, 'village_officials');

    for (const official of fallback.fallbackOfficials) {
      const payload = {
        name: official.name,
        nip: official.nip,
        position: official.position,
        period: official.period,
        photo_url: official.photo_url,
        order_index: official.order_index,
        is_active: official.is_active,
        updated_at: now(),
      };

      const existing = existingOfficials.find((row) => row.name === official.name);
      if (existing && isUuid(existing.id)) {
        const { error } = await supabase
          .from('village_officials')
          .update(payload)
          .eq('id', existing.id);
        ensureNoError(error, `Gagal memperbarui aparatur ${official.name}`);
      } else {
        const { error } = await supabase.from('village_officials').insert(payload);
        ensureNoError(error, `Gagal menambah aparatur ${official.name}`);
      }
    }
  }

  // 7. APBDes records (data yang sudah ada di repo, bukan angka baru)
  {
    const legacyActivities = [
      'Pengerasan Jalan Usaha Tani RT 04',
      'Pelatihan UMKM & Kelompok Tani',
      'Penghasilan Tetap & Tunjangan Aparatur',
      'Pembangunan Irigasi Tersier Dusun II',
      'Bagi Hasil Usaha BUMDes',
      'Alokasi Dana Desa (ADD) APBD Kab',
    ];

    for (const activity of legacyActivities) {
      const { error } = await supabase
        .from('apbdes_records')
        .delete()
        .eq('activity_name', activity);
      ensureNoError(error, `Gagal menghapus APBDes lama ${activity}`);
    }

    const existingRecords = await fetchAll(supabase, 'apbdes_records');

    for (const record of fallback.fallbackAPBDes) {
      const payload = {
        fiscal_year: record.fiscal_year,
        category: record.category,
        subcategory: record.subcategory,
        activity_name: record.activity_name,
        budgeted_amount: record.budgeted_amount,
        realized_amount: record.realized_amount,
        notes: record.notes,
        updated_at: now(),
      };

      const existing = existingRecords.find(
        (row) =>
          Number(row.fiscal_year) === Number(record.fiscal_year) &&
          row.category === record.category &&
          row.activity_name === record.activity_name
      );

      if (existing && isUuid(existing.id)) {
        const { error } = await supabase
          .from('apbdes_records')
          .update(payload)
          .eq('id', existing.id);
        ensureNoError(error, `Gagal memperbarui APBDes ${record.activity_name}`);
      } else {
        const { error } = await supabase.from('apbdes_records').insert(payload);
        ensureNoError(error, `Gagal menambah APBDes ${record.activity_name}`);
      }
    }
  }

  // 8. UMKM products
  {
    const legacyNames = [
      'Anyaman Bambu & Keranjang Tradisional',
      'Keripik Singkong Renyah Bumbu Balado',
      'Kopi Robusta Asli Khepong (Petik Merah)',
    ];

    for (const name of legacyNames) {
      const { error } = await supabase.from('umkm_products').delete().eq('name', name);
      ensureNoError(error, `Gagal menghapus UMKM lama ${name}`);
    }

    const existingProducts = await fetchAll(supabase, 'umkm_products');

    for (const product of fallback.fallbackUMKM) {
      const payload = {
        name: product.name,
        category: product.category,
        description: product.description,
        price: product.price,
        owner_name: product.owner_name,
        whatsapp_number: product.whatsapp_number,
        images: product.images || [],
        is_active: product.is_active,
        updated_at: now(),
      };

      const existing = existingProducts.find((row) => row.name === product.name);
      if (existing && isUuid(existing.id)) {
        const { error } = await supabase
          .from('umkm_products')
          .update(payload)
          .eq('id', existing.id);
        ensureNoError(error, `Gagal memperbarui UMKM ${product.name}`);
      } else {
        const { error } = await supabase.from('umkm_products').insert(payload);
        ensureNoError(error, `Gagal menambah UMKM ${product.name}`);
      }
    }
  }

  // 9. Hapus sisa data contoh lama yang tidak valid (galeri & pengaduan fiktif)
  {
    const legacyGalleryTitles = [
      'Gotong Royong Kebersihan Lingkungan Desa',
      'Musyawarah Rencana Pembangunan Desa (Musrenbangdes)',
    ];

    for (const title of legacyGalleryTitles) {
      const { error } = await supabase.from('gallery_albums').delete().eq('title', title);
      ensureNoError(error, `Gagal menghapus album contoh ${title}`);
    }

    const legacyComplaintTitles = [
      'Lampu Penerangan Jalan di RT 03 Padam',
      'Permohonan Pembersihan Sampah Saluran Air Dusun II',
    ];

    for (const title of legacyComplaintTitles) {
      const { error } = await supabase.from('public_complaints').delete().eq('title', title);
      ensureNoError(error, `Gagal menghapus pengaduan contoh ${title}`);
    }
  }

  // Ringkasan
  const summaryTables = [
    'site_settings',
    'homepage_sections',
    'pages',
    'categories',
    'posts',
    'village_officials',
    'apbdes_records',
    'umkm_products',
    'gallery_albums',
    'gallery_items',
    'public_complaints',
  ];

  console.log('Seed Supabase selesai:');
  for (const table of summaryTables) {
    const { count, error } = await supabase
      .from(table)
      .select('*', { count: 'exact', head: true });
    console.log(`- ${table.padEnd(20)} ${error ? `ERR: ${error.message}` : count}`);
  }
  console.log(`- posts.external_url  ${hasExternalUrlColumn ? 'tersedia di DB' : 'belum ada di DB (link dipulihkan lewat fallback API)'}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
