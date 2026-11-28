import {
  ACHIEVEMENTS,
  GACHA2_DUPLICATE_REFUNDS,
  GACHA2_MULTI_COST,
  GACHA2_POOL,
  GACHA2_SINGLE_COST,
  GACHA_MULTI_COST,
  GACHA_POOL,
  GACHA_RARITY_META,
  GACHA_SINGLE_COST,
  GUILD_UPGRADES,
  MAX_DUNGEON_WAVE,
  MAX_GAME_WAVE,
  POKEMON_SKINS,
  SCORE_PER_COIN,
  SKIN_UNLOCK_SCORE_THRESHOLD,
  STARTERS,
  getGuildUpgradeCost,
  getMaxWaveForMode,
  getSkinById,
} from './constants';
import { STORY_TOTAL_CHAPTERS } from './storyMode';
import {
  AchievementDefinition,
  AchievementId,
  GachaBannerId,
  GachaRarity,
  GameMode,
  GuildUpgradeId,
  GuildUpgradeLevels,
  PlayerProgress,
  PokemonSkinCategory,
  PokemonSkinDefinition,
  PokemonTypeId,
  RunRecord,
  StarterDefinition,
  StarterId,
} from './types';

const STORAGE_KEY = 'masmorra_de_ondas_pmd_v2';

const VALID_STARTER_IDS: StarterId[] = STARTERS.map((s) => s.id);
const VALID_SKIN_IDS = new Set(POKEMON_SKINS.map((s) => s.id));
const VALID_ACHIEVEMENT_IDS = new Set<AchievementId>(ACHIEVEMENTS.map((a) => a.id));

export function sanitizeUnlockedAchievements(raw: unknown): AchievementId[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter(
        (id): id is AchievementId =>
          typeof id === 'string' && VALID_ACHIEVEMENT_IDS.has(id as AchievementId)
      )
    )
  ).slice(0, 30);
}

export function getAchievementMetricValue(
  progress: PlayerProgress,
  id: AchievementId
): number {
  switch (id) {
    case 'first_expedition':
      return progress.totalRuns;
    case 'ko_250':
    case 'ko_1000':
    case 'ko_5000':
      return Math.max(progress.totalKo, progress.bestKo);
    case 'bosses_10':
    case 'bosses_50':
      return progress.totalBossesDefeated;
    case 'wave_20':
    case 'wave_50':
    case 'wave_100':
    case 'wave_200':
    case 'wave_250_victory':
      return progress.bestWave;
    case 'wave_150_victory':
      return Math.max(progress.victoriesCount, progress.bestWave >= MAX_GAME_WAVE ? 1 : 0);
    case 'score_15000':
      return progress.bestScore;
    case 'bestiary_30':
      return progress.discoveredDexIds.length;
    default:
      return 0;
  }
}

export function evaluateAndUnlockAchievements(progress: PlayerProgress): {
  progress: PlayerProgress;
  unlockedNow: AchievementDefinition[];
  bonusCoins: number;
} {
  const existing = new Set<AchievementId>(progress.unlockedAchievements ?? []);
  const unlockedNow: AchievementDefinition[] = [];
  let bonusCoins = 0;

  for (const def of ACHIEVEMENTS) {
    if (existing.has(def.id)) continue;
    const current = getAchievementMetricValue(progress, def.id);
    if (current >= def.target) {
      existing.add(def.id);
      unlockedNow.push(def);
      bonusCoins += def.rewardCoins;
    }
  }

  if (unlockedNow.length === 0) {
    return { progress, unlockedNow: [], bonusCoins: 0 };
  }

  return {
    progress: {
      ...progress,
      coinsBank: progress.coinsBank + bonusCoins,
      totalCoinsEarned: progress.totalCoinsEarned + bonusCoins,
      unlockedAchievements: Array.from(existing),
    },
    unlockedNow,
    bonusCoins,
  };
}

export function createEmptyGuildUpgrades(): GuildUpgradeLevels {
  return {
    vitality: 0,
    power: 0,
    agility: 0,
    magnet: 0,
    fortune: 0,
  };
}

function clampUpgradeStat(val: unknown, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.min(max, Math.max(0, Math.floor(val)));
}

export function sanitizeGuildUpgrades(raw: unknown): GuildUpgradeLevels {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    vitality: clampUpgradeStat(obj.vitality, 5),
    power: clampUpgradeStat(obj.power, 5),
    agility: clampUpgradeStat(obj.agility, 5),
    magnet: clampUpgradeStat(obj.magnet, 4),
    fortune: clampUpgradeStat(obj.fortune, 4),
  };
}

function hasAnyUpgradeLevel(upgrades: GuildUpgradeLevels): boolean {
  return (
    upgrades.vitality > 0 ||
    upgrades.power > 0 ||
    upgrades.agility > 0 ||
    upgrades.magnet > 0 ||
    upgrades.fortune > 0
  );
}

