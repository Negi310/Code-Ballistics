import { createElement, useEffect } from 'react';
import './App.css';
import { NavigationProvider, useNavigation } from './contexts/NavigationContext';
import { getScreenComponent, usesCrtEffect } from './navigation/screenRegistry';

const ScreenRouter = () => {
  const { currentScreen } = useNavigation();
  const ActiveScreen = getScreenComponent(currentScreen);

  useEffect(() => {
    document.body.classList.toggle('crt-active', usesCrtEffect(currentScreen));
    return () => {
      document.body.classList.remove('crt-active');
    };
  }, [currentScreen]);

  return createElement(ActiveScreen);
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
