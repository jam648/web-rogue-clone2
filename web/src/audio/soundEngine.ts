/**
 * soundEngine.ts
 * Hybrid Audio Engine for Rogue Clone II Web Edition:
 * 1) Curated Kenney CC0 recorded/foley SFX in `public/audio/sfx/*.ogg`
 *    (footsteps, weapon hits, damage, door creaks, equipment clinks, scroll/potion/drop/pickup/discover)
 * 2) Curated PeriTune CC-BY 4.0 orchestral & Touhou-inspired BGM in `public/audio/bgm/bgm_1..8.mp3`
 *    (lazy-loaded on demand per floor/track) with built-in 16-bit fantasy synth fallback.
 * 100% CC0 / CC-BY 4.0 / original procedural audio — safe for public GitHub distribution.
 */

import type { BgmTrackSetting } from '../storage/saveManager';
import { CustomBgmStore, CustomBgmTrackMeta } from '../storage/customBgmStore';

export type SfxKind =
  | 'step'
  | 'hit'
  | 'miss'
  | 'hurt'
  | 'kill'
  | 'gold'
  | 'pickup'
  | 'drop'
  | 'eat'
  | 'quaff'
  | 'read'
  | 'zap'
  | 'equip'
  | 'unequip'
  | 'throw'
  | 'door'
  | 'discover'
  | 'trap'
  | 'teleport'
  | 'heal'
  | 'ailment'
  | 'curse'
  | 'hungry'
  | 'amulet'
  | 'use'
  | 'stairs'
  | 'levelUp'
  | 'gameOver'
  | 'victory'
  | 'achievement'
  | 'uiClick';

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
const SFX_ROOT = `${BASE}audio/sfx`;
const BGM_ROOT = `${BASE}audio/bgm`;
// Recorded MP3 / user audio files are mastered much louder than Web Audio SE; attenuate via Web Audio GainNode (works on iOS Safari too).
const MP3_BGM_GAIN_SCALE = 0.14;

const BGM_FILES: Record<BgmTrackId, string> = {
  '1': `${BGM_ROOT}/bgm_1.mp3`,
  '2': `${BGM_ROOT}/bgm_2.mp3`,
  '3': `${BGM_ROOT}/bgm_3.mp3`,
  '4': `${BGM_ROOT}/bgm_4.mp3`,
  '5': `${BGM_ROOT}/bgm_5.mp3`,
  '6': `${BGM_ROOT}/bgm_6.mp3`,
  '7': `${BGM_ROOT}/bgm_7.mp3`,
  '8': `${BGM_ROOT}/bgm_8.mp3`,
};

const KENNEY_SFX_FILES: Record<string, string> = {
  step: `${SFX_ROOT}/step.ogg`,
  stepAlt: `${SFX_ROOT}/step_alt.ogg`,
  door: `${SFX_ROOT}/door.ogg`,
  equip: `${SFX_ROOT}/equip.ogg`,
  cloth: `${SFX_ROOT}/cloth.ogg`,
  hit: `${SFX_ROOT}/hit.ogg`,
  hurt: `${SFX_ROOT}/hurt.ogg`,
  softImpact: `${SFX_ROOT}/soft_impact.ogg`,
  trapSnap: `${SFX_ROOT}/trap_snap.ogg`,
  dropLiquid: `${SFX_ROOT}/drop_liquid.ogg`,
  dropItem: `${SFX_ROOT}/drop_item.ogg`,
  pickup: `${SFX_ROOT}/pickup.ogg`,
  coinPing: `${SFX_ROOT}/coin_ping.ogg`,
  discover: `${SFX_ROOT}/discover.ogg`,
  scroll: `${SFX_ROOT}/scroll.ogg`,
  throwZip: `${SFX_ROOT}/throw.ogg`,
  uiClick: `${SFX_ROOT}/ui_click.ogg`,
};

interface ChordStep {
  harp: number[];
  pad: number[];
  bass: number;
  chime?: number;
}

export type BgmTrackId = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8';

export interface BgmTrackDef {
  id: BgmTrackId;
  name: string;
  floorLabel: string;
  tempoMs: number;
  arpPattern: number[];
  padVol: number;
  harpVol: number;
  chords: ChordStep[];
}

