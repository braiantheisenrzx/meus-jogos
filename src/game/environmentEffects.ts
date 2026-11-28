// Global zone-reactive weather & atmosphere renderer for DungeonWaveEngine

export type EnvironmentWeatherId =
  | 'misty_woods'
  | 'twilight_mist'
  | 'light_rain'
  | 'thunder_rain'
  | 'haunted_fog'
  | 'snowfall'
  | 'ash_embers'
  | 'sand_wind'
  | 'astral_aurora'
  | 'breeze_meadow';

interface WeatherParticle {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  depth: number; // 0.55..1.35 parallax & size scale
  phase: number;
  speedMult: number;
  size: number;
}

interface RainRipple {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface FogRibbon {
  x: number; // normalized -0.3..1.3
  y: number; // normalized 0..1
  radiusX: number; // fraction of viewport width
  radiusY: number; // fraction of viewport height
  speedX: number;
  phase: number;
  alpha: number;
}

interface EnvironmentVisualSpec {
  tintRgba: string;
  edgeFogRgb: string;
  edgeFogAlpha: number;
  fogRibbonRgb: string;
  fogRibbonAlpha: number;
  fogSpeed: number;
  particleKind: 'rain' | 'snow' | 'ember' | 'sand' | 'mote' | 'star' | 'leaf';
  particleCount: number;
  particleColorA: string;
  particleColorB: string;
  vx: number; // normalized viewport units/sec
  vy: number;
  hasRainRipples?: boolean;
  hasThunderPulse?: boolean;
  hasAurora?: boolean;
}

const ENVIRONMENT_SPECS: Record<EnvironmentWeatherId, EnvironmentVisualSpec> = {
  misty_woods: {
    tintRgba: 'rgba(176, 232, 208, 0.045)',
    edgeFogRgb: '188, 238, 220',
    edgeFogAlpha: 0.17,
    fogRibbonRgb: '214, 248, 234',
    fogRibbonAlpha: 0.13,
    fogSpeed: 0.022,
    particleKind: 'mote',
    particleCount: 34,
    particleColorA: '#E2FCEB',
    particleColorB: '#A7F3D0',
    vx: 0.024,
    vy: -0.012,
  },
  twilight_mist: {
    tintRgba: 'rgba(245, 184, 110, 0.055)',
    edgeFogRgb: '236, 178, 122',
    edgeFogAlpha: 0.16,
    fogRibbonRgb: '253, 224, 176',
    fogRibbonAlpha: 0.11,
    fogSpeed: 0.018,
    particleKind: 'mote',
    particleCount: 32,
    particleColorA: '#FEF08A',
    particleColorB: '#FDBA74',
    vx: 0.018,
    vy: -0.016,
  },
  light_rain: {
    tintRgba: 'rgba(116, 178, 224, 0.055)',
    edgeFogRgb: '158, 206, 236',
    edgeFogAlpha: 0.15,
    fogRibbonRgb: '186, 226, 248',
    fogRibbonAlpha: 0.085,
    fogSpeed: 0.032,
    particleKind: 'rain',
    particleCount: 62,
    particleColorA: '#E0F2FE',
    particleColorB: '#93C5FD',
    vx: -0.18,
    vy: 0.92,
    hasRainRipples: true,
  },
  thunder_rain: {
    tintRgba: 'rgba(72, 110, 178, 0.075)',
    edgeFogRgb: '125, 168, 236',
    edgeFogAlpha: 0.18,
    fogRibbonRgb: '165, 200, 252',
    fogRibbonAlpha: 0.1,
    fogSpeed: 0.048,
    particleKind: 'rain',
    particleCount: 74,
    particleColorA: '#E0F2FE',
    particleColorB: '#BAE6FD',
    vx: -0.26,
    vy: 1.18,
    hasRainRipples: true,
    hasThunderPulse: true,
  },
  haunted_fog: {
    tintRgba: 'rgba(138, 92, 206, 0.065)',
    edgeFogRgb: '156, 124, 226',
    edgeFogAlpha: 0.22,
    fogRibbonRgb: '192, 168, 246',
    fogRibbonAlpha: 0.15,
    fogSpeed: 0.016,
    particleKind: 'mote',
    particleCount: 38,
    particleColorA: '#DDD6FE',
    particleColorB: '#86EFAC',
    vx: 0.014,
    vy: -0.02,
  },
  snowfall: {
    tintRgba: 'rgba(186, 230, 253, 0.055)',
    edgeFogRgb: '214, 240, 254',
    edgeFogAlpha: 0.17,
    fogRibbonRgb: '234, 248, 255',
    fogRibbonAlpha: 0.095,
    fogSpeed: 0.025,
    particleKind: 'snow',
    particleCount: 54,
    particleColorA: '#FFFFFF',
    particleColorB: '#BAE6FD',
    vx: -0.045,
    vy: 0.145,
  },
  ash_embers: {
    tintRgba: 'rgba(234, 88, 12, 0.06)',
    edgeFogRgb: '249, 115, 22',
    edgeFogAlpha: 0.17,
    fogRibbonRgb: '251, 146, 60',
    fogRibbonAlpha: 0.08,
    fogSpeed: 0.026,
    particleKind: 'ember',
    particleCount: 44,
    particleColorA: '#FDE047',
    particleColorB: '#FB923C',
    vx: 0.036,
    vy: -0.14,
  },
  sand_wind: {
    tintRgba: 'rgba(217, 152, 62, 0.06)',
    edgeFogRgb: '234, 179, 88',
    edgeFogAlpha: 0.17,
    fogRibbonRgb: '253, 224, 152',
    fogRibbonAlpha: 0.11,
    fogSpeed: 0.065,
    particleKind: 'sand',
    particleCount: 52,
    particleColorA: '#FEF3C7',
    particleColorB: '#F59E0B',
    vx: 0.42,
    vy: 0.08,
  },
  astral_aurora: {
    tintRgba: 'rgba(99, 102, 241, 0.055)',
    edgeFogRgb: '147, 197, 253',
    edgeFogAlpha: 0.15,
    fogRibbonRgb: '196, 181, 253',
    fogRibbonAlpha: 0.1,
    fogSpeed: 0.015,
    particleKind: 'star',
    particleCount: 42,
    particleColorA: '#F8FAFC',
    particleColorB: '#C4B5FD',
    vx: 0.016,
    vy: -0.024,
    hasAurora: true,
  },
  breeze_meadow: {
    tintRgba: 'rgba(187, 247, 208, 0.025)',
    edgeFogRgb: '214, 248, 224',
    edgeFogAlpha: 0.075,
    fogRibbonRgb: '232, 252, 238',
    fogRibbonAlpha: 0.045,
    fogSpeed: 0.028,
    particleKind: 'leaf',
    particleCount: 22,
    particleColorA: '#DCFCE7',
    particleColorB: '#FEF08A',
    vx: 0.062,
    vy: 0.028,
  },
};

function normalizeZoneName(zoneName: string): string {
  return zoneName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function classifyZoneEnvironment(zoneName: string): EnvironmentWeatherId {
  const z = normalizeZoneName(zoneName);
  if (!z) return 'misty_woods';

  // Storm / thunder rain
  if (z.includes('trovej') || z.includes('usina') || z.includes('tempest')) {
    return 'thunder_rain';
  }

  // Volcanic ash & embers
  if (
    z.includes('vulcan') ||
    z.includes('cratera') ||
    z.includes('forja') ||
    z.includes('carmesim') ||
    z.includes('vale') ||
    z.includes('drag')
  ) {
    return 'ash_embers';
  }

  // Glacial snowfall / cloud peak
  if (z.includes('geleira') || z.includes('gelo') || z.includes('pico') || z.includes('nuvens')) {
    return 'snowfall';
  }

  // Desert / scarlet dunes sand wind
  if (z.includes('deserto') || z.includes('dunas') || z.includes('escarlat')) {
    return 'sand_wind';
  }

  // Haunted / swamp / toxic / eclipse fog
  if (
    z.includes('pantan') ||
    z.includes('brumas') ||
    z.includes('assombrad') ||
    z.includes('toxic') ||
    z.includes('eclipse')
  ) {
    return 'haunted_fog';
  }

  // Astral / cosmic / paradox / psychic / infinite throne
  if (
    z.includes('astral') ||
    z.includes('paradox') ||
    z.includes('eterno') ||
    z.includes('ultrac') ||
    z.includes('psiquic') ||
    z.includes('cidadela') ||
    z.includes('trono') ||
    z.includes('infinito') ||
    z.includes('caverna')
  ) {
    return 'astral_aurora';
  }

  // Fine rain zones (Ruínas Musgosas, Torre Espiral, Selva Esmeralda, Costa Coralina, Abismo Submerso)
  if (
    z.includes('ruina') ||
    z.includes('torre') ||
    z.includes('selva') ||
    z.includes('costa') ||
    z.includes('coral') ||
    z.includes('submers')
  ) {
    return 'light_rain';
  }

  // Twilight forest mist
  if (z.includes('crepusc')) {
    return 'twilight_mist';
  }

  // Open arena / PvP / golden trail breeze
  if (z.includes('arena') || z.includes('pvp') || z.includes('trilha')) {
    return 'breeze_meadow';
  }

  // Misty forest default (Bosque Nebuloso, Jardim dos Cogumelos)
  return 'misty_woods';
}

const POOL_SIZE = 76;
const RIPPLE_POOL_SIZE = 14;
const RIBBON_COUNT = 7;

export class GlobalEnvironmentController {
  private currentPreset: EnvironmentWeatherId = 'misty_woods';
  private previousPreset: EnvironmentWeatherId | null = null;
  private transitionAlpha = 1;
  private elapsed = 0;

  private lastCamX = 0;
  private lastCamY = 0;
  private hasCamSample = false;

  private thunderFlash = 0;
  private thunderCooldown = 4.5;

  private readonly particles: WeatherParticle[] = [];
  private readonly ripples: RainRipple[] = [];
  private readonly ribbons: FogRibbon[] = [];
  private rippleSpawnAccum = 0;

  constructor() {
    for (let i = 0; i < POOL_SIZE; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        depth: 0.6 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        speedMult: 0.78 + Math.random() * 0.44,
        size: 0.75 + Math.random() * 0.65,
      });
    }
    for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
      this.ripples.push({
        x: Math.random(),
        y: Math.random(),
        life: 0,
        maxLife: 0.42,
        maxRadius: 10,
      });
    }
    for (let i = 0; i < RIBBON_COUNT; i++) {
      const topOrBottom = i % 2 === 0;
      this.ribbons.push({
        x: -0.2 + (i / RIBBON_COUNT) * 1.4,
        y: topOrBottom ? 0.08 + Math.random() * 0.28 : 0.64 + Math.random() * 0.28,
        radiusX: 0.24 + Math.random() * 0.18,
        radiusY: 0.11 + Math.random() * 0.09,
        speedX: 0.75 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.65 + Math.random() * 0.35,
      });
    }
  }

  public reset(zoneName: string): void {
    this.currentPreset = classifyZoneEnvironment(zoneName);
    this.previousPreset = null;
    this.transitionAlpha = 1;
    this.hasCamSample = false;
    this.thunderFlash = 0;
    this.thunderCooldown = 4 + Math.random() * 4;
    for (let i = 0; i < this.ripples.length; i++) {
      this.ripples[i].life = 0;
    }
  }

  public update(
    dt: number,
    zoneName: string,
    camX: number,
    camY: number,
    viewW: number,
    viewH: number,
    reducedMotion: boolean
  ): void {
    const safeDt = Math.min(0.08, Math.max(0, dt));
    this.elapsed += safeDt;

    const targetPreset = classifyZoneEnvironment(zoneName);
    if (targetPreset !== this.currentPreset) {
      this.previousPreset = this.currentPreset;
      this.currentPreset = targetPreset;
      this.transitionAlpha = 0;
    }

    if (this.transitionAlpha < 1) {
      this.transitionAlpha = Math.min(1, this.transitionAlpha + safeDt / 1.35);
      if (this.transitionAlpha >= 1) {
        this.previousPreset = null;
      }
    }

    let camShiftX = 0;
    let camShiftY = 0;
    if (this.hasCamSample && viewW > 40 && viewH > 40) {
      const dx = camX - this.lastCamX;
      const dy = camY - this.lastCamY;
      // Clamp sudden camera teleports (chapter/respawn transitions)
      if (Math.abs(dx) < 180 && Math.abs(dy) < 180) {
        camShiftX = -dx / viewW;
        camShiftY = -dy / viewH;
      }
    }
    this.lastCamX = camX;
    this.lastCamY = camY;
    this.hasCamSample = true;

    const spec = ENVIRONMENT_SPECS[this.currentPreset];
    const motionScale = reducedMotion ? 0.22 : 1;

    // Advance drifting atmospheric fog ribbons
    for (let i = 0; i < this.ribbons.length; i++) {
      const r = this.ribbons[i];
      r.x += (spec.fogSpeed * r.speedX * motionScale) * safeDt + camShiftX * 0.22;
      if (r.x > 1.35) r.x = -0.35;
      else if (r.x < -0.35) r.x = 1.35;
    }

    // Advance weather particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const sway =
        spec.particleKind === 'snow' || spec.particleKind === 'leaf'
          ? Math.sin(this.elapsed * 1.6 + p.phase) * 0.025 * motionScale
          : spec.particleKind === 'mote' || spec.particleKind === 'ember'
            ? Math.sin(this.elapsed * 1.2 + p.phase) * 0.015 * motionScale
            : 0;

      p.x += (spec.vx * p.speedMult * p.depth * motionScale + sway) * safeDt + camShiftX * (0.42 * p.depth);
      p.y += spec.vy * p.speedMult * p.depth * motionScale * safeDt + camShiftY * (0.42 * p.depth);

      if (p.x > 1.06) p.x -= 1.12;
      else if (p.x < -0.06) p.x += 1.12;

      if (p.y > 1.06) p.y -= 1.12;
      else if (p.y < -0.06) p.y += 1.12;
    }

    // Rain ripples on ground
    const wantsRipples = Boolean(spec.hasRainRipples) && !reducedMotion;
    if (wantsRipples) {
      this.rippleSpawnAccum += safeDt;
      const interval = this.currentPreset === 'thunder_rain' ? 0.07 : 0.11;
      if (this.rippleSpawnAccum >= interval) {
        this.rippleSpawnAccum = 0;
        for (let i = 0; i < this.ripples.length; i++) {
          if (this.ripples[i].life <= 0) {
            const rp = this.ripples[i];
            rp.x = 0.06 + Math.random() * 0.88;
            rp.y = 0.08 + Math.random() * 0.84;
            rp.maxLife = 0.34 + Math.random() * 0.2;
            rp.life = rp.maxLife;
            rp.maxRadius = 7 + Math.random() * 6;
            break;
          }
        }
      }
    }
    for (let i = 0; i < this.ripples.length; i++) {
      const rp = this.ripples[i];
      if (rp.life > 0) {
        rp.life = Math.max(0, rp.life - safeDt);
        rp.x += camShiftX * 0.72;
        rp.y += camShiftY * 0.72;
      }
    }

    // Subtle distant lightning sky pulse for storm zones (disabled in reducedMotion)
    if (spec.hasThunderPulse && !reducedMotion) {
      this.thunderCooldown -= safeDt;
      if (this.thunderCooldown <= 0) {
        this.thunderFlash = 0.24;
        this.thunderCooldown = 5.5 + Math.random() * 6.5;
      }
    }
    if (this.thunderFlash > 0) {
      this.thunderFlash = Math.max(0, this.thunderFlash - safeDt * 0.95);
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    reducedMotion: boolean
  ): void {
    if (w <= 0 || h <= 0) return;

    if (this.previousPreset && this.transitionAlpha < 1) {
      this.renderPreset(ctx, w, h, this.previousPreset, 1 - this.transitionAlpha, reducedMotion);
    }
    this.renderPreset(ctx, w, h, this.currentPreset, this.transitionAlpha, reducedMotion);

    if (this.thunderFlash > 0.005 && !reducedMotion) {
      ctx.save();
      ctx.fillStyle = `rgba(219, 234, 254, ${(this.thunderFlash * 0.45).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  private renderPreset(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    preset: EnvironmentWeatherId,
    weight: number,
    reducedMotion: boolean
  ): void {
    if (weight <= 0.01) return;
    const spec = ENVIRONMENT_SPECS[preset];

    ctx.save();

    // 1. Subtle global atmospheric color wash
    ctx.globalAlpha = weight;
    ctx.fillStyle = spec.tintRgba;
    ctx.fillRect(0, 0, w, h);

    // 2. Dynamic perimeter mist / atmospheric depth haze (keeps center 100% clear for combat)
    if (spec.edgeFogAlpha > 0) {
      const pulse = reducedMotion ? 1 : 0.88 + 0.12 * Math.sin(this.elapsed * 0.65);
      const edgeAlpha = spec.edgeFogAlpha * pulse * weight;
      const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.34);
      topGrad.addColorStop(0, `rgba(${spec.edgeFogRgb}, ${edgeAlpha.toFixed(3)})`);
      topGrad.addColorStop(1, `rgba(${spec.edgeFogRgb}, 0)`);
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, h * 0.34);

      const botGrad = ctx.createLinearGradient(0, h, 0, h * 0.68);
      botGrad.addColorStop(0, `rgba(${spec.edgeFogRgb}, ${(edgeAlpha * 0.85).toFixed(3)})`);
      botGrad.addColorStop(1, `rgba(${spec.edgeFogRgb}, 0)`);
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, h * 0.68, w, h * 0.32);
    }

    // 3. Drifting dynamic fog banks / aurora curtains
    if (spec.fogRibbonAlpha > 0) {
      for (let i = 0; i < this.ribbons.length; i++) {
        const rb = this.ribbons[i];
        const cx = rb.x * w;
        const cy =
          (rb.y + (reducedMotion ? 0 : Math.sin(this.elapsed * 0.38 + rb.phase) * 0.03)) * h;
        const rx = rb.radiusX * w;
        const ry = rb.radiusY * h;
        const breathe = reducedMotion ? 0.9 : 0.72 + 0.28 * Math.sin(this.elapsed * 0.52 + rb.phase);
        const a = spec.fogRibbonAlpha * rb.alpha * breathe * weight;
        if (a <= 0.004) continue;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(rx, ry);
        const grad = ctx.createRadialGradient(0, 0, 0.08, 0, 0, 1);
        const rgb =
          spec.hasAurora && i % 2 === 1 ? '125, 211, 252' : spec.fogRibbonRgb;
        grad.addColorStop(0, `rgba(${rgb}, ${a.toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(${rgb}, ${(a * 0.42).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 4. Rain splash ripples
    if (spec.hasRainRipples && !reducedMotion) {
      ctx.lineWidth = 1.1;
      for (let i = 0; i < this.ripples.length; i++) {
        const rp = this.ripples[i];
        if (rp.life <= 0) continue;
        const progress = 1 - rp.life / rp.maxLife;
        const rad = 1.8 + progress * rp.maxRadius;
        const alpha = (1 - progress) * 0.28 * weight;
        if (alpha <= 0.01) continue;
        ctx.strokeStyle = `rgba(224, 242, 254, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(rp.x * w, rp.y * h, rad, rad * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 5. Weather particles (fine rain, snow, embers, sand gusts, mist motes, stardust, breeze leaves)
    const count = Math.min(
      this.particles.length,
      reducedMotion ? Math.max(8, Math.round(spec.particleCount * 0.35)) : spec.particleCount
    );

    if (spec.particleKind === 'rain') {
      ctx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        const px = p.x * w;
        const py = p.y * h;
        const len = (13 + p.size * 9) * p.depth;
        const dx = spec.vx * 0.024 * len * 1.1;
        const dy = len;
        ctx.globalAlpha = (0.16 + p.depth * 0.14) * weight;
        ctx.strokeStyle = i % 3 === 0 ? spec.particleColorB : spec.particleColorA;
        ctx.lineWidth = p.depth > 1.08 ? 1.35 : 0.95;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + dx, py + dy);
        ctx.stroke();
      }
    } else if (spec.particleKind === 'sand') {
      ctx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        const px = p.x * w;
        const py = p.y * h;
        const len = (16 + p.size * 14) * p.depth;
        ctx.globalAlpha = (0.14 + p.depth * 0.1) * weight;
        ctx.strokeStyle = i % 2 === 0 ? spec.particleColorA : spec.particleColorB;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - len, py - len * 0.16);
        ctx.stroke();
      }
    } else if (spec.particleKind === 'snow') {
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        const px = p.x * w;
        const py = p.y * h;
        const r = (1.3 + p.size * 1.45) * p.depth;
        ctx.globalAlpha = (0.28 + p.depth * 0.24) * weight;
        ctx.fillStyle = i % 3 === 0 ? spec.particleColorB : spec.particleColorA;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (spec.particleKind === 'ember') {
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        const px = p.x * w;
        const py = p.y * h;
        const twinkle = reducedMotion
          ? 0.8
          : 0.55 + 0.45 * Math.sin(this.elapsed * 4.2 + p.phase);
        const isAsh = i % 3 === 0;
        const r = (isAsh ? 1.4 : 1.1 + p.size * 1.1) * p.depth;
        ctx.globalAlpha = (isAsh ? 0.24 : 0.36 * twinkle + 0.14) * weight;
        ctx.fillStyle = isAsh
          ? '#44403C'
          : i % 2 === 0
            ? spec.particleColorA
            : spec.particleColorB;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (spec.particleKind === 'star') {
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        const px = p.x * w;
        const py = p.y * h;
        const twinkle = reducedMotion
          ? 0.75
          : 0.38 + 0.62 * Math.abs(Math.sin(this.elapsed * 1.8 + p.phase));
        const r = (1.4 + p.size * 1.5) * p.depth;
        ctx.globalAlpha = 0.42 * twinkle * weight;
        ctx.fillStyle = i % 2 === 0 ? spec.particleColorA : spec.particleColorB;
        ctx.fillRect(px - 0.8, py - r, 1.6, r * 2);
        ctx.fillRect(px - r, py - 0.8, r * 2, 1.6);
      }
    } else if (spec.particleKind === 'leaf') {
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        const px = p.x * w;
        const py = p.y * h;
        const ang = this.elapsed * 1.6 + p.phase;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.globalAlpha = 0.28 * weight;
        ctx.fillStyle = i % 3 === 0 ? spec.particleColorB : spec.particleColorA;
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.1 * p.depth, 1.3 * p.depth, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Soft glowing mist / forest pollen / spectral wisps
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        const px = p.x * w;
        const py = p.y * h;
        const pulse = reducedMotion
          ? 0.75
          : 0.45 + 0.55 * Math.sin(this.elapsed * 1.4 + p.phase);
        const r = (1.4 + p.size * 1.35) * p.depth;
        ctx.globalAlpha = 0.22 * pulse * weight;
        ctx.fillStyle = i % 2 === 0 ? spec.particleColorA : spec.particleColorB;
        ctx.beginPath();
        ctx.arc(px, py, r * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.45 * pulse * weight;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
