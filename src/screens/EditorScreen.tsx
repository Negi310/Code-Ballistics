import { useState, useEffect, useRef } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import CodeEditor from '../components/CodeEditor';
import GameCanvas, { type GameCanvasRef } from '../components/GameCanvas';
import BattleOverlay from '../components/BattleOverlay';
import BulletDocs from '../components/BulletDocs';
import { loadPlayerState, savePlayerState } from '../data/playerState';

interface LogMessage {
  text: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
}

const standardPresets = [
  {
    name: 'Straight Shot (Default)',
    desc: 'Basic forward linear bullet trajectory',
    code: `// 直進弾のコード
const speed = 5;
const angle = 0;
bullet.vx = Math.cos(angle) * speed;
bullet.vy = Math.sin(angle) * speed;`
  },
  {
    name: 'Sinusoidal Wave',
    desc: 'Waves dynamically up and down using sine math',
    code: `// サイン波を描く弾のコード
if (!bullet.ticks) bullet.ticks = 0;
bullet.ticks++;

const baseSpeed = 4;
const waveFreq = 0.1;
const waveAmp = 3;

bullet.vx = baseSpeed;
bullet.vy = Math.cos(bullet.ticks * waveFreq) * waveAmp;`
  },
  {
    name: 'Helix Orbit Spiral',
    desc: 'Spiral orbits spreading outwards dynamically',
    code: `// らせん軌道の弾のコード
if (!bullet.ticks) bullet.ticks = 0;
bullet.ticks++;

const r = bullet.ticks * 0.5;
const theta = bullet.ticks * 0.15;

// 相対座標で軌道を制御
bullet.x = bullet.startX + Math.cos(theta) * r;
bullet.y = bullet.startY + Math.sin(theta) * r;`
  }
];

