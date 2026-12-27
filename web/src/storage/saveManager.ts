/**
 * saveManager.ts
 * Manages Permadeath save/load, save metadata preview, display settings, and high scores in LocalStorage.
 */

import { CARD_FRAMES, DUNGEON_THEMES, HERO_SKINS } from '../data/achievementsData';

export interface ScoreRecord {
  score: number;
  level: number;
  maxLevel: number;
  gold: number;
  reason: string;
  date: string;
  name: string;
}

export interface SaveMeta {
  name: string;
  level?: number;
  gold?: number;
  hp?: string;
  savedAt: string;
}

export type BgmTrackSetting =
  | 'auto'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | 'custom:playlist'
  | 'custom:shuffle'
  | `custom:${string}`;
export type CompendiumSpoilerMode = 'minimal' | 'standard';
export type GameLanguage = 'ja' | 'en';

export interface AppSettings {
  language: GameLanguage;
  renderMode: 'tile' | 'ascii';
  cameraMode: 'full' | 'follow';
  showMonsterLetters: boolean;
  showMessageLog: boolean;
  showVPad: boolean;
  avoidVimExtensions: boolean;
  seEnabled: boolean;
  bgmEnabled: boolean;
  seVolume: number;
  bgmVolume: number;
  bgmTrack: BgmTrackSetting;
  compendiumSpoilerMode: CompendiumSpoilerMode;
  heroSkin: import('../data/achievementsData').HeroSkinId;
  dungeonTheme: import('../data/achievementsData').DungeonThemeId;
  cardFrame: import('../data/achievementsData').CardFrameId;
  playerTitle: string;
}

const SAVE_KEY = 'rogue_save_v1';
const SAVE_META_KEY = 'rogue_save_meta_v1';
const SCORES_KEY = 'rogue_scores_v1';
const SETTINGS_KEY = 'rogue_settings_v1';

export class SaveManager {
  public static hasSave(): boolean {
    return localStorage.getItem(SAVE_KEY) !== null;
  }

  public static saveGame(data: Uint8Array, meta?: SaveMeta): void {
    try {
      let binary = '';
      const len = data.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(data[i]);
      }
      const b64 = btoa(binary);
      localStorage.setItem(SAVE_KEY, b64);
      if (meta) {
        localStorage.setItem(SAVE_META_KEY, JSON.stringify(meta));
      }
    } catch (err) {
      console.error('Failed to save game state to LocalStorage:', err);
    }
  }

  public static getSaveMeta(): SaveMeta | null {
    try {
      const raw = localStorage.getItem(SAVE_META_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as SaveMeta;
    } catch {
      return null;
    }
  }

  public static loadGame(): Uint8Array | null {
    try {
      const b64 = localStorage.getItem(SAVE_KEY);
      if (!b64) return null;
      const binary = atob(b64);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    } catch (err) {
      console.error('Failed to read save game from LocalStorage:', err);
      return null;
    }
  }

  /**
   * Permadeath: delete save data immediately upon restoring or death
   */
  public static deleteSave(): void {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_META_KEY);
  }

  public static addScore(record: ScoreRecord): void {
    try {
      const list = this.getScores();
      list.push(record);
      list.sort((a, b) => b.score - a.score);
      const top50 = list.slice(0, 50);
      localStorage.setItem(SCORES_KEY, JSON.stringify(top50));
    } catch (err) {
      console.error('Failed to save score to LocalStorage:', err);
    }
  }

  public static getScores(): ScoreRecord[] {
    try {
      const raw = localStorage.getItem(SCORES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (s) => s && typeof s.score === 'number' && typeof s.name === 'string'
      ) as ScoreRecord[];
    } catch {
      return [];
    }
  }

  public static getSettings(): AppSettings {
    const isTouchOrNarrow =
      window.innerWidth < 1024 ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
    const defaults: AppSettings = {
      language: 'ja',
      renderMode: 'tile',
      cameraMode: isTouchOrNarrow ? 'follow' : 'full',
      showMonsterLetters: true,
      showMessageLog: true,
      showVPad: false,
      avoidVimExtensions: !isTouchOrNarrow,
      seEnabled: false,
      bgmEnabled: false,
      seVolume: 80,
      bgmVolume: 40,
      bgmTrack: 'auto',
      compendiumSpoilerMode: 'minimal',
      heroSkin: 'default',
      dungeonTheme: 'default',
      cardFrame: 'default',
      playerTitle: '',
    };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const isCustomTrack = typeof parsed.bgmTrack === 'string' && parsed.bgmTrack.startsWith('custom:');
      const validTrack = (['auto', '1', '2', '3', '4', '5', '6', '7', '8'].includes(parsed.bgmTrack) || isCustomTrack)
        ? (parsed.bgmTrack as BgmTrackSetting)
        : defaults.bgmTrack;
      const validSpoiler: CompendiumSpoilerMode =
        parsed.compendiumSpoilerMode === 'standard' ? 'standard' : 'minimal';
      const validSkins = HERO_SKINS.map((s) => s.id);
      const validThemes = DUNGEON_THEMES.map((t) => t.id);
      const validFrames = CARD_FRAMES.map((f) => f.id);
      const clampVol = (v: unknown, fallback: number) =>
        typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : fallback;
      return {
        language: parsed.language === 'en' ? 'en' : 'ja',
        renderMode: parsed.renderMode === 'ascii' ? 'ascii' : 'tile',
        cameraMode: parsed.cameraMode === 'follow' ? 'follow' : parsed.cameraMode === 'full' ? 'full' : defaults.cameraMode,
        showMonsterLetters: typeof parsed.showMonsterLetters === 'boolean' ? parsed.showMonsterLetters : defaults.showMonsterLetters,
        showMessageLog: typeof parsed.showMessageLog === 'boolean' ? parsed.showMessageLog : defaults.showMessageLog,
        showVPad: typeof parsed.showVPad === 'boolean' ? parsed.showVPad : defaults.showVPad,
        avoidVimExtensions: typeof parsed.avoidVimExtensions === 'boolean' ? parsed.avoidVimExtensions : defaults.avoidVimExtensions,
        seEnabled: typeof parsed.seEnabled === 'boolean' ? parsed.seEnabled : defaults.seEnabled,
        bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : defaults.bgmEnabled,
        seVolume: clampVol(parsed.seVolume, defaults.seVolume),
        bgmVolume: clampVol(parsed.bgmVolume, defaults.bgmVolume),
        bgmTrack: validTrack,
        compendiumSpoilerMode: validSpoiler,
        heroSkin: validSkins.includes(parsed.heroSkin) ? parsed.heroSkin : defaults.heroSkin,
        dungeonTheme: validThemes.includes(parsed.dungeonTheme) ? parsed.dungeonTheme : defaults.dungeonTheme,
        cardFrame: validFrames.includes(parsed.cardFrame) ? parsed.cardFrame : defaults.cardFrame,
        playerTitle: typeof parsed.playerTitle === 'string' ? parsed.playerTitle : defaults.playerTitle,
      };
    } catch {
      return defaults;
    }
  }

  public static saveSettings(settings: AppSettings): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (err) {
      console.error('Failed to save settings:', err);
    }
  }
}
