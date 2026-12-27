/**
 * gameEntities.ts
 * Japanese Rogue Clone II (5.4.4J) monster, item, and terrain metadata
 * Aligned with mesg_J definitions for accurate tooltips and bestiary hints.
 */

export interface MonsterInfo {
  letter: string;
  nameJa: string;
  nameEn: string;
  hint: string;
  danger: 'low' | 'mid' | 'high' | 'extreme';
}

export interface TileEntityInfo {
  symbol: string;
  nameJa: string;
  hint: string;
  category: 'player' | 'terrain' | 'item' | 'hazard';
}

export const MONSTER_DATA: Record<string, MonsterInfo> = {
  A: { letter: 'A', nameJa: '水ごけの怪物', nameEn: 'Aquator', hint: '攻撃を受けると鎧が錆びて守備力が下がる。', danger: 'mid' },
  B: { letter: 'B', nameJa: '大こうもり', nameEn: 'Bat', hint: '不規則にふらふらと飛び回る。序盤の敵。', danger: 'low' },
  C: { letter: 'C', nameJa: 'ケンタウロス', nameEn: 'Centaur', hint: '中層に出現する半人半馬。攻撃力がやや高め。', danger: 'mid' },
  D: { letter: 'D', nameJa: 'ドラゴン', nameEn: 'Dragon', hint: '遠距離から炎を吐く深層の強敵。直線上に立たないよう注意。', danger: 'extreme' },
  E: { letter: 'E', nameJa: '大うずら', nameEn: 'Emu', hint: '浅い階に出現する鳥型の怪物。', danger: 'low' },
  F: { letter: 'F', nameJa: 'はえとりぐさ', nameEn: 'Venus Flytrap', hint: '移動しないが、捕まると逃げられず継続ダメージを受ける。', danger: 'mid' },
  G: { letter: 'G', nameJa: '翼ライオン', nameEn: 'Griffin', hint: '素早く攻撃力も高い深層の強敵。', danger: 'extreme' },
  H: { letter: 'H', nameJa: '小鬼', nameEn: 'Hobgoblin', hint: '序盤に現れる人型の怪物。', danger: 'low' },
  I: { letter: 'I', nameJa: '氷の怪物', nameEn: 'Ice Monster', hint: '攻撃を受けると数ターン凍りついて動けなくなる。遠距離攻撃が有効。', danger: 'mid' },
  J: { letter: 'J', nameJa: '巨大トカゲ', nameEn: 'Jabberwock', hint: '非常に高い攻撃力と体力を持つ深層の怪物。', danger: 'extreme' },
  K: { letter: 'K', nameJa: '大はやぶさ', nameEn: 'Kestrel', hint: '序盤に現れる素早い猛禽。', danger: 'low' },
  L: { letter: 'L', nameJa: '金持ち妖精', nameEn: 'Leprechaun', hint: '金塊を盗んでテレポートする。倒すと金塊を落とすことがある。', danger: 'mid' },
  M: { letter: 'M', nameJa: 'メデューサ', nameEn: 'Medusa', hint: 'にらまれると混乱する強敵。', danger: 'high' },
  N: { letter: 'N', nameJa: 'ニンフ', nameEn: 'Nymph', hint: '魔法の品物を盗んで逃げる。遠距離から倒すのが安全。', danger: 'mid' },
  O: { letter: 'O', nameJa: '欲ばり鬼', nameEn: 'Orc', hint: '金塊のある部屋に集まりやすい中堅の怪物。', danger: 'low' },
  P: { letter: 'P', nameJa: '幽霊', nameEn: 'Phantom', hint: '透明で見えにくい。見えないものが見える状態だと姿が見える。', danger: 'high' },
  Q: { letter: 'Q', nameJa: '大つのじか', nameEn: 'Quagga', hint: '素早く動き回る中層の四足獣。', danger: 'mid' },
  R: { letter: 'R', nameJa: 'がらがらへび', nameEn: 'Rattlesnake', hint: '毒の牙で「強さ」を下げてくる。', danger: 'mid' },
  S: { letter: 'S', nameJa: 'へび', nameEn: 'Snake', hint: '浅い階に出現する蛇。特殊攻撃はない。', danger: 'low' },
  T: { letter: 'T', nameJa: '巨人', nameEn: 'Troll', hint: '高い体力と強い打撃を持つ難敵。', danger: 'high' },
  U: { letter: 'U', nameJa: '一角獣', nameEn: 'Black Unicorn', hint: '強靭な角で襲いかかる深層の強敵。', danger: 'extreme' },
  V: { letter: 'V', nameJa: 'バンパイア', nameEn: 'Vampire', hint: '攻撃で最大体力や強さを吸い取る危険な怪物。', danger: 'extreme' },
  W: { letter: 'W', nameJa: '死霊', nameEn: 'Wraith', hint: '攻撃を受けると経験レベルを下げられることがある。', danger: 'high' },
  X: { letter: 'X', nameJa: '物まねの怪物', nameEn: 'Xeroc', hint: '落ちている品物に化けて待ち伏せする。', danger: 'high' },
  Y: { letter: 'Y', nameJa: '雪男', nameEn: 'Yeti', hint: '中〜深層に出現する頑丈な怪物。', danger: 'high' },
  Z: { letter: 'Z', nameJa: 'ゾンビ', nameEn: 'Zombie', hint: '中層に出現するアンデッド。', danger: 'mid' },
};

