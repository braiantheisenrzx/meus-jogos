import { useEffect } from 'react';
import { useI18n } from '../game/i18n';
import {
  ArenaUpgradeId,
  ArenaUpgradePayload,
  StarterDefinition,
} from '../game/types';
import { GbaItemSprite } from './GbaPixelIcons';
import { PokemonPortrait } from './PokemonPortrait';

interface ArenaUpgradeModalProps {
  payload: ArenaUpgradePayload;
  starter: StarterDefinition;
  visualDexId?: string;
  visualPokeApiSpriteId?: number;
  visualName?: string;
  visualColor?: string;
  isShiny: boolean;
  hp: number;
  maxHp: number;
  onSelect: (id: ArenaUpgradeId) => void;
}

export function ArenaUpgradeModal({
  payload,
  starter,
  visualDexId,
  visualPokeApiSpriteId,
  visualName,
  visualColor,
  isShiny,
  hp,
  maxHp,
  onSelect,
}: ArenaUpgradeModalProps) {
  const { t } = useI18n();
  const displayName = visualName ?? starter.name;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const idx =
        e.key === '1'
          ? 0
          : e.key === '2'
            ? 1
            : e.key === '3'
              ? 2
              : e.key === '4'
                ? 3
                : -1;
      const choice = idx >= 0 ? payload.choices[idx] : undefined;
      if (choice && !choice.isMaxed) {
        onSelect(choice.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload.choices, onSelect]);

  return (
    <div
      className="absolute inset-0 z-40 bg-[#081012]/82 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="arena-upgrade-title"
    >
      <div className="w-full max-w-lg bg-[#111E21] border border-emerald-400/25 rounded-2xl p-5 shadow-2xl my-auto">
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
            <p className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider text-emerald-300">
              {payload.isBossWaveCleared
                ? t('Chefe da Onda {wave} Derrotado', { wave: payload.completedWave })
                : t('Onda {wave} Concluída', { wave: payload.completedWave })}
            </p>
            <h2
              id="arena-upgrade-title"
              className="font-display text-xl font-bold text-amber-300 leading-tight mt-0.5"
            >
              {t('Melhoria da Arena')}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5 font-mono-tabular">
              {t('Antes da Onda {wave} · HP: {hp}/{maxHp}', {
                wave: payload.nextWave,
                hp,
                maxHp,
              })}
            </p>
            <p className="text-[11px] text-emerald-300/90 mt-0.5">
              {t('Maximize os 4 atributos até Nv. {max} para evoluir {name} e liberar novos níveis!', {
                max: payload.choices[0]?.maxLevel ?? 5,
                name: displayName,
              })}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {payload.choices.map((choice, index) => (
            <button
              key={choice.id}
              type="button"
              disabled={choice.isMaxed}
              onClick={() => {
                if (!choice.isMaxed) onSelect(choice.id);
              }}
              className={`w-full min-h-[84px] text-left p-3.5 rounded-xl border transition-all focus-visible:outline-2 focus-visible:outline-amber-400 flex items-start gap-3 ${
                choice.isMaxed
                  ? 'bg-[#0F1B1E] border-white/8 opacity-55 cursor-not-allowed'
                  : 'bg-[#16272B] hover:bg-[#1C3237] active:scale-[0.99] border-white/10 hover:border-emerald-400/55'
              }`}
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
                  <span className="font-display font-bold text-sm sm:text-base text-slate-100 truncate">
                    {choice.title}
                  </span>
                  {choice.isMaxed ? (
                    <span className="text-[10px] font-mono-tabular font-bold text-amber-300 shrink-0">
                      {t('MÁX')}
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0 hidden sm:inline">
                      {t('Tecla {num}', { num: index + 1 })}
                    </span>
                  )}
                </div>
                <p
                  className={`text-xs font-mono-tabular font-medium mt-0.5 ${
                    choice.isMaxed ? 'text-amber-300' : 'text-emerald-300'
                  }`}
                >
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
