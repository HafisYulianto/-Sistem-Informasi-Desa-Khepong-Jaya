'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles } from 'lucide-react';
import { resolveHeroSlideImage } from '@/lib/utils/images';
import {
  gsap,
  useGsap,
  MOTION_QUERY,
  afterSplash,
  makeContextSafe,
} from '@/lib/motion/gsap';

interface Slide {
  title: string;
  subtitle: string;
  bg_image: string;
  bg_position?: string;
  cta_text?: string;
  cta_link?: string;
}

interface HeroSliderProps {
  slides: Slide[];
}

export default function HeroSlider({ slides }: HeroSliderProps) {
  const [current, setCurrent] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!slides || slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(interval);
  }, [slides]);

  // Animasi entrance konten slide aktif (kata & tombol muncul bertahap)
  useGsap(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);
        const activeSlide = section.querySelector<HTMLElement>(
          '[data-hero-slide][data-active="true"]'
        );
        const items = activeSlide
          ? gsap.utils.toArray<HTMLElement>('[data-hero-item]', activeSlide)
          : [];
        if (!items.length) return;

        gsap.set(items, { y: 30, autoAlpha: 0 });

        const play = safe(() => {
          gsap.to(items, {
            y: 0,
            autoAlpha: 1,
            duration: 0.95,
            stagger: 0.09,
            delay: 0.04,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
          });
        });

        const stopWaiting = afterSplash(play);
        return () => stopWaiting();
      });
    },
    [current, slides?.length],
    sectionRef
  );

  // Efek parallax saat hero di-scroll keluar dari layar
  useGsap(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);
        const medias = gsap.utils.toArray<HTMLElement>('[data-hero-media]', section);
        const contentWraps = gsap.utils.toArray<HTMLElement>(
          '[data-hero-content-wrap]',
          section
        );
        const controls = gsap.utils.toArray<HTMLElement>('[data-hero-control]', section);

        const play = safe(() => {
          if (medias.length) {
            gsap.to(medias, {
              yPercent: 5,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            });
          }

          if (contentWraps.length) {
            gsap.to(contentWraps, {
              y: -48,
              autoAlpha: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: '65% top',
                scrub: true,
              },
            });
          }

          if (controls.length) {
            gsap.to(controls, {
              autoAlpha: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: '28% top',
                scrub: true,
              },
            });
          }
        });

        const stopWaiting = afterSplash(play);
        return () => stopWaiting();
      });
    },
    [],
    sectionRef
  );

  if (!slides || slides.length === 0) return null;

  const prevSlide = () => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const nextSlide = () => {
    setCurrent((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      ref={sectionRef}
      className="relative h-[100svh] min-h-[640px] w-full overflow-hidden bg-slate-950"
    >
      {slides.map((slide, index) => {
        const isActive = index === current;
        const resolvedMedia = resolveHeroSlideImage(slide, index);
        return (
          <div
            key={index}
            data-hero-slide="true"
            data-active={isActive ? 'true' : 'false'}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
            }`}
          >
            {/* Background */}
            <div className="absolute inset-0 overflow-hidden">
              <div
                data-hero-media="true"
                className="absolute inset-x-0 -top-[7%] h-[114%]"
              >
                <Image
                  src={resolvedMedia.bg_image}
                  alt={slide.title}
                  fill
                  priority={index === 0}
                  className={`object-cover ${isActive ? 'animate-slowZoom' : 'scale-105'}`}
                  style={resolvedMedia.bg_position ? { objectPosition: resolvedMedia.bg_position } : undefined}
                  sizes="100vw"
                />
              </div>
              <div className="absolute inset-0 bg-slate-950/15" />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/40 to-slate-950/10" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-slate-950/20" />
              <div className="absolute inset-0 bg-soft-grid opacity-20" />
            </div>

            {/* Content */}
            <div
              data-hero-content-wrap="true"
              className="absolute inset-0 z-20 flex flex-col justify-center"
            >
              <div className="mx-auto w-full max-w-7xl px-4 pb-24 pt-28 sm:px-6 sm:pb-28 sm:pt-36 lg:px-8">
                <div key={`${current}-${index}`} className="max-w-3xl space-y-6 text-white">
                  <div
                    data-hero-item="true"
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-200 backdrop-blur-md"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>Portal Resmi Desa Khepong Jaya</span>
                  </div>

                  <h1
                    data-hero-item="true"
                    className="font-heading text-4xl font-black leading-[1.06] tracking-tight text-white drop-shadow-lg sm:text-5xl lg:text-6xl xl:text-7xl"
                  >
                    {slide.title}
                  </h1>

                  <p
                    data-hero-item="true"
                    className="max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg"
                  >
                    {slide.subtitle}
                  </p>

                  {slide.cta_text && slide.cta_link && (
                    <div data-hero-item="true" className="flex flex-wrap items-center gap-4 pt-2">
                      <Link
                        href={slide.cta_link}
                        className="group inline-flex items-center gap-2.5 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-white shadow-glow transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary-hover"
                      >
                        <span>{slide.cta_text}</span>
                        <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Controls */}
      {slides.length > 1 && (
        <>
          <div
            data-hero-control="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-32 bg-gradient-to-t from-slate-950/55 to-transparent"
          />

          <button
            data-hero-control="true"
            onClick={prevSlide}
            className="absolute left-4 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white/25 sm:left-6"
            aria-label="Previous Slide"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            data-hero-control="true"
            onClick={nextSlide}
            className="absolute right-4 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white/25 sm:right-6"
            aria-label="Next Slide"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Dots */}
          <div
            data-hero-control="true"
            className="absolute bottom-7 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-slate-950/30 px-3 py-2 backdrop-blur-md sm:left-auto sm:right-8 sm:translate-x-0"
          >
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrent(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === current ? 'w-8 bg-accent' : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>

          {/* Slide counter */}
          <div
            data-hero-control="true"
            className="absolute bottom-7 left-6 z-30 hidden items-center gap-2 text-[11px] font-bold tracking-[0.2em] text-white/70 sm:flex lg:left-8"
          >
            <span className="text-white">{String(current + 1).padStart(2, '0')}</span>
            <span className="h-px w-6 bg-white/30" />
            <span>{String(slides.length).padStart(2, '0')}</span>
          </div>
        </>
      )}
    </section>
  );
}
