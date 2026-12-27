/**
 * inventoryPanel.ts
 * Modern clickable inventory panel (always-visible sidebar on PC, drawer on mobile).
 * Fetches read-only pack JSON from Wasm, sorts items alphabetically (a-z),
 * dispatches stepwise prompt-gated macro commands, supports clicking items to answer
 * C's pack-letter prompts directly, and displays revealed curse badges.
 */

import {
  WASM_INPUT_COMMAND,
  WASM_INPUT_HAND,
  WASM_INPUT_MORE,
  WASM_INPUT_PACK,
} from '../engine/wasmLoader';
import type { GameLanguage } from '../storage/saveManager';

export interface PackItem {
  c: string; // letter a-z
  t: number; // what_is bitmask
  q: number; // quantity
  e: number; // in_use_flags
  p: number; // is_protected (armor)
  n: string; // description from get_desc()
}

export interface MacroStep {
  key: string;
  /** Required C input state BEFORE sending this key (undefined = send immediately). */
  expectState?: number;
  /** Optional item letter associated with this command (used to tag revealed curse). */
  targetItem?: PackItem;
}

// Bitmask constants matching src/rogue.h
const FOOD = 0o2;
const ARMOR = 0o4;
const WEAPON = 0o10;
const SCROL = 0o20;
const POTION = 0o40;
const WAND = 0o100;
const RING = 0o200;
const AMULET = 0o400;

const BEING_WIELDED = 0o1;
const BEING_WORN = 0o2;
const ON_LEFT_HAND = 0o4;
const ON_RIGHT_HAND = 0o10;

export interface AimRequest {
  verb: string; // e.g. '投げる' or '杖を振る'
  commandKey: string; // 't' or 'z'
  itemLetter: string;
  itemName: string;
  targetItem: PackItem;
}

const TYPE_META: Record<number, { symbol: string; label: string; colorCls: string }> = {
  [FOOD]: { symbol: ':', label: '食糧', colorCls: 'text-orange-300 border-orange-800/70 bg-orange-950/40' },
  [ARMOR]: { symbol: ']', label: '鎧', colorCls: 'text-slate-200 border-slate-600/70 bg-slate-800/50' },
  [WEAPON]: { symbol: ')', label: '武器', colorCls: 'text-sky-300 border-sky-800/70 bg-sky-950/40' },
  [SCROL]: { symbol: '?', label: '巻物', colorCls: 'text-amber-300 border-amber-800/70 bg-amber-950/40' },
  [POTION]: { symbol: '!', label: '水薬', colorCls: 'text-cyan-300 border-cyan-800/70 bg-cyan-950/40' },
  [WAND]: { symbol: '/', label: '杖', colorCls: 'text-violet-300 border-violet-800/70 bg-violet-950/40' },
  [RING]: { symbol: '=', label: '指輪', colorCls: 'text-emerald-300 border-emerald-800/70 bg-emerald-950/40' },
  [AMULET]: { symbol: ',', label: '魔除け', colorCls: 'text-pink-300 border-pink-800/70 bg-pink-950/40' },
};

export interface InventoryPanelCallbacks {
  onAimRequest: (req: AimRequest) => void;
  onRenameRequest: (item: PackItem) => void;
  onDispatchMacro: (steps: MacroStep[]) => void;
  onAnswerPackLetter: (letter: string) => void;
  onQuickAction: (key: string) => void;
  onFocusRestore: () => void;
  canDispatchCommand: () => boolean;
}

export class InventoryPanel {
  private panel: HTMLElement;
  private overlay: HTMLElement | null;
  private listEl: HTMLElement;
  private countEl: HTMLElement | null;
  private busyBadgeEl: HTMLElement | null;
  private items: PackItem[] = [];
  private selectedItemKey: string | null = null;
  private lastSignature = '';
  private inputState = WASM_INPUT_COMMAND;
  private packMask = 0;
  private hasAmulet = false;
  private knownCursedKeys = new Set<string>();
  private language: GameLanguage;
  private callbacks: InventoryPanelCallbacks;

