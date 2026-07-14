import { useMemo, useState } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { BulletPreview } from '../components/editor/BulletPreview';
import { characters } from '../data/characters';
import { CodeEngine } from '../game/CodeEngine';

interface ShopBullet {
  id: string;
  name: string;
  characterId: string;
  characterName: string;
  color: number;
  price: number;
  code: string;
  metrics: {
    cost: number;
    lines: number;
  };
  description: string;
}

const shopBullets: ShopBullet[] = characters.flatMap((character, characterIndex) =>
  character.defaultBullets.map((bullet, bulletIndex) => ({
    id: `${character.id}-${bullet.name.toLowerCase().replace(/\s+/g, '-')}`,
    name: bullet.name.toUpperCase(),
    characterId: character.id,
    characterName: character.name.toUpperCase(),
    color: character.color,
    price: 420 + characterIndex * 180 + bulletIndex * 240,
    code: bullet.code,
    metrics: {
      cost: CodeEngine.parseAndCompile(bullet.code).tokenCount,
      lines: bullet.code.split('\n').filter((line) => line.trim().length > 0).length,
    },
    description: bullet.description,
  }))
);

const statRows = [
  ['EXCHANGE STATE', 'OPEN'],
  ['LATENCY', '08 MS'],
  ['MARKET', 'GLOBAL'],
] as const;

const ShopScreen = () => {
  const { goBack, openSettings } = useNavigation();
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [filter, setFilter] = useState('all');
  const [selectedItemId, setSelectedItemId] = useState<string>(shopBullets[0]?.id ?? '');
  const iconBtnStyle = { display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'none', border: 'none', color: 'var(--neon-green)', cursor: 'pointer', transition: 'all 0.2s', opacity: 0.8 } as React.CSSProperties;
  const svgStyle = { width: 24, height: 24 } as React.CSSProperties;
  const iconLabelStyle = { fontSize: '0.6rem', marginTop: '4px', textTransform: 'uppercase' } as React.CSSProperties;

  const filteredItems = useMemo(
    () => shopBullets.filter((item) => filter === 'all' || item.characterId === filter),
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
            <button className="icon-btn" style={iconBtnStyle} onClick={openSettings} aria-label="Open settings">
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
              <div className="shop-header__subtitle">VERIFIED BULLET SCRIPTS / UNIT-SPECIFIC MARKET FEED</div>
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
              {['all', ...characters.map((character) => character.id)].map((entry) => (
                <button
                  key={entry}
                  className={`shop-console__filter ${filter === entry ? 'shop-console__filter--active' : ''}`}
                  onClick={() => setFilter(entry)}
                >
                  {entry === 'all' ? 'ALL UNITS' : entry.toUpperCase()}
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
                  <div className="shop-detail__badge shop-detail__badge--cyan">
                    {selectedItem.characterName} BULLET
                  </div>
                )}
              </div>

              <div className="shop-detail__grid">
                <div className="shop-detail__preview">
                  {selectedItem && (
                    <BulletPreview
                      key={selectedItem.id}
                      code={selectedItem.code}
                      color={selectedItem.color}
                      style={{ width: 'auto', height: '100%', aspectRatio: '3 / 4', display: 'block' }}
                    />
                  )}
                </div>
                <div className="shop-detail__specs">
                  <div className="shop-detail__spec"><span>UNIT</span><strong>{selectedItem?.characterName ?? '-'}</strong></div>
                  <div className="shop-detail__spec"><span>CODE COST</span><strong>{selectedItem?.metrics.cost ?? '-'}</strong></div>
                  <div className="shop-detail__spec"><span>LINES</span><strong>{selectedItem?.metrics.lines ?? '-'}</strong></div>
                  <div className="shop-detail__spec"><span>PRICE</span><strong>{selectedItem ? `${selectedItem.price} CC` : '-'}</strong></div>
                  <pre className="shop-detail__code">{selectedItem?.code ?? '// NO PAYLOAD'}</pre>
                </div>
              </div>

              <div className="shop-detail__description">
                {selectedItem?.description ?? 'SELECT ANY ASSET FROM THE BOARD TO SEE ITS BROKER NOTES.'}
              </div>

              <div className="shop-detail__actions">
                <button className="neon-btn neon-btn--cyan">
                  PURCHASE / {selectedItem?.price ?? 0} CC
                </button>
                <span className="shop-detail__motion-status">● MOTION PREVIEW / LOOP ACTIVE</span>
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
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`shop-card shop-card--bullet ${selected ? 'shop-card--selected' : ''}`}
                        onClick={() => setSelectedItemId(item.id)}
                      >
                        <div className="shop-card__corner shop-card__corner--tl" />
                        <div className="shop-card__corner shop-card__corner--br" />
                        <div className="shop-card__name">{item.name}</div>
                        <div className="shop-card__metrics">
                          <span>CODE COST <strong>{item.metrics.cost}</strong></span>
                          <span>LINES <strong>{item.metrics.lines}</strong></span>
                        </div>
                        <div className="shop-card__footer">
                          <span className="shop-card__price">{item.price} CC</span>
                          <span className="shop-card__unit">UNIT / {item.characterName}</span>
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
