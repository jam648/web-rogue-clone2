/**
 * achievementsData.ts
 * 24 Achievements & Zero-Power Cosmetic Rewards (Hero Skins, Dungeon Themes,
 * Secret BGM Tracks, Result Card Frames, and Player Titles).
 * Strictly cosmetic — never alters Rogue Clone II gameplay rules, balance, or RNG.
 */

export type AchievementCategory = 'explore' | 'combat' | 'treasure' | 'grit' | 'legend';

export type HeroSkinId =
  | 'default'
  | 'knight'
  | 'mage'
  | 'rogue'
  | 'sage'
  | 'golden'
  | 'valkyrie'
  | 'princess_knight'
  | 'arcane_witch'
  | 'saint_maiden';
export type HeroArchetype =
  | 'adventurer'
  | 'knight'
  | 'mage'
  | 'rogue'
  | 'valkyrie'
  | 'princess'
  | 'witch'
  | 'saint';
export type DungeonThemeId = 'default' | 'jade' | 'crimson' | 'frost' | 'crt' | 'void';
export type CardFrameId = 'default' | 'emerald' | 'crimson' | 'gold' | 'obsidian' | 'celestial';
export type SecretBgmId = '6' | '7' | '8';

export interface CosmeticReward {
  kind: 'skin' | 'theme' | 'frame' | 'bgm' | 'title';
  id: string;
  label: string;
}

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'mythic';

export interface AchievementDef {
  id: string;
  category: AchievementCategory;
  tier: AchievementTier;
  name: string;
  description: string;
  icon: string;
  iconSprite: string;
  rewards: CosmeticReward[];
}

export interface HeroSkinDef {
  id: HeroSkinId;
  archetype: HeroArchetype;
  name: string;
  subtitle: string;
  unlockAchievementId?: string;
  palette: Record<string, string>;
}

export interface DungeonThemeDef {
  id: DungeonThemeId;
  name: string;
  subtitle: string;
  unlockAchievementId?: string;
  colors: {
    voidBg: string;
    floorBase: string;
    floorInner: string;
    floorTile: string;
    floorDot: string;
    corridorBg: string;
    corridorStone: string;
    corridorHi: string;
    corridorShade: string;
    wallOuter: string;
    wallMid: string;
    wallHi: string;
    wallMortar: string;
    doorFrame: string;
    doorWood: string;
    doorWoodHi: string;
    doorWoodPanel: string;
    stairRim: string;
    stairSteps: [string, string, string, string, string];
  };
}

export interface CardFrameDef {
  id: CardFrameId;
  name: string;
  subtitle: string;
  unlockAchievementId?: string;
  bgTop: string;
  bgBottom: string;
  gridFill: string;
  borderOuter: string;
  borderInner: string;
  accent: string;
  accentSoft: string;
  badgeBg: string;
  badgeText: string;
}

export interface TitleDef {
  id: string;
  name: string;
  unlockAchievementId?: string;
}

export interface SecretBgmDef {
  id: SecretBgmId;
  name: string;
  subtitle: string;
  unlockAchievementId: string;
}

export const SITE_SHARE_URL = 'https://jam648.github.io/web-rogue-clone2/';

