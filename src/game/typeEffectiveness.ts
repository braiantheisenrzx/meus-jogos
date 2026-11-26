import { GbaExtraTypeId } from './types';

export type CombatTypeId = GbaExtraTypeId | 'fairy';
export type EffectivenessTier = 'super' | 'neutral' | 'weak';

export interface TypeEffectivenessResult {
  tier: EffectivenessTier;
  multiplier: number;
}

/**
 * Balanced combat multipliers for Super Effective and Not Very Effective hits.
 * Immunities (0x) are intentionally excluded so every matchup always deals damage.
 */
export const PLAYER_SUPER_EFFECTIVE_MULT = 1.5;
export const PLAYER_NOT_VERY_EFFECTIVE_MULT = 0.65;
export const ENEMY_SUPER_EFFECTIVE_MULT = 1.35;
export const ENEMY_NOT_VERY_EFFECTIVE_MULT = 0.7;

const SUPER_EFFECTIVE_AGAINST: Record<CombatTypeId, ReadonlySet<CombatTypeId>> = {
  normal: new Set(),
  fire: new Set(['grass', 'ice', 'bug', 'steel']),
  water: new Set(['fire', 'ground', 'rock']),
  electric: new Set(['water', 'flying']),
  grass: new Set(['water', 'ground', 'rock']),
  ice: new Set(['grass', 'ground', 'flying', 'dragon']),
  fighting: new Set(['normal', 'ice', 'rock', 'dark', 'steel']),
  poison: new Set(['grass', 'fairy']),
  ground: new Set(['fire', 'electric', 'poison', 'rock', 'steel']),
  flying: new Set(['grass', 'fighting', 'bug']),
  psychic: new Set(['fighting', 'poison']),
  bug: new Set(['grass', 'psychic', 'dark']),
  rock: new Set(['fire', 'ice', 'flying', 'bug']),
  ghost: new Set(['psychic', 'ghost']),
  dragon: new Set(['dragon']),
  dark: new Set(['psychic', 'ghost']),
  steel: new Set(['ice', 'rock', 'fairy']),
  fairy: new Set(['fighting', 'dragon', 'dark']),
};

const NOT_VERY_EFFECTIVE_AGAINST: Record<CombatTypeId, ReadonlySet<CombatTypeId>> = {
  normal: new Set(['rock', 'steel']),
  fire: new Set(['fire', 'water', 'rock', 'dragon']),
  water: new Set(['water', 'grass', 'dragon']),
  electric: new Set(['electric', 'grass', 'dragon']),
  grass: new Set(['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel']),
  ice: new Set(['fire', 'water', 'ice', 'steel']),
  fighting: new Set(['poison', 'flying', 'psychic', 'bug', 'fairy']),
  poison: new Set(['poison', 'ground', 'rock', 'ghost']),
  ground: new Set(['grass', 'bug']),
  flying: new Set(['electric', 'rock', 'steel']),
  psychic: new Set(['psychic', 'steel']),
  bug: new Set(['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy']),
  rock: new Set(['fighting', 'ground', 'steel']),
  ghost: new Set(['dark']),
  dragon: new Set(['steel']),
  dark: new Set(['fighting', 'dark', 'fairy']),
  steel: new Set(['fire', 'water', 'electric', 'steel']),
  fairy: new Set(['fire', 'poison', 'steel']),
};

/**
 * Evaluates Pokémon type effectiveness (Super Effective / Not Very Effective)
 * WITHOUT immunities (all 0x immunities from main series are treated as 1x neutral).
 */
export function getTypeEffectiveness(
  attackType: CombatTypeId,
  defenderType: CombatTypeId,
  forIncomingToPlayer = false
): TypeEffectivenessResult {
  if (SUPER_EFFECTIVE_AGAINST[attackType]?.has(defenderType)) {
    return {
      tier: 'super',
      multiplier: forIncomingToPlayer
        ? ENEMY_SUPER_EFFECTIVE_MULT
        : PLAYER_SUPER_EFFECTIVE_MULT,
    };
  }
  if (NOT_VERY_EFFECTIVE_AGAINST[attackType]?.has(defenderType)) {
    return {
      tier: 'weak',
      multiplier: forIncomingToPlayer
        ? ENEMY_NOT_VERY_EFFECTIVE_MULT
        : PLAYER_NOT_VERY_EFFECTIVE_MULT,
    };
  }
  return {
    tier: 'neutral',
    multiplier: 1,
  };
}
