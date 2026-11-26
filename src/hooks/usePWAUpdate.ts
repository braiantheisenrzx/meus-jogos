import { useCallback, useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

let swInitialized = false;
let swUpdateFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let swRegistration: ServiceWorkerRegistration | null = null;
let globalUpdateAvailable = false;
const updateListeners = new Set<(available: boolean) => void>();

function notifyUpdateListeners(available: boolean): void {
  globalUpdateAvailable = available;
  for (const fn of updateListeners) fn(available);
}

function initPwaAutoUpdater(): void {
  if (swInitialized || typeof window === 'undefined') return;
  swInitialized = true;

  try {
    swUpdateFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        notifyUpdateListeners(true);
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        swRegistration = registration;

        const checkNow = () => {
          void registration.update().catch(() => {
            // ignore offline update check failures
          });
        };

        // Check immediately, every 60s, and whenever the user returns to the installed app
        checkNow();
        window.setInterval(checkNow, 60_000);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            checkNow();
          }
        });
        window.addEventListener('focus', checkNow);
      },
    });

    if ('serviceWorker' in navigator) {
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading) return;
        reloading = true;
        window.location.reload();
      });
    }
  } catch {
    // Service worker unavailable in restricted contexts
  }
}

export function usePWAUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(globalUpdateAvailable);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    initPwaAutoUpdater();
    const listener = (available: boolean) => setUpdateAvailable(available);
    updateListeners.add(listener);
    setUpdateAvailable(globalUpdateAvailable);
    return () => {
      updateListeners.delete(listener);
    };
  }, []);

  const applyAppUpdate = useCallback(async () => {
    if (updating) return;
    setUpdating(true);
    try {
      if (swRegistration) {
        await swRegistration.update().catch(() => undefined);
      }
      if (swUpdateFn) {
        await swUpdateFn(true).catch(() => undefined);
      }
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((name) => !name.includes('pokemon-sprites-cache') && !name.includes('google-fonts'))
            .map((name) => caches.delete(name))
        );
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
      }
    } finally {
      window.location.reload();
    }
  }, [updating]);

  return {
    updateAvailable,
    updating,
    applyAppUpdate,
  };
}
