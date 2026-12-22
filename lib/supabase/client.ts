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
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const isPlaceholder =
    !url || !publishableKey || url.includes('placeholder') || publishableKey.includes('placeholder');

  if (isPlaceholder) {
    return createBrowserClient(
      url || 'https://placeholder.supabase.co',
      publishableKey || 'placeholder-publishable-key',
      {
        db: { retry: false },
        global: { fetch: PLACEHOLDER_RESPONSE },
      }
    );
  }

  return createBrowserClient(url, publishableKey, {
    db: { retry: false },
  });
}
