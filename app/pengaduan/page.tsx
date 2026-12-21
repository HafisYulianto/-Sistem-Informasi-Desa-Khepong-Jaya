import { createClient } from '@/lib/supabase/server';
import ComplaintSection from '@/components/complaints/ComplaintSection';
import { PublicComplaint } from '@/lib/types/database';

export const metadata = {
  title: 'Layanan Pengaduan & Aspirasi Warga',
  description: 'Saluran resmi penyampaian aspirasi, saran, dan pengaduan warga Desa Khepong Jaya.',
};

export default async function PengaduanPage() {
  let complaints: PublicComplaint[] = [];

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('public_complaints')
      .select('*')
      .eq('is_public', true)
      .order('created_at', { ascending: false });

    if (data && data.length > 0) {
      complaints = data;
    }
  } catch {
    // Fallback complaints
  }

  return (
    <div className="py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="border-b border-slate-200 pb-6">
          <span className="text-xs font-bold text-primary uppercase tracking-widest">
            Keterbukaan Pelayanan
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-800 tracking-tight mt-1">
            Layanan Aspirasi & Pengaduan Warga Desa
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base">
            Saluran langsung warga Desa Khepong Jaya untuk menyampaikan saran pembangunan, pengaduan fasilitas umum, dan aspirasi kemasyarakatan.
          </p>
        </div>

        {/* Complaint Component */}
        <ComplaintSection initialComplaints={complaints} />
      </div>
    </div>
  );
}
