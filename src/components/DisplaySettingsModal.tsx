import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Contrast,
  Download,
  Eye,
  Gamepad2,
  Globe,
  Minus,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Smartphone,
  WifiOff,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';
import {
  CONTROL_SCALE_STEP,
  DEFAULT_DISPLAY_SETTINGS,
  DisplaySettings,
  MAX_CONTROL_SCALE,
  MAX_HUD_OPACITY,
  MAX_SCREEN_ZOOM,
  MIN_CONTROL_SCALE,
  MIN_HUD_OPACITY,
  MIN_SCREEN_ZOOM,
  SCREEN_ZOOM_STEP,
  ScreenRotationMode,
  clampControlScale,
  clampHudOpacity,
  clampScreenZoom,
  createDefaultControlsLayout,
  isControlsLayoutDefault,
} from '../game/displaySettings';
import { AppLanguage, LANGUAGE_OPTIONS, useI18n } from '../game/i18n';
import {
  OfflineCacheStatus,
  OfflinePackProgress,
  downloadOfflinePack,
  getOfflineCacheStatus,
} from '../game/offlineCache';
import { useOnlineStatus } from '../hooks/usePWAInstall';

interface DisplaySettingsModalProps {
  settings: DisplaySettings;
  isInRun: boolean;
  onChange: (next: DisplaySettings) => void;
  onOpenControlEditor: () => void;
  onClose: () => void;
}

const ROTATION_OPTIONS: Array<{
  mode: ScreenRotationMode;
  labelKey: string;
  hintKey: string;
}> = [
  { mode: 'auto', labelKey: 'Auto', hintKey: 'Horizontal' },
  { mode: '0', labelKey: '0°', hintKey: 'Normal' },
  { mode: '90', labelKey: '90° →', hintKey: 'Deitado' },
  { mode: '270', labelKey: '270° ←', hintKey: 'Deitado' },
  { mode: '180', labelKey: '180°', hintKey: 'Invertido' },
];

const ZOOM_PRESETS: Array<{ value: number; labelKey: string }> = [
  { value: 0.85, labelKey: '85% Mais visão' },
  { value: 1.0, labelKey: '100% Padrão' },
  { value: 1.2, labelKey: '120% Mais perto' },
];

const OPACITY_PRESETS: Array<{ value: number; label: string }> = [
  { value: 0.45, label: '45%' },
  { value: 0.65, label: '65%' },
  { value: 0.85, label: '85%' },
  { value: 1.0, label: '100%' },
];

