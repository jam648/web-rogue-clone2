/**
 * wasmLoader.ts
 * Loads WebAssembly module, binds Asyncify input loop, screen buffer memory views,
 * save metadata extraction, and restart logic.
 */

import { InputQueue } from './inputQueue';
import { RogueCellData } from '../renderer/asciiRenderer';
import { GameLanguage, SaveManager, SaveMeta } from '../storage/saveManager';
import type { PackItem } from '../ui/inventoryPanel';

export const WASM_INPUT_NONE = 0;
export const WASM_INPUT_COMMAND = 1;
export const WASM_INPUT_DIRECTION = 2;
export const WASM_INPUT_PACK = 3;
export const WASM_INPUT_HAND = 4;
export const WASM_INPUT_YESNO = 5;
export const WASM_INPUT_MORE = 6;
export const WASM_INPUT_TEXT = 7;
export const WASM_INPUT_OTHER = 8;

export interface IdentifiedSnapshot {
  s: number[];
  p: number[];
  w: number[];
  r: number[];
  wp: number[];
  ar: number[];
  am: number;
  hl: number;
  st: number;
}

export interface RevealedPackItem {
  c: string;
  t: number;
  wasId: number;
  cursed: number;
  orig: string;
  real: string;
}

export interface EmscriptenModule {
  _wasm_start_game: (restore: number, namePtr: number) => number;
  _wasm_get_screen_buffer: () => number;
  _wasm_save_current_game: () => number;
  _wasm_get_pack_json: (outPtr: number, outSize: number) => number;
  _wasm_is_waiting_command: () => number;
  _wasm_get_input_state: () => number;
  _wasm_get_pack_mask: () => number;
  _wasm_get_getch_seq: () => number;
  _wasm_get_identified_json: (outPtr: number, outSize: number) => number;
  _wasm_get_revealed_pack_json: (outPtr: number, outSize: number) => number;
  HEAPU8: Uint8Array;
  UTF8ToString: (ptr: number) => string;
  FS: {
    writeFile: (path: string, data: Uint8Array) => void;
    readFile: (path: string) => Uint8Array;
    unlink: (path: string) => void;
    analyzePath: (path: string) => { exists: boolean };
  };
  stringToUTF8: (str: string, outPtr: number, maxBytesToWrite: number) => void;
  _malloc: (size: number) => number;
  _free: (ptr: number) => void;
}

declare function createRogueModule(options?: any): Promise<EmscriptenModule>;
declare const __ROGUE_BUILD_ID__: string;

export class WasmLoader {
  private module: EmscriptenModule | null = null;
  private inputQueue: InputQueue;
  private onRenderCallback: ((cells: RogueCellData[][]) => void) | null = null;
  private onGameOverCallback: ((score: number, level: number, maxLevel: number, gold: number, reason: string) => void) | null = null;
  private currentName = 'RODNEY';
  private latestStatusMeta: Partial<SaveMeta> = {};
  private gameStarted = false;
  private gameOver = false;
  private onFatalExitCallback: (() => void) | null = null;
  private language: GameLanguage = 'ja';

  constructor(inputQueue: InputQueue, language: GameLanguage = 'ja') {
    this.inputQueue = inputQueue;
    this.language = language;
  }

  public getLanguage(): GameLanguage {
    return this.language;
  }

  public setOnRender(cb: (cells: RogueCellData[][]) => void) {
    this.onRenderCallback = cb;
  }

  public setOnGameOver(cb: (score: number, level: number, maxLevel: number, gold: number, reason: string) => void) {
    this.onGameOverCallback = cb;
  }

  public getCurrentName(): string {
    return this.currentName;
  }

  /** Called if the Wasm program exits without a game-over (e.g. corrupt save). */
  public setOnFatalExit(cb: () => void) {
    this.onFatalExitCallback = cb;
  }

  public async initialize(): Promise<void> {
    const baseUrl = import.meta.env.BASE_URL || './';
    const cleanBase = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
    const jsFile = this.language === 'en' ? 'rogue_en.js' : 'rogue.js';

    return new Promise((resolve, reject) => {
      if (!(window as any).createRogueModule) {
        const v = typeof __ROGUE_BUILD_ID__ !== 'undefined' ? `?v=${__ROGUE_BUILD_ID__}` : '';
        const script = document.createElement('script');
        script.src = cleanBase + jsFile + v;
        script.onload = async () => {
          try {
            await this.initModule();
            resolve();
          } catch (e) {
            reject(e);
          }
        };
        script.onerror = (err) => reject(err);
        document.body.appendChild(script);
      } else {
        this.initModule().then(resolve).catch(reject);
      }
    });
  }

