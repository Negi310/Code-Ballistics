import { useState, useEffect, useRef } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { getCharacterById } from '../data/characters';
import { loadPlayerState, savePlayerState } from '../data/playerState';
import CodeEditor from '../components/CodeEditor';
import GameCanvas, { type GameCanvasRef } from '../components/GameCanvas';
import BattleOverlay from '../components/BattleOverlay';
import BulletDocs from '../components/BulletDocs';

interface LogMessage {
  text: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
}

const BulletCustomizeScreen = () => {
  const { goBack, params } = useNavigation();
  const characterId = params.characterId || 'striker';
  const initialSlot = params.bulletSlot ?? 0;
  const char = getCharacterById(characterId);
  const presets = char?.defaultBullets || [];

  // Active Slot State
  const [slot, setSlot] = useState(initialSlot);

  const [playerState, setPlayerState] = useState(() => loadPlayerState());
  
  // Custom States for current slot
  const [useDefault, setUseDefault] = useState(true);
  const [presetIndex, setPresetIndex] = useState(0);
  const [customCode, setCustomCode] = useState('');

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
  const [compressionSlider, setCompressionSlider] = useState(0.1);
  
  const gameCanvasRef = useRef<GameCanvasRef>(null);

  // Diagnostic Logs Console
  const [logs, setLogs] = useState<LogMessage[]>([
    { text: 'IDE Sandbox terminal connection online.', type: 'success', timestamp: '00:00:00' },
    { text: 'Graphics context linked. GPU acceleration: ACTIVE', type: 'info', timestamp: '00:00:00' }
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

  // Synchronize slot code settings when active slot changes
  useEffect(() => {
    const config = playerState.bulletConfigs[characterId]?.[slot];
    if (config) {
      setUseDefault(config.useDefault);
      setPresetIndex(config.presetIndex ?? slot);
      setCustomCode(config.customCode || '');
      addLog(`Reprogramming focus switched to SLOT 0${slot + 1}.`, 'info');
    }
  }, [slot, playerState, characterId]);

  // Load custom skin on mount
  useEffect(() => {
    const skin = playerState.customSkins?.[characterId];
    if (skin && skin.pixelData) {
      setPixelData(skin.pixelData);
      if (skin.color) {
        setSkinColor('#' + skin.color.toString(16).padStart(6, '0'));
      }
    }
    addLog(`Hangar hull graphics downloaded for ${char?.name}.`, 'success');
  }, [playerState, characterId, char]);

  // Save changes to current slot
  const handleSaveSlotCode = (codeToSave: string, isDef: boolean, pIdx: number) => {
    const newState = { ...playerState };
    if (!newState.bulletConfigs[characterId]) {
      newState.bulletConfigs[characterId] = [
        { useDefault: true, presetIndex: 0, customCode: '' },
        { useDefault: true, presetIndex: 1, customCode: '' },
        { useDefault: true, presetIndex: 2, customCode: '' },
      ];
    }
    newState.bulletConfigs[characterId][slot] = { useDefault: isDef, presetIndex: pIdx, customCode: codeToSave };
    setPlayerState(newState);
    savePlayerState(newState);
    addLog(`[COMPILE SUCCESS] Ammunition Slot 0${slot + 1} firmware successfully written to memory.`, 'success');
    setTestResult('Saved successfully!');
    setTimeout(() => setTestResult(''), 3000);
  };

  const handleTestFire = () => {
    addLog(`Firinng Test Shot with active algorithm from Slot 0${slot + 1}...`, 'info');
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
      pixelData: pixelData as any
    };
    setPlayerState(newState);
    savePlayerState(newState);
    addLog(`Dynamic hull patterns committed to character ship configuration.`, 'success');
    setTestResult('Skin saved successfully!');
    setTimeout(() => setTestResult(''), 3000);
  };

  useEffect(() => {
    if (tab === 'skin') {
      setTimeout(() => {
        if (gameCanvasRef.current) {
          gameCanvasRef.current.updateSkin(pixelData as any, parseInt(skinColor.replace('#', '0x'), 16), skinShape);
        }
      }, 50);
      addLog(`Activating Hull Customization Sandbox Terminal.`, 'info');
    } else {
      addLog(`Switched Workspace back to Ballistic Code IDE.`, 'info');
    }
  }, [tab]);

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

  const currentCode = useDefault ? (presets[presetIndex]?.code || '') : customCode;

  return (
    <div className="screen screen--scrollable" style={{ padding: 0 }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← Return to Hangar</button>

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
        
        {/* Top bar with tabs */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 12 }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, letterSpacing: 2, margin: 0, textTransform: 'uppercase', color: 'var(--color-text-primary)' }}>
              Integrated Development Console // {char?.name || 'Unit'}
            </h2>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
              <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)', letterSpacing: 1 }}>COMPILER SECURITY:</span>
              <span className="badge" style={{ fontSize: 8, padding: '1px 5px' }}>SECURE</span>
              <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)', marginLeft: 8 }}>APIs IN USE:</span>
              {char?.allowedAPIs.map(api => (
                <span key={api} className="badge" style={{ fontSize: 8, padding: '1px 4px', background: 'rgba(16,185,129,0.08)', color: 'var(--color-accent-emerald)', borderColor: 'rgba(16,185,129,0.2)' }}>{api}</span>
              ))}
            </div>
          </div>
          
          <div className="tab-bar" style={{ minWidth: 260 }}>
            <button className={`tab-bar__item ${tab === 'code' ? 'tab-bar__item--active' : ''}`} onClick={() => setTab('code')}>
              Ballistic Algorithm IDE
            </button>
            <button className={`tab-bar__item ${tab === 'skin' ? 'tab-bar__item--active' : ''}`} onClick={() => setTab('skin')}>
              Hull Paint Bay
            </button>
          </div>
        </div>

        {/* 3-Column IDE Layout */}
        {tab === 'code' ? (
          <div className="dashboard-grid" style={{ flex: 1 }}>
            
            {/* Left Column: Navigation & Diagnostic Logs */}
            <div style={{ flex: '0 0 300px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              
              {/* Ammunition Slots Reprogram Navigation */}
              <div className="glass-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 6 }}>
                  REGISTRY FOCUS SWITCH
                </div>
                {[0, 1, 2].map(s => {
                  const active = slot === s;
                  const cfg = playerState.bulletConfigs[characterId]?.[s];
                  const prst = presets[s];
                  const isCust = cfg ? !cfg.useDefault : false;
                  const name = isCust ? 'Custom Algorithm' : (prst?.name || `Slot ${s + 1}`);
                  
                  return (
                    <button
                      key={s}
                      onClick={() => setSlot(s)}
                      style={{
                        cursor: 'pointer',
                        padding: '10px 12px',
                        borderRadius: 6,
                        background: active ? 'rgba(0,229,255,0.08)' : 'rgba(0,0,0,0.2)',
                        border: `1px solid ${active ? 'var(--color-accent-cyan)' : 'rgba(255,255,255,0.05)'}`,
                        color: active ? 'var(--color-accent-cyan)' : 'var(--color-text-secondary)',
                        textAlign: 'left',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 'bold' }}>SLOT 0{s + 1}</span>
                        <span style={{ fontSize: 8, padding: '1px 4px', borderRadius: 3, border: active ? '1px solid rgba(0,229,255,0.3)' : '1px solid rgba(255,255,255,0.1)' }}>
                          {active ? 'FOCUSED' : 'SELECT'}
                        </span>
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--color-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: 230 }}>
                        {name}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Live Terminal Log diagnostics */}
              <div className="glass-panel" style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 250 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-accent-cyan)', borderBottom: '1px dashed rgba(0,229,255,0.2)', paddingBottom: 6, display: 'flex', justifyContent: 'space-between' }}>
                  <span>COMPILER DIAGNOSTICS</span>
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
              
              {/* Presets and Custom Mode switcher */}
              <div className="glass-panel" style={{ padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: 1, color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                  ALGORITHM SOURCE CONFIG:
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button 
                    className={`neon-btn ${useDefault ? 'neon-btn--active' : ''}`}
                    onClick={() => {
                      setUseDefault(true);
                      addLog(`Preset template loaded for Slot 0${slot + 1}.`, 'info');
                    }}
                    style={{ padding: '4px 12px', fontSize: 10, minWidth: 110, height: 26 }}
                  >
                    Default Preset
                  </button>
                  <button 
                    className={`neon-btn ${!useDefault ? 'neon-btn--active' : ''}`}
                    onClick={() => {
                      setUseDefault(false);
                      addLog(`Switched Slot 0${slot + 1} to customizable script mode.`, 'warning');
                    }}
                    style={{ padding: '4px 12px', fontSize: 10, minWidth: 110, height: 26 }}
                  >
                    Custom Code
                  </button>
                </div>
              </div>

              {/* Main Workspace (Monaco + Controls) */}
              {useDefault ? (
                /* Preset List Workspace */
                <div className="glass-panel" style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 520, overflowY: 'auto' }}>
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}>
                    CLICK ON A PRESET MODEL TO LOAD AS THE ACTIVE SHOOTING LOGIC:
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {presets.map((preset, i) => (
                      <button
                        key={i}
                        className={`card ${presetIndex === i ? 'card--selected' : ''}`}
                        onClick={() => {
                          setPresetIndex(i);
                          addLog(`Preset "${preset.name}" selected.`, 'info');
                        }}
                        style={{ cursor: 'pointer', width: '100%', textAlign: 'left', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}
                      >
                        <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: 'var(--color-text-primary)' }}>
                          {preset.name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', lineHeight: 1.4 }}>
                          {preset.description}
                        </div>
                        <code style={{
                          display: 'block', fontSize: 9, color: 'var(--color-accent-cyan)',
                          fontFamily: 'var(--font-mono)', background: 'rgba(0,0,0,0.3)',
                          padding: '6px 10px', borderRadius: 4, marginTop: 4, width: '100%', boxSizing: 'border-box',
                          overflowX: 'auto', whiteSpace: 'nowrap', border: '1px solid rgba(0,229,255,0.05)'
                        }}>
                          {preset.code}
                        </code>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                /* Monaco Code Editor Workspace */
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="glass-panel" style={{ flex: 1, padding: 12, display: 'flex', flexDirection: 'column', minHeight: 400 }}>
                    <div style={{ flex: 1, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                      <CodeEditor code={customCode} onChange={setCustomCode} />
                    </div>
                  </div>
                </div>
              )}

              {/* Action Toolbar directly under editor */}
              <div className="glass-panel" style={{ padding: 14, display: 'flex', gap: 12, justifyContent: 'flex-end', alignItems: 'center' }}>
                {testResult && (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-accent-cyan)', marginRight: 'auto' }}>
                    {testResult}
                  </span>
                )}
                {!useDefault && (
                  <button
                    className="neon-btn neon-btn--cyan"
                    style={{ minWidth: 130, height: 36, fontSize: 11 }}
                    onClick={() => handleSaveSlotCode(customCode, false, presetIndex)}
                  >
                    💾 COMPILE & SAVE
                  </button>
                )}
                {useDefault && (
                  <button
                    className="neon-btn neon-btn--cyan"
                    style={{ minWidth: 130, height: 36, fontSize: 11 }}
                    onClick={() => handleSaveSlotCode(presets[presetIndex]?.code || '', true, presetIndex)}
                  >
                    💾 COMMIT PRESET
                  </button>
                )}
                <button
                  className="neon-btn neon-btn--amber"
                  style={{ minWidth: 120, height: 36, fontSize: 11 }}
                  onClick={handleTestFire}
                >
                  ⚡ TEST SHOT
                </button>
              </div>

            </div>

            {/* Right Column: Sandbox Simulator & API Documentation Stack */}
            <div style={{ flex: '0 0 460px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              
              {/* Simulator Panel */}
              <div className="glass-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px dashed rgba(255,255,255,0.05)', paddingBottom: 6 }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)' }}>SANDBOX SIMULATOR</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--color-accent-cyan)' }}>DISTANCE RATIO</span>
                </div>
                
                {/* Distance Compression controller */}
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

                {/* Live Sandbox viewport */}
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
                      playerCodes={[currentCode, '', '']} 
                      isRunning={true} 
                      playerColor={parseInt(skinColor.replace('#', '0x'), 16)} 
                      playerShape={skinShape}
                      playerPixelData={pixelData as any}
                      isPreview={true}
                      onStateUpdate={handleStateUpdate}
                    />
                    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transform: 'scale(0.5)', transformOrigin: 'top left', width: '200%', height: '200%' }}>
                      <BattleOverlay gameState={gameState} characterName="SANDBOX" hideHpBars={true} />
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 9, color: 'var(--color-text-muted)', textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
                  PRESS [SPACE] DIRECTLY INSIDE VIEWPORT TO TRIGGER MANUALLY
                </div>
              </div>

              {/* Dynamic API Documentation stacked inside column */}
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
          /* Skin Editor Tab (2-Column Grid Layout) */
          <div className="dashboard-grid" style={{ flex: 1 }}>
            
            {/* Left Column: Pixel painting grid & controls */}
            <div className="glass-panel" style={{ flex: '1 1 500px', padding: 24, display: 'flex', gap: 32, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
              {/* Pixel grid */}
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
                <div style={{ fontSize: 9, color: 'var(--color-text-muted)', letterSpacing: 2, fontFamily: 'var(--font-mono)' }}>16 x 16 RESOLUTION MATRIX</div>
              </div>

              {/* Painting Controls */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 200, flex: 1 }}>
                
                {/* Active Tool and Color picker */}
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 8 }}>
                    BRUSH TOOL & PALETTE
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

                {/* Brush size Selector */}
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 8 }}>
                    STROKE WIDTH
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

                {/* Skin paint triggers */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 16 }}>
                  <button className="neon-btn neon-btn--rose" style={{ fontSize: 10, padding: '6px 12px', height: 32 }} onClick={() => {
                    if(window.confirm('グリッドをクリアしますか？')) {
                      const cleared = new Array(256).fill(-1);
                      setPixelData(cleared);
                      if (gameCanvasRef.current) {
                        gameCanvasRef.current.updateSkin(cleared, parseInt(skinColor.replace('#', '0x'), 16), skinShape);
                      }
                      addLog('Hull pattern canvas cleared.', 'warning');
                    }
                  }}>
                    CLEAR CANVAS
                  </button>
                  <button className="neon-btn neon-btn--emerald" style={{ fontSize: 10, padding: '6px 12px', height: 32 }} onClick={handleSaveSkin}>
                    💾 SAVE PATTERN
                  </button>
                </div>

              </div>
            </div>

            {/* Right Column: Rotational Hologram Hangar Preview */}
            <div className="glass-panel" style={{ flex: '0 0 460px', padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ borderBottom: '1px dashed rgba(0,229,255,0.2)', paddingBottom: 6, display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: 16 }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2, color: 'var(--color-accent-cyan)' }}>SHIP MODEL TELEMETRY</span>
                <span className="pulse" style={{ color: 'var(--color-accent-cyan)' }}>● ROTATING</span>
              </div>

              {/* Live Sandbox projection wrapper */}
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
                    playerCodes={[currentCode, '', '']} 
                    isRunning={true} 
                    playerColor={parseInt(skinColor.replace('#', '0x'), 16)} 
                    playerShape={skinShape}
                    playerPixelData={pixelData as any}
                    isPreview={true}
                    onStateUpdate={handleStateUpdate}
                  />
                  <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transform: 'scale(0.5)', transformOrigin: 'top left', width: '200%', height: '200%' }}>
                    <BattleOverlay gameState={gameState} characterName="PROJECTOR" hideHpBars={true} />
                  </div>
                </div>
              </div>

              <div style={{ fontSize: 10, color: 'var(--color-text-secondary)', marginTop: 16, lineHeight: 1.4, textAlign: 'center' }}>
                Hologram projection displays live pixel rasterization.<br />
                Saving commits vector texture variables to internal ship core.
              </div>
            </div>

          </div>
        )}
        
      </div>
    </div>
  );
};

export default BulletCustomizeScreen;
