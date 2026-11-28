import { useCallback, useEffect } from 'react';
import { soundEngine } from '../game/audio';
import { useI18n } from '../game/i18n';
import { LevelUpChoice, StarterDefinition } from '../game/types';
import { GbaItemSprite, GbaTypePlate } from './GbaPixelIcons';
import { LevelUpCelebrationFlash } from './LevelUpCelebrationFlash';
import { PokemonPortrait } from './PokemonPortrait';

interface LevelUpModalProps {
  level: number;
  starter: StarterDefinition;
  visualDexId?: string;
  visualPokeApiSpriteId?: number;
  visualName?: string;
  visualColor?: string;
  isShiny: boolean;
  choices: LevelUpChoice[];
  onSelect: (choice: LevelUpChoice) => void;
}

export function LevelUpModal({
  level,
  starter,
  visualDexId,
  visualPokeApiSpriteId,
  visualName,
  visualColor,
  isShiny,
  choices,
  onSelect,
}: LevelUpModalProps) {
  const { t } = useI18n();
  const displayName = visualName ?? starter.name;
  const resolvedAccent =
    visualColor ?? (isShiny ? starter.shinyFallbackColor : starter.fallbackColor);

  const handleChoose = useCallback(
    (choice: LevelUpChoice) => {
      soundEngine.playLevelUpEvolutionChoice(choice);
      onSelect(choice);
    },
    [onSelect]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' && choices[0]) handleChoose(choices[0]);
      if (e.key === '2' && choices[1]) handleChoose(choices[1]);
      if (e.key === '3' && choices[2]) handleChoose(choices[2]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choices, handleChoose]);

  return (
    <div
      className="absolute inset-0 z-40 bg-[#081012]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-up-title"
    >
      <LevelUpCelebrationFlash accentColor={resolvedAccent} triggerKey={level} />
      <div className="relative z-10 w-full max-w-md bg-[#111E21] border border-amber-300/25 rounded-2xl p-5 shadow-2xl levelup-card-enter">
        <div className="flex items-center gap-3.5 pb-4 border-b border-white/10">
          <PokemonPortrait
            dexId={visualDexId ?? starter.dexId}
            pokeApiSpriteId={visualPokeApiSpriteId ?? starter.pokeApiSpriteId}
            name={displayName}
            fallbackColor={
              visualColor ?? (isShiny ? starter.shinyFallbackColor : starter.fallbackColor)
            }
            emotion="Happy"
            isShiny={isShiny}
            size="md"
          />
          <div className="min-w-0">
            <h2
              id="level-up-title"
              className="font-display text-xl font-bold text-amber-300 leading-tight"
            >
              {t('Subiu para o Nível {level}', { level })}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {t('Escolha um Golpe (TM) ou Item Tático para {name}. Atributos vêm ao derrotar Chefes.', {
                name: `${displayName}${isShiny ? ' ★' : ''}`,
              })}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          {choices.map((choice, index) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => handleChoose(choice)}
              className="w-full min-h-[76px] text-left p-3.5 rounded-xl bg-[#16272B] hover:bg-[#1C3237] active:scale-[0.99] border border-white/10 hover:border-amber-400/50 transition-all focus-visible:outline-2 focus-visible:outline-amber-400 flex items-start gap-3"
            >
              <div
                className="w-11 h-11 rounded-lg shrink-0 flex items-center justify-center bg-[#0D171A] border mt-0.5"
                style={{ borderColor: `${choice.accentColor}88` }}
                aria-hidden="true"
              >
                <GbaItemSprite item={choice.itemIcon} size={28} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-display font-bold text-base text-slate-100 truncate">
                      {choice.title}
                    </span>
                    {choice.typeTag && <GbaTypePlate type={choice.typeTag} compact />}
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-400 shrink-0 hidden sm:inline">
                    {t('Tecla {num}', { num: index + 1 })}
                  </span>
                </div>
                <p className="text-xs font-medium text-amber-300/90 mt-0.5">
                  {choice.subtitle}
                </p>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {choice.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
