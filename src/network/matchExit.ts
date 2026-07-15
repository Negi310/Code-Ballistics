import type { Socket } from 'socket.io-client';

export interface LeaveMatchResult {
  ok: boolean;
  matchId?: string;
  error?: string;
}

type MatchExitSocket = Pick<Socket, 'connected' | 'disconnect' | 'emit'>;

export interface MatchExitSession {
  /** Explicit user action: forfeit the active match, then close the transport. */
  leave: () => Promise<LeaveMatchResult>;
  /** React/effect lifecycle cleanup: never forfeits a match. */
  disconnectTransport: () => void;
}

function normalizeAck(value: unknown): LeaveMatchResult {
  if (!value || typeof value !== 'object') return { ok: false, error: 'invalid_ack' };
  const ack = value as Record<string, unknown>;
  return {
    ok: ack.ok === true,
    matchId: typeof ack.matchId === 'string' ? ack.matchId : undefined,
    error: typeof ack.error === 'string' ? ack.error : undefined,
  };
}

export function leaveMatchAndDisconnect(
  socket: MatchExitSocket,
  matchId: string,
  timeoutMs = 2000,
): Promise<LeaveMatchResult> {
  if (!socket.connected) {
    socket.disconnect();
    return Promise.resolve({ ok: false, matchId, error: 'not_connected' });
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: LeaveMatchResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      socket.disconnect();
      resolve(result);
    };
    const timeoutId = setTimeout(() => {
      finish({ ok: false, matchId, error: 'leave_match_timeout' });
    }, Math.max(0, timeoutMs));

    try {
      socket.emit('leave_match', { matchId }, (ack: unknown) => finish(normalizeAck(ack)));
    } catch {
      finish({ ok: false, matchId, error: 'leave_match_failed' });
    }
  });
}

/**
 * Keeps an explicit match exit separate from component lifecycle cleanup.
 * `leave()` is idempotent so a double-click cannot submit two forfeits.
 */
export function createMatchExitSession(
  socket: MatchExitSocket,
  matchId: string | undefined,
  timeoutMs = 2000,
): MatchExitSession {
  let leaving: Promise<LeaveMatchResult> | null = null;

  return {
    leave: () => {
      if (!leaving) {
        leaving = matchId
          ? leaveMatchAndDisconnect(socket, matchId, timeoutMs)
          : Promise.resolve({ ok: false, error: 'missing_match_id' });
      }
      return leaving;
    },
    disconnectTransport: () => socket.disconnect(),
  };
}
