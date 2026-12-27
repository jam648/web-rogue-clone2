/**
 * statusHud.ts
 * Parses Rogue Clone II Row-23 status line (Japanese & English) and renders a compact modern HUD bar
 * (Floor, HP bar with danger colors, Gold, Strength, AC, Level/XP, Hunger/Status badges)
 * without altering any underlying C gameplay or original status text.
 */

import type { GameLanguage } from '../storage/saveManager';

export interface ParsedStatus {
  floor: number;
  gold: number;
  hp: number;
  maxHp: number;
  str: number;
  maxStr: number;
  ac: number;
  level: number;
  exp: number;
  condition: string; // e.g. 空腹, 飢え, 気絶, Hungry, Weak, Faint
}

export function parseStatusRow(rowText: string): ParsedStatus | null {
  if (!rowText) return null;
  const floorM = rowText.match(/(?:階|Level):\s*(\d+)/);
  const goldM = rowText.match(/(?:金塊|Gold):\s*(\d+)/);
  const hpM = rowText.match(/(?:体力|Hp):\s*(\d+)\((\d+)\)/);
  const strM = rowText.match(/(?:強さ|Str):\s*(\d+)\((\d+)\)/);
  const acM = rowText.match(/(?:守備|Arm):\s*(-?\d+)/);
  const expM = rowText.match(/(?:経験|Exp):\s*(\d+)\/(\d+)/);

  if (!floorM || !hpM) return null;

  let condition = '';
  if (expM && expM.index !== undefined) {
    condition = rowText.slice(expM.index + expM[0].length).trim();
  }

  return {
    floor: parseInt(floorM[1], 10),
    gold: goldM ? parseInt(goldM[1], 10) : 0,
    hp: parseInt(hpM[1], 10),
    maxHp: parseInt(hpM[2], 10),
    str: strM ? parseInt(strM[1], 10) : 16,
    maxStr: strM ? parseInt(strM[2], 10) : 16,
    ac: acM ? parseInt(acM[1], 10) : 0,
    level: expM ? parseInt(expM[1], 10) : 1,
    exp: expM ? parseInt(expM[2], 10) : 0,
    condition,
  };
}

export class StatusHud {
  private barEl: HTMLElement | null;
  private floorEl: HTMLElement | null;
  private hpTextEl: HTMLElement | null;
  private hpFillEl: HTMLElement | null;
  private goldEl: HTMLElement | null;
  private strEl: HTMLElement | null;
  private acEl: HTMLElement | null;
  private lvEl: HTMLElement | null;
  private condEl: HTMLElement | null;
  private language: GameLanguage;

  constructor(language: GameLanguage = 'ja') {
    this.language = language;
    this.barEl = document.getElementById('modern-status-hud');
    this.floorEl = document.getElementById('hud-floor');
    this.hpTextEl = document.getElementById('hud-hp-text');
    this.hpFillEl = document.getElementById('hud-hp-fill');
    this.goldEl = document.getElementById('hud-gold');
    this.strEl = document.getElementById('hud-str');
    this.acEl = document.getElementById('hud-ac');
    this.lvEl = document.getElementById('hud-lv');
    this.condEl = document.getElementById('hud-condition');
  }

  public clear() {
    this.barEl?.classList.add('hidden');
  }

  public update(status: ParsedStatus | null, statusFlags = 0) {
    if (!this.barEl) return;
    if (!status) return;

    this.barEl.classList.remove('hidden');

    if (this.floorEl) this.floorEl.textContent = `B${status.floor}F`;
    if (this.hpTextEl) this.hpTextEl.textContent = `${status.hp}/${status.maxHp}`;

    if (this.hpFillEl) {
      const pct = status.maxHp > 0 ? Math.max(0, Math.min(100, Math.round((status.hp / status.maxHp) * 100))) : 0;
      this.hpFillEl.style.width = `${pct}%`;
      this.hpFillEl.classList.remove('bg-emerald-500', 'bg-amber-400', 'bg-red-500', 'animate-pulse');
      if (pct <= 30) {
        this.hpFillEl.classList.add('bg-red-500', 'animate-pulse');
      } else if (pct <= 60) {
        this.hpFillEl.classList.add('bg-amber-400');
      } else {
        this.hpFillEl.classList.add('bg-emerald-500');
      }
    }

    if (this.goldEl) this.goldEl.textContent = status.gold.toLocaleString();
    if (this.strEl) this.strEl.textContent = `${status.str}/${status.maxStr}`;
    if (this.acEl) this.acEl.textContent = String(status.ac);
    if (this.lvEl) this.lvEl.textContent = `Lv.${status.level} (${status.exp})`;

    if (this.condEl) {
      const badges: string[] = [];
      const addBadge = (label: string, cls: string) => {
        badges.push(`<span class="px-1.5 py-0.5 rounded border text-[10px] font-bold ${cls}">${label}</span>`);
      };

      const en = this.language === 'en';
      if (status.condition) {
        const isCritical =
          status.condition.includes('瀕死') ||
          status.condition.includes('飢') ||
          /weak|faint/i.test(status.condition);
        addBadge(
          status.condition,
          isCritical
            ? 'bg-red-950 text-red-200 border-red-600 animate-pulse'
            : 'bg-amber-950 text-amber-200 border-amber-600'
        );
      }
      if (statusFlags & 1) addBadge(en ? 'Blind' : '盲目', 'bg-slate-900 text-slate-200 border-slate-500 animate-pulse');
      if (statusFlags & 2) addBadge(en ? 'Confused' : '混乱', 'bg-fuchsia-950 text-fuchsia-200 border-fuchsia-500 animate-pulse');
      if (statusFlags & 4) addBadge(en ? 'Hallucinating' : '幻覚', 'bg-pink-950 text-pink-200 border-pink-500 animate-pulse');
      if (statusFlags & 8) addBadge(en ? 'Levitating' : '浮遊', 'bg-cyan-950 text-cyan-200 border-cyan-500');
      if (statusFlags & 16) addBadge(en ? 'Hasted' : '加速', 'bg-emerald-950 text-emerald-200 border-emerald-500');
      if (statusFlags & 32) addBadge(en ? 'Held' : '拘束', 'bg-red-950 text-red-200 border-red-500 animate-pulse');
      if (statusFlags & 64) addBadge(en ? 'Trapped' : '罠拘束', 'bg-orange-950 text-orange-200 border-orange-500 animate-pulse');

      if (badges.length > 0) {
        this.condEl.innerHTML = badges.join('');
        this.condEl.classList.remove('hidden');
      } else {
        this.condEl.innerHTML = '';
        this.condEl.classList.add('hidden');
      }
    }
  }
}
