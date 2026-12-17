import type { ProductCategory, ProductInput, StoreProduct } from '../types/product';

export const HERO_BACKDROP_IMAGE =
  '/src/assets/images/light_hero_editorial_stage_1796891516490.jpg';

export const STUDIO_ICON_PRESETS: Record<ProductCategory, string> = {
  'Mobile Apps': '/src/assets/images/light_icon_mobile_1796891517648.jpg',
  'PC Apps': '/src/assets/images/light_icon_pc_1796891518931.jpg',
  Games: '/src/assets/images/light_icon_game_1796891517890.jpg',
  Websites: '/src/assets/images/light_icon_web_1796891519717.jpg',
  'Telegram Bots': '/src/assets/images/light_icon_bot_1796891518735.jpg',
};

export const INITIAL_DEMO_PRODUCTS: StoreProduct[] = [];

const STORAGE_KEY = 'waney_store_products_v4';
const LEGACY_DEMO_IDS = new Set([
  'prod-focusring-mobile',
  'prod-pocketvault-mobile',
  'prod-framedesk-pc',
  'prod-cleancast-pc',
  'prod-monolith-game',
  'prod-orbitchase-game',
  'prod-aether-web',
  'prod-prismpalette-web',
  'prod-pulserelay-bot',
  'prod-briefdigest-bot',
  'comm-toshkent-metro',
  'comm-uzbekprompt-web',
  'comm-noteflow-bot',
]);

function normalizeCategory(rawCategory: string): ProductCategory {
  if (rawCategory === 'Bots' || rawCategory === 'Telegram Bots') {
    return 'Telegram Bots';
  }
  if (rawCategory === 'Mobile Apps') return 'Mobile Apps';
  if (rawCategory === 'PC Apps') return 'PC Apps';
  if (rawCategory === 'Games') return 'Games';
  if (rawCategory === 'Websites') return 'Websites';
  return 'Mobile Apps';
}

function upgradeLegacyAsset(product: StoreProduct): StoreProduct {
  const category = normalizeCategory(String(product.category));
  const isOldAsset =
    !product.iconUrl ||
    product.iconUrl.includes('icon_telegram_bot_') ||
    product.iconUrl.includes('icon_pc_app_') ||
    product.iconUrl.includes('icon_mobile_app_') ||
    product.iconUrl.includes('icon_game_app_') ||
    product.iconUrl.includes('icon_website_app_');

  const isOldHero =
    !product.previewUrl || product.previewUrl.includes('hero_ecosystem_backdrop_');

  const resolvedDownloads =
    typeof product.downloadsCount === 'number' ? product.downloadsCount : 0;

  const resolvedScreenshots = Array.isArray(product.screenshots) && product.screenshots.length > 0
    ? product.screenshots
        .slice(0, 3)
        .map((s) =>
          s.includes('hero_ecosystem_backdrop_')
            ? HERO_BACKDROP_IMAGE
            : s.includes('icon_')
            ? STUDIO_ICON_PRESETS[category]
            : s
        )
    : product.screenshotUrl
    ? [product.screenshotUrl]
    : product.previewUrl
    ? [isOldHero ? HERO_BACKDROP_IMAGE : product.previewUrl]
    : [];

  return {
    ...product,
    category,
    downloadsCount: resolvedDownloads,
    source: product.source === 'community' ? 'community' : 'official',
    authorName:
      product.authorName ||
      (product.source === 'community' ? 'Community Creator' : 'Waney & Co'),
    status:
      product.status === 'pending' || product.status === 'rejected'
        ? product.status
        : 'approved',
    iconUrl: isOldAsset ? STUDIO_ICON_PRESETS[category] : product.iconUrl,
    previewUrl: isOldHero
      ? resolvedScreenshots[0] || HERO_BACKDROP_IMAGE
      : product.previewUrl || resolvedScreenshots[0],
    screenshots: resolvedScreenshots,
  };
}

export interface ProductRepository {
  listProducts(): StoreProduct[];
  saveProducts(products: StoreProduct[]): void;
  addProduct(input: ProductInput): StoreProduct[];
  updateProduct(id: string, input: ProductInput): StoreProduct[];
  updateProductStatus(
    id: string,
    status: 'pending' | 'approved' | 'rejected'
  ): StoreProduct[];
  deleteProduct(id: string): StoreProduct[];
  toggleFeatured(id: string): StoreProduct[];
  incrementDownloads(id: string): StoreProduct[];
  resetToDemo(): StoreProduct[];
}

