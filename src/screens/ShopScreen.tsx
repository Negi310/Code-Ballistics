import { useMemo, useState } from 'react';
import { useNavigation } from '../contexts/NavigationContext';

interface ShopItem {
  id: string;
  name: string;
  type: 'skin' | 'bullet';
  seller: string;
  price: number;
  risk: 'LOW' | 'MED' | 'HIGH';
  tier: 'C' | 'B' | 'A' | 'S';
  region: string;
  signature: string;
  compatibility: string;
  pulse: [number, number, number];
  description: string;
}

const mockItems: ShopItem[] = [
  { id: '1', name: 'NEON BLAZE', type: 'skin', seller: 'PLAYER_42', price: 500, risk: 'LOW', tier: 'B', region: 'OSAKA GRID', signature: 'CYAN HEAT', compatibility: 'ALL HULLS', pulse: [88, 64, 42], description: 'HIGH-VIS HULL SHELL WITH AGGRESSIVE CYAN EDGE BLEED.' },
  { id: '2', name: 'HELIX TRACE', type: 'bullet', seller: 'CODEMASTER', price: 800, risk: 'MED', tier: 'A', region: 'TOKYO SOUTH', signature: 'SPIRAL VECTOR', compatibility: 'SCRIPT SLOT 01-03', pulse: [62, 84, 53], description: 'SPIRAL TRAJECTORY PACKAGE TUNED FOR MID-RANGE AREA DENIAL.' },
  { id: '3', name: 'STEALTH DIAMOND', type: 'skin', seller: 'NINJA99', price: 350, risk: 'LOW', tier: 'C', region: 'SHINJUKU SHADE', signature: 'LOW EMISSION', compatibility: 'LIGHT FRAMES', pulse: [28, 41, 73], description: 'LOW-EMISSION PLATING FOR QUIET FRAME PRESENTATION.' },
  { id: '4', name: 'CLUSTER SHOT', type: 'bullet', seller: 'BULLETWIZ', price: 1200, risk: 'HIGH', tier: 'S', region: 'KOBE EXCHANGE', signature: 'SATURATION BURST', compatibility: 'HEAVY RECOIL RIGS', pulse: [96, 58, 91], description: 'MULTI-SPLIT PAYLOAD FOR DENSE TERMINAL SATURATION.' },
  { id: '5', name: 'GLITCH HEX', type: 'skin', seller: 'HACKER01', price: 700, risk: 'MED', tier: 'A', region: 'YOKOHAMA NODE', signature: 'HEX TEAR', compatibility: 'ALL HULLS', pulse: [71, 67, 48], description: 'HEX-GRID CASING WITH PHASE-SHIFT SIGNAL TEARING.' },
  { id: '6', name: 'BOOMERANG ARC', type: 'bullet', seller: 'ARCSHOT', price: 900, risk: 'MED', tier: 'B', region: 'NAGOYA LOOP', signature: 'RETURN ARC', compatibility: 'SCRIPT SLOT 02-03', pulse: [52, 79, 66], description: 'RETURNING VECTOR PACKAGE FOR OFFSET HITS AND RE-ENTRY.' },
];

const statRows = [
  ['EXCHANGE STATE', 'OPEN'],
  ['LATENCY', '08 MS'],
  ['MARKET', 'GLOBAL'],
] as const;

