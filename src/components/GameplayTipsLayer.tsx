import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RefreshCw } from 'lucide-react';
import { useI18n } from '../game/i18n';
import { pickRandomGameplayTip, type GameplayTip } from '../game/tips';
import type { GameMode, StarterDefinition } from '../game/types';
import { GbaItemSprite } from './GbaPixelIcons';
import { PokemonPortrait } from './PokemonPortrait';

interface TitleTipBannerProps {
  isNewPlayer: boolean;
  selectedMode: GameMode;
}

export function TitleTipBanner({ isNewPlayer, selectedMode }: TitleTipBannerProps) {
  const { t } = useI18n();
  const [tip, setTip] = useState<GameplayTip>(() =>
    pickRandomGameplayTip({ isNewPlayer, mode: selectedMode })
  );
  const [isPaused, setIsPaused] = useState(false);

  const cycleTip = () => {
    setTip((prev) =>
      pickRandomGameplayTip({
        isNewPlayer,
        excludeId: prev.id,
        mode: selectedMode,
      })
    );
  };

  useEffect(() => {
    if (isPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setTip((prev) =>
        pickRandomGameplayTip({
          isNewPlayer,
          excludeId: prev.id,
          mode: selectedMode,
        })
      );
    }, 9500);

    return () => window.clearInterval(timer);
  }, [isNewPlayer, isPaused, selectedMode]);

  return (
    <section
      aria-label="Dica de jogabilidade"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="w-full mt-3 bg-[#101D20]/88 backdrop-blur-sm border border-white/10 rounded-xl px-3.5 py-2.5 text-left"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-lg bg-[#16272B] border border-white/8 flex items-center justify-center shrink-0 mt-0.5">
            <GbaItemSprite item={tip.itemIcon} size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-medium">
              <span>{isNewPlayer ? t('Dica para Iniciantes') : t('Dica de Jogabilidade')}</span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-300">{tip.category}</span>
            </div>
            <p className="text-xs font-semibold text-slate-100 leading-snug mt-0.5">
              {tip.title}
            </p>
            <p className="text-[11px] text-slate-300 leading-relaxed mt-0.5">
              {tip.body}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={cycleTip}
          aria-label={t('Outra dica')}
          className="min-h-[36px] px-2.5 rounded-lg bg-[#16272B] hover:bg-[#1E353A] border border-white/10 text-[11px] font-medium text-slate-200 inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <RefreshCw className="w-3 h-3 text-amber-300" aria-hidden="true" />
          <span>{t('Outra')}</span>
        </button>
      </div>
    </section>
  );
}

interface LoadingTipsOverlayProps {
  mode: GameMode;
  starter: StarterDefinition;
  visualDexId: string;
  visualPokeApiSpriteId?: number;
  visualName: string;
  visualColor: string;
  isShiny: boolean;
  isNewPlayer: boolean;
  onComplete: () => void;
}

