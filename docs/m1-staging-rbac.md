# TASK-002C — Supabase staging dan RBAC

## Setup hosted tanpa Docker

1. Setelah pemilik proyek menyetujui pembuatan dan biaya, buka Dashboard organisasi yang berwenang, pilih **New project**, dan buat `desa-khepong-jaya-staging`. Cek plan dan estimasi sebelum konfirmasi. Catat project reference baru, pastikan berbeda dari project utama, lalu ambil URL dan publishable key staging. Jangan salin backup, akun, atau key project utama.
2. Jalankan persiapan lokal dari root repository. Ini membuat direktori kerja CLI yang terpisah dan file environment ignored dengan placeholder. Jalankan kembali bila perlu. Script mempertahankan file environment yang sudah diisi dan menolak menimpa artefak migration yang berbeda.

   ```powershell
   node scripts/prepare-m1-staging.mjs
   ```

3. Isi `.env.staging.local` berdasarkan template. Periksa `SUPABASE_PRODUCTION_PROJECT_REF`, `SUPABASE_STAGING_PROJECT_REF`, dan URL staging sebelum menghubungkan CLI. Untuk Supabase CLI yang dijalankan lewat Node, gunakan Node.js 20 ke atas. Arahkan CLI hanya ke workdir staging berikut, lalu cocokkan target dan hasil dry run sebelum push. Jangan jalankan perintah ini dengan project reference utama.

   ```powershell
   npx supabase --workdir .supabase-staging init
   npx supabase --workdir .supabase-staging login
   npx supabase --workdir .supabase-staging link --project-ref <staging-project-ref>
   npx supabase --workdir .supabase-staging db push --dry-run
   npx supabase --workdir .supabase-staging db push
   npx supabase --workdir .supabase-staging migration list
   ```

   Workdir ini memuat baseline schema tanpa seed, migration Phase 1, dan migration M1. Verifikasi versi `20261219`, `20261220`, dan `20261222` muncul pada sisi remote di riwayat staging. Baseline staging disiapkan di workdir tersendiri dan tidak menjadi migration produksi.
4. Pada Dashboard **staging**, buat dan konfirmasi tiga akun sintetis `m1-resident@example.com`, `m1-editor@example.com`, dan `m1-superadmin@example.com`. Jalankan `supabase/staging/fixture.sql` pada SQL Editor staging untuk menetapkan role awal dan menambah konten sintetis. Masukkan password akun sintetis di file ignored. Jika menghubungkan MCP staging, gunakan alias terpisah dan scope project berbeda. Pertahankan MCP project utama dalam mode read-only.
5. Jalankan pemeriksaan live hanya pada staging yang disepakati. Skrip memerlukan referensi staging yang cocok dengan URL, berbeda dari referensi produksi, dan konfirmasi eksplisit. Pemeriksaan membuat satu pengaduan sintetis dan memakai objek Storage serta berita sementara. Simpan laporan sintetis untuk memeriksa halaman petugas. Hapus melalui proses pemilik staging setelah verifikasi selesai.

   ```powershell
   node --env-file=.env.staging.local scripts/check-supabase-connection.mjs
   node --env-file=.env.staging.local scripts/verify-m1-staging.mjs --confirm-staging
   node --env-file=.env.staging.local node_modules/next/dist/bin/next dev
   ```

   Di browser staging, verifikasi login/logout, redirect akun warga, akses editor ke CMS, dan penolakan settings serta pengaduan privat untuk editor. Sebagai super admin, ubah role akun sintetis lain, pastikan sesi akun tersebut menyesuaikan akses saat mengakses dashboard lagi, lalu pulihkan fixture. Verifikasi pengaduan sintetis hanya muncul di panel privat. Catat hasil HTTP, aplikasi, dan riwayat migration secara terpisah.

Sumber prosedur: [migration Supabase](https://supabase.com/docs/guides/deployment/database-migrations), [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started), [Supabase MCP](https://supabase.com/docs/guides/ai-tools/mcp).

## Matriks izin setelah M1

| Izin | Publik | Auth tanpa role CMS | Editor | Super admin |
|---|---|---|---|---|
| Baca konten yang dipublikasikan | Ya | Ya | Ya | Ya |
| Dashboard dan CRUD konten CMS | Tidak | Tidak | Ya | Ya |
| Mutasi Storage CMS | Tidak | Tidak | Ya | Ya |
| Kelola akses akun dan role CMS | Tidak | Tidak | Tidak | Ya, untuk akun lain |
| Ubah settings utama | Tidak | Tidak | Tidak | Ya |
| Kirim pengaduan melalui RPC | Ya | Ya | Ya | Ya |
| Baca dan tanggapi pengaduan privat | Tidak | Tidak | Tidak | Ya |

Panel settings memakai sesi pengguna untuk mengelola akses akun di tabel profil. Server Action dan RLS memeriksa izin super admin. Operasi pada identitas Auth seperti pembuatan atau penghapusan akun tetap melalui pemilik Supabase. Daftar pengaduan publik tetap ditutup pada M1. Nilai role kosong berarti pengguna Auth tanpa akses CMS.

## Bukti dan gate rilis

Hanya MCP utama yang tersedia pada sesi persiapan. Tool inventaris project dan pembuatan project tidak tersedia. Staging hosted, penerapan migration remote, serta uji Auth, PostgREST, RPC, dan Storage melalui HTTP masih pending. Jangan menggunakan project utama sebagai pengganti. TASK-003 memerlukan riwayat migration staging yang lengkap, hasil matriks integrasi staging, super admin live yang sah, dan persetujuan rollout.
