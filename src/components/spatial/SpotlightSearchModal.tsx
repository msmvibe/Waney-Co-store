import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, BadgeCheck, Search, X } from 'lucide-react';
import type { StoreProduct } from '../../types/product';
import { getSmartAppDownloadUrl } from '../../services/productStore';
import {
  SPATIAL_CATEGORY_FILTERS,
  getProductCtaLabel,
  matchesSpatialFilter,
  type SpatialCategoryFilter,
} from '../../utils/productAura';
import { AppIcon } from '../AppIcon';

interface SpotlightSearchModalProps {
  isOpen: boolean;
  products: StoreProduct[];
  onClose: () => void;
  onSelectProduct: (product: StoreProduct) => void;
  onTrackAction: (productId: string) => void;
}

export const SpotlightSearchModal: React.FC<SpotlightSearchModalProps> = ({
  isOpen,
  products,
  onClose,
  onSelectProduct,
  onTrackAction,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SpatialCategoryFilter>('All');
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setFilter('All');
    setHighlightedIdx(0);
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((item) => {
      if (!matchesSpatialFilter(item, filter)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        (item.authorName ?? '').toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [products, query, filter]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [query, filter]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIdx((prev) =>
          filtered.length > 0 ? (prev + 1) % filtered.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIdx((prev) =>
          filtered.length > 0
            ? (prev - 1 + filtered.length) % filtered.length
            : 0
        );
      } else if (e.key === 'Enter' && filtered[highlightedIdx]) {
        e.preventDefault();
        onSelectProduct(filtered[highlightedIdx]);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, filtered, highlightedIdx, onClose, onSelectProduct]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="spotlight-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Spotlight search"
          className="fixed inset-0 z-[75] flex items-start justify-center bg-[#030305]/75 px-3 pt-16 sm:pt-24 backdrop-blur-xl"
        >
          <motion.div
            key="spotlight-card"
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="w-full max-w-2xl overflow-hidden rounded-[24px] border border-white/[0.14] bg-[rgba(13,14,22,0.92)] shadow-[0_32px_90px_rgba(0,0,0,0.88)] backdrop-blur-2xl"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 sm:px-5 h-16">
              <Search className="h-5 w-5 shrink-0 text-[#818CF8]" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search bots, websites, apps, games..."
                className="flex-1 bg-transparent text-base text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/[0.08] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="hidden sm:inline-flex rounded-lg border border-white/[0.12] px-2 py-1 font-mono-tabular text-[11px] text-[#94A3B8] hover:text-white"
              >
                ESC
              </button>
            </div>

            {/* Category Quick Filter Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-white/[0.06] px-4 py-2.5">
              {SPATIAL_CATEGORY_FILTERS.map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={`h-7 rounded-full px-3 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#4F46E5] text-white'
                        : 'bg-white/[0.04] text-[#94A3B8] hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Results List */}
            <div className="max-h-[55vh] overflow-y-auto p-2.5 space-y-1">
              {filtered.length === 0 ? (
                <div className="px-4 py-12 text-center text-sm text-[#64748B]">
                  No matching apps found.
                </div>
              ) : (
                filtered.map((product, idx) => {
                  const ctaLabel = getProductCtaLabel(product.category);
                  const isOfficial = product.source !== 'community';
                  const isSelected = idx === highlightedIdx;
                  return (
                    <div
                      key={product.id}
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      onClick={() => {
                        onSelectProduct(product);
                        onClose();
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectProduct(product);
                          onClose();
                        }
                      }}
                      className={`flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-white/[0.08] text-white'
                          : 'text-[#CBD5E1] hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <AppIcon
                          src={product.iconUrl}
                          alt={product.title}
                          category={product.category}
                          className="h-11 w-11 rounded-xl border-0 bg-[#12131A] shadow-none shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-display text-sm font-semibold text-[#F8FAFC] truncate">
                            {product.title}
                          </p>
                          <p className="flex items-center gap-1.5 text-[11px] text-[#94A3B8] truncate">
                            <span>{product.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <BadgeCheck
                                className="h-3 w-3 shrink-0"
                                style={{
                                  color: isOfficial ? '#818CF8' : '#34D399',
                                }}
                              />
                              <span>
                                {isOfficial ? 'Waney & Co' : 'Community Dev'}
                              </span>
                            </span>
                          </p>
                        </div>
                      </div>

                      <a
                        href={getSmartAppDownloadUrl(product.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTrackAction(product.id);
                        }}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-[#7C3AED]/40 bg-[#4F46E5]/20 px-3 text-xs font-semibold text-[#C7D2FE] transition-colors hover:bg-[#4F46E5] hover:text-white"
                      >
                        <span>{ctaLabel}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
