export type GameMode = 'dungeon' | 'arena' | 'skill_tree' | 'tower_defense' | 'pvp' | 'story';

export type GameDifficulty = 'easy' | 'normal' | 'hard';

export interface DifficultyConfig {
  id: GameDifficulty;
  label: string;
  enemyHpMult: number;
  enemyDamageMult: number;
  scoreMult: number;
}

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'LEVEL_UP'
  | 'SKILL_TREE'
  | 'BOSS_REWARD'
  | 'WAVE_UPGRADE'
  | 'STORY_DIALOGUE'
  | 'STORY_POKEBALL_CHOICE'
  | 'PAUSED'
  | 'GAME_OVER';

export type StoryPhase = 'find_pokeball' | 'combat' | 'boss' | 'portal' | 'victory';

export interface StoryDialogueLine {
  speakerName: string;
  speakerDexId: string;
  speakerPokeApiSpriteId?: number;
  speakerColor: string;
  speakerIsShiny?: boolean;
  emotion?: 'Normal' | 'Determined' | 'Happy' | 'Pain';
  text: string;
}

export interface StoryDialoguePayload {
  chapterNumber: number;
  totalChapters: number;
  chapterTitle: string;
  mapName: string;
  accentColor: string;
  lines: StoryDialogueLine[];
}

export interface StoryHudInfo {
  chapterNumber: number;
  totalChapters: number;
  chapterTitle: string;
  mapName: string;
  accentColor: string;
  phase: StoryPhase;
  objectiveText: string;
  killsCurrent: number;
  killsTarget: number;
  partnerChosen: boolean;
}

export type PokemonTypeId =
  | 'electric'
  | 'fire'
  | 'grass'
  | 'water'
  | 'normal'
  | 'fighting'
  | 'ghost'
  | 'ice'
  | 'dark'
  | 'dragon'
  | 'psychic'
  | 'bug'
  | 'flying'
  | 'steel'
  | 'ground';

export type GbaExtraTypeId =
  | PokemonTypeId
  | 'poison'
  | 'rock';

export type GbaStatusId = 'psn' | 'par' | 'slp' | 'frz' | 'brn' | 'cnf' | 'fnt';

export type GbaItemId =
  | 'pokeball'
  | 'ultraball'
  | 'masterball'
  | 'premierball'
  | 'oran_berry'
  | 'nugget'
  | 'magnet'
  | 'power_band'
  | 'swift_scarf'
  | 'quick_claw'
  | 'rare_candy'
  | 'star_piece'
  | 'leftovers'
  | 'reviver_seed'
  | 'tm_electric'
  | 'tm_fire'
  | 'tm_grass'
  | 'tm_water'
  | 'tm_ice'
  | 'tm_ghost'
  | 'tm_dragon'
  | 'tm_normal';

export type StarterId =
  | 'pikachu'
  | 'charmander'
  | 'bulbasaur'
  | 'squirtle'
  | 'eevee'
  | 'riolu'
  | 'ralts'
  | 'gengar'
  | 'glaceon'
  | 'umbreon'
  | 'scyther'
  | 'ceruledge'
  | 'dratini'
  | 'mareep'
  | 'rookidee'
  | 'aegislash'
  | 'sandile'
  | 'slakoth'
  | 'arceus'
  | 'froakie'
  | 'aron'
  | 'cubone'
  | 'ditto'
  | 'magnemite'
  | 'zorua'
  | 'shinx'
  | 'growlithe'
  | 'geodude'
  | 'zubat'
  | 'pidgey'
  | 'rattata'
  | 'caterpie'
  | 'magikarp'
  | 'bidoof'
  | 'zigzagoon'
  | 'wooper'
  | 'oddish'
  | 'psyduck'
  | 'poliwag'
  | 'snorlax'
  | 'lapras'
  | 'mimikyu'
  | 'absol'
  | 'flygon'
  | 'milotic'
  | 'tinkaton'
  | 'heracross'
  | 'togekiss'
  | 'weavile'
  | 'garchomp'
  | 'metagross'
  | 'tyranitar'
  | 'salamence'
  | 'dragapult'
  | 'hydreigon'
  | 'volcarona'
  | 'baxcalibur'
  | 'kingambit'
  | 'annihilape'
  | 'mewtwo'
  | 'giratina';

