/**
 * historyDoc.ts
 * Rogue Clone II history timeline content (unified with ohtaDoc & manual modals)
 */
export const HISTORY_TIMELINE_HTML = `
        <div class="space-y-3.5">
          <!-- Timeline Item 1 -->
          <section class="space-y-2 bg-gray-950/75 p-4 rounded-lg border border-gray-800 border-l-2 border-l-amber-500/80">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-700/70">1980年</span>
              <h3 class="text-sm font-bold text-gray-100">オリジナル『Rogue』の誕生 (BSD UNIX)</h3>
            </div>
            <p class="text-gray-300 text-xs sm:text-sm leading-7">
              カリフォルニア大学バークレー校（UCB）にて、Michael Toy、Kenneth Arnold、Glenn Wichman らの手によって開発されました。端末制御ライブラリ <code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono text-xs">curses</code> を駆使し、ASCII文字のみでダンジョン・怪物・品物を表現する画期的な RPG として誕生しました。
            </p>
            <p class="text-gray-400 text-xs sm:text-sm leading-7">
              「入るたびに形が変わるランダムダンジョン」「ターン制」「死んだら最初から（パーマデス）」という、現在『ローグライク』と呼ばれるジャンルのすべての基本概念を確立しました。また、vi エディタのカーソル移動（<code class="px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-amber-300 font-mono text-xs">hjkl</code>）をそのまま操作系に採用していたことから、プログラマの運指練習用としても世界中の大学・研究機関で熱狂的にプレイされました。
            </p>
          </section>

          <!-- Timeline Item 2 -->
          <section class="space-y-2 bg-gray-950/75 p-4 rounded-lg border border-gray-800 border-l-2 border-l-amber-500/80">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-700/70">1986〜1988年</span>
              <h3 class="text-sm font-bold text-gray-100">Timothy Stoehr 氏による『Rogue Clone』再実装</h3>
            </div>
            <p class="text-gray-300 text-xs sm:text-sm leading-7">
              当時、オリジナル版 Rogue のソースコードは非公開の商業扱いとなり、UNIX への同梱が停止されました。Rogue の魅力に取り憑かれた Timothy Stoehr 氏が、オリジナル版の仕様や画面の挙動を一から C 言語で再実装し、PDS (Public Domain Software) として公開したのが『Rogue Clone』です。
            </p>
          </section>

          <!-- Timeline Item 3 -->
          <section class="space-y-2 bg-gray-950/75 p-4 rounded-lg border border-gray-800 border-l-2 border-l-amber-500/80">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-700/70">1988〜1989年</span>
              <h3 class="text-sm font-bold text-gray-100">太田純 氏による『日本語版ローグ・クローンII』とパソコン通信ブーム</h3>
            </div>
            <p class="text-gray-300 text-xs sm:text-sm leading-7">
              太田純 氏が『Rogue Clone II』のメッセージを美しい日本語にローカライズし、PC-9801 / MS-DOS 向けに移植しました。大学・企業間パケット通信網 JUNET および草創期のパソコン通信（NIFTY-Serve 等）で公開され、広く知られるようになりました。
            </p>
            <p class="text-gray-400 text-xs sm:text-sm leading-7">
              翌1989年には、エスケープシーケンスによるカラー表示に対応した『ローグ・クローン２』が発表されました。親しみやすい日本語と絶妙なゲームバランスが絶大な支持を集め、日本国内で爆発的なローグブームが巻き起こりました。この太田純 氏の日本語版が、後にチュンソフトの『トルネコの大冒険』や『風来のシレン』をはじめとする「不思議なダンジョン」シリーズを生み出す直接的な原動力となりました。
            </p>
          </section>

          <!-- Timeline Item 4 -->
          <section class="space-y-2 bg-gray-950/75 p-4 rounded-lg border border-gray-800 border-l-2 border-l-amber-500/80">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-700/70">1990〜2000年代</span>
              <h3 class="text-sm font-bold text-gray-100">データ分離版・メンテナンス・UTF-8化への進化</h3>
            </div>
            <ul class="text-gray-300 text-xs sm:text-sm leading-7 space-y-1.5 list-disc list-inside">
              <li><b class="text-amber-200">データ分離版（伊藤康史 氏）:</b> メッセージや品物データをソースコードから外部データ化し、拡張性を向上させました。</li>
              <li><b class="text-amber-200">rogueclone2s（FUNABARA Masao 氏）:</b> 各種バグ修正と近代的な C コンパイラへの対応メンテナンスを行いました。</li>
              <li><b class="text-amber-200">UTF-8完全対応版（Naohiro Aota 氏、鈴木維一郎 氏）:</b> 現代の Linux / macOS / 64bit OS 環境で動作するよう、ソースとリソース全般を UTF-8 に刷新しました。</li>
            </ul>
          </section>

          <!-- Timeline Item 5 -->
          <section class="space-y-2 bg-gray-950/75 p-4 rounded-lg border border-gray-800 border-l-2 border-l-amber-500/80">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-700/70">2026年</span>
              <h3 class="text-sm font-bold text-gray-100">Webブラウザ版の公開</h3>
            </div>
            <p class="text-gray-300 text-xs sm:text-sm leading-7">
              原典のゲームバランスや乱数仕様はそのままに、現代の Web ブラウザからインストール不要で気軽に遊べるようにした拙作（WebAssembly + TypeScript）です。
            </p>
            <p class="text-gray-400 text-xs sm:text-sm leading-7">
              モダンタイルとクラシック ASCII の切り替えをはじめ、マウス・タッチでの直感操作や追従ズーム、階層連動の BGM/SE、モンスター・品物図鑑、実績、リザルトカードなどに対応しています。
            </p>
          </section>
        </div>
`;
