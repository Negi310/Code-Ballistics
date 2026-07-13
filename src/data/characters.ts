export interface BulletPreset {
  name: string;
  code: string;
  description: string;
}

export interface SlotRequirement {
  maxLines: number;
  description: string;
}

export const SLOTS_REQUIREMENTS: SlotRequirement[] = [
  { maxLines: 5, description: 'Basic Algorithms (Max 5 lines)' },
  { maxLines: 15, description: 'Advanced Algorithms (Max 15 lines)' },
  { maxLines: 50, description: 'Ultimate Algorithms (Max 50 lines)' },
];

export interface Character {
  id: string;
  name: string;
  description: string;
  color: number;
  shape: 'triangle' | 'diamond' | 'hexagon';
  allowedAPIs: string[];
  defaultBullets: BulletPreset[];
}

export const COMMON_ALLOWED_APIS = [
  'Math',
  'setVelocity',
  'emitBullet',
  'deployTurret',
  'getEnemyX',
  'getEnemyY',
  'getX',
  'getY',
  'getTime',
  'getVariant',
  'sin',
  'cos',
  'abs',
  'tan',
  'atan2',
  'sqrt',
  'random',
] as const;

export const characters: Character[] = [
  {
    id: 'striker',
    name: 'Striker',
    description: 'シンプルで扱いやすい標準機。共通 API だけで素直な弾道を組みやすい。',
    color: 0x00e5ff,
    shape: 'triangle',
    allowedAPIs: [...COMMON_ALLOWED_APIS],
    defaultBullets: [
      { name: 'Straight', code: 'setVelocity(0, -10);', description: '高速の直進弾' },
      {
        name: 'Twin',
        code: 'if (getTime() === 0 && getVariant() === 0) {\n  emitBullet(-4, -8, 1);\n  emitBullet(4, -8, 2);\n}\nif (getVariant() === 1) setVelocity(-4, -8);\nif (getVariant() === 2) setVelocity(4, -8);\nif (getVariant() === 0) setVelocity(0, -8);',
        description: '左右へ分かれるフォーク弾',
      },
      { name: 'Homing', code: 'var ex=getEnemyX();\nvar dx=ex-getX();\nsetVelocity(dx*0.05,-5);', description: '簡易追尾弾' },
    ],
  },
  {
    id: 'phantom',
    name: 'Phantom',
    description: 'トリッキーな軌道が得意な機体。波形やうねりで相手の回避を崩せる。',
    color: 0x8b5cf6,
    shape: 'diamond',
    allowedAPIs: [...COMMON_ALLOWED_APIS],
    defaultBullets: [
      { name: 'Wave', code: 'var t=getTime();\nsetVelocity(sin(t*3)*4,-5);', description: '波打つ弾道' },
      { name: 'Spiral', code: 'var t=getTime();\nsetVelocity(cos(t*2)*3,sin(t*2)*3-4);', description: '螺旋弾' },
      { name: 'Zigzag', code: 'var t=getTime();\nsetVelocity(((t%20)<10?4:-4),-5);', description: 'ジグザグ弾' },
    ],
  },
  {
    id: 'fortress',
    name: 'Fortress',
    description: '耐久と火力に寄せた重装機。追加ダメージ API と据え置きタレットで圧力をかける。',
    color: 0xf59e0b,
    shape: 'hexagon',
    allowedAPIs: [...COMMON_ALLOWED_APIS, 'getDamage', 'setDamage'],
    defaultBullets: [
      { name: 'Heavy', code: 'setDamage(25);\nsetVelocity(0,-3);', description: '高威力低速弾' },
      {
        name: 'Turret',
        code: 'if (getTime() === 0 && getVariant() === 0) deployTurret(18, 120, 0, -8, 1, 14);\nif (getVariant() === 0) setVelocity(0, -2);\nif (getVariant() === 1) setVelocity(0, 0);',
        description: '一定間隔で撃つ設置タレット',
      },
      { name: 'Seeker', code: 'var ex=getEnemyX();\nvar dx=ex-getX();\nsetDamage(15);\nsetVelocity(dx*0.08,-4);', description: '誘導強化弾' },
    ],
  },
];

export const getCharacterById = (id: string): Character | undefined => {
  return characters.find((c) => c.id === id);
};

export const getCharacterApiGroups = (allowedAPIs: string[]) => {
  const common = COMMON_ALLOWED_APIS.filter((api) => allowedAPIs.includes(api));
  const specific = allowedAPIs.filter(
    (api) => !COMMON_ALLOWED_APIS.includes(api as (typeof COMMON_ALLOWED_APIS)[number]),
  );
  return { common, specific };
};
