import { CombatTypeId } from './typeEffectiveness';

export type StoryTerrainKind =
  | 'water'
  | 'lava'
  | 'thorns'
  | 'ice'
  | 'poison'
  | 'electric'
  | 'spore'
  | 'sand'
  | 'crystal'
  | 'ghost'
  | 'wind'
  | 'dragon'
  | 'psychic';

export interface StoryEllipseZone {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot?: number;
}

export interface StoryCircleZone {
  x: number;
  y: number;
  r: number;
  color?: string;
}

export interface StoryTerrainSample {
  kind: StoryTerrainKind;
  label: string;
}

export interface StoryTerrainEffect {
  terrain: StoryTerrainKind;
  terrainLabel: string;
  outcome: 'hazard_super' | 'hazard' | 'hazard_resist' | 'immune' | 'boost' | 'slow' | 'neutral';
  /** Fraction of maxHp dealt per hazard tick (0 when safe) */
  damagePct: number;
  /** Minimum flat damage per hazard tick */
  minDamage: number;
  /** Movement speed multiplier while standing on this terrain */
  speedMult: number;
  /** Passive maxHp fraction healed per second when boosted */
  healPctPerSec: number;
  /** Passive super charge gained per second when boosted */
  superChargePerSec: number;
  /** Optional status ailment chance on each hazard tick */
  statusChance?: { status: 'brn' | 'psn' | 'par' | 'frz'; chance: number };
  /** Floating callout shown once upon stepping onto the terrain */
  entryCallout?: string;
  /** Prefix for damage numbers (e.g. 'ÁGUA! SUPER!', 'LAVA!') */
  damagePrefix: string;
  /** Compact HUD badge text shown while standing in this terrain */
  hudBadge: string;
  hudTone: 'danger' | 'boost' | 'immune' | 'slow';
  accentColor: string;
  particleColor: string;
  particleShape: 'bubble' | 'flame' | 'ice_shard' | 'zap' | 'star' | 'spark' | 'dust';
}

// ---------------------------------------------------------------------------
// Shared World-Space Geometry for Story Mode Biomes
// (Used by BOTH mapObstacles.ts rendering and engine.ts gameplay interactions
//  so every visual pool, magma fissure, ice sheet, bog, and conduit matches 1:1)
// ---------------------------------------------------------------------------

export const STORY_BEACH_POOLS: readonly StoryEllipseZone[] = [
  { x: -320, y: -180, rx: 145, ry: 95, rot: -0.25 },
  { x: 340, y: 120, rx: 160, ry: 105, rot: 0.3 },
  { x: -240, y: 310, rx: 120, ry: 74, rot: 0.15 },
  { x: 260, y: -330, rx: 135, ry: 80, rot: -0.2 },
];

export const STORY_VOLCANO_FISSURES: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[-520, -280], [-260, -140], [-40, -190], [180, -70], [460, -220]],
  [[-460, 260], [-190, 140], [40, 210], [290, 90], [520, 240]],
  [[-120, -480], [-30, -200], [60, 10], [-20, 260], [90, 480]],
];

export const STORY_VOLCANO_POOLS: readonly StoryEllipseZone[] = [
  { x: -260, y: -140, rx: 66, ry: 44, rot: -0.2 },
  { x: 290, y: 90, rx: 72, ry: 48, rot: 0.22 },
];

export const STORY_GLACIER_SHEETS: readonly StoryEllipseZone[] = [
  { x: 0, y: 0, rx: 210, ry: 150, rot: 0 },
  { x: -340, y: -220, rx: 135, ry: 95, rot: 0 },
  { x: 340, y: 200, rx: 140, ry: 98, rot: 0 },
  { x: 280, y: -270, rx: 115, ry: 80, rot: 0 },
];

export const STORY_JUNGLE_THORNS: readonly StoryEllipseZone[] = [
  { x: -210, y: 120, rx: 74, ry: 48, rot: -0.22 },
  { x: 230, y: -155, rx: 78, ry: 50, rot: 0.25 },
  { x: 110, y: 265, rx: 68, ry: 44, rot: -0.14 },
  { x: -130, y: -305, rx: 72, ry: 46, rot: 0.18 },
];

export const STORY_BOG_POOLS: readonly StoryEllipseZone[] = [
  { x: -280, y: -150, rx: 140, ry: 88, rot: 0 },
  { x: 290, y: 140, rx: 155, ry: 95, rot: 0.15 },
  { x: 10, y: -260, rx: 115, ry: 72, rot: 0.3 },
  { x: -160, y: 270, rx: 125, ry: 76, rot: 0.45 },
];

export const STORY_CRYSTAL_SHARDS: ReadonlyArray<StoryCircleZone & { c: string }> = [
  { x: 0, y: 0, r: 150, c: 'rgba(56, 189, 248, 0.24)' },
  { x: -310, y: -210, r: 96, c: 'rgba(232, 121, 249, 0.24)' },
  { x: 320, y: 180, r: 105, c: 'rgba(56, 189, 248, 0.24)' },
  { x: 260, y: -250, r: 88, c: 'rgba(129, 140, 248, 0.25)' },
];

