import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowUpRight, BadgeCheck, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import type { StoreProduct } from '../../types/product';
import { getSmartAppDownloadUrl } from '../../services/productStore';
import {
  getFallbackAuraColor,
  getProductCtaLabel,
  hexToRgba,
} from '../../utils/productAura';
import { AppIcon } from '../AppIcon';

interface SpatialArchCarouselProps {
  products: StoreProduct[];
  onActiveProductChange: (product: StoreProduct | null) => void;
  onHoverProduct: (product: StoreProduct | null) => void;
  onSelectProduct: (product: StoreProduct) => void;
  onTrackAction: (productId: string) => void;
  onResetFilter?: () => void;
}

interface ActiveTiltCardProps {
  product: StoreProduct;
  auraColor: string;
  isActive: boolean;
  onOpenDetail: () => void;
  onTrackAction: (productId: string) => void;
}

const ActiveTiltCard: React.FC<ActiveTiltCardProps> = ({
  product,
  auraColor,
  isActive,
  onOpenDetail,
  onTrackAction,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);

  const springX = useSpring(pointerX, { stiffness: 220, damping: 24 });
  const springY = useSpring(pointerY, { stiffness: 220, damping: 24 });

  const tiltY = useTransform(springX, [0, 1], [-10, 10]);
  const tiltX = useTransform(springY, [0, 1], [8, -8]);

  const [sheenPos, setSheenPos] = useState({ x: 50, y: 20, visible: false });
  const [previewBroken, setPreviewBroken] = useState(false);

  const ctaLabel = getProductCtaLabel(product.category);
  const isOfficial = product.source !== 'community';
  const smartDownloadUrl = getSmartAppDownloadUrl(product.id);
  const previewSrc =
    product.screenshots?.[0] || product.screenshotUrl || product.previewUrl || '';

  useEffect(() => {
    setPreviewBroken(false);
  }, [product.id, previewSrc]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isActive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    pointerX.set(px);
    pointerY.set(py);
    setSheenPos({ x: px * 100, y: py * 100, visible: true });
  };

  const handleMouseLeave = () => {
    pointerX.set(0.5);
    pointerY.set(0.5);
    setSheenPos((prev) => ({ ...prev, visible: false }));
  };

  const activeBorderColor = isActive ? '#D3CBBD' : '#E2DDD2';
  const activeShadow = isActive
    ? '0 14px 36px -10px rgba(28, 25, 23, 0.12)'
    : '0 10px 30px -10px rgba(28, 25, 23, 0.08)';

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX: isActive ? tiltX : 0,
        rotateY: isActive ? tiltY : 0,
        transformStyle: 'preserve-3d',
        borderColor: activeBorderColor,
        boxShadow: activeShadow,
      }}
      onClick={onOpenDetail}
      role="button"
      tabIndex={isActive ? 0 : -1}
      onKeyDown={(e) => {
        if (!isActive) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDetail();
        }
      }}
      aria-label={`${product.title} — ${product.category}`}
      className="group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[28px] border bg-[#FBF9F5] hover:border-[#D3CBBD] p-5 sm:p-6 transition-[border-color,box-shadow] duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/35"
    >
      {/* Subtle Top Product Preview Horizon Wash */}
      {previewSrc && !previewBroken && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden">
          <img
            src={previewSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setPreviewBroken(true)}
            className="h-full w-full object-cover opacity-[0.14] scale-105 transition-transform duration-700 group-hover:scale-110"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(251,249,245,0.22) 0%, rgba(251,249,245,0.88) 78%, #FBF9F5 100%)',
            }}
          />
        </div>
      )}

      {/* Top Content: Icon + Reflection */}
      <div className="relative z-10 flex flex-col items-center pt-5 sm:pt-7">
        <div className="relative flex flex-col items-center">
          <div
            className="relative rounded-[26px] border border-[#E2DDD2] bg-[#F4F1EA] p-1 transition-transform duration-300 group-hover:scale-[1.03] shadow-[0_8px_20px_-10px_rgba(28,25,23,0.12)]"
          >
            <AppIcon
              src={product.iconUrl}
              alt={product.title}
              category={product.category}
              className="h-24 w-24 sm:h-28 sm:w-28 rounded-[22px] border-0 bg-[#FBF9F5] shadow-none"
            />
          </div>

          {/* Subtle Reflection Below Icon */}
          <div
            aria-hidden="true"
            className="icon-reflection-mask pointer-events-none mt-1 h-9 w-24 sm:w-28 overflow-hidden rounded-[22px] -scale-y-100 opacity-20"
          >
            <AppIcon
              src={product.iconUrl}
              alt=""
              category={product.category}
              className="h-24 w-24 sm:h-28 sm:w-28 rounded-[22px] border-0 bg-[#FBF9F5] shadow-none"
            />
          </div>
        </div>
      </div>

      {/* Bottom Clean Metadata + Honest CTA */}
      <div className="relative z-10 mt-auto flex flex-col items-center gap-4 text-center">
        <div className="w-full space-y-1.5">
          {/* Category + Verified badge */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#78716C]">
            <span className="truncate">{product.category}</span>
            <span aria-hidden="true" className="text-[#D3CBBD]">
              ·
            </span>
            <span
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                isOfficial
                  ? 'border-[#E8CFC5] bg-[#F5EBE6] text-[#C25934]'
                  : 'border-[#E2DDD2] bg-[#EFEBE2] text-[#78716C]'
              }`}
            >
              <BadgeCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{isOfficial ? 'Waney & Co' : 'Community Dev'}</span>
            </span>
          </div>

          <h2 className="font-display text-xl sm:text-[26px] font-semibold tracking-tight text-[#1C1917] leading-tight line-clamp-2 px-1">
            {product.title}
          </h2>
        </div>

        {/* Honest Primary Action Button ("Open" or "Play") */}
        <div className="flex w-full items-center gap-2.5 pt-1">
          <a
            href={smartDownloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.stopPropagation();
              onTrackAction(product.id);
            }}
            className="spatial-cta-primary inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl px-6 text-sm font-semibold text-[#FBF9F5] transition-colors active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/40"
          >
            <span>{ctaLabel}</span>
            <ArrowUpRight className="h-4 w-4 opacity-95" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail();
            }}
            aria-label={`Inspect ${product.title}`}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#E2DDD2] bg-[#F4F1EA] text-[#78716C] transition-colors hover:border-[#D3CBBD] hover:bg-[#EFEBE2] hover:text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/35"
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export const SpatialArchCarousel: React.FC<SpatialArchCarouselProps> = ({
  products,
  onActiveProductChange,
  onHoverProduct,
  onSelectProduct,
  onTrackAction,
  onResetFilter,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const wheelLockRef = useRef(0);
  const dragStartXRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const count = products.length;
  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [count]);

  const activeProduct = count > 0 ? products[safeIndex] : null;

  useEffect(() => {
    onActiveProductChange(activeProduct);
  }, [activeProduct, onActiveProductChange]);

  const step = useCallback(
    (delta: number) => {
      if (count <= 1) return;
      setActiveIndex((prev) => (prev + delta + count) % count);
    },
    [count]
  );

  // Keyboard navigation (ArrowLeft / ArrowRight)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        step(1);
      } else if (e.key === 'ArrowLeft') {
        step(-1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [step]);

  // Smooth circular offset so the 3D arch wraps seamlessly around center
  const getOffset = (idx: number) => {
    if (count === 0) return 0;
    let diff = idx - safeIndex;
    if (count > 2) {
      if (diff > count / 2) diff -= count;
      if (diff < -count / 2) diff += count;
    }
    return diff;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(dominant) < 18) return;

    const now = Date.now();
    if (now - wheelLockRef.current < 320) return;
    wheelLockRef.current = now;
    step(dominant > 0 ? 1 : -1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    dragStartXRef.current = e.clientX;
    setIsDragging(true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const deltaX = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    setIsDragging(false);
    if (Math.abs(deltaX) > 48) {
      step(deltaX < 0 ? 1 : -1);
    }
  };

  const handlePointerCancel = () => {
    dragStartXRef.current = null;
    setIsDragging(false);
  };

  const visibleIndices = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const off = getOffset(i);
      if (Math.abs(off) <= 2) {
        out.push(i);
      }
    }
    return out;
  }, [count, safeIndex]);

  if (count === 0) {
    return (
      <div className="mx-auto flex min-h-[420px] max-w-lg flex-col items-center justify-center px-6 text-center">
        <div className="glass-obsidian-card w-full rounded-[28px] p-8 sm:p-10 space-y-4">
          <p className="font-display text-xl font-semibold text-[#1C1917]">
            No apps in this realm yet
          </p>
          <p className="text-sm text-[#78716C] leading-relaxed">
            Try switching to another category to explore available apps.
          </p>
          {onResetFilter && (
            <div className="flex items-center justify-center pt-2">
              <button
                type="button"
                onClick={onResetFilter}
                className="spatial-cta-primary h-10 rounded-xl px-6 text-xs font-semibold text-[#FBF9F5] transition-colors"
              >
                Show All
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full select-none">
      {/* 3D Curved Spatial Stage */}
      <div
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerLeave={handlePointerCancel}
        className={`perspective-stage relative mx-auto flex h-[430px] sm:h-[470px] w-full max-w-[1440px] items-center justify-center overflow-visible touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {visibleIndices.map((idx) => {
            const product = products[idx];
            const offset = getOffset(idx);
            const absOffset = Math.abs(offset);
            const isActive = offset === 0;
            const auraColor = getFallbackAuraColor(product);

            // Spatial Arch math: responsive arc spacing across 375px mobile to 2560px desktop
            const primaryStep =
              viewportWidth < 640 ? 185 : viewportWidth < 1024 ? 250 : 325;
            const secondaryStep =
              viewportWidth < 640 ? 310 : viewportWidth < 1024 ? 440 : 575;
            const xOffset =
              offset === 0
                ? 0
                : offset === -1
                ? -primaryStep
                : offset === 1
                ? primaryStep
                : offset < 0
                ? -secondaryStep
                : secondaryStep;
            const rotateY =
              offset === 0 ? 0 : offset === -1 ? 28 : offset === 1 ? -28 : offset < 0 ? 44 : -44;
            const translateZ =
              offset === 0 ? 60 : absOffset === 1 ? -48 : -140;
            const scale =
              offset === 0 ? 1.05 : absOffset === 1 ? 0.88 : 0.72;
            const opacity =
              offset === 0 ? 1 : absOffset === 1 ? 0.68 : 0.28;
            const zIndex = 30 - absOffset * 10;

            return (
              <motion.div
                key={product.id}
                initial={{
                  opacity: 0,
                  scale: 0.78,
                  x: offset > 0 ? primaryStep * 1.45 : -primaryStep * 1.45,
                  rotateY: offset > 0 ? -38 : 38,
                  z: -120,
                }}
                animate={{
                  opacity,
                  scale,
                  x: xOffset,
                  y: absOffset * 18,
                  z: translateZ,
                  rotateY,
                }}
                exit={{
                  opacity: 0,
                  scale: 0.7,
                  z: -180,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 240,
                  damping: 28,
                  mass: 0.85,
                }}
                onMouseEnter={() => onHoverProduct(product)}
                onMouseLeave={() => onHoverProduct(null)}
                style={{
                  zIndex,
                  transformStyle: 'preserve-3d',
                  pointerEvents: absOffset <= 1 ? 'auto' : 'none',
                }}
                className="absolute h-[365px] w-[278px] sm:h-[404px] sm:w-[318px] will-change-transform"
              >
                <ActiveTiltCard
                  product={product}
                  auraColor={auraColor}
                  isActive={isActive}
                  onOpenDetail={() => {
                    if (isActive) {
                      onSelectProduct(product);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  onTrackAction={onTrackAction}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Minimal Floating Spatial Rail Controls */}
      {count > 1 && (
        <div className="relative z-40 mx-auto mt-3 flex max-w-md items-center justify-center gap-4 px-4">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous product"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E2DDD2] bg-[#FBF9F5] text-[#1C1917] shadow-[0_6px_16px_-8px_rgba(28,25,23,0.12)] transition-colors hover:border-[#D3CBBD] hover:bg-[#EFEBE2] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div
            className="flex items-center gap-1.5"
            role="tablist"
            aria-label="Featured products"
          >
            {products.map((item, idx) => {
              const selected = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={item.title}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    selected
                      ? 'w-8 bg-[#C25934]'
                      : 'w-1.5 bg-[#D3CBBD] hover:bg-[#A8A095]'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next product"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E2DDD2] bg-[#FBF9F5] text-[#1C1917] shadow-[0_6px_16px_-8px_rgba(28,25,23,0.12)] transition-colors hover:border-[#D3CBBD] hover:bg-[#EFEBE2] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Subtle Counter Index */}
      <div className="mt-3 text-center text-[11px] font-mono-tabular tracking-widest text-[#78716C]">
        {String(safeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
      </div>
    </div>
  );
};
