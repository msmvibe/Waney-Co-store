import type {
  DeveloperRegistrationInput,
  ModerationStatus,
  ProductInput,
  StoreDeveloper,
  StoreProduct,
} from '../types/product';
import { localProductRepository } from './productStore';

export const SUPER_ADMIN_TELEGRAM_ID = '8764505239';
const USER_ID_STORAGE_KEY = 'waney_user_id';
const LEGACY_TELEGRAM_SESSION_KEY = 'waney_store_telegram_session_v1';
const LOCAL_DEVELOPERS_KEY = 'waney_store_developers_v1';

export function normalizeTelegramUsername(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '')
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_]/g, '');
  return cleaned ? `@${cleaned}` : '';
}

function readOptionalTelegramWebAppUserId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const tgWindow = window as unknown as {
      Telegram?: {
        WebApp?: {
          initDataUnsafe?: { user?: { id?: string | number } };
        };
      };
    };
    const rawId = tgWindow.Telegram?.WebApp?.initDataUnsafe?.user?.id;
    if (rawId === undefined || rawId === null) return '';
    const clean = String(rawId).trim();
    return /^\d{4,20}$/.test(clean) ? clean : '';
  } catch {
    return '';
  }
}

export function resolveAndPersistInitialUserId(): string {
  if (typeof window === 'undefined') return '';

  // 1. Check URL query parameter (?admin=8764505239 strictly)
  try {
    const url = new URL(window.location.href);
    const adminParam = url.searchParams.get('admin')?.trim();
    if (adminParam === SUPER_ADMIN_TELEGRAM_ID) {
      window.localStorage.setItem(USER_ID_STORAGE_KEY, SUPER_ADMIN_TELEGRAM_ID);
      url.searchParams.delete('admin');
      const remainingSearch = url.searchParams.toString();
      const cleanedUrl = `${url.pathname}${remainingSearch ? `?${remainingSearch}` : ''}${url.hash}`;
      window.history.replaceState({}, '', cleanedUrl);
      return SUPER_ADMIN_TELEGRAM_ID;
    }
  } catch {
    // Ignore URL/storage errors
  }

  // 2. Check Telegram WebApp user data if present
  const tgWebAppUserId = readOptionalTelegramWebAppUserId();
  if (tgWebAppUserId) {
    saveLocalTelegramId(tgWebAppUserId);
    return tgWebAppUserId;
  }

  // 3. Check localStorage (waney_user_id, migrating legacy key if present)
  return getActiveTelegramId();
}

export function getActiveTelegramId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const current = window.localStorage.getItem(USER_ID_STORAGE_KEY) || '';
    if (current) return current;
    const legacy = window.localStorage.getItem(LEGACY_TELEGRAM_SESSION_KEY) || '';
    if (legacy) {
      window.localStorage.setItem(USER_ID_STORAGE_KEY, legacy);
      window.localStorage.removeItem(LEGACY_TELEGRAM_SESSION_KEY);
      return legacy;
    }
    return '';
  } catch {
    return '';
  }
}

export function saveLocalTelegramId(telegramId: string): void {
  if (typeof window === 'undefined') return;
  const clean = telegramId.trim();
  if (!/^\d{4,20}$/.test(clean)) return;
  try {
    window.localStorage.setItem(USER_ID_STORAGE_KEY, clean);
  } catch {
    // Ignore storage failures
  }
}

export function clearLocalTelegramId(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(USER_ID_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_TELEGRAM_SESSION_KEY);
  } catch {
    // Ignore storage failures
  }
}

function readLocalDevelopers(): StoreDeveloper[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_DEVELOPERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoreDeveloper[]) : [];
  } catch {
    return [];
  }
}

function writeLocalDevelopers(devs: StoreDeveloper[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_DEVELOPERS_KEY, JSON.stringify(devs));
  } catch {
    // Ignore storage failures
  }
}

function upsertLocalDeveloper(dev: StoreDeveloper): void {
  const existing = readLocalDevelopers();
  const idx = existing.findIndex((d) => d.telegramId === dev.telegramId);
  const next =
    idx >= 0
      ? existing.map((d, i) => (i === idx ? dev : d))
      : [dev, ...existing];
  writeLocalDevelopers(next);
}

function buildAuthHeaders(telegramId: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (telegramId) {
    headers['X-Telegram-Id'] = telegramId;
  }
  return headers;
}

export async function fetchApprovedRemoteProducts(): Promise<
  StoreProduct[] | null
