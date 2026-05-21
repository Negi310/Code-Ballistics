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

  const binds = [
    { action: 'Move Left',     key: '← / A' },
    { action: 'Move Right',    key: '→ / D' },
    { action: 'Fire Slot 1',   key: 'Q' },
    { action: 'Fire Slot 2',   key: 'W' },
    { action: 'Fire Slot 3',   key: 'E' },
    { action: 'Fire Selected', key: 'Space' },
  ];

  return (
    <div className="screen screen--scrollable">
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← BACK</button>

      <div style={{
        zIndex: 1, width: '100%', maxWidth: 720,
        padding: '56px 32px 48px',
        display: 'flex', flexDirection: 'column', gap: 1,
        fontFamily: 'var(--font-mono)',
      }}>
        {/* Header */}
        <div style={{
          borderBottom: '1px solid rgba(0,255,65,0.2)',
          paddingBottom: 8, marginBottom: 16,
          fontSize: 11, color: '#00a827', letterSpacing: 3,
        }}>
          ▷ OPTIONS — SYSTEM CONFIGURATION
        </div>

        {/* Volume */}
        <div style={{ border: '1px solid rgba(0,255,65,0.12)', background: '#010901', padding: 20, marginBottom: 1 }}>
          <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2, marginBottom: 16 }}>▷ AUDIO</div>

          {[
            { label: 'BGM VOLUME', key: 'bgmVolume' as const, value: state.settings.bgmVolume },
            { label: 'SE VOLUME',  key: 'seVolume'  as const, value: state.settings.seVolume  },
          ].map(s => (
            <div key={s.key} style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: '#00a827', letterSpacing: 1 }}>{s.label}</span>
                <span style={{ fontSize: 11, color: '#00ff41' }}>{Math.round(s.value * 100)}%</span>
              </div>
              <input
                type="range" min={0} max={1} step={0.01}
                className="slider"
                value={s.value}
                onChange={e => updateSetting(s.key, parseFloat(e.target.value))}
              />
            </div>
          ))}
        </div>

        {/* Key bindings */}
        <div style={{ border: '1px solid rgba(0,255,65,0.12)', background: '#010901', padding: 20, marginBottom: 1 }}>
          <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2, marginBottom: 12 }}>▷ KEY BINDINGS</div>
          {binds.map(b => (
            <div key={b.action} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '6px 0', borderBottom: '1px solid rgba(0,255,65,0.06)',
            }}>
              <span style={{ fontSize: 11, color: '#00a827' }}>{b.action}</span>
              <span style={{
                fontSize: 11, color: '#00ff41',
                border: '1px solid rgba(0,255,65,0.3)',
                padding: '2px 12px', letterSpacing: 1,
              }}>
                {b.key}
              </span>
            </div>
          ))}
        </div>

        {/* Danger zone */}
        <div style={{ border: '1px solid rgba(255,49,49,0.15)', background: '#010901', padding: 20 }}>
          <div style={{ fontSize: 9, color: '#ff3131', letterSpacing: 2, marginBottom: 12 }}>▷ DANGER ZONE</div>
          <button
            className="neon-btn neon-btn--rose"
            style={{ width: '100%', fontSize: 11, color: '#ff3131', borderColor: 'rgba(255,49,49,0.4)' }}
            onClick={() => {
              if (window.confirm('すべての設定とカスタムコードをリセットしますか？')) {
                localStorage.clear();
                window.location.reload();
              }
            }}
          >
            RESET ALL DATA
          </button>
          <div style={{ fontSize: 9, color: '#005015', marginTop: 8, textAlign: 'center' }}>
            ※不具合がある場合は一度リセットをお試しください
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsScreen;