  constructor(callbacks: InventoryPanelCallbacks, language: GameLanguage = 'ja') {
    this.panel = document.getElementById('inventory-panel')!;
    this.overlay = document.getElementById('inventory-drawer-overlay');
    this.listEl = document.getElementById('inventory-list')!;
    this.countEl = document.getElementById('inventory-count');
    this.busyBadgeEl = document.getElementById('inventory-busy-badge');
    this.language = language;
    this.callbacks = callbacks;

    this.setupEvents();
    if (this.language === 'en') this.render();
  }

  public getItemIdentity(item: PackItem): string {
    return `${item.c}:${item.t}`;
  }

  private selectionKey(item: PackItem): string {
    return `${item.c}:${item.t}:${item.n}`;
  }

  private setupEvents() {
    document.getElementById('btn-toggle-inventory')?.addEventListener('click', () => {
      this.toggleMobileDrawer();
    });
    document.getElementById('btn-close-inventory')?.addEventListener('click', () => {
      this.closeMobileDrawer();
    });
    this.overlay?.addEventListener('click', () => {
      this.closeMobileDrawer();
    });

    const bindQuick = (id: string, key: string) => {
      const el = document.getElementById(id) as HTMLButtonElement | null;
      el?.addEventListener('click', () => {
        el.blur();
        if (!this.callbacks.canDispatchCommand()) {
          this.callbacks.onFocusRestore();
          return;
        }
        this.closeMobileDrawer();
        this.callbacks.onQuickAction(key);
      });
    };

    bindQuick('inv-quick-pickup', ',');
    bindQuick('inv-quick-search', 's');
    bindQuick('inv-quick-rest', '.');
    bindQuick('mob-quick-pickup', ',');
    bindQuick('mob-quick-search', 's');
    bindQuick('mob-quick-rest', '.');

    const bindDescend = (id: string) => {
      const btn = document.getElementById(id) as HTMLButtonElement | null;
      btn?.addEventListener('click', () => {
        btn.blur();
        if (!this.callbacks.canDispatchCommand()) {
          this.callbacks.onFocusRestore();
          return;
        }
        this.closeMobileDrawer();
        this.callbacks.onQuickAction(this.hasAmulet ? '<' : '>');
      });
    };
    bindDescend('inv-quick-descend');
    bindDescend('mob-quick-descend');

    document.getElementById('mob-quick-inventory')?.addEventListener('click', () => {
      this.toggleMobileDrawer();
    });

    const mobMoreBtn = document.getElementById('mob-quick-more') as HTMLButtonElement | null;
    mobMoreBtn?.addEventListener('click', () => {
      mobMoreBtn.blur();
      this.callbacks.onQuickAction(' ');
    });
  }

  public setHasAmulet(hasAmulet: boolean) {
    if (this.hasAmulet === hasAmulet) return;
    this.hasAmulet = hasAmulet;
    const en = this.language === 'en';
    for (const id of ['inv-quick-descend', 'mob-quick-descend']) {
      const btn = document.getElementById(id);
      if (btn) {
        btn.textContent = en ? (hasAmulet ? 'Up' : 'Down') : (hasAmulet ? '登る' : '降り');
        btn.title = en
          ? (hasAmulet ? 'Climb stairs (<)' : 'Descend stairs (>)')
          : (hasAmulet ? '階段を登る (<)' : '階段を降りる (>)');
      }
    }
  }

