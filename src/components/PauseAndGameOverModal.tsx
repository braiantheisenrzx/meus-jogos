import { User } from 'firebase/auth';
import {
  Award,
  CheckCircle2,
  Home,
  LogIn,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Store,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  SCORE_PER_COIN,
  SKIN_UNLOCK_SCORE_THRESHOLD,
  STARTERS,
  getSkinById,
} from '../game/constants';
import { STORY_TOTAL_CHAPTERS } from '../game/storyMode';
import { GameMode, RunSummary } from '../game/types';
import { GbaItemSprite, GbaTypePlate } from './GbaPixelIcons';
import { PokemonPortrait } from './PokemonPortrait';
import type { ShopSection } from './ShopPanel';

interface PauseModalProps {
  mode?: GameMode;
  wave: number;
  score: number;
  koCount: number;
  soundEnabled: boolean;
  onResume: () => void;
  onFinishAndClaimRun: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
  onToggleSound: () => void;
  onOpenDisplaySettings: () => void;
}

export function PauseModal({
  mode = 'dungeon',
  wave,
  score,
  koCount,
  soundEnabled,
  onResume,
  onFinishAndClaimRun,
  onRestart,
  onQuitToTitle,
  onToggleSound,
  onOpenDisplaySettings,
}: PauseModalProps) {
  const estimatedCoins = Math.floor(score / SCORE_PER_COIN);

  return (
    <div
      className="absolute inset-0 z-40 bg-[#081012]/78 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-sm bg-[#111E21] border border-white/12 rounded-2xl p-5 shadow-2xl">
        <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-white/10">
          <h2 id="pause-title" className="font-display text-xl font-bold text-slate-100">
            Jogo Pausado
          </h2>
          <span className="text-xs font-mono-tabular text-slate-300">
            {mode === 'story' ? `Cap. ${wave}/${STORY_TOTAL_CHAPTERS}` : `Onda ${wave}`} · {score.toLocaleString('pt-BR')} pts · {koCount} KO
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[48px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#0B1416] font-semibold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Continuar</span>
          </button>

          <button
            type="button"
            onClick={onFinishAndClaimRun}
            className="w-full min-h-[48px] px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 active:scale-[0.98] text-emerald-100 border border-emerald-400/45 font-semibold text-sm flex items-center justify-between gap-2 transition-all focus-visible:outline-2 focus-visible:outline-emerald-300"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
              <span>Encerrar Run e Pegar Pontos</span>
            </span>
            <span className="text-[11px] font-mono-tabular text-emerald-300 shrink-0">
              {score.toLocaleString('pt-BR')} pts
              {estimatedCoins > 0 ? ` (≈+${estimatedCoins})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#182B2F] hover:bg-[#1F373C] text-slate-100 font-medium text-sm flex items-center justify-center gap-2 border border-white/10 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>
              {mode === 'story'
                ? 'Reiniciar Modo História'
                : mode === 'pvp'
                  ? 'Voltar ao Lobby PvP'
                  : mode === 'tower_defense'
                    ? 'Reiniciar Defesa'
                    : mode === 'arena'
                      ? 'Reiniciar Arena'
                      : 'Reiniciar Expedição'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenDisplaySettings}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#142327] hover:bg-[#1B2F34] text-amber-200 font-medium text-sm flex items-center justify-center gap-2 border border-amber-400/25 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <SlidersHorizontal className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span>Tela, Rotação e Interface</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#142327] hover:bg-[#1B2F34] text-slate-200 font-medium text-sm flex items-center justify-center gap-2 border border-white/10 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
            )}
            <span>{soundEnabled ? 'Som: Ligado' : 'Som: Desligado'}</span>
          </button>

          <button
            type="button"
            onClick={onQuitToTitle}
            className="w-full min-h-[44px] px-4 rounded-xl text-slate-300 hover:text-white hover:bg-white/6 font-medium text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Voltar ao Início (Desistir)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  summary: RunSummary;
  user: User | null;
  publishingRanking: boolean;
  onPlayAgain: () => void;
  onOpenShop: (section?: ShopSection) => void;
  onOpenRanking: () => void;
  onSignInAndPublish: () => void;
  onBackToTitle: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GameOverModal({
  summary,
  user,
  publishingRanking,
  onPlayAgain,
  onOpenShop,
  onOpenRanking,
  onSignInAndPublish,
  onBackToTitle,
}: GameOverModalProps) {
  const starter = STARTERS.find((s) => s.id === summary.starterId) ?? STARTERS[0];
  const activeSkin = getSkinById(summary.skinId);
  const displayName = activeSkin ? activeSkin.name : starter.name;
  const displayDexId = activeSkin ? activeSkin.dexId : starter.dexId;
  const displayPokeApiSpriteId = activeSkin
    ? activeSkin.pokeApiSpriteId
    : starter.pokeApiSpriteId;
  const displayFallback = summary.isShiny
    ? activeSkin?.shinyFallbackColor ?? starter.shinyFallbackColor
    : activeSkin?.fallbackColor ?? starter.fallbackColor;
  const hasRecord = summary.isNewScoreRecord || summary.isNewWaveRecord;
  const isVictory = summary.endReason === 'victory';
  const isExtracted = summary.endReason === 'extracted';
  const convertibleCoins = Math.floor(summary.score / SCORE_PER_COIN);
  const accumulatedScore = summary.starterAccumulatedScore ?? 0;

  const isPvp = summary.mode === 'pvp';
  const isStory = summary.mode === 'story';
  const titleText = isStory
    ? isVictory || summary.storyCompleted
      ? 'História Concluída!'
      : isExtracted
        ? 'Jornada Encerrada'
        : 'Fim da Jornada'
    : isPvp
      ? isVictory
        ? 'Vitória no PvP!'
        : isExtracted
          ? 'PvP Encerrado'
          : summary.pvpWinnerName === 'Empate'
            ? 'Empate no PvP!'
            : `Vencedor: ${summary.pvpWinnerName ?? 'Rival'}`
      : isVictory
        ? summary.mode === 'tower_defense'
          ? 'Ovo Protegido! Rodada 150'
          : summary.mode === 'arena'
            ? 'Vitória na Arena! Rodada 150'
            : 'Vitória! Rodada 150 Concluída'
        : isExtracted
          ? 'Run Encerrada'
          : summary.mode === 'tower_defense'
            ? 'O Ovo Rachou!'
            : summary.mode === 'arena'
              ? 'Fim da Arena'
              : 'Fim da Expedição';

  const statusTag = isStory
    ? isVictory || summary.storyCompleted
      ? `Campeão da Campanha · ${STORY_TOTAL_CHAPTERS}/${STORY_TOTAL_CHAPTERS} Mapas Completos`
      : `Modo História · Cap. ${summary.storyChapterReached ?? summary.wave}/${STORY_TOTAL_CHAPTERS}${summary.storyMapName ? ` · ${summary.storyMapName}` : ''}`
    : isPvp
      ? isVictory
        ? `Campeão das ${summary.pvpTotalRounds ?? 3} Rodadas!`
        : `PvP Arena Aberta · ${summary.pvpRoundWins ?? 0}/${summary.pvpTotalRounds ?? 3} rodadas`
      : isVictory
        ? hasRecord
          ? 'Campeão Supremo · Novo Recorde'
          : 'Campeão da Rodada 150'
        : isExtracted
          ? hasRecord
            ? 'Pontos Coletados · Novo Recorde'
            : 'Pontos Coletados com Segurança'
          : hasRecord
            ? 'Novo Recorde Pessoal'
            : null;

  return (
    <div
      className="absolute inset-0 z-40 bg-[#081012]/82 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-md bg-[#111E21] border border-white/12 rounded-2xl p-5 shadow-2xl my-auto">
        <div className="flex items-center gap-3.5 pb-4 border-b border-white/10">
          <PokemonPortrait
            dexId={displayDexId}
            pokeApiSpriteId={displayPokeApiSpriteId}
            name={displayName}
            fallbackColor={displayFallback}
            emotion={isVictory || isExtracted || hasRecord ? 'Happy' : 'Pain'}
            isShiny={summary.isShiny}
            size="lg"
          />
          <div className="min-w-0">
            {statusTag && (
              <p
                className={`text-xs font-semibold mb-0.5 ${
                  isVictory
                    ? 'text-amber-300'
                    : isExtracted
                      ? 'text-emerald-300'
                      : 'text-amber-300'
                }`}
              >
                {statusTag}
              </p>
            )}
            <h2
              id="gameover-title"
              className="font-display text-2xl font-bold text-slate-100 leading-tight"
            >
              {titleText}
            </h2>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              <span className="text-xs text-slate-200 font-medium">
                {displayName}
                {summary.isShiny ? ' ★' : ''}
              </span>
              <GbaTypePlate type={summary.pokemonType} compact />
              <span className="text-xs font-mono-tabular text-slate-400">
                {isStory
                  ? `Cap. ${summary.storyChapterReached ?? summary.wave}/${STORY_TOTAL_CHAPTERS}`
                  : isPvp
                    ? `PvP (${summary.pvpTotalRounds ?? 3} Rodadas)`
                    : summary.mode === 'tower_defense'
                      ? 'Defesa do Ovo'
                      : summary.mode === 'arena'
                        ? 'Arena'
                        : `Nv.${summary.level}`}{' '}
                · {formatDuration(summary.durationSec)}
              </span>
            </div>
          </div>
        </div>

        {/* One-time Story Mode 20/20 Completion Reward: Brand-New Unowned Pokémon */}
        {summary.storyUnlockedStarterId && (() => {
          const rewardStarter = STARTERS.find((s) => s.id === summary.storyUnlockedStarterId);
          if (!rewardStarter) return null;
          return (
            <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-violet-500/20 via-amber-500/18 to-emerald-500/18 border border-amber-400/55 flex items-center gap-3">
              <PokemonPortrait
                dexId={rewardStarter.dexId}
                pokeApiSpriteId={rewardStarter.pokeApiSpriteId}
                name={rewardStarter.name}
                fallbackColor={rewardStarter.fallbackColor}
                emotion="Happy"
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Recompensa Única do Modo História!</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                  <span className="font-display font-bold text-sm text-slate-50">
                    {rewardStarter.name} Desbloqueado!
                  </span>
                  <GbaTypePlate type={rewardStarter.pokemonType} compact />
                </div>
                <p className="text-[11px] text-slate-200 leading-snug mt-0.5">
                  Agora disponível permanentemente na sua coleção para jogar.
                </p>
              </div>
            </div>
          );
        })()}

        {/* 10,000-point Evolution / Mega / Gigantamax Skin Unlock Milestone */}
        {summary.justUnlockedSkinsForStarter ? (
          <div className="mt-3 px-3 py-2.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/40 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <GbaItemSprite item="star_piece" size={18} />
              <p className="text-xs text-fuchsia-100 leading-snug">
                <strong className="text-amber-300">10.000 pts com {starter.name}!</strong> Skins de Evolução, Mega e Gigantamax desbloqueadas na Loja.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenShop('skins')}
              className="min-h-[34px] px-2.5 rounded-lg bg-amber-400 text-[#0B1416] text-[11px] font-bold shrink-0 whitespace-nowrap"
            >
              Ver Skins
            </button>
          </div>
        ) : accumulatedScore > 0 && accumulatedScore < SKIN_UNLOCK_SCORE_THRESHOLD ? (
          <div className="mt-3 px-3 py-2 rounded-xl bg-[#0D171A] border border-white/8">
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span>Progresso de Evoluções ({starter.name})</span>
              <span className="font-mono-tabular text-amber-300">
                {accumulatedScore.toLocaleString('pt-BR')} /{' '}
                {SKIN_UNLOCK_SCORE_THRESHOLD.toLocaleString('pt-BR')} pts
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all"
                style={{
                  width: `${Math.min(100, (accumulatedScore / SKIN_UNLOCK_SCORE_THRESHOLD) * 100)}%`,
                }}
              />
            </div>
          </div>
        ) : null}

        {/* Clean Unboxed Tabular Summary Grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 py-4 border-b border-white/10">
          <div>
            <span className="block text-xs text-slate-400">Pontuação Final</span>
            <span className="font-mono-tabular text-2xl font-bold text-amber-300">
              {summary.score.toLocaleString('pt-BR')}
            </span>
            <span className="block text-[11px] font-mono-tabular text-emerald-300 mt-0.5">
              ≈ +{convertibleCoins} moedas na Loja
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">
              {isStory ? 'Capítulo & KOs' : isPvp ? 'Rodadas Vencidas' : 'Onda & KOs'}
            </span>
            <span className="font-mono-tabular text-2xl font-bold text-slate-100">
              {isStory
                ? `Cap. ${summary.storyChapterReached ?? summary.wave}/${STORY_TOTAL_CHAPTERS}`
                : isPvp
                  ? `${summary.pvpRoundWins ?? 0}/${summary.pvpTotalRounds ?? 3}`
                  : `Onda ${summary.wave}`}
            </span>
            <span className="block text-[11px] font-mono-tabular text-slate-400 mt-0.5">
              {isStory && summary.storyMapName
                ? `${summary.storyMapName} · ${summary.koCount} KO`
                : `${summary.koCount} ${isPvp ? 'eliminações' : 'derrotados'}`}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Moedas Coletadas</span>
            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-lg font-bold text-amber-200">
              <GbaItemSprite item="nugget" size={16} />
              <span>+{summary.coinsEarned}</span>
            </span>
            {(summary.achievementCoinsEarned ?? 0) > 0 && (
              <span className="block text-[11px] font-mono-tabular text-amber-300 mt-0.5">
                +{summary.achievementCoinsEarned} bônus de conquistas
              </span>
            )}
          </div>
          <div>
            <span className="block text-xs text-slate-400">
              {isPvp ? 'Vencedor da Partida' : 'Chefes Vencidos'}
            </span>
            <span className="font-mono-tabular text-lg font-bold text-slate-200 truncate block">
              {isPvp ? summary.pvpWinnerName ?? '—' : summary.bossesDefeated}
            </span>
          </div>
        </div>

        {/* Newly Unlocked Achievements Callout */}
        {(summary.newlyUnlockedAchievements?.length ?? 0) > 0 && (
          <div className="py-3 border-b border-white/10">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {summary.newlyUnlockedAchievements!.length === 1
                    ? 'Conquista Desbloqueada!'
                    : `${summary.newlyUnlockedAchievements!.length} Conquistas Desbloqueadas!`}
                </span>
              </span>
              <span className="text-[11px] font-mono-tabular text-slate-400">
                {summary.totalUnlockedAchievements ?? summary.newlyUnlockedAchievements!.length}/
                {ACHIEVEMENTS.length} conquistas
              </span>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
              {summary.newlyUnlockedAchievements!.map((ach) => (
                <div
                  key={ach.id}
                  className="px-2.5 py-2 rounded-xl bg-amber-500/12 border border-amber-400/35 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <GbaItemSprite item={ach.itemIcon} size={18} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-amber-100 truncate">
                        {ach.title}
                      </p>
                      <p className="text-[11px] text-slate-300 leading-snug truncate">
                        {ach.description}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/35 text-[11px] font-mono-tabular font-bold text-amber-200">
                    +{ach.rewardCoins}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ranking Sync Callout (PvE modes + PvP Victories; hidden in Story Mode) */}
        {!isStory && (!isPvp || isVictory) && (
        <div className="py-3 border-b border-white/10 flex items-center justify-between gap-2.5">
          {summary.submittedToRanking ? (
            <>
              <div className="flex items-center gap-2 text-xs text-emerald-300 min-w-0">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="leading-snug">
                  {isPvp
                    ? 'Vitória registrada no Ranking PvP (Global, Semanal e Por Tipo).'
                    : summary.mode === 'tower_defense'
                      ? 'Placar publicado no Ranking da Defesa do Ovo (Global, Semanal e Por Tipo).'
                      : summary.mode === 'arena'
                        ? 'Placar publicado no Ranking da Arena (Global, Semanal e Por Tipo).'
                        : 'Placar publicado no Ranking Global, Semanal e Por Tipo.'}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenRanking}
                className="min-h-[38px] px-3 rounded-lg bg-[#182B2F] hover:bg-[#1F373C] text-amber-300 text-xs font-semibold shrink-0 whitespace-nowrap border border-white/10"
              >
                Ver Ranking
              </button>
            </>
          ) : !user ? (
            <>
              <p className="text-xs text-slate-300 leading-snug">
                {isPvp
                  ? 'Entre com Google para registrar esta vitória no Ranking PvP.'
                  : summary.mode === 'tower_defense'
                    ? 'Entre com Google para registrar esta pontuação no Ranking da Defesa do Ovo.'
                    : summary.mode === 'arena'
                      ? 'Entre com Google para registrar esta pontuação no Ranking da Arena.'
                      : 'Entre com Google para registrar esta pontuação nos Rankings.'}
              </p>
              <button
                type="button"
                disabled={publishingRanking}
                onClick={onSignInAndPublish}
                className="min-h-[40px] px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-semibold shrink-0 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{publishingRanking ? 'Enviando...' : 'Publicar'}</span>
              </button>
            </>
          ) : (
            <p className="text-xs text-slate-300">
              {publishingRanking
                ? isPvp
                  ? 'Registrando vitória no Ranking PvP...'
                  : 'Sincronizando placar com o Ranking...'
                : isPvp
                  ? 'Vitória PvP concluída.'
                  : 'Pontuação salva no seu perfil.'}
            </p>
          )}
        </div>
        )}

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full min-h-[48px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#0B1416] font-display font-bold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{isPvp ? 'Abrir Salas PvP' : 'Jogar novamente'}</span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onOpenShop()}
              className="min-h-[44px] px-2.5 rounded-xl bg-[#182B2F] hover:bg-[#1F373C] text-slate-100 font-medium text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <Store className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Loja</span>
            </button>
            <button
              type="button"
              onClick={onOpenRanking}
              className="min-h-[44px] px-2.5 rounded-xl bg-[#182B2F] hover:bg-[#1F373C] text-slate-100 font-medium text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Ranking</span>
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="min-h-[44px] px-2.5 rounded-xl bg-[#142327] hover:bg-[#1B2F34] text-slate-200 font-medium text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Início</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
