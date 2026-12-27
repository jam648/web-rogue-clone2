/**
 * spriteAtlas.ts
 * Centralized preloader & cache for 32x32 DCSS CC0 sprites (monsters, items, 6 dungeon themes)
 * and 10 high-detail 256x256 Hero Portraits + 32x32 portrait-derived Hero sprites.
 */

import {
  DUNGEON_THEMES,
  DungeonThemeId,
  HERO_SKINS,
  HeroSkinId,
} from '../data/achievementsData';

export type ThemeTileKind = 'wall' | 'floor' | 'corridor' | 'door' | 'stairs' | 'trap';

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
const SPRITE_ROOT = `${BASE}sprites`;

const ITEM_CHAR_TO_FILE: Record<string, string> = {
  '*': 'gold',
  ')': 'weapon',
  ']': 'armor',
  '?': 'scroll',
  '!': 'potion',
  '/': 'wand',
  '=': 'ring',
  ':': 'food',
  ',': 'amulet',
};

const THEME_TILE_KINDS: ThemeTileKind[] = ['wall', 'floor', 'corridor', 'door', 'stairs', 'trap'];

export function getPortraitUrl(skinId: HeroSkinId): string {
  return `${SPRITE_ROOT}/portraits/${skinId}.png`;
}

export function getHeroSpriteUrl(skinId: HeroSkinId): string {
  return `${SPRITE_ROOT}/heroes/${skinId}.png`;
}

export function getMonsterSpriteUrl(letter: string): string {
  return `${SPRITE_ROOT}/monsters/${letter}.png`;
}

export function getItemSpriteUrl(char: string): string | null {
  const file = ITEM_CHAR_TO_FILE[char];
  return file ? `${SPRITE_ROOT}/items/${file}.png` : null;
}

export function getThemeTileUrl(themeId: DungeonThemeId, kind: ThemeTileKind): string {
  return `${SPRITE_ROOT}/themes/${themeId}/${kind}.png`;
}

export function getTrapSpriteUrl(trapIndex: number): string {
  return `${SPRITE_ROOT}/traps/${trapIndex}.png`;
}

class SpriteAtlas {
  private images = new Map<string, HTMLImageElement>();
  private promises = new Map<string, Promise<HTMLImageElement | null>>();
  private listeners = new Set<() => void>();
  private notifyTimer: number | null = null;
  private corePreloaded = false;

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private scheduleNotify() {
    if (this.notifyTimer !== null) return;
    this.notifyTimer = window.setTimeout(() => {
      this.notifyTimer = null;
      this.listeners.forEach((cb) => cb());
    }, 32);
  }

  public requestImage(url: string): HTMLImageElement {
    const existing = this.images.get(url);
    if (existing) return existing;

    const img = new Image();
    img.decoding = 'async';
    this.images.set(url, img);

    const p = new Promise<HTMLImageElement | null>((resolve) => {
      img.onload = () => {
        this.scheduleNotify();
        resolve(img);
      };
      img.onerror = () => {
        resolve(null);
      };
    });
    this.promises.set(url, p);
    img.src = url;
    return img;
  }

  public getLoadedImage(url: string): HTMLImageElement | null {
    const img = this.images.get(url);
    if (!img) {
      this.requestImage(url);
      return null;
    }
    if (img.complete && img.naturalWidth > 0) {
      return img;
    }
    return null;
  }

  public async ensureImageLoaded(url: string): Promise<HTMLImageElement | null> {
    const existing = this.images.get(url);
    if (existing && existing.complete && existing.naturalWidth > 0) {
      return existing;
    }
    this.requestImage(url);
    const p = this.promises.get(url);
    return p ? p : null;
  }

  public preloadTheme(themeId: DungeonThemeId) {
    for (const kind of THEME_TILE_KINDS) {
      this.requestImage(getThemeTileUrl(themeId, kind));
    }
  }

  public preloadHero(skinId: HeroSkinId) {
    this.requestImage(getHeroSpriteUrl(skinId));
    this.requestImage(getPortraitUrl(skinId));
  }

  public preloadAll(activeTheme: DungeonThemeId = 'default', activeSkin: HeroSkinId = 'default') {
    if (this.corePreloaded) {
      this.preloadTheme(activeTheme);
      this.preloadHero(activeSkin);
      return;
    }
    this.corePreloaded = true;

    // 1. Prioritize active theme & hero first
    this.preloadTheme(activeTheme);
    this.preloadHero(activeSkin);

    // 2. All 9 items
    for (const char of Object.keys(ITEM_CHAR_TO_FILE)) {
      const url = getItemSpriteUrl(char);
      if (url) this.requestImage(url);
    }

    // 3. All 26 monsters A-Z
    for (let code = 65; code <= 90; code++) {
      this.requestImage(getMonsterSpriteUrl(String.fromCharCode(code)));
    }

    // 4. Remaining hero sprites & portraits + other themes
    for (const skin of HERO_SKINS) {
      if (skin.id !== activeSkin) this.preloadHero(skin.id);
    }
    for (const theme of DUNGEON_THEMES) {
      if (theme.id !== activeTheme) this.preloadTheme(theme.id);
    }
  }
}

export const spriteAtlas = new SpriteAtlas();
