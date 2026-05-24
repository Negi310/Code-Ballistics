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

export const DashboardView = ({ selectedId, onSelect, onGoScript, onGoPaint }: DashboardViewProps) => {
  const { navigate } = useNavigation();
  const [isDocsOpen, setIsDocsOpen] = useState(false);
  const playerState = loadPlayerState();
  const selectedChar = characters.find(c => c.id === selectedId) || characters[0];
  const selectedIndex = characters.findIndex(c => c.id === selectedId);

  // Wheel scroll for the carousel
  const handleWheel = (e: React.WheelEvent) => {
    if (e.deltaY > 0 && selectedIndex < characters.length - 1) {
      onSelect(characters[selectedIndex + 1].id);
    } else if (e.deltaY < 0 && selectedIndex > 0) {
      onSelect(characters[selectedIndex - 1].id);
    }
  };

  const getCharStats = (char: Character) => {
    switch (char.id) {
      case 'striker':  return { type: 'ASSAULT / BALANCED', lv: 12 };
      case 'sentinel': return { type: 'ARMOR / HEAVY', lv: 15 };
      case 'anomaly':  return { type: 'ELECTRONIC / ANOMALY', lv: 99 };
      default:         return { type: 'STANDARD / UNKNOWN', lv: 1 };
    }
  };
  const stats = getCharStats(selectedChar);

  return (
    <div className="main-editor-layout" style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
      
      {/* ─── LEFT: Frame Hangars ─── */}
      <section className="panel-left">
        <h2 className="panel-title pixel-text text-green">[ AVAILABLE HANGARS ]</h2>
        <div className="carousel-container" onWheel={handleWheel}>
          <div className="carousel-track">
            {characters.map((char: Character, index: number) => {
              const diff = index - selectedIndex;
              const isSelected = diff === 0;
              
              const yOffset = diff * 80;
              const zOffset = Math.abs(diff) * -150;
              const scale = 1 - (Math.abs(diff) * 0.05);
              const opacity = 1 - (Math.abs(diff) * 0.3);
              const xCurve = Math.abs(diff) * -15;

              return (
                <div
                  key={char.id}
                  className={`frame-card pixel-text ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelect(char.id)}
                  style={{
                    transform: isSelected 
                      ? `translateY(0) translateZ(0) scale(1) translateX(10px)` 
                      : `translateY(${yOffset}px) translateZ(${zOffset}px) translateX(${xCurve}px) scale(${scale}) rotateX(${diff * -10}deg)`,
                    opacity: opacity > 0 ? opacity : 0,
                    pointerEvents: opacity > 0.2 ? 'auto' : 'none',
                  }}
                >
                  <div className="fc-icon" style={{ overflow: 'hidden' }}>
                    <PixelShipPreview
                      shape={char.shape}
                      color={char.color}
                      pixelData={playerState.customSkins?.[char.id]?.pixelData as number[]}
                      size={40}
                    />
                  </div>
                  <div className="fc-info">
                    <h3 className="fc-name">{char.name}</h3>
                    <p className="fc-desc">{getCharStats(char).type}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── RIGHT: Unit Details + Slots + Actions ─── */}
      <section className="panel-right" id="detail-panel" key={selectedId}>
        
        {/* 上部: 詳細 */}
        <div className="mech-details-section glow-box bracket-box">
          <div className="hud-overlay hud-tl">UNIT_DATA_LINK<br/>STATUS: ACTIVE</div>
          
          <div className="visual-display">
            <div className="mech-viewport bracket-box">
              <div className="pixel-sprite">
                <PixelShipPreview
                  shape={selectedChar.shape}
                  color={selectedChar.color}
                  pixelData={playerState.customSkins?.[selectedId]?.pixelData as number[]}
                  size={90}
                />
              </div>
              <div className="hud-overlay hud-br" style={{ color: 'var(--orange-neon)' }}>[TARGETING_LOGIC_ACTIVE]</div>
            </div>
            <button className="btn-action" style={{ width: '100%' }} onClick={onGoPaint}>[ SKIN EDITOR ]</button>
          </div>
          
          <div className="data-display">
            <div className="data-header">
              <div>
                <h3 className="mech-name-lrg pixel-text text-green">{selectedChar.name}</h3>
                <div className="mech-type-tag">TYPE: {stats.type}</div>
              </div>
              <div className="pixel-text text-orange" style={{ fontSize: '1.5rem' }}>[ LV.{stats.lv} ]</div>
            </div>
            <p className="mech-desc">{selectedChar.description}</p>
            <div className="api-section">
              <h4 className="api-title" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>[ AVAILABLE API HOOKS ]</span>
                <span style={{ cursor: 'pointer', fontSize: '0.9rem', color: 'var(--cyan-neon)' }} onClick={() => setIsDocsOpen(true)}>[ DOCS ⓘ ]</span>
              </h4>
              <ul className="api-list">
                {selectedChar.allowedAPIs.slice(0, 6).map(api => (
                  <li key={api}>{api}</li>
                ))}
                {selectedChar.allowedAPIs.length > 6 && <li>...</li>}
              </ul>
            </div>
          </div>
        </div>

        {/* 下部: 兵装スロット */}
        <div className="loadout-section glow-box bracket-box orange-brackets">
          <div className="loadout-header">
            <h3 className="section-title pixel-text text-orange">
              [ TACTICAL LOADOUT: BALLISTICS ]
              <span className="warning-text">[SEC_SYS_OVERRIDE]</span>
            </h3>
            
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-action test-btn" onClick={() => navigate('battle', { mode: 'offline', characterId: selectedId })}>[ TEST RUN ]</button>
              <button className="btn-action primary" onClick={onGoScript}>[ SCRIPT EDITOR ]</button>
            </div>
          </div>
          
          <div className="slots-container">
            {[0, 1, 2].map(slot => {
              const config = playerState.bulletConfigs[selectedId]?.[slot];
              const preset = selectedChar.defaultBullets[slot];
              const isCustom = config ? !config.useDefault : false;
              const slotName = isCustom ? 'Custom_Algorithm.js' : (preset?.name || `Slot ${slot + 1}`);
              const slotDesc = isCustom ? 'カスタムスクリプトが適応されています。' : (preset?.description || '');
              const bulletCode = getBulletCode(playerState, selectedId, slot);
              const costStr = `COST: ${Math.floor(Math.random() * 50 + 10)}`; // ダミーコスト
              
              return (
                <div className="slot-row" key={slot}>
                  <div className="slot-num-area">
                    <span className="slot-num">{slot + 1}</span>
                    <span className="slot-cost">{costStr}</span>
                  </div>
                  <div className="slot-info-area">
                    <span className={`slot-tag pixel-text ${isCustom ? 'tag-custom' : 'tag-preset'}`}>
                      [{isCustom ? 'CUSTOM' : 'PRESET'}]
                    </span>
                    <h4 className="slot-name">{slotName}</h4>
                    <p className="slot-desc">{slotDesc}</p>
                  </div>
                  <div className="slot-anim-area">
                    <div className="anim-grid"></div>
                    <div style={{ width: '100%', height: '100%', position: 'relative', zIndex: 1, padding: 4 }}>
                      <BulletPreview code={bulletCode} color={selectedChar.color} style={{ width: '100%', height: '100%' }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <ApiDocsModal isOpen={isDocsOpen} onClose={() => setIsDocsOpen(false)} allowedAPIs={selectedChar.allowedAPIs} />
    </div>
  );
};
