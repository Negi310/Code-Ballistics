import { useState, useEffect, useRef } from 'react';
import { useNavigation } from '../contexts/useNavigation';
import { useAuth } from '../contexts/useAuth';

type Phase = 'boot' | 'wait' | 'menu';

const BOOT_LOGS = [
  '[SYS] Initializing CODE: BALLISTICS kernel...',
  '[SYS] Loading combat module v0.3.7_alpha',
  '[NET] Connecting to global relay... OK',
  '[SEC] Secure tunnel established.',
  '[SYS] All systems nominal.',
  '// プログラムで戦え。',
];

const MenuScreen = () => {
  const { navigate } = useNavigation();
  const auth = useAuth();
  const [phase, setPhase] = useState<Phase>('boot');
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);
  const [bootLogs, setBootLogs] = useState<string[]>([]);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const [blink, setBlink] = useState(true);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [accountMode, setAccountMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [accountError, setAccountError] = useState<string | null>(null);

  // ブートログのタイピングとスキップ
  useEffect(() => {
    if (phase !== 'boot') return;

    let totalChars = 0;
    const fullText = BOOT_LOGS.join('\n');
    let timerId: ReturnType<typeof setTimeout>;
    let isSkipped = false;

    const skipBoot = () => {
      isSkipped = true;
      clearTimeout(timerId);
      setBootLogs(BOOT_LOGS);
      setPhase('wait');
    };

    const handleSkipEvent = () => skipBoot();
    window.addEventListener('keyup', handleSkipEvent);
    window.addEventListener('click', handleSkipEvent);

    const typeLog = () => {
      if (isSkipped) return;
      if (totalChars >= fullText.length) {
        setPhase('wait');
        return;
      }
      totalChars++;
      const currentText = fullText.substring(0, totalChars);
      setBootLogs(currentText.split('\n'));
      
      const nextChar = fullText[totalChars];
      const delay = (nextChar === '\n') ? (Math.random() * 50 + 20) : 5;
      timerId = setTimeout(typeLog, delay);
    };

    const initialDelay = setTimeout(typeLog, 200);

    return () => {
      clearTimeout(initialDelay);
      clearTimeout(timerId);
      window.removeEventListener('keyup', handleSkipEvent);
      window.removeEventListener('click', handleSkipEvent);
    };
  }, [phase]);

  // 点滅エフェクト
  useEffect(() => {
    if (phase !== 'wait') return;
    const blinkTimer = setInterval(() => setBlink(b => !b), 500);
    return () => clearInterval(blinkTimer);
  }, [phase]);

  // キー/クリック入力でメニューへ移行
  useEffect(() => {
    if (phase !== 'wait') return;

    const handleProceed = () => {
      setPhase('menu');
    };

    // bootスキップ時のイベントと被らないよう少し遅延させるか、フェーズ遷移後なので問題ないが
    // 直前のイベントがバブリングして発火するのを防ぐため、timeoutを使う
    const timer = setTimeout(() => {
      window.addEventListener('keyup', handleProceed);
      window.addEventListener('click', handleProceed);
    }, 50);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keyup', handleProceed);
      window.removeEventListener('click', handleProceed);
    };
  }, [phase]);

  const handleNav = (id: string) => {
    if (id === 'online' && !auth.user) {
      setIsAccountOpen(true);
      setAccountMode('login');
      return;
    }
    setNavigatingTo(id);
    setTimeout(() => {
      if (id === 'online')        navigate('charSelect', { mode: 'online' });
      else if (id === 'offline')  navigate('charSelect', { mode: 'offline' });
      else if (id === 'editor')   navigate('editor');
      else if (id === 'shop')     navigate('shop');
      else if (id === 'settings') navigate('settings');
    }, 75); // Wait for glitch animation
  };

  const handleAccountSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAccountError(null);
    try {
      if (accountMode === 'login') await auth.login(username, password);
      else await auth.register(username, password);
      setPassword('');
      setIsAccountOpen(false);
    } catch (err) {
      setAccountError(err instanceof Error ? err.message : 'account_error');
    }
  };

  const recentRecords = auth.stats?.recentMatches ?? [];

  const iconBtnStyle = { display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'none', border: 'none', color: 'var(--neon-green)', cursor: 'pointer', transition: 'all 0.2s', opacity: 0.8 } as React.CSSProperties;
  const svgStyle = { width: 24, height: 24 } as React.CSSProperties;
  const iconLabelStyle = { fontSize: '0.6rem', marginTop: '4px', textTransform: 'uppercase' } as React.CSSProperties;

  return (
    <div className="screen screen--menu screen--ui-glow" style={{ cursor: phase === 'wait' ? 'pointer' : 'default', background: 'var(--color-bg-primary)', overflow: 'hidden' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <div className="crt-overlay"></div>

      {/* zIndexを9995にしてブルーム貫通 ＋ 全体にドロップシャドウでRGBシフト（色収差）エフェクトを適用 */}
      <div className="app-container app-container--bloom" style={{ 
        display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: '3rem 17.5vw', 
        position: 'relative', zIndex: 9995, overflow: 'hidden'
      }}>
        
        {/* 上部フレームとアイコン */}
        <header className="top-frame" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderTop: '2px solid var(--neon-green)', paddingTop: '0.5rem', position: 'relative' }}>
          <div className="frame-label neon-text" style={{ fontSize: '0.75rem', letterSpacing: '0.1em', opacity: 0.8, marginLeft: '1rem' }}>
            SYS_TERMINAL: //ROOT/MENU
          </div>
          
          <div className="sys-icons" style={{ 
            display: 'flex', 
            gap: '1.5rem', 
            position: 'absolute',
            right: '1rem',
            top: '0.5rem',
            opacity: phase === 'menu' ? 1 : 0,
            pointerEvents: phase === 'menu' ? 'auto' : 'none',
            transform: phase === 'menu' ? 'translateY(0)' : 'translateY(-10px)',
            transition: 'opacity 0.4s linear, transform 0.4s linear',
            zIndex: 15
          }}>
            <button className="icon-btn" style={iconBtnStyle} onClick={() => setIsAccountOpen(true)}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Account</span>
            </button>
            <button className="icon-btn" style={iconBtnStyle} onClick={() => handleNav('settings')}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Settings</span>
            </button>
            <button className="icon-btn" style={iconBtnStyle}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                <line x1="12" y1="2" x2="12" y2="12"></line>
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Exit</span>
            </button>
          </div>
        </header>

        {/* メインコンテンツ */}
        <main className="main-content" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', marginTop: '-5vh' }}>
          
          {/* タイトルロゴ (左揃え ＋ グリッチなし) */}
          <pre style={{
            fontFamily: 'var(--font-title)',
            fontSize: 'clamp(72px, 14vw, 128px)',
            lineHeight: 1,
            letterSpacing: 6,
            margin: '0 auto 2rem auto',
            textAlign: 'left',
            userSelect: 'none',
            display: 'inline-block'
          }}>
<span style={{ color: 'var(--color-green)', textShadow: '0 0 20px rgba(51,255,119,0.6), 0 0 40px rgba(51,255,119,0.2)' }}>CODE:</span><br/>
<span style={{ color: 'var(--color-cyan)', textShadow: '0 0 20px rgba(29,255,226,0.6), 0 0 40px rgba(29,255,226,0.2)' }}>BALLISTICS</span>
          </pre>

          {/* 動的に表示されるブートログ または 戦績 */}
          <div className="boot-logs" ref={logContainerRef} style={{ width: 580, height: 190, fontFamily: 'var(--font-mono)', fontSize: 14, color: '#00a827', lineHeight: 1.8, textAlign: 'left', marginBottom: '1rem' }}>
            {phase !== 'menu' ? (
              <div style={{ height: '100%' }}>
                {bootLogs.map((log, idx) => (
                  <div key={idx} style={{ color: log.includes('//') ? '#00ff41' : '#00a827' }}>{log}</div>
                ))}
                
                {phase === 'wait' && (
                  <div className="boot-prompt" style={{
                    marginTop: '1rem',
                    color: '#00ff41',
                    opacity: blink ? 1 : 0,
                    textShadow: blink ? '0 0 12px rgba(0,255,65,0.7), 0 0 24px rgba(0,255,65,0.25)' : 'none',
                    transition: 'opacity 0.05s linear, text-shadow 0.05s linear',
                    textAlign: 'center',
                    letterSpacing: '4px'
                  }}>
                    ▶ PRESS ANY KEY TO CONTINUE
                  </div>
                )}
              </div>
            ) : (
              <div className="battle-history fade-slide-in" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '12px', color: 'var(--color-text-slate-dim)', borderBottom: '1px solid var(--color-border)', paddingBottom: '4px', marginBottom: '4px', letterSpacing: '2px' }}>
                  RECENT MATCH RECORDS
                </div>
                {auth.user && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', color: 'var(--color-green)', border: '1px solid rgba(0,255,65,0.2)', marginBottom: 4 }}>
                    <span>{auth.user.username}</span>
                    <span>RATE {auth.user.rating}</span>
                    <span>{auth.user.wins}W {auth.user.losses}L {auth.user.draws}D</span>
                  </div>
                )}
                {!auth.user && (
                  <button className="neon-btn neon-btn--cyan" onClick={() => setIsAccountOpen(true)} style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', padding: '6px 14px' }}>
                    LOGIN REQUIRED FOR ONLINE
                  </button>
                )}
                {auth.user && recentRecords.length === 0 && (
                  <div style={{ color: 'var(--color-text-slate-dim)', padding: '8px' }}>
                    NO ONLINE MATCH RECORDS
                  </div>
                )}
                {recentRecords.slice(0, 3).map((record) => (
                  <div key={record.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', background: 'rgba(0,0,0,0.3)', borderLeft: `2px solid ${record.result === 'win' ? 'var(--color-cyan)' : 'var(--color-red)'}` }}>
                    <span style={{ color: record.result === 'win' ? 'var(--color-cyan)' : 'var(--color-red)', width: '70px' }}>{record.result.toUpperCase()}</span>
                    <span style={{ color: 'var(--color-text-slate-light)', flex: 1, marginLeft: '16px' }}>VS {record.opponent}</span>
                    <span style={{ color: record.ratingDelta >= 0 ? 'var(--color-green)' : 'var(--color-amber)', width: '50px', textAlign: 'right' }}>{record.ratingDelta >= 0 ? '+' : ''}{record.ratingDelta}</span>
                    <span style={{ color: 'var(--color-text-slate-dim)', width: '80px', textAlign: 'right', fontSize: '12px' }}>{new Date(record.finishedAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* メインメニュー (イージング付き) */}
          <div style={{
            display: 'grid',
            gridTemplateRows: phase === 'menu' ? '1fr' : '0fr',
            transition: 'grid-template-rows 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
            width: '100%'
          }}>
            <div style={{ overflow: 'hidden' }}>
              <nav className="main-menu" style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center', opacity: phase === 'menu' ? 1 : 0, transform: phase === 'menu' ? 'translateY(0)' : 'translateY(20px)', transition: 'opacity 0.6s ease 0.2s, transform 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.1s', paddingBottom: '1rem' }}>
                <button className={`menu-btn menu-btn-cyan ${navigatingTo === 'online' ? 'btn-glitch-active' : ''}`} onClick={() => handleNav('online')}>Online</button>
                <button className={`menu-btn menu-btn-green ${navigatingTo === 'offline' ? 'btn-glitch-active' : ''}`} onClick={() => handleNav('offline')}>Offline</button>
                <button className={`menu-btn menu-btn-amber ${navigatingTo === 'editor' ? 'btn-glitch-active' : ''}`} onClick={() => handleNav('editor')}>Editor</button>
                <button className={`menu-btn menu-btn-purple ${navigatingTo === 'shop' ? 'btn-glitch-active' : ''}`} onClick={() => handleNav('shop')}>Shop</button>
              </nav>
            </div>
          </div>
        </main>

        <div className="version-info neon-text" style={{ position: 'absolute', bottom: '3rem', right: '17.5vw', fontSize: '0.75rem', opacity: 0.5 }}>
          v0.3.7_alpha
        </div>
      </div>
      {isAccountOpen && (
        <div className="battle-confirm">
          <div className="battle-confirm__card">
            <div className="battle-confirm__label">ACCOUNT</div>
            <div className="battle-confirm__title">{auth.user ? auth.user.username : accountMode.toUpperCase()}</div>
            {auth.user ? (
              <>
                <div className="battle-confirm__copy">
                  RATE {auth.user.rating} / {auth.user.wins}W {auth.user.losses}L {auth.user.draws}D
                </div>
                <div className="battle-confirm__actions">
                  <button className="neon-btn neon-btn--amber" onClick={() => setIsAccountOpen(false)}>CLOSE</button>
                  <button className="neon-btn neon-btn--red" onClick={() => auth.logout()}>LOGOUT</button>
                </div>
              </>
            ) : (
              <form onSubmit={handleAccountSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="USERNAME"
                  autoComplete="username"
                  minLength={3}
                  maxLength={20}
                  pattern="[A-Za-z0-9_]+"
                  required
                  style={{ fontFamily: 'var(--font-mono)', padding: '10px 12px', background: 'rgba(0,0,0,0.45)', color: 'var(--color-white)', border: '1px solid var(--color-border)' }}
                />
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="PASSWORD"
                  type="password"
                  autoComplete={accountMode === 'login' ? 'current-password' : 'new-password'}
                  minLength={accountMode === 'register' ? 8 : 1}
                  maxLength={128}
                  required
                  style={{ fontFamily: 'var(--font-mono)', padding: '10px 12px', background: 'rgba(0,0,0,0.45)', color: 'var(--color-white)', border: '1px solid var(--color-border)' }}
                />
                {accountMode === 'register' && (
                  <div style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                    USERNAME: 3–20 A-Z / 0-9 / _ PASSWORD: 8文字以上
                  </div>
                )}
                {(accountError || auth.error) && (
                  <div style={{ color: 'var(--color-red)', fontFamily: 'var(--font-mono)' }}>{accountError || auth.error}</div>
                )}
                <div className="battle-confirm__actions">
                  <button type="button" className="neon-btn neon-btn--amber" onClick={() => setIsAccountOpen(false)}>CANCEL</button>
                  <button type="button" className="neon-btn neon-btn--cyan" onClick={() => setAccountMode(accountMode === 'login' ? 'register' : 'login')}>
                    {accountMode === 'login' ? 'REGISTER' : 'LOGIN'}
                  </button>
                  <button type="submit" className="neon-btn neon-btn--cyan" disabled={auth.loading}>
                    {accountMode === 'login' ? 'LOGIN' : 'CREATE'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {/* 画面固有のCSS（擬似要素やアニメーション） */}
      <style>{`
        .top-frame::before, .top-frame::after {
            content: "";
            position: absolute;
            top: 0;
            width: 10px;
            height: 15px;
            border-top: 2px solid var(--neon-green);
        }
        .top-frame::before { left: 0; border-left: 2px solid var(--neon-green); }
        .top-frame::after { right: 0; border-right: 2px solid var(--neon-green); }

        .icon-btn {
            display: flex;
            flex-direction: column;
            align-items: center;
            background: none;
            border: none;
            color: var(--neon-green);
            cursor: pointer;
            transition: all 0.2s;
            opacity: 0.8;
        }
        .icon-btn:hover {
            opacity: 1;
            transform: scale(1.05);
            text-shadow: 0 0 8px var(--neon-green);
        }

        @keyframes pulse {
            0%, 100% { opacity: 1; text-shadow: 0 0 10px var(--neon-green), 0 0 20px var(--neon-green-dim); }
            50% { opacity: 0.85; text-shadow: 0 0 5px var(--neon-green), 0 0 10px var(--neon-green-dim); }
        }

        .fade-slide-up {
            animation: fadeSlideUp 0.6s linear forwards;
        }
        .fade-slide-in {
            animation: fadeIn 0.4s ease-out forwards;
        }

        @keyframes fadeSlideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }

        /* 決定時のボタン用激しいグリッチエフェクト */
        @keyframes btnGlitch {
            0%, 100% { transform: translate(0); filter: none; }
            10% { transform: translate(-5px, 2px); filter: drop-shadow(5px 0 var(--color-red)) drop-shadow(-5px 0 var(--color-cyan)); opacity: 0.8; }
            30% { transform: translate(5px, -2px); filter: drop-shadow(-5px 0 var(--color-amber)) drop-shadow(5px 0 var(--color-green)); opacity: 1; }
            50% { transform: translate(-2px, 5px); filter: drop-shadow(2px 0 var(--color-cyan)); opacity: 0.5; }
            70% { transform: translate(2px, -5px); filter: drop-shadow(-2px 0 var(--color-red)); opacity: 1; }
            90% { transform: translate(-3px, 1px); filter: drop-shadow(3px 0 var(--color-red)) drop-shadow(-3px 0 var(--color-cyan)); opacity: 0.9; }
        }
        .btn-glitch-active {
            animation: btnGlitch 0.1s cubic-bezier(0.25, 0.46, 0.45, 0.94) both;
            pointer-events: none;
        }

        /* メニューボタンの色テーマ変数 */
        .menu-btn-cyan  { --btn-color: var(--color-cyan);  --btn-dim: rgba(29,255,226,0.3);  --btn-bg: rgba(29,255,226,0.02); }
        .menu-btn-green { --btn-color: var(--color-green); --btn-dim: rgba(51,255,119,0.3);  --btn-bg: rgba(51,255,119,0.02); }
        .menu-btn-amber { --btn-color: var(--color-amber); --btn-dim: rgba(255,196,37,0.3);  --btn-bg: rgba(255,196,37,0.02); }
        .menu-btn-purple { --btn-color: #bd00ff;   --btn-dim: rgba(189,0,255,0.3);   --btn-bg: rgba(189,0,255,0.02); }

        .menu-btn {
            background: var(--btn-bg, rgba(0, 255, 65, 0.02));
            color: var(--btn-color, var(--neon-green));
            font-family: 'VT323', monospace;
            font-size: 2.5rem;
            padding: 0.8rem 2.8rem;
            border: 2px solid var(--btn-color, var(--neon-green));
            cursor: pointer;
            position: relative;
            overflow: hidden;
            transition: all 0.075s ease-in-out;
            box-shadow: 0 0 8px var(--btn-dim, var(--neon-green-dim)), inset 0 0 8px var(--btn-dim, var(--neon-green-dim));
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        .menu-btn::before {
            content: '';
            position: absolute;
            top: 0; left: -100%;
            width: 100%; height: 100%;
            background: var(--btn-color, var(--neon-green));
            transition: left 0.2s ease-in-out;
            z-index: -1;
        }
        .menu-btn:hover {
            color: var(--color-bg-primary);
            text-shadow: none;
            box-shadow: 0 0 15px var(--btn-color, var(--neon-green)), inset 0 0 15px var(--btn-color, var(--neon-green));
            transform: translateY(-2px);
        }
        .menu-btn:hover::before {
            left: 0;
        }
        .menu-btn:active {
            transform: translateY(1px);
        }

      `}</style>
    </div>
  );
};

export default MenuScreen;
