import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { characters } from '../data/characters';
import { loadPlayerState } from '../data/playerState';

import { DashboardView } from '../components/editor/DashboardView';
import { ScriptView } from '../components/editor/ScriptView';
import { PaintView } from '../components/editor/PaintView';

const EditorScreen = () => {
  const { goBack, params } = useNavigation();
  const [view, setView] = useState<'DASHBOARD' | 'SCRIPT' | 'PAINT'>(params.view || 'DASHBOARD');
  const [selectedId, setSelectedId] = useState(() => params.characterId || loadPlayerState().selectedCharacterId || characters[0].id);

  // Sync back to local storage when selected character changes
  useEffect(() => {
    const state = loadPlayerState();
    state.selectedCharacterId = selectedId;
    // Don't savePlayerState here since we don't want to over-write often, 
    // but the user's last selected is kept in state.
  }, [selectedId]);

  return (
    <div className="screen" style={{ background: 'var(--color-bg-primary)', overflow: 'hidden' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <div className="crt-overlay"></div>

      <div className="app-container" style={{ 
        display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: '1.5rem 2rem', 
        position: 'relative', zIndex: 9995, overflow: 'hidden',
        filter: 'drop-shadow(2px 0 0 rgba(255,0,0,0.6)) drop-shadow(-2px 0 0 rgba(0,255,255,0.6))'
      }}>
        
        {/* 上部フレームとアイコン (MenuScreen準拠) */}
        <header className="top-frame" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderTop: '2px solid var(--neon-green)', paddingTop: '0.5rem', position: 'relative', marginBottom: '1rem', flexShrink: 0 }}>
          <div className="header-left" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <div className="frame-label neon-text" style={{ fontSize: '0.85rem', letterSpacing: '0.1em', color: 'var(--color-cyan)' }}>
              SYS_TERMINAL: //ROOT/MENU/EDITOR
            </div>
            {view === 'DASHBOARD' ? (
              <button className="back-btn" onClick={goBack} style={{ marginTop: '8px', background: 'transparent', border: '1px solid var(--color-amber)', color: 'var(--color-amber)', fontFamily: 'var(--font-pixel)', fontSize: '1.2rem', padding: '2px 12px', cursor: 'pointer', textTransform: 'uppercase' }}>
                [ ESC: BACK ]
              </button>
            ) : null}
          </div>

          <div style={{ display: 'flex', gap: '1rem', color: 'var(--color-green)', fontFamily: 'var(--font-pixel)', fontSize: '1.2rem' }}>
            <span>[{view === 'DASHBOARD' ? 'HULL_DASHBOARD' : view === 'SCRIPT' ? 'LOGIC_OVERRIDE' : 'CAMO_PAINTER'}]</span>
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
            onBack={() => {
              if (params.view === 'SCRIPT') goBack();
              else setView('DASHBOARD');
            }}
          />
        )}
        {view === 'PAINT' && (
          <PaintView
            selectedId={selectedId}
            onBack={() => {
              if (params.view === 'PAINT') goBack();
              else setView('DASHBOARD');
            }}
          />
        )}
      </div>
      </div>
    </div>
  );
};

export default EditorScreen;
