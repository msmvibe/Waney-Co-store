import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Download,
  LayoutGrid,
  MessageSquare,
  Orbit,
  User,
} from 'lucide-react';
import {
  type DeveloperRegistrationInput,
  type ModerationStatus,
  type ProductInput,
  type ProductReview,
  type RatingSummary,
  type ReviewInput,
  type StoreDeveloper,
  type StoreProduct,
} from './types/product';
import { TRANSLATIONS, type AppLanguage } from './i18n/translations';
import { localProductRepository } from './services/productStore';
import {
  computeRatingSummary,
  localReviewRepository,
} from './services/reviewStore';
import {
  fetchSyncedAnalytics,
  getStoredAnalytics,
  recordProductDownloadLocally,
  registerStoreVisit,
} from './services/analyticsStore';
import {
  clearLocalTelegramId,
  fetchApprovedRemoteProducts,
  fetchDeveloperStatus,
  fetchPendingModerationQueue,
  fetchStoreDownloadLinks,
  moderateDeveloperApplication,
  moderateSubmittedProduct,
  removeDeveloperProduct,
  resolveAndPersistInitialUserId,
  saveLocalTelegramId,
  saveStoreDownloadLinks,
  type StoreDownloadLinks,
  submitDeveloperApplication,
  submitDeveloperFreeProduct,
  SUPER_ADMIN_TELEGRAM_ID,
  updateDeveloperFreeProduct,
} from './services/supabaseStore';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  extractDominantAuraColor,
  getFallbackAuraColor,
  matchesSpatialFilter,
  type SpatialCategoryFilter,
} from './utils/productAura';
import { SpatialBackdrop } from './components/spatial/SpatialBackdrop';
import { SpatialHeader } from './components/spatial/SpatialHeader';
import { SpatialArchCarousel } from './components/spatial/SpatialArchCarousel';
import { SpatialBentoGrid } from './components/spatial/SpatialBentoGrid';
import { SpatialDetailModal } from './components/spatial/SpatialDetailModal';
import { SpotlightSearchModal } from './components/spatial/SpotlightSearchModal';
import { AppInstallModal } from './components/AppInstallModal';
import { ProfileView } from './components/ProfileView';
import { AdminPanel } from './components/AdminPanel';

const LANG_STORAGE_KEY = 'waney_store_language_v1';
const VIEW_MODE_KEY = 'waney_store_view_mode_v1';

type ViewMode = 'spatial' | 'bento';

function readInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'uz';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'uz' || saved === 'ru' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage failures
  }
  return 'uz';
}

function readInitialViewMode(): ViewMode {
  if (typeof window === 'undefined') return 'spatial';
  try {
    const saved = window.localStorage.getItem(VIEW_MODE_KEY);
    if (saved === 'spatial' || saved === 'bento') {
      return saved;
    }
  } catch {
    // Ignore storage failures
  }
  return 'spatial';
}

