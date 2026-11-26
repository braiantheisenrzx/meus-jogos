/**
 * Dedicated Super Attack entity models and GBA-inspired Canvas 2D VFX renderers
 * for all playable Pokémon in Masmorra de Ondas.
 */

export interface FlamethrowerSuper {
  kind: 'flamethrower';
  timer: number;
  maxTimer: number;
  tickAccum: number;
  sfxAccum: number;
  angle: number;
  range: number;
  halfSpread: number;
  damagePerTick: number;
}

export interface TripleThunderStrikeVisual {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  seed: number;
}

export interface TripleThunderSuper {
  kind: 'triple_thunder';
  strikesLeft: number;
  nextStrikeTimer: number;
  radius: number;
  damage: number;
  struckEnemyIds: Set<number>;
  visuals: TripleThunderStrikeVisual[];
}

export interface LeafStormSuper {
  kind: 'leaf_storm';
  timer: number;
  maxTimer: number;
  angle: number;
  radius: number;
  tickAccum: number;
  damagePerTick: number;
  deflectFlash: number;
}

export interface HmSurfSuper {
  kind: 'hm_surf';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  halfWidth: number;
  life: number;
  maxLife: number;
  damage: number;
  hitIds: Set<number>;
}

export interface StarExplosionSuper {
  kind: 'star_explosion';
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

export interface GiantAuraSphereSuper {
  kind: 'giant_aura_sphere';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  explosionDamage: number;
  explosionRadius: number;
  hitIds: Set<number>;
  hitCooldowns: Map<number, number>;
}

export interface PsychicWaveSuper {
  kind: 'psychic_wave';
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  damage: number;
  hitIds: Set<number>;
}

export interface ShadowDiveSuper {
  kind: 'shadow_dive';
  timer: number;
  maxTimer: number;
  auraRadius: number;
  tickAccum: number;
  damagePerTick: number;
  resurfaceDamage: number;
}

export interface IceBeamSuper {
  kind: 'ice_beam';
  originX: number;
  originY: number;
  endX: number;
  endY: number;
  angle: number;
  length: number;
  halfWidth: number;
  life: number;
  maxLife: number;
  damage: number;
  hitIds: Set<number>;
}

export interface GiantShadowBallSuper {
  kind: 'giant_shadow_ball';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  explosionRadius: number;
  pierceLeft: number;
  hitIds: Set<number>;
}

export interface XScissorSuper {
  kind: 'x_scissor';
  x: number;
  y: number;
  angle: number;
  size: number;
  life: number;
  maxLife: number;
}

export interface MegaMeteorFragment {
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
}

export interface MegaDragonMeteorSuper {
  kind: 'mega_dragon_meteor';
  meteors: MegaMeteorFragment[];
}

export interface WispCrescentSuper {
  kind: 'wisp_crescent';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  hitIds: Set<number>;
  isShiny?: boolean;
}

export interface StormCloudEntity {
  x: number;
  y: number;
  targetEnemyId: number | null;
  strikeTimer: number;
  hoverSeed: number;
  flashTimer: number;
}

export interface StormCloudBoltFx {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  radius: number;
  life: number;
  maxLife: number;
  seed: number;
}

export interface StormCloudsSuper {
  kind: 'storm_clouds';
  timer: number;
  maxTimer: number;
  strikeRadius: number;
  damage: number;
  clouds: StormCloudEntity[];
  bolts: StormCloudBoltFx[];
  isShiny?: boolean;
}

export interface RookideeSwoopSuper {
  kind: 'rookidee_swoop';
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  timer: number;
  maxTimer: number;
  daggerDamage: number;
  landingTriggered: boolean;
  isShiny?: boolean;
}

export interface AegislashSlashStep {
  angle: number;
  delay: number;
  fired: boolean;
  life: number;
  maxLife: number;
  range: number;
  halfWidth: number;
  damage: number;
  isFinisher: boolean;
  originX: number;
  originY: number;
}

export interface AegislashTripleSlashSuper {
  kind: 'aegislash_triple_slash';
  slashes: AegislashSlashStep[];
  isShiny?: boolean;
}

export interface SandileQuicksandSuper {
  kind: 'sandile_quicksand';
  timer: number;
  maxTimer: number;
  radius: number;
  tickAccum: number;
  damagePerTick: number;
  isShiny?: boolean;
}

export interface SlakothNapSuper {
  kind: 'slakoth_nap';
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  isShiny?: boolean;
}

export type ArceusBeamElement =
  | 'grass'
  | 'fire'
  | 'ice'
  | 'electric'
  | 'fairy'
  | 'normal'
  | 'poison'
  | 'dragon';

export interface ArceusElementalBeamSuper {
  kind: 'arceus_elemental_beam';
  element: ArceusBeamElement;
  originX: number;
  originY: number;
  endX: number;
  endY: number;
  angle: number;
  length: number;
  halfWidth: number;
  life: number;
  maxLife: number;
  damage: number;
  hitIds: Set<number>;
  isShiny?: boolean;
}

export interface MegaWaterShurikenSuper {
  kind: 'mega_water_shuriken';
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  radius: number;
  spinAngle: number;
  life: number;
  maxLife: number;
  damage: number;
  splashRadius: number;
  hitCooldowns: Map<number, number>;
  trail: Array<{ x: number; y: number }>;
  targetEnemyId: number | null;
  isShiny?: boolean;
}

export interface IronArmorSuper {
  kind: 'iron_armor';
  armorRatio: number;
  pulseTime: number;
  isShiny?: boolean;
}

export interface GiantBoneSuper {
  kind: 'giant_bone';
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  radius: number;
  spinAngle: number;
  returning: boolean;
  life: number;
  maxLife: number;
  damage: number;
  hitIds: Set<number>;
  trail: Array<{ x: number; y: number }>;
  isShiny?: boolean;
}

export interface RepulsionBeamSuper {
  kind: 'repulsion_beam';
  timer: number;
  maxTimer: number;
  tickAccum: number;
  sfxAccum: number;
  angle: number;
  range: number;
  halfSpread: number;
  damagePerTick: number;
  pushForce: number;
  isShiny?: boolean;
}

export interface ZoruaMegaDashSuper {
  kind: 'zorua_mega_dash';
  timer: number;
  maxTimer: number;
  vx: number;
  vy: number;
  angle: number;
  hitRadius: number;
  damage: number;
  hitIds: Set<number>;
  trail: Array<{ x: number; y: number }>;
  isShiny?: boolean;
}

export interface SonicWaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  hitIds: Set<number>;
}

export interface SonicWavesSuper {
  kind: 'sonic_waves';
  wavesLeft: number;
  nextWaveTimer: number;
  maxRadius: number;
  damage: number;
  stunSec: number;
  variant: 'shinx' | 'zubat';
  rings: SonicWaveRing[];
  isShiny?: boolean;
}

export interface ProtectiveTornadoSuper {
  kind: 'protective_tornado';
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  tickAccum: number;
  damagePerTick: number;
  pushForce: number;
  deflectFlash: number;
}

export interface WoodenDamSuper {
  kind: 'wooden_dam';
  x: number;
  y: number;
  angle: number;
  halfLength: number;
  thickness: number;
  timer: number;
  maxTimer: number;
}

export interface MudSwampSuper {
  kind: 'mud_swamp';
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  tickAccum: number;
  damagePerTick: number;
}

export interface SirenAuraSuper {
  kind: 'siren_aura';
  radius: number;
  timer: number;
  maxTimer: number;
  tickAccum: number;
  damagePerTick: number;
}

export interface DoomMarkSuper {
  kind: 'doom_mark';
  targetEnemyId: number | null;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  damage: number;
  struck: boolean;
  slashLife: number;
  slashMaxLife: number;
}

export interface SandCycloneSuper {
  kind: 'sand_cyclone';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  timer: number;
  maxTimer: number;
  tickAccum: number;
  damagePerTick: number;
}

export interface GigatonSmashSuper {
  kind: 'gigaton_smash';
  x: number;
  y: number;
  angle: number;
  radius: number;
  chargeTimer: number;
  maxCharge: number;
  damage: number;
  smashed: boolean;
  impactLife: number;
  impactMaxLife: number;
}

export interface CelestialStarEntity {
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
}

export interface CelestialBlessingSuper {
  kind: 'celestial_blessing';
  stars: CelestialStarEntity[];
}

export interface MountainBoulderEntity {
  startX: number;
  startY: number;
  x: number;
  y: number;
  radius: number;
  hitIds: Set<number>;
}

export interface MountainCollapseSuper {
  kind: 'mountain_collapse';
  centerX: number;
  centerY: number;
  timer: number;
  maxTimer: number;
  damage: number;
  boulders: MountainBoulderEntity[];
  crushed: boolean;
}

export interface ChaosBeamsSuper {
  kind: 'chaos_beams';
  angle: number;
  spinSpeed: number;
  length: number;
  halfWidth: number;
  timer: number;
  maxTimer: number;
  tickAccum: number;
  damagePerTick: number;
}

export interface ScorchingSunSuper {
  kind: 'scorching_sun';
  radius: number;
  timer: number;
  maxTimer: number;
  tickAccum: number;
  damagePerTick: number;
  meltFlash: number;
}

export interface GeneralExecuteSuper {
  kind: 'general_execute';
  x: number;
  y: number;
  angle: number;
  size: number;
  life: number;
  maxLife: number;
}

export interface TelekineticCollapseSuper {
  kind: 'telekinetic_collapse';
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
  slammed: boolean;
  slamLife: number;
  slamMaxLife: number;
  caughtEnemyIds: Set<number>;
}

export interface DistortionWorldSuper {
  kind: 'distortion_world';
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
  emerged: boolean;
  blastLife: number;
  blastMaxLife: number;
}

export interface AreaBurstSuper {
  kind: 'area_burst';
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  secondaryColor: string;
  theme:
    | 'sleep_powder'
    | 'migraine'
    | 'purify'
    | 'belly_slam'
    | 'seismic_crater'
    | 'fissure'
    | 'rage_fist'
    | 'cocoon';
}

export type ActiveSuperEffect =
  | FlamethrowerSuper
  | TripleThunderSuper
  | LeafStormSuper
  | HmSurfSuper
  | StarExplosionSuper
  | GiantAuraSphereSuper
  | PsychicWaveSuper
  | ShadowDiveSuper
  | IceBeamSuper
  | GiantShadowBallSuper
  | XScissorSuper
  | MegaDragonMeteorSuper
  | WispCrescentSuper
  | StormCloudsSuper
  | RookideeSwoopSuper
  | AegislashTripleSlashSuper
  | SandileQuicksandSuper
  | SlakothNapSuper
  | ArceusElementalBeamSuper
  | MegaWaterShurikenSuper
  | IronArmorSuper
  | GiantBoneSuper
  | RepulsionBeamSuper
  | ZoruaMegaDashSuper
  | SonicWavesSuper
  | ProtectiveTornadoSuper
  | WoodenDamSuper
  | MudSwampSuper
  | SirenAuraSuper
  | DoomMarkSuper
  | SandCycloneSuper
  | GigatonSmashSuper
  | CelestialBlessingSuper
  | MountainCollapseSuper
  | ChaosBeamsSuper
  | ScorchingSunSuper
  | GeneralExecuteSuper
  | TelekineticCollapseSuper
  | DistortionWorldSuper
  | AreaBurstSuper;

/**
 * Renders ground-level Super Attack layers (auras, shadow pools, surf wakes, psychic floor rings, meteor craters).
 */
export function drawSuperEffectGround(
  ctx: CanvasRenderingContext2D,
  eff: ActiveSuperEffect,
  px: number,
  py: number,
  animTime: number
): void {
  switch (eff.kind) {
    case 'shadow_dive': {
      drawGengarShadowDiveGround(ctx, px, py, eff, animTime);
      break;
    }
    case 'psychic_wave': {
      drawPsychicWaveGround(ctx, eff, animTime);
      break;
    }
    case 'leaf_storm': {
      drawLeafStormGround(ctx, px, py, eff, animTime);
      break;
    }
    case 'hm_surf': {
      drawHmSurfGroundWake(ctx, eff, animTime);
      break;
    }
    case 'star_explosion': {
      drawStarExplosionGround(ctx, eff, animTime);
      break;
    }
    case 'mega_dragon_meteor': {
      drawMegaDragonMeteorGround(ctx, eff, animTime);
      break;
    }
    case 'wisp_crescent': {
      drawWispCrescentGround(ctx, eff, animTime);
      break;
    }
    case 'storm_clouds': {
      drawStormCloudsGround(ctx, eff, animTime);
      break;
    }
    case 'rookidee_swoop': {
      drawRookideeSwoopGround(ctx, eff, animTime);
      break;
    }
    case 'sandile_quicksand': {
      drawSandileQuicksandGround(ctx, px, py, eff, animTime);
      break;
    }
    case 'slakoth_nap': {
      drawSlakothNapGround(ctx, eff, animTime);
      break;
    }
    case 'arceus_elemental_beam': {
      drawArceusElementalBeamGround(ctx, eff, animTime);
      break;
    }
    case 'mega_water_shuriken': {
      drawMegaWaterShurikenGround(ctx, eff, animTime);
      break;
    }
    case 'iron_armor': {
      drawIronArmorGround(ctx, px, py, eff, animTime);
      break;
    }
    case 'giant_bone': {
      drawGiantBoneGround(ctx, eff, animTime);
      break;
    }
    case 'zorua_mega_dash': {
      drawZoruaMegaDashGround(ctx, eff, animTime);
      break;
    }
    case 'sonic_waves': {
      drawSonicWavesGround(ctx, eff, animTime);
      break;
    }
    case 'protective_tornado': {
      drawProtectiveTornadoGround(ctx, eff, animTime);
      break;
    }
    case 'wooden_dam': {
      drawWoodenDamGround(ctx, eff);
      break;
    }
    case 'mud_swamp': {
      drawMudSwampGround(ctx, eff, animTime);
      break;
    }
    case 'siren_aura': {
      drawSirenAuraGround(ctx, px, py, eff, animTime);
      break;
    }
    case 'sand_cyclone': {
      drawSandCycloneGround(ctx, eff, animTime);
      break;
    }
    case 'gigaton_smash': {
      drawGigatonSmashGround(ctx, eff, animTime);
      break;
    }
    case 'scorching_sun': {
      drawScorchingSunGround(ctx, px, py, eff, animTime);
      break;
    }
    case 'telekinetic_collapse': {
      drawTelekineticCollapseGround(ctx, eff, animTime);
      break;
    }
    case 'distortion_world': {
      drawDistortionWorldGround(ctx, px, py, eff, animTime);
      break;
    }
    case 'area_burst': {
      drawAreaBurstGround(ctx, eff, animTime);
      break;
    }
    default:
      break;
  }
}

/**
 * Renders foreground/aerial Super Attack layers above Pokémon and obstacles.
 */
