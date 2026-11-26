// Procedural Mystery Dungeon / GBA Gen-3 inspired UI Sound Effects (SFX) library.
// Designed for zero external asset latency, crisp mobile responsiveness, and smooth gain envelopes.

export type UiSfxId =
  | 'button_click'
  | 'tab_switch'
  | 'filter_select'
  | 'toggle_on'
  | 'toggle_off'
  | 'shop_convert'
  | 'shop_purchase'
  | 'shop_shiny_unlock'
  | 'shop_equip'
  | 'reward_select'
  | 'expedition_start'
  | 'modal_open'
  | 'modal_close'
  | 'error_denied';

export interface UiSfxEntry {
  id: UiSfxId;
  cooldownMs: number;
  haptic?: number | number[];
  synthesize: (ctx: AudioContext, now: number) => void;
}

interface ToneSpec {
  type: OscillatorType;
  startFreq: number;
  endFreq?: number;
  startOffset?: number;
  duration: number;
  peakGain: number;
  attack?: number;
}

function scheduleTone(ctx: AudioContext, now: number, spec: ToneSpec): void {
  const start = now + (spec.startOffset ?? 0);
  const attack = Math.min(spec.attack ?? 0.006, spec.duration * 0.35);
  const end = start + spec.duration;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = spec.type;
  osc.frequency.setValueAtTime(spec.startFreq, start);
  if (spec.endFreq !== undefined && spec.endFreq !== spec.startFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, spec.endFreq), end);
  }

  gain.gain.setValueAtTime(0.0005, start);
  gain.gain.linearRampToValueAtTime(spec.peakGain, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0008, end);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(end + 0.015);
}

interface NoiseSpec {
  startOffset?: number;
  duration: number;
  startFreq: number;
  endFreq: number;
  q?: number;
  peakGain: number;
}

function scheduleFilteredNoise(ctx: AudioContext, now: number, spec: NoiseSpec): void {
  const start = now + (spec.startOffset ?? 0);
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * spec.duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    const env = Math.sin((i / sampleCount) * Math.PI);
    channel[i] = (Math.random() * 2 - 1) * env;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(spec.q ?? 2.4, start);
  filter.frequency.setValueAtTime(spec.startFreq, start);
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, spec.endFreq), start + spec.duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(spec.peakGain, start);
  gain.gain.exponentialRampToValueAtTime(0.0008, start + spec.duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(start);
  source.stop(start + spec.duration + 0.01);
}

