/**
 * compendiumData.ts
 * Authentic Rogue Clone II (5.4.4J) Encyclopedia catalog for Monsters (A-Z) and Items.
 * Indices strictly match src/rogue.h & src/object.c.
 * Descriptions are ONLY displayed when the user opts into 'standard' mode (default is spoiler-free 'minimal').
 */

export interface CompendiumItemEntry {
  index: number;
  name: string;
  symbol: string;
  useMessage?: string;
  standardDesc: string;
}

export interface CompendiumMonsterEntry {
  letter: string;
  name: string;
  nameEn: string;
  floors: string;
  standardDesc: string;
}

export const COMPENDIUM_MONSTERS: CompendiumMonsterEntry[] = [
  { letter: 'A', name: '水ごけの怪物', nameEn: 'Aquator', floors: 'B9F〜B18F', standardDesc: '攻撃を受けると鎧が錆びて守備力が下がる。' },
  { letter: 'B', name: '大こうもり', nameEn: 'Bat', floors: 'B1F〜B8F', standardDesc: 'ふらふらと不規則に飛び回る序盤の怪物。' },
  { letter: 'C', name: 'ケンタウロス', nameEn: 'Centaur', floors: 'B7F〜B16F', standardDesc: '中層に現れる半人半馬の戦士。耐久力が高め。' },
  { letter: 'D', name: 'ドラゴン', nameEn: 'Dragon', floors: 'B21F〜', standardDesc: '最深部の強敵。遠距離から炎のブレスを吐く。' },
  { letter: 'E', name: '大うずら', nameEn: 'Emu', floors: 'B1F〜B7F', standardDesc: '浅層に現れる鳥型の怪物。比較的倒しやすい。' },
  { letter: 'F', name: 'はえとりぐさ', nameEn: 'Venus Flytrap', floors: 'B12F〜', standardDesc: '移動しないが、捕まると逃げられず連続ダメージを受ける。' },
  { letter: 'G', name: '翼ライオン', nameEn: 'Griffin', floors: 'B20F〜', standardDesc: '高速かつ高火力の深層モンスター。' },
  { letter: 'H', name: '小鬼', nameEn: 'Hobgoblin', floors: 'B1F〜B10F', standardDesc: '序盤の標準的な敵。油断すると意外と痛い。' },
  { letter: 'I', name: '氷の怪物', nameEn: 'Ice Monster', floors: 'B2F〜B11F', standardDesc: '触れると凍りついて数ターン動けなくなる。遠距離攻撃が有効。' },
  { letter: 'J', name: '巨大トカゲ', nameEn: 'Jabberwock', floors: 'B21F〜', standardDesc: '最深部の巨獣。非常に高い体力と攻撃力を持つ。' },
  { letter: 'K', name: '大はやぶさ', nameEn: 'Kestrel', floors: 'B1F〜B6F', standardDesc: '浅層の飛翔怪物。素早いが体力は低め。' },
  { letter: 'L', name: '金持ち妖精', nameEn: 'Leprechaun', floors: 'B6F〜B16F', standardDesc: '金塊を盗んでテレポートする。倒すと金塊を落とすことがある。' },
  { letter: 'M', name: 'メデューサ', nameEn: 'Medusa', floors: 'B18F〜', standardDesc: 'にらまれると混乱状態になる深層の強敵。' },
  { letter: 'N', name: 'ニンフ', nameEn: 'Nymph', floors: 'B10F〜B19F', standardDesc: '持ち物の魔法アイテムを盗んでワープする。倒すと品物を落とす。' },
  { letter: 'O', name: '欲ばり鬼', nameEn: 'Orc', floors: 'B4F〜B13F', standardDesc: '金塊に引き寄せられる習性を持つ中堅の怪物。' },
  { letter: 'P', name: '幽霊', nameEn: 'Phantom', floors: 'B15F〜B23F', standardDesc: '姿が見えない。見えないものが見える状態だと視認できる。' },
  { letter: 'Q', name: '大つのじか', nameEn: 'Quagga', floors: 'B8F〜B17F', standardDesc: '中層の強敵。角による攻撃力が高い。' },
  { letter: 'R', name: 'がらがらへび', nameEn: 'Rattlesnake', floors: 'B3F〜B12F', standardDesc: '毒牙で強さ（Str）を下げてくる。' },
  { letter: 'S', name: 'へび', nameEn: 'Snake', floors: 'B1F〜B9F', standardDesc: '浅層に現れる蛇。毒はないが序盤は注意。' },
  { letter: 'T', name: '巨人', nameEn: 'Troll', floors: 'B12F〜B21F', standardDesc: '高いHPと攻撃力を持つ中〜深層の難敵。' },
  { letter: 'U', name: '一角獣', nameEn: 'Black Unicorn', floors: 'B17F〜', standardDesc: '非常に攻撃力と命中率が高い深層の強敵。' },
  { letter: 'V', name: 'バンパイア', nameEn: 'Vampire', floors: 'B19F〜', standardDesc: '攻撃を受けると最大HPを永続的に吸い取られる危険な怪物。' },
  { letter: 'W', name: '死霊', nameEn: 'Wraith', floors: 'B13F〜B22F', standardDesc: '経験値とレベルを下げてくるアンデッド。' },
  { letter: 'X', name: '物まねの怪物', nameEn: 'Xeroc', floors: 'B16F〜B25F', standardDesc: '床の品物に化けて潜んでいる。' },
  { letter: 'Y', name: '雪男', nameEn: 'Yeti', floors: 'B11F〜B20F', standardDesc: 'タフで力強い中〜深層の怪物。' },
  { letter: 'Z', name: 'ゾンビ', nameEn: 'Zombie', floors: 'B5F〜B14F', standardDesc: '中層に現れるアンデッド。特殊攻撃はないが粘り強い。' },
];

