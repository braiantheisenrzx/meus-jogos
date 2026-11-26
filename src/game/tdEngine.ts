import { soundEngine } from './audio';
import { MAX_GAME_WAVE, STARTERS } from './constants';
import { spriteCollab } from './spriteLoader';
import { getPokemonUpgrades } from './storage';
import {
  TD_BASE_EGG_HP,
  TD_EGG_ACTION_COOLDOWN_SEC,
  TD_EGG_ACTION_COST,
  TD_ENEMY_CATALOG,
  TD_NEST_POS,
  TD_NEST_RADIUS,
  TD_OBSTACLES,
  TD_PATH_HALF_WIDTH,
  TD_PATH_WAYPOINTS,
  TD_STARTING_GOLD,
  TD_TOWER_DEFS,
  TD_TOWER_FOOTPRINT_RADIUS,
  TD_WORLD_H,
  TD_WORLD_W,
  TdEnemySpec,
  TdPoint,
  buildTdWave,
} from './tdConstants';
import {
  GameMode,
  GameState,
  PlayerProgress,
  PokemonTypeId,
  StarterId,
  TdHudSnapshot,
  TdPlacedTowerSnapshot,
  TdTargetMode,
} from './types';
import { CombatTypeId, getTypeEffectiveness } from './typeEffectiveness';
import { clientToCanvasLocal, getLogicalElementSize } from './viewportTransform';

interface TdPathSegment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  dx: number;
  dy: number;
  len: number;
  startDist: number;
}

interface TdEnemyEntity {
  id: number;
  spec: TdEnemySpec;
  x: number;
  y: number;
  dirRow: number;
  progressPx: number;
  hp: number;
  maxHp: number;
  speed: number;
  slowTimer: number;
  slowFactor: number;
  freezeTimer: number;
  burnTimer: number;
  burnDps: number;
  poisonTimer: number;
  poisonDps: number;
  hitFlashTimer: number;
  waveScale: number;
}

interface TdPlacedTower {
  id: number;
  starterId: StarterId;
  x: number;
  y: number;
  tier: number;
  targeting: TdTargetMode;
  cooldownTimer: number;
  attackAnimTimer: number;
  facingAngle: number;
  dirRow: number;
  kills: number;
  damageDealt: number;
  totalInvested: number;
  isShiny: boolean;
  hasCamoAuraBuff: boolean;
}

interface TdProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind:
    | 'bolt'
    | 'electric_line'
    | 'fire'
    | 'leaf'
    | 'water'
    | 'star'
    | 'aura'
    | 'psychic'
    | 'shadow'
    | 'dragon'
    | 'crescent'
    | 'feather'
    | 'mud_splat'
    | 'divine_orb'
    | 'water_shuriken'
    | 'iron_spike'
    | 'bone'
    | 'electric_orb';
  color: string;
  radius: number;
  damage: number;
  bossDamageMult: number;
  pierceLeft: number;
  splashRadius: number;
  slowFactor: number;
  slowDuration: number;
  freezeDuration: number;
  burnDps: number;
  poisonDps: number;
  knockbackPx: number;
  canHitArmored: boolean;
  canDetectCamo: boolean;
  pokemonType: PokemonTypeId;
  sourceTowerId: number;
  targetEnemyId: number | null;
  homing: boolean;
  hitEnemyIds: Set<number>;
  life: number;
  maxLife?: number;
  returning?: boolean;
  originX?: number;
  originY?: number;
}

interface TdVisualEffect {
  kind: 'ring' | 'slash' | 'lightning' | 'text';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  maxRadius: number;
  color: string;
  angle?: number;
  text?: string;
  life: number;
  maxLife: number;
}

interface TdSpawnEvent {
  timeOffset: number;
  enemyId: string;
}

export interface TdEngineCallbacks {
  onHudUpdate: (snapshot: TdHudSnapshot) => void;
  onWaveBanner: (
    wave: number,
    zoneName: string,
    bossName?: string,
    isMegaBoss?: boolean
  ) => void;
  onRunOver: (payload: {
    mode: GameMode;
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
    endReason: 'defeat' | 'victory' | 'extracted';
  }) => void;
}

function distPointToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  const cx = ax + t * vx;
  const cy = ay + t * vy;
  return Math.hypot(px - cx, py - cy);
}

