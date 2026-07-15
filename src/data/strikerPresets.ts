import type { BulletPreset } from './bulletPresetTypes';

const preset = (name: string, description: string, code: string): BulletPreset => ({
  name,
  description,
  code: code.trim(),
});

export const STRIKER_PRESETS: BulletPreset[] = [
  preset('Straight', '高速の直進弾', `
setVelocity(0, -10);
  `),
  preset('Twin', '左右へ2発の子弾を展開する弾', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) {
  emitBullet(-4, -8, 1, 10);
  emitBullet(4, -8, 2, 10);
}
if (variant === 0) setVelocity(0, -7);
if (variant === 1) setVelocity(-4, -8);
if (variant === 2) setVelocity(4, -8);
  `),
  preset('Homing', '敵のX座標へ緩やかに寄る追尾弾', `
var dx = getEnemyX() - getX();
setVelocity(dx * 0.035, -5.5);
  `),
  preset('Accelerator', '時間とともに最高速へ到達する加速弾', `
var t = getTime();
var speed = Math.min(14, 4 + t * 0.12);
setVelocity(0, -speed);
  `),
  preset('Brake Shot', '前半は高速、後半は低速で滞空する弾', `
var t = getTime();
var speed = t < 28 ? 12 : 2.5;
setVelocity(0, -speed);
  `),
  preset('Heavy Lance', '高ダメージの低速直進弾', `
setDamage(28);
setVelocity(0, -4);
  `),
  preset('Damage Ramp', '飛翔時間に応じて威力が上昇する弾', `
var nextDamage = Math.min(42, getDamage() + 0.08);
setDamage(nextDamage);
setVelocity(0, -5);
  `),
  preset('Wave', '横方向へ滑らかに波打つ弾', `
var t = getTime();
setVelocity(sin(t * 0.09) * 5, -6);
  `),
  preset('Cosine Drift', 'コサイン周期で大きく横移動する弾', `
var t = getTime();
setVelocity(cos(t * 0.055) * 4.5, -5.5);
  `),
  preset('Figure Eight', '8の字を描く複合周期弾', `
var t = getTime();
var vx = sin(t * 0.075) * 5;
var vy = cos(t * 0.15) * 1.8 - 5;
setVelocity(vx, vy);
  `),
  preset('Zigzag', '一定間隔で左右を切り替える弾', `
var t = getTime();
var vx = t % 24 < 12 ? 5 : -5;
setVelocity(vx, -6);
  `),
  preset('Tangent Weave', 'タンジェントを抑制して鋭く蛇行する弾', `
var t = getTime();
var curve = tan(sin(t * 0.045) * 0.72);
setVelocity(curve * 3.4, -5.5);
  `),
  preset('Orbit Drop', '円運動を混ぜながら敵方向へ進む弾', `
var t = getTime();
var vx = cos(t * 0.08) * 4.5;
var vy = sin(t * 0.08) * 1.6 - 5;
setVelocity(vx, vy);
  `),
  preset('Pi Corkscrew', 'Math.PI基準の位相で螺旋を描く弾', `
var t = getTime();
var angle = t * Math.PI / 30;
setVelocity(cos(angle) * 4, sin(angle) * 2 - 5);
  `),
  preset('Triple Fan', '中央と左右へ3方向に広がる扇状弾', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) {
  emitBullet(-5, -7, 1, 9);
  emitBullet(0, -9, 2, 12);
  emitBullet(5, -7, 3, 9);
}
if (variant === 0) setVelocity(0, -3);
if (variant === 1) setVelocity(-5, -7);
if (variant === 2) setVelocity(0, -9);
if (variant === 3) setVelocity(5, -7);
  `),
  preset('Diamond Burst', '上下左右へ展開して菱形を作る4分裂弾', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) {
  emitBullet(-5, -6, 1, 8);
  emitBullet(5, -6, 2, 8);
  emitBullet(-2, -10, 3, 10);
  emitBullet(2, -10, 4, 10);
}
if (variant === 0) setVelocity(0, -4);
if (variant === 1) setVelocity(-5, -6);
if (variant === 2) setVelocity(5, -6);
if (variant === 3) setVelocity(-2, -10);
if (variant === 4) setVelocity(2, -10);
  `),
  preset('Random Bloom', '発射ごとに異なる散開を作るランダム分裂弾', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) {
  emitBullet(random() * 8 - 4, -7 - random() * 4, 1, 9);
  emitBullet(random() * 8 - 4, -7 - random() * 4, 2, 9);
  emitBullet(random() * 8 - 4, -7 - random() * 4, 3, 9);
}
if (variant === 0) setVelocity(0, -5);
  `),
  preset('Prism Split', '子弾ごとに異なる周期軌道へ分光する弾', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) {
  emitBullet(-2, -7, 1, 10);
  emitBullet(0, -8, 2, 10);
  emitBullet(2, -7, 3, 10);
}
if (variant === 0) setVelocity(0, -4);
if (variant === 1) setVelocity(sin(t * 0.12) * 4 - 2, -6);
if (variant === 2) setVelocity(cos(t * 0.1) * 2, -8);
if (variant === 3) setVelocity(sin(t * 0.12) * 4 + 2, -6);
  `),
  preset('Payload Fork', '左右の子弾へ異なる威力を割り当てる弾', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) {
  emitBullet(-4, -7, 1, 7);
  emitBullet(4, -5, 2, 22);
}
if (variant === 0) setVelocity(0, -6);
if (variant === 1) setVelocity(-4, -7);
if (variant === 2) setVelocity(4, -5);
  `),
  preset('Vector Homing', '敵との角度を計算して直線追尾する弾', `
var dx = getEnemyX() - getX();
var dy = getEnemyY() - getY();
var angle = atan2(dy, dx);
setVelocity(cos(angle) * 7, sin(angle) * 7);
  `),
  preset('Distance Seeker', '距離に応じて追尾速度を制御する弾', `
var dx = getEnemyX() - getX();
var dy = getEnemyY() - getY();
var distance = sqrt(dx * dx + dy * dy);
var scale = distance > 0 ? Math.min(0.08, 7 / distance) : 0;
setVelocity(dx * scale, dy * scale);
  `),
  preset('Sine Seeker', '追尾に波形オフセットを加えた回避困難弾', `
var t = getTime();
var dx = getEnemyX() - getX();
setVelocity(dx * 0.04 + sin(t * 0.1) * 2.5, -5);
  `),
  preset('Snap Aim', '発射直後に照準を合わせ、その後直進する弾', `
var t = getTime();
var dx = getEnemyX() - getX();
var aim = t < 18 ? dx * 0.09 : 0;
setVelocity(aim, -7);
  `),
  preset('Absolute Guard', '横方向の距離が大きい時だけ強く補正する弾', `
var dx = getEnemyX() - getX();
var strength = abs(dx) > 140 ? 0.065 : 0.025;
setVelocity(dx * strength, -5.5);
  `),
  preset('Edge Return', '画面端へ近づくと中央方向へ復帰する弾', `
var t = getTime();
var x = getX();
var vx = sin(t * 0.08) * 5;
if (x < 120) vx = 5;
if (x > 920) vx = -5;
setVelocity(vx, -5);
  `),
  preset('Delayed Turn', '一定時間後に敵方向へ急旋回する弾', `
var t = getTime();
var dx = getEnemyX() - getX();
if (t < 30) setVelocity(4, -5);
if (t >= 30) setVelocity(dx * 0.07, -6);
  `),
  preset('Phase Step', '3段階で進行方向を切り替える弾', `
var phase = getTime() % 60;
if (phase < 20) setVelocity(-4, -6);
if (phase >= 20 && phase < 40) setVelocity(4, -6);
if (phase >= 40) setVelocity(0, -9);
  `),
  preset('Chaos Jitter', '乱数で細かく揺らぎ続ける高速弾', `
var jitter = random() * 3 - 1.5;
setVelocity(jitter, -8);
  `),
  preset('Adaptive Warhead', '敵との距離が近いほど威力が上がる弾', `
var dx = getEnemyX() - getX();
var dy = getEnemyY() - getY();
var distance = sqrt(dx * dx + dy * dy);
var damage = Math.max(8, Math.min(36, 44 - distance * 0.035));
setDamage(damage);
setVelocity(dx * 0.04, -5);
  `),
  preset('Pulse Warhead', 'サイン周期で威力が脈動する弾', `
var t = getTime();
var damage = 18 + sin(t * 0.08) * 10;
setDamage(damage);
setVelocity(0, -5.5);
  `),
  preset('Sentry Node', 'その場へ残り、一定間隔で直進弾を撃つタレット', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) deployTurret(18, 150, 0, -8, 1, 12);
