import { getVillageOfficials } from '@/lib/data/api';
import PageHero from '@/components/public/PageHero';
import OrgChart from '@/components/pemerintahan/OrgChart';

export const metadata = {
  title: 'Struktur Organisasi & Perangkat Desa',
  description: 'Pemerintahan Desa Khepong Jaya dan jajaran aparatur pelayan masyarakat.',
};

export default async function PemerintahanPage() {
  const officials = await getVillageOfficials();

  return (
    <div>
      <div data-org-no-print="true">
        <PageHero
          eyebrow="Tata Kelola Desa"
          title="Pemerintah Desa Khepong Jaya"
          description="Jajaran aparatur desa yang berdedikasi melayani kepentingan warga secara profesional, transparan, dan amanah."
        />
      </div>
      <OrgChart officials={officials} />
    </div>
  );
}
