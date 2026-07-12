import { useState, type ReactNode } from 'react';
import { characters } from '../../data/characters';
import type { Character } from '../../data/characters';
import { loadPlayerState, getBulletCode, getBulletLabel } from '../../data/playerState';
import { PixelShipPreview } from '../PixelShipPreview';
import { ApiDocsModal } from './ApiDocsModal';
import { BulletPreview } from './BulletPreview';
import { useNavigation } from '../../contexts/NavigationContext';

interface DashboardViewProps {
  selectedId: string;
  onSelect: (id: string) => void;
  onGoScript: () => void;
  onGoPaint: () => void;
  actionLabel?: string;
  onAction?: () => void;
  actionButtonClassName?: string;
  actionAux?: ReactNode;
}

export const DashboardView = ({
  selectedId,
  onSelect,
  onGoScript,
  onGoPaint,
  actionLabel = 'TEST RUN',
  onAction,
  actionButtonClassName = 'menu-btn menu-btn-amber editor-menu-btn editor-menu-btn--test',
  actionAux,
}: DashboardViewProps) => {
  const { navigate } = useNavigation();
  const [isDocsOpen, setIsDocsOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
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

  const selectedBulletCode = getBulletCode(playerState, selectedId, selectedSlot);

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
              
              const yOffset = diff * 150; // Expanded spacing
              const scale = 1 - (Math.abs(diff) * 0.1);
              const opacity = 1 - (Math.abs(diff) * 0.3); // Slower fade
              const xCurve = Math.abs(diff) * 20; // Less extreme curve

              return (
                <div
                  key={char.id}
                  className={`frame-card pixel-text ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelect(char.id)}
                  style={{
                    transform: isSelected 
                      ? `translateY(0) scale(1.06) translateX(-8px)` 
                      : `translateY(${yOffset}px) translateX(${xCurve}px) scale(${scale})`,
                    opacity: opacity > 0 ? opacity : 0,
                    pointerEvents: opacity > 0 ? 'auto' : 'none',
                    zIndex: isSelected ? 10 : 5 - Math.abs(diff)
                  }}
                >
                  <div className="fc-icon" style={{ overflow: 'hidden' }}>
                    <PixelShipPreview
                      shape={char.shape}
                      color={char.color}
                      pixelData={playerState.customSkins?.[char.id]?.pixelData as number[]}
                      size={50}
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
      <section className="panel-right" id="detail-panel" key={selectedId} style={{ minHeight: 0 }}>
        
        {/* 上部: 詳細 */}
        <div className="mech-details-section glow-box bracket-box" style={{ flexShrink: 0 }}>
          <div className="hud-overlay hud-tl hud-overlay--compact">UNIT_DATA_LINK<br/>STATUS: ACTIVE</div>
          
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
              <div className="hud-overlay hud-br hud-overlay--compact" style={{ color: 'var(--orange-neon)' }}>[TARGETING_LOGIC_ACTIVE]</div>
            </div>
            <button
              className="menu-btn menu-btn-purple editor-menu-btn editor-menu-btn--block"
              onClick={onGoPaint}
            >
              SKIN EDITOR
            </button>
          </div>
          
          <div className="data-display">
            <div className="data-header">
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 className="mech-name-lrg pixel-text text-green">{selectedChar.name}</h3>
                <div className="mech-type-tag" style={{ display: 'inline-block' }}>TYPE: {stats.type}</div>
              </div>
              <div className="pixel-text text-orange" style={{ fontSize: '1.2rem', whiteSpace: 'nowrap' }}>[ LV.{stats.lv} ]</div>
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
        <div className="loadout-section glow-box bracket-box orange-brackets" style={{ minHeight: 0 }}>
          <div className="loadout-header" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <h3 className="section-title pixel-text text-orange" style={{ fontSize: '1.28rem' }}>
                [ TACTICAL LOADOUT: BALLISTICS ]
              </h3>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  className="menu-btn menu-btn-green editor-menu-btn editor-menu-btn--wide"
                  onClick={onGoScript}
                >
                  SCRIPT EDITOR
                </button>
              </div>
            </div>
          </div>
          
          <div className="slots-layout" style={{ display: 'flex', flex: 1, gap: '15px', height: '100%', minHeight: 0 }}>
            <div className="slots-container" style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', minHeight: 0, paddingRight: '5px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, overflowY: 'auto', minHeight: 0 }}>
                {[0, 1, 2].map(slot => {
                  const config = playerState.bulletConfigs[selectedId]?.[slot];
                  const preset = selectedChar.defaultBullets[slot];
                  const isCustom = config ? !config.useDefault : false;
                  const slotName = isCustom ? getBulletLabel(playerState, selectedId, slot) : (preset?.name || `Slot ${slot + 1}`);
                  const slotDesc = isCustom ? 'カスタム適応中' : (preset?.description || '');
                  const isSelected = selectedSlot === slot;
                  
                  return (
                    <div 
                      className={`slot-row compact-slot ${isSelected ? 'selected' : ''}`} 
                      key={slot}
                      onClick={() => setSelectedSlot(slot)}
                      style={{ cursor: 'pointer', height: 'auto', minHeight: '60px' }}
                    >
                      <div className="slot-num-area" style={{ width: '40px' }}>
                        <span className="slot-num" style={{ fontSize: '1.8rem' }}>{slot + 1}</span>
                      </div>
                      <div className="slot-info-area" style={{ padding: '5px 10px' }}>
                        <span className={`slot-tag pixel-text ${isCustom ? 'tag-custom' : 'tag-preset'}`}>
                          {isCustom ? 'CUSTOM' : 'PRESET'}
                        </span>
                        <h4 className="slot-name" style={{ fontSize: '1.2rem' }}>{slotName}</h4>
                        <p className="slot-desc" style={{ fontSize: '0.75rem' }}>{slotDesc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {actionAux}
              <button
                className={actionButtonClassName}
                style={{ marginTop: '12px', minHeight: '64px' }}
                onClick={() => {
                  if (onAction) onAction();
                  else navigate('battle', { mode: 'offline', characterId: selectedId });
                }}
              >
                {actionLabel}
              </button>
            </div>

            <div className="slot-preview-area bracket-box" style={{ flex: '0 1 30%', minWidth: '260px', maxWidth: '340px', minHeight: 0, border: '1px solid var(--orange-dark)', position: 'relative', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div className="hud-overlay hud-tl" style={{ color: 'var(--orange-neon)' }}>ACTIVE_PREVIEW</div>
              <div className="anim-grid" style={{ opacity: 0.2 }}></div>
              <div style={{ flex: 1, minHeight: 0, position: 'relative', zIndex: 1, padding: '18px 10px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <BulletPreview code={selectedBulletCode} color={selectedChar.color} style={{ width: '100%', height: '100%' }} />
              </div>
              <div style={{ flexShrink: 0, padding: '5px', textAlign: 'center', fontSize: '0.8rem', color: 'var(--orange-dim)', borderTop: '1px dashed var(--orange-dark)' }}>
                {playerState.bulletConfigs[selectedId]?.[selectedSlot] && !playerState.bulletConfigs[selectedId]?.[selectedSlot].useDefault 
                  ? '> EXECUTING CUSTOM SCRIPT' 
                  : '> DEFAULT LOGIC RUNNING'}
              </div>
            </div>
          </div>
        </div>
      </section>

      <ApiDocsModal isOpen={isDocsOpen} onClose={() => setIsDocsOpen(false)} allowedAPIs={selectedChar.allowedAPIs} characterName={selectedChar.name} />
    </div>
  );
};
