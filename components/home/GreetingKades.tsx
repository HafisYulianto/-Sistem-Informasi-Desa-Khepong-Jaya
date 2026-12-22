import Image from 'next/image';
import { Quote, User, ShieldCheck } from 'lucide-react';

interface GreetingKadesProps {
  content: {
    kades_name?: string;
    kades_position?: string;
    kades_photo?: string;
    greeting_text?: string;
  };
}

export default function GreetingKades({ content }: GreetingKadesProps) {
  return (
    <section className="relative overflow-hidden bg-white py-16 sm:py-24">
      {/* Soft decorative background */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-50/50 via-white to-white" />
      <div
        data-parallax="28"
        className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        data-parallax="-22"
        className="pointer-events-none absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-accent/10 blur-3xl"
      />
      <div className="pointer-events-none absolute inset-0 bg-dots opacity-40" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white/90 shadow-card backdrop-blur-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Foto Kades */}
            <div
              data-reveal="left"
              className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 px-8 py-12 text-center lg:col-span-4 lg:py-16"
            >
              <div className="absolute inset-0 bg-soft-grid opacity-40" />
              <div className="pointer-events-none absolute -top-16 -left-16 h-48 w-48 rounded-full bg-primary/30 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 -right-10 h-48 w-48 rounded-full bg-accent/20 blur-3xl" />

              <div className="relative">
                <div className="absolute -inset-3 rounded-[1.75rem] border border-white/10" />
                <div className="relative mx-auto h-60 w-48 overflow-hidden rounded-[1.5rem] border-4 border-white/15 bg-white/10 shadow-glow sm:h-72 sm:w-56">
                  {content.kades_photo ? (
                    <Image
                      src={content.kades_photo}
                      alt={content.kades_name || 'Kepala Desa'}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 192px, 224px"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-white/10 to-white/5 text-emerald-200/50">
                      <User className="h-24 w-24" />
                    </div>
                  )}
                </div>
              </div>

              <div className="relative mt-7 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">
                  <ShieldCheck className="h-3 w-3" />
                  <span>{content.kades_position || 'Kepala Desa Khepong Jaya'}</span>
                </div>
                <h3 className="pt-2 font-heading text-xl font-black tracking-tight text-white">
                  {content.kades_name || 'Dedek Aris Syahputra'}
                </h3>
              </div>
            </div>

            {/* Greeting Text */}
            <div className="relative flex flex-col justify-center gap-6 px-6 py-10 sm:px-12 sm:py-14 lg:col-span-8 lg:px-16">
              <Quote className="pointer-events-none absolute right-8 top-8 h-20 w-20 text-primary/5" />

              <div
                data-reveal="up"
                className="inline-flex w-fit items-center gap-2 rounded-full bg-primary-light px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary"
              >
                <Quote className="h-3.5 w-3.5" />
                <span>Pesan Kepala Desa</span>
              </div>

              <h2
                data-heading-reveal
                className="max-w-2xl font-heading text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-4xl"
              >
                Bersama Membangun Desa yang Lebih Maju dan Mandiri
              </h2>

              <div
                data-reveal="up"
                data-reveal-delay="0.12"
                className="max-w-2xl space-y-4 text-base leading-relaxed text-slate-600 sm:text-lg"
              >
                <p>
                  {content.greeting_text ||
                    'Assalamu’alaikum Warahmatullahi Wabarakatuh. Selamat datang di portal web resmi Desa Khepong Jaya. Website ini kami bangun sebagai wujud keterbukaan informasi publik dan sarana memajukan potensi desa kita tercinta secara gotong royong.'}
                </p>
              </div>

              <div
                data-reveal="up"
                data-reveal-delay="0.2"
                className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-5 text-xs font-medium text-slate-400"
              >
                <span className="font-semibold text-slate-500">
                  Pemerintahan Desa Khepong Jaya
                </span>
                <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />
                <span>Transparan</span>
                <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />
                <span>Akuntabel</span>
                <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />
                <span>Melayani</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
