/**
 * canvasRenderer.ts
 * Main Canvas Rendering Engine supporting:
 * - Modern Square Tile Mode (Full-Map 24x24 square grid OR Player-Follow Zoom 32x32 camera)
 * - Classic 80x24 CUI Terminal ASCII Mode
 * - Automatic full-text fallback for Tombstone, Help, Options, Scores, and Inventory Overlays
 * - Hover cell highlight & accurate pointer-to-cell mapping across all modes
 */

import { AsciiRenderer, RogueCellData } from './asciiRenderer';
import { TileRenderer, TileViewport } from './tileRenderer';
import { spriteAtlas } from './spriteAtlas';

export type RenderMode = 'tile' | 'ascii';
export type CameraMode = 'full' | 'follow';

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private asciiRenderer: AsciiRenderer;
  private tileRenderer: TileRenderer;
  private renderMode: RenderMode = 'tile';
  private cameraMode: CameraMode = 'full';
  private lastCells: RogueCellData[][] | null = null;
  private animInterval: number | null = null;
  private hoveredCell: { col: number; row: number } | null = null;
  private blockedFlashCell: { col: number; row: number } | null = null;
  private blockedFlashTimer: number | null = null;
  private playerPos: { col: number; row: number } | null = null;
  private lastPlayerPos: { col: number; row: number } | null = null;
  private activeViewport: TileViewport | null = null;
  private isCurrentlySpecialScreen = false;
  private popups: Array<{ col: number; row: number; text: string; color: string; startMs: number; durationMs: number }> = [];
  private damageFlashUntil = 0;
  private hitFlashUntil = 0;
  private fxRafId: number | null = null;
  private unsubscribeAtlas: (() => void) | null = null;

  // Dynamic follow-camera grid (adapts to portrait phones vs landscape/desktop)
  private followCols = 36;
  private followRows = 18;

  // Classic 80x24 grid
  public readonly cols = 80;
  public readonly rows = 24;

  // Bar heights in Tile Mode
  private readonly topBarH = 34;
  private readonly bottomBarH = 34;

  // Current ASCII cell dimensions
  public cellW = 16;
  public cellH = 32;

  constructor(canvasId: string) {
    this.canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d', { alpha: false })!;
    this.asciiRenderer = new AsciiRenderer();
    this.tileRenderer = new TileRenderer();

    this.applyCanvasResolution();
    this.setupResizeHandler();
    this.startAnimationLoop();
    this.unsubscribeAtlas = spriteAtlas.subscribe(() => {
      if (this.lastCells && this.renderMode === 'tile' && !this.isCurrentlySpecialScreen) {
        this.renderFrame(this.lastCells);
      }
    });
  }

  public setRenderMode(mode: RenderMode) {
    this.renderMode = mode;
    this.applyCanvasResolution();
    this.resizeToFit();
    if (this.lastCells) {
      this.renderFrame(this.lastCells);
    }
  }

  public getRenderMode(): RenderMode {
    return this.renderMode;
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.applyCanvasResolution();
    this.resizeToFit();
    if (this.lastCells) {
      this.renderFrame(this.lastCells);
    }
  }

  public getCameraMode(): CameraMode {
    return this.cameraMode;
  }

  public setShowMonsterLetters(show: boolean) {
    this.tileRenderer.setShowMonsterLetters(show);
    if (this.lastCells) {
      this.renderFrame(this.lastCells);
    }
  }

  public getShowMonsterLetters(): boolean {
    return this.tileRenderer.getShowMonsterLetters();
  }

  public setHeroSkin(skinId: import('../data/achievementsData').HeroSkinId) {
    this.tileRenderer.setHeroSkin(skinId);
    if (this.lastCells) {
      this.renderFrame(this.lastCells);
    }
  }

  public setDungeonTheme(themeId: import('../data/achievementsData').DungeonThemeId) {
    this.tileRenderer.setDungeonTheme(themeId);
    if (this.lastCells) {
      this.renderFrame(this.lastCells);
    }
  }

  public setHoveredCell(cell: { col: number; row: number } | null) {
    const same =
      (this.hoveredCell === null && cell === null) ||
      (this.hoveredCell !== null &&
        cell !== null &&
        this.hoveredCell.col === cell.col &&
        this.hoveredCell.row === cell.row);
    if (same) return;

    this.hoveredCell = cell;
    if (this.lastCells && this.renderMode === 'tile') {
      this.renderFrame(this.lastCells);
    }
  }

  /** Briefly flash a red outline on an unreachable clicked tile. */
  public flashBlockedCell(col: number, row: number) {
    if (this.blockedFlashTimer !== null) {
      clearTimeout(this.blockedFlashTimer);
    }
    this.blockedFlashCell = { col, row };
    if (this.lastCells && this.renderMode === 'tile') {
      this.renderFrame(this.lastCells);
    }
    this.blockedFlashTimer = window.setTimeout(() => {
      this.blockedFlashTimer = null;
      this.blockedFlashCell = null;
      if (this.lastCells && this.renderMode === 'tile') {
        this.renderFrame(this.lastCells);
      }
    }, 320);
  }

  public triggerPopup(col: number, row: number, text: string, color = '#fbbf24', durationMs = 750) {
    if (this.renderMode !== 'tile') return;
    const now = performance.now();
    // Stagger simultaneous popups at the same tile so HIT! and 撃破! don't overlap
    const sameTileCount = this.popups.filter(
      (p) => p.col === col && p.row === row && now - p.startMs < 350
    ).length;
    this.popups.push({
      col,
      row: row - sameTileCount * 0.65,
      text,
      color,
      startMs: now,
      durationMs,
    });
    if (this.popups.length > 10) this.popups.shift();
    this.ensureFxLoop();
  }

  public triggerDamageFlash() {
    if (this.renderMode !== 'tile') return;
    this.damageFlashUntil = performance.now() + 240;
    this.ensureFxLoop();
  }

  public triggerHitFlash() {
    if (this.renderMode !== 'tile') return;
    this.hitFlashUntil = performance.now() + 140;
    this.ensureFxLoop();
  }

  private ensureFxLoop() {
    if (this.fxRafId !== null) return;
    const step = () => {
      const now = performance.now();
      this.popups = this.popups.filter((p) => now - p.startMs < p.durationMs);
      const active = this.popups.length > 0 || now < this.damageFlashUntil || now < this.hitFlashUntil;
      if (this.lastCells && this.renderMode === 'tile') {
        this.renderFrame(this.lastCells);
      }
      if (active) {
        this.fxRafId = requestAnimationFrame(step);
      } else {
        this.fxRafId = null;
      }
    };
    this.fxRafId = requestAnimationFrame(step);
  }

  public getCellData(col: number, row: number): RogueCellData | null {
    if (!this.lastCells) return null;
    return this.lastCells[row]?.[col] ?? null;
  }

  public isSpecialScreen(): boolean {
    return this.isCurrentlySpecialScreen;
  }

  /** Inventory-style text overlay over the dungeon (any render mode). */
  public hasTextOverlay(): boolean {
    return this.lastCells ? this.tileRenderer.hasTextOverlay(this.lastCells) : false;
  }

  /** Retained for caller compatibility; follow zoom now stays steady on all overlays. */
  public setSuppressOverlayZoomOut(_suppress: boolean) {}

  public destroy() {
    if (this.animInterval !== null) {
      clearInterval(this.animInterval);
      this.animInterval = null;
    }
    if (this.unsubscribeAtlas) {
      this.unsubscribeAtlas();
      this.unsubscribeAtlas = null;
    }
  }

  private updateFollowGridForContainer(contW: number, contH: number): boolean {
    const aspect = contH > 0 ? contW / contH : 1.78;
    let nextCols = 36;
    let nextRows = 18;
    if (aspect < 1.1) {
      // Portrait / near-square mobile: keep tiles large and finger-friendly (~25-28px on screen)
      nextRows = Math.min(22, Math.max(15, Math.round(contH / 28)));
      nextCols = Math.min(24, Math.max(13, Math.round(nextRows * aspect)));
    } else if (aspect < 1.45) {
      // Tablet / compact landscape
      nextRows = 18;
      nextCols = Math.min(32, Math.max(22, Math.round(nextRows * aspect)));
    }
    if (nextCols !== this.followCols || nextRows !== this.followRows) {
      this.followCols = nextCols;
      this.followRows = nextRows;
      return true;
    }
    return false;
  }

  private applyCanvasResolution() {
    if (this.renderMode === 'ascii') {
      this.canvas.width = 1280;
      this.canvas.height = 768;
      this.cellW = 16;
      this.cellH = 32;
    } else if (this.cameraMode === 'follow') {
      // Responsive cols x rows of crisp 32x32 square tiles + top/bottom bars
      this.canvas.width = this.followCols * 32;
      this.canvas.height = this.topBarH + this.followRows * 32 + this.bottomBarH;
    } else {
      // Full 80 cols x 22 rows of tall 24x40 classic-proportioned RPG tiles + top/bottom bars
      this.canvas.width = 80 * 24; // 1920
      this.canvas.height = this.topBarH + 22 * 40 + this.bottomBarH; // 948
    }
  }

  private startAnimationLoop() {
    let frame = 0;
    this.animInterval = window.setInterval(() => {
      if (this.renderMode === 'tile' && this.lastCells && !this.isCurrentlySpecialScreen) {
        frame = (frame + 1) % 2;
        this.tileRenderer.setAnimFrame(frame);
        this.renderFrame(this.lastCells);
      }
    }, 450);
  }

  public resizeToFit() {
    const container = document.getElementById('canvas-container') || this.canvas.parentElement;
    if (!container) return;

    const leftCol = document.getElementById('left-stage-column');
    const logPanel = document.getElementById('message-log-panel');
    const quickBar = document.getElementById('mobile-quick-bar');
    const logVisible = !!logPanel && !logPanel.classList.contains('hidden');
    const logExpanded = !!logPanel && logPanel.dataset.expanded === 'true';
    const quickBarH = quickBar ? quickBar.getBoundingClientRect().height : 0;

    const style = window.getComputedStyle(container);
    const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);

    const contW = Math.max(0, container.clientWidth - padX);
    let contH: number;
    if (leftCol && leftCol.clientHeight > 0) {
      const reserveLog = logVisible ? (logExpanded ? 208 : 82) : 0;
      contH = Math.max(160, leftCol.clientHeight - reserveLog - quickBarH - padY);
    } else {
      contH = Math.max(0, container.clientHeight - padY);
    }
    if (contW <= 0 || contH <= 0) return;

    if (this.renderMode === 'tile' && this.cameraMode === 'follow') {
      if (this.updateFollowGridForContainer(contW, contH)) {
        this.applyCanvasResolution();
        if (this.lastCells) { this.renderFrame(this.lastCells); }
      }
    }

    const targetAspect = this.canvas.width / this.canvas.height;
    let newW = contW;
    let newH = contW / targetAspect;

    if (newH > contH) {
      newH = contH;
      newW = contH * targetAspect;
    }

    this.canvas.style.width = `${Math.floor(newW)}px`;
    this.canvas.style.height = `${Math.floor(newH)}px`;
  }

  private setupResizeHandler() {
    const resize = () => this.resizeToFit();
    window.addEventListener('resize', resize);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.resizeToFit());
      const leftCol = document.getElementById('left-stage-column');
      const container = document.getElementById('canvas-container');
      if (leftCol) ro.observe(leftCol);
      if (container) ro.observe(container);
    }
    setTimeout(resize, 50);
  }

  public getCellAtCanvasPosition(clientX: number, clientY: number): { col: number; row: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;

    const canvasX = (clientX - rect.left) * scaleX;
    const canvasY = (clientY - rect.top) * scaleY;

    if (this.renderMode === 'ascii' || !this.activeViewport || this.isCurrentlySpecialScreen) {
      const col = Math.floor(canvasX / (this.canvas.width / this.cols));
      const row = Math.floor(canvasY / (this.canvas.height / this.rows));
      if (col >= 0 && col < this.cols && row >= 0 && row < this.rows) {
        return { col, row };
      }
      return null;
    }

    const vp = this.activeViewport;
    const relX = canvasX - vp.offsetX;
    const relY = canvasY - vp.offsetY;
    if (relX < 0 || relY < 0) return null;

    const cellH = vp.cellH ?? vp.cellSize;
    const col = vp.startCol + Math.floor(relX / vp.cellSize);
    const row = vp.startRow + Math.floor(relY / cellH);

    if (col >= vp.startCol && col <= vp.endCol && row >= vp.startRow && row <= vp.endRow) {
      return { col, row };
    }
    return null;
  }

  private locatePlayer(cells: RogueCellData[][]) {
    this.playerPos = null;
    for (let r = 1; r <= 22; r++) {
      const row = cells[r];
      if (!row) continue;
      for (let c = 0; c < 80; c++) {
        if (row[c] && (row[c].ch & 0xff) === 64) {
          this.playerPos = { col: c, row: r };
          this.lastPlayerPos = { col: c, row: r };
          return;
        }
      }
    }
  }

  private computeTileViewport(_cells: RogueCellData[][]): TileViewport {
    const anchorPos = this.playerPos || this.lastPlayerPos;

    // Follow Camera always stays smoothly zoomed around the player (never snaps to full-map on overlays)
    if (this.cameraMode === 'follow' && anchorPos) {
      const viewCols = this.followCols;
      const viewRows = this.followRows;
      const cellSize = 32;

      let startCol = anchorPos.col - Math.floor(viewCols / 2);
      startCol = Math.max(0, Math.min(80 - viewCols, startCol));

      let startRow = anchorPos.row - Math.floor(viewRows / 2);
      startRow = Math.max(1, Math.min(23 - viewRows, startRow));

      return {
        startCol,
        endCol: startCol + viewCols - 1,
        startRow,
        endRow: startRow + viewRows - 1,
        offsetX: 0,
        offsetY: this.topBarH,
        cellSize,
      };
    }

    // Standard full-map tile viewport (80x22 @ 24x40 to fill desktop vertical space cleanly)
    return {
      startCol: 0,
      endCol: 79,
      startRow: 1,
      endRow: 22,
      offsetX: 0,
      offsetY: this.topBarH,
      cellSize: 24,
      cellH: 40,
    };
  }

  /**
   * Render a complete 80x24 frame
   */
  public renderFrame(cells: RogueCellData[][]) {
    this.lastCells = cells;
    this.locatePlayer(cells);

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Clear background
    ctx.fillStyle = this.renderMode === 'tile' ? this.tileRenderer.getVoidBg() : '#08090e';
    ctx.fillRect(0, 0, w, h);

    if (this.renderMode === 'ascii') {
      // Still detect help/options/etc. so click-navigation, tooltips and
      // the message log do not treat them as dungeon screens.
      this.isCurrentlySpecialScreen = this.tileRenderer.isSpecialTextScreen(cells);
      this.activeViewport = null;
      this.renderMessageBar(ctx, cells[0], this.cellH);
      this.asciiRenderer.render(ctx, cells, this.cellW, this.cellH, 1, 22);
      this.renderStatusBar(ctx, cells[23], 23 * this.cellH, this.cellH);
      return;
    }

    // Modern Square Tile Mode
    this.isCurrentlySpecialScreen = this.tileRenderer.isSpecialTextScreen(cells);

    if (this.isCurrentlySpecialScreen) {
      this.activeViewport = null;
      // Render full-text screens (Tombstone, Help, Options, Discovered, High Scores) cleanly as terminal text
      this.renderMessageBar(ctx, cells[0], this.topBarH);
      const availH = h - this.topBarH - this.bottomBarH;
      const textCellH = Math.floor(availH / 22);
      const textCellW = Math.min(Math.floor(w / 80), Math.floor(textCellH * 0.62));
      const padX = Math.floor((w - textCellW * 80) / 2);

      ctx.save();
      ctx.translate(padX, this.topBarH - textCellH);
      this.asciiRenderer.render(ctx, cells, textCellW, textCellH, 1, 22);
      ctx.restore();

      this.renderStatusBar(ctx, cells[23], h - this.bottomBarH, this.bottomBarH);
      return;
    }

    // Standard dungeon rendering with square tiles
    if (this.tileRenderer.hasRow0Overlay(cells)) {
      this.renderMessageBarText(ctx, '持ち物一覧（Space キーで閉じる）', this.topBarH);
    } else {
      this.renderMessageBar(ctx, cells[0], this.topBarH);
    }
    const viewport = this.computeTileViewport(cells);
    this.activeViewport = viewport;

    const now = performance.now();
    const shaking = now < this.damageFlashUntil;
    ctx.save();
    if (shaking) {
      const mag = ((this.damageFlashUntil - now) / 240) * 3.5;
      const sx = (Math.random() - 0.5) * 2 * mag;
      const sy = (Math.random() - 0.5) * 2 * mag;
      ctx.translate(sx, sy);
    }
    this.tileRenderer.render(ctx, cells, viewport, this.hoveredCell, this.blockedFlashCell);
    this.renderVisualEffects(ctx, viewport, now);
    ctx.restore();

    this.renderStatusBar(ctx, cells[23], h - this.bottomBarH, this.bottomBarH);
  }

  private renderVisualEffects(ctx: CanvasRenderingContext2D, vp: TileViewport, now: number) {
    if (now < this.damageFlashUntil) {
      const alpha = ((this.damageFlashUntil - now) / 240) * 0.28;
      ctx.save();
      ctx.fillStyle = `rgba(220, 38, 38, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, this.topBarH, this.canvas.width, this.canvas.height - this.topBarH - this.bottomBarH);
      ctx.restore();
    } else if (now < this.hitFlashUntil) {
      const alpha = ((this.hitFlashUntil - now) / 140) * 0.08;
      ctx.save();
      ctx.fillStyle = `rgba(251, 191, 36, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, this.topBarH, this.canvas.width, this.canvas.height - this.topBarH - this.bottomBarH);
      ctx.restore();
    }

    const vpCellH = vp.cellH ?? vp.cellSize;
    for (const p of this.popups) {
      const t = Math.min(1, (now - p.startMs) / p.durationMs);
      if (p.col < vp.startCol || p.col > vp.endCol || p.row < vp.startRow || p.row > vp.endRow) continue;
      const px = vp.offsetX + (p.col - vp.startCol + 0.5) * vp.cellSize;
      const py = vp.offsetY + (p.row - vp.startRow) * vpCellH - t * (vpCellH * 0.9);
      const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      const fontSize = Math.max(13, Math.floor(vp.cellSize * 0.58));
      ctx.font = `bold ${fontSize}px "DotGothic16", "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
      ctx.strokeText(p.text, px, py);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, px, py);
      ctx.restore();
    }
  }

  private drawFittedBarText(
    ctx: CanvasRenderingContext2D,
    text: string,
    y: number,
    color: string,
    baseFontSize: number
  ) {
    const padX = 14;
    const maxW = Math.max(120, this.canvas.width - padX * 2);
    let fontSize = baseFontSize;
    ctx.font = `bold ${fontSize}px "DotGothic16", sans-serif`;
    const measured = ctx.measureText(text).width;
    if (measured > maxW && measured > 0) {
      fontSize = Math.max(11, Math.floor(baseFontSize * (maxW / measured)));
      ctx.font = `bold ${fontSize}px "DotGothic16", sans-serif`;
    }
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, padX, y, maxW);
  }

  private renderMessageBarText(ctx: CanvasRenderingContext2D, text: string, barH: number) {
    ctx.fillStyle = '#14172b';
    ctx.fillRect(0, 0, this.canvas.width, barH);
    ctx.fillStyle = '#262b47';
    ctx.fillRect(0, barH - 1, this.canvas.width, 1);

    if (!text.trim()) return;
    const baseFontSize = this.canvas.width >= 1600 ? 20 : 16;
    this.drawFittedBarText(ctx, text, barH / 2, '#fbbf24', baseFontSize);
  }

  private renderMessageBar(ctx: CanvasRenderingContext2D, row: RogueCellData[] | undefined, barH: number) {
    this.renderMessageBarText(ctx, row ? this.extractRowString(row) : '', barH);
  }

  private renderStatusBar(
    ctx: CanvasRenderingContext2D,
    row: RogueCellData[] | undefined,
    y: number,
    barH: number
  ) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, y, this.canvas.width, barH);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, y, this.canvas.width, 1);

    if (!row) return;
    const str = this.extractRowString(row);
    if (!str.trim()) return;

    const baseFontSize = this.canvas.width >= 1600 ? 19 : 15;
    this.drawFittedBarText(ctx, str, y + barH / 2, '#38bdf8', baseFontSize);
  }

  public extractRowString(row: RogueCellData[] | undefined): string {
    if (!row) return '';
    let lastValid = row.length - 1;
    while (
      lastValid >= 0 &&
      (row[lastValid]?.ch === 0 || row[lastValid]?.ch === 32 || row[lastValid]?.ch === 0xffff)
    ) {
      lastValid--;
    }
    if (lastValid < 0) return '';

    let res = '';
    for (let c = 0; c <= lastValid; c++) {
      const code = row[c]?.ch ?? 0;
      if (code === 0xffff) continue;
      if (code === 0) {
        res += ' ';
      } else {
        res += String.fromCharCode(code);
      }
    }
    return res;
  }
}