export const COMPENDIUM_SCROLLS: CompendiumItemEntry[] = [
  { index: 0, name: 'よろいを守る巻き物', symbol: '?', useMessage: '着ているよろいは、輝く金色の光に守られた。', standardDesc: '着用中の鎧に錆び防止の保護を付与し、呪いも解く。' },
  { index: 1, name: '怪物を封じこめる巻き物', symbol: '?', useMessage: '怪物は動けなくなった！', standardDesc: '周囲の怪物を眠らせて動きを止める。' },
  { index: 2, name: '武器に魔法をかける巻き物', symbol: '?', useMessage: '手に持った武器が、ほんの少し青い輝きに包まれた。', standardDesc: '装備中の武器の命中またはダメージを+1し、呪いを解く。' },
  { index: 3, name: 'よろいに魔法をかける巻き物', symbol: '?', useMessage: '着ているよろいが、ほんの少し青い輝きに包まれた。', standardDesc: '着用中の鎧の守備力を+1し、呪いを解く。' },
  { index: 4, name: '持ちものの種類がわかる巻き物', symbol: '?', useMessage: 'これは持ちものを調べる巻き物だった。', standardDesc: '選んだ持ち物1つの正体と強化値を識別する。' },
  { index: 5, name: 'テレポートする巻き物', symbol: '?', useMessage: '別の部屋へ瞬間移動した。', standardDesc: '同じ階の別の部屋へランダムに瞬間移動する。' },
  { index: 6, name: '眠りにおちる巻き物', symbol: '?', useMessage: '知らないうちに眠り込んでしまった。', standardDesc: '数ターンのあいだ眠り込んでしまう。' },
  { index: 7, name: '怪物を近寄せない巻き物', symbol: '?', useMessage: '遠くから、狂ったような笑い声が聞こえてくる。', standardDesc: '床に置いて上に乗ると怪物が隣接攻撃できなくなる（拾うと塵になる）。' },
  { index: 8, name: 'のろいを解く巻き物', symbol: '?', useMessage: 'ふっと、誰かに見つめられているような気がした。', standardDesc: '装備中の武器・鎧・指輪の呪いをすべて解除する。' },
  { index: 9, name: '怪物を作りだす巻き物', symbol: '?', useMessage: 'すぐ近くに怪物が現れた。', standardDesc: 'すぐ近くに怪物を1体出現させてしまう。' },
  { index: 10, name: '怪物を怒らせる巻き物', symbol: '?', useMessage: 'どこからか、かん高いうなり声が聞こえてくる。', standardDesc: 'その階にいるすべての怪物を起こして敵対させる。' },
  { index: 11, name: '魔法の地図の巻き物', symbol: '?', useMessage: 'おや、この巻き物には地図が書いてある！', standardDesc: '現在いる階の地形・部屋・階段をすべて明らかにする。' },
];

