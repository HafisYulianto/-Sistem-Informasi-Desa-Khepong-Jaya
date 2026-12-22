import { getSiteIdentity, getSiteTheme, getSiteNavigation, getSiteFooter } from '@/lib/data/api';
import SettingsForm from '@/components/admin/SettingsForm';
import { requireSuperAdminPage } from '@/lib/auth/authorization';

export const metadata = {
  title: 'Pengaturan Global & Tema | Admin',
};

export default async function AdminSettingsPage() {
  await requireSuperAdminPage();

  const [identity, theme, navigation, footer] = await Promise.all([
    getSiteIdentity(),
    getSiteTheme(),
    getSiteNavigation(),
    getSiteFooter(),
  ]);

  return (
    <SettingsForm
      initialIdentity={identity}
      initialTheme={theme}
      initialNavigation={navigation}
      initialFooter={footer}
    />
  );
}