> {
  try {
    const res = await fetch('/api/store/products', {
      credentials: 'same-origin',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      supabaseConfigured?: boolean;
      products?: StoreProduct[];
    };
    if (data.supabaseConfigured && Array.isArray(data.products)) {
      return data.products;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchDeveloperStatus(
  telegramId: string
): Promise<{
  developer: StoreDeveloper | null;
  products: StoreProduct[];
}> {
  if (!telegramId) {
    return { developer: null, products: [] };
  }

  const localDev =
    readLocalDevelopers().find((d) => d.telegramId === telegramId) ?? null;
  const localProds = localProductRepository
    .listProducts()
    .filter((p) => p.developerTelegramId === telegramId);

  try {
    const res = await fetch(
      `/api/store/developer/${encodeURIComponent(telegramId)}`,
      { credentials: 'same-origin' }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        supabaseConfigured?: boolean;
        developer?: StoreDeveloper | null;
        products?: StoreProduct[];
      };
      if (data.supabaseConfigured) {
        if (data.developer) {
          upsertLocalDeveloper(data.developer);
        }
        return {
          developer: data.developer ?? null,
          products: Array.isArray(data.products) ? data.products : [],
        };
      }
    }
  } catch {
    // Fallback to localStorage state cleanly
  }

  return { developer: localDev, products: localProds };
}

export async function submitDeveloperApplication(
  input: DeveloperRegistrationInput
): Promise<{ developer: StoreDeveloper | null; error?: string }> {
  saveLocalTelegramId(input.telegramId);
  try {
    const res = await fetch('/api/store/developers', {
      method: 'POST',
      credentials: 'same-origin',
      headers: buildAuthHeaders(input.telegramId),
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as {
      supabaseConfigured?: boolean;
      developer?: StoreDeveloper;
      error?: string;
    };

    if (!res.ok) {
      return { developer: null, error: data.error || 'Ariza yuborilmadi.' };
    }

    if (data.developer) {
      upsertLocalDeveloper(data.developer);
      return { developer: data.developer };
    }
  } catch {
    // Offline fallback below
  }

  const fallbackDev: StoreDeveloper = {
    id: `dev-${input.telegramId}`,
    telegramId: input.telegramId.trim(),
    fullName: input.fullName.trim(),
    studioName: input.studioName.trim(),
    telegramUsername: normalizeTelegramUsername(input.telegramUsername),
    phoneNumber: input.phoneNumber.trim(),
    bio: input.bio.trim(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  upsertLocalDeveloper(fallbackDev);
  return { developer: fallbackDev };
}

export async function submitDeveloperFreeProduct(
  input: ProductInput,
  developerTelegramId: string
): Promise<{ product: StoreProduct | null; allProducts: StoreProduct[]; error?: string }> {
  const isSuperAdmin = developerTelegramId === SUPER_ADMIN_TELEGRAM_ID;
  const payload: ProductInput = {
    ...input,
    isFeatured: isSuperAdmin ? Boolean(input.isFeatured) : false,
    source: isSuperAdmin && input.source === 'official' ? 'official' : 'community',
    authorName:
      isSuperAdmin && input.source === 'official'
        ? 'Waney & Co'
        : input.authorName,
    developerTelegramId,
    status: isSuperAdmin ? 'approved' : 'pending',
  };

  try {
    const res = await fetch('/api/store/products', {
      method: 'POST',
      credentials: 'same-origin',
      headers: buildAuthHeaders(developerTelegramId),
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      supabaseConfigured?: boolean;
      product?: StoreProduct;
      error?: string;
    };

    if (!res.ok) {
      return {
        product: null,
        allProducts: localProductRepository.listProducts(),
        error: data.error || 'Mahsulotni yuborishda xatolik.',
      };
    }

    if (data.product) {
      const current = localProductRepository.listProducts();
      const withoutDup = current.filter((p) => p.id !== data.product!.id);
      const next = [data.product, ...withoutDup];
      localProductRepository.saveProducts(next);
      return { product: data.product, allProducts: next };
    }
  } catch {
    // Fallback to localStorage persistence
  }

  const next = localProductRepository.addProduct(payload);
  return { product: next[0] ?? null, allProducts: next };
}

export async function removeDeveloperProduct(
  productId: string,
  telegramId: string
): Promise<StoreProduct[]> {
  try {
    await fetch(`/api/store/products/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
      headers: buildAuthHeaders(telegramId),
    });
  } catch {
    // Ignore transient network errors
  }
  return localProductRepository.deleteProduct(productId);
}

export async function fetchPendingModerationQueue(
  adminTelegramId: string
): Promise<{
  pendingDevelopers: StoreDeveloper[];
  pendingProducts: StoreProduct[];
}> {
  const localDevs = readLocalDevelopers().filter((d) => d.status === 'pending');
  const localProds = localProductRepository
    .listProducts()
    .filter((p) => p.status === 'pending');

  try {
    const res = await fetch('/api/store/admin/pending', {
      credentials: 'same-origin',
      headers: buildAuthHeaders(adminTelegramId),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        supabaseConfigured?: boolean;
        pendingDevelopers?: StoreDeveloper[];
        pendingProducts?: StoreProduct[];
      };
      if (data.supabaseConfigured) {
        return {
          pendingDevelopers: data.pendingDevelopers ?? [],
          pendingProducts: data.pendingProducts ?? [],
        };
      }
    }
  } catch {
    // Fallback to local pending queue
  }

  return {
    pendingDevelopers: localDevs,
    pendingProducts: localProds,
  };
}

export async function moderateDeveloperApplication(
  targetTelegramId: string,
  status: Extract<ModerationStatus, 'approved' | 'rejected'>,
  adminTelegramId: string
): Promise<void> {
  const existing = readLocalDevelopers();
  writeLocalDevelopers(
    existing.map((d) =>
      d.telegramId === targetTelegramId
        ? { ...d, status, updatedAt: new Date().toISOString() }
        : d
    )
  );

  try {
    await fetch('/api/store/admin/moderate-developer', {
      method: 'POST',
      credentials: 'same-origin',
      headers: buildAuthHeaders(adminTelegramId),
      body: JSON.stringify({ telegramId: targetTelegramId, status }),
    });
  } catch {
    // Local cache already updated
  }
}

export async function moderateSubmittedProduct(
  productId: string,
  status: Extract<ModerationStatus, 'approved' | 'rejected'>,
  adminTelegramId: string
): Promise<StoreProduct[]> {
  const next = localProductRepository.updateProductStatus(productId, status);

  try {
    await fetch('/api/store/admin/moderate-product', {
      method: 'POST',
      credentials: 'same-origin',
      headers: buildAuthHeaders(adminTelegramId),
      body: JSON.stringify({ productId, status }),
    });
  } catch {
    // Local cache already updated
  }

  return next;
}
