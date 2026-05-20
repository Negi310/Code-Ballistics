import { useState, useEffect, useRef } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import CodeEditor from '../components/CodeEditor';
import { GameManager } from '../game/GameManager';
import { loadPlayerState, savePlayerState } from '../data/playerState';

const EditorScreen = () => {
  const { goBack } = useNavigation();
  const [tab, setTab] = useState<'code' | 'skin'>('code');
  const [code, setCode] = useState('// Write your bullet logic here\nsetVelocity(0, -5);\n');
  const [skinColor, setSkinColor] = useState('#00e5ff');
  const [skinShape, setSkinShape] = useState<'triangle' | 'diamond' | 'hexagon'>('triangle');
  const [pixelData, setPixelData] = useState<number[]>(new Array(256).fill(-1));
  const [isDrawing, setIsDrawing] = useState(false);
  const [eraser, setEraser] = useState(false);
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

  // Load scratchpad code and skin on mount
  useEffect(() => {
    const savedCode = localStorage.getItem('code-ballistics-scratchpad');
    if (savedCode) setCode(savedCode);

    const state = loadPlayerState();
    const skin = state.customSkins[state.selectedCharacterId];
    if (skin && skin.pixelData) {
      setPixelData(skin.pixelData);
    }
  }, []);

  const updatePixel = (index: number) => {
    const newPixels = [...pixelData];
    newPixels[index] = eraser ? -1 : parseInt(skinColor.replace('#', '0x'), 16);
    setPixelData(newPixels);
  };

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
      shape: skinShape,
      pixelData: pixelData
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
    <div className="screen screen--scrollable">
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← Back</button>

      <div style={{ zIndex: 1, width: '100%', maxWidth: 900, minHeight: '85vh', padding: '72px 24px 48px', display: 'flex', flexDirection: 'column', gap: 16 }}>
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
          /* Pixel Skin Editor */
          <div className="glass-panel" style={{ padding: 24, display: 'flex', gap: 32, alignItems: 'flex-start', justifyContent: 'center', flexWrap: 'wrap' }}>
            {/* Left: Pixel Grid */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(16, 20px)', 
                gridTemplateRows: 'repeat(16, 20px)',
                gap: 1,
                background: 'rgba(255,255,255,0.1)',
                padding: 1,
                border: '1px solid var(--color-border)',
                cursor: 'crosshair',
                userSelect: 'none'
              }}
              onMouseLeave={() => setIsDrawing(false)}
              >
                {pixelData.map((colorIdx, i) => (
                  <div
                    key={i}
                    onMouseDown={() => {
                      setIsDrawing(true);
                      updatePixel(i);
                    }}
                    onMouseEnter={() => {
                      if (isDrawing) updatePixel(i);
                    }}
                    onMouseUp={() => setIsDrawing(false)}
                    style={{
                      width: 20,
                      height: 20,
                      background: colorIdx === -1 ? 'transparent' : colorIdx,
                      backgroundImage: colorIdx === -1 ? 'linear-gradient(45deg, #111 25%, transparent 25%), linear-gradient(-45deg, #111 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #111 75%), linear-gradient(-45deg, transparent 75%, #111 75%)' : 'none',
                      backgroundSize: '8px 8px',
                      backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px',
                      border: '1px solid rgba(255,255,255,0.05)'
                    }}
                  />
                ))}
              </div>
              <div style={{ fontSize: 10, color: 'var(--color-text-muted)', letterSpacing: 1 }}>16 x 16 RESOLUTION</div>
            </div>

            {/* Right: Controls & Preview */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24, minWidth: 280 }}>
              {/* Real-time Preview */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: 2, color: 'var(--color-text-muted)' }}>
                  REAL-TIME PREVIEW
                </div>
                <div style={{
                  width: 128, height: 128, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: 'rgba(0,0,0,0.6)', borderRadius: 12, border: '1px solid var(--color-border)',
                  boxShadow: '0 0 20px rgba(0,0,0,0.5)', overflow: 'hidden'
                }}>
                  <svg width="100" height="100" viewBox="0 0 16 16">
                    {pixelData.map((colorVal, i) => {
                      if (colorVal === -1) return null;
                      const x = i % 16;
                      const y = Math.floor(i / 16);
                      return (
                        <rect 
                          key={i} 
                          x={x} y={y} width="1.1" height="1.1" 
                          fill={colorVal === -1 ? 'transparent' : `#${colorVal.toString(16).padStart(6, '0')}`} 
                        />
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Color Selection */}
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 12 }}>
                  TOOLS & COLOR
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
                  <div 
                    onClick={() => setEraser(false)}
                    style={{ 
                      width: 48, height: 48, borderRadius: 8, cursor: 'pointer',
                      background: skinColor, border: !eraser ? '2px solid white' : '2px solid transparent',
                      boxShadow: !eraser ? `0 0 15px ${skinColor}` : 'none'
                    }} 
                  />
                  <button 
                    onClick={() => setEraser(true)}
                    className={`neon-btn ${eraser ? 'neon-btn--active' : ''}`}
                    style={{ 
                      width: 80, height: 48, fontSize: 10, padding: 0,
                      border: eraser ? '1px solid white' : '1px solid var(--color-border)',
                    }}
                  >
                     ERASER 
                  </button>
                </div>
                <input
                  type="color"
                  value={skinColor}
                  onChange={e => { setSkinColor(e.target.value); setEraser(false); }}
                  style={{ width: '100%', height: 32, border: 'none', borderRadius: 4, cursor: 'pointer', background: 'rgba(255,255,255,0.05)' }}
                />
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <button className="neon-btn neon-btn--rose" style={{ fontSize: 11 }} onClick={() => {
                  if(window.confirm('グリッドをクリアしますか？')) setPixelData(new Array(256).fill(-1));
                }}>
                  CLEAR GRID
                </button>
                <button className="neon-btn neon-btn--emerald" onClick={handleSaveSkin}>
                  💾 SAVE SKIN
                </button>
              </div>

              {testResult && (
                <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--color-accent-cyan)', animation: 'fadeIn 0.3s' }}>
                  {testResult}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EditorScreen;
