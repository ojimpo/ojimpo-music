# DEVLOG

開発日記。新しいものを下に足す。

## 2026-12-04 21:20　実装フェーズ1：土台を作る

依頼書：`ojimpo-music-mocks/round2/brief-impl1.md`。デザインは `mock-r14.html` で確定済みで、それを実サイトの形に移した。

### やったこと
- 単一HTMLのモックを、データ（`data/`）・見た目（`css/style.css`）・動き（`js/`）に分けた。ビルドは使わない
- スクリプトは通常の `<script>` を順に読む形にした。ES モジュールや JSON の `fetch` は、`file://` で開くと CORS で止まるため避けた
- モックの5号分を `data/issues.js` へ移した。曲は配列（`[曲名, アーティスト, 年, 国, 補足]`）から名前付きの項目にし、号ごとに `ornament`（挿絵）・`url`・曲ごとの `url` を持てるようにした
- 種別（聞く／ニュース…）を `data/site.js` の `kinds` へ出した。フィルタのチップはそこから作る
- `bg: { wide, tall }` は現行どおり。サンプルは 12-04 に `bg-anadolu.jpg`、12-03 に `bg-november.jpg`、11-30 に `bg-hiphop.jpg`。12-02 と 12-01 は背景画像が無いのでモック同様 `art` で代用
- 挿絵は号ごとの `ornament` で差し替え。サンプルは全号 `ornament-vinyl-square-t.png`（`assets/art/vinyl.png`）
- Guest Selector は送信先を `guestEndpoint` に切り出した。`null` のあいだはダミー（モックと同じ動き）

### 最終調整2点
1. **日付を Suginami Sans に戻した**：`.date` を `"Suginami Sans", var(--jp)`、weight 700。収録が Extended Bold の1本だけなので、合成ボールドは切った（`font-synthesis: none`）。欧文・数字のみ（`unicode-range`）。フォントファイルと `OFL.txt` は `assets/fonts/` にコピーした。
   - 「通常幅でよい」の解釈：Suginami Sans には通常幅の字体が無く、Extended Bold しか存在しない。幅を変える加工（scaleX 等）はせず、字体そのままで使っている。通常幅の別字体を指す意図なら要相談
2. **特集（種別）を拡大**：17px → 24px（PC 19px → 30px）。日付は 13px（PC 14px）のままなので約1.8〜2.1倍。タイトル（50px／PC 74px）との大小関係は保っている。罫は 22px → 26px（PC 32px → 38px）、行間と余白を少し広げた

### モックからの変更点（意図したもの）
- 曲リンクの hover 面（12px）と、Guest Selector の入力欄（16px）の角丸を 0 にした（「角丸なし」の仕様に合わせた）。ピル型のボタン・円形のボタンはモックのまま
- モックのコメントにあった版数（r9 など）と、使っていない CSS 変数 `--noise` を削った
- localStorage のキーを `ojimpo-r9-heard` から `ojimpo-music-heard` に変えた（モックの記録は引き継がれない）

### 確認できていないこと
- **この環境ではスクリプト・ブラウザの実行が承認待ちで通らず**、構文チェックも描画も未確認。コードの読み返しのみ。実機で 390px と PC を見て、次の点を確認したい
  - 特集 24px／30px と日付のバランス、390px で「ニュース」「振り返り」が罫と並んでも収まるか
  - Suginami Sans の日付が `file://` と HTTP の両方で読み込まれているか（`@font-face` は `../assets/fonts/` を相対参照）
  - 5号の描画、フィルタ、聴取記録、盤のスライド、Guest Selector のダミー送信
  - 横はみ出し（`scrollWidth`）、reduced-motion
- 挿絵 `assets/art/vinyl.png` は 1600px・約1MB のまま。表示は 56〜60px なので 120px 前後への縮小が要る（画像処理を実行できなかったので未実施）

## 2026-12-04 21:34 JST — バグ修正：解説アコーディオンを開くと本文がピル型に押し込まれる

### 症状
- 解説を開くと、本文が差し色グラデーションの巨大なピルの中に入り、途中で切れて重なる（iPhone 実機・390px で再現）

