/**
 * SETUP SUPER ADMIN — Jalankan sekali saja!
 * Pastikan variabel environment sudah diset (jangan hardcode secret/password di sini).
 * Contoh PowerShell:
 *   $env:NEXT_PUBLIC_SUPABASE_URL="https://<project>.supabase.co"
 *   $env:SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
 *   $env:ADMIN_EMAIL="admin@desa.id"
 *   $env:ADMIN_PASSWORD="<password-kuat>"
 *   $env:ADMIN_NAME="Admin Desa"
 *   node scripts/setup-admin.mjs
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL     = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Data admin yang akan dibuat
const ADMIN_EMAIL    = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_NAME     = process.env.ADMIN_NAME || 'Admin Desa';
const ADMIN_ROLE     = process.env.ADMIN_ROLE || 'super_admin';

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('❌ Env wajib belum lengkap: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, ADMIN_PASSWORD');
  process.exit(1);
}

// ----------------------------------------------------------------
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  console.log('🚀 Membuat akun Super Admin...\n');

  // 1. Buat user di Supabase Auth
  const { data: authData, error: authError } =
    await supabase.auth.admin.createUser({
      email:            ADMIN_EMAIL,
      password:         ADMIN_PASSWORD,
      email_confirm:    true,          // langsung terverifikasi
      user_metadata:    { full_name: ADMIN_NAME, role: ADMIN_ROLE },
    });

  if (authError) {
    if (authError.message.includes('already been registered')) {
      console.log('ℹ️  User sudah ada — lanjut update role...');
      // Ambil user yang sudah ada
      const { data: listData } = await supabase.auth.admin.listUsers();
      const existing = listData?.users?.find(u => u.email === ADMIN_EMAIL);
      if (existing) authData.user = existing;
    } else {
      console.error('❌ Gagal buat auth user:', authError.message);
      process.exit(1);
    }
  } else {
    console.log('✅ Auth user berhasil dibuat');
    console.log('   UUID:', authData.user.id);
  }

  const userId = authData?.user?.id;
  if (!userId) { console.error('❌ Tidak dapat UUID user'); process.exit(1); }

  // 2. Upsert profile dengan role super_admin
  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({
      id:        userId,
      full_name: ADMIN_NAME,
      role:      ADMIN_ROLE,
    });

  if (profileError) {
    console.error('❌ Gagal set profile:', profileError.message);
    process.exit(1);
  }

  console.log('\n✅ SELESAI! Super Admin berhasil dibuat:');
  console.log('   📧 Email :', ADMIN_EMAIL);
  console.log('   👤 Nama  :', ADMIN_NAME);
  console.log('   🔑 Role  :', ADMIN_ROLE);
  console.log('\n👉 Sekarang login di: http://localhost:3001/login');
}

main();
