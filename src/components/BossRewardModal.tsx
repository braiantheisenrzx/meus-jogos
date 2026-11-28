import { useEffect } from 'react';
import { Crown } from 'lucide-react';
import { useI18n } from '../game/i18n';
import { BossAttributeChoice, BossRewardPayload } from '../game/types';
import { GbaItemSprite, GbaTypePlate } from './GbaPixelIcons';
import { PokemonPortrait } from './PokemonPortrait';

interface BossRewardModalProps {
  payload: BossRewardPayload;
  onSelect: (choice: BossAttributeChoice) => void;
}

export function BossRewardModal({ payload, onSelect }: BossRewardModalProps) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' && payload.choices[0]) onSelect(payload.choices[0]);
      if (e.key === '2' && payload.choices[1]) onSelect(payload.choices[1]);
      if (e.key === '3' && payload.choices[2]) onSelect(payload.choices[2]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload.choices, onSelect]);

  return (
    <div
      className="absolute inset-0 z-40 bg-[#081012]/84 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="boss-reward-title"
    >
      <div className="w-full max-w-md bg-[#111E21] border border-amber-400/35 rounded-2xl p-5 shadow-2xl">
        {/* Defeated Boss Victory Header */}
        <div className="flex items-center gap-3.5 pb-4 border-b border-white/10">
          <PokemonPortrait
            dexId={payload.bossDexId}
            pokeApiSpriteId={payload.bossPokeApiSpriteId}
            isShiny={Boolean(payload.bossIsShiny)}
            name={payload.bossName}
            fallbackColor="#F59E0B"
            emotion="Pain"
            size="md"
            className="border-amber-400/45"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {payload.bossIsMegaBoss
                  ? t('Mega Chefe Derrotado ★ (#{count})', { count: payload.bossCount })
                  : t('Chefe #{count} Derrotado', { count: payload.bossCount })}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <h2
                id="boss-reward-title"
                className="font-display text-lg sm:text-xl font-bold text-slate-50 leading-tight truncate"
              >
                {payload.bossName}
              </h2>
              <GbaTypePlate type={payload.bossType} compact />
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {t('Escolha 1 melhoria de atributo para fortalecer seu explorador.')}
            </p>
          </div>
        </div>

        {/* 3 Exclusive Combat Attribute Choices */}
        <div className="mt-4 flex flex-col gap-2.5">
          {payload.choices.map((choice, index) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => onSelect(choice)}
              className="w-full min-h-[78px] text-left p-3.5 rounded-xl bg-[#16272B] hover:bg-[#1E353A] active:scale-[0.99] border border-amber-400/20 hover:border-amber-400/70 transition-all focus-visible:outline-2 focus-visible:outline-amber-400 flex items-start gap-3"
            >
              <div
                className="w-11 h-11 rounded-lg shrink-0 flex items-center justify-center bg-[#0D171A] border mt-0.5"
                style={{ borderColor: `${choice.accentColor}99` }}
                aria-hidden="true"
              >
                <GbaItemSprite item={choice.itemIcon} size={28} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="font-display font-bold text-base text-slate-50 truncate">
                      {choice.title}
                    </span>
                    <span className="text-[11px] text-slate-400 truncate">
                      {choice.statLabel}
                    </span>
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-400 shrink-0 hidden sm:inline">
                    {t('Tecla {num}', { num: index + 1 })}
                  </span>
                </div>
                <p
                  className="text-xs font-mono-tabular font-semibold mt-0.5"
                  style={{ color: choice.accentColor }}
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
