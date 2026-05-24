import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { characters } from '../data/characters';
import type { Character } from '../data/characters';
import { loadPlayerState, savePlayerState, getBulletCode } from '../data/playerState';

import { PixelShipPreview } from '../components/PixelShipPreview';
import { ApiDocsModal } from '../components/editor/ApiDocsModal';
import { BulletPreview } from '../components/editor/BulletPreview';

const StatRow = ({ label, value, max = 100, variant }: { label: string; value: number; max?: number; variant: 'cyan' | 'pink' | 'emerald' | 'amber' }) => {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontFamily: 'var(--font-title)', color: 'var(--color-text-muted)', letterSpacing: 1 }}>
        <span>{label}</span>
        <span style={{ color: `var(--color-accent-${variant})`, fontWeight: 'normal' }}>{value} / {max}</span>
      </div>
      <div className="status-progress-bar corner-container" style={{ height: 10, background: 'rgba(0,0,0,0.6)', border: `1px solid rgba(255,255,255,0.1)`, padding: 1 }}>
        <div className={`status-progress-bar__fill status-progress-bar__fill--${variant}`} style={{ width: `${pct}%`, height: '100%', opacity: 0.9 }} />
      </div>
    </div>
  );
};

const CharSelectScreen = () => {
  const { navigate, goBack, params } = useNavigation();
  const mode = params.mode || 'offline';
  const [selectedId, setSelectedId] = useState(() => loadPlayerState().selectedCharacterId);
  const [passphrase, setPassphrase] = useState('');
  const [isDocsOpen, setIsDocsOpen] = useState(false);
  const selectedChar = characters.find(c => c.id === selectedId) || characters[0];
  const playerState = loadPlayerState();

  useEffect(() => {
    const state = loadPlayerState();
    state.selectedCharacterId = selectedId;
    savePlayerState(state);
  }, [selectedId]);

  const handleStartBattle = () => {
    if (mode === 'online') {
      navigate('matching', { mode: 'online', characterId: selectedId, passphrase });
    } else {
      navigate('battle', { mode: 'offline', characterId: selectedId });
    }
  };

  // Generate mock stats based on character metadata for visual depth
  const getCharStats = (char: Character) => {
    switch (char.id) {
      case 'striker':
        return { hp: 100, speed: 85, apis: char.allowedAPIs.length, power: 90 };
      case 'sentinel':
        return { hp: 150, speed: 45, apis: char.allowedAPIs.length, power: 65 };
      case 'anomaly':
        return { hp: 80, speed: 75, apis: char.allowedAPIs.length, power: 95 };
      default:
        return { hp: 100, speed: 60, apis: char.allowedAPIs.length, power: 70 };
    }
  };

  const stats = getCharStats(selectedChar);

  return (
    <div className="screen screen--scrollable" style={{ overflow: 'hidden' }}>
      <div className="bg-dot-matrix" />
      <div className="bg-vignette" />
      <div className="crt-overlay"></div>
      <button className="back-btn" onClick={goBack} style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', padding: '2px 12px', border: '1px solid var(--color-green)' }}>[ ESC ] ABORT</button>

      <div style={{
        zIndex: 1,
        width: '100%',
        maxWidth: 1400,
        minHeight: '85vh',
        padding: '64px 32px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }}>
        
        {/* Screen Header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h2 className="section-title neon-text" style={{ marginBottom: 4, fontFamily: 'var(--font-title)', fontSize: '3rem', letterSpacing: '4px' }}>
            {mode === 'online' ? 'NETWORK MATCHMAKING' : 'OFFLINE SIMULATION'}
          </h2>
          <span style={{ fontSize: '1.2rem', fontFamily: 'var(--font-title)', color: 'var(--color-text-muted)', letterSpacing: 2 }}>
            SELECT A COMBAT UNIT AND CONFIGURE AMMUNITION PROGRAMMING
          </span>
        </div>

        {/* 2-Column Hangar Grid */}
        <div className="dashboard-grid" style={{ flex: 1, flexWrap: 'wrap', alignItems: 'stretch', alignContent: 'flex-start' }}>
          
          {/* Left Column: Hangar Bay (Compact Character List) */}
          <div className="glass-panel corner-container" style={{
            flex: '1 1 380px',
            display: 'flex',
            flexDirection: 'column',
            padding: '20px 12px 20px 20px',
            boxSizing: 'border-box',
            overflow: 'hidden',
            marginTop: 0,
            border: '1px solid rgba(0, 255, 65, 0.2)'
          }}>
            <div className="corner-bracket" style={{ top: 0, left: 0, borderTop: '2px solid var(--color-green)', borderLeft: '2px solid var(--color-green)' }}></div>
            <div className="corner-bracket" style={{ bottom: 0, right: 0, borderBottom: '2px solid var(--color-green)', borderRight: '2px solid var(--color-green)' }}></div>
            <div style={{
              fontFamily: 'var(--font-title)',
              fontSize: '1.5rem',
              letterSpacing: 2,
              color: 'var(--color-green)',
              marginBottom: 12,
              borderBottom: '1px dashed rgba(0,255,65,0.3)',
              paddingBottom: 8,
              flexShrink: 0
            }}>
              AVAILABLE FRAME HANGARS ({characters.length})
            </div>
            <div style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              paddingRight: 8
            }}>
              {characters.map((char: Character) => {
                const active = selectedId === char.id;
                return (
                  <button
                    key={char.id}
                    className={`card ${active ? 'card--selected' : ''}`}
                    onClick={() => setSelectedId(char.id)}
                    style={{
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 16,
                      padding: '14px 20px',
                      textAlign: 'left',
                      width: '100%',
                      border: active ? '1px solid var(--color-accent-cyan)' : '1px solid rgba(255,255,255,0.05)',
                      background: active ? 'rgba(0, 229, 255, 0.03)' : 'var(--color-bg-card)',
                      boxShadow: active ? '0 0 15px rgba(0, 229, 255, 0.08)' : 'none',
                      transition: 'all 0.2s ease',
                      flexShrink: 0
                    }}
                  >
                    <PixelShipPreview 
                      shape={char.shape} 
                      color={char.color} 
                      pixelData={playerState.customSkins?.[char.id]?.pixelData as number[]}
                      size={48} 
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, letterSpacing: 2, color: active ? 'var(--color-accent-cyan)' : 'var(--color-text-primary)' }}>
                        {char.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 220 }}>
                        {char.description}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <span className="badge" style={{ fontSize: 9, padding: '2px 5px' }}>{char.allowedAPIs.length} APIs</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Tactical Console (Active Unit Dossier) */}
          <div style={{
            flex: '2 1 650px',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            marginTop: 0
          }}>
            
            {/* Unit Info Card */}
            <div className="glass-panel corner-container" style={{
              padding: 24,
              display: 'flex',
              gap: 24,
              flexWrap: 'wrap',
              border: '1px solid rgba(0,255,65,0.2)'
            }}>
              <div className="corner-bracket" style={{ top: 0, left: 0, borderTop: '2px solid var(--color-green)', borderLeft: '2px solid var(--color-green)' }}></div>
              <div className="corner-bracket" style={{ bottom: 0, right: 0, borderBottom: '2px solid var(--color-green)', borderRight: '2px solid var(--color-green)' }}></div>
              {/* Unit Projection */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, flex: '1 1 180px' }}>
                <div style={{
                  padding: 16,
                  borderRadius: '0%',
                  background: 'rgba(0, 255, 65, 0.03)',
                  border: '1px dashed rgba(0, 255, 65, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'inset 0 0 10px rgba(0, 255, 65, 0.1)'
                }}>
                  <PixelShipPreview 
                    shape={selectedChar.shape} 
                    color={selectedChar.color} 
                    pixelData={playerState.customSkins?.[selectedId]?.pixelData as number[]}
                    size={112} 
                  />
                </div>
                <button 
                  className="neon-btn neon-btn--green" 
                  onClick={() => navigate('editor', { view: 'PAINT', characterId: selectedId })} 
                  style={{ width: '100%', fontSize: '1.2rem', fontFamily: 'var(--font-title)', padding: '6px 0' }}
                >
                  [ PAINT SKIN ]
                </button>
                <div style={{ textAlign: 'center', marginTop: 4 }}>
                  <div className="neon-text" style={{ fontFamily: 'var(--font-title)', fontSize: '2.5rem', fontWeight: 400, letterSpacing: 2, color: 'var(--color-green)' }}>
                    {selectedChar.name}
                  </div>
                  <div style={{ fontSize: '1rem', fontFamily: 'var(--font-title)', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                    {selectedChar.description}
                  </div>
                </div>
              </div>

              {/* Unit Diagnostics Sliders */}
              <div style={{ flex: '1.2 1 240px', display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'center' }}>
                <div style={{ fontFamily: 'var(--font-title)', fontSize: '1.5rem', letterSpacing: 2, color: 'var(--color-green)', borderBottom: '1px dashed rgba(0,255,65,0.3)', paddingBottom: 6 }}>
                  HARDWARE DOSSIER
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 24, marginTop: 12 }}>
                  <StatRow label="HULL INTEGRITY" value={stats.hp} max={200} variant="pink" />
                  <StatRow label="THRUST POWER" value={stats.speed} max={100} variant="cyan" />
                  <StatRow label="FIREPOWER" value={stats.power} max={100} variant="amber" />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontFamily: 'var(--font-title)', color: 'var(--color-text-muted)', letterSpacing: 1 }}>
                      <span>ALLOWED APIs</span>
                      <button 
                        onClick={() => setIsDocsOpen(true)}
                        style={{ background: 'transparent', border: '1px solid rgba(16,185,129,0.3)', padding: '2px 6px', color: 'var(--color-accent-emerald)', cursor: 'pointer', fontFamily: 'var(--font-title)', fontSize: '1.1rem' }}
                        className="hover-glow"
                      >
                        {stats.apis} [?]
                      </button>
                    </div>
                    <div className="status-progress-bar corner-container" style={{ height: 10, background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.1)', padding: 1 }}>
                      <div className="status-progress-bar__fill status-progress-bar__fill--emerald" style={{ width: `${Math.min(100, (stats.apis / 15) * 100)}%`, height: '100%', opacity: 0.9 }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bullet Slots Config Area */}
            <div className="glass-panel corner-container" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, border: '1px solid rgba(0,255,65,0.2)' }}>
              <div className="corner-bracket" style={{ top: 0, right: 0, borderTop: '2px solid var(--color-green)', borderRight: '2px solid var(--color-green)' }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px dashed rgba(0,255,65,0.3)', paddingBottom: 6 }}>
                <div style={{ fontFamily: 'var(--font-title)', fontSize: '1.5rem', letterSpacing: 2, color: 'var(--color-green)' }}>
                  BALLISTICS AMMUNITION REGISTRY
                </div>
                <button 
                  className="neon-btn neon-btn--green" 
                  onClick={() => navigate('editor', { view: 'SCRIPT', characterId: selectedId })} 
                  style={{ fontSize: '1.2rem', fontFamily: 'var(--font-title)', padding: '4px 12px' }}
                >
                  [ SCRIPT EDITOR ]
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[0, 1, 2].map(slot => {
                  const config = playerState.bulletConfigs[selectedId]?.[slot];
                  const preset = selectedChar.defaultBullets[slot];
                  const isCustom = config ? !config.useDefault : false;
                  
                  const label = isCustom ? 'Custom Algorithm' : (preset?.name || `Slot ${slot + 1}`);
                  const desc = isCustom ? 'ユーザー定義の自作カスタムスクリプトコード' : (preset?.description || '');
                  
                  const bulletCode = getBulletCode(playerState, selectedId, slot);
                  
                  return (
                    <div
                      key={slot}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        background: 'rgba(0,0,0,0.25)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        borderRadius: 8,
                        gap: 12
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 0 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: isCustom ? 'rgba(139,92,246,0.1)' : 'rgba(0,229,255,0.07)',
                          border: `1px solid ${isCustom ? 'rgba(139,92,246,0.3)' : 'rgba(0,229,255,0.2)'}`,
                          fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 'bold',
                          color: isCustom ? 'var(--color-accent-violet)' : 'var(--color-accent-cyan)',
                        }}>
                          0{slot + 1}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)' }}>{label}</span>
                            <span className="badge" style={{
                              fontSize: 8, padding: '1px 5px',
                              background: isCustom ? 'rgba(139,92,246,0.1)' : 'rgba(16,185,129,0.08)',
                              color: isCustom ? 'var(--color-accent-violet)' : 'var(--color-accent-emerald)',
                              borderColor: isCustom ? 'rgba(139,92,246,0.2)' : 'rgba(16,185,129,0.2)'
                            }}>
                              {isCustom ? 'CUSTOM' : 'PRESET'}
                            </span>
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{desc}</div>
                        </div>
                      </div>
                      <div style={{ width: 45, height: 60, flexShrink: 0, overflow: 'hidden', borderRadius: 4, border: '1px solid rgba(0,229,255,0.2)' }}>
                        <BulletPreview code={bulletCode} color={selectedChar.color} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Launch Console Controls */}
            <div className="glass-panel corner-container" style={{
              padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16,
              border: '1px dashed rgba(0,255,65,0.4)', background: 'rgba(0,255,65,0.03)'
            }}>
              <div className="corner-bracket" style={{ bottom: 0, left: 0, borderBottom: '2px solid var(--color-green)', borderLeft: '2px solid var(--color-green)' }}></div>
              {/* Online Passphrase */}
              {mode === 'online' ? (
                <div style={{ flex: '1 1 200px', minWidth: 200 }}>
                  <label style={{ fontFamily: 'var(--font-title)', fontSize: '1.3rem', letterSpacing: 2, color: 'var(--color-green)', marginBottom: 6, display: 'block', fontWeight: 'bold' }}>
                    MATCHMAKING PASSPHRASE
                  </label>
                  <input
                    className="input-field"
                    type="text"
                    placeholder="ENTER CODES (EMPTY = RANDOM MATCH)"
                    value={passphrase}
                    onChange={e => setPassphrase(e.target.value)}
                    style={{ height: 38, padding: '8px 12px', fontSize: '1.2rem', fontFamily: 'var(--font-title)', border: '1px solid rgba(0,255,65,0.4)', background: 'rgba(0,0,0,0.5)', color: 'var(--color-green)' }}
                  />
                </div>
              ) : (
                <div style={{ flex: '1 1 200px' }}>
                  <div className="neon-text" style={{ fontFamily: 'var(--font-title)', fontSize: '1.6rem', letterSpacing: 1, color: 'var(--color-green)', fontWeight: 400 }}>
                    LOCAL READY SIGNAL [STABLE]
                  </div>
                  <div style={{ fontSize: '1.1rem', fontFamily: 'var(--font-title)', color: 'var(--color-text-muted)', marginTop: 2 }}>
                    Ready to initiate offline tactical simulation sandbox.
                  </div>
                </div>
              )}

              {/* Action Trigger */}
              <button
                className="neon-btn neon-btn--green"
                onClick={handleStartBattle}
                style={{
                  minWidth: 200, height: 48, flex: '1 1 200px', fontSize: '1.8rem', fontFamily: 'var(--font-title)',
                  boxShadow: '0 0 15px rgba(0, 255, 65, 0.2)'
                }}
              >
                {mode === 'online' ? '[ LAUNCH NETWORK MATCH ]' : '[ INITIATE SIMULATION ]'}
              </button>
            </div>

          </div>

        </div>
      </div>
      
      <ApiDocsModal isOpen={isDocsOpen} onClose={() => setIsDocsOpen(false)} allowedAPIs={selectedChar.allowedAPIs} />
      
      {/* Preview Modal removed */}
    </div>
  );
};

export default CharSelectScreen;
