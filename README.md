# Web版 Rogue Clone II (日本語版 運命の洞窟)

[![Deploy to GitHub Pages](https://github.com/jam648/web-rogue-clone2/actions/workflows/deploy.yml/badge.svg)](https://github.com/jam648/web-rogue-clone2/actions/workflows/deploy.yml)
[![License: BSD-3-Clause](https://img.shields.io/badge/License-BSD--3--Clause-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebAssembly](https://img.shields.io/badge/WebAssembly-Asyncify-654FF0.svg?logo=webassembly&logoColor=white)](https://webassembly.org/)

```text
 ____                         ____ _                  ___ ___ 
|  _ \ ___   __ _ _   _  ___ / ___| | ___  _ __   ___  |_ _|_ _|
| |_) / _ \ / _` | | | |/ _ \ |   | |/ _ \| '_ \ / _ \  | | | | 
|  _ < (_) | (_| | |_| |  __/ |___| | (_) | | | |  __/  | | | | 
|_| \_\___/ \__, |\__,_|\___|\____|_|\___/|_| |_|\___| |___|___|
            |___/      - 日本語版 運命の洞窟 -
```

『**Rogue Clone II (5.4.4J)**』の C 言語コアエンジンを、WebAssembly (Asyncify) と TypeScript によりブラウザ向けに移植した Web アプリケーションです。

PC・スマートフォン・タブレットのブラウザから、インストール不要でいつでもローグの世界を探索できます。

---

## オンラインプレイ (Live Demo)

[https://jam648.github.io/web-rogue-clone2/](https://jam648.github.io/web-rogue-clone2/)

---

## 主な特徴

原作『Rogue Clone II (5.4.4J)』の**ゲームバランス・難易度・乱数挙動は一切変更せず**、操作性と表現だけを現代向けに拡張しています。

* **2つの描画モード（シームレス切り替え）**
  * **モダンタイル**: ピクセルアートのタイル・モンスター・アイテム表示（全体表示 / プレイヤー追従ズーム切替、モンスター文字バッジ表示対応）。
  * **クラシック ASCII**: 伝統的なターミナル表示（ピクセルパーフェクトな文字配置）。
* **日本語 / 英語（Original）切替対応**
  * タイトル画面およびメニューから日本語版（5.4.4J）と英語版（Original）を切り替え可能。
* **マウス・タッチ操作 & スマートフォン最適化**
  * 床クリック／タップによる自動移動、隣接モンスターへのタップ攻撃、クリック操作できる持ち物パネル、モバイル用クイックバー、8方向オンスクリーン仮想パッド（D-Pad）に対応。
* **BGM & 効果音（デフォルトOFF）**
  * 階層・状況に応じたダンジョンBGMと効果音に対応。初回アクセス時は無音（デフォルトOFF）で、ヘッダーやメニューからいつでもON/OFF・音量調整・マイBGM再生が可能。タブ切替やブラウザ終了時は自動停止します。
* **図鑑・実績・見た目カスタマイズ**
  * 遭遇モンスター・識別済み品物の図鑑（ネタバレ防止モード対応）、24個の実績、実績解除で選べる冒険者スキン・ダンジョンテーマ・リザルトカード枠・隠しBGMを搭載。
* **パーマデス & LocalStorage オートセーブ**
  * ターン毎の自動セーブおよび中断セーブに対応。再開時には探索済みエリアの視界（Fog of War）を完全再現。
* **冒険の殿堂 & リザルトカード**
  * ハイスコア・死因ログの記録に加え、冒険終了時には1200×630のリザルトカード画像を生成（PNG保存・Xシェア・死後の持ち物全品鑑定対応）。
* **原典文書 & 不具合報告**
  * 太田純氏による『運命の洞窟への招待』原典文書や歴史年表をアプリ内で閲覧可能。

---

## 操作早見表

### 移動・高速移動
* **移動**: 矢印キー (`←` `↓` `↑` `→`)、テンキー (`1`〜`9`)、Viキー (`h`, `j`, `k`, `l`, `y`, `u`, `b`, `n`)
* **走る（高速移動）**: `Ctrl + 矢印キー` / `Cmd + 矢印キー` / 大文字 Viキー (`H`, `J`, `K`, `L`, `Y`, `U`, `B`, `N`)
* **足踏み・休む**: `.` (ピリオド) またはテンキー `5`

### 小文字
| キー | コマンド | 説明 |
| :---: | :--- | :--- |
| `w` | 武器装備 (wield) | 武器を持ち換える（一覧が自動表示） |
| `r` | 巻物を読む (read) | 魔法の巻き物を読む（一覧が自動表示） |
| `q` | 薬を飲む (quaff) | 魔法の水薬を飲む（一覧が自動表示） |
| `z` | 杖を振る (zap) | 指定方角へ杖の魔力を発射 |
| `e` | 食料を食べる (eat) | 食糧を食べる |
| `s` | 探索 (search) | 周囲の隠し扉や罠を調べる |
| `d` | 置く (drop) | 足元に持ち物を置く |
| `,` | 拾う | 足元の品物を袋に拾い上げる |
| `.` | 休む (足踏み) | その場で1ターン経過させる |
| `i` | 持ち物 (inventory) | 袋の中の持ち物一覧を表示 |
| `o` | オプション設定 | カラーや移動設定の変更 |

### 大文字
| キー | コマンド | 説明 |
| :---: | :--- | :--- |
| `>` | 階段を降りる (Shift+.) | 下の階へ進む |
| `<` | 階段を登る (Shift+,) | イェンダーの魔除け入手後、地上へ脱出する |
| `W` | 鎧を着る (Shift+w) | 防具を身につける |
| `T` | 鎧を脱ぐ (Shift+t) | 防具を脱ぐ |
| `P` | 指輪をはめる (Shift+p) | 左右どちらかの手に指輪を装着 |
| `R` | 指輪を外す (Shift+r) | 装着中の指輪を外す |
| `S` | セーブ中断 (Shift+s) | ゲームを保存して中断 |
| `Q` | 冒険終了 (Shift+q) | ゲームを途中で放棄する |
| `D` | 識別一覧 (Shift+d) | 判明した巻物・薬・杖の効果一覧 |
| `F` | 決死戦闘 (Shift+f) | どちらかが倒れるまで連続攻撃 |

---

## ローカル環境での開発・ビルド

### 動作要件
* Node.js (v18 以上推奨)
* Emscripten SDK (C言語コアを再コンパイルする場合のみ)

### 1. リポジトリのクローン & 開発サーバー起動
```bash
git clone https://github.com/jam648/web-rogue-clone2.git
cd web-rogue-clone2/web
npm install
npm run dev
```
ブラウザで `http://localhost:3000` を開きます。

### 2. C言語コアエンジン (Wasm) のビルド (任意)
`src/*.c` を編集した場合は、Emscripten 環境で以下を実行します：
```bash
make -f Makefile.emscripten
```
`web/public/rogue.js` / `rogue.wasm`（日本語版）および `rogue_en.js` / `rogue_en.wasm`（英語版）が再生成されます。

### 3. プロダクションビルド
```bash
npm --prefix web run build
```
`web/dist/` に公開用の静的ファイルが出力されます。

---

## 開発支援 (Support)

本プロジェクトを応援していただける方は、Ko-fi にてサポートいただけますと幸いです。

[![Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20Me-72a4f2.svg?logo=kofi&logoColor=white)](https://ko-fi.com/V7V81VUNQV)

---

## クレジット & ライセンス

* **Original Rogue (1980)**: Michael Toy, Kenneth Arnold, Glenn Wichman
* **Rogue Clone (PDS)**: Timothy Stoehr
* **Rogue Clone II 日本語版 (1.3 / 5.4.4J)**: 太田純 氏
* **データ分離版・メンテナンス・UTF-8版**: 伊藤康史 氏, FUNABARA Masao 氏, Naohiro Aota 氏, 鈴木維一郎 氏
* **WebAssembly Edition**: jam648
* **BGM**: [PeriTune](https://peritune.com/) (CC BY 4.0)
* **SE**: Kenney (CC0 1.0)
* **Tiles**: Dungeon Crawl Stone Soup (CC0 1.0)
* **ライセンス**: 本ソフトウェアは [BSD-3-Clause ライセンス](LICENSE) のもとで公開されています。