export const TILE_ENTITY_DATA: Record<string, TileEntityInfo> = {
  '@': { symbol: '@', nameJa: '冒険者（あなた）', hint: '周囲8方向へ移動・攻撃。足踏みは「.」。', category: 'player' },
  '.': { symbol: '.', nameJa: '部屋の床', hint: '移動できる部屋の床。', category: 'terrain' },
  '#': { symbol: '#', nameJa: '通路', hint: '部屋と部屋を結ぶ暗い通路。', category: 'terrain' },
  '+': { symbol: '+', nameJa: 'ドア', hint: '部屋の入口・出口。', category: 'terrain' },
  '-': { symbol: '-', nameJa: '部屋の壁', hint: '隠し扉が潜んでいることがある（s で探索）。', category: 'terrain' },
  '|': { symbol: '|', nameJa: '部屋の壁', hint: '隠し扉が潜んでいることがある（s で探索）。', category: 'terrain' },
  '%': { symbol: '%', nameJa: '階段', hint: '「>」で下の階へ降りる。魔除け所持時は「<」で登れる。', category: 'terrain' },
  '^': { symbol: '^', nameJa: 'わな', hint: '踏むと発動する。「^」+方角で種類を確認できる。', category: 'hazard' },
  '*': { symbol: '*', nameJa: '金塊', hint: 'スコアに直結する財宝。', category: 'item' },
  ')': { symbol: ')', nameJa: '武器', hint: '「w」で装備、「t」で投げる。', category: 'item' },
  ']': { symbol: ']', nameJa: 'よろい', hint: '「W」で着る、「T」で脱ぐ。', category: 'item' },
  '?': { symbol: '?', nameJa: '巻き物', hint: '「r」で読むと魔法が発動する。', category: 'item' },
  '!': { symbol: '!', nameJa: '水薬', hint: '「q」で飲むと様々な効果を得る。', category: 'item' },
  '/': { symbol: '/', nameJa: '魔法の杖', hint: '「z」+方角で魔力を発射する。', category: 'item' },
  '=': { symbol: '=', nameJa: '魔法の指輪', hint: '「P」ではめる、「R」で外す。', category: 'item' },
  ':': { symbol: ':', nameJa: '食糧', hint: '「e」で食べて空腹を回復する。', category: 'item' },
  ',': { symbol: ',', nameJa: 'イェンダーの魔除け', hint: '冒険の目的！手に入れたら階段を登って地上へ帰還せよ。', category: 'item' },
};