export function DisplaySettingsModal({
  settings,
  isInRun,
  onChange,
  onOpenControlEditor,
  onClose,
}: DisplaySettingsModalProps) {
  const { t } = useI18n();
  const isOnline = useOnlineStatus();
  const [offlineStatus, setOfflineStatus] = useState<OfflineCacheStatus | null>(null);
  const [downloadingPack, setDownloadingPack] = useState(false);
  const [packProgress, setPackProgress] = useState<OfflinePackProgress | null>(null);

  useEffect(() => {
    let active = true;
    void getOfflineCacheStatus().then((st) => {
      if (active) setOfflineStatus(st);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleDownloadOfflinePack = async () => {
    if (downloadingPack || !isOnline) return;
    setDownloadingPack(true);
    try {
      await downloadOfflinePack((prog) => {
        setPackProgress(prog);
      });
      const updated = await getOfflineCacheStatus();
      setOfflineStatus(updated);
    } finally {
      setDownloadingPack(false);
    }
  };

  const zoomPercent = Math.round(settings.screenZoom * 100);
  const opacityPercent = Math.round(settings.hudOpacity * 100);
  const layout = settings.controlsLayout;
  const controlsAreDefault = isControlsLayoutDefault(layout);

  const avgJoystickScale =
    Math.round(((layout.moveJoystick.scale + layout.aimJoystick.scale) / 2) * 100) / 100;
  const avgButtonScale =
    Math.round(
      ((layout.superButton.scale + layout.dashButton.scale + layout.menuButtons.scale) / 3) * 100
    ) / 100;
  const joystickPct = Math.round(avgJoystickScale * 100);
  const buttonPct = Math.round(avgButtonScale * 100);

  const isDefault =
    Math.abs(settings.screenZoom - DEFAULT_DISPLAY_SETTINGS.screenZoom) < 0.005 &&
    settings.rotation === DEFAULT_DISPLAY_SETTINGS.rotation &&
    Math.abs(settings.hudOpacity - DEFAULT_DISPLAY_SETTINGS.hudOpacity) < 0.005 &&
    settings.reducePokemonMotion === DEFAULT_DISPLAY_SETTINGS.reducePokemonMotion &&
    settings.colorblindMode === DEFAULT_DISPLAY_SETTINGS.colorblindMode &&
    settings.language === DEFAULT_DISPLAY_SETTINGS.language &&
    controlsAreDefault;

  const updateLanguage = (language: AppLanguage) => {
    onChange({
      ...settings,
      language,
    });
  };

  const updateZoom = (nextZoom: number) => {
    onChange({
      ...settings,
      screenZoom: clampScreenZoom(nextZoom),
    });
  };

  const updateRotation = (rotation: ScreenRotationMode) => {
    onChange({
      ...settings,
      rotation,
    });
  };

  const updateOpacity = (nextOpacity: number) => {
    onChange({
      ...settings,
      hudOpacity: clampHudOpacity(nextOpacity),
    });
  };

  const updateAllJoystickScale = (nextScale: number) => {
    const clamped = clampControlScale(nextScale);
    onChange({
      ...settings,
      controlsLayout: {
        ...layout,
        moveJoystick: { ...layout.moveJoystick, scale: clamped },
        aimJoystick: { ...layout.aimJoystick, scale: clamped },
      },
    });
  };

  const updateAllButtonScale = (nextScale: number) => {
    const clamped = clampControlScale(nextScale);
    onChange({
      ...settings,
      controlsLayout: {
        ...layout,
        superButton: { ...layout.superButton, scale: clamped },
        dashButton: { ...layout.dashButton, scale: clamped },
        menuButtons: { ...layout.menuButtons, scale: clamped },
      },
    });
  };

  const toggleReducePokemonMotion = () => {
    onChange({
      ...settings,
      reducePokemonMotion: !settings.reducePokemonMotion,
    });
  };

  const toggleColorblindMode = () => {
    onChange({
      ...settings,
      colorblindMode: !settings.colorblindMode,
    });
  };

  const cachedTotal =
    (offlineStatus?.cachedLocalCount ?? 0) + (offlineStatus?.cachedSpriteCount ?? 0);

  return (
    <div
      className={`absolute inset-0 z-50 flex items-center justify-center p-3 sm:p-4 ${
        isInRun ? 'bg-[#081012]/38' : 'bg-[#081012]/72 backdrop-blur-sm'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="display-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92%] overflow-y-auto panel-scroll bg-[#101D20]/96 border border-white/14 rounded-2xl p-4 sm:p-5 shadow-2xl text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal
              className="w-4 h-4 text-amber-300 shrink-0"
              aria-hidden="true"
            />
            <h2
              id="display-settings-title"
              className="font-display text-lg font-bold text-slate-50 truncate"
            >
              {t('Tela, Rotação e Interface')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Fechar')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white/6 hover:bg-white/12 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* 0. Language Selector (PT-BR default, EN, ES) */}
          <section className="rounded-xl bg-[#0B1518]/85 border border-white/8 p-3">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Globe className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
                  {t('Idioma da Interface')}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 truncate">
                {t('Português (BR) é o padrão')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = settings.language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => updateLanguage(opt.code)}
                    className={`min-h-[44px] px-2 py-1.5 rounded-lg border flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                      active
                        ? 'bg-amber-400/20 border-amber-300/70 text-amber-100 shadow-sm'
                        : 'bg-[#142327] hover:bg-[#1B2F35] border-white/8 text-slate-300'
                    }`}
                  >
                    <span className="text-xs font-bold leading-none">{opt.label}</span>
                    <span className="text-[10px] font-mono-tabular text-slate-400 leading-none">
                      {opt.short} · {opt.sublabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 1. Screen Zoom (+/-) */}
          <section className="rounded-xl bg-[#0B1518]/85 border border-white/8 p-3">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5">
                <ZoomIn className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-slate-100">
                  {t('Tamanho da Tela (Zoom)')}
                </span>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-amber-300 bg-amber-400/12 border border-amber-300/30 rounded-md px-2 py-0.5">
                {zoomPercent}%
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateZoom(settings.screenZoom - SCREEN_ZOOM_STEP)}
                disabled={settings.screenZoom <= MIN_SCREEN_ZOOM + 0.001}
                aria-label="-"
                className="min-h-[38px] min-w-[38px] rounded-lg bg-[#16272B] hover:bg-[#1E353B] disabled:opacity-40 border border-white/12 text-slate-100 flex items-center justify-center active:scale-95 transition-all"
              >
                <Minus className="w-4 h-4" />
              </button>

              <input
                type="range"
                min={Math.round(MIN_SCREEN_ZOOM * 100)}
                max={Math.round(MAX_SCREEN_ZOOM * 100)}
                step={5}
                value={zoomPercent}
                onChange={(e) => updateZoom(Number(e.target.value) / 100)}
                aria-label={t('Tamanho da Tela (Zoom)')}
                className="flex-1 h-2 rounded-lg appearance-none bg-white/12 accent-amber-400 cursor-pointer"
              />

              <button
                type="button"
                onClick={() => updateZoom(settings.screenZoom + SCREEN_ZOOM_STEP)}
                disabled={settings.screenZoom >= MAX_SCREEN_ZOOM - 0.001}
                aria-label="+"
                className="min-h-[38px] min-w-[38px] rounded-lg bg-[#16272B] hover:bg-[#1E353B] disabled:opacity-40 border border-white/12 text-slate-100 flex items-center justify-center active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {ZOOM_PRESETS.map((preset) => {
                const active = Math.abs(settings.screenZoom - preset.value) < 0.01;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => updateZoom(preset.value)}
                    className={`min-h-[32px] px-2 rounded-lg text-[11px] font-medium border transition-colors ${
                      active
                        ? 'bg-emerald-500/22 border-emerald-400/55 text-emerald-200'
                        : 'bg-[#142327] hover:bg-[#1A2E33] border-white/8 text-slate-300'
                    }`}
                  >
                    {t(preset.labelKey)}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Screen Rotation */}
          <section className="rounded-xl bg-[#0B1518]/85 border border-white/8 p-3">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5">
                <RotateCw className="w-4 h-4 text-sky-300" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-slate-100">
                  {t('Rotação da Tela')}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                <Smartphone className="w-3 h-3" aria-hidden="true" />
                {t('Gire sem virar o aparelho')}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {ROTATION_OPTIONS.map((opt) => {
                const active = settings.rotation === opt.mode;
                const label = opt.mode === 'auto' ? t(opt.labelKey) : opt.labelKey;
                const hint = t(opt.hintKey);
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => updateRotation(opt.mode)}
                    title={hint}
                    className={`min-h-[44px] px-1 py-1.5 rounded-lg border flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                      active
                        ? 'bg-sky-500/22 border-sky-400/65 text-sky-100 shadow-sm'
                        : 'bg-[#142327] hover:bg-[#1B2F35] border-white/8 text-slate-300'
                    }`}
                  >
                    <span className="font-mono-tabular text-xs font-bold leading-none">
                      {label}
                    </span>
                    <span className="text-[9px] text-slate-400 leading-none truncate max-w-full">
                      {hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. HUD Transparency */}
          <section className="rounded-xl bg-[#0B1518]/85 border border-white/8 p-3">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-slate-100">
                  {t('Transparência da Interface')}
                </span>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-amber-300 bg-amber-400/12 border border-amber-300/30 rounded-md px-2 py-0.5">
                {opacityPercent}%
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                {t('Transparente')}
              </span>
              <input
                type="range"
                min={Math.round(MIN_HUD_OPACITY * 100)}
                max={Math.round(MAX_HUD_OPACITY * 100)}
                step={5}
                value={opacityPercent}
                onChange={(e) => updateOpacity(Number(e.target.value) / 100)}
                aria-label={t('Transparência da Interface')}
                className="flex-1 h-2 rounded-lg appearance-none bg-white/12 accent-amber-400 cursor-pointer"
              />
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                {t('Sólida')}
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {OPACITY_PRESETS.map((preset) => {
                const active = Math.abs(settings.hudOpacity - preset.value) < 0.01;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => updateOpacity(preset.value)}
                    className={`min-h-[32px] px-2 rounded-lg font-mono-tabular text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                        : 'bg-[#142327] hover:bg-[#1A2E33] border-white/8 text-slate-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <p className="mt-2 text-[11px] text-slate-400 leading-snug">
              {t(
                'Deixa a barra superior, os botões de Super/Dash e os joysticks mais discretos durante a partida.'
              )}
            </p>
          </section>

          {/* 4. Joysticks & Action Buttons Size / Position */}
          <section className="rounded-xl bg-[#0B1518]/85 border border-white/8 p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Gamepad2 className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
                  {t('Joysticks e Botões')}
                </span>
              </div>
              <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                {controlsAreDefault ? t('Padrão') : t('Personalizado')}
              </span>
            </div>

            {/* Quick Joystick Size */}
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5">
                <span>{t('Tamanho dos Joysticks (Andar / Atirar)')}</span>
                <span className="font-mono-tabular font-bold text-sky-300">{joystickPct}%</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateAllJoystickScale(avgJoystickScale - CONTROL_SCALE_STEP)}
                  disabled={avgJoystickScale <= MIN_CONTROL_SCALE + 0.001}
                  aria-label="-"
                  className="min-h-[34px] min-w-[34px] rounded-lg bg-[#16272B] hover:bg-[#1E353B] disabled:opacity-40 border border-white/12 text-slate-100 flex items-center justify-center active:scale-95"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={Math.round(MIN_CONTROL_SCALE * 100)}
                  max={Math.round(MAX_CONTROL_SCALE * 100)}
                  step={5}
                  value={joystickPct}
                  onChange={(e) => updateAllJoystickScale(Number(e.target.value) / 100)}
                  aria-label={t('Tamanho dos Joysticks (Andar / Atirar)')}
                  className="flex-1 h-2 rounded-lg appearance-none bg-white/12 accent-sky-400 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => updateAllJoystickScale(avgJoystickScale + CONTROL_SCALE_STEP)}
                  disabled={avgJoystickScale >= MAX_CONTROL_SCALE - 0.001}
                  aria-label="+"
                  className="min-h-[34px] min-w-[34px] rounded-lg bg-[#16272B] hover:bg-[#1E353B] disabled:opacity-40 border border-white/12 text-slate-100 flex items-center justify-center active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick Buttons Size */}
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5">
                <span>{t('Tamanho dos Botões (Super, Dash e Topo)')}</span>
                <span className="font-mono-tabular font-bold text-amber-300">{buttonPct}%</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateAllButtonScale(avgButtonScale - CONTROL_SCALE_STEP)}
                  disabled={avgButtonScale <= MIN_CONTROL_SCALE + 0.001}
                  aria-label="-"
                  className="min-h-[34px] min-w-[34px] rounded-lg bg-[#16272B] hover:bg-[#1E353B] disabled:opacity-40 border border-white/12 text-slate-100 flex items-center justify-center active:scale-95"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={Math.round(MIN_CONTROL_SCALE * 100)}
                  max={Math.round(MAX_CONTROL_SCALE * 100)}
                  step={5}
                  value={buttonPct}
                  onChange={(e) => updateAllButtonScale(Number(e.target.value) / 100)}
                  aria-label={t('Tamanho dos Botões (Super, Dash e Topo)')}
                  className="flex-1 h-2 rounded-lg appearance-none bg-white/12 accent-amber-400 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => updateAllButtonScale(avgButtonScale + CONTROL_SCALE_STEP)}
                  disabled={avgButtonScale >= MAX_CONTROL_SCALE - 0.001}
                  aria-label="+"
                  className="min-h-[34px] min-w-[34px] rounded-lg bg-[#16272B] hover:bg-[#1E353B] disabled:opacity-40 border border-white/12 text-slate-100 flex items-center justify-center active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive Drag & Resize Editor Launcher */}
            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={onOpenControlEditor}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 active:scale-[0.98] border border-sky-400/55 text-sky-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
              >
                <Move className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                <span>{t('Realocar e Ajustar na Tela')}</span>
              </button>
              {!controlsAreDefault && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      controlsLayout: createDefaultControlsLayout(),
                    })
                  }
                  className="min-h-[42px] px-3 rounded-xl bg-[#152529] hover:bg-[#1C3136] border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('Resetar')}</span>
                </button>
              )}
            </div>
          </section>

          {/* 5. Colorblind Mode (Accessibility Palette & Damage Feedback) */}
          <section className="rounded-xl bg-[#0B1518]/85 border border-white/8 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Contrast className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                  <span className="text-xs sm:text-sm font-semibold text-slate-100">
                    {t('Modo para Daltônicos')}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                  {t(
                    'Ajusta barras de vida, status, ramos da árvore e alertas de dano para paleta de alto contraste (azul, amarelo e laranja) com bordas tracejadas.'
                  )}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.colorblindMode}
                aria-label={t('Modo para Daltônicos')}
                onClick={toggleColorblindMode}
                className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold shrink-0 transition-all active:scale-95 ${
                  settings.colorblindMode
                    ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                    : 'bg-[#142327] hover:bg-[#1B2F35] border-white/12 text-slate-300'
                }`}
              >
                {settings.colorblindMode ? t('Ativado') : t('Desativado')}
              </button>
            </div>
            <div className="mt-2.5 pt-2 border-t border-white/8 flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: settings.colorblindMode ? '#38BDF8' : '#10B981' }}
                  aria-hidden="true"
                />
                <span>{t('Vida / Aliado')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: settings.colorblindMode ? '#FACC15' : '#F59E0B' }}
                  aria-hidden="true"
                />
                <span>{t('Super ▲')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: settings.colorblindMode ? '#F97316' : '#EF4444' }}
                  aria-hidden="true"
                />
                <span>{t('Dano / Alerta')}</span>
              </span>
            </div>
          </section>

          {/* 6. 100% Offline Playable Cache Manager */}
          <section className="rounded-xl bg-[#0B1518]/85 border border-white/8 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <WifiOff
                    className={`w-4 h-4 shrink-0 ${
                      offlineStatus?.isFullyCached ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs sm:text-sm font-semibold text-slate-100">
                    {t('Jogar 100% Offline')}
                  </span>
                  {offlineStatus?.isFullyCached && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-200 bg-emerald-500/18 border border-emerald-400/35 rounded px-1.5 py-0.5">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      {t('Pronto Offline')}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                  {t(
                    'Salva mapas, ícones e sprites dos Pokémon no aparelho para jogar sem internet (História, Árvore, Masmorra, Arena Solo e Loja).'
                  )}
                </p>
              </div>
            </div>

            {downloadingPack && packProgress && (
              <div className="mt-2.5">
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-150"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((packProgress.done / Math.max(1, packProgress.total)) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-mono-tabular text-slate-400">
                {!isOnline
                  ? t('Conecte-se à internet para baixar sprites extras.')
                  : t('{cached} arquivos em cache · Salvo localmente', { cached: cachedTotal })}
              </span>
              <button
                type="button"
                disabled={downloadingPack || !isOnline || !offlineStatus?.supported}
                onClick={() => {
                  void handleDownloadOfflinePack();
                }}
                className="min-h-[36px] px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-45 border border-emerald-400/45 text-emerald-100 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {downloadingPack && packProgress
                    ? t('Baixando ({done}/{total})...', {
                        done: packProgress.done,
                        total: packProgress.total,
                      })
                    : offlineStatus?.isFullyCached
                      ? t('Atualizar Cache Offline')
                      : t('Baixar Pacote Offline')}
                </span>
              </button>
            </div>
          </section>

          {/* 7. Reduce Pokémon Motion (Performance Optimization) */}
          <section className="rounded-xl bg-[#0B1518]/85 border border-white/8 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Zap
                    className={`w-4 h-4 shrink-0 ${
                      settings.colorblindMode ? 'text-sky-300' : 'text-emerald-300'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs sm:text-sm font-semibold text-slate-100">
                    {t('Reduzir Movimento dos Pokémon')}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                  {t(
                    'Diminui animações de passos, balanço, sombras detalhadas e partículas extras para melhorar o desempenho (FPS).'
                  )}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.reducePokemonMotion}
                aria-label={t('Reduzir Movimento dos Pokémon')}
                onClick={toggleReducePokemonMotion}
                className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold shrink-0 transition-all active:scale-95 ${
                  settings.reducePokemonMotion
                    ? settings.colorblindMode
                      ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                      : 'bg-emerald-500/22 border-emerald-400/60 text-emerald-200'
                    : 'bg-[#142327] hover:bg-[#1B2F35] border-white/12 text-slate-300'
                }`}
              >
                {settings.reducePokemonMotion ? t('Ativado') : t('Desativado')}
              </button>
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isDefault}
            onClick={() =>
              onChange({
                ...DEFAULT_DISPLAY_SETTINGS,
                controlsLayout: createDefaultControlsLayout(),
              })
            }
            className="min-h-[40px] px-3 rounded-xl bg-[#152529] hover:bg-[#1C3136] disabled:opacity-40 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('Restaurar Padrão')}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#0B1416] text-xs sm:text-sm font-bold transition-all"
          >
            {t('Concluir')}
          </button>
        </div>
      </div>
    </div>
  );
}
