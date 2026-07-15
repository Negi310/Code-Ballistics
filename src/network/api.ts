import type { ServerMatchResult } from './matchResult';

export interface AccountUser {
  id: string;
  username: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface MatchRecord {
  id: string;
  result: ServerMatchResult;
  opponent: string;
  characterId: string;
  opponentCharacterId: string;
  ratingDelta: number;
  ratingAfter: number;
  finishedAt: string;
}

export interface AccountStats {
  user: AccountUser;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  recentMatches: MatchRecord[];
}

const desktopServerUrl = window.codeBallisticsDesktop?.serverUrl;

export const API_BASE_URL = desktopServerUrl
  ?? import.meta.env.VITE_API_URL
  ?? (window.location.protocol === 'file:' ? 'http://localhost:3000' : '');

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? `request_failed_${response.status}`);
  }
  return body as T;
}

export const api = {
  me: () => request<{ user: AccountUser }>('/api/me'),
  stats: () => request<AccountStats>('/api/me/stats'),
  login: (username: string, password: string) => request<{ user: AccountUser }>('/api/accounts/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  }),
  register: (username: string, password: string) => request<{ user: AccountUser }>('/api/accounts/register', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  }),
  logout: () => request<{ ok: boolean }>('/api/accounts/logout', { method: 'POST' }),
};
