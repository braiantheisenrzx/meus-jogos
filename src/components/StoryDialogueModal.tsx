import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { StoryDialoguePayload } from '../game/types';
import { PokemonPortrait } from './PokemonPortrait';

interface StoryDialogueModalProps {
  payload: StoryDialoguePayload;
  onComplete: () => void;
}

export function StoryDialogueModal({ payload, onComplete }: StoryDialogueModalProps) {
  const [lineIdx, setLineIdx] = useState(0);

  useEffect(() => {
    setLineIdx(0);
  }, [payload]);

  const totalLines = payload.lines.length;
  const currentLine = payload.lines[Math.min(lineIdx, Math.max(0, totalLines - 1))];
  const isLastLine = lineIdx >= totalLines - 1;

  const handleAdvance = () => {
    soundEngine.playUi('button_click');
    if (isLastLine) {
      onComplete();
    } else {
      setLineIdx((prev) => prev + 1);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!currentLine) return null;

  return (
    <div
      className="absolute inset-0 z-40 bg-gradient-to-t from-[#071012]/90 via-[#071012]/35 to-transparent flex items-end justify-center p-3 sm:p-6 pb-safe"
      role="dialog"
      aria-modal="true"
      aria-label={`Diálogo do Capítulo ${payload.chapterNumber}`}
    >
      <div
        className="w-full max-w-2xl bg-[#0F1C20]/96 backdrop-blur-md border rounded-2xl p-4 sm:p-5 shadow-2xl"
        style={{ borderColor: `${payload.accentColor}66` }}
      >
        <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular text-slate-300 mb-3">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span className="font-semibold" style={{ color: payload.accentColor }}>
              Capítulo {payload.chapterNumber}/{payload.totalChapters}
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="font-sans font-semibold text-slate-100 truncate">
              {payload.mapName}
            </span>
            <span className="hidden sm:inline text-slate-500" aria-hidden="true">·</span>
            <span className="hidden sm:inline font-sans text-slate-400 truncate">
              {payload.chapterTitle}
            </span>
          </div>
          <span className="text-slate-400 shrink-0">
            {lineIdx + 1}/{totalLines}
          </span>
        </div>

        <div className="flex items-start gap-3.5 sm:gap-4">
          <div className="shrink-0">
            <PokemonPortrait
              dexId={currentLine.speakerDexId}
              pokeApiSpriteId={currentLine.speakerPokeApiSpriteId}
              name={currentLine.speakerName}
              fallbackColor={currentLine.speakerColor}
              emotion={currentLine.emotion ?? 'Determined'}
              isShiny={Boolean(currentLine.speakerIsShiny)}
              size="lg"
              className="w-16 h-16 sm:w-20 sm:h-20"
            />
          </div>

          <div className="flex-1 min-w-0">
            <p
              className="font-display text-sm sm:text-base font-bold tracking-tight"
              style={{ color: currentLine.speakerColor }}
            >
              {currentLine.speakerName}
            </p>
            <p className="mt-1 text-sm sm:text-[15px] text-slate-100 leading-relaxed">
              {currentLine.text}
            </p>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            Pressione Espaço ou Enter para continuar
          </span>

          <div className="flex items-center gap-2 ml-auto">
            {totalLines > 1 && !isLastLine && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUi('modal_close');
                  onComplete();
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-white/6 hover:bg-white/12 text-slate-300 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Pular
              </button>
            )}
            <button
              type="button"
              onClick={handleAdvance}
              className="min-h-[44px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#0B1416] font-display font-bold text-sm inline-flex items-center gap-1.5 transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
            >
              <span>{isLastLine ? 'Continuar' : 'Próximo'}</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