export const COMPENDIUM_POTIONS: CompendiumItemEntry[] = [
  { index: 0, name: '強さが増す水薬', symbol: '!', useMessage: '何だか、力がわいてくるぞ！', standardDesc: '強さ（Str）が1上昇する。' },
  { index: 1, name: '強さが元にもどる水薬', symbol: '!', useMessage: 'これはうまい！ からだがポカポカしてきた。', standardDesc: '毒などで下がった強さ（Str）を最大値まで回復する。' },
  { index: 2, name: '体力が回復する水薬', symbol: '!', useMessage: '気分がよくなった！', standardDesc: 'HPを回復する。満タン付近で飲むと最大HPが+1される。' },
  { index: 3, name: '体力がとても回復する水薬', symbol: '!', useMessage: 'とても気分がよくなった！', standardDesc: 'HPを大きく回復し、状態異常も和らげる。満タン付近で最大HP+2。' },
  { index: 4, name: '毒の水薬', symbol: '!', useMessage: 'この水薬は毒だった！', standardDesc: '強さ（Str）が1〜3下がる。' },
  { index: 5, name: '経験が増す水薬', symbol: '!', useMessage: '急に、強くなったような気がした。', standardDesc: '経験レベルが即座に1上がる。' },
  { index: 6, name: '目が見えなくなる水薬', symbol: '!', useMessage: '深い暗闇のとばりがあたりをおおってゆく。', standardDesc: '一定ターン周囲が見えなくなる。' },
  { index: 7, name: '幻覚をおこす水薬', symbol: '!', useMessage: 'ふにゃ？ 何もかもが虹色にみえるなあ？', standardDesc: '怪物や品物の見た目がランダムな文字に化けて見える。' },
  { index: 8, name: '遠くの怪物がわかる水薬', symbol: '!', useMessage: '不思議な気分におそわれたが、すぐに消えていった。', standardDesc: 'その階にいるすべての怪物の位置を感知する。' },
  { index: 9, name: '遠くのものがわかる水薬', symbol: '!', useMessage: '不思議な気分におそわれたが、すぐに消えていった。', standardDesc: 'その階に落ちているすべての品物の位置を感知する。' },
  { index: 10, name: '頭が混乱する水薬', symbol: '!', useMessage: '何だか酔っぱらいみたいな気分だ！', standardDesc: '一定ターン移動方向がランダムに乱れる。' },
  { index: 11, name: '空中に浮きあがる水薬', symbol: '!', useMessage: '体が宙に浮いてしまった！', standardDesc: '一定ターン宙に浮き、罠を回避できるが品物を拾えず階段も降りられない。' },
  { index: 12, name: '素早くなる水薬', symbol: '!', useMessage: '体が素早く動くようになった！', standardDesc: '一定ターン倍速で行動できる。' },
  { index: 13, name: '見えないものが見える水薬', symbol: '!', useMessage: 'う〜む、こけももジュースのような味がする。', standardDesc: '幽霊など透明な怪物が見えるようになり、盲目も治る。' },
];