export const ACHIEVEMENT_CATEGORIES: Array<{ id: AchievementCategory; label: string }> = [
  { id: 'explore', label: '探索' },
  { id: 'combat', label: '戦闘' },
  { id: 'treasure', label: '財宝・鑑定' },
  { id: 'grit', label: '図鑑・不屈' },
  { id: 'legend', label: '伝説' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  // --- 探索 (6) ---
  {
    id: 'first_step',
    category: 'explore',
    tier: 'bronze',
    name: '迷宮への第一歩',
    description: '地下2階に到達する',
    icon: '🪜',
    iconSprite: 'sprites/themes/default/stairs.png',
    rewards: [{ kind: 'title', id: 'apprentice', label: '称号「見習い探索者」' }],
  },
  {
    id: 'depth_5',
    category: 'explore',
    tier: 'bronze',
    name: '石廊下の探索者',
    description: '地下5階に到達する',
    icon: '🕯️',
    iconSprite: 'sprites/themes/jade/stairs.png',
    rewards: [{ kind: 'theme', id: 'jade', label: '配色「翡翠の遺跡」' }],
  },
  {
    id: 'depth_10',
    category: 'explore',
    tier: 'silver',
    name: '深淵への入り口',
    description: '地下10階に到達する',
    icon: '⚔️',
    iconSprite: 'sprites/heroes/knight.png',
    rewards: [{ kind: 'skin', id: 'knight', label: 'スキン「銀の騎士」' }],
  },
  {
    id: 'depth_15',
    category: 'explore',
    tier: 'silver',
    name: '竜の棲む領域',
    description: '地下15階に到達する',
    icon: '🔥',
    iconSprite: 'sprites/themes/crimson/stairs.png',
    rewards: [{ kind: 'theme', id: 'crimson', label: '配色「深紅の溶岩」' }],
  },
  {
    id: 'depth_20',
    category: 'explore',
    tier: 'gold',
    name: '魔除けの気配',
    description: '地下20階に到達する',
    icon: '✨',
    iconSprite: 'sprites/themes/void/stairs.png',
    rewards: [{ kind: 'bgm', id: '6', label: '隠しBGM「星屑の聖域」' }],
  },
  {
    id: 'depth_26',
    category: 'explore',
    tier: 'mythic',
    name: '最深部到達',
    description: '地下26階に到達する',
    icon: '🕳️',
    iconSprite: 'sprites/themes/void/door.png',
    rewards: [{ kind: 'frame', id: 'obsidian', label: '枠「深淵の黒曜」' }],
  },

  // --- 戦闘 (6) ---
  {
    id: 'first_kill',
    category: 'combat',
    tier: 'bronze',
    name: '初陣の勝利',
    description: '怪物を初めて倒す',
    icon: '🗡️',
    iconSprite: 'sprites/items/weapon.png',
    rewards: [
      { kind: 'skin', id: 'valkyrie', label: 'スキン「女勇者」' },
      { kind: 'title', id: 'swordsman', label: '称号「迷宮の剣士」' },
    ],
  },
  {
    id: 'kills_25',
    category: 'combat',
    tier: 'silver',
    name: '百戦錬磨の序章',
    description: '累計25体の怪物を倒す',
    icon: '🛡️',
    iconSprite: 'sprites/items/armor.png',
    rewards: [{ kind: 'skin', id: 'rogue', label: 'スキン「影の盗賊」' }],
  },
  {
    id: 'kills_100',
    category: 'combat',
    tier: 'gold',
    name: '迷宮の討伐者',
    description: '累計100体の怪物を倒す',
    icon: '💀',
    iconSprite: 'sprites/monsters/V.png',
    rewards: [{ kind: 'frame', id: 'crimson', label: '枠「紅蓮の紋章」' }],
  },
  {
    id: 'level_5',
    category: 'combat',
    tier: 'silver',
    name: '熟練の冒険者',
    description: '経験レベル5に到達する',
    icon: '⭐',
    iconSprite: 'sprites/heroes/default.png',
    rewards: [{ kind: 'title', id: 'veteran', label: '称号「熟練の冒険者」' }],
  },
  {
    id: 'level_10',
    category: 'combat',
    tier: 'gold',
    name: '達人の域',
    description: '経験レベル10に到達する',
    icon: '🌟',
    iconSprite: 'sprites/heroes/sage.png',
    rewards: [{ kind: 'skin', id: 'sage', label: 'スキン「紅蓮の賢者」' }],
  },
  {
    id: 'dragon_slayer',
    category: 'combat',
    tier: 'gold',
    name: '竜殺し',
    description: 'ドラゴン (D) を撃破する',
    icon: '🐉',
    iconSprite: 'sprites/monsters/D.png',
    rewards: [
      { kind: 'theme', id: 'frost', label: '配色「蒼氷の洞窟」' },
      { kind: 'title', id: 'dragonslayer', label: '称号「竜殺しの英雄」' },
    ],
  },

  // --- 財宝・鑑定 (5) ---
  {
    id: 'gold_500',
    category: 'treasure',
    tier: 'bronze',
    name: '小金持ち',
    description: '1回の冒険で金塊500以上を集める',
    icon: '🪙',
    iconSprite: 'sprites/items/gold.png',
    rewards: [{ kind: 'title', id: 'hunter', label: '称号「トレジャーハンター」' }],
  },
  {
    id: 'gold_2500',
    category: 'treasure',
    tier: 'gold',
    name: '黄金の探索者',
    description: '1回の冒険で金塊2,500以上を集める',
    icon: '👑',
    iconSprite: 'sprites/heroes/princess_knight.png',
    rewards: [
      { kind: 'skin', id: 'princess_knight', label: 'スキン「姫騎士」' },
      { kind: 'frame', id: 'gold', label: '枠「黄金の額縁」' },
    ],
  },
  {
    id: 'first_identify',
    category: 'treasure',
    tier: 'bronze',
    name: '鑑定の目',
    description: '品物を初めて識別する',
    icon: '🔮',
    iconSprite: 'sprites/items/potion.png',
    rewards: [{ kind: 'skin', id: 'mage', label: 'スキン「蒼の魔導士」' }],
  },
  {
    id: 'compendium_items_15',
    category: 'treasure',
    tier: 'silver',
    name: '博識な鑑定士',
    description: '図鑑に品物を15種類登録する',
    icon: '📜',
    iconSprite: 'sprites/items/scroll.png',
    rewards: [
      { kind: 'skin', id: 'arcane_witch', label: 'スキン「黒衣の魔女」' },
      { kind: 'theme', id: 'crt', label: '配色「レトロ緑CRT」' },
    ],
  },
  {
    id: 'compendium_items_35',
    category: 'treasure',
    tier: 'gold',
    name: '魔導書庫の番人',
    description: '図鑑に品物を35種類登録する',
    icon: '📚',
    iconSprite: 'sprites/items/wand.png',
    rewards: [{ kind: 'bgm', id: '8', label: '隠しBGM「紅蓮の舞踏」' }],
  },

  // --- 図鑑・不屈 (4) ---
  {
    id: 'compendium_monsters_10',
    category: 'grit',
    tier: 'silver',
    name: '怪物研究家',
    description: '図鑑に怪物を10種類登録する',
    icon: '📖',
    iconSprite: 'sprites/monsters/G.png',
    rewards: [{ kind: 'title', id: 'scholar', label: '称号「怪物研究家」' }],
  },
  {
    id: 'compendium_monsters_20',
    category: 'grit',
    tier: 'gold',
    name: '博物学者',
    description: '図鑑に怪物を20種類登録する',
    icon: '🧭',
    iconSprite: 'sprites/monsters/M.png',
    rewards: [{ kind: 'theme', id: 'void', label: '配色「紫電の虚空」' }],
  },
  {
    id: 'survive_ailment',
    category: 'grit',
    tier: 'silver',
    name: '逆境の洗礼',
    description: '状態異常（盲目・混乱・幻覚など）を経験する',
    icon: '🌀',
    iconSprite: 'sprites/traps/4.png',
    rewards: [
      { kind: 'skin', id: 'saint_maiden', label: 'スキン「光の聖女」' },
      { kind: 'title', id: 'survivor', label: '称号「逆境のサバイバー」' },
    ],
  },
  {
    id: 'runs_5',
    category: 'grit',
    tier: 'silver',
    name: '不屈の挑戦者',
    description: '冒険を累計5回やり遂げる',
    icon: '🔥',
    iconSprite: 'sprites/items/food.png',
    rewards: [{ kind: 'frame', id: 'emerald', label: '枠「翡翠の装飾」' }],
  },

  // --- 伝説 (3) ---
  {
    id: 'amulet_holder',
    category: 'legend',
    tier: 'mythic',
    name: '魔除けの所持者',
    description: 'イェンダーの魔除けを手に入れる',
    icon: '💎',
    iconSprite: 'sprites/items/amulet.png',
    rewards: [
      { kind: 'bgm', id: '7', label: '隠しBGM「古王の凱旋」' },
      { kind: 'title', id: 'amulet', label: '称号「魔除けの担い手」' },
    ],
  },
  {
    id: 'score_10000',
    category: 'legend',
    tier: 'gold',
    name: '殿堂入りの猛者',
    description: '最終得点10,000点以上を記録する',
    icon: '🏆',
    iconSprite: 'sprites/items/ring.png',
    rewards: [
      { kind: 'bgm', id: 'custom', label: 'マイBGM（好きな曲を複数登録）' },
      { kind: 'title', id: 'champion', label: '称号「運命の覇者」' },
    ],
  },
  {
    id: 'victory_escape',
    category: 'legend',
    tier: 'mythic',
    name: '運命の帰還者',
    description: 'イェンダーの魔除けを持ち帰り生還する',
    icon: '🌅',
    iconSprite: 'sprites/heroes/golden.png',
    rewards: [
      { kind: 'skin', id: 'golden', label: 'スキン「黄金の勇者」' },
      { kind: 'frame', id: 'celestial', label: '枠「伝説の星冠」' },
      { kind: 'title', id: 'legend', label: '称号「伝説の帰還者」' },
    ],
  },
];

export const HERO_SKINS: HeroSkinDef[] = [
  {
    id: 'default',
    archetype: 'adventurer',
    name: '標準の冒険者',
    subtitle: '緑の帽子と赤いマントの伝統装束',
    palette: {
      o: '#0f172a',
      h: '#15803d',
      H: '#22c55e',
      f: '#ef4444',
      F: '#b91c1c',
      s: '#fed7aa',
      S: '#fdba74',
      e: '#0f172a',
      t: '#0284c7',
      T: '#38bdf8',
      b: '#78350f',
      g: '#fbbf24',
      w: '#f8fafc',
      W: '#cbd5e1',
      k: '#fef08a',
    },
  },
  {
    id: 'valkyrie',
    archetype: 'valkyrie',
    name: '女勇者',
    subtitle: '羽飾りサークレットと紅マントの女剣士',
    unlockAchievementId: 'first_kill',
    palette: {
      o: '#1e1b4b',
      h: '#b45309',
      H: '#f59e0b',
      r: '#b45309',
      R: '#f59e0b',
      d: '#78350f',
      f: '#e11d48',
      F: '#9f1239',
      s: '#ffedd5',
      S: '#fed7aa',
      c: '#fda4af',
      e: '#1e1b4b',
      t: '#1d4ed8',
      T: '#60a5fa',
      b: '#78350f',
      g: '#fbbf24',
      w: '#f8fafc',
      W: '#cbd5e1',
      k: '#fef08a',
    },
  },
  {
    id: 'mage',
    archetype: 'mage',
    name: '蒼の魔導士',
    subtitle: '瑠璃色のローブと星明かりの魔杖',
    unlockAchievementId: 'first_identify',
    palette: {
      o: '#0f172a',
      h: '#1d4ed8',
      H: '#60a5fa',
      f: '#a855f7',
      F: '#7e22ce',
      s: '#fed7aa',
      S: '#fdba74',
      e: '#0f172a',
      t: '#312e81',
      T: '#6366f1',
      b: '#4c1d95',
      g: '#38bdf8',
      w: '#e0f2fe',
      W: '#7dd3fc',
      k: '#c084fc',
    },
  },
  {
    id: 'knight',
    archetype: 'knight',
    name: '銀の騎士',
    subtitle: '白銀の兜と深紅の羽飾り',
    unlockAchievementId: 'depth_10',
    palette: {
      o: '#0f172a',
      h: '#64748b',
      H: '#e2e8f0',
      f: '#dc2626',
      F: '#991b1b',
      s: '#fed7aa',
      S: '#fdba74',
      e: '#0f172a',
      t: '#475569',
      T: '#cbd5e1',
      b: '#334155',
      g: '#f59e0b',
      w: '#ffffff',
      W: '#94a3b8',
      k: '#fde68a',
    },
  },
  {
    id: 'rogue',
    archetype: 'rogue',
    name: '影の盗賊',
    subtitle: '漆黒のフードと双短剣の隠密装束',
    unlockAchievementId: 'kills_25',
    palette: {
      o: '#020617',
      h: '#1e293b',
      H: '#475569',
      f: '#10b981',
      F: '#047857',
      s: '#fed7aa',
      S: '#fdba74',
      e: '#facc15',
      t: '#0f172a',
      T: '#334155',
      b: '#1e293b',
      g: '#34d399',
      w: '#cbd5e1',
      W: '#64748b',
      k: '#6ee7b7',
    },
  },
  {
    id: 'princess_knight',
    archetype: 'princess',
    name: '姫騎士',
    subtitle: '金髪とティアラ、白銀ドレス鎧の王女',
    unlockAchievementId: 'gold_2500',
    palette: {
      o: '#1e1b4b',
      h: '#f59e0b',
      H: '#fde047',
      r: '#eab308',
      R: '#fef08a',
      d: '#a16207',
      f: '#e11d48',
      F: '#9f1239',
      s: '#ffedd5',
      S: '#fed7aa',
      c: '#fda4af',
      e: '#1d4ed8',
      t: '#2563eb',
      T: '#93c5fd',
      b: '#64748b',
      g: '#facc15',
      w: '#f8fafc',
      W: '#cbd5e1',
      k: '#fef9c3',
    },
  },
  {
    id: 'arcane_witch',
    archetype: 'witch',
    name: '黒衣の魔女',
    subtitle: 'とんがり帽子と星杖を操る紫髪の魔女',
    unlockAchievementId: 'compendium_items_15',
    palette: {
      o: '#0f0720',
      h: '#3b0764',
      H: '#7e22ce',
      r: '#a855f7',
      R: '#d8b4fe',
      d: '#581c87',
      f: '#ec4899',
      F: '#9d174d',
      s: '#ffedd5',
      S: '#fed7aa',
      c: '#f9a8d4',
      e: '#4c1d95',
      t: '#1e1b4b',
      T: '#4338ca',
      b: '#312e81',
      g: '#facc15',
      w: '#f5f3ff',
      W: '#c4b5fd',
      k: '#fde047',
    },
  },
  {
    id: 'saint_maiden',
    archetype: 'saint',
    name: '光の聖女',
    subtitle: '純白のヴェールと光輪を纏う癒しの聖女',
    unlockAchievementId: 'survive_ailment',
    palette: {
      o: '#1e293b',
      h: '#cbd5e1',
      H: '#f8fafc',
      r: '#e2e8f0',
      R: '#ffffff',
      d: '#94a3b8',
      f: '#0284c7',
      F: '#0369a1',
      s: '#ffedd5',
      S: '#fed7aa',
      c: '#fda4af',
      e: '#0369a1',
      t: '#e2e8f0',
      T: '#ffffff',
      b: '#64748b',
      g: '#fbbf24',
      w: '#ffffff',
      W: '#bae6fd',
      k: '#fef08a',
    },
  },
  {
    id: 'sage',
    archetype: 'mage',
    name: '紅蓮の賢者',
    subtitle: '真紅の礼装と黄金装飾の賢者',
    unlockAchievementId: 'level_10',
    palette: {
      o: '#1c0a0a',
      h: '#991b1b',
      H: '#ef4444',
      f: '#fbbf24',
      F: '#d97706',
      s: '#fed7aa',
      S: '#fdba74',
      e: '#0f172a',
      t: '#7f1d1d',
      T: '#dc2626',
      b: '#450a0a',
      g: '#fde047',
      w: '#fef3c7',
      W: '#fca5a5',
      k: '#fef08a',
    },
  },
  {
    id: 'golden',
    archetype: 'knight',
    name: '黄金の勇者',
    subtitle: '生還せし伝説の黄金甲冑',
    unlockAchievementId: 'victory_escape',
    palette: {
      o: '#271300',
      h: '#b45309',
      H: '#facc15',
      f: '#f8fafc',
      F: '#cbd5e1',
      s: '#fed7aa',
      S: '#fdba74',
      e: '#0f172a',
      t: '#ca8a04',
      T: '#fde047',
      b: '#78350f',
      g: '#ffffff',
      w: '#fef08a',
      W: '#f59e0b',
      k: '#ffffff',
    },
  },
];

export const DUNGEON_THEMES: DungeonThemeDef[] = [
  {
    id: 'default',
    name: '標準の石窟',
    subtitle: '落ち着いた濃紺の古典ダンジョン',
    colors: {
      voidBg: '#08090e',
      floorBase: '#141520',
      floorInner: '#1b1d2b',
      floorTile: '#232638',
      floorDot: '#2a2e44',
      corridorBg: '#0d0f17',
      corridorStone: '#262436',
      corridorHi: '#333049',
      corridorShade: '#1a1826',
      wallOuter: '#1e293b',
      wallMid: '#475569',
      wallHi: '#64748b',
      wallMortar: '#0f172a',
      doorFrame: '#475569',
      doorWood: '#78350f',
      doorWoodHi: '#92400e',
      doorWoodPanel: '#b45309',
      stairRim: '#64748b',
      stairSteps: ['#cbd5e1', '#94a3b8', '#64748b', '#475569', '#334155'],
    },
  },
  {
    id: 'jade',
    name: '翡翠の遺跡',
    subtitle: '苔むした深緑の古代神殿',
    unlockAchievementId: 'depth_5',
    colors: {
      voidBg: '#050d0a',
      floorBase: '#0b1b15',
      floorInner: '#11261e',
      floorTile: '#183328',
      floorDot: '#234a3a',
      corridorBg: '#081410',
      corridorStone: '#1a2f27',
      corridorHi: '#244237',
      corridorShade: '#10201a',
      wallOuter: '#113026',
      wallMid: '#245847',
      wallHi: '#347a63',
      wallMortar: '#081b15',
      doorFrame: '#2d6a56',
      doorWood: '#6b4226',
      doorWoodHi: '#855331',
      doorWoodPanel: '#a1663d',
      stairRim: '#34d399',
      stairSteps: ['#a7f3d0', '#6ee7b7', '#34d399', '#10b981', '#047857'],
    },
  },
  {
    id: 'crimson',
    name: '深紅の溶岩',
    subtitle: '黒曜石と赤熱の深層回廊',
    unlockAchievementId: 'depth_15',
    colors: {
      voidBg: '#0e0607',
      floorBase: '#1d1012',
      floorInner: '#271518',
      floorTile: '#331c20',
      floorDot: '#49272d',
      corridorBg: '#140a0c',
      corridorStone: '#321c21',
      corridorHi: '#46262d',
      corridorShade: '#1f1014',
      wallOuter: '#3b151a',
      wallMid: '#6b252e',
      wallHi: '#923540',
      wallMortar: '#1f0a0d',
      doorFrame: '#7f1d1d',
      doorWood: '#5c2c16',
      doorWoodHi: '#7c3a1d',
      doorWoodPanel: '#9a4a24',
      stairRim: '#f87171',
      stairSteps: ['#fecaca', '#fca5a5', '#f87171', '#ef4444', '#b91c1c'],
    },
  },
  {
    id: 'frost',
    name: '蒼氷の洞窟',
    subtitle: '凍てつく氷晶の地下迷宮',
    unlockAchievementId: 'dragon_slayer',
    colors: {
      voidBg: '#050b14',
      floorBase: '#0d1b2c',
      floorInner: '#13253b',
      floorTile: '#1b3350',
      floorDot: '#26486e',
      corridorBg: '#091321',
      corridorStone: '#1a2f4a',
      corridorHi: '#244166',
      corridorShade: '#102033',
      wallOuter: '#17375e',
      wallMid: '#2b5f94',
      wallHi: '#4888c4',
      wallMortar: '#0c2038',
      doorFrame: '#38bdf8',
      doorWood: '#475569',
      doorWoodHi: '#64748b',
      doorWoodPanel: '#94a3b8',
      stairRim: '#7dd3fc',
      stairSteps: ['#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8', '#0284c7'],
    },
  },
  {
    id: 'crt',
    name: 'レトロ緑CRT',
    subtitle: '往年のグリーンモニタ風モノクローム',
    unlockAchievementId: 'compendium_items_15',
    colors: {
      voidBg: '#030804',
      floorBase: '#071409',
      floorInner: '#0c1f0f',
      floorTile: '#112a16',
      floorDot: '#1b4222',
      corridorBg: '#050e07',
      corridorStone: '#122c17',
      corridorHi: '#1c4424',
      corridorShade: '#09180c',
      wallOuter: '#14381b',
      wallMid: '#226630',
      wallHi: '#349948',
      wallMortar: '#071a0b',
      doorFrame: '#22c55e',
      doorWood: '#166534',
      doorWoodHi: '#15803d',
      doorWoodPanel: '#22c55e',
      stairRim: '#4ade80',
      stairSteps: ['#bbf7d0', '#86efac', '#4ade80', '#22c55e', '#15803d'],
    },
  },
  {
    id: 'void',
    name: '紫電の虚空',
    subtitle: '異界の魔力が漂う紫水晶の迷宮',
    unlockAchievementId: 'compendium_monsters_20',
    colors: {
      voidBg: '#090612',
      floorBase: '#160f26',
      floorInner: '#1f1636',
      floorTile: '#2a1e47',
      floorDot: '#3c2b66',
      corridorBg: '#100a1d',
      corridorStone: '#281d42',
      corridorHi: '#38295c',
      corridorShade: '#19112b',
      wallOuter: '#2e1a57',
      wallMid: '#553294',
      wallHi: '#7c4cc7',
      wallMortar: '#190d33',
      doorFrame: '#a855f7',
      doorWood: '#4c1d95',
      doorWoodHi: '#6d28d9',
      doorWoodPanel: '#7c3aed',
      stairRim: '#c084fc',
      stairSteps: ['#f3e8ff', '#e9d5ff', '#d8b4fe', '#c084fc', '#9333ea'],
    },
  },
];

export const CARD_FRAMES: CardFrameDef[] = [
  {
    id: 'default',
    name: '標準の石板',
    subtitle: '落ち着いた濃紺と金縁',
    bgTop: '#0d1424',
    bgBottom: '#141f36',
    gridFill: '#111a2d',
    borderOuter: '#d97706',
    borderInner: '#334155',
    accent: '#fbbf24',
    accentSoft: '#7dd3fc',
    badgeBg: '#1e3a5f',
    badgeText: '#bfdbfe',
  },
  {
    id: 'emerald',
    name: '翡翠の装飾',
    subtitle: '深緑とエメラルドの紋様',
    unlockAchievementId: 'runs_5',
    bgTop: '#071a14',
    bgBottom: '#0f2b22',
    gridFill: '#0b221a',
    borderOuter: '#10b981',
    borderInner: '#1f5443',
    accent: '#34d399',
    accentSoft: '#a7f3d0',
    badgeBg: '#064e3b',
    badgeText: '#a7f3d0',
  },
  {
    id: 'crimson',
    name: '紅蓮の紋章',
    subtitle: '歴戦の戦士の深紅フレーム',
    unlockAchievementId: 'kills_100',
    bgTop: '#1c0a0e',
    bgBottom: '#2d1117',
    gridFill: '#240d12',
    borderOuter: '#ef4444',
    borderInner: '#7f1d1d',
    accent: '#fca5a5',
    accentSoft: '#fde047',
    badgeBg: '#7f1d1d',
    badgeText: '#fecaca',
  },
  {
    id: 'gold',
    name: '黄金の額縁',
    subtitle: '財宝を極めし者の豪華額装',
    unlockAchievementId: 'gold_2500',
    bgTop: '#1c1506',
    bgBottom: '#2b200a',
    gridFill: '#231a08',
    borderOuter: '#facc15',
    borderInner: '#a16207',
    accent: '#fef08a',
    accentSoft: '#fbbf24',
    badgeBg: '#713f12',
    badgeText: '#fef08a',
  },
  {
    id: 'obsidian',
    name: '深淵の黒曜',
    subtitle: '最深部到達者の紫電黒曜枠',
    unlockAchievementId: 'depth_26',
    bgTop: '#0d0919',
    bgBottom: '#1a1230',
    gridFill: '#140d26',
    borderOuter: '#a855f7',
    borderInner: '#4c1d95',
    accent: '#d8b4fe',
    accentSoft: '#38bdf8',
    badgeBg: '#3b0764',
    badgeText: '#e9d5ff',
  },
  {
    id: 'celestial',
    name: '伝説の星冠',
    subtitle: '魔除け帰還者だけの蒼金星枠',
    unlockAchievementId: 'victory_escape',
    bgTop: '#0b1630',
    bgBottom: '#1b2b4f',
    gridFill: '#112040',
    borderOuter: '#fef08a',
    borderInner: '#38bdf8',
    accent: '#fef08a',
    accentSoft: '#7dd3fc',
    badgeBg: '#1d4ed8',
    badgeText: '#fef9c3',
  },
];

export const PLAYER_TITLES: TitleDef[] = [
  { id: '', name: '名もなき冒険者' },
  { id: 'apprentice', name: '見習い探索者', unlockAchievementId: 'first_step' },
  { id: 'swordsman', name: '迷宮の剣士', unlockAchievementId: 'first_kill' },
  { id: 'hunter', name: 'トレジャーハンター', unlockAchievementId: 'gold_500' },
  { id: 'veteran', name: '熟練の冒険者', unlockAchievementId: 'level_5' },
  { id: 'scholar', name: '怪物研究家', unlockAchievementId: 'compendium_monsters_10' },
  { id: 'survivor', name: '逆境のサバイバー', unlockAchievementId: 'survive_ailment' },
  { id: 'dragonslayer', name: '竜殺しの英雄', unlockAchievementId: 'dragon_slayer' },
  { id: 'amulet', name: '魔除けの担い手', unlockAchievementId: 'amulet_holder' },
  { id: 'champion', name: '運命の覇者', unlockAchievementId: 'score_10000' },
  { id: 'legend', name: '伝説の帰還者', unlockAchievementId: 'victory_escape' },
];

export const CUSTOM_BGM_UNLOCK_ACHIEVEMENT_ID = 'score_10000';

export const SECRET_BGMS: SecretBgmDef[] = [
  {
    id: '6',
    name: '6. 隠し「星屑の聖域」',
    subtitle: '静謐な和風幻想ピアノ',
    unlockAchievementId: 'depth_20',
  },
  {
    id: '7',
    name: '7. 隠し「古王の凱旋」',
    subtitle: '魔除けを巡る和風シネマティック激闘曲',
    unlockAchievementId: 'amulet_holder',
  },
  {
    id: '8',
    name: '8. 隠し「紅蓮の舞踏」',
    subtitle: 'BPM202の疾走ピアノ＆バイオリンロック',
    unlockAchievementId: 'compendium_items_35',
  },
];