export type GachaRarity = 'common' | 'rare' | 'epic' | 'mythic' | 'legendary';
export type GachaBannerId = 'classic' | 'legendary';

export type GuildUpgradeId = 'vitality' | 'power' | 'agility' | 'magnet' | 'fortune';

export type GuildUpgradeLevels = Record<GuildUpgradeId, number>;

export type PokemonSkinCategory = 'evolution' | 'mega' | 'gigantamax' | 'special';

export interface PokemonSkinDefinition {
  id: string;
  starterId: StarterId;
  name: string;
  category: PokemonSkinCategory;
  categoryLabel: string;
  dexId: string;
  pokeApiSpriteId?: number;
  cost: number;
  fallbackColor: string;
  shinyFallbackColor: string;
  description: string;
}

export type MoveId =
  | 'primary'
  | 'will_o_wisp'
  | 'thunderbolt'
  | 'bonemerang'
  | 'icy_wind'
  | 'draco_meteor';

export type RelicId =
  | 'magnet_charm'
  | 'exp_share'
  | 'amulet_coin'
  | 'scope_lens';

export type BossAttributeId =
  | 'damage'
  | 'max_hp'
  | 'speed'
  | 'cooldown'
  | 'regen';

export type LevelUpOptionKind = 'move' | 'relic';

export interface LevelUpChoice {
  id: string;
  kind: LevelUpOptionKind;
  targetId: MoveId | RelicId;
  title: string;
  subtitle: string;
  description: string;
  currentLevel: number;
  nextLevel: number;
  accentColor: string;
  itemIcon: GbaItemId;
  typeTag?: PokemonTypeId;
}

export interface BossAttributeSpec {
  id: BossAttributeId;
  name: string;
  statLabel: string;
  description: string;
  maxLevel: number;
  accentColor: string;
  itemIcon: GbaItemId;
  bonusSummary: (level: number) => string;
}

export interface BossAttributeChoice {
  id: BossAttributeId;
  title: string;
  statLabel: string;
  subtitle: string;
  description: string;
  currentLevel: number;
  nextLevel: number;
  accentColor: string;
  itemIcon: GbaItemId;
}

export interface BossRewardPayload {
  bossName: string;
  bossDexId: string;
  bossPokeApiSpriteId?: number;
  bossIsShiny?: boolean;
  bossIsMegaBoss?: boolean;
  bossType: GbaExtraTypeId;
  bossCount: number;
  choices: BossAttributeChoice[];
}

export type ArenaUpgradeId = 'max_hp' | 'damage' | 'speed' | 'health_drops';

export type ArenaUpgradeLevels = Record<ArenaUpgradeId, number>;

export interface ArenaUpgradeChoice {
  id: ArenaUpgradeId;
  title: string;
  statLabel: string;
  subtitle: string;
  description: string;
  currentLevel: number;
  nextLevel: number;
  maxLevel: number;
  isMaxed: boolean;
  accentColor: string;
  itemIcon: GbaItemId;
}

export interface ArenaUpgradePayload {
  completedWave: number;
  nextWave: number;
  isBossWaveCleared: boolean;
  choices: ArenaUpgradeChoice[];
}

export interface StarterDefinition {
  id: StarterId;
  dexId: string;
  name: string;
  pokemonType: PokemonTypeId;
  typeLabel: string;
  typeColor: string;
  signatureMoveName: string;
  signatureMoveDesc: string;
  superMoveName: string;
  superMoveDesc: string;
  baseHp: number;
  baseSpeed: number;
  baseDamage: number;
  attackCooldown: number;
  unlockCost: number;
  shinyCost: number;
  fallbackColor: string;
  shinyFallbackColor: string;
  pokeApiSpriteId?: number;
  gachaOnly?: boolean;
  gachaRarity?: GachaRarity;
  gachaBanner?: GachaBannerId;
}

