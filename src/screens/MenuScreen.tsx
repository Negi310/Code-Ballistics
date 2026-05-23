import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { characters } from '../data/characters';
import { loadPlayerState } from '../data/playerState';
import { PixelShipPreview } from '../components/PixelShipPreview';

// Helper component for L-shaped SF corner brackets
const Corners = ({ color }: { color?: string }) => (
  <>
    <div className="corner-bracket corner-tl" style={color ? { borderColor: color } : undefined} />
    <div className="corner-bracket corner-tr" style={color ? { borderColor: color } : undefined} />
    <div className="corner-bracket corner-bl" style={color ? { borderColor: color } : undefined} />
    <div className="corner-bracket corner-br" style={color ? { borderColor: color } : undefined} />
  </>
);

const TermRow = ({ label, value, color }: { label: string; value: string; color?: string }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontFamily: 'var(--font-mono)', lineHeight: 1.8 }}>
    <span style={{ color: 'var(--color-text-slate-dim)' }}>{label}</span>
    <span style={{ color: color || 'var(--color-text-slate)' }}>{value}</span>
  </div>
);

const menuItems = [
  { id: 'online',   label: 'ONLINE MATCH',     desc: '1vs1 リアルタイム対戦',   key: 'O', color: '#33ff77' },
  { id: 'offline',  label: 'OFFLINE PRACTICE', desc: 'CPUとの模擬戦',           key: 'P', color: '#1dffe2' },
  { id: 'editor',   label: 'EDITOR',           desc: 'コード編集・ペイント', key: 'E', color: '#ffc425' },
  { id: 'shop',     label: 'SHOP',             desc: 'スキンやアイテムの購入', key: 'H', color: '#ff4f4f' },
];

const battleLog = [
  { time: '05/18 21:15', opponent: 'CODE_MASTER',  result: 'LOSE' },
  { time: '05/18 21:10', opponent: 'ALGORITHM_77', result: 'WIN' },
  { time: '05/18 21:03', opponent: 'DEBUG_KING',   result: 'LOSE' },
  { time: '05/18 20:58', opponent: 'SYNAPSE_Z',    result: 'WIN' },
  { time: '05/18 20:45', opponent: 'PLAYER_7231',  result: 'WIN' },
];

