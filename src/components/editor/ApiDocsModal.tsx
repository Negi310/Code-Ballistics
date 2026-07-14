import React, { useEffect, useRef, useState } from 'react';
import { getCharacterApiGroups } from '../../data/characters';

interface ApiDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
  allowedAPIs: string[];
  characterName?: string;
}

const API_DOCS: Record<string, { desc: string; args: string; ret: string; example: string }> = {
  Math: {
    desc: 'JavaScript 標準の Math オブジェクトです。定数や追加の数学関数を参照できます。',
    args: 'none',
    ret: 'Math Object',
    example: 'var pi = Math.PI;',
  },
  setVelocity: {
    desc: '弾の X / Y 方向の速度を設定します。',
    args: '(vx: number, vy: number)',
    ret: 'void',
    example: 'setVelocity(0, -10);',
  },
  emitBullet: {
    desc: '現在の弾から子弾を追加発射します。親弾の初回フレームだけ使え、子弾はさらに分裂しません。',
    args: '(vx: number, vy: number, variant?: number, damage?: number)',
    ret: 'void',
    example: 'emitBullet(-4, -8, 1);\nemitBullet(4, -8, 2);',
  },
  deployTurret: {
    desc: '一定時間その場に残り、指定間隔で弾を撃つ据え置きタレットを設置します。',
    args: '(interval: number, duration: number, shotVx: number, shotVy: number, variant?: number, damage?: number)',
    ret: 'void',
    example: 'deployTurret(18, 120, 0, -8, 1, 14);',
  },
  getEnemyX: {
    desc: '敵機の現在の X 座標を返します。',
    args: 'none',
    ret: 'number',
    example: 'var ex = getEnemyX();',
  },
  getEnemyY: {
    desc: '敵機の現在の Y 座標を返します。',
    args: 'none',
    ret: 'number',
    example: 'var ey = getEnemyY();',
  },
  getX: {
    desc: '自弾の現在の X 座標を返します。',
    args: 'none',
    ret: 'number',
    example: 'var x = getX();',
  },
  getY: {
    desc: '自弾の現在の Y 座標を返します。',
    args: 'none',
    ret: 'number',
    example: 'var y = getY();',
  },
  getTime: {
    desc: '発射されてからのフレーム数を返します。',
    args: 'none',
    ret: 'number',
    example: 'var t = getTime();',
  },
  getVariant: {
    desc: '弾のバリアント番号を返します。emitBullet や deployTurret で分けた弾ごとに挙動を切り替えるときに使います。',
    args: 'none',
    ret: 'number',
    example: 'if (getVariant() === 1) setVelocity(-4, -7);',
  },
  sin: {
    desc: 'サイン値を返します。波打つ弾道に向いています。',
    args: '(radians: number)',
    ret: 'number',
    example: 'var s = sin(getTime() * 0.1);',
  },
  cos: {
    desc: 'コサイン値を返します。',
    args: '(radians: number)',
    ret: 'number',
    example: 'var c = cos(getTime() * 0.1);',
  },
  abs: {
    desc: '絶対値を返します。',
    args: '(value: number)',
    ret: 'number',
    example: 'var a = abs(-5);',
  },
  tan: {
    desc: 'タンジェント値を返します。',
    args: '(radians: number)',
    ret: 'number',
    example: 'var t = tan(1);',
  },
  atan2: {
    desc: '2 点の差分から角度を求めます。追尾方向の計算に使えます。',
    args: '(y: number, x: number)',
    ret: 'number',
    example: 'var angle = atan2(ey - y, ex - x);',
  },
  sqrt: {
    desc: '平方根を返します。距離計算に便利です。',
    args: '(value: number)',
    ret: 'number',
    example: 'var dist = sqrt(dx*dx + dy*dy);',
  },
  random: {
    desc: '0 以上 1 未満の乱数を返します。',
    args: 'none',
    ret: 'number',
    example: 'var r = random();',
  },
  getDamage: {
    desc: '現在の弾ダメージを返します。',
    args: 'none',
    ret: 'number',
    example: 'var d = getDamage();',
  },
  setDamage: {
    desc: '弾ダメージを設定します。Fortress 専用 API です。',
    args: '(damage: number)',
    ret: 'void',
    example: 'setDamage(25);',
  },
};

