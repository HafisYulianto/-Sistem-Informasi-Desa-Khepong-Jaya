import { getPosts, getUMKMProducts, getVillageOfficials, getAPBDesRecords } from '@/lib/data/api';
import AdminDashboard from '@/components/admin/AdminDashboard';

export default async function AdminDashboardPage() {
  const [posts, umkm, officials, apbdes] = await Promise.all([
    getPosts(100),
    getUMKMProducts(),
    getVillageOfficials(),
    getAPBDesRecords(2026),
  ]);

  return (
    <AdminDashboard
      counts={{
        posts: posts.length,
        umkm: umkm.length,
        officials: officials.length,
        apbdes: apbdes.length,
      }}
    />
  );
}
