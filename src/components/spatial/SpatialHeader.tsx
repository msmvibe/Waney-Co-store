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
        {/* Main Floating Glass Header Bar */}
        <div className="glass-obsidian-nav pointer-events-auto flex h-14 items-center justify-between gap-3 sm:gap-6 rounded-2xl px-3.5 sm:px-5">
          {/* Zone 1: Waney & Co Emblem */}
          <button
            type="button"
            onClick={onLogoClick}
            aria-label="Waney & Co Store"
            className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
          >
            <img
              src="/assets/aistudio/image_b129cd7_4c6362fa.jpg"
              alt="Waney & Co"
              className="h-8 w-8 rounded-[10px] object-cover ring-1 ring-white/15 shrink-0 transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-display text-[15px] sm:text-base font-bold tracking-tight text-[#F8FAFC]">
              Waney &amp; Co
            </span>
          </button>

          {/* Zone 2: Sleek Glass Category Pill Bar (Desktop) */}
          {showCategoryBar && (
            <nav
              aria-label="Categories"
              className="hidden lg:flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] p-1"
            >
              {SPATIAL_CATEGORY_FILTERS.map((item) => {
                const isActive = activeCategory === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectCategory(item.id)}
                    aria-pressed={isActive}
                    className={`relative h-8 rounded-full px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] ${
                      isActive
                        ? 'text-white'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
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
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-[#4F46E5]/85 to-[#7C3AED]/85 shadow-[0_0_18px_rgba(99,102,241,0.5)]"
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
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-2.5 sm:px-3 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
            >
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline font-mono-tabular text-[11px] text-[#94A3B8]">
                ⌘K
              </span>
            </button>

            <a
              href="https://t.me/waneyco_supportbot"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3 sm:px-3.5 text-xs font-medium text-[#E2E8F0] whitespace-nowrap shrink-0 transition-colors hover:border-[#7C3AED]/50 hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[#818CF8]" aria-hidden="true" />
              <span>Support</span>
            </a>
          </div>
        </div>

        {/* Mobile / Tablet Compact Glass Category Strip */}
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
                  className={`h-8 rounded-full px-3.5 text-xs font-medium whitespace-nowrap shrink-0 backdrop-blur-xl transition-all border ${
                    isActive
                      ? 'border-[#7C3AED]/60 bg-gradient-to-r from-[#4F46E5]/90 to-[#7C3AED]/90 text-white shadow-[0_0_16px_rgba(99,102,241,0.45)]'
                      : 'border-white/[0.1] bg-[#0B0C12]/70 text-[#94A3B8] hover:text-white'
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
