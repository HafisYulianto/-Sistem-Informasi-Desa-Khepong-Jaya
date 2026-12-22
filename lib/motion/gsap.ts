'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type DependencyList,
  type RefObject,
} from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { MOTION_QUERY, SPLASH_EXIT_EVENT, SPLASH_HIDDEN_EVENT } from './events';

export { gsap, ScrollTrigger, SplitText, MOTION_QUERY, SPLASH_HIDDEN_EVENT };

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText);
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type SafeWrapper = <T extends (...args: any[]) => any>(fn: T) => T;

/**
 * Menjalankan setup GSAP di dalam gsap.context sehingga seluruh tween,
 * ScrollTrigger, SplitText, dan matchMedia otomatis dibersihkan saat
 * dependency berubah atau komponen unmount.
 */
export function useGsap(
  setup: () => void,
  deps: DependencyList = [],
  scope?: RefObject<Element | null>
) {
  const setupRef = useRef(setup);
  setupRef.current = setup;

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      setupRef.current();
    }, scope?.current ?? undefined);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Menunda animasi entrance sampai SplashScreen mulai menghilang agar
 * animasi tidak selesai di balik layar splash.
 */
export function afterSplash(callback: () => void, timeoutMs = 2600): () => void {
  if (typeof document === 'undefined') return () => {};

  const splash = document.querySelector('[data-splash-screen]');
  if (!splash) {
    callback();
    return () => {};
  }

  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    window.removeEventListener(SPLASH_EXIT_EVENT, run);
    window.clearTimeout(timer);
    callback();
  };

  const timer = window.setTimeout(run, timeoutMs);
  window.addEventListener(SPLASH_EXIT_EVENT, run);

  return () => {
    done = true;
    window.removeEventListener(SPLASH_EXIT_EVENT, run);
    window.clearTimeout(timer);
  };
}

/**
 * Membungkus fungsi agar animasi yang dibuat secara asynchronous (setelah
 * splash selesai / di dalam callback ScrollTrigger) tetap tercatat oleh
 * context milik gsap.matchMedia.
 */
export function makeContextSafe(
  contextSafe?: (fn: Function) => Function
): SafeWrapper {
  return function safe<T extends (...args: any[]) => any>(fn: T): T {
    return (contextSafe ? contextSafe(fn) : fn) as T;
  };
}

export function finalizeReveal(el: HTMLElement) {
  el.setAttribute('data-revealed', '');
  gsap.set(el, { clearProps: 'transform,opacity,visibility,transformOrigin' });
}

export interface StaggerBatchOptions {
  y?: number;
  x?: number;
  scale?: number;
  duration?: number;
  stagger?: number;
  delay?: number;
  start?: string;
  batchMax?: number;
  interval?: number;
  ease?: string;
}

/**
 * Reveal bertahap per batch (baris demi baris) untuk grid kartu.
 * Item yang sudah masuk viewport dianimasikan berkelompok, sisanya
 * menunggu saat di-scroll.
 */
export function setupStaggerBatch(
  items: HTMLElement[],
  options: StaggerBatchOptions = {},
  safe?: SafeWrapper
) {
  if (!items.length) return;

  const {
    y = 26,
    x = 0,
    scale = 1,
    duration = 0.8,
    stagger = 0.08,
    delay = 0,
    start = 'top 90%',
    batchMax = 6,
    interval = 0.08,
    ease = 'power3.out',
  } = options;

  const fromVars: gsap.TweenVars = { autoAlpha: 0 };
  if (y) fromVars.y = y;
  if (x) fromVars.x = x;
  if (scale !== 1) fromVars.scale = scale;
  gsap.set(items, fromVars);

  const toVars: gsap.TweenVars = {
    autoAlpha: 1,
    duration,
    delay,
    stagger,
    ease,
    overwrite: true,
  };
  if (y) toVars.y = 0;
  if (x) toVars.x = 0;
  if (scale !== 1) toVars.scale = 1;

  const handleEnter = (batch: Element[]) => {
    gsap.to(batch as HTMLElement[], {
      ...toVars,
      onComplete: () => {
        (batch as HTMLElement[]).forEach((el) => finalizeReveal(el));
      },
    });
  };

  ScrollTrigger.batch(items, {
    start,
    once: true,
    interval,
    batchMax,
    onEnter: (safe ? safe(handleEnter) : handleEnter) as any,
  });
}

