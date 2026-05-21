import React from 'react';

interface BattleOverlayProps {
  gameState: {
    enemyHp: number;
    playerHp: number;
    unlockedSlots: number;
    selectedSlot: number;
    playerCharge: number;
    playerCost: number;
  };
  characterName: string;
  hideHpBars?: boolean;
}

const BattleOverlay: React.FC<BattleOverlayProps> = ({ gameState, characterName, hideHpBars }) => {
  return (
    <>
      {/* Overlay UI: Top Bar (Enemy) */}
      {!hideHpBars && (
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '100%', 
          padding: '20px 40px', pointerEvents: 'none',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)',
          zIndex: 10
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
      )}

      {/* Overlay UI: Bottom Bar (Player) */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, width: '100%', 
        padding: '40px', pointerEvents: 'none',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
        background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
        zIndex: 10
      }}>
        <div style={{ width: '100%', maxWidth: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--color-accent-cyan)', letterSpacing: 2 }}>
              {characterName.toUpperCase() || 'UNIT-01'}
            </span>
            <div style={{ display: 'flex', gap: 4 }}>
               {Array.from({ length: 3 }).map((_, i) => {
                 const isLocked = i >= gameState.unlockedSlots;
                 const keys = ['Q', 'W', 'E'];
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
                       <span style={{ fontSize: 9, color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                         {keys[i]}
                       </span>
                     )}
                   </div>
                 );
               })}
            </div>
          </div>
          {!hideHpBars && (
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 20, color: 'var(--color-text-primary)', fontWeight: 'bold' }}>
                {Math.ceil(gameState.playerHp)}
              </span>
              <span style={{ fontSize: 10, color: 'var(--color-text-muted)', marginLeft: 4 }}>HP</span>
            </div>
          )}
        </div>

        {/* Player HP Bar */}
        {!hideHpBars && (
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
        )}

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
    </>
  );
};

export default BattleOverlay;
