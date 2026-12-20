import React from 'react';
import { motion } from 'motion/react';
import { MessageSquare, Search } from 'lucide-react';
import {
  SPATIAL_CATEGORY_FILTERS,
  type SpatialCategoryFilter,
} from '../../utils/productAura';

interface SpatialHeaderProps {
  activeCategory: SpatialCategoryFilter;
  onSelectCategory: (cat: SpatialCategoryFilter) => void;
  onLogoClick: () => void;
  onOpenSearch: () => void;
  showCategoryBar?: boolean;
}

export const SpatialHeader: React.FC<SpatialHeaderProps> = ({
  activeCategory,
  onSelectCategory,
  onLogoClick,
  onOpenSearch,
  showCategoryBar = true,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full px-3 sm:px-6 pt-3 pb-2 pointer-events-none">
      <div className="mx-auto flex max-w-[1380px] flex-col gap-2.5">
        {/* Main Floating Matte Cream Header Bar */}
        <div className="glass-obsidian-nav pointer-events-auto flex h-14 items-center justify-between gap-3 sm:gap-6 rounded-2xl px-3.5 sm:px-5">
          {/* Zone 1: CoStore Emblem */}
          <button
            type="button"
            onClick={onLogoClick}
            aria-label="CoStore"
            className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/35"
          >
            <img
              src="/assets/aistudio/a_clean_vector_style_logo_ish_image_on_a_black_bac_d3696d6a.png"
              alt="CoStore"
              className="h-8 w-8 rounded-[10px] bg-white object-cover ring-1 ring-[#E2DDD2] shrink-0 transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-display text-[15px] sm:text-base font-bold tracking-tight text-[#1C1917]">
              CoStore
            </span>
          </button>

          {/* Zone 2: Tactile Category Pill Bar (Desktop) */}
          {showCategoryBar && (
            <nav
              aria-label="Categories"
              className="hidden lg:flex items-center gap-1 rounded-full border border-[#E2DDD2] bg-[#F4F1EA] p-1"
            >
              {SPATIAL_CATEGORY_FILTERS.map((item) => {
                const isActive = activeCategory === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectCategory(item.id)}
                    aria-pressed={isActive}
                    className={`relative h-8 rounded-full px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C25934]/40 ${
                      isActive
                        ? 'text-[#FBF9F5]'
                        : 'text-[#78716C] hover:text-[#1C1917]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="spatial-header-active-pill"
                        transition={{
                          type: 'spring',
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-[#C25934]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Instant Search Trigger (⌘K) + Support Link */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search apps"
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#E2DDD2] bg-[#F4F1EA] px-2.5 sm:px-3 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#D3CBBD] hover:bg-[#EFEBE2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/35"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-[#78716C]" aria-hidden="true" />
              <span className="hidden md:inline font-mono-tabular text-[11px] text-[#78716C]">
                ⌘K
              </span>
            </button>

            <a
              href="https://t.me/waneyco_supportbot"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2DDD2] bg-[#F4F1EA] px-3 sm:px-3.5 text-xs font-medium text-[#1C1917] whitespace-nowrap shrink-0 transition-colors hover:border-[#D3CBBD] hover:bg-[#EFEBE2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/35"
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[#1B3B2B]" aria-hidden="true" />
              <span>Support</span>
            </a>
          </div>
        </div>

        {/* Mobile / Tablet Compact Category Strip */}
        {showCategoryBar && (
          <nav
            aria-label="Categories"
            className="pointer-events-auto flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {SPATIAL_CATEGORY_FILTERS.map((item) => {
              const isActive = activeCategory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectCategory(item.id)}
                  aria-pressed={isActive}
                  className={`h-8 rounded-full px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
                    isActive
                      ? 'border-[#C25934] bg-[#C25934] text-[#FBF9F5]'
                      : 'border-[#E2DDD2] bg-[#FBF9F5] text-[#78716C] hover:text-[#1C1917]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
};
