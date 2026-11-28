import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Droplets,
  Flame,
  Footprints,
  Heart,
  Lock,
  Play,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Snowflake,
  Sparkles,
  Swords,
  Trees,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  SKILL_TREE_BRANCH_META,
  SKILL_TREE_NODES,
  SKILL_TREE_NODE_MAP,
  SkillTreeIconId,
  SkillTreeNodeDef,
  SkillTreeNodeId,
  SkillTreePayload,
  canUnlockSkillTreeNode,
  computeSkillTreeBonuses,
  countUnlockedSkillTreeRanks,
  getSkillTreeNodeRank,
  isSkillTreeNodeUnlockedPrereq,
} from '../game/skillTree';
import { useI18n } from '../game/i18n';
import { StarterDefinition } from '../game/types';
import { LevelUpCelebrationFlash } from './LevelUpCelebrationFlash';
import { PokemonPortrait } from './PokemonPortrait';

interface SkillTreeModalProps {
  payload: SkillTreePayload;
  starter: StarterDefinition;
  visualDexId?: string;
  visualPokeApiSpriteId?: number;
  visualName?: string;
  visualColor?: string;
  isShiny: boolean;
  hp: number;
  maxHp: number;
  colorblindMode?: boolean;
  onUnlockNode: (nodeId: SkillTreeNodeId) => void;
  onClose: () => void;
}

function renderNodeIcon(icon: SkillTreeIconId, className = 'w-4 h-4') {
  switch (icon) {
    case 'core':
      return <Compass className={className} aria-hidden="true" />;
    case 'wolf':
      return <Wind className={className} aria-hidden="true" />;
    case 'wind':
      return <Footprints className={className} aria-hidden="true" />;
    case 'dash':
      return <Zap className={className} aria-hidden="true" />;
    case 'dodge':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'super_dodge':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'lethal_dodge':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'phantom':
      return <Wind className={className} aria-hidden="true" />;
    case 'mirage':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'tree':
      return <Trees className={className} aria-hidden="true" />;
    case 'heart':
      return <Heart className={className} aria-hidden="true" />;
    case 'regen':
      return <Droplets className={className} aria-hidden="true" />;
    case 'shield_elem':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'armor':
      return <Shield className={className} aria-hidden="true" />;
    case 'immune':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'barrier':
      return <Shield className={className} aria-hidden="true" />;
    case 'titan':
      return <Heart className={className} aria-hidden="true" />;
    case 'thorns':
      return <Swords className={className} aria-hidden="true" />;
    case 'crimson':
      return <Flame className={className} aria-hidden="true" />;
    case 'sword':
      return <Swords className={className} aria-hidden="true" />;
    case 'poison':
      return <Skull className={className} aria-hidden="true" />;
    case 'burn':
      return <Flame className={className} aria-hidden="true" />;
    case 'ice':
      return <Snowflake className={className} aria-hidden="true" />;
    case 'venom_amp':
      return <Skull className={className} aria-hidden="true" />;
    case 'blaze_amp':
      return <Flame className={className} aria-hidden="true" />;
    case 'frost_amp':
      return <Snowflake className={className} aria-hidden="true" />;
    case 'crit':
      return <Zap className={className} aria-hidden="true" />;
  }
}

function getBranchStrokeColor(
  branch: SkillTreeNodeDef['branch'],
  colorblindMode = false
): string {
  if (branch === 'agility') return '#38BDF8';
  if (branch === 'defense') return colorblindMode ? '#FACC15' : '#34D399';
  if (branch === 'offense') return colorblindMode ? '#F97316' : '#F43F5E';
  return '#E2E8F0';
}

