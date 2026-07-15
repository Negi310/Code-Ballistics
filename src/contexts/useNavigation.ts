import { useContext } from 'react';
import { NavigationContext, type NavigationState } from './navigationState';

export function useNavigation(): NavigationState {
  const context = useContext(NavigationContext);
  if (!context) throw new Error('useNavigation must be used within a NavigationProvider');
  return context;
}
