/**
 * heroSprites.ts
 * High-detail 16x16 in-game hero sprites (2-frame idle animation) and
 * 32x32 16-bit-style pixel-art portraits for Result Cards & Cosmetics Preview.
 * Supports all 10 hero skins including 4 female archetypes
 * (女勇者, 姫騎士, 黒衣の魔女, 光の聖女).
 */

import { HERO_SKINS, HeroArchetype, HeroSkinId } from '../data/achievementsData';

interface PixelGrid {
  w: number;
  h: number;
  data: (string | null)[];
}

function createGrid(w: number, h: number): PixelGrid {
  return { w, h, data: new Array(w * h).fill(null) };
}

function px(g: PixelGrid, x: number, y: number, color: string | null) {
  if (x < 0 || y < 0 || x >= g.w || y >= g.h) return;
  g.data[y * g.w + x] = color;
}

function getPx(g: PixelGrid, x: number, y: number): string | null {
  if (x < 0 || y < 0 || x >= g.w || y >= g.h) return null;
  return g.data[y * g.w + x];
}

function rect(g: PixelGrid, x: number, y: number, w: number, h: number, color: string) {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      px(g, x + dx, y + dy, color);
    }
  }
}

function autoOutline(g: PixelGrid, outlineColor: string) {
  const copy = [...g.data];
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (copy[y * g.w + x] !== null) continue;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < g.w && ny < g.h && copy[ny * g.w + nx] !== null) {
          g.data[y * g.w + x] = outlineColor;
          break;
        }
      }
    }
  }
}

function gridToCanvas(g: PixelGrid, outSize: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = outSize;
  c.height = outSize;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const scale = outSize / g.w;
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const col = g.data[y * g.w + x];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(
        Math.floor(x * scale),
        Math.floor(y * scale),
        Math.ceil(scale),
        Math.ceil(scale)
      );
    }
  }
  return c;
}

export function drawGridToContext(
  ctx: CanvasRenderingContext2D,
  g: PixelGrid,
  x0: number,
  y0: number,
  scale: number
) {
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const col = g.data[y * g.w + x];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x0 + x * scale, y0 + y * scale, scale, scale);
    }
  }
}

function getSkinDef(skinId: HeroSkinId) {
  return HERO_SKINS.find((s) => s.id === skinId) || HERO_SKINS[0];
}