export const COMPENDIUM_WANDS: CompendiumItemEntry[] = [
  { index: 0, name: '怪物を遠くに飛ばすつえ', symbol: '/', standardDesc: '当てた怪物を同じ階の別の場所へワープさせる。' },
  { index: 1, name: '怪物を遅くするつえ', symbol: '/', standardDesc: '当てた怪物の行動速度を半分にする。' },
  { index: 2, name: '怪物を混乱させるつえ', symbol: '/', standardDesc: '当てた怪物を混乱させ、不規則に動かせる。' },
  { index: 3, name: '怪物を見えなくするつえ', symbol: '/', standardDesc: '当てた怪物を透明にしてしまう。' },
  { index: 4, name: 'ほかの怪物にするつえ', symbol: '/', standardDesc: '当てた怪物をランダムな別の種類の怪物に変身させる。' },
  { index: 5, name: '怪物を素早くするつえ', symbol: '/', standardDesc: '当てた怪物を倍速にしてしまう。' },
  { index: 6, name: '眠らせるつえ', symbol: '/', standardDesc: '当てた怪物を眠らせて無力化する。' },
  { index: 7, name: '魔法のミサイルのつえ', symbol: '/', standardDesc: '魔法弾を放って遠距離の怪物にダメージを与える。' },
  { index: 8, name: '魔力を封じるつえ', symbol: '/', standardDesc: '当てた怪物の特殊能力（錆・毒・炎・盗み等）を無効化する。' },
  { index: 9, name: '役に立たないつえ', symbol: '/', standardDesc: '振っても何も起こらない外れの杖。' },
];

export const COMPENDIUM_RINGS: CompendiumItemEntry[] = [
  { index: 0, name: '身を隠す指輪', symbol: '=', standardDesc: '眠っている怪物を起こしにくくなる。' },
  { index: 1, name: 'テレポートする指輪', symbol: '=', standardDesc: '一定確率でランダムにテレポートしてしまう（呪われていることが多い）。' },
  { index: 2, name: '体力が復活する指輪', symbol: '=', standardDesc: '毎ターンHPが自然回復するが、満腹度の消費が増える。' },
  { index: 3, name: '食べものが長持ちする指輪', symbol: '=', standardDesc: '空腹になる速度を大きく遅らせる。' },
  { index: 4, name: '強さが増す指輪', symbol: '=', standardDesc: '装備中、強さ（Str）を修正値ぶん増減させる。' },
  { index: 5, name: '強さが減らない指輪', symbol: '=', standardDesc: '毒やがらがらへび等による強さ（Str）減少を防ぐ。' },
  { index: 6, name: '機敏になる指輪', symbol: '=', standardDesc: '装備中、攻撃の命中率とダメージを修正値ぶん増減させる。' },
  { index: 7, name: '飾りものの指輪', symbol: '=', standardDesc: '特殊効果はない（換金用）。' },
  { index: 8, name: '見えないものが見える指輪', symbol: '=', standardDesc: '装備中、常に幽霊など透明な怪物が見える。' },
  { index: 9, name: 'よろいが丈夫になる指輪', symbol: '=', standardDesc: '装備中、水ごけの怪物や水の罠による鎧の錆びを防ぐ。' },
  { index: 10, name: '隠れたものを見つける指輪', symbol: '=', standardDesc: '歩くだけで周囲の隠し扉や罠を自動探索しやすくなる。' },
];

export const COMPENDIUM_WEAPONS: CompendiumItemEntry[] = [
  { index: 0, name: '弓', symbol: ')', standardDesc: '装備すると「矢」を投げたときの威力と命中が大きく上がる。' },
  { index: 1, name: '投げ矢', symbol: ')', standardDesc: '軽量の投擲武器（基礎ダメージ 1d1）。' },
  { index: 2, name: '矢', symbol: ')', standardDesc: '弓を装備して放つと強力な遠距離武器になる（基礎 1d2）。' },
  { index: 3, name: '短剣', symbol: ')', standardDesc: '投擲にも向く軽量武器（基礎 1d3）。' },
  { index: 4, name: '手裏剣', symbol: ')', standardDesc: '高威力の投擲武器（基礎 1d4）。' },
  { index: 5, name: 'ほこ', symbol: ')', standardDesc: '初期装備のメイス（基礎 2d3）。扱いやすい。' },
  { index: 6, name: '長い剣', symbol: ')', standardDesc: '中盤〜終盤の主力近接武器（基礎 3d4）。' },
  { index: 7, name: '大きな剣', symbol: ')', standardDesc: '最強クラスの近接武器（基礎 4d5）。' },
];

