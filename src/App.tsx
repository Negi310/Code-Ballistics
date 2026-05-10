import './App.css';
import { NavigationProvider, useNavigation } from './contexts/NavigationContext';
import TitleScreen from './screens/TitleScreen';
import MenuScreen from './screens/MenuScreen';
import CharSelectScreen from './screens/CharSelectScreen';
import BulletCustomizeScreen from './screens/BulletCustomizeScreen';
import BattleScreen from './screens/BattleScreen';
import MatchingScreen from './screens/MatchingScreen';
import SettingsScreen from './screens/SettingsScreen';
import EditorScreen from './screens/EditorScreen';
import ShopScreen from './screens/ShopScreen';

const ScreenRouter = () => {
  const { currentScreen } = useNavigation();

  switch (currentScreen) {
    case 'title':
      return <TitleScreen />;
    case 'menu':
      return <MenuScreen />;
    case 'charSelect':
    case 'offline':
    case 'online':
      return <CharSelectScreen />;
    case 'bulletCustomize':
      return <BulletCustomizeScreen />;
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
      <ScreenRouter />
    </NavigationProvider>
  );
}

export default App;
