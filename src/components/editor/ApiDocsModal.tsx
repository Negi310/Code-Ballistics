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
    >
      <div
        className="glow-box bracket-box api-docs-frame"
        role="dialog"
        aria-modal="true"
        aria-label="API reference"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="api-docs-header glow-box bracket-box">
          <div className="api-docs-header__copy">
            <div className="frame-label neon-text">SYS_TERMINAL: //ROOT/EDITOR/API_REFERENCE</div>
            <div className="api-docs-header__title-row">
              <h2>API REFERENCE</h2>
              <div className="api-docs-unit-tag">
                  {characterName ? `UNIT: ${characterName}` : 'EDITOR KNOWLEDGE MATRIX'}
              </div>
            </div>
            <p>
              使える API を「全機体共通」と「機体固有」に分けて整理しています。弾の派生は `emitBullet`、設置物は `deployTurret`、
              分岐制御は `getVariant` が軸です。
            </p>
          </div>
          <button className="menu-btn menu-btn-amber editor-menu-btn api-docs-close" onClick={onClose}>CLOSE</button>
        </header>

        <div className="api-docs-grid">
          <aside className="glow-box bracket-box api-docs-groups">
            <div className="api-docs-section-heading">
              <h3>[ AVAILABLE METHODS ]</h3>
              <span>DRAG RAIL / SHIFT + WHEEL</span>
            </div>
            <div
              ref={methodsScrollRef}
              className="api-section api-docs-method-scroll"
              onScroll={(event) => {
                const scroller = event.currentTarget;
                const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
                setMethodsScroll(maxScroll === 0 ? 0 : (scroller.scrollLeft / maxScroll) * 100);
              }}
            >
              {groupedApis.map((group) => (
                <div key={`group-${group.label}`} className={`api-docs-group ${group.label === 'COMMON' ? 'api-docs-group--common' : 'api-docs-group--unit'}`}>
                  <div className="api-docs-group__label">
                    {group.label}
                  </div>
                  <div className="api-docs-chip-list">
                    {group.items.map((api) => (
                      <div key={`${group.label}-${api}`} className="api-docs-chip">
                        {api}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <label className="api-docs-slider-row">
              <span>◀ START</span>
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
              <span>END ▶</span>
            </label>
          </aside>

          <section className="glow-box bracket-box orange-brackets api-docs-dossiers">
            <div className="api-docs-section-heading api-docs-section-heading--dossiers">
              <h3>[ METHOD DOSSIERS ]</h3>
              <span>ARGUMENT / RETURN / SAMPLE</span>
            </div>
            <div className="api-docs-dossier-list">
              {groupedApis.map((group) => (
                <React.Fragment key={`docs-${group.label}`}>
                  <div className={`api-docs-dossier-group ${group.label === 'COMMON' ? 'api-docs-dossier-group--common' : 'api-docs-dossier-group--unit'}`}>
                    {group.label}
                  </div>
                  {group.items.map((api) => {
                    const doc = API_DOCS[api];
                    if (!doc) return null;

                    return (
                      <article key={`${group.label}-${api}`} className="api-docs-dossier">
                        <div className="api-docs-dossier__head">
                          <div>
                            <div className="api-docs-dossier__name">{api}</div>
                            <div className="api-docs-dossier__args">{doc.args}</div>
                          </div>
                          <div className="api-docs-dossier__return">RETURNS: {doc.ret}</div>
                        </div>
                        <div className="api-docs-dossier__description">
                          {doc.desc}
                        </div>
                        <div className="api-docs-dossier__example">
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
