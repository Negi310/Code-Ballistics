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
        className="screen screen--settings settings-v2 settings-v2--overlay"
        role="dialog"
        aria-modal="true"
        aria-label="System settings"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="settings-v2__aurora" />
        <div className="settings-v2__noise" />

        <div className="settings-v2__shell">
        <header className="settings-v2__header">
          <button className="settings-v2__back" onClick={close} aria-label="Close settings">
            <span>×</span> CLOSE
          </button>
          <div className="settings-v2__brand">
            <span>CODE BALLISTICS</span>
            <strong>FLIGHT DECK / SYSTEM CONFIG</strong>
          </div>
          <div className="settings-v2__header-status">
            <span className="settings-v2__pulse" />
            LOCAL PROFILE ACTIVE
          </div>
        </header>

        <main className="settings-v2__layout">
          <aside className="settings-v2__rail">
            <div className="settings-v2__rail-label">CONFIG CHANNELS</div>
            <a href="#audio" className="settings-v2__rail-item settings-v2__rail-item--active">
              <span>01</span><strong>AUDIO</strong><small>Signal mix</small>
            </a>
            <a href="#controls" className="settings-v2__rail-item">
              <span>02</span><strong>CONTROLS</strong><small>Input map</small>
            </a>
            <a href="#storage" className="settings-v2__rail-item settings-v2__rail-item--danger">
              <span>03</span><strong>STORAGE</strong><small>Local data</small>
            </a>
            <div className="settings-v2__rail-readout">
              <span>PROFILE</span><strong>PILOT_01</strong>
              <span>REVISION</span><strong>CB.26.07</strong>
              <span>SYNC</span><strong>LOCAL</strong>
            </div>
          </aside>

          <div className="settings-v2__workspace">
            <section className="settings-v2__hero">
              <div>
                <span className="settings-v2__eyebrow">SYSTEM CALIBRATION</span>
                <h1>MAKE THE MACHINE<br /><em>YOURS.</em></h1>
              </div>
              <p>戦闘端末の音響と入力を調整します。変更は操作と同時にローカルへ保存されます。</p>
            </section>

            <section id="audio" className="settings-v2__section settings-v2__section--audio">
              <div className="settings-v2__section-heading">
                <div><span>01 / SIGNAL MIX</span><h2>AUDIO CHANNELS</h2></div>
                <span className="settings-v2__badge">LIVE OUTPUT</span>
              </div>
              <div className="settings-v2__audio-grid">
                {audioChannels.map((channel) => {
                  const percentage = Math.round(channel.value * 100);
                  return (
                    <label key={channel.key} className="settings-v2__channel">
                      <div className="settings-v2__channel-top">
                        <span>{channel.code}</span><strong>{channel.label}</strong><output>{percentage}<small>%</small></output>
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
                      <div className="settings-v2__ticks" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
                    </label>
                  );
                })}
              </div>
            </section>

            <section id="controls" className="settings-v2__section settings-v2__section--controls">
              <div className="settings-v2__section-heading">
                <div><span>02 / INPUT MATRIX</span><h2>CONTROL MAP</h2></div>
                <span className="settings-v2__badge settings-v2__badge--violet">FIXED LAYOUT</span>
              </div>
              <div className="settings-v2__binding-grid">
                {KEY_BINDINGS.map((binding) => (
                  <div key={binding.action} className="settings-v2__binding">
                    <span>{binding.group}</span><strong>{binding.action}</strong><kbd>{binding.key}</kbd>
                  </div>
                ))}
              </div>
            </section>

            <section id="storage" className="settings-v2__storage">
              <div><span>03 / STORAGE</span><strong>PURGE LOCAL PROFILE</strong><p>設定、スキン、カスタムコードを初期状態へ戻します。</p></div>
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
