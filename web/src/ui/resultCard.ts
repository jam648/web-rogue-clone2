/**
 * resultCard.ts
 * Generates a rich 1200x630 PNG Result Card on HTML5 Canvas for X (Twitter) sharing.
 * Reflects the player's equipped Hero Skin, Card Frame, Title, achievement count,
 * run stats, and live site URL.
 */

import { ScoreRecord } from '../storage/saveManager';
import {
  CARD_FRAMES,
  CardFrameId,
  HERO_SKINS,
  HeroSkinId,
  SITE_SHARE_URL,
} from '../data/achievementsData';
import { ITEM_SPRITES } from '../renderer/pixelSprites';
import { drawGridToContext, getHeroPortraitGrid32 } from '../renderer/heroSprites';
import { getItemSpriteUrl, getPortraitUrl, spriteAtlas } from '../renderer/spriteAtlas';

export async function preloadResultCardAssets(heroSkin: HeroSkinId): Promise<void> {
  const amuletUrl = getItemSpriteUrl(',');
  await Promise.all([
    spriteAtlas.ensureImageLoaded(getPortraitUrl(heroSkin)),
    amuletUrl ? spriteAtlas.ensureImageLoaded(amuletUrl) : Promise.resolve(null),
  ]);
}

export interface ResultCardOptions {
  record: ScoreRecord;
  heroSkin: HeroSkinId;
  cardFrame: CardFrameId;
  titleName: string;
  unlockedAchievements: number;
  totalAchievements: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  palette: Record<string, string>,
  x0: number,
  y0: number,
  scale: number
) {
  for (let ry = 0; ry < grid.length; ry++) {
    const row = grid[ry];
    for (let rx = 0; rx < row.length; rx++) {
      const ch = row[rx];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x0 + rx * scale, y0 + ry * scale, scale, scale);
    }
  }
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) {
    s = s.slice(0, -1);
  }
  return `${s}…`;
}

