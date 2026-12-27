/**
 * achievements.ts
 * Persistent 24-Achievement Tracker, Non-Blocking Toast Queue,
 * and Zero-Power Cosmetics Customization Modal (Hero Skins, Dungeon Themes,
 * Result Card Frames, Titles, and Secret BGM Tracks).
 */

import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORIES,
  AchievementCategory,
  AchievementDef,
  CARD_FRAMES,
  CardFrameId,
  CUSTOM_BGM_UNLOCK_ACHIEVEMENT_ID,
  DUNGEON_THEMES,
  DungeonThemeId,
  HERO_SKINS,
  HeroSkinId,
  PLAYER_TITLES,
  SECRET_BGMS,
  SecretBgmId,
} from '../data/achievementsData';
import { getPortraitUrl, getThemeTileUrl } from '../renderer/spriteAtlas';
import { CustomBgmStore, CustomBgmTrackMeta } from '../storage/customBgmStore';
import { BgmTrackSetting, SaveManager } from '../storage/saveManager';

const ACHIEVEMENTS_STORAGE_KEY = 'rogue_achievements_v1';
const ASSET_BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');

interface AchievementProgress {
  unlocked: Record<string, string>;
  totalKills: number;
  totalRuns: number;
  maxFloor: number;
  maxLevel: number;
  maxGold: number;
  maxScore: number;
  killedDragon: boolean;
  gotAmulet: boolean;
  escaped: boolean;
  experiencedAilment: boolean;
  identifiedAny: boolean;
}

export interface AchievementsCallbacks {
  onClose: () => void;
  onUnlockChime: () => void;
  onHeroSkinChange: (skin: HeroSkinId) => void;
  onDungeonThemeChange: (theme: DungeonThemeId) => void;
  onBgmTrackChange: (track: BgmTrackSetting) => void;
  onSecretBgmsUpdated: (unlocked: SecretBgmId[]) => void;
  onCustomBgmsUpdated?: () => void;
}

type ModalTab = 'achievements' | 'cosmetics';

export class AchievementsManager {
  private modal: HTMLElement | null;
  private bodyEl: HTMLElement | null;
  private summaryEl: HTMLElement | null;
  private toastEl: HTMLElement | null;
  private progress: AchievementProgress;
  private callbacks: AchievementsCallbacks;
  private activeTab: ModalTab = 'achievements';
  private activeCategory: AchievementCategory | 'all' = 'all';
  private toastQueue: AchievementDef[] = [];
  private toastBusy = false;
  private skinPreviewCache = new Map<string, string>();
  private customBgmTracks: CustomBgmTrackMeta[] = [];
  private customBgmLoaded = false;
  /* === REMOVABLE DEBUG MODE START === */
  private debugSuppressPersistence = false;
  private debugCosmeticOverride: 'normal' | 'all_unlocked' | 'all_locked' = 'normal';
  /* === REMOVABLE DEBUG MODE END === */

  constructor(callbacks: AchievementsCallbacks) {
    this.callbacks = callbacks;
    this.modal = document.getElementById('achievements-modal');
    this.bodyEl = document.getElementById('achievements-body');
    this.summaryEl = document.getElementById('achievements-summary');
    this.toastEl = document.getElementById('achievement-toast');
    this.progress = this.loadProgress();

    this.setupEvents();
    this.callbacks.onSecretBgmsUpdated(this.getUnlockedSecretBgms());
  }

  private createEmptyProgress(): AchievementProgress {
    return {
      unlocked: {},
      totalKills: 0,
      totalRuns: 0,
      maxFloor: 1,
      maxLevel: 1,
      maxGold: 0,
      maxScore: 0,
      killedDragon: false,
      gotAmulet: false,
      escaped: false,
      experiencedAilment: false,
      identifiedAny: false,
    };
  }

  private loadProgress(): AchievementProgress {
    try {
      const raw = localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
      if (!raw) return this.createEmptyProgress();
      const p = JSON.parse(raw);
      return {
        unlocked: p.unlocked && typeof p.unlocked === 'object' ? p.unlocked : {},
        totalKills: typeof p.totalKills === 'number' ? p.totalKills : 0,
        totalRuns: typeof p.totalRuns === 'number' ? p.totalRuns : 0,
        maxFloor: typeof p.maxFloor === 'number' ? p.maxFloor : 1,
        maxLevel: typeof p.maxLevel === 'number' ? p.maxLevel : 1,
        maxGold: typeof p.maxGold === 'number' ? p.maxGold : 0,
        maxScore: typeof p.maxScore === 'number' ? p.maxScore : 0,
        killedDragon: Boolean(p.killedDragon),
        gotAmulet: Boolean(p.gotAmulet),
        escaped: Boolean(p.escaped),
        experiencedAilment: Boolean(p.experiencedAilment),
        identifiedAny: Boolean(p.identifiedAny),
      };
    } catch {
      return this.createEmptyProgress();
    }
  }