export class TowerDefenseEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  private callbacks: TdEngineCallbacks;
  private progress: PlayerProgress;

  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private lastTs = 0;

  private viewWidth = 960;
  private viewHeight = 600;
  private dpr = 1;
  private boardScale = 1;
  private userZoom = 1;
  private boardOffsetX = 0;
  private boardOffsetY = 0;

  private pathSegments: TdPathSegment[] = [];
  private totalPathLen = 1;

  private state: GameState = 'TITLE_MENU';
  private activeStarterId: StarterId = 'pikachu';
  private activeIsShiny = false;

  private wave = 1;
  private eggHp = TD_BASE_EGG_HP;
  private maxEggHp = TD_BASE_EGG_HP;
  private eggShield = 0;
  private eggHitFlash = 0;
  private eggWobble = 0;
  private eggActionCooldown = 0;

  private tdGold = TD_STARTING_GOLD;
  private score = 0;
  private koCount = 0;
  private bossesDefeated = 0;
  private coinsRun = 0;
  private elapsedSec = 0;
  private animTimeSec = 0;
  private reducedMotion = false;

  private autoWave = false;
  private speedMultiplier: 1 | 2 = 1;
  private waveActive = false;
  private waveSpawnQueue: TdSpawnEvent[] = [];
  private waveSpawnElapsed = 0;
  private currentWaveClearBonus = 40;
  private currentWaveModifierHint: string | null = null;
  private autoWaveDelay = 0;

  private nextTowerId = 1;
  private nextEnemyId = 1;
  private towers: TdPlacedTower[] = [];
  private enemies: TdEnemyEntity[] = [];
  private projectiles: TdProjectile[] = [];
  private effects: TdVisualEffect[] = [];
  private encounteredDexIds = new Set<string>();

  private placingStarterId: StarterId | null = null;
  private hoverWorldPos: TdPoint | null = null;
  private hoverValid = false;
  private selectedTowerId: number | null = null;

  private hudEmitAccum = 0;
  private effTextCooldown = 0;
  private destroyed = false;

  private grassDecor: Array<{ x: number; y: number; color: string; size: number }> = [];

  constructor(
    canvas: HTMLCanvasElement,
    initialProgress: PlayerProgress,
    callbacks: TdEngineCallbacks
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for TowerDefenseEngine.');
    }
    this.ctx = ctx;

    this.progress = initialProgress;
    this.callbacks = callbacks;

    this.buildPathSegments();
    this.buildGrassDecor();
    this.bindEvents();
    this.updateViewportMetrics();
    this.lastTs = performance.now();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  private buildPathSegments(): void {
    this.pathSegments = [];
    let accum = 0;
    for (let i = 0; i < TD_PATH_WAYPOINTS.length - 1; i++) {
      const a = TD_PATH_WAYPOINTS[i];
      const b = TD_PATH_WAYPOINTS[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      this.pathSegments.push({
        ax: a.x,
        ay: a.y,
        bx: b.x,
        by: b.y,
        dx: dx / len,
        dy: dy / len,
        len,
        startDist: accum,
      });
      accum += len;
    }
    this.totalPathLen = Math.max(1, accum);
  }

  private buildGrassDecor(): void {
    this.grassDecor = [];
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const palette = ['#244632', '#2E583D', '#376A49', '#4A7C44', '#D9B44A'];
    for (let i = 0; i < 110; i++) {
      const x = Math.round(16 + rand() * (TD_WORLD_W - 32));
      const y = Math.round(16 + rand() * (TD_WORLD_H - 32));
      if (this.distanceToPath(x, y) < TD_PATH_HALF_WIDTH + 10) continue;
      this.grassDecor.push({
        x,
        y,
        color: i % 19 === 0 ? palette[4] : palette[i % 4],
        size: i % 19 === 0 ? 3 : 2 + (i % 3),
      });
    }
  }

  private bindEvents(): void {
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateViewportMetrics());
      this.resizeObserver.observe(this.canvas);
    }
    window.addEventListener('resize', this.handleWindowResize);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  public resize(): void {
    this.updateViewportMetrics();
  }

  public setDisplayZoom(zoom: number): void {
    const clamped = Math.max(0.75, Math.min(1.3, Number.isFinite(zoom) ? zoom : 1));
    if (Math.abs(this.userZoom - clamped) < 0.001) return;
    this.userZoom = clamped;
    this.updateViewportMetrics();
    if (this.state !== 'TITLE_MENU') {
      this.render();
    }
  }

  public setReducedMotion(enabled: boolean): void {
    const next = Boolean(enabled);
    if (this.reducedMotion === next) return;
    this.reducedMotion = next;
    this.updateViewportMetrics();
    if (this.state !== 'TITLE_MENU') {
      this.render();
    }
  }

  private handleWindowResize = (): void => {
    this.updateViewportMetrics();
  };

  private updateViewportMetrics(): void {
    const size = getLogicalElementSize(
      this.canvas.parentElement ?? this.canvas,
      window.innerWidth,
      window.innerHeight
    );
    const w = Math.max(320, Math.floor(size.width));
    const h = Math.max(260, Math.floor(size.height));
    const maxDpr = this.reducedMotion ? 1.5 : 2;
    const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);

    this.viewWidth = w;
    this.viewHeight = h;
    this.dpr = dpr;

    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);

    // Reserve clean HUD clearance at top and bottom Tower Dock so entire path is visible
    const isNarrow = w < 640;
    const isCompactH = h < 450;
    const topInset = isCompactH ? 48 : isNarrow ? 56 : 58;
    const bottomInset = isCompactH ? 106 : isNarrow ? 128 : 132;
    const sideInset = isNarrow ? 6 : 16;

    const availW = Math.max(240, w - sideInset * 2);
    const availH = Math.max(140, h - topInset - bottomInset);

    const fitScale = Math.min(availW / TD_WORLD_W, availH / TD_WORLD_H);
    this.boardScale = fitScale * this.userZoom;
    this.boardOffsetX = (w - TD_WORLD_W * this.boardScale) * 0.5;
    this.boardOffsetY = topInset + (availH - TD_WORLD_H * this.boardScale) * 0.5;
  }

  private screenToWorld(clientX: number, clientY: number): TdPoint {
    const local = clientToCanvasLocal(this.canvas, clientX, clientY);
    return {
      x: (local.x - this.boardOffsetX) / Math.max(0.05, this.boardScale),
      y: (local.y - this.boardOffsetY) / Math.max(0.05, this.boardScale),
    };
  }

  private distanceToPath(x: number, y: number): number {
    let minD = Infinity;
    for (const seg of this.pathSegments) {
      const d = distPointToSegment(x, y, seg.ax, seg.ay, seg.bx, seg.by);
      if (d < minD) minD = d;
    }
    return minD;
  }

  private canPlaceTowerAt(x: number, y: number): boolean {
    if (
      x < TD_TOWER_FOOTPRINT_RADIUS + 8 ||
      x > TD_WORLD_W - TD_TOWER_FOOTPRINT_RADIUS - 8 ||
      y < TD_TOWER_FOOTPRINT_RADIUS + 8 ||
      y > TD_WORLD_H - TD_TOWER_FOOTPRINT_RADIUS - 8
    ) {
      return false;
    }
    if (this.distanceToPath(x, y) < TD_PATH_HALF_WIDTH + TD_TOWER_FOOTPRINT_RADIUS - 2) {
      return false;
    }
    if (
      Math.hypot(x - TD_NEST_POS.x, y - TD_NEST_POS.y) <
      TD_NEST_RADIUS + TD_TOWER_FOOTPRINT_RADIUS - 4
    ) {
      return false;
    }
    for (const obs of TD_OBSTACLES) {
      if (Math.hypot(x - obs.x, y - obs.y) < obs.radius + TD_TOWER_FOOTPRINT_RADIUS - 3) {
        return false;
      }
    }
    for (const t of this.towers) {
      if (Math.hypot(x - t.x, y - t.y) < TD_TOWER_FOOTPRINT_RADIUS * 2 - 4) {
        return false;
      }
    }
    return true;
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.state !== 'PLAYING' || !this.placingStarterId) return;
    const pt = this.screenToWorld(e.clientX, e.clientY);
    this.hoverWorldPos = pt;
    this.hoverValid = this.canPlaceTowerAt(pt.x, pt.y);
  };

  private handlePointerLeave = (): void => {
    if (!this.placingStarterId) {
      this.hoverWorldPos = null;
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
    if (this.placingStarterId) {
      this.selectTowerToPlace(null);
    } else if (this.selectedTowerId !== null) {
      this.selectedTowerId = null;
      this.emitHud();
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.state !== 'PLAYING') return;
    if (e.button === 2) {
      this.selectTowerToPlace(null);
      return;
    }
    const pt = this.screenToWorld(e.clientX, e.clientY);

    if (this.placingStarterId) {
      if (e.pointerType === 'touch') {
        // On touch: tap once to preview location; tap near existing preview to confirm!
        if (
          this.hoverWorldPos &&
          Math.hypot(pt.x - this.hoverWorldPos.x, pt.y - this.hoverWorldPos.y) < 32
        ) {
          this.confirmPlacementAtHover();
          return;
        }
        this.hoverWorldPos = pt;
        this.hoverValid = this.canPlaceTowerAt(pt.x, pt.y);
        this.emitHud();
        return;
      }

      this.hoverWorldPos = pt;
      this.hoverValid = this.canPlaceTowerAt(pt.x, pt.y);
      if (this.hoverValid) {
        this.placeTowerAt(this.placingStarterId, pt.x, pt.y);
      } else {
        soundEngine.playUi('error_denied');
      }
      return;
    }

    // Select placed tower
    let clickedTower: TdPlacedTower | null = null;
    let bestDist = 30;
    for (const t of this.towers) {
      const d = Math.hypot(pt.x - t.x, pt.y - t.y);
      if (d < bestDist) {
        bestDist = d;
        clickedTower = t;
      }
    }
    if (clickedTower) {
      soundEngine.playUi('button_click');
      this.selectedTowerId = clickedTower.id;
      this.emitHud();
    } else if (this.selectedTowerId !== null) {
      this.selectedTowerId = null;
      this.emitHud();
    }
  };

  public confirmPlacementAtHover(): boolean {
    if (!this.placingStarterId || !this.hoverWorldPos || !this.hoverValid) {
      soundEngine.playUi('error_denied');
      return false;
    }
    return this.placeTowerAt(
      this.placingStarterId,
      this.hoverWorldPos.x,
      this.hoverWorldPos.y
    );
  }

  private placeTowerAt(starterId: StarterId, x: number, y: number): boolean {
    if (!this.canPlaceTowerAt(x, y)) return false;
    const def = TD_TOWER_DEFS[starterId];
    if (!def || this.tdGold < def.cost) {
      soundEngine.playUi('error_denied');
      return false;
    }

    this.tdGold -= def.cost;
    const hasShiny =
      this.progress.unlockedShinies.includes(starterId) &&
      (starterId === this.activeStarterId ? this.activeIsShiny : true);

    const tower: TdPlacedTower = {
      id: this.nextTowerId++,
      starterId,
      x: Math.round(x),
      y: Math.round(y),
      tier: 1,
      targeting: 'first',
      cooldownTimer: 0.12,
      attackAnimTimer: 0,
      facingAngle: 0,
      dirRow: 0,
      kills: 0,
      damageDealt: 0,
      totalInvested: def.cost,
      isShiny: hasShiny,
      hasCamoAuraBuff: false,
    };

    this.towers.push(tower);
    this.encounteredDexIds.add(def.tiers[0].dexId);
    this.refreshTowerAuras();
    this.placingStarterId = null;
    this.hoverWorldPos = null;
    this.hoverValid = false;
    this.selectedTowerId = tower.id;

    this.effects.push({
      kind: 'ring',
      x: tower.x,
      y: tower.y,
      radius: 8,
      maxRadius: 38,
      color: def.typeColor,
      life: 0.34,
      maxLife: 0.34,
    });

    soundEngine.playTowerPlace();
    this.emitHud();
    return true;
  }

  public updateProgress(nextProgress: PlayerProgress): void {
    this.progress = nextProgress;
    if (this.state === 'PLAYING') {
      this.emitHud();
    }
  }

  public setState(nextState: GameState): void {
    this.state = nextState;
    if (nextState !== 'PLAYING') {
      this.placingStarterId = null;
      this.hoverWorldPos = null;
    }
    this.emitHud();
  }

  public startRun(
    starterId: StarterId,
    isShiny: boolean,
    progressSnapshot: PlayerProgress
  ): void {
    this.progress = progressSnapshot;
    this.activeStarterId = starterId;
    this.activeIsShiny = isShiny;

    const leadUpgrades = getPokemonUpgrades(progressSnapshot, starterId);
    this.maxEggHp = TD_BASE_EGG_HP + leadUpgrades.vitality * 2;
    this.eggHp = this.maxEggHp;
    this.eggShield = 0;
    this.eggHitFlash = 0;
    this.eggWobble = 0;
    this.eggActionCooldown = 0;

    this.tdGold = TD_STARTING_GOLD + leadUpgrades.fortune * 25;
    this.wave = 1;
    this.score = 0;
    this.koCount = 0;
    this.bossesDefeated = 0;
    this.coinsRun = 0;
    this.elapsedSec = 0;
    this.waveActive = false;
    this.waveSpawnQueue = [];
    this.waveSpawnElapsed = 0;
    this.autoWave = false;
    this.speedMultiplier = 1;
    this.autoWaveDelay = 0;

    this.nextTowerId = 1;
    this.nextEnemyId = 1;
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.effects = [];
    this.effTextCooldown = 0;
    this.encounteredDexIds = new Set<string>();
    this.placingStarterId = null;
    this.hoverWorldPos = null;
    this.hoverValid = false;
    this.selectedTowerId = null;

    // Preload base tower sprites for unlocked starters
    for (const id of progressSnapshot.unlockedStarters) {
      const td = TD_TOWER_DEFS[id];
      if (td) {
        spriteCollab.getSheet(td.tiers[0].dexId, false, td.tiers[0].pokeApiSpriteId);
      }
    }

    const firstWave = buildTdWave(1);
    this.currentWaveClearBonus = firstWave.clearGoldBonus;
    this.currentWaveModifierHint = firstWave.modifierHint;

    this.state = 'PLAYING';
    this.callbacks.onWaveBanner(1, 'Defesa do Ovo · Onda 1');
    this.emitHud();
  }

  public selectTowerToPlace(starterId: StarterId | null): void {
    if (this.state !== 'PLAYING') return;
    if (starterId === null || this.placingStarterId === starterId) {
      this.placingStarterId = null;
      this.hoverWorldPos = null;
      this.hoverValid = false;
      soundEngine.playUi('button_click');
      this.emitHud();
      return;
    }
    if (!this.progress.unlockedStarters.includes(starterId)) {
      soundEngine.playUi('error_denied');
      return;
    }
    const def = TD_TOWER_DEFS[starterId];
    if (!def || this.tdGold < def.cost) {
      soundEngine.playUi('error_denied');
      return;
    }

    this.placingStarterId = starterId;
    this.selectedTowerId = null;
    this.hoverWorldPos = null;
    this.hoverValid = false;
    spriteCollab.getSheet(def.tiers[0].dexId, false, def.tiers[0].pokeApiSpriteId);
    soundEngine.playUi('filter_select');
    this.emitHud();
  }

  public startNextWave(): void {
    if (this.state !== 'PLAYING' || this.waveActive) return;
    if (this.wave > MAX_GAME_WAVE) return;

    const spec = buildTdWave(this.wave);
    this.currentWaveClearBonus = spec.clearGoldBonus;
    this.currentWaveModifierHint = spec.modifierHint;

    const queue: TdSpawnEvent[] = [];
    let cursorTime = 0;
    for (const batch of spec.batches) {
      cursorTime += batch.delayBeforeSec ?? 0;
      const enemySpec = TD_ENEMY_CATALOG[batch.enemyId];
      if (enemySpec) {
        spriteCollab.getSheet(
          enemySpec.dexId,
          Boolean(enemySpec.isShiny),
          enemySpec.pokeApiSpriteId
        );
      }
      for (let i = 0; i < batch.count; i++) {
        queue.push({
          timeOffset: cursorTime,
          enemyId: batch.enemyId,
        });
        cursorTime += batch.intervalSec;
      }
    }
    queue.sort((a, b) => a.timeOffset - b.timeOffset);

    this.waveSpawnQueue = queue;
    this.waveSpawnElapsed = 0;
    this.waveActive = true;

    soundEngine.playTdWaveStart(spec.isBossWave);
    if (spec.isBossWave) {
      const bossBatch = spec.batches.find((b) => TD_ENEMY_CATALOG[b.enemyId]?.isBoss);
      const bossName = bossBatch
        ? TD_ENEMY_CATALOG[bossBatch.enemyId]?.name
        : 'Chefe MOAB';
      this.callbacks.onWaveBanner(
        this.wave,
        'Santuário do Ovo',
        bossName,
        spec.isMegaBossWave
      );
    } else {
      this.callbacks.onWaveBanner(this.wave, `Onda ${this.wave} / ${MAX_GAME_WAVE}`);
    }
    this.emitHud();
  }

  public toggleAutoWave(): void {
    this.autoWave = !this.autoWave;
    soundEngine.playUi(this.autoWave ? 'toggle_on' : 'toggle_off');
    this.emitHud();
  }

  public toggleSpeed(): void {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    soundEngine.playUi('button_click');
    this.emitHud();
  }

  public triggerEggShieldSkill(): void {
    if (this.state !== 'PLAYING') return;
    if (this.eggActionCooldown > 0 || this.tdGold < TD_EGG_ACTION_COST) {
      soundEngine.playUi('error_denied');
      return;
    }

    this.tdGold -= TD_EGG_ACTION_COST;
    this.eggShield = Math.min(10, this.eggShield + 4);
    this.eggActionCooldown = TD_EGG_ACTION_COOLDOWN_SEC;

    // Push enemies near the nest backward along the path
    for (const enemy of this.enemies) {
      const d = Math.hypot(enemy.x - TD_NEST_POS.x, enemy.y - TD_NEST_POS.y);
      if (d < 210) {
        enemy.progressPx = Math.max(0, enemy.progressPx - (enemy.spec.isBoss ? 36 : 84));
        const pos = this.positionAtProgress(enemy.progressPx);
        enemy.x = pos.x;
        enemy.y = pos.y;
        enemy.dirRow = pos.dirRow;
      }
    }

    this.effects.push({
      kind: 'ring',
      x: TD_NEST_POS.x,
      y: TD_NEST_POS.y,
      radius: 16,
      maxRadius: 205,
      color: '#FACC15',
      life: 0.45,
      maxLife: 0.45,
    });
    this.effects.push({
      kind: 'text',
      x: TD_NEST_POS.x,
      y: TD_NEST_POS.y - 34,
      radius: 0,
      maxRadius: 0,
      color: '#FDE047',
      text: '+4 ESCUDO DO OVO!',
      life: 1.15,
      maxLife: 1.15,
    });

    soundEngine.playSuperCast('psychic');
    this.emitHud();
  }

  public upgradeSelectedTower(): boolean {
    if (this.state !== 'PLAYING' || this.selectedTowerId === null) return false;
    const tower = this.towers.find((t) => t.id === this.selectedTowerId);
    if (!tower) return false;
    const def = TD_TOWER_DEFS[tower.starterId];
    if (!def || tower.tier >= def.tiers.length) return false;

    const nextSpec = def.tiers[tower.tier]; // 0-indexed, so tier 1 upgrades to tiers[1]
    if (!nextSpec || this.tdGold < nextSpec.upgradeCost) {
      soundEngine.playUi('error_denied');
      return false;
    }

    this.tdGold -= nextSpec.upgradeCost;
    tower.totalInvested += nextSpec.upgradeCost;
    tower.tier += 1;

    this.encounteredDexIds.add(nextSpec.dexId);
    spriteCollab.getSheet(nextSpec.dexId, tower.isShiny, nextSpec.pokeApiSpriteId);
    this.refreshTowerAuras();

    this.effects.push({
      kind: 'ring',
      x: tower.x,
      y: tower.y,
      radius: 10,
      maxRadius: 56,
      color: '#FACC15',
      life: 0.4,
      maxLife: 0.4,
    });
    this.effects.push({
      kind: 'text',
      x: tower.x,
      y: tower.y - 24,
      radius: 0,
      maxRadius: 0,
      color: '#FDE047',
      text: `${nextSpec.name}!`,
      life: 1.1,
      maxLife: 1.1,
    });

    soundEngine.playTowerUpgrade(tower.tier);
    this.emitHud();
    return true;
  }

  public sellSelectedTower(): boolean {
    if (this.state !== 'PLAYING' || this.selectedTowerId === null) return false;
    const idx = this.towers.findIndex((t) => t.id === this.selectedTowerId);
    if (idx === -1) return false;

    const tower = this.towers[idx];
    const refund = Math.round(tower.totalInvested * 0.75);
    this.tdGold += refund;
    this.towers.splice(idx, 1);
    this.selectedTowerId = null;
    this.refreshTowerAuras();

    this.effects.push({
      kind: 'text',
      x: tower.x,
      y: tower.y - 16,
      radius: 0,
      maxRadius: 0,
      color: '#4ADE80',
      text: `+${refund} Ouro`,
      life: 0.9,
      maxLife: 0.9,
    });

    soundEngine.playTowerSell();
    this.emitHud();
    return true;
  }

  public setSelectedTowerTargeting(mode: TdTargetMode): void {
    if (this.selectedTowerId === null) return;
    const tower = this.towers.find((t) => t.id === this.selectedTowerId);
    if (!tower) return;
    tower.targeting = mode;
    soundEngine.playUi('filter_select');
    this.emitHud();
  }

  public clearSelectedTower(): void {
    this.selectedTowerId = null;
    this.emitHud();
  }

  public endRunEarly(): void {
    if (this.state === 'TITLE_MENU' || this.state === 'GAME_OVER') return;
    this.finishRun('extracted');
  }

  private finishRun(reason: 'defeat' | 'victory' | 'extracted'): void {
    this.state = 'GAME_OVER';
    this.placingStarterId = null;
    this.hoverWorldPos = null;
    this.waveActive = false;

    const starterDef =
      STARTERS.find((s) => s.id === this.activeStarterId) ?? STARTERS[0];
    if (reason === 'defeat') {
      soundEngine.playGameOver();
    } else {
      soundEngine.playLevelUp();
    }

    const totalTowerKills = this.koCount;
    const finalWave =
      reason === 'victory'
        ? MAX_GAME_WAVE
        : Math.min(MAX_GAME_WAVE, Math.max(1, this.wave));

    const coinsBonus =
      Math.floor(this.score / 250) +
      (reason === 'victory' ? 80 : 0) +
      this.coinsRun;

    this.callbacks.onRunOver({
      mode: 'tower_defense',
      starterId: this.activeStarterId,
      isShiny: this.activeIsShiny,
      pokemonType: starterDef.pokemonType,
      score: Math.floor(this.score),
      wave: finalWave,
      koCount: totalTowerKills,
      level: Math.min(99, 1 + Math.floor(finalWave / 2)),
      durationSec: Math.floor(this.elapsedSec),
      coinsEarned: coinsBonus,
      bossesDefeated: this.bossesDefeated,
      encounteredDexIds: Array.from(this.encounteredDexIds),
      endReason: reason,
    });
    this.emitHud();
  }

  private getEffectiveTowerStats(tower: TdPlacedTower): {
    def: (typeof TD_TOWER_DEFS)[StarterId];
    tierSpec: (typeof TD_TOWER_DEFS)[StarterId]['tiers'][number];
    range: number;
    damage: number;
    cooldown: number;
    pierce: number;
    splashRadius: number;
    canDetectCamo: boolean;
    canHitArmored: boolean;
    camoAuraRadius: number;
    incomePerWave: number;
  } {
    const def = TD_TOWER_DEFS[tower.starterId];
    const tierIdx = Math.max(0, Math.min(def.tiers.length - 1, tower.tier - 1));
    const tierSpec = def.tiers[tierIdx];
    const upgrades = getPokemonUpgrades(this.progress, tower.starterId);

    let dmgMult = tierSpec.damageMult * (1 + upgrades.power * 0.08);
    let rangeBonus = tierSpec.rangeBonus;
    let cdMult = tierSpec.cooldownMult * Math.max(0.65, 1 - upgrades.agility * 0.06);
    let pierceBonus = tierSpec.pierceBonus;
    let splashBonus = tierSpec.splashBonus ?? 0;
    let canDetectCamo = def.canDetectCamo;
    let canHitArmored = def.canHitArmored;
    let incomeBonus = tierSpec.incomeBonus ?? 0;

    // Accumulate progressive tier flags across reached tiers
    for (let i = 0; i <= tierIdx; i++) {
      const s = def.tiers[i];
      if (s.grantsCamo) canDetectCamo = true;
      if (s.grantsArmorBreak) canHitArmored = true;
      if (i < tierIdx && s.incomeBonus) {
        // Tier spec incomeBonus stores cumulative or step? Our tdConstants sets cumulative incomeBonus for tier 2/3/4
      }
    }
    if (tower.hasCamoAuraBuff) {
      canDetectCamo = true;
    }

    const camoAuraRadius =
      def.grantsCamoAuraRadius > 0 ? def.grantsCamoAuraRadius + rangeBonus : 0;

    return {
      def,
      tierSpec,
      range: def.baseRange + rangeBonus,
      damage: Math.round(def.baseDamage * dmgMult),
      cooldown: Math.max(0.14, def.baseCooldown * cdMult),
      pierce: def.basePierce + pierceBonus,
      splashRadius:
        def.splashRadius > 0 ? def.splashRadius + splashBonus : splashBonus,
      canDetectCamo,
      canHitArmored,
      camoAuraRadius,
      incomePerWave: def.incomePerWave + incomeBonus,
    };
  }

  private refreshTowerAuras(): void {
    for (const t of this.towers) {
      t.hasCamoAuraBuff = false;
    }
    for (const source of this.towers) {
      const def = TD_TOWER_DEFS[source.starterId];
      if (def.grantsCamoAuraRadius <= 0) continue;
      const tierSpec = def.tiers[Math.max(0, Math.min(3, source.tier - 1))];
      const auraR = def.grantsCamoAuraRadius + tierSpec.rangeBonus;
      for (const target of this.towers) {
        if (Math.hypot(target.x - source.x, target.y - source.y) <= auraR) {
          target.hasCamoAuraBuff = true;
        }
      }
    }
  }

  private positionAtProgress(progressPx: number): {
    x: number;
    y: number;
    dirRow: number;
  } {
    const clamped = Math.max(0, Math.min(this.totalPathLen, progressPx));
    for (const seg of this.pathSegments) {
      if (clamped <= seg.startDist + seg.len) {
        const local = clamped - seg.startDist;
        return {
          x: seg.ax + seg.dx * local,
          y: seg.ay + seg.dy * local,
          dirRow: spriteCollab.directionFromVector(seg.dx, seg.dy),
        };
      }
    }
    const last = this.pathSegments[this.pathSegments.length - 1];
    return {
      x: last.bx,
      y: last.by,
      dirRow: spriteCollab.directionFromVector(last.dx, last.dy),
    };
  }

  private spawnEnemy(enemyId: string, progressOffset = 0, waveRef = this.wave): void {
    const spec = TD_ENEMY_CATALOG[enemyId];
    if (!spec) return;

    // Balanced exponential-smooth Bloons scaling up to Wave 150
    const scaleFactor =
      1 + (waveRef - 1) * 0.2 + Math.pow(Math.max(0, waveRef - 12), 1.38) * 0.095;
    const maxHp = Math.round(spec.baseHp * scaleFactor);
    const speedBoost = 1 + Math.min(0.65, (waveRef - 1) * 0.008);
    const pos = this.positionAtProgress(progressOffset);

    this.encounteredDexIds.add(spec.dexId);
    spriteCollab.getSheet(spec.dexId, Boolean(spec.isShiny), spec.pokeApiSpriteId);

    this.enemies.push({
      id: this.nextEnemyId++,
      spec,
      x: pos.x,
      y: pos.y,
      dirRow: pos.dirRow,
      progressPx: progressOffset,
      hp: maxHp,
      maxHp,
      speed: spec.speed * speedBoost,
      slowTimer: 0,
      slowFactor: 1,
      freezeTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      poisonTimer: 0,
      poisonDps: 0,
      hitFlashTimer: 0,
      waveScale: scaleFactor,
    });
  }

  private pushEffect(fx: TdVisualEffect): void {
    if (this.effects.length >= 180) {
      this.effects.shift();
    }
    this.effects.push(fx);
  }

  private loop = (ts: number): void => {
    if (this.destroyed) return;
    // Schedule next frame first so an unexpected runtime edge case can never permanently freeze TD
    this.rafId = window.requestAnimationFrame(this.loop);

    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    try {
      if (this.state === 'PLAYING') {
        const subSteps = this.speedMultiplier;
        this.elapsedSec += rawDt;
        if (!this.reducedMotion) {
          this.animTimeSec += rawDt * subSteps;
        }
        for (let step = 0; step < subSteps && this.state === 'PLAYING'; step++) {
          this.updateSimulation(rawDt);
        }

        this.hudEmitAccum += rawDt;
        if (this.hudEmitAccum >= 0.1) {
          this.hudEmitAccum = 0;
          this.emitHud();
        }
      } else if (this.state === 'PAUSED') {
        // Frozen canvas during pause
      } else if (!this.reducedMotion) {
        this.animTimeSec += rawDt * 0.6;
      }

      this.render();
    } catch (err) {
      console.error('[TD] Erro durante atualização do frame:', err);
    }
  };

  private updateSimulation(dt: number): void {
    if (this.eggHitFlash > 0) this.eggHitFlash = Math.max(0, this.eggHitFlash - dt);
    if (this.eggWobble > 0) this.eggWobble = Math.max(0, this.eggWobble - dt);
    if (this.eggActionCooldown > 0) {
      this.eggActionCooldown = Math.max(0, this.eggActionCooldown - dt);
    }
    if (this.effTextCooldown > 0) {
      this.effTextCooldown = Math.max(0, this.effTextCooldown - dt);
    }

    // 1) Wave spawning
    if (this.waveActive) {
      this.waveSpawnElapsed += dt;
      while (
        this.waveSpawnQueue.length > 0 &&
        this.waveSpawnElapsed >= this.waveSpawnQueue[0].timeOffset
      ) {
        const evt = this.waveSpawnQueue.shift()!;
        this.spawnEnemy(evt.enemyId, 0, this.wave);
      }
    } else if (this.autoWave && this.wave <= MAX_GAME_WAVE) {
      this.autoWaveDelay -= dt;
      if (this.autoWaveDelay <= 0) {
        this.startNextWave();
      }
    }

    // 2) Update enemies along waypoints & status effects (snapshot-safe against split/death mutations)
    const enemySnapshot = this.enemies.slice();
    for (const e of enemySnapshot) {
      if (e.hp <= 0) continue;
      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);

      // Status DoTs
      let suppressingRegen = false;
      if (e.burnTimer > 0) {
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        suppressingRegen = true;
        this.damageEnemy(e, e.burnDps * dt, true, null, false);
        if (e.hp <= 0) continue;
      }
      if (e.poisonTimer > 0) {
        e.poisonTimer = Math.max(0, e.poisonTimer - dt);
        suppressingRegen = true;
        this.damageEnemy(e, e.poisonDps * dt, true, null, false);
        if (e.hp <= 0) continue;
      }

      if (e.spec.isRegen && !suppressingRegen && e.hp < e.maxHp) {
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.045 * dt);
      }

      if (e.freezeTimer > 0) {
        e.freezeTimer = Math.max(0, e.freezeTimer - dt);
      }
      if (e.slowTimer > 0) {
        e.slowTimer = Math.max(0, e.slowTimer - dt);
        if (e.slowTimer <= 0) e.slowFactor = 1;
      }

      if (e.freezeTimer <= 0) {
        const moveSpd = e.speed * e.slowFactor;
        e.progressPx += moveSpd * dt;
      }

      if (e.progressPx >= this.totalPathLen - 8) {
        // Enemy reached Pokémon Egg Nest!
        this.handleEnemyLeak(e);
        if (this.state !== 'PLAYING') return;
        continue;
      }

      const pos = this.positionAtProgress(e.progressPx);
      e.x = pos.x;
      e.y = pos.y;
      e.dirRow = pos.dirRow;
    }

    // 3) Tower targeting & attacks
    for (const tower of this.towers) {
      if (tower.attackAnimTimer > 0) {
        tower.attackAnimTimer = Math.max(0, tower.attackAnimTimer - dt);
      }
      tower.cooldownTimer -= dt;
      if (tower.cooldownTimer > 0) continue;

      const stats = this.getEffectiveTowerStats(tower);
      const target = this.pickTargetForTower(tower, stats.range, stats.canDetectCamo);
      if (!target) continue;

      tower.cooldownTimer = stats.cooldown;
      tower.attackAnimTimer = Math.min(0.24, stats.cooldown * 0.6);
      tower.facingAngle = Math.atan2(target.y - tower.y, target.x - tower.x);
      tower.dirRow = spriteCollab.directionFromVector(
        target.x - tower.x,
        target.y - tower.y
      );

      this.fireTowerAttack(tower, target, stats);
    }

    // 4) Projectiles (snapshot-safe so multi-kill splashes & MOAB splits never corrupt indices)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.kind === 'bone' && p.maxLife && p.originX !== undefined && p.originY !== undefined) {
        if (!p.returning && p.life < p.maxLife * 0.55) {
          p.returning = true;
          p.hitEnemyIds.clear();
        }
        if (p.returning) {
          const rdx = p.originX - p.x;
          const rdy = p.originY - p.y;
          const rDist = Math.hypot(rdx, rdy) || 1;
          const rSpd = Math.max(440, Math.hypot(p.vx, p.vy));
          p.vx = (rdx / rDist) * rSpd;
          p.vy = (rdy / rDist) * rSpd;
          if (rDist < 18) {
            this.projectiles.splice(i, 1);
            continue;
          }
        }
      } else if (p.homing && p.targetEnemyId !== null) {
        const tgt = this.enemies.find((en) => en.id === p.targetEnemyId && en.hp > 0);
        if (tgt) {
          const ang = Math.atan2(tgt.y - p.y, tgt.x - p.x);
          const spd = Math.hypot(p.vx, p.vy) || 400;
          p.vx = Math.cos(ang) * spd;
          p.vy = Math.sin(ang) * spd;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (
        p.kind !== 'bone' &&
        (p.x < -60 || p.x > TD_WORLD_W + 60 || p.y < -60 || p.y > TD_WORLD_H + 60)
      ) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Check collision against snapshot to prevent undefined indexing after splash/split
      let consumed = false;
      const hitCandidates = this.enemies.slice();
      for (const e of hitCandidates) {
        if (e.hp <= 0) continue;
        if (p.hitEnemyIds.has(e.id)) continue;
        if (e.spec.isCamo && !p.canDetectCamo) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= e.spec.radius + p.radius) {
          p.hitEnemyIds.add(e.id);
          const sourceTower =
            this.towers.find((t) => t.id === p.sourceTowerId) ?? null;

          if (p.splashRadius > 0) {
            this.pushEffect({
              kind: 'ring',
              x: p.x,
              y: p.y,
              radius: 6,
              maxRadius: p.splashRadius,
              color: p.color,
              life: 0.24,
              maxLife: 0.24,
            });
            const splashCandidates = this.enemies.slice();
            for (const other of splashCandidates) {
              if (other.hp <= 0) continue;
              if (other.spec.isCamo && !p.canDetectCamo) continue;
              if (Math.hypot(other.x - p.x, other.y - p.y) <= p.splashRadius) {
                this.applyProjectileImpactToEnemy(
                  p,
                  other,
                  sourceTower,
                  other.id === e.id ? 1 : 0.78
                );
              }
            }
          } else {
            this.applyProjectileImpactToEnemy(p, e, sourceTower, 1);
          }

          p.pierceLeft -= 1;
          if (p.pierceLeft <= 0) {
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        this.projectiles.splice(i, 1);
      }
    }

    // 5) Visual effects
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        this.effects.splice(i, 1);
      }
    }

    // 6) Check wave clear!
    if (
      this.waveActive &&
      this.waveSpawnQueue.length === 0 &&
      this.enemies.length === 0
    ) {
      this.handleWaveCleared();
    }
  }

  private pickTargetForTower(
    tower: TdPlacedTower,
    range: number,
    canDetectCamo: boolean
  ): TdEnemyEntity | null {
    let best: TdEnemyEntity | null = null;
    let bestScore = -Infinity;

    for (const e of this.enemies) {
      if (e.spec.isCamo && !canDetectCamo) continue;
      const d = Math.hypot(e.x - tower.x, e.y - tower.y);
      if (d > range) continue;

      let score = 0;
      if (tower.targeting === 'first') {
        score = e.progressPx;
      } else if (tower.targeting === 'last') {
        score = -e.progressPx;
      } else if (tower.targeting === 'strong') {
        score = e.hp * 10000 + e.progressPx;
      } else {
        score = -d;
      }

      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best;
  }

  private fireTowerAttack(
    tower: TdPlacedTower,
    target: TdEnemyEntity,
    stats: ReturnType<TowerDefenseEngine['getEffectiveTowerStats']>
  ): void {
    const { def } = stats;
    const ang = tower.facingAngle;

    if (def.projectileKind === 'dark_ring' || def.projectileKind === 'ice') {
      // Radial AoE pulse around tower
      this.pushEffect({
        kind: 'ring',
        x: tower.x,
        y: tower.y,
        radius: 12,
        maxRadius: stats.range,
        color: def.typeColor,
        life: 0.3,
        maxLife: 0.3,
      });
      const pulseTargets = this.enemies.slice();
      for (const e of pulseTargets) {
        if (e.hp <= 0) continue;
        if (e.spec.isCamo && !stats.canDetectCamo) continue;
        if (Math.hypot(e.x - tower.x, e.y - tower.y) <= stats.range) {
          this.damageEnemy(
            e,
            stats.damage * (e.spec.isBoss ? def.bossDamageMult : 1),
            stats.canHitArmored,
            tower,
            true,
            def.pokemonType
          );
          if (e.hp > 0) {
            if (def.freezeDuration > 0 && !e.spec.isBoss) {
              e.freezeTimer = Math.max(e.freezeTimer, def.freezeDuration);
            }
            if (def.slowDuration > 0) {
              e.slowTimer = Math.max(e.slowTimer, def.slowDuration);
              e.slowFactor = Math.min(e.slowFactor, def.slowFactor);
            }
            if (def.poisonDps > 0) {
              e.poisonTimer = Math.max(e.poisonTimer, 3.0);
              e.poisonDps = Math.max(e.poisonDps, def.poisonDps * (1 + (tower.tier - 1) * 0.45));
            }
          }
        }
      }
      soundEngine.playAttack(def.projectileKind === 'ice' ? 'water' : 'aura');
      return;
    }

    if (
      def.projectileKind === 'slash' ||
      def.projectileKind === 'steel_spin' ||
      def.projectileKind === 'sand_claw'
    ) {
      if (def.projectileKind === 'steel_spin') {
        // Aegislash 360-degree spinning steel cleave ring
        this.effects.push({
          kind: 'ring',
          x: tower.x,
          y: tower.y,
          radius: 20,
          maxRadius: stats.range + 12,
          color: def.typeColor,
          life: 0.24,
          maxLife: 0.24,
        });
        this.effects.push({
          kind: 'slash',
          x: tower.x,
          y: tower.y,
          radius: stats.range + 10,
          maxRadius: stats.range + 10,
          angle: ang,
          color: '#FEF08A',
          life: 0.22,
          maxLife: 0.22,
        });
        this.effects.push({
          kind: 'slash',
          x: tower.x,
          y: tower.y,
          radius: stats.range + 10,
          maxRadius: stats.range + 10,
          angle: ang + Math.PI,
          color: def.typeColor,
          life: 0.22,
          maxLife: 0.22,
        });
      } else {
        // Scyther X-cleave or Sandile rapid 3-strike sand claw cone
        this.effects.push({
          kind: 'slash',
          x: tower.x,
          y: tower.y,
          radius: stats.range + 10,
          maxRadius: stats.range + 10,
          angle: ang,
          color: def.typeColor,
          life: 0.2,
          maxLife: 0.2,
        });
      }
      let hitCount = 0;
      const hitMult = def.projectileKind === 'sand_claw' ? 2.4 : 1;
      const meleeTargets = this.enemies.slice();
      for (const e of meleeTargets) {
        if (hitCount >= stats.pierce) break;
        if (e.hp <= 0) continue;
        if (e.spec.isCamo && !stats.canDetectCamo) continue;
        if (Math.hypot(e.x - tower.x, e.y - tower.y) <= stats.range + 14) {
          if (def.projectileKind === 'sand_claw') {
            const eAng = Math.atan2(e.y - tower.y, e.x - tower.x);
            const diff = Math.atan2(Math.sin(eAng - ang), Math.cos(eAng - ang));
            if (Math.abs(diff) > 1.25) continue;
          }
          hitCount++;
          this.damageEnemy(
            e,
            stats.damage * hitMult * (e.spec.isBoss ? def.bossDamageMult : 1),
            stats.canHitArmored,
            tower,
            true,
            def.pokemonType
          );
          if (e.hp > 0 && def.poisonDps > 0) {
            e.poisonTimer = Math.max(e.poisonTimer, 2.2);
            e.poisonDps = Math.max(e.poisonDps, def.poisonDps);
          }
          if (e.hp > 0 && def.slowDuration > 0) {
            e.slowTimer = Math.max(e.slowTimer, def.slowDuration);
            e.slowFactor = Math.min(e.slowFactor, def.slowFactor);
          }
        }
      }
      if (def.projectileKind === 'sand_claw') {
        soundEngine.playAttack('ground');
      } else if (def.projectileKind === 'steel_spin') {
        soundEngine.playAttack('steel');
      } else {
        soundEngine.playMeleeSlash(tower.tier >= 3);
      }
      return;
    }

    if (def.projectileKind === 'bolt') {
      // Instant chain lightning jumping across enemies!
      const chainLimit = def.chainCount + (tower.tier - 1);
      const hitSet = new Set<number>();
      let curr: TdEnemyEntity | null = target;
      let fromX = tower.x;
      let fromY = tower.y;
      let dmg = stats.damage;

      for (let hop = 0; hop < chainLimit && curr; hop++) {
        hitSet.add(curr.id);
        this.pushEffect({
          kind: 'lightning',
          x: fromX,
          y: fromY,
          x2: curr.x,
          y2: curr.y,
          radius: 2,
          maxRadius: 2,
          color: '#FDE047',
          life: 0.16,
          maxLife: 0.16,
        });
        this.damageEnemy(
          curr,
          dmg * (curr.spec.isBoss ? def.bossDamageMult : 1),
          stats.canHitArmored,
          tower,
          hop === 0,
          def.pokemonType
        );
        fromX = curr.x;
        fromY = curr.y;
        dmg *= 0.86;

        // Find next nearest enemy
        let nextTarget: TdEnemyEntity | null = null;
        let minD = 128;
        for (const cand of this.enemies) {
          if (hitSet.has(cand.id) || cand.hp <= 0) continue;
          if (cand.spec.isCamo && !stats.canDetectCamo) continue;
          const d = Math.hypot(cand.x - fromX, cand.y - fromY);
          if (d < minD) {
            minD = d;
            nextTarget = cand;
          }
        }
        curr = nextTarget;
      }
      soundEngine.playAttack('electric');
      return;
    }

    // Standard / Homing / Fan / Crescent Projectiles
    const projKind: TdProjectile['kind'] =
      def.projectileKind === 'electric_orb'
        ? 'electric_orb'
        : def.projectileKind === 'bone'
          ? 'bone'
          : def.projectileKind === 'iron_spike'
            ? 'iron_spike'
            : def.projectileKind === 'water_shuriken'
              ? 'water_shuriken'
              : def.projectileKind === 'divine_orb'
                ? 'divine_orb'
                : def.projectileKind === 'mud_splat'
                  ? 'mud_splat'
                  : def.projectileKind === 'feather'
                    ? 'feather'
                    : def.projectileKind === 'electric_line'
                      ? 'electric_line'
                      : def.projectileKind === 'crescent'
                        ? 'crescent'
                : def.projectileKind === 'fire'
                  ? 'fire'
                  : def.projectileKind === 'leaf'
                    ? 'leaf'
                    : def.projectileKind === 'water'
                      ? 'water'
                      : def.projectileKind === 'star'
                        ? 'star'
                        : def.projectileKind === 'aura'
                          ? 'aura'
                          : def.projectileKind === 'psychic'
                            ? 'psychic'
                            : def.projectileKind === 'shadow'
                              ? 'shadow'
                              : 'dragon';

    const angles =
      def.projectileKind === 'feather' || def.projectileKind === 'iron_spike'
        ? tower.tier >= 4
          ? [-0.32, -0.16, 0, 0.16, 0.32]
          : [-0.2, 0, 0.2]
        : def.projectileKind === 'water'
          ? [-0.18, 0, 0.18]
          : def.projectileKind === 'star' && tower.tier >= 3
            ? [-0.16, 0.16]
            : [0];

    for (const offset of angles) {
      const a = ang + offset;
      const projLife =
        projKind === 'crescent'
          ? 0.55
          : projKind === 'bone'
            ? 1.25
            : projKind === 'feather' || projKind === 'iron_spike'
              ? 1.05
              : 1.5;
      this.projectiles.push({
        x: tower.x + Math.cos(a) * 14,
        y: tower.y + Math.sin(a) * 14,
        vx: Math.cos(a) * def.projectileSpeed,
        vy: Math.sin(a) * def.projectileSpeed,
        kind: projKind,
        color: def.typeColor,
        radius:
          projKind === 'crescent'
            ? 18
            : projKind === 'bone'
              ? tower.tier >= 4
                ? 15
                : 11
              : projKind === 'dragon' || projKind === 'divine_orb'
                ? 11
                : projKind === 'mud_splat'
                  ? 10
                  : projKind === 'feather'
                    ? 7
                    : 8,
        damage:
          angles.length > 1
            ? Math.round(
                stats.damage *
                  (projKind === 'feather' || projKind === 'iron_spike' ? 0.78 : 0.72)
              )
            : stats.damage,
        bossDamageMult: def.bossDamageMult,
        pierceLeft: stats.pierce,
        splashRadius: stats.splashRadius,
        slowFactor: def.slowFactor,
        slowDuration: def.slowDuration,
        freezeDuration: def.freezeDuration,
        burnDps: def.burnDps * (1 + (tower.tier - 1) * 0.45),
        poisonDps: def.poisonDps * (1 + (tower.tier - 1) * 0.45),
        knockbackPx: def.knockbackPx,
        canHitArmored: stats.canHitArmored,
        canDetectCamo: stats.canDetectCamo,
        pokemonType: def.pokemonType,
        sourceTowerId: tower.id,
        targetEnemyId: target.id,
        homing: projKind === 'star' || projKind === 'psychic' || projKind === 'water_shuriken',
        hitEnemyIds: new Set<number>(),
        life: projLife,
        maxLife: projLife,
        returning: false,
        originX: tower.x,
        originY: tower.y,
      });
    }

    if (projKind === 'crescent') {
      soundEngine.playMeleeSlash(tower.tier >= 4);
    } else if (projKind === 'iron_spike') {
      soundEngine.playAttack('steel');
    } else if (projKind === 'water_shuriken') {
      soundEngine.playAttack('shuriken');
    } else if (projKind === 'divine_orb') {
      soundEngine.playAttack('light');
    } else if (projKind === 'mud_splat') {
      soundEngine.playAttack('mud');
    } else if (projKind === 'feather') {
      soundEngine.playAttack('flying');
    } else if (projKind === 'electric_line' || projKind === 'electric_orb') {
      soundEngine.playAttack('electric');
    } else if (projKind === 'fire') {
      soundEngine.playAttack('fire');
    } else if (projKind === 'water') {
      soundEngine.playAttack('water');
    } else if (projKind === 'leaf') {
      soundEngine.playAttack('grass');
    } else if (projKind === 'aura' || projKind === 'psychic') {
      soundEngine.playAttack('aura');
    } else {
      soundEngine.playAttack('normal');
    }
  }

  private applyProjectileImpactToEnemy(
    p: TdProjectile,
    e: TdEnemyEntity,
    sourceTower: TdPlacedTower | null,
    scaleMult: number
  ): void {
    const rawDmg =
      p.damage * scaleMult * (e.spec.isBoss ? p.bossDamageMult : 1);
    this.damageEnemy(
      e,
      rawDmg,
      p.canHitArmored,
      sourceTower,
      scaleMult >= 0.9,
      p.pokemonType
    );

    if (e.hp <= 0) return;

    if (p.burnDps > 0 && (p.canHitArmored || !e.spec.isArmored)) {
      e.burnTimer = Math.max(e.burnTimer, 2.8);
      e.burnDps = Math.max(e.burnDps, p.burnDps);
    }
    if (p.poisonDps > 0) {
      e.poisonTimer = Math.max(e.poisonTimer, 2.8);
      e.poisonDps = Math.max(e.poisonDps, p.poisonDps);
    }
    if (p.slowDuration > 0) {
      e.slowTimer = Math.max(e.slowTimer, p.slowDuration);
      e.slowFactor = Math.min(e.slowFactor, p.slowFactor);
    }
    if (p.knockbackPx > 0) {
      const kb = e.spec.isBoss ? p.knockbackPx * 0.28 : p.knockbackPx;
      e.progressPx = Math.max(0, e.progressPx - kb);
      const pos = this.positionAtProgress(e.progressPx);
      e.x = pos.x;
      e.y = pos.y;
      e.dirRow = pos.dirRow;
    }
  }

  private damageEnemy(
    e: TdEnemyEntity,
    rawAmount: number,
    canHitArmored: boolean,
    sourceTower: TdPlacedTower | null,
    showFeedback: boolean,
    attackTypeOverride?: CombatTypeId
  ): void {
    if (e.hp <= 0) return;
    let amount = rawAmount;
    let resisted = false;

    const attackType =
      attackTypeOverride ??
      (sourceTower ? TD_TOWER_DEFS[sourceTower.starterId]?.pokemonType : undefined);
    const eff = attackType
      ? getTypeEffectiveness(attackType, e.spec.pokemonType)
      : { tier: 'neutral' as const, multiplier: 1 };

    amount = Math.max(0.5, amount * eff.multiplier);

    if (e.spec.isArmored && !canHitArmored) {
      amount = Math.max(1, amount * 0.14);
      resisted = true;
    }

    const applied = Math.min(e.hp, amount);
    e.hp -= applied;
    e.hitFlashTimer = 0.08;

    if (sourceTower) {
      sourceTower.damageDealt += applied;
    }

    if (resisted && showFeedback && Math.random() < 0.45) {
      this.pushEffect({
        kind: 'text',
        x: e.x,
        y: e.y - 16,
        radius: 0,
        maxRadius: 0,
        color: '#94A3B8',
        text: 'Blindado!',
        life: 0.45,
        maxLife: 0.45,
      });
    } else if (!resisted && showFeedback && eff.tier !== 'neutral' && this.effTextCooldown <= 0) {
      this.effTextCooldown = eff.tier === 'super' ? 0.32 : 0.48;
      this.pushEffect({
        kind: 'text',
        x: e.x,
        y: e.y - 18,
        radius: 0,
        maxRadius: 0,
        color: eff.tier === 'super' ? '#FDE047' : '#94A3B8',
        text: eff.tier === 'super' ? 'Super!' : 'Pouco ef.',
        life: 0.55,
        maxLife: 0.55,
      });
    }

    if (e.hp <= 0) {
      this.handleEnemyDefeated(e, sourceTower);
    }
  }

  private handleEnemyDefeated(
    e: TdEnemyEntity,
    sourceTower: TdPlacedTower | null
  ): void {
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) {
      this.enemies.splice(idx, 1);
    }

    this.koCount += 1;
    this.tdGold += e.spec.rewardGold;
    this.score += e.spec.scoreValue;
    if (sourceTower) {
      sourceTower.kills += 1;
    }

    if (e.spec.isBoss) {
      this.bossesDefeated += 1;
      this.coinsRun += e.spec.isMegaBoss ? 12 : 5;
      soundEngine.playBombExplosion(Boolean(e.spec.isMegaBoss));
      this.effects.push({
        kind: 'ring',
        x: e.x,
        y: e.y,
        radius: 12,
        maxRadius: 96,
        color: '#FACC15',
        life: 0.42,
        maxLife: 0.42,
      });
    } else {
      soundEngine.playHit(false);
    }

    this.effects.push({
      kind: 'text',
      x: e.x,
      y: e.y - 12,
      radius: 0,
      maxRadius: 0,
      color: '#FDE047',
      text: `+${e.spec.rewardGold}`,
      life: 0.6,
      maxLife: 0.6,
    });

    // Bloons MOAB split into child Pokémon!
    if (e.spec.splitChildrenId && (e.spec.splitCount ?? 0) > 0) {
      const count = e.spec.splitCount!;
      for (let c = 0; c < count; c++) {
        const offset = Math.max(0, e.progressPx - c * 22);
        this.spawnEnemy(e.spec.splitChildrenId, offset, Math.max(1, this.wave - 1));
      }
    }
  }

  private handleEnemyLeak(e: TdEnemyEntity): void {
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) {
      this.enemies.splice(idx, 1);
    }
    let remainingDmg = e.spec.eggDamage;

    if (this.eggShield > 0) {
      const absorbed = Math.min(this.eggShield, remainingDmg);
      this.eggShield -= absorbed;
      remainingDmg -= absorbed;
    }

    if (remainingDmg > 0) {
      this.eggHp = Math.max(0, this.eggHp - remainingDmg);
      this.eggHitFlash = 0.45;
      this.eggWobble = 0.65;
      this.effects.push({
        kind: 'text',
        x: TD_NEST_POS.x,
        y: TD_NEST_POS.y - 26,
        radius: 0,
        maxRadius: 0,
        color: '#FB7185',
        text: `-${remainingDmg} ♥`,
        life: 0.9,
        maxLife: 0.9,
      });
    } else {
      this.effects.push({
        kind: 'text',
        x: TD_NEST_POS.x,
        y: TD_NEST_POS.y - 26,
        radius: 0,
        maxRadius: 0,
        color: '#FDE047',
        text: 'Bloqueado!',
        life: 0.75,
        maxLife: 0.75,
      });
    }

    soundEngine.playEggHit(this.eggHp <= 5);

    if (this.eggHp <= 0) {
      this.finishRun('defeat');
    }
  }

  private handleWaveCleared(): void {
    this.waveActive = false;

    // Wave clear gold + Eevee economic tower bonuses
    let econGold = 0;
    for (const tower of this.towers) {
      const stats = this.getEffectiveTowerStats(tower);
      econGold += stats.incomePerWave;
    }
    const waveBonus = this.currentWaveClearBonus + econGold;
    this.tdGold += waveBonus;
    this.score += 120 + this.wave * 35;

    this.effects.push({
      kind: 'text',
      x: TD_NEST_POS.x,
      y: TD_NEST_POS.y - 36,
      radius: 0,
      maxRadius: 0,
      color: '#4ADE80',
      text: `Onda limpa! +${waveBonus} Ouro`,
      life: 1.35,
      maxLife: 1.35,
    });

    if (this.wave >= MAX_GAME_WAVE) {
      this.finishRun('victory');
      return;
    }

    this.wave += 1;
    const nextSpec = buildTdWave(this.wave);
    this.currentWaveClearBonus = nextSpec.clearGoldBonus;
    this.currentWaveModifierHint = nextSpec.modifierHint;
    this.autoWaveDelay = 0.9;
    this.emitHud();
  }

  private emitHud(): void {
    const selected =
      this.selectedTowerId !== null
        ? this.towers.find((t) => t.id === this.selectedTowerId) ?? null
        : null;

    let selectedSnap: TdPlacedTowerSnapshot | null = null;
    if (selected) {
      const stats = this.getEffectiveTowerStats(selected);
      const nextTierSpec =
        selected.tier < stats.def.tiers.length ? stats.def.tiers[selected.tier] : null;
      selectedSnap = {
        id: selected.id,
        starterId: selected.starterId,
        tier: selected.tier,
        maxTier: stats.def.tiers.length,
        displayName: stats.tierSpec.name,
        dexId: stats.tierSpec.dexId,
        pokeApiSpriteId: stats.tierSpec.pokeApiSpriteId,
        pokemonType: stats.def.pokemonType,
        isShiny: selected.isShiny,
        kills: selected.kills,
        damageDealt: Math.round(selected.damageDealt),
        targeting: selected.targeting,
        range: Math.round(stats.range),
        damage: Math.round(stats.damage),
        cooldownSec: Number(stats.cooldown.toFixed(2)),
        canDetectCamo: stats.canDetectCamo,
        canHitArmored: stats.canHitArmored,
        hasCamoAuraBuff: selected.hasCamoAuraBuff,
        incomePerWave: stats.incomePerWave,
        totalInvested: selected.totalInvested,
        sellValue: Math.round(selected.totalInvested * 0.75),
        nextUpgradeName: nextTierSpec ? nextTierSpec.name : null,
        nextUpgradeCost: nextTierSpec ? nextTierSpec.upgradeCost : null,
        nextUpgradeSummary: nextTierSpec ? nextTierSpec.summary : null,
      };
    }

    const activeBossEntity = this.enemies.find((e) => e.spec.isBoss) ?? null;

    this.callbacks.onHudUpdate({
      wave: this.wave,
      maxWave: MAX_GAME_WAVE,
      eggHp: this.eggHp,
      maxEggHp: this.maxEggHp,
      eggShield: this.eggShield,
      tdGold: this.tdGold,
      score: Math.floor(this.score),
      koCount: this.koCount,
      bossesDefeated: this.bossesDefeated,
      coinsRun: this.coinsRun,
      elapsedSec: this.elapsedSec,
      waveActive: this.waveActive,
      enemiesRemaining: this.enemies.length + this.waveSpawnQueue.length,
      autoWave: this.autoWave,
      speedMultiplier: this.speedMultiplier,
      placingStarterId: this.placingStarterId,
      hasPlacementPreview: Boolean(this.placingStarterId && this.hoverWorldPos),
      placementPreviewValid: Boolean(this.placingStarterId && this.hoverWorldPos && this.hoverValid),
      selectedTower: selectedSnap,
      unlockedStarters: this.progress.unlockedStarters,
      activeBoss: activeBossEntity
        ? {
            name: activeBossEntity.spec.name,
            dexId: activeBossEntity.spec.dexId,
            pokeApiSpriteId: activeBossEntity.spec.pokeApiSpriteId,
            isShiny: activeBossEntity.spec.isShiny,
            pokemonType: activeBossEntity.spec.pokemonType,
            accentColor: activeBossEntity.spec.fallbackColor,
            hp: Math.max(0, Math.ceil(activeBossEntity.hp)),
            maxHp: activeBossEntity.maxHp,
          }
        : null,
      waveModifierHint: this.currentWaveModifierHint,
      eggActionCooldownRatio: Math.max(
        0,
        Math.min(1, 1 - this.eggActionCooldown / TD_EGG_ACTION_COOLDOWN_SEC)
      ),
      eggActionReady: this.eggActionCooldown <= 0 && this.tdGold >= TD_EGG_ACTION_COST,
      eggActionCost: TD_EGG_ACTION_COST,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.viewWidth;
    const h = this.viewHeight;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#0D1915';
    ctx.fillRect(0, 0, w, h);

    ctx.translate(this.boardOffsetX, this.boardOffsetY);
    ctx.scale(this.boardScale, this.boardScale);

    this.drawBoard(ctx);
    this.drawPath(ctx);
    this.drawObstacles(ctx);
    this.drawEggSanctuary(ctx);
    this.drawTowers(ctx);
    this.drawEnemies(ctx);
    this.drawProjectiles(ctx);
    this.drawEffects(ctx);
    this.drawPlacementAndSelectionOverlays(ctx);
    this.drawCrispTextEffects(ctx);

    ctx.restore();
  }

  private drawBoard(ctx: CanvasRenderingContext2D): void {
    // Rich GBA Mystery Dungeon grassy clearing
    ctx.fillStyle = '#1D3929';
    ctx.fillRect(0, 0, TD_WORLD_W, TD_WORLD_H);

    // Subtle tile checkerboard for crisp pixel tactical readability
    ctx.fillStyle = '#21402E';
    const tile = 32;
    for (let gy = 0; gy < TD_WORLD_H; gy += tile) {
      for (let gx = 0; gx < TD_WORLD_W; gx += tile) {
        if (((gx / tile + gy / tile) | 0) % 2 === 0) {
          ctx.fillRect(gx, gy, tile, tile);
        }
      }
    }

    // Forest frame border
    ctx.strokeStyle = '#11241A';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, TD_WORLD_W - 10, TD_WORLD_H - 10);

    // Pixelated grass tufts & wildflowers
    for (const d of this.grassDecor) {
      ctx.fillStyle = d.color;
      ctx.fillRect(d.x, d.y, d.size, d.size);
    }
  }

  private drawPath(ctx: CanvasRenderingContext2D): void {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Dark soil outline
    ctx.strokeStyle = '#3E2D20';
    ctx.lineWidth = TD_PATH_HALF_WIDTH * 2 + 8;
    ctx.beginPath();
    TD_PATH_WAYPOINTS.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    // Main packed dirt road
    ctx.strokeStyle = '#87684B';
    ctx.lineWidth = TD_PATH_HALF_WIDTH * 2;
    ctx.stroke();

    // Inner bright trail ribbon
    ctx.strokeStyle = '#9D7B59';
    ctx.lineWidth = TD_PATH_HALF_WIDTH * 1.15;
    ctx.stroke();

    // Subtle animated directional chevrons along the path
    const offset = (this.animTimeSec * 28) % 56;
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.25)';
    ctx.lineWidth = 2.5;
    for (let dist = offset; dist < this.totalPathLen - 40; dist += 56) {
      const p1 = this.positionAtProgress(dist);
      const p2 = this.positionAtProgress(dist + 8);
      const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      ctx.save();
      ctx.translate(p1.x, p1.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(3, 0);
      ctx.lineTo(-5, 5);
      ctx.stroke();
      ctx.restore();
    }

    // Entrance portal glow on left side
    const entry = TD_PATH_WAYPOINTS[0];
    ctx.fillStyle = 'rgba(139, 92, 246, 0.35)';
    ctx.beginPath();
    ctx.arc(entry.x + 18, entry.y, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawObstacles(ctx: CanvasRenderingContext2D): void {
    for (const obs of TD_OBSTACLES) {
      ctx.save();
      ctx.translate(obs.x, obs.y);
      // Ground shadow
      ctx.fillStyle = 'rgba(6, 12, 10, 0.42)';
      ctx.beginPath();
      ctx.ellipse(2, obs.radius * 0.55, obs.radius * 0.9, obs.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      if (obs.kind === 'tree') {
        ctx.fillStyle = '#5C3A21';
        ctx.fillRect(-5, 0, 10, 14);
        ctx.fillStyle = '#14532D';
        ctx.beginPath();
        ctx.arc(0, -4, obs.radius * 0.92, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(-4, -8, obs.radius * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else if (obs.kind === 'crystal') {
        ctx.fillStyle = '#0284C7';
        ctx.beginPath();
        ctx.moveTo(0, -obs.radius);
        ctx.lineTo(obs.radius * 0.75, 4);
        ctx.lineTo(0, obs.radius * 0.65);
        ctx.lineTo(-obs.radius * 0.75, 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7DD3FC';
        ctx.beginPath();
        ctx.moveTo(0, -obs.radius + 3);
        ctx.lineTo(obs.radius * 0.32, 2);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#57534E';
        ctx.beginPath();
        ctx.arc(0, 0, obs.radius * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78716C';
        ctx.beginPath();
        ctx.arc(-4, -4, obs.radius * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawEggSanctuary(ctx: CanvasRenderingContext2D): void {
    const { x, y } = TD_NEST_POS;
    ctx.save();
    ctx.translate(x, y);

    // Sanctuary stone circle & mossy straw nest
    ctx.fillStyle = '#1A3429';
    ctx.beginPath();
    ctx.arc(0, 0, TD_NEST_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.eggHitFlash > 0 ? '#FB7185' : '#4ADE80';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Woven nest
    ctx.fillStyle = '#854D0E';
    ctx.beginPath();
    ctx.ellipse(0, 10, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CA8A04';
    ctx.beginPath();
    ctx.ellipse(0, 8, 21, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pixelated Pokémon Egg (cream shell + emerald Mystery Dungeon markings)
    const wobbleAng = this.reducedMotion
      ? 0
      : this.eggWobble > 0
        ? Math.sin(this.animTimeSec * 42) * 0.16
        : Math.sin(this.animTimeSec * 2.5) * 0.03;
    ctx.save();
    ctx.rotate(wobbleAng);

    ctx.fillStyle = this.eggHitFlash > 0 ? '#FECDD3' : '#FEF9E7';
    ctx.beginPath();
    ctx.ellipse(0, -4, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Classic green egg spots
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(-7, -11, 5, 5);
    ctx.fillRect(3, -3, 6, 6);
    ctx.fillRect(-5, 3, 4, 4);

    // Cracks if egg HP below 55%
    if (this.eggHp <= this.maxEggHp * 0.55) {
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(1, -8);
      ctx.lineTo(-3, -3);
      ctx.lineTo(4, 2);
      ctx.stroke();
    }
    ctx.restore();

    // Shield dome overlay
    if (this.eggShield > 0) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -2, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawTowers(ctx: CanvasRenderingContext2D): void {
    for (const tower of this.towers) {
      const stats = this.getEffectiveTowerStats(tower);

      // Draw Ralts Camo-Vision aura ring softly
      if (stats.camoAuraRadius > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.28)';
        ctx.fillStyle = 'rgba(244, 114, 182, 0.05)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(tower.x, tower.y, stats.camoAuraRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Pedestal ring
      ctx.save();
      ctx.fillStyle = 'rgba(11, 20, 22, 0.5)';
      ctx.beginPath();
      ctx.arc(tower.x, tower.y + 4, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle =
        this.selectedTowerId === tower.id ? '#FACC15' : stats.def.typeColor;
      ctx.lineWidth = this.selectedTowerId === tower.id ? 2.5 : 1.5;
      ctx.stroke();
      ctx.restore();

      // Silhouette shadow
      const drewShadow = spriteCollab.drawSpriteShadow(
        ctx,
        stats.tierSpec.dexId,
        tower.x,
        tower.y + 12,
        tower.dirRow,
        this.animTimeSec,
        stats.tierSpec.scale,
        tower.isShiny,
        stats.tierSpec.pokeApiSpriteId
      );
      if (!drewShadow) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(tower.x, tower.y + 12, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pokémon Sprite (small hop on attack)
      const atkLift = tower.attackAnimTimer > 0 ? Math.sin(tower.attackAnimTimer * 28) * 3 : 0;
      spriteCollab.drawSprite(
        ctx,
        stats.tierSpec.dexId,
        Math.round(tower.x),
        Math.round(tower.y - atkLift),
        tower.dirRow,
        this.animTimeSec,
        stats.tierSpec.scale,
        stats.def.typeColor,
        14,
        false,
        tower.isShiny,
        stats.tierSpec.pokeApiSpriteId
      );

      // Tier pips below tower
      for (let i = 0; i < tower.tier; i++) {
        const px = tower.x - ((tower.tier - 1) * 6) / 2 + i * 6;
        ctx.fillStyle = tower.tier === 4 ? '#F472B6' : '#FACC15';
        ctx.fillRect(Math.round(px - 2), Math.round(tower.y + 16), 4, 4);
      }

      // Ralts camo buff badge dot
      if (tower.hasCamoAuraBuff && !stats.def.canDetectCamo) {
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(Math.round(tower.x + 11), Math.round(tower.y - 18), 5, 5);
      }
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D): void {
    for (const e of this.enemies) {
      // Shadow
      const drewShadow = spriteCollab.drawSpriteShadow(
        ctx,
        e.spec.dexId,
        e.x,
        e.y + e.spec.radius * 0.72,
        e.dirRow,
        this.animTimeSec,
        e.spec.scale,
        Boolean(e.spec.isShiny),
        e.spec.pokeApiSpriteId
      );
      if (!drewShadow) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(
          e.x,
          e.y + e.spec.radius * 0.7,
          e.spec.radius * 0.85,
          e.spec.radius * 0.4,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      ctx.save();
      if (e.spec.isCamo) {
        ctx.globalAlpha = 0.56;
      }

      // Armored aura
      if (e.spec.isArmored) {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.spec.radius + 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Regen aura
      if (e.spec.isRegen) {
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.spec.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      spriteCollab.drawSprite(
        ctx,
        e.spec.dexId,
        Math.round(e.x),
        Math.round(e.y),
        e.dirRow,
        this.animTimeSec,
        e.spec.scale,
        e.spec.fallbackColor,
        e.spec.radius,
        e.hitFlashTimer > 0,
        Boolean(e.spec.isShiny),
        e.spec.pokeApiSpriteId
      );

      // Freeze ice block overlay
      if (e.freezeTimer > 0) {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.42)';
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 1.5;
        ctx.fillRect(
          Math.round(e.x - e.spec.radius),
          Math.round(e.y - e.spec.radius),
          e.spec.radius * 2,
          e.spec.radius * 2
        );
        ctx.strokeRect(
          Math.round(e.x - e.spec.radius),
          Math.round(e.y - e.spec.radius),
          e.spec.radius * 2,
          e.spec.radius * 2
        );
      }

      ctx.restore();

      // HP Bar (shown when damaged or Boss)
      if (e.hp < e.maxHp || e.spec.isBoss) {
        const bw = e.spec.isBoss ? 44 : 26;
        const bh = e.spec.isBoss ? 5 : 4;
        const bx = Math.round(e.x - bw * 0.5);
        const by = Math.round(e.y - e.spec.radius - 10);
        ctx.fillStyle = '#091214';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));
        ctx.fillStyle = e.spec.isBoss ? '#F43F5E' : ratio > 0.5 ? '#4ADE80' : '#FACC15';
        ctx.fillRect(bx, by, Math.round(bw * ratio), bh);
      }
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y));
      if (p.kind === 'crescent') {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.rotate(ang);
        ctx.strokeStyle = '#C4B5FD';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 14, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
        ctx.strokeStyle = '#FB7185';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(2, 0, 11, -Math.PI * 0.36, Math.PI * 0.36);
        ctx.stroke();
      } else if (p.kind === 'electric_line') {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.42)';
        ctx.beginPath();
        ctx.roundRect(-18, -5, 36, 10, 5);
        ctx.fill();
        ctx.fillStyle = p.color;
        ctx.fillRect(-16, -2.5, 32, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-12, -1, 26, 2);
      } else if (p.kind === 'feather') {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.rotate(ang);
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(1, -5);
        ctx.lineTo(-10, -2.5);
        ctx.lineTo(-13, 0);
        ctx.lineTo(-10, 2.5);
        ctx.lineTo(1, 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(1, -3.5);
        ctx.lineTo(-9, -1.5);
        ctx.lineTo(-9, 1.5);
        ctx.lineTo(1, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(-8, -0.8, 16, 1.6);
      } else if (p.kind === 'water_shuriken') {
        // Spinning 4-blade aqua ninja star for Froakie / Greninja
        ctx.rotate(-p.life * 16);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.35, 0, Math.PI * 2);
        ctx.fill();
        for (let b = 0; b < 4; b++) {
          ctx.save();
          ctx.rotate((b * Math.PI) / 2);
          ctx.fillStyle = '#0C4A6E';
          ctx.beginPath();
          ctx.moveTo(0, -p.radius * 1.45);
          ctx.lineTo(3.4, -2.5);
          ctx.lineTo(-2.2, -2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.moveTo(0, -p.radius * 1.28);
          ctx.lineTo(2.4, -2.6);
          ctx.lineTo(-1.4, -2.2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#F0F9FF';
        ctx.beginPath();
        ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'iron_spike') {
        // Forged metallic iron spike for Aron / Lairon / Aggron
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(1, -5.2);
        ctx.lineTo(-4.5, -2.8);
        ctx.lineTo(-10.5, -3.8);
        ctx.lineTo(-7.5, 0);
        ctx.lineTo(-10.5, 3.8);
        ctx.lineTo(-4.5, 2.8);
        ctx.lineTo(1, 5.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(1, -3.7);
        ctx.lineTo(-4, -1.8);
        ctx.lineTo(-8.5, -2.4);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-8.5, 2.4);
        ctx.lineTo(-4, 1.8);
        ctx.lineTo(1, 3.7);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#F1F5F9';
        ctx.beginPath();
        ctx.moveTo(10.4, 0);
        ctx.lineTo(1, -2.9);
        ctx.lineTo(-5, -1);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'bone') {
        // Spinning Bonemerang for Cubone / Marowak
        ctx.rotate(-p.life * 17);
        const halfL = p.radius * 0.92;
        const halfH = Math.max(2.6, p.radius * 0.28);
        const knob = Math.max(3.2, p.radius * 0.34);
        ctx.fillStyle = '#1E1B18';
        ctx.fillRect(-halfL - 1.5, -halfH - 1.5, (halfL + 1.5) * 2, (halfH + 1.5) * 2);
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(sx * halfL, sy * (halfH + 1), knob + 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = '#FFFBEB';
        ctx.fillRect(-halfL, -halfH, halfL * 2, halfH * 2);
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(sx * halfL, sy * (halfH + 1), knob, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (p.kind === 'divine_orb') {
        // Radiant golden-white celestial light sphere for Arceus
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 1.45);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.5, 'rgba(254, 240, 138, 0.85)');
        g.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'electric_orb') {
        const g = ctx.createRadialGradient(0, 0, 1.5, 0, 0, p.radius * 1.45);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.45, 'rgba(250, 204, 21, 0.92)');
        g.addColorStop(0.8, 'rgba(56, 189, 248, 0.5)');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'mud_splat') {
        ctx.fillStyle = '#291508';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#A16207';
        ctx.beginPath();
        ctx.arc(-2, -2, p.radius * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-1, -1, Math.max(2, p.radius * 0.42), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawEffects(ctx: CanvasRenderingContext2D): void {
    for (const fx of this.effects) {
      const t = 1 - fx.life / Math.max(0.01, fx.maxLife);
      if (fx.kind === 'ring') {
        const r = fx.radius + (fx.maxRadius - fx.radius) * t;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (fx.kind === 'lightning' && fx.x2 !== undefined && fx.y2 !== undefined) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        const mx = (fx.x + fx.x2) * 0.5 + (Math.random() - 0.5) * 14;
        const my = (fx.y + fx.y2) * 0.5 + (Math.random() - 0.5) * 14;
        ctx.lineTo(mx, my);
        ctx.lineTo(fx.x2, fx.y2);
        ctx.stroke();
        ctx.restore();
      } else if (fx.kind === 'slash') {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.translate(fx.x, fx.y);
        ctx.rotate(fx.angle ?? 0);
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, fx.radius * 0.72, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  private drawPlacementAndSelectionOverlays(ctx: CanvasRenderingContext2D): void {
    // Selected placed tower range
    if (this.selectedTowerId !== null) {
      const sel = this.towers.find((t) => t.id === this.selectedTowerId);
      if (sel) {
        const stats = this.getEffectiveTowerStats(sel);
        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.09)';
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sel.x, sel.y, stats.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Placement ghost preview
    if (this.placingStarterId && this.hoverWorldPos) {
      const def = TD_TOWER_DEFS[this.placingStarterId];
      if (!def) return;
      const { x, y } = this.hoverWorldPos;
      const valid = this.hoverValid;

      ctx.save();
      ctx.fillStyle = valid ? 'rgba(74, 222, 128, 0.14)' : 'rgba(244, 63, 94, 0.16)';
      ctx.strokeStyle = valid ? 'rgba(74, 222, 128, 0.85)' : 'rgba(244, 63, 94, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, def.baseRange, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = valid ? 'rgba(74, 222, 128, 0.35)' : 'rgba(244, 63, 94, 0.4)';
      ctx.beginPath();
      ctx.arc(x, y, TD_TOWER_FOOTPRINT_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      spriteCollab.drawSprite(
        ctx,
        def.tiers[0].dexId,
        Math.round(x),
        Math.round(y),
        0,
        this.animTimeSec,
        def.tiers[0].scale,
        def.typeColor,
        14,
        false,
        false,
        def.tiers[0].pokeApiSpriteId
      );
      ctx.restore();
    }
  }

  private drawCrispTextEffects(ctx: CanvasRenderingContext2D): void {
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    for (const fx of this.effects) {
      if (fx.kind !== 'text' || !fx.text) continue;
      const t = 1 - fx.life / Math.max(0.01, fx.maxLife);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t * t);
      ctx.fillStyle = '#070E10';
      ctx.fillText(fx.text, fx.x + 1, fx.y - t * 20 + 1);
      ctx.fillStyle = fx.color;
      ctx.fillText(fx.text, fx.x, fx.y - t * 20);
      ctx.restore();
    }
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleWindowResize);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }
}
