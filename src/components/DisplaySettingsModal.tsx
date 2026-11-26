import {
  Eye,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Smartphone,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';
import {
  DEFAULT_DISPLAY_SETTINGS,
  DisplaySettings,
  MAX_HUD_OPACITY,
  MAX_SCREEN_ZOOM,
  MIN_HUD_OPACITY,
  MIN_SCREEN_ZOOM,
  SCREEN_ZOOM_STEP,
  ScreenRotationMode,
  clampHudOpacity,
  clampScreenZoom,
} from '../game/displaySettings';

interface DisplaySettingsModalProps {
  settings: DisplaySettings;
  isInRun: boolean;
  onChange: (next: DisplaySettings) => void;
  onClose: () => void;
}

const ROTATION_OPTIONS: Array<{
  mode: ScreenRotationMode;
  label: string;
  hint: string;
}> = [
  { mode: 'auto', label: 'Auto', hint: 'Horizontal no celular' },
  { mode: '0', label: '0°', hint: 'Normal' },
  { mode: '90', label: '90° →', hint: 'Deitado dir.' },
  { mode: '270', label: '270° ←', hint: 'Deitado esq.' },
  { mode: '180', label: '180°', hint: 'Invertido' },
];

const ZOOM_PRESETS: Array<{ value: number; label: string }> = [
  { value: 0.85, label: '85% Mais visão' },
  { value: 1.0, label: '100% Padrão' },
  { value: 1.2, label: '120% Mais perto' },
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
  onClose,
}: DisplaySettingsModalProps) {
  const zoomPercent = Math.round(settings.screenZoom * 100);
  const opacityPercent = Math.round(settings.hudOpacity * 100);

  const isDefault =
    Math.abs(settings.screenZoom - DEFAULT_DISPLAY_SETTINGS.screenZoom) < 0.005 &&
    settings.rotation === DEFAULT_DISPLAY_SETTINGS.rotation &&
    Math.abs(settings.hudOpacity - DEFAULT_DISPLAY_SETTINGS.hudOpacity) < 0.005 &&
    settings.reducePokemonMotion === DEFAULT_DISPLAY_SETTINGS.reducePokemonMotion;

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

  const toggleReducePokemonMotion = () => {
    onChange({
      ...settings,
      reducePokemonMotion: !settings.reducePokemonMotion,
    });
  };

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
              Tela, Rotação e Interface
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações de tela"
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white/6 hover:bg-white/12 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* 1. Screen Zoom (+/-) */}
          <section className="rounded-xl bg-[#0B1518]/85 border border-white/8 p-3">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5">
                <ZoomIn className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-slate-100">
                  Tamanho da Tela (Zoom)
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
                aria-label="Diminuir tamanho da tela"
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
                aria-label="Ajustar tamanho da tela em porcentagem"
                className="flex-1 h-2 rounded-lg appearance-none bg-white/12 accent-amber-400 cursor-pointer"
              />

              <button
                type="button"
                onClick={() => updateZoom(settings.screenZoom + SCREEN_ZOOM_STEP)}
                disabled={settings.screenZoom >= MAX_SCREEN_ZOOM - 0.001}
                aria-label="Aumentar tamanho da tela"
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
                    {preset.label}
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
                  Rotação da Tela
                </span>
              </div>
              <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                <Smartphone className="w-3 h-3" aria-hidden="true" />
                Gire sem virar o aparelho
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {ROTATION_OPTIONS.map((opt) => {
                const active = settings.rotation === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => updateRotation(opt.mode)}
                    title={opt.hint}
                    className={`min-h-[44px] px-1 py-1.5 rounded-lg border flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                      active
                        ? 'bg-sky-500/22 border-sky-400/65 text-sky-100 shadow-sm'
                        : 'bg-[#142327] hover:bg-[#1B2F35] border-white/8 text-slate-300'
                    }`}
                  >
                    <span className="font-mono-tabular text-xs font-bold leading-none">
                      {opt.label}
                    </span>
                    <span className="text-[9px] text-slate-400 leading-none truncate max-w-full">
                      {opt.hint.split(' ')[0]}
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
                  Transparência da Interface
                </span>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-amber-300 bg-amber-400/12 border border-amber-300/30 rounded-md px-2 py-0.5">
                {opacityPercent}%
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                Transparente
              </span>
              <input
                type="range"
                min={Math.round(MIN_HUD_OPACITY * 100)}
                max={Math.round(MAX_HUD_OPACITY * 100)}
                step={5}
                value={opacityPercent}
                onChange={(e) => updateOpacity(Number(e.target.value) / 100)}
                aria-label="Ajustar transparência da interface durante o jogo"
                className="flex-1 h-2 rounded-lg appearance-none bg-white/12 accent-amber-400 cursor-pointer"
              />
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                Sólida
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
              Deixa a barra superior, os botões de Super/Dash e os joysticks mais discretos durante a partida.
            </p>
          </section>

          {/* 4. Reduce Pokémon Motion (Performance Optimization) */}
          <section className="rounded-xl bg-[#0B1518]/85 border border-white/8 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                  <span className="text-xs sm:text-sm font-semibold text-slate-100">
                    Reduzir Movimento dos Pokémon
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                  Diminui animações de passos, balanço, sombras detalhadas e partículas extras para melhorar o desempenho (FPS).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.reducePokemonMotion}
                aria-label="Ativar redução de movimento dos Pokémon para otimização"
                onClick={toggleReducePokemonMotion}
                className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold shrink-0 transition-all active:scale-95 ${
                  settings.reducePokemonMotion
                    ? 'bg-emerald-500/22 border-emerald-400/60 text-emerald-200'
                    : 'bg-[#142327] hover:bg-[#1B2F35] border-white/12 text-slate-300'
                }`}
              >
                {settings.reducePokemonMotion ? 'Ativado' : 'Desativado'}
              </button>
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isDefault}
            onClick={() => onChange({ ...DEFAULT_DISPLAY_SETTINGS })}
            className="min-h-[40px] px-3 rounded-xl bg-[#152529] hover:bg-[#1C3136] disabled:opacity-40 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restaurar Padrão</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#0B1416] text-xs sm:text-sm font-bold transition-all"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
