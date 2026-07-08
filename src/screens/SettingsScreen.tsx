import { useState } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { loadPlayerState, savePlayerState } from '../data/playerState';

const SettingsScreen = () => {
  const { goBack, navigate } = useNavigation();
  const [state, setState] = useState(() => loadPlayerState());

  const updateSetting = (key: 'bgmVolume' | 'seVolume', value: number) => {
    const newState = { ...state, settings: { ...state.settings, [key]: value } };
    setState(newState);
    savePlayerState(newState);
  };

  const binds = [
    { action: 'MOVE LEFT', key: 'LEFT / A' },
    { action: 'MOVE RIGHT', key: 'RIGHT / D' },
    { action: 'FIRE SLOT 01', key: 'Q' },
    { action: 'FIRE SLOT 02', key: 'W' },
    { action: 'FIRE SLOT 03', key: 'E' },
    { action: 'FIRE SELECTED', key: 'SPACE' },
  ];

  const sliderRows = [
    { label: 'BGM VOLUME', key: 'bgmVolume' as const, value: state.settings.bgmVolume, colorClass: 'settings-meter__value--cyan' },
    { label: 'SE VOLUME', key: 'seVolume' as const, value: state.settings.seVolume, colorClass: 'settings-meter__value--green' },
  ];
  const iconBtnStyle = { display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'none', border: 'none', color: 'var(--neon-green)', cursor: 'pointer', transition: 'all 0.2s', opacity: 0.8 } as React.CSSProperties;
  const svgStyle = { width: 24, height: 24 } as React.CSSProperties;
  const iconLabelStyle = { fontSize: '0.6rem', marginTop: '4px', textTransform: 'uppercase' } as React.CSSProperties;

  return (
    <div className="screen screen--settings screen--ui-glow" style={{ background: 'var(--color-bg-primary)', overflow: 'hidden' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <div className="crt-overlay" />

      <div className="app-container app-container--bloom settings-shell">
        <header className="top-frame settings-header">
          <div className="settings-header__left">
            <div className="frame-label neon-text settings-header__path">SYS_TERMINAL: //ROOT/SETTINGS</div>
            <button className="back-btn menu-btn menu-btn-amber settings-back-btn" onClick={goBack}>
              ESC BACK
            </button>
          </div>
          <div className="sys-icons settings-header__icons">
            <button className="icon-btn" style={iconBtnStyle}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Account</span>
            </button>
            <button className="icon-btn" style={iconBtnStyle} onClick={() => navigate('settings')}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Settings</span>
            </button>
            <button className="icon-btn" style={iconBtnStyle} onClick={goBack}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                <line x1="12" y1="2" x2="12" y2="12" />
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Exit</span>
            </button>
          </div>
        </header>

        <main className="settings-layout">
          <section className="settings-hero glow-box bracket-box">
            <div className="settings-hero__copy">
              <div className="settings-kicker">CONFIGURATION ARRAY</div>
              <h1 className="settings-title">SYSTEM SETTINGS</h1>
              <p className="settings-copy">音量、入力、ローカルデータ管理を一枚の CRT コンソールに集約します。</p>
            </div>
          </section>

          <section className="settings-grid">
            <div className="settings-panel settings-panel--primary glow-box bracket-box">
              <div className="settings-panel__header">
                <span>AUDIO CALIBRATION</span>
                <span className="settings-panel__tag">LIVE</span>
              </div>

              <div className="settings-stack">
                {sliderRows.map((item) => (
                  <div key={item.key} className="settings-slider-row">
                    <div className="settings-slider-row__meta">
                      <span>{item.label}</span>
                      <span className={`settings-meter__value ${item.colorClass}`}>{Math.round(item.value * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      className="settings-slider"
                      value={item.value}
                      onChange={(e) => updateSetting(item.key, parseFloat(e.target.value))}
                    />
                  </div>
                ))}
              </div>

              <div className="settings-hint">
                <span className="settings-hint__title">SIGNAL NOTE</span>
                <span>音量は即時保存され、次回起動時にも同じ設定値が適用されます。</span>
              </div>
            </div>

            <div className="settings-column">
              <div className="settings-panel settings-panel--secondary glow-box bracket-box">
                <div className="settings-panel__header">
                  <span>KEY BINDINGS</span>
                  <span className="settings-panel__tag settings-panel__tag--cyan">STATIC</span>
                </div>
                <div className="settings-bind-list">
                  {binds.map((bind) => (
                    <div key={bind.action} className="settings-bind-row">
                      <span>{bind.action}</span>
                      <span className="settings-bind-key">{bind.key}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="settings-panel settings-panel--danger glow-box bracket-box">
                <div className="settings-panel__header">
                  <span>DANGER ZONE</span>
                  <span className="settings-panel__tag settings-panel__tag--danger">HIGH RISK</span>
                </div>
                <p className="settings-danger-copy">保存済み設定、スキン、カスタムコードをすべて初期化します。不具合時の最終手段として使用してください。</p>
                <button
                  className="neon-btn neon-btn--red settings-danger-btn"
                  onClick={() => {
                    if (window.confirm('すべての設定とカスタムコードをリセットしますか？')) {
                      localStorage.clear();
                      window.location.reload();
                    }
                  }}
                >
                  RESET ALL DATA
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default SettingsScreen;
