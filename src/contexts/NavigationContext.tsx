import { useCallback, useRef, useState, type ReactNode } from 'react';
import {
  NavigationContext,
  type HistoryEntry,
  type Screen,
  type ScreenParams,
} from './navigationState';

export const NavigationProvider = ({ children }: { children: ReactNode }) => {
  const [currentScreen, setCurrentScreen] = useState<Screen>('title');
  const [params, setParams] = useState<ScreenParams>({});
  const [canGoBack, setCanGoBack] = useState(false);
  const historyRef = useRef<HistoryEntry[]>([]);

  const navigate = useCallback((screen: Screen, newParams?: ScreenParams) => {
    historyRef.current.push({ screen: currentScreen, params });
    setCanGoBack(true);
    setCurrentScreen(screen);
    setParams(newParams || {});
  }, [currentScreen, params]);

  const goBack = useCallback(() => {
    const previous = historyRef.current.pop();
    setCanGoBack(historyRef.current.length > 0);
    if (!previous) return;
    setCurrentScreen(previous.screen);
    setParams(previous.params);
  }, []);

  return (
    <NavigationContext.Provider value={{ currentScreen, params, navigate, goBack, canGoBack }}>
      {children}
    </NavigationContext.Provider>
  );
};