export function drawSuperEffectOver(
  ctx: CanvasRenderingContext2D,
  eff: ActiveSuperEffect,
  px: number,
  py: number,
  animTime: number
): void {
  switch (eff.kind) {
    case 'flamethrower': {
      drawFlamethrowerStream(ctx, px, py, eff, animTime);
      break;
    }
    case 'triple_thunder': {
      drawTripleThunderPillars(ctx, eff, animTime);
      break;
    }
    case 'leaf_storm': {
      drawLeafStormVortex(ctx, px, py, eff, animTime);
      break;
    }
    case 'hm_surf': {
      drawHmSurfWaveCrest(ctx, eff, animTime);
      break;
    }
    case 'star_explosion': {
      drawStarExplosionRays(ctx, eff, animTime);
      break;
    }
    case 'giant_aura_sphere': {
      drawGiantAuraSphere(ctx, eff, animTime);
      break;
    }
    case 'ice_beam': {
      drawIceBeamRay(ctx, eff, animTime);
      break;
    }
    case 'giant_shadow_ball': {
      drawGiantShadowBall(ctx, eff, animTime);
      break;
    }
    case 'x_scissor': {
      drawXScissorSlash(ctx, eff, animTime);
      break;
    }
    case 'mega_dragon_meteor': {
      drawMegaDragonMeteorSky(ctx, eff, animTime);
      break;
    }
    case 'wisp_crescent': {
      drawWispCrescentWave(ctx, eff, animTime);
      break;
    }
    case 'storm_clouds': {
      drawStormCloudsOver(ctx, eff, animTime);
      break;
    }
    case 'rookidee_swoop': {
      drawRookideeSwoopOver(ctx, px, py, eff, animTime);
      break;
    }
    case 'aegislash_triple_slash': {
      drawAegislashTripleSlashOver(ctx, eff, animTime);
      break;
    }
    case 'sandile_quicksand': {
      drawSandileQuicksandOver(ctx, px, py, eff, animTime);
      break;
    }
    case 'slakoth_nap': {
      drawSlakothNapOver(ctx, px, py, eff, animTime);
      break;
    }
    case 'arceus_elemental_beam': {
      drawArceusElementalBeamOver(ctx, eff, animTime);
      break;
    }
    case 'mega_water_shuriken': {
      drawMegaWaterShurikenOver(ctx, eff, animTime);
      break;
    }
    case 'iron_armor': {
      drawIronArmorOver(ctx, px, py, eff, animTime);
      break;
    }
    case 'giant_bone': {
      drawGiantBoneOver(ctx, eff, animTime);
      break;
    }
    case 'repulsion_beam': {
      drawRepulsionBeamStream(ctx, px, py, eff, animTime);
      break;
    }
    case 'zorua_mega_dash': {
      drawZoruaMegaDashOver(ctx, px, py, eff, animTime);
      break;
    }
    case 'sonic_waves': {
      drawSonicWavesOver(ctx, eff, animTime);
      break;
    }
    case 'protective_tornado': {
      drawProtectiveTornadoOver(ctx, eff, animTime);
      break;
    }
    case 'wooden_dam': {
      drawWoodenDamOver(ctx, eff);
      break;
    }
    case 'siren_aura': {
      drawSirenAuraOver(ctx, px, py, eff, animTime);
      break;
    }
    case 'doom_mark': {
      drawDoomMarkOver(ctx, eff, animTime);
      break;
    }
    case 'sand_cyclone': {
      drawSandCycloneOver(ctx, eff, animTime);
      break;
    }
    case 'gigaton_smash': {
      drawGigatonSmashOver(ctx, eff, animTime);
      break;
    }
    case 'celestial_blessing': {
      drawCelestialBlessingOver(ctx, eff, animTime);
      break;
    }
    case 'mountain_collapse': {
      drawMountainCollapseOver(ctx, eff, animTime);
      break;
    }
    case 'chaos_beams': {
      drawChaosBeamsOver(ctx, px, py, eff, animTime);
      break;
    }
    case 'scorching_sun': {
      drawScorchingSunOver(ctx, px, py, eff, animTime);
      break;
    }
    case 'general_execute': {
      drawGeneralExecuteOver(ctx, eff);
      break;
    }
    case 'telekinetic_collapse': {
      drawTelekineticCollapseOver(ctx, eff, animTime);
      break;
    }
    case 'distortion_world': {
      drawDistortionWorldOver(ctx, px, py, eff, animTime);
      break;
    }
    case 'area_burst': {
      drawAreaBurstOver(ctx, eff, animTime);
      break;
    }
    default:
      break;
  }
}

// ==================== 1. CHARMANDER — LANÇA-CHAMAS ====================