// ============================================================================
// 1. IN-GAME 16x16 HIGH-DETAIL SPRITES (2-frame idle animation)
// ============================================================================
function buildGameGrid16(
  archetype: HeroArchetype,
  p: Record<string, string>,
  frame: 0 | 1
): PixelGrid {
  const g = createGrid(16, 16);
  const bob = frame === 1 ? 1 : 0;

  const hair = p.r || p.h;
  const hairHi = p.R || p.H;
  const hairSh = p.d || p.b;

  // --- Cape / Back hair ---
  if (archetype === 'princess' || archetype === 'valkyrie') {
    // Flowing back hair & royal cape
    rect(g, 3, 5 + bob, 10, 6, hairSh);
    rect(g, 4, 6 + bob, 8, 5, hair);
    rect(g, 2, 7 + bob, 3, 5 + (frame === 1 ? 0 : 1), p.F);
    px(g, 2, 8 + bob, p.f);
    px(g, 3, 9 + bob, p.f);
  } else if (archetype === 'witch') {
    rect(g, 3, 6 + bob, 10, 5, hairSh);
    rect(g, 4, 6 + bob, 8, 5, hair);
  } else if (archetype === 'saint') {
    // White flowing veil behind head/shoulders
    rect(g, 3, 3 + bob, 10, 9, p.H);
    rect(g, 4, 4 + bob, 8, 8, p.h);
  } else {
    // Classic cape on left back
    rect(g, 2, 6 + bob, 3, 6, p.F);
    rect(g, 3, 7 + bob, 2, 4, p.f);
  }

  // --- Head / Face ---
  rect(g, 5, 4 + bob, 6, 4, p.s);
  rect(g, 5, 7 + bob, 6, 1, p.S);
  // Eyes
  if (archetype === 'valkyrie' || archetype === 'princess' || archetype === 'witch' || archetype === 'saint') {
    // Cute expressive 1x2 eyes
    px(g, 6, 5 + bob, p.e);
    px(g, 6, 6 + bob, p.e);
    px(g, 9, 5 + bob, p.e);
    px(g, 9, 6 + bob, p.e);
    // Subtle cheek blush
    if (p.c) {
      px(g, 5, 6 + bob, p.c);
      px(g, 10, 6 + bob, p.c);
    }
  } else if (archetype === 'knight') {
    // Visor slit
    rect(g, 5, 5 + bob, 6, 2, p.o);
    px(g, 6, 5 + bob, p.k);
    px(g, 9, 5 + bob, p.k);
  } else {
    px(g, 6, 5 + bob, p.e);
    px(g, 9, 5 + bob, p.e);
  }

  // --- Headgear / Hair ---
  if (archetype === 'adventurer') {
    rect(g, 4, 3 + bob, 8, 1, p.h);
    rect(g, 5, 2 + bob, 6, 1, p.H);
    rect(g, 6, 1 + bob, 4, 1, p.h);
    px(g, 10, 2 + bob, p.f); // feather
  } else if (archetype === 'knight') {
    rect(g, 4, 2 + bob, 8, 3, p.h);
    rect(g, 5, 2 + bob, 6, 1, p.H);
    rect(g, 6, 1 + bob, 4, 1, p.f); // crest plume
    px(g, 5, 1 + bob, p.F);
  } else if (archetype === 'mage') {
    rect(g, 3, 3 + bob, 10, 1, p.h);
    rect(g, 5, 2 + bob, 6, 1, p.H);
    rect(g, 6, 1 + bob, 4, 1, p.h);
    px(g, 7, 0 + bob, p.H);
    px(g, 8, 3 + bob, p.g);
  } else if (archetype === 'rogue') {
    rect(g, 4, 2 + bob, 8, 2, p.h);
    rect(g, 5, 1 + bob, 6, 1, p.H);
    rect(g, 4, 4 + bob, 1, 3, p.h);
    rect(g, 11, 4 + bob, 1, 3, p.h);
    rect(g, 5, 7 + bob, 6, 1, p.f); // bandana mask
  } else if (archetype === 'valkyrie') {
    // Ponytail + bangs + winged circlet
    rect(g, 5, 3 + bob, 6, 2, hair);
    rect(g, 6, 2 + bob, 4, 1, hairHi);
    px(g, 5, 5 + bob, hair);
    px(g, 10, 5 + bob, hair);
    // Side ponytail sweeping right-back
    rect(g, 3, 3 + bob, 2, 3, hair);
    px(g, 2, 4 + bob, hairHi);
    // Winged gold circlet
    rect(g, 5, 3 + bob, 6, 1, p.g);
    px(g, 4, 2 + bob, p.w);
    px(g, 11, 2 + bob, p.w);
  } else if (archetype === 'princess') {
    // Golden long hair + bangs + jeweled tiara
    rect(g, 4, 3 + bob, 8, 2, hair);
    rect(g, 5, 3 + bob, 6, 1, hairHi);
    px(g, 4, 5 + bob, hair);
    px(g, 11, 5 + bob, hair);
    // Crown tiara
    rect(g, 5, 2 + bob, 6, 1, p.g);
    px(g, 6, 1 + bob, p.g);
    px(g, 8, 1 + bob, p.k);
    px(g, 9, 1 + bob, p.g);
    px(g, 7, 2 + bob, p.f); // ruby gem
  } else if (archetype === 'witch') {
    // Wide-brimmed pointed witch hat
    rect(g, 2, 3 + bob, 12, 1, p.h);
    rect(g, 4, 2 + bob, 8, 1, p.H);
    rect(g, 5, 1 + bob, 5, 1, p.h);
    rect(g, 6, 0 + bob, 3, 1, p.H);
    rect(g, 6, 3 + bob, 4, 1, p.g); // hat band + buckle
    px(g, 4, 4 + bob, hair);
    px(g, 11, 4 + bob, hair);
  } else if (archetype === 'saint') {
    // White veil + golden circlet + silver bangs
    rect(g, 4, 2 + bob, 8, 2, p.H);
    rect(g, 5, 3 + bob, 6, 1, hair);
    rect(g, 6, 2 + bob, 4, 1, p.g);
    px(g, 7, 1 + bob, p.k);
    px(g, 8, 1 + bob, p.k);
  }

  // --- Torso / Dress / Armor ---
  if (archetype === 'princess' || archetype === 'witch' || archetype === 'saint') {
    // A-line dress / robe
    rect(g, 5, 8 + bob, 6, 3, p.t);
    rect(g, 6, 8 + bob, 4, 2, p.T);
    rect(g, 4, 11 + bob, 8, 2, p.t);
    rect(g, 5, 11 + bob, 6, 2, p.T);
    rect(g, 5, 10 + bob, 6, 1, p.g); // sash / belt
    if (archetype === 'saint') {
      rect(g, 7, 9 + bob, 2, 4, p.f); // stole
    }
  } else {
    // Tunic / armor + belt
    rect(g, 5, 8 + bob, 6, 4, p.t);
    rect(g, 6, 8 + bob, 4, 2, p.T);
    rect(g, 5, 11 + bob, 6, 1, p.g);
    if (archetype === 'valkyrie') {
      rect(g, 5, 8 + bob, 6, 1, p.f); // red scarf
    }
  }

  // --- Boots / Legs ---
  if (archetype !== 'witch' && archetype !== 'saint') {
    rect(g, 5, 13, 2, 2, p.b);
    rect(g, 9, 13, 2, 2, p.b);
  } else {
    rect(g, 5, 13, 6, 1, p.t);
    px(g, 6, 14, p.b);
    px(g, 9, 14, p.b);
  }

  // --- Weapon (Right hand, x=12..14) ---
  const wy = frame === 1 ? 1 : 0;
  if (archetype === 'mage' || archetype === 'witch' || archetype === 'saint') {
    // Magic staff
    rect(g, 13, 5 + wy, 1, 8, p.b);
    rect(g, 12, 3 + wy, 3, 2, p.k);
    px(g, 13, 2 + wy, p.w);
    px(g, 13, 4 + wy, p.g);
  } else if (archetype === 'rogue') {
    // Twin daggers
    rect(g, 12, 7 + wy, 1, 3, p.w);
    px(g, 12, 10 + wy, p.g);
    rect(g, 3, 8 + wy, 1, 3, p.w);
    px(g, 3, 11 + wy, p.g);
  } else {
    // Sword / Rapier
    rect(g, 13, 4 + wy, 1, 6, p.w);
    px(g, 13, 3 + wy, p.W);
    rect(g, 12, 9 + wy, 3, 1, p.g);
    px(g, 13, 10 + wy, p.b);
  }

  autoOutline(g, p.o);
  return g;
}

