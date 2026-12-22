import Image from 'next/image';
import { Camera } from 'lucide-react';
import { getGalleryAlbums } from '@/lib/data/api';
import PageHero from '@/components/public/PageHero';

export const metadata = {
  title: 'Galeri Foto & Video Kegiatan',
  description: 'Dokumentasi visual kegiatan pemerintahan, gotong royong, dan pembangunan Desa Khepong Jaya.',
};

export default async function GaleriPage() {
  const albums = await getGalleryAlbums();

  return (
    <div>
      <PageHero
        eyebrow="Dokumentasi Desa"
        title="Galeri Kegiatan & Potret Desa"
        description="Kumpulan momen gotong royong, musyawarah desa, pembangunan infrastruktur, dan seni budaya warga."
      />

      <div className="relative overflow-hidden py-14 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {albums.length === 0 ? (
            <div
              data-reveal="up"
              className="rounded-[2rem] border border-slate-200/70 bg-white p-12 text-center shadow-soft"
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-light text-primary">
                <Camera className="h-8 w-8" />
              </div>
              <h2 className="font-heading text-xl font-black text-slate-900">
                Dokumentasi Belum Tersedia
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                Belum ada dokumentasi kegiatan yang dipublikasikan.
              </p>
            </div>
          ) : (
            <div className="space-y-10">
              {albums.map((album) => (
                <div
                  key={album.id}
                  data-reveal="up"
                  className="space-y-6 rounded-[2rem] border border-slate-200/70 bg-white p-6 shadow-soft sm:p-10"
                >
                  <div>
                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-bold text-primary">
                      <Camera className="h-3.5 w-3.5" />
                      <span>Album Dokumentasi</span>
                    </div>
                    <h2 className="font-heading text-2xl font-black text-slate-900">
                      {album.title}
                    </h2>
                    {album.description && (
                      <p className="mt-1 max-w-3xl text-sm text-slate-600">{album.description}</p>
                    )}
                  </div>

                  {/* Photos in Album */}
                  <div
                    data-stagger
                    data-stagger-y="20"
                    data-stagger-step="0.06"
                    className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    {(album.items && album.items.length > 0
                      ? album.items
                      : [{ media_url: album.cover_url, caption: album.title }]
                    ).map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className="group overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
                      >
                        <div className="relative h-56 w-full overflow-hidden">
                          {item.media_url ? (
                            <Image
                              src={item.media_url}
                              alt={item.caption || 'Foto Dokumentasi'}
                              fill
                              className="object-cover transition-transform duration-700 group-hover:scale-105"
                              sizes="(max-width: 768px) 100vw, 33vw"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-300">
                              <Camera className="h-10 w-10" />
                            </div>
                          )}
                        </div>
                        {item.caption && (
                          <div className="bg-white p-4 text-xs font-medium text-slate-600">
                            {item.caption}
                          </div>
                        )}
                      </div>
                    ))}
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
