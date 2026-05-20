import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { getCharacterById } from '../data/characters';
import { loadPlayerState, savePlayerState } from '../data/playerState';
import CodeEditor from '../components/CodeEditor';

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

  return (
    <div className="screen screen--scrollable">
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← Back</button>

      <div style={{ zIndex: 1, width: '100%', maxWidth: 800, padding: '72px 24px 48px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h2 className="section-title">
          Bullet Slot {slot + 1} — {char?.name || 'Unknown'}
        </h2>

        {/* Available APIs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--color-text-muted)', fontFamily: 'var(--font-display)', letterSpacing: 1 }}>
            AVAILABLE APIs:
          </span>
          {char?.allowedAPIs.map(api => (
            <span key={api} className="badge">{api}</span>
          ))}
        </div>

        {/* Default / Custom toggle */}
        <div className="tab-bar" style={{ maxWidth: 300, alignSelf: 'center' }}>
          <button
            className={`tab-bar__item ${useDefault ? 'tab-bar__item--active' : ''}`}
            onClick={() => setUseDefault(true)}
          >
            Default
          </button>
          <button
            className={`tab-bar__item ${!useDefault ? 'tab-bar__item--active' : ''}`}
            onClick={() => setUseDefault(false)}
          >
            Custom
          </button>
        </div>

        {useDefault ? (
          /* Preset selection */
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            {presets.map((preset, i) => (
              <button
                key={i}
                className={`card ${presetIndex === i ? 'card--selected' : ''}`}
                onClick={() => setPresetIndex(i)}
                style={{ cursor: 'pointer', width: 200, textAlign: 'center' }}
              >
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>
                  {preset.name}
                </div>
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
                  {preset.description}
                </div>
                <code style={{
                  display: 'block', fontSize: 10, color: 'var(--color-accent-cyan)',
                  fontFamily: 'var(--font-mono)', background: 'rgba(0,0,0,0.3)',
                  padding: 8, borderRadius: 4, textAlign: 'left', wordBreak: 'break-all',
                }}>
                  {preset.code}
                </code>
              </button>
            ))}
          </div>
        ) : (
          /* Custom code editor */
          <div className="glass-panel" style={{ padding: 16, flex: 1 }}>
            <div style={{ height: 300, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
              <CodeEditor code={customCode} onChange={setCustomCode} />
            </div>
          </div>
        )}

        <button className="neon-btn neon-btn--cyan" onClick={goBack} style={{ alignSelf: 'center' }}>
          ✓ Save & Back
        </button>
      </div>
    </div>
  );
};

export default BulletCustomizeScreen;
