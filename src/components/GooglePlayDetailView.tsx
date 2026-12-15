import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Maximize2,
  Play,
  Share2,
  Star,
  X,
} from 'lucide-react';
import {
  CATEGORY_CONFIG,
  type ProductReview,
  type RatingSummary,
  type ReviewInput,
  type StoreProduct,
} from '../types/product';
import type { Translations } from '../i18n/translations';
import { HERO_BACKDROP_IMAGE } from '../services/productStore';
import { formatCompactCount } from '../services/analyticsStore';
import { AppIcon } from './AppIcon';
import { RatingsAndReviewsSection } from './RatingsAndReviewsSection';

interface GooglePlayDetailViewProps {
  product: StoreProduct;
  reviews: ProductReview[];
  ratingSummary: RatingSummary;
  t: Translations;
  onBack: () => void;
  onDeveloperClick: (source: 'official' | 'community') => void;
  onSelectCategory: (category: StoreProduct['category']) => void;
  onSubmitReview: (input: ReviewInput) => void;
  onTrackAction: (productId: string) => void;
}

function getSafeVideoSource(rawUrl?: string):
  | { kind: 'embed'; src: string }
  | { kind: 'direct'; src: string }
  | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('data:video/')) {
    return { kind: 'direct', src: trimmed };
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\/+/, '').split('/')[0];
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${id}` };
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${v}` };
      }
      const embedMatch = url.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,20})/);
      if (embedMatch) {
        return { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${embedMatch[1]}` };
      }
      const shortsMatch = url.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{6,20})/);
      if (shortsMatch) {
        return { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${shortsMatch[1]}` };
      }
    }
    if (host === 'vimeo.com') {
      const id = url.pathname.replace(/^\/+/, '').split('/')[0];
      if (/^\d{4,15}$/.test(id)) {
        return { kind: 'embed', src: `https://player.vimeo.com/video/${id}` };
      }
    }

    return { kind: 'direct', src: url.toString() };
  } catch {
    return null;
  }
}

