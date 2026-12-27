/**
 * inputQueue.ts
 * Manages async input bridge between JS event listeners and Wasm rgetchar()
 * Supports Ctrl/Cmd/Shift+Arrow fast run, Vi keys, Numpad, and Ctrl+letter Rogue commands
 * without hijacking standard macOS Cmd shortcuts (Cmd+R, Cmd+T, Cmd+W, Cmd+C, etc.).
 * Optionally focuses a hidden <input id="key-capture-input"> during gameplay so
 * Vimium/Surfingkeys-style browser extensions pass keys straight to the game.
 */

export class InputQueue {
  private queue: number[] = [];
  private waiter: ((key: number) => void) | null = null;
  private pressedKeys = new Set<string>();
  private arrowTimeout: number | null = null;
  private avoidVimExtensions = false;
  private captureInput: HTMLInputElement | null = null;
  private onManualKeyCallback: ((e: KeyboardEvent) => boolean | void) | null = null;

  constructor() {
    this.captureInput = document.getElementById('key-capture-input') as HTMLInputElement | null;
    this.setupKeyboardListeners();
  }

  /**
   * Optional hook invoked on manual gameplay keydown before pushing to Wasm.
   * Returning true consumes the key (e.g. Escape cancelling aiming mode).
   */
  public setOnManualKey(cb: (e: KeyboardEvent) => boolean | void) {
    this.onManualKeyCallback = cb;
  }

  /** Enable or disable focusing the hidden input field to avoid Vimium-like extensions. */
  public setAvoidVimExtensions(enabled: boolean) {
    this.avoidVimExtensions = enabled;
    if (enabled) {
      this.focusCaptureInput();
    } else if (document.activeElement === this.captureInput) {
      this.captureInput?.blur();
    }
  }

  public getAvoidVimExtensions(): boolean {
    return this.avoidVimExtensions;
  }

  private isTouchOrNarrowViewport(): boolean {
    return (
      window.innerWidth < 1024 ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
    );
  }

  /** Blur the hidden key-capture input (e.g. before opening a scrollable modal). */
  public blurCaptureInput() {
    if (document.activeElement === this.captureInput) {
      this.captureInput?.blur();
    }
  }

  /** Focus the hidden key-capture input when gameplay is active on desktop and no modal is open. */
  public focusCaptureInput() {
    if (!this.avoidVimExtensions) return;
    if (this.isTouchOrNarrowViewport()) {
      this.blurCaptureInput();
      return;
    }
    if (this.isUiBlocking()) return;
    if (!this.captureInput) {
      this.captureInput = document.getElementById('key-capture-input') as HTMLInputElement | null;
    }
    if (!this.captureInput) return;

    const active = document.activeElement as HTMLElement | null;
    if (active && active !== this.captureInput && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) {
      return;
    }
    try {
      this.captureInput.focus({ preventScroll: true });
    } catch {
      this.captureInput.focus();
    }
  }

  /**
   * Called by Wasm Asyncify getch
   */
  public async getNextKey(): Promise<number> {
    if (this.queue.length > 0) {
      return this.queue.shift()!;
    }
    return new Promise<number>((resolve) => {
      this.waiter = resolve;
    });
  }

  /** Drop keys queued before the game (or a fresh run) starts. */
  public clear() {
    this.queue = [];
    this.pressedKeys.clear();
    if (this.arrowTimeout) {
      clearTimeout(this.arrowTimeout);
      this.arrowTimeout = null;
    }
  }

