# M1 security rollout

## Prasyarat

Persetujuan rollout, akses pemilik Supabase, cadangan yang dapat dipulihkan di lingkungan terisolasi, dan staging dengan akun sintetis untuk empat role diperlukan sebelum perubahan produksi. Jadwalkan jendela pemeliharaan singkat untuk formulir pengaduan. Server Action versi lama memakai insert tabel langsung, sedangkan versi baru memanggil RPC.

Inventarisasi proyek, akun administrator, policy tambahan, schema yang diekspos oleh Data API, dan pemakai kredensial administratif. Migration sudah menutup grant langsung `service_role` untuk tabel aplikasi yang tercakup. Integrasi administratif di luar repository perlu diperiksa sebelum rollout.

## Kredensial

1. Pemilik proyek menginventarisasi hosting, CI, webhook, job dan integrasi lain yang memakai API key legacy. Aplikasi web hanya perlu `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Nama lama tidak dibaca oleh aplikasi dan key publik disematkan saat build, sehingga setiap deployment perlu dibangun ulang setelah konfigurasi diperbarui.
2. Pindahkan integrasi administratif yang masih diperlukan ke key baru per komponen dalam secret manager yang sesuai. Uji integrasi tersebut dan perbarui atau hapus konfigurasi yang sudah usang. Provisioning aplikasi dapat dilakukan melalui Dashboard dan akses role yang sudah dibatasi.
3. Nonaktifkan API key legacy melalui Dashboard sesuai panduan Supabase dan catat waktu, proyek, serta hasil verifikasi tanpa mencatat nilai key. Tinjau bersama pemilik proyek apakah konfigurasi signing key dan integrasi lama memerlukan langkah tambahan untuk menonaktifkan kredensial yang terekspos. Jika PAT MCP pernah terpapar, tangani terpisah melalui akun pemilik PAT.
4. Tinjau artefak, log tersamarkan, serta clone atau fork yang berpotensi menyimpan kredensial. Git index yang bersih tidak menghapus riwayat. Penulisan ulang riwayat memerlukan keputusan terpisah. `.env.local` lokal tetap ada untuk menjaga konfigurasi pengguna. Pemilik workspace menghapus entri administratif lama dari konfigurasi runtime setelah kebutuhan integrasi selesai dipetakan.

[Migrasi API key Supabase](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys) · [Panduan signing key](https://supabase.com/docs/guides/auth/signing-keys)

### Lokasi environment yang diperbarui manual

| Lokasi | Konfigurasi yang diperlukan |
|---|---|
| `.env.local` dan override Next.js yang dipakai seperti `.env.development.local`, `.env.production.local`, dan `.env.production` | Ganti nama variabel publishable key dan pakai publishable key project terkait. Simpan hanya konfigurasi aplikasi web. Di repository ini hanya `.env.local` yang ditemukan sebagai override lokal saat pemeriksaan. |
| Hosting Development, Preview/Staging, Production, dan CI yang membangun Next.js | Perbarui `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` per lingkungan dan pertahankan URL project yang cocok. Buat build baru. Inventarisasi konfigurasi deployment di luar repo bersama pemilik hosting karena deployment manifest tidak ditemukan di repo. |
| Environment proses admin tersendiri, misalnya file ignored `.env.admin.local` atau secret manager operasi | Pakai `SUPABASE_URL` dan `SUPABASE_SECRET_KEY` hanya jika skrip Auth administratif diperlukan. Sediakan `ADMIN_EMAIL`, `ADMIN_PASSWORD`, dan opsional `ADMIN_NAME` pada proses tersebut. Hosting dan build Next.js tidak membutuhkan secret key. |

Setelah migration M1 aktif dan alamat email operator telah diverifikasi, pemilik yang berwenang dapat menjalankan `node --env-file=.env.admin.local scripts/setup-admin.mjs --m1-verified`. Skrip membuat akun Auth dan tidak menetapkan role CMS. Penetapan role mengikuti prosedur provisioning M1. Skrip gagal jika akun sudah ada, sehingga tidak mengubah akun lama.

Untuk verifikasi penggantian key, jalankan `node --env-file=.env.local scripts/check-supabase-connection.mjs` dengan konfigurasi staging. Pemeriksaan ini hanya meminta field `key` pada settings publik dan tidak mencetak nilainya. Kemudian rebuild dan buka portal staging, login dengan akun sintetis, cek akses editor dan super admin sesuai matriks, serta kirim laporan sintetis melalui form jika migration M1 sudah aktif. Jika operasi Auth admin diperlukan, uji dengan akun sintetis di staging melalui skrip terpisah. Jalankan seluruh pemeriksaan ini selama key legacy masih aktif. Tunda penonaktifannya ke keputusan rollout pemilik proyek.

### Catatan implementasi TASK-002

Browser client, server client, middleware, dan mode demo memakai variabel publishable baru. Next.js menolak format key yang tidak sesuai pada slot publik sebelum membangun bundle. `SUPABASE_SECRET_KEY` hanya dibaca oleh skrip Auth yang dijalankan terpisah. Skrip tersebut tidak melakukan upsert profil atau penetapan role.

Kompatibilitas `@supabase/ssr 0.5.2` dan `@supabase/supabase-js 2.119.2` diverifikasi dengan pengujian mock transport untuk klien browser, SSR, koneksi baca publik, dan operasi Auth admin. Jalankan ulang dengan `node --test scripts/supabase-api-keys.test.mjs`. Validasi key pengganti terhadap Supabase staging masih perlu dilakukan oleh pemilik konfigurasi.

Build Next.js terisolasi tanpa file environment lokal berhasil memakai key sintetis. Publishable key sintetis ditemukan pada tiga file klien, sedangkan secret sintetis tidak ditemukan dalam 184 artefak yang diperiksa. Uji terpisah memastikan build menolak secret yang ditempatkan pada variabel publik.

## Database dan rilis

1. **Uji staging.** Uji migration `20261222_m1_critical_security.sql` pada baseline legacy yang ditemukan live serta baseline Phase 1. Jalankan uji matriks role dan integrasi HTTP di staging dengan fixture sintetis. Periksa bahwa `cms_authorization` tidak termasuk exposed schemas Data API.
2. **Database existing.** Jalankan migration M1 sebagai pemilik database setelah review. Migration ini menerima baseline legacy dan baseline yang sudah menjalankan Phase 1. Periksa katalog sebelum eksekusi agar policy tambahan dapat ditangani secara eksplisit. Jangan menjalankan ulang `schema.sql` pada database berisi data. Cocokkan riwayat deployment dengan keadaan objek dan simpan bukti baseline. Jangan menjalankan migration Phase 1 lama setelah M1 atau menandainya sebagai telah diterapkan semata-mata untuk mengisi riwayat.
3. **Instalasi baru.** Gunakan Supabase baru yang belum dibuka untuk trafik aplikasi atau signup umum. Jalankan `schema.sql` sekali sebagai baseline, lalu jalankan migration M1 sebelum membagikan koneksi ke pengguna. Buat akun pertama melalui Dashboard. Pemilik database menetapkan role awal akun admin yang identitasnya sudah diverifikasi melalui `public.profiles`. Setelah bootstrap, hanya super admin yang sah dapat menetapkan atau mencabut role CMS akun lain melalui hak database yang dibatasi.
4. **Rekonsiliasi role existing dalam jendela pemeliharaan.** SQL M1 mempertahankan role yang ada karena identitas operator sah memerlukan verifikasi pemilik. Bekukan akses sementara dan cocokkan setiap role CMS dengan daftar operator. Gabungkan rekonsiliasi role yang sudah disetujui dan pemeriksaan keberadaan minimal satu super admin sah sebelum commit migration produksi. Jika kriteria ini tidak terpenuhi, tunda rilis. Terapkan penghentian sesi akun yang tidak sah melalui prosedur Auth pemilik proyek.
5. **Rilis aplikasi.** Siapkan artefak terlebih dahulu. Terapkan pembatasan database sebelum membuka aplikasi baru untuk trafik, lalu rilis aplikasi secara berurutan. Bersihkan cache halaman/RSC lama di hosting atau CDN bila digunakan. Informasikan jeda pengiriman bila versi lama sempat aktif setelah migration.
6. **Verifikasi setelah rilis.** Periksa policy dan grants memakai MCP read-only. Verifikasi formulir warga, halaman publik bebas data laporan, akses role yang sah, dan Storage CMS. Lakukan uji aktif dengan akun dan data sintetis di staging. Bukti produksi mencakup kondisi katalog, konfirmasi key lama tidak aktif, dan konfirmasi daftar operator. Pencatatan migration harus mengikuti workflow tim dan mencerminkan objek yang benar-benar diterapkan.

## Pengujian sintetis

Pada PostgreSQL lokal baru, pakai `supabase/tests/local_security_fixture.sql` sekali untuk membuat role fixture. Pada database uji yang terpisah, muat `supabase/tests/local_security_schema.sql`, lalu DDL baseline tanpa seed proyek. Uji baseline legacy dari ref lokal `origin/main` dan baseline saat ini dengan migration Phase 1. Terapkan migration M1, lalu jalankan `supabase/tests/m1_critical_security.sql` dengan penghentian saat gagal.

```powershell
psql -X -h 127.0.0.1 -p <port-cluster-uji> -U postgres -d <database-sintetis> -v ON_ERROR_STOP=1 -f supabase/tests/m1_critical_security.sql
```

Fixture meniru identitas database dan tabel Storage yang diperlukan untuk RLS. Staging Supabase masih diperlukan untuk memeriksa login, PostgREST, caching dan perilaku API Storage yang sebenarnya.

## Recovery

Jika migration gagal sebelum commit, transaksi SQL dibatalkan. Pertahankan halaman publik tanpa data pengaduan dan batasi akses melalui rencana insiden pemilik proyek sebelum membuka kembali layanan. Jika rilis aplikasi gagal setelah migration, pertahankan SQL yang membatasi akses. Gunakan artefak aplikasi yang kompatibel atau nonaktifkan sementara formulir dengan pesan pemeliharaan. Perbaiki database dengan migration forward-only. Jangan pulihkan policy role lama, grant pengaduan publik, atau key legacy sebagai cara memulihkan aplikasi.

Daftar publik baru dapat dibuka setelah kontrak publikasi dan pengujian PII disetujui. Lampiran pengaduan memerlukan penyimpanan privat, aturan retensi, dan review data lama. RPC publik saat ini memvalidasi payload tetapi belum memiliki rate limit atau idempotensi khusus aplikasi.
