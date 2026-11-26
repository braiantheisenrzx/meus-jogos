import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  CoopClientMessage,
  CoopMaxPlayers,
  CoopPlayerInfo,
  CoopPlayerProfile,
  CoopPublicRoomSummary,
  CoopRoomMode,
  CoopRoomState,
  CoopServerMessage,
  CoopSpawnAssignment,
} from './src/game/coopTypes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const UPGRADE_WAIT_TIMEOUT_MS = 18000;
const PVP_MAX_ROUNDS_2P = 3;
const PVP_MAX_ROUNDS_3P = 5;
const PVP_ABSOLUTE_MAX_ROUNDS = 7;
const PVP_ROUND_INTERMISSION_MS = 3200;
const MATCH_DISCONNECT_GRACE_MS = 15000;
const CLIENT_SILENCE_TIMEOUT_MS = 55000;

interface ConnectedClient {
  id: string;
  ws: WebSocket;
  roomCode: string | null;
  alive: boolean;
  lastSeen: number;
}

interface RoomPlayerRecord extends CoopPlayerInfo {
  client: ConnectedClient;
  disconnected?: boolean;
  disconnectTimeout?: ReturnType<typeof setTimeout> | null;
}

interface ArenaRoom {
  code: string;
  roomMode: CoopRoomMode;
  isPublic: boolean;
  maxPlayers: CoopMaxPlayers;
  status: 'waiting' | 'playing' | 'ended';
  hostId: string;
  players: RoomPlayerRecord[];
  wave: number;
  waitingUpgradePlayerIds: Set<string>;
  upgradeTimeout: ReturnType<typeof setTimeout> | null;
  pendingNextWave: number | null;
  pvpRound: number;
  pvpMaxRounds: number;
  pvpInitialPlayerCount: number;
  pvpRoundWins: Record<string, number>;
  pvpAliveIds: Set<string>;
  pvpRoundTransitioning: boolean;
  pvpRoundTimeout: ReturnType<typeof setTimeout> | null;
  createdAt: number;
}

const clients = new Map<string, ConnectedClient>();
const rooms = new Map<string, ArenaRoom>();
let clientCounter = 1;

