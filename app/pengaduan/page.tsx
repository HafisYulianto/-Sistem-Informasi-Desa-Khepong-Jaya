import ComplaintSection from '@/components/complaints/ComplaintSection';
import PageHero from '@/components/public/PageHero';

export const metadata = {
  title: 'Layanan Pengaduan & Aspirasi Warga',
  description: 'Saluran resmi penyampaian aspirasi, saran, dan pengaduan warga Desa Khepong Jaya.',
};

export default function PengaduanPage() {
  return (
    <div>
      <PageHero
        eyebrow="Keterbukaan Pelayanan"
        title="Layanan Aspirasi & Pengaduan Warga Desa"
        description="Saluran langsung warga Desa Khepong Jaya untuk menyampaikan saran pembangunan, pengaduan fasilitas umum, dan aspirasi kemasyarakatan."
      />

      <div className="relative overflow-hidden py-14 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ComplaintSection />
        </div>
      </div>
    </div>
  );
}
