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
    <div className="screen" style={{ padding: 0, background: '#000d00' }}>
      {/* Scanline overlay */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none',
        backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 4px)',
      }} />

      {/* Dot grid background */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none',
        backgroundImage: 'radial-gradient(circle, rgba(0,255,65,0.04) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }} />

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

      {/* Retire button */}
      <button
        className="back-btn"
        onClick={() => navigate('menu')}
        style={{ position: 'absolute', top: 12, left: 12, zIndex: 20, pointerEvents: 'auto' }}
      >
        ✕ RETIRE
      </button>

      {/* Mode indicator */}
      <div style={{
        position: 'absolute', top: 12, right: 12, zIndex: 20,
        padding: '3px 10px',
        border: `1px solid ${params.mode === 'online' ? 'rgba(0,229,200,0.3)' : 'rgba(0,255,65,0.2)'}`,
        fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 2,
        color: params.mode === 'online' ? '#00e5c8' : '#00a827',
        background: 'rgba(0,5,0,0.6)',
      }}>
        {params.mode === 'online' ? 'NETWORK CONNECTED' : 'LOCAL SIMULATION'}
      </div>

      {/* Game Over Modal */}
      {winner && (
        <div style={{
          position: 'absolute', inset: 0, zIndex: 100,
          background: 'rgba(0,5,0,0.92)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          animation: 'screenFadeIn 0.3s ease-out',
          fontFamily: 'var(--font-mono)',
        }}>
          {/* Terminal-style result */}
          <div style={{
            border: `1px solid ${winner === 'player' ? '#00ff41' : '#ff3131'}`,
            padding: '40px 64px',
            textAlign: 'center',
            background: 'rgba(0,5,0,0.8)',
          }}>
            <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2, marginBottom: 12 }}>
              BATTLE RESULT
            </div>
            <div style={{
              fontFamily: 'var(--font-title)',
              fontSize: 72,
              letterSpacing: 8,
              color: winner === 'player' ? '#00ff41' : '#ff3131',
              textShadow: `0 0 30px ${winner === 'player' ? 'rgba(0,255,65,0.5)' : 'rgba(255,49,49,0.5)'}`,
              lineHeight: 1,
            }}>
              {winner === 'player' ? 'VICTORY' : 'DEFEATED'}
            </div>
            <div style={{ marginTop: 8, fontSize: 11, color: '#005015', letterSpacing: 4 }}>
              MISSION {winner === 'player' ? 'ACCOMPLISHED' : 'FAILED'}
            </div>
            <div style={{ marginTop: 32, display: 'flex', gap: 16, justifyContent: 'center' }}>
              <button className="neon-btn neon-btn--cyan" onClick={() => window.location.reload()}>
                RETRY
              </button>
              <button className="neon-btn" onClick={() => navigate('menu')}>
                RETURN TO MENU
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BattleScreen;