export const COMPENDIUM_ARMORS: CompendiumItemEntry[] = [
  { index: 0, name: '革のよろい', symbol: ']', standardDesc: '基本守備力 2。錆びない特性を持つ。' },
  { index: 1, name: 'かたびら', symbol: ']', standardDesc: '基本守備力 3。初期装備のリングメイル。' },
  { index: 2, name: 'うろこのよろい', symbol: ']', standardDesc: '基本守備力 4。' },
  { index: 3, name: '鎖かたびら', symbol: ']', standardDesc: '基本守備力 5。' },
  { index: 4, name: '帯金のよろい', symbol: ']', standardDesc: '基本守備力 6。中〜終盤で頼れる防御力。' },
  { index: 5, name: '延金のよろい', symbol: ']', standardDesc: '基本守備力 6。帯金と同等の高い防御力。' },
  { index: 6, name: '鋼鉄のよろい', symbol: ']', standardDesc: '基本守備力 7。最強クラスの鎧。' },
];

export interface CompendiumTrapEntry {
  index: number;
  name: string;
  nameEn: string;
  triggerMessage: string;
  matchKeywords: string[];
  standardDesc: string;
}

export const COMPENDIUM_TRAPS: CompendiumTrapEntry[] = [
  {
    index: 0,
    name: '落し穴のわな',
    nameEn: 'Trap Door',
    triggerMessage: '急に床がくずれ、足元から落ちてしまった！',
    matchKeywords: ['落し穴のわな', '落とし穴', '急に床がくずれ'],
    standardDesc: '踏むと下の階へ強制的に落下する（浮遊中は回避可能）。',
  },
  {
    index: 1,
    name: '熊のわな',
    nameEn: 'Bear Trap',
    triggerMessage: '熊のわなにつかまった！',
    matchKeywords: ['熊のわな'],
    standardDesc: '足を取られて 4〜7 ターンのあいだ移動できなくなる。',
  },
  {
    index: 2,
    name: 'テレポートのわな',
    nameEn: 'Teleport Trap',
    triggerMessage: 'テレポートしてしまった！',
    matchKeywords: ['テレポートのわな', 'テレポートしてしまった'],
    standardDesc: '踏むと同じ階の別の場所へランダムに瞬間移動させられる。',
  },
  {
    index: 3,
    name: '毒矢のわな',
    nameEn: 'Poison Dart Trap',
    triggerMessage: '小さな投げ矢が飛んできて、肩にささった！',
    matchKeywords: ['毒矢のわな', '小さな投げ矢が飛んできて'],
    standardDesc: '1d6 ダメージを受け、40% の確率で強さ（Str）が 1 下がる。',
  },
  {
    index: 4,
    name: '催眠ガスのわな',
    nameEn: 'Sleeping Gas Trap',
    triggerMessage: '不思議なもやにつつまれ、眠り込んでしまった！',
    matchKeywords: ['催眠ガスのわな', '不思議なもやにつつまれ'],
    standardDesc: '数ターンのあいだ眠り込み、周囲の怪物に対して無防備になる。',
  },
  {
    index: 5,
    name: '水のわな',
    nameEn: 'Rust Trap',
    triggerMessage: '頭の上から大量の水が降ってきた！',
    matchKeywords: ['水のわな', '頭の上から大量の水が降ってきた'],
    standardDesc: '着用中の金属製よろいが錆びて守備力が 1 下がる（革・保護済みは安全）。',
  },
];