export function sanitizePokemonUpgradesMap(
  raw: unknown,
  legacyFallback?: GuildUpgradeLevels,
  legacyTargetStarters?: StarterId[]
): Partial<Record<StarterId, GuildUpgradeLevels>> {
  const result: Partial<Record<StarterId, GuildUpgradeLevels>> = {};
  const hasRawMap = Boolean(raw && typeof raw === 'object' && !Array.isArray(raw));
  const rawObj = hasRawMap ? (raw as Record<string, unknown>) : {};

  let foundAnyValidKey = false;
  for (const id of VALID_STARTER_IDS) {
    if (
      Object.prototype.hasOwnProperty.call(rawObj, id) &&
      rawObj[id] &&
      typeof rawObj[id] === 'object'
    ) {
      result[id] = sanitizeGuildUpgrades(rawObj[id]);
      foundAnyValidKey = true;
    }
  }

  // Seamless one-time migration from legacy shared guildUpgrades to currently unlocked Pokémon
  if (!foundAnyValidKey && legacyFallback && hasAnyUpgradeLevel(legacyFallback)) {
    const targets =
      legacyTargetStarters && legacyTargetStarters.length > 0
        ? legacyTargetStarters
        : (['pikachu', 'charmander', 'bulbasaur', 'squirtle'] as StarterId[]);
    for (const id of targets) {
      if (VALID_STARTER_IDS.includes(id)) {
        result[id] = { ...legacyFallback };
      }
    }
  }

  return result;
}

export function sanitizePokemonScoresMap(
  raw: unknown,
  legacyRecentRuns?: RunRecord[]
): Partial<Record<StarterId, number>> {
  const result: Partial<Record<StarterId, number>> = {};
  const hasRawMap = Boolean(raw && typeof raw === 'object' && !Array.isArray(raw));
  const rawObj = hasRawMap ? (raw as Record<string, unknown>) : {};

  let foundAnyKey = false;
  for (const id of VALID_STARTER_IDS) {
    if (Object.prototype.hasOwnProperty.call(rawObj, id)) {
      const val = rawObj[id];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        result[id] = Math.min(1000000000, Math.floor(val));
        foundAnyKey = true;
      }
    }
  }

  // Seed legacy runs into per-Pokémon accumulated score if no pokemonScores map existed yet
  if (!foundAnyKey && Array.isArray(legacyRecentRuns) && legacyRecentRuns.length > 0) {
    for (const run of legacyRecentRuns) {
      if (
        run &&
        VALID_STARTER_IDS.includes(run.starterId) &&
        typeof run.score === 'number' &&
        Number.isFinite(run.score) &&
        run.score > 0
      ) {
        result[run.starterId] = Math.min(
          1000000000,
          (result[run.starterId] ?? 0) + Math.floor(run.score)
        );
      }
    }
  }

  return result;
}

export function sanitizeUnlockedSkins(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter((id): id is string => typeof id === 'string' && VALID_SKIN_IDS.has(id))
    )
  ).slice(0, 150);
}

export function sanitizeSelectedSkins(
  raw: unknown,
  unlockedSkins: string[]
): Partial<Record<StarterId, string>> {
  const result: Partial<Record<StarterId, string>> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  const rawObj = raw as Record<string, unknown>;
  const ownedSet = new Set(unlockedSkins);

  for (const id of VALID_STARTER_IDS) {
    const val = rawObj[id];
    if (typeof val === 'string' && ownedSet.has(val)) {
      const skin = getSkinById(val);
      if (skin && skin.starterId === id) {
        result[id] = skin.id;
      }
    }
  }
  return result;
}

export function getPokemonUpgrades(
  progress: PlayerProgress,
  starterId: StarterId
): GuildUpgradeLevels {
  const entry = progress.pokemonUpgrades?.[starterId];
  if (entry) {
    return sanitizeGuildUpgrades(entry);
  }
  return createEmptyGuildUpgrades();
}

export function getPokemonTotalTrainingLevel(
  progress: PlayerProgress,
  starterId: StarterId
): number {
  const u = getPokemonUpgrades(progress, starterId);
  return u.vitality + u.power + u.agility + u.magnet + u.fortune;
}

export function getPokemonAccumulatedScore(
  progress: PlayerProgress,
  starterId: StarterId
): number {
  const val = progress.pokemonScores?.[starterId];
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.floor(val)) : 0;
}

export function areSkinsUnlockedForStarter(
  progress: PlayerProgress,
  starterId: StarterId
): boolean {
  return getPokemonAccumulatedScore(progress, starterId) >= SKIN_UNLOCK_SCORE_THRESHOLD;
}

