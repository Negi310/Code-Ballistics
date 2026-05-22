import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';

const TermRow = ({ label, value, color }: { label: string; value: string; color?: string }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--font-mono)', lineHeight: 1.8 }}>
    <span style={{ color: 'var(--color-text-slate-dim)' }}>{label}</span>
    <span style={{ color: color || 'var(--color-text-slate)' }}>{value}</span>
  </div>
);

const menuItems = [
  { id: 'online',   label: 'ONLINE MATCH',     desc: '1vs1 リアルタイム対戦',   key: 'O', accent: '#00e5c8' },
  { id: 'offline',  label: 'OFFLINE PRACTICE', desc: 'CPUとの模擬戦',           key: 'P', accent: '#00ff41' },
  { id: 'editor',   label: 'SANDBOX',          desc: '自由に弾を試す / テスト環境', key: 'S', accent: '#00ff41' },
  { id: 'database', label: 'DATABASE',         desc: 'API / 変数リファレンス',   key: 'D', accent: '#00ff41' },
  { id: 'settings', label: 'OPTIONS',          desc: '各種設定',                key: 'O', accent: '#00ff41' },
];

const battleLog = [
  { time: '05/18 21:15', opponent: 'CODE_MASTER',  result: 'LOSE' },
  { time: '05/18 21:10', opponent: 'ALGORITHM_77', result: 'WIN' },
  { time: '05/18 21:03', opponent: 'DEBUG_KING',   result: 'LOSE' },
  { time: '05/18 20:58', opponent: 'SYNAPSE_Z',    result: 'WIN' },
  { time: '05/18 20:45', opponent: 'PLAYER_7231',  result: 'WIN' },
];

const quickRef = [
  { name: 'Enemy.X',  desc: '敵のX座標（0-1）' },
  { name: 'Enemy.Y',  desc: '敵のY座標（0-1）' },
  { name: 'Enemy.HP', desc: '敵のHP（数値）' },
  { name: 'Self.X',   desc: '自機のX座標（0-1）' },
  { name: 'Self.Y',   desc: '自機のY座標（0-1）' },
  { name: 'Box.X',    desc: 'ボックスのX座標' },
  { name: 'Box.HP',   desc: 'ボックスのHP' },
  { name: 'Box.MaxHP',desc: 'ボックスの最大HP' },
  { name: 'Time',     desc: '経過時間（秒）' },
  { name: 'Phase',    desc: '試合のフェーズ（1-3）' },
];

