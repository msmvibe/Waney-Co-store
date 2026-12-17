import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type ClientOS = 'windows' | 'macos' | 'android' | 'ios';

const DISMISS_STORAGE_KEY = 'waney_pwa_banner_dismissed_v1';
const AUTO_PROMPT_SESSION_KEY = 'waney_pwa_auto_prompted_v1';

let capturedDeferredPrompt: BeforeInstallPromptEvent | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    capturedDeferredPrompt = e as BeforeInstallPromptEvent;
  });
  window.addEventListener('appinstalled', () => {
    capturedDeferredPrompt = null;
  });
}

export function detectClientOS(): ClientOS {
  if (typeof window === 'undefined') return 'windows';
  const ua = window.navigator.userAgent.toLowerCase();
  const maxTouch = window.navigator.maxTouchPoints || 0;
  if (/iphone|ipad|ipod/.test(ua) || (ua.includes('macintosh') && maxTouch > 1)) {
    return 'ios';
  }
  if (/android/.test(ua)) {
    return 'android';
  }
  if (/macintosh|mac os x|mac_powerpc/.test(ua)) {
    return 'macos';
  }
  return 'windows';
}

function readDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function readAutoPromptAttempted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(AUTO_PROMPT_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markAutoPromptAttempted(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(AUTO_PROMPT_SESSION_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(() => capturedDeferredPrompt);
  const [isInstalled, setIsInstalled] = useState(false);
  const [detectedOS, setDetectedOS] = useState<ClientOS>(() => detectClientOS());
  const [isDismissed, setIsDismissed] = useState<boolean>(readDismissed);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const checkStandalone = () =>
      mediaQuery.matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;

    setIsInstalled(checkStandalone());
    setDetectedOS(detectClientOS());

    if (capturedDeferredPrompt) {
      setDeferredPrompt(capturedDeferredPrompt);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const evt = e as BeforeInstallPromptEvent;
      capturedDeferredPrompt = evt;
      setDeferredPrompt(evt);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      capturedDeferredPrompt = null;
      setDeferredPrompt(null);
    };

    const handleDisplayModeChange = () => {
      setIsInstalled(checkStandalone());
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery.addEventListener('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery.removeEventListener('change', handleDisplayModeChange);
    };
  }, []);

  const install = useCallback(async (): Promise<boolean> => {
    const targetPrompt = deferredPrompt || capturedDeferredPrompt;
    if (!targetPrompt) return false;
    markAutoPromptAttempted();
    capturedDeferredPrompt = null;
    setDeferredPrompt(null);
    try {
      await targetPrompt.prompt();
      const { outcome } = await targetPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [deferredPrompt]);

  // Automatically trigger the native 1-click install prompt on the user's first tap/click when available
  useEffect(() => {
    const activePrompt = deferredPrompt || capturedDeferredPrompt;
    if (
      !activePrompt ||
      isInstalled ||
      detectedOS === 'ios' ||
      readAutoPromptAttempted()
    ) {
      return;
    }

    const handleFirstInteraction = (e: MouseEvent) => {
      if (
        e.target instanceof Element &&
        e.target.closest('[data-pwa-install-trigger="true"]')
      ) {
        return;
      }
      markAutoPromptAttempted();
      void install();
    };

    window.addEventListener('click', handleFirstInteraction, {
      once: true,
      passive: true,
    });

    return () => {
      window.removeEventListener('click', handleFirstInteraction);
    };
  }, [deferredPrompt, isInstalled, detectedOS, install]);

  const dismiss = useCallback(() => {
    setIsDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  return {
    isInstallable: Boolean(deferredPrompt || capturedDeferredPrompt),
    isInstalled,
    isIOS: detectedOS === 'ios',
    detectedOS,
    isDismissed,
    install,
    dismiss,
  };
}