### 原因
- 依頼書の推定（トグルが本文を含んでいる）とは違った。HTML の構造は元から「トグル（`.more-btn`）」と「本文（`.more-body`）」が兄弟で正しい
- 開いた状態を表すクラス名が `open` で、これが「プレイリストを開く」ボタン用の `.open` スタイルと衝突していた。`<section class="more open">` が `.open` の高さ 58px・`border-radius: 999px`・`overflow: hidden`・差し色グラデーション・影・`.open span { position: relative }` を丸ごと受けていた（初期状態で開く1号目と、開いた全カードで発生。閉じている間は `open` が付かないので出ない）

### 直し方
- 状態クラスを `open` → `is-open` に改名（`js/app.js` の生成部と開閉ハンドラ、`css/style.css` の `.more.is-open` 2か所）。構造・見た目の CSS は変えていない
- `.open` を使う他の箇所（プレイリストを開く、光の追従の pointermove）は `.more` と無関係なので影響なし。聴取進捗・Guest Selector は無変更

### 確認できていないこと
- この環境では node／ブラウザの実行が承認待ちで通らず、再現スクショでの修正後確認ができていない。コードの読み返しと `open` クラスの残存 grep のみ
- 確認用スクリプトは `~/workspace/tools/screenshot/verify-more.mjs`（390px・PC で開閉の高さ・border-radius・横はみ出しを測り、スクショを `ojimpo-music-mocks/round2/fix-*.png` に出す）。実行して見てほしい

## 2026-12-04 22:10 JST — 仕様変更：Guest Selector を右下の円形ボタン＋下から出るシートにした

### やったこと
- ページ下部の `<section class="guest">` を廃止。右下固定の円形ボタン `.gs-fab`（ペンの線画 SVG、絵文字なし）をタップすると、`.gs`（背景＋パネル）が下から出る
- フォームの中身（おすすめ・名前・送信、ダミー送信、受付表示、もう一件）は現行のまま移植。`js/guest.js` の送信処理は無変更
- 閉じる：×ボタン、背景タップ、Esc。開いている間はフォーカスをシート内で循環させ、閉じたらボタンへ戻す。閉じている間は `inert`＋`aria-hidden`。背景スクロールは開いている間だけ止める
- 見た目：ボタンは平たいすりガラス（単色半透明＋ぼかし＋細い縁）、パネルも同じ。角丸はボタンの円のみ。390px は下から全幅、PC（600px〜）は幅600pxで右下ではなく中央下に余白28pxで浮かせる
- 重なり対策：ボタンは右14px／下18px（セーフエリア加算）。フッター下余白を 96px に増やし、最終行がボタンに隠れないようにした。カードの再生ボタンとは画面上で重なる瞬間があり得るが、ボタンは半透明で 52px と小さめにした
- reduced-motion：既存の全体ルールで遷移が止まる。ボタンのホバー／押下の移動は個別に無効化
- アイコンは `js/util.js` に `pen`／`close` を追加。CSS の `.guest*` は削除し `.gs*` へ置換

### 確認できていないこと
- この環境ではブラウザ・node の実行が承認されず、構文チェックも描画も未確認（コードの読み返しのみ）。実機で 390px と PC を見て、ボタンとカード内の再生ボタンの重なり、シートの開閉、Esc、横はみ出しを確認してほしい

## 2026-12-04 21:40 JST — 引っ張って更新が効かない問題の修正
- ユーザー実機で pull-to-refresh が効かないと報告。原因は横バウンス防止の `html, body { overscroll-behavior: none; }` が縦の overscroll まで止めていたこと
- `overscroll-behavior-x: none; overscroll-behavior-y: auto;` に分離（横バウンス防止は維持、縦の引っ張り更新を復活）