export interface EnemyArchetype {
  id: string;
  dexId: string;
  name: string;
  pokemonType: GbaExtraTypeId;
  typeLabel: string;
  minWave: number;
  baseHp: number;
  speed: number;
  damage: number;
  radius: number;
  xpValue: number;
  coinChance: number;
  isRanged?: boolean;
  isExploder?: boolean;
  explodeTriggerRadius?: number;
  explodeRadius?: number;
  explodeFuseSec?: number;
  inflictsBurn?: boolean;
  isBoss?: boolean;
  isMegaBoss?: boolean;
  isShiny?: boolean;
  scale?: number;
  pokeApiSpriteId?: number;
  fallbackColor: string;
}

export interface GuildUpgradeDefinition {
  id: GuildUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  itemIcon: GbaItemId;
  effectLabel: (level: number) => string;
}

export interface ActiveMoveSpec {
  id: MoveId;
  name: string;
  description: string;
  maxLevel: number;
  accentColor: string;
  itemIcon: GbaItemId;
  pokemonType: PokemonTypeId;
  exclusiveStarterId?: StarterId;
}

export interface RelicSpec {
  id: RelicId;
  name: string;
  description: string;
  maxLevel: number;
  accentColor: string;
  itemIcon: GbaItemId;
}

export type AchievementId =
  | 'first_expedition'
  | 'ko_250'
  | 'ko_1000'
  | 'ko_5000'
  | 'bosses_10'
  | 'bosses_50'
  | 'wave_20'
  | 'wave_50'
  | 'wave_100'
  | 'wave_150_victory'
  | 'wave_200'
  | 'wave_250_victory'
  | 'score_15000'
  | 'bestiary_30';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  rewardCoins: number;
  target: number;
  unitLabel: string;
  itemIcon: GbaItemId;
  accentColor: string;
}

export interface RunRecord {
  id: string;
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
  timestamp: number;
}

export interface PlayerProgress {
  displayName: string;
  coinsBank: number;
  totalCoinsEarned: number;
  unconvertedScore: number;
  totalScoreEarned: number;
  bestScore: number;
  bestWave: number;
  bestKo: number;
  bestTimeSec: number;
  totalRuns: number;
  totalKo: number;
  totalBossesDefeated: number;
  victoriesCount: number;
  unlockedAchievements: AchievementId[];
  unlockedStarters: StarterId[];
  unlockedShinies: StarterId[];
  selectedStarter: StarterId;
  selectedShiny: boolean;
  guildUpgrades: GuildUpgradeLevels;
  pokemonUpgrades: Partial<Record<StarterId, GuildUpgradeLevels>>;
  pokemonScores: Partial<Record<StarterId, number>>;
  unlockedSkins: string[];
  selectedSkins: Partial<Record<StarterId, string>>;
  discoveredDexIds: string[];
  arceusGachaResetV1?: boolean;
  storyHighestChapter?: number;
  storyCompletions?: number;
  storyCompletionRewardClaimed?: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  recentRuns: RunRecord[];
}

export interface RankingEntry {
  id: string;
  userId: string;
  playerName: string;
  score: number;
  wave: number;
  koCount: number;
  durationSec: number;
  starterId: StarterId;
  starterDexId: string;
  pokemonType: PokemonTypeId;
  isShiny: boolean;
  difficulty?: GameDifficulty;
  weekKey: string;
  createdAtMs: number;
}

export interface PvpVictoryEntry {
  id: string;
  userId: string;
  playerName: string;
  roundWins: number;
  totalRounds: number;
  koCount: number;
  durationSec: number;
  starterId: StarterId;
  starterDexId: string;
  pokemonType: PokemonTypeId;
  isShiny: boolean;
  weekKey: string;
  createdAtMs: number;
}

export interface BossHudInfo {
  id: number;
  name: string;
  dexId: string;
  pokeApiSpriteId?: number;
  isShiny?: boolean;
  isMegaBoss?: boolean;
  pokemonType: GbaExtraTypeId;
  accentColor: string;
  hp: number;
  maxHp: number;
  statuses: GbaStatusId[];
}