const LANGUAGES: Array<{ code: AppLanguage; label: string }> = [
  { code: 'uz', label: 'UZ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
];

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [products, setProducts] = useState<StoreProduct[]>(() =>
    localProductRepository.listProducts()
  );
  const [reviews, setReviews] = useState<ProductReview[]>(() =>
    localReviewRepository.listAllReviews()
  );
  const [totalUsersCount, setTotalUsersCount] = useState<number>(
    () => getStoredAnalytics().totalUsersCount
  );
  const [activeTelegramId, setActiveTelegramId] = useState<string>(() =>
    resolveAndPersistInitialUserId()
  );
  const [developer, setDeveloper] = useState<StoreDeveloper | null>(null);
  const [remoteDevProducts, setRemoteDevProducts] = useState<StoreProduct[]>([]);
  const [isLoadingDevStatus, setIsLoadingDevStatus] = useState(false);
  const [pendingDevelopers, setPendingDevelopers] = useState<StoreDeveloper[]>([]);
  const [pendingProducts, setPendingProducts] = useState<StoreProduct[]>([]);
  const [isLoadingModeration, setIsLoadingModeration] = useState(false);

  const [language, setLanguage] = useState<AppLanguage>(readInitialLanguage);
  const [viewMode, setViewMode] = useState<ViewMode>(readInitialViewMode);
  const [activeCategory, setActiveCategory] = useState<SpatialCategoryFilter>('All');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showProfileView, setShowProfileView] = useState(false);
  const [openPublisherOnProfile, setOpenPublisherOnProfile] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [activeCarouselProduct, setActiveCarouselProduct] = useState<StoreProduct | null>(
    null
  );
  const [hoveredProduct, setHoveredProduct] = useState<StoreProduct | null>(null);
  const [activeAuraColor, setActiveAuraColor] = useState<string>('#4F46E5');
  const auraCleanupRef = useRef<(() => void) | null>(null);

  const [storeDownloadLinks, setStoreDownloadLinks] = useState<StoreDownloadLinks>({
    androidApkUrl: '',
    windowsInstallerUrl: '',
    macosInstallerUrl: '',
  });

  const { isInstallable, isInstalled, detectedOS, install } = usePWAInstall();
  const t = TRANSLATIONS[language];

  const handleLanguageChange = (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage failures
    }
  };

  const handleViewModeChange = (nextMode: ViewMode) => {
    setViewMode(nextMode);
    try {
      window.localStorage.setItem(VIEW_MODE_KEY, nextMode);
    } catch {
      // Ignore storage failures
    }
  };

  useEffect(() => {
    const detected = resolveAndPersistInitialUserId();
    if (detected) {
      setActiveTelegramId(detected);
    }
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Global ⌘K / Ctrl+K Spotlight Search shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const isAdminRoute = normalizedPath === '/admin';

  // Fetch approved PostgreSQL products & store download links
  useEffect(() => {
    let active = true;
    void fetchApprovedRemoteProducts().then((remote) => {
      if (!active || remote === null) return;
      setProducts(remote);
      localProductRepository.saveProducts(remote);
    });
    void fetchStoreDownloadLinks().then((links) => {
      if (!active) return;
      setStoreDownloadLinks(links);
    });
    return () => {
      active = false;
    };
  }, []);

  const loadDeveloperAndModeration = useCallback(async (tgId: string) => {
    if (!tgId) {
      setDeveloper(null);
      setRemoteDevProducts([]);
      setPendingDevelopers([]);
      setPendingProducts([]);
      return;
    }

    setIsLoadingDevStatus(true);
    try {
      const res = await fetchDeveloperStatus(tgId);
      setDeveloper(res.developer);
      setRemoteDevProducts(res.products);
    } finally {
      setIsLoadingDevStatus(false);
    }

    if (tgId === SUPER_ADMIN_TELEGRAM_ID) {
      setIsLoadingModeration(true);
      try {
        const queue = await fetchPendingModerationQueue(tgId);
        setPendingDevelopers(queue.pendingDevelopers);
        setPendingProducts(queue.pendingProducts);
      } finally {
        setIsLoadingModeration(false);
      }
    } else {
      setPendingDevelopers([]);
      setPendingProducts([]);
    }
  }, []);

  useEffect(() => {
    if (!isAdminRoute) {
      void loadDeveloperAndModeration(activeTelegramId);
    }
  }, [activeTelegramId, isAdminRoute, loadDeveloperAndModeration]);

  // Analytics visit sync
  useEffect(() => {
    let active = true;
    if (isAdminRoute) {
      void fetchSyncedAnalytics().then((synced) => {
        if (active) setTotalUsersCount(synced.totalUsersCount);
      });
    } else {
      void registerStoreVisit().then((synced) => {
        if (active) setTotalUsersCount(synced.totalUsersCount);
      });
    }
    return () => {
      active = false;
    };
  }, [isAdminRoute]);

  const approvedProducts = useMemo(
    () => products.filter((p) => (p.status ?? 'approved') === 'approved'),
    [products]
  );

  const visibleProducts = useMemo(() => {
    const filtered = approvedProducts.filter((p) =>
      matchesSpatialFilter(p, activeCategory)
    );
    // Prioritize featured products first, then newest
    return [...filtered].sort((a, b) => {
      if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) {
        return a.isFeatured ? -1 : 1;
      }
      return (b.createdAt || b.updatedAt).localeCompare(a.createdAt || a.updatedAt);
    });
  }, [approvedProducts, activeCategory]);

  // Dynamic Product Aura extraction following hovered or centered product
  const auraSubject = hoveredProduct ?? activeCarouselProduct ?? visibleProducts[0] ?? null;

  useEffect(() => {
    if (auraCleanupRef.current) {
      auraCleanupRef.current();
      auraCleanupRef.current = null;
    }
    if (!auraSubject) {
      setActiveAuraColor('#4F46E5');
      return;
    }
    setActiveAuraColor(getFallbackAuraColor(auraSubject));
    auraCleanupRef.current = extractDominantAuraColor(auraSubject, (hex) => {
      setActiveAuraColor(hex);
    });
    return () => {
      if (auraCleanupRef.current) {
        auraCleanupRef.current();
        auraCleanupRef.current = null;
      }
    };
  }, [auraSubject]);

  const developerProducts = useMemo(() => {
    if (!developer) return [];
    const byId = new Map<string, StoreProduct>();
    for (const p of remoteDevProducts) {
      byId.set(p.id, p);
    }
    for (const p of products) {
      if (
        p.developerTelegramId === developer.telegramId ||
        (p.source === 'community' &&
          p.authorTelegram &&
          p.authorTelegram.toLowerCase() ===
            developer.telegramUsername.toLowerCase())
      ) {
        if (!byId.has(p.id)) {
          byId.set(p.id, p);
        }
      }
    }
    return Array.from(byId.values());
  }, [developer, remoteDevProducts, products]);

  const selectedProduct = useMemo(() => {
    if (!selectedProductId) return null;
    return (
      products.find((p) => p.id === selectedProductId) ??
      developerProducts.find((p) => p.id === selectedProductId) ??
      null
    );
  }, [products, developerProducts, selectedProductId]);

  const reviewsByProduct = useMemo(() => {
    const map: Record<string, ProductReview[]> = {};
    for (const rev of reviews) {
      if (!map[rev.productId]) map[rev.productId] = [];
      map[rev.productId].push(rev);
    }
    return map;
  }, [reviews]);

  const ratingSummaries = useMemo(() => {
    const summaries: Record<string, RatingSummary> = {};
    for (const product of products) {
      summaries[product.id] = computeRatingSummary(reviewsByProduct[product.id] ?? []);
    }
    return summaries;
  }, [products, reviewsByProduct]);

  const navigate = (targetPath: string) => {
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
      setPathname(targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Preserve all existing CRUD & Moderation handlers
  const handleAddProduct = async (
    input: ProductInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await submitDeveloperFreeProduct(
      {
        ...input,
        source: input.source ?? 'official',
        status: 'approved',
      },
      SUPER_ADMIN_TELEGRAM_ID
    );
    if (!res.product) {
      return { ok: false, error: res.error || 'Mahsulotni saqlashda xatolik.' };
    }
    setProducts(res.allProducts);
    return { ok: true };
  };

  const handleUpdateProduct = async (
    id: string,
    input: ProductInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await updateDeveloperFreeProduct(
      id,
      { ...input, status: input.status ?? 'approved' },
      SUPER_ADMIN_TELEGRAM_ID
    );
    if (!res.product) {
      return { ok: false, error: res.error || 'Mahsulotni yangilashda xatolik.' };
    }
    setProducts(res.allProducts);
    return { ok: true };
  };

  const handleDeleteProduct = (id: string) => {
    setProducts(localProductRepository.deleteProduct(id));
    void removeDeveloperProduct(id, SUPER_ADMIN_TELEGRAM_ID);
    setReviews(localReviewRepository.deleteReviewsForProduct(id));
    if (selectedProductId === id) setSelectedProductId(null);
  };

  const handleToggleFeatured = (id: string) => {
    setProducts(localProductRepository.toggleFeatured(id));
  };

  const handleResetDemo = () => {
    setProducts(localProductRepository.resetToDemo());
  };

  const handleSubmitReview = (input: ReviewInput) => {
    setReviews(localReviewRepository.addReview(input));
  };

  const handleDeleteReview = (reviewId: string) => {
    setReviews(localReviewRepository.deleteReview(reviewId));
  };

  const handleTrackProductAction = (productId: string) => {
    setProducts(localProductRepository.incrementDownloads(productId));
    recordProductDownloadLocally(productId);
  };

  const totalDownloadsCount = useMemo(
    () => products.reduce((sum, p) => sum + (p.downloadsCount ?? 0), 0),
    [products]
  );

  const handleLogoHome = () => {
    setSelectedProductId(null);
    setShowProfileView(false);
    setActiveCategory('All');
    setOpenPublisherOnProfile(false);
    navigate('/');
  };

  const handleConnectTelegramId = (telegramId: string) => {
    saveLocalTelegramId(telegramId);
    setActiveTelegramId(telegramId);
  };

  const handleSubmitDeveloperApplication = async (
    input: DeveloperRegistrationInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await submitDeveloperApplication(input);
    if (!res.developer) return { ok: false, error: res.error };
    setActiveTelegramId(res.developer.telegramId);
    setDeveloper(res.developer);
    if (res.developer.telegramId === SUPER_ADMIN_TELEGRAM_ID) {
      void loadDeveloperAndModeration(res.developer.telegramId);
    }
    return { ok: true };
  };

  const handlePublishDeveloperProduct = async (
    input: ProductInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const isSuperAdmin = activeTelegramId === SUPER_ADMIN_TELEGRAM_ID;
    if (!isSuperAdmin && (!developer || developer.status !== 'approved')) {
      return { ok: false, error: 'Developer tasdiqlanmagan.' };
    }
    const callerId = isSuperAdmin
      ? SUPER_ADMIN_TELEGRAM_ID
      : developer!.telegramId;
    const res = await submitDeveloperFreeProduct(input, callerId);
    if (!res.product) return { ok: false, error: res.error };
    setProducts(res.allProducts);
    setRemoteDevProducts((prev) => [res.product!, ...prev]);
    if (isSuperAdmin) void loadDeveloperAndModeration(activeTelegramId);
    return { ok: true };
  };

  const handleUpdateDeveloperProduct = async (
    productId: string,
    input: ProductInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const isSuperAdmin = activeTelegramId === SUPER_ADMIN_TELEGRAM_ID;
    if (!isSuperAdmin && (!developer || developer.status !== 'approved')) {
      return { ok: false, error: 'Developer tasdiqlanmagan.' };
    }
    const callerId = isSuperAdmin
      ? SUPER_ADMIN_TELEGRAM_ID
      : developer!.telegramId;
    const res = await updateDeveloperFreeProduct(productId, input, callerId);
    if (!res.product) return { ok: false, error: res.error };
    setProducts(res.allProducts);
    setRemoteDevProducts((prev) =>
      prev.map((p) => (p.id === res.product!.id ? res.product! : p))
    );
    if (isSuperAdmin) void loadDeveloperAndModeration(activeTelegramId);
    return { ok: true };
  };

  const handleDeleteDeveloperProduct = (id: string) => {
    void removeDeveloperProduct(id, activeTelegramId).then((next) => {
      setProducts(next);
      setRemoteDevProducts((prev) => prev.filter((p) => p.id !== id));
    });
    setReviews(localReviewRepository.deleteReviewsForProduct(id));
    if (selectedProductId === id) setSelectedProductId(null);
  };

  const handleModerateDeveloper = async (
    telegramId: string,
    status: Extract<ModerationStatus, 'approved' | 'rejected'>
  ) => {
    await moderateDeveloperApplication(telegramId, status, activeTelegramId);
    await loadDeveloperAndModeration(activeTelegramId);
  };

  const handleModerateProduct = async (
    productId: string,
    status: Extract<ModerationStatus, 'approved' | 'rejected'>
  ) => {
    const next = await moderateSubmittedProduct(productId, status, activeTelegramId);
    setProducts(next);
    await loadDeveloperAndModeration(activeTelegramId);
  };

  const handleSignOut = () => {
    clearLocalTelegramId();
    setActiveTelegramId('');
    setDeveloper(null);
    setRemoteDevProducts([]);
    setPendingDevelopers([]);
    setPendingProducts([]);
    setOpenPublisherOnProfile(false);
  };

  const handleSaveStoreDownloadLinks = async (nextLinks: StoreDownloadLinks) => {
    const res = await saveStoreDownloadLinks(nextLinks, activeTelegramId);
    if (!res.error) setStoreDownloadLinks(res.links);
    return res;
  };

  if (isAdminRoute) {
    return (
      <AdminPanel
        products={products}
        reviews={reviews}
        totalUsersCount={totalUsersCount}
        totalDownloadsCount={totalDownloadsCount}
        onAddProduct={handleAddProduct}
        onUpdateProduct={handleUpdateProduct}
        onDeleteProduct={handleDeleteProduct}
        onDeleteReview={handleDeleteReview}
        onToggleFeatured={handleToggleFeatured}
        onResetDemo={handleResetDemo}
        onNavigateHome={() => navigate('/')}
      />
    );
  }

  const isSuperAdminActive = activeTelegramId === SUPER_ADMIN_TELEGRAM_ID;

  return (
    <div className="relative min-h-screen bg-[#050507] text-[#F8FAFC] flex flex-col overflow-x-clip">
      {/* Persistent Deep Obsidian Space + Volumetric Dynamic Product Aura + Kinetic Chrome Watermark */}
      <SpatialBackdrop auraColor={activeAuraColor} />

      {/* Minimal Floating Spatial Navigation Header */}
      <SpatialHeader
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setShowProfileView(false);
          setActiveCategory(cat);
        }}
        onLogoClick={handleLogoHome}
        onOpenSearch={() => setIsSearchOpen(true)}
        showCategoryBar={!showProfileView}
      />

      {/* Main Content Layer */}
      <div className="relative z-10 flex-1 flex flex-col">
        {showProfileView ? (
          <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 pt-4 pb-16 space-y-6">
            <div>
              <button
                type="button"
                onClick={() => {
                  setShowProfileView(false);
                  setOpenPublisherOnProfile(false);
                }}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-full border border-white/[0.12] bg-white/[0.04] text-xs font-medium text-[#E2E8F0] backdrop-blur-xl hover:bg-white/[0.1] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to Showcase</span>
              </button>
            </div>

            <div className="rounded-3xl border border-white/[0.1] bg-[rgba(12,13,20,0.86)] p-2 sm:p-4 backdrop-blur-2xl shadow-2xl">
              <div className="rounded-2xl bg-white text-[#202124] overflow-hidden">
                <ProfileView
                  activeTelegramId={activeTelegramId}
                  developer={developer}
                  developerProducts={developerProducts}
                  officialProducts={products.filter((p) => p.source === 'official')}
                  isLoadingStatus={isLoadingDevStatus}
                  pendingDevelopers={pendingDevelopers}
                  pendingProducts={pendingProducts}
                  isLoadingModeration={isLoadingModeration}
                  t={t}
                  initialOpenPublisher={openPublisherOnProfile}
                  onResetOpenPublisher={() => setOpenPublisherOnProfile(false)}
                  onConnectTelegramId={handleConnectTelegramId}
                  onRefreshStatus={() =>
                    void loadDeveloperAndModeration(activeTelegramId)
                  }
                  onSubmitApplication={handleSubmitDeveloperApplication}
                  onSignOut={handleSignOut}
                  onPublishProduct={handlePublishDeveloperProduct}
                  onUpdateProduct={handleUpdateDeveloperProduct}
                  onDeleteProduct={handleDeleteDeveloperProduct}
                  onSelectProduct={(p) => setSelectedProductId(p.id)}
                  onRefreshModeration={() =>
                    void loadDeveloperAndModeration(activeTelegramId)
                  }
                  onModerateDeveloper={handleModerateDeveloper}
                  onModerateProduct={handleModerateProduct}
                />
              </div>
            </div>
          </div>
        ) : (
          <main className="flex-1 flex flex-col justify-between pt-3 sm:pt-5 pb-10">
            {/* Compact Hero Stage Header & View Switcher */}
            <div className="mx-auto flex w-full max-w-[1360px] flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 pb-4 sm:pb-6">
              <div className="text-center sm:text-left">
                <h1 className="font-display text-lg sm:text-2xl font-semibold tracking-tight text-[#F8FAFC]">
                  {activeCategory === 'All'
                    ? 'Spatial App Showcase'
                    : activeCategory}
                </h1>
              </div>

              {/* Sleek Floating View Switcher: Spatial 3D vs Bento Grid */}
              <div
                role="group"
                aria-label="Showcase view mode"
                className="glass-obsidian-nav inline-flex items-center gap-1 rounded-full p-1"
              >
                <button
                  type="button"
                  onClick={() => handleViewModeChange('spatial')}
                  aria-pressed={viewMode === 'spatial'}
                  className={`relative inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    viewMode === 'spatial'
                      ? 'text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {viewMode === 'spatial' && (
                    <motion.span
                      layoutId="spatial-view-toggle-bg"
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 30,
                      }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] shadow-[0_0_18px_rgba(99,102,241,0.5)]"
                    />
                  )}
                  <Orbit className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                  <span className="relative z-10">Spatial 3D</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleViewModeChange('bento')}
                  aria-pressed={viewMode === 'bento'}
                  className={`relative inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    viewMode === 'bento'
                      ? 'text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {viewMode === 'bento' && (
                    <motion.span
                      layoutId="spatial-view-toggle-bg"
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 30,
                      }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] shadow-[0_0_18px_rgba(99,102,241,0.5)]"
                    />
                  )}
                  <LayoutGrid
                    className="relative z-10 h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  <span className="relative z-10">Bento Grid</span>
                </button>
              </div>
            </div>

            {/* Active View Stage */}
            <AnimatePresence mode="wait">
              {viewMode === 'spatial' ? (
                <motion.div
                  key={`arch-${activeCategory}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="flex-1 flex flex-col justify-center py-2 sm:py-4"
                >
                  <SpatialArchCarousel
                    products={visibleProducts}
                    onActiveProductChange={setActiveCarouselProduct}
                    onHoverProduct={setHoveredProduct}
                    onSelectProduct={(p) => setSelectedProductId(p.id)}
                    onTrackAction={handleTrackProductAction}
                    onResetFilter={() => setActiveCategory('All')}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key={`bento-${activeCategory}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="flex-1 pt-2"
                >
                  <SpatialBentoGrid
                    products={visibleProducts}
                    onHoverProduct={setHoveredProduct}
                    onSelectProduct={(p) => setSelectedProductId(p.id)}
                    onTrackAction={handleTrackProductAction}
                    onResetFilter={() => setActiveCategory('All')}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        )}

        {/* Quiet Obsidian Glass Footer */}
        <footer className="relative z-10 border-t border-white/[0.08] bg-[#050507]/70 backdrop-blur-xl">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#94A3B8]">
            <span className="tabular-nums text-[#64748B]">© 2026 Waney &amp; Co</span>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setIsInstallModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-white transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.downloadAppButton}</span>
              </button>

              <a
                href="https://t.me/waneyco_devsbot"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-white transition-colors whitespace-nowrap"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Support</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  setShowProfileView(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-white transition-colors whitespace-nowrap"
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.tabProfile}</span>
              </button>

              {/* Quiet Language Switcher: UZ · RU · EN */}
              <div
                role="group"
                aria-label="Language"
                className="inline-flex items-center gap-1 pl-2 border-l border-white/[0.1]"
              >
                {LANGUAGES.map((lang) => {
                  const active = language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleLanguageChange(lang.code)}
                      aria-pressed={active}
                      className={`px-1.5 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        active
                          ? 'text-[#A5B4FC]'
                          : 'text-[#64748B] hover:text-[#E2E8F0]'
                      }`}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Spatial Glass Product Detail Modal */}
      <SpatialDetailModal
        product={selectedProduct}
        reviews={selectedProduct ? reviewsByProduct[selectedProduct.id] ?? [] : []}
        ratingSummary={
          selectedProduct
            ? ratingSummaries[selectedProduct.id] ?? {
                average: 0,
                totalCount: 0,
                distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
              }
            : {
                average: 0,
                totalCount: 0,
                distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
              }
        }
        t={t}
        onClose={() => setSelectedProductId(null)}
        onDeveloperClick={() => {
          setSelectedProductId(null);
          setActiveCategory('All');
        }}
        onSubmitReview={handleSubmitReview}
        onTrackAction={handleTrackProductAction}
      />

      {/* Instant ⌘K Spotlight Search Modal */}
      <SpotlightSearchModal
        isOpen={isSearchOpen}
        products={approvedProducts}
        onClose={() => setIsSearchOpen(false)}
        onSelectProduct={(p) => setSelectedProductId(p.id)}
        onTrackAction={handleTrackProductAction}
      />

      {/* Universal Cross-Platform App Install Modal */}
      <AppInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        detectedOS={detectedOS}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        onInstallPWA={install}
        downloadLinks={storeDownloadLinks}
        isSuperAdmin={isSuperAdminActive}
        onSaveDownloadLinks={handleSaveStoreDownloadLinks}
        t={t}
      />
    </div>
  );
}
