import type {
  CoopClientHitPayload,
  CoopClientMessage,
  CoopMaxPlayers,
  CoopPlayerFxPayload,
  CoopPlayerProfile,
  CoopPlayerSyncState,
  CoopRoomMode,
  CoopServerMessage,
  CoopWorldSnapshot,
  PvpHitPayload,
  PvpProjPayload,
} from './coopTypes';

export type CoopConnectionStatus = 'disconnected' | 'connecting' | 'connected';

type MessageListener = (msg: CoopServerMessage) => void;
type StatusListener = (status: CoopConnectionStatus) => void;

class ArenaCoopClient {
  private ws: WebSocket | null = null;
  private status: CoopConnectionStatus = 'disconnected';
  private messageListeners = new Set<MessageListener>();
  private statusListeners = new Set<StatusListener>();
  private reconnectTimer: number | null = null;
  private keepaliveTimer: number | null = null;
  private shouldReconnect = false;
  private pendingQueue: CoopClientMessage[] = [];
  private activeRoomCode: string | null = null;
  private sessionPlayerId: string | null = null;
  public playerId: string | null = null;

  public getStatus(): CoopConnectionStatus {
    return this.status;
  }

  private setStatus(next: CoopConnectionStatus): void {
    if (this.status === next) return;
    this.status = next;
    for (const fn of this.statusListeners) fn(next);
  }

  public onMessage(listener: MessageListener): () => void {
    this.messageListeners.add(listener);
    return () => {
      this.messageListeners.delete(listener);
    };
  }

  public onStatus(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  public connect(): void {
    this.shouldReconnect = true;
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws/arena`;
    this.setStatus('connecting');

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        if (this.ws !== ws) return;
        this.setStatus('connected');
        this.startKeepalive();
        if (this.activeRoomCode && this.sessionPlayerId) {
          ws.send(
            JSON.stringify({
              type: 'rejoin_room',
              code: this.activeRoomCode,
              playerId: this.sessionPlayerId,
            } satisfies CoopClientMessage)
          );
        }
        while (this.pendingQueue.length > 0 && ws.readyState === WebSocket.OPEN) {
          const queued = this.pendingQueue.shift();
          if (queued) ws.send(JSON.stringify(queued));
        }
      };

      ws.onmessage = (ev) => {
        if (this.ws !== ws || typeof ev.data !== 'string') return;
        let msg: CoopServerMessage;
        try {
          msg = JSON.parse(ev.data) as CoopServerMessage;
        } catch {
          return;
        }
        if (msg.type === 'pong') return;
        if (msg.type === 'welcome') {
          if (!this.activeRoomCode || !this.sessionPlayerId) {
            this.playerId = msg.playerId;
          }
        } else if (msg.type === 'room_joined') {
          this.playerId = msg.playerId;
          this.sessionPlayerId = msg.playerId;
          this.activeRoomCode = msg.room.code;
        } else if (msg.type === 'room_rejoined') {
          this.playerId = msg.playerId;
          this.sessionPlayerId = msg.playerId;
          this.activeRoomCode = msg.room.code;
        } else if (msg.type === 'match_started') {
          this.activeRoomCode = msg.room.code;
          if (this.playerId) this.sessionPlayerId = this.playerId;
        } else if (
          msg.type === 'room_left' ||
          msg.type === 'pvp_match_over' ||
          msg.type === 'match_over'
        ) {
          this.activeRoomCode = null;
          this.sessionPlayerId = null;
        }
        for (const fn of this.messageListeners) {
          fn(msg);
        }
      };

      ws.onclose = () => {
        if (this.ws !== ws) return;
        this.stopKeepalive();
        this.ws = null;
        this.setStatus('disconnected');
        if (this.shouldReconnect) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.connect();
          }, 900);
        }
      };

      ws.onerror = () => {
        // onclose handles cleanup and reconnect
      };
    } catch {
      this.setStatus('disconnected');
    }
  }

  private startKeepalive(): void {
    this.stopKeepalive();
    this.keepaliveTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' } satisfies CoopClientMessage));
      }
    }, 10000);
  }

  private stopKeepalive(): void {
    if (this.keepaliveTimer !== null) {
      window.clearInterval(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
  }

  public clearActiveRoom(): void {
    this.activeRoomCode = null;
    this.sessionPlayerId = null;
  }

  public disconnect(): void {
    this.shouldReconnect = false;
    this.activeRoomCode = null;
    this.sessionPlayerId = null;
    this.pendingQueue.length = 0;
    this.stopKeepalive();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.playerId = null;
    this.setStatus('disconnected');
  }

  public send(msg: CoopClientMessage, queueIfClosed = false): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else if (queueIfClosed) {
      this.pendingQueue.push(msg);
      this.connect();
    }
  }

  public requestRoomList(roomMode?: CoopRoomMode): void {
    this.send({ type: 'list_rooms', roomMode }, true);
  }

  public createRoom(
    isPublic: boolean,
    maxPlayers: CoopMaxPlayers,
    profile: CoopPlayerProfile,
    roomMode: CoopRoomMode = 'coop'
  ): void {
    this.send({ type: 'create_room', roomMode, isPublic, maxPlayers, profile }, true);
  }

  public joinRoom(code: string, profile: CoopPlayerProfile): void {
    this.send({ type: 'join_room', code, profile }, true);
  }

  public leaveRoom(): void {
    this.activeRoomCode = null;
    this.sessionPlayerId = null;
    this.send({ type: 'leave_room' });
  }

  public toggleReady(): void {
    this.send({ type: 'toggle_ready' });
  }

  public updateProfile(profile: CoopPlayerProfile): void {
    this.send({ type: 'update_profile', profile });
  }

  public startMatch(): void {
    this.send({ type: 'start_match' });
  }

  public sendPlayerState(state: Omit<CoopPlayerSyncState, 'id'>): void {
    this.send({ type: 'player_state', state });
  }

  public sendPlayerFx(fx: Omit<CoopPlayerFxPayload, 'playerId'>): void {
    this.send({ type: 'player_fx', fx });
  }

  public sendClientHit(hit: CoopClientHitPayload): void {
    this.send({ type: 'client_hit', hit });
  }

  public sendWorldSnapshot(snapshot: CoopWorldSnapshot): void {
    this.send({ type: 'world_snapshot', snapshot });
  }

  public sendWaveCleared(
    completedWave: number,
    nextWave: number,
    isBossWaveCleared: boolean
  ): void {
    this.send({ type: 'wave_cleared', completedWave, nextWave, isBossWaveCleared });
  }

  public sendWaveUpgradeDone(): void {
    this.send({ type: 'wave_upgrade_done' });
  }

  public sendReviveAlly(targetId: string): void {
    this.send({ type: 'revive_ally', targetId });
  }

  public sendMatchOver(reason: 'defeat' | 'victory'): void {
    this.send({ type: 'match_over', reason });
  }

  public sendPvpHit(hit: PvpHitPayload): void {
    this.send({ type: 'pvp_hit', hit });
  }

  public sendPvpProj(proj: Omit<PvpProjPayload, 'fromPlayerId'>): void {
    this.send({ type: 'pvp_proj', proj });
  }

  public sendPvpEliminated(killerId?: string, round?: number): void {
    this.send({ type: 'pvp_eliminated', killerId, round }, true);
  }
}

export const arenaCoopClient = new ArenaCoopClient();
