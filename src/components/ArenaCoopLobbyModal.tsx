import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Play,
  RefreshCw,
  ShieldAlert,
  Swords,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { arenaCoopClient, type CoopConnectionStatus } from '../game/coopClient';
import type {
  CoopMaxPlayers,
  CoopPlayerProfile,
  CoopPublicRoomSummary,
  CoopRoomMode,
  CoopRoomState,
  CoopSpawnAssignment,
} from '../game/coopTypes';
import { soundEngine } from '../game/audio';
import { getPvpMaxAmmo } from '../game/engine';
import { useI18n } from '../game/i18n';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { PokemonPortrait } from './PokemonPortrait';

interface ArenaCoopLobbyModalProps {
  open: boolean;
  lobbyMode: CoopRoomMode;
  profile: CoopPlayerProfile;
  onUpdateDisplayName: (nextName: string) => void;
  onMatchStart: (
    room: CoopRoomState,
    localPlayerId: string,
    spawns: CoopSpawnAssignment[]
  ) => void;
  onClose: () => void;
}

export function ArenaCoopLobbyModal({
  open,
  lobbyMode,
  profile,
  onUpdateDisplayName,
  onMatchStart,
  onClose,
}: ArenaCoopLobbyModalProps) {
  const { t } = useI18n();
  const isOnline = useOnlineStatus();
  const isPvp = lobbyMode === 'pvp';
  const [connStatus, setConnStatus] = useState<CoopConnectionStatus>(
    arenaCoopClient.getStatus()
  );
  const [playerId, setPlayerId] = useState<string | null>(arenaCoopClient.playerId);
  const [publicRooms, setPublicRooms] = useState<CoopPublicRoomSummary[]>([]);
  const [room, setRoom] = useState<CoopRoomState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [createPublic, setCreatePublic] = useState(true);
  const [createMaxPlayers, setCreateMaxPlayers] = useState<CoopMaxPlayers>(3);
  const [codeInput, setCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);

  useEffect(() => {
    setNameDraft(profile.name);
  }, [profile.name]);

  useEffect(() => {
    if (!open || !isOnline) {
      setRoom(null);
      setErrorMsg(null);
      return;
    }

    arenaCoopClient.connect();
    const unsubStatus = arenaCoopClient.onStatus((next) => {
      setConnStatus(next);
      if (next === 'connected') {
        arenaCoopClient.requestRoomList(lobbyMode);
      }
    });

    const unsubMsg = arenaCoopClient.onMessage((msg) => {
      switch (msg.type) {
        case 'welcome':
          setPlayerId(msg.playerId);
          break;
        case 'rooms_list':
          setPublicRooms(msg.rooms.filter((r) => (r.roomMode ?? 'coop') === lobbyMode));
          break;
        case 'room_joined':
        case 'room_rejoined':
          soundEngine.playUi('shop_equip');
          setErrorMsg(null);
          setPlayerId(msg.playerId);
          setRoom(msg.room);
          break;
        case 'room_updated':
        case 'host_changed':
          setRoom(msg.room);
          break;
        case 'room_left':
          setRoom(null);
          setErrorMsg(null);
          break;
        case 'error':
          soundEngine.playUi('error_denied');
          setErrorMsg(msg.message);
          break;
        case 'match_started': {
          const myId = arenaCoopClient.playerId;
          setRoom(null);
          if (myId) {
            onMatchStart(msg.room, myId, msg.spawns);
          }
          break;
        }
      }
    });

    arenaCoopClient.requestRoomList(lobbyMode);

    return () => {
      unsubStatus();
      unsubMsg();
    };
  }, [open, isOnline, lobbyMode, onMatchStart]);

  // Keep waiting room profile synced if user updates display name
  useEffect(() => {
    if (open && room && room.status === 'waiting') {
      arenaCoopClient.updateProfile(profile);
    }
  }, [open, room?.code, room?.status, profile]);

  if (!open) return null;

  const isHost = Boolean(room && playerId && room.hostId === playerId);
  const myPlayer = room?.players.find((p) => p.id === playerId) ?? null;
  const allGuestsReady = room
    ? room.players.every((p) => p.id === room.hostId || p.ready)
    : false;
  const canStartMatch = Boolean(
    room && isHost && room.players.length >= 2 && allGuestsReady
  );

  const commitName = () => {
    const cleaned = nameDraft.trim().slice(0, 24);
    if (cleaned && cleaned !== profile.name) {
      onUpdateDisplayName(cleaned);
    }
  };

  const handleCreateRoom = () => {
    commitName();
    setErrorMsg(null);
    soundEngine.playUi('button_click');
    arenaCoopClient.createRoom(
      createPublic,
      createMaxPlayers,
      {
        ...profile,
        name: nameDraft.trim().slice(0, 24) || profile.name,
      },
      lobbyMode
    );
  };

  const handleJoinByCode = () => {
    const cleaned = codeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleaned) {
      setErrorMsg('Digite o código da sala para entrar.');
      soundEngine.playUi('error_denied');
      return;
    }
    commitName();
    setErrorMsg(null);
    soundEngine.playUi('button_click');
    arenaCoopClient.joinRoom(cleaned, {
      ...profile,
      name: nameDraft.trim().slice(0, 24) || profile.name,
    });
  };

  const handleJoinPublic = (code: string) => {
    commitName();
    setErrorMsg(null);
    soundEngine.playUi('button_click');
    arenaCoopClient.joinRoom(code, {
      ...profile,
      name: nameDraft.trim().slice(0, 24) || profile.name,
    });
  };

  const handleLeaveRoom = () => {
    soundEngine.playUi('modal_close');
    arenaCoopClient.leaveRoom();
    setRoom(null);
  };

  const handleCloseModal = () => {
    if (room && room.status === 'waiting') {
      arenaCoopClient.leaveRoom();
      setRoom(null);
    }
    soundEngine.playUi('modal_close');
    onClose();
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      soundEngine.playUi('shop_equip');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback: select code manually
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Lobby da Arena Co-op"
    >
      <div
        className={`w-full max-w-2xl max-h-[92dvh] bg-[#0F1D20] border rounded-2xl shadow-2xl flex flex-col overflow-hidden ${
          isPvp ? 'border-rose-400/35' : 'border-emerald-400/30'
        }`}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#0B1518] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                isPvp
                  ? 'bg-rose-500/15 border-rose-400/40'
                  : 'bg-emerald-500/15 border-emerald-400/35'
              }`}
            >
              {isPvp ? (
                <Swords className="w-5 h-5 text-rose-300" aria-hidden="true" />
              ) : (
                <Users className="w-5 h-5 text-emerald-300" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-slate-50 leading-tight truncate">
                {isPvp
                  ? 'Modo PvP · Arena Aberta (3 ou 5 Rodadas)'
                  : 'Arena Co-op (2 a 3 Jogadores)'}
              </h2>
              <p
                className={`text-[11px] font-medium truncate ${
                  isPvp ? 'text-rose-300/95' : 'text-emerald-300/90'
                }`}
              >
                {isPvp
                  ? 'Salas Públicas & Privadas · Local aberto · Duelos equilibrados'
                  : 'Salas Públicas & Privadas · Chefes/Mega Chefes 2× HP · Ondas Reforçadas'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseModal}
            aria-label={isPvp ? 'Fechar lobby PvP' : 'Fechar lobby co-op'}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto panel-scroll p-4 sm:p-5 space-y-4">
          {!isOnline ? (
            <div className="py-8 px-4 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mx-auto">
                <WifiOff className="w-6 h-6 text-amber-300" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-bold text-slate-100">
                {t('Requer internet para salas online (Co-op / PvP)')}
              </h3>
              <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
                {t('Sem internet · Modos solo funcionam normalmente')}
              </p>
              <button
                type="button"
                onClick={handleCloseModal}
                className="min-h-[42px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0B1416] text-xs font-display font-bold"
              >
                {t('Fechar')}
              </button>
            </div>
          ) : (
            <>
          {connStatus !== 'connected' && (
            <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/12 border border-amber-400/35 text-xs text-amber-200 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              <span>
                {connStatus === 'connecting'
                  ? 'Conectando ao servidor da Arena Co-op...'
                  : 'Reconectando ao servidor multiplayer...'}
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-300" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-rose-200/80 hover:text-white shrink-0"
                aria-label="Fechar aviso"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!room ? (
            <>
              {/* Current Explorer Identity Strip */}
              <div className="p-3 rounded-xl bg-[#132428] border border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PokemonPortrait
                    dexId={profile.visualDexId}
                    pokeApiSpriteId={profile.visualPokeApiSpriteId}
                    name={profile.visualName}
                    fallbackColor={profile.visualColor}
                    emotion="Determined"
                    isShiny={profile.isShiny}
                    size="sm"
                    className="w-10 h-10"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">
                      {isPvp ? 'Seu Lutador PvP' : 'Seu Explorador'}
                    </p>
                    <p className="font-display font-bold text-sm text-slate-100 truncate">
                      {profile.visualName}
                      {profile.isShiny ? ' ★' : ''}
                      {isPvp && (
                        <span className="ml-1.5 text-[11px] font-mono-tabular text-amber-300">
                          · {getPvpMaxAmmo(profile.starterId)}{' '}
                          {getPvpMaxAmmo(profile.starterId) === 1 ? 'munição' : 'munições'}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[170px]">
                  <label htmlFor="coop-player-name" className="text-[11px] text-slate-400 shrink-0">
                    Apelido:
                  </label>
                  <input
                    id="coop-player-name"
                    type="text"
                    maxLength={24}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onBlur={commitName}
                    placeholder="Explorador"
                    className="w-full sm:w-40 px-2.5 py-1.5 rounded-lg bg-[#0B1518] border border-white/15 text-xs text-slate-100 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Create Room & Join by Code Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Create Room Card */}
                <div className="p-3.5 rounded-xl bg-[#132428] border border-emerald-400/25 flex flex-col justify-between gap-3">
                  <div className="space-y-3">
                    <h3 className="font-display font-bold text-sm text-emerald-300 flex items-center gap-1.5">
                      <Crown className="w-4 h-4" />
                      <span>Criar Nova Sala</span>
                    </h3>

                    {/* Public vs Private Toggle */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUi('filter_select');
                          setCreatePublic(true);
                        }}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          createPublic
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-[#0C171A] border-white/10 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Pública</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUi('filter_select');
                          setCreatePublic(false);
                        }}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          !createPublic
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-[#0C171A] border-white/10 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Privada</span>
                      </button>
                    </div>

                    {/* Max Players 2 vs 3 */}
                    <div>
                      <span className="text-[11px] text-slate-400 block mb-1.5">
                        Limite de Jogadores
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {([2, 3] as CoopMaxPlayers[]).map((count) => (
                          <button
                            key={count}
                            type="button"
                            onClick={() => {
                              soundEngine.playUi('filter_select');
                              setCreateMaxPlayers(count);
                            }}
                            className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-mono-tabular font-semibold transition-colors ${
                              createMaxPlayers === count
                                ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                : 'bg-[#0C171A] border-white/10 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {count} Jogadores
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={connStatus !== 'connected'}
                    onClick={handleCreateRoom}
                    className="w-full min-h-[42px] px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 text-[#091416] font-display font-bold text-sm transition-colors"
                  >
                    Criar Sala {createPublic ? 'Pública' : 'Privada'}
                  </button>
                </div>

                {/* Join by Code Card */}
                <div className="p-3.5 rounded-xl bg-[#132428] border border-white/12 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <h3 className="font-display font-bold text-sm text-amber-300 flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4" />
                      <span>Entrar por Código</span>
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Recebeu o código de um amigo? Digite abaixo para entrar em salas privadas ou públicas.
                    </p>
                    <input
                      type="text"
                      maxLength={8}
                      value={codeInput}
                      onChange={(e) =>
                        setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleJoinByCode();
                      }}
                      placeholder="EX: A7K9M2"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B1518] border border-white/15 text-center font-mono-tabular text-base font-bold tracking-[0.22em] text-amber-200 placeholder:text-slate-500 placeholder:tracking-normal focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={connStatus !== 'connected' || codeInput.trim().length < 4}
                    onClick={handleJoinByCode}
                    className="w-full min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-[#091416] font-display font-bold text-sm transition-colors"
                  >
                    Entrar na Sala
                  </button>
                </div>
              </div>

              {/* Public Rooms List */}
              <div className="p-3.5 rounded-xl bg-[#111F23] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-slate-100 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-emerald-300" />
                    <span>Salas Públicas Abertas ({publicRooms.length})</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUi('button_click');
                      arenaCoopClient.requestRoomList(lobbyMode);
                    }}
                    className="min-h-[32px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-300 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Atualizar</span>
                  </button>
                </div>

                {publicRooms.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    Nenhuma sala pública aguardando jogadores no momento. Crie uma sala pública ou convide amigos com um código!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {publicRooms.map((pr) => (
                      <div
                        key={pr.code}
                        className="p-2.5 rounded-xl bg-[#16292E] border border-white/10 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PokemonPortrait
                            dexId={pr.hostDexId}
                            pokeApiSpriteId={pr.hostPokeApiSpriteId}
                            name={pr.hostName}
                            fallbackColor={pr.hostColor}
                            emotion="Determined"
                            isShiny={pr.hostIsShiny}
                            size="sm"
                            className="w-9 h-9"
                          />
                          <div className="min-w-0">
                            <p className="font-display font-bold text-xs sm:text-sm text-slate-100 truncate">
                              Sala de {pr.hostName}
                            </p>
                            <p className="text-[11px] font-mono-tabular text-slate-300">
                              Código <span className="text-amber-300 font-bold">{pr.code}</span> ·{' '}
                              <span className="text-emerald-300 font-semibold">
                                {pr.playerCount}/{pr.maxPlayers} jogadores
                              </span>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleJoinPublic(pr.code)}
                          className="min-h-[36px] px-3.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#091416] font-display font-bold text-xs shrink-0 transition-colors"
                        >
                          Entrar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Waiting Room View */
            <div className="space-y-4">
              {/* Room Code & Visibility Banner */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-[#12262A] via-[#152B28] to-[#132428] border border-emerald-400/35 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-300">
                      Código da Sala
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border inline-flex items-center gap-1 ${
                        room.isPublic
                          ? 'bg-emerald-500/18 text-emerald-200 border-emerald-400/40'
                          : 'bg-amber-500/18 text-amber-200 border-amber-400/40'
                      }`}
                    >
                      {room.isPublic ? (
                        <>
                          <Globe className="w-3 h-3" /> Pública
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" /> Privada
                        </>
                      )}
                    </span>
                  </div>
                  <p className="font-mono-tabular text-2xl sm:text-3xl font-extrabold tracking-[0.2em] text-amber-300 mt-1">
                    {room.code}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void handleCopyCode();
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#0B1518] hover:bg-[#192F34] border border-white/15 text-xs font-semibold text-slate-100 inline-flex items-center gap-2 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-300" />
                      <span className="text-emerald-300">Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-amber-300" />
                      <span>Copiar Código</span>
                    </>
                  )}
                </button>
              </div>

              {/* Rules Summary */}
              {room.roomMode === 'pvp' ? (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-[#132428] border border-rose-400/25">
                    <p className="font-mono-tabular text-sm font-bold text-rose-300">
                      {room.players.length >= 3 ? '5 Rodadas' : '3 Rodadas'}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {room.players.length >= 3 ? '3J + Desempate' : '2J + Desempate'}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#132428] border border-amber-400/25">
                    <p className="font-mono-tabular text-sm font-bold text-amber-300">
                      Local Aberto
                    </p>
                    <p className="text-[11px] text-slate-400">Arena Livre</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#132428] border border-white/10">
                    <p className="font-mono-tabular text-sm font-bold text-emerald-300">
                      {room.players.length}/{room.maxPlayers}
                    </p>
                    <p className="text-[11px] text-slate-400">Equilibrado</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-[#132428] border border-white/10">
                    <p className="font-mono-tabular text-sm font-bold text-emerald-300">
                      {room.players.length}/{room.maxPlayers}
                    </p>
                    <p className="text-[11px] text-slate-400">Jogadores</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#132428] border border-white/10">
                    <p className="font-mono-tabular text-sm font-bold text-amber-300">2× HP</p>
                    <p className="text-[11px] text-slate-400">Chefes & Megas</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#132428] border border-white/10">
                    <p className="font-mono-tabular text-sm font-bold text-sky-300">
                      +{room.maxPlayers === 3 ? '95%' : '55%'}
                    </p>
                    <p className="text-[11px] text-slate-400">Inimigos/Onda</p>
                  </div>
                </div>
              )}

              {/* Player Slots */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {Array.from({ length: room.maxPlayers }).map((_, idx) => {
                  const p = room.players[idx];
                  if (!p) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="p-3.5 rounded-xl border border-dashed border-white/15 bg-[#0C1619]/60 flex flex-col items-center justify-center min-h-[118px] text-center gap-1.5"
                      >
                        <Users className="w-5 h-5 text-slate-500" />
                        <span className="text-xs font-medium text-slate-400">
                          Vaga {idx + 1}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Aguardando explorador...
                        </span>
                      </div>
                    );
                  }
                  const isMe = p.id === playerId;
                  return (
                    <div
                      key={p.id}
                      className={`p-3.5 rounded-xl border flex flex-col items-center text-center gap-1.5 ${
                        isMe
                          ? 'bg-[#173035] border-emerald-400/55'
                          : 'bg-[#132428] border-white/12'
                      }`}
                    >
                      <PokemonPortrait
                        dexId={p.visualDexId}
                        pokeApiSpriteId={p.visualPokeApiSpriteId}
                        name={p.visualName}
                        fallbackColor={p.visualColor}
                        emotion="Determined"
                        isShiny={p.isShiny}
                        size="md"
                      />
                      <div className="w-full min-w-0">
                        <p className="font-display font-bold text-xs sm:text-sm text-slate-100 truncate">
                          {p.name}
                          {isMe ? ' (Você)' : ''}
                        </p>
                        <p className="text-[11px] text-slate-300 truncate">
                          {p.visualName}
                          {p.isShiny ? ' ★' : ''}
                        </p>
                        {room.roomMode === 'pvp' && (
                          <p className="text-[10px] font-mono-tabular text-amber-300 font-semibold">
                            {getPvpMaxAmmo(p.starterId)}{' '}
                            {getPvpMaxAmmo(p.starterId) === 1 ? 'munição' : 'munições'}
                          </p>
                        )}
                      </div>
                      <span
                        className={`mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${
                          p.isHost
                            ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                            : p.ready
                              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                              : 'bg-slate-700/60 text-slate-300 border border-white/10'
                        }`}
                      >
                        {p.isHost ? 'Líder' : p.ready ? 'Pronto' : 'Preparando'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Room Action Bar */}
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handleLeaveRoom}
                  className="min-h-[44px] px-4 rounded-xl bg-[#16272B] hover:bg-[#1F353A] border border-white/12 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4 text-rose-300" />
                  <span>Sair da Sala</span>
                </button>

                {isHost ? (
                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 flex-1 justify-end">
                    {room.players.length < 2 && (
                      <span className="text-xs text-amber-300">
                        Aguardando pelo menos 2 jogadores...
                      </span>
                    )}
                    {room.players.length >= 2 && !allGuestsReady && (
                      <span className="text-xs text-amber-300">
                        Aguardando aliados clicarem em Pronto...
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={!canStartMatch}
                      onClick={() => {
                        soundEngine.playUi('expedition_start');
                        arenaCoopClient.startMatch();
                      }}
                      className={`min-h-[46px] px-5 rounded-xl disabled:opacity-45 text-[#091416] font-display font-bold text-sm inline-flex items-center gap-2 shadow-lg transition-colors ${
                        room.roomMode === 'pvp'
                          ? 'bg-rose-400 hover:bg-rose-300'
                          : 'bg-emerald-400 hover:bg-emerald-300'
                      }`}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>
                        {room.roomMode === 'pvp'
                          ? `Iniciar PvP (${room.players.length >= 3 ? 5 : 3} Rodadas)`
                          : 'Iniciar Arena Co-op'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs text-slate-300 hidden sm:inline">
                      Aguardando o líder iniciar...
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUi('button_click');
                        arenaCoopClient.toggleReady();
                      }}
                      className={`min-h-[44px] px-5 rounded-xl font-display font-bold text-sm transition-colors ${
                        myPlayer?.ready
                          ? 'bg-emerald-500/25 border border-emerald-400 text-emerald-200 hover:bg-emerald-500/35'
                          : 'bg-amber-400 hover:bg-amber-300 text-[#091416]'
                      }`}
                    >
                      {myPlayer?.ready ? 'Pronto ✓' : 'Marcar Pronto'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
