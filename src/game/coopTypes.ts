import type { GbaStatusId, StarterId } from './types';
import type { CombatTypeId } from './typeEffectiveness';

export type CoopMaxPlayers = 2 | 3;
export type CoopRoomMode = 'coop' | 'pvp';

export interface CoopPlayerProfile {
  name: string;
  starterId: StarterId;
  visualDexId: string;
  visualPokeApiSpriteId?: number;
  visualColor: string;
  visualName: string;
  isShiny: boolean;
}

export interface CoopPlayerInfo extends CoopPlayerProfile {
  id: string;
  isHost: boolean;
  ready: boolean;
}

export interface CoopPublicRoomSummary {
  code: string;
  roomMode: CoopRoomMode;
  hostName: string;
  hostStarterId: StarterId;
  hostDexId: string;
  hostPokeApiSpriteId?: number;
  hostColor: string;
  hostIsShiny: boolean;
  playerCount: number;
  maxPlayers: CoopMaxPlayers;
  createdAt: number;
}

export interface CoopRoomState {
  code: string;
  roomMode: CoopRoomMode;
  isPublic: boolean;
  maxPlayers: CoopMaxPlayers;
  status: 'waiting' | 'playing' | 'ended';
  hostId: string;
  players: CoopPlayerInfo[];
  wave: number;
  waitingUpgradePlayerIds: string[];
  pvpRound?: number;
  pvpMaxRounds?: number;
  pvpRoundWins?: Record<string, number>;
}

export interface CoopSpawnAssignment {
  playerId: string;
  x: number;
  y: number;
}

export interface CoopRemoteProjVisual {
  kind: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spinAngle: number;
}

export interface CoopRemoteMeteorVisual {
  x: number;
  y: number;
  radius: number;
  delay: number;
  maxDelay: number;
}

export interface CoopRemoteWispVisual {
  count: number;
  orbitR: number;
  angle: number;
}

export interface CoopPlayerSyncState {
  id: string;
  x: number;
  y: number;
  dirRow: number;
  hp: number;
  maxHp: number;
  armorHp?: number;
  armorMaxHp?: number;
  downed: boolean;
  reviveProgress: number;
  visualDexId: string;
  visualPokeApiSpriteId?: number;
  visualColor: string;
  visualName: string;
  isShiny: boolean;
  isAttacking?: boolean;
  pvpRound?: number;
  projectiles?: CoopRemoteProjVisual[];
  activeSupers?: Record<string, unknown>[];
  meteors?: CoopRemoteMeteorVisual[];
  wisp?: CoopRemoteWispVisual;
}

export interface CoopEnemySnapshot {
  id: number;
  archId: string;
  isBoss: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  dirRow: number;
  hitFlash: boolean;
  statuses: GbaStatusId[];
  isArenaBoss?: boolean;
  fuseRatio?: number;
}

export interface CoopEnemyProjSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  life: number;
  inflictsBurn?: boolean;
  kind?: 'orb' | 'electric';
  attackType?: CombatTypeId;
}

export interface CoopHazardSnapshot {
  id: number;
  kind: 'zone_slam' | 'laser_line' | 'cross_nova';
  x: number;
  y: number;
  radius: number;
  angle: number;
  length: number;
  width: number;
  arms: number;
  timer: number;
  maxTimer: number;
  damage: number;
  color: string;
  inflictsBurn?: boolean;
  inflictsSlow?: boolean;
  attackType?: CombatTypeId;
}

export interface CoopWorldSnapshot {
  wave: number;
  arenaWaveTarget: number;
  arenaWaveSpawned: number;
  arenaWaveKilled: number;
  koCount: number;
  score: number;
  elapsedSec: number;
  bossesDefeated: number;
  megaBossesDefeated: number;
  enemies: CoopEnemySnapshot[];
  enemyProjectiles: CoopEnemyProjSnapshot[];
  hazards: CoopHazardSnapshot[];
}

export interface CoopClientHitPayload {
  enemyId: number;
  damage: number;
  color: string;
  knockVx: number;
  knockVy: number;
  isCrit: boolean;
  fromSuper: boolean;
  attackType?: CombatTypeId;
  status?: GbaStatusId;
  statusDuration?: number;
}

export interface CoopPlayerFxPayload {
  playerId: string;
  kind: 'ring' | 'burst' | 'beam' | 'super_ring' | 'bolt' | 'melee_slash';
  x: number;
  y: number;
  tx?: number;
  ty?: number;
  color: string;
  radius?: number;
  angle?: number;
  range?: number;
  halfArc?: number;
  sweepDir?: 1 | -1;
  isCross?: boolean;
  duration?: number;
  style?: 'scyther' | 'ceruledge' | 'aegislash_spin' | 'sandile_claw';
  isShiny?: boolean;
}

