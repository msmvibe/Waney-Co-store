import React, { useEffect, useMemo, useRef } from 'react';
import { ArrowRight, Search, SearchX, X } from 'lucide-react';
import {
  ORDERED_CATEGORIES,
  type ProductCategory,
  type RatingSummary,
  type StoreProduct,
} from '../types/product';
import type { Translations } from '../i18n/translations';
import { GooglePlayCard } from './GooglePlayCard';

interface SearchViewProps {
  products: StoreProduct[];
  ratingSummaries: Record<string, RatingSummary>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  t: Translations;
  onSelectProduct: (product: StoreProduct) => void;
  onSelectCategory: (category: ProductCategory) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  products,
  ratingSummaries,
  searchQuery,
  onSearchChange,
  t,
  onSelectProduct,
  onSelectCategory,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.tagline.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        (item.authorName ?? '').toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const trimmed = searchQuery.trim();

  return (
    <main className="flex-1 mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="max-w-2xl space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#202124] tracking-tight">
            {t.searchViewHeading}
          </h1>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#5F6368]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="w-full h-12 rounded-2xl bg-[#F1F3F4] border border-transparent pl-12 pr-11 text-sm sm:text-base text-[#202124] placeholder:text-[#5F6368] transition-all focus:outline-none focus:bg-white focus:border-[#01875F] focus:shadow-[0_2px_12px_rgba(1,135,95,0.1)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                inputRef.current?.focus();
              }}
              aria-label={t.clearSearch}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#5F6368] hover:text-[#202124] hover:bg-[#E8EAED] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {!trimmed ? (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[#202124]">
              {t.searchQuickTopics}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {ORDERED_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => onSelectCategory(category)}
                  className="group rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] hover:bg-white hover:border-[#01875F]/40 p-4 text-left transition-all flex items-center justify-between gap-2"
                >
                  <p className="text-sm font-semibold text-[#202124] truncate group-hover:text-[#01875F] transition-colors">
                    {category}
                  </p>
                  <ArrowRight className="w-4 h-4 text-[#5F6368] group-hover:text-[#01875F] group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-semibold text-[#202124]">
              {t.allTab}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
              {products.slice(0, 12).map((product) => (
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
          </section>
        </div>
      ) : (
        <section className="space-y-5">
          <div className="pb-3 border-b border-[#E8EAED]">
            <h2 className="text-base sm:text-lg font-semibold text-[#202124]">
              {t.searchResultsTitle(trimmed)}
            </h2>
          </div>

          {searchResults.length === 0 ? (
            <div className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-12 text-center flex flex-col items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-white border border-[#E8EAED] flex items-center justify-center text-[#5F6368]">
                <SearchX className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-[#202124]">
                {t.noResultsTitle}
              </p>
              <p className="text-xs text-[#5F6368]">{t.noResultsHint}</p>
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  inputRef.current?.focus();
                }}
                className="mt-1 h-9 px-5 rounded-lg bg-[#01875F] text-white text-xs font-medium hover:bg-[#017553] transition-colors"
              >
                {t.clearSearch}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
              {searchResults.map((product) => (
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
        </section>
      )}
    </main>
  );
};
