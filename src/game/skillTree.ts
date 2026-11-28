export type SkillTreeBranchId = 'core' | 'agility' | 'defense' | 'offense';

export type SkillTreeIconId =
  | 'core'
  | 'wolf'
  | 'wind'
  | 'dash'
  | 'dodge'
  | 'super_dodge'
  | 'lethal_dodge'
  | 'phantom'
  | 'mirage'
  | 'tree'
  | 'heart'
  | 'regen'
  | 'shield_elem'
  | 'armor'
  | 'immune'
  | 'barrier'
  | 'titan'
  | 'thorns'
  | 'crimson'
  | 'sword'
  | 'poison'
  | 'burn'
  | 'ice'
  | 'venom_amp'
  | 'blaze_amp'
  | 'frost_amp'
  | 'crit';

export type SkillTreeNodeId =
  | 'core_awakening'
  // Branch 3 (Top — Blue): Mobility, Dash & Exclusive Dodge
  | 'agil_root'
  | 'agil_dash_cd'
  | 'agil_speed'
  | 'agil_dodge_core'
  | 'agil_dodge_super'
  | 'agil_dodge_lethal'
  | 'agil_phantom_dash'
  | 'agil_mirage'
  | 'agil_apex'
  // Branch 2 (Bottom-Left — Emerald Green): Defense, HP & Super-Effective Resistance
  | 'def_root'
  | 'def_regen'
  | 'def_super_res'
  | 'def_armor'
  | 'def_status_res'
  | 'def_barrier'
  | 'def_titan_hp'
  | 'def_thorn_guard'
  | 'def_apex'
  // Branch 1 (Bottom-Right — Crimson Red): Damage & Elemental Attack Effects (PSN, FRZ, BRN)
  | 'off_root'
  | 'off_poison'
  | 'off_burn'
  | 'off_ice'
  | 'off_venom_amp'
  | 'off_blaze_amp'
  | 'off_frost_amp'
  | 'off_crit_edge'
  | 'off_apex';

export interface SkillTreeNodeDef {
  id: SkillTreeNodeId;
  branch: SkillTreeBranchId;
  name: string;
  shortLabel: string;
  description: string;
  perRankSummary: string;
  icon: SkillTreeIconId;
  maxRank: number;
  /** Parent node IDs; unlocking ANY ONE parent satisfies prerequisite (OR semantics for apex/branch convergence). */
  requiresAny: SkillTreeNodeId[];
  /** Coordinates in the 1040x960 constellation SVG viewBox */
  x: number;
  y: number;
  isKeystone?: boolean;
  isApex?: boolean;
}

export interface SkillTreeComputedBonuses {
  // Offense & Status Effects
  damageBonus: number; // additive multiplier (e.g. 0.45 => +45%)
  critChanceBonus: number;
  attackCooldownReduction: number; // e.g. 0.24 => -24%
  poisonChance: number;
  poisonDamageBonus: number;
  burnChance: number;
  burnDamageBonus: number;
  freezeChance: number;
  statusTargetDamageBonus: number;

  // Defense & Vitality
  bonusMaxHp: number;
  regenPerSec: number;
  berryHealBonus: number;
  damageReduction: number; // general damage reduction (e.g. 0.18 => -18%)
  superEffectiveResist: number; // reduces super-effective hits specifically
  statusDurationResist: number; // reduces incoming status durations
  barrierRatio: number; // periodic armor shield as % of maxHp
  bossKillHealBonus: number;
  thornsRatio: number;

  // Mobility, Dash & Mode-Exclusive Dodge
  moveSpeedBonus: number;
  dashCooldownReduction: number;
  dashSpeedBonus: number;
  dashInvulnBonus: number;
  superEffectiveDodgeChance: number; // exclusive to skill_tree mode
  lethalDodgeChance: number; // exclusive to skill_tree mode
  dodgeDashRefund: number;
  dodgeSpeedSurge: boolean;
  phantomDashBurst: boolean;
  dodgeMiragePulse: boolean;
}

