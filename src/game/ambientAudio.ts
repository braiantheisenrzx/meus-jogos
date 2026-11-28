// Offline procedural Web Audio ambient soundscape system driven by current HUD zone

export type AmbientBiomeId =
  | 'forest'
  | 'meadow'
  | 'dungeon_wind'
  | 'haunted'
  | 'ocean'
  | 'glacial'
  | 'volcanic'
  | 'storm'
  | 'astral';

interface AmbientBiomeSpec {
  masterGain: number;
  noiseKind: 'pink' | 'brown';
  primaryFilterType: BiquadFilterType;
  primaryFreq: number;
  primaryQ: number;
  primaryLfoRate: number;
  primaryLfoDepth: number;
  primaryGain: number;
  secondaryFilterType?: BiquadFilterType;
  secondaryFreq?: number;
  secondaryQ?: number;
  secondaryGain?: number;
  droneFreqs?: number[];
  droneWave?: OscillatorType;
  droneLowpass?: number;
  droneGain?: number;
  droneLfoRate?: number;
  detailMinMs: number;
  detailMaxMs: number;
}

const BIOME_SPECS: Record<AmbientBiomeId, AmbientBiomeSpec> = {
  forest: {
    masterGain: 0.046,
    noiseKind: 'pink',
    primaryFilterType: 'bandpass',
    primaryFreq: 540,
    primaryQ: 1.5,
    primaryLfoRate: 0.14,
    primaryLfoDepth: 210,
    primaryGain: 0.65,
    secondaryFilterType: 'bandpass',
    secondaryFreq: 1680,
    secondaryQ: 1.8,
    secondaryGain: 0.16,
    detailMinMs: 2400,
    detailMaxMs: 5600,
  },
  meadow: {
    masterGain: 0.04,
    noiseKind: 'pink',
    primaryFilterType: 'bandpass',
    primaryFreq: 460,
    primaryQ: 1.35,
    primaryLfoRate: 0.16,
    primaryLfoDepth: 185,
    primaryGain: 0.62,
    secondaryFilterType: 'lowpass',
    secondaryFreq: 210,
    secondaryQ: 0.7,
    secondaryGain: 0.24,
    detailMinMs: 3200,
    detailMaxMs: 6800,
  },
  dungeon_wind: {
    masterGain: 0.052,
    noiseKind: 'brown',
    primaryFilterType: 'bandpass',
    primaryFreq: 320,
    primaryQ: 3.1,
    primaryLfoRate: 0.11,
    primaryLfoDepth: 150,
    primaryGain: 0.78,
    secondaryFilterType: 'lowpass',
    secondaryFreq: 155,
    secondaryQ: 0.8,
    secondaryGain: 0.45,
    detailMinMs: 3400,
    detailMaxMs: 7400,
  },
  haunted: {
    masterGain: 0.048,
    noiseKind: 'brown',
    primaryFilterType: 'bandpass',
    primaryFreq: 275,
    primaryQ: 2.8,
    primaryLfoRate: 0.09,
    primaryLfoDepth: 115,
    primaryGain: 0.62,
    secondaryFilterType: 'bandpass',
    secondaryFreq: 860,
    secondaryQ: 3.4,
    secondaryGain: 0.14,
    droneFreqs: [110, 155.56],
    droneWave: 'sine',
    droneLowpass: 360,
    droneGain: 0.11,
    droneLfoRate: 0.13,
    detailMinMs: 2800,
    detailMaxMs: 6200,
  },
  ocean: {
    masterGain: 0.048,
    noiseKind: 'pink',
    primaryFilterType: 'lowpass',
    primaryFreq: 420,
    primaryQ: 0.9,
    primaryLfoRate: 0.13,
    primaryLfoDepth: 230,
    primaryGain: 0.72,
    secondaryFilterType: 'bandpass',
    secondaryFreq: 1120,
    secondaryQ: 1.2,
    secondaryGain: 0.15,
    detailMinMs: 2600,
    detailMaxMs: 5800,
  },
  glacial: {
    masterGain: 0.044,
    noiseKind: 'pink',
    primaryFilterType: 'bandpass',
    primaryFreq: 980,
    primaryQ: 4.1,
    primaryLfoRate: 0.15,
    primaryLfoDepth: 340,
    primaryGain: 0.56,
    secondaryFilterType: 'bandpass',
    secondaryFreq: 380,
    secondaryQ: 2.2,
    secondaryGain: 0.34,
    droneFreqs: [293.66, 440],
    droneWave: 'sine',
    droneLowpass: 850,
    droneGain: 0.055,
    droneLfoRate: 0.1,
    detailMinMs: 3000,
    detailMaxMs: 6500,
  },
  volcanic: {
    masterGain: 0.052,
    noiseKind: 'brown',
    primaryFilterType: 'lowpass',
    primaryFreq: 135,
    primaryQ: 1.1,
    primaryLfoRate: 0.12,
    primaryLfoDepth: 48,
    primaryGain: 0.88,
    secondaryFilterType: 'bandpass',
    secondaryFreq: 390,
    secondaryQ: 2.1,
    secondaryGain: 0.28,
    detailMinMs: 1600,
    detailMaxMs: 3900,
  },
  storm: {
    masterGain: 0.048,
    noiseKind: 'brown',
    primaryFilterType: 'bandpass',
    primaryFreq: 340,
    primaryQ: 2.0,
    primaryLfoRate: 0.18,
    primaryLfoDepth: 165,
    primaryGain: 0.66,
    secondaryFilterType: 'lowpass',
    secondaryFreq: 180,
    secondaryQ: 0.85,
    secondaryGain: 0.38,
    droneFreqs: [60, 120.4],
    droneWave: 'triangle',
    droneLowpass: 240,
    droneGain: 0.085,
    droneLfoRate: 0.22,
    detailMinMs: 2500,
    detailMaxMs: 5600,
  },
  astral: {
    masterGain: 0.045,
    noiseKind: 'pink',
    primaryFilterType: 'bandpass',
    primaryFreq: 450,
    primaryQ: 2.4,
    primaryLfoRate: 0.095,
    primaryLfoDepth: 160,
    primaryGain: 0.44,
    secondaryFilterType: 'lowpass',
    secondaryFreq: 160,
    secondaryQ: 0.7,
    secondaryGain: 0.25,
    droneFreqs: [146.83, 220, 293.66],
    droneWave: 'sine',
    droneLowpass: 680,
    droneGain: 0.11,
    droneLfoRate: 0.08,
    detailMinMs: 2800,
    detailMaxMs: 6200,
  },
};

