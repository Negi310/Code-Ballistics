import { useMemo, useState } from 'react';
import { characters } from '../../data/characters';
import {
  loadPlayerState,
  savePlayerState,
  type CharacterSkinState,
  type SavedSkinPreset,
} from '../../data/playerState';
import { createDefaultShipPixels } from '../../utils/pixelArt';
import { PixelShipPreview } from '../PixelShipPreview';

interface PaintViewProps {
  selectedId: string;
  onBack: () => void;
}

const PALETTE_COLORS = [0x00e5ff, 0x10b981, 0xf43f5e, 0xf59e0b, 0x8b5cf6, 0xffffff, 0x000000];

const formatColor = (value: number) => `#${value.toString(16).padStart(6, '0')}`;

const clonePixels = (pixels: number[]) => [...pixels];

export const PaintView = ({ selectedId, onBack }: PaintViewProps) => {
  const char = characters.find(c => c.id === selectedId) || characters[0];
  const playerState = loadPlayerState();
  const skinState: CharacterSkinState = playerState.customSkins?.[selectedId] || {};
  const defaultPixels = useMemo(() => createDefaultShipPixels(char.shape, char.color), [char.shape, char.color]);
  const savedSkins = skinState.savedSkins || [];
  const activeSkin = savedSkins.find((skin) => skin.id === skinState.activeSkinId) || null;
  const initialPixels = skinState.pixelData || activeSkin?.pixelData || defaultPixels;

  const [pixels, setPixels] = useState<number[]>(clonePixels(initialPixels));
  const [paintColor, setPaintColor] = useState<number>(char.color);
  const [isDrawing, setIsDrawing] = useState(false);
  const [savedColors, setSavedColors] = useState<number[]>(playerState.savedColors || []);
  const [skinLibrary, setSkinLibrary] = useState<SavedSkinPreset[]>(savedSkins);
  const [selectedSkinId, setSelectedSkinId] = useState<string | null>(skinState.activeSkinId || null);
  const [skinName, setSkinName] = useState(activeSkin?.name || `${char.name} Custom`);

  const handleSaveColor = () => {
    if (paintColor === -1 || savedColors.includes(paintColor)) return;
    const newColors = [paintColor, ...savedColors].slice(0, 14);
    setSavedColors(newColors);

    const state = loadPlayerState();
    state.savedColors = newColors;
    savePlayerState(state);
  };

  const handlePaint = (index: number) => {
    setPixels((prev) => {
      const next = [...prev];
      next[index] = paintColor;
      return next;
    });
  };

  const handleSelectSavedSkin = (skin: SavedSkinPreset) => {
    setSelectedSkinId(skin.id);
    setSkinName(skin.name);
    setPixels(clonePixels(skin.pixelData));
  };

  const handleStartNewSkin = () => {
    setSelectedSkinId(null);
    setSkinName(`${char.name} Variant`);
    setPixels(clonePixels(skinState.pixelData || defaultPixels));
  };

  const handleDuplicateCurrent = () => {
    setSelectedSkinId(null);
    setSkinName(`${skinName} Copy`);
  };

  const handleReset = () => {
    setPixels(clonePixels(defaultPixels));
  };

  const handleSave = () => {
    const state = loadPlayerState();
    if (!state.customSkins) state.customSkins = {};

    const existingSkins = state.customSkins[selectedId]?.savedSkins || [];
    const trimmedName = skinName.trim() || `${char.name} Custom`;
    const skinId = selectedSkinId || `skin-${Date.now()}`;
    const updatedAt = Date.now();

    const nextLibrary = existingSkins.some((skin) => skin.id === skinId)
      ? existingSkins.map((skin) => (
          skin.id === skinId
            ? { ...skin, name: trimmedName, pixelData: clonePixels(pixels), updatedAt }
            : skin
        ))
      : [{ id: skinId, name: trimmedName, pixelData: clonePixels(pixels), updatedAt }, ...existingSkins];

    state.customSkins[selectedId] = {
      color: char.color,
      shape: char.shape,
      pixelData: clonePixels(pixels),
      activeSkinId: skinId,
      savedSkins: nextLibrary,
    };

    savePlayerState(state);
    setSkinLibrary(nextLibrary);
    setSelectedSkinId(skinId);
    setSkinName(trimmedName);
    onBack();
  };

  const activePreviewColor = paintColor === -1 ? char.color : paintColor;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '248px minmax(0, 1fr)',
        gap: '10px',
        height: '100%',
        minHeight: 0,
      }}
    >
      <section className="panel-left glow-box bracket-box" style={{ minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}>
        <div style={{ marginBottom: '14px' }}>
          <h3 className="panel-title pixel-text text-green" style={{ margin: 0, paddingBottom: 0 }}>[ SKIN BANK ]</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: 'calc(100% - 56px)', minHeight: 0 }}>
          <button className="menu-btn menu-btn-purple editor-menu-btn editor-menu-btn--block editor-menu-btn--terminal" onClick={handleStartNewSkin}>
            NEW SKIN
          </button>
          <button className="menu-btn menu-btn-cyan editor-menu-btn editor-menu-btn--block editor-menu-btn--terminal" onClick={handleDuplicateCurrent}>
            DUPLICATE
          </button>

          <div className="api-section" style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="pixel-text text-cyan" style={{ fontSize: '0.95rem' }}>[ SAVED PROFILES ]</div>
            {skinLibrary.length === 0 && (
              <div className="pixel-text" style={{ fontSize: '0.9rem', opacity: 0.7 }}>NO SAVED SKINS</div>
            )}
            {skinLibrary.map((skin) => (
              <button
                key={skin.id}
                type="button"
                className={`frame-card pixel-text ${selectedSkinId === skin.id ? 'selected' : ''}`}
                onClick={() => handleSelectSavedSkin(skin)}
                style={{
                  position: 'relative',
                  inset: 'auto',
                  transform: 'none',
                  width: '100%',
                  height: 'auto',
                  marginTop: 0,
                  minHeight: '98px',
                  justifyContent: 'flex-start',
                  pointerEvents: 'auto',
                }}
              >
                <div className="fc-icon" style={{ marginRight: '12px' }}>
                  <PixelShipPreview
                    shape={char.shape}
                    color={char.color}
                    pixelData={skin.pixelData}
                    size={46}
                  />
                </div>
                <div className="fc-info">
                  <h4 className="fc-name" style={{ fontSize: '1.5rem' }}>{skin.name}</h4>
                  <p className="fc-desc">UPDATED {new Date(skin.updatedAt).toLocaleDateString()}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="panel-right" style={{ minHeight: 0, gap: '8px' }}>
        <div className="mech-details-section glow-box bracket-box" style={{ flexShrink: 0, minHeight: '126px' }}>
          <div className="visual-display">
            <div className="mech-viewport bracket-box">
              <div className="hud-overlay hud-tl hud-overlay--compact">ACTIVE VIEW<br />PIXEL FORGE</div>
              <PixelShipPreview shape={char.shape} color={char.color} pixelData={pixels} size={92} />
            </div>
          </div>

          <div className="data-display">
            <div className="data-header">
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 className="mech-name-lrg pixel-text text-green">{char.name}</h3>
                <div className="mech-type-tag" style={{ display: 'inline-block' }}>SKIN PROFILE</div>
              </div>
              <div className="pixel-text text-orange" style={{ fontSize: '1rem', whiteSpace: 'nowrap' }}>[ 16x16 ]</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label className="pixel-text text-cyan" style={{ fontSize: '0.9rem' }}>PROFILE NAME</label>
              <input
                value={skinName}
                onChange={(e) => setSkinName(e.target.value)}
                style={{
                  background: 'rgba(0, 0, 0, 0.35)',
                  border: '1px solid rgba(101, 247, 255, 0.24)',
                  color: 'var(--neon-green)',
                  fontFamily: 'var(--font-pixel)',
                  fontSize: '1.05rem',
                  padding: '8px 10px',
                  outline: 'none',
                }}
              />
              <div className="api-section" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div>
                  <div className="api-title" style={{ marginBottom: '8px' }}>[ ACTIVE COLOR ]</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '30px',
                        height: '30px',
                        border: '1px solid rgba(255,255,255,0.16)',
                        background: paintColor === -1 ? 'linear-gradient(45deg, transparent 40%, rgba(255,0,80,0.9) 40%, rgba(255,0,80,0.9) 60%, transparent 60%)' : formatColor(activePreviewColor),
                      }}
                    />
                    <span className="pixel-text text-cyan" style={{ fontSize: '0.8rem' }}>
                      {paintColor === -1 ? 'ERASER' : formatColor(activePreviewColor)}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="api-title" style={{ marginBottom: '8px' }}>[ REVISIONS ]</div>
                  <div className="pixel-text text-green" style={{ fontSize: '0.9rem' }}>{skinLibrary.length}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="loadout-section glow-box bracket-box orange-brackets" style={{ minHeight: 0, flex: 1 }}>
          <div className="loadout-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <h3 className="section-title pixel-text text-orange" style={{ fontSize: '1.22rem' }}>[ PIXEL MATRIX EDITOR ]</h3>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="menu-btn menu-btn-purple editor-menu-btn editor-menu-btn--terminal" onClick={handleReset}>RESET</button>
              <button className="menu-btn menu-btn-green editor-menu-btn editor-menu-btn--terminal" onClick={handleSave}>SAVE SKIN</button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '108px minmax(0, 1fr) 299px', gap: '10px', flex: 1, minHeight: 0 }}>
            <div className="api-section" style={{ display: 'flex', flexDirection: 'column', gap: '8px', minHeight: 0 }}>
              <div className="api-title">[ PALETTE ]</div>
              <button
                type="button"
                onClick={() => setPaintColor(-1)}
                className="menu-btn menu-btn-amber editor-menu-btn"
                style={{ fontSize: '0.9rem', padding: '0.38rem 0.45rem' }}
              >
                ERASER
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                {PALETTE_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setPaintColor(color)}
                    style={{
                      width: '100%',
                      aspectRatio: '1 / 1',
                      background: formatColor(color),
                      border: paintColor === color ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.15)',
                      boxShadow: paintColor === color ? `0 0 12px ${formatColor(color)}` : 'none',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>

              <div style={{ marginTop: '4px' }}>
                <div className="pixel-text text-cyan" style={{ fontSize: '0.72rem', marginBottom: '4px' }}>CUSTOM INPUT</div>
                <input
                  type="color"
                  value={paintColor === -1 ? '#000000' : formatColor(activePreviewColor)}
                  onChange={(e) => setPaintColor(parseInt(e.target.value.replace('#', ''), 16))}
                  style={{ width: '100%', height: '30px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
              </div>

              <button className="menu-btn menu-btn-cyan editor-menu-btn editor-menu-btn--terminal" style={{ fontSize: '0.9rem', padding: '0.42rem 0.55rem' }} onClick={handleSaveColor}>
                SAVE COLOR
              </button>
            </div>

            <div
              className="mech-viewport bracket-box"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(16, minmax(0, 1fr))',
                gridTemplateRows: 'repeat(16, minmax(0, 1fr))',
                gap: '2px',
                padding: '8px',
                minHeight: 0,
                aspectRatio: '1 / 1',
                alignSelf: 'center',
                width: '100%',
                maxWidth: 'min(100%, 450px)',
                margin: '0 0 0 auto',
                transform: 'translate(-80px, -30px)',
              }}
              onMouseLeave={() => setIsDrawing(false)}
            >
              {pixels.map((pixel, index) => (
                <button
                  key={index}
                  type="button"
                  onMouseDown={() => { setIsDrawing(true); handlePaint(index); }}
                  onMouseUp={() => setIsDrawing(false)}
                  onMouseEnter={() => { if (isDrawing) handlePaint(index); }}
                  onClick={() => handlePaint(index)}
                  style={{
                    backgroundColor: pixel === -1 ? 'rgba(3, 10, 16, 0.7)' : formatColor(pixel),
                    border: '1px solid rgba(255,255,255,0.05)',
                    boxShadow: pixel === -1 ? 'inset 0 0 0 1px rgba(101,247,255,0.08)' : `0 0 8px ${formatColor(pixel)}44`,
                    cursor: 'crosshair',
                    padding: 0,
                    minWidth: 0,
                    minHeight: 0,
                    aspectRatio: '1 / 1',
                  }}
                />
              ))}
            </div>

            <div className="api-section" style={{ display: 'flex', flexDirection: 'column', gap: '8px', minHeight: 0 }}>
              <div className="api-title">[ SAVED COLORS ]</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px', alignContent: 'start', width: '85px' }}>
                {savedColors.length === 0 && (
                  <div className="pixel-text" style={{ fontSize: '0.7rem', opacity: 0.75, gridColumn: '1 / -1' }}>
                    EMPTY
                  </div>
                )}
                {savedColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setPaintColor(color)}
                    style={{
                      width: '100%',
                      aspectRatio: '1 / 1',
                      background: formatColor(color),
                      border: paintColor === color ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.15)',
                      boxShadow: paintColor === color ? `0 0 12px ${formatColor(color)}` : 'none',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