export function LoadingTipsOverlay({
  mode,
  starter,
  visualDexId,
  visualPokeApiSpriteId,
  visualName,
  visualColor,
  isShiny,
  isNewPlayer,
  onComplete,
}: LoadingTipsOverlayProps) {
  const { t } = useI18n();
  const [tip, setTip] = useState<GameplayTip>(() =>
    pickRandomGameplayTip({ isNewPlayer, mode })
  );
  const [progressPct, setProgressPct] = useState(14);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const completedRef = useRef(false);

  const finishLoading = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    const startMs = performance.now();
    const totalMs = 1250;
    const rafTick = () => {
      const elapsed = performance.now() - startMs;
      const pct = Math.min(100, Math.round(14 + (elapsed / totalMs) * 86));
      setProgressPct(pct);
    };

    const intervalId = window.setInterval(rafTick, 45);
    const doneTimeout = window.setTimeout(() => {
      finishLoading();
    }, totalMs);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        finishLoading();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(doneTimeout);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [finishLoading]);

  const isArena = mode === 'arena';
  const isTd = mode === 'tower_defense';
  const isStory = mode === 'story';
  const isSkillTree = mode === 'skill_tree';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Preparando partida com dica de jogabilidade"
      className="absolute inset-0 z-50 bg-[#0A1315]/94 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#111E21] border border-white/12 rounded-2xl p-5 shadow-2xl">
        {/* Explorer & Destination Summary */}
        <div className="flex items-center gap-3.5 pb-4 border-b border-white/10">
          <PokemonPortrait
            dexId={visualDexId}
            pokeApiSpriteId={visualPokeApiSpriteId}
            name={visualName}
            fallbackColor={visualColor}
            emotion="Determined"
            isShiny={isShiny}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-amber-300">
              {isStory
                ? t('Preparando Modo História · Cap. 1')
                : isSkillTree
                  ? t('Preparando Árvore de Habilidades')
                  : isTd
                    ? t('Preparando Defesa do Ovo')
                    : isArena
                      ? t('Preparando Arena da Clareira')
                      : t('Entrando na Masmorra')}
            </p>
            <h2 className="font-display text-xl font-bold text-slate-100 leading-tight truncate mt-0.5">
              {visualName}
              {isShiny ? ' ★' : ''}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5 truncate">
              {isStory
                ? t('Trilha Dourada · Encontre a Pokébola Perdida')
                : isSkillTree
                  ? t('Sem TMs nem melhorias da loja · 3 Ramos & Esquiva Exclusiva')
                  : isTd
                    ? t('Santuário do Ovo Pokémon · Estilo Bloons TD')
                    : `${starter.signatureMoveName} · Super: ${starter.superMoveName}`}
            </p>
          </div>
        </div>

        {/* Loading Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px] font-mono-tabular text-slate-300 mb-1.5">
            <span>
              {isStory
                ? t('Carregando Trilha Dourada e capítulos...')
                : isSkillTree
                  ? t('Acendendo constelação de 3 ramos...')
                  : isTd
                    ? t('Preparando trilha e torres Pokémon...')
                    : t('Carregando exploradores e golpes...')}
            </span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#091214] overflow-hidden border border-white/8">
            <div
              className={`h-full transition-[width] duration-75 ${
                isStory
                  ? 'bg-violet-400'
                  : isSkillTree || isTd
                    ? 'bg-sky-400'
                    : isArena
                      ? 'bg-emerald-400'
                      : 'bg-amber-400'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Featured Gameplay Tip */}
        <div className="mt-4 bg-[#0C1618] border border-white/10 rounded-xl p-3.5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#152529] border border-white/8 flex items-center justify-center shrink-0">
              <GbaItemSprite item={tip.itemIcon} size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-medium">
                <span>{t('Dica de Jogabilidade')}</span>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-300">{tip.category}</span>
              </div>
              <p className="text-sm font-display font-bold text-slate-100 mt-0.5 leading-snug">
                {tip.title}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed mt-1">
                {tip.body}
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() =>
              setTip((prev) =>
                pickRandomGameplayTip({
                  isNewPlayer,
                  excludeId: prev.id,
                  mode,
                })
              )
            }
            className="min-h-[42px] px-3.5 rounded-xl bg-[#182B2F] hover:bg-[#1F373C] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 border border-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            <span>{t('Outra dica')}</span>
          </button>

          <button
            type="button"
            onClick={finishLoading}
            className={`min-h-[42px] px-4 rounded-xl text-[#0B1416] text-xs font-display font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-white ${
              isStory
                ? 'bg-violet-400 hover:bg-violet-300'
                : isSkillTree || isTd
                  ? 'bg-sky-400 hover:bg-sky-300'
                  : isArena
                    ? 'bg-emerald-400 hover:bg-emerald-300'
                    : 'bg-amber-400 hover:bg-amber-300'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>{t('Começar agora')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
