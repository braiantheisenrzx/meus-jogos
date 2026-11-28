// Procedural Mystery Dungeon inspired Web Audio API synthesizer + mobile haptics
import { LevelUpChoice, PokemonTypeId } from './types';
import { UI_SFX_LIBRARY, UiSfxId, synthesizeUiSfx } from './uiSfx';
import {
  AmbientBiomeId,
  AmbientSoundscapeController,
  classifyZoneAmbientBiome,
} from './ambientAudio';

export type { UiSfxId } from './uiSfx';
export type { AmbientBiomeId } from './ambientAudio';
export { classifyZoneAmbientBiome };

function scheduleSynthTone(
  ctx: AudioContext,
  now: number,
  opts: {
    type: OscillatorType;
    startFreq: number;
    endFreq?: number;
    startOffset?: number;
    duration: number;
    peakGain: number;
    attack?: number;
    lowpassFreq?: number;
  }
): void {
  const start = now + (opts.startOffset ?? 0);
  const attack = Math.min(opts.attack ?? 0.005, opts.duration * 0.35);
  const end = start + opts.duration;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type;
  osc.frequency.setValueAtTime(Math.max(24, opts.startFreq), start);
  if (opts.endFreq !== undefined && opts.endFreq !== opts.startFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, opts.endFreq), end);
  }

  gain.gain.setValueAtTime(0.0006, start);
  gain.gain.linearRampToValueAtTime(opts.peakGain, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0008, end);

  if (opts.lowpassFreq) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.lowpassFreq, start);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(end + 0.015);
}

