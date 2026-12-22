import Image from 'next/image';
import { MessageCircle, Store, Sparkles } from 'lucide-react';
import { getUMKMProducts } from '@/lib/data/api';
import PageHero from '@/components/public/PageHero';

export const metadata = {
  title: 'Potensi & UMKM Desa',
  description: 'Katalog produk unggulan dan usaha mikro warga Desa Khepong Jaya.',
};

export default async function UMKMPage() {
  const products = await getUMKMProducts();

  return (
    <div>
      <PageHero
        eyebrow="Ekonomi Kreatif & Kerakyatan"
        title="Potensi & Produk UMKM Desa Khepong Jaya"
        description="Dukung pertumbuhan ekonomi lokal dengan membeli produk olahan, kerajinan, dan komoditas unggulan karya warga desa kami."
      />

      <div className="relative overflow-hidden py-14 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {products.length === 0 ? (
            <div
              data-reveal="up"
              className="rounded-[2rem] border border-slate-200/70 bg-white p-12 text-center shadow-soft"
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-light text-primary">
                <Store className="h-8 w-8" />
              </div>
              <p className="text-sm text-slate-500">Belum ada produk UMKM yang dipublikasikan.</p>
            </div>
          ) : (
            <div
              data-stagger
              data-stagger-y="26"
              data-stagger-step="0.07"
              className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3"
            >
              {products.map((item) => (
                <div
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card"
                >
                  <div className="relative h-60 w-full overflow-hidden bg-gradient-to-br from-amber-50 via-emerald-50 to-emerald-100">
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
                        <div className="flex h-24 w-24 items-center justify-center rounded-[1.75rem] bg-white/70 text-primary shadow-sm ring-1 ring-primary/10">
                          <Store className="h-12 w-12" />
                        </div>
                      </div>
                    )}
                    <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-800 shadow-sm backdrop-blur-md">
                      {item.category}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-6 p-6 sm:p-7">
                    <div className="space-y-3">
                      <h2 className="font-heading text-xl font-extrabold leading-snug text-slate-900">
                        {item.name}
                      </h2>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Sparkles className="h-3.5 w-3.5 text-accent" />
                        <span>Pemilik:</span>
                        <strong className="text-slate-700">{item.owner_name}</strong>
                      </div>
                      <p className="text-sm leading-relaxed text-slate-600">{item.description}</p>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-5">
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Harga Produk
                        </span>
                        <span className="text-xl font-black text-primary">
                          {Number(item.price) > 0
                            ? `Rp ${Number(item.price).toLocaleString('id-ID')}`
                            : 'Tanya pemilik'}
                        </span>
                      </div>

                      {item.whatsapp_number.replace(/[^0-9]/g, '') ? (
                        <a
                          href={`https://wa.me/${item.whatsapp_number.replace(/[^0-9]/g, '')}?text=Halo%20${encodeURIComponent(item.owner_name)},%20saya%20tertarik%20dengan%20produk%20*${encodeURIComponent(item.name)}*%20yang%20tercantum%20di%20Website%20Resmi%20Desa%20Khepong%20Jaya.%20Apakah%20stok%20tersedia?`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-xs font-extrabold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-md"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>Pesan via WA</span>
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-400">
                          <MessageCircle className="h-4 w-4" />
                          <span>Kontak belum tersedia</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