export interface PvpHitPayload {
  targetId: string;
  damage: number;
  color: string;
  knockVx: number;
  knockVy: number;
  isCrit: boolean;
  fromSuper: boolean;
  attackType: CombatTypeId;
  status?: GbaStatusId;
  statusDuration?: number;
  pvpRound?: number;
}

export interface PvpProjPayload {
  fromPlayerId?: string;
  kind: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  spinAngle: number;
}

export interface CoopHudAlly {
  id: string;
  name: string;
  visualDexId: string;
  visualPokeApiSpriteId?: number;
  visualColor: string;
  isShiny: boolean;
  hp: number;
  maxHp: number;
  downed: boolean;
  reviveProgress: number;
  isHost: boolean;
}

// Client -> Server messages
export type CoopClientMessage =
  | { type: 'list_rooms'; roomMode?: CoopRoomMode }
  | {
      type: 'create_room';
      roomMode?: CoopRoomMode;
      isPublic: boolean;
      maxPlayers: CoopMaxPlayers;
      profile: CoopPlayerProfile;
    }
  | {
      type: 'join_room';
      code: string;
      profile: CoopPlayerProfile;
    }
  | { type: 'leave_room' }
  | { type: 'toggle_ready' }
  | { type: 'update_profile'; profile: CoopPlayerProfile }
  | { type: 'start_match' }
  | { type: 'player_state'; state: Omit<CoopPlayerSyncState, 'id'> }
  | { type: 'player_fx'; fx: Omit<CoopPlayerFxPayload, 'playerId'> }
  | { type: 'client_hit'; hit: CoopClientHitPayload }
  | { type: 'world_snapshot'; snapshot: CoopWorldSnapshot }
  | {
      type: 'wave_cleared';
      completedWave: number;
      nextWave: number;
      isBossWaveCleared: boolean;
    }
  | { type: 'wave_upgrade_done' }
  | { type: 'revive_ally'; targetId: string }
  | { type: 'match_over'; reason: 'defeat' | 'victory' }
  | { type: 'pvp_hit'; hit: PvpHitPayload }
  | { type: 'pvp_proj'; proj: Omit<PvpProjPayload, 'fromPlayerId'> }
  | { type: 'pvp_eliminated'; killerId?: string; round?: number }
  | { type: 'ping' }
  | { type: 'rejoin_room'; code: string; playerId: string };

// Server -> Client messages
export type CoopServerMessage =
  | { type: 'welcome'; playerId: string }
  | { type: 'pong' }
  | { type: 'rooms_list'; rooms: CoopPublicRoomSummary[] }
  | { type: 'room_joined'; room: CoopRoomState; playerId: string }
  | {
      type: 'room_rejoined';
      room: CoopRoomState;
      playerId: string;
      spawns: CoopSpawnAssignment[];
      pvpAlive?: boolean;
      pvpRoundTransitioning?: boolean;
    }
  | { type: 'room_updated'; room: CoopRoomState }
  | { type: 'room_left' }
  | { type: 'error'; message: string }
  | {
      type: 'match_started';
      room: CoopRoomState;
      spawns: CoopSpawnAssignment[];
    }
  | { type: 'host_changed'; hostId: string; room: CoopRoomState }
  | { type: 'player_state'; state: CoopPlayerSyncState }
  | { type: 'player_fx'; fx: CoopPlayerFxPayload }
  | { type: 'client_hit'; fromPlayerId: string; hit: CoopClientHitPayload }
  | { type: 'world_snapshot'; snapshot: CoopWorldSnapshot }
  | {
      type: 'wave_upgrade_open';
      completedWave: number;
      nextWave: number;
      isBossWaveCleared: boolean;
      waitingPlayerIds: string[];
    }
  | { type: 'wave_upgrade_progress'; waitingPlayerIds: string[] }
  | { type: 'wave_advance'; nextWave: number }
  | { type: 'ally_revived'; targetId: string; byName: string }
  | { type: 'match_over'; reason: 'defeat' | 'victory' }
  | { type: 'pvp_hit'; fromPlayerId: string; hit: PvpHitPayload }
  | { type: 'pvp_proj'; proj: PvpProjPayload }
  | {
      type: 'pvp_player_out';
      victimId: string;
      victimName: string;
      killerId?: string;
      killerName?: string;
    }
  | {
      type: 'pvp_round_end';
      round: number;
      maxRounds: number;
      winnerId: string | null;
      winnerName: string;
      roundWins: Record<string, number>;
      nextRoundInSec: number;
      isTiebreakerNext?: boolean;
    }
  | {
      type: 'pvp_round_start';
      round: number;
      maxRounds: number;
      roundWins: Record<string, number>;
      spawns: CoopSpawnAssignment[];
      isTiebreaker?: boolean;
    }
  | {
      type: 'pvp_match_over';
      winnerId: string | null;
      winnerName: string;
      roundWins: Record<string, number>;
      totalRounds: number;
    };