const MenuScreen = () => {
  const { navigate } = useNavigation();
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [ping, setPing] = useState(12);
  const playerName = '_Code_User';
  const playerState = loadPlayerState();

  useEffect(() => {
    const t = setInterval(() => setPing(Math.floor(Math.random() * 8) + 9), 3000);
    return () => clearInterval(t);
  }, []);

  const handleNav = (id: string) => {
    if (id === 'online')        navigate('charSelect', { mode: 'online' });
    else if (id === 'offline')  navigate('charSelect', { mode: 'offline' });
    else if (id === 'editor')   navigate('editor');
    else if (id === 'shop')     navigate('shop');
  };

  return (
    <div className="screen corner-container" style={{ justifyContent: 'flex-start', overflow: 'hidden', height: '100vh', width: '100vw', background: 'var(--color-bg-primary)', padding: 1 }}>
      {/* Outer frame L-shaped highlight */}
      <Corners color="rgba(169, 202, 222, 0.45)" />
      
      <div className="bg-grid" />
      <div className="bg-vignette" />

      {/* Top terminal bar */}
      <div style={{
        width: '100%', zIndex: 2,
        borderBottom: '1px solid var(--color-border)',
        background: 'var(--color-bg-primary)',
        padding: '10px 24px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--color-text-slate-dim)',
        flexShrink: 0,
      }}>
        <span>user@terminal:~//</span>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="header-btn" style={{ fontSize: 20, padding: '6px 14px', height: '38px', minWidth: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="terminal" onClick={() => navigate('editor')}>&gt;_</button>
          <button className="header-btn" style={{ fontSize: 20, padding: '6px 14px', height: '38px', minWidth: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="settings" onClick={() => navigate('settings')}>⚙</button>
          <button className="header-btn" style={{ fontSize: 20, padding: '6px 14px', height: '38px', minWidth: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="shutdown" onClick={() => navigate('title')}>⏻</button>
        </div>
      </div>

      {/* Main 3-column layout (Centered and compactified to reduce eye strain) */}
      <div style={{
        zIndex: 1,
        width: '100%',
        maxWidth: '1160px',       // 🌟 画面全体に広がらないよう横幅を制限
        margin: '0 auto',         // 🌟 画面中央に寄せる
        padding: '0 24px',        // 🌟 左右に十分な余白を設定
        flex: 1,
        display: 'grid',
        gridTemplateColumns: '280px 1fr 290px', // 🌟 カラム幅を大幅にコンパクト化 (380px/400px ➜ 280px/290px)
        gridTemplateRows: '1fr',
        minHeight: 0,
        overflow: 'hidden',
        gap: '24px',              // 🌟 カラム間にスッキリとした隙間を開ける
      }}>

        {/* ─── LEFT COLUMN: AVAILABLE HANGARS ─── */}
        <div className="corner-container" style={{
          borderRight: '1px solid var(--color-border)',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
          background: 'rgba(20, 28, 52, 0.65)',
        }}>
          <Corners color="rgba(169, 202, 222, 0.2)" />
          
          {/* Header */}
          <div style={{
            padding: '10px 12px',
            borderBottom: '1px solid var(--color-border)',
            fontSize: 11, color: 'var(--color-text-slate-light)', letterSpacing: 1.5,
            display: 'flex', justifyContent: 'space-between',
            fontFamily: 'var(--font-mono)',
            background: 'rgba(20, 28, 52, 0.45)',
          }}>
            <span>▷ FRAME HANGARS</span>
            <span style={{ color: 'var(--color-text-slate-light)', fontWeight: 'bold' }}>{characters.length}</span>
          </div>

          {/* Hangars List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {characters.map(char => {
              const customSkin = playerState.customSkins?.[char.id]?.pixelData as number[];
              const isAnomaly = char.id === 'anomaly';
              const isSentinel = char.id === 'sentinel';
              const hColor = isAnomaly ? '#ffc425' : isSentinel ? '#1dffe2' : '#33ff77';
              
              const hp = isSentinel ? 150 : isAnomaly ? 80 : 100;
              const spd = isSentinel ? 45 : isAnomaly ? 75 : 85;
              const pwr = isSentinel ? 65 : isAnomaly ? 95 : 90;

              return (
                <button
                  key={char.id}
                  className="corner-container"
                  onClick={() => navigate('editor', { characterId: char.id, view: 'DASHBOARD' })}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '10px 12px',
                    background: 'rgba(16, 24, 48, 0.85)',
                    border: '1px solid rgba(169, 202, 222, 0.15)',
                    cursor: 'pointer',
                    width: '100%',
                    textAlign: 'left',
                    outline: 'none',
                    transition: 'all 0.15s ease',
                    position: 'relative',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = hColor;
                    e.currentTarget.style.boxShadow = `0 0 8px ${hColor}33`;
                    const brackets = e.currentTarget.querySelectorAll('.corner-bracket');
                    brackets.forEach(b => (b as HTMLElement).style.borderColor = hColor);
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(169, 202, 222, 0.15)';
                    e.currentTarget.style.boxShadow = 'none';
                    const brackets = e.currentTarget.querySelectorAll('.corner-bracket');
                    brackets.forEach(b => (b as HTMLElement).style.borderColor = 'rgba(169, 202, 222, 0.15)');
                  }}
                >
                  <Corners color="rgba(169, 202, 222, 0.15)" />
                  
                  {/* Top: Name */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: 6, alignItems: 'center' }}>
                    <span style={{ color: hColor, fontWeight: 'bold', fontSize: 12, letterSpacing: 1, fontFamily: 'var(--font-mono)' }}>
                      &gt; {char.name.toUpperCase()}
                    </span>
                    <span style={{ color: 'var(--color-text-slate-dim)', fontSize: 9, border: '1px solid rgba(169, 202, 222, 0.2)', padding: '1px 4px' }}>HANGAR</span>
                  </div>
 
                  {/* Body: Preview + Mini Stats */}
                  <div style={{ display: 'flex', gap: 10, width: '100%', alignItems: 'center' }}>
                    <div style={{
                      border: `1px solid rgba(169, 202, 222, 0.25)`,
                      padding: 6,
                      background: 'rgba(16, 24, 48, 0.95)',
                      flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <PixelShipPreview
                        shape={char.shape}
                        color={char.color}
                        pixelData={customSkin}
                        size={40}  // 🌟 プレビューサイズを少し小型化 (48➜40)
                      />
                    </div>
                    
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{
                        margin: 0, fontSize: 10, color: 'var(--color-text-slate)',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        marginBottom: 6, fontFamily: 'var(--font-mono)'
                      }}>
                        {char.description}
                      </p>
                      
                      {/* Stat mini bar gauge (Condensed for narrow width) */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: 'var(--color-text-slate-dim)', fontFamily: 'var(--font-mono)' }}>
                          <span>HP {hp}</span>
                          <span>SPD {spd}</span>
                          <span>ATK {pwr}</span>
                        </div>
                        <div style={{
                          fontSize: 9, letterSpacing: '0.5px', color: hColor, opacity: 0.85,
                          fontFamily: 'var(--font-mono)', lineHeight: 1
                        }}>
                          {char.id === 'sentinel' && '████████░░░░'}
                          {char.id === 'striker' && '██████░░░░░░'}
                          {char.id === 'anomaly' && '████░░░░░░░░'}
                        </div>
                      </div>

                    </div>
                  </div>

                </button>
              );
            })}
          </div>

          {/* Terminal Feed (Bottom Left) */}
          <div className="corner-container" style={{
            borderTop: '1px solid var(--color-border)',
            padding: '10px 12px',
            background: 'rgba(20, 28, 52, 0.75)',
            flexShrink: 0,
          }}>
            <Corners color="rgba(169, 202, 222, 0.15)" />
            <div style={{ fontSize: 10, color: 'var(--color-text-slate-dim)', marginBottom: 6, letterSpacing: 1.5, fontFamily: 'var(--font-mono)' }}>▷ TERMINAL FEED</div>
            <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--color-text-slate)', lineHeight: 1.6 }}>
              <div><span style={{ color: '#33ff77' }}>[INFO]</span> Connection secure.</div>
              <div><span style={{ color: '#33ff77' }}>[INFO]</span> Welcome to BALLISTICS.</div>
              <div style={{ display: 'flex', alignItems: 'center', color: '#33ff77' }}>...<span className="blink-caret" /></div>
            </div>
          </div>
        </div>

        {/* ─── CENTER COLUMN (MAIN MENU & TITLE) ─── */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid var(--color-border)',
          padding: '16px 12px 20px',  // 🌟 左右のパディングを節約しコンパクト化
          overflow: 'hidden',
          justifyContent: 'flex-start',
          gap: 16,
        }}>
          {/* Version tag */}
          <div style={{ display: 'flex', justifyContent: 'flex-start', color: 'var(--color-text-slate-dim)', fontSize: 11, fontFamily: 'var(--font-mono)' }}>
            v0.3.7_alpha
          </div>

          {/* Main Title and Vectors Block (Centered compact scale) */}
          <div style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 24,
            margin: '0 0 5px',
            flexShrink: 0,
            width: '100%',
          }}>
            {/* Title Block */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              <pre style={{
                fontFamily: 'var(--font-title)',
                fontSize: 'clamp(40px, 4.5vw, 64px)', // 🌟 タイトル文字を少し縮小 (76px➜64px)
                lineHeight: '0.85',
                color: '#d2e5f0',
                textShadow: '0 0 20px rgba(112, 176, 224, 0.25)',
                margin: 0,
                letterSpacing: 3,
                textAlign: 'left',
                fontWeight: 'bold',
              }}>{`CODE:\nBALLISTICS`}</pre>
              <div style={{ display: 'flex', gap: 10, marginTop: 6, fontFamily: 'var(--font-mono)', fontSize: 10, color: '#33ff77', fontWeight: 'bold' }}>
                <span>// プログラムで戦え。</span>
              </div>
            </div>

            {/* Graphic Vectors (Scaled down) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
              <svg width="52" height="52" viewBox="0 0 64 64" style={{ filter: 'drop-shadow(0 0 4px rgba(226,0,168,0.4))' }}>
                <path d="M32 6 L44 38 L32 30 L20 38 Z" stroke="#e200a8" strokeWidth="1.5" fill="rgba(226,0,168,0.05)" />
                <circle cx="32" cy="30" r="2" fill="#e200a8" />
              </svg>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                <span style={{ fontSize: 8, color: '#e200a8', fontFamily: 'var(--font-mono)', opacity: 0.8 }}>/* torus */</span>
                <svg width="46" height="46" viewBox="0 0 50 50" style={{ stroke: '#e200a8', strokeWidth: 1, fill: 'none' }}>
                  <rect x="5" y="5" width="40" height="40" stroke="rgba(226,0,168,0.3)" strokeWidth="1" />
                  <path d="M15 25 L35 25" stroke="rgba(226,0,168,0.4)" />
                  <path d="M25 15 L25 35" stroke="rgba(226,0,168,0.4)" />
                </svg>
              </div>
            </div>
          </div>

          {/* Menu items (Condensed and compactified button group) */}
          <div className="corner-container" style={{
            display: 'flex',
            flexDirection: 'column',
            border: '1px solid var(--color-border)',
            background: 'rgba(20, 28, 52, 0.8)',
            width: '100%',
            overflow: 'hidden',
            marginTop: 5,
          }}>
            <Corners color="rgba(169, 202, 222, 0.25)" />
            
            {menuItems.map(item => {
              const isHovered = hoveredItem === item.id;
              const itemColor = isHovered ? item.color : 'var(--color-text-slate)';
              const descColor = isHovered ? 'var(--color-text-slate-light)' : 'var(--color-text-slate-dim)';
              const btnBg = isHovered ? `${item.color}08` : 'transparent';
              const borderVal = isHovered ? `1px solid ${item.color}` : '1px solid rgba(70, 96, 120, 0.15)';
              const badgeBg = isHovered ? `${item.color}15` : 'transparent';

              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  onMouseEnter={() => setHoveredItem(item.id)}
                  onMouseLeave={() => setHoveredItem(null)}
                  className="corner-container"
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '12px 18px',     // 🌟 ボタンのパディングをコンパクト化 (18px 24px ➜ 12px 18px)
                    background: btnBg,
                    border: 'none',
                    borderBottom: '1px solid var(--color-border)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    width: '100%',
                    outline: 'none',
                  }}
                >
                  {isHovered && <Corners color={item.color} />}
                  
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 15,           // 🌟 文字サイズを少し凝縮 (17➜15)
                      fontWeight: 'bold',
                      color: itemColor,
                      letterSpacing: 1.5,
                      display: 'flex',
                      alignItems: 'center',
                      transition: 'color 0.15s ease'
                    }}>
                      {isHovered ? `> ${item.label}` : `  ${item.label}`}
                    </span>
                    <span style={{ fontSize: 11, color: descColor, marginTop: 2, paddingLeft: 12, transition: 'color 0.15s ease' }}>
                      {item.desc}
                    </span>
                  </div>
                  <div style={{
                    fontFamily: 'var(--font-mono)', fontSize: 11,
                    color: itemColor,
                    border: borderVal,
                    padding: '3px 8px',       // 🌟 [ SELECT ] バッジをコンパクト化 (4px 12px ➜ 3px 8px)
                    letterSpacing: 0.5,
                    background: badgeBg,
                    transition: 'all 0.15s ease',
                  }}>
                    {isHovered ? '[ ENTER ]' : '[ SELECT ]'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── RIGHT COLUMN: PROFILE & STATUS ─── */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          background: 'rgba(20, 28, 52, 0.65)',
          justifyContent: 'space-between',
        }}>
          {/* Player Profile */}
          <div className="corner-container" style={{ borderBottom: '1px solid var(--color-border)', padding: '10px 14px' }}>
            <Corners color="rgba(169, 202, 222, 0.15)" />
            <div style={{ fontSize: 10, color: 'var(--color-text-slate-dim)', letterSpacing: 1.5, marginBottom: 8, fontFamily: 'var(--font-mono)' }}>▷ PLAYER PROFILE</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 8 }}>
              <div>
                <div style={{ fontSize: 9, color: 'var(--color-text-slate-dim)', fontFamily: 'var(--font-mono)' }}>HANDLE</div>
                <div style={{ color: 'var(--color-text-slate)', fontSize: 14, fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>{playerName}</div>
              </div>
              <div>
                <div style={{ fontSize: 9, color: 'var(--color-text-slate-dim)', fontFamily: 'var(--font-mono)' }}>RANK</div>
                <div style={{ color: 'var(--color-text-slate)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>UNRANKED</div>
              </div>
            </div>
            <div style={{ fontSize: 9, color: 'var(--color-text-slate-dim)', fontFamily: 'var(--font-mono)', marginBottom: 2 }}>RATING</div>
            <div style={{ color: 'var(--color-text-slate-light)', fontSize: 18, fontFamily: 'var(--font-mono)', fontWeight: 'bold', lineHeight: 1 }}>1000</div>
            
            {/* Dotted scale rating bar (Condensed for narrow width) */}
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-slate-dim)', marginTop: 6 }}>
              <div style={{ letterSpacing: '0.5px', textAlign: 'center', marginBottom: 2 }}>|··|··|··|··|</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 2px', fontSize: 9 }}>
                <span>0</span><span>1000</span><span>2000</span>
              </div>
            </div>
          </div>

          {/* System Status */}
          <div className="corner-container" style={{ borderBottom: '1px solid var(--color-border)', padding: '10px 14px' }}>
            <Corners color="rgba(169, 202, 222, 0.15)" />
            <div style={{ fontSize: 10, color: 'var(--color-text-slate-dim)', letterSpacing: 1.5, marginBottom: 6, fontFamily: 'var(--font-mono)' }}>▷ SYSTEM STATUS</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontFamily: 'var(--font-mono)', lineHeight: 1.7 }}>
              <span style={{ color: 'var(--color-text-slate-dim)' }}>NODE</span>
              <span style={{ color: '#33ff77', display: 'flex', alignItems: 'center', gap: 4 }}>
                ONLINE <span className="pulse-dot" />
              </span>
            </div>
            <TermRow label="PING"     value={`${ping}ms`} />
            <TermRow label="REGION"   value="TOKYO" />
            <TermRow label="PROTOCOL" value="STABLE" />
          </div>

          {/* Battle Log */}
          <div className="corner-container" style={{ padding: '10px 14px', flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <Corners color="rgba(169, 202, 222, 0.15)" />
            <div>
              <div style={{ fontSize: 10, color: 'var(--color-text-slate-dim)', letterSpacing: 1.5, marginBottom: 6, fontFamily: 'var(--font-mono)' }}>▷ BATTLE LOG</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {battleLog.slice(0, 4).map((log, i) => ( // 🌟 行数を少し減らして高さを節約 (5➜4)
                  <div key={i} style={{
                    display: 'flex', justifyContent: 'space-between',
                    fontSize: 11, fontFamily: 'var(--font-mono)',
                    lineHeight: 1.7,
                    borderBottom: '1px solid rgba(70, 96, 120, 0.08)',
                  }}>
                    <span style={{ color: 'var(--color-text-slate-dim)' }}>[{log.time.split(' ')[1]}]</span>
                    <span style={{ color: 'var(--color-text-slate)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100px' }}>{log.opponent}</span>
                    <span style={{ color: log.result === 'WIN' ? '#33ff77' : '#ff4f4f', fontWeight: 'bold' }}>{log.result}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ fontSize: 10, color: 'var(--color-text-slate-dim)', textAlign: 'right', fontFamily: 'var(--font-mono)', cursor: 'pointer', padding: '4px 0' }}>
              [ MORE ]
            </div>
          </div>

          {/* Tips Section (Bottom Right) */}
          <div className="corner-container" style={{
            borderTop: '1px solid var(--color-border)',
            padding: '10px 14px',
            background: 'rgba(20, 28, 52, 0.75)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexShrink: 0,
          }}>
            <Corners color="rgba(226, 0, 168, 0.2)" />
            
            <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
              <svg width="36" height="36" viewBox="0 0 16 16" style={{ fill: 'currentColor', color: '#e200a8', filter: 'drop-shadow(0 0 2px rgba(226,0,168,0.3))' }}>
                <rect x="3" y="3" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1" />
                <rect x="5" y="6" width="2" height="2" fill="currentColor" />
                <rect x="9" y="6" width="2" height="2" fill="currentColor" />
                <rect x="5" y="10" width="6" height="1" fill="currentColor" />
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 9, color: 'var(--color-text-slate-dim)', fontFamily: 'var(--font-mono)', letterSpacing: 1, marginBottom: 2 }}>▷ TIPS</span>
              <span style={{ fontSize: 10, color: 'var(--color-text-slate)', fontFamily: 'var(--font-mono)', lineHeight: 1.3 }}>
                左右の端は繋がっている。
              </span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default MenuScreen;
