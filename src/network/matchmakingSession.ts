import type { Socket } from 'socket.io-client';

export interface MatchFoundPayload {
  matchId: string;
  room: string;
  seed: string;
  isPlayer1: boolean;
  startsAt: number;
  serverNow?: number;
  startDelayMs?: number;
  opponentData: {
    username?: string;
    characterId: string;
    bulletCode?: string;
    bulletCodes?: string[];
  };
}

export interface ConnectErrorPayload {
  message?: string;
}

export interface MatchmakingErrorPayload {
  error?: string;
}

interface MatchmakingSessionOptions {
  socket: Pick<Socket, 'connected' | 'connect' | 'disconnect' | 'emit' | 'on' | 'off'>;
  playerData: unknown;
  onMatchFound: (payload: MatchFoundPayload) => void;
  onConnectError: (error: ConnectErrorPayload) => void;
  onMatchmakingError: (payload: MatchmakingErrorPayload) => void;
}

export interface MatchmakingSession {
  start: () => void;
  cancel: () => void;
  dispose: () => void;
}

type MatchmakingSessionState = 'idle' | 'searching' | 'matched' | 'cancelled' | 'disposed';

const MAX_START_DELAY_MS = 60_000;

/** Converts server wall-clock timing to this device's clock without assuming clock sync. */
export function localizeMatchStart(
  payload: Pick<MatchFoundPayload, 'startsAt' | 'serverNow' | 'startDelayMs'>,
  localNow = Date.now(),
): number {
  let delay = Number(payload.startDelayMs);
  if (!Number.isFinite(delay)) {
    const startsAt = Number(payload.startsAt);
    const serverNow = Number(payload.serverNow);
    delay = Number.isFinite(startsAt) && Number.isFinite(serverNow)
      ? startsAt - serverNow
      : 0;
  }
  return localNow + Math.max(0, Math.min(MAX_START_DELAY_MS, delay));
}

export function createMatchmakingSession({
  socket,
  playerData,
  onMatchFound,
  onConnectError,
  onMatchmakingError,
}: MatchmakingSessionOptions): MatchmakingSession {
  let state: MatchmakingSessionState = 'idle';
  let listenersAttached = false;
  let joinedForCurrentConnection = false;

  const handleConnect = () => {
    if (state !== 'searching' || joinedForCurrentConnection) return;
    joinedForCurrentConnection = true;
    socket.emit('join_queue', playerData);
  };

  const handleDisconnect = () => {
    if (state === 'searching') joinedForCurrentConnection = false;
  };

  const handleMatchFound = (payload: MatchFoundPayload) => {
    if (state !== 'searching') return;
    state = 'matched';
    detachListeners();
    onMatchFound(payload);
  };

  const handleMatchResumed = (payload: MatchFoundPayload) => {
    handleMatchFound(payload);
  };

  const handleConnectError = (error: ConnectErrorPayload) => {
    if (state === 'searching') onConnectError(error);
  };

  const handleMatchmakingError = (payload: MatchmakingErrorPayload) => {
    if (state === 'searching') onMatchmakingError(payload);
  };

  function attachListeners() {
    if (listenersAttached) return;
    listenersAttached = true;
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('match_found', handleMatchFound);
    socket.on('match_resumed', handleMatchResumed);
    socket.on('connect_error', handleConnectError);
    socket.on('matchmaking_error', handleMatchmakingError);
  }

  function detachListeners() {
    if (!listenersAttached) return;
    socket.off('connect', handleConnect);
    socket.off('disconnect', handleDisconnect);
    socket.off('match_found', handleMatchFound);
    socket.off('match_resumed', handleMatchResumed);
    socket.off('connect_error', handleConnectError);
    socket.off('matchmaking_error', handleMatchmakingError);
    listenersAttached = false;
  }

  const cancel = () => {
    if (state !== 'searching') {
      detachListeners();
      return;
    }

    state = 'cancelled';
    socket.emit('leave_queue');
    detachListeners();
    socket.disconnect();
  };

  return {
    start: () => {
      if (state !== 'idle') return;
      state = 'searching';
      attachListeners();
      if (socket.connected) handleConnect();
      else socket.connect();
    },
    cancel,
    dispose: () => {
      if (state === 'searching') cancel();
      detachListeners();
      state = 'disposed';
    },
  };
}
