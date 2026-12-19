import type { ProductCategory, StoreProduct } from '../types/product';

export type SpatialCategoryFilter =
  | 'All'
  | 'Telegram Bots'
  | 'Websites'
  | 'Apps'
  | 'Games';

export const SPATIAL_CATEGORY_FILTERS: Array<{
  id: SpatialCategoryFilter;
  label: string;
}> = [
  { id: 'All', label: 'All' },
  { id: 'Telegram Bots', label: 'Telegram Bots' },
  { id: 'Websites', label: 'Websites' },
  { id: 'Apps', label: 'Apps' },
  { id: 'Games', label: 'Games' },
];

export function matchesSpatialFilter(
  product: StoreProduct,
  filter: SpatialCategoryFilter
): boolean {
  if (filter === 'All') return true;
  if (filter === 'Apps') {
    return product.category === 'Mobile Apps' || product.category === 'PC Apps';
  }
  return product.category === filter;
}

/**
 * Honest CTA logic strictly mandated for Waney & Co Store:
 * - Telegram Bots / Websites -> "Open"
 * - Mobile Apps / PC Apps / Games -> "Play"
 */
export function getProductCtaLabel(category: ProductCategory): 'Open' | 'Play' {
  if (category === 'Telegram Bots' || category === 'Websites') {
    return 'Open';
  }
  return 'Play';
}

export function getShortCategoryLabel(category: ProductCategory): string {
  if (category === 'Mobile Apps' || category === 'PC Apps') return category;
  return category;
}

/**
 * Curated fallback aura colors tailored to signature Waney & Co products & categories.
 */
const CATEGORY_AURA_DEFAULTS: Record<ProductCategory, string> = {
  'Telegram Bots': '#38BDF8', // Electric Sky Cyan
  Websites: '#6366F1', // Electric Cobalt Indigo
  'Mobile Apps': '#7C3AED', // Vibrant Violet
  'PC Apps': '#4F46E5', // Deep Cobalt
  Games: '#10B981', // Neon Emerald
};

export function getFallbackAuraColor(product: StoreProduct | null | undefined): string {
  if (!product) return '#4F46E5';
  const titleLower = product.title.toLowerCase();
  if (titleLower.includes('voxify')) return '#C026D3'; // Vibrant violet/magenta
  if (titleLower.includes('testshub') || titleLower.includes('tests hub')) return '#06B6D4'; // Electric cyan
  if (titleLower.includes('block build') || titleLower.includes('blockbuild')) return '#10B981'; // Neon emerald
  return CATEGORY_AURA_DEFAULTS[product.category] ?? '#4F46E5';
}

const extractedColorCache = new Map<string, string>();

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g)
    .toString(16)
    .padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = l * 255;
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    hue2rgb(p, q, h + 1 / 3) * 255,
    hue2rgb(p, q, h) * 255,
    hue2rgb(p, q, h - 1 / 3) * 255,
  ];
}

/**
 * Extracts a vivid, balanced ambient aura color from a product icon URL using an offscreen canvas.
 * Falls back cleanly to curated brand/category colors if cross-origin canvas read is restricted.
 */
export function extractDominantAuraColor(
  product: StoreProduct,
  onColor: (hex: string) => void
): () => void {
  const fallback = getFallbackAuraColor(product);
  const src = product.iconUrl?.trim();
  if (!src) {
    onColor(fallback);
    return () => {};
  }

  const titleLower = product.title.toLowerCase();
  if (
    titleLower.includes('voxify') ||
    titleLower.includes('testshub') ||
    titleLower.includes('block build')
  ) {
    onColor(fallback);
    return () => {};
  }

  const cached = extractedColorCache.get(src);
  if (cached) {
    onColor(cached);
    return () => {};
  }

  let cancelled = false;
  const img = new Image();
  if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
    img.crossOrigin = 'anonymous';
  }
  img.referrerPolicy = 'no-referrer';

  img.onload = () => {
    if (cancelled) return;
    try {
      const size = 24;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        onColor(fallback);
        return;
      }
      ctx.drawImage(img, 0, 0, size, size);
      const { data } = ctx.getImageData(0, 0, size, size);

      let bestWeight = 0;
      let weightedR = 0;
      let weightedG = 0;
      let weightedB = 0;
      let totalWeight = 0;

      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a < 180) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const [, s, l] = rgbToHsl(r, g, b);
        // Ignore pure white / pure black / muddy grays
        if (l < 0.14 || l > 0.9 || s < 0.18) continue;
        const weight = s * (1 - Math.abs(l - 0.52) * 1.4) + 0.1;
        weightedR += r * weight;
        weightedG += g * weight;
        weightedB += b * weight;
        totalWeight += weight;
        if (weight > bestWeight) bestWeight = weight;
      }

      if (totalWeight <= 0.1) {
        extractedColorCache.set(src, fallback);
        onColor(fallback);
        return;
      }

      const [h, s] = rgbToHsl(
        weightedR / totalWeight,
        weightedG / totalWeight,
        weightedB / totalWeight
      );
      // Normalize saturation & lightness so ambient spotlight looks luminous on #050507
      const [nr, ng, nb] = hslToRgb(
        h,
        Math.min(0.88, Math.max(0.62, s)),
        0.56
      );
      const hex = rgbToHex(nr, ng, nb);
      extractedColorCache.set(src, hex);
      onColor(hex);
    } catch {
      extractedColorCache.set(src, fallback);
      onColor(fallback);
    }
  };

  img.onerror = () => {
    if (!cancelled) onColor(fallback);
  };

  img.src = src;
  return () => {
    cancelled = true;
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(79, 70, 229, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(79, 70, 229, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
