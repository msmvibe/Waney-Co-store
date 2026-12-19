import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, BadgeCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { CATEGORY_CONFIG, type StoreProduct } from '../types/product';
import type { Translations } from '../i18n/translations';
import {
  HERO_BACKDROP_IMAGE,
  getProductPlatformBadges,
  getSmartAppDownloadUrl,
} from '../services/productStore';
import { AppIcon } from './AppIcon';

interface HeroSpotlightBannerProps {
  featuredItems: StoreProduct[];
  allProducts: StoreProduct[];
  t: Translations;
  onSelectProduct: (product: StoreProduct) => void;
  onTrackAction: (productId: string) => void;
  onBrowseCategories?: () => void;
}

const AUTO_SLIDE_INTERVAL_MS = 7000;

export const HeroSpotlightBanner: React.FC<HeroSpotlightBannerProps> = ({
  featuredItems,
  allProducts,
  t,
  onSelectProduct,
  onTrackAction,
  onBrowseCategories,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [manualTick, setManualTick] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [welcomeBgFailed, setWelcomeBgFailed] = useState(false);

  // Pull Featured items first; if fewer than 2 are Featured, supplement with latest approved products
  const slides = useMemo(() => {
    const seen = new Set<string>();
    const list: StoreProduct[] = [];

    for (const item of featuredItems) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        list.push(item);
      }
    }

    if (list.length < 2) {
      const latestSorted = [...allProducts].sort((a, b) =>
        (b.createdAt || b.updatedAt).localeCompare(a.createdAt || a.updatedAt)
      );
      for (const item of latestSorted) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          list.push(item);
          if (list.length >= 5) break;
        }
      }
    }

    return list;
  }, [featuredItems, allProducts]);

  const slideCount = slides.length;
  const safeSlideIndex = slideCount > 0 ? currentSlide % slideCount : 0;

  // Clean 7000ms auto-slide timer; pauses on hover and resumes when cursor leaves
  useEffect(() => {
    if (slideCount <= 1 || isHovered) return;

    const timer = window.setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slideCount);
    }, AUTO_SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [slideCount, isHovered, manualTick]);

  if (slideCount === 0) {
    return (
      <section
        aria-label={t.heroWelcomeTitle}
        className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-6 pb-4"
      >
        <div className="relative overflow-hidden rounded-2xl bg-[#121316] text-white p-6 sm:p-9 lg:p-11">
          {!welcomeBgFailed && (
            <img
              src={HERO_BACKDROP_IMAGE}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setWelcomeBgFailed(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0C0E12]/95 via-[#121316]/88 to-[#121316]/65"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#01875F]/20 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-zinc-300">
                  <BadgeCheck className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
                  <span className="font-semibold text-[#34D399]">
                    {t.heroWelcomeBadge}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>100% {t.freeLabel}</span>
                </div>

                <h1
                  className="text-2xl sm:text-4xl font-semibold tracking-tight text-white leading-[1.14]"
                  style={{ textWrap: 'balance' }}
                >
                  {t.heroWelcomeTitle}
                </h1>

                <p className="text-sm sm:text-[15px] text-zinc-300 leading-relaxed max-w-xl">
                  {t.heroWelcomeSubtitle}
                </p>
              </div>

              {onBrowseCategories && (
                <div>
                  <button
                    type="button"
                    onClick={onBrowseCategories}
                    className="inline-flex items-center justify-center gap-2 h-10 px-6 rounded-full bg-[#01875F] hover:bg-[#019B6D] text-xs sm:text-sm font-semibold text-white whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <span>{t.heroWelcomeCta}</span>
                    <ArrowDown className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="hidden lg:flex lg:col-span-4 items-center justify-end">
              <div className="w-full max-w-[300px] rounded-2xl border border-[#34D399]/30 bg-[#181B20]/90 p-6 shadow-[0_0_45px_rgba(1,135,95,0.2)] flex flex-col items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#01875F] flex items-center justify-center shadow-sm">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-6 h-6 text-white"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4.5 6.5L8.2 17.5L12 9.5L15.8 17.5L19.5 6.5"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-white">
                    Waney &amp; Co Store
                  </p>
                  <p className="text-xs text-zinc-400">
                    Mobile · PC · Games · Web · Bots
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activeProduct = slides[safeSlideIndex];
  const config = CATEGORY_CONFIG[activeProduct.category];
  const activePlatformBadges = getProductPlatformBadges(activeProduct);

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentSlide((prev) => (prev - 1 + slideCount) % slideCount);
    setManualTick((n) => n + 1);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentSlide((prev) => (prev + 1) % slideCount);
    setManualTick((n) => n + 1);
  };

  const handleSelectDot = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    setCurrentSlide(index);
    setManualTick((n) => n + 1);
  };

  return (
    <section
      aria-label={t.newHighlightBadge}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-6 pb-4"
    >
      {/* Single Full-Width Main Hero Spotlight Card */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelectProduct(activeProduct)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectProduct(activeProduct);
          }
        }}
        className="group relative overflow-hidden rounded-2xl bg-[#121316] text-white p-6 sm:p-9 lg:p-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F]"
      >
        {/* Subtle full-bleed background preview + dark gradient scrim */}
        {!failedImages[`bg-${activeProduct.id}`] && (
          <img
            key={`bg-${activeProduct.id}`}
            src={activeProduct.previewUrl || HERO_BACKDROP_IMAGE}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedImages((prev) => ({
                ...prev,
                [`bg-${activeProduct.id}`]: true,
              }))
            }
            className="hero-slide-enter pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0C0E12]/95 via-[#121316]/88 to-[#121316]/60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#01875F]/20 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Side: Featured Headline, Tagline, and Action Pills */}
          <div
            key={`content-${activeProduct.id}`}
            className="hero-slide-enter lg:col-span-7 flex flex-col justify-between gap-7"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <AppIcon
                  src={activeProduct.iconUrl}
                  alt={activeProduct.title}
                  category={activeProduct.category}
                  className="w-10 h-10 rounded-xl shrink-0 border border-white/15"
                />
                <div className="flex items-center gap-2 text-xs text-zinc-300 truncate">
                  <span className="font-semibold text-[#34D399]">
                    {t.newHighlightBadge}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProduct.category}</span>
                  {activeProduct.version && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular text-zinc-400">
                        {activeProduct.version}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <h1
                className="text-2xl sm:text-4xl font-semibold tracking-tight text-white leading-[1.14]"
                style={{ textWrap: 'balance' }}
              >
                {activeProduct.title}
              </h1>

              <p className="text-sm sm:text-[15px] text-zinc-300 leading-relaxed max-w-xl">
                {activeProduct.tagline}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectProduct(activeProduct);
                  }}
                  className="inline-flex items-center justify-center h-10 px-6 rounded-full bg-white text-[#121316] hover:bg-zinc-100 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {t.detailsButton}
                </button>

                <a
                  href={getSmartAppDownloadUrl(activeProduct.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTrackAction(activeProduct.id);
                  }}
                  className="inline-flex items-center justify-center h-10 px-6 rounded-full bg-[#01875F] hover:bg-[#019B6D] text-xs sm:text-sm font-semibold text-white whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  {config.actionLabel}
                </a>
              </div>

              {activePlatformBadges.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activePlatformBadges.map((item) => (
                    <a
                      key={item.os}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTrackAction(activeProduct.id);
                      }}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-md border border-white/15 bg-white/[0.06] hover:bg-[#01875F]/25 hover:border-[#34D399]/50 text-[11px] font-medium text-zinc-200 transition-colors"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Side: Tilted Preview Artwork Card */}
          <div
            key={`art-${activeProduct.id}`}
            className="hero-slide-enter lg:col-span-5 flex items-center justify-center lg:justify-end"
          >
            <div className="relative w-full max-w-[380px] aspect-[16/10] rounded-2xl overflow-hidden border border-[#34D399]/35 shadow-[0_0_45px_rgba(1,135,95,0.25)] bg-[#1B1D22] transform -rotate-1 group-hover:rotate-0 transition-transform duration-300 ease-out">
              {!failedImages[`card-${activeProduct.id}`] ? (
                <img
                  src={activeProduct.previewUrl || HERO_BACKDROP_IMAGE}
                  alt={activeProduct.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({
                      ...prev,
                      [`card-${activeProduct.id}`]: true,
                    }))
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-[#181A1F]">
                  <AppIcon
                    src={activeProduct.iconUrl}
                    alt={activeProduct.title}
                    category={activeProduct.category}
                    className="w-20 h-20 rounded-2xl"
                  />
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"
              />
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-white/90 truncate">
                  {activeProduct.platform}
                </span>
                <span className="text-[11px] font-mono-tabular text-emerald-300">
                  {activeProduct.version}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Carousel Progress Bars & Prev/Next Controls */}
        {slideCount > 1 && (
          <div className="relative z-20 mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Featured slides"
              className="flex items-center gap-2"
            >
              {slides.map((item, idx) => {
                const selected = idx === safeSlideIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={item.title}
                    onClick={(e) => handleSelectDot(e, idx)}
                    className={`relative h-1.5 rounded-full overflow-hidden transition-all duration-200 ${
                      selected
                        ? 'w-10 bg-white/25'
                        : 'w-2.5 bg-white/30 hover:bg-white/60'
                    }`}
                  >
                    {selected && (
                      <span
                        key={`progress-${safeSlideIndex}-${manualTick}-${item.id}`}
                        style={{
                          animationPlayState: isHovered ? 'paused' : 'running',
                        }}
                        className="hero-progress-fill absolute inset-0 rounded-full bg-[#34D399]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous featured item"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.08] text-white hover:bg-white/[0.16] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next featured item"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.08] text-white hover:bg-white/[0.16] transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
