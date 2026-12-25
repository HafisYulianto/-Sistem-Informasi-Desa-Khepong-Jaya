'use client';

import { useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  gsap,
  ScrollTrigger,
  useGsap,
  MOTION_QUERY,
  finalizeReveal,
  makeContextSafe,
  setupStaggerBatch,
} from '@/lib/motion/gsap';

const HEADER_SELECTOR = '[data-admin-header]';
const TABS_SELECTOR = '[data-admin-tabs]';
const REVEAL_SELECTOR = '[data-admin-reveal]';
const STAGGER_SELECTOR = '[data-admin-stagger]';
const DYNAMIC_LIST_SELECTOR = '[data-admin-dynamic-list]';
const DYNAMIC_ENTRANCE_SELECTOR =
  '[data-admin-editor], [data-admin-panel], [data-admin-alert]';
const CARD_SELECTOR = '[data-admin-card]';
const CTA_SELECTOR = '[data-admin-cta]';
const HOVER_MEDIA_QUERY = `${MOTION_QUERY} and (hover: hover) and (pointer: fine)`;

type EntranceKind = 'editor' | 'panel' | 'alert';

function resolveEntranceKind(el: HTMLElement): EntranceKind {
  if (el.matches('[data-admin-alert]')) return 'alert';
  if (el.matches('[data-admin-editor]')) return 'editor';
  return 'panel';
}

function isDisabledControl(el: HTMLElement) {
  return (
    (el instanceof HTMLButtonElement && el.disabled) ||
    el.getAttribute('aria-disabled') === 'true'
  );
}

function isHiddenByMotion(el: HTMLElement) {
  const style = window.getComputedStyle(el);
  return style.visibility === 'hidden' || Number.parseFloat(style.opacity) < 0.05;
}

interface AdminPortalMotionProps {
  children: React.ReactNode;
}

/**
 * Koreografi GSAP untuk seluruh halaman panel admin selain dashboard:
 * - Header, tab, kartu, daftar, tabel, dan panel muncul bertahap.
 * - Konten dinamis (form editor, panel tab, notifikasi simpan, item/baris baru)
 *   ikut dianimasikan lewat MutationObserver.
 * - Hover kartu dan tombol aksi memakai GSAP pada perangkat pointer presisi.
 * - Menghormati prefers-reduced-motion: konten langsung tampil tanpa animasi.
 */
