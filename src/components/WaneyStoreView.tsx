import React, { useMemo, useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import {
  ORDERED_CATEGORIES,
  type NavTab,
  type RatingSummary,
  type StoreProduct,
} from '../types/product';
import type { Translations } from '../i18n/translations';
import { GooglePlayCard } from './GooglePlayCard';

interface WaneyStoreViewProps {
  products: StoreProduct[];
  ratingSummaries: Record<string, RatingSummary>;
  t: Translations;
  onSelectProduct: (product: StoreProduct) => void;
}

export const WaneyStoreView: React.FC<WaneyStoreViewProps> = ({
  products,
  ratingSummaries,
  t,
  onSelectProduct,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<NavTab>('All');

  const officialProducts = useMemo(
    () => products.filter((p) => p.source !== 'community'),
    [products]
  );

  const visibleProducts = useMemo(() => {
    if (selectedCategory === 'All') return officialProducts;
    return officialProducts.filter((p) => p.category === selectedCategory);
  }, [officialProducts, selectedCategory]);

  const filterTabs: Array<{ id: NavTab; label: string }> = [
    { id: 'All', label: t.allTab },
    ...ORDERED_CATEGORIES.map((c) => ({ id: c as NavTab, label: c })),
  ];

  return (
    <main className="flex-1 mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="pb-5 border-b border-[#E8EAED]">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[#01875F]">
            <BadgeCheck className="w-5 h-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              {t.officialBadge}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#202124] tracking-tight">
            {t.waneyStoreHeading}
          </h1>
          <p className="text-sm text-[#5F6368] leading-relaxed">
            {t.waneyStoreSubtitle}
          </p>
        </div>
      </div>

      {/* Interactive Category Filter Row */}
      <div
        role="tablist"
        aria-label={t.waneyStoreHeading}
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {filterTabs.map((tab) => {
          const active = selectedCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(tab.id)}
              className={`h-9 px-4 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#01875F] text-white'
                  : 'bg-[#F1F3F4] text-[#5F6368] hover:text-[#202124] hover:bg-[#E8EAED]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {visibleProducts.length === 0 ? (
        <div className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-12 text-center text-sm text-[#5F6368]">
          {t.emptyCategory}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
          {visibleProducts.map((product) => (
            <GooglePlayCard
              key={product.id}
              product={product}
              freeLabel={t.freeLabel}
              ratingAverage={ratingSummaries[product.id]?.average}
              onSelect={onSelectProduct}
              fullWidth
            />
          ))}
        </div>
      )}
    </main>
  );
};