function scheduleSynthNoise(
  ctx: AudioContext,
  now: number,
  opts: {
    startOffset?: number;
    duration: number;
    startFreq: number;
    endFreq: number;
    q?: number;
    peakGain: number;
  }
): void {
  const start = now + (opts.startOffset ?? 0);
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * opts.duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    const env = Math.sin((i / sampleCount) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(opts.q ?? 2.0, start);
  filter.frequency.setValueAtTime(Math.max(60, opts.startFreq), start);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, opts.endFreq), start + opts.duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(opts.peakGain, start);
  gain.gain.exponentialRampToValueAtTime(0.0008, start + opts.duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(start);
  src.stop(start + opts.duration + 0.015);
}

class DungeonAudioEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private hapticsEnabled = true;
  private xpPitchStep = 0;
  private lastXpTime = 0;
  private lastCritTime = -Infinity;
  private lastSpecialCritTime = -Infinity;
  private lastUiSfxTime = new Map<UiSfxId, number>();
  private ambient = new AmbientSoundscapeController();

  public configure(soundEnabled: boolean, hapticsEnabled: boolean): void {
    this.soundEnabled = soundEnabled;
    this.hapticsEnabled = hapticsEnabled;
    if (!soundEnabled) {
      this.ambient.setSoundEnabled(false, null);
    } else {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.ambient.setSoundEnabled(true, this.ctx);
    }
  }

  private getCtx(): AudioContext | null {
    if (!this.soundEnabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (this.ctx && this.soundEnabled) {
            this.ambient.notifyContextReady(this.ctx);
          }
        })
        .catch(() => {});
    } else {
      this.ambient.notifyContextReady(this.ctx);
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.getCtx();
    if (ctx) {
      this.ambient.notifyContextReady(ctx);
    }
  }

  public setAmbientZone(
    zoneName: string | null,
    opts: { active: boolean; ducked?: boolean }
  ): void {
    const ctx = this.soundEnabled && opts.active ? this.ctx : null;
    if (ctx && ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (this.ctx && this.soundEnabled) {
            this.ambient.notifyContextReady(this.ctx);
          }
        })
        .catch(() => {});
    }
    this.ambient.setZoneState(ctx, zoneName, opts);
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore
      }
    }
  }

  public playAttack(
    kind:
      | 'electric'
      | 'fire'
      | 'grass'
      | 'water'
      | 'normal'
      | 'aura'
      | 'flying'
      | 'steel'
      | 'ground'
      | 'mud'
      | 'light'
      | 'shuriken'
      | 'psychic'
      | 'ghost'
      | 'dark'
      | 'ice'
      | 'dragon'
      | 'fighting'
      | 'bug'
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'electric') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.07);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else if (kind === 'fire') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.11);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (kind === 'grass') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.075);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else if (kind === 'water') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.11);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (kind === 'shuriken') {
      // Crisp spinning water-star ninja flick
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1240, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.068);
      gain.gain.setValueAtTime(0.042, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      scheduleSynthNoise(ctx, now, {
        duration: 0.06,
        startFreq: 2400,
        endFreq: 900,
        q: 2.0,
        peakGain: 0.035,
      });
    } else if (kind === 'aura') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.09);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else if (kind === 'flying') {
      // Crisp triple-dagger aerodynamic feather flick
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1380, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.068);
      gain.gain.setValueAtTime(0.036, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.078);
      scheduleSynthNoise(ctx, now, {
        duration: 0.065,
        startFreq: 2600,
        endFreq: 950,
        q: 2.2,
        peakGain: 0.045,
      });
    } else if (kind === 'steel') {
      // Resonant royal blade spin shimmer
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.095);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      scheduleSynthNoise(ctx, now, {
        duration: 0.09,
        startFreq: 2800,
        endFreq: 1100,
        q: 2.4,
        peakGain: 0.045,
      });
    } else if (kind === 'ground') {
      // Snappy Rosa-style sand claw jab thud
      osc.type = 'square';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.07);
      gain.gain.setValueAtTime(0.052, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      scheduleSynthNoise(ctx, now, {
        duration: 0.06,
        startFreq: 900,
        endFreq: 380,
        q: 1.4,
        peakGain: 0.042,
      });
    } else if (kind === 'mud') {
      // Comedic wet splat throw for Slakoth
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(135, now + 0.09);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      scheduleSynthNoise(ctx, now, {
        duration: 0.075,
        startFreq: 720,
        endFreq: 260,
        q: 1.8,
        peakGain: 0.046,
      });
    } else if (kind === 'light') {
      // Pure celestial orb chime for Arceus
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, now);
      osc.frequency.exponentialRampToValueAtTime(1567.98, now + 0.085);
      gain.gain.setValueAtTime(0.044, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      scheduleSynthTone(ctx, now + 0.015, {
        type: 'triangle',
        startFreq: 1567.98,
        endFreq: 2093.0,
        duration: 0.08,
        peakGain: 0.026,
      });
    } else if (kind === 'psychic') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.09);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else if (kind === 'ghost' || kind === 'dark') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.1);
      gain.gain.setValueAtTime(0.042, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else if (kind === 'ice') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1420, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.085);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    } else if (kind === 'dragon') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(185, now + 0.11);
      gain.gain.setValueAtTime(0.048, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (kind === 'fighting') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(105, now + 0.075);
      gain.gain.setValueAtTime(0.048, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    } else if (kind === 'bug') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.065);
      gain.gain.setValueAtTime(0.036, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.065);
      gain.gain.setValueAtTime(0.038, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playMeleeSlash(isComboFinisher = false): void {
    const ctx = this.getCtx();
    if (isComboFinisher) this.vibrate(14);
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp filtered air-slice noise whoosh
    const dur = isComboFinisher ? 0.15 : 0.11;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.sin((i / bufSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.8;
    filter.frequency.setValueAtTime(isComboFinisher ? 2400 : 1950, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + dur);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(isComboFinisher ? 0.095 : 0.072, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.01);

    // Metallic scythe edge glint (double blade shimmer on X-cross finisher)
    const offsets = isComboFinisher ? [0, 0.045] : [0];
    offsets.forEach((off, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + off;
      osc.frequency.setValueAtTime(idx === 0 ? 1180 : 1460, t);
      osc.frequency.exponentialRampToValueAtTime(290, t + 0.09);
      gain.gain.setValueAtTime(isComboFinisher ? 0.045 : 0.036, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playHit(isCritOrBoss: boolean): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(isCritOrBoss ? 220 : 170, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);
    gain.gain.setValueAtTime(isCritOrBoss ? 0.038 : 0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playCritHit(): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastCritTime < 38) return;
    this.lastCritTime = nowMs;

    const ctx = this.getCtx();
    this.vibrate(14);
    if (!ctx) return;
    const now = ctx.currentTime;
    // Punchy GBA critical hit snap + bright harmonic flash
    const freqs = [310, 880, 1320];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'square' : 'triangle';
      const t = now + i * 0.024;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * (i === 0 ? 0.45 : 1.18), t + 0.09);
      gain.gain.setValueAtTime(i === 0 ? 0.06 : 0.048, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  /**
   * High-impact, elementally colored critical hit SFX for Supers and TM special attacks.
   * Uses a short cooldown so multi-target AoE special crits remain crisp without audio clipping.
   */
  public playSpecialCritHit(type: PokemonTypeId = 'normal'): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastSpecialCritTime < 55) return;
    this.lastSpecialCritTime = nowMs;

    const ctx = this.getCtx();
    this.vibrate([16, 12, 22]);
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1) Heavy critical punch sub-snap shared across special attacks
    scheduleSynthTone(ctx, now, {
      type: 'square',
      startFreq: 340,
      endFreq: 74,
      duration: 0.115,
      peakGain: 0.072,
      attack: 0.004,
      lowpassFreq: 1450,
    });

    // 2) Crisp metallic critical star flash
    scheduleSynthTone(ctx, now + 0.012, {
      type: 'triangle',
      startFreq: 1244.51,
      endFreq: 1864.66,
      duration: 0.11,
      peakGain: 0.056,
      attack: 0.004,
    });

    // 3) Elemental special crit harmonic signature
    if (type === 'fire') {
      scheduleSynthNoise(ctx, now, {
        duration: 0.14,
        startFreq: 880,
        endFreq: 2500,
        q: 1.8,
        peakGain: 0.068,
      });
      [587.33, 880, 1318.51].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: 'sawtooth',
          startFreq: f,
          endFreq: f * 1.12,
          startOffset: 0.018 + idx * 0.022,
          duration: 0.13,
          peakGain: 0.036,
          lowpassFreq: 2400,
        });
      });
    } else if (type === 'electric') {
      [1760, 1244.51, 2349.32].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: idx === 1 ? 'square' : 'sawtooth',
          startFreq: f,
          endFreq: f * 0.72,
          startOffset: idx * 0.02,
          duration: 0.095,
          peakGain: 0.044,
        });
      });
    } else if (type === 'ice') {
      [1567.98, 2093.0, 2637.02].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: 'sine',
          startFreq: f,
          endFreq: f * 1.06,
          startOffset: 0.015 + idx * 0.024,
          duration: 0.16,
          peakGain: 0.046,
        });
      });
    } else if (type === 'dragon') {
      scheduleSynthTone(ctx, now, {
        type: 'sawtooth',
        startFreq: 220,
        endFreq: 98,
        duration: 0.17,
        peakGain: 0.062,
        lowpassFreq: 960,
      });
      [440, 659.25, 1318.51].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: 'triangle',
          startFreq: f,
          endFreq: f * 1.08,
          startOffset: 0.02 + idx * 0.024,
          duration: 0.15,
          peakGain: 0.048,
        });
      });
    } else if (type === 'ghost' || type === 'dark') {
      [466.16, 698.46, 1396.91].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: idx === 0 ? 'sawtooth' : 'sine',
          startFreq: f,
          endFreq: f * 0.84,
          startOffset: 0.015 + idx * 0.024,
          duration: 0.15,
          peakGain: 0.044,
          lowpassFreq: 2100,
        });
      });
    } else if (type === 'psychic') {
      [659.25, 987.77, 1567.98].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: 'sine',
          startFreq: f,
          endFreq: f * 1.18,
          startOffset: 0.016 + idx * 0.022,
          duration: 0.15,
          peakGain: 0.048,
        });
      });
    } else if (type === 'water') {
      scheduleSynthNoise(ctx, now, {
        duration: 0.13,
        startFreq: 700,
        endFreq: 2200,
        q: 2.1,
        peakGain: 0.055,
      });
      scheduleSynthTone(ctx, now + 0.018, {
        type: 'sine',
        startFreq: 620,
        endFreq: 1480,
        duration: 0.14,
        peakGain: 0.052,
      });
    } else if (type === 'grass' || type === 'bug') {
      [987.77, 1479.98, 1975.53].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: idx === 0 ? 'sawtooth' : 'triangle',
          startFreq: f,
          endFreq: f * 0.68,
          startOffset: 0.012 + idx * 0.02,
          duration: 0.11,
          peakGain: 0.044,
        });
      });
    } else if (type === 'fighting') {
      scheduleSynthTone(ctx, now, {
        type: 'triangle',
        startFreq: 260,
        endFreq: 88,
        duration: 0.14,
        peakGain: 0.07,
      });
      [783.99, 1174.66, 1567.98].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: 'triangle',
          startFreq: f,
          endFreq: f * 1.12,
          startOffset: 0.018 + idx * 0.02,
          duration: 0.12,
          peakGain: 0.048,
        });
      });
    } else if (type === 'flying') {
      scheduleSynthNoise(ctx, now, {
        duration: 0.12,
        startFreq: 2800,
        endFreq: 900,
        q: 1.9,
        peakGain: 0.06,
      });
      [1046.5, 1567.98, 2093.0].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: 'triangle',
          startFreq: f,
          endFreq: f * 1.15,
          startOffset: 0.014 + idx * 0.02,
          duration: 0.11,
          peakGain: 0.046,
        });
      });
    } else if (type === 'steel') {
      [1174.66, 1760, 2349.32].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: idx === 0 ? 'sawtooth' : 'triangle',
          startFreq: f,
          endFreq: f * 0.88,
          startOffset: idx * 0.02,
          duration: 0.14,
          peakGain: 0.048,
        });
      });
    } else if (type === 'ground') {
      scheduleSynthTone(ctx, now, {
        type: 'sawtooth',
        startFreq: 185,
        endFreq: 68,
        duration: 0.16,
        peakGain: 0.072,
        lowpassFreq: 680,
      });
      [440, 659.25, 880].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: 'triangle',
          startFreq: f,
          endFreq: f * 0.9,
          startOffset: 0.015 + idx * 0.022,
          duration: 0.12,
          peakGain: 0.046,
        });
      });
    } else {
      // 'normal' / Starburst special crit
      [880, 1318.51, 1760].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: 'triangle',
          startFreq: f,
          endFreq: f * 1.14,
          startOffset: 0.016 + idx * 0.022,
          duration: 0.13,
          peakGain: 0.05,
        });
      });
    }
  }

  /**
   * Plays a distinct, thematic confirmation SFX when picking an evolution/TM/relic in LevelUpModal.
   */
  public playLevelUpEvolutionChoice(
    choice: Pick<LevelUpChoice, 'kind' | 'targetId' | 'typeTag' | 'nextLevel'>
  ): void {
    const isHighTier = choice.nextLevel >= 4;
    this.vibrate(isHighTier ? [14, 18, 22] : [10, 14, 16]);

    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (choice.kind === 'relic') {
      switch (choice.targetId) {
        case 'magnet_charm': {
          // Magnetic hum + crisp metallic pull-snap
          scheduleSynthTone(ctx, now, {
            type: 'square',
            startFreq: 185,
            endFreq: 290,
            duration: 0.12,
            peakGain: 0.04,
            lowpassFreq: 860,
          });
          [783.99, 1046.5, 1396.91].forEach((f, idx) => {
            scheduleSynthTone(ctx, now, {
              type: 'triangle',
              startFreq: f,
              endFreq: f * 1.04,
              startOffset: 0.03 + idx * 0.038,
              duration: idx === 2 ? 0.18 : 0.09,
              peakGain: 0.048,
            });
          });
          return;
        }
        case 'exp_share': {
          // Ascending crystal EXP chime
          [587.33, 880, 1174.66, 1760].forEach((f, idx) => {
            scheduleSynthTone(ctx, now, {
              type: idx % 2 === 0 ? 'sine' : 'triangle',
              startFreq: f,
              endFreq: f * 1.03,
              startOffset: idx * 0.042,
              duration: idx === 3 ? 0.22 : 0.11,
              peakGain: 0.048,
            });
          });
          return;
        }
        case 'amulet_coin': {
          // Bright golden coin cascade
          [987.77, 1318.51, 1567.98, 2093.0].forEach((f, idx) => {
            scheduleSynthTone(ctx, now, {
              type: idx === 3 ? 'sine' : 'triangle',
              startFreq: f,
              endFreq: f * 1.02,
              startOffset: idx * 0.042,
              duration: idx === 3 ? 0.22 : 0.11,
              peakGain: 0.052,
            });
          });
          return;
        }
        case 'scope_lens':
        default: {
          // Precision lens lock-on double ping
          scheduleSynthTone(ctx, now, {
            type: 'sine',
            startFreq: 698.46,
            endFreq: 1046.5,
            duration: 0.07,
            peakGain: 0.045,
          });
          [1108.73, 1661.22, 2217.46].forEach((f, idx) => {
            scheduleSynthTone(ctx, now, {
              type: 'triangle',
              startFreq: f,
              startOffset: 0.045 + idx * 0.034,
              duration: idx === 2 ? 0.19 : 0.08,
              peakGain: 0.044,
            });
          });
          return;
        }
      }
    }

    // Move / Evolution sound by specific TM or elemental typeTag
    const motif =
      choice.targetId !== 'primary'
        ? choice.targetId
        : (choice.typeTag ?? 'normal');

    switch (motif) {
      case 'will_o_wisp':
      case 'fire': {
        scheduleSynthNoise(ctx, now, {
          duration: 0.18,
          startFreq: 420,
          endFreq: 1700,
          q: 1.9,
          peakGain: 0.055,
        });
        [293.66, 440, 587.33, 880].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: idx === 0 ? 'sawtooth' : 'triangle',
            startFreq: f,
            endFreq: f * 1.05,
            startOffset: idx * 0.04,
            duration: idx === 3 ? 0.22 : 0.11,
            peakGain: 0.048,
            lowpassFreq: 2200,
          });
        });
        break;
      }

      case 'thunderbolt':
      case 'electric': {
        [880, 1318.51, 1760, 2217.46].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: idx < 2 ? 'sawtooth' : 'square',
            startFreq: f,
            endFreq: f * 0.94,
            startOffset: idx * 0.032,
            duration: idx === 3 ? 0.18 : 0.085,
            peakGain: 0.04,
            lowpassFreq: 2800,
          });
        });
        break;
      }

      case 'bonemerang':
      case 'normal': {
        scheduleSynthNoise(ctx, now, {
          duration: 0.15,
          startFreq: 560,
          endFreq: 1550,
          q: 1.5,
          peakGain: 0.048,
        });
        scheduleSynthTone(ctx, now, {
          type: 'triangle',
          startFreq: 329.63,
          endFreq: 659.25,
          duration: 0.085,
          peakGain: 0.052,
        });
        [523.25, 783.99, 1046.5].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: 'triangle',
            startFreq: f,
            startOffset: 0.05 + idx * 0.038,
            duration: idx === 2 ? 0.19 : 0.09,
            peakGain: 0.05,
          });
        });
        break;
      }

      case 'icy_wind':
      case 'ice': {
        scheduleSynthNoise(ctx, now, {
          duration: 0.2,
          startFreq: 1100,
          endFreq: 2800,
          q: 2.5,
          peakGain: 0.042,
        });
        [1174.66, 1479.98, 1760, 2349.32].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: 'sine',
            startFreq: f,
            endFreq: f * 1.02,
            startOffset: idx * 0.04,
            duration: idx === 3 ? 0.24 : 0.12,
            peakGain: 0.046,
          });
        });
        break;
      }

      case 'draco_meteor':
      case 'dragon': {
        scheduleSynthTone(ctx, now, {
          type: 'sawtooth',
          startFreq: 164.81,
          endFreq: 110,
          duration: 0.22,
          peakGain: 0.058,
          lowpassFreq: 760,
        });
        [440, 659.25, 880, 1318.51].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: 'triangle',
            startFreq: f,
            endFreq: f * 1.04,
            startOffset: 0.02 + idx * 0.044,
            duration: idx === 3 ? 0.25 : 0.12,
            peakGain: 0.052,
          });
        });
        break;
      }

      case 'grass': {
        scheduleSynthNoise(ctx, now, {
          duration: 0.14,
          startFreq: 950,
          endFreq: 2100,
          q: 2.2,
          peakGain: 0.038,
        });
        [440, 554.37, 659.25, 880].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: 'triangle',
            startFreq: f,
            startOffset: idx * 0.04,
            duration: idx === 3 ? 0.22 : 0.11,
            peakGain: 0.05,
          });
        });
        break;
      }

      case 'water': {
        [
          { s: 392, e: 587.33 },
          { s: 523.25, e: 783.99 },
          { s: 783.99, e: 1174.66 },
        ].forEach((pair, idx) => {
          scheduleSynthTone(ctx, now, {
            type: 'sine',
            startFreq: pair.s,
            endFreq: pair.e,
            startOffset: idx * 0.046,
            duration: idx === 2 ? 0.2 : 0.11,
            peakGain: 0.052,
          });
        });
        break;
      }

      case 'fighting': {
        scheduleSynthTone(ctx, now, {
          type: 'square',
          startFreq: 240,
          endFreq: 92,
          duration: 0.1,
          peakGain: 0.054,
          lowpassFreq: 980,
        });
        [329.63, 493.88, 659.25, 987.77].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: 'triangle',
            startFreq: f,
            startOffset: 0.02 + idx * 0.036,
            duration: idx === 3 ? 0.2 : 0.1,
            peakGain: 0.052,
          });
        });
        break;
      }

      case 'psychic': {
        [523.25, 783.99, 1046.5, 1244.51].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: 'sine',
            startFreq: f,
            endFreq: f * 1.12,
            startOffset: idx * 0.042,
            duration: idx === 3 ? 0.24 : 0.12,
            peakGain: 0.048,
          });
        });
        break;
      }

      case 'ghost': {
        [311.13, 466.16, 622.25, 932.33].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: idx % 2 === 0 ? 'triangle' : 'sine',
            startFreq: f,
            endFreq: f * 0.96,
            startOffset: idx * 0.044,
            duration: idx === 3 ? 0.24 : 0.12,
            peakGain: 0.046,
          });
        });
        break;
      }

      case 'dark': {
        [220, 329.63, 440, 659.25].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: idx < 2 ? 'sawtooth' : 'triangle',
            startFreq: f,
            endFreq: f * 0.92,
            startOffset: idx * 0.038,
            duration: idx === 3 ? 0.22 : 0.11,
            peakGain: 0.048,
            lowpassFreq: 1600,
          });
        });
        break;
      }

      case 'bug': {
        [659.25, 987.77, 1318.51, 1661.22].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: idx % 2 === 0 ? 'sawtooth' : 'triangle',
            startFreq: f,
            endFreq: f * 1.06,
            startOffset: idx * 0.034,
            duration: idx === 3 ? 0.18 : 0.09,
            peakGain: 0.04,
            lowpassFreq: 2600,
          });
        });
        break;
      }

      case 'steel': {
        [587.33, 880, 1174.66, 1760].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: idx === 0 ? 'sawtooth' : 'triangle',
            startFreq: f,
            endFreq: f * 1.04,
            startOffset: idx * 0.036,
            duration: idx === 3 ? 0.22 : 0.11,
            peakGain: 0.048,
            lowpassFreq: 2800,
          });
        });
        break;
      }

      case 'ground': {
        scheduleSynthTone(ctx, now, {
          type: 'sawtooth',
          startFreq: 196,
          endFreq: 82,
          duration: 0.14,
          peakGain: 0.06,
          lowpassFreq: 720,
        });
        [293.66, 440, 587.33, 880].forEach((f, idx) => {
          scheduleSynthTone(ctx, now, {
            type: 'triangle',
            startFreq: f,
            startOffset: 0.02 + idx * 0.038,
            duration: idx === 3 ? 0.2 : 0.1,
            peakGain: 0.05,
          });
        });
        break;
      }
    }

    // Heroic high sparkle accent for Primary signature move evolutions or near-max tiers
    if (choice.targetId === 'primary' || isHighTier) {
      scheduleSynthTone(ctx, now + 0.14, {
        type: 'sine',
        startFreq: 1567.98,
        endFreq: 2093.0,
        duration: 0.18,
        peakGain: 0.038,
      });
    }
  }

  public playStatusEffect(status: 'brn' | 'par' | 'frz' | 'psn' | 'slp' | 'cnf'): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (status === 'par') {
      // Electric paralysis crackle
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.setValueAtTime(720, now + 0.03);
      osc.frequency.setValueAtTime(1040, now + 0.06);
      gain.gain.setValueAtTime(0.034, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else if (status === 'brn') {
      // Warm fiery sizzle
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
      gain.gain.setValueAtTime(0.042, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    } else if (status === 'frz') {
      // Crystalline freeze chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1240, now);
      osc.frequency.exponentialRampToValueAtTime(1680, now + 0.11);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    } else if (status === 'slp') {
      // Soft dreamy descending lullaby chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.13);
      gain.gain.setValueAtTime(0.042, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    } else if (status === 'cnf') {
      // Dizzy fairy infatuation / confusion warble
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.05);
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.11);
      gain.gain.setValueAtTime(0.044, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    } else {
      // Bubbly poison blip
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(490, now + 0.09);
      gain.gain.setValueAtTime(0.038, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playSleepNap(): void {
    const ctx = this.getCtx();
    this.vibrate([16, 22, 18]);
    if (!ctx) return;
    const now = ctx.currentTime;
    // Cozy descending Pokémon Sing/Yawn lullaby notes
    [659.25, 587.33, 523.25, 392.0].forEach((freq, i) => {
      scheduleSynthTone(ctx, now, {
        type: 'sine',
        startFreq: freq,
        endFreq: freq * 0.94,
        startOffset: i * 0.09,
        duration: 0.24,
        peakGain: 0.055,
      });
    });
  }

  public playArceusBeam(
    element: 'grass' | 'fire' | 'ice' | 'electric' | 'fairy' | 'normal' | 'poison' | 'dragon'
  ): void {
    const ctx = this.getCtx();
    this.vibrate([22, 14, 34]);
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1) Celestial Judgment ring chord
    [523.25, 783.99, 1046.5, 1567.98].forEach((f, idx) => {
      scheduleSynthTone(ctx, now, {
        type: idx === 3 ? 'sine' : 'triangle',
        startFreq: f,
        endFreq: f * 1.05,
        startOffset: idx * 0.022,
        duration: 0.28,
        peakGain: 0.044,
      });
    });

    // 2) Elemental laser beam signature layer
    if (element === 'fire') {
      scheduleSynthNoise(ctx, now + 0.03, {
        duration: 0.34,
        startFreq: 420,
        endFreq: 1800,
        q: 1.5,
        peakGain: 0.095,
      });
    } else if (element === 'electric') {
      [1680, 1120, 2240].forEach((f, i) => {
        scheduleSynthTone(ctx, now + 0.03 + i * 0.028, {
          type: 'sawtooth',
          startFreq: f,
          endFreq: f * 0.45,
          duration: 0.22,
          peakGain: 0.048,
        });
      });
    } else if (element === 'ice') {
      [1567.98, 2093.0, 2637.02].forEach((f, i) => {
        scheduleSynthTone(ctx, now + 0.03 + i * 0.03, {
          type: 'sine',
          startFreq: f,
          endFreq: f * 0.72,
          duration: 0.3,
          peakGain: 0.048,
        });
      });
    } else if (element === 'fairy') {
      [880, 1108.73, 1318.51, 1760].forEach((f, i) => {
        scheduleSynthTone(ctx, now + 0.03 + i * 0.035, {
          type: 'sine',
          startFreq: f,
          endFreq: f * 1.12,
          duration: 0.26,
          peakGain: 0.046,
        });
      });
    } else if (element === 'grass') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        scheduleSynthTone(ctx, now + 0.04 + i * 0.04, {
          type: 'sine',
          startFreq: f,
          endFreq: f * 1.06,
          duration: 0.28,
          peakGain: 0.05,
        });
      });
    } else if (element === 'poison') {
      [340, 520, 410].forEach((f, i) => {
        scheduleSynthTone(ctx, now + 0.03 + i * 0.04, {
          type: 'sawtooth',
          startFreq: f,
          endFreq: f * 1.45,
          duration: 0.24,
          peakGain: 0.044,
          lowpassFreq: 1300,
        });
      });
    } else if (element === 'normal') {
      [659.25, 587.33, 493.88].forEach((f, i) => {
        scheduleSynthTone(ctx, now + 0.05 + i * 0.06, {
          type: 'sine',
          startFreq: f,
          endFreq: f * 0.9,
          duration: 0.3,
          peakGain: 0.05,
        });
      });
    } else {
      // Dragon cosmic roar laser
      scheduleSynthTone(ctx, now + 0.02, {
        type: 'sawtooth',
        startFreq: 210,
        endFreq: 76,
        duration: 0.36,
        peakGain: 0.075,
        lowpassFreq: 980,
      });
    }
  }

  public playXpGem(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastXpTime > 0.45) {
      this.xpPitchStep = 0;
    } else {
      this.xpPitchStep = Math.min(10, this.xpPitchStep + 1);
    }
    this.lastXpTime = now;

    const baseFreq = 620 * Math.pow(1.06, this.xpPitchStep);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.06);

    gain.gain.setValueAtTime(0.038, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playCoin(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playHealBerry(): void {
    const ctx = this.getCtx();
    this.vibrate(14);
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playDash(): void {
    const ctx = this.getCtx();
    this.vibrate(14);
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1) Crisp GBA wind-snap pitch sweep for immediate punch on desktop & mobile speakers
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.16);
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.13, now + 0.014);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.165);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.175);

    // 2) Subtle airy harmonic shimmer
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(920, now + 0.01);
    shimmer.frequency.exponentialRampToValueAtTime(410, now + 0.13);
    shimmerGain.gain.setValueAtTime(0.065, now + 0.01);
    shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.135);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    shimmer.start(now + 0.01);
    shimmer.stop(now + 0.145);

    // 3) Punchy filtered air-whoosh noise burst
    const bufferSize = Math.floor(ctx.sampleRate * 0.17);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.14);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.16, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.165);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.175);
  }

  public playWaveClear(): void {
    const ctx = this.getCtx();
    this.vibrate([12, 18, 20]);
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.21);
    });
  }

  public playEvolution(): void {
    const ctx = this.getCtx();
    this.vibrate([22, 24, 30, 36]);
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i >= 4 ? 'sine' : 'triangle';
      const t = now + i * 0.068;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(i === notes.length - 1 ? 0.11 : 0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (i === notes.length - 1 ? 0.42 : 0.22));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  public playPlayerHurt(): void {
    const ctx = this.getCtx();
    this.vibrate(24);
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.14);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playLevelUp(): void {
    const ctx = this.getCtx();
    this.vibrate([16, 20, 24]);
    if (!ctx) return;
    const now = ctx.currentTime;
    // Cheerful Mystery Dungeon level-up fanfare
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playBossSpawn(): void {
    const ctx = this.getCtx();
    this.vibrate([40, 30, 50]);
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [196.0, 185.0, 146.83];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 640;

      const t = now + i * 0.14;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playGameOver(): void {
    const ctx = this.getCtx();
    this.vibrate([50, 40, 70]);
    if (!ctx) return;
    const now = ctx.currentTime;
    [392.0, 349.23, 311.13, 261.63].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.12;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /**
   * Plays a UI sound effect from the procedural UI SFX library with built-in anti-spam debounce and haptic sync.
   */
  public playUi(id: UiSfxId): void {
    const entry = UI_SFX_LIBRARY[id];
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prevMs = this.lastUiSfxTime.get(id) ?? -Infinity;
    if (nowMs - prevMs < entry.cooldownMs) return;
    this.lastUiSfxTime.set(id, nowMs);

    if (entry.haptic !== undefined) {
      this.vibrate(entry.haptic);
    }

    const ctx = this.getCtx();
    if (!ctx) return;
    synthesizeUiSfx(ctx, id);
  }

  public playSuperReady(): void {
    const ctx = this.getCtx();
    this.vibrate([12, 18, 22]);
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [587.33, 880, 1174.66, 1479.98];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 3 ? 'sine' : 'triangle';
      const t = now + i * 0.048;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playLeafDeflect(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(1420, now + 0.065);
    gain.gain.setValueAtTime(0.036, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playSuperCast(type: PokemonTypeId): void {
    const ctx = this.getCtx();
    this.vibrate([24, 18, 36]);
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'electric') {
      // Booming thunderclap + crackle
      const notes = [1480, 920, 460, 160];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i < 2 ? 'sawtooth' : 'square';
        const t = now + i * 0.03;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.42, t + 0.16);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    } else if (type === 'fire' || type === 'water' || type === 'grass') {
      // Filtered roar / crashing wave / swirling leaf storm noise burst + harmonic body
      const dur = type === 'water' ? 0.34 : 0.24;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      const startF = type === 'fire' ? 320 : type === 'water' ? 420 : 900;
      const endF = type === 'fire' ? 980 : type === 'water' ? 1400 : 2100;
      filter.frequency.setValueAtTime(startF, now);
      filter.frequency.exponentialRampToValueAtTime(endF, now + dur * 0.85);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur + 0.02);
    } else if (type === 'ice') {
      // Shimmering Ice Beam laser beam sweep
      [1560, 1180, 2120].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sawtooth' : 'sine';
        const t = now + i * 0.035;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.28);
        gain.gain.setValueAtTime(0.048, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    } else if (type === 'psychic' || type === 'fighting' || type === 'normal') {
      // Expanding harmonic energy blast
      const freqs =
        type === 'normal'
          ? [523.25, 783.99, 1046.5, 1567.98]
          : type === 'psychic'
            ? [440, 660, 990, 580]
            : [240, 480, 720, 960];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type === 'fighting' ? 'triangle' : 'sine';
        const t = now + i * 0.032;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.24, t + 0.2);
        gain.gain.setValueAtTime(0.058, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.27);
      });
    } else if (type === 'bug') {
      // Twin razor X-Scissor cross slash
      [0, 0.075].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + offset;
        osc.frequency.setValueAtTime(idx === 0 ? 1320 : 1640, t);
        osc.frequency.exponentialRampToValueAtTime(260, t + 0.14);
        gain.gain.setValueAtTime(0.068, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    } else if (type === 'flying') {
      // High-flying wind swoop + steel feather burst
      scheduleSynthNoise(ctx, now, {
        duration: 0.28,
        startFreq: 680,
        endFreq: 2600,
        q: 1.4,
        peakGain: 0.095,
      });
      [880, 1318.51, 1760, 2217.46].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
        const t = now + i * 0.028;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.58, t + 0.14);
        gain.gain.setValueAtTime(0.045, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    } else if (type === 'steel') {
      // Three echoing royal sword slashes
      [0, 0.12, 0.24].forEach((offset, idx) => {
        scheduleSynthTone(ctx, now, {
          type: 'sawtooth',
          startFreq: idx === 2 ? 1760 : 1240 + idx * 220,
          endFreq: 280,
          startOffset: offset,
          duration: 0.14,
          peakGain: idx === 2 ? 0.07 : 0.055,
          lowpassFreq: 2600,
        });
      });
    } else if (type === 'ground') {
      // Terrifying Intimidate roar + shockwave rumble
      scheduleSynthNoise(ctx, now, {
        duration: 0.34,
        startFreq: 520,
        endFreq: 160,
        q: 1.3,
        peakGain: 0.11,
      });
      [180, 260, 120].forEach((f, idx) => {
        scheduleSynthTone(ctx, now, {
          type: 'sawtooth',
          startFreq: f,
          endFreq: f * 0.45,
          startOffset: idx * 0.045,
          duration: 0.28,
          peakGain: 0.068,
          lowpassFreq: 780,
        });
      });
    } else {
      // Ghost / Dark / Dragon deep ominous surge
      const base = type === 'dragon' ? 140 : 175;
      [base, base * 1.5, base * 2.25].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sawtooth' : 'triangle';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 920;
        const t = now + i * 0.04;
        osc.frequency.setValueAtTime(f * 1.4, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.28);
        gain.gain.setValueAtTime(0.065, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    }
  }

  public playBombFuse(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playBombExplosion(isBig = false): void {
    const ctx = this.getCtx();
    this.vibrate(isBig ? [30, 18, 45] : 28);
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punchy low-end GBA Self-Destruct boom
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isBig ? 175 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (isBig ? 0.36 : 0.28));
    gain.gain.setValueAtTime(isBig ? 0.13 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isBig ? 0.4 : 0.31));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isBig ? 0.42 : 0.33));

    // High-voltage electric crackle tail
    const zap = ctx.createOscillator();
    const zapGain = ctx.createGain();
    zap.type = 'triangle';
    zap.frequency.setValueAtTime(isBig ? 940 : 780, now + 0.02);
    zap.frequency.exponentialRampToValueAtTime(160, now + 0.22);
    zapGain.gain.setValueAtTime(0.06, now + 0.02);
    zapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    zap.connect(zapGain);
    zapGain.connect(ctx.destination);
    zap.start(now + 0.02);
    zap.stop(now + 0.26);
  }

  public playTowerPlace(): void {
    const ctx = this.getCtx();
    this.vibrate(10);
    if (!ctx) return;
    const now = ctx.currentTime;
    scheduleSynthTone(ctx, now, {
      type: 'triangle',
      startFreq: 320,
      endFreq: 560,
      duration: 0.085,
      peakGain: 0.06,
    });
    scheduleSynthTone(ctx, now + 0.04, {
      type: 'sine',
      startFreq: 680,
      endFreq: 880,
      duration: 0.075,
      peakGain: 0.045,
    });
  }

  public playTowerUpgrade(tier: number): void {
    const ctx = this.getCtx();
    this.vibrate([12, 16, 18]);
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = tier >= 4 ? [523.25, 659.25, 783.99, 1046.5, 1318.51] : [440, 587.33, 880];
    base.forEach((f, idx) => {
      scheduleSynthTone(ctx, now, {
        type: idx === base.length - 1 ? 'sine' : 'triangle',
        startFreq: f,
        endFreq: f * 1.03,
        startOffset: idx * 0.045,
        duration: idx === base.length - 1 ? 0.22 : 0.11,
        peakGain: 0.052,
      });
    });
  }

  public playTowerSell(): void {
    const ctx = this.getCtx();
    this.vibrate(12);
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1174.66, 1567.98].forEach((f, idx) => {
      scheduleSynthTone(ctx, now, {
        type: 'sine',
        startFreq: f,
        startOffset: idx * 0.036,
        duration: 0.11,
        peakGain: 0.048,
      });
    });
  }

  public playEggHit(critical: boolean): void {
    const ctx = this.getCtx();
    this.vibrate(critical ? [32, 22, 42] : 22);
    if (!ctx) return;
    const now = ctx.currentTime;
    scheduleSynthTone(ctx, now, {
      type: 'sawtooth',
      startFreq: critical ? 240 : 195,
      endFreq: 68,
      duration: 0.18,
      peakGain: critical ? 0.095 : 0.07,
      lowpassFreq: 980,
    });
    scheduleSynthTone(ctx, now + 0.03, {
      type: 'square',
      startFreq: 520,
      endFreq: 180,
      duration: 0.12,
      peakGain: 0.045,
    });
  }

  public playTdWaveStart(isBoss: boolean): void {
    const ctx = this.getCtx();
    this.vibrate(isBoss ? [24, 20, 32] : 14);
    if (!ctx) return;
    const now = ctx.currentTime;
    const seq = isBoss ? [293.66, 369.99, 440, 587.33] : [392, 523.25, 659.25];
    seq.forEach((f, idx) => {
      scheduleSynthTone(ctx, now, {
        type: isBoss && idx === 0 ? 'sawtooth' : 'triangle',
        startFreq: f,
        startOffset: idx * 0.055,
        duration: 0.16,
        peakGain: 0.055,
        lowpassFreq: 1800,
      });
    });
  }

  public playUiConfirm(): void {
    this.playUi('shop_equip');
  }
}

export const soundEngine = new DungeonAudioEngine();
