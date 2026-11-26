import { CheckCircle2, Lock, Map, Play, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  STORY_CHAPTERS,
  STORY_TOTAL_CHAPTERS,
  getStoryBossById,
} from '../game/storyMode';
import { PlayerProgress } from '../game/types';
import { GbaItemSprite, GbaTypePlate } from './GbaPixelIcons';
import { PokemonPortrait } from './PokemonPortrait';

interface StoryChaptersModalProps {
  open: boolean;
  progress: PlayerProgress;
  unlockAllChapters?: boolean;
  onSelectChapter: (chapterIndex: number) => void;
  onClose: () => void;
}

export function StoryChaptersModal({
  open,
  progress,
  unlockAllChapters = false,
  onSelectChapter,
  onClose,
}: StoryChaptersModalProps) {
  if (!open) return null;

  const highestReached = Math.max(0, progress.storyHighestChapter ?? 0);
  const maxUnlockedChapter = unlockAllChapters
    ? STORY_TOTAL_CHAPTERS
    : Math.min(STORY_TOTAL_CHAPTERS, Math.max(1, highestReached + 1));

  return (
    <div
      className="absolute inset-0 z-40 bg-[#071012]/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-chapters-title"
    >
      <div className="w-full max-w-3xl bg-[#101D21] border border-violet-400/40 rounded-2xl p-4 sm:p-5 shadow-2xl my-auto flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-violet-500/18 border border-violet-400/40 flex items-center justify-center shrink-0">
              <Map className="w-5 h-5 text-violet-300" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-mono-tabular font-semibold text-violet-300">
                Campanha Completa · {STORY_TOTAL_CHAPTERS} Capítulos &amp; {STORY_TOTAL_CHAPTERS} Mapas Inéditos
              </p>
              <h2
                id="story-chapters-title"
                className="font-display text-lg sm:text-xl font-bold text-slate-50 leading-tight mt-0.5"
              >
                Mapa do Modo História
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-snug">
                Enfrente inimigos e chefes exclusivos em todos os {STORY_TOTAL_CHAPTERS} territórios (Lendários e Míticos bloqueados).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUi('modal_close');
              onClose();
            }}
            aria-label="Fechar mapa de capítulos"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/6 hover:bg-white/12 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* One-time Completion Reward Banner */}
        <div className="mt-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-violet-500/16 via-amber-500/12 to-emerald-500/14 border border-amber-400/35 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <p className="text-xs text-slate-100 leading-snug">
              {progress.storyCompletionRewardClaimed ? (
                <span>
                  <strong className="text-emerald-300">Recompensa Única Resgatada!</strong> Você já desbloqueou seu Pokémon bônus por completar os {STORY_TOTAL_CHAPTERS} capítulos.
                </span>
              ) : (
                <span>
                  <strong className="text-amber-300">Recompensa Final ({STORY_TOTAL_CHAPTERS}/{STORY_TOTAL_CHAPTERS}):</strong> Complete todos os {STORY_TOTAL_CHAPTERS} capítulos para desbloquear <strong className="text-amber-200">1 Pokémon novo</strong> que você ainda não possui (uma única vez).
                </span>
              )}
            </p>
          </div>
          <span className="text-[11px] font-mono-tabular font-bold text-violet-200 shrink-0">
            {highestReached}/{STORY_TOTAL_CHAPTERS}
          </span>
        </div>

        {/* Scrollable 20-Chapter Grid */}
        <div className="mt-3 flex-1 min-h-0 overflow-y-auto panel-scroll pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {STORY_CHAPTERS.map((chapter, idx) => {
              const isUnlocked = chapter.chapterNumber <= maxUnlockedChapter;
              const isCompleted =
                highestReached >= chapter.chapterNumber &&
                (chapter.chapterNumber < STORY_TOTAL_CHAPTERS ||
                  (progress.storyCompletions ?? 0) > 0);
              const boss = getStoryBossById(chapter.bossId);
              const isFinal = chapter.chapterNumber === STORY_TOTAL_CHAPTERS;

              return (
                <button
                  key={chapter.id}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => {
                    soundEngine.playUi('expedition_start');
                    onSelectChapter(idx);
                  }}
                  className={`text-left p-3 rounded-xl border transition-all flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    isUnlocked
                      ? isFinal
                        ? 'bg-gradient-to-r from-[#241638] to-[#1A1A2F] border-fuchsia-400/50 hover:border-amber-300 active:scale-[0.99]'
                        : 'bg-[#132328] border-white/12 hover:border-violet-400/70 active:scale-[0.99]'
                      : 'bg-[#0C1518] border-white/6 opacity-55 cursor-not-allowed'
                  }`}
                >
                  {/* Boss Portrait */}
                  <div className="relative shrink-0">
                    {boss ? (
                      <PokemonPortrait
                        dexId={boss.dexId}
                        pokeApiSpriteId={boss.pokeApiSpriteId}
                        name={boss.name}
                        fallbackColor={boss.fallbackColor}
                        emotion={isUnlocked ? 'Determined' : 'Normal'}
                        size="md"
                        className={isUnlocked ? '' : 'grayscale opacity-75'}
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
                        <GbaItemSprite item="pokeball" size={24} />
                      </div>
                    )}
                    {!isUnlocked && (
                      <span className="w-5 h-5 rounded-full bg-[#091214] border border-white/20 flex items-center justify-center absolute -bottom-1 -right-1">
                        <Lock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                      </span>
                    )}
                    {isUnlocked && isCompleted && (
                      <span className="w-5 h-5 rounded-full bg-[#091214] border border-emerald-400/60 flex items-center justify-center absolute -bottom-1 -right-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      </span>
                    )}
                  </div>

                  {/* Chapter Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-mono-tabular font-bold"
                        style={{ color: isUnlocked ? chapter.accentColor : '#94A3B8' }}
                      >
                        Cap. {String(chapter.chapterNumber).padStart(2, '0')} · {chapter.mapName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-amber-300 shrink-0">
                        <GbaItemSprite item="nugget" size={12} />
                        +{chapter.rewardCoins}
                      </span>
                    </div>

                    <p className="font-display font-bold text-sm text-slate-100 truncate mt-0.5">
                      {chapter.title}
                    </p>

                    <div className="flex items-center gap-1.5 flex-wrap mt-1">
                      {boss && (
                        <>
                          <span className="text-[11px] text-slate-300 truncate">
                            Chefe: <strong className="text-slate-100">{boss.name}</strong>
                          </span>
                          <GbaTypePlate type={boss.pokemonType} compact />
                        </>
                      )}
                    </div>
                  </div>

                  {/* Action Indicator */}
                  {isUnlocked && (
                    <div className="w-8 h-8 rounded-lg bg-violet-400/18 border border-violet-400/35 text-violet-200 flex items-center justify-center shrink-0">
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