export function getEquippedSkinForStarter(
  progress: PlayerProgress,
  starterId: StarterId
): PokemonSkinDefinition | null {
  const skinId = progress.selectedSkins?.[starterId];
  if (!skinId || !progress.unlockedSkins.includes(skinId)) return null;
  const skin = getSkinById(skinId);
  if (!skin || skin.starterId !== starterId) return null;
  return skin;
}

export interface ResolvedStarterVisual {
  starter: StarterDefinition;
  skin: PokemonSkinDefinition | null;
  displayName: string;
  dexId: string;
  pokeApiSpriteId?: number;
  fallbackColor: string;
  shinyFallbackColor: string;
  category: 'base' | PokemonSkinCategory;
  categoryLabel: string | null;
  isShiny: boolean;
}

export function resolveStarterVisual(
  progress: PlayerProgress,
  starterId: StarterId,
  isShinyOverride?: boolean
): ResolvedStarterVisual {
  const starter = STARTERS.find((s) => s.id === starterId) ?? STARTERS[0];
  const skin = getEquippedSkinForStarter(progress, starter.id);
  const hasShiny = progress.unlockedShinies.includes(starter.id);
  const isShiny =
    isShinyOverride !== undefined
      ? isShinyOverride && hasShiny
      : progress.selectedStarter === starter.id && progress.selectedShiny && hasShiny;

  return {
    starter,
    skin,
    displayName: skin ? skin.name : starter.name,
    dexId: skin ? skin.dexId : starter.dexId,
    pokeApiSpriteId: skin ? skin.pokeApiSpriteId : starter.pokeApiSpriteId,
    fallbackColor: skin ? skin.fallbackColor : starter.fallbackColor,
    shinyFallbackColor: skin ? skin.shinyFallbackColor : starter.shinyFallbackColor,
    category: skin ? skin.category : 'base',
    categoryLabel: skin ? skin.categoryLabel : null,
    isShiny,
  };
}

export const DEFAULT_PROGRESS: PlayerProgress = {
  displayName: 'Explorador',
  coinsBank: 0,
  totalCoinsEarned: 0,
  unconvertedScore: 0,
  totalScoreEarned: 0,
  bestScore: 0,
  bestWave: 0,
  bestKo: 0,
  bestTimeSec: 0,
  totalRuns: 0,
  totalKo: 0,
  totalBossesDefeated: 0,
  victoriesCount: 0,
  unlockedAchievements: [],
  unlockedStarters: ['pikachu', 'charmander', 'bulbasaur', 'squirtle'],
  unlockedShinies: [],
  selectedStarter: 'pikachu',
  selectedShiny: false,
  guildUpgrades: createEmptyGuildUpgrades(),
  pokemonUpgrades: {
    pikachu: createEmptyGuildUpgrades(),
    charmander: createEmptyGuildUpgrades(),
    bulbasaur: createEmptyGuildUpgrades(),
    squirtle: createEmptyGuildUpgrades(),
  },
  pokemonScores: {},
  unlockedSkins: [],
  selectedSkins: {},
  discoveredDexIds: ['0025', '0004', '0001', '0007'],
  arceusGachaResetV1: true,
  soundEnabled: true,
  hapticsEnabled: true,
  recentRuns: [],
  storyHighestChapter: 0,
  storyCompletions: 0,
  storyCompletionRewardClaimed: false,
};

