import { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { GitBranch, Globe, Lock, LogIn, Map, Play, Search, SlidersHorizontal, Sparkles, Swords, Users, Volume2, VolumeX, WifiOff, X } from 'lucide-react';
import { getPvpMaxAmmo } from '../game/engine';
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  IMAGE_ASSETS,
  PMDCOLLAB_WEB_URL,
  SCORE_PER_COIN,
  SKIN_UNLOCK_SCORE_THRESHOLD,
  STARTERS,
} from '../game/constants';
import {
  areSkinsUnlockedForStarter,
  getPokemonAccumulatedScore,
  getPokemonTotalTrainingLevel,
  getPokemonUpgrades,
  resolveStarterVisual,
} from '../game/storage';
import { STORY_TOTAL_CHAPTERS } from '../game/storyMode';
import { GameDifficulty, GameMode, PlayerProgress, StarterId } from '../game/types';
import {
  ALL_PLAYABLE_FILTER_TYPES,
  type UploadedTypeIconId,
} from '../game/uploadedIconSheets';
import { GbaItemSprite, GbaTypePlate } from './GbaPixelIcons';
import { TitleTipBanner } from './GameplayTipsLayer';
import { PokemonPortrait, ResilientArtwork } from './PokemonPortrait';
import {
  PokemonTypeFilterBar,
  PokemonTypeIcon,
  RpgStatIcon,
} from './UploadedIcons';
import {
  PWAInstallEntryCard,
  PWAInstallGuideModal,
  PWAInstallHeaderButton,
} from './PWAInstallUI';
import { LANGUAGE_OPTIONS, useI18n } from '../game/i18n';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import type { ShopSection } from './ShopPanel';

interface TitleOverlayProps {
  progress: PlayerProgress;
  selectedMode: GameMode;
  selectedDifficulty: GameDifficulty;
  user: User | null;
  authLoading: boolean;
  onSelectStarter: (id: StarterId) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectDifficulty: (difficulty: GameDifficulty) => void;
  onToggleSelectedShiny: () => void;
  onStartGame: () => void;
  onOpenStoryChapters: () => void;
  onOpenArenaCoop: () => void;
  onOpenPvpLobby: () => void;
  onToggleSound: () => void;
  onOpenDisplaySettings: () => void;
  onSignIn: () => void;
  onOpenShop: (section?: ShopSection) => void;
}

