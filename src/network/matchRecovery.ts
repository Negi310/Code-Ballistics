import type { Socket } from 'socket.io-client';
import type { LeaveMatchResult } from './matchExit.ts';

export type ResumeMatchStatus = 'active' | 'resumed' | 'finished' | 'cancelled';

export interface ResumeMatchAck {
  ok: boolean;
  matchId?: string;
  status?: ResumeMatchStatus;
  error?: string;
}

type ResumeMatchSocket = Pick<Socket, 'connected' | 'emit'>;

function isResumeMatchStatus(value: unknown): value is ResumeMatchStatus {
  return value === 'active'
    || value === 'resumed'
    || value === 'finished'
    || value === 'cancelled';
}

export function normalizeResumeMatchAck(value: unknown): ResumeMatchAck {
  if (!value || typeof value !== 'object') return { ok: false, error: 'invalid_ack' };
  const response = value as Record<string, unknown>;
  return {
    ok: response.ok === true,
    matchId: typeof response.matchId === 'string' ? response.matchId : undefined,
    status: isResumeMatchStatus(response.status) ? response.status : undefined,
    error: typeof response.error === 'string' ? response.error : undefined,
  };
}

export function requestResumeMatchStatus(
  socket: ResumeMatchSocket,
  matchId: string,
  timeoutMs = 2000,
): Promise<ResumeMatchAck> {
  if (!socket.connected) {
    return Promise.resolve({ ok: false, matchId, error: 'not_connected' });
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ack: ResumeMatchAck) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      resolve(ack);
    };
    const timeoutId = setTimeout(() => {
      finish({ ok: false, matchId, error: 'resume_match_timeout' });
    }, Math.max(0, timeoutMs));

    try {
      socket.emit('resume_match', { matchId }, (ack: unknown) => {
        finish(normalizeResumeMatchAck(ack));
      });
    } catch {
      finish({ ok: false, matchId, error: 'resume_match_failed' });
    }
  });
}

export type RejectedResultRecoveryOutcome =
  | { kind: 'server_terminal' }
  | { kind: 'status_error'; error: string }
  | { kind: 'missing_terminal_event'; status: ResumeMatchStatus };

interface RejectedResultRecoveryOptions {
  requestStatus: () => Promise<ResumeMatchAck>;
  leaveActiveMatch: () => Promise<LeaveMatchResult>;
  isTerminal: () => boolean;
  isStopped?: () => boolean;
  onBeforeLeave?: () => void;
  onBeforeFallbackCleanup?: (error: string) => void;
}

/**
 * Reconciles a rejected client result without declaring the match terminal while
 * the server may still consider it active. Terminal socket events always win.
 */
export async function recoverRejectedResult({
  requestStatus,
  leaveActiveMatch,
  isTerminal,
  isStopped = () => false,
  onBeforeLeave,
  onBeforeFallbackCleanup,
}: RejectedResultRecoveryOptions): Promise<RejectedResultRecoveryOutcome | null> {
  const ack = await requestStatus();
  if (isStopped()) return null;
  if (isTerminal()) return { kind: 'server_terminal' };

  if (!ack.ok || !ack.status) {
    const error = ack.error ?? 'invalid_ack';
    // The status request can itself be rate-limited or time out while the match
    // is still active. A best-effort leave also closes the transport, ensuring
    // the server can resolve the participant instead of leaving an orphan match.
    onBeforeFallbackCleanup?.(error);
    await leaveActiveMatch();
    if (isStopped()) return null;
    return isTerminal()
      ? { kind: 'server_terminal' }
      : { kind: 'status_error', error };
  }

  if (ack.status === 'active' || ack.status === 'resumed') {
    onBeforeLeave?.();
    await leaveActiveMatch();
    if (isStopped()) return null;
    return isTerminal()
      ? { kind: 'server_terminal' }
      : { kind: 'missing_terminal_event', status: ack.status };
  }

  // For finished/cancelled the server emits the personal terminal event before
  // acknowledging resume_match. Missing it here is a protocol failure.
  return { kind: 'missing_terminal_event', status: ack.status };
}
