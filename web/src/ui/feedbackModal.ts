/**
 * feedbackModal.ts
 * Friendly, jargon-free Bug Report & Feedback modal designed for both
 * non-technical players (1-tap mail app launch or copy-paste) and GitHub users.
 */

import { SaveManager } from '../storage/saveManager';

const CONTACT_PARTS = ['muse-zave', 'muse.ai'];

export class FeedbackModal {
  private modal: HTMLElement | null;
  private messageInput: HTMLTextAreaElement | null;
  private includeEnvCheck: HTMLInputElement | null;
  private statusEl: HTMLElement | null;
  private emailDisplayEl: HTMLElement | null;
  private selectedCategory = '不具合・バグ';
  private onClose: () => void;

  constructor(onClose: () => void) {
    this.onClose = onClose;
    this.modal = document.getElementById('feedback-modal');
    this.messageInput = document.getElementById('feedback-message') as HTMLTextAreaElement | null;
    this.includeEnvCheck = document.getElementById('feedback-include-env') as HTMLInputElement | null;
    this.statusEl = document.getElementById('feedback-copy-status');
    this.emailDisplayEl = document.getElementById('feedback-email-display');

    this.setupEvents();
  }

  private getContactEmail(): string {
    return CONTACT_PARTS.join('@');
  }

  private getGithubIssuesBaseUrl(): string | null {
    const repoLink = document.querySelector<HTMLAnchorElement>('a[title="GitHub Repository"]')?.href;
    if (!repoLink) return null;
    return `${repoLink.replace(/\/+$/, '')}/issues/new`;
  }

  private setupEvents() {
    document.getElementById('btn-close-feedback')?.addEventListener('click', () => this.close());
    document.getElementById('btn-close-feedback-bottom')?.addEventListener('click', () => this.close());
    this.modal?.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

    const catButtons = document.querySelectorAll<HTMLButtonElement>('.feedback-cat-btn');
    catButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-cat');
        if (!cat) return;
        this.selectedCategory = cat;
        catButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('bg-amber-600', active);
          b.classList.toggle('text-gray-950', active);
          b.classList.toggle('border-amber-400', active);
          b.classList.toggle('bg-gray-800', !active);
          b.classList.toggle('text-gray-300', !active);
          b.classList.toggle('border-gray-700', !active);
        });
      });
    });

    document.getElementById('btn-feedback-mailto')?.addEventListener('click', () => {
      const subject = `[Rogue Clone II] ${this.selectedCategory}`;
      const body = this.buildReportBody();
      const mailtoUrl = `mailto:${this.getContactEmail()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailtoUrl;
      this.showStatus('メールアプリを起動しました。開かない場合は「報告内容をコピーする」をご利用ください。');
    });

    document.getElementById('btn-feedback-copy')?.addEventListener('click', async () => {
      const fullText = `宛先: ${this.getContactEmail()}\n件名: [Rogue Clone II] ${this.selectedCategory}\n\n${this.buildReportBody()}`;
      const ok = await this.copyText(fullText);
      this.showStatus(
        ok
          ? '報告内容をコピーしました！普段お使いのメールに貼り付けて送れます。'
          : 'コピーできませんでした。下の宛先アドレスへ直接お送りください。'
      );
    });

    document.getElementById('btn-feedback-copy-email')?.addEventListener('click', async () => {
      const ok = await this.copyText(this.getContactEmail());
      this.showStatus(ok ? 'メールアドレスをコピーしました！' : 'メールアドレスを選択してコピーしてください。');
    });

    document.getElementById('btn-feedback-github')?.addEventListener('click', (e) => {
      e.preventDefault();
      const base = this.getGithubIssuesBaseUrl();
      if (!base) return;
      const title = `[${this.selectedCategory}] `;
      const body = this.buildReportBody();
      const url = `${base}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    });
  }

  private collectEnvironmentSummary(): string {
    const settings = SaveManager.getSettings();
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const deviceLabel = isTouch ? 'スマホ・タブレット' : 'PC';
    const renderLabel = settings.renderMode === 'tile' ? 'モダンタイル' : 'クラシックASCII';
    const camLabel = settings.cameraMode === 'follow' ? '追従ズーム' : '全体表示';
    const floor = document.getElementById('hud-floor')?.textContent?.trim() || '開始前';
    const hp = document.getElementById('hud-hp-text')?.textContent?.trim() || '-';
    const logs = Array.from(document.querySelectorAll('#message-log-list > div'))
      .map((el) => el.textContent?.replace(/\s+/g, ' ').trim() || '')
      .filter((t) => t && !t.includes('まだメッセージ履歴はありません'))
      .slice(-3);

    const lines = [
      '--- 環境情報（自動入力） ---',
      `端末: ${deviceLabel} (${window.innerWidth}x${window.innerHeight})`,
      `表示設定: ${renderLabel} / ${camLabel} / 仮想パッド:${settings.showVPad ? 'ON' : 'OFF'}`,
      `状況: ${floor} (HP ${hp})`,
    ];
    if (logs.length > 0) {
      lines.push(`直近ログ: ${logs.join(' | ')}`);
    }
    return lines.join('\n');
  }

  private buildReportBody(): string {
    const rawMsg = this.messageInput?.value.trim() || '（ここに状況を書いてください）';
    const parts = [`【種類】${this.selectedCategory}`, '', '【内容】', rawMsg];
    if (this.includeEnvCheck?.checked) {
      parts.push('', this.collectEnvironmentSummary());
    }
    return parts.join('\n');
  }

  private async copyText(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }

  private showStatus(msg: string) {
    if (!this.statusEl) return;
    this.statusEl.textContent = msg;
    this.statusEl.classList.remove('hidden');
  }

  public open() {
    if (!this.modal) return;
    if (this.emailDisplayEl) {
      this.emailDisplayEl.textContent = this.getContactEmail();
    }
    this.statusEl?.classList.add('hidden');
    this.modal.classList.remove('hidden');
    setTimeout(() => this.messageInput?.focus(), 30);
  }

  public close() {
    this.modal?.classList.add('hidden');
    this.onClose();
  }
}
