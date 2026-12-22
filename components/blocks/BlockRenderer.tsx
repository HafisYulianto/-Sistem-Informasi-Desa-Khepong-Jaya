import Image from 'next/image';
import { Download, FileText, FileQuestion } from 'lucide-react';
import { PageBlock } from '@/lib/types/database';

interface BlockRendererProps {
  blocks: PageBlock[];
}

export default function BlockRenderer({ blocks }: BlockRendererProps) {
  if (!blocks || blocks.length === 0) {
    return (
      <div
        data-reveal="up"
        className="rounded-[2rem] border border-slate-200/70 bg-white p-12 text-center shadow-soft"
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <FileQuestion className="h-7 w-7" />
        </div>
        <p className="text-sm text-slate-500">Halaman ini belum memiliki konten blok.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'rich_text':
            return (
              <div
                key={index}
                data-reveal="up"
                className="prose-desa rounded-[2rem] border border-slate-200/70 bg-white p-6 text-slate-700 shadow-soft sm:p-10"
                dangerouslySetInnerHTML={{ __html: block.content || '' }}
              />
            );

          case 'image_banner':
            return (
              <figure
                key={index}
                data-reveal="scale"
                className="overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white shadow-soft"
              >
                {block.image_url && (
                  <div className="relative h-[300px] w-full sm:h-[460px]">
                    <Image
                      src={block.image_url}
                      alt={block.caption || 'Banner Foto'}
                      fill
                      className="object-cover"
                      sizes="(max-width: 1200px) 100vw, 1200px"
                    />
                  </div>
                )}
                {block.caption && (
                  <figcaption className="border-t border-slate-100 bg-slate-50 p-4 text-center text-sm italic text-slate-500">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );

          case 'split_content': {
            const isImageLeft = block.image_position === 'left';
            return (
              <div
                key={index}
                data-reveal="up"
                className="overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white p-6 shadow-soft sm:p-10"
              >
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-12">
                  <div
                    data-reveal={isImageLeft ? 'right' : 'left'}
                    className={isImageLeft ? 'order-2 lg:order-2' : 'order-2 lg:order-1'}
                  >
                    {block.title && (
                      <h3 className="mb-4 font-heading text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                        {block.title}
                      </h3>
                    )}
                    <p className="whitespace-pre-line text-base leading-relaxed text-slate-600">
                      {block.text}
                    </p>
                  </div>
                  {block.image_url && (
                    <div
                      data-reveal={isImageLeft ? 'left' : 'right'}
                      className={`relative h-72 overflow-hidden rounded-2xl border border-slate-100 shadow-md sm:h-96 ${
                        isImageLeft ? 'order-1 lg:order-1' : 'order-1 lg:order-2'
                      }`}
                    >
                      <Image
                        src={block.image_url}
                        alt={block.title || 'Foto Konten'}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          }

          case 'document_download':
            return (
              <div
                key={index}
                data-reveal="up"
                className="flex flex-col items-start justify-between gap-4 rounded-[2rem] border border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50 p-6 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-md">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="font-heading text-lg font-extrabold text-slate-900">
                      {block.document_name || 'Lampiran Dokumen Resmi'}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {block.file_size ? `Ukuran berkas: ${block.file_size} • ` : ''}Format PDF /
                      Dokumen Resmi Desa
                    </p>
                  </div>
                </div>
                {block.document_url && (
                  <a
                    href={block.document_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-glow"
                  >
                    <Download className="h-4 w-4" />
                    <span>Unduh Berkas</span>
                  </a>
                )}
              </div>
            );

          case 'embed':
            return (
              <div
                key={index}
                data-reveal="up"
                className="overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white p-2 shadow-soft"
              >
                <div className="relative aspect-video w-full overflow-hidden rounded-[1.6rem]">
                  <iframe
                    src={block.embed_url}
                    title="Embedded Content"
                    className="absolute inset-0 h-full w-full"
                    allowFullScreen
                  />
                </div>
              </div>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
