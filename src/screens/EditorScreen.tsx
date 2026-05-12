import { useState, useEffect, useRef } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import CodeEditor from '../components/CodeEditor';
import { GameManager } from '../game/GameManager';

const EditorScreen = () => {
  const { goBack } = useNavigation();
  const [tab, setTab] = useState<'code' | 'skin'>('code');
  const [code, setCode] = useState('// Write your bullet logic here\nsetVelocity(0, -5);\n');
  const [skinColor, setSkinColor] = useState('#00e5ff');
  const [skinShape, setSkinShape] = useState<'triangle' | 'diamond' | 'hexagon'>('triangle');
  const [testResult, setTestResult] = useState<string>('');

  const previewRef = useRef<HTMLDivElement>(null);
  const gameManagerRef = useRef<GameManager | null>(null);

  const shapes = ['triangle', 'diamond', 'hexagon'] as const;

  // Initialize GameManager for preview
  useEffect(() => {
    if (tab === 'code' && previewRef.current && !gameManagerRef.current) {
      const gm = new GameManager(previewRef.current);
      gm.init().then(() => {
        // start with an empty safe code so it runs
        gm.start('');
      });
      gameManagerRef.current = gm;
    }

    return () => {
      // Cleanup happens when unmounting or switching tabs
      if (gameManagerRef.current && tab !== 'code') {
        gameManagerRef.current.destroy();
        gameManagerRef.current = null;
      }
    };
  }, [tab]);

  // Handle unmount cleanup
  useEffect(() => {
    return () => {
      if (gameManagerRef.current) {
        gameManagerRef.current.destroy();
      }
    };
  }, []);

  // Load scratchpad code on mount
  useEffect(() => {
    const saved = localStorage.getItem('code-ballistics-scratchpad');
    if (saved) setCode(saved);
  }, []);

  const handleTestFire = () => {
    if (gameManagerRef.current) {
      gameManagerRef.current.start(code);
      gameManagerRef.current.fireBullet();
      setTestResult('Test shot fired!');
      setTimeout(() => setTestResult(''), 3000);
    }
  };

  const handleSave = () => {
    localStorage.setItem('code-ballistics-scratchpad', code);
    setTestResult('Saved to scratchpad!');
    setTimeout(() => setTestResult(''), 3000);
  };

  const handleSaveSkin = () => {
    const state = loadPlayerState();
    const characterId = state.selectedCharacterId;
    if (!state.customSkins) state.customSkins = {};
    state.customSkins[characterId] = { 
      color: parseInt(skinColor.replace('#', '0x'), 16), 
      shape: skinShape 
    };
    savePlayerState(state);
    setTestResult(`Skin saved for ${characterId}!`);
    setTimeout(() => setTestResult(''), 3000);
  };

  const renderShapePreview = (shape: string, color: string, size: number) => {
    const half = size / 2;
    let points = '';
    if (shape === 'triangle') points = `${half},4 ${size - 4},${size - 4} 4,${size - 4}`;
    else if (shape === 'diamond') points = `${half},4 ${size - 4},${half} ${half},${size - 4} 4,${half}`;
    else {
      const r = half - 4;
      points = Array.from({ length: 6 }, (_, i) => {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        return `${half + r * Math.cos(angle)},${half + r * Math.sin(angle)}`;
      }).join(' ');
    }
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <polygon points={points} fill={color} opacity={0.8}
          stroke={color} strokeWidth={2} filter={`drop-shadow(0 0 10px ${color})`} />
      </svg>
    );
  };

  return (
    <div className="screen">
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← Back</button>

      <div style={{ zIndex: 1, width: '100%', maxWidth: 900, height: '85vh', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h2 className="section-title">Editor</h2>

        {/* Tab bar */}
        <div className="tab-bar" style={{ maxWidth: 300, alignSelf: 'center' }}>
          <button className={`tab-bar__item ${tab === 'code' ? 'tab-bar__item--active' : ''}`} onClick={() => setTab('code')}>
            Bullet Code
          </button>
          <button className={`tab-bar__item ${tab === 'skin' ? 'tab-bar__item--active' : ''}`} onClick={() => setTab('skin')}>
            Skin Editor
          </button>
        </div>

        {tab === 'code' ? (
          /* Bullet code editor & Preview */
          <div style={{ flex: 1, display: 'flex', gap: 16 }}>
            {/* Editor Side */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="glass-panel" style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column' }}>
                <div style={{ flex: 1, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                  <CodeEditor code={code} onChange={setCode} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <button className="neon-btn neon-btn--cyan" style={{ minWidth: 160 }} onClick={handleTestFire}>
                  ▶ Test Fire
                </button>
                <button className="neon-btn neon-btn--emerald" style={{ minWidth: 160 }} onClick={handleSave}>
                  💾 Save
                </button>
              </div>
              {testResult && (
                <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--color-accent-cyan)' }}>
                  {testResult}
                </div>
              )}
            </div>
            
            {/* Preview Side */}
            <div className="glass-panel" style={{ width: 350, padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', overflow: 'hidden' }}>
              <h3 style={{ fontSize: 12, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 12 }}>PREVIEW</h3>
              <div style={{ 
                width: 300, 
                height: 375, 
                backgroundColor: '#0a0a0a', 
                borderRadius: 8, 
                overflow: 'hidden',
                border: '1px solid var(--color-border)',
                position: 'relative'
              }}>
                <div 
                  ref={previewRef}
                  style={{ 
                    width: 800, 
                    height: 1000, 
                    transform: 'scale(0.375)', 
                    transformOrigin: 'top left',
                  }} 
                />
              </div>
              <div style={{ marginTop: 12, fontSize: 10, color: 'var(--color-text-muted)', textAlign: 'center' }}>
                Use [Space] to fire manually in preview
              </div>
            </div>
          </div>
        ) : (
          /* Skin editor */
          <div className="glass-panel" style={{ flex: 1, padding: 32, display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'center' }}>
            {/* Preview */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, letterSpacing: 2, color: 'var(--color-text-muted)' }}>
                PREVIEW
              </div>
              <div style={{
                width: 200, height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'rgba(0,0,0,0.4)', borderRadius: 16, border: '1px solid var(--color-border)',
              }}>
                {renderShapePreview(skinShape, skinColor, 120)}
              </div>
            </div>

            {/* Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24, minWidth: 250 }}>
              {/* Color */}
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 8 }}>
                  COLOR
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <input
                    type="color"
                    value={skinColor}
                    onChange={e => setSkinColor(e.target.value)}
                    style={{ width: 48, height: 48, border: 'none', borderRadius: 8, cursor: 'pointer', background: 'none' }}
                  />
                  <input
                    className="input-field"
                    value={skinColor}
                    onChange={e => setSkinColor(e.target.value)}
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 14 }}
                  />
                </div>
              </div>

              {/* Shape */}
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 8 }}>
                  SHAPE
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  {shapes.map(s => (
                    <button
                      key={s}
                      className={`card ${skinShape === s ? 'card--selected' : ''}`}
                      onClick={() => setSkinShape(s)}
                      style={{ cursor: 'pointer', padding: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}
                    >
                      {renderShapePreview(s, skinColor, 40)}
                      <span style={{ fontSize: 11, color: 'var(--color-text-secondary)', textTransform: 'capitalize' }}>{s}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button className="neon-btn neon-btn--emerald" style={{ marginTop: 8 }} onClick={handleSaveSkin}>
                💾 Save Skin
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EditorScreen;
