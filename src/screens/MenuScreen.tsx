import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';

// Helper component for L-shaped SF corner brackets
const Corners = ({ color }: { color?: string }) => (
  <>
    <div className="corner-bracket corner-tl" style={color ? { borderColor: color } : undefined} />
    <div className="corner-bracket corner-tr" style={color ? { borderColor: color } : undefined} />
    <div className="corner-bracket corner-bl" style={color ? { borderColor: color } : undefined} />
    <div className="corner-bracket corner-br" style={color ? { borderColor: color } : undefined} />
  </>
);

const menuItems = [
  { id: 'online',   label: 'ONLINE MATCH',     desc: '1vs1 リアルタイム対戦',   key: 'O', color: '#33ff77', icon: '[ 🌐 ]' },
  { id: 'offline',  label: 'OFFLINE PRACTICE', desc: 'CPUとの模擬戦',           key: 'P', color: '#1dffe2', icon: '[ ⚔️ ]' },
  { id: 'editor',   label: 'EDITOR',           desc: 'コードの編集・カスタムペイント', key: 'E', color: '#ffc425', icon: '[ 🔧 ]' },
  { id: 'shop',     label: 'SHOP',             desc: '機体スキンやアイテムの購入', key: 'H', color: '#ff4f4f', icon: '[ 🛒 ]' },
];