export const BGM_TRACKS: BgmTrackDef[] = [
  {
    id: '1',
    name: '浅層「静かな入口」',
    floorLabel: 'B1〜4F',
    tempoMs: 390,
    arpPattern: [0, 1, 2, 3, 2, -1, 1, -1],
    padVol: 0.021,
    harpVol: 0.036,
    chords: [
      { harp: [62, 65, 69, 74], pad: [50, 57, 62], bass: 38 },
      { harp: [62, 65, 70, 74], pad: [46, 53, 58], bass: 34 },
      { harp: [58, 62, 67, 70], pad: [43, 50, 55], bass: 43 },
      { harp: [61, 64, 69, 73], pad: [45, 52, 57], bass: 45 },
    ],
  },
  {
    id: '2',
    name: '中層「石廊下の影」',
    floorLabel: 'B5〜9F',
    tempoMs: 350,
    arpPattern: [0, 2, 1, 3, 2, 0, -1, 3],
    padVol: 0.023,
    harpVol: 0.035,
    chords: [
      { harp: [57, 60, 64, 69], pad: [45, 52, 57], bass: 33, chime: 76 },
      { harp: [58, 62, 65, 70], pad: [46, 53, 58], bass: 34 },
      { harp: [55, 59, 62, 67], pad: [43, 50, 55], bass: 31, chime: 74 },
      { harp: [56, 59, 64, 68], pad: [44, 52, 56], bass: 40 },
    ],
  },
  {
    id: '3',
    name: '深層「迷宮の深淵」',
    floorLabel: 'B10〜14F',
    tempoMs: 335,
    arpPattern: [0, 1, 3, 2, 1, -1, 3, 2],
    padVol: 0.025,
    harpVol: 0.034,
    chords: [
      { harp: [60, 63, 67, 74], pad: [48, 51, 55], bass: 36, chime: 79 },
      { harp: [56, 60, 63, 70], pad: [44, 51, 56], bass: 32 },
      { harp: [54, 57, 60, 66], pad: [42, 48, 54], bass: 30, chime: 78 },
      { harp: [55, 59, 62, 67], pad: [43, 47, 55], bass: 31 },
    ],
  },
  {
    id: '4',
    name: '最深部「竜の巣」',
    floorLabel: 'B15〜19F',
    tempoMs: 290,
    arpPattern: [0, 3, 1, 2, 3, 1, 2, 0],
    padVol: 0.026,
    harpVol: 0.038,
    chords: [
      { harp: [64, 67, 71, 76], pad: [52, 55, 59], bass: 40, chime: 83 },
      { harp: [60, 64, 67, 72], pad: [48, 52, 55], bass: 36 },
      { harp: [61, 64, 67, 70], pad: [49, 52, 55], bass: 37, chime: 82 },
      { harp: [63, 66, 71, 75], pad: [51, 54, 59], bass: 35 },
    ],
  },
  {
    id: '5',
    name: '決戦・帰還「運命の帰還」',
    floorLabel: 'B20F〜 / 魔除け',
    tempoMs: 270,
    arpPattern: [0, 1, 2, 3, 2, 3, 1, 2],
    padVol: 0.026,
    harpVol: 0.04,
    chords: [
      { harp: [62, 65, 69, 74], pad: [50, 57, 62], bass: 38, chime: 81 },
      { harp: [60, 64, 67, 72], pad: [48, 55, 60], bass: 36 },
      { harp: [62, 65, 70, 74], pad: [46, 53, 58], bass: 34, chime: 77 },
      { harp: [64, 69, 73, 76], pad: [45, 52, 57], bass: 33, chime: 81 },
    ],
  },
  {
    id: '6',
    name: '隠し「星屑の聖域」',
    floorLabel: '実績解放',
    tempoMs: 360,
    arpPattern: [0, 2, 3, 1, 2, 3, -1, 1],
    padVol: 0.022,
    harpVol: 0.036,
    chords: [
      { harp: [64, 68, 71, 76], pad: [52, 56, 59], bass: 40, chime: 88 },
      { harp: [61, 64, 68, 73], pad: [49, 52, 56], bass: 37, chime: 85 },
      { harp: [64, 69, 73, 76], pad: [45, 52, 57], bass: 33, chime: 83 },
      { harp: [63, 66, 71, 75], pad: [47, 54, 59], bass: 35, chime: 83 },
    ],
  },
  {
    id: '7',
    name: '隠し「古王の凱旋」',
    floorLabel: '実績解放',
    tempoMs: 265,
    arpPattern: [0, 1, 2, 3, 3, 2, 1, 2],
    padVol: 0.025,
    harpVol: 0.042,
    chords: [
      { harp: [62, 66, 69, 74], pad: [50, 57, 62], bass: 38, chime: 86 },
      { harp: [64, 69, 73, 76], pad: [45, 52, 57], bass: 33, chime: 85 },
      { harp: [62, 66, 71, 74], pad: [47, 54, 59], bass: 35, chime: 83 },
      { harp: [62, 67, 71, 74], pad: [43, 50, 55], bass: 31, chime: 86 },
    ],
  },
  {
    id: '8',
    name: '隠し「紅蓮の舞踏」',
    floorLabel: '実績解放',
    tempoMs: 230,
    arpPattern: [0, 1, 2, 3, 2, 1, 3, 2],
    padVol: 0.024,
    harpVol: 0.038,
    chords: [
      { harp: [60, 64, 67, 72], pad: [48, 52, 55], bass: 36, chime: 79 },
      { harp: [57, 60, 64, 69], pad: [45, 48, 52], bass: 33 },
      { harp: [60, 65, 69, 72], pad: [41, 48, 53], bass: 29, chime: 77 },
      { harp: [59, 62, 67, 71], pad: [43, 47, 50], bass: 31 },
    ],
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private seDryBus: GainNode | null = null;
  private seWetBus: GainNode | null = null;
  private bgmDryBus: GainNode | null = null;
  private bgmWetBus: GainNode | null = null;
  private mp3BgmGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private sfxBuffers = new Map<string, AudioBuffer>();
  private sfxLoadingStarted = false;
  private stepParity = 0;

  private seEnabled = false;
  private bgmEnabled = false;
  private seVolume = 0.8;
  private bgmVolume = 0.4;
  private bgmTrackSetting: BgmTrackSetting = 'auto';
  private bgmTimer: number | null = null;
  private bgmTick = 0;
  private currentFloor = 1;
  private hasAmulet = false;
  private activeTrackId: BgmTrackId = '1';
  private inGame = false;
  private unlocked = false;
  private pageHidden = false;

  // Lazy-loaded PeriTune CC-BY 4.0 MP3 BGM via Web Audio AudioBufferSourceNode (respects volume on iOS Safari)
  private bgmBufferCache = new Map<BgmTrackId, AudioBuffer>();
  private bgmBufferLoading = new Map<BgmTrackId, Promise<AudioBuffer | null>>();
  private failedBgmTracks = new Set<BgmTrackId>();
  private currentBgmSource: AudioBufferSourceNode | null = null;
  private currentBgmTrackId: BgmTrackId | null = null;
  private bgmSessionId = 0;

  // User-uploaded custom BGM playback (stored locally in IndexedDB)
  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioUrl: string | null = null;
  private customMediaSource: MediaElementAudioSourceNode | null = null;
  private customPlaylist: CustomBgmTrackMeta[] = [];
  private customPlaylistIdx = 0;
  private customSessionId = 0;

  constructor() {
    const unlock = () => this.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    const handleHide = () => {
      this.pageHidden = true;
      this.stopBgmLoop();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    };
    const handleVisibility = () => {
      if (document.hidden) {
        handleHide();
      } else {
        this.pageHidden = false;
        if (this.inGame && this.bgmEnabled) {
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx
              .resume()
              .then(() => {
                if (!this.pageHidden && this.inGame && this.bgmEnabled) {
                  this.startBgmLoop();
                }
              })
              .catch(() => {});
          } else {
            this.startBgmLoop();
          }
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleHide);
    window.addEventListener('beforeunload', handleHide);
  }

  private createReverbImpulse(ctx: AudioContext, seconds = 1.6, decay = 2.6): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    return impulse;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.18 * white) / 1.18;
      data[i] = last * 2.2;
    }
    return buffer;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;

      const warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.value = 3100;
      warmthFilter.Q.value = 0.5;

      const master = ctx.createGain();
      master.gain.value = 0.85;

      const dry = ctx.createGain();
      dry.gain.value = 0.88;

      const convolver = ctx.createConvolver();
      convolver.buffer = this.createReverbImpulse(ctx, 1.5, 2.8);

      const wet = ctx.createGain();
      wet.gain.value = 0.3;

      const seDry = ctx.createGain();
      seDry.gain.value = this.seVolume;
      const seWet = ctx.createGain();
      seWet.gain.value = this.seVolume;

      const bgmDry = ctx.createGain();
      bgmDry.gain.value = this.bgmVolume;
      const bgmWet = ctx.createGain();
      bgmWet.gain.value = this.bgmVolume;

      // Dedicated MP3 BGM gain node routed directly to master (clean full-range stereo + iOS volume control)
      const mp3BgmGain = ctx.createGain();
      mp3BgmGain.gain.value = MP3_BGM_GAIN_SCALE * this.bgmVolume;
      mp3BgmGain.connect(master);

      seDry.connect(dry);
      bgmDry.connect(dry);
      seWet.connect(wet);
      bgmWet.connect(wet);

      dry.connect(warmthFilter);
      wet.connect(convolver);
      convolver.connect(warmthFilter);
      warmthFilter.connect(compressor);
      compressor.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.seDryBus = seDry;
      this.seWetBus = seWet;
      this.bgmDryBus = bgmDry;
      this.bgmWetBus = bgmWet;
      this.mp3BgmGain = mp3BgmGain;
      this.noiseBuffer = this.createNoiseBuffer(ctx);
      this.preloadKenneySfx(ctx);
      return ctx;
    } catch {
      return null;
    }
  }

  private preloadKenneySfx(ctx: AudioContext) {
    if (this.sfxLoadingStarted) return;
    this.sfxLoadingStarted = true;
    for (const [key, url] of Object.entries(KENNEY_SFX_FILES)) {
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
        .then((buf) => {
          if (buf) this.sfxBuffers.set(key, buf);
        })
        .catch(() => {
          // Gracefully fall back to built-in synth if decoding fails on a platform
        });
    }
  }

  private playSample(
    key: string,
    volume = 0.45,
    rateMin = 0.96,
    rateMax = 1.04,
    delaySec = 0,
    wetSend = 0.18
  ): boolean {
    const ctx = this.ctx;
    const buf = this.sfxBuffers.get(key);
    if (!ctx || !buf || !this.seDryBus || !this.seWetBus) return false;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const rate = rateMin === rateMax ? rateMin : rateMin + Math.random() * (rateMax - rateMin);
    src.playbackRate.value = rate;

    const gain = ctx.createGain();
    gain.gain.value = volume;

    src.connect(gain);
    gain.connect(this.seDryBus);

    if (wetSend > 0) {
      const wet = ctx.createGain();
      wet.gain.value = wetSend;
      gain.connect(wet);
      wet.connect(this.seWetBus);
    }

    src.start(ctx.currentTime + delaySec);
    return true;
  }

  private loadBgmBuffer(trackId: BgmTrackId): Promise<AudioBuffer | null> {
    if (this.failedBgmTracks.has(trackId)) return Promise.resolve(null);
    const cached = this.bgmBufferCache.get(trackId);
    if (cached) return Promise.resolve(cached);
    const inflight = this.bgmBufferLoading.get(trackId);
    if (inflight) return inflight;

    const ctx = this.ensureContext();
    const url = BGM_FILES[trackId];
    if (!ctx || !url) return Promise.resolve(null);

    const p = fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
      .then((buf) => {
        this.bgmBufferLoading.delete(trackId);
        if (buf) {
          this.bgmBufferCache.set(trackId, buf);
          return buf;
        }
        this.failedBgmTracks.add(trackId);
        return null;
      })
      .catch(() => {
        this.bgmBufferLoading.delete(trackId);
        this.failedBgmTracks.add(trackId);
        return null;
      });
    this.bgmBufferLoading.set(trackId, p);
    return p;
  }

  public unlock() {
    if (this.pageHidden) return;
    if (!this.seEnabled && !this.bgmEnabled) return;
    if (this.unlocked && this.ctx?.state === 'running') return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          this.unlocked = true;
          if (this.inGame && this.bgmEnabled) {
            this.startBgmLoop();
          }
        })
        .catch(() => {});
    } else {
      this.unlocked = true;
      if (this.inGame && this.bgmEnabled) {
        this.startBgmLoop();
      }
    }
  }

  public setSeEnabled(enabled: boolean) {
    this.seEnabled = enabled;
  }

  public isSeEnabled(): boolean {
    return this.seEnabled;
  }

  public setSeVolume(percent: number) {
    this.seVolume = Math.max(0, Math.min(1, percent / 100));
    if (this.ctx && this.seDryBus && this.seWetBus) {
      const now = this.ctx.currentTime;
      this.seDryBus.gain.setTargetAtTime(this.seVolume, now, 0.025);
      this.seWetBus.gain.setTargetAtTime(this.seVolume, now, 0.025);
    }
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (enabled && this.inGame) {
      this.unlock();
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public setBgmVolume(percent: number) {
    this.bgmVolume = Math.max(0, Math.min(1, percent / 100));
    const extVol = Math.max(0, Math.min(1, MP3_BGM_GAIN_SCALE * this.bgmVolume));
    if (this.ctx && this.bgmDryBus && this.bgmWetBus) {
      const now = this.ctx.currentTime;
      this.bgmDryBus.gain.setTargetAtTime(this.bgmVolume, now, 0.025);
      this.bgmWetBus.gain.setTargetAtTime(this.bgmVolume, now, 0.025);
      if (this.mp3BgmGain) {
        this.mp3BgmGain.gain.setTargetAtTime(extVol, now, 0.025);
      }
    }
    if (this.customAudioEl && !this.customMediaSource) {
      this.customAudioEl.volume = extVol;
    }
  }

  public isMutedAll(): boolean {
    return !this.seEnabled && !this.bgmEnabled;
  }

  public resolveActiveTrack(): BgmTrackDef {
    let targetId: BgmTrackId;
    if (this.bgmTrackSetting !== 'auto' && !this.bgmTrackSetting.startsWith('custom:')) {
      targetId = this.bgmTrackSetting as BgmTrackId;
    } else if (this.hasAmulet || this.currentFloor >= 20) {
      targetId = '5';
    } else if (this.currentFloor >= 15) {
      targetId = '4';
    } else if (this.currentFloor >= 10) {
      targetId = '3';
    } else if (this.currentFloor >= 5) {
      targetId = '2';
    } else {
      targetId = '1';
    }
    return BGM_TRACKS.find((t) => t.id === targetId) || BGM_TRACKS[0];
  }

  public setBgmTrack(setting: BgmTrackSetting) {
    const prevSetting = this.bgmTrackSetting;
    this.bgmTrackSetting = setting;
    const isCustomChange = setting.startsWith('custom:') || prevSetting.startsWith('custom:');
    const next = this.resolveActiveTrack();
    if (isCustomChange ? prevSetting !== setting : next.id !== this.activeTrackId) {
      this.activeTrackId = next.id;
      this.bgmTick = 0;
      if (this.inGame && this.bgmEnabled) {
        this.stopBgmLoop();
        this.startBgmLoop();
      }
    }
  }

  public refreshCustomBgmIfActive() {
    if (this.bgmTrackSetting.startsWith('custom:') && this.inGame && this.bgmEnabled) {
      this.stopBgmLoop();
      this.startBgmLoop();
    }
  }

  public getBgmTrackSetting(): BgmTrackSetting {
    return this.bgmTrackSetting;
  }

  public setInGame(active: boolean) {
    this.inGame = active;
    if (active && this.bgmEnabled) {
      this.unlock();
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  public setFloor(floor: number) {
    if (floor <= 0 || floor === this.currentFloor) return;
    this.currentFloor = floor;
    this.refreshTrackIfAutoChanged();
  }

  public setHasAmulet(has: boolean) {
    if (has === this.hasAmulet) return;
    this.hasAmulet = has;
    this.refreshTrackIfAutoChanged();
  }

  private refreshTrackIfAutoChanged() {
    if (this.bgmTrackSetting !== 'auto') return;
    const next = this.resolveActiveTrack();
    if (next.id !== this.activeTrackId) {
      this.activeTrackId = next.id;
      this.bgmTick = 0;
      if (this.inGame && this.bgmEnabled) {
        this.stopBgmLoop();
        this.startBgmLoop();
      }
    }
  }

  private playPluck(
    freq: number,
    volume: number,
    duration: number,
    startTime: number,
    wetSend = 0.65,
    channel: 'se' | 'bgm' = 'se'
  ) {
    const ctx = this.ctx;
    const dryOut = channel === 'bgm' ? this.bgmDryBus : this.seDryBus;
    const wetOut = channel === 'bgm' ? this.bgmWetBus : this.seWetBus;
    if (!ctx || !dryOut || !wetOut) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const wet = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2600, freq * 4.5), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), startTime + duration);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    wet.gain.value = wetSend;

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.22;

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    env.connect(dryOut);
    env.connect(wet);
    wet.connect(wetOut);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.04);
    osc2.stop(startTime + duration + 0.04);
  }

  private playSweep(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    volume: number,
    duration: number,
    startTime: number,
    wetSend = 0.5
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.seDryBus || !this.seWetBus) return;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const wet = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    wet.gain.value = wetSend;
    osc.connect(env);
    env.connect(this.seDryBus);
    env.connect(wet);
    wet.connect(this.seWetBus);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  private playPadVoice(
    freq: number,
    volume: number,
    duration: number,
    startTime: number,
    channel: 'se' | 'bgm' = 'bgm'
  ) {
    const ctx = this.ctx;
    const dryOut = channel === 'bgm' ? this.bgmDryBus : this.seDryBus;
    const wetOut = channel === 'bgm' ? this.bgmWetBus : this.seWetBus;
    if (!ctx || !dryOut || !wetOut) return;

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    oscA.type = 'sine';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, startTime);
    oscB.frequency.setValueAtTime(freq * 1.003, startTime);

    filter.type = 'lowpass';
    filter.frequency.value = 780;

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(volume, startTime + 0.45);
    env.gain.setValueAtTime(volume * 0.85, startTime + Math.max(0.5, duration - 0.5));
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(env);
    env.connect(wetOut);
    env.connect(dryOut);

    oscA.start(startTime);
    oscB.start(startTime);
    oscA.stop(startTime + duration + 0.05);
    oscB.stop(startTime + duration + 0.05);
  }

  private playNoise(
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    volume: number,
    startTime: number,
    q = 1.2
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.seDryBus) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freqStart, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.seDryBus);

    src.start(startTime);
    src.stop(startTime + duration + 0.03);
  }

  private playBell(
    freq: number,
    volume: number,
    duration: number,
    startTime: number,
    channel: 'se' | 'bgm' = 'se'
  ) {
    const ctx = this.ctx;
    const dryOut = channel === 'bgm' ? this.bgmDryBus : this.seDryBus;
    const wetOut = channel === 'bgm' ? this.bgmWetBus : this.seWetBus;
    if (!ctx || !dryOut || !wetOut) return;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const overGain = ctx.createGain();
    const env = ctx.createGain();

    osc.type = 'sine';
    overtone.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    overtone.frequency.setValueAtTime(freq * 2.756, startTime);
    overGain.gain.value = freq >= 900 ? 0.08 : 0.16;

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(volume, startTime + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(dryOut);
    env.connect(wetOut);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.04);
    overtone.stop(startTime + duration + 0.04);
  }

  private cleanupCustomAudio() {
    if (this.customMediaSource) {
      try {
        this.customMediaSource.disconnect();
      } catch {
        // ignore
      }
      this.customMediaSource = null;
    }
    if (this.customAudioEl) {
      this.customAudioEl.onended = null;
      this.customAudioEl.onerror = null;
      this.customAudioEl.pause();
      this.customAudioEl.removeAttribute('src');
      this.customAudioEl = null;
    }
    if (this.customAudioUrl) {
      URL.revokeObjectURL(this.customAudioUrl);
      this.customAudioUrl = null;
    }
  }

  private attachCustomAudioVolume(el: HTMLAudioElement) {
    const ctx = this.ensureContext();
    if (ctx && this.mp3BgmGain) {
      try {
        const src = ctx.createMediaElementSource(el);
        src.connect(this.mp3BgmGain);
        this.customMediaSource = src;
        el.volume = 1;
        return;
      } catch {
        // fallback to element volume
      }
    }
    el.volume = Math.max(0, Math.min(1, MP3_BGM_GAIN_SCALE * this.bgmVolume));
  }

  private async playCustomTrackByIndex(sessionId: number, mode: 'playlist' | 'shuffle') {
    if (sessionId !== this.customSessionId || !this.bgmEnabled || !this.inGame) return;
    if (this.customPlaylist.length === 0) {
      this.startStandardBgmLoop();
      return;
    }
    const meta = this.customPlaylist[this.customPlaylistIdx % this.customPlaylist.length];
    const blob = await CustomBgmStore.getTrackBlob(meta.id);
    if (sessionId !== this.customSessionId || !this.bgmEnabled || !this.inGame) return;
    if (!blob) {
      this.startStandardBgmLoop();
      return;
    }
    this.cleanupCustomAudio();
    const url = URL.createObjectURL(blob);
    const el = new Audio(url);
    el.loop = this.customPlaylist.length === 1;
    this.attachCustomAudioVolume(el);
    if (this.customPlaylist.length > 1) {
      el.onended = () => {
        if (sessionId !== this.customSessionId || !this.bgmEnabled || !this.inGame) return;
        if (mode === 'shuffle') {
          let nextIdx = Math.floor(Math.random() * this.customPlaylist.length);
          if (nextIdx === this.customPlaylistIdx) {
            nextIdx = (nextIdx + 1) % this.customPlaylist.length;
          }
          this.customPlaylistIdx = nextIdx;
        } else {
          this.customPlaylistIdx = (this.customPlaylistIdx + 1) % this.customPlaylist.length;
        }
        void this.playCustomTrackByIndex(sessionId, mode);
      };
    }
    el.onerror = () => {
      if (sessionId !== this.customSessionId) return;
      this.cleanupCustomAudio();
      if (this.inGame && this.bgmEnabled) this.startStandardBgmLoop();
    };
    this.customAudioEl = el;
    this.customAudioUrl = url;
    el.play().catch((err: unknown) => {
      const name = (err as { name?: string } | null)?.name;
      if (name === 'NotAllowedError' || name === 'AbortError') return;
      if (sessionId === this.customSessionId && this.inGame && this.bgmEnabled) {
        this.cleanupCustomAudio();
        this.startStandardBgmLoop();
      }
    });
  }

  private async startCustomBgmLoop(setting: string) {
    const sessionId = ++this.customSessionId;
    this.stopCurrentBgmSource();
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }

    const tracks = await CustomBgmStore.listTracks();
    if (sessionId !== this.customSessionId || !this.bgmEnabled || !this.inGame) return;
    if (tracks.length === 0) {
      this.startStandardBgmLoop();
      return;
    }

    if (setting === 'custom:playlist' || setting === 'custom:shuffle') {
      this.customPlaylist = tracks;
      this.customPlaylistIdx = setting === 'custom:shuffle' ? Math.floor(Math.random() * tracks.length) : 0;
      await this.playCustomTrackByIndex(sessionId, setting === 'custom:shuffle' ? 'shuffle' : 'playlist');
      return;
    }

    const trackId = setting.slice('custom:'.length);
    const target = tracks.find((t) => t.id === trackId);
    if (!target) {
      this.customPlaylist = tracks;
      this.customPlaylistIdx = 0;
      await this.playCustomTrackByIndex(sessionId, 'playlist');
      return;
    }

    const blob = await CustomBgmStore.getTrackBlob(target.id);
    if (sessionId !== this.customSessionId || !this.bgmEnabled || !this.inGame) return;
    if (!blob) {
      this.startStandardBgmLoop();
      return;
    }
    this.cleanupCustomAudio();
    const url = URL.createObjectURL(blob);
    const el = new Audio(url);
    el.loop = true;
    this.attachCustomAudioVolume(el);
    el.onerror = () => {
      if (sessionId !== this.customSessionId) return;
      this.cleanupCustomAudio();
      if (this.inGame && this.bgmEnabled) this.startStandardBgmLoop();
    };
    this.customAudioEl = el;
    this.customAudioUrl = url;
    el.play().catch((err: unknown) => {
      const name = (err as { name?: string } | null)?.name;
      if (name === 'NotAllowedError' || name === 'AbortError') return;
      if (sessionId === this.customSessionId && this.inGame && this.bgmEnabled) {
        this.cleanupCustomAudio();
        this.startStandardBgmLoop();
      }
    });
  }

  private stopCurrentBgmSource() {
    this.bgmSessionId++;
    if (this.currentBgmSource) {
      try {
        this.currentBgmSource.stop();
        this.currentBgmSource.disconnect();
      } catch {
        // ignore
      }
      this.currentBgmSource = null;
      this.currentBgmTrackId = null;
    }
  }

  private startBgmLoop() {
    if (!this.bgmEnabled || !this.inGame || this.pageHidden) return;

    if (this.bgmTrackSetting.startsWith('custom:')) {
      void this.startCustomBgmLoop(this.bgmTrackSetting);
      return;
    }

    this.customSessionId++;
    this.cleanupCustomAudio();
    this.startStandardBgmLoop();
  }

  private startStandardBgmLoop() {
    if (!this.bgmEnabled || !this.inGame || this.pageHidden) return;

    const track = this.resolveActiveTrack();
    this.activeTrackId = track.id;

    if (this.currentBgmSource && this.currentBgmTrackId === track.id) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.mp3BgmGain) {
      this.startSynthBgmLoop();
      return;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const sessionId = ++this.bgmSessionId;
    void this.loadBgmBuffer(track.id).then((buf) => {
      if (sessionId !== this.bgmSessionId || !this.bgmEnabled || !this.inGame || this.pageHidden) return;
      if (!buf || !this.ctx || !this.mp3BgmGain) {
        this.startSynthBgmLoop();
        return;
      }
      if (this.bgmTimer !== null) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      if (this.currentBgmSource) {
        try {
          this.currentBgmSource.stop();
          this.currentBgmSource.disconnect();
        } catch {
          // ignore
        }
        this.currentBgmSource = null;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(this.mp3BgmGain);
      src.start(0);
      this.currentBgmSource = src;
      this.currentBgmTrackId = track.id;
    });
  }

  private startSynthBgmLoop() {
    if (!this.bgmEnabled || !this.inGame) return;
    if (this.bgmTimer !== null) return;

    const track = this.resolveActiveTrack();
    this.activeTrackId = track.id;
    const barDurationSec = (track.tempoMs * 8) / 1000;

    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || !this.inGame) {
        this.stopBgmLoop();
        return;
      }
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const curTrack = this.resolveActiveTrack();
      const barIdx = Math.floor(this.bgmTick / 8) % curTrack.chords.length;
      const beatInBar = this.bgmTick % 8;
      this.bgmTick++;

      const chord = curTrack.chords[barIdx];
      const now = ctx.currentTime;

      if (beatInBar === 0) {
        for (const note of chord.pad) {
          this.playPadVoice(midiToFreq(note), curTrack.padVol, barDurationSec * 0.96, now, 'bgm');
        }
        this.playPadVoice(midiToFreq(chord.bass), curTrack.padVol * 1.85, barDurationSec * 0.98, now, 'bgm');
      }

      if (beatInBar === 4 && chord.chime) {
        this.playBell(midiToFreq(chord.chime), 0.018, 1.35, now, 'bgm');
      }

      const noteIdx = curTrack.arpPattern[beatInBar];
      if (noteIdx >= 0 && chord.harp[noteIdx]) {
        this.playPluck(midiToFreq(chord.harp[noteIdx]), curTrack.harpVol, 0.82, now, 0.85, 'bgm');
      }
    }, track.tempoMs);
  }

  private stopBgmLoop() {
    this.customSessionId++;
    this.stopCurrentBgmSource();
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playSfx(kind: SfxKind) {
    if (!this.seEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
      return;
    }

    const t = ctx.currentTime;
    switch (kind) {
      case 'step': {
        this.stepParity = (this.stepParity + 1) % 2;
        const ok = this.playSample(this.stepParity === 0 ? 'step' : 'stepAlt', 0.1, 0.92, 1.08, 0, 0.08);
        if (!ok) {
          this.playNoise('bandpass', 380, 160, 0.04, 0.025, t, 1.8);
        }
        break;
      }
      case 'door':
        if (!this.playSample('door', 0.18, 0.84, 0.94, 0, 0.22)) {
          this.playNoise('bandpass', 520, 220, 0.14, 0.05, t, 2.0);
        }
        break;
      case 'hit':
        this.playSample('hit', 0.36, 0.9, 1.04, 0, 0.1);
        this.playNoise('bandpass', 1800, 620, 0.055, 0.055, t, 1.2);
        break;
      case 'miss':
        if (!this.playSample('cloth', 0.24, 0.96, 1.1, 0, 0.08)) {
          this.playNoise('bandpass', 1100, 420, 0.085, 0.05, t, 2.0);
        }
        break;
      case 'hurt':
        this.playSample('hurt', 0.46, 0.86, 0.96, 0, 0.12);
        this.playPluck(108, 0.15, 0.2, t, 0.2);
        break;
      case 'kill':
        this.playSample('hit', 0.34, 0.84, 0.94, 0, 0.12);
        this.playBell(523.25, 0.05, 0.26, t + 0.035);
        this.playBell(659.25, 0.055, 0.34, t + 0.095);
        break;
      case 'gold':
        this.playSample('coinPing', 0.18, 0.94, 1.02, 0, 0.22);
        this.playBell(1046.5, 0.038, 0.16, t);
        this.playBell(1318.5, 0.04, 0.24, t + 0.055);
        break;
      case 'pickup':
        if (!this.playSample('pickup', 0.24, 0.94, 1.02, 0, 0.16)) {
          this.playPluck(587.33, 0.08, 0.18, t, 0.45);
          this.playPluck(880.0, 0.07, 0.24, t + 0.05, 0.55);
        }
        break;
      case 'drop':
        if (!this.playSample('dropItem', 0.28, 0.88, 0.98, 0, 0.15)) {
          this.playPluck(260, 0.09, 0.14, t, 0.2);
        }
        break;
      case 'equip':
        this.playSample('equip', 0.24, 0.9, 1.0, 0, 0.16);
        this.playBell(880.0, 0.025, 0.15, t + 0.02);
        break;
      case 'unequip':
        if (!this.playSample('cloth', 0.26, 0.86, 0.96, 0, 0.12)) {
          this.playNoise('lowpass', 820, 300, 0.09, 0.05, t, 1.0);
        }
        break;
      case 'eat':
        // Two crisp munch bites
        this.playSample('softImpact', 0.24, 1.25, 1.42, 0, 0.06);
        this.playSample('softImpact', 0.24, 1.32, 1.5, 0.13, 0.06);
        this.playPluck(440, 0.045, 0.16, t + 0.24, 0.3);
        break;
      case 'quaff':
        this.playSample('dropLiquid', 0.26, 0.9, 1.04, 0, 0.2);
        this.playSweep('sine', 340, 680, 0.06, 0.22, t + 0.04, 0.45);
        this.playBell(783.99, 0.03, 0.24, t + 0.16);
        break;
      case 'read':
        // Soft parchment rustle (gentle high-mid filtered noise swell, zero sharp pop) + mystical scroll chime
        this.playNoise('bandpass', 1400, 2100, 0.16, 0.032, t, 1.5);
        this.playNoise('bandpass', 1800, 1050, 0.14, 0.024, t + 0.07, 1.4);
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.playPluck(f, 0.046, 0.34, t + 0.05 + idx * 0.048, 0.72);
          this.playBell(f, 0.028, 0.34, t + 0.05 + idx * 0.048);
        });
        break;
      case 'zap':
        this.playSweep('triangle', 820, 240, 0.065, 0.24, t, 0.6);
        this.playBell(880.0, 0.032, 0.26, t + 0.02);
        this.playBell(1174.66, 0.026, 0.28, t + 0.07);
        break;
      case 'throw':
        if (!this.playSample('throwZip', 0.16, 0.84, 0.95, 0, 0.1)) {
          this.playNoise('bandpass', 1200, 480, 0.08, 0.045, t, 1.6);
        }
        break;
      case 'discover':
        this.playSample('discover', 0.18, 0.92, 0.98, 0, 0.25);
        this.playBell(659.25, 0.032, 0.26, t + 0.03);
        this.playBell(880.0, 0.036, 0.34, t + 0.1);
        break;
      case 'teleport':
        this.playSweep('sine', 260, 1080, 0.055, 0.28, t, 0.7);
        this.playSweep('triangle', 920, 380, 0.04, 0.24, t + 0.08, 0.7);
        break;
      case 'heal':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.playPluck(f, 0.06, 0.32, t + idx * 0.05, 0.7);
        });
        break;
      case 'ailment':
        this.playSweep('sawtooth', 310, 195, 0.045, 0.22, t, 0.45);
        this.playSweep('triangle', 280, 175, 0.055, 0.28, t + 0.07, 0.5);
        break;
      case 'curse':
        // Dark tritone warning when touching/removing a cursed item
        this.playPluck(220, 0.11, 0.4, t, 0.55);
        this.playPluck(311.13, 0.1, 0.45, t + 0.06, 0.6);
        this.playPluck(155.56, 0.12, 0.55, t + 0.14, 0.65);
        break;
      case 'hungry':
        // Low hollow rumble for hunger warning
        this.playSweep('triangle', 145, 88, 0.095, 0.22, t, 0.25);
        this.playSweep('sine', 120, 72, 0.085, 0.24, t + 0.16, 0.25);
        break;
      case 'amulet':
        // Radiant 6-note treasure fanfare for Amulet of Yendor!
        [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5].forEach((f, idx) => {
          this.playPluck(f, 0.075, 0.6, t + idx * 0.075, 0.85);
          this.playBell(f, 0.04, 0.75, t + idx * 0.075);
        });
        break;
      case 'use':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.playBell(f, 0.036, 0.28, t + idx * 0.045);
        });
        break;
      case 'stairs':
        // Bright ascending chime + soft Kenney stone footsteps
        this.playSample('step', 0.14, 0.96, 1.02, 0, 0.18);
        this.playSample('stepAlt', 0.12, 1.02, 1.08, 0.08, 0.18);
        [440.0, 554.37, 659.25, 880.0].forEach((f, idx) => {
          const off = idx * 0.065;
          this.playPluck(f, 0.068, 0.28, t + off, 0.7);
          this.playBell(f, 0.034, 0.32, t + off);
        });
        break;
      case 'levelUp':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.playPluck(f, 0.085, 0.52, t + idx * 0.085, 0.8);
          this.playBell(f, 0.042, 0.6, t + idx * 0.085);
        });
        break;
      case 'trap':
        this.playSample('trapSnap', 0.28, 0.88, 0.98, 0, 0.2);
        this.playBell(260, 0.065, 0.26, t + 0.02);
        break;
      case 'gameOver':
        this.stopBgmLoop();
        [392, 349.23, 329.63, 293.66].forEach((f, idx) => {
          this.playPluck(f, 0.095, 0.9, t + idx * 0.24, 0.9);
        });
        this.playPadVoice(146.83, 0.06, 1.8, t + 0.65, 'se');
        break;
      case 'victory':
        this.stopBgmLoop();
        [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5].forEach((f, idx) => {
          this.playPluck(f, 0.09, 0.68, t + idx * 0.12, 0.85);
          this.playBell(f, 0.045, 0.8, t + idx * 0.12);
        });
        break;
      case 'achievement':
        [587.33, 739.99, 880.0, 1046.5].forEach((f, idx) => {
          this.playBell(f, 0.04, 0.45, t + idx * 0.065);
        });
        break;
      case 'uiClick':
        this.playSample('uiClick', 0.12, 0.94, 1.0, 0, 0.04);
        break;
    }
  }
}
