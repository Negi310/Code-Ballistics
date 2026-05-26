import React from 'react';

interface ApiDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
  allowedAPIs: string[];
}

const API_DOCS: Record<string, { desc: string; args: string; ret: string; example: string }> = {
  Math: { desc: '複雑な計算のための標準的なJavaScriptのMathオブジェクトです。', args: 'none', ret: 'Math Object', example: 'var pi = Math.PI;' },
  setVelocity: { desc: '弾の現在のXとYの速度を設定します。', args: '(vx: number, vy: number)', ret: 'void', example: 'setVelocity(0, -10);' },
  getEnemyX: { desc: '敵の機体のX座標を取得します。', args: 'none', ret: 'number', example: 'var ex = getEnemyX();' },
  getEnemyY: { desc: '敵の機体のY座標を取得します。', args: 'none', ret: 'number', example: 'var ey = getEnemyY();' },
  getX: { desc: 'この弾の現在のX座標を取得します。', args: 'none', ret: 'number', example: 'var x = getX();' },
  getY: { desc: 'この弾の現在のY座標を取得します。', args: 'none', ret: 'number', example: 'var y = getY();' },
  getTime: { desc: 'この弾が発射されてからの経過フレーム数を取得します。', args: 'none', ret: 'number', example: 'var t = getTime();' },
  sin: { desc: '数値のサイン（正弦）を計算します。', args: '(radians: number)', ret: 'number', example: 'var s = sin(getTime() * 0.1);' },
  cos: { desc: '数値のコサイン（余弦）を計算します。', args: '(radians: number)', ret: 'number', example: 'var c = cos(getTime() * 0.1);' },
  abs: { desc: '数値の絶対値を計算します。', args: '(value: number)', ret: 'number', example: 'var a = abs(-5);' },
  tan: { desc: '数値のタンジェント（正接）を計算します。', args: '(radians: number)', ret: 'number', example: 'var t = tan(1);' },
  atan2: { desc: 'X軸から指定された座標(y, x)への角度（ラジアン）を計算します。', args: '(y: number, x: number)', ret: 'number', example: 'var angle = atan2(ey - y, ex - x);' },
  sqrt: { desc: '数値の平方根を計算します。', args: '(value: number)', ret: 'number', example: 'var dist = sqrt(dx*dx + dy*dy);' },
  random: { desc: '0から1の間のランダムな数値を生成します。', args: 'none', ret: 'number', example: 'var r = random();' },
  getDamage: { desc: 'この弾の現在のダメージ値を取得します。', args: 'none', ret: 'number', example: 'var d = getDamage();' },
  setDamage: { desc: 'この弾のダメージ値を設定します（最大100）。', args: '(damage: number)', ret: 'void', example: 'setDamage(25);' },
};

export const ApiDocsModal: React.FC<ApiDocsModalProps> = ({ isOpen, onClose, allowedAPIs }) => {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 200,
        background: 'rgba(1, 5, 10, 0.82)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'stretch',
        justifyContent: 'center',
        padding: '22px',
      }}
    >
      <div
        className="panel-right glow-box bracket-box"
        style={{
          width: 'min(1120px, 100%)',
          height: '100%',
          maxHeight: '100%',
          display: 'grid',
          gridTemplateRows: 'auto 1fr',
          gap: '14px',
          overflow: 'hidden',
        }}
      >
        <div className="mech-details-section glow-box bracket-box" style={{ minHeight: 'unset', flexShrink: 0 }}>
          <div className="visual-display" style={{ flexBasis: '220px' }}>
            <div className="mech-viewport bracket-box">
              <div className="hud-overlay hud-tl hud-overlay--compact">REFERENCE NODE<br />LINKED</div>
              <div className="pixel-text text-green" style={{ fontSize: '3.2rem', letterSpacing: '0.08em' }}>
                API
              </div>
              <div className="hud-overlay hud-br hud-overlay--compact" style={{ color: 'var(--orange-neon)' }}>
                [ {allowedAPIs.length} METHODS ]
              </div>
            </div>
            <button className="menu-btn menu-btn-amber editor-menu-btn editor-menu-btn--block" onClick={onClose}>
              CLOSE
            </button>
          </div>

          <div className="data-display">
            <div className="data-header">
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 className="mech-name-lrg pixel-text text-green">API REFERENCE</h3>
                <div className="mech-type-tag" style={{ display: 'inline-block' }}>EDITOR KNOWLEDGE MATRIX</div>
              </div>
              <div className="pixel-text text-orange" style={{ fontSize: '1rem', whiteSpace: 'nowrap' }}>[ LIVE DOCS ]</div>
            </div>
            <p className="mech-desc">
              利用可能な API を、引数・返却値・実行例つきで参照します。Script Editor の現在選択中機体に許可されたメソッドだけを表示します。
            </p>
            <div className="api-section">
              <h4 className="api-title" style={{ marginBottom: '10px' }}>[ AVAILABLE SYMBOLS ]</h4>
              <ul className="api-list" style={{ flexWrap: 'wrap', height: 'auto', rowGap: '6px' }}>
                {allowedAPIs.map((api) => (
                  <li key={api}>{api}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '14px', minHeight: 0 }}>
          <aside className="panel-left glow-box bracket-box" style={{ minHeight: 0, overflow: 'hidden' }}>
            <h3 className="panel-title pixel-text text-green" style={{ marginTop: 0 }}>[ INDEX ]</h3>
            <div className="api-section" style={{ height: 'calc(100% - 54px)', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {allowedAPIs.map((api) => (
                <div key={api} className="slot-row" style={{ minHeight: '70px' }}>
                  <div className="slot-num-area" style={{ width: '36px' }}>
                    <span className="slot-num" style={{ fontSize: '0.95rem' }}>{api.slice(0, 2).toUpperCase()}</span>
                  </div>
                  <div className="slot-info-area" style={{ padding: '8px 10px' }}>
                    <span className="slot-tag pixel-text tag-preset">API</span>
                    <h4 className="slot-name" style={{ fontSize: '0.98rem' }}>{api}</h4>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <section className="loadout-section glow-box bracket-box orange-brackets" style={{ minHeight: 0 }}>
            <div className="loadout-header" style={{ marginBottom: '10px' }}>
              <h3 className="section-title pixel-text text-orange" style={{ fontSize: '1.4rem' }}>[ METHOD DOSSIERS ]</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', minHeight: 0, paddingRight: '4px' }}>
              {allowedAPIs.map((api) => {
                const doc = API_DOCS[api];
                if (!doc) return null;

                return (
                  <article key={api} className="api-section" style={{ padding: '14px' }}>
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
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
