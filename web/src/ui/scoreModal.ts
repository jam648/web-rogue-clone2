/**
 * scoreModal.ts
 * Retro Terminal Modal displaying high scores, latest run results,
 * rich 1200x630 Result Card PNG preview, X (Twitter) / image clipboard / PNG download sharing,
 * and on-demand NetHack-style post-death pack reveal.
 */

import { SaveManager, ScoreRecord } from '../storage/saveManager';
import type { RevealedPackItem } from '../engine/wasmLoader';
import { SITE_SHARE_URL } from '../data/achievementsData';
import {
  canUseNativeImageShare,
  canvasToPngFile,
  copyCanvasToClipboard,
  downloadCanvasPng,
  preloadResultCardAssets,
  renderResultCardCanvas,
} from './resultCard';
import type { AchievementsManager } from './achievements';

export class ScoreModal {
  private modal: HTMLElement;
  private resultContainer: HTMLElement;
  private listContainer: HTMLElement;
  private achievements: AchievementsManager | null = null;

  constructor() {
    this.modal = document.getElementById('score-modal')!;
    this.resultContainer = document.getElementById('latest-run-box')!;
    this.listContainer = document.getElementById('scores-list')!;

    document.getElementById('btn-close-scores')?.addEventListener('click', () => this.hide());
    document.getElementById('btn-close-scores-bottom')?.addEventListener('click', () => this.hide());
    document.getElementById('btn-view-scores')?.addEventListener('click', () => {
      this.show();
    });
  }

  public setAchievementsManager(ach: AchievementsManager) {
    this.achievements = ach;
  }

  public show(latestRun?: ScoreRecord, revealedPack?: RevealedPackItem[]) {
    this.renderLatestRun(latestRun, revealedPack);
    this.renderScores(latestRun);
    this.modal.classList.remove('hidden');
  }

  public hide() {
    this.modal.classList.add('hidden');
  }

  private buildShareText(latest: ScoreRecord, titleName: string): string {
    const isVictory = latest.reason.includes('生きて帰り');
    const headline = isVictory
      ? `【Rogue Clone II】イェンダーの魔除けを持ち帰った！`
      : `【Rogue Clone II】運命の洞窟 冒険の記録`;
    const who = titleName ? `《${titleName}》${latest.name}` : latest.name;
    return [
      headline,
      `${who} / 到達: 地下${latest.level}階 / 金塊: ${latest.gold.toLocaleString()} / 得点: ${latest.score.toLocaleString()}点`,
      `結末: ${latest.reason || '運命の洞窟で力尽きた。'}`,
      SITE_SHARE_URL,
      `#RogueCloneII #ローグ`,
    ].join('\n');
  }

