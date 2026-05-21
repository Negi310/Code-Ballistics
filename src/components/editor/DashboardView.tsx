import { useState } from 'react';
import { characters } from '../../data/characters';
import { loadPlayerState, getBulletCode } from '../../data/playerState';
import { PixelShipPreview } from '../PixelShipPreview';
import { ApiDocsModal } from './ApiDocsModal';
import { BulletPreview } from './BulletPreview';

interface DashboardViewProps {
  selectedId: string;
  onSelect: (id: string) => void;
  onGoScript: () => void;
  onGoPaint: () => void;
}

export const DashboardView = ({ selectedId, onSelect, onGoScript, onGoPaint }: DashboardViewProps) => {
  const [isDocsOpen, setIsDocsOpen] = useState(false);
  const [previewSlot, setPreviewSlot] = useState<number | null>(null);
  const playerState = loadPlayerState();
  const selectedChar = characters.find(c => c.id === selectedId) || characters[0];

  return (
    <div style={{ display: 'flex', gap: 24, height: '100%' }}>
      {/* Left Column: Character List */}
      <div className="glass-panel" style={{ flex: '0 0 320px', display: 'flex', flexDirection: 'column', gap: 12, padding: 16, overflowY: 'auto' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: 2, color: 'var(--color-text-muted)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 6 }}>
          AVAILABLE HANGARS
        </div>
        {characters.map(char => {
          const active = selectedId === char.id;
          return (
            <button
              key={char.id}
              className={`card ${active ? 'card--selected' : ''}`}
              onClick={() => onSelect(char.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', textAlign: 'left',
                border: active ? '2px solid var(--color-accent-cyan)' : '2px solid rgba(255,255,255,0.05)',
                background: active ? 'rgba(0, 229, 255, 0.05)' : 'rgba(0,0,0,0.2)',
                cursor: 'pointer'
              }}
            >
              <PixelShipPreview shape={char.shape} color={char.color} pixelData={playerState.customSkins?.[char.id]?.pixelData as number[]} size={32} />
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, color: active ? 'var(--color-accent-cyan)' : 'var(--color-text-primary)' }}>{char.name}</div>
                <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>{char.allowedAPIs.length} APIs</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right Column: Character Details & Slots */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 24, overflowY: 'auto' }}>
        {/* Top: Skin & Stats */}
        <div className="glass-panel" style={{ display: 'flex', gap: 24, padding: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div style={{ padding: 16, border: '2px solid rgba(0,229,255,0.3)', boxShadow: '4px 4px 0px rgba(0,229,255,0.2)' }}>
              <PixelShipPreview shape={selectedChar.shape} color={selectedChar.color} pixelData={playerState.customSkins?.[selectedChar.id]?.pixelData as number[]} size={96} />
            </div>
            <button className="neon-btn neon-btn--cyan" onClick={onGoPaint} style={{ width: '100%', fontSize: 12, padding: '8px 0' }}>
              ✎ PAINT SKIN
            </button>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: 'var(--color-text-primary)', marginBottom: 8 }}>{selectedChar.name}</div>
            <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 16 }}>{selectedChar.description}</div>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
              <button 
                onClick={() => setIsDocsOpen(true)}
                style={{ background: 'rgba(0,0,0,0.3)', padding: '8px 12px', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', textAlign: 'left' }}
                className="hover-glow"
              >
                <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>APIs</div>
                <div style={{ fontSize: 16, color: 'var(--color-accent-emerald)', fontFamily: 'var(--font-mono)' }}>{selectedChar.allowedAPIs.length} <span style={{fontSize:10}}>ⓘ</span></div>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom: 3 Bullet Slots */}
        <div className="glass-panel" style={{ flex: 1, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 8 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, letterSpacing: 2, color: 'var(--color-text-primary)' }}>
              BALLISTICS ALGORITHMS
            </div>
            <button className="neon-btn neon-btn--emerald" onClick={onGoScript}>
              ⚙ SCRIPT EDITOR
            </button>
          </div>

          <div style={{ display: 'flex', gap: 16, height: '100%' }}>
            {[0, 1, 2].map(slot => {
              const config = playerState.bulletConfigs[selectedId]?.[slot];
              const isCustom = config ? !config.useDefault : false;
              const presetName = selectedChar.defaultBullets[config?.presetIndex || 0]?.name;
              const name = isCustom ? 'CUSTOM CODE' : presetName;

              return (
                <button 
                  key={slot} 
                  onClick={() => setPreviewSlot(slot)}
                  className="hover-glow"
                  style={{ flex: 1, border: '2px solid rgba(0,229,255,0.3)', background: 'rgba(0,0,0,0.2)', padding: 16, display: 'flex', flexDirection: 'column', gap: 8, cursor: 'pointer', textAlign: 'left' }}
                >
                  <div style={{ fontSize: 11, color: 'var(--color-accent-cyan)', fontFamily: 'var(--font-mono)' }}>SLOT {slot + 1}</div>
                  <div style={{ fontSize: 16, fontWeight: 'bold' }}>{name}</div>
                  <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>{isCustom ? 'User defined algorithm' : 'Preset algorithm'}</div>
                  <div style={{ fontSize: 10, color: 'var(--color-accent-cyan)', marginTop: 'auto', paddingTop: 8 }}>▶ CLICK TO REVIEW</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <ApiDocsModal isOpen={isDocsOpen} onClose={() => setIsDocsOpen(false)} allowedAPIs={selectedChar.allowedAPIs} />
      
      {/* Preview Modal */}
      {previewSlot !== null && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(4px)'
        }}>
          <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--color-accent-cyan)' }}>
              SLOT {previewSlot + 1} REVIEW
            </div>
            <BulletPreview code={getBulletCode(playerState, selectedId, previewSlot)} color={selectedChar.color} />
            <button className="neon-btn neon-btn--rose" onClick={() => setPreviewSlot(null)}>✕ CLOSE</button>
          </div>
        </div>
      )}
    </div>
  );
};
