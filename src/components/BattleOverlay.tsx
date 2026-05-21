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

function asciiBar(pct: number, len = 20): string {
  const filled = Math.round((pct / 100) * len);
  return '█'.repeat(filled) + '░'.repeat(len - filled);
}

const BattleOverlay: React.FC<BattleOverlayProps> = ({ gameState, characterName, hideHpBars }) => {
  const playerHpColor = gameState.playerHp > 50 ? '#00ff41' : gameState.playerHp > 25 ? '#ffb700' : '#ff3131';
  const enemyHpColor  = gameState.enemyHp  > 50 ? '#ff3131' : gameState.enemyHp  > 25 ? '#ffb700' : '#ff3131';

  return (
    <>
      {/* ── TOP: Enemy HUD ── */}
      {!hideHpBars && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          pointerEvents: 'none',
          background: 'linear-gradient(to bottom, rgba(0,5,0,0.92) 0%, transparent 100%)',
          padding: '10px 24px 20px',
          zIndex: 10,
          fontFamily: 'var(--font-mono)',
        }}>
          {/* Terminal top bar */}
          <div style={{
            borderBottom: '1px solid rgba(0,255,65,0.15)',
            marginBottom: 8,
            paddingBottom: 4,
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 9,
            color: '#005015',
            letterSpacing: 1,
          }}>
            <span>COMBAT SESSION ACTIVE</span>
            <span>ENEMY UNIT</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 10, color: '#ff3131', letterSpacing: 2, minWidth: 80 }}>ENEMY UNIT</span>
            <span style={{ fontSize: 11, color: enemyHpColor, fontFamily: 'var(--font-mono)' }}>
              [{asciiBar(gameState.enemyHp)}]
            </span>
            <span style={{ fontSize: 11, color: enemyHpColor, minWidth: 40, textAlign: 'right' }}>
              {Math.ceil(gameState.enemyHp)}%
            </span>
          </div>
        </div>
      )}

      {/* ── BOTTOM: Player HUD ── */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        pointerEvents: 'none',
        background: 'linear-gradient(to top, rgba(0,5,0,0.92) 0%, transparent 100%)',
        padding: '20px 24px 12px',
        zIndex: 10,
        fontFamily: 'var(--font-mono)',
      }}>
        {/* Player HP bar */}
        {!hideHpBars && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span style={{ fontSize: 10, color: '#00ff41', letterSpacing: 2, minWidth: 80 }}>
              {characterName.toUpperCase()}
            </span>
            <span style={{ fontSize: 11, color: playerHpColor, fontFamily: 'var(--font-mono)' }}>
              [{asciiBar(gameState.playerHp)}]
            </span>
            <span style={{ fontSize: 11, color: playerHpColor, minWidth: 40, textAlign: 'right' }}>
              {Math.ceil(gameState.playerHp)}%
            </span>
          </div>
        )}

        {/* Cooldown bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <span style={{ fontSize: 9, color: '#005015', minWidth: 80, letterSpacing: 1 }}>CHARGE</span>
          <div style={{ flex: 1, height: 3, background: 'rgba(0,255,65,0.08)', position: 'relative' }}>
            {gameState.playerCharge > 0 ? (
              <div style={{
                position: 'absolute', left: 0, top: 0, height: '100%',
                width: `${Math.min(100, (gameState.playerCharge / (30 + gameState.playerCost * 2)) * 100)}%`,
                background: '#ffb700',
              }} />
            ) : (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,255,65,0.3)', animation: 'pulse 1.2s infinite' }} />
            )}
          </div>
          <span style={{ fontSize: 9, color: '#005015', minWidth: 60, textAlign: 'right' }}>
            COST: <span style={{ color: '#ffb700' }}>{gameState.playerCost}</span>
          </span>
        </div>

        {/* Weapon slots */}
        <div style={{
          borderTop: '1px solid rgba(0,255,65,0.15)',
          paddingTop: 6,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {Array.from({ length: 3 }).map((_, i) => {
              const isLocked    = i >= gameState.unlockedSlots;
              const isSelected  = gameState.selectedSlot === i;
              const keys = ['Q', 'W', 'E'];
              return (
                <div key={i} style={{
                  border: `1px solid ${isSelected ? '#00ff41' : isLocked ? 'rgba(255,49,49,0.2)' : 'rgba(0,255,65,0.2)'}`,
                  padding: '3px 10px',
                  fontSize: 10,
                  color: isSelected ? '#00ff41' : isLocked ? '#ff3131' : '#005015',
                  background: isSelected ? 'rgba(0,255,65,0.08)' : 'transparent',
                  letterSpacing: 1,
                }}>
                  {isLocked ? '🔒' : `[${keys[i]}] 0${i + 1}`}
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 9, color: '#005015' }}>SPACE: FIRE</div>
        </div>
      </div>
    </>
  );
};

export default BattleOverlay;