export type SkillTreeRanks = Partial<Record<SkillTreeNodeId, number>>;

export interface SkillTreePayload {
  level: number;
  points: number;
  ranks: SkillTreeRanks;
  reason?: 'level_up' | 'boss' | 'manual';
}

export const SKILL_TREE_BRANCH_META: Record<
  Exclude<SkillTreeBranchId, 'core'>,
  {
    title: string;
    subtitle: string;
    color: string;
    glowColor: string;
    softBg: string;
    borderColor: string;
    apexX: number;
    apexY: number;
  }
> = {
  agility: {
    title: 'Mobilidade & Esquiva',
    subtitle: 'Velocidade, Dash e Esquiva de golpes Letais ou Super Efetivos',
    color: '#60A5FA',
    glowColor: 'rgba(56, 189, 248, 0.42)',
    softBg: 'rgba(14, 38, 62, 0.85)',
    borderColor: '#38BDF8',
    apexX: 520,
    apexY: 102,
  },
  defense: {
    title: 'Defesa & Resistência',
    subtitle: 'Vida máxima, resistência a ataques Super Efetivos e barreira',
    color: '#4ADE80',
    glowColor: 'rgba(34, 197, 94, 0.4)',
    softBg: 'rgba(14, 46, 34, 0.85)',
    borderColor: '#34D399',
    apexX: 94,
    apexY: 862,
  },
  offense: {
    title: 'Ataque & Status',
    subtitle: 'Dano, crítico e efeitos de Veneno, Gelo e Queimadura nos ataques',
    color: '#FB7185',
    glowColor: 'rgba(244, 63, 94, 0.42)',
    softBg: 'rgba(56, 16, 28, 0.85)',
    borderColor: '#F43F5E',
    apexX: 946,
    apexY: 862,
  },
};

