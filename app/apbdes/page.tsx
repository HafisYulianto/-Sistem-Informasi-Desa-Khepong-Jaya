import { getAPBDesRecords } from '@/lib/data/api';
import APBDesView from '@/components/apbdes/APBDesView';
import PageHero from '@/components/public/PageHero';

export const metadata = {
  title: 'Transparansi APBDes',
  description: 'Informasi keterbukaan Anggaran Pendapatan dan Belanja Desa (APBDes) Khepong Jaya.',
};

export default async function APBDesPage() {
  const records = await getAPBDesRecords(2026);

  return (
    <div>
      <PageHero
        eyebrow="Akuntabilitas Publik"
        title="Transparansi APBDes Tahun Anggaran 2026"
        description="Keterbukaan informasi keuangan desa, alokasi dana transfer pusat, APBD Kabupaten, dan realisasi program pembangunan masyarakat."
      />

      <div className="relative overflow-hidden py-14 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <APBDesView records={records} />
        </div>
      </div>
    </div>
  );
}
