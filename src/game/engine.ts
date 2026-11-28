import { soundEngine } from './audio';
import {
  ACTIVE_MOVES,
  ARENA_BOSS_ROTATION,
  ARENA_EVOLUTION_CHAINS,
  ARENA_UPGRADES,
  ARENA_UPGRADE_TIER_STEP,
  BOSS_ARCHETYPES,
  BOSS_ATTRIBUTES,
  BOSS_ENCOUNTERS,
  ENEMY_ARCHETYPES,
  MAX_DUNGEON_WAVE,
  MAX_GAME_WAVE,
  RELICS,
  SCORE_PER_BOSS_ELIMINATION,
  SCORE_PER_ELIMINATION,
  SCORE_PER_MEGA_BOSS_BONUS,
  STARTERS,
  getDifficultyConfig,
  getMaxWaveForMode,
  getSkinById,
  getTmIconForType,
  getZoneForWave,
} from './constants';
import {
  drawGbaBurnFlameParticle,
  drawGbaCanvasStatusBadges,
  drawGbaCritSlash,
  drawGbaCritStarburst,
  drawGbaEnemyElectricProjectile,
  drawGbaEnemyOrb,
  drawGbaExplosionRing,
  drawGbaFreezeCrystal,
  drawGbaFreezeOverlay,
  GbaMeleeStyle,
  drawGbaLightningBolt,
  drawGbaMeleeAimCone,
  drawGbaMeleeSlash,
  drawGbaMeteor,
  drawGbaParalyzeSpark,
  drawGbaPlayerStatusAura,
  drawGbaPlayerStatusIndicators,
  drawGbaPoisonBubble,
  drawGbaProjectile,
  drawGbaWillOWisp,
  PlayerStatusVisual,
} from './gbaAttackVfx';
import {
  MapObstacle,
  drawArenaClearingFloor,
  drawDenseForestPerimeter,
  drawForestPlainFloor,
  drawMapObstacle,
  drawObstacleShadows,
  findObstacleHitByCircle,
  generateMapObstacles,
  resolveCircleAgainstObstacles,
} from './mapObstacles';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  translateGameText,
} from './i18n';
import { spriteCollab } from './spriteLoader';
import { getPokemonUpgrades, resolveStarterVisual } from './storage';
import { getUploadedBerrySprite } from './uploadedIconSheets';
import {
  ActiveSuperEffect,
  ArceusBeamElement,
  drawSuperEffectGround,
  drawSuperEffectOver,
} from './superAttacks';
import { arenaCoopClient } from './coopClient';
import type {
  CoopClientHitPayload,
  CoopHudAlly,
  CoopPlayerFxPayload,
  CoopRemoteMeteorVisual,
  CoopRemoteProjVisual,
  CoopRemoteWispVisual,
  CoopRoomState,
  CoopServerMessage,
  CoopSpawnAssignment,
  CoopWorldSnapshot,
  PvpHitPayload,
  PvpProjPayload,
} from './coopTypes';
import { CombatTypeId, getTypeEffectiveness } from './typeEffectiveness';
import {
  ActiveAttributeSlot,
  ActiveBuildSlot,
  ArenaUpgradeChoice,
  ArenaUpgradeId,
  ArenaUpgradeLevels,
  ArenaUpgradePayload,
  BossAttributeChoice,
  BossAttributeId,
  BossHudInfo,
  BossRewardPayload,
  DifficultyConfig,
  EnemyArchetype,
  GameDifficulty,
  GameMode,
  GameState,
  GbaExtraTypeId,
  GbaStatusId,
  HudSnapshot,
  LevelUpChoice,
  MoveId,
  PlayerProgress,
  PokemonSkinCategory,
  PokemonTypeId,
  RelicId,
  StarterDefinition,
  StarterId,
  StoryDialoguePayload,
  StoryHudInfo,
  StoryPhase,
} from './types';
import {
  SkillTreeComputedBonuses,
  SkillTreeNodeId,
  SkillTreePayload,
  SkillTreeRanks,
  canUnlockSkillTreeNode,
  computeSkillTreeBonuses,
  countUnlockedSkillTreeRanks,
  createInitialSkillTreeRanks,
} from './skillTree';
import {
  STORY_CHAPTERS,
  StoryChapterDef,
  getStoryBossById,
  getStoryEnemyById,
  isStoryPlayableStarter,
} from './storyMode';
import {
  StoryTerrainEffect,
  StoryTerrainKind,
  evaluateStoryTerrainInteraction,
  sampleStoryTerrainAt,
} from './storyTerrainInteractions';
import {
  ControlsLayout,
  createDefaultControlsLayout,
  sanitizeControlsLayout,
} from './displaySettings';
import { clientToCanvasLocal, getLogicalElementSize } from './viewportTransform';
import {
  drawDustPuffParticle,
  drawShieldShardParticle,
  drawSparkStreakParticle,
  getZoneDustPalette,
} from './particleSystem';
import { GlobalEnvironmentController } from './environmentEffects';

const DUNGEON_WORLD_HALF = 1050;
const ARENA_WORLD_HALF = 475;
const WAVE_DURATION_SEC = 26;
const MAX_PARTICLES = 340;
const MAX_PICKUPS = 140;
const MAX_DAMAGE_NUMBERS = 44;
const PVP_BURST_CADENCE_SEC = 0.22;
const PVP_REGEN_DELAY_SEC = 3.5;

export function getPvpMaxAmmo(starterId: StarterId): number {
  if (starterId === 'cubone') return 1;
  if (starterId === 'ralts') return 2;
  if (starterId === 'bulbasaur') return 4;
  return 3;
}

function getPvpReloadSec(starter: StarterDefinition): number {
  if (starter.id === 'arceus') return 1.95;
  if (starter.id === 'ralts') return 1.42;
  if (starter.id === 'bulbasaur') return 1.08;
  return Math.max(1.05, Math.min(1.42, starter.attackCooldown * 1.48));
}

type CombatStatusId = 'brn' | 'par' | 'frz' | 'psn' | 'slp' | 'cnf';

interface PvpRemoteProjectile {
  kind: ProjectileVisualKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  spinAngle: number;
}

interface EnemyEntity {
  id: number;
  archetype: EnemyArchetype;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  dirRow: number;
  animTime: number;
  hitFlashTimer: number;
  slowTimer: number;
  burnTimer: number;
  burnTickAccum: number;
  burnDps: number;
  paralyzeTimer: number;
  paralyzeStunTimer: number;
  paralyzeNextJolt: number;
  freezeTimer: number;
  poisonTimer: number;
  poisonTickAccum: number;
  poisonDps: number;
  sleepTimer: number;
  confuseTimer: number;
  confusePhase: number;
  statusVfxAccum: number;
  shootTimer: number;
  telegraphTimer: number;
  fuseTimer: number;
  fuseMax: number;
  knockVx: number;
  knockVy: number;
  attackCycle: number;
  isArenaBoss?: boolean;
  arenaDashDelay?: number;
  arenaDashTimer?: number;
  arenaDashVx?: number;
  arenaDashVy?: number;
  syncTargetX?: number;
  syncTargetY?: number;
  pvpPlayerId?: string;
  silkSlowStacks?: number;
  defenseShredTimer?: number;
  hypnotizedTimer?: number;
  levitateTimer?: number;
  sirenExposureTimer?: number;
  attackSlowTimer?: number;
  absolMarkedTimer?: number;
  bossSuperCounter?: number;
  bossInvulnTimer?: number;
  bossHidden?: boolean;
  bossVolcaronaStacks?: number;
  bossGiratinaHitCounter?: number;
  bossLastArceusElement?: ArceusBeamElement | null;
}

const PLAYABLE_BOSS_STARTER_MAP: Record<string, StarterId> = {
  gengar_boss: 'gengar',
  dragonite_boss: 'dratini',
  tyranitar_boss: 'tyranitar',
  mewtwo_boss: 'mewtwo',
  zoroark_boss: 'zorua',
  volcarona_boss: 'volcarona',
  hydreigon_boss: 'hydreigon',
  giratina_boss: 'giratina',
  arceus_boss: 'arceus',
};

interface BossActiveSuper {
  ownerId: number;
  starterId: StarterId;
  effect: ActiveSuperEffect;
  attackType: CombatTypeId;
  fallbackX: number;
  fallbackY: number;
  hitPlayerOnce?: boolean;
  playerHitCooldown?: number;
  telegraphDelay?: number;
  telegraphMaxDelay?: number;
  telegraphAngle?: number;
  telegraphColor?: string;
}

interface SuperActivationScreenParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'star' | 'streak';
  angle: number;
  spin: number;
}

interface SuperActivationOverlayState {
  timer: number;
  maxTimer: number;
  moveName: string;
  pokemonName: string;
  primaryColor: string;
  accentColor: string;
  dexId: string;
  pokeApiSpriteId?: number;
  fallbackColor: string;
  isShiny: boolean;
  originWorldX: number;
  originWorldY: number;
  particles: SuperActivationScreenParticle[];
  speedLines: Array<{
    angle: number;
    lengthFrac: number;
    width: number;
    offset: number;
    alpha: number;
  }>;
}

interface RemoteAllyEntity {
  id: string;
  name: string;
  starterId: StarterId;
  visualDexId: string;
  visualPokeApiSpriteId?: number;
  visualColor: string;
  visualName: string;
  isShiny: boolean;
  isHost: boolean;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  dirRow: number;
  walkAnimTime: number;
  hp: number;
  maxHp: number;
  armorHp?: number;
  armorMaxHp?: number;
  downed: boolean;
  reviveProgress: number;
  projectiles: CoopRemoteProjVisual[];
  activeSupers: ActiveSuperEffect[];
  meteors: CoopRemoteMeteorVisual[];
  wisp?: CoopRemoteWispVisual;
}

interface ArenaHazard {
  id: number;
  kind: 'zone_slam' | 'laser_line' | 'cross_nova';
  x: number;
  y: number;
  radius: number;
  angle: number;
  length: number;
  width: number;
  arms: number;
  timer: number;
  maxTimer: number;
  damage: number;
  color: string;
  inflictsBurn?: boolean;
  inflictsSlow?: boolean;
  attackType?: CombatTypeId;
}

type ProjectileVisualKind =
  | 'electric'
  | 'electric_line'
  | 'fire'
  | 'grass'
  | 'water'
  | 'normal'
  | 'aura'
  | 'psychic'
  | 'ghost'
  | 'ice'
  | 'dark'
  | 'bug'
  | 'dragon'
  | 'bone'
  | 'feather_dagger'
  | 'mud_splat'
  | 'light_orb'
  | 'water_shuriken'
  | 'iron_spike'
  | 'electric_orb';

interface PlayerProjectile {
  id: number;
  kind: ProjectileVisualKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  pierce: number;
  life: number;
  maxLife: number;
  color: string;
  hitIds: Set<number>;
  knockback: number;
  splashRadius: number;
  chainCount: number;
  slowOnHit?: number;
  homing?: boolean;
  returning?: boolean;
  isCuboneBoomerang?: boolean;
  returnSpeed?: number;
  spinAngle: number;
  specialCritType?: PokemonTypeId;
  attackType?: CombatTypeId;
  bouncesLeft?: number;
  silkSlow?: boolean;
  flinchChance?: number;
  ignoresDefense?: boolean;
  leavesFirePatch?: boolean;
  volcaronaBuff?: boolean;
  hypnotizeOnHit?: boolean;
  defenseShredSec?: number;
  poisonOnHitSec?: number;
}

interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  life: number;
  inflictsBurn?: boolean;
  kind?: 'orb' | 'electric';
  visualKind?: ProjectileVisualKind;
  spinAngle?: number;
  splashRadius?: number;
  volcaronaOwnerId?: number;
  passesObstacles?: boolean;
  attackType?: CombatTypeId;
}

interface PickupEntity {
  id: number;
  kind: 'xp' | 'coin' | 'berry' | 'magnet';
  x: number;
  y: number;
  value: number;
  bobPhase: number;
  magnetized: boolean;
  age: number;
  maxAge?: number;
}

interface ParticleFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape:
    | 'circle'
    | 'ring'
    | 'spark'
    | 'spark_streak'
    | 'dust'
    | 'shard'
    | 'bolt'
    | 'star'
    | 'crit_star'
    | 'slash'
    | 'flame'
    | 'zap'
    | 'ice_shard'
    | 'bubble'
    | 'xp_spark'
    | 'coin_glint'
    | 'zzz'
    | 'heart';
  layer?: 'ground' | 'air';
  tx?: number;
  ty?: number;
  angle?: number;
  spin?: number;
  drag?: number;
  gravity?: number;
  growRate?: number;
  outline?: string;
}

interface DamageNumber {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface DashGhost {
  x: number;
  y: number;
  dirRow: number;
  alpha: number;
}

interface MeteorStrike {
  x: number;
  y: number;
  radius: number;
  delay: number;
  maxDelay: number;
  damage: number;
}

interface MeleeSlashFx {
  x: number;
  y: number;
  angle: number;
  range: number;
  halfArc: number;
  sweepDir: 1 | -1;
  isCross: boolean;
  life: number;
  maxLife: number;
  style?: GbaMeleeStyle;
  isShiny?: boolean;
  isRemote?: boolean;
}

interface MistParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radiusX: number;
  radiusY: number;
  baseAlpha: number;
  phase: number;
  pulseSpeed: number;
  driftAmpY: number;
  driftFreqY: number;
  layer: 'ground' | 'canopy';
  kind: 'wisp' | 'mote';
  variant: 0 | 1 | 2;
  rotation: number;
}

interface MistZoneStyle {
  primaryRgb: string;
  secondaryRgb: string;
  moteColor: string;
  densityMult: number;
}

function getMistZoneStyle(zoneName: string): MistZoneStyle {
  if (
    zoneName.includes('Vulcânica') ||
    zoneName.includes('Escarlates') ||
    zoneName.includes('Forja') ||
    zoneName.includes('Dragões') ||
    zoneName.includes('Carmesim')
  ) {
    return {
      primaryRgb: '251, 168, 112',
      secondaryRgb: '220, 108, 72',
      moteColor: '#FED7AA',
      densityMult: 0.78,
    };
  }
  if (
    zoneName.includes('Geleira') ||
    zoneName.includes('Coralina') ||
    zoneName.includes('Submerso') ||
    zoneName.includes('Nuvens')
  ) {
    return {
      primaryRgb: '186, 234, 254',
      secondaryRgb: '125, 198, 240',
      moteColor: '#E0F2FE',
      densityMult: 0.88,
    };
  }
  if (
    zoneName.includes('Pântano') ||
    zoneName.includes('Tóxico') ||
    zoneName.includes('Cogumelos') ||
    zoneName.includes('Selva')
  ) {
    return {
      primaryRgb: '164, 240, 188',
      secondaryRgb: '116, 206, 152',
      moteColor: '#BBF7D0',
      densityMult: 0.94,
    };
  }
  if (
    zoneName.includes('Eclipse') ||
    zoneName.includes('Assombrada') ||
    zoneName.includes('Psíquica') ||
    zoneName.includes('Cristal') ||
    zoneName.includes('Infinito')
  ) {
    return {
      primaryRgb: '216, 186, 254',
      secondaryRgb: '168, 128, 236',
      moteColor: '#F3E8FF',
      densityMult: 0.9,
    };
  }
  if (zoneName.includes('Trilha') || zoneName.includes('Usina')) {
    return {
      primaryRgb: '253, 232, 168',
      secondaryRgb: '234, 196, 112',
      moteColor: '#FEF3C7',
      densityMult: 0.76,
    };
  }
  if (zoneName.includes('Ruínas')) {
    return {
      primaryRgb: '188, 238, 224',
      secondaryRgb: '142, 210, 196',
      moteColor: '#C5F6E8',
      densityMult: 0.86,
    };
  }
  if (zoneName.includes('Crepúsculo')) {
    return {
      primaryRgb: '246, 224, 184',
      secondaryRgb: '218, 184, 138',
      moteColor: '#FDE8C4',
      densityMult: 0.72,
    };
  }
  if (
    zoneName.includes('Astral') ||
    zoneName.includes('Paradoxal') ||
    zoneName.includes('Eterno') ||
    zoneName.includes('Ultracósmica') ||
    zoneName.includes('Torre')
  ) {
    return {
      primaryRgb: '198, 220, 252',
      secondaryRgb: '152, 182, 238',
      moteColor: '#DBEAFE',
      densityMult: 0.88,
    };
  }
  // Signature cool silvery-sage forest mist for 'Bosque Nebuloso'
  return {
    primaryRgb: '218, 246, 234',
    secondaryRgb: '174, 224, 206',
    moteColor: '#E2FCEB',
    densityMult: 1.0,
  };
}

export interface DungeonEngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onLevelUpReady: (level: number, choices: LevelUpChoice[]) => void;
  onSkillTreeReady?: (payload: SkillTreePayload) => void;
  onBossRewardReady: (payload: BossRewardPayload) => void;
  onArenaUpgradeReady: (payload: ArenaUpgradePayload) => void;
  onStoryDialogue?: (payload: StoryDialoguePayload) => void;
  onStoryPokeballChoice?: () => void;
  onStoryChapterReached?: (chapterNumber: number) => void;
  onWaveBanner: (
    wave: number,
    zoneName: string,
    bossName?: string,
    isMegaBoss?: boolean
  ) => void;
  onRunOver: (payload: {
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
    encounteredDexIds: string[];
    endReason?: 'defeat' | 'victory' | 'extracted';
    pvpWinnerName?: string;
    pvpWon?: boolean;
    pvpRoundWins?: number;
    pvpTotalRounds?: number;
    storyChapterReached?: number;
    storyMapName?: string;
    storyCompleted?: boolean;
  }) => void;
}

export class DungeonWaveEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: DungeonEngineCallbacks;

  private rafId: number | null = null;
  private lastTime = 0;
  private ambientTime = 0;

  private viewWidth = 420;
  private viewHeight = 760;
  private dpr = 1;
  private reducedMotion = false;

  private state: GameState = 'TITLE_MENU';
  private gameMode: GameMode = 'dungeon';
  private difficulty: GameDifficulty = 'normal';
  private worldHalf = DUNGEON_WORLD_HALF;
  private progress: PlayerProgress;
  private starter: StarterDefinition = STARTERS[0];
  private isShinyRun = false;
  private activeVisualDexId = '0025';
  private activePokeApiSpriteId: number | undefined = undefined;
  private activeVisualColor = '#FACC15';
  private activeSkinCategory: 'base' | PokemonSkinCategory = 'base';
  private activeDisplayName = 'Pikachu';
  private arenaEvolutionStage = 0;
  private arenaChainIndex = -1;

  // Story Mode progression state
  private storyChapterIndex = 0;
  private storyPhase: StoryPhase = 'find_pokeball';
  private storyKillsInChapter = 0;
  private storyPartnerChosen = false;
  private storyPokeballPos: { x: number; y: number } | null = null;
  private storyPortalPos: { x: number; y: number } | null = null;
  private storyNextActionAfterDialogue: 'play' | 'pokeball_choice' | 'victory' = 'play';
  private storyBerryTimer = 9;
  private activeStoryTerrainEffect: StoryTerrainEffect | null = null;
  private storyTerrainTickAccum = 0;
  private storyTerrainVfxAccum = 0;
  private storyTerrainCalloutCooldown = 0;
  private storyTerrainEnemyTickAccum = 0;

  // Camera & Display Options
  private camX = 0;
  private camY = 0;
  private cameraZoom = 1;
  private hudOpacity = 1;
  private colorblindMode = false;
  private language: AppLanguage = DEFAULT_LANGUAGE;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  // Player state
  private px = 0;
  private py = 0;
  private facingX = 0;
  private facingY = 1;
  private dirRow = 0;
  private walkAnimTime = 0;
  private hp = 100;
  private maxHp = 100;
  private playerArmorHp = 0;
  private playerArmorMaxHp = 0;
  private xp = 0;
  private xpToNext = 50;
  private level = 1;
  private hurtInvuln = 0;
  private playerHitFlash = 0;
  private playerDamageFlashTimer = 0;
  private playerDamageFlashMax = 0.28;
  private playerDamageFlashIntensity = 0;
  private dashCooldown = 0;
  private dashMaxCooldown = 3.2;
  private dashActiveTimer = 0;
  private dashVx = 0;
  private dashVy = 0;
  private superCharge = 0;
  private superReadyNotified = false;
  private superActivationFx: SuperActivationOverlayState | null = null;
  private dittoTransformId: StarterId | null = null;
  private dittoTransformTimer = 0;
  private dittoTransformMaxTimer = 50;
  private playerBurnTimer = 0;
  private playerBurnMaxDuration = 4.2;
  private playerBurnTickAccum = 0;
  private playerBurnVfxAccum = 0;
  private playerBurnDps = 4;
  private playerPoisonTimer = 0;
  private playerPoisonMaxDuration = 4.5;
  private playerPoisonTickAccum = 0;
  private playerPoisonDps = 3.5;
  private playerParalyzeTimer = 0;
  private playerParalyzeMaxDuration = 3.4;
  private playerParalyzeStunTimer = 0;
  private playerParalyzeJoltCooldown = 0;
  private playerSleepTimer = 0;
  private playerSleepMaxDuration = 1.9;
  private playerFreezeTimer = 0;
  private playerFreezeMaxDuration = 1.3;
  private playerConfuseTimer = 0;
  private playerConfuseMaxDuration = 2.6;
  private playerStatusVfxAccum = 0;
  private playerStatusImmunityCooldown = 0;
  private shinySparkleAccum = 0;
  private walkDustAccum = 0;
  private dashTrailAccum = 0;
  private walkStrideSign = 1;
  private bossDustAccum = 0;

  // Skill Tree Mode state (3-branch radial progression, no TMs, no Guild Shop upgrades)
  private skillTreeRanks: SkillTreeRanks = createInitialSkillTreeRanks();
  private skillTreePoints = 0;
  private skillTreeBonuses: SkillTreeComputedBonuses = computeSkillTreeBonuses(
    createInitialSkillTreeRanks()
  );
  private skillTreeSpeedSurgeTimer = 0;
  private skillTreeBarrierCooldown = 18;
  private pendingSkillTreeOpenReason: 'level_up' | 'boss' | null = null;

  // Gacha 2 unique Pokémon mechanics state
  private magikarpSuperCount = 0;
  private gyaradosFormTimer = 0;
  private caterpieCocoonTimer = 0;
  private snorlaxSleepTimer = 0;
  private mimikyuDisguiseActive = false;
  private mimikyuFuryTimer = 0;
  private weavileStealthTimer = 0;
  private weavileFreezeNextHit = false;
  private volcaronaDanceStacks = 0;
  private volcaronaDanceTimer = 0;
  private metagrossHitCounter = 0;
  private giratinaHitCounter = 0;
  private annihilapeRage = 0;
  private baxcaliburVulnTimer = 0;
  private zigzagStepsLeft = 0;
  private zigzagStepTimer = 0;
  private zigzagAngle = 0;
  private salamenceFlightTimer = 0;
  private salamenceFlightVx = 0;
  private salamenceFlightVy = 0;
  private salamenceMeteorAccum = 0;
  private dragapultBarrageTimer = 0;
  private dragapultDreepyLeft = 0;
  private dragapultFireAccum = 0;
  private garchompBurrowTimer = 0;
  private garchompBurrowAngle = 0;
  private giratinaVanishTimer = 0;
  private baxcaliburRushTimer = 0;
  private baxcaliburRushVx = 0;
  private baxcaliburRushVy = 0;
  private baxcaliburRushHitIds = new Set<number>();
  private kingambitFallenBonus = 0;
  private groundPatches: Array<{
    x: number;
    y: number;
    radius: number;
    life: number;
    maxLife: number;
    kind: 'fire' | 'ice' | 'mud';
    damagePerSec: number;
    tickAccum: number;
  }> = [];

  // Run telemetry
  private wave = 1;
  private waveTimer = 0;
  private waveTransition: {
    phase: 'fade_out' | 'fade_in';
    timer: number;
    fadeOutDur: number;
    fadeInDur: number;
    peakAlpha: number;
    targetWave: number;
    zoneChanged: boolean;
    groutColor: string;
    accentColor: string;
  } | null = null;
  private levelUpFlashFx: {
    timer: number;
    maxDuration: number;
    accentColor: string;
    particles: Array<{
      angle: number;
      speed: number;
      dist: number;
      driftY: number;
      size: number;
      color: string;
      kind: 'star' | 'orb' | 'streak';
      twinklePhase: number;
      life: number;
      maxLife: number;
      drag: number;
    }>;
  } | null = null;
  private elapsedSec = 0;
  private koCount = 0;
  private coinsRun = 0;
  private bossesDefeated = 0;
  private megaBossesDefeated = 0;
  private bossSpawnedForWave = 0;
  private spawnAccum = 0;
  private regenAccum = 0;
  private encounteredDex = new Set<string>();

  // Active build
  private moveLevels: Record<MoveId, number> = {
    primary: 1,
    will_o_wisp: 0,
    thunderbolt: 0,
    bonemerang: 0,
    icy_wind: 0,
    draco_meteor: 0,
  };
  private relicLevels: Record<RelicId, number> = {
    magnet_charm: 0,
    exp_share: 0,
    amulet_coin: 0,
    scope_lens: 0,
  };
  private bossAttrLevels: Record<BossAttributeId, number> = {
    damage: 0,
    max_hp: 0,
    speed: 0,
    cooldown: 0,
    regen: 0,
  };
  private arenaUpgradeLevels: ArenaUpgradeLevels = {
    max_hp: 0,
    damage: 0,
    speed: 0,
    health_drops: 0,
  };
  private arenaWaveTarget = 0;
  private arenaWaveSpawned = 0;
  private arenaWaveKilled = 0;
  private arenaWaveBossSpawned = false;
  private arenaBerrySpawnTimer = 7;
  private arenaUpgradePending = false;
  private arenaHazards: ArenaHazard[] = [];
  private pendingBossRewards: Array<{
    bossName: string;
    bossDexId: string;
    bossPokeApiSpriteId?: number;
    bossIsShiny?: boolean;
    bossIsMegaBoss?: boolean;
    bossType: GbaExtraTypeId;
  }> = [];

  private primaryTimer = 0.2;
  private thunderTimer = 1.2;
  private boneTimer = 1.6;
  private icyTimer = 2.0;
  private meteorTimer = 2.5;
  private wispAngle = 0;
  private wispTickCooldown = new Map<number, number>();

  private nextId = 1;
  private enemies: EnemyEntity[] = [];
  private projectiles: PlayerProjectile[] = [];
  private enemyProjectiles: EnemyProjectile[] = [];
  private pickups: PickupEntity[] = [];
  private particles: ParticleFx[] = [];
  private damageNumbers: DamageNumber[] = [];
  private lastSuperEffTextAt = 0;
  private lastWeakEffTextAt = 0;
  private dashGhosts: DashGhost[] = [];
  private meteors: MeteorStrike[] = [];
  private meleeSlashes: MeleeSlashFx[] = [];
  private sandileFlurry: Array<{
    delay: number;
    angle: number;
    lvl: number;
    dmg: number;
    hitIndex: number;
  }> = [];
  private lastArceusBeamElement: ArceusBeamElement | null = null;
  private meleeComboStep = 0;
  private meleeLungeTimer = 0;
  private meleeLungeMax = 0.14;
  private meleeLungeAngle = 0;
  private meleeLungeDist = 0;
  private recentDamageBucket = 0;
  private recentHitAvg = 0;
  private activeSupers: ActiveSuperEffect[] = [];
  private bossSupers: BossActiveSuper[] = [];
  private obstacles: MapObstacle[] = [];
  private mistParticles: MistParticle[] = [];
  private mistSpriteCache = new Map<string, HTMLCanvasElement[]>();
  private globalEnv = new GlobalEnvironmentController();

  private keys = new Set<string>();
  // Left mobile movement joystick
  private joyPointerId: number | null = null;
  private joyOriginX = 0;
  private joyOriginY = 0;
  private joyCurrX = 0;
  private joyCurrY = 0;
  private joyVecX = 0;
  private joyVecY = 0;

  // Right mobile aim & fire joystick (Brawl Stars style)
  private aimJoyPointerId: number | null = null;
  private aimJoyOriginX = 0;
  private aimJoyOriginY = 0;
  private aimJoyCurrX = 0;
  private aimJoyCurrY = 0;
  private aimJoyVecX = 0;
  private aimJoyVecY = 0;
  private aimJoyMag = 0;

  // Desktop mouse aim & hold-left-click shooting state vs mobile touch dual-stick mode
  private touchMode = false;
  private controlsLayout: ControlsLayout = createDefaultControlsLayout();
  private mouseAimActive = true;
  private mouseInsideCanvas = false;
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private isMouseFiring = false;
  private aimAngle = 0;
  private aimRecoil = 0;

  private hudEmitAccum = 0;
  private titleBackdropRendered = false;
  private vignetteCacheGrad: CanvasGradient | null = null;
  private vignetteCacheW = 0;
  private vignetteCacheH = 0;
  private renderQueue: Array<{
    kind: 0 | 1 | 2 | 3;
    y: number;
    obs?: MapObstacle;
    enemy?: EnemyEntity;
    ally?: RemoteAllyEntity;
  }> = [];

  // Real-time Arena Co-op (2-3 players) state
  private coopRoom: CoopRoomState | null = null;
  private coopPlayerId: string | null = null;
  private coopIsHost = false;
  private coopPlayerCount = 1;
  private coopDowned = false;
  private coopReviveProgress = 0;
  private coopWaitingUpgradeCount = 0;
  private coopWaitingWaveAdvance = false;
  private coopPendingBannerZone: string | undefined = undefined;
  private coopStateSendAccum = 0;
  private coopWorldSendAccum = 0;
  private coopFxCooldown = 0;
  private coopStateDirty = false;
  private coopRemoteScore = 0;
  private remotePlayers = new Map<string, RemoteAllyEntity>();
  private coopUnsubscribe: (() => void) | null = null;

  // Real-time 3-Round PvP (Open Arena + Brawl Stars Ammo) state
  private pvpMaxAmmo = 3;
  private pvpAmmo = 3;
  private pvpReloadSec = 1.2;
  private pvpOutOfCombatTimer = 0;
  private pvpRound = 1;
  private pvpMaxRounds = 3;
  private pvpRoundWins: Record<string, number> = {};
  private pvpEliminated = false;
  private pvpIntermissionTimer = 0;
  private pvpAwaitingNextRound = false;
  private pvpIntermissionText: string | undefined = undefined;
  private pvpLastAttackerId: string | null = null;
  private pvpKnockVx = 0;
  private pvpKnockVy = 0;
  private pvpSlowTimer = 0;
  private pvpStunTimer = 0;
  private pvpWinnerName: string | undefined = undefined;
  private pvpWon: boolean | undefined = undefined;
  private pvpRemoteProjectiles: PvpRemoteProjectile[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    initialProgress: PlayerProgress,
    callbacks: DungeonEngineCallbacks
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.progress = initialProgress;
    this.callbacks = callbacks;

    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (typeof window !== 'undefined') {
      const hasCoarse = window.matchMedia('(pointer: coarse)').matches;
      const hasFine = window.matchMedia('(pointer: fine)').matches;
      this.touchMode = hasCoarse && !hasFine;
      this.mouseAimActive = !this.touchMode;
    }

    spriteCollab.preload(
      [
        ...STARTERS.slice(0, 6).map((s) => s.dexId),
        ...ENEMY_ARCHETYPES.slice(0, 6).map((e) => e.dexId),
        BOSS_ARCHETYPES[0].dexId,
      ],
      false
    );

    this.obstacles = generateMapObstacles(this.worldHalf, 202604);
    this.initMistParticles();
    this.resize();
    this.bindEvents();
    this.startLoop();
  }

  public updateProgress(progress: PlayerProgress): void {
    this.progress = progress;
  }

  public setState(state: GameState): void {
    this.state = state;
    if (state === 'TITLE_MENU') {
      this.titleBackdropRendered = false;
      this.clearCoopSession();
    }
    if (state !== 'PLAYING') {
      this.clearScreenShake();
      this.keys.clear();
      this.joyPointerId = null;
      this.joyVecX = 0;
      this.joyVecY = 0;
      this.aimJoyPointerId = null;
      this.aimJoyVecX = 0;
      this.aimJoyVecY = 0;
      this.aimJoyMag = 0;
      this.isMouseFiring = false;
      this.canvas.style.cursor = 'default';
    } else if (this.mouseAimActive && this.mouseInsideCanvas) {
      this.canvas.style.cursor = 'none';
    }
  }

  public isCoopActive(): boolean {
    return this.coopRoom !== null;
  }

  public clearCoopSession(): void {
    if (this.coopUnsubscribe) {
      this.coopUnsubscribe();
      this.coopUnsubscribe = null;
    }
    this.coopRoom = null;
    this.coopPlayerId = null;
    this.coopIsHost = false;
    this.coopPlayerCount = 1;
    this.coopDowned = false;
    this.coopReviveProgress = 0;
    this.coopWaitingUpgradeCount = 0;
    this.coopWaitingWaveAdvance = false;
    this.coopPendingBannerZone = undefined;
    this.coopStateSendAccum = 0;
    this.coopWorldSendAccum = 0;
    this.coopFxCooldown = 0;
    this.coopRemoteScore = 0;
    this.remotePlayers.clear();
    this.pvpEliminated = false;
    this.pvpIntermissionTimer = 0;
    this.pvpAwaitingNextRound = false;
    this.pvpIntermissionText = undefined;
    this.pvpLastAttackerId = null;
    this.pvpKnockVx = 0;
    this.pvpKnockVy = 0;
    this.pvpSlowTimer = 0;
    this.pvpStunTimer = 0;
    this.pvpRound = 1;
    this.pvpMaxRounds = 3;
    this.pvpRoundWins = {};
    this.pvpWinnerName = undefined;
    this.pvpWon = undefined;
    this.pvpRemoteProjectiles = [];
  }

  public startCoopArenaRun(
    starterId: StarterId,
    isShiny: boolean,
    progress: PlayerProgress,
    room: CoopRoomState,
    localPlayerId: string,
    spawns: CoopSpawnAssignment[]
  ): void {
    this.clearCoopSession();
    this.coopRoom = room;
    this.coopPlayerId = localPlayerId;
    this.coopIsHost = room.hostId === localPlayerId;
    this.coopPlayerCount = Math.max(2, Math.min(3, room.players.length));
    this.coopDowned = false;
    this.coopReviveProgress = 0;
    this.coopWaitingUpgradeCount = 0;
    this.coopWaitingWaveAdvance = false;
    this.coopPendingBannerZone = undefined;
    this.coopRemoteScore = 0;

    const isPvp = room.roomMode === 'pvp';
    if (isPvp) {
      this.pvpRound = room.pvpRound ?? 1;
      const minRequiredRounds = room.players.length >= 3 ? 5 : 3;
      this.pvpMaxRounds = Math.max(minRequiredRounds, room.pvpMaxRounds ?? minRequiredRounds);
      this.pvpRoundWins = { ...(room.pvpRoundWins ?? {}) };
      for (const p of room.players) {
        if (typeof this.pvpRoundWins[p.id] !== 'number') {
          this.pvpRoundWins[p.id] = 0;
        }
      }
      this.pvpEliminated = false;
      this.pvpIntermissionTimer = 0;
      this.pvpAwaitingNextRound = false;
      this.pvpIntermissionText = undefined;
    }

    const spawnMap = new Map(spawns.map((s) => [s.playerId, s]));
    for (const p of room.players) {
      if (p.id === localPlayerId) continue;
      const sp = spawnMap.get(p.id) ?? { x: 48, y: 0 };
      const rivalStarter = STARTERS.find((s) => s.id === p.starterId) ?? STARTERS[0];
      const initHp = isPvp ? Math.round(rivalStarter.baseHp * 2.6) : 100;
      spriteCollab.getSheet(p.visualDexId, p.isShiny, p.visualPokeApiSpriteId);
      this.remotePlayers.set(p.id, {
        id: p.id,
        name: p.name,
        starterId: p.starterId,
        visualDexId: p.visualDexId,
        visualPokeApiSpriteId: p.visualPokeApiSpriteId,
        visualColor: p.visualColor,
        visualName: p.visualName,
        isShiny: p.isShiny,
        isHost: p.id === room.hostId,
        x: sp.x,
        y: sp.y,
        targetX: sp.x,
        targetY: sp.y,
        dirRow: 0,
        walkAnimTime: 0,
        hp: initHp,
        maxHp: initHp,
        downed: false,
        reviveProgress: 0,
        projectiles: [],
        activeSupers: [],
        meteors: [],
      });
    }

    const mySpawn = spawnMap.get(localPlayerId) ?? { x: 0, y: 0 };
    this.startRun(starterId, isShiny, progress, isPvp ? 'pvp' : 'arena', true, mySpawn);

    this.coopUnsubscribe = arenaCoopClient.onMessage((msg) => {
      this.handleCoopServerMessage(msg);
    });
  }

  public startRun(
    starterId: StarterId,
    isShiny: boolean,
    progress: PlayerProgress,
    mode: GameMode = 'dungeon',
    preserveCoop = false,
    spawnOverride?: { x: number; y: number },
    storyStartChapterIndex = 0,
    difficulty: GameDifficulty = 'normal'
  ): void {
    if (!preserveCoop) {
      this.clearCoopSession();
    }
    this.progress = progress;
    this.gameMode = mode;
    this.difficulty = mode === 'pvp' ? 'normal' : difficulty;
    const isOpenClearing = mode === 'arena' || mode === 'pvp';
    const isStory = mode === 'story';
    const clampedStoryStartIdx = Math.max(
      0,
      Math.min(STORY_CHAPTERS.length - 1, Math.floor(storyStartChapterIndex))
    );
    const initialStoryChapter = STORY_CHAPTERS[clampedStoryStartIdx] ?? STORY_CHAPTERS[0];
    this.worldHalf = isOpenClearing
      ? ARENA_WORLD_HALF
      : isStory
        ? initialStoryChapter.worldHalf
        : DUNGEON_WORLD_HALF;
    const effectiveStarterId: StarterId = isStory ? 'pikachu' : starterId;
    this.starter = STARTERS.find((s) => s.id === effectiveStarterId) ?? STARTERS[0];
    this.isShinyRun =
      (isStory ? progress.unlockedShinies.includes('pikachu') && progress.selectedShiny && progress.selectedStarter === 'pikachu' : isShiny) &&
      progress.unlockedShinies.includes(this.starter.id);

    const visual = resolveStarterVisual(progress, this.starter.id, this.isShinyRun);
    this.activeVisualDexId = visual.dexId;
    this.activePokeApiSpriteId = visual.pokeApiSpriteId;
    this.activeVisualColor = this.isShinyRun
      ? visual.shinyFallbackColor
      : visual.fallbackColor;
    this.activeSkinCategory = visual.category;
    this.activeDisplayName = visual.displayName;
    this.arenaEvolutionStage = 0;
    const evoChain = ARENA_EVOLUTION_CHAINS[this.starter.id] ?? [];
    this.arenaChainIndex = visual.skin ? evoChain.indexOf(visual.skin.id) : -1;

    spriteCollab.getSheet(
      this.activeVisualDexId,
      this.isShinyRun,
      this.activePokeApiSpriteId
    );
    spriteCollab.preload([this.starter.dexId], this.isShinyRun);
    for (const enemy of ENEMY_ARCHETYPES) {
      spriteCollab.getSheet(enemy.dexId, Boolean(enemy.isShiny), enemy.pokeApiSpriteId);
    }
    for (const boss of BOSS_ARCHETYPES) {
      spriteCollab.getSheet(boss.dexId, Boolean(boss.isShiny), boss.pokeApiSpriteId);
    }

    this.px = spawnOverride ? spawnOverride.x : 0;
    this.py = spawnOverride ? spawnOverride.y : 0;
    this.camX = this.px;
    this.camY = this.py;
    this.facingX = 0;
    this.facingY = 1;
    this.dirRow = 0;
    this.walkAnimTime = 0;
    this.isMouseFiring = false;
    this.joyPointerId = null;
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.aimJoyPointerId = null;
    this.aimJoyVecX = 0;
    this.aimJoyVecY = 0;
    this.aimJoyMag = 0;
    this.aimRecoil = 0;
    this.aimAngle = Math.PI * 0.5;
    if (this.mouseScreenX === 0 && this.mouseScreenY === 0) {
      this.mouseScreenX = this.viewWidth * 0.5;
      this.mouseScreenY = this.viewHeight * 0.5 + 80;
    }
    if (this.mouseAimActive && this.mouseInsideCanvas) {
      this.canvas.style.cursor = 'none';
    }

    const activeUpgrades = getPokemonUpgrades(this.progress, this.starter.id);
    const bonusHp = mode === 'skill_tree' ? 0 : activeUpgrades.vitality * 15;
    this.skillTreeRanks = createInitialSkillTreeRanks();
    this.skillTreeBonuses = computeSkillTreeBonuses(this.skillTreeRanks);
    this.skillTreePoints = mode === 'skill_tree' ? 1 : 0;
    this.skillTreeSpeedSurgeTimer = 0;
    this.skillTreeBarrierCooldown = 18;
    this.pendingSkillTreeOpenReason = null;
    if (mode === 'pvp') {
      // Balanced PvP stats: equalized HP (no Guild Shop disparity) + Brawl Stars ammo pool
      this.maxHp = Math.round(this.starter.baseHp * 2.6);
      this.pvpMaxAmmo = getPvpMaxAmmo(this.starter.id);
      this.pvpAmmo = this.pvpMaxAmmo;
      this.pvpReloadSec = getPvpReloadSec(this.starter);
      this.pvpOutOfCombatTimer = 0;
      this.pvpEliminated = false;
      this.pvpLastAttackerId = null;
      this.pvpKnockVx = 0;
      this.pvpKnockVy = 0;
      this.pvpSlowTimer = 0;
      this.pvpStunTimer = 0;
      this.pvpRemoteProjectiles = [];
    } else {
      this.maxHp = this.starter.baseHp + bonusHp;
    }
    this.hp = this.maxHp;
    this.playerArmorHp = 0;
    this.playerArmorMaxHp = 0;
    this.xp = 0;
    this.xpToNext = 95;
    this.level = 1;
    this.hurtInvuln = mode === 'pvp' ? 1.5 : 0;
    this.playerHitFlash = 0;
    this.playerDamageFlashTimer = 0;
    this.playerDamageFlashIntensity = 0;
    this.clearScreenShake();
    this.dashCooldown = 0;
    this.dashActiveTimer = 0;
    this.dittoTransformId = null;
    this.dittoTransformTimer = 0;
    this.dittoTransformMaxTimer = 50;
    if (this.starter.id === 'ditto') {
      this.superCharge = 100;
      this.superReadyNotified = true;
    } else {
      this.superCharge = 0;
      this.superReadyNotified = false;
    }
    this.clearPlayerStatuses();
    this.shinySparkleAccum = 0;
    this.walkDustAccum = 0;
    this.dashTrailAccum = 0;
    this.walkStrideSign = 1;
    this.bossDustAccum = 0;

    this.magikarpSuperCount = 0;
    this.gyaradosFormTimer = 0;
    this.caterpieCocoonTimer = 0;
    this.snorlaxSleepTimer = 0;
    this.mimikyuDisguiseActive = this.starter.id === 'mimikyu';
    this.mimikyuFuryTimer = 0;
    this.weavileStealthTimer = 0;
    this.weavileFreezeNextHit = false;
    this.volcaronaDanceStacks = 0;
    this.volcaronaDanceTimer = 0;
    this.metagrossHitCounter = 0;
    this.giratinaHitCounter = 0;
    this.annihilapeRage = 0;
    this.baxcaliburVulnTimer = 0;
    this.zigzagStepsLeft = 0;
    this.zigzagStepTimer = 0;
    this.zigzagAngle = 0;
    this.salamenceFlightTimer = 0;
    this.salamenceFlightVx = 0;
    this.salamenceFlightVy = 0;
    this.salamenceMeteorAccum = 0;
    this.dragapultBarrageTimer = 0;
    this.dragapultDreepyLeft = 0;
    this.dragapultFireAccum = 0;
    this.garchompBurrowTimer = 0;
    this.garchompBurrowAngle = 0;
    this.giratinaVanishTimer = 0;
    this.baxcaliburRushTimer = 0;
    this.baxcaliburRushVx = 0;
    this.baxcaliburRushVy = 0;
    this.baxcaliburRushHitIds.clear();
    this.kingambitFallenBonus = 0;
    this.groundPatches = [];

    this.wave = 1;
    this.waveTimer = 0;
    this.waveTransition = null;
    this.levelUpFlashFx = null;
    this.activeStoryTerrainEffect = null;
    this.storyTerrainTickAccum = 0;
    this.storyTerrainVfxAccum = 0;
    this.storyTerrainCalloutCooldown = 0;
    this.storyTerrainEnemyTickAccum = 0;
    this.elapsedSec = 0;
    this.koCount = 0;
    this.coinsRun = 0;
    this.bossesDefeated = 0;
    this.megaBossesDefeated = 0;
    this.bossSpawnedForWave = 0;
    this.spawnAccum = 0;
    this.regenAccum = 0;
    this.encounteredDex = new Set([this.starter.dexId]);

    this.moveLevels = {
      primary: 1,
      will_o_wisp: 0,
      thunderbolt: 0,
      bonemerang: 0,
      icy_wind: 0,
      draco_meteor: 0,
    };
    this.relicLevels = {
      magnet_charm: 0,
      exp_share: 0,
      amulet_coin: 0,
      scope_lens: 0,
    };
    this.bossAttrLevels = {
      damage: 0,
      max_hp: 0,
      speed: 0,
      cooldown: 0,
      regen: 0,
    };
    this.arenaUpgradeLevels = {
      max_hp: 0,
      damage: 0,
      speed: 0,
      health_drops: 0,
    };
    this.arenaWaveTarget = mode === 'arena' ? this.computeArenaWaveTarget(1) : 0;
    this.arenaWaveSpawned = 0;
    this.arenaWaveKilled = 0;
    this.arenaWaveBossSpawned = false;
    this.arenaBerrySpawnTimer = 6.5;
    this.arenaUpgradePending = false;
    this.arenaHazards = [];
    this.pendingBossRewards = [];

    this.primaryTimer = 0;
    this.thunderTimer = 1.2;
    this.boneTimer = 1.5;
    this.icyTimer = 2.0;
    this.meteorTimer = 2.4;
    this.wispAngle = 0;
    this.wispTickCooldown.clear();

    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.pickups = [];
    this.particles = [];
    this.damageNumbers = [];
    this.dashGhosts = [];
    this.meteors = [];
    this.meleeSlashes = [];
    this.sandileFlurry = [];
    this.lastArceusBeamElement = null;
    this.meleeComboStep = 0;
    this.meleeLungeTimer = 0;
    this.meleeLungeDist = 0;
    this.recentDamageBucket = 0;
    this.recentHitAvg = 0;
    this.activeSupers = [];
    this.bossSupers = [];
    this.superActivationFx = null;
    this.storyChapterIndex = 0;
    this.storyPhase = 'find_pokeball';
    this.storyKillsInChapter = 0;
    this.storyPartnerChosen = false;
    this.storyPokeballPos = null;
    this.storyPortalPos = null;
    this.storyNextActionAfterDialogue = 'play';
    this.storyBerryTimer = 9;

    if (mode === 'story') {
      const isPrologueChapter = clampedStoryStartIdx === 0;
      if (!isPrologueChapter) {
        // Grant chapter-appropriate starting level & combat scaling when starting directly on Chapters 2-20
        const bonusLevels = Math.min(12, Math.floor(clampedStoryStartIdx * 0.65));
        this.level = 1 + bonusLevels;
        this.bossAttrLevels.damage = Math.min(6, Math.floor(clampedStoryStartIdx / 3));
        this.bossAttrLevels.max_hp = Math.min(6, Math.floor(clampedStoryStartIdx / 3));
      }
      this.setupStoryChapter(clampedStoryStartIdx, isPrologueChapter);
      if (!isPrologueChapter) {
        // Immediately let the player pick their non-Legendary/Mythical partner from the Pokéball for this chapter
        this.storyNextActionAfterDialogue = 'pokeball_choice';
        if (this.state !== 'STORY_DIALOGUE') {
          this.state = 'STORY_POKEBALL_CHOICE';
          this.callbacks.onStoryPokeballChoice?.();
        }
      }
      this.initMistParticles();
      this.globalEnv.reset(this.getCurrentVisualZoneName());
      this.joyPointerId = null;
      this.joyVecX = 0;
      this.joyVecY = 0;
      this.keys.clear();
      this.emitHud(true);
      return;
    }

    this.obstacles = isOpenClearing ? [] : generateMapObstacles(this.worldHalf);
    this.initMistParticles();
    this.globalEnv.reset(this.getCurrentVisualZoneName());

    this.joyPointerId = null;
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.keys.clear();

    if (mode === 'pvp') {
      this.syncPvpRivalProxies();
    } else {
      const shouldSpawnOpening = !this.coopRoom || this.coopIsHost;
      if (shouldSpawnOpening) {
        const initialCount =
          mode === 'arena'
            ? this.coopRoom
              ? Math.min(this.coopPlayerCount >= 3 ? 8 : 6, this.arenaWaveTarget)
              : 4
            : 6;
        for (let i = 0; i < initialCount; i++) {
          this.spawnRegularEnemy(true);
          if (mode === 'arena') {
            this.arenaWaveSpawned++;
          }
        }
      }
    }

    if (this.isShinyRun && !this.reducedMotion) {
      this.spawnRing(this.px, this.py, '#FDE047', 52);
      this.spawnRing(this.px, this.py, '#FEF08A', 30);
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        const speed = 64 + (i % 2) * 28;
        this.particles.push({
          x: this.px + Math.cos(angle) * 10,
          y: this.py + Math.sin(angle) * 10 - 4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 12,
          size: i % 2 === 0 ? 7 : 5,
          life: 0.65,
          maxLife: 0.65,
          color: i % 2 === 0 ? '#FDE047' : '#FFFBEB',
          shape: 'star',
        });
      }
    }

    this.state = 'PLAYING';
    this.callbacks.onWaveBanner(
      mode === 'pvp' ? this.pvpRound : 1,
      mode === 'pvp'
        ? `Rodada ${this.pvpRound}/${this.pvpMaxRounds} · Arena Aberta (${this.pvpMaxAmmo} ${this.pvpMaxAmmo === 1 ? 'munição' : 'munições'})`
        : this.coopRoom
          ? `Arena Co-op (${this.coopPlayerCount}J) · Chefes 2× HP`
          : mode === 'arena'
            ? 'Arena da Clareira'
            : getZoneForWave(1).name
    );
    this.emitHud(true);
  }

  private getStoryChapter(): StoryChapterDef {
    return STORY_CHAPTERS[Math.min(STORY_CHAPTERS.length - 1, Math.max(0, this.storyChapterIndex))];
  }

  private clearObstaclesNearPoint(
    obstacles: MapObstacle[],
    px: number,
    py: number,
    safeRadius: number
  ): MapObstacle[] {
    return obstacles.filter((obs) => {
      const dx = obs.x - px;
      const dy = obs.y - py;
      return Math.hypot(dx, dy) > safeRadius + obs.cullRadius * 0.55;
    });
  }

  private setupStoryChapter(chapterIdx: number, isPrologue: boolean): void {
    this.storyChapterIndex = chapterIdx;
    const chapter = this.getStoryChapter();
    this.wave = chapter.chapterNumber;
    this.worldHalf = chapter.worldHalf;
    this.storyKillsInChapter = 0;
    this.storyPortalPos = null;
    this.storyPokeballPos = isPrologue && chapter.pokeballPos ? { ...chapter.pokeballPos } : null;
    this.storyPhase = isPrologue && chapter.pokeballPos ? 'find_pokeball' : 'combat';
    this.storyBerryTimer = 8;
    this.callbacks.onStoryChapterReached?.(chapter.chapterNumber);

    // Preload sprite sheets for this chapter's exclusive Story enemies and boss
    const chapterEnemyIds = new Set<string>([
      ...(chapter.patrolEnemyPool ?? []),
      ...chapter.enemyPool,
    ]);
    for (const enemyId of chapterEnemyIds) {
      const enemyArch =
        getStoryEnemyById(enemyId) ?? ENEMY_ARCHETYPES.find((e) => e.id === enemyId);
      if (enemyArch) {
        spriteCollab.getSheet(
          enemyArch.dexId,
          Boolean(enemyArch.isShiny),
          enemyArch.pokeApiSpriteId
        );
      }
    }
    const chapterBossArch =
      getStoryBossById(chapter.bossId) ?? BOSS_ARCHETYPES.find((b) => b.id === chapter.bossId);
    if (chapterBossArch) {
      spriteCollab.getSheet(
        chapterBossArch.dexId,
        Boolean(chapterBossArch.isShiny),
        chapterBossArch.pokeApiSpriteId
      );
    }

    let generated = generateMapObstacles(chapter.worldHalf, chapter.mapSeed);
    generated = this.clearObstaclesNearPoint(
      generated,
      chapter.playerSpawn.x,
      chapter.playerSpawn.y,
      115
    );
    if (chapter.pokeballPos) {
      generated = this.clearObstaclesNearPoint(
        generated,
        chapter.pokeballPos.x,
        chapter.pokeballPos.y,
        118
      );
    }
    generated = this.clearObstaclesNearPoint(
      generated,
      chapter.portalPos.x,
      chapter.portalPos.y,
      115
    );
    this.obstacles = generated;

    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.pickups = [];
    this.meteors = [];
    this.activeSupers = [];
    this.bossSupers = [];
    this.superActivationFx = null;
    this.arenaHazards = [];
    this.groundPatches = [];
    this.activeStoryTerrainEffect = null;
    this.storyTerrainTickAccum = 0;
    this.storyTerrainVfxAccum = 0;
    this.storyTerrainCalloutCooldown = 0;
    this.storyTerrainEnemyTickAccum = 0;
    this.spawnAccum = 0;

    this.px = chapter.playerSpawn.x;
    this.py = chapter.playerSpawn.y;
    this.camX = this.px;
    this.camY = this.py;
    this.hurtInvuln = 1.2;
    this.playerDamageFlashTimer = 0;
    this.playerDamageFlashIntensity = 0;

    if (this.storyPhase === 'find_pokeball') {
      // Spawn a few scouting wild Pokémon along the path to the Lost Pokéball
      for (let i = 0; i < 4; i++) {
        this.spawnStoryEnemy(true);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        this.spawnStoryEnemy(true);
      }
    }

    this.callbacks.onWaveBanner(
      chapter.chapterNumber,
      `Cap. ${chapter.chapterNumber} · ${chapter.mapName}`
    );

    if (this.callbacks.onStoryDialogue && chapter.introDialogue.length > 0) {
      this.storyNextActionAfterDialogue = 'play';
      this.state = 'STORY_DIALOGUE';
      this.callbacks.onStoryDialogue({
        chapterNumber: chapter.chapterNumber,
        totalChapters: STORY_CHAPTERS.length,
        chapterTitle: chapter.title,
        mapName: chapter.mapName,
        accentColor: chapter.accentColor,
        lines: chapter.introDialogue,
      });
    } else {
      this.state = 'PLAYING';
    }
  }

  public resumeAfterStoryDialogue(): void {
    if (this.state !== 'STORY_DIALOGUE') return;
    const nextAction = this.storyNextActionAfterDialogue;
    this.storyNextActionAfterDialogue = 'play';
    this.keys.clear();
    this.isMouseFiring = false;

    if (nextAction === 'pokeball_choice') {
      this.state = 'STORY_POKEBALL_CHOICE';
      this.callbacks.onStoryPokeballChoice?.();
      this.emitHud(true);
      return;
    }
    if (nextAction === 'victory') {
      this.finishRun('victory');
      return;
    }
    this.state = 'PLAYING';
    this.emitHud(true);
  }

  public selectStoryPartner(starterId: StarterId, useShiny = false): void {
    if (this.gameMode !== 'story') return;
    // Block Legendary & Mythical Pokémon in Story Mode even if requested programmatically
    const safeStarterId: StarterId = isStoryPlayableStarter(starterId) ? starterId : 'pikachu';
    const chosen = STARTERS.find((s) => s.id === safeStarterId) ?? STARTERS[0];
    this.starter = chosen;
    this.isShinyRun = Boolean(useShiny) && this.progress.unlockedShinies.includes(chosen.id);
    const visual = resolveStarterVisual(this.progress, chosen.id, this.isShinyRun);
    this.activeVisualDexId = visual.dexId;
    this.activePokeApiSpriteId = visual.pokeApiSpriteId;
    this.activeVisualColor = this.isShinyRun
      ? visual.shinyFallbackColor
      : visual.fallbackColor;
    this.activeSkinCategory = visual.category;
    this.activeDisplayName = visual.displayName;
    this.encounteredDex.add(chosen.dexId);
    spriteCollab.getSheet(
      this.activeVisualDexId,
      this.isShinyRun,
      this.activePokeApiSpriteId
    );

    // Recalculate HP with chosen Pokémon + existing Boss/Guild vitality bonuses & heal to 100%
    const activeUpgrades = getPokemonUpgrades(this.progress, chosen.id);
    this.maxHp =
      chosen.baseHp + activeUpgrades.vitality * 15 + this.bossAttrLevels.max_hp * 24;
    this.hp = this.maxHp;
    this.hurtInvuln = 1.6;

    // Reset starter-specific passive states
    this.dittoTransformId = null;
    this.dittoTransformTimer = 0;
    this.mimikyuDisguiseActive = chosen.id === 'mimikyu';
    this.mimikyuFuryTimer = 0;
    this.magikarpSuperCount = 0;
    this.gyaradosFormTimer = 0;
    this.annihilapeRage = 0;
    if (chosen.id === 'ditto') {
      this.superCharge = 100;
      this.superReadyNotified = true;
    } else {
      this.superCharge = Math.max(this.superCharge, 50);
    }

    // Celebrate partner emergence with Pokéball burst VFX
    this.storyPartnerChosen = true;
    this.storyPokeballPos = null;
    this.storyPhase = 'combat';
    this.storyKillsInChapter = 0;
    this.spawnRing(this.px, this.py, '#FACC15', 74);
    this.spawnRing(this.px, this.py, '#FFFFFF', 46);
    this.spawnBurst(this.px, this.py, this.activeVisualColor, 24);
    this.addDamageNumber(
      this.px,
      this.py - 40,
      `${visual.displayName} entrou na equipe!`,
      '#FEF08A',
      1.25
    );
    soundEngine.playWaveClear();

    // Ensure opening combat wave has 5 enemies without over-spawning on direct chapter starts
    const neededEnemies = Math.max(0, 5 - this.enemies.length);
    for (let i = 0; i < neededEnemies; i++) {
      this.spawnStoryEnemy(true);
    }

    const chapter = this.getStoryChapter();
    if (this.callbacks.onStoryDialogue) {
      this.storyNextActionAfterDialogue = 'play';
      this.state = 'STORY_DIALOGUE';
      this.callbacks.onStoryDialogue({
        chapterNumber: chapter.chapterNumber,
        totalChapters: STORY_CHAPTERS.length,
        chapterTitle: chapter.title,
        mapName: chapter.mapName,
        accentColor: chapter.accentColor,
        lines: [
          {
            speakerName: visual.displayName,
            speakerDexId: visual.dexId,
            speakerPokeApiSpriteId: visual.pokeApiSpriteId,
            speakerColor: this.activeVisualColor,
            speakerIsShiny: this.isShinyRun,
            emotion: 'Happy',
            text:
              chosen.id === 'pikachu'
                ? `Pika-Pi! A energia da Pokébola Perdida revigorou nossas forças! Vamos derrotar os invasores em ${chapter.mapName}!`
                : `${visual.displayName} saiu da Pokébola Perdida pronto para a batalha! Vamos limpar ${chapter.mapName} e avançar pelos ${STORY_CHAPTERS.length} capítulos!`,
          },
        ],
      });
    } else {
      this.state = 'PLAYING';
    }
    this.emitHud(true);
  }

  private getActiveDifficultyConfig(): DifficultyConfig {
    return getDifficultyConfig(this.gameMode === 'pvp' ? 'normal' : this.difficulty);
  }

  public computeScore(): number {
    if (this.coopRoom && !this.coopIsHost && this.coopRemoteScore > 0) {
      return this.coopRemoteScore;
    }
    const regularEliminations = Math.max(0, this.koCount - this.bossesDefeated);
    const raw =
      regularEliminations * SCORE_PER_ELIMINATION +
      this.bossesDefeated * SCORE_PER_BOSS_ELIMINATION +
      this.megaBossesDefeated * SCORE_PER_MEGA_BOSS_BONUS;
    const shinyMult = this.isShinyRun ? 1.05 : 1;
    const diffMult = this.getActiveDifficultyConfig().scoreMult;
    return Math.round(raw * shinyMult * diffMult);
  }

  public endRunEarly(): void {
    if (this.state === 'TITLE_MENU' || this.state === 'GAME_OVER') return;
    this.finishRun('extracted');
  }

  public openSkillTree(reason: 'level_up' | 'boss' | 'manual' = 'manual'): void {
    if (this.gameMode !== 'skill_tree') return;
    if (this.state !== 'PLAYING' && this.state !== 'SKILL_TREE') return;
    this.state = 'SKILL_TREE';
    this.clearScreenShake();
    this.joyPointerId = null;
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.keys.clear();
    if (reason !== 'manual') {
      soundEngine.playLevelUp();
    } else {
      soundEngine.playUi('modal_open');
    }
    this.emitHud(true);
    this.callbacks.onSkillTreeReady?.({
      level: this.level,
      points: this.skillTreePoints,
      ranks: { ...this.skillTreeRanks },
      reason,
    });
  }

  public unlockSkillTreeNode(nodeId: SkillTreeNodeId): boolean {
    if (this.gameMode !== 'skill_tree') return false;
    if (!canUnlockSkillTreeNode(this.skillTreeRanks, this.skillTreePoints, nodeId)) {
      soundEngine.playUi('error_denied');
      return false;
    }
    const prevBonusHp = this.skillTreeBonuses.bonusMaxHp;
    const prevBarrierRatio = this.skillTreeBonuses.barrierRatio;

    this.skillTreePoints = Math.max(0, this.skillTreePoints - 1);
    this.skillTreeRanks = {
      ...this.skillTreeRanks,
      [nodeId]: (this.skillTreeRanks[nodeId] ?? 0) + 1,
    };
    this.skillTreeBonuses = computeSkillTreeBonuses(this.skillTreeRanks);

    const newMaxHp = this.starter.baseHp + this.skillTreeBonuses.bonusMaxHp;
    const hpDelta = Math.max(0, newMaxHp - (this.starter.baseHp + prevBonusHp));
    this.maxHp = newMaxHp;
    if (hpDelta > 0) {
      this.hp = Math.min(this.maxHp, this.hp + hpDelta);
    }
    if (nodeId === 'def_apex') {
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.4));
    }
    if (this.skillTreeBonuses.barrierRatio > prevBarrierRatio) {
      const shieldAmt = Math.max(12, Math.round(this.maxHp * this.skillTreeBonuses.barrierRatio));
      this.playerArmorMaxHp = Math.max(this.playerArmorMaxHp, shieldAmt);
      this.playerArmorHp = Math.max(this.playerArmorHp, shieldAmt);
      this.skillTreeBarrierCooldown = 18;
    }

    soundEngine.playUi('shop_purchase');
    this.emitHud(true);
    this.callbacks.onSkillTreeReady?.({
      level: this.level,
      points: this.skillTreePoints,
      ranks: { ...this.skillTreeRanks },
      reason: 'manual',
    });
    return true;
  }

  public closeSkillTree(): void {
    if (this.state !== 'SKILL_TREE') return;
    soundEngine.playUi('modal_close');
    this.state = 'PLAYING';
    this.emitHud(true);
  }

  public triggerDash(): void {
    if (this.state !== 'PLAYING' || this.coopDowned || this.pvpEliminated || this.isPvpIntermission()) return;
    if (this.dashCooldown > 0 || this.dashActiveTimer > 0) return;

    soundEngine.unlock();
    const speedMult = this.getMoveSpeed();
    const dirLen = Math.hypot(this.facingX, this.facingY) || 1;
    const isMelee = this.isMeleeStarter();
    const isPvpMeleeDash = this.gameMode === 'pvp' && isMelee;
    const isArenaMeleeDash = this.gameMode === 'arena' && isMelee;
    const stDashBoost =
      this.gameMode === 'skill_tree' ? 1 + this.skillTreeBonuses.dashSpeedBonus : 1;
    const dashSpeedFactor =
      (isPvpMeleeDash ? 2.4 : isArenaMeleeDash ? 2.2 : 2.85) * stDashBoost;
    const dashDuration = isPvpMeleeDash ? 0.18 : isArenaMeleeDash ? 0.16 : 0.2;
    this.dashVx = (this.facingX / dirLen) * (speedMult * dashSpeedFactor);
    this.dashVy = (this.facingY / dirLen) * (speedMult * dashSpeedFactor);
    this.dashActiveTimer = dashDuration;
    const stInvulnBonus =
      this.gameMode === 'skill_tree' ? this.skillTreeBonuses.dashInvulnBonus : 0;
    this.hurtInvuln = Math.max(
      this.hurtInvuln,
      (isPvpMeleeDash || isArenaMeleeDash ? 0.32 : 0.34) + stInvulnBonus
    );

    const speedReduction =
      this.gameMode === 'pvp' || this.gameMode === 'skill_tree'
        ? 0
        : this.bossAttrLevels.speed * 0.28 + this.arenaUpgradeLevels.speed * 0.18;
    const stDashCdMult =
      this.gameMode === 'skill_tree'
        ? Math.max(0.38, 1 - this.skillTreeBonuses.dashCooldownReduction)
        : 1;
    const baseDashMax = Math.max(0.95, (3.2 - speedReduction) * stDashCdMult);
    const isZorua = this.getEffectiveStarter().id === 'zorua';
    this.dashMaxCooldown = isZorua ? Math.max(0.65, baseDashMax * 0.55) : baseDashMax;
    this.dashCooldown = this.dashMaxCooldown;

    if (this.gameMode === 'skill_tree' && this.skillTreeBonuses.phantomDashBurst) {
      this.skillTreeSpeedSurgeTimer = Math.max(this.skillTreeSpeedSurgeTimer, 1.5);
      this.spawnRing(this.px, this.py, '#38BDF8', 78);
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const dx = e.x - this.px;
        const dy = e.y - this.py;
        const d = Math.hypot(dx, dy);
        if (d > 0.1 && d <= 92 + e.archetype.radius) {
          const kb = e.archetype.isBoss ? 70 : 210;
          e.knockVx += (dx / d) * kb;
          e.knockVy += (dy / d) * kb;
        }
      }
    }

    this.spawnRing(this.px, this.py, this.isShinyRun ? '#FDE047' : '#F8FAFC', 22);
    this.spawnDashDustBurst(this.px, this.py, this.dashVx, this.dashVy);
    soundEngine.playDash();
    this.emitHud(true);
  }

  public triggerSuperAttack(): void {
    if (this.state !== 'PLAYING' || this.coopDowned || this.pvpEliminated || this.isPvpIntermission()) return;
    if (this.superCharge < 100) return;
    if (this.getSuperActiveRatio() > 0) return;

    soundEngine.unlock();
    this.superCharge = 0;
    this.superReadyNotified = false;
    if (this.gameMode === 'pvp') {
      this.pvpOutOfCombatTimer = 0;
    }
    if (this.coopRoom) {
      this.coopStateDirty = true;
      arenaCoopClient.sendPlayerFx({
        kind: 'super_ring',
        x: this.px,
        y: this.py,
        color: this.starter.typeColor,
        radius: 92,
      });
    }

    if (this.isNormalDitto()) {
      const candidates = STARTERS.filter((s) => s.id !== 'ditto');
      const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? STARTERS[0];
      this.dittoTransformId = picked.id;
      this.dittoTransformTimer = 50;
      this.dittoTransformMaxTimer = 50;
      this.activeVisualDexId = picked.dexId;
      this.activePokeApiSpriteId = picked.pokeApiSpriteId;
      this.activeVisualColor = this.isShinyRun ? picked.shinyFallbackColor : picked.fallbackColor;
      this.activeDisplayName = `Ditto (${picked.name})`;
      void spriteCollab.getSheet(picked.dexId, this.isShinyRun, picked.pokeApiSpriteId);
      if (this.gameMode === 'pvp') {
        this.pvpMaxAmmo = getPvpMaxAmmo(picked.id);
        this.pvpAmmo = this.pvpMaxAmmo;
        this.pvpReloadSec = getPvpReloadSec(picked);
      }
      this.addDamageNumber(
        this.px,
        this.py - 38,
        `TRANSFORMADO: ${picked.name.toUpperCase()} (50s)!`,
        '#E879F9',
        1.28
      );
      this.spawnRing(this.px, this.py, '#E879F9', 68);
      this.spawnBurst(this.px, this.py, '#F0ABFC', 18);
      this.triggerSuperActivationFx(
        `TRANSFORMAR: ${picked.name.toUpperCase()}!`,
        'Ditto',
        '#E879F9',
        '#FDE047',
        picked.dexId,
        picked.pokeApiSpriteId,
        this.activeVisualColor,
        this.isShinyRun
      );
      soundEngine.playSuperCast(picked.pokemonType);
      this.triggerShake(4.8, 0.18);
      this.emitHud(true);
      return;
    }

    const effStarter = this.getEffectiveStarter();
    const lvl = this.moveLevels.primary;
    const dmgMult = this.getDamageMultiplier();
    const baseSuperDmg = Math.round((effStarter.baseDamage + (lvl - 1) * 7) * dmgMult);
    const castAngle = this.getResolvedAimAngle();

    if (effStarter.id !== 'arceus') {
      this.addDamageNumber(
        this.px,
        this.py - 36,
        `${effStarter.superMoveName.toUpperCase()}!`,
        effStarter.typeColor,
        1.26
      );
      this.spawnRing(this.px, this.py, effStarter.typeColor, 46);
      this.triggerSuperActivationFx(
        `${effStarter.superMoveName.toUpperCase()}!`,
        this.activeDisplayName || effStarter.name,
        effStarter.typeColor,
        '#FFFFFF',
        this.activeVisualDexId,
        this.activePokeApiSpriteId,
        this.activeVisualColor,
        this.isShinyRun
      );
      soundEngine.playSuperCast(effStarter.pokemonType);
    }

    const isPvp = this.gameMode === 'pvp';
    const pvpSuperDur = (base: number): number =>
      isPvp ? Number((base * 0.5).toFixed(2)) : base;

    switch (effStarter.id) {
      case 'charmander': {
        const flameDur = pvpSuperDur(3.0);
        this.activeSupers.push({
          kind: 'flamethrower',
          timer: flameDur,
          maxTimer: flameDur,
          tickAccum: 0,
          sfxAccum: 0,
          angle: castAngle,
          range: 245,
          halfSpread: 0.44,
          damagePerTick: Math.max(12, Math.round(baseSuperDmg * 0.4)),
        });
        this.triggerShake(4, 0.2);
        break;
      }

      case 'pikachu': {
        this.activeSupers.push({
          kind: 'triple_thunder',
          strikesLeft: 3,
          nextStrikeTimer: 0,
          radius: 92,
          damage: Math.round(baseSuperDmg * 1.75),
          struckEnemyIds: new Set(),
          visuals: [],
        });
        this.triggerShake(5, 0.2);
        break;
      }

      case 'bulbasaur': {
        const stormDur = pvpSuperDur(4.0);
        this.activeSupers.push({
          kind: 'leaf_storm',
          timer: stormDur,
          maxTimer: stormDur,
          angle: 0,
          radius: 100,
          tickAccum: 0,
          damagePerTick: Math.max(14, Math.round(baseSuperDmg * 0.52)),
          deflectFlash: 0,
        });
        this.triggerShake(3.5, 0.16);
        break;
      }

      case 'squirtle': {
        const surfSpeed = 385;
        const surfLife = pvpSuperDur(1.05);
        this.activeSupers.push({
          kind: 'hm_surf',
          x: this.px + Math.cos(castAngle) * 18,
          y: this.py + Math.sin(castAngle) * 18,
          vx: Math.cos(castAngle) * surfSpeed,
          vy: Math.sin(castAngle) * surfSpeed,
          angle: castAngle,
          halfWidth: 84,
          life: surfLife,
          maxLife: surfLife,
          damage: Math.round(baseSuperDmg * 2.75),
          hitIds: new Set(),
        });
        // Squirtle surfs briefly along the crest invulnerably
        const rideSpeed = this.getMoveSpeed() * 2.2;
        this.dashVx = Math.cos(castAngle) * rideSpeed;
        this.dashVy = Math.sin(castAngle) * rideSpeed;
        this.dashActiveTimer = isPvp ? 0.24 : 0.42;
        this.hurtInvuln = Math.max(this.hurtInvuln, isPvp ? 0.36 : 0.72);
        this.dirRow = spriteCollab.directionFromVector(Math.cos(castAngle), Math.sin(castAngle));
        this.triggerShake(6, 0.24);
        break;
      }

      case 'eevee': {
        const blastRadius = 215;
        const blastDmg = Math.round(baseSuperDmg * 2.45);
        const blastLife = isPvp ? 0.42 : 0.7;
        const starLife = isPvp ? 0.8 : 1.45;
        this.hurtInvuln = Math.max(this.hurtInvuln, isPvp ? 0.35 : 0.55);
        this.activeSupers.push({
          kind: 'star_explosion',
          x: this.px,
          y: this.py,
          radius: 26,
          maxRadius: blastRadius,
          life: blastLife,
          maxLife: blastLife,
        });
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - this.px;
          const dy = e.y - this.py;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist <= blastRadius + e.archetype.radius) {
            const roll = this.rollCrit(blastDmg);
            this.damageEnemy(
              e,
              roll.damage,
              '#FEF08A',
              (dx / dist) * 290,
              (dy / dist) * 290,
              roll.isCrit,
              true
            );
          }
        }
        // 12 radial homing shooting stars
        const starCount = 12;
        const starDmg = Math.max(14, Math.round(baseSuperDmg * 0.85));
        for (let i = 0; i < starCount; i++) {
          const a = castAngle + (i * Math.PI * 2) / starCount;
          this.projectiles.push({
            id: this.nextId++,
            kind: 'normal',
            x: this.px + Math.cos(a) * 16,
            y: this.py + Math.sin(a) * 16,
            vx: Math.cos(a) * 460,
            vy: Math.sin(a) * 460,
            radius: 11,
            damage: starDmg,
            pierce: 2,
            life: starLife,
            maxLife: starLife,
            color: '#FEF08A',
            hitIds: new Set(),
            knockback: 90,
            splashRadius: 28,
            chainCount: 0,
            homing: true,
            spinAngle: a,
            specialCritType: 'normal',
          });
        }
        this.spawnBurst(this.px, this.py, '#FDE047', 22);
        this.triggerShake(8.5, 0.26);
        break;
      }

      case 'riolu': {
        const speed = 260;
        const sphereLife = pvpSuperDur(2.1);
        this.activeSupers.push({
          kind: 'giant_aura_sphere',
          x: this.px + Math.cos(castAngle) * 24,
          y: this.py + Math.sin(castAngle) * 24,
          vx: Math.cos(castAngle) * speed,
          vy: Math.sin(castAngle) * speed,
          radius: 44,
          life: sphereLife,
          maxLife: sphereLife,
          damage: Math.round(baseSuperDmg * 1.65),
          explosionDamage: Math.round(baseSuperDmg * 2.35),
          explosionRadius: 155,
          hitIds: new Set(),
          hitCooldowns: new Map(),
        });
        this.triggerShake(5.5, 0.2);
        break;
      }

      case 'ralts': {
        const waveLife = isPvp ? 0.34 : 0.58;
        this.activeSupers.push({
          kind: 'psychic_wave',
          x: this.px,
          y: this.py,
          radius: 24,
          maxRadius: 295,
          life: waveLife,
          maxLife: waveLife,
          damage: Math.round(baseSuperDmg * 2.25),
          hitIds: new Set(),
        });
        this.triggerShake(6.5, 0.22);
        break;
      }

      case 'gengar': {
        const diveDuration = isPvp ? 1.4 : 3.0;
        this.activeSupers.push({
          kind: 'shadow_dive',
          timer: diveDuration,
          maxTimer: diveDuration,
          auraRadius: 132,
          tickAccum: 0,
          damagePerTick: Math.max(14, Math.round(baseSuperDmg * 0.5)),
          resurfaceDamage: Math.round(baseSuperDmg * 2.1),
        });
        this.spawnBurst(this.px, this.py, '#A855F7', 14);
        this.triggerShake(4.5, 0.18);
        break;
      }

      case 'glaceon': {
        const maxLen = 540;
        const cosA = Math.cos(castAngle);
        const sinA = Math.sin(castAngle);
        const len = this.raycastBoundDistance(this.px, this.py, castAngle, maxLen, 16);
        const ox = this.px + cosA * 18;
        const oy = this.py + sinA * 18;
        const beamLife = isPvp ? 0.42 : 0.75;
        this.activeSupers.push({
          kind: 'ice_beam',
          originX: ox,
          originY: oy,
          endX: ox + cosA * len,
          endY: oy + sinA * len,
          angle: castAngle,
          length: len,
          halfWidth: 34,
          life: beamLife,
          maxLife: beamLife,
          damage: Math.round(baseSuperDmg * 2.55),
          hitIds: new Set(),
        });
        this.triggerShake(6, 0.22);
        break;
      }

      case 'umbreon': {
        const ballSpeed = 375;
        const ballLife = isPvp ? 0.8 : 1.55;
        this.activeSupers.push({
          kind: 'giant_shadow_ball',
          x: this.px + Math.cos(castAngle) * 20,
          y: this.py + Math.sin(castAngle) * 20,
          vx: Math.cos(castAngle) * ballSpeed,
          vy: Math.sin(castAngle) * ballSpeed,
          radius: 36,
          life: ballLife,
          maxLife: ballLife,
          damage: Math.round(baseSuperDmg * 2.3),
          explosionRadius: 152,
          pierceLeft: 4,
          hitIds: new Set(),
        });
        // Evasive backdash opposite the aim direction
        const backAngle = castAngle + Math.PI;
        const backSpeed = this.getMoveSpeed() * 2.95;
        this.dashVx = Math.cos(backAngle) * backSpeed;
        this.dashVy = Math.sin(backAngle) * backSpeed;
        this.dashActiveTimer = isPvp ? 0.18 : 0.24;
        this.hurtInvuln = Math.max(this.hurtInvuln, isPvp ? 0.26 : 0.48);
        this.spawnRing(this.px, this.py, '#A855F7', 30);
        this.triggerShake(6.5, 0.2);
        break;
      }

      case 'scyther': {
        const lungeSpeed = this.getMoveSpeed() * 2.5;
        this.dashVx = Math.cos(castAngle) * lungeSpeed;
        this.dashVy = Math.sin(castAngle) * lungeSpeed;
        this.dashActiveTimer = 0.16;
        this.hurtInvuln = Math.max(this.hurtInvuln, isPvp ? 0.24 : 0.42);
        this.dirRow = spriteCollab.directionFromVector(Math.cos(castAngle), Math.sin(castAngle));

        const cleaveX = this.px + Math.cos(castAngle) * 54;
        const cleaveY = this.py + Math.sin(castAngle) * 54;
        const cleaveSize = 112;
        const scissorLife = isPvp ? 0.26 : 0.46;
        this.meleeLungeTimer = 0.2;
        this.meleeLungeMax = 0.2;
        this.meleeLungeAngle = castAngle;
        this.meleeLungeDist = 16;
        this.activeSupers.push({
          kind: 'x_scissor',
          x: cleaveX,
          y: cleaveY,
          angle: castAngle,
          size: cleaveSize,
          life: scissorLife,
          maxLife: scissorLife,
        });

        const critDmg = Math.round(baseSuperDmg * 3.25);
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dist = Math.hypot(e.x - cleaveX, e.y - cleaveY);
          if (dist <= cleaveSize + e.archetype.radius + 14) {
            this.damageEnemy(
              e,
              critDmg,
              '#FEF08A',
              Math.cos(castAngle) * 240,
              Math.sin(castAngle) * 240,
              true,
              true
            );
          }
        }
        this.spawnBurst(cleaveX, cleaveY, '#A3E635', 14);
        this.triggerShake(7.5, 0.22);
        break;
      }

      case 'ceruledge': {
        const lungeSpeed = this.getMoveSpeed() * 2.35;
        this.dashVx = Math.cos(castAngle) * lungeSpeed;
        this.dashVy = Math.sin(castAngle) * lungeSpeed;
        this.dashActiveTimer = 0.16;
        this.hurtInvuln = Math.max(this.hurtInvuln, isPvp ? 0.26 : 0.46);
        this.dirRow = spriteCollab.directionFromVector(Math.cos(castAngle), Math.sin(castAngle));

        this.meleeLungeTimer = 0.2;
        this.meleeLungeMax = 0.2;
        this.meleeLungeAngle = castAngle;
        this.meleeLungeDist = 18;

        const wispSpeed = 445;
        const wispLife = isPvp ? 0.4 : 0.72;
        const startX = this.px + Math.cos(castAngle) * 26;
        const startY = this.py + Math.sin(castAngle) * 26;
        this.activeSupers.push({
          kind: 'wisp_crescent',
          x: startX,
          y: startY,
          vx: Math.cos(castAngle) * wispSpeed,
          vy: Math.sin(castAngle) * wispSpeed,
          angle: castAngle,
          radius: 138,
          life: wispLife,
          maxLife: wispLife,
          damage: Math.round(baseSuperDmg * 3.15),
          hitIds: new Set(),
          isShiny: this.isShinyRun,
        });

        this.spawnRing(this.px, this.py, this.isShinyRun ? '#F43F5E' : '#8B5CF6', 88);
        this.spawnBurst(startX, startY, this.isShinyRun ? '#FACC15' : '#FB923C', 14);
        this.triggerShake(7.5, 0.22);
        break;
      }

      case 'dratini': {
        let targetX = this.px + Math.cos(castAngle) * 210;
        let targetY = this.py + Math.sin(castAngle) * 210;
        // Snap lightly toward a nearby boss or cluster around the aimed impact zone
        const snapped = this.findNearestEnemy(170, targetX, targetY);
        if (snapped) {
          targetX = snapped.x;
          targetY = snapped.y;
        }
        const lim = this.worldHalf - 95;
        targetX = Math.max(-lim, Math.min(lim, targetX));
        targetY = Math.max(-lim, Math.min(lim, targetY));

        const mainDelay = isPvp ? 0.36 : 0.56;
        const mainCraterLife = pvpSuperDur(1.5);
        const subCraterLife = isPvp ? 0.58 : 1.15;
        const meteors: Array<{
          x: number;
          y: number;
          radius: number;
          delay: number;
          maxDelay: number;
          damage: number;
          isMain: boolean;
          impacted: boolean;
          craterLife: number;
          craterMaxLife: number;
        }> = [
          {
            x: targetX,
            y: targetY,
            radius: 178,
            delay: mainDelay,
            maxDelay: mainDelay,
            damage: Math.round(baseSuperDmg * 3.45),
            isMain: true,
            impacted: false,
            craterLife: 0,
            craterMaxLife: mainCraterLife,
          },
        ];

        for (let i = 0; i < 4; i++) {
          const a = castAngle + i * (Math.PI * 0.5) + 0.35;
          const dist = 108 + (i % 2) * 32;
          const fx = Math.max(-lim, Math.min(lim, targetX + Math.cos(a) * dist));
          const fy = Math.max(-lim, Math.min(lim, targetY + Math.sin(a) * dist));
          const dly = isPvp ? 0.46 + i * 0.07 : 0.76 + i * 0.12;
          meteors.push({
            x: fx,
            y: fy,
            radius: 88,
            delay: dly,
            maxDelay: dly,
            damage: Math.round(baseSuperDmg * 1.55),
            isMain: false,
            impacted: false,
            craterLife: 0,
            craterMaxLife: subCraterLife,
          });
        }

        this.activeSupers.push({
          kind: 'mega_dragon_meteor',
          meteors,
        });
        this.triggerShake(5, 0.2);
        break;
      }

      case 'mareep': {
        const cloudsDur = pvpSuperDur(5.5);
        const dist = 120;
        const lim = this.worldHalf - 55;
        const clouds = [
          {
            x: Math.max(-lim, Math.min(lim, this.px + Math.cos(castAngle) * dist)),
            y: Math.max(-lim, Math.min(lim, this.py + Math.sin(castAngle) * dist)),
            targetEnemyId: null,
            strikeTimer: 0.1,
            hoverSeed: Math.random() * 1.5,
            flashTimer: 0.22,
          },
        ];

        this.activeSupers.push({
          kind: 'storm_clouds',
          timer: cloudsDur,
          maxTimer: cloudsDur,
          strikeRadius: 96,
          damage: Math.round(baseSuperDmg * 1.48),
          clouds,
          bolts: [],
          isShiny: this.isShinyRun,
        });
        this.triggerShake(5.5, 0.22);
        break;
      }

      case 'rookidee': {
        // Crow-style Swoop leap (no poison): fires 14 feather daggers on takeoff,
        // soars invulnerably to landing target, then fires 14 feather daggers on landing!
        const leapDist = 250;
        const rawTargetX = this.px + Math.cos(castAngle) * leapDist;
        const rawTargetY = this.py + Math.sin(castAngle) * leapDist;
        const clampedTarget = this.clampToPlayableBounds(rawTargetX, rawTargetY, 42);
        const resolvedTarget = resolveCircleAgainstObstacles(
          clampedTarget.x,
          clampedTarget.y,
          16,
          this.obstacles
        );
        const finalTarget = this.clampToPlayableBounds(resolvedTarget.x, resolvedTarget.y, 42);
        const daggerDmg = Math.max(16, Math.round(baseSuperDmg * 0.88));
        const swoopDur = isPvp ? 0.38 : 0.68;

        this.dirRow = spriteCollab.directionFromVector(Math.cos(castAngle), Math.sin(castAngle));
        this.fireFeatherDaggerRing(this.px, this.py, 14, daggerDmg);
        this.spawnRing(this.px, this.py, this.isShinyRun ? '#FACC15' : '#38BDF8', 74);
        this.spawnBurst(this.px, this.py, this.isShinyRun ? '#FEF08A' : '#7DD3FC', 12);
        this.dashActiveTimer = 0;

        this.activeSupers.push({
          kind: 'rookidee_swoop',
          startX: this.px,
          startY: this.py,
          targetX: finalTarget.x,
          targetY: finalTarget.y,
          timer: swoopDur,
          maxTimer: swoopDur,
          daggerDamage: daggerDmg,
          landingTriggered: false,
          isShiny: this.isShinyRun,
        });
        this.triggerShake(5.5, 0.18);
        break;
      }

      case 'aegislash': {
        // 3 sequential giant royal slashes: (1) UP, (2) DOWN, (3) direction Aegislash is looking/aiming!
        const slashDmg = Math.round(baseSuperDmg * 1.95);
        const slashLife = isPvp ? 0.22 : 0.36;
        const finisherLife = isPvp ? 0.26 : 0.44;
        const secondDelay = isPvp ? 0.1 : 0.18;
        const thirdDelay = isPvp ? 0.2 : 0.36;
        this.dirRow = spriteCollab.directionFromVector(Math.cos(castAngle), Math.sin(castAngle));
        this.activeSupers.push({
          kind: 'aegislash_triple_slash',
          isShiny: this.isShinyRun,
          slashes: [
            {
              angle: -Math.PI / 2,
              delay: 0,
              fired: false,
              life: slashLife,
              maxLife: slashLife,
              range: 245,
              halfWidth: 52,
              damage: slashDmg,
              isFinisher: false,
              originX: this.px,
              originY: this.py,
            },
            {
              angle: Math.PI / 2,
              delay: secondDelay,
              fired: false,
              life: slashLife,
              maxLife: slashLife,
              range: 245,
              halfWidth: 52,
              damage: slashDmg,
              isFinisher: false,
              originX: this.px,
              originY: this.py,
            },
            {
              angle: castAngle,
              delay: thirdDelay,
              fired: false,
              life: finisherLife,
              maxLife: finisherLife,
              range: 290,
              halfWidth: 64,
              damage: Math.round(slashDmg * 1.38),
              isFinisher: true,
              originX: this.px,
              originY: this.py,
            },
          ],
        });
        this.triggerShake(5.5, 0.22);
        break;
      }

      case 'sandile': {
        // Swirling quicksand area around Sandile: slows enemies caught inside and deals steady chip damage!
        const quicksandRadius = 195;
        const tickDmg = Math.max(5, Math.round(baseSuperDmg * 0.32));
        const quicksandDur = pvpSuperDur(5.5);
        this.activeSupers.push({
          kind: 'sandile_quicksand',
          timer: quicksandDur,
          maxTimer: quicksandDur,
          radius: quicksandRadius,
          tickAccum: 0.45,
          damagePerTick: tickDmg,
          isShiny: this.isShinyRun,
        });
        this.spawnBurst(this.px, this.py, '#F59E0B', 14);
        this.spawnRing(this.px, this.py, '#D97706', quicksandRadius);
        this.addDamageNumber(this.px, this.py - 34, 'AREIA MOVEDIÇA!', '#FCD34D', 1.12);
        this.triggerShake(4.2, 0.22);
        break;
      }

      case 'slakoth': {
        // Cozy nap emitting a wide sleep wave: all non-boss enemies in the area fall asleep, bosses only get slowed!
        const napRadius = 275;
        const napDmg = Math.round(baseSuperDmg * 0.62);
        const napDur = isPvp ? 0.85 : 1.65;
        soundEngine.playSleepNap();

        // Cozy self-heal while napping
        const healAmt = Math.max(10, Math.round(this.maxHp * 0.12));
        const prevHp = this.hp;
        this.hp = Math.min(this.maxHp, this.hp + healAmt);
        if (this.hp > prevHp) {
          this.addDamageNumber(this.px, this.py - 30, `+${this.hp - prevHp} HP`, '#86EFAC', 1.0);
        }

        this.activeSupers.push({
          kind: 'slakoth_nap',
          x: this.px,
          y: this.py,
          radius: napRadius,
          timer: napDur,
          maxTimer: napDur,
          isShiny: this.isShinyRun,
        });

        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dist = Math.hypot(e.x - this.px, e.y - this.py);
          if (dist <= napRadius + e.archetype.radius) {
            const roll = this.rollCrit(napDmg);
            this.damageEnemy(
              e,
              roll.damage,
              roll.isCrit ? '#FEF08A' : '#C7D2FE',
              0,
              0,
              roll.isCrit,
              true,
              true,
              'normal'
            );
            if (e.hp > 0) {
              if (e.archetype.isBoss) {
                // Bosses cannot sleep — they only become slowed!
                e.slowTimer = Math.max(e.slowTimer, 4.8);
                this.spawnBurst(e.x, e.y, '#93C5FD', 8);
                this.addDamageNumber(
                  e.x,
                  e.y - e.archetype.radius - 16,
                  'LENTO!',
                  '#93C5FD',
                  1.1
                );
              } else {
                e.sleepTimer = Math.max(e.sleepTimer, 4.4);
                e.telegraphTimer = 0;
                this.spawnStatusBurst(e.x, e.y, 'slp', 6);
                this.addDamageNumber(
                  e.x,
                  e.y - e.archetype.radius - 16,
                  'DORMINDO!',
                  '#C7D2FE',
                  0.94
                );
              }
            }
          }
        }
        this.addDamageNumber(this.px, this.py - 46, 'Zzz... COCHILO!', '#E0E7FF', 1.08);
        this.triggerShake(3.2, 0.16);
        break;
      }

      case 'arceus': {
        // Random elemental Judgment Beam: avoids repeating the exact same type twice in a row
        const allElements: ArceusBeamElement[] = [
          'grass',
          'fire',
          'ice',
          'electric',
          'fairy',
          'normal',
          'poison',
          'dragon',
        ];
        const pool = this.lastArceusBeamElement
          ? allElements.filter((el) => el !== this.lastArceusBeamElement)
          : allElements;
        const element = pool[Math.floor(Math.random() * pool.length)] ?? 'grass';
        this.lastArceusBeamElement = element;

        const elemMeta: Record<
          ArceusBeamElement,
          { label: string; color: string; dmgMult: number }
        > = {
          grass: { label: 'RAIO DE PLANTA! +CURA', color: '#4ADE80', dmgMult: 2.25 },
          fire: { label: 'RAIO DE FOGO! QUEIMA', color: '#FB923C', dmgMult: 2.4 },
          ice: { label: 'RAIO DE GELO! CONGELA', color: '#7DD3FC', dmgMult: 2.35 },
          electric: { label: 'RAIO ELÉTRICO! PARALISA', color: '#FACC15', dmgMult: 2.4 },
          fairy: { label: 'RAIO DE FADA! APAIXONA', color: '#F472B6', dmgMult: 2.3 },
          normal: { label: 'RAIO SONOLENTO! Zzz', color: '#E0E7FF', dmgMult: 2.25 },
          poison: { label: 'RAIO VENENOSO! TOXINA', color: '#C084FC', dmgMult: 2.4 },
          dragon: { label: 'RAIO DRAGÃO! CRÍTICO!', color: '#818CF8', dmgMult: 3.15 },
        };
        const meta = elemMeta[element];

        soundEngine.playArceusBeam(element);
        this.spawnRing(this.px, this.py, meta.color, 58);
        this.spawnBurst(this.px, this.py, meta.color, 14);
        this.addDamageNumber(this.px, this.py - 42, meta.label, meta.color, 1.24);
        this.triggerSuperActivationFx(
          meta.label,
          this.activeDisplayName || 'Arceus',
          meta.color,
          '#FEF08A',
          this.activeVisualDexId,
          this.activePokeApiSpriteId,
          this.activeVisualColor,
          this.isShinyRun
        );

        // Grass beam immediately channels restorative vitality into Arceus
        if (element === 'grass') {
          const baseHeal = Math.max(18, Math.round(this.maxHp * 0.22));
          const prevHp = this.hp;
          this.hp = Math.min(this.maxHp, this.hp + baseHeal);
          if (this.hp > prevHp) {
            this.addDamageNumber(
              this.px,
              this.py - 22,
              `+${this.hp - prevHp} HP`,
              '#86EFAC',
              1.14
            );
          }
          this.spawnBurst(this.px, this.py, '#86EFAC', 10);
        }

        const beamLen = 680;
        const beamLife = isPvp ? 0.5 : 0.94;
        const originX = this.px + Math.cos(castAngle) * 16;
        const originY = this.py + Math.sin(castAngle) * 16;
        const endX = originX + Math.cos(castAngle) * beamLen;
        const endY = originY + Math.sin(castAngle) * beamLen;

        this.activeSupers.push({
          kind: 'arceus_elemental_beam',
          element,
          originX,
          originY,
          endX,
          endY,
          angle: castAngle,
          length: beamLen,
          halfWidth: 44,
          life: beamLife,
          maxLife: beamLife,
          damage: Math.round(baseSuperDmg * meta.dmgMult),
          hitIds: new Set(),
          isShiny: this.isShinyRun,
        });

        this.dirRow = spriteCollab.directionFromVector(Math.cos(castAngle), Math.sin(castAngle));
        this.triggerShake(element === 'dragon' ? 9.5 : 7.2, 0.28);
        break;
      }

      case 'froakie': {
        // Giant homing Water Shuriken that actively curves and chases enemies across the arena!
        const shurikenSpeed = 470;
        const shurikenLife = pvpSuperDur(2.2);
        const startX = this.px + Math.cos(castAngle) * 20;
        const startY = this.py + Math.sin(castAngle) * 20;
        this.activeSupers.push({
          kind: 'mega_water_shuriken',
          x: startX,
          y: startY,
          vx: Math.cos(castAngle) * shurikenSpeed,
          vy: Math.sin(castAngle) * shurikenSpeed,
          speed: shurikenSpeed,
          radius: 36,
          spinAngle: 0,
          life: shurikenLife,
          maxLife: shurikenLife,
          damage: Math.round(baseSuperDmg * 1.48),
          splashRadius: 56,
          hitCooldowns: new Map<number, number>(),
          trail: [{ x: startX, y: startY }],
          targetEnemyId: null,
          isShiny: this.isShinyRun,
        });
        soundEngine.playAttack('shuriken');
        this.spawnBurst(startX, startY, this.isShinyRun ? '#FB7185' : '#38BDF8', 14);
        this.dirRow = spriteCollab.directionFromVector(Math.cos(castAngle), Math.sin(castAngle));
        this.triggerShake(6.2, 0.22);
        break;
      }

      case 'aron': {
        // Armadura Encouraçada: grants a thick metallic armor bar that must be depleted before HP drops
        const armorAmount =
          this.gameMode === 'pvp'
            ? Math.max(110, Math.round(this.maxHp * 0.45))
            : Math.max(120, Math.round(this.maxHp * 0.85));
        this.playerArmorMaxHp = Math.max(this.playerArmorMaxHp, armorAmount);
        this.playerArmorHp = Math.min(this.playerArmorMaxHp, this.playerArmorHp + armorAmount);

        const existingArmor = this.activeSupers.find((s) => s.kind === 'iron_armor');
        if (existingArmor && existingArmor.kind === 'iron_armor') {
          existingArmor.armorRatio = this.playerArmorHp / Math.max(1, this.playerArmorMaxHp);
          existingArmor.pulseTime = 0;
        } else {
          this.activeSupers.push({
            kind: 'iron_armor',
            armorRatio: this.playerArmorHp / Math.max(1, this.playerArmorMaxHp),
            pulseTime: 0,
            isShiny: this.isShinyRun,
          });
        }
        soundEngine.playAttack('steel');
        this.spawnRing(this.px, this.py, this.isShinyRun ? '#FCA5A5' : '#CBD5E1', 64);
        this.spawnBurst(this.px, this.py, this.isShinyRun ? '#F87171' : '#E2E8F0', 18);
        this.addDamageNumber(
          this.px,
          this.py - 36,
          `+${armorAmount} ARMADURA!`,
          this.isShinyRun ? '#FCA5A5' : '#E2E8F0',
          1.22
        );
        this.triggerShake(4.8, 0.2);
        break;
      }

      case 'cubone': {
        // Osso Gigante: colossal spinning boomerang bone that crushes enemies on the way out and back
        const boneSpeed = 460;
        const boneLife = pvpSuperDur(2.2);
        const startX = this.px + Math.cos(castAngle) * 20;
        const startY = this.py + Math.sin(castAngle) * 20;
        this.activeSupers.push({
          kind: 'giant_bone',
          x: startX,
          y: startY,
          vx: Math.cos(castAngle) * boneSpeed,
          vy: Math.sin(castAngle) * boneSpeed,
          speed: boneSpeed,
          radius: 44,
          spinAngle: 0,
          returning: false,
          life: boneLife,
          maxLife: boneLife,
          damage: Math.round(baseSuperDmg * 1.65),
          hitIds: new Set<number>(),
          trail: [{ x: startX, y: startY }],
          isShiny: this.isShinyRun,
        });
        soundEngine.playAttack('normal');
        this.spawnRing(startX, startY, this.isShinyRun ? '#A3E635' : '#F59E0B', 56);
        this.spawnBurst(startX, startY, '#FEF3C7', 16);
        this.dirRow = spriteCollab.directionFromVector(Math.cos(castAngle), Math.sin(castAngle));
        this.triggerShake(7.4, 0.24);
        break;
      }

      case 'magnemite': {
        // Raio de Repulsão: 3s continuous aimed electric repulsion cone (same style as Charmander's Flamethrower)
        const beamDur = pvpSuperDur(3.0);
        this.activeSupers.push({
          kind: 'repulsion_beam',
          timer: beamDur,
          maxTimer: beamDur,
          tickAccum: 0,
          sfxAccum: 0,
          angle: castAngle,
          range: 255,
          halfSpread: 0.44,
          damagePerTick: Math.max(11, Math.round(baseSuperDmg * 0.36)),
          pushForce: isPvp ? 540 : 420,
          isShiny: this.isShinyRun,
        });
        this.triggerShake(4.6, 0.22);
        break;
      }

      case 'zorua': {
        // Mega Investida Sombria: blazing invulnerable mega dash damaging every enemy Zorua passes through
        const dashDur = isPvp ? 0.34 : 0.44;
        const dashSpeed = isPvp ? 1080 : 1020;
        this.activeSupers.push({
          kind: 'zorua_mega_dash',
          timer: dashDur,
          maxTimer: dashDur,
          vx: Math.cos(castAngle) * dashSpeed,
          vy: Math.sin(castAngle) * dashSpeed,
          angle: castAngle,
          hitRadius: 42,
          damage: Math.round(baseSuperDmg * 2.25),
          hitIds: new Set<number>(),
          trail: [{ x: this.px, y: this.py }],
          isShiny: this.isShinyRun,
        });
        this.facingX = Math.cos(castAngle);
        this.facingY = Math.sin(castAngle);
        this.dirRow = spriteCollab.directionFromVector(this.facingX, this.facingY);
        this.hurtInvuln = Math.max(this.hurtInvuln, dashDur + 0.16);
        this.spawnRing(this.px, this.py, this.isShinyRun ? '#38BDF8' : '#E11D48', 54);
        this.spawnBurst(this.px, this.py, this.isShinyRun ? '#7DD3FC' : '#FB7185', 16);
        soundEngine.playDash();
        this.triggerShake(6.5, 0.2);
        break;
      }

      case 'shinx': {
        // Ondas Sonoras: multiple expanding electric sonic waves stunning enemies for 1.5s
        this.activeSupers.push({
          kind: 'sonic_waves',
          wavesLeft: isPvp ? 3 : 4,
          nextWaveTimer: 0,
          maxRadius: 240,
          damage: Math.round(baseSuperDmg * 0.92),
          stunSec: 1.5,
          variant: 'shinx',
          rings: [],
          isShiny: this.isShinyRun,
        });
        this.triggerShake(5.4, 0.22);
        break;
      }

      case 'growlithe': {
        // Roda de Fogo: blazing radial flame burst + fireballs that ignite nearby enemies
        const burstRadius = 210;
        this.activeSupers.push({
          kind: 'star_explosion',
          x: this.px,
          y: this.py,
          radius: 18,
          maxRadius: burstRadius,
          life: 0.48,
          maxLife: 0.48,
        });
        const burstDmg = Math.round(baseSuperDmg * 1.95);
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - this.px;
          const dy = e.y - this.py;
          const d = Math.hypot(dx, dy) || 1;
          if (d <= burstRadius + e.archetype.radius) {
            const roll = this.rollCrit(burstDmg);
            this.damageEnemy(
              e,
              roll.damage,
              roll.isCrit ? '#FEF08A' : '#FB923C',
              (dx / d) * 260,
              (dy / d) * 260,
              roll.isCrit,
              true,
              true,
              'fire'
            );
            if (e.hp > 0) {
              this.applyStatusToEnemy(e, 'brn', 4.5, Math.max(9, Math.round(burstDmg * 0.24)));
            }
          }
        }
        const ringCount = 10;
        for (let k = 0; k < ringCount; k++) {
          const a = castAngle + (k / ringCount) * Math.PI * 2;
          this.projectiles.push({
            id: this.nextId++,
            kind: 'fire',
            x: this.px + Math.cos(a) * 16,
            y: this.py + Math.sin(a) * 16,
            vx: Math.cos(a) * 430,
            vy: Math.sin(a) * 430,
            radius: 10,
            damage: Math.round(baseSuperDmg * 0.85),
            pierce: 2,
            life: isPvp ? 0.45 : 0.72,
            maxLife: isPvp ? 0.45 : 0.72,
            color: '#FB923C',
            hitIds: new Set(),
            knockback: 110,
            splashRadius: 28,
            chainCount: 0,
            spinAngle: a,
            specialCritType: 'fire',
            attackType: 'fire',
          });
        }
        this.spawnBurst(this.px, this.py, '#FB923C', 22);
        this.triggerShake(6.4, 0.22);
        break;
      }

      case 'geodude': {
        // Tremor Sísmico: crushing ground shockwave ring smashing and knocking back surrounding enemies
        const quakeRadius = 250;
        this.activeSupers.push({
          kind: 'psychic_wave',
          x: this.px,
          y: this.py,
          radius: 22,
          maxRadius: quakeRadius,
          life: 0.44,
          maxLife: 0.44,
          damage: Math.round(baseSuperDmg * 2.1),
          hitIds: new Set<number>(),
        });
        this.spawnRing(this.px, this.py, '#D97706', 84);
        this.spawnBurst(this.px, this.py, '#A8A29E', 22);
        this.triggerShake(8.2, 0.28);
        break;
      }

      case 'zubat': {
        // Supersônico: expanding sonic confusion rings
        this.activeSupers.push({
          kind: 'sonic_waves',
          wavesLeft: isPvp ? 2 : 3,
          nextWaveTimer: 0,
          maxRadius: 225,
          damage: Math.round(baseSuperDmg * 0.96),
          stunSec: 0.75,
          variant: 'zubat',
          rings: [],
          isShiny: this.isShinyRun,
        });
        this.triggerShake(4.8, 0.2);
        break;
      }

      // ===== GACHA 2: COMUNS (10) =====
      case 'pidgey': {
        // Furacão Protetor: 3s tornado pushing enemies away & deflecting enemy projectiles
        const dur = pvpSuperDur(3.0);
        this.activeSupers.push({
          kind: 'protective_tornado',
          x: this.px + Math.cos(castAngle) * 72,
          y: this.py + Math.sin(castAngle) * 72,
          radius: 135,
          timer: dur,
          maxTimer: dur,
          tickAccum: 0,
          damagePerTick: Math.max(8, Math.round(baseSuperDmg * 0.28)),
          pushForce: 340,
          deflectFlash: 0,
        });
        soundEngine.playAttack('flying');
        this.triggerShake(5.0, 0.2);
        break;
      }

      case 'rattata': {
        // Super Presa: lunges at target and removes exactly 30% of target's current HP!
        const target = this.findNearestEnemy(320);
        const angle = target ? Math.atan2(target.y - this.py, target.x - this.px) : castAngle;
        const dashTarget = target
          ? this.clampToPlayableBounds(
              target.x - Math.cos(angle) * (target.archetype.radius + 14),
              target.y - Math.sin(angle) * (target.archetype.radius + 14),
              18
            )
          : this.clampToPlayableBounds(
              this.px + Math.cos(angle) * 140,
              this.py + Math.sin(angle) * 140,
              18
            );
        this.px = dashTarget.x;
        this.py = dashTarget.y;
        this.hurtInvuln = Math.max(this.hurtInvuln, 0.35);
        if (target && target.hp > 0) {
          const fangDmg = Math.max(
            Math.round(baseSuperDmg * 1.1),
            Math.round(target.hp * 0.3)
          );
          this.damageEnemy(target, fangDmg, '#E879F9', Math.cos(angle) * 180, Math.sin(angle) * 180, true, true, true, 'normal');
          this.addDamageNumber(target.x, target.y - target.archetype.radius - 16, 'SUPER PRESA -30%!', '#F5D0FE', 1.24);
        }
        this.spawnRing(this.px, this.py, '#C084FC', 64);
        soundEngine.playDash();
        this.triggerShake(7.2, 0.22);
        break;
      }

      case 'caterpie': {
        // Casulo de Emergência: immobilized 2s while gaining high shield & regenerating HP
        const cocoonDur = pvpSuperDur(2.0);
        this.caterpieCocoonTimer = cocoonDur;
        const shieldAmt = Math.max(45, Math.round(this.maxHp * 0.65));
        this.playerArmorMaxHp = Math.max(this.playerArmorMaxHp, shieldAmt);
        this.playerArmorHp = Math.min(this.playerArmorMaxHp, this.playerArmorHp + shieldAmt);
        this.activeSupers.push({
          kind: 'area_burst',
          x: this.px,
          y: this.py,
          radius: 42,
          life: cocoonDur,
          maxLife: cocoonDur,
          color: 'rgba(236, 252, 203, 0.45)',
          secondaryColor: '#BEF264',
          theme: 'cocoon',
        });
        this.addDamageNumber(this.px, this.py - 34, `CASULO +${shieldAmt} ESCUDO`, '#BEF264', 1.15);
        soundEngine.playHealBerry();
        break;
      }

      case 'magikarp': {
        // Fúria Evolutiva: after 3 Supers in match, transforms temporarily into Gyarados firing a devastating Hyper Beam!
        this.magikarpSuperCount += 1;
        if (this.magikarpSuperCount >= 3) {
          this.magikarpSuperCount = 0;
          this.gyaradosFormTimer = 10.0;
          const beamLen = 580;
          const endX = this.px + Math.cos(castAngle) * beamLen;
          const endY = this.py + Math.sin(castAngle) * beamLen;
          this.activeSupers.push({
            kind: 'arceus_elemental_beam',
            element: 'dragon',
            originX: this.px,
            originY: this.py,
            endX,
            endY,
            angle: castAngle,
            length: beamLen,
            halfWidth: 42,
            life: 0.72,
            maxLife: 0.72,
            damage: Math.round(baseSuperDmg * 4.4),
            hitIds: new Set<number>(),
            isShiny: this.isShinyRun,
          });
          this.addDamageNumber(this.px, this.py - 38, 'GYARADOS! HIPER RAIO!', '#38BDF8', 1.38);
          this.spawnRing(this.px, this.py, '#38BDF8', 110);
          this.triggerSuperActivationFx(
            'GYARADOS! HIPER RAIO!',
            'Gyarados',
            '#38BDF8',
            '#FDE047',
            '0130',
            130,
            this.isShinyRun ? '#EF4444' : '#38BDF8',
            this.isShinyRun
          );
          soundEngine.playSuperReady();
          this.triggerShake(10.5, 0.35);
        } else {
          this.addDamageNumber(
            this.px,
            this.py - 32,
            `FÚRIA EVOLUTIVA ${this.magikarpSuperCount}/3!`,
            '#FACC15',
            1.15
          );
          this.spawnRing(this.px, this.py, '#60A5FA', 72);
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            if (Math.hypot(e.x - this.px, e.y - this.py) <= 85 + e.archetype.radius) {
              this.damageEnemy(e, Math.round(baseSuperDmg * 0.75), '#60A5FA', 0, 0, false, true, true, 'water');
            }
          }
          soundEngine.playAttack('water');
        }
        break;
      }

      case 'bidoof': {
        // Dique Improvisado: wooden barrier blocking enemies & enemy projectiles for 5s
        const damDur = pvpSuperDur(5.0);
        this.activeSupers.push({
          kind: 'wooden_dam',
          x: this.px + Math.cos(castAngle) * 72,
          y: this.py + Math.sin(castAngle) * 72,
          angle: castAngle + Math.PI * 0.5,
          halfLength: 82,
          thickness: 22,
          timer: damDur,
          maxTimer: damDur,
        });
        this.addDamageNumber(this.px, this.py - 30, 'DIQUE IMPROVISADO!', '#FDE68A', 1.1);
        soundEngine.playAttack('normal');
        break;
      }

      case 'zigzagoon': {
        // Corrida em Zigue-Zague: 3 rapid zigzag dashes dropping coins or heal orbs per enemy hit
        this.zigzagStepsLeft = 3;
        this.zigzagStepTimer = 0;
        this.zigzagAngle = castAngle;
        this.addDamageNumber(this.px, this.py - 32, 'CORRIDA ZIGUE-ZAGUE!', '#FDE68A', 1.12);
        break;
      }

      case 'wooper': {
        // Pântano Escorregadio: large mud swamp slowing enemies & reducing their attack rate
        const swampDur = pvpSuperDur(5.0);
        this.activeSupers.push({
          kind: 'mud_swamp',
          x: this.px + Math.cos(castAngle) * 84,
          y: this.py + Math.sin(castAngle) * 84,
          radius: 175,
          timer: swampDur,
          maxTimer: swampDur,
          tickAccum: 0,
          damagePerTick: Math.max(7, Math.round(baseSuperDmg * 0.25)),
        });
        soundEngine.playAttack('water');
        this.triggerShake(4.8, 0.2);
        break;
      }

      case 'oddish': {
        // Pó do Sono: cloud around Oddish putting nearby enemies to sleep (stunned) for 2.5s
        const sleepR = 205;
        this.activeSupers.push({
          kind: 'area_burst',
          x: this.px,
          y: this.py,
          radius: sleepR,
          life: 0.72,
          maxLife: 0.72,
          color: 'rgba(163, 230, 53, 0.34)',
          secondaryColor: '#BEF264',
          theme: 'sleep_powder',
        });
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - this.px, e.y - this.py) <= sleepR + e.archetype.radius) {
            this.damageEnemy(e, Math.round(baseSuperDmg * 0.85), '#BEF264', 0, 0, false, true, true, 'grass');
            if (e.hp > 0) this.applyStatusToEnemy(e, 'slp', 2.5);
          }
        }
        this.addDamageNumber(this.px, this.py - 34, 'PÓ DO SONO!', '#BEF264', 1.15);
        soundEngine.playAttack('grass');
        break;
      }

      case 'psyduck': {
        // Enxaqueca Explosiva: 360° psychic blast inverting enemy movement/direction for 3s
        const migR = 235;
        this.activeSupers.push({
          kind: 'area_burst',
          x: this.px,
          y: this.py,
          radius: migR,
          life: 0.62,
          maxLife: 0.62,
          color: 'rgba(250, 204, 21, 0.34)',
          secondaryColor: '#FDE047',
          theme: 'migraine',
        });
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - this.px;
          const dy = e.y - this.py;
          const d = Math.hypot(dx, dy) || 1;
          if (d <= migR + e.archetype.radius) {
            const roll = this.rollCrit(Math.round(baseSuperDmg * 1.9));
            this.damageEnemy(e, roll.damage, '#FDE047', (dx / d) * 210, (dy / d) * 210, roll.isCrit, true, true, 'psychic');
            if (e.hp > 0) this.applyStatusToEnemy(e, 'cnf', 3.0);
          }
        }
        soundEngine.playAttack('psychic');
        this.triggerShake(7.6, 0.25);
        break;
      }

      case 'poliwag': {
        // Hipnose Espiral: hypnotic beam making first enemy hit walk slowly toward Poliwag unable to attack
        this.projectiles.push({
          id: this.nextId++,
          kind: 'psychic',
          x: this.px + Math.cos(castAngle) * 14,
          y: this.py + Math.sin(castAngle) * 14,
          vx: Math.cos(castAngle) * 520,
          vy: Math.sin(castAngle) * 520,
          radius: 16,
          damage: Math.round(baseSuperDmg * 1.55),
          pierce: 1,
          life: 1.1,
          maxLife: 1.1,
          color: '#A855F7',
          hitIds: new Set(),
          knockback: 0,
          splashRadius: 0,
          chainCount: 0,
          hypnotizeOnHit: true,
          spinAngle: castAngle,
          specialCritType: 'psychic',
          attackType: 'psychic',
        });
        this.addDamageNumber(this.px, this.py - 32, 'HIPNOSE ESPIRAL!', '#C084FC', 1.1);
        soundEngine.playAttack('psychic');
        break;
      }

      // ===== GACHA 2: RAROS (10) =====
      case 'snorlax': {
        // Descanso Esmagador: belly-slam massive AoE, then sleeps 2s recovering 40% max HP
        const slamR = 215;
        const nextPos = this.clampToPlayableBounds(
          this.px + Math.cos(castAngle) * 95,
          this.py + Math.sin(castAngle) * 95,
          20
        );
        this.px = nextPos.x;
        this.py = nextPos.y;
        this.activeSupers.push({
          kind: 'area_burst',
          x: this.px,
          y: this.py,
          radius: slamR,
          life: 0.6,
          maxLife: 0.6,
          color: 'rgba(100, 116, 139, 0.42)',
          secondaryColor: '#E2E8F0',
          theme: 'belly_slam',
        });
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - this.px;
          const dy = e.y - this.py;
          const d = Math.hypot(dx, dy) || 1;
          if (d <= slamR + e.archetype.radius) {
            const roll = this.rollCrit(Math.round(baseSuperDmg * 2.85));
            this.damageEnemy(e, roll.damage, '#E2E8F0', (dx / d) * 320, (dy / d) * 320, roll.isCrit, true, true, 'normal');
          }
        }
        this.snorlaxSleepTimer = pvpSuperDur(2.0);
        this.addDamageNumber(this.px, this.py - 36, 'DESCANSO ESMAGADOR!', '#CBD5E1', 1.24);
        soundEngine.playAttack('normal');
        this.triggerShake(9.5, 0.3);
        break;
      }

      case 'lapras': {
        // Canto da Sereia: musical aura giving shield & freezing enemies that stay 3s inside
        const dur = pvpSuperDur(5.5);
        const shieldAmt = Math.max(36, Math.round(this.maxHp * 0.42));
        this.playerArmorMaxHp = Math.max(this.playerArmorMaxHp, shieldAmt);
        this.playerArmorHp = Math.min(this.playerArmorMaxHp, this.playerArmorHp + shieldAmt);
        this.activeSupers.push({
          kind: 'siren_aura',
          radius: 175,
          timer: dur,
          maxTimer: dur,
          tickAccum: 0,
          damagePerTick: Math.max(8, Math.round(baseSuperDmg * 0.22)),
        });
        this.addDamageNumber(this.px, this.py - 34, `CANTO DA SEREIA +${shieldAmt} ESCUDO`, '#7DD3FC', 1.15);
        soundEngine.playAttack('ice');
        break;
      }

      case 'mimikyu': {
        // Disfarce Quebrado: refreshes Disguise, triggers Fury (+50% speed), teleports behind nearest enemy!
        this.mimikyuDisguiseActive = true;
        this.mimikyuFuryTimer = 5.5;
        this.hurtInvuln = Math.max(this.hurtInvuln, 0.75);
        const target = this.findNearestEnemy(380);
        if (target) {
          const ang = Math.atan2(target.y - this.py, target.x - this.px);
          const behind = this.clampToPlayableBounds(
            target.x + Math.cos(ang) * (target.archetype.radius + 28),
            target.y + Math.sin(ang) * (target.archetype.radius + 28),
            20
          );
          this.px = behind.x;
          this.py = behind.y;
          const roll = this.rollCrit(Math.round(baseSuperDmg * 2.2));
          this.damageEnemy(target, roll.damage, '#E879F9', Math.cos(ang) * 140, Math.sin(ang) * 140, true, true, true, 'ghost');
        }
        this.spawnRing(this.px, this.py, '#C084FC', 68);
        this.addDamageNumber(this.px, this.py - 34, 'DISFARCE + FÚRIA!', '#E879F9', 1.2);
        soundEngine.playDash();
        break;
      }

      case 'absol': {
        // Premonição: marks target; after 3s a sky energy blade falls dealing guaranteed crit ignoring defense
        const target = this.findNearestEnemy(420);
        const tx = target ? target.x : this.px + Math.cos(castAngle) * 140;
        const ty = target ? target.y : this.py + Math.sin(castAngle) * 140;
        this.activeSupers.push({
          kind: 'doom_mark',
          targetEnemyId: target ? target.id : null,
          x: tx,
          y: ty,
          timer: 3.0,
          maxTimer: 3.0,
          damage: Math.round(baseSuperDmg * 3.85),
          struck: false,
          slashLife: 0.45,
          slashMaxLife: 0.45,
        });
        this.addDamageNumber(tx, ty - 28, 'PREMONIÇÃO (3s)!', '#F43F5E', 1.15);
        soundEngine.playAttack('dark');
        break;
      }

      case 'flygon': {
        // Tempestade de Areia: sand cyclone reducing enemy accuracy/speed and dealing continuous damage
        const dur = pvpSuperDur(4.8);
        this.activeSupers.push({
          kind: 'sand_cyclone',
          x: this.px + Math.cos(castAngle) * 95,
          y: this.py + Math.sin(castAngle) * 95,
          vx: Math.cos(castAngle) * 65,
          vy: Math.sin(castAngle) * 65,
          radius: 155,
          timer: dur,
          maxTimer: dur,
          tickAccum: 0,
          damagePerTick: Math.max(10, Math.round(baseSuperDmg * 0.34)),
        });
        soundEngine.playAttack('ground');
        this.triggerShake(5.5, 0.22);
        break;
      }

      case 'milotic': {
        // Aura Purificadora: heals self, cleanses Burn, pushes enemies away with water wave
        const waveR = 230;
        const healAmt = Math.round(this.maxHp * 0.35);
        this.hp = Math.min(this.maxHp, this.hp + healAmt);
        const hadNegativeStatus = this.hasNegativePlayerStatus();
        this.clearPlayerStatuses();
        if (hadNegativeStatus) {
          this.addDamageNumber(this.px, this.py - 40, 'STATUS CURADO!', '#67E8F9', 1.05);
        }
        this.activeSupers.push({
          kind: 'area_burst',
          x: this.px,
          y: this.py,
          radius: waveR,
          life: 0.6,
          maxLife: 0.6,
          color: 'rgba(56, 189, 248, 0.36)',
          secondaryColor: '#BAE6FD',
          theme: 'purify',
        });
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - this.px;
          const dy = e.y - this.py;
          const d = Math.hypot(dx, dy) || 1;
          if (d <= waveR + e.archetype.radius) {
            this.damageEnemy(e, Math.round(baseSuperDmg * 1.45), '#7DD3FC', (dx / d) * 340, (dy / d) * 340, false, true, true, 'water');
          }
        }
        this.addDamageNumber(this.px, this.py - 34, `PURIFICAÇÃO +${healAmt} HP`, '#4ADE80', 1.2);
        soundEngine.playHealBerry();
        break;
      }

      case 'tinkaton': {
        // Martelo Gigaton: charges 1s then smashes ground for massive damage (2x vs armored/boss targets!)
        this.activeSupers.push({
          kind: 'gigaton_smash',
          x: this.px + Math.cos(castAngle) * 86,
          y: this.py + Math.sin(castAngle) * 86,
          angle: castAngle,
          radius: 155,
          chargeTimer: 1.0,
          maxCharge: 1.0,
          damage: Math.round(baseSuperDmg * 3.4),
          smashed: false,
          impactLife: 0.5,
          impactMaxLife: 0.5,
        });
        this.addDamageNumber(this.px, this.py - 34, 'CARREGANDO GIGATON...', '#F472B6', 1.15);
        soundEngine.playAttack('steel');
        break;
      }

      case 'heracross': {
        // Arremesso Sísmico: grabs nearest enemy and hurls them far; landing causes AoE damage & stuns nearby targets
        const target = this.findNearestEnemy(230);
        const landPos = this.clampToPlayableBounds(
          this.px + Math.cos(castAngle) * 240,
          this.py + Math.sin(castAngle) * 240,
          28
        );
        if (target && !target.archetype.isBoss) {
          target.x = landPos.x;
          target.y = landPos.y;
        }
        const craterR = 165;
        this.activeSupers.push({
          kind: 'area_burst',
          x: landPos.x,
          y: landPos.y,
          radius: craterR,
          life: 0.58,
          maxLife: 0.58,
          color: 'rgba(99, 102, 241, 0.42)',
          secondaryColor: '#A5B4FC',
          theme: 'seismic_crater',
        });
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const d = Math.hypot(e.x - landPos.x, e.y - landPos.y);
          if (d <= craterR + e.archetype.radius) {
            const roll = this.rollCrit(Math.round(baseSuperDmg * 2.55));
            this.damageEnemy(e, roll.damage, '#818CF8', 0, 0, roll.isCrit, true, true, 'fighting');
            if (e.hp > 0) {
              this.applyStatusToEnemy(e, 'par', 2.0);
              e.paralyzeStunTimer = Math.max(e.paralyzeStunTimer, 1.5);
            }
          }
        }
        soundEngine.playAttack('fighting');
        this.triggerShake(8.4, 0.26);
        break;
      }

      case 'togekiss': {
        // Bênção Celeste: rains homing stars that heal player or damage nearest enemies
        const stars: Array<{
          x: number;
          y: number;
          targetX: number;
          targetY: number;
          targetEnemyId: number | null;
          isHeal: boolean;
          delay: number;
          maxDelay: number;
          impacted: boolean;
          fadeLife: number;
          damage: number;
        }> = [];
        const sortedEnemies = [...this.enemies]
          .filter((e) => e.hp > 0)
          .sort((a, b) => Math.hypot(a.x - this.px, a.y - this.py) - Math.hypot(b.x - this.px, b.y - this.py));
        for (let k = 0; k < 8; k++) {
          const isHeal = k % 3 === 0;
          const tgt = !isHeal && sortedEnemies.length > 0 ? sortedEnemies[k % sortedEnemies.length] : null;
          const dly = 0.16 + k * 0.11;
          stars.push({
            x: this.px,
            y: this.py,
            targetX: isHeal ? this.px : tgt ? tgt.x : this.px + (Math.random() - 0.5) * 180,
            targetY: isHeal ? this.py : tgt ? tgt.y : this.py + (Math.random() - 0.5) * 180,
            targetEnemyId: tgt ? tgt.id : null,
            isHeal,
            delay: dly,
            maxDelay: dly,
            impacted: false,
            fadeLife: 0.4,
            damage: Math.round(baseSuperDmg * 1.1),
          });
        }
        this.activeSupers.push({ kind: 'celestial_blessing', stars });
        soundEngine.playHealBerry();
        break;
      }

      case 'weavile': {
        // Emboscada Congelante: invisible 2s + speed boost; first attack freezes target instantly!
        this.weavileStealthTimer = pvpSuperDur(2.2);
        this.weavileFreezeNextHit = true;
        this.spawnRing(this.px, this.py, '#38BDF8', 54);
        this.addDamageNumber(this.px, this.py - 34, 'EMBOSCADA CONGELANTE!', '#7DD3FC', 1.15);
        soundEngine.playDash();
        break;
      }

      // ===== GACHA 2: ÉPICOS (10) =====
      case 'garchomp': {
        // Terremoto Subterrâneo: burrows underground invulnerable, moves rapidly, erupts with explosive fissure
        this.garchompBurrowTimer = pvpSuperDur(1.35);
        this.garchompBurrowAngle = castAngle;
        this.spawnRing(this.px, this.py, '#D97706', 54);
        this.addDamageNumber(this.px, this.py - 34, 'MERGULHO SUBTERRÂNEO!', '#F59E0B', 1.15);
        soundEngine.playDash();
        break;
      }

      case 'metagross': {
        // Supercomputador: locks onto up to 4 enemies firing homing psychic missiles that reduce their defense
        const targets = [...this.enemies]
          .filter((e) => e.hp > 0)
          .sort((a, b) => Math.hypot(a.x - this.px, a.y - this.py) - Math.hypot(b.x - this.px, b.y - this.py))
          .slice(0, 4);
        const count = Math.max(4, targets.length * 2);
        for (let k = 0; k < count; k++) {
          const tgt = targets[k % Math.max(1, targets.length)];
          const a = tgt
            ? Math.atan2(tgt.y - this.py, tgt.x - this.px) + (k - count / 2) * 0.14
            : castAngle + (k - count / 2) * 0.22;
          this.projectiles.push({
            id: this.nextId++,
            kind: 'psychic',
            x: this.px + Math.cos(a) * 16,
            y: this.py + Math.sin(a) * 16,
            vx: Math.cos(a) * 440,
            vy: Math.sin(a) * 440,
            radius: 11,
            damage: Math.round(baseSuperDmg * 1.18),
            pierce: 1,
            life: 1.5,
            maxLife: 1.5,
            color: '#38BDF8',
            hitIds: new Set(),
            knockback: 85,
            splashRadius: 34,
            chainCount: 0,
            homing: true,
            defenseShredSec: 5.0,
            spinAngle: a,
            specialCritType: 'psychic',
            attackType: 'psychic',
          });
        }
        this.addDamageNumber(this.px, this.py - 34, 'SUPERCOMPUTADOR TRAVADO!', '#38BDF8', 1.18);
        soundEngine.playAttack('psychic');
        break;
      }

      case 'tyranitar': {
        // Colapso Montanhoso: giant boulders spawn in a ring around arena and converge inward crushing & trapping enemies
        const centerX = this.px + Math.cos(castAngle) * 110;
        const centerY = this.py + Math.sin(castAngle) * 110;
        const boulders = [];
        const ringR = 235;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const sx = centerX + Math.cos(a) * ringR;
          const sy = centerY + Math.sin(a) * ringR;
          boulders.push({ startX: sx, startY: sy, x: sx, y: sy, radius: 26, hitIds: new Set<number>() });
        }
        this.activeSupers.push({
          kind: 'mountain_collapse',
          centerX,
          centerY,
          timer: 1.25,
          maxTimer: 1.25,
          damage: Math.round(baseSuperDmg * 2.5),
          boulders,
          crushed: false,
        });
        soundEngine.playAttack('ground');
        this.triggerShake(8.0, 0.28);
        break;
      }

      case 'salamence': {
        // Voo Dracônico: flies invulnerably straight forward dropping fire meteors along the entire path
        const flightDur = pvpSuperDur(1.35);
        this.salamenceFlightTimer = flightDur;
        this.salamenceFlightVx = Math.cos(castAngle) * 430;
        this.salamenceFlightVy = Math.sin(castAngle) * 430;
        this.salamenceMeteorAccum = 0;
        this.hurtInvuln = Math.max(this.hurtInvuln, flightDur + 0.2);
        this.addDamageNumber(this.px, this.py - 34, 'VOO DRACÔNICO!', '#F97316', 1.22);
        soundEngine.playDash();
        break;
      }

      case 'dragapult': {
        // Bombardeio Fantasma: intangible phasing through walls/attacks while firing 10 explosive Dreepy
        const dur = pvpSuperDur(2.0);
        this.dragapultBarrageTimer = dur;
        this.dragapultDreepyLeft = 10;
        this.dragapultFireAccum = 0;
        this.addDamageNumber(this.px, this.py - 34, 'BOMBARDEIO FANTASMA!', '#2DD4BF', 1.2);
        soundEngine.playAttack('ghost');
        break;
      }

      case 'hydreigon': {
        // Caos Destrutivo: 3 giant rotating 360° beams sweeping the entire screen
        const dur = pvpSuperDur(3.0);
        this.activeSupers.push({
          kind: 'chaos_beams',
          angle: castAngle,
          spinSpeed: 2.35,
          length: 440,
          halfWidth: 20,
          timer: dur,
          maxTimer: dur,
          tickAccum: 0,
          damagePerTick: Math.max(12, Math.round(baseSuperDmg * 0.42)),
        });
        this.addDamageNumber(this.px, this.py - 36, 'CAOS DESTRUTIVO 360°!', '#C084FC', 1.25);
        soundEngine.playAttack('dark');
        this.triggerShake(7.5, 0.3);
        break;
      }

      case 'volcarona': {
        // Sol Escaldante: transforms into a miniature sun for 4s burning everything & melting enemy projectiles
        const dur = pvpSuperDur(4.0);
        this.activeSupers.push({
          kind: 'scorching_sun',
          radius: 170,
          timer: dur,
          maxTimer: dur,
          tickAccum: 0,
          damagePerTick: Math.max(11, Math.round(baseSuperDmg * 0.36)),
          meltFlash: 0,
        });
        this.addDamageNumber(this.px, this.py - 34, 'SOL ESCALDANTE!', '#FACC15', 1.22);
        soundEngine.playAttack('fire');
        this.triggerShake(6.0, 0.25);
        break;
      }

      case 'baxcalibur': {
        // Investida Glaive: turns around and rockets in straight line piercing everything, then vulnerable 1s
        const rushDur = pvpSuperDur(0.52);
        this.baxcaliburRushTimer = rushDur;
        this.baxcaliburRushVx = Math.cos(castAngle) * 960;
        this.baxcaliburRushVy = Math.sin(castAngle) * 960;
        this.baxcaliburRushHitIds.clear();
        this.facingX = -Math.cos(castAngle);
        this.facingY = -Math.sin(castAngle);
        this.dirRow = spriteCollab.directionFromVector(this.facingX, this.facingY);
        this.addDamageNumber(this.px, this.py - 34, 'INVESTIDA GLAIVE!', '#7DD3FC', 1.24);
        soundEngine.playDash();
        this.triggerShake(8.0, 0.26);
        break;
      }

      case 'kingambit': {
        // Execução do General: long-range X-slash executing enemies below 25% HP instantly!
        const slashX = this.px + Math.cos(castAngle) * 145;
        const slashY = this.py + Math.sin(castAngle) * 145;
        const slashSize = 155;
        this.activeSupers.push({
          kind: 'general_execute',
          x: slashX,
          y: slashY,
          angle: castAngle,
          size: slashSize,
          life: 0.48,
          maxLife: 0.48,
        });
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - slashX, e.y - slashY) <= slashSize + e.archetype.radius) {
            const belowThreshold = e.hp / Math.max(1, e.maxHp) < 0.25;
            const dmg = belowThreshold ? Math.max(e.hp + 10, Math.round(baseSuperDmg * 4.5)) : Math.round(baseSuperDmg * 2.55);
            this.damageEnemy(e, dmg, belowThreshold ? '#EF4444' : '#FACC15', Math.cos(castAngle) * 180, Math.sin(castAngle) * 180, true, true, true, 'steel');
            if (belowThreshold) {
              this.addDamageNumber(e.x, e.y - e.archetype.radius - 16, 'EXECUTADO!', '#EF4444', 1.32);
            }
          }
        }
        soundEngine.playAttack('steel');
        this.triggerShake(8.6, 0.26);
        break;
      }

      case 'annihilape': {
        // Punho da Fúria: explosive punch scaling massively with all accumulated Rage!
        const rageBonusMult = 1 + (this.annihilapeRage / 100) * 2.4;
        const spentRage = Math.round(this.annihilapeRage);
        this.annihilapeRage = 0;
        const fistR = 175 + Math.round(spentRage * 0.65);
        const fx = this.px + Math.cos(castAngle) * 76;
        const fy = this.py + Math.sin(castAngle) * 76;
        this.activeSupers.push({
          kind: 'area_burst',
          x: fx,
          y: fy,
          radius: fistR,
          life: 0.56,
          maxLife: 0.56,
          color: 'rgba(168, 85, 247, 0.44)',
          secondaryColor: '#F43F5E',
          theme: 'rage_fist',
        });
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - fx;
          const dy = e.y - fy;
          const d = Math.hypot(dx, dy) || 1;
          if (d <= fistR + e.archetype.radius) {
            const roll = this.rollCrit(Math.round(baseSuperDmg * 2.2 * rageBonusMult));
            this.damageEnemy(e, roll.damage, '#F43F5E', (dx / d) * 290, (dy / d) * 290, true, true, true, 'ghost');
          }
        }
        this.addDamageNumber(this.px, this.py - 36, `PUNHO DA FÚRIA (${spentRage}% RAIVA)!`, '#FB7185', 1.28);
        soundEngine.playAttack('ghost');
        this.triggerShake(9.2, 0.3);
        break;
      }

      // ===== GACHA 2: LENDÁRIOS (2) =====
      case 'mewtwo': {
        // Colapso Telecinético: levitates enemies in huge area 2s immobilized, then slams them down (30% Super refund on KO!)
        const tx = this.px + Math.cos(castAngle) * 115;
        const ty = this.py + Math.sin(castAngle) * 115;
        const domeR = 240;
        const caught = new Set<number>();
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - tx, e.y - ty) <= domeR + e.archetype.radius) {
            e.levitateTimer = 2.0;
            caught.add(e.id);
          }
        }
        this.activeSupers.push({
          kind: 'telekinetic_collapse',
          x: tx,
          y: ty,
          radius: domeR,
          timer: 2.0,
          maxTimer: 2.0,
          damage: Math.round(baseSuperDmg * 3.8),
          slammed: false,
          slamLife: 0.55,
          slamMaxLife: 0.55,
          caughtEnemyIds: caught,
        });
        this.addDamageNumber(tx, ty - 34, 'COLAPSO TELECINÉTICO!', '#E879F9', 1.32);
        soundEngine.playAttack('psychic');
        this.triggerShake(7.0, 0.25);
        break;
      }

      case 'giratina': {
        // Mundo Distorcido: vanishes invulnerably 2s distorting arena & slowing all enemies, emerges with life-draining blast!
        const vanishDur = pvpSuperDur(2.0);
        this.giratinaVanishTimer = vanishDur;
        this.activeSupers.push({
          kind: 'distortion_world',
          x: this.px,
          y: this.py,
          radius: 235,
          timer: vanishDur,
          maxTimer: vanishDur,
          damage: Math.round(baseSuperDmg * 3.9),
          emerged: false,
          blastLife: 0.58,
          blastMaxLife: 0.58,
        });
        this.addDamageNumber(this.px, this.py - 36, 'MUNDO DISTORCIDO!', '#FACC15', 1.32);
        soundEngine.playAttack('ghost');
        this.triggerShake(7.5, 0.28);
        break;
      }
    }

    this.emitHud(true);
  }

  private fireFeatherDaggerRing(
    originX: number,
    originY: number,
    count: number,
    damage: number
  ): void {
    const color = this.isShinyRun ? '#FACC15' : '#38BDF8';
    const speed = 560;
    const daggerLife = this.gameMode === 'pvp' ? 0.44 : 0.72;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      this.projectiles.push({
        id: this.nextId++,
        kind: 'feather_dagger',
        x: originX + Math.cos(a) * 14,
        y: originY + Math.sin(a) * 14,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: 9,
        damage,
        pierce: 2,
        life: daggerLife,
        maxLife: daggerLife,
        color,
        hitIds: new Set(),
        knockback: 65,
        splashRadius: 0,
        chainCount: 0,
        spinAngle: a,
        specialCritType: 'flying',
      });
    }
  }

  private getResolvedAimAngle(): number {
    const manualAim =
      this.mouseAimActive ||
      (this.touchMode && this.aimJoyPointerId !== null && this.aimJoyMag > 0.14);
    if (manualAim) return this.aimAngle;
    const nearest = this.findNearestEnemy(480);
    if (nearest) {
      return Math.atan2(nearest.y - this.py, nearest.x - this.px);
    }
    return Math.atan2(this.facingY, this.facingX);
  }

  private isPlayerShadowDiving(): boolean {
    for (const eff of this.activeSupers) {
      if (eff.kind === 'shadow_dive' && eff.timer > 0) return true;
    }
    return false;
  }

  private getActiveRookideeSwoop(): Extract<ActiveSuperEffect, { kind: 'rookidee_swoop' }> | null {
    for (const eff of this.activeSupers) {
      if (eff.kind === 'rookidee_swoop' && eff.timer > 0) return eff;
    }
    return null;
  }

  private isPlayerSwooping(): boolean {
    return this.getActiveRookideeSwoop() !== null;
  }

  private isPlayerZoruaDashing(): boolean {
    for (const eff of this.activeSupers) {
      if (eff.kind === 'zorua_mega_dash' && eff.timer > 0) return true;
    }
    return false;
  }

  private getEffectiveStarter(): StarterDefinition {
    if (this.starter.id === 'ditto' && this.dittoTransformId) {
      return STARTERS.find((s) => s.id === this.dittoTransformId) ?? this.starter;
    }
    return this.starter;
  }

  private isNormalDitto(): boolean {
    return this.starter.id === 'ditto' && !this.dittoTransformId;
  }

  private revertDittoTransform(): void {
    if (this.starter.id !== 'ditto' || !this.dittoTransformId) return;
    this.dittoTransformId = null;
    this.dittoTransformTimer = 0;
    this.activeVisualDexId = this.starter.dexId;
    this.activePokeApiSpriteId = this.starter.pokeApiSpriteId;
    this.activeVisualColor = this.isShinyRun
      ? this.starter.shinyFallbackColor
      : this.starter.fallbackColor;
    this.activeDisplayName = this.starter.name;
    this.playerArmorHp = 0;
    this.playerArmorMaxHp = 0;
    this.activeSupers = this.activeSupers.filter((s) => s.kind !== 'iron_armor');
    this.superCharge = 100;
    this.superReadyNotified = true;
    if (this.gameMode === 'pvp') {
      this.pvpMaxAmmo = getPvpMaxAmmo('ditto');
      this.pvpAmmo = Math.min(this.pvpAmmo, this.pvpMaxAmmo);
      this.pvpReloadSec = getPvpReloadSec(this.starter);
    }
    this.spawnRing(this.px, this.py, '#E879F9', 54);
    this.spawnBurst(this.px, this.py, '#F0ABFC', 14);
    this.addDamageNumber(this.px, this.py - 34, 'VOLTOU AO DITTO!', '#E879F9', 1.15);
    this.coopStateDirty = true;
    this.emitHud(true);
  }

  private hasActiveCuboneBoomerang(): boolean {
    for (const p of this.projectiles) {
      if (p.isCuboneBoomerang) return true;
    }
    return false;
  }

  private getSuperActiveRatio(): number {
    for (const eff of this.activeSupers) {
      if (eff.kind === 'iron_armor' && eff.armorRatio > 0) {
        return Math.max(0.05, Math.min(1, eff.armorRatio));
      }
      if (
        (eff.kind === 'flamethrower' ||
          eff.kind === 'repulsion_beam' ||
          eff.kind === 'zorua_mega_dash' ||
          eff.kind === 'leaf_storm' ||
          eff.kind === 'shadow_dive' ||
          eff.kind === 'storm_clouds' ||
          eff.kind === 'rookidee_swoop' ||
          eff.kind === 'sandile_quicksand' ||
          eff.kind === 'protective_tornado' ||
          eff.kind === 'siren_aura' ||
          eff.kind === 'chaos_beams' ||
          eff.kind === 'scorching_sun' ||
          eff.kind === 'distortion_world') &&
        eff.timer > 0
      ) {
        return Math.max(0, Math.min(1, eff.timer / Math.max(0.01, eff.maxTimer)));
      }
    }
    if (this.salamenceFlightTimer > 0) return Math.min(1, this.salamenceFlightTimer / 1.4);
    if (this.dragapultBarrageTimer > 0) return Math.min(1, this.dragapultBarrageTimer / 2.2);
    if (this.garchompBurrowTimer > 0) return Math.min(1, this.garchompBurrowTimer / 1.35);
    if (this.baxcaliburRushTimer > 0) return Math.min(1, this.baxcaliburRushTimer / 0.55);
    if (this.caterpieCocoonTimer > 0) return Math.min(1, this.caterpieCocoonTimer / 2.0);
    if (this.snorlaxSleepTimer > 0) return Math.min(1, this.snorlaxSleepTimer / 2.0);
    return 0;
  }

  private isPlayerGacha2Invulnerable(): boolean {
    return (
      this.garchompBurrowTimer > 0 ||
      this.salamenceFlightTimer > 0 ||
      this.dragapultBarrageTimer > 0 ||
      this.giratinaVanishTimer > 0 ||
      this.baxcaliburRushTimer > 0
    );
  }

  private addSuperCharge(amount: number): void {
    if (amount <= 0) return;
    if (this.getSuperActiveRatio() > 0) return;
    const prev = this.superCharge;
    this.superCharge = Math.min(100, this.superCharge + amount);
    if (prev < 100 && this.superCharge >= 100 && !this.superReadyNotified) {
      this.superReadyNotified = true;
      soundEngine.playSuperReady();
      this.spawnRing(this.px, this.py, '#FACC15', 38);
      this.addDamageNumber(this.px, this.py - 34, 'SUPER PRONTO!', '#FEF08A', 1.18);
      this.emitHud(true);
    }
  }

  public applyLevelUpChoice(choice: LevelUpChoice): void {
    if (this.state !== 'LEVEL_UP') return;

    if (choice.kind === 'move') {
      const mId = choice.targetId as MoveId;
      this.moveLevels[mId] = Math.min(5, this.moveLevels[mId] + 1);
    } else {
      const rId = choice.targetId as RelicId;
      this.relicLevels[rId] = Math.min(4, this.relicLevels[rId] + 1);
    }

    this.hurtInvuln = Math.max(this.hurtInvuln, 0.5);
    this.state = 'PLAYING';
    if (this.pendingBossRewards.length > 0) {
      this.openNextBossReward();
    } else {
      this.checkLevelUp();
    }
    this.emitHud(true);
  }

  public applyBossAttributeChoice(choice: BossAttributeChoice): void {
    if (this.state !== 'BOSS_REWARD') return;
    soundEngine.playUi('reward_select');

    const spec = BOSS_ATTRIBUTES.find((a) => a.id === choice.id);
    const maxLvl = spec?.maxLevel ?? 6;
    this.bossAttrLevels[choice.id] = Math.min(maxLvl, this.bossAttrLevels[choice.id] + 1);

    if (choice.id === 'max_hp') {
      this.maxHp += 35;
      this.hp = Math.min(this.maxHp, this.hp + 45);
      this.addDamageNumber(this.px, this.py - 30, '+35 HP Máx!', '#4ADE80', 1.25);
    } else if (choice.id === 'damage') {
      this.addDamageNumber(this.px, this.py - 30, '+20% Dano!', '#FB923C', 1.25);
    } else if (choice.id === 'speed') {
      this.addDamageNumber(this.px, this.py - 30, '+14% Velocidade!', '#38BDF8', 1.25);
    } else if (choice.id === 'cooldown') {
      this.addDamageNumber(this.px, this.py - 30, '-12% Recarga!', '#FACC15', 1.25);
    } else if (choice.id === 'regen') {
      this.addDamageNumber(this.px, this.py - 30, '+2,5 HP/s!', '#4ADE80', 1.25);
    }

    this.spawnRing(this.px, this.py, choice.accentColor, 48);
    this.hurtInvuln = Math.max(this.hurtInvuln, 0.75);
    this.state = 'PLAYING';

    if (this.pendingBossRewards.length > 0) {
      this.openNextBossReward();
    } else {
      this.checkLevelUp();
    }
    this.emitHud(true);
  }

  private getArenaCurrentCap(): number {
    return (this.arenaEvolutionStage + 1) * ARENA_UPGRADE_TIER_STEP;
  }

  private triggerArenaEvolution(): void {
    this.arenaEvolutionStage++;
    const chain = ARENA_EVOLUTION_CHAINS[this.starter.id] ?? [];
    const nextIdx = this.arenaChainIndex + 1;
    const nextSkin = nextIdx < chain.length ? getSkinById(chain[nextIdx]) : undefined;

    if (nextSkin) {
      this.arenaChainIndex = nextIdx;
      this.activeVisualDexId = nextSkin.dexId;
      this.activePokeApiSpriteId = nextSkin.pokeApiSpriteId;
      this.activeVisualColor = this.isShinyRun
        ? nextSkin.shinyFallbackColor
        : nextSkin.fallbackColor;
      this.activeSkinCategory = nextSkin.category;
      this.activeDisplayName = nextSkin.name;
      spriteCollab.getSheet(
        this.activeVisualDexId,
        this.isShinyRun,
        this.activePokeApiSpriteId
      );
    } else {
      this.activeSkinCategory = 'mega';
      if (!this.activeDisplayName.includes('Supremo')) {
        this.activeDisplayName = `${this.activeDisplayName} Supremo`;
      }
    }

    // Power surge upon evolving so the new form feels immediately stronger
    this.maxHp += 35;
    this.hp = Math.min(this.maxHp, this.hp + Math.max(60, Math.round(this.maxHp * 0.35)));
    soundEngine.playEvolution();
    this.triggerShake(7.5, 0.28);
    this.spawnRing(this.px, this.py, '#FACC15', 74);
    this.spawnRing(this.px, this.py, this.activeVisualColor, 114);
    this.spawnBurst(this.px, this.py, '#FEF08A', 22);
    this.addDamageNumber(
      this.px,
      this.py - 44,
      `★ EVOLUIU PARA ${this.activeDisplayName.toUpperCase()}! ★`,
      '#FEF08A',
      1.34
    );
  }

  public applyArenaUpgradeChoice(choiceId: ArenaUpgradeId): void {
    if (this.state !== 'WAVE_UPGRADE') return;
    const spec = ARENA_UPGRADES.find((u) => u.id === choiceId);
    if (!spec) return;
    const currentCap = this.getArenaCurrentCap();
    const cur = this.arenaUpgradeLevels[choiceId] ?? 0;
    if (cur >= currentCap) return;

    soundEngine.playUi('reward_select');

    this.arenaUpgradeLevels[choiceId] = cur + 1;

    if (choiceId === 'max_hp') {
      this.maxHp += 35;
      this.hp = Math.min(this.maxHp, this.hp + 45);
      this.addDamageNumber(this.px, this.py - 30, '+35 HP Máx!', '#4ADE80', 1.25);
    } else if (choiceId === 'damage') {
      this.addDamageNumber(this.px, this.py - 30, '+18% Dano!', '#FB923C', 1.25);
    } else if (choiceId === 'speed') {
      this.addDamageNumber(this.px, this.py - 30, '+12% Velocidade!', '#38BDF8', 1.25);
    } else if (choiceId === 'health_drops') {
      this.addDamageNumber(this.px, this.py - 30, 'Drops +6s & +10 HP!', '#60A5FA', 1.22);
      // Immediately boost any Oran Berries currently resting on the arena floor
      for (const pk of this.pickups) {
        if (pk.kind === 'berry') {
          pk.value += 10;
          if (pk.maxAge) pk.maxAge += 6;
        }
      }
    }

    this.spawnRing(this.px, this.py, spec.accentColor, 52);

    const allReachedCap = ARENA_UPGRADES.every(
      (u) => (this.arenaUpgradeLevels[u.id] ?? 0) >= currentCap
    );
    let evolutionBannerZone: string | undefined;
    if (allReachedCap) {
      this.triggerArenaEvolution();
      evolutionBannerZone = `Evoluiu para ${this.activeDisplayName}! Atributos até Nv.${this.getArenaCurrentCap()}`;
    }

    if (this.coopRoom) {
      this.coopPendingBannerZone = evolutionBannerZone;
      this.coopWaitingWaveAdvance = true;
      this.arenaUpgradePending = false;
      this.state = 'PLAYING';
      arenaCoopClient.sendWaveUpgradeDone();
      this.emitHud(true);
      return;
    }

    this.advanceToNextArenaWave(evolutionBannerZone);
  }

  private advanceToNextArenaWave(zoneBannerOverride?: string): void {
    if (this.wave >= MAX_GAME_WAVE) {
      if (this.coopRoom && this.coopIsHost) {
        arenaCoopClient.sendMatchOver('victory');
      }
      this.finishRun('victory');
      return;
    }
    this.arenaUpgradePending = false;
    this.coopWaitingWaveAdvance = false;
    this.coopWaitingUpgradeCount = 0;
    this.wave++;
    this.waveTimer = 0;
    this.arenaWaveKilled = 0;
    this.arenaWaveSpawned = 0;
    this.arenaWaveTarget = this.computeArenaWaveTarget(this.wave);
    this.arenaWaveBossSpawned = false;
    this.spawnAccum = 0.25;
    this.hurtInvuln = Math.max(this.hurtInvuln, 1.0);
    this.state = 'PLAYING';

    if (this.coopDowned) {
      this.coopDowned = false;
      this.coopReviveProgress = 0;
      this.hp = Math.max(1, Math.round(this.maxHp * 0.6));
      this.spawnRing(this.px, this.py, '#4ADE80', 56);
      this.addDamageNumber(this.px, this.py - 32, 'REVIVIDO!', '#4ADE80', 1.2);
    }

    if (this.coopRoom && !this.coopIsHost) {
      this.enemies.length = 0;
      this.enemyProjectiles.length = 0;
      this.arenaHazards.length = 0;
      this.callbacks.onWaveBanner(
        this.wave,
        zoneBannerOverride ??
          (this.wave % 5 === 0
            ? 'Arena Co-op · Chefe 2× HP!'
            : `Arena Co-op (${this.coopPlayerCount}J)`)
      );
      this.emitHud(true);
      return;
    }

    if (this.wave % 5 === 0) {
      const spawnedBoss = this.spawnArenaBossForWave(this.wave);
      this.arenaWaveBossSpawned = true;
      this.arenaWaveSpawned++;
      this.callbacks.onWaveBanner(
        this.wave,
        zoneBannerOverride ??
          (this.coopRoom ? `Arena Co-op (${this.coopPlayerCount}J) · 2× HP` : 'Arena da Clareira'),
        spawnedBoss.bannerName,
        spawnedBoss.isMega
      );
    } else {
      const packCap = this.coopRoom ? (this.coopPlayerCount >= 3 ? 8 : 6) : 4;
      const openingPack = Math.min(packCap, this.arenaWaveTarget);
      for (let i = 0; i < openingPack; i++) {
        this.spawnRegularEnemy(true);
        this.arenaWaveSpawned++;
      }
      this.callbacks.onWaveBanner(
        this.wave,
        zoneBannerOverride ??
          (this.coopRoom ? `Arena Co-op (${this.coopPlayerCount}J)` : 'Arena da Clareira')
      );
    }

    this.emitHud(true);
  }

  public destroy(): void {
    this.clearCoopSession();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.mistSpriteCache.clear();
    this.unbindEvents();
  }

  private getCurrentModeMaxWave(): number {
    return getMaxWaveForMode(this.gameMode);
  }

  private getWaveDamageMultiplier(): number {
    // Smooth scaling across waves 1..250 so both player and enemies grow stronger together
    return 1 + Math.max(0, this.wave - 1) * 0.08;
  }

  private getPlayerDamageAttributeBonus(): number {
    if (this.gameMode === 'skill_tree') {
      return this.skillTreeBonuses.damageBonus;
    }
    const upgrades = getPokemonUpgrades(this.progress, this.starter.id);
    return (
      upgrades.power * 0.1 +
      this.bossAttrLevels.damage * 0.2 +
      this.arenaUpgradeLevels.damage * 0.18 +
      this.arenaEvolutionStage * 0.15
    );
  }

  private getDamageMultiplier(): number {
    const volcaronaMult = 1 + this.volcaronaDanceStacks * 0.16;
    const kingambitMult =
      this.getEffectiveStarter().id === 'kingambit'
        ? 1 + this.kingambitFallenBonus * 0.15
        : 1;
    if (this.gameMode === 'pvp') {
      return 0.88 * volcaronaMult * kingambitMult;
    }
    const buildMult = 1 + this.getPlayerDamageAttributeBonus();
    return buildMult * this.getWaveDamageMultiplier() * volcaronaMult * kingambitMult;
  }

  private getPlayerOffensePower(): number {
    const dmgMult = this.getDamageMultiplier();
    const primaryFactor = 1 + Math.max(0, this.moveLevels.primary - 1) * 0.16;
    const extraTmLevels =
      this.moveLevels.will_o_wisp +
      this.moveLevels.thunderbolt +
      this.moveLevels.bonemerang +
      this.moveLevels.icy_wind +
      this.moveLevels.draco_meteor;
    const tmFactor = 1 + extraTmLevels * 0.03;
    const critFactor = (1 + this.getCritChance() * 0.65) / 1.065;
    const cdFactor = 1 + (1 / Math.max(0.55, this.getCooldownMultiplier()) - 1) * 0.35;
    const starterFactor = Math.max(0.92, Math.min(1.22, this.starter.baseDamage / 24));
    const structuralPower =
      dmgMult * primaryFactor * tmFactor * critFactor * cdFactor * starterFactor;

    const liveDps = this.recentDamageBucket / 6.0;
    const hitRatio = this.recentHitAvg > 0 ? Math.max(1, this.recentHitAvg / 24) : 1;
    const dpsRatio = liveDps > 0 ? Math.max(1, liveDps / 52) : 1;
    const liveCombatPower =
      1 +
      (Math.pow(hitRatio, 0.72) - 1) * 0.75 +
      (Math.pow(dpsRatio, 0.38) - 1) * 0.45;

    return Math.max(structuralPower, structuralPower * 0.55 + liveCombatPower * 0.45);
  }

  private getEnemyDamageMultiplier(isBoss = false): number {
    const waveScale =
      1 +
      Math.min(39, Math.max(0, this.wave - 1)) * 0.065 +
      Math.max(0, this.wave - 40) * 0.032;
    const attrBonus = this.getPlayerDamageAttributeBonus();
    // Enemy & Boss damage scales directly upward as the player invests in their Damage attribute
    const attrScale = 1 + attrBonus * (isBoss ? 1.0 : 0.85);
    const offenseRatio = Math.max(
      1,
      this.getPlayerOffensePower() / Math.max(1, this.getWaveDamageMultiplier() * (1 + attrBonus))
    );
    const extraOffenseScale = 1 + Math.max(0, offenseRatio - 1) * 0.25;
    return Math.max(1, Math.min(28, waveScale * attrScale * extraOffenseScale));
  }

  private computeEnemyDamage(e: EnemyEntity, attackScale = 1): number {
    const burnFactor = e.burnTimer > 0 ? 0.85 : 1;
    const enemyMult = this.getEnemyDamageMultiplier(Boolean(e.archetype.isBoss));
    return Math.max(1, Math.round(e.archetype.damage * attackScale * enemyMult * burnFactor));
  }

  private getMoveSpeed(): number {
    const shadowBoost = this.isPlayerShadowDiving() ? 1.28 : 1;
    const furyBoost = this.mimikyuFuryTimer > 0 ? 1.5 : 1;
    const stealthBoost = this.weavileStealthTimer > 0 ? 1.38 : 1;
    const burrowBoost = this.garchompBurrowTimer > 0 ? 1.75 : 1;
    const vanishBoost = this.giratinaVanishTimer > 0 ? 1.45 : 1;
    const vulnSlow = this.baxcaliburVulnTimer > 0 ? 0.58 : 1;
    const paralyzeSlow =
      this.playerParalyzeStunTimer > 0 ? 0.18 : this.playerParalyzeTimer > 0 ? 0.68 : 1;
    const freezeSlow = this.playerFreezeTimer > 0 ? 0.22 : 1;
    const storyTerrainMult =
      this.gameMode === 'story' && this.activeStoryTerrainEffect
        ? this.activeStoryTerrainEffect.speedMult
        : 1;
    const extraMult =
      shadowBoost *
      furyBoost *
      stealthBoost *
      burrowBoost *
      vanishBoost *
      vulnSlow *
      paralyzeSlow *
      freezeSlow *
      storyTerrainMult;
    if (this.gameMode === 'pvp') {
      const slowFactor = this.pvpSlowTimer > 0 ? 0.62 : 1;
      const stunFactor = this.pvpStunTimer > 0 ? 0.15 : 1;
      return this.starter.baseSpeed * extraMult * slowFactor * stunFactor;
    }
    if (this.gameMode === 'skill_tree') {
      const surgeMult = this.skillTreeSpeedSurgeTimer > 0 ? 1.32 : 1;
      return (
        this.starter.baseSpeed *
        (1 + this.skillTreeBonuses.moveSpeedBonus) *
        surgeMult *
        extraMult
      );
    }
    const upgrades = getPokemonUpgrades(this.progress, this.starter.id);
    return (
      this.starter.baseSpeed *
      (1 +
        upgrades.agility * 0.06 +
        this.bossAttrLevels.speed * 0.14 +
        this.arenaUpgradeLevels.speed * 0.12) *
      extraMult
    );
  }

  private getArenaBerryDuration(): number {
    return 10 + this.arenaUpgradeLevels.health_drops * 6;
  }

  private getArenaBerryHeal(): number {
    return 26 + this.arenaUpgradeLevels.health_drops * 10;
  }

  private getCooldownMultiplier(): number {
    if (this.gameMode === 'pvp') return 1;
    if (this.gameMode === 'skill_tree') {
      return Math.max(0.45, 1 - this.skillTreeBonuses.attackCooldownReduction);
    }
    return Math.max(0.4, 1 - this.bossAttrLevels.cooldown * 0.12);
  }

  private getRegenPerSec(): number {
    if (this.gameMode === 'skill_tree') {
      return this.skillTreeBonuses.regenPerSec;
    }
    return this.bossAttrLevels.regen * 2.5;
  }

  private getXpGainMultiplier(): number {
    if (this.gameMode === 'skill_tree') return 1;
    return 1 + this.relicLevels.exp_share * 0.18;
  }

  private getFortuneMultiplier(): number {
    if (this.gameMode === 'skill_tree') return 1;
    const upgrades = getPokemonUpgrades(this.progress, this.starter.id);
    return 1 + upgrades.fortune * 0.15 + this.relicLevels.amulet_coin * 0.25;
  }

  private getCritChance(): number {
    if (this.gameMode === 'pvp') return 0.08;
    if (this.gameMode === 'skill_tree') {
      return Math.min(0.8, 0.08 + this.skillTreeBonuses.critChanceBonus);
    }
    return Math.min(0.75, 0.1 + this.relicLevels.scope_lens * 0.12);
  }

  private rollCrit(baseDamage: number): { damage: number; isCrit: boolean } {
    const isCrit = Math.random() < this.getCritChance();
    return {
      damage: isCrit ? Math.round(baseDamage * 1.65) : baseDamage,
      isCrit,
    };
  }

  private getMagnetRadius(): number {
    if (this.gameMode === 'skill_tree') {
      return 96;
    }
    const upgrades = getPokemonUpgrades(this.progress, this.starter.id);
    return (
      86 *
      (1 + upgrades.magnet * 0.24 + this.relicLevels.magnet_charm * 0.42)
    );
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const size = getLogicalElementSize(parent, window.innerWidth, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewWidth = Math.max(320, size.width);
    this.viewHeight = Math.max(260, size.height);
    this.canvas.width = Math.round(this.viewWidth * this.dpr);
    this.canvas.height = Math.round(this.viewHeight * this.dpr);
    this.canvas.style.width = `${this.viewWidth}px`;
    this.canvas.style.height = `${this.viewHeight}px`;
    this.titleBackdropRendered = false;
  }

  private getHpBarColor(ratio: number): string {
    if (this.colorblindMode) {
      return ratio > 0.4 ? '#38BDF8' : ratio > 0.2 ? '#FACC15' : '#F97316';
    }
    return ratio > 0.4 ? '#10B981' : ratio > 0.2 ? '#F59E0B' : '#EF4444';
  }

  public setDisplayOptions(
    zoom: number,
    hudOpacity: number,
    controlsLayout?: ControlsLayout,
    colorblindMode?: boolean,
    language?: AppLanguage
  ): void {
    const clampedZoom = Math.max(0.75, Math.min(1.3, Number.isFinite(zoom) ? zoom : 1));
    const clampedOpacity = Math.max(
      0.35,
      Math.min(1, Number.isFinite(hudOpacity) ? hudOpacity : 1)
    );
    const nextLayout = controlsLayout
      ? sanitizeControlsLayout(controlsLayout)
      : this.controlsLayout;
    const nextColorblind =
      typeof colorblindMode === 'boolean' ? colorblindMode : this.colorblindMode;
    const nextLanguage = language ?? this.language;
    const layoutChanged =
      controlsLayout !== undefined &&
      JSON.stringify(nextLayout) !== JSON.stringify(this.controlsLayout);
    const changed =
      Math.abs(this.cameraZoom - clampedZoom) > 0.001 ||
      Math.abs(this.hudOpacity - clampedOpacity) > 0.001 ||
      this.colorblindMode !== nextColorblind ||
      this.language !== nextLanguage ||
      layoutChanged;
    this.cameraZoom = clampedZoom;
    this.hudOpacity = clampedOpacity;
    this.controlsLayout = nextLayout;
    this.colorblindMode = nextColorblind;
    this.language = nextLanguage;
    if (changed && this.state !== 'TITLE_MENU') {
      this.render();
    }
  }

  private getMoveJoystickHome(w: number, h: number): { x: number; y: number; scale: number; isCustomPos: boolean } {
    const cfg = this.controlsLayout.moveJoystick;
    const scale = cfg.scale;
    if (cfg.x !== null && cfg.y !== null) {
      return { x: cfg.x * w, y: cfg.y * h, scale, isCustomPos: true };
    }
    return {
      x: Math.max(74, Math.min(104, w * 0.19)),
      y: h - 94,
      scale,
      isCustomPos: false,
    };
  }

  private getAimJoystickHome(w: number, h: number): { x: number; y: number; scale: number; isCustomPos: boolean } {
    const cfg = this.controlsLayout.aimJoystick;
    const scale = cfg.scale;
    if (cfg.x !== null && cfg.y !== null) {
      return { x: cfg.x * w, y: cfg.y * h, scale, isCustomPos: true };
    }
    return {
      x: Math.min(w - 74, Math.max(w - 104, w * 0.81)),
      y: h - 94,
      scale,
      isCustomPos: false,
    };
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.style.cursor = 'default';
  }

  private onContextMenu = (e: MouseEvent) => {
    if (this.state === 'PLAYING') {
      e.preventDefault();
    }
  };

  private onResize = () => this.resize();

  private onWindowBlur = () => {
    this.keys.clear();
    this.isMouseFiring = false;
    this.joyPointerId = null;
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.aimJoyPointerId = null;
    this.aimJoyVecX = 0;
    this.aimJoyVecY = 0;
    this.aimJoyMag = 0;
  };

  private onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') {
      this.mouseInsideCanvas = false;
      this.canvas.style.cursor = 'default';
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.state !== 'PLAYING') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.triggerDash();
    } else if (e.code === 'KeyQ' || e.code === 'KeyE' || e.code === 'KeyR') {
      this.triggerSuperAttack();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.state !== 'PLAYING') return;
    soundEngine.unlock();

    const local = clientToCanvasLocal(this.canvas, e.clientX, e.clientY);
    const localX = local.x;
    const localY = local.y;

    // Desktop / Mouse aiming & Left-Click hold to shoot, Right-Click to cast Super Attack
    if (e.pointerType !== 'touch') {
      this.touchMode = false;
      this.mouseAimActive = true;
      this.mouseInsideCanvas = true;
      this.mouseScreenX = localX;
      this.mouseScreenY = localY;
      this.canvas.style.cursor = 'none';
      if (e.button === 0) {
        this.isMouseFiring = true;
      } else if (e.button === 2) {
        this.triggerSuperAttack();
      }
      return;
    }

    // Mobile Dual-Joystick Controls (supports custom relocated/resized pads & left-handed swaps)
    this.touchMode = true;
    this.mouseAimActive = false;
    this.isMouseFiring = false;

    const moveHome = this.getMoveJoystickHome(this.viewWidth, this.viewHeight);
    const aimHome = this.getAimJoystickHome(this.viewWidth, this.viewHeight);
    const anyCustomPos = moveHome.isCustomPos || aimHome.isCustomPos;

    let chooseMove: boolean;
    if (anyCustomPos) {
      const distMove = Math.hypot(localX - moveHome.x, localY - moveHome.y);
      const distAim = Math.hypot(localX - aimHome.x, localY - aimHome.y);
      if (this.joyPointerId !== null && this.aimJoyPointerId === null) {
        chooseMove = false;
      } else if (this.aimJoyPointerId !== null && this.joyPointerId === null) {
        chooseMove = true;
      } else {
        chooseMove = distMove <= distAim;
      }
    } else {
      chooseMove = localX < this.viewWidth * 0.5;
    }

    const minJoyY = Math.min(110, Math.max(54, this.viewHeight * 0.14));
    if (chooseMove) {
      if (this.joyPointerId !== null) return;
      const padMargin = Math.max(46, Math.round(52 * moveHome.scale));
      const maxJoyY = Math.max(minJoyY + 20, this.viewHeight - padMargin);
      const clampedX = anyCustomPos
        ? Math.max(padMargin, Math.min(this.viewWidth - padMargin, localX))
        : Math.max(padMargin, Math.min(this.viewWidth * 0.46, localX));
      const clampedY = Math.max(minJoyY, Math.min(maxJoyY, localY));
      this.joyPointerId = e.pointerId;
      this.joyOriginX = clampedX;
      this.joyOriginY = clampedY;
      this.joyCurrX = clampedX;
      this.joyCurrY = clampedY;
      this.joyVecX = 0;
      this.joyVecY = 0;
    } else {
      if (this.aimJoyPointerId !== null) return;
      const padMargin = Math.max(46, Math.round(52 * aimHome.scale));
      const maxJoyY = Math.max(minJoyY + 20, this.viewHeight - padMargin);
      const clampedX = anyCustomPos
        ? Math.max(padMargin, Math.min(this.viewWidth - padMargin, localX))
        : Math.max(this.viewWidth * 0.54, Math.min(this.viewWidth - padMargin, localX));
      const clampedY = Math.max(minJoyY, Math.min(maxJoyY, localY));
      this.aimJoyPointerId = e.pointerId;
      this.aimJoyOriginX = clampedX;
      this.aimJoyOriginY = clampedY;
      this.aimJoyCurrX = clampedX;
      this.aimJoyCurrY = clampedY;
      this.aimJoyVecX = 0;
      this.aimJoyVecY = 0;
      this.aimJoyMag = 0;
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const local = clientToCanvasLocal(this.canvas, e.clientX, e.clientY);
    const x = local.x;
    const y = local.y;

    if (e.pointerType !== 'touch') {
      const inside = x >= 0 && y >= 0 && x <= local.width && y <= local.height;
      this.mouseInsideCanvas = inside;
      this.mouseScreenX = x;
      this.mouseScreenY = y;
      if (inside) {
        this.touchMode = false;
        this.mouseAimActive = true;
      }
      if (this.isMouseFiring && (e.buttons & 1) === 0) {
        this.isMouseFiring = false;
      }
      if (this.state === 'PLAYING' && this.mouseAimActive && inside) {
        this.canvas.style.cursor = 'none';
      } else {
        this.canvas.style.cursor = 'default';
      }
      return;
    }

    // Left Movement Joystick drag
    if (this.joyPointerId !== null && e.pointerId === this.joyPointerId) {
      const moveScale = this.controlsLayout.moveJoystick.scale;
      const dx = x - this.joyOriginX;
      const dy = y - this.joyOriginY;
      const dist = Math.hypot(dx, dy);
      const maxRadius = 54 * moveScale;
      const deadzone = 6 * moveScale;

      if (dist > deadzone) {
        const clamped = Math.min(dist, maxRadius);
        this.joyCurrX = this.joyOriginX + (dx / dist) * clamped;
        this.joyCurrY = this.joyOriginY + (dy / dist) * clamped;
        const mag = clamped / maxRadius;
        this.joyVecX = (dx / dist) * mag;
        this.joyVecY = (dy / dist) * mag;
      } else {
        this.joyCurrX = this.joyOriginX + dx;
        this.joyCurrY = this.joyOriginY + dy;
        this.joyVecX = 0;
        this.joyVecY = 0;
      }
      return;
    }

    // Right Attack / Aim Joystick drag
    if (this.aimJoyPointerId !== null && e.pointerId === this.aimJoyPointerId) {
      const aimScale = this.controlsLayout.aimJoystick.scale;
      const dx = x - this.aimJoyOriginX;
      const dy = y - this.aimJoyOriginY;
      const dist = Math.hypot(dx, dy);
      const maxRadius = 54 * aimScale;
      const deadzone = 7 * aimScale;

      if (dist > deadzone) {
        const clamped = Math.min(dist, maxRadius);
        this.aimJoyCurrX = this.aimJoyOriginX + (dx / dist) * clamped;
        this.aimJoyCurrY = this.aimJoyOriginY + (dy / dist) * clamped;
        this.aimJoyMag = clamped / maxRadius;
        this.aimJoyVecX = dx / dist;
        this.aimJoyVecY = dy / dist;
      } else {
        this.aimJoyCurrX = this.aimJoyOriginX + dx;
        this.aimJoyCurrY = this.aimJoyOriginY + dy;
        this.aimJoyMag = 0;
        this.aimJoyVecX = 0;
        this.aimJoyVecY = 0;
      }
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') {
      if (e.button === 0 || (e.buttons & 1) === 0) {
        this.isMouseFiring = false;
      }
      return;
    }

    if (e.pointerId === this.joyPointerId) {
      this.joyPointerId = null;
      this.joyVecX = 0;
      this.joyVecY = 0;
    }
    if (e.pointerId === this.aimJoyPointerId) {
      this.aimJoyPointerId = null;
      this.aimJoyVecX = 0;
      this.aimJoyVecY = 0;
      this.aimJoyMag = 0;
    }
  };

  private startLoop(): void {
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private update(dt: number): void {
    if (this.state === 'TITLE_MENU') return;

    this.ambientTime += dt;

    if (this.state !== 'PAUSED' && this.state !== 'GAME_OVER') {
      this.globalEnv.update(
        dt,
        this.getCurrentVisualZoneName(),
        this.camX,
        this.camY,
        this.viewWidth,
        this.viewHeight,
        this.reducedMotion
      );
      this.updateLevelUpLightFlash(dt);
    }

    if (this.state !== 'PLAYING') {
      // Keep live PvP network sync ticking even if a player opens the Pause menu so Round 1 never stalls
      if (this.state === 'PAUSED' && this.gameMode === 'pvp' && this.coopRoom) {
        this.updateCoopRuntime(dt);
        this.syncPvpRivalProxies();
      }
      return;
    }

    this.updateMistParticles(dt);
    this.elapsedSec += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.hurtInvuln > 0) this.hurtInvuln = Math.max(0, this.hurtInvuln - dt);
    if (this.playerHitFlash > 0) this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);
    if (this.playerDamageFlashTimer > 0) {
      this.playerDamageFlashTimer = Math.max(0, this.playerDamageFlashTimer - dt);
      if (this.playerDamageFlashTimer === 0) {
        this.playerDamageFlashIntensity = 0;
      }
    }
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.meleeLungeTimer > 0) this.meleeLungeTimer = Math.max(0, this.meleeLungeTimer - dt);
    if (this.sandileFlurry.length > 0) {
      for (let i = this.sandileFlurry.length - 1; i >= 0; i--) {
        const f = this.sandileFlurry[i];
        f.delay -= dt;
        if (f.delay <= 0) {
          this.sandileFlurry.splice(i, 1);
          const curAngle = this.getResolvedAimAngle();
          this.performSandileClawStrike(f.lvl, curAngle, f.dmg, f.hitIndex);
        }
      }
    }
    if (this.recentDamageBucket > 0) {
      this.recentDamageBucket *= Math.exp(-dt / 6.0);
      if (this.recentDamageBucket < 0.05) this.recentDamageBucket = 0;
    }

    // Shiny golden sparkle aura particles
    if (this.isShinyRun && !this.reducedMotion) {
      this.shinySparkleAccum += dt;
      if (this.shinySparkleAccum >= 0.24) {
        this.shinySparkleAccum = 0;
        const a = Math.random() * Math.PI * 2;
        const r = 10 + Math.random() * 14;
        this.particles.push({
          x: this.px + Math.cos(a) * r,
          y: this.py + Math.sin(a) * r - 4,
          vx: (Math.random() - 0.5) * 18,
          vy: -22 - Math.random() * 18,
          size: 5,
          life: 0.45,
          maxLife: 0.45,
          color: '#FDE047',
          shape: 'star',
        });
      }
    }

    const regenPerSec = this.getRegenPerSec();
    if (regenPerSec > 0 && this.hp < this.maxHp) {
      this.regenAccum += dt * regenPerSec;
      if (this.regenAccum >= 1) {
        const heal = Math.floor(this.regenAccum);
        this.regenAccum -= heal;
        this.hp = Math.min(this.maxHp, this.hp + heal);
      }
    }

    // Player Burn (BRN) status DoT & GBA flame particles
    if (this.playerBurnTimer > 0) {
      this.playerBurnTimer = Math.max(0, this.playerBurnTimer - dt);
      this.playerBurnTickAccum += dt;
      this.playerBurnVfxAccum += dt;

      if (!this.reducedMotion && this.playerBurnVfxAccum >= 0.13) {
        this.playerBurnVfxAccum = 0;
        this.pushParticle({
          x: this.px + (Math.random() - 0.5) * 20,
          y: this.py + (Math.random() - 0.3) * 14,
          vx: (Math.random() - 0.5) * 22,
          vy: -32 - Math.random() * 24,
          gravity: -24,
          size: 5 + Math.random() * 2.5,
          life: 0.32 + Math.random() * 0.16,
          maxLife: 0.48,
          color: '#F97316',
          shape: 'flame',
        });
      }

      if (this.playerBurnTickAccum >= 0.95) {
        this.playerBurnTickAccum -= 0.95;
        if (!this.isPlayerShadowDiving() && !this.isPlayerSwooping() && this.hp > 0) {
          const burnTick = Math.max(2, Math.round(this.playerBurnDps));
          const armorRes = this.absorbDamageWithArmor(burnTick);
          if (armorRes.remaining > 0) {
            this.hp = Math.max(0, this.hp - armorRes.remaining);
            this.addDamageNumber(this.px, this.py - 30, `-${armorRes.remaining} BRN`, '#FB923C', 0.96);
            this.triggerDamageScreenFeedback(armorRes.remaining, false, true);
          } else {
            this.addDamageNumber(this.px, this.py - 30, `-${armorRes.absorbed} ARMADURA`, '#CBD5E1', 0.92);
          }
          this.playerHitFlash = Math.max(this.playerHitFlash, 0.12);
          this.spawnStatusBurst(this.px, this.py, 'brn', 3);
          this.emitHud(true);
        }
      }

      if (this.playerBurnTimer <= 0) {
        this.playerBurnTickAccum = 0;
        this.playerBurnDps = 4;
        this.emitHud(true);
      }
    }

    if (this.playerStatusImmunityCooldown > 0) {
      this.playerStatusImmunityCooldown = Math.max(0, this.playerStatusImmunityCooldown - dt);
    }

    const hasAnyOtherStatus =
      this.playerPoisonTimer > 0 ||
      this.playerParalyzeTimer > 0 ||
      this.playerSleepTimer > 0 ||
      this.playerFreezeTimer > 0 ||
      this.playerConfuseTimer > 0;
    if (hasAnyOtherStatus) {
      this.playerStatusVfxAccum += dt;
    } else {
      this.playerStatusVfxAccum = 0;
    }

    // Player Poison (PSN) status DoT & violet toxic bubbles
    if (this.playerPoisonTimer > 0) {
      this.playerPoisonTimer = Math.max(0, this.playerPoisonTimer - dt);
      this.playerPoisonTickAccum += dt;

      if (!this.reducedMotion && this.playerStatusVfxAccum >= 0.22) {
        this.pushParticle({
          x: this.px + (Math.random() - 0.5) * 20,
          y: this.py + (Math.random() - 0.3) * 14,
          vx: (Math.random() - 0.5) * 16,
          vy: -26 - Math.random() * 18,
          gravity: -10,
          size: 4 + Math.random() * 2,
          life: 0.34 + Math.random() * 0.16,
          maxLife: 0.5,
          color: '#C084FC',
          shape: 'bubble',
        });
      }

      if (this.playerPoisonTickAccum >= 0.95) {
        this.playerPoisonTickAccum -= 0.95;
        if (!this.isPlayerShadowDiving() && !this.isPlayerSwooping() && this.hp > 0) {
          const psnTick = Math.max(2, Math.round(this.playerPoisonDps));
          const armorRes = this.absorbDamageWithArmor(psnTick);
          if (armorRes.remaining > 0) {
            this.hp = Math.max(0, this.hp - armorRes.remaining);
            this.addDamageNumber(this.px, this.py - 32, `-${armorRes.remaining} PSN`, '#D8B4FE', 0.96);
            this.triggerDamageScreenFeedback(armorRes.remaining, false, true);
          } else {
            this.addDamageNumber(this.px, this.py - 32, `-${armorRes.absorbed} ARMADURA`, '#CBD5E1', 0.92);
          }
          this.playerHitFlash = Math.max(this.playerHitFlash, 0.1);
          this.spawnStatusBurst(this.px, this.py, 'psn', 3);
          this.emitHud(true);
        }
      }

      if (this.playerPoisonTimer <= 0) {
        this.playerPoisonTickAccum = 0;
        this.playerPoisonDps = 3.5;
        this.emitHud(true);
      }
    }

    // Player Paralysis (PAR) slow + periodic brief static jolt
    if (this.playerParalyzeStunTimer > 0) {
      this.playerParalyzeStunTimer = Math.max(0, this.playerParalyzeStunTimer - dt);
    }
    if (this.playerParalyzeTimer > 0) {
      this.playerParalyzeTimer = Math.max(0, this.playerParalyzeTimer - dt);
      this.playerParalyzeJoltCooldown -= dt;
      if (this.playerParalyzeJoltCooldown <= 0 && this.playerParalyzeTimer > 0.35) {
        this.playerParalyzeJoltCooldown = 1.35;
        this.playerParalyzeStunTimer = Math.max(this.playerParalyzeStunTimer, 0.16);
        this.spawnStatusBurst(this.px, this.py, 'par', 4);
      }
      if (!this.reducedMotion && this.playerStatusVfxAccum >= 0.22) {
        this.pushParticle({
          x: this.px + (Math.random() - 0.5) * 24,
          y: this.py + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 32,
          vy: (Math.random() - 0.5) * 28,
          gravity: 0,
          size: 4.5,
          life: 0.22,
          maxLife: 0.22,
          color: '#FEF08A',
          shape: 'zap',
        });
      }
      if (this.playerParalyzeTimer <= 0) {
        this.playerParalyzeStunTimer = 0;
        this.playerStatusImmunityCooldown = Math.max(this.playerStatusImmunityCooldown, 1.4);
        this.emitHud(true);
      }
    }

    // Player Sleep (SLP)
    if (this.playerSleepTimer > 0) {
      this.playerSleepTimer = Math.max(0, this.playerSleepTimer - dt);
      if (this.playerSleepTimer <= 0) {
        this.playerStatusImmunityCooldown = Math.max(this.playerStatusImmunityCooldown, 2.0);
        this.addDamageNumber(this.px, this.py - 36, 'ACORDOU!', '#C7D2FE', 0.96);
        this.emitHud(true);
      }
    }

    // Player Freeze (FRZ)
    if (this.playerFreezeTimer > 0) {
      this.playerFreezeTimer = Math.max(0, this.playerFreezeTimer - dt);
      if (this.playerFreezeTimer <= 0) {
        this.playerStatusImmunityCooldown = Math.max(this.playerStatusImmunityCooldown, 1.8);
        this.spawnStatusBurst(this.px, this.py, 'frz', 5);
        this.emitHud(true);
      }
    }

    // Player Confusion (CNF)
    if (this.playerConfuseTimer > 0) {
      this.playerConfuseTimer = Math.max(0, this.playerConfuseTimer - dt);
      if (this.playerConfuseTimer <= 0) {
        this.playerStatusImmunityCooldown = Math.max(this.playerStatusImmunityCooldown, 1.5);
        this.emitHud(true);
      }
    }

    if (this.playerStatusVfxAccum >= 0.22) {
      this.playerStatusVfxAccum = 0;
    }

    // Player movement
    let moveX = this.joyVecX;
    let moveY = this.joyVecY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;

    const moveMag = Math.hypot(moveX, moveY);
    if (moveMag > 1) {
      moveX /= moveMag;
      moveY /= moveMag;
    }

    if (this.aimRecoil > 0) {
      this.aimRecoil = Math.max(0, this.aimRecoil - dt * 6.5);
    }

    if (this.gameMode === 'pvp') {
      if (this.pvpSlowTimer > 0) this.pvpSlowTimer = Math.max(0, this.pvpSlowTimer - dt);
      if (this.pvpStunTimer > 0) this.pvpStunTimer = Math.max(0, this.pvpStunTimer - dt);
      if (this.pvpIntermissionTimer > 0) {
        this.pvpIntermissionTimer = Math.max(0, this.pvpIntermissionTimer - dt);
        if (this.pvpIntermissionTimer <= 0 && !this.pvpAwaitingNextRound) {
          this.pvpIntermissionText = undefined;
        }
      }
      // Brawl Stars reloading ammo bars (reloads 1 bar at a time smoothly up to pvpMaxAmmo)
      // Cubone holds 1 boomerang ammo that refills immediately upon catching the returning bone!
      if (
        !this.pvpEliminated &&
        this.pvpAmmo < this.pvpMaxAmmo &&
        !(this.starter.id === 'cubone' && this.hasActiveCuboneBoomerang())
      ) {
        this.pvpAmmo = Math.min(this.pvpMaxAmmo, this.pvpAmmo + dt / Math.max(0.4, this.pvpReloadSec));
      }
      // Brawl Stars passive health regen after 3.5s out of combat
      if (!this.pvpEliminated && !this.isPvpIntermission() && this.hp > 0) {
        this.pvpOutOfCombatTimer += dt;
        if (this.pvpOutOfCombatTimer >= PVP_REGEN_DELAY_SEC && this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.11 * dt);
        }
      }
      // Apply smooth PvP knockback decay
      if (Math.abs(this.pvpKnockVx) > 1 || Math.abs(this.pvpKnockVy) > 1) {
        this.px += this.pvpKnockVx * dt;
        this.py += this.pvpKnockVy * dt;
        const damp = Math.exp(-7.0 * dt);
        this.pvpKnockVx *= damp;
        this.pvpKnockVy *= damp;
      }
      // Update cosmetic remote rival projectiles
      for (let i = this.pvpRemoteProjectiles.length - 1; i >= 0; i--) {
        const rp = this.pvpRemoteProjectiles[i];
        rp.x += rp.vx * dt;
        rp.y += rp.vy * dt;
        rp.life -= dt;
        if (
          rp.life <= 0 ||
          Math.hypot(rp.x, rp.y) > this.worldHalf - 16 ||
          (!this.pvpEliminated && Math.hypot(rp.x - this.px, rp.y - this.py) < 18)
        ) {
          this.pvpRemoteProjectiles.splice(i, 1);
        }
      }
    }

    // Update Gacha 2 timers & active channel states
    if (this.gyaradosFormTimer > 0) {
      this.gyaradosFormTimer = Math.max(0, this.gyaradosFormTimer - dt);
    }
    if (this.mimikyuFuryTimer > 0) {
      this.mimikyuFuryTimer = Math.max(0, this.mimikyuFuryTimer - dt);
    }
    if (this.weavileStealthTimer > 0) {
      this.weavileStealthTimer = Math.max(0, this.weavileStealthTimer - dt);
    }
    if (this.volcaronaDanceTimer > 0) {
      this.volcaronaDanceTimer = Math.max(0, this.volcaronaDanceTimer - dt);
      if (this.volcaronaDanceTimer <= 0) this.volcaronaDanceStacks = 0;
    }
    if (this.baxcaliburVulnTimer > 0) {
      this.baxcaliburVulnTimer = Math.max(0, this.baxcaliburVulnTimer - dt);
    }
    if (this.caterpieCocoonTimer > 0) {
      this.caterpieCocoonTimer = Math.max(0, this.caterpieCocoonTimer - dt);
      this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.16 * dt);
    }
    if (this.snorlaxSleepTimer > 0) {
      this.snorlaxSleepTimer = Math.max(0, this.snorlaxSleepTimer - dt);
      this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.2 * dt);
    }
    if (this.getEffectiveStarter().id === 'kingambit') {
      const downedAllies = Array.from(this.remotePlayers.values()).filter((a) => a.downed).length;
      this.kingambitFallenBonus = Math.max(this.kingambitFallenBonus, downedAllies);
    }
    if (this.zigzagStepsLeft > 0) {
      this.zigzagStepTimer -= dt;
      if (this.zigzagStepTimer <= 0) {
        this.zigzagStepsLeft -= 1;
        this.zigzagStepTimer = 0.22;
        const stepAngle =
          this.zigzagAngle + (this.zigzagStepsLeft % 2 === 0 ? 0.55 : -0.55);
        const zigSpeed = 760;
        this.dashVx = Math.cos(stepAngle) * zigSpeed;
        this.dashVy = Math.sin(stepAngle) * zigSpeed;
        this.dashActiveTimer = 0.18;
        this.hurtInvuln = Math.max(this.hurtInvuln, 0.24);
        soundEngine.playDash();
        const zigDmg = Math.round(this.getEffectiveStarter().baseDamage * 1.45 * this.getDamageMultiplier());
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const d = Math.hypot(e.x - this.px, e.y - this.py);
          if (d <= 115 + e.archetype.radius) {
            const roll = this.rollCrit(zigDmg);
            this.damageEnemy(e, roll.damage, '#D97706', Math.cos(stepAngle) * 140, Math.sin(stepAngle) * 140, roll.isCrit, true, true, 'normal');
            if (Math.random() < 0.5) {
              this.pickups.push({
                id: this.nextId++,
                kind: 'coin',
                x: e.x + (Math.random() - 0.5) * 16,
                y: e.y + (Math.random() - 0.5) * 16,
                value: 2,
                bobPhase: Math.random() * 6,
                magnetized: false,
                age: 0,
              });
            } else {
              this.pickups.push({
                id: this.nextId++,
                kind: 'berry',
                x: e.x + (Math.random() - 0.5) * 16,
                y: e.y + (Math.random() - 0.5) * 16,
                value: 14,
                bobPhase: Math.random() * 6,
                magnetized: false,
                age: 0,
                maxAge: 10,
              });
            }
          }
        }
      }
    }
    if (this.salamenceFlightTimer > 0) {
      this.salamenceFlightTimer = Math.max(0, this.salamenceFlightTimer - dt);
      this.px += this.salamenceFlightVx * dt;
      this.py += this.salamenceFlightVy * dt;
      this.salamenceMeteorAccum += dt;
      if (this.salamenceMeteorAccum >= 0.18) {
        this.salamenceMeteorAccum = 0;
        const mDmg = Math.round(this.getEffectiveStarter().baseDamage * 1.9 * this.getDamageMultiplier());
        this.meteors.push({
          x: this.px + (Math.random() - 0.5) * 38,
          y: this.py + (Math.random() - 0.5) * 38,
          radius: 64,
          delay: 0.25,
          maxDelay: 0.25,
          damage: mDmg,
        });
        this.groundPatches.push({
          x: this.px,
          y: this.py,
          radius: 46,
          life: 2.2,
          maxLife: 2.2,
          kind: 'fire',
          damagePerSec: Math.max(8, Math.round(mDmg * 0.32)),
          tickAccum: 0,
        });
      }
      this.dashGhosts.push({ x: this.px, y: this.py, dirRow: this.dirRow, alpha: 0.7 });
    }
    if (this.dragapultBarrageTimer > 0) {
      this.dragapultBarrageTimer = Math.max(0, this.dragapultBarrageTimer - dt);
      this.dragapultFireAccum += dt;
      if (this.dragapultDreepyLeft > 0 && this.dragapultFireAccum >= 0.16) {
        this.dragapultFireAccum = 0;
        this.dragapultDreepyLeft -= 1;
        const a = this.aimAngle + (Math.random() - 0.5) * 0.55;
        const dDmg = Math.round(this.getEffectiveStarter().baseDamage * 1.3 * this.getDamageMultiplier());
        this.projectiles.push({
          id: this.nextId++,
          kind: 'dragon',
          x: this.px + Math.cos(a) * 14,
          y: this.py + Math.sin(a) * 14,
          vx: Math.cos(a) * 460,
          vy: Math.sin(a) * 460,
          radius: 10,
          damage: dDmg,
          pierce: 1,
          life: 1.2,
          maxLife: 1.2,
          color: '#2DD4BF',
          hitIds: new Set(),
          knockback: 75,
          splashRadius: 48,
          chainCount: 0,
          homing: true,
          spinAngle: a,
          specialCritType: 'ghost',
          attackType: 'ghost',
        });
        soundEngine.playAttack('ghost');
      }
    }
    if (this.garchompBurrowTimer > 0) {
      this.garchompBurrowTimer = Math.max(0, this.garchompBurrowTimer - dt);
      if (this.garchompBurrowTimer <= 0) {
        const fissureR = 165;
        const fDmg = Math.round(this.getEffectiveStarter().baseDamage * 3.1 * this.getDamageMultiplier());
        this.activeSupers.push({
          kind: 'area_burst',
          x: this.px,
          y: this.py,
          radius: fissureR,
          life: 0.55,
          maxLife: 0.55,
          color: 'rgba(217, 119, 6, 0.42)',
          secondaryColor: '#F59E0B',
          theme: 'fissure',
        });
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - this.px;
          const dy = e.y - this.py;
          const d = Math.hypot(dx, dy) || 1;
          if (d <= fissureR + e.archetype.radius) {
            const roll = this.rollCrit(fDmg);
            this.damageEnemy(e, roll.damage, '#F59E0B', (dx / d) * 260, (dy / d) * 260, roll.isCrit, true, true, 'ground');
            if (e.hp > 0) this.applyStatusToEnemy(e, 'psn', 3.5, Math.max(7, Math.round(fDmg * 0.16)));
          }
        }
        this.triggerShake(8.5, 0.28);
        soundEngine.playAttack('ground');
      }
    }
    if (this.baxcaliburRushTimer > 0) {
      this.baxcaliburRushTimer = Math.max(0, this.baxcaliburRushTimer - dt);
      this.px += this.baxcaliburRushVx * dt;
      this.py += this.baxcaliburRushVy * dt;
      this.dashGhosts.push({ x: this.px, y: this.py, dirRow: this.dirRow, alpha: 0.78 });
      const rushDmg = Math.round(this.getEffectiveStarter().baseDamage * 3.4 * this.getDamageMultiplier());
      for (const e of this.enemies) {
        if (e.hp <= 0 || this.baxcaliburRushHitIds.has(e.id)) continue;
        if (Math.hypot(e.x - this.px, e.y - this.py) <= 46 + e.archetype.radius) {
          this.baxcaliburRushHitIds.add(e.id);
          const roll = this.rollCrit(rushDmg);
          this.damageEnemy(e, roll.damage, '#7DD3FC', this.baxcaliburRushVx * 0.3, this.baxcaliburRushVy * 0.3, roll.isCrit, true, true, 'ice');
          if (e.hp > 0) e.slowTimer = Math.max(e.slowTimer, 2.5);
        }
      }
      if (this.baxcaliburRushTimer <= 0) {
        this.baxcaliburVulnTimer = 1.0;
        this.addDamageNumber(this.px, this.py - 34, 'VULNERÁVEL 1s!', '#FDA4AF', 1.04);
      }
    }
    // Update ground patches (Salamence fire, Baxcalibur ice, Wooper mud puddles)
    for (let pi = this.groundPatches.length - 1; pi >= 0; pi--) {
      const gp = this.groundPatches[pi];
      gp.life -= dt;
      gp.tickAccum += dt;
      if (gp.tickAccum >= 0.35) {
        gp.tickAccum = 0;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - gp.x, e.y - gp.y) <= gp.radius + e.archetype.radius) {
            if (gp.kind === 'fire' && gp.damagePerSec > 0) {
              this.damageEnemy(e, Math.max(3, Math.round(gp.damagePerSec * 0.35)), '#FB923C', 0, 0, false, false, true, 'fire');
            } else if (gp.kind === 'ice') {
              e.slowTimer = Math.max(e.slowTimer, 0.9);
            } else if (gp.kind === 'mud') {
              e.slowTimer = Math.max(e.slowTimer, 0.85);
            }
          }
        }
      }
      if (gp.life <= 0) {
        this.groundPatches.splice(pi, 1);
      }
    }

    const isImmobilized =
      this.caterpieCocoonTimer > 0 || this.snorlaxSleepTimer > 0 || this.playerSleepTimer > 0;
    if (
      this.isPlayerSwooping() ||
      this.isPlayerZoruaDashing() ||
      this.salamenceFlightTimer > 0 ||
      this.baxcaliburRushTimer > 0
    ) {
      // Flight / mega-dash trajectory is controlled directly by updateSuperEffects / timers
      this.walkAnimTime += dt * 3.4;
    } else if (isImmobilized) {
      this.walkAnimTime += dt * 0.15;
    } else if (this.dashActiveTimer > 0) {
      this.dashActiveTimer = Math.max(0, this.dashActiveTimer - dt);
      this.px += this.dashVx * dt;
      this.py += this.dashVy * dt;
      this.dashGhosts.push({ x: this.px, y: this.py, dirRow: this.dirRow, alpha: 0.65 });
      this.dashTrailAccum += dt;
      const dashStep = this.reducedMotion ? 0.065 : 0.036;
      if (this.dashTrailAccum >= dashStep) {
        this.dashTrailAccum = 0;
        this.spawnDashTrailParticle(this.px, this.py, this.dashVx, this.dashVy);
      }
      this.walkAnimTime += dt * 2.2;
    } else if (moveMag > 0.08 && !this.pvpEliminated && !this.isPvpIntermission()) {
      let effMoveX = moveX;
      let effMoveY = moveY;
      if (this.playerConfuseTimer > 0) {
        const sway = Math.sin(this.ambientTime * 5.8) * 0.44;
        const cs = Math.cos(sway);
        const sn = Math.sin(sway);
        effMoveX = moveX * cs - moveY * sn;
        effMoveY = moveX * sn + moveY * cs;
      }
      const speed = this.getMoveSpeed() * (this.coopDowned ? 0.25 : 1);
      this.px += effMoveX * speed * dt;
      this.py += effMoveY * speed * dt;
      this.facingX = effMoveX;
      this.facingY = effMoveY;
      this.dirRow = spriteCollab.directionFromVector(effMoveX, effMoveY);
      this.walkAnimTime += dt * (this.coopDowned ? 0.35 : 0.9 + moveMag * 0.45);
      if (!this.coopDowned && this.garchompBurrowTimer <= 0) {
        this.walkDustAccum += dt * (0.72 + moveMag * 0.58);
        const dustInterval = this.reducedMotion ? 0.26 : 0.145;
        if (this.walkDustAccum >= dustInterval) {
          this.walkDustAccum = 0;
          this.spawnFootstepDust(this.px, this.py + 12, effMoveX, effMoveY, 1.0);
        }
      }
    } else {
      this.walkDustAccum = 0.08;
      this.walkAnimTime += dt * 0.35;
    }

    // Subtle heavy footsteps for marching bosses in the dungeon
    this.bossDustAccum += dt;
    if (this.bossDustAccum >= (this.reducedMotion ? 0.46 : 0.26)) {
      this.bossDustAccum = 0;
      if (this.particles.length < MAX_PARTICLES * 0.68) {
        for (let i = 0; i < this.enemies.length; i++) {
          const b = this.enemies[i];
          if (!b.archetype.isBoss || b.hp <= 0 || b.pvpPlayerId) continue;
          if (Math.hypot(b.x - this.px, b.y - this.py) > 540) continue;
          const bdx = this.px - b.x;
          const bdy = this.py - b.y;
          const bLen = Math.hypot(bdx, bdy) || 1;
          this.spawnFootstepDust(
            b.x,
            b.y + b.archetype.radius * 0.65,
            bdx / bLen,
            bdy / bLen,
            b.archetype.isMegaBoss ? 1.55 : 1.28
          );
          break;
        }
      }
    }

    if (
      !this.isPlayerSwooping() &&
      !this.isPlayerZoruaDashing() &&
      this.salamenceFlightTimer <= 0 &&
      this.dragapultBarrageTimer <= 0 &&
      this.garchompBurrowTimer <= 0 &&
      this.baxcaliburRushTimer <= 0
    ) {
      const playerResolved = resolveCircleAgainstObstacles(this.px, this.py, 15, this.obstacles);
      this.px = playerResolved.x;
      this.py = playerResolved.y;
    }

    const clampedPlayer = this.clampToPlayableBounds(this.px, this.py, 34);
    this.px = clampedPlayer.x;
    this.py = clampedPlayer.y;

    if (this.gameMode === 'story') {
      this.updateStoryTerrainInteractions(dt);
    }

    this.camX += (this.px - this.camX) * Math.min(1, dt * 8);
    this.camY += (this.py - this.camY) * Math.min(1, dt * 8);

    // Update continuous aim direction (Desktop Mouse Aim OR Mobile Right Attack Joystick)
    if (this.mouseAimActive) {
      const aimWorldX =
        this.camX + (this.mouseScreenX - this.viewWidth * 0.5) / this.cameraZoom;
      const aimWorldY =
        this.camY + (this.mouseScreenY - this.viewHeight * 0.5) / this.cameraZoom;
      const adx = aimWorldX - this.px;
      const ady = aimWorldY - this.py;
      if (Math.hypot(adx, ady) > 4) {
        this.aimAngle = Math.atan2(ady, adx);
      }
      // Orient Pokémon toward cursor while firing or standing ready to aim
      if (this.dashActiveTimer <= 0 && (this.isMouseFiring || moveMag <= 0.08)) {
        const ax = Math.cos(this.aimAngle);
        const ay = Math.sin(this.aimAngle);
        this.dirRow = spriteCollab.directionFromVector(ax, ay);
        if (moveMag <= 0.08) {
          this.facingX = ax;
          this.facingY = ay;
        }
      }
    } else if (this.touchMode && this.aimJoyPointerId !== null) {
      if (this.aimJoyMag > 0.14) {
        this.aimAngle = Math.atan2(this.aimJoyVecY, this.aimJoyVecX);
      } else {
        // Quick-aim tap/hold on center of right joystick (Brawl Stars style)
        const nearest = this.findNearestEnemy(480);
        this.aimAngle = nearest
          ? Math.atan2(nearest.y - this.py, nearest.x - this.px)
          : Math.atan2(this.facingY, this.facingX);
      }
      if (this.dashActiveTimer <= 0) {
        const ax = Math.cos(this.aimAngle);
        const ay = Math.sin(this.aimAngle);
        this.dirRow = spriteCollab.directionFromVector(ax, ay);
        if (moveMag <= 0.08) {
          this.facingX = ax;
          this.facingY = ay;
        }
      }
    }

    if (!this.coopDowned && !this.pvpEliminated && !this.isPvpIntermission()) {
      if (this.starter.id === 'ditto') {
        if (!this.dittoTransformId) {
          this.superCharge = 100;
          this.superReadyNotified = true;
        } else {
          this.dittoTransformTimer = Math.max(0, this.dittoTransformTimer - dt);
          if (this.dittoTransformTimer <= 0) {
            this.revertDittoTransform();
          } else {
            this.addSuperCharge(dt * (this.gameMode === 'pvp' ? 1.8 : 2.2));
          }
        }
      } else {
        this.addSuperCharge(dt * (this.gameMode === 'pvp' ? 1.8 : 2.2));
      }
    }
    if (this.gameMode !== 'pvp') {
      this.updateWaveDirector(dt);
    }
    if (!this.coopDowned && !this.pvpEliminated && !this.isPvpIntermission()) {
      this.updateAutoMoves(dt);
    }
    this.updateSuperEffects(dt);
    this.updateBossSupers(dt);
    this.updateProjectiles(dt);
    this.updateEnemyProjectiles(dt);
    this.updateMeteors(dt);
    this.updateArenaHazards(dt);
    this.updateEnemies(dt);
    this.updatePickups(dt);
    this.updateEffects(dt);
    if (this.coopRoom) {
      this.updateCoopRuntime(dt);
    }

    if (this.hp <= 0) {
      this.hp = 0;
      if (this.gameMode === 'pvp') {
        this.triggerLocalPvpElimination();
      } else if (this.coopRoom) {
        if (!this.coopDowned) {
          this.coopDowned = true;
          this.coopReviveProgress = 0;
          this.clearPlayerStatuses();
          this.spawnRing(this.px, this.py, '#FB7185', 46);
          this.addDamageNumber(this.px, this.py - 34, 'CAÍDO! Aguarde resgate!', '#FB7185', 1.18);
          this.emitHud(true);
        }
        const anyRemoteAlive = Array.from(this.remotePlayers.values()).some((a) => !a.downed);
        if (!anyRemoteAlive && (this.coopIsHost || this.remotePlayers.size === 0)) {
          arenaCoopClient.sendMatchOver('defeat');
          this.finishRun('defeat');
          return;
        }
      } else {
        this.finishRun('defeat');
        return;
      }
    }

    if (this.gameMode === 'skill_tree') {
      if (this.skillTreeSpeedSurgeTimer > 0) {
        this.skillTreeSpeedSurgeTimer = Math.max(0, this.skillTreeSpeedSurgeTimer - dt);
      }
      if (this.skillTreeBonuses.barrierRatio > 0 && this.hp > 0) {
        this.skillTreeBarrierCooldown -= dt;
        if (this.skillTreeBarrierCooldown <= 0) {
          this.skillTreeBarrierCooldown = 18;
          const targetArmor = Math.max(
            12,
            Math.round(this.maxHp * this.skillTreeBonuses.barrierRatio)
          );
          if (this.playerArmorHp < targetArmor) {
            this.playerArmorMaxHp = Math.max(this.playerArmorMaxHp, targetArmor);
            this.playerArmorHp = targetArmor;
            this.spawnRing(this.px, this.py, '#34D399', 46);
            this.addDamageNumber(this.px, this.py - 34, `+${targetArmor} BARREIRA!`, '#34D399', 1.05);
            soundEngine.playHealBerry();
            this.emitHud(true);
          }
        }
      }
    }

    const maxDungeonWave = this.getCurrentModeMaxWave();
    if (
      (this.gameMode === 'dungeon' || this.gameMode === 'skill_tree') &&
      this.wave >= maxDungeonWave &&
      this.bossSpawnedForWave >= maxDungeonWave &&
      !this.enemies.some((e) => e.archetype.isBoss && e.hp > 0)
    ) {
      this.pendingBossRewards.length = 0;
      this.finishRun('victory');
      return;
    }

    if (this.state === 'PLAYING' && this.pendingBossRewards.length > 0) {
      this.openNextBossReward();
      return;
    }

    if (this.state === 'PLAYING' && this.pendingSkillTreeOpenReason !== null) {
      const reason = this.pendingSkillTreeOpenReason;
      this.pendingSkillTreeOpenReason = null;
      this.openSkillTree(reason);
      return;
    }

    this.hudEmitAccum += dt;
    const hudInterval =
      this.gameMode === 'dungeon' || this.gameMode === 'skill_tree' ? 0.095 : 0.055;
    if (this.hudEmitAccum >= hudInterval) {
      this.hudEmitAccum = 0;
      this.emitHud(false);
    }
  }

  private hasActiveMegaBoss(): boolean {
    return this.enemies.some((e) => e.archetype.isMegaBoss && e.hp > 0);
  }

  private clearAllEnemiesForMegaBoss(): void {
    const vanishFxStep = Math.max(1, Math.ceil(this.enemies.length / 22));
    for (let i = 0; i < this.enemies.length; i++) {
      if (i % vanishFxStep !== 0) continue;
      const old = this.enemies[i];
      this.spawnBurst(old.x, old.y, '#34D399', 5);
      this.pushParticle({
        x: old.x,
        y: old.y,
        vx: (Math.random() - 0.5) * 40,
        vy: -55 - Math.random() * 40,
        size: 5,
        life: 0.45,
        maxLife: 0.45,
        color: '#FEF08A',
        shape: 'star',
      });
    }
    this.enemies.length = 0;
    this.enemyProjectiles.length = 0;
    this.triggerShake(11, 0.45);
    this.spawnRing(this.px, this.py, '#FACC15', 145);
    this.spawnRing(this.px, this.py, '#10B981', 215);
  }

  private computeArenaWaveTarget(wave: number): number {
    if (this.coopRoom) {
      const coopMult = this.coopPlayerCount >= 3 ? 1.95 : 1.55;
      if (wave % 5 === 0) {
        const helpers = Math.min(18, Math.round((2 + Math.floor(wave / 5) * 2) * coopMult));
        return helpers + 1;
      }
      return Math.min(58, Math.round((7 + wave * 2) * coopMult));
    }
    if (wave % 5 === 0) {
      const helpers = Math.min(8, 2 + Math.floor(wave / 5) * 2);
      return helpers + 1;
    }
    return Math.min(28, 7 + wave * 2);
  }

  private openArenaWaveUpgradeModal(): void {
    if (this.arenaUpgradePending || this.state !== 'PLAYING') return;
    this.arenaUpgradePending = true;
    this.enemyProjectiles.length = 0;
    this.arenaHazards.length = 0;

    if (this.wave >= MAX_GAME_WAVE) {
      if (this.coopRoom && this.coopIsHost) {
        arenaCoopClient.sendMatchOver('victory');
      }
      this.finishRun('victory');
      return;
    }

    if (this.coopDowned) {
      this.coopDowned = false;
      this.coopReviveProgress = 0;
      this.hp = Math.max(1, Math.round(this.maxHp * 0.6));
    }

    const currentCap = this.getArenaCurrentCap();
    const allMaxed = ARENA_UPGRADES.every(
      (spec) => (this.arenaUpgradeLevels[spec.id] ?? 0) >= currentCap
    );
    if (allMaxed) {
      this.triggerArenaEvolution();
      const nextCap = this.getArenaCurrentCap();
      const evoZone = `Evoluiu para ${this.activeDisplayName}! Atributos até Nv.${nextCap}`;
      if (this.coopRoom) {
        this.coopPendingBannerZone = evoZone;
        this.coopWaitingWaveAdvance = true;
        this.arenaUpgradePending = false;
        arenaCoopClient.sendWaveUpgradeDone();
        this.emitHud(true);
        return;
      }
      this.advanceToNextArenaWave(evoZone);
      return;
    }

    this.state = 'WAVE_UPGRADE';
    this.clearScreenShake();
    this.joyPointerId = null;
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.aimJoyPointerId = null;
    this.aimJoyVecX = 0;
    this.aimJoyVecY = 0;
    this.aimJoyMag = 0;
    this.isMouseFiring = false;
    this.keys.clear();
    soundEngine.playWaveClear();

    const choices: ArenaUpgradeChoice[] = ARENA_UPGRADES.map((spec) => {
      const cur = Math.min(currentCap, this.arenaUpgradeLevels[spec.id] ?? 0);
      const isMaxed = cur >= currentCap;
      return {
        id: spec.id,
        title: spec.name,
        statLabel: spec.statLabel,
        subtitle: isMaxed
          ? `Limite Atual (${cur}/${currentCap}) · ${spec.bonusSummary(cur)}`
          : `Nv. ${cur}/${currentCap} → ${cur + 1}/${currentCap} (${spec.bonusSummary(cur + 1)})`,
        description: isMaxed
          ? `Maximize os outros atributos até Nv. ${currentCap} para evoluir e liberar mais melhorias!`
          : spec.description,
        currentLevel: cur,
        nextLevel: isMaxed ? cur : cur + 1,
        maxLevel: currentCap,
        isMaxed,
        accentColor: spec.accentColor,
        itemIcon: spec.itemIcon,
      };
    });

    this.callbacks.onArenaUpgradeReady({
      completedWave: this.wave,
      nextWave: this.wave + 1,
      isBossWaveCleared: this.wave % 5 === 0,
      choices,
    });
    this.emitHud(true);
  }

  private updateWaveDirector(dt: number): void {
    if (this.gameMode === 'story') {
      this.updateStoryDirector(dt);
      return;
    }

    if (this.gameMode === 'arena') {
      // Periodic Oran Berry drops inside the sunlit clearing
      this.arenaBerrySpawnTimer -= dt;
      if (this.arenaBerrySpawnTimer <= 0) {
        this.arenaBerrySpawnTimer = Math.max(
          5.5,
          11.5 - this.arenaUpgradeLevels.health_drops * 1.15
        );
        const activeBerries = this.pickups.filter((p) => p.kind === 'berry').length;
        const maxFloorBerries = 3 + Math.min(2, Math.floor(this.arenaUpgradeLevels.health_drops / 2));
        if (activeBerries < maxFloorBerries) {
          const a = Math.random() * Math.PI * 2;
          const r = 48 + Math.random() * (this.worldHalf - 125);
          this.spawnPickupClear(
            'berry',
            Math.cos(a) * r,
            Math.sin(a) * r,
            this.getArenaBerryHeal(),
            Math.random() * Math.PI * 2,
            this.getArenaBerryDuration()
          );
          this.spawnRing(Math.cos(a) * r, Math.sin(a) * r, '#60A5FA', 22);
        }
      }

      // In Co-op Arena, only the Host spawns enemies and drives wave completion
      if (this.coopRoom && (!this.coopIsHost || this.coopWaitingWaveAdvance)) {
        return;
      }

      if (this.wave % 5 === 0 && !this.arenaWaveBossSpawned) {
        this.arenaWaveBossSpawned = true;
        this.arenaWaveSpawned++;
        this.spawnArenaBossForWave(this.wave);
      }

      if (this.arenaWaveSpawned < this.arenaWaveTarget) {
        const maxConcurrent = this.coopRoom
          ? Math.min(40, (this.coopPlayerCount >= 3 ? 16 : 12) + this.wave * 2)
          : Math.min(18, 7 + this.wave);
        const baseInterval = Math.max(0.36, 1.0 - this.wave * 0.035);
        const spawnInterval = this.coopRoom ? Math.max(0.24, baseInterval * 0.7) : baseInterval;
        this.spawnAccum += dt;
        if (this.spawnAccum >= spawnInterval && this.enemies.length < maxConcurrent) {
          this.spawnAccum = 0;
          const batch = this.coopRoom
            ? this.wave >= 4
              ? 3
              : 2
            : this.wave >= 6
              ? 2
              : 1;
          for (let b = 0; b < batch; b++) {
            if (
              this.arenaWaveSpawned < this.arenaWaveTarget &&
              this.enemies.length < maxConcurrent
            ) {
              this.spawnRegularEnemy(false);
              this.arenaWaveSpawned++;
            }
          }
        }
      }

      if (
        this.arenaWaveSpawned >= this.arenaWaveTarget &&
        this.enemies.length === 0 &&
        !this.arenaUpgradePending &&
        this.pendingBossRewards.length === 0
      ) {
        if (this.coopRoom) {
          if (this.wave >= MAX_GAME_WAVE) {
            arenaCoopClient.sendMatchOver('victory');
            this.finishRun('victory');
            return;
          }
          this.coopWaitingWaveAdvance = true;
          arenaCoopClient.sendWaveCleared(this.wave, this.wave + 1, this.wave % 5 === 0);
        } else {
          this.openArenaWaveUpgradeModal();
        }
      }
      return;
    }

    const megaBossActive = this.hasActiveMegaBoss();
    const maxModeWave = this.getCurrentModeMaxWave();

    if (
      this.wave >= maxModeWave &&
      this.bossSpawnedForWave >= maxModeWave &&
      !this.enemies.some((e) => e.archetype.isBoss && e.hp > 0)
    ) {
      this.finishRun('victory');
      return;
    }

    // Advance active Dungeon wave fade-out / fade-in screen transition smoothly
    if (this.waveTransition) {
      const wt = this.waveTransition;
      wt.timer += dt;
      if (wt.phase === 'fade_out' && wt.timer >= wt.fadeOutDur) {
        this.commitDungeonWaveAdvance(wt.targetWave, maxModeWave, wt.zoneChanged);
        wt.phase = 'fade_in';
        wt.timer = 0;
      } else if (wt.phase === 'fade_in' && wt.timer >= wt.fadeInDur) {
        this.waveTransition = null;
      }
    }

    // Pause wave timer while a Mega Boss showdown or wave transition fade-out is underway (cap at MAX_DUNGEON_WAVE = 250)
    if (
      !megaBossActive &&
      this.wave < maxModeWave &&
      this.waveTransition?.phase !== 'fade_out'
    ) {
      this.waveTimer += dt;
      if (this.waveTimer >= WAVE_DURATION_SEC) {
        const nextWave = Math.min(maxModeWave, this.wave + 1);
        const currZone = getZoneForWave(this.wave);
        const nextZone = getZoneForWave(nextWave);
        const zoneChanged = currZone.name !== nextZone.name;
        const isFinalWave = nextWave === maxModeWave;
        const isMegaWave = (nextWave > 0 && nextWave % 30 === 0) || isFinalWave;

        this.waveTimer = WAVE_DURATION_SEC;
        this.waveTransition = {
          phase: 'fade_out',
          timer: 0,
          fadeOutDur: this.reducedMotion ? 0.16 : zoneChanged || isMegaWave ? 0.36 : 0.24,
          fadeInDur: this.reducedMotion ? 0.2 : zoneChanged || isMegaWave ? 0.48 : 0.32,
          peakAlpha: this.reducedMotion
            ? zoneChanged
              ? 0.56
              : 0.34
            : zoneChanged || isMegaWave
              ? 0.94
              : 0.58,
          targetWave: nextWave,
          zoneChanged,
          groutColor: nextZone.grout,
          accentColor: nextZone.accent,
        };
      }
    }

    // Do not spawn any regular enemies while a Mega Boss owns the arena or during fade-out
    if (this.hasActiveMegaBoss() || this.waveTransition?.phase === 'fade_out') {
      return;
    }

    const maxEnemies = Math.min(72, 14 + this.wave * 6);
    const spawnInterval = Math.max(0.32, 1.38 - this.wave * 0.09);
    this.spawnAccum += dt;

    if (this.spawnAccum >= spawnInterval && this.enemies.length < maxEnemies) {
      this.spawnAccum = 0;
      const packSize = this.wave >= 5 ? 2 : 1;
      for (let i = 0; i < packSize; i++) {
        if (this.enemies.length < maxEnemies) {
          this.spawnRegularEnemy(false);
        }
      }
    }
  }

  private commitDungeonWaveAdvance(
    nextWave: number,
    maxModeWave: number,
    zoneChanged: boolean
  ): void {
    this.waveTimer = 0;
    this.wave = nextWave;
    const zone = getZoneForWave(this.wave);
    const isFinalWave = this.wave === maxModeWave;

    // Brief grace invulnerability at the peak of the fade so wave transitions are always fair
    this.hurtInvuln = Math.max(this.hurtInvuln, zoneChanged ? 0.85 : 0.45);

    if ((this.wave % 3 === 0 || isFinalWave) && this.bossSpawnedForWave !== this.wave) {
      this.bossSpawnedForWave = this.wave;
      const isMegaWave = (this.wave > 0 && this.wave % 30 === 0) || isFinalWave;
      if (isMegaWave) {
        this.waveTimer = 0;
        this.clearAllEnemiesForMegaBoss();
      }
      const bosses = this.spawnBossesForWave(this.wave);
      const names = bosses.map((b) => b.archetype.name);
      const bannerTitle =
        names.length > 1
          ? `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`
          : names[0];
      this.callbacks.onWaveBanner(this.wave, zone.name, bannerTitle, isMegaWave);
    } else {
      this.callbacks.onWaveBanner(this.wave, zone.name);
    }
    this.emitHud(true);
  }

  private updateStoryDirector(dt: number): void {
    const chapter = this.getStoryChapter();

    // Periodic Oran Berry drops so Story runs feel fair & exploratory
    this.storyBerryTimer -= dt;
    if (this.storyBerryTimer <= 0) {
      this.storyBerryTimer = 11.5;
      const activeBerries = this.pickups.filter((p) => p.kind === 'berry').length;
      if (activeBerries < 2) {
        const a = Math.random() * Math.PI * 2;
        const r = 120 + Math.random() * 240;
        const clamped = this.clampToPlayableBounds(
          this.px + Math.cos(a) * r,
          this.py + Math.sin(a) * r,
          70
        );
        this.spawnPickupClear('berry', clamped.x, clamped.y, 32, Math.random() * Math.PI * 2, 35);
      }
    }

    if (this.storyPhase === 'find_pokeball') {
      // Light scouting enemies along the trail before the Pokéball is opened
      this.spawnAccum += dt;
      if (this.spawnAccum >= 2.8 && this.enemies.length < 6) {
        this.spawnAccum = 0;
        this.spawnStoryEnemy(false);
      }
      if (this.storyPokeballPos) {
        const dx = this.px - this.storyPokeballPos.x;
        const dy = this.py - this.storyPokeballPos.y;
        if (dx * dx + dy * dy <= 58 * 58) {
          soundEngine.playWaveClear();
          this.spawnRing(this.storyPokeballPos.x, this.storyPokeballPos.y, '#FACC15', 70);
          this.spawnBurst(this.storyPokeballPos.x, this.storyPokeballPos.y, '#FEF08A', 20);
          this.storyPokeballPos = null;
          this.storyNextActionAfterDialogue = 'pokeball_choice';
          if (this.callbacks.onStoryDialogue && chapter.pokeballFoundDialogue?.length) {
            this.state = 'STORY_DIALOGUE';
            this.callbacks.onStoryDialogue({
              chapterNumber: chapter.chapterNumber,
              totalChapters: STORY_CHAPTERS.length,
              chapterTitle: chapter.title,
              mapName: chapter.mapName,
              accentColor: chapter.accentColor,
              lines: chapter.pokeballFoundDialogue,
            });
          } else {
            this.state = 'STORY_POKEBALL_CHOICE';
            this.callbacks.onStoryPokeballChoice?.();
          }
          this.emitHud(true);
        }
      }
      return;
    }

    if (this.storyPhase === 'combat') {
      if (this.storyKillsInChapter >= chapter.killsToSpawnBoss) {
        this.storyPhase = 'boss';
        const boss = this.spawnStoryBoss(chapter);
        this.callbacks.onWaveBanner(
          chapter.chapterNumber,
          chapter.mapName,
          boss.archetype.name,
          chapter.chapterNumber === STORY_CHAPTERS.length
        );
        if (this.callbacks.onStoryDialogue && chapter.bossIntroDialogue.length > 0) {
          this.storyNextActionAfterDialogue = 'play';
          this.state = 'STORY_DIALOGUE';
          this.callbacks.onStoryDialogue({
            chapterNumber: chapter.chapterNumber,
            totalChapters: STORY_CHAPTERS.length,
            chapterTitle: chapter.title,
            mapName: chapter.mapName,
            accentColor: chapter.accentColor,
            lines: chapter.bossIntroDialogue,
          });
        }
        this.emitHud(true);
        return;
      }

      const maxConcurrent = Math.min(18, 7 + Math.floor(this.storyChapterIndex * 0.6));
      const spawnInterval = Math.max(0.65, 1.45 - this.storyChapterIndex * 0.04);
      this.spawnAccum += dt;
      if (this.spawnAccum >= spawnInterval && this.enemies.length < maxConcurrent) {
        this.spawnAccum = 0;
        const pack = this.storyChapterIndex >= 4 ? 2 : 1;
        for (let i = 0; i < pack; i++) {
          if (this.enemies.length < maxConcurrent) {
            this.spawnStoryEnemy(false);
          }
        }
      }
      return;
    }

    if (this.storyPhase === 'boss') {
      const hasLivingBoss = this.enemies.some((e) => e.archetype.isBoss && e.hp > 0);
      if (!hasLivingBoss) {
        this.coinsRun += chapter.rewardCoins;
        this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.45));
        this.addDamageNumber(
          this.px,
          this.py - 42,
          `+${chapter.rewardCoins} moedas!`,
          '#FDE047',
          1.2
        );

        const isFinalChapter = this.storyChapterIndex >= STORY_CHAPTERS.length - 1;
        if (isFinalChapter) {
          this.storyPhase = 'victory';
          this.storyNextActionAfterDialogue = 'victory';
          if (this.callbacks.onStoryDialogue && chapter.chapterClearDialogue.length > 0) {
            this.state = 'STORY_DIALOGUE';
            this.callbacks.onStoryDialogue({
              chapterNumber: chapter.chapterNumber,
              totalChapters: STORY_CHAPTERS.length,
              chapterTitle: chapter.title,
              mapName: chapter.mapName,
              accentColor: chapter.accentColor,
              lines: chapter.chapterClearDialogue,
            });
          } else {
            this.finishRun('victory');
          }
        } else {
          this.storyPhase = 'portal';
          this.storyPortalPos = { ...chapter.portalPos };
          this.spawnRing(chapter.portalPos.x, chapter.portalPos.y, '#C084FC', 90);
          this.spawnRing(chapter.portalPos.x, chapter.portalPos.y, '#FDE047', 58);
          if (this.callbacks.onStoryDialogue && chapter.chapterClearDialogue.length > 0) {
            this.storyNextActionAfterDialogue = 'play';
            this.state = 'STORY_DIALOGUE';
            this.callbacks.onStoryDialogue({
              chapterNumber: chapter.chapterNumber,
              totalChapters: STORY_CHAPTERS.length,
              chapterTitle: chapter.title,
              mapName: chapter.mapName,
              accentColor: chapter.accentColor,
              lines: chapter.chapterClearDialogue,
            });
          }
        }
        this.emitHud(true);
      }
      return;
    }

    if (this.storyPhase === 'portal' && this.storyPortalPos) {
      const dx = this.px - this.storyPortalPos.x;
      const dy = this.py - this.storyPortalPos.y;
      if (dx * dx + dy * dy <= 58 * 58) {
        soundEngine.playWaveClear();
        this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.5));
        this.setupStoryChapter(this.storyChapterIndex + 1, false);
        this.emitHud(true);
      }
    }
  }

  private updateStoryTerrainInteractions(dt: number): void {
    const chapter = this.getStoryChapter();
    if (this.storyTerrainCalloutCooldown > 0) {
      this.storyTerrainCalloutCooldown = Math.max(0, this.storyTerrainCalloutCooldown - dt);
    }

    const playerType = this.getEffectiveStarter().pokemonType;
    const sample = sampleStoryTerrainAt(
      chapter.mapName,
      this.px,
      this.py,
      this.ambientTime,
      this.reducedMotion
    );
    const prevEffect = this.activeStoryTerrainEffect;
    const nextEffect = sample ? evaluateStoryTerrainInteraction(sample, playerType) : null;
    this.activeStoryTerrainEffect = nextEffect;

    const badgeChanged =
      prevEffect?.terrain !== nextEffect?.terrain ||
      prevEffect?.hudBadge !== nextEffect?.hudBadge;

    if (badgeChanged) {
      if (nextEffect) {
        // Short 0.18s edge-graze grace before first hazard tick
        this.storyTerrainTickAccum = 0.44;
        this.storyTerrainVfxAccum = 0;
        if (nextEffect.entryCallout && this.storyTerrainCalloutCooldown <= 0) {
          const calloutColor =
            nextEffect.hudTone === 'danger'
              ? '#FCA5A5'
              : nextEffect.hudTone === 'boost'
                ? '#6EE7B7'
                : nextEffect.hudTone === 'immune'
                  ? '#7DD3FC'
                  : '#CBD5E1';
          this.addDamageNumber(
            this.px,
            this.py - 38,
            nextEffect.entryCallout,
            calloutColor,
            nextEffect.outcome === 'hazard_super' ? 1.15 : 1.02
          );
          this.storyTerrainCalloutCooldown = 1.6;
        }
      } else {
        this.storyTerrainTickAccum = 0;
        this.storyTerrainVfxAccum = 0;
      }
      this.emitHud(true);
    }

    if (nextEffect && this.hp > 0) {
      // Passive affinity regen & super charge when type matches terrain positively
      if (nextEffect.healPctPerSec > 0 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * nextEffect.healPctPerSec * dt);
      }
      if (nextEffect.superChargePerSec > 0) {
        this.addSuperCharge(nextEffect.superChargePerSec * dt);
      }

      // Ambient terrain-contact particles under the player's feet
      this.storyTerrainVfxAccum += dt;
      const vfxInterval = this.reducedMotion ? 0.34 : 0.16;
      if (this.storyTerrainVfxAccum >= vfxInterval) {
        this.storyTerrainVfxAccum = 0;
        const isFireInWater = nextEffect.terrain === 'water' && playerType === 'fire';
        this.pushParticle({
          x: this.px + (Math.random() - 0.5) * 22,
          y: this.py + 8 + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 26,
          vy: isFireInWater ? -42 - Math.random() * 24 : -22 - Math.random() * 20,
          gravity: nextEffect.particleShape === 'bubble' ? -12 : -8,
          size: isFireInWater ? 5.5 + Math.random() * 3.5 : 3.5 + Math.random() * 2.5,
          life: 0.32 + Math.random() * 0.18,
          maxLife: 0.5,
          color: isFireInWater ? '#F8FAFC' : nextEffect.particleColor,
          shape: isFireInWater ? 'dust' : nextEffect.particleShape,
        });
      }

      // Elemental terrain hazard damage ticks (dash/flight/dive allows skillful crossing)
      const isInvulnerableToFloor =
        this.dashActiveTimer > 0 ||
        this.isPlayerShadowDiving() ||
        this.isPlayerSwooping() ||
        this.isPlayerZoruaDashing() ||
        this.isPlayerGacha2Invulnerable() ||
        this.salamenceFlightTimer > 0 ||
        this.garchompBurrowTimer > 0 ||
        this.giratinaVanishTimer > 0;

      if (nextEffect.damagePct > 0 && !isInvulnerableToFloor) {
        this.storyTerrainTickAccum += dt;
        if (this.storyTerrainTickAccum >= 0.62) {
          this.storyTerrainTickAccum -= 0.62;
          const diffMult = this.getActiveDifficultyConfig().enemyDamageMult;
          const rawDmg = Math.max(
            nextEffect.minDamage,
            Math.round(this.maxHp * nextEffect.damagePct * diffMult)
          );
          const armorRes = this.absorbDamageWithArmor(rawDmg);
          const isSuper = nextEffect.outcome === 'hazard_super';
          const isFireInWater = nextEffect.terrain === 'water' && playerType === 'fire';

          if (armorRes.remaining > 0) {
            this.hp = Math.max(0, this.hp - armorRes.remaining);
            this.triggerDamageScreenFeedback(armorRes.remaining, isSuper, !isSuper);
            const label = `${nextEffect.damagePrefix} -${armorRes.remaining}`.trim();
            const txtColor = isSuper
              ? '#FB7185'
              : nextEffect.terrain === 'lava'
                ? '#FB923C'
                : nextEffect.terrain === 'water'
                  ? '#7DD3FC'
                  : nextEffect.terrain === 'thorns'
                    ? '#BEF264'
                    : nextEffect.accentColor;
            this.addDamageNumber(
              this.px,
              this.py - 32,
              label,
              txtColor,
              isSuper ? 1.18 : 1.04
            );
          } else {
            this.addDamageNumber(
              this.px,
              this.py - 32,
              `-${armorRes.absorbed} ARMADURA`,
              '#CBD5E1',
              0.96
            );
          }

          this.playerHitFlash = Math.max(this.playerHitFlash, 0.18);
          this.spawnTerrainHazardDamageVfx(
            this.px,
            this.py,
            nextEffect.terrain,
            isSuper,
            isFireInWater,
            1
          );
          soundEngine.playPlayerHurt();

          if (
            nextEffect.statusChance &&
            this.hp > 0 &&
            Math.random() < nextEffect.statusChance.chance
          ) {
            const st = nextEffect.statusChance.status;
            if (st === 'brn') {
              this.applyBurnToPlayer(3.2, Math.max(3, Math.round(rawDmg * 0.28)));
            } else if (st === 'psn') {
              this.applyPoisonToPlayer(3.8, Math.max(3, Math.round(rawDmg * 0.25)));
            } else if (st === 'par') {
              this.applyParalyzeToPlayer(2.6);
            } else if (st === 'frz') {
              this.applyFreezeToPlayer(0.95);
            }
          }
          this.emitHud(true);
        }
      }
    }

    // Story Mode enemies also react to environmental scenario hazards (water, lava, thorns, acid, etc.)
    this.storyTerrainEnemyTickAccum += dt;
    if (this.storyTerrainEnemyTickAccum >= 0.85) {
      this.storyTerrainEnemyTickAccum -= 0.85;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.hp <= 0) continue;
        const eSample = sampleStoryTerrainAt(
          chapter.mapName,
          e.x,
          e.y,
          this.ambientTime,
          this.reducedMotion
        );
        if (!eSample) continue;
        const eEff = evaluateStoryTerrainInteraction(eSample, e.archetype.pokemonType);
        if (eEff.damagePct <= 0) continue;

        const bossScale = e.archetype.isBoss ? 0.35 : 0.52;
        const hazardDmg = Math.max(
          eEff.minDamage > 0 ? Math.round(eEff.minDamage * 0.7) : 4,
          Math.round(e.maxHp * eEff.damagePct * bossScale)
        );
        const isSuper = eEff.outcome === 'hazard_super';
        const isFireInWater = eEff.terrain === 'water' && e.archetype.pokemonType === 'fire';
        this.damageEnemy(
          e,
          hazardDmg,
          eEff.accentColor,
          0,
          0,
          false,
          false,
          false,
          undefined
        );
        this.spawnTerrainHazardDamageVfx(
          e.x,
          e.y,
          eEff.terrain,
          isSuper,
          isFireInWater,
          e.archetype.isBoss ? 1.15 : 0.82
        );
      }
    }
  }

  /**
   * Spawns high-clarity elemental particle bursts when any Pokémon takes damage
   * from touching a scenario hazard (water, lava, thorns, crystals, ice, acid, electricity, etc.).
   */
  private spawnTerrainHazardDamageVfx(
    x: number,
    y: number,
    terrain: StoryTerrainKind,
    isSuper: boolean,
    isFireInWater = false,
    scale = 1
  ): void {
    const mult = (this.reducedMotion ? 0.5 : 1) * scale;
    const burstScale = isSuper ? 1.3 : 1.0;

    if (terrain === 'water') {
      // Expanding concentric turquoise water splash ring
      this.spawnRing(x, y + 6, '#38BDF8', (isSuper ? 56 : 44) * scale);
      if (isFireInWater) {
        this.spawnRing(x, y + 4, '#F8FAFC', 36 * scale);
      }
      // Arching turquoise & sky-blue water splash droplets
      const dropCount = Math.max(5, Math.round(11 * mult * burstScale));
      for (let i = 0; i < dropCount; i++) {
        const a = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
        const spd = (75 + Math.random() * 115) * scale;
        const life = 0.36 + Math.random() * 0.22;
        this.pushParticle(
          {
            x: x + (Math.random() - 0.5) * 14,
            y: y + 6 + (Math.random() - 0.5) * 6,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 30,
            gravity: 310,
            drag: 1.4,
            size: (3.2 + Math.random() * 3.0) * scale,
            life,
            maxLife: life,
            color: i % 3 === 0 ? '#E0F2FE' : i % 2 === 0 ? '#22D3EE' : '#38BDF8',
            shape: 'bubble',
          },
          true
        );
      }
      // Billowing white steam puffs (especially dramatic for Fire Pokémon sizzling in water!)
      const steamCount = Math.max(3, Math.round((isFireInWater ? 9 : 4) * mult));
      for (let i = 0; i < steamCount; i++) {
        const life = 0.44 + Math.random() * 0.28;
        this.pushParticle(
          {
            x: x + (Math.random() - 0.5) * 20,
            y: y + 2 + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 34,
            vy: -(44 + Math.random() * 48) * scale,
            gravity: -28,
            drag: 2.2,
            size: (6.5 + Math.random() * 5.0) * scale,
            growRate: 10,
            life,
            maxLife: life,
            color: i % 2 === 0 ? '#F8FAFC' : '#BAE6FD',
            shape: 'dust',
          },
          true
        );
      }
      return;
    }

    if (terrain === 'lava') {
      // Scorching molten shock ring + white-hot inner flash ring
      this.spawnRing(x, y + 5, '#F97316', (isSuper ? 60 : 48) * scale);
      this.spawnRing(x, y + 5, '#FEF08A', 30 * scale);
      // Rising tongues of flame
      const flameCount = Math.max(4, Math.round(9 * mult * burstScale));
      for (let i = 0; i < flameCount; i++) {
        const life = 0.34 + Math.random() * 0.24;
        this.pushParticle(
          {
            x: x + (Math.random() - 0.5) * 22,
            y: y + 6 + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 58,
            vy: -(55 + Math.random() * 72) * scale,
            gravity: -35,
            drag: 1.8,
            size: (5.2 + Math.random() * 4.2) * scale,
            life,
            maxLife: life,
            color: i % 3 === 0 ? '#FEF08A' : i % 2 === 0 ? '#FB923C' : '#EF4444',
            shape: 'flame',
          },
          true
        );
      }
      // Blazing molten ember spark streaks bursting outward
      const emberCount = Math.max(4, Math.round(9 * mult * burstScale));
      for (let i = 0; i < emberCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (105 + Math.random() * 140) * scale;
        const life = 0.28 + Math.random() * 0.22;
        this.pushParticle(
          {
            x: x + (Math.random() - 0.5) * 12,
            y: y + 2,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 36,
            gravity: 210,
            drag: 2.1,
            size: (2.8 + Math.random() * 2.2) * scale,
            life,
            maxLife: life,
            color: i % 2 === 0 ? '#FDE047' : '#F97316',
            shape: 'spark_streak',
          },
          true
        );
      }
      // Dark volcanic smoke / ash puffs
      const smokeCount = Math.max(2, Math.round(4 * mult));
      for (let i = 0; i < smokeCount; i++) {
        const life = 0.48 + Math.random() * 0.26;
        this.pushParticle({
          x: x + (Math.random() - 0.5) * 18,
          y: y - 2,
          vx: (Math.random() - 0.5) * 26,
          vy: -(32 + Math.random() * 30),
          gravity: -18,
          size: (6 + Math.random() * 4) * scale,
          growRate: 9,
          life,
          maxLife: life,
          color: '#57372B',
          shape: 'dust',
        });
      }
      return;
    }

    if (terrain === 'thorns') {
      // Sharp crimson-lime prickle shock ring
      this.spawnRing(x, y + 4, '#FB7185', (isSuper ? 54 : 42) * scale);
      this.spawnRing(x, y + 4, '#84CC16', 28 * scale);
      // Flying jagged thorn splinters & snapped vine chips
      const shardCount = Math.max(5, Math.round(10 * mult * burstScale));
      for (let i = 0; i < shardCount; i++) {
        const a = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
        const spd = (95 + Math.random() * 130) * scale;
        const life = 0.34 + Math.random() * 0.22;
        this.pushParticle(
          {
            x: x + Math.cos(a) * 6,
            y: y + Math.sin(a) * 6,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 28,
            gravity: 260,
            drag: 2.0,
            angle: a,
            spin: (Math.random() - 0.5) * 14,
            size: (4.4 + Math.random() * 3.0) * scale,
            life,
            maxLife: life,
            color: i % 3 === 0 ? '#FB7185' : i % 2 === 0 ? '#84CC16' : '#22C55E',
            outline: '#14532D',
            shape: 'shard',
          },
          true
        );
      }
      // Crisp thorn-prick impact streaks
      const streakCount = Math.max(3, Math.round(6 * mult * burstScale));
      for (let i = 0; i < streakCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (120 + Math.random() * 110) * scale;
        const life = 0.2 + Math.random() * 0.14;
        this.pushParticle(
          {
            x,
            y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            drag: 3.2,
            size: (2.6 + Math.random() * 1.8) * scale,
            life,
            maxLife: life,
            color: i % 2 === 0 ? '#FDA4AF' : '#FEF08A',
            shape: 'spark_streak',
          },
          true
        );
      }
      return;
    }

    if (terrain === 'ice' || terrain === 'crystal') {
      const primary = terrain === 'ice' ? '#7DD3FC' : '#38BDF8';
      const secondary = terrain === 'ice' ? '#FFFFFF' : '#E879F9';
      this.spawnRing(x, y + 4, primary, (isSuper ? 54 : 42) * scale);
      const count = Math.max(5, Math.round(10 * mult * burstScale));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const spd = (88 + Math.random() * 120) * scale;
        const life = 0.34 + Math.random() * 0.22;
        this.pushParticle(
          {
            x: x + Math.cos(a) * 5,
            y: y + Math.sin(a) * 5,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 20,
            gravity: 190,
            angle: a,
            spin: (Math.random() - 0.5) * 12,
            size: (4.2 + Math.random() * 3.0) * scale,
            life,
            maxLife: life,
            color: i % 2 === 0 ? primary : secondary,
            shape: i % 3 === 0 ? 'shard' : 'ice_shard',
          },
          true
        );
      }
      return;
    }

    if (terrain === 'poison') {
      this.spawnRing(x, y + 5, '#A3E635', (isSuper ? 54 : 44) * scale);
      const count = Math.max(5, Math.round(11 * mult * burstScale));
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (42 + Math.random() * 75) * scale;
        const life = 0.38 + Math.random() * 0.26;
        this.pushParticle(
          {
            x: x + (Math.random() - 0.5) * 18,
            y: y + 6 + (Math.random() - 0.5) * 8,
            vx: Math.cos(a) * spd,
            vy: -(38 + Math.random() * 54) * scale,
            gravity: -16,
            size: (4.2 + Math.random() * 3.4) * scale,
            life,
            maxLife: life,
            color: i % 2 === 0 ? '#A3E635' : '#C084FC',
            shape: 'bubble',
          },
          true
        );
      }
      return;
    }

    if (terrain === 'electric') {
      this.spawnRing(x, y + 4, '#FACC15', (isSuper ? 56 : 44) * scale);
      const count = Math.max(5, Math.round(10 * mult * burstScale));
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (105 + Math.random() * 140) * scale;
        const life = 0.22 + Math.random() * 0.16;
        this.pushParticle(
          {
            x: x + (Math.random() - 0.5) * 14,
            y: y + (Math.random() - 0.5) * 14,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            drag: 3.4,
            size: (4.2 + Math.random() * 2.6) * scale,
            life,
            maxLife: life,
            color: i % 3 === 0 ? '#38BDF8' : '#FEF08A',
            shape: i % 2 === 0 ? 'zap' : 'spark_streak',
          },
          true
        );
      }
      return;
    }

    // Spore, sand, ghost, wind, dragon, psychic hazards
    const colorMap: Record<StoryTerrainKind, [string, string]> = {
      water: ['#38BDF8', '#E0F2FE'],
      lava: ['#F97316', '#FEF08A'],
      thorns: ['#84CC16', '#FB7185'],
      ice: ['#7DD3FC', '#FFFFFF'],
      crystal: ['#38BDF8', '#E879F9'],
      poison: ['#A3E635', '#C084FC'],
      electric: ['#FACC15', '#38BDF8'],
      spore: ['#F472B6', '#2DD4BF'],
      sand: ['#F59E0B', '#FDE68A'],
      ghost: ['#C084FC', '#818CF8'],
      wind: ['#7DD3FC', '#FFFFFF'],
      dragon: ['#A78BFA', '#FBBF24'],
      psychic: ['#E879F9', '#FDE047'],
    };
    const [c1, c2] = colorMap[terrain];
    this.spawnRing(x, y + 4, c1, (isSuper ? 52 : 40) * scale);
    const count = Math.max(4, Math.round(9 * mult * burstScale));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = (75 + Math.random() * 110) * scale;
      const life = 0.34 + Math.random() * 0.22;
      this.pushParticle(
        {
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 18,
          drag: 2.2,
          size: (4.0 + Math.random() * 2.8) * scale,
          life,
          maxLife: life,
          color: i % 2 === 0 ? c1 : c2,
          shape: terrain === 'sand' || terrain === 'wind' ? 'dust' : 'star',
        },
        true
      );
    }
  }

  private spawnStoryEnemy(initialRing: boolean): void {
    const chapter = this.getStoryChapter();
    const poolIds =
      this.storyPhase === 'find_pokeball' && chapter.patrolEnemyPool?.length
        ? chapter.patrolEnemyPool
        : chapter.enemyPool;
    const pickedId = poolIds[Math.floor(Math.random() * poolIds.length)];
    const archetype =
      getStoryEnemyById(pickedId) ??
      ENEMY_ARCHETYPES.find((e) => e.id === pickedId) ??
      ENEMY_ARCHETYPES[0];

    let x: number;
    let y: number;
    if (this.storyPhase === 'find_pokeball' && initialRing && chapter.pokeballPos) {
      // Place scouts along the golden trail between spawn and the Pokéball
      const t = 0.35 + Math.random() * 0.5;
      const midX = chapter.playerSpawn.x + (chapter.pokeballPos.x - chapter.playerSpawn.x) * t;
      const midY = chapter.playerSpawn.y + (chapter.pokeballPos.y - chapter.playerSpawn.y) * t;
      const raw = this.clampToPlayableBounds(
        midX + (Math.random() - 0.5) * 220,
        midY + (Math.random() - 0.5) * 220,
        64
      );
      const cleared = resolveCircleAgainstObstacles(raw.x, raw.y, archetype.radius + 6, this.obstacles);
      x = cleared.x;
      y = cleared.y;
    } else {
      const angle = Math.random() * Math.PI * 2;
      const dist = initialRing ? 280 + Math.random() * 140 : 340 + Math.random() * 160;
      const raw = this.clampToPlayableBounds(
        this.px + Math.cos(angle) * dist,
        this.py + Math.sin(angle) * dist,
        64
      );
      const cleared = resolveCircleAgainstObstacles(raw.x, raw.y, archetype.radius + 6, this.obstacles);
      x = cleared.x;
      y = cleared.y;
    }

    const hpScale = 0.85 + this.storyChapterIndex * 0.16;
    const maxHp = Math.max(
      1,
      Math.round(archetype.baseHp * hpScale * this.getActiveDifficultyConfig().enemyHpMult)
    );
    this.encounteredDex.add(archetype.dexId);
    spriteCollab.getSheet(archetype.dexId, Boolean(archetype.isShiny), archetype.pokeApiSpriteId);
    this.enemies.push({
      id: this.nextId++,
      archetype,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      dirRow: 0,
      animTime: Math.random() * 4,
      hitFlashTimer: 0,
      slowTimer: 0,
      burnTimer: 0,
      burnTickAccum: 0,
      burnDps: 0,
      paralyzeTimer: 0,
      paralyzeStunTimer: 0,
      paralyzeNextJolt: 0,
      freezeTimer: 0,
      poisonTimer: 0,
      poisonTickAccum: 0,
      poisonDps: 0,
      sleepTimer: 0,
      confuseTimer: 0,
      confusePhase: Math.random() * Math.PI * 2,
      statusVfxAccum: Math.random() * 0.12,
      shootTimer: 2.3 + Math.random() * 1.4,
      telegraphTimer: 0,
      fuseTimer: 0,
      fuseMax: 0,
      knockVx: 0,
      knockVy: 0,
      attackCycle: 0,
    });
  }

  private spawnStoryBoss(chapter: StoryChapterDef): EnemyEntity {
    const baseArch =
      getStoryBossById(chapter.bossId) ??
      BOSS_ARCHETYPES.find((b) => b.id === chapter.bossId) ??
      BOSS_ARCHETYPES[0];
    const isFinalBoss = chapter.chapterNumber === STORY_CHAPTERS.length;
    const archetype: EnemyArchetype = isFinalBoss
      ? { ...baseArch, isMegaBoss: true }
      : baseArch;

    const rawPos = this.clampToPlayableBounds(
      chapter.portalPos.x,
      chapter.portalPos.y + 90,
      82
    );
    const cleared = resolveCircleAgainstObstacles(
      rawPos.x,
      rawPos.y,
      archetype.radius + 10,
      this.obstacles
    );
    const maxHp = Math.max(
      1,
      Math.round(
        archetype.baseHp * chapter.bossHpMult * this.getActiveDifficultyConfig().enemyHpMult
      )
    );
    this.encounteredDex.add(archetype.dexId);
    spriteCollab.getSheet(archetype.dexId, Boolean(archetype.isShiny), archetype.pokeApiSpriteId);

    const boss: EnemyEntity = {
      id: this.nextId++,
      archetype,
      x: cleared.x,
      y: cleared.y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      dirRow: 0,
      animTime: 0,
      hitFlashTimer: 0,
      slowTimer: 0,
      burnTimer: 0,
      burnTickAccum: 0,
      burnDps: 0,
      paralyzeTimer: 0,
      paralyzeStunTimer: 0,
      paralyzeNextJolt: 0,
      freezeTimer: 0,
      poisonTimer: 0,
      poisonTickAccum: 0,
      poisonDps: 0,
      sleepTimer: 0,
      confuseTimer: 0,
      confusePhase: 0,
      statusVfxAccum: 0,
      shootTimer: 2.0,
      telegraphTimer: 0,
      fuseTimer: 0,
      fuseMax: 0,
      knockVx: 0,
      knockVy: 0,
      attackCycle: 0,
    };
    this.enemies.push(boss);
    this.spawnRing(boss.x, boss.y, archetype.fallbackColor, 110);
    this.triggerShake(8, 0.28);
    soundEngine.playBossSpawn();
    return boss;
  }

  private spawnRegularEnemy(initialRing: boolean): void {
    const eligible = ENEMY_ARCHETYPES.filter((e) => e.minWave <= this.wave);
    let pool = eligible;
    if (eligible.length > 14 && this.wave >= 20 && Math.random() < 0.78) {
      pool = eligible.slice(Math.floor(eligible.length * 0.42));
    }
    const archetype =
      pool[Math.floor(Math.pow(Math.random(), 0.62) * pool.length)] ?? ENEMY_ARCHETYPES[0];

    const angle = Math.random() * Math.PI * 2;
    let x: number;
    let y: number;
    if (this.gameMode === 'arena') {
      const dist = initialRing ? 220 + Math.random() * 145 : 280 + Math.random() * 130;
      const arenaSpawn = this.clampToPlayableBounds(
        this.px + Math.cos(angle) * dist,
        this.py + Math.sin(angle) * dist,
        42
      );
      x = arenaSpawn.x;
      y = arenaSpawn.y;
      // Guarantee enemy never spawns directly on top of player inside the rounded arena
      const pdx = x - this.px;
      const pdy = y - this.py;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist < 175) {
        const opp = Math.atan2(this.py, this.px) + Math.PI + (Math.random() - 0.5) * 0.9;
        const oppSpawn = this.clampToPlayableBounds(Math.cos(opp) * 340, Math.sin(opp) * 340, 42);
        x = oppSpawn.x;
        y = oppSpawn.y;
      }
    } else {
      const minDist = initialRing ? 220 : Math.max(this.viewWidth, this.viewHeight) * 0.56 + 48;
      const dist = minDist + Math.random() * 110;
      const rawSpawn = this.clampToPlayableBounds(
        this.px + Math.cos(angle) * dist,
        this.py + Math.sin(angle) * dist,
        46
      );
      const spawnClear = resolveCircleAgainstObstacles(
        rawSpawn.x,
        rawSpawn.y,
        archetype.radius + 6,
        this.obstacles
      );
      const finalSpawn = this.clampToPlayableBounds(spawnClear.x, spawnClear.y, 46);
      x = finalSpawn.x;
      y = finalSpawn.y;
    }

    const hpScale = 1 + (this.wave - 1) * 0.24;
    const dungeonHpMult =
      this.gameMode === 'dungeon' ? 2 : this.gameMode === 'skill_tree' ? 1.25 : 1;
    const maxHp = Math.max(
      1,
      Math.round(
        archetype.baseHp *
          hpScale *
          dungeonHpMult *
          this.getActiveDifficultyConfig().enemyHpMult
      )
    );

    this.encounteredDex.add(archetype.dexId);
    this.enemies.push({
      id: this.nextId++,
      archetype,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      dirRow: 0,
      animTime: Math.random() * 4,
      hitFlashTimer: 0,
      slowTimer: 0,
      burnTimer: 0,
      burnTickAccum: 0,
      burnDps: 0,
      paralyzeTimer: 0,
      paralyzeStunTimer: 0,
      paralyzeNextJolt: 0,
      freezeTimer: 0,
      poisonTimer: 0,
      poisonTickAccum: 0,
      poisonDps: 0,
      sleepTimer: 0,
      confuseTimer: 0,
      confusePhase: Math.random() * Math.PI * 2,
      statusVfxAccum: Math.random() * 0.12,
      shootTimer: 2.2 + Math.random() * 1.4,
      telegraphTimer: 0,
      fuseTimer: 0,
      fuseMax: 0,
      knockVx: 0,
      knockVy: 0,
      attackCycle: 0,
    });
  }

  private spawnBossesForWave(wave: number): EnemyEntity[] {
    const maxModeWave = this.getCurrentModeMaxWave();
    const isFinalWave = wave >= maxModeWave;
    const isMegaWave = (wave > 0 && wave % 30 === 0) || isFinalWave;
    const pastMegaWaves = Math.floor(Math.max(0, wave - 1) / 30);
    const encounterNum = Math.max(0, Math.floor(wave / 3) - 1 - pastMegaWaves);

    let megaIds: string[] = ['mega_rayquaza_shiny_boss'];
    if (wave === 60) megaIds = ['arceus_boss'];
    else if (wave === 90) megaIds = ['deoxys_boss'];
    else if (wave === 120) megaIds = ['koraidon_boss', 'miraidon_boss'];
    else if (wave === 150) megaIds = ['eternatus_boss'];
    else if (wave === 180) megaIds = ['calyrex_boss'];
    else if (wave === 210) megaIds = ['hoopa_boss'];
    else if (wave === 240) megaIds = ['zygarde_omega_boss'];
    else if (wave >= MAX_DUNGEON_WAVE) megaIds = ['arceus_omega_boss'];

    const encounterIds = isMegaWave
      ? megaIds
      : BOSS_ENCOUNTERS[encounterNum % BOSS_ENCOUNTERS.length] ?? ['gengar_boss'];
    const loopTier = isMegaWave
      ? wave > maxModeWave
        ? Math.max(0, Math.floor(wave / 30) - 1)
        : 0
      : Math.floor(encounterNum / BOSS_ENCOUNTERS.length);

    // Gracefully balance individual boss HP when facing duo or trio legendary encounters
    const countHpFactor =
      encounterIds.length >= 3 ? 0.68 : encounterIds.length === 2 ? 0.78 : 1;
    const baseAngle = isMegaWave ? -Math.PI * 0.5 : Math.random() * Math.PI * 2;
    const spawned: EnemyEntity[] = [];

    for (let i = 0; i < encounterIds.length; i++) {
      const targetId = encounterIds[i];
      const archetype =
        BOSS_ARCHETYPES.find((b) => b.id === targetId) ?? BOSS_ARCHETYPES[0];

      const angle = baseAngle + (i * Math.PI * 2) / encounterIds.length;
      const dist = archetype.isMegaBoss
        ? Math.min(this.viewWidth, this.viewHeight) * 0.34 + 78
        : Math.min(this.viewWidth, this.viewHeight) * 0.55 + 68 + i * 18;
      const rawBossPos = this.clampToPlayableBounds(
        this.px + Math.cos(angle) * dist,
        this.py + Math.sin(angle) * dist,
        72
      );
      const bossClear = resolveCircleAgainstObstacles(
        rawBossPos.x,
        rawBossPos.y,
        archetype.radius + 8,
        this.obstacles
      );
      const finalBossPos = this.clampToPlayableBounds(bossClear.x, bossClear.y, 72);
      const x = finalBossPos.x;
      const y = finalBossPos.y;

      const waveBonus = archetype.isMegaBoss
        ? 1
        : 1 + Math.max(0, wave - archetype.minWave) * 0.05;
      const coopBossHpMult = this.coopRoom ? 2 : 1;
      const dungeonHpMult =
        this.gameMode === 'dungeon' ? 2 : this.gameMode === 'skill_tree' ? 1.25 : 1;
      const maxHp = Math.max(
        1,
        Math.round(
          archetype.baseHp *
            countHpFactor *
            waveBonus *
            (1 + loopTier * 0.85) *
            coopBossHpMult *
            dungeonHpMult *
            this.getActiveDifficultyConfig().enemyHpMult
        )
      );
      this.encounteredDex.add(archetype.dexId);

      const boss: EnemyEntity = {
        id: this.nextId++,
        archetype,
        x,
        y,
        vx: 0,
        vy: 0,
        hp: maxHp,
        maxHp,
        dirRow: 0,
        animTime: i * 0.7,
        hitFlashTimer: 0,
        slowTimer: 0,
        burnTimer: 0,
        burnTickAccum: 0,
        burnDps: 0,
        paralyzeTimer: 0,
        paralyzeStunTimer: 0,
        paralyzeNextJolt: 0,
        freezeTimer: 0,
        poisonTimer: 0,
        poisonTickAccum: 0,
        poisonDps: 0,
        sleepTimer: 0,
        confuseTimer: 0,
        confusePhase: Math.random() * Math.PI * 2,
        statusVfxAccum: 0,
        shootTimer: archetype.isMegaBoss ? 1.8 : 2.1 + i * 0.65,
        telegraphTimer: 0,
        fuseTimer: 0,
        fuseMax: 0,
        knockVx: 0,
        knockVy: 0,
        attackCycle: 0,
      };
      this.enemies.push(boss);
      this.spawnRing(x, y, archetype.fallbackColor, archetype.isMegaBoss ? 110 : 48);
      if (archetype.isMegaBoss) {
        this.spawnRing(x, y, '#10B981', 165);
        this.spawnBurst(x, y, '#FACC15', 24);
        this.spawnBurst(x, y, '#34D399', 18);
        this.addDamageNumber(x, y - archetype.radius - 16, '★ MEGA CHEFE ★', '#FEF08A', 1.38);
      }
      spawned.push(boss);
    }

    soundEngine.playBossSpawn();
    return spawned;
  }

  private spawnArenaBossForWave(wave: number): { bannerName: string; isMega: boolean } {
    const bossIndex = Math.max(0, Math.floor(wave / 5) - 1);
    const rot = ARENA_BOSS_ROTATION[bossIndex % ARENA_BOSS_ROTATION.length];
    const loopTier = Math.floor(bossIndex / ARENA_BOSS_ROTATION.length);
    const archetype =
      BOSS_ARCHETYPES.find((b) => b.id === rot.bossId) ?? BOSS_ARCHETYPES[0];

    const oppAngle = Math.atan2(-this.py, -this.px);
    const arenaBossPos = this.clampToPlayableBounds(
      Math.cos(oppAngle) * 265,
      Math.sin(oppAngle) * 265,
      70
    );
    const x = arenaBossPos.x;
    const y = arenaBossPos.y;

    const tierScale = 1 + bossIndex * 0.35 + loopTier * 0.9;
    const effectiveBase =
      wave >= 35 && !archetype.isMegaBoss
        ? Math.max(archetype.baseHp, 2600 + (bossIndex - 6) * 450)
        : archetype.baseHp;
    // Arena Co-op doubles Boss & Mega Boss HP (2×) for 2-3 player teams
    const coopBossHpMult = this.coopRoom ? 2 : 1;
    const maxHp = Math.max(
      1,
      Math.round(
        effectiveBase *
          0.92 *
          tierScale *
          2 *
          coopBossHpMult *
          this.getActiveDifficultyConfig().enemyHpMult
      )
    );
    this.encounteredDex.add(archetype.dexId);

    const boss: EnemyEntity = {
      id: this.nextId++,
      archetype,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      dirRow: 0,
      animTime: 0,
      hitFlashTimer: 0,
      slowTimer: 0,
      burnTimer: 0,
      burnTickAccum: 0,
      burnDps: 0,
      paralyzeTimer: 0,
      paralyzeStunTimer: 0,
      paralyzeNextJolt: 0,
      freezeTimer: 0,
      poisonTimer: 0,
      poisonTickAccum: 0,
      poisonDps: 0,
      sleepTimer: 0,
      confuseTimer: 0,
      confusePhase: Math.random() * Math.PI * 2,
      statusVfxAccum: 0,
      shootTimer: 1.5,
      telegraphTimer: 0,
      fuseTimer: 0,
      fuseMax: 0,
      knockVx: 0,
      knockVy: 0,
      attackCycle: 0,
      isArenaBoss: true,
      arenaDashDelay: 0,
      arenaDashTimer: 0,
      arenaDashVx: 0,
      arenaDashVy: 0,
    };

    this.enemies.push(boss);
    this.spawnRing(x, y, archetype.fallbackColor, 76);
    this.spawnBurst(x, y, archetype.fallbackColor, 18);
    this.addDamageNumber(
      x,
      y - archetype.radius - 14,
      this.coopRoom
        ? archetype.isMegaBoss
          ? '★ MEGA CHEFE CO-OP (2× HP) ★'
          : '★ CHEFE CO-OP (2× HP) ★'
        : '★ CHEFE DA ARENA ★',
      '#FEF08A',
      1.28
    );
    soundEngine.playBossSpawn();

    return {
      bannerName: `${archetype.name}${this.coopRoom ? ' (2× HP)' : ''} · ${rot.mechanicTitle}`,
      isMega: Boolean(archetype.isMegaBoss),
    };
  }

  private findNearestEnemy(maxRange = 540, fromX = this.px, fromY = this.py, exclude?: Set<number>): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestDist = maxRange;
    for (const e of this.enemies) {
      if (exclude && exclude.has(e.id)) continue;
      const d = Math.hypot(e.x - fromX, e.y - fromY);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private updateAutoMoves(dt: number): void {
    const dmgMult = this.getDamageMultiplier();
    const cdMult = this.getCooldownMultiplier();

    this.primaryTimer = Math.max(0, this.primaryTimer - dt);
    // Desktop: hold Left Mouse Button toward cursor.
    // Mobile: hold/drag Right Attack Joystick (Brawl Stars dual-stick).
    const shouldFirePrimary = this.mouseAimActive
      ? this.isMouseFiring
      : this.aimJoyPointerId !== null;

    const effStarter = this.getEffectiveStarter();
    if (
      shouldFirePrimary &&
      this.primaryTimer <= 0 &&
      !this.isNormalDitto() &&
      !this.isPlayerShadowDiving() &&
      !this.isPlayerSwooping() &&
      !this.isPlayerZoruaDashing() &&
      !(effStarter.id === 'cubone' && this.hasActiveCuboneBoomerang())
    ) {
      if (this.gameMode === 'pvp') {
        if (this.pvpAmmo >= 1 && this.pvpStunTimer <= 0) {
          this.pvpAmmo = Math.max(0, this.pvpAmmo - 1);
          this.pvpOutOfCombatTimer = 0;
          this.primaryTimer = PVP_BURST_CADENCE_SEC;
          this.fireStarterPrimary(1, dmgMult);
          this.coopStateDirty = true;
        }
      } else {
        const lvl = this.moveLevels.primary;
        const cdScale = Math.max(0.55, 1 - (lvl - 1) * 0.1);
        this.primaryTimer = Math.max(0.18, effStarter.attackCooldown * cdScale * cdMult);
        this.fireStarterPrimary(lvl, dmgMult);
        if (this.coopRoom) {
          this.coopStateDirty = true;
        }
      }
    }

    if (this.moveLevels.will_o_wisp > 0) {
      const lvl = this.moveLevels.will_o_wisp;
      this.wispAngle += (dt * (2.6 + lvl * 0.32)) / cdMult;
      const count = 1 + lvl;
      const orbitR = 72 + lvl * 8;
      const wispDmg = Math.round((15 + lvl * 6) * dmgMult);

      for (const [eid, t] of this.wispTickCooldown.entries()) {
        if (t - dt <= 0) this.wispTickCooldown.delete(eid);
        else this.wispTickCooldown.set(eid, t - dt);
      }

      for (let i = 0; i < count; i++) {
        const a = this.wispAngle + (i * Math.PI * 2) / count;
        const wx = this.px + Math.cos(a) * orbitR;
        const wy = this.py + Math.sin(a) * orbitR;
        for (const e of this.enemies) {
          if (this.wispTickCooldown.has(e.id)) continue;
          if (Math.hypot(e.x - wx, e.y - wy) < e.archetype.radius + 14) {
            this.wispTickCooldown.set(e.id, Math.max(0.18, 0.42 * cdMult));
            const roll = this.rollCrit(wispDmg);
            this.damageEnemy(
              e,
              roll.damage,
              roll.isCrit ? '#FEF08A' : '#FB923C',
              (e.x - this.px) * 0.5,
              (e.y - this.py) * 0.5,
              roll.isCrit,
              false,
              true,
              'fire'
            );
            if (roll.isCrit || Math.random() < 0.5) {
              this.applyStatusToEnemy(e, 'brn', 4.4, Math.max(7, Math.round(wispDmg * 0.35)));
            }
          }
        }
      }
    }

    if (this.moveLevels.thunderbolt > 0 && this.starter.id === 'pikachu') {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0 && this.enemies.length > 0) {
        const lvl = this.moveLevels.thunderbolt;
        this.thunderTimer = Math.max(0.55, (2.35 - lvl * 0.24) * cdMult);
        const strikes = 1 + Math.floor(lvl / 2);
        const strikeDmg = Math.round((34 + lvl * 14) * dmgMult);

        const nearby = this.enemies.filter((e) => Math.hypot(e.x - this.px, e.y - this.py) < 340);
        for (let i = 0; i < strikes && nearby.length > 0; i++) {
          const pick = nearby[Math.floor(Math.random() * nearby.length)];
          this.pushParticle(
            {
              x: pick.x,
              y: pick.y - 160,
              tx: pick.x,
              ty: pick.y,
              vx: 0,
              vy: 0,
              size: 3.5,
              life: 0.22,
              maxLife: 0.22,
              color: '#FDE047',
              shape: 'bolt',
            },
            true
          );
          this.spawnRing(pick.x, pick.y, '#FACC15', 32);
          if (this.coopRoom) {
            arenaCoopClient.sendPlayerFx({
              kind: 'bolt',
              x: Math.round(pick.x),
              y: Math.round(pick.y - 160),
              tx: Math.round(pick.x),
              ty: Math.round(pick.y),
              color: '#FDE047',
              radius: 32,
            });
          }
          for (const e of this.enemies) {
            if (Math.hypot(e.x - pick.x, e.y - pick.y) < 52) {
              const roll = this.rollCrit(strikeDmg);
              this.damageEnemy(
                e,
                roll.damage,
                roll.isCrit ? '#FEF08A' : '#FDE047',
                0,
                0,
                roll.isCrit,
                false,
                true,
                'electric'
              );
            }
          }
          soundEngine.playAttack('electric');
        }
      }
    }

    if (this.moveLevels.bonemerang > 0) {
      this.boneTimer -= dt;
      if (this.boneTimer <= 0 && this.enemies.length > 0) {
        const lvl = this.moveLevels.bonemerang;
        this.boneTimer = Math.max(0.65, (2.5 - lvl * 0.22) * cdMult);
        const useManualAim =
          this.mouseAimActive || (this.touchMode && this.aimJoyPointerId !== null);
        const target = useManualAim ? null : this.findNearestEnemy(460);
        const baseAngle = useManualAim
          ? this.aimAngle
          : target
            ? Math.atan2(target.y - this.py, target.x - this.px)
            : Math.atan2(this.facingY, this.facingX);
        const count = lvl >= 4 ? 2 : 1;

        for (let i = 0; i < count; i++) {
          const a = baseAngle + (i === 1 ? Math.PI : 0);
          this.projectiles.push({
            id: this.nextId++,
            kind: 'bone',
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * 380,
            vy: Math.sin(a) * 380,
            radius: 13,
            damage: Math.round((26 + lvl * 10) * dmgMult),
            pierce: 99,
            life: 1.45,
            maxLife: 1.45,
            color: '#F1F5F9',
            hitIds: new Set(),
            knockback: 110,
            splashRadius: 0,
            chainCount: 0,
            returning: false,
            spinAngle: 0,
            specialCritType: 'normal',
            attackType: 'ground',
          });
        }
        soundEngine.playAttack('normal');
      }
    }

    if (this.moveLevels.icy_wind > 0) {
      this.icyTimer -= dt;
      if (this.icyTimer <= 0) {
        const lvl = this.moveLevels.icy_wind;
        this.icyTimer = Math.max(0.95, (3.4 - lvl * 0.28) * cdMult);
        const radius = 128 + lvl * 22;
        const dmg = Math.round((18 + lvl * 8) * dmgMult);

        this.spawnRing(this.px, this.py, '#38BDF8', radius);
        if (this.coopRoom) {
          arenaCoopClient.sendPlayerFx({
            kind: 'ring',
            x: Math.round(this.px),
            y: Math.round(this.py),
            color: '#38BDF8',
            radius: Math.round(radius),
          });
        }
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - this.px, e.y - this.py);
          if (d <= radius + e.archetype.radius) {
            e.slowTimer = Math.max(e.slowTimer, 2.4 + lvl * 0.35);
            const push = d > 1 ? 140 / d : 0;
            const roll = this.rollCrit(dmg);
            this.damageEnemy(
              e,
              roll.damage,
              roll.isCrit ? '#FEF08A' : '#7DD3FC',
              (e.x - this.px) * push,
              (e.y - this.py) * push,
              roll.isCrit,
              false,
              true,
              'ice'
            );
            if (roll.isCrit || Math.random() < 0.36) {
              this.applyStatusToEnemy(e, 'frz', 2.4);
            }
          }
        }
        soundEngine.playAttack('water');
      }
    }

    if (this.moveLevels.draco_meteor > 0) {
      this.meteorTimer -= dt;
      if (this.meteorTimer <= 0 && this.enemies.length > 0) {
        const lvl = this.moveLevels.draco_meteor;
        this.meteorTimer = Math.max(1.0, (3.8 - lvl * 0.34) * cdMult);
        const count = 1 + Math.floor((lvl + 1) / 2);
        const radius = 64 + lvl * 8;
        const dmg = Math.round((52 + lvl * 20) * dmgMult);

        for (let i = 0; i < count; i++) {
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          if (!target) continue;
          this.meteors.push({
            x: target.x + (Math.random() - 0.5) * 32,
            y: target.y + (Math.random() - 0.5) * 32,
            radius,
            delay: 0.65,
            maxDelay: 0.65,
            damage: dmg,
          });
        }
      }
    }
  }

  private fireStarterPrimary(lvl: number, dmgMult: number): void {
    if (this.isNormalDitto()) return;
    const effStarter = this.getEffectiveStarter();
    const manualAim =
      this.mouseAimActive ||
      (this.touchMode && this.aimJoyPointerId !== null && this.aimJoyMag > 0.14);
    const target = manualAim ? null : this.findNearestEnemy(480);
    const baseAngle = manualAim
      ? this.aimAngle
      : target
        ? Math.atan2(target.y - this.py, target.x - this.px)
        : Math.atan2(this.facingY, this.facingX);
    const baseDmg = Math.round((effStarter.baseDamage + (lvl - 1) * 7) * dmgMult);

    this.aimRecoil = 1;
    if (!this.reducedMotion) {
      this.pushParticle({
        x: this.px + Math.cos(baseAngle) * 16,
        y: this.py + Math.sin(baseAngle) * 16,
        vx: Math.cos(baseAngle) * 65,
        vy: Math.sin(baseAngle) * 65,
        size: 4,
        life: 0.14,
        maxLife: 0.14,
        color: this.isShinyRun ? '#FDE047' : effStarter.typeColor,
        shape: 'spark',
      });
    }

    const pushVolley = (
      count: number,
      spreadStep: number,
      speed: number,
      spec: Omit<PlayerProjectile, 'id' | 'x' | 'y' | 'vx' | 'vy' | 'hitIds' | 'spinAngle'>
    ) => {
      for (let i = 0; i < count; i++) {
        const a = baseAngle + (i - (count - 1) / 2) * spreadStep;
        this.projectiles.push({
          ...spec,
          id: this.nextId++,
          x: this.px + Math.cos(a) * 10,
          y: this.py + Math.sin(a) * 10,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          hitIds: new Set(),
          spinAngle: a,
        });
      }
    };

    switch (effStarter.id) {
      case 'pikachu':
        pushVolley(lvl >= 5 ? 2 : 1, 0.24, 450, {
          kind: 'electric',
          radius: 8,
          damage: baseDmg,
          pierce: 1,
          life: 1.0,
          maxLife: 1.0,
          color: '#FACC15',
          knockback: 58,
          splashRadius: 0,
          chainCount: lvl >= 3 ? 2 : 1,
        });
        soundEngine.playAttack('electric');
        break;
      case 'charmander':
        pushVolley(lvl >= 4 ? 2 : 1, 0.28, 370, {
          kind: 'fire',
          radius: 11,
          damage: baseDmg,
          pierce: 1,
          life: 1.25,
          maxLife: 1.25,
          color: '#FB923C',
          knockback: 95,
          splashRadius: 56 + lvl * 10,
          chainCount: 0,
        });
        soundEngine.playAttack('fire');
        break;
      case 'bulbasaur':
        pushVolley(1 + Math.floor(lvl / 2), 0.2, 430, {
          kind: 'grass',
          radius: 10,
          damage: baseDmg,
          pierce: 3 + lvl,
          life: 1.2,
          maxLife: 1.2,
          color: '#4ADE80',
          knockback: 65,
          splashRadius: 0,
          chainCount: 0,
        });
        soundEngine.playAttack('grass');
        break;
      case 'squirtle':
        pushVolley(2 + Math.floor((lvl + 1) / 2), 0.22, 390, {
          kind: 'water',
          radius: 11,
          damage: baseDmg,
          pierce: 2,
          life: 0.92,
          maxLife: 0.92,
          color: '#38BDF8',
          knockback: 185,
          splashRadius: 0,
          chainCount: 0,
        });
        soundEngine.playAttack('water');
        break;
      case 'eevee':
        pushVolley(2 + Math.floor(lvl / 2), 0.18, 510, {
          kind: 'normal',
          radius: 10,
          damage: baseDmg,
          pierce: 3 + Math.floor(lvl / 3),
          life: 1.15,
          maxLife: 1.15,
          color: '#FDE68A',
          knockback: 75,
          splashRadius: 24,
          chainCount: 0,
          homing: true,
        });
        soundEngine.playAttack('normal');
        break;
      case 'riolu':
        pushVolley(lvl >= 4 ? 2 : 1, 0.24, 440, {
          kind: 'aura',
          radius: 13,
          damage: baseDmg,
          pierce: 2 + Math.floor(lvl / 2),
          life: 1.25,
          maxLife: 1.25,
          color: '#60A5FA',
          knockback: 135,
          splashRadius: 48,
          chainCount: 0,
        });
        soundEngine.playAttack('aura');
        break;
      case 'ralts':
        pushVolley(1 + Math.floor((lvl + 1) / 2), 0.34, 340, {
          kind: 'psychic',
          radius: 10,
          damage: baseDmg,
          pierce: 1,
          life: 1.5,
          maxLife: 1.5,
          color: '#F472B6',
          knockback: this.gameMode === 'pvp' ? 540 : 175,
          splashRadius: 44,
          chainCount: 0,
          homing: true,
        });
        soundEngine.playAttack('aura');
        break;
      case 'gengar':
        pushVolley(lvl >= 4 ? 2 : 1, 0.26, 395, {
          kind: 'ghost',
          radius: 13,
          damage: baseDmg,
          pierce: 3 + Math.floor(lvl / 2),
          life: 1.3,
          maxLife: 1.3,
          color: '#A855F7',
          knockback: 90,
          splashRadius: 44,
          chainCount: 0,
        });
        soundEngine.playAttack('aura');
        break;
      case 'glaceon':
        pushVolley(2 + Math.floor(lvl / 2), 0.2, 460, {
          kind: 'ice',
          radius: 10,
          damage: baseDmg,
          pierce: 2 + Math.floor(lvl / 2),
          life: 1.15,
          maxLife: 1.15,
          color: '#67E8F9',
          knockback: 80,
          splashRadius: 0,
          chainCount: 0,
          slowOnHit: 2.2,
        });
        soundEngine.playAttack('water');
        break;
      case 'umbreon':
        pushVolley(3 + Math.floor(lvl / 2), 0.3, 360, {
          kind: 'dark',
          radius: 12,
          damage: baseDmg,
          pierce: 2,
          life: 0.95,
          maxLife: 0.95,
          color: '#818CF8',
          knockback: 170,
          splashRadius: 0,
          chainCount: 0,
        });
        soundEngine.playAttack('aura');
        break;
      case 'scyther':
        this.performMeleeSlash('scyther', lvl, baseAngle, baseDmg);
        break;
      case 'ceruledge':
        this.performMeleeSlash('ceruledge', lvl, baseAngle, baseDmg);
        break;
      case 'dratini':
        pushVolley(lvl >= 4 ? 2 : 1, 0.22, 450, {
          kind: 'dragon',
          radius: 13,
          damage: baseDmg,
          pierce: 3 + Math.floor(lvl / 2),
          life: 1.3,
          maxLife: 1.3,
          color: '#818CF8',
          knockback: 120,
          splashRadius: 52,
          chainCount: 0,
        });
        soundEngine.playAttack('fire');
        break;
      case 'mareep':
        pushVolley(1, 0, 740, {
          kind: 'electric_line',
          radius: 13 + Math.min(5, lvl - 1),
          damage: Math.round(baseDmg * (1.06 + (lvl - 1) * 0.08)),
          pierce: 999,
          life: 0.92,
          maxLife: 0.92,
          color: this.isShinyRun ? '#F472B6' : '#FDE047',
          knockback: 85,
          splashRadius: 0,
          chainCount: 0,
        });
        soundEngine.playAttack('electric');
        break;
      case 'rookidee':
        // Brawl-Stars Crow-inspired 3-dagger cone burst (scales up to 5 daggers, zero poison)
        pushVolley(lvl >= 5 ? 5 : lvl >= 3 ? 4 : 3, 0.17, 580, {
          kind: 'feather_dagger',
          radius: 9,
          damage: Math.round(baseDmg * 0.96),
          pierce: lvl >= 4 ? 2 : 1,
          life: 0.74,
          maxLife: 0.74,
          color: this.isShinyRun ? '#FACC15' : '#38BDF8',
          knockback: 45,
          splashRadius: 0,
          chainCount: 0,
        });
        soundEngine.playAttack('flying');
        break;
      case 'aegislash':
        this.performAegislashSpin(lvl, baseAngle, baseDmg);
        break;
      case 'sandile':
        // Brawl Stars Rosa-style rapid 3-hit frontal claw flurry!
        this.performSandileClawStrike(lvl, baseAngle, baseDmg, 0);
        this.sandileFlurry.push(
          { delay: 0.085, angle: baseAngle, lvl, dmg: baseDmg, hitIndex: 1 },
          { delay: 0.17, angle: baseAngle, lvl, dmg: baseDmg, hitIndex: 2 }
        );
        break;
      case 'slakoth':
        // Comedic poop throw with splash burst & light slow on hit
        pushVolley(lvl >= 5 ? 2 : 1, 0.22, 410, {
          kind: 'mud_splat',
          radius: 11,
          damage: Math.round(baseDmg * 1.12),
          pierce: 1,
          life: 1.05,
          maxLife: 1.05,
          color: '#A16207',
          knockback: 90,
          splashRadius: 56 + (lvl - 1) * 7,
          chainCount: 0,
          slowOnHit: 1.4,
        });
        soundEngine.playAttack('mud');
        break;
      case 'arceus':
        // Pure single radiant light orb ("só uma bola de luz")
        pushVolley(1, 0, 560, {
          kind: 'light_orb',
          radius: 11,
          damage: Math.round(baseDmg * 1.2),
          pierce: lvl >= 4 ? 3 : lvl >= 2 ? 2 : 1,
          life: 1.32,
          maxLife: 1.32,
          color: this.isShinyRun ? '#FDE047' : '#FEF9C3',
          knockback: 95,
          splashRadius: 34 + (lvl - 1) * 5,
          chainCount: 0,
        });
        soundEngine.playAttack('light');
        break;
      case 'froakie':
        // Single nimble spinning Water Shuriken ("só uma churiquinzinha de água")
        pushVolley(1, 0, 585, {
          kind: 'water_shuriken',
          radius: 9,
          damage: Math.round(baseDmg * 1.12),
          pierce: lvl >= 4 ? 3 : lvl >= 2 ? 2 : 1,
          life: 1.18,
          maxLife: 1.18,
          color: this.isShinyRun ? '#FB7185' : '#38BDF8',
          knockback: 75,
          splashRadius: 0,
          chainCount: 0,
        });
        soundEngine.playAttack('shuriken');
        break;
      case 'aron':
        // Espinhos de Ferro: forged metallic piercing spike fan
        pushVolley(lvl >= 4 ? 4 : 3, 0.16, 540, {
          kind: 'iron_spike',
          radius: 9,
          damage: Math.round(baseDmg * (this.gameMode === 'pvp' ? 0.62 : 0.78)),
          pierce: lvl >= 4 ? 3 : 2,
          life: 0.88,
          maxLife: 0.88,
          color: this.isShinyRun ? '#F87171' : '#CBD5E1',
          knockback: 115,
          splashRadius: 0,
          chainCount: 0,
        });
        soundEngine.playAttack('steel');
        break;
      case 'cubone': {
        // Osso Bumerangue: single spinning bone that flies out and returns to Cubone before next throw
        const outSpeed = this.gameMode === 'pvp' ? 490 : 460 + (lvl - 1) * 26;
        const retSpeed = this.gameMode === 'pvp' ? 560 : 540 + (lvl - 1) * 32;
        const boneLife = 2.2;
        this.projectiles.push({
          id: this.nextId++,
          kind: 'bone',
          x: this.px + Math.cos(baseAngle) * 14,
          y: this.py + Math.sin(baseAngle) * 14,
          vx: Math.cos(baseAngle) * outSpeed,
          vy: Math.sin(baseAngle) * outSpeed,
          radius: 14,
          damage: Math.round(baseDmg * (this.gameMode === 'pvp' ? 0.92 : 1.05)),
          pierce: 999,
          life: boneLife,
          maxLife: boneLife,
          color: this.isShinyRun ? '#BEF264' : '#FEF3C7',
          hitIds: new Set(),
          knockback: 105,
          splashRadius: 0,
          chainCount: 0,
          returning: false,
          isCuboneBoomerang: true,
          returnSpeed: retSpeed,
          spinAngle: 0,
          specialCritType: 'ground',
          attackType: 'ground',
        });
        soundEngine.playAttack('normal');
        break;
      }
      case 'ditto':
        // Normal Ditto has no basic attack
        break;
      case 'magnemite':
        // Bola Elétrica: crackling electric plasma orb
        pushVolley(lvl >= 4 ? 2 : 1, 0.14, 470, {
          kind: 'electric_orb',
          radius: 12,
          damage: Math.round(baseDmg * 1.05),
          pierce: lvl >= 3 ? 2 : 1,
          life: 1.15,
          maxLife: 1.15,
          color: this.isShinyRun ? '#FACC15' : '#38BDF8',
          knockback: 115,
          splashRadius: 24,
          chainCount: lvl >= 2 ? 1 : 0,
          specialCritType: 'electric',
          attackType: 'electric',
        });
        soundEngine.playAttack('electric');
        break;
      case 'zorua':
        // Bolas das Sombras: agile dark-crimson shadow balls
        pushVolley(lvl >= 3 ? 2 : 1, 0.15, 510, {
          kind: 'ghost',
          radius: 11,
          damage: Math.round(baseDmg * (lvl >= 3 ? 0.78 : 1.06)),
          pierce: lvl >= 4 ? 3 : 2,
          life: 1.08,
          maxLife: 1.08,
          color: this.isShinyRun ? '#38BDF8' : '#E11D48',
          knockback: 90,
          splashRadius: 0,
          chainCount: 0,
          specialCritType: 'dark',
          attackType: 'dark',
        });
        soundEngine.playAttack('aura');
        break;
      case 'shinx':
        // Faíscas Elétricas: nimble twin/triple electric sparks
        pushVolley(lvl >= 3 ? 3 : 2, 0.18, 535, {
          kind: 'electric',
          radius: 8,
          damage: Math.round(baseDmg * (lvl >= 3 ? 0.62 : 0.76)),
          pierce: lvl >= 4 ? 2 : 1,
          life: 0.88,
          maxLife: 0.88,
          color: this.isShinyRun ? '#FACC15' : '#38BDF8',
          knockback: 68,
          splashRadius: 0,
          chainCount: lvl >= 5 ? 1 : 0,
          specialCritType: 'electric',
          attackType: 'electric',
        });
        soundEngine.playAttack('electric');
        break;
      case 'growlithe':
        // Brasas Velozes: agile twin fireballs
        pushVolley(lvl >= 4 ? 3 : 2, 0.16, 485, {
          kind: 'fire',
          radius: 9,
          damage: Math.round(baseDmg * (lvl >= 4 ? 0.65 : 0.78)),
          pierce: 1,
          life: 0.96,
          maxLife: 0.96,
          color: '#FB923C',
          knockback: 72,
          splashRadius: 22,
          chainCount: 0,
          specialCritType: 'fire',
          attackType: 'fire',
        });
        soundEngine.playAttack('fire');
        break;
      case 'geodude':
        // Arremesso de Rocha: heavy rock boulder with splash + knockback
        pushVolley(1, 0, 390, {
          kind: 'mud_splat',
          radius: 13,
          damage: Math.round(baseDmg * 1.15),
          pierce: lvl >= 4 ? 2 : 1,
          life: 1.05,
          maxLife: 1.05,
          color: '#A8A29E',
          knockback: 160,
          splashRadius: 44,
          chainCount: 0,
          specialCritType: 'ground',
          attackType: 'ground',
        });
        soundEngine.playAttack('normal');
        break;
      case 'zubat':
        // Asa Cortante: fast piercing twin air blades
        pushVolley(lvl >= 4 ? 3 : 2, 0.16, 560, {
          kind: 'feather_dagger',
          radius: 8,
          damage: Math.round(baseDmg * (lvl >= 4 ? 0.66 : 0.78)),
          pierce: 2,
          life: 0.84,
          maxLife: 0.84,
          color: this.isShinyRun ? '#4ADE80' : '#818CF8',
          knockback: 62,
          splashRadius: 0,
          chainCount: 0,
          specialCritType: 'flying',
          attackType: 'flying',
        });
        soundEngine.playAttack('flying');
        break;
      // ===== GACHA 2: COMUNS (10) =====
      case 'pidgey':
        // Rajada de Vento: fast straight air blade
        pushVolley(lvl >= 4 ? 2 : 1, 0.14, 620, {
          kind: 'feather_dagger',
          radius: 9,
          damage: Math.round(baseDmg * 1.04),
          pierce: 2,
          life: 0.96,
          maxLife: 0.96,
          color: '#E0F2FE',
          knockback: 90,
          splashRadius: 0,
          chainCount: 0,
          specialCritType: 'flying',
          attackType: 'flying',
        });
        soundEngine.playAttack('flying');
        break;
      case 'rattata':
        // Mordida Rápida: very fast melee bite
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.05), {
          range: 64 + lvl * 5,
          halfArc: 1.05,
          color: '#C084FC',
          lungeDist: 16,
          knockback: 65,
          attackType: 'normal',
          style: 'fang_bite',
        });
        break;
      case 'caterpie':
        // Tiro de Seda: low-damage silk threads applying stacking slow
        pushVolley(lvl >= 4 ? 2 : 1, 0.18, 450, {
          kind: 'bug',
          radius: 7,
          damage: Math.round(baseDmg * 0.85),
          pierce: 2,
          life: 1.02,
          maxLife: 1.02,
          color: '#ECFCCB',
          knockback: 35,
          splashRadius: 0,
          chainCount: 0,
          slowOnHit: 1.8,
          silkSlow: true,
          specialCritType: 'bug',
          attackType: 'bug',
        });
        soundEngine.playAttack('bug');
        break;
      case 'magikarp':
        // Salpico (or Gyarados Hydro Fang while transformed!)
        if (this.gyaradosFormTimer > 0) {
          pushVolley(3, 0.22, 540, {
            kind: 'water',
            radius: 12,
            damage: Math.round(baseDmg * 2.4),
            pierce: 3,
            life: 0.95,
            maxLife: 0.95,
            color: '#38BDF8',
            knockback: 135,
            splashRadius: 36,
            chainCount: 0,
            specialCritType: 'water',
            attackType: 'water',
          });
          soundEngine.playAttack('water');
        } else {
          this.performGacha2Melee(lvl, baseAngle, Math.max(4, Math.round(baseDmg * 0.85)), {
            range: 46 + lvl * 3,
            halfArc: Math.PI,
            color: '#60A5FA',
            lungeDist: 6,
            knockback: 35,
            attackType: 'water',
            style: 'water_splash',
          });
        }
        break;
      case 'bidoof':
        // Cabeçada: simple physical strike with slight knockback
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.1), {
          range: 68 + lvl * 5,
          halfArc: 1.12,
          color: '#D97706',
          lungeDist: 14,
          knockback: 185,
          attackType: 'normal',
          style: 'headbutt_bash',
        });
        break;
      case 'zigzagoon':
        // Arranhão Veloz: fast slash with small forward impulse
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.05), {
          range: 68 + lvl * 5,
          halfArc: 1.15,
          color: '#FDE68A',
          lungeDist: 28,
          knockback: 80,
          attackType: 'normal',
          moveForwardPx: 26,
          style: 'swift_claws',
        });
        break;
      case 'wooper':
        // Tiro de Lama: mud ball exploding into small slowing puddle
        pushVolley(1, 0, 395, {
          kind: 'mud_splat',
          radius: 11,
          damage: Math.round(baseDmg * 1.06),
          pierce: 1,
          life: 1.08,
          maxLife: 1.08,
          color: '#92400E',
          knockback: 70,
          splashRadius: 48,
          chainCount: 0,
          slowOnHit: 2.0,
          specialCritType: 'ground',
          attackType: 'ground',
        });
        soundEngine.playAttack('water');
        break;
      case 'oddish':
        // Semente Venenosa: medium projectile inflicting 2s poison DoT
        pushVolley(lvl >= 4 ? 2 : 1, 0.18, 430, {
          kind: 'grass',
          radius: 9,
          damage: Math.round(baseDmg * 0.96),
          pierce: 1,
          life: 1.05,
          maxLife: 1.05,
          color: '#A855F7',
          knockback: 50,
          splashRadius: 22,
          chainCount: 0,
          poisonOnHitSec: 2.2,
          specialCritType: 'grass',
          attackType: 'grass',
        });
        soundEngine.playAttack('grass');
        break;
      case 'psyduck': {
        // Pulso Confuso: slow psychic wave dealing more damage as Psyduck's HP drops!
        const missingRatio = Math.max(0, Math.min(1, 1 - this.hp / Math.max(1, this.maxHp)));
        const psyDmg = Math.round(baseDmg * (1 + missingRatio * 1.35));
        pushVolley(1, 0, 300, {
          kind: 'psychic',
          radius: 12 + Math.round(missingRatio * 5),
          damage: psyDmg,
          pierce: 2,
          life: 1.35,
          maxLife: 1.35,
          color: '#FACC15',
          knockback: 95,
          splashRadius: 26,
          chainCount: 0,
          specialCritType: 'psychic',
          attackType: 'psychic',
        });
        soundEngine.playAttack('psychic');
        break;
      }
      case 'poliwag':
        // Bolhas: 3-bubble cone volley
        pushVolley(lvl >= 4 ? 4 : 3, 0.22, 430, {
          kind: 'water',
          radius: 8,
          damage: Math.round(baseDmg * 0.56),
          pierce: 1,
          life: 0.92,
          maxLife: 0.92,
          color: '#38BDF8',
          knockback: 60,
          splashRadius: 0,
          chainCount: 0,
          slowOnHit: 0.9,
          specialCritType: 'water',
          attackType: 'water',
        });
        soundEngine.playAttack('water');
        break;

      // ===== GACHA 2: RAROS (10) =====
      case 'snorlax':
        // Soco Pesado: slow high-damage frontal AoE
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.35), {
          range: 92 + lvl * 8,
          halfArc: 1.38,
          color: '#64748B',
          lungeDist: 16,
          knockback: 230,
          attackType: 'normal',
          style: 'heavy_slam',
          duration: 0.26,
        });
        break;
      case 'lapras':
        // Raio de Gelo: continuous medium-range icy stream slowing target
        pushVolley(lvl >= 4 ? 2 : 1, 0.12, 540, {
          kind: 'ice',
          radius: 10,
          damage: Math.round(baseDmg * 1.05),
          pierce: 3,
          life: 0.85,
          maxLife: 0.85,
          color: '#67E8F9',
          knockback: 55,
          splashRadius: 0,
          chainCount: 0,
          slowOnHit: 2.2,
          specialCritType: 'ice',
          attackType: 'ice',
        });
        soundEngine.playAttack('ice');
        break;
      case 'mimikyu':
        // Garra Sombria: fast slash with high crit chance (+35% bonus crit)
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.12), {
          range: 74 + lvl * 6,
          halfArc: 1.24,
          color: '#C084FC',
          lungeDist: 18,
          knockback: 90,
          attackType: 'ghost',
          bonusCritChance: 0.35,
          style: 'shadow_claws',
        });
        break;
      case 'absol':
        // Corte Noturno: short dash slash leaving a mark
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.18), {
          range: 82 + lvl * 6,
          halfArc: 1.25,
          color: '#F43F5E',
          lungeDist: 28,
          knockback: 105,
          attackType: 'dark',
          moveForwardPx: 28,
          applyAbsolMark: true,
          style: 'night_crescent',
        });
        break;
      case 'flygon':
        // Sopro do Dragão: energy projectiles ricocheting off arena walls/obstacles
        pushVolley(lvl >= 4 ? 2 : 1, 0.2, 470, {
          kind: 'dragon',
          radius: 9,
          damage: Math.round(baseDmg * 1.08),
          pierce: 2,
          life: 1.45,
          maxLife: 1.45,
          color: '#34D399',
          knockback: 80,
          splashRadius: 0,
          chainCount: 0,
          bouncesLeft: 2,
          specialCritType: 'dragon',
          attackType: 'dragon',
        });
        soundEngine.playAttack('dragon');
        break;
      case 'milotic':
        // Jato d'Água: precise long-range high-speed water stream
        pushVolley(1, 0, 660, {
          kind: 'water',
          radius: 10,
          damage: Math.round(baseDmg * 1.22),
          pierce: 3,
          life: 1.18,
          maxLife: 1.18,
          color: '#60A5FA',
          knockback: 110,
          splashRadius: 0,
          chainCount: 0,
          specialCritType: 'water',
          attackType: 'water',
        });
        soundEngine.playAttack('water');
        break;
      case 'tinkaton':
        // Martelada: medium-short hammer smash with huge impact area
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.32), {
          range: 104 + lvl * 8,
          halfArc: 1.48,
          color: '#F472B6',
          lungeDist: 18,
          knockback: 220,
          attackType: 'steel',
          style: 'giant_hammer',
          duration: 0.25,
        });
        break;
      case 'heracross':
        // Chifrada: frontal horn thrust piercing defenses
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.25), {
          range: 86 + lvl * 6,
          halfArc: 0.92,
          color: '#6366F1',
          lungeDist: 26,
          knockback: 165,
          attackType: 'fighting',
          ignoresDefense: true,
          style: 'horn_pierce',
        });
        break;
      case 'togekiss':
        // Corte Aéreo: fast air blades with flinch (mini-stun) chance
        pushVolley(lvl >= 4 ? 3 : 2, 0.16, 570, {
          kind: 'feather_dagger',
          radius: 9,
          damage: Math.round(baseDmg * 0.72),
          pierce: 2,
          life: 0.96,
          maxLife: 0.96,
          color: '#F8FAFC',
          knockback: 75,
          splashRadius: 0,
          chainCount: 0,
          flinchChance: 0.32,
          specialCritType: 'flying',
          attackType: 'flying',
        });
        soundEngine.playAttack('flying');
        break;
      case 'weavile':
        // Garras de Gelo: ultra-fast 3-hit melee combo
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 0.52), {
          range: 74 + lvl * 6,
          halfArc: 1.22,
          color: '#38BDF8',
          lungeDist: 20,
          knockback: 55,
          attackType: 'ice',
          multiHits: 3,
          style: 'ice_claws',
        });
        break;

      // ===== GACHA 2: ÉPICOS (10) =====
      case 'garchomp':
        // Garra de Dragão: wide arc slashes inflicting bleed DoT
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.24), {
          range: 94 + lvl * 7,
          halfArc: 1.48,
          color: '#6366F1',
          lungeDist: 22,
          knockback: 125,
          attackType: 'dragon',
          inflictBleedSec: 3.0,
          style: 'dragon_rend',
        });
        break;
      case 'metagross':
        // Soco Meteoro: heavy metallic hits; every 3rd attack grants a small shield
        this.metagrossHitCounter = (this.metagrossHitCounter + 1) % 3;
        if (this.metagrossHitCounter === 0) {
          const shieldAmt = Math.max(14, Math.round(this.maxHp * 0.12));
          this.playerArmorMaxHp = Math.max(this.playerArmorMaxHp, Math.round(this.maxHp * 0.35));
          this.playerArmorHp = Math.min(this.playerArmorMaxHp, this.playerArmorHp + shieldAmt);
          this.spawnRing(this.px, this.py, '#94A3B8', 34);
          this.addDamageNumber(this.px, this.py - 32, `+${shieldAmt} ESCUDO`, '#CBD5E1', 0.98);
        }
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.28), {
          range: 88 + lvl * 6,
          halfArc: 1.32,
          color: '#38BDF8',
          lungeDist: 20,
          knockback: 180,
          attackType: 'steel',
          style: 'meteor_punch',
          duration: 0.23,
        });
        break;
      case 'tyranitar':
        // Esmagar Rocha: brutal strike + rock shards in cone
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.22), {
          range: 84 + lvl * 6,
          halfArc: 1.35,
          color: '#84CC16',
          lungeDist: 16,
          knockback: 210,
          attackType: 'ground',
          style: 'rock_crush',
          duration: 0.24,
        });
        pushVolley(3, 0.28, 430, {
          kind: 'mud_splat',
          radius: 7,
          damage: Math.round(baseDmg * 0.48),
          pierce: 1,
          life: 0.45,
          maxLife: 0.45,
          color: '#A8A29E',
          knockback: 90,
          splashRadius: 16,
          chainCount: 0,
          specialCritType: 'ground',
          attackType: 'ground',
        });
        break;
      case 'salamence':
        // Bola de Fogo: fireballs leaving burning ground for 2s
        pushVolley(lvl >= 4 ? 2 : 1, 0.2, 430, {
          kind: 'fire',
          radius: 12,
          damage: Math.round(baseDmg * 1.15),
          pierce: 1,
          life: 1.12,
          maxLife: 1.12,
          color: '#F97316',
          knockback: 90,
          splashRadius: 46,
          chainCount: 0,
          leavesFirePatch: true,
          specialCritType: 'fire',
          attackType: 'fire',
        });
        soundEngine.playAttack('fire');
        break;
      case 'dragapult':
        // Dardos Dreepy: 2 small homing Dreepy missiles
        pushVolley(lvl >= 5 ? 3 : 2, 0.34, 480, {
          kind: 'dragon',
          radius: 8,
          damage: Math.round(baseDmg * 0.72),
          pierce: 1,
          life: 1.25,
          maxLife: 1.25,
          color: '#2DD4BF',
          knockback: 55,
          splashRadius: 18,
          chainCount: 0,
          homing: true,
          specialCritType: 'ghost',
          attackType: 'ghost',
        });
        soundEngine.playAttack('ghost');
        break;
      case 'hydreigon':
        // Pulso Sombrio Triplo: 3 simultaneous fan projectiles (one per head)
        pushVolley(3, 0.26, 485, {
          kind: 'dark',
          radius: 9,
          damage: Math.round(baseDmg * 0.62),
          pierce: 2,
          life: 1.05,
          maxLife: 1.05,
          color: '#9333EA',
          knockback: 80,
          splashRadius: 0,
          chainCount: 0,
          specialCritType: 'dark',
          attackType: 'dark',
        });
        soundEngine.playAttack('dark');
        break;
      case 'volcarona':
        // Dança das Chamas: fire rings boosting own attack power per hit up to 3x
        pushVolley(lvl >= 4 ? 2 : 1, 0.22, 460, {
          kind: 'fire',
          radius: 11,
          damage: Math.round(baseDmg * 1.08),
          pierce: 2,
          life: 1.02,
          maxLife: 1.02,
          color: '#FB923C',
          knockback: 75,
          splashRadius: 28,
          chainCount: 0,
          volcaronaBuff: true,
          specialCritType: 'fire',
          attackType: 'fire',
        });
        soundEngine.playAttack('fire');
        break;
      case 'baxcalibur':
        // Espada Glacial: heavy dorsal blade strike leaving slowing ice trail
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.3), {
          range: 96 + lvl * 7,
          halfArc: 1.35,
          color: '#38BDF8',
          lungeDist: 20,
          knockback: 165,
          attackType: 'ice',
          style: 'glacial_greatsword',
          duration: 0.24,
        });
        this.groundPatches.push({
          x: this.px + Math.cos(baseAngle) * 52,
          y: this.py + Math.sin(baseAngle) * 52,
          radius: 42,
          life: 2.6,
          maxLife: 2.6,
          kind: 'ice',
          damagePerSec: 0,
          tickAccum: 0,
        });
        break;
      case 'kingambit':
        // Corte Supremo: wide sword slash gaining +15% dmg per fallen ally
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.32), {
          range: 98 + lvl * 8,
          halfArc: 1.56,
          color: '#DC2626',
          lungeDist: 20,
          knockback: 170,
          attackType: 'steel',
          style: 'shogun_slash',
          duration: 0.22,
        });
        break;
      case 'annihilape':
        // Soco Fantasma: fast punch combo ignoring part of enemy armor
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 0.72), {
          range: 76 + lvl * 6,
          halfArc: 1.24,
          color: '#A855F7',
          lungeDist: 18,
          knockback: 110,
          attackType: 'ghost',
          multiHits: 2,
          ignoresDefense: true,
          style: 'phantom_flurry',
        });
        break;

      // ===== GACHA 2: LENDÁRIOS (2) =====
      case 'mewtwo':
        // Golpe Psíquico: fast psychic sphere piercing shields & exploding in small AoE
        pushVolley(lvl >= 4 ? 2 : 1, 0.16, 590, {
          kind: 'psychic',
          radius: 12,
          damage: Math.round(baseDmg * 1.28),
          pierce: 2,
          life: 1.15,
          maxLife: 1.15,
          color: '#D8B4FE',
          knockback: 125,
          splashRadius: 54,
          chainCount: 0,
          ignoresDefense: true,
          specialCritType: 'psychic',
          attackType: 'psychic',
        });
        soundEngine.playAttack('psychic');
        break;
      case 'giratina': {
        // Garra Dimensional: wide dark slashes; every 3rd hit opens a rift and teleports behind target!
        this.giratinaHitCounter = (this.giratinaHitCounter + 1) % 3;
        if (this.giratinaHitCounter === 0) {
          const riftTarget = this.findNearestEnemy(340);
          if (riftTarget) {
            const awayAngle = Math.atan2(riftTarget.y - this.py, riftTarget.x - this.px);
            const tx = riftTarget.x + Math.cos(awayAngle) * (riftTarget.archetype.radius + 26);
            const ty = riftTarget.y + Math.sin(awayAngle) * (riftTarget.archetype.radius + 26);
            const clamped = this.clampToPlayableBounds(tx, ty, 20);
            this.spawnRing(this.px, this.py, '#DC2626', 36);
            this.px = clamped.x;
            this.py = clamped.y;
            this.spawnRing(this.px, this.py, '#FACC15', 42);
            this.hurtInvuln = Math.max(this.hurtInvuln, 0.25);
          }
        }
        this.performGacha2Melee(lvl, baseAngle, Math.round(baseDmg * 1.36), {
          range: 102 + lvl * 8,
          halfArc: 1.56,
          color: '#DC2626',
          lungeDist: 22,
          knockback: 155,
          attackType: 'ghost',
          style: 'dimensional_rift',
          duration: 0.24,
        });
        break;
      }
    }
  }

  private performGacha2Melee(
    _lvl: number,
    baseAngle: number,
    hitDmg: number,
    opts: {
      range: number;
      halfArc: number;
      color: string;
      lungeDist: number;
      knockback: number;
      attackType: PokemonTypeId;
      style: GbaMeleeStyle;
      duration?: number;
      moveForwardPx?: number;
      bonusCritChance?: number;
      multiHits?: number;
      ignoresDefense?: boolean;
      inflictBleedSec?: number;
      applyAbsolMark?: boolean;
    }
  ): void {
    this.meleeComboStep = (this.meleeComboStep + 1) % 2;
    const sweepDir: 1 | -1 = this.meleeComboStep === 0 ? 1 : -1;
    this.facingX = Math.cos(baseAngle);
    this.facingY = Math.sin(baseAngle);
    this.dirRow = spriteCollab.directionFromVector(this.facingX, this.facingY);

    this.meleeLungeAngle = baseAngle;
    this.meleeLungeDist = opts.lungeDist;
    this.meleeLungeMax = 0.14;
    this.meleeLungeTimer = 0.14;

    if (opts.moveForwardPx && opts.moveForwardPx > 0) {
      const nextPos = this.clampToPlayableBounds(
        this.px + Math.cos(baseAngle) * opts.moveForwardPx,
        this.py + Math.sin(baseAngle) * opts.moveForwardPx,
        18
      );
      this.px = nextPos.x;
      this.py = nextPos.y;
    }

    const slashDur = opts.duration ?? 0.2;
    this.meleeSlashes.push({
      x: this.px,
      y: this.py,
      angle: baseAngle,
      range: opts.range,
      halfArc: opts.halfArc,
      sweepDir,
      isCross: Boolean(opts.multiHits && opts.multiHits >= 2),
      life: slashDur,
      maxLife: slashDur,
      style: opts.style,
      isShiny: this.isShinyRun,
    });
    if (this.coopRoom) {
      arenaCoopClient.sendPlayerFx({
        kind: 'melee_slash',
        x: this.px,
        y: this.py,
        color: opts.color,
        angle: baseAngle,
        range: opts.range,
        halfArc: opts.halfArc,
        sweepDir,
        isCross: Boolean(opts.multiHits && opts.multiHits >= 2),
        duration: slashDur,
        style: opts.style,
        isShiny: this.isShinyRun,
      });
    }

    const hits = opts.multiHits ?? 1;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - this.px;
      const dy = e.y - this.py;
      const dist = Math.hypot(dx, dy);
      if (dist > opts.range + e.archetype.radius) continue;
      if (opts.halfArc < Math.PI - 0.05) {
        const ang = Math.atan2(dy, dx);
        let diff = ang - baseAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > opts.halfArc + 0.18) continue;
      }

      const invD = dist > 0.01 ? 1 / dist : 1;
      for (let h = 0; h < hits; h++) {
        if (e.hp <= 0) break;
        const baseRoll = this.rollCrit(hitDmg);
        const extraCrit =
          !baseRoll.isCrit && opts.bonusCritChance && Math.random() < opts.bonusCritChance;
        const finalCrit = baseRoll.isCrit || Boolean(extraCrit);
        let dealtDmg = extraCrit ? Math.round(hitDmg * 1.75) : baseRoll.damage;
        if (opts.ignoresDefense) dealtDmg = Math.round(dealtDmg * 1.22);
        if (e.absolMarkedTimer && e.absolMarkedTimer > 0) {
          dealtDmg = Math.round(dealtDmg * 1.2);
        }
        this.damageEnemy(
          e,
          dealtDmg,
          finalCrit ? '#FEF08A' : opts.color,
          dx * invD * opts.knockback,
          dy * invD * opts.knockback,
          finalCrit,
          false,
          true,
          opts.attackType,
          opts.attackType
        );
      }
      if (e.hp > 0) {
        if (opts.inflictBleedSec) {
          this.applyStatusToEnemy(e, 'psn', opts.inflictBleedSec, Math.max(6, Math.round(hitDmg * 0.28)));
        }
        if (opts.applyAbsolMark) {
          e.absolMarkedTimer = 4.0;
        }
      }
    }
    soundEngine.playAttack(opts.attackType);
  }

  private isMeleeStarter(): boolean {
    const id = this.getEffectiveStarter().id;
    return (
      id === 'scyther' ||
      id === 'ceruledge' ||
      id === 'aegislash' ||
      id === 'sandile' ||
      id === 'rattata' ||
      (id === 'magikarp' && this.gyaradosFormTimer <= 0) ||
      id === 'bidoof' ||
      id === 'zigzagoon' ||
      id === 'snorlax' ||
      id === 'mimikyu' ||
      id === 'absol' ||
      id === 'tinkaton' ||
      id === 'heracross' ||
      id === 'weavile' ||
      id === 'garchomp' ||
      id === 'metagross' ||
      id === 'tyranitar' ||
      id === 'baxcalibur' ||
      id === 'kingambit' ||
      id === 'annihilape' ||
      id === 'giratina'
    );
  }

  private getMeleeGeometry(lvl: number): { range: number; halfArc: number } {
    const id = this.getEffectiveStarter().id;
    if (id === 'aegislash') {
      return {
        range: 78 + (lvl - 1) * 9,
        halfArc: Math.PI,
      };
    }
    if (id === 'sandile') {
      return {
        range: 92 + (lvl - 1) * 8,
        halfArc: 1.18,
      };
    }
    if (id === 'ceruledge') {
      return {
        range: 68 + (lvl - 1) * 7,
        halfArc: 1.18 + (lvl - 1) * 0.06,
      };
    }
    if (id === 'magikarp') {
      return { range: 46 + lvl * 3, halfArc: Math.PI };
    }
    if (id === 'heracross') {
      return { range: 86 + lvl * 6, halfArc: 0.92 };
    }
    if (id === 'tinkaton') {
      return { range: 104 + lvl * 8, halfArc: 1.48 };
    }
    if (id === 'giratina') {
      return { range: 102 + lvl * 8, halfArc: 1.56 };
    }
    if (id === 'kingambit') {
      return { range: 98 + lvl * 8, halfArc: 1.56 };
    }
    if (id === 'baxcalibur') {
      return { range: 96 + lvl * 7, halfArc: 1.35 };
    }
    if (id === 'garchomp') {
      return { range: 94 + lvl * 7, halfArc: 1.48 };
    }
    if (id === 'snorlax') {
      return { range: 92 + lvl * 8, halfArc: 1.38 };
    }
    if (id === 'metagross') {
      return { range: 88 + lvl * 6, halfArc: 1.32 };
    }
    if (id === 'tyranitar') {
      return { range: 84 + lvl * 6, halfArc: 1.35 };
    }
    return {
      range: 64 + (lvl - 1) * 7,
      halfArc: 1.15 + (lvl - 1) * 0.06,
    };
  }

  private performAegislashSpin(lvl: number, baseAngle: number, baseDmg: number): void {
    const { range } = this.getMeleeGeometry(lvl);
    this.meleeComboStep = (this.meleeComboStep + 1) % 2;
    const sweepDir: 1 | -1 = this.meleeComboStep === 0 ? 1 : -1;
    this.facingX = Math.cos(baseAngle);
    this.facingY = Math.sin(baseAngle);
    this.dirRow = spriteCollab.directionFromVector(this.facingX, this.facingY);

    const spinDmg = Math.round(baseDmg * 1.45);
    const spinColor = this.isShinyRun ? '#EF4444' : '#EAB308';
    const sparkColor = this.isShinyRun ? '#FEF08A' : '#E2E8F0';

    this.meleeSlashes.push({
      x: this.px,
      y: this.py,
      angle: baseAngle,
      range,
      halfArc: Math.PI,
      sweepDir,
      isCross: false,
      life: 0.24,
      maxLife: 0.24,
      style: 'aegislash_spin',
      isShiny: this.isShinyRun,
    });
    if (this.coopRoom) {
      arenaCoopClient.sendPlayerFx({
        kind: 'melee_slash',
        x: Math.round(this.px),
        y: Math.round(this.py),
        color: spinColor,
        angle: Number(baseAngle.toFixed(3)),
        range: Math.round(range),
        halfArc: Number(Math.PI.toFixed(3)),
        sweepDir,
        isCross: false,
        duration: 0.24,
        style: 'aegislash_spin',
        isShiny: this.isShinyRun,
      });
    }

    let hitAny = false;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - this.px;
      const dy = e.y - this.py;
      const dist = Math.hypot(dx, dy);
      if (dist <= range + e.archetype.radius) {
        hitAny = true;
        const roll = this.rollCrit(spinDmg);
        const dirLen = dist || 1;
        this.damageEnemy(
          e,
          roll.damage,
          roll.isCrit ? '#FEF08A' : spinColor,
          (dx / dirLen) * 185,
          (dy / dirLen) * 185,
          roll.isCrit
        );
        if (!this.reducedMotion) {
          this.pushParticle({
            x: e.x,
            y: e.y,
            vx: 0,
            vy: 0,
            size: 20,
            life: 0.14,
            maxLife: 0.14,
            color: sparkColor,
            shape: 'slash',
            angle: Math.atan2(dy, dx) + sweepDir * 0.6,
          });
        }
      }
    }

    // Royal blade spin slices enemy projectiles in 360° around Aegislash
    let sliced = 0;
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      if (Math.hypot(ep.x - this.px, ep.y - this.py) <= range + ep.radius) {
        this.spawnBurst(ep.x, ep.y, sparkColor, 4);
        this.enemyProjectiles.splice(i, 1);
        sliced++;
      }
    }
    if (sliced > 0) soundEngine.playLeafDeflect();
    if (hitAny) this.triggerShake(2.4, 0.08);
    soundEngine.playAttack('steel');
  }

  private performSandileClawStrike(
    lvl: number,
    baseAngle: number,
    baseDmg: number,
    hitIndex: number
  ): void {
    const { range, halfArc } = this.getMeleeGeometry(lvl);
    const isFinalHit = hitIndex === 2;
    const sweepDir: 1 | -1 = hitIndex % 2 === 0 ? 1 : -1;
    this.facingX = Math.cos(baseAngle);
    this.facingY = Math.sin(baseAngle);
    this.dirRow = spriteCollab.directionFromVector(this.facingX, this.facingY);

    this.meleeLungeMax = 0.08;
    this.meleeLungeTimer = 0.08;
    this.meleeLungeAngle = baseAngle;
    this.meleeLungeDist = isFinalHit ? 9 : 5;

    const strikeRange = isFinalHit ? range + 8 : range;
    const strikeDmg = Math.round(baseDmg * (isFinalHit ? 1.05 : 0.85));
    const sandColor = this.isShinyRun ? '#FACC15' : '#D97706';

    this.meleeSlashes.push({
      x: this.px,
      y: this.py,
      angle: baseAngle,
      range: strikeRange,
      halfArc,
      sweepDir,
      isCross: false,
      life: 0.13,
      maxLife: 0.13,
      style: 'sandile_claw',
      isShiny: this.isShinyRun,
    });
    if (this.coopRoom) {
      arenaCoopClient.sendPlayerFx({
        kind: 'melee_slash',
        x: Math.round(this.px),
        y: Math.round(this.py),
        color: sandColor,
        angle: Number(baseAngle.toFixed(3)),
        range: Math.round(strikeRange),
        halfArc: Number(halfArc.toFixed(3)),
        sweepDir,
        isCross: false,
        duration: 0.13,
        style: 'sandile_claw',
        isShiny: this.isShinyRun,
      });
    }

    const angleDelta = (a: number, b: number) => {
      let d = a - b;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return Math.abs(d);
    };

    const knockForce = isFinalHit ? 145 : 55;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - this.px;
      const dy = e.y - this.py;
      const dist = Math.hypot(dx, dy);
      if (dist > strikeRange + e.archetype.radius) continue;
      const enemyAngle = Math.atan2(dy, dx);
      const angularTol = Math.min(0.45, Math.atan2(e.archetype.radius + 6, Math.max(12, dist)));
      if (dist <= 26 + e.archetype.radius || angleDelta(enemyAngle, baseAngle) <= halfArc + angularTol) {
        const roll = this.rollCrit(strikeDmg);
        const dirLen = dist || 1;
        this.damageEnemy(
          e,
          roll.damage,
          roll.isCrit ? '#FEF08A' : sandColor,
          (dx / dirLen) * knockForce,
          (dy / dirLen) * knockForce,
          roll.isCrit
        );
        if (!this.reducedMotion) {
          this.spawnBurst(e.x, e.y, '#FDE047', 3);
        }
      }
    }

    soundEngine.playAttack('ground');
  }

  private performMeleeSlash(
    style: 'scyther' | 'ceruledge',
    lvl: number,
    baseAngle: number,
    baseDmg: number
  ): void {
    const isCeruledge = style === 'ceruledge';
    const { range, halfArc } = this.getMeleeGeometry(lvl);
    this.meleeComboStep = (this.meleeComboStep + 1) % 3;
    const isCross = this.meleeComboStep === 0 || lvl >= 5;
    const sweepDir: 1 | -1 = this.meleeComboStep === 1 ? 1 : -1;

    // Snap the fighter's body into the close-range blade strike with a physical lunge
    this.facingX = Math.cos(baseAngle);
    this.facingY = Math.sin(baseAngle);
    this.dirRow = spriteCollab.directionFromVector(this.facingX, this.facingY);

    this.meleeLungeMax = isCross ? 0.17 : 0.13;
    this.meleeLungeTimer = this.meleeLungeMax;
    this.meleeLungeAngle = baseAngle;
    this.meleeLungeDist = isCross ? 14 : 10;

    if (isCross && !this.reducedMotion) {
      this.dashGhosts.push({
        x: this.px,
        y: this.py,
        dirRow: this.dirRow,
        alpha: 0.5,
      });
    }

    const slashDuration = isCross ? 0.22 : 0.17;
    const hitRange = isCross ? range + 8 : range;
    const hitHalfArc = isCross ? Math.min(Math.PI * 0.74, halfArc + 0.15) : halfArc;
    this.meleeSlashes.push({
      x: this.px,
      y: this.py,
      angle: baseAngle,
      range: hitRange,
      halfArc: hitHalfArc,
      sweepDir,
      isCross,
      life: slashDuration,
      maxLife: slashDuration,
      style,
      isShiny: this.isShinyRun,
    });
    if (this.coopRoom) {
      arenaCoopClient.sendPlayerFx({
        kind: 'melee_slash',
        x: Math.round(this.px),
        y: Math.round(this.py),
        color: style === 'ceruledge' ? '#C084FC' : '#A3E635',
        angle: Number(baseAngle.toFixed(3)),
        range: Math.round(hitRange),
        halfArc: Number(hitHalfArc.toFixed(3)),
        sweepDir,
        isCross,
        duration: slashDuration,
        style,
        isShiny: this.isShinyRun,
      });
    }

    const meleeDmg = Math.round(baseDmg * (isCross ? 1.88 : 1.46));
    const knockForce = isCross ? 270 : 215;
    const bonusCritChance = isCross ? 0.24 : 0.14;
    const bladeColor = isCeruledge
      ? this.isShinyRun
        ? '#FDA4AF'
        : '#C084FC'
      : this.isShinyRun
        ? '#FCA5A5'
        : '#A3E635';
    const sparkColor = isCeruledge
      ? this.isShinyRun
        ? '#FACC15'
        : '#FB923C'
      : bladeColor;

    const angleDelta = (a: number, b: number) => {
      let d = a - b;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return Math.abs(d);
    };

    let hitAny = false;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - this.px;
      const dy = e.y - this.py;
      const dist = Math.hypot(dx, dy);
      if (dist > hitRange + e.archetype.radius) continue;

      const enemyAngle = Math.atan2(dy, dx);
      // Always hit point-blank enemies hugging the fighter, plus everything inside the frontal blade cone
      const angularTol = Math.min(0.45, Math.atan2(e.archetype.radius + 6, Math.max(12, dist)));
      if (dist <= 28 + e.archetype.radius || angleDelta(enemyAngle, baseAngle) <= hitHalfArc + angularTol) {
        hitAny = true;
        const baseRoll = this.rollCrit(meleeDmg);
        const isCrit = baseRoll.isCrit || Math.random() < bonusCritChance;
        const finalDmg =
          isCrit && !baseRoll.isCrit ? Math.round(meleeDmg * 1.65) : baseRoll.damage;
        const dirLen = dist || 1;
        const kx = dist > 1 ? (dx / dirLen) * knockForce : Math.cos(baseAngle) * knockForce;
        const ky = dist > 1 ? (dy / dirLen) * knockForce : Math.sin(baseAngle) * knockForce;

        this.damageEnemy(
          e,
          finalDmg,
          isCrit ? '#FEF08A' : bladeColor,
          kx,
          ky,
          isCrit
        );

        // Crisp diagonal slash spark directly on struck enemy
        if (!this.reducedMotion) {
          this.pushParticle({
            x: e.x,
            y: e.y,
            vx: 0,
            vy: 0,
            size: isCross ? 24 : 18,
            life: 0.14,
            maxLife: 0.14,
            color: sparkColor,
            shape: 'slash',
            angle: baseAngle + sweepDir * 0.55,
          });
        }

        if (isCeruledge) {
          // Spectral fire blade inflicts Will-O-Wisp Burn
          const brnChance = isCross ? 0.85 : 0.42;
          if (e.hp > 0 && Math.random() < brnChance) {
            this.applyStatusToEnemy(e, 'brn', 4.6, Math.max(6, Math.round(meleeDmg * 0.26)));
          }
        } else {
          // Bug-type venom infliction chance on close-range scythe strikes
          const psnChance = isCrit ? 0.65 : 0.24;
          if (e.hp > 0 && Math.random() < psnChance) {
            this.applyStatusToEnemy(e, 'psn', 4.4, Math.max(5, Math.round(meleeDmg * 0.24)));
          }
        }
      }
    }

    // Bitter Blade (Espada Amarga) life drain on 3rd-combo finisher strike when hitting enemies
    if (isCeruledge && hitAny && isCross && this.hp < this.maxHp) {
      const healAmt = lvl >= 4 ? 3 : 2;
      const beforeHp = this.hp;
      this.hp = Math.min(this.maxHp, this.hp + healAmt);
      if (this.hp > beforeHp) {
        this.addDamageNumber(
          this.px,
          this.py - 28,
          `+${this.hp - beforeHp}`,
          '#86EFAC',
          0.9
        );
      }
    }

    // Close-range Blade Parry: slice enemy orbs caught inside the blade arc
    let slicedProjectiles = 0;
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      const dx = ep.x - this.px;
      const dy = ep.y - this.py;
      const dist = Math.hypot(dx, dy);
      if (dist <= hitRange + ep.radius) {
        const projAngle = Math.atan2(dy, dx);
        if (dist <= 30 + ep.radius || angleDelta(projAngle, baseAngle) <= hitHalfArc + 0.18) {
          this.spawnBurst(ep.x, ep.y, sparkColor, 5);
          this.enemyProjectiles.splice(i, 1);
          slicedProjectiles++;
        }
      }
    }
    if (slicedProjectiles > 0) {
      soundEngine.playLeafDeflect();
    }

    if (hitAny && isCross) {
      this.triggerShake(3.2, 0.11);
    }
    soundEngine.playMeleeSlash(isCross);
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.kind !== 'electric_line' && p.kind !== 'feather_dagger') {
        p.spinAngle += dt * 11;
      }

      if (p.homing) {
        const target = this.findNearestEnemy(380, p.x, p.y, p.hitIds);
        if (target) {
          const desired = Math.atan2(target.y - p.y, target.x - p.x);
          const spd = Math.hypot(p.vx, p.vy) || 340;
          const cur = Math.atan2(p.vy, p.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const next = cur + diff * Math.min(1, dt * 6.5);
          p.vx = Math.cos(next) * spd;
          p.vy = Math.sin(next) * spd;
        }
      }

      if (p.kind === 'bone') {
        const turnRatio = p.isCuboneBoomerang ? 0.72 : 0.52;
        if (!p.returning && p.life < p.maxLife * turnRatio) {
          p.returning = true;
          p.hitIds.clear();
        }
        if (p.returning) {
          const dx = this.px - p.x;
          const dy = this.py - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const retSpd = p.returnSpeed ?? 450;
          p.vx = (dx / d) * retSpd;
          p.vy = (dy / d) * retSpd;
          if (d < (p.isCuboneBoomerang ? 26 : 22)) {
            if (p.isCuboneBoomerang) {
              if (this.gameMode === 'pvp') {
                this.pvpAmmo = this.pvpMaxAmmo;
              }
              this.primaryTimer = Math.min(this.primaryTimer, 0.06);
              this.spawnRing(this.px, this.py, '#FEF3C7', 20);
              this.coopStateDirty = true;
            }
            this.projectiles.splice(i, 1);
            continue;
          }
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.life <= 0) {
        if (p.isCuboneBoomerang && this.gameMode === 'pvp') {
          this.pvpAmmo = this.pvpMaxAmmo;
          this.coopStateDirty = true;
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      // Cubone's outgoing bone rebounds off arena borders & obstacles right into its return path
      if (p.isCuboneBoomerang && !p.returning) {
        const hitBorder = this.isOutsidePlayableBounds(p.x, p.y, 12);
        const hitCover = !hitBorder
          ? findObstacleHitByCircle(p.x, p.y, Math.max(6, p.radius - 3), this.obstacles, 3)
          : null;
        if (hitBorder || hitCover) {
          p.returning = true;
          p.hitIds.clear();
          this.spawnBurst(p.x, p.y, '#FDE68A', 5);
        }
      }

      // Dense impassable forest border blocks outgoing shots (Flygon Dragon Breath ricochets!)
      if (p.kind !== 'bone' && this.isOutsidePlayableBounds(p.x, p.y, 8)) {
        if (p.bouncesLeft && p.bouncesLeft > 0) {
          p.bouncesLeft -= 1;
          const distFromOrigin = Math.hypot(p.x, p.y) || 1;
          const nx = -p.x / distFromOrigin;
          const ny = -p.y / distFromOrigin;
          const dot = p.vx * nx + p.vy * ny;
          p.vx -= 2 * dot * nx;
          p.vy -= 2 * dot * ny;
          const clamped = this.clampToPlayableBounds(p.x, p.y, 12);
          p.x = clamped.x;
          p.y = clamped.y;
          p.hitIds.clear();
          this.spawnBurst(p.x, p.y, p.color, 5);
        } else {
          this.spawnBurst(p.x, p.y, '#4ADE80', 4);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Solid rocks, fallen trees, and standing tree trunks act as tactical cover
      // (spectral ghost orbs and high-arcing bonemerangs pass over cover)
      if (p.kind !== 'ghost' && p.kind !== 'bone') {
        const hitObs = findObstacleHitByCircle(
          p.x,
          p.y,
          Math.max(4, p.radius - 2),
          this.obstacles,
          3
        );
        if (hitObs) {
          if (p.bouncesLeft && p.bouncesLeft > 0) {
            p.bouncesLeft -= 1;
            const dxo = p.x - hitObs.x;
            const dyo = p.y - hitObs.y;
            const dLen = Math.hypot(dxo, dyo) || 1;
            const nx = dxo / dLen;
            const ny = dyo / dLen;
            const dot = p.vx * nx + p.vy * ny;
            p.vx -= 2 * dot * nx;
            p.vy -= 2 * dot * ny;
            p.x += nx * 8;
            p.y += ny * 8;
            p.hitIds.clear();
            this.spawnBurst(p.x, p.y, p.color, 5);
            continue;
          }
          const impactColor =
            hitObs.kind === 'rock'
              ? '#CBD5E1'
              : hitObs.kind === 'standing_tree'
                ? '#4ADE80'
                : '#D6A87C';
          this.spawnBurst(p.x, p.y, impactColor, 5);
          if (p.splashRadius > 0) {
            this.spawnRing(p.x, p.y, p.color, p.splashRadius * 0.85);
            for (const other of this.enemies) {
              const sdx = other.x - p.x;
              const sdy = other.y - p.y;
              const sDist = Math.hypot(sdx, sdy);
              if (sDist <= p.splashRadius) {
                const splashRoll = this.rollCrit(Math.round(p.damage * 0.65));
                const pushStrength = p.kind === 'psychic' ? 120 : 0;
                const invD = sDist > 0.01 ? 1 / sDist : 0;
                this.damageEnemy(
                  other,
                  splashRoll.damage,
                  splashRoll.isCrit ? '#FEF08A' : p.color,
                  sdx * invD * pushStrength,
                  sdy * invD * pushStrength,
                  splashRoll.isCrit,
                  false,
                  true,
                  p.specialCritType,
                  p.attackType
                );
                this.tryInflictStatusFromProjectile(p, other, splashRoll.isCrit, 0.5);
              }
            }
          }
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Volcarona Boss Scorching Sun melts incoming player projectiles just like playable Volcarona!
      let meltedByBossSun = false;
      for (const bs of this.bossSupers) {
        if (bs.effect.kind === 'scorching_sun' && bs.effect.timer > 0) {
          const owner = this.enemies.find((en) => en.id === bs.ownerId);
          const sx = owner ? owner.x : bs.fallbackX;
          const sy = owner ? owner.y : bs.fallbackY;
          if (Math.hypot(p.x - sx, p.y - sy) <= bs.effect.radius + p.radius) {
            bs.effect.meltFlash = 1;
            this.spawnBurst(p.x, p.y, '#FB923C', 5);
            meltedByBossSun = true;
            break;
          }
        }
      }
      if (meltedByBossSun) {
        this.projectiles.splice(i, 1);
        continue;
      }

      let removed = false;
      for (const e of this.enemies) {
        if (p.hitIds.has(e.id)) continue;
        if (e.bossInvulnTimer && e.bossInvulnTimer > 0) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.archetype.radius + p.radius) {
          p.hitIds.add(e.id);
          if (p.slowOnHit) {
            e.slowTimer = Math.max(e.slowTimer, p.slowOnHit);
          }
          if (p.silkSlow) {
            e.silkSlowStacks = Math.min(4, (e.silkSlowStacks ?? 0) + 1);
            e.slowTimer = Math.max(e.slowTimer, 2.5);
          }
          if (p.flinchChance && Math.random() < p.flinchChance) {
            e.paralyzeStunTimer = Math.max(e.paralyzeStunTimer, 0.45);
          }
          if (p.poisonOnHitSec) {
            this.applyStatusToEnemy(e, 'psn', p.poisonOnHitSec, Math.max(5, Math.round(p.damage * 0.32)));
          }
          if (p.hypnotizeOnHit) {
            e.hypnotizedTimer = 3.5;
            this.addDamageNumber(e.x, e.y - e.archetype.radius - 10, 'HIPNOTIZADO!', '#A855F7', 1.0);
          }
          if (p.defenseShredSec) {
            e.defenseShredTimer = Math.max(e.defenseShredTimer ?? 0, p.defenseShredSec);
          }
          if (p.volcaronaBuff) {
            this.volcaronaDanceStacks = Math.min(3, this.volcaronaDanceStacks + 1);
            this.volcaronaDanceTimer = 6.5;
          }
          if (p.leavesFirePatch) {
            this.groundPatches.push({
              x: p.x,
              y: p.y,
              radius: 42,
              life: 2.0,
              maxLife: 2.0,
              kind: 'fire',
              damagePerSec: Math.max(6, Math.round(p.damage * 0.45)),
              tickAccum: 0,
            });
          } else if (p.kind === 'mud_splat' && this.getEffectiveStarter().id === 'wooper') {
            this.groundPatches.push({
              x: p.x,
              y: p.y,
              radius: 44,
              life: 2.4,
              maxLife: 2.4,
              kind: 'mud',
              damagePerSec: 0,
              tickAccum: 0,
            });
          }
          const dirLen = Math.hypot(p.vx, p.vy) || 1;
          const roll = this.rollCrit(p.damage);
          this.damageEnemy(
            e,
            roll.damage,
            roll.isCrit ? '#FEF08A' : p.color,
            (p.vx / dirLen) * p.knockback,
            (p.vy / dirLen) * p.knockback,
            roll.isCrit,
            false,
            true,
            p.specialCritType,
            p.attackType
          );
          this.tryInflictStatusFromProjectile(p, e, roll.isCrit, 1);

          if (p.splashRadius > 0) {
            this.spawnRing(p.x, p.y, p.color, p.splashRadius);
            if (p.kind === 'mud_splat') {
              this.spawnBurst(p.x, p.y, '#78350F', 10);
              this.spawnBurst(p.x, p.y, '#A16207', 6);
            }
            for (const other of this.enemies) {
              if (other.id === e.id) continue;
              const sdx = other.x - p.x;
              const sdy = other.y - p.y;
              const sDist = Math.hypot(sdx, sdy);
              if (sDist <= p.splashRadius) {
                const splashRoll = this.rollCrit(Math.round(p.damage * 0.65));
                const pushStrength =
                  p.kind === 'psychic' ? (this.gameMode === 'pvp' ? 380 : 120) : 0;
                const invD = sDist > 0.01 ? 1 / sDist : 0;
                this.damageEnemy(
                  other,
                  splashRoll.damage,
                  splashRoll.isCrit ? '#FEF08A' : p.color,
                  sdx * invD * pushStrength,
                  sdy * invD * pushStrength,
                  splashRoll.isCrit,
                  false,
                  true,
                  p.specialCritType,
                  p.attackType
                );
                this.tryInflictStatusFromProjectile(p, other, splashRoll.isCrit, 0.55);
              }
            }
          }

          if (p.chainCount > 0 && p.kind === 'electric') {
            let chainSource = e;
            const visited = new Set<number>([e.id]);
            for (let c = 0; c < p.chainCount; c++) {
              const nearest = this.findNearestEnemy(145, chainSource.x, chainSource.y, visited);
              if (!nearest) break;
              visited.add(nearest.id);
              this.pushParticle(
                {
                  x: chainSource.x,
                  y: chainSource.y,
                  tx: nearest.x,
                  ty: nearest.y,
                  vx: 0,
                  vy: 0,
                  size: 2.5,
                  life: 0.16,
                  maxLife: 0.16,
                  color: p.color,
                  shape: 'bolt',
                },
                true
              );
              const chainRoll = this.rollCrit(Math.round(p.damage * 0.7));
              this.damageEnemy(
                nearest,
                chainRoll.damage,
                chainRoll.isCrit ? '#FEF08A' : p.color,
                0,
                0,
                chainRoll.isCrit,
                false,
                true,
                p.specialCritType,
                p.attackType
              );
              this.tryInflictStatusFromProjectile(p, nearest, chainRoll.isCrit, 0.65);
              chainSource = nearest;
            }
          }

          if (p.kind === 'electric_line') {
            this.spawnBurst(e.x, e.y, p.color, 4);
          } else {
            p.pierce--;
            if (p.pierce <= 0) {
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          }
        }
      }
      if (removed) continue;
    }
  }

  private updateSuperEffects(dt: number): void {
    const worldLim = this.worldHalf - 18;

    for (let i = this.activeSupers.length - 1; i >= 0; i--) {
      const eff = this.activeSupers[i];

      switch (eff.kind) {
        case 'flamethrower': {
          eff.timer -= dt;
          eff.angle = this.getResolvedAimAngle();
          eff.tickAccum += dt;
          eff.sfxAccum += dt;

          if (eff.sfxAccum >= 0.24) {
            eff.sfxAccum = 0;
            soundEngine.playAttack('fire');
          }

          if (eff.tickAccum >= 0.13) {
            eff.tickAccum -= 0.13;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const dx = e.x - this.px;
              const dy = e.y - this.py;
              const dist = Math.hypot(dx, dy);
              if (dist > eff.range + e.archetype.radius) continue;
              const ang = Math.atan2(dy, dx);
              const diff = Math.abs(Math.atan2(Math.sin(ang - eff.angle), Math.cos(ang - eff.angle)));
              if (diff <= eff.halfSpread + (dist < 42 ? 0.45 : 0)) {
                const roll = this.rollCrit(eff.damagePerTick);
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : '#FB923C',
                  Math.cos(eff.angle) * 75,
                  Math.sin(eff.angle) * 75,
                  roll.isCrit,
                  true
                );
                this.applyStatusToEnemy(e, 'brn', 4.5, Math.max(8, Math.round(eff.damagePerTick * 0.48)));
              }
            }
          }

          if (eff.timer <= 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'triple_thunder': {
          eff.nextStrikeTimer -= dt;
          for (let v = eff.visuals.length - 1; v >= 0; v--) {
            eff.visuals[v].life -= dt;
            if (eff.visuals[v].life <= 0) {
              eff.visuals.splice(v, 1);
            }
          }

          if (eff.strikesLeft > 0 && eff.nextStrikeTimer <= 0) {
            eff.strikesLeft--;
            eff.nextStrikeTimer = this.gameMode === 'pvp' ? 0.15 : 0.28;

            // Prioritize nearby living bosses/enemies not yet struck, falling back to aim point
            const candidates = this.enemies
              .filter((e) => e.hp > 0 && Math.hypot(e.x - this.px, e.y - this.py) < 470)
              .sort((a, b) => {
                const aNew = eff.struckEnemyIds.has(a.id) ? 1 : 0;
                const bNew = eff.struckEnemyIds.has(b.id) ? 1 : 0;
                if (aNew !== bNew) return aNew - bNew;
                const aBoss = a.archetype.isBoss ? 0 : 1;
                const bBoss = b.archetype.isBoss ? 0 : 1;
                if (aBoss !== bBoss) return aBoss - bBoss;
                return Math.hypot(a.x - this.px, a.y - this.py) - Math.hypot(b.x - this.px, b.y - this.py);
              });

            const target = candidates[0];
            const aimA = this.getResolvedAimAngle();
            const sx = target
              ? target.x
              : Math.max(-worldLim, Math.min(worldLim, this.px + Math.cos(aimA) * (150 + (2 - eff.strikesLeft) * 65)));
            const sy = target
              ? target.y
              : Math.max(-worldLim, Math.min(worldLim, this.py + Math.sin(aimA) * (150 + (2 - eff.strikesLeft) * 65)));
            if (target) eff.struckEnemyIds.add(target.id);

            const boltLife = this.gameMode === 'pvp' ? 0.24 : 0.42;
            eff.visuals.push({
              x: sx,
              y: sy,
              radius: eff.radius,
              life: boltLife,
              maxLife: boltLife,
              seed: Math.random() * 100,
            });

            this.spawnRing(sx, sy, '#FACC15', eff.radius);
            this.spawnBurst(sx, sy, '#FEF08A', 12);
            soundEngine.playAttack('electric');
            this.triggerShake(7, 0.16);

            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              if (Math.hypot(e.x - sx, e.y - sy) <= eff.radius + e.archetype.radius) {
                const roll = this.rollCrit(eff.damage);
                this.damageEnemy(
                  e,
                  roll.damage,
                  '#FEF08A',
                  (e.x - sx) * 1.4,
                  (e.y - sy) * 1.4,
                  roll.isCrit,
                  true
                );
              }
            }
          }

          if (eff.strikesLeft <= 0 && eff.visuals.length === 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'leaf_storm': {
          eff.timer -= dt;
          eff.angle += dt * 7.8;
          eff.deflectFlash = Math.max(0, eff.deflectFlash - dt * 3.8);
          eff.tickAccum += dt;

          if (eff.tickAccum >= 0.22) {
            eff.tickAccum -= 0.22;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const dx = e.x - this.px;
              const dy = e.y - this.py;
              const dist = Math.hypot(dx, dy) || 1;
              if (dist <= eff.radius + e.archetype.radius) {
                const roll = this.rollCrit(eff.damagePerTick);
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : '#4ADE80',
                  (dx / dist) * 140,
                  (dy / dist) * 140,
                  roll.isCrit,
                  true
                );
              }
            }
          }

          if (eff.timer <= 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'hm_surf': {
          eff.life -= dt;
          eff.x += eff.vx * dt;
          eff.y += eff.vy * dt;

          const cosA = Math.cos(eff.angle);
          const sinA = Math.sin(eff.angle);
          // Sweep enemy projectiles away inside the tidal wave
          for (let j = this.enemyProjectiles.length - 1; j >= 0; j--) {
            const ep = this.enemyProjectiles[j];
            const rx = ep.x - eff.x;
            const ry = ep.y - eff.y;
            const fwd = rx * cosA + ry * sinA;
            const side = Math.abs(-rx * sinA + ry * cosA);
            if (Math.abs(fwd) <= 44 + ep.radius && side <= eff.halfWidth + ep.radius) {
              this.spawnBurst(ep.x, ep.y, '#7DD3FC', 4);
              this.enemyProjectiles.splice(j, 1);
            }
          }

          for (const e of this.enemies) {
            if (e.hp <= 0 || eff.hitIds.has(e.id)) continue;
            const rx = e.x - eff.x;
            const ry = e.y - eff.y;
            const fwd = rx * cosA + ry * sinA;
            const side = Math.abs(-rx * sinA + ry * cosA);
            if (Math.abs(fwd) <= 46 + e.archetype.radius && side <= eff.halfWidth + e.archetype.radius) {
              eff.hitIds.add(e.id);
              const roll = this.rollCrit(eff.damage);
              this.damageEnemy(
                e,
                roll.damage,
                roll.isCrit ? '#FEF08A' : '#38BDF8',
                cosA * 480,
                sinA * 480,
                roll.isCrit,
                true
              );
              e.slowTimer = Math.max(e.slowTimer, 2.8);
            }
          }

          if (eff.life <= 0 || this.isOutsidePlayableBounds(eff.x, eff.y, 0)) {
            this.spawnBurst(eff.x, eff.y, '#38BDF8', 10);
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'star_explosion': {
          eff.life -= dt;
          const progress = 1 - Math.max(0, eff.life / eff.maxLife);
          eff.radius = 26 + (eff.maxRadius - 26) * Math.min(1, progress * 1.4);
          if (eff.life <= 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'giant_aura_sphere': {
          eff.life -= dt;
          eff.x += eff.vx * dt;
          eff.y += eff.vy * dt;

          for (const [eid, cd] of eff.hitCooldowns.entries()) {
            if (cd - dt <= 0) eff.hitCooldowns.delete(eid);
            else eff.hitCooldowns.set(eid, cd - dt);
          }

          for (const e of this.enemies) {
            if (e.hp <= 0 || eff.hitCooldowns.has(e.id)) continue;
            if (Math.hypot(e.x - eff.x, e.y - eff.y) <= eff.radius + e.archetype.radius) {
              eff.hitIds.add(e.id);
              eff.hitCooldowns.set(e.id, 0.36);
              const roll = this.rollCrit(eff.damage);
              this.damageEnemy(
                e,
                roll.damage,
                roll.isCrit ? '#FEF08A' : '#60A5FA',
                eff.vx * 0.45,
                eff.vy * 0.45,
                roll.isCrit,
                true
              );
            }
          }

          const outOfBounds = this.isOutsidePlayableBounds(eff.x, eff.y, 16);
          if (eff.life <= 0 || outOfBounds) {
            this.spawnRing(eff.x, eff.y, '#60A5FA', eff.explosionRadius);
            this.spawnBurst(eff.x, eff.y, '#93C5FD', 16);
            soundEngine.playAttack('aura');
            this.triggerShake(7, 0.2);
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const dx = e.x - eff.x;
              const dy = e.y - eff.y;
              const dist = Math.hypot(dx, dy) || 1;
              if (dist <= eff.explosionRadius + e.archetype.radius) {
                const roll = this.rollCrit(eff.explosionDamage);
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : '#93C5FD',
                  (dx / dist) * 280,
                  (dy / dist) * 280,
                  roll.isCrit,
                  true
                );
              }
            }
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'psychic_wave': {
          eff.life -= dt;
          const t = 1 - Math.max(0, eff.life / eff.maxLife);
          eff.radius = 24 + (eff.maxRadius - 24) * (1 - Math.pow(1 - t, 2));

          // Clear enemy projectiles caught inside expanding psychic wave
          for (let j = this.enemyProjectiles.length - 1; j >= 0; j--) {
            const ep = this.enemyProjectiles[j];
            if (Math.hypot(ep.x - eff.x, ep.y - eff.y) <= eff.radius + ep.radius) {
              this.spawnBurst(ep.x, ep.y, '#F472B6', 4);
              this.enemyProjectiles.splice(j, 1);
            }
          }

          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            let dx = e.x - eff.x;
            let dy = e.y - eff.y;
            let dist = Math.hypot(dx, dy);
            if (dist < 0.01) {
              const fallbackAngle = (e.id * 2.39996) % (Math.PI * 2);
              dx = Math.cos(fallbackAngle);
              dy = Math.sin(fallbackAngle);
              dist = 1;
            }
            const ux = dx / dist;
            const uy = dy / dist;

            if (dist <= eff.radius + e.archetype.radius) {
              if (!eff.hitIds.has(e.id)) {
                eff.hitIds.add(e.id);
                const roll = this.rollCrit(eff.damage);
                const pvpPushImpulse = e.pvpPlayerId ? 960 : 0;
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : '#F472B6',
                  ux * pvpPushImpulse,
                  uy * pvpPushImpulse,
                  roll.isCrit,
                  true
                );
                // Strong telekinetic impulse that visibly shoves regular mobs, rocks, and bosses alike
                const directImpulse = e.archetype.isBoss ? 520 : 1120;
                e.knockVx += ux * directImpulse;
                e.knockVy += uy * directImpulse;
                e.slowTimer = Math.max(e.slowTimer, 3.4);
                this.spawnBurst(e.x, e.y, '#F472B6', 5);
              }

              // Continuously sweep caught enemies outward along the expanding wave front
              if (!e.arenaDashTimer || e.arenaDashTimer <= 0) {
                const targetDist = Math.min(eff.maxRadius, eff.radius + e.archetype.radius * 0.55);
                const pushGap = Math.max(0, targetDist - dist);
                if (pushGap > 0.5) {
                  const maxSweep = (e.archetype.isBoss ? 360 : 680) * dt;
                  const step = Math.min(pushGap, maxSweep);
                  const moved = resolveCircleAgainstObstacles(
                    e.x + ux * step,
                    e.y + uy * step,
                    e.archetype.radius,
                    this.obstacles
                  );
                  const clamped = this.clampToPlayableBounds(
                    moved.x,
                    moved.y,
                    e.archetype.radius + 10
                  );
                  e.x = clamped.x;
                  e.y = clamped.y;
                }
                // Maintain outward glide velocity so enemies carry momentum after wave crests
                const minOutVel = e.archetype.isBoss ? 220 : 420;
                const currentOutVel = e.knockVx * ux + e.knockVy * uy;
                if (currentOutVel < minOutVel) {
                  const boost = minOutVel - currentOutVel;
                  e.knockVx += ux * boost;
                  e.knockVy += uy * boost;
                }
              }
            }
          }

          if (eff.life <= 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'shadow_dive': {
          eff.timer -= dt;
          eff.tickAccum += dt;

          if (eff.tickAccum >= 0.25) {
            eff.tickAccum -= 0.25;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const dist = Math.hypot(e.x - this.px, e.y - this.py);
              if (dist <= eff.auraRadius + e.archetype.radius) {
                const roll = this.rollCrit(eff.damagePerTick);
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : '#C084FC',
                  0,
                  0,
                  roll.isCrit,
                  true
                );
                this.applyStatusToEnemy(
                  e,
                  'psn',
                  5.0,
                  Math.max(8, Math.round(eff.damagePerTick * 0.45))
                );
              }
            }
          }

          if (eff.timer <= 0) {
            // Resurface shadow ambush burst!
            this.hurtInvuln = Math.max(
              this.hurtInvuln,
              this.gameMode === 'pvp' ? 0.22 : 0.42
            );
            this.spawnRing(this.px, this.py, '#A855F7', 135);
            this.spawnBurst(this.px, this.py, '#C084FC', 16);
            soundEngine.playAttack('aura');
            this.triggerShake(6, 0.18);

            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const dx = e.x - this.px;
              const dy = e.y - this.py;
              const dist = Math.hypot(dx, dy) || 1;
              if (dist <= 138 + e.archetype.radius) {
                const roll = this.rollCrit(eff.resurfaceDamage);
                this.damageEnemy(
                  e,
                  roll.damage,
                  '#E9D5FF',
                  (dx / dist) * 240,
                  (dy / dist) * 240,
                  roll.isCrit,
                  true
                );
                this.applyStatusToEnemy(e, 'psn', 5.0, Math.max(10, Math.round(eff.resurfaceDamage * 0.25)));
              }
            }
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'ice_beam': {
          eff.life -= dt;
          if (eff.life > eff.maxLife * 0.32) {
            const dxBeam = eff.endX - eff.originX;
            const dyBeam = eff.endY - eff.originY;
            const lenSq = Math.max(1, dxBeam * dxBeam + dyBeam * dyBeam);

            for (const e of this.enemies) {
              if (e.hp <= 0 || eff.hitIds.has(e.id)) continue;
              const tProj = Math.max(
                0,
                Math.min(1, ((e.x - eff.originX) * dxBeam + (e.y - eff.originY) * dyBeam) / lenSq)
              );
              const closestX = eff.originX + dxBeam * tProj;
              const closestY = eff.originY + dyBeam * tProj;
              if (Math.hypot(e.x - closestX, e.y - closestY) <= eff.halfWidth + e.archetype.radius) {
                eff.hitIds.add(e.id);
                const roll = this.rollCrit(eff.damage);
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : '#67E8F9',
                  Math.cos(eff.angle) * 120,
                  Math.sin(eff.angle) * 120,
                  roll.isCrit,
                  true
                );
                // Guaranteed Freeze on every enemy struck!
                this.applyStatusToEnemy(e, 'frz', 3.8);
              }
            }
          }

          if (eff.life <= 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'giant_shadow_ball': {
          eff.life -= dt;
          eff.x += eff.vx * dt;
          eff.y += eff.vy * dt;

          let shouldExplode = eff.life <= 0 || Math.abs(eff.x) > worldLim || Math.abs(eff.y) > worldLim;

          for (const e of this.enemies) {
            if (e.hp <= 0 || eff.hitIds.has(e.id)) continue;
            if (Math.hypot(e.x - eff.x, e.y - eff.y) <= eff.radius + e.archetype.radius) {
              eff.hitIds.add(e.id);
              const roll = this.rollCrit(eff.damage);
              this.damageEnemy(
                e,
                roll.damage,
                roll.isCrit ? '#FEF08A' : '#C084FC',
                eff.vx * 0.45,
                eff.vy * 0.45,
                roll.isCrit,
                true
              );
              eff.pierceLeft--;
              if (eff.pierceLeft <= 0) {
                shouldExplode = true;
                break;
              }
            }
          }

          if (shouldExplode) {
            this.spawnRing(eff.x, eff.y, '#9333EA', eff.explosionRadius);
            this.spawnBurst(eff.x, eff.y, '#C084FC', 16);
            soundEngine.playAttack('aura');
            this.triggerShake(7, 0.2);

            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const dx = e.x - eff.x;
              const dy = e.y - eff.y;
              const dist = Math.hypot(dx, dy) || 1;
              if (dist <= eff.explosionRadius + e.archetype.radius) {
                const roll = this.rollCrit(Math.round(eff.damage * 0.92));
                this.damageEnemy(
                  e,
                  roll.damage,
                  '#E9D5FF',
                  (dx / dist) * 260,
                  (dy / dist) * 260,
                  roll.isCrit,
                  true
                );
              }
            }
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'x_scissor': {
          eff.life -= dt;
          if (eff.life <= 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'wisp_crescent': {
          eff.life -= dt;
          eff.x += eff.vx * dt;
          eff.y += eff.vy * dt;

          // Destroy incoming enemy projectiles caught inside the advancing crescent wave
          for (let j = this.enemyProjectiles.length - 1; j >= 0; j--) {
            const ep = this.enemyProjectiles[j];
            if (Math.hypot(ep.x - eff.x, ep.y - eff.y) <= eff.radius + ep.radius) {
              this.spawnBurst(ep.x, ep.y, eff.isShiny ? '#FACC15' : '#FB923C', 5);
              this.enemyProjectiles.splice(j, 1);
            }
          }

          const dirX = Math.cos(eff.angle);
          const dirY = Math.sin(eff.angle);
          for (const e of this.enemies) {
            if (e.hp <= 0 || eff.hitIds.has(e.id)) continue;
            const dx = e.x - eff.x;
            const dy = e.y - eff.y;
            const dist = Math.hypot(dx, dy);
            if (dist <= eff.radius + e.archetype.radius) {
              eff.hitIds.add(e.id);
              const roll = this.rollCrit(eff.damage);
              const dLen = dist || 1;
              const pushX = dirX * 220 + (dx / dLen) * 110;
              const pushY = dirY * 220 + (dy / dLen) * 110;
              this.damageEnemy(
                e,
                roll.damage,
                roll.isCrit ? '#FEF08A' : eff.isShiny ? '#FB7185' : '#C084FC',
                pushX,
                pushY,
                roll.isCrit,
                true
              );
              if (e.hp > 0) {
                this.applyStatusToEnemy(
                  e,
                  'brn',
                  6.0,
                  Math.max(10, Math.round(eff.damage * 0.28))
                );
              }
              this.spawnBurst(e.x, e.y, eff.isShiny ? '#FACC15' : '#FB923C', 6);
            }
          }

          if (eff.life <= 0 || this.isOutsidePlayableBounds(eff.x, eff.y, -70)) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'mega_dragon_meteor': {
          let anyRemaining = false;
          for (const m of eff.meteors) {
            if (!m.impacted) {
              anyRemaining = true;
              m.delay -= dt;
              if (m.delay <= 0) {
                m.impacted = true;
                m.craterLife = m.craterMaxLife;
                this.spawnRing(m.x, m.y, m.isMain ? '#F472B6' : '#FB923C', m.radius);
                this.spawnBurst(m.x, m.y, m.isMain ? '#F59E0B' : '#F472B6', m.isMain ? 22 : 12);
                soundEngine.playAttack('fire');
                this.triggerShake(m.isMain ? 10 : 5.5, m.isMain ? 0.32 : 0.16);

                for (const e of this.enemies) {
                  if (e.hp <= 0) continue;
                  const dx = e.x - m.x;
                  const dy = e.y - m.y;
                  const dist = Math.hypot(dx, dy) || 1;
                  if (dist <= m.radius + e.archetype.radius) {
                    const roll = this.rollCrit(m.damage);
                    this.damageEnemy(
                      e,
                      roll.damage,
                      roll.isCrit ? '#FEF08A' : '#F472B6',
                      (dx / dist) * (m.isMain ? 300 : 180),
                      (dy / dist) * (m.isMain ? 300 : 180),
                      roll.isCrit,
                      true
                    );
                    this.applyStatusToEnemy(e, 'brn', 4.6, Math.max(10, Math.round(m.damage * 0.22)));
                  }
                }
              }
            } else if (m.craterLife > 0) {
              anyRemaining = true;
              m.craterLife = Math.max(0, m.craterLife - dt);
            }
          }

          if (!anyRemaining) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'storm_clouds': {
          eff.timer -= dt;
          for (let b = eff.bolts.length - 1; b >= 0; b--) {
            eff.bolts[b].life -= dt;
            if (eff.bolts[b].life <= 0) {
              eff.bolts.splice(b, 1);
            }
          }

          const claimedIds = new Set<number>();
          const cloudLim = this.worldHalf - 48;

          for (let cIdx = 0; cIdx < eff.clouds.length; cIdx++) {
            const cloud = eff.clouds[cIdx];
            if (cloud.flashTimer > 0) {
              cloud.flashTimer = Math.max(0, cloud.flashTimer - dt);
            }

            // Pick a distinct enemy near Mareep (or the cloud) so the 3 storm clouds cover the horde
            let target =
              cloud.targetEnemyId !== null
                ? this.enemies.find(
                    (en) =>
                      en.id === cloud.targetEnemyId &&
                      en.hp > 0 &&
                      !claimedIds.has(en.id)
                  ) ?? null
                : null;

            if (!target && this.enemies.length > 0) {
              const candidates = this.enemies
                .filter(
                  (en) =>
                    en.hp > 0 &&
                    Math.hypot(en.x - this.px, en.y - this.py) < 540
                )
                .sort((a, b) => {
                  const aClaimed = claimedIds.has(a.id) ? 1 : 0;
                  const bClaimed = claimedIds.has(b.id) ? 1 : 0;
                  if (aClaimed !== bClaimed) return aClaimed - bClaimed;
                  const aBoss = a.archetype.isBoss ? 0 : 1;
                  const bBoss = b.archetype.isBoss ? 0 : 1;
                  if (aBoss !== bBoss) return aBoss - bBoss;
                  return (
                    Math.hypot(a.x - cloud.x, a.y - cloud.y) -
                    Math.hypot(b.x - cloud.x, b.y - cloud.y)
                  );
                });
              target = candidates[0] ?? null;
            }

            if (target) {
              cloud.targetEnemyId = target.id;
              claimedIds.add(target.id);
              const tx = target.x + Math.cos(this.ambientTime * 1.6 + cloud.hoverSeed) * 14;
              const ty = target.y + Math.sin(this.ambientTime * 1.6 + cloud.hoverSeed) * 10;
              const dx = tx - cloud.x;
              const dy = ty - cloud.y;
              const dist = Math.hypot(dx, dy);
              if (dist > 4) {
                const step = Math.min(dist, 155 * dt);
                cloud.x += (dx / dist) * step;
                cloud.y += (dy / dist) * step;
              }
            } else {
              cloud.targetEnemyId = null;
              const cloudCount = Math.max(1, eff.clouds.length);
              const orbitAngle = this.ambientTime * 0.95 + (cIdx * Math.PI * 2) / cloudCount;
              const tx = Math.max(-cloudLim, Math.min(cloudLim, this.px + Math.cos(orbitAngle) * 125));
              const ty = Math.max(-cloudLim, Math.min(cloudLim, this.py + Math.sin(orbitAngle) * 125));
              cloud.x += (tx - cloud.x) * Math.min(1, dt * 2.4);
              cloud.y += (ty - cloud.y) * Math.min(1, dt * 2.4);
            }

            cloud.x = Math.max(-cloudLim, Math.min(cloudLim, cloud.x));
            cloud.y = Math.max(-cloudLim, Math.min(cloudLim, cloud.y));

            cloud.strikeTimer -= dt;
            if (cloud.strikeTimer <= 0 && eff.timer > 0) {
              cloud.strikeTimer = 0.44;
              const hitEnemies = this.enemies.filter(
                (en) =>
                  en.hp > 0 &&
                  Math.hypot(en.x - cloud.x, en.y - cloud.y) <=
                    eff.strikeRadius + en.archetype.radius
              );
              if (hitEnemies.length > 0 || target) {
                const strikeX = hitEnemies[0]?.x ?? target?.x ?? cloud.x;
                const strikeY = hitEnemies[0]?.y ?? target?.y ?? cloud.y;
                cloud.flashTimer = 0.24;
                eff.bolts.push({
                  fromX: cloud.x,
                  fromY: cloud.y - 62,
                  toX: strikeX,
                  toY: strikeY,
                  radius: eff.strikeRadius * 0.72,
                  life: 0.24,
                  maxLife: 0.24,
                  seed: Math.random() * 100,
                });
                this.spawnBurst(
                  strikeX,
                  strikeY,
                  eff.isShiny ? '#F472B6' : '#FEF08A',
                  7
                );
                soundEngine.playAttack('electric');

                for (const e of hitEnemies) {
                  const roll = this.rollCrit(eff.damage);
                  const dx = e.x - strikeX;
                  const dy = e.y - strikeY;
                  const d = Math.hypot(dx, dy) || 1;
                  this.damageEnemy(
                    e,
                    roll.damage,
                    roll.isCrit ? '#FFFFFF' : eff.isShiny ? '#F472B6' : '#FEF08A',
                    (dx / d) * 125,
                    (dy / d) * 125,
                    roll.isCrit,
                    true
                  );
                  if (e.hp > 0 && (roll.isCrit || Math.random() < 0.25)) {
                    this.applyStatusToEnemy(e, 'par', 2.4);
                  }
                }
              } else {
                cloud.strikeTimer = 0.16;
              }
            }
          }

          if (eff.timer <= 0 && eff.bolts.length === 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'rookidee_swoop': {
          eff.timer = Math.max(0, eff.timer - dt);
          const progress = Math.max(0, Math.min(1, 1 - eff.timer / Math.max(0.01, eff.maxTimer)));
          this.px = eff.startX + (eff.targetX - eff.startX) * progress;
          this.py = eff.startY + (eff.targetY - eff.startY) * progress;

          if (!this.reducedMotion && Math.random() < dt * 26) {
            const liftY = Math.sin(progress * Math.PI) * 112;
            this.pushParticle({
              x: this.px + (Math.random() - 0.5) * 16,
              y: this.py - liftY + (Math.random() - 0.5) * 12,
              vx: (Math.random() - 0.5) * 45,
              vy: 28 + Math.random() * 25,
              drag: 0.92,
              size: 3.5 + Math.random() * 2,
              life: 0.24,
              maxLife: 0.24,
              color: eff.isShiny ? '#FEF08A' : '#7DD3FC',
              shape: 'spark',
            });
          }

          if (eff.timer <= 0 && !eff.landingTriggered) {
            eff.landingTriggered = true;
            const resolved = resolveCircleAgainstObstacles(eff.targetX, eff.targetY, 15, this.obstacles);
            const finalPos = this.clampToPlayableBounds(resolved.x, resolved.y, 34);
            this.px = finalPos.x;
            this.py = finalPos.y;
            this.hurtInvuln = Math.max(this.hurtInvuln, 0.34);

            // Second 360° ring of 14 feather daggers on landing!
            this.fireFeatherDaggerRing(this.px, this.py, 14, eff.daggerDamage);
            this.spawnRing(this.px, this.py, eff.isShiny ? '#FACC15' : '#38BDF8', 110);
            this.spawnBurst(this.px, this.py, eff.isShiny ? '#FEF08A' : '#E0F2FE', 16);
            soundEngine.playAttack('flying');
            this.triggerShake(6.5, 0.2);

            // Subtle landing gust knockback (no poison)
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const dx = e.x - this.px;
              const dy = e.y - this.py;
              const d = Math.hypot(dx, dy) || 1;
              if (d <= 88 + e.archetype.radius) {
                const roll = this.rollCrit(Math.round(eff.daggerDamage * 0.85));
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : '#7DD3FC',
                  (dx / d) * 210,
                  (dy / d) * 210,
                  roll.isCrit,
                  true
                );
              }
            }
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'aegislash_triple_slash': {
          let anyAlive = false;
          for (const s of eff.slashes) {
            if (!s.fired) {
              anyAlive = true;
              s.delay -= dt;
              if (s.delay <= 0) {
                s.fired = true;
                s.originX = this.px;
                s.originY = this.py;
                this.dirRow = spriteCollab.directionFromVector(Math.cos(s.angle), Math.sin(s.angle));

                const cosA = Math.cos(s.angle);
                const sinA = Math.sin(s.angle);
                const slashCol = eff.isShiny ? '#EF4444' : '#EAB308';

                // Hit all enemies inside the giant directional blade wave
                for (const e of this.enemies) {
                  if (e.hp <= 0) continue;
                  const rx = e.x - s.originX;
                  const ry = e.y - s.originY;
                  const proj = rx * cosA + ry * sinA;
                  const perp = Math.abs(-rx * sinA + ry * cosA);
                  if (
                    proj >= -16 - e.archetype.radius &&
                    proj <= s.range + e.archetype.radius &&
                    perp <= s.halfWidth + e.archetype.radius
                  ) {
                    const roll = s.isFinisher
                      ? { damage: Math.round(s.damage * 1.45), isCrit: true }
                      : this.rollCrit(s.damage);
                    this.damageEnemy(
                      e,
                      roll.damage,
                      roll.isCrit ? '#FEF08A' : slashCol,
                      cosA * (s.isFinisher ? 260 : 175),
                      sinA * (s.isFinisher ? 260 : 175),
                      roll.isCrit,
                      true,
                      true,
                      'steel'
                    );
                    if (!this.reducedMotion) {
                      this.pushParticle({
                        x: e.x,
                        y: e.y,
                        vx: 0,
                        vy: 0,
                        size: s.isFinisher ? 28 : 22,
                        life: 0.16,
                        maxLife: 0.16,
                        color: '#FEF08A',
                        shape: 'slash',
                        angle: s.angle,
                      });
                    }
                  }
                }

                // Slice enemy projectiles caught in the royal slash!
                let sliced = 0;
                for (let j = this.enemyProjectiles.length - 1; j >= 0; j--) {
                  const ep = this.enemyProjectiles[j];
                  const rx = ep.x - s.originX;
                  const ry = ep.y - s.originY;
                  const proj = rx * cosA + ry * sinA;
                  const perp = Math.abs(-rx * sinA + ry * cosA);
                  if (proj >= -12 && proj <= s.range + ep.radius && perp <= s.halfWidth + ep.radius) {
                    this.spawnBurst(ep.x, ep.y, '#FEF08A', 4);
                    this.enemyProjectiles.splice(j, 1);
                    sliced++;
                  }
                }
                if (sliced > 0) soundEngine.playLeafDeflect();
                soundEngine.playMeleeSlash(s.isFinisher);
                this.triggerShake(s.isFinisher ? 7.5 : 4.5, s.isFinisher ? 0.2 : 0.12);
              }
            } else if (s.life > 0) {
              s.life = Math.max(0, s.life - dt);
              if (s.life > 0) anyAlive = true;
            }
          }
          if (!anyAlive) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'sandile_quicksand': {
          eff.timer = Math.max(0, eff.timer - dt);
          eff.tickAccum += dt;
          const shouldDealDamage = eff.tickAccum >= 0.45;
          if (shouldDealDamage) {
            eff.tickAccum -= 0.45;
          }

          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            const dx = this.px - e.x;
            const dy = this.py - e.y;
            const dist = Math.hypot(dx, dy);
            if (dist <= eff.radius + e.archetype.radius) {
              // Continuously bog down & slow enemies trapped in the quicksand
              e.slowTimer = Math.max(e.slowTimer, 0.75);
              if (dist > 44 && e.freezeTimer <= 0 && e.sleepTimer <= 0) {
                const pullSpeed = e.archetype.isBoss ? 14 : 34;
                e.x += (dx / dist) * pullSpeed * dt;
                e.y += (dy / dist) * pullSpeed * dt;
              }
              if (shouldDealDamage) {
                const roll = this.rollCrit(eff.damagePerTick);
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : '#F59E0B',
                  0,
                  0,
                  roll.isCrit,
                  true,
                  true,
                  'ground'
                );
                if (!this.reducedMotion && Math.random() < 0.7) {
                  this.spawnBurst(e.x, e.y + e.archetype.radius * 0.4, '#D97706', 3);
                }
              }
            }
          }

          if (eff.timer <= 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'slakoth_nap': {
          eff.timer = Math.max(0, eff.timer - dt);
          if (eff.timer <= 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'arceus_elemental_beam': {
          eff.life = Math.max(0, eff.life - dt);
          if (eff.life > eff.maxLife * 0.22) {
            const dx = eff.endX - eff.originX;
            const dy = eff.endY - eff.originY;
            const lenSq = dx * dx + dy * dy || 1;
            const hitColorByElem: Record<ArceusBeamElement, string> = {
              grass: '#4ADE80',
              fire: '#FB923C',
              ice: '#7DD3FC',
              electric: '#FACC15',
              fairy: '#F472B6',
              normal: '#E0E7FF',
              poison: '#C084FC',
              dragon: '#A5B4FC',
            };
            const specialTypeByElem: Record<ArceusBeamElement, PokemonTypeId> = {
              grass: 'grass',
              fire: 'fire',
              ice: 'ice',
              electric: 'electric',
              fairy: 'psychic',
              normal: 'normal',
              poison: 'ghost',
              dragon: 'dragon',
            };
            const hitColor = hitColorByElem[eff.element];
            const critType = specialTypeByElem[eff.element];

            for (const e of this.enemies) {
              if (e.hp <= 0 || eff.hitIds.has(e.id)) continue;
              const t = Math.max(
                0,
                Math.min(1, ((e.x - eff.originX) * dx + (e.y - eff.originY) * dy) / lenSq)
              );
              const px = eff.originX + dx * t;
              const py = eff.originY + dy * t;
              const dist = Math.hypot(e.x - px, e.y - py);
              if (dist <= eff.halfWidth + e.archetype.radius) {
                eff.hitIds.add(e.id);
                const roll =
                  eff.element === 'dragon'
                    ? { damage: Math.round(eff.damage * 1.25), isCrit: true }
                    : this.rollCrit(eff.damage);
                const kbForce = eff.element === 'dragon' ? 240 : 120;
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : hitColor,
                  Math.cos(eff.angle) * kbForce,
                  Math.sin(eff.angle) * kbForce,
                  roll.isCrit,
                  true,
                  true,
                  critType,
                  eff.element
                );
                this.spawnBurst(e.x, e.y, hitColor, 8);

                if (eff.element === 'grass') {
                  // Siphons bonus healing for up to 6 targets struck
                  if (eff.hitIds.size <= 6) {
                    const bonusHeal = Math.max(4, Math.round(this.maxHp * 0.04));
                    const prevHp = this.hp;
                    this.hp = Math.min(this.maxHp, this.hp + bonusHeal);
                    if (this.hp > prevHp) {
                      this.addDamageNumber(
                        this.px + (Math.random() - 0.5) * 18,
                        this.py - 28,
                        `+${this.hp - prevHp} HP`,
                        '#86EFAC',
                        0.95
                      );
                    }
                  }
                } else if (e.hp > 0) {
                  if (eff.element === 'fire') {
                    this.applyStatusToEnemy(
                      e,
                      'brn',
                      5.5,
                      Math.max(8, Math.round(eff.damage * 0.24))
                    );
                  } else if (eff.element === 'ice') {
                    this.applyStatusToEnemy(e, 'frz', 4.0);
                  } else if (eff.element === 'electric') {
                    this.applyStatusToEnemy(e, 'par', 4.6);
                    e.paralyzeStunTimer = Math.max(
                      e.paralyzeStunTimer,
                      e.archetype.isBoss ? 0.85 : 1.4
                    );
                  } else if (eff.element === 'fairy') {
                    this.applyStatusToEnemy(e, 'cnf', 4.5);
                  } else if (eff.element === 'normal') {
                    this.applyStatusToEnemy(e, 'slp', 4.6);
                  } else if (eff.element === 'poison') {
                    this.applyStatusToEnemy(
                      e,
                      'psn',
                      6.0,
                      Math.max(7, Math.round(eff.damage * 0.22))
                    );
                  }
                }
              }
            }
          }
          if (eff.life <= 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'mega_water_shuriken': {
          eff.life = Math.max(0, eff.life - dt);
          eff.spinAngle += dt * 19;

          // Tick down per-enemy slice cooldowns so it can weave across crowds & re-cut bosses
          for (const [eid, rem] of eff.hitCooldowns.entries()) {
            const next = rem - dt;
            if (next <= 0) eff.hitCooldowns.delete(eid);
            else eff.hitCooldowns.set(eid, next);
          }

          // Acquire or update homing target (prefer living enemy not on hit cooldown)
          let target: EnemyEntity | null = null;
          if (eff.targetEnemyId !== null) {
            const locked = this.enemies.find(
              (en) => en.id === eff.targetEnemyId && en.hp > 0 && !eff.hitCooldowns.has(en.id)
            );
            if (locked) target = locked;
          }
          if (!target) {
            let bestDist = Infinity;
            let fallbackEnemy: EnemyEntity | null = null;
            let fallbackDist = Infinity;
            for (const en of this.enemies) {
              if (en.hp <= 0) continue;
              const d = Math.hypot(en.x - eff.x, en.y - eff.y);
              if (!eff.hitCooldowns.has(en.id) && d < bestDist) {
                bestDist = d;
                target = en;
              } else if (d < fallbackDist) {
                fallbackDist = d;
                fallbackEnemy = en;
              }
            }
            if (!target) target = fallbackEnemy;
            eff.targetEnemyId = target ? target.id : null;
          }

          // Smooth high-agility homing steering toward the locked enemy
          if (target) {
            const curAngle = Math.atan2(eff.vy, eff.vx);
            const desiredAngle = Math.atan2(target.y - eff.y, target.x - eff.x);
            let diff = desiredAngle - curAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const maxTurn = 8.4 * dt;
            const nextAngle =
              curAngle + Math.max(-maxTurn, Math.min(maxTurn, diff));
            eff.vx = Math.cos(nextAngle) * eff.speed;
            eff.vy = Math.sin(nextAngle) * eff.speed;
          }

          eff.x += eff.vx * dt;
          eff.y += eff.vy * dt;

          // Softly rebound inside playable arena walls so the homing shuriken never gets lost outside
          const margin = eff.radius * 0.6;
          if (eff.x < -worldLim + margin) {
            eff.x = -worldLim + margin;
            eff.vx = Math.abs(eff.vx);
          } else if (eff.x > worldLim - margin) {
            eff.x = worldLim - margin;
            eff.vx = -Math.abs(eff.vx);
          }
          if (eff.y < -worldLim + margin) {
            eff.y = -worldLim + margin;
            eff.vy = Math.abs(eff.vy);
          } else if (eff.y > worldLim - margin) {
            eff.y = worldLim - margin;
            eff.vy = -Math.abs(eff.vy);
          }

          // Record hydro ribbon trail
          const lastPt = eff.trail[eff.trail.length - 1];
          if (!lastPt || Math.hypot(eff.x - lastPt.x, eff.y - lastPt.y) >= 10) {
            eff.trail.push({ x: eff.x, y: eff.y });
            if (eff.trail.length > 18) eff.trail.shift();
          }

          // Slice enemies along the shuriken's path with splash bursts & brief slow
          const hitTint = eff.isShiny ? '#FB7185' : '#38BDF8';
          for (const e of this.enemies) {
            if (e.hp <= 0 || eff.hitCooldowns.has(e.id)) continue;
            const dist = Math.hypot(e.x - eff.x, e.y - eff.y);
            if (dist <= eff.radius + e.archetype.radius) {
              eff.hitCooldowns.set(e.id, 0.28);
              const roll = this.rollCrit(eff.damage);
              const dirLen = Math.hypot(eff.vx, eff.vy) || 1;
              this.damageEnemy(
                e,
                roll.damage,
                roll.isCrit ? '#FEF08A' : hitTint,
                (eff.vx / dirLen) * 95,
                (eff.vy / dirLen) * 95,
                roll.isCrit,
                true,
                true,
                'water'
              );
              e.slowTimer = Math.max(e.slowTimer, 1.6);
              this.spawnBurst(e.x, e.y, hitTint, 8);
              this.spawnRing(e.x, e.y, '#7DD3FC', eff.splashRadius);
              soundEngine.playAttack('shuriken');

              // Small hydro-splash damage around the slice impact
              for (const other of this.enemies) {
                if (other.id === e.id || other.hp <= 0) continue;
                if (Math.hypot(other.x - e.x, other.y - e.y) <= eff.splashRadius) {
                  const sRoll = this.rollCrit(Math.round(eff.damage * 0.45));
                  this.damageEnemy(
                    other,
                    sRoll.damage,
                    sRoll.isCrit ? '#FEF08A' : '#7DD3FC',
                    0,
                    0,
                    sRoll.isCrit,
                    true,
                    true,
                    'water'
                  );
                  other.slowTimer = Math.max(other.slowTimer, 1.1);
                }
              }

              // Re-evaluate next lock target so it zips to the next enemy cleanly
              if (eff.targetEnemyId === e.id) {
                eff.targetEnemyId = null;
              }
            }
          }

          if (eff.life <= 0) {
            this.spawnRing(eff.x, eff.y, hitTint, eff.radius * 1.9);
            this.spawnBurst(eff.x, eff.y, '#E0F2FE', 14);
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'iron_armor': {
          eff.pulseTime += dt;
          if (this.playerArmorHp <= 0 || this.playerArmorMaxHp <= 0) {
            this.activeSupers.splice(i, 1);
          } else {
            eff.armorRatio = Math.max(0, Math.min(1, this.playerArmorHp / this.playerArmorMaxHp));
          }
          break;
        }

        case 'giant_bone': {
          eff.life = Math.max(0, eff.life - dt);
          eff.spinAngle += dt * 16;

          if (!eff.returning && eff.life < eff.maxLife * 0.56) {
            eff.returning = true;
            eff.hitIds.clear();
            this.spawnRing(eff.x, eff.y, eff.isShiny ? '#A3E635' : '#F59E0B', eff.radius * 1.45);
          }

          if (eff.returning) {
            const dx = this.px - eff.x;
            const dy = this.py - eff.y;
            const distToPlayer = Math.hypot(dx, dy) || 1;
            const retSpd = eff.speed * 1.18;
            eff.vx = (dx / distToPlayer) * retSpd;
            eff.vy = (dy / distToPlayer) * retSpd;
            if (distToPlayer < 34) {
              this.spawnRing(this.px, this.py, '#FEF3C7', 42);
              this.activeSupers.splice(i, 1);
              continue;
            }
          }

          eff.x += eff.vx * dt;
          eff.y += eff.vy * dt;

          // Rebound off arena edge smoothly into return phase
          const edgeLim = worldLim - eff.radius * 0.5;
          if (
            !eff.returning &&
            (eff.x < -edgeLim || eff.x > edgeLim || eff.y < -edgeLim || eff.y > edgeLim)
          ) {
            eff.x = Math.max(-edgeLim, Math.min(edgeLim, eff.x));
            eff.y = Math.max(-edgeLim, Math.min(edgeLim, eff.y));
            eff.returning = true;
            eff.hitIds.clear();
            this.spawnRing(eff.x, eff.y, '#F59E0B', eff.radius * 1.5);
          }

          const lastPt = eff.trail[eff.trail.length - 1];
          if (!lastPt || Math.hypot(eff.x - lastPt.x, eff.y - lastPt.y) >= 12) {
            eff.trail.push({ x: eff.x, y: eff.y });
            if (eff.trail.length > 16) eff.trail.shift();
          }

          const boneTint = eff.isShiny ? '#A3E635' : '#F59E0B';
          for (const e of this.enemies) {
            if (e.hp <= 0 || eff.hitIds.has(e.id)) continue;
            if (Math.hypot(e.x - eff.x, e.y - eff.y) <= eff.radius + e.archetype.radius) {
              eff.hitIds.add(e.id);
              const roll = this.rollCrit(eff.damage);
              const dirLen = Math.hypot(eff.vx, eff.vy) || 1;
              this.damageEnemy(
                e,
                roll.damage,
                roll.isCrit ? '#FEF08A' : boneTint,
                (eff.vx / dirLen) * 260,
                (eff.vy / dirLen) * 260,
                roll.isCrit,
                true,
                true,
                'ground'
              );
              this.spawnBurst(e.x, e.y, '#FEF3C7', 10);
              this.spawnRing(e.x, e.y, boneTint, 46);
              this.triggerShake(4.2, 0.12);
            }
          }

          if (eff.life <= 0) {
            this.spawnRing(eff.x, eff.y, boneTint, eff.radius * 1.4);
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'repulsion_beam': {
          // Magnemite Super: 3s continuous aimed electric repulsion cone (Flamethrower-style)
          eff.timer = Math.max(0, eff.timer - dt);
          const targetAngle = this.getResolvedAimAngle();
          const angleDiff = Math.atan2(
            Math.sin(targetAngle - eff.angle),
            Math.cos(targetAngle - eff.angle)
          );
          eff.angle += angleDiff * Math.min(1, dt * 13);
          this.facingX = Math.cos(eff.angle);
          this.facingY = Math.sin(eff.angle);
          this.dirRow = spriteCollab.directionFromVector(this.facingX, this.facingY);

          eff.sfxAccum += dt;
          if (eff.sfxAccum >= 0.24) {
            eff.sfxAccum = 0;
            soundEngine.playAttack('electric');
          }

          // Deflect enemy projectiles caught inside the repulsion beam cone
          for (let j = this.enemyProjectiles.length - 1; j >= 0; j--) {
            const ep = this.enemyProjectiles[j];
            const dx = ep.x - this.px;
            const dy = ep.y - this.py;
            const dist = Math.hypot(dx, dy);
            if (dist <= eff.range + ep.radius) {
              const a = Math.atan2(dy, dx);
              const dA = Math.abs(Math.atan2(Math.sin(a - eff.angle), Math.cos(a - eff.angle)));
              if (dA <= eff.halfSpread + 0.14) {
                this.spawnBurst(ep.x, ep.y, '#7DD3FC', 4);
                this.enemyProjectiles.splice(j, 1);
              }
            }
          }

          eff.tickAccum += dt;
          if (eff.tickAccum >= 0.14) {
            eff.tickAccum -= 0.14;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const dx = e.x - this.px;
              const dy = e.y - this.py;
              const dist = Math.hypot(dx, dy) || 1;
              if (dist > eff.range + e.archetype.radius) continue;
              const toEnemy = Math.atan2(dy, dx);
              const dA = Math.abs(
                Math.atan2(Math.sin(toEnemy - eff.angle), Math.cos(toEnemy - eff.angle))
              );
              if (dA <= eff.halfSpread + (dist < 48 ? 0.5 : 0.1)) {
                const roll = this.rollCrit(eff.damagePerTick);
                const pushMult = e.archetype.isBoss ? 0.42 : 1.0;
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : '#38BDF8',
                  (dx / dist) * eff.pushForce * pushMult,
                  (dy / dist) * eff.pushForce * pushMult,
                  roll.isCrit,
                  true,
                  true,
                  'electric'
                );
                // Additional immediate smooth repulsion displacement on PvE enemies
                if (!e.pvpPlayerId && e.hp > 0) {
                  const stepPush = (e.archetype.isBoss ? 14 : 30);
                  e.x += (dx / dist) * stepPush;
                  e.y += (dy / dist) * stepPush;
                }
              }
            }
          }

          if (eff.timer <= 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'zorua_mega_dash': {
          // Zorua Super: unstoppable shadow mega dash damaging every enemy passed through
          eff.timer = Math.max(0, eff.timer - dt);
          this.px += eff.vx * dt;
          this.py += eff.vy * dt;
          const resolved = resolveCircleAgainstObstacles(this.px, this.py, 15, this.obstacles);
          const clamped = this.clampToPlayableBounds(resolved.x, resolved.y, 34);
          this.px = clamped.x;
          this.py = clamped.y;

          this.dashGhosts.push({
            x: this.px,
            y: this.py,
            dirRow: this.dirRow,
            alpha: 0.72,
          });
          const lastPt = eff.trail[eff.trail.length - 1];
          if (!lastPt || Math.hypot(this.px - lastPt.x, this.py - lastPt.y) >= 12) {
            eff.trail.push({ x: this.px, y: this.py });
            if (eff.trail.length > 18) eff.trail.shift();
          }

          const tint = eff.isShiny ? '#38BDF8' : '#E11D48';
          for (const e of this.enemies) {
            if (e.hp <= 0 || eff.hitIds.has(e.id)) continue;
            const dist = Math.hypot(e.x - this.px, e.y - this.py);
            if (dist <= eff.hitRadius + e.archetype.radius) {
              eff.hitIds.add(e.id);
              const roll = this.rollCrit(eff.damage);
              const spd = Math.hypot(eff.vx, eff.vy) || 1;
              this.damageEnemy(
                e,
                roll.damage,
                roll.isCrit ? '#FEF08A' : tint,
                (eff.vx / spd) * 280,
                (eff.vy / spd) * 280,
                roll.isCrit,
                true,
                true,
                'dark'
              );
              this.spawnBurst(e.x, e.y, tint, 12);
              this.spawnRing(e.x, e.y, tint, 44);
              soundEngine.playMeleeSlash(true);
              this.triggerShake(5.4, 0.14);
            }
          }

          if (eff.timer <= 0) {
            this.spawnRing(this.px, this.py, tint, 58);
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'sonic_waves': {
          // Shinx (1.5s stun) & Zubat (confusion + brief stun) multi-ring sonic waves
          if (eff.wavesLeft > 0) {
            eff.nextWaveTimer -= dt;
            if (eff.nextWaveTimer <= 0) {
              eff.wavesLeft -= 1;
              eff.nextWaveTimer = 0.24;
              eff.rings.push({
                x: this.px,
                y: this.py,
                radius: 18,
                maxRadius: eff.maxRadius,
                life: 0.44,
                maxLife: 0.44,
                hitIds: new Set<number>(),
              });
              soundEngine.playAttack(eff.variant === 'shinx' ? 'electric' : 'flying');
            }
          }

          const isShinx = eff.variant === 'shinx';
          const waveCol = isShinx
            ? eff.isShiny
              ? '#FACC15'
              : '#38BDF8'
            : eff.isShiny
              ? '#4ADE80'
              : '#818CF8';

          for (let rIdx = eff.rings.length - 1; rIdx >= 0; rIdx--) {
            const ring = eff.rings[rIdx];
            ring.life = Math.max(0, ring.life - dt);
            const prog = 1 - ring.life / Math.max(0.01, ring.maxLife);
            ring.radius = 18 + (ring.maxRadius - 18) * prog;

            for (const e of this.enemies) {
              if (e.hp <= 0 || ring.hitIds.has(e.id)) continue;
              const dx = e.x - ring.x;
              const dy = e.y - ring.y;
              const d = Math.hypot(dx, dy) || 1;
              if (d <= ring.radius + e.archetype.radius) {
                ring.hitIds.add(e.id);
                const roll = this.rollCrit(eff.damage);
                this.damageEnemy(
                  e,
                  roll.damage,
                  roll.isCrit ? '#FEF08A' : waveCol,
                  (dx / d) * 145,
                  (dy / d) * 145,
                  roll.isCrit,
                  true,
                  true,
                  isShinx ? 'electric' : 'flying'
                );
                if (e.hp > 0) {
                  if (e.pvpPlayerId && this.gameMode === 'pvp') {
                    if (!this.isPvpIntermission() && !this.pvpEliminated) {
                      arenaCoopClient.sendPvpHit({
                        targetId: e.pvpPlayerId,
                        damage: 1,
                        knockVx: 0,
                        knockVy: 0,
                        color: waveCol,
                        isCrit: false,
                        attackType: isShinx ? 'electric' : 'flying',
                        fromSuper: true,
                        status: isShinx ? 'par' : 'cnf',
                        statusDuration: eff.stunSec,
                        pvpRound: this.pvpRound,
                      });
                    }
                  } else if (isShinx) {
                    this.applyStatusToEnemy(e, 'par', Math.max(2.0, eff.stunSec + 0.5));
                    e.paralyzeStunTimer = Math.max(e.paralyzeStunTimer, eff.stunSec);
                  } else {
                    this.applyStatusToEnemy(e, 'cnf', 3.4);
                    e.paralyzeStunTimer = Math.max(e.paralyzeStunTimer, eff.stunSec);
                  }
                }
              }
            }

            if (ring.life <= 0) {
              eff.rings.splice(rIdx, 1);
            }
          }

          if (eff.wavesLeft <= 0 && eff.rings.length === 0) {
            this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'protective_tornado': {
          eff.timer -= dt;
          eff.deflectFlash = Math.max(0, eff.deflectFlash - dt * 4);
          eff.tickAccum += dt;
          if (eff.tickAccum >= 0.22) {
            eff.tickAccum = 0;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const dx = e.x - eff.x;
              const dy = e.y - eff.y;
              const d = Math.hypot(dx, dy) || 1;
              if (d <= eff.radius + e.archetype.radius) {
                this.damageEnemy(e, eff.damagePerTick, '#7DD3FC', (dx / d) * eff.pushForce, (dy / d) * eff.pushForce, false, true, true, 'flying');
              }
            }
          }
          if (eff.timer <= 0) this.activeSupers.splice(i, 1);
          break;
        }

        case 'wooden_dam': {
          eff.timer -= dt;
          const cos = Math.cos(-eff.angle);
          const sin = Math.sin(-eff.angle);
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            const relX = (e.x - eff.x) * cos - (e.y - eff.y) * sin;
            const relY = (e.x - eff.x) * sin + (e.y - eff.y) * cos;
            const halfH = eff.thickness * 0.5 + e.archetype.radius;
            if (Math.abs(relX) <= eff.halfLength + e.archetype.radius && Math.abs(relY) <= halfH) {
              const pushSign = relY >= 0 ? 1 : -1;
              const pushAmt = halfH - Math.abs(relY) + 2;
              e.x += -Math.sin(eff.angle) * pushSign * pushAmt;
              e.y += Math.cos(eff.angle) * pushSign * pushAmt;
            }
          }
          if (eff.timer <= 0) this.activeSupers.splice(i, 1);
          break;
        }

        case 'mud_swamp': {
          eff.timer -= dt;
          eff.tickAccum += dt;
          if (eff.tickAccum >= 0.3) {
            eff.tickAccum = 0;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              if (Math.hypot(e.x - eff.x, e.y - eff.y) <= eff.radius + e.archetype.radius) {
                e.slowTimer = Math.max(e.slowTimer, 0.95);
                e.attackSlowTimer = Math.max(e.attackSlowTimer ?? 0, 1.2);
                this.damageEnemy(e, eff.damagePerTick, '#D97706', 0, 0, false, true, true, 'ground');
              }
            }
          }
          if (eff.timer <= 0) this.activeSupers.splice(i, 1);
          break;
        }

        case 'siren_aura': {
          eff.timer -= dt;
          eff.tickAccum += dt;
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            if (Math.hypot(e.x - this.px, e.y - this.py) <= eff.radius + e.archetype.radius) {
              e.sirenExposureTimer = (e.sirenExposureTimer ?? 0) + dt;
              if (e.sirenExposureTimer >= 3.0) {
                e.sirenExposureTimer = 0;
                this.applyStatusToEnemy(e, 'frz', 2.6);
                this.addDamageNumber(e.x, e.y - e.archetype.radius - 12, 'CONGELADO!', '#7DD3FC', 1.08);
              }
            }
          }
          if (eff.tickAccum >= 0.35) {
            eff.tickAccum = 0;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              if (Math.hypot(e.x - this.px, e.y - this.py) <= eff.radius + e.archetype.radius) {
                this.damageEnemy(e, eff.damagePerTick, '#7DD3FC', 0, 0, false, true, true, 'ice');
              }
            }
          }
          if (eff.timer <= 0) this.activeSupers.splice(i, 1);
          break;
        }

        case 'doom_mark': {
          if (!eff.struck) {
            const tgt = eff.targetEnemyId
              ? this.enemies.find((en) => en.id === eff.targetEnemyId && en.hp > 0)
              : null;
            if (tgt) {
              eff.x = tgt.x;
              eff.y = tgt.y;
            }
            eff.timer -= dt;
            if (eff.timer <= 0) {
              eff.struck = true;
              for (const e of this.enemies) {
                if (e.hp <= 0) continue;
                if (Math.hypot(e.x - eff.x, e.y - eff.y) <= 74 + e.archetype.radius) {
                  this.damageEnemy(e, eff.damage, '#F43F5E', 0, 0, true, true, true, 'dark');
                }
              }
              soundEngine.playAttack('dark');
              this.triggerShake(7.6, 0.22);
            }
          } else {
            eff.slashLife -= dt;
            if (eff.slashLife <= 0) this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'sand_cyclone': {
          eff.timer -= dt;
          const clamped = this.clampToPlayableBounds(eff.x + eff.vx * dt, eff.y + eff.vy * dt, 35);
          eff.x = clamped.x;
          eff.y = clamped.y;
          eff.tickAccum += dt;
          if (eff.tickAccum >= 0.28) {
            eff.tickAccum = 0;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              if (Math.hypot(e.x - eff.x, e.y - eff.y) <= eff.radius + e.archetype.radius) {
                e.slowTimer = Math.max(e.slowTimer, 0.9);
                e.attackSlowTimer = Math.max(e.attackSlowTimer ?? 0, 1.0);
                this.damageEnemy(e, eff.damagePerTick, '#F59E0B', 0, 0, false, true, true, 'ground');
              }
            }
          }
          if (eff.timer <= 0) this.activeSupers.splice(i, 1);
          break;
        }

        case 'gigaton_smash': {
          if (!eff.smashed) {
            eff.chargeTimer -= dt;
            if (eff.chargeTimer <= 0) {
              eff.smashed = true;
              for (const e of this.enemies) {
                if (e.hp <= 0) continue;
                const dx = e.x - eff.x;
                const dy = e.y - eff.y;
                const d = Math.hypot(dx, dy) || 1;
                if (d <= eff.radius + e.archetype.radius) {
                  const isArmoredOrBoss =
                    Boolean(e.archetype.isBoss) ||
                    e.archetype.pokemonType === 'steel' ||
                    e.archetype.pokemonType === 'rock' ||
                    e.archetype.pokemonType === 'ground';
                  const dmg = isArmoredOrBoss ? eff.damage * 2 : eff.damage;
                  this.damageEnemy(e, dmg, '#F472B6', (dx / d) * 320, (dy / d) * 320, true, true, true, 'steel');
                  if (isArmoredOrBoss) {
                    this.addDamageNumber(e.x, e.y - e.archetype.radius - 16, '2x QUEBRA-ARMADURA!', '#F472B6', 1.24);
                  }
                }
              }
              soundEngine.playAttack('steel');
              this.triggerShake(10.5, 0.34);
            }
          } else {
            eff.impactLife -= dt;
            if (eff.impactLife <= 0) this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'celestial_blessing': {
          let anyAlive = false;
          for (const s of eff.stars) {
            if (!s.impacted) {
              anyAlive = true;
              if (s.isHeal) {
                s.targetX = this.px;
                s.targetY = this.py;
              } else if (s.targetEnemyId) {
                const tgt = this.enemies.find((en) => en.id === s.targetEnemyId && en.hp > 0);
                if (tgt) {
                  s.targetX = tgt.x;
                  s.targetY = tgt.y;
                }
              }
              s.delay -= dt;
              if (s.delay <= 0) {
                s.impacted = true;
                if (s.isHeal) {
                  const hAmt = Math.max(10, Math.round(this.maxHp * 0.1));
                  this.hp = Math.min(this.maxHp, this.hp + hAmt);
                  this.addDamageNumber(this.px, this.py - 28, `+${hAmt} HP`, '#4ADE80', 1.0);
                } else {
                  for (const e of this.enemies) {
                    if (e.hp <= 0) continue;
                    if (Math.hypot(e.x - s.targetX, e.y - s.targetY) <= 58 + e.archetype.radius) {
                      const roll = this.rollCrit(s.damage);
                      this.damageEnemy(e, roll.damage, '#FDE047', 0, 0, roll.isCrit, true, true, 'psychic');
                    }
                  }
                }
              }
            } else if (s.fadeLife > 0) {
              s.fadeLife -= dt;
              if (s.fadeLife > 0) anyAlive = true;
            }
          }
          if (!anyAlive) this.activeSupers.splice(i, 1);
          break;
        }

        case 'mountain_collapse': {
          eff.timer -= dt;
          const prog = 1 - Math.max(0, eff.timer / Math.max(0.01, eff.maxTimer));
          for (const b of eff.boulders) {
            b.x = b.startX + (eff.centerX - b.startX) * Math.min(1, prog * 1.15);
            b.y = b.startY + (eff.centerY - b.startY) * Math.min(1, prog * 1.15);
            for (const e of this.enemies) {
              if (e.hp <= 0 || b.hitIds.has(e.id)) continue;
              if (Math.hypot(e.x - b.x, e.y - b.y) <= b.radius + e.archetype.radius) {
                b.hitIds.add(e.id);
                const toCx = eff.centerX - e.x;
                const toCy = eff.centerY - e.y;
                const d = Math.hypot(toCx, toCy) || 1;
                this.damageEnemy(e, Math.round(eff.damage * 0.55), '#A8A29E', (toCx / d) * 260, (toCy / d) * 260, false, true, true, 'ground');
                if (e.hp > 0) e.slowTimer = Math.max(e.slowTimer, 2.0);
              }
            }
          }
          if (!eff.crushed && prog >= 0.85) {
            eff.crushed = true;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              if (Math.hypot(e.x - eff.centerX, e.y - eff.centerY) <= 105 + e.archetype.radius) {
                this.damageEnemy(e, eff.damage, '#FACC15', 0, 0, true, true, true, 'ground');
                if (e.hp > 0) e.paralyzeStunTimer = Math.max(e.paralyzeStunTimer, 1.2);
              }
            }
            this.triggerShake(9.5, 0.28);
          }
          if (eff.timer <= 0) this.activeSupers.splice(i, 1);
          break;
        }

        case 'chaos_beams': {
          eff.timer -= dt;
          eff.angle += eff.spinSpeed * dt;
          eff.tickAccum += dt;
          if (eff.tickAccum >= 0.14) {
            eff.tickAccum = 0;
            for (let b = 0; b < 3; b++) {
              const ba = eff.angle + (b * Math.PI * 2) / 3;
              const ux = Math.cos(ba);
              const uy = Math.sin(ba);
              for (const e of this.enemies) {
                if (e.hp <= 0) continue;
                const dx = e.x - this.px;
                const dy = e.y - this.py;
                const proj = dx * ux + dy * uy;
                if (proj < 0 || proj > eff.length) continue;
                const perp = Math.abs(-dx * uy + dy * ux);
                if (perp <= eff.halfWidth + e.archetype.radius) {
                  this.damageEnemy(e, eff.damagePerTick, '#C084FC', ux * 65, uy * 65, false, true, true, 'dark');
                }
              }
            }
          }
          if (eff.timer <= 0) this.activeSupers.splice(i, 1);
          break;
        }

        case 'scorching_sun': {
          eff.timer -= dt;
          eff.meltFlash = Math.max(0, eff.meltFlash - dt * 4);
          eff.tickAccum += dt;
          if (eff.tickAccum >= 0.22) {
            eff.tickAccum = 0;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              if (Math.hypot(e.x - this.px, e.y - this.py) <= eff.radius + e.archetype.radius) {
                this.damageEnemy(e, eff.damagePerTick, '#FB923C', 0, 0, false, true, true, 'fire');
                if (e.hp > 0) this.applyStatusToEnemy(e, 'brn', 3.0, Math.max(7, Math.round(eff.damagePerTick * 0.4)));
              }
            }
          }
          if (eff.timer <= 0) this.activeSupers.splice(i, 1);
          break;
        }

        case 'general_execute': {
          eff.life -= dt;
          if (eff.life <= 0) this.activeSupers.splice(i, 1);
          break;
        }

        case 'telekinetic_collapse': {
          if (!eff.slammed) {
            eff.timer -= dt;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              if (Math.hypot(e.x - eff.x, e.y - eff.y) <= eff.radius + e.archetype.radius) {
                e.levitateTimer = Math.max(e.levitateTimer ?? 0, 0.25);
                eff.caughtEnemyIds.add(e.id);
              }
            }
            if (eff.timer <= 0) {
              eff.slammed = true;
              let anyEliminated = false;
              for (const e of this.enemies) {
                if (e.hp <= 0) continue;
                if (
                  eff.caughtEnemyIds.has(e.id) ||
                  Math.hypot(e.x - eff.x, e.y - eff.y) <= eff.radius + e.archetype.radius
                ) {
                  e.levitateTimer = 0;
                  this.damageEnemy(e, eff.damage, '#E879F9', 0, 0, true, true, true, 'psychic');
                  if (e.hp <= 0) anyEliminated = true;
                }
              }
              if (anyEliminated) {
                this.superCharge = Math.min(100, this.superCharge + 30);
                this.addDamageNumber(this.px, this.py - 38, '+30% SUPER RECARREGADO!', '#E879F9', 1.22);
              }
              soundEngine.playAttack('psychic');
              this.triggerShake(11.0, 0.35);
            }
          } else {
            eff.slamLife -= dt;
            if (eff.slamLife <= 0) this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'distortion_world': {
          if (!eff.emerged) {
            eff.timer -= dt;
            this.giratinaVanishTimer = Math.max(0, eff.timer);
            if (eff.timer <= 0) {
              eff.emerged = true;
              eff.x = this.px;
              eff.y = this.py;
              this.giratinaVanishTimer = 0;
              let totalDrained = 0;
              for (const e of this.enemies) {
                if (e.hp <= 0) continue;
                const dx = e.x - eff.x;
                const dy = e.y - eff.y;
                const d = Math.hypot(dx, dy) || 1;
                if (d <= eff.radius + e.archetype.radius) {
                  this.damageEnemy(e, eff.damage, '#FACC15', (dx / d) * 280, (dy / d) * 280, true, true, true, 'ghost');
                  totalDrained += Math.round(eff.damage * 0.18);
                }
              }
              if (totalDrained > 0) {
                const heal = Math.min(Math.round(this.maxHp * 0.45), totalDrained);
                this.hp = Math.min(this.maxHp, this.hp + heal);
                this.addDamageNumber(this.px, this.py - 36, `DRENOU +${heal} HP!`, '#4ADE80', 1.22);
              }
              soundEngine.playAttack('ghost');
              this.triggerShake(11.2, 0.35);
            }
          } else {
            eff.blastLife -= dt;
            if (eff.blastLife <= 0) this.activeSupers.splice(i, 1);
          }
          break;
        }

        case 'area_burst': {
          eff.life -= dt;
          if (eff.life <= 0) this.activeSupers.splice(i, 1);
          break;
        }
      }
    }
  }

  private updateEnemyProjectiles(dt: number): void {
    const activeLeaf = this.activeSupers.find(
      (s): s is Extract<ActiveSuperEffect, { kind: 'leaf_storm' }> =>
        s.kind === 'leaf_storm' && s.timer > 0
    );
    const activeTornado = this.activeSupers.find(
      (s): s is Extract<ActiveSuperEffect, { kind: 'protective_tornado' }> =>
        s.kind === 'protective_tornado' && s.timer > 0
    );
    const activeSun = this.activeSupers.find(
      (s): s is Extract<ActiveSuperEffect, { kind: 'scorching_sun' }> =>
        s.kind === 'scorching_sun' && s.timer > 0
    );
    const activeDams = this.activeSupers.filter(
      (s): s is Extract<ActiveSuperEffect, { kind: 'wooden_dam' }> =>
        s.kind === 'wooden_dam' && s.timer > 0
    );
    const isShadowDiving =
      this.isPlayerShadowDiving() ||
      this.isPlayerSwooping() ||
      this.isPlayerZoruaDashing() ||
      this.isPlayerGacha2Invulnerable() ||
      this.weavileStealthTimer > 0;

    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;

      if (ep.life <= 0) {
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      // Bulbasaur Super Attack: Orbiting Leaf Storm cancels incoming ranged projectiles!
      if (
        activeLeaf &&
        Math.hypot(ep.x - this.px, ep.y - this.py) <= activeLeaf.radius + ep.radius + 6
      ) {
        activeLeaf.deflectFlash = 1;
        this.spawnBurst(ep.x, ep.y, '#4ADE80', 5);
        soundEngine.playLeafDeflect();
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      // Pidgey Protective Tornado deflects enemy projectiles!
      if (
        activeTornado &&
        Math.hypot(ep.x - activeTornado.x, ep.y - activeTornado.y) <= activeTornado.radius + ep.radius
      ) {
        activeTornado.deflectFlash = 1;
        this.spawnBurst(ep.x, ep.y, '#7DD3FC', 5);
        soundEngine.playLeafDeflect();
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      // Volcarona Scorching Sun melts incoming enemy projectiles!
      if (
        activeSun &&
        Math.hypot(ep.x - this.px, ep.y - this.py) <= activeSun.radius + ep.radius
      ) {
        activeSun.meltFlash = 1;
        this.spawnBurst(ep.x, ep.y, '#FB923C', 5);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      // Bidoof Wooden Dam blocks enemy projectiles!
      let blockedByDam = false;
      for (const dam of activeDams) {
        const cos = Math.cos(-dam.angle);
        const sin = Math.sin(-dam.angle);
        const rx = (ep.x - dam.x) * cos - (ep.y - dam.y) * sin;
        const ry = (ep.x - dam.x) * sin + (ep.y - dam.y) * cos;
        if (Math.abs(rx) <= dam.halfLength + ep.radius && Math.abs(ry) <= dam.thickness * 0.5 + ep.radius) {
          blockedByDam = true;
          break;
        }
      }
      if (blockedByDam) {
        this.spawnBurst(ep.x, ep.y, '#D97706', 4);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (ep.visualKind) {
        ep.spinAngle = (ep.spinAngle ?? 0) + dt * 10;
      }

      // Dense forest perimeter & solid rocks/trees block enemy projectiles (player cover!)
      if (
        this.isOutsidePlayableBounds(ep.x, ep.y, 8) ||
        (!ep.passesObstacles &&
          findObstacleHitByCircle(ep.x, ep.y, ep.radius, this.obstacles, 2) !== null)
      ) {
        this.spawnBurst(ep.x, ep.y, ep.color, 4);
        if (ep.splashRadius && ep.splashRadius > 0) {
          this.spawnRing(ep.x, ep.y, ep.color, ep.splashRadius * 0.85);
          if (!isShadowDiving && Math.hypot(ep.x - this.px, ep.y - this.py) <= ep.splashRadius) {
            const dealt = this.hurtPlayer(Math.max(4, Math.round(ep.damage * 0.72)), ep.attackType);
            if (dealt) {
              if (ep.inflictsBurn) {
                this.applyBurnToPlayer(4.0, Math.max(3, Math.round(ep.damage * 0.22)));
              } else {
                this.maybeInflictTypeStatusOnPlayer(ep.attackType, ep.damage, 0.9);
              }
            }
          }
        }
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (!isShadowDiving && Math.hypot(ep.x - this.px, ep.y - this.py) < ep.radius + 14) {
        const dealt = this.hurtPlayer(ep.damage, ep.attackType);
        if (dealt) {
          if (ep.inflictsBurn) {
            this.applyBurnToPlayer(4.2, Math.max(3, Math.round(ep.damage * 0.24)));
          } else {
            this.maybeInflictTypeStatusOnPlayer(ep.attackType, ep.damage, 1.0);
          }
        }
        if (ep.splashRadius && ep.splashRadius > 0) {
          this.spawnRing(ep.x, ep.y, ep.color, ep.splashRadius * 0.85);
          this.spawnBurst(ep.x, ep.y, ep.color, 6);
        }
        if (ep.volcaronaOwnerId && dealt) {
          const owner = this.enemies.find((en) => en.id === ep.volcaronaOwnerId);
          if (owner) {
            owner.bossVolcaronaStacks = Math.min(3, (owner.bossVolcaronaStacks ?? 0) + 1);
          }
        }
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  private updateMeteors(dt: number): void {
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.delay -= dt;
      if (m.delay <= 0) {
        this.spawnRing(m.x, m.y, '#F97316', m.radius);
        this.spawnBurst(m.x, m.y, '#FB923C', 10);
        for (const e of this.enemies) {
          if (Math.hypot(e.x - m.x, e.y - m.y) <= m.radius + e.archetype.radius) {
            const roll = this.rollCrit(m.damage);
            this.damageEnemy(
              e,
              roll.damage,
              roll.isCrit ? '#FEF08A' : '#F472B6',
              0,
              0,
              roll.isCrit,
              false,
              true,
              'dragon'
            );
            if (roll.isCrit || Math.random() < 0.45) {
              this.applyStatusToEnemy(e, 'brn', 4.2, Math.max(9, Math.round(m.damage * 0.24)));
            }
          }
        }
        this.triggerShake(4.5, 0.14);
        soundEngine.playAttack('fire');
        this.meteors.splice(i, 1);
      }
    }
  }

  private distancePointToSegment(
    px: number,
    py: number,
    ax: number,
    ay: number,
    bx: number,
    by: number
  ): number {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
    return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
  }

  private updateArenaHazards(dt: number): void {
    if (this.arenaHazards.length === 0) return;
    const isShadowDiving = this.isPlayerShadowDiving() || this.isPlayerSwooping();

    for (let i = this.arenaHazards.length - 1; i >= 0; i--) {
      const h = this.arenaHazards[i];
      h.timer -= dt;
      if (h.timer > 0) continue;

      let hitPlayer = false;
      if (h.kind === 'zone_slam') {
        this.spawnRing(h.x, h.y, h.color, h.radius);
        this.spawnBurst(h.x, h.y, h.color, 12);
        this.triggerShake(5.5, 0.16);
        soundEngine.playBombExplosion(false);
        if (!isShadowDiving && Math.hypot(this.px - h.x, this.py - h.y) <= h.radius + 12) {
          hitPlayer = true;
        }
      } else if (h.kind === 'laser_line') {
        const ex = h.x + Math.cos(h.angle) * h.length;
        const ey = h.y + Math.sin(h.angle) * h.length;
        for (let step = 0.15; step <= 0.95; step += 0.2) {
          const sx = h.x + (ex - h.x) * step;
          const sy = h.y + (ey - h.y) * step;
          this.spawnBurst(sx, sy, h.color, 5);
        }
        this.triggerShake(6, 0.16);
        soundEngine.playAttack('electric');
        if (
          !isShadowDiving &&
          this.distancePointToSegment(this.px, this.py, h.x, h.y, ex, ey) <= h.width * 0.5 + 11
        ) {
          hitPlayer = true;
        }
      } else if (h.kind === 'cross_nova') {
        const arms = Math.max(2, h.arms);
        for (let aIdx = 0; aIdx < arms; aIdx++) {
          const armA = h.angle + (aIdx * Math.PI * 2) / arms;
          const ex = h.x + Math.cos(armA) * h.length;
          const ey = h.y + Math.sin(armA) * h.length;
          for (let step = 0.22; step <= 0.88; step += 0.33) {
            this.spawnBurst(
              h.x + (ex - h.x) * step,
              h.y + (ey - h.y) * step,
              h.color,
              4
            );
          }
          if (
            !isShadowDiving &&
            this.distancePointToSegment(this.px, this.py, h.x, h.y, ex, ey) <= h.width * 0.5 + 10
          ) {
            hitPlayer = true;
          }
        }
        this.spawnRing(h.x, h.y, h.color, 72);
        this.triggerShake(6.5, 0.18);
        soundEngine.playBombExplosion(true);
      }

      if (hitPlayer) {
        const dealt = this.hurtPlayer(h.damage, h.attackType);
        if (dealt && h.inflictsBurn) {
          this.applyBurnToPlayer(3.8, Math.max(3, Math.round(h.damage * 0.22)));
        } else if (dealt && h.inflictsSlow) {
          this.applyFreezeToPlayer(1.3);
        } else if (dealt) {
          this.maybeInflictTypeStatusOnPlayer(h.attackType, h.damage, 1.0);
        }
      }

      this.arenaHazards.splice(i, 1);
    }
  }

  private getEnemyStatuses(e: EnemyEntity): CombatStatusId[] {
    const out: CombatStatusId[] = [];
    if (e.burnTimer > 0) out.push('brn');
    if (e.paralyzeTimer > 0) out.push('par');
    if (e.freezeTimer > 0) out.push('frz');
    if (e.poisonTimer > 0) out.push('psn');
    if (e.sleepTimer > 0) out.push('slp');
    if (e.confuseTimer > 0) out.push('cnf');
    return out;
  }

  private tryInflictStatusFromProjectile(
    p: PlayerProjectile,
    target: EnemyEntity,
    isCrit: boolean,
    chanceScale: number
  ): void {
    if (target.hp <= 0) return;
    if (p.kind === 'fire') {
      const chance = isCrit ? 0.95 * chanceScale : 0.34 * chanceScale;
      if (Math.random() < chance) {
        this.applyStatusToEnemy(target, 'brn', 4.2, Math.max(6, Math.round(p.damage * 0.32)));
      }
    } else if (p.kind === 'dragon') {
      const chance = isCrit ? 0.8 * chanceScale : 0.28 * chanceScale;
      if (Math.random() < chance) {
        this.applyStatusToEnemy(target, 'brn', 3.8, Math.max(6, Math.round(p.damage * 0.28)));
      }
    } else if (p.kind === 'ice') {
      const chance = isCrit ? 0.82 * chanceScale : 0.28 * chanceScale;
      if (Math.random() < chance) {
        this.applyStatusToEnemy(target, 'frz', 2.4);
      }
    } else if (p.kind === 'grass' || p.kind === 'ghost' || p.kind === 'bug') {
      const chance = isCrit ? 0.72 * chanceScale : 0.26 * chanceScale;
      if (Math.random() < chance) {
        this.applyStatusToEnemy(target, 'psn', 4.5, Math.max(5, Math.round(p.damage * 0.26)));
      }
    } else if (p.kind === 'electric_line') {
      const chance = isCrit ? 0.45 * chanceScale : 0.16 * chanceScale;
      if (Math.random() < chance) {
        this.applyStatusToEnemy(target, 'par', 2.2);
      }
    }
  }

  private applyStatusToEnemy(
    e: EnemyEntity,
    status: CombatStatusId,
    duration: number,
    dps = 0
  ): void {
    if (this.gameMode === 'pvp' && e.pvpPlayerId) {
      if (this.isPvpIntermission() || this.pvpEliminated) return;
      arenaCoopClient.sendPvpHit({
        targetId: e.pvpPlayerId,
        damage: 1,
        color: this.starter.typeColor,
        knockVx: 0,
        knockVy: 0,
        isCrit: false,
        fromSuper: true,
        attackType: this.starter.pokemonType,
        status,
        statusDuration: Math.min(1.8, Math.max(0.6, duration * 0.45)),
        pvpRound: this.pvpRound,
      });
      this.spawnStatusBurst(e.x, e.y, status, 6);
      return;
    }
    if (status === 'slp' && e.archetype.isBoss) {
      e.slowTimer = Math.max(e.slowTimer, duration);
      return;
    }

    const effDuration = Math.max(1.6, e.archetype.isBoss ? duration * 0.62 : duration);
    let wasActive = false;

    if (status === 'brn') {
      wasActive = e.burnTimer > 0;
      e.burnTimer = Math.max(e.burnTimer, effDuration);
      e.burnDps = Math.max(e.burnDps, dps || Math.max(5, Math.round(e.maxHp * 0.045)));
    } else if (status === 'par') {
      wasActive = e.paralyzeTimer > 0;
      e.paralyzeTimer = Math.max(e.paralyzeTimer, effDuration);
      if (!wasActive) {
        e.paralyzeStunTimer = Math.max(e.paralyzeStunTimer, e.archetype.isBoss ? 0.14 : 0.24);
        e.paralyzeNextJolt = 0.85 + Math.random() * 0.55;
      }
    } else if (status === 'frz') {
      wasActive = e.freezeTimer > 0;
      e.freezeTimer = Math.max(e.freezeTimer, effDuration);
    } else if (status === 'psn') {
      wasActive = e.poisonTimer > 0;
      e.poisonTimer = Math.max(e.poisonTimer, effDuration);
      e.poisonDps = Math.max(e.poisonDps, dps || Math.max(4, Math.round(e.maxHp * 0.04)));
    } else if (status === 'slp') {
      wasActive = e.sleepTimer > 0;
      e.sleepTimer = Math.max(e.sleepTimer, effDuration);
      e.telegraphTimer = 0;
    } else if (status === 'cnf') {
      wasActive = e.confuseTimer > 0;
      e.confuseTimer = Math.max(e.confuseTimer, effDuration);
      e.telegraphTimer = 0;
    }

    if (!wasActive) {
      this.spawnStatusBurst(e.x, e.y, status, e.archetype.isBoss ? 10 : 6);
      const callout =
        status === 'brn'
          ? { text: 'QUEIMADO!', color: '#FB923C' }
          : status === 'par'
            ? { text: 'PARALISADO!', color: '#FACC15' }
            : status === 'frz'
              ? { text: 'CONGELADO!', color: '#7DD3FC' }
              : status === 'slp'
                ? { text: 'DORMINDO!', color: '#C7D2FE' }
                : status === 'cnf'
                  ? { text: 'APAIXONADO!', color: '#F472B6' }
                  : { text: 'ENVENENADO!', color: '#C084FC' };
      this.addDamageNumber(
        e.x,
        e.y - e.archetype.radius - 16,
        callout.text,
        callout.color,
        e.archetype.isBoss ? 1.12 : 0.92
      );
      soundEngine.playStatusEffect(status);
    } else {
      this.spawnStatusBurst(e.x, e.y, status, 2);
    }
  }

  private updateEnemies(dt: number): void {
    if (this.gameMode === 'pvp') {
      this.syncPvpRivalProxies();
      for (const e of this.enemies) {
        if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      }
      return;
    }
    // Co-op Guest: smoothly interpolate host-authoritative enemies and run local contact damage check
    if (this.coopRoom && !this.coopIsHost) {
      const lerpFactor = Math.min(1, dt * 15);
      for (const e of this.enemies) {
        if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
        if (typeof e.syncTargetX === 'number' && typeof e.syncTargetY === 'number') {
          e.x += (e.syncTargetX - e.x) * lerpFactor;
          e.y += (e.syncTargetY - e.y) * lerpFactor;
        }
        e.animTime += dt * (e.sleepTimer > 0 ? 0.15 : 1);
        if (!this.coopDowned) {
          const playerDist = Math.hypot(this.px - e.x, this.py - e.y);
          if (playerDist < e.archetype.radius + 14 && !(e.archetype.isExploder && e.fuseTimer > 0)) {
            const contactDmg = this.computeEnemyDamage(e, 1);
            const dealt = this.hurtPlayer(contactDmg, e.archetype.pokemonType);
            if (dealt) {
              if (e.archetype.inflictsBurn) {
                this.applyBurnToPlayer(4.2, Math.max(3, Math.round(contactDmg * 0.24)));
              } else {
                this.maybeInflictTypeStatusOnPlayer(e.archetype.pokemonType, contactDmg, 0.85);
              }
            }
          }
        }
      }
      return;
    }

    const vfxInterval = this.reducedMotion ? 0.3 : 0.16;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.handleEnemyDefeat(e);
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      if (e.slowTimer > 0) {
        e.slowTimer = Math.max(0, e.slowTimer - dt);
        if (e.slowTimer <= 0) e.silkSlowStacks = 0;
      }
      if (e.defenseShredTimer && e.defenseShredTimer > 0) {
        e.defenseShredTimer = Math.max(0, e.defenseShredTimer - dt);
      }
      if (e.hypnotizedTimer && e.hypnotizedTimer > 0) {
        e.hypnotizedTimer = Math.max(0, e.hypnotizedTimer - dt);
      }
      if (e.levitateTimer && e.levitateTimer > 0) {
        e.levitateTimer = Math.max(0, e.levitateTimer - dt);
      }
      if (e.attackSlowTimer && e.attackSlowTimer > 0) {
        e.attackSlowTimer = Math.max(0, e.attackSlowTimer - dt);
      }
      if (e.absolMarkedTimer && e.absolMarkedTimer > 0) {
        e.absolMarkedTimer = Math.max(0, e.absolMarkedTimer - dt);
      }
      if (e.bossInvulnTimer && e.bossInvulnTimer > 0) {
        e.bossInvulnTimer = Math.max(0, e.bossInvulnTimer - dt);
        if (e.bossInvulnTimer <= 0) {
          e.bossHidden = false;
        }
      }

      // Process elemental status effects (Burn, Paralyze, Freeze, Poison)
      if (e.burnTimer > 0) {
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        e.burnTickAccum += dt;
        if (e.burnTickAccum >= 0.65) {
          e.burnTickAccum -= 0.65;
          const burnTick = Math.max(2, Math.round(e.burnDps * 0.65));
          e.hp -= burnTick;
          e.hitFlashTimer = Math.max(e.hitFlashTimer, 0.06);
          this.addDamageNumber(
            e.x + (Math.random() - 0.5) * 14,
            e.y - e.archetype.radius - 2,
            `-${burnTick}`,
            '#FB923C',
            0.85
          );
          this.spawnStatusBurst(e.x, e.y, 'brn', 2);
        }
      } else {
        e.burnTickAccum = 0;
        e.burnDps = 0;
      }

      if (e.poisonTimer > 0) {
        e.poisonTimer = Math.max(0, e.poisonTimer - dt);
        e.poisonTickAccum += dt;
        if (e.poisonTickAccum >= 0.75) {
          e.poisonTickAccum -= 0.75;
          const psnTick = Math.max(2, Math.round(e.poisonDps * 0.75));
          e.hp -= psnTick;
          this.addDamageNumber(
            e.x + (Math.random() - 0.5) * 14,
            e.y - e.archetype.radius - 2,
            `-${psnTick}`,
            '#C084FC',
            0.85
          );
          this.spawnStatusBurst(e.x, e.y, 'psn', 2);
        }
      } else {
        e.poisonTickAccum = 0;
        e.poisonDps = 0;
      }

      if (e.freezeTimer > 0) {
        e.freezeTimer = Math.max(0, e.freezeTimer - dt);
      }

      if (e.sleepTimer > 0) {
        e.sleepTimer = Math.max(0, e.sleepTimer - dt);
      }

      if (e.confuseTimer > 0) {
        e.confuseTimer = Math.max(0, e.confuseTimer - dt);
        e.confusePhase += dt * 4.2;
      }

      if (e.paralyzeTimer > 0) {
        e.paralyzeTimer = Math.max(0, e.paralyzeTimer - dt);
        if (e.paralyzeStunTimer > 0) {
          e.paralyzeStunTimer = Math.max(0, e.paralyzeStunTimer - dt);
        } else {
          e.paralyzeNextJolt -= dt;
          if (e.paralyzeNextJolt <= 0) {
            e.paralyzeStunTimer = e.archetype.isBoss ? 0.16 : 0.32;
            e.paralyzeNextJolt = 1.05 + Math.random() * 0.75;
            this.spawnStatusBurst(e.x, e.y, 'par', 3);
            if (!this.reducedMotion) {
              const r = e.archetype.radius;
              this.pushParticle({
                x: e.x - r * 0.75,
                y: e.y - r * 0.85,
                tx: e.x + r * 0.75,
                ty: e.y + r * 0.55,
                vx: 0,
                vy: 0,
                size: 2,
                life: 0.14,
                maxLife: 0.14,
                color: '#FACC15',
                shape: 'bolt',
              });
            }
          }
        }
      } else {
        e.paralyzeStunTimer = 0;
      }

      if (e.hp <= 0) {
        this.handleEnemyDefeat(e);
        this.enemies.splice(i, 1);
        continue;
      }

      // Continuous status particle emitter (culled for off-screen enemies to save CPU & particle budget)
      const inViewHalfW = (this.viewWidth / this.cameraZoom) * 0.5 + 120;
      const inViewHalfH = (this.viewHeight / this.cameraZoom) * 0.5 + 120;
      const isEnemyOnScreen =
        Math.abs(e.x - this.camX) <= inViewHalfW && Math.abs(e.y - this.camY) <= inViewHalfH;

      if (
        isEnemyOnScreen &&
        (e.burnTimer > 0 ||
          e.paralyzeTimer > 0 ||
          e.freezeTimer > 0 ||
          e.poisonTimer > 0 ||
          e.sleepTimer > 0 ||
          e.confuseTimer > 0)
      ) {
        e.statusVfxAccum += dt;
        if (e.statusVfxAccum >= vfxInterval) {
          e.statusVfxAccum = 0;
          const r = e.archetype.radius;
          if (e.burnTimer > 0) {
            this.pushParticle({
              x: e.x + (Math.random() - 0.5) * r * 1.4,
              y: e.y + (Math.random() - 0.3) * r * 0.8,
              vx: (Math.random() - 0.5) * 24,
              vy: -34 - Math.random() * 24,
              gravity: -26,
              size: 5 + Math.random() * 3,
              life: 0.34 + Math.random() * 0.18,
              maxLife: 0.52,
              color: '#F97316',
              shape: 'flame',
            });
          }
          if (e.paralyzeTimer > 0) {
            const a = Math.random() * Math.PI * 2;
            this.pushParticle({
              x: e.x + Math.cos(a) * (r * 0.85),
              y: e.y + Math.sin(a) * (r * 0.85),
              vx: (Math.random() - 0.5) * 54,
              vy: (Math.random() - 0.5) * 54,
              size: 5 + Math.random() * 3,
              life: 0.16 + Math.random() * 0.1,
              maxLife: 0.26,
              color: '#FACC15',
              shape: 'zap',
            });
          }
          if (e.freezeTimer > 0) {
            this.pushParticle({
              x: e.x + (Math.random() - 0.5) * r * 1.5,
              y: e.y + (Math.random() - 0.5) * r * 1.2,
              vx: (Math.random() - 0.5) * 18,
              vy: -14 - Math.random() * 14,
              size: 4 + Math.random() * 2.5,
              life: 0.36 + Math.random() * 0.18,
              maxLife: 0.54,
              color: '#BAE6FD',
              shape: 'ice_shard',
            });
          }
          if (e.poisonTimer > 0) {
            this.pushParticle({
              x: e.x + (Math.random() - 0.5) * r * 1.3,
              y: e.y + (Math.random() - 0.2) * r * 0.7,
              vx: (Math.random() - 0.5) * 16,
              vy: -24 - Math.random() * 18,
              gravity: -16,
              size: 4.5 + Math.random() * 3,
              life: 0.4 + Math.random() * 0.2,
              maxLife: 0.6,
              color: '#A855F7',
              shape: 'bubble',
            });
          }
          if (e.sleepTimer > 0 && Math.random() < 0.55) {
            this.pushParticle({
              x: e.x + (Math.random() - 0.3) * r * 0.8,
              y: e.y - r * 0.75,
              vx: 10 + Math.random() * 12,
              vy: -26 - Math.random() * 14,
              size: 10 + Math.random() * 3,
              life: 0.62,
              maxLife: 0.62,
              color: '#E0E7FF',
              shape: 'zzz',
            });
          }
          if (e.confuseTimer > 0 && Math.random() < 0.68) {
            this.pushParticle({
              x: e.x + (Math.random() - 0.5) * r * 1.15,
              y: e.y - r * 0.6,
              vx: (Math.random() - 0.5) * 26,
              vy: -30 - Math.random() * 18,
              size: 10 + Math.random() * 3,
              life: 0.56,
              maxLife: 0.56,
              color: '#F472B6',
              shape: 'heart',
            });
          }
        }
      }

      let targetX = this.px;
      let targetY = this.py;
      if (this.coopRoom) {
        const targetPos = this.getNearestAlivePlayerPos(e.x, e.y);
        targetX = targetPos.x;
        targetY = targetPos.y;
      }
      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;

      let speedFactor = 1;
      if (e.slowTimer > 0) speedFactor *= 0.56;
      if (e.paralyzeTimer > 0) speedFactor *= 0.55;
      if (e.freezeTimer > 0) speedFactor *= e.archetype.isBoss ? 0.52 : 0.2;
      if (e.paralyzeStunTimer > 0 || e.sleepTimer > 0) speedFactor = 0;

      // Voltorb & Electrode proximity Self-Destruct / Explosion fuse mechanics
      if (e.archetype.isExploder) {
        if (e.fuseTimer > 0) {
          if (e.sleepTimer <= 0 && e.paralyzeStunTimer <= 0) {
            e.fuseTimer -= dt;
          }
          if (!this.reducedMotion && Math.random() < dt * 16) {
            this.pushParticle({
              x: e.x + (Math.random() - 0.5) * e.archetype.radius * 1.4,
              y: e.y + (Math.random() - 0.5) * e.archetype.radius * 1.4,
              vx: (Math.random() - 0.5) * 90,
              vy: (Math.random() - 0.5) * 90,
              size: 4 + Math.random() * 2.5,
              life: 0.16,
              maxLife: 0.16,
              color: e.archetype.id === 'electrode' ? '#FEF08A' : '#FB923C',
              shape: 'zap',
            });
          }
          if (e.fuseTimer <= 0) {
            this.detonateExploder(e);
            this.enemies.splice(i, 1);
            continue;
          }
          speedFactor *= 0.42;
        } else {
          const triggerDist = e.archetype.explodeTriggerRadius ?? 76;
          if (
            dist <= triggerDist &&
            e.freezeTimer <= 0 &&
            e.sleepTimer <= 0 &&
            e.confuseTimer <= 0 &&
            e.paralyzeStunTimer <= 0 &&
            !this.isPlayerShadowDiving() &&
            !this.isPlayerSwooping()
          ) {
            e.fuseMax = e.archetype.explodeFuseSec ?? 0.82;
            e.fuseTimer = e.fuseMax;
            this.addDamageNumber(e.x, e.y - e.archetype.radius - 10, 'BIP!', '#FEF08A', 1.08);
            soundEngine.playBombFuse();
          }
        }
      }

      // Shiny Mega Boss ambient golden stars & Delta Stream emerald wisps
      if (e.archetype.isMegaBoss && !this.reducedMotion) {
        const enraged = e.hp < e.maxHp * 0.5;
        if (Math.random() < dt * (enraged ? 18 : 11)) {
          const a = Math.random() * Math.PI * 2;
          const r = e.archetype.radius * (0.65 + Math.random() * 0.75);
          const isStar = Math.random() < 0.55;
          this.pushParticle({
            x: e.x + Math.cos(a) * r,
            y: e.y + Math.sin(a) * r * 0.75,
            vx: -Math.sin(a) * 32,
            vy: -28 - Math.random() * 28,
            size: isStar ? 4.5 + Math.random() * 2.5 : 3.5 + Math.random() * 2,
            life: 0.45 + Math.random() * 0.25,
            maxLife: 0.7,
            color: isStar ? '#FEF08A' : enraged ? '#FB923C' : '#34D399',
            shape: isStar ? 'star' : 'spark',
          });
        }
      }

      const isWindingDash = (e.arenaDashDelay ?? 0) > 0 && e.paralyzeStunTimer <= 0 && e.sleepTimer <= 0;
      const isDashing = !isWindingDash && (e.arenaDashTimer ?? 0) > 0 && e.paralyzeStunTimer <= 0 && e.sleepTimer <= 0;

      const rangedMaxDist = e.archetype.isMegaBoss || e.isArenaBoss ? 640 : 340;
      if (
        e.archetype.isRanged &&
        dist < rangedMaxDist &&
        e.paralyzeStunTimer <= 0 &&
        e.sleepTimer <= 0 &&
        e.confuseTimer <= 0 &&
        !(e.hypnotizedTimer && e.hypnotizedTimer > 0) &&
        !(e.levitateTimer && e.levitateTimer > 0) &&
        !(e.bossInvulnTimer && e.bossInvulnTimer > 0) &&
        !isWindingDash &&
        !isDashing
      ) {
        const rateMult = e.attackSlowTimer && e.attackSlowTimer > 0 ? 0.5 : 1;
        if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt * rateMult;
          if (e.telegraphTimer <= 0) {
            this.fireEnemyAttack(e);
            if (e.archetype.isMegaBoss || e.isArenaBoss) {
              e.shootTimer = e.hp < e.maxHp * 0.5 ? 1.85 : 2.3;
            } else {
              e.shootTimer = e.archetype.isBoss ? 2.5 : 3.2;
            }
          }
        } else {
          e.shootTimer -= dt * rateMult;
          if (e.shootTimer <= 0) {
            e.telegraphTimer = e.archetype.isMegaBoss || e.isArenaBoss ? 0.6 : 0.55;
          }
        }
      }

      const desiredSpeed =
        e.archetype.isRanged && !e.archetype.isBoss && dist < 165
          ? e.archetype.speed * 0.25
          : e.archetype.speed;

      if (isWindingDash) {
        e.arenaDashDelay = Math.max(0, (e.arenaDashDelay ?? 0) - dt);
        e.vx = 0;
        e.vy = 0;
        if (!this.reducedMotion && Math.random() < dt * 22) {
          const a = Math.random() * Math.PI * 2;
          this.pushParticle({
            x: e.x + Math.cos(a) * e.archetype.radius * 0.8,
            y: e.y + Math.sin(a) * e.archetype.radius * 0.8,
            vx: -Math.cos(a) * 35,
            vy: -Math.sin(a) * 35,
            size: 4.5,
            life: 0.2,
            maxLife: 0.2,
            color: e.archetype.fallbackColor,
            shape: 'spark',
          });
        }
      } else if (isDashing && e.arenaDashTimer && e.arenaDashTimer > 0) {
        const stepDt = Math.min(dt, e.arenaDashTimer);
        e.arenaDashTimer = Math.max(0, e.arenaDashTimer - dt);
        e.x += (e.arenaDashVx ?? 0) * stepDt;
        e.y += (e.arenaDashVy ?? 0) * stepDt;
        if (!this.reducedMotion && Math.random() < dt * 42) {
          this.pushParticle({
            x: e.x + (Math.random() - 0.5) * e.archetype.radius * 0.6,
            y: e.y + (Math.random() - 0.5) * e.archetype.radius * 0.6,
            vx: -(e.arenaDashVx ?? 0) * 0.08,
            vy: -(e.arenaDashVy ?? 0) * 0.08,
            size: 7.5,
            life: 0.26,
            maxLife: 0.26,
            color: e.archetype.fallbackColor,
            shape: 'spark',
          });
        }
        if (e.arenaDashTimer <= 0) {
          e.arenaDashVx = 0;
          e.arenaDashVy = 0;
        }
      } else {
        const extraSlow =
          (e.silkSlowStacks && e.silkSlowStacks > 0 ? Math.max(0.35, 1 - e.silkSlowStacks * 0.14) : 1) *
          (this.giratinaVanishTimer > 0 ? 0.45 : 1);
        if (e.levitateTimer && e.levitateTimer > 0) {
          e.vx = 0;
          e.vy = 0;
        } else if (e.hypnotizedTimer && e.hypnotizedTimer > 0) {
          // Poliwag Spiral Hypnosis: walks slowly toward player unable to attack
          const hdx = this.px - e.x;
          const hdy = this.py - e.y;
          const hd = Math.hypot(hdx, hdy) || 1;
          e.vx = (hdx / hd) * desiredSpeed * 0.4;
          e.vy = (hdy / hd) * desiredSpeed * 0.4;
        } else if (e.confuseTimer > 0) {
          // Infatuated/confused enemies wander erratically sideways/away instead of lunging straight at the player
          const moveAngle = Math.atan2(dy, dx) + Math.sin(e.confusePhase) * 2.15 + 1.55;
          e.vx = Math.cos(moveAngle) * desiredSpeed * speedFactor * extraSlow * 0.74;
          e.vy = Math.sin(moveAngle) * desiredSpeed * speedFactor * extraSlow * 0.74;
        } else {
          e.vx = (dx / dist) * desiredSpeed * speedFactor * extraSlow;
          e.vy = (dy / dist) * desiredSpeed * speedFactor * extraSlow;
        }

        e.knockVx *= Math.pow(0.84, dt * 60);
        e.knockVy *= Math.pow(0.84, dt * 60);

        e.x += (e.vx + e.knockVx) * dt;
        e.y += (e.vy + e.knockVy) * dt;
      }

      if (!isDashing) {
        const minJ = Math.max(0, i - 10);
        for (let j = i - 1; j >= minJ; j--) {
          const other = this.enemies[j];
          const sx = e.x - other.x;
          const sy = e.y - other.y;
          const minSep = e.archetype.radius + other.archetype.radius - 2;
          const sdSq = sx * sx + sy * sy;
          if (sdSq > 0.01 && sdSq < minSep * minSep) {
            const sd = Math.sqrt(sdSq);
            const push = (minSep - sd) * 0.35;
            const inv = push / sd;
            e.x += sx * inv;
            e.y += sy * inv;
            other.x -= sx * inv;
            other.y -= sy * inv;
          }
        }

        // Resolve enemy against rocks, fallen trees, and standing tree trunks + smart slide steering
        const obsHit = resolveCircleAgainstObstacles(e.x, e.y, e.archetype.radius, this.obstacles);
        if (obsHit.collided) {
          e.x = obsHit.x;
          e.y = obsHit.y;
          const chaseNx = dx / dist;
          const chaseNy = dy / dist;
          const intoDot = chaseNx * obsHit.normalX + chaseNy * obsHit.normalY;
          if (intoDot < -0.1 && speedFactor > 0) {
            let tx = -obsHit.normalY;
            let ty = obsHit.normalX;
            if (tx * chaseNx + ty * chaseNy < 0) {
              tx = -tx;
              ty = -ty;
            }
            const slideStep = desiredSpeed * speedFactor * 0.72 * dt;
            e.x += tx * slideStep;
            e.y += ty * slideStep;
            const afterSlide = resolveCircleAgainstObstacles(
              e.x,
              e.y,
              e.archetype.radius,
              this.obstacles
            );
            e.x = afterSlide.x;
            e.y = afterSlide.y;
          }
        }
      }

      const clampedEnemy = this.clampToPlayableBounds(e.x, e.y, e.archetype.radius + 10);
      e.x = clampedEnemy.x;
      e.y = clampedEnemy.y;

      if (isWindingDash || isDashing) {
        if ((e.arenaDashVx ?? 0) !== 0 || (e.arenaDashVy ?? 0) !== 0) {
          e.dirRow = spriteCollab.directionFromVector(e.arenaDashVx ?? dx, e.arenaDashVy ?? dy);
        }
        e.animTime += dt * (isDashing ? 1.85 : 0.45);
      } else {
        e.dirRow = spriteCollab.directionFromVector(dx, dy);
        e.animTime += dt * (speedFactor === 0 ? 0.15 : speedFactor < 0.8 ? 0.55 : 1);
      }

      const pdx = this.px - e.x;
      const pdy = this.py - e.y;
      const contactR = e.archetype.radius + 14;
      // Armed Voltorb/Electrode deals its damage via the telegraphed blast rather than instant melee double-hit
      if (
        !e.bossHidden &&
        pdx * pdx + pdy * pdy < contactR * contactR &&
        !(e.archetype.isExploder && e.fuseTimer > 0)
      ) {
        const contactDmg = this.computeEnemyDamage(e, 1);
        const dealt = this.hurtPlayer(contactDmg, e.archetype.pokemonType);
        if (dealt) {
          if (e.archetype.inflictsBurn) {
            this.applyBurnToPlayer(4.2, Math.max(3, Math.round(contactDmg * 0.24)));
          } else {
            this.maybeInflictTypeStatusOnPlayer(e.archetype.pokemonType, contactDmg, 0.85);
          }
        }
      }
    }
  }

  private detonateExploder(e: EnemyEntity): void {
    const isBig = e.archetype.id === 'electrode';
    const blastRadius = e.archetype.explodeRadius ?? (isBig ? 106 : 78);
    const blastDmg = Math.max(10, this.computeEnemyDamage(e, 1));

    this.spawnRing(e.x, e.y, '#EF4444', blastRadius);
    this.spawnRing(e.x, e.y, '#FACC15', blastRadius * 0.65);
    this.spawnBurst(e.x, e.y, '#FB923C', isBig ? 22 : 15);
    this.spawnBurst(e.x, e.y, '#FEF08A', isBig ? 14 : 9);
    this.addDamageNumber(
      e.x,
      e.y - e.archetype.radius - 8,
      isBig ? 'EXPLOSÃO!' : 'BOOM!',
      '#FEF08A',
      isBig ? 1.32 : 1.18
    );
    this.triggerShake(isBig ? 8.5 : 5.5, isBig ? 0.24 : 0.18);
    soundEngine.playBombExplosion(isBig);

    // Damage player if still inside the blast radius
    if (
      !this.isPlayerShadowDiving() &&
      !this.isPlayerSwooping() &&
      Math.hypot(this.px - e.x, this.py - e.y) <= blastRadius + 14
    ) {
      this.hurtPlayer(blastDmg, e.archetype.pokemonType);
    }

    // Collateral damage to other nearby enemies (authentic PMD Self-Destruct chaos!)
    const friendlySplash = Math.max(8, Math.round(blastDmg * 0.5));
    for (const other of this.enemies) {
      if (other.id === e.id || other.hp <= 0) continue;
      const odx = other.x - e.x;
      const ody = other.y - e.y;
      const od = Math.hypot(odx, ody) || 1;
      if (od <= blastRadius + other.archetype.radius) {
        this.damageEnemy(
          other,
          friendlySplash,
          '#FB923C',
          (odx / od) * 240,
          (ody / od) * 240,
          false,
          true,
          false,
          undefined,
          e.archetype.pokemonType
        );
      }
    }
  }

  private scheduleArenaBossDash(
    e: EnemyEntity,
    targetAngle: number,
    requestedLength: number,
    dashSpeed: number,
    telegraphDelay: number,
    laserColor: string,
    laserWidth: number,
    hazardDmg: number,
    options?: {
      inflictsBurn?: boolean;
      laserAngles?: number[];
      laserColors?: string[];
      spawnLaser?: boolean;
    }
  ): void {
    const margin = e.archetype.radius + 10;
    const cos = Math.cos(targetAngle);
    const sin = Math.sin(targetAngle);
    const finalDist = this.raycastBoundDistance(e.x, e.y, targetAngle, requestedLength, margin);
    const endPos = this.clampToPlayableBounds(e.x + cos * finalDist, e.y + sin * finalDist, margin);
    const endX = endPos.x;
    const endY = endPos.y;
    const actualDist = Math.hypot(endX - e.x, endY - e.y);

    const dashDuration = Math.max(0.24, actualDist / Math.max(240, dashSpeed));
    e.arenaDashDelay = telegraphDelay;
    e.arenaDashTimer = dashDuration;
    if (actualDist > 1) {
      e.arenaDashVx = (endX - e.x) / dashDuration;
      e.arenaDashVy = (endY - e.y) / dashDuration;
    } else {
      e.arenaDashVx = cos * dashSpeed;
      e.arenaDashVy = sin * dashSpeed;
    }
    e.dirRow = spriteCollab.directionFromVector(e.arenaDashVx, e.arenaDashVy);

    if (options?.spawnLaser !== false) {
      const offsets = options?.laserAngles ?? [0];
      const hazardTimer = telegraphDelay + Math.min(0.25, dashDuration * 0.38);
      offsets.forEach((off, idx) => {
        const lAngle = targetAngle + off;
        const lDist = this.raycastBoundDistance(e.x, e.y, lAngle, requestedLength, margin);
        this.arenaHazards.push({
          id: this.nextId++,
          kind: 'laser_line',
          x: e.x,
          y: e.y,
          radius: 0,
          angle: lAngle,
          length: Math.max(28, lDist),
          width: laserWidth,
          arms: 1,
          timer: hazardTimer,
          maxTimer: hazardTimer,
          damage: hazardDmg,
          color: options?.laserColors?.[idx] ?? laserColor,
          inflictsBurn: options?.inflictsBurn,
          attackType: e.archetype.pokemonType,
        });
      });
    }
  }

  private fireEnemyAttack(e: EnemyEntity): void {
    const prevHazardCount = this.arenaHazards.length;
    const aimTarget = this.getNearestAlivePlayerPos(e.x, e.y);
    const baseAngle = Math.atan2(aimTarget.y - e.y, aimTarget.x - e.x);
    const bossDmg = this.computeEnemyDamage(e, 0.8);

    if (e.archetype.isBoss) {
      const playableCounterpart = PLAYABLE_BOSS_STARTER_MAP[e.archetype.id];
      if (playableCounterpart) {
        e.bossSuperCounter = (e.bossSuperCounter ?? 0) + 1;
        const superCadence = e.hp < e.maxHp * 0.5 ? 2 : 3;
        const hasOwnActiveSuper = this.bossSupers.some((bs) => bs.ownerId === e.id);
        if (!hasOwnActiveSuper && e.bossSuperCounter >= superCadence) {
          e.bossSuperCounter = 0;
          this.triggerBossPlayableSuper(e, playableCounterpart, baseAngle, aimTarget);
        } else {
          this.fireBossPlayableBasicAttack(e, playableCounterpart, baseAngle, aimTarget);
        }
        for (let k = prevHazardCount; k < this.arenaHazards.length; k++) {
          if (!this.arenaHazards[k].attackType) {
            this.arenaHazards[k].attackType = e.archetype.pokemonType;
          }
        }
        return;
      }

      const bossBurns = Boolean(e.archetype.inflictsBurn);
      const pushBossOrb = (angle: number, speed: number, color: string, radius = 9, life = 2.6) => {
        this.enemyProjectiles.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius,
          damage: bossDmg,
          color,
          life,
          inflictsBurn: bossBurns,
          attackType: e.archetype.pokemonType,
        });
      };

      if (e.isArenaBoss) {
        const cycle = e.attackCycle % 3;
        e.attackCycle++;
        const hazardDmg = this.computeEnemyDamage(e, 1.05);
        const arenaClamp = (px: number, py: number) => this.clampToPlayableBounds(px, py, 68);

        if (e.archetype.id === 'zoroark_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: Shadow Dash Corridor + Full Charge
            this.scheduleArenaBossDash(e, baseAngle, 520, 680, 0.34, '#E11D48', 40, hazardDmg);
          } else if (cycle === 1) {
            // Unique Mechanic 2: 3 Illusion Slam Traps around player
            for (let k = 0; k < 3; k++) {
              const offA = baseAngle + (k - 1) * 1.1;
              const offD = k === 1 ? 0 : 88;
              const slamPos = arenaClamp(this.px + Math.cos(offA) * offD, this.py + Math.sin(offA) * offD);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 66,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.0,
                maxTimer: 1.0,
                damage: hazardDmg,
                color: '#A855F7',
              });
            }
          } else {
            for (let k = -2; k <= 2; k++) {
              pushBossOrb(baseAngle + k * 0.19, 232, k % 2 === 0 ? '#E11D48' : '#7C3AED', 8, 2.5);
            }
          }
          return;
        }

        if (e.archetype.id === 'terrakion_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: Seismic Quake Zones across the clearing
            for (let k = 0; k < 4; k++) {
              const a = baseAngle + (k * Math.PI) / 2;
              const d = k === 0 ? 0 : 120;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 76,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.12,
                maxTimer: 1.12,
                damage: hazardDmg,
                color: '#D97706',
              });
            }
          } else if (cycle === 1) {
            // Unique Mechanic 2: Heavy Boulder Charge Corridor
            this.scheduleArenaBossDash(e, baseAngle, 480, 620, 0.38, '#F59E0B', 54, hazardDmg);
          } else {
            for (let k = 0; k < 8; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 8, 195, k % 2 === 0 ? '#D97706' : '#A8A29E', 11, 2.7);
            }
          }
          return;
        }

        if (e.archetype.id === 'volcarona_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: 4-Arm Solar Cross Beam
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 520,
              width: 34,
              arms: 4,
              timer: 1.05,
              maxTimer: 1.05,
              damage: hazardDmg,
              color: '#F97316',
              inflictsBurn: true,
            });
          } else if (cycle === 1) {
            // Unique Mechanic 2: Burning Solar Eruption Rings
            for (let k = 0; k < 4; k++) {
              const a = this.ambientTime + (k * Math.PI) / 2;
              const slamPos = arenaClamp(
                this.px + Math.cos(a) * (k === 0 ? 0 : 105),
                this.py + Math.sin(a) * (k === 0 ? 0 : 105)
              );
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 68,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.0,
                maxTimer: 1.0,
                damage: hazardDmg,
                color: '#FB923C',
                inflictsBurn: true,
              });
            }
          } else {
            const spin = this.ambientTime * 0.9;
            for (let k = 0; k < 8; k++) {
              pushBossOrb(spin + (k * Math.PI * 2) / 8, 200, k % 2 === 0 ? '#F97316' : '#FDE047', 9, 2.7);
            }
          }
          return;
        }

        if (e.archetype.id === 'zekrom_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: Twin Cross-Lightning Spears + Full Charge
            this.scheduleArenaBossDash(e, baseAngle, 540, 700, 0.34, '#3B82F6', 34, hazardDmg, {
              laserAngles: [-0.16, 0.16],
              laserColors: ['#3B82F6', '#60A5FA'],
            });
          } else if (cycle === 1) {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: 0,
              y: 0,
              radius: 0,
              angle: Math.PI / 4,
              length: 520,
              width: 36,
              arms: 4,
              timer: 1.05,
              maxTimer: 1.05,
              damage: hazardDmg,
              color: '#38BDF8',
            });
          } else {
            for (let k = 0; k < 8; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 8, 212, '#3B82F6', 9, 2.6);
            }
          }
          return;
        }

        if (e.archetype.id === 'kyurem_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: 6-Arm Absolute Zero Starburst
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 540,
              width: 30,
              arms: 6,
              timer: 1.1,
              maxTimer: 1.1,
              damage: hazardDmg,
              color: '#67E8F9',
              inflictsSlow: true,
            });
          } else if (cycle === 1) {
            for (let k = 0; k < 4; k++) {
              const a = baseAngle + (k * Math.PI) / 2;
              const slamPos = arenaClamp(
                this.px + Math.cos(a) * (k === 0 ? 0 : 115),
                this.py + Math.sin(a) * (k === 0 ? 0 : 115)
              );
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 74,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.05,
                maxTimer: 1.05,
                damage: hazardDmg,
                color: '#BAE6FD',
                inflictsSlow: true,
              });
            }
          } else {
            for (let k = 0; k < 10; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 10, 210, k % 2 === 0 ? '#67E8F9' : '#E0F2FE', 9, 2.8);
            }
          }
          return;
        }

        if (e.archetype.id === 'genesect_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: 3-Lane Techno Laser Barrage
            for (let k = -1; k <= 1; k++) {
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'laser_line',
                x: e.x,
                y: e.y,
                radius: 0,
                angle: baseAngle + k * 0.24,
                length: 560,
                width: 30,
                arms: 1,
                timer: 0.85,
                maxTimer: 0.85,
                damage: hazardDmg,
                color: k === 0 ? '#C084FC' : '#38BDF8',
              });
            }
          } else if (cycle === 1) {
            // Unique Mechanic 2: Techno Cross Nova + Turbo Dash
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle + Math.PI / 4,
              length: 540,
              width: 34,
              arms: 4,
              timer: 1.0,
              maxTimer: 1.0,
              damage: hazardDmg,
              color: '#A855F7',
            });
            this.scheduleArenaBossDash(e, baseAngle, 440, 690, 0.28, '#A855F7', 34, hazardDmg, {
              spawnLaser: false,
            });
          } else {
            for (let k = 0; k < 10; k++) {
              pushBossOrb(
                baseAngle + (k * Math.PI * 2) / 10,
                225,
                k % 2 === 0 ? '#C084FC' : '#38BDF8',
                9,
                2.6
              );
            }
          }
          return;
        }

        if (e.archetype.id === 'reshiram_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: 6-Arm Blue Flare Cross
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 560,
              width: 32,
              arms: 6,
              timer: 1.02,
              maxTimer: 1.02,
              damage: hazardDmg,
              color: '#60A5FA',
              inflictsBurn: true,
            });
          } else if (cycle === 1) {
            // Unique Mechanic 2: 5 Blue-Flame Eruption Pillars
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 122;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 72,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.05,
                maxTimer: 1.05,
                damage: hazardDmg,
                color: '#F97316',
                inflictsBurn: true,
              });
            }
          } else {
            this.scheduleArenaBossDash(e, baseAngle, 560, 720, 0.32, '#FB923C', 44, hazardDmg, {
              inflictsBurn: true,
            });
            for (let k = -2; k <= 2; k++) {
              pushBossOrb(baseAngle + k * 0.25, 222, '#F8FAFC', 9, 2.6);
            }
          }
          return;
        }

        if (e.archetype.id === 'giratina_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: Distortion Rift Slams
            for (let k = 0; k < 4; k++) {
              const a = baseAngle + (k * Math.PI) / 2;
              const slamPos = arenaClamp(
                this.px + Math.cos(a) * (k === 0 ? 0 : 112),
                this.py + Math.sin(a) * (k === 0 ? 0 : 112)
              );
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 78,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.0,
                maxTimer: 1.0,
                damage: hazardDmg,
                color: '#A855F7',
                inflictsSlow: true,
              });
            }
          } else if (cycle === 1) {
            // Unique Mechanic 2: Dual Shadow-Force Blades + Full Shadow Charge
            this.scheduleArenaBossDash(e, baseAngle, 580, 740, 0.32, '#9333EA', 38, hazardDmg, {
              laserAngles: [-0.14, 0.14],
              laserColors: ['#9333EA', '#E11D48'],
            });
          } else {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: 0,
              y: 0,
              radius: 0,
              angle: this.ambientTime,
              length: 560,
              width: 32,
              arms: 6,
              timer: 1.08,
              maxTimer: 1.08,
              damage: hazardDmg,
              color: '#C084FC',
            });
            for (let k = 0; k < 8; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 8, 224, '#A855F7', 10, 2.7);
            }
          }
          return;
        }

        if (e.archetype.id === 'arceus_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: 5 Celestial Judgment Pillars
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 128;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 82,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.02,
                maxTimer: 1.02,
                damage: hazardDmg,
                color: '#FDE047',
              });
            }
          } else if (cycle === 1) {
            // Unique Mechanic 2: 8-Arm Alpha Supernova Cross
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 600,
              width: 30,
              arms: 8,
              timer: 1.12,
              maxTimer: 1.12,
              damage: hazardDmg,
              color: '#FEF08A',
            });
          } else {
            this.scheduleArenaBossDash(e, baseAngle, 600, 760, 0.32, '#FACC15', 48, hazardDmg);
            for (let k = 0; k < 12; k++) {
              pushBossOrb(
                baseAngle + (k * Math.PI * 2) / 12,
                235,
                k % 2 === 0 ? '#FEF08A' : '#38BDF8',
                10,
                2.8
              );
            }
          }
          return;
        }

        if (e.archetype.id === 'darkrai_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: Dark Void Nightmare Slams around player
            for (let k = 0; k < 4; k++) {
              const a = baseAngle + (k * Math.PI) / 2;
              const slamPos = arenaClamp(
                this.px + Math.cos(a) * (k === 0 ? 0 : 108),
                this.py + Math.sin(a) * (k === 0 ? 0 : 108)
              );
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 74,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.95,
                maxTimer: 0.95,
                damage: hazardDmg,
                color: '#E11D48',
                inflictsSlow: true,
              });
            }
          } else if (cycle === 1) {
            // Unique Mechanic 2: Dual Crimson Nightmare Slash + Full Shadow Dash
            this.scheduleArenaBossDash(e, baseAngle, 580, 760, 0.3, '#E11D48', 36, hazardDmg, {
              laserAngles: [-0.18, 0.18],
            });
          } else {
            for (let k = 0; k < 10; k++) {
              pushBossOrb(
                baseAngle + (k * Math.PI * 2) / 10,
                238,
                k % 2 === 0 ? '#E11D48' : '#7C3AED',
                9,
                2.6
              );
            }
          }
          return;
        }

        if (e.archetype.id === 'dialga_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: 6-Arm Roar of Time Starburst
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 600,
              width: 34,
              arms: 6,
              timer: 1.0,
              maxTimer: 1.0,
              damage: hazardDmg,
              color: '#38BDF8',
              inflictsSlow: true,
            });
          } else if (cycle === 1) {
            // Unique Mechanic 2: Temporal Stasis Traps around player
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 122;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 76,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.02,
                maxTimer: 1.02,
                damage: hazardDmg,
                color: '#60A5FA',
                inflictsSlow: true,
              });
            }
          } else {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'laser_line',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 600,
              width: 48,
              arms: 1,
              timer: 0.8,
              maxTimer: 0.8,
              damage: hazardDmg,
              color: '#93C5FD',
            });
            for (let k = 0; k < 10; k++) {
              pushBossOrb(
                baseAngle + (k * Math.PI * 2) / 10,
                228,
                k % 2 === 0 ? '#38BDF8' : '#E2E8F0',
                10,
                2.7
              );
            }
          }
          return;
        }

        if (e.archetype.id === 'palkia_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: Twin Spacial Rend Beams + Full Warp Dash
            this.scheduleArenaBossDash(e, baseAngle, 600, 760, 0.3, '#F472B6', 40, hazardDmg, {
              laserAngles: [-0.15, 0.15],
            });
          } else if (cycle === 1) {
            // Unique Mechanic 2: 4 Dimensional Rift Zones
            for (let k = 0; k < 4; k++) {
              const a = baseAngle + (k * Math.PI) / 2;
              const slamPos = arenaClamp(
                this.px + Math.cos(a) * (k === 0 ? 0 : 118),
                this.py + Math.sin(a) * (k === 0 ? 0 : 118)
              );
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 78,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.96,
                maxTimer: 0.96,
                damage: hazardDmg,
                color: '#EC4899',
              });
            }
          } else {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: 0,
              y: 0,
              radius: 0,
              angle: baseAngle + Math.PI / 4,
              length: 580,
              width: 34,
              arms: 4,
              timer: 1.0,
              maxTimer: 1.0,
              damage: hazardDmg,
              color: '#F472B6',
            });
            for (let k = 0; k < 10; k++) {
              pushBossOrb(
                baseAngle + (k * Math.PI * 2) / 10,
                236,
                k % 2 === 0 ? '#F472B6' : '#C084FC',
                10,
                2.7
              );
            }
          }
          return;
        }

        if (e.archetype.id === 'groudon_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: 5 Precipice Blades Eruption Pillars
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 126;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 82,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.04,
                maxTimer: 1.04,
                damage: hazardDmg,
                color: '#EF4444',
                inflictsBurn: true,
              });
            }
          } else if (cycle === 1) {
            // Unique Mechanic 2: Primordial Magma Rush Corridor
            this.scheduleArenaBossDash(e, baseAngle, 580, 710, 0.34, '#F97316', 56, hazardDmg, {
              inflictsBurn: true,
            });
          } else {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 580,
              width: 36,
              arms: 4,
              timer: 1.02,
              maxTimer: 1.02,
              damage: hazardDmg,
              color: '#FB923C',
              inflictsBurn: true,
            });
            for (let k = 0; k < 10; k++) {
              pushBossOrb(
                baseAngle + (k * Math.PI * 2) / 10,
                220,
                k % 2 === 0 ? '#EF4444' : '#FACC15',
                11,
                2.8
              );
            }
          }
          return;
        }

        if (e.archetype.id === 'kyogre_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: 6-Arm Origin Pulse Cross Nova
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 600,
              width: 34,
              arms: 6,
              timer: 1.0,
              maxTimer: 1.0,
              damage: hazardDmg,
              color: '#0EA5E9',
              inflictsSlow: true,
            });
          } else if (cycle === 1) {
            // Unique Mechanic 2: 5 Abyssal Maelstrom Slams
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 124;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 80,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.0,
                maxTimer: 1.0,
                damage: hazardDmg,
                color: '#38BDF8',
                inflictsSlow: true,
              });
            }
          } else {
            for (let k = 0; k < 12; k++) {
              pushBossOrb(
                baseAngle + (k * Math.PI * 2) / 12,
                232,
                k % 2 === 0 ? '#0EA5E9' : '#BAE6FD',
                10,
                2.8
              );
            }
          }
          return;
        }

        if (e.archetype.id === 'deoxys_boss') {
          if (cycle === 0) {
            // Unique Mechanic 1: 3-Lane Psycho Boost Hyper Beams + Full Warp Dash
            this.scheduleArenaBossDash(e, baseAngle, 620, 790, 0.28, '#FACC15', 34, hazardDmg, {
              laserAngles: [-0.22, 0, 0.22],
              laserColors: ['#F472B6', '#FACC15', '#F472B6'],
            });
          } else if (cycle === 1) {
            // Unique Mechanic 2: 8-Arm Cosmic Starburst + Meteor Slams
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: 0,
              y: 0,
              radius: 0,
              angle: this.ambientTime,
              length: 620,
              width: 30,
              arms: 8,
              timer: 1.04,
              maxTimer: 1.04,
              damage: hazardDmg,
              color: '#FDE047',
            });
            for (let k = 0; k < 4; k++) {
              const a = baseAngle + (k * Math.PI) / 2;
              const slamPos = arenaClamp(
                this.px + Math.cos(a) * (k === 0 ? 0 : 126),
                this.py + Math.sin(a) * (k === 0 ? 0 : 126)
              );
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 76,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.98,
                maxTimer: 0.98,
                damage: hazardDmg,
                color: '#38BDF8',
              });
            }
          } else {
            for (let k = 0; k < 14; k++) {
              pushBossOrb(
                baseAngle + (k * Math.PI * 2) / 14,
                248,
                k % 2 === 0 ? '#FACC15' : '#F472B6',
                10,
                2.8
              );
            }
          }
          return;
        }

        if (e.archetype.id === 'great_tusk_boss') {
          if (cycle === 0) {
            this.scheduleArenaBossDash(e, baseAngle, 580, 740, 0.34, '#EA580C', 56, hazardDmg);
          } else if (cycle === 1) {
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 124;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 80,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 1.0,
                maxTimer: 1.0,
                damage: hazardDmg,
                color: '#EA580C',
              });
            }
          } else {
            for (let k = 0; k < 10; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 10, 220, k % 2 === 0 ? '#EA580C' : '#FDBA74', 11, 2.7);
            }
          }
          return;
        }

        if (e.archetype.id === 'flutter_mane_boss') {
          if (cycle === 0) {
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 114;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 74,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.94,
                maxTimer: 0.94,
                damage: hazardDmg,
                color: '#C084FC',
                inflictsSlow: true,
              });
            }
          } else if (cycle === 1) {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 580,
              width: 30,
              arms: 6,
              timer: 0.98,
              maxTimer: 0.98,
              damage: hazardDmg,
              color: '#E879F9',
            });
          } else {
            for (let k = 0; k < 12; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 12, 242, k % 2 === 0 ? '#C084FC' : '#F472B6', 9, 2.7);
            }
          }
          return;
        }

        if (e.archetype.id === 'iron_hands_boss') {
          if (cycle === 0) {
            this.scheduleArenaBossDash(e, baseAngle, 560, 720, 0.34, '#F59E0B', 54, hazardDmg, {
              laserAngles: [-0.14, 0.14],
              laserColors: ['#F59E0B', '#FACC15'],
            });
          } else if (cycle === 1) {
            for (let k = 0; k < 4; k++) {
              const a = baseAngle + (k * Math.PI) / 2;
              const slamPos = arenaClamp(
                this.px + Math.cos(a) * (k === 0 ? 0 : 118),
                this.py + Math.sin(a) * (k === 0 ? 0 : 118)
              );
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 82,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.98,
                maxTimer: 0.98,
                damage: hazardDmg,
                color: '#F59E0B',
              });
            }
          } else {
            for (let k = 0; k < 10; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 10, 232, k % 2 === 0 ? '#F59E0B' : '#38BDF8', 10, 2.7);
            }
          }
          return;
        }

        if (e.archetype.id === 'iron_moth_boss') {
          if (cycle === 0) {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 600,
              width: 32,
              arms: 6,
              timer: 0.96,
              maxTimer: 0.96,
              damage: hazardDmg,
              color: '#FB923C',
              inflictsBurn: true,
            });
          } else if (cycle === 1) {
            for (let k = -1; k <= 1; k++) {
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'laser_line',
                x: e.x,
                y: e.y,
                radius: 0,
                angle: baseAngle + k * 0.22,
                length: 600,
                width: 32,
                arms: 1,
                timer: 0.82,
                maxTimer: 0.82,
                damage: hazardDmg,
                color: k === 0 ? '#EF4444' : '#38BDF8',
                inflictsBurn: true,
              });
            }
          } else {
            for (let k = 0; k < 12; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 12, 236, k % 2 === 0 ? '#FB923C' : '#38BDF8', 9, 2.7);
            }
          }
          return;
        }

        if (e.archetype.id === 'roaring_moon_boss') {
          if (cycle === 0) {
            this.scheduleArenaBossDash(e, baseAngle, 640, 810, 0.28, '#F43F5E', 42, hazardDmg, {
              laserAngles: [-0.18, 0.18],
              laserColors: ['#F43F5E', '#38BDF8'],
            });
          } else if (cycle === 1) {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: 0,
              y: 0,
              radius: 0,
              angle: this.ambientTime,
              length: 600,
              width: 30,
              arms: 6,
              timer: 1.0,
              maxTimer: 1.0,
              damage: hazardDmg,
              color: '#F43F5E',
            });
          } else {
            for (let k = 0; k < 12; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 12, 246, k % 2 === 0 ? '#F43F5E' : '#FACC15', 10, 2.7);
            }
          }
          return;
        }

        if (e.archetype.id === 'iron_valiant_boss') {
          if (cycle === 0) {
            this.scheduleArenaBossDash(e, baseAngle, 620, 800, 0.28, '#F472B6', 38, hazardDmg, {
              laserAngles: [-0.2, 0, 0.2],
              laserColors: ['#F472B6', '#34D399', '#F472B6'],
            });
          } else if (cycle === 1) {
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 120;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 76,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.92,
                maxTimer: 0.92,
                damage: hazardDmg,
                color: '#F472B6',
              });
            }
          } else {
            for (let k = 0; k < 12; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 12, 248, k % 2 === 0 ? '#F472B6' : '#34D399', 9, 2.7);
            }
          }
          return;
        }

        if (e.archetype.id === 'walking_wake_boss') {
          if (cycle === 0) {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 620,
              width: 34,
              arms: 6,
              timer: 0.96,
              maxTimer: 0.96,
              damage: hazardDmg,
              color: '#38BDF8',
              inflictsSlow: true,
            });
          } else if (cycle === 1) {
            this.scheduleArenaBossDash(e, baseAngle, 600, 770, 0.3, '#0EA5E9', 42, hazardDmg);
          } else {
            for (let k = 0; k < 12; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 12, 240, k % 2 === 0 ? '#38BDF8' : '#FB7185', 10, 2.8);
            }
          }
          return;
        }

        if (e.archetype.id === 'iron_thorns_boss') {
          if (cycle === 0) {
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 128;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 82,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.98,
                maxTimer: 0.98,
                damage: hazardDmg,
                color: '#22C55E',
              });
            }
          } else if (cycle === 1) {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle + Math.PI / 4,
              length: 600,
              width: 36,
              arms: 4,
              timer: 0.96,
              maxTimer: 0.96,
              damage: hazardDmg,
              color: '#FACC15',
            });
          } else {
            for (let k = 0; k < 12; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 12, 232, k % 2 === 0 ? '#22C55E' : '#FACC15', 11, 2.8);
            }
          }
          return;
        }

        if (e.archetype.id === 'xerneas_boss') {
          if (cycle === 0) {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 620,
              width: 32,
              arms: 8,
              timer: 1.0,
              maxTimer: 1.0,
              damage: hazardDmg,
              color: '#38BDF8',
            });
          } else if (cycle === 1) {
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 124;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 78,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.96,
                maxTimer: 0.96,
                damage: hazardDmg,
                color: '#F472B6',
              });
            }
          } else {
            for (let k = 0; k < 14; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 14, 244, k % 2 === 0 ? '#38BDF8' : '#FDE047', 10, 2.8);
            }
          }
          return;
        }

        if (e.archetype.id === 'yveltal_boss') {
          if (cycle === 0) {
            this.scheduleArenaBossDash(e, baseAngle, 620, 800, 0.28, '#E11D48', 42, hazardDmg, {
              laserAngles: [-0.16, 0.16],
              laserColors: ['#E11D48', '#1E293B'],
            });
          } else if (cycle === 1) {
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 120;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 80,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.94,
                maxTimer: 0.94,
                damage: hazardDmg,
                color: '#E11D48',
                inflictsSlow: true,
              });
            }
          } else {
            for (let k = 0; k < 14; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 14, 248, k % 2 === 0 ? '#E11D48' : '#7C3AED', 10, 2.8);
            }
          }
          return;
        }

        if (e.archetype.id === 'solgaleo_boss') {
          if (cycle === 0) {
            this.scheduleArenaBossDash(e, baseAngle, 640, 810, 0.28, '#FACC15', 46, hazardDmg, {
              inflictsBurn: true,
            });
          } else if (cycle === 1) {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: e.x,
              y: e.y,
              radius: 0,
              angle: baseAngle,
              length: 620,
              width: 34,
              arms: 6,
              timer: 0.96,
              maxTimer: 0.96,
              damage: hazardDmg,
              color: '#FACC15',
              inflictsBurn: true,
            });
          } else {
            for (let k = 0; k < 14; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 14, 246, k % 2 === 0 ? '#FACC15' : '#FB923C', 10, 2.8);
            }
          }
          return;
        }

        if (e.archetype.id === 'lunala_boss') {
          if (cycle === 0) {
            for (let k = -1; k <= 1; k++) {
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'laser_line',
                x: e.x,
                y: e.y,
                radius: 0,
                angle: baseAngle + k * 0.22,
                length: 620,
                width: 36,
                arms: 1,
                timer: 0.8,
                maxTimer: 0.8,
                damage: hazardDmg,
                color: k === 0 ? '#A855F7' : '#38BDF8',
              });
            }
          } else if (cycle === 1) {
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 124;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 80,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.94,
                maxTimer: 0.94,
                damage: hazardDmg,
                color: '#A855F7',
              });
            }
          } else {
            for (let k = 0; k < 14; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 14, 248, k % 2 === 0 ? '#A855F7' : '#FACC15', 10, 2.8);
            }
          }
          return;
        }

        if (e.archetype.id === 'koraidon_boss') {
          if (cycle === 0) {
            this.scheduleArenaBossDash(e, baseAngle, 650, 840, 0.28, '#EF4444', 50, hazardDmg, {
              laserAngles: [-0.15, 0.15],
              laserColors: ['#EF4444', '#FACC15'],
              inflictsBurn: true,
            });
          } else if (cycle === 1) {
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 128;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 84,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.94,
                maxTimer: 0.94,
                damage: hazardDmg,
                color: '#EF4444',
                inflictsBurn: true,
              });
            }
          } else {
            for (let k = 0; k < 14; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 14, 254, k % 2 === 0 ? '#EF4444' : '#FACC15', 10, 2.8);
            }
          }
          return;
        }

        if (e.archetype.id === 'eternatus_boss') {
          if (cycle === 0) {
            this.scheduleArenaBossDash(e, baseAngle, 660, 860, 0.28, '#C084FC', 48, hazardDmg, {
              laserAngles: [-0.24, 0, 0.24],
              laserColors: ['#C084FC', '#E11D48', '#C084FC'],
            });
          } else if (cycle === 1) {
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'cross_nova',
              x: 0,
              y: 0,
              radius: 0,
              angle: this.ambientTime,
              length: 650,
              width: 34,
              arms: 8,
              timer: 0.98,
              maxTimer: 0.98,
              damage: hazardDmg,
              color: '#C084FC',
            });
            for (let k = 0; k < 5; k++) {
              const a = baseAngle + (k * Math.PI * 2) / 4;
              const d = k === 0 ? 0 : 132;
              const slamPos = arenaClamp(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
              this.arenaHazards.push({
                id: this.nextId++,
                kind: 'zone_slam',
                x: slamPos.x,
                y: slamPos.y,
                radius: 82,
                angle: 0,
                length: 0,
                width: 0,
                arms: 1,
                timer: 0.96,
                maxTimer: 0.96,
                damage: hazardDmg,
                color: '#E11D48',
              });
            }
          } else {
            for (let k = 0; k < 16; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 16, 260, k % 2 === 0 ? '#C084FC' : '#E11D48', 11, 2.9);
            }
          }
          return;
        }

        // Mega Rayquaza Shiny (Arena Tier 6): combines all 3 signature hazards
        if (cycle === 0) {
          this.scheduleArenaBossDash(e, baseAngle, 580, 750, 0.32, '#10B981', 44, hazardDmg);
        } else if (cycle === 1) {
          this.arenaHazards.push({
            id: this.nextId++,
            kind: 'cross_nova',
            x: e.x,
            y: e.y,
            radius: 0,
            angle: baseAngle,
            length: 560,
            width: 32,
            arms: 6,
            timer: 1.05,
            maxTimer: 1.05,
            damage: hazardDmg,
            color: '#FACC15',
          });
        } else {
          for (let k = 0; k < 4; k++) {
            const a = baseAngle + (k * Math.PI) / 2;
            const slamPos = arenaClamp(
              this.px + Math.cos(a) * (k === 0 ? 0 : 120),
              this.py + Math.sin(a) * (k === 0 ? 0 : 120)
            );
            this.arenaHazards.push({
              id: this.nextId++,
              kind: 'zone_slam',
              x: slamPos.x,
              y: slamPos.y,
              radius: 78,
              angle: 0,
              length: 0,
              width: 0,
              arms: 1,
              timer: 1.05,
              maxTimer: 1.05,
              damage: hazardDmg,
              color: '#34D399',
            });
          }
          for (let k = 0; k < 10; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 10, 215, k % 2 === 0 ? '#10B981' : '#FACC15', 10, 2.8);
          }
        }
        return;
      }

      switch (e.archetype.id) {
        case 'articuno_boss': {
          // 7-way glacial blizzard spread aimed at explorer
          for (let k = -3; k <= 3; k++) {
            pushBossOrb(baseAngle + k * 0.24, 205, '#67E8F9', 9, 2.7);
          }
          break;
        }
        case 'zapdos_boss': {
          // 8-way high-voltage rapid ring
          for (let k = 0; k < 8; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 8, 238, '#FACC15', 8, 2.4);
          }
          break;
        }
        case 'moltres_boss': {
          // Solar flame ring + 3 aimed incandescent embers
          for (let k = 0; k < 6; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 6, 190, '#FB923C', 9, 2.6);
          }
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.18, 240, '#EF4444', 9, 2.4);
          }
          break;
        }
        case 'raikou_boss': {
          // Fast focused 5-bolt thunder fang volley
          for (let k = -2; k <= 2; k++) {
            pushBossOrb(baseAngle + k * 0.16, 260, '#FDE047', 8, 2.3);
          }
          break;
        }
        case 'entei_boss': {
          // Heavy 8-way volcanic magma nova
          for (let k = 0; k < 8; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 8, 195, '#F97316', 10, 2.8);
          }
          break;
        }
        case 'suicune_boss': {
          // 7-orb sweeping aurora wave
          for (let k = -3; k <= 3; k++) {
            pushBossOrb(baseAngle + k * 0.2, 224, '#38BDF8', 9, 2.6);
          }
          break;
        }
        case 'lugia_boss': {
          // 10-way Aeroblast tempest ring
          for (let k = 0; k < 10; k++) {
            const a = baseAngle + (k * Math.PI * 2) / 10;
            pushBossOrb(a, k % 2 === 0 ? 225 : 185, k % 2 === 0 ? '#93C5FD' : '#E0F2FE', 10, 2.8);
          }
          break;
        }
        case 'ho_oh_boss': {
          // 8-way Sacred Fire rainbow sunburst
          for (let k = 0; k < 8; k++) {
            const a = baseAngle + (k * Math.PI * 2) / 8;
            pushBossOrb(a, 215, k % 2 === 0 ? '#F59E0B' : '#FB7185', 10, 2.8);
          }
          break;
        }
        case 'zoroark_boss': {
          // Night Daze: fast 5-orb dark crimson illusion fan
          for (let k = -2; k <= 2; k++) {
            pushBossOrb(baseAngle + k * 0.2, 232, k % 2 === 0 ? '#E11D48' : '#7C3AED', 8, 2.4);
          }
          break;
        }
        case 'volcarona_boss': {
          // Fiery Dance: rotating 8-way solar flame spiral + 2 aimed incandescent embers
          const spiralOffset = this.ambientTime * 0.9;
          for (let k = 0; k < 8; k++) {
            const a = spiralOffset + (k * Math.PI * 2) / 8;
            pushBossOrb(a, 198, k % 2 === 0 ? '#F97316' : '#FDE047', 9, 2.7);
          }
          pushBossOrb(baseAngle - 0.14, 244, '#EF4444', 9, 2.4);
          pushBossOrb(baseAngle + 0.14, 244, '#EF4444', 9, 2.4);
          break;
        }
        case 'haxorus_boss': {
          // Outrage / Dragon Claw: 3 aimed draconic blades + 6 radial shockwaves
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.16, 255, '#84CC16', 9, 2.4);
          }
          for (let k = 0; k < 6; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 6 + 0.25, 192, '#FACC15', 9, 2.6);
          }
          break;
        }
        case 'cobalion_boss': {
          // Sacred Sword: tight high-velocity 5-blade cobalt steel fan
          for (let k = -2; k <= 2; k++) {
            pushBossOrb(baseAngle + k * 0.14, 262, k === 0 ? '#E2E8F0' : '#38BDF8', 8, 2.4);
          }
          break;
        }
        case 'terrakion_boss': {
          // Stone Edge: heavy 8-way boulder nova
          for (let k = 0; k < 8; k++) {
            const a = baseAngle + (k * Math.PI * 2) / 8;
            pushBossOrb(a, 192, k % 2 === 0 ? '#D97706' : '#A8A29E', 11, 2.8);
          }
          break;
        }
        case 'virizion_boss': {
          // Leaf Blade: agile 7-way emerald crescent spread
          for (let k = -3; k <= 3; k++) {
            pushBossOrb(baseAngle + k * 0.21, 244, k % 2 === 0 ? '#4ADE80' : '#86EFAC', 8, 2.5);
          }
          break;
        }
        case 'reshiram_boss': {
          // Blue Flare: 10-way white-hot azure flame ring (inflicts Burn)
          for (let k = 0; k < 10; k++) {
            const a = baseAngle + (k * Math.PI * 2) / 10;
            pushBossOrb(a, k % 2 === 0 ? 230 : 190, k % 2 === 0 ? '#38BDF8' : '#F8FAFC', 10, 2.8);
          }
          break;
        }
        case 'zekrom_boss': {
          // Bolt Strike: 8-way cobalt lightning ring + 3 super-fast thunder spears
          for (let k = 0; k < 8; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 8, 206, '#3B82F6', 9, 2.6);
          }
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.15, 268, '#93C5FD', 9, 2.3);
          }
          break;
        }
        case 'hydreigon_boss': {
          // Tri-Headed Draco Pulse: 3 distinct 3-orb spreads from each head
          const headOffsets = [-0.58, 0, 0.58];
          for (const offset of headOffsets) {
            for (let k = -1; k <= 1; k++) {
              pushBossOrb(
                baseAngle + offset + k * 0.13,
                226,
                offset === 0 ? '#C084FC' : '#6366F1',
                9,
                2.6
              );
            }
          }
          break;
        }
        case 'kyurem_boss': {
          // Glaciate: 12-way absolute-zero frost ring
          for (let k = 0; k < 12; k++) {
            const a = baseAngle + (k * Math.PI * 2) / 12;
            pushBossOrb(a, k % 2 === 0 ? 214 : 184, k % 2 === 0 ? '#67E8F9' : '#E0F2FE', 9, 2.9);
          }
          break;
        }
        case 'genesect_boss': {
          // Techno Blast: 4-drive elemental radial beams + 3 magenta plasma cores
          const driveColors = ['#F97316', '#FACC15', '#38BDF8', '#60A5FA'];
          for (let k = 0; k < 8; k++) {
            pushBossOrb(
              baseAngle + (k * Math.PI * 2) / 8,
              212,
              driveColors[k % driveColors.length],
              9,
              2.6
            );
          }
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.14, 264, '#C084FC', 8, 2.3);
          }
          break;
        }
        case 'mega_rayquaza_shiny_boss': {
          const pattern = e.attackCycle % 3;
          e.attackCycle++;
          const enraged = e.hp < e.maxHp * 0.5;
          if (pattern === 0) {
            // Dragon Ascent: 12-way gold & emerald cosmic burst + 5 aimed golden draconic bolts
            const ringCount = enraged ? 14 : 12;
            for (let k = 0; k < ringCount; k++) {
              const a = baseAngle + (k * Math.PI * 2) / ringCount;
              pushBossOrb(
                a,
                k % 2 === 0 ? 225 : 185,
                k % 2 === 0 ? '#10B981' : '#FACC15',
                10,
                3.0
              );
            }
            for (let k = -2; k <= 2; k++) {
              pushBossOrb(baseAngle + k * 0.14, enraged ? 285 : 260, '#FEF08A', 9, 2.6);
            }
            this.spawnRing(e.x, e.y, '#10B981', 76);
          } else if (pattern === 1) {
            // Delta Stream: 16-orb counter-rotating emerald & cyan tempest spiral
            const spin = this.ambientTime * 1.15;
            for (let k = 0; k < 8; k++) {
              const a1 = spin + (k * Math.PI * 2) / 8;
              const a2 = -spin + ((k + 0.5) * Math.PI * 2) / 8;
              pushBossOrb(a1, 212, '#34D399', 9, 3.0);
              pushBossOrb(a2, 242, '#67E8F9', 9, 2.8);
            }
            this.spawnRing(e.x, e.y, '#34D399', 92);
          } else {
            // Draco Meteor Supremo: 3 triple-orb focused golden/crimson fans + 8-way shockwave
            const fanOffsets = [-0.46, 0, 0.46];
            for (const off of fanOffsets) {
              for (let k = -1; k <= 1; k++) {
                pushBossOrb(
                  baseAngle + off + k * 0.11,
                  enraged ? 265 : 240,
                  off === 0 ? '#FACC15' : '#FB923C',
                  10,
                  2.8
                );
              }
            }
            for (let k = 0; k < 8; k++) {
              pushBossOrb(baseAngle + (k * Math.PI * 2) / 8 + 0.2, 188, '#10B981', 9, 2.9);
            }
            this.spawnRing(e.x, e.y, '#FACC15', 86);
          }
          break;
        }
        case 'darkrai_boss': {
          // Dark Void: 8-way crimson-violet nightmare ring + 3 aimed shadow spears
          for (let k = 0; k < 8; k++) {
            pushBossOrb(
              baseAngle + (k * Math.PI * 2) / 8,
              218,
              k % 2 === 0 ? '#E11D48' : '#7C3AED',
              9,
              2.6
            );
          }
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.16, 268, '#FB7185', 9, 2.4);
          }
          break;
        }
        case 'dialga_boss': {
          // Roar of Time: 10-way cyan-steel diamond ring + 3 cobalt chrono beams
          for (let k = 0; k < 10; k++) {
            pushBossOrb(
              baseAngle + (k * Math.PI * 2) / 10,
              214,
              k % 2 === 0 ? '#38BDF8' : '#E2E8F0',
              10,
              2.8
            );
          }
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.14, 266, '#60A5FA', 9, 2.5);
          }
          break;
        }
        case 'palkia_boss': {
          // Spacial Rend: 3-fan triple dimensional blades + 8-way violet ring
          for (const off of [-0.42, 0, 0.42]) {
            for (let k = -1; k <= 1; k++) {
              pushBossOrb(baseAngle + off + k * 0.12, 244, '#F472B6', 9, 2.6);
            }
          }
          for (let k = 0; k < 8; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 8 + 0.2, 198, '#C084FC', 9, 2.7);
          }
          break;
        }
        case 'groudon_boss': {
          // Precipice Blades: 10-way magma ring + 3 scorching fireballs (inflicts Burn)
          for (let k = 0; k < 10; k++) {
            pushBossOrb(
              baseAngle + (k * Math.PI * 2) / 10,
              204,
              k % 2 === 0 ? '#EF4444' : '#FACC15',
              11,
              2.8
            );
          }
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.16, 250, '#FB923C', 10, 2.5);
          }
          break;
        }
        case 'kyogre_boss': {
          // Origin Pulse: 12-way sapphire surge ring + 3 sweeping abyssal bolts
          for (let k = 0; k < 12; k++) {
            pushBossOrb(
              baseAngle + (k * Math.PI * 2) / 12,
              k % 2 === 0 ? 226 : 194,
              k % 2 === 0 ? '#0EA5E9' : '#BAE6FD',
              10,
              2.9
            );
          }
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.18, 256, '#38BDF8', 9, 2.5);
          }
          break;
        }
        case 'deoxys_boss': {
          // Psycho Boost: 14-way golden-magenta cosmic burst + 5 aimed psychic spears
          for (let k = 0; k < 14; k++) {
            pushBossOrb(
              baseAngle + (k * Math.PI * 2) / 14,
              k % 2 === 0 ? 242 : 208,
              k % 2 === 0 ? '#FACC15' : '#F472B6',
              10,
              2.9
            );
          }
          for (let k = -2; k <= 2; k++) {
            pushBossOrb(baseAngle + k * 0.13, 278, '#FEF08A', 9, 2.5);
          }
          this.spawnRing(e.x, e.y, '#FACC15', 82);
          break;
        }
        case 'great_tusk_boss':
        case 'iron_thorns_boss':
        case 'regigigas_boss': {
          // Heavy tectonic shockwave ring + 3 aimed boulder projectiles
          for (let k = 0; k < 10; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 10, 206, k % 2 === 0 ? e.archetype.fallbackColor : '#FACC15', 11, 2.8);
          }
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.18, 250, '#FDBA74', 10, 2.5);
          }
          break;
        }
        case 'flutter_mane_boss':
        case 'lunala_boss': {
          // Moongeist & Spectral Shadow ring + 4 aimed phantom bolts
          for (let k = 0; k < 10; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 10, 230, k % 2 === 0 ? '#C084FC' : '#F472B6', 9, 2.7);
          }
          for (let k = -1; k <= 2; k++) {
            pushBossOrb(baseAngle + (k - 0.5) * 0.16, 266, '#E879F9', 9, 2.4);
          }
          break;
        }
        case 'sandy_shocks_boss':
        case 'miraidon_boss': {
          // Electro Drift / Magnetic shock spiral + focused volt spears
          const spin = this.ambientTime * 1.1;
          for (let k = 0; k < 12; k++) {
            pushBossOrb(spin + (k * Math.PI * 2) / 12, 232, k % 2 === 0 ? '#FACC15' : '#818CF8', 9, 2.8);
          }
          for (let k = -2; k <= 2; k++) {
            pushBossOrb(baseAngle + k * 0.14, 276, '#38BDF8', 9, 2.5);
          }
          break;
        }
        case 'roaring_moon_boss':
        case 'koraidon_boss': {
          // Crimson Collision / Scarlet Wing 3-fan assault + draconic ring
          for (const off of [-0.4, 0, 0.4]) {
            for (let k = -1; k <= 1; k++) {
              pushBossOrb(baseAngle + off + k * 0.12, 256, off === 0 ? '#EF4444' : '#FACC15', 10, 2.6);
            }
          }
          for (let k = 0; k < 8; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 8 + 0.2, 208, '#F43F5E', 10, 2.7);
          }
          break;
        }
        case 'walking_wake_boss':
        case 'iron_bundle_boss': {
          // Hydro Steam & Freeze-Dry sweeping spread
          for (let k = -4; k <= 4; k++) {
            pushBossOrb(baseAngle + k * 0.18, 242, k % 2 === 0 ? '#38BDF8' : '#BAE6FD', 9, 2.7);
          }
          for (let k = 0; k < 8; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 8, 205, '#0EA5E9', 9, 2.8);
          }
          break;
        }
        case 'iron_hands_boss':
        case 'zamazenta_boss': {
          // Iron Fist / Behemoth Bash shockwave
          for (let k = 0; k < 10; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 10, 218, k % 2 === 0 ? '#F59E0B' : '#EF4444', 10, 2.7);
          }
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.14, 260, '#FACC15', 10, 2.4);
          }
          break;
        }
        case 'iron_moth_boss':
        case 'heatran_boss': {
          // Fiery Dance / Magma Storm fiery spiral (inflicts Burn)
          const spin = this.ambientTime * 0.95;
          for (let k = 0; k < 10; k++) {
            pushBossOrb(spin + (k * Math.PI * 2) / 10, 218, k % 2 === 0 ? '#FB923C' : '#EF4444', 10, 2.8);
          }
          for (let k = -1; k <= 1; k++) {
            pushBossOrb(baseAngle + k * 0.15, 258, '#FACC15', 9, 2.5);
          }
          break;
        }
        case 'iron_valiant_boss':
        case 'iron_leaves_boss':
        case 'zacian_boss': {
          // Psyblade / Behemoth Blade high-speed crescent barrage
          for (let k = -3; k <= 3; k++) {
            pushBossOrb(baseAngle + k * 0.16, 268, k % 2 === 0 ? e.archetype.fallbackColor : '#E2E8F0', 9, 2.5);
          }
          for (let k = 0; k < 8; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 8, 214, '#38BDF8', 9, 2.7);
          }
          break;
        }
        case 'latias_boss':
        case 'latios_boss':
        case 'xerneas_boss':
        case 'yveltal_boss':
        case 'zygarde_boss':
        case 'solgaleo_boss':
        case 'necrozma_boss':
        case 'terapagos_boss':
        case 'nihilego_boss':
        case 'xurkitree_boss':
        case 'celesteela_boss':
        case 'naganadel_boss':
        case 'regieleki_boss':
        case 'regidrago_boss':
        case 'chi_yu_boss':
        case 'pecharunt_boss':
        case 'raging_bolt_boss':
        case 'iron_crown_boss': {
          // Signature Legendary / Ultra Astral Ring + 5 aimed beams
          for (let k = 0; k < 12; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 12, 224, k % 2 === 0 ? e.archetype.fallbackColor : '#FDE047', 10, 2.8);
          }
          for (let k = -2; k <= 2; k++) {
            pushBossOrb(baseAngle + k * 0.14, 268, '#F8FAFC', 9, 2.5);
          }
          break;
        }
        case 'buzzwole_boss':
        case 'pheromosa_boss':
        case 'kartana_boss':
        case 'guzzlord_boss':
        case 'marshadow_boss':
        case 'zeraora_boss':
        case 'glastrier_boss':
        case 'spectrier_boss':
        case 'urshifu_boss':
        case 'wo_chien_boss':
        case 'chien_pao_boss':
        case 'ting_lu_boss':
        case 'ogerpon_boss':
        case 'gouging_fire_boss':
        case 'iron_boulder_boss': {
          // Ruin / Mythical Crescent Volley + Radial Shockwave
          for (let k = -3; k <= 3; k++) {
            pushBossOrb(
              baseAngle + k * 0.15,
              258 - Math.abs(k) * 12,
              Math.abs(k) <= 1 ? '#F8FAFC' : e.archetype.fallbackColor,
              10,
              2.6
            );
          }
          for (let k = 0; k < 8; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / 8 + 0.2, 204, e.archetype.fallbackColor, 9, 2.7);
          }
          break;
        }
        case 'eternatus_boss':
        case 'calyrex_boss':
        case 'hoopa_boss':
        case 'zygarde_omega_boss':
        case 'arceus_omega_boss': {
          // Endgame Mega Boss multi-phase barrage (Waves 150, 180, 210, 240, 250)
          const pattern = e.attackCycle % 3;
          e.attackCycle++;
          const enraged = e.hp < e.maxHp * 0.5;
          const isFinalArceus = e.archetype.id === 'arceus_omega_boss';
          const primaryCol = e.archetype.fallbackColor || '#C084FC';
          const accentCol =
            e.archetype.id === 'calyrex_boss'
              ? '#7DD3FC'
              : e.archetype.id === 'hoopa_boss'
                ? '#FDE047'
                : e.archetype.id === 'zygarde_omega_boss'
                  ? '#4ADE80'
                  : isFinalArceus
                    ? '#38BDF8'
                    : '#E11D48';

          if (pattern === 0) {
            const count = isFinalArceus ? (enraged ? 22 : 18) : enraged ? 18 : 14;
            for (let k = 0; k < count; k++) {
              pushBossOrb(
                baseAngle + (k * Math.PI * 2) / count,
                k % 2 === 0 ? 256 : 210,
                k % 2 === 0 ? primaryCol : accentCol,
                11,
                3.0
              );
            }
            const spread = isFinalArceus ? 3 : 2;
            for (let k = -spread; k <= spread; k++) {
              pushBossOrb(baseAngle + k * 0.11, 296, '#FDE047', 10, 2.6);
            }
          } else if (pattern === 1) {
            const spin = this.ambientTime * 1.25;
            const arms = isFinalArceus ? 12 : 10;
            for (let k = 0; k < arms; k++) {
              pushBossOrb(spin + (k * Math.PI * 2) / arms, 232, primaryCol, 10, 3.0);
              pushBossOrb(-spin + ((k + 0.5) * Math.PI * 2) / arms, 264, accentCol, 9, 2.8);
            }
          } else {
            const fans = isFinalArceus ? [-0.62, -0.31, 0, 0.31, 0.62] : [-0.48, 0, 0.48];
            for (const off of fans) {
              for (let k = -1; k <= 1; k++) {
                pushBossOrb(
                  baseAngle + off + k * 0.11,
                  278,
                  off === 0 ? '#FDE047' : primaryCol,
                  10,
                  2.8
                );
              }
            }
          }
          this.spawnRing(e.x, e.y, primaryCol, isFinalArceus ? 116 : 96);
          break;
        }
        default: {
          const bolts = e.archetype.id === 'mewtwo_boss' ? 8 : 6;
          const orbColor = e.archetype.fallbackColor || '#F43F5E';
          for (let k = 0; k < bolts; k++) {
            pushBossOrb(baseAngle + (k * Math.PI * 2) / bolts, 198, orbColor, 9, 2.6);
          }
          break;
        }
      }
    } else {
      const isFireEnemy = Boolean(e.archetype.inflictsBurn);
      const isElectricEnemy =
        e.archetype.id === 'magnemite' || e.archetype.pokemonType === 'electric';
      this.enemyProjectiles.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(baseAngle) * (isElectricEnemy ? 235 : isFireEnemy ? 225 : 210),
        vy: Math.sin(baseAngle) * (isElectricEnemy ? 235 : isFireEnemy ? 225 : 210),
        radius: isElectricEnemy ? 8 : isFireEnemy ? 8 : 7,
        damage: this.computeEnemyDamage(e, 1),
        color: isElectricEnemy ? '#FACC15' : isFireEnemy ? '#FB923C' : '#FB7185',
        life: 2.3,
        inflictsBurn: isFireEnemy,
        kind: isElectricEnemy ? 'electric' : 'orb',
        attackType: e.archetype.pokemonType,
      });
      if (isElectricEnemy) {
        this.spawnBurst(e.x, e.y, '#FACC15', 4);
      }
    }

    for (let k = prevHazardCount; k < this.arenaHazards.length; k++) {
      if (!this.arenaHazards[k].attackType) {
        this.arenaHazards[k].attackType = e.archetype.pokemonType;
      }
    }
  }

  private fireBossPlayableBasicAttack(
    e: EnemyEntity,
    starterId: StarterId,
    baseAngle: number,
    aimTarget: { x: number; y: number }
  ): void {
    const baseDmg = this.computeEnemyDamage(e, 0.85);
    const isEnraged = e.hp < e.maxHp * 0.5;
    const isShadowDiving =
      this.isPlayerShadowDiving() ||
      this.isPlayerSwooping() ||
      this.isPlayerZoruaDashing() ||
      this.isPlayerGacha2Invulnerable() ||
      this.weavileStealthTimer > 0;

    const pushBossPlayableVolley = (
      count: number,
      spread: number,
      speed: number,
      opts: {
        visualKind: ProjectileVisualKind;
        radius: number;
        damage: number;
        color: string;
        life: number;
        splashRadius?: number;
        inflictsBurn?: boolean;
        passesObstacles?: boolean;
        volcaronaOwnerId?: number;
        attackType: CombatTypeId;
      }
    ) => {
      for (let k = 0; k < count; k++) {
        const offset = count === 1 ? 0 : (k - (count - 1) * 0.5) * spread;
        const a = baseAngle + offset;
        this.enemyProjectiles.push({
          x: e.x + Math.cos(a) * (e.archetype.radius * 0.6),
          y: e.y + Math.sin(a) * (e.archetype.radius * 0.6),
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          radius: opts.radius,
          damage: opts.damage,
          color: opts.color,
          life: opts.life,
          inflictsBurn: opts.inflictsBurn,
          visualKind: opts.visualKind,
          spinAngle: a,
          splashRadius: opts.splashRadius,
          passesObstacles: opts.passesObstacles,
          volcaronaOwnerId: opts.volcaronaOwnerId,
          attackType: opts.attackType,
        });
      }
    };

    switch (starterId) {
      case 'gengar': {
        // Bola Sombria: same ghost projectile & shadow splash as playable Gengar
        pushBossPlayableVolley(isEnraged ? 2 : 1, 0.26, 325, {
          visualKind: 'ghost',
          radius: 13,
          damage: baseDmg,
          color: '#A855F7',
          life: 2.1,
          splashRadius: 44,
          passesObstacles: true,
          attackType: 'ghost',
        });
        soundEngine.playAttack('aura');
        break;
      }

      case 'dratini': {
        // Dragonite Guardião uses Dratini's signature Sopro do Dragão!
        pushBossPlayableVolley(isEnraged ? 2 : 1, 0.22, 355, {
          visualKind: 'dragon',
          radius: 13,
          damage: baseDmg,
          color: '#818CF8',
          life: 2.0,
          splashRadius: 52,
          attackType: 'dragon',
        });
        soundEngine.playAttack('fire');
        break;
      }

      case 'tyranitar': {
        // Esmagar Rocha: ferocious rock cleave + 3 rock shards in cone
        const slashRange = 112;
        this.meleeSlashes.push({
          x: e.x,
          y: e.y,
          angle: baseAngle,
          range: slashRange,
          halfArc: 1.35,
          sweepDir: (e.attackCycle++ & 1) === 0 ? 1 : -1,
          isCross: false,
          life: 0.24,
          maxLife: 0.24,
          style: 'rock_crush',
          isRemote: true,
        });
        const dx = this.px - e.x;
        const dy = this.py - e.y;
        const dist = Math.hypot(dx, dy);
        if (!isShadowDiving && dist <= slashRange + 16) {
          const angDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - baseAngle), Math.cos(Math.atan2(dy, dx) - baseAngle)));
          if (angDiff <= 1.35) {
            this.hurtPlayer(Math.round(baseDmg * 1.1), 'ground');
          }
        }
        pushBossPlayableVolley(3, 0.28, 345, {
          visualKind: 'mud_splat',
          radius: 8,
          damage: Math.max(5, Math.round(baseDmg * 0.65)),
          color: '#A8A29E',
          life: 1.15,
          splashRadius: 20,
          attackType: 'ground',
        });
        soundEngine.playAttack('ground');
        break;
      }

      case 'mewtwo': {
        // Golpe Psíquico: fast psychic spheres exploding in AoE
        pushBossPlayableVolley(isEnraged ? 2 : 1, 0.16, 420, {
          visualKind: 'psychic',
          radius: 12,
          damage: Math.round(baseDmg * 1.1),
          color: '#D8B4FE',
          life: 1.85,
          splashRadius: 54,
          attackType: 'psychic',
        });
        soundEngine.playAttack('psychic');
        break;
      }

      case 'zorua': {
        // Zoroark Alfa uses Zorua's agile twin Bolas das Sombras!
        pushBossPlayableVolley(2, 0.16, 395, {
          visualKind: 'ghost',
          radius: 11,
          damage: Math.round(baseDmg * 0.85),
          color: '#E11D48',
          life: 1.75,
          passesObstacles: true,
          attackType: 'dark',
        });
        soundEngine.playAttack('aura');
        break;
      }

      case 'volcarona': {
        // Dança das Chamas: fire rings boosting Volcarona's own attack up to 3x on hit
        const stackMult = 1 + (e.bossVolcaronaStacks ?? 0) * 0.14;
        pushBossPlayableVolley(isEnraged ? 2 : 1, 0.22, 365, {
          visualKind: 'fire',
          radius: 11,
          damage: Math.round(baseDmg * stackMult),
          color: '#FB923C',
          life: 1.85,
          splashRadius: 28,
          inflictsBurn: true,
          volcaronaOwnerId: e.id,
          attackType: 'fire',
        });
        soundEngine.playAttack('fire');
        break;
      }

      case 'hydreigon': {
        // Pulso Sombrio Triplo: 3 simultaneous fan projectiles (one per head)
        pushBossPlayableVolley(3, 0.26, 385, {
          visualKind: 'dark',
          radius: 9,
          damage: Math.round(baseDmg * 0.78),
          color: '#9333EA',
          life: 1.85,
          attackType: 'dark',
        });
        soundEngine.playAttack('dark');
        break;
      }

      case 'giratina': {
        // Garra Dimensional: wide dark slash; every 3rd hit opens a rift and teleports near/behind target!
        e.bossGiratinaHitCounter = ((e.bossGiratinaHitCounter ?? 0) + 1) % 3;
        if (e.bossGiratinaHitCounter === 0) {
          const behindAngle = Math.atan2(aimTarget.y - e.y, aimTarget.x - e.x);
          const rawTx = aimTarget.x + Math.cos(behindAngle) * (e.archetype.radius + 54);
          const rawTy = aimTarget.y + Math.sin(behindAngle) * (e.archetype.radius + 54);
          const clamped = this.clampToPlayableBounds(rawTx, rawTy, e.archetype.radius + 14);
          const resolved = resolveCircleAgainstObstacles(clamped.x, clamped.y, e.archetype.radius, this.obstacles);
          this.spawnRing(e.x, e.y, '#DC2626', 44);
          e.x = resolved.x;
          e.y = resolved.y;
          this.spawnRing(e.x, e.y, '#FACC15', 52);
          baseAngle = Math.atan2(aimTarget.y - e.y, aimTarget.x - e.x);
        }
        const slashRange = 122;
        this.meleeSlashes.push({
          x: e.x,
          y: e.y,
          angle: baseAngle,
          range: slashRange,
          halfArc: 1.56,
          sweepDir: (e.attackCycle++ & 1) === 0 ? 1 : -1,
          isCross: false,
          life: 0.24,
          maxLife: 0.24,
          style: 'dimensional_rift',
          isShiny: false,
          isRemote: true,
        });
        const dx = this.px - e.x;
        const dy = this.py - e.y;
        const dist = Math.hypot(dx, dy);
        if (!isShadowDiving && dist <= slashRange + 16) {
          const angDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - baseAngle), Math.cos(Math.atan2(dy, dx) - baseAngle)));
          if (angDiff <= 1.56) {
            this.hurtPlayer(Math.round(baseDmg * 1.15), 'ghost');
          }
        }
        // Accompanied by a dimensional claw wave so Giratina pressures mid-range too
        pushBossPlayableVolley(1, 0, 390, {
          visualKind: 'dark',
          radius: 11,
          damage: Math.round(baseDmg * 0.85),
          color: '#DC2626',
          life: 1.25,
          attackType: 'ghost',
        });
        soundEngine.playAttack('ghost');
        break;
      }

      case 'arceus': {
        // Esfera de Luz: pure single radiant light orb with golden splash
        pushBossPlayableVolley(1, 0, 425, {
          visualKind: 'light_orb',
          radius: 12,
          damage: Math.round(baseDmg * 1.1),
          color: '#FEF9C3',
          life: 2.15,
          splashRadius: 38,
          attackType: 'normal',
        });
        soundEngine.playAttack('light');
        break;
      }

      default:
        break;
    }
  }

  private triggerBossPlayableSuper(
    e: EnemyEntity,
    starterId: StarterId,
    baseAngle: number,
    aimTarget: { x: number; y: number }
  ): void {
    const superDmg = this.computeEnemyDamage(e, 1.15);
    const lim = this.worldHalf - 85;
    const clampPt = (x: number, y: number) => this.clampToPlayableBounds(x, y, 72);

    switch (starterId) {
      case 'gengar': {
        // Mergulho Sombrio (Shadow Dive)
        const diveDur = 2.4;
        e.bossInvulnTimer = diveDur;
        e.bossHidden = true;
        this.bossSupers.push({
          ownerId: e.id,
          starterId,
          attackType: 'ghost',
          fallbackX: e.x,
          fallbackY: e.y,
          effect: {
            kind: 'shadow_dive',
            timer: diveDur,
            maxTimer: diveDur,
            auraRadius: 118,
            tickAccum: 0,
            damagePerTick: Math.max(5, Math.round(superDmg * 0.42)),
            resurfaceDamage: Math.round(superDmg * 1.15),
          },
        });
        this.spawnBurst(e.x, e.y, '#A855F7', 14);
        this.addDamageNumber(e.x, e.y - e.archetype.radius - 16, 'MERGULHO SOMBRIO!', '#C084FC', 1.18);
        soundEngine.playAttack('aura');
        break;
      }

      case 'dratini': {
        // Mega Meteoro do Dragão (Dragonite Boss using Dratini's Super!)
        const mainPos = clampPt(aimTarget.x, aimTarget.y);
        const mainDelay = 0.85;
        const meteors: Array<{
          x: number;
          y: number;
          radius: number;
          delay: number;
          maxDelay: number;
          damage: number;
          isMain: boolean;
          impacted: boolean;
          craterLife: number;
          craterMaxLife: number;
        }> = [
          {
            x: mainPos.x,
            y: mainPos.y,
            radius: 145,
            delay: mainDelay,
            maxDelay: mainDelay,
            damage: Math.round(superDmg * 1.2),
            isMain: true,
            impacted: false,
            craterLife: 0,
            craterMaxLife: 1.2,
          },
        ];
        for (let i = 0; i < 4; i++) {
          const a = baseAngle + i * (Math.PI * 0.5) + 0.35;
          const dist = 108 + (i % 2) * 32;
          const fp = clampPt(mainPos.x + Math.cos(a) * dist, mainPos.y + Math.sin(a) * dist);
          const dly = 1.05 + i * 0.13;
          meteors.push({
            x: fp.x,
            y: fp.y,
            radius: 78,
            delay: dly,
            maxDelay: dly,
            damage: Math.round(superDmg * 0.82),
            isMain: false,
            impacted: false,
            craterLife: 0,
            craterMaxLife: 0.9,
          });
        }
        this.bossSupers.push({
          ownerId: e.id,
          starterId,
          attackType: 'dragon',
          fallbackX: e.x,
          fallbackY: e.y,
          effect: {
            kind: 'mega_dragon_meteor',
            meteors,
          },
        });
        this.addDamageNumber(e.x, e.y - e.archetype.radius - 16, 'MEGA METEORO DO DRAGÃO!', '#818CF8', 1.2);
        soundEngine.playAttack('fire');
        this.triggerShake(4.8, 0.2);
        break;
      }

      case 'tyranitar': {
        // Colapso Montanhoso: 8 giant boulders converge inward around the player
        const center = clampPt(aimTarget.x, aimTarget.y);
        const boulders = [];
        const ringR = 230;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const sx = Math.max(-lim, Math.min(lim, center.x + Math.cos(a) * ringR));
          const sy = Math.max(-lim, Math.min(lim, center.y + Math.sin(a) * ringR));
          boulders.push({ startX: sx, startY: sy, x: sx, y: sy, radius: 24, hitIds: new Set<number>() });
        }
        this.bossSupers.push({
          ownerId: e.id,
          starterId,
          attackType: 'ground',
          fallbackX: e.x,
          fallbackY: e.y,
          effect: {
            kind: 'mountain_collapse',
            centerX: center.x,
            centerY: center.y,
            timer: 1.45,
            maxTimer: 1.45,
            damage: Math.round(superDmg * 1.15),
            boulders,
            crushed: false,
          },
        });
        this.addDamageNumber(e.x, e.y - e.archetype.radius - 16, 'COLAPSO MONTANHOSO!', '#84CC16', 1.2);
        soundEngine.playAttack('ground');
        this.triggerShake(6.5, 0.24);
        break;
      }

      case 'mewtwo': {
        // Colapso Telecinético: psychic dome pulling player slightly, then slamming down
        const center = clampPt(aimTarget.x, aimTarget.y);
        const domeDur = 1.75;
        this.bossSupers.push({
          ownerId: e.id,
          starterId,
          attackType: 'psychic',
          fallbackX: e.x,
          fallbackY: e.y,
          effect: {
            kind: 'telekinetic_collapse',
            x: center.x,
            y: center.y,
            radius: 205,
            timer: domeDur,
            maxTimer: domeDur,
            damage: Math.round(superDmg * 1.28),
            slammed: false,
            slamLife: 0.55,
            slamMaxLife: 0.55,
            caughtEnemyIds: new Set<number>(),
          },
        });
        this.addDamageNumber(center.x, center.y - 34, 'COLAPSO TELECINÉTICO!', '#E879F9', 1.24);
        soundEngine.playAttack('psychic');
        this.triggerShake(5.5, 0.22);
        break;
      }

      case 'zorua': {
        // Zoroark Alfa uses Zorua's Mega Investida Sombria!
        const dashDur = 0.46;
        const dashSpeed = 820;
        e.bossInvulnTimer = dashDur + 0.1;
        this.bossSupers.push({
          ownerId: e.id,
          starterId,
          attackType: 'dark',
          fallbackX: e.x,
          fallbackY: e.y,
          effect: {
            kind: 'zorua_mega_dash',
            timer: dashDur,
            maxTimer: dashDur,
            vx: Math.cos(baseAngle) * dashSpeed,
            vy: Math.sin(baseAngle) * dashSpeed,
            angle: baseAngle,
            hitRadius: 42,
            damage: Math.round(superDmg * 1.15),
            hitIds: new Set<number>(),
            trail: [{ x: e.x, y: e.y }],
            isShiny: Boolean(e.archetype.isShiny),
          },
        });
        this.spawnRing(e.x, e.y, '#E11D48', 54);
        this.spawnBurst(e.x, e.y, '#FB7185', 14);
        this.addDamageNumber(e.x, e.y - e.archetype.radius - 16, 'MEGA INVESTIDA SOMBRIA!', '#FB7185', 1.18);
        soundEngine.playDash();
        this.triggerShake(5.5, 0.2);
        break;
      }

      case 'volcarona': {
        // Sol Escaldante: transforms into a miniature sun burning nearby & melting player projectiles!
        const dur = 3.6;
        this.bossSupers.push({
          ownerId: e.id,
          starterId,
          attackType: 'fire',
          fallbackX: e.x,
          fallbackY: e.y,
          effect: {
            kind: 'scorching_sun',
            radius: 158,
            timer: dur,
            maxTimer: dur,
            tickAccum: 0,
            damagePerTick: Math.max(5, Math.round(superDmg * 0.38)),
            meltFlash: 0,
          },
        });
        this.addDamageNumber(e.x, e.y - e.archetype.radius - 16, 'SOL ESCALDANTE!', '#FACC15', 1.2);
        soundEngine.playAttack('fire');
        this.triggerShake(5.2, 0.22);
        break;
      }

      case 'hydreigon': {
        // Caos Destrutivo 360°: 3 giant rotating beams sweeping the arena
        const dur = 3.0;
        this.bossSupers.push({
          ownerId: e.id,
          starterId,
          attackType: 'dark',
          fallbackX: e.x,
          fallbackY: e.y,
          effect: {
            kind: 'chaos_beams',
            angle: baseAngle + 0.45,
            spinSpeed: 1.55,
            length: 390,
            halfWidth: 18,
            timer: dur,
            maxTimer: dur,
            tickAccum: 0,
            damagePerTick: Math.max(6, Math.round(superDmg * 0.55)),
          },
        });
        this.addDamageNumber(e.x, e.y - e.archetype.radius - 16, 'CAOS DESTRUTIVO 360°!', '#C084FC', 1.22);
        soundEngine.playAttack('dark');
        this.triggerShake(6.2, 0.26);
        break;
      }

      case 'giratina': {
        // Mundo Distorcido: vanishes invulnerably, emerges with life-draining blast!
        const vanishDur = 1.9;
        const dest = clampPt(aimTarget.x, aimTarget.y);
        e.bossInvulnTimer = vanishDur;
        e.bossHidden = true;
        this.bossSupers.push({
          ownerId: e.id,
          starterId,
          attackType: 'ghost',
          fallbackX: dest.x,
          fallbackY: dest.y,
          effect: {
            kind: 'distortion_world',
            x: dest.x,
            y: dest.y,
            radius: 210,
            timer: vanishDur,
            maxTimer: vanishDur,
            damage: Math.round(superDmg * 1.3),
            emerged: false,
            blastLife: 0.58,
            blastMaxLife: 0.58,
          },
        });
        this.addDamageNumber(e.x, e.y - e.archetype.radius - 16, 'MUNDO DISTORCIDO!', '#FACC15', 1.25);
        soundEngine.playAttack('ghost');
        this.triggerShake(6.4, 0.26);
        break;
      }

      case 'arceus': {
        // Julgamento Elemental: one of 8 random elemental beams with brief fair aim telegraph!
        const allElements: ArceusBeamElement[] = [
          'grass',
          'fire',
          'ice',
          'electric',
          'fairy',
          'normal',
          'poison',
          'dragon',
        ];
        const pool = e.bossLastArceusElement
          ? allElements.filter((el) => el !== e.bossLastArceusElement)
          : allElements;
        const element = pool[Math.floor(Math.random() * pool.length)] ?? 'grass';
        e.bossLastArceusElement = element;

        const elemMeta: Record<
          ArceusBeamElement,
          { label: string; color: string; dmgMult: number; combatType: CombatTypeId }
        > = {
          grass: { label: 'RAIO DE PLANTA! +CURA', color: '#4ADE80', dmgMult: 1.0, combatType: 'grass' },
          fire: { label: 'RAIO DE FOGO! QUEIMA', color: '#FB923C', dmgMult: 1.12, combatType: 'fire' },
          ice: { label: 'RAIO DE GELO! CONGELA', color: '#7DD3FC', dmgMult: 1.08, combatType: 'ice' },
          electric: { label: 'RAIO ELÉTRICO! PARALISA', color: '#FACC15', dmgMult: 1.12, combatType: 'electric' },
          fairy: { label: 'RAIO DE FADA!', color: '#F472B6', dmgMult: 1.05, combatType: 'psychic' },
          normal: { label: 'RAIO SONOLENTO!', color: '#E0E7FF', dmgMult: 1.0, combatType: 'normal' },
          poison: { label: 'RAIO VENENOSO!', color: '#C084FC', dmgMult: 1.1, combatType: 'poison' },
          dragon: { label: 'RAIO DRAGÃO! CRÍTICO!', color: '#818CF8', dmgMult: 1.35, combatType: 'dragon' },
        };
        const meta = elemMeta[element];

        if (element === 'grass') {
          const healAmt = Math.max(25, Math.round(e.maxHp * 0.06));
          const prevHp = e.hp;
          e.hp = Math.min(e.maxHp, e.hp + healAmt);
          if (e.hp > prevHp) {
            this.addDamageNumber(e.x, e.y - e.archetype.radius - 4, `+${e.hp - prevHp} HP`, '#86EFAC', 1.12);
          }
          this.spawnBurst(e.x, e.y, '#86EFAC', 10);
        }

        const beamLen = 640;
        const originX = e.x + Math.cos(baseAngle) * 18;
        const originY = e.y + Math.sin(baseAngle) * 18;
        const endX = originX + Math.cos(baseAngle) * beamLen;
        const endY = originY + Math.sin(baseAngle) * beamLen;

        this.bossSupers.push({
          ownerId: e.id,
          starterId,
          attackType: meta.combatType,
          fallbackX: e.x,
          fallbackY: e.y,
          telegraphDelay: 0.52,
          telegraphMaxDelay: 0.52,
          telegraphAngle: baseAngle,
          telegraphColor: meta.color,
          effect: {
            kind: 'arceus_elemental_beam',
            element,
            originX,
            originY,
            endX,
            endY,
            angle: baseAngle,
            length: beamLen,
            halfWidth: 38,
            life: 0.92,
            maxLife: 0.92,
            damage: Math.round(superDmg * meta.dmgMult),
            hitIds: new Set<number>(),
            isShiny: Boolean(e.archetype.isShiny),
          },
        });
        this.spawnRing(e.x, e.y, meta.color, 58);
        this.addDamageNumber(e.x, e.y - e.archetype.radius - 18, meta.label, meta.color, 1.22);
        break;
      }

      default:
        break;
    }
  }

  private updateBossSupers(dt: number): void {
    const isPlayerInvuln =
      this.isPlayerShadowDiving() ||
      this.isPlayerSwooping() ||
      this.isPlayerZoruaDashing() ||
      this.isPlayerGacha2Invulnerable() ||
      this.weavileStealthTimer > 0;

    for (let i = this.bossSupers.length - 1; i >= 0; i--) {
      const bs = this.bossSupers[i];
      const owner = this.enemies.find((en) => en.id === bs.ownerId);
      if (owner) {
        bs.fallbackX = owner.x;
        bs.fallbackY = owner.y;
      }
      if (bs.playerHitCooldown && bs.playerHitCooldown > 0) {
        bs.playerHitCooldown = Math.max(0, bs.playerHitCooldown - dt);
      }

      const eff = bs.effect;

      if (eff.kind === 'shadow_dive') {
        if (!owner || owner.hp <= 0) {
          this.bossSupers.splice(i, 1);
          continue;
        }
        eff.timer -= dt;
        eff.tickAccum += dt;
        // Glide slightly faster toward player while submerged
        const dx = this.px - owner.x;
        const dy = this.py - owner.y;
        const d = Math.hypot(dx, dy) || 1;
        const extraStep = owner.archetype.speed * 0.25 * dt;
        const nextPos = this.clampToPlayableBounds(
          owner.x + (dx / d) * extraStep,
          owner.y + (dy / d) * extraStep,
          owner.archetype.radius + 10
        );
        owner.x = nextPos.x;
        owner.y = nextPos.y;
        bs.fallbackX = owner.x;
        bs.fallbackY = owner.y;

        if (eff.tickAccum >= 0.45) {
          eff.tickAccum -= 0.45;
          if (!isPlayerInvuln && Math.hypot(this.px - owner.x, this.py - owner.y) <= eff.auraRadius) {
            this.hurtPlayer(eff.damagePerTick, 'ghost');
          }
        }
        if (eff.timer <= 0) {
          owner.bossInvulnTimer = 0;
          owner.bossHidden = false;
          this.spawnRing(owner.x, owner.y, '#A855F7', 142);
          this.spawnBurst(owner.x, owner.y, '#C084FC', 16);
          soundEngine.playAttack('aura');
          if (!isPlayerInvuln && Math.hypot(this.px - owner.x, this.py - owner.y) <= 138) {
            this.hurtPlayer(eff.resurfaceDamage, 'ghost');
          }
          this.bossSupers.splice(i, 1);
        }
      } else if (eff.kind === 'mega_dragon_meteor') {
        let anyAlive = false;
        for (const m of eff.meteors) {
          if (!m.impacted) {
            m.delay -= dt;
            if (m.delay <= 0) {
              m.impacted = true;
              m.craterLife = m.craterMaxLife;
              this.spawnRing(m.x, m.y, m.isMain ? '#F97316' : '#A855F7', m.radius);
              this.spawnBurst(m.x, m.y, m.isMain ? '#FDE047' : '#FB923C', m.isMain ? 16 : 9);
              soundEngine.playAttack('fire');
              this.triggerShake(m.isMain ? 7.5 : 3.5, m.isMain ? 0.25 : 0.14);
              if (!isPlayerInvuln && Math.hypot(this.px - m.x, this.py - m.y) <= m.radius) {
                this.hurtPlayer(m.damage, 'dragon');
              }
            }
            anyAlive = true;
          } else if (m.craterLife > 0) {
            m.craterLife -= dt;
            if (m.craterLife > 0) anyAlive = true;
          }
        }
        if (!anyAlive) {
          this.bossSupers.splice(i, 1);
        }
      } else if (eff.kind === 'mountain_collapse') {
        eff.timer -= dt;
        const progress = Math.min(1, 1 - eff.timer / Math.max(0.01, eff.maxTimer));
        const ease = progress * progress;
        for (const b of eff.boulders) {
          b.x = b.startX + (eff.centerX - b.startX) * ease;
          b.y = b.startY + (eff.centerY - b.startY) * ease;
          if (
            !isPlayerInvuln &&
            (!bs.playerHitCooldown || bs.playerHitCooldown <= 0) &&
            Math.hypot(this.px - b.x, this.py - b.y) <= b.radius + 14
          ) {
            this.hurtPlayer(Math.max(5, Math.round(eff.damage * 0.65)), 'ground');
            bs.playerHitCooldown = 0.45;
          }
        }
        if (eff.timer <= 0 && !eff.crushed) {
          eff.crushed = true;
          this.spawnRing(eff.centerX, eff.centerY, '#84CC16', 120);
          this.spawnBurst(eff.centerX, eff.centerY, '#A8A29E', 16);
          soundEngine.playAttack('ground');
          this.triggerShake(7.5, 0.26);
          if (!isPlayerInvuln && Math.hypot(this.px - eff.centerX, this.py - eff.centerY) <= 115) {
            this.hurtPlayer(eff.damage, 'ground');
          }
          this.bossSupers.splice(i, 1);
        }
      } else if (eff.kind === 'telekinetic_collapse') {
        if (!eff.slammed) {
          eff.timer -= dt;
          // Gentle telekinetic inward pull when inside the dome (player can still escape or dash out!)
          const dx = eff.x - this.px;
          const dy = eff.y - this.py;
          const d = Math.hypot(dx, dy);
          if (!isPlayerInvuln && d < eff.radius && d > 12) {
            const pull = 48 * dt;
            const pulled = this.clampToPlayableBounds(
              this.px + (dx / d) * pull,
              this.py + (dy / d) * pull,
              18
            );
            const resolved = resolveCircleAgainstObstacles(pulled.x, pulled.y, 14, this.obstacles);
            this.px = resolved.x;
            this.py = resolved.y;
          }
          if (eff.timer <= 0) {
            eff.slammed = true;
            this.spawnRing(eff.x, eff.y, '#E879F9', eff.radius);
            this.spawnBurst(eff.x, eff.y, '#D8B4FE', 18);
            soundEngine.playAttack('psychic');
            this.triggerShake(8.0, 0.28);
            if (!isPlayerInvuln && Math.hypot(this.px - eff.x, this.py - eff.y) <= eff.radius) {
              this.hurtPlayer(eff.damage, 'psychic');
            }
          }
        } else {
          eff.slamLife -= dt;
          if (eff.slamLife <= 0) {
            this.bossSupers.splice(i, 1);
          }
        }
      } else if (eff.kind === 'zorua_mega_dash') {
        if (!owner || owner.hp <= 0) {
          this.bossSupers.splice(i, 1);
          continue;
        }
        eff.timer -= dt;
        const nextPos = this.clampToPlayableBounds(
          owner.x + eff.vx * dt,
          owner.y + eff.vy * dt,
          owner.archetype.radius + 10
        );
        owner.x = nextPos.x;
        owner.y = nextPos.y;
        owner.dirRow = spriteCollab.directionFromVector(eff.vx, eff.vy);
        bs.fallbackX = owner.x;
        bs.fallbackY = owner.y;
        eff.trail.push({ x: owner.x, y: owner.y });
        if (eff.trail.length > 14) eff.trail.shift();

        if (
          !isPlayerInvuln &&
          !bs.hitPlayerOnce &&
          Math.hypot(this.px - owner.x, this.py - owner.y) <= eff.hitRadius + 14
        ) {
          bs.hitPlayerOnce = true;
          this.hurtPlayer(eff.damage, 'dark');
          this.spawnBurst(this.px, this.py, '#E11D48', 10);
        }
        if (eff.timer <= 0) {
          owner.bossInvulnTimer = 0;
          this.spawnRing(owner.x, owner.y, '#E11D48', 46);
          this.bossSupers.splice(i, 1);
        }
      } else if (eff.kind === 'scorching_sun') {
        if (!owner || owner.hp <= 0) {
          this.bossSupers.splice(i, 1);
          continue;
        }
        eff.timer -= dt;
        eff.tickAccum += dt;
        if (eff.meltFlash > 0) eff.meltFlash = Math.max(0, eff.meltFlash - dt * 3.5);
        if (eff.tickAccum >= 0.45) {
          eff.tickAccum -= 0.45;
          if (!isPlayerInvuln && Math.hypot(this.px - owner.x, this.py - owner.y) <= eff.radius) {
            const dealt = this.hurtPlayer(eff.damagePerTick, 'fire');
            if (dealt) {
              this.applyBurnToPlayer(3.5, Math.max(3, Math.round(eff.damagePerTick * 0.3)));
            }
          }
        }
        if (eff.timer <= 0) {
          this.bossSupers.splice(i, 1);
        }
      } else if (eff.kind === 'chaos_beams') {
        if (!owner || owner.hp <= 0) {
          this.bossSupers.splice(i, 1);
          continue;
        }
        eff.timer -= dt;
        eff.angle += eff.spinSpeed * dt;
        eff.tickAccum += dt;
        if (eff.tickAccum >= 0.25) {
          eff.tickAccum -= 0.25;
          if (!isPlayerInvuln && (!bs.playerHitCooldown || bs.playerHitCooldown <= 0)) {
            for (let b = 0; b < 3; b++) {
              const ba = eff.angle + (b * Math.PI * 2) / 3;
              const ex = owner.x + Math.cos(ba) * eff.length;
              const ey = owner.y + Math.sin(ba) * eff.length;
              if (this.distancePointToSegment(this.px, this.py, owner.x, owner.y, ex, ey) <= eff.halfWidth + 10) {
                this.hurtPlayer(eff.damagePerTick, 'dark');
                bs.playerHitCooldown = 0.45;
                break;
              }
            }
          }
        }
        if (eff.timer <= 0) {
          this.bossSupers.splice(i, 1);
        }
      } else if (eff.kind === 'distortion_world') {
        if (!eff.emerged) {
          eff.timer -= dt;
          if (eff.timer <= 0) {
            eff.emerged = true;
            if (owner && owner.hp > 0) {
              const resolved = resolveCircleAgainstObstacles(eff.x, eff.y, owner.archetype.radius, this.obstacles);
              owner.x = resolved.x;
              owner.y = resolved.y;
              owner.bossInvulnTimer = 0;
              owner.bossHidden = false;
              bs.fallbackX = owner.x;
              bs.fallbackY = owner.y;
            }
            this.spawnRing(eff.x, eff.y, '#DC2626', eff.radius);
            this.spawnBurst(eff.x, eff.y, '#FACC15', 18);
            soundEngine.playAttack('ghost');
            this.triggerShake(8.0, 0.28);
            if (!isPlayerInvuln && Math.hypot(this.px - eff.x, this.py - eff.y) <= eff.radius) {
              const dealt = this.hurtPlayer(eff.damage, 'ghost');
              if (dealt && owner && owner.hp > 0) {
                const drainHeal = Math.max(20, Math.round(owner.maxHp * 0.08));
                const prevHp = owner.hp;
                owner.hp = Math.min(owner.maxHp, owner.hp + drainHeal);
                if (owner.hp > prevHp) {
                  this.addDamageNumber(owner.x, owner.y - owner.archetype.radius - 10, `+${owner.hp - prevHp} HP`, '#86EFAC', 1.12);
                }
              }
            }
          }
        } else {
          eff.blastLife -= dt;
          if (eff.blastLife <= 0) {
            this.bossSupers.splice(i, 1);
          }
        }
      } else if (eff.kind === 'arceus_elemental_beam') {
        if (bs.telegraphDelay && bs.telegraphDelay > 0) {
          bs.telegraphDelay -= dt;
          if (owner) {
            eff.originX = owner.x + Math.cos(eff.angle) * 18;
            eff.originY = owner.y + Math.sin(eff.angle) * 18;
            eff.endX = eff.originX + Math.cos(eff.angle) * eff.length;
            eff.endY = eff.originY + Math.sin(eff.angle) * eff.length;
          }
          if (bs.telegraphDelay <= 0) {
            soundEngine.playArceusBeam(eff.element);
            this.triggerShake(eff.element === 'dragon' ? 8.5 : 6.2, 0.26);
          }
          continue;
        }
        eff.life -= dt;
        if (
          !isPlayerInvuln &&
          !bs.hitPlayerOnce &&
          this.distancePointToSegment(this.px, this.py, eff.originX, eff.originY, eff.endX, eff.endY) <=
            eff.halfWidth + 10
        ) {
          bs.hitPlayerOnce = true;
          const dealt = this.hurtPlayer(eff.damage, bs.attackType);
          if (dealt) {
            if (eff.element === 'fire') {
              this.applyBurnToPlayer(4.5, Math.max(4, Math.round(eff.damage * 0.25)));
            } else if (eff.element === 'poison') {
              this.applyPoisonToPlayer(4.8, Math.max(3, Math.round(eff.damage * 0.22)));
            } else if (eff.element === 'electric') {
              this.applyParalyzeToPlayer(3.6);
            } else if (eff.element === 'ice') {
              this.applyFreezeToPlayer(1.3);
            } else if (eff.element === 'fairy') {
              this.applyConfuseToPlayer(2.6);
            }
          }
        }
        if (eff.life <= 0) {
          this.bossSupers.splice(i, 1);
        }
      } else {
        this.bossSupers.splice(i, 1);
      }
    }
  }

  private clampToPlayableBounds(
    x: number,
    y: number,
    margin: number
  ): { x: number; y: number } {
    const bound = Math.max(20, this.worldHalf - margin);
    if (this.gameMode === 'arena' || this.gameMode === 'pvp') {
      const dist = Math.hypot(x, y);
      if (dist > bound && dist > 0.0001) {
        const scale = bound / dist;
        return { x: x * scale, y: y * scale };
      }
      return { x, y };
    }
    return {
      x: Math.max(-bound, Math.min(bound, x)),
      y: Math.max(-bound, Math.min(bound, y)),
    };
  }

  private isOutsidePlayableBounds(x: number, y: number, margin: number): boolean {
    const bound = Math.max(20, this.worldHalf - margin);
    if (this.gameMode === 'arena' || this.gameMode === 'pvp') {
      return Math.hypot(x, y) > bound;
    }
    return Math.abs(x) > bound || Math.abs(y) > bound;
  }

  private raycastBoundDistance(
    ox: number,
    oy: number,
    angle: number,
    maxDist: number,
    margin: number
  ): number {
    const bound = Math.max(20, this.worldHalf - margin);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    if (this.gameMode === 'arena' || this.gameMode === 'pvp') {
      const b = ox * cos + oy * sin;
      const c = ox * ox + oy * oy - bound * bound;
      const disc = b * b - c;
      if (disc <= 0) return Math.min(maxDist, 28);
      const t = -b + Math.sqrt(disc);
      return Math.max(28, Math.min(maxDist, t));
    }
    let clamped = maxDist;
    if (cos > 0.0001) clamped = Math.min(clamped, (bound - ox) / cos);
    else if (cos < -0.0001) clamped = Math.min(clamped, (-bound - ox) / cos);
    if (sin > 0.0001) clamped = Math.min(clamped, (bound - oy) / sin);
    else if (sin < -0.0001) clamped = Math.min(clamped, (-bound - oy) / sin);
    return Math.max(28, clamped);
  }

  private damageEnemy(
    e: EnemyEntity,
    amount: number,
    color: string,
    knockVx: number,
    knockVy: number,
    isCrit = false,
    fromSuper = false,
    countAsPlayerDamage = true,
    specialCritType?: PokemonTypeId,
    attackType?: CombatTypeId
  ): void {
    if (e.bossInvulnTimer && e.bossInvulnTimer > 0) {
      return;
    }
    const resolvedAttackType: CombatTypeId =
      attackType ?? specialCritType ?? this.starter.pokemonType;
    const eff = getTypeEffectiveness(resolvedAttackType, e.archetype.pokemonType);
    const shredMult = e.defenseShredTimer && e.defenseShredTimer > 0 ? 1.28 : 1;
    const hasEnemyStatus =
      e.burnTimer > 0 ||
      e.poisonTimer > 0 ||
      e.freezeTimer > 0 ||
      e.paralyzeTimer > 0 ||
      e.sleepTimer > 0 ||
      e.confuseTimer > 0;
    const stStatusMult =
      this.gameMode === 'skill_tree' && hasEnemyStatus
        ? 1 + this.skillTreeBonuses.statusTargetDamageBonus
        : 1;
    const finalAmount = Math.max(
      1,
      Math.round(amount * eff.multiplier * shredMult * stStatusMult)
    );
    if (this.weavileFreezeNextHit && !fromSuper) {
      this.weavileFreezeNextHit = false;
      this.weavileStealthTimer = 0;
      this.applyStatusToEnemy(e, 'frz', 2.8);
      this.addDamageNumber(e.x, e.y - e.archetype.radius - 14, 'CONGELADO!', '#7DD3FC', 1.15);
    }
    if (this.gameMode === 'skill_tree' && countAsPlayerDamage) {
      const st = this.skillTreeBonuses;
      if (st.poisonChance > 0 && Math.random() < st.poisonChance) {
        this.applyStatusToEnemy(
          e,
          'psn',
          4.8,
          Math.max(8, Math.round(amount * 0.24 * (1 + st.poisonDamageBonus)))
        );
      }
      if (st.burnChance > 0 && Math.random() < st.burnChance) {
        this.applyStatusToEnemy(
          e,
          'brn',
          4.5,
          Math.max(8, Math.round(amount * 0.24 * (1 + st.burnDamageBonus)))
        );
      }
      if (st.freezeChance > 0 && Math.random() < st.freezeChance) {
        this.applyStatusToEnemy(e, 'frz', e.archetype.isBoss ? 1.25 : 2.1);
      }
    }

    if (this.gameMode === 'pvp' && e.pvpPlayerId) {
      if (this.isPvpIntermission() || this.pvpEliminated) return;
      e.hitFlashTimer = isCrit || eff.tier === 'super' ? 0.16 : 0.12;
      arenaCoopClient.sendPvpHit({
        targetId: e.pvpPlayerId,
        damage: Math.max(1, Math.round(amount)),
        color,
        knockVx: Math.round(knockVx),
        knockVy: Math.round(knockVy),
        isCrit,
        fromSuper,
        attackType: resolvedAttackType,
        pvpRound: this.pvpRound,
      });
      if (this.coopFxCooldown <= 0) {
        this.coopFxCooldown = 0.14;
        arenaCoopClient.sendPlayerFx({
          kind: 'burst',
          x: Math.round(e.x),
          y: Math.round(e.y),
          color: eff.tier === 'super' ? '#FDE047' : color,
          radius: 16,
        });
      }
      if (!fromSuper) {
        this.addSuperCharge(isCrit ? 11 : 8);
      }
    } else if (this.coopRoom && !this.coopIsHost) {
      // Guest reports hit to Host authoritatively while showing immediate responsive local feedback
      e.hp = Math.max(1, e.hp - finalAmount);
      e.hitFlashTimer = isCrit || eff.tier === 'super' ? 0.16 : 0.12;
      arenaCoopClient.sendClientHit({
        enemyId: e.id,
        damage: amount,
        color,
        knockVx,
        knockVy,
        isCrit,
        fromSuper,
        attackType: resolvedAttackType,
      });
      if (this.coopFxCooldown <= 0) {
        this.coopFxCooldown = 0.16;
        arenaCoopClient.sendPlayerFx({
          kind: 'burst',
          x: e.x,
          y: e.y,
          color: eff.tier === 'super' ? '#FDE047' : color,
          radius: 14,
        });
      }
    } else {
      e.hp -= finalAmount;
      e.hitFlashTimer = isCrit || eff.tier === 'super' ? 0.16 : 0.12;
      const kbResist = e.archetype.isBoss
        ? 0.12
        : e.archetype.id === 'geodude' || e.archetype.id === 'roggenrola'
          ? 0.35
          : 1;
      e.knockVx += knockVx * kbResist;
      e.knockVy += knockVy * kbResist;
    }

    if (countAsPlayerDamage && finalAmount > 0) {
      this.recentDamageBucket += finalAmount;
      this.recentHitAvg =
        this.recentHitAvg === 0
          ? finalAmount
          : this.recentHitAvg * 0.88 + finalAmount * 0.12;
    }

    if (!fromSuper && this.gameMode !== 'pvp') {
      this.addSuperCharge(e.archetype.isBoss ? 3.8 : isCrit ? 3.4 : 2.4);
    }

    if (isCrit) {
      this.spawnCritBurst(e.x, e.y, knockVx, knockVy, eff.tier === 'super');
      this.triggerShake(eff.tier === 'super' ? 3.8 : 3.2, 0.09);
      const critLabel =
        eff.tier === 'super'
          ? `SUPER CRIT ${finalAmount}!`
          : eff.tier === 'weak'
            ? `CRIT ${finalAmount} ▼`
            : `CRIT ${finalAmount}!`;
      this.addDamageNumber(
        e.x + (Math.random() - 0.5) * 12,
        e.y - e.archetype.radius - 6,
        critLabel,
        eff.tier === 'weak' ? '#CBD5E1' : '#FEF08A',
        eff.tier === 'super' ? 1.42 : eff.tier === 'weak' ? 1.18 : 1.34
      );
      const effectiveSpecialCritType =
        specialCritType ?? (fromSuper ? this.starter.pokemonType : undefined);
      if (effectiveSpecialCritType) {
        soundEngine.playSpecialCritHit(effectiveSpecialCritType);
      } else {
        soundEngine.playCritHit();
      }
    } else {
      const dmgLabel =
        eff.tier === 'super'
          ? `${finalAmount} ▲`
          : eff.tier === 'weak'
            ? `${finalAmount} ▼`
            : `${finalAmount}`;
      const dmgColor =
        eff.tier === 'super'
          ? this.colorblindMode
            ? '#FEF08A'
            : '#FDE047'
          : eff.tier === 'weak'
            ? this.colorblindMode
              ? '#7DD3FC'
              : '#94A3B8'
            : color;
      const dmgScale =
        eff.tier === 'super'
          ? e.archetype.isBoss
            ? 1.24
            : 1.12
          : eff.tier === 'weak'
            ? e.archetype.isBoss
              ? 0.96
              : 0.84
            : e.archetype.isBoss
              ? 1.15
              : 0.96;
      this.addDamageNumber(
        e.x + (Math.random() - 0.5) * 14,
        e.y - e.archetype.radius,
        dmgLabel,
        dmgColor,
        dmgScale
      );
      if (eff.tier === 'super' && this.ambientTime - this.lastSuperEffTextAt >= 0.42) {
        this.lastSuperEffTextAt = this.ambientTime;
        this.addDamageNumber(
          e.x,
          e.y - e.archetype.radius - 18,
          this.colorblindMode ? 'SUPER EFETIVO ▲' : 'SUPER EFETIVO!',
          this.colorblindMode ? '#FACC15' : '#FBBF24',
          0.95
        );
      } else if (eff.tier === 'weak' && this.ambientTime - this.lastWeakEffTextAt >= 0.68) {
        this.lastWeakEffTextAt = this.ambientTime;
        this.addDamageNumber(
          e.x,
          e.y - e.archetype.radius - 16,
          this.colorblindMode ? 'Pouco efetivo ▼' : 'Pouco efetivo',
          this.colorblindMode ? '#7DD3FC' : '#94A3B8',
          0.8
        );
      }
      this.spawnImpactSparks(
        e.x,
        e.y,
        knockVx,
        knockVy,
        dmgColor,
        eff.tier,
        Boolean(e.archetype.isBoss)
      );
      soundEngine.playHit(Boolean(e.archetype.isBoss));
    }
  }

  private spawnPickupClear(
    kind: PickupEntity['kind'],
    rawX: number,
    rawY: number,
    value: number,
    bobPhase: number,
    maxAge?: number
  ): void {
    // Consolidate excess XP/coin pickups in late Dungeon waves so zero rewards are lost while keeping FPS high
    if (this.pickups.length >= MAX_PICKUPS && (kind === 'xp' || kind === 'coin')) {
      let mergeTarget: PickupEntity | null = null;
      let bestDistSq = 260 * 260;
      for (let i = 0; i < this.pickups.length; i++) {
        const pk = this.pickups[i];
        if (pk.kind !== kind || pk.magnetized) continue;
        const ddx = pk.x - rawX;
        const ddy = pk.y - rawY;
        const dSq = ddx * ddx + ddy * ddy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          mergeTarget = pk;
        }
      }
      if (!mergeTarget) {
        for (let i = 0; i < this.pickups.length; i++) {
          const pk = this.pickups[i];
          if (pk.kind === kind && !pk.magnetized) {
            mergeTarget = pk;
            break;
          }
        }
      }
      if (mergeTarget) {
        mergeTarget.value += value;
        mergeTarget.age = 0;
        return;
      }
    }

    const res = resolveCircleAgainstObstacles(rawX, rawY, 10, this.obstacles);
    const pos = this.clampToPlayableBounds(res.x, res.y, 42);
    this.pickups.push({
      id: this.nextId++,
      kind,
      x: pos.x,
      y: pos.y,
      value,
      bobPhase,
      magnetized: false,
      age: 0,
      maxAge,
    });
  }

  private handleEnemyDefeat(e: EnemyEntity): void {
    this.koCount++;
    if (this.gameMode === 'arena') {
      this.arenaWaveKilled++;
    } else if (
      this.gameMode === 'story' &&
      this.storyPhase === 'combat' &&
      !e.archetype.isBoss
    ) {
      this.storyKillsInChapter++;
    }
    this.addSuperCharge(e.archetype.isBoss ? 30 : 7.5);
    this.spawnKoBurst(
      e.x,
      e.y,
      e.archetype.fallbackColor,
      Boolean(e.archetype.isBoss),
      Boolean(e.archetype.isMegaBoss)
    );

    // XP orbs apply to Dungeon, Story & Skill Tree modes; Arena uses end-of-wave attribute upgrades
    if (
      (this.gameMode === 'dungeon' ||
        this.gameMode === 'story' ||
        this.gameMode === 'skill_tree') &&
      (e.archetype.isBoss || Math.random() < 0.68)
    ) {
      this.spawnPickupClear(
        'xp',
        e.x,
        e.y,
        e.archetype.xpValue,
        Math.random() * Math.PI * 2,
        e.archetype.isBoss ? 45 : 22
      );
    }

    const fortuneMult = this.getFortuneMultiplier();

    if (e.archetype.isBoss) {
      this.bossesDefeated++;
      const isMega = Boolean(e.archetype.isMegaBoss);
      const berryVal = this.gameMode === 'arena' ? this.getArenaBerryHeal() + 10 : isMega ? 45 : 35;
      const berryMaxAge = this.gameMode === 'arena' ? this.getArenaBerryDuration() : undefined;

      if (isMega) {
        this.megaBossesDefeated++;
        this.triggerShake(14, 0.45);
        this.spawnRing(e.x, e.y, '#FACC15', 140);
        this.spawnRing(e.x, e.y, '#10B981', 210);
        this.spawnBurst(e.x, e.y, '#FEF08A', 28);
        this.spawnBurst(e.x, e.y, '#34D399', 22);
        // Twin golden treasure rings + dual Oran Berries + triumph heal
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI * 2) / 16;
          const ringR = i % 2 === 0 ? 34 : 58;
          this.spawnPickupClear(
            'coin',
            e.x + Math.cos(a) * ringR,
            e.y + Math.sin(a) * ringR,
            Math.round(12 * fortuneMult),
            i
          );
        }
        this.spawnPickupClear('berry', e.x - 24, e.y - 18, berryVal, 0, berryMaxAge);
        this.spawnPickupClear('berry', e.x + 24, e.y - 18, berryVal, 1.5, berryMaxAge);
        this.hp = Math.min(this.maxHp, this.hp + 60);
        this.addDamageNumber(
          e.x,
          e.y - 46,
          `★ ${e.archetype.name} DERROTADO! ★`,
          '#FEF08A',
          1.42
        );
        if (this.gameMode === 'dungeon' || this.gameMode === 'skill_tree') {
          // Brief 3.5s victory breather to collect golden loot before Wave 31 resumes
          this.waveTimer = Math.max(this.waveTimer, WAVE_DURATION_SEC - 3.5);
        }
      } else {
        this.triggerShake(8, 0.25);
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6;
          this.spawnPickupClear(
            'coin',
            e.x + Math.cos(a) * 28,
            e.y + Math.sin(a) * 28,
            Math.round(8 * fortuneMult),
            i
          );
        }
        this.spawnPickupClear('berry', e.x, e.y - 16, berryVal, 0, berryMaxAge);
        this.addDamageNumber(e.x, e.y - 36, `${e.archetype.name} derrotado!`, '#FBBF24', 1.25);
      }

      // In Dungeon mode, queue Boss Attribute Reward modal immediately after boss defeat
      // (unless this was the final victory boss at Wave 250).
      const finalDungeonWave = this.getCurrentModeMaxWave();
      const isFinalDungeonVictoryBoss =
        (this.gameMode === 'dungeon' || this.gameMode === 'skill_tree') &&
        this.wave >= finalDungeonWave &&
        this.bossSpawnedForWave >= finalDungeonWave &&
        !this.enemies.some((other) => other.id !== e.id && other.archetype.isBoss && other.hp > 0);
      if (this.gameMode === 'dungeon' && !isFinalDungeonVictoryBoss) {
        this.pendingBossRewards.push({
          bossName: e.archetype.name,
          bossDexId: e.archetype.dexId,
          bossPokeApiSpriteId: e.archetype.pokeApiSpriteId,
          bossIsShiny: Boolean(e.archetype.isShiny),
          bossIsMegaBoss: isMega,
          bossType: e.archetype.pokemonType,
        });
      } else if (this.gameMode === 'skill_tree' && !isFinalDungeonVictoryBoss) {
        const gainedPoints = isMega ? 3 : 2;
        this.skillTreePoints += gainedPoints;
        if (this.skillTreeBonuses.bossKillHealBonus > 0) {
          const healAmt = Math.round(this.maxHp * this.skillTreeBonuses.bossKillHealBonus);
          this.hp = Math.min(this.maxHp, this.hp + healAmt);
          this.addDamageNumber(this.px, this.py - 30, `+${healAmt} HP`, '#4ADE80', 1.1);
        }
        this.addDamageNumber(
          this.px,
          this.py - 46,
          `+${gainedPoints} PH · ÁRVORE!`,
          '#FDE047',
          1.22
        );
        this.pendingSkillTreeOpenReason = 'boss';
        this.emitHud(true);
      }
    } else {
      if (Math.random() < e.archetype.coinChance * fortuneMult) {
        this.spawnPickupClear(
          'coin',
          e.x + 8,
          e.y + 4,
          Math.max(1, Math.round(2 * fortuneMult)),
          Math.random() * Math.PI * 2
        );
      }
      const berryChance =
        this.gameMode === 'arena'
          ? 0.08 + this.arenaUpgradeLevels.health_drops * 0.035
          : 0.035 * fortuneMult;
      if (Math.random() < berryChance) {
        this.spawnPickupClear(
          'berry',
          e.x - 8,
          e.y + 6,
          this.gameMode === 'arena' ? this.getArenaBerryHeal() : 26,
          Math.random() * Math.PI * 2,
          this.gameMode === 'arena' ? this.getArenaBerryDuration() : undefined
        );
      } else if (Math.random() < 0.012) {
        this.spawnPickupClear('magnet', e.x, e.y, 1, 0);
      }
    }
  }

  private clearPlayerStatuses(): void {
    this.playerBurnTimer = 0;
    this.playerBurnTickAccum = 0;
    this.playerBurnVfxAccum = 0;
    this.playerBurnDps = 4;
    this.playerPoisonTimer = 0;
    this.playerPoisonTickAccum = 0;
    this.playerPoisonDps = 3.5;
    this.playerParalyzeTimer = 0;
    this.playerParalyzeStunTimer = 0;
    this.playerParalyzeJoltCooldown = 0;
    this.playerSleepTimer = 0;
    this.playerFreezeTimer = 0;
    this.playerConfuseTimer = 0;
    this.playerStatusVfxAccum = 0;
  }

  private hasNegativePlayerStatus(): boolean {
    return (
      this.playerBurnTimer > 0 ||
      this.playerPoisonTimer > 0 ||
      this.playerParalyzeTimer > 0 ||
      this.playerSleepTimer > 0 ||
      this.playerFreezeTimer > 0 ||
      this.playerConfuseTimer > 0
    );
  }

  private getActivePlayerStatusVisuals(): PlayerStatusVisual[] {
    const out: PlayerStatusVisual[] = [];
    if (this.playerPoisonTimer > 0) {
      out.push({
        id: 'psn',
        ratio: this.playerPoisonTimer / Math.max(0.1, this.playerPoisonMaxDuration),
      });
    }
    if (this.playerParalyzeTimer > 0) {
      out.push({
        id: 'par',
        ratio: this.playerParalyzeTimer / Math.max(0.1, this.playerParalyzeMaxDuration),
      });
    }
    const effectiveSleep = Math.max(this.playerSleepTimer, this.snorlaxSleepTimer);
    if (effectiveSleep > 0) {
      const sleepMax =
        this.snorlaxSleepTimer >= this.playerSleepTimer
          ? 2.0
          : Math.max(0.1, this.playerSleepMaxDuration);
      out.push({ id: 'slp', ratio: Math.min(1, effectiveSleep / sleepMax) });
    }
    if (this.playerBurnTimer > 0) {
      out.push({
        id: 'brn',
        ratio: this.playerBurnTimer / Math.max(0.1, this.playerBurnMaxDuration),
      });
    }
    if (this.playerFreezeTimer > 0) {
      out.push({
        id: 'frz',
        ratio: this.playerFreezeTimer / Math.max(0.1, this.playerFreezeMaxDuration),
      });
    }
    if (this.playerConfuseTimer > 0) {
      out.push({
        id: 'cnf',
        ratio: this.playerConfuseTimer / Math.max(0.1, this.playerConfuseMaxDuration),
      });
    }
    return out;
  }

  private getActivePlayerStatusIds(): GbaStatusId[] {
    return this.getActivePlayerStatusVisuals().map((s) => s.id);
  }

  private scalePlayerStatusDuration(duration: number): number {
    if (this.gameMode === 'skill_tree' && this.skillTreeBonuses.statusDurationResist > 0) {
      return Math.max(0.45, duration * (1 - this.skillTreeBonuses.statusDurationResist));
    }
    return duration;
  }

  private applyBurnToPlayer(duration: number, dps: number): void {
    if (this.isPlayerShadowDiving() || this.isPlayerSwooping() || this.hp <= 0) return;
    const effDur = this.scalePlayerStatusDuration(duration);
    const wasBurning = this.playerBurnTimer > 0;
    this.playerBurnTimer = Math.max(this.playerBurnTimer, effDur);
    this.playerBurnMaxDuration = Math.max(this.playerBurnMaxDuration, this.playerBurnTimer);
    this.playerBurnDps = Math.max(this.playerBurnDps, Math.min(22, Math.max(3, dps)));
    if (!wasBurning) {
      this.playerBurnMaxDuration = Math.max(0.6, effDur);
      this.playerBurnTickAccum = 0.25;
      this.spawnStatusBurst(this.px, this.py, 'brn', 8);
      this.addDamageNumber(this.px, this.py - 40, 'QUEIMADO!', '#FB923C', 1.12);
      soundEngine.playStatusEffect('brn');
      this.emitHud(true);
    }
  }

  private applyPoisonToPlayer(duration: number, dps: number): void {
    if (this.isPlayerShadowDiving() || this.isPlayerSwooping() || this.hp <= 0) return;
    const pType: string = this.getEffectiveStarter().pokemonType;
    if (pType === 'poison' || pType === 'steel') return;
    const effDur = this.scalePlayerStatusDuration(duration);
    const wasPoisoned = this.playerPoisonTimer > 0;
    this.playerPoisonTimer = Math.max(this.playerPoisonTimer, effDur);
    this.playerPoisonMaxDuration = Math.max(this.playerPoisonMaxDuration, this.playerPoisonTimer);
    this.playerPoisonDps = Math.max(this.playerPoisonDps, Math.min(20, Math.max(3, dps)));
    if (!wasPoisoned) {
      this.playerPoisonMaxDuration = Math.max(0.6, effDur);
      this.playerPoisonTickAccum = 0.3;
      this.spawnStatusBurst(this.px, this.py, 'psn', 8);
      this.addDamageNumber(this.px, this.py - 40, 'ENVENENADO!', '#C084FC', 1.12);
      soundEngine.playStatusEffect('psn');
      this.emitHud(true);
    }
  }

  private applyParalyzeToPlayer(duration: number): void {
    if (this.isPlayerShadowDiving() || this.isPlayerSwooping() || this.hp <= 0) return;
    const pType = this.getEffectiveStarter().pokemonType;
    if (pType === 'electric' || pType === 'ground') return;
    if (this.gameMode !== 'pvp' && this.playerParalyzeTimer <= 0 && this.playerStatusImmunityCooldown > 0) {
      return;
    }
    const effDur = this.scalePlayerStatusDuration(duration);
    const wasParalyzed = this.playerParalyzeTimer > 0;
    this.playerParalyzeTimer = Math.max(this.playerParalyzeTimer, effDur);
    this.playerParalyzeMaxDuration = Math.max(this.playerParalyzeMaxDuration, this.playerParalyzeTimer);
    if (!wasParalyzed) {
      this.playerParalyzeMaxDuration = Math.max(0.5, effDur);
      this.playerParalyzeJoltCooldown = 0.85;
      this.playerParalyzeStunTimer = 0.14;
      this.spawnStatusBurst(this.px, this.py, 'par', 8);
      this.addDamageNumber(this.px, this.py - 40, 'PARALISADO!', '#FACC15', 1.12);
      soundEngine.playStatusEffect('par');
      this.emitHud(true);
    }
  }

  private applySleepToPlayer(duration: number): void {
    if (this.isPlayerShadowDiving() || this.isPlayerSwooping() || this.hp <= 0) return;
    if (this.gameMode !== 'pvp' && this.playerSleepTimer <= 0 && this.playerStatusImmunityCooldown > 0) {
      return;
    }
    const clamped = Math.min(2.1, Math.max(0.5, this.scalePlayerStatusDuration(duration)));
    const wasAsleep = this.playerSleepTimer > 0;
    this.playerSleepTimer = Math.max(this.playerSleepTimer, clamped);
    this.playerSleepMaxDuration = Math.max(this.playerSleepMaxDuration, this.playerSleepTimer);
    if (!wasAsleep) {
      this.playerSleepMaxDuration = clamped;
      this.spawnStatusBurst(this.px, this.py, 'slp', 8);
      this.addDamageNumber(this.px, this.py - 40, 'DORMINDO!', '#A5B4FC', 1.12);
      soundEngine.playStatusEffect('slp');
      this.emitHud(true);
    }
  }

  private applyFreezeToPlayer(duration: number): void {
    if (this.isPlayerShadowDiving() || this.isPlayerSwooping() || this.hp <= 0) return;
    const pType = this.getEffectiveStarter().pokemonType;
    if (pType === 'ice') return;
    if (this.gameMode !== 'pvp' && this.playerFreezeTimer <= 0 && this.playerStatusImmunityCooldown > 0) {
      return;
    }
    const clamped = Math.min(1.5, Math.max(0.45, this.scalePlayerStatusDuration(duration)));
    const wasFrozen = this.playerFreezeTimer > 0;
    this.playerFreezeTimer = Math.max(this.playerFreezeTimer, clamped);
    this.playerFreezeMaxDuration = Math.max(this.playerFreezeMaxDuration, this.playerFreezeTimer);
    if (!wasFrozen) {
      this.playerFreezeMaxDuration = clamped;
      this.spawnStatusBurst(this.px, this.py, 'frz', 8);
      this.addDamageNumber(this.px, this.py - 40, 'CONGELADO!', '#67E8F9', 1.12);
      soundEngine.playStatusEffect('frz');
      this.emitHud(true);
    }
  }

  private applyConfuseToPlayer(duration: number): void {
    if (this.isPlayerShadowDiving() || this.isPlayerSwooping() || this.hp <= 0) return;
    if (this.gameMode !== 'pvp' && this.playerConfuseTimer <= 0 && this.playerStatusImmunityCooldown > 0) {
      return;
    }
    const clamped = Math.min(3.0, Math.max(0.6, this.scalePlayerStatusDuration(duration)));
    const wasConfused = this.playerConfuseTimer > 0;
    this.playerConfuseTimer = Math.max(this.playerConfuseTimer, clamped);
    this.playerConfuseMaxDuration = Math.max(this.playerConfuseMaxDuration, this.playerConfuseTimer);
    if (!wasConfused) {
      this.playerConfuseMaxDuration = clamped;
      this.spawnStatusBurst(this.px, this.py, 'cnf', 7);
      this.addDamageNumber(this.px, this.py - 40, 'CONFUSO!', '#F472B6', 1.1);
      soundEngine.playStatusEffect('cnf');
      this.emitHud(true);
    }
  }

  private maybeInflictTypeStatusOnPlayer(
    attackType: CombatTypeId | undefined,
    sourceDamage: number,
    chanceScale = 1
  ): void {
    if (!attackType || this.hp <= 0) return;
    const roll = Math.random();
    if (attackType === 'poison' && roll < 0.34 * chanceScale) {
      this.applyPoisonToPlayer(4.5, Math.max(3, Math.round(sourceDamage * 0.2)));
    } else if (attackType === 'electric' && roll < 0.28 * chanceScale) {
      this.applyParalyzeToPlayer(3.4);
    } else if (attackType === 'ice' && roll < 0.22 * chanceScale) {
      this.applyFreezeToPlayer(1.25);
    } else if ((attackType === 'psychic' || attackType === 'fairy') && roll < 0.18 * chanceScale) {
      this.applySleepToPlayer(1.65);
    } else if ((attackType === 'ghost' || attackType === 'dark') && roll < 0.15 * chanceScale) {
      this.applyConfuseToPlayer(2.4);
    } else if (attackType === 'fire' && roll < 0.18 * chanceScale) {
      this.applyBurnToPlayer(3.8, Math.max(3, Math.round(sourceDamage * 0.2)));
    }
  }

  private absorbDamageWithArmor(amount: number): {
    absorbed: number;
    remaining: number;
    brokeArmor: boolean;
  } {
    if (this.playerArmorHp <= 0 || amount <= 0) {
      return { absorbed: 0, remaining: amount, brokeArmor: false };
    }
    const absorbed = Math.min(this.playerArmorHp, amount);
    this.playerArmorHp = Math.max(0, this.playerArmorHp - absorbed);
    const remaining = Math.max(0, amount - absorbed);
    const brokeArmor = this.playerArmorHp <= 0;

    if (brokeArmor) {
      this.playerArmorMaxHp = 0;
      for (let i = this.activeSupers.length - 1; i >= 0; i--) {
        if (this.activeSupers[i].kind === 'iron_armor') {
          this.activeSupers.splice(i, 1);
        }
      }
      this.spawnRing(this.px, this.py, '#94A3B8', 58);
      this.spawnBurst(this.px, this.py, '#CBD5E1', 16);
      this.addDamageNumber(this.px, this.py - 42, 'ARMADURA QUEBRADA!', '#E2E8F0', 1.14);
      soundEngine.playAttack('steel');
    } else {
      for (const eff of this.activeSupers) {
        if (eff.kind === 'iron_armor') {
          eff.armorRatio = Math.max(0, Math.min(1, this.playerArmorHp / Math.max(1, this.playerArmorMaxHp)));
        }
      }
      this.spawnRing(this.px, this.py, '#CBD5E1', 34);
      soundEngine.playAttack('steel');
    }

    return { absorbed, remaining, brokeArmor };
  }

  private hurtPlayer(damage: number, attackType?: CombatTypeId): boolean {
    if (
      this.coopDowned ||
      this.hurtInvuln > 0 ||
      this.isPlayerShadowDiving() ||
      this.isPlayerSwooping() ||
      this.isPlayerZoruaDashing() ||
      this.isPlayerGacha2Invulnerable() ||
      this.weavileStealthTimer > 0
    ) {
      return false;
    }
    const eff = attackType
      ? getTypeEffectiveness(attackType, this.starter.pokemonType, true)
      : { tier: 'neutral' as const, multiplier: 1 };
    const baxMult = this.baxcaliburVulnTimer > 0 ? 1.35 : 1;
    let skillTreeDefMult = 1;
    if (this.gameMode === 'skill_tree') {
      const st = this.skillTreeBonuses;
      if (eff.tier === 'super' && st.superEffectiveResist > 0) {
        skillTreeDefMult *= Math.max(0.32, 1 - st.superEffectiveResist);
      }
      if (st.damageReduction > 0) {
        skillTreeDefMult *= Math.max(0.45, 1 - st.damageReduction);
      }
    }
    const diffDmgMult = this.getActiveDifficultyConfig().enemyDamageMult;
    const finalDamage = Math.max(
      1,
      Math.round(damage * diffDmgMult * eff.multiplier * baxMult * skillTreeDefMult)
    );

    // Skill Tree Mode Exclusive Mechanic: ESQUIVA (chance to completely dodge Lethal or Super-Effective attacks!)
    if (this.gameMode === 'skill_tree') {
      const st = this.skillTreeBonuses;
      const isSuperEff = eff.tier === 'super';
      const isLethal = this.playerArmorHp + this.hp <= finalDamage;
      if (isSuperEff || isLethal) {
        let dodgeChance = 0;
        if (isLethal && isSuperEff) {
          dodgeChance = Math.min(
            0.86,
            Math.max(st.lethalDodgeChance, st.superEffectiveDodgeChance) + 0.12
          );
        } else if (isLethal) {
          dodgeChance = Math.min(0.82, st.lethalDodgeChance);
        } else if (isSuperEff) {
          dodgeChance = Math.min(0.76, st.superEffectiveDodgeChance);
        }
        if (dodgeChance > 0 && Math.random() < dodgeChance) {
          this.hurtInvuln = Math.max(this.hurtInvuln, 0.78);
          // Phantom evasion afterimages + cyan ring burst
          for (let g = 0; g < 3; g++) {
            this.dashGhosts.push({
              x: this.px + (g - 1) * 11,
              y: this.py + (g % 2 === 0 ? -4 : 4),
              dirRow: this.dirRow,
              alpha: 0.78 - g * 0.14,
            });
          }
          this.spawnRing(this.px, this.py, isLethal ? '#FDE047' : '#38BDF8', isLethal ? 64 : 50);
          this.spawnBurst(this.px, this.py, '#7DD3FC', 12);
          this.spawnDashDustBurst(this.px, this.py, this.facingX * 220, this.facingY * 220);
          this.addDamageNumber(
            this.px,
            this.py - 36,
            isLethal ? 'ESQUIVA LETAL!' : 'ESQUIVA! (SUPER)',
            isLethal ? '#FEF08A' : '#38BDF8',
            isLethal ? 1.32 : 1.2
          );
          soundEngine.playDash();
          if (isLethal) {
            soundEngine.playSuperReady();
          }
          if (st.dodgeDashRefund > 0 && this.dashCooldown > 0) {
            this.dashCooldown = Math.max(
              0,
              this.dashCooldown - this.dashMaxCooldown * st.dodgeDashRefund
            );
          }
          if (st.dodgeSpeedSurge) {
            this.skillTreeSpeedSurgeTimer = Math.max(this.skillTreeSpeedSurgeTimer, 2.0);
          }
          if (st.dodgeMiragePulse) {
            this.addSuperCharge(15);
            this.spawnRing(this.px, this.py, '#60A5FA', 96);
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const dx = e.x - this.px;
              const dy = e.y - this.py;
              const d = Math.hypot(dx, dy);
              if (d > 0.1 && d <= 110 + e.archetype.radius) {
                const kb = e.archetype.isBoss ? 80 : 250;
                e.knockVx += (dx / d) * kb;
                e.knockVy += (dy / d) * kb;
              }
            }
          }
          this.emitHud(true);
          return false;
        }
      }
    }

    // Mimikyu Disfarce Quebrado: negates lethal hit, enters Fury (+50% speed), teleports behind attacker!
    if (
      this.mimikyuDisguiseActive &&
      this.playerArmorHp + this.hp <= finalDamage
    ) {
      this.mimikyuDisguiseActive = false;
      this.mimikyuFuryTimer = 5.5;
      this.hurtInvuln = 1.25;
      const attacker = this.findNearestEnemy(380);
      if (attacker) {
        const ang = Math.atan2(attacker.y - this.py, attacker.x - this.px);
        const behind = this.clampToPlayableBounds(
          attacker.x + Math.cos(ang) * (attacker.archetype.radius + 32),
          attacker.y + Math.sin(ang) * (attacker.archetype.radius + 32),
          20
        );
        this.px = behind.x;
        this.py = behind.y;
      }
      this.spawnRing(this.px, this.py, '#C084FC', 64);
      this.addDamageNumber(this.px, this.py - 34, 'DISFARCE QUEBRADO! FÚRIA!', '#E879F9', 1.24);
      soundEngine.playSuperReady();
      this.emitHud(true);
      return false;
    }

    const armorRes = this.absorbDamageWithArmor(finalDamage);

    if (this.gameMode === 'skill_tree' && this.skillTreeBonuses.thornsRatio > 0) {
      const thornDmg = Math.max(5, Math.round(finalDamage * this.skillTreeBonuses.thornsRatio));
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const dx = e.x - this.px;
        const dy = e.y - this.py;
        const d = Math.hypot(dx, dy);
        if (d > 0.1 && d <= 86 + e.archetype.radius) {
          this.damageEnemy(
            e,
            thornDmg,
            '#4ADE80',
            (dx / d) * 160,
            (dy / d) * 160,
            false,
            false,
            false,
            'grass'
          );
        }
      }
    }

    if (armorRes.remaining > 0) {
      this.hp = Math.max(0, this.hp - armorRes.remaining);
      if (this.getEffectiveStarter().id === 'annihilape') {
        this.annihilapeRage = Math.min(100, this.annihilapeRage + Math.max(14, Math.round(armorRes.remaining * 0.9)));
      }
      if (this.playerSleepTimer > 0 && this.hp > 0) {
        this.playerSleepTimer = 0;
        this.playerStatusImmunityCooldown = Math.max(this.playerStatusImmunityCooldown, 1.8);
        this.addDamageNumber(this.px, this.py - 42, 'ACORDOU!', '#C7D2FE', 1.0);
      }
    }
    this.hurtInvuln = 0.62;
    this.playerHitFlash = 0.24;
    if (armorRes.remaining > 0) {
      this.triggerDamageScreenFeedback(armorRes.remaining, eff.tier === 'super', false);
    } else {
      this.triggerShake(armorRes.brokeArmor ? 5.6 : 3.8, 0.16);
      if (armorRes.brokeArmor) {
        this.triggerDamageScreenFeedback(Math.max(4, Math.round(this.maxHp * 0.08)), false, true);
      }
    }
    this.spawnPlayerHitParticles(
      this.px,
      this.py,
      armorRes.absorbed,
      armorRes.brokeArmor,
      armorRes.remaining,
      eff.tier === 'super'
    );
    if (armorRes.remaining === 0) {
      this.addDamageNumber(this.px, this.py - 28, `-${armorRes.absorbed} ARMADURA`, '#CBD5E1', 1.06);
    } else {
      const label =
        eff.tier === 'super'
          ? this.colorblindMode
            ? `-${armorRes.remaining} SUPER ▲`
            : `-${armorRes.remaining} SUPER!`
          : eff.tier === 'weak'
            ? this.colorblindMode
              ? `-${armorRes.remaining} RESIST. ▼`
              : `-${armorRes.remaining} RESIST.`
            : `-${armorRes.remaining}`;
      const color = this.colorblindMode
        ? eff.tier === 'super'
          ? '#FACC15'
          : eff.tier === 'weak'
            ? '#7DD3FC'
            : '#FB923C'
        : eff.tier === 'super'
          ? '#FB7185'
          : eff.tier === 'weak'
            ? '#93C5FD'
            : '#F87171';
      this.addDamageNumber(
        this.px,
        this.py - 28,
        label,
        color,
        eff.tier === 'super' ? 1.26 : eff.tier === 'weak' ? 0.98 : 1.15
      );
      soundEngine.playPlayerHurt();
    }
    this.emitHud(true);
    return true;
  }

  private updatePickups(dt: number): void {
    const magnetRange = this.getMagnetRadius();
    const magnetRangeSq = magnetRange * magnetRange;
    const collectSq = 22 * 22;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.bobPhase += dt * 4.5;
      pk.age += dt;

      if (pk.maxAge && !pk.magnetized && pk.age >= pk.maxAge) {
        const last = this.pickups.length - 1;
        if (i !== last) this.pickups[i] = this.pickups[last];
        this.pickups.pop();
        continue;
      }

      const dx = this.px - pk.x;
      const dy = this.py - pk.y;
      const distSq = dx * dx + dy * dy;

      if (pk.magnetized || distSq < magnetRangeSq) {
        pk.magnetized = true;
        const dist = Math.sqrt(distSq) || 1;
        const pullSpeed = pk.kind === 'xp' ? 420 : 340;
        pk.x += (dx / dist) * pullSpeed * dt;
        pk.y += (dy / dist) * pullSpeed * dt;
      }

      if (distSq < collectSq) {
        if (pk.kind === 'xp') {
          const gainedXp = Math.max(1, Math.round(pk.value * this.getXpGainMultiplier()));
          this.xp += gainedXp;
          this.spawnPickupCollectEffect('xp', pk.x, pk.y, gainedXp);
          soundEngine.playXpGem();
          this.checkLevelUp();
        } else if (pk.kind === 'coin') {
          this.coinsRun += pk.value;
          this.spawnPickupCollectEffect('coin', pk.x, pk.y, pk.value);
          soundEngine.playCoin();
        } else if (pk.kind === 'berry') {
          const healVal =
            this.gameMode === 'skill_tree' && this.skillTreeBonuses.berryHealBonus > 0
              ? Math.round(pk.value * (1 + this.skillTreeBonuses.berryHealBonus))
              : pk.value;
          this.hp = Math.min(this.maxHp, this.hp + healVal);
          if (this.hasNegativePlayerStatus()) {
            this.clearPlayerStatuses();
            this.addDamageNumber(this.px, this.py - 40, 'STATUS CURADO!', '#67E8F9', 1.0);
            this.emitHud(true);
          }
          this.addDamageNumber(this.px, this.py - 26, `+${healVal} HP`, '#4ADE80', 1.12);
          soundEngine.playHealBerry();
        } else if (pk.kind === 'magnet') {
          for (const other of this.pickups) {
            if (other.kind === 'xp' || other.kind === 'coin') {
              other.magnetized = true;
            }
          }
          this.addDamageNumber(this.px, this.py - 28, 'Ímã da Sala!', '#C084FC', 1.18);
          soundEngine.playHealBerry();
        }
        const last = this.pickups.length - 1;
        if (i !== last) this.pickups[i] = this.pickups[last];
        this.pickups.pop();
      }
    }
  }

  private checkLevelUp(): void {
    if (this.gameMode === 'arena' || this.state !== 'PLAYING') return;
    if (this.xp < this.xpToNext) return;
    this.xp -= this.xpToNext;
    this.level++;
    // Steeper XP curve so each level feels earned
    this.xpToNext = Math.round(95 + (this.level - 1) * 58 + Math.pow(this.level, 1.65) * 16);
    this.triggerLevelUpLightFlash();

    if (this.gameMode === 'skill_tree') {
      this.skillTreePoints += 1;
      this.openSkillTree('level_up');
      return;
    }

    const choices = this.rollLevelUpChoices();
    if (choices.length > 0) {
      this.state = 'LEVEL_UP';
      this.clearScreenShake();
      this.joyPointerId = null;
      this.joyVecX = 0;
      this.joyVecY = 0;
      this.keys.clear();
      soundEngine.playLevelUp();
      this.emitHud(true);
      this.callbacks.onLevelUpReady(this.level, choices);
    } else {
      this.hp = Math.min(this.maxHp, this.hp + 25);
      this.coinsRun += 20;
    }
  }

  private triggerLevelUpLightFlash(): void {
    const accent =
      this.activeVisualColor ??
      (this.isShinyRun ? this.starter.shinyFallbackColor : this.starter.fallbackColor);
    const palette = ['#FFFFFF', '#FEF9C3', '#FDE047', '#F59E0B', accent];
    const minDim = Math.max(360, Math.min(this.viewWidth || 960, this.viewHeight || 540));
    const baseReach = minDim * 0.42;
    const count = this.reducedMotion ? 10 : 34;

    const particles: NonNullable<typeof this.levelUpFlashFx>['particles'] = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const roll = Math.random();
      const kind: 'star' | 'orb' | 'streak' =
        roll < 0.44 ? 'star' : roll < 0.78 ? 'orb' : 'streak';
      const maxLife = this.reducedMotion
        ? 0.35 + Math.random() * 0.18
        : 0.48 + Math.random() * 0.46;
      particles.push({
        angle,
        speed: this.reducedMotion
          ? baseReach * (0.25 + Math.random() * 0.3)
          : baseReach * (0.62 + Math.random() * 1.05),
        dist: 6 + Math.random() * 16,
        driftY: -(10 + Math.random() * 22),
        size:
          kind === 'star'
            ? 4.0 + Math.random() * 4.8
            : kind === 'streak'
              ? 2.0 + Math.random() * 2.2
              : 2.0 + Math.random() * 3.0,
        color: palette[Math.floor(Math.random() * palette.length)],
        kind,
        twinklePhase: Math.random() * Math.PI * 2,
        life: maxLife,
        maxLife,
        drag: this.reducedMotion ? 4.4 : 2.4 + Math.random() * 1.1,
      });
    }

    this.levelUpFlashFx = {
      timer: 0,
      maxDuration: this.reducedMotion ? 0.55 : 0.98,
      accentColor: accent,
      particles,
    };

    // World-space radiant light burst around the player so residual sparkles shimmer on resume
    const worldCount = this.reducedMotion ? 6 : 16;
    this.particles.push({
      x: this.px,
      y: this.py,
      vx: 0,
      vy: 0,
      size: 16,
      life: 0.42,
      maxLife: 0.42,
      color: '#FEF08A',
      shape: 'ring',
      growRate: 110,
      layer: 'air',
    });
    for (let i = 0; i < worldCount; i++) {
      const a = (i / worldCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 48 + Math.random() * 92;
      const life = 0.45 + Math.random() * 0.35;
      this.particles.push({
        x: this.px + Math.cos(a) * 6,
        y: this.py + Math.sin(a) * 6 - 4,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 22,
        size: 3.2 + Math.random() * 2.8,
        life,
        maxLife: life,
        color: palette[i % palette.length],
        shape: i % 2 === 0 ? 'star' : 'xp_spark',
        layer: 'air',
      });
    }
    if (this.particles.length > MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    }
  }

  private updateLevelUpLightFlash(dt: number): void {
    const fx = this.levelUpFlashFx;
    if (!fx) return;
    fx.timer += dt;
    for (const p of fx.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.speed *= Math.exp(-p.drag * dt);
      p.dist += p.speed * dt;
    }
    if (fx.timer >= fx.maxDuration) {
      this.levelUpFlashFx = null;
    }
  }

  private openNextBossReward(): void {
    const nextBoss = this.pendingBossRewards.shift();
    if (!nextBoss) return;

    const choices = this.rollBossAttributeChoices();
    if (choices.length === 0) {
      this.hp = Math.min(this.maxHp, this.hp + 50);
      this.coinsRun += 35;
      return;
    }

    this.state = 'BOSS_REWARD';
    this.clearScreenShake();
    this.joyPointerId = null;
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.keys.clear();
    soundEngine.playLevelUp();
    this.emitHud(true);
    this.callbacks.onBossRewardReady({
      bossName: nextBoss.bossName,
      bossDexId: nextBoss.bossDexId,
      bossPokeApiSpriteId: nextBoss.bossPokeApiSpriteId,
      bossIsShiny: nextBoss.bossIsShiny,
      bossIsMegaBoss: nextBoss.bossIsMegaBoss,
      bossType: nextBoss.bossType,
      bossCount: this.bossesDefeated,
      choices,
    });
  }

  private rollBossAttributeChoices(): BossAttributeChoice[] {
    const pool: BossAttributeChoice[] = [];
    for (const attr of BOSS_ATTRIBUTES) {
      const cur = this.bossAttrLevels[attr.id];
      if (cur < attr.maxLevel) {
        pool.push({
          id: attr.id,
          title: attr.statLabel,
          statLabel: attr.name,
          subtitle:
            cur === 0
              ? `Atributo de Chefe · Nv. 1 (${attr.bonusSummary(1)})`
              : `Atributo de Chefe · Nv. ${cur} → ${cur + 1} (${attr.bonusSummary(cur + 1)})`,
          description: attr.description,
          currentLevel: cur,
          nextLevel: cur + 1,
          accentColor: attr.accentColor,
          itemIcon: attr.itemIcon,
        });
      }
    }

    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 3);
  }

  private rollLevelUpChoices(): LevelUpChoice[] {
    const pool: LevelUpChoice[] = [];

    if (this.moveLevels.primary < 5) {
      const primaryUpgradeDesc =
        this.isMeleeStarter()
          ? `Maior alcance do corte, arco mais amplo, recarga menor e +7 de dano base em ${this.starter.signatureMoveName}.`
          : `Mais projéteis, recarga menor e +7 de dano base em ${this.starter.signatureMoveName}.`;
      pool.push({
        id: 'primary',
        kind: 'move',
        targetId: 'primary',
        title: this.starter.signatureMoveName,
        subtitle: `Golpe Principal · Nv. ${this.moveLevels.primary} → ${this.moveLevels.primary + 1}`,
        description: primaryUpgradeDesc,
        currentLevel: this.moveLevels.primary,
        nextLevel: this.moveLevels.primary + 1,
        accentColor: this.starter.typeColor,
        itemIcon: getTmIconForType(this.starter.pokemonType),
        typeTag: this.starter.pokemonType,
      });
    }

    for (const move of ACTIVE_MOVES) {
      if (move.exclusiveStarterId && move.exclusiveStarterId !== this.starter.id) {
        continue;
      }
      const cur = this.moveLevels[move.id];
      if (cur < move.maxLevel) {
        pool.push({
          id: move.id,
          kind: 'move',
          targetId: move.id,
          title: move.name,
          subtitle: cur === 0 ? 'Novo Golpe (TM) · Nv. 1' : `Golpe (TM) · Nv. ${cur} → ${cur + 1}`,
          description: move.description,
          currentLevel: cur,
          nextLevel: cur + 1,
          accentColor: move.accentColor,
          itemIcon: move.itemIcon,
          typeTag: move.pokemonType,
        });
      }
    }

    for (const relic of RELICS) {
      const cur = this.relicLevels[relic.id];
      if (cur < relic.maxLevel) {
        pool.push({
          id: relic.id,
          kind: 'relic',
          targetId: relic.id,
          title: relic.name,
          subtitle: cur === 0 ? 'Novo Item Tático · Nv. 1' : `Item Tático · Nv. ${cur} → ${cur + 1}`,
          description: relic.description,
          currentLevel: cur,
          nextLevel: cur + 1,
          accentColor: relic.accentColor,
          itemIcon: relic.itemIcon,
        });
      }
    }

    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 3);
  }

  private updateEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        const last = this.particles.length - 1;
        if (i !== last) this.particles[i] = this.particles[last];
        this.particles.pop();
        continue;
      }
      if (p.shape === 'ring') {
        p.size += dt * 165;
      } else if (p.shape !== 'bolt' && p.shape !== 'crit_star' && p.shape !== 'slash') {
        if (p.drag !== undefined) {
          const damp = Math.pow(p.drag, dt * 60);
          p.vx *= damp;
          p.vy *= damp;
        }
        if (p.gravity !== undefined) {
          p.vy += p.gravity * dt;
        }
        if (p.growRate !== undefined) {
          p.size = Math.max(1, p.size + p.growRate * dt);
        }
        if (p.spin !== undefined) {
          p.angle = (p.angle ?? 0) + p.spin * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
      const d = this.damageNumbers[i];
      d.life -= dt;
      d.y -= 34 * dt;
      if (d.life <= 0) {
        const last = this.damageNumbers.length - 1;
        if (i !== last) this.damageNumbers[i] = this.damageNumbers[last];
        this.damageNumbers.pop();
      }
    }

    for (let i = this.dashGhosts.length - 1; i >= 0; i--) {
      this.dashGhosts[i].alpha -= dt * 3.4;
      if (this.dashGhosts[i].alpha <= 0) this.dashGhosts.splice(i, 1);
    }

    if (this.superActivationFx) {
      const fx = this.superActivationFx;
      fx.timer -= dt;
      const damp = Math.pow(0.92, dt * 60);
      for (let i = fx.particles.length - 1; i >= 0; i--) {
        const sp = fx.particles[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          fx.particles.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (sp.kind !== 'streak') {
          sp.vx *= damp;
          sp.vy *= damp;
        }
        sp.angle += sp.spin * dt;
      }
      if (fx.timer <= 0) {
        this.superActivationFx = null;
      }
    }

    for (let i = this.meleeSlashes.length - 1; i >= 0; i--) {
      const s = this.meleeSlashes[i];
      s.life -= dt;
      // Keep the scythe slash tightly anchored to Scyther's body while lunging or moving
      s.x = this.px;
      s.y = this.py;
      if (s.life <= 0) this.meleeSlashes.splice(i, 1);
    }
  }

  private pushParticle(p: ParticleFx, priority = false): void {
    if (this.particles.length >= MAX_PARTICLES) {
      if (!priority) return;
      this.particles[Math.floor(Math.random() * this.particles.length)] = p;
      return;
    }
    this.particles.push(p);
  }

  private getCurrentVisualZoneName(): string {
    if (this.gameMode === 'arena' || this.gameMode === 'pvp') {
      return 'Arena da Clareira';
    }
    if (this.gameMode === 'story') {
      return this.getStoryChapter().mapName;
    }
    return getZoneForWave(this.wave).name;
  }

  private spawnFootstepDust(
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    scale = 1
  ): void {
    if (this.particles.length >= MAX_PARTICLES * 0.76) return;
    const palette = getZoneDustPalette(this.getCurrentVisualZoneName());
    const len = Math.hypot(dirX, dirY) || 1;
    const nx = dirX / len;
    const ny = dirY / len;
    // Alternate left / right foot offset perpendicular to movement
    this.walkStrideSign *= -1;
    const perpX = -ny * this.walkStrideSign * (4.5 * scale);
    const perpY = nx * this.walkStrideSign * (3.2 * scale);

    const puffCount = this.reducedMotion ? 1 : scale > 1.15 ? 3 : 2;
    for (let i = 0; i < puffCount; i++) {
      const jitter = (Math.random() - 0.5) * 0.7;
      const cosJ = Math.cos(jitter);
      const sinJ = Math.sin(jitter);
      const kickX = -(nx * cosJ - ny * sinJ);
      const kickY = -(nx * sinJ + ny * cosJ);
      const spd = (14 + Math.random() * 24) * scale;
      const life = 0.28 + Math.random() * 0.18;
      this.pushParticle({
        x: x + perpX - nx * (4 + i * 2) + (Math.random() - 0.5) * 4,
        y: y + perpY - ny * (2 + i * 1.5) + (Math.random() - 0.5) * 3,
        vx: kickX * spd,
        vy: kickY * spd - (5 + Math.random() * 7),
        drag: 0.88,
        growRate: 5.5 * scale,
        size: (2.6 + Math.random() * 1.8) * scale,
        life,
        maxLife: life,
        color: palette.colors[i % palette.colors.length],
        outline: palette.outline,
        shape: 'dust',
        layer: 'ground',
      });
    }

    // Subtle ember or stardust glint on volcanic/astral/storm ground
    if (palette.emberAccent && !this.reducedMotion && Math.random() < 0.32) {
      const life = 0.24 + Math.random() * 0.14;
      this.pushParticle({
        x: x + perpX,
        y: y + perpY - 2,
        vx: -nx * (18 + Math.random() * 24) + (Math.random() - 0.5) * 18,
        vy: -ny * (14 + Math.random() * 18) - 22,
        drag: 0.91,
        gravity: -18,
        size: 2.2 + Math.random() * 1.4,
        life,
        maxLife: life,
        color: palette.emberAccent,
        shape: 'spark',
        layer: 'air',
      });
    }
  }

  private spawnDashDustBurst(x: number, y: number, dashVx: number, dashVy: number): void {
    const palette = getZoneDustPalette(this.getCurrentVisualZoneName());
    const len = Math.hypot(dashVx, dashVy) || 1;
    const backX = -dashVx / len;
    const backY = -dashVy / len;
    const baseAngle = Math.atan2(backY, backX);

    const puffCount = this.reducedMotion ? 3 : 7;
    for (let i = 0; i < puffCount; i++) {
      const spread = (i / Math.max(1, puffCount - 1) - 0.5) * 1.45;
      const a = baseAngle + spread + (Math.random() - 0.5) * 0.2;
      const spd = 38 + Math.random() * 58;
      const life = 0.34 + Math.random() * 0.2;
      this.pushParticle(
        {
          x: x + Math.cos(a) * 6,
          y: y + 11 + Math.sin(a) * 4,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 8,
          drag: 0.87,
          growRate: 8.5,
          size: 3.4 + Math.random() * 2.4,
          life,
          maxLife: life,
          color: palette.colors[i % palette.colors.length],
          outline: palette.outline,
          shape: 'dust',
          layer: 'ground',
        },
        false
      );
    }

    const streakCount = this.reducedMotion ? 2 : 5;
    const streakColor = this.isShinyRun ? '#FDE047' : '#E0F2FE';
    for (let i = 0; i < streakCount; i++) {
      const spread = (Math.random() - 0.5) * 0.9;
      const a = baseAngle + spread;
      const spd = 120 + Math.random() * 110;
      const life = 0.16 + Math.random() * 0.1;
      this.pushParticle(
        {
          x: x + (Math.random() - 0.5) * 10,
          y: y + 2 + (Math.random() - 0.5) * 10,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          drag: 0.86,
          size: 2.6 + Math.random() * 1.6,
          life,
          maxLife: life,
          color: i === 0 ? '#FFFFFF' : streakColor,
          shape: 'spark_streak',
          layer: 'air',
        },
        false
      );
    }
  }

  private spawnDashTrailParticle(x: number, y: number, dashVx: number, dashVy: number): void {
    if (this.particles.length >= MAX_PARTICLES * 0.8) return;
    const palette = getZoneDustPalette(this.getCurrentVisualZoneName());
    const len = Math.hypot(dashVx, dashVy) || 1;
    const backX = -dashVx / len;
    const backY = -dashVy / len;

    const life = 0.24 + Math.random() * 0.14;
    this.pushParticle({
      x: x + backX * 8 + (Math.random() - 0.5) * 8,
      y: y + 11 + backY * 5 + (Math.random() - 0.5) * 5,
      vx: backX * (26 + Math.random() * 28),
      vy: backY * (26 + Math.random() * 28) - 6,
      drag: 0.88,
      growRate: 6.5,
      size: 3.1 + Math.random() * 1.8,
      life,
      maxLife: life,
      color: palette.colors[Math.floor(Math.random() * palette.colors.length)],
      outline: palette.outline,
      shape: 'dust',
      layer: 'ground',
    });

    if (!this.reducedMotion) {
      const sLife = 0.14 + Math.random() * 0.08;
      this.pushParticle({
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() - 0.5) * 12,
        vx: backX * (95 + Math.random() * 85),
        vy: backY * (95 + Math.random() * 85),
        drag: 0.86,
        size: 2.4 + Math.random() * 1.2,
        life: sLife,
        maxLife: sLife,
        color: this.isShinyRun ? '#FEF08A' : '#BAE6FD',
        shape: 'spark_streak',
        layer: 'air',
      });
    }
  }

  private spawnImpactSparks(
    x: number,
    y: number,
    knockVx: number,
    knockVy: number,
    hitColor: string,
    effTier: 'super' | 'weak' | 'neutral',
    isBoss: boolean
  ): void {
    const busy = this.particles.length > MAX_PARTICLES * 0.8;
    if (busy && effTier !== 'super') return;

    const baseCount =
      effTier === 'super' ? (isBoss ? 8 : 6) : effTier === 'weak' ? 2 : isBoss ? 5 : 3;
    const count = this.reducedMotion ? Math.max(1, Math.ceil(baseCount * 0.45)) : baseCount;
    const hasDir = Math.hypot(knockVx, knockVy) > 12;
    const baseAngle = hasDir ? Math.atan2(knockVy, knockVx) : Math.random() * Math.PI * 2;
    const spreadArc = hasDir ? 1.55 : Math.PI * 2;

    for (let i = 0; i < count; i++) {
      const a = baseAngle + (Math.random() - 0.5) * spreadArc;
      const spd = (effTier === 'super' ? 125 : 85) + Math.random() * (effTier === 'super' ? 125 : 85);
      const life = (effTier === 'super' ? 0.22 : 0.16) + Math.random() * 0.11;
      const col =
        effTier === 'super'
          ? i % 2 === 0
            ? '#FEF08A'
            : this.colorblindMode
              ? '#38BDF8'
              : '#FB923C'
          : i === 0
            ? '#FFFFFF'
            : hitColor;
      this.pushParticle(
        {
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 14,
          drag: 0.87,
          gravity: 165,
          size: effTier === 'super' ? 3.2 + Math.random() * 1.8 : 2.3 + Math.random() * 1.4,
          life,
          maxLife: life,
          color: col,
          shape: 'spark_streak',
          layer: 'air',
        },
        effTier === 'super'
      );
    }

    if (effTier === 'super' && !busy) {
      this.pushParticle({
        x,
        y,
        vx: 0,
        vy: 0,
        size: 10,
        life: 0.18,
        maxLife: 0.18,
        color: this.colorblindMode ? '#FACC15' : '#FDE047',
        shape: 'ring',
        layer: 'air',
      });
    }
  }

  private spawnKoBurst(
    x: number,
    y: number,
    color: string,
    isBoss: boolean,
    isMegaBoss: boolean
  ): void {
    const palette = getZoneDustPalette(this.getCurrentVisualZoneName());
    const dustCount = this.reducedMotion ? (isBoss ? 4 : 2) : isMegaBoss ? 12 : isBoss ? 8 : 4;
    for (let i = 0; i < dustCount; i++) {
      const a = (i / dustCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = (isBoss ? 55 : 32) + Math.random() * (isBoss ? 68 : 42);
      const life = (isBoss ? 0.46 : 0.34) + Math.random() * 0.2;
      this.pushParticle(
        {
          x: x + Math.cos(a) * 6,
          y: y + 6 + Math.sin(a) * 4,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 12,
          drag: 0.88,
          growRate: isBoss ? 11 : 7,
          size: (isBoss ? 5.2 : 3.6) + Math.random() * 2.2,
          life,
          maxLife: life,
          color: i % 2 === 0 ? palette.colors[0] : '#F8FAFC',
          outline: palette.outline,
          shape: 'dust',
          layer: 'ground',
        },
        isBoss
      );
    }

    const streakCount = this.reducedMotion ? (isBoss ? 5 : 3) : isMegaBoss ? 16 : isBoss ? 12 : 6;
    for (let i = 0; i < streakCount; i++) {
      const a = (i / streakCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = (isBoss ? 140 : 88) + Math.random() * (isBoss ? 140 : 95);
      const life = 0.24 + Math.random() * 0.18;
      this.pushParticle(
        {
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 18,
          drag: 0.88,
          gravity: 140,
          size: (isBoss ? 4.2 : 3.0) + Math.random() * 1.8,
          life,
          maxLife: life,
          color: i % 3 === 0 ? '#FFFFFF' : color,
          shape: i % 4 === 0 ? 'star' : 'spark_streak',
          layer: 'air',
        },
        isBoss
      );
    }
  }

  private spawnPlayerHitParticles(
    x: number,
    y: number,
    absorbedArmor: number,
    brokeArmor: boolean,
    remainingHpDmg: number,
    isSuperEff: boolean
  ): void {
    if (absorbedArmor > 0) {
      const shardCount = this.reducedMotion ? 3 : brokeArmor ? 10 : 6;
      for (let i = 0; i < shardCount; i++) {
        const a = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const spd = (brokeArmor ? 110 : 72) + Math.random() * 90;
        const life = 0.3 + Math.random() * 0.18;
        this.pushParticle(
          {
            x,
            y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 26,
            drag: 0.9,
            gravity: 210,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 14,
            size: brokeArmor ? 4.6 + Math.random() * 2.2 : 3.4 + Math.random() * 1.6,
            life,
            maxLife: life,
            color: i % 2 === 0 ? '#7DD3FC' : '#E2E8F0',
            shape: 'shard',
            layer: 'air',
          },
          true
        );
      }
    }

    if (remainingHpDmg > 0) {
      const count = this.reducedMotion ? 4 : isSuperEff ? 11 : 7;
      const hitPalette = this.colorblindMode
        ? isSuperEff
          ? ['#FEF08A', '#FACC15', '#FB923C']
          : ['#FB923C', '#FDBA74', '#FFFFFF']
        : isSuperEff
          ? ['#FFFFFF', '#FDA4AF', '#FB7185', '#FACC15']
          : ['#FCA5A5', '#F87171', '#FB923C'];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
        const spd = (isSuperEff ? 125 : 90) + Math.random() * 110;
        const life = 0.22 + Math.random() * 0.14;
        this.pushParticle(
          {
            x,
            y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 16,
            drag: 0.87,
            gravity: 190,
            size: (isSuperEff ? 3.8 : 3.0) + Math.random() * 1.6,
            life,
            maxLife: life,
            color: hitPalette[i % hitPalette.length],
            shape: 'spark_streak',
            layer: 'air',
          },
          true
        );
      }
    }
  }

  private spawnCritBurst(
    x: number,
    y: number,
    knockVx = 0,
    knockVy = 0,
    isSuperEff = false
  ): void {
    // Central 8-ray GBA golden starburst
    this.pushParticle(
      {
        x,
        y,
        vx: 0,
        vy: 0,
        size: isSuperEff ? 23 : 19,
        life: 0.25,
        maxLife: 0.25,
        color: '#FACC15',
        shape: 'crit_star',
        layer: 'air',
      },
      true
    );

    // Dual diagonal white-gold impact slashes
    const baseAngle = (Math.random() - 0.5) * 0.45;
    this.pushParticle(
      {
        x,
        y,
        vx: 0,
        vy: 0,
        size: isSuperEff ? 28 : 25,
        angle: baseAngle + 0.68,
        life: 0.19,
        maxLife: 0.19,
        color: '#FEF9C3',
        shape: 'slash',
        layer: 'air',
      },
      true
    );
    this.pushParticle(
      {
        x,
        y,
        vx: 0,
        vy: 0,
        size: isSuperEff ? 26 : 23,
        angle: baseAngle - 0.68,
        life: 0.19,
        maxLife: 0.19,
        color: '#FACC15',
        shape: 'slash',
        layer: 'air',
      },
      true
    );

    // Crisp golden shockwave ring
    this.pushParticle(
      {
        x,
        y,
        vx: 0,
        vy: 0,
        size: 12,
        life: 0.22,
        maxLife: 0.22,
        color: isSuperEff && this.colorblindMode ? '#38BDF8' : '#FACC15',
        shape: 'ring',
        layer: 'air',
      },
      true
    );

    // High-velocity directional metallic spark streaks with gravity arc
    const hasDir = Math.hypot(knockVx, knockVy) > 10;
    const impactAngle = hasDir ? Math.atan2(knockVy, knockVx) : 0;
    const streakCount = this.reducedMotion ? 5 : isSuperEff ? 14 : 10;
    const palette = this.colorblindMode
      ? ['#FFFFFF', '#FEF08A', '#FACC15', '#38BDF8']
      : isSuperEff
        ? ['#FFFFFF', '#FEF08A', '#FACC15', '#FB923C', '#38BDF8']
        : ['#FFFFFF', '#FEF08A', '#FACC15', '#FB923C'];

    for (let i = 0; i < streakCount; i++) {
      // Bias half the streaks along the impact cone and scatter the rest 360°
      const a =
        hasDir && i < Math.ceil(streakCount * 0.55)
          ? impactAngle + (Math.random() - 0.5) * 1.35
          : (i / streakCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = (isSuperEff ? 165 : 140) + Math.random() * 175;
      const life = 0.25 + Math.random() * 0.18;
      this.pushParticle(
        {
          x: x + (Math.random() - 0.5) * 4,
          y: y + (Math.random() - 0.5) * 4,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 24,
          drag: 0.87,
          gravity: 230,
          size: 3.4 + Math.random() * 2.4,
          life,
          maxLife: life,
          color: palette[i % palette.length],
          shape: i % 4 === 0 ? 'star' : 'spark_streak',
          layer: 'air',
        },
        true
      );
    }
  }

  private spawnStatusBurst(
    x: number,
    y: number,
    status: CombatStatusId,
    count = 6
  ): void {
    const n = this.reducedMotion ? Math.max(2, Math.ceil(count * 0.45)) : count;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      if (status === 'brn') {
        const spd = 35 + Math.random() * 65;
        const life = 0.36 + Math.random() * 0.2;
        this.pushParticle({
          x: x + Math.cos(a) * 6,
          y: y + Math.sin(a) * 6,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 45,
          drag: 0.92,
          gravity: -32,
          size: 6 + Math.random() * 3,
          life,
          maxLife: life,
          color: '#F97316',
          shape: 'flame',
        });
      } else if (status === 'par') {
        const spd = 65 + Math.random() * 90;
        const life = 0.18 + Math.random() * 0.12;
        this.pushParticle({
          x: x + Math.cos(a) * 8,
          y: y + Math.sin(a) * 8,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          drag: 0.88,
          size: 5.5 + Math.random() * 3,
          life,
          maxLife: life,
          color: '#FACC15',
          shape: 'zap',
        });
      } else if (status === 'frz') {
        const spd = 40 + Math.random() * 75;
        const life = 0.34 + Math.random() * 0.2;
        this.pushParticle({
          x: x + Math.cos(a) * 6,
          y: y + Math.sin(a) * 6,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 16,
          drag: 0.91,
          size: 5 + Math.random() * 2.5,
          life,
          maxLife: life,
          color: '#BAE6FD',
          shape: 'ice_shard',
        });
      } else if (status === 'slp') {
        const life = 0.58 + Math.random() * 0.22;
        this.pushParticle({
          x: x + Math.cos(a) * 8,
          y: y - 10 + Math.sin(a) * 5,
          vx: 8 + Math.random() * 14,
          vy: -26 - Math.random() * 20,
          drag: 0.96,
          size: 10 + Math.random() * 3,
          life,
          maxLife: life,
          color: '#E0E7FF',
          shape: 'zzz',
        });
      } else if (status === 'cnf') {
        const life = 0.54 + Math.random() * 0.22;
        this.pushParticle({
          x: x + Math.cos(a) * 9,
          y: y - 8 + Math.sin(a) * 6,
          vx: Math.cos(a) * (16 + Math.random() * 24),
          vy: -28 - Math.random() * 24,
          drag: 0.95,
          size: 10 + Math.random() * 3.5,
          life,
          maxLife: life,
          color: '#F472B6',
          shape: 'heart',
        });
      } else {
        const spd = 28 + Math.random() * 55;
        const life = 0.42 + Math.random() * 0.2;
        this.pushParticle({
          x: x + Math.cos(a) * 6,
          y: y + Math.sin(a) * 6,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 30,
          drag: 0.93,
          gravity: -18,
          size: 5.5 + Math.random() * 3,
          life,
          maxLife: life,
          color: '#A855F7',
          shape: 'bubble',
        });
      }
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    const n = this.reducedMotion ? Math.ceil(count * 0.4) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      this.pushParticle({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        drag: 0.92,
        size: 3 + Math.random() * 3,
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.47,
        color,
        shape: 'spark',
      });
    }
  }

  private spawnPickupCollectEffect(
    kind: 'xp' | 'coin',
    x: number,
    y: number,
    value: number
  ): void {
    const busy = this.particles.length > MAX_PARTICLES * 0.78;
    const fxX = x * 0.45 + this.px * 0.55;
    const fxY = y * 0.45 + this.py * 0.55;

    if (kind === 'xp') {
      // Expanding cyan/mint crystalline absorb pulse + rising XP sparks
      if (!busy) {
        this.pushParticle({
          x: fxX,
          y: fxY,
          vx: 0,
          vy: 0,
          size: value >= 18 ? 11 : 8,
          life: 0.22,
          maxLife: 0.22,
          color: '#38BDF8',
          shape: 'ring',
        });
      }
      const count = this.reducedMotion ? 3 : busy ? 3 : value >= 18 ? 8 : 5;
      const xpPalette = ['#E0F2FE', '#38BDF8', '#34D399', '#67E8F9'];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        const spd = 48 + Math.random() * 68;
        const life = 0.28 + Math.random() * 0.16;
        this.pushParticle({
          x: fxX + Math.cos(a) * 4,
          y: fxY + Math.sin(a) * 4,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 36,
          drag: 0.9,
          gravity: -42,
          size: 3.4 + Math.random() * 2.2,
          life,
          maxLife: life,
          color: xpPalette[i % xpPalette.length],
          shape: 'xp_spark',
        });
      }
    } else {
      // Golden shimmer ring + popping coin glint stars
      if (!busy) {
        this.pushParticle({
          x: fxX,
          y: fxY,
          vx: 0,
          vy: 0,
          size: 10,
          life: 0.24,
          maxLife: 0.24,
          color: '#FACC15',
          shape: 'ring',
        });
      }
      const count = this.reducedMotion ? 4 : busy ? 4 : 7;
      const coinPalette = ['#FFFFFF', '#FEF08A', '#FACC15', '#F59E0B'];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
        const spd = 60 + Math.random() * 78;
        const life = 0.32 + Math.random() * 0.16;
        this.pushParticle({
          x: fxX + Math.cos(a) * 4,
          y: fxY + Math.sin(a) * 4,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 52,
          drag: 0.91,
          gravity: 110,
          size: 3.8 + Math.random() * 2.4,
          life,
          maxLife: life,
          color: coinPalette[i % coinPalette.length],
          shape: 'coin_glint',
        });
      }
    }
  }

  private spawnRing(x: number, y: number, color: string, targetRadius: number): void {
    this.pushParticle(
      {
        x,
        y,
        vx: 0,
        vy: 0,
        size: Math.max(12, targetRadius * 0.35),
        life: 0.28,
        maxLife: 0.28,
        color,
        shape: 'ring',
      },
      true
    );
  }

  private addDamageNumber(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1
  ): void {
    const localizedText = translateGameText(text, this.language);
    if (this.damageNumbers.length >= MAX_DAMAGE_NUMBERS) {
      if (scale <= 1.0) return;
      // Replace the oldest expiring damage number for important crits/banners
      let oldestIdx = 0;
      let minLife = this.damageNumbers[0].life;
      for (let i = 1; i < this.damageNumbers.length; i++) {
        if (this.damageNumbers[i].life < minLife) {
          minLife = this.damageNumbers[i].life;
          oldestIdx = i;
        }
      }
      this.damageNumbers[oldestIdx] = {
        x,
        y,
        text: localizedText,
        color,
        life: 0.65,
        maxLife: 0.65,
        scale,
      };
      return;
    }
    this.damageNumbers.push({
      x,
      y,
      text: localizedText,
      color,
      life: 0.65,
      maxLife: 0.65,
      scale,
    });
  }

  private clearScreenShake(): void {
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
  }

  private triggerShake(intensity: number, duration: number): void {
    if (this.reducedMotion || this.state !== 'PLAYING') return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private triggerDamageScreenFeedback(
    hpDamage: number,
    isSuperEffective: boolean,
    isSubtle = false
  ): void {
    const ratio = Math.min(1, hpDamage / Math.max(1, this.maxHp * 0.32));
    const baseIntensity = isSubtle
      ? 0.42 + ratio * 0.25
      : isSuperEffective
        ? Math.min(1, 0.8 + ratio * 0.2)
        : Math.min(0.92, 0.56 + ratio * 0.36);
    const dur = isSubtle ? 0.22 : isSuperEffective ? 0.36 : 0.29;
    this.playerDamageFlashMax =
      this.playerDamageFlashTimer > 0 ? Math.max(this.playerDamageFlashMax, dur) : dur;
    this.playerDamageFlashTimer = Math.max(this.playerDamageFlashTimer, dur);
    this.playerDamageFlashIntensity = Math.max(this.playerDamageFlashIntensity, baseIntensity);

    const shakeAmp = isSubtle
      ? 2.8 + ratio * 2.0
      : isSuperEffective
        ? 8.8 + ratio * 2.2
        : 6.8 + ratio * 2.0;
    const shakeDur = isSubtle ? 0.12 : isSuperEffective ? 0.23 : 0.18;
    this.triggerShake(shakeAmp, shakeDur);
  }

  private finishRun(endReason: 'defeat' | 'victory' | 'extracted' = 'defeat'): void {
    if (this.state === 'GAME_OVER') return;
    this.state = 'GAME_OVER';
    this.clearScreenShake();
    this.playerDamageFlashTimer = 0;
    this.playerDamageFlashIntensity = 0;
    this.joyPointerId = null;
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.aimJoyPointerId = null;
    this.aimJoyVecX = 0;
    this.aimJoyVecY = 0;
    this.aimJoyMag = 0;
    this.isMouseFiring = false;
    this.keys.clear();
    this.waveTransition = null;
    this.levelUpFlashFx = null;
    this.activeStoryTerrainEffect = null;
    this.storyTerrainTickAccum = 0;
    this.storyTerrainVfxAccum = 0;
    this.storyTerrainCalloutCooldown = 0;
    this.storyTerrainEnemyTickAccum = 0;
    if (endReason === 'victory' || endReason === 'extracted') {
      soundEngine.playWaveClear();
    } else {
      soundEngine.playGameOver();
    }
    this.emitHud(true);

    const finalScore =
      this.gameMode === 'pvp'
        ? this.koCount * 250 + (this.pvpWon ? 600 : 150)
        : this.computeScore();
    const waveBonus =
      this.gameMode === 'pvp'
        ? (this.pvpWon ? 120 : 40) + this.koCount * 20
        : this.wave * 5 + Math.floor(this.koCount * 0.25);
    const victoryBonus = this.gameMode === 'pvp' ? 0 : endReason === 'victory' ? 500 : 0;
    const totalCoins = this.coinsRun + waveBonus + victoryBonus;

    const myPvpWins =
      this.gameMode === 'pvp' && this.coopPlayerId
        ? this.pvpRoundWins[this.coopPlayerId] ?? 0
        : undefined;
    const pvpWinnerName = this.pvpWinnerName;
    const pvpWon = this.pvpWon;
    const pvpTotalRounds = this.gameMode === 'pvp' ? this.pvpRound : undefined;

    if (this.coopRoom) {
      arenaCoopClient.clearActiveRoom();
    }
    this.clearCoopSession();

    const currentStoryChapter =
      this.gameMode === 'story' ? this.getStoryChapter() : null;
    const diffCfg = this.getActiveDifficultyConfig();
    this.callbacks.onRunOver({
      mode: this.gameMode,
      difficulty: diffCfg.id,
      scoreMultiplier: diffCfg.scoreMult,
      starterId: this.starter.id,
      isShiny: this.isShinyRun,
      pokemonType: this.starter.pokemonType,
      score: finalScore,
      wave:
        this.gameMode === 'pvp'
          ? pvpTotalRounds ?? 3
          : currentStoryChapter
            ? currentStoryChapter.chapterNumber
            : this.wave,
      koCount: this.koCount,
      level: this.level,
      durationSec: this.elapsedSec,
      coinsEarned: totalCoins,
      bossesDefeated: this.bossesDefeated,
      encounteredDexIds: Array.from(this.encounteredDex),
      endReason,
      pvpWinnerName,
      pvpWon,
      pvpRoundWins: myPvpWins,
      pvpTotalRounds,
      storyChapterReached: currentStoryChapter?.chapterNumber,
      storyMapName: currentStoryChapter?.mapName,
      storyCompleted: this.gameMode === 'story' && endReason === 'victory',
    });
  }

  private emitHud(force: boolean): void {
    if (!force && this.state !== 'PLAYING') return;
    const activeBosses: BossHudInfo[] = this.enemies
      .filter((e) => e.archetype.isBoss && e.hp > 0)
      .map((b) => ({
        id: b.id,
        name: b.archetype.name,
        dexId: b.archetype.dexId,
        pokeApiSpriteId: b.archetype.pokeApiSpriteId,
        isShiny: Boolean(b.archetype.isShiny),
        isMegaBoss: Boolean(b.archetype.isMegaBoss),
        pokemonType: b.archetype.pokemonType,
        accentColor: b.archetype.fallbackColor,
        hp: Math.max(0, Math.ceil(b.hp)),
        maxHp: b.maxHp,
        statuses: this.getEnemyStatuses(b),
      }));

    const buildSlots: ActiveBuildSlot[] = [
      {
        id: 'primary',
        name: this.starter.signatureMoveName,
        level: this.moveLevels.primary,
        accentColor: this.starter.typeColor,
        itemIcon: getTmIconForType(this.starter.pokemonType),
        kind: 'move',
      },
    ];
    for (const m of ACTIVE_MOVES) {
      if (this.moveLevels[m.id] > 0) {
        buildSlots.push({
          id: m.id,
          name: m.name,
          level: this.moveLevels[m.id],
          accentColor: m.accentColor,
          itemIcon: m.itemIcon,
          kind: 'move',
        });
      }
    }
    for (const r of RELICS) {
      if (this.relicLevels[r.id] > 0) {
        buildSlots.push({
          id: r.id,
          name: r.name,
          level: this.relicLevels[r.id],
          accentColor: r.accentColor,
          itemIcon: r.itemIcon,
          kind: 'relic',
        });
      }
    }

    const attributeSlots: ActiveAttributeSlot[] = [];
    if (this.gameMode === 'arena') {
      const currentCap = this.getArenaCurrentCap();
      for (const spec of ARENA_UPGRADES) {
        const lvl = this.arenaUpgradeLevels[spec.id] ?? 0;
        if (lvl > 0) {
          attributeSlots.push({
            id: spec.id,
            name: spec.name,
            statLabel: spec.name,
            level: lvl,
            maxLevel: currentCap,
            bonusText: `${spec.bonusSummary(lvl)} (${lvl}/${currentCap})`,
            accentColor: spec.accentColor,
            itemIcon: spec.itemIcon,
          });
        }
      }
    } else {
      for (const attr of BOSS_ATTRIBUTES) {
        const lvl = this.bossAttrLevels[attr.id];
        if (lvl > 0) {
          attributeSlots.push({
            id: attr.id,
            name: attr.name,
            statLabel: attr.statLabel,
            level: lvl,
            maxLevel: attr.maxLevel,
            bonusText: attr.bonusSummary(lvl),
            accentColor: attr.accentColor,
            itemIcon: attr.itemIcon,
          });
        }
      }
    }

    const superActiveRatio = this.getSuperActiveRatio();

    const pvpStandings =
      this.gameMode === 'pvp' && this.coopRoom
        ? [
            {
              id: this.coopPlayerId ?? 'local',
              name: this.progress.displayName,
              visualDexId: this.activeVisualDexId,
              visualPokeApiSpriteId: this.activePokeApiSpriteId,
              visualColor: this.activeVisualColor,
              isShiny: this.isShinyRun,
              roundWins: this.coopPlayerId ? this.pvpRoundWins[this.coopPlayerId] ?? 0 : 0,
              alive: !this.pvpEliminated,
              hp: Math.ceil(this.hp),
              maxHp: this.maxHp,
              isLocal: true,
            },
            ...Array.from(this.remotePlayers.values()).map((r) => ({
              id: r.id,
              name: r.name,
              visualDexId: r.visualDexId,
              visualPokeApiSpriteId: r.visualPokeApiSpriteId,
              visualColor: r.visualColor,
              isShiny: r.isShiny,
              roundWins: this.pvpRoundWins[r.id] ?? 0,
              alive: !r.downed,
              hp: Math.ceil(r.hp),
              maxHp: r.maxHp,
              isLocal: false,
            })),
          ].sort((a, b) => b.roundWins - a.roundWins)
        : undefined;

    const coopAllies: CoopHudAlly[] | undefined =
      this.coopRoom && this.gameMode !== 'pvp'
        ? Array.from(this.remotePlayers.values()).map((ally) => ({
            id: ally.id,
            name: ally.name,
            visualDexId: ally.visualDexId,
            visualPokeApiSpriteId: ally.visualPokeApiSpriteId,
            visualColor: ally.visualColor,
            isShiny: ally.isShiny,
            hp: Math.ceil(ally.hp),
            maxHp: ally.maxHp,
            downed: ally.downed,
            reviveProgress: ally.reviveProgress,
            isHost: ally.isHost,
          }))
        : undefined;

    const effStarterForHud = this.getEffectiveStarter();
    const storyChapter = this.gameMode === 'story' ? this.getStoryChapter() : null;
    const storyInfo: StoryHudInfo | undefined = storyChapter
      ? {
          chapterNumber: storyChapter.chapterNumber,
          totalChapters: STORY_CHAPTERS.length,
          chapterTitle: storyChapter.title,
          mapName: storyChapter.mapName,
          accentColor: storyChapter.accentColor,
          phase: this.storyPhase,
          objectiveText:
            this.storyPhase === 'find_pokeball'
              ? 'Encontre a Pokébola Perdida na Trilha'
              : this.storyPhase === 'combat'
                ? `Derrote os inimigos (${Math.min(this.storyKillsInChapter, storyChapter.killsToSpawnBoss)}/${storyChapter.killsToSpawnBoss})`
                : this.storyPhase === 'boss'
                  ? `Derrote o Chefe do Capítulo`
                  : this.storyPhase === 'portal'
                    ? 'Entre no Portal Dimensional'
                    : 'Modo História Concluído!',
          killsCurrent: Math.min(this.storyKillsInChapter, storyChapter.killsToSpawnBoss),
          killsTarget: storyChapter.killsToSpawnBoss,
          partnerChosen: this.storyPartnerChosen,
        }
      : undefined;

    this.callbacks.onHudUpdate({
      mode: this.gameMode,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      armorHp: Math.ceil(this.playerArmorHp),
      armorMaxHp: this.playerArmorMaxHp,
      dittoTransformName:
        this.starter.id === 'ditto' && this.dittoTransformId ? effStarterForHud.name : undefined,
      dittoTransformRemaining:
        this.starter.id === 'ditto' && this.dittoTransformId && this.dittoTransformTimer > 0
          ? this.dittoTransformTimer
          : undefined,
      xp: this.xp,
      xpToNext: this.xpToNext,
      level: this.level,
      score: this.computeScore(),
      difficulty: this.getActiveDifficultyConfig().id,
      scoreMultiplier: this.getActiveDifficultyConfig().scoreMult,
      wave:
        this.gameMode === 'pvp'
          ? this.pvpRound
          : storyChapter
            ? storyChapter.chapterNumber
            : this.wave,
      waveProgress:
        this.gameMode === 'pvp'
          ? Math.min(1, this.pvpRound / Math.max(1, this.pvpMaxRounds))
          : storyChapter
            ? this.storyPhase === 'find_pokeball'
              ? 0.25
              : this.storyPhase === 'combat'
                ? Math.min(1, this.storyKillsInChapter / Math.max(1, storyChapter.killsToSpawnBoss))
                : 1
            : this.gameMode === 'arena'
              ? Math.min(1, this.arenaWaveKilled / Math.max(1, this.arenaWaveTarget))
              : Math.min(1, this.waveTimer / WAVE_DURATION_SEC),
      arenaEnemiesRemaining:
        this.gameMode === 'arena'
          ? Math.max(0, this.arenaWaveTarget - this.arenaWaveKilled)
          : undefined,
      arenaWaveTotal: this.gameMode === 'arena' ? this.arenaWaveTarget : undefined,
      arenaEvolutionStage:
        this.gameMode === 'arena' ? this.arenaEvolutionStage : undefined,
      arenaAttributeCap:
        this.gameMode === 'arena' ? this.getArenaCurrentCap() : undefined,
      activeDisplayName: this.activeDisplayName || this.starter.name,
      visualDexId: this.activeVisualDexId,
      visualPokeApiSpriteId: this.activePokeApiSpriteId,
      visualColor: this.activeVisualColor,
      zoneName:
        this.gameMode === 'pvp'
          ? `PvP Arena Aberta · Rodada ${this.pvpRound}/${this.pvpMaxRounds}`
          : storyChapter
            ? storyChapter.mapName
            : this.gameMode === 'arena'
              ? this.coopRoom
                ? `Arena Co-op (${this.coopPlayerCount}J)`
                : 'Arena da Clareira'
              : getZoneForWave(this.wave).name,
      koCount: this.koCount,
      coinsRun: this.coinsRun,
      elapsedSec: this.elapsedSec,
      dashCooldownRatio:
        this.dashCooldown <= 0 ? 1 : Math.max(0, 1 - this.dashCooldown / this.dashMaxCooldown),
      dashReady:
        this.dashCooldown <= 0 &&
        !this.coopDowned &&
        !this.pvpEliminated &&
        !this.isPvpIntermission(),
      superCharge: Math.min(100, Math.floor(this.superCharge)),
      superReady:
        this.superCharge >= 100 &&
        superActiveRatio <= 0 &&
        !this.coopDowned &&
        !this.pvpEliminated &&
        !this.isPvpIntermission(),
      superActiveRatio,
      playerStatuses: this.getActivePlayerStatusIds(),
      bosses: activeBosses,
      buildSlots,
      attributeSlots,
      spriteStatsLoaded: spriteCollab.getLoadedCount(),
      coopRoomCode: this.coopRoom?.code,
      coopPlayerCount: this.coopRoom ? this.coopPlayerCount : undefined,
      coopIsDowned:
        this.coopRoom && this.gameMode !== 'pvp' ? this.coopDowned : undefined,
      coopWaitingUpgradeCount: this.coopWaitingWaveAdvance
        ? Math.max(1, this.coopWaitingUpgradeCount)
        : undefined,
      coopAllies,
      pvpAmmo: this.gameMode === 'pvp' ? this.pvpAmmo : undefined,
      pvpMaxAmmo: this.gameMode === 'pvp' ? this.pvpMaxAmmo : undefined,
      pvpRound: this.gameMode === 'pvp' ? this.pvpRound : undefined,
      pvpMaxRounds: this.gameMode === 'pvp' ? this.pvpMaxRounds : undefined,
      pvpEliminated: this.gameMode === 'pvp' ? this.pvpEliminated : undefined,
      pvpIntermissionText:
        this.gameMode === 'pvp' ? this.pvpIntermissionText : undefined,
      pvpStandings,
      story: storyInfo,
      storyTerrainBadge:
        this.gameMode === 'story' && this.activeStoryTerrainEffect
          ? {
              text: this.activeStoryTerrainEffect.hudBadge,
              tone: this.activeStoryTerrainEffect.hudTone,
            }
          : undefined,
      skillTreePoints: this.gameMode === 'skill_tree' ? this.skillTreePoints : undefined,
      skillTreeUnlockedCount:
        this.gameMode === 'skill_tree'
          ? countUnlockedSkillTreeRanks(this.skillTreeRanks)
          : undefined,
      specialStatusBadge: this.computeSpecialStatusBadge(),
    });
  }

  private computeSpecialStatusBadge(): string | undefined {
    const id = this.getEffectiveStarter().id;
    if (this.gyaradosFormTimer > 0) {
      return `Gyarados! ${Math.ceil(this.gyaradosFormTimer)}s`;
    }
    if (id === 'magikarp') {
      return `Fúria Evolutiva ${this.magikarpSuperCount}/3`;
    }
    if (id === 'annihilape') {
      return `Raiva: ${Math.round(this.annihilapeRage)}%`;
    }
    if (this.mimikyuFuryTimer > 0) {
      return `Fúria +50% (${Math.ceil(this.mimikyuFuryTimer)}s)`;
    }
    if (this.mimikyuDisguiseActive) {
      return 'Disfarce Ativo';
    }
    if (this.weavileStealthTimer > 0) {
      return `Invisível ${Math.ceil(this.weavileStealthTimer)}s`;
    }
    if (this.volcaronaDanceStacks > 0) {
      return `Dança ×${this.volcaronaDanceStacks}`;
    }
    if (id === 'kingambit' && this.kingambitFallenBonus > 0) {
      return `General +${this.kingambitFallenBonus * 15}%`;
    }
    if (this.caterpieCocoonTimer > 0) {
      return `Casulo ${Math.ceil(this.caterpieCocoonTimer)}s`;
    }
    if (this.snorlaxSleepTimer > 0) {
      return `Descanso ${Math.ceil(this.snorlaxSleepTimer)}s`;
    }
    return undefined;
  }

  // ==================== RENDERING ====================

  private render(): void {
    const ctx = this.ctx;
    const w = this.viewWidth;
    const h = this.viewHeight;

    if (this.state === 'TITLE_MENU') {
      if (!this.titleBackdropRendered) {
        ctx.save();
        ctx.scale(this.dpr, this.dpr);
        ctx.fillStyle = '#0D181A';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
        this.titleBackdropRendered = true;
      }
      return;
    }

    this.titleBackdropRendered = false;

    const zone = getZoneForWave(this.wave);
    let sx = 0;
    let sy = 0;
    if (this.state === 'PLAYING' && this.shakeTimer > 0) {
      const decay = Math.min(1, this.shakeTimer * 5);
      sx = (Math.random() - 0.5) * this.shakeIntensity * 2 * decay;
      sy = (Math.random() - 0.5) * this.shakeIntensity * 2 * decay;
    }

    const activeCamX = this.camX;
    const activeCamY = this.camY;
    const zoom = this.cameraZoom;
    const worldW = w / zoom;
    const worldH = h / zoom;
    const wCtx = ctx;

    wCtx.save();
    wCtx.scale(this.dpr, this.dpr);

    wCtx.fillStyle = zone.grout;
    wCtx.fillRect(0, 0, w, h);

    wCtx.save();
    wCtx.translate(w * 0.5 + sx, h * 0.5 + sy);
    wCtx.scale(zoom, zoom);
    wCtx.translate(-activeCamX, -activeCamY);

    const isOpenArena = this.gameMode === 'arena' || this.gameMode === 'pvp';
    const zoneName = isOpenArena
      ? 'Arena da Clareira'
      : this.gameMode === 'story'
        ? this.getStoryChapter().mapName
        : getZoneForWave(this.wave).name;

    if (isOpenArena) {
      drawArenaClearingFloor(
        wCtx,
        this.worldHalf,
        activeCamX,
        activeCamY,
        worldW,
        worldH,
        this.ambientTime,
        this.reducedMotion
      );
    } else {
      drawForestPlainFloor(
        wCtx,
        this.worldHalf,
        activeCamX,
        activeCamY,
        worldW,
        worldH,
        zoneName,
        this.ambientTime,
        this.reducedMotion
      );
    }
    drawDenseForestPerimeter(
      wCtx,
      this.worldHalf,
      activeCamX,
      activeCamY,
      worldW,
      worldH,
      zoneName,
      this.ambientTime,
      this.reducedMotion,
      'back',
      isOpenArena
    );
    drawObstacleShadows(
      wCtx,
      this.obstacles,
      activeCamX,
      activeCamY,
      worldW,
      worldH,
      this.ambientTime,
      this.reducedMotion
    );
    if (
      this.gameMode === 'dungeon' ||
      this.gameMode === 'skill_tree' ||
      this.gameMode === 'story'
    ) {
      this.drawMistLayer(wCtx, 'ground', activeCamX, activeCamY, worldW, worldH, zoneName);
    }

    const visHalfW = worldW * 0.5 + 110;
    const visHalfH = worldH * 0.5 + 120;
    const visMinX = activeCamX - visHalfW;
    const visMaxX = activeCamX + visHalfW;
    const visMinY = activeCamY - visHalfH;
    const visMaxY = activeCamY + visHalfH;

    this.drawArenaHazards(wCtx);

    for (const m of this.meteors) {
      if (
        m.x + m.radius < visMinX ||
        m.x - m.radius > visMaxX ||
        m.y + m.radius < visMinY ||
        m.y - m.radius > visMaxY
      ) {
        continue;
      }
      const progress = 1 - m.delay / m.maxDelay;
      drawGbaMeteor(wCtx, m.x, m.y, m.radius, progress, this.ambientTime);
    }
    for (const ally of this.remotePlayers.values()) {
      for (const rm of ally.meteors) {
        const progress = 1 - rm.delay / Math.max(0.01, rm.maxDelay);
        drawGbaMeteor(wCtx, rm.x, rm.y, rm.radius, progress, this.ambientTime);
      }
    }

    for (const eff of this.activeSupers) {
      drawSuperEffectGround(wCtx, eff, this.px, this.py, this.ambientTime);
    }
    for (const bs of this.bossSupers) {
      const owner = this.enemies.find((en) => en.id === bs.ownerId);
      const bx = owner ? owner.x : bs.fallbackX;
      const by = owner ? owner.y : bs.fallbackY;
      if (bs.telegraphDelay && bs.telegraphDelay > 0 && bs.effect.kind === 'arceus_elemental_beam') {
        const frac = 1 - bs.telegraphDelay / Math.max(0.01, bs.telegraphMaxDelay ?? 0.5);
        wCtx.save();
        wCtx.strokeStyle = bs.telegraphColor ?? '#FDE047';
        wCtx.globalAlpha = 0.28 + frac * 0.55;
        wCtx.lineWidth = bs.effect.halfWidth * (0.45 + frac * 0.55);
        wCtx.lineCap = 'round';
        wCtx.beginPath();
        wCtx.moveTo(bs.effect.originX, bs.effect.originY);
        wCtx.lineTo(bs.effect.endX, bs.effect.endY);
        wCtx.stroke();
        wCtx.strokeStyle = '#FFFFFF';
        wCtx.globalAlpha = 0.5 + frac * 0.45;
        wCtx.lineWidth = 3;
        wCtx.setLineDash([12, 8]);
        wCtx.beginPath();
        wCtx.moveTo(bs.effect.originX, bs.effect.originY);
        wCtx.lineTo(bs.effect.endX, bs.effect.endY);
        wCtx.stroke();
        wCtx.setLineDash([]);
        wCtx.restore();
      } else {
        drawSuperEffectGround(wCtx, bs.effect, bx, by, this.ambientTime);
      }
    }
    for (const ally of this.remotePlayers.values()) {
      if (this.gameMode === 'pvp' && ally.downed) continue;
      for (const eff of ally.activeSupers) {
        drawSuperEffectGround(wCtx, eff, ally.x, ally.y, this.ambientTime);
      }
    }

    // Close-range melee cleave zone indicator when playing Scyther or Ceruledge
    if (
      this.state === 'PLAYING' &&
      this.isMeleeStarter() &&
      !this.isPlayerShadowDiving() &&
      !this.pvpEliminated &&
      (this.mouseAimActive || (this.touchMode && this.aimJoyPointerId !== null))
    ) {
      const { range, halfArc } = this.getMeleeGeometry(this.moveLevels.primary);
      const isSwinging = this.isMouseFiring || this.aimJoyPointerId !== null;
      const effSt = this.getEffectiveStarter();
      const coneColor =
        effSt.id === 'aegislash'
          ? this.isShinyRun
            ? '#F43F5E'
            : '#EAB308'
          : effSt.id === 'sandile'
            ? this.isShinyRun
              ? '#FACC15'
              : '#D97706'
            : effSt.id === 'ceruledge'
              ? this.isShinyRun
                ? '#F43F5E'
                : '#A855F7'
              : effSt.id === 'scyther'
                ? this.isShinyRun
                  ? '#FCA5A5'
                  : '#A3E635'
                : effSt.typeColor;
      drawGbaMeleeAimCone(
        wCtx,
        this.px,
        this.py,
        this.aimAngle,
        range,
        halfArc,
        coneColor,
        isSwinging
      );
    }

    if (this.gameMode === 'story') {
      if (this.storyPokeballPos) {
        this.drawStoryLostPokeball(wCtx, this.storyPokeballPos.x, this.storyPokeballPos.y);
      }
      if (this.storyPortalPos) {
        this.drawStoryDimensionalPortal(wCtx, this.storyPortalPos.x, this.storyPortalPos.y);
      }
    }

    this.drawPickups(wCtx, visMinX, visMaxX, visMinY, visMaxY);
    this.drawParticles(wCtx, visMinX, visMaxX, visMinY, visMaxY, 'ground');

    for (const g of this.dashGhosts) {
      wCtx.save();
      wCtx.globalAlpha = g.alpha * 0.55;
      spriteCollab.drawSprite(
        wCtx,
        this.activeVisualDexId,
        g.x,
        g.y,
        g.dirRow,
        this.walkAnimTime,
        2.0,
        this.activeVisualColor,
        15,
        true,
        this.isShinyRun,
        this.activePokeApiSpriteId
      );
      wCtx.restore();
    }

    // Zero-closure Y-sorted render queue with strict viewport culling
    const rq = this.renderQueue;
    rq.length = 0;
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (
        Math.abs(obs.x - activeCamX) > visHalfW + obs.cullRadius ||
        Math.abs(obs.y - activeCamY) > visHalfH + obs.cullRadius
      ) {
        continue;
      }
      rq.push({ kind: 0, y: obs.sortY, obs });
    }
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.pvpPlayerId) continue;
      const pad = e.archetype.isBoss ? 110 : 60;
      if (
        e.x + pad < visMinX ||
        e.x - pad > visMaxX ||
        e.y + pad < visMinY ||
        e.y - pad > visMaxY
      ) {
        continue;
      }
      rq.push({ kind: 1, y: e.y, enemy: e });
    }
    for (const ally of this.remotePlayers.values()) {
      rq.push({ kind: 2, y: ally.y, ally });
    }
    if (!this.pvpEliminated) {
      rq.push({ kind: 3, y: this.py });
    }
    rq.sort((a, b) => a.y - b.y);
    for (let i = 0; i < rq.length; i++) {
      const item = rq[i];
      if (item.kind === 0 && item.obs) {
        drawMapObstacle(
          wCtx,
          item.obs,
          zoneName,
          this.ambientTime,
          this.px,
          this.py,
          this.reducedMotion
        );
      } else if (item.kind === 1 && item.enemy) {
        this.drawEnemy(wCtx, item.enemy);
      } else if (item.kind === 2 && item.ally) {
        this.drawRemoteAlly(wCtx, item.ally);
      } else {
        this.drawPlayer(wCtx);
      }
    }

    // Classic GBA spectral purple/magenta orbiting Will-O-Wisp flames (local + remote players)
    if (this.moveLevels.will_o_wisp > 0) {
      const lvl = this.moveLevels.will_o_wisp;
      const count = 1 + lvl;
      const orbitR = 72 + lvl * 8;
      for (let i = 0; i < count; i++) {
        const a = this.wispAngle + (i * Math.PI * 2) / count;
        const wx = this.px + Math.cos(a) * orbitR;
        const wy = this.py + Math.sin(a) * orbitR;
        drawGbaWillOWisp(wCtx, wx, wy, this.ambientTime, i);
      }
    }
    for (const ally of this.remotePlayers.values()) {
      if (!ally.wisp || ally.downed) continue;
      for (let i = 0; i < ally.wisp.count; i++) {
        const a = ally.wisp.angle + (i * Math.PI * 2) / ally.wisp.count;
        const wx = ally.x + Math.cos(a) * ally.wisp.orbitR;
        const wy = ally.y + Math.sin(a) * ally.wisp.orbitR;
        drawGbaWillOWisp(wCtx, wx, wy, this.ambientTime, i);
      }
    }

    const lungeFrac =
      this.meleeLungeTimer > 0 && this.meleeLungeMax > 0
        ? Math.sin((1 - this.meleeLungeTimer / this.meleeLungeMax) * Math.PI)
        : 0;
    const lungeOffX = Math.cos(this.meleeLungeAngle) * this.meleeLungeDist * lungeFrac;
    const lungeOffY = Math.sin(this.meleeLungeAngle) * this.meleeLungeDist * lungeFrac;

    for (const slash of this.meleeSlashes) {
      const progress = 1 - slash.life / slash.maxLife;
      const sx = slash.isRemote ? slash.x : slash.x + lungeOffX * 0.6;
      const sy = slash.isRemote ? slash.y : slash.y + lungeOffY * 0.6;
      drawGbaMeleeSlash(
        wCtx,
        sx,
        sy,
        slash.angle,
        slash.range,
        slash.halfArc,
        slash.sweepDir,
        slash.isCross,
        progress,
        slash.isShiny ?? this.isShinyRun,
        slash.style ?? 'scyther'
      );
    }

    this.drawProjectiles(wCtx, visMinX, visMaxX, visMinY, visMaxY);
    this.drawEnemyProjectiles(wCtx, visMinX, visMaxX, visMinY, visMaxY);
    this.drawParticles(wCtx, visMinX, visMaxX, visMinY, visMaxY, 'air');
    for (const eff of this.activeSupers) {
      drawSuperEffectOver(wCtx, eff, this.px, this.py, this.ambientTime);
    }
    for (const bs of this.bossSupers) {
      if (bs.telegraphDelay && bs.telegraphDelay > 0) continue;
      const owner = this.enemies.find((en) => en.id === bs.ownerId);
      const bx = owner ? owner.x : bs.fallbackX;
      const by = owner ? owner.y : bs.fallbackY;
      drawSuperEffectOver(wCtx, bs.effect, bx, by, this.ambientTime);
    }
    for (const ally of this.remotePlayers.values()) {
      if (this.gameMode === 'pvp' && ally.downed) continue;
      for (const eff of ally.activeSupers) {
        drawSuperEffectOver(wCtx, eff, ally.x, ally.y, this.ambientTime);
      }
    }
    if (
      this.gameMode === 'dungeon' ||
      this.gameMode === 'skill_tree' ||
      this.gameMode === 'story'
    ) {
      this.drawMistLayer(wCtx, 'canopy', activeCamX, activeCamY, worldW, worldH, zoneName);
    }

    // Southern dense forest canopy wall drawn over bottom border for 3/4 GBA depth
    drawDenseForestPerimeter(
      wCtx,
      this.worldHalf,
      activeCamX,
      activeCamY,
      worldW,
      worldH,
      zoneName,
      this.ambientTime,
      this.reducedMotion,
      'front',
      isOpenArena
    );

    wCtx.restore();

    // Global zone-reactive weather & atmosphere (dynamic fog, fine rain, snow, embers, sand gusts, aurora)
    this.globalEnv.render(wCtx, w, h, this.reducedMotion);

    // Cached radial vignette gradient (only rebuilt on resize)
    if (!this.vignetteCacheGrad || this.vignetteCacheW !== w || this.vignetteCacheH !== h) {
      const vig = wCtx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.34,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(6, 12, 14, 0.42)');
      this.vignetteCacheGrad = vig;
      this.vignetteCacheW = w;
      this.vignetteCacheH = h;
    }
    wCtx.fillStyle = this.vignetteCacheGrad;
    wCtx.fillRect(0, 0, w, h);

    if (this.state === 'PLAYING') {
      this.drawPlayerDamageFeedback(wCtx, w, h);
    }

    wCtx.save();
    wCtx.translate(w * 0.5 + sx, h * 0.5 + sy);
    wCtx.scale(zoom, zoom);
    wCtx.translate(-activeCamX, -activeCamY);
    this.drawDamageNumbers(wCtx, visMinX, visMaxX, visMinY, visMaxY);
    wCtx.restore();

    if (this.gameMode === 'story' && this.state === 'PLAYING') {
      const target = this.storyPokeballPos ?? this.storyPortalPos;
      if (target) {
        this.drawStoryWayfinderBeacon(
          wCtx,
          w,
          h,
          activeCamX,
          activeCamY,
          zoom,
          target.x,
          target.y,
          this.storyPokeballPos ? 'Pokébola Perdida' : 'Portal Dimensional',
          this.storyPokeballPos ? '#FACC15' : '#C084FC'
        );
      }
    }

    if (this.superActivationFx && this.state === 'PLAYING') {
      this.drawSuperActivationOverlay(wCtx, w, h, activeCamX, activeCamY, zoom);
    }

    if (this.waveTransition && this.state === 'PLAYING') {
      this.drawWaveTransitionOverlay(wCtx, w, h);
    }

    if (this.levelUpFlashFx && this.state !== 'GAME_OVER') {
      this.drawLevelUpLightFlash(wCtx, w, h);
    }

    if (this.state === 'PLAYING') {
      if (this.touchMode) {
        this.drawMobileDualJoysticks(wCtx, w, h);
      } else if (this.mouseAimActive && this.mouseInsideCanvas) {
        this.drawAimReticle(wCtx);
      }
    }

    wCtx.restore();
  }

  private drawWaveTransitionOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ): void {
    const wt = this.waveTransition;
    if (!wt) return;

    const rawProgress =
      wt.phase === 'fade_out'
        ? Math.min(1, Math.max(0, wt.timer / Math.max(0.01, wt.fadeOutDur)))
        : 1 - Math.min(1, Math.max(0, wt.timer / Math.max(0.01, wt.fadeInDur)));

    // Smoothstep cubic easing for silky fade out / fade in
    const eased = rawProgress * rawProgress * (3 - 2 * rawProgress);
    const alpha = eased * wt.peakAlpha;
    if (alpha <= 0.004) return;

    ctx.save();
    // Deep zone-matched base fade veil
    ctx.globalAlpha = alpha;
    ctx.fillStyle = wt.groutColor;
    ctx.fillRect(0, 0, w, h);

    // Subtle atmospheric radial rim glow in the upcoming zone's accent hue
    const cx = w * 0.5;
    const cy = h * 0.5;
    const outerR = Math.max(w, h) * 0.72;
    const innerR = Math.min(w, h) * (wt.zoneChanged ? 0.14 : 0.24);
    const rimGrad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    rimGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    rimGrad.addColorStop(1, wt.accentColor);
    ctx.globalAlpha = alpha * (wt.zoneChanged ? 0.3 : 0.18);
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  private drawLevelUpLightFlash(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ): void {
    const fx = this.levelUpFlashFx;
    if (!fx) return;

    const elapsed = fx.timer;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const minDim = Math.min(w, h);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Centered golden-white radiant flash bloom
    const flashDur = this.reducedMotion ? 0.46 : 0.54;
    if (elapsed < flashDur) {
      const ft = elapsed / flashDur;
      const rise = Math.min(1, elapsed / 0.065);
      const decay = Math.pow(1 - ft, 1.85);
      const strength = rise * decay * (this.reducedMotion ? 0.35 : 0.68);
      const bloomR = Math.max(200, minDim * (0.46 + ft * 0.32));

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, bloomR);
      grad.addColorStop(0, `rgba(255, 255, 255, ${(strength * 0.96).toFixed(3)})`);
      grad.addColorStop(0.24, `rgba(254, 249, 195, ${(strength * 0.72).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(250, 204, 21, ${(strength * 0.34).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Expanding luminous halo ring from screen center
    const ringDur = this.reducedMotion ? 0.42 : 0.62;
    if (elapsed < ringDur) {
      const pt = elapsed / ringDur;
      const easeOut = 1 - Math.pow(1 - pt, 3);
      const ringR = 12 + easeOut * minDim * (this.reducedMotion ? 0.34 : 0.54);
      const ringAlpha = Math.pow(1 - pt, 1.55) * (this.reducedMotion ? 0.4 : 0.8);
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(254, 249, 195, ${ringAlpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, (1 - pt) * 6.5);
      ctx.stroke();
    }

    // Radiating light particles centered on screen
    for (const p of fx.particles) {
      if (p.life <= 0) continue;
      const lifeRatio = Math.max(0, p.life / p.maxLife);
      const age = p.maxLife - p.life;
      const twinkle = this.reducedMotion
        ? 0.85
        : 0.68 + 0.32 * Math.sin(elapsed * 14 + p.twinklePhase);
      const alpha = Math.min(1, age / 0.05) * Math.pow(lifeRatio, 1.15) * twinkle;
      const px = cx + Math.cos(p.angle) * p.dist;
      const py = cy + Math.sin(p.angle) * p.dist + p.driftY * age;

      ctx.globalAlpha = Math.min(1, alpha);
      if (p.kind === 'star') {
        const outerR = p.size * (0.55 + 0.45 * lifeRatio);
        const innerR = outerR * 0.32;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(elapsed * 2 + p.twinklePhase);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const a = (i * Math.PI) / 4;
          const sx = Math.cos(a) * r;
          const sy = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'streak') {
        const tailLen = Math.max(5, Math.min(24, p.speed * 0.06));
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, p.size * lifeRatio);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px - Math.cos(p.angle) * tailLen, py - Math.sin(p.angle) * tailLen);
        ctx.lineTo(px, py);
        ctx.stroke();
      } else {
        const r = p.size * (0.5 + 0.5 * lifeRatio);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawPlayerDamageFeedback(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ): void {
    const hpRatio = this.maxHp > 0 ? this.hp / this.maxHp : 1;
    const showLowHpPulse =
      this.hp > 0 && hpRatio <= 0.28 && !this.coopDowned && !this.pvpEliminated;
    const hasHitFlash = this.playerDamageFlashTimer > 0 && this.playerDamageFlashIntensity > 0;
    if (!hasHitFlash && !showLowHpPulse) return;

    const maxRadius = Math.max(w, h) * 0.74;
    const innerRadius = Math.min(w, h) * 0.28;

    ctx.save();

    // Persistent perimeter pulse when critically low on HP (amber-orange + dashed yellow cue in colorblind mode)
    if (showLowHpPulse) {
      const dangerSeverity = Math.min(1, Math.max(0, (0.28 - hpRatio) / 0.28));
      const pulse = this.reducedMotion
        ? 0.55
        : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(this.ambientTime * 5.4));
      const lowAlpha = (0.14 + dangerSeverity * 0.2) * pulse;
      const lowGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        innerRadius * 1.05,
        w * 0.5,
        h * 0.5,
        maxRadius
      );
      if (this.colorblindMode) {
        lowGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
        lowGrad.addColorStop(0.65, 'rgba(249, 115, 22, 0)');
        lowGrad.addColorStop(1, `rgba(249, 115, 22, ${(lowAlpha * 1.12).toFixed(3)})`);
      } else {
        lowGrad.addColorStop(0, 'rgba(185, 28, 28, 0)');
        lowGrad.addColorStop(0.65, 'rgba(185, 28, 28, 0)');
        lowGrad.addColorStop(1, `rgba(220, 38, 38, ${lowAlpha.toFixed(3)})`);
      }
      ctx.fillStyle = lowGrad;
      ctx.fillRect(0, 0, w, h);

      if (this.colorblindMode) {
        ctx.strokeStyle = `rgba(254, 240, 138, ${(lowAlpha * 1.45).toFixed(3)})`;
        ctx.lineWidth = Math.max(3, Math.min(6, Math.min(w, h) * 0.008));
        ctx.setLineDash([14, 10]);
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.setLineDash([]);
      }
    }

    // Immediate flash + edge vignette on taking damage
    if (hasHitFlash) {
      const t = Math.min(
        1,
        Math.max(0, this.playerDamageFlashTimer / Math.max(0.01, this.playerDamageFlashMax))
      );
      const ease = t * t;
      const motionScale = this.reducedMotion ? 0.72 : 1;
      const strength = ease * this.playerDamageFlashIntensity * motionScale;

      // Subtle full-screen tint
      ctx.fillStyle = this.colorblindMode
        ? `rgba(249, 115, 22, ${(strength * 0.17).toFixed(3)})`
        : `rgba(220, 38, 38, ${(strength * 0.16).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);

      // Strong edge vignette framing danger
      const hitGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        innerRadius,
        w * 0.5,
        h * 0.5,
        maxRadius
      );
      if (this.colorblindMode) {
        hitGrad.addColorStop(0, 'rgba(251, 146, 60, 0)');
        hitGrad.addColorStop(0.55, `rgba(249, 115, 22, ${(strength * 0.14).toFixed(3)})`);
        hitGrad.addColorStop(1, `rgba(234, 88, 12, ${(strength * 0.64).toFixed(3)})`);
      } else {
        hitGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        hitGrad.addColorStop(0.55, `rgba(220, 38, 38, ${(strength * 0.12).toFixed(3)})`);
        hitGrad.addColorStop(1, `rgba(185, 28, 28, ${(strength * 0.58).toFixed(3)})`);
      }
      ctx.fillStyle = hitGrad;
      ctx.fillRect(0, 0, w, h);

      // Crisp inner alert edge glow (bold dashed yellow-white frame in colorblind mode)
      if (this.colorblindMode) {
        ctx.strokeStyle = `rgba(254, 240, 138, ${(strength * 0.82).toFixed(3)})`;
        ctx.lineWidth = Math.max(4, Math.min(9, Math.min(w, h) * 0.014));
        ctx.setLineDash([16, 10]);
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = `rgba(248, 113, 113, ${(strength * 0.45).toFixed(3)})`;
        ctx.lineWidth = Math.max(3, Math.min(8, Math.min(w, h) * 0.012));
        ctx.strokeRect(2, 2, w - 4, h - 4);
      }
    }

    ctx.restore();
  }

  private triggerSuperActivationFx(
    moveName: string,
    pokemonName: string,
    primaryColor: string,
    accentColor: string,
    dexId: string,
    pokeApiSpriteId: number | undefined,
    fallbackColor: string,
    isShiny: boolean
  ): void {
    // World-space elemental eruption around the player
    this.spawnRing(this.px, this.py, primaryColor, 118);
    this.spawnRing(this.px, this.py, '#FFFFFF', 74);
    this.spawnBurst(this.px, this.py, primaryColor, this.reducedMotion ? 10 : 22);
    this.spawnBurst(this.px, this.py, '#FFFFFF', this.reducedMotion ? 6 : 12);

    const w = Math.max(320, this.viewWidth);
    const h = Math.max(240, this.viewHeight);
    const originScreenX = (this.px - this.camX) * this.cameraZoom + w * 0.5;
    const originScreenY = (this.py - this.camY) * this.cameraZoom + h * 0.5;

    const particles: SuperActivationScreenParticle[] = [];
    const burstCount = this.reducedMotion ? 14 : 36;
    for (let i = 0; i < burstCount; i++) {
      const a = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.28;
      const speed = (220 + Math.random() * 540) * (this.reducedMotion ? 0.55 : 1);
      const maxLife = 0.52 + Math.random() * 0.42;
      const roll = Math.random();
      particles.push({
        x: originScreenX + Math.cos(a) * (10 + Math.random() * 20),
        y: originScreenY + Math.sin(a) * (10 + Math.random() * 20),
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        size: roll > 0.65 ? 6 + Math.random() * 6 : 3.5 + Math.random() * 4.5,
        color: roll > 0.72 ? '#FFFFFF' : roll > 0.45 ? accentColor : primaryColor,
        alpha: 0.95,
        life: maxLife,
        maxLife,
        kind: roll > 0.58 ? 'star' : 'spark',
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 9,
      });
    }

    // Diagonal high-speed streaks sweeping across the viewport
    const streakCount = this.reducedMotion ? 0 : 18;
    for (let i = 0; i < streakCount; i++) {
      const maxLife = 0.34 + Math.random() * 0.36;
      const fromLeft = i % 2 === 0;
      const speed = 1150 + Math.random() * 850;
      particles.push({
        x: fromLeft ? -40 - Math.random() * 140 : w + 40 + Math.random() * 140,
        y: Math.random() * h,
        vx: (fromLeft ? 1 : -1) * speed,
        vy: (Math.random() - 0.5) * 140,
        size: 38 + Math.random() * 68,
        color: i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? accentColor : primaryColor,
        alpha: 0.65 + Math.random() * 0.3,
        life: maxLife,
        maxLife,
        kind: 'streak',
        angle: 0,
        spin: 0,
      });
    }

    const speedLines: SuperActivationOverlayState['speedLines'] = [];
    if (!this.reducedMotion) {
      const lineCount = 26;
      for (let i = 0; i < lineCount; i++) {
        speedLines.push({
          angle: (Math.PI * 2 * i) / lineCount + (Math.random() - 0.5) * 0.08,
          lengthFrac: 0.22 + Math.random() * 0.2,
          width: 1.8 + Math.random() * 3.4,
          offset: Math.random() * 0.14,
          alpha: 0.32 + Math.random() * 0.48,
        });
      }
    }

    const duration = this.reducedMotion ? 0.72 : 0.96;
    this.superActivationFx = {
      timer: duration,
      maxTimer: duration,
      moveName,
      pokemonName,
      primaryColor,
      accentColor,
      dexId,
      pokeApiSpriteId,
      fallbackColor,
      isShiny,
      originWorldX: this.px,
      originWorldY: this.py,
      particles,
      speedLines,
    };
  }

  private drawSuperActivationOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    camX: number,
    camY: number,
    zoom: number
  ): void {
    const fx = this.superActivationFx;
    if (!fx || fx.timer <= 0) return;

    const progress = Math.min(1, Math.max(0, 1 - fx.timer / Math.max(0.01, fx.maxTimer)));
    const fadeOut = progress > 0.68 ? Math.max(0, 1 - (progress - 0.68) / 0.32) : 1;
    const screenPx = (fx.originWorldX - camX) * zoom + w * 0.5;
    const screenPy = (fx.originWorldY - camY) * zoom + h * 0.5;
    const maxDiag = Math.hypot(w, h);

    ctx.save();

    // 1. Brief full-screen radial elemental flash at activation moment
    if (progress < 0.34) {
      const flashAlpha = (1 - progress / 0.34) * (this.reducedMotion ? 0.2 : 0.34);
      const flashGrad = ctx.createRadialGradient(
        screenPx,
        screenPy,
        24,
        screenPx,
        screenPy,
        maxDiag * 0.72
      );
      flashGrad.addColorStop(0, '#FFFFFF');
      flashGrad.addColorStop(0.28, fx.primaryColor);
      flashGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = flashAlpha;
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Full-screen elemental edge aura framing the viewport
    const edgeAlpha = (progress < 0.2 ? progress / 0.2 : fadeOut) * 0.42;
    const edgeGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.32,
      w * 0.5,
      h * 0.5,
      maxDiag * 0.56
    );
    edgeGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeGrad.addColorStop(0.72, 'rgba(0, 0, 0, 0)');
    edgeGrad.addColorStop(1, fx.primaryColor);
    ctx.globalAlpha = edgeAlpha;
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, w, h);

    // 3. Radial anime speed-lines pulsing along screen perimeter
    if (!this.reducedMotion && fx.speedLines.length > 0 && progress < 0.76) {
      const lineFade = progress < 0.14 ? progress / 0.14 : Math.max(0, 1 - (progress - 0.14) / 0.62);
      const outerR = maxDiag * 0.62;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      for (const sl of fx.speedLines) {
        const innerR = outerR * (1 - sl.lengthFrac - sl.offset + progress * 0.12);
        const cos = Math.cos(sl.angle);
        const sin = Math.sin(sl.angle);
        ctx.strokeStyle = sl.width > 3.6 ? '#FFFFFF' : fx.primaryColor;
        ctx.globalAlpha = sl.alpha * lineFade * 0.72;
        ctx.lineWidth = sl.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cos * outerR, sin * outerR);
        ctx.lineTo(cos * Math.max(80, innerR), sin * Math.max(80, innerR));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Twin expanding full-screen shockwave rings from player's screen position
    if (progress < 0.66) {
      const waveT = progress / 0.66;
      const easeOut = 1 - Math.pow(1 - waveT, 3);
      const ringRadius = 26 + easeOut * maxDiag * 0.58;
      ctx.save();
      ctx.strokeStyle = fx.primaryColor;
      ctx.globalAlpha = (1 - waveT) * 0.75;
      ctx.lineWidth = Math.max(2, 10 * (1 - waveT));
      ctx.beginPath();
      ctx.arc(screenPx, screenPy, ringRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = (1 - waveT) * 0.62;
      ctx.lineWidth = Math.max(1.5, 4.5 * (1 - waveT));
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.arc(screenPx, screenPy, ringRadius * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 5. Screen-space elemental particle burst & streaks
    for (const sp of fx.particles) {
      const lifeRatio = Math.max(0, sp.life / Math.max(0.01, sp.maxLife));
      ctx.save();
      ctx.globalAlpha = sp.alpha * Math.min(1, lifeRatio * 1.4);
      if (sp.kind === 'streak') {
        const dir = sp.vx >= 0 ? 1 : -1;
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - dir * sp.size, sp.y - sp.vy * 0.03);
        ctx.stroke();
      } else if (sp.kind === 'star') {
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.angle);
        const s = sp.size * (0.45 + lifeRatio * 0.65);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.32, -s * 0.32);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.32, s * 0.32);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.32, s * 0.32);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.32, -s * 0.32);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (0.4 + lifeRatio * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Snappy Pokémon Super Cut-in Banner across upper-mid viewport (never blocks player center)
    const isCompact = w < 620;
    const enterT = Math.min(1, progress / 0.16);
    const enterEase = 1 - Math.pow(1 - enterT, 3);
    const exitSlide = progress > 0.72 ? Math.pow((progress - 0.72) / 0.28, 2) * 140 : 0;
    const slideOffsetX = (1 - enterEase) * -180 + exitSlide;

    const bannerH = isCompact ? 54 : 66;
    const bannerY = Math.max(76, Math.min(h * 0.2, 148));
    const bannerW = Math.min(w - 28, isCompact ? 340 : 470);
    const bannerX = (w - bannerW) * 0.5 + slideOffsetX;
    const skew = isCompact ? 14 : 20;

    ctx.save();
    ctx.globalAlpha = Math.min(1, enterEase * 1.15) * fadeOut;

    // Skewed dark obsidian ribbon with elemental glow border
    ctx.beginPath();
    ctx.moveTo(bannerX + skew, bannerY);
    ctx.lineTo(bannerX + bannerW, bannerY);
    ctx.lineTo(bannerX + bannerW - skew, bannerY + bannerH);
    ctx.lineTo(bannerX, bannerY + bannerH);
    ctx.closePath();

    const ribbonGrad = ctx.createLinearGradient(bannerX, bannerY, bannerX + bannerW, bannerY + bannerH);
    ribbonGrad.addColorStop(0, 'rgba(9, 14, 24, 0.94)');
    ribbonGrad.addColorStop(0.58, 'rgba(15, 23, 42, 0.9)');
    ribbonGrad.addColorStop(1, 'rgba(9, 14, 24, 0.78)');
    ctx.fillStyle = ribbonGrad;
    ctx.fill();

    // Inner elemental energy sweep highlight
    ctx.save();
    ctx.clip();
    const sweepX = bannerX - 80 + (bannerW + 220) * Math.min(1, progress * 1.65);
    const sweepGrad = ctx.createLinearGradient(sweepX - 55, bannerY, sweepX + 55, bannerY + bannerH);
    sweepGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sweepGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.26)');
    sweepGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(bannerX, bannerY, bannerW, bannerH);

    // Subtle colored left accent bar
    ctx.fillStyle = fx.primaryColor;
    ctx.globalAlpha *= 0.26;
    ctx.fillRect(bannerX, bannerY, isCompact ? 76 : 94, bannerH);
    ctx.restore();

    // Crisp outer elemental border
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = fx.primaryColor;
    ctx.stroke();

    // Top-right crisp white highlight line
    ctx.beginPath();
    ctx.moveTo(bannerX + skew + 12, bannerY + 2);
    ctx.lineTo(bannerX + bannerW - 10, bannerY + 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pokémon sprite emblem inside left badge
    const spriteX = bannerX + (isCompact ? 42 : 52);
    const spriteY = bannerY + bannerH * 0.5 + 4;
    ctx.save();
    ctx.fillStyle = fx.primaryColor;
    ctx.globalAlpha *= 0.28;
    ctx.beginPath();
    ctx.arc(spriteX, bannerY + bannerH * 0.5, isCompact ? 20 : 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    spriteCollab.drawSprite(
      ctx,
      fx.dexId,
      spriteX,
      spriteY,
      0,
      this.ambientTime,
      isCompact ? 1.55 : 1.9,
      fx.fallbackColor,
      14,
      false,
      fx.isShiny,
      fx.pokeApiSpriteId
    );

    // Eyebrow & Super move title
    const textX = bannerX + (isCompact ? 78 : 96);
    const maxTextW = bannerW - (isCompact ? 100 : 122);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${isCompact ? 10 : 11}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = fx.primaryColor;
    ctx.fillText(
      `SUPER ATIVADO · ${fx.pokemonName.toUpperCase()}`,
      textX,
      bannerY + (isCompact ? 17 : 20),
      maxTextW
    );

    ctx.font = `900 ${isCompact ? 16 : 21}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
    ctx.fillText(fx.moveName, textX + 1.5, bannerY + (isCompact ? 37 : 44.5), maxTextW);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(fx.moveName, textX, bannerY + (isCompact ? 35.5 : 43), maxTextW);

    ctx.restore();
    ctx.restore();
  }

  private drawStoryLostPokeball(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number
  ): void {
    const t = this.ambientTime;
    const bob = this.reducedMotion ? 0 : Math.sin(t * 3.4) * 5;
    const pulse = this.reducedMotion ? 0.65 : 0.5 + 0.5 * Math.sin(t * 3.2);

    ctx.save();
    ctx.translate(x, y);

    // Radiant golden aura rings on the ground
    const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 56 + pulse * 10);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    grad.addColorStop(0.55, 'rgba(250, 204, 21, 0.28)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 56 + pulse * 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(254, 240, 138, ${(0.55 + pulse * 0.4).toFixed(3)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 30 + pulse * 12, 0, Math.PI * 2);
    ctx.stroke();

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Classic GBA Pokéball bobbing above the shrine
    ctx.translate(0, bob - 4);
    const r = 16;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Red top half
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#EF4444';
    ctx.fill();

    // Specular highlight on red dome
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-5, -6, 4.5, 2.5, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Center band & dark outline
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.fillRect(-r, -2.5, r * 2, 5);

    // Center button glowing subtly
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#111827';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = pulse > 0.55 ? '#FEF08A' : '#FFFFFF';
    ctx.fill();

    // Floating golden "!" beacon above Pokéball
    ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0B1416';
    ctx.fillText('POKÉBOLA PERDIDA', 0, -25);
    ctx.fillStyle = '#FEF08A';
    ctx.fillText('POKÉBOLA PERDIDA', 0, -26.5);

    ctx.restore();
  }

  private drawStoryDimensionalPortal(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number
  ): void {
    const t = this.ambientTime;
    const pulse = this.reducedMotion ? 0.6 : 0.5 + 0.5 * Math.sin(t * 3.8);

    ctx.save();
    ctx.translate(x, y);

    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 64 + pulse * 10);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    glow.addColorStop(0.35, 'rgba(192, 132, 252, 0.72)');
    glow.addColorStop(0.7, 'rgba(99, 102, 241, 0.34)');
    glow.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 64 + pulse * 10, 0, Math.PI * 2);
    ctx.fill();

    // Swirling arcane rings
    ctx.save();
    ctx.rotate(this.reducedMotion ? 0 : t * 2.1);
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.rotate(this.reducedMotion ? 0 : -t * 3.2);
    ctx.strokeStyle = '#E9D5FF';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0B1416';
    ctx.fillText('PRÓXIMO MAPA', 0, -45);
    ctx.fillStyle = '#FDE047';
    ctx.fillText('PRÓXIMO MAPA', 0, -46.5);

    ctx.restore();
  }

  private drawStoryWayfinderBeacon(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    camX: number,
    camY: number,
    zoom: number,
    targetX: number,
    targetY: number,
    label: string,
    accent: string
  ): void {
    const sx = (targetX - camX) * zoom + viewW * 0.5;
    const sy = (targetY - camY) * zoom + viewH * 0.5;
    const margin = 64;
    if (sx > margin && sx < viewW - margin && sy > margin + 40 && sy < viewH - margin) {
      return; // Already clearly visible on screen
    }

    const angle = Math.atan2(sy - viewH * 0.5, sx - viewW * 0.5);
    const halfW = viewW * 0.5 - 52;
    const halfH = viewH * 0.5 - 82;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const scaleX = Math.abs(cos) > 0.001 ? halfW / Math.abs(cos) : 9999;
    const scaleY = Math.abs(sin) > 0.001 ? halfH / Math.abs(sin) : 9999;
    const dist = Math.min(scaleX, scaleY);
    const bx = viewW * 0.5 + cos * dist;
    const by = viewH * 0.5 + sin * dist;

    ctx.save();
    ctx.translate(bx, by);

    // Arrow pointing toward target
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#0B1416';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0B1416';
    ctx.fillText(label, 0, 22);
    ctx.fillStyle = accent;
    ctx.fillText(label, 0, 21);

    ctx.restore();
  }

  private drawArenaHazards(ctx: CanvasRenderingContext2D): void {
    if (this.arenaHazards.length === 0) return;

    for (const h of this.arenaHazards) {
      const progress = Math.min(1, Math.max(0, 1 - h.timer / Math.max(0.01, h.maxTimer)));
      const pulse = 0.72 + Math.sin(this.ambientTime * 18) * 0.28;

      if (h.kind === 'zone_slam') {
        ctx.save();
        ctx.fillStyle = h.color;
        ctx.globalAlpha = 0.14 + progress * 0.16;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();

        // Inner charging circle expanding toward outer warning rim
        ctx.globalAlpha = 0.25 + progress * 0.35;
        ctx.beginPath();
        ctx.arc(h.x, h.y, Math.max(4, h.radius * progress), 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.88 * pulse;
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (h.kind === 'laser_line') {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.angle);

        ctx.fillStyle = h.color;
        ctx.globalAlpha = 0.16 + progress * 0.18;
        ctx.fillRect(0, -h.width * 0.5, h.length, h.width);

        // Inner filling beam showing exact moment of strike
        const coreH = Math.max(3, h.width * progress);
        ctx.globalAlpha = 0.34 + progress * 0.38;
        ctx.fillRect(0, -coreH * 0.5, h.length, coreH);

        ctx.globalAlpha = 0.9 * pulse;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(0, -h.width * 0.5, h.length, h.width);
        ctx.restore();
      } else if (h.kind === 'cross_nova') {
        const arms = Math.max(2, h.arms);
        for (let k = 0; k < arms; k++) {
          const armAngle = h.angle + (k * Math.PI * 2) / arms;
          ctx.save();
          ctx.translate(h.x, h.y);
          ctx.rotate(armAngle);

          ctx.fillStyle = h.color;
          ctx.globalAlpha = 0.14 + progress * 0.18;
          ctx.fillRect(0, -h.width * 0.5, h.length, h.width);

          const coreH = Math.max(3, h.width * progress);
          ctx.globalAlpha = 0.3 + progress * 0.38;
          ctx.fillRect(0, -coreH * 0.5, h.length, coreH);

          ctx.globalAlpha = 0.85 * pulse;
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 2;
          ctx.strokeRect(0, -h.width * 0.5, h.length, h.width);
          ctx.restore();
        }
      }
    }
  }

  private drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    ctx.fillStyle = 'rgba(5, 10, 12, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    // Draw ground patches (Salamence fire, Baxcalibur ice, Wooper mud puddles)
    for (const gp of this.groundPatches) {
      const t = Math.max(0, gp.life / Math.max(0.01, gp.maxLife));
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 1.4) * 0.6;
      ctx.fillStyle =
        gp.kind === 'fire'
          ? '#EA580C'
          : gp.kind === 'ice'
            ? '#38BDF8'
            : '#78350F';
      ctx.beginPath();
      ctx.arc(gp.x, gp.y, gp.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle under-foot elemental ring when standing on an interactive Story Mode terrain
    if (this.gameMode === 'story' && this.activeStoryTerrainEffect) {
      const eff = this.activeStoryTerrainEffect;
      const pulse = this.reducedMotion ? 0.6 : 0.5 + 0.5 * Math.sin(this.ambientTime * 6.4);
      const ringColor =
        eff.hudTone === 'danger'
          ? '#FB7185'
          : eff.hudTone === 'boost'
            ? '#34D399'
            : eff.accentColor;
      ctx.save();
      ctx.strokeStyle = ringColor;
      ctx.globalAlpha = eff.hudTone === 'danger' ? 0.55 + pulse * 0.35 : 0.38 + pulse * 0.25;
      ctx.lineWidth = eff.hudTone === 'danger' ? 2.6 : 2.0;
      ctx.beginPath();
      ctx.ellipse(this.px, this.py + 12, 20 + pulse * 3, 11 + pulse * 1.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // While submerged/vanished (Gengar Shadow Dive, Garchomp Burrow, Giratina Distortion World)
    if (this.isPlayerShadowDiving() || this.garchompBurrowTimer > 0 || this.giratinaVanishTimer > 0) {
      if (this.garchompBurrowTimer > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(180, 83, 9, 0.72)';
        ctx.beginPath();
        ctx.ellipse(this.px, this.py + 8, 22, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3B82F6';
        ctx.beginPath();
        ctx.moveTo(this.px, this.py - 12);
        ctx.lineTo(this.px - 9, this.py + 6);
        ctx.lineTo(this.px + 9, this.py + 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      const barW = 34;
      const hpRatio = Math.max(0, Math.min(1, this.hp / this.maxHp));
      ctx.fillStyle = 'rgba(8, 15, 18, 0.8)';
      ctx.fillRect(this.px - barW / 2, this.py + 24, barW, 4.5);
      ctx.fillStyle = this.getHpBarColor(hpRatio);
      ctx.fillRect(this.px - barW / 2 + 0.5, this.py + 24.5, (barW - 1) * hpRatio, 3.5);
      return;
    }

    const activeSwoop = this.getActiveRookideeSwoop();
    if (activeSwoop) {
      const progress = Math.max(
        0,
        Math.min(1, 1 - activeSwoop.timer / Math.max(0.01, activeSwoop.maxTimer))
      );
      const arcHeight = Math.sin(progress * Math.PI);
      const liftY = arcHeight * 112;
      const scale = 2.0 + arcHeight * 0.46;
      spriteCollab.drawSprite(
        ctx,
        this.activeVisualDexId,
        this.px,
        this.py - liftY,
        this.dirRow,
        this.walkAnimTime,
        scale,
        this.activeVisualColor,
        15,
        false,
        this.isShinyRun,
        this.activePokeApiSpriteId
      );
      return;
    }

    const blinkSkip =
      this.hurtInvuln > 0 &&
      this.dashActiveTimer <= 0 &&
      Math.floor(this.elapsedSec * 18) % 2 === 0;

    const spriteLungeFrac =
      this.meleeLungeTimer > 0 && this.meleeLungeMax > 0
        ? Math.sin((1 - this.meleeLungeTimer / this.meleeLungeMax) * Math.PI)
        : 0;
    const drawPx = this.px + Math.cos(this.meleeLungeAngle) * this.meleeLungeDist * spriteLungeFrac;
    const drawPy = this.py + Math.sin(this.meleeLungeAngle) * this.meleeLungeDist * spriteLungeFrac;

    const drewPlayerShadow = spriteCollab.drawSpriteShadow(
      ctx,
      this.activeVisualDexId,
      drawPx,
      drawPy + 16,
      this.dirRow,
      this.walkAnimTime,
      2.0,
      this.isShinyRun,
      this.activePokeApiSpriteId
    );
    if (!drewPlayerShadow) {
      this.drawShadow(ctx, this.px, this.py + 14, 15);
    }

    // Mega Evolution prismatic ground ring / Gigantamax crimson ring (normal explorer size!)
    if (this.activeSkinCategory === 'mega') {
      const spin = this.ambientTime * 2.4;
      ctx.save();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.72)';
      ctx.beginPath();
      ctx.ellipse(this.px, this.py + 14, 21, 10.5, 0, spin, spin + Math.PI * 0.85);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
      ctx.beginPath();
      ctx.ellipse(this.px, this.py + 14, 21, 10.5, 0, spin + Math.PI, spin + Math.PI * 1.85);
      ctx.stroke();

      if (!this.reducedMotion) {
        const sparkX = this.px + Math.cos(spin * 1.5) * 19;
        const sparkY = this.py + 14 + Math.sin(spin * 1.5) * 9.5;
        ctx.fillStyle = '#F5D0FE';
        ctx.fillRect(Math.round(sparkX - 1.5), Math.round(sparkY - 1.5), 3, 3);
      }
      ctx.restore();
    } else if (this.activeSkinCategory === 'gigantamax') {
      const pulse = Math.sin(this.ambientTime * 4.5) * 1.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(this.px, this.py + 14, 21 + pulse, 10.5 + pulse * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(251, 113, 133, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(this.px, this.py + 14, 25 - pulse * 0.5, 12.5 - pulse * 0.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = this.isShinyRun ? '#FDE047' : this.starter.typeColor;
    ctx.globalAlpha = this.isShinyRun ? 0.72 : 0.45;
    ctx.lineWidth = this.isShinyRun ? 2.5 : 2;
    ctx.beginPath();
    ctx.ellipse(this.px, this.py + 14, 18, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // World-space Brawl Stars Aim Corridor when dragging Mobile Right Attack Joystick (ranged Pokémon only)
    if (
      !this.isMeleeStarter() &&
      this.touchMode &&
      this.aimJoyPointerId !== null &&
      this.aimJoyMag > 0.14
    ) {
      const guideLen = 148;
      const halfWStart = 8;
      const halfWEnd = 16;
      ctx.save();
      ctx.translate(this.px, this.py);
      ctx.rotate(this.aimAngle);

      const grad = ctx.createLinearGradient(18, 0, guideLen, 0);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
      grad.addColorStop(0.7, 'rgba(251, 113, 133, 0.20)');
      grad.addColorStop(1, 'rgba(251, 113, 133, 0.04)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(18, -halfWStart);
      ctx.lineTo(guideLen, -halfWEnd);
      ctx.lineTo(guideLen + 12, 0);
      ctx.lineTo(guideLen, halfWEnd);
      ctx.lineTo(18, halfWStart);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.58)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(guideLen + 4, 0);
      ctx.stroke();
      ctx.setLineDash([]);

      // Crisp tip chevron
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(guideLen - 4, -8);
      ctx.lineTo(guideLen + 7, 0);
      ctx.lineTo(guideLen - 4, 8);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle directional aim chevron around explorer (Desktop Mouse OR Mobile Attack Stick)
    if (this.mouseAimActive || (this.touchMode && this.aimJoyPointerId !== null)) {
      const isFiring = this.mouseAimActive
        ? this.isMouseFiring
        : this.aimJoyPointerId !== null;
      const aimDist = 26 + this.aimRecoil * 3;
      const tipX = this.px + Math.cos(this.aimAngle) * (aimDist + 6);
      const tipY = this.py + Math.sin(this.aimAngle) * (aimDist + 6);
      const leftX = this.px + Math.cos(this.aimAngle - 0.24) * aimDist;
      const leftY = this.py + Math.sin(this.aimAngle - 0.24) * aimDist;
      const rightX = this.px + Math.cos(this.aimAngle + 0.24) * aimDist;
      const rightY = this.py + Math.sin(this.aimAngle + 0.24) * aimDist;

      ctx.save();
      ctx.strokeStyle = isFiring
        ? '#FEF08A'
        : this.isShinyRun
          ? '#FDE047'
          : this.starter.typeColor;
      ctx.globalAlpha = isFiring ? 0.95 : 0.65;
      ctx.lineWidth = isFiring ? 2.6 : 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(leftX, leftY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(rightX, rightY);
      ctx.stroke();
      ctx.restore();
    }

    if (!blinkSkip) {
      const renderDexId =
        this.gyaradosFormTimer > 0 ? '0130' : this.activeVisualDexId;
      const renderPokeId =
        this.gyaradosFormTimer > 0 ? 130 : this.activePokeApiSpriteId;
      const renderScale = this.gyaradosFormTimer > 0 ? 2.45 : 2.0;
      const prevAlpha = ctx.globalAlpha;
      if (this.weavileStealthTimer > 0 || this.dragapultBarrageTimer > 0) {
        ctx.globalAlpha = 0.38;
      }
      spriteCollab.drawSprite(
        ctx,
        renderDexId,
        drawPx,
        drawPy,
        this.dirRow,
        this.walkAnimTime,
        renderScale,
        this.gyaradosFormTimer > 0 ? '#38BDF8' : this.activeVisualColor,
        15,
        this.playerHitFlash > 0,
        this.isShinyRun,
        renderPokeId
      );
      ctx.globalAlpha = prevAlpha;
    }

    // 3 tiny iconic orbiting Gigantamax crimson pixel clouds above normal-sized explorer's head
    if (this.activeSkinCategory === 'gigantamax') {
      ctx.save();
      const cloudOrbit = this.ambientTime * 2.1;
      for (let i = 0; i < 3; i++) {
        const a = cloudOrbit + (i * Math.PI * 2) / 3;
        const cx = Math.round(this.px + Math.cos(a) * 14);
        const cy = Math.round(this.py - 28 + Math.sin(a) * 3.5);
        ctx.fillStyle = '#BE123C';
        ctx.fillRect(cx - 4, cy - 1, 8, 3);
        ctx.fillStyle = '#FB7185';
        ctx.fillRect(cx - 3, cy - 2, 6, 2);
      }
      ctx.restore();
    }

    const activePlayerStatuses = this.getActivePlayerStatusVisuals();
    if (activePlayerStatuses.length > 0) {
      drawGbaPlayerStatusAura(
        ctx,
        drawPx,
        drawPy,
        activePlayerStatuses,
        this.ambientTime,
        this.reducedMotion
      );
      const overheadY =
        drawPy - (this.activeSkinCategory === 'gigantamax' ? 40 : 32);
      drawGbaPlayerStatusIndicators(
        ctx,
        drawPx,
        overheadY,
        activePlayerStatuses,
        this.ambientTime,
        this.reducedMotion
      );
    }

    const barW = 36;
    const hpRatio = Math.max(0, Math.min(1, this.hp / this.maxHp));
    if (this.playerArmorHp > 0 && this.playerArmorMaxHp > 0) {
      const armorRatio = Math.max(0, Math.min(1, this.playerArmorHp / this.playerArmorMaxHp));
      ctx.fillStyle = 'rgba(8, 15, 18, 0.88)';
      ctx.fillRect(this.px - barW / 2, this.py + 19.5, barW, 4);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(this.px - barW / 2 + 0.5, this.py + 20, (barW - 1) * armorRatio, 3);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(this.px - barW / 2 + 0.5, this.py + 20, (barW - 1) * armorRatio, 1.1);
    }
    ctx.fillStyle = 'rgba(8, 15, 18, 0.85)';
    ctx.fillRect(this.px - barW / 2, this.py + 24, barW, 4.5);
    ctx.fillStyle = this.getHpBarColor(hpRatio);
    ctx.fillRect(this.px - barW / 2 + 0.5, this.py + 24.5, (barW - 1) * hpRatio, 3.5);

    // Brawl Stars-style Segmented Ammo Bar in PvP (3 default, Cubone = 1, Ralts = 2, Bulbasaur = 4)
    if (this.gameMode === 'pvp') {
      const slots = Math.max(1, this.pvpMaxAmmo);
      const totalW = slots === 4 ? 42 : 36;
      const gap = 2;
      const segW = (totalW - gap * (slots - 1)) / slots;
      const startX = this.px - totalW / 2;
      const ammoY = this.py + 30.5;
      const fullSlots = Math.floor(this.pvpAmmo);
      const partialFrac = Math.max(0, Math.min(1, this.pvpAmmo - fullSlots));

      for (let i = 0; i < slots; i++) {
        const sx = startX + i * (segW + gap);
        ctx.fillStyle = 'rgba(8, 15, 18, 0.9)';
        ctx.fillRect(sx - 0.5, ammoY - 0.5, segW + 1, 5.5);
        if (i < fullSlots) {
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(sx, ammoY, segW, 4.5);
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(sx, ammoY, segW, 1.4);
        } else if (i === fullSlots && partialFrac > 0.01) {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.65)';
          ctx.fillRect(sx, ammoY, segW * partialFrac, 4.5);
        } else {
          ctx.fillStyle = 'rgba(51, 65, 85, 0.55)';
          ctx.fillRect(sx, ammoY, segW, 4.5);
        }
      }
    }
  }

  private drawAimReticle(ctx: CanvasRenderingContext2D): void {
    const cx = Math.round(this.mouseScreenX);
    const cy = Math.round(this.mouseScreenY);
    const gap = (this.isMouseFiring ? 5 : 7) + this.aimRecoil * 4.5;
    const armLen = this.isMouseFiring ? 7 : 6;
    const accent = this.isMouseFiring
      ? '#FEF08A'
      : this.isShinyRun
        ? '#FDE047'
        : this.starter.typeColor;

    ctx.save();
    // Subtle outer tactical ring
    ctx.strokeStyle = 'rgba(8, 15, 18, 0.72)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, gap + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.globalAlpha = this.isMouseFiring ? 0.92 : 0.72;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, gap + 4, 0, Math.PI * 2);
    ctx.stroke();

    // 4 crisp crosshair ticks with dark outline for visibility across all dungeon floors
    ctx.globalAlpha = 1;
    const drawCross = (color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(cx - gap - armLen, cy);
      ctx.lineTo(cx - gap, cy);
      ctx.moveTo(cx + gap, cy);
      ctx.lineTo(cx + gap + armLen, cy);
      ctx.moveTo(cx, cy - gap - armLen);
      ctx.lineTo(cx, cy - gap);
      ctx.moveTo(cx, cy + gap);
      ctx.lineTo(cx, cy + gap + armLen);
      ctx.stroke();
    };
    drawCross('rgba(8, 15, 18, 0.85)', 3.6);
    drawCross(accent, 1.8);

    // Center pixel dot
    ctx.fillStyle = '#080F12';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 1, cy - 1, 2, 2);
    ctx.restore();
  }

  private drawMobileDualJoysticks(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ): void {
    // 1) LEFT JOYSTICK — MOVEMENT (Brawl Stars Blue Pad)
    const moveHome = this.getMoveJoystickHome(w, h);
    const moveScale = moveHome.scale;
    const moveOuterR = 48 * moveScale;
    const moveKnobR = 21 * moveScale;
    const moveActive = this.joyPointerId !== null;
    const moveBaseX = moveActive ? this.joyOriginX : moveHome.x;
    const moveBaseY = moveActive ? this.joyOriginY : moveHome.y;
    const moveKnobX = moveActive ? this.joyCurrX : moveBaseX;
    const moveKnobY = moveActive ? this.joyCurrY : moveBaseY;

    ctx.save();
    ctx.globalAlpha = (moveActive ? 0.92 : 0.56) * this.hudOpacity;
    ctx.fillStyle = 'rgba(11, 22, 26, 0.42)';
    ctx.strokeStyle = moveActive
      ? 'rgba(56, 189, 248, 0.85)'
      : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = (moveActive ? 2.5 : 2) * Math.max(0.85, moveScale);
    ctx.beginPath();
    ctx.arc(moveBaseX, moveBaseY, moveOuterR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle 4-way cardinal chevrons on outer movement ring
    ctx.fillStyle = moveActive
      ? 'rgba(125, 211, 252, 0.72)'
      : 'rgba(203, 213, 225, 0.45)';
    const mDirs = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
    for (const [dx, dy] of mDirs) {
      const tx = moveBaseX + dx * (moveOuterR - 9 * moveScale);
      const ty = moveBaseY + dy * (moveOuterR - 9 * moveScale);
      ctx.beginPath();
      ctx.arc(tx, ty, 2.2 * moveScale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Left movement thumb knob
    ctx.fillStyle = moveActive
      ? 'rgba(14, 165, 233, 0.88)'
      : 'rgba(56, 189, 248, 0.52)';
    ctx.strokeStyle = moveActive ? '#E0F2FE' : 'rgba(224, 242, 254, 0.7)';
    ctx.lineWidth = 2.2 * Math.max(0.85, moveScale);
    ctx.beginPath();
    ctx.arc(moveKnobX, moveKnobY, moveKnobR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp 4-way cross inside movement knob
    const crossArm = 6 * moveScale;
    ctx.strokeStyle = '#F0F9FF';
    ctx.lineWidth = 2 * Math.max(0.85, moveScale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(moveKnobX - crossArm, moveKnobY);
    ctx.lineTo(moveKnobX + crossArm, moveKnobY);
    ctx.moveTo(moveKnobX, moveKnobY - crossArm);
    ctx.lineTo(moveKnobX, moveKnobY + crossArm);
    ctx.stroke();

    if (!moveActive) {
      ctx.font = `700 ${Math.max(8, Math.round(9 * moveScale))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.fillText(
        translateGameText('ANDAR', this.language),
        moveBaseX,
        moveBaseY + moveOuterR + 13 * moveScale
      );
    }
    ctx.restore();

    // 2) RIGHT JOYSTICK — AIM & FIRE (Brawl Stars Red Attack Pad)
    const aimHome = this.getAimJoystickHome(w, h);
    const aimScale = aimHome.scale;
    const aimOuterR = 48 * aimScale;
    const aimKnobR = 21 * aimScale;
    const aimActive = this.aimJoyPointerId !== null;
    const aimBaseX = aimActive ? this.aimJoyOriginX : aimHome.x;
    const aimBaseY = aimActive ? this.aimJoyOriginY : aimHome.y;
    const aimKnobX = aimActive ? this.aimJoyCurrX : aimBaseX;
    const aimKnobY = aimActive ? this.aimJoyCurrY : aimBaseY;

    ctx.save();
    ctx.globalAlpha = (aimActive ? 0.95 : 0.6) * this.hudOpacity;
    ctx.fillStyle = aimActive
      ? this.colorblindMode
        ? 'rgba(46, 22, 8, 0.52)'
        : 'rgba(38, 12, 20, 0.48)'
      : 'rgba(11, 22, 26, 0.42)';
    ctx.strokeStyle = aimActive
      ? this.colorblindMode
        ? 'rgba(251, 146, 60, 0.95)'
        : 'rgba(251, 113, 133, 0.92)'
      : this.colorblindMode
        ? 'rgba(249, 115, 22, 0.62)'
        : 'rgba(244, 63, 94, 0.52)';
    ctx.lineWidth = (aimActive ? 2.6 : 2) * Math.max(0.85, aimScale);
    ctx.beginPath();
    ctx.arc(aimBaseX, aimBaseY, aimOuterR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Directional arc highlight on right attack ring while aiming
    if (aimActive && this.aimJoyMag > 0.14) {
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3.2 * Math.max(0.85, aimScale);
      ctx.beginPath();
      ctx.arc(
        aimBaseX,
        aimBaseY,
        aimOuterR,
        this.aimAngle - 0.45,
        this.aimAngle + 0.45
      );
      ctx.stroke();
    }

    // Right attack thumb knob (pulses subtly with aimRecoil on shots)
    const fireKnobR = aimKnobR + 1 * aimScale + (aimActive ? this.aimRecoil * 2 * aimScale : 0);
    ctx.fillStyle = aimActive
      ? this.colorblindMode
        ? 'rgba(249, 115, 22, 0.94)'
        : 'rgba(244, 63, 94, 0.92)'
      : this.colorblindMode
        ? 'rgba(234, 88, 12, 0.64)'
        : 'rgba(225, 29, 72, 0.58)';
    ctx.strokeStyle = aimActive
      ? '#FEF08A'
      : this.colorblindMode
        ? 'rgba(254, 240, 138, 0.85)'
        : 'rgba(255, 228, 230, 0.78)';
    ctx.lineWidth = 2.4 * Math.max(0.85, aimScale);
    ctx.beginPath();
    ctx.arc(aimKnobX, aimKnobY, fireKnobR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Target reticle emblem inside right attack knob
    const retR = 6 * aimScale;
    const retIn = 4 * aimScale;
    const retOut = 10 * aimScale;
    ctx.strokeStyle = this.colorblindMode ? '#FEF9C3' : '#FFF1F2';
    ctx.lineWidth = 1.9 * Math.max(0.85, aimScale);
    ctx.beginPath();
    ctx.arc(aimKnobX, aimKnobY, retR, 0, Math.PI * 2);
    ctx.moveTo(aimKnobX - retOut, aimKnobY);
    ctx.lineTo(aimKnobX - retIn, aimKnobY);
    ctx.moveTo(aimKnobX + retIn, aimKnobY);
    ctx.lineTo(aimKnobX + retOut, aimKnobY);
    ctx.moveTo(aimKnobX, aimKnobY - retOut);
    ctx.lineTo(aimKnobX, aimKnobY - retIn);
    ctx.moveTo(aimKnobX, aimKnobY + retIn);
    ctx.lineTo(aimKnobX, aimKnobY + retOut);
    ctx.stroke();

    if (!aimActive) {
      ctx.font = `700 ${Math.max(8, Math.round(9 * aimScale))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = this.colorblindMode
        ? 'rgba(254, 240, 138, 0.92)'
        : 'rgba(254, 205, 211, 0.85)';
      ctx.fillText(
        translateGameText('ATIRAR', this.language),
        aimBaseX,
        aimBaseY + aimOuterR + 13 * aimScale
      );
    }
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
    if (e.bossHidden) return;
    const fuseProgress =
      e.fuseTimer > 0 && e.fuseMax > 0
        ? Math.max(0, Math.min(1, 1 - e.fuseTimer / e.fuseMax))
        : 0;
    const baseScale = e.archetype.scale
      ? Math.max(2.0, Math.round(e.archetype.scale * 1.45 * 2) / 2)
      : 2.0;
    const scale = fuseProgress > 0 ? baseScale * (1 + fuseProgress * 0.28) : baseScale;
    const fuseShake = fuseProgress > 0 && !this.reducedMotion ? 2.4 + fuseProgress * 4.2 : 0;
    const jitterX =
      !this.reducedMotion && (e.paralyzeStunTimer > 0 || fuseShake > 0)
        ? (Math.random() - 0.5) * Math.max(e.paralyzeStunTimer > 0 ? 4.5 : 0, fuseShake)
        : 0;
    const jitterY =
      !this.reducedMotion && (e.paralyzeStunTimer > 0 || fuseShake > 0)
        ? (Math.random() - 0.5) * Math.max(e.paralyzeStunTimer > 0 ? 2.5 : 0, fuseShake)
        : 0;
    const drawX = e.x + jitterX;
    const drawY = e.y + jitterY;

    // Voltorb & Electrode Self-Destruct danger blast radius telegraph on ground
    if (e.fuseTimer > 0) {
      const blastR = e.archetype.explodeRadius ?? 80;
      const flash = Math.floor(this.ambientTime * (12 + fuseProgress * 18)) % 2 === 0;
      ctx.save();
      ctx.fillStyle = this.colorblindMode
        ? flash
          ? 'rgba(249, 115, 22, 0.28)'
          : 'rgba(250, 204, 21, 0.2)'
        : flash
          ? 'rgba(239, 68, 68, 0.22)'
          : 'rgba(250, 204, 21, 0.16)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, blastR, 0, Math.PI * 2);
      ctx.fill();

      // Expanding inner detonation progress fill
      ctx.fillStyle = this.colorblindMode
        ? 'rgba(234, 88, 12, 0.34)'
        : 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, blastR * fuseProgress, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = this.colorblindMode
        ? flash
          ? '#F97316'
          : '#FEF08A'
        : flash
          ? '#EF4444'
          : '#FEF08A';
      ctx.lineWidth = this.colorblindMode ? 3 : 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(e.x, e.y, blastR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const enemyGroundY = drawY + e.archetype.radius * 0.72;
    const drewEnemyShadow = spriteCollab.drawSpriteShadow(
      ctx,
      e.archetype.dexId,
      drawX,
      enemyGroundY,
      e.dirRow,
      e.animTime,
      scale,
      Boolean(e.archetype.isShiny),
      e.archetype.pokeApiSpriteId
    );
    if (!drewEnemyShadow) {
      this.drawShadow(ctx, e.x, e.y + e.archetype.radius * 0.72, e.archetype.radius * 0.82);
    }

    // Distinct thematic legendary ground ring under every Boss (and royal Delta Stream mega aura for Mega Bosses)
    if (e.archetype.isMegaBoss) {
      const enraged = e.hp < e.maxHp * 0.5;
      const pulse = Math.sin(this.ambientTime * (enraged ? 7 : 4.5)) * 4;
      const baseRx = e.archetype.radius + 14 + pulse;
      const baseRy = baseRx * 0.5;
      ctx.save();
      // Soft emerald-gold radiant fill under Mega Rayquaza Shiny
      const auraGrad = ctx.createRadialGradient(
        e.x,
        e.y + e.archetype.radius * 0.5,
        8,
        e.x,
        e.y + e.archetype.radius * 0.5,
        baseRx + 18
      );
      auraGrad.addColorStop(0, enraged ? 'rgba(250, 204, 21, 0.34)' : 'rgba(16, 185, 129, 0.28)');
      auraGrad.addColorStop(0.6, 'rgba(250, 204, 21, 0.14)');
      auraGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.archetype.radius * 0.55, baseRx + 18, baseRy + 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner gold ring
      ctx.strokeStyle = '#FACC15';
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.archetype.radius * 0.58, baseRx, baseRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Outer rotating Delta Stream emerald wind arcs
      ctx.strokeStyle = enraged ? '#FB923C' : '#34D399';
      ctx.globalAlpha = 0.78;
      ctx.lineWidth = 2.6;
      const orbit = this.ambientTime * (enraged ? 3.2 : 2.1);
      for (let arc = 0; arc < 3; arc++) {
        const startA = orbit + (arc * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.ellipse(
          e.x,
          e.y + e.archetype.radius * 0.58,
          baseRx + 10,
          baseRy + 5,
          0,
          startA,
          startA + 1.15
        );
        ctx.stroke();
      }
      ctx.restore();
    } else if (e.archetype.isBoss) {
      const pulse = Math.sin(this.ambientTime * 4 + e.id) * 2.5;
      ctx.save();
      ctx.strokeStyle = e.archetype.fallbackColor;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(
        e.x,
        e.y + e.archetype.radius * 0.62,
        e.archetype.radius + 7 + pulse,
        (e.archetype.radius + 7 + pulse) * 0.48,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }

    if (e.telegraphTimer > 0) {
      ctx.strokeStyle = e.archetype.isBoss
        ? e.archetype.fallbackColor
        : e.archetype.id === 'magnemite' || e.archetype.pokemonType === 'electric'
          ? 'rgba(250, 204, 21, 0.92)'
          : this.colorblindMode
            ? 'rgba(249, 115, 22, 0.94)'
            : 'rgba(244, 63, 94, 0.85)';
      ctx.lineWidth = this.colorblindMode ? 3 : 2.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.archetype.radius + 8 + e.telegraphTimer * 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Status ground aura rings
    if (e.burnTimer > 0) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.28)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 10, e.archetype.radius + 2, e.archetype.radius * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (e.paralyzeTimer > 0) {
      ctx.fillStyle = e.paralyzeStunTimer > 0 ? 'rgba(250, 204, 21, 0.42)' : 'rgba(250, 204, 21, 0.24)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 10, e.archetype.radius + 2, e.archetype.radius * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = e.paralyzeStunTimer > 0 ? 2 : 1.5;
      ctx.stroke();
    } else if (e.poisonTimer > 0) {
      ctx.fillStyle = 'rgba(168, 85, 247, 0.28)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 10, e.archetype.radius + 1, e.archetype.radius * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.slowTimer > 0 || e.freezeTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 10, e.archetype.radius, e.archetype.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.archetype.inflictsBurn && !e.archetype.isBoss) {
      // Subtle ember glow under Fire-type enemies so player knows they inflict Burn
      ctx.fillStyle = 'rgba(251, 146, 60, 0.16)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 10, e.archetype.radius + 1, e.archetype.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const fuseFlash =
      e.fuseTimer > 0 && Math.floor(this.ambientTime * (14 + fuseProgress * 22)) % 2 === 0;

    spriteCollab.drawSprite(
      ctx,
      e.archetype.dexId,
      drawX,
      drawY,
      e.dirRow,
      e.animTime,
      scale,
      e.archetype.fallbackColor,
      e.archetype.radius,
      e.hitFlashTimer > 0 || fuseFlash,
      Boolean(e.archetype.isShiny),
      e.archetype.pokeApiSpriteId
    );

    if (e.freezeTimer > 0) {
      drawGbaFreezeOverlay(ctx, drawX, drawY, e.archetype.radius * 0.95);
    } else if (e.sleepTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(129, 140, 248, 0.22)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 8, e.archetype.radius + 3, (e.archetype.radius + 3) * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.confuseTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(244, 114, 182, 0.24)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 8, e.archetype.radius + 3, (e.archetype.radius + 3) * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const showMiniHp = e.hp < e.maxHp && !e.archetype.isBoss;
    if (showMiniHp) {
      const bw = 24;
      const ratio = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = 'rgba(8, 15, 18, 0.75)';
      ctx.fillRect(e.x - bw / 2, e.y - e.archetype.radius - 10, bw, 3.5);
      ctx.fillStyle = this.colorblindMode ? '#FB923C' : '#EF4444';
      ctx.fillRect(e.x - bw / 2, e.y - e.archetype.radius - 10, bw * ratio, 3.5);
    }

    const statuses = this.getEnemyStatuses(e);
    if (statuses.length > 0) {
      const badgeY = e.y - e.archetype.radius - (showMiniHp ? 24 : e.archetype.isBoss ? 19 : 18);
      drawGbaCanvasStatusBadges(ctx, e.x, badgeY, statuses, this.colorblindMode);
    }
  }

  private drawPickups(
    ctx: CanvasRenderingContext2D,
    visMinX: number,
    visMaxX: number,
    visMinY: number,
    visMaxY: number
  ): void {
    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (pk.x < visMinX || pk.x > visMaxX || pk.y < visMinY || pk.y > visMaxY) {
        continue;
      }
      if (pk.maxAge && !pk.magnetized) {
        const remaining = pk.maxAge - pk.age;
        if (remaining < 4 && Math.floor(remaining * 8) % 2 === 0) {
          continue;
        }
      }
      const x = Math.round(pk.x);
      const y = Math.round(pk.y + Math.sin(pk.bobPhase) * 2.5);

      if (pk.kind === 'xp') {
        // Pixel gem crystal (GBA style) — drawn directly without save/translate/restore
        ctx.fillStyle = pk.value >= 20 ? '#38BDF8' : '#34D399';
        ctx.fillRect(x - 3, y - 5, 6, 10);
        ctx.fillRect(x - 5, y - 2, 10, 4);
        ctx.fillStyle = '#ECFDF5';
        ctx.fillRect(x - 2, y - 3, 2, 2);
      } else if (pk.kind === 'coin') {
        ctx.fillStyle = '#92400E';
        ctx.fillRect(x - 6, y - 5, 12, 10);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(x - 5, y - 4, 10, 8);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(x - 3, y - 3, 4, 3);
      } else if (pk.kind === 'berry') {
        const berrySprite = getUploadedBerrySprite(pk.value >= 40 ? 'sitrus' : 'oran');
        if (berrySprite) {
          ctx.drawImage(berrySprite.canvas, Math.round(x - 10), Math.round(y - 10), 20, 20);
        } else {
          ctx.fillStyle = '#1E3A8A';
          ctx.fillRect(x - 6, y - 3, 12, 10);
          ctx.fillStyle = '#3B82F6';
          ctx.fillRect(x - 5, y - 2, 10, 8);
          ctx.fillStyle = '#93C5FD';
          ctx.fillRect(x - 3, y - 1, 3, 3);
          ctx.fillStyle = '#22C55E';
          ctx.fillRect(x - 2, y - 6, 6, 3);
        }
      } else {
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(x - 6, y - 5, 4, 9);
        ctx.fillRect(x + 2, y - 5, 4, 9);
        ctx.fillRect(x - 6, y + 1, 12, 4);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(x - 6, y - 6, 4, 3);
        ctx.fillStyle = '#3B82F6';
        ctx.fillRect(x + 2, y - 6, 4, 3);
      }
    }
  }

  private drawProjectiles(
    ctx: CanvasRenderingContext2D,
    visMinX: number,
    visMaxX: number,
    visMinY: number,
    visMaxY: number
  ): void {
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.x < visMinX || p.x > visMaxX || p.y < visMinY || p.y > visMaxY) continue;
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y));
      drawGbaProjectile(ctx, p.kind, p.spinAngle, this.ambientTime);
      ctx.restore();
    }
    const isPvp = this.gameMode === 'pvp';
    for (const ally of this.remotePlayers.values()) {
      if (isPvp && ally.downed) continue;
      for (const rp of ally.projectiles) {
        if (rp.x < visMinX || rp.x > visMaxX || rp.y < visMinY || rp.y > visMaxY) continue;
        ctx.save();
        ctx.translate(Math.round(rp.x), Math.round(rp.y));
        if (isPvp) {
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.8)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.strokeStyle = ally.isHost
            ? 'rgba(250, 204, 21, 0.42)'
            : 'rgba(56, 189, 248, 0.42)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        drawGbaProjectile(ctx, rp.kind as ProjectileVisualKind, rp.spinAngle, this.ambientTime);
        ctx.restore();
      }
    }
    for (const rp of this.pvpRemoteProjectiles) {
      if (rp.x < visMinX || rp.x > visMaxX || rp.y < visMinY || rp.y > visMaxY) continue;
      ctx.save();
      ctx.translate(Math.round(rp.x), Math.round(rp.y));
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      drawGbaProjectile(ctx, rp.kind, rp.spinAngle, this.ambientTime);
      ctx.restore();
    }
  }

  private drawEnemyProjectiles(
    ctx: CanvasRenderingContext2D,
    visMinX: number,
    visMaxX: number,
    visMinY: number,
    visMaxY: number
  ): void {
    for (let i = 0; i < this.enemyProjectiles.length; i++) {
      const ep = this.enemyProjectiles[i];
      if (ep.x < visMinX || ep.x > visMaxX || ep.y < visMinY || ep.y > visMaxY) continue;
      if (ep.visualKind) {
        ctx.save();
        ctx.translate(Math.round(ep.x), Math.round(ep.y));
        drawGbaProjectile(
          ctx,
          ep.visualKind,
          ep.spinAngle ?? Math.atan2(ep.vy, ep.vx),
          this.ambientTime
        );
        ctx.restore();
      } else if (ep.kind === 'electric') {
        drawGbaEnemyElectricProjectile(
          ctx,
          ep.x,
          ep.y,
          Math.atan2(ep.vy, ep.vx),
          ep.radius,
          this.ambientTime
        );
      } else {
        drawGbaEnemyOrb(ctx, ep.x, ep.y, ep.radius, ep.color, this.ambientTime);
      }
    }
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    visMinX: number,
    visMaxX: number,
    visMinY: number,
    visMaxY: number,
    layer: 'ground' | 'air' = 'air'
  ): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const pLayer = p.layer ?? (p.shape === 'dust' ? 'ground' : 'air');
      if (pLayer !== layer) continue;
      if (
        p.shape !== 'bolt' &&
        (p.x < visMinX || p.x > visMaxX || p.y < visMinY || p.y > visMaxY)
      ) {
        continue;
      }
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.shape === 'dust') {
        drawDustPuffParticle(ctx, p.x, p.y, p.size, p.color, alpha, p.outline);
      } else if (p.shape === 'spark_streak') {
        drawSparkStreakParticle(ctx, p.x, p.y, p.vx, p.vy, p.size, p.color, alpha);
      } else if (p.shape === 'shard') {
        drawShieldShardParticle(ctx, p.x, p.y, p.size, p.angle ?? 0, p.color, alpha);
      } else if (p.shape === 'ring') {
        drawGbaExplosionRing(ctx, p.x, p.y, p.size, p.color, alpha);
      } else if (p.shape === 'bolt' && p.tx !== undefined && p.ty !== undefined) {
        drawGbaLightningBolt(ctx, p.x, p.y, p.tx, p.ty, alpha);
      } else if (p.shape === 'crit_star') {
        drawGbaCritStarburst(ctx, p.x, p.y, p.size, alpha);
      } else if (p.shape === 'slash') {
        drawGbaCritSlash(ctx, p.x, p.y, p.angle ?? 0.65, p.size, alpha);
      } else if (p.shape === 'flame') {
        drawGbaBurnFlameParticle(ctx, p.x, p.y, p.size, alpha);
      } else if (p.shape === 'zap') {
        drawGbaParalyzeSpark(ctx, p.x, p.y, p.size, alpha);
      } else if (p.shape === 'ice_shard') {
        drawGbaFreezeCrystal(ctx, p.x, p.y, p.size, alpha);
      } else if (p.shape === 'bubble') {
        drawGbaPoisonBubble(ctx, p.x, p.y, p.size, alpha);
      } else if (p.shape === 'xp_spark') {
        ctx.save();
        ctx.globalAlpha = alpha;
        const r = Math.max(2, p.size * (0.45 + alpha * 0.65));
        ctx.translate(p.x, p.y);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.beginPath();
        ctx.moveTo(0, -(r + 1.4));
        ctx.lineTo(r * 0.78 + 1.1, 0);
        ctx.lineTo(0, r + 1.4);
        ctx.lineTo(-(r * 0.78 + 1.1), 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.72, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.72, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, -r * 0.2, Math.max(1, r * 0.28), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.shape === 'coin_glint') {
        ctx.save();
        ctx.globalAlpha = alpha;
        const r = Math.max(2.2, p.size * (0.5 + alpha * 0.7));
        ctx.translate(p.x, p.y);
        ctx.rotate((1 - alpha) * 1.4);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(r * 0.2, -r * 0.2, r, 0);
        ctx.quadraticCurveTo(r * 0.2, r * 0.2, 0, r);
        ctx.quadraticCurveTo(-r * 0.2, r * 0.2, -r, 0);
        ctx.quadraticCurveTo(-r * 0.2, -r * 0.2, 0, -r);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, r * 0.28), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.shape === 'zzz') {
        ctx.save();
        ctx.globalAlpha = alpha;
        const sz = Math.max(8, Math.round(p.size * (0.7 + (1 - alpha) * 0.45)));
        ctx.font = `900 ${sz}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1E1B4B';
        ctx.fillText('Z', Math.round(p.x) + 1, Math.round(p.y) + 1);
        ctx.fillStyle = p.color;
        ctx.fillText('Z', Math.round(p.x), Math.round(p.y));
        ctx.restore();
      } else if (p.shape === 'heart') {
        ctx.save();
        ctx.globalAlpha = alpha;
        const sz = Math.max(9, Math.round(p.size * (0.78 + (1 - alpha) * 0.35)));
        ctx.font = `900 ${sz}px "JetBrains Mono", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#831843';
        ctx.fillText('♥', Math.round(p.x) + 1, Math.round(p.y) + 1);
        ctx.fillStyle = p.color;
        ctx.fillText('♥', Math.round(p.x), Math.round(p.y));
        ctx.restore();
      } else if (p.shape === 'star') {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - p.size), 2, p.size * 2);
        ctx.fillRect(Math.round(p.x - p.size), Math.round(p.y - 1), p.size * 2, 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - 1), 2, 2);
      } else {
        ctx.globalAlpha = alpha;
        const sz = Math.max(2, Math.round(p.size * alpha));
        const rx = Math.round(p.x - sz * 0.5);
        const ry = Math.round(p.y - sz * 0.5);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(rx - 1, ry - 1, sz + 2, sz + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(rx, ry, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawDamageNumbers(
    ctx: CanvasRenderingContext2D,
    visMinX: number,
    visMaxX: number,
    visMinY: number,
    visMaxY: number
  ): void {
    if (this.damageNumbers.length === 0) return;
    ctx.textAlign = 'center';
    let lastFontPx = -1;
    for (let i = 0; i < this.damageNumbers.length; i++) {
      const d = this.damageNumbers[i];
      if (d.x < visMinX || d.x > visMaxX || d.y < visMinY || d.y > visMaxY) continue;
      const alpha = Math.min(1, (d.life / d.maxLife) * 1.5);
      const fontPx = Math.round((13 * d.scale) / 2) * 2;
      if (fontPx !== lastFontPx) {
        ctx.font = `700 ${fontPx}px "JetBrains Mono", monospace`;
        lastFontPx = fontPx;
      }
      ctx.globalAlpha = alpha;
      if (this.colorblindMode) {
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = 'rgba(6, 12, 14, 0.96)';
        ctx.lineJoin = 'round';
        ctx.strokeText(d.text, d.x, d.y);
      } else {
        ctx.fillStyle = 'rgba(6, 12, 14, 0.85)';
        ctx.fillText(d.text, d.x + 1, d.y + 1.5);
      }
      ctx.fillStyle = d.color;
      ctx.fillText(d.text, d.x, d.y);
    }
    ctx.globalAlpha = 1;
  }

  // ==================== BOSQUE NEBULOSO MIST PARTICLES ====================

  private initMistParticles(): void {
    const bound = this.worldHalf + 220;
    const span = bound * 2;
    const particles: MistParticle[] = [];

    // 1. Stratified low-lying ground mist banks drifting across the grassy meadow
    const gCols = 6;
    const gRows = 6;
    const gCellW = span / gCols;
    const gCellH = span / gRows;
    for (let gy = 0; gy < gRows; gy++) {
      for (let gx = 0; gx < gCols; gx++) {
        const x = -bound + (gx + 0.15 + Math.random() * 0.7) * gCellW;
        const y = -bound + (gy + 0.15 + Math.random() * 0.7) * gCellH;
        const radiusX = 128 + Math.random() * 116;
        const radiusY = radiusX * (0.38 + Math.random() * 0.14);
        particles.push({
          x,
          y,
          vx: 8 + Math.random() * 11,
          vy: (Math.random() - 0.5) * 4.5,
          radiusX,
          radiusY,
          baseAlpha: 0.13 + Math.random() * 0.09,
          phase: Math.random() * Math.PI * 2,
          pulseSpeed: 0.28 + Math.random() * 0.32,
          driftAmpY: 4 + Math.random() * 7,
          driftFreqY: 0.16 + Math.random() * 0.18,
          layer: 'ground',
          kind: 'wisp',
          variant: ((gx + gy) % 3) as 0 | 1 | 2,
          rotation: (Math.random() - 0.5) * 0.24,
        });
      }
    }

    // 2. Delicate upper canopy mist wisps moving slightly faster for parallax depth
    const cCols = 5;
    const cRows = 4;
    const cCellW = span / cCols;
    const cCellH = span / cRows;
    for (let cy = 0; cy < cRows; cy++) {
      for (let cx = 0; cx < cCols; cx++) {
        const x = -bound + (cx + 0.12 + Math.random() * 0.76) * cCellW;
        const y = -bound + (cy + 0.12 + Math.random() * 0.76) * cCellH;
        const radiusX = 152 + Math.random() * 124;
        const radiusY = radiusX * (0.34 + Math.random() * 0.13);
        particles.push({
          x,
          y,
          vx: 14 + Math.random() * 14,
          vy: (Math.random() - 0.5) * 5.5,
          radiusX,
          radiusY,
          baseAlpha: 0.065 + Math.random() * 0.05,
          phase: Math.random() * Math.PI * 2,
          pulseSpeed: 0.22 + Math.random() * 0.26,
          driftAmpY: 6 + Math.random() * 8,
          driftFreqY: 0.14 + Math.random() * 0.16,
          layer: 'canopy',
          kind: 'wisp',
          variant: ((cx * 2 + cy) % 3) as 0 | 1 | 2,
          rotation: (Math.random() - 0.5) * 0.22,
        });
      }
    }

    // 3. Soft floating forest mist droplets / humidity motes catching dappled light
    const moteCount = 34;
    for (let i = 0; i < moteCount; i++) {
      const r = 1.6 + Math.random() * 1.7;
      particles.push({
        x: -bound + Math.random() * span,
        y: -bound + Math.random() * span,
        vx: 11 + Math.random() * 14,
        vy: -5.5 + Math.random() * 6.5,
        radiusX: r,
        radiusY: r,
        baseAlpha: 0.22 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.9 + Math.random() * 1.1,
        driftAmpY: 5 + Math.random() * 8,
        driftFreqY: 0.35 + Math.random() * 0.35,
        layer: 'canopy',
        kind: 'mote',
        variant: (i % 3) as 0 | 1 | 2,
        rotation: 0,
      });
    }

    this.mistParticles = particles;
  }

  private updateMistParticles(dt: number): void {
    if (this.reducedMotion || this.mistParticles.length === 0) return;

    const wrapBound = this.worldHalf + 260;
    const t = this.ambientTime;

    for (const p of this.mistParticles) {
      p.x += p.vx * dt;
      p.y += (p.vy + Math.sin(t * p.driftFreqY + p.phase) * p.driftAmpY) * dt;

      if (p.x > wrapBound) {
        p.x = -wrapBound;
      } else if (p.x < -wrapBound) {
        p.x = wrapBound;
      }

      if (p.y > wrapBound) {
        p.y = -wrapBound;
      } else if (p.y < -wrapBound) {
        p.y = wrapBound;
      }
    }
  }

  private getMistSpritesForZone(zoneName: string): HTMLCanvasElement[] {
    const cached = this.mistSpriteCache.get(zoneName);
    if (cached) return cached;
    if (typeof document === 'undefined') return [];

    const style = getMistZoneStyle(zoneName);
    const sprites: HTMLCanvasElement[] = [];

    // 3 distinct organic multi-lobed wisp shapes baked once per zone for crisp 60fps drawing
    const lobeConfigs: Array<
      Array<{ cx: number; cy: number; rx: number; ry: number; rgb: string; peak: number }>
    > = [
      [
        { cx: 0.5, cy: 0.52, rx: 0.44, ry: 0.34, rgb: style.secondaryRgb, peak: 0.56 },
        { cx: 0.34, cy: 0.46, rx: 0.32, ry: 0.27, rgb: style.primaryRgb, peak: 0.62 },
        { cx: 0.66, cy: 0.54, rx: 0.31, ry: 0.25, rgb: style.primaryRgb, peak: 0.54 },
        { cx: 0.51, cy: 0.42, rx: 0.25, ry: 0.2, rgb: style.primaryRgb, peak: 0.48 },
      ],
      [
        { cx: 0.48, cy: 0.5, rx: 0.46, ry: 0.31, rgb: style.secondaryRgb, peak: 0.52 },
        { cx: 0.28, cy: 0.55, rx: 0.26, ry: 0.22, rgb: style.primaryRgb, peak: 0.58 },
        { cx: 0.58, cy: 0.43, rx: 0.3, ry: 0.24, rgb: style.primaryRgb, peak: 0.6 },
        { cx: 0.74, cy: 0.53, rx: 0.22, ry: 0.19, rgb: style.secondaryRgb, peak: 0.46 },
      ],
      [
        { cx: 0.52, cy: 0.52, rx: 0.42, ry: 0.35, rgb: style.secondaryRgb, peak: 0.54 },
        { cx: 0.38, cy: 0.42, rx: 0.29, ry: 0.24, rgb: style.primaryRgb, peak: 0.56 },
        { cx: 0.64, cy: 0.46, rx: 0.28, ry: 0.26, rgb: style.primaryRgb, peak: 0.58 },
        { cx: 0.45, cy: 0.6, rx: 0.27, ry: 0.2, rgb: style.secondaryRgb, peak: 0.42 },
      ],
    ];

    const sw = 192;
    const sh = 112;

    for (const lobes of lobeConfigs) {
      const off = document.createElement('canvas');
      off.width = sw;
      off.height = sh;
      const octx = off.getContext('2d');
      if (octx) {
        for (const lobe of lobes) {
          octx.save();
          octx.translate(lobe.cx * sw, lobe.cy * sh);
          octx.scale(lobe.rx * sw, lobe.ry * sh);
          const grad = octx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
          grad.addColorStop(0, `rgba(${lobe.rgb}, ${lobe.peak})`);
          grad.addColorStop(0.52, `rgba(${lobe.rgb}, ${(lobe.peak * 0.46).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${lobe.rgb}, 0)`);
          octx.fillStyle = grad;
          octx.beginPath();
          octx.arc(0, 0, 1, 0, Math.PI * 2);
          octx.fill();
          octx.restore();
        }
      }
      sprites.push(off);
    }

    this.mistSpriteCache.set(zoneName, sprites);
    return sprites;
  }

  private drawMistLayer(
    ctx: CanvasRenderingContext2D,
    layer: 'ground' | 'canopy',
    camX: number,
    camY: number,
    viewW: number,
    viewH: number,
    zoneName: string
  ): void {
    if (this.mistParticles.length === 0) return;

    const style = getMistZoneStyle(zoneName);
    const sprites = this.getMistSpritesForZone(zoneName);
    const halfW = viewW * 0.5 + 48;
    const halfH = viewH * 0.5 + 48;
    const t = this.ambientTime;
    const fadeStart = this.worldHalf + 140;
    const wrapBound = this.worldHalf + 260;

    ctx.save();
    for (const p of this.mistParticles) {
      if (p.layer !== layer) continue;
      if (
        Math.abs(p.x - camX) > halfW + p.radiusX ||
        Math.abs(p.y - camY) > halfH + p.radiusY
      ) {
        continue;
      }

      // Smooth fade near wrap edges so drifting clouds seamlessly emerge from and return into the deep woods
      const maxCoord = Math.max(Math.abs(p.x), Math.abs(p.y));
      const edgeFade =
        maxCoord <= fadeStart
          ? 1
          : Math.max(0, 1 - (maxCoord - fadeStart) / (wrapBound - fadeStart));
      if (edgeFade <= 0.01) continue;

      const breath = this.reducedMotion
        ? 0.85
        : 0.72 + 0.28 * Math.sin(t * p.pulseSpeed + p.phase);
      const alpha = p.baseAlpha * style.densityMult * breath * edgeFade;
      if (alpha <= 0.004) continue;

      if (p.kind === 'wisp') {
        const sprite = sprites[p.variant];
        if (!sprite) continue;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        if (p.rotation !== 0) ctx.rotate(p.rotation);
        ctx.drawImage(sprite, -p.radiusX, -p.radiusY, p.radiusX * 2, p.radiusY * 2);
        ctx.restore();
      } else {
        // Subtle humid mist droplet catching forest light
        const r = p.radiusX;
        ctx.globalAlpha = alpha * 0.36;
        ctx.fillStyle = style.moteColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ==================== REAL-TIME ARENA CO-OP (2–3 PLAYERS) ====================

  private getNearestAlivePlayerPos(fromX: number, fromY: number): { x: number; y: number } {
    if (!this.coopRoom) return { x: this.px, y: this.py };
    let bestX = this.px;
    let bestY = this.py;
    let bestDist = this.coopDowned ? Number.POSITIVE_INFINITY : Math.hypot(this.px - fromX, this.py - fromY);

    for (const ally of this.remotePlayers.values()) {
      if (ally.downed) continue;
      const d = Math.hypot(ally.x - fromX, ally.y - fromY);
      if (d < bestDist) {
        bestDist = d;
        bestX = ally.x;
        bestY = ally.y;
      }
    }
    return { x: bestX, y: bestY };
  }

  private serializeActiveSupersForSync(): Record<string, unknown>[] {
    if (this.activeSupers.length === 0) return [];
    const out: Record<string, unknown>[] = [];
    for (const eff of this.activeSupers.slice(0, 6)) {
      const clone: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(eff)) {
        if (k === 'hitIds' || k === 'struckEnemyIds' || k === 'hitCooldowns') continue;
        if (v instanceof Set || v instanceof Map) continue;
        if (k === 'trail' && Array.isArray(v)) {
          clone[k] = v.slice(-10).map((pt: { x: number; y: number }) => ({
            x: Math.round(pt.x),
            y: Math.round(pt.y),
          }));
        } else if (k === 'rings' && Array.isArray(v)) {
          clone[k] = v.slice(-6).map((rg: { x: number; y: number; radius: number; maxRadius: number; life: number; maxLife: number }) => ({
            x: Math.round(rg.x),
            y: Math.round(rg.y),
            radius: Math.round(rg.radius),
            maxRadius: Math.round(rg.maxRadius),
            life: Math.round(rg.life * 100) / 100,
            maxLife: Math.round(rg.maxLife * 100) / 100,
          }));
        } else if (typeof v === 'number') {
          clone[k] = Math.round(v * 100) / 100;
        } else {
          clone[k] = v;
        }
      }
      out.push(clone);
    }
    return out;
  }

  private advanceRemoteVisuals(ally: RemoteAllyEntity, dt: number): void {
    for (const rp of ally.projectiles) {
      rp.x += rp.vx * dt;
      rp.y += rp.vy * dt;
      if (rp.kind === 'bone' || rp.kind === 'water_shuriken') {
        rp.spinAngle += dt * 16;
      }
    }
    for (const rm of ally.meteors) {
      rm.delay = Math.max(0, rm.delay - dt);
    }
    if (ally.wisp) {
      ally.wisp.angle += dt * 3.0;
    }
    for (const eff of ally.activeSupers) {
      switch (eff.kind) {
        case 'flamethrower':
        case 'shadow_dive':
        case 'sandile_quicksand':
        case 'slakoth_nap':
          eff.timer = Math.max(0, eff.timer - dt);
          break;
        case 'leaf_storm':
          eff.timer = Math.max(0, eff.timer - dt);
          eff.angle += dt * 7.2;
          break;
        case 'hm_surf':
        case 'giant_aura_sphere':
        case 'giant_shadow_ball':
        case 'wisp_crescent':
          eff.x += eff.vx * dt;
          eff.y += eff.vy * dt;
          eff.life = Math.max(0, eff.life - dt);
          break;
        case 'mega_water_shuriken':
          eff.x += eff.vx * dt;
          eff.y += eff.vy * dt;
          eff.spinAngle += dt * 15;
          eff.life = Math.max(0, eff.life - dt);
          break;
        case 'star_explosion':
        case 'psychic_wave':
          eff.life = Math.max(0, eff.life - dt);
          eff.radius = eff.maxRadius * (1 - eff.life / Math.max(0.01, eff.maxLife));
          break;
        case 'ice_beam':
        case 'x_scissor':
        case 'arceus_elemental_beam':
          eff.life = Math.max(0, eff.life - dt);
          break;
        case 'triple_thunder':
          for (const v of eff.visuals) {
            v.life = Math.max(0, v.life - dt);
          }
          break;
        case 'storm_clouds':
          eff.timer = Math.max(0, eff.timer - dt);
          for (const b of eff.bolts) {
            b.life = Math.max(0, b.life - dt);
          }
          break;
        case 'mega_dragon_meteor':
          for (const mf of eff.meteors) {
            if (!mf.impacted) {
              mf.delay = Math.max(0, mf.delay - dt);
            } else {
              mf.craterLife = Math.max(0, mf.craterLife - dt);
            }
          }
          break;
        case 'rookidee_swoop':
          eff.timer = Math.max(0, eff.timer - dt);
          break;
        case 'aegislash_triple_slash':
          for (const sl of eff.slashes) {
            if (sl.fired) {
              sl.life = Math.max(0, sl.life - dt);
            }
          }
          break;
        case 'iron_armor':
          eff.pulseTime += dt;
          break;
        case 'giant_bone':
          eff.x += eff.vx * dt;
          eff.y += eff.vy * dt;
          eff.spinAngle += dt * 16;
          eff.life = Math.max(0, eff.life - dt);
          break;
        case 'repulsion_beam':
        case 'zorua_mega_dash':
          eff.timer = Math.max(0, eff.timer - dt);
          break;
        case 'sonic_waves':
          for (const rg of eff.rings) {
            rg.life = Math.max(0, rg.life - dt);
            const prog = 1 - rg.life / Math.max(0.01, rg.maxLife);
            rg.radius = 18 + (rg.maxRadius - 18) * prog;
          }
          break;
      }
    }
  }

  private updateCoopRuntime(dt: number): void {
    if (!this.coopRoom) return;
    if (this.coopFxCooldown > 0) {
      this.coopFxCooldown = Math.max(0, this.coopFxCooldown - dt);
    }

    const lerp = Math.min(1, dt * 14);
    let anyRemoteAlive = false;

    for (const ally of this.remotePlayers.values()) {
      const dx = ally.targetX - ally.x;
      const dy = ally.targetY - ally.y;
      const moved = Math.hypot(dx, dy);
      ally.x += dx * lerp;
      ally.y += dy * lerp;
      ally.walkAnimTime += dt * (moved > 2 ? 1.25 : 0.35);
      this.advanceRemoteVisuals(ally, dt);

      if (!ally.downed) {
        anyRemoteAlive = true;
        ally.reviveProgress = 0;
      } else if (this.gameMode !== 'pvp' && !this.coopDowned) {
        // Local living player stands near a downed teammate to revive them!
        const distToAlly = Math.hypot(this.px - ally.x, this.py - ally.y);
        if (distToAlly <= 68) {
          ally.reviveProgress = Math.min(1, ally.reviveProgress + dt / 2.3);
          if (ally.reviveProgress >= 1) {
            ally.downed = false;
            ally.reviveProgress = 0;
            ally.hp = Math.max(1, Math.round(ally.maxHp * 0.55));
            arenaCoopClient.sendReviveAlly(ally.id);
            this.spawnRing(ally.x, ally.y, '#4ADE80', 58);
            this.spawnBurst(ally.x, ally.y, '#86EFAC', 12);
            this.addDamageNumber(ally.x, ally.y - 34, 'ALIADO REVIVIDO!', '#4ADE80', 1.15);
            soundEngine.playHealBerry();
          }
        } else {
          ally.reviveProgress = Math.max(0, ally.reviveProgress - dt * 0.45);
        }
      }
    }

    // Host checks if all players are downed simultaneously -> Co-op Game Over
    if (this.gameMode !== 'pvp' && this.coopIsHost && this.coopDowned && !anyRemoteAlive) {
      arenaCoopClient.sendMatchOver('defeat');
      this.finishRun('defeat');
      return;
    }

    // Broadcast local player transform, vitals & live attacks (~18Hz idle, up to 30Hz when attacking)
    this.coopStateSendAccum += dt;
    const sendInterval = this.coopStateDirty ? 0.032 : 0.055;
    if (this.coopStateSendAccum >= sendInterval) {
      this.coopStateSendAccum = 0;
      this.coopStateDirty = false;
      const serializedProjs: CoopRemoteProjVisual[] = this.projectiles
        .slice(0, 28)
        .map((p) => ({
          kind: p.kind,
          x: Math.round(p.x),
          y: Math.round(p.y),
          vx: Math.round(p.vx),
          vy: Math.round(p.vy),
          spinAngle: Math.round(p.spinAngle * 100) / 100,
        }));
      const serializedSupers = this.serializeActiveSupersForSync();
      const serializedMeteors: CoopRemoteMeteorVisual[] = this.meteors
        .slice(0, 8)
        .map((m) => ({
          x: Math.round(m.x),
          y: Math.round(m.y),
          radius: Math.round(m.radius),
          delay: Math.round(m.delay * 100) / 100,
          maxDelay: Math.round(m.maxDelay * 100) / 100,
        }));
      const wispLvl = this.moveLevels.will_o_wisp;
      arenaCoopClient.sendPlayerState({
        x: Math.round(this.px),
        y: Math.round(this.py),
        dirRow: this.dirRow,
        hp: Math.ceil(this.hp),
        maxHp: this.maxHp,
        armorHp: Math.ceil(this.playerArmorHp),
        armorMaxHp: this.playerArmorMaxHp,
        downed: this.gameMode === 'pvp' ? this.pvpEliminated : this.coopDowned,
        reviveProgress: Number(this.coopReviveProgress.toFixed(2)),
        visualDexId: this.activeVisualDexId,
        visualPokeApiSpriteId: this.activePokeApiSpriteId,
        visualColor: this.activeVisualColor,
        visualName: this.activeDisplayName || this.starter.name,
        isShiny: this.isShinyRun,
        pvpRound: this.gameMode === 'pvp' ? this.pvpRound : undefined,
        projectiles: serializedProjs,
        activeSupers: serializedSupers,
        meteors: serializedMeteors,
        wisp:
          wispLvl > 0
            ? {
                count: 1 + wispLvl,
                orbitR: 72 + wispLvl * 8,
                angle: Math.round(this.wispAngle * 100) / 100,
              }
            : undefined,
      });
    }

    // Host broadcasts authoritative enemy / projectile / hazard world snapshot at ~18Hz (Co-op only)
    if (this.gameMode !== 'pvp' && this.coopIsHost) {
      this.coopWorldSendAccum += dt;
      if (this.coopWorldSendAccum >= 0.055) {
        this.coopWorldSendAccum = 0;
        arenaCoopClient.sendWorldSnapshot(this.buildCoopWorldSnapshot());
      }
    }
  }

  private syncPvpRivalProxies(): void {
    const existingByPid = new Map<string, EnemyEntity>();
    for (const e of this.enemies) {
      if (e.pvpPlayerId) existingByPid.set(e.pvpPlayerId, e);
    }
    const nextProxies: EnemyEntity[] = [];
    for (const rival of this.remotePlayers.values()) {
      if (rival.downed) continue;
      const existing = existingByPid.get(rival.id);
      if (existing) {
        existing.x = rival.x;
        existing.y = rival.y;
        existing.hp = Math.max(1, rival.hp);
        existing.maxHp = Math.max(1, rival.maxHp);
        existing.dirRow = rival.dirRow;
        nextProxies.push(existing);
      } else {
        const st = STARTERS.find((s) => s.id === rival.starterId) ?? STARTERS[0];
        const proxyArchetype: EnemyArchetype = {
          id: `pvp_${rival.id}`,
          dexId: rival.visualDexId,
          name: rival.name,
          pokemonType: st.pokemonType,
          typeLabel: st.typeLabel,
          minWave: 1,
          baseHp: rival.maxHp,
          speed: st.baseSpeed,
          damage: st.baseDamage,
          radius: 17,
          xpValue: 0,
          coinChance: 0,
          isBoss: false,
          fallbackColor: rival.visualColor,
          pokeApiSpriteId: rival.visualPokeApiSpriteId,
        };
        nextProxies.push({
          id: this.nextId++,
          pvpPlayerId: rival.id,
          archetype: proxyArchetype,
          x: rival.x,
          y: rival.y,
          vx: 0,
          vy: 0,
          hp: Math.max(1, rival.hp),
          maxHp: Math.max(1, rival.maxHp),
          dirRow: rival.dirRow,
          animTime: 0,
          hitFlashTimer: 0,
          slowTimer: 0,
          burnTimer: 0,
          burnTickAccum: 0,
          burnDps: 0,
          paralyzeTimer: 0,
          paralyzeStunTimer: 0,
          paralyzeNextJolt: 0,
          freezeTimer: 0,
          poisonTimer: 0,
          poisonTickAccum: 0,
          poisonDps: 0,
          sleepTimer: 0,
          confuseTimer: 0,
          confusePhase: 0,
          statusVfxAccum: 0,
          shootTimer: 99,
          telegraphTimer: 0,
          fuseTimer: 0,
          fuseMax: 0,
          knockVx: 0,
          knockVy: 0,
          attackCycle: 0,
        });
      }
    }
    this.enemies = nextProxies;
  }

  private isPvpIntermission(): boolean {
    return this.gameMode === 'pvp' && (this.pvpAwaitingNextRound || this.pvpIntermissionTimer > 0);
  }

  private triggerLocalPvpElimination(): void {
    if (this.gameMode !== 'pvp' || this.pvpEliminated || this.isPvpIntermission()) return;
    this.hp = 0;
    this.pvpEliminated = true;
    this.coopDowned = true;
    this.clearPlayerStatuses();
    this.activeSupers = [];
    this.spawnRing(this.px, this.py, '#F43F5E', 52);
    this.spawnBurst(this.px, this.py, '#FB7185', 14);
    this.addDamageNumber(this.px, this.py - 34, 'ELIMINADO NA RODADA!', '#FB7185', 1.24);
    arenaCoopClient.sendPvpEliminated(this.pvpLastAttackerId ?? undefined, this.pvpRound);
    this.emitHud(true);
  }

  private handleIncomingPvpHit(fromPlayerId: string, hit: PvpHitPayload): void {
    if (
      this.gameMode !== 'pvp' ||
      this.state === 'GAME_OVER' ||
      this.pvpEliminated ||
      this.isPvpIntermission() ||
      (typeof hit.pvpRound === 'number' && hit.pvpRound !== this.pvpRound) ||
      this.isPlayerShadowDiving() ||
      this.isPlayerSwooping() ||
      this.isPlayerZoruaDashing()
    ) {
      return;
    }

    if (hit.status) {
      const dur = Math.min(2.0, Math.max(0.65, hit.statusDuration ?? 1.4));
      if (hit.status === 'brn') {
        this.applyBurnToPlayer(Math.min(2.8, dur + 1.0), 6);
      } else if (hit.status === 'psn') {
        this.applyPoisonToPlayer(Math.min(3.2, dur + 1.2), 5);
      } else if (hit.status === 'par') {
        this.applyParalyzeToPlayer(Math.min(2.8, dur + 0.8));
        if (hit.fromSuper) {
          this.pvpStunTimer = Math.max(this.pvpStunTimer, Math.min(1.3, dur));
          this.pvpSlowTimer = Math.max(this.pvpSlowTimer, dur);
        }
      } else if (hit.status === 'frz') {
        this.applyFreezeToPlayer(Math.min(1.2, dur));
        this.pvpStunTimer = Math.max(this.pvpStunTimer, Math.min(0.55, dur * 0.4));
        this.pvpSlowTimer = Math.max(this.pvpSlowTimer, dur);
      } else if (hit.status === 'slp') {
        this.applySleepToPlayer(Math.min(1.35, dur));
        this.pvpStunTimer = Math.max(this.pvpStunTimer, Math.min(0.6, dur * 0.45));
      } else if (hit.status === 'cnf') {
        this.applyConfuseToPlayer(Math.min(2.4, dur + 0.6));
      } else {
        this.pvpSlowTimer = Math.max(this.pvpSlowTimer, dur);
      }
      if (hit.status !== 'fnt') {
        this.spawnStatusBurst(this.px, this.py, hit.status, 5);
      }
      if (hit.damage <= 1) return;
    }

    if (this.hurtInvuln > 0 && !hit.fromSuper) {
      // Still apply strong telekinetic push if a second psychic orb lands during brief i-frames
      const rawKnock = Math.hypot(hit.knockVx, hit.knockVy);
      if (rawKnock >= 360) {
        this.pvpKnockVx += Math.max(-320, Math.min(320, hit.knockVx * 0.45));
        this.pvpKnockVy += Math.max(-320, Math.min(320, hit.knockVy * 0.45));
      }
      return;
    }

    const eff = getTypeEffectiveness(hit.attackType, this.starter.pokemonType, true);
    const finalDamage = Math.max(1, Math.round(hit.damage * eff.multiplier));
    const armorRes = this.absorbDamageWithArmor(finalDamage);
    if (
      armorRes.remaining > 0 &&
      this.starter.id === 'mimikyu' &&
      this.mimikyuDisguiseActive &&
      armorRes.remaining >= this.hp
    ) {
      this.mimikyuDisguiseActive = false;
      this.mimikyuFuryTimer = 5.0;
      this.hurtInvuln = 1.1;
      this.spawnRing(this.px, this.py, '#A855F7', 54);
      this.spawnBurst(this.px, this.py, '#E9D5FF', 12);
      this.addDamageNumber(this.px, this.py - 32, 'DISFARCE QUEBRADO!', '#C084FC', 1.2);
      soundEngine.playSuperReady();
      this.emitHud(true);
      return;
    }

    if (armorRes.remaining > 0) {
      this.hp = Math.max(0, this.hp - armorRes.remaining);
    }
    this.pvpLastAttackerId = fromPlayerId;
    this.pvpOutOfCombatTimer = 0;
    this.hurtInvuln = 0.14;
    this.playerHitFlash = 0.18;
    const knockScale = hit.fromSuper ? 0.95 : 0.8;
    const maxKnock = hit.fromSuper ? 980 : 580;
    this.pvpKnockVx += Math.max(-maxKnock, Math.min(maxKnock, hit.knockVx * knockScale));
    this.pvpKnockVy += Math.max(-maxKnock, Math.min(maxKnock, hit.knockVy * knockScale));
    if (Math.hypot(hit.knockVx, hit.knockVy) >= 360) {
      this.spawnRing(this.px, this.py, hit.color || '#F472B6', hit.fromSuper ? 56 : 36);
    }
    if (armorRes.remaining > 0) {
      this.triggerDamageScreenFeedback(
        armorRes.remaining,
        Boolean(hit.fromSuper || eff.tier === 'super'),
        false
      );
    } else {
      this.triggerShake(armorRes.brokeArmor ? 5.2 : 3.2, 0.14);
    }

    if (armorRes.remaining === 0) {
      this.addDamageNumber(this.px, this.py - 28, `-${armorRes.absorbed} ARMADURA`, '#CBD5E1', 1.04);
    } else {
      const label =
        eff.tier === 'super'
          ? `-${armorRes.remaining} SUPER!`
          : eff.tier === 'weak'
            ? `-${armorRes.remaining} RESIST.`
            : `-${armorRes.remaining}`;
      const labelColor =
        eff.tier === 'super' ? '#FB7185' : eff.tier === 'weak' ? '#93C5FD' : '#F87171';
      this.addDamageNumber(
        this.px,
        this.py - 28,
        label,
        labelColor,
        eff.tier === 'super' ? 1.2 : 1.04
      );
      soundEngine.playPlayerHurt();
    }

    // Report elimination immediately on lethal PvP hits (never wait for next RAF frame)
    if (this.hp <= 0) {
      this.triggerLocalPvpElimination();
      return;
    }
    this.emitHud(true);
  }

  private buildCoopWorldSnapshot(): CoopWorldSnapshot {
    return {
      wave: this.wave,
      arenaWaveTarget: this.arenaWaveTarget,
      arenaWaveSpawned: this.arenaWaveSpawned,
      arenaWaveKilled: this.arenaWaveKilled,
      koCount: this.koCount,
      score: this.computeScore(),
      elapsedSec: Math.round(this.elapsedSec * 10) / 10,
      bossesDefeated: this.bossesDefeated,
      megaBossesDefeated: this.megaBossesDefeated,
      enemies: this.enemies.map((e) => ({
        id: e.id,
        archId: e.archetype.id,
        isBoss: Boolean(e.archetype.isBoss),
        x: Math.round(e.x),
        y: Math.round(e.y),
        hp: Math.max(0, Math.ceil(e.hp)),
        maxHp: e.maxHp,
        dirRow: e.dirRow,
        hitFlash: e.hitFlashTimer > 0,
        statuses: this.getEnemyStatuses(e),
        isArenaBoss: e.isArenaBoss,
        fuseRatio: e.fuseMax > 0 && e.fuseTimer > 0 ? Math.max(0, 1 - e.fuseTimer / e.fuseMax) : undefined,
      })),
      enemyProjectiles: this.enemyProjectiles.slice(0, 60).map((ep) => ({
        x: Math.round(ep.x),
        y: Math.round(ep.y),
        vx: Math.round(ep.vx),
        vy: Math.round(ep.vy),
        radius: ep.radius,
        damage: ep.damage,
        color: ep.color,
        life: Math.round(ep.life * 100) / 100,
        inflictsBurn: ep.inflictsBurn,
        kind: ep.kind,
        attackType: ep.attackType,
      })),
      hazards: this.arenaHazards.slice(0, 24).map((h) => ({
        id: h.id,
        kind: h.kind,
        x: Math.round(h.x),
        y: Math.round(h.y),
        radius: h.radius,
        angle: Math.round(h.angle * 1000) / 1000,
        length: h.length,
        width: h.width,
        arms: h.arms,
        timer: Math.round(h.timer * 100) / 100,
        maxTimer: h.maxTimer,
        damage: h.damage,
        color: h.color,
        inflictsBurn: h.inflictsBurn,
        inflictsSlow: h.inflictsSlow,
        attackType: h.attackType,
      })),
    };
  }

  private applyCoopWorldSnapshot(snap: CoopWorldSnapshot): void {
    this.wave = snap.wave;
    this.arenaWaveTarget = snap.arenaWaveTarget;
    this.arenaWaveSpawned = snap.arenaWaveSpawned;
    this.arenaWaveKilled = snap.arenaWaveKilled;
    this.koCount = snap.koCount;
    this.coopRemoteScore = snap.score;
    this.bossesDefeated = snap.bossesDefeated;
    this.megaBossesDefeated = snap.megaBossesDefeated;

    const existingById = new Map<number, EnemyEntity>();
    for (const e of this.enemies) existingById.set(e.id, e);
    const seenIds = new Set<number>();
    const nextEnemies: EnemyEntity[] = [];

    for (const se of snap.enemies) {
      seenIds.add(se.id);
      const existing = existingById.get(se.id);
      if (existing) {
        existing.syncTargetX = se.x;
        existing.syncTargetY = se.y;
        existing.hp = se.hp;
        existing.maxHp = se.maxHp;
        existing.dirRow = se.dirRow;
        if (se.hitFlash) existing.hitFlashTimer = Math.max(existing.hitFlashTimer, 0.1);
        existing.burnTimer = se.statuses.includes('brn') ? 1 : 0;
        existing.paralyzeTimer = se.statuses.includes('par') ? 1 : 0;
        existing.freezeTimer = se.statuses.includes('frz') ? 1 : 0;
        existing.poisonTimer = se.statuses.includes('psn') ? 1 : 0;
        existing.sleepTimer = se.statuses.includes('slp') ? 1 : 0;
        existing.confuseTimer = se.statuses.includes('cnf') ? 1 : 0;
        if (typeof se.fuseRatio === 'number') {
          existing.fuseMax = 1;
          existing.fuseTimer = Math.max(0.02, 1 - se.fuseRatio);
        } else {
          existing.fuseTimer = 0;
        }
        nextEnemies.push(existing);
      } else {
        const archetype =
          (se.isBoss
            ? BOSS_ARCHETYPES.find((b) => b.id === se.archId)
            : ENEMY_ARCHETYPES.find((a) => a.id === se.archId)) ??
          BOSS_ARCHETYPES.find((b) => b.id === se.archId) ??
          ENEMY_ARCHETYPES[0];
        this.encounteredDex.add(archetype.dexId);
        nextEnemies.push({
          id: se.id,
          archetype,
          x: se.x,
          y: se.y,
          syncTargetX: se.x,
          syncTargetY: se.y,
          vx: 0,
          vy: 0,
          hp: se.hp,
          maxHp: se.maxHp,
          dirRow: se.dirRow,
          animTime: Math.random() * 2,
          hitFlashTimer: se.hitFlash ? 0.1 : 0,
          slowTimer: 0,
          burnTimer: se.statuses.includes('brn') ? 1 : 0,
          burnTickAccum: 0,
          burnDps: 0,
          paralyzeTimer: se.statuses.includes('par') ? 1 : 0,
          paralyzeStunTimer: 0,
          paralyzeNextJolt: 0,
          freezeTimer: se.statuses.includes('frz') ? 1 : 0,
          poisonTimer: se.statuses.includes('psn') ? 1 : 0,
          poisonTickAccum: 0,
          poisonDps: 0,
          sleepTimer: se.statuses.includes('slp') ? 1 : 0,
          confuseTimer: se.statuses.includes('cnf') ? 1 : 0,
          confusePhase: 0,
          statusVfxAccum: 0,
          shootTimer: 2,
          telegraphTimer: 0,
          fuseTimer: typeof se.fuseRatio === 'number' ? Math.max(0.02, 1 - se.fuseRatio) : 0,
          fuseMax: typeof se.fuseRatio === 'number' ? 1 : 0,
          knockVx: 0,
          knockVy: 0,
          attackCycle: 0,
          isArenaBoss: se.isArenaBoss,
        });
      }
    }

    // Visual KO pop for enemies that were eliminated on the Host since last snapshot
    for (const old of this.enemies) {
      if (!seenIds.has(old.id)) {
        this.spawnBurst(old.x, old.y, old.archetype.fallbackColor, old.archetype.isBoss ? 16 : 6);
        if (old.archetype.isBoss) {
          this.spawnRing(old.x, old.y, '#FACC15', 96);
        }
      }
    }
    this.enemies = nextEnemies;

    this.enemyProjectiles = snap.enemyProjectiles.map((ep) => ({
      x: ep.x,
      y: ep.y,
      vx: ep.vx,
      vy: ep.vy,
      radius: ep.radius,
      damage: ep.damage,
      color: ep.color,
      life: ep.life,
      inflictsBurn: ep.inflictsBurn,
      kind: ep.kind,
      attackType: ep.attackType,
    }));

    this.arenaHazards = snap.hazards.map((h) => ({
      id: h.id,
      kind: h.kind,
      x: h.x,
      y: h.y,
      radius: h.radius,
      angle: h.angle,
      length: h.length,
      width: h.width,
      arms: h.arms,
      timer: h.timer,
      maxTimer: h.maxTimer,
      damage: h.damage,
      color: h.color,
      inflictsBurn: h.inflictsBurn,
      inflictsSlow: h.inflictsSlow,
      attackType: h.attackType,
    }));
  }

  private applyCoopClientHit(hit: CoopClientHitPayload): void {
    if (!this.coopIsHost) return;
    const idx = this.enemies.findIndex((e) => e.id === hit.enemyId);
    if (idx === -1) return;
    const target = this.enemies[idx];
    if (target.hp <= 0) return;

    this.damageEnemy(
      target,
      hit.damage,
      hit.color,
      hit.knockVx,
      hit.knockVy,
      hit.isCrit,
      true,
      false,
      undefined,
      hit.attackType
    );

    if (target.hp <= 0) {
      this.handleEnemyDefeat(target);
      this.enemies.splice(idx, 1);
    }
  }

  private handleCoopServerMessage(msg: CoopServerMessage): void {
    if (!this.coopRoom) return;

    switch (msg.type) {
      case 'room_rejoined': {
        this.coopRoom = msg.room;
        this.coopPlayerId = msg.playerId;
        this.coopIsHost = msg.room.hostId === msg.playerId;
        this.coopPlayerCount = Math.max(1, msg.room.players.length);
        if (this.gameMode === 'pvp') {
          if (typeof msg.room.pvpRound === 'number') this.pvpRound = msg.room.pvpRound;
          const minRequiredRounds = msg.room.players.length >= 3 ? 5 : 3;
          if (typeof msg.room.pvpMaxRounds === 'number') {
            this.pvpMaxRounds = Math.max(minRequiredRounds, msg.room.pvpMaxRounds);
          }
          if (msg.room.pvpRoundWins) this.pvpRoundWins = { ...msg.room.pvpRoundWins };
          this.pvpAwaitingNextRound = Boolean(msg.pvpRoundTransitioning);
          if (!this.pvpAwaitingNextRound) {
            this.pvpIntermissionTimer = 0;
            this.pvpIntermissionText = undefined;
          }
          if (msg.pvpAlive === false && !this.pvpEliminated) {
            this.pvpEliminated = true;
            this.coopDowned = true;
            this.hp = 0;
          }
          this.syncPvpRivalProxies();
        }
        this.addDamageNumber(this.px, this.py - 40, 'RECONECTADO!', '#4ADE80', 1.15);
        this.emitHud(true);
        break;
      }

      case 'room_updated':
      case 'host_changed': {
        this.coopRoom = msg.room;
        const wasHost = this.coopIsHost;
        this.coopIsHost = msg.room.hostId === this.coopPlayerId;
        this.coopPlayerCount = Math.max(1, msg.room.players.length);
        const activeIds = new Set(msg.room.players.map((p) => p.id));
        for (const id of Array.from(this.remotePlayers.keys())) {
          if (!activeIds.has(id)) {
            this.remotePlayers.delete(id);
          }
        }
        for (const p of msg.room.players) {
          const ally = this.remotePlayers.get(p.id);
          if (ally) ally.isHost = p.id === msg.room.hostId;
        }
        if (this.gameMode === 'pvp') {
          this.syncPvpRivalProxies();
        }
        if (!wasHost && this.coopIsHost) {
          this.addDamageNumber(this.px, this.py - 40, 'VOCÊ É O NOVO LÍDER!', '#FACC15', 1.15);
        }
        this.emitHud(true);
        break;
      }

      case 'player_state': {
        const s = msg.state;
        if (s.id === this.coopPlayerId) return;
        if (
          this.gameMode === 'pvp' &&
          typeof s.pvpRound === 'number' &&
          s.pvpRound !== this.pvpRound
        ) {
          return;
        }
        const existing = this.remotePlayers.get(s.id);
        if (existing) {
          existing.targetX = s.x;
          existing.targetY = s.y;
          existing.dirRow = s.dirRow;
          existing.hp = s.hp;
          existing.maxHp = s.maxHp;
          existing.armorHp = s.armorHp ?? 0;
          existing.armorMaxHp = s.armorMaxHp ?? 0;
          existing.downed = s.downed;
          if (!s.downed) existing.reviveProgress = 0;
          if (existing.visualDexId !== s.visualDexId || existing.isShiny !== s.isShiny) {
            existing.visualDexId = s.visualDexId;
            existing.visualPokeApiSpriteId = s.visualPokeApiSpriteId;
            existing.visualColor = s.visualColor;
            existing.visualName = s.visualName;
            existing.isShiny = s.isShiny;
            spriteCollab.getSheet(s.visualDexId, s.isShiny, s.visualPokeApiSpriteId);
          }
          existing.projectiles = Array.isArray(s.projectiles)
            ? s.projectiles.map((rp) => ({ ...rp }))
            : [];
          existing.activeSupers = Array.isArray(s.activeSupers)
            ? (s.activeSupers as unknown as ActiveSuperEffect[])
            : [];
          existing.meteors = Array.isArray(s.meteors)
            ? s.meteors.map((rm) => ({ ...rm }))
            : [];
          existing.wisp = s.wisp ? { ...s.wisp } : undefined;
        }
        break;
      }

      case 'player_fx': {
        const fx: CoopPlayerFxPayload = msg.fx;
        if (fx.kind === 'melee_slash') {
          const dur = Math.max(0.08, Math.min(0.4, fx.duration ?? 0.18));
          this.meleeSlashes.push({
            x: fx.x,
            y: fx.y,
            angle: fx.angle ?? 0,
            range: fx.range ?? 68,
            halfArc: fx.halfArc ?? 1.15,
            sweepDir: fx.sweepDir ?? 1,
            isCross: Boolean(fx.isCross),
            life: dur,
            maxLife: dur,
            style: fx.style ?? 'scyther',
            isShiny: Boolean(fx.isShiny),
            isRemote: true,
          });
        } else if (fx.kind === 'bolt' && fx.tx !== undefined && fx.ty !== undefined) {
          this.pushParticle(
            {
              x: fx.x,
              y: fx.y,
              tx: fx.tx,
              ty: fx.ty,
              vx: 0,
              vy: 0,
              size: 3.5,
              life: 0.22,
              maxLife: 0.22,
              color: fx.color || '#FDE047',
              shape: 'bolt',
            },
            true
          );
          this.spawnRing(fx.tx, fx.ty, fx.color || '#FACC15', fx.radius ?? 32);
        } else if (fx.kind === 'super_ring') {
          this.spawnRing(fx.x, fx.y, fx.color, fx.radius ?? 86);
          this.spawnBurst(fx.x, fx.y, fx.color, 12);
        } else if (fx.kind === 'ring') {
          this.spawnRing(fx.x, fx.y, fx.color, fx.radius ?? 36);
        } else {
          this.spawnBurst(fx.x, fx.y, fx.color, 6);
        }
        break;
      }

      case 'client_hit': {
        if (this.coopIsHost) {
          this.applyCoopClientHit(msg.hit);
        }
        break;
      }

      case 'world_snapshot': {
        if (!this.coopIsHost) {
          this.applyCoopWorldSnapshot(msg.snapshot);
        }
        break;
      }

      case 'wave_upgrade_open': {
        this.coopWaitingUpgradeCount = msg.waitingPlayerIds.length;
        this.coopWaitingWaveAdvance = true;
        this.openArenaWaveUpgradeModal();
        break;
      }

      case 'wave_upgrade_progress': {
        this.coopWaitingUpgradeCount = msg.waitingPlayerIds.length;
        this.emitHud(true);
        break;
      }

      case 'wave_advance': {
        const banner = this.coopPendingBannerZone;
        this.coopPendingBannerZone = undefined;
        this.advanceToNextArenaWave(banner);
        break;
      }

      case 'ally_revived': {
        if (msg.targetId === this.coopPlayerId) {
          this.coopDowned = false;
          this.coopReviveProgress = 0;
          this.hp = Math.max(1, Math.round(this.maxHp * 0.55));
          this.hurtInvuln = 2.0;
          this.spawnRing(this.px, this.py, '#4ADE80', 64);
          this.spawnBurst(this.px, this.py, '#86EFAC', 14);
          this.addDamageNumber(
            this.px,
            this.py - 36,
            `REVIVIDO POR ${msg.byName}!`,
            '#4ADE80',
            1.22
          );
          soundEngine.playHealBerry();
          this.emitHud(true);
        } else {
          const ally = this.remotePlayers.get(msg.targetId);
          if (ally) {
            ally.downed = false;
            ally.reviveProgress = 0;
            this.spawnRing(ally.x, ally.y, '#4ADE80', 54);
          }
        }
        break;
      }

      case 'match_over': {
        this.finishRun(msg.reason);
        break;
      }

      case 'pvp_hit': {
        this.handleIncomingPvpHit(msg.fromPlayerId, msg.hit);
        break;
      }

      case 'pvp_proj': {
        if (this.gameMode !== 'pvp') break;
        const p: PvpProjPayload = msg.proj;
        this.pvpRemoteProjectiles.push({
          kind: p.kind as ProjectileVisualKind,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          life: Math.min(2.2, Math.max(0.15, p.life)),
          color: p.color,
          spinAngle: p.spinAngle,
        });
        break;
      }

      case 'pvp_player_out': {
        if (this.gameMode !== 'pvp') break;
        const victim = this.remotePlayers.get(msg.victimId);
        if (victim) {
          victim.downed = true;
          victim.hp = 0;
          this.spawnRing(victim.x, victim.y, '#F43F5E', 58);
          this.spawnBurst(victim.x, victim.y, '#FB7185', 14);
        }
        if (msg.killerId && msg.killerId === this.coopPlayerId) {
          this.koCount += 1;
          this.addDamageNumber(this.px, this.py - 42, 'ELIMINAÇÃO! +1 KO', '#FDE047', 1.26);
          soundEngine.playWaveClear();
        }
        this.syncPvpRivalProxies();
        this.emitHud(true);
        break;
      }

      case 'pvp_round_end': {
        if (this.gameMode !== 'pvp') break;
        this.pvpRound = msg.round;
        this.pvpMaxRounds = msg.maxRounds;
        this.pvpRoundWins = { ...msg.roundWins };
        this.pvpAwaitingNextRound = true;
        this.pvpIntermissionTimer = Math.max(1.5, msg.nextRoundInSec);
        const iWonRound = Boolean(msg.winnerId && msg.winnerId === this.coopPlayerId);
        const isRoundDraw = !msg.winnerId;
        this.pvpIntermissionText = msg.isTiebreakerNext
          ? `Empate na liderança! Rodada de Desempate (${msg.round + 1}/${msg.maxRounds})...`
          : msg.round >= msg.maxRounds
            ? isRoundDraw
              ? `Rodada ${msg.round}/${msg.maxRounds} empatada! Encerrando partida...`
              : iWonRound
                ? `Vitória na Rodada ${msg.round}/${msg.maxRounds}! Encerrando partida...`
                : `Rodada ${msg.round}/${msg.maxRounds} · Vencedor: ${msg.winnerName}! Encerrando partida...`
            : isRoundDraw
              ? `Rodada ${msg.round}/${msg.maxRounds} empatada! Próxima rodada...`
              : iWonRound
                ? `Vitória na Rodada ${msg.round}/${msg.maxRounds}! Próxima rodada...`
                : `Rodada ${msg.round}/${msg.maxRounds} vencida por ${msg.winnerName}! Próxima rodada...`;
        this.projectiles = [];
        this.pvpRemoteProjectiles = [];
        this.activeSupers = [];
        this.meleeSlashes = [];
        this.playerArmorHp = 0;
        this.playerArmorMaxHp = 0;
        for (const rival of this.remotePlayers.values()) {
          rival.projectiles = [];
          rival.activeSupers = [];
          rival.meteors = [];
          rival.armorHp = 0;
          rival.armorMaxHp = 0;
        }
        this.clearPlayerStatuses();
        if (iWonRound) {
          this.spawnRing(this.px, this.py, '#FACC15', 74);
          this.addDamageNumber(
            this.px,
            this.py - 44,
            `VITÓRIA NA RODADA ${msg.round}!`,
            '#FDE047',
            1.28
          );
        }
        soundEngine.playWaveClear();
        this.callbacks.onWaveBanner(
          msg.round,
          msg.isTiebreakerNext
            ? `EMPATE! Rodada de Desempate em breve...`
            : iWonRound
              ? `VITÓRIA NA RODADA ${msg.round}/${msg.maxRounds}!`
              : isRoundDraw
                ? `Rodada ${msg.round}/${msg.maxRounds} · Empate na Rodada`
                : `Rodada ${msg.round}/${msg.maxRounds} · Vencedor: ${msg.winnerName}`
        );
        this.emitHud(true);
        break;
      }

      case 'pvp_round_start': {
        if (this.gameMode !== 'pvp') break;
        this.pvpRound = msg.round;
        this.pvpMaxRounds = msg.maxRounds;
        this.pvpRoundWins = { ...msg.roundWins };
        this.pvpAwaitingNextRound = false;
        this.pvpIntermissionTimer = 0;
        this.pvpIntermissionText = undefined;
        this.pvpEliminated = false;
        this.coopDowned = false;
        this.hp = this.maxHp;
        this.playerArmorHp = 0;
        this.playerArmorMaxHp = 0;
        this.caterpieCocoonTimer = 0;
        this.snorlaxSleepTimer = 0;
        this.mimikyuDisguiseActive = this.starter.id === 'mimikyu';
        this.mimikyuFuryTimer = 0;
        this.weavileStealthTimer = 0;
        this.weavileFreezeNextHit = false;
        this.volcaronaDanceStacks = 0;
        this.volcaronaDanceTimer = 0;
        this.garchompBurrowTimer = 0;
        this.salamenceFlightTimer = 0;
        this.dragapultBarrageTimer = 0;
        this.baxcaliburRushTimer = 0;
        this.baxcaliburVulnTimer = 0;
        this.giratinaVanishTimer = 0;
        this.annihilapeRage = 0;
        this.groundPatches = [];
        if (this.starter.id === 'ditto') {
          this.dittoTransformId = null;
          this.dittoTransformTimer = 0;
          this.activeVisualDexId = this.starter.dexId;
          this.activePokeApiSpriteId = this.starter.pokeApiSpriteId;
          this.activeVisualColor = this.isShinyRun
            ? this.starter.shinyFallbackColor
            : this.starter.fallbackColor;
          this.activeDisplayName = this.starter.name;
          this.superCharge = 100;
          this.superReadyNotified = true;
          this.pvpMaxAmmo = getPvpMaxAmmo('ditto');
          this.pvpReloadSec = getPvpReloadSec(this.starter);
        }
        this.pvpAmmo = this.pvpMaxAmmo;
        this.pvpOutOfCombatTimer = 0;
        this.pvpLastAttackerId = null;
        this.pvpKnockVx = 0;
        this.pvpKnockVy = 0;
        this.pvpSlowTimer = 0;
        this.pvpStunTimer = 0;
        this.clearPlayerStatuses();
        this.hurtInvuln = 1.5;
        this.projectiles = [];
        this.pvpRemoteProjectiles = [];
        this.activeSupers = [];
        this.meleeSlashes = [];

        const spawnMap = new Map(msg.spawns.map((s) => [s.playerId, s]));
        const mySpawn = this.coopPlayerId ? spawnMap.get(this.coopPlayerId) : undefined;
        if (mySpawn) {
          this.px = mySpawn.x;
          this.py = mySpawn.y;
          this.camX = this.px;
          this.camY = this.py;
        }
        for (const rival of this.remotePlayers.values()) {
          rival.downed = false;
          rival.hp = rival.maxHp;
          rival.armorHp = 0;
          rival.armorMaxHp = 0;
          rival.projectiles = [];
          rival.activeSupers = [];
          rival.meteors = [];
          const rsp = spawnMap.get(rival.id);
          if (rsp) {
            rival.x = rsp.x;
            rival.y = rsp.y;
            rival.targetX = rsp.x;
            rival.targetY = rsp.y;
          }
        }
        this.syncPvpRivalProxies();
        this.spawnRing(this.px, this.py, '#FACC15', 56);
        this.callbacks.onWaveBanner(
          msg.round,
          msg.isTiebreaker
            ? `DESEMPATE · Rodada ${msg.round}/${msg.maxRounds} · LUTEM!`
            : `Rodada ${msg.round}/${msg.maxRounds} · LUTEM!`
        );
        this.emitHud(true);
        break;
      }

      case 'pvp_match_over': {
        if (this.gameMode !== 'pvp') break;
        this.pvpAwaitingNextRound = false;
        this.pvpRound = Math.max(this.pvpRound, msg.totalRounds);
        this.pvpRoundWins = { ...msg.roundWins };
        this.pvpWinnerName = msg.winnerName;
        this.pvpWon = Boolean(msg.winnerId && msg.winnerId === this.coopPlayerId);
        this.finishRun(this.pvpWon ? 'victory' : 'defeat');
        break;
      }
    }
  }

  private drawRemoteAlly(ctx: CanvasRenderingContext2D, ally: RemoteAllyEntity): void {
    const isPvpRival = this.gameMode === 'pvp';
    if (isPvpRival && ally.downed) return;
    if (ally.activeSupers.some((eff) => eff.kind === 'shadow_dive')) return;

    ctx.save();

    // Subtle ally ring on ground (distinct rival target ring in PvP!)
    if (isPvpRival) {
      ctx.strokeStyle = this.colorblindMode
        ? 'rgba(249, 115, 22, 0.94)'
        : 'rgba(244, 63, 94, 0.85)';
      ctx.lineWidth = this.colorblindMode ? 2.8 : 2.4;
      if (this.colorblindMode) ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(ally.x, ally.y + 13, 18, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (this.colorblindMode) ctx.setLineDash([]);
    } else if (ally.downed) {
      const pulse = 0.65 + 0.35 * Math.sin(this.ambientTime * 6);
      ctx.strokeStyle = this.colorblindMode
        ? `rgba(251, 146, 60, ${pulse.toFixed(2)})`
        : `rgba(251, 113, 133, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(ally.x, ally.y + 4, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (ally.reviveProgress > 0) {
        ctx.strokeStyle = this.colorblindMode ? '#38BDF8' : '#4ADE80';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(
          ally.x,
          ally.y + 4,
          34,
          -Math.PI * 0.5,
          -Math.PI * 0.5 + Math.PI * 2 * ally.reviveProgress
        );
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = ally.isHost ? 'rgba(250, 204, 21, 0.55)' : 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ally.x, ally.y + 13, 16, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(ally.x, ally.y + 13, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (ally.downed) {
      ctx.globalAlpha = 0.52;
    }

    const proxyHitFlash = isPvpRival
      ? this.enemies.some((e) => e.pvpPlayerId === ally.id && e.hitFlashTimer > 0)
      : false;

    spriteCollab.drawSprite(
      ctx,
      ally.visualDexId,
      ally.x,
      ally.y,
      ally.dirRow,
      ally.walkAnimTime,
      2.0,
      ally.visualColor,
      15,
      proxyHitFlash,
      ally.isShiny,
      ally.visualPokeApiSpriteId
    );

    ctx.globalAlpha = 1;

    // Compact nameplate & HP bar
    const labelY = ally.y - 30;
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const pvpWins = isPvpRival ? this.pvpRoundWins[ally.id] ?? 0 : 0;
    const tag = isPvpRival
      ? `${ally.name} · ${pvpWins}V`
      : ally.downed
        ? translateGameText(`${ally.name} (CAÍDO)`, this.language)
        : ally.name;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(7, 13, 15, 0.9)';
    ctx.strokeText(tag, ally.x, labelY);
    ctx.fillStyle = isPvpRival
      ? this.colorblindMode
        ? '#FDBA74'
        : '#FDA4AF'
      : ally.downed
        ? this.colorblindMode
          ? '#FDBA74'
          : '#FDA4AF'
        : ally.isHost
          ? '#FDE047'
          : '#7DD3FC';
    ctx.fillText(tag, ally.x, labelY);

    const barW = 36;
    const barH = 4.5;
    const barX = ally.x - barW * 0.5;
    const barY = labelY + 2;
    if (ally.armorHp && ally.armorHp > 0 && ally.armorMaxHp && ally.armorMaxHp > 0) {
      const aPct = Math.max(0, Math.min(1, ally.armorHp / ally.armorMaxHp));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(barX - 1, barY - 5, barW + 2, 4);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(barX, barY - 4.5, barW * aPct, 3);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(barX, barY - 4.5, barW * aPct, 1);
    }
    const pct = Math.max(0, Math.min(1, ally.hp / Math.max(1, ally.maxHp)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
    ctx.fillStyle = isPvpRival
      ? this.colorblindMode
        ? '#F97316'
        : '#F43F5E'
      : ally.downed
        ? this.colorblindMode
          ? '#FB923C'
          : '#FB7185'
        : pct > 0.45
          ? this.colorblindMode
            ? '#38BDF8'
            : '#4ADE80'
          : '#FACC15';
    ctx.fillRect(barX, barY, barW * pct, barH);

    ctx.restore();
  }
}