export const UI_SFX_LIBRARY: Record<UiSfxId, UiSfxEntry> = {
  button_click: {
    id: 'button_click',
    cooldownMs: 32,
    haptic: 6,
    synthesize: (ctx, now) => {
      // Crisp handheld GBA menu tap
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 690,
        endFreq: 910,
        duration: 0.048,
        peakGain: 0.042,
        attack: 0.004,
      });
      scheduleTone(ctx, now, {
        type: 'sine',
        startFreq: 1380,
        endFreq: 1120,
        duration: 0.032,
        peakGain: 0.018,
        attack: 0.003,
      });
    },
  },

  tab_switch: {
    id: 'tab_switch',
    cooldownMs: 40,
    haptic: 6,
    synthesize: (ctx, now) => {
      // Soft page-turn air swish + crisp two-step parchment chime
      scheduleFilteredNoise(ctx, now, {
        duration: 0.065,
        startFreq: 900,
        endFreq: 2100,
        q: 2.2,
        peakGain: 0.022,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 480,
        endFreq: 640,
        duration: 0.055,
        peakGain: 0.036,
      });
      scheduleTone(ctx, now, {
        type: 'sine',
        startFreq: 740,
        endFreq: 880,
        startOffset: 0.034,
        duration: 0.065,
        peakGain: 0.032,
      });
    },
  },

  filter_select: {
    id: 'filter_select',
    cooldownMs: 30,
    haptic: 5,
    synthesize: (ctx, now) => {
      // Light crystalline pip for GBA Type plates & starter selector
      scheduleTone(ctx, now, {
        type: 'sine',
        startFreq: 784,
        endFreq: 1046.5,
        duration: 0.052,
        peakGain: 0.036,
        attack: 0.004,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 1568,
        endFreq: 1568,
        startOffset: 0.015,
        duration: 0.042,
        peakGain: 0.016,
      });
    },
  },

  toggle_on: {
    id: 'toggle_on',
    cooldownMs: 40,
    haptic: 8,
    synthesize: (ctx, now) => {
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 523.25,
        endFreq: 587.33,
        duration: 0.05,
        peakGain: 0.042,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 783.99,
        endFreq: 987.77,
        startOffset: 0.04,
        duration: 0.085,
        peakGain: 0.045,
      });
    },
  },

  toggle_off: {
    id: 'toggle_off',
    cooldownMs: 40,
    haptic: 6,
    synthesize: (ctx, now) => {
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 587.33,
        endFreq: 493.88,
        duration: 0.05,
        peakGain: 0.04,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 440,
        endFreq: 349.23,
        startOffset: 0.04,
        duration: 0.075,
        peakGain: 0.038,
      });
    },
  },

  shop_convert: {
    id: 'shop_convert',
    cooldownMs: 60,
    haptic: [10, 16, 12],
    synthesize: (ctx, now) => {
      // Cascading golden coin minting arpeggio
      const notes = [783.99, 987.77, 1174.66, 1567.98];
      notes.forEach((freq, idx) => {
        scheduleTone(ctx, now, {
          type: idx === notes.length - 1 ? 'sine' : 'triangle',
          startFreq: freq,
          endFreq: freq * 1.03,
          startOffset: idx * 0.042,
          duration: idx === notes.length - 1 ? 0.18 : 0.1,
          peakGain: idx === notes.length - 1 ? 0.055 : 0.045,
        });
      });
    },
  },

  shop_purchase: {
    id: 'shop_purchase',
    cooldownMs: 70,
    haptic: [12, 18, 16],
    synthesize: (ctx, now) => {
      // Classic Guild/Kecleon Shop purchase confirmation fanfare
      const melody = [587.33, 783.99, 1046.5, 1318.51];
      melody.forEach((freq, idx) => {
        const offset = idx * 0.052;
        const dur = idx === melody.length - 1 ? 0.24 : 0.11;
        scheduleTone(ctx, now, {
          type: 'triangle',
          startFreq: freq,
          startOffset: offset,
          duration: dur,
          peakGain: 0.055,
        });
        if (idx === melody.length - 1) {
          scheduleTone(ctx, now, {
            type: 'sine',
            startFreq: 783.99,
            startOffset: offset,
            duration: dur,
            peakGain: 0.032,
          });
        }
      });
    },
  },

  shop_shiny_unlock: {
    id: 'shop_shiny_unlock',
    cooldownMs: 90,
    haptic: [12, 16, 16, 22],
    synthesize: (ctx, now) => {
      // Iconic Gen-3 Shiny sparkling celesta cascade
      const sparkles = [1046.5, 1318.51, 1567.98, 2093.0, 2637.02];
      sparkles.forEach((freq, idx) => {
        const offset = idx * 0.048;
        scheduleTone(ctx, now, {
          type: 'sine',
          startFreq: freq,
          endFreq: freq * 1.015,
          startOffset: offset,
          duration: idx === sparkles.length - 1 ? 0.3 : 0.15,
          peakGain: 0.046,
          attack: 0.004,
        });
        scheduleTone(ctx, now, {
          type: 'triangle',
          startFreq: freq * 0.5,
          startOffset: offset,
          duration: 0.12,
          peakGain: 0.024,
        });
      });
    },
  },

  shop_equip: {
    id: 'shop_equip',
    cooldownMs: 45,
    haptic: 9,
    synthesize: (ctx, now) => {
      // Crisp two-tone confirm chime
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 587.33,
        duration: 0.085,
        peakGain: 0.048,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 880.0,
        startOffset: 0.044,
        duration: 0.13,
        peakGain: 0.052,
      });
    },
  },

  reward_select: {
    id: 'reward_select',
    cooldownMs: 60,
    haptic: [10, 14, 16],
    synthesize: (ctx, now) => {
      // Empowered TM / Boss attribute pickup chime
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        scheduleTone(ctx, now, {
          type: 'triangle',
          startFreq: freq,
          startOffset: idx * 0.04,
          duration: idx === notes.length - 1 ? 0.2 : 0.1,
          peakGain: 0.05,
        });
      });
    },
  },

  expedition_start: {
    id: 'expedition_start',
    cooldownMs: 100,
    haptic: [14, 20, 24],
    synthesize: (ctx, now) => {
      // Heroic dungeon entry chord
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        scheduleTone(ctx, now, {
          type: idx === 0 ? 'triangle' : 'sine',
          startFreq: freq,
          endFreq: freq * 1.02,
          startOffset: idx * 0.048,
          duration: idx === notes.length - 1 ? 0.26 : 0.14,
          peakGain: idx === notes.length - 1 ? 0.062 : 0.048,
        });
      });
    },
  },

  modal_open: {
    id: 'modal_open',
    cooldownMs: 50,
    haptic: 8,
    synthesize: (ctx, now) => {
      scheduleTone(ctx, now, {
        type: 'sine',
        startFreq: 392,
        endFreq: 440,
        duration: 0.065,
        peakGain: 0.042,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 587.33,
        endFreq: 659.25,
        startOffset: 0.045,
        duration: 0.11,
        peakGain: 0.044,
      });
    },
  },

  modal_close: {
    id: 'modal_close',
    cooldownMs: 50,
    haptic: 6,
    synthesize: (ctx, now) => {
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 523.25,
        endFreq: 440,
        duration: 0.06,
        peakGain: 0.04,
      });
      scheduleTone(ctx, now, {
        type: 'sine',
        startFreq: 392,
        endFreq: 329.63,
        startOffset: 0.042,
        duration: 0.095,
        peakGain: 0.038,
      });
    },
  },

  error_denied: {
    id: 'error_denied',
    cooldownMs: 70,
    haptic: [16, 22, 16],
    synthesize: (ctx, now) => {
      // Gentle muted double-buzz for denied or invalid actions
      scheduleTone(ctx, now, {
        type: 'triangle',
        startFreq: 215,
        endFreq: 185,
        duration: 0.075,
        peakGain: 0.05,
      });
      scheduleTone(ctx, now, {
        type: 'sawtooth',
        startFreq: 175,
        endFreq: 145,
        startOffset: 0.068,
        duration: 0.095,
        peakGain: 0.032,
      });
    },
  },
};

export function synthesizeUiSfx(ctx: AudioContext, id: UiSfxId): void {
  const entry = UI_SFX_LIBRARY[id];
  entry.synthesize(ctx, ctx.currentTime);
}
