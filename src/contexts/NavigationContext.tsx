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
  room?: string;
  opponentData?: {
    characterId: string;
    bulletCode: string;
  };
  view?: 'SCRIPT' | 'PAINT' | 'DASHBOARD';
}

interface NavigationState {
  currentScreen: Screen;
  params: ScreenParams;
  navigate: (screen: Screen, params?: ScreenParams) => void;
  goBack: () => void;
  canGoBack: boolean;
  isSettingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
}

const NavigationContext = createContext<NavigationState | null>(null);

interface HistoryEntry {
  screen: Screen;
  params: ScreenParams;
}

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentScreen, setCurrentScreen] = useState<Screen>('title');
  const [params, setParams] = useState<ScreenParams>({});
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const historyRef = useRef<HistoryEntry[]>([]);

  const navigate = useCallback((screen: Screen, newParams?: ScreenParams) => {
    // Push current screen to history before navigating
    historyRef.current.push({ screen: currentScreen, params });
    setCanGoBack(true);
    setIsSettingsOpen(false);
    setCurrentScreen(screen);
    setParams(newParams || {});
  }, [currentScreen, params]);

  const goBack = useCallback(() => {
    setIsSettingsOpen(false);
    const prev = historyRef.current.pop();
    setCanGoBack(historyRef.current.length > 0);
    if (prev) {
      setCurrentScreen(prev.screen);
      setParams(prev.params);
    }
  }, []);

  const openSettings = useCallback(() => setIsSettingsOpen(true), []);
  const closeSettings = useCallback(() => setIsSettingsOpen(false), []);

  return (
    <NavigationContext.Provider value={{
      currentScreen,
      params,
      navigate,
      goBack,
      canGoBack,
      isSettingsOpen,
      openSettings,
      closeSettings,
    }}>
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = (): NavigationState => {
  const ctx = useContext(NavigationContext);
  if (!ctx) throw new Error('useNavigation must be used within a NavigationProvider');
  return ctx;
};