function nextClientId(): string {
  clientCounter += 1;
  return `p_${Date.now().toString(36)}_${clientCounter.toString(36)}`;
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 60; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `AR${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function sanitizeProfile(raw: Partial<CoopPlayerProfile> | undefined): CoopPlayerProfile {
  const safeName =
    typeof raw?.name === 'string' && raw.name.trim().length > 0
      ? raw.name.trim().slice(0, 24)
      : 'Explorador';
  const starterId =
    typeof raw?.starterId === 'string' && raw.starterId.length > 0
      ? (raw.starterId as CoopPlayerProfile['starterId'])
      : 'pikachu';
  const visualDexId =
    typeof raw?.visualDexId === 'string' && raw.visualDexId.length > 0
      ? raw.visualDexId.slice(0, 20)
      : '0025';
  const visualColor =
    typeof raw?.visualColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.visualColor)
      ? raw.visualColor
      : '#FACC15';
  const visualName =
    typeof raw?.visualName === 'string' && raw.visualName.trim().length > 0
      ? raw.visualName.trim().slice(0, 28)
      : 'Pikachu';

  return {
    name: safeName,
    starterId,
    visualDexId,
    visualPokeApiSpriteId:
      typeof raw?.visualPokeApiSpriteId === 'number' && Number.isFinite(raw.visualPokeApiSpriteId)
        ? raw.visualPokeApiSpriteId
        : undefined,
    visualColor,
    visualName,
    isShiny: Boolean(raw?.isShiny),
  };
}

function sendTo(client: ConnectedClient, msg: CoopServerMessage): void {
  if (client.ws.readyState === WebSocket.OPEN) {
    client.ws.send(JSON.stringify(msg));
  }
}

function serializeRoom(room: ArenaRoom): CoopRoomState {
  return {
    code: room.code,
    roomMode: room.roomMode,
    isPublic: room.isPublic,
    maxPlayers: room.maxPlayers,
    status: room.status,
    hostId: room.hostId,
    wave: room.wave,
    waitingUpgradePlayerIds: Array.from(room.waitingUpgradePlayerIds),
    pvpRound: room.roomMode === 'pvp' ? room.pvpRound : undefined,
    pvpMaxRounds: room.roomMode === 'pvp' ? room.pvpMaxRounds : undefined,
    pvpRoundWins: room.roomMode === 'pvp' ? { ...room.pvpRoundWins } : undefined,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      starterId: p.starterId,
      visualDexId: p.visualDexId,
      visualPokeApiSpriteId: p.visualPokeApiSpriteId,
      visualColor: p.visualColor,
      visualName: p.visualName,
      isShiny: p.isShiny,
      isHost: p.id === room.hostId,
      ready: p.ready,
    })),
  };
}

function getPublicRoomList(filterMode?: CoopRoomMode): CoopPublicRoomSummary[] {
  const list: CoopPublicRoomSummary[] = [];
  for (const room of rooms.values()) {
    if (!room.isPublic || room.status !== 'waiting') continue;
    if (filterMode && room.roomMode !== filterMode) continue;
    if (room.players.length === 0 || room.players.length >= room.maxPlayers) continue;
    const host = room.players.find((p) => p.id === room.hostId) ?? room.players[0];
    if (!host) continue;
    list.push({
      code: room.code,
      roomMode: room.roomMode,
      hostName: host.name,
      hostStarterId: host.starterId,
      hostDexId: host.visualDexId,
      hostPokeApiSpriteId: host.visualPokeApiSpriteId,
      hostColor: host.visualColor,
      hostIsShiny: host.isShiny,
      playerCount: room.players.length,
      maxPlayers: room.maxPlayers,
      createdAt: room.createdAt,
    });
  }
  list.sort((a, b) => b.createdAt - a.createdAt);
  return list;
}

function broadcastPublicRoomList(): void {
  const roomsList = getPublicRoomList();
  const payload: CoopServerMessage = { type: 'rooms_list', rooms: roomsList };
  for (const client of clients.values()) {
    if (!client.roomCode) {
      sendTo(client, payload);
    }
  }
}

function broadcastToRoom(
  room: ArenaRoom,
  msg: CoopServerMessage,
  excludeClientId?: string
): void {
  for (const player of room.players) {
    if (excludeClientId && player.id === excludeClientId) continue;
    sendTo(player.client, msg);
  }
}

function getInitialPvpRounds(playerCount: number): number {
  return playerCount >= 3 ? PVP_MAX_ROUNDS_3P : PVP_MAX_ROUNDS_2P;
}

function getRequiredPvpRounds(room: ArenaRoom): number {
  const effectiveCount = Math.max(room.pvpInitialPlayerCount, room.players.length);
  return effectiveCount >= 3 ? PVP_MAX_ROUNDS_3P : PVP_MAX_ROUNDS_2P;
}

interface PvpStandingsEvaluation {
  bestWins: number;
  leaderIds: string[];
  isTied: boolean;
  winner: RoomPlayerRecord | null;
}

function evaluatePvpStandings(room: ArenaRoom): PvpStandingsEvaluation {
  if (room.players.length === 0) {
    return { bestWins: 0, leaderIds: [], isTied: true, winner: null };
  }
  if (room.players.length === 1) {
    const sole = room.players[0];
    const wins = room.pvpRoundWins[sole.id] ?? 0;
    return { bestWins: wins, leaderIds: [sole.id], isTied: false, winner: sole };
  }

  let bestWins = -1;
  let leaderIds: string[] = [];
  for (const p of room.players) {
    const w = room.pvpRoundWins[p.id] ?? 0;
    if (w > bestWins) {
      bestWins = w;
      leaderIds = [p.id];
    } else if (w === bestWins) {
      leaderIds.push(p.id);
    }
  }

  const isTied = leaderIds.length !== 1 || bestWins <= 0;
  const winner =
    !isTied && leaderIds.length === 1
      ? room.players.find((p) => p.id === leaderIds[0]) ?? null
      : null;

  return { bestWins: Math.max(0, bestWins), leaderIds, isTied, winner };
}

function clearPlayerDisconnectTimer(player: RoomPlayerRecord): void {
  if (player.disconnectTimeout) {
    clearTimeout(player.disconnectTimeout);
    player.disconnectTimeout = null;
  }
}

function clearRoomUpgradeTimer(room: ArenaRoom): void {
  if (room.upgradeTimeout) {
    clearTimeout(room.upgradeTimeout);
    room.upgradeTimeout = null;
  }
  if (room.pvpRoundTimeout) {
    clearTimeout(room.pvpRoundTimeout);
    room.pvpRoundTimeout = null;
  }
}

function buildRoomSpawns(room: ArenaRoom): CoopSpawnAssignment[] {
  const spawnRadius = room.roomMode === 'pvp' ? 265 : 56;
  const angleOffset = room.roomMode === 'pvp' ? (room.pvpRound - 1) * (Math.PI / 3) : 0;
  return room.players.map((p, idx) => {
    const angle = (idx * Math.PI * 2) / Math.max(1, room.players.length) - Math.PI * 0.5 + angleOffset;
    return {
      playerId: p.id,
      x: Math.round(Math.cos(angle) * spawnRadius),
      y: Math.round(Math.sin(angle) * spawnRadius),
    };
  });
}

function concludePvpMatch(room: ArenaRoom, forceWalkover = false): void {
  if (room.status === 'ended') return;

  // Enforce total round count when 2+ players are still competing to prevent premature match endings
  const minRequiredRounds = getRequiredPvpRounds(room);
  if (!forceWalkover && room.players.length >= 2 && room.pvpRound < minRequiredRounds) {
    return;
  }

  room.status = 'ended';
  room.pvpRoundTransitioning = false;
  clearRoomUpgradeTimer(room);

  const standings = evaluatePvpStandings(room);
  const winnerPlayer = standings.winner;
  broadcastToRoom(room, {
    type: 'pvp_match_over',
    winnerId: winnerPlayer ? winnerPlayer.id : null,
    winnerName: winnerPlayer ? winnerPlayer.name : 'Empate',
    roundWins: { ...room.pvpRoundWins },
    totalRounds: room.pvpRound,
  });
}

function eliminatePvpPlayer(room: ArenaRoom, victimId: string, killerId?: string): void {
  if (room.roomMode !== 'pvp' || room.status !== 'playing' || room.pvpRoundTransitioning) {
    return;
  }
  if (!room.pvpAliveIds.has(victimId)) return;

  room.pvpAliveIds.delete(victimId);
  const victim = room.players.find((p) => p.id === victimId);
  const killer =
    killerId && killerId !== victimId
      ? room.players.find((p) => p.id === killerId)
      : undefined;

  broadcastToRoom(room, {
    type: 'pvp_player_out',
    victimId,
    victimName: victim?.name ?? 'Explorador',
    killerId: killer?.id,
    killerName: killer?.name,
  });

  checkPvpRoundResolution(room);
}

function checkPvpRoundResolution(room: ArenaRoom): void {
  if (room.roomMode !== 'pvp' || room.status !== 'playing' || room.pvpRoundTransitioning) {
    return;
  }

  // Always enforce the minimum round floor (5 rounds for 3-player matches, 3 for 2-player)
  const minRequiredRounds = getRequiredPvpRounds(room);
  if (room.pvpMaxRounds < minRequiredRounds) {
    room.pvpMaxRounds = minRequiredRounds;
  }

  if (room.players.length <= 1) {
    const last = room.players[0];
    if (last) {
      room.pvpRoundWins[last.id] = Math.max(room.pvpRoundWins[last.id] ?? 0, 1);
    }
    concludePvpMatch(room, true);
    return;
  }

  // Sanitize alive set against active room players so ghost IDs never block Round 1 resolution
  const activePlayerIds = new Set(room.players.map((p) => p.id));
  for (const aliveId of Array.from(room.pvpAliveIds)) {
    if (!activePlayerIds.has(aliveId)) {
      room.pvpAliveIds.delete(aliveId);
    }
  }

  if (room.pvpAliveIds.size > 1) return;

  room.pvpRoundTransitioning = true;
  const survivorId = Array.from(room.pvpAliveIds)[0] ?? null;
  const survivor = survivorId ? room.players.find((p) => p.id === survivorId) : undefined;
  if (survivor) {
    room.pvpRoundWins[survivor.id] = (room.pvpRoundWins[survivor.id] ?? 0) + 1;
  }

  // Re-evaluate standings after awarding this round's point
  const standings = evaluatePvpStandings(room);
  let isTiebreakerNext = false;

  // Enforce minimum total rounds AND automatic tiebreaker extension when leaders are tied
  if (room.pvpRound >= room.pvpMaxRounds) {
    if (room.pvpRound < minRequiredRounds) {
      room.pvpMaxRounds = minRequiredRounds;
    } else if (standings.isTied && room.pvpMaxRounds < PVP_ABSOLUTE_MAX_ROUNDS) {
      room.pvpMaxRounds += 1;
      isTiebreakerNext = true;
    }
  }

  const finishedAllRounds =
    room.pvpRound >= room.pvpMaxRounds && room.pvpRound >= minRequiredRounds;
  const nextRoundInSec = finishedAllRounds ? 2.4 : PVP_ROUND_INTERMISSION_MS / 1000;

  broadcastToRoom(room, {
    type: 'pvp_round_end',
    round: room.pvpRound,
    maxRounds: room.pvpMaxRounds,
    winnerId: survivor ? survivor.id : null,
    winnerName: survivor ? survivor.name : 'Empate na Rodada',
    roundWins: { ...room.pvpRoundWins },
    nextRoundInSec,
    isTiebreakerNext,
  });

  if (room.pvpRoundTimeout) {
    clearTimeout(room.pvpRoundTimeout);
  }

  room.pvpRoundTimeout = setTimeout(() => {
    room.pvpRoundTimeout = null;
    if (!rooms.has(room.code) || room.status !== 'playing') return;

    if (room.players.length <= 1) {
      const last = room.players[0];
      if (last) {
        room.pvpRoundWins[last.id] = Math.max(room.pvpRoundWins[last.id] ?? 0, 1);
      }
      concludePvpMatch(room, true);
      return;
    }

    if (finishedAllRounds) {
      concludePvpMatch(room, false);
      return;
    }

    room.pvpRound += 1;
    room.pvpAliveIds = new Set(room.players.map((p) => p.id));
    room.pvpRoundTransitioning = false;
    const spawns = buildRoomSpawns(room);
    broadcastToRoom(room, {
      type: 'pvp_round_start',
      round: room.pvpRound,
      maxRounds: room.pvpMaxRounds,
      roundWins: { ...room.pvpRoundWins },
      spawns,
      isTiebreaker: isTiebreakerNext,
    });
  }, finishedAllRounds ? 2400 : PVP_ROUND_INTERMISSION_MS);
}

function finishWaveUpgradeBarrier(room: ArenaRoom): void {
  clearRoomUpgradeTimer(room);
  const nextWave = room.pendingNextWave ?? room.wave + 1;
  room.wave = nextWave;
  room.pendingNextWave = null;
  room.waitingUpgradePlayerIds.clear();
  broadcastToRoom(room, { type: 'wave_advance', nextWave });
}

function removeClientFromRoom(client: ConnectedClient, notifySelf: boolean): void {
  const code = client.roomCode;
  if (!code) return;
  client.roomCode = null;

  const room = rooms.get(code);
  if (!room) {
    if (notifySelf) sendTo(client, { type: 'room_left' });
    return;
  }

  const prevHostId = room.hostId;
  const leavingPlayer = room.players.find((p) => p.id === client.id);
  if (leavingPlayer) {
    clearPlayerDisconnectTimer(leavingPlayer);
  }
  room.players = room.players.filter((p) => p.id !== client.id);
  room.waitingUpgradePlayerIds.delete(client.id);
  room.pvpAliveIds.delete(client.id);

  if (notifySelf) {
    sendTo(client, { type: 'room_left' });
  }

  if (room.players.length === 0) {
    clearRoomUpgradeTimer(room);
    rooms.delete(code);
    broadcastPublicRoomList();
    return;
  }

  let hostMigrated = false;
  if (room.hostId === prevHostId && !room.players.some((p) => p.id === room.hostId)) {
    room.hostId = room.players[0].id;
    room.players[0].isHost = true;
    room.players[0].ready = true;
    hostMigrated = true;
  }

  const serialized = serializeRoom(room);
  if (hostMigrated) {
    broadcastToRoom(room, {
      type: 'host_changed',
      hostId: room.hostId,
      room: serialized,
    });
  } else {
    broadcastToRoom(room, { type: 'room_updated', room: serialized });
  }

  // If in an active PvP match, check whether remaining survivor wins the round/match
  if (room.roomMode === 'pvp' && room.status === 'playing') {
    checkPvpRoundResolution(room);
  }

  // If the leaving player was the last one holding up a wave upgrade barrier, advance immediately!
  if (
    room.status === 'playing' &&
    room.pendingNextWave !== null &&
    room.waitingUpgradePlayerIds.size === 0
  ) {
    finishWaveUpgradeBarrier(room);
  } else if (room.status === 'playing' && room.pendingNextWave !== null) {
    broadcastToRoom(room, {
      type: 'wave_upgrade_progress',
      waitingPlayerIds: Array.from(room.waitingUpgradePlayerIds),
    });
  }

  broadcastPublicRoomList();
}

function handleUnexpectedDisconnect(client: ConnectedClient): void {
  const code = client.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  if (!room || room.status !== 'playing') {
    removeClientFromRoom(client, false);
    return;
  }

  const player = room.players.find((p) => p.id === client.id);
  if (!player || player.client !== client) {
    return;
  }

  player.disconnected = true;
  clearPlayerDisconnectTimer(player);

  // If every player in the room is now disconnected, clean up promptly after grace window
  player.disconnectTimeout = setTimeout(() => {
    player.disconnectTimeout = null;
    if (!rooms.has(code)) return;
    if (player.disconnected && player.client === client) {
      removeClientFromRoom(client, false);
    }
  }, MATCH_DISCONNECT_GRACE_MS);
}

function handleMessage(client: ConnectedClient, raw: string): void {
  let msg: CoopClientMessage;
  try {
    msg = JSON.parse(raw) as CoopClientMessage;
  } catch {
    return;
  }

  if (!msg || typeof msg.type !== 'string') return;

  switch (msg.type) {
    case 'ping': {
      client.alive = true;
      client.lastSeen = Date.now();
      sendTo(client, { type: 'pong' });
      return;
    }

    case 'rejoin_room': {
      const normalizedCode =
        typeof msg.code === 'string' ? msg.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
      const targetPlayerId = typeof msg.playerId === 'string' ? msg.playerId.trim() : '';
      if (!normalizedCode || !targetPlayerId) return;
      const room = rooms.get(normalizedCode);
      if (!room || room.status === 'ended') {
        sendTo(client, { type: 'room_left' });
        return;
      }
      const existingPlayer = room.players.find((p) => p.id === targetPlayerId);
      if (!existingPlayer) {
        sendTo(client, { type: 'room_left' });
        return;
      }

      // Re-bind the newly connected WebSocket to the existing room player ID
      const oldTempId = client.id;
      if (oldTempId !== targetPlayerId) {
        clients.delete(oldTempId);
        const staleClient = clients.get(targetPlayerId);
        if (staleClient && staleClient !== client) {
          staleClient.roomCode = null;
          try {
            staleClient.ws.terminate();
          } catch {
            // ignore
          }
        }
        client.id = targetPlayerId;
        clients.set(targetPlayerId, client);
      }

      clearPlayerDisconnectTimer(existingPlayer);
      existingPlayer.disconnected = false;
      existingPlayer.client = client;
      client.roomCode = room.code;
      client.alive = true;
      client.lastSeen = Date.now();

      sendTo(client, {
        type: 'room_rejoined',
        room: serializeRoom(room),
        playerId: existingPlayer.id,
        spawns: buildRoomSpawns(room),
        pvpAlive: room.roomMode === 'pvp' ? room.pvpAliveIds.has(existingPlayer.id) : undefined,
        pvpRoundTransitioning: room.roomMode === 'pvp' ? room.pvpRoundTransitioning : undefined,
      });
      broadcastToRoom(room, { type: 'room_updated', room: serializeRoom(room) }, existingPlayer.id);
      return;
    }

    case 'list_rooms': {
      const modeFilter: CoopRoomMode | undefined =
        msg.roomMode === 'pvp' ? 'pvp' : msg.roomMode === 'coop' ? 'coop' : undefined;
      sendTo(client, { type: 'rooms_list', rooms: getPublicRoomList(modeFilter) });
      return;
    }

    case 'create_room': {
      if (client.roomCode) {
        removeClientFromRoom(client, false);
      }
      const roomMode: CoopRoomMode = msg.roomMode === 'pvp' ? 'pvp' : 'coop';
      const maxPlayers: CoopMaxPlayers = msg.maxPlayers === 2 ? 2 : 3;
      const profile = sanitizeProfile(msg.profile);
      const code = generateRoomCode();
      const playerRec: RoomPlayerRecord = {
        ...profile,
        id: client.id,
        isHost: true,
        ready: true,
        client,
      };
      const room: ArenaRoom = {
        code,
        roomMode,
        isPublic: Boolean(msg.isPublic),
        maxPlayers,
        status: 'waiting',
        hostId: client.id,
        players: [playerRec],
        wave: 1,
        waitingUpgradePlayerIds: new Set(),
        upgradeTimeout: null,
        pendingNextWave: null,
        pvpRound: 1,
        pvpMaxRounds: getInitialPvpRounds(maxPlayers),
        pvpInitialPlayerCount: maxPlayers,
        pvpRoundWins: { [client.id]: 0 },
        pvpAliveIds: new Set(),
        pvpRoundTransitioning: false,
        pvpRoundTimeout: null,
        createdAt: Date.now(),
      };
      rooms.set(code, room);
      client.roomCode = code;
      sendTo(client, {
        type: 'room_joined',
        room: serializeRoom(room),
        playerId: client.id,
      });
      broadcastPublicRoomList();
      return;
    }

    case 'join_room': {
      const normalizedCode =
        typeof msg.code === 'string' ? msg.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
      if (!normalizedCode) {
        sendTo(client, { type: 'error', message: 'Digite um código de sala válido.' });
        return;
      }
      const room = rooms.get(normalizedCode);
      if (!room) {
        sendTo(client, { type: 'error', message: `Sala "${normalizedCode}" não encontrada.` });
        return;
      }
      if (room.status !== 'waiting') {
        sendTo(client, { type: 'error', message: 'Essa partida já está em andamento.' });
        return;
      }
      if (room.players.length >= room.maxPlayers) {
        sendTo(client, { type: 'error', message: 'A sala já está cheia.' });
        return;
      }
      if (client.roomCode) {
        removeClientFromRoom(client, false);
      }

      const profile = sanitizeProfile(msg.profile);
      const playerRec: RoomPlayerRecord = {
        ...profile,
        id: client.id,
        isHost: false,
        ready: true,
        client,
      };
      room.players.push(playerRec);
      client.roomCode = room.code;

      const serialized = serializeRoom(room);
      sendTo(client, {
        type: 'room_joined',
        room: serialized,
        playerId: client.id,
      });
      broadcastToRoom(room, { type: 'room_updated', room: serialized }, client.id);
      broadcastPublicRoomList();
      return;
    }

    case 'leave_room': {
      removeClientFromRoom(client, true);
      sendTo(client, { type: 'rooms_list', rooms: getPublicRoomList() });
      return;
    }

    case 'toggle_ready': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'waiting') return;
      const p = room.players.find((pl) => pl.id === client.id);
      if (!p || p.id === room.hostId) return;
      p.ready = !p.ready;
      broadcastToRoom(room, { type: 'room_updated', room: serializeRoom(room) });
      return;
    }

    case 'update_profile': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'waiting') return;
      const p = room.players.find((pl) => pl.id === client.id);
      if (!p) return;
      const profile = sanitizeProfile(msg.profile);
      p.name = profile.name;
      p.starterId = profile.starterId;
      p.visualDexId = profile.visualDexId;
      p.visualPokeApiSpriteId = profile.visualPokeApiSpriteId;
      p.visualColor = profile.visualColor;
      p.visualName = profile.visualName;
      p.isShiny = profile.isShiny;
      broadcastToRoom(room, { type: 'room_updated', room: serializeRoom(room) });
      broadcastPublicRoomList();
      return;
    }

    case 'start_match': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'waiting') return;
      if (room.hostId !== client.id) {
        sendTo(client, { type: 'error', message: 'Apenas o líder da sala pode iniciar.' });
        return;
      }
      if (room.players.length < 2) {
        sendTo(client, {
          type: 'error',
          message:
            room.roomMode === 'pvp'
              ? 'O modo PvP precisa de pelo menos 2 jogadores (2 a 3).'
              : 'A Arena Co-op precisa de pelo menos 2 jogadores (2 a 3).',
        });
        return;
      }
      const unready = room.players.some((p) => p.id !== room.hostId && !p.ready);
      if (unready) {
        sendTo(client, {
          type: 'error',
          message: 'Aguarde todos os jogadores ficarem Prontos.',
        });
        return;
      }

      room.status = 'playing';
      room.wave = 1;
      room.waitingUpgradePlayerIds.clear();
      room.pendingNextWave = null;
      room.pvpRound = 1;
      room.pvpInitialPlayerCount = room.players.length;
      room.pvpMaxRounds = getInitialPvpRounds(room.players.length);
      room.pvpRoundWins = {};
      for (const p of room.players) {
        room.pvpRoundWins[p.id] = 0;
      }
      room.pvpAliveIds = new Set(room.players.map((p) => p.id));
      room.pvpRoundTransitioning = false;
      clearRoomUpgradeTimer(room);

      const spawns = buildRoomSpawns(room);

      broadcastToRoom(room, {
        type: 'match_started',
        room: serializeRoom(room),
        spawns,
      });
      broadcastPublicRoomList();
      return;
    }

    case 'player_state': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'playing') return;
      const rawState = msg.state;
      const safeProjectiles = Array.isArray(rawState.projectiles)
        ? rawState.projectiles.slice(0, 32)
        : undefined;
      const safeSupers = Array.isArray(rawState.activeSupers)
        ? rawState.activeSupers.slice(0, 6)
        : undefined;
      const safeMeteors = Array.isArray(rawState.meteors)
        ? rawState.meteors.slice(0, 8)
        : undefined;
      broadcastToRoom(
        room,
        {
          type: 'player_state',
          state: {
            ...rawState,
            projectiles: safeProjectiles,
            activeSupers: safeSupers,
            meteors: safeMeteors,
            id: client.id,
          },
        },
        client.id
      );

      // Authoritative safety net: if a PvP player reports 0 HP / downed in the active round
      // but their pvp_eliminated message was dropped, reconcile elimination immediately so Round 1 never stalls.
      if (
        room.roomMode === 'pvp' &&
        !room.pvpRoundTransitioning &&
        (rawState.downed === true || (typeof rawState.hp === 'number' && rawState.hp <= 0)) &&
        (typeof rawState.pvpRound !== 'number' || rawState.pvpRound === room.pvpRound) &&
        room.pvpAliveIds.has(client.id)
      ) {
        eliminatePvpPlayer(room, client.id);
      }
      return;
    }

    case 'player_fx': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'playing') return;
      broadcastToRoom(
        room,
        {
          type: 'player_fx',
          fx: {
            ...msg.fx,
            playerId: client.id,
          },
        },
        client.id
      );
      return;
    }

    case 'client_hit': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'playing') return;
      const host = room.players.find((p) => p.id === room.hostId);
      if (host && host.id !== client.id) {
        sendTo(host.client, {
          type: 'client_hit',
          fromPlayerId: client.id,
          hit: msg.hit,
        });
      }
      return;
    }

    case 'world_snapshot': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'playing' || room.hostId !== client.id) return;
      room.wave = msg.snapshot.wave;
      broadcastToRoom(
        room,
        {
          type: 'world_snapshot',
          snapshot: msg.snapshot,
        },
        client.id
      );
      return;
    }

    case 'wave_cleared': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'playing' || room.hostId !== client.id) return;
      if (room.pendingNextWave === msg.nextWave) return;

      room.pendingNextWave = msg.nextWave;
      room.waitingUpgradePlayerIds = new Set(room.players.map((p) => p.id));
      clearRoomUpgradeTimer(room);
      room.upgradeTimeout = setTimeout(() => {
        if (rooms.has(room.code) && room.status === 'playing' && room.pendingNextWave !== null) {
          finishWaveUpgradeBarrier(room);
        }
      }, UPGRADE_WAIT_TIMEOUT_MS);

      broadcastToRoom(room, {
        type: 'wave_upgrade_open',
        completedWave: msg.completedWave,
        nextWave: msg.nextWave,
        isBossWaveCleared: msg.isBossWaveCleared,
        waitingPlayerIds: Array.from(room.waitingUpgradePlayerIds),
      });
      return;
    }

    case 'wave_upgrade_done': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'playing' || room.pendingNextWave === null) return;
      room.waitingUpgradePlayerIds.delete(client.id);
      if (room.waitingUpgradePlayerIds.size === 0) {
        finishWaveUpgradeBarrier(room);
      } else {
        broadcastToRoom(room, {
          type: 'wave_upgrade_progress',
          waitingPlayerIds: Array.from(room.waitingUpgradePlayerIds),
        });
      }
      return;
    }

    case 'revive_ally': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'playing') return;
      const reviver = room.players.find((p) => p.id === client.id);
      if (!reviver || typeof msg.targetId !== 'string') return;
      broadcastToRoom(room, {
        type: 'ally_revived',
        targetId: msg.targetId,
        byName: reviver.name,
      });
      return;
    }

    case 'match_over': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.status !== 'playing') return;
      if (room.hostId !== client.id && room.players.length > 1) return;
      room.status = 'ended';
      clearRoomUpgradeTimer(room);
      broadcastToRoom(room, {
        type: 'match_over',
        reason: msg.reason === 'victory' ? 'victory' : 'defeat',
      });
      return;
    }

    case 'pvp_hit': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.roomMode !== 'pvp' || room.status !== 'playing' || room.pvpRoundTransitioning) {
        return;
      }
      if (typeof msg.hit?.pvpRound === 'number' && msg.hit.pvpRound !== room.pvpRound) {
        return;
      }
      if (!room.pvpAliveIds.has(client.id)) return;
      const target = room.players.find((p) => p.id === msg.hit?.targetId);
      if (!target || target.id === client.id || !room.pvpAliveIds.has(target.id)) return;
      const safeDamage = Math.max(1, Math.min(260, Math.round(Number(msg.hit.damage) || 0)));
      sendTo(target.client, {
        type: 'pvp_hit',
        fromPlayerId: client.id,
        hit: {
          ...msg.hit,
          damage: safeDamage,
          pvpRound: room.pvpRound,
        },
      });
      return;
    }

    case 'pvp_proj': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.roomMode !== 'pvp' || room.status !== 'playing') return;
      if (!room.pvpAliveIds.has(client.id)) return;
      broadcastToRoom(
        room,
        {
          type: 'pvp_proj',
          proj: {
            ...msg.proj,
            fromPlayerId: client.id,
          },
        },
        client.id
      );
      return;
    }

    case 'pvp_eliminated': {
      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room || room.roomMode !== 'pvp' || room.status !== 'playing' || room.pvpRoundTransitioning) {
        return;
      }
      if (typeof msg.round === 'number' && msg.round !== room.pvpRound) {
        return;
      }
      eliminatePvpPlayer(room, client.id, msg.killerId);
      return;
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size, connectedPlayers: clients.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  wss.on('connection', (ws) => {
    const id = nextClientId();
    const client: ConnectedClient = {
      id,
      ws,
      roomCode: null,
      alive: true,
      lastSeen: Date.now(),
    };
    clients.set(id, client);

    sendTo(client, { type: 'welcome', playerId: id });
    sendTo(client, { type: 'rooms_list', rooms: getPublicRoomList() });

    ws.on('pong', () => {
      client.alive = true;
      client.lastSeen = Date.now();
    });

    ws.on('message', (data) => {
      client.alive = true;
      client.lastSeen = Date.now();
      const text = typeof data === 'string' ? data : data.toString('utf8');
      if (text.length > 64_000) return;
      handleMessage(client, text);
    });

    ws.on('close', () => {
      handleUnexpectedDisconnect(client);
      if (clients.get(client.id) === client) {
        clients.delete(client.id);
      }
    });

    ws.on('error', () => {
      handleUnexpectedDisconnect(client);
      if (clients.get(client.id) === client) {
        clients.delete(client.id);
      }
    });
  });

  // Only upgrade /ws/arena so Vite HMR or other upgrade paths are never intercepted
  server.on('upgrade', (req, socket, head) => {
    const reqUrl = req.url ?? '';
    const pathname = reqUrl.split('?')[0];
    if (pathname === '/ws/arena') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  // Periodic WebSocket heartbeat cleanup (only disconnects genuinely silent clients)
  const heartbeatInterval = setInterval(() => {
    const now = Date.now();
    for (const client of Array.from(clients.values())) {
      if (now - client.lastSeen > CLIENT_SILENCE_TIMEOUT_MS) {
        try {
          client.ws.terminate();
        } catch {
          // ignore
        }
        handleUnexpectedDisconnect(client);
        if (clients.get(client.id) === client) {
          clients.delete(client.id);
        }
        continue;
      }
      client.alive = false;
      try {
        if (client.ws.readyState === WebSocket.OPEN) {
          client.ws.ping();
        }
      } catch {
        try {
          client.ws.terminate();
        } catch {
          // ignore
        }
      }
    }
  }, 15000);

  server.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('index.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('registerSW.js') ||
            filePath.endsWith('manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/ws/')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Masmorra de Ondas] Servidor HTTP + WebSocket Co-op rodando na porta ${PORT}`);
  });
}

void startServer();
