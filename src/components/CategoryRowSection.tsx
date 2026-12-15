import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ProductCategory, RatingSummary, StoreProduct } from '../types/product';
import type { Translations } from '../i18n/translations';
import { GooglePlayCard } from './GooglePlayCard';

interface CategoryRowSectionProps {
  category: ProductCategory;
  products: StoreProduct[];
  ratingSummaries: Record<string, RatingSummary>;
  t: Translations;
  onOpenCategory: (category: ProductCategory) => void;
  onSelectProduct: (product: StoreProduct) => void;
}

export const CategoryRowSection: React.FC<CategoryRowSectionProps> = ({
  category,
  products,
  ratingSummaries,
  t,
  onOpenCategory,
  onSelectProduct,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      const cards = sectionRef.current?.querySelectorAll('.gp-row-card');
      if (cards && cards.length > 0) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.05,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 90%',
              once: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [products.length]);

  const scrollRow = (direction: 'left' | 'right') => {
    if (!rowRef.current) return;
    const distance = direction === 'left' ? -420 : 420;
    rowRef.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      aria-label={category}
      className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-5"
    >
      <div className="flex items-center justify-between gap-4 mb-3">
        <button
          type="button"
          onClick={() => onOpenCategory(category)}
          className="group inline-flex items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F] rounded-lg py-1"
        >
          <h2 className="text-[20px] sm:text-[22px] font-semibold text-[#202124] tracking-tight group-hover:text-[#01875F] transition-colors">
            {category}
          </h2>
          <ArrowRight
            className="w-5 h-5 text-[#5F6368] group-hover:text-[#01875F] group-hover:translate-x-0.5 transition-all duration-150"
            aria-hidden="true"
          />
        </button>

        {products.length > 5 && (
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollRow('left')}
              aria-label={`Scroll ${category} left`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8EAED] bg-white text-[#5F6368] hover:text-[#202124] hover:bg-[#F8F9FA] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRow('right')}
              aria-label={`Scroll ${category} right`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8EAED] bg-white text-[#5F6368] hover:text-[#202124] hover:bg-[#F8F9FA] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] px-5 py-6 text-sm text-[#5F6368]">
          {t.emptyCategory}
        </div>
      ) : (
        <div
          ref={rowRef}
          className="flex items-start gap-2 sm:gap-3 overflow-x-auto no-scrollbar pb-2 -mx-2.5 px-2.5"
        >
          {products.map((product) => (
            <GooglePlayCard
              key={product.id}
              product={product}
              freeLabel={t.freeLabel}
              ratingAverage={ratingSummaries[product.id]?.average}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      )}
    </section>
  );
};
