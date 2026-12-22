import { Sparkles } from 'lucide-react';

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description?: string;
}

export default function PageHero({ eyebrow, title, description }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-slate-950 text-white">
      {/* Decorative background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950" />
      <div className="absolute inset-0 bg-soft-grid opacity-60" />
      <div
        data-parallax="26"
        className="absolute -top-28 right-[-8%] h-80 w-80 rounded-full bg-primary/25 blur-3xl"
      />
      <div
        data-parallax="-20"
        className="absolute -bottom-36 left-[-6%] h-72 w-72 rounded-full bg-accent/15 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 pt-28 sm:pb-20 sm:pt-36">
        <div className="max-w-3xl space-y-4">
          <div
            data-reveal="up"
            className="inline-flex items-center space-x-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-200 backdrop-blur-md"
          >
            <Sparkles className="w-3.5 h-3.5 text-accent-light" />
            <span>{eyebrow}</span>
          </div>
          <h1
            data-heading-reveal
            className="font-heading text-3xl sm:text-5xl font-black tracking-tight leading-[1.08] text-balance"
          >
            {title}
          </h1>
          {description && (
            <p
              data-reveal="up"
              data-reveal-delay="0.14"
              className="max-w-2xl text-sm sm:text-base leading-relaxed text-slate-300"
            >
              {description}
            </p>
          )}
        </div>
      </div>

      <div
        data-reveal="line"
        data-reveal-delay="0.25"
        className="relative h-1 w-full bg-gradient-to-r from-primary via-accent to-primary"
      />
    </section>
  );
}
