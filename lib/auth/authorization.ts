import { createClient } from '@/lib/supabase/server';
import type { UserProfile } from '@/lib/types/database';

export type AdminRole = UserProfile['role'];

export async function requireRole(allowedRoles: readonly AdminRole[]): Promise<{
  userId: string;
  profile: UserProfile;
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
    .select('id, full_name, role, avatar_url, created_at, updated_at')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || !profile || !allowedRoles.includes(profile.role as AdminRole)) {
    throw new Error('Forbidden');
  }

  return { userId: user.id, profile: profile as UserProfile };
}

export const CONTENT_EDITOR_ROLES = ['super_admin', 'editor'] as const satisfies readonly AdminRole[];
export const SUPER_ADMIN_ROLES = ['super_admin'] as const satisfies readonly AdminRole[];
