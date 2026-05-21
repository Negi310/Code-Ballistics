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
  { id: '1', name: 'Neon Blaze Skin', type: 'skin', seller: 'Player_42', price: 500, description: '炎のようなネオンスキン' },
  { id: '2', name: 'Helix Bullet', type: 'bullet', seller: 'CodeMaster', price: 800, description: '二重螺旋軌道の弾' },
  { id: '3', name: 'Stealth Diamond', type: 'skin', seller: 'Ninja99', price: 350, description: '半透明のダイヤモンド型' },
  { id: '4', name: 'Cluster Shot', type: 'bullet', seller: 'BulletWiz', price: 1200, description: '着弾時に分裂する弾' },
  { id: '5', name: 'Glitch Hex', type: 'skin', seller: 'Hacker01', price: 700, description: 'グリッチエフェクトのヘキサゴン' },
  { id: '6', name: 'Boomerang', type: 'bullet', seller: 'ArcShot', price: 900, description: '戻ってくるブーメラン弾' },
];

const ShopScreen = () => {
  const { goBack, params } = useNavigation();
  const [tab, setTab] = useState<'buy' | 'sell'>(
    params.mode === 'online' ? 'buy' : 'buy'
  );
  const [filter, setFilter] = useState<'all' | 'skin' | 'bullet'>('all');

  const filtered = mockItems.filter(item => filter === 'all' || item.type === filter);

  return (
    <div className="screen screen--scrollable">
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← Back</button>

      <div style={{ zIndex: 1, width: '100%', maxWidth: 1400, padding: '72px 32px 48px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h2 className="section-title">Shop</h2>

        {/* Buy / Sell tabs */}
        <div className="tab-bar" style={{ maxWidth: 300, alignSelf: 'center' }}>
          <button className={`tab-bar__item ${tab === 'buy' ? 'tab-bar__item--active' : ''}`} onClick={() => setTab('buy')}>
            Purchase
          </button>
          <button className={`tab-bar__item ${tab === 'sell' ? 'tab-bar__item--active' : ''}`} onClick={() => setTab('sell')}>
            Sell
          </button>
        </div>

        {tab === 'buy' ? (
          <>
            {/* Filter */}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              {(['all', 'skin', 'bullet'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    padding: '6px 16px', borderRadius: 6, border: '1px solid var(--color-border)',
                    background: filter === f ? 'rgba(0,229,255,0.1)' : 'transparent',
                    color: filter === f ? 'var(--color-accent-cyan)' : 'var(--color-text-muted)',
                    fontFamily: 'var(--font-display)', fontSize: 12, letterSpacing: 1,
                    cursor: 'pointer', textTransform: 'uppercase',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {f === 'all' ? 'All' : f === 'skin' ? 'Skins' : 'Bullets'}
                </button>
              ))}
            </div>

            {/* Item grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 16 }}>
              {filtered.map((item, i) => (
                <div key={item.id} className="card stagger-item" style={{ animationDelay: `${i * 60}ms` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2 }}>
                        by {item.seller}
                      </div>
                    </div>
                    <span className="badge" style={{
                      background: item.type === 'skin' ? 'rgba(139,92,246,0.1)' : 'rgba(0,229,255,0.1)',
                      color: item.type === 'skin' ? 'var(--color-accent-violet)' : 'var(--color-accent-cyan)',
                      borderColor: item.type === 'skin' ? 'rgba(139,92,246,0.3)' : 'rgba(0,229,255,0.3)',
                    }}>
                      {item.type}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 16 }}>
                    {item.description}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: 'var(--color-accent-amber)' }}>
                      ¤{item.price}
                    </span>
                    <button style={{
                      padding: '6px 16px', borderRadius: 6,
                      background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.4)',
                      color: 'var(--color-accent-emerald)', fontFamily: 'var(--font-display)',
                      fontSize: 11, letterSpacing: 1, cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}>
                      BUY
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* Sell tab */
          <div className="glass-panel" style={{ padding: 48, textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📦</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--color-text-primary)', marginBottom: 8 }}>
              Coming Soon
            </div>
            <div style={{ fontSize: 13, color: 'var(--color-text-muted)', maxWidth: 400, margin: '0 auto' }}>
              自作のスキンや弾コードを他のプレイヤーに販売できるようになります。バックエンド実装をお待ちください。
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShopScreen;