const MenuScreen = () => {
  const { navigate } = useNavigation();
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [ping, setPing] = useState(12);
  const playerName = '_Code_User';

  useEffect(() => {
    const t = setInterval(() => setPing(Math.floor(Math.random() * 8) + 9), 3000);
    return () => clearInterval(t);
  }, []);

  const handleNav = (id: string) => {
    if (id === 'online')        navigate('charSelect', { mode: 'online' });
    else if (id === 'offline')  navigate('charSelect', { mode: 'offline' });
    else if (id === 'editor')   navigate('editor');
    else if (id === 'settings') navigate('settings');
    else if (id === 'database') navigate('editor'); // reuse editor for now
  };

  return (
    <div className="screen" style={{ justifyContent: 'flex-start', overflow: 'hidden', height: '100vh', width: '100vw', background: 'var(--color-bg-primary)' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />

      {/* Top terminal bar */}
      <div style={{
        width: '100%', zIndex: 2,
        borderBottom: '1px solid var(--color-border)',
        background: 'var(--color-bg-primary)',
        padding: '6px 16px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-slate-dim)',
        flexShrink: 0,
      }}>
        <span>user@terminal:~//</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="header-btn" title="terminal">&gt;_</button>
          <button className="header-btn" title="settings">⚙</button>
          <button className="header-btn" title="shutdown">⏻</button>
        </div>
      </div>

      {/* Main 3-column layout */}
      <div style={{
        zIndex: 1,
        width: '100%',
        flex: 1,
        display: 'grid',
        gridTemplateColumns: '260px 1fr 280px',
        gridTemplateRows: '1fr',
        minHeight: 0,
        overflow: 'hidden',
      }}>

        {/* ─── LEFT COLUMN ─── */}
        <div style={{
          borderRight: '1px solid var(--color-border)',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
          background: 'rgba(10, 15, 30, 0.4)',
        }}>
          {/* Header */}
          <div style={{
            padding: '10px 12px',
            borderBottom: '1px solid var(--color-border)',
            fontSize: 10, color: 'var(--color-text-slate-light)', letterSpacing: 2,
            display: 'flex', justifyContent: 'space-between',
            fontFamily: 'var(--font-mono)',
          }}>
            <span>▷ LOADOUT / CODE SLOTS</span>
            <span style={{ color: 'var(--color-text-slate)' }}>3/3</span>
          </div>

          {/* Slots List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
            
            {/* Slot 01: LIGHT SHOT (Green Theme) */}
            <div className="slot-container slot-green">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span style={{ color: '#00ff41', fontWeight: 'bold' }}>01 LIGHT SHOT</span>
                <span style={{ color: '#00ff41', fontSize: 9 }}>COST 0.3</span>
              </div>
              <pre style={{
                margin: 0, fontSize: 9, lineHeight: 1.4,
                color: '#00a827', overflow: 'hidden',
                maxHeight: 120, fontFamily: 'var(--font-mono)',
              }}>
{`if (Enemy.X < 0.3) {
  Dir = 1
} else {
  Dir = -1
}
Spd = 8
Dmg = 20`}
              </pre>
              <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'rgba(0, 255, 65, 0.3)' }}>
                <span style={{ fontSize: 9, color: 'rgba(0, 255, 65, 0.5)' }}>// 28 lines</span>
                <span style={{ fontSize: 8, color: '#00ff41', letterSpacing: '0px' }}>██████████░░░░░░░░░░</span>
                <span style={{ color: '#00ff41', display: 'inline-flex', alignItems: 'center' }}>
                  <svg width="10" height="10" viewBox="0 0 12 12" style={{ stroke: 'currentColor', fill: 'none' }}>
                    <path d="M2 1H1v1 M1 10v1h1 M10 11h1v-1 M11 2V1h-1" strokeWidth="1.5" />
                  </svg>
                </span>
              </div>
            </div>

            {/* Slot 02: HOMING SHOT (Cyan Theme) */}
            <div className="slot-container slot-cyan">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span style={{ color: '#00e5c8', fontWeight: 'bold' }}>02 HOMING SHOT</span>
                <span style={{ color: '#00e5c8', fontSize: 9 }}>COST 1.2</span>
              </div>
              <pre style={{
                margin: 0, fontSize: 9, lineHeight: 1.4,
                color: '#00a8aa', overflow: 'hidden',
                maxHeight: 120, fontFamily: 'var(--font-mono)',
              }}>
{`Dx = Enemy.X - Self.X
Dy = Enemy.Y - Self.Y
if (abs(Dx) < 0.2) {
  Dir = sign(Dy)
} else {
  Dir = sign(Dx)
}
Spd = 4
Dmg = 80`}
              </pre>
              <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'rgba(0, 229, 200, 0.3)' }}>
                <span style={{ fontSize: 9, color: 'rgba(0, 229, 200, 0.5)' }}>// 67 lines</span>
                <span style={{ fontSize: 8, color: '#00e5c8', letterSpacing: '0px' }}>████████████████░░░░</span>
                <span style={{ color: '#00e5c8', display: 'inline-flex', alignItems: 'center' }}>
                  <svg width="10" height="10" viewBox="0 0 12 12" style={{ stroke: 'currentColor', fill: 'none' }}>
                    <path d="M2 1H1v1 M1 10v1h1 M10 11h1v-1 M11 2V1h-1" strokeWidth="1.5" />
                  </svg>
                </span>
              </div>
            </div>

            {/* Slot 03: PIERCING LASER (Purple Theme) */}
            <div className="slot-container slot-purple">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span style={{ color: '#e200a8', fontWeight: 'bold' }}>03 PIERCING LASER</span>
                <span style={{ color: '#e200a8', fontSize: 9 }}>COST 2.1</span>
              </div>
              <pre style={{
                margin: 0, fontSize: 9, lineHeight: 1.4,
                color: '#aa0088', overflow: 'hidden',
                maxHeight: 120, fontFamily: 'var(--font-mono)',
              }}>
{`if (Box.HP < 50) {
  Power = 120
} else {
  Power = 60
}
Pierce = 3
Width = 0.3`}
              </pre>
              <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'rgba(226, 0, 168, 0.3)' }}>
                <span style={{ fontSize: 9, color: 'rgba(226, 0, 168, 0.5)' }}>// 89 lines</span>
                <span style={{ fontSize: 8, color: '#e200a8', letterSpacing: '0px' }}>██████████████████░░</span>
                <span style={{ color: '#e200a8', display: 'inline-flex', alignItems: 'center' }}>
                  <svg width="10" height="10" viewBox="0 0 12 12" style={{ stroke: 'currentColor', fill: 'none' }}>
                    <path d="M2 1H1v1 M1 10v1h1 M10 11h1v-1 M11 2V1h-1" strokeWidth="1.5" />
                  </svg>
                </span>
              </div>
            </div>

            {/* Code Editor Button */}
            <button
              className="neon-btn"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                width: '100%',
                padding: '10px 14px',
                fontSize: 11,
                marginTop: 4,
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-slate)',
              }}
              onClick={() => navigate('editor')}
            >
              <span>CODE EDITOR</span>
              <span style={{ fontSize: 10, color: 'var(--color-text-slate-dim)' }}>[ ⋮ ]</span>
            </button>
          </div>

          {/* Terminal Feed */}
          <div style={{
            borderTop: '1px solid var(--color-border)',
            padding: '10px 12px',
            background: 'rgba(10, 15, 30, 0.5)',
            flexShrink: 0,
          }}>
            <div style={{ fontSize: 9, color: 'var(--color-text-slate-dim)', marginBottom: 6, letterSpacing: 2, fontFamily: 'var(--font-mono)' }}>▷ TERMINAL FEED</div>
            <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--color-text-slate)', lineHeight: 1.7 }}>
              <div><span style={{ color: '#00ff41' }}>[INFO]</span> Secure connection established.</div>
              <div><span style={{ color: '#00ff41' }}>[INFO]</span> Welcome to CODE: Ballistics.</div>
              <div><span style={{ color: '#00e5c8' }}>[HINT]</span> Use the editor to write your bullet logic.</div>
              <div style={{ display: 'flex', alignItems: 'center', color: '#00ff41' }}>...<span className="blink-caret" /></div>
            </div>
          </div>
        </div>

        {/* ─── CENTER COLUMN ─── */}
        <div style={{
          display: 'flex', flexDirection: 'column',
          borderRight: '1px solid var(--color-border)',
          padding: '16px 24px 12px',
          overflow: 'hidden',
          justifyContent: 'space-between',
        }}>
          {/* Top header spacing and version */}
          <div style={{ display: 'flex', justifyContent: 'flex-start', color: 'var(--color-text-slate-dim)', fontSize: 11, fontFamily: 'var(--font-mono)' }}>
            v0.3.7_alpha
          </div>

          {/* Main Title and Vectors Block */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '12px 0' }}>
            <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
                <pre style={{
                  fontFamily: 'var(--font-title)',
                  fontSize: 'clamp(44px, 5.5vw, 68px)',
                  lineHeight: '0.9',
                  color: '#d2e5f0',
                  textShadow: '0 0 16px rgba(112, 176, 224, 0.2)',
                  margin: 0,
                  letterSpacing: 2,
                }}>{`CODE:`}</pre>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#33ff77', fontWeight: 'bold' }}>// プログラムで戦え。</span>
              </div>
              <pre style={{
                fontFamily: 'var(--font-title)',
                fontSize: 'clamp(44px, 5.5vw, 68px)',
                lineHeight: '0.9',
                color: '#d2e5f0',
                textShadow: '0 0 16px rgba(112, 176, 224, 0.2)',
                margin: 0,
                letterSpacing: 2,
              }}>{`BALLISTICS`}</pre>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#33ff77', marginTop: 4, letterSpacing: 2, fontWeight: 'bold' }}>
                // 書け。試せ。撃て。
              </div>
            </div>

            {/* Graphic Vectors (Purple spacecraft & torus topology) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {/* Retro Purple Spacecraft SVG */}
              <svg width="68" height="68" viewBox="0 0 64 64" style={{ filter: 'drop-shadow(0 0 4px rgba(226,0,168,0.4))' }}>
                <path d="M32 6 L44 38 L32 30 L20 38 Z" stroke="#e200a8" strokeWidth="1.5" fill="rgba(226,0,168,0.05)" />
                <path d="M32 30 L32 58" stroke="#e200a8" strokeWidth="1" strokeDasharray="2,2" />
                <path d="M12 44 L20 38 M52 44 L44 38" stroke="#e200a8" strokeWidth="1.5" />
                <path d="M32 6 L32 30" stroke="#e200a8" strokeWidth="1" />
                <circle cx="32" cy="30" r="2.5" fill="#e200a8" />
                <path d="M32 16 A 14 14 0 0 1 42 26" stroke="#e200a8" strokeWidth="0.8" strokeDasharray="1,2" fill="none" />
                <path d="M32 16 A 14 14 0 0 0 22 26" stroke="#e200a8" strokeWidth="0.8" strokeDasharray="1,2" fill="none" />
              </svg>

              {/* Torus Topology SVG */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                <span style={{ fontSize: 8, color: '#e200a8', fontFamily: 'var(--font-mono)', opacity: 0.8 }}>/* topology: torus */</span>
                <svg width="50" height="50" viewBox="0 0 50 50" style={{ stroke: '#e200a8', strokeWidth: 1, fill: 'none' }}>
                  <rect x="5" y="5" width="40" height="40" stroke="rgba(226,0,168,0.4)" strokeWidth="1" />
                  <path d="M20 5 L30 5 M27 2 L30 5 L27 8" />
                  <path d="M20 45 L30 45 M27 42 L30 45 L27 48" />
                  <path d="M5 20 L5 30 M2 23 L5 20 L8 23" />
                  <path d="M5 23 L5 33 M2 26 L5 23 L8 26" />
                  <path d="M45 20 L45 30 M42 23 L45 20 L48 23" />
                  <path d="M45 23 L45 33 M42 26 L45 23 L48 26" />
                  <path d="M15 25 L35 25 M32 22 L35 25 L32 28 M18 22 L15 25 L18 28" stroke="rgba(226,0,168,0.4)" />
                  <path d="M25 15 L25 35 M22 32 L25 35 L28 32 M22 18 L25 15 L28 18" stroke="rgba(226,0,168,0.4)" />
                </svg>
              </div>
            </div>
          </div>

          {/* Menu items */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            border: '1px solid var(--color-border)',
            background: 'rgba(10, 15, 30, 0.6)',
            width: '100%',
            overflow: 'hidden',
          }}>
            {menuItems.map(item => {
              const isHovered = hoveredItem === item.id;
              const isFirst = item.id === 'online'; // Mockup selected state is ONLINE MATCH
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  onMouseEnter={() => setHoveredItem(item.id)}
                  onMouseLeave={() => setHoveredItem(null)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '12px 18px',
                    background: isFirst ? 'rgba(0,255,65,0.06)' : isHovered ? 'rgba(112, 144, 160, 0.04)' : 'transparent',
                    border: 'none',
                    borderBottom: '1px solid var(--color-border)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.1s',
                    width: '100%',
                    outline: 'none',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 13,
                      fontWeight: 'bold',
                      color: isFirst ? '#00ff41' : 'var(--color-text-slate)',
                      letterSpacing: 2,
                      display: 'flex',
                      alignItems: 'center',
                    }}>
                      {isFirst ? '> ONLINE MATCH' : `  ${item.label}`}
                    </span>
                    <span style={{ fontSize: 10, color: isFirst ? '#33ff77' : 'var(--color-text-slate-dim)', marginTop: 2, paddingLeft: 14 }}>
                      {item.desc}
                    </span>
                  </div>
                  <div style={{
                    fontFamily: 'var(--font-mono)', fontSize: 10,
                    color: isFirst ? '#00ff41' : 'var(--color-text-slate-dim)',
                    border: `1px solid ${isFirst ? 'rgba(0,255,65,0.4)' : 'rgba(70,96,120,0.25)'}`,
                    padding: '2px 8px',
                    letterSpacing: 1,
                    background: isFirst ? 'rgba(0,255,65,0.08)' : 'transparent',
                  }}>
                    {isFirst ? '[ ENTER ]' : '[ SELECT ]'}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Reference */}
          <div style={{
            border: '1px solid var(--color-border)',
            background: 'rgba(10, 15, 30, 0.4)',
            padding: '10px 16px',
            width: '100%',
            position: 'relative',
          }}>
            <div style={{ fontSize: 9, color: 'var(--color-text-slate-dim)', letterSpacing: 2, marginBottom: 6, fontFamily: 'var(--font-mono)' }}>▷ QUICK REFERENCE</div>
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 20px',
              fontSize: 9, fontFamily: 'var(--font-mono)',
            }}>
              {/* Column 1 */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {quickRef.slice(0, 5).map(r => (
                  <div key={r.name} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-slate)' }}>{r.name}</span>
                    <span style={{ color: 'var(--color-text-slate-dim)' }}>{r.desc}</span>
                  </div>
                ))}
              </div>
              {/* Column 2 */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {quickRef.slice(5, 10).map(r => (
                  <div key={r.name} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-slate)' }}>{r.name}</span>
                    <span style={{ color: 'var(--color-text-slate-dim)' }}>{r.desc}</span>
                  </div>
                ))}
              </div>
            </div>
            <span style={{
              position: 'absolute',
              bottom: 6,
              right: 12,
              fontSize: 9,
              color: 'var(--color-text-slate-dim)',
              fontFamily: 'var(--font-mono)',
            }}>
              ...and more
            </span>
          </div>
        </div>

        {/* ─── RIGHT COLUMN ─── */}
        <div style={{
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
          background: 'rgba(10, 15, 30, 0.4)',
          justifyContent: 'space-between',
        }}>
          {/* Player Profile */}
          <div style={{ borderBottom: '1px solid var(--color-border)', padding: '10px 14px' }}>
            <div style={{ fontSize: 9, color: 'var(--color-text-slate-dim)', letterSpacing: 2, marginBottom: 8, fontFamily: 'var(--font-mono)' }}>▷ PLAYER PROFILE</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 8 }}>
              <div>
                <div style={{ fontSize: 8, color: 'var(--color-text-slate-dim)', fontFamily: 'var(--font-mono)' }}>HANDLE</div>
                <div style={{ color: 'var(--color-text-slate)', fontSize: 13, fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>{playerName}</div>
              </div>
              <div>
                <div style={{ fontSize: 8, color: 'var(--color-text-slate-dim)', fontFamily: 'var(--font-mono)' }}>RANK</div>
                <div style={{ color: 'var(--color-text-slate)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>UNRANKED</div>
              </div>
            </div>
            <div style={{ fontSize: 8, color: 'var(--color-text-slate-dim)', fontFamily: 'var(--font-mono)', marginBottom: 2 }}>RATING</div>
            <div style={{ color: 'var(--color-text-slate-light)', fontSize: 18, fontFamily: 'var(--font-mono)', fontWeight: 'bold', lineHeight: 1 }}>1000</div>
            
            {/* Dotted scale rating bar */}
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-slate-dim)', marginTop: 6 }}>
              <div style={{ letterSpacing: '1px', textAlign: 'center', marginBottom: 2 }}>|···|···|···|···|···|</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 4px', fontSize: 8 }}>
                <span>0</span><span>1000</span><span>2000</span>
              </div>
            </div>
          </div>

          {/* System Status */}
          <div style={{ borderBottom: '1px solid var(--color-border)', padding: '10px 14px' }}>
            <div style={{ fontSize: 9, color: 'var(--color-text-slate-dim)', letterSpacing: 2, marginBottom: 6, fontFamily: 'var(--font-mono)' }}>▷ SYSTEM STATUS</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--font-mono)', lineHeight: 1.8 }}>
              <span style={{ color: 'var(--color-text-slate-dim)' }}>NODE</span>
              <span style={{ color: '#00ff41', display: 'flex', alignItems: 'center', gap: 6 }}>
                ONLINE <span className="pulse-dot" />
              </span>
            </div>
            <TermRow label="PING"     value={`${ping}ms`} />
            <TermRow label="REGION"   value="ASIA (TOKYO)" />
            <TermRow label="PROTOCOL" value="STABLE" />
            <TermRow label="VERSION"  value="v0.3.7_alpha" />
          </div>

          {/* Battle Log */}
          <div style={{ padding: '10px 14px', flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 9, color: 'var(--color-text-slate-dim)', letterSpacing: 2, marginBottom: 6, fontFamily: 'var(--font-mono)' }}>▷ BATTLE LOG</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {battleLog.map((log, i) => (
                  <div key={i} style={{
                    display: 'flex', justifyContent: 'space-between',
                    fontSize: 10, fontFamily: 'var(--font-mono)',
                    lineHeight: 1.8,
                    borderBottom: '1px solid rgba(70, 96, 120, 0.1)',
                  }}>
                    <span style={{ color: 'var(--color-text-slate-dim)' }}>[{log.time}]</span>
                    <span style={{ color: 'var(--color-text-slate)' }}>{log.opponent}</span>
                    <span style={{ color: log.result === 'WIN' ? '#00ff41' : '#ff3131', fontWeight: 'bold' }}>{log.result}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ fontSize: 9, color: 'var(--color-text-slate-dim)', textAlign: 'right', fontFamily: 'var(--font-mono)', cursor: 'pointer', padding: '4px 0' }}>
              [ MORE ] 🠗
            </div>
          </div>

          {/* Tips Section (Bottom Right) */}
          <div style={{
            borderTop: '1px solid var(--color-border)',
            padding: '10px 14px',
            background: 'rgba(10, 15, 30, 0.6)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexShrink: 0,
          }}>
            {/* Custom Pixel avatar SVG */}
            <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
              <svg width="34" height="34" viewBox="0 0 16 16" style={{ fill: 'currentColor', color: '#e200a8', filter: 'drop-shadow(0 0 2px rgba(226,0,168,0.3))' }}>
                <rect x="3" y="3" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1" />
                <rect x="2" y="5" width="1" height="6" fill="currentColor" />
                <rect x="13" y="5" width="1" height="6" fill="currentColor" />
                <rect x="5" y="6" width="2" height="2" fill="currentColor" />
                <rect x="9" y="6" width="2" height="2" fill="currentColor" />
                <rect x="5" y="10" width="6" height="1" fill="currentColor" />
                <rect x="7" y="1" width="2" height="2" fill="currentColor" />
                <rect x="8" y="3" width="1" height="1" fill="currentColor" />
              </svg>
            </div>
            {/* Tip Description */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 8, color: 'var(--color-text-slate-dim)', fontFamily: 'var(--font-mono)', letterSpacing: 1.5, marginBottom: 2 }}>▷ TIPS</span>
              <span style={{ fontSize: 9, color: 'var(--color-text-slate)', fontFamily: 'var(--font-mono)', lineHeight: 1.4 }}>
                左右の端は繋がっている。
                <br />
                敵の裏をかいて攻撃しよう。
              </span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default MenuScreen;