export const SKILL_TREE_NODES: SkillTreeNodeDef[] = [
  // CENTER ORIGIN
  {
    id: 'core_awakening',
    branch: 'core',
    name: 'Núcleo do Explorador',
    shortLabel: 'Núcleo',
    description:
      'Origem da sua árvore de habilidades. Sem TMs nem melhorias da loja: toda sua evolução nasce das 3 ramificações conectadas a este núcleo.',
    perRankSummary: 'Desbloqueia os 3 caminhos principais',
    icon: 'core',
    maxRank: 1,
    requiresAny: [],
    x: 520,
    y: 524,
  },

  // =========================================================================
  // BRANCH 3 (TOP — SAPPHIRE BLUE): MOBILITY, DASH & EXCLUSIVE DODGE
  // =========================================================================
  {
    id: 'agil_root',
    branch: 'agility',
    name: 'Passos Ágeis',
    shortLabel: 'Agilidade',
    description:
      'Acelera seus deslocamentos pela masmorra e reduz o tempo de recarga do Dash para escapar de cercos.',
    perRankSummary: '+10% Velocidade · -10% recarga do Dash por nível',
    icon: 'wind',
    maxRank: 2,
    requiresAny: ['core_awakening'],
    x: 520,
    y: 398,
    isKeystone: true,
  },
  {
    id: 'agil_dash_cd',
    branch: 'agility',
    name: 'Impulso Veloz',
    shortLabel: 'Dash+',
    description:
      'Fortalece o Dash com maior impulso e recarga reduzida, permitindo reposicionamentos constantes.',
    perRankSummary: '-15% recarga do Dash · +15% alcance/velocidade do Dash',
    icon: 'dash',
    maxRank: 2,
    requiresAny: ['agil_root'],
    x: 380,
    y: 332,
  },
  {
    id: 'agil_speed',
    branch: 'agility',
    name: 'Vento Cortante',
    shortLabel: 'Veloz',
    description:
      'Aumenta a velocidade base de movimento e estende a janela de invulnerabilidade durante o Dash.',
    perRankSummary: '+12% Velocidade · +0,09s invulnerabilidade no Dash',
    icon: 'wind',
    maxRank: 2,
    requiresAny: ['agil_root'],
    x: 660,
    y: 332,
  },
  {
    id: 'agil_dodge_core',
    branch: 'agility',
    name: 'Reflexo de Esquiva',
    shortLabel: 'Esquiva',
    description:
      'Mecânica exclusiva deste modo! Concede chance de esquivar completamente (0 de dano) ao receber um ataque Letal ou Super Efetivo.',
    perRankSummary: '+16% Esquiva (Letal e Super Efetivo) por nível',
    icon: 'dodge',
    maxRank: 2,
    requiresAny: ['agil_root'],
    x: 520,
    y: 276,
    isKeystone: true,
  },
  {
    id: 'agil_dodge_super',
    branch: 'agility',
    name: 'Leitura Elemental',
    shortLabel: 'Esq. Super',
    description:
      'Prevê golpes com vantagem de tipo: eleva fortemente a chance de Esquiva contra ataques Super Efetivos e devolve 40% da recarga do Dash ao esquivar.',
    perRankSummary: '+15% Esquiva vs Super Efetivos · -40% CD do Dash ao esquivar',
    icon: 'super_dodge',
    maxRank: 2,
    requiresAny: ['agil_dodge_core', 'agil_dash_cd'],
    x: 392,
    y: 198,
  },
  {
    id: 'agil_dodge_lethal',
    branch: 'agility',
    name: 'Instinto Sobrevivente',
    shortLabel: 'Esq. Letal',
    description:
      'Quando um golpe iria derrotar seu Pokémon, seu instinto reage: aumenta a Esquiva Letal e dispara um surto de +32% velocidade por 2s ao esquivar.',
    perRankSummary: '+18% Esquiva vs Golpes Letais · Surto de velocidade ao esquivar',
    icon: 'lethal_dodge',
    maxRank: 2,
    requiresAny: ['agil_dodge_core', 'agil_speed'],
    x: 648,
    y: 198,
  },
  {
    id: 'agil_phantom_dash',
    branch: 'agility',
    name: 'Rastro Fantasma',
    shortLabel: 'Fantasma',
    description:
      'Ao usar Dash, libera uma rajada de vento que empurra inimigos próximos e mantém +32% velocidade por 1,5s.',
    perRankSummary: 'Dash gera empurrão ao redor + surto de velocidade',
    icon: 'phantom',
    maxRank: 1,
    requiresAny: ['agil_dash_cd', 'agil_dodge_super'],
    x: 246,
    y: 236,
  },
  {
    id: 'agil_mirage',
    branch: 'agility',
    name: 'Miragem Reflexiva',
    shortLabel: 'Miragem',
    description:
      'Cada Esquiva bem-sucedida carrega +15% do Super e dispara um pulso azul que afasta inimigos ao redor.',
    perRankSummary: '+15% Super e onda de choque ao esquivar',
    icon: 'mirage',
    maxRank: 1,
    requiresAny: ['agil_speed', 'agil_dodge_lethal'],
    x: 794,
    y: 236,
  },
  {
    id: 'agil_apex',
    branch: 'agility',
    name: 'Ápice · Lobo Fantasma',
    shortLabel: 'Lobo Ápice',
    description:
      'Maestria suprema de mobilidade: eleva a Esquiva Letal e Super Efetiva ao auge, acelera seus passos e encurta ainda mais o Dash.',
    perRankSummary: '+14% Esquiva Letal e Super Efetiva · +14% Velocidade · -18% CD Dash',
    icon: 'wolf',
    maxRank: 1,
    requiresAny: ['agil_dodge_super', 'agil_dodge_lethal'],
    x: 520,
    y: 102,
    isApex: true,
  },

  // =========================================================================
  // BRANCH 2 (BOTTOM-LEFT — EMERALD GREEN): DEFENSE, HP & RESISTANCE
  // =========================================================================
  {
    id: 'def_root',
    branch: 'defense',
    name: 'Raiz Vital',
    shortLabel: 'Vitalidade',
    description:
      'Fortalece a constituição do seu Pokémon com mais Vida Máxima (curando imediatamente o bônus) e redução de dano geral.',
    perRankSummary: '+30 HP Máximo · -6% dano recebido por nível',
    icon: 'heart',
    maxRank: 2,
    requiresAny: ['core_awakening'],
    x: 398,
    y: 598,
    isKeystone: true,
  },
  {
    id: 'def_regen',
    branch: 'defense',
    name: 'Seiva Regenerativa',
    shortLabel: 'Regen',
    description:
      'Recupera vida continuamente em combate e potencializa a cura recebida por Berries.',
    perRankSummary: '+2,6 HP/s · +25% cura de Berries por nível',
    icon: 'regen',
    maxRank: 2,
    requiresAny: ['def_root'],
    x: 274,
    y: 522,
  },
  {
    id: 'def_super_res',
    branch: 'defense',
    name: 'Escudo Elemental',
    shortLabel: 'Res. Super',
    description:
      'Amortece fraquezas de tipo, reduzindo drasticamente o dano recebido de ataques Super Efetivos.',
    perRankSummary: '-16% dano de ataques Super Efetivos por nível',
    icon: 'shield_elem',
    maxRank: 3,
    requiresAny: ['def_root'],
    x: 314,
    y: 696,
    isKeystone: true,
  },
  {
    id: 'def_armor',
    branch: 'defense',
    name: 'Carapaça Firme',
    shortLabel: 'Armadura',
    description:
      'Endurece sua defesa contra qualquer golpe, reduzindo todo dano recebido e somando mais vida máxima.',
    perRankSummary: '-9% dano geral recebido · +20 HP Máximo por nível',
    icon: 'armor',
    maxRank: 2,
    requiresAny: ['def_root'],
    x: 438,
    y: 744,
  },
  {
    id: 'def_status_res',
    branch: 'defense',
    name: 'Corpo Imune',
    shortLabel: 'Res. Status',
    description:
      'Encurta significativamente a duração de Veneno, Queimadura, Paralisia, Gelo, Sono e Confusão sofridos.',
    perRankSummary: '-30% duração de efeitos de status sofridos por nível',
    icon: 'immune',
    maxRank: 2,
    requiresAny: ['def_regen', 'def_super_res'],
    x: 166,
    y: 616,
  },
  {
    id: 'def_barrier',
    branch: 'defense',
    name: 'Barreira de Esporos',
    shortLabel: 'Barreira',
    description:
      'Gera automaticamente uma Armadura protetora a cada 18s (e imediatamente ao desbloquear) para absorver dano antes da vida.',
    perRankSummary: 'Escudo de 16% / 28% da Vida Máxima a cada 18s',
    icon: 'barrier',
    maxRank: 2,
    requiresAny: ['def_super_res'],
    x: 226,
    y: 800,
    isKeystone: true,
  },
  {
    id: 'def_titan_hp',
    branch: 'defense',
    name: 'Vigor Colossal',
    shortLabel: 'HP Titã',
    description:
      'Eleva massivamente a Vida Máxima e recupera vida extra sempre que um Chefe é derrotado.',
    perRankSummary: '+48 HP Máximo · +20% cura ao derrotar chefes por nível',
    icon: 'titan',
    maxRank: 2,
    requiresAny: ['def_armor', 'def_super_res'],
    x: 366,
    y: 860,
  },
  {
    id: 'def_thorn_guard',
    branch: 'defense',
    name: 'Casca Espinhosa',
    shortLabel: 'Espinhos',
    description:
      'Inimigos que encostarem em você recebem contra-dano imediato e são empurrados para trás.',
    perRankSummary: 'Reflete 40% do dano recebido em inimigos próximos',
    icon: 'thorns',
    maxRank: 1,
    requiresAny: ['def_status_res', 'def_barrier'],
    x: 102,
    y: 730,
  },
  {
    id: 'def_apex',
    branch: 'defense',
    name: 'Ápice · Árvore Ancestral',
    shortLabel: 'Árvore Ápice',
    description:
      'Fortaleza viva suprema: grande salto de Vida Máxima, resistência adicional a golpes Super Efetivos, regeneração alta e cura imediata de 40%.',
    perRankSummary: '+80 HP Máximo · -18% dano Super Efetivo · +4 HP/s',
    icon: 'tree',
    maxRank: 1,
    requiresAny: ['def_barrier', 'def_titan_hp'],
    x: 94,
    y: 862,
    isApex: true,
  },

  // =========================================================================
  // BRANCH 1 (BOTTOM-RIGHT — CRIMSON RED): DAMAGE & ELEMENTAL STATUS ATTACKS
  // =========================================================================
  {
    id: 'off_root',
    branch: 'offense',
    name: 'Fúria Ofensiva',
    shortLabel: 'Poder',
    description:
      'Amplia o dano de todos os seus ataques básicos e Supers, além de aumentar a taxa de golpes críticos.',
    perRankSummary: '+15% Dano · +6% Chance de Crítico por nível',
    icon: 'sword',
    maxRank: 2,
    requiresAny: ['core_awakening'],
    x: 642,
    y: 598,
    isKeystone: true,
  },
  {
    id: 'off_poison',
    branch: 'offense',
    name: 'Presa Venenosa (PSN)',
    shortLabel: 'Veneno',
    description:
      'Imbui seus ataques com toxina: concede chance de aplicar Veneno (PSN) que drena a vida dos inimigos continuamente.',
    perRankSummary: '+22% chance de aplicar Veneno (PSN) nos ataques por nível',
    icon: 'poison',
    maxRank: 2,
    requiresAny: ['off_root'],
    x: 766,
    y: 522,
  },
  {
    id: 'off_burn',
    branch: 'offense',
    name: 'Brasa Ardente (BRN)',
    shortLabel: 'Queimar',
    description:
      'Imbui seus ataques com chamas: chance de aplicar Queimadura (BRN), causando dano por segundo e reduzindo o ataque dos inimigos.',
    perRankSummary: '+22% chance de aplicar Queimadura (BRN) nos ataques por nível',
    icon: 'burn',
    maxRank: 2,
    requiresAny: ['off_root'],
    x: 726,
    y: 696,
    isKeystone: true,
  },
  {
    id: 'off_ice',
    branch: 'offense',
    name: 'Toque Glacial (FRZ)',
    shortLabel: 'Gelo',
    description:
      'Imbui seus ataques com frio intenso: chance de aplicar Congelamento (FRZ), paralisando inimigos no gelo.',
    perRankSummary: '+18% chance de Congelar (FRZ) inimigos por nível',
    icon: 'ice',
    maxRank: 2,
    requiresAny: ['off_root'],
    x: 602,
    y: 744,
  },
  {
    id: 'off_venom_amp',
    branch: 'offense',
    name: 'Toxina Corrosiva',
    shortLabel: 'PSN+',
    description:
      'Aumenta fortemente o dano por segundo do Veneno aplicado e concede bônus direto de poder ofensivo.',
    perRankSummary: '+45% dano de Veneno · +10% Dano Geral por nível',
    icon: 'venom_amp',
    maxRank: 2,
    requiresAny: ['off_poison', 'off_burn'],
    x: 874,
    y: 616,
  },
  {
    id: 'off_blaze_amp',
    branch: 'offense',
    name: 'Fogo Infernal',
    shortLabel: 'BRN+',
    description:
      'Intensifica o dano da Queimadura e acelera a cadência dos seus ataques básicos.',
    perRankSummary: '+45% dano de Queimadura · +12% Velocidade de Ataque por nível',
    icon: 'blaze_amp',
    maxRank: 2,
    requiresAny: ['off_burn'],
    x: 814,
    y: 800,
    isKeystone: true,
  },
  {
    id: 'off_frost_amp',
    branch: 'offense',
    name: 'Estilhaço Gélido',
    shortLabel: 'Combo',
    description:
      'Explora fraquezas de alvos debilitados: causa dano bônus massivo contra inimigos sob Gelo, Veneno, Queimadura ou qualquer status.',
    perRankSummary: '+28% dano contra inimigos com status por nível',
    icon: 'frost_amp',
    maxRank: 2,
    requiresAny: ['off_ice', 'off_burn'],
    x: 674,
    y: 860,
  },
  {
    id: 'off_crit_edge',
    branch: 'offense',
    name: 'Lâmina Crítica',
    shortLabel: 'Crítico',
    description:
      'Afia todos os seus golpes para acertar pontos vitais com frequência muito maior.',
    perRankSummary: '+16% Chance de Crítico · +18% Dano Geral',
    icon: 'crit',
    maxRank: 1,
    requiresAny: ['off_venom_amp', 'off_blaze_amp'],
    x: 938,
    y: 730,
  },
  {
    id: 'off_apex',
    branch: 'offense',
    name: 'Ápice · Chama Carmesim',
    shortLabel: 'Ápice Dano',
    description:
      'Supremacia ofensiva elemental: eleva muito o dano total, soma chance global de Veneno, Gelo e Queimadura e amplia o dano contra alvos com status.',
    perRankSummary: '+28% Dano · +12% chance PSN/BRN/FRZ · +25% dano em alvos com status',
    icon: 'crimson',
    maxRank: 1,
    requiresAny: ['off_blaze_amp', 'off_frost_amp'],
    x: 946,
    y: 862,
    isApex: true,
  },
];

