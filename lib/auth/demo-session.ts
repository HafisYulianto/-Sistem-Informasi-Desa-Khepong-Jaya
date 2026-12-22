export const ADMIN_DEMO_COOKIE = 'khepong_admin_demo';
export const ADMIN_DEMO_COOKIE_VALUE = '1';
const MAX_AGE_SECONDS = 60 * 60 * 8;

export function isDemoAuthMode(): boolean {
  if (process.env.NODE_ENV !== 'development') return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
  return !url || !publishableKey || url.includes('placeholder') || publishableKey.includes('placeholder');
}

export function setDemoAdminSession() {
  if (typeof document === 'undefined') return;
  document.cookie = `${ADMIN_DEMO_COOKIE}=${ADMIN_DEMO_COOKIE_VALUE}; Path=/; Max-Age=${MAX_AGE_SECONDS}; SameSite=Lax`;
}

export function clearDemoAdminSession() {
  if (typeof document === 'undefined') return;
  document.cookie = `${ADMIN_DEMO_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
