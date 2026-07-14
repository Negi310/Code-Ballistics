import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { characters } from '../data/characters';
import { loadPlayerState } from '../data/playerState';

import { DashboardView } from '../components/editor/DashboardView';
import { ScriptView } from '../components/editor/ScriptView';
import { PaintView } from '../components/editor/PaintView';

const EditorScreen = () => {
  const { goBack, params, openSettings } = useNavigation();
  const [view, setView] = useState<'DASHBOARD' | 'SCRIPT' | 'PAINT'>(params.view || 'DASHBOARD');
  const [selectedId, setSelectedId] = useState(() => params.characterId || loadPlayerState().selectedCharacterId || characters[0].id);
  const containerPadding = view === 'PAINT'
    ? '2.15rem 12vw 2.25rem'
    : view === 'SCRIPT'
      ? '2.6rem 15vw 2.75rem'
      : '3rem 17.5vw';
  const rootPath = params.mode === 'online'
    ? '//ROOT/MENU/ONLINE'
    : params.mode === 'offline'
      ? '//ROOT/MENU/OFFLINE'
      : '//ROOT/MENU/EDITOR';
  const screenPath = view === 'PAINT'
    ? `${rootPath}/SKIN_EDITOR`
    : view === 'SCRIPT'
      ? `${rootPath}/CODE_EDITOR`
      : rootPath;
  const handleTopBack = () => {
    if (params.view === 'SCRIPT' || params.view === 'PAINT') {
      goBack();
      return;
    }
    if (view === 'SCRIPT' || view === 'PAINT') {
      setView('DASHBOARD');
      return;
    }
    goBack();
  };

  const iconBtnStyle = { display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'none', border: 'none', color: 'var(--neon-green)', cursor: 'pointer', transition: 'all 0.2s', opacity: 0.8 } as React.CSSProperties;
  const svgStyle = { width: 24, height: 24 } as React.CSSProperties;
  const iconLabelStyle = { fontSize: '0.6rem', marginTop: '4px', textTransform: 'uppercase' } as React.CSSProperties;

  // Sync back to local storage when selected character changes
  useEffect(() => {
    const state = loadPlayerState();
    state.selectedCharacterId = selectedId;
    // Don't savePlayerState here since we don't want to over-write often, 
    // but the user's last selected is kept in state.
  }, [selectedId]);

  return (
    <div className="screen screen--editor screen--ui-glow" style={{ background: 'var(--color-bg-primary)', overflow: 'hidden' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <div className="crt-overlay"></div>

      <div className="app-container app-container--bloom" style={{ 
        display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: containerPadding, 
        position: 'relative', zIndex: 9995, overflow: 'hidden'
      }}>
        
        {/* 上部フレームとアイコン (MenuScreenと完全一致) */}
        <header className="top-frame" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderTop: '2px solid var(--neon-green)', paddingTop: '0.5rem', position: 'relative', minHeight: '60px', marginBottom: '1rem', flexShrink: 0 }}>
          <div className="header-left" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <div className="frame-label neon-text" style={{ fontSize: '0.75rem', letterSpacing: '0.1em', opacity: 0.8, marginLeft: '1rem', color: 'var(--neon-green)' }}>
              SYS_TERMINAL: {screenPath}
            </div>
            <button
              className="back-btn menu-btn menu-btn-amber editor-menu-btn editor-menu-btn--back"
              onClick={handleTopBack}
              style={{ marginTop: '-16px', marginLeft: '1rem' }}
            >
              ESC BACK
            </button>
          </div>

          <div className="sys-icons" style={{ 
            display: 'flex', 
            gap: '1.5rem', 
            position: 'absolute',
            right: '1rem',
            top: '0.5rem',
            zIndex: 15
          }}>
            <button className="icon-btn" style={iconBtnStyle}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Account</span>
            </button>
            <button className="icon-btn" style={iconBtnStyle} onClick={openSettings} aria-label="Open settings">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Settings</span>
            </button>
            <button className="icon-btn" style={iconBtnStyle} onClick={() => goBack()}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                <line x1="12" y1="2" x2="12" y2="12"></line>
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Exit</span>
            </button>
          </div>
        </header>

      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0
      }}>
        {view === 'DASHBOARD' && (
          <DashboardView
            selectedId={selectedId}
            onSelect={setSelectedId}
            onGoScript={() => setView('SCRIPT')}
            onGoPaint={() => setView('PAINT')}
          />
        )}
        {view === 'SCRIPT' && (
          <ScriptView
            selectedId={selectedId}
          />
        )}
        {view === 'PAINT' && (
          <PaintView
            selectedId={selectedId}
            onBack={handleTopBack}
          />
        )}
      </div>
      </div>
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
      `}</style>
    </div>
  );
};

export default EditorScreen;