  public setPromptState(state: number, packMask: number) {
    if (this.inputState === state && this.packMask === packMask) return;
    this.inputState = state;
    this.packMask = packMask;

    const isCommand = state === WASM_INPUT_COMMAND;
    const isPackPrompt = state === WASM_INPUT_PACK;
    const en = this.language === 'en';

    if (isCommand || isPackPrompt) {
      this.panel.classList.remove('opacity-60');
    } else {
      this.panel.classList.add('opacity-60');
    }

    if (this.busyBadgeEl) {
      if (isCommand) {
        this.busyBadgeEl.classList.add('hidden');
      } else if (isPackPrompt) {
        this.busyBadgeEl.textContent = en ? 'Select item' : '品物選択中';
        this.busyBadgeEl.classList.remove('hidden');
      } else {
        this.busyBadgeEl.textContent = en ? 'Waiting' : '入力待ち中';
        this.busyBadgeEl.classList.remove('hidden');
      }
    }

    const quickIds = [
      'inv-quick-pickup', 'inv-quick-search', 'inv-quick-rest', 'inv-quick-descend',
      'mob-quick-pickup', 'mob-quick-search', 'mob-quick-rest', 'mob-quick-descend',
    ];
    for (const id of quickIds) {
      const btn = document.getElementById(id) as HTMLButtonElement | null;
      if (btn) btn.disabled = !isCommand;
    }

    const isMore = state === WASM_INPUT_MORE;
    const mobNormalIds = [
      'mob-quick-pickup', 'mob-quick-search', 'mob-quick-rest',
      'mob-quick-descend', 'mob-quick-camera', 'mob-quick-inventory',
    ];
    for (const id of mobNormalIds) {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', isMore);
    }
    const mobMore = document.getElementById('mob-quick-more');
    if (mobMore) mobMore.classList.toggle('hidden', !isMore);

    this.render();
  }

  public setKnownCursed(keys: Set<string>) {
    this.knownCursedKeys = new Set(keys);
    this.render();
  }

  public openMobileDrawer() {
    if (window.innerWidth >= 1024) return;
    this.panel.classList.remove('translate-x-full');
    this.overlay?.classList.remove('hidden');
  }

  public toggleMobileDrawer() {
    if (this.panel.classList.contains('translate-x-full')) {
      this.panel.classList.remove('translate-x-full');
      this.overlay?.classList.remove('hidden');
    } else {
      this.closeMobileDrawer();
    }
  }

  public closeMobileDrawer() {
    this.panel.classList.add('translate-x-full');
    this.overlay?.classList.add('hidden');
  }

  public clear() {
    this.items = [];
    this.selectedItemKey = null;
    this.lastSignature = '';
    this.knownCursedKeys.clear();
    this.render();
  }

  public update(items: PackItem[]) {
    // Always sort by inventory letter (a..z) so it matches classic commands
    const sorted = [...items].sort((a, b) => a.c.localeCompare(b.c));
    const sig = JSON.stringify(sorted);
    if (sig === this.lastSignature) return;
    this.lastSignature = sig;
    this.items = sorted;

    if (this.selectedItemKey && !sorted.some((i) => this.selectionKey(i) === this.selectedItemKey)) {
      this.selectedItemKey = null;
    }

    this.render();
  }

  private dispatchMacro(steps: MacroStep[]) {
    if (!this.callbacks.canDispatchCommand()) {
      this.callbacks.onFocusRestore();
      return;
    }
    this.closeMobileDrawer();
    this.callbacks.onDispatchMacro(steps);
  }

  private countEquippedRings(): number {
    let count = 0;
    for (const it of this.items) {
      if (it.t === RING && (it.e & (ON_LEFT_HAND | ON_RIGHT_HAND))) {
        count++;
      }
    }
    return count;
  }

  private isWearingArmor(): boolean {
    return this.items.some((it) => it.t === ARMOR && (it.e & BEING_WORN) !== 0);
  }

  private isEquipped(item: PackItem): boolean {
    return (item.e & (BEING_WIELDED | BEING_WORN | ON_LEFT_HAND | ON_RIGHT_HAND)) !== 0;
  }