if (variant === 0) setVelocity(0, -1.5);
if (variant === 1) setVelocity(0, -8);
  `),
  preset('Crossfire Node', '斜め方向へ連射する設置タレット', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) deployTurret(14, 140, 4, -7, 1, 9);
if (variant === 0) setVelocity(-2, -1);
if (variant === 1) setVelocity(4, -7);
  `),
  preset('Tracking Node', 'タレット弾が敵のX座標を追尾する設置弾', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) deployTurret(20, 180, 0, -6, 1, 11);
if (variant === 0) setVelocity(0, -1);
if (variant === 1) {
  var dx = getEnemyX() - getX();
  setVelocity(dx * 0.055, -6);
}
  `),
  preset('Wave Node', 'タレットから波形弾を連続射出する設置弾', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) deployTurret(16, 160, 0, -7, 2, 10);
if (variant === 0) setVelocity(0, -1.2);
if (variant === 2) setVelocity(sin(t * 0.14) * 4, -7);
  `),
  preset('Fortified Node', '高威力弾を低頻度で撃つ重タレット', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) deployTurret(32, 210, 0, -5, 3, 26);
if (variant === 0) {
  setDamage(30);
  setVelocity(0, -0.8);
}
if (variant === 3) setVelocity(0, -5);
  `),
  preset('Hunter Swarm', '3方向へ展開した子弾が敵へ再収束する弾', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) {
  emitBullet(-5, -5, 1, 8);
  emitBullet(0, -7, 2, 10);
  emitBullet(5, -5, 3, 8);
}
var dx = getEnemyX() - getX();
if (variant === 0) setVelocity(0, -3);
if (variant > 0) setVelocity(dx * 0.045, -6);
  `),
  preset('Vortex Swarm', '分裂した子弾が逆位相の渦を描く弾', `
var t = getTime();
var variant = getVariant();
if (t === 0 && variant === 0) {
  emitBullet(-3, -6, 1, 9);
  emitBullet(3, -6, 2, 9);
}
if (variant === 0) setVelocity(0, -4);
if (variant === 1) setVelocity(sin(t * 0.12) * 5, -6);
if (variant === 2) setVelocity(-sin(t * 0.12) * 5, -6);
  `),
  preset('Calculated Strike', '距離・角度・現在威力を統合して制御する総合弾', `
var dx = getEnemyX() - getX();
var dy = getEnemyY() - getY();
var distance = sqrt(dx * dx + dy * dy);
var angle = atan2(dy, dx);
var speed = Math.min(9, 4 + distance * 0.006);
var damage = Math.min(34, getDamage() + distance * 0.012);
setDamage(damage);
setVelocity(cos(angle) * speed, sin(angle) * speed);
  `),
];
