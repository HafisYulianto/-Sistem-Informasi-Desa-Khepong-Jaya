import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const PLACEHOLDER_RESPONSE = () =>
  new Response(
    JSON.stringify({ message: 'Supabase belum dikonfigurasi; memakai data lokal.' }),
    {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    }
  );

export async function createClient() {
  const cookieStore = await cookies();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
  const isPlaceholder =
    !url || !publishableKey || url.includes('placeholder') || publishableKey.includes('placeholder');

  return createServerClient(
    url || 'https://placeholder.supabase.co',
    publishableKey || 'placeholder-publishable-key',
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Components cannot write refreshed session cookies.
          }
        },
      },
      db: { retry: false },
      ...(isPlaceholder ? { global: { fetch: PLACEHOLDER_RESPONSE } } : {}),
    }
  );
}