  private render() {
    if (this.countEl) {
      this.countEl.textContent = `${this.items.length}/24`;
    }
    const mobCountEl = document.getElementById('mob-inv-count');
    if (mobCountEl) {
      mobCountEl.textContent = String(this.items.length);
    }

    const en = this.language === 'en';
    if (this.items.length === 0) {
      this.listEl.innerHTML = `
        <div class="p-4 text-center text-gray-500 text-xs font-mono">
          ${en ? 'Your pack is empty' : '持ち物はありません'}
        </div>
      `;
      return;
    }

    const equippedRings = this.countEquippedRings();
    const wearingArmor = this.isWearingArmor();
    const isCommand = this.inputState === WASM_INPUT_COMMAND;
    const isPackPrompt = this.inputState === WASM_INPUT_PACK;
    this.listEl.innerHTML = '';

    for (const item of this.items) {
      const meta = TYPE_META[item.t] || {
        symbol: '*',
        label: en ? 'Item' : '品物',
        colorCls: 'text-gray-300 border-gray-700 bg-gray-800/40',
      };
      const selKey = this.selectionKey(item);
      const isSelected = isCommand && this.selectedItemKey === selKey;
      const matchesPackPrompt = isPackPrompt && (this.packMask === 0 || (item.t & this.packMask) !== 0);
      const isCursedKnown = this.knownCursedKeys.has(this.getItemIdentity(item));

      const badges: string[] = [];
      if (item.e & BEING_WIELDED) badges.push(`<span class="px-1 rounded bg-sky-900/80 text-sky-200 text-[10px]">${en ? 'Wielded' : '装備'}</span>`);
      if (item.e & BEING_WORN) badges.push(`<span class="px-1 rounded bg-indigo-900/80 text-indigo-200 text-[10px]">${en ? 'Worn' : '着用'}</span>`);
      if (item.e & ON_LEFT_HAND) badges.push(`<span class="px-1 rounded bg-emerald-900/80 text-emerald-200 text-[10px]">${en ? 'L' : '左'}</span>`);
      if (item.e & ON_RIGHT_HAND) badges.push(`<span class="px-1 rounded bg-emerald-900/80 text-emerald-200 text-[10px]">${en ? 'R' : '右'}</span>`);
      if (item.t === ARMOR && item.p) badges.push(`<span class="px-1 rounded bg-amber-900/80 text-amber-200 text-[10px]">${en ? 'Prot' : '保護'}</span>`);
      if (isCursedKnown) badges.push(`<span class="px-1 rounded bg-red-900/90 text-red-200 border border-red-600/70 text-[10px] font-bold">${en ? 'Cursed' : '呪い'}</span>`);

      const row = document.createElement('div');
      if (matchesPackPrompt) {
        row.className = 'rounded-lg border border-teal-400/90 bg-teal-950/60 hover:bg-teal-900/70 transition-colors ring-1 ring-teal-500/40';
      } else if (isPackPrompt) {
        row.className = 'rounded-lg border border-gray-800/70 bg-gray-950/50 opacity-45';
      } else {
        row.className = `rounded-lg border transition-colors ${
          isSelected
            ? 'border-amber-500/80 bg-gray-800/95'
            : 'border-gray-800 bg-gray-900/80 hover:border-gray-600'
        }`;
      }

      const header = document.createElement('button');
      header.type = 'button';
      header.className = `w-full text-left px-2 py-1.5 flex items-start gap-1.5 ${
        isPackPrompt && !matchesPackPrompt ? 'cursor-not-allowed' : 'cursor-pointer'
      }`;
      header.disabled = isPackPrompt && !matchesPackPrompt;
      header.innerHTML = `
        <span class="shrink-0 w-5 h-5 rounded border text-[11px] font-mono font-bold flex items-center justify-center ${meta.colorCls}">
          ${this.escapeHtml(meta.symbol)}
        </span>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1 flex-wrap">
            <span class="text-[11px] font-mono font-bold text-amber-400">${item.c})</span>
            ${badges.join('')}
            ${matchesPackPrompt ? `<span class="ml-auto text-[10px] text-teal-300 font-bold">${en ? 'Click to select' : 'クリックで選択'}</span>` : ''}
          </div>
          <div class="text-xs text-gray-200 leading-snug break-words">${this.escapeHtml(item.n)}</div>
        </div>
      `;
      header.addEventListener('click', () => {
        if (matchesPackPrompt) {
          this.closeMobileDrawer();
          this.callbacks.onAnswerPackLetter(item.c);
          return;
        }
        if (!isCommand) {
          this.callbacks.onFocusRestore();
          return;
        }
        this.selectedItemKey = isSelected ? null : selKey;
        this.render();
        this.callbacks.onFocusRestore();
      });
      row.appendChild(header);

      if (isSelected) {
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'px-2 pb-2 pt-1 flex flex-wrap gap-1 border-t border-gray-700/70';

        const addBtn = (label: string, cls: string, handler: () => void, disabled = false) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = label;
          btn.disabled = disabled || !isCommand;
          btn.className = `px-2 py-1 rounded text-[11px] font-bold border transition ${
            btn.disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
          } ${cls}`;
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (btn.disabled || !this.callbacks.canDispatchCommand()) {
              this.callbacks.onFocusRestore();
              return;
            }
            handler();
          });
          actionsDiv.appendChild(btn);
        };

