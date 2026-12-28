'use client';

import { useActionState } from 'react';
import { updateCmsRole } from '@/lib/actions/mutations';
import type { UserProfile } from '@/lib/types/database';

export default function AccountRoleForm({
  profile,
  isCurrentUser,
}: {
  profile: Pick<UserProfile, 'id' | 'full_name' | 'role'>;
  isCurrentUser: boolean;
}) {
  const [result, action, pending] = useActionState(updateCmsRole, { success: false, message: '' });
  const currentRole = profile.role === 'super_admin' ? 'Super admin' : profile.role === 'editor' ? 'Editor' : 'Tanpa akses CMS';

  return (
    <div className="space-y-2 border-t border-slate-100 pt-3">
      <p className="font-semibold">{profile.full_name} · {currentRole}{isCurrentUser && ' (akun Anda)'}</p>
      {!isCurrentUser && (
        <form action={action} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="profileId" value={profile.id} />
          <label htmlFor={`role-${profile.id}`} className="sr-only">Role untuk {profile.full_name}</label>
          <select
            id={`role-${profile.id}`}
            key={profile.role ?? ''}
            name="role"
            defaultValue={profile.role ?? ''}
            className="rounded-lg border border-slate-300 px-3 py-2"
            disabled={pending}
          >
            <option value="">Tanpa akses CMS</option>
            <option value="editor">Editor</option>
            <option value="super_admin">Super admin</option>
          </select>
          <button type="submit" disabled={pending} className="rounded-lg bg-primary px-3 py-2 text-white">
            {pending ? 'Menyimpan…' : 'Simpan role'}
          </button>
        </form>
      )}
      {result.message && <p role={result.success ? 'status' : 'alert'}>{result.message}</p>}
    </div>
  );
}