function normalizeZoneText(zoneName: string): string {
  return zoneName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function classifyZoneAmbientBiome(zoneName: string): AmbientBiomeId {
  const z = normalizeZoneText(zoneName);
  if (!z) return 'forest';

  // Volcanic / magma / forge / crimson abyss
  if (
    z.includes('vulcan') ||
    z.includes('cratera') ||
    z.includes('forja') ||
    z.includes('carmesim') ||
    z.includes('magma') ||
    z.includes('lava')
  ) {
    return 'volcanic';
  }

  // Glacial / ice / snow
  if (z.includes('geleira') || z.includes('gelo') || z.includes('frost') || z.includes('glac')) {
    return 'glacial';
  }

  // Ocean / coral coast / submerged abyss
  if (
    z.includes('costa') ||
    z.includes('coral') ||
    z.includes('submers') ||
    z.includes('oceano') ||
    z.includes('mar ')
  ) {
    return 'ocean';
  }

  // Electric / storm / power plant
  if (
    z.includes('trovej') ||
    z.includes('usina') ||
    z.includes('tempest') ||
    z.includes('raio') ||
    z.includes('storm')
  ) {
    return 'storm';
  }

  // Haunted / swamp / toxic / eclipse
  if (
    z.includes('assombrad') ||
    z.includes('pantan') ||
    z.includes('brumas') ||
    z.includes('toxic') ||
    z.includes('eclipse') ||
    z.includes('fantasm')
  ) {
    return 'haunted';
  }

  // Astral / cosmic / paradox / psychic / infinite throne / eternal sanctuary
  if (
    z.includes('astral') ||
    z.includes('paradox') ||
    z.includes('eterno') ||
    z.includes('ultrac') ||
    z.includes('cosmic') ||
    z.includes('dimensao') ||
    z.includes('psiquic') ||
    z.includes('cidadela') ||
    z.includes('trono') ||
    z.includes('infinito')
  ) {
    return 'astral';
  }

  // Dungeon wind / ruins / tower / cave / desert / peaks / dragon valley
  if (
    z.includes('ruina') ||
    z.includes('torre') ||
    z.includes('caverna') ||
    z.includes('deserto') ||
    z.includes('dunas') ||
    z.includes('pico') ||
    z.includes('nuvens') ||
    z.includes('vale') ||
    z.includes('drag') ||
    z.includes('masmorra') ||
    z.includes('abismo')
  ) {
    return 'dungeon_wind';
  }

  // Open arenas / Tower Defense
  if (z.includes('arena') || z.includes('pvp') || z.includes('defesa') || z.includes('onda ')) {
    return 'meadow';
  }

  // Forests / woods / trails / jungle / mushroom garden (default)
  if (
    z.includes('bosque') ||
    z.includes('selva') ||
    z.includes('trilha') ||
    z.includes('jardim') ||
    z.includes('floresta') ||
    z.includes('cogumelo')
  ) {
    return 'forest';
  }

  return 'forest';
}

interface ActiveBiomeLayer {
  biome: AmbientBiomeId;
  layerGain: GainNode;
  stopAll: () => void;
  cleanupTimer: number | null;
}

export class AmbientSoundscapeController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;

  private activeLayer: ActiveBiomeLayer | null = null;
  private fadingLayers = new Set<ActiveBiomeLayer>();
  private detailTimeout: number | null = null;

  private soundEnabled = true;
  private desiredActive = false;
  private desiredDucked = false;
  private desiredZoneName: string | null = null;
  private pageHidden = false;
  private visibilityBound = false;

  private readonly handleVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    this.pageHidden = document.hidden;
    this.refreshTargetGain(0.18);
    if (this.pageHidden) {
      this.clearDetailTimer();
    } else if (this.canEmitDetails()) {
      this.scheduleNextDetail();
    }
  };

  private ensureVisibilityListener(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.pageHidden = document.hidden;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityBound = true;
  }

  public setSoundEnabled(enabled: boolean, ctx: AudioContext | null): void {
    this.soundEnabled = enabled;
    if (!enabled) {
      this.stopImmediately(0.12);
      return;
    }
    if (ctx && this.desiredActive && this.desiredZoneName) {
      this.sync(ctx);
    }
  }

  public setZoneState(
    ctx: AudioContext | null,
    zoneName: string | null,
    opts: { active: boolean; ducked?: boolean }
  ): void {
    this.ensureVisibilityListener();
    this.desiredZoneName = zoneName;
    this.desiredActive = opts.active && Boolean(zoneName);
    this.desiredDucked = Boolean(opts.ducked);

    if (!this.soundEnabled || !this.desiredActive) {
      this.stopImmediately(0.35);
      return;
    }
    if (ctx) {
      this.sync(ctx);
    }
  }

  public notifyContextReady(ctx: AudioContext): void {
    if (!this.soundEnabled || !this.desiredActive || !this.desiredZoneName) return;
    if (this.ctx === ctx && this.activeLayer !== null) {
      if (this.canEmitDetails() && this.detailTimeout === null) {
        this.scheduleNextDetail();
      }
      return;
    }
    this.sync(ctx);
  }

  private ensureMasterAndBuffers(ctx: AudioContext): boolean {
    if (this.ctx !== ctx) {
      this.teardownAllSync();
      this.ctx = ctx;
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.masterGain.connect(ctx.destination);
      this.pinkNoiseBuffer = this.createLoopingNoiseBuffer(ctx, 'pink', 5.0);
      this.brownNoiseBuffer = this.createLoopingNoiseBuffer(ctx, 'brown', 5.0);
    }
    return Boolean(this.masterGain && this.pinkNoiseBuffer && this.brownNoiseBuffer);
  }

  private createLoopingNoiseBuffer(
    ctx: AudioContext,
    kind: 'pink' | 'brown',
    durationSec: number
  ): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === 'pink') {
      // Paul Kellet's pink noise filter approximation
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.024 * white) / 1.024;
        data[i] = Math.max(-1, Math.min(1, lastOut * 3.1));
      }
    }

    // Seamless loop boundary crossfade over last/first 8% of buffer
    const fadeLen = Math.min(Math.floor(length * 0.08), 8192);
    for (let i = 0; i < fadeLen; i++) {
      const t = i / fadeLen;
      const tailIdx = length - fadeLen + i;
      data[i] = data[i] * t + data[tailIdx] * (1 - t);
    }

    return buffer;
  }

  private sync(ctx: AudioContext): void {
    if (!this.soundEnabled || !this.desiredActive || !this.desiredZoneName) {
      this.stopImmediately(0.25);
      return;
    }
    if (!this.ensureMasterAndBuffers(ctx)) return;

    const targetBiome = classifyZoneAmbientBiome(this.desiredZoneName);
    if (!this.activeLayer || this.activeLayer.biome !== targetBiome) {
      this.crossfadeToBiome(ctx, targetBiome);
    }
    this.refreshTargetGain(0.45);
    if (this.canEmitDetails() && this.detailTimeout === null) {
      this.scheduleNextDetail();
    }
  }

  private getTargetMasterGain(): number {
    if (!this.soundEnabled || !this.desiredActive || this.pageHidden || !this.activeLayer) {
      return 0.0001;
    }
    const base = BIOME_SPECS[this.activeLayer.biome].masterGain;
    return this.desiredDucked ? base * 0.42 : base;
  }

  private refreshTargetGain(rampSec: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.getTargetMasterGain();
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + Math.max(0.05, rampSec));
    } catch {
      // Ignore Web Audio scheduling edge cases
    }
  }

  private crossfadeToBiome(ctx: AudioContext, biome: AmbientBiomeId): void {
    if (!this.masterGain) return;
    const now = ctx.currentTime;
    const fadeSec = 0.85;

    if (this.activeLayer) {
      this.fadeOutAndDisposeLayer(ctx, this.activeLayer, fadeSec);
      this.activeLayer = null;
    }

    const nextLayer = this.createBiomeLayer(ctx, biome);
    if (!nextLayer) return;

    nextLayer.layerGain.gain.setValueAtTime(0.0001, now);
    nextLayer.layerGain.gain.linearRampToValueAtTime(1.0, now + fadeSec);
    nextLayer.layerGain.connect(this.masterGain);
    this.activeLayer = nextLayer;

    this.clearDetailTimer();
    if (this.canEmitDetails()) {
      this.scheduleNextDetail();
    }
  }

  private createBiomeLayer(ctx: AudioContext, biome: AmbientBiomeId): ActiveBiomeLayer | null {
    const spec = BIOME_SPECS[biome];
    const buffer = spec.noiseKind === 'pink' ? this.pinkNoiseBuffer : this.brownNoiseBuffer;
    if (!buffer) return null;

    const now = ctx.currentTime;
    const layerGain = ctx.createGain();
    const stoppables: Array<AudioScheduledSourceNode> = [];
    const nodesToDisconnect: AudioNode[] = [layerGain];

    // Primary modulated noise bed
    const primarySrc = ctx.createBufferSource();
    primarySrc.buffer = buffer;
    primarySrc.loop = true;

    const primaryFilter = ctx.createBiquadFilter();
    primaryFilter.type = spec.primaryFilterType;
    primaryFilter.frequency.setValueAtTime(spec.primaryFreq, now);
    primaryFilter.Q.setValueAtTime(spec.primaryQ, now);

    const primaryGain = ctx.createGain();
    primaryGain.gain.setValueAtTime(spec.primaryGain, now);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(spec.primaryLfoRate, now);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.setValueAtTime(spec.primaryLfoDepth, now);

    lfo.connect(lfoDepth);
    lfoDepth.connect(primaryFilter.frequency);

    primarySrc.connect(primaryFilter);
    primaryFilter.connect(primaryGain);
    primaryGain.connect(layerGain);

    primarySrc.start(now, Math.random() * 2.5);
    lfo.start(now);
    stoppables.push(primarySrc, lfo);
    nodesToDisconnect.push(primarySrc, primaryFilter, primaryGain, lfo, lfoDepth);

    // Secondary texture noise layer (e.g., upper leaf rustle or deep cavern draft)
    if (spec.secondaryFilterType && spec.secondaryFreq && spec.secondaryGain) {
      const secSrc = ctx.createBufferSource();
      secSrc.buffer = buffer;
      secSrc.loop = true;

      const secFilter = ctx.createBiquadFilter();
      secFilter.type = spec.secondaryFilterType;
      secFilter.frequency.setValueAtTime(spec.secondaryFreq, now);
      secFilter.Q.setValueAtTime(spec.secondaryQ ?? 1.0, now);

      const secGain = ctx.createGain();
      secGain.gain.setValueAtTime(spec.secondaryGain, now);

      secSrc.connect(secFilter);
      secFilter.connect(secGain);
      secGain.connect(layerGain);

      secSrc.start(now, Math.random() * 2.5);
      stoppables.push(secSrc);
      nodesToDisconnect.push(secSrc, secFilter, secGain);
    }

    // Optional soft harmonic drone pad (Astral / Haunted / Storm / Glacial)
    if (spec.droneFreqs && spec.droneFreqs.length > 0 && spec.droneGain) {
      const droneBus = ctx.createGain();
      droneBus.gain.setValueAtTime(spec.droneGain, now);

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.setValueAtTime(spec.droneLowpass ?? 600, now);

      droneFilter.connect(droneBus);
      droneBus.connect(layerGain);
      nodesToDisconnect.push(droneBus, droneFilter);

      if (spec.droneLfoRate) {
        const droneLfo = ctx.createOscillator();
        droneLfo.type = 'sine';
        droneLfo.frequency.setValueAtTime(spec.droneLfoRate, now);
        const droneLfoGain = ctx.createGain();
        droneLfoGain.gain.setValueAtTime(spec.droneGain * 0.35, now);
        droneLfo.connect(droneLfoGain);
        droneLfoGain.connect(droneBus.gain);
        droneLfo.start(now);
        stoppables.push(droneLfo);
        nodesToDisconnect.push(droneLfo, droneLfoGain);
      }

      const perOscGain = 1 / spec.droneFreqs.length;
      spec.droneFreqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = spec.droneWave ?? 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((idx - 0.5) * 4.5, now);

        const oscGain = ctx.createGain();
        oscGain.gain.setValueAtTime(perOscGain, now);

        osc.connect(oscGain);
        oscGain.connect(droneFilter);
        osc.start(now);
        stoppables.push(osc);
        nodesToDisconnect.push(osc, oscGain);
      });
    }

    let disposed = false;
    const stopAll = () => {
      if (disposed) return;
      disposed = true;
      for (const s of stoppables) {
        try {
          s.stop();
        } catch {
          // Already stopped
        }
      }
      for (const n of nodesToDisconnect) {
        try {
          n.disconnect();
        } catch {
          // Ignore
        }
      }
    };

    return {
      biome,
      layerGain,
      stopAll,
      cleanupTimer: null,
    };
  }

  private fadeOutAndDisposeLayer(
    ctx: AudioContext,
    layer: ActiveBiomeLayer,
    fadeSec: number
  ): void {
    const now = ctx.currentTime;
    try {
      layer.layerGain.gain.cancelScheduledValues(now);
      layer.layerGain.gain.setValueAtTime(Math.max(0.0001, layer.layerGain.gain.value), now);
      layer.layerGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // Ignore
    }

    this.fadingLayers.add(layer);
    if (typeof window !== 'undefined') {
      layer.cleanupTimer = window.setTimeout(() => {
        layer.cleanupTimer = null;
        this.fadingLayers.delete(layer);
        layer.stopAll();
      }, Math.ceil((fadeSec + 0.08) * 1000));
    } else {
      this.fadingLayers.delete(layer);
      layer.stopAll();
    }
  }

  private stopImmediately(fadeSec: number): void {
    this.clearDetailTimer();
    if (!this.ctx) {
      this.teardownAllSync();
      return;
    }
    this.refreshTargetGain(fadeSec);
    if (this.activeLayer) {
      this.fadeOutAndDisposeLayer(this.ctx, this.activeLayer, fadeSec);
      this.activeLayer = null;
    }
  }

  private teardownAllSync(): void {
    this.clearDetailTimer();
    if (this.activeLayer) {
      if (this.activeLayer.cleanupTimer !== null) {
        clearTimeout(this.activeLayer.cleanupTimer);
      }
      this.activeLayer.stopAll();
      this.activeLayer = null;
    }
    for (const layer of this.fadingLayers) {
      if (layer.cleanupTimer !== null) {
        clearTimeout(layer.cleanupTimer);
      }
      layer.stopAll();
    }
    this.fadingLayers.clear();
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
      this.masterGain = null;
    }
  }

  private canEmitDetails(): boolean {
    return Boolean(
      this.soundEnabled &&
        this.desiredActive &&
        !this.pageHidden &&
        this.ctx &&
        this.masterGain &&
        this.activeLayer &&
        this.ctx.state === 'running'
    );
  }

  private clearDetailTimer(): void {
    if (this.detailTimeout !== null) {
      clearTimeout(this.detailTimeout);
      this.detailTimeout = null;
    }
  }

  private scheduleNextDetail(): void {
    this.clearDetailTimer();
    if (typeof window === 'undefined' || !this.activeLayer) return;
    const spec = BIOME_SPECS[this.activeLayer.biome];
    const delay =
      spec.detailMinMs + Math.random() * Math.max(400, spec.detailMaxMs - spec.detailMinMs);
    this.detailTimeout = window.setTimeout(() => {
      this.detailTimeout = null;
      if (!this.canEmitDetails() || !this.ctx || !this.masterGain || !this.activeLayer) return;
      this.triggerBiomeMicroDetail(this.ctx, this.masterGain, this.activeLayer.biome);
      this.scheduleNextDetail();
    }, delay);
  }

  private triggerBiomeMicroDetail(
    ctx: AudioContext,
    dest: AudioNode,
    biome: AmbientBiomeId
  ): void {
    const now = ctx.currentTime;

    if (biome === 'forest' || biome === 'meadow') {
      // Soft distant woodland bird chirp or gentle breeze rustle
      if (Math.random() < (biome === 'forest' ? 0.68 : 0.48)) {
        const base = 1580 + Math.random() * 680;
        const notes = Math.random() < 0.55 ? 2 : 1;
        for (let i = 0; i < notes; i++) {
          const t0 = now + i * (0.11 + Math.random() * 0.05);
          const dur = 0.08 + Math.random() * 0.05;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base * (i === 0 ? 1 : 1.16), t0);
          osc.frequency.exponentialRampToValueAtTime(base * (i === 0 ? 1.24 : 0.94), t0 + dur);
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(0.14, t0 + dur * 0.25);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(t0);
          osc.stop(t0 + dur + 0.02);
        }
      } else {
        this.playFilteredNoisePuff(ctx, dest, now, 1350 + Math.random() * 500, 1.8, 0.55, 0.16);
      }
      return;
    }

    if (biome === 'dungeon_wind') {
      if (Math.random() < 0.52) {
        // Hollow dungeon wind gust
        this.playFilteredNoisePuff(ctx, dest, now, 280 + Math.random() * 190, 5.2, 1.35, 0.32);
      } else {
        // Subtle echoing cave water drop
        const f = 920 + Math.random() * 420;
        [0, 0.24].forEach((offset, idx) => {
          const t0 = now + offset;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f * 0.86, t0);
          osc.frequency.exponentialRampToValueAtTime(f * 1.35, t0 + 0.065);
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.055, t0 + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(t0);
          osc.stop(t0 + 0.13);
        });
      }
      return;
    }

    if (biome === 'haunted') {
      // Soft nocturnal swamp cricket trill or misty sigh
      if (Math.random() < 0.55) {
        const freq = 2650 + Math.random() * 480;
        for (let i = 0; i < 3; i++) {
          const t0 = now + i * 0.065;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0);
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(0.085, t0 + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.048);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(t0);
          osc.stop(t0 + 0.06);
        }
      } else {
        this.playFilteredNoisePuff(ctx, dest, now, 520 + Math.random() * 220, 4.5, 1.1, 0.2);
      }
      return;
    }

    if (biome === 'ocean') {
      // Soft water bubble pop or foam wash
      if (Math.random() < 0.55) {
        const f = 320 + Math.random() * 240;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 2.1, now + 0.085);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.11);
      } else {
        this.playFilteredNoisePuff(ctx, dest, now, 720 + Math.random() * 340, 1.1, 1.2, 0.22);
      }
      return;
    }

    if (biome === 'glacial') {
      // Delicate crystalline frost chime
      const scale = [1046.5, 1174.66, 1318.51, 1567.98, 1760];
      const f = scale[Math.floor(Math.random() * scale.length)];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.9);
      return;
    }

    if (biome === 'volcanic') {
      // Crisp ember crackle or muted subterranean rumble
      if (Math.random() < 0.72) {
        this.playFilteredNoisePuff(ctx, dest, now, 2200 + Math.random() * 1400, 3.2, 0.055, 0.24);
      } else {
        this.playFilteredNoisePuff(ctx, dest, now, 95 + Math.random() * 35, 1.4, 1.15, 0.34);
      }
      return;
    }

    if (biome === 'storm') {
      // Distant muted thunder roll or brief static spark
      if (Math.random() < 0.55) {
        this.playFilteredNoisePuff(ctx, dest, now, 110 + Math.random() * 55, 1.2, 1.45, 0.38);
      } else {
        this.playFilteredNoisePuff(ctx, dest, now, 2800 + Math.random() * 1200, 4.0, 0.06, 0.16);
      }
      return;
    }

    // Astral / cosmic celestial shimmer note
    const notes = [587.33, 659.25, 880, 1174.66, 1318.51];
    const f = notes[Math.floor(Math.random() * notes.length)];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.008, now + 1.1);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 1.3);
  }

  private playFilteredNoisePuff(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    centerFreq: number,
    q: number,
    duration: number,
    peakGain: number
  ): void {
    const buffer = this.pinkNoiseBuffer ?? this.brownNoiseBuffer;
    if (!buffer) return;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.max(55, centerFreq), now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + duration * 0.38);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now, Math.random() * 2.5);
    src.stop(now + duration + 0.03);
  }
}
