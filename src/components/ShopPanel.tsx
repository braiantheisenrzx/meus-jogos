import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Gift, Lock, RotateCcw, Search, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  GACHA2_DUPLICATE_REFUNDS,
  GACHA2_MULTI_COST,
  GACHA2_POOL,
  GACHA2_SINGLE_COST,
  GACHA_MULTI_COST,
  GACHA_POOL,
  GACHA_RARITY_META,
  GACHA_SINGLE_COST,
  GUILD_UPGRADES,
  IMAGE_ASSETS,
  MAX_POKEMON_TRAINING_LEVEL,
  POKEMON_SKINS,
  SCORE_PER_COIN,
  SKIN_UNLOCK_SCORE_THRESHOLD,
  STARTERS,
  getGuildUpgradeCost,
  getSkinsForStarter,
} from '../game/constants';
import {
  type GachaRollOutcome,
  areSkinsUnlockedForStarter,
  getEquippedSkinForStarter,
  getPokemonAccumulatedScore,
  getPokemonTotalTrainingLevel,
  getPokemonUpgrades,
  resolveStarterVisual,
} from '../game/storage';
import {
  GachaBannerId,
  GachaRarity,
  GuildUpgradeId,
  PlayerProgress,
  PokemonSkinCategory,
  StarterId,
} from '../game/types';
import {
  ALL_PLAYABLE_FILTER_TYPES,
  type UploadedTypeIconId,
} from '../game/uploadedIconSheets';
import { GbaItemSprite, GbaTypePlate } from './GbaPixelIcons';
import { PokemonPortrait, ResilientArtwork } from './PokemonPortrait';
import { PokemonTypeFilterBar, RpgStatIcon } from './UploadedIcons';
import { useI18n } from '../game/i18n';

export type ShopSection = 'gacha' | 'pokemon' | 'skins' | 'shiny' | 'upgrades';

interface ShopPanelProps {
  progress: PlayerProgress;
  requestedSection?: ShopSection;
  sectionRequestNonce?: number;
  onConvertScore: (scorePoints: number) => void;
  onRollGacha: (count: 1 | 5, banner: GachaBannerId) => GachaRollOutcome | null;
  onBuyUpgrade: (starterId: StarterId, id: GuildUpgradeId) => void;
  onSelectOrUnlockStarter: (id: StarterId, preferShiny?: boolean) => void;
  onUnlockOrToggleShiny: (id: StarterId) => void;
  onUnlockOrEquipSkin: (skinId: string, preferShiny?: boolean) => void;
  onClearSkin: (starterId: StarterId) => void;
}

const SKIN_CATEGORY_STYLES: Record<PokemonSkinCategory, string> = {
  evolution: 'bg-emerald-500/18 text-emerald-300 border-emerald-400/35',
  mega: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/45',
  gigantamax: 'bg-rose-500/20 text-rose-200 border-rose-400/45',
  special: 'bg-sky-500/18 text-sky-200 border-sky-400/40',
};

