import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { ProductCategory, RatingSummary, StoreProduct } from '../types/product';
import type { Translations } from '../i18n/translations';
import { GooglePlayCard } from './GooglePlayCard';

interface CategoryFullPageViewProps {
  category: ProductCategory;
  products: StoreProduct[];
  ratingSummaries: Record<string, RatingSummary>;
  t: Translations;
  onBack: () => void;
  onSelectProduct: (product: StoreProduct) => void;
}

export const CategoryFullPageView: React.FC<CategoryFullPageViewProps> = ({
  category,
  products,
  ratingSummaries,
  t,
  onBack,
  onSelectProduct,
}) => {
  return (
    <main className="flex-1 mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="pb-5 border-b border-[#E8EAED]">
        <div className="space-y-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-full border border-[#DADCE0] bg-white text-xs font-medium text-[#202124] hover:bg-[#F8F9FA] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.backButton}</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#202124] tracking-tight">
            {category}
          </h1>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-12 text-center text-sm text-[#5F6368]">
          {t.emptyCategory}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
          {products.map((product) => (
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