export function loadProgress(): PlayerProgress {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('masmorra_de_ondas_pmd_v1');
    if (!raw) return structuredClone(DEFAULT_PROGRESS);
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;

    const needsArceusReset = parsed.arceusGachaResetV1 !== true;
    const baseUnlocked: StarterId[] = ['pikachu', 'charmander', 'bulbasaur', 'squirtle'];
    const rawUnlocked = Array.isArray(parsed.unlockedStarters)
      ? (Array.from(new Set([...baseUnlocked, ...parsed.unlockedStarters])).filter((id) =>
          VALID_STARTER_IDS.includes(id as StarterId)
        ) as StarterId[])
      : baseUnlocked;
    const unlocked = needsArceusReset
      ? rawUnlocked.filter((id) => id !== 'arceus')
      : rawUnlocked;

    const rawUnlockedShinies = Array.isArray(parsed.unlockedShinies)
      ? (Array.from(new Set(parsed.unlockedShinies)).filter((id) =>
          unlocked.includes(id as StarterId)
        ) as StarterId[])
      : [];
    const unlockedShinies = needsArceusReset
      ? rawUnlockedShinies.filter((id) => id !== 'arceus')
      : rawUnlockedShinies;

    const selected =
      parsed.selectedStarter &&
      unlocked.includes(parsed.selectedStarter) &&
      (!needsArceusReset || parsed.selectedStarter !== 'arceus')
        ? parsed.selectedStarter
        : 'pikachu';

    const selectedShiny =
      Boolean(parsed.selectedShiny) && unlockedShinies.includes(selected);

    const legacyGuildUpgrades = sanitizeGuildUpgrades(parsed.guildUpgrades);
    const pokemonUpgrades = sanitizePokemonUpgradesMap(
      parsed.pokemonUpgrades,
      legacyGuildUpgrades,
      unlocked
    );
    for (const starterId of unlocked) {
      if (!pokemonUpgrades[starterId]) {
        pokemonUpgrades[starterId] = createEmptyGuildUpgrades();
      }
    }
    const activeStarterUpgrades = pokemonUpgrades[selected] ?? createEmptyGuildUpgrades();

    const rawRecentRuns = Array.isArray(parsed.recentRuns) ? parsed.recentRuns.slice(0, 10) : [];
    const recentRuns = rawRecentRuns.filter(
      (r) => typeof r?.wave !== 'number' || r.wave <= MAX_GAME_WAVE
    );
    const hadOverCapRun = recentRuns.length !== rawRecentRuns.length;
    const pokemonScores = sanitizePokemonScoresMap(parsed.pokemonScores, recentRuns);
    const unlockedSkins = sanitizeUnlockedSkins(parsed.unlockedSkins);
    const selectedSkins = sanitizeSelectedSkins(parsed.selectedSkins, unlockedSkins);
    if (needsArceusReset && selectedSkins.arceus) {
      delete selectedSkins.arceus;
    }
    const bestKo = typeof parsed.bestKo === 'number' ? Math.max(0, Math.floor(parsed.bestKo)) : 0;
    const rawBestWave = typeof parsed.bestWave === 'number' ? Math.max(0, Math.floor(parsed.bestWave)) : 0;
    const hadOverCapBestWave = rawBestWave > MAX_GAME_WAVE;
    const bestWave = hadOverCapBestWave
      ? recentRuns.reduce((maxW, r) => Math.max(maxW, Math.min(MAX_GAME_WAVE, Math.floor(r.wave || 0))), 0)
      : rawBestWave;
    const totalKoRaw =
      typeof parsed.totalKo === 'number' ? Math.max(0, Math.floor(parsed.totalKo)) : 0;
    const totalKoFromRecent = recentRuns.reduce(
      (sum, r) => sum + (typeof r.koCount === 'number' ? Math.max(0, Math.floor(r.koCount)) : 0),
      0
    );
    const totalBossesDefeated =
      typeof parsed.totalBossesDefeated === 'number'
        ? Math.max(0, Math.floor(parsed.totalBossesDefeated))
        : 0;
    const victoriesCount =
      typeof parsed.victoriesCount === 'number'
        ? Math.max(0, Math.floor(parsed.victoriesCount))
        : 0;
    const hasExistingAchievements = Array.isArray(parsed.unlockedAchievements);
    const unlockedAchievements = sanitizeUnlockedAchievements(parsed.unlockedAchievements);

    const hydrated: PlayerProgress = {
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim().length > 0
          ? parsed.displayName.trim().slice(0, 32)
          : 'Explorador',
      coinsBank: typeof parsed.coinsBank === 'number' ? Math.max(0, Math.floor(parsed.coinsBank)) : 0,
      totalCoinsEarned:
        typeof parsed.totalCoinsEarned === 'number'
          ? Math.max(0, Math.floor(parsed.totalCoinsEarned))
          : 0,
      unconvertedScore:
        typeof parsed.unconvertedScore === 'number'
          ? Math.max(0, Math.floor(parsed.unconvertedScore))
          : 0,
      totalScoreEarned:
        typeof parsed.totalScoreEarned === 'number'
          ? Math.max(0, Math.floor(parsed.totalScoreEarned))
          : 0,
      bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      bestWave,
      bestKo,
      bestTimeSec: typeof parsed.bestTimeSec === 'number' ? parsed.bestTimeSec : 0,
      totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
      totalKo: Math.max(totalKoRaw, totalKoFromRecent, bestKo),
      totalBossesDefeated,
      victoriesCount,
      unlockedAchievements,
      unlockedStarters: unlocked,
      unlockedShinies,
      selectedStarter: selected,
      selectedShiny,
      guildUpgrades: { ...activeStarterUpgrades },
      pokemonUpgrades,
      pokemonScores,
      unlockedSkins,
      selectedSkins,
      discoveredDexIds: Array.isArray(parsed.discoveredDexIds)
        ? Array.from(new Set([...DEFAULT_PROGRESS.discoveredDexIds, ...parsed.discoveredDexIds]))
        : [...DEFAULT_PROGRESS.discoveredDexIds],
      arceusGachaResetV1: true,
      soundEnabled: parsed.soundEnabled ?? true,
      hapticsEnabled: parsed.hapticsEnabled ?? true,
      recentRuns,
      storyHighestChapter:
        typeof parsed.storyHighestChapter === 'number' && Number.isFinite(parsed.storyHighestChapter)
          ? Math.max(0, Math.min(STORY_TOTAL_CHAPTERS, Math.floor(parsed.storyHighestChapter)))
          : 0,
      storyCompletions:
        typeof parsed.storyCompletions === 'number' && Number.isFinite(parsed.storyCompletions)
          ? Math.max(0, Math.floor(parsed.storyCompletions))
          : 0,
      storyCompletionRewardClaimed: Boolean(parsed.storyCompletionRewardClaimed),
    };

    const finalized =
      !hasExistingAchievements && hydrated.totalRuns > 0
        ? evaluateAndUnlockAchievements(hydrated).progress
        : hydrated;
    if (hadOverCapRun || hadOverCapBestWave || needsArceusReset) {
      saveProgress(finalized);
    }
    return finalized;
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function convertScoreToCoins(
  progress: PlayerProgress,
  requestedScorePoints: number
): { progress: PlayerProgress; coinsGained: number; scoreSpent: number } | null {
  const usable = Math.min(progress.unconvertedScore, Math.max(0, Math.floor(requestedScorePoints)));
  const coinsGained = Math.floor(usable / SCORE_PER_COIN);
  if (coinsGained <= 0) return null;

  const scoreSpent = coinsGained * SCORE_PER_COIN;
  const updated: PlayerProgress = {
    ...progress,
    unconvertedScore: progress.unconvertedScore - scoreSpent,
    coinsBank: progress.coinsBank + coinsGained,
    totalCoinsEarned: progress.totalCoinsEarned + coinsGained,
  };
  saveProgress(updated);
  return { progress: updated, coinsGained, scoreSpent };
}

export function buyGuildUpgrade(
  progress: PlayerProgress,
  starterId: StarterId,
  upgradeId: GuildUpgradeId
): PlayerProgress | null {
  if (!progress.unlockedStarters.includes(starterId)) return null;
  const def = GUILD_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return null;

  const currentMap = getPokemonUpgrades(progress, starterId);
  const current = currentMap[upgradeId];
  if (current >= def.maxLevel) return null;
  const cost = getGuildUpgradeCost(def, current);
  if (progress.coinsBank < cost) return null;

  const nextStarterUpgrades: GuildUpgradeLevels = {
    ...currentMap,
    [upgradeId]: current + 1,
  };

  const nextPokemonUpgrades: Partial<Record<StarterId, GuildUpgradeLevels>> = {
    ...progress.pokemonUpgrades,
    [starterId]: nextStarterUpgrades,
  };

  const updated: PlayerProgress = {
    ...progress,
    coinsBank: progress.coinsBank - cost,
    pokemonUpgrades: nextPokemonUpgrades,
    guildUpgrades:
      starterId === progress.selectedStarter
        ? { ...nextStarterUpgrades }
        : getPokemonUpgrades(
            { ...progress, pokemonUpgrades: nextPokemonUpgrades },
            progress.selectedStarter
          ),
  };
  saveProgress(updated);
  return updated;
}

export function unlockOrEquipSkin(
  progress: PlayerProgress,
  skinId: string,
  preferShiny?: boolean
): { progress: PlayerProgress; unlockedNow: boolean; equippedNow: boolean } | null {
  const skin = getSkinById(skinId);
  if (!skin) return null;
  if (!progress.unlockedStarters.includes(skin.starterId)) return null;

  const hasShiny = progress.unlockedShinies.includes(skin.starterId);
  const starterUpgrades = getPokemonUpgrades(progress, skin.starterId);
  const alreadyOwned = progress.unlockedSkins.includes(skin.id);
  if (alreadyOwned) {
    const isCurrentlyEquipped = progress.selectedSkins?.[skin.starterId] === skin.id;
    const isCurrentlyTargetShiny =
      preferShiny !== undefined &&
      progress.selectedStarter === skin.starterId &&
      progress.selectedShiny === (preferShiny && hasShiny);

    const nextSelectedSkins: Partial<Record<StarterId, string>> = {
      ...progress.selectedSkins,
    };

    // If clicking a Shiny/Normal skin that's already equipped on another mode or another starter, switch directly to it instead of unequipping
    const shouldUnequip =
      isCurrentlyEquipped && (preferShiny === undefined || isCurrentlyTargetShiny);
    if (shouldUnequip) {
      delete nextSelectedSkins[skin.starterId];
    } else {
      nextSelectedSkins[skin.starterId] = skin.id;
    }

    const nextStarter =
      preferShiny !== undefined ? skin.starterId : progress.selectedStarter;
    const nextShiny =
      preferShiny !== undefined
        ? preferShiny && hasShiny
        : progress.selectedShiny;

    const updated: PlayerProgress = {
      ...progress,
      selectedStarter: nextStarter,
      selectedShiny: nextShiny,
      guildUpgrades:
        nextStarter === skin.starterId ? starterUpgrades : progress.guildUpgrades,
      selectedSkins: nextSelectedSkins,
    };
    saveProgress(updated);
    return {
      progress: updated,
      unlockedNow: false,
      equippedNow: !shouldUnequip,
    };
  }

  // Must have reached 10,000 cumulative points with this Pokémon to unlock purchase in Shop
  if (!areSkinsUnlockedForStarter(progress, skin.starterId)) return null;
  if (progress.coinsBank < skin.cost) return null;

  const nextStarter =
    preferShiny !== undefined ? skin.starterId : progress.selectedStarter;
  const nextShiny =
    preferShiny !== undefined
      ? preferShiny && hasShiny
      : progress.selectedStarter === skin.starterId
        ? progress.selectedShiny
        : progress.selectedShiny;

  const updated: PlayerProgress = {
    ...progress,
    coinsBank: progress.coinsBank - skin.cost,
    selectedStarter: nextStarter,
    selectedShiny: nextShiny,
    guildUpgrades:
      nextStarter === skin.starterId ? starterUpgrades : progress.guildUpgrades,
    unlockedSkins: [...progress.unlockedSkins, skin.id],
    selectedSkins: {
      ...progress.selectedSkins,
      [skin.starterId]: skin.id,
    },
  };
  saveProgress(updated);
  return {
    progress: updated,
    unlockedNow: true,
    equippedNow: true,
  };
}

export function clearEquippedSkin(
  progress: PlayerProgress,
  starterId: StarterId
): PlayerProgress | null {
  if (!progress.selectedSkins?.[starterId]) return null;
  const nextSelectedSkins: Partial<Record<StarterId, string>> = {
    ...progress.selectedSkins,
  };
  delete nextSelectedSkins[starterId];

  const updated: PlayerProgress = {
    ...progress,
    selectedSkins: nextSelectedSkins,
  };
  saveProgress(updated);
  return updated;
}

export function unlockOrSelectStarter(
  progress: PlayerProgress,
  starterId: StarterId,
  preferShiny?: boolean
): { progress: PlayerProgress; unlockedNow: boolean } | null {
  const starter = STARTERS.find((s) => s.id === starterId);
  if (!starter) return null;

  if (progress.unlockedStarters.includes(starterId)) {
    const hasShiny = progress.unlockedShinies.includes(starterId);
    const nextShiny =
      preferShiny !== undefined
        ? preferShiny && hasShiny
        : hasShiny && progress.selectedShiny;
    const starterUpgrades = getPokemonUpgrades(progress, starterId);
    const updated: PlayerProgress = {
      ...progress,
      selectedStarter: starterId,
      selectedShiny: nextShiny,
      guildUpgrades: starterUpgrades,
      pokemonUpgrades: {
        ...progress.pokemonUpgrades,
        [starterId]: starterUpgrades,
      },
    };
    saveProgress(updated);
    return { progress: updated, unlockedNow: false };
  }

  if (starter.gachaOnly) return null;
  if (progress.coinsBank < starter.unlockCost) return null;

  const freshUpgrades = getPokemonUpgrades(progress, starterId);
  const updated: PlayerProgress = {
    ...progress,
    coinsBank: progress.coinsBank - starter.unlockCost,
    unlockedStarters: [...progress.unlockedStarters, starterId],
    selectedStarter: starterId,
    selectedShiny: false,
    guildUpgrades: freshUpgrades,
    pokemonUpgrades: {
      ...progress.pokemonUpgrades,
      [starterId]: freshUpgrades,
    },
    discoveredDexIds: Array.from(new Set([...progress.discoveredDexIds, starter.dexId])),
  };
  saveProgress(updated);
  return { progress: updated, unlockedNow: true };
}

export interface GachaPullResult {
  starter: StarterDefinition;
  rarity: GachaRarity;
  isNew: boolean;
  refundCoins: number;
}

export interface GachaRollOutcome {
  progress: PlayerProgress;
  results: GachaPullResult[];
  cost: number;
  totalRefund: number;
  banner: GachaBannerId;
}

function pickWeightedGachaEntry(banner: GachaBannerId) {
  const pool = banner === 'legendary' ? GACHA2_POOL : GACHA_POOL;
  const totalWeight = pool.reduce((sum, entry) => sum + entry.weight, 0);
  let r = Math.random() * totalWeight;
  for (const entry of pool) {
    r -= entry.weight;
    if (r <= 0) return entry;
  }
  return pool[pool.length - 1];
}

export function rollGacha(
  progress: PlayerProgress,
  count: 1 | 5,
  banner: GachaBannerId = 'classic'
): GachaRollOutcome | null {
  const cost =
    banner === 'legendary'
      ? count === 5
        ? GACHA2_MULTI_COST
        : GACHA2_SINGLE_COST
      : count === 5
        ? GACHA_MULTI_COST
        : GACHA_SINGLE_COST;
  if (progress.coinsBank < cost) return null;

  const unlockedSet = new Set<StarterId>(progress.unlockedStarters);
  const discoveredSet = new Set<string>(progress.discoveredDexIds);
  const nextPokemonUpgrades: Partial<Record<StarterId, GuildUpgradeLevels>> = {
    ...progress.pokemonUpgrades,
  };
  const results: GachaPullResult[] = [];
  let totalRefund = 0;

  for (let i = 0; i < count; i++) {
    const entry = pickWeightedGachaEntry(banner);
    const starter = STARTERS.find((s) => s.id === entry.starterId);
    if (!starter) continue;
    const isNew = !unlockedSet.has(starter.id);
    let refundCoins = 0;
    if (isNew) {
      unlockedSet.add(starter.id);
      discoveredSet.add(starter.dexId);
      if (!nextPokemonUpgrades[starter.id]) {
        nextPokemonUpgrades[starter.id] = createEmptyGuildUpgrades();
      }
    } else {
      refundCoins =
        banner === 'legendary'
          ? (GACHA2_DUPLICATE_REFUNDS[entry.rarity] ?? GACHA_RARITY_META[entry.rarity].duplicateRefund)
          : GACHA_RARITY_META[entry.rarity].duplicateRefund;
      totalRefund += refundCoins;
    }
    results.push({
      starter,
      rarity: entry.rarity,
      isNew,
      refundCoins,
    });
  }

  const updated: PlayerProgress = {
    ...progress,
    coinsBank: progress.coinsBank - cost + totalRefund,
    totalCoinsEarned: progress.totalCoinsEarned + totalRefund,
    unlockedStarters: Array.from(unlockedSet),
    pokemonUpgrades: nextPokemonUpgrades,
    discoveredDexIds: Array.from(discoveredSet),
    arceusGachaResetV1: true,
  };
  saveProgress(updated);
  return { progress: updated, results, cost, totalRefund, banner };
}

export function unlockOrToggleShiny(
  progress: PlayerProgress,
  starterId: StarterId
): { progress: PlayerProgress; unlockedNow: boolean } | null {
  const starter = STARTERS.find((s) => s.id === starterId);
  if (!starter) return null;
  if (!progress.unlockedStarters.includes(starterId)) return null;

  const starterUpgrades = getPokemonUpgrades(progress, starterId);
  const alreadyShiny = progress.unlockedShinies.includes(starterId);
  if (alreadyShiny) {
    const isCurrentlyThisShiny =
      progress.selectedStarter === starterId && progress.selectedShiny;
    const updated: PlayerProgress = {
      ...progress,
      selectedStarter: starterId,
      selectedShiny: !isCurrentlyThisShiny,
      guildUpgrades: starterUpgrades,
    };
    saveProgress(updated);
    return { progress: updated, unlockedNow: false };
  }

  if (progress.coinsBank < starter.shinyCost) return null;

  const updated: PlayerProgress = {
    ...progress,
    coinsBank: progress.coinsBank - starter.shinyCost,
    unlockedShinies: [...progress.unlockedShinies, starterId],
    selectedStarter: starterId,
    selectedShiny: true,
    guildUpgrades: starterUpgrades,
  };
  saveProgress(updated);
  return { progress: updated, unlockedNow: true };
}

export function recordRunResult(
  progress: PlayerProgress,
  payload: {
    mode?: GameMode;
    starterId: StarterId;
    isShiny: boolean;
    pokemonType: PokemonTypeId;
    score: number;
    wave: number;
    koCount: number;
    level: number;
    durationSec: number;
    coinsEarned: number;
    bossesDefeated?: number;
    encounteredDexIds: string[];
    endReason?: 'defeat' | 'victory' | 'extracted';
    storyChapterReached?: number;
    storyCompleted?: boolean;
  }
): {
  updated: PlayerProgress;
  isNewScoreRecord: boolean;
  isNewWaveRecord: boolean;
  justUnlockedSkinsForStarter: boolean;
  starterAccumulatedScore: number;
  newlyUnlockedAchievements: AchievementDefinition[];
  achievementCoinsEarned: number;
  storyUnlockedStarterId: StarterId | null;
} {
  const maxModeWave = getMaxWaveForMode(payload.mode ?? 'dungeon');
  const safeWave = Math.min(maxModeWave, Math.max(1, Math.floor(payload.wave)));
  const isNewScoreRecord = payload.score > progress.bestScore && payload.score >= 200;
  const isNewWaveRecord = safeWave > progress.bestWave && safeWave >= 2;

  const prevStarterScore = getPokemonAccumulatedScore(progress, payload.starterId);
  const starterAccumulatedScore = Math.min(
    1000000000,
    prevStarterScore + Math.max(0, Math.floor(payload.score))
  );
  const justUnlockedSkinsForStarter =
    prevStarterScore < SKIN_UNLOCK_SCORE_THRESHOLD &&
    starterAccumulatedScore >= SKIN_UNLOCK_SCORE_THRESHOLD;

  const entry: RunRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    mode: payload.mode ?? 'dungeon',
    starterId: payload.starterId,
    isShiny: payload.isShiny,
    pokemonType: payload.pokemonType,
    score: payload.score,
    wave: safeWave,
    koCount: payload.koCount,
    level: payload.level,
    durationSec: Math.floor(payload.durationSec),
    coinsEarned: payload.coinsEarned,
    timestamp: Date.now(),
  };

  // One-time Story Mode completion reward: unlock 1 random Pokémon the player does not yet own
  let storyUnlockedStarter: StarterDefinition | null = null;
  let nextUnlockedStarters = progress.unlockedStarters;
  let nextPokemonUpgrades = progress.pokemonUpgrades;
  let nextStoryRewardClaimed = Boolean(progress.storyCompletionRewardClaimed);
  const extraDiscoveredDex: string[] = [];

  if (
    payload.mode === 'story' &&
    payload.storyCompleted &&
    !nextStoryRewardClaimed
  ) {
    const lockedStarters = STARTERS.filter(
      (s) => !progress.unlockedStarters.includes(s.id)
    );
    if (lockedStarters.length > 0) {
      storyUnlockedStarter =
        lockedStarters[Math.floor(Math.random() * lockedStarters.length)] ?? null;
      if (storyUnlockedStarter) {
        nextUnlockedStarters = [...progress.unlockedStarters, storyUnlockedStarter.id];
        nextPokemonUpgrades = {
          ...progress.pokemonUpgrades,
          [storyUnlockedStarter.id]:
            progress.pokemonUpgrades[storyUnlockedStarter.id] ?? createEmptyGuildUpgrades(),
        };
        extraDiscoveredDex.push(storyUnlockedStarter.dexId);
        nextStoryRewardClaimed = true;
      }
    }
  }

  const preAchievementProgress: PlayerProgress = {
    ...progress,
    coinsBank: progress.coinsBank + payload.coinsEarned,
    totalCoinsEarned: progress.totalCoinsEarned + payload.coinsEarned,
    unconvertedScore: progress.unconvertedScore + payload.score,
    totalScoreEarned: progress.totalScoreEarned + payload.score,
    bestScore: Math.max(progress.bestScore, payload.score),
    bestWave: Math.max(
      progress.bestWave <= MAX_DUNGEON_WAVE ? progress.bestWave : 0,
      safeWave
    ),
    bestKo: Math.max(progress.bestKo, payload.koCount),
    bestTimeSec: Math.max(progress.bestTimeSec, Math.floor(payload.durationSec)),
    totalRuns: progress.totalRuns + 1,
    totalKo: progress.totalKo + Math.max(0, Math.floor(payload.koCount)),
    totalBossesDefeated:
      progress.totalBossesDefeated + Math.max(0, Math.floor(payload.bossesDefeated ?? 0)),
    victoriesCount: progress.victoriesCount + (payload.endReason === 'victory' ? 1 : 0),
    unlockedStarters: nextUnlockedStarters,
    pokemonUpgrades: nextPokemonUpgrades,
    pokemonScores: {
      ...progress.pokemonScores,
      [payload.starterId]: starterAccumulatedScore,
    },
    discoveredDexIds: Array.from(
      new Set([
        ...progress.discoveredDexIds,
        ...payload.encounteredDexIds,
        ...extraDiscoveredDex,
      ])
    ),
    recentRuns: [entry, ...progress.recentRuns].slice(0, 10),
    storyHighestChapter: Math.max(
      progress.storyHighestChapter ?? 0,
      payload.mode === 'story'
        ? Math.max(
            1,
            Math.min(
              STORY_TOTAL_CHAPTERS,
              Math.floor(payload.storyChapterReached ?? payload.wave)
            )
          )
        : 0
    ),
    storyCompletions:
      (progress.storyCompletions ?? 0) +
      (payload.mode === 'story' && payload.storyCompleted ? 1 : 0),
    storyCompletionRewardClaimed: nextStoryRewardClaimed,
  };

  const evalRes = evaluateAndUnlockAchievements(preAchievementProgress);
  const updated = evalRes.progress;

  saveProgress(updated);
  return {
    updated,
    isNewScoreRecord,
    isNewWaveRecord,
    justUnlockedSkinsForStarter,
    starterAccumulatedScore,
    newlyUnlockedAchievements: evalRes.unlockedNow,
    achievementCoinsEarned: evalRes.bonusCoins,
    storyUnlockedStarterId: storyUnlockedStarter?.id ?? null,
  };
}
