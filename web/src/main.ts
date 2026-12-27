/**
 * main.ts
 * Application Entry Point for Rogue Clone II Web Edition
 */

import { InputQueue } from './engine/inputQueue';
import { CanvasRenderer } from './renderer/canvasRenderer';
import { RogueCellData } from './renderer/asciiRenderer';
import { VirtualPad } from './ui/virtualPad';
import { Sidebar } from './ui/sidebar';
import { ScoreModal } from './ui/scoreModal';
import { MessageLog } from './ui/messageLog';
import { EntityTooltip } from './ui/tooltip';
import { InventoryPanel, AimRequest, MacroStep, PackItem } from './ui/inventoryPanel';
import { SoundEngine } from './audio/soundEngine';
import { StatusHud, ParsedStatus, parseStatusRow } from './ui/statusHud';
import { CompendiumModal } from './ui/compendium';
import { AchievementsManager } from './ui/achievements';
import {
  WasmLoader,
  WASM_INPUT_COMMAND,
  WASM_INPUT_DIRECTION,
  WASM_INPUT_HAND,
  WASM_INPUT_MORE,
  WASM_INPUT_NONE,
  WASM_INPUT_OTHER,
  WASM_INPUT_PACK,
  WASM_INPUT_TEXT,
  WASM_INPUT_YESNO,
} from './engine/wasmLoader';
import { SaveManager } from './storage/saveManager';
import {
  countVisibleMonsters,
  dirToKey,
  findPathKeys,
  isMonsterAt,
} from './engine/pathfinder';

const DIR_KEYS = new Set(['h', 'j', 'k', 'l', 'y', 'u', 'b', 'n']);
const MAX_ITEM_NAME_BYTES = 24;

function parseCurrentHp(row: RogueCellData[] | undefined): number | null {
  if (!row) return null;
  let str = '';
  for (let c = 0; c < row.length; c++) {
    const code = row[c]?.ch ?? 0;
    if (code === 0xffff) continue;
    str += code === 0 ? ' ' : String.fromCharCode(code);
  }
  const match = str.match(/(?:体力|Hp):\s*(\d+)\(\d+\)/);
  return match ? parseInt(match[1], 10) : null;
}

function getUtf8ByteLength(str: string): number {
  return new TextEncoder().encode(str).length;
}

