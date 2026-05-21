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
    <div className="screen" style={{ justifyContent: 'flex-start' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />

      {/* Terminal top bar */}
      <div style={{
        width: '100%', zIndex: 2, flexShrink: 0,
        borderBottom: '1px solid rgba(0,255,65,0.15)',
        background: '#000d00',
        padding: '5px 16px',
        display: 'flex', alignItems: 'center', gap: 16,
        fontFamily: 'var(--font-mono)', fontSize: 10,
      }}>
        {view === 'DASHBOARD' ? (
          <button className="back-btn" style={{ position: 'static' }} onClick={goBack}>← BACK</button>
        ) : null}
        <span style={{ color: '#005015' }}>user@terminal:~/editor</span>
        <span style={{ color: '#00a827', marginLeft: 8 }}>
          [{view === 'DASHBOARD' ? 'DASHBOARD' : view === 'SCRIPT' ? 'SCRIPT EDITOR' : 'SKIN PAINTER'}]
        </span>
      </div>

      <div style={{
        zIndex: 1,
        width: '100%',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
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
  );
};

export default EditorScreen;