export function ShopPanel({
  progress,
  requestedSection,
  sectionRequestNonce,
  onConvertScore,
  onRollGacha,
  onBuyUpgrade,
  onSelectOrUnlockStarter,
  onUnlockOrToggleShiny,
  onUnlockOrEquipSkin,
  onClearSkin,
}: ShopPanelProps) {
  const { t, locale } = useI18n();
  const [section, setSection] = useState<ShopSection>(requestedSection ?? 'pokemon');
  const [gachaBanner, setGachaBanner] = useState<GachaBannerId>('legendary');
  const [gachaRarityFilter, setGachaRarityFilter] = useState<'all' | GachaRarity>('all');
  const [lastGachaRoll, setLastGachaRoll] = useState<GachaRollOutcome | null>(null);
  const [gachaRollNonce, setGachaRollNonce] = useState(0);
  const [trainingStarterId, setTrainingStarterId] = useState<StarterId>(
    progress.selectedStarter
  );
  const [skinStarterId, setSkinStarterId] = useState<StarterId>(
    progress.selectedStarter
  );
  const [skinPreviewMode, setSkinPreviewMode] = useState<'normal' | 'shiny'>(() =>
    progress.selectedShiny ? 'shiny' : 'normal'
  );
  const [shinySubTab, setShinySubTab] = useState<'starters' | 'skins'>('starters');
  const [shinySkinFilter, setShinySkinFilter] = useState<'all' | StarterId>('all');
  const [pokemonQuery, setPokemonQuery] = useState('');
  const [pokemonTypeFilter, setPokemonTypeFilter] = useState<'all' | UploadedTypeIconId>('all');

  useEffect(() => {
    if (requestedSection) {
      setSection(requestedSection);
    }
  }, [requestedSection, sectionRequestNonce]);

  // Keep training & skins selectors aligned when the player equips a different Pokémon
  useEffect(() => {
    setTrainingStarterId(progress.selectedStarter);
    setSkinStarterId(progress.selectedStarter);
  }, [progress.selectedStarter]);

  // Sync Skins preview mode when the player toggles or unlocks Shiny
  useEffect(() => {
    setSkinPreviewMode(progress.selectedShiny ? 'shiny' : 'normal');
  }, [progress.selectedShiny]);

  const unlockedStartersList = STARTERS.filter((s) =>
    progress.unlockedStarters.includes(s.id)
  );
  const effectiveTrainingStarter =
    unlockedStartersList.find((s) => s.id === trainingStarterId) ??
    unlockedStartersList.find((s) => s.id === progress.selectedStarter) ??
    STARTERS[0];
  const trainedUpgrades = getPokemonUpgrades(progress, effectiveTrainingStarter.id);
  const trainedTotalLevel = getPokemonTotalTrainingLevel(
    progress,
    effectiveTrainingStarter.id
  );
  const isTrainedStarterEquipped =
    progress.selectedStarter === effectiveTrainingStarter.id;
  const trainedStarterUsesShiny =
    isTrainedStarterEquipped &&
    progress.selectedShiny &&
    progress.unlockedShinies.includes(effectiveTrainingStarter.id);
  const trainedVisual = resolveStarterVisual(
    progress,
    effectiveTrainingStarter.id,
    trainedStarterUsesShiny
  );

  const effectiveSkinStarter =
    unlockedStartersList.find((s) => s.id === skinStarterId) ??
    unlockedStartersList.find((s) => s.id === progress.selectedStarter) ??
    STARTERS[0];
  const skinStarterScore = getPokemonAccumulatedScore(
    progress,
    effectiveSkinStarter.id
  );
  const skinStarterUnlocked = areSkinsUnlockedForStarter(
    progress,
    effectiveSkinStarter.id
  );
  const skinStarterProgressPct = Math.min(
    100,
    (skinStarterScore / SKIN_UNLOCK_SCORE_THRESHOLD) * 100
  );
  const skinStarterEquippedSkin = getEquippedSkinForStarter(
    progress,
    effectiveSkinStarter.id
  );
  const skinStarterHasShiny = progress.unlockedShinies.includes(
    effectiveSkinStarter.id
  );
  const isActiveSkinStarterShiny =
    progress.selectedStarter === effectiveSkinStarter.id &&
    progress.selectedShiny &&
    skinStarterHasShiny;
  const canAffordSkinStarterShiny =
    !skinStarterHasShiny && progress.coinsBank >= effectiveSkinStarter.shinyCost;
  const skinPreviewShiny = skinPreviewMode === 'shiny';
  const skinStarterVisual = resolveStarterVisual(
    progress,
    effectiveSkinStarter.id,
    skinPreviewShiny
  );
  const starterSkins = getSkinsForStarter(effectiveSkinStarter.id);
  const shinySkinsFiltered =
    shinySkinFilter === 'all'
      ? POKEMON_SKINS
      : POKEMON_SKINS.filter((skin) => skin.starterId === shinySkinFilter);

  const smallStepPts = SCORE_PER_COIN * 10;
  const largeStepPts = SCORE_PER_COIN * 50;
  const maxConvertibleCoins = Math.floor(progress.unconvertedScore / SCORE_PER_COIN);

  const isLegendaryBanner = gachaBanner === 'legendary';
  const activeGachaPool = isLegendaryBanner ? GACHA2_POOL : GACHA_POOL;
  const activeSingleCost = isLegendaryBanner ? GACHA2_SINGLE_COST : GACHA_SINGLE_COST;
  const activeMultiCost = isLegendaryBanner ? GACHA2_MULTI_COST : GACHA_MULTI_COST;
  const activeMultiDiscount = activeSingleCost * 5 - activeMultiCost;
  const gachaOwnedCount = activeGachaPool.filter((entry) =>
    progress.unlockedStarters.includes(entry.starterId)
  ).length;
  const gachaTotalWeight = activeGachaPool.reduce((sum, entry) => sum + entry.weight, 0);
  const filteredGachaPool =
    isLegendaryBanner && gachaRarityFilter !== 'all'
      ? activeGachaPool.filter((entry) => entry.rarity === gachaRarityFilter)
      : activeGachaPool;
  const shopVisibleStarters = useMemo(
    () =>
      STARTERS.filter(
        (s) => !s.gachaOnly || progress.unlockedStarters.includes(s.id)
      ),
    [progress.unlockedStarters]
  );

  const shopAvailableTypes = useMemo(() => {
    const present = new Set(shopVisibleStarters.map((s) => s.pokemonType));
    return ALL_PLAYABLE_FILTER_TYPES.filter((t) => present.has(t.id));
  }, [shopVisibleStarters]);

  const filteredShopStarters = useMemo(() => {
    const q = pokemonQuery.trim().toLowerCase();
    return shopVisibleStarters.filter((s) => {
      if (pokemonTypeFilter !== 'all' && s.pokemonType !== pokemonTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.typeLabel.toLowerCase().includes(q) ||
        s.signatureMoveName.toLowerCase().includes(q) ||
        s.superMoveName.toLowerCase().includes(q)
      );
    });
  }, [shopVisibleStarters, pokemonQuery, pokemonTypeFilter]);

  const handleSelectSection = (next: ShopSection) => {
    if (next === section) return;
    soundEngine.playUi('tab_switch');
    setSection(next);
  };

  const handleSelectGachaBanner = (next: GachaBannerId) => {
    if (next === gachaBanner) return;
    soundEngine.playUi('tab_switch');
    setGachaBanner(next);
    setGachaRarityFilter('all');
    setLastGachaRoll(null);
  };

  const handleTriggerGacha = (count: 1 | 5) => {
    const outcome = onRollGacha(count, gachaBanner);
    if (outcome) {
      setLastGachaRoll(outcome);
      setGachaRollNonce((n) => n + 1);
    }
  };

  const handleSelectTrainingStarter = (id: StarterId) => {
    if (id === effectiveTrainingStarter.id) return;
    soundEngine.playUi('filter_select');
    setTrainingStarterId(id);
  };

  const handleSelectSkinStarter = (id: StarterId) => {
    if (id === effectiveSkinStarter.id) return;
    soundEngine.playUi('filter_select');
    setSkinStarterId(id);
  };

  const handleSelectSkinPreviewMode = (mode: 'normal' | 'shiny') => {
    if (mode === skinPreviewMode) return;
    soundEngine.playUi('filter_select');
    setSkinPreviewMode(mode);
  };

  const handleSelectShinySubTab = (tab: 'starters' | 'skins') => {
    if (tab === shinySubTab) return;
    soundEngine.playUi('tab_switch');
    setShinySubTab(tab);
  };

  const handleSelectShinySkinFilter = (filter: 'all' | StarterId) => {
    if (filter === shinySkinFilter) return;
    soundEngine.playUi('filter_select');
    setShinySkinFilter(filter);
  };

  return (
    <div className="flex flex-col">
      {/* Shop / Guild Banner with Measured Contrast Scrim */}
      <div className="relative h-28 w-full overflow-hidden border-b border-white/10 shrink-0">
        <ResilientArtwork
          src={IMAGE_ASSETS.guildWorkbench}
          alt="Loja da Guilda dos Exploradores"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101C1F] via-[#101C1F]/70 to-transparent" />
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-100 leading-tight">
              {t('Loja da Guilda')}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {t('Converta pontos · Pokémon, Skins, Shiny & Treino')}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="block text-[11px] text-slate-400">{t('Moedas Coletadas')}</span>
            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-base font-bold text-amber-300">
              <GbaItemSprite item="nugget" size={16} />
              <span>{progress.coinsBank}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Score -> Coins Converter */}
      <section className="p-4 border-b border-white/10 bg-[#0D171A]/75">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <GbaItemSprite item="star_piece" size={20} />
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold text-slate-100 leading-tight">
                {t('Converter Pontos em Moedas')}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {smallStepPts.toLocaleString(locale)} pts = 10
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="block text-[11px] text-slate-400">Pts</span>
            <span className="font-mono-tabular text-sm font-bold text-emerald-300">
              {progress.unconvertedScore.toLocaleString(locale)} pts
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={progress.unconvertedScore < smallStepPts}
            onClick={() => onConvertScore(smallStepPts)}
            className={`min-h-[44px] px-2 rounded-xl text-xs font-mono-tabular font-semibold transition-colors flex flex-col items-center justify-center focus-visible:outline-2 focus-visible:outline-amber-400 ${
              progress.unconvertedScore >= smallStepPts
                ? 'bg-[#172A2F] hover:bg-[#1E363D] text-slate-100 border border-white/12 active:scale-95'
                : 'bg-white/5 text-slate-500 cursor-not-allowed'
            }`}
          >
            <span>{smallStepPts.toLocaleString('pt-BR')} pts</span>
            <span className="text-[10px] text-amber-300 inline-flex items-center gap-0.5">
              <ArrowRight className="w-2.5 h-2.5" aria-hidden="true" />
              +10
            </span>
          </button>

          <button
            type="button"
            disabled={progress.unconvertedScore < largeStepPts}
            onClick={() => onConvertScore(largeStepPts)}
            className={`min-h-[44px] px-2 rounded-xl text-xs font-mono-tabular font-semibold transition-colors flex flex-col items-center justify-center focus-visible:outline-2 focus-visible:outline-amber-400 ${
              progress.unconvertedScore >= largeStepPts
                ? 'bg-[#172A2F] hover:bg-[#1E363D] text-slate-100 border border-white/12 active:scale-95'
                : 'bg-white/5 text-slate-500 cursor-not-allowed'
            }`}
          >
            <span>{largeStepPts.toLocaleString('pt-BR')} pts</span>
            <span className="text-[10px] text-amber-300 inline-flex items-center gap-0.5">
              <ArrowRight className="w-2.5 h-2.5" aria-hidden="true" />
              +50
            </span>
          </button>

          <button
            type="button"
            disabled={maxConvertibleCoins <= 0}
            onClick={() => onConvertScore(progress.unconvertedScore)}
            className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold transition-colors flex flex-col items-center justify-center focus-visible:outline-2 focus-visible:outline-white ${
              maxConvertibleCoins > 0
                ? 'bg-amber-400 hover:bg-amber-300 text-[#0B1416] active:scale-95'
                : 'bg-white/5 text-slate-500 cursor-not-allowed'
            }`}
          >
            <span>Tudo</span>
            <span className="text-[10px] font-mono-tabular font-bold">
              +{maxConvertibleCoins} moedas
            </span>
          </button>
        </div>
      </section>

      {/* Shop Section Switcher */}
      <div className="px-4 pt-3 pb-2 border-b border-white/8">
        <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#0B1416] border border-white/8">
          <button
            type="button"
            onClick={() => handleSelectSection('gacha')}
            className={`min-h-[40px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center gap-0.5 ${
              section === 'gacha'
                ? 'bg-fuchsia-500/25 text-fuchsia-200 border border-fuchsia-400/45'
                : 'text-fuchsia-300/85 hover:text-fuchsia-200'
            }`}
          >
            <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{t('Gacha')}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectSection('pokemon')}
            className={`min-h-[40px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              section === 'pokemon'
                ? 'bg-[#192D32] text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Pokémon
          </button>
          <button
            type="button"
            onClick={() => handleSelectSection('skins')}
            className={`min-h-[40px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              section === 'skins'
                ? 'bg-[#192D32] text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('Skins')}
          </button>
          <button
            type="button"
            onClick={() => handleSelectSection('shiny')}
            className={`min-h-[40px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              section === 'shiny'
                ? 'bg-[#192D32] text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('Shiny')} ★
          </button>
          <button
            type="button"
            onClick={() => handleSelectSection('upgrades')}
            className={`min-h-[40px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              section === 'upgrades'
                ? 'bg-[#192D32] text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('Treino')}
          </button>
        </div>
      </div>

      {/* SECTION 0: POKÉMON GACHA CAPSULES */}
      {section === 'gacha' && (
        <div className="p-4 flex flex-col gap-3.5">
          {/* Gacha Banner Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B1416] border border-white/10">
            <button
              type="button"
              onClick={() => handleSelectGachaBanner('legendary')}
              className={`min-h-[44px] px-2.5 py-1.5 rounded-lg text-left transition-colors flex flex-col justify-center ${
                isLegendaryBanner
                  ? 'bg-gradient-to-r from-amber-500/25 to-purple-500/25 text-amber-200 border border-amber-300/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="font-display text-xs font-bold leading-tight flex items-center justify-between gap-1">
                <span>Cápsula Lendária</span>
                <span className="text-[10px] font-mono-tabular text-amber-300">
                  1.000
                </span>
              </span>
              <span className="text-[10px] text-slate-300/80 leading-tight mt-0.5">
                32 Pokémon · Mewtwo & Giratina
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectGachaBanner('classic')}
              className={`min-h-[44px] px-2.5 py-1.5 rounded-lg text-left transition-colors flex flex-col justify-center ${
                !isLegendaryBanner
                  ? 'bg-gradient-to-r from-fuchsia-500/25 to-sky-500/20 text-fuchsia-200 border border-fuchsia-400/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="font-display text-xs font-bold leading-tight flex items-center justify-between gap-1">
                <span>Cápsula Mítica</span>
                <span className="text-[10px] font-mono-tabular text-amber-300">
                  120
                </span>
              </span>
              <span className="text-[10px] text-slate-300/80 leading-tight mt-0.5">
                8 Pokémon · Arceus & Ditto
              </span>
            </button>
          </div>

          {/* Featured Banner */}
          <div
            className={`rounded-2xl border p-3.5 shadow-md ${
              isLegendaryBanner
                ? 'bg-gradient-to-br from-[#2B1F0B] via-[#1B1230] to-[#0E1924] border-yellow-300/40'
                : 'bg-gradient-to-br from-[#231433] via-[#152030] to-[#1A1A0E] border-amber-300/35'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  <span>
                    {isLegendaryBanner
                      ? 'Cápsula Lendária · 1.000 Moedas'
                      : 'Cápsula Mítica da Guilda'}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-slate-50 leading-tight mt-0.5">
                  {isLegendaryBanner ? 'Gacha Lendário (32 Pokémon)' : 'Gacha de Exploradores'}
                </h3>
                <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                  {isLegendaryBanner ? (
                    <>
                      10 Comuns, 10 Raros, 10 Épicos e 2 <strong className="text-yellow-300">Lendários</strong> exclusivos com mecânicas únicas! Repetidos devolvem moedas.
                    </>
                  ) : (
                    <>
                      Arceus foi removido da loja direta e agora é o prêmio <strong className="text-amber-300">Mítico</strong> do Gacha! Pokémon repetidos devolvem moedas extras.
                    </>
                  )}
                </p>
              </div>
              <span className="shrink-0 px-2 py-1 rounded-lg bg-black/35 border border-white/12 text-[11px] font-mono-tabular font-bold text-fuchsia-200">
                {gachaOwnedCount}/{activeGachaPool.length}
              </span>
            </div>

            {/* Highlighted Top Prizes */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(isLegendaryBanner
                ? (['mewtwo', 'giratina'] as StarterId[])
                : (['arceus', 'ditto'] as StarterId[])
              ).map((id) => {
                const st = STARTERS.find((s) => s.id === id);
                if (!st) return null;
                const entry = activeGachaPool.find((e) => e.starterId === id);
                if (!entry) return null;
                const meta = GACHA_RARITY_META[entry.rarity];
                const owned = progress.unlockedStarters.includes(id);
                const rawPct = (entry.weight / gachaTotalWeight) * 100;
                const pctLabel = rawPct < 5 ? `${rawPct.toFixed(1)}%` : `${Math.round(rawPct)}%`;
                const subtitle = owned
                  ? '✓ Obtido'
                  : id === 'mewtwo'
                    ? 'Colapso Telecinético'
                    : id === 'giratina'
                      ? 'Mundo Distorcido'
                      : id === 'arceus'
                        ? 'Prêmio Máximo'
                        : 'Transforma 50s';
                return (
                  <div
                    key={id}
                    className={`rounded-xl p-2 border ${meta.bgClass} ${meta.borderClass} flex items-center gap-2`}
                  >
                    <PokemonPortrait
                      dexId={st.dexId}
                      pokeApiSpriteId={st.pokeApiSpriteId}
                      name={st.name}
                      fallbackColor={st.fallbackColor}
                      emotion="Happy"
                      size="sm"
                      className="w-9 h-9 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className={`block text-[10px] font-bold uppercase leading-none ${meta.textClass}`}>
                        {meta.label} · {pctLabel}
                      </span>
                      <span className="block font-display text-xs font-bold text-slate-100 truncate mt-0.5">
                        {st.name}
                      </span>
                      <span className="block text-[10px] text-slate-300 leading-none truncate mt-0.5">
                        {subtitle}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pull Action Buttons */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={progress.coinsBank < activeSingleCost}
                onClick={() => handleTriggerGacha(1)}
                className={`min-h-[48px] px-3 rounded-xl font-display font-bold text-xs flex flex-col items-center justify-center transition-all focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  progress.coinsBank >= activeSingleCost
                    ? 'bg-[#1D353B] hover:bg-[#25454D] text-slate-100 border border-sky-300/35 active:scale-95'
                    : 'bg-white/5 text-slate-500 cursor-not-allowed'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Gift className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                  <span>1× Invocar</span>
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-mono-tabular text-amber-300">
                  <GbaItemSprite item="nugget" size={12} />
                  <span>{activeSingleCost.toLocaleString('pt-BR')}</span>
                </span>
              </button>

              <button
                type="button"
                disabled={progress.coinsBank < activeMultiCost}
                onClick={() => handleTriggerGacha(5)}
                className={`min-h-[48px] px-3 rounded-xl font-display font-bold text-xs flex flex-col items-center justify-center transition-all focus-visible:outline-2 focus-visible:outline-white ${
                  progress.coinsBank >= activeMultiCost
                    ? isLegendaryBanner
                      ? 'bg-gradient-to-r from-yellow-400 via-amber-400 to-purple-400 hover:from-yellow-300 hover:to-purple-300 text-[#0B1416] shadow-md active:scale-95'
                      : 'bg-gradient-to-r from-amber-400 to-fuchsia-400 hover:from-amber-300 hover:to-fuchsia-300 text-[#0B1416] shadow-md active:scale-95'
                    : 'bg-white/5 text-slate-500 cursor-not-allowed'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>5× Invocar</span>
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-mono-tabular font-bold">
                  <GbaItemSprite item="nugget" size={12} />
                  <span>
                    {activeMultiCost.toLocaleString('pt-BR')} (-{activeMultiDiscount})
                  </span>
                </span>
              </button>
            </div>
          </div>

          {/* Latest Roll Results */}
          {lastGachaRoll && (
            <div
              key={gachaRollNonce}
              className="rounded-xl bg-[#0B1417] border border-amber-300/30 p-3 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-bold text-amber-300">
                  Resultado da Invocação ({lastGachaRoll.results.length}×)
                </span>
                {lastGachaRoll.totalRefund > 0 && (
                  <span className="text-[11px] font-mono-tabular text-emerald-300">
                    +{lastGachaRoll.totalRefund.toLocaleString('pt-BR')} moedas de reembolso
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                {lastGachaRoll.results.map((res, idx) => {
                  const meta = GACHA_RARITY_META[res.rarity];
                  const isEquipped = progress.selectedStarter === res.starter.id;
                  return (
                    <div
                      key={`${res.starter.id}-${idx}`}
                      className={`rounded-xl p-2 border ${meta.bgClass} ${meta.borderClass} flex items-center justify-between gap-2`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PokemonPortrait
                          dexId={res.starter.dexId}
                          pokeApiSpriteId={res.starter.pokeApiSpriteId}
                          name={res.starter.name}
                          fallbackColor={res.starter.fallbackColor}
                          emotion="Happy"
                          size="sm"
                          className="w-10 h-10 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-display text-sm font-bold text-slate-50">
                              {res.starter.name}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase border ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                            >
                              {meta.label}
                            </span>
                            {res.isNew ? (
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase bg-emerald-500/25 text-emerald-200 border border-emerald-400/50">
                                NOVO!
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono-tabular text-amber-300 font-semibold">
                                Repetido · +{res.refundCoins.toLocaleString('pt-BR')} moedas
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-300 truncate mt-0.5">
                            {res.starter.signatureMoveName} · Super: {res.starter.superMoveName}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectOrUnlockStarter(res.starter.id)}
                        className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold shrink-0 transition-colors ${
                          isEquipped
                            ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                            : 'bg-[#172A2F] hover:bg-[#1F373E] text-slate-100 border border-white/15'
                        }`}
                      >
                        {isEquipped ? 'Ativo' : 'Equipar'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full Gacha Pool & Drop Rates */}
          <div className="rounded-xl bg-[#0D171A] border border-white/10 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h4 className="font-display text-xs font-bold text-slate-200">
                Pokémon Possíveis ({activeGachaPool.length}) & Chances
              </h4>
              <span className="text-[10px] text-slate-400">
                Total 100%
              </span>
            </div>

            {isLegendaryBanner && (
              <div className="grid grid-cols-5 gap-1 mb-2.5">
                {(
                  [
                    { id: 'all', label: 'Todos' },
                    { id: 'legendary', label: 'Lend.' },
                    { id: 'epic', label: 'Épico' },
                    { id: 'rare', label: 'Raro' },
                    { id: 'common', label: 'Comum' },
                  ] as const
                ).map((tab) => {
                  const active = gachaRarityFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        if (gachaRarityFilter !== tab.id) {
                          soundEngine.playUi('filter_select');
                          setGachaRarityFilter(tab.id);
                        }
                      }}
                      className={`min-h-[30px] px-1 rounded-lg text-[10px] font-semibold transition-colors ${
                        active
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-300/45'
                          : 'bg-[#081012] text-slate-400 hover:text-slate-200 border border-white/5'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="divide-y divide-white/8">
              {filteredGachaPool.map((entry) => {
                const st = STARTERS.find((s) => s.id === entry.starterId);
                if (!st) return null;
                const meta = GACHA_RARITY_META[entry.rarity];
                const owned = progress.unlockedStarters.includes(st.id);
                const selected = progress.selectedStarter === st.id;
                const rawPct = (entry.weight / gachaTotalWeight) * 100;
                const chanceLabel =
                  rawPct < 5 ? `${rawPct.toFixed(1)}%` : `${Math.round(rawPct)}%`;
                const dupRefund = isLegendaryBanner
                  ? GACHA2_DUPLICATE_REFUNDS[entry.rarity]
                  : meta.duplicateRefund;

                return (
                  <div
                    key={st.id}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PokemonPortrait
                        dexId={st.dexId}
                        pokeApiSpriteId={st.pokeApiSpriteId}
                        name={st.name}
                        fallbackColor={st.fallbackColor}
                        emotion={owned ? 'Happy' : 'Normal'}
                        size="sm"
                        className={`w-9 h-9 shrink-0 ${owned ? '' : 'opacity-75'}`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-display text-xs font-bold text-slate-100">
                            {st.name}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                          >
                            {meta.label} · {chanceLabel}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-300 truncate mt-0.5">
                          {st.signatureMoveName} · Super: {st.superMoveName}
                        </p>
                        {isLegendaryBanner && (
                          <p className="text-[10px] text-slate-400 leading-snug line-clamp-2 mt-0.5">
                            {st.superMoveDesc}
                          </p>
                        )}
                      </div>
                    </div>

                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onSelectOrUnlockStarter(st.id)}
                        className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold shrink-0 inline-flex items-center gap-1 transition-colors ${
                          selected
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-[#172A2F] hover:bg-[#1F373E] text-slate-100 border border-white/10'
                        }`}
                      >
                        {selected ? (
                          <>
                            <Check className="w-3 h-3" aria-hidden="true" />
                            <span>Ativo</span>
                          </>
                        ) : (
                          <span>Equipar</span>
                        )}
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
                        +{dupRefund} rep.
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 1: PLAYABLE POKÉMON CATALOG */}
      {section === 'pokemon' && (
        <div className="p-4 flex flex-col gap-3">
          {/* Gacha Shortcut Banner */}
          <button
            type="button"
            onClick={() => handleSelectSection('gacha')}
            className="w-full rounded-xl bg-gradient-to-r from-fuchsia-500/16 via-[#192330] to-amber-400/14 border border-fuchsia-400/35 hover:border-amber-300/55 px-3 py-2.5 flex items-center justify-between gap-2 text-left transition-colors"
          >
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Arceus, Ditto e +6 Exclusivos no Gacha ({gachaOwnedCount}/{GACHA_POOL.length})</span>
              </div>
              <p className="text-[11px] text-slate-300 truncate mt-0.5">
                Abra a aba Gacha para invocar Arceus, Ditto, Magnemite, Zorua, Shinx e mais!
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          </button>

          {/* Pokémon Search & Elemental Type Icon Filter */}
          <div className="flex flex-col gap-1.5">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={pokemonQuery}
                onChange={(e) => setPokemonQuery(e.target.value)}
                placeholder="Pesquisar Pokémon, tipo ou golpe..."
                aria-label="Pesquisar Pokémon na loja"
                className="w-full min-h-[36px] pl-8 pr-8 rounded-xl bg-[#0B1417] border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
              />
              {pokemonQuery && (
                <button
                  type="button"
                  onClick={() => setPokemonQuery('')}
                  aria-label="Limpar pesquisa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-0.5 rounded"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <PokemonTypeFilterBar
              types={shopAvailableTypes}
              selectedType={pokemonTypeFilter}
              onSelectType={(next) => {
                soundEngine.playUi('filter_select');
                setPokemonTypeFilter(next);
              }}
              compact
            />
          </div>

          {filteredShopStarters.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Nenhum Pokémon encontrado com esse filtro.
            </div>
          ) : (
          <div className="divide-y divide-white/8">
          {filteredShopStarters.map((starter) => {
            const unlocked = progress.unlockedStarters.includes(starter.id);
            const selected = progress.selectedStarter === starter.id;
            const canAfford = progress.coinsBank >= starter.unlockCost;
            const starterUpgrades = getPokemonUpgrades(progress, starter.id);
            const totalTrain = getPokemonTotalTrainingLevel(progress, starter.id);
            const effectiveHp = starter.baseHp + starterUpgrades.vitality * 15;
            const visual = resolveStarterVisual(
              progress,
              starter.id,
              selected && progress.selectedShiny
            );
            const ballIcon =
              starter.unlockCost >= 300
                ? 'masterball'
                : starter.unlockCost >= 180
                  ? 'ultraball'
                  : 'pokeball';
            const rarityMeta = starter.gachaRarity
              ? GACHA_RARITY_META[starter.gachaRarity]
              : null;

            return (
              <div
                key={starter.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PokemonPortrait
                    dexId={unlocked ? visual.dexId : starter.dexId}
                    pokeApiSpriteId={
                      unlocked ? visual.pokeApiSpriteId : starter.pokeApiSpriteId
                    }
                    name={unlocked ? visual.displayName : starter.name}
                    fallbackColor={unlocked ? visual.fallbackColor : starter.fallbackColor}
                    emotion={selected ? 'Happy' : 'Normal'}
                    isShiny={selected && progress.selectedShiny}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-display font-bold text-sm text-slate-100">
                        {unlocked ? visual.displayName : starter.name}
                      </span>
                      <GbaTypePlate type={starter.pokemonType} compact />
                      {rarityMeta && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${rarityMeta.bgClass} ${rarityMeta.borderClass} ${rarityMeta.textClass}`}
                        >
                          {rarityMeta.label}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 truncate mt-0.5 flex items-center gap-1">
                      <RpgStatIcon icon="attack" size={12} />
                      <span className="truncate">{starter.signatureMoveName}</span>
                      <span className="text-slate-500">·</span>
                      <RpgStatIcon icon="hp" size={12} />
                      <span className="font-mono-tabular shrink-0">{effectiveHp} HP</span>
                      {unlocked && totalTrain > 0 ? (
                        <span className="text-emerald-300 font-mono-tabular shrink-0 inline-flex items-center gap-0.5">
                          · <RpgStatIcon icon="stats" size={11} /> Nv.{totalTrain}
                        </span>
                      ) : null}
                    </p>
                    <p
                      className="text-[11px] text-sky-300/90 truncate flex items-center gap-1"
                      title={starter.superMoveDesc}
                    >
                      <RpgStatIcon icon="star" size={12} />
                      <span className="truncate">Super: {starter.superMoveName}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!unlocked && !canAfford}
                  onClick={() => onSelectOrUnlockStarter(starter.id)}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    selected
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : unlocked
                        ? 'bg-[#172A2F] hover:bg-[#1F373E] text-slate-100 border border-white/10'
                        : canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-[#0B1416] active:scale-95'
                          : 'bg-white/6 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {selected ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ativo</span>
                    </>
                  ) : unlocked ? (
                    <span>Equipar</span>
                  ) : (
                    <>
                      <GbaItemSprite item={ballIcon} size={15} />
                      <span className="font-mono-tabular">{starter.unlockCost}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
          </div>
          )}
        </div>
      )}

      {/* SECTION 2: EVOLUTION, MEGA, GIGANTAMAX & SHINY SKINS */}
      {section === 'skins' && (
        <div className="p-4 flex flex-col gap-3">
          <p className="text-xs text-slate-300 leading-relaxed">
            Alcance{' '}
            <strong className="text-amber-300">
              {SKIN_UNLOCK_SCORE_THRESHOLD.toLocaleString('pt-BR')} pts
            </strong>{' '}
            acumulados com um Pokémon para desbloquear suas{' '}
            <strong className="text-emerald-300">Evoluções</strong>,{' '}
            <strong className="text-fuchsia-300">Megas</strong> e{' '}
            <strong className="text-rose-300">Gigantamax</strong>. Alterne para{' '}
            <strong className="text-amber-300">★ Shiny</strong> para visualizar e equipar todas as skins brilhantes.
          </p>

          {/* Unlocked Pokémon Selector for Skins */}
          <div className="rounded-xl bg-[#0D171A] border border-white/10 p-3">
            <div className="grid grid-cols-4 gap-1.5">
              {unlockedStartersList.map((st) => {
                const isSelectedForSkins = st.id === effectiveSkinStarter.id;
                const stScore = getPokemonAccumulatedScore(progress, st.id);
                const stSkinsOpen = areSkinsUnlockedForStarter(progress, st.id);
                const stHasShiny = progress.unlockedShinies.includes(st.id);
                const stShowShiny = skinPreviewShiny || (progress.selectedStarter === st.id && progress.selectedShiny && stHasShiny);
                const stVis = resolveStarterVisual(progress, st.id, stShowShiny);

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleSelectSkinStarter(st.id)}
                    title={`${st.name}: ${stScore.toLocaleString('pt-BR')} / ${SKIN_UNLOCK_SCORE_THRESHOLD.toLocaleString('pt-BR')} pts`}
                    className={`relative min-h-[54px] p-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      isSelectedForSkins
                        ? 'bg-[#1A3035] border-amber-400 shadow-sm'
                        : 'bg-[#122024] border-white/8 hover:border-white/22'
                    }`}
                  >
                    <PokemonPortrait
                      dexId={stVis.dexId}
                      pokeApiSpriteId={stVis.pokeApiSpriteId}
                      name={stVis.displayName}
                      fallbackColor={
                        stShowShiny ? stVis.shinyFallbackColor : stVis.fallbackColor
                      }
                      emotion={isSelectedForSkins ? 'Happy' : 'Normal'}
                      isShiny={stShowShiny}
                      size="sm"
                      className="w-8 h-8"
                    />
                    <span className="text-[10px] font-medium text-slate-200 truncate w-full text-center leading-tight">
                      {st.name}
                    </span>
                    {stSkinsOpen ? (
                      <span
                        className="absolute top-0.5 right-1 text-[9px] font-bold text-emerald-300 leading-none"
                        aria-label="Skins liberadas"
                      >
                        ✓
                      </span>
                    ) : stScore > 0 ? (
                      <span className="absolute top-0.5 right-1 text-[8px] font-mono-tabular text-amber-300/90 leading-none">
                        {Math.floor(stScore / 1000)}k
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Selected Pokémon 10,000-pt Unlock Progress Bar, Preview Mode & Base Reset */}
            <div className="mt-2.5 pt-2.5 border-t border-white/8">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PokemonPortrait
                    dexId={skinStarterVisual.dexId}
                    pokeApiSpriteId={skinStarterVisual.pokeApiSpriteId}
                    name={skinStarterVisual.displayName}
                    fallbackColor={
                      skinPreviewShiny
                        ? skinStarterVisual.shinyFallbackColor
                        : skinStarterVisual.fallbackColor
                    }
                    emotion="Happy"
                    isShiny={skinPreviewShiny}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`font-display font-bold text-sm truncate ${
                          skinPreviewShiny ? 'text-amber-200' : 'text-slate-100'
                        }`}
                      >
                        {skinStarterVisual.displayName}
                        {skinPreviewShiny ? ' ★' : ''}
                      </span>
                      <GbaTypePlate type={effectiveSkinStarter.pokemonType} compact />
                    </div>
                    <p
                      className={`text-[11px] font-mono-tabular mt-0.5 ${
                        skinStarterUnlocked ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {skinStarterUnlocked
                        ? `Skins liberadas · ${skinStarterScore.toLocaleString('pt-BR')} pts`
                        : `${skinStarterScore.toLocaleString('pt-BR')} / ${SKIN_UNLOCK_SCORE_THRESHOLD.toLocaleString('pt-BR')} pts`}
                    </p>
                  </div>
                </div>

                {skinStarterEquippedSkin && (
                  <button
                    type="button"
                    onClick={() => onClearSkin(effectiveSkinStarter.id)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#172A2F] hover:bg-[#1F373E] border border-white/12 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Usar Base</span>
                  </button>
                )}
              </div>

              {!skinStarterUnlocked && (
                <div className="mt-2 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${skinStarterProgressPct}%` }}
                  />
                </div>
              )}

              {/* Normal vs Shiny Skin Live Preview Switcher */}
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  Visualização das skins
                </span>
                <div className="inline-grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#091214] border border-white/10">
                  <button
                    type="button"
                    onClick={() => handleSelectSkinPreviewMode('normal')}
                    className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-semibold transition-colors ${
                      !skinPreviewShiny
                        ? 'bg-[#192D32] text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSkinPreviewMode('shiny')}
                    className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors ${
                      skinPreviewShiny
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                        : 'text-slate-400 hover:text-amber-200'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    <span>Shiny</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Featured Base + All-Forms Shiny Skin Card */}
          <div className="rounded-xl bg-amber-400/8 border border-amber-300/30 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <PokemonPortrait
                dexId={effectiveSkinStarter.dexId}
                pokeApiSpriteId={effectiveSkinStarter.pokeApiSpriteId}
                name={effectiveSkinStarter.name}
                fallbackColor={effectiveSkinStarter.shinyFallbackColor}
                emotion="Happy"
                isShiny
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-display font-bold text-sm text-amber-200 leading-tight">
                    {effectiveSkinStarter.name} Shiny
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md border text-[10px] font-semibold leading-none bg-amber-400/20 text-amber-200 border-amber-300/45">
                    ★ Shiny · +5% pts
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                  Libera a versão Shiny da forma base + todas as {starterSkins.length} Evoluções, Megas e G-Max.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!skinStarterHasShiny && !canAffordSkinStarterShiny}
              onClick={() => onUnlockOrToggleShiny(effectiveSkinStarter.id)}
              className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                isActiveSkinStarterShiny
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-300/55'
                  : skinStarterHasShiny
                    ? 'bg-[#172A2F] hover:bg-[#1F373E] text-amber-200 border border-amber-400/30'
                    : canAffordSkinStarterShiny
                      ? 'bg-amber-400 hover:bg-amber-300 text-[#0B1416] active:scale-95'
                      : 'bg-white/6 text-slate-500 cursor-not-allowed'
              }`}
            >
              {isActiveSkinStarterShiny ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ativa ★</span>
                </>
              ) : skinStarterHasShiny ? (
                <span>Ativar ★</span>
              ) : (
                <>
                  <GbaItemSprite item="star_piece" size={14} />
                  <span className="font-mono-tabular">
                    {effectiveSkinStarter.shinyCost}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Skin Catalog for Selected Pokémon */}
          <div className="divide-y divide-white/8">
            {starterSkins.map((skin) => {
              const owned = progress.unlockedSkins.includes(skin.id);
              const isEquippedOnStarter =
                progress.selectedSkins?.[effectiveSkinStarter.id] === skin.id;
              const isActiveInCurrentMode =
                isEquippedOnStarter &&
                progress.selectedStarter === effectiveSkinStarter.id &&
                (!skinStarterHasShiny ||
                  (skinPreviewShiny ? progress.selectedShiny : !progress.selectedShiny));
              const canBuy =
                !owned && skinStarterUnlocked && progress.coinsBank >= skin.cost;
              const preferShinyArg = skinPreviewShiny && skinStarterHasShiny;

              return (
                <div
                  key={skin.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <PokemonPortrait
                      dexId={skin.dexId}
                      pokeApiSpriteId={skin.pokeApiSpriteId}
                      name={skin.name}
                      fallbackColor={
                        skinPreviewShiny ? skin.shinyFallbackColor : skin.fallbackColor
                      }
                      emotion="Normal"
                      isShiny={skinPreviewShiny}
                      size="md"
                      className={!owned && !skinStarterUnlocked ? 'opacity-60' : ''}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`font-display font-bold text-sm leading-tight ${
                            skinPreviewShiny ? 'text-amber-200' : 'text-slate-100'
                          }`}
                        >
                          {skin.name}
                          {skinPreviewShiny ? ' Shiny' : ''}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md border text-[10px] font-semibold leading-none ${
                            SKIN_CATEGORY_STYLES[skin.category]
                          }`}
                        >
                          {skin.category === 'gigantamax'
                            ? 'G-Max · Tam. Normal'
                            : skin.categoryLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug line-clamp-2">
                        {skin.description}
                      </p>
                      {skinPreviewShiny && !skinStarterHasShiny && (
                        <p className="text-[10px] text-amber-300/90 mt-0.5">
                          Desbloqueie {effectiveSkinStarter.name} Shiny acima para jogar em Shiny.
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!owned && (!skinStarterUnlocked || !canBuy)}
                    onClick={() => onUnlockOrEquipSkin(skin.id, preferShinyArg)}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      isActiveInCurrentMode
                        ? preferShinyArg
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-300/50'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/45'
                        : owned
                          ? preferShinyArg
                            ? 'bg-[#172A2F] hover:bg-[#1F373E] text-amber-200 border border-amber-400/30'
                            : 'bg-[#172A2F] hover:bg-[#1F373E] text-slate-100 border border-white/12'
                          : !skinStarterUnlocked
                            ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                            : canBuy
                              ? 'bg-amber-400 hover:bg-amber-300 text-[#0B1416] active:scale-95'
                              : 'bg-white/6 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isActiveInCurrentMode ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{preferShinyArg ? 'Ativa ★' : 'Ativa'}</span>
                      </>
                    ) : owned ? (
                      <span>{preferShinyArg ? 'Equipar ★' : 'Equipar'}</span>
                    ) : !skinStarterUnlocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>10k pts</span>
                      </>
                    ) : (
                      <>
                        <GbaItemSprite item="star_piece" size={14} />
                        <span className="font-mono-tabular">{skin.cost}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 3: SHINY POKÉMON & SHINY SKINS STORE */}
      {section === 'shiny' && (
        <div className="p-4 flex flex-col gap-3">
          <p className="text-xs text-slate-300 leading-relaxed">
            Versões <strong className="text-amber-300">Shiny</strong> aplicam cores brilhantes oficiais na forma base e em todas as{' '}
            <strong className="text-amber-200">Evoluções, Megas e Gigantamax</strong>, exibem aura estelar na arena e concedem{' '}
            <strong className="text-emerald-300">+5% de pontuação</strong> no Ranking.
          </p>

          {/* Shiny Sub-Tab Switcher: Base Starters vs All Shiny Skins */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B1416] border border-white/8">
            <button
              type="button"
              onClick={() => handleSelectShinySubTab('starters')}
              className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                shinySubTab === 'starters'
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Iniciais ({progress.unlockedShinies.length}/{STARTERS.length})
            </button>
            <button
              type="button"
              onClick={() => handleSelectShinySubTab('skins')}
              className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                shinySubTab === 'skins'
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Skins Shiny ({POKEMON_SKINS.length})
            </button>
          </div>

          {shinySubTab === 'starters' && (
            <div className="divide-y divide-white/8">
              {STARTERS.map((starter) => {
                const baseUnlocked = progress.unlockedStarters.includes(starter.id);
                const shinyUnlocked = progress.unlockedShinies.includes(starter.id);
                const equippedSkin = getEquippedSkinForStarter(progress, starter.id);
                const isActiveShiny =
                  progress.selectedStarter === starter.id && progress.selectedShiny;
                const canAfford = baseUnlocked && progress.coinsBank >= starter.shinyCost;
                const skinCount = getSkinsForStarter(starter.id).length;

                return (
                  <div
                    key={starter.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PokemonPortrait
                        dexId={equippedSkin ? equippedSkin.dexId : starter.dexId}
                        pokeApiSpriteId={
                          equippedSkin
                            ? equippedSkin.pokeApiSpriteId
                            : starter.pokeApiSpriteId
                        }
                        name={equippedSkin ? equippedSkin.name : starter.name}
                        fallbackColor={
                          equippedSkin
                            ? equippedSkin.shinyFallbackColor
                            : starter.shinyFallbackColor
                        }
                        emotion="Happy"
                        isShiny
                        size="md"
                        className={baseUnlocked ? '' : 'opacity-50 grayscale'}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-display font-bold text-sm text-amber-200 truncate">
                            {starter.name} Shiny
                          </span>
                          {equippedSkin && (
                            <span className="text-[10px] text-amber-300/85 truncate">
                              · {equippedSkin.name}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <GbaTypePlate type={starter.pokemonType} compact />
                          <span className="text-[11px] text-slate-400">
                            {baseUnlocked
                              ? `+${skinCount} skins Shiny · +5% pts`
                              : 'Libere o base primeiro'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!baseUnlocked || (!shinyUnlocked && !canAfford)}
                      onClick={() => onUnlockOrToggleShiny(starter.id)}
                      className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                        !baseUnlocked
                          ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                          : isActiveShiny
                            ? 'bg-amber-400/20 text-amber-200 border border-amber-300/50'
                            : shinyUnlocked
                              ? 'bg-[#172A2F] hover:bg-[#1F373E] text-amber-200 border border-amber-400/25'
                              : canAfford
                                ? 'bg-amber-400 hover:bg-amber-300 text-[#0B1416] active:scale-95'
                                : 'bg-white/6 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {!baseUnlocked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Bloq.</span>
                        </>
                      ) : isActiveShiny ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Shiny Ativo</span>
                        </>
                      ) : shinyUnlocked ? (
                        <span>Usar Shiny</span>
                      ) : (
                        <>
                          <GbaItemSprite item="star_piece" size={14} />
                          <span className="font-mono-tabular">{starter.shinyCost}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {shinySubTab === 'skins' && (
            <div className="flex flex-col gap-3">
              {/* Compact Starter Filter Strip for Shiny Skins */}
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => handleSelectShinySkinFilter('all')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                    shinySkinFilter === 'all'
                      ? 'bg-amber-400/20 text-amber-200 border-amber-300/50'
                      : 'bg-[#0D171A] text-slate-400 border-white/8 hover:text-slate-200'
                  }`}
                >
                  Todos ({POKEMON_SKINS.length})
                </button>
                {STARTERS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleSelectShinySkinFilter(st.id)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      shinySkinFilter === st.id
                        ? 'bg-amber-400/20 text-amber-200 border-amber-300/50'
                        : 'bg-[#0D171A] text-slate-400 border-white/8 hover:text-slate-200'
                    }`}
                  >
                    {st.name}
                  </button>
                ))}
              </div>

              {/* All Shiny Skins Catalog */}
              <div className="divide-y divide-white/8">
                {shinySkinsFiltered.map((skin) => {
                  const starter =
                    STARTERS.find((s) => s.id === skin.starterId) ?? STARTERS[0];
                  const baseUnlocked = progress.unlockedStarters.includes(starter.id);
                  const hasShiny = progress.unlockedShinies.includes(starter.id);
                  const skinsUnlocked = areSkinsUnlockedForStarter(progress, starter.id);
                  const ownedSkin = progress.unlockedSkins.includes(skin.id);
                  const isActiveShinySkin =
                    progress.selectedStarter === starter.id &&
                    progress.selectedShiny &&
                    hasShiny &&
                    progress.selectedSkins?.[starter.id] === skin.id;
                  const canBuySkin =
                    baseUnlocked && skinsUnlocked && progress.coinsBank >= skin.cost;
                  const canBuyShiny =
                    baseUnlocked && progress.coinsBank >= starter.shinyCost;

                  let buttonDisabled = false;
                  let handleClick = () => {};
                  let buttonStyle = '';
                  let buttonContent: ReactNode = null;

                  if (!baseUnlocked) {
                    buttonDisabled = true;
                    buttonStyle = 'bg-white/5 text-slate-500 cursor-not-allowed';
                    buttonContent = (
                      <>
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Bloq.</span>
                      </>
                    );
                  } else if (ownedSkin && hasShiny) {
                    handleClick = () => onUnlockOrEquipSkin(skin.id, true);
                    buttonStyle = isActiveShinySkin
                      ? 'bg-amber-400/20 text-amber-200 border border-amber-300/55'
                      : 'bg-[#172A2F] hover:bg-[#1F373E] text-amber-200 border border-amber-400/30';
                    buttonContent = isActiveShinySkin ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ativa ★</span>
                      </>
                    ) : (
                      <span>Equipar ★</span>
                    );
                  } else if (ownedSkin && !hasShiny) {
                    buttonDisabled = !canBuyShiny;
                    handleClick = () => onUnlockOrToggleShiny(starter.id);
                    buttonStyle = canBuyShiny
                      ? 'bg-amber-400 hover:bg-amber-300 text-[#0B1416] active:scale-95'
                      : 'bg-white/6 text-slate-500 cursor-not-allowed';
                    buttonContent = (
                      <>
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="font-mono-tabular">{starter.shinyCost}</span>
                      </>
                    );
                  } else if (!skinsUnlocked) {
                    buttonDisabled = true;
                    buttonStyle = 'bg-white/5 text-slate-500 cursor-not-allowed';
                    buttonContent = (
                      <>
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>10k pts</span>
                      </>
                    );
                  } else {
                    buttonDisabled = !canBuySkin;
                    handleClick = () =>
                      onUnlockOrEquipSkin(skin.id, hasShiny ? true : undefined);
                    buttonStyle = canBuySkin
                      ? 'bg-amber-400 hover:bg-amber-300 text-[#0B1416] active:scale-95'
                      : 'bg-white/6 text-slate-500 cursor-not-allowed';
                    buttonContent = (
                      <>
                        <GbaItemSprite item="star_piece" size={14} />
                        <span className="font-mono-tabular">{skin.cost}</span>
                      </>
                    );
                  }

                  return (
                    <div
                      key={skin.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <PokemonPortrait
                          dexId={skin.dexId}
                          pokeApiSpriteId={skin.pokeApiSpriteId}
                          name={skin.name}
                          fallbackColor={skin.shinyFallbackColor}
                          emotion="Normal"
                          isShiny
                          size="md"
                          className={!baseUnlocked ? 'opacity-50 grayscale' : ''}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-display font-bold text-sm text-amber-200 leading-tight">
                              {skin.name} Shiny
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded-md border text-[10px] font-semibold leading-none ${
                                SKIN_CATEGORY_STYLES[skin.category]
                              }`}
                            >
                              {skin.category === 'gigantamax'
                                ? 'G-Max'
                                : skin.categoryLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                            {!baseUnlocked
                              ? `Libere ${starter.name} na aba Pokémon`
                              : ownedSkin && !hasShiny
                                ? `Skin comprada · Ative ${starter.name} Shiny`
                                : !skinsUnlocked
                                  ? `10k pts com ${starter.name}${hasShiny ? ' · ★ Shiny liberado' : ''}`
                                  : hasShiny
                                    ? `${starter.name} · ★ Shiny liberado (+5% pts)`
                                    : `${starter.name} · Requer também ${starter.name} Shiny`}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={buttonDisabled}
                        onClick={handleClick}
                        className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${buttonStyle}`}
                      >
                        {buttonContent}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: INDIVIDUAL PER-POKÉMON TRAINING */}
      {section === 'upgrades' && (
        <div className="p-4 flex flex-col gap-3">
          {/* Individual Pokémon Selector */}
          <div className="rounded-xl bg-[#0D171A] border border-white/10 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-slate-200">
                Treino individual por Pokémon
              </span>
              <span className="text-[11px] font-mono-tabular text-amber-300">
                Nv. {trainedTotalLevel}/{MAX_POKEMON_TRAINING_LEVEL}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {unlockedStartersList.map((st) => {
                const isSelectedForTrain = st.id === effectiveTrainingStarter.id;
                const stTotal = getPokemonTotalTrainingLevel(progress, st.id);
                const stHasShiny = progress.unlockedShinies.includes(st.id);
                const showShiny =
                  progress.selectedStarter === st.id
                    ? progress.selectedShiny && stHasShiny
                    : stHasShiny;

                const stVisual = resolveStarterVisual(progress, st.id, showShiny);

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleSelectTrainingStarter(st.id)}
                    title={`Treinar ${st.name} (Nv. ${stTotal}/${MAX_POKEMON_TRAINING_LEVEL})`}
                    className={`relative min-h-[54px] p-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      isSelectedForTrain
                        ? 'bg-[#1A3035] border-amber-400 shadow-sm'
                        : 'bg-[#122024] border-white/8 hover:border-white/22'
                    }`}
                  >
                    <PokemonPortrait
                      dexId={stVisual.dexId}
                      pokeApiSpriteId={stVisual.pokeApiSpriteId}
                      name={st.name}
                      fallbackColor={
                        showShiny
                          ? stVisual.shinyFallbackColor
                          : stVisual.fallbackColor
                      }
                      emotion={isSelectedForTrain ? 'Determined' : 'Normal'}
                      isShiny={showShiny}
                      size="sm"
                      className="w-8 h-8"
                    />
                    <span className="text-[10px] font-medium text-slate-200 truncate w-full text-center leading-tight">
                      {st.name}
                    </span>
                    {stTotal > 0 && (
                      <span className="absolute top-0.5 right-1 text-[9px] font-mono-tabular font-bold text-emerald-300 leading-none">
                        {stTotal}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Trained Pokémon Summary Strip */}
            <div className="mt-2.5 pt-2.5 border-t border-white/8 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <PokemonPortrait
                  dexId={trainedVisual.dexId}
                  pokeApiSpriteId={trainedVisual.pokeApiSpriteId}
                  name={trainedVisual.displayName}
                  fallbackColor={
                    trainedStarterUsesShiny
                      ? trainedVisual.shinyFallbackColor
                      : trainedVisual.fallbackColor
                  }
                  emotion="Determined"
                  isShiny={trainedStarterUsesShiny}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display font-bold text-sm text-slate-100 truncate">
                      {trainedVisual.displayName}
                    </span>
                    <GbaTypePlate type={effectiveTrainingStarter.pokemonType} compact />
                  </div>
                  <p className="text-[11px] font-mono-tabular text-slate-300 mt-0.5 truncate">
                    {effectiveTrainingStarter.baseHp + trainedUpgrades.vitality * 15} HP · +
                    {trainedUpgrades.power * 10}% Dano · +{trainedUpgrades.agility * 6}% Vel.
                  </p>
                </div>
              </div>

              {isTrainedStarterEquipped ? (
                <span className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-semibold text-emerald-300 inline-flex items-center gap-1 shrink-0">
                  <Check className="w-3 h-3" aria-hidden="true" />
                  <span>Ativo</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectOrUnlockStarter(effectiveTrainingStarter.id)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#172A2F] hover:bg-[#1F373E] border border-white/12 text-[11px] font-semibold text-slate-100 shrink-0 transition-colors"
                >
                  Equipar
                </button>
              )}
            </div>
          </div>

          {/* Per-Pokémon Upgrade List */}
          <div className="divide-y divide-white/8">
            {GUILD_UPGRADES.map((upg) => {
              const level = trainedUpgrades[upg.id];
              const isMax = level >= upg.maxLevel;
              const cost = getGuildUpgradeCost(upg, level);
              const canAfford = !isMax && progress.coinsBank >= cost;

              return (
                <div
                  key={`${effectiveTrainingStarter.id}-${upg.id}`}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-[#142327] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                      <GbaItemSprite item={upg.itemIcon} size={22} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="font-semibold text-sm text-slate-100 truncate">
                          {upg.name}
                        </span>
                        <span className="text-xs font-mono-tabular text-emerald-300 shrink-0">
                          Nv. {level}/{upg.maxLevel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                        {upg.description}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex gap-1" aria-hidden="true">
                          {Array.from({ length: upg.maxLevel }).map((_, i) => (
                            <span
                              key={i}
                              className={`h-1.5 w-3.5 rounded-xs ${
                                i < level ? 'bg-amber-400' : 'bg-white/12'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-mono-tabular text-slate-300">
                          {upg.effectLabel(level)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onBuyUpgrade(effectiveTrainingStarter.id, upg.id)}
                    disabled={!canAfford}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      isMax
                        ? 'bg-white/6 text-slate-400 cursor-default'
                        : canAfford
                          ? 'bg-amber-400 text-[#0B1416] hover:bg-amber-300 active:scale-95'
                          : 'bg-white/6 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isMax ? (
                      <span>Máximo</span>
                    ) : (
                      <>
                        <GbaItemSprite item="nugget" size={14} />
                        <span className="font-mono-tabular">{cost}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
