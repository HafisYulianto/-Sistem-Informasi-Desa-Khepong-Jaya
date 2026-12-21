import Link from 'next/link';
import Image from 'next/image';
import {
  Calendar,
  ArrowRight,
  ExternalLink,
  ShoppingBag,
  PieChart,
  Newspaper,
  Store,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { Post, UMKMProduct } from '@/lib/types/database';

function getSourceLabel(url?: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

interface HomeFeedSectionProps {
  posts: Post[];
  umkm: UMKMProduct[];
}

export default function HomeFeedSection({ posts, umkm }: HomeFeedSectionProps) {
  return (
    <section className="relative overflow-hidden bg-[#f7f8f4] py-20 sm:py-24">
      <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-50" />

      <div className="relative mx-auto max-w-7xl space-y-24 px-4 sm:px-6 lg:px-8">
        {/* 1. LATEST NEWS */}
        <div>
          <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-primary-light px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-primary">
                <Newspaper className="h-3.5 w-3.5" />
                <span>Kabar Terkini</span>
              </span>
              <h2 className="mt-4 font-heading text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                Berita &amp; Informasi Desa
              </h2>
            </div>
            <Link
              href="/berita"
              className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:text-primary hover:shadow-md"
            >
              <span>Lihat Semua Berita</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {posts.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Belum ada berita yang dipublikasikan.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
              {posts.slice(0, 3).map((post) => {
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
                      className="relative block h-52 w-full overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950"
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
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                          <Calendar className="h-3.5 w-3.5 text-primary" />
                          <span>
                            {new Date(post.published_at).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <h3 className="font-heading text-lg font-extrabold leading-snug text-slate-900 transition-colors line-clamp-2 group-hover:text-primary">
                          <Link href={href} {...linkProps}>
                            {post.title}
                          </Link>
                        </h3>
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

        {/* 2. CALLOUT BANNER APBDES TRANSPARANSI */}
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 p-8 text-white shadow-card sm:p-12">
          <div className="pointer-events-none absolute inset-0 bg-soft-grid opacity-30" />
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-accent/15 blur-3xl" />
          <PieChart className="pointer-events-none absolute -bottom-8 right-8 hidden h-56 w-56 text-white/[0.05] lg:block" />

          <div className="relative z-10 max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-200 backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Keterbukaan Anggaran Desa</span>
            </div>
            <h2 className="font-heading text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
              Transparansi APBDes Tahun Anggaran 2026
            </h2>
            <p className="max-w-2xl text-base leading-relaxed text-emerald-100/80">
              Rincian Pendapatan, Belanja Pembangunan, dan Pembiayaan APBDes Tahun Anggaran 2026
              dipublikasikan setelah dokumen resmi tersedia.
            </p>
            <div className="pt-2">
              <Link
                href="/apbdes"
                className="group inline-flex items-center gap-2.5 rounded-2xl bg-accent px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-amber-400"
              >
                <span>Buka Rincian &amp; Grafik APBDes</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>

        {/* 3. FEATURED UMKM */}
        <div>
          <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-amber-800">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Produk Lokal Unggulan</span>
              </span>
              <h2 className="mt-4 font-heading text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                Potensi &amp; UMKM Warga Desa
              </h2>
            </div>
            <Link
              href="/umkm"
              className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:text-primary hover:shadow-md"
            >
              <span>Jelajahi Katalog UMKM</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {umkm.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Belum ada produk UMKM yang dipublikasikan.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {umkm.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card"
                >
                  <div className="relative h-56 w-full overflow-hidden bg-gradient-to-br from-amber-50 via-emerald-50 to-emerald-100">
                    {item.images && item.images.length > 0 ? (
                      <Image
                        src={item.images[0]}
                        alt={item.name}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white/70 text-primary shadow-sm ring-1 ring-primary/10">
                          <Store className="h-10 w-10" />
                        </div>
                      </div>
                    )}
                    <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-800 shadow-sm backdrop-blur-md">
                      {item.category}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-5 p-6">
                    <div>
                      <h3 className="font-heading text-lg font-extrabold leading-snug text-slate-900 line-clamp-1">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        Pemilik: <span className="text-slate-700">{item.owner_name}</span>
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-slate-600 line-clamp-2">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Harga
                        </span>
                        <span className="text-base font-black text-primary">
                          {Number(item.price) > 0
                            ? `Rp ${Number(item.price).toLocaleString('id-ID')}`
                            : 'Tanya pemilik'}
                        </span>
                      </div>

                      <a
                        href={`https://wa.me/${item.whatsapp_number.replace(/[^0-9]/g, '')}?text=Halo%20${encodeURIComponent(item.owner_name)},%20saya%20tertarik%20dengan%20produk%20${encodeURIComponent(item.name)}%20di%20Website%20Desa%20Khepong%20Jaya.`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-md"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        <span>Pesan via WA</span>
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
