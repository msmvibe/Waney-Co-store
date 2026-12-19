import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Loader2,
  Menu,
  MessageSquare,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_CONFIG,
  ORDERED_CATEGORIES,
  type ProductCategory,
  type ProductInput,
  type ProductReview,
  type StoreProduct,
} from '../types/product';
import { AppIcon } from './AppIcon';
import { AdminLoginScreen } from './admin/AdminLoginScreen';
import { AdminSidebar, type AdminSection } from './admin/AdminSidebar';
import { AdminOverviewView } from './admin/AdminOverviewView';
import { AdminProductEditor } from './admin/AdminProductEditor';

interface AdminPanelProps {
  products: StoreProduct[];
  reviews: ProductReview[];
  totalUsersCount: number;
  totalDownloadsCount: number;
  onAddProduct: (input: ProductInput) => Promise<{ ok: boolean; error?: string }>;
  onUpdateProduct: (
    id: string,
    input: ProductInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProduct: (id: string) => void;
  onDeleteReview: (reviewId: string) => void;
  onToggleFeatured: (id: string) => void;
  onResetDemo: () => void;
  onNavigateHome: () => void;
}

const SECTION_DESCRIPTIONS: Record<AdminSection, string> = {
  overview: 'Umumiy ko‘rsatkichlar, bo‘limlar taqsimoti va oxirgi faoliyat',
  hero: 'Do‘konning bosh sahifasidagi Dark Hero Banner slaydlarini boshqarish',
  'Mobile Apps': 'Android va iOS mobil ilovalari katalogi',
  'PC Apps': 'Windows va macOS kompyuter dasturlari katalogi',
  Games: 'O‘yinlar bo‘limi mahsulotlari',
  Websites: 'Veb-ilovalar va saytlar katalogi',
  'Telegram Bots': 'Telegram botlar katalogi',
  reviews: 'Foydalanuvchilar qoldirgan baholar va sharhlarni moderatsiya qilish',
};

export const AdminPanel: React.FC<AdminPanelProps> = ({
  products,
  reviews,
  totalUsersCount,
  totalDownloadsCount,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onDeleteReview,
  onToggleFeatured,
  onResetDemo,
  onNavigateHome,
}) => {
  const [authStatus, setAuthStatus] = useState<
    'checking' | 'unauthenticated' | 'authenticated'
  >('checking');
  const [isConfigured, setIsConfigured] = useState(true);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Editor state (split-screen studio)
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(
    null
  );

  // Filters & confirmations
  const [reviewFilterProductId, setReviewFilterProductId] =
    useState<string>('all');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const categoryCounts = useMemo(() => {
    const counts: Record<ProductCategory, number> = {
      'Mobile Apps': 0,
      'PC Apps': 0,
      Games: 0,
      Websites: 0,
      'Telegram Bots': 0,
    };
    for (const p of products) {
      if (counts[p.category] !== undefined) {
        counts[p.category] += 1;
      }
    }
    return counts;
  }, [products]);

  const heroProducts = useMemo(
    () => products.filter((p) => p.isFeatured),
    [products]
  );

  const nonHeroProducts = useMemo(
    () => products.filter((p) => !p.isFeatured),
    [products]
  );

  useEffect(() => {
    let cancelled = false;
    const checkSession = async () => {
      try {
        const headers: Record<string, string> = {};
        if (sessionToken) {
          headers.Authorization = `Bearer ${sessionToken}`;
        }
        const res = await fetch('/api/admin-auth', {
          credentials: 'same-origin',
          headers,
        });
        const data = (await res.json().catch(() => ({}))) as {
          authenticated?: boolean;
          configured?: boolean;
        };
        if (cancelled) return;
        setIsConfigured(data.configured !== false);
        setAuthStatus(data.authenticated ? 'authenticated' : 'unauthenticated');
      } catch {
        if (!cancelled) {
          setAuthStatus('unauthenticated');
        }
      }
    };
    void checkSession();
    return () => {
      cancelled = true;
    };
  }, [sessionToken]);

  const handleLogout = async () => {
    try {
      const headers: Record<string, string> = {
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (sessionToken) {
        headers.Authorization = `Bearer ${sessionToken}`;
      }
      await fetch('/api/admin-logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
      });
    } catch {
      // Proceed with local session state reset
    }
    setSessionToken(null);
    setAuthStatus('unauthenticated');
  };

  const openCreateEditor = () => {
    setEditingProduct(null);
    setIsEditorOpen(true);
  };

  const openEditEditor = (product: StoreProduct) => {
    setEditingProduct(product);
    setIsEditorOpen(true);
  };

  const handleSaveEditor = async (
    payload: ProductInput,
    editingId: string | null
  ): Promise<{ ok: boolean; error?: string }> => {
    const result = editingId
      ? await onUpdateProduct(editingId, payload)
      : await onAddProduct(payload);
    if (!result.ok) {
      return result;
    }
    setIsEditorOpen(false);
    setEditingProduct(null);
    return { ok: true };
  };

  const handleSelectSection = (section: AdminSection) => {
    setIsEditorOpen(false);
    setEditingProduct(null);
    setPendingDeleteId(null);
    setActiveSection(section);
  };

  if (authStatus === 'checking') {
    return (
      <div className="min-h-screen bg-[#0E0E10] text-[#E3E3E3] flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-sm text-[#9AA0A6]">
          <Loader2 className="w-4 h-4 animate-spin text-[#34D399]" />
          <span>Sessiya tekshirilmoqda...</span>
        </div>
      </div>
    );
  }

  if (authStatus !== 'authenticated') {
    return (
      <AdminLoginScreen
        isConfigured={isConfigured}
        onAuthenticated={(token) => {
          if (token) {
            setSessionToken(token);
          }
          setAuthStatus('authenticated');
        }}
        onNavigateHome={onNavigateHome}
      />
    );
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const isCategorySection = (ORDERED_CATEGORIES as string[]).includes(
    activeSection
  );

  const sectionLabel =
    activeSection === 'overview'
      ? 'Boshqaruv'
      : activeSection === 'hero'
      ? 'Hero Banner'
      : activeSection === 'reviews'
      ? 'Sharhlar'
      : activeSection;

  const editorDefaultCategory: ProductCategory = isCategorySection
    ? (activeSection as ProductCategory)
    : 'Mobile Apps';

  const filterProductList = (list: StoreProduct[]) => {
    if (!normalizedQuery) return list;
    return list.filter(
      (p) =>
        p.title.toLowerCase().includes(normalizedQuery) ||
        p.tagline.toLowerCase().includes(normalizedQuery) ||
        p.platform.toLowerCase().includes(normalizedQuery) ||
        p.category.toLowerCase().includes(normalizedQuery)
    );
  };

  const renderProductRow = (product: StoreProduct) => {
    const config = CATEGORY_CONFIG[product.category];
    const isDeleting = pendingDeleteId === product.id;

    return (
      <div
        key={product.id}
        className="p-4 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#1E1F20]/50 transition-colors"
      >
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <AppIcon
            src={product.iconUrl}
            alt={product.title}
            category={product.category}
            className="w-12 h-12 rounded-xl shrink-0"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center flex-wrap gap-2">
              <h3 className="text-sm sm:text-[15px] font-semibold text-white truncate">
                {product.title}
              </h3>
              {product.source === 'community' && (
                <span className="text-xs font-medium text-[#9AA0A6]">
                  · Boshqalar ({product.authorName || 'Muallif'})
                </span>
              )}
              {product.isFeatured && (
                <span className="text-xs font-medium text-[#34D399]">
                  · Hero Bannerda
                </span>
              )}
            </div>

            <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[#9AA0A6]">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.platform}</span>
              {product.version && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{product.version}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#E3E3E3]">
                {config.actionLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#1E1F20] border border-white/[0.08] px-2 py-0.5 text-[11px] font-mono-tabular tabular-nums text-[#34D399]">
                <Download className="w-3 h-3" aria-hidden="true" />
                {(product.downloadsCount ?? 0).toLocaleString('en-US')}{' '}
                {config.actionLabel === 'Play' ? 'yuklab olish' : 'ochilish'}
              </span>
            </div>

            {product.tagline && (
              <p className="mt-1 text-xs text-[#747775] truncate max-w-xl">
                {product.tagline}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
          <button
            type="button"
            onClick={() => onToggleFeatured(product.id)}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
              product.isFeatured
                ? 'bg-[#01875F]/15 border-[#01875F]/40 text-[#34D399]'
                : 'bg-[#1E1F20] border-white/[0.08] text-[#C4C7C5] hover:text-white hover:bg-[#28292C]'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${
                product.isFeatured ? 'fill-[#34D399] text-[#34D399]' : ''
              }`}
            />
            <span>
              {product.isFeatured ? 'Hero: Yoqilgan' : 'Hero-ga qo‘shish'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openEditEditor(product)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-white/[0.08] bg-[#1E1F20] text-xs font-medium text-[#E3E3E3] hover:bg-[#28292C] transition-colors whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Tahrirlash</span>
          </button>

          {isDeleting ? (
            <div className="inline-flex items-center gap-1 rounded-xl bg-red-500/10 border border-red-500/30 px-2 py-1">
              <button
                type="button"
                onClick={() => {
                  onDeleteProduct(product.id);
                  setPendingDeleteId(null);
                }}
                className="h-7 px-2.5 rounded-lg text-xs font-semibold text-red-400 hover:bg-red-500/20"
              >
                Tasdiqlash
              </button>
              <button
                type="button"
                onClick={() => setPendingDeleteId(null)}
                className="h-7 px-2 rounded-lg text-xs text-[#9AA0A6] hover:text-white"
              >
                Bekor
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPendingDeleteId(product.id)}
              aria-label={`${product.title} ni o‘chirish`}
              className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-white/[0.08] bg-[#1E1F20] text-[#9AA0A6] hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/30 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderWorkspaceContent = () => {
    if (isEditorOpen) {
      return (
        <AdminProductEditor
          key={editingProduct?.id ?? `new-${editorDefaultCategory}`}
          editingProduct={editingProduct}
          defaultCategory={editorDefaultCategory}
          onSave={handleSaveEditor}
          onCancel={() => {
            setIsEditorOpen(false);
            setEditingProduct(null);
          }}
        />
      );
    }

    if (activeSection === 'overview') {
      if (normalizedQuery) {
        const matched = filterProductList(products);
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#9AA0A6]">
                Qidiruv natijalari: “{searchQuery.trim()}” ({matched.length} ta)
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-medium text-[#34D399] hover:underline"
              >
                Qidiruvni tozalash
              </button>
            </div>
            <div className="rounded-2xl bg-[#131314] border border-white/[0.08] overflow-hidden divide-y divide-white/[0.06]">
              {matched.length === 0 ? (
                <div className="p-12 text-center text-sm text-[#747775]">
                  So‘rovingiz bo‘yicha mahsulot topilmadi.
                </div>
              ) : (
                matched.map(renderProductRow)
              )}
            </div>
          </div>
        );
      }

      return (
        <AdminOverviewView
          products={products}
          reviews={reviews}
          totalUsersCount={totalUsersCount}
          totalDownloadsCount={totalDownloadsCount}
          categoryCounts={categoryCounts}
          onNavigateSection={handleSelectSection}
          onEditProduct={openEditEditor}
        />
      );
    }

    if (activeSection === 'hero') {
      const visibleHero = filterProductList(heroProducts);
      const visibleOthers = filterProductList(nonHeroProducts);

      return (
        <div className="space-y-6">
          <section className="rounded-2xl bg-[#131314] border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#34D399]" />
                <h2 className="text-sm font-semibold text-white">
                  Hero Bannerdagi mahsulotlar ({visibleHero.length})
                </h2>
              </div>
              <span className="text-xs text-[#747775]">
                Bosh sahifada avtomatik slayd sifatida ko‘rinadi
              </span>
            </div>

            {visibleHero.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#747775]">
                Hero Bannerda hozircha tanlangan mahsulot yo‘q. Quyidan
                istalgan mahsulotni qo‘shing.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {visibleHero.map(renderProductRow)}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-[#131314] border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Boshqa mahsulotlardan Hero-ga qo‘shish ({visibleOthers.length})
              </h2>
            </div>

            {visibleOthers.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#747775]">
                Qo‘shish uchun boshqa mahsulotlar qolmadi.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {visibleOthers.map(renderProductRow)}
              </div>
            )}
          </section>
        </div>
      );
    }

    if (activeSection === 'reviews') {
      const visibleReviews = reviews.filter((r) => {
        if (
          reviewFilterProductId !== 'all' &&
          r.productId !== reviewFilterProductId
        ) {
          return false;
        }
        if (normalizedQuery) {
          const product = products.find((p) => p.id === r.productId);
          const haystack =
            `${r.authorName} ${r.comment} ${product?.title ?? ''}`.toLowerCase();
          return haystack.includes(normalizedQuery);
        }
        return true;
      });

      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#9AA0A6]">
              <MessageSquare className="w-4 h-4 text-[#34D399]" />
              <span>Jami {visibleReviews.length} ta sharh</span>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="review-product-filter"
                className="text-xs text-[#9AA0A6]"
              >
                Ilova bo‘yicha:
              </label>
              <select
                id="review-product-filter"
                value={reviewFilterProductId}
                onChange={(e) => setReviewFilterProductId(e.target.value)}
                className="h-9 rounded-xl border border-white/[0.08] bg-[#131314] px-3 text-xs font-medium text-white focus:outline-none focus:border-[#01875F]"
              >
                <option value="all">
                  Barcha mahsulotlar ({reviews.length})
                </option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl bg-[#131314] border border-white/[0.08] overflow-hidden">
            {visibleReviews.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#747775]">
                Tanlangan filtr bo‘yicha sharhlar topilmadi.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {visibleReviews.map((review) => {
                  const product = products.find(
                    (p) => p.id === review.productId
                  );
                  const formattedDate = (() => {
                    try {
                      return new Intl.DateTimeFormat('uz-UZ', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      }).format(new Date(review.createdAt));
                    } catch {
                      return '';
                    }
                  })();

                  return (
                    <div
                      key={review.id}
                      className="p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#1E1F20]/50 transition-colors"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center flex-wrap gap-2 text-xs">
                          <span className="font-semibold text-white text-sm">
                            {review.authorName}
                          </span>
                          <span aria-hidden="true" className="text-[#5F6368]">
                            ·
                          </span>
                          <span className="font-medium text-[#34D399]">
                            {product ? product.title : 'O‘chirilgan mahsulot'}
                          </span>
                          <span aria-hidden="true" className="text-[#5F6368]">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#34D399] font-mono-tabular">
                            {review.rating}
                            <Star className="w-3 h-3 fill-[#34D399] text-[#34D399]" />
                          </span>
                          {formattedDate && (
                            <>
                              <span
                                aria-hidden="true"
                                className="text-[#5F6368]"
                              >
                                ·
                              </span>
                              <span className="text-[#9AA0A6] tabular-nums">
                                {formattedDate}
                              </span>
                            </>
                          )}
                        </div>

                        <p className="text-sm text-[#C4C7C5] leading-relaxed">
                          {review.comment || '(Izoh matni yozilmagan)'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteReview(review.id)}
                        aria-label={`${review.authorName} sharhini o‘chirish`}
                        className="shrink-0 self-end sm:self-center inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-white/[0.08] bg-[#1E1F20] text-xs font-medium text-[#C4C7C5] hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/30 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>O‘chirish</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      );
    }

    // Category View (Mobile Apps, PC Apps, Games, Websites, Telegram Bots)
    const categoryItems = filterProductList(
      products.filter((p) => p.category === activeSection)
    );

    return (
      <div className="rounded-2xl bg-[#131314] border border-white/[0.08] overflow-hidden">
        {categoryItems.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <p className="text-sm text-[#9AA0A6]">
              {normalizedQuery
                ? `“${searchQuery.trim()}” bo‘yicha ${activeSection} topilmadi.`
                : `${activeSection} bo‘limida hozircha mahsulotlar yo‘q.`}
            </p>
            <button
              type="button"
              onClick={openCreateEditor}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#01875F] hover:bg-[#01996B] text-sm font-medium text-white transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Yangi {CATEGORY_CONFIG[activeSection as ProductCategory].shortLabel} qo‘shish</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {categoryItems.map(renderProductRow)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0E0E10] text-[#E3E3E3] flex">
      <AdminSidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onCreateNew={openCreateEditor}
        onNavigateHome={onNavigateHome}
        onLogout={handleLogout}
        categoryCounts={categoryCounts}
        heroCount={heroProducts.length}
        reviewCount={reviews.length}
      />

      {/* Main Deep Workspace Canvas */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#0E0E10]/90 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Yon menyuni ochish"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E1F20] border border-white/[0.08] text-[#E3E3E3]"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#9AA0A6]">
                <span className="hidden sm:inline">Creator Console</span>
                <span className="hidden sm:inline text-[#5F6368]">/</span>
                <span className="text-sm sm:text-base font-semibold text-white truncate">
                  {isEditorOpen
                    ? editingProduct
                      ? 'Tahrirlash'
                      : 'Yangi mahsulot'
                    : sectionLabel}
                </span>
              </div>
            </div>
          </div>

          {!isEditorOpen && (
            <div className="flex items-center gap-2.5 shrink-0">
              {confirmReset ? (
                <div className="inline-flex items-center gap-2 rounded-xl bg-[#131314] border border-white/[0.12] px-3 py-1.5">
                  <span className="text-xs text-[#E3E3E3]">Tiklansinmi?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      setConfirmReset(false);
                    }}
                    className="text-xs font-semibold text-[#34D399] hover:underline px-1.5 py-0.5"
                  >
                    Ha
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-xs text-[#9AA0A6] hover:text-white px-1.5 py-0.5"
                  >
                    Yo‘q
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-white/[0.08] bg-[#131314] hover:bg-[#1E1F20] text-xs font-medium text-[#C4C7C5] hover:text-white transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Demo tiklash</span>
                </button>
              )}

              <button
                type="button"
                onClick={openCreateEditor}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#01875F] hover:bg-[#01996B] text-xs font-medium text-white transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Yangi mahsulot</span>
              </button>
            </div>
          )}
        </header>

        {/* Active View Area */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          {!isEditorOpen && (
            <p className="text-xs sm:text-sm text-[#9AA0A6]">
              {SECTION_DESCRIPTIONS[activeSection]}
            </p>
          )}

          {renderWorkspaceContent()}
        </main>
      </div>
    </div>
  );
};
