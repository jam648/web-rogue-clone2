/**
 * virtualPad.ts
 * On-screen touch D-Pad, Run modifier, and multi-category action palettes.
 * Uses Pointer Events (pointerdown) to prevent touch+mouse double-firing on mobile browsers.
 */

import { InputQueue } from '../engine/inputQueue';
import type { GameLanguage } from '../storage/saveManager';

export class VirtualPad {
  private container: HTMLElement;
  private inputQueue: InputQueue;
  private isFastRun = false;
  private language: GameLanguage;
  private runToggleBtn: HTMLButtonElement | null = null;
  private onVisibilityChange?: () => void;
  private onUserInput?: (key: string | number) => boolean | void;

  constructor(
    inputQueue: InputQueue,
    onVisibilityChange?: () => void,
    onUserInput?: (key: string | number) => boolean | void,
    language: GameLanguage = 'ja'
  ) {
    this.container = document.getElementById('virtual-pad')!;
    this.inputQueue = inputQueue;
    this.onVisibilityChange = onVisibilityChange;
    this.onUserInput = onUserInput;
    this.language = language;
    this.runToggleBtn = document.getElementById('vpad-toggle-run') as HTMLButtonElement | null;

    if (this.language === 'en') {
      this.applyEnglishLabels();
    }
    this.setupTabs();
    this.setupFastRunToggle();
    this.setupButtonEvents();
  }

  private applyEnglishLabels() {
    if (this.runToggleBtn) this.runToggleBtn.textContent = 'Run (OFF)';
    const tabLabels: Record<string, string> = {
      'vpad-tab-main': 'Main',
      'vpad-tab-use': 'Use',
      'vpad-tab-equip': 'Equip',
      'vpad-tab-info': 'Misc',
    };
    for (const [id, text] of Object.entries(tabLabels)) {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    }
    const keyLabels: Record<string, string> = {
      f: 'Fight (f)',
      m: 'Move (m)',
      '.': 'Rest (.)',
      ' ': 'More (Space)',
      '0o33': 'Cancel (Esc)',
      '<': 'Up (<)',
      '>': 'Down (>)',
      s: 'Search (s)',
      ',': 'Get (,)',
      i: 'Pack (i)',
      e: 'Eat (e)',
      q: 'Quaff (q)',
      r: 'Read (r)',
      z: 'Zap (z)',
      t: 'Throw (t)',
      d: 'Drop (d)',
      w: 'Wield (w)',
      W: 'Wear (W)',
      T: 'Take off (T)',
      P: 'Put on (P)',
      R: 'Remove (R)',
      ')': 'Weapon ())',
      c: 'Call (c)',
      D: 'Discov (D)',
      S: 'Save (S)',
      '?': 'Help (?)',
      Q: 'Quit (Q)',
      v: 'Version (v)',
    };
    this.container.querySelectorAll<HTMLButtonElement>('.vpad-btn').forEach((btn) => {
      const k = btn.dataset.key;
      if (k && keyLabels[k]) {
        btn.textContent = keyLabels[k];
      }
    });
  }

  public setVisible(visible: boolean) {
    document.body.dataset.vpadOpen = visible ? 'true' : 'false';
    if (visible) {
      this.container.classList.remove('hidden');
      this.container.classList.add('flex');
    } else {
      this.container.classList.add('hidden');
      this.container.classList.remove('flex');
    }
    this.onVisibilityChange?.();
    requestAnimationFrame(() => this.onVisibilityChange?.());
  }

  private setupTabs() {
    const tabs = this.container.querySelectorAll<HTMLButtonElement>('.vpad-tab');
    const panels = this.container.querySelectorAll<HTMLElement>('.vpad-panel');

    tabs.forEach((tab) => {
      const targetPanelId = tab.dataset.panel;
      if (!targetPanelId) return;

      tab.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();

        tabs.forEach((t) => {
          t.classList.remove('bg-indigo-600', 'text-white');
          t.classList.add('bg-gray-800', 'text-gray-300');
        });
        tab.classList.remove('bg-gray-800', 'text-gray-300');
        tab.classList.add('bg-indigo-600', 'text-white');

        panels.forEach((p) => {
          if (p.id === targetPanelId) {
            p.classList.remove('hidden');
            p.classList.add('grid');
          } else {
            p.classList.remove('grid');
            p.classList.add('hidden');
          }
        });
      });
    });
  }

  private setupFastRunToggle() {
    if (!this.runToggleBtn) return;

    this.runToggleBtn.addEventListener('pointerdown', (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();

      this.isFastRun = !this.isFastRun;

      const en = this.language === 'en';
      if (this.isFastRun) {
        this.runToggleBtn!.textContent = en ? 'Run (ON)' : '走る (ON)';
        this.runToggleBtn!.classList.remove('bg-gray-800', 'text-gray-300', 'border-gray-700');
        this.runToggleBtn!.classList.add('bg-amber-600', 'text-gray-950', 'border-amber-400');
      } else {
        this.runToggleBtn!.textContent = en ? 'Run (OFF)' : '走る (OFF)';
        this.runToggleBtn!.classList.remove('bg-amber-600', 'text-gray-950', 'border-amber-400');
        this.runToggleBtn!.classList.add('bg-gray-800', 'text-gray-300', 'border-gray-700');
      }
    });
  }

  private setupButtonEvents() {
    // 1. D-Pad Direction Buttons (support normal / run keys)
    const dirButtons = this.container.querySelectorAll<HTMLButtonElement>('.vpad-dir-btn');
    dirButtons.forEach((btn) => {
      const normalKey = btn.dataset.key;
      const runKey = btn.dataset.runKey || normalKey;
      if (!normalKey) return;

      btn.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const keyToSend = this.isFastRun ? runKey! : normalKey;
        if (this.onUserInput && this.onUserInput(keyToSend) === true) return;
        this.inputQueue.pushKey(keyToSend);
      });
    });

    // 2. Generic Action Buttons
    const buttons = this.container.querySelectorAll<HTMLButtonElement>('.vpad-btn');
    buttons.forEach((btn) => {
      const rawKey = btn.dataset.key;
      if (!rawKey) return;

      btn.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const parsedKey: string | number =
          rawKey === '0o33' || rawKey === '27'
            ? 27
            : rawKey === '13' || rawKey === 'Enter'
              ? 13
              : rawKey;
        if (this.onUserInput && this.onUserInput(parsedKey) === true) return;

        if (typeof parsedKey === 'number') {
          this.inputQueue.pushByte(parsedKey);
        } else {
          this.inputQueue.pushKey(parsedKey);
        }
      });
    });
  }
}