  private saveProgress() {
    if (this.debugSuppressPersistence) return;
    try {
      localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(this.progress));
    } catch {
      // Ignore quota errors
    }
  }

  private setupEvents() {
    document.getElementById('btn-close-achievements')?.addEventListener('click', () => this.hide());
    document.getElementById('btn-close-achievements-bottom')?.addEventListener('click', () => this.hide());

    document.querySelectorAll<HTMLButtonElement>('.achievements-main-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-ach-tab') as ModalTab | null;
        if (!tab) return;
        this.activeTab = tab;
        this.updateMainTabButtons();
        this.render();
      });
    });

    this.toastEl?.addEventListener('click', () => {
      this.show('achievements');
    });
  }

  /* === REMOVABLE DEBUG MODE START === */
  public setDebugSuppression(enabled: boolean) {
    this.debugSuppressPersistence = enabled;
  }

  public setDebugCosmeticOverride(mode: 'normal' | 'all_unlocked' | 'all_locked') {
    this.debugCosmeticOverride = mode;
    this.callbacks.onSecretBgmsUpdated(this.getUnlockedSecretBgms());
    this.callbacks.onCustomBgmsUpdated?.();
    if (this.modal && !this.modal.classList.contains('hidden')) {
      this.render();
    }
  }
  /* === REMOVABLE DEBUG MODE END === */

  public isUnlocked(id: string): boolean {
    if (this.debugCosmeticOverride === 'all_unlocked') return true;
    if (this.debugCosmeticOverride === 'all_locked') return false;
    return Boolean(this.progress.unlocked[id]);
  }

  public getUnlockedCount(): number {
    if (this.debugCosmeticOverride === 'all_unlocked') return ACHIEVEMENTS.length;
    if (this.debugCosmeticOverride === 'all_locked') return 0;
    return Object.keys(this.progress.unlocked).length;
  }

  public getTotalCount(): number {
    return ACHIEVEMENTS.length;
  }

  public isSkinUnlocked(id: HeroSkinId): boolean {
    const def = HERO_SKINS.find((s) => s.id === id);
    return !def?.unlockAchievementId || this.isUnlocked(def.unlockAchievementId);
  }

  public isThemeUnlocked(id: DungeonThemeId): boolean {
    const def = DUNGEON_THEMES.find((t) => t.id === id);
    return !def?.unlockAchievementId || this.isUnlocked(def.unlockAchievementId);
  }

  public isFrameUnlocked(id: CardFrameId): boolean {
    const def = CARD_FRAMES.find((f) => f.id === id);
    return !def?.unlockAchievementId || this.isUnlocked(def.unlockAchievementId);
  }

  public isTitleUnlocked(id: string): boolean {
    const def = PLAYER_TITLES.find((t) => t.id === id);
    return !def?.unlockAchievementId || this.isUnlocked(def.unlockAchievementId);
  }

  public isSecretBgmUnlocked(id: SecretBgmId): boolean {
    const def = SECRET_BGMS.find((b) => b.id === id);
    return Boolean(def && this.isUnlocked(def.unlockAchievementId));
  }

  public getUnlockedSecretBgms(): SecretBgmId[] {
    return SECRET_BGMS.filter((b) => this.isUnlocked(b.unlockAchievementId)).map((b) => b.id);
  }

  public isCustomBgmUnlocked(): boolean {
    return this.isUnlocked(CUSTOM_BGM_UNLOCK_ACHIEVEMENT_ID);
  }

  public getEquippedTitleName(): string {
    const settings = SaveManager.getSettings();
    const id = settings.playerTitle || '';
    if (!id || !this.isTitleUnlocked(id)) return '';
    const def = PLAYER_TITLES.find((t) => t.id === id);
    return def ? def.name : '';
  }

  private unlock(id: string): boolean {
    if (this.debugSuppressPersistence) return false;
    if (this.progress.unlocked[id]) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;
    this.progress.unlocked[id] = new Date().toLocaleDateString('ja-JP');
    this.saveProgress();
    this.enqueueToast(def);
    if (def.rewards.some((r) => r.kind === 'bgm')) {
      this.callbacks.onSecretBgmsUpdated(this.getUnlockedSecretBgms());
      this.callbacks.onCustomBgmsUpdated?.();
    }
    return true;
  }

  private enqueueToast(def: AchievementDef) {
    this.toastQueue.push(def);
    if (!this.toastBusy) {
      this.pumpToastQueue();
    }
  }

  private pumpToastQueue() {
    if (!this.toastEl || this.toastQueue.length === 0) {
      this.toastBusy = false;
      return;
    }
    this.toastBusy = true;
    const def = this.toastQueue.shift()!;
    const rewardText = def.rewards.map((r) => r.label).join(' / ');
    this.toastEl.innerHTML = `
      <div class="flex items-center gap-2.5">
        ${this.renderAchievementBadge(def, true, 'sm')}
        <div class="min-w-0 flex-1">
          <div class="text-[10px] font-bold text-amber-400 tracking-wider">実績解除！</div>
          <div class="text-xs font-bold text-gray-100 truncate">${this.escapeHtml(def.name)}</div>
          ${rewardText ? `<div class="text-[10px] text-teal-300 mt-0.5 truncate">解放: ${this.escapeHtml(rewardText)}</div>` : ''}
        </div>
      </div>
    `;
    this.toastEl.classList.remove('hidden', 'opacity-0', 'translate-y-3');
    this.toastEl.classList.add('opacity-100', 'translate-y-0');
    this.callbacks.onUnlockChime();

    window.setTimeout(() => {
      if (!this.toastEl) return;
      this.toastEl.classList.remove('opacity-100', 'translate-y-0');
      this.toastEl.classList.add('opacity-0', 'translate-y-3');
      window.setTimeout(() => {
        if (this.toastQueue.length === 0) {
          this.toastEl?.classList.add('hidden');
          this.toastBusy = false;
        } else {
          this.pumpToastQueue();
        }
      }, 280);
    }, 3600);
  }

  // --- Live Gameplay Hooks ---

  public recordFloor(floor: number) {
    if (floor <= 0) return;
    if (floor > this.progress.maxFloor) {
      this.progress.maxFloor = floor;
      this.saveProgress();
    }
    if (floor >= 2) this.unlock('first_step');
    if (floor >= 5) this.unlock('depth_5');
    if (floor >= 10) this.unlock('depth_10');
    if (floor >= 15) this.unlock('depth_15');
    if (floor >= 20) this.unlock('depth_20');
    if (floor >= 26) this.unlock('depth_26');
  }

  public recordLevel(level: number) {
    if (level <= 0) return;
    if (level > this.progress.maxLevel) {
      this.progress.maxLevel = level;
      this.saveProgress();
    }
    if (level >= 5) this.unlock('level_5');
    if (level >= 10) this.unlock('level_10');
  }

  public recordGold(gold: number) {
    if (gold <= 0) return;
    if (gold > this.progress.maxGold) {
      this.progress.maxGold = gold;
      this.saveProgress();
    }
    if (gold >= 500) this.unlock('gold_500');
    if (gold >= 2500) this.unlock('gold_2500');
  }

  public recordKill(isDragon: boolean) {
    this.progress.totalKills += 1;
    if (isDragon) this.progress.killedDragon = true;
    this.saveProgress();
    if (this.progress.totalKills >= 1) this.unlock('first_kill');
    if (this.progress.totalKills >= 25) this.unlock('kills_25');
    if (this.progress.totalKills >= 100) this.unlock('kills_100');
    if (isDragon) this.unlock('dragon_slayer');
  }

  public recordAmulet() {
    if (!this.progress.gotAmulet) {
      this.progress.gotAmulet = true;
      this.saveProgress();
    }
    this.unlock('amulet_holder');
  }

  public recordAilment() {
    if (!this.progress.experiencedAilment) {
      this.progress.experiencedAilment = true;
      this.saveProgress();
    }
    this.unlock('survive_ailment');
  }

  public recordIdentifiedCount(count: number) {
    if (count > 0) {
      if (!this.progress.identifiedAny) {
        this.progress.identifiedAny = true;
        this.saveProgress();
      }
      this.unlock('first_identify');
    }
  }

  public recordRunEnd(params: {
    score: number;
    maxLevel: number;
    gold: number;
    isVictory: boolean;
    compendiumMonsters: number;
    compendiumItems: number;
  }) {
    this.progress.totalRuns += 1;
    if (params.score > this.progress.maxScore) this.progress.maxScore = params.score;
    if (params.maxLevel > this.progress.maxFloor) this.progress.maxFloor = params.maxLevel;
    if (params.gold > this.progress.maxGold) this.progress.maxGold = params.gold;
    if (params.isVictory) this.progress.escaped = true;
    this.saveProgress();

    this.recordFloor(params.maxLevel);
    this.recordGold(params.gold);
    if (this.progress.totalRuns >= 5) this.unlock('runs_5');
    if (params.score >= 10000) this.unlock('score_10000');
    if (params.isVictory) this.unlock('victory_escape');
    if (params.compendiumItems >= 1) this.unlock('first_identify');
    if (params.compendiumItems >= 15) this.unlock('compendium_items_15');
    if (params.compendiumItems >= 35) this.unlock('compendium_items_35');
    if (params.compendiumMonsters >= 10) this.unlock('compendium_monsters_10');
    if (params.compendiumMonsters >= 20) this.unlock('compendium_monsters_20');
  }

  // --- Modal UI ---

  public show(tab?: ModalTab) {
    if (!this.modal) return;
    if (tab) this.activeTab = tab;
    this.updateMainTabButtons();
    this.render();
    this.modal.classList.remove('hidden');
  }

  public hide() {
    this.modal?.classList.add('hidden');
    this.callbacks.onClose();
  }

  private updateMainTabButtons() {
    document.querySelectorAll<HTMLButtonElement>('.achievements-main-tab').forEach((btn) => {
      const tab = btn.getAttribute('data-ach-tab');
      if (tab === this.activeTab) {
        btn.classList.remove('bg-gray-800', 'text-gray-300');
        btn.classList.add('bg-amber-600', 'text-gray-950');
      } else {
        btn.classList.remove('bg-amber-600', 'text-gray-950');
        btn.classList.add('bg-gray-800', 'text-gray-300');
      }
    });
  }

  private getSkinPreviewUrl(skinId: HeroSkinId): string {
    const cached = this.skinPreviewCache.get(skinId);
    if (cached) return cached;
    const url = getPortraitUrl(skinId);
    this.skinPreviewCache.set(skinId, url);
    return url;
  }

  private render() {
    if (!this.bodyEl) return;
    const unlockedCount = this.getUnlockedCount();
    const totalCount = this.getTotalCount();
    const pct = Math.round((unlockedCount / totalCount) * 100);

    if (this.summaryEl) {
      this.summaryEl.textContent = `達成 ${unlockedCount}/${totalCount} (${pct}%) ・ 累計討伐 ${this.progress.totalKills}体 ・ 最深到達 B${this.progress.maxFloor}F`;
    }

    if (this.activeTab === 'achievements') {
      this.renderAchievementsTab();
    } else {
      this.renderCosmeticsTab();
    }
  }

  private renderAchievementsTab() {
    if (!this.bodyEl) return;
    const unlockedCount = this.getUnlockedCount();
    const totalCount = this.getTotalCount();
    const pct = Math.round((unlockedCount / totalCount) * 100);

    const filterBtns = [
      { id: 'all', label: 'すべて' },
      ...ACHIEVEMENT_CATEGORIES,
    ]
      .map((cat) => {
        const active = this.activeCategory === cat.id;
        return `<button data-ach-cat="${cat.id}" class="ach-cat-btn px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
          active
            ? 'bg-indigo-600 text-white'
            : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
        }">${cat.label}</button>`;
      })
      .join('');

    const filtered =
      this.activeCategory === 'all'
        ? ACHIEVEMENTS
        : ACHIEVEMENTS.filter((a) => a.category === this.activeCategory);

    const cards = filtered
      .map((a) => {
        const date = this.progress.unlocked[a.id];
        const unlocked = this.isUnlocked(a.id);
        const dateLabel = date || 'デバッグ開放';
        const rewardsHtml = a.rewards
          .map(
            (r) =>
              `<span class="px-1.5 py-0.5 rounded text-[10px] ${
                unlocked
                  ? 'bg-teal-950/90 text-teal-200 border border-teal-700/70'
                  : 'bg-gray-900 text-gray-500 border border-gray-800'
              }">${this.escapeHtml(r.label)}</span>`
          )
          .join('');
        return `
          <div class="p-3 rounded-lg border flex items-start gap-3 ${
            unlocked
              ? 'bg-gray-800/80 border-amber-700/70'
              : 'bg-gray-950/70 border-gray-800/90 opacity-75'
          }">
            ${this.renderAchievementBadge(a, unlocked, 'md')}
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold ${unlocked ? 'text-amber-200' : 'text-gray-400'}">${this.escapeHtml(a.name)}</span>
                ${
                  unlocked
                    ? `<span class="text-[10px] font-mono text-emerald-300 shrink-0">達成 ${this.escapeHtml(dateLabel)}</span>`
                    : `<span class="text-[10px] font-mono text-gray-500 shrink-0">未達成</span>`
                }
              </div>
              <p class="text-[11px] text-gray-300 leading-snug">${this.escapeHtml(a.description)}</p>
              <div class="flex flex-wrap gap-1 pt-0.5">${rewardsHtml}</div>
            </div>
          </div>
        `;
      })
      .join('');

    this.bodyEl.innerHTML = `
      <div class="space-y-3">
        <div class="bg-gray-950/70 border border-gray-800 rounded-lg p-2.5 space-y-1.5">
          <div class="flex items-center justify-between text-[11px] font-mono">
            <span class="text-gray-300">実績コンプリート進捗</span>
            <span class="text-amber-300 font-bold">${unlockedCount} / ${totalCount} (${pct}%)</span>
          </div>
          <div class="w-full h-2 rounded-full bg-gray-800 overflow-hidden">
            <div class="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="flex flex-wrap gap-1">${filterBtns}</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${cards}</div>
      </div>
    `;

    this.bodyEl.querySelectorAll<HTMLButtonElement>('.ach-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-ach-cat') as AchievementCategory | 'all' | null;
        if (!cat) return;
        this.activeCategory = cat;
        this.renderAchievementsTab();
      });
    });
  }

  private getUnlockHint(achievementId?: string): string {
    if (!achievementId) return '';
    const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
    return ach ? `解放条件: ${ach.name}（${ach.description}）` : '';
  }

  private renderCosmeticsTab() {
    if (!this.bodyEl) return;
    const settings = SaveManager.getSettings();

    // 1. Hero Skins
    const skinsHtml = HERO_SKINS.map((skin) => {
      const unlocked = this.isSkinUnlocked(skin.id);
      const equipped = unlocked && settings.heroSkin === skin.id;
      const previewUrl = this.getSkinPreviewUrl(skin.id);
      return `
        <button type="button" data-equip-skin="${skin.id}" ${!unlocked ? 'disabled' : ''} class="text-left p-2.5 rounded-lg border flex items-center gap-2.5 transition ${
          equipped
            ? 'bg-amber-950/60 border-amber-400 ring-1 ring-amber-400/50 cursor-pointer'
            : unlocked
            ? 'bg-gray-800/80 hover:bg-gray-800 border-gray-700 cursor-pointer'
            : 'bg-gray-950/60 border-gray-800 opacity-55 cursor-not-allowed'
        }">
          <div class="w-14 h-14 rounded-md bg-gray-950 border border-gray-700 flex items-center justify-center shrink-0 overflow-hidden">
            <img src="${previewUrl}" alt="${skin.name}" class="w-13 h-13 object-contain ${!unlocked ? 'grayscale opacity-45' : ''}" style="image-rendering:pixelated" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs font-bold ${equipped ? 'text-amber-300' : unlocked ? 'text-gray-100' : 'text-gray-500'}">${skin.name}</span>
              ${equipped ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-600 text-gray-950 font-bold">装備中</span>' : !unlocked ? '<span class="text-[10px] text-gray-500">🔒</span>' : ''}
            </div>
            <div class="text-[10px] text-gray-400 truncate">${unlocked ? skin.subtitle : this.getUnlockHint(skin.unlockAchievementId)}</div>
          </div>
        </button>
      `;
    }).join('');

    // 2. Dungeon Color Themes (DCSS 32x32 terrain tile previews)
    const themesHtml = DUNGEON_THEMES.map((theme) => {
      const unlocked = this.isThemeUnlocked(theme.id);
      const equipped = unlocked && settings.dungeonTheme === theme.id;
      const wallImg = getThemeTileUrl(theme.id, 'wall');
      const floorImg = getThemeTileUrl(theme.id, 'floor');
      const corrImg = getThemeTileUrl(theme.id, 'corridor');
      const stairImg = getThemeTileUrl(theme.id, 'stairs');
      return `
        <button type="button" data-equip-theme="${theme.id}" ${!unlocked ? 'disabled' : ''} class="text-left p-2.5 rounded-lg border flex items-center gap-2.5 transition ${
          equipped
            ? 'bg-amber-950/60 border-amber-400 ring-1 ring-amber-400/50 cursor-pointer'
            : unlocked
            ? 'bg-gray-800/80 hover:bg-gray-800 border-gray-700 cursor-pointer'
            : 'bg-gray-950/60 border-gray-800 opacity-55 cursor-not-allowed'
        }">
          <div class="grid grid-cols-2 gap-0.5 shrink-0 p-1 rounded bg-black/80 border border-gray-700 ${!unlocked ? 'grayscale opacity-55' : ''}">
            <img src="${wallImg}" alt="wall" class="w-5 h-5 block" style="image-rendering:pixelated" />
            <img src="${floorImg}" alt="floor" class="w-5 h-5 block" style="image-rendering:pixelated" />
            <img src="${corrImg}" alt="corridor" class="w-5 h-5 block" style="image-rendering:pixelated" />
            <img src="${stairImg}" alt="stairs" class="w-5 h-5 block" style="image-rendering:pixelated" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs font-bold ${equipped ? 'text-amber-300' : unlocked ? 'text-gray-100' : 'text-gray-500'}">${theme.name}</span>
              ${equipped ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-600 text-gray-950 font-bold">適用中</span>' : !unlocked ? '<span class="text-[10px] text-gray-500">🔒</span>' : ''}
            </div>
            <div class="text-[10px] text-gray-400 truncate">${unlocked ? theme.subtitle : this.getUnlockHint(theme.unlockAchievementId)}</div>
          </div>
        </button>
      `;
    }).join('');

    // 3. Result Card Frames
    const framesHtml = CARD_FRAMES.map((frame) => {
      const unlocked = this.isFrameUnlocked(frame.id);
      const equipped = settings.cardFrame === frame.id;
      return `
        <button type="button" data-equip-frame="${frame.id}" ${!unlocked ? 'disabled' : ''} class="text-left p-2.5 rounded-lg border flex items-center gap-2.5 transition ${
          equipped
            ? 'bg-amber-950/60 border-amber-400 ring-1 ring-amber-400/50 cursor-pointer'
            : unlocked
            ? 'bg-gray-800/80 hover:bg-gray-800 border-gray-700 cursor-pointer'
            : 'bg-gray-950/60 border-gray-800 opacity-55 cursor-not-allowed'
        }">
          <div class="w-10 h-7 rounded shrink-0 flex items-center justify-center text-[9px] font-mono font-bold" style="background:${frame.bgBottom};border:2px solid ${frame.borderOuter};color:${frame.accent}">PNG</div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs font-bold ${equipped ? 'text-amber-300' : unlocked ? 'text-gray-100' : 'text-gray-500'}">${frame.name}</span>
              ${equipped ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-600 text-gray-950 font-bold">設定中</span>' : !unlocked ? '<span class="text-[10px] text-gray-500">🔒</span>' : ''}
            </div>
            <div class="text-[10px] text-gray-400 truncate">${unlocked ? frame.subtitle : this.getUnlockHint(frame.unlockAchievementId)}</div>
          </div>
        </button>
      `;
    }).join('');

    // 4. Player Titles
    const titlesHtml = PLAYER_TITLES.map((t) => {
      const unlocked = this.isTitleUnlocked(t.id);
      const equipped = (settings.playerTitle || '') === t.id;
      return `
        <button type="button" data-equip-title="${t.id}" ${!unlocked ? 'disabled' : ''} title="${unlocked ? t.name : this.getUnlockHint(t.unlockAchievementId)}" class="px-2.5 py-1.5 rounded text-xs font-semibold border transition ${
          equipped
            ? 'bg-amber-600 text-gray-950 border-amber-400 cursor-pointer'
            : unlocked
            ? 'bg-gray-800 hover:bg-gray-700 text-gray-200 border-gray-700 cursor-pointer'
            : 'bg-gray-950 text-gray-600 border-gray-800 cursor-not-allowed'
        }">
          ${unlocked ? `《${t.name}》` : `🔒 ${t.name}`}
        </button>
      `;
    }).join('');

    // 5. Secret BGM Tracks
    const bgmsHtml = SECRET_BGMS.map((b) => {
      const unlocked = this.isSecretBgmUnlocked(b.id);
      const active = settings.bgmTrack === b.id;
      return `
        <div class="p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
          active
            ? 'bg-teal-950/50 border-teal-500'
            : unlocked
            ? 'bg-gray-800/80 border-gray-700'
            : 'bg-gray-950/60 border-gray-800 opacity-55'
        }">
          <div class="min-w-0">
            <div class="text-xs font-bold ${unlocked ? 'text-teal-200' : 'text-gray-500'}">♪ ${b.name}</div>
            <div class="text-[10px] text-gray-400">${unlocked ? b.subtitle : this.getUnlockHint(b.unlockAchievementId)}</div>
          </div>
          ${
            unlocked
              ? `<button type="button" data-equip-bgm="${b.id}" class="px-2.5 py-1 rounded text-[11px] font-bold shrink-0 cursor-pointer ${
                  active
                    ? 'bg-teal-600 text-gray-950'
                    : 'bg-gray-700 hover:bg-teal-700 text-gray-100'
                }">${active ? '再生設定中' : 'この曲にする'}</button>`
              : '<span class="text-xs text-gray-500 shrink-0">🔒</span>'
          }
        </div>
      `;
    }).join('');

    this.bodyEl.innerHTML = `
      <div class="space-y-5">
        <p class="text-[11px] text-gray-400 bg-gray-950/70 border border-gray-800 rounded-lg px-3 py-2">
          すべて見た目・BGM・リザルト演出のみのコスメ要素です。ゲームの難易度・ステータス・乱数には一切影響しません。
        </p>

        <section class="space-y-2">
          <h3 class="text-xs font-bold text-amber-300 border-b border-gray-800 pb-1">勇者 (@) スキン</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${skinsHtml}</div>
        </section>

        <section class="space-y-2">
          <h3 class="text-xs font-bold text-sky-300 border-b border-gray-800 pb-1">ダンジョン配色テーマ（モダンモード）</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${themesHtml}</div>
        </section>

        <section class="space-y-2">
          <h3 class="text-xs font-bold text-violet-300 border-b border-gray-800 pb-1">リザルトカード枠（Xシェア画像）</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${framesHtml}</div>
        </section>

        <section class="space-y-2">
          <h3 class="text-xs font-bold text-emerald-300 border-b border-gray-800 pb-1">称号（リザルトカード &amp; Xシェア文）</h3>
          <div class="flex flex-wrap gap-1.5">${titlesHtml}</div>
        </section>

        <section class="space-y-2">
          <h3 class="text-xs font-bold text-teal-300 border-b border-gray-800 pb-1">隠しBGMトラック</h3>
          <div class="space-y-1.5">${bgmsHtml}</div>
        </section>

        <section class="space-y-2">
          <h3 class="text-xs font-bold text-pink-300 border-b border-gray-800 pb-1">マイBGM（好きな曲を複数登録）</h3>
          ${this.renderCustomBgmSectionHtml(settings.bgmTrack)}
        </section>
      </div>
    `;

    if (this.isCustomBgmUnlocked() && !this.customBgmLoaded) {
      this.customBgmLoaded = true;
      void CustomBgmStore.listTracks().then((tracks) => {
        this.customBgmTracks = tracks;
        if (this.activeTab === 'cosmetics' && this.modal && !this.modal.classList.contains('hidden')) {
          this.renderCosmeticsTab();
        }
      });
    }

    // Bind equip clicks
    this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-equip-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-equip-skin') as HeroSkinId;
        if (!this.isSkinUnlocked(id)) return;
        const s = SaveManager.getSettings();
        s.heroSkin = id;
        SaveManager.saveSettings(s);
        this.callbacks.onHeroSkinChange(id);
        this.renderCosmeticsTab();
      });
    });

    this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-equip-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-equip-theme') as DungeonThemeId;
        if (!this.isThemeUnlocked(id)) return;
        const s = SaveManager.getSettings();
        s.dungeonTheme = id;
        SaveManager.saveSettings(s);
        this.callbacks.onDungeonThemeChange(id);
        this.renderCosmeticsTab();
      });
    });

    this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-equip-frame]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-equip-frame') as CardFrameId;
        if (!this.isFrameUnlocked(id)) return;
        const s = SaveManager.getSettings();
        s.cardFrame = id;
        SaveManager.saveSettings(s);
        this.renderCosmeticsTab();
      });
    });

    this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-equip-title]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-equip-title') ?? '';
        if (!this.isTitleUnlocked(id)) return;
        const s = SaveManager.getSettings();
        s.playerTitle = id;
        SaveManager.saveSettings(s);
        this.renderCosmeticsTab();
      });
    });

    this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-equip-bgm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-equip-bgm') as SecretBgmId;
        if (!this.isSecretBgmUnlocked(id)) return;
        this.callbacks.onBgmTrackChange(id);
        this.renderCosmeticsTab();
      });
    });

    // Bind Custom BGM upload / mode / track controls
    const customFileInput = this.bodyEl.querySelector<HTMLInputElement>('#custom-bgm-file-input');
    const customAddBtn = this.bodyEl.querySelector<HTMLButtonElement>('#btn-custom-bgm-add');
    customAddBtn?.addEventListener('click', () => customFileInput?.click());
    customFileInput?.addEventListener('change', async () => {
      if (!customFileInput.files || customFileInput.files.length === 0) return;
      const added = await CustomBgmStore.addFiles(customFileInput.files);
      customFileInput.value = '';
      if (added.length === 0) return;
      this.customBgmTracks = await CustomBgmStore.listTracks();
      this.customBgmLoaded = true;
      this.callbacks.onCustomBgmsUpdated?.();
      this.renderCosmeticsTab();
    });

    this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-custom-bgm-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.isCustomBgmUnlocked() || this.customBgmTracks.length === 0) return;
        const mode = btn.getAttribute('data-custom-bgm-mode') as BgmTrackSetting;
        this.callbacks.onBgmTrackChange(mode);
        this.renderCosmeticsTab();
      });
    });

    this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-delete-custom-bgm]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-delete-custom-bgm');
        if (!id) return;
        await CustomBgmStore.deleteTrack(id);
        this.customBgmTracks = await CustomBgmStore.listTracks();
        const cur = SaveManager.getSettings().bgmTrack;
        if (cur === `custom:${id}` || (cur.startsWith('custom:') && this.customBgmTracks.length === 0)) {
          this.callbacks.onBgmTrackChange('auto');
        }
        this.callbacks.onCustomBgmsUpdated?.();
        this.renderCosmeticsTab();
      });
    });

    this.bodyEl.querySelector<HTMLButtonElement>('#btn-custom-bgm-clear')?.addEventListener('click', async () => {
      await CustomBgmStore.clearAll();
      this.customBgmTracks = [];
      if (SaveManager.getSettings().bgmTrack.startsWith('custom:')) {
        this.callbacks.onBgmTrackChange('auto');
      }
      this.callbacks.onCustomBgmsUpdated?.();
      this.renderCosmeticsTab();
    });
  }

  private renderAchievementBadge(a: AchievementDef, unlocked: boolean, size: 'sm' | 'md' = 'md'): string {
    const boxCls = size === 'sm' ? 'w-10 h-10' : 'w-12 h-12';
    const imgCls = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
    const tierStyles: Record<AchievementDef['tier'], string> = {
      bronze:
        'bg-gradient-to-b from-amber-950 via-stone-900 to-stone-950 border-amber-700/80 shadow-[inset_0_1px_0_rgba(251,191,36,0.28),0_0_10px_rgba(180,83,9,0.28)]',
      silver:
        'bg-gradient-to-b from-slate-700/80 via-slate-900 to-slate-950 border-slate-400/75 shadow-[inset_0_1px_0_rgba(241,245,249,0.35),0_0_10px_rgba(148,163,184,0.25)]',
      gold:
        'bg-gradient-to-b from-amber-800/75 via-amber-950 to-stone-950 border-amber-400/90 shadow-[inset_0_1px_0_rgba(254,240,138,0.45),0_0_12px_rgba(251,191,36,0.32)]',
      mythic:
        'bg-gradient-to-b from-indigo-800/80 via-violet-950 to-slate-950 border-amber-300/95 shadow-[inset_0_1px_0_rgba(254,240,138,0.55),0_0_14px_rgba(168,85,247,0.42)]',
    };
    const tierDot: Record<AchievementDef['tier'], string> = {
      bronze: 'bg-amber-600',
      silver: 'bg-slate-300',
      gold: 'bg-amber-300',
      mythic: 'bg-fuchsia-300',
    };
    const frameCls = unlocked
      ? tierStyles[a.tier]
      : 'bg-gray-950 border-gray-800/90';
    const src = `${ASSET_BASE}${a.iconSprite}`;
    return `
      <div class="relative ${boxCls} rounded-xl border-2 flex items-center justify-center shrink-0 overflow-hidden ${frameCls}">
        <img src="${src}" alt="${this.escapeHtml(a.name)}" class="${imgCls} object-contain ${
          unlocked ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]' : 'grayscale opacity-35 brightness-75'
        }" style="image-rendering:pixelated" />
        ${
          unlocked
            ? `<span class="absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${tierDot[a.tier]} opacity-90"></span>`
            : ''
        }
      </div>
    `;
  }

  private renderCustomBgmSectionHtml(activeTrack: BgmTrackSetting): string {
    const unlocked = this.isCustomBgmUnlocked();
    if (!unlocked) {
      return `
        <div class="p-3 rounded-lg border bg-gray-950/60 border-gray-800 opacity-65 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-bold text-gray-400">🎵 マイBGMプレイヤー（複数曲・シャッフル対応）</div>
            <div class="text-[10px] text-gray-500 mt-0.5">${this.escapeHtml(this.getUnlockHint(CUSTOM_BGM_UNLOCK_ACHIEVEMENT_ID))}</div>
          </div>
          <span class="text-xs text-gray-500 shrink-0">🔒</span>
        </div>
      `;
    }

    const tracks = this.customBgmTracks;
    const fmtMb = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    const isPlaylist = activeTrack === 'custom:playlist';
    const isShuffle = activeTrack === 'custom:shuffle';

    const listHtml = tracks.length === 0
      ? `<div class="text-[11px] text-gray-500 py-2 text-center">まだ曲が登録されていません。下のボタンから手持ちの音声ファイルを追加できます。</div>`
      : `<div class="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          ${tracks
            .map((t, idx) => {
              const key = `custom:${t.id}`;
              const isActive = activeTrack === key;
              return `
                <div class="px-2.5 py-1.5 rounded border flex items-center justify-between gap-2 ${
                  isActive ? 'bg-pink-950/50 border-pink-500/80' : 'bg-gray-900/80 border-gray-800'
                }">
                  <div class="min-w-0 flex-1">
                    <div class="text-xs font-semibold truncate ${isActive ? 'text-pink-200' : 'text-gray-200'}">${idx + 1}. ${this.escapeHtml(t.name)}</div>
                    <div class="text-[10px] text-gray-500 font-mono">${fmtMb(t.size)}</div>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-custom-bgm-mode="${this.escapeHtml(key)}" class="px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      isActive ? 'bg-pink-500 text-gray-950' : 'bg-gray-700 hover:bg-pink-700 text-gray-100'
                    }">${isActive ? '再生中' : 'この曲'}</button>
                    <button type="button" data-delete-custom-bgm="${this.escapeHtml(t.id)}" class="px-1.5 py-0.5 rounded text-[10px] bg-gray-800 hover:bg-red-900/80 text-gray-400 hover:text-red-200 cursor-pointer" title="削除">✕</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>`;

    return `
      <div class="p-3 rounded-lg border bg-gray-800/60 border-pink-800/50 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <input id="custom-bgm-file-input" type="file" accept="audio/*" multiple class="hidden" />
          <button id="btn-custom-bgm-add" type="button" class="px-2.5 py-1.5 rounded bg-pink-700 hover:bg-pink-600 text-white text-xs font-bold cursor-pointer">
            ＋ 曲を追加（MP3/OGG/WAV・複数可）
          </button>
          ${
            tracks.length > 0
              ? `<div class="flex flex-wrap items-center gap-1.5">
                  <button type="button" data-custom-bgm-mode="custom:playlist" class="px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                    isPlaylist ? 'bg-pink-500 text-gray-950' : 'bg-gray-700 hover:bg-pink-700 text-gray-100'
                  }">${isPlaylist ? '▶ 順次ループ中' : '順次ループ'}</button>
                  <button type="button" data-custom-bgm-mode="custom:shuffle" class="px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                    isShuffle ? 'bg-pink-500 text-gray-950' : 'bg-gray-700 hover:bg-pink-700 text-gray-100'
                  }">${isShuffle ? '🔀 シャッフル中' : 'シャッフル'}</button>
                  <button id="btn-custom-bgm-clear" type="button" class="px-2 py-1 rounded text-[11px] bg-gray-900 hover:bg-red-950 text-gray-400 hover:text-red-300 border border-gray-700 cursor-pointer">全削除</button>
                </div>`
              : ''
          }
        </div>
        ${listHtml}
        <p class="text-[10px] text-gray-400">※ 登録した曲はあなたのブラウザ内（IndexedDB）にのみ保存され、外部サーバーやGitHubには一切送信されません。サイドバーの「BGM曲」からも切り替えできます。</p>
      </div>
    `;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