// ============================================================================
// 2. HIGH-DETAIL 32x32 16-BIT PIXEL PORTRAITS (Result Card & Cosmetics Preview)
// ============================================================================
function buildPortraitGrid32(archetype: HeroArchetype, p: Record<string, string>): PixelGrid {
  const g = createGrid(32, 32);

  const hair = p.r || p.h;
  const hairHi = p.R || p.H;
  const hairSh = p.d || p.b;
  const cheek = p.c || '#fca5a5';
  const isFemale =
    archetype === 'valkyrie' ||
    archetype === 'princess' ||
    archetype === 'witch' ||
    archetype === 'saint';

  // --- 1. Flowing Back Cape / Back Hair / Veil ---
  if (archetype === 'princess') {
    // Lush golden back hair waves
    rect(g, 7, 10, 18, 13, hairSh);
    rect(g, 8, 11, 16, 11, hair);
    rect(g, 6, 15, 3, 7, hair);
    rect(g, 23, 15, 3, 7, hair);
    rect(g, 9, 13, 2, 7, hairHi);
    rect(g, 21, 13, 2, 7, hairHi);
    // Crimson royal mantle behind
    rect(g, 5, 16, 4, 11, p.F);
    rect(g, 6, 17, 3, 9, p.f);
    rect(g, 23, 16, 3, 10, p.F);
  } else if (archetype === 'valkyrie') {
    // Sweeping side ponytail on left
    rect(g, 4, 8, 5, 9, hairSh);
    rect(g, 5, 9, 4, 7, hair);
    rect(g, 6, 9, 2, 5, hairHi);
    rect(g, 3, 12, 3, 6, hair);
    // Heroic red cape
    rect(g, 5, 16, 5, 11, p.F);
    rect(g, 6, 17, 4, 9, p.f);
    rect(g, 22, 16, 3, 9, p.F);
  } else if (archetype === 'witch') {
    // Long lilac/midnight wavy hair
    rect(g, 7, 11, 18, 12, hairSh);
    rect(g, 8, 12, 16, 10, hair);
    rect(g, 6, 14, 3, 8, hair);
    rect(g, 23, 14, 3, 8, hair);
    rect(g, 9, 14, 2, 6, hairHi);
  } else if (archetype === 'saint') {
    // Pure white sacred veil cascading down both sides
    rect(g, 6, 6, 20, 20, p.h);
    rect(g, 7, 7, 18, 18, p.H);
    rect(g, 5, 12, 3, 13, p.h);
    rect(g, 24, 12, 3, 13, p.h);
  } else {
    // Male adventurer/knight/mage/rogue cape
    rect(g, 5, 15, 6, 12, p.F);
    rect(g, 6, 16, 5, 10, p.f);
    rect(g, 4, 19, 3, 7, p.F);
    rect(g, 21, 16, 4, 10, p.F);
    rect(g, 21, 17, 3, 8, p.f);
  }

  // --- 2. Head & Face (x: 10..21, y: 8..16) ---
  rect(g, 10, 8, 12, 8, p.s);
  rect(g, 11, 16, 10, 1, p.S); // chin shadow
  rect(g, 10, 14, 12, 2, p.S);
  rect(g, 11, 9, 10, 5, p.s);

  // Neck
  rect(g, 14, 16, 4, 2, p.S);

  // Eyes & Expression
  if (isFemale) {
    // Expressive 2x3 anime-pixel eyes with white highlight
    rect(g, 12, 11, 2, 3, p.e);
    rect(g, 18, 11, 2, 3, p.e);
    px(g, 12, 11, '#ffffff');
    px(g, 18, 11, '#ffffff');
    // Colored iris tint at bottom of eye
    px(g, 13, 13, p.T);
    px(g, 19, 13, p.T);
    // Soft blush
    rect(g, 10, 14, 2, 1, cheek);
    rect(g, 20, 14, 2, 1, cheek);
    // Gentle smile
    rect(g, 15, 15, 2, 1, '#e11d48');
  } else if (archetype === 'knight') {
    // Metallic knight helmet face visor
    rect(g, 9, 7, 14, 9, p.h);
    rect(g, 10, 8, 12, 2, p.H);
    rect(g, 10, 11, 12, 3, p.o); // visor slit
    rect(g, 12, 12, 2, 1, p.k); // glowing eyes
    rect(g, 18, 12, 2, 1, p.k);
    rect(g, 12, 15, 8, 2, p.H); // chin guard
  } else if (archetype === 'rogue') {
    // Intense eyes + face mask
    rect(g, 12, 11, 2, 2, p.e);
    rect(g, 18, 11, 2, 2, p.e);
    rect(g, 10, 13, 12, 4, p.f); // bandana mask
    rect(g, 11, 14, 10, 2, p.F);
  } else {
    // Determined RPG hero eyes
    rect(g, 12, 11, 2, 2, p.e);
    rect(g, 18, 11, 2, 2, p.e);
    px(g, 12, 11, '#ffffff');
    px(g, 18, 11, '#ffffff');
    rect(g, 15, 15, 2, 1, p.b);
  }

  // --- 3. Headgear & Front Hair ---
  if (archetype === 'adventurer') {
    // Classic green adventurer cap with red feather
    rect(g, 9, 7, 14, 2, p.h);
    rect(g, 10, 5, 12, 2, p.H);
    rect(g, 11, 3, 9, 2, p.h);
    rect(g, 13, 2, 5, 1, p.H);
    rect(g, 10, 8, 12, 1, p.g); // gold hatband
    // Red feather
    rect(g, 20, 3, 2, 4, p.f);
    px(g, 21, 2, p.f);
    px(g, 20, 4, p.F);
    // Side hair tufts
    rect(g, 9, 9, 2, 4, p.b);
    rect(g, 21, 9, 2, 4, p.b);
  } else if (archetype === 'knight') {
    // Plumed helm crest
    rect(g, 13, 2, 6, 4, p.f);
    rect(g, 11, 3, 4, 3, p.F);
    rect(g, 14, 2, 4, 2, p.k);
    rect(g, 10, 6, 12, 2, p.H);
    rect(g, 15, 7, 2, 4, p.g); // central gold ridge
  } else if (archetype === 'mage') {
    // Tall pointed wizard hat
    rect(g, 6, 8, 20, 2, p.h);
    rect(g, 8, 6, 16, 2, p.H);
    rect(g, 10, 4, 12, 2, p.h);
    rect(g, 12, 2, 8, 2, p.H);
    rect(g, 14, 1, 4, 1, p.h);
    rect(g, 9, 8, 14, 1, p.g); // starry band
    px(g, 15, 8, p.k);
    px(g, 16, 8, p.k);
    rect(g, 9, 10, 2, 4, p.b);
    rect(g, 21, 10, 2, 4, p.b);
  } else if (archetype === 'rogue') {
    // Deep assassin hood
    rect(g, 8, 5, 16, 4, p.h);
    rect(g, 10, 3, 12, 2, p.H);
    rect(g, 8, 9, 3, 7, p.h);
    rect(g, 21, 9, 3, 7, p.h);
    rect(g, 9, 7, 14, 2, p.o); // shadow over brow
  } else if (archetype === 'valkyrie') {
    // Chestnut bangs + winged golden circlet
    rect(g, 9, 6, 14, 4, hair);
    rect(g, 11, 5, 10, 2, hairHi);
    rect(g, 9, 10, 2, 5, hair);
    rect(g, 21, 10, 2, 5, hair);
    px(g, 13, 10, hair);
    px(g, 16, 10, hair);
    px(g, 18, 10, hair);
    // Gold circlet with small white wings
    rect(g, 10, 7, 12, 2, p.g);
    rect(g, 15, 6, 2, 2, p.f); // crimson gem
    rect(g, 7, 5, 3, 2, p.w);
    px(g, 6, 4, p.w);
    rect(g, 22, 5, 3, 2, p.w);
    px(g, 25, 4, p.w);
  } else if (archetype === 'princess') {
    // Golden front bangs & side locks
    rect(g, 9, 6, 14, 4, hair);
    rect(g, 11, 6, 10, 2, hairHi);
    rect(g, 9, 10, 2, 7, hair);
    rect(g, 21, 10, 2, 7, hair);
    px(g, 12, 10, hairHi);
    px(g, 15, 10, hair);
    px(g, 19, 10, hairHi);
    // Jeweled golden tiara
    rect(g, 10, 5, 12, 2, p.g);
    rect(g, 11, 3, 2, 2, p.g);
    rect(g, 15, 2, 2, 3, p.g);
    rect(g, 19, 3, 2, 2, p.g);
    px(g, 15, 4, p.f);
    px(g, 16, 4, p.f); // central ruby
    px(g, 12, 5, p.k);
    px(g, 19, 5, p.k);
  } else if (archetype === 'witch') {
    // Iconic wide-brimmed witch hat with gold buckle & star
    rect(g, 4, 8, 24, 2, p.h);
    rect(g, 7, 6, 18, 2, p.H);
    rect(g, 10, 4, 12, 2, p.h);
    rect(g, 12, 2, 7, 2, p.H);
    rect(g, 14, 1, 4, 1, p.h);
    // Hat ribbon + gold buckle
    rect(g, 9, 7, 14, 2, p.f);
    rect(g, 14, 7, 4, 2, p.g);
    rect(g, 15, 7, 2, 1, p.k);
    // Wavy bangs framing face
    rect(g, 9, 10, 2, 6, hair);
    rect(g, 21, 10, 2, 6, hair);
    px(g, 12, 10, hair);
    px(g, 19, 10, hair);
  } else if (archetype === 'saint') {
    // White veil arch + golden halo circlet + silver bangs
    rect(g, 8, 4, 16, 4, p.H);
    rect(g, 10, 3, 12, 2, p.w);
    rect(g, 10, 6, 12, 2, p.g);
    rect(g, 15, 5, 2, 2, p.k); // forehead jewel
    // Faint golden halo arc behind head
    rect(g, 11, 1, 10, 1, p.k);
    px(g, 9, 2, p.g);
    px(g, 22, 2, p.g);
    // Silver-blonde bangs
    rect(g, 9, 8, 14, 2, hair);
    rect(g, 9, 10, 2, 6, hair);
    rect(g, 21, 10, 2, 6, hair);
    rect(g, 11, 8, 10, 1, hairHi);
  }

  // --- 4. Body / Armor / Dress (y: 17..27) ---
  if (archetype === 'princess') {
    // White-and-royal-blue dress armor with gold trim
    rect(g, 10, 17, 12, 5, p.t);
    rect(g, 11, 18, 10, 3, p.T);
    // Flared battle skirt
    rect(g, 8, 22, 16, 5, p.t);
    rect(g, 10, 22, 12, 4, p.T);
    rect(g, 13, 22, 6, 5, p.w); // central white pleat
    rect(g, 9, 21, 14, 1, p.g); // golden waist belt
    rect(g, 15, 18, 2, 3, p.g); // chest emblem
    rect(g, 8, 26, 16, 1, p.g); // hem trim
  } else if (archetype === 'valkyrie') {
    // Fitted breastplate + red scarf + battle skirt
    rect(g, 10, 17, 12, 2, p.f); // red scarf
    rect(g, 11, 17, 10, 1, p.F);
    rect(g, 10, 19, 12, 4, p.t);
    rect(g, 11, 19, 10, 3, p.T);
    rect(g, 10, 22, 12, 1, p.g); // belt
    rect(g, 9, 23, 14, 3, p.f); // red pleated battle skirt
    rect(g, 11, 23, 10, 2, p.F);
  } else if (archetype === 'witch') {
    // Layered gothic witch dress + corset + star hem
    rect(g, 10, 17, 12, 5, p.t);
    rect(g, 12, 18, 8, 3, p.T);
    rect(g, 8, 22, 16, 6, p.t);
    rect(g, 10, 22, 12, 5, p.T);
    rect(g, 10, 21, 12, 1, p.g);
    rect(g, 8, 27, 16, 1, p.f); // purple trim
    px(g, 12, 25, p.k);
    px(g, 19, 24, p.k);
  } else if (archetype === 'saint') {
    // Pure white & azure sacred robe with gold cross stole
    rect(g, 10, 17, 12, 5, p.t);
    rect(g, 11, 18, 10, 4, p.T);
    rect(g, 8, 22, 16, 6, p.t);
    rect(g, 10, 22, 12, 6, p.T);
    rect(g, 14, 17, 4, 11, p.f); // azure stole
    rect(g, 15, 19, 2, 7, p.g); // gold cross vertical
    rect(g, 13, 21, 6, 1, p.g); // gold cross horizontal
    rect(g, 8, 27, 16, 1, p.g);
  } else {
    // Adventurer / Knight / Mage / Rogue torso
    rect(g, 10, 17, 12, 7, p.t);
    rect(g, 11, 18, 10, 5, p.T);
    rect(g, 10, 23, 12, 2, p.g); // belt
    rect(g, 15, 23, 2, 2, p.k); // buckle
    if (archetype === 'knight') {
      // Shoulder pauldrons
      rect(g, 8, 17, 3, 4, p.H);
      rect(g, 21, 17, 3, 4, p.H);
    }
    if (archetype === 'mage') {
      // Long robe skirt
      rect(g, 9, 24, 14, 4, p.t);
      rect(g, 11, 24, 10, 4, p.T);
      rect(g, 9, 27, 14, 1, p.g);
    }
  }

  // --- 5. Boots / Legs (y: 26..30) ---
  if (archetype === 'witch' || archetype === 'saint' || archetype === 'mage') {
    rect(g, 11, 28, 4, 2, p.b);
    rect(g, 17, 28, 4, 2, p.b);
  } else {
    rect(g, 10, 26, 4, 4, p.b);
    rect(g, 18, 26, 4, 4, p.b);
    rect(g, 10, 26, 4, 1, p.g);
    rect(g, 18, 26, 4, 1, p.g);
  }

  // --- 6. Left-hand Shield / Offhand (x: 5..9) ---
  if (archetype === 'adventurer' || archetype === 'knight' || archetype === 'valkyrie') {
    rect(g, 5, 19, 5, 7, p.W);
    rect(g, 6, 20, 3, 5, p.w);
    rect(g, 7, 21, 1, 3, p.g); // emblem
    rect(g, 6, 22, 3, 1, p.g);
  }

  // --- 7. Right-hand Weapon / Staff (x: 24..28) ---
  if (archetype === 'mage' || archetype === 'witch' || archetype === 'saint') {
    // Ornate magic staff
    rect(g, 25, 10, 2, 18, p.b);
    rect(g, 25, 11, 1, 16, p.g);
    // Glowing orb / star head
    rect(g, 23, 6, 6, 5, p.g);
    rect(g, 24, 7, 4, 3, p.k);
    rect(g, 25, 8, 2, 1, '#ffffff');
    px(g, 25, 4, p.k);
    px(g, 26, 5, p.w);
    if (archetype === 'saint') {
      // Cross finial
      rect(g, 25, 4, 2, 7, p.g);
      rect(g, 23, 6, 6, 2, p.g);
      rect(g, 25, 6, 2, 2, '#ffffff');
    }
  } else if (archetype === 'rogue') {
    // Twin gleaming daggers
    rect(g, 25, 15, 2, 7, p.w);
    px(g, 25, 14, p.W);
    rect(g, 24, 21, 4, 1, p.g);
    rect(g, 25, 22, 2, 2, p.b);

    rect(g, 5, 16, 2, 7, p.w);
    px(g, 6, 15, p.W);
    rect(g, 4, 22, 4, 1, p.g);
    rect(g, 5, 23, 2, 2, p.b);
  } else if (archetype === 'princess') {
    // Slender silver rapier with ornate golden basket hilt
    rect(g, 26, 7, 1, 14, '#ffffff');
    rect(g, 25, 9, 1, 12, p.W);
    rect(g, 24, 20, 4, 2, p.g);
    px(g, 25, 19, p.k);
    rect(g, 25, 22, 2, 3, p.f);
  } else {
    // Broadsword / Greatsword
    rect(g, 25, 7, 2, 13, p.w);
    rect(g, 26, 8, 1, 12, p.W);
    px(g, 25, 6, '#ffffff');
    rect(g, 23, 20, 6, 2, p.g);
    rect(g, 25, 22, 2, 3, p.b);
    px(g, 25, 25, p.g);
  }

  autoOutline(g, p.o);
  return g;
}