document.addEventListener('DOMContentLoaded', async () => {
  const inputQueue = new InputQueue();
  const canvasRenderer = new CanvasRenderer('game-canvas');

  const scheduleResize = () => {
    requestAnimationFrame(() => canvasRenderer.resizeToFit());
  };

  let latestCells: RogueCellData[][] = [];
  let prevCells: RogueCellData[][] = [];
  let playerPos: { col: number; row: number } | null = null;
  let prevPlayerPos: { col: number; row: number } | null = null;
  let prevStatus: ParsedStatus | null = null;
  let prevHadAmulet = false;
  let prevFxMsg = '';
  let latestItems: PackItem[] = [];

  // Revealed curse tracking (ONLY populated after C prints mesg[85])
  const knownCursedKeys = new Set<string>();
  let lastActionItem: PackItem | null = null;
  let lastCurseMsgSeen = '';

  // Stepwise getch-sequence-gated macro runner to guarantee ZERO race drops or leaked keys
  let macroQueue: MacroStep[] = [];
  let macroAwaitingRefresh = false;
  let macroWaitAfterSeq = -1;

  // Aiming mode state for Throw (t) / Zap (z) from the clickable inventory panel
  let pendingAim: AimRequest | null = null;
  const aimBanner = document.getElementById('aim-banner');
  const aimBannerText = document.getElementById('aim-banner-text');

  // Floating prompt-answer banner for C sub-prompts
  const promptBanner = document.getElementById('prompt-banner');
  const promptBannerText = document.getElementById('prompt-banner-text');
  const promptBannerActions = document.getElementById('prompt-banner-actions');

  const clearAimMode = () => {
    pendingAim = null;
    aimBanner?.classList.add('hidden');
  };

  const cancelMacro = () => {
    macroQueue = [];
    macroAwaitingRefresh = false;
    macroWaitAfterSeq = -1;
    canvasRenderer.setSuppressOverlayZoomOut(false);
  };

  // Safe A* click-to-move auto-walk state
  let autoWalkQueue: string[] = [];
  let autoWalkTimer: number | null = null;
  let autoWalkBaseline: {
    monsters: number;
    hp: number | null;
    msg: string;
    pos: { col: number; row: number };
    waitAfterSeq: number;
  } | null = null;

  const cancelAutoWalk = () => {
    autoWalkQueue = [];
    autoWalkBaseline = null;
    if (autoWalkTimer !== null) {
      clearTimeout(autoWalkTimer);
      autoWalkTimer = null;
    }
  };

  const appLang = SaveManager.getSettings().language;
  const en = appLang === 'en';
  const messageLog = new MessageLog(scheduleResize, () => inputQueue.focusCaptureInput(), appLang);
  const scoreModal = new ScoreModal();
  const soundEngine = new SoundEngine();
  const statusHud = new StatusHud(appLang);
  let sidebarRef: Sidebar | null = null;
  const compendiumModal = new CompendiumModal(
    () => inputQueue.focusCaptureInput(),
    (mode) => sidebarRef?.syncCompendiumSpoilerUI(mode)
  );
  const achievementsManager = new AchievementsManager({
    onClose: () => inputQueue.focusCaptureInput(),
    onUnlockChime: () => soundEngine.playSfx('achievement'),
    onHeroSkinChange: (skin) => canvasRenderer.setHeroSkin(skin),
    onDungeonThemeChange: (theme) => canvasRenderer.setDungeonTheme(theme),
    onBgmTrackChange: (track) => sidebarRef?.setBgmTrack(track),
    onSecretBgmsUpdated: (unlocked) => sidebarRef?.syncSecretBgmOptions(unlocked),
    onCustomBgmsUpdated: () => {
      void sidebarRef?.syncCustomBgmOptions();
      soundEngine.refreshCustomBgmIfActive();
    },
  });
  scoreModal.setAchievementsManager(achievementsManager);
  new EntityTooltip('game-canvas', canvasRenderer, appLang);
  const wasmLoader = new WasmLoader(inputQueue, appLang);
  const lowHpOverlay = document.getElementById('low-hp-overlay');

  const isCommandReady = (): boolean =>
    wasmLoader.getInputState() === WASM_INPUT_COMMAND &&
    !canvasRenderer.isSpecialScreen() &&
    !canvasRenderer.hasTextOverlay() &&
    !inputQueue.isUiBlocking();

  const dispatchMacro = (steps: MacroStep[]) => {
    if (steps.length === 0 || !isCommandReady()) return;
    cancelAutoWalk();
    clearAimMode();
    cancelMacro();
    macroQueue = [...steps];
    const first = macroQueue.shift()!;
    if (first.targetItem) {
      lastActionItem = first.targetItem;
    }
    // Keep follow zoom steady during multi-step macros (e.g. Zap/Throw/Eat/Drink)
    canvasRenderer.setSuppressOverlayZoomOut(macroQueue.length > 0);
    macroWaitAfterSeq = wasmLoader.getGetchSeq();
    macroAwaitingRefresh = true;
    inputQueue.pushKey(first.key);
    inputQueue.focusCaptureInput();
  };

  const advanceMacro = (currentState: number, currentSeq: number) => {
    if (!macroAwaitingRefresh || currentSeq <= macroWaitAfterSeq) return;

    // Final step already completed; restore normal overlay handling cleanly
    if (macroQueue.length === 0) {
      cancelMacro();
      return;
    }

    // If an uncleared "--more--" pager appeared mid-macro, dismiss it and keep waiting
    if (currentState === WASM_INPUT_MORE) {
      macroWaitAfterSeq = currentSeq;
      inputQueue.pushByte(32);
      return;
    }

    const next = macroQueue[0];
    // If C returned early (e.g. cursed weapon / already wearing armor / no prompt),
    // abort immediately and drop all remaining keys so nothing leaks!
    if (next.expectState !== undefined && currentState !== next.expectState) {
      cancelMacro();
      return;
    }

    macroQueue.shift();
    if (next.targetItem) {
      lastActionItem = next.targetItem;
    }
    macroWaitAfterSeq = currentSeq;
    inputQueue.pushKey(next.key);
  };

  const fireAimDirection = (dirKey: string) => {
    if (!pendingAim) return;
    const req = pendingAim;
    clearAimMode();
    dispatchMacro([
      { key: req.commandKey, targetItem: req.targetItem },
      { key: dirKey, expectState: WASM_INPUT_DIRECTION, targetItem: req.targetItem },
      { key: req.itemLetter, expectState: WASM_INPUT_PACK, targetItem: req.targetItem },
    ]);
  };

  const virtualPad = new VirtualPad(inputQueue, scheduleResize, (key) => {
    // While aiming, VirtualPad direction keys fire instead of cancelling and moving
    if (pendingAim) {
      if (typeof key === 'string') {
        const lower = key.toLowerCase();
        if (DIR_KEYS.has(lower)) {
          fireAimDirection(lower);
          return true;
        }
      }
      if (key === 27) {
        clearAimMode();
        return true;
      }
      clearAimMode();
    }
    cancelAutoWalk();
    cancelMacro();
    return false;
  }, appLang);

  sidebarRef = new Sidebar(
    canvasRenderer,
    virtualPad,
    messageLog,
    scoreModal,
    inputQueue,
    soundEngine,
    compendiumModal
  );
  sidebarRef.setAchievementsManager(achievementsManager);
  // Apply unlocked saved cosmetics on startup
  {
    const initSettings = SaveManager.getSettings();
    if (achievementsManager.isSkinUnlocked(initSettings.heroSkin)) {
      canvasRenderer.setHeroSkin(initSettings.heroSkin);
    }
    if (achievementsManager.isThemeUnlocked(initSettings.dungeonTheme)) {
      canvasRenderer.setDungeonTheme(initSettings.dungeonTheme);
    }
  }

  const startAimMode = (req: AimRequest) => {
    if (!isCommandReady()) {
      inputQueue.focusCaptureInput();
      return;
    }
    cancelAutoWalk();
    cancelMacro();
    pendingAim = req;
    if (aimBannerText) {
      aimBannerText.textContent = en
        ? `${req.verb}: "${req.itemName}" — Click direction or use D-Pad`
        : `${req.verb}: 「${req.itemName}」 — 方向をクリック／パッド方向で発動`;
    }
    aimBanner?.classList.remove('hidden');
    inputQueue.focusCaptureInput();
  };

  document.getElementById('btn-cancel-aim')?.addEventListener('click', () => {
    clearAimMode();
    inputQueue.focusCaptureInput();
  });

  // Dedicated Japanese-IME-friendly Item Rename Modal ('c')
  let renamingItem: PackItem | null = null;
  const nameItemModal = document.getElementById('name-item-modal');
  const nameItemTarget = document.getElementById('name-item-target');
  const nameItemInput = document.getElementById('name-item-input') as HTMLInputElement | null;
  const nameItemByteCount = document.getElementById('name-item-byte-count');
  const nameItemByteWarning = document.getElementById('name-item-byte-warning');
  const nameItemOkBtn = document.getElementById('btn-name-item-ok') as HTMLButtonElement | null;

  const updateRenameValidation = () => {
    if (!nameItemInput) return;
    const bytes = getUtf8ByteLength(nameItemInput.value.trim());
    const overLimit = bytes > MAX_ITEM_NAME_BYTES;
    if (nameItemByteCount) {
      nameItemByteCount.textContent = en
        ? `${bytes}/${MAX_ITEM_NAME_BYTES} bytes`
        : `${bytes}/${MAX_ITEM_NAME_BYTES}バイト`;
      nameItemByteCount.classList.toggle('text-red-400', overLimit);
      nameItemByteCount.classList.toggle('text-gray-400', !overLimit);
    }
    nameItemByteWarning?.classList.toggle('hidden', !overLimit);
    if (nameItemOkBtn) {
      nameItemOkBtn.disabled = overLimit;
      nameItemOkBtn.classList.toggle('opacity-50', overLimit);
      nameItemOkBtn.classList.toggle('cursor-not-allowed', overLimit);
    }
  };

  const closeRenameModal = () => {
    renamingItem = null;
    nameItemModal?.classList.add('hidden');
    inputQueue.focusCaptureInput();
  };

  const openRenameModal = (item: PackItem) => {
    if (!isCommandReady()) {
      inputQueue.focusCaptureInput();
      return;
    }
    cancelAutoWalk();
    clearAimMode();
    cancelMacro();
    inputQueue.blurCaptureInput();
    renamingItem = item;
    if (nameItemTarget) {
      nameItemTarget.textContent = `${item.c}) ${item.n}`;
    }
    if (nameItemInput) {
      nameItemInput.value = '';
    }
    updateRenameValidation();
    nameItemModal?.classList.remove('hidden');
    setTimeout(() => nameItemInput?.focus(), 20);
  };

  const submitRenameModal = () => {
    const item = renamingItem;
    const rawName = nameItemInput?.value.trim() ?? '';
    if (!item || !rawName) {
      closeRenameModal();
      return;
    }
    if (getUtf8ByteLength(rawName) > MAX_ITEM_NAME_BYTES) {
      updateRenameValidation();
      return;
    }
    closeRenameModal();
    if (!isCommandReady()) return;
    dispatchMacro([
      { key: 'c', targetItem: item },
      { key: item.c, expectState: WASM_INPUT_PACK, targetItem: item },
      { key: `${rawName}\r`, expectState: WASM_INPUT_TEXT, targetItem: item },
    ]);
  };

  nameItemInput?.addEventListener('input', updateRenameValidation);
  document.getElementById('btn-close-name-item')?.addEventListener('click', closeRenameModal);
  document.getElementById('btn-name-item-cancel')?.addEventListener('click', closeRenameModal);
  nameItemOkBtn?.addEventListener('click', submitRenameModal);
  nameItemInput?.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.isComposing) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      submitRenameModal();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeRenameModal();
    }
  });

  const scheduleNextAutoWalkStep = () => {
    if (autoWalkQueue.length === 0) {
      cancelAutoWalk();
      return;
    }
    autoWalkTimer = window.setTimeout(() => {
      autoWalkTimer = null;
      if (autoWalkQueue.length === 0 || !playerPos || !isCommandReady()) {
        cancelAutoWalk();
        return;
      }
      const nextKey = autoWalkQueue.shift()!;
      autoWalkBaseline = {
        monsters: countVisibleMonsters(latestCells),
        hp: parseCurrentHp(latestCells[23]),
        msg: canvasRenderer.extractRowString(latestCells[0]),
        pos: { ...playerPos },
        waitAfterSeq: wasmLoader.getGetchSeq(),
      };
      inputQueue.pushKey(nextKey);
    }, 55);
  };

  const inventoryPanel = new InventoryPanel({
    onAimRequest: (req) => startAimMode(req),
    onRenameRequest: (item) => openRenameModal(item),
    onDispatchMacro: (steps) => dispatchMacro(steps),
    onAnswerPackLetter: (letter) => {
      if (wasmLoader.getInputState() === WASM_INPUT_PACK) {
        const matched = latestItems.find((i) => i.c === letter) ?? null;
        if (matched) lastActionItem = matched;
        inputQueue.pushKey(letter);
        inputQueue.focusCaptureInput();
      }
    },
    onQuickAction: (key) => {
      cancelAutoWalk();
      clearAimMode();
      cancelMacro();
      lastActionItem = null;
      inputQueue.pushKey(key);
      inputQueue.focusCaptureInput();
    },
    onFocusRestore: () => inputQueue.focusCaptureInput(),
    canDispatchCommand: () => isCommandReady(),
  }, appLang);

  const updatePromptBanner = (state: number) => {
    if (!promptBanner || !promptBannerText || !promptBannerActions) return;
    if (
      currentUiMode === 'ascii' ||
      pendingAim ||
      state === WASM_INPUT_COMMAND ||
      state === WASM_INPUT_NONE ||
      inputQueue.isUiBlocking()
    ) {
      promptBanner.classList.add('hidden');
      return;
    }

    promptBannerActions.innerHTML = '';
    const addBtn = (label: string, cls: string, onClick: () => void) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.className = `px-2 py-0.5 rounded font-bold border cursor-pointer ${cls}`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onClick();
        inputQueue.focusCaptureInput();
      });
      promptBannerActions.appendChild(btn);
    };

    const cancelLabel = en ? 'Cancel (Esc)' : '取消 (Esc)';
    if (state === WASM_INPUT_DIRECTION) {
      promptBannerText.textContent = en ? 'Choose direction (or click map)' : '方角を入力（画面クリックも可）';
      addBtn(cancelLabel, 'bg-gray-800 hover:bg-gray-700 text-gray-200 border-gray-600', () =>
        inputQueue.pushByte(27)
      );
      promptBanner.classList.remove('hidden');
    } else if (state === WASM_INPUT_PACK) {
      promptBannerText.textContent = en ? 'Select an item (or click Pack)' : '品物を選択（持ち物パネルをクリックも可）';
      addBtn(cancelLabel, 'bg-gray-800 hover:bg-gray-700 text-gray-200 border-gray-600', () =>
        inputQueue.pushByte(27)
      );
      promptBanner.classList.remove('hidden');
    } else if (state === WASM_INPUT_HAND) {
      promptBannerText.textContent = en ? 'Which hand?' : 'どちらの手？';
      addBtn(en ? 'Left (l)' : '左手 (l)', 'bg-emerald-800 hover:bg-emerald-700 text-emerald-100 border-emerald-500', () =>
        inputQueue.pushKey('l')
      );
      addBtn(en ? 'Right (r)' : '右手 (r)', 'bg-emerald-800 hover:bg-emerald-700 text-emerald-100 border-emerald-500', () =>
        inputQueue.pushKey('r')
      );
      addBtn(cancelLabel, 'bg-gray-800 hover:bg-gray-700 text-gray-200 border-gray-600', () =>
        inputQueue.pushByte(27)
      );
      promptBanner.classList.remove('hidden');
    } else if (state === WASM_INPUT_YESNO) {
      promptBannerText.textContent = en ? 'Confirm?' : '確認：実行しますか？';
      addBtn(en ? 'Yes (y)' : 'はい (y)', 'bg-red-800 hover:bg-red-700 text-red-100 border-red-500', () =>
        inputQueue.pushKey('y')
      );
      addBtn(en ? 'No (n)' : 'いいえ (n)', 'bg-gray-700 hover:bg-gray-600 text-gray-100 border-gray-500', () =>
        inputQueue.pushKey('n')
      );
      promptBanner.classList.remove('hidden');
    } else if (state === WASM_INPUT_MORE) {
      promptBannerText.textContent = en ? 'More...' : 'メッセージ／一覧表示中';
      addBtn(en ? 'Continue (Space)' : '次へ (Space)', 'bg-amber-600 hover:bg-amber-500 text-gray-950 border-amber-400', () =>
        inputQueue.pushByte(32)
      );
      promptBanner.classList.remove('hidden');
    } else if (state === WASM_INPUT_TEXT || state === WASM_INPUT_OTHER) {
      promptBannerText.textContent = en ? 'Waiting for input (Esc to cancel)' : '入力待ち（Escで戻る）';
      addBtn(cancelLabel, 'bg-gray-800 hover:bg-gray-700 text-gray-200 border-gray-600', () =>
        inputQueue.pushByte(27)
      );
      promptBanner.classList.remove('hidden');
    } else {
      promptBanner.classList.add('hidden');
    }
  };

  // Mode separation: hide modern overlays & disable auto-walk in Classic ASCII mode
  let currentUiMode: 'tile' | 'ascii' = SaveManager.getSettings().renderMode;
  const invPanelEl = document.getElementById('inventory-panel');
  const mobQuickBarEl = document.getElementById('mobile-quick-bar');
  const hudBarEl = document.getElementById('modern-status-hud');
  const tooltipEl = document.getElementById('entity-tooltip');
  const headerInvBtn = document.getElementById('btn-toggle-inventory');

  const applyUiMode = (mode: 'tile' | 'ascii') => {
    currentUiMode = mode;
    if (mode === 'ascii') {
      cancelAutoWalk();
      clearAimMode();
      hudBarEl?.classList.add('hidden');
      tooltipEl?.classList.add('hidden');
      invPanelEl?.classList.add('hidden');
      invPanelEl?.classList.remove('lg:flex');
      mobQuickBarEl?.classList.add('hidden');
      mobQuickBarEl?.classList.remove('lg:hidden');
      headerInvBtn?.classList.add('hidden');
      headerInvBtn?.classList.remove('lg:hidden');
    } else {
      invPanelEl?.classList.remove('hidden');
      invPanelEl?.classList.add('lg:flex');
      mobQuickBarEl?.classList.remove('hidden');
      mobQuickBarEl?.classList.add('lg:hidden');
      headerInvBtn?.classList.remove('hidden');
      headerInvBtn?.classList.add('lg:hidden');
      if (prevStatus) statusHud.update(prevStatus);
    }
    scheduleResize();
  };
  applyUiMode(currentUiMode);
  window.addEventListener('rogue-render-mode-changed', (ev: Event) => {
    const mode = (ev as CustomEvent<'tile' | 'ascii'>).detail;
    if (mode === 'tile' || mode === 'ascii') applyUiMode(mode);
  });

  // Manual keyboard input cancels auto-walk, stale aiming mode, and queued macros
  inputQueue.setOnManualKey((e: KeyboardEvent) => {
    if (pendingAim) {
      clearAimMode();
      if (e.key === 'Escape') {
        return true;
      }
    }
    // In Modern mode, intercept 'i' so it never opens C's 80x24 text inventory overlay
    if (
      currentUiMode === 'tile' &&
      isCommandReady() &&
      e.key === 'i' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      if (window.innerWidth < 1024) {
        inventoryPanel.toggleMobileDrawer();
      } else if (invPanelEl) {
        invPanelEl.classList.add('ring-2', 'ring-amber-400');
        setTimeout(() => invPanelEl.classList.remove('ring-2', 'ring-amber-400'), 700);
      }
      return true;
    }
    if (autoWalkQueue.length > 0 || autoWalkTimer !== null) {
      cancelAutoWalk();
    }
    if (macroQueue.length > 0 || macroAwaitingRefresh) {
      cancelMacro();
    }
    return false;
  });

  // On Screen Refresh from Wasm
  wasmLoader.setOnRender((cells) => {
    latestCells = cells;
    playerPos = null;
    outer: for (let r = 1; r <= 22; r++) {
      for (let c = 0; c < 80; c++) {
        if (cells[r] && cells[r][c] && (cells[r][c].ch & 0xff) === 64) {
          playerPos = { col: c, row: r };
          break outer;
        }
      }
    }

    canvasRenderer.renderFrame(cells);

    const isDungeonView = !canvasRenderer.isSpecialScreen() && !canvasRenderer.hasTextOverlay();
    const currentMsg = isDungeonView ? canvasRenderer.extractRowString(cells[0]) : '';
    if (currentMsg) {
      messageLog.pushFromRow0(currentMsg);
    }

    // Read identified catalog & hallucination state before recording monsters
    const idSnap = wasmLoader.getIdentifiedSnapshot();
    compendiumModal.recordIdentified(idSnap);
    soundEngine.setHasAmulet(idSnap.am === 1);
    inventoryPanel.setHasAmulet(idSnap.am === 1);
    const justGotAmulet = idSnap.am === 1 && !prevHadAmulet;
    prevHadAmulet = idSnap.am === 1;
    if (idSnap.am === 1) {
      achievementsManager.recordAmulet();
    }
    if (idSnap.st && (idSnap.st & (1 | 2 | 4 | 32 | 64)) !== 0) {
      achievementsManager.recordAilment();
    }
    const identifiedNow =
      (idSnap.s?.length ?? 0) +
      (idSnap.p?.length ?? 0) +
      (idSnap.w?.length ?? 0) +
      (idSnap.r?.length ?? 0);
    if (identifiedNow > 0) {
      achievementsManager.recordIdentifiedCount(identifiedNow);
    }

    // Update modern HUD & trigger hybrid Kenney CC0 + 16-bit SFX & visual combat popups
    const parsedStatus = parseStatusRow(canvasRenderer.extractRowString(cells[23]));
    if (parsedStatus) {
      if (currentUiMode === 'tile') {
        statusHud.update(parsedStatus, idSnap.st);
      } else {
        statusHud.clear();
      }
      soundEngine.setFloor(parsedStatus.floor);
      achievementsManager.recordFloor(parsedStatus.floor);
      achievementsManager.recordLevel(parsedStatus.level);
      achievementsManager.recordGold(parsedStatus.gold);
      const isLowHp = isDungeonView && parsedStatus.hp > 0 && parsedStatus.maxHp > 0 && parsedStatus.hp / parsedStatus.maxHp <= 0.25;
      lowHpOverlay?.classList.toggle('hidden', !isLowHp);

      if (isDungeonView && idSnap.hl === 0) {
        compendiumModal.recordVisibleMonsters(cells, parsedStatus.floor);
      }

      if (prevStatus && isDungeonView) {
        let playedPrioritySfx = false;
        if (justGotAmulet) {
          soundEngine.playSfx('amulet');
          playedPrioritySfx = true;
          if (playerPos) canvasRenderer.triggerPopup(playerPos.col, playerPos.row, en ? 'AMULET!' : '魔除け入手★', '#facc15', 1300);
        }
        if (parsedStatus.floor !== prevStatus.floor) {
          soundEngine.playSfx('stairs');
          playedPrioritySfx = true;
          if (playerPos) canvasRenderer.triggerPopup(playerPos.col, playerPos.row, `B${parsedStatus.floor}F`, '#818cf8', 950);
          wasmLoader.saveCurrentGame();
        }
        if (parsedStatus.level > prevStatus.level) {
          soundEngine.playSfx('levelUp');
          playedPrioritySfx = true;
          if (playerPos) canvasRenderer.triggerPopup(playerPos.col, playerPos.row, 'LEVEL UP!', '#c084fc', 1100);
        }
        if (parsedStatus.hp < prevStatus.hp) {
          const dmg = prevStatus.hp - parsedStatus.hp;
          soundEngine.playSfx('hurt');
          playedPrioritySfx = true;
          canvasRenderer.triggerDamageFlash();
          if (playerPos) canvasRenderer.triggerPopup(playerPos.col, playerPos.row, `-${dmg}`, '#f87171', 800);
        } else if (parsedStatus.hp > prevStatus.hp + 1) {
          const heal = parsedStatus.hp - prevStatus.hp;
          if (!playedPrioritySfx) soundEngine.playSfx('heal');
          if (playerPos) canvasRenderer.triggerPopup(playerPos.col, playerPos.row, `+${heal} HP`, '#34d399', 800);
        }
        if (parsedStatus.gold > prevStatus.gold) {
          const gain = parsedStatus.gold - prevStatus.gold;
          soundEngine.playSfx('gold');
          playedPrioritySfx = true;
          if (playerPos) canvasRenderer.triggerPopup(playerPos.col, playerPos.row, `+${gain}G`, '#fbbf24', 800);
        }

        if (currentMsg && currentMsg !== prevFxMsg) {
          prevFxMsg = currentMsg;
          const isPromptOrReject = /[はを]？\s*$|ではない。|\?\s*$/.test(currentMsg);
          const matchedTrap = compendiumModal.recordTrapFromMessage(currentMsg);
          if (isPromptOrReject) {
            // Skip SFX on item-selection prompts ("読む巻き物は？" etc.) and invalid-type messages
          } else if (/倒した|やっつけた|殺した|\bdefeated\b|\bkilled\b|\bdestroyed\b/i.test(currentMsg)) {
            if (idSnap.hl === 0) {
              compendiumModal.recordKillFromMessage(currentMsg, parsedStatus.floor);
              achievementsManager.recordKill(currentMsg.includes('ドラゴン') || /\bdragon\b/i.test(currentMsg));
            } else {
              achievementsManager.recordKill(false);
            }
            if (!playedPrioritySfx) soundEngine.playSfx('kill');
            playedPrioritySfx = true;
            canvasRenderer.triggerHitFlash();
            if (playerPos) canvasRenderer.triggerPopup(playerPos.col, playerPos.row, appLang === 'en' ? 'DEFEATED!' : '撃破!', '#fbbf24', 850);
          } else if (/傷つけた|命中|当たった|斬りつけた|打撃を与えた|\byou hit\b|\bstrike\b|\bslash\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('hit');
            playedPrioritySfx = true;
            canvasRenderer.triggerHitFlash();
            if (playerPos) canvasRenderer.triggerPopup(playerPos.col, playerPos.row, 'HIT!', '#fde047', 650);
          } else if (/はずれた|外れた|かわした|の攻撃はそれた|\bmiss(?:es)?\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('miss');
            playedPrioritySfx = true;
          } else if (/テレポート|\bteleport/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('teleport');
            playedPrioritySfx = true;
          } else if (matchedTrap || /わな|罠|落し穴|落とし穴|投げ矢が飛んできて|\btrap\b|\bpit\b|\bdart\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('trap');
            playedPrioritySfx = true;
          } else if (/呪われている|のろわれて|\bcursed\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('curse');
            playedPrioritySfx = true;
          } else if (/読んだ|巻き物だった|地図が書いてある|輝きに包まれた|むずむずする|金色の光に守られた|女神の手に包まれ|見つめられているような気がした|狂ったような笑い声|力が抜けていくような気がした|怪物[どは]も?は?動けなくなった|知らないうちに眠り込んで|かすかな怒りの叫び|かん高いうなり声|\bscroll\b|\bmap\b|\bread\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('read');
            playedPrioritySfx = true;
          } else if (/空腹になってきた|力がなくなってきた|もう死にそうだ|目がくらくら|おなかが空いて|お腹が空いて|ふらふら|フラフラ|気絶|\bhungry\b|\bweak\b|\bfaint\b|\bstarv/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('hungry');
            playedPrioritySfx = true;
          } else if (/暗闇のとばり|酔っぱらい|虹色にみえる|眠り込んで|凍りつい|動けなくなった|\bblind\b|\bconfus|\bhallucinat|\bfroze\b|\bheld\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('ailment');
            playedPrioritySfx = true;
          } else if (/食べた|まったりとしていて|おいしかった|なんて甘い|げげっ、まずい|うまい食糧|まずい食糧|マンゴー|果物|まずかった|\beat\b|\bfood\b|\bdelicious\b|\byum\b|\byuck\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('eat');
            playedPrioritySfx = true;
          } else if (/飲んだ|この水薬は毒|力がわいて|ポカポカ|気分がよく|ここはどこ|体が宙に浮|素早く動く|ジュースのような味|こけもも|\bquaff\b|\bpotion\b|\btaste/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('quaff');
            playedPrioritySfx = true;
          } else if (/振った|つえ|杖|魔法の矢|\bzap\b|\bwand\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('zap');
            playedPrioritySfx = true;
          } else if (/装備した|着た|はめた|手にした|身につけた|\bwield|\bwear|\bput on\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('equip');
            playedPrioritySfx = true;
          } else if (/脱いだ|外した|はずした|\btake off\b|\bremoved\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('unequip');
            playedPrioritySfx = true;
          } else if (/置いた|落とした|捨てた|\bdrop\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('drop');
            playedPrioritySfx = true;
          } else if (/投げた|放った|飛んでいった|\bthrow\b|\bthrew\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('throw');
            playedPrioritySfx = true;
          } else if (/見つけた|発見した|隠し扉|\bdiscover|\bfound\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('discover');
            playedPrioritySfx = true;
          } else if ((/手に入れた|拾った/.test(currentMsg) && !currentMsg.includes('金塊')) || /\bnow have\b|\bpicked up\b/i.test(currentMsg)) {
            if (!playedPrioritySfx) soundEngine.playSfx('pickup');
            playedPrioritySfx = true;
          }
        }

        if (
          !playedPrioritySfx &&
          playerPos &&
          prevPlayerPos &&
          (playerPos.col !== prevPlayerPos.col || playerPos.row !== prevPlayerPos.row)
        ) {
          const jumpDist =
            Math.abs(playerPos.col - prevPlayerPos.col) + Math.abs(playerPos.row - prevPlayerPos.row);
          if (parsedStatus.floor === prevStatus.floor && jumpDist > 2) {
            // Instant teleport (e.g. Scroll of Teleportation has no message)
            soundEngine.playSfx('teleport');
          } else {
            const steppedCh = prevCells[playerPos.row]?.[playerPos.col]?.ch ?? 0;
            soundEngine.playSfx(steppedCh === 43 ? 'door' : 'step');
          }
        }
      }
      prevStatus = parsedStatus;
      if (playerPos) prevPlayerPos = { ...playerPos };
    }
    prevCells = cells.map((row) => row.map((cell) => ({ ...cell })));

    // Read pack items and current C input state
    latestItems = wasmLoader.getPackItems();

    const inputState = wasmLoader.getInputState();
    const packMask = wasmLoader.getPackMask();
    const getchSeq = wasmLoader.getGetchSeq();

    // Record curse ONLY when C prints the curse message (preserves game balance)
    const isCurseMsg = Boolean(currentMsg && /呪われている|\bcursed\b/i.test(currentMsg));
    if (isCurseMsg && currentMsg !== lastCurseMsgSeen) {
      lastCurseMsgSeen = currentMsg;
      if (lastActionItem) {
        knownCursedKeys.add(inventoryPanel.getItemIdentity(lastActionItem));
        inventoryPanel.setKnownCursed(knownCursedKeys);
      }
    } else if (!isCurseMsg) {
      lastCurseMsgSeen = '';
    }

    inventoryPanel.update(latestItems);
    inventoryPanel.setPromptState(inputState, packMask);
    updatePromptBanner(inputState);

    if (inputState !== WASM_INPUT_COMMAND) {
      clearAimMode();
    }

    // Stepwise macro progression: strictly gate on a brand-new wasm_getch() call
    // (getchSeq > macroWaitAfterSeq) so intermediate message()/refresh() calls never race!
    if (macroAwaitingRefresh && inputState !== WASM_INPUT_NONE && getchSeq > macroWaitAfterSeq) {
      advanceMacro(inputState, getchSeq);
    }

    // On mobile, if C asks to pick an item with no active macro (e.g. Scroll of Identify),
    // automatically slide open the modern clickable inventory drawer so no keyboard is needed.
    if (inputState === WASM_INPUT_PACK && !macroAwaitingRefresh && macroQueue.length === 0) {
      inventoryPanel.openMobileDrawer();
    }

    // Advance A* auto-walk only after C finishes the step and reaches the next wasm_getch()
    const cmdReady = inputState === WASM_INPUT_COMMAND && isDungeonView;
    if (autoWalkBaseline && inputState !== WASM_INPUT_NONE && getchSeq > autoWalkBaseline.waitAfterSeq) {
      const curMonsters = countVisibleMonsters(cells);
      const curHp = parseCurrentHp(cells[23]);
      const moved =
        playerPos !== null &&
        (playerPos.col !== autoWalkBaseline.pos.col || playerPos.row !== autoWalkBaseline.pos.row);
      const sawNewMonster = curMonsters > autoWalkBaseline.monsters;
      const tookDamage = curHp !== null && autoWalkBaseline.hp !== null && curHp < autoWalkBaseline.hp;
      const msgChanged = currentMsg !== '' && currentMsg !== autoWalkBaseline.msg;

      autoWalkBaseline = null;

      if (!cmdReady || !moved || sawNewMonster || tookDamage || msgChanged) {
        cancelAutoWalk();
      } else if (autoWalkQueue.length > 0) {
        scheduleNextAutoWalkStep();
      }
    }
  });

  // On Game Over from Wasm
  wasmLoader.setOnGameOver((score, level, maxLevel, gold, reason) => {
    cancelAutoWalk();
    clearAimMode();
    cancelMacro();
    knownCursedKeys.clear();
    inventoryPanel.clear();
    statusHud.clear();
    prevStatus = null;
    prevPlayerPos = null;
    prevFxMsg = '';
    lowHpOverlay?.classList.add('hidden');
    // Commit this run's encounters & identified items to permanent Compendium
    compendiumModal.commitRun();
    const compCounts = compendiumModal.getCommittedCounts();
    const isVictory = reason.includes('生きて帰り') || /escaped|winner/i.test(reason);
    achievementsManager.recordRunEnd({
      score,
      maxLevel,
      gold,
      isVictory,
      compendiumMonsters: compCounts.monsters,
      compendiumItems: compCounts.items,
    });
    // NetHack-style post-death full pack reveal (only populated when wasm_game_over == 1)
    const revealedPack = wasmLoader.getRevealedPackItems();
    soundEngine.setInGame(false);
    soundEngine.playSfx(isVictory ? 'victory' : 'gameOver');
    updatePromptBanner(WASM_INPUT_COMMAND);
    inputQueue.blurCaptureInput();
    setTimeout(() => {
      scoreModal.show(
        {
          score,
          level,
          maxLevel,
          gold,
          reason,
          date: new Date().toLocaleDateString('ja-JP'),
          name: wasmLoader.getCurrentName() || 'RODNEY',
        },
        revealedPack
      );
    }, 1200);
  });

  // Mouse Click Navigation / Prompt Answering / Aiming / A* Pathfinding on Canvas
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  canvas.addEventListener('click', (e: MouseEvent) => {
    inputQueue.focusCaptureInput();
    if (inputQueue.isUiBlocking()) return;

    const state = wasmLoader.getInputState();

    // Answer 'more' / inventory wait with a simple canvas click
    if (state === WASM_INPUT_MORE) {
      inputQueue.pushByte(32);
      return;
    }

    // Answer C's direction prompt ('t', 'z', 'm', 'f', etc.) with canvas click
    if (state === WASM_INPUT_DIRECTION && playerPos) {
      const target = canvasRenderer.getCellAtCanvasPosition(e.clientX, e.clientY);
      if (!target) return;
      const dx = target.col - playerPos.col;
      const dy = target.row - playerPos.row;
      if (dx === 0 && dy === 0) return;
      const dirKey = dirToKey(dx, dy);
      if (dirKey) {
        inputQueue.pushKey(dirKey);
      }
      return;
    }

    // In Classic ASCII mode, clicking the canvas only focuses keyboard input
    if (currentUiMode === 'ascii') return;

    if (!playerPos || !isCommandReady()) return;

    const target = canvasRenderer.getCellAtCanvasPosition(e.clientX, e.clientY);
    if (!target) return;

    const dx = target.col - playerPos.col;
    const dy = target.row - playerPos.row;

    // 1. Modern aiming mode (Throw / Zap): click anywhere relative to @ to fire
    if (pendingAim) {
      if (dx === 0 && dy === 0) return;
      const dirKey = dirToKey(dx, dy);
      if (dirKey) {
        fireAimDirection(dirKey);
      }
      return;
    }

    // 2. Clicking during active auto-walk cancels it cleanly
    if (autoWalkQueue.length > 0 || autoWalkTimer !== null) {
      cancelAutoWalk();
      return;
    }

    // 3. Click on player (@): rest 1 turn
    if (dx === 0 && dy === 0) {
      inputQueue.pushKey('.');
      return;
    }

    // 4. Adjacent tile (including adjacent monster click to attack)
    if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
      const key = dirToKey(dx, dy);
      if (key) {
        inputQueue.pushKey(key);
      }
      return;
    }

    // 5. Distant monster clicked: step toward it; otherwise A* pathfind to floor tile
    if (isMonsterAt(latestCells, target.col, target.row)) {
      const key = dirToKey(dx, dy);
      if (key) {
        inputQueue.pushKey(key);
      }
      return;
    }

    const path = findPathKeys(latestCells, playerPos, target);
    if (path && path.length > 0) {
      autoWalkQueue = path;
      autoWalkBaseline = {
        monsters: countVisibleMonsters(latestCells),
        hp: parseCurrentHp(latestCells[23]),
        msg: canvasRenderer.extractRowString(latestCells[0]),
        pos: { ...playerPos },
        waitAfterSeq: wasmLoader.getGetchSeq(),
      };
      const firstKey = autoWalkQueue.shift()!;
      inputQueue.pushKey(firstKey);
    } else {
      canvasRenderer.flashBlockedCell(target.col, target.row);
    }
  });

  // Auto-save on page unload
  window.addEventListener('beforeunload', () => {
    wasmLoader.saveCurrentGame();
  });

  // Check saved game in LocalStorage and render rich preview metadata
  const hasSave = SaveManager.hasSave();
  const saveFoundBox = document.getElementById('save-found-box');
  const saveInfoText = document.getElementById('save-info-text');
  const btnResume = document.getElementById('btn-resume-game');
  const btnNewGame = document.getElementById('btn-new-game');
  const startModal = document.getElementById('start-modal');
  const playerNameInput = document.getElementById('player-name-input') as HTMLInputElement;

  if (hasSave && saveFoundBox && btnResume) {
    saveFoundBox.classList.remove('hidden');
    btnResume.classList.remove('hidden');

    const meta = SaveManager.getSaveMeta();
    if (meta && saveInfoText) {
      const parts: string[] = [en ? `Player: ${meta.name}` : `冒険者: ${meta.name}`];
      if (meta.level !== undefined) parts.push(en ? `Level ${meta.level}` : `地下 ${meta.level} 階`);
      if (meta.gold !== undefined) parts.push(en ? `Gold ${meta.gold.toLocaleString()}` : `金塊 ${meta.gold.toLocaleString()}`);
      if (meta.hp) parts.push(en ? `HP ${meta.hp}` : `体力 ${meta.hp}`);
      const esc = (s: string) =>
        s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      saveInfoText.innerHTML = `
        <span class="text-amber-200 font-semibold">${esc(parts.join(' / '))}</span>
        <span class="block text-[10px] text-gray-400 mt-0.5">${en ? 'Saved:' : '保存日時:'} ${esc(meta.savedAt)}</span>
      `;
    }
  }

  // Initialize Wasm Module
  try {
    await wasmLoader.initialize();
  } catch (err) {
    console.error('Failed to load WebAssembly module:', err);
    alert('WebAssemblyモジュールの読み込みに失敗しました。');
    return;
  }

  wasmLoader.setOnFatalExit(() => {
    cancelAutoWalk();
    clearAimMode();
    cancelMacro();
    knownCursedKeys.clear();
    inventoryPanel.clear();
    statusHud.clear();
    lowHpOverlay?.classList.add('hidden');
    prevStatus = null;
    prevPlayerPos = null;
    prevFxMsg = '';
    soundEngine.setInGame(false);
    updatePromptBanner(WASM_INPUT_COMMAND);
    inputQueue.blurCaptureInput();
    startModal?.classList.remove('hidden');
    saveFoundBox?.classList.add('hidden');
    btnResume?.classList.add('hidden');
    alert('セーブデータを読み込めませんでした。新規開始してください。');
  });

  const startAction = (restore: boolean) => {
    const typed = playerNameInput?.value.trim();
    const name = typed || (restore ? SaveManager.getSaveMeta()?.name : '') || 'RODNEY';
    cancelAutoWalk();
    clearAimMode();
    cancelMacro();
    prevStatus = null;
    prevPlayerPos = null;
    prevFxMsg = '';
    inputQueue.clear();
    playerNameInput?.blur();
    if (!wasmLoader.startGame(restore, name)) {
      SaveManager.deleteSave();
      saveFoundBox?.classList.add('hidden');
      btnResume?.classList.add('hidden');
      alert('セーブデータが壊れているため再開できませんでした。新規開始してください。');
      return;
    }
    if (!restore) {
      SaveManager.deleteSave();
      messageLog.clear();
      knownCursedKeys.clear();
      inventoryPanel.clear();
      lowHpOverlay?.classList.add('hidden');
      compendiumModal.resetPendingRun();
    }
    soundEngine.setInGame(true);
    startModal?.classList.add('hidden');
    scheduleResize();
    setTimeout(() => inputQueue.focusCaptureInput(), 50);
  };

  btnNewGame?.addEventListener('click', () => startAction(false));
  btnResume?.addEventListener('click', () => startAction(true));

  playerNameInput?.addEventListener('focus', () => {
    if (playerNameInput.value === 'RODNEY') {
      playerNameInput.value = '';
    } else {
      playerNameInput.select();
    }
  });

  playerNameInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      startAction(playerNameInput.value.trim() ? false : hasSave);
    }
  });

  document.getElementById('btn-retry-game')?.addEventListener('click', async () => {
    scoreModal.hide();
    const name = playerNameInput?.value.trim() || wasmLoader.getCurrentName() || 'RODNEY';
    cancelAutoWalk();
    clearAimMode();
    cancelMacro();
    knownCursedKeys.clear();
    prevStatus = null;
    prevPlayerPos = null;
    prevFxMsg = '';
    SaveManager.deleteSave();
    messageLog.clear();
    inventoryPanel.clear();
    lowHpOverlay?.classList.add('hidden');
    compendiumModal.resetPendingRun();
    inputQueue.clear();
    soundEngine.setInGame(true);
    await wasmLoader.restartGame(name);
    setTimeout(() => inputQueue.focusCaptureInput(), 50);
  });
});
