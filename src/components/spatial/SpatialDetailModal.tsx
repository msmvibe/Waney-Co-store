import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Maximize2,
  Share2,
  X,
} from 'lucide-react';
import type {
  ProductReview,
  RatingSummary,
  ReviewInput,
  StoreProduct,
} from '../../types/product';
import type { Translations } from '../../i18n/translations';
import {
  HERO_BACKDROP_IMAGE,
  getProductPlatformBadges,
  getSmartAppDownloadUrl,
} from '../../services/productStore';
import {
  getFallbackAuraColor,
  getProductCtaLabel,
  hexToRgba,
} from '../../utils/productAura';
import { AppIcon } from '../AppIcon';
import { RatingsAndReviewsSection } from '../RatingsAndReviewsSection';

interface SpatialDetailModalProps {
  product: StoreProduct | null;
  reviews: ProductReview[];
  ratingSummary: RatingSummary;
  t: Translations;
  onClose: () => void;
  onDeveloperClick: (source: 'official' | 'community') => void;
  onSubmitReview: (input: ReviewInput) => void;
  onTrackAction: (productId: string) => void;
}

export const SpatialDetailModal: React.FC<SpatialDetailModalProps> = ({
  product,
  reviews,
  ratingSummary,
  t,
  onClose,
  onDeveloperClick,
  onSubmitReview,
  onTrackAction,
}) => {
  const [activeShotIndex, setActiveShotIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [copiedToast, setCopiedToast] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const raw =
      product.screenshots && product.screenshots.length > 0
        ? product.screenshots
        : product.screenshotUrl
        ? [product.screenshotUrl]
        : product.previewUrl
        ? [product.previewUrl]
        : [HERO_BACKDROP_IMAGE];
    return raw.filter(Boolean).slice(0, 3);
  }, [product]);

  useEffect(() => {
    setActiveShotIndex(0);
    setFailedImages({});
    setCopiedToast(false);
    setLightboxOpen(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else {
          onClose();
        }
      } else if (galleryImages.length > 1) {
        if (e.key === 'ArrowRight') {
          setActiveShotIndex((prev) => (prev + 1) % galleryImages.length);
        } else if (e.key === 'ArrowLeft') {
          setActiveShotIndex(
            (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
          );
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [product, lightboxOpen, galleryImages.length, onClose]);

  const handleShare = async () => {
    if (!product) return;
    const target = product.actionUrl || window.location.href;
    try {
      await navigator.clipboard?.writeText(target);
    } catch {
      // Fallback silently if clipboard access is blocked
    }
    setCopiedToast(true);
    window.setTimeout(() => setCopiedToast(false), 2400);
  };

  return (
    <AnimatePresence>
      {product && (() => {
        const auraColor = getFallbackAuraColor(product);
        const ctaLabel = getProductCtaLabel(product.category);
        const isOfficial = product.source !== 'community';
        const smartDownloadUrl = getSmartAppDownloadUrl(product.id);
        const platformBadges = getProductPlatformBadges(product);
        const safeShotIdx =
          galleryImages.length > 0 ? activeShotIndex % galleryImages.length : 0;

        return (
          <motion.div
            key="spatial-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="spatial-detail-title"
            className="fixed inset-0 z-[65] flex items-start sm:items-center justify-center overflow-y-auto bg-[#030305]/80 p-3 sm:p-6 backdrop-blur-xl"
          >
            <motion.div
              key={`spatial-detail-panel-${product.id}`}
              initial={{ opacity: 0, scale: 0.94, y: 24, rotateX: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="relative my-auto w-full max-w-4xl max-h-[92vh] overflow-y-auto no-scrollbar rounded-[30px] border bg-[linear-gradient(160deg,rgba(18,19,28,0.92)_0%,rgba(9,10,15,0.96)_100%)] shadow-[0_40px_120px_rgba(0,0,0,0.85)]"
              style={{
                borderColor: hexToRgba(auraColor, 0.35),
                boxShadow: `0 40px 110px -18px rgba(0,0,0,0.92), 0 0 80px -24px ${hexToRgba(
                  auraColor,
                  0.45
                )}, inset 0 1px 0 rgba(255,255,255,0.18)`,
              }}
            >
              {/* Top Ambient Radial Wash */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full opacity-55"
                style={{
                  background: `radial-gradient(circle, ${hexToRgba(
                    auraColor,
                    0.35
                  )} 0%, transparent 70%)`,
                  filter: 'blur(42px)',
                }}
              />

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="sticky top-4 float-right mr-4 mt-4 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] bg-[#0B0C12]/80 text-[#CBD5E1] backdrop-blur-xl transition-colors hover:bg-white/[0.14] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="relative z-10 p-5 sm:p-8 lg:p-10 space-y-8">
                {/* Modal Hero Row: Icon + Title + CTA */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pr-8">
                  <div className="flex items-start sm:items-center gap-4 sm:gap-5 min-w-0">
                    <div
                      className="rounded-[24px] p-1 shrink-0"
                      style={{
                        background: `linear-gradient(145deg, rgba(255,255,255,0.22), ${hexToRgba(
                          auraColor,
                          0.32
                        )})`,
                        boxShadow: `0 16px 38px -12px ${hexToRgba(
                          auraColor,
                          0.55
                        )}`,
                      }}
                    >
                      <AppIcon
                        src={product.iconUrl}
                        alt={product.title}
                        category={product.category}
                        className="h-20 w-20 sm:h-24 sm:w-24 rounded-[20px] border-0 bg-[#12131A] shadow-none"
                      />
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#94A3B8]">
                        <span>{product.category}</span>
                        <span aria-hidden="true" className="text-white/25">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onDeveloperClick(isOfficial ? 'official' : 'community');
                          }}
                          className="inline-flex items-center gap-1 text-[#E2E8F0] hover:text-white transition-colors"
                        >
                          <BadgeCheck
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: isOfficial ? '#818CF8' : '#34D399' }}
                            aria-hidden="true"
                          />
                          <span>
                            {product.authorName ||
                              (isOfficial ? 'Waney & Co' : 'Community Dev')}
                          </span>
                        </button>
                      </div>

                      <h1
                        id="spatial-detail-title"
                        className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC] leading-tight"
                      >
                        {product.title}
                      </h1>

                      {product.platform && (
                        <p className="text-xs text-[#94A3B8]">
                          {product.platform}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Primary CTA Row */}
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={smartDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onTrackAction(product.id)}
                    className="spatial-cta-primary inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-8 text-sm font-semibold text-white transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/[0.12] bg-white/[0.04] px-5 text-sm font-medium text-[#E2E8F0] transition-colors hover:bg-white/[0.09] hover:text-white"
                  >
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t.shareButton}</span>
                  </button>

                  {copiedToast && (
                    <span
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.linkCopied}</span>
                    </span>
                  )}

                  {platformBadges.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                      {platformBadges.map((badge) => (
                        <a
                          key={badge.os}
                          href={badge.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onTrackAction(product.id)}
                          className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] transition-colors hover:border-white/25 hover:text-white"
                        >
                          {badge.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3D Depth Screenshot Gallery */}
                {galleryImages.length > 0 && (
                  <section aria-label={t.screenshotsHeading} className="space-y-4">
                    <div className="perspective-stage relative flex h-[220px] sm:h-[320px] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07080C]/80">
                      {galleryImages.map((imgUrl, idx) => {
                        let offset = idx - safeShotIdx;
                        if (galleryImages.length > 2) {
                          if (offset > galleryImages.length / 2)
                            offset -= galleryImages.length;
                          if (offset < -galleryImages.length / 2)
                            offset += galleryImages.length;
                        }
                        const isCenter = offset === 0;
                        const isBroken = failedImages[idx];

                        return (
                          <motion.button
                            key={`${imgUrl.slice(0, 24)}-${idx}`}
                            type="button"
                            onClick={() => {
                              if (isCenter) {
                                if (!isBroken) setLightboxOpen(true);
                              } else {
                                setActiveShotIndex(idx);
                              }
                            }}
                            animate={{
                              x:
                                offset *
                                (typeof window !== 'undefined' &&
                                window.innerWidth < 640
                                  ? 155
                                  : 270),
                              scale: isCenter ? 1 : 0.82,
                              rotateY: offset === 0 ? 0 : offset < 0 ? 22 : -22,
                              z: isCenter ? 30 : -45,
                              opacity: isCenter ? 1 : Math.abs(offset) === 1 ? 0.45 : 0,
                            }}
                            transition={{
                              type: 'spring',
                              stiffness: 260,
                              damping: 26,
                            }}
                            style={{
                              zIndex: isCenter ? 20 : 10,
                              transformStyle: 'preserve-3d',
                            }}
                            className="group absolute aspect-[16/10] h-[82%] max-w-[82%] overflow-hidden rounded-2xl border border-white/[0.14] bg-[#0E1018] shadow-[0_24px_60px_rgba(0,0,0,0.8)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
                          >
                            {!isBroken ? (
                              <>
                                <img
                                  src={imgUrl}
                                  alt={`${product.title} screenshot ${idx + 1}`}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setFailedImages((prev) => ({
                                      ...prev,
                                      [idx]: true,
                                    }))
                                  }
                                  className="h-full w-full object-cover"
                                />
                                {isCenter && (
                                  <span className="pointer-events-none absolute bottom-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100">
                                    <Maximize2 className="h-3.5 w-3.5" />
                                  </span>
                                )}
                              </>
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-[#94A3B8]">
                                <AppIcon
                                  src={product.iconUrl}
                                  alt={product.title}
                                  category={product.category}
                                  className="h-14 w-14 rounded-2xl border-0"
                                />
                                <span className="text-xs font-medium">
                                  {product.title}
                                </span>
                              </div>
                            )}
                          </motion.button>
                        );
                      })}

                      {galleryImages.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveShotIndex(
                                (prev) =>
                                  (prev - 1 + galleryImages.length) %
                                  galleryImages.length
                              )
                            }
                            aria-label="Previous screenshot"
                            className="absolute left-3 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.14] bg-black/55 text-white backdrop-blur-lg transition-colors hover:bg-black/80"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveShotIndex(
                                (prev) => (prev + 1) % galleryImages.length
                              )
                            }
                            aria-label="Next screenshot"
                            className="absolute right-3 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.14] bg-black/55 text-white backdrop-blur-lg transition-colors hover:bg-black/80"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>

                    {galleryImages.length > 1 && (
                      <div className="flex items-center justify-center gap-1.5">
                        {galleryImages.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            aria-label={`Screenshot ${idx + 1}`}
                            onClick={() => setActiveShotIndex(idx)}
                            className={`h-1.5 rounded-full transition-all ${
                              idx === safeShotIdx
                                ? 'w-7 bg-[#7C3AED]'
                                : 'w-1.5 bg-white/25 hover:bg-white/50'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* Full Description, Key Features & Requirements */}
                {product.description && (
                  <section className="space-y-4 border-t border-white/[0.08] pt-6">
                    <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                      {t.aboutApp}
                    </h2>
                    <p className="text-[15px] leading-relaxed text-[#CBD5E1] whitespace-pre-line">
                      {product.description}
                    </p>
                  </section>
                )}

                {product.features && product.features.length > 0 && (
                  <section className="space-y-3">
                    <h3 className="text-sm font-semibold text-[#F8FAFC]">
                      {t.keyFeatures}
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {product.features.map((feat, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm text-[#CBD5E1]"
                        >
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#818CF8]"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {product.requirements && (
                  <div className="flex items-start gap-3 border-t border-white/[0.08] pt-5 text-xs text-[#94A3B8]">
                    <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[#818CF8]" />
                    <div>
                      <span className="block font-medium text-[#E2E8F0]">
                        {t.systemRequirements}
                      </span>
                      <span className="mt-0.5 block">{product.requirements}</span>
                    </div>
                  </div>
                )}

                {/* Reviews Section (Obsidian Styled) */}
                <RatingsAndReviewsSection
                  productId={product.id}
                  reviews={reviews}
                  summary={ratingSummary}
                  t={t}
                  onSubmitReview={onSubmitReview}
                />
              </div>
            </motion.div>

            {/* Lightbox Viewer */}
            {lightboxOpen && galleryImages[safeShotIdx] && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxOpen(false);
                }}
                className="fixed inset-0 z-[80] flex items-center justify-center bg-black/92 p-4 backdrop-blur-2xl"
              >
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close fullscreen preview"
                  className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
                >
                  <X className="h-5 w-5" />
                </button>
                <img
                  src={galleryImages[safeShotIdx]}
                  alt={product.title}
                  referrerPolicy="no-referrer"
                  onClick={(e) => e.stopPropagation()}
                  className="max-h-[86vh] max-w-full rounded-2xl object-contain shadow-2xl"
                />
              </div>
            )}
          </motion.div>
        );
      })()}
    </AnimatePresence>
  );
};
