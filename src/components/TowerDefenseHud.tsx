import {
  Check,
  Coins,
  FastForward,
  Heart,
  Lock,
  Pause,
  Play,
  Repeat,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TD_TOWER_DEFS, TD_TOWER_ORDER } from '../game/tdConstants';
import { StarterId, TdHudSnapshot, TdTargetMode } from '../game/types';
import { GbaItemSprite, GbaTypePlate } from './GbaPixelIcons';
import { PokemonPortrait } from './PokemonPortrait';

interface TowerDefenseHudProps {
  hud: TdHudSnapshot;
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
  onSelectTowerToPlace: (starterId: StarterId | null) => void;
  onConfirmTouchPlacement: () => void;
  onStartNextWave: () => void;
  onToggleAutoWave: () => void;
  onToggleSpeed: () => void;
  onTriggerEggShield: () => void;
  onUpgradeTower: () => void;
  onSellTower: () => void;
  onSetTargeting: (mode: TdTargetMode) => void;
  onClearSelectedTower: () => void;
}

const TARGET_MODES: Array<{ id: TdTargetMode; label: string }> = [
  { id: 'first', label: 'Primeiro' },
  { id: 'last', label: 'Último' },
  { id: 'strong', label: 'Forte' },
  { id: 'close', label: 'Perto' },
];

