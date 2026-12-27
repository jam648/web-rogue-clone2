/**
 * compendium.ts
 * Persistent Monster, Item & Trap Encyclopedia (図鑑) in LocalStorage.
 * - Buffers encountered monsters, kills, IDENTIFIED items, and discovered/triggered traps
 *   during an active run and commits them to the permanent Compendium ONLY when the run ends.
 * - Global spoiler option ('minimal' default = name + authentic in-game message,
 *   'standard' = full concise traits/effects).
 */

import { RogueCellData } from '../renderer/asciiRenderer';
import { getItemSpriteUrl, getMonsterSpriteUrl, getTrapSpriteUrl } from '../renderer/spriteAtlas';
import { IdentifiedSnapshot } from '../engine/wasmLoader';
import { CompendiumSpoilerMode, SaveManager } from '../storage/saveManager';
import {
  COMPENDIUM_ARMORS,
  COMPENDIUM_MONSTERS,
  COMPENDIUM_POTIONS,
  COMPENDIUM_RINGS,
  COMPENDIUM_SCROLLS,
  COMPENDIUM_TRAPS,
  COMPENDIUM_WANDS,
  COMPENDIUM_WEAPONS,
  CompendiumItemEntry,
  CompendiumTrapEntry,
} from '../data/compendiumData';

const COMPENDIUM_STORAGE_KEY = 'rogue_compendium_v1';
const COMPENDIUM_PENDING_KEY = 'rogue_compendium_pending_v1';

interface MonsterRecord {
  seen: number;
  killed: number;
  minFloor: number;
  maxFloor: number;
}

interface CompendiumState {
  monsters: Record<string, MonsterRecord>;
  scrolls: number[];
  potions: number[];
  wands: number[];
  rings: number[];
  weapons: number[];
  armors: number[];
  traps: number[];
}

type CompendiumTab = 'monsters' | 'scrolls' | 'potions' | 'wands' | 'rings' | 'gear' | 'traps';

export class CompendiumModal {
  private modal: HTMLElement | null;
  private bodyEl: HTMLElement | null;
  private summaryEl: HTMLElement | null;
  private spoilerSelect: HTMLSelectElement | null;
  private activeTab: CompendiumTab = 'monsters';
  private state: CompendiumState;
  private pending: CompendiumState;
  private spriteUrlCache = new Map<string, string>();
  private seenThisFloor = new Set<string>();
  private lastFloor = 0;
  private onCloseCb: () => void;
  private onSpoilerChangeCb?: (mode: CompendiumSpoilerMode) => void;
  /* === REMOVABLE DEBUG MODE START === */
  private debugUnlockAll = false;
  /* === REMOVABLE DEBUG MODE END === */

  constructor(onClose: () => void, onSpoilerChange?: (mode: CompendiumSpoilerMode) => void) {
    this.modal = document.getElementById('compendium-modal');
    this.bodyEl = document.getElementById('compendium-body');
    this.summaryEl = document.getElementById('compendium-summary');
    this.spoilerSelect = document.getElementById('compendium-spoiler-mode') as HTMLSelectElement | null;
    this.onCloseCb = onClose;
    this.onSpoilerChangeCb = onSpoilerChange;
    this.state = this.loadState(COMPENDIUM_STORAGE_KEY);
    this.pending = this.loadState(COMPENDIUM_PENDING_KEY);

    this.setupEvents();
  }

  /* === REMOVABLE DEBUG MODE START === */
  public setDebugUnlockAll(enabled: boolean) {
    this.debugUnlockAll = enabled;
    if (this.modal && !this.modal.classList.contains('hidden')) {
      this.render();
    }
  }
  /* === REMOVABLE DEBUG MODE END === */

  private createEmptyState(): CompendiumState {
    return {
      monsters: {},
      scrolls: [],
      potions: [],
      wands: [],
      rings: [],
      weapons: [],
      armors: [],
      traps: [],
    };
  }

