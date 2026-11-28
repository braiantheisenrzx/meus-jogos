import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crosshair,
  Gamepad2,
  Minus,
  Move,
  Pause,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  Wind,
} from 'lucide-react';
import {
  ALL_CUSTOM_CONTROL_IDS,
  CONTROL_SCALE_STEP,
  ControlsLayout,
  CustomControlId,
  MAX_CONTROL_SCALE,
  MIN_CONTROL_SCALE,
  clampControlCoordX,
  clampControlCoordY,
  clampControlScale,
  createDefaultControlsLayout,
  getDefaultControlPosition,
  isControlTransformDefault,
  isControlsLayoutDefault,
} from '../game/displaySettings';
import { useI18n } from '../game/i18n';
import { clientToElementLocal, getLogicalElementSize } from '../game/viewportTransform';

interface ControlLayoutEditorProps {
  layout: ControlsLayout;
  hudOpacity: number;
  colorblindMode?: boolean;
  onChange: (next: ControlsLayout) => void;
  onClose: () => void;
}

const CONTROL_LABELS: Record<CustomControlId, string> = {
  moveJoystick: 'Joystick Andar',
  aimJoystick: 'Joystick Atirar',
  superButton: 'Botão Super',
  dashButton: 'Botão Dash',
  menuButtons: 'Botões do Topo',
};

