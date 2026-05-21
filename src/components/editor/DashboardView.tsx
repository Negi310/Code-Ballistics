import { useState } from 'react';
import { characters } from '../../data/characters';
import type { Character } from '../../data/characters';
import { loadPlayerState, getBulletCode } from '../../data/playerState';
import { PixelShipPreview } from '../PixelShipPreview';
import { ApiDocsModal } from './ApiDocsModal';
import { BulletPreview } from './BulletPreview';
import { useNavigation } from '../../contexts/NavigationContext';

interface DashboardViewProps {
  selectedId: string;
  onSelect: (id: string) => void;
  onGoScript: () => void;
  onGoPaint: () => void;
}

const StatRow = ({ label, value, max = 100 }: { label: string; value: number; max?: number }) => {
  const pct = Math.min(100, (value / max) * 100);
  const filled = Math.round(pct / 5);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, fontFamily: 'var(--font-mono)', color: '#005015' }}>
        <span>{label}</span>
        <span style={{ color: '#00a827' }}>{value}/{max}</span>
      </div>
      <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: '#00ff41', letterSpacing: 1 }}>
        {'█'.repeat(filled)}{'░'.repeat(20 - filled)}
      </div>
    </div>
  );
};

export const DashboardView = ({ selectedId, onSelect, onGoScript, onGoPaint }: DashboardViewProps) => {
  const { navigate } = useNavigation();
  const [isDocsOpen, setIsDocsOpen] = useState(false);
  const playerState = loadPlayerState();
  const selectedChar = characters.find(c => c.id === selectedId) || characters[0];

  const getCharStats = (char: Character) => {
    switch (char.id) {
      case 'striker':  return { hp: 100, speed: 85, apis: char.allowedAPIs.length, power: 90 };
      case 'sentinel': return { hp: 150, speed: 45, apis: char.allowedAPIs.length, power: 65 };
      case 'anomaly':  return { hp: 80,  speed: 75, apis: char.allowedAPIs.length, power: 95 };
      default:         return { hp: 100, speed: 60, apis: char.allowedAPIs.length, power: 70 };
    }
  };
  const stats = getCharStats(selectedChar);

  return (
    <div style={{
      zIndex: 1, width: '100%', flex: 1,
      display: 'grid',
      gridTemplateColumns: '240px 1fr',
      gap: 1,
      fontFamily: 'var(--font-mono)',
      minHeight: 0,
    }}>
      {/* ─── LEFT: Frame Hangars ─── */}
      <div style={{
        borderRight: '1px solid rgba(0,255,65,0.12)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '8px 12px',
          borderBottom: '1px solid rgba(0,255,65,0.1)',
          fontSize: 9, color: '#005015', letterSpacing: 2,
          display: 'flex', justifyContent: 'space-between', flexShrink: 0,
        }}>
          <span>▷ AVAILABLE FRAME HANGARS</span>
          <span style={{ color: '#00a827' }}>{characters.length}</span>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 8px 8px 0', display: 'flex', flexDirection: 'column', gap: 1 }}>
          {characters.map((char: Character) => {
            const active = selectedId === char.id;
            return (
              <button
                key={char.id}
                onClick={() => onSelect(char.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 12px',
                  background: active ? 'rgba(0,255,65,0.06)' : 'transparent',
                  border: `1px solid ${active ? '#00ff41' : 'rgba(0,255,65,0.1)'}`,
                  cursor: 'pointer', textAlign: 'left', width: '100%',
                  transition: 'all 0.1s',
                }}
              >
                <PixelShipPreview
                  shape={char.shape}
                  color={char.color}
                  pixelData={playerState.customSkins?.[char.id]?.pixelData as number[]}
                  size={36}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, color: active ? '#00ff41' : '#00a827', letterSpacing: 1 }}>
                    {active ? '> ' : '  '}{char.name}
                  </div>
                  <div style={{ fontSize: 9, color: '#005015', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {char.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── RIGHT: Unit Details + Slots + Actions ─── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1, overflow: 'hidden' }}>

        {/* Unit info */}
        <div style={{
          border: '1px solid rgba(0,255,65,0.12)',
          background: '#010901',
          padding: 16,
          display: 'flex', gap: 20, flexWrap: 'wrap',
        }}>
          {/* Ship preview */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, minWidth: 100 }}>
            <div style={{
              border: '1px solid rgba(0,255,65,0.2)',
              padding: 12,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(0,255,65,0.02)',
            }}>
              <PixelShipPreview
                shape={selectedChar.shape}
                color={selectedChar.color}
                pixelData={playerState.customSkins?.[selectedId]?.pixelData as number[]}
                size={80}
              />
            </div>
            <button className="neon-btn neon-btn--cyan" onClick={onGoPaint} style={{ fontSize: 9, padding: '4px 8px', minWidth: 0 }}>
              ✎ PAINT
            </button>
          </div>

          {/* Stats */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2, marginBottom: 4 }}>▷ UNIT DESIGNATION</div>
              <div style={{ fontSize: 18, color: '#00ff41', letterSpacing: 3 }}>{selectedChar.name.toUpperCase()}</div>
              <div style={{ fontSize: 10, color: '#00a827', marginTop: 2 }}>{selectedChar.description}</div>
            </div>
            <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2, borderTop: '1px solid rgba(0,255,65,0.08)', paddingTop: 8 }}>▷ HARDWARE DOSSIER</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
              <StatRow label="HULL INTEGRITY" value={stats.hp} max={200} />
              <StatRow label="THRUST POWER"   value={stats.speed} max={100} />
              <StatRow label="FIREPOWER"       value={stats.power} max={100} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#005015' }}>
                  <span>ALLOWED APIs</span>
                  <button
                    onClick={() => setIsDocsOpen(true)}
                    style={{
                      background: 'transparent', border: '1px solid rgba(0,255,65,0.2)',
                      padding: '0 6px', color: '#00a827', cursor: 'pointer', fontSize: 9, fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {stats.apis} ⓘ
                  </button>
                </div>
                <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: '#00ff41', letterSpacing: 1 }}>
                  {'█'.repeat(Math.round(stats.apis))}{'░'.repeat(20 - Math.round(stats.apis))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bullet slots */}
        <div style={{ border: '1px solid rgba(0,255,65,0.12)', background: '#010901', padding: 12, flex: 1 }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            borderBottom: '1px solid rgba(0,255,65,0.08)', paddingBottom: 6, marginBottom: 10,
          }}>
            <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2 }}>▷ BALLISTICS AMMUNITION REGISTRY</div>
            <button className="neon-btn" onClick={onGoScript} style={{ fontSize: 9, padding: '3px 10px', minWidth: 0 }}>
              ⚙ SCRIPT EDITOR
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[0, 1, 2].map(slot => {
              const config = playerState.bulletConfigs[selectedId]?.[slot];
              const preset = selectedChar.defaultBullets[slot];
              const isCustom = config ? !config.useDefault : false;
              const label = isCustom ? 'Custom Algorithm' : (preset?.name || `Slot ${slot + 1}`);
              const desc  = isCustom ? 'カスタムスクリプト' : (preset?.description || '');
              const bulletCode = getBulletCode(playerState, selectedId, slot);
              const keys = ['Q', 'W', 'E'];
              return (
                <div key={slot} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '8px 12px',
                  border: '1px solid rgba(0,255,65,0.08)',
                  background: 'rgba(0,5,0,0.4)',
                }}>
                  <div style={{
                    width: 28, height: 28, border: `1px solid ${isCustom ? 'rgba(255,183,0,0.4)' : 'rgba(0,255,65,0.3)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, color: isCustom ? '#ffb700' : '#00ff41', flexShrink: 0,
                  }}>
                    {keys[slot]}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 12, color: '#00ff41' }}>{label}</span>
                      <span style={{ fontSize: 8, color: isCustom ? '#ffb700' : '#005015', border: '1px solid currentColor', padding: '0 4px' }}>
                        {isCustom ? 'CUSTOM' : 'PRESET'}
                      </span>
                    </div>
                    <div style={{ fontSize: 9, color: '#005015', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{desc}</div>
                  </div>
                  <div style={{ width: 40, height: 50, flexShrink: 0, border: '1px solid rgba(0,255,65,0.15)', overflow: 'hidden' }}>
                    <BulletPreview code={bulletCode} color={selectedChar.color} style={{ width: '100%', height: '100%' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Test play */}
        <div style={{
          border: '1px solid rgba(0,255,65,0.15)',
          background: 'rgba(0,255,65,0.02)',
          padding: '12px 16px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
        }}>
          <div>
            <div style={{ fontSize: 9, color: '#00ff41', letterSpacing: 2 }}>LOCAL READY SIGNAL [STABLE]</div>
            <div style={{ fontSize: 9, color: '#005015', marginTop: 2 }}>Ready to initiate offline tactical simulation sandbox.</div>
          </div>
          <button
            className="neon-btn neon-btn--emerald"
            onClick={() => navigate('battle', { mode: 'offline', characterId: selectedId })}
            style={{ fontSize: 11, padding: '8px 24px', flexShrink: 0 }}
          >
            ▶ テストプレイ
          </button>
        </div>

      </div>

      <ApiDocsModal isOpen={isDocsOpen} onClose={() => setIsDocsOpen(false)} allowedAPIs={selectedChar.allowedAPIs} />
    </div>
  );
};
