import { createBrowserClient } from '@supabase/ssr';

const PLACEHOLDER_RESPONSE = () =>
  new Response(
    JSON.stringify({ message: 'Supabase belum dikonfigurasi; memakai data lokal.' }),
    {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    }
  );

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isPlaceholder =
    !url || !anonKey || url.includes('placeholder') || anonKey.includes('placeholder');

  if (isPlaceholder) {
    return createBrowserClient(
      url || 'https://placeholder.supabase.co',
      anonKey || 'placeholder-anon-key',
      {
        db: { retry: false },
        global: { fetch: PLACEHOLDER_RESPONSE },
      }
    );
  }

  return createBrowserClient(url, anonKey, {
    db: { retry: false },
  });
}
