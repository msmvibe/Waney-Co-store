import React from 'react';
import { Star } from 'lucide-react';
import { CATEGORY_CONFIG, type StoreProduct } from '../types/product';
import {
  getProductPlatformBadges,
  getSmartAppDownloadUrl,
} from '../services/productStore';
import { AppIcon } from './AppIcon';

interface GooglePlayCardProps {
  product: StoreProduct;
  freeLabel: string;
  ratingAverage?: number;
  onSelect: (product: StoreProduct) => void;
  fullWidth?: boolean;
}

export const GooglePlayCard: React.FC<GooglePlayCardProps> = ({
  product,
  freeLabel,
  ratingAverage,
  onSelect,
  fullWidth = false,
}) => {
  const actionLabel = CATEGORY_CONFIG[product.category]?.actionLabel || 'Install';
  const smartDownloadHref = getSmartAppDownloadUrl(product.id);
  const platformBadges = getProductPlatformBadges(product);

  const trackCardDownload = () => {
    void fetch(`/api/analytics/download/${encodeURIComponent(product.id)}`, {
      method: 'POST',
      keepalive: true,
    }).catch(() => {});
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(product)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(product);
        }
      }}
      className={`${
        fullWidth ? 'w-full' : 'w-[146px] sm:w-[164px] shrink-0'
      } gp-row-card group flex flex-col gap-2.5 rounded-2xl p-2.5 transition-colors duration-150 hover:bg-[#F8F9FA] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F]`}
    >
      <div className="w-full aspect-square">
        <AppIcon
          src={product.iconUrl}
          alt={product.title}
          category={product.category}
          className="w-full h-full rounded-[22px] transition-transform duration-200 group-hover:scale-[1.03]"
        />
      </div>

      <div className="space-y-1 px-0.5 flex-1 flex flex-col justify-between">
        <div className="space-y-0.5">
          <h3 className="text-[14px] font-medium text-[#202124] leading-snug line-clamp-2 group-hover:text-[#01875F] transition-colors">
            {product.title}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-[#5F6368]">
            {typeof ratingAverage === 'number' && ratingAverage > 0 && (
              <>
                <span className="inline-flex items-center gap-0.5 tabular-nums">
                  <span>{ratingAverage.toFixed(1)}</span>
                  <Star
                    className="w-3 h-3 fill-[#5F6368] text-[#5F6368]"
                    aria-hidden="true"
                  />
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="truncate">{freeLabel}</span>
          </div>
        </div>

        <div className="pt-1 space-y-1">
          <a
            href={smartDownloadHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.stopPropagation();
              trackCardDownload();
            }}
            className="inline-flex w-full items-center justify-center h-7 px-2.5 rounded-lg bg-[#E8F5E9] hover:bg-[#01875F] text-[11px] font-semibold text-[#01875F] hover:text-white transition-colors"
          >
            {actionLabel}
          </a>

          {platformBadges.length > 1 && (
            <div className="flex flex-wrap items-center gap-1">
              {platformBadges.map((item) => (
                <a
                  key={item.os}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.stopPropagation();
                    trackCardDownload();
                  }}
                  className="px-1.5 py-0.5 rounded border border-[#E8EAED] bg-white hover:border-[#01875F]/40 hover:text-[#01875F] text-[10px] font-medium text-[#5F6368] transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
