import {
  getHomepageSections,
  getPosts,
  getUMKMProducts,
  getAPBDesRecords,
} from '@/lib/data/api';
import HeroSlider from '@/components/home/HeroSlider';
import GreetingKades from '@/components/home/GreetingKades';
import StatisticsSection from '@/components/home/StatisticsSection';
import HomeFeedSection from '@/components/home/HomeFeedSection';
import PetaWilayah from '@/components/public/PetaWilayah';

export default async function HomePage() {
  const [sections, posts, umkm, apbdes] = await Promise.all([
    getHomepageSections(),
    getPosts(3),
    getUMKMProducts(),
    getAPBDesRecords(2026),
  ]);

  return (
    <div className="flex flex-col">
      {sections.map((section) => {
        switch (section.section_type) {
          case 'hero_slider':
            return (
              <HeroSlider
                key={section.id}
                slides={section.content.slides || []}
              />
            );

          case 'greeting_kades':
            return (
              <GreetingKades
                key={section.id}
                content={section.content}
              />
            );

          case 'statistics':
            return (
              <StatisticsSection
                key={section.id}
                title={section.title}
                subtitle={section.subtitle}
                content={section.content}
              />
            );

          case 'custom_section':
            return (
              <section
                key={section.id}
                className="relative overflow-hidden border-y border-slate-100 bg-white py-16 sm:py-20"
              >
                <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
                <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  {section.title && (
                    <div className="mx-auto mb-10 max-w-2xl text-center">
                      <h2
                        data-heading-reveal
                        className="font-heading text-3xl font-black tracking-tight text-slate-900 sm:text-4xl"
                      >
                        {section.title}
                      </h2>
                      {section.subtitle && (
                        <p
                          data-reveal="up"
                          data-reveal-delay="0.1"
                          className="mt-3 text-sm leading-relaxed text-slate-500 sm:text-base"
                        >
                          {section.subtitle}
                        </p>
                      )}
                      <div
                        data-reveal="line"
                        data-reveal-delay="0.18"
                        className="mx-auto mt-5 h-1 w-16 rounded-full bg-gradient-to-r from-primary to-accent"
                      />
                    </div>
                  )}
                  {section.content?.html && (
                    <div
                      data-reveal="up"
                      className="prose-desa mx-auto max-w-4xl rounded-3xl border border-slate-100 bg-white/80 p-6 text-slate-700 shadow-sm sm:p-10"
                      dangerouslySetInnerHTML={{ __html: section.content.html }}
                    />
                  )}
                </div>
              </section>
            );

          default:
            return null;
        }
      })}

      {/* Latest news feed & UMKM Showcase */}
      <HomeFeedSection posts={posts} umkm={umkm} apbdes={apbdes} />

      {/* Interactive Village Boundary Map */}
      <PetaWilayah />
    </div>
  );
}
