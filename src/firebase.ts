import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Unsubscribe,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  ACHIEVEMENTS,
  BOSS_ARCHETYPES,
  ENEMY_ARCHETYPES,
  MAX_DUNGEON_WAVE,
  MAX_GAME_WAVE,
  POKEMON_SKINS,
  SKIN_UNLOCK_SCORE_THRESHOLD,
  STARTERS,
  getCurrentIsoWeekKey,
  getMaxWaveForMode,
} from './game/constants';
import { STORY_TOTAL_CHAPTERS } from './game/storyMode';
import {
  createEmptyGuildUpgrades,
  evaluateAndUnlockAchievements,
  getPokemonUpgrades,
  sanitizeGuildUpgrades,
  sanitizePokemonScoresMap,
  sanitizePokemonUpgradesMap,
  sanitizeSelectedSkins,
  sanitizeUnlockedAchievements,
  sanitizeUnlockedSkins,
} from './game/storage';
import {
  GameDifficulty,
  GameMode,
  GuildUpgradeLevels,
  PlayerProgress,
  PokemonTypeId,
  PvpVictoryEntry,
  RankingEntry,
  StarterId,
} from './game/types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

// Startup connectivity validation (skipped cleanly when offline)
async function testConnection(): Promise<void> {
  if (isBrowserOffline()) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      !isBrowserOffline() &&
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.warn('Firebase offline mode active — using local save.');
    }
  }
}
void testConnection();

