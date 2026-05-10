import { useNavigation } from '../contexts/NavigationContext';
import GameCanvas from '../components/GameCanvas';
import { loadPlayerState, getBulletCode } from '../data/playerState';
import { getCharacterById } from '../data/characters';

const BattleScreen = () => {
  const { navigate, params } = useNavigation();
  const characterId = params.characterId || 'striker';
  const playerState = loadPlayerState();
  const character = getCharacterById(characterId);

  // Custom skin override or default
  const skin = playerState.customSkins[characterId];
  const playerColor = skin?.color ?? character?.color;
  const playerShape = skin?.shape ?? character?.shape;

  // Get bullet code for slot 0 (primary bullet)
  const bulletCode = getBulletCode(playerState, characterId, 0);

  return (
    <div className="screen" style={{ padding: 0 }}>
      {/* Game canvas */}
      <GameCanvas 
        playerCode={bulletCode} 
        isRunning={true} 
        playerColor={playerColor} 
        playerShape={playerShape}
        room={params.room}
        opponentData={params.opponentData}
      />

      {/* Overlay UI */}
      <button
        className="back-btn"
        onClick={() => navigate('menu')}
        style={{ background: 'rgba(0,0,0,0.6)' }}
      >
        ✕ Retire
      </button>

      {/* Mode indicator */}
      <div style={{
        position: 'absolute', top: 24, right: 24, zIndex: 10,
        padding: '4px 12px', borderRadius: 4,
        background: params.mode === 'online' ? 'rgba(16,185,129,0.2)' : 'rgba(0,229,255,0.2)',
        border: `1px solid ${params.mode === 'online' ? 'rgba(16,185,129,0.4)' : 'rgba(0,229,255,0.4)'}`,
        fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: 2,
        color: params.mode === 'online' ? 'var(--color-accent-emerald)' : 'var(--color-accent-cyan)',
      }}>
        {params.mode === 'online' ? 'ONLINE' : 'OFFLINE'}
      </div>
    </div>
  );
};

export default BattleScreen;
