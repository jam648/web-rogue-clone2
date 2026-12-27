/**
 * tileRenderer.ts
 * High-Detail Square Pixel Art Sprite Tile Renderer for Rogue Clone II (5.4.4J)
 * Features:
 * - 100% original 16x16 (rendered 32x32) 2-frame animated pixel art for Hero (@) & all 26 Monsters (A-Z)
 * - Auto-connecting stone walls and context-aware corridor/room underlay
 * - Toggleable high-contrast monster alphabet badges (A-Z)
 * - Robust special-screen (Tombstone, Help, Options, Discovered, Scores) & inventory overlay detection
 */

import { RogueCellData } from './asciiRenderer';
import {
  ITEM_SPRITES,
  MONSTER_SPRITES,
  renderPixelGrid,
} from './pixelSprites';
import { renderHeroGameCanvas } from './heroSprites';
import {
  getHeroSpriteUrl,
  getItemSpriteUrl,
  getMonsterSpriteUrl,
  getThemeTileUrl,
  spriteAtlas,
  ThemeTileKind,
} from './spriteAtlas';
import {
  DUNGEON_THEMES,
  DungeonThemeDef,
  DungeonThemeId,
  HeroSkinId,
} from '../data/achievementsData';

export interface TileViewport {
  startCol: number;
  endCol: number; // inclusive
  startRow: number;
  endRow: number; // inclusive
  offsetX: number;
  offsetY: number;
  cellSize: number;
  cellH?: number;
}

export class TileRenderer {
  private tileCache: Map<string, [HTMLCanvasElement, HTMLCanvasElement]> = new Map();
  private wallCache: Map<number, HTMLCanvasElement> = new Map();
  private customTilesetImage: HTMLImageElement | null = null;
  private customTileSize = 16;
  public animFrame = 0;
  private showMonsterLetters = true;
  private heroSkin: HeroSkinId = 'default';
  private dungeonTheme: DungeonThemeId = 'default';

  private customTileMap: Record<string, { col: number; row: number }> = {
    '.': { col: 0, row: 0 },
    '-': { col: 1, row: 0 },
    '|': { col: 2, row: 0 },
    '#': { col: 3, row: 0 },
    '+': { col: 4, row: 0 },
    '%': { col: 5, row: 0 },
    '^': { col: 6, row: 0 },
    '@': { col: 0, row: 1 },
    '*': { col: 1, row: 1 },
    ')': { col: 2, row: 1 },
    ']': { col: 3, row: 1 },
    '?': { col: 4, row: 1 },
    '!': { col: 5, row: 1 },
    '/': { col: 6, row: 1 },
    '=': { col: 7, row: 1 },
    ':': { col: 8, row: 1 },
    ',': { col: 9, row: 1 },
  };

  constructor() {
    this.initDefaultTiles();
    spriteAtlas.preloadAll(this.dungeonTheme, this.heroSkin);
  }

  public setAnimFrame(frame: number) {
    this.animFrame = frame % 2;
  }

  public setShowMonsterLetters(show: boolean) {
    this.showMonsterLetters = show;
  }

  public getShowMonsterLetters(): boolean {
    return this.showMonsterLetters;
  }

  private getActiveTheme(): DungeonThemeDef {
    return DUNGEON_THEMES.find((t) => t.id === this.dungeonTheme) || DUNGEON_THEMES[0];
  }

  public getVoidBg(): string {
    return this.getActiveTheme().colors.voidBg;
  }

  public setHeroSkin(skinId: HeroSkinId) {
    this.heroSkin = skinId;
    spriteAtlas.preloadHero(skinId);
    this.rebuildHeroTiles();
  }

  public setDungeonTheme(themeId: DungeonThemeId) {
    this.dungeonTheme = themeId;
    spriteAtlas.preloadTheme(themeId);
    this.rebuildTerrainTiles();
  }

  private getThemeSprite(kind: ThemeTileKind): HTMLImageElement | null {
    return spriteAtlas.getLoadedImage(getThemeTileUrl(this.dungeonTheme, kind));
  }

  private isVoidCell(cells: RogueCellData[][], r: number, c: number): boolean {
    if (r < 1 || r > 22 || c < 0 || c >= 80) return true;
    const ch = cells[r]?.[c]?.ch ?? 0;
    return ch === 0 || ch === 32 || ch === 0xffff;
  }

