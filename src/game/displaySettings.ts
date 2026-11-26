export type ScreenRotationMode = 'auto' | '0' | '90' | '180' | '270';
export type StageRotationAngle = 0 | 90 | 180 | 270;

export interface DisplaySettings {
  /** Camera / playfield zoom factor (0.75 to 1.30, default 1.00) */
  screenZoom: number;
  /** Screen rotation preference ('auto' rotates mobile portrait to 90°) */
  rotation: ScreenRotationMode;
  /** In-game HUD & virtual joystick opacity (0.35 to 1.00, default 1.00) */
  hudOpacity: number;
  /** Reduce Pokémon sprite animations, shadows & extra VFX for better performance */
  reducePokemonMotion: boolean;
}

export const MIN_SCREEN_ZOOM = 0.75;
export const MAX_SCREEN_ZOOM = 1.3;
export const SCREEN_ZOOM_STEP = 0.05;

export const MIN_HUD_OPACITY = 0.35;
export const MAX_HUD_OPACITY = 1.0;
export const HUD_OPACITY_STEP = 0.05;

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  screenZoom: 1,
  rotation: 'auto',
  hudOpacity: 1,
  reducePokemonMotion: false,
};

const STORAGE_KEY = 'masmorra_display_settings_v1';

const VALID_ROTATIONS: ReadonlySet<string> = new Set([
  'auto',
  '0',
  '90',
  '180',
  '270',
]);

export function clampScreenZoom(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_DISPLAY_SETTINGS.screenZoom;
  const clamped = Math.max(MIN_SCREEN_ZOOM, Math.min(MAX_SCREEN_ZOOM, value));
  return Math.round(clamped * 100) / 100;
}

export function clampHudOpacity(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_DISPLAY_SETTINGS.hudOpacity;
  const clamped = Math.max(MIN_HUD_OPACITY, Math.min(MAX_HUD_OPACITY, value));
  return Math.round(clamped * 100) / 100;
}

export function loadDisplaySettings(): DisplaySettings {
  if (typeof window === 'undefined') return { ...DEFAULT_DISPLAY_SETTINGS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DISPLAY_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<DisplaySettings>;
    const rotation: ScreenRotationMode =
      typeof parsed.rotation === 'string' && VALID_ROTATIONS.has(parsed.rotation)
        ? (parsed.rotation as ScreenRotationMode)
        : DEFAULT_DISPLAY_SETTINGS.rotation;
    return {
      screenZoom: clampScreenZoom(
        typeof parsed.screenZoom === 'number'
          ? parsed.screenZoom
          : DEFAULT_DISPLAY_SETTINGS.screenZoom
      ),
      rotation,
      hudOpacity: clampHudOpacity(
        typeof parsed.hudOpacity === 'number'
          ? parsed.hudOpacity
          : DEFAULT_DISPLAY_SETTINGS.hudOpacity
      ),
      reducePokemonMotion:
        typeof parsed.reducePokemonMotion === 'boolean'
          ? parsed.reducePokemonMotion
          : DEFAULT_DISPLAY_SETTINGS.reducePokemonMotion,
    };
  } catch {
    return { ...DEFAULT_DISPLAY_SETTINGS };
  }
}

export function saveDisplaySettings(settings: DisplaySettings): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitized: DisplaySettings = {
      screenZoom: clampScreenZoom(settings.screenZoom),
      rotation: VALID_ROTATIONS.has(settings.rotation)
        ? settings.rotation
        : DEFAULT_DISPLAY_SETTINGS.rotation,
      hudOpacity: clampHudOpacity(settings.hudOpacity),
      reducePokemonMotion: Boolean(settings.reducePokemonMotion),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function resolveStageRotation(
  mode: ScreenRotationMode,
  isMobilePortrait: boolean
): StageRotationAngle {
  if (mode === 'auto') {
    return isMobilePortrait ? 90 : 0;
  }
  if (mode === '90') return 90;
  if (mode === '180') return 180;
  if (mode === '270') return 270;
  return 0;
}
