import React from 'react';

interface ApiDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
  allowedAPIs: string[];
}

const API_DOCS: Record<string, { desc: string, args: string, ret: string, example: string }> = {
  'Math': { desc: '複雑な計算のための標準的なJavaScriptのMathオブジェクトです。', args: 'none', ret: 'Math Object', example: 'var pi = Math.PI;' },
  'setVelocity': { desc: '弾の現在のXとYの速度を設定します。', args: '(vx: number, vy: number)', ret: 'void', example: 'setVelocity(0, -10);' },
  'getEnemyX': { desc: '敵の機体のX座標を取得します。', args: 'none', ret: 'number', example: 'var ex = getEnemyX();' },
  'getEnemyY': { desc: '敵の機体のY座標を取得します。', args: 'none', ret: 'number', example: 'var ey = getEnemyY();' },
  'getX': { desc: 'この弾の現在のX座標を取得します。', args: 'none', ret: 'number', example: 'var x = getX();' },
  'getY': { desc: 'この弾の現在のY座標を取得します。', args: 'none', ret: 'number', example: 'var y = getY();' },
  'getTime': { desc: 'この弾が発射されてからの経過フレーム数を取得します。', args: 'none', ret: 'number', example: 'var t = getTime();' },
  'sin': { desc: '数値のサイン（正弦）を計算します。', args: '(radians: number)', ret: 'number', example: 'var s = sin(getTime() * 0.1);' },
  'cos': { desc: '数値のコサイン（余弦）を計算します。', args: '(radians: number)', ret: 'number', example: 'var c = cos(getTime() * 0.1);' },
  'abs': { desc: '数値の絶対値を計算します。', args: '(value: number)', ret: 'number', example: 'var a = abs(-5);' },
  'tan': { desc: '数値のタンジェント（正接）を計算します。', args: '(radians: number)', ret: 'number', example: 'var t = tan(1);' },
  'atan2': { desc: 'X軸から指定された座標(y, x)への角度（ラジアン）を計算します。', args: '(y: number, x: number)', ret: 'number', example: 'var angle = atan2(ey - y, ex - x);' },
  'sqrt': { desc: '数値の平方根を計算します。', args: '(value: number)', ret: 'number', example: 'var dist = sqrt(dx*dx + dy*dy);' },
  'random': { desc: '0から1の間のランダムな数値を生成します。', args: 'none', ret: 'number', example: 'var r = random();' },
  'getDamage': { desc: 'この弾の現在のダメージ値を取得します。', args: 'none', ret: 'number', example: 'var d = getDamage();' },
  'setDamage': { desc: 'この弾のダメージ値を設定します（最大100）。', args: '(damage: number)', ret: 'void', example: 'setDamage(25);' },
};

export const ApiDocsModal: React.FC<ApiDocsModalProps> = ({ isOpen, onClose, allowedAPIs }) => {
  if (!isOpen) return null;

  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
      backdropFilter: 'blur(4px)'
    }}>
      <div className="glass-panel" style={{ width: '80%', maxWidth: 800, height: '80%', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: 24, borderBottom: '1px solid rgba(0,229,255,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, color: 'var(--color-accent-cyan)' }}>📖 API REFERENCE</div>
          <button className="neon-btn neon-btn--rose" onClick={onClose}>✕ CLOSE</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {allowedAPIs.map(api => {
            const doc = API_DOCS[api];
            if (!doc) return null;
            return (
              <div key={api} style={{ border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.3)', padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 8 }}>
                  <span style={{ fontSize: 18, color: 'var(--color-accent-emerald)', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>{api}</span>
                  <span style={{ fontSize: 14, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)' }}>{doc.args}</span>
                  <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>→ {doc.ret}</span>
                </div>
                <div style={{ fontSize: 14, color: 'var(--color-text-primary)', marginBottom: 12 }}>{doc.desc}</div>
                <div style={{ background: 'rgba(0,0,0,0.5)', padding: 12, borderLeft: '2px solid var(--color-accent-cyan)', fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  {doc.example}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