function readFromStorage(): StoreProduct[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item) => item && !LEGACY_DEMO_IDS.has(String((item as StoreProduct).id)))
          .map((item) => upgradeLegacyAsset(item as StoreProduct));
      }
    }
    return [];
  } catch {
    return [];
  }
}

function writeToStorage(products: StoreProduct[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const localProductRepository: ProductRepository = {
  listProducts(): StoreProduct[] {
    return readFromStorage();
  },

  saveProducts(products: StoreProduct[]): void {
    writeToStorage(products);
  },

  addProduct(input: ProductInput): StoreProduct[] {
    const current = readFromStorage();
    const now = new Date().toISOString();
    const newProduct: StoreProduct = {
      ...input,
      source: input.source ?? 'official',
      authorName: input.authorName ?? 'Waney & Co',
      status: input.status ?? 'approved',
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      downloadsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    const next = [newProduct, ...current];
    writeToStorage(next);
    return next;
  },

  updateProduct(id: string, input: ProductInput): StoreProduct[] {
    const current = readFromStorage();
    const now = new Date().toISOString();

    const next = current.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          ...input,
          updatedAt: now,
        };
      }
      return item;
    });

    writeToStorage(next);
    return next;
  },

  updateProductStatus(
    id: string,
    status: 'pending' | 'approved' | 'rejected'
  ): StoreProduct[] {
    const current = readFromStorage();
    const now = new Date().toISOString();
    const next = current.map((item) =>
      item.id === id ? { ...item, status, updatedAt: now } : item
    );
    writeToStorage(next);
    return next;
  },

  deleteProduct(id: string): StoreProduct[] {
    const current = readFromStorage();
    const next = current.filter((item) => item.id !== id);
    writeToStorage(next);
    return next;
  },

  toggleFeatured(id: string): StoreProduct[] {
    const current = readFromStorage();
    const now = new Date().toISOString();

    const next = current.map((item) => {
      if (item.id === id) {
        return { ...item, isFeatured: !item.isFeatured, updatedAt: now };
      }
      return item;
    });

    writeToStorage(next);
    return next;
  },

  incrementDownloads(id: string): StoreProduct[] {
    const current = readFromStorage();
    const next = current.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          downloadsCount: (item.downloadsCount ?? 0) + 1,
        };
      }
      return item;
    });

    writeToStorage(next);
    return next;
  },

  resetToDemo(): StoreProduct[] {
    writeToStorage(INITIAL_DEMO_PRODUCTS);
    return INITIAL_DEMO_PRODUCTS;
  },
};

export interface PlatformDownloadOption {
  os: 'android' | 'windows' | 'mac' | 'web';
  label: 'Android' | 'Windows' | 'macOS' | 'Web';
  href: string;
}

export function getSmartAppDownloadUrl(
  productId: string,
  os?: 'android' | 'windows' | 'mac' | 'web'
): string {
  const base = `/api/download/app/${encodeURIComponent(productId)}`;
  return os ? `${base}?os=${os}` : base;
}

export function getProductPlatformBadges(
  product: Pick<
    StoreProduct,
    'id' | 'actionUrl' | 'androidUrl' | 'windowsUrl' | 'macUrl'
  >
): PlatformDownloadOption[] {
  const list: PlatformDownloadOption[] = [];
  if (product.androidUrl) {
    list.push({
      os: 'android',
      label: 'Android',
      href: getSmartAppDownloadUrl(product.id, 'android'),
    });
  }
  if (product.windowsUrl) {
    list.push({
      os: 'windows',
      label: 'Windows',
      href: getSmartAppDownloadUrl(product.id, 'windows'),
    });
  }
  if (product.macUrl) {
    list.push({
      os: 'mac',
      label: 'macOS',
      href: getSmartAppDownloadUrl(product.id, 'mac'),
    });
  }
  if (product.actionUrl) {
    list.push({
      os: 'web',
      label: 'Web',
      href: getSmartAppDownloadUrl(product.id, 'web'),
    });
  }
  return list.length > 1 ? list : [];
}
