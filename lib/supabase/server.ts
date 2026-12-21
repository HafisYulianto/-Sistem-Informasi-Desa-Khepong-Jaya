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
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const isPlaceholder =
    !url || !anonKey || url.includes('placeholder') || anonKey.includes('placeholder');

  return createServerClient(url, anonKey, {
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
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing user sessions.
        }
      },
    },
    // Hindari retry otomatis (1s + 2s + 4s) saat Supabase tidak dapat dijangkau.
    db: { retry: false },
    ...(isPlaceholder ? { global: { fetch: PLACEHOLDER_RESPONSE } } : {}),
  });
}
