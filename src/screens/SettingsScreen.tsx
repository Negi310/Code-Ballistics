import { useState } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { loadPlayerState, savePlayerState } from '../data/playerState';

const SettingsScreen = () => {
  const { goBack } = useNavigation();
  const [state, setState] = useState(() => loadPlayerState());

  const updateSetting = (key: 'bgmVolume' | 'seVolume', value: number) => {
    const newState = { ...state, settings: { ...state.settings, [key]: value } };
    setState(newState);
    savePlayerState(newState);
  };

  return (
    <div className="screen screen--scrollable">
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← Back</button>

      <div style={{ zIndex: 1, width: '100%', maxWidth: 800, padding: '72px 32px 48px', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <h2 className="section-title">Settings</h2>

        <div className="glass-panel" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 28 }}>
          {/* BGM Volume */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <label style={{ fontFamily: 'var(--font-display)', fontSize: 13, letterSpacing: 1, color: 'var(--color-text-primary)' }}>
                BGM Volume
              </label>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--color-accent-cyan)' }}>
                {Math.round(state.settings.bgmVolume * 100)}%
              </span>
            </div>
            <input
              type="range" min={0} max={1} step={0.01}
              className="slider"
              value={state.settings.bgmVolume}
              onChange={e => updateSetting('bgmVolume', parseFloat(e.target.value))}
            />
          </div>

          {/* SE Volume */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <label style={{ fontFamily: 'var(--font-display)', fontSize: 13, letterSpacing: 1, color: 'var(--color-text-primary)' }}>
                SE Volume
              </label>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--color-accent-cyan)' }}>
                {Math.round(state.settings.seVolume * 100)}%
              </span>
            </div>
            <input
              type="range" min={0} max={1} step={0.01}
              className="slider"
              value={state.settings.seVolume}
              onChange={e => updateSetting('seVolume', parseFloat(e.target.value))}
            />
          </div>

          {/* Keybinds (placeholder) */}
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, letterSpacing: 1, color: 'var(--color-text-primary)', marginBottom: 12 }}>
              Key Bindings
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { action: 'Move Left', key: '← / A' },
                { action: 'Move Right', key: '→ / D' },
                { action: 'Fire Slot 1', key: 'J' },
                { action: 'Fire Slot 2', key: 'K' },
                { action: 'Fire Slot 3', key: 'L' },
                { action: 'Fire Selected', key: 'Space' },
              ].map(bind => (
                <div key={bind.action} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '8px 12px', background: 'rgba(0,0,0,0.3)', borderRadius: 6,
                }}>
                  <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{bind.action}</span>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: 12,
                    padding: '2px 10px', background: 'rgba(0,229,255,0.1)',
                    border: '1px solid rgba(0,229,255,0.3)', borderRadius: 4,
                    color: 'var(--color-accent-cyan)',
                  }}>
                    {bind.key}
                  </span>
                </div>
              ))}
            </div>
          </div>
          {/* Reset Data */}
          <div style={{ marginTop: 12, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 24 }}>
            <button 
              className="neon-btn neon-btn--rose" 
              style={{ width: '100%', fontSize: 12 }}
              onClick={() => {
                if (window.confirm('すべての設定とカスタムコードをリセットしますか？')) {
                  localStorage.clear();
                  window.location.reload();
                }
              }}
            >
              RESET ALL DATA
            </button>
            <p style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 8, textAlign: 'center' }}>
              ※不具合がある場合は一度リセットをお試しください
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsScreen;