        const addNote = (text: string) => {
          const span = document.createElement('span');
          span.className = 'w-full text-[10px] text-gray-400 font-mono px-0.5';
          span.textContent = text;
          actionsDiv.appendChild(span);
        };

        if (item.t === FOOD) {
          addBtn(en ? 'Eat (e)' : '食べる (e)', 'bg-orange-900/90 hover:bg-orange-800 text-orange-100 border-orange-600/70', () =>
            this.dispatchMacro([
              { key: 'e', targetItem: item },
              { key: item.c, expectState: WASM_INPUT_PACK, targetItem: item },
            ])
          );
        } else if (item.t === POTION) {
          addBtn(en ? 'Quaff (q)' : '飲む (q)', 'bg-cyan-900/90 hover:bg-cyan-800 text-cyan-100 border-cyan-600/70', () =>
            this.dispatchMacro([
              { key: 'q', targetItem: item },
              { key: item.c, expectState: WASM_INPUT_PACK, targetItem: item },
            ])
          );
          addBtn(en ? 'Call (c)' : '名前 (c)', 'bg-teal-950/90 hover:bg-teal-900 text-teal-200 border-teal-700/70', () => {
            this.closeMobileDrawer();
            this.callbacks.onRenameRequest(item);
          });
        } else if (item.t === SCROL) {
          addBtn(en ? 'Read (r)' : '読む (r)', 'bg-amber-900/90 hover:bg-amber-800 text-amber-100 border-amber-600/70', () =>
            this.dispatchMacro([
              { key: 'r', targetItem: item },
              { key: item.c, expectState: WASM_INPUT_PACK, targetItem: item },
            ])
          );
          addBtn(en ? 'Call (c)' : '名前 (c)', 'bg-teal-950/90 hover:bg-teal-900 text-teal-200 border-teal-700/70', () => {
            this.closeMobileDrawer();
            this.callbacks.onRenameRequest(item);
          });
        } else if (item.t === WAND) {
          addBtn(en ? 'Zap (z+dir)' : '振る (z+方向)', 'bg-violet-900/90 hover:bg-violet-800 text-violet-100 border-violet-600/70', () => {
            this.closeMobileDrawer();
            this.callbacks.onAimRequest({
              verb: en ? 'Zap' : '杖を振る',
              commandKey: 'z',
              itemLetter: item.c,
              itemName: item.n,
              targetItem: item,
            });
          });
          addBtn(en ? 'Call (c)' : '名前 (c)', 'bg-teal-950/90 hover:bg-teal-900 text-teal-200 border-teal-700/70', () => {
            this.closeMobileDrawer();
            this.callbacks.onRenameRequest(item);
          });
        } else if (item.t === WEAPON) {
          if (!(item.e & BEING_WIELDED)) {
            addBtn(en ? 'Wield (w)' : '装備 (w)', 'bg-sky-900/90 hover:bg-sky-800 text-sky-100 border-sky-600/70', () =>
              this.dispatchMacro([
                { key: 'w', targetItem: item },
                { key: item.c, expectState: WASM_INPUT_PACK, targetItem: item },
              ])
            );
          }
          addBtn(en ? 'Throw (t+dir)' : '投げる (t+方向)', 'bg-rose-900/90 hover:bg-rose-800 text-rose-100 border-rose-600/70', () => {
            this.closeMobileDrawer();
            this.callbacks.onAimRequest({
              verb: en ? 'Throw' : '投げる',
              commandKey: 't',
              itemLetter: item.c,
              itemName: item.n,
              targetItem: item,
            });
          });
        } else if (item.t === ARMOR) {
          if (item.e & BEING_WORN) {
            addBtn(en ? 'Take off (T)' : '脱ぐ (T)', 'bg-slate-700 hover:bg-slate-600 text-slate-100 border-slate-500', () =>
              this.dispatchMacro([{ key: 'T', targetItem: item }])
            );
          } else if (wearingArmor) {
            addNote(en ? '* Take off current armor first' : '※ 他の鎧を着用中のため先に脱ぐ必要があります');
          } else {
            addBtn(en ? 'Wear (W)' : '着る (W)', 'bg-indigo-900/90 hover:bg-indigo-800 text-indigo-100 border-indigo-600/70', () =>
              this.dispatchMacro([
                { key: 'W', targetItem: item },
                { key: item.c, expectState: WASM_INPUT_PACK, targetItem: item },
              ])
            );
          }
        } else if (item.t === RING) {
          if (item.e & (ON_LEFT_HAND | ON_RIGHT_HAND)) {
            const handKey = item.e & ON_LEFT_HAND ? 'l' : 'r';
            const steps: MacroStep[] = [{ key: 'R', targetItem: item }];
            if (equippedRings >= 2) {
              steps.push({ key: handKey, expectState: WASM_INPUT_HAND, targetItem: item });
            }
            addBtn(en ? 'Remove (R)' : '外す (R)', 'bg-slate-700 hover:bg-slate-600 text-slate-100 border-slate-500', () =>
              this.dispatchMacro(steps)
            );
          } else if (equippedRings === 0) {
            addBtn(en ? 'Left hand' : '左手にはめる', 'bg-emerald-900/90 hover:bg-emerald-800 text-emerald-100 border-emerald-600/70', () =>
              this.dispatchMacro([
                { key: 'P', targetItem: item },
                { key: item.c, expectState: WASM_INPUT_PACK, targetItem: item },
                { key: 'l', expectState: WASM_INPUT_HAND, targetItem: item },
              ])
            );
            addBtn(en ? 'Right hand' : '右手にはめる', 'bg-emerald-900/90 hover:bg-emerald-800 text-emerald-100 border-emerald-600/70', () =>
              this.dispatchMacro([
                { key: 'P', targetItem: item },
                { key: item.c, expectState: WASM_INPUT_PACK, targetItem: item },
                { key: 'r', expectState: WASM_INPUT_HAND, targetItem: item },
              ])
            );
          } else if (equippedRings === 1) {
            addBtn(en ? 'Put on (P)' : '空き手にはめる (P)', 'bg-emerald-900/90 hover:bg-emerald-800 text-emerald-100 border-emerald-600/70', () =>
              this.dispatchMacro([
                { key: 'P', targetItem: item },
                { key: item.c, expectState: WASM_INPUT_PACK, targetItem: item },
              ])
            );
          } else {
            addNote(en ? '* Both hands already have rings' : '※ 両手に指輪をはめています');
          }
          addBtn(en ? 'Call (c)' : '名前 (c)', 'bg-teal-950/90 hover:bg-teal-900 text-teal-200 border-teal-700/70', () => {
            this.closeMobileDrawer();
            this.callbacks.onRenameRequest(item);
          });
        }

        const dropEquipped = this.isEquipped(item);
        addBtn(en ? 'Drop (d)' : '置く (d)', 'bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-600', () => {
          const confirmMsg = en
            ? `Unequip and drop "${item.n}"?`
            : `装備中の「${item.n}」を外して足元に置きますか？`;
          if (dropEquipped && !window.confirm(confirmMsg)) {
            this.callbacks.onFocusRestore();
            return;
          }
          this.dispatchMacro([
            { key: 'd', targetItem: item },
            { key: item.c, expectState: WASM_INPUT_PACK, targetItem: item },
          ]);
        });

        row.appendChild(actionsDiv);
      }

      this.listEl.appendChild(row);
    }
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
