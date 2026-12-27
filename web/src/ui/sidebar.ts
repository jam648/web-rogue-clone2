/**
 * sidebar.ts
 * Manages right-click drawer menu, display settings (render mode, camera mode,
 * monster letter badges, message log, virtual pad, Vim extension avoidance),
 * and separated documentation modals.
 */

import { CanvasRenderer, CameraMode, RenderMode } from '../renderer/canvasRenderer';
import { VirtualPad } from './virtualPad';
import { MessageLog } from './messageLog';
import { BgmTrackSetting, CompendiumSpoilerMode, GameLanguage, SaveManager } from '../storage/saveManager';
import { CustomBgmStore } from '../storage/customBgmStore';
import { ScoreModal } from './scoreModal';
import { InputQueue } from '../engine/inputQueue';
import { SoundEngine } from '../audio/soundEngine';
import { CompendiumModal } from './compendium';
import { AchievementsManager } from './achievements';
import { FeedbackModal } from './feedbackModal';
import { SecretBgmId } from '../data/achievementsData';
import { OHTA_DOC_TABS_HTML } from '../data/ohtaDoc';
import { HISTORY_TIMELINE_HTML } from '../data/historyDoc';

export class Sidebar {
  private sidebar: HTMLElement;
  private overlay: HTMLElement;
  private ohtaDocModal: HTMLElement | null;
  private historyModal: HTMLElement | null;
  private manualModal: HTMLElement | null;
  private renderer: CanvasRenderer;
  private vpad: VirtualPad;
  private messageLog: MessageLog;
  private scoreModal: ScoreModal;
  private inputQueue: InputQueue;
  private sound: SoundEngine;
  private compendium: CompendiumModal;
  private achievements: AchievementsManager | null = null;
  private feedbackModal: FeedbackModal;

  constructor(
    renderer: CanvasRenderer,
    vpad: VirtualPad,
    messageLog: MessageLog,
    scoreModal: ScoreModal,
    inputQueue: InputQueue,
    sound: SoundEngine,
    compendium: CompendiumModal
  ) {
    this.sidebar = document.getElementById('sidebar')!;
    this.overlay = document.getElementById('sidebar-overlay')!;
    this.ohtaDocModal = document.getElementById('ohta-doc-modal');
    this.historyModal = document.getElementById('history-modal');
    this.manualModal = document.getElementById('manual-modal');
    this.renderer = renderer;
    this.vpad = vpad;
    this.messageLog = messageLog;
    this.scoreModal = scoreModal;
    this.inputQueue = inputQueue;
    this.sound = sound;
    this.compendium = compendium;
    this.feedbackModal = new FeedbackModal(() => this.inputQueue.focusCaptureInput());

    this.injectSeparatedDocs();
    this.setupEvents();
    this.setupOhtaTabs();
    this.applyInitialSettings();
  }

  private injectSeparatedDocs() {
    const ohtaBody = document.getElementById('ohta-doc-body');
    if (ohtaBody) {
      ohtaBody.innerHTML = OHTA_DOC_TABS_HTML;
    }
    const historyBody = document.getElementById('history-doc-body');
    if (historyBody) {
      historyBody.innerHTML = HISTORY_TIMELINE_HTML;
    }
  }

  private setupEvents() {
    document.getElementById('btn-open-sidebar')?.addEventListener('click', () => this.open());
    document.getElementById('btn-close-sidebar')?.addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', () => this.close());

    // Right-click opens the drawer only on the game canvas; elsewhere
    // (name input, docs, links) keep the browser context menu.
    window.addEventListener('contextmenu', (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || (target.id !== 'game-canvas' && target.id !== 'canvas-container')) {
        return;
      }
      e.preventDefault();
      this.open();
    });

    // Language selectors (title screen & sidebar)
    const onLanguageChange = (e: Event) => {
      const next: GameLanguage = (e.target as HTMLSelectElement).value === 'en' ? 'en' : 'ja';
      const settings = SaveManager.getSettings();
      if (settings.language === next) return;
      settings.language = next;
      SaveManager.saveSettings(settings);
      window.location.reload();
    };
    document.getElementById('start-language-select')?.addEventListener('change', onLanguageChange);
    document.getElementById('sidebar-select-language')?.addEventListener('change', onLanguageChange);