export const SKILL_TREE_NODE_MAP: Record<SkillTreeNodeId, SkillTreeNodeDef> =
  SKILL_TREE_NODES.reduce(
    (acc, node) => {
      acc[node.id] = node;
      return acc;
    },
    {} as Record<SkillTreeNodeId, SkillTreeNodeDef>
  );

export function createInitialSkillTreeRanks(): SkillTreeRanks {
  return { core_awakening: 1 };
}

export function getSkillTreeNodeRank(ranks: SkillTreeRanks, id: SkillTreeNodeId): number {
  return Math.max(0, ranks[id] ?? 0);
}

export function isSkillTreeNodeUnlockedPrereq(
  ranks: SkillTreeRanks,
  id: SkillTreeNodeId
): boolean {
  const def = SKILL_TREE_NODE_MAP[id];
  if (!def) return false;
  if (def.requiresAny.length === 0) return true;
  return def.requiresAny.some((reqId) => getSkillTreeNodeRank(ranks, reqId) > 0);
}

export function canUnlockSkillTreeNode(
  ranks: SkillTreeRanks,
  points: number,
  id: SkillTreeNodeId
): boolean {
  const def = SKILL_TREE_NODE_MAP[id];
  if (!def || points <= 0) return false;
  const current = getSkillTreeNodeRank(ranks, id);
  if (current >= def.maxRank) return false;
  return isSkillTreeNodeUnlockedPrereq(ranks, id);
}

