import { useEffect, useState } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { loadPlayerState, savePlayerState } from '../data/playerState';

const KEY_BINDINGS = [
  { action: 'MOVE LEFT', key: 'LEFT / A', group: 'NAV' },
  { action: 'MOVE RIGHT', key: 'RIGHT / D', group: 'NAV' },
  { action: 'FIRE SLOT 01', key: 'Q', group: 'ARM' },
  { action: 'FIRE SLOT 02', key: 'W', group: 'ARM' },
  { action: 'FIRE SLOT 03', key: 'E', group: 'ARM' },
  { action: 'FIRE SELECTED', key: 'SPACE', group: 'ARM' },
] as const;

interface SettingsScreenProps {
  onClose?: () => void;
}

const SettingsScreen = ({ onClose }: SettingsScreenProps) => {
  const { goBack } = useNavigation();
  const [state, setState] = useState(() => loadPlayerState());
  const close = onClose ?? goBack;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [close]);

  const updateSetting = (key: 'bgmVolume' | 'seVolume', value: number) => {
    const nextState = { ...state, settings: { ...state.settings, [key]: value } };
    setState(nextState);
    savePlayerState(nextState);
  };

  const audioChannels = [
    { label: 'MUSIC BUS', key: 'bgmVolume' as const, value: state.settings.bgmVolume, code: 'CH.01' },
    { label: 'EFFECT BUS', key: 'seVolume' as const, value: state.settings.seVolume, code: 'CH.02' },
  ];

  return (
    <div className="settings-overlay" onClick={close} role="presentation">
      <div
        className="settings-terminal screen--ui-glow"
        role="dialog"
        aria-modal="true"
        aria-label="System settings"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="bg-dot-matrix" />
        <div className="bg-vignette" />
        <div className="crt-overlay" />

        <div className="settings-terminal__shell app-container--bloom">
          <header className="top-frame settings-terminal__header">
            <div className="settings-terminal__header-left">
              <div className="frame-label neon-text">SYS_TERMINAL: //ROOT/SYSTEM/SETTINGS</div>
              <button className="settings-terminal__close" onClick={close}>
                ESC CLOSE
              </button>
            </div>
            <div className="settings-terminal__status">
              <span className="status-dot" />
              PROFILE / LOCAL
            </div>
          </header>

          <main className="settings-terminal__layout">
            <aside className="settings-terminal__nav glow-box bracket-box">
              <div className="settings-terminal__nav-heading">[ CONFIG CHANNELS ]</div>
              <a href="#settings-audio" className="settings-terminal__nav-item settings-terminal__nav-item--active">
                <span>01</span><strong>AUDIO BUS</strong><small>OUTPUT LEVELS</small>
              </a>
              <a href="#settings-controls" className="settings-terminal__nav-item">
                <span>02</span><strong>CONTROL MAP</strong><small>COMBAT INPUT</small>
              </a>
              <a href="#settings-storage" className="settings-terminal__nav-item settings-terminal__nav-item--danger">
                <span>03</span><strong>LOCAL STORAGE</strong><small>PROFILE DATA</small>
              </a>
              <div className="settings-terminal__profile">
                <span>PILOT</span><strong>PILOT_01</strong>
                <span>REVISION</span><strong>CB.26.07</strong>
                <span>STATUS</span><strong>READY</strong>
              </div>
            </aside>

            <div className="settings-terminal__workspace">
              <section className="settings-terminal__summary glow-box bracket-box">
                <div>
                  <div className="settings-terminal__eyebrow">SYSTEM CALIBRATION</div>
                  <h1>SETTINGS</h1>
                </div>
                <p>音響出力と戦闘入力を調整します。変更内容はローカルプロファイルへ即時保存されます。</p>
                <div className="settings-terminal__summary-state"><span>WRITE</span><strong>AUTO</strong></div>
              </section>

              <section id="settings-audio" className="settings-terminal__panel settings-terminal__panel--audio glow-box bracket-box">
                <div className="settings-terminal__panel-heading">
                  <div><span>01 / SIGNAL MIX</span><h2>[ AUDIO CHANNELS ]</h2></div>
                  <strong>LIVE OUTPUT</strong>
                </div>
                <div className="settings-terminal__audio-grid">
                  {audioChannels.map((channel) => {
                    const percentage = Math.round(channel.value * 100);
                    return (
                      <label key={channel.key} className="settings-terminal__channel">
                        <div className="settings-terminal__channel-meta">
                          <span>{channel.code}</span><strong>{channel.label}</strong><output>{percentage}</output>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={channel.value}
                          style={{ '--level': `${percentage}%` } as React.CSSProperties}
                          onChange={(event) => updateSetting(channel.key, Number(event.target.value))}
                        />
                        <div className="settings-terminal__scale"><span>MIN</span><i /><i /><i /><i /><span>MAX</span></div>
                      </label>
                    );
                  })}
                </div>
              </section>

              <section id="settings-controls" className="settings-terminal__panel settings-terminal__panel--controls glow-box bracket-box orange-brackets">
                <div className="settings-terminal__panel-heading">
                  <div><span>02 / INPUT MATRIX</span><h2>[ CONTROL MAP ]</h2></div>
                  <strong>FIXED LAYOUT</strong>
                </div>
                <div className="settings-terminal__binding-grid">
                  {KEY_BINDINGS.map((binding) => (
                    <div key={binding.action} className="settings-terminal__binding">
                      <span>{binding.group}</span><strong>{binding.action}</strong><kbd>{binding.key}</kbd>
                    </div>
                  ))}
                </div>
              </section>

              <section id="settings-storage" className="settings-terminal__storage">
                <div><span>03 / LOCAL STORAGE</span><strong>PURGE PROFILE DATA</strong><p>設定、スキン、カスタムコードを初期状態へ戻します。</p></div>
                <button
                  onClick={() => {
                    if (window.confirm('すべての設定とカスタムコードをリセットしますか？')) {
                      localStorage.clear();
                      window.location.reload();
                    }
                  }}
                >RESET ALL DATA</button>
              </section>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default SettingsScreen;