export interface ActiveBuildSlot {
  id: string;
  name: string;
  level: number;
  accentColor: string;
  itemIcon: GbaItemId;
  kind: LevelUpOptionKind;
}

export interface ActiveAttributeSlot {
  id: BossAttributeId | ArenaUpgradeId;
  name: string;
  statLabel: string;
  level: number;
  maxLevel?: number;
  bonusText: string;
  accentColor: string;
  itemIcon: GbaItemId;
}

export interface HudSnapshot {
  mode: GameMode;
  hp: number;
  maxHp: number;
  armorHp?: number;
  armorMaxHp?: number;
  dittoTransformName?: string;
  dittoTransformRemaining?: number;
  specialStatusBadge?: string;
  xp: number;
  xpToNext: number;
  level: number;
  score: number;
  wave: number;
  waveProgress: number;
  arenaEnemiesRemaining?: number;
  arenaWaveTotal?: number;
  arenaEvolutionStage?: number;
  arenaAttributeCap?: number;
  activeDisplayName?: string;
  visualDexId?: string;
  visualPokeApiSpriteId?: number;
  visualColor?: string;
  zoneName: string;
  koCount: number;
  coinsRun: number;
  elapsedSec: number;
  dashCooldownRatio: number;
  dashReady: boolean;
  superCharge: number;
  superReady: boolean;
  superActiveRatio: number;
  playerStatuses: GbaStatusId[];
  bosses: BossHudInfo[];
  buildSlots: ActiveBuildSlot[];
  attributeSlots: ActiveAttributeSlot[];
  spriteStatsLoaded: number;
  coopRoomCode?: string;
  coopPlayerCount?: number;
  coopIsDowned?: boolean;
  coopWaitingUpgradeCount?: number;
  coopAllies?: Array<{
    id: string;
    name: string;
    visualDexId: string;
    visualPokeApiSpriteId?: number;
    visualColor: string;
    isShiny: boolean;
    hp: number;
    maxHp: number;
    downed: boolean;
    reviveProgress: number;
    isHost: boolean;
  }>;
  pvpAmmo?: number;
  pvpMaxAmmo?: number;
  pvpRound?: number;
  pvpMaxRounds?: number;
  pvpEliminated?: boolean;
  pvpIntermissionText?: string;
  pvpStandings?: Array<{
    id: string;
    name: string;
    visualDexId: string;
    visualPokeApiSpriteId?: number;
    visualColor: string;
    isShiny: boolean;
    roundWins: number;
    alive: boolean;
    hp: number;
    maxHp: number;
    isLocal: boolean;
  }>;
  story?: StoryHudInfo;
  storyTerrainBadge?: {
    text: string;
    tone: 'danger' | 'boost' | 'immune' | 'slow';
  };
  skillTreePoints?: number;
  skillTreeUnlockedCount?: number;
  difficulty?: GameDifficulty;
  scoreMultiplier?: number;
}

export interface RunSummary {
  mode: GameMode;
  difficulty?: GameDifficulty;
  scoreMultiplier?: number;
  starterId: StarterId;
  isShiny: boolean;
  pokemonType: PokemonTypeId;
  score: number;
  wave: number;
  koCount: number;
  level: number;
  durationSec: number;
  coinsEarned: number;
  bossesDefeated: number;
  isNewScoreRecord: boolean;
  isNewWaveRecord: boolean;
  submittedToRanking: boolean;
  skinId?: string | null;
  justUnlockedSkinsForStarter?: boolean;
  starterAccumulatedScore?: number;
  endReason?: 'defeat' | 'victory' | 'extracted';
  newlyUnlockedAchievements?: AchievementDefinition[];
  achievementCoinsEarned?: number;
  totalUnlockedAchievements?: number;
  pvpWinnerName?: string;
  pvpWon?: boolean;
  pvpRoundWins?: number;
  pvpTotalRounds?: number;
  storyChapterReached?: number;
  storyMapName?: string;
  storyCompleted?: boolean;
  storyUnlockedStarterId?: StarterId | null;
}