    // Render mode toggles
    document.getElementById('btn-toggle-render-mode')?.addEventListener('click', () => this.toggleRenderMode());
    document.getElementById('sidebar-toggle-render-mode')?.addEventListener('click', () => this.toggleRenderMode());

    // Camera mode toggles (Full Map vs Follow Zoom)
    document.getElementById('btn-toggle-camera-mode')?.addEventListener('click', () => this.toggleCameraMode());
    document.getElementById('sidebar-toggle-camera-mode')?.addEventListener('click', () => this.toggleCameraMode());
    document.getElementById('mob-quick-camera')?.addEventListener('click', () => this.toggleCameraMode());

    // Modern-only Save (S) & Quit (Q) actions in sidebar
    document.getElementById('btn-sidebar-save')?.addEventListener('click', () => {
      this.close();
      this.inputQueue.pushKey('S');
    });
    document.getElementById('btn-sidebar-quit')?.addEventListener('click', () => {
      this.close();
      this.inputQueue.pushKey('Q');
    });

    // Monster alphabet badge toggle (A-Z)
    const checkLetters = document.getElementById('sidebar-check-monster-letters') as HTMLInputElement | null;
    checkLetters?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.setShowMonsterLetters(checked);
    });

    // Message log visibility toggle
    const checkLog = document.getElementById('sidebar-check-message-log') as HTMLInputElement | null;
    checkLog?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.setShowMessageLog(checked);
    });

    // Virtual Pad toggles
    document.getElementById('btn-toggle-vpad')?.addEventListener('click', () => this.toggleVPad());
    const sidebarCheckVpad = document.getElementById('sidebar-check-vpad') as HTMLInputElement | null;
    sidebarCheckVpad?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.setVPadVisible(checked);
    });

    // Vimium / Surfingkeys auto-avoidance toggle (hidden capture input)
    const checkAvoidVim = document.getElementById('sidebar-check-avoid-vim') as HTMLInputElement | null;
    checkAvoidVim?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.setAvoidVimExtensions(checked);
    });

    // Audio toggles (Header quick mute + Sidebar individual SE / BGM)
    document.getElementById('btn-toggle-sound')?.addEventListener('click', () => this.toggleSoundAll());
    const checkSe = document.getElementById('sidebar-check-se') as HTMLInputElement | null;
    checkSe?.addEventListener('change', (e) => {
      this.setSeEnabled((e.target as HTMLInputElement).checked);
    });
    const checkBgm = document.getElementById('sidebar-check-bgm') as HTMLInputElement | null;
    checkBgm?.addEventListener('change', (e) => {
      this.setBgmEnabled((e.target as HTMLInputElement).checked);
    });

    const rangeSeVol = document.getElementById('sidebar-range-se-vol') as HTMLInputElement | null;
    rangeSeVol?.addEventListener('input', (e) => {
      this.setSeVolume(Number((e.target as HTMLInputElement).value));
    });
    const rangeBgmVol = document.getElementById('sidebar-range-bgm-vol') as HTMLInputElement | null;
    rangeBgmVol?.addEventListener('input', (e) => {
      this.setBgmVolume(Number((e.target as HTMLInputElement).value));
    });

    const selectBgmTrack = document.getElementById('sidebar-select-bgm-track') as HTMLSelectElement | null;
    selectBgmTrack?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value as BgmTrackSetting;
      this.setBgmTrack(val);
    });

    const selectSpoiler = document.getElementById('sidebar-select-compendium-spoiler') as HTMLSelectElement | null;
    selectSpoiler?.addEventListener('change', (e) => {
      const mode: CompendiumSpoilerMode =
        (e.target as HTMLSelectElement).value === 'standard' ? 'standard' : 'minimal';
      this.setCompendiumSpoilerMode(mode);
    });

    // Encyclopedia (図鑑) triggers
    document.getElementById('btn-open-compendium')?.addEventListener('click', () => {
      this.inputQueue.blurCaptureInput();
      this.compendium.show();
    });
    document.getElementById('btn-sidebar-open-compendium')?.addEventListener('click', () => {
      this.close();
      this.inputQueue.blurCaptureInput();
      this.compendium.show();
    });

    // Achievements & Cosmetics triggers
    document.getElementById('btn-open-achievements')?.addEventListener('click', () => {
      this.inputQueue.blurCaptureInput();
      this.achievements?.show('achievements');
    });
    document.getElementById('btn-sidebar-open-achievements')?.addEventListener('click', () => {
      this.close();
      this.inputQueue.blurCaptureInput();
      this.achievements?.show('achievements');
    });
    document.getElementById('btn-sidebar-open-cosmetics')?.addEventListener('click', () => {
      this.close();
      this.inputQueue.blurCaptureInput();
      this.achievements?.show('cosmetics');
    });

    // Ohta Original Doc Modal triggers
    document.getElementById('btn-open-ohta-doc')?.addEventListener('click', () => this.openOhtaDoc());
    document.getElementById('btn-sidebar-open-ohta-doc')?.addEventListener('click', () => {
      this.close();
      this.openOhtaDoc();
    });
    document.getElementById('btn-close-ohta-doc')?.addEventListener('click', () => this.closeOhtaDoc());
    document.getElementById('btn-close-ohta-doc-bottom')?.addEventListener('click', () => this.closeOhtaDoc());

    // History Modal triggers
    document.getElementById('btn-sidebar-open-history')?.addEventListener('click', () => {
      this.close();
      this.openHistory();
    });
    document.getElementById('btn-close-history')?.addEventListener('click', () => this.closeHistory());
    document.getElementById('btn-close-history-bottom')?.addEventListener('click', () => this.closeHistory());

    // Concise Manual Modal triggers
    document.getElementById('btn-open-manual-top')?.addEventListener('click', () => this.openManual());
    document.getElementById('btn-sidebar-open-manual')?.addEventListener('click', () => {
      this.close();
      this.openManual();
    });
    document.getElementById('btn-close-manual')?.addEventListener('click', () => this.closeManual());
    document.getElementById('btn-close-manual-bottom')?.addEventListener('click', () => this.closeManual());

    // High Scores Modal trigger
    document.getElementById('btn-view-scores')?.addEventListener('click', () => {
      this.close();
      this.scoreModal.show();
    });

    // Friendly Bug Report & Feedback Modal trigger
    document.getElementById('btn-sidebar-open-feedback')?.addEventListener('click', () => {
      this.close();
      this.inputQueue.blurCaptureInput();
      this.feedbackModal.open();
    });
  }

  private setupOhtaTabs() {
    const tabButtons = document.querySelectorAll<HTMLButtonElement>('.ohta-tab-btn');
    const tabContents = document.querySelectorAll<HTMLElement>('.ohta-tab-content');

    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetTabId = btn.getAttribute('data-tab');
        if (!targetTabId) return;

        tabButtons.forEach((b) => {
          b.classList.remove('bg-amber-600', 'text-gray-950', 'active-tab');
          b.classList.add('bg-gray-800', 'text-gray-300');
        });
        btn.classList.remove('bg-gray-800', 'text-gray-300');
        btn.classList.add('bg-amber-600', 'text-gray-950', 'active-tab');

        tabContents.forEach((c) => {
          if (c.id === targetTabId) {
            c.classList.remove('hidden');
          } else {
            c.classList.add('hidden');
          }
        });
      });
    });
  }

  private focusScrollBody(elementId: string) {
    const el = document.getElementById(elementId);
    if (!el) return;
    if (!el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '-1');
    }
    try {
      el.focus({ preventScroll: true });
    } catch {
      el.focus();
    }
  }

  public openOhtaDoc() {
    this.inputQueue.blurCaptureInput();
    this.ohtaDocModal?.classList.remove('hidden');
    this.focusScrollBody('ohta-doc-body');
  }

  public closeOhtaDoc() {
    this.ohtaDocModal?.classList.add('hidden');
    this.inputQueue.focusCaptureInput();
  }

  public openHistory() {
    this.inputQueue.blurCaptureInput();
    this.historyModal?.classList.remove('hidden');
    this.focusScrollBody('history-doc-body');
  }

  public closeHistory() {
    this.historyModal?.classList.add('hidden');
    this.inputQueue.focusCaptureInput();
  }

  public openManual() {
    this.inputQueue.blurCaptureInput();
    this.manualModal?.classList.remove('hidden');
    const body = this.manualModal?.querySelector<HTMLElement>('.overflow-y-auto');
    if (body) {
      if (!body.hasAttribute('tabindex')) body.setAttribute('tabindex', '-1');
      try {
        body.focus({ preventScroll: true });
      } catch {
        body.focus();
      }
    }
  }

  public closeManual() {
    this.manualModal?.classList.add('hidden');
    this.inputQueue.focusCaptureInput();
  }

  public open() {
    this.inputQueue.blurCaptureInput();
    this.sidebar.classList.remove('translate-x-full');
    this.overlay.classList.remove('opacity-0', 'pointer-events-none');
    this.overlay.classList.add('opacity-100');
  }

  public close() {
    this.sidebar.classList.add('translate-x-full');
    this.overlay.classList.remove('opacity-100');
    this.overlay.classList.add('opacity-0', 'pointer-events-none');
    this.inputQueue.focusCaptureInput();
  }

  public toggleRenderMode() {
    const current = this.renderer.getRenderMode();
    const next: RenderMode = current === 'tile' ? 'ascii' : 'tile';
    this.renderer.setRenderMode(next);

    const settings = SaveManager.getSettings();
    settings.renderMode = next;
    SaveManager.saveSettings(settings);

    this.updateRenderModeUI(next);
    this.inputQueue.focusCaptureInput();
  }

  private updateRenderModeUI(mode: RenderMode) {
    const en = SaveManager.getSettings().language === 'en';
    const text = document.getElementById('render-mode-text');
    const sidebarBtn = document.getElementById('sidebar-toggle-render-mode');
    const cameraHeaderBtn = document.getElementById('btn-toggle-camera-mode');
    const mobCameraBtn = document.getElementById('mob-quick-camera');

    if (mode === 'tile') {
      if (text) text.innerText = en ? 'Modern' : 'モダン';
      if (sidebarBtn) sidebarBtn.innerText = en ? 'Modern Tiles' : 'モダンタイル';
      cameraHeaderBtn?.classList.add('sm:flex');
      mobCameraBtn?.classList.remove('hidden');
    } else {
      if (text) text.innerText = 'ASCII';
      if (sidebarBtn) sidebarBtn.innerText = en ? 'Classic ASCII' : 'クラシックASCII';
      cameraHeaderBtn?.classList.remove('sm:flex');
      cameraHeaderBtn?.classList.add('hidden');
      mobCameraBtn?.classList.add('hidden');
    }
    window.dispatchEvent(new CustomEvent('rogue-render-mode-changed', { detail: mode }));
  }

  private applyLanguageUI(lang: GameLanguage) {
    const startSel = document.getElementById('start-language-select') as HTMLSelectElement | null;
    if (startSel) startSel.value = lang;
    const sidebarSel = document.getElementById('sidebar-select-language') as HTMLSelectElement | null;
    if (sidebarSel) sidebarSel.value = lang;
    if (lang !== 'en') return;

    document.documentElement.lang = 'en';
    const setText = (id: string, text: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    const setSpan = (id: string, text: string) => {
      const el = document.querySelector<HTMLElement>(`#${id} span`);
      if (el) el.textContent = text;
    };

    // Header & HUD & Inventory panel
    setText('header-edition-badge', 'Dungeons of Doom (EN)');
    setText('hud-label-gold-lg', 'Gold ');
    setText('hud-label-gold-sm', 'G');
    setText('hud-label-str-lg', 'Str ');
    setText('hud-label-str-sm', 'S');
    setText('hud-label-ac-lg', 'Arm ');
    setText('hud-label-ac-sm', 'A');
    setText('inv-panel-title', 'Pack');
    setText('inv-quick-pickup', 'Get');
    setText('inv-quick-search', 'Search');
    setText('inv-quick-rest', 'Rest');
    setText('inv-quick-descend', 'Down');
    setText('inv-panel-hint', 'Click floor to move / Click adjacent enemy to attack');
    setText('btn-cancel-aim', 'Cancel (Esc)');
    setText('message-log-title', 'Message Log (LOG)');
    setText('btn-toggle-log-expand', 'Expand ▲');
    setText('btn-clear-log', 'Clear');
    setSpan('btn-open-compendium', 'Codex');
    setSpan('btn-open-achievements', 'Achv');
    setSpan('btn-open-ohta-doc', 'Docs');
    setSpan('btn-open-manual-top', 'Guide');
    setSpan('btn-toggle-inventory', 'Pack');
    setSpan('btn-toggle-vpad', 'Pad');
    setSpan('btn-open-sidebar', 'Menu');

    // Start modal
    setText('start-aa-subtitle', '- Dungeons of Doom -');
    setText('start-tagline', 'Explore the Dungeons of Doom in search of the Amulet of Yendor.');
    setText('save-found-title', '[ SAVED GAME FOUND ]');
    setText('start-name-label', 'PLAYER NAME');
    setText('btn-new-game', 'Enter the Dungeons of Doom (New Game)');
    setText('btn-resume-game', '▶ Resume Saved Game (Enter)');

    // Item rename modal
    setText('name-item-title', 'Call Item (c)');
    setText('name-item-label', 'Name');
    setText('name-item-byte-warning', 'Name is too long (max 24 UTF-8 bytes)');
    setText('btn-name-item-cancel', 'Cancel');
    setText('btn-name-item-ok', 'OK');
    const nameInput = document.getElementById('name-item-input') as HTMLInputElement | null;
    if (nameInput) nameInput.placeholder = 'e.g. healing, identify, teleport';

    // Mobile quick bar
    setText('mob-quick-pickup', 'Get');
    setText('mob-quick-search', 'Search');
    setText('mob-quick-rest', 'Rest');
    setText('mob-quick-descend', 'Down');
    setText('mob-quick-more', 'Continue (Space)');
    const mobInv = document.getElementById('mob-quick-inventory');
    if (mobInv) {
      const countEl = document.getElementById('mob-inv-count');
      mobInv.textContent = 'Pack';
      if (countEl) mobInv.appendChild(countEl);
    }

    // Sidebar actions
    setText('btn-sidebar-save', 'Save & Quit (S)');
    setText('btn-sidebar-quit', 'Quit Run (Q)');
    setSpan('btn-sidebar-open-feedback', 'Report a Bug / Feedback');
  }

  public toggleCameraMode() {
    const current = this.renderer.getCameraMode();
    const next: CameraMode = current === 'full' ? 'follow' : 'full';
    this.renderer.setCameraMode(next);

    const settings = SaveManager.getSettings();
    settings.cameraMode = next;
    SaveManager.saveSettings(settings);

    this.updateCameraModeUI(next);
    this.inputQueue.focusCaptureInput();
  }

  private updateCameraModeUI(mode: CameraMode) {
    const en = SaveManager.getSettings().language === 'en';
    const text = document.getElementById('camera-mode-text');
    const sidebarBtn = document.getElementById('sidebar-toggle-camera-mode');
    const mobCameraBtn = document.getElementById('mob-quick-camera');
    const label = en
      ? mode === 'follow' ? 'Follow Zoom' : 'Full Map'
      : mode === 'follow' ? '追従ズーム' : '全体表示';
    if (text) text.innerText = label;
    if (sidebarBtn) sidebarBtn.innerText = label;
    if (mobCameraBtn) mobCameraBtn.innerText = en ? (mode === 'follow' ? 'Follow' : 'Full') : (mode === 'follow' ? '追従' : '全体');
  }

  private setShowMonsterLetters(show: boolean) {
    this.renderer.setShowMonsterLetters(show);
    const check = document.getElementById('sidebar-check-monster-letters') as HTMLInputElement | null;
    if (check) check.checked = show;

    const settings = SaveManager.getSettings();
    settings.showMonsterLetters = show;
    SaveManager.saveSettings(settings);
  }

  private setShowMessageLog(show: boolean) {
    this.messageLog.setVisible(show);
    const check = document.getElementById('sidebar-check-message-log') as HTMLInputElement | null;
    if (check) check.checked = show;

    const settings = SaveManager.getSettings();
    settings.showMessageLog = show;
    SaveManager.saveSettings(settings);
  }

  public toggleVPad() {
    const settings = SaveManager.getSettings();
    this.setVPadVisible(!settings.showVPad);
    this.inputQueue.focusCaptureInput();
  }

  private setVPadVisible(visible: boolean) {
    this.vpad.setVisible(visible);
    const check = document.getElementById('sidebar-check-vpad') as HTMLInputElement | null;
    if (check) check.checked = visible;

    const settings = SaveManager.getSettings();
    settings.showVPad = visible;
    SaveManager.saveSettings(settings);
  }

  private setAvoidVimExtensions(enabled: boolean) {
    this.inputQueue.setAvoidVimExtensions(enabled);
    const check = document.getElementById('sidebar-check-avoid-vim') as HTMLInputElement | null;
    if (check) check.checked = enabled;

    const settings = SaveManager.getSettings();
    settings.avoidVimExtensions = enabled;
    SaveManager.saveSettings(settings);
  }

  private updateSoundHeaderUI() {
    const label = document.getElementById('sound-mode-text');
    const btn = document.getElementById('btn-toggle-sound');
    if (!label) return;
    const en = SaveManager.getSettings().language === 'en';
    const muted = this.sound.isMutedAll();
    if (muted) {
      label.textContent = en ? 'SFX:OFF' : '音:OFF';
    } else if (this.sound.isSeEnabled() && !this.sound.isBgmEnabled()) {
      label.textContent = en ? 'SE' : 'SEのみ';
    } else if (!this.sound.isSeEnabled() && this.sound.isBgmEnabled()) {
      label.textContent = 'BGM';
    } else {
      label.textContent = en ? 'SFX:ON' : '音:ON';
    }
    if (btn) {
      btn.classList.toggle('bg-gray-800', muted);
      btn.classList.toggle('hover:bg-gray-700', muted);
      btn.classList.toggle('text-gray-300', muted);
      btn.classList.toggle('border-gray-700', muted);
      btn.classList.toggle('bg-teal-900/80', !muted);
      btn.classList.toggle('hover:bg-teal-800', !muted);
      btn.classList.toggle('text-teal-200', !muted);
      btn.classList.toggle('border-teal-700', !muted);
    }
  }

  public toggleSoundAll() {
    const muteAll = !this.sound.isMutedAll();
    this.setSeEnabled(!muteAll);
    this.setBgmEnabled(!muteAll);
    this.inputQueue.focusCaptureInput();
  }

  private setSeEnabled(enabled: boolean) {
    this.sound.setSeEnabled(enabled);
    const check = document.getElementById('sidebar-check-se') as HTMLInputElement | null;
    if (check) check.checked = enabled;
    const settings = SaveManager.getSettings();
    settings.seEnabled = enabled;
    SaveManager.saveSettings(settings);
    this.updateSoundHeaderUI();
  }

  private setBgmEnabled(enabled: boolean) {
    this.sound.setBgmEnabled(enabled);
    const check = document.getElementById('sidebar-check-bgm') as HTMLInputElement | null;
    if (check) check.checked = enabled;
    const settings = SaveManager.getSettings();
    settings.bgmEnabled = enabled;
    SaveManager.saveSettings(settings);
    this.updateSoundHeaderUI();
  }

  private setSeVolume(vol: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    this.sound.setSeVolume(clamped);
    const range = document.getElementById('sidebar-range-se-vol') as HTMLInputElement | null;
    if (range) range.value = String(clamped);
    const valEl = document.getElementById('sidebar-se-vol-val');
    if (valEl) valEl.textContent = `${clamped}%`;
    const settings = SaveManager.getSettings();
    settings.seVolume = clamped;
    SaveManager.saveSettings(settings);
  }

  private setBgmVolume(vol: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    this.sound.setBgmVolume(clamped);
    const range = document.getElementById('sidebar-range-bgm-vol') as HTMLInputElement | null;
    if (range) range.value = String(clamped);
    const valEl = document.getElementById('sidebar-bgm-vol-val');
    if (valEl) valEl.textContent = `${clamped}%`;
    const settings = SaveManager.getSettings();
    settings.bgmVolume = clamped;
    SaveManager.saveSettings(settings);
  }

  public setAchievementsManager(ach: AchievementsManager) {
    this.achievements = ach;
    this.syncSecretBgmOptions(ach.getUnlockedSecretBgms());
    void this.syncCustomBgmOptions();
  }

  public syncSecretBgmOptions(unlocked: SecretBgmId[]) {
    const sel = document.getElementById('sidebar-select-bgm-track') as HTMLSelectElement | null;
    if (!sel) return;
    const set = new Set<string>(unlocked);
    const secretIds: SecretBgmId[] = ['6', '7', '8'];
    for (const id of secretIds) {
      const opt = sel.querySelector(`option[value="${id}"]`) as HTMLOptionElement | null;
      if (!opt) continue;
      const isUnlocked = set.has(id);
      opt.disabled = !isUnlocked;
      const baseLabel = opt.getAttribute('data-label') || opt.textContent || '';
      opt.textContent = isUnlocked ? baseLabel : `🔒 ${baseLabel}（実績で解放）`;
    }
  }

  public async syncCustomBgmOptions() {
    const sel = document.getElementById('sidebar-select-bgm-track') as HTMLSelectElement | null;
    if (!sel) return;
    sel.querySelector('#sidebar-bgm-custom-group')?.remove();
    if (!this.achievements?.isCustomBgmUnlocked()) return;
    const tracks = await CustomBgmStore.listTracks();
    if (tracks.length === 0) return;

    const group = document.createElement('optgroup');
    group.id = 'sidebar-bgm-custom-group';
    group.label = 'マイBGM';

    const addOpt = (value: string, label: string) => {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = label;
      group.appendChild(opt);
    };
    addOpt('custom:playlist', `♪ マイBGM（順次ループ・${tracks.length}曲）`);
    addOpt('custom:shuffle', `🔀 マイBGM（シャッフル・${tracks.length}曲）`);
    tracks.forEach((t, idx) => {
      const shortName = t.name.length > 18 ? `${t.name.slice(0, 18)}…` : t.name;
      addOpt(`custom:${t.id}`, `♪ ${idx + 1}. ${shortName}`);
    });
    sel.appendChild(group);

    const cur = SaveManager.getSettings().bgmTrack;
    if (Array.from(sel.options).some((o) => o.value === cur)) {
      sel.value = cur;
    }
  }

  public setBgmTrack(track: BgmTrackSetting) {
    this.sound.setBgmTrack(track);
    const sel = document.getElementById('sidebar-select-bgm-track') as HTMLSelectElement | null;
    if (sel) sel.value = track;
    const settings = SaveManager.getSettings();
    settings.bgmTrack = track;
    SaveManager.saveSettings(settings);
  }

  public syncCompendiumSpoilerUI(mode: CompendiumSpoilerMode) {
    const sel = document.getElementById('sidebar-select-compendium-spoiler') as HTMLSelectElement | null;
    if (sel) sel.value = mode;
  }

  private setCompendiumSpoilerMode(mode: CompendiumSpoilerMode) {
    const settings = SaveManager.getSettings();
    settings.compendiumSpoilerMode = mode;
    SaveManager.saveSettings(settings);
    this.syncCompendiumSpoilerUI(mode);
    this.compendium.syncSpoilerModeUI(mode);
  }

  private applyInitialSettings() {
    const settings = SaveManager.getSettings();
    this.applyLanguageUI(settings.language);
    this.renderer.setCameraMode(settings.cameraMode);
    this.renderer.setShowMonsterLetters(settings.showMonsterLetters);
    this.renderer.setRenderMode(settings.renderMode);

    this.updateRenderModeUI(settings.renderMode);
    this.updateCameraModeUI(settings.cameraMode);

    const checkLetters = document.getElementById('sidebar-check-monster-letters') as HTMLInputElement | null;
    if (checkLetters) checkLetters.checked = settings.showMonsterLetters;

    this.setShowMessageLog(settings.showMessageLog);
    this.setVPadVisible(settings.showVPad);
    this.setAvoidVimExtensions(settings.avoidVimExtensions);
    this.setSeEnabled(settings.seEnabled);
    this.setBgmEnabled(settings.bgmEnabled);
    this.setSeVolume(settings.seVolume);
    this.setBgmVolume(settings.bgmVolume);
    this.setBgmTrack(settings.bgmTrack);
    this.syncCompendiumSpoilerUI(settings.compendiumSpoilerMode);
    this.compendium.syncSpoilerModeUI(settings.compendiumSpoilerMode);
  }
}
