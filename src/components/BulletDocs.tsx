import React, { useState } from 'react';

interface APIItem {
  name: string;
  signature: string;
  description: string;
  example: string;
}

const BulletDocs: React.FC = () => {
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'rules' | 'api' | 'math' | 'examples'>('rules');

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(id);
      setTimeout(() => setCopiedIndex(null), 2000);
    });
  };

  const apiMethods: APIItem[] = [
    {
      name: 'setVelocity',
      signature: 'setVelocity(vx: number, vy: number): void',
      description: '弾のX方向とY方向の速度を設定します。最大速度は15に制限され、これを超えると自動的に縮小調整されます。',
      example: 'setVelocity(0, -8);'
    },
    {
      name: 'getX',
      signature: 'getX(): number',
      description: '弾自身の現在のX座標（0 〜 800）を返します。',
      example: 'const currentX = getX();'
    },
    {
      name: 'getY',
      signature: 'getY(): number',
      description: '弾自身の現在のY座標（0 〜 1000）を返します。',
      example: 'const currentY = getY();'
    },
    {
      name: 'getEnemyX',
      signature: 'getEnemyX(): number',
      description: '敵宇宙船の現在のX座標を返します。',
      example: 'const targetX = getEnemyX();'
    },
    {
      name: 'getEnemyY',
      signature: 'getEnemyY(): number',
      description: '敵宇宙船の現在のY座標を返します。',
      example: 'const targetY = getEnemyY();'
    },
    {
      name: 'getTime',
      signature: 'getTime(): number',
      description: '弾が発射されてからの経過フレーム数を返します（時間経過の演出に便利です）。',
      example: 'const frames = getTime();'
    },
    {
      name: 'getDamage',
      signature: 'getDamage(): number',
      description: '弾の現在のダメージ量を取得します（デフォルトは10）。',
      example: 'const currentDmg = getDamage();'
    },
    {
      name: 'setDamage',
      signature: 'setDamage(d: number): void',
      description: '弾のダメージ量を設定します。',
      example: 'setDamage(15);'
    }
  ];

  const mathFunctions = [
    { name: 'sin(rad)', desc: 'サイン（正弦）値を返します。角度はラジアン表記です。' },
    { name: 'cos(rad)', desc: 'コサイン（余弦）値を返します。' },
    { name: 'tan(rad)', desc: 'タンジェント（正接）値を返します。' },
    { name: 'atan2(y, x)', desc: 'X軸と点(x,y)との間の角度（ラジアン）を返します。ホーミング弾の実装に必須です。' },
    { name: 'abs(x)', desc: '絶対値を返します。' },
    { name: 'sqrt(x)', desc: '平方根を返します。' },
    { name: 'min(a, b)', desc: '2つの値のうち小さい方を返します。' },
    { name: 'max(a, b)', desc: '2つの値のうち大きい方を返します。' },
    { name: 'random()', desc: '0以上1未満のランダムな小数を返します。' }
  ];

  const codeExamples = [
    {
      title: '1. ベーシック直進弾',
      desc: 'シンプルに上方向（-y方向）へ直進する最も基本的な弾道です。',
      code: '// 速度をX方向0、Y方向-5（上方向）に設定\nsetVelocity(0, -5);'
    },
    {
      title: '2. サイン波（ウェーブ）弾',
      desc: '時間経過を利用し、X座標を左右にサイン波で振動させながら上昇する弾道です。',
      code: '// 経過フレームを取得\nconst t = getTime();\n// 左右に揺れながら上昇する速度を設定\nsetVelocity(sin(t * 0.1) * 4, -4);'
    },
    {
      title: '3. ホーミング（追尾）弾',
      desc: '敵宇宙船の現在座標を追跡し、常に敵の方向へと自動操舵する高度な弾道です。',
      code: '// 敵と自分の位置の差を計算\nconst dx = getEnemyX() - getX();\nconst dy = getEnemyY() - getY();\n// 敵への角度を算出\nconst angle = atan2(dy, dx);\n// 角度から速度ベクトル（速度5）に変換して設定\nsetVelocity(cos(angle) * 5, sin(angle) * 5);'
    }
  ];

  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      color: 'var(--color-text-primary)',
      fontFamily: 'var(--font-body)',
      fontSize: '13px',
      overflow: 'hidden'
    }}>
      {/* Sub tabs */}
      <div style={{
        display: 'flex',
        gap: '4px',
        background: 'rgba(10, 11, 30, 0.4)',
        padding: '3px',
        borderRadius: '8px',
        border: '1px solid var(--color-border)',
        marginBottom: '12px'
      }}>
        {(['rules', 'api', 'math', 'examples'] as const).map((sec) => (
          <button
            key={sec}
            onClick={() => setActiveSection(sec)}
            style={{
              flex: 1,
              padding: '6px 4px',
              border: 'none',
              borderRadius: '6px',
              background: activeSection === sec ? 'var(--color-bg-card)' : 'transparent',
              color: activeSection === sec ? 'var(--color-accent-cyan)' : 'var(--color-text-secondary)',
              fontSize: '10px',
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              letterSpacing: '1px',
              textTransform: 'uppercase',
              cursor: 'pointer',
              boxShadow: activeSection === sec ? '0 0 8px var(--color-glow-cyan)' : 'none',
              transition: 'all var(--transition-normal)'
            }}
          >
            {sec === 'rules' && 'Rules'}
            {sec === 'api' && 'APIs'}
            {sec === 'math' && 'Math'}
            {sec === 'examples' && 'Presets'}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="custom-scrollbar" style={{
        flex: 1,
        overflowY: 'auto',
        paddingRight: '4px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {activeSection === 'rules' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Intro */}
            <div className="card" style={{ padding: '16px', background: 'rgba(15, 17, 40, 0.4)' }}>
              <h4 style={{ fontFamily: 'var(--font-display)', color: 'var(--color-accent-cyan)', marginBottom: '8px', fontSize: '14px', letterSpacing: '1px' }}>
                弾道プログラムへようこそ
              </h4>
              <p style={{ color: 'var(--color-text-secondary)', lineHeight: '1.6' }}>
                ここでは JavaScript を用いて弾の動きをリアルタイムに制御できます。<br />
                発射された弾は、毎フレームこのスクリプトに記述された内容に従って動きます。
              </p>
            </div>

            {/* Prohibition Rules */}
            <div className="card" style={{ padding: '16px', background: 'rgba(244, 63, 94, 0.05)', borderColor: 'rgba(244, 63, 94, 0.3)' }}>
              <h4 style={{ fontFamily: 'var(--font-display)', color: 'var(--color-accent-rose)', marginBottom: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                ⚠️ スクリプトの制限事項 (重要)
              </h4>
              <ul style={{ color: 'var(--color-text-secondary)', paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '8px', lineHeight: '1.5' }}>
                <li>
                  <strong style={{ color: 'var(--color-text-primary)' }}>ループ処理の禁止:</strong> 無限ループによるブラウザのフリーズを防ぐため、<code style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-accent-rose)', background: 'rgba(244, 63, 94, 0.1)', padding: '1px 4px', borderRadius: '3px' }}>for</code>, <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-accent-rose)', background: 'rgba(244, 63, 94, 0.1)', padding: '1px 4px', borderRadius: '3px' }}>while</code>, <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-accent-rose)', background: 'rgba(244, 63, 94, 0.1)', padding: '1px 4px', borderRadius: '3px' }}>do-while</code> などのループは禁止されています。
                </li>
                <li>
                  <strong style={{ color: 'var(--color-text-primary)' }}>危険な関数の禁止:</strong> セキュリティ保護のため、<code style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-accent-rose)', background: 'rgba(244, 63, 94, 0.1)', padding: '1px 4px', borderRadius: '3px' }}>eval</code>, <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-accent-rose)', background: 'rgba(244, 63, 94, 0.1)', padding: '1px 4px', borderRadius: '3px' }}>setTimeout</code>, <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-accent-rose)', background: 'rgba(244, 63, 94, 0.1)', padding: '1px 4px', borderRadius: '3px' }}>setInterval</code> 等の非同期・任意実行関数は使用できません。
                </li>
                <li>
                  <strong style={{ color: 'var(--color-text-primary)' }}>プロパティ制限:</strong> オブジェクトメタデータへのアクセス（<code style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-primary)' }}>__proto__</code>, <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-primary)' }}>constructor</code>, <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-primary)' }}>prototype</code>）は禁止されています。
                </li>
              </ul>
            </div>

            {/* Global Context Details */}
            <div className="card" style={{ padding: '16px', background: 'rgba(15, 17, 40, 0.4)' }}>
              <h4 style={{ fontFamily: 'var(--font-display)', color: 'var(--color-accent-emerald)', marginBottom: '8px', fontSize: '13px' }}>
                💡 記述のヒント
              </h4>
              <p style={{ color: 'var(--color-text-secondary)', lineHeight: '1.6', marginBottom: '8px' }}>
                このエディタ内では、すべてのAPIメソッドや `Math` 内の関数を、<strong style={{ color: 'var(--color-text-primary)' }}>接頭辞なしで直接</strong>呼び出すことができます。
              </p>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '8px', borderRadius: '6px', border: '1px solid var(--color-border)' }}>
                <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-accent-cyan)', margin: 0 }}>
                  {`// これだけで動作します！
const t = getTime();
const vx = sin(t * 0.1) * 3;
setVelocity(vx, -5);`}
                </pre>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'api' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {apiMethods.map((api, idx) => (
              <div key={idx} className="card" style={{
                padding: '12px 14px',
                background: 'rgba(15, 17, 40, 0.4)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                transition: 'all 0.2s ease',
                borderLeft: '2px solid var(--color-accent-cyan)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-accent-cyan)', fontSize: '12px' }}>
                    {api.name}
                  </span>
                  <button
                    onClick={() => handleCopy(api.example, `api-${idx}`)}
                    style={{
                      padding: '2px 8px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '4px',
                      color: copiedIndex === `api-${idx}` ? 'var(--color-accent-emerald)' : 'var(--color-text-secondary)',
                      fontSize: '9px',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    {copiedIndex === `api-${idx}` ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <div style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  background: 'rgba(0,0,0,0.2)',
                  padding: '4px 6px',
                  borderRadius: '4px',
                  color: 'var(--color-text-primary)'
                }}>
                  {api.signature}
                </div>
                <div style={{ color: 'var(--color-text-secondary)', lineHeight: '1.4', fontSize: '11px' }}>
                  {api.description}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeSection === 'math' && (
          <div className="card" style={{ padding: '16px', background: 'rgba(15, 17, 40, 0.4)' }}>
            <h4 style={{ fontFamily: 'var(--font-display)', color: 'var(--color-accent-emerald)', marginBottom: '10px', fontSize: '13px' }}>
              Math 関数一覧
            </h4>
            <p style={{ color: 'var(--color-text-secondary)', marginBottom: '12px', lineHeight: '1.5' }}>
              JavaScriptの `Math.` オブジェクト配下の関数が、グローバル関数のように直接呼び出せます。
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {mathFunctions.map((fn, idx) => (
                <div key={idx} style={{
                  padding: '6px 8px',
                  background: 'rgba(0,0,0,0.15)',
                  borderRadius: '4px',
                  border: '1px solid rgba(255,255,255,0.02)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px'
                }}>
                  <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-accent-cyan)', fontWeight: 600, fontSize: '11px' }}>
                    {fn.name}
                  </div>
                  <div style={{ color: 'var(--color-text-secondary)', fontSize: '10px' }}>
                    {fn.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === 'examples' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {codeExamples.map((ex, idx) => (
              <div key={idx} className="card" style={{
                padding: '14px',
                background: 'rgba(15, 17, 40, 0.4)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div>
                  <h4 style={{ fontFamily: 'var(--font-display)', color: 'var(--color-accent-emerald)', fontSize: '12px', marginBottom: '4px' }}>
                    {ex.title}
                  </h4>
                  <p style={{ color: 'var(--color-text-secondary)', fontSize: '11px', lineHeight: '1.4' }}>
                    {ex.desc}
                  </p>
                </div>
                
                <div style={{ position: 'relative', background: 'rgba(0,0,0,0.3)', borderRadius: '6px', border: '1px solid var(--color-border)', overflow: 'hidden' }}>
                  <pre style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    color: '#e8eaf6',
                    padding: '8px 36px 8px 8px',
                    margin: 0,
                    overflowX: 'auto',
                    whiteSpace: 'pre'
                  }}>
                    {ex.code}
                  </pre>
                  <button
                    onClick={() => handleCopy(ex.code, `ex-${idx}`)}
                    style={{
                      position: 'absolute',
                      top: '6px',
                      right: '6px',
                      padding: '4px 8px',
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '4px',
                      color: copiedIndex === `ex-${idx}` ? 'var(--color-accent-emerald)' : 'var(--color-text-secondary)',
                      fontSize: '9px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      backdropFilter: 'blur(4px)'
                    }}
                  >
                    {copiedIndex === `ex-${idx}` ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BulletDocs;
