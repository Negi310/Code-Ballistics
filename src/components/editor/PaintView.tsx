import { useState } from 'react';
import { characters } from '../../data/characters';
import { loadPlayerState, savePlayerState } from '../../data/playerState';
import { createDefaultShipPixels } from '../../utils/pixelArt';

interface PaintViewProps {
  selectedId: string;
  onBack: () => void;
}

export const PaintView = ({ selectedId, onBack }: PaintViewProps) => {
  const char = characters.find(c => c.id === selectedId) || characters[0];
  const playerState = loadPlayerState();
  const initialPixels = playerState.customSkins?.[selectedId]?.pixelData || createDefaultShipPixels(char.shape, char.color);

  const [pixels, setPixels] = useState<number[]>(initialPixels);
  const [paintColor, setPaintColor] = useState<number>(char.color);
  const [isDrawing, setIsDrawing] = useState(false);
  const [savedColors, setSavedColors] = useState<number[]>(playerState.savedColors || []);

  const handleSaveColor = () => {
    if (paintColor === -1) return;
    if (savedColors.includes(paintColor)) return;
    
    const newColors = [paintColor, ...savedColors].slice(0, 14); // Keep up to 14 colors
    setSavedColors(newColors);
    
    const state = loadPlayerState();
    state.savedColors = newColors;
    savePlayerState(state);
  };

  const handlePaint = (index: number) => {
    setPixels(prev => {
      const next = [...prev];
      next[index] = paintColor;
      return next;
    });
  };

  const handleSave = () => {
    const state = loadPlayerState();
    if (!state.customSkins) state.customSkins = {};
    state.customSkins[selectedId] = {
      color: char.color,
      shape: char.shape,
      pixelData: pixels
    };
    savePlayerState(state);
    onBack();
  };

  const handleReset = () => {
    setPixels(createDefaultShipPixels(char.shape, char.color));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="neon-btn neon-btn--rose" onClick={onBack}>✕ CANCEL</button>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--color-accent-cyan)' }}>SKIN PAINTER: {char.name}</div>
        <button className="neon-btn neon-btn--emerald" onClick={handleSave}>✓ SAVE SKIN</button>
      </div>

      <div style={{ flex: 1, display: 'flex', gap: 24, justifyContent: 'center', alignItems: 'center' }}>
        {/* Color Picker */}
        <div className="glass-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>COLORS</div>
          <button style={{ width: 32, height: 32, background: 'transparent', border: paintColor === -1 ? '2px solid white' : '1px solid gray' }} onClick={() => setPaintColor(-1)}>Eraser</button>
          {[0x00e5ff, 0x10b981, 0xf43f5e, 0xf59e0b, 0x8b5cf6, 0xffffff, 0x000000].map(c => (
            <button key={c} style={{ width: 32, height: 32, background: '#' + c.toString(16).padStart(6, '0'), border: paintColor === c ? '2px solid white' : '1px solid transparent' }} onClick={() => setPaintColor(c)} />
          ))}
          <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>CUSTOM</div>
            <input 
              type="color" 
              value={paintColor === -1 ? '#000000' : '#' + paintColor.toString(16).padStart(6, '0')}
              onChange={(e) => {
                const hex = e.target.value.replace('#', '');
                setPaintColor(parseInt(hex, 16));
              }}
              style={{ width: 32, height: 32, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
            />
            <button className="neon-btn neon-btn--cyan" style={{ fontSize: 8, padding: '4px 8px', marginTop: 4 }} onClick={handleSaveColor}>SAVE</button>
          </div>

          {/* Saved Colors */}
          {savedColors.length > 0 && (
            <>
              <div style={{ marginTop: 8, fontSize: 10, color: 'var(--color-text-muted)', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 8, width: '100%', textAlign: 'center' }}>SAVED</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, width: 72, justifyContent: 'center' }}>
                {savedColors.map(c => (
                  <button 
                    key={c} 
                    style={{ 
                      width: 24, height: 24, 
                      background: '#' + c.toString(16).padStart(6, '0'), 
                      border: paintColor === c ? '2px solid white' : '1px solid transparent' 
                    }} 
                    onClick={() => setPaintColor(c)} 
                  />
                ))}
              </div>
            </>
          )}

          <button className="neon-btn neon-btn--rose" onClick={handleReset} style={{ marginTop: 16, fontSize: 10 }}>RESET</button>
        </div>

        {/* Canvas */}
        <div 
          style={{
            display: 'grid', gridTemplateColumns: 'repeat(16, 24px)', gridTemplateRows: 'repeat(16, 24px)',
            border: '2px solid rgba(0,229,255,0.5)', background: 'rgba(0,0,0,0.5)', padding: 4, cursor: 'crosshair', userSelect: 'none'
          }}
          onMouseLeave={() => setIsDrawing(false)}
        >
          {pixels.map((p, i) => (
            <div
              key={i}
              onMouseDown={() => { setIsDrawing(true); handlePaint(i); }}
              onMouseUp={() => setIsDrawing(false)}
              onMouseEnter={() => { if (isDrawing) handlePaint(i); }}
              style={{
                width: 24, height: 24,
                backgroundColor: p === -1 ? 'transparent' : '#' + p.toString(16).padStart(6, '0'),
                border: '1px solid rgba(255,255,255,0.05)'
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