export const GooglePlayDetailView: React.FC<GooglePlayDetailViewProps> = ({
  product,
  reviews,
  ratingSummary,
  t,
  onBack,
  onDeveloperClick,
  onSelectCategory,
  onSubmitReview,
  onTrackAction,
}) => {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [copiedToast, setCopiedToast] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const config = CATEGORY_CONFIG[product.category];

  const galleryImages = useMemo(() => {
    const rawList =
      product.screenshots && product.screenshots.length > 0
        ? product.screenshots
        : product.screenshotUrl
        ? [product.screenshotUrl]
        : product.previewUrl
        ? [product.previewUrl]
        : [HERO_BACKDROP_IMAGE];
    return rawList.filter(Boolean).slice(0, 3);
  }, [product.screenshots, product.screenshotUrl, product.previewUrl]);

  const videoSource = useMemo(
    () => getSafeVideoSource(product.videoUrl),
    [product.videoUrl]
  );

  useEffect(() => {
    setFailedImages({});
    setCopiedToast(false);
    setLightboxIndex(null);
  }, [product.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
        } else {
          onBack();
        }
      } else if (lightboxIndex !== null && galleryImages.length > 1) {
        if (e.key === 'ArrowRight') {
          setLightboxIndex((prev) =>
            prev === null ? null : (prev + 1) % galleryImages.length
          );
        } else if (e.key === 'ArrowLeft') {
          setLightboxIndex((prev) =>
            prev === null
              ? null
              : (prev - 1 + galleryImages.length) % galleryImages.length
          );
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBack, lightboxIndex, galleryImages.length]);

  const handleShare = async () => {
    const shareTarget = product.actionUrl || window.location.href;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareTarget);
      }
    } catch {
      // Fallback gracefully even if clipboard permission is restricted
    }
    setCopiedToast(true);
    window.setTimeout(() => setCopiedToast(false), 2600);
  };

  return (
    <main className="flex-1 mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Subtle Back Button */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-full border border-[#DADCE0] bg-white text-xs font-medium text-[#202124] hover:bg-[#F8F9FA] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.backButton}</span>
        </button>
      </div>

      {/* Top Split Header */}
      <section className="flex flex-col-reverse sm:flex-row items-start justify-between gap-8 sm:gap-12">
        {/* Left Column */}
        <div className="flex-1 min-w-0 space-y-6">
          <div className="space-y-2">
            <h1
              className="text-3xl sm:text-5xl font-semibold text-[#202124] tracking-tight leading-[1.1]"
              style={{ textWrap: 'balance' }}
            >
              {product.title}
            </h1>

            <div className="pt-1 flex items-center flex-wrap gap-x-2 gap-y-1">
              <button
                type="button"
                onClick={() =>
                  onDeveloperClick(
                    product.source === 'community' ? 'community' : 'official'
                  )
                }
                className="text-sm sm:text-base font-medium text-[#01875F] hover:underline underline-offset-4"
              >
                {product.authorName || 'Waney & Co'}
              </button>
              {product.source === 'community' && (
                <>
                  <span aria-hidden="true" className="text-[#BDC1C6]">
                    ·
                  </span>
                  <span className="text-xs font-medium text-[#5F6368]">
                    {t.communityBadge}
                  </span>
                </>
              )}
              <span aria-hidden="true" className="text-[#BDC1C6]">
                ·
              </span>
              <button
                type="button"
                onClick={() => onSelectCategory(product.category)}
                className="text-sm text-[#5F6368] hover:text-[#202124] transition-colors"
              >
                {product.category}
              </button>
            </div>
          </div>

          {/* Clean Metadata Strip with Real-Time Rating Score */}
          <div className="flex items-center flex-wrap gap-x-3 gap-y-1.5 text-xs sm:text-sm text-[#5F6368]">
            {ratingSummary.totalCount > 0 && (
              <>
                <span className="inline-flex items-center gap-1 font-medium text-[#202124] tabular-nums">
                  <span>{ratingSummary.average.toFixed(1)}</span>
                  <Star
                    className="w-3.5 h-3.5 fill-[#01875F] text-[#01875F]"
                    aria-hidden="true"
                  />
                  <span className="text-xs text-[#5F6368] font-normal">
                    ({ratingSummary.totalCount})
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#DADCE0]">
                  |
                </span>
              </>
            )}
            <span className="font-mono-tabular text-[#202124] font-medium">
              {product.version}
            </span>
            <span aria-hidden="true" className="text-[#DADCE0]">
              |
            </span>
            <span>{product.platform}</span>
            <span aria-hidden="true" className="text-[#DADCE0]">
              |
            </span>
            <span className="tabular-nums">
              {config.actionLabel === 'Install'
                ? t.installsCountLabel(
                    formatCompactCount(product.downloadsCount ?? 0)
                  )
                : t.opensCountLabel(
                    formatCompactCount(product.downloadsCount ?? 0)
                  )}
            </span>
            <span aria-hidden="true" className="text-[#DADCE0]">
              |
            </span>
            <span className="font-medium text-[#202124]">{t.freeLabel}</span>
          </div>

          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={product.actionUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onTrackAction(product.id)}
              className="inline-flex items-center justify-center bg-[#01875F] hover:bg-[#017553] rounded-lg px-8 py-2.5 text-sm text-white font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F] focus-visible:ring-offset-2"
            >
              {config.actionLabel}
            </a>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium text-[#01875F] hover:bg-[#E8F5E9]/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F]"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>{t.shareButton}</span>
            </button>

            {copiedToast && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#01875F] bg-[#E8F5E9] px-3 py-1.5 rounded-lg"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.linkCopied}</span>
              </span>
            )}
          </div>
        </div>

        {/* Right Column: Large 140x140 / 180x180 Rounded-3xl App Icon */}
        <div className="shrink-0">
          <div className="w-[140px] h-[140px] sm:w-[180px] sm:h-[180px] rounded-[28px] overflow-hidden bg-white border border-black/[0.06] shadow-[0_8px_28px_rgba(0,0,0,0.1)]">
            <AppIcon
              src={product.iconUrl}
              alt={product.title}
              category={product.category}
              className="w-full h-full rounded-[28px] border-0 shadow-none"
            />
          </div>
        </div>
      </section>

      {/* Horizontal Scrollable Media Gallery (1 Preview Video + up to 3 Screenshots) */}
      <section aria-label={t.screenshotsHeading} className="space-y-4">
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory">
          {videoSource && (
            <div className="relative w-[300px] sm:w-[420px] shrink-0 aspect-[16/10] overflow-hidden rounded-xl border border-[#E8EAED] bg-[#121316] shadow-[0_2px_8px_rgba(0,0,0,0.06)] snap-start">
              {videoSource.kind === 'embed' ? (
                <iframe
                  src={videoSource.src}
                  title={`${product.title} ${t.previewVideoHeading}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : (
                <video
                  src={videoSource.src}
                  poster={galleryImages[0]}
                  controls
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover bg-black"
                />
              )}
              <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                <Play className="w-3 h-3 fill-white" aria-hidden="true" />
                <span>{t.previewVideoHeading}</span>
              </div>
            </div>
          )}

          {galleryImages.map((imgUrl, idx) => {
            const isBroken = failedImages[idx];
            return (
              <button
                key={`${imgUrl.slice(0, 32)}-${idx}`}
                type="button"
                onClick={() => !isBroken && setLightboxIndex(idx)}
                disabled={isBroken}
                aria-label={`${product.title} ${idx + 1}`}
                className="group relative w-[290px] sm:w-[390px] shrink-0 aspect-[16/10] overflow-hidden rounded-xl border border-[#E8EAED] bg-[#F8F9FA] shadow-[0_2px_8px_rgba(0,0,0,0.04)] text-left snap-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F]"
              >
                {!isBroken ? (
                  <>
                    <img
                      src={imgUrl}
                      alt={`${product.title} ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [idx]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </>
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center gap-2 bg-[#F8F9FA]">
                    <AppIcon
                      src={product.iconUrl}
                      alt={product.title}
                      category={product.category}
                      className="w-14 h-14 rounded-2xl"
                    />
                    <span className="text-xs font-medium text-[#5F6368]">
                      {product.title}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Screenshot Lightbox Viewer */}
      {lightboxIndex !== null && galleryImages[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.title} ${lightboxIndex + 1}`}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label={t.closeLightboxAria}
            className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (lightboxIndex - 1 + galleryImages.length) % galleryImages.length
                  );
                }}
                aria-label="Previous screenshot"
                className="absolute left-3 sm:left-6 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % galleryImages.length);
                }}
                aria-label="Next screenshot"
                className="absolute right-3 sm:right-6 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full max-h-[85vh] flex flex-col items-center gap-3"
          >
            <img
              src={galleryImages[lightboxIndex]}
              alt={`${product.title} ${lightboxIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-h-[80vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
            />
            {galleryImages.length > 1 && (
              <span className="text-xs font-mono-tabular text-white/75">
                {lightboxIndex + 1} / {galleryImages.length}
              </span>
            )}
          </div>
        </div>
      )}

      {/* About This App Section */}
      <section
        aria-labelledby="about-app-heading"
        className="pt-4 border-t border-[#E8EAED] space-y-6 max-w-3xl"
      >
        <div className="space-y-3">
          <h2
            id="about-app-heading"
            className="text-lg sm:text-xl font-semibold text-[#202124]"
          >
            {t.aboutApp}
          </h2>
          <p className="text-[15px] text-[#5F6368] leading-relaxed">
            {product.description}
          </p>
        </div>

        {product.features.length > 0 && (
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-semibold text-[#202124]">
              {t.keyFeatures}
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {product.features.map((feature, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 text-sm text-[#5F6368] leading-snug"
                >
                  <Check
                    className="w-4 h-4 text-[#01875F] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-4 border-t border-[#E8EAED] flex items-start gap-3 text-xs text-[#5F6368]">
          <Cpu className="w-4 h-4 text-[#5F6368] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="block text-[#202124] font-medium">
              {t.systemRequirements}
            </span>
            <span className="mt-0.5 block">{product.requirements}</span>
          </div>
        </div>
      </section>

      {/* Google Play Ratings & Reviews Section */}
      <RatingsAndReviewsSection
        productId={product.id}
        reviews={reviews}
        summary={ratingSummary}
        t={t}
        onSubmitReview={onSubmitReview}
      />
    </main>
  );
};