export function renderResultCardCanvas(opts: ResultCardOptions): HTMLCanvasElement {
  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const frame = CARD_FRAMES.find((f) => f.id === opts.cardFrame) || CARD_FRAMES[0];
  const skin = HERO_SKINS.find((s) => s.id === opts.heroSkin) || HERO_SKINS[0];
  const isVictory = opts.record.reason.includes('生きて帰り');

  // 1. Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, frame.bgTop);
  grad.addColorStop(1, frame.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle checkerboard dungeon floor pattern
  const tile = 40;
  ctx.fillStyle = frame.gridFill;
  for (let gx = 0; gx < W; gx += tile) {
    for (let gy = 0; gy < H; gy += tile) {
      if (((gx / tile) + (gy / tile)) % 2 === 0) {
        ctx.fillRect(gx, gy, tile, tile);
      }
    }
  }

  // 2. Ornate double border + corner squares
  ctx.strokeStyle = frame.borderOuter;
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.strokeStyle = frame.borderInner;
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, W - 68, H - 68);

  ctx.fillStyle = frame.borderOuter;
  const corners: Array<[number, number]> = [
    [22, 22],
    [W - 22, 22],
    [22, H - 22],
    [W - 22, H - 22],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx - 7, cy - 7, 14, 14);
  }

  // 3. Left portrait panel (Hero Skin + Victory Amulet or Floor emblem)
  const bx = 62;
  const by = 78;
  const bw = 326;
  const bh = 474;
  ctx.fillStyle = 'rgba(6, 10, 20, 0.78)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = frame.borderInner;
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, bw, bh);

  // Soft radial glow behind hero
  const radGrad = ctx.createRadialGradient(bx + bw / 2, by + 205, 16, bx + bw / 2, by + 205, 130);
  radGrad.addColorStop(0, isVictory ? 'rgba(250, 204, 21, 0.34)' : 'rgba(96, 165, 250, 0.22)');
  radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = radGrad;
  ctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);

  // Outcome pill at top of portrait box
  const statusLabel = isVictory ? '★ 魔除け帰還 ★' : 'R.I.P. 冒険の記録';
  ctx.font = 'bold 20px "DotGothic16", "Hiragino Kaku Gothic ProN", sans-serif';
  const statusW = ctx.measureText(statusLabel).width + 32;
  const statusX = bx + (bw - statusW) / 2;
  drawRoundedRect(ctx, statusX, by + 22, statusW, 38, 8);
  ctx.fillStyle = isVictory ? 'rgba(180, 83, 9, 0.55)' : 'rgba(127, 29, 29, 0.55)';
  ctx.fill();
  ctx.strokeStyle = isVictory ? '#facc15' : '#f87171';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = isVictory ? '#fef08a' : '#fecaca';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(statusLabel, bx + bw / 2, by + 41);

  // Subtle pedestal shadow under hero portrait
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(bx + bw / 2, by + 318, 92, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw high-detail 256x256 pixel-art Hero portrait (fallback to 32x32 grid if not loaded)
  const portraitImg = spriteAtlas.getLoadedImage(getPortraitUrl(skin.id));
  if (portraitImg) {
    const pSize = 248;
    const px = bx + Math.floor((bw - pSize) / 2);
    const py = by + 72;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(portraitImg, px, py, pSize, pSize);
    ctx.restore();
  } else {
    const portrait = getHeroPortraitGrid32(skin.id);
    const heroScale = 7;
    const hx = bx + Math.floor((bw - 32 * heroScale) / 2);
    const hy = by + 84;
    drawGridToContext(ctx, portrait, hx, hy, heroScale);
  }

  // If victory, draw DCSS Amulet of Yendor next to hero
  if (isVictory) {
    const amuletUrl = getItemSpriteUrl(',');
    const amuletImg = amuletUrl ? spriteAtlas.getLoadedImage(amuletUrl) : null;
    if (amuletImg) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(amuletImg, bx + bw - 86, by + 246, 64, 64);
      ctx.restore();
    } else if (ITEM_SPRITES[',']) {
      drawPixelSprite(ctx, ITEM_SPRITES[','].frame0, ITEM_SPRITES[','].palette, bx + bw - 88, by + 240, 4);
    }
  }

  // Skin name + achievement counter at bottom of portrait box
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Hiragino Kaku Gothic ProN", sans-serif';
  ctx.fillStyle = frame.accent;
  ctx.fillText(skin.name, bx + bw / 2, by + 350);

  ctx.font = 'bold 17px "Courier New", monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(
    `実績 ${opts.unlockedAchievements} / ${opts.totalAchievements}`,
    bx + bw / 2,
    by + 392
  );

  ctx.font = '15px "Hiragino Kaku Gothic ProN", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`枠: ${frame.name}`, bx + bw / 2, by + 428);

  // 4. Right side: Header, Title, Adventurer Name, Big Score, Stats Grid, Reason, URL
  const rx = 428;
  const rw = W - rx - 62;

  // Game Title + Date
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 24px "Courier New", monospace';
  ctx.fillStyle = frame.accentSoft;
  ctx.fillText('ROGUE CLONE II (5.4.4J) WEB EDITION', rx, 108);

  ctx.textAlign = 'right';
  ctx.font = '18px "Courier New", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(opts.record.date, W - 62, 108);

  // Equipped Title Pill + Adventurer Name
  ctx.textAlign = 'left';
  const titleText = opts.titleName ? `《${opts.titleName}》` : '《名もなき冒険者》';
  ctx.font = 'bold 21px "Hiragino Kaku Gothic ProN", sans-serif';
  const tw = ctx.measureText(titleText).width + 26;
  drawRoundedRect(ctx, rx, 126, tw, 36, 7);
  ctx.fillStyle = frame.badgeBg;
  ctx.fill();
  ctx.strokeStyle = frame.borderOuter;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = frame.badgeText;
  ctx.textBaseline = 'middle';
  ctx.fillText(titleText, rx + 13, 144);

  // Adventurer name
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 46px "Hiragino Kaku Gothic ProN", sans-serif';
  ctx.fillStyle = '#f8fafc';
  const displayName = truncateText(ctx, opts.record.name || 'RODNEY', rw);
  ctx.fillText(displayName, rx, 222);

  // Divider
  ctx.fillStyle = frame.borderInner;
  ctx.fillRect(rx, 240, rw, 2);

  // 3-column Stats Cards (Score / Floor / Gold)
  const cardGap = 16;
  const cardW = Math.floor((rw - cardGap * 2) / 3);
  const cardY = 262;
  const cardH = 122;

  const stats: Array<{ label: string; value: string; color: string }> = [
    {
      label: '最終得点 (SCORE)',
      value: `${opts.record.score.toLocaleString()}`,
      color: frame.accent,
    },
    {
      label: '到達階層 (FLOOR)',
      value: `地下 ${opts.record.level} 階`,
      color: '#7dd3fc',
    },
    {
      label: '獲得金塊 (GOLD)',
      value: `${opts.record.gold.toLocaleString()} G`,
      color: '#fde047',
    },
  ];

  stats.forEach((st, idx) => {
    const cx = rx + idx * (cardW + cardGap);
    drawRoundedRect(ctx, cx, cardY, cardW, cardH, 10);
    ctx.fillStyle = 'rgba(9, 14, 26, 0.78)';
    ctx.fill();
    ctx.strokeStyle = frame.borderInner;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = 'bold 16px "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(st.label, cx + 18, cardY + 36);

    ctx.font = 'bold 34px "Courier New", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillStyle = st.color;
    const fitted = truncateText(ctx, st.value, cardW - 36);
    ctx.fillText(fitted, cx + 18, cardY + 90);
  });

  // Outcome / Cause of death box
  const reasonY = 406;
  const reasonH = 92;
  drawRoundedRect(ctx, rx, reasonY, rw, reasonH, 10);
  ctx.fillStyle = 'rgba(9, 14, 26, 0.72)';
  ctx.fill();
  ctx.strokeStyle = isVictory ? 'rgba(250, 204, 21, 0.65)' : 'rgba(248, 113, 113, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = 'bold 17px "Hiragino Kaku Gothic ProN", sans-serif';
  ctx.fillStyle = isVictory ? '#fde047' : '#f87171';
  ctx.fillText(isVictory ? '結末' : '死因', rx + 20, reasonY + 32);

  ctx.font = 'bold 24px "Hiragino Kaku Gothic ProN", sans-serif';
  ctx.fillStyle = '#f1f5f9';
  const reasonText = truncateText(ctx, opts.record.reason || '運命の洞窟で力尽きた。', rw - 40);
  ctx.fillText(reasonText, rx + 20, reasonY + 70);

  // Footer URL & Hashtag
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillStyle = frame.accentSoft;
  ctx.fillText(SITE_SHARE_URL.replace(/^https?:\/\//, ''), rx, 544);

  ctx.textAlign = 'right';
  ctx.font = 'bold 20px "Hiragino Kaku Gothic ProN", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('#RogueCloneII #ローグ', W - 62, 544);

  return canvas;
}

export async function copyCanvasToClipboard(canvas: HTMLCanvasElement): Promise<boolean> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
    return false;
  }
  try {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

export async function canvasToPngFile(
  canvas: HTMLCanvasElement,
  filename: string
): Promise<File | null> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return null;
  return new File([blob], filename, { type: 'image/png' });
}

/* === REMOVABLE DEBUG MODE START === */
export type DebugShareModeOverride = 'auto' | 'mobile' | 'pc';
let debugShareModeOverride: DebugShareModeOverride = 'auto';
export function setDebugShareModeOverride(mode: DebugShareModeOverride) {
  debugShareModeOverride = mode;
}
/* === REMOVABLE DEBUG MODE END === */

export function canUseNativeImageShare(): boolean {
  if (debugShareModeOverride === 'mobile') return true;
  if (debugShareModeOverride === 'pc') return false;
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  const isMobileLike =
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  if (!isMobileLike) {
    return false;
  }
  try {
    const probe = new File([new Uint8Array(1)], 'probe.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string) {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