export function TowerDefenseHud({
  hud,
  soundEnabled,
  hudOpacity,
  waveBanner,
  onToggleSound,
  onOpenDisplaySettings,
  onPause,
  onSelectTowerToPlace,
  onConfirmTouchPlacement,
  onStartNextWave,
  onToggleAutoWave,
  onToggleSpeed,
  onTriggerEggShield,
  onUpgradeTower,
  onSellTower,
  onSetTargeting,
  onClearSelectedTower,
}: TowerDefenseHudProps) {
  const sel = hud.selectedTower;
  const placingDef = hud.placingStarterId
    ? TD_TOWER_DEFS[hud.placingStarterId]
    : null;
  const eggDanger = hud.eggHp <= Math.max(4, Math.floor(hud.maxEggHp * 0.35));

  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between transition-opacity duration-150"
      style={{ opacity: hudOpacity }}
    >
      {/* Top Status Strip */}
      <div className="px-2.5 sm:px-4 pt-safe pt-2 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          {/* Egg HP, Gold, Wave & Score */}
          <div className="pointer-events-auto flex items-center flex-wrap gap-1.5 sm:gap-2.5 bg-[#0C1719]/90 backdrop-blur-md border border-white/12 rounded-xl px-2.5 sm:px-3.5 py-1.5 shadow-lg">
            <div className="flex items-center gap-1.5" title="Vida do Ovo Pokémon">
              <Heart
                className={`w-4 h-4 shrink-0 ${
                  eggDanger ? 'text-rose-400 fill-rose-400' : 'text-emerald-400 fill-emerald-400'
                }`}
                aria-hidden="true"
              />
              <span
                className={`font-mono-tabular text-xs sm:text-sm font-bold ${
                  eggDanger ? 'text-rose-200' : 'text-slate-100'
                }`}
              >
                Ovo {hud.eggHp}/{hud.maxEggHp}
              </span>
              {hud.eggShield > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-mono-tabular font-bold text-amber-300">
                  <Shield className="w-3 h-3" aria-hidden="true" />+{hud.eggShield}
                </span>
              )}
            </div>

            <span className="text-slate-600" aria-hidden="true">
              |
            </span>

            <div className="flex items-center gap-1 text-amber-300" title="Ouro de Defesa">
              <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-mono-tabular text-xs sm:text-sm font-bold">
                {hud.tdGold}
              </span>
            </div>

            <span className="text-slate-600" aria-hidden="true">
              |
            </span>

            <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-sky-300">
              Onda {hud.wave}/{hud.maxWave}
            </span>

            <span className="hidden sm:inline text-slate-600" aria-hidden="true">
              |
            </span>

            <span className="hidden sm:inline font-mono-tabular text-xs text-slate-300">
              {hud.score.toLocaleString('pt-BR')} pts
            </span>
          </div>

          {/* Right Quick Actions: Egg Shield Burst, Sound, Pause */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTriggerEggShield}
              disabled={!hud.eggActionReady}
              title={`Pulso Protetor do Ovo: +4 Escudo e empurra inimigos próximos (${hud.eggActionCost} Ouro)`}
              className={`min-h-[40px] px-2.5 sm:px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
                hud.eggActionReady
                  ? 'bg-amber-400/20 hover:bg-amber-400/30 border-amber-300/60 text-amber-200 active:scale-95'
                  : 'bg-[#0C1719]/85 border-white/10 text-slate-400 opacity-65'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Escudo</span>
              <span className="font-mono-tabular text-[11px]">{hud.eggActionCost}</span>
            </button>

            <button
              type="button"
              onClick={onOpenDisplaySettings}
              aria-label="Configurar tela, rotação e transparência"
              title="Tela, Rotação e Interface"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#0C1719]/90 hover:bg-[#15282B] border border-white/12 text-slate-200 hover:text-amber-300 flex items-center justify-center transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Silenciar som' : 'Ativar som'}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#0C1719]/90 hover:bg-[#15282B] border border-white/12 text-slate-200 flex items-center justify-center transition-colors"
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
              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#0C1719]/90 hover:bg-[#15282B] border border-white/12 text-slate-200 flex items-center justify-center transition-colors"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Active Boss HP Bar + Wave Modifier Hint */}
        <div className="flex flex-col items-center gap-1.5">
          {hud.activeBoss && (
            <div className="w-full max-w-md bg-[#111E21]/92 border border-rose-400/45 rounded-xl px-3 py-1.5 flex items-center gap-2.5 shadow-lg">
              <PokemonPortrait
                dexId={hud.activeBoss.dexId}
                pokeApiSpriteId={hud.activeBoss.pokeApiSpriteId}
                name={hud.activeBoss.name}
                fallbackColor={hud.activeBoss.accentColor}
                isShiny={hud.activeBoss.isShiny}
                size="sm"
                className="w-7 h-7 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-rose-200 truncate">{hud.activeBoss.name}</span>
                  <span className="font-mono-tabular text-slate-200">
                    {hud.activeBoss.hp.toLocaleString('pt-BR')} /{' '}
                    {hud.activeBoss.maxHp.toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-black/50 overflow-hidden">
                  <div
                    className="h-full bg-rose-500 transition-[width] duration-75"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {waveBanner && (
            <div
              className={`px-3.5 py-1 rounded-xl border text-xs font-display font-bold tracking-wide shadow-md ${
                waveBanner.isMegaBoss
                  ? 'bg-rose-950/90 border-rose-400/60 text-rose-200'
                  : waveBanner.bossName
                    ? 'bg-amber-950/90 border-amber-400/55 text-amber-200'
                    : 'bg-[#0C1719]/88 border-white/15 text-slate-100'
              }`}
            >
              {waveBanner.bossName
                ? `Onda ${waveBanner.wave} · ${waveBanner.bossName}`
                : waveBanner.zoneName}
            </div>
          )}

          {hud.waveModifierHint && !waveBanner && (
            <div className="px-2.5 py-0.5 rounded-lg bg-[#0C1719]/80 border border-white/10 text-[11px] text-amber-200/90 font-medium">
              {hud.waveModifierHint}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Area: Selected Tower Inspector + Placement Helper + Tower Dock */}
      <div className="px-2.5 sm:px-4 pb-safe pb-2 flex flex-col gap-2">
        {/* Selected Placed Tower Inspector */}
        {sel && (
          <div className="pointer-events-auto self-center sm:self-end w-full max-w-md bg-[#0E1B1E]/95 backdrop-blur-md border border-amber-400/40 rounded-2xl p-3 shadow-2xl">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <PokemonPortrait
                  dexId={sel.dexId}
                  pokeApiSpriteId={sel.pokeApiSpriteId}
                  name={sel.displayName}
                  fallbackColor={TD_TOWER_DEFS[sel.starterId].typeColor}
                  isShiny={sel.isShiny}
                  size="sm"
                  className="w-10 h-10 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display font-bold text-sm text-slate-100 truncate">
                      {sel.displayName}
                      {sel.isShiny ? ' ★' : ''}
                    </span>
                    <GbaTypePlate type={sel.pokemonType} compact />
                    <span className="text-[11px] font-mono-tabular font-bold text-amber-300">
                      Nv.{sel.tier}/{sel.maxTier}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-300 mt-0.5 flex-wrap">
                    <span>Dano {sel.damage}</span>
                    <span>· Alcance {sel.range}</span>
                    <span>· {sel.kills} KO</span>
                    {sel.canDetectCamo && (
                      <span className="text-fuchsia-300 font-sans font-semibold">
                        · Vê Furtivos
                      </span>
                    )}
                    {sel.canHitArmored && (
                      <span className="text-orange-300 font-sans font-semibold">
                        · Quebra Blindagem
                      </span>
                    )}
                    {sel.incomePerWave > 0 && (
                      <span className="text-emerald-300 font-sans font-semibold">
                        · +{sel.incomePerWave} Ouro/onda
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClearSelectedTower}
                aria-label="Fechar painel da torre"
                className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Target Priority Row */}
            <div className="mt-2.5 grid grid-cols-4 gap-1 bg-[#081012] p-1 rounded-xl border border-white/8">
              {TARGET_MODES.map((tm) => (
                <button
                  key={tm.id}
                  type="button"
                  onClick={() => onSetTargeting(tm.id)}
                  className={`min-h-[30px] rounded-lg text-[11px] font-semibold transition-colors ${
                    sel.targeting === tm.id
                      ? 'bg-[#1B3439] text-amber-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tm.label}
                </button>
              ))}
            </div>

            {/* Upgrade & Sell Actions */}
            <div className="mt-2.5 flex items-stretch gap-2">
              {sel.nextUpgradeName && sel.nextUpgradeCost !== null ? (
                <button
                  type="button"
                  onClick={onUpgradeTower}
                  disabled={hud.tdGold < sel.nextUpgradeCost}
                  className={`flex-1 min-h-[44px] px-3 py-1.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                    hud.tdGold >= sel.nextUpgradeCost
                      ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/55 text-emerald-100 active:scale-[0.98]'
                      : 'bg-[#122024] border-white/10 text-slate-400 opacity-65'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-display font-bold truncate flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                      <span>Evoluir: {sel.nextUpgradeName}</span>
                    </div>
                    <p className="text-[10px] text-slate-300 truncate">
                      {sel.nextUpgradeSummary}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-amber-300 shrink-0">
                    {sel.nextUpgradeCost}
                  </span>
                </button>
              ) : (
                <div className="flex-1 min-h-[44px] px-3 rounded-xl bg-amber-400/12 border border-amber-400/35 flex items-center justify-center text-xs font-display font-bold text-amber-300">
                  Evolução Máxima (Nv. 4)
                </div>
              )}

              <button
                type="button"
                onClick={onSellTower}
                title="Vender torre por 75% do Ouro investido"
                className="min-h-[44px] px-3 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-400/35 text-rose-200 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-mono-tabular">+{sel.sellValue}</span>
              </button>
            </div>
          </div>
        )}

        {/* Active Placement Helper Strip */}
        {placingDef && (
          <div className="pointer-events-auto self-center bg-[#0E1B1E]/95 border border-emerald-400/45 rounded-xl px-3 py-1.5 flex items-center gap-2.5 shadow-xl">
            <span className="text-xs text-slate-100 font-medium">
              Posicionando <strong className="text-amber-300">{placingDef.name}</strong> ({placingDef.roleLabel})
            </span>
            {hud.hasPlacementPreview && (
              <button
                type="button"
                onClick={onConfirmTouchPlacement}
                disabled={!hud.placementPreviewValid}
                className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                  hud.placementPreviewValid
                    ? 'bg-emerald-400 text-[#0B1416]'
                    : 'bg-rose-900/60 text-rose-200 opacity-75'
                }`}
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Posicionar</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectTowerToPlace(null)}
              className="min-h-[32px] px-2.5 rounded-lg bg-[#182B2F] hover:bg-[#223B40] text-slate-200 text-xs font-semibold border border-white/10"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* Bottom Tower Dock + Wave Controls */}
        <div className="pointer-events-auto bg-[#0C1719]/94 backdrop-blur-md border border-white/12 rounded-2xl p-2 flex items-center gap-2 shadow-2xl">
          {/* Scrollable Pokémon Tower Roster */}
          <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto pb-0.5 panel-scroll">
            {TD_TOWER_ORDER.map((id) => {
              const def = TD_TOWER_DEFS[id];
              const unlocked = hud.unlockedStarters.includes(id);
              const canAfford = unlocked && hud.tdGold >= def.cost;
              const isPlacing = hud.placingStarterId === id;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTowerToPlace(id)}
                  title={
                    unlocked
                      ? `${def.name} (${def.cost} Ouro) — ${def.roleLabel}`
                      : `${def.name} bloqueado — desbloqueie na Loja da Guilda`
                  }
                  className={`relative shrink-0 w-[72px] sm:w-[78px] min-h-[68px] p-1.5 rounded-xl border flex flex-col items-center justify-between transition-all ${
                    isPlacing
                      ? 'bg-[#1B372B] border-emerald-400 shadow-md -translate-y-0.5'
                      : !unlocked
                        ? 'bg-[#091113] border-white/8 opacity-45'
                        : canAfford
                          ? 'bg-[#122226] hover:bg-[#193036] border-white/12'
                          : 'bg-[#0F1B1E] border-white/8 opacity-60'
                  }`}
                >
                  <PokemonPortrait
                    dexId={def.tiers[0].dexId}
                    pokeApiSpriteId={def.tiers[0].pokeApiSpriteId}
                    name={def.name}
                    fallbackColor={def.typeColor}
                    size="sm"
                    className={`w-8 h-8 ${unlocked ? '' : 'grayscale'}`}
                  />
                  <span className="text-[10px] font-semibold text-slate-100 truncate w-full text-center leading-none">
                    {def.name}
                  </span>
                  <div className="flex items-center gap-0.5 text-[10px] font-mono-tabular font-bold leading-none">
                    {unlocked ? (
                      <span className={canAfford ? 'text-amber-300' : 'text-rose-300'}>
                        {def.cost}
                      </span>
                    ) : (
                      <span className="text-slate-400 inline-flex items-center gap-0.5">
                        <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                        Loja
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Wave & Speed Controls */}
          <div className="shrink-0 flex items-center gap-1.5 pl-1.5 border-l border-white/10">
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={onToggleSpeed}
                title="Alternar velocidade 1× / 2×"
                className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-mono-tabular font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                  hud.speedMultiplier === 2
                    ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                    : 'bg-[#142428] border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{hud.speedMultiplier}×</span>
              </button>

              <button
                type="button"
                onClick={onToggleAutoWave}
                title="Iniciar próximas ondas automaticamente"
                className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors ${
                  hud.autoWave
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                    : 'bg-[#142428] border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                <Repeat className="w-3 h-3" aria-hidden="true" />
                <span>Auto</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onStartNextWave}
              disabled={hud.waveActive}
              className={`min-h-[68px] min-w-[82px] sm:min-w-[104px] px-3 rounded-xl font-display font-bold text-xs sm:text-sm flex flex-col items-center justify-center gap-1 transition-all ${
                hud.waveActive
                  ? 'bg-[#142428] border border-white/10 text-slate-300 cursor-default'
                  : 'bg-emerald-400 hover:bg-emerald-300 active:scale-95 text-[#0B1416] shadow-lg'
              }`}
            >
              {hud.waveActive ? (
                <>
                  <GbaItemSprite item="pokeball" size={18} />
                  <span className="font-mono-tabular text-xs">
                    {hud.enemiesRemaining} rest.
                  </span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  <span className="leading-tight text-center">
                    {hud.wave === 1 ? 'Iniciar Onda 1' : `Onda ${hud.wave}`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
