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
    <div className="screen">
      <div className="bg-grid" />
      <div className="bg-vignette" />
      
      {view === 'DASHBOARD' && (
        <button className="back-btn" onClick={goBack}>← Back to Menu</button>
      )}

      <div style={{
        zIndex: 1,
        width: '100%',
        maxWidth: 1600,
        height: '100vh',
        padding: '64px 32px 32px',
        display: 'flex',
        flexDirection: 'column',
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