export function TitleOverlay({
  progress,
  selectedMode,
  selectedDifficulty,
  user,
  authLoading,
  onSelectStarter,
  onSelectMode,
  onSelectDifficulty,
  onToggleSelectedShiny,
  onStartGame,
  onOpenStoryChapters,
  onOpenArenaCoop,
  onOpenPvpLobby,
  onToggleSound,
  onOpenDisplaySettings,
  onSignIn,
  onOpenShop,
}: TitleOverlayProps) {
  const activeStarter =
    STARTERS.find((s) => s.id === progress.selectedStarter) ?? STARTERS[0];
  const activeUpgrades = getPokemonUpgrades(progress, activeStarter.id);
  const activeTrainingTotal = getPokemonTotalTrainingLevel(
    progress,
    activeStarter.id
  );
  const activeHasShiny = progress.unlockedShinies.includes(activeStarter.id);
  const isUsingShiny = activeHasShiny && progress.selectedShiny;
  const activeVisual = resolveStarterVisual(
    progress,
    activeStarter.id,
    isUsingShiny
  );
  const activeStarterScore = getPokemonAccumulatedScore(progress, activeStarter.id);
  const activeSkinsUnlocked = areSkinsUnlockedForStarter(progress, activeStarter.id);
  const convertibleCoins = Math.floor(progress.unconvertedScore / SCORE_PER_COIN);
  const isNewPlayer = progress.totalRuns < 3 || progress.bestScore < 1200;

  const { lang, locale, setLang, t, typeLabel } = useI18n();
  const isOnline = useOnlineStatus();
  const currentLangOption =
    LANGUAGE_OPTIONS.find((o) => o.code === lang) ?? LANGUAGE_OPTIONS[0];

  const handleCycleLanguage = () => {
    const idx = LANGUAGE_OPTIONS.findIndex((o) => o.code === lang);
    const next = LANGUAGE_OPTIONS[(idx + 1) % LANGUAGE_OPTIONS.length];
    setLang(next.code);
  };

  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [starterQuery, setStarterQuery] = useState('');
  const [starterTypeFilter, setStarterTypeFilter] = useState<'all' | UploadedTypeIconId>('all');

  const availableTypeFilters = useMemo(() => {
    const present = new Set(STARTERS.map((s) => s.pokemonType));
    return ALL_PLAYABLE_FILTER_TYPES.filter((tp) => present.has(tp.id));
  }, []);

  const filteredStarters = useMemo(() => {
    const q = starterQuery.trim().toLowerCase();
    return STARTERS.filter((st) => {
      if (starterTypeFilter !== 'all' && st.pokemonType !== starterTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.typeLabel.toLowerCase().includes(q) ||
        typeLabel(st.pokemonType).toLowerCase().includes(q) ||
        st.signatureMoveName.toLowerCase().includes(q) ||
        st.superMoveName.toLowerCase().includes(q)
      );
    });
  }, [starterQuery, starterTypeFilter, typeLabel]);

  return (
    <div className="absolute inset-0 z-20 title-overlay-enter">
      <div className="absolute inset-0 flex flex-col justify-between overflow-y-auto panel-scroll">
      {/* Measured Atmospheric Dungeon Backdrop */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <ResilientArtwork
          src={IMAGE_ASSETS.dungeonBackdrop}
          alt="Clareira de masmorra misteriosa na floresta"
          className="w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D181A]/70 via-[#0D181A]/75 to-[#0D181A]/96" />
      </div>

      {/* Compact Top Utility Strip */}
      <header className="relative z-10 px-4 sm:px-6 pt-safe pt-3 flex items-center justify-between gap-3 title-header-enter">
        <div className="inline-flex items-center gap-2 shrink-0">
          <img
            src="/pwa-192x192.png"
            alt="Ícone Masmorra de Ondas"
            width={28}
            height={28}
            className="w-7 h-7 rounded-lg border border-sky-200/40 shadow-sm shrink-0 [image-rendering:pixelated]"
          />
          <span className="font-display text-sm font-bold tracking-tight text-amber-300 whitespace-nowrap">
            {t('Masmorra de Ondas')}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs font-mono-tabular text-slate-200">
          <button
            type="button"
            onClick={() => onOpenShop('gacha')}
            title={t('Gacha')}
            className="min-h-[36px] px-2.5 rounded-lg bg-fuchsia-500/18 hover:bg-fuchsia-500/28 border border-fuchsia-400/45 inline-flex items-center gap-1 text-fuchsia-200 font-sans text-xs font-semibold whitespace-nowrap transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            <span>{t('Gacha')}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenShop()}
            title={t('Loja da Guilda')}
            className="min-h-[36px] px-2 rounded-lg hover:bg-white/6 inline-flex items-center gap-1.5 text-amber-300 font-semibold whitespace-nowrap transition-colors"
          >
            <GbaItemSprite item="nugget" size={14} />
            <span>{progress.coinsBank}</span>
          </button>

          <PWAInstallHeaderButton onOpenGuide={() => setShowInstallGuide(true)} />

          {!user ? (
            <button
              type="button"
              disabled={authLoading || !isOnline}
              onClick={onSignIn}
              title={!isOnline ? t('Sem internet · Modos solo funcionam normalmente') : t('Entrar')}
              className="min-h-[36px] px-2.5 rounded-lg bg-[#16272B] hover:bg-[#1E353A] disabled:opacity-50 disabled:cursor-not-allowed border border-white/12 text-slate-100 font-sans text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {!isOnline ? (
                <WifiOff className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              ) : (
                <LogIn className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              )}
              <span>{!isOnline ? 'Offline' : authLoading ? '...' : t('Entrar')}</span>
            </button>
          ) : (
            <span className="hidden sm:inline font-sans text-xs text-emerald-300 truncate max-w-[120px]">
              {progress.displayName}
            </span>
          )}

          <button
            type="button"
            onClick={handleCycleLanguage}
            aria-label={`${t('Idioma')}: ${currentLangOption.label}`}
            title={`${t('Idioma')}: ${currentLangOption.label}`}
            className="min-h-[36px] px-2 rounded-lg bg-[#16272B] hover:bg-[#1E353A] border border-white/12 text-sky-200 hover:text-amber-300 font-mono-tabular text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <Globe className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
            <span>{currentLangOption.short}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDisplaySettings}
            aria-label={t('Tela, Rotação e Interface')}
            title={t('Tela, Rotação e Interface')}
            className="min-h-[36px] px-2 rounded-lg bg-[#16272B] hover:bg-[#1E353A] border border-white/12 text-slate-200 hover:text-amber-300 font-sans text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            <span className="hidden sm:inline">{t('Tela')}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={progress.soundEnabled ? t('Som: Ligado') : t('Som: Desligado')}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-slate-200 hover:text-white active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-amber-400 rounded-lg"
          >
            {progress.soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>
        </div>
      </header>

      {/* Main Centered Launch Hero */}
      <div className="relative z-10 flex-1 flex flex-col items-center px-4 sm:px-8 py-4 pb-20 lg:pb-8">
        <div className="w-full max-w-xl my-auto flex flex-col items-center text-center title-hero-enter">
          <p className="text-xs font-medium text-emerald-300 tracking-wide">
            {t('Fangame sem fins lucrativos · Sprites PMDCollab')}
          </p>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-50 tracking-tight mt-1.5 text-balance leading-[1.08]">
            {t('Sobreviva às Ondas da Masmorra')}
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 mt-2.5 max-w-md leading-relaxed">
            {t('Mire com o mouse e segure o clique esquerdo (ou use os 2 joysticks no mobile), acumule 10.000 pts e libere Evoluções, Megas e Gigantamax.')}
          </p>

          {/* In-App Home Screen Install Option (APK-like shortcut) */}
          <PWAInstallEntryCard onOpenGuide={() => setShowInstallGuide(true)} />

          {/* Interactive Pokémon Starter Chooser */}
          <div className="w-full mt-5 text-left bg-[#101D20]/90 backdrop-blur-md border border-white/10 rounded-2xl p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5">
                <RpgStatIcon icon="target" size={14} />
                <span>
                  {t('Escolha seu explorador ({unlocked}/{total})', {
                    unlocked: progress.unlockedStarters.length,
                    total: STARTERS.length,
                  })}
                </span>
              </span>
              <span className="text-xs font-mono-tabular text-slate-300 inline-flex items-center gap-1.5">
                {selectedMode === 'story' ? (
                  <span className="text-violet-300 font-semibold">
                    {t('Inicia com Pikachu · Escolha na Pokébola')}
                  </span>
                ) : selectedMode === 'pvp' ? (
                  <span className="text-amber-300 font-semibold inline-flex items-center gap-1">
                    <RpgStatIcon icon="hp" size={13} />
                    {activeStarter.id === 'ditto' ? (
                      <>
                        {t('PvP')}: Super 100% · {Math.round(activeStarter.baseHp * 2.6)} HP
                      </>
                    ) : (
                      <>
                        {t('PvP')}: {getPvpMaxAmmo(activeStarter.id)}{' '}
                        {getPvpMaxAmmo(activeStarter.id) === 1
                          ? t('munição')
                          : t('munições')}{' '}
                        · {Math.round(activeStarter.baseHp * 2.6)} HP
                      </>
                    )}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <RpgStatIcon icon="hp" size={13} />
                    <span>{activeStarter.baseHp + activeUpgrades.vitality * 15} HP</span>
                    {activeTrainingTotal > 0 ? (
                      <span className="text-emerald-300 inline-flex items-center gap-0.5">
                        · <RpgStatIcon icon="stats" size={12} />{' '}
                        {t('Nv.{level}', { level: activeTrainingTotal })}
                      </span>
                    ) : null}
                  </span>
                )}
              </span>
            </div>

            {/* Pokémon Search & Elemental Type Icon Filter */}
            <div className="flex flex-col gap-1.5 mb-2.5">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={starterQuery}
                  onChange={(e) => setStarterQuery(e.target.value)}
                  placeholder={t('Pesquisar Pokémon, tipo ou golpe...')}
                  aria-label={t('Pesquisar Pokémon, tipo ou golpe...')}
                  className="w-full min-h-[34px] pl-8 pr-8 rounded-xl bg-[#0B1417] border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
                />
                {starterQuery && (
                  <button
                    type="button"
                    onClick={() => setStarterQuery('')}
                    aria-label={t('Fechar')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-0.5 rounded"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <PokemonTypeFilterBar
                types={availableTypeFilters}
                selectedType={starterTypeFilter}
                onSelectType={setStarterTypeFilter}
                compact
              />
            </div>

            {filteredStarters.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                {t('Nenhum Pokémon encontrado com esse filtro.')}
              </div>
            ) : (
            <div className="grid grid-cols-6 gap-1.5 max-h-[228px] overflow-y-auto panel-scroll pr-0.5">
              {filteredStarters.map((st) => {
                const unlocked = progress.unlockedStarters.includes(st.id);
                const hasShiny = progress.unlockedShinies.includes(st.id);
                const isSelected = st.id === activeStarter.id;
                const stShowShiny = isSelected ? isUsingShiny : hasShiny;
                const stVisual = resolveStarterVisual(progress, st.id, stShowShiny);

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      if (unlocked) {
                        onSelectStarter(st.id);
                      } else {
                        onOpenShop(st.gachaOnly ? 'gacha' : 'pokemon');
                      }
                    }}
                    title={
                      unlocked
                        ? `${stVisual.displayName} (${st.typeLabel}) — ${st.signatureMoveName}`
                        : st.gachaOnly
                          ? `${st.name} — Exclusivo do Gacha na Loja!`
                          : `Compre ${st.name} na Loja (${st.unlockCost} moedas)`
                    }
                    className={`relative min-h-[54px] p-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      isSelected
                        ? 'bg-[#1A3035] border-amber-400 shadow-sm'
                        : unlocked
                          ? 'bg-[#132226] border-white/10 hover:border-white/25'
                          : st.gachaOnly
                            ? 'bg-[#171122] border-fuchsia-400/25 opacity-70 hover:opacity-95'
                            : 'bg-[#0E181B] border-white/8 opacity-55 hover:opacity-85'
                    }`}
                  >
                    <PokemonPortrait
                      dexId={unlocked ? stVisual.dexId : st.dexId}
                      pokeApiSpriteId={
                        unlocked ? stVisual.pokeApiSpriteId : st.pokeApiSpriteId
                      }
                      name={unlocked ? stVisual.displayName : st.name}
                      fallbackColor={
                        unlocked
                          ? stShowShiny
                            ? stVisual.shinyFallbackColor
                            : stVisual.fallbackColor
                          : st.fallbackColor
                      }
                      emotion={isSelected ? 'Determined' : 'Normal'}
                      isShiny={stShowShiny}
                      size="sm"
                      className={`w-8 h-8 ${unlocked ? '' : 'grayscale'}`}
                    />
                    <span className="text-[10px] font-medium text-slate-200 truncate w-full text-center leading-tight">
                      {unlocked && stVisual.skin ? stVisual.displayName : st.name}
                    </span>
                    {!unlocked && (
                      st.gachaOnly ? (
                        <Sparkles
                          className="w-2.5 h-2.5 text-fuchsia-300 absolute top-1 right-1"
                          aria-hidden="true"
                        />
                      ) : (
                        <Lock
                          className="w-2.5 h-2.5 text-amber-300 absolute top-1 right-1"
                          aria-hidden="true"
                        />
                      )
                    )}
                    {unlocked && hasShiny && (
                      <span
                        className="text-[9px] text-amber-300 absolute top-0.5 right-1 leading-none font-bold"
                        aria-label="Possui versão Shiny"
                      >
                        ★
                      </span>
                    )}
                    {unlocked && !stVisual.skin && (
                      <span
                        className="absolute top-1 left-1 opacity-85 pointer-events-none"
                        aria-hidden="true"
                      >
                        <PokemonTypeIcon type={st.pokemonType} size={11} />
                      </span>
                    )}
                    {unlocked && stVisual.skin && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full absolute top-1 left-1 ${
                          stVisual.category === 'mega'
                            ? 'bg-fuchsia-400'
                            : stVisual.category === 'gigantamax'
                              ? 'bg-rose-400'
                              : 'bg-emerald-400'
                        }`}
                        aria-label={`Skin ${stVisual.displayName}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
            )}

            {/* Active Starter Detail + Quick Normal/Shiny Toggle */}
            <div className="mt-3 pt-3 border-t border-white/8 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <PokemonPortrait
                  dexId={activeVisual.dexId}
                  pokeApiSpriteId={activeVisual.pokeApiSpriteId}
                  name={activeVisual.displayName}
                  fallbackColor={
                    isUsingShiny
                      ? activeVisual.shinyFallbackColor
                      : activeVisual.fallbackColor
                  }
                  emotion="Happy"
                  isShiny={isUsingShiny}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display font-bold text-sm text-slate-100">
                      {activeVisual.displayName}
                      {isUsingShiny ? ' ★' : ''}
                    </span>
                    <GbaTypePlate type={activeStarter.pokemonType} compact />
                    {activeVisual.skin && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide border ${
                          activeVisual.category === 'mega'
                            ? 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/45'
                            : activeVisual.category === 'gigantamax'
                              ? 'bg-rose-500/20 text-rose-200 border-rose-400/45'
                              : 'bg-emerald-500/18 text-emerald-300 border-emerald-400/35'
                        }`}
                      >
                        {activeVisual.category === 'gigantamax'
                          ? 'G-MAX'
                          : activeVisual.category === 'mega'
                            ? 'MEGA'
                            : 'EVO'}
                      </span>
                    )}
                  </div>
                  <p
                    className="text-xs text-amber-300 font-medium mt-0.5 truncate flex items-center gap-1"
                    title={`Super: ${activeStarter.superMoveName} — ${activeStarter.superMoveDesc}`}
                  >
                    <RpgStatIcon icon="attack" size={13} />
                    <span className="truncate">{activeStarter.signatureMoveName}</span>
                    <span className="text-slate-500">·</span>
                    <RpgStatIcon icon="star" size={13} />
                    <span className="text-sky-300 truncate">Super: {activeStarter.superMoveName}</span>
                  </p>
                  <p className="text-[11px] text-slate-300 leading-snug truncate">
                    {activeSkinsUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onOpenShop('skins')}
                        className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2"
                      >
                        {t('Evoluções / Megas / Shiny na Loja')}
                      </button>
                    ) : (
                      <span>
                        {t('Skins')}: {activeStarterScore.toLocaleString(locale)} /{' '}
                        {SKIN_UNLOCK_SCORE_THRESHOLD.toLocaleString(locale)} pts
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {activeHasShiny ? (
                <button
                  type="button"
                  onClick={onToggleSelectedShiny}
                  className={`min-h-[40px] px-2.5 rounded-xl text-xs font-semibold shrink-0 inline-flex items-center gap-1 border transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    isUsingShiny
                      ? 'bg-amber-400/20 text-amber-200 border-amber-300/60'
                      : 'bg-[#16272B] text-slate-300 border-white/10 hover:text-amber-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isUsingShiny ? 'Shiny' : 'Normal'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenShop('shiny')}
                  className="min-h-[40px] px-2.5 rounded-xl bg-[#142327] hover:bg-[#1B2F34] border border-white/10 text-[11px] font-medium text-amber-300 shrink-0 whitespace-nowrap transition-colors"
                >
                  ★ Shiny
                </button>
              )}
            </div>
          </div>

          {/* Game Mode Selector */}
          <div className="w-full mt-3.5 grid grid-cols-2 gap-2 text-left">
            <button
              type="button"
              onClick={() => onSelectMode('story')}
              className={`col-span-2 min-h-[68px] p-3 rounded-xl border transition-all focus-visible:outline-2 focus-visible:outline-violet-400 flex items-center justify-between gap-3 ${
                selectedMode === 'story'
                  ? 'bg-gradient-to-r from-[#231938]/95 via-[#1C2138]/95 to-[#16272E]/95 border-violet-400 shadow-sm'
                  : 'bg-[#101D20]/88 border-violet-400/25 hover:border-violet-400/55'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#161F2C] border border-violet-400/35 flex items-center justify-center shrink-0">
                  <GbaItemSprite item="pokeball" size={24} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display font-bold text-sm text-slate-50">
                      {t('Modo História')}
                    </span>
                    <span className="text-[10px] font-mono-tabular font-semibold text-violet-300">
                      {t('{count} Mapas Novos', { count: STORY_TOTAL_CHAPTERS })}
                      {(progress.storyHighestChapter ?? 0) > 0
                        ? ` · ${t('Cap. {curr}/{total}', {
                            curr: progress.storyHighestChapter ?? 0,
                            total: STORY_TOTAL_CHAPTERS,
                          })}`
                        : ''}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    {progress.storyCompletionRewardClaimed
                      ? t(
                          '{count} capítulos com mapas, inimigos e chefes inéditos (sem Lendários ou Míticos).',
                          { count: STORY_TOTAL_CHAPTERS }
                        )
                      : t(
                          'Comece com Pikachu, encontre a Pokébola Perdida e vença os {count} capítulos (sem Lendários/Míticos) para ganhar 1 Pokémon novo!',
                          { count: STORY_TOTAL_CHAPTERS }
                        )}
                  </p>
                </div>
              </div>
              <span
                className={`text-[10px] font-mono-tabular font-semibold shrink-0 hidden sm:inline ${
                  selectedMode === 'story' ? 'text-amber-300' : 'text-slate-400'
                }`}
              >
                {(progress.storyCompletions ?? 0) > 0
                  ? t('{count}× Concluído', { count: progress.storyCompletions ?? 0 })
                  : t('Campanha')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode('skill_tree')}
              className={`col-span-2 min-h-[68px] p-3 rounded-xl border transition-all focus-visible:outline-2 focus-visible:outline-sky-400 flex items-center justify-between gap-3 ${
                selectedMode === 'skill_tree'
                  ? 'bg-gradient-to-r from-[#132232]/95 via-[#142926]/95 to-[#2B171D]/95 border-sky-400 shadow-sm'
                  : 'bg-[#101D20]/88 border-sky-400/25 hover:border-sky-400/55'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#0D1620] border border-sky-400/40 flex items-center justify-center shrink-0">
                  <GitBranch className="w-5 h-5 text-sky-300" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display font-bold text-sm text-slate-50">
                      {t('Árvore de Habilidades')}
                    </span>
                    <span className="text-[10px] font-mono-tabular font-semibold text-sky-300">
                      {t('3 Ramos · Sem TMs · Esquiva Exclusiva')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    {t(
                      'Sem TMs nem melhorias da loja · Evolua Dano/Status (Veneno, Fogo, Gelo), Defesa/Resistência Super Efetiva e Mobilidade/Dash com Esquiva.'
                    )}
                  </p>
                </div>
              </div>
              <span
                className={`text-[10px] font-mono-tabular font-semibold shrink-0 hidden sm:inline ${
                  selectedMode === 'skill_tree' ? 'text-amber-300' : 'text-slate-400'
                }`}
              >
                {t('Novo Modo')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode('dungeon')}
              className={`min-h-[68px] p-3 rounded-xl border transition-all focus-visible:outline-2 focus-visible:outline-amber-400 flex flex-col justify-between ${
                selectedMode === 'dungeon'
                  ? 'bg-[#193035]/95 border-amber-400 shadow-sm'
                  : 'bg-[#101D20]/85 border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-display font-bold text-xs sm:text-sm text-slate-100">
                  {t('Masmorra')}
                </span>
                <span
                  className={`text-[10px] font-mono-tabular font-semibold ${
                    selectedMode === 'dungeon' ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  {t('Clássico')}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug mt-1">
                {t('Mapa amplo, TMs e chefes a cada 3 ondas.')}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode('arena')}
              className={`min-h-[68px] p-3 rounded-xl border transition-all focus-visible:outline-2 focus-visible:outline-amber-400 flex flex-col justify-between ${
                selectedMode === 'arena'
                  ? 'bg-[#163129]/95 border-emerald-400 shadow-sm'
                  : 'bg-[#101D20]/85 border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-display font-bold text-xs sm:text-sm text-slate-100">
                  {t('Arena')}
                </span>
                <span
                  className={`text-[10px] font-mono-tabular font-semibold ${
                    selectedMode === 'arena' ? 'text-emerald-300' : 'text-slate-400'
                  }`}
                >
                  {t('Solo / Co-op 2–3')}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug mt-1">
                {t('Local aberto, salas públicas/privadas e chefes 2× HP no Co-op.')}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode('pvp')}
              className={`min-h-[68px] p-3 rounded-xl border transition-all focus-visible:outline-2 focus-visible:outline-rose-400 flex flex-col justify-between ${
                selectedMode === 'pvp'
                  ? 'bg-[#311622]/95 border-rose-400 shadow-sm'
                  : 'bg-[#101D20]/85 border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-display font-bold text-xs sm:text-sm text-slate-100">
                  {t('PvP')}
                </span>
                <span
                  className={`text-[10px] font-mono-tabular font-semibold ${
                    selectedMode === 'pvp' ? 'text-rose-300' : 'text-slate-400'
                  }`}
                >
                  {t('3 Rodadas · 2–3J')}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug mt-1">
                {t('Local aberto · Duelos equilibrados em 3 rodadas.')}
              </p>
            </button>

            <button
              type="button"
              disabled
              aria-disabled="true"
              title={t('Tower Defense temporariamente bloqueado.')}
              className="min-h-[68px] p-3 rounded-xl border bg-[#0C1518]/75 border-white/8 opacity-55 cursor-not-allowed flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-display font-bold text-xs sm:text-sm text-slate-400 inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>{t('Defesa do Ovo')}</span>
                </span>
                <span className="text-[10px] font-mono-tabular font-semibold text-slate-500">
                  {t('Bloqueado')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug mt-1">
                {t('Tower Defense temporariamente bloqueado.')}
              </p>
            </button>
          </div>

          {/* Difficulty Selector (Fácil / Normal / Difícil) with enemy scaling & score multiplier */}
          {selectedMode !== 'pvp' && (() => {
            const activeDiff = DIFFICULTY_CONFIGS[selectedDifficulty];
            const formatPct = (mult: number) => {
              const delta = Math.round((mult - 1) * 100);
              if (delta === 0) return '100%';
              return `${delta > 0 ? '+' : ''}${delta}%`;
            };
            return (
              <div className="w-full mt-3 p-2.5 rounded-xl bg-[#0E191C]/90 border border-white/10">
                <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-slate-300">
                    {t('Dificuldade')}
                  </span>
                  <span
                    className={`text-[11px] font-mono-tabular font-semibold ${
                      selectedDifficulty === 'hard'
                        ? 'text-rose-300'
                        : selectedDifficulty === 'easy'
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                    }`}
                  >
                    {t('Bônus de Pontos')}: {activeDiff.scoreMult.toFixed(1)}×
                  </span>
                </div>
                <div
                  className="grid grid-cols-3 gap-1.5"
                  role="radiogroup"
                  aria-label={t('Dificuldade')}
                >
                  {DIFFICULTY_ORDER.map((diffId) => {
                    const cfg = DIFFICULTY_CONFIGS[diffId];
                    const isSelected = selectedDifficulty === diffId;
                    const activeClass =
                      diffId === 'easy'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-sm'
                        : diffId === 'hard'
                          ? 'bg-rose-500/20 border-rose-400 text-rose-200 shadow-sm'
                          : 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm';
                    const multClass =
                      diffId === 'easy'
                        ? isSelected
                          ? 'text-emerald-300'
                          : 'text-slate-400'
                        : diffId === 'hard'
                          ? isSelected
                            ? 'text-rose-300'
                            : 'text-slate-400'
                          : isSelected
                            ? 'text-amber-300'
                            : 'text-slate-400';
                    return (
                      <button
                        key={diffId}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => onSelectDifficulty(diffId)}
                        className={`min-h-[44px] px-2.5 py-1.5 rounded-lg border transition-all flex flex-col items-center justify-center focus-visible:outline-2 focus-visible:outline-amber-400 ${
                          isSelected
                            ? activeClass
                            : 'bg-[#122024]/85 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="font-display font-bold text-xs leading-tight">
                          {t(cfg.label)}
                        </span>
                        <span className={`text-[10px] font-mono-tabular font-semibold ${multClass}`}>
                          {cfg.scoreMult.toFixed(1)}× pts
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] font-mono-tabular text-slate-400 text-center">
                  {t('Inimigos: {hp} Vida · {dmg} Dano · Pontuação: {score}', {
                    hp: formatPct(activeDiff.enemyHpMult),
                    dmg: formatPct(activeDiff.enemyDamageMult),
                    score: `${activeDiff.scoreMult.toFixed(1)}×`,
                  })}
                </p>
              </div>
            );
          })()}

          {/* Primary Single High-Contrast Action */}
          <div className="w-full mt-3.5 flex flex-col items-center gap-2.5">
            <button
              type="button"
              disabled={selectedMode === 'pvp' && !isOnline}
              onClick={selectedMode === 'pvp' ? onOpenPvpLobby : onStartGame}
              className={`w-full min-h-[52px] px-6 py-3 rounded-xl active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed text-[#0B1416] font-display font-bold text-base flex items-center justify-center gap-2 shadow-lg transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white ${
                selectedMode === 'story'
                  ? 'bg-violet-400 hover:bg-violet-300 shadow-violet-950/30'
                  : selectedMode === 'skill_tree'
                    ? 'bg-sky-400 hover:bg-sky-300 shadow-sky-950/30'
                    : selectedMode === 'pvp'
                      ? 'bg-rose-400 hover:bg-rose-300 shadow-rose-950/30'
                      : selectedMode === 'tower_defense'
                        ? 'bg-sky-400 hover:bg-sky-300 shadow-sky-950/30'
                        : selectedMode === 'arena'
                          ? 'bg-emerald-400 hover:bg-emerald-300 shadow-emerald-950/30'
                          : 'bg-amber-400 hover:bg-amber-300 shadow-amber-950/30'
              }`}
            >
              {selectedMode === 'pvp' ? (
                !isOnline ? (
                  <WifiOff className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Swords className="w-5 h-5" aria-hidden="true" />
                )
              ) : selectedMode === 'skill_tree' ? (
                <GitBranch className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              )}
              <span>
                {selectedMode === 'story'
                  ? t('Iniciar Modo História')
                  : selectedMode === 'skill_tree'
                    ? t('Iniciar Árvore de Habilidades')
                    : selectedMode === 'pvp'
                      ? !isOnline
                        ? t('Requer internet para salas online (Co-op / PvP)')
                        : t('Abrir Salas PvP (3 Rodadas)')
                      : selectedMode === 'tower_defense'
                        ? t('Proteger o Ovo')
                        : selectedMode === 'arena'
                          ? t('Iniciar Arena Solo')
                          : t('Iniciar Expedição')}
              </span>
            </button>

            {selectedMode === 'story' && (
              <button
                type="button"
                onClick={onOpenStoryChapters}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1D1631] hover:bg-[#281E42] active:scale-[0.98] border border-violet-400/45 text-violet-200 font-display font-bold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-violet-300"
              >
                <Map className="w-4 h-4 text-violet-300" aria-hidden="true" />
                <span>
                  {t('Ver Mapa dos {count} Capítulos (Escolher Capítulo)', {
                    count: STORY_TOTAL_CHAPTERS,
                  })}
                </span>
              </button>
            )}

            {selectedMode === 'arena' && (
              <button
                type="button"
                disabled={!isOnline}
                onClick={onOpenArenaCoop}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#13292D] hover:bg-[#1B3A40] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] border border-emerald-400/45 text-emerald-200 font-display font-bold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-300"
              >
                {!isOnline ? (
                  <WifiOff className="w-4 h-4 text-amber-300" aria-hidden="true" />
                ) : (
                  <Users className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                )}
                <span>
                  {!isOnline
                    ? t('Requer internet para salas online (Co-op / PvP)')
                    : t('Arena Co-op (2–3 Jogadores · Salas & Códigos)')}
                </span>
              </button>
            )}

            {convertibleCoins > 0 && (
              <button
                type="button"
                onClick={() => onOpenShop()}
                className="text-xs text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5 font-mono-tabular underline underline-offset-2"
              >
                <GbaItemSprite item="star_piece" size={14} />
                <span>
                  {t('{score} pts prontos para converter (+{coins} moedas na Loja)', {
                    score: progress.unconvertedScore.toLocaleString(locale),
                    coins: convertibleCoins,
                  })}
                </span>
              </button>
            )}

            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-400 font-mono-tabular">
              <span>
                {t('Recorde: {score} pts', {
                  score: progress.bestScore.toLocaleString(locale),
                })}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t('Onda {wave}', { wave: progress.bestWave })}</span>
              <span aria-hidden="true">·</span>
              <a
                href={PMDCOLLAB_WEB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-sans text-slate-300 hover:text-amber-300 underline underline-offset-2"
              >
                sprites.pmdcollab.org
              </a>
            </div>

            <TitleTipBanner isNewPlayer={isNewPlayer} selectedMode={selectedMode} />
          </div>
        </div>
      </div>
      </div>

      <PWAInstallGuideModal
        open={showInstallGuide}
        onClose={() => setShowInstallGuide(false)}
      />
    </div>
  );
}
