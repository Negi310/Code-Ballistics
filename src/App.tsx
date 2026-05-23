import { useEffect } from 'react';
import './App.css';
import { NavigationProvider, useNavigation } from './contexts/NavigationContext';
import TitleScreen from './screens/TitleScreen';
import MenuScreen from './screens/MenuScreen';
import PixiMenuMockScreen from './screens/PixiMenuMockScreen';
import CharSelectScreen from './screens/CharSelectScreen';
import BattleScreen from './screens/BattleScreen';
import MatchingScreen from './screens/MatchingScreen';
import SettingsScreen from './screens/SettingsScreen';
import EditorScreen from './screens/EditorScreen';
import ShopScreen from './screens/ShopScreen';

const ScreenRouter = () => {
  const { currentScreen } = useNavigation();

  useEffect(() => {
    const isCrtActive = currentScreen === 'title' || currentScreen === 'menu' || currentScreen === 'pixiMock';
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
      return <TitleScreen />;
    case 'menu':
      return <PixiMenuMockScreen />;
    case 'pixiMock':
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
      return <TitleScreen />;
  }
};

function App() {
  return (
    <NavigationProvider>
      <div className="crt-transform-wrap">
        <ScreenRouter />
      </div>
    </NavigationProvider>
  );
}

export default App;
