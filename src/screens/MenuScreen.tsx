import { useState, useEffect, useRef } from 'react';
import { useNavigation } from '../contexts/NavigationContext';

const MenuScreen = () => {
  const { navigate } = useNavigation();
  const [bootLogs, setBootLogs] = useState<string[]>([]);
  const logContainerRef = useRef<HTMLDivElement>(null);

  const rawLogs = [
    "[SYS] Initializing CODE: BALLISTICS kernel...",
    "[SYS] Loading combat module v0.3.7_alpha",
    "[NET] Connecting to global relay... OK",
    "[SEC] Secure tunnel established.",
    "[SYS] All systems nominal.",
    "// プログラムで戦え。"
  ];

  useEffect(() => {
    let currentLine = 0;
    let charIndex = 0;
    let timerId: ReturnType<typeof setTimeout>;

    const typeLog = () => {
      if (currentLine >= rawLogs.length) return;

      const text = rawLogs[currentLine];
      
      setBootLogs(prev => {
        if (charIndex === 0) {
          return [...prev, text.substring(0, 1)];
        }
        const newLogs = [...prev];
        newLogs[newLogs.length - 1] = text.substring(0, charIndex + 1);
        return newLogs;
      });

      charIndex++;

      if (charIndex >= text.length) {
        currentLine++;
        charIndex = 0;
        timerId = setTimeout(typeLog, Math.random() * 300 + 100);
      } else {
        timerId = setTimeout(typeLog, 20);
      }
    };

    const initialDelay = setTimeout(typeLog, 500);

    return () => {
      clearTimeout(initialDelay);
      clearTimeout(timerId);
    };
  }, []);

  const handleNav = (id: string) => {
    if (id === 'online')        navigate('charSelect', { mode: 'online' });
    else if (id === 'offline')  navigate('charSelect', { mode: 'offline' });
    else if (id === 'editor')   navigate('editor');
    else if (id === 'shop')     navigate('shop');
    else if (id === 'settings') navigate('settings');
  };

  return (
    <>
      <div className="crt-overlay"></div>

      <div className="app-container" style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: '1.5rem', position: 'relative', zIndex: 10 }}>
        {/* 上部フレームとアイコン */}
        <header className="top-frame" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderTop: '2px solid var(--neon-green)', paddingTop: '0.5rem', position: 'relative' }}>
          <div className="frame-label neon-text" style={{ fontSize: '0.75rem', letterSpacing: '0.1em', opacity: 0.8, marginLeft: '1rem' }}>
            SYS_TERMINAL: //ROOT/MENU
          </div>
          <div className="sys-icons" style={{ display: 'flex', gap: '1.5rem', marginRight: '1rem' }}>
            <button className="icon-btn" style={iconBtnStyle}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Account</span>
            </button>
            <button className="icon-btn" style={iconBtnStyle} onClick={() => handleNav('settings')}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Settings</span>
            </button>
            <button className="icon-btn" style={iconBtnStyle}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                <line x1="12" y1="2" x2="12" y2="12"></line>
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Exit</span>
            </button>
          </div>
        </header>

        {/* メインコンテンツ */}
        <main className="main-content" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', marginTop: '-5vh' }}>
          <h1 className="game-title neon-text-intense" style={{ fontFamily: '"VT323", monospace', fontSize: '6rem', lineHeight: 0.9, textAlign: 'center', letterSpacing: '0.05em', marginBottom: '1rem', animation: 'pulse 4s infinite' }}>
            <span style={{ display: 'block' }}>CODE:</span>
            <span style={{ display: 'block' }}>BALLISTICS</span>
          </h1>
          
          <div className="subtitle neon-text" style={{ fontSize: '1.2rem', marginBottom: '2rem', opacity: 0.9, letterSpacing: '0.1em' }}>
            <span className="bracket" style={bracketStyle}>[</span> // プログラムで戦え。 <span className="bracket" style={bracketStyle}>]</span>
          </div>

          {/* 動的に表示されるブートログ */}
          <div className="boot-logs" ref={logContainerRef} style={{ fontSize: '0.85rem', color: 'var(--neon-green)', opacity: 0.7, textAlign: 'left', width: '420px', height: '100px', marginBottom: '3rem', lineHeight: 1.4 }}>
            {bootLogs.map((log, idx) => (
              <div key={idx}>{log}</div>
            ))}
          </div>

          {/* メインメニュー */}
          <nav className="main-menu" style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="menu-btn" onClick={() => handleNav('online')}>OnlineMatch</button>
            <button className="menu-btn" onClick={() => handleNav('offline')}>OfflineMatch</button>
            <button className="menu-btn" onClick={() => handleNav('editor')}>Editor</button>
            <button className="menu-btn" onClick={() => handleNav('shop')}>Shop</button>
          </nav>
        </main>

        <div className="version-info neon-text" style={{ position: 'absolute', bottom: '1.5rem', right: '1.5rem', fontSize: '0.75rem', opacity: 0.5 }}>
          v0.3.7_alpha
        </div>
      </div>
      
      {/* 画面固有のCSS（擬似要素やアニメーション） */}
      <style>{`
        .top-frame::before, .top-frame::after {
            content: "";
            position: absolute;
            top: 0;
            width: 10px;
            height: 15px;
            border-top: 2px solid var(--neon-green);
        }
        .top-frame::before { left: 0; border-left: 2px solid var(--neon-green); }
        .top-frame::after { right: 0; border-right: 2px solid var(--neon-green); }

        .icon-btn {
            display: flex;
            flex-direction: column;
            align-items: center;
            background: none;
            border: none;
            color: var(--neon-green);
            cursor: pointer;
            transition: all 0.2s;
            opacity: 0.8;
        }
        .icon-btn:hover {
            opacity: 1;
            transform: scale(1.05);
            text-shadow: 0 0 8px var(--neon-green);
        }

        @keyframes pulse {
            0%, 100% { opacity: 1; text-shadow: 0 0 10px var(--neon-green), 0 0 20px var(--neon-green-dim); }
            50% { opacity: 0.85; text-shadow: 0 0 5px var(--neon-green), 0 0 10px var(--neon-green-dim); }
        }

        .menu-btn {
            background: rgba(0, 255, 65, 0.02);
            color: var(--neon-green);
            font-family: 'VT323', monospace;
            font-size: 1.8rem;
            padding: 0.5rem 2rem;
            border: 2px solid var(--neon-green);
            cursor: pointer;
            position: relative;
            overflow: hidden;
            transition: all 0.1s ease-in-out;
            box-shadow: 0 0 8px var(--neon-green-dim), inset 0 0 8px var(--neon-green-dim);
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        .menu-btn::before {
            content: '';
            position: absolute;
            top: 0; left: -100%;
            width: 100%; height: 100%;
            background: var(--neon-green);
            transition: left 0.2s ease-in-out;
            z-index: -1;
        }
        .menu-btn:hover {
            color: var(--bg-color);
            text-shadow: none;
            box-shadow: 0 0 15px var(--neon-green), inset 0 0 15px var(--neon-green);
            transform: translateY(-2px);
        }
        .menu-btn:hover::before {
            left: 0;
        }
        .menu-btn:active {
            transform: translateY(1px);
        }
      `}</style>
    </>
  );
};

const iconBtnStyle = { outline: 'none' };
const svgStyle = { width: '28px', height: '28px', marginBottom: '0.25rem', filter: 'drop-shadow(0 0 5px var(--neon-green-dim))' };
const iconLabelStyle = { fontFamily: '"VT323", monospace', fontSize: '1rem', letterSpacing: '0.05em' };
const bracketStyle = { opacity: 0.5, margin: '0 0.5rem' };

export default MenuScreen;
