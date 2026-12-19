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
  getProductCtaLabel,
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
            className="fixed inset-0 z-[65] flex items-start sm:items-center justify-center overflow-y-auto bg-[#1C1917]/40 p-3 sm:p-6"
          >
            <motion.div
              key={`spatial-detail-panel-${product.id}`}
              initial={{ opacity: 0, scale: 0.94, y: 24, rotateX: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="relative my-auto w-full max-w-4xl max-h-[92vh] overflow-y-auto no-scrollbar rounded-[30px] border border-[#E2DDD2] bg-[#FBF9F5]"
              style={{
                boxShadow: '0 24px 60px -16px rgba(28, 25, 23, 0.2)',
              }}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="sticky top-4 float-right mr-4 mt-4 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E2DDD2] bg-[#F4F1EA] text-[#78716C] transition-colors hover:border-[#D3CBBD] hover:bg-[#EFEBE2] hover:text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/35"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="relative z-10 p-5 sm:p-8 lg:p-10 space-y-8">
                {/* Modal Hero Row: Icon + Title + CTA */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pr-8">
                  <div className="flex items-start sm:items-center gap-4 sm:gap-5 min-w-0">
                    <div className="rounded-[24px] border border-[#E2DDD2] bg-[#F4F1EA] p-1 shrink-0">
                      <AppIcon
                        src={product.iconUrl}
                        alt={product.title}
                        category={product.category}
                        className="h-20 w-20 sm:h-24 sm:w-24 rounded-[20px] border-0 bg-[#FBF9F5] shadow-none"
                      />
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#78716C]">
                        <span>{product.category}</span>
                        <span aria-hidden="true" className="text-[#D3CBBD]">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onDeveloperClick(isOfficial ? 'official' : 'community');
                          }}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-85 ${
                            isOfficial
                              ? 'border-[#E8CFC5] bg-[#F5EBE6] text-[#C25934]'
                              : 'border-[#E2DDD2] bg-[#EFEBE2] text-[#78716C]'
                          }`}
                        >
                          <BadgeCheck
                            className="h-3.5 w-3.5 shrink-0"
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
                        className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#1C1917] leading-tight"
                      >
                        {product.title}
                      </h1>

                      {product.platform && (
                        <p className="text-xs text-[#78716C]">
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
                    className="spatial-cta-primary inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-8 text-sm font-semibold text-[#FBF9F5] transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/40"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#E2DDD2] bg-[#F4F1EA] px-5 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#D3CBBD] hover:bg-[#EFEBE2]"
                  >
                    <Share2 className="h-4 w-4 text-[#1B3B2B]" aria-hidden="true" />
                    <span>{t.shareButton}</span>
                  </button>

                  {copiedToast && (
                    <span
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8CFC5] bg-[#F5EBE6] px-3 py-2 text-xs font-medium text-[#C25934]"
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
                          className="rounded-lg border border-[#E2DDD2] bg-[#F4F1EA] px-2.5 py-1.5 text-[11px] font-medium text-[#1C1917] transition-colors hover:border-[#D3CBBD] hover:bg-[#EFEBE2]"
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
                    <div className="perspective-stage relative flex h-[220px] sm:h-[320px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[#E2DDD2] bg-[#F4F1EA]">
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
                            className="group absolute aspect-[16/10] h-[82%] max-w-[82%] overflow-hidden rounded-2xl border border-[#E2DDD2] bg-[#FBF9F5] shadow-[0_14px_34px_-12px_rgba(28,25,23,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/35"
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
                                  <span className="pointer-events-none absolute bottom-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E2DDD2] bg-[#FBF9F5] text-[#1C1917] opacity-0 transition-opacity group-hover:opacity-100 shadow-sm">
                                    <Maximize2 className="h-3.5 w-3.5" />
                                  </span>
                                )}
                              </>
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-[#78716C]">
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
                            className="absolute left-3 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2DDD2] bg-[#FBF9F5] text-[#1C1917] shadow-sm transition-colors hover:bg-[#EFEBE2]"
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
                            className="absolute right-3 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2DDD2] bg-[#FBF9F5] text-[#1C1917] shadow-sm transition-colors hover:bg-[#EFEBE2]"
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
                                ? 'w-7 bg-[#C25934]'
                                : 'w-1.5 bg-[#D3CBBD] hover:bg-[#A8A095]'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* Full Description, Key Features & Requirements */}
                {product.description && (
                  <section className="space-y-4 border-t border-[#E2DDD2] pt-6">
                    <h2 className="font-display text-lg font-semibold text-[#1C1917]">
                      {t.aboutApp}
                    </h2>
                    <p className="text-[15px] leading-relaxed text-[#78716C] whitespace-pre-line">
                      {product.description}
                    </p>
                  </section>
                )}

                {product.features && product.features.length > 0 && (
                  <section className="space-y-3">
                    <h3 className="text-sm font-semibold text-[#1C1917]">
                      {t.keyFeatures}
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {product.features.map((feat, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm text-[#78716C]"
                        >
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#1B3B2B]"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {product.requirements && (
                  <div className="flex items-start gap-3 border-t border-[#E2DDD2] pt-5 text-xs text-[#78716C]">
                    <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[#1B3B2B]" />
                    <div>
                      <span className="block font-medium text-[#1C1917]">
                        {t.systemRequirements}
                      </span>
                      <span className="mt-0.5 block">{product.requirements}</span>
                    </div>
                  </div>
                )}

                {/* Reviews Section */}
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
                className="fixed inset-0 z-[80] flex items-center justify-center bg-[#1C1917]/88 p-4"
              >
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close fullscreen preview"
                  className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#FBF9F5]/25 bg-[#FBF9F5]/10 text-[#FBF9F5] hover:bg-[#FBF9F5]/20"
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