## 2026-12-04 22:40 JST — Guest Selector の投稿に「書いた時のページ位置」を記録
- シートを開いた時点と送信時点で、画面に最も多く見えていた号（カード）を特定し、投稿の `context` に入れる。UI の表示変更なし
- 特定方法：`js/guest.js` の `gsVisibleIssue()`。各 `.issue` の矩形と画面の縦の重なり（px）を測り最大のものを採る（同点は上＝新しい号）。IntersectionObserver で常時監視せず、必要な瞬間にだけ測る。フィルタで隠れたカードは高さ 0 で除外される
- 投稿の形：`{ rec, name, context: { atOpen, atSubmit, at } }`。`atOpen`／`atSubmit` は `{ date, kind, kindLabel, title, index, total, visibleRatio }`（index は issues.js の並び＝新しい順の 1 始まり）。見えるカードが無ければ null
- `gsSend(post)` はオブジェクトをそのまま JSON で POST する（guestEndpoint は null のままダミー）。`data/site.js` のコメントも更新
- 未確認：この環境では node／ブラウザを実行しておらず、構文チェック・動作確認ができていない。実機でスクロール位置を変えて開き、送信直前の `post` を console で見て確認してほしい

## 2026-12-04 23:10 JST — 号間の背景の継ぎ目をはっきりさせた
- 変更：`.bg::after` の上下72pxフェード（地の色へ溶かす）を廃止。号と号の境界で背景画像がそのままくっきり切り替わる
- 維持：ヘッダー下のグラデーション。表示中で最初の号（`.issue.first-shown`）の上端72pxだけ、従来どおり地の色から溶かす。`js/app.js` の `applyFilter()` が先頭の表示号にクラスを付け、フィルタ切替でも追従する。初期表示用に末尾で `applyFilter()` を1回呼ぶ
- 不変：カード（すりガラス）の縁・余白、基底色 `--base`、reduced-motion、ヘッダー自体。基底色の調整は不要と判断して触っていない（各号の背景は `--tint` 地の上に画像が全面に敷かれ、文字はカードのガラス層の上に載るため）
- 未確認：この環境ではブラウザ・node の実行が承認されず、構文チェックも描画も未確認（コードの読み返しのみ）。実機で 390px と PC を見て、境界のくっきり感、先頭号の上端グラデーション、フィルタ切替後の先頭号、横はみ出しを確認してほしい

## 2026-12-04 21:47 JST — 解説文中の再生ボタンが下に垂れる問題の修正
- 症状：段落中の再生ボタン（`.ip`）が文字行より下に落ち、下端が次の行に食い込む。実機スクショ上で、ボタン中心が和文の字面中心より約 6px（CSS 換算）下
- 原因：`.ip` は `inline-grid` で中身の svg が `display:block`。テキストのベースラインを持たないため、`vertical-align: -5px`（長さ指定）の基準が想定とずれた
- 変更（`css/style.css` の `.ip`）：`vertical-align: middle` に変更して基準を固定、`position: relative; top: -2px` で和文の字面中心へ持ち上げ、`margin: -4px 2px -4px 7px`（上下の負マージン）でボタンが行ボックスを広げないようにした。`top` を使ったのは `:active` の `transform` と干渉させないため
- 不変：ボタンの大きさ（23px）・色・形・影・当たり判定（`::before`）・左右の余白。行間（`.essay` の `line-height: 2.05`）も変更なし
- 曲リスト側（`.tk`／`.go`）：grid 配置で垂れる問題が無い構造のため触っていない
- 未確認：この環境ではブラウザ・node の実行が承認されず、390px での描画と実測ができていない（実測用に `~/workspace/tools/screenshot/measure-ip.mjs` を作成済み。ボタン中心と直後の文字中心の差を出す）。実機で 390px を見て、ボタンが文字と揃うか、行間が広がっていないかを確認してほしい。ずれが残る場合は `top` の値（-2px）を 1px 刻みで調整する

## 2026-12-04 21:52 JST — 号ごとに「別のパネル」に見えるよう背景を分離
- ユーザー指示：継ぎ目をくっきりさせるだけでは弱く、号ごとに別のパネルが積み重なっている見た目にしたい
- Claude Code の実行はファイル書き換えの承認待ちで止まったため、計画済みの内容をザックが直接適用した
- .issue に margin-bottom: var(--gap)（14px／600px以上18px／900px以上22px）で基底色の帯を見せる
- .bg に box-shadow（0 5px 14px, 黒50%）、.bg::before に1px枠（白12%）＋上端ハイライト（白20%）
- ヘッダー下のグラデーション（.first-shown の ::after）は維持