export function countUnlockedSkillTreeRanks(ranks: SkillTreeRanks): number {
  let total = 0;
  for (const node of SKILL_TREE_NODES) {
    if (node.id === 'core_awakening') continue;
    total += getSkillTreeNodeRank(ranks, node.id);
  }
  return total;
}

export function computeSkillTreeBonuses(ranks: SkillTreeRanks): SkillTreeComputedBonuses {
  const r = (id: SkillTreeNodeId) => getSkillTreeNodeRank(ranks, id);

  // Branch 1 — Offense & Status Effects
  const offRoot = r('off_root');
  const offPoison = r('off_poison');
  const offBurn = r('off_burn');
  const offIce = r('off_ice');
  const offVenomAmp = r('off_venom_amp');
  const offBlazeAmp = r('off_blaze_amp');
  const offFrostAmp = r('off_frost_amp');
  const offCrit = r('off_crit_edge');
  const offApex = r('off_apex');

  const damageBonus =
    offRoot * 0.15 + offVenomAmp * 0.1 + offCrit * 0.18 + offApex * 0.28;
  const critChanceBonus = offRoot * 0.06 + offCrit * 0.16;
  const attackCooldownReduction = Math.min(0.42, offBlazeAmp * 0.12);
  const poisonChance = Math.min(0.75, offPoison * 0.22 + offApex * 0.12);
  const poisonDamageBonus = offVenomAmp * 0.45;
  const burnChance = Math.min(0.75, offBurn * 0.22 + offApex * 0.12);
  const burnDamageBonus = offBlazeAmp * 0.45;
  const freezeChance = Math.min(0.55, offIce * 0.18 + offApex * 0.12);
  const statusTargetDamageBonus = offFrostAmp * 0.28 + offApex * 0.25;

  // Branch 2 — Defense, Vitality & Super-Effective Resistance
  const defRoot = r('def_root');
  const defRegen = r('def_regen');
  const defSuperRes = r('def_super_res');
  const defArmor = r('def_armor');
  const defStatusRes = r('def_status_res');
  const defBarrier = r('def_barrier');
  const defTitanHp = r('def_titan_hp');
  const defThorns = r('def_thorn_guard');
  const defApex = r('def_apex');

  const bonusMaxHp =
    defRoot * 30 + defArmor * 20 + defTitanHp * 48 + defApex * 80;
  const regenPerSec = defRegen * 2.6 + defApex * 4.0;
  const berryHealBonus = defRegen * 0.25;
  const damageReduction = Math.min(0.45, defRoot * 0.06 + defArmor * 0.09);
  const superEffectiveResist = Math.min(0.68, defSuperRes * 0.16 + defApex * 0.18);
  const statusDurationResist = Math.min(0.7, defStatusRes * 0.3);
  const barrierRatio = defBarrier === 0 ? 0 : defBarrier === 1 ? 0.16 : 0.28;
  const bossKillHealBonus = defTitanHp * 0.2;
  const thornsRatio = defThorns > 0 ? 0.4 : 0;

  // Branch 3 — Mobility, Dash & Exclusive Dodge
  const agilRoot = r('agil_root');
  const agilDashCd = r('agil_dash_cd');
  const agilSpeed = r('agil_speed');
  const agilDodgeCore = r('agil_dodge_core');
  const agilDodgeSuper = r('agil_dodge_super');
  const agilDodgeLethal = r('agil_dodge_lethal');
  const agilPhantom = r('agil_phantom_dash');
  const agilMirage = r('agil_mirage');
  const agilApex = r('agil_apex');

  const moveSpeedBonus = agilRoot * 0.1 + agilSpeed * 0.12 + agilApex * 0.14;
  const dashCooldownReduction = Math.min(
    0.62,
    agilRoot * 0.1 + agilDashCd * 0.15 + agilApex * 0.18
  );
  const dashSpeedBonus = agilDashCd * 0.15;
  const dashInvulnBonus = agilSpeed * 0.09;
  const superEffectiveDodgeChance = Math.min(
    0.76,
    agilDodgeCore * 0.16 + agilDodgeSuper * 0.15 + agilApex * 0.14
  );
  const lethalDodgeChance = Math.min(
    0.82,
    agilDodgeCore * 0.16 + agilDodgeLethal * 0.18 + agilApex * 0.14
  );
  const dodgeDashRefund = agilDodgeSuper > 0 ? 0.4 : 0;
  const dodgeSpeedSurge = agilDodgeLethal > 0;
  const phantomDashBurst = agilPhantom > 0;
  const dodgeMiragePulse = agilMirage > 0;

  return {
    damageBonus,
    critChanceBonus,
    attackCooldownReduction,
    poisonChance,
    poisonDamageBonus,
    burnChance,
    burnDamageBonus,
    freezeChance,
    statusTargetDamageBonus,
    bonusMaxHp,
    regenPerSec,
    berryHealBonus,
    damageReduction,
    superEffectiveResist,
    statusDurationResist,
    barrierRatio,
    bossKillHealBonus,
    thornsRatio,
    moveSpeedBonus,
    dashCooldownReduction,
    dashSpeedBonus,
    dashInvulnBonus,
    superEffectiveDodgeChance,
    lethalDodgeChance,
    dodgeDashRefund,
    dodgeSpeedSurge,
    phantomDashBurst,
    dodgeMiragePulse,
  };
}