const ShopScreen = () => {
  const { goBack, navigate } = useNavigation();
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [filter, setFilter] = useState<'all' | 'skin' | 'bullet'>('all');
  const [selectedItemId, setSelectedItemId] = useState<string>(mockItems[0]?.id ?? '');
  const iconBtnStyle = { display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'none', border: 'none', color: 'var(--neon-green)', cursor: 'pointer', transition: 'all 0.2s', opacity: 0.8 } as React.CSSProperties;
  const svgStyle = { width: 24, height: 24 } as React.CSSProperties;
  const iconLabelStyle = { fontSize: '0.6rem', marginTop: '4px', textTransform: 'uppercase' } as React.CSSProperties;

  const filteredItems = useMemo(
    () => mockItems.filter((item) => filter === 'all' || item.type === filter),
    [filter]
  );

  const selectedItem = filteredItems.find((item) => item.id === selectedItemId) ?? filteredItems[0] ?? null;

  return (
    <div className="screen screen--shop screen--ui-glow" style={{ background: 'var(--color-bg-primary)', overflow: 'hidden' }}>
      <div className="bg-dot-matrix" />
      <div className="bg-vignette" />
      <div className="crt-overlay" />

      <div className="app-container app-container--bloom shop-shell">
        <header className="top-frame shop-header">
          <div className="shop-header__left">
            <div className="frame-label neon-text shop-header__path">SYS_TERMINAL: //ROOT/MENU/SHOP</div>
            <button className="back-btn menu-btn menu-btn-amber shop-back-btn" onClick={goBack}>
              ESC ABORT
            </button>
          </div>

          <div className="sys-icons shop-header__icons">
            <button className="icon-btn" style={iconBtnStyle}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Account</span>
            </button>
            <button className="icon-btn" style={iconBtnStyle} onClick={() => navigate('settings')}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Settings</span>
            </button>
            <button className="icon-btn" style={iconBtnStyle} onClick={goBack}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" style={svgStyle}>
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                <line x1="12" y1="2" x2="12" y2="12" />
              </svg>
              <span className="icon-label" style={iconLabelStyle}>Exit</span>
            </button>
          </div>
        </header>

        <main className="shop-layout">
          <aside className="shop-sidebar glow-box bracket-box">
            <section className="shop-hero glow-box bracket-box">
              <div className="shop-header__title">TACTICAL EXCHANGE</div>
              <div className="shop-header__subtitle">CURATED SKINS / SCRIPT PACKS / LOCAL MARKET FEED</div>
              <div className="shop-header__ticker shop-header__ticker--inline">
                {statRows.map(([label, value]) => (
                  <div key={label} className="shop-header__ticker-row">
                    <span>{label}</span>
                    <span>{value}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="shop-balance">
              <div className="shop-balance__label">CREDIT BUFFER</div>
              <div className="shop-balance__value">2,450 CC</div>
              <div className="shop-balance__meta">PREMIUM RELAY / OPEN MARKET</div>
            </section>

            <section className="shop-console">
              <div className="shop-console__title">EXCHANGE GATE</div>
              <button
                className={`shop-console__tab ${tab === 'buy' ? 'shop-console__tab--active-cyan' : ''}`}
                onClick={() => setTab('buy')}
              >
                PURCHASE ASSETS
              </button>
              <button
                className={`shop-console__tab ${tab === 'sell' ? 'shop-console__tab--active-violet' : ''}`}
                onClick={() => setTab('sell')}
              >
                LIST INVENTORY
              </button>
            </section>

            <section className="shop-console shop-console--filters">
              <div className="shop-console__title">CATALOG FILTER</div>
              {(['all', 'skin', 'bullet'] as const).map((entry) => (
                <button
                  key={entry}
                  className={`shop-console__filter ${filter === entry ? 'shop-console__filter--active' : ''}`}
                  onClick={() => setFilter(entry)}
                >
                  {entry === 'all' ? 'ALL' : entry === 'skin' ? 'SKINS' : 'SCRIPTS'}
                </button>
              ))}
            </section>
          </aside>

          <section className="shop-main">
            <section className="shop-detail glow-box bracket-box">
              <div className="shop-detail__head">
                <div>
                  <div className="shop-detail__eyebrow">SELECTED SIGNAL</div>
                  <div className="shop-detail__name">{selectedItem?.name ?? 'NO ITEM SELECTED'}</div>
                </div>
                {selectedItem && (
                  <div className={`shop-detail__badge ${selectedItem.type === 'skin' ? 'shop-detail__badge--violet' : 'shop-detail__badge--cyan'}`}>
                    {selectedItem.type === 'skin' ? 'SKIN SHELL' : 'BULLET SCRIPT'}
                  </div>
                )}
              </div>

              <div className="shop-detail__grid">
                <div className="shop-detail__preview">
                  <div className="shop-detail__preview-core" />
                  <div className="shop-detail__preview-ring" />
                  <div className="shop-detail__preview-scan" />
                  <div className="shop-detail__preview-bars">
                    {(selectedItem?.pulse ?? [0, 0, 0]).map((value, index) => (
                      <span key={index} style={{ height: `${value}%` }} />
                    ))}
                  </div>
                </div>
                <div className="shop-detail__specs">
                  <div className="shop-detail__spec"><span>TIER</span><strong>{selectedItem?.tier ?? '-'}</strong></div>
                  <div className="shop-detail__spec"><span>RISK</span><strong>{selectedItem?.risk ?? '-'}</strong></div>
                  <div className="shop-detail__spec"><span>PRICE</span><strong>{selectedItem ? `${selectedItem.price} CC` : '-'}</strong></div>
                  <div className="shop-detail__spec"><span>SIGNATURE</span><strong>{selectedItem?.signature ?? '-'}</strong></div>
                </div>
              </div>

              <div className="shop-detail__description">
                {selectedItem?.description ?? 'SELECT ANY ASSET FROM THE BOARD TO SEE ITS BROKER NOTES.'}
              </div>

              <div className="shop-detail__actions">
                <button className={`neon-btn ${selectedItem?.type === 'skin' ? 'neon-btn--violet' : 'neon-btn--cyan'}`}>
                  LOCK PURCHASE
                </button>
                <button className="neon-btn neon-btn--amber">INSPECT PAYLOAD</button>
              </div>
            </section>

            {tab === 'buy' ? (
              <section className="shop-catalog glow-box bracket-box orange-brackets">
                <div className="shop-catalog__header">
                  <h3 className="section-title pixel-text text-orange">[ LIVE AUCTION BOARD ]</h3>
                  <div className="shop-catalog__meta">{filteredItems.length} ITEMS</div>
                </div>

                <div className="shop-card-grid">
                  {filteredItems.map((item) => {
                    const selected = selectedItem?.id === item.id;
                    const itemClass = item.type === 'skin' ? 'shop-card--skin' : 'shop-card--bullet';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`shop-card ${itemClass} ${selected ? 'shop-card--selected' : ''}`}
                        onClick={() => setSelectedItemId(item.id)}
                      >
                        <div className="shop-card__corner shop-card__corner--tl" />
                        <div className="shop-card__corner shop-card__corner--br" />
                        <div className="shop-card__topline">
                          <span className="shop-card__type">{item.type === 'skin' ? 'VISUAL SHELL' : 'SCRIPT PACK'}</span>
                          <span className="shop-card__tier">TIER {item.tier}</span>
                        </div>
                        <div className="shop-card__visual">
                          <div className="shop-card__glyph" />
                          <div className="shop-card__bars">
                            {item.pulse.map((value, index) => (
                              <span key={index} style={{ height: `${value}%` }} />
                            ))}
                          </div>
                        </div>
                        <div className="shop-card__name">{item.name}</div>
                        <div className="shop-card__region">{item.signature}</div>
                        <div className="shop-card__footer">
                          <span className="shop-card__price">{item.price} CC</span>
                          <span className="shop-card__risk">{item.risk}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : (
              <section className="shop-upload glow-box bracket-box">
                <div className="shop-upload__icon">UPLOAD</div>
                <div className="shop-upload__title">LISTING CHANNEL OFFLINE</div>
                <div className="shop-upload__copy">
                  SELL-SIDE BROKER ACCESS IS STILL LOCKED. ONCE THE GLOBAL MARKET LINK OPENS, THIS PANEL WILL ACCEPT
                  LOCAL SCRIPT PACKAGES AND SKIN PROFILES FOR AUCTION DEPLOYMENT.
                </div>
                <div className="shop-upload__queue">
                  <div className="shop-upload__queue-row"><span>PENDING LISTINGS</span><strong>00</strong></div>
                  <div className="shop-upload__queue-row"><span>RELAY STATUS</span><strong>BOOTSTRAP</strong></div>
                  <div className="shop-upload__queue-row"><span>SELLER AUTH</span><strong>LOCKED</strong></div>
                </div>
                <button className="neon-btn neon-btn--violet" disabled>
                  INITIALIZING RELAY
                </button>
              </section>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};

export default ShopScreen;
