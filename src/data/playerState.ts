import { characters } from './characters';

export interface PlayerBulletConfig {
  useDefault: boolean;
  presetIndex: number;   // which default preset (0,1,2)
  customCode: string;
  customCodeId?: string;
  customName?: string;
}

export interface SavedSkinPreset {
  id: string;
  name: string;
  pixelData: number[];
  updatedAt: number;
}

export interface CharacterSkinState {
  color?: number;
  shape?: string;
  pixelData?: number[];
  activeSkinId?: string | null;
  savedSkins?: SavedSkinPreset[];
}

export interface PlayerState {
  selectedCharacterId: string;
  bulletConfigs: Record<string, PlayerBulletConfig[]>; // characterId -> 3 slots
  savedCodes: Record<string, { id: string, name: string, code: string }[]>; // characterId -> saved custom codes
  customSkins: Record<string, CharacterSkinState>; // characterId -> skin overrides and saved variants
  savedColors?: number[]; // user saved custom colors
  settings: {
    bgmVolume: number;
    seVolume: number;
  };
}

const STORAGE_KEY = 'code-ballistics-player-state';

const defaultSavedCodes: PlayerState['savedCodes'] = {
  striker: [
    {
      id: 'striker-fan-burst',
      name: 'Fan Burst',
      code: 'var t=getTime();\nsetVelocity(sin(t*6)*3,-8);',
    },
    {
      id: 'striker-cross-drift',
      name: 'Cross Drift',
      code: 'var dx=getEnemyX()-getX();\nsetVelocity(dx*0.035 + sin(getTime()*4)*2,-7);',
    },
    {
      id: 'striker-dive-break',
      name: 'Dive Break',
      code: 'var t=getTime();\nsetVelocity(sin(t*2.6)*5,-6-abs(cos(t*2))*2);',
    },
    {
      id: 'striker-late-curve',
      name: 'Late Curve',
      code: 'var t=getTime();\nvar ex=getEnemyX();\nvar dx=ex-getX();\nsetVelocity(dx*0.03 + sin(t*1.8)*1.5,-7);',
    },
    {
      id: 'striker-needle-wave',
      name: 'Needle Wave',
      code: 'var t=getTime();\nsetVelocity(sin(t*7)*2.4,-9);',
    },
    {
      id: 'striker-pressure-sweep',
      name: 'Pressure Sweep',
      code: 'var t=getTime();\nvar ex=getEnemyX();\nvar dx=ex-getX();\nsetVelocity(dx*0.028 + cos(t*5)*2.8,-7.4);',
    },
  ],
};

const createDefaultBulletConfigs = (): Record<string, PlayerBulletConfig[]> => {
  const configs: Record<string, PlayerBulletConfig[]> = {};
  characters.forEach(c => {
    configs[c.id] = [
      { useDefault: true, presetIndex: 0, customCode: '' },
      { useDefault: true, presetIndex: 1, customCode: '' },
      { useDefault: true, presetIndex: 2, customCode: '' },
    ];
  });
  return configs;
};

const defaultState: PlayerState = {
  selectedCharacterId: 'striker',
  bulletConfigs: createDefaultBulletConfigs(),
  savedCodes: {},
  customSkins: {},
  savedColors: [],
  settings: {
    bgmVolume: 0.7,
    seVolume: 0.8,
  },
};

export const loadPlayerState = (): PlayerState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerState>;
      const mergedSavedCodes: PlayerState['savedCodes'] = { ...defaultSavedCodes, ...(parsed.savedCodes || {}) };
      for (const [characterId, defaults] of Object.entries(defaultSavedCodes)) {
        const existing = mergedSavedCodes[characterId] || [];
        const existingIds = new Set(existing.map((code) => code.id));
        mergedSavedCodes[characterId] = [
          ...existing,
          ...defaults.filter((code) => !existingIds.has(code.id)),
        ];
      }
      return { ...defaultState, ...parsed, savedCodes: mergedSavedCodes };
    }
  } catch (e) {
    console.warn('Failed to load player state:', e);
  }
  return { ...defaultState, bulletConfigs: createDefaultBulletConfigs(), savedCodes: defaultSavedCodes };
};

export const savePlayerState = (state: PlayerState): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Failed to save player state:', e);
  }
};

export const getBulletCode = (state: PlayerState, characterId: string, slot: number): string => {
  const configs = state.bulletConfigs[characterId];
  if (!configs || !configs[slot]) return '';

  const config = configs[slot];
  if (config.useDefault) {
    const char = characters.find(c => c.id === characterId);
    return char?.defaultBullets[config.presetIndex]?.code || '';
  }
  return config.customCode;
};

export const getBulletLabel = (state: PlayerState, characterId: string, slot: number): string => {
  const config = state.bulletConfigs[characterId]?.[slot];
  if (!config) return `Slot ${slot + 1}`;

  if (config.useDefault) {
    const char = characters.find(c => c.id === characterId);
    return char?.defaultBullets[config.presetIndex]?.name || `Slot ${slot + 1}`;
  }

  const savedCode = state.savedCodes[characterId]?.find((code) => {
    if (config.customCodeId && code.id === config.customCodeId) return true;
    return code.code === config.customCode;
  });

  return savedCode?.name || config.customName || 'CUSTOM CODE';
};