const battleLog = [
  { time: '21:15', opponent: 'CODE_MASTER',  result: 'LOSE' },
  { time: '21:10', opponent: 'ALGORITHM_77', result: 'WIN' },
  { time: '21:03', opponent: 'DEBUG_KING',   result: 'LOSE' },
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
    else if (id === 'shop')     navigate('shop');
  };

  return (
    <div className="screen corner-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh', width: '100vw', background: 'var(--color-bg-primary)', padding: 1 }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />

      {/* 🌟 統合コンパクトシングルターミナル (画面に対して完璧なバランスの横幅1400pxにスケールアップ) */}
      <div className="corner-container" style={{
        zIndex: 2,
        width: 1400,              // 🌟 横幅を 1200px ➜ 1400px に拡張し、極上の2カラムレイアウトを実現！
        background: 'rgba(16, 23, 44, 0.92)',
        border: '1px solid var(--color-border)',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 25px 60px rgba(0,0,0,0.85), inset 0 0 20px rgba(169,202,222,0.15)',
        position: 'relative',
        padding: 1,
      }}>
        <Corners color="rgba(169, 202, 222, 0.55)" />

        {/* 1. ターミナルウインドウ・ヘッダー (ゆったりと24pxパディング) */}
        <div style={{
          borderBottom: '1px solid var(--color-border)',
          background: 'rgba(20, 28, 52, 0.75)',
          padding: '12px 24px',   // 🌟 10px 16px ➜ 12px 24px に最適化
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--color-text-slate-dim)',
          flexShrink: 0,
        }}>
          <span style={{ color: 'var(--color-text-slate)', fontSize: 12, letterSpacing: 0.5 }}>user@terminal:~//code-ballistics</span>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            {/* プレイヤー情報 */}
            <span style={{ fontSize: 11, color: 'var(--color-text-slate-light)', background: 'rgba(169, 202, 222, 0.1)', padding: '3px 10px', border: '1px solid rgba(169, 202, 222, 0.2)' }}>
              PLAYER: <strong style={{ color: '#33ff77' }}>{playerName}</strong> [RATING: 1000]
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="header-btn" style={{ fontSize: 16, padding: '4px 10px', height: '28px', minWidth: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="terminal" onClick={() => navigate('editor')}>&gt;_</button>
              <button className="header-btn" style={{ fontSize: 16, padding: '4px 10px', height: '28px', minWidth: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="settings" onClick={() => navigate('settings')}>⚙</button>
              <button className="header-btn" style={{ fontSize: 16, padding: '4px 10px', height: '28px', minWidth: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="shutdown" onClick={() => navigate('title')}>⏻</button>
            </div>
          </div>
        </div>

        {/* 2. ターミナルメインコンテンツ */}
        <div style={{ padding: '36px 56px 32px', display: 'flex', flexDirection: 'column', gap: 36 }}>
          
          {/* A. タイトルエリア (少し大きくスケールアップ) */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <pre style={{
              fontFamily: 'var(--font-title)',
              fontSize: '56px',    // 🌟 52px ➜ 56px にスケールアップ
              lineHeight: '0.85',
              color: '#d2e5f0',
              textShadow: '0 0 20px rgba(112, 176, 224, 0.25)',
              margin: 0,
              letterSpacing: 5,
              textAlign: 'center',
              fontWeight: 'bold',
            }}>{`CODE: BALLISTICS`}</pre>
            
            {/* サブシステムインジケータ */}
            <div style={{
              display: 'flex', gap: 20, fontSize: 11, fontFamily: 'var(--font-mono)',
              color: 'var(--color-text-slate-dim)', letterSpacing: 1.2, borderTop: '1px solid rgba(169,202,222,0.15)',
              borderBottom: '1px solid rgba(169,202,222,0.15)', padding: '4px 24px', width: '100%', justifyContent: 'center'
            }}>
              <span>STATUS: <span style={{ color: '#33ff77' }}>ONLINE <span className="pulse-dot" style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: '#33ff77' }} /></span></span>
              <span>PING: <span style={{ color: 'var(--color-text-slate)' }}>{ping}ms</span></span>
              <span>SECURE TUNNEL: <span style={{ color: 'var(--color-text-slate)' }}>STABLE</span></span>
            </div>
          </div>

          {/* 🌟 1カラム・フルワイドレイアウトコンテナ */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 40, alignItems: 'center', width: '100%' }}>

            {/* B. メインメニューボタン群 (横並び) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 24,
              width: '100%'
            }}>
              {menuItems.map(item => {
                const isHovered = hoveredItem === item.id;
                const itemColor = isHovered ? item.color : 'var(--color-text-slate)';
                const descColor = isHovered ? 'var(--color-text-slate-light)' : 'var(--color-text-slate-dim)';
                const btnBg = isHovered ? `${item.color}08` : 'rgba(20, 28, 52, 0.6)';
                const borderVal = isHovered ? `1px solid ${item.color}` : '1px solid rgba(70, 96, 120, 0.2)';
                const badgeBg = isHovered ? `${item.color}15` : 'transparent';

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    onMouseEnter={() => setHoveredItem(item.id)}
                    onMouseLeave={() => setHoveredItem(null)}
                    className="corner-container"
                    style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      padding: '32px 20px',
                      background: btnBg,
                      border: borderVal,
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.15s ease',
                      outline: 'none',
                      position: 'relative',
                      boxShadow: isHovered ? `0 0 20px ${item.color}20, inset 0 0 10px rgba(0,0,0,0.5)` : 'inset 0 0 10px rgba(0,0,0,0.5)',
                    }}
                  >
                    <Corners color={isHovered ? item.color : "rgba(169, 202, 222, 0.25)"} />
                    
                    {/* アイコン */}
                    <div style={{ fontSize: 32, marginBottom: 16, color: itemColor, transition: 'all 0.15s ease', filter: isHovered ? `drop-shadow(0 0 8px ${item.color})` : 'none' }}>
                      {item.icon}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                      <span style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 20,
                        fontWeight: 'bold',
                        color: itemColor,
                        letterSpacing: 2,
                        transition: 'color 0.15s ease'
                      }}>
                        {item.label}
                      </span>
                      <span style={{ fontSize: 12, color: descColor, marginTop: 12, transition: 'color 0.15s ease', minHeight: '34px', lineHeight: 1.4 }}>
                        {item.desc}
                      </span>
                    </div>
                    
                    <div style={{
                      fontFamily: 'var(--font-mono)', fontSize: 12,
                      color: itemColor,
                      border: borderVal,
                      padding: '6px 20px',
                      letterSpacing: 1.5,
                      background: badgeBg,
                      transition: 'all 0.15s ease',
                      marginTop: 20,
                      width: '80%'
                    }}>
                      {isHovered ? '[ ENTER ]' : '[ SELECT ]'}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* C. 下部: RECENT BATTLE LOG (横長スリット状) */}
            <div className="corner-container" style={{
              background: 'rgba(20, 28, 52, 0.65)',
              border: '1px solid var(--color-border)',
              padding: '16px 32px',
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              position: 'relative',
            }}>
              <Corners color="rgba(169, 202, 222, 0.15)" />
              
              <div style={{ fontSize: 11, color: 'var(--color-text-slate-dim)', letterSpacing: 1.5, fontFamily: 'var(--font-mono)', marginRight: 40, flexShrink: 0 }}>
                ▷ RECENT BATTLE LOG
              </div>
              
              <div style={{ display: 'flex', gap: 40, overflowX: 'auto', flex: 1, alignItems: 'center' }}>
                {battleLog.map((log, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    fontSize: 12, fontFamily: 'var(--font-mono)',
                    paddingRight: 40, borderRight: i < battleLog.length - 1 ? '1px solid rgba(70, 96, 120, 0.2)' : 'none'
                  }}>
                    <span style={{ color: 'var(--color-text-slate-dim)' }}>[{log.time}]</span>
                    <span style={{ color: 'var(--color-text-slate)' }}>{log.opponent}</span>
                    <span style={{ color: log.result === 'WIN' ? '#33ff77' : '#ff4f4f', fontWeight: 'bold' }}>{log.result}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* 3. ターミナルウインドウ・フッター (TIPSティッカー) */}
        <div style={{
          borderTop: '1px solid var(--color-border)',
          background: 'rgba(20, 28, 52, 0.75)',
          padding: '10px 24px',   // 🌟 8px 16px ➜ 10px 24px にゆったり調整
          display: 'flex', alignItems: 'center',
          fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-slate-dim)',
          flexShrink: 0,
        }}>
          <span style={{ color: '#e200a8', fontWeight: 'bold', marginRight: 10 }}>[TIPS]</span>
          <span style={{ color: 'var(--color-text-slate)' }}>左右の端は繋がっている。敵の裏をかいて攻撃しよう。</span>
        </div>

      </div>
    </div>
  );
};

export default MenuScreen;