function drawFlamethrowerStream(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: FlamethrowerSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.timer * 4.5, (eff.maxTimer - eff.timer + 0.08) * 6);
  ctx.save();
  ctx.translate(px, py - 4);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));

  const len = eff.range;
  const maxHalf = Math.tan(eff.halfSpread) * len;

  // Outer crimson flame cone glow
  const outerGrad = ctx.createLinearGradient(14, 0, len, 0);
  outerGrad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
  outerGrad.addColorStop(0.28, 'rgba(249, 115, 22, 0.78)');
  outerGrad.addColorStop(0.75, 'rgba(220, 38, 38, 0.52)');
  outerGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');

  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.lineTo(len, -maxHalf * 0.95);
  ctx.quadraticCurveTo(len + 26, 0, len, maxHalf * 0.95);
  ctx.lineTo(14, 8);
  ctx.closePath();
  ctx.fill();

  // Animated roaring GBA flame blobs streaming down the cone
  const blobCount = 13;
  for (let i = 0; i < blobCount; i++) {
    const phase = (animTime * 4.2 + i / blobCount) % 1;
    const dist = 18 + phase * (len - 22);
    const spreadAtDist = Math.tan(eff.halfSpread) * dist * 0.72;
    const wobble = Math.sin(animTime * 16 + i * 2.1) * spreadAtDist * 0.58;
    const r = (10 + phase * 24) * (1 - phase * 0.22);

    ctx.fillStyle = phase < 0.32 ? '#FEF08A' : phase < 0.68 ? '#FB923C' : '#DC2626';
    ctx.globalAlpha = fade * (1 - phase * 0.72) * 0.92;
    ctx.beginPath();
    ctx.arc(dist, wobble, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner hot flame heart
    if (phase < 0.75) {
      ctx.fillStyle = phase < 0.4 ? '#FFFFFF' : '#FDE047';
      ctx.globalAlpha = fade * (1 - phase * 0.8) * 0.88;
      ctx.beginPath();
      ctx.arc(dist - r * 0.15, wobble, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Intense nozzle ignition flash
  const flashR = 14 + Math.sin(animTime * 28) * 3;
  ctx.globalAlpha = fade * 0.95;
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(16, 0, flashR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(16, 0, flashR * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ==================== 2. PIKACHU — TROVÃO TRIPLO ====================

function drawTripleThunderPillars(
  ctx: CanvasRenderingContext2D,
  eff: TripleThunderSuper,
  animTime: number
): void {
  for (const strike of eff.visuals) {
    const t = Math.max(0, strike.life / strike.maxLife);
    const expand = 1 - t;

    ctx.save();
    // Electrified ground crater shockwave
    ctx.globalAlpha = t * 0.82;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.beginPath();
    ctx.ellipse(
      strike.x,
      strike.y + 8,
      strike.radius * (0.45 + expand * 0.65),
      strike.radius * (0.24 + expand * 0.35),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 4 * t + 1;
    ctx.beginPath();
    ctx.ellipse(
      strike.x,
      strike.y + 8,
      strike.radius * (0.35 + expand * 0.72),
      strike.radius * (0.2 + expand * 0.4),
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();

    // Towering golden sky-to-ground thunder pillar
    const topY = strike.y - 380;
    const pillarW = (28 + Math.sin(animTime * 45 + strike.seed) * 6) * t;
    const pGrad = ctx.createLinearGradient(strike.x - pillarW, strike.y, strike.x + pillarW, strike.y);
    pGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
    pGrad.addColorStop(0.28, 'rgba(250, 204, 21, 0.72)');
    pGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.98)');
    pGrad.addColorStop(0.72, 'rgba(250, 204, 21, 0.72)');
    pGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.globalAlpha = t;
    ctx.fillStyle = pGrad;
    ctx.fillRect(strike.x - pillarW, topY, pillarW * 2, 390);

    // Jagged multi-branch GBA lightning bolts around the pillar
    for (let b = 0; b < 2; b++) {
      ctx.beginPath();
      ctx.moveTo(strike.x + (b === 0 ? -10 : 10), topY);
      const steps = 8;
      for (let s = 1; s < steps; s++) {
        const frac = s / steps;
        const jx =
          strike.x +
          Math.sin(strike.seed * 7.3 + s * 4.7 + b * 2.5 + Math.floor(animTime * 24)) *
            (26 - frac * 10);
        const jy = topY + frac * 386;
        ctx.lineTo(jx, jy);
      }
      ctx.lineTo(strike.x, strike.y + 6);
      ctx.lineWidth = b === 0 ? 7 * t + 1.5 : 3.5 * t + 1;
      ctx.strokeStyle = b === 0 ? '#EAB308' : '#FFFFFF';
      ctx.stroke();
    }

    // Blinding impact starburst at ground contact
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(strike.x, strike.y + 4, 24 * t, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ==================== 3. BULBASAUR — TEMPESTADE DE FOLHAS ====================

function drawLeafStormGround(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: LeafStormSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.timer * 3, (eff.maxTimer - eff.timer + 0.1) * 5);
  ctx.save();
  ctx.translate(px, py + 6);
  ctx.globalAlpha = fade * (0.32 + eff.deflectFlash * 0.35);

  const grad = ctx.createRadialGradient(0, 0, eff.radius * 0.2, 0, 0, eff.radius + 8);
  grad.addColorStop(0, 'rgba(74, 222, 128, 0.05)');
  grad.addColorStop(0.75, 'rgba(34, 197, 94, 0.24)');
  grad.addColorStop(0.95, eff.deflectFlash > 0 ? 'rgba(220, 252, 231, 0.78)' : 'rgba(134, 239, 172, 0.55)');
  grad.addColorStop(1, 'rgba(34, 197, 94, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius + 8, 0, Math.PI * 2);
  ctx.fill();

  // Swirling wind-ring indicator showing the projectile-cancel barrier perimeter
  ctx.strokeStyle = eff.deflectFlash > 0 ? '#ECFDF5' : '#86EFAC';
  ctx.lineWidth = 2.6 + eff.deflectFlash * 2.5;
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -animTime * 95;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawLeafStormVortex(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: LeafStormSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.timer * 3, (eff.maxTimer - eff.timer + 0.1) * 5);
  const leafCount = 8;

  ctx.save();
  ctx.translate(px, py);
  ctx.globalAlpha = fade;

  // Sweeping emerald wind ribbons
  for (let w = 0; w < 3; w++) {
    const startA = eff.angle * 0.8 + (w * Math.PI * 2) / 3;
    ctx.strokeStyle = w === 0 ? 'rgba(220, 252, 231, 0.65)' : 'rgba(74, 222, 128, 0.52)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius - 10 + w * 6, startA, startA + 1.35);
    ctx.stroke();
  }

  // 8 large whirling razor-sharp GBA leaves
  for (let i = 0; i < leafCount; i++) {
    const orbitA = eff.angle + (i * Math.PI * 2) / leafCount;
    const r = eff.radius - 4 + Math.sin(animTime * 8 + i * 1.4) * 5;
    const lx = Math.cos(orbitA) * r;
    const ly = Math.sin(orbitA) * r;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(orbitA + Math.PI * 0.55);

    // Crisp GBA leaf blade silhouette
    ctx.fillStyle = '#064E3B';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = i % 2 === 0 ? '#22C55E' : '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bright razor edge & center vein
    ctx.fillStyle = '#DCFCE7';
    ctx.fillRect(-9, -1, 18, 2);
    ctx.fillStyle = '#BBF7D0';
    ctx.fillRect(3, -3, 6, 2);
    ctx.restore();
  }

  ctx.restore();
}

// ==================== 4. SQUIRTLE — HM SURFAR ====================

function drawHmSurfGroundWake(
  ctx: CanvasRenderingContext2D,
  eff: HmSurfSuper,
  animTime: number
): void {
  const t = Math.max(0, eff.life / eff.maxLife);
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = t * 0.72;

  const wakeGrad = ctx.createLinearGradient(-150, 0, 26, 0);
  wakeGrad.addColorStop(0, 'rgba(14, 165, 233, 0)');
  wakeGrad.addColorStop(0.55, 'rgba(2, 132, 199, 0.55)');
  wakeGrad.addColorStop(1, 'rgba(56, 189, 248, 0.82)');
  ctx.fillStyle = wakeGrad;
  ctx.beginPath();
  ctx.moveTo(-150, -eff.halfWidth * 0.78);
  ctx.lineTo(18, -eff.halfWidth);
  ctx.quadraticCurveTo(44, 0, 18, eff.halfWidth);
  ctx.lineTo(-150, eff.halfWidth * 0.78);
  ctx.closePath();
  ctx.fill();

  // Foaming wake streaks
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
  ctx.lineWidth = 2.5;
  for (let i = -3; i <= 3; i++) {
    const yy = i * (eff.halfWidth * 0.25);
    const waveShift = Math.sin(animTime * 14 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(-110 + waveShift, yy);
    ctx.lineTo(4, yy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHmSurfWaveCrest(
  ctx: CanvasRenderingContext2D,
  eff: HmSurfSuper,
  animTime: number
): void {
  const t = Math.max(0, eff.life / eff.maxLife);
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = Math.min(1, t * 2.4);

  const hw = eff.halfWidth;
  // Deep GBA ocean blue wave body
  ctx.fillStyle = '#0369A1';
  ctx.beginPath();
  ctx.moveTo(-26, -hw * 0.96);
  ctx.quadraticCurveTo(32, -hw * 0.55, 36, 0);
  ctx.quadraticCurveTo(32, hw * 0.55, -26, hw * 0.96);
  ctx.quadraticCurveTo(-8, 0, -26, -hw * 0.96);
  ctx.closePath();
  ctx.fill();

  // Bright cyan inner wave swell
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.moveTo(-12, -hw * 0.88);
  ctx.quadraticCurveTo(28, -hw * 0.45, 32, 0);
  ctx.quadraticCurveTo(28, hw * 0.45, -12, hw * 0.88);
  ctx.quadraticCurveTo(4, 0, -12, -hw * 0.88);
  ctx.closePath();
  ctx.fill();

  // Bubbling white foaming surf crest across the leading edge
  const foamCount = 11;
  for (let i = 0; i < foamCount; i++) {
    const frac = i / (foamCount - 1) - 0.5;
    const fy = frac * hw * 1.78;
    const fx = 28 - Math.abs(frac) * 28 + Math.sin(animTime * 18 + i * 1.3) * 3;
    const fr = 10 + (1 - Math.abs(frac) * 1.2) * 7;

    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.arc(fx - 3, fy, fr + 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(fx + 2, fy, fr * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ==================== 5. EEVEE — EXPLOSÃO ESTELAR ====================

function drawStarExplosionGround(
  ctx: CanvasRenderingContext2D,
  eff: StarExplosionSuper,
  _animTime: number
): void {
  const t = Math.max(0, eff.life / eff.maxLife);
  ctx.save();
  ctx.translate(eff.x, eff.y);

  const grad = ctx.createRadialGradient(0, 0, eff.radius * 0.12, 0, 0, eff.radius);
  grad.addColorStop(0, `rgba(255, 255, 255, ${(t * 0.75).toFixed(3)})`);
  grad.addColorStop(0.45, `rgba(253, 224, 71, ${(t * 0.52).toFixed(3)})`);
  grad.addColorStop(0.8, `rgba(244, 114, 182, ${(t * 0.34).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(250, 204, 21, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FEF08A';
  ctx.globalAlpha = t * 0.9;
  ctx.lineWidth = 4 * t + 1;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawStarExplosionRays(
  ctx: CanvasRenderingContext2D,
  eff: StarExplosionSuper,
  animTime: number
): void {
  const t = Math.max(0, eff.life / eff.maxLife);
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.rotate(animTime * 1.4);
  ctx.globalAlpha = t;

  // Giant radiant 8-point supernova star
  const spikes = 8;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i * Math.PI) / spikes;
    const r = i % 2 === 0 ? eff.radius * 0.96 : eff.radius * 0.32;
    const sx = Math.cos(a) * r;
    const sy = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(254, 240, 138, 0.52)';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.restore();
}

// ==================== 6. RIOLU — GRANDE ESFERA DE AURA ====================

function drawGiantAuraSphere(
  ctx: CanvasRenderingContext2D,
  eff: GiantAuraSphereSuper,
  animTime: number
): void {
  const pulse = 1 + Math.sin(animTime * 22) * 0.07;
  const r = eff.radius * pulse;
  const moveAngle = Math.atan2(eff.vy, eff.vx);

  ctx.save();
  ctx.translate(eff.x, eff.y);

  // Trailing cosmic blue aura comet tail
  ctx.save();
  ctx.rotate(moveAngle);
  const tailGrad = ctx.createLinearGradient(-r * 2.5, 0, r * 0.4, 0);
  tailGrad.addColorStop(0, 'rgba(37, 99, 235, 0)');
  tailGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.42)');
  tailGrad.addColorStop(1, 'rgba(186, 230, 253, 0.72)');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(-r * 2.5, 0);
  ctx.lineTo(0, -r * 0.95);
  ctx.lineTo(0, r * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Outer radiant Aura halo
  const halo = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.48);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  halo.addColorStop(0.45, 'rgba(56, 189, 248, 0.85)');
  halo.addColorStop(0.76, 'rgba(37, 99, 235, 0.55)');
  halo.addColorStop(1, 'rgba(29, 78, 216, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Crisp outlined GBA Aura core
  ctx.fillStyle = '#1D4ED8';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E0F2FE';
  ctx.beginPath();
  ctx.arc(-r * 0.12, -r * 0.12, r * 0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.16, -r * 0.16, r * 0.28, 0, Math.PI * 2);
  ctx.fill();

  // Twin spinning orbital Aura rings around the colossal sphere
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 3;
  ctx.save();
  ctx.rotate(animTime * 6.5);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.25, r * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 2.6;
  ctx.save();
  ctx.rotate(-animTime * 5.2 + 1.1);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.22, r * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// ==================== 7. RALTS — ONDA PSÍQUICA ====================

function drawPsychicWaveGround(
  ctx: CanvasRenderingContext2D,
  eff: PsychicWaveSuper,
  animTime: number
): void {
  const t = Math.max(0, eff.life / eff.maxLife);
  ctx.save();
  ctx.translate(eff.x, eff.y);

  // Translucent magenta-violet psychic shock field
  const grad = ctx.createRadialGradient(0, 0, Math.max(8, eff.radius * 0.35), 0, 0, eff.radius);
  grad.addColorStop(0, 'rgba(244, 114, 182, 0)');
  grad.addColorStop(0.68, `rgba(217, 70, 239, ${(t * 0.36).toFixed(3)})`);
  grad.addColorStop(0.92, `rgba(244, 114, 182, ${(t * 0.65).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(244, 114, 182, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
  ctx.fill();

  // 3 concentric wavy ESP rings pushing outward
  for (let ring = 0; ring < 3; ring++) {
    const rr = eff.radius * (1 - ring * 0.16);
    if (rr < 12) continue;
    ctx.strokeStyle = ring === 0 ? '#FDF2F8' : ring === 1 ? '#F472B6' : '#C084FC';
    ctx.globalAlpha = t * (1 - ring * 0.24);
    ctx.lineWidth = (4.5 - ring) * t + 1;
    ctx.beginPath();
    const segs = 36;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const warp = Math.sin(a * 6 + animTime * 16 + ring * 2) * 7 * t;
      const rx = Math.cos(a) * (rr + warp);
      const ry = Math.sin(a) * (rr + warp);
      if (s === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}

// ==================== 8. GENGAR — MERGULHO SOMBRIO + AURA VENENOSA ====================

function drawGengarShadowDiveGround(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: ShadowDiveSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.timer * 3.5, (eff.maxTimer - eff.timer + 0.12) * 5);
  ctx.save();
  ctx.translate(px, py + 4);
  ctx.globalAlpha = fade;

  // Large toxic purple Poison Aura field
  const pulse = 1 + Math.sin(animTime * 6.5) * 0.04;
  const r = eff.auraRadius * pulse;
  const toxicGrad = ctx.createRadialGradient(0, 0, 18, 0, 0, r);
  toxicGrad.addColorStop(0, 'rgba(88, 28, 135, 0.55)');
  toxicGrad.addColorStop(0.55, 'rgba(147, 51, 234, 0.38)');
  toxicGrad.addColorStop(0.84, 'rgba(168, 85, 247, 0.52)');
  toxicGrad.addColorStop(1, 'rgba(192, 132, 252, 0)');
  ctx.fillStyle = toxicGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Swirling noxious boundary ring
  ctx.strokeStyle = '#C084FC';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = animTime * 48;
  ctx.beginPath();
  ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Orbiting bubbling venom spheres inside the aura
  for (let i = 0; i < 8; i++) {
    const a = animTime * 1.9 + (i * Math.PI * 2) / 8;
    const dist = r * (0.48 + (i % 3) * 0.18);
    const bx = Math.cos(a) * dist;
    const by = Math.sin(a) * dist;
    const br = 4.5 + Math.sin(animTime * 9 + i * 1.7) * 2;
    ctx.fillStyle = '#581C87';
    ctx.beginPath();
    ctx.arc(bx, by, br + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? '#A855F7' : '#D946EF';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F5D0FE';
    ctx.fillRect(Math.round(bx - 1.5), Math.round(by - 2), 2, 2);
  }

  // Deep swirling abyssal shadow pool directly beneath Gengar
  const shadowR = 26 + Math.sin(animTime * 10) * 2.5;
  ctx.fillStyle = '#090514';
  ctx.beginPath();
  ctx.ellipse(0, 4, shadowR, shadowR * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7E22CE';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 4, shadowR + 2, shadowR * 0.62 + 1.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Iconic sinister crimson Gengar eyes + wicked grin peeking from the shadow pool!
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-3, 4);
  ctx.lineTo(-10, 5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(3, 4);
  ctx.lineTo(10, 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-7, 2, 2, 2);
  ctx.fillRect(5, 2, 2, 2);

  // Faint ghostly grin
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.fillRect(-7, 9, 14, 2);

  ctx.restore();
}

// ==================== 9. GLACEON — RAIO DE GELO (ICE BEAM) ====================

function drawIceBeamRay(
  ctx: CanvasRenderingContext2D,
  eff: IceBeamSuper,
  animTime: number
): void {
  const t = Math.max(0, eff.life / eff.maxLife);
  const pulse = 0.85 + Math.sin(animTime * 42) * 0.15;

  ctx.save();
  ctx.translate(eff.originX, eff.originY - 3);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = Math.min(1, t * 1.7);

  const wOuter = eff.halfWidth * 1.15 * t * pulse + 8;
  const wMid = eff.halfWidth * 0.68 * t * pulse + 4;
  const wCore = eff.halfWidth * 0.34 * t * pulse + 2;

  // Outer icy cyan glow beam
  ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.fillRect(8, -wOuter, eff.length - 8, wOuter * 2);

  // Crisp frost blue inner beam
  ctx.fillStyle = '#67E8F9';
  ctx.fillRect(8, -wMid, eff.length - 8, wMid * 2);

  // Blinding white core beam
  ctx.fillStyle = '#F0FDFA';
  ctx.fillRect(8, -wCore, eff.length - 8, wCore * 2);

  // Classic GBA Ice Beam jagged zigzag crystal strand down the beam!
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3 * t + 1;
  ctx.beginPath();
  const zSteps = Math.max(8, Math.floor(eff.length / 26));
  for (let i = 0; i <= zSteps; i++) {
    const zx = 12 + (i / zSteps) * (eff.length - 16);
    const zy = (i % 2 === 0 ? 1 : -1) * (wMid * 0.85) * Math.sin(animTime * 28 + i);
    if (i === 0) ctx.moveTo(zx, zy);
    else ctx.lineTo(zx, zy);
  }
  ctx.stroke();

  // Sparkling diamond ice crystals floating along the beam
  const shardCount = Math.max(6, Math.floor(eff.length / 55));
  for (let i = 0; i < shardCount; i++) {
    const sx = 28 + ((i * 57 + animTime * 220) % Math.max(60, eff.length - 36));
    const sy = Math.sin(i * 3.1 + animTime * 10) * (wOuter * 0.85);
    const sr = 5 + (i % 3) * 2;
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr);
    ctx.lineTo(sx + sr * 0.65, sy);
    ctx.lineTo(sx, sy + sr);
    ctx.lineTo(sx - sr * 0.65, sy);
    ctx.closePath();
    ctx.fill();
  }

  // Origin crystalline star muzzle burst
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(10, 0, wOuter * 0.82, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ==================== 10. UMBREON — GRANDE BOLA SOMBRIA ====================

function drawGiantShadowBall(
  ctx: CanvasRenderingContext2D,
  eff: GiantShadowBallSuper,
  animTime: number
): void {
  const pulse = 1 + Math.sin(animTime * 24) * 0.08;
  const r = eff.radius * pulse;
  const moveAngle = Math.atan2(eff.vy, eff.vx);

  ctx.save();
  ctx.translate(eff.x, eff.y);

  // Dark eclipse smoke trail
  ctx.save();
  ctx.rotate(moveAngle);
  const tailGrad = ctx.createLinearGradient(-r * 2.4, 0, 0, 0);
  tailGrad.addColorStop(0, 'rgba(88, 28, 135, 0)');
  tailGrad.addColorStop(0.65, 'rgba(107, 33, 168, 0.55)');
  tailGrad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(-r * 2.4, 0);
  ctx.lineTo(0, -r * 0.9);
  ctx.lineTo(0, r * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Volatile violet outer aura
  const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.48);
  aura.addColorStop(0, 'rgba(15, 23, 42, 0.96)');
  aura.addColorStop(0.58, 'rgba(126, 34, 206, 0.82)');
  aura.addColorStop(0.84, 'rgba(192, 132, 252, 0.42)');
  aura.addColorStop(1, 'rgba(88, 28, 135, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Abyssal black-indigo Shadow Ball core
  ctx.fillStyle = '#3B0764';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#090616';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();

  // Golden Umbreon moon-ring rim + spectral purple crackle
  ctx.strokeStyle = '#C084FC';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.86, animTime * 7, animTime * 7 + Math.PI * 1.35);
  ctx.stroke();

  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.56, -animTime * 6, -animTime * 6 + Math.PI * 1.2);
  ctx.stroke();

  ctx.restore();
}

// ==================== 11. SCYTHER — TESOURA X (X-SCISSOR) ====================

function drawXScissorSlash(
  ctx: CanvasRenderingContext2D,
  eff: XScissorSuper,
  _animTime: number
): void {
  const t = Math.max(0, eff.life / eff.maxLife);
  const slashProgress = Math.min(1, (1 - t) * 5.2);
  const arm = eff.size * (0.62 + slashProgress * 0.42);
  const bladeW = 19 * t + 3;

  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = Math.min(1, t * 1.8);

  const drawBlade = (rot: number) => {
    ctx.save();
    ctx.rotate(rot);

    // Outer emerald glow crescent
    ctx.fillStyle = 'rgba(132, 204, 22, 0.48)';
    ctx.beginPath();
    ctx.moveTo(-arm, 0);
    ctx.quadraticCurveTo(0, -bladeW * 1.55, arm, 0);
    ctx.quadraticCurveTo(0, bladeW * 1.55, -arm, 0);
    ctx.closePath();
    ctx.fill();

    // Crisp lime-green energy blade
    ctx.fillStyle = '#A3E635';
    ctx.beginPath();
    ctx.moveTo(-arm * 0.94, 0);
    ctx.quadraticCurveTo(0, -bladeW * 0.92, arm * 0.94, 0);
    ctx.quadraticCurveTo(0, bladeW * 0.92, -arm * 0.94, 0);
    ctx.closePath();
    ctx.fill();

    // Razor white core edge
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-arm * 0.82, 0);
    ctx.quadraticCurveTo(0, -bladeW * 0.36, arm * 0.82, 0);
    ctx.quadraticCurveTo(0, bladeW * 0.36, -arm * 0.82, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  // Colossal crossing X blades!
  drawBlade(Math.PI * 0.25);
  drawBlade(-Math.PI * 0.25);

  // Center X intersection flash burst
  ctx.fillStyle = '#ECFCCB';
  ctx.beginPath();
  ctx.arc(0, 0, 22 * t, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ==================== 12. DRATINI — MEGA METEORO DRACO ====================

function drawMegaDragonMeteorGround(
  ctx: CanvasRenderingContext2D,
  eff: MegaDragonMeteorSuper,
  animTime: number
): void {
  for (const m of eff.meteors) {
    ctx.save();
    ctx.translate(m.x, m.y);

    if (!m.impacted) {
      const progress = Math.max(0, Math.min(1, 1 - m.delay / Math.max(0.01, m.maxDelay)));
      // Glowing draconic cosmic impact rune
      ctx.fillStyle = m.isMain
        ? `rgba(192, 132, 252, ${(0.14 + progress * 0.28).toFixed(3)})`
        : `rgba(244, 114, 182, ${(0.12 + progress * 0.22).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = m.isMain ? '#FACC15' : '#F472B6';
      ctx.lineWidth = m.isMain ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Shrinking lock-on inner rune ring
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius * (1 - progress * 0.82), 0, Math.PI * 2);
      ctx.stroke();

      // Spinning draconic star seal inside the main meteor zone
      if (m.isMain) {
        ctx.rotate(animTime * 2.4);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = 2;
        ctx.strokeRect(-m.radius * 0.46, -m.radius * 0.46, m.radius * 0.92, m.radius * 0.92);
        ctx.rotate(Math.PI * 0.25);
        ctx.strokeRect(-m.radius * 0.46, -m.radius * 0.46, m.radius * 0.92, m.radius * 0.92);
      }
    } else if (m.craterLife > 0) {
      const t = Math.max(0, m.craterLife / m.craterMaxLife);
      const craterGrad = ctx.createRadialGradient(0, 0, m.radius * 0.1, 0, 0, m.radius);
      craterGrad.addColorStop(0, `rgba(254, 240, 138, ${(t * 0.62).toFixed(3)})`);
      craterGrad.addColorStop(0.42, `rgba(234, 88, 12, ${(t * 0.55).toFixed(3)})`);
      craterGrad.addColorStop(0.78, `rgba(126, 34, 206, ${(t * 0.4).toFixed(3)})`);
      craterGrad.addColorStop(1, 'rgba(88, 28, 135, 0)');
      ctx.fillStyle = craterGrad;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(251, 146, 60, ${(t * 0.8).toFixed(3)})`;
      ctx.lineWidth = m.isMain ? 4 * t : 2.5 * t;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius * (0.78 + (1 - t) * 0.25), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawMegaDragonMeteorSky(
  ctx: CanvasRenderingContext2D,
  eff: MegaDragonMeteorSuper,
  animTime: number
): void {
  for (const m of eff.meteors) {
    if (m.impacted) continue;
    const progress = Math.max(0, Math.min(1, 1 - m.delay / Math.max(0.01, m.maxDelay)));
    // Descending giant blazing cosmic rock from upper-right sky
    const startOffset = m.isMain ? 480 : 340;
    const fallFrac = 1 - progress;
    const mx = m.x + fallFrac * startOffset * 0.52;
    const my = m.y - fallFrac * startOffset;
    const rockR = m.isMain ? 48 : 24;

    ctx.save();
    ctx.translate(mx, my);

    // Blazing diagonal plasma tail
    const tailGrad = ctx.createLinearGradient(0, 0, rockR * 3.4, -rockR * 5.6);
    tailGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    tailGrad.addColorStop(0.35, 'rgba(249, 115, 22, 0.82)');
    tailGrad.addColorStop(0.7, 'rgba(168, 85, 247, 0.55)');
    tailGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-rockR * 0.85, -rockR * 0.25);
    ctx.lineTo(rockR * 3.5, -rockR * 5.8);
    ctx.lineTo(rockR * 0.95, rockR * 0.45);
    ctx.closePath();
    ctx.fill();

    // Outer fiery dragon aura
    const glow = ctx.createRadialGradient(0, 0, rockR * 0.4, 0, 0, rockR * 1.55);
    glow.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
    glow.addColorStop(0.55, 'rgba(249, 115, 22, 0.78)');
    glow.addColorStop(0.82, 'rgba(192, 132, 252, 0.45)');
    glow.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, rockR * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // Jagged molten meteor rock core
    ctx.rotate(animTime * 5);
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const rr = rockR * (i % 2 === 0 ? 1.04 : 0.84);
      const rx = Math.cos(a) * rr;
      const ry = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.arc(0, 0, rockR * 0.68, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-rockR * 0.14, -rockR * 0.14, rockR * 0.36, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ==================== 13. CERULEDGE — MEGA MEIA-LUA DE FOGO-FÁTUO ====================

function drawWispCrescentGround(
  ctx: CanvasRenderingContext2D,
  eff: WispCrescentSuper,
  animTime: number
): void {
  const t = Math.max(0, eff.life / eff.maxLife);
  const isShiny = Boolean(eff.isShiny);

  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = Math.min(1, t * 1.65);

  const groundGrad = ctx.createRadialGradient(10, 0, eff.radius * 0.12, 0, 0, eff.radius);
  groundGrad.addColorStop(
    0,
    isShiny ? 'rgba(251, 113, 133, 0.32)' : 'rgba(139, 92, 246, 0.36)'
  );
  groundGrad.addColorStop(
    0.58,
    isShiny ? 'rgba(234, 88, 12, 0.24)' : 'rgba(109, 40, 217, 0.24)'
  );
  groundGrad.addColorStop(1, 'rgba(30, 27, 75, 0)');
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.ellipse(-6, 0, eff.radius * 0.86, eff.radius * 1.02, 0, -Math.PI * 0.65, Math.PI * 0.65);
  ctx.closePath();
  ctx.fill();

  // Scorched Will-O-Wisp ember trails behind the sweeping crescent
  for (let i = -3; i <= 3; i++) {
    const wy = i * (eff.radius * 0.24);
    const flicker = Math.sin(animTime * 22 + i * 1.7) * 5;
    const wx = -26 - Math.abs(i) * 10 + flicker;
    ctx.fillStyle = isShiny ? 'rgba(250, 204, 21, 0.68)' : 'rgba(251, 146, 60, 0.62)';
    ctx.beginPath();
    ctx.ellipse(wx, wy, 12 + (3 - Math.abs(i)) * 2, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawWispCrescentWave(
  ctx: CanvasRenderingContext2D,
  eff: WispCrescentSuper,
  animTime: number
): void {
  const t = Math.max(0, eff.life / eff.maxLife);
  const expand = 0.88 + (1 - t) * 0.22;
  const rOut = eff.radius * expand;
  const rInner = rOut * 0.56;
  const isShiny = Boolean(eff.isShiny);

  const outlineCol = isShiny ? '#4C0519' : '#1E1B4B';
  const outerGlowCol = isShiny ? 'rgba(244, 63, 94, 0.44)' : 'rgba(139, 92, 246, 0.44)';
  const mainBodyCol = isShiny ? '#E11D48' : '#7C3AED';
  const fireEdgeCol = isShiny ? '#FACC15' : '#FB923C';
  const wispCoreCol = isShiny ? '#FEF08A' : '#38BDF8';
  const arcHalf = Math.PI * 0.58;

  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = Math.min(1, t * 2.1);

  const traceCrescent = (outerR: number, backCurveX: number, halfA: number) => {
    const tipX = Math.cos(halfA) * outerR;
    const tipY = Math.sin(halfA) * outerR;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, -halfA, halfA, false);
    ctx.quadraticCurveTo(backCurveX, tipY * 0.42, backCurveX * 0.55, 0);
    ctx.quadraticCurveTo(backCurveX, -tipY * 0.42, tipX, -tipY);
    ctx.closePath();
  };

  // 1) Blazing spectral outer aura halo
  traceCrescent(rOut + 12, rInner * 0.34, arcHalf + 0.04);
  ctx.fillStyle = outerGlowCol;
  ctx.fill();

  // 2) Crisp dark GBA ink silhouette
  traceCrescent(rOut + 3.5, rInner * 0.52, arcHalf);
  ctx.fillStyle = outlineCol;
  ctx.fill();

  // 3) Deep ghost-fire crescent blade body
  const bodyGrad = ctx.createLinearGradient(0, -rOut, rOut, 0);
  bodyGrad.addColorStop(0, mainBodyCol);
  bodyGrad.addColorStop(0.55, isShiny ? '#F43F5E' : '#A855F7');
  bodyGrad.addColorStop(1, fireEdgeCol);
  traceCrescent(rOut, rInner * 0.58, arcHalf);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 4) Blazing inner Will-O-Wisp flame ribbon
  traceCrescent(rOut - 6, rInner * 0.84, arcHalf - 0.05);
  ctx.fillStyle = fireEdgeCol;
  ctx.fill();

  // 5) White-hot razor leading crescent ridge
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4.5 * Math.max(0.45, t);
  ctx.beginPath();
  ctx.arc(0, 0, rOut - 3, -arcHalf + 0.04, arcHalf - 0.04, false);
  ctx.stroke();

  // 6) Spectral Will-O-Wisp ghostly fireballs orbiting/blazing along the crescent arc
  const wispCount = 7;
  for (let i = 0; i < wispCount; i++) {
    const frac = i / (wispCount - 1) - 0.5;
    const wa = frac * arcHalf * 1.85;
    const pulse = Math.sin(animTime * 20 + i * 1.4) * 5;
    const wr = rOut * (i === 0 || i === wispCount - 1 ? 0.94 : 0.82) + pulse;
    const wx = Math.cos(wa) * wr;
    const wy = Math.sin(wa) * wr;
    const orbR = i % 2 === 0 ? 11 : 8.5;

    ctx.fillStyle = isShiny ? 'rgba(244, 63, 94, 0.72)' : 'rgba(139, 92, 246, 0.78)';
    ctx.beginPath();
    ctx.arc(wx - 4, wy, orbR * 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = wispCoreCol;
    ctx.beginPath();
    ctx.arc(wx, wy, orbR * 0.86, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(wx + 1.5, wy, orbR * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ==================== 14. MAREEP — 3 NUVENS DE TEMPESTADE ====================

function drawStormCloudsGround(
  ctx: CanvasRenderingContext2D,
  eff: StormCloudsSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.timer * 3.5, (eff.maxTimer - eff.timer + 0.12) * 5);
  const isShiny = Boolean(eff.isShiny);

  for (const cloud of eff.clouds) {
    ctx.save();
    ctx.translate(cloud.x, cloud.y);
    ctx.globalAlpha = fade * (0.48 + cloud.flashTimer * 0.4);

    // Dark storm cloud ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 38, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle electric storm danger ring beneath the cloud
    const pulse = 0.92 + Math.sin(animTime * 8 + cloud.hoverSeed) * 0.08;
    ctx.strokeStyle = isShiny
      ? 'rgba(244, 114, 182, 0.55)'
      : 'rgba(250, 204, 21, 0.52)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(
      0,
      6,
      eff.strikeRadius * 0.84 * pulse,
      eff.strikeRadius * 0.44 * pulse,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  for (const bolt of eff.bolts) {
    const t = Math.max(0, bolt.life / bolt.maxLife);
    const expand = 1 - t;
    ctx.save();
    ctx.globalAlpha = t * 0.85;
    ctx.fillStyle = isShiny ? 'rgba(244, 114, 182, 0.25)' : 'rgba(250, 204, 21, 0.28)';
    ctx.beginPath();
    ctx.ellipse(
      bolt.toX,
      bolt.toY + 6,
      bolt.radius * (0.35 + expand * 0.65),
      bolt.radius * (0.18 + expand * 0.34),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 3 * t + 1;
    ctx.stroke();
    ctx.restore();
  }
}

function drawStormCloudsOver(
  ctx: CanvasRenderingContext2D,
  eff: StormCloudsSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.timer * 3.5, (eff.maxTimer - eff.timer + 0.12) * 5);
  const isShiny = Boolean(eff.isShiny);

  // 1) Draw active lightning bolts striking from the storm clouds to the ground
  for (const bolt of eff.bolts) {
    const t = Math.max(0, bolt.life / bolt.maxLife);
    ctx.save();
    ctx.globalAlpha = t;

    const steps = 6;
    const pts: Array<{ x: number; y: number }> = [{ x: bolt.fromX, y: bolt.fromY }];
    for (let s = 1; s < steps; s++) {
      const frac = s / steps;
      const jitter =
        Math.sin(bolt.seed * 6.7 + s * 4.1 + Math.floor(animTime * 28)) * 14 * (1 - frac * 0.4);
      pts.push({
        x: bolt.fromX + (bolt.toX - bolt.fromX) * frac + jitter,
        y: bolt.fromY + (bolt.toY - bolt.fromY) * frac,
      });
    }
    pts.push({ x: bolt.toX, y: bolt.toY });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    };

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isShiny ? 'rgba(244, 114, 182, 0.72)' : 'rgba(168, 85, 247, 0.72)';
    ctx.lineWidth = 9 * t + 2;
    trace();

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 5 * t + 1.2;
    trace();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2 * t + 0.8;
    trace();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(bolt.toX, bolt.toY, 12 * t, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2) Draw each of the 3 towering storm clouds floating above the arena
  for (const cloud of eff.clouds) {
    const bob = Math.sin(animTime * 4.4 + cloud.hoverSeed) * 4;
    const cx = cloud.x;
    const cy = cloud.y - 72 + bob;
    const flash = cloud.flashTimer > 0 ? Math.min(1, cloud.flashTimer * 4) : 0;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = Math.max(0, Math.min(1, fade));

    // Soft rain / static streaks falling under the storm cloud
    ctx.strokeStyle = isShiny ? 'rgba(244, 114, 182, 0.42)' : 'rgba(125, 211, 252, 0.38)';
    ctx.lineWidth = 1.6;
    for (let r = -2; r <= 2; r++) {
      const rx = r * 12;
      const dropShift = ((animTime * 95 + Math.abs(r) * 19 + cloud.hoverSeed * 11) % 34);
      ctx.beginPath();
      ctx.moveTo(rx, 14 + dropShift * 0.4);
      ctx.lineTo(rx - 3, 24 + dropShift * 0.4);
      ctx.stroke();
    }

    // Glowing static aura inside the cloud base
    const glowGrad = ctx.createRadialGradient(0, 6, 4, 0, 4, 44);
    glowGrad.addColorStop(
      0,
      flash > 0
        ? 'rgba(254, 240, 138, 0.92)'
        : isShiny
          ? 'rgba(244, 114, 182, 0.5)'
          : 'rgba(250, 204, 21, 0.42)'
    );
    glowGrad.addColorStop(1, 'rgba(30, 41, 59, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(0, 4, 44, 0, Math.PI * 2);
    ctx.fill();

    // Dark thundercloud silhouette (billowing multi-puff shape)
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(-22, 4, 16, 0, Math.PI * 2);
    ctx.arc(-8, -8, 20, 0, Math.PI * 2);
    ctx.arc(12, -5, 18, 0, Math.PI * 2);
    ctx.arc(24, 5, 15, 0, Math.PI * 2);
    ctx.roundRect(-28, 2, 56, 16, 8);
    ctx.fill();

    // Storm slate shading & silver-violet top highlights
    ctx.fillStyle = flash > 0 ? '#64748B' : '#334155';
    ctx.beginPath();
    ctx.arc(-20, 2, 13, 0, Math.PI * 2);
    ctx.arc(-7, -8, 17, 0, Math.PI * 2);
    ctx.arc(12, -5, 15, 0, Math.PI * 2);
    ctx.arc(22, 4, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = flash > 0 ? '#E2E8F0' : '#64748B';
    ctx.beginPath();
    ctx.arc(-9, -12, 11, 0, Math.PI * 2);
    ctx.arc(11, -9, 9, 0, Math.PI * 2);
    ctx.fill();

    // Crackling yellow/pink electric core arcs nestled inside the cloud
    const sparkPulse = Math.sin(animTime * 22 + cloud.hoverSeed) > 0;
    ctx.strokeStyle = flash > 0 ? '#FFFFFF' : isShiny ? '#F472B6' : '#FACC15';
    ctx.lineWidth = flash > 0 ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, 8);
    ctx.lineTo(-4, 2);
    ctx.lineTo(3, 10);
    ctx.lineTo(14, 3);
    ctx.stroke();

    if (sparkPulse || flash > 0) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, 7, flash > 0 ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

// ==================== 15. ROOKIDEE — VOO RASANTE (SWOOP) ====================

function drawRookideeSwoopGround(
  ctx: CanvasRenderingContext2D,
  eff: RookideeSwoopSuper,
  animTime: number
): void {
  const progress = Math.max(0, Math.min(1, 1 - eff.timer / Math.max(0.01, eff.maxTimer)));
  const curX = eff.startX + (eff.targetX - eff.startX) * progress;
  const curY = eff.startY + (eff.targetY - eff.startY) * progress;
  const arcHeight = Math.sin(progress * Math.PI);
  const accent = eff.isShiny ? '#FACC15' : '#38BDF8';
  const accentGlow = eff.isShiny ? 'rgba(250, 204, 21, 0.35)' : 'rgba(56, 189, 248, 0.35)';

  ctx.save();

  // Takeoff wind-gust ring fading out
  if (progress < 0.55) {
    const t0 = progress / 0.55;
    ctx.globalAlpha = (1 - t0) * 0.72;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3 * (1 - t0 * 0.5);
    ctx.beginPath();
    ctx.ellipse(eff.startX, eff.startY + 10, 24 + t0 * 64, 12 + t0 * 32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle dashed trajectory line connecting takeoff to landing zone
  ctx.globalAlpha = 0.45 * (1 - progress * 0.4);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(eff.startX, eff.startY + 8);
  ctx.lineTo(eff.targetX, eff.targetY + 8);
  ctx.stroke();
  ctx.setLineDash([]);

  // Target landing zone reticle (tightens as Rookidee descends)
  const reticleR = 26 + (1 - progress) * 28;
  ctx.globalAlpha = 0.35 + progress * 0.55;
  ctx.fillStyle = accentGlow;
  ctx.beginPath();
  ctx.ellipse(eff.targetX, eff.targetY + 10, reticleR, reticleR * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#E0F2FE';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(eff.targetX, eff.targetY + 10, reticleR, reticleR * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating wind chevrons around landing ring
  const spin = animTime * 7;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const a = spin + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.ellipse(eff.targetX, eff.targetY + 10, reticleR + 5, (reticleR + 5) * 0.5, 0, a, a + 0.55);
    ctx.stroke();
  }

  // Dynamic ground shadow shrinking smoothly while soaring high overhead
  const shadowScale = Math.max(0.45, 1 - arcHeight * 0.52);
  ctx.globalAlpha = 0.48 * shadowScale;
  ctx.fillStyle = '#040B0E';
  ctx.beginPath();
  ctx.ellipse(curX, curY + 14, 18 * shadowScale, 8.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawRookideeSwoopOver(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: RookideeSwoopSuper,
  animTime: number
): void {
  const progress = Math.max(0, Math.min(1, 1 - eff.timer / Math.max(0.01, eff.maxTimer)));
  const arcHeight = Math.sin(progress * Math.PI);
  const liftY = arcHeight * 112;
  const flyAngle = Math.atan2(eff.targetY - eff.startY, eff.targetX - eff.startX);
  const accent = eff.isShiny ? '#FEF08A' : '#7DD3FC';

  ctx.save();
  ctx.translate(px, py - liftY);

  // Twin aerodynamic wing slipstreams trailing Rookidee in flight
  ctx.rotate(flyAngle);
  ctx.globalAlpha = 0.35 + arcHeight * 0.5;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const wave = Math.sin(animTime * 22 + side) * 3;
    ctx.beginPath();
    ctx.moveTo(6, side * 14);
    ctx.quadraticCurveTo(-18, side * (22 + wave), -48, side * 10);
    ctx.stroke();
  }

  // Crisp wind-cone aura in front of soaring bird
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(4, 0, 20, -Math.PI * 0.36, Math.PI * 0.36);
  ctx.stroke();

  ctx.restore();
}

// ==================== 16. AEGISLASH — TRÊS CORTES REAIS ====================

function drawAegislashTripleSlashOver(
  ctx: CanvasRenderingContext2D,
  eff: AegislashTripleSlashSuper,
  _animTime: number
): void {
  const isShiny = Boolean(eff.isShiny);
  const outlineCol = isShiny ? '#450A0A' : '#1E1B4B';
  const mainCol = isShiny ? '#EF4444' : '#EAB308';
  const innerCol = isShiny ? '#FDE047' : '#A855F7';
  const edgeCol = '#FFFFFF';

  for (const s of eff.slashes) {
    if (!s.fired || s.life <= 0) continue;
    const t = Math.max(0, s.life / Math.max(0.01, s.maxLife));
    const progress = 1 - t;
    const extend = Math.min(1, progress * 4.5);
    const len = s.range * (0.35 + extend * 0.65);
    const halfW = s.halfWidth * (0.72 + t * 0.42);

    ctx.save();
    ctx.translate(s.originX, s.originY);
    ctx.rotate(s.angle);
    ctx.globalAlpha = Math.min(1, t * 2.1);

    // Outer royal slash shock swath
    const swathGrad = ctx.createLinearGradient(0, 0, len, 0);
    swathGrad.addColorStop(0, isShiny ? 'rgba(239, 68, 68, 0.16)' : 'rgba(168, 85, 247, 0.18)');
    swathGrad.addColorStop(0.55, isShiny ? 'rgba(239, 68, 68, 0.48)' : 'rgba(234, 179, 8, 0.48)');
    swathGrad.addColorStop(1, 'rgba(255, 255, 255, 0.72)');
    ctx.fillStyle = swathGrad;
    ctx.beginPath();
    ctx.moveTo(6, -halfW * 0.25);
    ctx.quadraticCurveTo(len * 0.58, -halfW * 1.12, len, 0);
    ctx.quadraticCurveTo(len * 0.58, halfW * 1.12, 6, halfW * 0.25);
    ctx.closePath();
    ctx.fill();

    // Giant dark GBA ink crescent blade silhouette
    const traceBlade = (bLen: number, bHalfW: number) => {
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(bLen * 0.52, -bHalfW, bLen, 0);
      ctx.quadraticCurveTo(bLen * 0.52, bHalfW, 10, 0);
      ctx.closePath();
    };

    traceBlade(len + 6, halfW * 0.62);
    ctx.fillStyle = outlineCol;
    ctx.fill();

    traceBlade(len + 2, halfW * 0.46);
    ctx.fillStyle = mainCol;
    ctx.fill();

    traceBlade(len - 4, halfW * 0.28);
    ctx.fillStyle = s.isFinisher ? '#FEF08A' : innerCol;
    ctx.fill();

    // Blinding white central sword cleave beam
    ctx.strokeStyle = edgeCol;
    ctx.lineWidth = s.isFinisher ? 6 * t + 1.5 : 4.5 * t + 1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(len - 2, 0);
    ctx.stroke();

    // Twin crescent tips at the leading point
    ctx.strokeStyle = isShiny ? '#FEF08A' : '#FDE047';
    ctx.lineWidth = 3 * t + 1;
    ctx.beginPath();
    ctx.arc(len * 0.72, 0, halfW * 0.85, -Math.PI * 0.36, Math.PI * 0.36);
    ctx.stroke();

    ctx.restore();
  }
}

// ==================== 17. SANDILE — AREIA MOVEDIÇA ====================

function drawSandileQuicksandGround(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: SandileQuicksandSuper,
  animTime: number
): void {
  const elapsed = eff.maxTimer - eff.timer;
  const expand = Math.min(1, elapsed / 0.24);
  const fade = Math.min(1, eff.timer / 0.45, expand + 0.15);
  const curR = eff.radius * (0.35 + expand * 0.65);
  const isShiny = Boolean(eff.isShiny);

  ctx.save();
  ctx.translate(px, py + 6);
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));

  // Sunken swirling quicksand basin gradient
  const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, curR);
  grad.addColorStop(
    0,
    isShiny ? 'rgba(133, 77, 14, 0.64)' : 'rgba(120, 53, 15, 0.64)'
  );
  grad.addColorStop(
    0.45,
    isShiny ? 'rgba(202, 138, 4, 0.44)' : 'rgba(180, 83, 9, 0.44)'
  );
  grad.addColorStop(
    0.84,
    isShiny ? 'rgba(250, 204, 21, 0.34)' : 'rgba(217, 119, 6, 0.34)'
  );
  grad.addColorStop(0.96, isShiny ? 'rgba(254, 240, 138, 0.52)' : 'rgba(251, 191, 36, 0.5)');
  grad.addColorStop(1, 'rgba(180, 83, 9, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, curR, 0, Math.PI * 2);
  ctx.fill();

  // Inward-contracting sinking sand ripples
  for (let i = 0; i < 3; i++) {
    const phase = (animTime * 0.58 + i / 3) % 1;
    const rippleR = curR * (1 - phase * 0.84);
    const rippleAlpha = Math.sin(phase * Math.PI) * 0.62;
    ctx.strokeStyle = i % 2 === 0 ? (isShiny ? '#FEF08A' : '#FCD34D') : '#B45309';
    ctx.globalAlpha = fade * rippleAlpha;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(10, rippleR), 0, Math.PI * 2);
    ctx.stroke();
  }

  // 4 logarithmic quicksand vortex swirl arms rotating inward
  ctx.lineCap = 'round';
  for (let arm = 0; arm < 4; arm++) {
    const baseAngle = animTime * 1.45 + (arm * Math.PI) / 2;
    ctx.strokeStyle =
      arm % 2 === 0
        ? isShiny
          ? '#FDE047'
          : '#F59E0B'
        : isShiny
          ? '#A16207'
          : '#92400E';
    ctx.globalAlpha = fade * (arm % 2 === 0 ? 0.55 : 0.48);
    ctx.lineWidth = arm % 2 === 0 ? 4.5 : 3.2;
    ctx.beginPath();
    const steps = 18;
    for (let s = 0; s <= steps; s++) {
      const frac = s / steps;
      const r = 16 + frac * (curR * 0.88 - 16);
      const a = baseAngle + frac * 1.65;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }

  // Crisp grainy outer sand rim so area boundary is crystal-clear
  ctx.globalAlpha = fade * 0.72;
  ctx.strokeStyle = isShiny ? '#FEF08A' : '#FBBF24';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([10, 7]);
  ctx.lineDashOffset = -animTime * 28;
  ctx.beginPath();
  ctx.arc(0, 0, curR - 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

function drawSandileQuicksandOver(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: SandileQuicksandSuper,
  animTime: number
): void {
  const elapsed = eff.maxTimer - eff.timer;
  const expand = Math.min(1, elapsed / 0.24);
  const fade = Math.min(1, eff.timer / 0.45, expand + 0.15);
  const curR = eff.radius * (0.35 + expand * 0.65);
  const isShiny = Boolean(eff.isShiny);

  ctx.save();
  ctx.translate(px, py + 4);

  // Swirling sand grains & dusty pebbles spiraling around the quicksand pit
  const grainCount = 16;
  for (let i = 0; i < grainCount; i++) {
    const cycle = (animTime * 0.65 + i / grainCount) % 1;
    const r = curR * (0.96 - cycle * 0.72);
    const angle = animTime * (1.7 + (i % 3) * 0.35) + i * 1.18 + cycle * 1.5;
    const gx = Math.cos(angle) * r;
    const gy = Math.sin(angle) * r - Math.sin(cycle * Math.PI) * 10;
    const sz = 2.4 + (i % 3) * 1.1;

    ctx.globalAlpha = fade * Math.sin(cycle * Math.PI) * 0.85;
    ctx.fillStyle =
      i % 3 === 0 ? (isShiny ? '#FEF08A' : '#FDE68A') : i % 3 === 1 ? '#D97706' : '#92400E';
    ctx.beginPath();
    ctx.arc(gx, gy, sz, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ==================== 18. SLAKOTH — COCHILO SONOLENTO ====================

function drawSlakothNapGround(
  ctx: CanvasRenderingContext2D,
  eff: SlakothNapSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.timer * 2.4, (eff.maxTimer - eff.timer + 0.08) * 5);
  const expand = Math.min(1, (eff.maxTimer - eff.timer) / 0.35);
  const curR = eff.radius * (0.28 + expand * 0.72);
  const isShiny = Boolean(eff.isShiny);

  ctx.save();
  ctx.translate(eff.x, eff.y + 4);
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));

  // Cozy pastel indigo/lavender sleep lullaby field
  const grad = ctx.createRadialGradient(0, 0, 14, 0, 0, curR);
  grad.addColorStop(0, isShiny ? 'rgba(244, 114, 182, 0.24)' : 'rgba(165, 180, 252, 0.28)');
  grad.addColorStop(0.68, isShiny ? 'rgba(192, 132, 252, 0.22)' : 'rgba(129, 140, 248, 0.22)');
  grad.addColorStop(0.95, 'rgba(199, 210, 254, 0.48)');
  grad.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, curR, 0, Math.PI * 2);
  ctx.fill();

  // Concentric soft dreamy lullaby ripple rings
  for (let i = 0; i < 3; i++) {
    const ripple = ((animTime * 0.75 + i / 3) % 1) * curR;
    ctx.strokeStyle = i % 2 === 0 ? '#E0E7FF' : isShiny ? '#F9A8D4' : '#A5B4FC';
    ctx.globalAlpha = fade * (1 - ripple / Math.max(1, curR)) * 0.75;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, ripple, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dashed outer sleep perimeter ring
  ctx.globalAlpha = fade * 0.7;
  ctx.strokeStyle = isShiny ? '#F472B6' : '#C7D2FE';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -animTime * 32;
  ctx.beginPath();
  ctx.arc(0, 0, curR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

function drawSlakothNapOver(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: SlakothNapSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.timer * 2.5, (eff.maxTimer - eff.timer + 0.08) * 5);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));

  // Cozy floating "Zzz" above Slakoth while napping + dreamy Z symbols drifting around the aura
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i++) {
    const phase = (animTime * 1.15 + i * 0.33) % 1;
    const zx = px + 12 + i * 7 + Math.sin(animTime * 4 + i) * 4;
    const zy = py - 24 - phase * 42;
    const size = Math.round(11 + phase * 6);
    ctx.font = `900 ${size}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#1E1B4B';
    ctx.fillText('Z', zx + 1, zy + 1);
    ctx.fillStyle = i === 0 ? '#E0E7FF' : '#C7D2FE';
    ctx.fillText('Z', zx, zy);
  }

  // Dreamy lullaby musical/Z motes floating across the sleep circle
  for (let i = 0; i < 6; i++) {
    const a = animTime * 0.7 + (i * Math.PI * 2) / 6;
    const r = eff.radius * (0.45 + (i % 2) * 0.28);
    const mx = eff.x + Math.cos(a) * r;
    const my = eff.y + Math.sin(a) * r - ((animTime * 22 + i * 15) % 28);
    ctx.font = '800 12px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(224, 231, 255, 0.85)';
    ctx.fillText('z', mx, my);
  }

  ctx.restore();
}

// ==================== 19. ARCEUS — RAIO ELEMENTAL (JULGAMENTO) ====================

const ARCEUS_BEAM_PALETTES: Record<
  ArceusBeamElement,
  { outer: string; mid: string; core: string; accent: string; glowRgb: string }
> = {
  grass: {
    outer: '#15803D',
    mid: '#4ADE80',
    core: '#ECFDF5',
    accent: '#BBF7D0',
    glowRgb: '74, 222, 128',
  },
  fire: {
    outer: '#B91C1C',
    mid: '#FB923C',
    core: '#FEF9C3',
    accent: '#FACC15',
    glowRgb: '249, 115, 22',
  },
  ice: {
    outer: '#0369A1',
    mid: '#67E8F9',
    core: '#F0FDFA',
    accent: '#BAE6FD',
    glowRgb: '56, 189, 248',
  },
  electric: {
    outer: '#A16207',
    mid: '#FACC15',
    core: '#FFFFFF',
    accent: '#FEF08A',
    glowRgb: '250, 204, 21',
  },
  fairy: {
    outer: '#BE185D',
    mid: '#F472B6',
    core: '#FDF2F8',
    accent: '#FBCFE8',
    glowRgb: '244, 114, 182',
  },
  normal: {
    outer: '#4338CA',
    mid: '#C7D2FE',
    core: '#FFFFFF',
    accent: '#E0E7FF',
    glowRgb: '165, 180, 252',
  },
  poison: {
    outer: '#581C87',
    mid: '#C084FC',
    core: '#FAF5FF',
    accent: '#E879F9',
    glowRgb: '168, 85, 247',
  },
  dragon: {
    outer: '#312E81',
    mid: '#818CF8',
    core: '#FEF9C3',
    accent: '#FACC15',
    glowRgb: '99, 102, 241',
  },
};

function drawArceusElementalBeamGround(
  ctx: CanvasRenderingContext2D,
  eff: ArceusElementalBeamSuper,
  animTime: number
): void {
  const t = Math.max(0, eff.life / Math.max(0.01, eff.maxLife));
  const pal = ARCEUS_BEAM_PALETTES[eff.element];

  ctx.save();
  ctx.translate(eff.originX, eff.originY);
  ctx.globalAlpha = Math.min(1, t * 1.6);

  // Iconic golden Arceus Judgment wheel crest glowing beneath the caster
  const wheelR = 46 + (1 - t) * 14;
  const crestGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, wheelR * 1.35);
  crestGrad.addColorStop(0, `rgba(${pal.glowRgb}, 0.42)`);
  crestGrad.addColorStop(0.65, 'rgba(250, 204, 21, 0.24)');
  crestGrad.addColorStop(1, `rgba(${pal.glowRgb}, 0)`);
  ctx.fillStyle = crestGrad;
  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 1.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(animTime * 2.6);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3 * t + 1;
  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // 4 cardinal Judgment prongs around the Arceus wheel
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.strokeStyle = i % 2 === 0 ? '#FEF08A' : pal.mid;
    ctx.lineWidth = 2.6 * t + 0.8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * wheelR * 0.56, Math.sin(a) * wheelR * 0.56);
    ctx.lineTo(Math.cos(a) * wheelR, Math.sin(a) * wheelR);
    ctx.stroke();
  }

  ctx.restore();
}

function drawArceusElementalBeamOver(
  ctx: CanvasRenderingContext2D,
  eff: ArceusElementalBeamSuper,
  animTime: number
): void {
  const t = Math.max(0, eff.life / Math.max(0.01, eff.maxLife));
  const pal = ARCEUS_BEAM_PALETTES[eff.element];
  const pulse = 0.88 + Math.sin(animTime * 40) * 0.12;
  const openScale = Math.min(1, (1 - t) * 9 + 0.35);
  const widthFactor = Math.min(1, t * 1.85) * openScale * pulse;

  ctx.save();
  ctx.translate(eff.originX, eff.originY - 4);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = Math.min(1, t * 1.9);

  const wOuter = eff.halfWidth * 1.24 * widthFactor + 8;
  const wMid = eff.halfWidth * 0.72 * widthFactor + 4;
  const wCore = eff.halfWidth * 0.34 * widthFactor + 2;

  // 1) Radiant outer elemental aura beam
  const outerGrad = ctx.createLinearGradient(0, -wOuter, 0, wOuter);
  outerGrad.addColorStop(0, `rgba(${pal.glowRgb}, 0)`);
  outerGrad.addColorStop(0.22, `rgba(${pal.glowRgb}, 0.56)`);
  outerGrad.addColorStop(0.5, pal.mid);
  outerGrad.addColorStop(0.78, `rgba(${pal.glowRgb}, 0.56)`);
  outerGrad.addColorStop(1, `rgba(${pal.glowRgb}, 0)`);
  ctx.fillStyle = outerGrad;
  ctx.fillRect(10, -wOuter, eff.length - 10, wOuter * 2);

  // 2) Crisp outer ink edge lines for strong visual punch
  ctx.fillStyle = pal.outer;
  ctx.fillRect(10, -wMid - 2.5, eff.length - 10, 3);
  ctx.fillRect(10, wMid - 0.5, eff.length - 10, 3);

  // 3) Vivid elemental mid-beam
  ctx.fillStyle = pal.mid;
  ctx.fillRect(10, -wMid, eff.length - 10, wMid * 2);

  // 4) White-hot divine beam core
  ctx.fillStyle = pal.core;
  ctx.fillRect(10, -wCore, eff.length - 10, wCore * 2);

  // 5) Helical celestial energy ribbons coiling down the beam
  for (let h = 0; h < 2; h++) {
    ctx.strokeStyle = h === 0 ? '#FEF08A' : pal.accent;
    ctx.lineWidth = (h === 0 ? 3.2 : 2.4) * t + 0.8;
    ctx.beginPath();
    const steps = Math.max(14, Math.floor(eff.length / 22));
    for (let s = 0; s <= steps; s++) {
      const frac = s / steps;
      const bx = 14 + frac * (eff.length - 18);
      const by =
        Math.sin(frac * 14 - animTime * 22 + h * Math.PI) *
        (wMid * 0.92);
      if (s === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.stroke();
  }

  // 6) Element-specific motes streaming along the beam so each type is instantly recognizable!
  const moteCount = Math.max(8, Math.floor(eff.length / 54));
  for (let i = 0; i < moteCount; i++) {
    const mx = 28 + ((i * 59 + animTime * 340) % Math.max(60, eff.length - 36));
    const my = Math.sin(i * 2.7 + animTime * 11) * (wOuter * 0.78);

    if (eff.element === 'fairy') {
      // Pink hearts & fairy sparkles
      ctx.fillStyle = '#FDF2F8';
      ctx.font = '900 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♥', mx, my);
    } else if (eff.element === 'normal') {
      // Dreamy sleep Z notes
      ctx.fillStyle = '#E0E7FF';
      ctx.font = '900 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Z', mx, my);
    } else if (eff.element === 'grass') {
      // Emerald healing plus crosses
      ctx.fillStyle = '#DCFCE7';
      ctx.fillRect(mx - 4, my - 1.5, 8, 3);
      ctx.fillRect(mx - 1.5, my - 4, 3, 8);
    } else if (eff.element === 'poison') {
      // Bubbling toxic spheres
      ctx.fillStyle = '#581C87';
      ctx.beginPath();
      ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E879F9';
      ctx.beginPath();
      ctx.arc(mx - 1, my - 1, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (eff.element === 'ice') {
      // Diamond frost shards
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(mx, my - 6);
      ctx.lineTo(mx + 4, my);
      ctx.lineTo(mx, my + 6);
      ctx.lineTo(mx - 4, my);
      ctx.closePath();
      ctx.fill();
    } else if (eff.element === 'electric') {
      // Crackling zig-zag sparks
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx - 7, my - 3);
      ctx.lineTo(mx, my + 3);
      ctx.lineTo(mx + 7, my - 3);
      ctx.stroke();
    } else {
      // Fire embers / Dragon golden stars
      ctx.fillStyle = eff.element === 'fire' ? '#FEF08A' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(mx, my, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 7) Radiant Judgment muzzle flare at Arceus's crest
  const flareR = wOuter * 0.9;
  const flareGrad = ctx.createRadialGradient(12, 0, 2, 12, 0, flareR);
  flareGrad.addColorStop(0, '#FFFFFF');
  flareGrad.addColorStop(0.45, '#FEF08A');
  flareGrad.addColorStop(0.8, `rgba(${pal.glowRgb}, 0.55)`);
  flareGrad.addColorStop(1, `rgba(${pal.glowRgb}, 0)`);
  ctx.fillStyle = flareGrad;
  ctx.beginPath();
  ctx.arc(12, 0, flareR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ==================== 20. FROAKIE — MEGA SHURIKEN TELEGUIADA ====================

function drawMegaWaterShurikenGround(
  ctx: CanvasRenderingContext2D,
  eff: MegaWaterShurikenSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.life / 0.4);
  const isShiny = Boolean(eff.isShiny);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));

  // Glowing hydro wake ribbon following the homing trajectory
  if (eff.trail.length >= 2) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < eff.trail.length; i++) {
      const p0 = eff.trail[i - 1];
      const p1 = eff.trail[i];
      const frac = i / eff.trail.length;
      ctx.strokeStyle = isShiny
        ? `rgba(244, 63, 94, ${(frac * 0.42).toFixed(3)})`
        : `rgba(56, 189, 248, ${(frac * 0.46).toFixed(3)})`;
      ctx.lineWidth = 6 + frac * (eff.radius * 0.9);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(224, 242, 254, ${(frac * 0.55).toFixed(3)})`;
      ctx.lineWidth = 2 + frac * 7;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }

  // Ground water shadow & rippling splash ring underneath the giant shuriken
  const pulse = 0.94 + Math.sin(animTime * 18) * 0.08;
  const g = ctx.createRadialGradient(
    eff.x,
    eff.y + 8,
    4,
    eff.x,
    eff.y + 8,
    eff.radius * 1.45 * pulse
  );
  g.addColorStop(0, isShiny ? 'rgba(244, 63, 94, 0.32)' : 'rgba(14, 165, 233, 0.36)');
  g.addColorStop(0.65, isShiny ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.22)');
  g.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(eff.x, eff.y + 8, eff.radius * 1.45 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMegaWaterShurikenOver(
  ctx: CanvasRenderingContext2D,
  eff: MegaWaterShurikenSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.life / 0.38);
  const spawnPop = Math.min(1, (eff.maxLife - eff.life) / 0.14);
  const scale = (0.45 + spawnPop * 0.55) * (0.96 + Math.sin(animTime * 24) * 0.05);
  const r = eff.radius * scale;
  const isShiny = Boolean(eff.isShiny);

  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));

  // Outer hydro-vortex aura glow
  const glow = ctx.createRadialGradient(0, 0, r * 0.18, 0, 0, r * 1.55);
  glow.addColorStop(0, 'rgba(224, 242, 254, 0.72)');
  glow.addColorStop(0.45, isShiny ? 'rgba(244, 63, 94, 0.52)' : 'rgba(56, 189, 248, 0.58)');
  glow.addColorStop(0.85, isShiny ? 'rgba(14, 165, 233, 0.24)' : 'rgba(2, 132, 199, 0.28)');
  glow.addColorStop(1, 'rgba(2, 132, 199, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.55, 0, Math.PI * 2);
  ctx.fill();

  // Rapidly spinning hydro-cutting ring
  ctx.save();
  ctx.rotate(eff.spinAngle);

  // Translucent motion-blur speed disc
  ctx.strokeStyle = isShiny ? 'rgba(251, 113, 133, 0.55)' : 'rgba(125, 211, 252, 0.6)';
  ctx.lineWidth = 4.5;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4 huge curved Ash-Greninja style Water Shuriken blades
  for (let b = 0; b < 4; b++) {
    ctx.save();
    ctx.rotate((b * Math.PI) / 2);

    // Outer dark ocean outline
    ctx.fillStyle = isShiny ? '#881337' : '#075985';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.18);
    ctx.quadraticCurveTo(r * 0.42, -r * 0.58, r * 0.34, -r * 0.16);
    ctx.lineTo(-r * 0.2, -r * 0.16);
    ctx.quadraticCurveTo(-r * 0.18, -r * 0.62, 0, -r * 1.18);
    ctx.closePath();
    ctx.fill();

    // Vivid translucent hydro blade body
    ctx.fillStyle = isShiny ? '#FB7185' : '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.07);
    ctx.quadraticCurveTo(r * 0.34, -r * 0.54, r * 0.26, -r * 0.18);
    ctx.lineTo(-r * 0.13, -r * 0.18);
    ctx.quadraticCurveTo(-r * 0.12, -r * 0.58, 0, -r * 1.07);
    ctx.closePath();
    ctx.fill();

    // Razor-bright aqua/white foam cutting edge
    ctx.fillStyle = '#F0F9FF';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.02);
    ctx.quadraticCurveTo(r * 0.18, -r * 0.58, r * 0.14, -r * 0.25);
    ctx.lineTo(0, -r * 0.28);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // Shuriken core ring + crystalline aqua center
  ctx.fillStyle = isShiny ? '#BE123C' : '#0369A1';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#E0F2FE';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Spraying water droplets flying off the spinning blades
  for (let d = 0; d < 6; d++) {
    const da = eff.spinAngle * 0.7 + (d * Math.PI * 2) / 6;
    const dr = r * (0.95 + ((animTime * 2.2 + d * 0.19) % 0.45));
    ctx.fillStyle = d % 2 === 0 ? '#E0F2FE' : isShiny ? '#FDA4AF' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(Math.cos(da) * dr, Math.sin(da) * dr, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ==================== 21. ARON — ARMADURA ENCOURAÇADA ====================

function drawIronArmorGround(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: IronArmorSuper,
  animTime: number
): void {
  const ratio = Math.max(0.05, Math.min(1, eff.armorRatio));
  const isShiny = Boolean(eff.isShiny);
  const pulse = 1 + Math.sin(animTime * 6 + eff.pulseTime * 3) * 0.045;
  const r = (30 + ratio * 6) * pulse;

  ctx.save();
  ctx.translate(px, py + 8);

  const grad = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.15);
  grad.addColorStop(0, isShiny ? 'rgba(248, 113, 113, 0.22)' : 'rgba(203, 213, 225, 0.25)');
  grad.addColorStop(0.7, isShiny ? 'rgba(185, 28, 28, 0.14)' : 'rgba(100, 116, 139, 0.18)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.18, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isShiny ? 'rgba(252, 165, 165, 0.78)' : 'rgba(226, 232, 240, 0.8)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  const spin = animTime * 0.85;
  for (let i = 0; i < 8; i++) {
    const a = spin + (i * Math.PI) / 4;
    const vx = Math.cos(a) * r;
    const vy = Math.sin(a) * r * 0.52;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.restore();
}

function drawIronArmorOver(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: IronArmorSuper,
  animTime: number
): void {
  const ratio = Math.max(0.05, Math.min(1, eff.armorRatio));
  const isShiny = Boolean(eff.isShiny);
  const pulse = 1 + Math.sin(animTime * 5.2 + eff.pulseTime * 2) * 0.035;
  const domeR = (26 + ratio * 4) * pulse;

  ctx.save();
  ctx.translate(px, py - 2);

  const domeGrad = ctx.createRadialGradient(-6, -8, 4, 0, 0, domeR);
  domeGrad.addColorStop(0, isShiny ? 'rgba(254, 226, 226, 0.32)' : 'rgba(248, 250, 252, 0.32)');
  domeGrad.addColorStop(0.65, isShiny ? 'rgba(239, 68, 68, 0.16)' : 'rgba(148, 163, 184, 0.18)');
  domeGrad.addColorStop(1, isShiny ? 'rgba(153, 27, 27, 0.34)' : 'rgba(51, 65, 85, 0.34)');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(0, 0, domeR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isShiny ? '#FCA5A5' : '#E2E8F0';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, domeR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
  ctx.stroke();

  const plateCount = Math.max(1, Math.min(4, Math.ceil(ratio * 4)));
  const orbitR = domeR + 5;
  for (let i = 0; i < plateCount; i++) {
    const a = animTime * 2.1 + (i * Math.PI * 2) / plateCount;
    const ox = Math.cos(a) * orbitR;
    const oy = Math.sin(a) * orbitR * 0.72;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(a + Math.PI / 2);

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-7.5, -4);
    ctx.lineTo(7.5, -4);
    ctx.lineTo(5.5, 4.5);
    ctx.lineTo(0, 6.8);
    ctx.lineTo(-5.5, 4.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isShiny ? '#DC2626' : '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(-6, -2.8);
    ctx.lineTo(6, -2.8);
    ctx.lineTo(4.4, 3.4);
    ctx.lineTo(0, 5.2);
    ctx.lineTo(-4.4, 3.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isShiny ? '#FEE2E2' : '#F8FAFC';
    ctx.fillRect(-4.2, -1.8, 8.4, 1.8);
    ctx.restore();
  }

  ctx.restore();
}

// ==================== 22. CUBONE — OSSO GIGANTE ====================

function drawGiantBoneGround(
  ctx: CanvasRenderingContext2D,
  eff: GiantBoneSuper,
  animTime: number
): void {
  const isShiny = Boolean(eff.isShiny);

  ctx.save();

  if (eff.trail.length > 1) {
    for (let i = 1; i < eff.trail.length; i++) {
      const p0 = eff.trail[i - 1];
      const p1 = eff.trail[i];
      const frac = i / eff.trail.length;
      ctx.strokeStyle = isShiny
        ? `rgba(132, 204, 22, ${0.42 * frac})`
        : `rgba(245, 158, 11, ${0.45 * frac})`;
      ctx.lineWidth = Math.max(4, eff.radius * 0.95 * frac);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }

  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  ctx.ellipse(eff.x, eff.y + 18, eff.radius * 0.92, eff.radius * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  const pulseR = eff.radius * (1.02 + Math.sin(animTime * 14) * 0.08);
  ctx.strokeStyle = isShiny ? 'rgba(163, 230, 53, 0.72)' : 'rgba(251, 191, 36, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(eff.x, eff.y + 12, pulseR, pulseR * 0.52, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawGiantBoneOver(
  ctx: CanvasRenderingContext2D,
  eff: GiantBoneSuper,
  animTime: number
): void {
  const isShiny = Boolean(eff.isShiny);
  const r = eff.radius;

  ctx.save();
  ctx.translate(eff.x, eff.y);

  ctx.save();
  ctx.rotate(eff.spinAngle * 0.85);
  for (let i = 0; i < 3; i++) {
    const startA = (i * Math.PI * 2) / 3;
    ctx.strokeStyle = isShiny
      ? 'rgba(190, 242, 100, 0.78)'
      : eff.returning
        ? 'rgba(254, 240, 138, 0.85)'
        : 'rgba(251, 191, 36, 0.78)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.04, startA, startA + 1.15);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.rotate(eff.spinAngle);

  const halfLen = r * 0.86;
  const shaftHalfH = r * 0.24;
  const knobR = r * 0.3;

  ctx.fillStyle = '#1E1B18';
  ctx.beginPath();
  ctx.roundRect(-halfLen - 3, -shaftHalfH - 3, (halfLen + 3) * 2, (shaftHalfH + 3) * 2, 10);
  ctx.fill();
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * halfLen, sy * (shaftHalfH + 2), knobR + 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = isShiny ? '#D9F99D' : '#E7D8C0';
  ctx.beginPath();
  ctx.roundRect(-halfLen, -shaftHalfH, halfLen * 2, shaftHalfH * 2, 8);
  ctx.fill();
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * halfLen, sy * (shaftHalfH + 2), knobR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = isShiny ? '#F7FEE7' : '#FFFBEB';
  ctx.beginPath();
  ctx.roundRect(-halfLen + 4, -shaftHalfH + 3, (halfLen - 4) * 2, shaftHalfH * 1.15, 5);
  ctx.fill();
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * halfLen - sx * 2, sy * (shaftHalfH + 1) - 1.5, knobR * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = isShiny ? '#65A30D' : '#B45309';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-6, -shaftHalfH + 2);
  ctx.lineTo(-1, 2);
  ctx.lineTo(4, -3);
  ctx.stroke();

  ctx.restore();

  for (let s = 0; s < 5; s++) {
    const a = animTime * 7 + (s * Math.PI * 2) / 5;
    const dist = r * (0.95 + ((animTime * 2 + s * 0.23) % 0.35));
    ctx.fillStyle = s % 2 === 0 ? '#FEF3C7' : isShiny ? '#A3E635' : '#F59E0B';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ==================== 23. MAGNEMITE — RAIO DE REPULSÃO ====================

function drawRepulsionBeamStream(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: RepulsionBeamSuper,
  animTime: number
): void {
  const fade = Math.min(1, eff.timer * 4.5, (eff.maxTimer - eff.timer + 0.08) * 6);
  const isShiny = Boolean(eff.isShiny);

  ctx.save();
  ctx.translate(px, py - 4);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));

  const len = eff.range;
  const maxHalf = Math.tan(eff.halfSpread) * len;

  const coneGrad = ctx.createLinearGradient(12, 0, len, 0);
  if (isShiny) {
    coneGrad.addColorStop(0, 'rgba(250, 204, 21, 0.56)');
    coneGrad.addColorStop(0.55, 'rgba(234, 179, 8, 0.36)');
    coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0.06)');
  } else {
    coneGrad.addColorStop(0, 'rgba(56, 189, 248, 0.56)');
    coneGrad.addColorStop(0.55, 'rgba(250, 204, 21, 0.34)');
    coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0.06)');
  }
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(14, -7);
  ctx.lineTo(len, -maxHalf * 1.15);
  ctx.lineTo(len + 14, 0);
  ctx.lineTo(len, maxHalf * 1.15);
  ctx.lineTo(14, 7);
  ctx.closePath();
  ctx.fill();

  const chevronCount = 6;
  for (let i = 0; i < chevronCount; i++) {
    const frac = (animTime * 2.6 + i / chevronCount) % 1;
    const dist = 24 + frac * (len - 22);
    const half = Math.max(10, Math.tan(eff.halfSpread) * dist * 0.92);
    const cAlpha = Math.sin(frac * Math.PI);
    ctx.strokeStyle = isShiny
      ? `rgba(254, 240, 138, ${0.82 * cAlpha})`
      : `rgba(125, 211, 252, ${0.85 * cAlpha})`;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dist - 12, -half);
    ctx.quadraticCurveTo(dist + 8, 0, dist - 12, half);
    ctx.stroke();
  }

  for (let lane = -1; lane <= 1; lane++) {
    ctx.beginPath();
    const steps = 9;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const bx = 16 + f * (len - 14);
      const laneSpread = lane * Math.tan(eff.halfSpread) * bx * 0.52;
      const jitter =
        s === 0
          ? 0
          : Math.sin(animTime * 42 + s * 2.3 + lane * 4.1) * (5 + f * 12);
      const by = laneSpread + jitter;
      if (s === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.strokeStyle = lane === 0 ? '#FFFFFF' : isShiny ? '#FACC15' : '#38BDF8';
    ctx.lineWidth = lane === 0 ? 3.2 : 2.2;
    ctx.stroke();
  }

  const muzzleR = 11 + Math.sin(animTime * 30) * 2.5;
  ctx.fillStyle = isShiny ? '#FACC15' : '#38BDF8';
  ctx.beginPath();
  ctx.arc(16, 0, muzzleR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(16, 0, muzzleR * 0.52, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ==================== 24. ZORUA — MEGA INVESTIDA SOMBRIA ====================

function drawZoruaMegaDashGround(
  ctx: CanvasRenderingContext2D,
  eff: ZoruaMegaDashSuper,
  _animTime: number
): void {
  const isShiny = Boolean(eff.isShiny);
  if (eff.trail.length < 2) return;

  ctx.save();
  for (let i = 1; i < eff.trail.length; i++) {
    const p0 = eff.trail[i - 1];
    const p1 = eff.trail[i];
    const frac = i / eff.trail.length;

    ctx.strokeStyle = isShiny
      ? `rgba(14, 116, 144, ${0.55 * frac})`
      : `rgba(88, 28, 135, ${0.58 * frac})`;
    ctx.lineWidth = Math.max(8, eff.hitRadius * 1.15 * frac);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    ctx.strokeStyle = isShiny
      ? `rgba(56, 189, 248, ${0.78 * frac})`
      : `rgba(244, 63, 94, ${0.8 * frac})`;
    ctx.lineWidth = Math.max(3, eff.hitRadius * 0.45 * frac);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawZoruaMegaDashOver(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: ZoruaMegaDashSuper,
  animTime: number
): void {
  const isShiny = Boolean(eff.isShiny);
  const ratio = Math.max(0, Math.min(1, eff.timer / Math.max(0.01, eff.maxTimer)));

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(eff.angle);

  const coneGrad = ctx.createLinearGradient(-34, 0, 44, 0);
  coneGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
  coneGrad.addColorStop(0.55, isShiny ? 'rgba(56, 189, 248, 0.55)' : 'rgba(225, 29, 72, 0.58)');
  coneGrad.addColorStop(1, 'rgba(255, 255, 255, 0.9)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(46, 0);
  ctx.lineTo(-18, -eff.hitRadius * 0.68);
  ctx.lineTo(-32, 0);
  ctx.lineTo(-18, eff.hitRadius * 0.68);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = isShiny ? '#7DD3FC' : '#FB7185';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-16, -eff.hitRadius * 0.62);
  ctx.lineTo(44, 0);
  ctx.lineTo(-16, eff.hitRadius * 0.62);
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const a = animTime * 18 + (i * Math.PI) / 2;
    const ox = -10 + Math.cos(a) * 18;
    const oy = Math.sin(a) * 20 * ratio;
    ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : isShiny ? '#38BDF8' : '#E11D48';
    ctx.fillRect(ox - 2.5, oy - 2.5, 5, 5);
  }

  ctx.restore();
}

// ==================== 25. SHINX & ZUBAT — ONDAS SONORAS ====================

function drawSonicWavesGround(
  ctx: CanvasRenderingContext2D,
  eff: SonicWavesSuper,
  _animTime: number
): void {
  const isShinx = eff.variant === 'shinx';
  const isShiny = Boolean(eff.isShiny);

  ctx.save();
  for (const ring of eff.rings) {
    const alpha = Math.max(0, Math.min(1, ring.life / Math.max(0.01, ring.maxLife)));
    const rgb = isShinx
      ? isShiny
        ? '250, 204, 21'
        : '56, 189, 248'
      : isShiny
        ? '74, 222, 128'
        : '129, 140, 248';

    const grad = ctx.createRadialGradient(
      ring.x,
      ring.y,
      Math.max(4, ring.radius - 28),
      ring.x,
      ring.y,
      ring.radius
    );
    grad.addColorStop(0, `rgba(${rgb}, 0)`);
    grad.addColorStop(0.75, `rgba(${rgb}, ${0.26 * alpha})`);
    grad.addColorStop(1, `rgba(255, 255, 255, ${0.42 * alpha})`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSonicWavesOver(
  ctx: CanvasRenderingContext2D,
  eff: SonicWavesSuper,
  animTime: number
): void {
  const isShinx = eff.variant === 'shinx';
  const isShiny = Boolean(eff.isShiny);
  const outerCol = isShinx
    ? isShiny
      ? '#FACC15'
      : '#38BDF8'
    : isShiny
      ? '#4ADE80'
      : '#818CF8';
  const innerCol = isShinx ? '#FEF08A' : '#E0E7FF';

  ctx.save();
  for (const ring of eff.rings) {
    const alpha = Math.max(0, Math.min(1, ring.life / Math.max(0.01, ring.maxLife)));
    ctx.globalAlpha = alpha;

    ctx.strokeStyle = outerCol;
    ctx.lineWidth = 5.5 * (0.5 + alpha * 0.5);
    ctx.beginPath();
    const segs = 36;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wobble = Math.sin(a * 12 + animTime * 22) * (isShinx ? 4.5 : 3.2);
      const r = Math.max(4, ring.radius + wobble);
      const sx = ring.x + Math.cos(a) * r;
      const sy = ring.y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = innerCol;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, Math.max(4, ring.radius - 7), 0, Math.PI * 2);
    ctx.stroke();

    if (isShinx) {
      ctx.fillStyle = '#FFFFFF';
      for (let s = 0; s < 8; s++) {
        const a = animTime * 5 + (s * Math.PI) / 4;
        const nx = ring.x + Math.cos(a) * ring.radius;
        const ny = ring.y + Math.sin(a) * ring.radius;
        ctx.fillRect(nx - 2.5, ny - 2.5, 5, 5);
      }
    }
  }
  ctx.restore();
}

// ==================== 26. GACHA 2 UNIQUE SUPER VFX ====================

function drawProtectiveTornadoGround(
  ctx: CanvasRenderingContext2D,
  eff: ProtectiveTornadoSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / Math.max(0.2, eff.maxTimer * 0.25));
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.globalAlpha = alpha * 0.8;
  const g = ctx.createRadialGradient(0, 0, eff.radius * 0.15, 0, 0, eff.radius);
  g.addColorStop(0, 'rgba(224, 242, 254, 0.42)');
  g.addColorStop(0.65, 'rgba(125, 211, 252, 0.22)');
  g.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = eff.deflectFlash > 0 ? '#FFFFFF' : 'rgba(186, 230, 253, 0.8)';
  ctx.lineWidth = eff.deflectFlash > 0 ? 4 : 2.5;
  ctx.setLineDash([12, 8]);
  ctx.rotate(animTime * 8);
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawProtectiveTornadoOver(
  ctx: CanvasRenderingContext2D,
  eff: ProtectiveTornadoSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / Math.max(0.2, eff.maxTimer * 0.25));
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 4; i++) {
    const a = animTime * 9 + (i * Math.PI) / 2;
    const r = eff.radius * (0.4 + (i % 2) * 0.35);
    ctx.strokeStyle = i % 2 === 0 ? '#E0F2FE' : '#7DD3FC';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, a, a + Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWoodenDamGround(
  ctx: CanvasRenderingContext2D,
  eff: WoodenDamSuper
): void {
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.rotate(eff.angle);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.fillRect(-eff.halfLength - 3, -eff.thickness * 0.5 + 5, eff.halfLength * 2 + 6, eff.thickness + 4);
  ctx.restore();
}

function drawWoodenDamOver(
  ctx: CanvasRenderingContext2D,
  eff: WoodenDamSuper
): void {
  const fade = Math.min(1, eff.timer / 0.45);
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = fade;

  ctx.fillStyle = '#78350F';
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 2;
  ctx.fillRect(-eff.halfLength, -eff.thickness * 0.5, eff.halfLength * 2, eff.thickness);
  ctx.strokeRect(-eff.halfLength, -eff.thickness * 0.5, eff.halfLength * 2, eff.thickness);

  const posts = 5;
  for (let i = 0; i < posts; i++) {
    const px = -eff.halfLength + (i / (posts - 1)) * (eff.halfLength * 2);
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.arc(px, 0, eff.thickness * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawMudSwampGround(
  ctx: CanvasRenderingContext2D,
  eff: MudSwampSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / 0.5);
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(0, 0, eff.radius * 0.15, 0, 0, eff.radius);
  g.addColorStop(0, 'rgba(120, 53, 15, 0.72)');
  g.addColorStop(0.68, 'rgba(92, 51, 23, 0.58)');
  g.addColorStop(1, 'rgba(56, 189, 248, 0.15)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(146, 64, 14, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const phase = (animTime * 1.4 + i * 0.37) % 1;
    const a = i * 1.08;
    const d = eff.radius * (0.25 + (i % 3) * 0.22);
    ctx.strokeStyle = `rgba(217, 119, 6, ${(1 - phase) * 0.8})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 4 + phase * 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSirenAuraGround(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: SirenAuraSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / 0.45);
  ctx.save();
  ctx.translate(px, py);
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(0, 0, eff.radius * 0.2, 0, 0, eff.radius);
  g.addColorStop(0, 'rgba(125, 211, 252, 0.18)');
  g.addColorStop(0.75, 'rgba(56, 189, 248, 0.28)');
  g.addColorStop(1, 'rgba(224, 242, 254, 0.5)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius * (0.94 + Math.sin(animTime * 6) * 0.03), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSirenAuraOver(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: SirenAuraSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / 0.45);
  ctx.save();
  ctx.translate(px, py);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 6; i++) {
    const a = animTime * 2.2 + (i * Math.PI) / 3;
    const r = eff.radius * (0.55 + Math.sin(animTime * 4 + i) * 0.12);
    ctx.fillText(i % 2 === 0 ? '♪' : '♫', Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.restore();
}

function drawDoomMarkOver(
  ctx: CanvasRenderingContext2D,
  eff: DoomMarkSuper,
  animTime: number
): void {
  ctx.save();
  ctx.translate(eff.x, eff.y);
  if (!eff.struck) {
    const progress = 1 - Math.max(0, eff.timer / Math.max(0.01, eff.maxTimer));
    const r = 34 - progress * 14;
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(animTime * 4);
    ctx.strokeStyle = '#FDA4AF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r - 8, 0);
    ctx.lineTo(r + 8, 0);
    ctx.moveTo(0, -r - 8);
    ctx.lineTo(0, r + 8);
    ctx.stroke();
  } else if (eff.slashLife > 0) {
    const t = eff.slashLife / Math.max(0.01, eff.slashMaxLife);
    ctx.globalAlpha = t;
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.moveTo(-12 * t, -240);
    ctx.lineTo(12 * t, -240);
    ctx.lineTo(4 * t, 28);
    ctx.lineTo(-4 * t, 28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 42 * (1.1 - t * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSandCycloneGround(
  ctx: CanvasRenderingContext2D,
  eff: SandCycloneSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / 0.5);
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(0, 0, eff.radius * 0.1, 0, 0, eff.radius);
  g.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
  g.addColorStop(0.7, 'rgba(180, 83, 9, 0.34)');
  g.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(animTime * 5.5);
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius * 0.85, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSandCycloneOver(
  ctx: CanvasRenderingContext2D,
  eff: SandCycloneSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / 0.5);
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.globalAlpha = alpha * 0.9;
  for (let i = 0; i < 6; i++) {
    const a = animTime * 7 + (i * Math.PI) / 3;
    const r = eff.radius * (0.28 + (i % 3) * 0.24);
    ctx.strokeStyle = i % 2 === 0 ? '#FDE68A' : '#D97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, a, a + 1.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGigatonSmashGround(
  ctx: CanvasRenderingContext2D,
  eff: GigatonSmashSuper,
  _animTime: number
): void {
  ctx.save();
  ctx.translate(eff.x, eff.y);
  if (!eff.smashed) {
    const progress = 1 - Math.max(0, eff.chargeTimer / Math.max(0.01, eff.maxCharge));
    ctx.fillStyle = `rgba(244, 114, 182, ${(0.14 + progress * 0.28).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#F472B6';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius * progress, 0, Math.PI * 2);
    ctx.stroke();
  } else if (eff.impactLife > 0) {
    const t = eff.impactLife / Math.max(0.01, eff.impactMaxLife);
    ctx.globalAlpha = t;
    ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius * (1 + (1 - t) * 0.2), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 6 * t;
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius * (0.85 + (1 - t) * 0.3), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGigatonSmashOver(
  ctx: CanvasRenderingContext2D,
  eff: GigatonSmashSuper,
  _animTime: number
): void {
  ctx.save();
  ctx.translate(eff.x, eff.y);
  if (!eff.smashed) {
    const progress = 1 - Math.max(0, eff.chargeTimer / Math.max(0.01, eff.maxCharge));
    const liftY = -88 + progress * 46;
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = '#F472B6';
    ctx.lineWidth = 3;
    ctx.fillRect(-34, liftY - 22, 68, 44);
    ctx.strokeRect(-34, liftY - 22, 68, 44);
  } else if (eff.impactLife > 0) {
    const t = eff.impactLife / Math.max(0.01, eff.impactMaxLife);
    ctx.globalAlpha = t;
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 3.5;
    ctx.fillRect(-40, -24, 80, 48);
    ctx.strokeRect(-40, -24, 80, 48);
  }
  ctx.restore();
}

function drawCelestialBlessingOver(
  ctx: CanvasRenderingContext2D,
  eff: CelestialBlessingSuper,
  animTime: number
): void {
  ctx.save();
  for (const s of eff.stars) {
    if (!s.impacted) {
      const p = 1 - Math.max(0, s.delay / Math.max(0.01, s.maxDelay));
      const sx = s.targetX + (1 - p) * 90;
      const sy = s.targetY - (1 - p) * 260;
      ctx.fillStyle = s.isHeal ? '#4ADE80' : '#FDE047';
      ctx.beginPath();
      ctx.arc(sx, sy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.fadeLife > 0) {
      ctx.globalAlpha = Math.min(1, s.fadeLife * 2.5);
      ctx.strokeStyle = s.isHeal ? '#4ADE80' : '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.targetX, s.targetY, 16 + (0.4 - s.fadeLife) * 70, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  void animTime;
  ctx.restore();
}

function drawMountainCollapseOver(
  ctx: CanvasRenderingContext2D,
  eff: MountainCollapseSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / 0.35);
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const b of eff.boulders) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(animTime * 2);
    ctx.fillStyle = '#57534E';
    ctx.strokeStyle = '#A8A29E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      const rr = b.radius * (i % 2 === 0 ? 1 : 0.82);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawChaosBeamsOver(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: ChaosBeamsSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / 0.3);
  const pulse = 0.88 + Math.sin(animTime * 36) * 0.12;
  ctx.save();
  ctx.translate(px, py);
  ctx.globalAlpha = alpha;

  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate(eff.angle + (i * Math.PI * 2) / 3);
    const wOut = eff.halfWidth * 1.15 * pulse;
    const wMid = eff.halfWidth * 0.65 * pulse;
    const wCore = eff.halfWidth * 0.28 * pulse;
    ctx.fillStyle = 'rgba(126, 34, 206, 0.5)';
    ctx.fillRect(10, -wOut, eff.length, wOut * 2);
    ctx.fillStyle = '#C084FC';
    ctx.fillRect(10, -wMid, eff.length, wMid * 2);
    ctx.fillStyle = '#FDF4FF';
    ctx.fillRect(10, -wCore, eff.length, wCore * 2);
    ctx.restore();
  }

  ctx.fillStyle = '#F5D0FE';
  ctx.beginPath();
  ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScorchingSunGround(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: ScorchingSunSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / 0.45);
  ctx.save();
  ctx.translate(px, py);
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(0, 0, 12, 0, 0, eff.radius);
  g.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
  g.addColorStop(0.45, 'rgba(249, 115, 22, 0.42)');
  g.addColorStop(0.85, 'rgba(239, 68, 68, 0.24)');
  g.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius * (0.96 + Math.sin(animTime * 14) * 0.04), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScorchingSunOver(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: ScorchingSunSuper,
  animTime: number
): void {
  const alpha = Math.min(1, eff.timer / 0.45);
  ctx.save();
  ctx.translate(px, py);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = eff.meltFlash > 0 ? '#FFFFFF' : '#FACC15';
  ctx.lineWidth = eff.meltFlash > 0 ? 5 : 3;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius * 0.94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(animTime * 3);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * eff.radius * 0.88, Math.sin(a) * eff.radius * 0.88, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGeneralExecuteOver(
  ctx: CanvasRenderingContext2D,
  eff: GeneralExecuteSuper
): void {
  const t = Math.max(0, eff.life / Math.max(0.01, eff.maxLife));
  const arm = eff.size * (0.72 + (1 - t) * 0.35);
  const w = 22 * t + 4;
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.rotate(eff.angle);
  ctx.globalAlpha = Math.min(1, t * 1.7);

  for (const rot of [Math.PI * 0.25, -Math.PI * 0.25]) {
    ctx.save();
    ctx.rotate(rot);
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.moveTo(-arm, 0);
    ctx.quadraticCurveTo(0, -w * 1.5, arm, 0);
    ctx.quadraticCurveTo(0, w * 1.5, -arm, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-arm * 0.88, 0);
    ctx.quadraticCurveTo(0, -w * 0.55, arm * 0.88, 0);
    ctx.quadraticCurveTo(0, w * 0.55, -arm * 0.88, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawTelekineticCollapseGround(
  ctx: CanvasRenderingContext2D,
  eff: TelekineticCollapseSuper,
  animTime: number
): void {
  ctx.save();
  ctx.translate(eff.x, eff.y);
  if (!eff.slammed) {
    const g = ctx.createRadialGradient(0, 0, eff.radius * 0.15, 0, 0, eff.radius);
    g.addColorStop(0, 'rgba(216, 180, 254, 0.36)');
    g.addColorStop(0.75, 'rgba(168, 85, 247, 0.26)');
    g.addColorStop(1, 'rgba(126, 34, 206, 0.05)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([16, 8]);
    ctx.rotate(-animTime * 2.5);
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
    ctx.stroke();
  } else if (eff.slamLife > 0) {
    const t = eff.slamLife / Math.max(0.01, eff.slamMaxLife);
    ctx.globalAlpha = t;
    ctx.fillStyle = 'rgba(192, 132, 252, 0.5)';
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius * (1.06 - t * 0.12), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 7 * t;
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius * (0.9 + (1 - t) * 0.22), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTelekineticCollapseOver(
  ctx: CanvasRenderingContext2D,
  eff: TelekineticCollapseSuper,
  animTime: number
): void {
  if (eff.slammed) return;
  ctx.save();
  ctx.translate(eff.x, eff.y);
  for (let i = 0; i < 6; i++) {
    const a = animTime * 4 + (i * Math.PI) / 3;
    const r = eff.radius * 0.72;
    ctx.fillStyle = '#F5D0FE';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r - 12, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDistortionWorldGround(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: DistortionWorldSuper,
  animTime: number
): void {
  ctx.save();
  if (!eff.emerged) {
    ctx.translate(px, py);
    const g = ctx.createRadialGradient(0, 0, 14, 0, 0, eff.radius);
    g.addColorStop(0, 'rgba(15, 23, 42, 0.85)');
    g.addColorStop(0.55, 'rgba(127, 29, 29, 0.42)');
    g.addColorStop(1, 'rgba(88, 28, 135, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.8;
    ctx.rotate(animTime * 3.2);
    ctx.strokeRect(-eff.radius * 0.45, -eff.radius * 0.45, eff.radius * 0.9, eff.radius * 0.9);
  } else if (eff.blastLife > 0) {
    const t = eff.blastLife / Math.max(0.01, eff.blastMaxLife);
    ctx.translate(eff.x, eff.y);
    ctx.globalAlpha = t;
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, eff.radius);
    g.addColorStop(0, 'rgba(250, 204, 21, 0.85)');
    g.addColorStop(0.45, 'rgba(220, 38, 38, 0.65)');
    g.addColorStop(0.85, 'rgba(88, 28, 135, 0.45)');
    g.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius * (1.1 - t * 0.15), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDistortionWorldOver(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  eff: DistortionWorldSuper,
  animTime: number
): void {
  ctx.save();
  if (!eff.emerged) {
    ctx.translate(px, py);
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 24 + Math.sin(animTime * 16) * 4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (eff.blastLife > 0) {
    const t = eff.blastLife / Math.max(0.01, eff.blastMaxLife);
    ctx.translate(eff.x, eff.y);
    ctx.globalAlpha = t;
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 6 * t;
    ctx.beginPath();
    ctx.arc(0, 0, eff.radius * (0.7 + (1 - t) * 0.45), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAreaBurstGround(
  ctx: CanvasRenderingContext2D,
  eff: AreaBurstSuper,
  _animTime: number
): void {
  const t = Math.max(0, eff.life / Math.max(0.01, eff.maxLife));
  const expand = eff.theme === 'cocoon' ? 1 : 0.6 + (1 - t) * 0.48;
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.globalAlpha = Math.min(1, t * 1.45);
  ctx.fillStyle = eff.color;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius * expand, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAreaBurstOver(
  ctx: CanvasRenderingContext2D,
  eff: AreaBurstSuper,
  animTime: number
): void {
  const t = Math.max(0, eff.life / Math.max(0.01, eff.maxLife));
  const expand = eff.theme === 'cocoon' ? 1 : 0.65 + (1 - t) * 0.45;
  ctx.save();
  ctx.translate(eff.x, eff.y);
  ctx.globalAlpha = Math.min(1, t * 1.5);
  ctx.strokeStyle = eff.secondaryColor;
  ctx.lineWidth = eff.theme === 'cocoon' ? 4 : 5 * t + 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, eff.radius * expand, 0, Math.PI * 2);
  ctx.stroke();

  if (eff.theme === 'sleep_powder') {
    ctx.fillStyle = '#ECFCCB';
    for (let i = 0; i < 8; i++) {
      const a = animTime * 3 + (i * Math.PI) / 4;
      const d = eff.radius * 0.65 * expand;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (eff.theme === 'cocoon') {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, eff.radius * 0.72, eff.radius * 0.92, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}





