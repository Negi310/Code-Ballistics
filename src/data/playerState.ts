import { characters } from './characters';

export interface PlayerBulletConfig {
  useDefault: boolean;
  presetIndex: number;   // which default preset (0,1,2)
  customCode: string;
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
      return { ...defaultState, ...parsed };
    }
  } catch (e) {
    console.warn('Failed to load player state:', e);
  }
  return { ...defaultState, bulletConfigs: createDefaultBulletConfigs() };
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