  private drawUnderlay(
    ctx: CanvasRenderingContext2D,
    isCorridor: boolean,
    x: number,
    y: number,
    cellW: number,
    cellH: number = cellW,
    cells?: RogueCellData[][],
    r?: number,
    c?: number
  ) {
    const dcssBg = this.getThemeSprite(isCorridor ? 'corridor' : 'floor');
    if (dcssBg) {
      ctx.drawImage(dcssBg, x, y, cellW, cellH);
    } else {
      const bgPair = this.tileCache.get(isCorridor ? '#' : '.');
      if (bgPair) {
        ctx.drawImage(bgPair[0], x, y, cellW, cellH);
      }
    }

    if (isCorridor) {
      ctx.save();
      // Lift dark corridor sprites clearly above the void background across all themes
      ctx.fillStyle = 'rgba(218, 202, 170, 0.28)';
      ctx.fillRect(x, y, cellW, cellH);

      // Subtle inner stone-paver frame so individual corridor tiles read cleanly
      ctx.strokeStyle = 'rgba(240, 226, 196, 0.24)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, cellW - 1, cellH - 1);

      // Highlight edges bordering empty void so corridors stand out clearly between rooms
      if (cells && r !== undefined && c !== undefined) {
        ctx.strokeStyle = 'rgba(250, 224, 165, 0.62)';
        ctx.lineWidth = Math.max(1.5, Math.min(cellW, cellH) * 0.08);
        const half = ctx.lineWidth / 2;
        ctx.beginPath();
        if (this.isVoidCell(cells, r - 1, c)) {
          ctx.moveTo(x, y + half);
          ctx.lineTo(x + cellW, y + half);
        }
        if (this.isVoidCell(cells, r + 1, c)) {
          ctx.moveTo(x, y + cellH - half);
          ctx.lineTo(x + cellW, y + cellH - half);
        }
        if (this.isVoidCell(cells, r, c - 1)) {
          ctx.moveTo(x + half, y);
          ctx.lineTo(x + half, y + cellH);
        }
        if (this.isVoidCell(cells, r, c + 1)) {
          ctx.moveTo(x + cellW - half, y);
          ctx.lineTo(x + cellW - half, y + cellH);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private rebuildHeroTiles() {
    const hero0 = renderHeroGameCanvas(this.heroSkin, 0, 32);
    const hero1 = renderHeroGameCanvas(this.heroSkin, 1, 32);
    this.tileCache.set('@', [hero0, hero1]);
  }

  public async loadCustomTileset(imageSrc: string, tileSize = 16): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.customTilesetImage = img;
        this.customTileSize = tileSize;
        resolve();
      };
      img.onerror = (err) => reject(err);
      img.src = imageSrc;
    });
  }

  public resetToDefaultTileset() {
    this.customTilesetImage = null;
  }

