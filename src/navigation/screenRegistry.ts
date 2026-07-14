import type { ComponentType } from 'react';
import type { Screen } from '../contexts/NavigationContext';
import BattleScreen from '../screens/BattleScreen';
import CharSelectScreen from '../screens/CharSelectScreen';
import EditorScreen from '../screens/EditorScreen';
import MatchingScreen from '../screens/MatchingScreen';
import MenuScreen from '../screens/MenuScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ShopScreen from '../screens/ShopScreen';

const SCREEN_COMPONENTS: Record<Screen, ComponentType> = {
  title: MenuScreen,
  menu: MenuScreen,
  offline: CharSelectScreen,
  online: CharSelectScreen,
  charSelect: CharSelectScreen,
  matching: MatchingScreen,
  battle: BattleScreen,
  editor: EditorScreen,
  settings: SettingsScreen,
  shop: ShopScreen,
  shopBuy: ShopScreen,
  shopSell: ShopScreen,
  pixiMock: MenuScreen,
};

const SCREENS_WITH_CRT = new Set<Screen>([
  'title',
  'menu',
  'charSelect',
  'editor',
  'settings',
  'shop',
  'battle',
  'pixiMock',
]);

export const getScreenComponent = (screen: Screen): ComponentType => SCREEN_COMPONENTS[screen];

export const usesCrtEffect = (screen: Screen): boolean => SCREENS_WITH_CRT.has(screen);

