import { createContext } from 'react';

export type Screen =
  | 'title'
  | 'menu'
  | 'offline'
  | 'online'
  | 'settings'
  | 'editor'
  | 'shop'
  | 'charSelect'
  | 'battle'
  | 'matching'
  | 'shopBuy'
  | 'shopSell'
  | 'pixiMock';

export interface ScreenParams {
  mode?: 'offline' | 'online';
  characterId?: string;
  bulletSlot?: number;
  passphrase?: string;
  matchId?: string;
  room?: string;
  seed?: string;
  isPlayer1?: boolean;
  startsAt?: number;
  opponentData?: {
    username?: string;
    characterId: string;
    bulletCode?: string;
    bulletCodes?: string[];
  };
  view?: 'SCRIPT' | 'PAINT' | 'DASHBOARD';
}

export interface NavigationState {
  currentScreen: Screen;
  params: ScreenParams;
  navigate: (screen: Screen, params?: ScreenParams) => void;
  goBack: () => void;
  canGoBack: boolean;
}

export interface HistoryEntry {
  screen: Screen;
  params: ScreenParams;
}

export const NavigationContext = createContext<NavigationState | null>(null);
