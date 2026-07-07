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
          <div className="settings-header__status">
            <div className="settings-header__status-label">PROFILE STATUS</div>
            <div className="settings-header__status-value">STABLE</div>
          </div>
        </header>

        <main className="settings-layout">
          <section className="settings-hero glow-box bracket-box">
            <div className="settings-hero__copy">
              <div className="settings-kicker">CONFIGURATION ARRAY</div>
              <h1 className="settings-title">SYSTEM SETTINGS</h1>
              <p className="settings-copy">音量、操作系、データ管理を現在の CRT UI と同じ視覚言語で一箇所に集約します。</p>
            </div>
            <div className="settings-hero__meta">
              <div className="settings-hero__meta-row"><span>SYNC</span><strong>ACTIVE</strong></div>
              <div className="settings-hero__meta-row"><span>PROFILE</span><strong>LOCAL PILOT</strong></div>
              <div className="settings-hero__meta-row"><span>BACKUP</span><strong>ENABLED</strong></div>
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