  public async initModule() {
    const baseUrl = import.meta.env.BASE_URL || './';
    const cleanBase = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';

    const wasmFile = this.language === 'en' ? 'rogue_en.wasm' : 'rogue.wasm';
    const modConfig = {
      locateFile: (path: string) => {
        if (path.endsWith('.wasm')) {
          const v = typeof __ROGUE_BUILD_ID__ !== 'undefined' ? `?v=${__ROGUE_BUILD_ID__}` : '';
          return cleanBase + wasmFile + v;
        }
        return path;
      },
      onAsyncGetch: async () => {
        return await this.inputQueue.getNextKey();
      },
      onRefresh: () => {
        this.readAndDispatchScreenBuffer();
      },
      onAutoSave: () => {
        this.syncSaveToStorage();
      },
      onGameOver: (score: number, level: number, maxLevel: number, gold: number, reason: string) => {
        this.gameOver = true;
        SaveManager.deleteSave();
        SaveManager.addScore({
          score,
          level,
          maxLevel,
          gold,
          reason,
          date: new Date().toLocaleDateString('ja-JP'),
          name: this.currentName,
        });
        if (this.onGameOverCallback) {
          this.onGameOverCallback(score, level, maxLevel, gold, reason);
        }
      },
    };

    this.module = await createRogueModule(modConfig);
  }

  public readAndDispatchScreenBuffer(): RogueCellData[][] {
    if (!this.module) return [];
    const ptr = this.module._wasm_get_screen_buffer();
    const buffer = this.module.HEAPU8.buffer;
    const view = new DataView(buffer, ptr, 24 * 80 * 4);

    const cells: RogueCellData[][] = [];
    for (let r = 0; r < 24; r++) {
      const row: RogueCellData[] = [];
      for (let c = 0; c < 80; c++) {
        const offset = (r * 80 + c) * 4;
        const ch = view.getUint16(offset, true);
        const color = view.getUint8(offset + 2);
        const attr = view.getUint8(offset + 3);
        row.push({ ch, color, attr });
      }
      cells.push(row);
    }

    this.parseStatusMeta(cells[23]);

    if (this.onRenderCallback) {
      this.onRenderCallback(cells);
    }
    return cells;
  }

  private parseStatusMeta(row: RogueCellData[] | undefined) {
    if (!row) return;
    let str = '';
    for (let c = 0; c < row.length; c++) {
      const code = row[c]?.ch ?? 0;
      if (code === 0xffff) continue;
      str += code === 0 ? ' ' : String.fromCharCode(code);
    }

    const levelMatch = str.match(/(?:階|Level):\s*(\d+)/);
    const goldMatch = str.match(/(?:金塊|Gold):\s*(\d+)/);
    const hpMatch = str.match(/(?:体力|Hp):\s*(\d+\(\d+\))/);

    if (levelMatch) this.latestStatusMeta.level = parseInt(levelMatch[1], 10);
    if (goldMatch) this.latestStatusMeta.gold = parseInt(goldMatch[1], 10);
    if (hpMatch) this.latestStatusMeta.hp = hpMatch[1];
  }

  /** Returns false when a restore was requested but the save is unusable. */
  public startGame(restore: boolean, playerName: string): boolean {
    if (!this.module) return false;

    if (restore) {
      const savedBytes = SaveManager.loadGame();
      // A real save is ~14KB of dungeon/pack state. Anything tiny or
      // undecodable would soft-lock the game on a blank screen.
      if (!savedBytes || savedBytes.length < 4096) {
        return false;
      }
      this.module.FS.writeFile('/rogue.save', savedBytes);
      SaveManager.deleteSave();
    }

    // login_name in C is char[30]; truncate by code point so a long
    // Japanese name is not cut in the middle of a UTF-8 sequence.
    let safeName = playerName || 'RODNEY';
    while (new TextEncoder().encode(safeName).length > 28) {
      safeName = [...safeName].slice(0, -1).join('');
    }
    this.currentName = safeName || 'RODNEY';
    this.latestStatusMeta = {};
    this.gameStarted = true;
    this.gameOver = false;

    const nameBytes = new TextEncoder().encode(this.currentName + '\0');
    const namePtr = this.module._malloc(nameBytes.length);
    this.module.HEAPU8.set(nameBytes, namePtr);

    setTimeout(() => {
      try {
        this.module!._wasm_start_game(restore ? 1 : 0, namePtr);
      } catch (err) {
        // exit() during startup (corrupt save) throws ExitStatus here.
        // A normal game-over exit happens later, after onGameOver.
        if (!this.gameOver) {
          console.error('Wasm program exited during startup:', err);
          this.gameStarted = false;
          SaveManager.deleteSave();
          this.onFatalExitCallback?.();
        }
      } finally {
        // The name is copied into login_name before the first getch.
        this.module?._free(namePtr);
      }
    }, 10);
    return true;
  }

  public async restartGame(playerName?: string) {
    const name = playerName || this.currentName;
    this.gameStarted = false;
    this.gameOver = false;
    await this.initModule();
    this.startGame(false, name);
  }

