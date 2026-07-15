import { useEffect } from 'react';
import './App.css';
import { NavigationProvider } from './contexts/NavigationContext';
import { useNavigation } from './contexts/useNavigation';
import { AuthProvider } from './contexts/AuthContext';

import MenuScreen from './screens/MenuScreen';
import CharSelectScreen from './screens/CharSelectScreen';
import BattleScreen from './screens/BattleScreen';
import MatchingScreen from './screens/MatchingScreen';
import SettingsScreen from './screens/SettingsScreen';
import EditorScreen from './screens/EditorScreen';
import ShopScreen from './screens/ShopScreen';

const ScreenRouter = () => {
  const { currentScreen } = useNavigation();

  useEffect(() => {
    const isCrtActive =
      currentScreen === 'title' ||
      currentScreen === 'menu' ||
      currentScreen === 'charSelect' ||
      currentScreen === 'editor' ||
      currentScreen === 'settings' ||
      currentScreen === 'shop' ||
      currentScreen === 'battle' ||
      currentScreen === 'pixiMock';
    if (isCrtActive) {
      document.body.classList.add('crt-active');
    } else {
      document.body.classList.remove('crt-active');
    }
    return () => {
      document.body.classList.remove('crt-active');
    };
  }, [currentScreen]);

  switch (currentScreen) {
    case 'title':
    case 'menu':
      return <MenuScreen />;
    case 'charSelect':
    case 'offline':
    case 'online':
      return <CharSelectScreen />;
    case 'battle':
      return <BattleScreen />;
    case 'matching':
      return <MatchingScreen />;
    case 'settings':
      return <SettingsScreen />;
    case 'editor':
      return <EditorScreen />;
    case 'shop':
    case 'shopBuy':
    case 'shopSell':
      return <ShopScreen />;
    default:
      return <MenuScreen />;
  }
};

function App() {
  return (
    <AuthProvider>
      <NavigationProvider>
        <div className="crt-transform-wrap">
          <ScreenRouter />
        </div>
      </NavigationProvider>
    </AuthProvider>
  );
}

export default App;
