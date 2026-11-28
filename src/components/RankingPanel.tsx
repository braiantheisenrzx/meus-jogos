import { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { LogIn, LogOut, Search, Trophy, WifiOff, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  PLAYABLE_TYPES,
  STARTERS,
  getCurrentIsoWeekKey,
  getDifficultyConfig,
} from '../game/constants';
import { useI18n } from '../game/i18n';
import {
  GameDifficulty,
  GameMode,
  PokemonTypeId,
  PvpVictoryEntry,
  RankingEntry,
} from '../game/types';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { GbaTypePlate } from './GbaPixelIcons';
import { PokemonPortrait } from './PokemonPortrait';

type RankingScope = 'global' | 'weekly' | 'type';

interface RankingPanelProps {
  user: User | null;
  authLoading: boolean;
  displayName: string;
  entries: RankingEntry[];
  rankingsLoading: boolean;
  rankingsError: string | null;
  arenaEntries: RankingEntry[];
  arenaRankingsLoading: boolean;
  arenaRankingsError: string | null;
  tdEntries: RankingEntry[];
  tdRankingsLoading: boolean;
  tdRankingsError: string | null;
  pvpEntries: PvpVictoryEntry[];
  pvpRankingsLoading: boolean;
  pvpRankingsError: string | null;
  requestedBoardMode?: GameMode;
  requestedDifficulty?: GameDifficulty;
  selectedDifficulty?: GameDifficulty;
  boardModeRequestNonce?: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateDisplayName: (nextName: string) => void;
}

export function RankingPanel({
  user,
  authLoading,
  displayName,
  entries,
  rankingsLoading,
  rankingsError,
  arenaEntries,
  arenaRankingsLoading,
  arenaRankingsError,
  tdEntries,
  tdRankingsLoading,
  tdRankingsError,
  pvpEntries,
  pvpRankingsLoading,
  pvpRankingsError,
  requestedBoardMode,
  requestedDifficulty,
  selectedDifficulty = 'normal',
  boardModeRequestNonce,
  onSignIn,
  onSignOut,
  onUpdateDisplayName,
}: RankingPanelProps) {
  const { t, locale, typeLabel } = useI18n();
  const isOnline = useOnlineStatus();
  const [boardMode, setBoardMode] = useState<GameMode>(
    requestedBoardMode && requestedBoardMode !== 'story' && requestedBoardMode !== 'skill_tree'
      ? requestedBoardMode
      : 'dungeon'
  );
  const [boardDifficulty, setBoardDifficulty] = useState<GameDifficulty>(
    requestedDifficulty ?? selectedDifficulty
  );
  const [scope, setScope] = useState<RankingScope>('global');
  const [selectedType, setSelectedType] = useState<PokemonTypeId>('electric');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(displayName);
  const myRowRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    setBoardDifficulty(selectedDifficulty);
  }, [selectedDifficulty]);

  useEffect(() => {
    if (!requestedBoardMode || !boardModeRequestNonce) return;
    setBoardMode(
      requestedBoardMode === 'story' || requestedBoardMode === 'skill_tree'
        ? 'dungeon'
        : requestedBoardMode
    );
    if (requestedDifficulty) {
      setBoardDifficulty(requestedDifficulty);
    }
    setSearchQuery('');
  }, [requestedBoardMode, requestedDifficulty, boardModeRequestNonce]);

  const currentWeekKey = getCurrentIsoWeekKey();
  const isPvpBoard = boardMode === 'pvp';
  const activeDifficultyCfg = getDifficultyConfig(boardDifficulty);
  const activeEntries =
    boardMode === 'tower_defense'
      ? tdEntries
      : boardMode === 'arena'
        ? arenaEntries
        : entries;
  const activeLoading =
    boardMode === 'pvp'
      ? pvpRankingsLoading
      : boardMode === 'tower_defense'
        ? tdRankingsLoading
        : boardMode === 'arena'
          ? arenaRankingsLoading
          : rankingsLoading;
  const activeError =
    boardMode === 'pvp'
      ? pvpRankingsError
      : boardMode === 'tower_defense'
        ? tdRankingsError
        : boardMode === 'arena'
          ? arenaRankingsError
          : rankingsError;

  const rankedEntries = useMemo(() => {
    if (boardMode === 'pvp') {
      let pvpList = pvpEntries;
      if (scope === 'weekly') {
        pvpList = pvpEntries.filter((e) => e.weekKey === currentWeekKey);
      } else if (scope === 'type') {
        pvpList = pvpEntries.filter((e) => e.pokemonType === selectedType);
      }

      const byPlayer = new Map<
        string,
        {
          latest: PvpVictoryEntry;
          wins: number;
          totalRoundWins: number;
          totalKo: number;
          totalDurationSec: number;
          earliestWinMs: number;
        }
      >();

      for (const item of pvpList) {
        const key = item.userId || item.id;
        const existing = byPlayer.get(key);
        if (!existing) {
          byPlayer.set(key, {
            latest: item,
            wins: 1,
            totalRoundWins: item.roundWins,
            totalKo: item.koCount,
            totalDurationSec: item.durationSec,
            earliestWinMs: item.createdAtMs,
          });
        } else {
          existing.wins += 1;
          existing.totalRoundWins += item.roundWins;
          existing.totalKo += item.koCount;
          existing.totalDurationSec += item.durationSec;
          if (item.createdAtMs >= existing.latest.createdAtMs) {
            existing.latest = item;
          }
          if (item.createdAtMs < existing.earliestWinMs) {
            existing.earliestWinMs = item.createdAtMs;
          }
        }
      }

      const aggregated: RankingEntry[] = Array.from(byPlayer.values()).map((agg) => ({
        id: agg.latest.userId || agg.latest.id,
        userId: agg.latest.userId,
        playerName: agg.latest.playerName,
        score: agg.wins,
        wave: agg.totalRoundWins,
        koCount: agg.totalKo,
        durationSec: agg.totalDurationSec,
        starterId: agg.latest.starterId,
        starterDexId: agg.latest.starterDexId,
        pokemonType: agg.latest.pokemonType,
        isShiny: agg.latest.isShiny,
        weekKey: agg.latest.weekKey,
        createdAtMs: agg.earliestWinMs,
      }));

      aggregated.sort(
        (a, b) =>
          b.score - a.score ||
          b.wave - a.wave ||
          b.koCount - a.koCount ||
          a.createdAtMs - b.createdAtMs
      );

      return aggregated.map((entry, idx) => ({ entry, rank: idx + 1 }));
    }

    // Separate rankings strictly by difficulty (legacy entries without difficulty belong to 'normal')
    let list = activeEntries.filter(
      (e) => (e.difficulty ?? 'normal') === boardDifficulty
    );
    if (scope === 'weekly') {
      list = list.filter((e) => e.weekKey === currentWeekKey);
    } else if (scope === 'type') {
      list = list.filter((e) => e.pokemonType === selectedType);
    }
    const sorted = [...list].sort(
      (a, b) =>
        b.score - a.score ||
        b.wave - a.wave ||
        b.koCount - a.koCount ||
        a.createdAtMs - b.createdAtMs
    );
    if (scope === 'type') {
      return sorted.map((entry, idx) => ({ entry, rank: idx + 1 }));
    }
    // Keep highest run per player across ALL ranked players (no top-30 cutoff)
    const bestByPlayer = new Map<string, RankingEntry>();
    for (const item of sorted) {
      const key = item.userId || item.id;
      if (!bestByPlayer.has(key)) {
        bestByPlayer.set(key, item);
      }
    }
    return Array.from(bestByPlayer.values()).map((entry, idx) => ({
      entry,
      rank: idx + 1,
    }));
  }, [
    boardMode,
    boardDifficulty,
    pvpEntries,
    activeEntries,
    scope,
    selectedType,
    currentWeekKey,
  ]);

  const myRankedEntry = useMemo(() => {
    if (!user) return null;
    return rankedEntries.find((item) => item.entry.userId === user.uid) ?? null;
  }, [rankedEntries, user]);

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rankedEntries;
    return rankedEntries.filter(
      ({ entry, rank }) =>
        entry.playerName.toLowerCase().includes(q) || `#${rank}` === q || String(rank) === q
    );
  }, [rankedEntries, searchQuery]);

  const handleJumpToMyRank = () => {
    soundEngine.playUi('filter_select');
    if (searchQuery) {
      setSearchQuery('');
      window.requestAnimationFrame(() => {
        myRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }
    myRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSaveName = () => {
    const cleaned = draftName.trim().slice(0, 32);
    if (cleaned.length > 0) {
      onUpdateDisplayName(cleaned);
    } else {
      soundEngine.playUi('error_denied');
    }
    setEditingName(false);
  };

  const handleSelectBoardMode = (nextMode: GameMode) => {
    if (nextMode === boardMode) return;
    soundEngine.playUi('tab_switch');
    setBoardMode(nextMode);
    setSearchQuery('');
  };

  const handleSelectDifficulty = (nextDiff: GameDifficulty) => {
    if (nextDiff === boardDifficulty) return;
    soundEngine.playUi('filter_select');
    setBoardDifficulty(nextDiff);
    setSearchQuery('');
  };

  const handleSelectScope = (nextScope: RankingScope) => {
    if (nextScope === scope) return;
    soundEngine.playUi('tab_switch');
    setScope(nextScope);
  };

  const handleSelectType = (nextType: PokemonTypeId) => {
    if (nextType === selectedType) return;
    soundEngine.playUi('filter_select');
    setSelectedType(nextType);
  };

  return (
    <div className="flex flex-col">
      {/* Account & Cloud Sync Header */}
      <div className="p-4 border-b border-white/10 bg-[#0D171A]/75">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-100 leading-tight">
              {boardMode === 'pvp'
                ? 'Ranking PvP (Vitórias)'
                : boardMode === 'tower_defense'
                  ? 'Ranking Defesa do Ovo'
                  : boardMode === 'arena'
                    ? 'Ranking da Arena'
                    : 'Ranking de Exploradores'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {boardMode === 'pvp'
                ? 'PvP · Mais Vitórias'
                : `${
                    boardMode === 'tower_defense'
                      ? 'Defesa do Ovo'
                      : boardMode === 'arena'
                        ? 'Arena da Clareira'
                        : 'Masmorra'
                  } · ${t(activeDifficultyCfg.label)} (${activeDifficultyCfg.scoreMult.toFixed(1)}×)`}{' '}
              · Global · Semanal ({currentWeekKey}) · Por Tipo
            </p>
          </div>
          <Trophy
            className={`w-5 h-5 shrink-0 ${
              boardMode === 'pvp'
                ? 'text-rose-300'
                : boardMode === 'tower_defense'
                  ? 'text-sky-300'
                  : boardMode === 'arena'
                    ? 'text-emerald-300'
                    : 'text-amber-300'
            }`}
            aria-hidden="true"
          />
        </div>

        <div className="mt-3 pt-3 border-t border-white/8">
          {!isOnline ? (
            <div className="px-3 py-2 rounded-xl bg-amber-500/12 border border-amber-400/35 text-xs text-amber-200 flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0 text-amber-300" aria-hidden="true" />
              <span className="leading-snug">
                {t('Modo Offline — o ranking online sincroniza quando você reconectar.')}
              </span>
            </div>
          ) : !user ? (
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-slate-300 leading-snug">
                Entre com Google para publicar seus recordes no ranking e salvar suas moedas e Shinies na nuvem.
              </p>
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignIn}
                className="min-h-[44px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-95 text-[#0B1416] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-white"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{authLoading ? '...' : t('Entrar')}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {!editingName ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block text-[11px] text-emerald-300">
                      Conectado na nuvem
                    </span>
                    <span className="font-display font-bold text-sm text-slate-100 truncate block">
                      {displayName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUi('button_click');
                        setDraftName(displayName);
                        setEditingName(true);
                      }}
                      className="min-h-[40px] px-2.5 rounded-lg bg-[#16272B] hover:bg-[#1E353A] text-xs font-medium text-slate-200 border border-white/10"
                    >
                      Apelido
                    </button>
                    <button
                      type="button"
                      onClick={onSignOut}
                      aria-label="Sair da conta"
                      className="min-h-[40px] min-w-[40px] rounded-lg bg-[#142225] hover:bg-rose-950/60 text-slate-400 hover:text-rose-200 border border-white/10 flex items-center justify-center"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={32}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveName();
                      if (e.key === 'Escape') {
                        soundEngine.playUi('modal_close');
                        setEditingName(false);
                      }
                    }}
                    placeholder="Seu nome de explorador"
                    className="flex-1 min-w-0 min-h-[40px] px-3 rounded-lg bg-[#0B1416] border border-amber-400/40 text-xs text-slate-100 focus:outline-none focus:border-amber-300"
                  />
                  <button
                    type="button"
                    onClick={handleSaveName}
                    className="min-h-[40px] px-3 rounded-lg bg-amber-400 text-[#0B1416] text-xs font-semibold shrink-0"
                  >
                    Salvar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Board Mode Switcher (Masmorra vs Arena vs PvP vs Defesa do Ovo) & Ranking Scope Tabs */}
      <div className="px-4 pt-3 pb-2 border-b border-white/8 space-y-2">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#0B1416] border border-white/10">
          <button
            type="button"
            onClick={() => handleSelectBoardMode('dungeon')}
            className={`min-h-[38px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              boardMode === 'dungeon'
                ? 'bg-[#192D32] text-amber-300 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('Masmorra')}
          </button>
          <button
            type="button"
            onClick={() => handleSelectBoardMode('arena')}
            className={`min-h-[38px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              boardMode === 'arena'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('Arena')}
          </button>
          <button
            type="button"
            onClick={() => handleSelectBoardMode('pvp')}
            className={`min-h-[38px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              boardMode === 'pvp'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('PvP')}
          </button>
          <button
            type="button"
            onClick={() => handleSelectBoardMode('tower_defense')}
            className={`min-h-[38px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              boardMode === 'tower_defense'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('Defesa do Ovo')}
          </button>
        </div>

        {/* Difficulty Ranking Tabs (separate rankings for Fácil / Normal / Difícil) */}
        {!isPvpBoard && (
          <div
            className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B1416] border border-white/10"
            role="tablist"
            aria-label={t('Dificuldade')}
          >
            {DIFFICULTY_ORDER.map((diffId) => {
              const cfg = DIFFICULTY_CONFIGS[diffId];
              const active = boardDifficulty === diffId;
              const activeStyles =
                diffId === 'easy'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 shadow-xs'
                  : diffId === 'hard'
                    ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40 shadow-xs'
                    : 'bg-amber-500/20 text-amber-200 border border-amber-400/40 shadow-xs';
              const multStyles =
                diffId === 'easy'
                  ? active
                    ? 'text-emerald-300'
                    : 'text-slate-500'
                  : diffId === 'hard'
                    ? active
                      ? 'text-rose-300'
                      : 'text-slate-500'
                    : active
                      ? 'text-amber-300'
                      : 'text-slate-500';
              return (
                <button
                  key={diffId}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectDifficulty(diffId)}
                  className={`min-h-[38px] px-1.5 rounded-lg text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                    active
                      ? activeStyles
                      : 'border border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{t(cfg.label)}</span>
                  <span className={`font-mono-tabular text-[10px] ${multStyles}`}>
                    {cfg.scoreMult.toFixed(1)}×
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B1416] border border-white/8">
          <button
            type="button"
            onClick={() => handleSelectScope('global')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              scope === 'global'
                ? 'bg-[#192D32] text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('Global')}
          </button>
          <button
            type="button"
            onClick={() => handleSelectScope('weekly')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              scope === 'weekly'
                ? 'bg-[#192D32] text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('Semanal')}
          </button>
          <button
            type="button"
            onClick={() => handleSelectScope('type')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              scope === 'type'
                ? 'bg-[#192D32] text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('Por Tipo')}
          </button>
        </div>

        {/* Interactive GBA Type Plate Filter Bar when scope === 'type' */}
        {scope === 'type' && (
          <div className="mt-3 grid grid-cols-4 gap-1.5 pb-1">
            {PLAYABLE_TYPES.map((typeId) => {
              const active = selectedType === typeId;
              return (
                <button
                  key={typeId}
                  type="button"
                  onClick={() => handleSelectType(typeId)}
                  className={`min-h-[36px] rounded-lg flex items-center justify-center p-1 border transition-all ${
                    active
                      ? 'bg-[#1A3136] border-amber-400'
                      : 'bg-[#0E181B] border-white/8 opacity-75 hover:opacity-100'
                  }`}
                >
                  <GbaTypePlate type={typeId} compact />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Leaderboard List */}
      <div className="p-4">
        {activeError && (
          <p className="text-xs text-rose-300 py-3 text-center">{activeError}</p>
        )}

        {activeLoading ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Carregando classificação...
          </div>
        ) : rankedEntries.length === 0 ? (
          <div className="py-8 text-center space-y-1.5">
            <p className="font-display font-bold text-sm text-slate-200">
              {scope === 'weekly'
                ? isPvpBoard
                  ? `Nenhuma vitória PvP na semana ${currentWeekKey}`
                  : `Nenhum placar no ${t(activeDifficultyCfg.label)} na semana ${currentWeekKey}`
                : scope === 'type'
                  ? isPvpBoard
                    ? `Nenhuma vitória PvP · ${typeLabel(selectedType)}`
                    : `${typeLabel(selectedType)} · ${t(activeDifficultyCfg.label)} · 0`
                  : boardMode === 'pvp'
                    ? 'O ranking PvP aguarda o primeiro campeão'
                    : boardMode === 'tower_defense'
                      ? `O ranking Defesa do Ovo (${t(activeDifficultyCfg.label)}) aguarda o primeiro campeão`
                      : boardMode === 'arena'
                        ? `O ranking da Arena (${t(activeDifficultyCfg.label)}) aguarda o primeiro campeão`
                        : `O ranking ${t(activeDifficultyCfg.label)} aguarda o primeiro campeão`}
            </p>
            <p className="text-xs text-slate-400">
              {!isOnline
                ? t('Modo Offline — o ranking online sincroniza quando você reconectar.')
                : boardMode === 'pvp'
                  ? 'Entre com Google e vença uma partida PvP de 3 rodadas para registrar suas vitórias aqui.'
                  : boardMode === 'tower_defense'
                    ? `Entre com Google e conclua uma partida na Defesa do Ovo (${t(activeDifficultyCfg.label)}) para registrar sua pontuação aqui.`
                    : boardMode === 'arena'
                      ? `Entre com Google e conclua uma partida na Arena da Clareira (${t(activeDifficultyCfg.label)}) para registrar sua pontuação aqui.`
                      : `Entre com Google e conclua uma expedição no modo ${t(activeDifficultyCfg.label)} para registrar sua pontuação aqui.`}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {/* Total Ranked Count & Quick Jump to Player Position */}
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-mono-tabular text-slate-400">
                {rankedEntries.length.toLocaleString(locale)}{' '}
                {scope === 'type' && !isPvpBoard
                  ? rankedEntries.length === 1
                    ? 'registro'
                    : 'registros'
                  : rankedEntries.length === 1
                    ? 'colocado'
                    : 'colocados'}
              </span>
              {myRankedEntry && (
                <button
                  type="button"
                  onClick={handleJumpToMyRank}
                  className="px-2 py-1 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/35 text-amber-200 font-mono-tabular font-semibold transition-colors"
                >
                  Sua posição: #{myRankedEntry.rank}
                </button>
              )}
            </div>

            {/* Search Filter when Leaderboard has > 10 entries */}
            {rankedEntries.length > 10 && (
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar explorador ou #posição..."
                  className="w-full min-h-[38px] pl-8 pr-8 rounded-xl bg-[#0B1416] border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/50"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpar busca"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {visibleEntries.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Nenhum explorador encontrado para &ldquo;{searchQuery.trim()}&rdquo;.
              </p>
            ) : (
              <ol className="divide-y divide-white/8">
                {visibleEntries.map(({ entry, rank }) => {
                  const isMe = Boolean(user && entry.userId === user.uid);
                  const isMyTopRow = Boolean(
                    myRankedEntry && myRankedEntry.entry.id === entry.id
                  );
                  const starterDef = STARTERS.find((s) => s.id === entry.starterId);

                  return (
                    <li
                      key={entry.id}
                      ref={isMyTopRow ? myRowRef : undefined}
                      className={`py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5 ${
                        isMe ? 'bg-amber-400/8 -mx-2 px-2 rounded-xl' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`min-w-8 text-center font-mono-tabular text-xs font-bold shrink-0 ${
                            rank === 1
                              ? 'text-amber-300'
                              : rank === 2
                                ? 'text-slate-200'
                                : rank === 3
                                  ? 'text-orange-300'
                                  : 'text-slate-500'
                          }`}
                        >
                          #{rank}
                        </span>
                        <PokemonPortrait
                          dexId={entry.starterDexId}
                          pokeApiSpriteId={starterDef?.pokeApiSpriteId}
                          name={starterDef?.name ?? entry.starterId}
                          fallbackColor={starterDef?.fallbackColor ?? '#F59E0B'}
                          isShiny={entry.isShiny}
                          size="sm"
                          className="w-9 h-9"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-100 truncate">
                              {entry.playerName}
                            </span>
                            {entry.isShiny && (
                              <span className="text-[10px] font-bold text-amber-300 shrink-0">
                                ★ Shiny
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <GbaTypePlate type={entry.pokemonType} compact />
                            <span className="text-[11px] font-mono-tabular text-slate-400 whitespace-nowrap">
                              {isPvpBoard
                                ? `${entry.wave} ${entry.wave === 1 ? 'rodada' : 'rodadas'} · ${entry.koCount} KO`
                                : `Onda ${entry.wave} · ${entry.koCount} KO`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`block font-mono-tabular text-sm font-bold ${
                            isPvpBoard ? 'text-rose-300' : 'text-amber-300'
                          }`}
                        >
                          {entry.score.toLocaleString('pt-BR')}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {isPvpBoard
                            ? entry.score === 1
                              ? 'vitória'
                              : 'vitórias'
                            : 'pts'}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
