import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';

const TermRow = ({ label, value, color }: { label: string; value: string; color?: string }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--font-mono)', lineHeight: 1.8 }}>
    <span style={{ color: '#005015' }}>{label}</span>
    <span style={{ color: color || '#00a827' }}>{value}</span>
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
  { name: 'Enemy.HP', desc: '敵のHP（推論）' },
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
    const t = setInterval(() => setPing(Math.floor(Math.random() * 20) + 8), 3000);
    return () => clearInterval(t);
  }, []);

  const handleNav = (id: string) => {
    if (id === 'online')   navigate('charSelect', { mode: 'online' });
    else if (id === 'offline')  navigate('charSelect', { mode: 'offline' });
    else if (id === 'editor')   navigate('editor');
    else if (id === 'settings') navigate('settings');
    else if (id === 'database') navigate('editor'); // reuse editor for now
  };

  return (
    <div className="screen" style={{ justifyContent: 'flex-start', overflowY: 'auto' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />

      {/* Top terminal bar */}
      <div style={{
        width: '100%', zIndex: 2,
        borderBottom: '1px solid rgba(0,255,65,0.15)',
        background: '#000d00',
        padding: '5px 16px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        fontFamily: 'var(--font-mono)', fontSize: 10, color: '#005015',
        flexShrink: 0,
      }}>
        <span>user@terminal:~//</span>
        <span style={{ color: '#00a827' }}>v0.3.7_alpha</span>
        <div style={{ display: 'flex', gap: 16 }}>
          <span>⊞</span><span>⚙</span><span>⏻</span>
        </div>
      </div>

      {/* Main 3-column layout */}
      <div style={{
        zIndex: 1,
        width: '100%',
        flex: 1,
        display: 'grid',
        gridTemplateColumns: '220px 1fr 240px',
        gridTemplateRows: '1fr auto',
        minHeight: 0,
      }}>

        {/* ─── LEFT: Code Slots ─── */}
        <div style={{
          borderRight: '1px solid rgba(0,255,65,0.12)',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
        }}>
          <div style={{
            padding: '8px 12px',
            borderBottom: '1px solid rgba(0,255,65,0.1)',
            fontSize: 10, color: '#00a827', letterSpacing: 2,
            display: 'flex', justifyContent: 'space-between',
          }}>
            <span>▷ LOADOUT / CODE SLOTS</span>
            <span style={{ color: '#00ff41' }}>3/3</span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[1, 2, 3].map(n => {
              const configs = [
                { name: 'LIGHT SHOT', cost: '0.3', lines: 20, code: 'if (Enemy.X < 0.3) {\n  Dir = 1\n} else {\n  Dir = -1\n}\nSpd = 8\nDmg = 20' },
                { name: 'HOMING SHOT', cost: '1.2', lines: 67, code: 'Dx = Enemy.X - Self.X\nDy = Enemy.Y - Self.Y\nif (abs(Dx) > 0.2) {\n  Dir = sign(Dx)\n} else {\n  Dir = sign(Dx)\n}\nSpd = 4\nDmg = 80' },
                { name: 'PIERCING LASER', cost: '2.1', lines: 89, code: 'if (Box.HP < 50) {\n  Power = 120\n} else {\n  Power = 60\n}\nPierce = 3\nWidth = 0.3' },
              ][n - 1];
              return (
                <div key={n} style={{
                  border: '1px solid rgba(0,255,65,0.15)',
                  background: '#010901',
                  padding: '8px 10px',
                  fontSize: 10, fontFamily: 'var(--font-mono)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ color: '#00ff41' }}>0{n} {configs.name}</span>
                    <span style={{ color: '#ffb700' }}>COST {configs.cost}</span>
                  </div>
                  <pre style={{
                    margin: 0, fontSize: 9, lineHeight: 1.6,
                    color: '#00a827', overflow: 'hidden',
                    maxHeight: 80, fontFamily: 'var(--font-mono)',
                  }}>{configs.code}</pre>
                  <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', color: '#005015' }}>
                    <span>// {configs.lines} lines</span>
                    <span style={{ fontSize: 8 }}>{'█'.repeat(Math.floor(parseFloat(configs.cost) * 6))}{'░'.repeat(12 - Math.floor(parseFloat(configs.cost) * 6))}</span>
                    <span style={{ border: '1px solid rgba(0,255,65,0.2)', padding: '0 4px', color: '#00a827' }}>✎</span>
                  </div>
                </div>
              );
            })}
            <button
              className="neon-btn"
              style={{ width: '100%', fontSize: 10, marginTop: 4 }}
              onClick={() => navigate('editor')}
            >
              CODE EDITOR
            </button>
          </div>

          {/* Terminal Feed */}
          <div style={{
            borderTop: '1px solid rgba(0,255,65,0.1)',
            padding: 8,
          }}>
            <div style={{ fontSize: 9, color: '#005015', marginBottom: 4, letterSpacing: 1 }}>▷ TERMINAL FEED</div>
            <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: '#00a827', lineHeight: 1.8 }}>
              <div><span style={{ color: '#00ff41' }}>[INFO]</span> Secure connection established.</div>
              <div><span style={{ color: '#00ff41' }}>[INFO]</span> Welcome to CODE: Ballistics</div>
              <div><span style={{ color: '#00e5c8' }}>[HINT]</span> Use the editor to write your bullet logic.</div>
              <div style={{ color: '#00ff41' }}>...▌</div>
            </div>
          </div>
        </div>

        {/* ─── CENTER: Title + Menu ─── */}
        <div style={{
          display: 'flex', flexDirection: 'column',
          borderRight: '1px solid rgba(0,255,65,0.12)',
        }}>
          {/* Big title */}
          <div style={{ padding: '32px 40px 16px', textAlign: 'center' }}>
            <pre style={{
              fontFamily: 'var(--font-title)',
              fontSize: 'clamp(48px, 6vw, 80px)',
              lineHeight: 1.0,
              color: '#00ff41',
              textShadow: '0 0 20px rgba(0,255,65,0.4)',
              margin: 0,
              letterSpacing: 4,
            }}>{`CODE:\nBALLISTICS`}</pre>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#00a827', marginTop: 6, letterSpacing: 3 }}>
              // プログラムで戦え。
            </div>
          </div>

          {/* Menu items */}
          <div style={{ padding: '0 24px', display: 'flex', flexDirection: 'column', gap: 1, flex: 1 }}>
            {menuItems.map(item => {
              const isHovered = hoveredItem === item.id;
              const isFirst = item.id === 'online';
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  onMouseEnter={() => setHoveredItem(item.id)}
                  onMouseLeave={() => setHoveredItem(null)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '14px 20px',
                    background: isHovered ? 'rgba(0,255,65,0.06)' : isFirst ? 'rgba(0,229,200,0.04)' : 'transparent',
                    border: `1px solid ${isHovered ? (isFirst ? '#00e5c8' : '#00ff41') : 'rgba(0,255,65,0.12)'}`,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.1s',
                  }}
                >
                  <div>
                    <div style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 14,
                      color: isFirst ? '#00e5c8' : '#00ff41',
                      letterSpacing: 2,
                    }}>
                      {isHovered ? '> ' : '  '}{item.label}
                    </div>
                    <div style={{ fontSize: 11, color: '#00a827', marginTop: 2 }}>
                      {item.desc}
                    </div>
                  </div>
                  <div style={{
                    fontFamily: 'var(--font-mono)', fontSize: 11,
                    color: isFirst ? '#00e5c8' : '#005015',
                    border: `1px solid ${isFirst ? 'rgba(0,229,200,0.3)' : 'rgba(0,255,65,0.15)'}`,
                    padding: '3px 10px',
                    letterSpacing: 1,
                  }}>
                    {isFirst ? '[ ENTER ]' : '[ SELECT ]'}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Reference */}
          <div style={{
            borderTop: '1px solid rgba(0,255,65,0.1)',
            padding: '10px 24px',
          }}>
            <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2, marginBottom: 6 }}>▷ QUICK REFERENCE</div>
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0 24px',
              fontSize: 9, fontFamily: 'var(--font-mono)',
            }}>
              {quickRef.map(r => (
                <div key={r.name} style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.8 }}>
                  <span style={{ color: '#00a827' }}>{r.name}</span>
                  <span style={{ color: '#005015' }}>{r.desc}</span>
                </div>
              ))}
              <div style={{ color: '#004010', gridColumn: '1/-1' }}>... and more</div>
            </div>
          </div>
        </div>

        {/* ─── RIGHT: Profile + Status + Battle Log ─── */}
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 11 }}>
          {/* Player Profile */}
          <div style={{ borderBottom: '1px solid rgba(0,255,65,0.1)', padding: 12 }}>
            <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2, marginBottom: 8 }}>▷ PLAYER PROFILE</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginBottom: 8 }}>
              <div>
                <div style={{ fontSize: 8, color: '#005015' }}>HANDLE</div>
                <div style={{ color: '#00ff41', fontSize: 13 }}>{playerName}</div>
              </div>
              <div>
                <div style={{ fontSize: 8, color: '#005015' }}>RANK</div>
                <div style={{ color: '#00a827', fontSize: 12 }}>UNRANKED</div>
              </div>
            </div>
            <div style={{ fontSize: 8, color: '#005015', marginBottom: 4 }}>RATING</div>
            <div style={{ color: '#00ff41', fontSize: 18, marginBottom: 4 }}>1000</div>
            <div style={{ position: 'relative', height: 4, background: 'rgba(0,255,65,0.1)', marginBottom: 2 }}>
              <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: '50%', background: '#00ff41' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8, color: '#005015' }}>
              <span>0</span><span>1000</span><span>2000</span>
            </div>
          </div>

          {/* System Status */}
          <div style={{ borderBottom: '1px solid rgba(0,255,65,0.1)', padding: 12 }}>
            <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2, marginBottom: 8 }}>▷ SYSTEM STATUS</div>
            <TermRow label="NODE"     value="ONLINE ●" color="#00ff41" />
            <TermRow label="PING"     value={`${ping}ms`} />
            <TermRow label="REGION"   value="ASIA (TOKYO)" />
            <TermRow label="PROTOCOL" value="STABLE" />
            <TermRow label="VERSION"  value="v0.3.7_alpha" />
          </div>

          {/* Battle Log */}
          <div style={{ padding: 12, flex: 1, overflow: 'hidden' }}>
            <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2, marginBottom: 8 }}>▷ BATTLE LOG</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {battleLog.map((log, i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between',
                  fontSize: 10, fontFamily: 'var(--font-mono)',
                  lineHeight: 1.9,
                  borderBottom: '1px solid rgba(0,255,65,0.05)',
                }}>
                  <span style={{ color: '#005015' }}>[{log.time}]</span>
                  <span style={{ color: '#00a827' }}>{log.opponent}</span>
                  <span style={{ color: log.result === 'WIN' ? '#00ff41' : '#ff3131' }}>{log.result}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 8, fontSize: 9, color: '#005015', textAlign: 'right' }}>[ MORE ] ↓</div>
          </div>
        </div>

        {/* ─── BOTTOM: Tips (spans last 2 cols) ─── */}
        <div style={{
          gridColumn: '2 / 4',
          borderTop: '1px solid rgba(0,255,65,0.1)',
          padding: '8px 24px',
          display: 'flex', alignItems: 'center', gap: 16,
        }}>
          <div style={{ fontSize: 9, color: '#005015', letterSpacing: 2, flexShrink: 0 }}>▷ TIPS</div>
          <div style={{ fontSize: 10, color: '#00a827', fontFamily: 'var(--font-mono)' }}>
            左右の端は繋がっている。　弾の裏をかいて攻撃しよう。
          </div>
        </div>
      </div>
    </div>
  );
};

export default MenuScreen;