  private loadState(key: string): CompendiumState {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return this.createEmptyState();
      const parsed = JSON.parse(raw);
      return {
        monsters: parsed.monsters && typeof parsed.monsters === 'object' ? parsed.monsters : {},
        scrolls: Array.isArray(parsed.scrolls) ? parsed.scrolls : [],
        potions: Array.isArray(parsed.potions) ? parsed.potions : [],
        wands: Array.isArray(parsed.wands) ? parsed.wands : [],
        rings: Array.isArray(parsed.rings) ? parsed.rings : [],
        weapons: Array.isArray(parsed.weapons) ? parsed.weapons : [],
        armors: Array.isArray(parsed.armors) ? parsed.armors : [],
        traps: Array.isArray(parsed.traps) ? parsed.traps : [],
      };
    } catch {
      return this.createEmptyState();
    }
  }

  private saveState() {
    try {
      localStorage.setItem(COMPENDIUM_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore quota errors
    }
  }

  private savePending() {
    try {
      localStorage.setItem(COMPENDIUM_PENDING_KEY, JSON.stringify(this.pending));
    } catch {
      // Ignore quota errors
    }
  }

  /** Reset the per-run pending buffer when starting a brand-new run. */
  public resetPendingRun() {
    this.pending = this.createEmptyState();
    this.seenThisFloor.clear();
    this.lastFloor = 0;
    try {
      localStorage.removeItem(COMPENDIUM_PENDING_KEY);
    } catch {
      // ignore
    }
  }

  /** Commit buffered encounters/kills/identified items/traps to permanent Compendium on run end. */
  public commitRun() {
    for (const [letter, rec] of Object.entries(this.pending.monsters)) {
      const cur = this.state.monsters[letter];
      if (!cur) {
        this.state.monsters[letter] = { ...rec };
      } else {
        cur.seen += rec.seen;
        cur.killed += rec.killed;
        cur.minFloor = Math.min(cur.minFloor, rec.minFloor);
        cur.maxFloor = Math.max(cur.maxFloor, rec.maxFloor);
      }
    }

    const mergeIds = (target: number[], incoming: number[]) => {
      for (const idx of incoming) {
        if (!target.includes(idx)) {
          target.push(idx);
        }
      }
      target.sort((a, b) => a - b);
    };

    mergeIds(this.state.scrolls, this.pending.scrolls);
    mergeIds(this.state.potions, this.pending.potions);
    mergeIds(this.state.wands, this.pending.wands);
    mergeIds(this.state.rings, this.pending.rings);
    mergeIds(this.state.weapons, this.pending.weapons);
    mergeIds(this.state.armors, this.pending.armors);
    mergeIds(this.state.traps, this.pending.traps);

    this.saveState();
    this.resetPendingRun();
  }

  /** Returns permanently committed compendium counts (for achievement checks). */
  public getCommittedCounts(): { monsters: number; items: number; traps: number } {
    const monsters = Object.keys(this.state.monsters).length;
    const items =
      this.state.scrolls.length +
      this.state.potions.length +
      this.state.wands.length +
      this.state.rings.length +
      this.state.weapons.length +
      this.state.armors.length;
    const traps = this.state.traps.length;
    return { monsters, items, traps };
  }

  private setupEvents() {
    document.getElementById('btn-close-compendium')?.addEventListener('click', () => this.hide());
    document.getElementById('btn-close-compendium-bottom')?.addEventListener('click', () => this.hide());

    const tabBtns = document.querySelectorAll<HTMLButtonElement>('.compendium-tab-btn');
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-compendium-tab') as CompendiumTab | null;
        if (!tab) return;
        this.activeTab = tab;
        this.updateTabButtons();
        this.render();
      });
    });

    this.spoilerSelect?.addEventListener('change', () => {
      const mode: CompendiumSpoilerMode =
        this.spoilerSelect?.value === 'standard' ? 'standard' : 'minimal';
      const settings = SaveManager.getSettings();
      settings.compendiumSpoilerMode = mode;
      SaveManager.saveSettings(settings);
      this.onSpoilerChangeCb?.(mode);
      this.render();
    });

    document.getElementById('btn-reset-compendium')?.addEventListener('click', () => {
      if (!window.confirm('図鑑の記録（遭遇モンスター・識別済み品物・罠）をすべてリセットしますか？')) {
        return;
      }
      this.state = this.createEmptyState();
      this.resetPendingRun();
      this.saveState();
      this.render();
    });
  }

  public syncSpoilerModeUI(mode: CompendiumSpoilerMode) {
    if (this.spoilerSelect) {
      this.spoilerSelect.value = mode;
    }
    if (this.modal && !this.modal.classList.contains('hidden')) {
      this.render();
    }
  }

  public recordVisibleMonsters(cells: RogueCellData[][], floor: number) {
    if (floor <= 0) return;
    if (floor !== this.lastFloor) {
      this.lastFloor = floor;
      this.seenThisFloor.clear();
    }

    let changed = false;
    for (let r = 1; r <= 22; r++) {
      const row = cells[r];
      if (!row) continue;
      for (let c = 0; c < 80; c++) {
        const ch = row[c]?.ch ?? 0;
        if (ch >= 65 && ch <= 90) {
          const letter = String.fromCharCode(ch);
          const key = `${floor}:${letter}`;
          if (!this.seenThisFloor.has(key)) {
            this.seenThisFloor.add(key);
            const cur = this.pending.monsters[letter];
            if (!cur) {
              this.pending.monsters[letter] = { seen: 1, killed: 0, minFloor: floor, maxFloor: floor };
            } else {
              cur.seen += 1;
              cur.minFloor = Math.min(cur.minFloor, floor);
              cur.maxFloor = Math.max(cur.maxFloor, floor);
            }
            changed = true;
          }
        }
      }
    }
    if (changed) this.savePending();
  }

  public recordKillFromMessage(msg: string, floor: number) {
    if (!msg || !msg.includes('を倒した')) return;
    for (const m of COMPENDIUM_MONSTERS) {
      if (msg.includes(`${m.name}を倒した`)) {
        const cur = this.pending.monsters[m.letter];
        if (!cur) {
          this.pending.monsters[m.letter] = {
            seen: 1,
            killed: 1,
            minFloor: Math.max(1, floor),
            maxFloor: Math.max(1, floor),
          };
        } else {
          cur.killed += 1;
        }
        this.savePending();
        break;
      }
    }
  }

  public recordTrapFromMessage(msg: string): boolean {
    if (!msg) return false;
    let matched = false;
    for (const t of COMPENDIUM_TRAPS) {
      if (t.matchKeywords.some((kw) => msg.includes(kw))) {
        matched = true;
        if (!this.pending.traps.includes(t.index)) {
          this.pending.traps.push(t.index);
          this.pending.traps.sort((a, b) => a - b);
          this.savePending();
        }
      }
    }
    return matched;
  }

  public recordIdentified(snap: IdentifiedSnapshot) {
    let changed = false;
    const merge = (target: number[], incoming: number[]) => {
      for (const idx of incoming) {
        if (!target.includes(idx)) {
          target.push(idx);
          target.sort((a, b) => a - b);
          changed = true;
        }
      }
    };
    merge(this.pending.scrolls, snap.s);
    merge(this.pending.potions, snap.p);
    merge(this.pending.wands, snap.w);
    merge(this.pending.rings, snap.r);
    merge(this.pending.weapons, snap.wp);
    merge(this.pending.armors, snap.ar);
    if (changed) this.savePending();
  }

  public show() {
    if (!this.modal) return;
    const settings = SaveManager.getSettings();
    if (this.spoilerSelect) {
      this.spoilerSelect.value = settings.compendiumSpoilerMode;
    }
    this.updateTabButtons();
    this.render();
    this.modal.classList.remove('hidden');
  }

  public hide() {
    this.modal?.classList.add('hidden');
    this.onCloseCb();
  }

  private updateTabButtons() {
    const tabBtns = document.querySelectorAll<HTMLButtonElement>('.compendium-tab-btn');
    tabBtns.forEach((btn) => {
      const tab = btn.getAttribute('data-compendium-tab');
      if (tab === this.activeTab) {
        btn.classList.remove('bg-gray-800', 'text-gray-300');
        btn.classList.add('bg-amber-600', 'text-gray-950');
      } else {
        btn.classList.remove('bg-amber-600', 'text-gray-950');
        btn.classList.add('bg-gray-800', 'text-gray-300');
      }
    });
  }

  private getSpriteUrl(kind: 'monster' | 'item', key: string): string {
    const cacheKey = `${kind}:${key}`;
    const cached = this.spriteUrlCache.get(cacheKey);
    if (cached) return cached;
    const url = kind === 'monster' ? getMonsterSpriteUrl(key) : (getItemSpriteUrl(key) || '');
    this.spriteUrlCache.set(cacheKey, url);
    return url;
  }

  private render() {
    if (!this.bodyEl) return;

    const spoilerMode = SaveManager.getSettings().compendiumSpoilerMode;
    const showDesc = spoilerMode === 'standard';

    const totalItems =
      COMPENDIUM_SCROLLS.length +
      COMPENDIUM_POTIONS.length +
      COMPENDIUM_WANDS.length +
      COMPENDIUM_RINGS.length +
      COMPENDIUM_WEAPONS.length +
      COMPENDIUM_ARMORS.length;

    const monCount = this.debugUnlockAll ? COMPENDIUM_MONSTERS.length : Object.keys(this.state.monsters).length;
    const itemCount = this.debugUnlockAll
      ? totalItems
      : this.state.scrolls.length +
        this.state.potions.length +
        this.state.wands.length +
        this.state.rings.length +
        this.state.weapons.length +
        this.state.armors.length;
    const trapCount = this.debugUnlockAll ? COMPENDIUM_TRAPS.length : this.state.traps.length;

    if (this.summaryEl) {
      this.summaryEl.textContent = `モンスター ${monCount}/26 ・ 品物 ${itemCount}/${totalItems} ・ 罠 ${trapCount}/${COMPENDIUM_TRAPS.length}${this.debugUnlockAll ? '（DEBUG全開放）' : '（冒険終了時に更新）'}`;
    }

    if (this.activeTab === 'monsters') {
      this.renderMonsters(showDesc);
    } else if (this.activeTab === 'scrolls') {
      this.renderItems(COMPENDIUM_SCROLLS, this.state.scrolls, showDesc);
    } else if (this.activeTab === 'potions') {
      this.renderItems(COMPENDIUM_POTIONS, this.state.potions, showDesc);
    } else if (this.activeTab === 'wands') {
      this.renderItems(COMPENDIUM_WANDS, this.state.wands, showDesc);
    } else if (this.activeTab === 'rings') {
      this.renderItems(COMPENDIUM_RINGS, this.state.rings, showDesc);
    } else if (this.activeTab === 'traps') {
      this.renderTraps(showDesc);
    } else {
      this.renderGear(showDesc);
    }
  }

  private renderMonsters(showDesc: boolean) {
    if (!this.bodyEl) return;
    const cards = COMPENDIUM_MONSTERS.map((m) => {
      const rec = this.state.monsters[m.letter];
      if (!rec && !this.debugUnlockAll) {
        return `
          <div class="p-2.5 rounded-lg bg-gray-950/70 border border-gray-800/80 flex items-center gap-2.5 opacity-55">
            <div class="w-9 h-9 rounded bg-gray-900 border border-gray-800 flex items-center justify-center font-mono font-bold text-gray-600 text-sm shrink-0">${m.letter}</div>
            <div class="min-w-0">
              <div class="text-xs font-bold text-gray-500 font-mono">？？？</div>
              <div class="text-[10px] text-gray-600">未遭遇</div>
            </div>
          </div>
        `;
      }
      const imgUrl = this.getSpriteUrl('monster', m.letter);
      const statLine = rec
        ? `遭遇 ${rec.seen}回 / 撃破 ${rec.killed}体 / 確認階層 B${rec.minFloor}F${rec.maxFloor > rec.minFloor ? `〜B${rec.maxFloor}F` : ''}`
        : `出現目安 ${m.floors}（DEBUG表示）`;
      return `
        <div class="p-2.5 rounded-lg bg-gray-800/75 border border-gray-700/80 flex items-start gap-2.5">
          <div class="w-9 h-9 rounded bg-gray-950 border border-amber-700/60 flex items-center justify-center shrink-0 relative">
            ${imgUrl ? `<img src="${imgUrl}" alt="${m.name}" class="w-7 h-7" style="image-rendering:pixelated" />` : `<span class="font-mono font-bold text-amber-300">${m.letter}</span>`}
            <span class="absolute -bottom-1 -right-1 px-1 rounded bg-gray-900 border border-amber-600/80 text-[9px] font-mono font-bold text-amber-300">${m.letter}</span>
          </div>
          <div class="min-w-0 flex-1 space-y-0.5">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-xs font-bold text-amber-200">${m.name}</span>
              <span class="text-[10px] text-gray-400 font-mono">(${m.nameEn})</span>
            </div>
            <div class="text-[10px] text-gray-400 font-mono">${statLine}</div>
            ${showDesc ? `<p class="text-[11px] text-gray-200 leading-snug pt-0.5">${m.standardDesc}</p>` : ''}
          </div>
        </div>
      `;
    });

    this.bodyEl.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${cards.join('')}</div>`;
  }

  private renderItemCard(entry: CompendiumItemEntry, discovered: boolean, showDesc: boolean): string {
    const isVisible = discovered || this.debugUnlockAll;
    if (!isVisible) {
      return `
        <div class="p-2.5 rounded-lg bg-gray-950/70 border border-gray-800/80 flex items-center gap-2.5 opacity-55">
          <div class="w-8 h-8 rounded bg-gray-900 border border-gray-800 flex items-center justify-center font-mono font-bold text-gray-600 text-xs shrink-0">${entry.symbol}</div>
          <div class="min-w-0">
            <div class="text-xs font-bold text-gray-500 font-mono">？？？</div>
            <div class="text-[10px] text-gray-600">未識別</div>
          </div>
        </div>
      `;
    }
    const imgUrl = this.getSpriteUrl('item', entry.symbol);
    const useMsgHtml = entry.useMessage
      ? `<p class="text-[11px] text-amber-200/85 italic leading-snug">「${entry.useMessage}」</p>`
      : '';
    return `
      <div class="p-2.5 rounded-lg bg-gray-800/75 border border-gray-700/80 flex items-start gap-2.5">
        <div class="w-8 h-8 rounded bg-gray-950 border border-teal-700/60 flex items-center justify-center shrink-0">
          ${imgUrl ? `<img src="${imgUrl}" alt="${entry.name}" class="w-6 h-6" style="image-rendering:pixelated" />` : `<span class="font-mono font-bold text-teal-300">${entry.symbol}</span>`}
        </div>
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="text-xs font-bold text-teal-200">${entry.name}</div>
          ${useMsgHtml}
          ${showDesc ? `<p class="text-[11px] text-gray-200 leading-snug">${entry.standardDesc}</p>` : !useMsgHtml ? '<div class="text-[10px] text-gray-400">識別済み</div>' : ''}
        </div>
      </div>
    `;
  }

  private renderItems(list: CompendiumItemEntry[], discovered: number[], showDesc: boolean) {
    if (!this.bodyEl) return;
    const cards = list.map((e) => this.renderItemCard(e, discovered.includes(e.index), showDesc));
    this.bodyEl.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${cards.join('')}</div>`;
  }

  private renderTrapCard(entry: CompendiumTrapEntry, discovered: boolean, showDesc: boolean): string {
    const isVisible = discovered || this.debugUnlockAll;
    if (!isVisible) {
      return `
        <div class="p-2.5 rounded-lg bg-gray-950/70 border border-gray-800/80 flex items-center gap-2.5 opacity-55">
          <div class="w-9 h-9 rounded bg-gray-900 border border-gray-800 flex items-center justify-center font-mono font-bold text-gray-600 text-sm shrink-0">^</div>
          <div class="min-w-0">
            <div class="text-xs font-bold text-gray-500 font-mono">？？？</div>
            <div class="text-[10px] text-gray-600">未発見・未発動</div>
          </div>
        </div>
      `;
    }
    const imgUrl = getTrapSpriteUrl(entry.index);
    return `
      <div class="p-2.5 rounded-lg bg-gray-800/75 border border-rose-900/70 flex items-start gap-2.5">
        <div class="w-9 h-9 rounded bg-gray-950 border border-rose-700/70 flex items-center justify-center shrink-0">
          <img src="${imgUrl}" alt="${entry.name}" class="w-7 h-7" style="image-rendering:pixelated" />
        </div>
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-xs font-bold text-rose-200">${entry.name}</span>
            <span class="text-[10px] text-gray-400 font-mono">(${entry.nameEn})</span>
          </div>
          <p class="text-[11px] text-amber-200/85 italic leading-snug">「${entry.triggerMessage}」</p>
          ${showDesc ? `<p class="text-[11px] text-gray-200 leading-snug pt-0.5">${entry.standardDesc}</p>` : ''}
        </div>
      </div>
    `;
  }

  private renderTraps(showDesc: boolean) {
    if (!this.bodyEl) return;
    const cards = COMPENDIUM_TRAPS.map((t) =>
      this.renderTrapCard(t, this.state.traps.includes(t.index), showDesc)
    );
    this.bodyEl.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${cards.join('')}</div>`;
  }

  private renderGear(showDesc: boolean) {
    if (!this.bodyEl) return;
    const weaponCards = COMPENDIUM_WEAPONS.map((e) =>
      this.renderItemCard(e, this.state.weapons.includes(e.index), showDesc)
    );
    const armorCards = COMPENDIUM_ARMORS.map((e) =>
      this.renderItemCard(e, this.state.armors.includes(e.index), showDesc)
    );
    const wpCount = this.debugUnlockAll ? COMPENDIUM_WEAPONS.length : this.state.weapons.length;
    const arCount = this.debugUnlockAll ? COMPENDIUM_ARMORS.length : this.state.armors.length;
    this.bodyEl.innerHTML = `
      <div class="space-y-4">
        <div class="space-y-1.5">
          <h3 class="text-xs font-bold text-sky-300 border-b border-gray-800 pb-1">武器 (${wpCount}/${COMPENDIUM_WEAPONS.length})</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${weaponCards.join('')}</div>
        </div>
        <div class="space-y-1.5">
          <h3 class="text-xs font-bold text-indigo-300 border-b border-gray-800 pb-1">よろい (${arCount}/${COMPENDIUM_ARMORS.length})</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${armorCards.join('')}</div>
        </div>
      </div>
    `;
  }
}