export const STORY_SPORE_RINGS: ReadonlyArray<StoryCircleZone & { c: string }> = [
  { x: 0, y: 0, r: 175, c: 'rgba(244, 114, 182, 0.34)' },
  { x: -300, y: 180, r: 110, c: 'rgba(45, 212, 191, 0.34)' },
  { x: 300, y: -190, r: 115, c: 'rgba(244, 114, 182, 0.34)' },
];

export const STORY_CLOUD_POCKETS: ReadonlyArray<readonly [number, number, number]> = [
  [-310, -180, 115],
  [290, 170, 125],
  [-210, 260, 95],
  [230, -260, 105],
];

export const STORY_HAUNTED_LANTERNS: ReadonlyArray<readonly [number, number]> = [
  [-280, -200],
  [280, -200],
  [-280, 200],
  [280, 200],
  [0, 0],
];

export const STORY_ACID_STREAMS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[-500, -240], [-140, -110], [160, -190], [490, -80]],
  [[-460, 220], [-80, 120], [220, 210], [500, 110]],
];

// Pre-sampled polyline matching the cubic bezier in Selva Esmeralda:
// moveTo(-540, -180), bezierCurveTo(-220, -40, 120, -240, 520, 120)
const JUNGLE_STREAM_SAMPLES: Array<[number, number]> = (() => {
  const pts: Array<[number, number]> = [];
  const x0 = -540, y0 = -180;
  const x1 = -220, y1 = -40;
  const x2 = 120, y2 = -240;
  const x3 = 520, y3 = 120;
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x =
      mt * mt * mt * x0 +
      3 * mt * mt * t * x1 +
      3 * mt * t * t * x2 +
      t * t * t * x3;
    const y =
      mt * mt * mt * y0 +
      3 * mt * mt * t * y1 +
      3 * mt * t * t * y2 +
      t * t * t * y3;
    pts.push([x, y]);
  }
  return pts;
})();

function isPointInEllipse(x: number, y: number, e: StoryEllipseZone, pad = 0): boolean {
  const dx = x - e.x;
  const dy = y - e.y;
  const rot = e.rot ?? 0;
  let lx = dx;
  let ly = dy;
  if (rot !== 0) {
    const c = Math.cos(-rot);
    const s = Math.sin(-rot);
    lx = dx * c - dy * s;
    ly = dx * s + dy * c;
  }
  const rx = Math.max(1, e.rx + pad);
  const ry = Math.max(1, e.ry + pad);
  return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1;
}

