import Link from 'next/link';
import Image from 'next/image';
import { Calendar, Eye, ArrowRight, ExternalLink, Newspaper } from 'lucide-react';
import { getPosts } from '@/lib/data/api';
import PageHero from '@/components/public/PageHero';

function getSourceLabel(url?: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export const metadata = {
  title: 'Berita & Informasi Terkini',
  description: 'Warta berita, pengumuman, dan agenda kegiatan resmi Desa Khepong Jaya.',
};

export default async function BeritaPage() {
  const posts = await getPosts(30);

  return (
    <div>
      <PageHero
        eyebrow="Kabar Desa"
        title="Berita & Pengumuman Resmi"
        description="Informasi seputar pembangunan, kegiatan warga, dan kebijakan pemerintahan desa."
      />

      <div className="relative overflow-hidden py-14 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {posts.length === 0 ? (
            <div
              data-reveal="up"
              className="rounded-[2rem] border border-slate-200/70 bg-white p-12 text-center shadow-soft"
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-light text-primary">
                <Newspaper className="h-8 w-8" />
              </div>
              <p className="text-sm text-slate-500">Belum ada berita yang dipublikasikan.</p>
            </div>
          ) : (
            <div
              data-stagger
              data-stagger-y="26"
              data-stagger-step="0.07"
              className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3"
            >
              {posts.map((post) => {
                const isExternal = Boolean(post.external_url);
                const href = post.external_url || `/berita/${post.slug}`;
                const sourceLabel = getSourceLabel(post.external_url);
                const linkProps = isExternal
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {};

                return (
                  <article
                    key={post.id}
                    className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card"
                  >
                    <Link
                      href={href}
                      {...linkProps}
                      className="relative block h-56 w-full overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950"
                    >
                      {post.thumbnail_url ? (
                        <Image
                          src={post.thumbnail_url}
                          alt={post.title}
                          fill
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                          sizes="(max-width: 768px) 100vw, 33vw"
                        />
                      ) : (
                        <>
                          <div className="absolute inset-0 bg-soft-grid opacity-40" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Newspaper className="h-14 w-14 text-emerald-300/30 transition-transform duration-300 group-hover:scale-110" />
                          </div>
                        </>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent" />
                      {post.category_name && (
                        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-800 shadow-sm backdrop-blur-md">
                          {post.category_name}
                        </span>
                      )}
                      {sourceLabel && (
                        <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                          <span>{sourceLabel}</span>
                          <ExternalLink className="h-3 w-3 text-emerald-300" />
                        </span>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-primary" />
                            <span>
                              {new Date(post.published_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              })}
                            </span>
                          </span>
                          {!isExternal && (
                            <>
                              <span className="h-1 w-1 rounded-full bg-slate-300" />
                              <span className="flex items-center gap-1.5">
                                <Eye className="h-3.5 w-3.5" />
                                <span>{post.views_count} dibaca</span>
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="font-heading text-lg font-extrabold leading-snug text-slate-900 transition-colors line-clamp-2 group-hover:text-primary">
                          <Link href={href} {...linkProps}>
                            {post.title}
                          </Link>
                        </h2>
                      </div>

                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <Link
                          href={href}
                          {...linkProps}
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-primary transition-colors hover:text-primary-hover"
                        >
                          <span>{isExternal ? 'Baca di Sumber Asli' : 'Baca Selengkapnya'}</span>
                          {isExternal ? (
                            <ExternalLink className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          ) : (
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                          )}
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
