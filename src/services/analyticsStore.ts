const VISITOR_ID_KEY = 'waney_store_visitor_id_v1';
const ANALYTICS_STORAGE_KEY = 'waney_store_analytics_v1';

export interface StoreAnalyticsState {
  totalUsersCount: number;
  totalDownloadsCount: number;
  downloadsByProduct: Record<string, number>;
}

const DEFAULT_ANALYTICS: StoreAnalyticsState = {
  totalUsersCount: 1,
  totalDownloadsCount: 0,
  downloadsByProduct: {},
};

function readAnalyticsFromStorage(): StoreAnalyticsState {
  if (typeof window === 'undefined') return DEFAULT_ANALYTICS;
  try {
    const raw = window.localStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return DEFAULT_ANALYTICS;
    const parsed = JSON.parse(raw) as Partial<StoreAnalyticsState>;
    return {
      totalUsersCount:
        typeof parsed.totalUsersCount === 'number' && parsed.totalUsersCount > 0
          ? parsed.totalUsersCount
          : 1,
      totalDownloadsCount:
        typeof parsed.totalDownloadsCount === 'number' &&
        parsed.totalDownloadsCount >= 0
          ? parsed.totalDownloadsCount
          : 0,
      downloadsByProduct:
        parsed.downloadsByProduct &&
        typeof parsed.downloadsByProduct === 'object'
          ? parsed.downloadsByProduct
          : {},
    };
  } catch {
    return DEFAULT_ANALYTICS;
  }
}

function writeAnalyticsToStorage(state: StoreAnalyticsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures
  }
}

export function getOrCreateVisitorId(): { visitorId: string; isNew: boolean } {
  if (typeof window === 'undefined') {
    return { visitorId: 'ssr-visitor', isNew: false };
  }
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing) {
      return { visitorId: existing, isNew: false };
    }
    const created = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_ID_KEY, created);
    return { visitorId: created, isNew: true };
  } catch {
    return { visitorId: 'anon-visitor', isNew: false };
  }
}

export function getStoredAnalytics(): StoreAnalyticsState {
  return readAnalyticsFromStorage();
}

export async function registerStoreVisit(): Promise<StoreAnalyticsState> {
  const { visitorId, isNew } = getOrCreateVisitorId();
  const current = readAnalyticsFromStorage();

  let next = current;
  if (isNew) {
    const hasExistingData = window.localStorage.getItem(ANALYTICS_STORAGE_KEY);
    next = {
      ...current,
      totalUsersCount: hasExistingData ? current.totalUsersCount + 1 : 1,
    };
    writeAnalyticsToStorage(next);
  } else if (!window.localStorage.getItem(ANALYTICS_STORAGE_KEY)) {
    writeAnalyticsToStorage(next);
  }

  try {
    const res = await fetch('/api/analytics/visit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'same-origin',
      body: JSON.stringify({ visitorId }),
    });
    if (res.ok) {
      const serverData = (await res.json()) as {
        totalUsers?: number;
        totalDownloads?: number;
        productDownloads?: Record<string, number>;
      };
      const merged: StoreAnalyticsState = {
        totalUsersCount: Math.max(
          next.totalUsersCount,
          typeof serverData.totalUsers === 'number' ? serverData.totalUsers : 0
        ),
        totalDownloadsCount: Math.max(
          next.totalDownloadsCount,
          typeof serverData.totalDownloads === 'number'
            ? serverData.totalDownloads
            : 0
        ),
        downloadsByProduct: {
          ...next.downloadsByProduct,
          ...(serverData.productDownloads ?? {}),
        },
      };
      writeAnalyticsToStorage(merged);
      return merged;
    }
  } catch {
    // Offline/preview fallback relies cleanly on localStorage
  }

  return next;
}

export async function fetchSyncedAnalytics(): Promise<StoreAnalyticsState> {
  const local = readAnalyticsFromStorage();
  try {
    const res = await fetch('/api/analytics', {
      credentials: 'same-origin',
    });
    if (res.ok) {
      const serverData = (await res.json()) as {
        totalUsers?: number;
        totalDownloads?: number;
        productDownloads?: Record<string, number>;
      };
      const merged: StoreAnalyticsState = {
        totalUsersCount: Math.max(
          local.totalUsersCount,
          typeof serverData.totalUsers === 'number' ? serverData.totalUsers : 0
        ),
        totalDownloadsCount: Math.max(
          local.totalDownloadsCount,
          typeof serverData.totalDownloads === 'number'
            ? serverData.totalDownloads
            : 0
        ),
        downloadsByProduct: {
          ...local.downloadsByProduct,
          ...(serverData.productDownloads ?? {}),
        },
      };
      writeAnalyticsToStorage(merged);
      return merged;
    }
  } catch {
    // Ignore transient fetch failures
  }
  return local;
}

export function recordProductDownloadLocally(
  productId: string
): StoreAnalyticsState {
  const current = readAnalyticsFromStorage();
  const next: StoreAnalyticsState = {
    ...current,
    totalDownloadsCount: current.totalDownloadsCount + 1,
    downloadsByProduct: {
      ...current.downloadsByProduct,
      [productId]: (current.downloadsByProduct[productId] ?? 0) + 1,
    },
  };
  writeAnalyticsToStorage(next);

  void fetch('/api/analytics/download', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    credentials: 'same-origin',
    body: JSON.stringify({ productId }),
  }).catch(() => {
    // Ignore transient network errors; localStorage already updated
  });

  return next;
}

export function formatCompactCount(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  if (safe >= 1_000_000) {
    const m = (safe / 1_000_000).toFixed(1).replace(/\.0$/, '');
    return `${m}M+`;
  }
  if (safe >= 1000) {
    const k = (safe / 1000).toFixed(1).replace(/\.0$/, '');
    return `${k}K+`;
  }
  if (safe === 0) return '0';
  return `${safe}+`;
}
