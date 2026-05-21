import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { characters } from '../data/characters';
import type { Character } from '../data/characters';
import { loadPlayerState, savePlayerState, getBulletCode } from '../data/playerState';

import { PixelShipPreview } from '../components/PixelShipPreview';
import { ApiDocsModal } from '../components/editor/ApiDocsModal';
import { BulletPreview } from '../components/editor/BulletPreview';

// Custom component for dynamic stat indicators
const StatRow = ({ label, value, max = 100, variant }: { label: string; value: number; max?: number; variant: 'cyan' | 'pink' | 'emerald' | 'amber' }) => {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)', letterSpacing: 1 }}>
        <span>{label}</span>
        <span style={{ color: `var(--color-accent-${variant})`, fontWeight: 'bold' }}>{value} / {max}</span>
      </div>
      <div className="status-progress-bar" style={{ height: 6 }}>
        <div className={`status-progress-bar__fill status-progress-bar__fill--${variant}`} style={{ width: `${pct}%` }} />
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
    <div className="screen screen--scrollable">
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← Back</button>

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
          <h2 className="section-title" style={{ marginBottom: 4 }}>
            {mode === 'online' ? 'Tactical Matchmaking' : 'Offline Training Hangar'}
          </h2>
          <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)', letterSpacing: 2 }}>
            SELECT A COMBAT UNIT AND CONFIGURE AMMUNITION PROGRAMMING
          </span>
        </div>

        {/* 2-Column Hangar Grid */}
        <div className="dashboard-grid" style={{ flex: 1, flexWrap: 'wrap', alignItems: 'flex-start', alignContent: 'flex-start' }}>
          
          {/* Left Column: Hangar Bay (Compact Character List) */}
          <div className="glass-panel" style={{
            flex: '1 1 380px',
            display: 'flex',
            flexDirection: 'column',
            height: '68vh',
            padding: '20px 12px 20px 20px',
            boxSizing: 'border-box',
            overflow: 'hidden',
            alignSelf: 'flex-start',
            marginTop: 0
          }}>
            <div style={{
              fontFamily: 'var(--font-display)',
              fontSize: 11,
              letterSpacing: 2,
              color: 'var(--color-text-muted)',
              marginBottom: 12,
              borderBottom: '1px solid rgba(255,255,255,0.05)',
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
            alignSelf: 'flex-start',
            marginTop: 0
          }}>
            
            {/* Unit Info Card */}
            <div className="glass-panel" style={{
              padding: 24,
              display: 'flex',
              gap: 24,
              flexWrap: 'wrap',
              border: '1px solid rgba(0,229,255,0.15)'
            }}>
              {/* Unit Projection */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, flex: '1 1 180px' }}>
                <div style={{
                  padding: 16,
                  borderRadius: '50%',
                  background: 'rgba(0, 229, 255, 0.03)',
                  border: '1px dashed rgba(0, 229, 255, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '4px 4px 0px rgba(0, 229, 255, 0.2)'
                }}>
                  <PixelShipPreview 
                    shape={selectedChar.shape} 
                    color={selectedChar.color} 
                    pixelData={playerState.customSkins?.[selectedId]?.pixelData as number[]}
                    size={112} 
                  />
                </div>
                <button 
                  className="neon-btn neon-btn--cyan" 
                  onClick={() => navigate('editor', { view: 'PAINT', characterId: selectedId })} 
                  style={{ width: '100%', fontSize: 12, padding: '8px 0' }}
                >
                  ✎ PAINT SKIN
                </button>
                <div style={{ textAlign: 'center', marginTop: 4 }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, letterSpacing: 3, color: 'var(--color-text-primary)' }}>
                    {selectedChar.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                    {selectedChar.description}
                  </div>
                </div>
              </div>

              {/* Unit Diagnostics Sliders */}
              <div style={{ flex: '1.2 1 240px', display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'center' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)', borderBottom: '1px dashed rgba(255,255,255,0.1)', paddingBottom: 6 }}>
                  HARDWARE DOSSIER
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 24, marginTop: 12 }}>
                  <StatRow label="HULL INTEGRITY" value={stats.hp} max={200} variant="pink" />
                  <StatRow label="THRUST POWER" value={stats.speed} max={100} variant="cyan" />
                  <StatRow label="FIREPOWER" value={stats.power} max={100} variant="amber" />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)', letterSpacing: 1 }}>
                      <span>ALLOWED APIs</span>
                      <button 
                        onClick={() => setIsDocsOpen(true)}
                        style={{ background: 'transparent', border: '1px solid rgba(16,185,129,0.3)', padding: '2px 6px', color: 'var(--color-accent-emerald)', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}
                        className="hover-glow"
                      >
                        {stats.apis} ⓘ
                      </button>
                    </div>
                    <div className="status-progress-bar" style={{ height: 6 }}>
                      <div className="status-progress-bar__fill status-progress-bar__fill--emerald" style={{ width: `${Math.min(100, (stats.apis / 15) * 100)}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bullet Slots Config Area */}
            <div className="glass-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 6 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: 2, color: 'var(--color-text-muted)' }}>
                  BALLISTICS AMMUNITION REGISTRY
                </div>
                <button 
                  className="neon-btn" 
                  onClick={() => navigate('editor', { view: 'SCRIPT', characterId: selectedId })} 
                  style={{ fontSize: 10, padding: '4px 12px' }}
                >
                  ⚙ SCRIPT EDITOR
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
            <div className="glass-panel" style={{
              padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16,
              border: '1px dashed rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.02)'
            }}>
              {/* Online Passphrase */}
              {mode === 'online' ? (
                <div style={{ flex: '1 1 200px', minWidth: 200 }}>
                  <label style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-accent-emerald)', marginBottom: 6, display: 'block', fontWeight: 'bold' }}>
                    MATCHMAKING PASSPHRASE
                  </label>
                  <input
                    className="input-field"
                    type="text"
                    placeholder="ENTER CODES (EMPTY = RANDOM MATCH)"
                    value={passphrase}
                    onChange={e => setPassphrase(e.target.value)}
                    style={{ height: 38, padding: '8px 12px', fontSize: 12, border: '1px solid rgba(16,185,129,0.3)' }}
                  />
                </div>
              ) : (
                <div style={{ flex: '1 1 200px' }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: 1, color: 'var(--color-accent-emerald)', fontWeight: 700 }}>
                    LOCAL READY SIGNAL [STABLE]
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2 }}>
                    Ready to initiate offline tactical simulation sandbox.
                  </div>
                </div>
              )}

              {/* Action Trigger */}
              <button
                className="neon-btn neon-btn--emerald"
                onClick={handleStartBattle}
                style={{
                  minWidth: 200, height: 42, flex: '1 1 200px', fontSize: 12,
                  boxShadow: '0 0 15px rgba(16, 185, 129, 0.2)'
                }}
              >
                {mode === 'online' ? '🌐 LAUNCH NETWORK MATCH' : '⚔ INITIATE SIMULATION'}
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
