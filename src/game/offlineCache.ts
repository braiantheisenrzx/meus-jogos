import {
  BOSS_ARCHETYPES,
  ENEMY_ARCHETYPES,
  IMAGE_ASSETS,
  STARTERS,
  getAnimDataUrl,
  getPokeApiSpriteUrl,
  getPortraitUrl,
  getWalkSheetUrl,
} from './constants';
import { UPLOADED_SHEET_URLS } from './uploadedIconSheets';

const LOCAL_CACHE_NAME = 'same-origin-assets-cache';
const SPRITE_CACHE_NAME = 'pokemon-sprites-cache';
const OFFLINE_PACK_META_KEY = 'masmorra_offline_pack_meta_v1';

export interface OfflinePackProgress {
  done: number;
  total: number;
  succeeded: number;
  failed: number;
}

export interface OfflineCacheStatus {
  supported: boolean;
  swActive: boolean;
  cachedLocalCount: number;
  cachedSpriteCount: number;
  totalPackUrls: number;
  isFullyCached: boolean;
  lastSyncedAt: number | null;
}

function getLocalAssetUrls(): string[] {
  return Array.from(
    new Set([
      IMAGE_ASSETS.dungeonBackdrop,
      IMAGE_ASSETS.guildWorkbench,
      ...Object.values(UPLOADED_SHEET_URLS),
      '/pwa-192x192.png',
      '/pwa-512x512.png',
      '/icon.svg',
    ])
  );
}

/**
 * Prioritized sprite URLs so the entire core roster, enemies, and bosses
 * can render 100% offline without internet access.
 */
function getCoreSpriteUrls(limit?: number): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const push = (url: string) => {
    if (!seen.has(url)) {
      seen.add(url);
      urls.push(url);
    }
  };

  // 1. All playable starters (portrait + walk sheet + anim xml)
  for (const st of STARTERS) {
    push(getPortraitUrl(st.dexId, 'Normal', false));
    push(getWalkSheetUrl(st.dexId, false));
    push(getAnimDataUrl(st.dexId, false));
    if (st.pokeApiSpriteId) {
      push(getPokeApiSpriteUrl(st.pokeApiSpriteId, false));
    }
  }

  // 2. All bosses (portrait + walk sheet + anim xml)
  for (const boss of BOSS_ARCHETYPES) {
    push(getPortraitUrl(boss.dexId, 'Normal', false));
    push(getWalkSheetUrl(boss.dexId, false));
    push(getAnimDataUrl(boss.dexId, false));
    if (boss.pokeApiSpriteId) {
      push(getPokeApiSpriteUrl(boss.pokeApiSpriteId, false));
    }
  }

  // 3. All regular enemy archetypes (walk sheet + anim xml)
  for (const enemy of ENEMY_ARCHETYPES) {
    push(getWalkSheetUrl(enemy.dexId, false));
    push(getAnimDataUrl(enemy.dexId, false));
  }

  return typeof limit === 'number' ? urls.slice(0, limit) : urls;
}

function readLastSyncedAt(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_PACK_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { syncedAt?: unknown };
    return typeof parsed.syncedAt === 'number' ? parsed.syncedAt : null;
  } catch {
    return null;
  }
}

function saveLastSyncedAt(ts: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_PACK_META_KEY, JSON.stringify({ syncedAt: ts }));
  } catch {
    // ignore quota errors
  }
}

