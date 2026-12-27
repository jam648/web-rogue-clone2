/**
 * tooltip.ts
 * Floating hover inspector tooltip for monsters, items, and dungeon terrain.
 */

import { CanvasRenderer } from '../renderer/canvasRenderer';
import { MONSTER_DATA, TILE_ENTITY_DATA } from '../data/gameEntities';
import type { GameLanguage } from '../storage/saveManager';

const TILE_EN: Record<string, { name: string; hint: string }> = {
  '@': { name: 'Adventurer (You)', hint: 'Move/attack in 8 directions. Rest with ".".' },
  '+': { name: 'Door', hint: 'Entrance / exit of a room.' },
  '%': { name: 'Staircase', hint: 'Descend with ">". Climb with "<" when carrying the Amulet.' },
  '^': { name: 'Trap', hint: 'Triggers when stepped on. Identify with "^" + direction.' },
  '*': { name: 'Gold', hint: 'Treasure that increases your score.' },
  ')': { name: 'Weapon', hint: 'Wield with "w", throw with "t".' },
  ']': { name: 'Armor', hint: 'Wear with "W", take off with "T".' },
  '?': { name: 'Scroll', hint: 'Read with "r" to cast magic.' },
  '!': { name: 'Potion', hint: 'Quaff with "q" for various effects.' },
  '/': { name: 'Wand / Staff', hint: 'Zap with "z" + direction.' },
  '=': { name: 'Magic Ring', hint: 'Put on with "P", remove with "R".' },
  ':': { name: 'Food', hint: 'Eat with "e" to restore hunger.' },
  ',': { name: 'Amulet of Yendor', hint: 'Your quest! Climb back to the surface once you hold it.' },
};

export class EntityTooltip {
  private el: HTMLElement;
  private renderer: CanvasRenderer;
  private canvas: HTMLCanvasElement;
  private language: GameLanguage;

  constructor(canvasId: string, renderer: CanvasRenderer, language: GameLanguage = 'ja') {
    this.el = document.getElementById('entity-tooltip')!;
    this.canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    this.renderer = renderer;
    this.language = language;

    this.setupListeners();
  }

  private setupListeners() {
    this.canvas.addEventListener('mousemove', (e: MouseEvent) => {
      this.handlePointerMove(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.hide();
      this.renderer.setHoveredCell(null);
    });
  }

  private handlePointerMove(clientX: number, clientY: number) {
    if (this.renderer.isSpecialScreen()) {
      this.hide();
      this.renderer.setHoveredCell(null);
      return;
    }

    const pos = this.renderer.getCellAtCanvasPosition(clientX, clientY);
    if (!pos || pos.row < 1 || pos.row > 22) {
      this.hide();
      this.renderer.setHoveredCell(null);
      return;
    }

    this.renderer.setHoveredCell(pos);

    const cell = this.renderer.getCellData(pos.col, pos.row);
    if (!cell || cell.ch === 0 || cell.ch === 32 || cell.ch >= 0x80) {
      this.hide();
      return;
    }

    const en = this.language === 'en';
    const char = String.fromCharCode(cell.ch);
    const monster = MONSTER_DATA[char];
    if (monster) {
      this.el.innerHTML = en
        ? `
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center justify-center w-5 h-5 rounded bg-amber-900/90 border border-amber-500/70 text-amber-200 font-mono font-bold text-xs">${monster.letter}</span>
            <span class="font-bold text-amber-300 text-xs">${monster.nameEn}</span>
          </div>
        `
        : `
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center justify-center w-5 h-5 rounded bg-amber-900/90 border border-amber-500/70 text-amber-200 font-mono font-bold text-xs">${monster.letter}</span>
            <span class="font-bold text-amber-300 text-xs">${monster.nameJa}</span>
            <span class="text-[10px] text-gray-400 font-mono">(${monster.nameEn})</span>
          </div>
        `;
      this.showAt(clientX, clientY);
      return;
    }

    const entity = TILE_ENTITY_DATA[char];
    const enTile = TILE_EN[char];
    // Skip showing noisy tooltip for plain floor/wall unless user hovers items/hazards/player/stairs/doors
    if (entity && entity.category !== 'terrain') {
      const colorCls =
        entity.category === 'player'
          ? 'text-sky-300'
          : entity.category === 'hazard'
          ? 'text-red-300'
          : 'text-emerald-300';
      const title = en && enTile ? enTile.name : entity.nameJa;
      const hint = en && enTile ? enTile.hint : entity.hint;
      this.el.innerHTML = `
        <div class="flex items-center gap-2 mb-0.5">
          <span class="inline-flex items-center justify-center w-5 h-5 rounded bg-gray-800 border border-gray-600 text-gray-200 font-mono font-bold text-xs">${this.escapeHtml(entity.symbol)}</span>
          <span class="font-bold ${colorCls} text-xs">${title}</span>
        </div>
        <p class="text-[11px] text-gray-300 leading-snug">${hint}</p>
      `;
      this.showAt(clientX, clientY);
      return;
    }

    // Also show stairs '%' and door '+'
    if (entity && (char === '%' || char === '+')) {
      const title = en && enTile ? enTile.name : entity.nameJa;
      const hint = en && enTile ? enTile.hint : entity.hint;
      this.el.innerHTML = `
        <div class="flex items-center gap-2 mb-0.5">
          <span class="inline-flex items-center justify-center w-5 h-5 rounded bg-gray-800 border border-gray-600 text-gray-200 font-mono font-bold text-xs">${entity.symbol}</span>
          <span class="font-bold text-amber-200 text-xs">${title}</span>
        </div>
        <p class="text-[11px] text-gray-300 leading-snug">${hint}</p>
      `;
      this.showAt(clientX, clientY);
      return;
    }

    this.hide();
  }

  private showAt(clientX: number, clientY: number) {
    this.el.classList.remove('hidden');
    const pad = 14;
    const rect = this.el.getBoundingClientRect();
    let left = clientX + pad;
    let top = clientY + pad;

    if (left + rect.width > window.innerWidth - 8) {
      left = Math.max(8, clientX - rect.width - pad);
    }
    if (top + rect.height > window.innerHeight - 8) {
      top = Math.max(8, clientY - rect.height - pad);
    }

    this.el.style.left = `${left}px`;
    this.el.style.top = `${top}px`;
  }

  public hide() {
    this.el.classList.add('hidden');
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