  private renderLatestRun(latest?: ScoreRecord, revealedPack?: RevealedPackItem[]) {
    if (!this.resultContainer) return;

    if (!latest) {
      this.resultContainer.classList.add('hidden');
      this.resultContainer.innerHTML = '';
      return;
    }

    const settings = SaveManager.getSettings();
    const titleName = this.achievements?.getEquippedTitleName() || '';
    const cardOpts = {
      record: latest,
      heroSkin: settings.heroSkin,
      cardFrame: settings.cardFrame,
      titleName,
      unlockedAchievements: this.achievements?.getUnlockedCount() ?? 0,
      totalAchievements: this.achievements?.getTotalCount() ?? 24,
    };
    let cardCanvas = renderResultCardCanvas(cardOpts);
    const cardPreviewUrl = cardCanvas.toDataURL('image/png');

    const shareText = this.buildShareText(latest, titleName);
    const shareUrl = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}`;

    const hasPack = Boolean(revealedPack && revealedPack.length > 0);
    const packRowsHtml = hasPack
      ? revealedPack!
          .map((item) => {
            const unidBadge = !item.wasId
              ? '<span class="px-1 rounded bg-amber-950 text-amber-300 border border-amber-700/70 text-[9px] font-bold">未鑑定</span>'
              : '';
            const curseBadge = item.cursed
              ? '<span class="px-1 rounded bg-red-950 text-red-300 border border-red-700/70 text-[9px] font-bold">呪い</span>'
              : '';
            const origNote =
              !item.wasId && item.orig && item.orig !== item.real
                ? `<span class="text-gray-500 text-[10px]">（${this.escapeHtml(item.orig)}）</span>`
                : '';
            return `
              <div class="flex items-baseline gap-1.5 flex-wrap leading-snug">
                <span class="text-amber-400 font-bold shrink-0">${this.escapeHtml(item.c)})</span>
                <span class="${!item.wasId ? 'text-teal-200 font-semibold' : 'text-gray-300'}">${this.escapeHtml(item.real)}</span>
                ${origNote}
                ${unidBadge}
                ${curseBadge}
              </div>
            `;
          })
          .join('')
      : '';

    const packButtonHtml = hasPack
      ? `<button id="btn-toggle-pack-reveal" type="button" class="px-3 py-1.5 rounded bg-teal-950/90 hover:bg-teal-900 text-teal-200 border border-teal-700/80 text-xs font-bold cursor-pointer transition">
          持ち物の正体を見る（全品鑑定）
        </button>`
      : '';

    const packBoxHtml = hasPack
      ? `<div id="revealed-pack-box" class="hidden retro-frame-inner p-3 rounded border border-teal-900/70 bg-gray-950/75 space-y-1.5">
          <div class="flex items-center justify-between border-b border-teal-900/50 pb-1 text-xs flex-wrap gap-1">
            <span class="text-teal-300 font-bold tracking-wider">── 最終持ち物の正体（全品鑑定） ──</span>
            <span class="text-[10px] text-gray-400">図鑑には自力識別分のみ反映されます</span>
          </div>
          <div class="max-h-40 overflow-y-auto space-y-1 pr-1 text-[11px] font-mono">
            ${packRowsHtml}
          </div>
        </div>`
      : '';

    const nativeImageShare = canUseNativeImageShare();
    // Use <button> + window.open instead of <a href="...twitter.com/intent/...">
    // so iOS Safari content blockers (e.g. 280blocker / AdGuard social filters) do not hide the button.
    const shareButtonsHtml = nativeImageShare
      ? `<button id="btn-native-post-img" type="button" class="px-3 py-1.5 rounded bg-sky-700 hover:bg-sky-600 text-white border border-sky-400/80 text-xs font-bold cursor-pointer transition inline-flex items-center gap-1">
          <span>画像付きでシェア</span>
        </button>
        <button id="btn-post-x" type="button" class="px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 text-sky-200 border border-sky-700/70 text-xs font-bold cursor-pointer transition inline-flex items-center gap-1">
          <span>X でテキスト投稿</span>
        </button>`
      : `<button id="btn-post-x" type="button" class="px-3 py-1.5 rounded bg-sky-900 hover:bg-sky-800 text-sky-100 border border-sky-600/80 text-xs font-bold cursor-pointer transition inline-flex items-center gap-1">
          <span>X でシェア</span>
        </button>
        <button id="btn-copy-card-img" type="button" class="px-3 py-1.5 rounded bg-indigo-900/90 hover:bg-indigo-800 text-indigo-100 border border-indigo-600/80 text-xs font-bold cursor-pointer transition">
          画像をコピー
        </button>`;
    const shareHintText = nativeImageShare
      ? '「画像付きでシェア」から端末の共有シートでXアプリ等へこのリザルト画像を直接添付できます。'
      : '「X でシェア」はサイトURL付きのカード投稿を開きます。「画像をコピー」後にX投稿画面で貼り付け（Cmd+V / Ctrl+V）すると、このリザルト画像をそのまま添付できます。';

    this.resultContainer.classList.remove('hidden');
    this.resultContainer.innerHTML = `
      <div class="retro-frame-inner p-3 rounded border border-amber-900/80 bg-amber-950/25 space-y-2.5">
        <div class="flex items-center justify-between border-b border-amber-900/60 pb-1 text-xs">
          <span class="text-amber-400 font-bold tracking-wider">── 冒険の結末（リザルトカード） ──</span>
          <span class="text-gray-400 text-[11px]">${this.escapeHtml(latest.date)}</span>
        </div>

        <div class="rounded overflow-hidden border border-gray-700/80 bg-gray-950 shadow-lg">
          <img id="result-card-preview" src="${cardPreviewUrl}" alt="冒険のリザルトカード" class="w-full h-auto block" />
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div class="flex flex-wrap items-center gap-1.5">
            ${shareButtonsHtml}
            <button id="btn-save-card-png" type="button" class="px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-600 text-xs font-semibold cursor-pointer transition">
              画像を保存 (PNG)
            </button>
            <button id="btn-copy-result" type="button" class="px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-700 text-xs font-semibold cursor-pointer transition">
              テキストコピー
            </button>
          </div>
          ${packButtonHtml}
        </div>
        <p class="text-[10px] text-gray-400 leading-snug">
          ${shareHintText}
        </p>
      </div>
      ${packBoxHtml}
    `;

    void preloadResultCardAssets(settings.heroSkin).then(() => {
      const refreshed = renderResultCardCanvas(cardOpts);
      cardCanvas = refreshed;
      const imgEl = document.getElementById('result-card-preview') as HTMLImageElement | null;
      if (imgEl) {
        imgEl.src = refreshed.toDataURL('image/png');
      }
    });

    const postXBtn = document.getElementById('btn-post-x');
    postXBtn?.addEventListener('click', () => {
      window.open(shareUrl, '_blank', 'noopener,noreferrer');
    });

    const nativeShareBtn = document.getElementById('btn-native-post-img');
    nativeShareBtn?.addEventListener('click', async () => {
      const pngFile = await canvasToPngFile(
        cardCanvas,
        `rogue2-result-B${latest.level}F-${latest.score}.png`
      );
      if (pngFile && navigator.canShare?.({ files: [pngFile] })) {
        try {
          await navigator.share({
            title: 'Rogue Clone II - 冒険の記録',
            text: shareText,
            files: [pngFile],
          });
          return;
        } catch (err) {
          if ((err as Error)?.name === 'AbortError') return;
        }
      }
      window.open(shareUrl, '_blank', 'noopener,noreferrer');
    });

    const toggleBtn = document.getElementById('btn-toggle-pack-reveal');
    const packBox = document.getElementById('revealed-pack-box');
    toggleBtn?.addEventListener('click', () => {
      if (!packBox) return;
      const willShow = packBox.classList.contains('hidden');
      packBox.classList.toggle('hidden', !willShow);
      toggleBtn.textContent = willShow ? '持ち物の正体を隠す' : '持ち物の正体を見る（全品鑑定）';
    });

    const copyImgBtn = document.getElementById('btn-copy-card-img');
    copyImgBtn?.addEventListener('click', async () => {
      const ok = await copyCanvasToClipboard(cardCanvas);
      if (ok) {
        copyImgBtn.textContent = '画像をコピーしました！';
      } else {
        downloadCanvasPng(cardCanvas, `rogue2-result-B${latest.level}F-${latest.score}.png`);
        copyImgBtn.textContent = 'PNGを保存しました！';
      }
      setTimeout(() => {
        copyImgBtn.textContent = '画像をコピー';
      }, 2000);
    });

    const saveImgBtn = document.getElementById('btn-save-card-png');
    saveImgBtn?.addEventListener('click', () => {
      downloadCanvasPng(cardCanvas, `rogue2-result-B${latest.level}F-${latest.score}.png`);
    });

    const copyBtn = document.getElementById('btn-copy-result');
    copyBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(shareText);
        copyBtn.textContent = 'コピーしました！';
        setTimeout(() => {
          copyBtn.textContent = 'テキストコピー';
        }, 1800);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = shareText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        copyBtn.textContent = 'コピーしました！';
        setTimeout(() => {
          copyBtn.textContent = 'テキストコピー';
        }, 1800);
      }
    });
  }

  private renderScores(latest?: ScoreRecord) {
    const scores = SaveManager.getScores();
    if (scores.length === 0) {
      this.listContainer.innerHTML = `
        <div class="p-6 text-center text-gray-500 retro-frame-inner rounded">
          まだ記録された冒険はありません。
        </div>
      `;
      return;
    }

    this.listContainer.innerHTML = scores
      .slice(0, 20)
      .map((s, idx) => {
        const isCurrent =
          latest &&
          latest.score === s.score &&
          latest.gold === s.gold &&
          latest.level === s.level &&
          latest.name === s.name;

        const rankBadge =
          idx === 0
            ? '<span class="text-amber-400 font-bold">#1</span>'
            : idx === 1
            ? '<span class="text-gray-300 font-bold">#2</span>'
            : idx === 2
            ? '<span class="text-amber-600 font-bold">#3</span>'
            : `<span class="text-gray-500 font-mono">#${idx + 1}</span>`;

        return `
          <div class="retro-frame-inner p-2.5 rounded text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 ${
            isCurrent ? 'border-amber-500/80 bg-amber-950/40' : 'border-gray-800'
          }">
            <div class="flex items-center gap-2.5">
              <div class="w-6 text-center">${rankBadge}</div>
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-bold text-gray-100">${this.escapeHtml(s.name)}</span>
                  <span class="text-amber-400 font-mono font-bold">${s.score.toLocaleString()} 点</span>
                </div>
                <div class="text-[11px] text-gray-400">
                  地下${s.level}階 | 金塊: ${s.gold.toLocaleString()} | 死因: <span class="text-red-300">${this.escapeHtml(
          s.reason
        )}</span>
                </div>
              </div>
            </div>
            <div class="text-[10px] text-gray-500 text-right font-mono">
              ${this.escapeHtml(s.date)}
            </div>
          </div>
        `;
      })
      .join('');
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
