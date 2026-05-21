import { useState } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import GameCanvas from '../components/GameCanvas';
import BattleOverlay from '../components/BattleOverlay';
import { loadPlayerState, getBulletCode } from '../data/playerState';
import { getCharacterById } from '../data/characters';

const BattleScreen = () => {
  const { navigate, params } = useNavigation();
  const characterId = params.characterId || 'striker';
  const playerState = loadPlayerState();
  const character = getCharacterById(characterId);

  const [gameState, setGameState] = useState({
    playerHp: 100,
    enemyHp: 100,
    playerCost: 0,
    selectedSlot: 0,
    unlockedSlots: 1,
    compression: 0,
    playerCharge: 0
  });

  const [winner, setWinner] = useState<'player' | 'enemy' | null>(null);

  // Custom skin override or default
  const skin = playerState.customSkins[characterId];
  const playerColor = skin?.color ?? character?.color;
  const playerShape = skin?.shape ?? character?.shape;

  // Get bullet codes for all 3 slots
  const bulletCodes = [
    getBulletCode(playerState, characterId, 0),
    getBulletCode(playerState, characterId, 1),
    getBulletCode(playerState, characterId, 2),
  ];

  const handleStateUpdate = (state: any) => {
    setGameState(state);
  };

  const handleGameOver = (win: 'player' | 'enemy') => {
    setWinner(win);
  };

  return (
    <div className="screen" style={{ padding: 0 }}>
      {/* Game canvas */}
      <GameCanvas 
        playerCodes={bulletCodes} 
        isRunning={!winner} 
        playerColor={playerColor} 
        playerShape={playerShape}
        playerPixelData={skin?.pixelData as number[]}
        room={params.room}
        opponentData={params.opponentData}
        onStateUpdate={handleStateUpdate}
        onGameOver={handleGameOver}
      />

      {/* Overlays */}
      <BattleOverlay gameState={gameState} characterName={character?.name || 'UNIT-01'} />

      {/* Back/Retire Button */}
      <button
        className="back-btn"
        onClick={() => navigate('menu')}
        style={{ position: 'absolute', top: 24, left: 24, background: 'rgba(0,0,0,0.4)', pointerEvents: 'auto' }}
      >
        ✕ Retire
      </button>

      {/* Mode indicator */}
      <div style={{
        position: 'absolute', top: 24, right: 24, zIndex: 10,
        padding: '4px 12px', borderRadius: 4,
        background: params.mode === 'online' ? 'rgba(16,185,129,0.1)' : 'rgba(0,229,255,0.1)',
        border: `1px solid ${params.mode === 'online' ? 'rgba(16,185,129,0.3)' : 'rgba(0,229,255,0.3)'}`,
        fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2,
        color: params.mode === 'online' ? 'var(--color-accent-emerald)' : 'var(--color-accent-cyan)',
      }}>
        {params.mode === 'online' ? 'NETWORK CONNECTED' : 'LOCAL SIMULATION'}
      </div>

      {/* Game Over Modal */}
      {winner && (
        <div style={{
          position: 'absolute', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          animation: 'fadeIn 0.5s ease-out'
        }}>
          <h1 style={{ 
            fontFamily: 'var(--font-display)', fontSize: 64, letterSpacing: 8,
            color: winner === 'player' ? 'var(--color-accent-cyan)' : 'var(--color-accent-pink)',
            textShadow: `0 0 30px ${winner === 'player' ? 'rgba(0,229,255,0.5)' : 'rgba(244,63,94,0.5)'}`,
            marginBottom: 8
          }}>
            {winner === 'player' ? 'VICTORY' : 'DEFEATED'}
          </h1>
          <p style={{ color: 'var(--color-text-muted)', letterSpacing: 4, marginBottom: 48 }}>
            MISSION {winner === 'player' ? 'ACCOMPLISHED' : 'FAILED'}
          </p>
          
          <div style={{ display: 'flex', gap: 24 }}>
            <button className="neon-btn neon-btn--cyan" onClick={() => window.location.reload()}>
              RETRY
            </button>
            <button className="neon-btn" onClick={() => navigate('menu')}>
              RETURN TO MENU
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BattleScreen;