export type TdTargetMode = 'first' | 'last' | 'strong' | 'close';

export type TdTowerBadge =
  | 'camo'
  | 'armor'
  | 'aoe'
  | 'slow'
  | 'freeze'
  | 'econ'
  | 'melee'
  | 'boss';

export interface TdTowerTierSpec {
  tier: number;
  name: string;
  dexId: string;
  pokeApiSpriteId?: number;
  scale: number;
  upgradeCost: number;
  damageMult: number;
  rangeBonus: number;
  cooldownMult: number;
  pierceBonus: number;
  splashBonus?: number;
  grantsCamo?: boolean;
  grantsArmorBreak?: boolean;
  grantsCamoAura?: boolean;
  incomeBonus?: number;
  summary: string;
}

export interface TdTowerDef {
  starterId: StarterId;
  name: string;
  pokemonType: PokemonTypeId;
  typeLabel: string;
  typeColor: string;
  cost: number;
  baseRange: number;
  baseCooldown: number;
  baseDamage: number;
  basePierce: number;
  projectileKind:
    | 'bolt'
    | 'electric_line'
    | 'fire'
    | 'leaf'
    | 'water'
    | 'star'
    | 'aura'
    | 'psychic'
    | 'shadow'
    | 'ice'
    | 'dark_ring'
    | 'slash'
    | 'crescent'
    | 'dragon'
    | 'feather'
    | 'steel_spin'
    | 'sand_claw'
    | 'mud_splat'
    | 'divine_orb'
    | 'water_shuriken'
    | 'iron_spike'
    | 'bone'
    | 'electric_orb';
  projectileSpeed: number;
  splashRadius: number;
  slowFactor: number;
  slowDuration: number;
  freezeDuration: number;
  burnDps: number;
  poisonDps: number;
  knockbackPx: number;
  chainCount: number;
  bossDamageMult: number;
  canDetectCamo: boolean;
  canHitArmored: boolean;
  grantsCamoAuraRadius: number;
  incomePerWave: number;
  roleLabel: string;
  roleBadges: TdTowerBadge[];
  tiers: [TdTowerTierSpec, TdTowerTierSpec, TdTowerTierSpec, TdTowerTierSpec];
}

export interface TdPlacedTowerSnapshot {
  id: number;
  starterId: StarterId;
  tier: number;
  maxTier: number;
  displayName: string;
  dexId: string;
  pokeApiSpriteId?: number;
  pokemonType: PokemonTypeId;
  isShiny: boolean;
  kills: number;
  damageDealt: number;
  targeting: TdTargetMode;
  range: number;
  damage: number;
  cooldownSec: number;
  canDetectCamo: boolean;
  canHitArmored: boolean;
  hasCamoAuraBuff: boolean;
  incomePerWave: number;
  totalInvested: number;
  sellValue: number;
  nextUpgradeName: string | null;
  nextUpgradeCost: number | null;
  nextUpgradeSummary: string | null;
}

export interface TdActiveBossSnapshot {
  name: string;
  dexId: string;
  pokeApiSpriteId?: number;
  isShiny?: boolean;
  pokemonType: GbaExtraTypeId;
  accentColor: string;
  hp: number;
  maxHp: number;
}

export interface TdHudSnapshot {
  wave: number;
  maxWave: number;
  eggHp: number;
  maxEggHp: number;
  eggShield: number;
  tdGold: number;
  score: number;
  koCount: number;
  bossesDefeated: number;
  coinsRun: number;
  elapsedSec: number;
  waveActive: boolean;
  enemiesRemaining: number;
  autoWave: boolean;
  speedMultiplier: 1 | 2;
  placingStarterId: StarterId | null;
  hasPlacementPreview: boolean;
  placementPreviewValid: boolean;
  selectedTower: TdPlacedTowerSnapshot | null;
  unlockedStarters: StarterId[];
  activeBoss: TdActiveBossSnapshot | null;
  waveModifierHint: string | null;
  eggActionCooldownRatio: number;
  eggActionReady: boolean;
  eggActionCost: number;
}