export default function AdminPortalMotion({ children }: AdminPortalMotionProps) {
  const pathname = usePathname() || '/admin';
  const rootRef = useRef<HTMLDivElement>(null);

  useGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      // Dashboard (/admin) sudah memiliki koreografi GSAP sendiri.
      if (pathname === '/admin') return;

      const mm = gsap.matchMedia();

      mm.add(MOTION_QUERY, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);
        const cleanups: Array<() => void> = [];

        const animateEntrance = (el: HTMLElement, kind: EntranceKind, delay = 0) => {
          if (kind === 'alert') {
            gsap.fromTo(
              el,
              { y: -10, autoAlpha: 0 },
              {
                y: 0,
                autoAlpha: 1,
                duration: 0.42,
                delay,
                ease: 'power2.out',
                clearProps: 'transform,opacity,visibility',
              }
            );
            return;
          }

          gsap.fromTo(
            el,
            {
              y: kind === 'editor' ? 22 : 18,
              autoAlpha: 0,
              scale: kind === 'editor' ? 0.985 : 1,
            },
            {
              y: 0,
              autoAlpha: 1,
              scale: 1,
              duration: 0.56,
              delay,
              ease: 'power3.out',
              clearProps: 'transform,opacity,visibility',
            }
          );
        };

        const animateListItem = (el: HTMLElement) => {
          gsap.fromTo(
            el,
            { y: 20, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.6,
              ease: 'power3.out',
              onComplete: () => finalizeReveal(el),
            }
          );
        };

        /* 1. Header halaman: judul, deskripsi, lalu tombol aksi */
        gsap.utils.toArray<HTMLElement>(HEADER_SELECTOR, root).forEach((header) => {
          const copyItems = gsap.utils.toArray<HTMLElement>('h1, p', header);
          const actions = gsap.utils.toArray<HTMLElement>('button, a', header);
          const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

          if (copyItems.length) {
            tl.fromTo(
              copyItems,
              { y: 18, autoAlpha: 0 },
              {
                y: 0,
                autoAlpha: 1,
                duration: 0.62,
                stagger: 0.07,
                clearProps: 'transform,opacity,visibility',
              }
            );
          }

          if (actions.length) {
            tl.fromTo(
              actions,
              { y: 12, autoAlpha: 0, scale: 0.92 },
              {
                y: 0,
                autoAlpha: 1,
                scale: 1,
                duration: 0.5,
                stagger: 0.06,
                ease: 'back.out(1.8)',
                clearProps: 'transform,opacity,visibility',
              },
              copyItems.length ? '-=0.38' : 0
            );
          }
        });

        /* 2. Tab pengaturan */
        gsap.utils.toArray<HTMLElement>(TABS_SELECTOR, root).forEach((tabs) => {
          const items = Array.from(tabs.children).filter(
            (child): child is HTMLElement => child instanceof HTMLElement
          );
          if (!items.length) return;

          gsap.fromTo(
            items,
            { y: 12, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.48,
              stagger: 0.06,
              delay: 0.08,
              ease: 'power2.out',
              clearProps: 'transform,opacity,visibility',
            }
          );
        });

        /* 3. Blok konten statis (kartu form, panel, dsb.) saat masuk viewport */
        const revealEls = gsap.utils
          .toArray<HTMLElement>(REVEAL_SELECTOR, root)
          .filter((el) => !el.closest(DYNAMIC_ENTRANCE_SELECTOR));

        if (revealEls.length) {
          gsap.set(revealEls, { y: 24, autoAlpha: 0 });
          ScrollTrigger.batch(revealEls, {
            start: 'top 92%',
            once: true,
            interval: 0.08,
            batchMax: 4,
            onEnter: safe((batch: Element[]) => {
              gsap.to(batch as HTMLElement[], {
                y: 0,
                autoAlpha: 1,
                duration: 0.66,
                stagger: 0.08,
                ease: 'power3.out',
                overwrite: true,
                clearProps: 'transform,opacity,visibility',
              });
            }) as any,
          });
        }

        /* 4. Grid/daftar statis: anak-anak muncul bertahap per batch */
        gsap.utils.toArray<HTMLElement>(STAGGER_SELECTOR, root).forEach((container) => {
          if (container.closest(DYNAMIC_ENTRANCE_SELECTOR)) return;

          const items = Array.from(container.children).filter(
            (child): child is HTMLElement => child instanceof HTMLElement
          );
          if (!items.length) return;

          setupStaggerBatch(
            items,
            {
              y: 22,
              duration: 0.66,
              stagger: 0.07,
              batchMax: 6,
              interval: 0.06,
            },
            safe
          );
        });

        /* 5. Panel yang sudah ada saat halaman pertama dimuat (mis. tab aktif) */
        gsap.utils
          .toArray<HTMLElement>(DYNAMIC_ENTRANCE_SELECTOR, root)
          .forEach((panel) => {
            animateEntrance(panel, resolveEntranceKind(panel), 0.12);
          });

        /* 6. Konten dinamis: editor, panel tab, alert, item/baris baru */
        const handleMutations = safe((mutations: MutationRecord[]) => {
          const pendingEntrances = new Set<HTMLElement>();
          const pendingItems = new Set<HTMLElement>();

          const collectNode = (node: Node, target: Element | null) => {
            if (!(node instanceof HTMLElement) || !root.contains(node)) return;

            if (
              target &&
              (target.matches(DYNAMIC_LIST_SELECTOR) || target.matches(STAGGER_SELECTOR))
            ) {
              pendingItems.add(node);
              return;
            }

            if (node.matches(DYNAMIC_ENTRANCE_SELECTOR)) {
              pendingEntrances.add(node);
              return;
            }

            node
              .querySelectorAll<HTMLElement>(DYNAMIC_ENTRANCE_SELECTOR)
              .forEach((el) => pendingEntrances.add(el));

            node
              .querySelectorAll<HTMLElement>(
                `${DYNAMIC_LIST_SELECTOR} > *, ${STAGGER_SELECTOR} > *`
              )
              .forEach((el) => {
                const entrance = el.closest(DYNAMIC_ENTRANCE_SELECTOR);
                if (entrance && node.contains(entrance)) return;
                pendingItems.add(el);
              });
          };

          mutations.forEach((mutation) => {
            const target = mutation.target instanceof Element ? mutation.target : null;
            mutation.addedNodes.forEach((node) => collectNode(node, target));
          });

          pendingEntrances.forEach((el) => {
            if (!el.isConnected) return;
            animateEntrance(el, resolveEntranceKind(el));
          });

          pendingItems.forEach((el) => {
            if (!el.isConnected) return;
            animateListItem(el);
          });
        });

        const observer = new MutationObserver(handleMutations);
        observer.observe(root, { childList: true, subtree: true });
        cleanups.push(() => observer.disconnect());

        /* 7. Bounce tombol tab saat diklik */
        const handleClick = safe((event: MouseEvent) => {
          const target = event.target instanceof Element ? event.target : null;
          const tabButton = target?.closest<HTMLElement>(`${TABS_SELECTOR} button`);
          if (!tabButton || !root.contains(tabButton) || isDisabledControl(tabButton)) return;

          gsap.fromTo(
            tabButton,
            { scale: 0.94 },
            {
              scale: 1,
              duration: 0.36,
              ease: 'back.out(2.2)',
              overwrite: 'auto',
              clearProps: 'transform',
            }
          );
        });

        root.addEventListener('click', handleClick);
        cleanups.push(() => root.removeEventListener('click', handleClick));

        /* 8. Segarkan posisi ScrollTrigger setelah font & layout stabil */
        let disposed = false;
        const refresh = () => {
          if (!disposed) ScrollTrigger.refresh();
        };
        const rafId = window.requestAnimationFrame(refresh);

        const onLoad = () => refresh();
        if (document.readyState !== 'complete') {
          window.addEventListener('load', onLoad, { once: true });
        }
        if (document.fonts?.ready) {
          document.fonts.ready.then(refresh).catch(() => {});
        }

        cleanups.push(() => {
          disposed = true;
          window.cancelAnimationFrame(rafId);
          window.removeEventListener('load', onLoad);
        });

        return () => {
          cleanups.forEach((cleanup) => cleanup());
        };
      });

      /* Interaksi hover khusus perangkat dengan pointer presisi */
      mm.add(HOVER_MEDIA_QUERY, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);

        const animateCardEnter = (card: HTMLElement) => {
          if (isHiddenByMotion(card)) return;

          gsap.to(card, {
            y: -5,
            duration: 0.32,
            ease: 'power2.out',
            overwrite: 'auto',
          });

          const media = card.querySelector<HTMLElement>('img');
          if (media) {
            gsap.to(media, {
              scale: 1.05,
              duration: 0.55,
              ease: 'power2.out',
              overwrite: 'auto',
            });
          }

          const icon = card.querySelector<HTMLElement>('[data-admin-card-icon]');
          if (icon) {
            gsap.to(icon, {
              scale: 1.08,
              rotate: -4,
              duration: 0.36,
              ease: 'back.out(2)',
              overwrite: 'auto',
            });
          }
        };

        const animateCardLeave = (card: HTMLElement) => {
          gsap.to(card, {
            y: 0,
            duration: 0.38,
            ease: 'power3.out',
            overwrite: 'auto',
          });

          const media = card.querySelector<HTMLElement>('img');
          if (media) {
            gsap.to(media, {
              scale: 1,
              duration: 0.5,
              ease: 'power2.out',
              overwrite: 'auto',
            });
          }

          const icon = card.querySelector<HTMLElement>('[data-admin-card-icon]');
          if (icon) {
            gsap.to(icon, {
              scale: 1,
              rotate: 0,
              duration: 0.4,
              ease: 'power3.out',
              overwrite: 'auto',
            });
          }
        };

        const handlePointerOver = safe((event: PointerEvent) => {
          const target = event.target instanceof Element ? event.target : null;
          if (!target) return;

          const card = target.closest<HTMLElement>(CARD_SELECTOR);
          if (card && root.contains(card)) {
            const enteredCard =
              !(event.relatedTarget instanceof Node) || !card.contains(event.relatedTarget);
            if (enteredCard) animateCardEnter(card);
          }

          const cta = target.closest<HTMLElement>(CTA_SELECTOR);
          if (cta && root.contains(cta)) {
            const enteredCta =
              !(event.relatedTarget instanceof Node) || !cta.contains(event.relatedTarget);
            if (enteredCta && !isDisabledControl(cta) && !isHiddenByMotion(cta)) {
              gsap.to(cta, {
                y: -2,
                scale: 1.02,
                duration: 0.28,
                ease: 'power2.out',
                overwrite: 'auto',
              });
            }
          }
        });

        const handlePointerOut = safe((event: PointerEvent) => {
          const target = event.target instanceof Element ? event.target : null;
          if (!target) return;

          const card = target.closest<HTMLElement>(CARD_SELECTOR);
          if (card && root.contains(card)) {
            const leftCard =
              !(event.relatedTarget instanceof Node) || !card.contains(event.relatedTarget);
            if (leftCard) animateCardLeave(card);
          }

          const cta = target.closest<HTMLElement>(CTA_SELECTOR);
          if (cta && root.contains(cta)) {
            const leftCta =
              !(event.relatedTarget instanceof Node) || !cta.contains(event.relatedTarget);
            if (leftCta) {
              gsap.to(cta, {
                y: 0,
                scale: 1,
                duration: 0.3,
                ease: 'power3.out',
                overwrite: 'auto',
              });
            }
          }
        });

        const handlePointerDown = safe((event: PointerEvent) => {
          const target = event.target instanceof Element ? event.target : null;
          const cta = target?.closest<HTMLElement>(CTA_SELECTOR);
          if (!cta || !root.contains(cta) || isDisabledControl(cta)) return;

          gsap.to(cta, {
            y: 0,
            scale: 0.96,
            duration: 0.12,
            ease: 'power1.out',
            overwrite: 'auto',
          });
        });

        const handlePointerUp = safe((event: PointerEvent) => {
          const target = event.target instanceof Element ? event.target : null;
          const cta = target?.closest<HTMLElement>(CTA_SELECTOR);
          if (!cta || !root.contains(cta) || isDisabledControl(cta)) return;

          gsap.to(cta, {
            y: -2,
            scale: 1.02,
            duration: 0.3,
            ease: 'back.out(2)',
            overwrite: 'auto',
          });
        });

        root.addEventListener('pointerover', handlePointerOver);
        root.addEventListener('pointerout', handlePointerOut);
        root.addEventListener('pointerdown', handlePointerDown);
        root.addEventListener('pointerup', handlePointerUp);
        root.addEventListener('pointercancel', handlePointerUp);

        return () => {
          root.removeEventListener('pointerover', handlePointerOver);
          root.removeEventListener('pointerout', handlePointerOut);
          root.removeEventListener('pointerdown', handlePointerDown);
          root.removeEventListener('pointerup', handlePointerUp);
          root.removeEventListener('pointercancel', handlePointerUp);
        };
      });
    },
    [pathname],
    rootRef
  );

  return (
    <div ref={rootRef} data-admin-motion className="mx-auto max-w-7xl space-y-8">
      {children}
    </div>
  );
}
