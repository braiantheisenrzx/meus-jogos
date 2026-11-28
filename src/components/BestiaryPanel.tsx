import { useMemo, useState } from 'react';
import { Award, CheckCircle2, ExternalLink, Search, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  BOSS_ARCHETYPES,
  ENEMY_ARCHETYPES,
  GBA_TYPE_META,
  PMDCOLLAB_WEB_URL,
  STARTERS,
} from '../game/constants';
import { getAchievementMetricValue } from '../game/storage';
import { ActiveAttributeSlot, ActiveBuildSlot, GameMode, PlayerProgress } from '../game/types';
import type { UploadedTypeIconId } from '../game/uploadedIconSheets';
import { GbaItemSprite, GbaTypePlate } from './GbaPixelIcons';
import { PokemonPortrait } from './PokemonPortrait';
import {
  PokemonTypeFilterBar,
  RpgStatIcon,
  type TypeFilterOption,
} from './UploadedIcons';
import { useI18n } from '../game/i18n';

interface BestiaryPanelProps {
  progress: PlayerProgress;
  mode?: GameMode;
  arenaAttributeCap?: number;
  activeBuild?: ActiveBuildSlot[];
  activeAttributes?: ActiveAttributeSlot[];
  isPlaying: boolean;
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function BestiaryPanel({
  progress,
  mode = 'dungeon',
  arenaAttributeCap = 5,
  activeBuild = [],
  activeAttributes = [],
  isPlaying,
}: BestiaryPanelProps) {
  const { t, locale, typeLabel } = useI18n();
  const [bestiaryQuery, setBestiaryQuery] = useState('');
  const [bestiaryTypeFilter, setBestiaryTypeFilter] = useState<'all' | UploadedTypeIconId>('all');

  const allEnemies = useMemo(() => [...ENEMY_ARCHETYPES, ...BOSS_ARCHETYPES], []);
  const discoveredCount = allEnemies.filter((e) =>
    progress.discoveredDexIds.includes(e.dexId)
  ).length;

  const bestiaryTypeOptions = useMemo<TypeFilterOption[]>(() => {
    const seen = new Set<UploadedTypeIconId>();
    const opts: TypeFilterOption[] = [];
    for (const enemy of allEnemies) {
      const tp = enemy.pokemonType;
      if (!seen.has(tp)) {
        seen.add(tp);
        opts.push({
          id: tp,
          label: GBA_TYPE_META[tp]?.labelPt ?? tp,
        });
      }
    }
    return opts;
  }, [allEnemies]);

  const filteredEnemies = useMemo(() => {
    const q = bestiaryQuery.trim().toLowerCase();
    return allEnemies.filter((enemy) => {
      if (bestiaryTypeFilter !== 'all' && enemy.pokemonType !== bestiaryTypeFilter) {
        return false;
      }
      if (!q) return true;
      const seen = progress.discoveredDexIds.includes(enemy.dexId);
      const typePt = (GBA_TYPE_META[enemy.pokemonType]?.labelPt ?? '').toLowerCase();
      const typeLoc = typeLabel(enemy.pokemonType).toLowerCase();
      return (
        (seen && enemy.name.toLowerCase().includes(q)) ||
        typePt.includes(q) ||
        typeLoc.includes(q)
      );
    });
  }, [allEnemies, bestiaryQuery, bestiaryTypeFilter, progress.discoveredDexIds, typeLabel]);

  return (
    <div className="p-4 flex flex-col gap-5">
      {/* Live Active Run Build when playing: Moves/Items separated from Boss/Arena Attributes */}
      {isPlaying && mode === 'tower_defense' && (
        <section className="pb-4 border-b border-white/10 space-y-2">
          <h3 className="font-display text-sm font-bold text-sky-300">
            Defesa do Ovo (Bloons TD)
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Posicione torres fora da trilha e evolua até o nível 4 para liberar formas Evoluídas, Megas e Gigantamax. Os atributos de treino da Loja fortalecem suas torres!
          </p>
          <ul className="text-[11px] text-slate-300 space-y-1">
            <li>• <strong className="text-fuchsia-300">Furtivos:</strong> Ralts revela na aura; Gengar, Umbreon e Ceruledge já veem.</li>
            <li>• <strong className="text-orange-300">Blindados:</strong> Use Charmander, Riolu, Dratini ou evoluções Nv. 3+.</li>
            <li>• <strong className="text-emerald-300">Economia:</strong> Eevee gera Ouro bônus ao fim de cada onda.</li>
          </ul>
        </section>
      )}

      {isPlaying && mode === 'skill_tree' && (
        <section className="pb-4 border-b border-white/10 space-y-2">
          <h3 className="font-display text-sm font-bold text-sky-300">
            Árvore de Habilidades (3 Ramos)
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Modo puro sem TMs e sem melhorias da Loja. Pressione <strong className="text-sky-200">T</strong> ou clique em <strong className="text-amber-300">Árvore</strong> no topo para gastar seus Pontos de Habilidade (PH).
          </p>
          <ul className="text-[11px] text-slate-300 space-y-1">
            <li>• <strong className="text-sky-300">Mobilidade &amp; Esquiva:</strong> Dash mais rápido, velocidade e chance exclusiva de esquivar golpes Letais ou Super Efetivos.</li>
            <li>• <strong className="text-emerald-300">Defesa &amp; Vigor:</strong> Vida máxima, regeneração, barreira e resistência a ataques Super Efetivos.</li>
            <li>• <strong className="text-rose-300">Ataque &amp; Status:</strong> Dano, crítico e chance de aplicar Veneno, Queimadura e Gelo.</li>
          </ul>
        </section>
      )}

      {isPlaying && mode !== 'tower_defense' && (
        <>
          {activeBuild.length > 0 && (
            <section className="pb-4 border-b border-white/10">
              <h3 className="font-display text-sm font-bold text-amber-300 mb-2.5">
                {mode === 'arena' || mode === 'skill_tree'
                  ? 'Golpe do Explorador'
                  : 'Golpes (TMs) & Itens por Nível'}
              </h3>
              <div className="divide-y divide-white/8">
                {activeBuild.map((slot) => (
                  <div
                    key={slot.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GbaItemSprite item={slot.itemIcon} size={18} />
                      <span className="text-slate-100 font-medium truncate">
                        {slot.name}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-slate-300 shrink-0">
                      {mode === 'arena' ? 'Ativo' : `Nv. ${slot.level}`}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="pb-4 border-b border-white/10">
            <h3 className="font-display text-sm font-bold text-emerald-300 mb-2">
              {mode === 'arena'
                ? `Melhorias da Arena (até Nv. ${arenaAttributeCap})`
                : 'Atributos de Chefe'}
            </h3>
            {activeAttributes.length === 0 ? (
              <p className="text-xs text-slate-400 leading-relaxed">
                {mode === 'arena'
                  ? `Conclua ondas na clareira para melhorar Vida, Dano, Velocidade ou Drops de Vida (até Nv. ${arenaAttributeCap}). Maximize os 4 para evoluir!`
                  : 'Derrote Chefes (a cada 3 ondas) para liberar melhorias de Dano, Vida, Velocidade, Recarga e Regeneração.'}
              </p>
            ) : (
              <div className="divide-y divide-white/8">
                {activeAttributes.map((attr) => (
                  <div
                    key={attr.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GbaItemSprite item={attr.itemIcon} size={18} />
                      <span className="text-slate-100 font-medium truncate">
                        {attr.statLabel}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-emerald-300 shrink-0">
                      {attr.bonusText}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Expedition Records */}
      <section className="pb-4 border-b border-white/10">
        <h3 className="font-display text-sm font-bold text-slate-100 mb-2.5">
          Recordes da Expedição
        </h3>
        <div className="grid grid-cols-2 gap-3 text-left">
          <div>
            <span className="block text-[11px] text-slate-400">Melhor Pontuação</span>
            <span className="font-mono-tabular text-lg font-bold text-amber-300">
              {progress.bestScore.toLocaleString(locale)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-slate-400">{t('Onda {wave}', { wave: progress.bestWave })}</span>
            <span className="font-mono-tabular text-lg font-bold text-emerald-300">
              {t('Onda {wave}', { wave: progress.bestWave })}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-slate-400">KO</span>
            <span className="font-mono-tabular text-base font-bold text-slate-100">
              {progress.bestKo}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-slate-400">Tempo</span>
            <span className="font-mono-tabular text-base font-bold text-slate-100">
              {formatSec(progress.bestTimeSec)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-slate-400">Total KO</span>
            <span className="font-mono-tabular text-sm font-semibold text-slate-200">
              {progress.totalKo.toLocaleString(locale)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-slate-400">{t('Chefes Vencidos')}</span>
            <span className="font-mono-tabular text-sm font-semibold text-slate-200">
              {progress.totalBossesDefeated.toLocaleString(locale)} ·{' '}
              <span className="text-amber-300">{progress.victoriesCount} ★</span>
            </span>
          </div>
        </div>

        {progress.recentRuns.length > 0 && (
          <div className="mt-3 pt-3 border-t border-white/8 space-y-2">
            {progress.recentRuns.slice(0, 4).map((run) => {
              const st = STARTERS.find((s) => s.id === run.starterId);
              return (
                <div
                  key={run.id}
                  className="flex items-center justify-between gap-2 text-xs text-slate-300 font-mono-tabular"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-sans text-slate-100 font-medium truncate">
                      {st?.name ?? 'Explorer'}
                      {run.isShiny ? ' ★' : ''}
                    </span>
                    <GbaTypePlate type={run.pokemonType} compact />
                  </div>
                  <span className="shrink-0">
                    <strong className="text-amber-300">
                      {run.score.toLocaleString(locale)}
                    </strong>{' '}
                    · {t('Onda {wave}', { wave: run.wave })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Guild Achievements */}
      <section className="pb-4 border-b border-white/10">
        <div className="flex items-baseline justify-between mb-2.5">
          <h3 className="font-display text-sm font-bold text-slate-100 inline-flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <span>{t('Conquistas')}</span>
          </h3>
          <span className="text-xs font-mono-tabular text-amber-300">
            {progress.unlockedAchievements.length}/{ACHIEVEMENTS.length}
          </span>
        </div>

        <div className="space-y-2">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = progress.unlockedAchievements.includes(ach.id);
            const currentVal = getAchievementMetricValue(progress, ach.id);
            const clampedVal = unlocked ? ach.target : Math.min(ach.target, currentVal);
            const pct = Math.min(100, (clampedVal / ach.target) * 100);

            return (
              <div
                key={ach.id}
                className={`p-2.5 rounded-xl border transition-colors ${
                  unlocked
                    ? 'bg-amber-500/10 border-amber-400/35'
                    : 'bg-[#0E181B]/80 border-white/8'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <div className="mt-0.5 shrink-0">
                      <GbaItemSprite item={ach.itemIcon} size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-xs font-semibold truncate ${
                            unlocked ? 'text-amber-200' : 'text-slate-100'
                          }`}
                        >
                          {ach.title}
                        </span>
                        {unlocked && (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                        {ach.description}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold border ${
                      unlocked
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                        : 'bg-[#142327] border-white/10 text-amber-300'
                    }`}
                  >
                    +{ach.rewardCoins}
                  </span>
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: unlocked ? '#34D399' : ach.accentColor,
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
                    {clampedVal.toLocaleString('pt-BR')}/{ach.target.toLocaleString('pt-BR')}{' '}
                    {ach.unitLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* PMDCollab Wave Bestiary */}
      <section className="pb-4 border-b border-white/10">
        <div className="flex items-baseline justify-between mb-2">
          <h3 className="font-display text-sm font-bold text-slate-100 inline-flex items-center gap-1.5">
            <RpgStatIcon icon="skull" size={15} />
            <span>Bestiário das Ondas</span>
          </h3>
          <span className="text-xs font-mono-tabular text-slate-400">
            {discoveredCount}/{allEnemies.length} encontrados
          </span>
        </div>

        <div className="flex flex-col gap-1.5 mb-2.5">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={bestiaryQuery}
              onChange={(e) => setBestiaryQuery(e.target.value)}
              placeholder="Pesquisar inimigo ou tipo..."
              aria-label="Pesquisar no bestiário"
              className="w-full min-h-[34px] pl-8 pr-8 rounded-xl bg-[#0B1417] border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
            />
            {bestiaryQuery && (
              <button
                type="button"
                onClick={() => setBestiaryQuery('')}
                aria-label="Limpar pesquisa do bestiário"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-0.5 rounded"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <PokemonTypeFilterBar
            types={bestiaryTypeOptions}
            selectedType={bestiaryTypeFilter}
            onSelectType={setBestiaryTypeFilter}
            compact
          />
        </div>

        {filteredEnemies.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            Nenhum Pokémon encontrado no bestiário.
          </div>
        ) : (
        <div className="grid grid-cols-2 gap-2">
          {filteredEnemies.map((enemy) => {
            const seen = progress.discoveredDexIds.includes(enemy.dexId);
            return (
              <div
                key={enemy.id}
                className={`p-2 rounded-xl border border-white/8 flex items-center gap-2 ${
                  seen ? 'bg-[#142225]' : 'bg-[#0E181B]/70 opacity-60'
                }`}
              >
                <PokemonPortrait
                  dexId={enemy.dexId}
                  pokeApiSpriteId={enemy.pokeApiSpriteId}
                  isShiny={Boolean(enemy.isShiny)}
                  name={enemy.name}
                  fallbackColor={enemy.fallbackColor}
                  size="sm"
                  className={`w-9 h-9 ${seen ? '' : 'grayscale brightness-50'}`}
                />
                <div className="min-w-0 flex-1">
                  <span
                    className={`block text-xs font-semibold truncate ${
                      seen && enemy.isMegaBoss ? 'text-amber-300' : 'text-slate-100'
                    }`}
                  >
                    {seen ? enemy.name : '???'}
                  </span>
                  <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                    {seen && <GbaTypePlate type={enemy.pokemonType} compact />}
                    <span
                      className={`text-[10px] ${
                        enemy.isMegaBoss ? 'text-amber-300 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {enemy.isMegaBoss
                        ? `Mega Chefe ${enemy.minWave}`
                        : enemy.isBoss
                          ? `Chefe ${enemy.minWave}+`
                          : `Onda ${enemy.minWave}+`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </section>

      {/* Controls Quick Reference & Non-Profit PMDCollab Attribution */}
      <section className="space-y-3 text-xs text-slate-300 leading-relaxed">
        <div>
          <h3 className="font-display text-sm font-bold text-slate-100 mb-1.5">
            Controles & Pontuação
          </h3>
          <p>
            <strong className="text-slate-100">Celular:</strong> joystick esquerdo para mover, joystick direito para mirar e atirar, além dos botões de <em>Dash</em> e <em>Super</em>.
          </p>
          <p className="mt-1">
            <strong className="text-slate-100">Teclado & Mouse:</strong> WASD/Setas para mover · Clique esquerdo para atirar · Clique direito ou Q para Super · Espaço para Dash · 1/2/3 ao subir de nível · P para pausar.
          </p>
          <p className="mt-1">
            <strong className="text-slate-100">Pontuação:</strong> contabilizada apenas por eliminações — <strong className="text-amber-300">+50 pts</strong> por Pokémon derrotado e <strong className="text-amber-300">+500 pts</strong> por Chefe eliminado (versões Shiny concedem +5%).
          </p>
        </div>

        <div className="pt-3 border-t border-white/10 text-[11px] text-slate-400 space-y-1">
          <p className="text-slate-300 font-medium">
            Fangame sem fins lucrativos · Créditos dos Sprites
          </p>
          <p>
            Sprites animados de 8 direções (Normais e Shiny) e retratos carregados do repositório comunitário aberto PMDCollab / SpriteCollab.
          </p>
          <a
            href={PMDCOLLAB_WEB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 underline underline-offset-2 pt-0.5"
          >
            <span>sprites.pmdcollab.org</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