const EditorScreen = () => {
  const { goBack } = useNavigation();
  const [code, setCode] = useState(() => {
    return localStorage.getItem('code-ballistics-scratchpad') || standardPresets[0].code;
  });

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
  const [compressionSlider, setCompressionSlider] = useState(0.1);
  
  const gameCanvasRef = useRef<GameCanvasRef>(null);

  // Diagnostic Logs Console
  const [logs, setLogs] = useState<LogMessage[]>([
    { text: 'Scratchpad sandbox diagnostic active.', type: 'success', timestamp: '00:00:00' },
    { text: 'Compiler check level: STANDALONE.', type: 'info', timestamp: '00:00:00' }
  ]);

  const addLog = (text: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    const time = new Date().toTimeString().split(' ')[0];
    setLogs(prev => [...prev.slice(-30), { text, type, timestamp: time }]);
  };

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
      
      if (gameCanvasRef.current) {
        gameCanvasRef.current.updateSkin(newPixels as any, parseInt(skinColor.replace('#', '0x'), 16), skinShape);
      }
      return newPixels;
    });
  };

  const handleTestFire = () => {
    addLog(`Initiating test shot with current scratchpad code...`, 'info');
    if (gameCanvasRef.current) {
      setTimeout(() => {
        gameCanvasRef.current?.fireBullet(0);
        gameCanvasRef.current?.setCompression(compressionSlider);
      }, 50);
      setTestResult('Test shot fired!');
      setTimeout(() => setTestResult(''), 3000);
    }
  };

  const handleSave = () => {
    localStorage.setItem('code-ballistics-scratchpad', code);
    addLog(`[COMPILE SUCCESS] Code written to scratchpad memory buffer.`, 'success');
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
      pixelData: pixelData as any
    };
    savePlayerState(state);
    addLog(`Hull matrix compiled for local frame ${characterId}.`, 'success');
    setTestResult(`Skin saved for ${characterId}!`);
    setTimeout(() => setTestResult(''), 3000);
  };

  useEffect(() => {
    if (tab === 'skin') {
      setTimeout(() => {
        if (gameCanvasRef.current) {
          gameCanvasRef.current.updateSkin(pixelData as any, parseInt(skinColor.replace('#', '0x'), 16), skinShape);
        }
      }, 50);
      addLog(`Entering Hull Matrix paint studio.`, 'info');
    } else {
      addLog(`IDE Workspace recovered. Compiler: STABLE.`, 'info');
    }
  }, [tab]);

  // Load custom skin on mount
  useEffect(() => {
    const state = loadPlayerState();
    const characterId = state.selectedCharacterId;
    const skin = state.customSkins?.[characterId];
    if (skin && skin.pixelData) {
      setPixelData(skin.pixelData);
      if (skin.color) {
        setSkinColor('#' + skin.color.toString(16).padStart(6, '0'));
      }
    }
    addLog(`Standalone workspace linked. Selected Core: ${characterId}.`, 'info');
  }, []);

  return (
    <div className="screen screen--scrollable" style={{ padding: 0 }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← Back to Portal</button>

      <div style={{
        zIndex: 1,
        width: '100%',
        maxWidth: '100%',
        minHeight: '95vh',
        padding: '64px 32px 32px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        boxSizing: 'border-box'
      }}>
        
        {/* Top Header bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 12 }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, letterSpacing: 2, margin: 0, textTransform: 'uppercase', color: 'var(--color-text-primary)' }}>
              Standalone Training IDE & Lab
            </h2>
            <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)', letterSpacing: 1.5 }}>
              PROTOTYPE EXPERIMENTAL TRAJECTORIES AND SHIP DESIGNS
            </span>
          </div>

          <div className="tab-bar" style={{ minWidth: 260 }}>
            <button className={`tab-bar__item ${tab === 'code' ? 'tab-bar__item--active' : ''}`} onClick={() => setTab('code')}>
              Scratchpad IDE
            </button>
            <button className={`tab-bar__item ${tab === 'skin' ? 'tab-bar__item--active' : ''}`} onClick={() => setTab('skin')}>
              Skin Painter
            </button>
          </div>
        </div>

        {/* 3-Column IDE Layout */}
        {tab === 'code' ? (
          <div className="dashboard-grid" style={{ flex: 1 }}>
            
            {/* Left Column: Preset Loader & Diagnostic Logs */}
            <div style={{ flex: '0 0 300px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              
              {/* Preset Quick-Load panel */}
              <div className="glass-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 6 }}>
                  QUICK LOAD TEMPLATES
                </div>
                {standardPresets.map((preset, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setCode(preset.code);
                      addLog(`Loaded preset: ${preset.name}`, 'warning');
                    }}
                    style={{
                      cursor: 'pointer',
                      padding: '10px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.2)',
                      border: '1px solid rgba(255,255,255,0.05)',
                      color: 'var(--color-text-secondary)',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 'bold', color: 'var(--color-accent-cyan)' }}>
                      {preset.name.split(' ')[0]}
                    </span>
                    <span style={{ fontSize: 9, color: 'var(--color-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: 230 }}>
                      {preset.desc}
                    </span>
                  </button>
                ))}
              </div>

              {/* Diagnostic Terminal console */}
              <div className="glass-panel" style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 250 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-accent-cyan)', borderBottom: '1px dashed rgba(0,229,255,0.2)', paddingBottom: 6, display: 'flex', justifyContent: 'space-between' }}>
                  <span>COMPILE WORKFLOW LOGS</span>
                  <span className="pulse">●</span>
                </div>
                <div className="debug-terminal" style={{ flex: 1, height: '100%' }}>
                  {logs.map((log, idx) => (
                    <div key={idx} className={`debug-terminal__line debug-terminal__line--${log.type}`}>
                      <span style={{ color: 'var(--color-text-muted)', marginRight: 6 }}>[{log.timestamp}]</span>
                      {log.text}
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Center Column: Monaco Code Editor */}
            <div style={{ flex: '1 1 500px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              
              {/* Workspace Monaco Panel */}
              <div className="glass-panel" style={{ flex: 1, padding: 12, display: 'flex', flexDirection: 'column', minHeight: 400 }}>
                <div style={{ flex: 1, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                  <CodeEditor code={code} onChange={setCode} />
                </div>
              </div>

              {/* Control Action Toolbar */}
              <div className="glass-panel" style={{ padding: 14, display: 'flex', gap: 12, justifyContent: 'flex-end', alignItems: 'center' }}>
                {testResult && (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-accent-cyan)', marginRight: 'auto' }}>
                    {testResult}
                  </span>
                )}
                <button
                  className="neon-btn neon-btn--cyan"
                  style={{ minWidth: 130, height: 36, fontSize: 11 }}
                  onClick={handleSave}
                >
                  💾 SAVE TEMPLATE
                </button>
                <button
                  className="neon-btn neon-btn--amber"
                  style={{ minWidth: 120, height: 36, fontSize: 11 }}
                  onClick={handleTestFire}
                >
                  ⚡ TEST SHOT
                </button>
              </div>

            </div>

            {/* Right Column: Simulator Sandbox & API documentation stack */}
            <div style={{ flex: '0 0 460px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              
              {/* Simulator sandbox panel */}
              <div className="glass-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px dashed rgba(255,255,255,0.05)', paddingBottom: 6 }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)' }}>SANDBOX PROJECTION</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--color-accent-cyan)' }}>COMPRESSION</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <input 
                    type="range" 
                    min="0" max="0.4" step="0.01" 
                    className="slider"
                    value={compressionSlider} 
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setCompressionSlider(val);
                      if (gameCanvasRef.current) {
                        gameCanvasRef.current.setCompression(val);
                      }
                    }} 
                    style={{ flex: 1 }}
                  />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-accent-cyan)', minWidth: 42, textAlign: 'right' }}>
                    {Math.round((0.4 - compressionSlider) / 0.4 * 100)}%
                  </span>
                </div>

                <div style={{ 
                  width: '100%', 
                  height: 200, 
                  backgroundColor: '#05060f', 
                  borderRadius: 6, 
                  overflow: 'hidden',
                  border: '1px solid rgba(0,229,255,0.15)',
                  position: 'relative'
                }}>
                  <div style={{ width: '100%', height: '100%' }}>
                    <GameCanvas 
                      ref={gameCanvasRef}
                      playerCodes={[code, '', '']} 
                      isRunning={true} 
                      playerColor={parseInt(skinColor.replace('#', '0x'), 16)} 
                      playerShape={skinShape}
                      playerPixelData={pixelData as any}
                      isPreview={true}
                      onStateUpdate={handleStateUpdate}
                    />
                    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transform: 'scale(0.5)', transformOrigin: 'top left', width: '200%', height: '200%' }}>
                      <BattleOverlay gameState={gameState} characterName="LAB_SYS" hideHpBars={true} />
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 9, color: 'var(--color-text-muted)', textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
                  PRESS [SPACE] IN SANDBOX TO MANUAL-FIRE
                </div>
              </div>

              {/* Stacked API Documentation */}
              <div className="glass-panel" style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 250, maxHeight: 380, overflow: 'hidden' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 6 }}>
                  INTEGRATED API REFERENCE
                </div>
                <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
                  <BulletDocs />
                </div>
              </div>

            </div>

          </div>
        ) : (
          /* Skin painter Workspace (2-Column Grid Layout) */
          <div className="dashboard-grid" style={{ flex: 1 }}>
            
            {/* Left Paint Grid Panel */}
            <div className="glass-panel" style={{ flex: '1 1 500px', padding: 24, display: 'flex', gap: 32, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(16, 22px)', 
                  gridTemplateRows: 'repeat(16, 22px)',
                  gap: 1,
                  background: 'rgba(255,255,255,0.08)',
                  padding: 2,
                  border: '1px solid rgba(0,229,255,0.3)',
                  borderRadius: 6,
                  cursor: 'crosshair',
                  userSelect: 'none',
                  boxShadow: '0 0 15px rgba(0,229,255,0.05)'
                }}
                onMouseLeave={() => setIsDrawing(false)}
                >
                  {pixelData.map((colorIdx, i) => {
                    const isEven = ((i % 16) + Math.floor(i / 16)) % 2 === 0;
                    const emptyColor = isEven ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.08)';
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
                          width: 22,
                          height: 22,
                          background: colorIdx === -1 ? emptyColor : (typeof colorIdx === 'number' ? `#${colorIdx.toString(16).padStart(6, '0')}` : colorIdx),
                          border: '1px solid rgba(255,255,255,0.02)'
                        }}
                      />
                    );
                  })}
                </div>
                <div style={{ fontSize: 9, color: 'var(--color-text-muted)', letterSpacing: 2, fontFamily: 'var(--font-mono)' }}>16 x 16 VECTOR RESOLUTION</div>
              </div>

              {/* Painting controllers */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 200, flex: 1 }}>
                
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 8 }}>
                    BRUSH PALETTE
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                    <div 
                      onClick={() => {
                        setEraser(false);
                        addLog('Paint Brush selected.', 'info');
                      }}
                      style={{ 
                        width: 38, height: 38, borderRadius: 8, cursor: 'pointer',
                        background: skinColor, border: !eraser ? '2px solid white' : '2px solid transparent',
                        boxShadow: !eraser ? `0 0 15px ${skinColor}` : 'none'
                      }} 
                    />
                    <button 
                      onClick={() => {
                        setEraser(true);
                        addLog('Eraser tool active.', 'warning');
                      }}
                      className={`neon-btn ${eraser ? 'neon-btn--active' : ''}`}
                      style={{ 
                        width: 80, height: 38, fontSize: 9, padding: 0,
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
                    style={{ width: '100%', height: 30, border: 'none', borderRadius: 6, cursor: 'pointer', background: 'rgba(255,255,255,0.05)' }}
                  />
                </div>

                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 8 }}>
                    STROKE
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[1, 2, 3].map(size => (
                      <button 
                        key={size}
                        onClick={() => {
                          setBrushSize(size);
                          addLog(`Brush size set to ${size}x${size}.`, 'info');
                        }}
                        className={`neon-btn ${brushSize === size ? 'neon-btn--active' : ''}`}
                        style={{ flex: 1, padding: '4px', fontSize: 10, height: 28 }}
                      >
                        {size}px
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 16 }}>
                  <button className="neon-btn neon-btn--rose" style={{ fontSize: 10, padding: '6px 12px', height: 32 }} onClick={() => {
                    if(window.confirm('グリッドをクリアしますか？')) {
                      const cleared = new Array(256).fill(-1);
                      setPixelData(cleared);
                      if (gameCanvasRef.current) {
                        gameCanvasRef.current.updateSkin(cleared, parseInt(skinColor.replace('#', '0x'), 16), skinShape);
                      }
                      addLog('Hangar paint canvas cleared.', 'warning');
                    }
                  }}>
                    CLEAR GRID
                  </button>
                  <button className="neon-btn neon-btn--emerald" style={{ fontSize: 10, padding: '6px 12px', height: 32 }} onClick={handleSaveSkin}>
                    💾 SAVE SKIN
                  </button>
                </div>

              </div>
            </div>

            {/* Right Column: Rotating projection hangar */}
            <div className="glass-panel" style={{ flex: '0 0 460px', padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ borderBottom: '1px dashed rgba(0,229,255,0.2)', paddingBottom: 6, display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: 16 }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-accent-cyan)' }}>TEXTURE RASTER GRAPHICS</span>
                <span className="pulse" style={{ color: 'var(--color-accent-cyan)' }}>● ROTATING</span>
              </div>

              <div style={{ 
                width: '100%', 
                height: 320, 
                backgroundColor: '#05060f', 
                borderRadius: 8, 
                overflow: 'hidden',
                border: '1px solid rgba(0,229,255,0.2)',
                position: 'relative'
              }}>
                <div style={{ width: '100%', height: '100%' }}>
                  <GameCanvas 
                    ref={gameCanvasRef}
                    playerCodes={[code, '', '']} 
                    isRunning={true} 
                    playerColor={parseInt(skinColor.replace('#', '0x'), 16)} 
                    playerShape={skinShape}
                    playerPixelData={pixelData as any}
                    isPreview={true}
                    onStateUpdate={handleStateUpdate}
                  />
                  <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transform: 'scale(0.5)', transformOrigin: 'top left', width: '200%', height: '200%' }}>
                    <BattleOverlay gameState={gameState} characterName="LAB_MODEL" hideHpBars={true} />
                  </div>
                </div>
              </div>

              <div style={{ fontSize: 10, color: 'var(--color-text-secondary)', marginTop: 16, lineHeight: 1.4, textAlign: 'center' }}>
                Telemetry links direct coordinate matrices to standard output.<br />
                Save patterns to commit vector graphics globally.
              </div>
            </div>

          </div>
        )}
        
      </div>
    </div>
  );
};

export default EditorScreen;