  /**
   * True while a UI modal / drawer is open. Keys typed then (reading the
   * manual, browsing docs, start screen, item naming) must not reach the game.
   */
  public isUiBlocking(): boolean {
    const modalIds = [
      'start-modal',
      'ohta-doc-modal',
      'history-modal',
      'manual-modal',
      'score-modal',
      'name-item-modal',
      'compendium-modal',
      'achievements-modal',
      'feedback-modal',
    ];
    for (const id of modalIds) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) return true;
    }
    const sidebar = document.getElementById('sidebar');
    return !!sidebar && !sidebar.classList.contains('translate-x-full');
  }

  /** Escape closes docs/manual/compendium/achievements/feedback/drawer instead of cancelling a game command. */
  private closeTopUi(): boolean {
    for (const id of ['feedback-modal', 'name-item-modal', 'achievements-modal', 'compendium-modal', 'ohta-doc-modal', 'history-modal', 'manual-modal']) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) {
        el.classList.add('hidden');
        this.focusCaptureInput();
        return true;
      }
    }
    const sidebar = document.getElementById('sidebar');
    if (sidebar && !sidebar.classList.contains('translate-x-full')) {
      sidebar.classList.add('translate-x-full');
      const overlay = document.getElementById('sidebar-overlay');
      overlay?.classList.remove('opacity-100');
      overlay?.classList.add('opacity-0', 'pointer-events-none');
      this.focusCaptureInput();
      return true;
    }
    return false;
  }

  public pushByte(code: number) {
    if (this.isUiBlocking()) return;
    if (this.waiter) {
      const resolve = this.waiter;
      this.waiter = null;
      resolve(code);
    } else {
      this.queue.push(code);
    }
  }

  /**
   * Push a character, UTF-8 string or ASCII code directly into the queue
   */
  public pushKey(key: number | string) {
    if (typeof key === 'string') {
      const bytes = new TextEncoder().encode(key);
      for (let i = 0; i < bytes.length; i++) {
        this.pushByte(bytes[i]);
      }
    } else {
      this.pushByte(key);
    }
  }

  private isNormalInputTarget(target: HTMLElement | null): boolean {
    if (!target) return false;
    if (target.id === 'key-capture-input') return false;
    return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';
  }

  private clearCaptureValue() {
    if (this.captureInput && this.captureInput.value) {
      this.captureInput.value = '';
    }
  }

  private setupKeyboardListeners() {
    let isComposing = false;

    this.captureInput?.addEventListener('input', () => {
      if (!isComposing) {
        this.clearCaptureValue();
      }
    });

    window.addEventListener('compositionstart', () => {
      isComposing = true;
    });

    window.addEventListener('compositionend', (e: CompositionEvent) => {
      isComposing = false;
      const target = e.target as HTMLElement | null;
      if (this.isNormalInputTarget(target)) {
        return;
      }
      if (target && target.id === 'key-capture-input') {
        this.clearCaptureValue();
      }
      if (e.data) {
        this.pushKey(e.data);
      }
    });

    window.addEventListener('keydown', (e: KeyboardEvent) => {
      // Don't intercept when focusing real input fields (name input, etc.)
      const target = e.target as HTMLElement | null;
      if (this.isNormalInputTarget(target)) {
        return;
      }

      // Always handle Arrow keys even if a stale IME composition flag was left behind
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        if (this.isUiBlocking()) return;
        isComposing = false;
        if (this.onManualKeyCallback && this.onManualKeyCallback(e) === true) {
          e.preventDefault();
          this.clearCaptureValue();
          return;
        }
        e.preventDefault();
        this.pressedKeys.add(e.key);
        const isFastRun = e.ctrlKey || e.metaKey || e.shiftKey;
        this.handleArrowKeys(isFastRun, e.key);
        return;
      }

      if (e.isComposing || isComposing) {
        return;
      }

      if (this.isUiBlocking()) {
        if (e.key === 'Escape' && this.closeTopUi()) {
          e.preventDefault();
        }
        return;
      }

      if (this.onManualKeyCallback && this.onManualKeyCallback(e) === true) {
        e.preventDefault();
        this.clearCaptureValue();
        return;
      }

      this.pressedKeys.add(e.key);

      // Let standard macOS Cmd+letter / browser shortcuts pass through (Cmd+R, Cmd+T, Cmd+W, Cmd+C, etc.)
      if (e.metaKey) {
        return;
      }

      // Handle Numpad keys (1-9)
      if (e.code.startsWith('Numpad') || (e.key >= '0' && e.key <= '9' && e.location === 3)) {
        e.preventDefault();
        const isFastRun = e.ctrlKey;
        const numpadMap: Record<string, string> = {
          Numpad7: isFastRun ? 'Y' : 'y',
          Numpad8: isFastRun ? 'K' : 'k',
          Numpad9: isFastRun ? 'U' : 'u',
          Numpad4: isFastRun ? 'H' : 'h',
          Numpad5: '.',
          Numpad6: isFastRun ? 'L' : 'l',
          Numpad1: isFastRun ? 'B' : 'b',
          Numpad2: isFastRun ? 'J' : 'j',
          Numpad3: isFastRun ? 'N' : 'n',
          Numpad0: 's',
          NumpadDecimal: '>',
        };
        const mapped = numpadMap[e.code];
        if (mapped) {
          this.pushKey(mapped);
          this.clearCaptureValue();
          return;
        }
      }

      // Special keys
      if (e.key === 'Escape') {
        e.preventDefault();
        this.pushByte(0o33); // 27
        this.clearCaptureValue();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        this.pushByte(13); // '\r'
        this.clearCaptureValue();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        this.pushByte(8);
        this.clearCaptureValue();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        this.pushByte(9);
        this.clearCaptureValue();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        this.pushByte(32);
        this.clearCaptureValue();
        return;
      }

      // Handle Ctrl+letter Rogue control commands (^H, ^J, ^K, ^L, ^P, ^R, etc.)
      if (e.key.length === 1) {
        if (e.ctrlKey && !e.altKey) {
          const upper = e.key.toUpperCase().charCodeAt(0);
          if (upper >= 64 && upper <= 95) {
            e.preventDefault();
            this.pushByte(upper - 64);
            this.clearCaptureValue();
            return;
          }
        } else if (!e.altKey) {
          e.preventDefault();
          this.pushKey(e.key);
          this.clearCaptureValue();
          return;
        }
      }
    });

    window.addEventListener('keyup', (e: KeyboardEvent) => {
      this.pressedKeys.delete(e.key);
      if (e.target === this.captureInput) {
        this.clearCaptureValue();
      }
    });

    window.addEventListener('blur', () => {
      isComposing = false;
      this.pressedKeys.clear();
    });
  }

  private handleArrowKeys(isFastRun: boolean, triggerKey: string) {
    if (this.arrowTimeout) {
      clearTimeout(this.arrowTimeout);
      this.arrowTimeout = null;
    }

    const up = this.pressedKeys.has('ArrowUp');
    const down = this.pressedKeys.has('ArrowDown');
    const left = this.pressedKeys.has('ArrowLeft');
    const right = this.pressedKeys.has('ArrowRight');

    const keyU = isFastRun ? 'U' : 'u';
    const keyN = isFastRun ? 'N' : 'n';
    const keyB = isFastRun ? 'B' : 'b';
    const keyY = isFastRun ? 'Y' : 'y';
    const keyK = isFastRun ? 'K' : 'k';
    const keyJ = isFastRun ? 'J' : 'j';
    const keyH = isFastRun ? 'H' : 'h';
    const keyL = isFastRun ? 'L' : 'l';

    // Diagonal combinations
    if (up && right) {
      this.pushKey(keyU);
      return;
    }
    if (down && right) {
      this.pushKey(keyN);
      return;
    }
    if (down && left) {
      this.pushKey(keyB);
      return;
    }
    if (up && left) {
      this.pushKey(keyY);
      return;
    }

    // Small debounce (25ms) to catch near-simultaneous 2-key presses,
    // falling back to triggerKey so quick taps (<25ms) are never dropped.
    this.arrowTimeout = window.setTimeout(() => {
      if (this.pressedKeys.has('ArrowUp') && this.pressedKeys.has('ArrowRight')) {
        this.pushKey(keyU);
      } else if (this.pressedKeys.has('ArrowDown') && this.pressedKeys.has('ArrowRight')) {
        this.pushKey(keyN);
      } else if (this.pressedKeys.has('ArrowDown') && this.pressedKeys.has('ArrowLeft')) {
        this.pushKey(keyB);
      } else if (this.pressedKeys.has('ArrowUp') && this.pressedKeys.has('ArrowLeft')) {
        this.pushKey(keyY);
      } else if (this.pressedKeys.has('ArrowUp') || triggerKey === 'ArrowUp') {
        this.pushKey(keyK);
      } else if (this.pressedKeys.has('ArrowDown') || triggerKey === 'ArrowDown') {
        this.pushKey(keyJ);
      } else if (this.pressedKeys.has('ArrowLeft') || triggerKey === 'ArrowLeft') {
        this.pushKey(keyH);
      } else if (this.pressedKeys.has('ArrowRight') || triggerKey === 'ArrowRight') {
        this.pushKey(keyL);
      }
      this.arrowTimeout = null;
    }, 25);
  }
}
