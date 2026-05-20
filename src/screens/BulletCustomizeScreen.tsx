import { useState, useEffect, useRef } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { getCharacterById } from '../data/characters';
import { loadPlayerState, savePlayerState } from '../data/playerState';
import CodeEditor from '../components/CodeEditor';
import GameCanvas, { type GameCanvasRef } from '../components/GameCanvas';
import BattleOverlay from '../components/BattleOverlay';

const BulletCustomizeScreen = () => {
  const { goBack, params } = useNavigation();
  const characterId = params.characterId || 'striker';
  const slot = params.bulletSlot ?? 0;
  const char = getCharacterById(characterId);
  const presets = char?.defaultBullets || [];

  const [playerState, setPlayerState] = useState(() => loadPlayerState());
  const config = playerState.bulletConfigs[characterId]?.[slot];
  
  const [useDefault, setUseDefault] = useState(config?.useDefault ?? true);
  const [presetIndex, setPresetIndex] = useState(config?.presetIndex ?? slot);
  const [customCode, setCustomCode] = useState(config?.customCode ?? '');

  // Tab: 'code' or 'skin'
  const [tab, setTab] = useState<'code' | 'skin'>('code');

  // Skin states
  const [skinColor, setSkinColor] = useState('#00e5ff');
  const [skinShape] = useState<'rect'>('rect');
  const [pixelData, setPixelData] = useState<(number | string)[]>(new Array(256).fill(-1));
  const [isDrawing, setIsDrawing] = useState(false);
  const [eraser, setEraser] = useState(false);
  const [brushSize, setBrushSize] = useState(1);

  // Test / Preview states
  const [testResult, setTestResult] = useState<string>('');
  const [showPreview, setShowPreview] = useState(false);
  const [compressionSlider, setCompressionSlider] = useState(0);
  
  const gameCanvasRef = useRef<GameCanvasRef>(null);

  const [gameState, setGameState] = useState({
    playerHp: 100,
    enemyHp: 100,
    playerCost: 0,
    selectedSlot: 0,
    unlockedSlots: 1,
    compression: 0,
    playerCharge: 0
  });

  const handleStateUpdate = (state: any) => {
    setGameState(state);
  };

  // Load custom skin on mount
  useEffect(() => {
    const skin = playerState.customSkins?.[characterId];
    if (skin && skin.pixelData) {
      setPixelData(skin.pixelData);
      if (skin.color) {
        setSkinColor('#' + skin.color.toString(16).padStart(6, '0'));
      }
    }
  }, [playerState, characterId]);

  // Sync bullet configs automatically when bullet editor changes
  useEffect(() => {
    const newState = { ...playerState };
    if (!newState.bulletConfigs[characterId]) {
      newState.bulletConfigs[characterId] = [
        { useDefault: true, presetIndex: 0, customCode: '' },
        { useDefault: true, presetIndex: 1, customCode: '' },
        { useDefault: true, presetIndex: 2, customCode: '' },
      ];
    }
    newState.bulletConfigs[characterId][slot] = { useDefault, presetIndex, customCode };
    setPlayerState(newState);
    savePlayerState(newState);
  }, [useDefault, presetIndex, customCode]);

  const updatePixel = (index: number) => {
    setPixelData(prev => {
      const newPixels = [...prev];
      const cx = index % 16;
      const cy = Math.floor(index / 16);
      const half = Math.floor(brushSize / 2);
      for(let dy = -half; dy < brushSize - half; dy++) {
        for(let dx = -half; dx < brushSize - half; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x >= 0 && x < 16 && y >= 0 && y < 16) {
            newPixels[y * 16 + x] = eraser ? -1 : skinColor;
          }
        }
      }
      
      setShowPreview(true);
      if (gameCanvasRef.current) {
        gameCanvasRef.current.updateSkin(newPixels as any, parseInt(skinColor.replace('#', '0x'), 16), skinShape);
      }
      return newPixels;
    });
  };

  const handleTestFire = () => {
    setShowPreview(true);
    if (gameCanvasRef.current) {
      setTimeout(() => {
        gameCanvasRef.current?.fireBullet(0);
        gameCanvasRef.current?.setCompression(compressionSlider);
      }, 50);
      setTestResult('Test shot fired!');
      setTimeout(() => setTestResult(''), 3000);
    }
  };

  const handleSaveSkin = () => {
    const newState = { ...playerState };
    if (!newState.customSkins) newState.customSkins = {};
    newState.customSkins[characterId] = { 
      color: parseInt(skinColor.replace('#', '0x'), 16), 
      shape: skinShape,
      pixelData: pixelData
    };
    setPlayerState(newState);
    savePlayerState(newState);
    setTestResult('Skin saved successfully!');
    setTimeout(() => setTestResult(''), 3000);
  };

  // Switch to skin preview on tab activation
  useEffect(() => {
    if (tab === 'skin') {
      setShowPreview(true);
      setTimeout(() => {
        if (gameCanvasRef.current) {
          gameCanvasRef.current.updateSkin(pixelData, parseInt(skinColor.replace('#', '0x'), 16), skinShape);
        }
      }, 50);
    }
  }, [tab]);

  const currentCode = useDefault ? (presets[presetIndex]?.code || '') : customCode;

  return (
    <div className="screen screen--scrollable">
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← Back</button>

      <div style={{ zIndex: 1, width: '100%', maxWidth: 900, minHeight: '85vh', padding: '72px 24px 48px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h2 className="section-title" style={{ fontSize: 24, textAlign: 'center', marginBottom: 0 }}>
          Bullet Slot {slot + 1} — {char?.name || 'Unknown'}
        </h2>

        {/* Tab bar */}
        <div className="tab-bar" style={{ maxWidth: 300, alignSelf: 'center' }}>
          <button className={`tab-bar__item ${tab === 'code' ? 'tab-bar__item--active' : ''}`} onClick={() => setTab('code')}>
            Bullet Code
          </button>
          <button className={`tab-bar__item ${tab === 'skin' ? 'tab-bar__item--active' : ''}`} onClick={() => setTab('skin')}>
            Skin Editor
          </button>
        </div>

        <div style={{ flex: 1, display: 'flex', gap: 16 }}>
          {/* Left Panel: Code/Presets or Skin Grid */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {tab === 'code' ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Available APIs */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center', padding: '0 8px' }}>
                  <span style={{ fontSize: 10, color: 'var(--color-text-muted)', fontFamily: 'var(--font-display)', letterSpacing: 1 }}>
                    AVAILABLE APIs:
                  </span>
                  {char?.allowedAPIs.map(api => (
                    <span key={api} className="badge" style={{ fontSize: 9, padding: '2px 6px' }}>{api}</span>
                  ))}
                </div>

                {/* Sub-tab: Default vs Custom */}
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', margin: '4px 0' }}>
                  <button 
                    className={`neon-btn ${useDefault ? 'neon-btn--active' : ''}`}
                    onClick={() => setUseDefault(true)}
                    style={{ padding: '6px 16px', fontSize: 10 }}
                  >
                    Default Preset
                  </button>
                  <button 
                    className={`neon-btn ${!useDefault ? 'neon-btn--active' : ''}`}
                    onClick={() => setUseDefault(false)}
                    style={{ padding: '6px 16px', fontSize: 10 }}
                  >
                    Custom Code
                  </button>
                </div>

                {useDefault ? (
                  /* Presets list (scrolling list for compact 2-column) */
                  <div style={{ 
                    flex: 1, 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: 10, 
                    overflowY: 'auto', 
                    maxHeight: 320,
                    padding: '4px 8px 4px 4px',
                    border: '1px solid var(--color-border)',
                    borderRadius: 8,
                    background: 'rgba(0,0,0,0.2)'
                  }}>
                    {presets.map((preset, i) => (
                      <button
                        key={i}
                        className={`card ${presetIndex === i ? 'card--selected' : ''}`}
                        onClick={() => setPresetIndex(i)}
                        style={{ cursor: 'pointer', width: '100%', textAlign: 'left', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}
                      >
                        <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 600, color: 'var(--color-text-primary)' }}>
                          {preset.name}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--color-text-secondary)' }}>
                          {preset.description}
                        </div>
                        <code style={{
                          display: 'block', fontSize: 9, color: 'var(--color-accent-cyan)',
                          fontFamily: 'var(--font-mono)', background: 'rgba(0,0,0,0.3)',
                          padding: '6px 10px', borderRadius: 4, marginTop: 4, width: '100%', boxSizing: 'border-box',
                          overflowX: 'auto', whiteSpace: 'nowrap'
                        }}>
                          {preset.code}
                        </code>
                      </button>
                    ))}
                  </div>
                ) : (
                  /* Custom Code Editor */
                  <div className="glass-panel" style={{ flex: 1, padding: 12, display: 'flex', flexDirection: 'column' }}>
                    <div style={{ flex: 1, minHeight: 280, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                      <CodeEditor code={customCode} onChange={setCustomCode} />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* SKIN Editor */
              <div className="glass-panel" style={{ flex: 1, padding: 24, display: 'flex', gap: 24, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
                {/* Left: Pixel Grid */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(16, 18px)', 
                    gridTemplateRows: 'repeat(16, 18px)',
                    gap: 1,
                    background: 'rgba(255,255,255,0.1)',
                    padding: 1,
                    border: '1px solid var(--color-border)',
                    cursor: 'crosshair',
                    userSelect: 'none'
                  }}
                  onMouseLeave={() => setIsDrawing(false)}
                  >
                    {pixelData.map((colorIdx, i) => {
                      const isEven = ((i % 16) + Math.floor(i / 16)) % 2 === 0;
                      const emptyColor = isEven ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.1)';
                      return (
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
                            width: 18,
                            height: 18,
                            background: colorIdx === -1 ? emptyColor : (typeof colorIdx === 'number' ? `#${colorIdx.toString(16).padStart(6, '0')}` : colorIdx),
                            border: '1px solid rgba(255,255,255,0.05)'
                          }}
                        />
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--color-text-muted)', letterSpacing: 1 }}>16 x 16 RESOLUTION</div>
                </div>

                {/* Right: Controls */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 200, flex: 1 }}>


                  {/* Color Selection */}
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 8 }}>
                      TOOLS & COLOR
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
                      <div 
                        onClick={() => setEraser(false)}
                        style={{ 
                          width: 36, height: 36, borderRadius: 8, cursor: 'pointer',
                          background: skinColor, border: !eraser ? '2px solid white' : '2px solid transparent',
                          boxShadow: !eraser ? `0 0 15px ${skinColor}` : 'none'
                        }} 
                      />
                      <button 
                        onClick={() => setEraser(true)}
                        className={`neon-btn ${eraser ? 'neon-btn--active' : ''}`}
                        style={{ 
                          width: 70, height: 36, fontSize: 9, padding: 0,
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
                      style={{ width: '100%', height: 28, border: 'none', borderRadius: 4, cursor: 'pointer', background: 'rgba(255,255,255,0.05)' }}
                    />
                  </div>

                  {/* Brush Size */}
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 8 }}>
                      BRUSH SIZE
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {[1, 2, 3].map(size => (
                        <button 
                          key={size}
                          onClick={() => setBrushSize(size)}
                          className={`neon-btn ${brushSize === size ? 'neon-btn--active' : ''}`}
                          style={{ flex: 1, padding: '4px', fontSize: 10 }}
                        >
                          {size}x{size}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <button className="neon-btn neon-btn--rose" style={{ fontSize: 10, padding: '6px 12px' }} onClick={() => {
                      if(window.confirm('グリッドをクリアしますか？')) {
                        const cleared = new Array(256).fill(-1);
                        setPixelData(cleared);
                        if (gameCanvasRef.current) {
                          gameCanvasRef.current.updateSkin(cleared, parseInt(skinColor.replace('#', '0x'), 16), skinShape);
                        }
                      }
                    }}>
                      CLEAR GRID
                    </button>
                    <button className="neon-btn neon-btn--emerald" style={{ fontSize: 10, padding: '6px 12px' }} onClick={handleSaveSkin}>
                      💾 SAVE SKIN
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Actions */}
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 4 }}>
              {tab === 'code' && (
                <button className="neon-btn neon-btn--cyan" style={{ minWidth: 140 }} onClick={handleTestFire}>
                  ▶ Test Fire
                </button>
              )}
              <button className="neon-btn neon-btn--emerald" style={{ minWidth: 140 }} onClick={goBack}>
                ✓ Save & Back
              </button>
            </div>
            {testResult && (
              <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--color-accent-cyan)' }}>
                {testResult}
              </div>
            )}
          </div>

          {/* Right Panel: Shared GameCanvas Preview */}
          {tab === 'code' && (
            <div className="glass-panel" style={{ width: 350, padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', overflow: 'hidden' }}>
            <h3 style={{ fontSize: 12, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 12 }}>PREVIEW</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', width: '100%', marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--color-text-muted)' }}>
                <span>Distance</span>
                <span>{Math.round((0.4 - compressionSlider) / 0.4 * 100)}%</span>
              </div>
              <input 
                type="range" 
                min="0" max="0.4" step="0.01" 
                value={compressionSlider} 
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setCompressionSlider(val);
                  if (gameCanvasRef.current) {
                    gameCanvasRef.current.setCompression(val);
                  }
                }} 
                style={{ width: '100%', marginTop: 4 }}
              />
            </div>

            <div style={{ 
              width: '100%', 
              height: 400, 
              backgroundColor: '#0a0a0a', 
              borderRadius: 8, 
              overflow: 'hidden',
              border: '1px solid var(--color-border)',
              position: 'relative'
            }}>
              <div style={{ opacity: showPreview ? 1 : 0, transition: 'opacity 0.3s', width: '100%', height: '100%' }}>
                <GameCanvas 
                  ref={gameCanvasRef}
                  playerCodes={[currentCode, '', '']} 
                  isRunning={true} 
                  playerColor={parseInt(skinColor.replace('#', '0x'), 16)} 
                  playerShape={skinShape}
                  playerPixelData={pixelData}
                  isPreview={true}
                  onStateUpdate={handleStateUpdate}
                />
                <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transform: 'scale(0.5)', transformOrigin: 'top left', width: '200%', height: '200%' }}>
                  <BattleOverlay gameState={gameState} characterName="PREVIEW" hideHpBars={true} />
                </div>
              </div>
              {!showPreview && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0a0a', zIndex: 20 }}>
                  <span style={{ color: 'var(--color-text-muted)', fontSize: 12, letterSpacing: 1 }}>
                    {tab === 'skin' ? 'Draw to preview skin instantly' : 'Click [Test Fire] to preview'}
                  </span>
                </div>
              )}
            </div>
            <div style={{ marginTop: 12, fontSize: 10, color: 'var(--color-text-muted)', textAlign: 'center' }}>
              Use [Space] to fire manually in preview
            </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BulletCustomizeScreen;