  public saveCurrentGame() {
    // Never save before a game starts (bogus level-0 save on reload) or
    // after it ends (would resurrect a dead/quit run on the next load).
    if (!this.module || !this.gameStarted || this.gameOver) return;
    try {
      if (this.module._wasm_save_current_game()) {
        this.syncSaveToStorage();
      }
    } catch (e) {
      console.warn('Auto save current game error:', e);
    }
  }

  public syncSaveToStorage() {
    if (!this.module || !this.gameStarted || this.gameOver) return;
    try {
      if (this.module.FS.analyzePath('/rogue.save').exists) {
        const data = this.module.FS.readFile('/rogue.save');
        const now = new Date();
        const savedAt = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(
          now.getDate()
        ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        const meta: SaveMeta = {
          name: this.currentName,
          level: this.latestStatusMeta.level,
          gold: this.latestStatusMeta.gold,
          hp: this.latestStatusMeta.hp,
          savedAt,
        };
        SaveManager.saveGame(data, meta);
      }
    } catch (e) {
      console.warn('Auto-save sync skipped:', e);
    }
  }

  /** Read-only snapshot of rogue.pack from Wasm for the modern inventory panel. */
  public getPackItems(): PackItem[] {
    if (!this.module || !this.gameStarted || this.gameOver) return [];
    const bufSize = 8192;
    const ptr = this.module._malloc(bufSize);
    if (!ptr) return [];
    try {
      this.module._wasm_get_pack_json(ptr, bufSize);
      const jsonStr = this.module.UTF8ToString(ptr);
      const parsed = JSON.parse(jsonStr);
      return Array.isArray(parsed) ? (parsed as PackItem[]) : [];
    } catch (e) {
      console.warn('Failed to read pack items from Wasm:', e);
      return [];
    } finally {
      this.module._free(ptr);
    }
  }

  /** True only when C play_level() is idle at the top-level command prompt. */
  public isWaitingCommand(): boolean {
    if (!this.module || !this.gameStarted || this.gameOver) return false;
    try {
      return this.module._wasm_is_waiting_command() !== 0;
    } catch {
      return false;
    }
  }

  public getInputState(): number {
    if (!this.module || !this.gameStarted || this.gameOver) return WASM_INPUT_NONE;
    try {
      return this.module._wasm_get_input_state();
    } catch {
      return WASM_INPUT_NONE;
    }
  }

  public getPackMask(): number {
    if (!this.module || !this.gameStarted || this.gameOver) return 0;
    try {
      return this.module._wasm_get_pack_mask();
    } catch {
      return 0;
    }
  }

  public getGetchSeq(): number {
    if (!this.module || !this.gameStarted || this.gameOver) return 0;
    try {
      return this.module._wasm_get_getch_seq();
    } catch {
      return 0;
    }
  }

  public getIdentifiedSnapshot(): IdentifiedSnapshot {
    const empty: IdentifiedSnapshot = { s: [], p: [], w: [], r: [], wp: [], ar: [], am: 0, hl: 0, st: 0 };
    if (!this.module || !this.gameStarted || this.gameOver) return empty;
    const bufSize = 1024;
    const ptr = this.module._malloc(bufSize);
    if (!ptr) return empty;
    try {
      this.module._wasm_get_identified_json(ptr, bufSize);
      const jsonStr = this.module.UTF8ToString(ptr);
      const parsed = JSON.parse(jsonStr);
      return {
        s: Array.isArray(parsed.s) ? parsed.s : [],
        p: Array.isArray(parsed.p) ? parsed.p : [],
        w: Array.isArray(parsed.w) ? parsed.w : [],
        r: Array.isArray(parsed.r) ? parsed.r : [],
        wp: Array.isArray(parsed.wp) ? parsed.wp : [],
        ar: Array.isArray(parsed.ar) ? parsed.ar : [],
        am: parsed.am ? 1 : 0,
        hl: parsed.hl ? 1 : 0,
        st: typeof parsed.st === 'number' ? parsed.st : 0,
      };
    } catch {
      return empty;
    } finally {
      this.module._free(ptr);
    }
  }

  /** NetHack-style post-death pack reveal (only populated after gameOver). */
  public getRevealedPackItems(): RevealedPackItem[] {
    if (!this.module || !this.gameOver) return [];
    const bufSize = 16384;
    const ptr = this.module._malloc(bufSize);
    if (!ptr) return [];
    try {
      this.module._wasm_get_revealed_pack_json(ptr, bufSize);
      const jsonStr = this.module.UTF8ToString(ptr);
      const parsed = JSON.parse(jsonStr);
      return Array.isArray(parsed) ? (parsed as RevealedPackItem[]) : [];
    } catch {
      return [];
    } finally {
      this.module._free(ptr);
    }
  }

}
