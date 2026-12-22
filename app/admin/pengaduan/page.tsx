import { createClient } from '@/lib/supabase/server';
import { requireSuperAdminPage } from '@/lib/auth/authorization';
import ComplaintManager from '@/components/admin/ComplaintManager';

export const metadata = {
  title: 'Kelola Pengaduan Warga | Admin',
};

export default async function AdminPengaduanPage() {
  await requireSuperAdminPage();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('public_complaints')
    .select('id, citizen_name, citizen_nik, citizen_phone, title, description, status, official_response')
    .order('created_at', { ascending: false });

  if (error) throw new Error('Daftar pengaduan tidak dapat dimuat.');

  return <ComplaintManager initialComplaints={data ?? []} />;
}
