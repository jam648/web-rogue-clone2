/**
 * messageLog.ts
 * Captures and displays a scrollable history of recent Rogue Clone II Row-0 messages.
 */

import type { GameLanguage } from '../storage/saveManager';

export interface LogEntry {
  text: string;
  time: string;
  count: number;
}

export class MessageLog {
  private container: HTMLElement;
  private listEl: HTMLElement;
  private toggleExpandBtn: HTMLButtonElement | null;
  private clearBtn: HTMLButtonElement | null;
  private entries: LogEntry[] = [];
  private lastRaw = '';
  private isExpanded = false;
  private maxEntries = 60;
  private language: GameLanguage;
  private onLayoutChange?: () => void;
  private onInteractionDone?: () => void;

  constructor(onLayoutChange?: () => void, onInteractionDone?: () => void, language: GameLanguage = 'ja') {
    this.container = document.getElementById('message-log-panel')!;
    this.listEl = document.getElementById('message-log-list')!;
    this.toggleExpandBtn = document.getElementById('btn-toggle-log-expand') as HTMLButtonElement | null;
    this.clearBtn = document.getElementById('btn-clear-log') as HTMLButtonElement | null;
    this.language = language;
    this.onLayoutChange = onLayoutChange;
    this.onInteractionDone = onInteractionDone;

    if (this.language === 'en') {
      const titleEl = document.getElementById('message-log-title');
      if (titleEl) titleEl.textContent = 'Message Log (LOG)';
      if (this.toggleExpandBtn) this.toggleExpandBtn.textContent = 'Expand ▲';
      if (this.clearBtn) this.clearBtn.textContent = 'Clear';
      this.render();
    }

    this.toggleExpandBtn?.addEventListener('click', () => {
      this.isExpanded = !this.isExpanded;
      this.applyExpandState();
      this.onLayoutChange?.();
      this.onInteractionDone?.();
    });

    this.clearBtn?.addEventListener('click', () => {
      this.clear();
      this.onInteractionDone?.();
    });
  }

  public setVisible(visible: boolean) {
    if (visible) {
      this.container.classList.remove('hidden');
    } else {
      this.container.classList.add('hidden');
    }
    this.onLayoutChange?.();
  }

  public clear() {
    this.entries = [];
    this.lastRaw = '';
    this.render();
  }

  /**
   * Record Row-0 message text from Wasm screen buffer.
   */
  public pushFromRow0(raw: string) {
    const cleaned = raw
      .replace(/［続く］/g, '')
      .replace(/--More--/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) {
      // Row cleared: the same message later is a new occurrence.
      this.lastRaw = '';
      return;
    }
    if (cleaned === this.lastRaw) return;
    this.lastRaw = cleaned;

    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(
      now.getSeconds()
    ).padStart(2, '0')}`;

    const prev = this.entries[this.entries.length - 1];
    if (prev && prev.text === cleaned) {
      prev.count += 1;
      prev.time = time;
    } else {
      this.entries.push({ text: cleaned, time, count: 1 });
      if (this.entries.length > this.maxEntries) {
        this.entries.shift();
      }
    }

    this.render();
  }

  private applyExpandState() {
    this.container.dataset.expanded = this.isExpanded ? 'true' : 'false';
    this.container.classList.toggle('h-[82px]', !this.isExpanded);
    this.container.classList.toggle('h-52', this.isExpanded);
    if (this.toggleExpandBtn) {
      this.toggleExpandBtn.textContent =
        this.language === 'en'
          ? this.isExpanded ? 'Collapse ▼' : 'Expand ▲'
          : this.isExpanded ? '標準に戻す ▼' : '履歴を広げる ▲';
    }
    this.listEl.scrollTop = this.listEl.scrollHeight;
  }

  private render() {
    if (this.entries.length === 0) {
      const emptyText = this.language === 'en' ? 'No messages yet.' : 'まだメッセージ履歴はありません。';
      this.listEl.innerHTML = `<div class="text-gray-500 text-[11px] font-mono">${emptyText}</div>`;
      return;
    }

    const html = this.entries
      .map((entry, idx) => {
        const isLatest = idx === this.entries.length - 1;
        const textCls = isLatest ? 'text-amber-200 font-semibold' : 'text-gray-400';
        const countBadge =
          entry.count > 1
            ? `<span class="ml-1.5 px-1 rounded bg-gray-800 text-amber-400 text-[10px] font-mono">x${entry.count}</span>`
            : '';
        return `
          <div class="flex items-baseline gap-2 text-[11px] leading-snug">
            <span class="text-gray-600 font-mono text-[10px] shrink-0">${entry.time}</span>
            <span class="${textCls} break-words">${this.escapeHtml(entry.text)}${countBadge}</span>
          </div>
        `;
      })
      .join('');

    this.listEl.innerHTML = html;
    this.listEl.scrollTop = this.listEl.scrollHeight;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
