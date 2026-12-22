import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Eye, ArrowLeft, ExternalLink, Newspaper } from 'lucide-react';
import { getPostBySlug, getSiteIdentity } from '@/lib/data/api';

interface PostDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PostDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  const identity = await getSiteIdentity();

  if (!post) {
    return { title: 'Berita Tidak Ditemukan' };
  }

  return {
    title: `${post.title} | ${identity.village_name}`,
    description: post.content.replace(/<[^>]*>?/gm, '').slice(0, 160),
    openGraph: {
      images: post.thumbnail_url ? [post.thumbnail_url] : [],
    },
  };
}

export default async function PostDetailPage({ params }: PostDetailPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  return (
    <div className="pb-16 sm:pb-24">
      {/* Article Header */}
      <section className="relative overflow-hidden bg-slate-950 pb-16 pt-28 text-white sm:pb-20 sm:pt-36">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950" />
        <div className="absolute inset-0 bg-soft-grid opacity-50" />
        <div className="pointer-events-none absolute -top-24 right-[-6%] h-72 w-72 rounded-full bg-primary/25 blur-3xl" />
        <div className="pointer-events-none absolute bottom-[-8rem] left-[-4%] h-64 w-64 rounded-full bg-accent/15 blur-3xl" />

        <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/berita"
            data-reveal="up"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 backdrop-blur-sm transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Warta Berita</span>
          </Link>

          <div className="mt-8 space-y-5">
            {post.category_name && (
              <span
                data-reveal="up"
                className="inline-block rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-200"
              >
                {post.category_name}
              </span>
            )}
            <h1
              data-heading-reveal
              className="font-heading text-3xl font-black leading-tight tracking-tight text-white sm:text-5xl"
            >
              {post.title}
            </h1>
            <div
              data-reveal="up"
              data-reveal-delay="0.14"
              className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-300"
            >
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-emerald-400" />
                <span>
                  {new Date(post.published_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </span>
              <span className="h-1 w-1 rounded-full bg-slate-500" />
              <span className="flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-emerald-400" />
                <span>{post.views_count} tayangan</span>
              </span>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-primary via-accent to-primary" />
      </section>

      <div className="relative mx-auto -mt-10 max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Featured Image */}
        {post.thumbnail_url ? (
          <div
            data-reveal="scale"
            className="relative h-[280px] w-full overflow-hidden rounded-[2rem] border-4 border-white bg-slate-100 shadow-card sm:h-[420px]"
          >
            <Image
              src={post.thumbnail_url}
              alt={post.title}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 896px) 100vw, 896px"
            />
          </div>
        ) : (
          <div
            data-reveal="scale"
            className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-[2rem] border-4 border-white bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 shadow-card"
          >
            <div className="absolute inset-0 bg-soft-grid opacity-40" />
            <Newspaper className="relative h-16 w-16 text-emerald-300/30" />
          </div>
        )}

        {/* Content Body */}
        <article
          data-reveal="up"
          data-reveal-delay="0.08"
          className="prose-desa mt-8 rounded-[2rem] border border-slate-200/70 bg-white p-6 text-base leading-relaxed text-slate-700 shadow-soft sm:p-10 sm:text-lg"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {/* Extra Gallery Photos if available */}
        {post.gallery_urls && post.gallery_urls.length > 0 && (
          <div className="mt-10 space-y-5">
            <h3
              data-heading-reveal
              className="font-heading text-xl font-black text-slate-900"
            >
              Dokumentasi Foto Tambahan
            </h3>
            <div
              data-stagger
              data-stagger-y="18"
              data-stagger-step="0.06"
              className="grid grid-cols-2 gap-4 sm:grid-cols-3"
            >
              {post.gallery_urls.map((imgUrl, i) => (
                <div
                  key={i}
                  className="relative h-44 overflow-hidden rounded-2xl border border-slate-200/70 shadow-sm"
                >
                  <Image
                    src={imgUrl}
                    alt={`Dokumentasi ${i + 1}`}
                    fill
                    className="object-cover"
                    sizes="33vw"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          data-reveal="up"
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          {post.external_url && (
            <a
              href={post.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-glow transition-all hover:-translate-y-0.5 hover:bg-primary-hover"
            >
              <span>Baca Artikel Asli</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
          <Link
            href="/berita"
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary hover:shadow-glow"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Lihat Berita Lainnya</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
