export const SERVER_MATCH_RESULTS = [
  'win',
  'loss',
  'forfeit',
  'disconnect',
  'draw',
] as const;

export type ServerMatchResult = (typeof SERVER_MATCH_RESULTS)[number];
export type BattleOutcome = ServerMatchResult | 'cancelled' | 'server_error';

export interface MatchFinishedEvent {
  matchId: string;
  result: ServerMatchResult;
  ratingDelta: number;
  rating: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isEventForMatch(value: unknown, matchId: string | undefined): boolean {
  if (!matchId || !isRecord(value) || typeof value.matchId !== 'string') return true;
  return value.matchId === matchId;
}

export function normalizeMatchFinishedEvent(value: unknown): MatchFinishedEvent | null {
  if (!isRecord(value)) return null;
  if (typeof value.matchId !== 'string' || value.matchId.length === 0) return null;
  if (!SERVER_MATCH_RESULTS.includes(value.result as ServerMatchResult)) return null;
  if (!Number.isFinite(value.ratingDelta) || !Number.isFinite(value.rating)) return null;

  return {
    matchId: value.matchId,
    result: value.result as ServerMatchResult,
    ratingDelta: Number(value.ratingDelta),
    rating: Number(value.rating),
  };
}

export function describeServerEvent(value: unknown, fallback: string): string {
  if (!isRecord(value)) return fallback;
  const detail = typeof value.reason === 'string'
    ? value.reason
    : typeof value.error === 'string'
      ? value.error
      : fallback;
  return detail.replaceAll('_', ' ').toUpperCase();
}
