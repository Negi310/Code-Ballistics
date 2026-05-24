import { useState } from 'react';
import { useNavigation } from '../contexts/NavigationContext';

interface ShopItem {
  id: string;
  name: string;
  type: 'skin' | 'bullet';
  seller: string;
  price: number;
  description: string;
}

const mockItems: ShopItem[] = [
  { id: '1', name: 'Neon Blaze Skin', type: 'skin', seller: 'Player_42', price: 500, description: '炎のように揺らめくネオンカラーのカスタムスキン' },
  { id: '2', name: 'Helix Bullet', type: 'bullet', seller: 'CodeMaster', price: 800, description: '美しく二重螺旋を描きながら加速する弾道アルゴリズム' },
  { id: '3', name: 'Stealth Diamond', type: 'skin', seller: 'Ninja99', price: 350, description: 'レーダー検知を模した半透明のダイヤモンド型スキン' },
  { id: '4', name: 'Cluster Shot', type: 'bullet', seller: 'BulletWiz', price: 1200, description: '着弾と同時に周囲に小型子弾を分裂散布するアルゴリズム' },
  { id: '5', name: 'Glitch Hex', type: 'skin', seller: 'Hacker01', price: 700, description: 'ノイズグリッチエフェクトが入るヘキサゴンスキン' },
  { id: '6', name: 'Boomerang', type: 'bullet', seller: 'ArcShot', price: 900, description: '一定距離進んだ後にUターンして帰還するトリッキー弾' },
];

