import { useState } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import GameCanvas from '../components/GameCanvas';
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
    compression: 0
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
        playerPixelData={skin?.pixelData}
        room={params.room}
        opponentData={params.opponentData}
        onStateUpdate={handleStateUpdate}
        onGameOver={handleGameOver}
      />

      {/* Overlay UI: Top Bar (Enemy) */}
      <div style={{
        position: 'absolute', top: 0, left: 0, width: '100%', 
        padding: '20px 40px', pointerEvents: 'none',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)'
      }}>
        <div style={{ width: '100%', maxWidth: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--color-accent-pink)', letterSpacing: 2 }}>ENEMY UNIT</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--color-text-primary)' }}>{Math.ceil(gameState.enemyHp)}%</span>
        </div>
        <div style={{ 
          width: '100%', maxWidth: 600, height: 6, background: 'rgba(255,255,255,0.1)', 
          borderRadius: 3, overflow: 'hidden', border: '1px solid rgba(244,63,94,0.3)'
        }}>
          <div style={{ 
            width: `${gameState.enemyHp}%`, height: '100%', 
            background: 'linear-gradient(to right, #f43f5e, #fb7185)',
            boxShadow: '0 0 10px rgba(244,63,94,0.5)',
            transition: 'width 0.2s ease-out'
          }} />
        </div>
      </div>

      {/* Overlay UI: Bottom Bar (Player) */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, width: '100%', 
        padding: '40px', pointerEvents: 'none',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
        background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)'
      }}>
        <div style={{ width: '100%', maxWidth: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--color-accent-cyan)', letterSpacing: 2 }}>
              {character?.name.toUpperCase() || 'UNIT-01'}
            </span>
            <div style={{ display: 'flex', gap: 4 }}>
               {Array.from({ length: 3 }).map((_, i) => {
                 const isLocked = i >= gameState.unlockedSlots;
                 const keys = ['J', 'K', 'L'];
                 return (
                   <div key={i} style={{ 
                     display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4
                   }}>
                     <div style={{ 
                       width: 12, height: 4, 
                       background: isLocked ? 'rgba(255,255,255,0.05)' : (gameState.selectedSlot === i ? 'var(--color-accent-cyan)' : 'rgba(255,255,255,0.1)'),
                       borderRadius: 1,
                       boxShadow: (!isLocked && gameState.selectedSlot === i) ? '0 0 8px var(--color-accent-cyan)' : 'none',
                       border: isLocked ? '1px solid rgba(244,63,94,0.2)' : 'none',
                       transition: 'all 0.2s'
                     }} />
                     {!isLocked && (
                       <div style={{ 
                         fontSize: 10, 
                         color: gameState.selectedSlot === i ? 'var(--color-accent-cyan)' : 'var(--color-text-muted)', 
                         fontFamily: 'var(--font-mono)',
                         padding: '2px 6px',
                         background: gameState.selectedSlot === i ? 'rgba(0,229,255,0.1)' : 'rgba(255,255,255,0.05)',
                         borderRadius: 4,
                         border: `1px solid ${gameState.selectedSlot === i ? 'rgba(0,229,255,0.3)' : 'rgba(255,255,255,0.1)'}`,
                         fontWeight: gameState.selectedSlot === i ? 'bold' : 'normal',
                         boxShadow: gameState.selectedSlot === i ? '0 0 10px rgba(0,229,255,0.2)' : 'none',
                         marginTop: 2,
                         pointerEvents: 'auto'
                       }}>
                         {keys[i]}
                       </div>
                     )}
                   </div>
                 );
               })}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 20, color: 'var(--color-text-primary)', fontWeight: 'bold' }}>
              {Math.ceil(gameState.playerHp)}
            </span>
            <span style={{ fontSize: 10, color: 'var(--color-text-muted)', marginLeft: 4 }}>HP</span>
          </div>
        </div>

        {/* Player HP Bar */}
        <div style={{ 
          width: '100%', maxWidth: 600, height: 10, background: 'rgba(255,255,255,0.05)', 
          borderRadius: 5, overflow: 'hidden', border: '1px solid rgba(0,229,255,0.2)',
          position: 'relative'
        }}>
          <div style={{ 
            width: `${gameState.playerHp}%`, height: '100%', 
            background: 'linear-gradient(to right, #00e5ff, #10b981)',
            boxShadow: '0 0 15px rgba(0,229,255,0.4)',
            transition: 'width 0.2s ease-out'
          }} />
        </div>

        {/* Charge Bar & Cost Info */}
        <div style={{ width: '100%', maxWidth: 600, display: 'flex', gap: 20, alignItems: 'center' }}>
          <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.05)', borderRadius: 2, overflow: 'hidden', position: 'relative' }}>
            <div style={{ 
              width: `${Math.min(100, (gameState.playerCharge / (30 + gameState.playerCost * 2)) * 100)}%`, 
              height: '100%', 
              background: 'var(--color-accent-amber)',
              opacity: gameState.playerCharge > 0 ? 1 : 0,
              transition: 'opacity 0.2s'
            }} />
            {gameState.playerCharge <= 0 && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.1)', animation: 'pulse 2s infinite' }} />
            )}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-muted)', letterSpacing: 1 }}>
            SYSTEM COST: <span style={{ color: 'var(--color-accent-cyan)' }}>{gameState.playerCost}</span>
          </div>
        </div>
      </div>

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