export function ControlLayoutEditor({
  layout,
  hudOpacity,
  colorblindMode = false,
  onChange,
  onClose,
}: ControlLayoutEditorProps) {
  const { t } = useI18n();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<CustomControlId>('moveJoystick');
  const [draggingId, setDraggingId] = useState<CustomControlId | null>(null);
  const [isCompactViewport, setIsCompactViewport] = useState(true);

  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const dragPointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    const syncCompact = () => {
      const size = getLogicalElementSize(stageRef.current, window.innerWidth, window.innerHeight);
      const isCoarse =
        typeof window !== 'undefined' &&
        (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
      setIsCompactViewport(isCoarse || size.width < 1024);
    };
    syncCompact();
    window.addEventListener('resize', syncCompact);
    return () => window.removeEventListener('resize', syncCompact);
  }, []);

  const getVisualPos = useCallback(
    (id: CustomControlId): { x: number; y: number } => {
      const entry = layout[id];
      if (entry.x !== null && entry.y !== null) {
        return { x: entry.x, y: entry.y };
      }
      return getDefaultControlPosition(id, isCompactViewport);
    },
    [layout, isCompactViewport]
  );

  const updateControl = useCallback(
    (id: CustomControlId, patch: Partial<{ x: number | null; y: number | null; scale: number }>) => {
      const current = layout[id];
      const nextX = patch.x !== undefined ? clampControlCoordX(patch.x) : current.x;
      const nextY = patch.y !== undefined ? clampControlCoordY(patch.y) : current.y;
      const nextScale =
        patch.scale !== undefined ? clampControlScale(patch.scale) : current.scale;
      onChange({
        ...layout,
        [id]: {
          x: nextX !== null && nextY !== null ? nextX : null,
          y: nextX !== null && nextY !== null ? nextY : null,
          scale: nextScale,
        },
      });
    },
    [layout, onChange]
  );

  // Keyboard support: Escape closes editor, arrow keys nudge selected control
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      const step = e.shiftKey ? 0.03 : 0.01;
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
        const pos = getVisualPos(selectedId);
        let nx = pos.x;
        let ny = pos.y;
        if (e.code === 'ArrowUp') ny -= step;
        if (e.code === 'ArrowDown') ny += step;
        if (e.code === 'ArrowLeft') nx -= step;
        if (e.code === 'ArrowRight') nx += step;
        updateControl(selectedId, { x: nx, y: ny });
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [getVisualPos, onClose, selectedId, updateControl]);

  const handleControlPointerDown = (
    id: CustomControlId,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.stopPropagation();
    e.preventDefault();
    setSelectedId(id);

    const stage = stageRef.current;
    if (!stage) return;

    const local = clientToElementLocal(stage, e.clientX, e.clientY);
    const pos = getVisualPos(id);
    const centerPxX = pos.x * local.width;
    const centerPxY = pos.y * local.height;

    dragOffsetRef.current = {
      dx: local.x - centerPxX,
      dy: local.y - centerPxY,
    };
    dragPointerIdRef.current = e.pointerId;
    setDraggingId(id);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on synthetic events
    }
  };

  const handleControlPointerMove = (
    id: CustomControlId,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (draggingId !== id || dragPointerIdRef.current !== e.pointerId) return;
    const stage = stageRef.current;
    if (!stage) return;

    const local = clientToElementLocal(stage, e.clientX, e.clientY);
    const targetPxX = local.x - dragOffsetRef.current.dx;
    const targetPxY = local.y - dragOffsetRef.current.dy;
    const normX = targetPxX / Math.max(1, local.width);
    const normY = targetPxY / Math.max(1, local.height);

    updateControl(id, { x: normX, y: normY });
  };

  const handleControlPointerUp = (
    id: CustomControlId,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (draggingId !== id || dragPointerIdRef.current !== e.pointerId) return;
    dragPointerIdRef.current = null;
    setDraggingId(null);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  };

  const selectedTransform = layout[selectedId];
  const selectedPos = getVisualPos(selectedId);
  const selectedScalePct = Math.round(selectedTransform.scale * 100);
  const selectedIsDefault = isControlTransformDefault(selectedTransform);
  const allDefault = isControlsLayoutDefault(layout);

  // Move the inspector panel to the bottom if the selected item is in the top 34% of the screen
  const placeToolbarAtBottom = selectedPos.y < 0.34;

  return (
    <div
      ref={stageRef}
      role="dialog"
      aria-modal="true"
      aria-label="Editor de posição e tamanho dos controles"
      className="absolute inset-0 z-[60] bg-[#071013]/82 backdrop-blur-[2px] overflow-hidden select-none touch-none"
    >
      {/* Subtle 10% Tactical Alignment Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)',
          backgroundSize: '10% 10%',
        }}
      />
      {/* Center Vertical Split Guide */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 border-l border-dashed border-sky-300/25"
      />

      {/* Floating Inspector Toolbar (auto-flips top/bottom so it never covers selected control) */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 z-30 w-[min(94%,540px)] px-3 py-2.5 rounded-2xl bg-[#0F1C20]/96 border border-white/14 shadow-2xl text-slate-100 transition-all duration-150 ${
          placeToolbarAtBottom ? 'bottom-3' : 'top-3'
        }`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <Move className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <span className="font-display text-xs sm:text-sm font-bold text-slate-50 truncate">
              {t('Arraste os controles para realocar')}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={allDefault}
              onClick={() => onChange(createDefaultControlsLayout())}
              className="min-h-[34px] px-2.5 rounded-lg bg-[#16272C] hover:bg-[#1E353B] disabled:opacity-40 border border-white/10 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>{t('Resetar Tudo')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[34px] px-3 rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-95 text-[#0B1416] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('Concluir')}</span>
            </button>
          </div>
        </div>

        {/* Control Quick Selector Chips */}
        <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-0.5">
          {ALL_CUSTOM_CONTROL_IDS.map((id) => {
            const active = selectedId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedId(id)}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-amber-400/20 border-amber-300/70 text-amber-200'
                    : 'bg-[#142327] hover:bg-[#1B2F35] border-white/8 text-slate-300'
                }`}
              >
                {t(CONTROL_LABELS[id])}
              </button>
            );
          })}
        </div>

        {/* Selected Control Scale & Position Readout */}
        <div className="mt-2 pt-2 border-t border-white/10 flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 whitespace-nowrap shrink-0">
            <span className="font-semibold text-amber-200">
              {t(CONTROL_LABELS[selectedId])}
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-300">
              {selectedScalePct}%
            </span>
            <span className="hidden sm:inline text-slate-500" aria-hidden="true">·</span>
            <span className="hidden sm:inline font-mono-tabular text-slate-400">
              X {Math.round(selectedPos.x * 100)}% / Y {Math.round(selectedPos.y * 100)}%
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
            <button
              type="button"
              onClick={() =>
                updateControl(selectedId, {
                  scale: selectedTransform.scale - CONTROL_SCALE_STEP,
                })
              }
              disabled={selectedTransform.scale <= MIN_CONTROL_SCALE + 0.001}
              aria-label={`- ${t(CONTROL_LABELS[selectedId])}`}
              className="min-h-[34px] min-w-[34px] rounded-lg bg-[#16272B] hover:bg-[#1E353B] disabled:opacity-40 border border-white/12 text-slate-100 flex items-center justify-center active:scale-95"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <input
              type="range"
              min={Math.round(MIN_CONTROL_SCALE * 100)}
              max={Math.round(MAX_CONTROL_SCALE * 100)}
              step={5}
              value={selectedScalePct}
              onChange={(e) =>
                updateControl(selectedId, { scale: Number(e.target.value) / 100 })
              }
              aria-label={t(CONTROL_LABELS[selectedId])}
              className="flex-1 h-2 rounded-lg appearance-none bg-white/14 accent-amber-400 cursor-pointer"
            />

            <button
              type="button"
              onClick={() =>
                updateControl(selectedId, {
                  scale: selectedTransform.scale + CONTROL_SCALE_STEP,
                })
              }
              disabled={selectedTransform.scale >= MAX_CONTROL_SCALE - 0.001}
              aria-label={`+ ${t(CONTROL_LABELS[selectedId])}`}
              className="min-h-[34px] min-w-[34px] rounded-lg bg-[#16272B] hover:bg-[#1E353B] disabled:opacity-40 border border-white/12 text-slate-100 flex items-center justify-center active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={selectedIsDefault}
              onClick={() => updateControl(selectedId, { x: null, y: null, scale: 1 })}
              title={t('Restaurar Padrão')}
              className="min-h-[34px] px-2 rounded-lg bg-[#16272B] hover:bg-[#1E353B] disabled:opacity-35 border border-white/10 text-[11px] font-medium text-slate-200 whitespace-nowrap"
            >
              {t('Padrão')}
            </button>
          </div>
        </div>
      </div>

      {/* 1) Draggable Left Movement Joystick Preview */}
      {(() => {
        const pos = getVisualPos('moveJoystick');
        const scale = layout.moveJoystick.scale;
        const selected = selectedId === 'moveJoystick';
        const dragging = draggingId === 'moveJoystick';
        return (
          <div
            onPointerDown={(e) => handleControlPointerDown('moveJoystick', e)}
            onPointerMove={(e) => handleControlPointerMove('moveJoystick', e)}
            onPointerUp={(e) => handleControlPointerUp('moveJoystick', e)}
            onPointerCancel={(e) => handleControlPointerUp('moveJoystick', e)}
            style={{
              left: `${pos.x * 100}%`,
              top: `${pos.y * 100}%`,
              transform: `translate(-50%, -50%) scale(${scale})`,
              opacity: Math.max(0.55, hudOpacity),
            }}
            className={`absolute touch-none cursor-grab active:cursor-grabbing flex flex-col items-center ${
              dragging ? 'z-20' : selected ? 'z-10' : 'z-[5]'
            }`}
          >
            <div
              className={`relative w-[96px] h-[96px] rounded-full bg-[#0B161A]/65 border-2 flex items-center justify-center transition-shadow ${
                selected
                  ? 'border-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.28)]'
                  : 'border-sky-400/75'
              }`}
            >
              <div className="w-[42px] h-[42px] rounded-full bg-sky-500/70 border-2 border-sky-100 flex items-center justify-center text-white">
                <Gamepad2 className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <span className="mt-1 text-[10px] font-mono-tabular font-bold text-sky-200 drop-shadow">
              {t('ANDAR')} · {Math.round(scale * 100)}%
            </span>
          </div>
        );
      })()}

      {/* 2) Draggable Right Aim/Fire Joystick Preview */}
      {(() => {
        const pos = getVisualPos('aimJoystick');
        const scale = layout.aimJoystick.scale;
        const selected = selectedId === 'aimJoystick';
        const dragging = draggingId === 'aimJoystick';
        return (
          <div
            onPointerDown={(e) => handleControlPointerDown('aimJoystick', e)}
            onPointerMove={(e) => handleControlPointerMove('aimJoystick', e)}
            onPointerUp={(e) => handleControlPointerUp('aimJoystick', e)}
            onPointerCancel={(e) => handleControlPointerUp('aimJoystick', e)}
            style={{
              left: `${pos.x * 100}%`,
              top: `${pos.y * 100}%`,
              transform: `translate(-50%, -50%) scale(${scale})`,
              opacity: Math.max(0.55, hudOpacity),
            }}
            className={`absolute touch-none cursor-grab active:cursor-grabbing flex flex-col items-center ${
              dragging ? 'z-20' : selected ? 'z-10' : 'z-[5]'
            }`}
          >
            <div
              className={`relative w-[96px] h-[96px] rounded-full border-2 flex items-center justify-center transition-shadow ${
                colorblindMode ? 'bg-[#2C1507]/70' : 'bg-[#260C14]/65'
              } ${
                selected
                  ? 'border-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.28)]'
                  : colorblindMode
                    ? 'border-orange-400/85'
                    : 'border-rose-400/80'
              }`}
            >
              <div
                className={`w-[44px] h-[44px] rounded-full border-2 flex items-center justify-center text-white ${
                  colorblindMode
                    ? 'bg-orange-500/80 border-yellow-200'
                    : 'bg-rose-500/75 border-amber-200'
                }`}
              >
                <Crosshair className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <span
              className={`mt-1 text-[10px] font-mono-tabular font-bold drop-shadow ${
                colorblindMode ? 'text-yellow-200' : 'text-rose-200'
              }`}
            >
              {t('ATIRAR')} · {Math.round(scale * 100)}%
            </span>
          </div>
        );
      })()}

      {/* 3) Draggable Super Attack Button Preview */}
      {(() => {
        const pos = getVisualPos('superButton');
        const scale = layout.superButton.scale;
        const selected = selectedId === 'superButton';
        const dragging = draggingId === 'superButton';
        return (
          <div
            onPointerDown={(e) => handleControlPointerDown('superButton', e)}
            onPointerMove={(e) => handleControlPointerMove('superButton', e)}
            onPointerUp={(e) => handleControlPointerUp('superButton', e)}
            onPointerCancel={(e) => handleControlPointerUp('superButton', e)}
            style={{
              left: `${pos.x * 100}%`,
              top: `${pos.y * 100}%`,
              transform: `translate(-50%, -50%) scale(${scale})`,
              opacity: Math.max(0.6, hudOpacity),
            }}
            className={`absolute touch-none cursor-grab active:cursor-grabbing flex flex-col items-center ${
              dragging ? 'z-20' : selected ? 'z-10' : 'z-[6]'
            }`}
          >
            <div
              className={`w-[68px] h-[68px] rounded-full bg-[#16272B]/95 border-2 flex flex-col items-center justify-center text-amber-200 transition-shadow ${
                selected
                  ? 'border-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.32)]'
                  : 'border-amber-400/70'
              }`}
            >
              <Sparkles className="w-5 h-5 text-amber-300" aria-hidden="true" />
              <span className="text-[9.5px] font-bold tracking-tight leading-none mt-0.5">
                {t('SUPER')}
              </span>
            </div>
            <span className="mt-1 text-[10px] font-mono-tabular font-semibold text-amber-200 drop-shadow">
              {Math.round(scale * 100)}%
            </span>
          </div>
        );
      })()}

      {/* 4) Draggable Dash Button Preview */}
      {(() => {
        const pos = getVisualPos('dashButton');
        const scale = layout.dashButton.scale;
        const selected = selectedId === 'dashButton';
        const dragging = draggingId === 'dashButton';
        return (
          <div
            onPointerDown={(e) => handleControlPointerDown('dashButton', e)}
            onPointerMove={(e) => handleControlPointerMove('dashButton', e)}
            onPointerUp={(e) => handleControlPointerUp('dashButton', e)}
            onPointerCancel={(e) => handleControlPointerUp('dashButton', e)}
            style={{
              left: `${pos.x * 100}%`,
              top: `${pos.y * 100}%`,
              transform: `translate(-50%, -50%) scale(${scale})`,
              opacity: Math.max(0.6, hudOpacity),
            }}
            className={`absolute touch-none cursor-grab active:cursor-grabbing flex flex-col items-center ${
              dragging ? 'z-20' : selected ? 'z-10' : 'z-[6]'
            }`}
          >
            <div
              className={`w-[60px] h-[60px] rounded-full bg-[#122226]/95 border-2 flex flex-col items-center justify-center text-amber-300 transition-shadow ${
                selected
                  ? 'border-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.32)]'
                  : 'border-amber-400/65'
              }`}
            >
              <Wind className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px] font-semibold tracking-tight leading-none mt-0.5">
                {t('Dash')}
              </span>
            </div>
            <span className="mt-1 text-[10px] font-mono-tabular font-semibold text-amber-200 drop-shadow">
              {Math.round(scale * 100)}%
            </span>
          </div>
        );
      })()}

      {/* 5) Draggable Top Menu / Utility Buttons Preview */}
      {(() => {
        const pos = getVisualPos('menuButtons');
        const scale = layout.menuButtons.scale;
        const selected = selectedId === 'menuButtons';
        const dragging = draggingId === 'menuButtons';
        return (
          <div
            onPointerDown={(e) => handleControlPointerDown('menuButtons', e)}
            onPointerMove={(e) => handleControlPointerMove('menuButtons', e)}
            onPointerUp={(e) => handleControlPointerUp('menuButtons', e)}
            onPointerCancel={(e) => handleControlPointerUp('menuButtons', e)}
            style={{
              left: `${pos.x * 100}%`,
              top: `${pos.y * 100}%`,
              transform: `translate(-50%, -50%) scale(${scale})`,
              opacity: Math.max(0.6, hudOpacity),
            }}
            className={`absolute touch-none cursor-grab active:cursor-grabbing flex flex-col items-center ${
              dragging ? 'z-20' : selected ? 'z-10' : 'z-[6]'
            }`}
          >
            <div
              className={`px-2 py-1 rounded-xl bg-[#0D1719]/92 border-2 flex items-center gap-1.5 text-slate-200 transition-shadow ${
                selected
                  ? 'border-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.3)]'
                  : 'border-white/25'
              }`}
            >
              <span className="w-8 h-8 rounded-lg bg-white/8 flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="w-8 h-8 rounded-lg bg-white/8 flex items-center justify-center">
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="w-8 h-8 rounded-lg bg-white/8 flex items-center justify-center">
                <Pause className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <span className="mt-1 text-[10px] font-mono-tabular font-semibold text-slate-200 drop-shadow">
              {t('TOPO')} · {Math.round(scale * 100)}%
            </span>
          </div>
        );
      })()}
    </div>
  );
}