const ShopScreen = () => {
  const { goBack, params } = useNavigation();
  const [tab, setTab] = useState<'buy' | 'sell'>(
    params.mode === 'online' ? 'buy' : 'buy'
  );
  const [filter, setFilter] = useState<'all' | 'skin' | 'bullet'>('all');

  const filtered = mockItems.filter(item => filter === 'all' || item.type === filter);

  return (
    <div className="screen screen--scrollable" style={{ overflow: 'hidden' }}>
      <div className="bg-dot-matrix" />
      <div className="bg-vignette" />
      <div className="crt-overlay"></div>
      <button className="back-btn" onClick={goBack} style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', padding: '2px 12px', border: '1px solid var(--color-green)' }}>[ ESC ] ABORT</button>

      <div style={{
        zIndex: 1,
        width: '100%',
        maxWidth: 1400,
        minHeight: '85vh',
        padding: '64px 32px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }}>
        
        {/* Screen Header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h2 className="section-title neon-text" style={{ marginBottom: 4, fontFamily: 'var(--font-title)', fontSize: '3rem', letterSpacing: '4px', color: 'var(--color-accent-amber)' }}>
            BLACK MARKET EXCHANGE
          </h2>
          <span style={{ fontSize: '1.2rem', fontFamily: 'var(--font-title)', color: 'var(--color-text-muted)', letterSpacing: 2 }}>
            ACQUIRE ALGORITHM SCRIPTS AND DYNAMIC SKIN SCHEMATICS
          </span>
        </div>

        {/* 2-Column Exchange Dashboard */}
        <div className="dashboard-grid" style={{ flex: 1, flexWrap: 'wrap' }}>
          
          {/* Left Column: Exchange Side Console Terminal */}
          <div style={{
            flex: '0 0 290px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}>
            {/* Player Balance Card (Glowing gold chip) */}
            <div className="glass-panel" style={{
              padding: 20,
              border: '1px solid rgba(245, 158, 11, 0.3)',
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.03), rgba(0, 0, 0, 0.4))',
              boxShadow: '0 0 20px rgba(245, 158, 11, 0.05)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}>
              <span style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', letterSpacing: 2, color: 'var(--color-accent-amber)', fontWeight: 'bold' }}>
                CREDIT ACCOUNT BALANCE
              </span>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontFamily: 'var(--font-title)', fontSize: '3rem', fontWeight: 400, color: 'var(--color-accent-amber)', textShadow: '0 0 15px rgba(245, 158, 11, 0.3)' }}>
                  ¤ 2,450
                </span>
                <span style={{ fontSize: '1.2rem', color: 'var(--color-text-muted)', fontFamily: 'var(--font-title)' }}>CC</span>
              </div>
              <div style={{ fontSize: 9, color: 'var(--color-text-muted)', borderTop: '1px dashed rgba(245, 158, 11, 0.2)', paddingTop: 8, fontFamily: 'var(--font-mono)' }}>
                ACCOUNT STATUS: PREMIUM SYNCED
              </div>
            </div>

            {/* Trading Tabs Terminal */}
            <div className="glass-panel" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 1.5, color: 'var(--color-text-muted)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 6 }}>
                EXCHANGE GATEWAY
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <button
                  onClick={() => setTab('buy')}
                  style={{
                    cursor: 'pointer', padding: '10px 14px', borderRadius: 0,
                    background: tab === 'buy' ? 'rgba(0,229,255,0.08)' : 'rgba(0,0,0,0.2)',
                    border: `1px solid ${tab === 'buy' ? 'var(--color-accent-cyan)' : 'rgba(255,255,255,0.05)'}`,
                    color: tab === 'buy' ? 'var(--color-accent-cyan)' : 'var(--color-text-secondary)',
                    fontFamily: 'var(--font-title)', fontSize: '1.4rem', fontWeight: 400, letterSpacing: 1,
                    textAlign: 'left', transition: 'all 0.2s ease'
                  }}
                >
                  [ PURCHASE ASSETS ]
                </button>
                <button
                  onClick={() => setTab('sell')}
                  style={{
                    cursor: 'pointer', padding: '10px 14px', borderRadius: 0,
                    background: tab === 'sell' ? 'rgba(139,92,246,0.08)' : 'rgba(0,0,0,0.2)',
                    border: `1px solid ${tab === 'sell' ? 'var(--color-accent-violet)' : 'rgba(255,255,255,0.05)'}`,
                    color: tab === 'sell' ? 'var(--color-accent-violet)' : 'var(--color-text-secondary)',
                    fontFamily: 'var(--font-title)', fontSize: '1.4rem', fontWeight: 400, letterSpacing: 1,
                    textAlign: 'left', transition: 'all 0.2s ease'
                  }}
                >
                  [ SELL ASSETS ]
                </button>
              </div>
            </div>

            {/* Catalog Filter Side Menu */}
            {tab === 'buy' && (
              <div className="glass-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', letterSpacing: 2, color: 'var(--color-text-muted)', borderBottom: '1px dashed rgba(255,255,255,0.08)', paddingBottom: 6 }}>
                  CATALOG CATEGORIES
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(['all', 'skin', 'bullet'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      style={{
                        cursor: 'pointer', padding: '8px 12px', borderRadius: 0,
                        background: filter === f ? 'rgba(0,229,255,0.05)' : 'transparent',
                        border: filter === f ? '1px solid rgba(0,229,255,0.3)' : '1px solid transparent',
                        color: filter === f ? 'var(--color-accent-cyan)' : 'var(--color-text-secondary)',
                        fontFamily: 'var(--font-title)', fontSize: '1.3rem', fontWeight: 400,
                        textAlign: 'left', textTransform: 'uppercase', letterSpacing: 1,
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {f === 'all' ? '● SHOW ALL ASSETS' : f === 'skin' ? '♢ HULL VISUAL SKINS' : '⚡ TRAJECTORY ALGORITHMS'}
                    </button>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Right Column: Holographic Items Grid / Selling Chamber */}
          <div style={{
            flex: '1 1 650px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}>
            {tab === 'buy' ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                {filtered.map((item, i) => {
                  const isSkin = item.type === 'skin';
                  const glowColor = isSkin ? 'rgba(139,92,246,0.3)' : 'rgba(0,229,255,0.3)';
                  const accentColor = isSkin ? 'var(--color-accent-violet)' : 'var(--color-accent-cyan)';
                  
                  return (
                    <div
                      key={item.id}
                      className="card stagger-item corner-container"
                      style={{
                        animationDelay: `${i * 60}ms`,
                        background: 'var(--color-bg-card)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 0,
                        padding: 20,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 14,
                        transition: 'all 0.3s cubic-bezier(0.1, 0.8, 0.2, 1)',
                        cursor: 'default',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-6px)';
                        e.currentTarget.style.borderColor = accentColor;
                        e.currentTarget.style.boxShadow = `0 10px 25px ${glowColor}, inset 0 0 15px rgba(255,255,255,0.01)`;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div className="corner-bracket" style={{ top: 0, left: 0, borderTop: `2px solid ${accentColor}`, borderLeft: `2px solid ${accentColor}` }}></div>
                      <div className="corner-bracket" style={{ bottom: 0, right: 0, borderBottom: `2px solid ${accentColor}`, borderRight: `2px solid ${accentColor}` }}></div>
                      {/* Top Asset classification */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div className="neon-text" style={{ fontFamily: 'var(--font-title)', fontSize: '1.8rem', fontWeight: 400, color: accentColor, letterSpacing: 1 }}>
                            {item.name}
                          </div>
                          <div style={{ fontSize: '1rem', color: 'var(--color-text-muted)', fontFamily: 'var(--font-title)', marginTop: 2 }}>
                            ENCRYPTION AUTHOR: {item.seller}
                          </div>
                        </div>
                        <span className="badge" style={{
                          background: isSkin ? 'rgba(139,92,246,0.1)' : 'rgba(0,229,255,0.1)',
                          color: accentColor,
                          borderColor: isSkin ? 'rgba(139,92,246,0.3)' : 'rgba(0,229,255,0.3)',
                          fontSize: '1rem', fontFamily: 'var(--font-title)', padding: '2px 8px'
                        }}>
                          {item.type.toUpperCase()}
                        </span>
                      </div>

                      {/* Description */}
                      <div style={{ fontSize: '1.1rem', fontFamily: 'var(--font-title)', color: 'var(--color-text-secondary)', lineHeight: 1.4, minHeight: 44 }}>
                        {item.description}
                      </div>

                      {/* Card Bottom: Cost & Trigger Button */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed rgba(255,255,255,0.1)', paddingTop: 12 }}>
                        <span style={{ fontFamily: 'var(--font-title)', fontSize: '1.8rem', fontWeight: 400, color: 'var(--color-accent-amber)' }}>
                          ¤ {item.price}
                        </span>
                        <button
                          className={`neon-btn neon-btn--${isSkin ? 'violet' : 'cyan'}`}
                          style={{
                            padding: '6px 16px', borderRadius: 0,
                            fontSize: '1.2rem', fontFamily: 'var(--font-title)', letterSpacing: 1, cursor: 'pointer',
                            height: 30, minWidth: 90
                          }}
                        >
                          [ BUY ]
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Holographic Selling Chamber (Sell Tab) */
              <div className="glass-panel" style={{ padding: 48, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, border: '1px dashed rgba(139,92,246,0.3)', background: 'rgba(139,92,246,0.01)' }}>
                <div style={{
                  fontSize: 54, filter: 'drop-shadow(0 0 15px rgba(139,92,246,0.3))',
                  animation: 'pulse 2.5s infinite'
                }}>
                  📦
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800, color: 'var(--color-text-primary)', letterSpacing: 2 }}>
                  UPLOADER CHAMBER OFFLINE
                </div>
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', maxWidth: 440, lineHeight: 1.5 }}>
                  自作の弾道アルゴリズムやペイントスキンを、グローバルブラックマーケットに直接暗号化アップロード・出品し、CCクレジットを獲得できるようになります。中央中継ブロックチェーンモジュールの実装をお待ちください。
                </div>
                <button
                  className="neon-btn neon-btn--violet"
                  style={{ marginTop: 8, fontSize: 10, height: 32, padding: '4px 16px' }}
                  disabled
                >
                  INITIALIZING CONNECTION...
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default ShopScreen;
