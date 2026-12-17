import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ORDERED_CATEGORIES,
  type BottomTab,
  type DeveloperRegistrationInput,
  type ModerationStatus,
  type ProductCategory,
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
import { StoreHeader } from './components/StoreHeader';
import { AppInstallModal } from './components/AppInstallModal';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { BottomNavBar } from './components/BottomNavBar';
import { HeroSpotlightBanner } from './components/HeroSpotlightBanner';
import { CategoryRowSection } from './components/CategoryRowSection';
import { CategoryFullPageView } from './components/CategoryFullPageView';
import { GooglePlayDetailView } from './components/GooglePlayDetailView';
import { WaneyStoreView } from './components/WaneyStoreView';
import { SearchView } from './components/SearchView';
import { CommunityView } from './components/CommunityView';
import { ProfileView } from './components/ProfileView';
import { AdminPanel } from './components/AdminPanel';

gsap.registerPlugin(ScrollTrigger);

const LANG_STORAGE_KEY = 'waney_store_language_v1';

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
  const [remoteDevProducts, setRemoteDevProducts] = useState<StoreProduct[]>(
    []
  );
  const [isLoadingDevStatus, setIsLoadingDevStatus] = useState(false);
  const [pendingDevelopers, setPendingDevelopers] = useState<StoreDeveloper[]>(
    []
  );
  const [pendingProducts, setPendingProducts] = useState<StoreProduct[]>([]);
  const [isLoadingModeration, setIsLoadingModeration] = useState(false);
  const [language, setLanguage] = useState<AppLanguage>(readInitialLanguage);
  const [bottomTab, setBottomTab] = useState<BottomTab>('all');
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );
  const [openPublisherOnProfile, setOpenPublisherOnProfile] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [storeDownloadLinks, setStoreDownloadLinks] =
    useState<StoreDownloadLinks>({
      androidApkUrl: '',
      windowsInstallerUrl: '',
      macosInstallerUrl: '',
    });
  const lenisRef = useRef<Lenis | null>(null);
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

  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const isAdminRoute = normalizedPath === '/admin';

  // Fetch approved Supabase products and optional store download links on mount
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

  const loadDeveloperAndModeration = useCallback(
    async (tgId: string) => {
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
    },
    []
  );

  useEffect(() => {
    if (!isAdminRoute) {
      void loadDeveloperAndModeration(activeTelegramId);
    }
  }, [activeTelegramId, isAdminRoute, loadDeveloperAndModeration]);

  // Track unique store visitors & sync analytics with backend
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

  // Lenis + GSAP ScrollTrigger smooth scrolling
  useEffect(() => {
    if (isAdminRoute) return;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (tVal) => Math.min(1, 1.001 - Math.pow(2, -10 * tVal)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isAdminRoute]);

  const scrollToTop = () => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    ScrollTrigger.refresh();
  };

  const navigate = (targetPath: string) => {
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
      setPathname(targetPath);
    }
    scrollToTop();
  };

  const approvedProducts = useMemo(
    () => products.filter((p) => (p.status ?? 'approved') === 'approved'),
    [products]
  );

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

  const featuredProducts = useMemo(() => {
    const sortedLatest = [...approvedProducts].sort((a, b) =>
      (b.createdAt || b.updatedAt).localeCompare(a.createdAt || a.updatedAt)
    );
    const flagged = sortedLatest.filter((p) => p.isFeatured);
    return flagged.length > 0 ? flagged : sortedLatest.slice(0, 5);
  }, [approvedProducts]);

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
      if (!map[rev.productId]) {
        map[rev.productId] = [];
      }
      map[rev.productId].push(rev);
    }
    return map;
  }, [reviews]);

  const ratingSummaries = useMemo(() => {
    const summaries: Record<string, RatingSummary> = {};
    for (const product of products) {
      summaries[product.id] = computeRatingSummary(
        reviewsByProduct[product.id] ?? []
      );
    }
    return summaries;
  }, [products, reviewsByProduct]);

  const productsByCategory = useMemo(() => {
    const grouped: Record<ProductCategory, StoreProduct[]> = {
      'Mobile Apps': [],
      'PC Apps': [],
      Games: [],
      Websites: [],
      'Telegram Bots': [],
    };
    for (const item of approvedProducts) {
      if (grouped[item.category]) {
        grouped[item.category].push(item);
      }
    }
    return grouped;
  }, [approvedProducts]);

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
      return {
        ok: false,
        error: res.error || 'Mahsulotni saqlashda xatolik.',
      };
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
      {
        ...input,
        status: input.status ?? 'approved',
      },
      SUPER_ADMIN_TELEGRAM_ID
    );
    if (!res.product) {
      return {
        ok: false,
        error: res.error || 'Mahsulotni yangilashda xatolik.',
      };
    }
    setProducts(res.allProducts);
    return { ok: true };
  };

  const handleDeleteProduct = (id: string) => {
    setProducts(localProductRepository.deleteProduct(id));
    void removeDeveloperProduct(id, SUPER_ADMIN_TELEGRAM_ID);
    setReviews(localReviewRepository.deleteReviewsForProduct(id));
    if (selectedProductId === id) {
      setSelectedProductId(null);
    }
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
    setSearchQuery('');
    setSelectedCategory(null);
    setSelectedProductId(null);
    setOpenPublisherOnProfile(false);
    setBottomTab('all');
    navigate('/');
  };

  const handleSelectBottomTab = (tab: BottomTab) => {
    setSelectedProductId(null);
    setSelectedCategory(null);
    if (tab !== 'profile') {
      setOpenPublisherOnProfile(false);
    }
    setBottomTab(tab);
    scrollToTop();
  };

  const handleConnectTelegramId = (telegramId: string) => {
    saveLocalTelegramId(telegramId);
    setActiveTelegramId(telegramId);
  };

  const handleSubmitDeveloperApplication = async (
    input: DeveloperRegistrationInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await submitDeveloperApplication(input);
    if (!res.developer) {
      return { ok: false, error: res.error };
    }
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
    if (!res.product) {
      return { ok: false, error: res.error };
    }
    setProducts(res.allProducts);
    setRemoteDevProducts((prev) => [res.product!, ...prev]);
    if (isSuperAdmin) {
      void loadDeveloperAndModeration(activeTelegramId);
    }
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
    if (!res.product) {
      return { ok: false, error: res.error };
    }
    setProducts(res.allProducts);
    setRemoteDevProducts((prev) =>
      prev.map((p) => (p.id === res.product!.id ? res.product! : p))
    );
    if (isSuperAdmin) {
      void loadDeveloperAndModeration(activeTelegramId);
    }
    return { ok: true };
  };

  const handleDeleteDeveloperProduct = (id: string) => {
    void removeDeveloperProduct(id, activeTelegramId).then((next) => {
      setProducts(next);
      setRemoteDevProducts((prev) => prev.filter((p) => p.id !== id));
    });
    setReviews(localReviewRepository.deleteReviewsForProduct(id));
    if (selectedProductId === id) {
      setSelectedProductId(null);
    }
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
    const next = await moderateSubmittedProduct(
      productId,
      status,
      activeTelegramId
    );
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

  const handleHeaderDownloadClick = () => {
    if (isInstallable && !isInstalled && detectedOS !== 'ios') {
      void install().then((accepted) => {
        if (!accepted) {
          setIsInstallModalOpen(true);
        }
      });
      return;
    }
    setIsInstallModalOpen(true);
  };

  const handleSaveStoreDownloadLinks = async (nextLinks: StoreDownloadLinks) => {
    const res = await saveStoreDownloadLinks(nextLinks, activeTelegramId);
    if (!res.error) {
      setStoreDownloadLinks(res.links);
    }
    return res;
  };

  return (
    <>
      <div className="min-h-screen bg-white text-[#202124] flex flex-col pb-24 overflow-x-clip">
      <StoreHeader
        language={language}
        onChangeLanguage={handleLanguageChange}
        onLogoClick={handleLogoHome}
        downloadLabel={t.downloadAppButton}
        moreOptionsAria={t.moreInstallOptionsAria}
        showDownloadButton={!isInstalled}
        isSuperAdmin={isSuperAdminActive}
        onDownloadClick={handleHeaderDownloadClick}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
      />
      <PWAInstallBanner t={t} />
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

      {selectedProduct ? (
        <GooglePlayDetailView
          product={selectedProduct}
          reviews={reviewsByProduct[selectedProduct.id] ?? []}
          ratingSummary={
            ratingSummaries[selectedProduct.id] ?? {
              average: 0,
              totalCount: 0,
              distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
            }
          }
          t={t}
          onBack={() => {
            setSelectedProductId(null);
            scrollToTop();
          }}
          onDeveloperClick={(source) => {
            setSelectedProductId(null);
            setSelectedCategory(null);
            setBottomTab(source === 'community' ? 'community' : 'official');
            scrollToTop();
          }}
          onSelectCategory={(cat) => {
            setSelectedProductId(null);
            setSelectedCategory(cat);
            scrollToTop();
          }}
          onSubmitReview={handleSubmitReview}
          onTrackAction={handleTrackProductAction}
        />
      ) : selectedCategory ? (
        <CategoryFullPageView
          category={selectedCategory}
          products={productsByCategory[selectedCategory]}
          ratingSummaries={ratingSummaries}
          t={t}
          onBack={() => {
            setSelectedCategory(null);
            scrollToTop();
          }}
          onSelectProduct={(p) => {
            setSelectedProductId(p.id);
            scrollToTop();
          }}
        />
      ) : bottomTab === 'official' ? (
        <WaneyStoreView
          products={approvedProducts}
          ratingSummaries={ratingSummaries}
          t={t}
          onSelectProduct={(p) => {
            setSelectedProductId(p.id);
            scrollToTop();
          }}
        />
      ) : bottomTab === 'search' ? (
        <SearchView
          products={approvedProducts}
          ratingSummaries={ratingSummaries}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          t={t}
          onSelectProduct={(p) => {
            setSelectedProductId(p.id);
            scrollToTop();
          }}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            scrollToTop();
          }}
        />
      ) : bottomTab === 'community' ? (
        <CommunityView
          products={approvedProducts}
          ratingSummaries={ratingSummaries}
          t={t}
          onSelectProduct={(p) => {
            setSelectedProductId(p.id);
            scrollToTop();
          }}
        />
      ) : bottomTab === 'profile' ? (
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
          onRefreshStatus={() => void loadDeveloperAndModeration(activeTelegramId)}
          onSubmitApplication={handleSubmitDeveloperApplication}
          onSignOut={handleSignOut}
          onPublishProduct={handlePublishDeveloperProduct}
          onUpdateProduct={handleUpdateDeveloperProduct}
          onDeleteProduct={handleDeleteDeveloperProduct}
          onSelectProduct={(p) => {
            setSelectedProductId(p.id);
            scrollToTop();
          }}
          onRefreshModeration={() =>
            void loadDeveloperAndModeration(activeTelegramId)
          }
          onModerateDeveloper={handleModerateDeveloper}
          onModerateProduct={handleModerateProduct}
        />
      ) : (
        <main className="flex-1 pb-10">
          <HeroSpotlightBanner
            featuredItems={featuredProducts}
            allProducts={approvedProducts}
            t={t}
            onSelectProduct={(p) => {
              setSelectedProductId(p.id);
              scrollToTop();
            }}
            onTrackAction={handleTrackProductAction}
            onBrowseCategories={() => {
              const target = document.getElementById('store-categories');
              if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
          />

          <div id="store-categories" className="divide-y divide-[#F1F3F4]">
            {ORDERED_CATEGORIES.map((category) => (
              <CategoryRowSection
                key={category}
                category={category}
                products={productsByCategory[category]}
                ratingSummaries={ratingSummaries}
                t={t}
                onOpenCategory={(cat) => {
                  setSelectedCategory(cat);
                  scrollToTop();
                }}
                onSelectProduct={(p) => {
                  setSelectedProductId(p.id);
                  scrollToTop();
                }}
              />
            ))}
          </div>
        </main>
      )}

        {/* Quiet Google Play White Footer */}
        <footer className="border-t border-[#E8EAED] bg-white">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-5 flex items-center text-xs text-[#5F6368]">
            <span className="tabular-nums">© 2026 Waney &amp; Co</span>
          </div>
        </footer>
      </div>

      {/* Fixed 5-Tab Bottom Navigation Bar */}
      <BottomNavBar
        activeTab={bottomTab}
        onSelectTab={handleSelectBottomTab}
        t={t}
      />
    </>
  );
}
