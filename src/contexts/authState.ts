import { createContext } from 'react';
import type { AccountStats, AccountUser } from '../network/api';

export interface AuthState {
  user: AccountUser | null;
  stats: AccountStats | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);
