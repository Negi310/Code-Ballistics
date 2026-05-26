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

  const sliderRows = [
    { label: 'BGM VOLUME', key: 'bgmVolume' as const, value: state.settings.bgmVolume, color: 'var(--color-cyan)' },
    { label: 'SE VOLUME', key: 'seVolume' as const, value: state.settings.seVolume, color: 'var(--color-green)' },
  ];

  return (
    <div className="screen screen--menu screen--ui-glow" style={{ background: 'var(--color-bg-primary)', overflow: 'hidden' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <div className="crt-overlay"></div>

      <div className="app-container app-container--bloom" style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        padding: '3rem 17.5vw',
        position: 'relative',
        zIndex: 9995,
        overflow: 'hidden',
      }}>
        <header className="top-frame" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderTop: '2px solid var(--color-green)', paddingTop: '0.5rem', position: 'relative' }}>
          <div className="frame-label neon-text" style={{ fontSize: '0.75rem', letterSpacing: '0.1em', opacity: 0.8, marginLeft: '1rem' }}>
            SYS_TERMINAL: //ROOT/SETTINGS
          </div>
          <button className="settings-back-btn" onClick={goBack}>BACK</button>
        </header>

        <main style={{ flex: 1, display: 'grid', gridTemplateRows: 'auto 1fr', gap: '1.2rem', minHeight: 0, paddingTop: '2rem' }}>
          <section className="settings-hero">
            <div>
              <div className="settings-kicker">CONFIGURATION ARRAY</div>
              <h1 className="settings-title">SYSTEM SETTINGS</h1>
              <p className="settings-copy">音量、操作系、データ管理を現在の CRT UI と同じ視覚言語で一箇所に集約します。</p>
            </div>
            <div className="settings-status">
              <div className="settings-status__label">PROFILE STATUS</div>
              <div className="settings-status__value">STABLE</div>
            </div>
          </section>

          <section className="settings-grid">
            <div className="settings-panel settings-panel--primary">
              <div className="settings-panel__header">
                <span>AUDIO CALIBRATION</span>
                <span className="settings-panel__tag">LIVE</span>
              </div>
              <div className="settings-stack">
                {sliderRows.map((item) => (
                  <div key={item.key} className="settings-slider-row">
                    <div className="settings-slider-row__meta">
                      <span>{item.label}</span>
                      <span style={{ color: item.color }}>{Math.round(item.value * 100)}%</span>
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
                <span>音量は即時保存され、次回起動時にも保持されます。</span>
              </div>
            </div>

            <div className="settings-column">
              <div className="settings-panel settings-panel--secondary">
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

              <div className="settings-panel settings-panel--danger">
                <div className="settings-panel__header">
                  <span>DANGER ZONE</span>
                  <span className="settings-panel__tag settings-panel__tag--danger">HIGH RISK</span>
                </div>
                <p className="settings-danger-copy">保存済み設定、スキン、カスタムコードをすべて初期化します。不具合時の最終手段として使用してください。</p>
                <button
                  className="settings-danger-btn"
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

      <style>{`
        .top-frame::before, .top-frame::after {
          content: "";
          position: absolute;
          top: 0;
          width: 10px;
          height: 15px;
          border-top: 2px solid var(--color-green);
        }
        .top-frame::before { left: 0; border-left: 2px solid var(--color-green); }
        .top-frame::after { right: 0; border-right: 2px solid var(--color-green); }

        .settings-back-btn,
        .settings-danger-btn {
          background: transparent;
          font-family: var(--font-title);
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.16s ease;
          position: relative;
          overflow: hidden;
        }
        .settings-back-btn::before,
        .settings-danger-btn::before {
          content: '';
          position: absolute;
          inset: 0;
          left: -100%;
          transition: left 0.2s ease-in-out;
          z-index: -1;
        }
        .settings-back-btn:hover::before,
        .settings-danger-btn:hover::before {
          left: 0;
        }
        .settings-back-btn {
          color: var(--color-amber);
          border: 2px solid var(--color-amber);
          font-size: 2rem;
          padding: 0.3rem 1.4rem;
          box-shadow: 0 0 8px rgba(255,196,37,0.2), inset 0 0 8px rgba(255,196,37,0.12);
        }
        .settings-back-btn::before {
          background: var(--color-amber);
        }
        .settings-back-btn:hover {
          color: var(--color-bg-primary);
          box-shadow: 0 0 14px rgba(255,196,37,0.35), inset 0 0 14px rgba(255,196,37,0.18);
        }

        .settings-hero {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 1.5rem;
          padding: 1.25rem 1.4rem;
          border: 1px solid rgba(51, 255, 119, 0.24);
          background:
            linear-gradient(135deg, rgba(51, 255, 119, 0.07), rgba(29, 255, 226, 0.03)),
            rgba(7, 14, 26, 0.82);
          box-shadow: inset 0 0 24px rgba(51, 255, 119, 0.06);
        }
        .settings-kicker {
          color: var(--color-cyan);
          font-family: var(--font-title);
          font-size: 1.25rem;
          letter-spacing: 0.18em;
          margin-bottom: 0.35rem;
        }
        .settings-title {
          margin: 0;
          color: var(--color-green);
          font-family: var(--font-title);
          font-size: clamp(3.4rem, 4.5vw, 5.2rem);
          letter-spacing: 0.08em;
          line-height: 0.9;
          text-shadow: 0 0 14px rgba(51, 255, 119, 0.32);
        }
        .settings-copy {
          max-width: 640px;
          margin: 0.85rem 0 0;
          color: var(--color-text-slate-light);
          font-family: var(--font-mono);
          font-size: 0.96rem;
          line-height: 1.6;
        }
        .settings-status {
          min-width: 210px;
          padding: 1rem 1.1rem;
          border: 1px solid rgba(29, 255, 226, 0.24);
          background: linear-gradient(180deg, rgba(29, 255, 226, 0.05), rgba(0, 0, 0, 0.18));
        }
        .settings-status__label {
          color: var(--color-text-slate-dim);
          font-family: var(--font-title);
          font-size: 1.15rem;
          letter-spacing: 0.16em;
        }
        .settings-status__value {
          color: var(--color-cyan);
          font-family: var(--font-title);
          font-size: 2.8rem;
          margin-top: 0.35rem;
          text-shadow: 0 0 12px rgba(29, 255, 226, 0.3);
        }
        .settings-grid {
          display: grid;
          gridTemplateColumns: minmax(0, 1.2fr) minmax(320px, 0.95fr);
          gap: 1rem;
          min-height: 0;
        }
        .settings-column,
        .settings-panel {
          min-height: 0;
        }
        .settings-column {
          display: grid;
          grid-template-rows: minmax(0, 1fr) auto;
          gap: 1rem;
        }
        .settings-panel {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          padding: 1.1rem 1.2rem;
          border: 1px solid rgba(169, 202, 222, 0.18);
          background: rgba(7, 14, 26, 0.84);
          box-shadow: inset 0 0 20px rgba(255, 255, 255, 0.02);
          overflow: hidden;
        }
        .settings-panel--primary {
          border-color: rgba(51, 255, 119, 0.24);
          box-shadow: inset 0 0 22px rgba(51, 255, 119, 0.05);
        }
        .settings-panel--secondary {
          border-color: rgba(29, 255, 226, 0.2);
          box-shadow: inset 0 0 22px rgba(29, 255, 226, 0.04);
        }
        .settings-panel--danger {
          border-color: rgba(255, 79, 79, 0.24);
          box-shadow: inset 0 0 18px rgba(255, 79, 79, 0.04);
        }
        .settings-panel__header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 0.8rem;
          padding-bottom: 0.75rem;
          border-bottom: 1px dashed rgba(169, 202, 222, 0.16);
          color: var(--color-green);
          font-family: var(--font-title);
          font-size: 1.45rem;
          letter-spacing: 0.14em;
        }
        .settings-panel__tag {
          color: var(--color-green);
          border: 1px solid rgba(51, 255, 119, 0.28);
          padding: 0.1rem 0.55rem;
          font-size: 1rem;
          letter-spacing: 0.14em;
        }
        .settings-panel__tag--cyan {
          color: var(--color-cyan);
          border-color: rgba(29, 255, 226, 0.3);
        }
        .settings-panel__tag--danger {
          color: var(--color-red);
          border-color: rgba(255, 79, 79, 0.32);
        }
        .settings-stack,
        .settings-bind-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          min-height: 0;
        }
        .settings-bind-list {
          overflow-y: auto;
          gap: 0.25rem;
          padding-right: 0.35rem;
        }
        .settings-slider-row {
          display: flex;
          flex-direction: column;
          gap: 0.55rem;
        }
        .settings-slider-row__meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          color: var(--color-text-slate-light);
          font-family: var(--font-title);
          font-size: 1.35rem;
          letter-spacing: 0.08em;
        }
        .settings-slider {
          width: 100%;
          accent-color: var(--color-green);
        }
        .settings-hint {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          margin-top: auto;
          padding: 0.9rem 1rem;
          border: 1px solid rgba(29, 255, 226, 0.16);
          background: rgba(29, 255, 226, 0.04);
          color: var(--color-text-slate-light);
          font-family: var(--font-mono);
          font-size: 0.88rem;
        }
        .settings-hint__title {
          color: var(--color-cyan);
          font-family: var(--font-title);
          font-size: 1.05rem;
          letter-spacing: 0.16em;
        }
        .settings-bind-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 1rem;
          padding: 0.8rem 0;
          border-bottom: 1px solid rgba(169, 202, 222, 0.08);
          color: var(--color-text-slate-light);
          font-family: var(--font-mono);
          font-size: 0.86rem;
        }
        .settings-bind-key {
          color: var(--color-cyan);
          border: 1px solid rgba(29, 255, 226, 0.22);
          padding: 0.28rem 0.7rem;
          font-family: var(--font-title);
          font-size: 1.2rem;
          letter-spacing: 0.08em;
          min-width: 96px;
          text-align: center;
          box-shadow: inset 0 0 10px rgba(29, 255, 226, 0.04);
        }
        .settings-danger-copy {
          margin: 0;
          color: var(--color-text-slate-light);
          font-family: var(--font-mono);
          font-size: 0.9rem;
          line-height: 1.6;
        }
        .settings-danger-btn {
          align-self: flex-start;
          color: var(--color-red);
          border: 2px solid var(--color-red);
          padding: 0.55rem 1.2rem;
          font-size: 1.7rem;
          box-shadow: 0 0 10px rgba(255, 79, 79, 0.14), inset 0 0 10px rgba(255, 79, 79, 0.08);
        }
        .settings-danger-btn::before {
          background: var(--color-red);
        }
        .settings-danger-btn:hover {
          color: var(--color-bg-primary);
          box-shadow: 0 0 14px rgba(255, 79, 79, 0.28), inset 0 0 12px rgba(255, 79, 79, 0.12);
        }

        @media (max-width: 1100px) {
          .settings-grid {
            grid-template-columns: 1fr;
          }
          .settings-column {
            grid-template-rows: auto auto;
          }
          .settings-hero {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
};

export default SettingsScreen;
