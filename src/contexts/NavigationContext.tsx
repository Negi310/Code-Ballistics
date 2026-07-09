import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

// All screens in the app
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

// Parameters that can be passed between screens
export interface ScreenParams {
  mode?: 'offline' | 'online';
  characterId?: string;
  bulletSlot?: number; // 0, 1, or 2
  passphrase?: string;
  matchId?: string;
  room?: string;
  opponentData?: {
    username?: string;
    characterId: string;
    bulletCode?: string;
    bulletCodes?: string[];
  };
  view?: 'SCRIPT' | 'PAINT' | 'DASHBOARD';
}

interface NavigationState {
  currentScreen: Screen;
  params: ScreenParams;
  navigate: (screen: Screen, params?: ScreenParams) => void;
  goBack: () => void;
  canGoBack: boolean;
}

const NavigationContext = createContext<NavigationState | null>(null);

interface HistoryEntry {
  screen: Screen;
  params: ScreenParams;
}

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentScreen, setCurrentScreen] = useState<Screen>('title');
  const [params, setParams] = useState<ScreenParams>({});
  const historyRef = useRef<HistoryEntry[]>([]);

  const navigate = useCallback((screen: Screen, newParams?: ScreenParams) => {
    // Push current screen to history before navigating
    historyRef.current.push({ screen: currentScreen, params });
    setCurrentScreen(screen);
    setParams(newParams || {});
  }, [currentScreen, params]);

  const goBack = useCallback(() => {
    const prev = historyRef.current.pop();
    if (prev) {
      setCurrentScreen(prev.screen);
      setParams(prev.params);
    }
  }, []);

  const canGoBack = historyRef.current.length > 0;

  return (
    <NavigationContext.Provider value={{ currentScreen, params, navigate, goBack, canGoBack }}>
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = (): NavigationState => {
  const ctx = useContext(NavigationContext);
  if (!ctx) throw new Error('useNavigation must be used within a NavigationProvider');
  return ctx;
};
