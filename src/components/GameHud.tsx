import { Heart, Pause, Shield, SlidersHorizontal, Sparkles, Volume2, VolumeX, Wind } from 'lucide-react';
import { HudSnapshot, StarterDefinition } from '../game/types';
import { GbaItemSprite, GbaStatusPlate, GbaTypePlate } from './GbaPixelIcons';
import { PokemonPortrait } from './PokemonPortrait';

interface GameHudProps {
  hud: HudSnapshot;
  starter: StarterDefinition;
  visualDexId?: string;
  visualPokeApiSpriteId?: number;
  visualName?: string;
  visualColor?: string;
  isShiny: boolean;
  soundEnabled: boolean;
  hudOpacity: number;
  waveBanner: {
    wave: number;
    zoneName: string;
    bossName?: string;
    isMegaBoss?: boolean;
  } | null;
  onToggleSound: () => void;
  onOpenDisplaySettings: () => void;
  onPause: () => void;
  onDash: () => void;
  onSuper: () => void;
}

function formatTime(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GameHud({
  hud,
  starter,
  visualDexId,
  visualPokeApiSpriteId,
  visualName,
  visualColor,
  isShiny,
  soundEnabled,
  hudOpacity,
  waveBanner,
  onToggleSound,
  onOpenDisplaySettings,
  onPause,
  onDash,
  onSuper,
}: GameHudProps) {
  const isPvp = hud.mode === 'pvp';
  const isStory = hud.mode === 'story';
  const topBarPercent =
    isPvp || hud.mode === 'arena' || isStory
      ? Math.min(100, Math.max(0, hud.waveProgress * 100))
      : Math.min(100, Math.max(0, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const hpPercent = Math.min(100, Math.max(0, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const hpColor =
    hpPercent > 45 ? 'bg-emerald-500' : hpPercent > 22 ? 'bg-amber-400' : 'bg-rose-500';

  const dashCircumference = 2 * Math.PI * 25;
  const dashStrokeOffset = dashCircumference * (1 - hud.dashCooldownRatio);

  const superRadius = 29;
  const superCircumference = 2 * Math.PI * superRadius;
  const isSuperChanneling = hud.superActiveRatio > 0;
  const superRingProgress = isSuperChanneling
    ? hud.superActiveRatio
    : Math.min(1, Math.max(0, hud.superCharge / 100));
  const superStrokeOffset = superCircumference * (1 - superRingProgress);

  const bossCount = hud.bosses.length;
  const bossContainerClass =
    bossCount === 1
      ? 'mx-auto mt-2 max-w-md px-3'
      : bossCount === 2
        ? 'mx-auto mt-2 max-w-2xl px-2.5 sm:px-3 grid grid-cols-2 gap-1.5 sm:gap-2'
        : 'mx-auto mt-2 max-w-4xl px-2.5 sm:px-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5';
  const isCompactBossBar = bossCount >= 2;

  return (
    <>
      {/* Top Edge Progress Strip (Wave Progress in Arena, XP in Dungeon) + Compact 48px HUD Bar */}
      <div
        className="pointer-events-none absolute top-0 left-0 right-0 z-20 pt-safe transition-opacity duration-150"
        style={{ opacity: hudOpacity }}
      >
        <div className="h-1 w-full bg-[#091214]/90">
          <div
            className={`h-full transition-all duration-150 ${
              isStory
                ? 'bg-violet-400'
                : isPvp
                  ? 'bg-rose-400'
                  : hud.mode === 'arena'
                    ? 'bg-emerald-400'
                    : 'bg-amber-400'
            }`}
            style={{ width: `${topBarPercent}%` }}
          />
        </div>

        <div className="h-12 px-3 sm:px-4 bg-[#0D1719]/88 backdrop-blur-md border-b border-white/10 flex items-center justify-between gap-2">
          {/* Left: Explorer Portrait + HP, Level/Mode, Brawl Stars Ammo Bar & Active Status */}
          <div className="flex items-center gap-2 min-w-0">
            <PokemonPortrait
              dexId={visualDexId ?? starter.dexId}
              pokeApiSpriteId={visualPokeApiSpriteId ?? starter.pokeApiSpriteId}
              name={visualName ?? starter.name}
              fallbackColor={
                visualColor ?? (isShiny ? starter.shinyFallbackColor : starter.fallbackColor)
              }
              emotion={hpPercent < 30 || hud.playerStatuses.length > 0 ? 'Pain' : 'Determined'}
              isShiny={isShiny}
              size="sm"
              className="w-8 h-8 rounded-md"
            />
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-mono-tabular leading-none">
                <Heart className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="text-slate-100 font-semibold">
                  {hud.hp}/{hud.maxHp}
                </span>
                {typeof hud.armorHp === 'number' && hud.armorHp > 0 && (
                  <span
                    className="inline-flex items-center gap-0.5 text-slate-200 font-bold whitespace-nowrap"
                    title="Armadura Encouraçada (absorve dano antes da vida)"
                  >
                    <Shield className="w-3 h-3 text-slate-300 shrink-0" aria-hidden="true" />
                    +{hud.armorHp}
                  </span>
                )}
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span
                  className={`font-semibold whitespace-nowrap ${
                    isStory
                      ? 'text-violet-300'
                      : isPvp
                        ? 'text-rose-300'
                        : hud.mode === 'arena'
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                  }`}
                >
                  {isStory
                    ? `Nv.${hud.level}`
                    : isPvp
                      ? `PvP ${hud.coopRoomCode ?? ''}`
                      : hud.mode === 'arena'
                        ? hud.coopRoomCode
                          ? `Co-op ${hud.coopPlayerCount ?? 2}J · ${hud.coopRoomCode}`
                          : hud.arenaEvolutionStage && hud.arenaEvolutionStage > 0
                            ? `Arena · Evo ${hud.arenaEvolutionStage}`
                            : 'Arena'
                        : `Nv.${hud.level}`}
                </span>
                {hud.playerStatuses.map((st) => (
                  <GbaStatusPlate key={st} status={st} />
                ))}
              </div>
              <div className="mt-1 w-24 sm:w-28 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full ${hpColor} transition-all duration-150`}
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
              {typeof hud.armorHp === 'number' &&
                typeof hud.armorMaxHp === 'number' &&
                hud.armorHp > 0 &&
                hud.armorMaxHp > 0 && (
                  <div
                    className="mt-0.5 w-24 sm:w-28 h-1.5 rounded-full bg-slate-900/90 border border-slate-300/40 overflow-hidden"
                    aria-label={`Armadura ${hud.armorHp} de ${hud.armorMaxHp}`}
                  >
                    <div
                      className="h-full bg-gradient-to-r from-slate-300 via-sky-200 to-white transition-all duration-150"
                      style={{
                        width: `${Math.max(0, Math.min(100, Math.round((hud.armorHp / hud.armorMaxHp) * 100)))}%`,
                      }}
                    />
                  </div>
                )}
              {isPvp && typeof hud.pvpMaxAmmo === 'number' && typeof hud.pvpAmmo === 'number' && (
                <div
                  className="mt-1 w-24 sm:w-28 flex items-center gap-0.5"
                  aria-label={`Munição ${Math.floor(hud.pvpAmmo)} de ${hud.pvpMaxAmmo}`}
                >
                  {Array.from({ length: hud.pvpMaxAmmo }).map((_, idx) => {
                    const fill = Math.max(0, Math.min(1, hud.pvpAmmo! - idx));
                    return (
                      <div
                        key={idx}
                        className="flex-1 h-1.5 rounded-xs bg-white/15 overflow-hidden"
                      >
                        <div
                          className={`h-full transition-[width] duration-75 ${
                            fill >= 1 ? 'bg-amber-400' : 'bg-amber-300/65'
                          }`}
                          style={{ width: `${Math.round(fill * 100)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Center: Clean unboxed Chapter/Round/Wave / Score / Timer readout */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm font-mono-tabular text-slate-200 whitespace-nowrap shrink-0">
            {isStory && hud.story ? (
              <>
                <span className="font-semibold text-violet-300">
                  Cap. {hud.story.chapterNumber}/{hud.story.totalChapters}
                </span>
                <span className="hidden sm:inline text-slate-500" aria-hidden="true">·</span>
                <span className="hidden sm:inline font-sans font-semibold text-slate-100">
                  {hud.story.mapName}
                </span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-300">
                  {hud.score.toLocaleString('pt-BR')} pts
                </span>
              </>
            ) : isPvp ? (
              <>
                <span className="font-semibold text-rose-300">
                  Rodada {hud.pvpRound ?? 1}/{hud.pvpMaxRounds ?? 3}
                </span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="font-semibold text-amber-300">
                  {Math.floor(hud.pvpAmmo ?? 0)}/{hud.pvpMaxAmmo ?? 3} mun.
                </span>
                <span className="hidden sm:inline text-slate-500" aria-hidden="true">·</span>
                <span className="hidden sm:inline text-slate-300">{formatTime(hud.elapsedSec)}</span>
              </>
            ) : (
              <>
                <span className="font-semibold text-amber-300">
                  Onda {hud.wave}
                  {hud.mode === 'arena' && typeof hud.arenaEnemiesRemaining === 'number'
                    ? ` (${hud.arenaEnemiesRemaining})`
                    : ''}
                </span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-300">
                  {hud.score.toLocaleString('pt-BR')} pts
                </span>
                <span className="hidden sm:inline text-slate-500" aria-hidden="true">·</span>
                <span className="hidden sm:inline text-slate-300">{formatTime(hud.elapsedSec)}</span>
              </>
            )}
          </div>

          {/* Right: Display Settings, Audio & Pause 44x44 touch controls */}
          <div className="pointer-events-auto flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onOpenDisplaySettings}
              aria-label="Configurar tela, rotação e transparência"
              title="Tela, Rotação e Interface"
              className="min-h-[44px] min-w-[40px] flex items-center justify-center text-slate-300 hover:text-amber-300 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-amber-400 rounded-lg"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Silenciar som' : 'Ativar som'}
              className="min-h-[44px] min-w-[40px] flex items-center justify-center text-slate-300 hover:text-white active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-amber-400 rounded-lg"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pausar jogo"
              className="min-h-[44px] min-w-[40px] flex items-center justify-center text-slate-200 hover:text-white active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-amber-400 rounded-lg"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Story Mode Live Objective Strip */}
        {isStory && hud.story && (
          <div className="mx-auto mt-1.5 flex justify-center px-3">
            <div className="px-3.5 py-1.5 rounded-xl bg-[#0F1B22]/92 backdrop-blur-md border border-violet-400/45 shadow-md flex items-center gap-2 text-xs text-slate-100 max-w-full">
              <GbaItemSprite
                item={
                  hud.story.phase === 'find_pokeball'
                    ? 'pokeball'
                    : hud.story.phase === 'portal'
                      ? 'star_piece'
                      : 'masterball'
                }
                size={16}
              />
              <span className="font-medium truncate">{hud.story.objectiveText}</span>
              {hud.story.phase === 'combat' && hud.story.killsTarget > 0 && (
                <span className="font-mono-tabular font-bold text-violet-300 shrink-0">
                  {hud.story.killsCurrent}/{hud.story.killsTarget}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Ditto Transformation Active Timer Strip */}
        {hud.dittoTransformName &&
          typeof hud.dittoTransformRemaining === 'number' &&
          hud.dittoTransformRemaining > 0 && (
            <div className="mx-auto mt-1.5 flex justify-center px-3">
              <div className="px-3 py-1 rounded-full bg-fuchsia-950/90 backdrop-blur-md border border-fuchsia-400/55 shadow-md flex items-center gap-1.5 text-[11px] font-mono-tabular text-fuchsia-100">
                <Sparkles className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" aria-hidden="true" />
                <span className="font-sans font-semibold text-fuchsia-200">
                  Ditto → {hud.dittoTransformName}
                </span>
                <span className="text-fuchsia-400" aria-hidden="true">·</span>
                <span className="font-bold text-amber-300">
                  {Math.ceil(hud.dittoTransformRemaining)}s
                </span>
              </div>
            </div>
          )}

        {/* Active Special Mechanic Status Badge (Rage, Gyarados, Disguise, Stealth, etc.) */}
        {hud.specialStatusBadge && (
          <div className="mx-auto mt-1.5 flex justify-center px-3">
            <div className="px-3 py-1 rounded-lg bg-[#0F1E24]/92 backdrop-blur-md border border-amber-300/45 shadow-md flex items-center gap-1.5 text-[11px] font-mono-tabular text-amber-200">
              <Sparkles className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
              <span className="font-sans font-semibold">{hud.specialStatusBadge}</span>
            </div>
          </div>
        )}

        {/* PvP 3-Round Live Scoreboard Strip */}
        {isPvp && hud.pvpStandings && hud.pvpStandings.length > 0 && (
          <div className="px-3 sm:px-4 mt-2 flex flex-wrap items-center justify-center gap-2">
            {hud.pvpStandings.map((fighter) => {
              const fPct = Math.min(100, Math.max(0, (fighter.hp / Math.max(1, fighter.maxHp)) * 100));
              return (
                <div
                  key={fighter.id}
                  className={`px-2.5 py-1 rounded-lg backdrop-blur-md border flex items-center gap-2 ${
                    !fighter.alive
                      ? 'bg-[#190D12]/80 border-rose-500/35 opacity-65'
                      : fighter.isLocal
                        ? 'bg-[#0F2426]/88 border-amber-400/55'
                        : 'bg-[#1F1016]/88 border-rose-400/45'
                  }`}
                >
                  <PokemonPortrait
                    dexId={fighter.visualDexId}
                    pokeApiSpriteId={fighter.visualPokeApiSpriteId}
                    name={fighter.name}
                    fallbackColor={fighter.visualColor}
                    emotion={!fighter.alive ? 'Pain' : 'Determined'}
                    isShiny={fighter.isShiny}
                    size="sm"
                    className={`w-6 h-6 rounded ${!fighter.alive ? 'grayscale' : ''}`}
                  />
                  <div className="min-w-[82px]">
                    <div className="flex items-center justify-between gap-2 text-[10px] leading-none">
                      <span className="font-semibold text-slate-100 truncate max-w-[74px]">
                        {fighter.name}
                        {fighter.isLocal ? ' (Você)' : ''}
                      </span>
                      <span className="font-mono-tabular font-bold text-amber-300">
                        {fighter.roundWins}/{hud.pvpMaxRounds ?? 3}V
                      </span>
                    </div>
                    <div className="mt-1 w-full h-1 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-150 ${
                          !fighter.alive
                            ? 'bg-slate-500'
                            : fighter.isLocal
                              ? 'bg-emerald-400'
                              : 'bg-rose-400'
                        }`}
                        style={{ width: `${fighter.alive ? fPct : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* PvP Round Intermission / Eliminated Banner */}
        {isPvp && hud.pvpIntermissionText && (
          <div className="mx-auto mt-2 flex justify-center px-4">
            <div className="bg-[#18121B]/94 backdrop-blur-md border border-amber-400/55 rounded-xl px-4 py-2 text-center shadow-lg">
              <p className="text-xs sm:text-sm font-display font-bold text-amber-200">
                {hud.pvpIntermissionText}
              </p>
            </div>
          </div>
        )}

        {isPvp && hud.pvpEliminated && !hud.pvpIntermissionText && (
          <div className="mx-auto mt-2 flex justify-center px-4">
            <div className="bg-rose-950/92 backdrop-blur-md border border-rose-400/60 rounded-xl px-4 py-1.5 text-center shadow-lg">
              <p className="text-xs font-semibold text-rose-200">
                Você foi eliminado nesta rodada · Aguardando a próxima rodada...
              </p>
            </div>
          </div>
        )}

        {/* Co-op Arena Teammates Strip */}
        {hud.coopAllies && hud.coopAllies.length > 0 && (
          <div className="px-3 sm:px-4 mt-2 flex flex-wrap items-center gap-2">
            {hud.coopAllies.map((ally) => {
              const allyPct = Math.min(100, Math.max(0, (ally.hp / Math.max(1, ally.maxHp)) * 100));
              return (
                <div
                  key={ally.id}
                  className={`px-2 py-1 rounded-lg backdrop-blur-md border flex items-center gap-2 ${
                    ally.downed
                      ? 'bg-rose-950/85 border-rose-400/60'
                      : 'bg-[#0D1719]/85 border-sky-400/35'
                  }`}
                >
                  <PokemonPortrait
                    dexId={ally.visualDexId}
                    pokeApiSpriteId={ally.visualPokeApiSpriteId}
                    name={ally.name}
                    fallbackColor={ally.visualColor}
                    emotion={ally.downed ? 'Pain' : 'Determined'}
                    isShiny={ally.isShiny}
                    size="sm"
                    className={`w-6 h-6 rounded ${ally.downed ? 'opacity-60 grayscale' : ''}`}
                  />
                  <div className="min-w-[76px]">
                    <div className="flex items-center justify-between gap-1.5 text-[10px] leading-none">
                      <span className="font-semibold text-slate-100 truncate max-w-[76px]">
                        {ally.name}
                      </span>
                      <span
                        className={`font-mono-tabular font-bold ${
                          ally.downed ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {ally.downed ? 'CAÍDO' : `${ally.hp}`}
                      </span>
                    </div>
                    <div className="mt-1 w-full h-1 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-150 ${
                          ally.downed
                            ? 'bg-rose-400'
                            : allyPct > 45
                              ? 'bg-sky-400'
                              : 'bg-amber-400'
                        }`}
                        style={{
                          width: `${ally.downed ? Math.round(ally.reviveProgress * 100) : allyPct}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Co-op Downed / Waiting Upgrade Callouts */}
        {hud.coopIsDowned && (
          <div className="mx-auto mt-2 flex justify-center px-4">
            <div className="bg-rose-950/92 backdrop-blur-md border border-rose-400/60 rounded-xl px-4 py-1.5 text-center shadow-lg">
              <p className="text-xs font-semibold text-rose-200">
                Você caiu! Um aliado pode se aproximar para reviver você (ou aguarde o fim da onda).
              </p>
            </div>
          </div>
        )}

        {typeof hud.coopWaitingUpgradeCount === 'number' && hud.coopWaitingUpgradeCount > 0 && (
          <div className="mx-auto mt-2 flex justify-center px-4">
            <div className="bg-[#0D1719]/92 backdrop-blur-md border border-emerald-400/45 rounded-xl px-4 py-1.5 text-center shadow-lg">
              <p className="text-xs font-semibold text-emerald-200">
                Aguardando {hud.coopWaitingUpgradeCount}{' '}
                {hud.coopWaitingUpgradeCount === 1 ? 'aliado escolher' : 'aliados escolherem'} melhoria...
              </p>
            </div>
          </div>
        )}

        {/* Multi-Boss & Mega Boss Health Bars */}
        {bossCount > 0 && (
          <div
            className={
              hud.bosses.some((b) => b.isMegaBoss)
                ? 'mx-auto mt-2 max-w-lg px-3'
                : bossContainerClass
            }
          >
            {hud.bosses.map((boss) => {
              const bossPct = Math.min(100, Math.max(0, (boss.hp / Math.max(1, boss.maxHp)) * 100));
              const isMega = Boolean(boss.isMegaBoss);
              const isEnraged = isMega && bossPct <= 50;
              return (
                <div
                  key={boss.id}
                  className={`backdrop-blur-md rounded-xl flex items-center border ${
                    isMega
                      ? 'p-2.5 gap-3 bg-gradient-to-r from-[#0B1615]/95 via-[#13221C]/95 to-[#1D1B10]/95 shadow-[0_0_24px_rgba(250,204,21,0.28)]'
                      : `bg-[#0D1719]/92 ${isCompactBossBar ? 'p-1.5 gap-2' : 'p-2 gap-2.5'}`
                  }`}
                  style={{
                    borderColor: isMega ? '#FACC15CC' : `${boss.accentColor}66`,
                  }}
                >
                  <PokemonPortrait
                    dexId={boss.dexId}
                    pokeApiSpriteId={boss.pokeApiSpriteId}
                    isShiny={Boolean(boss.isShiny)}
                    name={boss.name}
                    fallbackColor={boss.accentColor}
                    emotion="Determined"
                    size={isMega ? 'md' : 'sm'}
                    className={
                      isMega
                        ? 'w-11 h-11 border-amber-300/80'
                        : isCompactBossBar
                          ? 'w-7 h-7 sm:w-8 sm:h-8'
                          : 'w-9 h-9'
                    }
                  />
                  <div className="flex-1 min-w-0">
                    {isMega && (
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-[10px] font-mono-tabular font-bold uppercase tracking-widest text-amber-300">
                          ★ MEGA CHEFE · TEMPESTADE DELTA
                        </span>
                        {isEnraged && (
                          <span className="text-[10px] font-mono-tabular font-bold uppercase tracking-wider text-emerald-300">
                            FÚRIA
                          </span>
                        )}
                      </div>
                    )}
                    <div
                      className={`flex items-center justify-between gap-1.5 mb-1 ${
                        isMega ? 'text-xs sm:text-sm' : isCompactBossBar ? 'text-[11px] sm:text-xs' : 'text-xs'
                      }`}
                    >
                      <div className="flex items-center gap-1 min-w-0">
                        <span
                          className={`font-display font-bold truncate ${
                            isMega ? 'text-amber-100' : 'text-slate-100'
                          }`}
                        >
                          {boss.name}
                        </span>
                        <span className={isCompactBossBar && !isMega ? 'hidden sm:inline-flex' : 'inline-flex'}>
                          <GbaTypePlate type={boss.pokemonType} compact />
                        </span>
                        {boss.statuses.slice(0, isCompactBossBar && !isMega ? 1 : 3).map((st) => (
                          <GbaStatusPlate key={st} status={st} />
                        ))}
                      </div>
                      <span className="font-mono-tabular text-slate-200 shrink-0 text-[10px] sm:text-xs">
                        {boss.hp.toLocaleString('pt-BR')}/{boss.maxHp.toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <div
                      className={`${
                        isMega ? 'h-2.5' : isCompactBossBar ? 'h-1.5 sm:h-2' : 'h-2'
                      } rounded-full bg-black/65 overflow-hidden`}
                    >
                      <div
                        className="h-full transition-all duration-150"
                        style={{
                          width: `${bossPct}%`,
                          background: isMega
                            ? 'linear-gradient(90deg, #10B981 0%, #FACC15 65%, #FB923C 100%)'
                            : boss.accentColor,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Brief Non-Blocking Wave / Boss / Mega Boss Transition Callout */}
        {waveBanner && (
          <div className="mx-auto mt-2.5 flex justify-center px-4">
            {waveBanner.isMegaBoss ? (
              <div className="bg-gradient-to-r from-[#0C1814]/95 via-[#182214]/95 to-[#1E190B]/95 backdrop-blur-md border border-amber-300/70 rounded-xl px-5 py-2.5 text-center shadow-[0_0_28px_rgba(250,204,21,0.3)]">
                <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                  ★ ALERTA DE MEGA CHEFE · ONDA {waveBanner.wave} ★
                </p>
                <p className="font-display text-base sm:text-lg font-bold text-amber-300 mt-0.5">
                  {waveBanner.bossName}
                </p>
                <p className="text-[11px] text-slate-200 mt-0.5">
                  Todos os inimigos recuaram diante da Tempestade Delta!
                </p>
              </div>
            ) : (
              <div className="bg-[#0D1719]/90 backdrop-blur-md border border-amber-400/30 rounded-xl px-4 py-2 text-center shadow-lg">
                <p className="font-display text-sm sm:text-base font-bold text-amber-300">
                  {isStory
                    ? waveBanner.bossName
                      ? `Capítulo ${waveBanner.wave} · Guardião: ${waveBanner.bossName}`
                      : `Capítulo ${waveBanner.wave} · ${waveBanner.zoneName}`
                    : waveBanner.bossName
                      ? `Onda ${waveBanner.wave} · ${
                          waveBanner.bossName.includes('&') ? 'Chefes' : 'Chefe'
                        }: ${waveBanner.bossName}`
                      : `Onda ${waveBanner.wave} · ${waveBanner.zoneName}`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Brawl Stars-Style Super & Dash Buttons: tucked above Right Attack Joystick on mobile/touch, bottom-right on desktop */}
      <div
        className="pointer-events-none absolute bottom-[162px] right-4 lg:bottom-6 lg:right-6 [@media(pointer:coarse)]:bottom-[162px] [@media(pointer:coarse)]:right-4 z-20 pb-safe flex flex-row items-end gap-2.5 transition-opacity duration-150"
        style={{ opacity: hudOpacity }}
      >
        {/* Super Attack Circular Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onSuper();
          }}
          disabled={!hud.superReady}
          title={`${starter.superMoveName}: ${starter.superMoveDesc}`}
          aria-label={
            hud.superReady
              ? `Usar Super Ataque: ${starter.superMoveName}`
              : `Super Ataque carregando (${hud.superCharge}%)`
          }
          className={`pointer-events-auto touch-none relative w-[68px] h-[68px] rounded-full flex flex-col items-center justify-center transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-amber-400 ${
            hud.superReady
              ? 'bg-[#16272B]/95 text-amber-200 shadow-lg'
              : isSuperChanneling
                ? 'bg-[#192D32]/92 text-slate-100'
                : 'bg-[#0E181B]/80 text-slate-400'
          }`}
          style={
            hud.superReady
              ? { boxShadow: `0 0 18px ${starter.typeColor}55` }
              : undefined
          }
        >
          <svg
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
            viewBox="0 0 68 68"
            aria-hidden="true"
          >
            <circle
              cx="34"
              cy="34"
              r={superRadius}
              fill="none"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="3.5"
            />
            <circle
              cx="34"
              cy="34"
              r={superRadius}
              fill="none"
              stroke={
                hud.superReady || isSuperChanneling
                  ? starter.typeColor
                  : '#94A3B8'
              }
              strokeWidth="3.5"
              strokeDasharray={superCircumference}
              strokeDashoffset={superStrokeOffset}
              strokeLinecap="round"
            />
          </svg>
          <Sparkles
            className="w-5 h-5"
            style={
              hud.superReady || isSuperChanneling
                ? { color: starter.typeColor }
                : undefined
            }
          />
          <span className="text-[9.5px] font-bold tracking-tight leading-none mt-0.5 uppercase">
            {isSuperChanneling ? 'ATIVO' : hud.superReady ? 'SUPER' : `${hud.superCharge}%`}
          </span>
        </button>

        {/* Dash Circular Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onDash();
          }}
          disabled={!hud.dashReady}
          aria-label="Usar Dash"
          className={`pointer-events-auto touch-none relative w-[60px] h-[60px] rounded-full flex flex-col items-center justify-center transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-amber-400 ${
            hud.dashReady
              ? 'bg-[#122226]/92 text-amber-300 shadow-lg shadow-black/45'
              : 'bg-[#0E181B]/75 text-slate-500'
          }`}
        >
          <svg
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
            viewBox="0 0 60 60"
            aria-hidden="true"
          >
            <circle
              cx="30"
              cy="30"
              r="25"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="3"
            />
            <circle
              cx="30"
              cy="30"
              r="25"
              fill="none"
              stroke={hud.dashReady ? '#F59E0B' : '#64748B'}
              strokeWidth="3"
              strokeDasharray={dashCircumference}
              strokeDashoffset={dashStrokeOffset}
              strokeLinecap="round"
            />
          </svg>
          <Wind className="w-5 h-5" />
          <span className="text-[10px] font-semibold tracking-tight leading-none mt-0.5">
            Dash
          </span>
        </button>
      </div>

      {/* Subtle Bottom Status Strip: centered between mobile dual joysticks, bottom-left on desktop with mouse controls hint */}
      <div
        className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 lg:left-4 lg:translate-x-0 lg:bottom-5 z-10 pb-safe transition-opacity duration-150"
        style={{ opacity: hudOpacity }}
      >
        <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-mono-tabular text-slate-300/95 drop-shadow whitespace-nowrap">
          <span className="hidden sm:inline">{hud.zoneName}</span>
          <span className="hidden sm:inline text-slate-500" aria-hidden="true">·</span>
          {hud.mode === 'arena' && typeof hud.arenaEnemiesRemaining === 'number' && (
            <>
              <span className="text-emerald-300 font-semibold">
                {hud.arenaEnemiesRemaining} restam
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
            </>
          )}
          <span className="inline-flex items-center gap-1 text-amber-300">
            <GbaItemSprite item="nugget" size={13} />
            <span>{hud.coinsRun}</span>
          </span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span>{hud.koCount} KO</span>
          <span className="sm:hidden text-slate-500" aria-hidden="true">·</span>
          <span className="sm:hidden text-slate-300">{formatTime(hud.elapsedSec)}</span>
          <span className="hidden lg:inline text-slate-500" aria-hidden="true">·</span>
          <span className="hidden lg:inline font-sans text-[11px] text-slate-400">
            WASD · Esq. Atirar · Dir./Q Super · Espaço Dash
          </span>
        </div>
      </div>
    </>
  );
}
