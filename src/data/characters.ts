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

// Placeholder characters — API lists will be finalized when bullet code system is designed
export const characters: Character[] = [
  {
    id: 'striker',
    name: 'Striker',
    description: '高速直進弾に特化。シンプルかつ強力。',
    color: 0x00e5ff,
    shape: 'triangle',
    allowedAPIs: ['Math', 'setVelocity', 'getEnemyX', 'getEnemyY', 'getX', 'getY', 'getTime', 'sin', 'cos', 'abs', 'tan', 'atan2', 'sqrt', 'random'],
    defaultBullets: [
      { name: 'Straight', code: 'setVelocity(0, -10);', description: '超高速直進弾' },
      { name: 'Twin', code: 'setVelocity(-1, -8); /* Twin Side A */ setVelocity(1, -8); /* Twin Side B */', description: '2連直進弾' },
      { name: 'Homing', code: 'var ex=getEnemyX();var dx=ex-getX();setVelocity(dx*0.05,-5);', description: '追尾弾' },
    ],
  },
  {
    id: 'phantom',
    name: 'Phantom',
    description: 'トリッキーな軌道で敵を翻弄。',
    color: 0x8b5cf6,
    shape: 'diamond',
    allowedAPIs: ['Math', 'setVelocity', 'getEnemyX', 'getEnemyY', 'getX', 'getY', 'getTime', 'sin', 'cos', 'abs', 'tan', 'atan2', 'sqrt', 'random'],
    defaultBullets: [
      { name: 'Wave', code: 'var t=getTime();setVelocity(sin(t*3)*4,-5);', description: '波動弾' },
      { name: 'Spiral', code: 'var t=getTime();setVelocity(cos(t*2)*3,sin(t*2)*3-4);', description: '螺旋弾' },
      { name: 'Zigzag', code: 'var t=getTime();setVelocity(((t%20)<10?4:-4),-5);', description: 'ジグザグ弾' },
    ],
  },
  {
    id: 'fortress',
    name: 'Fortress',
    description: '重厚な弾幕で制圧する要塞型。',
    color: 0xf59e0b,
    shape: 'hexagon',
    allowedAPIs: ['Math', 'setVelocity', 'getEnemyX', 'getEnemyY', 'getX', 'getY', 'getTime', 'sin', 'cos', 'abs', 'tan', 'atan2', 'sqrt', 'random', 'getDamage', 'setDamage'],
    defaultBullets: [
      { name: 'Heavy', code: 'setDamage(25);setVelocity(0,-3);', description: '高威力低速弾' },
      { name: 'Barrage', code: 'setVelocity((Math.random()-0.5)*8,-4);', description: '弾幕' },
      { name: 'Seeker', code: 'var ex=getEnemyX();var dx=ex-getX();setDamage(15);setVelocity(dx*0.08,-4);', description: '重追尾弾' },
    ],
  },
];

export const getCharacterById = (id: string): Character | undefined => {
  return characters.find(c => c.id === id);
};
