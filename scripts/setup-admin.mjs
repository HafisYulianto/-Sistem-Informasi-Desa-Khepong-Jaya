import { pathToFileURL } from 'node:url';
import { createClient } from '@supabase/supabase-js';

// Standalone Node operation. The database assigns no CMS role to the Auth account.
export async function createOperatorAccount(env, fetchImpl = globalThis.fetch) {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = env;
  const url = URL.canParse(SUPABASE_URL ?? '') ? new URL(SUPABASE_URL) : null;
  if (url?.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('Set SUPABASE_URL to the HTTPS project origin.');
  }
  if (!/^sb_secret_[A-Za-z0-9_-]+$/.test(SUPABASE_SECRET_KEY ?? '') || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set SUPABASE_SECRET_KEY, ADMIN_EMAIL and ADMIN_PASSWORD in the private Node environment.');
  }

  const supabase = createClient(url.origin, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: fetchImpl },
  });

  const { error } = await supabase.auth.admin.createUser({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: ADMIN_NAME?.trim() || 'Operator Desa' },
  });

  if (error) throw new Error('Auth account creation failed.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] !== '--m1-verified') {
    console.error('Confirm that M1 is active and the operator email is approved before using --m1-verified.');
    process.exitCode = 1;
  } else {
    try {
      await createOperatorAccount(process.env);
      console.log('Auth account created. A verified administrator must assign any CMS role separately.');
    } catch {
      console.error('Auth setup failed. Check the private configuration and Supabase Auth logs.');
      process.exitCode = 1;
    }
  }
}