  private createStaticTile(char: string, drawer: (ctx: CanvasRenderingContext2D) => void) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    drawer(ctx);
    this.tileCache.set(char, [c, c]);
  }

  private rebuildTerrainTiles() {
    const theme = this.getActiveTheme().colors;

    // 1. Room Floor '.' (subtle flagstone)
    this.createStaticTile('.', (ctx) => {
      ctx.fillStyle = theme.floorBase;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = theme.floorInner;
      ctx.fillRect(1, 1, 30, 30);
      ctx.fillStyle = theme.floorTile;
      ctx.fillRect(4, 4, 10, 10);
      ctx.fillRect(18, 16, 10, 10);
      ctx.fillStyle = theme.floorDot;
      ctx.fillRect(15, 15, 2, 2);
    });

    // 2. Corridor / Passage '#' (warm dim stone pavers, clearly distinct from room floor)
    this.createStaticTile('#', (ctx) => {
      ctx.fillStyle = theme.corridorBg;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = theme.corridorStone;
      ctx.fillRect(2, 2, 13, 13);
      ctx.fillRect(17, 2, 13, 13);
      ctx.fillRect(2, 17, 13, 13);
      ctx.fillRect(17, 17, 13, 13);
      ctx.fillStyle = theme.corridorHi;
      ctx.fillRect(3, 3, 11, 2);
      ctx.fillRect(18, 3, 11, 2);
      ctx.fillRect(3, 18, 11, 2);
      ctx.fillRect(18, 18, 11, 2);
      ctx.fillStyle = theme.corridorShade;
      ctx.fillRect(2, 14, 13, 1);
      ctx.fillRect(17, 14, 13, 1);
      ctx.fillRect(2, 29, 13, 1);
      ctx.fillRect(17, 29, 13, 1);
    });

    // 3. Door '+' (wooden arched dungeon door with iron bands)
    this.createStaticTile('+', (ctx) => {
      ctx.fillStyle = theme.floorBase;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = theme.doorFrame;
      ctx.fillRect(2, 2, 28, 28);
      ctx.fillStyle = theme.doorWood;
      ctx.fillRect(5, 4, 22, 26);
      ctx.fillStyle = theme.doorWoodHi;
      ctx.fillRect(7, 6, 18, 22);
      ctx.fillStyle = theme.doorWoodPanel;
      ctx.fillRect(9, 8, 6, 8);
      ctx.fillRect(17, 8, 6, 8);
      ctx.fillRect(9, 18, 6, 8);
      ctx.fillRect(17, 18, 6, 8);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(5, 11, 22, 2);
      ctx.fillRect(5, 22, 22, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(21, 15, 3, 4);
    });

    // 4. Stairs '%' (descending stone staircase with highlight)
    this.createStaticTile('%', (ctx) => {
      ctx.fillStyle = theme.floorBase;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#020617';
      ctx.fillRect(3, 3, 26, 26);
      ctx.strokeStyle = theme.stairRim;
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, 24, 24);
      const steps = [
        { y: 6, h: 4, c: theme.stairSteps[0] },
        { y: 11, h: 4, c: theme.stairSteps[1] },
        { y: 16, h: 4, c: theme.stairSteps[2] },
        { y: 21, h: 4, c: theme.stairSteps[3] },
        { y: 26, h: 2, c: theme.stairSteps[4] },
      ];
      steps.forEach((s, idx) => {
        ctx.fillStyle = s.c;
        ctx.fillRect(6 + idx * 2, s.y, 20 - idx * 3, s.h);
      });
    });

    // 5. Trap '^' (floor spikes with danger rim)
    this.createStaticTile('^', (ctx) => {
      ctx.fillStyle = theme.floorBase;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(4, 4, 24, 24);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.strokeRect(5, 5, 22, 22);
      ctx.fillStyle = '#e2e8f0';
      const pts = [
        [7, 23, 10, 9, 13, 23],
        [13, 23, 16, 8, 19, 23],
        [19, 23, 22, 9, 25, 23],
      ];
      for (const [x1, y1, x2, y2, x3, y3] of pts) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(9, 11, 2, 3);
      ctx.fillRect(15, 10, 2, 3);
      ctx.fillRect(21, 11, 2, 3);
    });

    // 6. Auto-connecting wall bitmask cache (bits: 1=N, 2=E, 4=S, 8=W)
    for (let mask = 0; mask < 16; mask++) {
      this.wallCache.set(mask, this.createWallTile(mask));
    }
  }

  private initDefaultTiles() {
    this.rebuildTerrainTiles();
    this.rebuildHeroTiles();

    // 8. Items (16x16 pixel art)
    for (const [ch, def] of Object.entries(ITEM_SPRITES)) {
      const f0 = renderPixelGrid(def.frame0, def.palette, 32);
      const f1 = def.frame1 ? renderPixelGrid(def.frame1, def.palette, 32) : f0;
      this.tileCache.set(ch, [f0, f1]);
    }

    // 9. Monsters A-Z (all 26 distinct 2-frame pixel art sprites)
    for (const [ch, def] of Object.entries(MONSTER_SPRITES)) {
      const f0 = renderPixelGrid(def.frame0, def.palette, 32);
      const f1 = renderPixelGrid(def.frame1 || def.frame0, def.palette, 32);
      this.tileCache.set(ch, [f0, f1]);
    }
  }

  private createWallTile(mask: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const hasN = (mask & 1) !== 0;
    const hasE = (mask & 2) !== 0;
    const hasS = (mask & 4) !== 0;
    const hasW = (mask & 8) !== 0;

    const theme = this.getActiveTheme().colors;

    // Dark void background
    ctx.fillStyle = theme.voidBg;
    ctx.fillRect(0, 0, 32, 32);

    const outer = theme.wallOuter;
    const mid = theme.wallMid;
    const hi = theme.wallHi;
    const mortar = theme.wallMortar;

    // Center block (always present)
    ctx.fillStyle = outer;
    ctx.fillRect(5, 5, 22, 22);
    ctx.fillStyle = mid;
    ctx.fillRect(7, 7, 18, 18);
    ctx.fillStyle = hi;
    ctx.fillRect(7, 7, 18, 3);

    if (hasN) {
      ctx.fillStyle = outer;
      ctx.fillRect(5, 0, 22, 8);
      ctx.fillStyle = mid;
      ctx.fillRect(7, 0, 18, 8);
      ctx.fillStyle = hi;
      ctx.fillRect(7, 0, 3, 8);
      ctx.fillStyle = mortar;
      ctx.fillRect(7, 6, 18, 2);
    }
    if (hasS) {
      ctx.fillStyle = outer;
      ctx.fillRect(5, 24, 22, 8);
      ctx.fillStyle = mid;
      ctx.fillRect(7, 24, 18, 8);
      ctx.fillStyle = hi;
      ctx.fillRect(7, 24, 3, 8);
      ctx.fillStyle = mortar;
      ctx.fillRect(7, 24, 18, 2);
    }
    if (hasW) {
      ctx.fillStyle = outer;
      ctx.fillRect(0, 5, 8, 22);
      ctx.fillStyle = mid;
      ctx.fillRect(0, 7, 8, 18);
      ctx.fillStyle = hi;
      ctx.fillRect(0, 7, 8, 3);
      ctx.fillStyle = mortar;
      ctx.fillRect(6, 7, 2, 18);
    }
    if (hasE) {
      ctx.fillStyle = outer;
      ctx.fillRect(24, 5, 8, 22);
      ctx.fillStyle = mid;
      ctx.fillRect(24, 7, 8, 18);
      ctx.fillStyle = hi;
      ctx.fillRect(24, 7, 8, 3);
      ctx.fillStyle = mortar;
      ctx.fillRect(24, 7, 2, 18);
    }

    // Subtle stone brick joint in center
    ctx.fillStyle = mortar;
    ctx.fillRect(15, 10, 2, 12);
    ctx.fillRect(9, 15, 14, 2);

    return c;
  }

  private isWallOrDoor(cells: RogueCellData[][], r: number, c: number): boolean {
    if (r < 1 || r > 22 || c < 0 || c >= 80) return false;
    const ch = cells[r]?.[c]?.ch ?? 0;
    return ch === 45 || ch === 124 || ch === 43; // '-', '|', '+'
  }

  private isCorridorContext(cells: RogueCellData[][], r: number, c: number): boolean {
    let corridorNeighbors = 0;
    let roomNeighbors = 0;
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 1 || nr > 22 || nc < 0 || nc >= 80) continue;
      const ch = cells[nr]?.[nc]?.ch ?? 0;
      if (ch === 35 || ch === 43) {
        // '#' or '+'
        corridorNeighbors++;
      } else if (ch === 46 || ch === 45 || ch === 124) {
        // '.', '-', '|'
        roomNeighbors++;
      }
    }
    return corridorNeighbors > 0 && roomNeighbors === 0;
  }

  /**
   * Robust detection of non-dungeon full-text screens:
   * Tombstone, High Scores, Help ('?'), Options ('o'), Discovered ('D'), Full Inventory, Version, etc.
   */
  public isSpecialTextScreen(cells: RogueCellData[][]): boolean {
    let dungeonTileCount = 0;
    let hasPlayer = false;
    let japaneseLineCount = 0;

    for (let r = 1; r <= 22; r++) {
      const row = cells[r];
      if (!row) continue;

      let rowStr = '';
      let hasJpInRow = false;

      for (let c = 0; c < 80; c++) {
        const code = row[c]?.ch ?? 0;
        if (code === 0 || code === 0xffff) continue;
        if (code >= 0x80) {
          hasJpInRow = true;
          rowStr += String.fromCharCode(code);
        } else {
          const ch = String.fromCharCode(code);
          rowStr += ch;
          if (ch === '@') hasPlayer = true;
          if (ch === '.' || ch === '#' || ch === '-' || ch === '|') {
            dungeonTileCount++;
          }
        }
      }

      if (hasJpInRow) japaneseLineCount++;

      // Explicit signature strings for Tombstone, Scores, Help, Options, Discovered
      if (
        rowStr.includes('ここに眠る') ||
        rowStr.includes('安らかに') ||
        rowStr.includes('REST IN PEACE') ||
        rowStr.includes('Top  Ten') ||
        rowStr.includes('Rank   Score') ||
        rowStr.includes('最 高 得 点') ||
        rowStr.includes('順位') ||
        rowStr.includes('ランキング') ||
        rowStr.includes('________)/') ||
        rowStr.includes('XXXX     XXXX') ||
        rowStr.includes('ヘルプを表示する') ||
        rowStr.includes('画面の文字が表すものを表示') ||
        rowStr.includes('好きな果物') ||
        rowStr.includes('価格      持ちもの') ||
        rowStr.includes('運命の洞窟より生きて帰りたる勇者')
      ) {
        return true;
      }
    }

    // If Row 23 still shows the active dungeon status bar AND a right-side text overlay
    // (like 'i' inventory) is open, keep Modern Tile mode even if the overlay covers '@'.
    const row23 = cells[23];
    if (row23 && this.hasTextOverlay(cells)) {
      let r23 = '';
      for (let c = 0; c < 80; c++) {
        const code = row23[c]?.ch ?? 0;
        if (code > 0 && code !== 0xffff) r23 += String.fromCharCode(code);
      }
      if (r23.includes('階:') || r23.includes('体力:') || r23.includes('Level:')) {
        return false;
      }
    }

    // If there is no player '@' and very few dungeon tiles, it's almost certainly a text/menu screen
    if (!hasPlayer && dungeonTileCount < 6) {
      return true;
    }

    // Full-screen text lists (e.g. 'o' options or 'D' discovered) where almost every row is Japanese text.
    // Guard with dungeonTileCount so opening 'i' inventory while '@' is covered does not trigger ASCII fallback.
    if (!hasPlayer && japaneseLineCount >= 6 && dungeonTileCount < 15) {
      return true;
    }

    return false;
  }

  /**
   * Detects whether any row in the dungeon has an active right-side text overlay
   * (such as inventory popup 'i', 'r', 'q', 'w', etc.)
   */
  public hasTextOverlay(cells: RogueCellData[][]): boolean {
    for (let r = 1; r <= 22; r++) {
      if (this.detectOverlayStartCol(cells[r]) < 80) {
        return true;
      }
    }
    return false;
  }

  private detectOverlayStartCol(row: RogueCellData[] | undefined): number {
    if (!row) return 80;
    for (let c = 0; c < 80; c++) {
      const code = row[c]?.ch ?? 0;
      // Japanese character indicates menu/overlay text
      if (code >= 0x80) {
        let start = c;
        while (start > 0) {
          const prev = row[start - 1]?.ch ?? 0;
          if (prev === 0) break;
          // Stop at double space separating dungeon from right-side menu
          if (prev === 32 && start - 2 >= 0 && (row[start - 2]?.ch === 32 || row[start - 2]?.ch === 0)) {
            start -= 1;
            break;
          }
          start--;
        }
        return Math.max(0, start);
      }

      // Detect "--More--" or ASCII menu items like " a) " even if no Japanese yet
      if (
        c + 2 < 80 &&
        code >= 97 &&
        code <= 122 &&
        row[c + 1]?.ch === 41 && // ')'
        row[c + 2]?.ch === 32 // ' '
      ) {
        const prev = c > 0 ? (row[c - 1]?.ch ?? 0) : 32;
        if (prev === 0 || prev === 32) {
          return Math.max(0, c - 1);
        }
      }
    }
    return 80;
  }

  /**
   * Detects whether Row 0 itself contains a right-side inventory overlay item
   * (e.g. 'i' list starts on Row 0).
   */
  public hasRow0Overlay(cells: RogueCellData[][]): boolean {
    if (!this.hasTextOverlay(cells)) return false;
    const row0 = cells[0];
    if (!row0) return false;
    let leadingSpaces = 0;
    while (leadingSpaces < 80 && ((row0[leadingSpaces]?.ch ?? 0) === 0 || (row0[leadingSpaces]?.ch ?? 0) === 32)) {
      leadingSpaces++;
    }
    return leadingSpaces >= 4 && this.detectOverlayStartCol(row0) < 80;
  }

  /**
   * Renders dungeon rows within the given square-tile viewport.
   */
  public render(
    ctx: CanvasRenderingContext2D,
    cells: RogueCellData[][],
    viewport: TileViewport,
    hoveredCell: { col: number; row: number } | null = null,
    blockedFlashCell: { col: number; row: number } | null = null
  ) {
    ctx.imageSmoothingEnabled = false;
    const { startCol, endCol, startRow, endRow, offsetX, offsetY, cellSize } = viewport;
    const cellH = viewport.cellH ?? cellSize;
    const spriteSize = Math.min(cellSize, cellH);

    // Precompute overlay start column per row (include Row 0 if inventory overlay starts there)
    const overlayStarts: number[] = new Array(24).fill(80);
    let minOverlayCol = 80;
    let overlayRowMin = 24;
    let overlayRowMax = -1;

    const includeRow0Overlay = this.hasRow0Overlay(cells);
    if (includeRow0Overlay) {
      const sCol0 = this.detectOverlayStartCol(cells[0]);
      overlayStarts[0] = sCol0;
      if (sCol0 < minOverlayCol) minOverlayCol = sCol0;
      overlayRowMin = 0;
      overlayRowMax = 0;
    }

    const isFollowView = endCol - startCol + 1 < 80;
    const scanStartRow = isFollowView ? 1 : startRow;
    const scanEndRow = isFollowView ? 22 : endRow;
    for (let r = scanStartRow; r <= scanEndRow; r++) {
      const sCol = this.detectOverlayStartCol(cells[r]);
      overlayStarts[r] = sCol;
      if (sCol < 80) {
        if (sCol < minOverlayCol) minOverlayCol = sCol;
        if (r < overlayRowMin) overlayRowMin = r;
        if (r > overlayRowMax) overlayRowMax = r;
      }
    }

    // Pass 1: Render dungeon tiles (clipped to dungeon band so 1.22x hero overhang never bleeds into bars)
    const vpW = (endCol - startCol + 1) * cellSize;
    const vpH = (endRow - startRow + 1) * cellH;
    ctx.save();
    ctx.beginPath();
    ctx.rect(offsetX, offsetY, vpW, vpH);
    ctx.clip();
    for (let r = startRow; r <= endRow; r++) {
      const row = cells[r];
      if (!row) continue;

      const textStartCol = overlayStarts[r];

      for (let c = startCol; c <= endCol; c++) {
        if (!isFollowView && c >= textStartCol) continue;

        const cell = row[c];
        if (!cell || cell.ch === 0 || cell.ch === 32 || cell.ch === 0xffff) continue;
        if (cell.ch >= 0x80) continue;

        const char = String.fromCharCode(cell.ch);
        const x = offsetX + (c - startCol) * cellSize;
        const y = offsetY + (r - startRow) * cellH;
        const sx = x + Math.floor((cellSize - spriteSize) / 2);
        const sy = y + Math.floor((cellH - spriteSize) * 0.72);

        // Custom tileset fallback if loaded
        if (this.customTilesetImage) {
          const map = this.customTileMap[char];
          if (map) {
            ctx.drawImage(
              this.customTilesetImage,
              map.col * this.customTileSize,
              map.row * this.customTileSize,
              this.customTileSize,
              this.customTileSize,
              x,
              y,
              cellSize,
              cellH
            );
            continue;
          }
        }

        // Walls '-' and '|' (DCSS 32x32 theme wall tile, fallback to auto-connecting wall)
        if (char === '-' || char === '|') {
          const dcssWall = this.getThemeSprite('wall');
          if (dcssWall) {
            ctx.drawImage(dcssWall, x, y, cellSize, cellH);
            continue;
          }
          let mask = 0;
          if (this.isWallOrDoor(cells, r - 1, c)) mask |= 1;
          if (this.isWallOrDoor(cells, r, c + 1)) mask |= 2;
          if (this.isWallOrDoor(cells, r + 1, c)) mask |= 4;
          if (this.isWallOrDoor(cells, r, c - 1)) mask |= 8;
          if (mask === 0) {
            mask = char === '-' ? 10 : 5;
          }
          const wallTile = this.wallCache.get(mask);
          if (wallTile) {
            ctx.drawImage(wallTile, x, y, cellSize, cellH);
            continue;
          }
        }

        // Room floor '.' & Corridor '#'
        if (char === '.' || char === '#') {
          this.drawUnderlay(ctx, char === '#', x, y, cellSize, cellH, cells, r, c);
          continue;
        }

        // Door '+', Stairs '%', Trap '^'
        if (char === '+' || char === '%' || char === '^') {
          const kind: ThemeTileKind = char === '+' ? 'door' : char === '%' ? 'stairs' : 'trap';
          const dcssTile = this.getThemeSprite(kind);
          if (dcssTile) {
            this.drawUnderlay(ctx, this.isCorridorContext(cells, r, c), x, y, cellSize, cellH, cells, r, c);
            ctx.drawImage(dcssTile, x, y, cellSize, cellH);
            continue;
          }
        }

        // Hero '@' (SFC-style 1.22x portrait-derived sprite with subtle foot aura & idle bob)
        if (char === '@') {
          this.drawUnderlay(ctx, this.isCorridorContext(cells, r, c), x, y, cellSize, cellH, cells, r, c);
          const heroImg = spriteAtlas.getLoadedImage(getHeroSpriteUrl(this.heroSkin));
          if (heroImg) {
            ctx.save();
            // Soft warm foot aura ring so the player stands out immediately on any dungeon theme
            ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
            ctx.beginPath();
            ctx.ellipse(x + cellSize * 0.5, y + cellH * 0.88, cellSize * 0.44, cellH * 0.14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
            ctx.lineWidth = Math.max(1, spriteSize * 0.045);
            ctx.stroke();
            // Ground contact shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
            ctx.beginPath();
            ctx.ellipse(x + cellSize * 0.5, y + cellH * 0.9, cellSize * 0.34, cellH * 0.09, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            const drawSize = Math.round(spriteSize * 1.24);
            const dx = x - Math.floor((drawSize - cellSize) / 2);
            const bob = this.animFrame === 1 ? -Math.max(1, Math.round(spriteSize * 0.045)) : 0;
            const dy = y + cellH - drawSize + bob;
            ctx.drawImage(heroImg, dx, dy, drawSize, drawSize);
            continue;
          }
        }

        // Monsters 'A'-'Z' (DCSS 32x32 CC0 sprites with subtle idle bob & optional A-Z badge)
        if (char >= 'A' && char <= 'Z') {
          this.drawUnderlay(ctx, this.isCorridorContext(cells, r, c), x, y, cellSize, cellH, cells, r, c);
          const monImg = spriteAtlas.getLoadedImage(getMonsterSpriteUrl(char));
          if (monImg) {
            const bob = this.animFrame === 1 ? -1 : 0;
            ctx.drawImage(monImg, sx, sy + bob, spriteSize, spriteSize);
            if (this.showMonsterLetters) {
              this.drawMonsterBadge(ctx, char, x, y + (cellH - cellSize), cellSize);
            }
            continue;
          }
        }

        // Items (DCSS 32x32 CC0 sprites)
        const itemUrl = getItemSpriteUrl(char);
        if (itemUrl) {
          this.drawUnderlay(ctx, this.isCorridorContext(cells, r, c), x, y, cellSize, cellH, cells, r, c);
          const itemImg = spriteAtlas.getLoadedImage(itemUrl);
          if (itemImg) {
            ctx.drawImage(itemImg, sx, sy, spriteSize, spriteSize);
            continue;
          }
        }

        const tilePair = this.tileCache.get(char);
        if (tilePair) {
          const isMonster = char >= 'A' && char <= 'Z';
          const isEntity = char === '@' || isMonster || '*)[?!/=%^,:'.includes(char);

          if (isEntity) {
            this.drawUnderlay(ctx, this.isCorridorContext(cells, r, c), x, y, cellSize, cellH, cells, r, c);
          }

          const tile = tilePair[this.animFrame] || tilePair[0];
          if (isEntity) {
            ctx.drawImage(tile, sx, sy, spriteSize, spriteSize);
          } else {
            ctx.drawImage(tile, x, y, cellSize, cellH);
          }

          if (isMonster && this.showMonsterLetters) {
            this.drawMonsterBadge(ctx, char, x, y + (cellH - cellSize), cellSize);
          }
        } else {
          // Fallback ASCII glyph for any unexpected symbol
          ctx.fillStyle = '#08090e';
          ctx.fillRect(x, y, cellSize, cellH);
          ctx.fillStyle = '#f8fafc';
          ctx.font = `bold ${Math.floor(spriteSize * 0.72)}px "Courier New", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(char, x + cellSize / 2, y + cellH / 2);
        }
      }
    }

    ctx.restore();

    // Pass 2: Hover cell highlight & Blocked-move red flash
    if (
      hoveredCell &&
      hoveredCell.col >= startCol &&
      hoveredCell.col <= endCol &&
      hoveredCell.row >= startRow &&
      hoveredCell.row <= endRow &&
      hoveredCell.col < overlayStarts[hoveredCell.row]
    ) {
      const hx = offsetX + (hoveredCell.col - startCol) * cellSize;
      const hy = offsetY + (hoveredCell.row - startRow) * cellH;
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(hx + 1, hy + 1, cellSize - 2, cellH - 2);
      ctx.restore();
    }

    if (
      blockedFlashCell &&
      blockedFlashCell.col >= startCol &&
      blockedFlashCell.col <= endCol &&
      blockedFlashCell.row >= startRow &&
      blockedFlashCell.row <= endRow
    ) {
      const bx = offsetX + (blockedFlashCell.col - startCol) * cellSize;
      const by = offsetY + (blockedFlashCell.row - startRow) * cellH;
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.fillRect(bx, by, cellSize, cellH);
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(bx + 1, by + 1, cellSize - 2, cellH - 2);
      ctx.restore();
    }

    // Pass 3: Render in-dungeon text overlay (e.g., right-side inventory / identify list) cleanly
    if (minOverlayCol < 80 && overlayRowMax >= overlayRowMin) {
      if (isFollowView) {
        const lines: string[] = [];
        for (let r = overlayRowMin; r <= overlayRowMax; r++) {
          const row = cells[r];
          const sCol = overlayStarts[r];
          if (!row || sCol >= 80) continue;
          let str = '';
          for (let c = sCol; c < 80; c++) {
            const code = row[c]?.ch ?? 0;
            if (code === 0xffff) continue;
            str += code === 0 ? ' ' : String.fromCharCode(code);
          }
          const trimmed = str.trimEnd();
          if (trimmed.trim()) lines.push(trimmed);
        }
        if (lines.length > 0) {
          ctx.save();
          const maxCardH = vpH - 16;
          const lineH = Math.max(18, Math.min(24, Math.floor((maxCardH - 16) / lines.length)));
          const fontSize = Math.max(12, Math.min(16, lineH - 4));
          ctx.font = `bold ${fontSize}px "DotGothic16", "Courier New", monospace`;
          let maxTextW = 240;
          for (const line of lines) {
            maxTextW = Math.max(maxTextW, ctx.measureText(line).width);
          }
          const padX = 14;
          const padY = 10;
          const cardW = Math.min(vpW - 24, Math.ceil(maxTextW) + padX * 2);
          const cardH = Math.min(maxCardH, lines.length * lineH + padY * 2);
          const cardX = offsetX + vpW - cardW - 10;
          const cardY = offsetY + 8;

          ctx.fillStyle = 'rgba(9, 11, 20, 0.94)';
          ctx.fillRect(cardX, cardY, cardW, cardH);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cardX, cardY, cardW, cardH);

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const availW = cardW - padX * 2;
          lines.forEach((line, idx) => {
            const y = cardY + padY + idx * lineH + lineH / 2;
            ctx.fillStyle = line.includes(')') ? '#f8fafc' : '#fde68a';
            ctx.fillText(line, cardX + padX, y, availW);
          });
          ctx.restore();
        }
      } else {
        const panelX = offsetX + Math.max(0, minOverlayCol - startCol) * cellSize;
        const rowShift = overlayRowMin === 0 ? 1 : 0;
        const panelY = offsetY + Math.max(0, overlayRowMin - startRow) * cellH;
        const panelW = offsetX + vpW - panelX;
        const panelH = (overlayRowMax - overlayRowMin + 1) * cellH;

        ctx.save();
        ctx.fillStyle = 'rgba(9, 11, 20, 0.94)';
        ctx.fillRect(panelX - 4, panelY - 2, panelW + 4, panelH + 4);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.strokeRect(panelX - 4, panelY - 2, panelW + 4, panelH + 4);

        const fontSize = Math.max(12, Math.floor(cellSize * 0.72));
        const asciiStep = Math.floor(cellSize * 0.56);

        for (let r = overlayRowMin; r <= overlayRowMax; r++) {
          const row = cells[r];
          const sCol = overlayStarts[r];
          if (!row || sCol >= 80) continue;

          const visualRow = r + rowShift;
          const y = offsetY + (visualRow - startRow) * cellH + cellH / 2;
          let drawX = panelX + 6;
          let c = sCol;

          while (c < 80) {
            const cell = row[c];
            const code = cell?.ch ?? 0;
            if (code === 0 || code === 0xffff) {
              drawX += asciiStep;
              c++;
              continue;
            }
            if (code === 32) {
              drawX += asciiStep;
              c++;
              continue;
            }

            if (code >= 0x80) {
              const ch = String.fromCharCode(code);
              ctx.fillStyle = '#f8fafc';
              ctx.font = `bold ${fontSize}px "DotGothic16", monospace`;
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(ch, drawX, y);
              drawX += fontSize + 1;
              c += 2;
            } else {
              const ch = String.fromCharCode(code);
              ctx.fillStyle = ch === ')' ? '#fbbf24' : '#e2e8f0';
              ctx.font = `bold ${fontSize}px "Courier New", monospace`;
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(ch, drawX, y);
              drawX += asciiStep;
              c++;
            }
          }
        }
        ctx.restore();
      }
    }
  }

  private drawMonsterBadge(
    ctx: CanvasRenderingContext2D,
    letter: string,
    x: number,
    y: number,
    cellSize: number
  ) {
    const badgeW = Math.max(10, Math.floor(cellSize * 0.42));
    const badgeH = Math.max(10, Math.floor(cellSize * 0.42));
    const bx = x + cellSize - badgeW;
    const by = y + cellSize - badgeH;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.fillRect(bx, by, badgeW, badgeH);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, badgeW - 1, badgeH - 1);

    ctx.fillStyle = '#fef08a';
    ctx.font = `bold ${Math.max(8, Math.floor(badgeH * 0.82))}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, bx + badgeW / 2, by + badgeH / 2 + 0.5);
  }
}
