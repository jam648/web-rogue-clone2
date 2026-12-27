/**
 * ohtaDoc.ts
 * Complete original Japanese manual by Jun Ohta (separated from index.html for maintainability)
 * Original text is preserved verbatim; styling is unified across all tabs and documentation modals.
 */
export const OHTA_DOC_TABS_HTML = `
<!-- Tab 1: Intro & Story -->
        <div id="tab-intro" class="ohta-tab-content space-y-4">
          <div class="bg-gray-950/75 p-4 rounded-lg border border-gray-800 space-y-1.5">
            <h4 class="text-xs font-bold text-amber-300 tracking-wider">【概要】</h4>
            <p class="text-xs sm:text-sm leading-7 text-gray-300">
              日本語版ローグ・クローンはＭＳ－ＤＯＳのもとで実行できるキャラクター・オリエンテッドなアドベンチャー＆ファンタジー・ゲームであり、バークレイ版ＵＮＩＸに含まれているローグ５．３とほぼ同様の機能を持つクローンである。ここでは日本語版ローグ・クローンで遊ぶための方法、またいくつかのヒントを述べていく。
            </p>
          </div>

          <h3 class="text-sm sm:text-base font-bold text-amber-300 border-b border-gray-800 pb-1.5">１．ゲームシナリオ（背景と進行）</h3>

          <blockquote class="bg-gray-950/80 border border-gray-800 border-l-2 border-l-amber-500/80 rounded-lg p-4 text-xs sm:text-sm text-gray-200 leading-7 space-y-3">
            <p>
              『君はある地方の戦士訓練学校での数年間を終えたばかりである。多くの汗と試練をくぐり抜け、とうとう訓練を終了した君は、いつでも危険な冒険へと旅発つ心の準備ができている。訓練学校の教師は、君の腕前を試すために君を運命の洞窟へ送り込むことにした。君に課せられた試練は、イェンダーの魔除けを手に入れて戻ることである。成功のあかつきには、君は名誉ある地方戦士協会の一員となることができる。さらに、洞窟から持ち帰った財宝はすべて自分の物とすることができるのだ。
            </p>
            <p>
              冒険の旅に備え、はるか遠くにあるダークマウンテンに棲むドラゴンから奪い取って来たといわれる魔法のかけられたほこ、弓、そして１束の矢が君に与えられた。君はまた、森に棲む妖精が作ったかたびらを身にまとい、洞窟にたどりつくまでの食糧を持った。家族と友人に最後の別れを告げると、君は道を向かった。
            </p>
            <p>
              洞窟へ出発してから数日のあいだ何事もなく旅を続けたのちに、君はようやく運命の洞窟への入口となる古代の廃虚にたどりついた。夜も更けていたので、君は洞窟の入口を宿と決め、その晩は夜空の下で眠った。一夜が明けると、君は武器を集め、かたびらを身にまとい、残り少ない食事を取り、そして洞窟へと降りていった‥‥。』
            </p>
            <div class="text-right text-xs text-gray-400 pt-1">
              ‥‥‥オリジナルのローグについての論文「『運命の洞窟』への招待」より
            </div>
          </blockquote>

          <div class="space-y-3 leading-7 text-gray-300">
            <p>
              このゲームの目的は、運命の洞窟を探検して怪物たちと戦いながら、地下２５階より深いどこかにあるイェンダーの魔除けを探し出し、それを持って地上に戻ってくることである。
            </p>
            <p>
              地下深く続いている洞窟には、各階にいくつかの部屋とそれらを結ぶ通路がある。洞窟の各階は、それぞれの階に１つだけ存在する階段によって結ばれている。初め、これらの部屋や通路はどこにあるかわからない。この中を歩き回ってどこに何があるかを探検するのがプレイヤーの役目である。プレイヤーは各階を探し回りながら階段により地下へと降りてゆかねばならない。ちなみに、各階のマップはゲームごとに異なっているので、書き留めておいても無意味である。
            </p>
            <p>
              部屋や通路にはプレイヤーを倒そうと待ち構えた怪物たちがうろついている。怪物にはいろいろな種類があり、それぞれ異なった方法で攻撃してくる。プレイヤーは戦闘コマンドによってこれらの怪物たちと戦いながら経験を積み、強くなっていかなければならない。
            </p>
            <p>
              また、部屋や通路にはいろいろなものが落ちている。ゲームのスコアに直結する金塊や、ゲームを続けるために必要な食糧（空腹なまま歩き回るとプレイヤーは死んでしまう）、その他にもいろいろな魔力を持った品物がある。これらの品物は拾うことができ、拾い上げた品物はプレイヤーが持ち歩いている袋の中にしまわれる。この持ち物を上手に利用することによって怪物たちとの戦いを有利に進めることができる。また、倒した怪物が品物を持っていることもある。
            </p>
          </div>
        </div>

        <!-- Tab 2: Screen Layout -->
        <div id="tab-screen" class="ohta-tab-content space-y-4 hidden">
          <h3 class="text-sm sm:text-base font-bold text-amber-300 border-b border-gray-800 pb-1.5">２．画面配置</h3>
          <p class="leading-7 text-gray-300">
            画面最下行はプレイヤーの現在状態を表している。以下はその説明である。
          </p>
          <div class="space-y-2.5 bg-gray-950/75 p-4 rounded-lg border border-gray-800 text-xs sm:text-sm leading-6">
            <p><span class="inline-block font-bold text-amber-300 mr-1.5">階:</span>現在、洞窟の地下何階にいるかを表す。</p>
            <p><span class="inline-block font-bold text-amber-300 mr-1.5">金塊:</span>今までに拾った金塊の数を表す。</p>
            <p><span class="inline-block font-bold text-amber-300 mr-1.5">体力:</span>体力の現在値と上限値。どれだけダメージを受けると死ぬかを表す。怪物の攻撃を受けるたびにその値は減って行く。休んでいれば体力は回復する。括弧の中の数値は体力の上限値を表している。</p>
            <p><span class="inline-block font-bold text-amber-300 mr-1.5">強さ:</span>強さの現在値と上限値。これは３と３１の間の数である。この数値が大きいほど、プレイヤーの攻撃力は増す。括弧の中の数値はこれまでに得た最大の強さを表している。</p>
            <p><span class="inline-block font-bold text-amber-300 mr-1.5">守備:</span>現在着ているよろいの守備力。この数値が大きいほど怪物の攻撃に耐えることができる。</p>
            <p><span class="inline-block font-bold text-amber-300 mr-1.5">経験:</span>これら２つの数値はプレイヤーの現在の経験レベルと経験値を示している。プレイヤーが何かをするたびに経験値が上がる。経験値がある値に達すると次の経験レベルに進むことができる。経験を積めば積むほどプレイヤーの戦いの腕が上がり、また魔力による攻撃に耐えられるようになる。</p>
            <p><span class="inline-block font-bold text-amber-300 mr-1.5">空腹／飢餓:</span>さらに、プレイヤーが空腹状態にあるときには最下行の右端に『空腹』あるいは『飢餓』の表示が現れることもある。</p>
          </div>

          <p class="leading-7 text-gray-300">
            画面最上行はメッセージを表示するために使われる。『［続く］』というメッセージが表示されたときは、メッセージの続きがある。これを読むためにはスペースを打てばよい。
          </p>
          <p class="leading-7 text-gray-300">
            それ以外の部分はその階のマップである。画面上の文字は以下に示す意味を持っている。
          </p>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs bg-gray-950/75 p-4 rounded-lg border border-gray-800">
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">@</code><span>プレイヤー</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">- |</code><span>部屋を囲む壁</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">+</code><span>入口・出口のドア</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">.</code><span>部屋の床</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">#</code><span>部屋間の通路</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">*</code><span>金塊</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">)</code><span>武器</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">]</code><span>よろいかたびら</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">!</code><span>魔法の水薬</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">?</code><span>魔法の巻き物</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">=</code><span>魔法の指輪</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">/</code><span>魔法の杖</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">^</code><span>わな (通常は隠れている)</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">%</code><span>階段</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">:</code><span>食糧</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">,</code><span>イェンダーの魔除け</span></div>
            <div class="flex items-center gap-2"><code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold">A-Z</code><span>さまざまな怪物たち</span></div>
          </div>
        </div>

        <!-- Tab 3: Complete Unabridged Commands -->
        <div id="tab-commands" class="ohta-tab-content space-y-4 hidden">
          <h3 class="text-sm sm:text-base font-bold text-amber-300 border-b border-gray-800 pb-1.5">３．コマンド</h3>
          <p class="text-xs sm:text-sm leading-7 text-gray-300">
            ローグでは、１～３文字のコマンドを入力することによってゲームを進める。ほとんどのコマンドは、繰り返しの回数を指定することができる（例えば『１０ｈ』と打つと、左に１０カラム移動する）。回数が意味を持たないコマンドでは、回数は無視される。コマンドを途中でキャンセルしたいときにはエスケープキーを打てばよい。以下の説明の中で &lt;方角&gt; には『ｈｊｋｌｙｕｍｎ』のいずれか１文字を入力する。また &lt;持ち物&gt; にはプレイヤーが現在持ち歩いている持ち物を表わす１文字のアルファベットを入力する。（『＊』を入力すれば、指定できる持ち物のリストが表示されるので、その中から選んで入力することができる。）また、以下の説明の中で『＾』はコントロールキーを表している。すなわち、『＾Ｈ』はコントロールキーを押しながら『Ｈ』を押すことを意味している。
          </p>

          <div class="divide-y divide-gray-800/80 bg-gray-950/75 px-4 py-1 rounded-lg border border-gray-800 text-xs sm:text-sm leading-6">
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">?</code>
              <p class="text-gray-300 mt-1">ヘルプコマンド。すべてのコマンドのリストを表示する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">/ &lt;文字&gt;</code>
              <p class="text-gray-300 mt-1">マップ上の文字が何を表しているかを教えてくれる。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">h, H, ^H</code>
              <p class="text-gray-300 mt-1">左に移動する。プレイヤーが１つ左に移動する。大文字の場合は、何かにぶつかるまで左に移動する。これはすべての移動コマンドに共通である（例えば、『Ｊ』は『ｊ』の方向に走ることを意味する）。また『コントロール』＋『ｈ』では、プレイヤーは何かのそばを通るか、または壁にぶつかるまで移動を続ける。これもすべての移動コマンドに共通である。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">j</code>
              <p class="text-gray-300 mt-1">下に移動する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">k</code>
              <p class="text-gray-300 mt-1">上に移動する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">l</code>
              <p class="text-gray-300 mt-1">右に移動する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">y</code>
              <p class="text-gray-300 mt-1">左上に移動する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">u</code>
              <p class="text-gray-300 mt-1">右上に移動する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">b</code>
              <p class="text-gray-300 mt-1">左下に移動する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">n</code>
              <p class="text-gray-300 mt-1">右下に移動する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">t &lt;方角&gt; &lt;持ち物（武器）&gt;</code>
              <p class="text-gray-300 mt-1">指定した方角に指定した持ち物を投げる。例えば『ｔｈｅ』は持ち物『ｅ』を左に投げる。 (throw)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">f &lt;方角&gt;</code>
              <p class="text-gray-300 mt-1">指定した方角に接している怪物と、どちらかが死にそうになるまで戦う。 (fight)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">F &lt;方角&gt;</code>
              <p class="text-gray-300 mt-1">指定した方角に接している怪物と、どちらかが死ぬまで戦う。 (fight)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">m &lt;方角&gt;</code>
              <p class="text-gray-300 mt-1">指定した方角に１つ移動するが、そこに何かが落ちていても拾わない。 (move)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">z &lt;方角&gt; &lt;持ち物（杖）&gt;</code>
              <p class="text-gray-300 mt-1">指定した方角に杖を向け、発射する。 (zap)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">^ &lt;方角&gt;</code>
              <p class="text-gray-300 mt-1">指定した方角に接しているわなの種類を教えてくれる。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">s</code>
              <p class="text-gray-300 mt-1">プレイヤーのすぐ隣の場所にわなあるいは隠されたドアがあるかどうかを調べる。何十回も調べなければみつけることができないわなやドアもある。 (search)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">&gt;</code>
              <p class="text-gray-300 mt-1">階段の上に立っているとき、その階段を降りる。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">&lt;</code>
              <p class="text-gray-300 mt-1">階段の上に立っているとき、その階段を上がる。イェンダーの魔除けを持っていない限り、階段を上がることはできない。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">.</code>
              <p class="text-gray-300 mt-1">休む。何かを待ったり、体力を回復するために使うことができる。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">,</code>
              <p class="text-gray-300 mt-1">何かの上に立っているときに、その足元にあるものを拾い上げる。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">i</code>
              <p class="text-gray-300 mt-1">これは持ち物を調べるコマンドであり、プレイヤーが袋の中に持ち歩いているもののリストを表示する。 (inventory)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">I &lt;持ち物&gt;</code>
              <p class="text-gray-300 mt-1">指定した持ち物だけを調べる。袋の中にある１種類のものだけを見る。 (inventory)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">q &lt;持ち物（水薬）&gt;</code>
              <p class="text-gray-300 mt-1">持ち物の中の水薬を飲む。 (quaff)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">r &lt;持ち物（巻き物）&gt;</code>
              <p class="text-gray-300 mt-1">持ち物の中の巻き物を読む。 (read)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">e &lt;持ち物（食糧）&gt;</code>
              <p class="text-gray-300 mt-1">持ち物の中の食糧を食べる。 (eat)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">w &lt;持ち物（武器）&gt;</code>
              <p class="text-gray-300 mt-1">武器を持ち換える。呪いのかかった武器を持ち換えることはできない。 (wield)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">W &lt;持ち物（よろい）&gt;</code>
              <p class="text-gray-300 mt-1">よろいを着る。一度に着ることができるよろいは１つだけである。よろいを着るためにはある程度の時間が掛かる。 (wear)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">T &lt;持ち物（よろい）&gt;</code>
              <p class="text-gray-300 mt-1">よろいを脱ぐ。呪いのかかったよろいを脱ぐことはできない。よろいを脱ぐためにはある程度の時間が掛かる。 (take off)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">P &lt;持ち物（指輪）&gt;</code>
              <p class="text-gray-300 mt-1">指輪をはめる。両方の手に１つずつ指輪をすることができる。１つも指輪をしていないときには、どちらの手にはめるか聞いてくるので『ｌ（左）』または『ｒ（右）』入力する。どちらかに指輪をしているときには、指輪をしていない方の手にはめられる。また、プログラムはプレイヤーが右手で剣を持つものと仮定している。 (put on)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">R &lt;持ち物（指輪）&gt;</code>
              <p class="text-gray-300 mt-1">指輪をはずす。１つの指輪だけをしているときにはそれがはずされる。２つの指輪をしているときにはどちらをはずすか聞いてくるので『ｌ（左）』または『ｒ（右）』を入力する。また、呪いのかかった指輪をはずすことはできない。 (remove)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">d &lt;持ち物&gt;</code>
              <p class="text-gray-300 mt-1">指定した持ち物を落とす。袋から１つの持ち物を取り出して床に置く。１つの場所には１つのものしか置くことができない。呪われた武器、よろい、指輪を身につけているとき、それを落とすことはできない。 (drop)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">c &lt;持ち物&gt; &lt;呼び名‥‥‥&gt;</code>
              <p class="text-gray-300 mt-1">指定した持ち物に呼び名をつける。袋の中の持ち物が何であるかを憶えておきたいとき、このコマンドでその持ち物に名前をつけることができる。これは通常、水薬、巻き物、指輪、杖を拾ったあとで、それが何であるかわかったとき、あるいは袋の中のどの剣を手に持っていたのか憶えておきたいときに使う。 (call)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">D &lt;文字&gt;</code>
              <p class="text-gray-300 mt-1">これまでに効果が明らかになった品物を表示する。このコマンドはどの種類の品物を調べたいかを聞いてくる。『＊』を入力すればすべての品物について表示を行い、また、ある種類の品物を表わす文字を入力すれば（例えば水薬なら『！』）、その種類に属する品物のなかでどれの効果が明らかになっているか（すなわち、それが何か）を表示する。 (discovered)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">o</code>
              <p class="text-gray-300 mt-1">オプションを表示、設定する。 (option)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">^R</code>
              <p class="text-gray-300 mt-1">画面を書き直す。画面が乱れたときに使う。 (redraw)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">^P</code>
              <p class="text-gray-300 mt-1">直前のメッセージを再表示する。読めないうちにメッセージが消えてしまったときに便利である。 (previous)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">!</code>
              <p class="text-gray-300 mt-1">コマンドプロンプト／シェルを実行する。『ｅｘｉｔ』コマンドでローグに戻ることができる。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">Q</code>
              <p class="text-gray-300 mt-1">ゲームを途中で終了する。本当に終了してよいか聞いてくるので、よければ『ｙ』を入力する。 (quit)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">S</code>
              <p class="text-gray-300 mt-1">ゲームをファイルにセーブして終了する。 (save)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">v</code>
              <p class="text-gray-300 mt-1">ローグのバージョン番号を表示する。 (version)</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">)</code>
              <p class="text-gray-300 mt-1">現在手に持っている武器を表示する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">]</code>
              <p class="text-gray-300 mt-1">現在着ているよろいを表示する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">=</code>
              <p class="text-gray-300 mt-1">現在つけている指輪を表示する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">@</code>
              <p class="text-gray-300 mt-1">プレイヤーの現在状態を表す行を再表示する。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">a</code>
              <p class="text-gray-300 mt-1">直前のコマンドを繰り返す。</p>
            </div>
            <div class="py-2.5">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs">%</code>
              <p class="text-gray-300 mt-1">現在の画面をファイルにセーブする。</p>
            </div>
          </div>
        </div>

        <!-- Tab 4: Monsters & Combat -->
        <div id="tab-monsters" class="ohta-tab-content space-y-4 hidden">
          <h3 class="text-sm sm:text-base font-bold text-amber-300 border-b border-gray-800 pb-1.5">４．怪物たち、および戦闘</h3>
          <div class="space-y-3 leading-7 text-gray-300">
            <p>
              洞窟の中にはさまざまな怪物たちがうろついており、これらの怪物たちとの戦いを避けることはできない。怪物の攻撃パターンは大きく分けて２つある。プレイヤーの姿を目にするとただちに立ち向かってくるものと、プレイヤーが攻撃しない限り向かってこないものである。また、怪物の強さもさまざまであり、一般的には深い階にいる怪物ほど攻撃力が強い。ほとんどの怪物は、すぐ隣の位置にいない限りは攻撃してくることはない。
            </p>
            <p>
              怪物と戦うための普通の手段は武器を使うことである。武器は手に持って戦うこともできれば、怪物に投げつけることもできる。武器を手に持ったまま怪物と戦うためには、怪物と接する位置で怪物のいる方角に進もうとすればよい。武器を投げる場合には遠く離れていても攻撃することができる。いずれの方法でも、攻撃できる方向はプレイヤーの周囲８方向のみである。
            </p>
          </div>
        </div>

        <!-- Tab 5: Objects & Equipment (Full Unabridged) -->
        <div id="tab-items" class="ohta-tab-content space-y-4 hidden">
          <h3 class="text-sm sm:text-base font-bold text-amber-300 border-b border-gray-800 pb-1.5">５．品物</h3>
          <div class="space-y-3 leading-7 text-gray-300">
            <p>
              洞窟の中で見つけたものは、その上を歩けば拾うことができる。拾った品物はプレイヤーが持ち歩いている袋の中にしまわれ、何を拾ったかメッセージが表示される。ただし、プレイヤーが持ち歩くことができる品物には限りがある。持ち物が多すぎる場合にはローグはその旨を表示し、品物を拾わない。
            </p>
            <p>
              袋の中の持ち物はさまざまなコマンドで使うことができる。持ち物にはそれを識別するための１文字のアルファベットが付けられており、使う持ち物はそのアルファベットで指定する。このアルファベットの代わりに『＊』を指定すれば、指定できる持ち物のリストを見ることができ、その中から選ぶことができる。
            </p>
            <p>
              それぞれの品物には名前が付いている。よろいや武器はその名前を見れば種類がわかる。しかし、巻き物はそのタイトルによって、また水薬はその色によって名前が付けられており、使ってみるまでその種類はわからない。このタイトルや色はゲームごとに変わるので、予測することができない。しかし、１回のゲームの間は、同じ名前の品物は同じ種類のものである。
            </p>
            <p>
              巻き物や水薬は１回使うとその効果がわかり、次に拾ったときにはその効果を表す名前が付いてくる。しかし、杖などのように簡単には効果がわからないものについてはそのようなことはない。効果がわかったならば、『呼び名を付ける』コマンドによって名前を付けておくのがよい。
            </p>
          </div>

          <div class="divide-y divide-gray-800/80 bg-gray-950/75 px-4 py-1 rounded-lg border border-gray-800 text-xs sm:text-sm leading-6">
            <div class="py-3 space-y-1.5">
              <h4 class="font-bold text-amber-300">（１）武器</h4>
              <p class="text-gray-300">武器を使うためには、それを手に持っていなければならない。弓を使って矢を射るためには、まず弓を『手に持ち』、それから矢を『投げる』必要がある。１度にはただ１つの武器しか手に持つことはできない。武器は魔法がかかっていることや呪われていることがある。魔法がかかっている武器は強く、呪われている武器は弱いのが普通である。また、手に持っている武器が呪われているときは武器を持ち換えることはできない。なお、持ち物を調べるコマンドによる表示は次の意味を持つ。</p>
              <div class="font-mono text-xs bg-gray-900/90 text-amber-200 px-3 py-1.5 rounded border border-gray-800 inline-block">（当たり易さ，当たったときの強さ）武器名</div>
              <p class="text-gray-300">武器を使うためのコマンドは『ｗ（手に持つ）』と『ｔ（投げる）』である。</p>
            </div>

            <div class="py-3 space-y-1.5">
              <h4 class="font-bold text-amber-300">（２）よろい</h4>
              <p class="text-gray-300">よろいは怪物の攻撃から身を守る働きを持つ。そのためにはよろいを着ている必要がある。よろいは１度に１つだけしか身につけることができないので、よろいを着るためには、まず現在着ているよろいを脱がなければならない。また、よろいを着たり脱いだりするにはある程度の時間が掛かる。よろいには魔法がかかっていることや呪われていることがある。魔法がかかっているよろいは強く、呪われているよろいは弱いのが普通である。また、着ているよろいが呪われているときは、脱ぐことはできない。よろいはその種類によって基本的な守備力が異なる。以下はそのリストである。数値が大きいほど、守備力は強い。</p>
              <div class="font-mono text-xs bg-gray-900/90 text-gray-200 px-3 py-2 rounded border border-gray-800">
                なし: 0 / 革のよろい: 2 / かたびら: 3 / うろこのよろい: 4 / 鎖かたびら: 5 / 帯金のよろい・延金のよろい: 6 / 鋼鉄のよろい: 7
              </div>
              <p class="text-gray-300">なお、持ち物を調べるコマンドによる表示は次の意味を持つ。</p>
              <div class="font-mono text-xs bg-gray-900/90 text-amber-200 px-3 py-1.5 rounded border border-gray-800 inline-block">（基本守備力からの差）よろいの種類［守備力の合計］</div>
              <p class="text-gray-300">よろいを使うためのコマンドは『Ｗ（着る）』および『Ｔ（脱ぐ）』である。</p>
            </div>

            <div class="py-3 space-y-1.5">
              <h4 class="font-bold text-amber-300">（３）巻き物</h4>
              <p class="text-gray-300">巻き物には魔法の力を持った呪文が書かれており、それを読むと奇跡が起こると言われている。巻き物には見知らぬ国の言葉で書かれたタイトルがつけられている。また、巻き物は１度読むと消えてしまう。巻き物を使うためのコマンドは『ｒ（読む）』である。</p>
            </div>

            <div class="py-3 space-y-1.5">
              <h4 class="font-bold text-amber-300">（４）水薬</h4>
              <p class="text-gray-300">当然のことながら水薬はそれを飲んだ者の体に何らかの影響を与える液体である。水薬の種類はその色で区別される。また、水薬は１度飲んでしまうとなくなる。水薬を使うためのコマンドは『ｑ（飲む）』である。</p>
            </div>

            <div class="py-3 space-y-1.5">
              <h4 class="font-bold text-amber-300">（５）杖</h4>
              <p class="text-gray-300">杖は木や金属でできており、その種類は杖の材質で区別される。これらの杖は魔法の力を持っていて、ある方角に向けて発射することにより、遠く離れたものに影響を与えることができる。ただし、杖に込められている魔法には限りがあり、使い果たしてしまうとただの棒になってしまう。なお、持ち物を見るコマンドによる表示は次の意味を持つ。</p>
              <div class="font-mono text-xs bg-gray-900/90 text-amber-200 px-3 py-1.5 rounded border border-gray-800 inline-block">杖の種類［残り使用回数］</div>
              <p class="text-gray-300">杖を使うためのコマンドは『ｚ（撃つ）』である。</p>
            </div>

            <div class="py-3 space-y-1.5">
              <h4 class="font-bold text-amber-300">（６）指輪</h4>
              <p class="text-gray-300">指輪は何らかの魔力を持っている。この魔力は使い果たすことがないので、うまく使えば非常に役に立つ。指輪は両方の手に１つずつはめることができる。ローグのプレイヤーは必ず右利きであると言われている。また、指輪には魔法がかかっていることや呪われていることがあり、呪われている指輪は逆効果を持ち、はずすこともできない。さらに、ほとんどの指輪はつけていると食糧の消費が速くなる。その率は指輪の種類によってさまざまである。指輪の種類は、はめ込まれた宝石によって区別される。なお、持ち物を調べるコマンドによる表示は次の意味を持つ。</p>
              <div class="font-mono text-xs bg-gray-900/90 text-amber-200 px-3 py-1.5 rounded border border-gray-800 inline-block">（効果の強さ）指輪の種類</div>
              <p class="text-gray-300">指輪を使うためのコマンドは『Ｐ（はめる）』および『Ｒ（はずす）』である。</p>
            </div>

            <div class="py-3 space-y-1.5">
              <h4 class="font-bold text-amber-300">（７）食糧</h4>
              <p class="text-gray-300">冒険を続けるためには食糧が必要である。長いあいだ食事をしないでいると体がだんだん弱ってきて、ついにはプレイヤーは死んでしまう。食糧を使うためのコマンドは『ｅ（食べる）』である。</p>
            </div>
          </div>
        </div>

        <!-- Tab 6: Options -->
        <div id="tab-options" class="ohta-tab-content space-y-4 hidden">
          <h3 class="text-sm sm:text-base font-bold text-amber-300 border-b border-gray-800 pb-1.5">６．オプション</h3>
          <p class="leading-7 text-gray-300">
            ローグには、ゲームの振舞いをさまざまに変えるために一連のオプションが用意されている。オプションを設定するには２通りの方法がある。１つはゲームの開始前に環境変数によって設定する方法であり、もう１つはゲーム中にオプションコマンド（<code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono text-xs">o</code>）で設定する方法である。
          </p>
          <div class="divide-y divide-gray-800/80 bg-gray-950/75 px-4 py-1 rounded-lg border border-gray-800 text-xs sm:text-sm leading-6">
            <div class="py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs w-fit shrink-0">jump</code>
              <span class="text-gray-300">移動コマンドを実行したとき、移動が終了するまで表示を行わない。</span>
            </div>
            <div class="py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs w-fit shrink-0">passgo</code>
              <span class="text-gray-300">部屋と部屋を結ぶ通路を移動するとき、曲がり角で止まらない。</span>
            </div>
            <div class="py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs w-fit shrink-0">tombstone</code>
              <span class="text-gray-300">プレイヤーが死んでしまったときに墓標を表示する。</span>
            </div>
            <div class="py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs w-fit shrink-0">color</code>
              <span class="text-gray-300">ゲームマップをカラーで表示する。</span>
            </div>
            <div class="py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs w-fit shrink-0">fruit</code>
              <span class="text-gray-300">好物のくだものの名前。</span>
            </div>
            <div class="py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
              <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono font-bold text-xs w-fit shrink-0">name</code>
              <span class="text-gray-300">プレイヤーのニックネーム。最高得点のリストに載るときに使用される。</span>
            </div>
          </div>
        </div>

        <!-- Tab 7: Scoring & Bibliography -->
        <div id="tab-scoring" class="ohta-tab-content space-y-4 hidden">
          <h3 class="text-sm sm:text-base font-bold text-amber-300 border-b border-gray-800 pb-1.5">７．スコア</h3>
          <div class="space-y-3 leading-7 text-gray-300">
            <p>
              ローグでは、ゲームが終了したときにトップ１０のスコアを表示する。現在のゲームの結果がトップ１０にランクされた場合には、そのスコアが反転表示される。
            </p>
            <p>
              ゲームのスコアは、ゲーム終了時にプレイヤーが持っている金額で決まる。『ｑ』コマンドでゲームを終了したときにはその金額すべてが得点になる。しかし、怪物との戦いに敗れてゲームが終了したときは、プレイヤーの亡きがらを近親者に送り届ける手数料として、洞窟の中の葬儀屋が１０％を徴収することになっている。このため金額すべてが得点になるわけではない。
            </p>
          </div>
          <div class="bg-gray-950/75 p-4 rounded-lg border border-gray-800 text-xs sm:text-sm leading-6 space-y-1.5">
            <h4 class="font-bold text-amber-300">８．参考文献</h4>
            <p class="text-gray-300">・A Guide to the Dungeons of Doom (4.3 BSD) - Michael C. Toy / Kenneth C. R. C. Arnold<br />・ローグハンドブック（ゲームハンドブックシリーズ－３） - 竹山正寿・木村信行・太田昌孝著 株式会社ビー・エヌ・エヌ 発行</p>
          </div>
        </div>
`;
