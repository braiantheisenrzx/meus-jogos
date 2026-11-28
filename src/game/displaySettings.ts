import { AppLanguage, DEFAULT_LANGUAGE, isValidLanguage } from './i18n';

export type ScreenRotationMode = 'auto' | '0' | '90' | '180' | '270';
export type StageRotationAngle = 0 | 90 | 180 | 270;

export type CustomControlId =
  | 'moveJoystick'
  | 'aimJoystick'
  | 'superButton'
  | 'dashButton'
  | 'menuButtons';

export interface ControlTransform {
  /** Normalized horizontal center on the logical stage (0.06 to 0.94), null = responsive default */
  x: number | null;
  /** Normalized vertical center on the logical stage (0.08 to 0.92), null = responsive default */
  y: number | null;
  /** Uniform scale multiplier (0.65 to 1.55, default 1.00) */
  scale: number;
}

export type ControlsLayout = Record<CustomControlId, ControlTransform>;

export interface DisplaySettings {
  /** Camera / playfield zoom factor (0.75 to 1.30, default 1.00) */
  screenZoom: number;
  /** Screen rotation preference ('auto' rotates mobile portrait to 90°) */
  rotation: ScreenRotationMode;
  /** In-game HUD & virtual joystick opacity (0.35 to 1.00, default 1.00) */
  hudOpacity: number;
  /** Reduce Pokémon sprite animations, shadows & extra VFX for better performance */
  reducePokemonMotion: boolean;
  /** High-contrast colorblind-friendly palette for UI, HP bars, status badges & damage feedback */
  colorblindMode: boolean;
  /** Interface language ('pt-BR' default, 'en' English, 'es' Spanish) */
  language: AppLanguage;
  /** Custom size and screen positions for virtual joysticks and action/menu buttons */
  controlsLayout: ControlsLayout;
}

export const MIN_SCREEN_ZOOM = 0.75;
export const MAX_SCREEN_ZOOM = 1.3;
export const SCREEN_ZOOM_STEP = 0.05;

export const MIN_HUD_OPACITY = 0.35;
export const MAX_HUD_OPACITY = 1.0;
export const HUD_OPACITY_STEP = 0.05;

export const MIN_CONTROL_SCALE = 0.65;
export const MAX_CONTROL_SCALE = 1.55;
export const CONTROL_SCALE_STEP = 0.05;

export const MIN_CONTROL_X = 0.06;
export const MAX_CONTROL_X = 0.94;
export const MIN_CONTROL_Y = 0.08;
export const MAX_CONTROL_Y = 0.92;

export const ALL_CUSTOM_CONTROL_IDS: readonly CustomControlId[] = [
  'moveJoystick',
  'aimJoystick',
  'superButton',
  'dashButton',
  'menuButtons',
] as const;

export function createDefaultControlsLayout(): ControlsLayout {
  return {
    moveJoystick: { x: null, y: null, scale: 1 },
    aimJoystick: { x: null, y: null, scale: 1 },
    superButton: { x: null, y: null, scale: 1 },
    dashButton: { x: null, y: null, scale: 1 },
    menuButtons: { x: null, y: null, scale: 1 },
  };
}

export const DEFAULT_CONTROLS_LAYOUT: ControlsLayout = createDefaultControlsLayout();

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  screenZoom: 1,
  rotation: 'auto',
  hudOpacity: 1,
  reducePokemonMotion: false,
  colorblindMode: false,
  language: DEFAULT_LANGUAGE,
  controlsLayout: DEFAULT_CONTROLS_LAYOUT,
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

export function clampControlScale(value: number): number {
  if (!Number.isFinite(value)) return 1;
  const clamped = Math.max(MIN_CONTROL_SCALE, Math.min(MAX_CONTROL_SCALE, value));
  return Math.round(clamped * 100) / 100;
}

export function clampControlCoordX(value: number | null): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  const clamped = Math.max(MIN_CONTROL_X, Math.min(MAX_CONTROL_X, value));
  return Math.round(clamped * 1000) / 1000;
}

export function clampControlCoordY(value: number | null): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  const clamped = Math.max(MIN_CONTROL_Y, Math.min(MAX_CONTROL_Y, value));
  return Math.round(clamped * 1000) / 1000;
}

export function sanitizeControlsLayout(
  raw: Partial<Record<CustomControlId, Partial<ControlTransform>>> | undefined
): ControlsLayout {
  const result = createDefaultControlsLayout();
  if (!raw || typeof raw !== 'object') return result;
  for (const id of ALL_CUSTOM_CONTROL_IDS) {
    const entry = raw[id];
    if (!entry || typeof entry !== 'object') continue;
    const x = typeof entry.x === 'number' ? clampControlCoordX(entry.x) : null;
    const y = typeof entry.y === 'number' ? clampControlCoordY(entry.y) : null;
    result[id] = {
      x: x !== null && y !== null ? x : null,
      y: x !== null && y !== null ? y : null,
      scale: clampControlScale(typeof entry.scale === 'number' ? entry.scale : 1),
    };
  }
  return result;
}

export function isControlTransformDefault(t: ControlTransform): boolean {
  return t.x === null && t.y === null && Math.abs(t.scale - 1) < 0.005;
}

export function isControlsLayoutDefault(layout: ControlsLayout): boolean {
  return ALL_CUSTOM_CONTROL_IDS.every((id) => isControlTransformDefault(layout[id]));
}

export function getDefaultControlPosition(
  id: CustomControlId,
  isCompactViewport: boolean
): { x: number; y: number } {
  switch (id) {
    case 'moveJoystick':
      return { x: 0.15, y: 0.78 };
    case 'aimJoystick':
      return { x: 0.85, y: 0.78 };
    case 'superButton':
      return isCompactViewport ? { x: 0.76, y: 0.49 } : { x: 0.86, y: 0.88 };
    case 'dashButton':
      return isCompactViewport ? { x: 0.9, y: 0.49 } : { x: 0.94, y: 0.88 };
    case 'menuButtons':
      return { x: 0.88, y: 0.08 };
  }
}

export function loadDisplaySettings(): DisplaySettings {
  if (typeof window === 'undefined') {
    return {
      ...DEFAULT_DISPLAY_SETTINGS,
      controlsLayout: createDefaultControlsLayout(),
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_DISPLAY_SETTINGS,
        controlsLayout: createDefaultControlsLayout(),
      };
    }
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
      colorblindMode:
        typeof parsed.colorblindMode === 'boolean'
          ? parsed.colorblindMode
          : DEFAULT_DISPLAY_SETTINGS.colorblindMode,
      language: isValidLanguage(parsed.language)
        ? parsed.language
        : DEFAULT_DISPLAY_SETTINGS.language,
      controlsLayout: sanitizeControlsLayout(parsed.controlsLayout),
    };
  } catch {
    return {
      ...DEFAULT_DISPLAY_SETTINGS,
      controlsLayout: createDefaultControlsLayout(),
    };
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
      colorblindMode: Boolean(settings.colorblindMode),
      language: isValidLanguage(settings.language)
        ? settings.language
        : DEFAULT_DISPLAY_SETTINGS.language,
      controlsLayout: sanitizeControlsLayout(settings.controlsLayout),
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
