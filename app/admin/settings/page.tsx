import Link from 'next/link';
import { getSiteIdentity, getSiteTheme, getSiteNavigation, getSiteFooter } from '@/lib/data/api';
import SettingsForm from '@/components/admin/SettingsForm';
import AccountRoleForm from '@/components/admin/AccountRoleForm';
import { requireSuperAdminPage } from '@/lib/auth/authorization';
import { createClient } from '@/lib/supabase/server';

export const metadata = {
  title: 'Pengaturan Global & Tema | Admin',
};

export default async function AdminSettingsPage({ searchParams }: {
  searchParams: Promise<{ accountsPage?: string }>;
}) {
  const { userId } = await requireSuperAdminPage();
  const supabase = await createClient();
  const requestedPage = Number((await searchParams).accountsPage ?? 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage < 100000
    ? requestedPage : 1;
  const pageSize = 30;
  const offset = (page - 1) * pageSize;

  const [identity, theme, navigation, footer, accounts] = await Promise.all([
    getSiteIdentity(),
    getSiteTheme(),
    getSiteNavigation(),
    getSiteFooter(),
    supabase.from('profiles').select('id, full_name, role').order('full_name').order('id').range(offset, offset + pageSize),
  ]);

  return (
    <>
      <SettingsForm
        initialIdentity={identity}
        initialTheme={theme}
        initialNavigation={navigation}
        initialFooter={footer}
      />
      <section id="accounts" className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold">Akses akun CMS</h2>
        {accounts.error && <p role="alert">Daftar akun tidak dapat dimuat.</p>}
        {accounts.data?.slice(0, pageSize).map((profile) => (
          <AccountRoleForm key={profile.id} profile={profile} isCurrentUser={profile.id === userId} />
        ))}
        {!accounts.error && accounts.data?.length === 0 && <p>Tidak ada akun pada halaman ini.</p>}
        <nav aria-label="Halaman akun" className="flex gap-4">
          {page > 1 && <Link href={`?accountsPage=${page - 1}#accounts`}>Sebelumnya</Link>}
          {(accounts.data?.length ?? 0) > pageSize && <Link href={`?accountsPage=${page + 1}#accounts`}>Berikutnya</Link>}
        </nav>
      </section>
    </>
  );
}