export const ApiDocsModal: React.FC<ApiDocsModalProps> = ({ isOpen, onClose, allowedAPIs, characterName }) => {
  const methodsScrollRef = useRef<HTMLDivElement>(null);
  const [methodsScroll, setMethodsScroll] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !methodsScrollRef.current) return;
    const scroller = methodsScrollRef.current;
    const syncSlider = () => {
      const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      setMethodsScroll(maxScroll === 0 ? 0 : (scroller.scrollLeft / maxScroll) * 100);
    };
    syncSlider();
    const observer = new ResizeObserver(syncSlider);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [isOpen, allowedAPIs]);

  const handleMethodsSlider = (value: number) => {
    const scroller = methodsScrollRef.current;
    if (!scroller) return;
    const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    scroller.scrollLeft = maxScroll * (value / 100);
    setMethodsScroll(value);
  };

  if (!isOpen) return null;

  const { common, specific } = getCharacterApiGroups(allowedAPIs);
  const groupedApis = [
    { label: 'COMMON', items: common },
    { label: characterName ? `${characterName.toUpperCase()} ONLY` : 'UNIT ONLY', items: specific },
  ].filter((group) => group.items.length > 0);

  return (
    <div
      className="api-docs-shell"
      onClick={onClose}
      role="presentation"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 200,
        background: 'rgba(1, 5, 10, 0.82)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(24px, 4vw, 64px)',
      }}
    >
      <div
        className="panel-right glow-box bracket-box api-docs-frame"
        role="dialog"
        aria-modal="true"
        aria-label="API reference"
        onClick={(event) => event.stopPropagation()}
        style={{
          flex: 'none',
          height: 'min(780px, 100%)',
          display: 'grid',
          gridTemplateRows: 'auto 1fr',
          gap: '14px',
          overflow: 'hidden',
        }}
      >
        <div className="mech-details-section glow-box bracket-box api-docs-overview" style={{ minHeight: 'unset', flexShrink: 0 }}>
          <div className="data-display" style={{ width: '100%' }}>
            <div className="data-header">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="frame-label neon-text" style={{ marginBottom: '0.5rem' }}>SYS_TERMINAL: //ROOT/API_REFERENCE</div>
                <h3 className="mech-name-lrg pixel-text text-green">API REFERENCE</h3>
                <div className="mech-type-tag" style={{ display: 'inline-block' }}>
                  {characterName ? `UNIT: ${characterName}` : 'EDITOR KNOWLEDGE MATRIX'}
                </div>
              </div>
              <button className="menu-btn menu-btn-amber editor-menu-btn" onClick={onClose}>
                CLOSE
              </button>
            </div>
            <p className="mech-desc">
              使える API を「全機体共通」と「機体固有」に分けて整理しています。弾の派生は `emitBullet`、設置物は `deployTurret`、
              分岐制御は `getVariant` が軸です。
            </p>
          </div>
        </div>

        <div className="api-docs-grid" style={{ display: 'grid', gridTemplateRows: 'auto minmax(0, 1fr)', gap: '14px', minHeight: 0 }}>
          <aside className="panel-left glow-box bracket-box api-docs-groups" style={{ minHeight: 0, overflow: 'hidden', padding: '12px 14px' }}>
            <h3 className="panel-title pixel-text text-green" style={{ marginTop: 0 }}>[ AVAILABLE METHODS ]</h3>
            <div
              ref={methodsScrollRef}
              className="api-section api-docs-method-scroll"
              onScroll={(event) => {
                const scroller = event.currentTarget;
                const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
                setMethodsScroll(maxScroll === 0 ? 0 : (scroller.scrollLeft / maxScroll) * 100);
              }}
              style={{ overflowX: 'auto', display: 'flex', gap: '18px', padding: '10px 12px' }}
            >
              {groupedApis.map((group) => (
                <div key={`group-${group.label}`} className="api-docs-group" style={{ minWidth: 'max-content' }}>
                  <div className="pixel-text text-orange" style={{ fontSize: '0.88rem', letterSpacing: '0.12em', marginTop: '4px', marginBottom: '8px' }}>
                    {group.label}
                  </div>
                  <div className="api-list" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', height: 'auto' }}>
                    {group.items.map((api) => (
                      <div key={`${group.label}-${api}`} className="mech-type-tag api-docs-chip">
                        {api}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <label className="api-docs-slider-row">
              <span>METHOD RANGE</span>
              <input
                className="api-docs-scroll-slider"
                type="range"
                min={0}
                max={100}
                step={0.1}
                value={methodsScroll}
                aria-label="Scroll available methods"
                style={{ '--scroll-level': `${methodsScroll}%` } as React.CSSProperties}
                onChange={(event) => handleMethodsSlider(Number(event.target.value))}
              />
              <output>{Math.round(methodsScroll).toString().padStart(3, '0')}%</output>
            </label>
          </aside>

          <section className="loadout-section glow-box bracket-box orange-brackets api-docs-dossiers" style={{ minHeight: 0 }}>
            <div className="loadout-header" style={{ marginBottom: '10px' }}>
              <h3 className="section-title pixel-text text-orange" style={{ fontSize: '1.4rem' }}>[ METHOD DOSSIERS ]</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', minHeight: 0, paddingRight: '4px' }}>
              {groupedApis.map((group) => (
                <React.Fragment key={`docs-${group.label}`}>
                  <div className="pixel-text text-orange" style={{ fontSize: '1rem', letterSpacing: '0.12em' }}>
                    {group.label}
                  </div>
                  {group.items.map((api) => {
                    const doc = API_DOCS[api];
                    if (!doc) return null;

                    return (
                      <article key={`${group.label}-${api}`} className="api-section" style={{ padding: '14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'flex-start', marginBottom: '10px', flexWrap: 'wrap' }}>
                          <div>
                            <div className="pixel-text text-green" style={{ fontSize: '1.3rem', marginBottom: '4px' }}>{api}</div>
                            <div className="pixel-text text-cyan" style={{ fontSize: '0.82rem' }}>{doc.args}</div>
                          </div>
                          <div className="pixel-text text-orange" style={{ fontSize: '0.85rem' }}>RETURNS: {doc.ret}</div>
                        </div>
                        <div style={{ fontSize: '0.94rem', color: 'var(--color-text-secondary)', lineHeight: 1.5, marginBottom: '12px' }}>
                          {doc.desc}
                        </div>
                        <div
                          style={{
                            background: 'rgba(0,0,0,0.42)',
                            borderLeft: '3px solid rgba(101, 247, 255, 0.4)',
                            padding: '12px 14px',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.88rem',
                            color: 'var(--editor-cyan)',
                            whiteSpace: 'pre-wrap',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {doc.example}
                        </div>
                      </article>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
