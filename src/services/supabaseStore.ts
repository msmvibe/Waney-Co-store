import { createClient, type SupabaseClient } from '@supabase/supabase-js';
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

let browserSupabaseClient: SupabaseClient | null | undefined;

function getBrowserSupabaseClient(): SupabaseClient | null {
  if (browserSupabaseClient !== undefined) return browserSupabaseClient;
  const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
  const key = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) {
    browserSupabaseClient = null;
    return null;
  }
  browserSupabaseClient = createClient(url, key, {
    auth: { persistSession: false },
  });
  return browserSupabaseClient;
}

function getSafeImageExtension(file: File): string {
  const fromName = (file.name.split('.').pop() || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase();
  if (
    fromName &&
    ['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'heic', 'heif'].includes(fromName)
  ) {
    return fromName === 'jpeg' ? 'jpg' : fromName;
  }
  const mime = (file.type || '').toLowerCase();
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/gif') return 'gif';
  if (mime === 'image/avif') return 'avif';
  if (mime === 'image/heic') return 'heic';
  if (mime === 'image/heif') return 'heif';
  return 'png';
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function compressImageWithCanvas(
  file: File,
  maxDimension = 1280,
  quality = 0.8
): Promise<File> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return file;

    const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Prefer WebP at quality 0.8; fallback to JPEG at quality 0.8 if WebP is unsupported
    let compressedBlob = await canvasToBlob(canvas, 'image/webp', quality);
    if (!compressedBlob || compressedBlob.type !== 'image/webp') {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.restore();
      compressedBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
    }

    if (!compressedBlob) return file;

    // Keep original only if it was already within target dimensions and smaller than re-encoded output
    if (scale === 1 && file.size > 0 && file.size <= compressedBlob.size && file.size <= 250 * 1024) {
      return file;
    }

    const outMime = compressedBlob.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
    const outExt = outMime === 'image/webp' ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    return new File([compressedBlob], `${baseName}.${outExt}`, {
      type: outMime,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export async function uploadStoreMediaFile(
  file: File,
  kind: 'screenshot' | 'icon',
  callerTelegramId: string
): Promise<{ url: string | null; error?: string }> {
  if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
    return {
      url: null,
      error: 'Iltimos, PNG, JPG yoki WEBP formatidagi rasm tanlang.',
    };
  }

  const maxDim = kind === 'icon' ? 512 : 1280;
  const preparedFile = await compressImageWithCanvas(file, maxDim, 0.8);
  const safeExt = getSafeImageExtension(preparedFile);

  try {
    const res = await fetch('/api/store/upload-media', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': preparedFile.type || `image/${safeExt === 'jpg' ? 'jpeg' : safeExt}`,
        'X-Media-Kind': kind,
        'X-File-Ext': safeExt,
        'X-Requested-With': 'XMLHttpRequest',
        ...(callerTelegramId ? { 'X-Telegram-Id': callerTelegramId } : {}),
      },
      body: preparedFile,
    });

    const data = (await res.json()) as {
      supabaseConfigured?: boolean;
      url?: string | null;
      error?: string;
    };

    if (!res.ok) {
      return { url: null, error: data.error || 'Faylni yuklab bo‘lmadi.' };
    }

    if (data.supabaseConfigured && data.url) {
      return { url: data.url };
    }

    // Secondary path: direct browser upload to public `store-media` bucket if client env vars are provided
    const browserSupabase = getBrowserSupabaseClient();
    if (browserSupabase) {
      const ownerPrefix = callerTelegramId
        ? `dev-${callerTelegramId.replace(/[^0-9]/g, '')}`
        : 'uploads';
      const randomHex = Math.random().toString(16).slice(2, 10);
      const objectPath = `${ownerPrefix}/${kind}-${Date.now()}-${randomHex}.${safeExt}`;
      const { error: uploadErr } = await browserSupabase.storage
        .from('store-media')
        .upload(objectPath, preparedFile, {
          contentType: preparedFile.type || `image/${safeExt === 'jpg' ? 'jpeg' : safeExt}`,
          upsert: false,
        });
      if (!uploadErr) {
        const { data: pub } = browserSupabase.storage
          .from('store-media')
          .getPublicUrl(objectPath);
        if (pub?.publicUrl) {
          return { url: pub.publicUrl };
        }
      }
    }

    // Fallback when Supabase Storage isn't configured in local preview
    const dataUrl = await readFileAsDataUrl(preparedFile);
    return { url: dataUrl };
  } catch {
    try {
      const dataUrl = await readFileAsDataUrl(preparedFile);
      return { url: dataUrl };
    } catch {
      return { url: null, error: 'Faylni o‘qishda xatolik.' };
    }
  }
}

export async function submitDeveloperFreeProduct(
  input: ProductInput,
  developerTelegramId: string
): Promise<{ product: StoreProduct | null; allProducts: StoreProduct[]; error?: string }> {
  const isSuperAdmin = developerTelegramId === SUPER_ADMIN_TELEGRAM_ID;
  const cleanScreenshots = (input.screenshots ?? [])
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const payload: ProductInput = {
    ...input,
    screenshots: cleanScreenshots,
    previewUrl: input.previewUrl?.trim() || cleanScreenshots[0] || undefined,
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

export async function updateDeveloperFreeProduct(
  productId: string,
  input: ProductInput,
  callerTelegramId: string
): Promise<{ product: StoreProduct | null; allProducts: StoreProduct[]; error?: string }> {
  const isSuperAdmin = callerTelegramId === SUPER_ADMIN_TELEGRAM_ID;
  const cleanScreenshots = (input.screenshots ?? [])
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const payload: ProductInput = {
    ...input,
    screenshots: cleanScreenshots,
    previewUrl: input.previewUrl?.trim() || cleanScreenshots[0] || undefined,
    isFeatured: isSuperAdmin ? Boolean(input.isFeatured) : false,
  };

  try {
    const res = await fetch(
      `/api/store/products/${encodeURIComponent(productId)}`,
      {
        method: 'PUT',
        credentials: 'same-origin',
        headers: buildAuthHeaders(callerTelegramId),
        body: JSON.stringify(payload),
      }
    );
    const data = (await res.json()) as {
      supabaseConfigured?: boolean;
      product?: StoreProduct;
      error?: string;
    };

    if (!res.ok) {
      return {
        product: null,
        allProducts: localProductRepository.listProducts(),
        error: data.error || 'Mahsulotni yangilashda xatolik.',
      };
    }

    if (data.product) {
      const current = localProductRepository.listProducts();
      const exists = current.some((p) => p.id === data.product!.id);
      const next = exists
        ? current.map((p) => (p.id === data.product!.id ? data.product! : p))
        : [data.product, ...current];
      localProductRepository.saveProducts(next);
      return { product: data.product, allProducts: next };
    }
  } catch {
    // Fallback to localStorage persistence
  }

  const next = localProductRepository.updateProduct(productId, payload);
  const updated = next.find((p) => p.id === productId) ?? null;
  return { product: updated, allProducts: next };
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
