import { createClient } from '@supabase/supabase-js';

const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY } = process.env;
const url = URL.canParse(NEXT_PUBLIC_SUPABASE_URL ?? '') ? new URL(NEXT_PUBLIC_SUPABASE_URL) : null;
if (!url || url.protocol !== 'https:' || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '')) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for the target project.');
  process.exit(1);
}

const supabase = createClient(url.origin, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
  db: { retry: false },
});

const { error } = await supabase
  .from('site_settings')
  .select('key')
  .eq('key', 'identity')
  .limit(1)
  .abortSignal(AbortSignal.timeout(8000));

if (error) {
  console.error('Supabase connection check failed. Verify the project, publishable key, and public settings policy.');
  process.exitCode = 1;
} else {
  console.log('Supabase accepted a read-only request for the public settings key.');
}