export async function signInWithGoogle(): Promise<User> {
  if (isBrowserOffline()) {
    throw new Error('offline');
  }
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

function sanitizeDisplayName(name: string | null | undefined): string {
  const cleaned = (name ?? 'Explorador').trim().replace(/\s+/g, ' ');
  return cleaned.length > 0 ? cleaned.slice(0, 32) : 'Explorador';
}

export function getEmailNickname(user: User | null | undefined): string {
  if (!user) return 'Explorador';
  const email = user.email?.trim() ?? '';
  if (email.length > 0) {
    const localPart = email.split('@')[0]?.trim() ?? '';
    if (localPart.length > 0) {
      return sanitizeDisplayName(localPart);
    }
  }
  return sanitizeDisplayName(user.displayName || 'Explorador');
}

function clampInt(val: number, min: number, max: number): number {
  const n = Number.isFinite(val) ? Math.floor(val) : min;
  return Math.max(min, Math.min(max, n));
}

function buildSanitizedPokemonUpgrades(
  progress: PlayerProgress
): Partial<Record<StarterId, GuildUpgradeLevels>> {
  const result: Partial<Record<StarterId, GuildUpgradeLevels>> = {};
  for (const starter of STARTERS) {
    if (
      progress.unlockedStarters.includes(starter.id) ||
      progress.pokemonUpgrades?.[starter.id]
    ) {
      const u = getPokemonUpgrades(progress, starter.id);
      result[starter.id] = {
        vitality: clampInt(u.vitality, 0, 5),
        power: clampInt(u.power, 0, 5),
        agility: clampInt(u.agility, 0, 5),
        magnet: clampInt(u.magnet, 0, 4),
        fortune: clampInt(u.fortune, 0, 4),
      };
    }
  }
  return result;
}

function buildSanitizedProfileFields(uid: string, progress: PlayerProgress) {
  const pokemonUpgrades = buildSanitizedPokemonUpgrades(progress);
  const activeUpgrades =
    pokemonUpgrades[progress.selectedStarter] ??
    sanitizeGuildUpgrades(progress.guildUpgrades);
  const pokemonScores = sanitizePokemonScoresMap(progress.pokemonScores);
  const unlockedSkins = sanitizeUnlockedSkins(progress.unlockedSkins);
  const selectedSkins = sanitizeSelectedSkins(
    progress.selectedSkins,
    unlockedSkins
  );

  return {
    userId: uid,
    displayName: sanitizeDisplayName(progress.displayName),
    coinsBank: clampInt(progress.coinsBank, 0, 10000000),
    unconvertedScore: clampInt(progress.unconvertedScore, 0, 100000000),
    totalScoreEarned: clampInt(progress.totalScoreEarned, 0, 1000000000),
    bestScore: clampInt(progress.bestScore, 0, 50000000),
    bestWave: clampInt(
      progress.bestWave <= MAX_DUNGEON_WAVE ? progress.bestWave : 0,
      0,
      MAX_DUNGEON_WAVE
    ),
    bestKo: clampInt(progress.bestKo, 0, 500000),
    bestTimeSec: clampInt(progress.bestTimeSec, 0, 86400),
    totalRuns: clampInt(progress.totalRuns, 0, 100000),
    totalKo: clampInt(progress.totalKo, 0, 50000000),
    totalBossesDefeated: clampInt(progress.totalBossesDefeated, 0, 1000000),
    victoriesCount: clampInt(progress.victoriesCount, 0, 100000),
    unlockedAchievements: sanitizeUnlockedAchievements(progress.unlockedAchievements),
    selectedStarter: progress.selectedStarter.slice(0, 24),
    selectedShiny: Boolean(progress.selectedShiny),
    unlockedStarters: Array.from(new Set(progress.unlockedStarters)).slice(0, 80),
    unlockedShinies: Array.from(new Set(progress.unlockedShinies)).slice(0, 80),
    guildUpgrades: {
      vitality: clampInt(activeUpgrades.vitality, 0, 5),
      power: clampInt(activeUpgrades.power, 0, 5),
      agility: clampInt(activeUpgrades.agility, 0, 5),
      magnet: clampInt(activeUpgrades.magnet, 0, 4),
      fortune: clampInt(activeUpgrades.fortune, 0, 4),
    },
    pokemonUpgrades,
    pokemonScores,
    unlockedSkins,
    selectedSkins,
    discoveredDexIds: Array.from(new Set(progress.discoveredDexIds)).slice(0, 360),
    arceusGachaResetV1: true,
  };
}

const TESTER_FULL_UNLOCK_EMAILS = new Set(['apocalipticoarmagedon48@gmail.com']);
const TESTER_FULL_UNLOCK_NAMES = new Set(['braian']);
const TESTER_MIN_COINS = 500000;

export function isTesterFullUnlockUser(
  user: User | null | undefined,
  displayName?: string | null
): boolean {
  const normalizedProfileName = displayName?.trim().toLowerCase() ?? '';
  if (TESTER_FULL_UNLOCK_NAMES.has(normalizedProfileName)) {
    return true;
  }
  if (!user || !user.emailVerified) return false;
  const email = user.email?.trim().toLowerCase() ?? '';
  if (TESTER_FULL_UNLOCK_EMAILS.has(email)) return true;
  const googleName = user.displayName?.trim().toLowerCase() ?? '';
  if (TESTER_FULL_UNLOCK_NAMES.has(googleName)) return true;
  const emailPrefix = email.split('@')[0] ?? '';
  if (TESTER_FULL_UNLOCK_NAMES.has(emailPrefix)) return true;
  return false;
}

export function applyTesterFullUnlocks(progress: PlayerProgress): PlayerProgress {
  const allStarterIds = STARTERS.map((s) => s.id);
  const allSkinIds = POKEMON_SKINS.map((s) => s.id);
  const allAchievementIds = ACHIEVEMENTS.map((a) => a.id);
  const allDexIds = Array.from(
    new Set([
      ...progress.discoveredDexIds,
      ...STARTERS.map((s) => s.dexId),
      ...ENEMY_ARCHETYPES.map((e) => e.dexId),
      ...BOSS_ARCHETYPES.map((b) => b.dexId),
    ])
  ).slice(0, 220);

  const pokemonUpgrades: Partial<Record<StarterId, GuildUpgradeLevels>> = {
    ...progress.pokemonUpgrades,
  };
  const pokemonScores: Partial<Record<StarterId, number>> = {
    ...progress.pokemonScores,
  };
  for (const starter of STARTERS) {
    if (!pokemonUpgrades[starter.id]) {
      pokemonUpgrades[starter.id] = createEmptyGuildUpgrades();
    }
    pokemonScores[starter.id] = Math.max(
      pokemonScores[starter.id] ?? 0,
      SKIN_UNLOCK_SCORE_THRESHOLD
    );
  }

  return {
    ...progress,
    coinsBank: Math.max(progress.coinsBank, TESTER_MIN_COINS),
    unlockedStarters: allStarterIds,
    unlockedShinies: allStarterIds,
    unlockedSkins: allSkinIds,
    unlockedAchievements: allAchievementIds,
    discoveredDexIds: allDexIds,
    pokemonUpgrades,
    pokemonScores,
    storyHighestChapter: Math.max(progress.storyHighestChapter ?? 0, STORY_TOTAL_CHAPTERS),
  };
}

export async function loadAndSyncCloudProfile(
  user: User,
  localProgress: PlayerProgress
): Promise<PlayerProgress> {
  if (isBrowserOffline()) {
    return localProgress;
  }
  const path = `players/${user.uid}`;
  const ref = doc(db, 'players', user.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    if (isBrowserOffline()) return localProgress;
    handleFirestoreError(error, OperationType.GET, path);
  }

  const emailNick = getEmailNickname(user);
  const googleProfileName = user.displayName
    ? sanitizeDisplayName(user.displayName)
    : null;
  const localName = sanitizeDisplayName(localProgress.displayName);
  const isDefaultLocalName =
    localName === 'Explorador' ||
    (googleProfileName !== null && localName === googleProfileName);

  const fallbackName = isDefaultLocalName ? emailNick : localName;

  if (!snap.exists()) {
    const baseMerged: PlayerProgress = {
      ...localProgress,
      displayName: fallbackName,
    };
    const merged = isTesterFullUnlockUser(user, baseMerged.displayName)
      ? applyTesterFullUnlocks(baseMerged)
      : baseMerged;
    const fields = buildSanitizedProfileFields(user.uid, merged);
    try {
      await setDoc(ref, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return merged;
  }

  const cloud = snap.data() as Record<string, unknown>;
  const cloudNeedsArceusReset = cloud.arceusGachaResetV1 !== true;
  const rawCloudStarters = Array.isArray(cloud.unlockedStarters)
    ? (cloud.unlockedStarters as StarterId[])
    : [];
  const cloudStarters = cloudNeedsArceusReset
    ? rawCloudStarters.filter((id) => id !== 'arceus')
    : rawCloudStarters;
  const rawCloudShinies = Array.isArray(cloud.unlockedShinies)
    ? (cloud.unlockedShinies as StarterId[])
    : [];
  const cloudShinies = cloudNeedsArceusReset
    ? rawCloudShinies.filter((id) => id !== 'arceus')
    : rawCloudShinies;
  const cloudDiscovered = Array.isArray(cloud.discoveredDexIds)
    ? (cloud.discoveredDexIds as string[])
    : [];
  const cloudLegacyUpgrades = sanitizeGuildUpgrades(cloud.guildUpgrades);
  const mergedUnlockedStarters = Array.from(
    new Set([...localProgress.unlockedStarters, ...cloudStarters])
  ).slice(0, 80) as StarterId[];

  const cloudPokemonUpgrades = sanitizePokemonUpgradesMap(
    cloud.pokemonUpgrades,
    cloudLegacyUpgrades,
    cloudStarters.length > 0 ? cloudStarters : mergedUnlockedStarters
  );

  const mergedPokemonUpgrades: Partial<Record<StarterId, GuildUpgradeLevels>> = {};
  for (const starter of STARTERS) {
    const id = starter.id;
    const isUnlocked = mergedUnlockedStarters.includes(id);
    const localU = localProgress.pokemonUpgrades?.[id];
    const cloudU = cloudPokemonUpgrades[id];
    if (isUnlocked || localU || cloudU) {
      const l = localU ? sanitizeGuildUpgrades(localU) : createEmptyGuildUpgrades();
      const c = cloudU ? sanitizeGuildUpgrades(cloudU) : createEmptyGuildUpgrades();
      mergedPokemonUpgrades[id] = {
        vitality: Math.max(l.vitality, c.vitality),
        power: Math.max(l.power, c.power),
        agility: Math.max(l.agility, c.agility),
        magnet: Math.max(l.magnet, c.magnet),
        fortune: Math.max(l.fortune, c.fortune),
      };
    }
  }

  const activeMergedUpgrades =
    mergedPokemonUpgrades[localProgress.selectedStarter] ??
    createEmptyGuildUpgrades();

  const cloudPokemonScores = sanitizePokemonScoresMap(cloud.pokemonScores);
  const mergedPokemonScores: Partial<Record<StarterId, number>> = {};
  for (const starter of STARTERS) {
    const id = starter.id;
    const lScore = localProgress.pokemonScores?.[id] ?? 0;
    const cScore = cloudPokemonScores[id] ?? 0;
    const maxScore = Math.max(lScore, cScore);
    if (maxScore > 0) {
      mergedPokemonScores[id] = Math.min(1000000000, Math.floor(maxScore));
    }
  }

  const cloudUnlockedSkins = sanitizeUnlockedSkins(cloud.unlockedSkins);
  const mergedUnlockedSkins = sanitizeUnlockedSkins([
    ...localProgress.unlockedSkins,
    ...cloudUnlockedSkins,
  ]);
  const cloudSelectedSkins = sanitizeSelectedSkins(
    cloud.selectedSkins,
    mergedUnlockedSkins
  );
  if (cloudNeedsArceusReset && cloudSelectedSkins.arceus) {
    delete cloudSelectedSkins.arceus;
  }
  const localSelectedSkins = sanitizeSelectedSkins(
    localProgress.selectedSkins,
    mergedUnlockedSkins
  );
  const mergedSelectedSkins: Partial<Record<StarterId, string>> = {
    ...cloudSelectedSkins,
    ...localSelectedSkins,
  };
  if (!mergedUnlockedStarters.includes('arceus') && mergedSelectedSkins.arceus) {
    delete mergedSelectedSkins.arceus;
  }

  const rawCloudName =
    typeof cloud.displayName === 'string' && cloud.displayName.trim().length > 0
      ? sanitizeDisplayName(cloud.displayName)
      : null;
  const isDefaultCloudName =
    !rawCloudName ||
    rawCloudName === 'Explorador' ||
    (googleProfileName !== null && rawCloudName === googleProfileName);
  const resolvedDisplayName = isDefaultCloudName ? fallbackName : rawCloudName;

  const cloudAchievements = sanitizeUnlockedAchievements(cloud.unlockedAchievements);
  const mergedPreAchievements: PlayerProgress = {
    ...localProgress,
    displayName: resolvedDisplayName,
    coinsBank: Math.max(
      localProgress.coinsBank,
      typeof cloud.coinsBank === 'number' ? cloud.coinsBank : 0
    ),
    unconvertedScore: Math.max(
      localProgress.unconvertedScore,
      typeof cloud.unconvertedScore === 'number' ? cloud.unconvertedScore : 0
    ),
    totalScoreEarned: Math.max(
      localProgress.totalScoreEarned,
      typeof cloud.totalScoreEarned === 'number' ? cloud.totalScoreEarned : 0
    ),
    bestScore: Math.max(
      localProgress.bestScore,
      typeof cloud.bestScore === 'number' ? cloud.bestScore : 0
    ),
    bestWave: Math.max(
      localProgress.bestWave <= MAX_DUNGEON_WAVE ? localProgress.bestWave : 0,
      typeof cloud.bestWave === 'number' && cloud.bestWave <= MAX_DUNGEON_WAVE
        ? cloud.bestWave
        : 0
    ),
    bestKo: Math.max(
      localProgress.bestKo,
      typeof cloud.bestKo === 'number' ? cloud.bestKo : 0
    ),
    bestTimeSec: Math.max(
      localProgress.bestTimeSec,
      typeof cloud.bestTimeSec === 'number' ? cloud.bestTimeSec : 0
    ),
    totalRuns: Math.max(
      localProgress.totalRuns,
      typeof cloud.totalRuns === 'number' ? cloud.totalRuns : 0
    ),
    totalKo: Math.max(
      localProgress.totalKo,
      typeof cloud.totalKo === 'number' ? cloud.totalKo : 0
    ),
    totalBossesDefeated: Math.max(
      localProgress.totalBossesDefeated,
      typeof cloud.totalBossesDefeated === 'number' ? cloud.totalBossesDefeated : 0
    ),
    victoriesCount: Math.max(
      localProgress.victoriesCount,
      typeof cloud.victoriesCount === 'number' ? cloud.victoriesCount : 0
    ),
    unlockedAchievements: sanitizeUnlockedAchievements([
      ...localProgress.unlockedAchievements,
      ...cloudAchievements,
    ]),
    selectedStarter: mergedUnlockedStarters.includes(localProgress.selectedStarter)
      ? localProgress.selectedStarter
      : 'pikachu',
    selectedShiny:
      mergedUnlockedStarters.includes(localProgress.selectedStarter) &&
      localProgress.selectedShiny,
    unlockedStarters: mergedUnlockedStarters,
    unlockedShinies: Array.from(
      new Set([...localProgress.unlockedShinies, ...cloudShinies])
    )
      .filter((id) => mergedUnlockedStarters.includes(id))
      .slice(0, 80) as StarterId[],
    guildUpgrades: { ...activeMergedUpgrades },
    pokemonUpgrades: mergedPokemonUpgrades,
    pokemonScores: mergedPokemonScores,
    unlockedSkins: mergedUnlockedSkins,
    selectedSkins: mergedSelectedSkins,
    discoveredDexIds: Array.from(
      new Set([...localProgress.discoveredDexIds, ...cloudDiscovered])
    ).slice(0, 220),
    arceusGachaResetV1: true,
  };

  const mergedWithAchievements =
    !Array.isArray(cloud.unlockedAchievements) && mergedPreAchievements.totalRuns > 0
      ? evaluateAndUnlockAchievements(mergedPreAchievements).progress
      : mergedPreAchievements;

  const merged = isTesterFullUnlockUser(user, mergedWithAchievements.displayName)
    ? applyTesterFullUnlocks(mergedWithAchievements)
    : mergedWithAchievements;

  // Push merged state back to cloud & clean any ranking entries above final wave
  await saveCloudProfile(user.uid, merged);
  void purgeOverMaxWaveRankings(user);
  return merged;
}

export async function saveCloudProfile(
  uid: string,
  progress: PlayerProgress
): Promise<void> {
  if (isBrowserOffline()) return;
  const path = `players/${uid}`;
  const ref = doc(db, 'players', uid);
  const fields = buildSanitizedProfileFields(uid, progress);

  try {
    await updateDoc(ref, {
      displayName: fields.displayName,
      coinsBank: fields.coinsBank,
      unconvertedScore: fields.unconvertedScore,
      totalScoreEarned: fields.totalScoreEarned,
      bestScore: fields.bestScore,
      bestWave: fields.bestWave,
      bestKo: fields.bestKo,
      bestTimeSec: fields.bestTimeSec,
      totalRuns: fields.totalRuns,
      totalKo: fields.totalKo,
      totalBossesDefeated: fields.totalBossesDefeated,
      victoriesCount: fields.victoriesCount,
      unlockedAchievements: fields.unlockedAchievements,
      selectedStarter: fields.selectedStarter,
      selectedShiny: fields.selectedShiny,
      unlockedStarters: fields.unlockedStarters,
      unlockedShinies: fields.unlockedShinies,
      guildUpgrades: fields.guildUpgrades,
      pokemonUpgrades: fields.pokemonUpgrades,
      pokemonScores: fields.pokemonScores,
      unlockedSkins: fields.unlockedSkins,
      selectedSkins: fields.selectedSkins,
      discoveredDexIds: fields.discoveredDexIds,
      arceusGachaResetV1: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // If doc did not exist yet, create cleanly
    if (error instanceof Error && error.message.includes('No document to update')) {
      try {
        await setDoc(ref, {
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (createErr) {
        handleFirestoreError(createErr, OperationType.CREATE, path);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function normalizeRankingDifficulty(val: unknown): GameDifficulty {
  if (val === 'easy' || val === 'hard') return val;
  return 'normal';
}

export async function submitRankingEntry(
  user: User,
  playerName: string,
  payload: {
    score: number;
    wave: number;
    koCount: number;
    durationSec: number;
    starterId: StarterId;
    starterDexId: string;
    pokemonType: PokemonTypeId;
    isShiny: boolean;
    difficulty?: GameDifficulty;
  },
  mode: GameMode = 'dungeon'
): Promise<void> {
  const collectionName =
    mode === 'tower_defense'
      ? 'td_rankings'
      : mode === 'arena'
        ? 'arena_rankings'
        : 'rankings';
  const prefix =
    mode === 'tower_defense' ? 'td' : mode === 'arena' ? 'arena' : 'run';
  const entryId = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `${collectionName}/${entryId}`;
  const ref = doc(db, collectionName, entryId);
  const safeDexId = /^[0-9]{4}$/.test(payload.starterDexId)
    ? payload.starterDexId
    : '0025';
  const safeDifficulty = normalizeRankingDifficulty(payload.difficulty);

  const resolvedPlayerName =
    playerName && playerName.trim().length > 0 && playerName.trim() !== 'Explorador'
      ? sanitizeDisplayName(playerName)
      : getEmailNickname(user);

  try {
    await setDoc(ref, {
      userId: user.uid,
      playerName: resolvedPlayerName,
      score: clampInt(payload.score, 0, 50000000),
      wave: clampInt(payload.wave, 1, getMaxWaveForMode(mode)),
      koCount: clampInt(payload.koCount, 0, 500000),
      durationSec: clampInt(payload.durationSec, 0, 86400),
      starterId: payload.starterId,
      starterDexId: safeDexId,
      pokemonType: payload.pokemonType,
      isShiny: Boolean(payload.isShiny),
      difficulty: safeDifficulty,
      weekKey: getCurrentIsoWeekKey(),
      isPublic: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitPvpVictoryEntry(
  user: User,
  playerName: string,
  payload: {
    roundWins: number;
    totalRounds: number;
    koCount: number;
    durationSec: number;
    starterId: StarterId;
    starterDexId: string;
    pokemonType: PokemonTypeId;
    isShiny: boolean;
  }
): Promise<void> {
  const entryId = `pvp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `pvp_rankings/${entryId}`;
  const ref = doc(db, 'pvp_rankings', entryId);
  const safeDexId = /^[0-9]{4}$/.test(payload.starterDexId)
    ? payload.starterDexId
    : '0025';
  const totalRounds = clampInt(payload.totalRounds, 1, 7);
  const roundWins = clampInt(payload.roundWins, 1, totalRounds);

  const resolvedPlayerName =
    playerName && playerName.trim().length > 0 && playerName.trim() !== 'Explorador'
      ? sanitizeDisplayName(playerName)
      : getEmailNickname(user);

  try {
    await setDoc(ref, {
      userId: user.uid,
      playerName: resolvedPlayerName,
      roundWins,
      totalRounds,
      koCount: clampInt(payload.koCount, 0, 50),
      durationSec: clampInt(payload.durationSec, 0, 3600),
      starterId: payload.starterId,
      starterDexId: safeDexId,
      pokemonType: payload.pokemonType,
      isShiny: Boolean(payload.isShiny),
      weekKey: getCurrentIsoWeekKey(),
      isPublic: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

const RANKING_CLEANUP_ADMIN_EMAIL = 'apocalipticoarmagedon48@gmail.com';
const attemptedRankingDeletions = new Set<string>();

function canDeleteOverMaxWaveEntry(
  user: User | null | undefined,
  entryUserId: string
): boolean {
  if (!user || !user.emailVerified) return false;
  return (
    entryUserId === user.uid ||
    user.email?.toLowerCase() === RANKING_CLEANUP_ADMIN_EMAIL
  );
}

function tryDeleteOverMaxWaveEntry(
  collectionPath: 'rankings' | 'arena_rankings' | 'td_rankings',
  docId: string,
  entryUserId: string
): void {
  const user = auth.currentUser;
  if (!canDeleteOverMaxWaveEntry(user, entryUserId)) return;
  const key = `${collectionPath}/${docId}`;
  if (attemptedRankingDeletions.has(key)) return;
  attemptedRankingDeletions.add(key);
  void deleteDoc(doc(db, collectionPath, docId)).catch(() => {
    attemptedRankingDeletions.delete(key);
  });
}

export async function purgeOverMaxWaveRankings(user: User): Promise<void> {
  if (!user.emailVerified) return;
  const collections: Array<'rankings' | 'arena_rankings' | 'td_rankings'> = [
    'rankings',
    'arena_rankings',
    'td_rankings',
  ];
  for (const col of collections) {
    const colMaxWave = col === 'rankings' ? MAX_DUNGEON_WAVE : MAX_GAME_WAVE;
    try {
      const q = query(collection(db, col), where('isPublic', '==', true));
      const snap = await getDocs(q);
      for (const docSnap of snap.docs) {
        const d = docSnap.data();
        const wave = Number(d.wave ?? 0);
        if (wave > colMaxWave) {
          tryDeleteOverMaxWaveEntry(col, docSnap.id, String(d.userId ?? ''));
        }
      }
    } catch {
      // Non-fatal cleanup pass
    }
  }
}

function subscribeRankingsCollection(
  collectionPath: 'rankings' | 'arena_rankings' | 'td_rankings',
  errorMessage: string,
  onUpdate: (entries: RankingEntry[]) => void,
  onErrorCallback?: (message: string) => void
): Unsubscribe {
  const q = query(collection(db, collectionPath), where('isPublic', '==', true));
  const colMaxWave = collectionPath === 'rankings' ? MAX_DUNGEON_WAVE : MAX_GAME_WAVE;

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: RankingEntry[] = [];
      for (const docSnap of snapshot.docs) {
        const d = docSnap.data();
        const wave = Number(d.wave ?? 1);
        if (wave > colMaxWave) {
          tryDeleteOverMaxWaveEntry(
            collectionPath,
            docSnap.id,
            String(d.userId ?? '')
          );
          continue;
        }
        const createdMs =
          d.createdAt && typeof d.createdAt.toMillis === 'function'
            ? d.createdAt.toMillis()
            : Date.now();
        entries.push({
          id: docSnap.id,
          userId: String(d.userId ?? ''),
          playerName: String(d.playerName ?? 'Explorador'),
          score: Number(d.score ?? 0),
          wave,
          koCount: Number(d.koCount ?? 0),
          durationSec: Number(d.durationSec ?? 0),
          starterId: (d.starterId as StarterId) ?? 'pikachu',
          starterDexId: String(d.starterDexId ?? '0025'),
          pokemonType: (d.pokemonType as PokemonTypeId) ?? 'electric',
          isShiny: Boolean(d.isShiny),
          difficulty: normalizeRankingDifficulty(d.difficulty),
          weekKey: String(d.weekKey ?? getCurrentIsoWeekKey()),
          createdAtMs: createdMs,
        });
      }
      entries.sort(
        (a, b) =>
          b.score - a.score ||
          b.wave - a.wave ||
          b.koCount - a.koCount ||
          a.createdAtMs - b.createdAtMs
      );
      onUpdate(entries);
    },
    (error) => {
      if (onErrorCallback) {
        onErrorCallback(
          isBrowserOffline()
            ? 'Modo Offline — o ranking online sincroniza quando você reconectar.'
            : errorMessage
        );
      }
      if (!isBrowserOffline()) {
        console.warn(`Firestore ranking listener (${collectionPath}):`, error);
      }
    }
  );
}

export function subscribePublicRankings(
  onUpdate: (entries: RankingEntry[]) => void,
  onErrorCallback?: (message: string) => void
): Unsubscribe {
  return subscribeRankingsCollection(
    'rankings',
    'Não foi possível sincronizar o ranking da Masmorra agora.',
    onUpdate,
    onErrorCallback
  );
}

export function subscribePublicArenaRankings(
  onUpdate: (entries: RankingEntry[]) => void,
  onErrorCallback?: (message: string) => void
): Unsubscribe {
  return subscribeRankingsCollection(
    'arena_rankings',
    'Não foi possível sincronizar o ranking da Arena agora.',
    onUpdate,
    onErrorCallback
  );
}

export function subscribePublicTdRankings(
  onUpdate: (entries: RankingEntry[]) => void,
  onErrorCallback?: (message: string) => void
): Unsubscribe {
  return subscribeRankingsCollection(
    'td_rankings',
    'Não foi possível sincronizar o ranking da Defesa do Ovo agora.',
    onUpdate,
    onErrorCallback
  );
}

export function subscribePublicPvpRankings(
  onUpdate: (entries: PvpVictoryEntry[]) => void,
  onErrorCallback?: (message: string) => void
): Unsubscribe {
  const q = query(collection(db, 'pvp_rankings'), where('isPublic', '==', true));

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: PvpVictoryEntry[] = [];
      for (const docSnap of snapshot.docs) {
        const d = docSnap.data();
        const createdMs =
          d.createdAt && typeof d.createdAt.toMillis === 'function'
            ? d.createdAt.toMillis()
            : Date.now();
        entries.push({
          id: docSnap.id,
          userId: String(d.userId ?? ''),
          playerName: String(d.playerName ?? 'Explorador'),
          roundWins: Number(d.roundWins ?? 1),
          totalRounds: Number(d.totalRounds ?? 3),
          koCount: Number(d.koCount ?? 0),
          durationSec: Number(d.durationSec ?? 0),
          starterId: (d.starterId as StarterId) ?? 'pikachu',
          starterDexId: String(d.starterDexId ?? '0025'),
          pokemonType: (d.pokemonType as PokemonTypeId) ?? 'electric',
          isShiny: Boolean(d.isShiny),
          weekKey: String(d.weekKey ?? getCurrentIsoWeekKey()),
          createdAtMs: createdMs,
        });
      }
      entries.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(entries);
    },
    (error) => {
      if (onErrorCallback) {
        onErrorCallback(
          isBrowserOffline()
            ? 'Modo Offline — o ranking PvP sincroniza quando você reconectar.'
            : 'Não foi possível sincronizar o ranking PvP agora.'
        );
      }
      if (!isBrowserOffline()) {
        console.warn('Firestore ranking listener (pvp_rankings):', error);
      }
    }
  );
}
