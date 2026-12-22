import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_DEMO_COOKIE, ADMIN_DEMO_COOKIE_VALUE, isDemoAuthMode } from '@/lib/auth/demo-session';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

  const isPlaceholder =
    !url || !publishableKey || url.includes('placeholder') || publishableKey.includes('placeholder');
  const pathname = request.nextUrl.pathname;
  const isAdminPath = pathname === '/admin' || pathname.startsWith('/admin/');

  const redirectToLogin = () => {
    const destination = request.nextUrl.clone();
    destination.pathname = '/login';
    destination.searchParams.set('redirect', pathname);
    return NextResponse.redirect(destination);
  };

  if (isPlaceholder) {
    if (!isAdminPath) return supabaseResponse;
    return isDemoAuthMode() && request.cookies.get(ADMIN_DEMO_COOKIE)?.value === ADMIN_DEMO_COOKIE_VALUE
      ? supabaseResponse
      : redirectToLogin();
  }

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
    db: { retry: false },
  });

  if (isAdminPath) {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return redirectToLogin();

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .in('role', ['editor', 'super_admin'])
      .maybeSingle();

    if (profileError || !profile) return redirectToLogin();
  }

  return supabaseResponse;
}
