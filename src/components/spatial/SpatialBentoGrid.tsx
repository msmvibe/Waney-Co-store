import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, BadgeCheck } from 'lucide-react';
import type { StoreProduct } from '../../types/product';
import { getSmartAppDownloadUrl } from '../../services/productStore';
import {
  getFallbackAuraColor,
  getProductCtaLabel,
  hexToRgba,
} from '../../utils/productAura';
import { AppIcon } from '../AppIcon';

interface SpatialBentoGridProps {
  products: StoreProduct[];
  onHoverProduct: (product: StoreProduct | null) => void;
  onSelectProduct: (product: StoreProduct) => void;
  onTrackAction: (productId: string) => void;
  onResetFilter?: () => void;
}

export const SpatialBentoGrid: React.FC<SpatialBentoGridProps> = ({
  products,
  onHoverProduct,
  onSelectProduct,
  onTrackAction,
  onResetFilter,
}) => {
  if (products.length === 0) {
    return (
      <div className="mx-auto flex min-h-[340px] max-w-lg flex-col items-center justify-center px-6 text-center">
        <div className="glass-obsidian-card w-full rounded-[28px] p-8 sm:p-10 space-y-4">
          <p className="font-display text-xl font-semibold text-[#F8FAFC]">
            No apps found
          </p>
          <p className="text-sm text-[#94A3B8]">
            Switch category filters or submit your product to Waney &amp; Co Store.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onResetFilter && (
              <button
                type="button"
                onClick={onResetFilter}
                className="h-10 rounded-xl border border-white/[0.14] bg-white/[0.06] px-5 text-xs font-semibold text-white hover:bg-white/[0.12]"
              >
                Show All
              </button>
            )}
            <a
              href="https://t.me/waneyco_devsbot"
              target="_blank"
              rel="noopener noreferrer"
              className="spatial-cta-primary inline-flex h-10 items-center justify-center rounded-xl px-5 text-xs font-semibold text-white"
            >
              + Submit App
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Product catalog"
      className="mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-8 pb-16"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
        {products.map((product, index) => {
          const ctaLabel = getProductCtaLabel(product.category);
          const isOfficial = product.source !== 'community';
          const auraColor = getFallbackAuraColor(product);
          const smartDownloadUrl = getSmartAppDownloadUrl(product.id);
          const previewSrc =
            product.screenshots?.[0] ||
            product.screenshotUrl ||
            product.previewUrl ||
            '';
          const isSpanHero = index === 0 && products.length >= 4;

          return (
            <motion.article
              key={product.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.42,
                delay: Math.min(index * 0.04, 0.28),
                ease: [0.16, 1, 0.3, 1],
              }}
              onMouseEnter={() => onHoverProduct(product)}
              onMouseLeave={() => onHoverProduct(null)}
              role="button"
              tabIndex={0}
              onClick={() => onSelectProduct(product)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectProduct(product);
                }
              }}
              className={`glass-obsidian-card group relative flex flex-col justify-between overflow-hidden rounded-[24px] p-5 transition-all duration-300 hover:-translate-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] ${
                isSpanHero ? 'sm:col-span-2 lg:col-span-2 min-h-[268px]' : 'min-h-[250px]'
              }`}
              style={{
                borderColor: 'rgba(255, 255, 255, 0.11)',
              }}
            >
              {/* Hover Aura Spotlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-12 h-48 w-48 rounded-full opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                  background: `radial-gradient(circle, ${hexToRgba(auraColor, 0.36)} 0%, transparent 70%)`,
                  filter: 'blur(26px)',
                }}
              />

              {/* Subtle Preview Artwork for Wide Bento Hero Card */}
              {isSpanHero && previewSrc && (
                <div className="pointer-events-none absolute inset-y-0 right-0 hidden sm:block w-[52%] overflow-hidden">
                  <img
                    src={previewSrc}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover opacity-35 transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(14,15,22,1) 0%, rgba(14,15,22,0.55) 55%, rgba(14,15,22,0.18) 100%)',
                    }}
                  />
                </div>
              )}

              {/* Top: Icon with subtle reflection */}
              <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="relative flex flex-col items-center">
                  <div
                    className="rounded-[20px] p-0.5 transition-transform duration-300 group-hover:scale-[1.04]"
                    style={{
                      background: `linear-gradient(145deg, rgba(255,255,255,0.2), ${hexToRgba(
                        auraColor,
                        0.26
                      )})`,
                      boxShadow: `0 12px 26px -10px ${hexToRgba(auraColor, 0.5)}`,
                    }}
                  >
                    <AppIcon
                      src={product.iconUrl}
                      alt={product.title}
                      category={product.category}
                      className={`${
                        isSpanHero ? 'h-[76px] w-[76px]' : 'h-16 w-16'
                      } rounded-[18px] border-0 bg-[#12131A] shadow-none`}
                    />
                  </div>
                  <div
                    aria-hidden="true"
                    className="icon-reflection-mask pointer-events-none mt-0.5 h-5 w-16 overflow-hidden rounded-[18px] -scale-y-100 opacity-35 blur-[1px]"
                  >
                    <AppIcon
                      src={product.iconUrl}
                      alt=""
                      category={product.category}
                      className="h-16 w-16 rounded-[18px] border-0 bg-[#12131A] shadow-none"
                    />
                  </div>
                </div>
              </div>

              {/* Bottom: Clean Metadata + Honest CTA */}
              <div className="relative z-10 mt-auto flex flex-col gap-3.5 pt-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#94A3B8]">
                    <span>{product.category}</span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#E2E8F0]">
                      <BadgeCheck
                        className="h-3 w-3 shrink-0"
                        style={{ color: isOfficial ? '#818CF8' : '#34D399' }}
                        aria-hidden="true"
                      />
                      <span>{isOfficial ? 'Waney & Co' : 'Community Dev'}</span>
                    </span>
                  </div>
                  <h3
                    className={`font-display font-semibold tracking-tight text-[#F8FAFC] leading-snug line-clamp-2 ${
                      isSpanHero ? 'text-2xl sm:text-[26px] max-w-sm' : 'text-lg'
                    }`}
                  >
                    {product.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={smartDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTrackAction(product.id);
                    }}
                    className="spatial-cta-primary inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-5 text-xs font-semibold text-white transition-all active:scale-[0.98] whitespace-nowrap"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
};