export function SkillTreeModal({
  payload,
  starter,
  visualDexId,
  visualPokeApiSpriteId,
  visualName,
  visualColor,
  isShiny,
  hp,
  maxHp,
  colorblindMode = false,
  onUnlockNode,
  onClose,
}: SkillTreeModalProps) {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<SkillTreeNodeId>(() => {
    const firstAvailable = SKILL_TREE_NODES.find(
      (n) =>
        n.id !== 'core_awakening' &&
        canUnlockSkillTreeNode(payload.ranks, payload.points, n.id)
    );
    return firstAvailable?.id ?? 'off_root';
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyT') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const bonuses = useMemo(() => computeSkillTreeBonuses(payload.ranks), [payload.ranks]);
  const totalUnlocked = useMemo(
    () => countUnlockedSkillTreeRanks(payload.ranks),
    [payload.ranks]
  );

  const selectedNode = SKILL_TREE_NODE_MAP[selectedId] ?? SKILL_TREE_NODES[0];
  const selectedRank = getSkillTreeNodeRank(payload.ranks, selectedNode.id);
  const selectedPrereqMet = isSkillTreeNodeUnlockedPrereq(payload.ranks, selectedNode.id);
  const selectedCanUnlock = canUnlockSkillTreeNode(
    payload.ranks,
    payload.points,
    selectedNode.id
  );
  const selectedIsMaxed = selectedRank >= selectedNode.maxRank;
  const selectedBranchColor = getBranchStrokeColor(selectedNode.branch, colorblindMode);
  const selectedBranchTitle =
    selectedNode.branch === 'core'
      ? t('Origem')
      : t(SKILL_TREE_BRANCH_META[selectedNode.branch].title);

  // Build unique parent -> child edge segments for the constellation SVG
  const edges = useMemo(() => {
    const list: Array<{
      key: string;
      from: SkillTreeNodeDef;
      to: SkillTreeNodeDef;
      branch: SkillTreeNodeDef['branch'];
      unlocked: boolean;
      available: boolean;
    }> = [];
    for (const node of SKILL_TREE_NODES) {
      for (const reqId of node.requiresAny) {
        const parent = SKILL_TREE_NODE_MAP[reqId];
        if (!parent) continue;
        const parentRank = getSkillTreeNodeRank(payload.ranks, parent.id);
        const childRank = getSkillTreeNodeRank(payload.ranks, node.id);
        list.push({
          key: `${parent.id}->${node.id}`,
          from: parent,
          to: node,
          branch: node.branch,
          unlocked: parentRank > 0 && childRank > 0,
          available: parentRank > 0 && childRank === 0,
        });
      }
    }
    return list;
  }, [payload.ranks]);

  const handleNodeClick = (node: SkillTreeNodeDef) => {
    if (selectedId === node.id && canUnlockSkillTreeNode(payload.ranks, payload.points, node.id)) {
      onUnlockNode(node.id);
      return;
    }
    setSelectedId(node.id);
  };

  return (
    <div
      className="absolute inset-0 z-40 bg-[#05090C]/92 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-tree-title"
    >
      {payload.reason === 'level_up' && (
        <LevelUpCelebrationFlash
          accentColor={
            visualColor ?? (isShiny ? starter.shinyFallbackColor : starter.fallbackColor)
          }
          triggerKey={payload.level}
        />
      )}
      <div className="relative z-10 w-full max-w-6xl max-h-[96vh] bg-[#0B1116] border border-white/12 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#0E161C] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <PokemonPortrait
              dexId={visualDexId ?? starter.dexId}
              pokeApiSpriteId={visualPokeApiSpriteId ?? starter.pokeApiSpriteId}
              name={visualName ?? starter.name}
              fallbackColor={
                visualColor ?? (isShiny ? starter.shinyFallbackColor : starter.fallbackColor)
              }
              emotion="Determined"
              isShiny={isShiny}
              size="sm"
              className="w-9 h-9 rounded-lg shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="skill-tree-title"
                  className="font-display text-base sm:text-lg font-bold text-slate-50 leading-tight truncate"
                >
                  {t('Árvore de Habilidades')}
                </h2>
                <span className="text-xs font-mono-tabular text-slate-400">
                  {t('Nv.{level}', { level: payload.level })} · {totalUnlocked} {t('desbloqueadas')} · HP {hp}/{maxHp}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {payload.reason === 'boss'
                  ? t('Chefe derrotado! Você recebeu +2 Pontos de Habilidade.')
                  : payload.reason === 'level_up'
                    ? t('Subiu de nível! Escolha um nó em uma das 3 ramificações.')
                    : t('Toque em um nó para inspecionar e investir Pontos de Habilidade.')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3 py-1.5 rounded-lg bg-[#121D26] border border-amber-400/45 text-right">
              <div className="text-[10px] text-slate-400 leading-none">{t('Pontos (PH)')}</div>
              <div className="font-mono-tabular text-sm sm:text-base font-bold text-amber-300 leading-tight">
                {payload.points} PH
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#0B1416] font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-white"
            >
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>{t('Continuar')}</span>
            </button>
          </div>
        </div>

        {/* Main Split: Left Radial Constellation Canvas + Right Inspector & Live Stats */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Constellation Radial Canvas */}
          <div className="relative flex-1 min-h-[430px] sm:min-h-[520px] lg:min-h-0 bg-[#080D11] overflow-auto panel-scroll p-3 sm:p-5 flex">
            {/* Subtle 3-branch atmospheric radial lights matching Crimson Desert constellation style */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: colorblindMode
                  ? 'radial-gradient(circle at 50% 12%, rgba(56, 189, 248, 0.14), transparent 40%), radial-gradient(circle at 14% 88%, rgba(250, 204, 21, 0.14), transparent 40%), radial-gradient(circle at 86% 88%, rgba(249, 115, 22, 0.15), transparent 40%)'
                  : 'radial-gradient(circle at 50% 12%, rgba(56, 189, 248, 0.14), transparent 40%), radial-gradient(circle at 14% 88%, rgba(52, 211, 153, 0.13), transparent 40%), radial-gradient(circle at 86% 88%, rgba(244, 63, 94, 0.14), transparent 40%)',
              }}
            />

            {/* Responsive aspect-locked constellation stage with generous minimum size so nodes never crowd */}
            <div className="relative shrink-0 w-full min-w-[560px] sm:min-w-[640px] max-w-[780px] aspect-[1040/960] select-none m-auto">
              {/* Background Celestial Rings, Geometric Grid & Connecting Energy Edges */}
              <svg
                viewBox="0 0 1040 960"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <filter id="st-glow-blue" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="st-glow-green" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="st-glow-red" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Concentric orbital rings */}
                <circle
                  cx="520"
                  cy="524"
                  r="134"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.15)"
                  strokeWidth="1.4"
                />
                <circle
                  cx="520"
                  cy="524"
                  r="248"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.13)"
                  strokeWidth="1.4"
                  strokeDasharray="5 7"
                />
                <circle
                  cx="520"
                  cy="524"
                  r="360"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.11)"
                  strokeWidth="1.4"
                />
                <circle
                  cx="520"
                  cy="524"
                  r="452"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.09)"
                  strokeWidth="1.4"
                  strokeDasharray="3 7"
                />

                {/* Faint diagonal star-chart compass diamond */}
                <polygon
                  points="520,56 984,524 520,940 56,524"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.08)"
                  strokeWidth="1.2"
                />

                {/* 3 primary radial spine rays toward the 3 Apex Medallions */}
                <line
                  x1="520"
                  y1="524"
                  x2="520"
                  y2="102"
                  stroke="rgba(56, 189, 248, 0.22)"
                  strokeWidth="2.8"
                />
                <line
                  x1="520"
                  y1="524"
                  x2="94"
                  y2="862"
                  stroke={colorblindMode ? 'rgba(250, 204, 21, 0.26)' : 'rgba(52, 211, 153, 0.22)'}
                  strokeWidth="2.8"
                />
                <line
                  x1="520"
                  y1="524"
                  x2="946"
                  y2="862"
                  stroke={colorblindMode ? 'rgba(249, 115, 22, 0.26)' : 'rgba(244, 63, 94, 0.22)'}
                  strokeWidth="2.8"
                />

                {/* Parent -> Child constellation edges */}
                {edges.map((edge) => {
                  const stroke = getBranchStrokeColor(edge.branch, colorblindMode);
                  const filterId =
                    edge.branch === 'agility'
                      ? 'url(#st-glow-blue)'
                      : edge.branch === 'defense'
                        ? 'url(#st-glow-green)'
                        : edge.branch === 'offense'
                          ? 'url(#st-glow-red)'
                          : undefined;
                  return (
                    <g key={edge.key}>
                      <line
                        x1={edge.from.x}
                        y1={edge.from.y}
                        x2={edge.to.x}
                        y2={edge.to.y}
                        stroke={
                          edge.unlocked
                            ? stroke
                            : edge.available
                              ? stroke
                              : 'rgba(100, 116, 139, 0.34)'
                        }
                        strokeOpacity={edge.unlocked ? 0.92 : edge.available ? 0.45 : 0.42}
                        strokeWidth={edge.unlocked ? 3.6 : edge.available ? 2.4 : 1.7}
                        strokeDasharray={edge.available ? '6 5' : undefined}
                        filter={edge.unlocked ? filterId : undefined}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Branch outer titles positioned cleanly outside the 3 apex regions */}
              <div className="pointer-events-none absolute top-[1%] left-1/2 -translate-x-1/2 text-center">
                <div className="text-[11px] sm:text-xs font-display font-bold tracking-wide text-sky-300 whitespace-nowrap">
                  {t('Mobilidade, Dash & Esquiva')}
                </div>
              </div>
              <div className="pointer-events-none absolute bottom-[0.5%] left-[2%] text-left">
                <div
                  className={`text-[11px] sm:text-xs font-display font-bold tracking-wide whitespace-nowrap ${
                    colorblindMode ? 'text-yellow-300' : 'text-emerald-300'
                  }`}
                >
                  {t('Defesa & Resistência')}
                </div>
              </div>
              <div className="pointer-events-none absolute bottom-[0.5%] right-[2%] text-right">
                <div
                  className={`text-[11px] sm:text-xs font-display font-bold tracking-wide whitespace-nowrap ${
                    colorblindMode ? 'text-orange-300' : 'text-rose-300'
                  }`}
                >
                  {t('Ataque & Status')}
                </div>
              </div>

              {/* Interactive Skill Nodes */}
              {SKILL_TREE_NODES.map((node) => {
                const rank = getSkillTreeNodeRank(payload.ranks, node.id);
                const isUnlocked = rank > 0;
                const isMaxed = rank >= node.maxRank;
                const canBuy = canUnlockSkillTreeNode(payload.ranks, payload.points, node.id);
                const prereqMet = isSkillTreeNodeUnlockedPrereq(payload.ranks, node.id);
                const isSelected = selectedId === node.id;
                const accent = getBranchStrokeColor(node.branch, colorblindMode);
                const isCore = node.id === 'core_awakening';

                const sizeClass = isCore
                  ? 'w-11 h-11 sm:w-12 sm:h-12'
                  : node.isApex
                    ? 'w-12 h-12 sm:w-14 sm:h-14'
                    : node.isKeystone
                      ? 'w-10 h-10 sm:w-11 sm:h-11'
                      : 'w-9 h-9 sm:w-10 sm:h-10';

                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => handleNodeClick(node)}
                    aria-label={`${node.name} (${rank}/${node.maxRank})`}
                    title={`${node.name} · ${rank}/${node.maxRank}`}
                    style={{
                      left: `${(node.x / 1040) * 100}%`,
                      top: `${(node.y / 960) * 100}%`,
                      boxShadow: isSelected
                        ? `0 0 0 2px #F8FAFC, 0 0 20px ${accent}`
                        : isUnlocked
                          ? `0 0 14px ${accent}88`
                          : canBuy
                            ? `0 0 10px ${accent}55`
                            : undefined,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-amber-300 ${sizeClass} ${
                      node.isKeystone
                        ? 'rounded-lg border-2'
                        : 'rounded-full border-2'
                    } ${
                      isCore
                        ? 'bg-[#17212A] border-slate-200 text-white'
                        : isUnlocked
                          ? node.branch === 'agility'
                            ? 'bg-[#0F2A44] border-sky-300 text-sky-100'
                            : node.branch === 'defense'
                              ? colorblindMode
                                ? 'bg-[#362C08] border-yellow-300 text-yellow-100'
                                : 'bg-[#0E3124] border-emerald-300 text-emerald-100'
                              : colorblindMode
                                ? 'bg-[#3B1A08] border-orange-400 text-orange-100'
                                : 'bg-[#3A1220] border-rose-300 text-rose-100'
                          : canBuy
                            ? 'bg-[#141E27] border-amber-300/90 text-slate-100'
                            : prereqMet
                              ? 'bg-[#101820] border-slate-500/75 text-slate-300'
                              : 'bg-[#0B1116]/90 border-slate-700/70 text-slate-500 opacity-75'
                    }`}
                  >
                    {/* Warm golden outer square keystone frame matching the reference screenshot */}
                    {node.isKeystone && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -inset-1 rounded-lg border ${
                          isUnlocked || canBuy
                            ? 'border-amber-300/85'
                            : 'border-amber-500/30'
                        }`}
                      />
                    )}

                    {/* Inner icon circle for keystones & apexes */}
                    <span className="relative z-10 flex items-center justify-center">
                      {renderNodeIcon(
                        node.icon,
                        node.isApex || isCore
                          ? 'w-5 h-5 sm:w-6 sm:h-6'
                          : 'w-4 h-4 sm:w-[18px] sm:h-[18px]'
                      )}
                    </span>

                    {/* Compact rank counter underneath non-core nodes */}
                    {!isCore && (
                      <span
                        className={`pointer-events-none absolute -bottom-3.5 left-1/2 -translate-x-1/2 px-1 rounded bg-[#070B0E]/92 font-mono-tabular text-[9px] leading-tight whitespace-nowrap ${
                          isMaxed
                            ? 'text-amber-300 font-bold'
                            : isUnlocked
                              ? 'text-slate-100 font-semibold'
                              : canBuy
                                ? 'text-amber-200'
                                : 'text-slate-500'
                        }`}
                      >
                        {rank}/{node.maxRank}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Inspector & Live Attributes Panel */}
          <aside className="w-full lg:w-[340px] shrink-0 bg-[#0E161C] border-t lg:border-t-0 lg:border-l border-white/10 p-4 flex flex-col justify-between gap-4 overflow-y-auto">
            <div>
              {/* Selected Node Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 shrink-0 flex items-center justify-center border-2 ${
                      selectedNode.isKeystone ? 'rounded-lg' : 'rounded-full'
                    }`}
                    style={{
                      borderColor: selectedBranchColor,
                      backgroundColor: '#121E26',
                      color: selectedBranchColor,
                    }}
                  >
                    {renderNodeIcon(selectedNode.icon, 'w-5 h-5')}
                  </div>
                  <div className="min-w-0">
                    <div
                      className="text-[11px] font-semibold leading-none"
                      style={{ color: selectedBranchColor }}
                    >
                      {selectedBranchTitle}
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-50 leading-snug mt-0.5">
                      {selectedNode.name}
                    </h3>
                    <div className="text-xs font-mono-tabular text-slate-400 mt-0.5">
                      {t('Nível {rank}/{max}', { rank: selectedRank, max: selectedNode.maxRank })}
                      {selectedNode.isApex
                        ? t(' · Ápice do Ramo')
                        : selectedNode.isKeystone
                          ? t(' · Nó Principal')
                          : ''}
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                {selectedNode.description}
              </p>

              <div className="mt-3 pt-3 border-t border-white/10">
                <div className="text-[11px] text-slate-400">{t('Efeito por nível')}</div>
                <div
                  className="text-xs font-semibold mt-0.5 leading-snug"
                  style={{ color: selectedBranchColor }}
                >
                  {selectedNode.perRankSummary}
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-4">
                {selectedNode.id === 'core_awakening' ? (
                  <div className="w-full min-h-[42px] px-4 rounded-xl bg-[#142028] border border-white/10 text-slate-300 text-xs font-semibold flex items-center justify-center gap-2">
                    <Check
                      className={`w-4 h-4 ${colorblindMode ? 'text-sky-300' : 'text-emerald-300'}`}
                      aria-hidden="true"
                    />
                    <span>{t('Núcleo Ativo · Escolha um dos 3 Ramos')}</span>
                  </div>
                ) : selectedIsMaxed ? (
                  <div
                    className={`w-full min-h-[42px] px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 ${
                      colorblindMode
                        ? 'bg-sky-500/18 border-sky-400/50 text-sky-100'
                        : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                    }`}
                  >
                    <Check
                      className={`w-4 h-4 ${colorblindMode ? 'text-sky-300' : 'text-emerald-300'}`}
                      aria-hidden="true"
                    />
                    <span>{t('Habilidade no Nível Máximo')}</span>
                  </div>
                ) : !selectedPrereqMet ? (
                  <div className="w-full min-h-[42px] px-4 rounded-xl bg-[#131C22] border border-white/10 text-slate-400 text-xs font-medium flex items-center justify-center gap-2 text-center">
                    <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {t('Desbloqueie {names} primeiro', {
                        names: selectedNode.requiresAny
                          .map((id) => SKILL_TREE_NODE_MAP[id]?.name)
                          .filter(Boolean)
                          .join(t(' ou ')),
                      })}
                    </span>
                  </div>
                ) : payload.points <= 0 ? (
                  <div className="w-full min-h-[42px] px-4 rounded-xl bg-[#131C22] border border-white/10 text-slate-400 text-xs font-medium flex items-center justify-center gap-2">
                    <span>{t('Sem Pontos de Habilidade · Suba de nível ou vença chefes')}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUnlockNode(selectedNode.id)}
                    disabled={!selectedCanUnlock}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#0B1416] font-display font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {selectedRank === 0
                        ? t('Desbloquear Habilidade (1 PH)')
                        : t('Evoluir para Nível {rank} (1 PH)', { rank: selectedRank + 1 })}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Live Computed Attributes Summary */}
            <div className="pt-3 border-t border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-display font-bold text-slate-200">
                  {t('Bônus Ativos da Árvore')}
                </span>
                <span className="text-[11px] font-mono-tabular text-slate-400">
                  {t('Sem TMs · Sem Loja')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] font-mono-tabular">
                <div
                  className={`flex items-center justify-between ${
                    colorblindMode ? 'text-orange-200' : 'text-rose-200'
                  }`}
                >
                  <span className="text-slate-400 font-sans">{t('Dano')}</span>
                  <span className="font-semibold">+{Math.round(bonuses.damageBonus * 100)}%</span>
                </div>
                <div
                  className={`flex items-center justify-between ${
                    colorblindMode ? 'text-orange-200' : 'text-rose-200'
                  }`}
                >
                  <span className="text-slate-400 font-sans">{t('Crítico')}</span>
                  <span className="font-semibold">
                    +{Math.round(bonuses.critChanceBonus * 100)}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-purple-200">
                  <span className="text-slate-400 font-sans">{t('Veneno (PSN)')}</span>
                  <span className="font-semibold">{Math.round(bonuses.poisonChance * 100)}%</span>
                </div>
                <div className="flex items-center justify-between text-orange-200">
                  <span className="text-slate-400 font-sans">{t('Queimar (BRN)')}</span>
                  <span className="font-semibold">{Math.round(bonuses.burnChance * 100)}%</span>
                </div>
                <div className="flex items-center justify-between text-cyan-200">
                  <span className="text-slate-400 font-sans">{t('Gelo (FRZ)')}</span>
                  <span className="font-semibold">{Math.round(bonuses.freezeChance * 100)}%</span>
                </div>
                <div
                  className={`flex items-center justify-between ${
                    colorblindMode ? 'text-yellow-200' : 'text-emerald-200'
                  }`}
                >
                  <span className="text-slate-400 font-sans">{t('Vida Bônus')}</span>
                  <span className="font-semibold">+{bonuses.bonusMaxHp} HP</span>
                </div>
                <div
                  className={`flex items-center justify-between ${
                    colorblindMode ? 'text-yellow-200' : 'text-emerald-200'
                  }`}
                >
                  <span className="text-slate-400 font-sans">{t('Res. Super Ef.')}</span>
                  <span className="font-semibold">
                    -{Math.round(bonuses.superEffectiveResist * 100)}%
                  </span>
                </div>
                <div
                  className={`flex items-center justify-between ${
                    colorblindMode ? 'text-yellow-200' : 'text-emerald-200'
                  }`}
                >
                  <span className="text-slate-400 font-sans">{t('Defesa Geral')}</span>
                  <span className="font-semibold">
                    -{Math.round(bonuses.damageReduction * 100)}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-sky-200">
                  <span className="text-slate-400 font-sans">{t('Velocidade')}</span>
                  <span className="font-semibold">
                    +{Math.round(bonuses.moveSpeedBonus * 100)}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-sky-200">
                  <span className="text-slate-400 font-sans">{t('Recarga Dash')}</span>
                  <span className="font-semibold">
                    -{Math.round(bonuses.dashCooldownReduction * 100)}%
                  </span>
                </div>
                <div className="col-span-2 pt-1 mt-0.5 border-t border-white/8 flex items-center justify-between text-sky-200">
                  <span className="text-sky-300 font-sans font-semibold">
                    {t('Esquiva (Super Ef. / Letal)')}
                  </span>
                  <span className="font-bold text-amber-300">
                    {Math.round(bonuses.superEffectiveDodgeChance * 100)}% /{' '}
                    {Math.round(bonuses.lethalDodgeChance * 100)}%
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="lg:hidden w-full min-h-[42px] px-4 rounded-xl bg-[#16232B] hover:bg-[#1E2E38] border border-white/10 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>{t('Fechar Árvore')}</span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
