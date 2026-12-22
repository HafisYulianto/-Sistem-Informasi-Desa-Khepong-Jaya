# TASK-002B — Integration testing dan security verification

## Status

Perubahan aplikasi dan migration M1 diperiksa dengan build sintetis, regresi SDK, dan PostgreSQL lokal. Lingkungan staging Supabase terpisah belum tersedia di workspace. Koneksi live hanya dipakai untuk pembacaan settings publik dan agregat Auth melalui MCP read-only.

| Pemeriksaan | Hasil |
|---|---|
| Environment lokal | `.env.local` memuat URL dan publishable key dengan format generasi baru. Project cocok dengan konfigurasi MCP. Aplikasi web tidak membutuhkan `SUPABASE_SECRET_KEY`. |
| Koneksi Supabase dengan publishable key | Endpoint menerima request baca settings publik. Pemeriksaan tidak meminta data pengaduan. |
| Admin dan role live | 1 akun Auth, 1 profil `editor`, 0 `super_admin`, 0 akun Auth tanpa profil dan 0 profil yatim. Tidak ada identitas akun yang ditampilkan. |
| Signup | Belum diverifikasi. Koneksi MCP tidak mengekspos konfigurasi Supabase Auth. Pemilik proyek memeriksanya di Dashboard pada Authentication → General Configuration. |
| Pengujian integrasi penuh | Pending. Regression test PostgreSQL menguji RLS, grants, trigger, dan RPC dengan data sintetis. Mock SDK menguji transport browser, SSR, dan Auth Admin. Auth, PostgREST, RPC melalui HTTP, dan Storage API dengan empat role masih perlu staging. |

**Kesiapan produksi tertahan.** Akun yang tersisa memiliki role `editor`. Migration M1 mempertahankan role lama dan tidak mempromosikan akun. Pemilik proyek harus memverifikasi identitas operator dan menyiapkan super admin yang sah dalam rencana rollout. Jangan menerapkan M1 ke live saat pemeriksaan staging dan persetujuan rollout masih pending.

## Staging terpisah tanpa Docker

1. Buat proyek Supabase hosted terpisah khusus staging. Pastikan project reference berbeda dari live. Gunakan Database SQL Editor staging atau sarana migrasi yang disetujui. Siapkan DDL dari `supabase/schema.sql` sebelum bagian seed, lalu terapkan migration M1. Gunakan data sintetis dan hindari restore data atau akun dari live.
2. Buat tiga akun sintetis di Supabase Auth staging. Biarkan akun warga tanpa role CMS. Tetapkan role `editor` dan `super_admin` untuk dua akun petugas melalui operator staging yang berwenang. Pengunjung tanpa sesi menjadi role keempat. Catat pengaturan signup staging yang akan dipakai untuk pengujian.
3. Simpan URL staging dan publishable key staging dalam `.env.staging.local` yang diabaikan Git. Isi juga `NEXT_PUBLIC_SITE_URL` dengan alamat aplikasi uji. Gunakan URL dan key berdasarkan project yang sama. Simpan secret administratif, bila diperlukan, hanya di proses Node terpisah.

   ```powershell
   node --env-file=.env.staging.local scripts/check-supabase-connection.mjs
   node --env-file=.env.staging.local node_modules/next/dist/bin/next dev
   ```

4. Uji login dan logout, penolakan admin untuk warga, akses CMS editor, dan panel settings serta pengaduan untuk super admin. Uji pembacaan konten publik lewat PostgREST dan penolakan tabel mentah pengaduan bagi pengunjung, warga, dan editor. Pastikan laporan sintetis melalui RPC berstatus `menunggu` serta privat. Pastikan publik tidak menerima record laporan dari HTML atau RSC. Gunakan objek uji yang dapat dibuang di `desa-media` untuk menguji izin upload, update, dan delete melalui Storage API.
5. Catat hasil masing-masing role, lalu hapus fixture staging sesuai prosedur pemilik proyek. Uji staging dan verifikasi operator live menjadi syarat review sebelum migration live.

PostgreSQL lokal tanpa Docker memakai `supabase/tests/local_security_fixture.sql` untuk role fixture, `supabase/tests/local_security_schema.sql` untuk schema Auth/Storage minimum, dan `supabase/tests/m1_critical_security.sql` untuk assertion akses. Jalankan hanya pada cluster lokal terisolasi. Lihat [runbook rollout](m1-security-rollout.md) untuk urutan dan recovery.