async function cacheUrlIfMissing(cache: Cache, url: string): Promise<boolean> {
  try {
    const existing = await cache.match(url);
    if (existing) return true;

    const isExternal = /^https?:\/\//i.test(url);
    const req = new Request(url, {
      mode: isExternal ? 'cors' : 'same-origin',
      credentials: 'omit',
    });
    const resp = await fetch(req);
    if (resp.ok || resp.type === 'opaque') {
      await cache.put(url, resp.clone());
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function getOfflineCacheStatus(): Promise<OfflineCacheStatus> {
  const localUrls = getLocalAssetUrls();
  const spriteUrls = getCoreSpriteUrls();
  const totalPackUrls = localUrls.length + spriteUrls.length;

  if (typeof window === 'undefined' || !('caches' in window)) {
    return {
      supported: false,
      swActive: false,
      cachedLocalCount: 0,
      cachedSpriteCount: 0,
      totalPackUrls,
      isFullyCached: false,
      lastSyncedAt: readLastSyncedAt(),
    };
  }

  let swActive = false;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      swActive = Boolean(reg?.active || navigator.serviceWorker.controller);
    }
  } catch {
    swActive = false;
  }

  try {
    const [localCache, spriteCache] = await Promise.all([
      caches.open(LOCAL_CACHE_NAME),
      caches.open(SPRITE_CACHE_NAME),
    ]);
    const [localKeys, spriteKeys] = await Promise.all([
      localCache.keys(),
      spriteCache.keys(),
    ]);
    const cachedLocalCount = localKeys.length;
    const cachedSpriteCount = spriteKeys.length;
    const isFullyCached =
      cachedLocalCount >= Math.max(1, localUrls.length - 1) &&
      cachedSpriteCount >= Math.floor(spriteUrls.length * 0.75);

    return {
      supported: true,
      swActive,
      cachedLocalCount,
      cachedSpriteCount,
      totalPackUrls,
      isFullyCached,
      lastSyncedAt: readLastSyncedAt(),
    };
  } catch {
    return {
      supported: false,
      swActive,
      cachedLocalCount: 0,
      cachedSpriteCount: 0,
      totalPackUrls,
      isFullyCached: false,
      lastSyncedAt: readLastSyncedAt(),
    };
  }
}

/**
 * Downloads and stores all local artwork + core Pokémon sprites into the browser's
 * Cache Storage (the exact same cache names Workbox uses) so the game runs 100% offline.
 */
export async function downloadOfflinePack(
  onProgress?: (progress: OfflinePackProgress) => void
): Promise<OfflinePackProgress> {
  const localUrls = getLocalAssetUrls();
  const spriteUrls = getCoreSpriteUrls();
  const tasks: Array<{ url: string; external: boolean }> = [
    ...localUrls.map((url) => ({ url, external: false })),
    ...spriteUrls.map((url) => ({ url, external: true })),
  ];

  const total = tasks.length;
  let done = 0;
  let succeeded = 0;
  let failed = 0;

  if (typeof window === 'undefined' || !('caches' in window)) {
    return { done: 0, total, succeeded: 0, failed: total };
  }

  const [localCache, spriteCache] = await Promise.all([
    caches.open(LOCAL_CACHE_NAME),
    caches.open(SPRITE_CACHE_NAME),
  ]);

  let cursor = 0;
  const CONCURRENCY = 6;

  const worker = async () => {
    while (cursor < tasks.length) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        break;
      }
      const idx = cursor++;
      const task = tasks[idx];
      const ok = await cacheUrlIfMissing(
        task.external ? spriteCache : localCache,
        task.url
      );
      done++;
      if (ok) succeeded++;
      else failed++;
      onProgress?.({ done, total, succeeded, failed });
    }
  };

  onProgress?.({ done: 0, total, succeeded: 0, failed: 0 });
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  if (succeeded > 0) {
    saveLastSyncedAt(Date.now());
  }

  return { done, total, succeeded, failed };
}

let quietWarmStarted = false;

/**
 * Gently caches local backgrounds, uploaded icon sheets, and the initial starter/enemy
 * sprites in the background while online so even first-time users can immediately go offline.
 */
export function warmEssentialOfflineAssetsQuietly(selectedStarterDexId?: string): void {
  if (
    quietWarmStarted ||
    typeof window === 'undefined' ||
    !('caches' in window) ||
    !navigator.onLine
  ) {
    return;
  }
  quietWarmStarted = true;

  const runWarmup = async () => {
    try {
      const [localCache, spriteCache] = await Promise.all([
        caches.open(LOCAL_CACHE_NAME),
        caches.open(SPRITE_CACHE_NAME),
      ]);

      // Always cache all local artwork & icon sheets first
      for (const url of getLocalAssetUrls()) {
        if (!navigator.onLine) return;
        await cacheUrlIfMissing(localCache, url);
      }

      // Warm selected starter + first 16 essential sprites (starters + early dungeon enemies)
      const prioritySprites: string[] = [];
      if (selectedStarterDexId) {
        prioritySprites.push(
          getPortraitUrl(selectedStarterDexId, 'Normal', false),
          getPortraitUrl(selectedStarterDexId, 'Determined', false),
          getPortraitUrl(selectedStarterDexId, 'Happy', false),
          getPortraitUrl(selectedStarterDexId, 'Pain', false),
          getWalkSheetUrl(selectedStarterDexId, false),
          getAnimDataUrl(selectedStarterDexId, false)
        );
      }
      for (const url of getCoreSpriteUrls(42)) {
        if (!prioritySprites.includes(url)) {
          prioritySprites.push(url);
        }
      }

      let cursor = 0;
      const worker = async () => {
        while (cursor < prioritySprites.length) {
          if (!navigator.onLine) return;
          const url = prioritySprites[cursor++];
          await cacheUrlIfMissing(spriteCache, url);
        }
      };
      await Promise.all([worker(), worker(), worker()]);
    } catch {
      // Non-fatal background warmup
    }
  };

  const idleWin = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void;
  };
  if (typeof idleWin.requestIdleCallback === 'function') {
    idleWin.requestIdleCallback(
      () => {
        void runWarmup();
      },
      { timeout: 3500 },
    );
  } else {
    globalThis.setTimeout(() => {
      void runWarmup();
    }, 1800);
  }
}
