import { Users, Home, MapPin, ShoppingBag, Award, HeartHandshake } from 'lucide-react';

interface StatItem {
  label: string;
  value: string;
  unit: string;
  icon?: string;
}

interface StatisticsSectionProps {
  title?: string | null;
  subtitle?: string | null;
  content: {
    stats?: StatItem[];
  };
}

const iconMap: Record<string, any> = {
  Users,
  Home,
  MapPin,
  ShoppingBag,
  Award,
  HeartHandshake,
};

export default function StatisticsSection({ title, subtitle, content }: StatisticsSectionProps) {
  const stats = content.stats || [];

  return (
    <section className="relative overflow-hidden bg-slate-950 py-20 text-white sm:py-24">
      {/* Decorative background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-950" />
      <div className="absolute inset-0 bg-soft-grid opacity-40" />
      <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-primary/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-1/5 h-96 w-96 rounded-full bg-accent/15 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-14 max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-200 backdrop-blur-sm">
            <Award className="h-3.5 w-3.5" />
            <span>Data Desa</span>
          </div>
          <h2 className="font-heading text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
            {title || 'Kependudukan & Wilayah Desa'}
          </h2>
          {subtitle && (
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {subtitle}
            </p>
          )}
          <div className="mx-auto mt-6 h-1 w-20 rounded-full bg-gradient-to-r from-primary via-emerald-400 to-accent" />
        </div>

        {stats.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-sm text-slate-300 backdrop-blur-sm">
            Data statistik desa belum tersedia.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, index) => {
              const IconComponent = (stat.icon && iconMap[stat.icon]) || Users;
              return (
                <div
                  key={index}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-md transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-400/30 hover:bg-white/[0.09] hover:shadow-glow sm:p-7"
                >
                  <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-primary/20 blur-2xl transition-opacity duration-300 group-hover:opacity-100 sm:opacity-60" />
                  <div className="relative mb-6 flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/30 to-emerald-400/10 text-emerald-300 ring-1 ring-inset ring-white/10 transition-transform duration-300 group-hover:scale-110">
                      <IconComponent className="h-6 w-6" />
                    </div>
                    <span className="font-heading text-xs font-bold tracking-[0.2em] text-white/25">
                      0{index + 1}
                    </span>
                  </div>
                  <div className="relative">
                    <div className="font-heading text-4xl font-black tracking-tight text-white sm:text-5xl">
                      {stat.value}
                    </div>
                    <div className="mt-2 text-sm font-semibold text-slate-200">{stat.label}</div>
                    <div className="mt-1 text-xs font-medium text-emerald-300/80">{stat.unit}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
