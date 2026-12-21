import { createClient } from '@/lib/supabase/server';
import ComplaintManager from '@/components/admin/ComplaintManager';
import { PublicComplaint } from '@/lib/types/database';

export const metadata = {
  title: 'Kelola Pengaduan Warga | Admin',
};

export default async function AdminPengaduanPage() {
  let complaints: PublicComplaint[] = [];

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('public_complaints')
      .select('*')
      .order('created_at', { ascending: false });

    if (data && data.length > 0) {
      complaints = data;
    }
  } catch {
    // Fallback
  }

  return <ComplaintManager initialComplaints={complaints} />;
}