/* ------------------------------------------------------------------ */
/*  Counter angka (count-up) yang mengikuti format teks aslinya        */
/* ------------------------------------------------------------------ */

interface NumberPattern {
  prefix: string;
  suffix: string;
  decimals: number;
  decimalSeparator: string;
  groupSeparator: string;
}

export interface ParsedDisplayNumber {
  value: number;
  pattern: NumberPattern;
}

export function parseDisplayNumber(text: string): ParsedDisplayNumber | null {
  const normalized = text.replace(/\u00a0/g, ' ');
  const match = normalized.match(/^([\s\S]*?)(-?\d[\d.,]*)([\s\S]*)$/);
  if (!match) return null;

  const raw = match[2].replace(/[.,]+$/, '');
  if (!raw || !/\d/.test(raw)) return null;

  const lastDot = raw.lastIndexOf('.');
  const lastComma = raw.lastIndexOf(',');
  let decimalSeparator = '';
  let groupSeparator = '';

  if (lastDot > -1 && lastComma > -1) {
    decimalSeparator = lastDot > lastComma ? '.' : ',';
    groupSeparator = decimalSeparator === '.' ? ',' : '.';
  } else if (lastDot > -1) {
    if (/^-?\d{1,3}(\.\d{3})+$/.test(raw)) {
      groupSeparator = '.';
    } else {
      decimalSeparator = '.';
    }
  } else if (lastComma > -1) {
    if (/^-?\d{1,3}(,\d{3})+$/.test(raw)) {
      groupSeparator = ',';
    } else {
      decimalSeparator = ',';
    }
  }

  const decimals = decimalSeparator
    ? raw.length - raw.lastIndexOf(decimalSeparator) - 1
    : 0;

  let numeric = raw;
  if (groupSeparator) numeric = numeric.split(groupSeparator).join('');
  if (decimalSeparator) numeric = numeric.replace(decimalSeparator, '.');

  const value = Number(numeric);
  if (!Number.isFinite(value)) return null;

  return {
    value,
    pattern: {
      prefix: match[1] ?? '',
      suffix: match[3] ?? '',
      decimals,
      decimalSeparator,
      groupSeparator,
    },
  };
}

function formatWithPattern(value: number, pattern: NumberPattern): string {
  const fixed = Math.abs(value).toFixed(pattern.decimals);
  const [intRaw, decPart] = fixed.split('.');
  const intPart = pattern.groupSeparator
    ? intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, pattern.groupSeparator)
    : intRaw;
  const sign = value < 0 ? '-' : '';

  return `${pattern.prefix}${sign}${intPart}${
    decPart ? pattern.decimalSeparator + decPart : ''
  }${pattern.suffix}`;
}

export interface CounterOptions {
  trigger?: Element | null;
  start?: string;
  duration?: number;
  delay?: number;
  ease?: string;
  from?: number;
}

/**
 * Menganimasikan angka dari 0 ke nilai akhir dengan mempertahankan format
 * asli elemen (prefix "Rp", suffix "%", pemisah ribuan/desimal).
 */
export function createCounterFromText(
  el: HTMLElement,
  options: CounterOptions = {}
) {
  const original = el.dataset.motionCounterOriginal ?? el.textContent ?? '';
  el.dataset.motionCounterOriginal = original;
  const parsed = parseDisplayNumber(original);
  if (!parsed) return null;

  const state = { value: options.from ?? 0 };
  const render = (value: number) => {
    el.textContent = formatWithPattern(value, parsed.pattern);
  };

  render(state.value);

  const tween = gsap.to(state, {
    value: parsed.value,
    duration: options.duration ?? 1.4,
    delay: options.delay ?? 0,
    ease: options.ease ?? 'power2.out',
    scrollTrigger: {
      trigger: options.trigger ?? el,
      start: options.start ?? 'top 86%',
      once: true,
    },
    onUpdate: () => render(state.value),
    onComplete: () => {
      el.textContent = original;
    },
    onInterrupt: () => {
      el.textContent = original;
    },
  });

  return {
    tween,
    restore: () => {
      el.textContent = original;
    },
  };
}
