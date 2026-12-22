import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPageBySlug, getSiteIdentity } from '@/lib/data/api';
import BlockRenderer from '@/components/blocks/BlockRenderer';
import PageHero from '@/components/public/PageHero';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  const identity = await getSiteIdentity();

  if (!page) {
    return {
      title: 'Halaman Tidak Ditemukan',
    };
  }

  return {
    title: `${page.title} | ${identity.village_name}`,
    description: page.seo_description || `Halaman ${page.title} - ${identity.village_name}`,
    keywords: page.seo_keywords?.split(',') || [],
  };
}

export default async function DynamicPage({ params }: PageProps) {
  const { slug } = await params;

  // Reserved paths shouldn't be handled by dynamic page builder if matched here
  const reservedSlugs = ['admin', 'login', 'berita', 'apbdes', 'umkm', 'galeri', 'pengaduan', 'pemerintahan'];
  if (reservedSlugs.includes(slug)) {
    notFound();
  }

  const page = await getPageBySlug(slug);

  if (!page) {
    notFound();
  }

  return (
    <div>
      <PageHero
        eyebrow="Halaman Resmi Desa"
        title={page.title}
        description={page.seo_description || undefined}
      />

      <div className="relative overflow-hidden py-14 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <BlockRenderer blocks={page.blocks} />
        </div>
      </div>
    </div>
  );
}
