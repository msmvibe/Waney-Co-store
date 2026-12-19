import React from 'react';
import {
  ArrowRight,
  Download,
  MessageSquare,
  Package,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import {
  CATEGORY_CONFIG,
  ORDERED_CATEGORIES,
  type ProductCategory,
  type ProductReview,
  type StoreProduct,
} from '../../types/product';
import { AppIcon } from '../AppIcon';
import type { AdminSection } from './AdminSidebar';

interface AdminOverviewViewProps {
  products: StoreProduct[];
  reviews: ProductReview[];
  totalUsersCount: number;
  totalDownloadsCount: number;
  categoryCounts: Record<ProductCategory, number>;
  onNavigateSection: (section: AdminSection) => void;
  onEditProduct: (product: StoreProduct) => void;
}

export const AdminOverviewView: React.FC<AdminOverviewViewProps> = ({
  products,
  reviews,
  totalUsersCount,
  totalDownloadsCount,
  categoryCounts,
  onNavigateSection,
  onEditProduct,
}) => {
  const heroCount = products.filter((p) => p.isFeatured).length;
  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : '—';

  const recentProducts = [...products]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  const recentReviews = reviews.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Top Primary Growth KPIs: Installs/Opens + Store Users */}
      <section aria-label="Store metrics" className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="rounded-2xl bg-[#131314] border border-white/[0.09] p-5 sm:p-6 flex items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#9AA0A6]">
                Jami yuklab olingan (Installs / Opens)
              </p>
              <p className="text-3xl sm:text-4xl font-semibold text-white font-mono-tabular tabular-nums">
                {totalDownloadsCount.toLocaleString('en-US')}
              </p>
              <p className="text-xs text-[#34D399]">
                Barcha ilova, o‘yin, sayt va botlar bo‘yicha
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-[#01875F]/15 border border-[#01875F]/30 flex items-center justify-center text-[#34D399] shrink-0">
              <Download className="w-5 h-5" />
            </div>
          </div>

          <div className="rounded-2xl bg-[#131314] border border-white/[0.09] p-5 sm:p-6 flex items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#9AA0A6]">
                Foydalanuvchilar soni (Users)
              </p>
              <p className="text-3xl sm:text-4xl font-semibold text-white font-mono-tabular tabular-nums">
                {totalUsersCount.toLocaleString('en-US')}
              </p>
              <p className="text-xs text-[#9AA0A6]">
                Do‘konga tashrif buyurgan unikal foydalanuvchilar
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-[#1E1F20] border border-white/[0.08] flex items-center justify-center text-[#E3E3E3] shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl bg-[#131314] border border-white/[0.08] p-5 space-y-2">
            <div className="flex items-center justify-between text-[#9AA0A6]">
              <span className="text-xs font-medium">Jami mahsulotlar</span>
              <Package className="w-4 h-4 text-[#9AA0A6]" />
            </div>
            <p className="text-2xl sm:text-3xl font-semibold text-white font-mono-tabular tabular-nums">
              {products.length}
            </p>
            <p className="text-xs text-[#747775]">5 ta faol bo‘limda</p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateSection('hero')}
            className="text-left rounded-2xl bg-[#131314] border border-white/[0.08] hover:border-white/[0.16] p-5 space-y-2 transition-colors"
          >
            <div className="flex items-center justify-between text-[#9AA0A6]">
              <span className="text-xs font-medium">Hero Banner</span>
              <Sparkles className="w-4 h-4 text-[#34D399]" />
            </div>
            <p className="text-2xl sm:text-3xl font-semibold text-white font-mono-tabular tabular-nums">
              {heroCount}
            </p>
            <p className="text-xs text-[#34D399]">Tanlangan slaydlar</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateSection('reviews')}
            className="text-left rounded-2xl bg-[#131314] border border-white/[0.08] hover:border-white/[0.16] p-5 space-y-2 transition-colors"
          >
            <div className="flex items-center justify-between text-[#9AA0A6]">
              <span className="text-xs font-medium">Sharhlar soni</span>
              <MessageSquare className="w-4 h-4 text-[#9AA0A6]" />
            </div>
            <p className="text-2xl sm:text-3xl font-semibold text-white font-mono-tabular tabular-nums">
              {reviews.length}
            </p>
            <p className="text-xs text-[#747775]">Moderatsiyaga tayyor</p>
          </button>

          <div className="rounded-2xl bg-[#131314] border border-white/[0.08] p-5 space-y-2">
            <div className="flex items-center justify-between text-[#9AA0A6]">
              <span className="text-xs font-medium">O‘rtacha baho</span>
              <Star className="w-4 h-4 text-[#34D399] fill-[#34D399]" />
            </div>
            <p className="text-2xl sm:text-3xl font-semibold text-white font-mono-tabular tabular-nums">
              {avgRating}
            </p>
            <p className="text-xs text-[#747775]">5 yulduzli tizim bo‘yicha</p>
          </div>
        </div>
      </section>

      {/* Category Distribution + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Category Breakdown */}
        <section className="xl:col-span-5 rounded-2xl bg-[#131314] border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Bo‘limlar statistikasi
            </h2>
            <span className="text-xs text-[#747775] tabular-nums">
              {ORDERED_CATEGORIES.length} ta kategoriya
            </span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {ORDERED_CATEGORIES.map((category) => {
              const count = categoryCounts[category] ?? 0;
              const pct =
                products.length > 0
                  ? Math.round((count / products.length) * 100)
                  : 0;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onNavigateSection(category)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#1E1F20]/70 transition-colors text-left"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#E3E3E3]">
                        {category}
                      </span>
                      <span className="font-mono-tabular tabular-nums text-[#9AA0A6]">
                        {count} ta · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#1E1F20] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#01875F]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#747775] shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* Recently Updated Products */}
        <section className="xl:col-span-7 rounded-2xl bg-[#131314] border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              So‘nggi yangilangan mahsulotlar
            </h2>
            <span className="text-xs text-[#747775] tabular-nums">
              Oxirgi {recentProducts.length} ta
            </span>
          </div>

          {recentProducts.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#747775]">
              Hozircha mahsulotlar qo‘shilmagan.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {recentProducts.map((product) => (
                <div
                  key={product.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#1E1F20]/50 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AppIcon
                      src={product.iconUrl}
                      alt={product.title}
                      category={product.category}
                      className="w-10 h-10 rounded-xl"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {product.title}
                      </p>
                      <p className="text-xs text-[#9AA0A6] truncate">
                        {product.category} · {product.platform}
                        {product.version && (
                          <>
                            {' '}·{' '}
                            <span className="font-mono-tabular">
                              {product.version}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono-tabular tabular-nums text-[#9AA0A6]">
                      <Download className="w-3 h-3 text-[#34D399]" />
                      {(product.downloadsCount ?? 0).toLocaleString('en-US')}
                    </span>
                    <span className="hidden sm:inline text-xs font-medium text-[#34D399]">
                      {CATEGORY_CONFIG[product.category].actionLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditProduct(product)}
                      className="h-8 px-3 rounded-lg bg-[#1E1F20] hover:bg-[#28292C] border border-white/[0.08] text-xs font-medium text-[#E3E3E3] transition-colors whitespace-nowrap"
                    >
                      Tahrirlash
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Latest Reviews Preview */}
      <section className="rounded-2xl bg-[#131314] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            Oxirgi foydalanuvchi sharhlari
          </h2>
          <button
            type="button"
            onClick={() => onNavigateSection('reviews')}
            className="text-xs font-medium text-[#34D399] hover:underline"
          >
            Barchasini ko‘rish
          </button>
        </div>

        {recentReviews.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#747775]">
            Hozircha sharhlar mavjud emas.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {recentReviews.map((rev) => {
              const product = products.find((p) => p.id === rev.productId);
              return (
                <div
                  key={rev.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center flex-wrap gap-2 text-xs">
                      <span className="font-medium text-white">
                        {rev.authorName}
                      </span>
                      <span className="text-[#747775]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#34D399]">
                        {product ? product.title : 'O‘chirilgan mahsulot'}
                      </span>
                      <span className="text-[#747775]" aria-hidden="true">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[#34D399] font-mono-tabular">
                        {rev.rating}
                        <Star className="w-3 h-3 fill-[#34D399] text-[#34D399]" />
                      </span>
                    </div>
                    <p className="text-xs text-[#9AA0A6] line-clamp-1">
                      {rev.comment || '(Izoh matni yozilmagan)'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
