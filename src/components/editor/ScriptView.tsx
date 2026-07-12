import { useEffect, useMemo, useState } from 'react';
import { characters, SLOTS_REQUIREMENTS } from '../../data/characters';
import { getBulletCode, getBulletLabel, loadPlayerState, savePlayerState } from '../../data/playerState';
import CodeEditor from '../CodeEditor';
import { ApiDocsModal } from './ApiDocsModal';
import { BulletPreview } from './BulletPreview';

interface ScriptViewProps {
  selectedId: string;
}

export const ScriptView = ({ selectedId }: ScriptViewProps) => {
  const [refreshTick, setRefreshTick] = useState(0);
  const playerState = loadPlayerState();
  const char = characters.find((c) => c.id === selectedId) || characters[0];
  const savedCodes = playerState.savedCodes?.[selectedId] || [];

  const [editingCode, setEditingCode] = useState('');
  const [editingName, setEditingName] = useState('New Algorithm');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [isDocsOpen, setIsDocsOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(0);

  useEffect(() => {
    try {
      // Validate syntax for immediate operator feedback.
      new Function('context', editingCode);
      setCompileError(null);
    } catch (err: any) {
      setCompileError(err.message);
    }
  }, [editingCode]);

  const currentPreviewCode = useMemo(
    () => getBulletCode(loadPlayerState(), selectedId, selectedSlot),
    [selectedId, selectedSlot, refreshTick]
  );

  const handleDragStart = (e: React.DragEvent, data: unknown) => {
    e.dataTransfer.setData('application/json', JSON.stringify(data));
    const dragImage = new Image();
    dragImage.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
    e.dataTransfer.setDragImage(dragImage, 0, 0);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, slotIndex: number) => {
    e.preventDefault();
    const dataStr = e.dataTransfer.getData('application/json');
    if (!dataStr) return;
    const data = JSON.parse(dataStr) as {
      type: 'preset' | 'custom';
      presetIndex?: number;
      id?: string;
      name?: string;
      code?: string;
    };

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
        { useDefault: true, presetIndex: 2, customCode: '' },
      ];
    }

    if (data.type === 'preset') {
      state.bulletConfigs[selectedId][slotIndex] = {
        useDefault: true,
        presetIndex: data.presetIndex || 0,
        customCode: '',
        customCodeId: undefined,
        customName: undefined,
      };
    } else {
      state.bulletConfigs[selectedId][slotIndex] = {
        useDefault: false,
        presetIndex: 0,
        customCode: data.code || '',
        customCodeId: data.id,
        customName: data.name,
      };
    }

    savePlayerState(state);
    setSelectedSlot(slotIndex);
    setRefreshTick((prev) => prev + 1);
  };

  const handleCreateNew = () => {
    setEditingId(null);
    setEditingName('New Algorithm');
    setEditingCode('// Write your algorithm here\n');
  };

  const handleEditSaved = (saved: { id: string; name: string; code: string }) => {
    setEditingId(saved.id);
    setEditingName(saved.name);
    setEditingCode(saved.code);
  };

  const handleClonePreset = (preset: { name: string; code: string }) => {
    setEditingId(null);
    setEditingName(`${preset.name} Copy`);
    setEditingCode(preset.code);
  };

  const handleSaveCode = () => {
    const state = loadPlayerState();
    if (!state.savedCodes) state.savedCodes = {};
    if (!state.savedCodes[selectedId]) state.savedCodes[selectedId] = [];

    if (editingId) {
      const idx = state.savedCodes[selectedId].findIndex((code) => code.id === editingId);
      if (idx !== -1) {
        state.savedCodes[selectedId][idx] = { id: editingId, name: editingName, code: editingCode };
      }
    } else {
      const newId = Date.now().toString();
      state.savedCodes[selectedId].push({ id: newId, name: editingName, code: editingCode });
      setEditingId(newId);
    }
    savePlayerState(state);
    setRefreshTick((prev) => prev + 1);
  };

  const handleDeleteCode = (id: string) => {
    const state = loadPlayerState();
    if (state.savedCodes?.[selectedId]) {
      state.savedCodes[selectedId] = state.savedCodes[selectedId].filter((code) => code.id !== id);
      savePlayerState(state);
      setRefreshTick((prev) => prev + 1);
      if (editingId === id) handleCreateNew();
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px minmax(0, 1fr)', gap: '16px', height: '100%', minHeight: 0 }}>
      <section className="panel-left glow-box bracket-box" style={{ minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}>
        <div style={{ marginBottom: '14px' }}>
          <h3 className="panel-title pixel-text text-green" style={{ margin: 0, paddingBottom: 0 }}>[ CODE INVENTORY ]</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: 'calc(100% - 56px)', minHeight: 0 }}>
          <button className="menu-btn menu-btn-cyan editor-menu-btn editor-menu-btn--block editor-menu-btn--terminal" onClick={handleCreateNew}>
            NEW CODE
          </button>
          <button className="menu-btn menu-btn-purple editor-menu-btn editor-menu-btn--block editor-menu-btn--terminal" onClick={() => setIsDocsOpen(true)}>
            API REFERENCE
          </button>

          <div className="api-section" style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="pixel-text text-cyan" style={{ fontSize: '0.95rem' }}>[ FACTORY PRESETS ]</div>
            {char.defaultBullets.map((preset, index) => (
              <div
                key={`preset-${index}`}
                draggable
                onDragStart={(e) => handleDragStart(e, { type: 'preset', presetIndex: index, code: preset.code })}
                className="slot-row"
                style={{ cursor: 'grab', minHeight: '84px' }}
              >
                <div className="slot-num-area" style={{ width: '36px' }}>
                  <span className="slot-num" style={{ fontSize: '1.2rem' }}>{index + 1}</span>
                </div>
                <div className="slot-info-area" style={{ padding: '8px 10px' }}>
                  <span className="slot-tag pixel-text tag-preset">PRESET</span>
                  <h4 className="slot-name" style={{ fontSize: '1rem' }}>{preset.name}</h4>
                  <p className="slot-desc" style={{ fontSize: '0.72rem' }}>{preset.description}</p>
                </div>
                <button
                  className="menu-btn menu-btn-green editor-menu-btn editor-menu-btn--terminal"
                  style={{ fontSize: '0.9rem', padding: '0.3rem 0.6rem', alignSelf: 'center', marginRight: '8px' }}
                  onClick={(e) => { e.stopPropagation(); handleClonePreset(preset); }}
                >
                  CLONE
                </button>
              </div>
            ))}

            <div className="pixel-text text-orange" style={{ fontSize: '0.95rem', marginTop: '4px' }}>[ CUSTOM ARCHIVE ]</div>
            {savedCodes.length === 0 && (
              <div className="pixel-text" style={{ fontSize: '0.85rem', opacity: 0.75 }}>NO SAVED CODE</div>
            )}
            {savedCodes.map((code) => (
              <div
                key={code.id}
                draggable
                onDragStart={(e) => handleDragStart(e, { type: 'custom', id: code.id, name: code.name, code: code.code })}
                className={`slot-row ${editingId === code.id ? 'selected' : ''}`}
                style={{ cursor: 'grab', minHeight: '92px' }}
              >
                <div className="slot-num-area" style={{ width: '36px' }}>
                  <span className="slot-num" style={{ fontSize: '1rem' }}>C</span>
                </div>
                <div className="slot-info-area" style={{ padding: '8px 10px' }}>
                  <span className="slot-tag pixel-text tag-custom">CUSTOM</span>
                  <h4 className="slot-name" style={{ fontSize: '1rem' }}>{code.name}</h4>
                  <p className="slot-desc" style={{ fontSize: '0.72rem' }}>{code.code.split('\n').length} LINES</p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', justifyContent: 'center', paddingRight: '8px' }}>
                  <button
                    className="menu-btn menu-btn-cyan editor-menu-btn"
                    style={{ fontSize: '0.82rem', padding: '0.25rem 0.55rem' }}
                    onClick={(e) => { e.stopPropagation(); handleEditSaved(code); }}
                  >
                    EDIT
                  </button>
                  <button
                    className="menu-btn menu-btn-amber editor-menu-btn"
                    style={{ fontSize: '0.82rem', padding: '0.25rem 0.55rem' }}
                    onClick={(e) => { e.stopPropagation(); handleDeleteCode(code.id); }}
                  >
                    DEL
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="panel-right" style={{ minHeight: 0 }}>
        <div className="mech-details-section glow-box bracket-box" style={{ flexShrink: 0, minHeight: '176px' }}>
          <div className="visual-display">
            <div className="mech-viewport bracket-box">
              <div className="hud-overlay hud-tl hud-overlay--compact">ACTIVE VIEW<br />SCRIPT LINK</div>
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: '12px' }}>
                <BulletPreview code={currentPreviewCode} color={char.color} style={{ width: '100%', height: '100%' }} />
              </div>
            </div>
          </div>

          <div className="data-display">
            <div className="data-header">
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 className="mech-name-lrg pixel-text text-green">{char.name}</h3>
                <div className="mech-type-tag" style={{ display: 'inline-block' }}>ALGORITHM LINKER</div>
              </div>
              <div className="pixel-text text-orange" style={{ fontSize: '1rem', whiteSpace: 'nowrap' }}>[ JS ]</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <label className="pixel-text text-cyan" style={{ fontSize: '0.9rem', minWidth: '112px' }}>CODE NAME</label>
                <input
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  style={{
                    flex: 1,
                    background: 'rgba(0, 0, 0, 0.35)',
                    border: '1px solid rgba(101, 247, 255, 0.24)',
                    color: 'var(--neon-green)',
                    fontFamily: 'var(--font-pixel)',
                    fontSize: '1.15rem',
                    padding: '10px 12px',
                    outline: 'none',
                  }}
                />
              </div>

              <div className="api-section" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', flexShrink: 0 }}>
                {SLOTS_REQUIREMENTS.map((req, index) => {
                  const config = playerState.bulletConfigs[selectedId]?.[index];
                  const isCustom = config ? !config.useDefault : false;
                  const name = getBulletLabel(playerState, selectedId, index);

                  return (
                    <div
                      key={index}
                      className={`slot-row ${selectedSlot === index ? 'selected' : ''}`}
                      onClick={() => setSelectedSlot(index)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, index)}
                      style={{ minHeight: '112px', cursor: 'pointer' }}
                    >
                      <div className="slot-num-area" style={{ width: '42px' }}>
                        <span className="slot-num" style={{ fontSize: '1.45rem' }}>{index + 1}</span>
                      </div>
                      <div className="slot-info-area" style={{ padding: '8px 10px' }}>
                        <span className={`slot-tag pixel-text ${isCustom ? 'tag-custom' : 'tag-preset'}`}>
                          {isCustom ? 'CUSTOM' : 'PRESET'}
                        </span>
                        <h4 className="slot-name" style={{ fontSize: '1rem' }}>{name}</h4>
                        <p className="slot-desc" style={{ fontSize: '0.72rem' }}>{req.maxLines} LINES MAX</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="loadout-section glow-box bracket-box orange-brackets" style={{ minHeight: 0, flex: 1 }}>
          <div className="loadout-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <h3 className="section-title pixel-text text-orange" style={{ fontSize: '1.45rem' }}>[ LIVE SCRIPT EDITOR ]</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <div className="pixel-text text-cyan" style={{ fontSize: '0.9rem' }}>
                {compileError ? 'SYNTAX FAULT DETECTED' : 'DRAG PRESET OR CUSTOM CODE INTO ANY SLOT TO LINK IT.'}
              </div>
              <button className="menu-btn menu-btn-green editor-menu-btn editor-menu-btn--terminal" onClick={handleSaveCode}>
                {editingId ? 'UPDATE CODE' : 'SAVE CODE'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div style={{ flex: 1, minHeight: 0, border: '1px solid rgba(101, 247, 255, 0.22)', background: 'rgba(0,0,0,0.32)', overflow: 'hidden' }}>
              <CodeEditor code={editingCode} onChange={setEditingCode} />
            </div>
          </div>
        </div>
      </section>

      <ApiDocsModal isOpen={isDocsOpen} onClose={() => setIsDocsOpen(false)} allowedAPIs={char.allowedAPIs} characterName={char.name} />
    </div>
  );
};