const gameCanvasCache = new Map<string, HTMLCanvasElement>();
const portraitGridCache = new Map<string, PixelGrid>();
const portraitUrlCache = new Map<string, string>();

export function renderHeroGameCanvas(
  skinId: HeroSkinId,
  frame: 0 | 1,
  outSize = 32
): HTMLCanvasElement {
  const key = `${skinId}_${frame}_${outSize}`;
  const cached = gameCanvasCache.get(key);
  if (cached) return cached;
  const def = getSkinDef(skinId);
  const grid = buildGameGrid16(def.archetype, def.palette, frame);
  const canvas = gridToCanvas(grid, outSize);
  gameCanvasCache.set(key, canvas);
  return canvas;
}

export function getHeroPortraitGrid32(skinId: HeroSkinId): PixelGrid {
  const cached = portraitGridCache.get(skinId);
  if (cached) return cached;
  const def = getSkinDef(skinId);
  const grid = buildPortraitGrid32(def.archetype, def.palette);
  portraitGridCache.set(skinId, grid);
  return grid;
}

export function getHeroPortraitDataUrl(skinId: HeroSkinId, outSize = 64): string {
  const key = `${skinId}_${outSize}`;
  const cached = portraitUrlCache.get(key);
  if (cached) return cached;
  const grid = getHeroPortraitGrid32(skinId);
  const url = gridToCanvas(grid, outSize).toDataURL('image/png');
  portraitUrlCache.set(key, url);
  return url;
}

// Keep unused helper referenced cleanly if needed
void getPx;
