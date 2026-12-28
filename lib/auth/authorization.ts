import { createClient } from '@/lib/supabase/server';
import type { UserProfile } from '@/lib/types/database';
import { notFound } from 'next/navigation';

export type AdminRole = NonNullable<UserProfile['role']>;

export async function requireRole(allowedRoles: readonly AdminRole[]): Promise<{
  userId: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Unauthorized');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role == null || !allowedRoles.includes(profile.role)) {
    throw new Error('Forbidden');
  }

  return { userId: user.id };
}

export const CONTENT_EDITOR_ROLES = ['super_admin', 'editor'] as const satisfies readonly AdminRole[];
export const SUPER_ADMIN_ROLES = ['super_admin'] as const satisfies readonly AdminRole[];

export async function requireSuperAdminPage() {
  try {
    return await requireRole(SUPER_ADMIN_ROLES);
  } catch {
    notFound();
  }
}