function distSqPointToSegment(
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
  if (lenSq <= 0.0001) {
    const dx = px - ax;
    const dy = py - ay;
    return dx * dx + dy * dy;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const qx = ax + abx * t;
  const qy = ay + aby * t;
  const dx = px - qx;
  const dy = py - qy;
  return dx * dx + dy * dy;
}

function isPointNearPolyline(
  px: number,
  py: number,
  pts: ReadonlyArray<readonly [number, number]>,
  halfWidth: number
): boolean {
  const hwSq = halfWidth * halfWidth;
  for (let i = 0; i < pts.length - 1; i++) {
    if (
      distSqPointToSegment(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) <=
      hwSq
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Samples which environmental landmark terrain (if any) exists at world position (x, y)
 * in a Story Mode chapter map.
 */
export function sampleStoryTerrainAt(
  zoneName: string,
  x: number,
  y: number,
  ambientTime: number,
  reducedMotion: boolean
): StoryTerrainSample | null {
  switch (zoneName) {
    case 'Costa Coralina': {
      for (const p of STORY_BEACH_POOLS) {
        if (isPointInEllipse(x, y, p, -4)) {
          return { kind: 'water', label: 'Água da Praia' };
        }
      }
      return null;
    }

    case 'Cratera Vulcânica': {
      for (const p of STORY_VOLCANO_POOLS) {
        if (isPointInEllipse(x, y, p, -2)) {
          return { kind: 'lava', label: 'Lava Vulcânica' };
        }
      }
      for (const vein of STORY_VOLCANO_FISSURES) {
        if (isPointNearPolyline(x, y, vein, 16)) {
          return { kind: 'lava', label: 'Lava Vulcânica' };
        }
      }
      return null;
    }

    case 'Geleira Cristalina': {
      for (const s of STORY_GLACIER_SHEETS) {
        if (isPointInEllipse(x, y, s, -4)) {
          return { kind: 'ice', label: 'Gelo Glacial' };
        }
      }
      return null;
    }

    case 'Santuário do Eclipse': {
      const dist = Math.hypot(x, y);
      if (dist >= 170 && dist <= 264) {
        return { kind: 'ghost', label: 'Runas do Eclipse' };
      }
      return null;
    }

    case 'Selva Esmeralda': {
      for (const th of STORY_JUNGLE_THORNS) {
        if (isPointInEllipse(x, y, th, -3)) {
          return { kind: 'thorns', label: 'Espinhos da Selva' };
        }
      }
      if (isPointNearPolyline(x, y, JUNGLE_STREAM_SAMPLES, 30)) {
        return { kind: 'water', label: 'Rio da Selva' };
      }
      return null;
    }

    case 'Pântano das Brumas': {
      for (const b of STORY_BOG_POOLS) {
        if (isPointInEllipse(x, y, b, -4)) {
          return { kind: 'poison', label: 'Lagoa Tóxica' };
        }
      }
      return null;
    }

    case 'Dunas Escarlates': {
      // Middle wind-carved sandstorm bands (spawn & portal remain clear)
      const rows = [-215, -70, 75, 220];
      if (Math.abs(x) <= 550) {
        for (const row of rows) {
          const waveOffset = Math.sin((x + 560) * 0.0055) * 38;
          if (Math.abs(y - (row + waveOffset * 0.45)) <= 16) {
            return { kind: 'sand', label: 'Areia Escaldante' };
          }
        }
      }
      return null;
    }

    case 'Caverna de Cristal': {
      for (const sh of STORY_CRYSTAL_SHARDS) {
        const dx = x - sh.x;
        const dy = (y - sh.y) / 0.78;
        if (dx * dx + dy * dy <= (sh.r - 6) * (sh.r - 6)) {
          return { kind: 'crystal', label: 'Cristais Afiados' };
        }
      }
      return null;
    }

    case 'Usina Trovejante': {
      const dist = Math.hypot(x, y);
      const onConduitH = Math.abs(y) <= 13 && Math.abs(x) <= 520;
      const onConduitV = Math.abs(x) <= 13 && Math.abs(y) <= 520;
      const onInnerDynamo = Math.abs(dist - 82) <= 14;
      const onOuterDynamo = Math.abs(dist - 145) <= 14;
      if (onConduitH || onConduitV || onInnerDynamo || onOuterDynamo) {
        return { kind: 'electric', label: 'Piso Eletrificado' };
      }
      return null;
    }

    case 'Jardim dos Cogumelos': {
      for (const rg of STORY_SPORE_RINGS) {
        const d = Math.hypot(x - rg.x, y - rg.y);
        if (Math.abs(d - rg.r) <= 24) {
          return { kind: 'spore', label: 'Esporos Brilhantes' };
        }
      }
      return null;
    }

    case 'Abismo Submerso': {
      const dist = Math.hypot(x, y);
      if (dist <= 325) {
        return { kind: 'water', label: 'Corrente Abissal' };
      }
      return null;
    }

    case 'Ruínas do Deserto': {
      const dist = Math.hypot(x, y);
      if (dist <= 98) {
        return { kind: 'sand', label: 'Altar Solar' };
      }
      return null;
    }

    case 'Pico das Nuvens': {
      const drift = reducedMotion ? 0 : Math.sin(ambientTime * 0.7) * 18;
      for (let i = 0; i < STORY_CLOUD_POCKETS.length; i++) {
        const [bx, by, r] = STORY_CLOUD_POCKETS[i];
        const cx = i === 0 || i === 3 ? bx + drift : bx - drift;
        if (Math.hypot(x - cx, y - by) <= r * 0.92) {
          return { kind: 'wind', label: 'Corrente Celeste' };
        }
      }
      return null;
    }

    case 'Vale dos Dragões': {
      const dist = Math.hypot(x, y);
      if (dist >= 178 && dist <= 222) {
        return { kind: 'dragon', label: 'Energia Dracônica' };
      }
      return null;
    }

    case 'Forja de Aço': {
      const dist = Math.hypot(x, y);
      if (dist <= 116) {
        return { kind: 'lava', label: 'Metal Fundido' };
      }
      return null;
    }

    case 'Floresta Assombrada': {
      for (const [lx, ly] of STORY_HAUNTED_LANTERNS) {
        if (Math.hypot(x - lx, y - ly) <= 74) {
          return { kind: 'ghost', label: 'Névoa Espectral' };
        }
      }
      return null;
    }

    case 'Cânion Tóxico': {
      for (const st of STORY_ACID_STREAMS) {
        if (isPointNearPolyline(x, y, st, 16)) {
          return { kind: 'poison', label: 'Riacho Ácido' };
        }
      }
      return null;
    }

    case 'Cidadela Psíquica': {
      if (Math.hypot(x, y) <= 106) {
        return { kind: 'psychic', label: 'Campo Psíquico' };
      }
      return null;
    }

    case 'Trono do Infinito': {
      const rot = reducedMotion ? 0 : ambientTime * 0.24;
      for (let i = 0; i < 6; i++) {
        const a = rot + (i * Math.PI) / 3;
        const rx = Math.cos(a) * 240;
        const ry = Math.sin(a) * 240;
        if (Math.hypot(x - rx, y - ry) <= 44) {
          return { kind: 'psychic', label: 'Fenda Dimensional' };
        }
      }
      return null;
    }

    default:
      return null;
  }
}

/**
 * Evaluates Pokémon elemental type interactions with a Story Mode terrain landmark.
 * - Fire in Water -> Super Effective damage + steam
 * - Any non-Fire in Lava / Molten Metal -> Lava damage (super effective vs Grass/Ice/Bug/Steel, immune for Fire)
 * - Poison/Acid -> Immune for Poison & Steel, damage to all others (super effective vs Grass/Fairy)
 * - Electrified Floor -> Boost for Electric, Ground immune, damage to others (super effective vs Water/Flying)
 * - Glacial Ice, Spores, Sand, Crystals, Spectral Mist, Sky Winds, Draconic Crest, Psychic Rifts -> Authentic Pokémon synergies & hazards!
 */
export function evaluateStoryTerrainInteraction(
  sample: StoryTerrainSample,
  pokemonType: CombatTypeId
): StoryTerrainEffect {
  const { kind, label } = sample;

  switch (kind) {
    case 'water': {
      if (pokemonType === 'fire') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_super',
          damagePct: 0.095,
          minDamage: 9,
          speedMult: 0.8,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'ÁGUA! PERIGO!',
          damagePrefix: 'ÁGUA!',
          hudBadge: `${label} · Dano em Fogo!`,
          hudTone: 'danger',
          accentColor: '#38BDF8',
          particleColor: '#E0F2FE',
          particleShape: 'bubble',
        };
      }
      if (pokemonType === 'ground' || pokemonType === 'rock') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard',
          damagePct: 0.075,
          minDamage: 7,
          speedMult: 0.8,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'ÁGUA! FRACO!',
          damagePrefix: 'ÁGUA!',
          hudBadge: `${label} · Dano Elemental!`,
          hudTone: 'danger',
          accentColor: '#38BDF8',
          particleColor: '#7DD3FC',
          particleShape: 'bubble',
        };
      }
      if (pokemonType === 'water') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.24,
          healPctPerSec: 0.028,
          superChargePerSec: 1.5,
          entryCallout: 'NADO VELOZ!',
          damagePrefix: '',
          hudBadge: `${label} · Nado Veloz (+Vel/Cura)`,
          hudTone: 'boost',
          accentColor: '#22D3EE',
          particleColor: '#67E8F9',
          particleShape: 'bubble',
        };
      }
      if (pokemonType === 'grass') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.08,
          healPctPerSec: 0.025,
          superChargePerSec: 0,
          entryCallout: 'ABSORVE ÁGUA!',
          damagePrefix: '',
          hudBadge: `${label} · Absorção (+Cura)`,
          hudTone: 'boost',
          accentColor: '#4ADE80',
          particleColor: '#86EFAC',
          particleShape: 'bubble',
        };
      }
      if (pokemonType === 'flying') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.04,
          healPctPerSec: 0,
          superChargePerSec: 0,
          damagePrefix: '',
          hudBadge: `${label} · Sobrevoo Seguro`,
          hudTone: 'immune',
          accentColor: '#7DD3FC',
          particleColor: '#BAE6FD',
          particleShape: 'dust',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'slow',
        damagePct: 0,
        minDamage: 0,
        speedMult: 0.88,
        healPctPerSec: 0,
        superChargePerSec: 0,
        damagePrefix: '',
        hudBadge: `${label} · Água Rasa`,
        hudTone: 'slow',
        accentColor: '#38BDF8',
        particleColor: '#BAE6FD',
        particleShape: 'bubble',
      };
    }

    case 'lava': {
      if (pokemonType === 'fire') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.18,
          healPctPerSec: 0.028,
          superChargePerSec: 2.0,
          entryCallout: 'IMUNE À LAVA!',
          damagePrefix: '',
          hudBadge: `${label} · Fogo Imune (+Vel/Cura)`,
          hudTone: 'boost',
          accentColor: '#FB923C',
          particleColor: '#FDE047',
          particleShape: 'flame',
        };
      }
      if (
        pokemonType === 'grass' ||
        pokemonType === 'ice' ||
        pokemonType === 'bug' ||
        pokemonType === 'steel'
      ) {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_super',
          damagePct: 0.115,
          minDamage: 11,
          speedMult: 0.84,
          healPctPerSec: 0,
          superChargePerSec: 0,
          statusChance: { status: 'brn', chance: 0.32 },
          entryCallout: 'LAVA! SUPER!',
          damagePrefix: 'LAVA! SUPER!',
          hudBadge: `${label} · Queimadura Crítica!`,
          hudTone: 'danger',
          accentColor: '#F97316',
          particleColor: '#FB923C',
          particleShape: 'flame',
        };
      }
      if (pokemonType === 'water' || pokemonType === 'rock' || pokemonType === 'dragon') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_resist',
          damagePct: 0.055,
          minDamage: 5,
          speedMult: 0.9,
          healPctPerSec: 0,
          superChargePerSec: 0,
          statusChance: { status: 'brn', chance: 0.12 },
          entryCallout: 'LAVA QUENTE!',
          damagePrefix: 'LAVA!',
          hudBadge: `${label} · Calor Abrasador!`,
          hudTone: 'danger',
          accentColor: '#FB923C',
          particleColor: '#FDBA74',
          particleShape: 'flame',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'hazard',
        damagePct: 0.085,
        minDamage: 8,
        speedMult: 0.88,
        healPctPerSec: 0,
        superChargePerSec: 0,
        statusChance: { status: 'brn', chance: 0.22 },
        entryCallout: 'LAVA!',
        damagePrefix: 'LAVA!',
        hudBadge: `${label} · Queimando!`,
        hudTone: 'danger',
        accentColor: '#F97316',
        particleColor: '#FB923C',
        particleShape: 'flame',
      };
    }

    case 'thorns': {
      if (pokemonType === 'grass') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.15,
          healPctPerSec: 0.02,
          superChargePerSec: 1.5,
          entryCallout: 'IMUNE A ESPINHOS!',
          damagePrefix: '',
          hudBadge: `${label} · Planta Imune (+Vel/Cura)`,
          hudTone: 'boost',
          accentColor: '#4ADE80',
          particleColor: '#86EFAC',
          particleShape: 'spark',
        };
      }
      if (pokemonType === 'steel' || pokemonType === 'rock' || pokemonType === 'flying') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.0,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'ESP. BLOQUEADO!',
          damagePrefix: '',
          hudBadge: `${label} · Imune aos Espinhos`,
          hudTone: 'immune',
          accentColor: '#94A3B8',
          particleColor: '#CBD5E1',
          particleShape: 'spark',
        };
      }
      if (pokemonType === 'fire') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.02,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'QUEIMA ESPINHOS!',
          damagePrefix: '',
          hudBadge: `${label} · Chamas Queimam Espinhos`,
          hudTone: 'immune',
          accentColor: '#FB923C',
          particleColor: '#FDBA74',
          particleShape: 'flame',
        };
      }
      if (pokemonType === 'water' || pokemonType === 'ground') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_super',
          damagePct: 0.1,
          minDamage: 10,
          speedMult: 0.78,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'ESPINHOS! SUPER!',
          damagePrefix: 'ESPINHOS! SUPER!',
          hudBadge: `${label} · Espinhos Críticos!`,
          hudTone: 'danger',
          accentColor: '#84CC16',
          particleColor: '#FB7185',
          particleShape: 'spark',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'hazard',
        damagePct: 0.075,
        minDamage: 7,
        speedMult: 0.82,
        healPctPerSec: 0,
        superChargePerSec: 0,
        entryCallout: 'ESPINHOS!',
        damagePrefix: 'ESPINHOS!',
        hudBadge: `${label} · Perfuração!`,
        hudTone: 'danger',
        accentColor: '#84CC16',
        particleColor: '#A3E635',
        particleShape: 'spark',
      };
    }

    case 'ice': {
      if (pokemonType === 'ice') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.25,
          healPctPerSec: 0.022,
          superChargePerSec: 1.5,
          entryCallout: 'VELOZ NO GELO!',
          damagePrefix: '',
          hudBadge: `${label} · Domínio Glacial (+Vel)`,
          hudTone: 'boost',
          accentColor: '#7DD3FC',
          particleColor: '#E0F2FE',
          particleShape: 'ice_shard',
        };
      }
      if (pokemonType === 'fire') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.05,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'DERRETE O GELO!',
          damagePrefix: '',
          hudBadge: `${label} · Calor Protetor`,
          hudTone: 'immune',
          accentColor: '#FB923C',
          particleColor: '#F8FAFC',
          particleShape: 'bubble',
        };
      }
      if (
        pokemonType === 'grass' ||
        pokemonType === 'dragon' ||
        pokemonType === 'ground' ||
        pokemonType === 'flying'
      ) {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_super',
          damagePct: 0.085,
          minDamage: 8,
          speedMult: 0.78,
          healPctPerSec: 0,
          superChargePerSec: 0,
          statusChance: { status: 'frz', chance: 0.18 },
          entryCallout: 'FRIO EXTREMO!',
          damagePrefix: 'GELO!',
          hudBadge: `${label} · Geada Crítica!`,
          hudTone: 'danger',
          accentColor: '#38BDF8',
          particleColor: '#BAE6FD',
          particleShape: 'ice_shard',
        };
      }
      if (pokemonType === 'water' || pokemonType === 'steel') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 0.94,
          healPctPerSec: 0,
          superChargePerSec: 0,
          damagePrefix: '',
          hudBadge: `${label} · Resistente ao Frio`,
          hudTone: 'immune',
          accentColor: '#7DD3FC',
          particleColor: '#E0F2FE',
          particleShape: 'ice_shard',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'slow',
        damagePct: 0,
        minDamage: 0,
        speedMult: 0.84,
        healPctPerSec: 0,
        superChargePerSec: 0,
        damagePrefix: '',
        hudBadge: `${label} · Piso Congelado`,
        hudTone: 'slow',
        accentColor: '#7DD3FC',
        particleColor: '#E0F2FE',
        particleShape: 'ice_shard',
      };
    }

    case 'poison': {
      if (pokemonType === 'poison') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.18,
          healPctPerSec: 0.028,
          superChargePerSec: 1.5,
          entryCallout: 'IMUNE AO ÁCIDO!',
          damagePrefix: '',
          hudBadge: `${label} · Imune (+Vel/Cura)`,
          hudTone: 'boost',
          accentColor: '#A855F7',
          particleColor: '#D8B4FE',
          particleShape: 'bubble',
        };
      }
      if (pokemonType === 'steel') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.0,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'AÇO IMUNE!',
          damagePrefix: '',
          hudBadge: `${label} · Aço Imune ao Veneno`,
          hudTone: 'immune',
          accentColor: '#CBD5E1',
          particleColor: '#E2E8F0',
          particleShape: 'spark',
        };
      }
      if (pokemonType === 'grass' || pokemonType === 'fairy') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_super',
          damagePct: 0.105,
          minDamage: 10,
          speedMult: 0.82,
          healPctPerSec: 0,
          superChargePerSec: 0,
          statusChance: { status: 'psn', chance: 0.34 },
          entryCallout: 'ÁCIDO! SUPER!',
          damagePrefix: 'ÁCIDO! SUPER!',
          hudBadge: `${label} · Veneno Crítico!`,
          hudTone: 'danger',
          accentColor: '#A3E635',
          particleColor: '#C084FC',
          particleShape: 'bubble',
        };
      }
      if (pokemonType === 'ground' || pokemonType === 'rock' || pokemonType === 'ghost') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_resist',
          damagePct: 0.05,
          minDamage: 5,
          speedMult: 0.86,
          healPctPerSec: 0,
          superChargePerSec: 0,
          statusChance: { status: 'psn', chance: 0.14 },
          damagePrefix: 'ÁCIDO!',
          hudBadge: `${label} · Corrosão Leve`,
          hudTone: 'danger',
          accentColor: '#A855F7',
          particleColor: '#A3E635',
          particleShape: 'bubble',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'hazard',
        damagePct: 0.08,
        minDamage: 8,
        speedMult: 0.84,
        healPctPerSec: 0,
        superChargePerSec: 0,
        statusChance: { status: 'psn', chance: 0.24 },
        entryCallout: 'VENENO!',
        damagePrefix: 'VENENO!',
        hudBadge: `${label} · Corrosivo!`,
        hudTone: 'danger',
        accentColor: '#A3E635',
        particleColor: '#C084FC',
        particleShape: 'bubble',
      };
    }

    case 'electric': {
      if (pokemonType === 'electric') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.24,
          healPctPerSec: 0.015,
          superChargePerSec: 4.0,
          entryCallout: 'SOBRECARGA!',
          damagePrefix: '',
          hudBadge: `${label} · Sobrecarga (+Vel/Super)`,
          hudTone: 'boost',
          accentColor: '#FACC15',
          particleColor: '#FEF08A',
          particleShape: 'zap',
        };
      }
      if (pokemonType === 'ground') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.04,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'ATERRADO!',
          damagePrefix: '',
          hudBadge: `${label} · Terra Imune a Raios`,
          hudTone: 'immune',
          accentColor: '#D97706',
          particleColor: '#FDE68A',
          particleShape: 'dust',
        };
      }
      if (pokemonType === 'water' || pokemonType === 'flying') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_super',
          damagePct: 0.105,
          minDamage: 10,
          speedMult: 0.85,
          healPctPerSec: 0,
          superChargePerSec: 0,
          statusChance: { status: 'par', chance: 0.26 },
          entryCallout: 'CHOQUE! SUPER!',
          damagePrefix: 'CHOQUE! SUPER!',
          hudBadge: `${label} · Alta Tensão Crítica!`,
          hudTone: 'danger',
          accentColor: '#FACC15',
          particleColor: '#FEF08A',
          particleShape: 'zap',
        };
      }
      if (pokemonType === 'grass' || pokemonType === 'dragon') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_resist',
          damagePct: 0.05,
          minDamage: 5,
          speedMult: 0.92,
          healPctPerSec: 0,
          superChargePerSec: 0,
          statusChance: { status: 'par', chance: 0.1 },
          damagePrefix: 'CHOQUE!',
          hudBadge: `${label} · Choque Leve`,
          hudTone: 'danger',
          accentColor: '#FACC15',
          particleColor: '#FDE047',
          particleShape: 'zap',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'hazard',
        damagePct: 0.08,
        minDamage: 8,
        speedMult: 0.9,
        healPctPerSec: 0,
        superChargePerSec: 0,
        statusChance: { status: 'par', chance: 0.18 },
        entryCallout: 'CHOQUE!',
        damagePrefix: 'CHOQUE!',
        hudBadge: `${label} · Descarga Elétrica!`,
        hudTone: 'danger',
        accentColor: '#FACC15',
        particleColor: '#FEF08A',
        particleShape: 'zap',
      };
    }

    case 'spore': {
      if (pokemonType === 'grass' || pokemonType === 'bug' || pokemonType === 'poison') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.15,
          healPctPerSec: 0.025,
          superChargePerSec: 1.5,
          entryCallout: 'ESPOROS CURATIVOS!',
          damagePrefix: '',
          hudBadge: `${label} · Regeneração (+Vel/Cura)`,
          hudTone: 'boost',
          accentColor: '#2DD4BF',
          particleColor: '#F472B6',
          particleShape: 'star',
        };
      }
      if (pokemonType === 'fire') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.04,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'QUEIMA ESPOROS!',
          damagePrefix: '',
          hudBadge: `${label} · Imune aos Esporos`,
          hudTone: 'immune',
          accentColor: '#FB923C',
          particleColor: '#FDBA74',
          particleShape: 'flame',
        };
      }
      if (pokemonType === 'water' || pokemonType === 'ground' || pokemonType === 'rock') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard',
          damagePct: 0.075,
          minDamage: 7,
          speedMult: 0.82,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'ESPOROS DRENANTES!',
          damagePrefix: 'ESPOROS!',
          hudBadge: `${label} · Dreno de Esporos!`,
          hudTone: 'danger',
          accentColor: '#EC4899',
          particleColor: '#F472B6',
          particleShape: 'bubble',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'slow',
        damagePct: 0,
        minDamage: 0,
        speedMult: 0.88,
        healPctPerSec: 0,
        superChargePerSec: 0,
        damagePrefix: '',
        hudBadge: `${label} · Esporos Densos`,
        hudTone: 'slow',
        accentColor: '#F472B6',
        particleColor: '#F9A8D4',
        particleShape: 'star',
      };
    }

    case 'sand': {
      if (pokemonType === 'ground' || pokemonType === 'rock' || pokemonType === 'steel') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.18,
          healPctPerSec: 0.015,
          superChargePerSec: 1.5,
          entryCallout: 'DOMÍNIO DA AREIA!',
          damagePrefix: '',
          hudBadge: `${label} · Impulso de Areia (+Vel)`,
          hudTone: 'boost',
          accentColor: '#F59E0B',
          particleColor: '#FDE68A',
          particleShape: 'dust',
        };
      }
      if (pokemonType === 'fire') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.12,
          healPctPerSec: 0,
          superChargePerSec: 1.5,
          entryCallout: 'CALOR SOLAR!',
          damagePrefix: '',
          hudBadge: `${label} · Calor Solar (+Vel)`,
          hudTone: 'boost',
          accentColor: '#FB923C',
          particleColor: '#FDBA74',
          particleShape: 'flame',
        };
      }
      if (pokemonType === 'ice' || pokemonType === 'water') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard',
          damagePct: 0.08,
          minDamage: 8,
          speedMult: 0.84,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'CALOR ABRASADOR!',
          damagePrefix: 'CALOR!',
          hudBadge: `${label} · Desidratação!`,
          hudTone: 'danger',
          accentColor: '#EA580C',
          particleColor: '#FDBA74',
          particleShape: 'dust',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'slow',
        damagePct: 0,
        minDamage: 0,
        speedMult: 0.9,
        healPctPerSec: 0,
        superChargePerSec: 0,
        damagePrefix: '',
        hudBadge: `${label} · Areia Pesada`,
        hudTone: 'slow',
        accentColor: '#F59E0B',
        particleColor: '#FDE68A',
        particleShape: 'dust',
      };
    }

    case 'crystal': {
      if (pokemonType === 'rock' || pokemonType === 'steel' || pokemonType === 'ground') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.16,
          healPctPerSec: 0.015,
          superChargePerSec: 1.5,
          entryCallout: 'RESSONÂNCIA!',
          damagePrefix: '',
          hudBadge: `${label} · Ressonância (+Vel)`,
          hudTone: 'boost',
          accentColor: '#38BDF8',
          particleColor: '#E0F2FE',
          particleShape: 'star',
        };
      }
      if (
        pokemonType === 'fire' ||
        pokemonType === 'ice' ||
        pokemonType === 'flying' ||
        pokemonType === 'bug'
      ) {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard',
          damagePct: 0.075,
          minDamage: 7,
          speedMult: 0.88,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'CRISTAIS AFIADOS!',
          damagePrefix: 'CRISTAL!',
          hudBadge: `${label} · Estilhaços de Pedra!`,
          hudTone: 'danger',
          accentColor: '#38BDF8',
          particleColor: '#E879F9',
          particleShape: 'ice_shard',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'neutral',
        damagePct: 0,
        minDamage: 0,
        speedMult: 1.0,
        healPctPerSec: 0,
        superChargePerSec: 0,
        damagePrefix: '',
        hudBadge: `${label} · Estável`,
        hudTone: 'immune',
        accentColor: '#7DD3FC',
        particleColor: '#BAE6FD',
        particleShape: 'star',
      };
    }

    case 'ghost': {
      if (pokemonType === 'ghost' || pokemonType === 'dark') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.2,
          healPctPerSec: 0.018,
          superChargePerSec: 3.5,
          entryCallout: 'PODER ESPECTRAL!',
          damagePrefix: '',
          hudBadge: `${label} · Poder Sombrio (+Vel/Super)`,
          hudTone: 'boost',
          accentColor: '#C084FC',
          particleColor: '#E9D5FF',
          particleShape: 'star',
        };
      }
      if (pokemonType === 'normal') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.0,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'NORMAL IMUNE!',
          damagePrefix: '',
          hudBadge: `${label} · Normal Imune`,
          hudTone: 'immune',
          accentColor: '#E2E8F0',
          particleColor: '#F1F5F9',
          particleShape: 'star',
        };
      }
      if (pokemonType === 'psychic') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_super',
          damagePct: 0.095,
          minDamage: 9,
          speedMult: 0.86,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'MALDIÇÃO! SUPER!',
          damagePrefix: 'ESPECTRO! SUPER!',
          hudBadge: `${label} · Dreno Espectral Crítico!`,
          hudTone: 'danger',
          accentColor: '#A855F7',
          particleColor: '#C084FC',
          particleShape: 'star',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'hazard',
        damagePct: 0.065,
        minDamage: 6,
        speedMult: 0.9,
        healPctPerSec: 0,
        superChargePerSec: 0,
        entryCallout: 'MALDIÇÃO!',
        damagePrefix: 'ESPECTRO!',
        hudBadge: `${label} · Dreno Espectral!`,
        hudTone: 'danger',
        accentColor: '#A855F7',
        particleColor: '#D8B4FE',
        particleShape: 'star',
      };
    }

    case 'wind': {
      if (pokemonType === 'flying' || pokemonType === 'dragon') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.24,
          healPctPerSec: 0.015,
          superChargePerSec: 2.0,
          entryCallout: 'CORRENTE AÉREA!',
          damagePrefix: '',
          hudBadge: `${label} · Voo Turbinado (+Vel)`,
          hudTone: 'boost',
          accentColor: '#7DD3FC',
          particleColor: '#FFFFFF',
          particleShape: 'dust',
        };
      }
      if (pokemonType === 'grass' || pokemonType === 'fighting' || pokemonType === 'bug') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard',
          damagePct: 0.075,
          minDamage: 7,
          speedMult: 0.84,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'VENTO CORTANTE!',
          damagePrefix: 'VENTO!',
          hudBadge: `${label} · Rajada Cortante!`,
          hudTone: 'danger',
          accentColor: '#7DD3FC',
          particleColor: '#E0F2FE',
          particleShape: 'spark',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'slow',
        damagePct: 0,
        minDamage: 0,
        speedMult: 0.9,
        healPctPerSec: 0,
        superChargePerSec: 0,
        damagePrefix: '',
        hudBadge: `${label} · Vento Forte`,
        hudTone: 'slow',
        accentColor: '#93C5FD',
        particleColor: '#FFFFFF',
        particleShape: 'dust',
      };
    }

    case 'dragon': {
      if (pokemonType === 'dragon') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.22,
          healPctPerSec: 0.02,
          superChargePerSec: 3.5,
          entryCallout: 'AURA DRACÔNICA!',
          damagePrefix: '',
          hudBadge: `${label} · Aura Dracônica (+Vel/Super)`,
          hudTone: 'boost',
          accentColor: '#A78BFA',
          particleColor: '#FBBF24',
          particleShape: 'star',
        };
      }
      if (pokemonType === 'fairy' || pokemonType === 'steel') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.04,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'IMUNE AO DRAGÃO!',
          damagePrefix: '',
          hudBadge: `${label} · Resistência Dracônica`,
          hudTone: 'immune',
          accentColor: '#F472B6',
          particleColor: '#FBCFE8',
          particleShape: 'star',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'hazard',
        damagePct: 0.075,
        minDamage: 7,
        speedMult: 0.9,
        healPctPerSec: 0,
        superChargePerSec: 0,
        entryCallout: 'PRESSÃO DRACÔNICA!',
        damagePrefix: 'DRAGÃO!',
        hudBadge: `${label} · Energia Dracônica!`,
        hudTone: 'danger',
        accentColor: '#8B5CF6',
        particleColor: '#C4B5FD',
        particleShape: 'star',
      };
    }

    case 'psychic': {
      if (pokemonType === 'psychic') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'boost',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.2,
          healPctPerSec: 0.02,
          superChargePerSec: 4.0,
          entryCallout: 'SINCRONIA MENTAL!',
          damagePrefix: '',
          hudBadge: `${label} · Sincronia (+Vel/Super)`,
          hudTone: 'boost',
          accentColor: '#E879F9',
          particleColor: '#FDE047',
          particleShape: 'star',
        };
      }
      if (pokemonType === 'dark') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'immune',
          damagePct: 0,
          minDamage: 0,
          speedMult: 1.04,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'MENTE BLINDADA!',
          damagePrefix: '',
          hudBadge: `${label} · Sombrio Imune`,
          hudTone: 'immune',
          accentColor: '#94A3B8',
          particleColor: '#CBD5E1',
          particleShape: 'star',
        };
      }
      if (pokemonType === 'fighting' || pokemonType === 'poison') {
        return {
          terrain: kind,
          terrainLabel: label,
          outcome: 'hazard_super',
          damagePct: 0.1,
          minDamage: 10,
          speedMult: 0.85,
          healPctPerSec: 0,
          superChargePerSec: 0,
          entryCallout: 'PSÍQUICO! SUPER!',
          damagePrefix: 'PSÍQUICO! SUPER!',
          hudBadge: `${label} · Choque Mental Crítico!`,
          hudTone: 'danger',
          accentColor: '#F472B6',
          particleColor: '#FDE047',
          particleShape: 'star',
        };
      }
      return {
        terrain: kind,
        terrainLabel: label,
        outcome: 'hazard',
        damagePct: 0.075,
        minDamage: 7,
        speedMult: 0.9,
        healPctPerSec: 0,
        superChargePerSec: 0,
        entryCallout: 'FENDA INSTÁVEL!',
        damagePrefix: 'PSÍQUICO!',
        hudBadge: `${label} · Energia Instável!`,
        hudTone: 'danger',
        accentColor: '#E879F9',
        particleColor: '#F0ABFC',
        particleShape: 'star',
      };
    }
  }
}
