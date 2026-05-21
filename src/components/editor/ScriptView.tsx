import { useState, useEffect } from 'react';
import { characters, SLOTS_REQUIREMENTS } from '../../data/characters';
import { loadPlayerState, savePlayerState } from '../../data/playerState';
import CodeEditor from '../CodeEditor';
import { ApiDocsModal } from './ApiDocsModal';

interface ScriptViewProps {
  selectedId: string;
  onBack: () => void;
}

export const ScriptView = ({ selectedId, onBack }: ScriptViewProps) => {
  const [, setForceRender] = useState(0);
  const playerState = loadPlayerState();
  const char = characters.find(c => c.id === selectedId) || characters[0];
  const savedCodes = playerState.savedCodes?.[selectedId] || [];

  const [editingCode, setEditingCode] = useState('');
  const [editingName, setEditingName] = useState('New Custom Code');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [isDocsOpen, setIsDocsOpen] = useState(false);

  useEffect(() => {
    try {
      // Validate syntax by attempting to create a function
      new Function('context', editingCode);
      setCompileError(null);
    } catch (err: any) {
      setCompileError(err.message);
    }
  }, [editingCode]);

  const handleDragStart = (e: React.DragEvent, data: any) => {
    e.dataTransfer.setData('application/json', JSON.stringify(data));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // necessary to allow dropping
  };

  const handleDrop = (e: React.DragEvent, slotIndex: number) => {
    e.preventDefault();
    const dataStr = e.dataTransfer.getData('application/json');
    if (!dataStr) return;
    const data = JSON.parse(dataStr);

    const codeString = data.code || '';
    const req = SLOTS_REQUIREMENTS[slotIndex];
    const lines = codeString.split('\n').length;
    if (lines > req.maxLines) {
      alert(`[ERROR] SLOT ${slotIndex + 1} REJECTED:\nThis slot allows maximum ${req.maxLines} lines. Provided code has ${lines} lines.`);
      return;
    }

    const state = loadPlayerState();
    if (!state.bulletConfigs[selectedId]) {
      state.bulletConfigs[selectedId] = [
        { useDefault: true, presetIndex: 0, customCode: '' },
        { useDefault: true, presetIndex: 1, customCode: '' },
        { useDefault: true, presetIndex: 2, customCode: '' }
      ];
    }

    if (data.type === 'preset') {
      state.bulletConfigs[selectedId][slotIndex] = { useDefault: true, presetIndex: data.presetIndex, customCode: '' };
    } else {
      state.bulletConfigs[selectedId][slotIndex] = { useDefault: false, presetIndex: 0, customCode: data.code };
    }

    savePlayerState(state);
    setForceRender(prev => prev + 1);
  };

  const handleCreateNew = () => {
    setEditingId(null);
    setEditingName('New Algorithm');
    setEditingCode('// Write your algorithm here\n');
  };

  const handleEditSaved = (saved: any) => {
    setEditingId(saved.id);
    setEditingName(saved.name);
    setEditingCode(saved.code);
  };

  const handleClonePreset = (b: any) => {
    setEditingId(null);
    setEditingName(b.name + ' (Copy)');
    setEditingCode(b.code);
  };

  const handleSaveCode = () => {
    const state = loadPlayerState();
    if (!state.savedCodes) state.savedCodes = {};
    if (!state.savedCodes[selectedId]) state.savedCodes[selectedId] = [];

    if (editingId) {
      const idx = state.savedCodes[selectedId].findIndex(c => c.id === editingId);
      if (idx !== -1) {
        state.savedCodes[selectedId][idx] = { id: editingId, name: editingName, code: editingCode };
      }
    } else {
      const newId = Date.now().toString();
      state.savedCodes[selectedId].push({ id: newId, name: editingName, code: editingCode });
      setEditingId(newId);
    }
    savePlayerState(state);
    setForceRender(prev => prev + 1);
  };

  const handleDeleteCode = (id: string) => {
    const state = loadPlayerState();
    if (state.savedCodes?.[selectedId]) {
      state.savedCodes[selectedId] = state.savedCodes[selectedId].filter(c => c.id !== id);
      savePlayerState(state);
      setForceRender(prev => prev + 1);
      if (editingId === id) handleCreateNew();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <button className="neon-btn neon-btn--rose" onClick={onBack}>← BACK TO HANGAR</button>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--color-accent-emerald)', letterSpacing: 2 }}>
          ALGORITHM INTEGRATION
        </div>
        <div style={{ width: 150 }} /> {/* spacer */}
      </div>

      {/* Top: 3 Drop Targets (Slots) */}
      <div style={{ display: 'flex', gap: 16, flexShrink: 0 }}>
        {[0, 1, 2].map(slot => {
          const req = SLOTS_REQUIREMENTS[slot];
          const config = playerState.bulletConfigs[selectedId]?.[slot];
          const isCustom = config ? !config.useDefault : false;
          const presetName = char.defaultBullets[config?.presetIndex || 0]?.name;
          const name = isCustom ? 'CUSTOM CODE' : presetName;

          return (
            <div
              key={slot}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, slot)}
              className="glass-panel"
              style={{
                flex: 1, padding: 16, border: '2px dashed rgba(0,229,255,0.4)',
                background: 'rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', gap: 8,
                transition: 'all 0.2s', minHeight: 100
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, color: 'var(--color-accent-cyan)', fontFamily: 'var(--font-mono)' }}>SLOT {slot + 1}</span>
                <span style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>{req.maxLines} LINES MAX</span>
              </div>
              <div style={{ fontSize: 16, fontWeight: 'bold', color: 'var(--color-text-primary)' }}>{name}</div>
              <div style={{ fontSize: 10, color: 'var(--color-text-secondary)' }}>DRAG CODE HERE TO EQUIP</div>
            </div>
          );
        })}
      </div>

      {/* Main Bottom: Code List + Editor */}
      <div style={{ display: 'flex', gap: 16, flex: 1, minHeight: 0 }}>
        
        {/* Left: Code List */}
        <div className="glass-panel" style={{ flex: '0 0 300px', display: 'flex', flexDirection: 'column', gap: 16, padding: 16, overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--color-text-muted)', letterSpacing: 1 }}>CODE INVENTORY</div>
            <button className="neon-btn neon-btn--cyan" style={{ padding: '4px 8px', fontSize: 10 }} onClick={handleCreateNew}>+ NEW</button>
          </div>
          
          <div style={{ fontSize: 10, color: 'var(--color-accent-emerald)', borderBottom: '1px solid rgba(16,185,129,0.3)', paddingBottom: 4 }}>PRESETS</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {char.defaultBullets.map((b, i) => (
              <div
                key={`preset-${i}`}
                draggable
                onDragStart={(e) => handleDragStart(e, { type: 'preset', presetIndex: i, code: b.code })}
                style={{
                  padding: 12, border: '2px solid rgba(16,185,129,0.2)', background: 'rgba(0,0,0,0.2)',
                  cursor: 'grab', display: 'flex', flexDirection: 'column', gap: 4
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: 13, color: 'var(--color-accent-emerald)', fontWeight: 'bold' }}>{b.name}</div>
                  <button onClick={(e) => { e.stopPropagation(); handleClonePreset(b); }} style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', fontSize: 12 }}>CLONE</button>
                </div>
                <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>{b.code.split('\n').length} Lines</div>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 10, color: 'var(--color-accent-amber)', borderBottom: '1px solid rgba(245,158,11,0.3)', paddingBottom: 4, marginTop: 8 }}>CUSTOM</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {savedCodes.map(c => (
              <div
                key={c.id}
                draggable
                onDragStart={(e) => handleDragStart(e, { type: 'custom', id: c.id, code: c.code })}
                style={{
                  padding: 12, border: editingId === c.id ? '2px solid var(--color-accent-amber)' : '2px solid rgba(245,158,11,0.2)', 
                  background: 'rgba(0,0,0,0.2)', cursor: 'grab', display: 'flex', flexDirection: 'column', gap: 6
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: 13, color: 'var(--color-accent-amber)', fontWeight: 'bold' }}>{c.name}</div>
                  <button onClick={(e) => { e.stopPropagation(); handleEditSaved(c); }} style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', fontSize: 12 }}>✎</button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>{c.code.split('\n').length} Lines</div>
                  <button onClick={(e) => { e.stopPropagation(); handleDeleteCode(c.id); }} style={{ background: 'transparent', border: 'none', color: 'var(--color-accent-rose)', cursor: 'pointer', fontSize: 10 }}>DEL</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Code Editor */}
        <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 16, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <input 
                value={editingName} 
                onChange={e => setEditingName(e.target.value)}
                style={{ background: 'transparent', border: 'none', borderBottom: '1px solid rgba(0,229,255,0.3)', color: 'var(--color-text-primary)', fontFamily: 'var(--font-display)', fontSize: 16, outline: 'none', padding: 4, width: 200 }}
              />
              <button className="neon-btn neon-btn--amber" style={{ padding: '4px 12px', fontSize: 12 }} onClick={() => setIsDocsOpen(true)}>
                📖 API DOCS
              </button>
            </div>
            <button className="neon-btn neon-btn--cyan" onClick={handleSaveCode}>
              {editingId ? '💾 UPDATE ALGORITHM' : '💾 SAVE NEW ALGORITHM'}
            </button>
          </div>
          <div style={{ flex: 1, border: '2px solid rgba(0,229,255,0.3)', position: 'relative', display: 'flex', flexDirection: 'column' }}>
            <div style={{ flex: 1, minHeight: 0 }}>
              <CodeEditor 
                code={editingCode} 
                onChange={setEditingCode} 
              />
            </div>
            {compileError && (
              <div style={{ padding: '8px 12px', background: 'rgba(244, 63, 94, 0.2)', borderTop: '1px solid var(--color-accent-rose)', color: 'var(--color-accent-rose)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
                ⚠ SYNTAX ERROR: {compileError}
              </div>
            )}
          </div>
        </div>
      </div>
      <ApiDocsModal isOpen={isDocsOpen} onClose={() => setIsDocsOpen(false)} allowedAPIs={char.allowedAPIs} />
    </div>
  );
};
