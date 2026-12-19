import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

const CURRENT_BUILD_ID =
  typeof __APP_BUILD_ID__ === 'string' && __APP_BUILD_ID__
    ? __APP_BUILD_ID__
    : '';
const RELOAD_GUARD_KEY = 'waney_reloaded_build_id';
const CHECK_COOLDOWN_MS = 15_000;
const PERIODIC_CHECK_MS = 10 * 60 * 1000;

let isReloading = false;
let lastVersionCheckAt = 0;

function reloadOnce(targetBuildId?: string): void {
  if (isReloading) return;
  if (targetBuildId) {
    try {
      if (window.sessionStorage.getItem(RELOAD_GUARD_KEY) === targetBuildId) {
        return;
      }
      window.sessionStorage.setItem(RELOAD_GUARD_KEY, targetBuildId);
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }
  isReloading = true;
  window.location.reload();
}

async function clearStaleCachesAndReload(targetBuildId: string): Promise<void> {
  try {
    if ('caches' in window) {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => !name.includes('fonts'))
          .map((name) => caches.delete(name))
      );
    }
  } catch {
    // Ignore cache cleanup failures and still reload
  }
  reloadOnce(targetBuildId);
}

async function checkForNewBuild(force = false): Promise<void> {
  if (!CURRENT_BUILD_ID || typeof fetch !== 'function') return;

  const now = Date.now();
  if (!force && now - lastVersionCheckAt < CHECK_COOLDOWN_MS) return;
  lastVersionCheckAt = now;

  try {
    const res = await fetch(`/version.json?t=${now}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return;

    const data = (await res.json()) as { buildId?: unknown };
    const remoteBuildId =
      typeof data.buildId === 'string' ? data.buildId.trim() : '';

    if (remoteBuildId && remoteBuildId !== CURRENT_BUILD_ID) {
      await clearStaleCachesAndReload(remoteBuildId);
    }
  } catch {
    // Ignore offline or transient network errors during update check
  }
}

async function triggerServiceWorkerUpdate(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations.map((registration) => registration.update().catch(() => {}))
    );
  } catch {
    // Ignore SW update check errors in restricted browsers/iFrames
  }
}

function setupAutoUpdater(): void {
  if ('serviceWorker' in navigator) {
    let hasActiveController = Boolean(navigator.serviceWorker.controller);

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hasActiveController) {
        hasActiveController = true;
        return;
      }
      reloadOnce();
    });

    try {
      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            void registration.update().catch(() => {});
          }
        },
        onRegisterError() {
          // Non-SW fallback (version.json check) continues to run
        },
      });
    } catch {
      // Ignore registration failures in unsupported environments
    }
  }

  const runUpdateCheck = (force = false) => {
    void triggerServiceWorkerUpdate();
    void checkForNewBuild(force);
  };

  // Immediate check on app load
  runUpdateCheck(true);

  // Re-check whenever tab or installed PWA becomes visible/focused again
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      runUpdateCheck(false);
    }
  });

  window.addEventListener('focus', () => {
    runUpdateCheck(false);
  });

  // Periodic background check while open
  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      runUpdateCheck(true);
    }
  }, PERIODIC_CHECK_MS);
}

setupAutoUpdater();

createRoot(document.getElementById('root')!).render(<App />);