## 2026-12-04 21:56 JST — 本文フォントを Zen Kaku Gothic New に分離
- ユーザー決定：見出しとリード文は Antique のまま、解説の地の文は Zen Kaku Gothic New（Antique は字画が細く長文が読みにくいため）
- --body 変数を追加し .essay に適用（.essay h4 は見出しとして Antique のまま）。index.html の Google Fonts に New を追加

## 2026-12-04 21:58 JST — パネルの隙間をやめてボーダーだけに
- ユーザー判断：基底色の帯（隙間）はやりすぎ。継ぎ目はボーダーがあるくらいでよい
- --gap を 0 にし、.bg の box-shadow も外した。.bg::before の1px枠＋上端ハイライトのみ残す

## 2026-12-04 22:01 JST — 本文に平体＋字詰め（F2）を適用
- ユーザーが見本5から F2 を選択：scaleY 0.95＋字間 −.01em（Zen Kaku Gothic New）
- .essay の letter-spacing を -.01em に、line-height は変形補正で 2.05→2.16 に。.essay p / h4 に transform: scaleY(.95)
- リード文（Antique）には適用しない

## 2026-12-04 22:04 JST — 再生ボタンの三角の偏りを修正
- ユーザー指摘：再生ボタンの三角が時々偏って見える
- 原因：旧パスは重心が中心より左（x≈11.3）にあり、文中の .ip（margin-left 1px）と大きな .open .disc（同2px）で補正量がバラバラだった
- パスを重心が viewBox 中心 (12,12) に来る形（M8.5 5.5v13l11-6.5z）に描き直し、両方の margin-left 補正を撤去して統一

## 2026-12-04 22:08 JST — 曲名フォントを Archivo Expanded 600 に
- ユーザー決定：見本6の G1（Archivo Expanded 500）を僅かに太くしたものがよい。Suginami Sans 自体は気に入っているが、当面は文字種の多い既存フォントを使うのが安心で早い
- 曲リストの曲名 .tracks .t b と解説中の曲名 .trk b に Archivo（wdth 125% / weight 600 / scaleY .85）、歌手名 small は weight 500 で同処理
- Suginami Sans は日付など従来の場所に残す

## 2026-12-04 22:10 JST — 曲名フォントのウェイトを 500 に戻す
- ユーザー再判断：600より500がよい。.tracks .t b と .trk b を 500 に変更（歌手名 small は元から500）
- 参考：Suginami の字間（平均の字間隔0.068em）を Archivo で再現するには letter-spacing −.036em（実測）。適用はユーザーの判断待ち

## 2026-12-04 — 聴取まわりの操作系を撤去し、表示のみに
- 本人決定：一般公開するため、聴取進捗の「表示」は残し「操作」は外す
- 撤去：「聞いた」ボタン（.heard-btn）、曲ごとの聴いた／未聴ボタン（.tk を静的な丸表示 span に変更）、ヘッダーの「未聴のみ」トグル（.toggle/.switch の CSS 含む）、localStorage の読み書き（storageKey / seedHeard も site.js から削除）
- 維持：セグメントバー、「n / 全曲」、状態ラベル（未聴／聴取中／聞いた）、曲ごとの聴取済みの見た目（番号→チェック）
- 状態の供給元を data/issues.js の各号の任意項目 `heard: [曲番号]` に変更（無い号は全曲未聴）。旧 seedHeard のサンプル値（12-04／12-01／11-30）は各号の heard に移した
- CLAUDE.md／AGENTS.md の方針行と README の「聴取記録」節を書き換え

## 2026-12-04 22:14 JST — 曲名の字間に Suginami 再現の −.036em を適用
- ユーザー決定：見本7の H2（Archivo Expanded 500＋字間 −.036em）がよい
- .tracks .t b / small / .trk b に letter-spacing: -.036em を追加

## 2026-12-04 22:16 JST — 聴いた曲の表示を「番号維持＋枠線を濃く」に
- ユーザー指示：再生済みの曲は番号が消えないように。チェック＋塗りつぶしをやめ、番号は常時表示、聴いた曲は差し色の太い枠線（2.5px）で示す
