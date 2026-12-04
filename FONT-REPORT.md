# 本文フォントが Mac Chrome でだけ明朝になる件：調査報告（中間・原因未特定）

2026-12-05 作成。**結論は出ていない。** Mac での実測（依頼の 1・2）ができず止まったため、ここまでに分かったことと、次に実測する手順をまとめる。

## 1. 実施できなかったこと（止まった理由）
この調査セッションは非対話の実行で、次の操作はすべて承認待ちのまま拒否された。

- Mac への SSH（`~/workspace/keiba-bridge/nas-ssh.sh kouki@100.71.255.6 …`）
- 本番 https://music.ojimpo.com/ への curl（現行の配信内容の再確認）
- 証拠スクショ（`~/workspace/user/media_library/image/image-2109df7f.png` / `image-444d40b7.png`）の読み込み
- fontTools による自己ホスト woff2 の name テーブル検査

このため、依頼の 1（現行本番が再現するかの切り分け）と 2（使われているフォント名の実測）は**未実施**。推測で原因を断定することはしない。

## 2. リポジトリ上で確認できた事実（静的解析）
- `.essay` に当たる font-family は `var(--body)` = `"Zen Kaku Gothic New", "Zen Kaku Gothic Antique", system-ui, sans-serif`（css/style.css:2961, 3253）だけ。明朝系（`--serif`）が当たるのは `.essay h4 .cnd`（小見出し）と解説タイトルの `.cnd` だけで、これらは仕様どおり明朝
- 本文 `<p>` の中身は js/app.js:142 と `essayLine()`（js/app.js:37）が組む。差し込まれるのは `.trk b`（`--track` = Archivo Expanded → Zen Kaku Gothic New → sans-serif）と再生ボタンだけで、明朝系の指定は無い
- js/ と data/issues.js に、フォントを指定する inline style や `lang` 属性の差し込みは無い（grep で確認）
- 自己ホストの @font-face は 400/500/700 × 121 サブセット＝363 件で、ファイル数（assets/fonts/zennew/ に 363）と一致
- index.html の Google Fonts リンクは Antique と Old Mincho だけで、New は含まない（`?v=17df68d`）

### ここから言えること
CSS のフォールバック列には明朝系が入っていない。本文が明朝になるには、次のどちらかが起きている必要がある。
- (a) New と Antique の両方が、その文字で使えない（読み込み失敗、または読み込み中）。そのため system-ui・sans-serif を経て、最後に Chrome の言語別既定フォント（設定の「標準フォント」）まで落ちていて、本人の環境ではそこが明朝になっている
- (b) "Zen Kaku Gothic New" という名前で、Mac 側にある別の実体（macOS のダウンロード型システムフォントなど）が選ばれていて、その字形が明朝に見える

リード文（Antique）は正しくゴシックなので、Antique 単体の配信は Mac でも機能している。(a) なら New の読み込みと、本文の文字に対する Antique のサブセット読み込みが両方失敗している必要があり、可能性は低いと見ている。ただしこれは実測していない仮説で、根拠にはしない。

## 3. 次にやる実測（どちらか一方で足りる）

### A. 本人の Chrome の DevTools で見る（最短、設定変更なし）
1. 本番を開き、解説を展開する
2. 本文の段落を右クリック →「検証」
3. Elements パネル右側の **Computed** タブの最下部にある **Rendered Fonts** を見る
   - 例：`Zen Kaku Gothic New — Network resource (n glyphs)` ならウェブフォントが効いている
   - `Hiragino Mincho ProN — Local file` などなら、ローカルのフォントへ落ちている
4. 同じ画面の Network タブ（Font で絞る）で `zen-kaku-gothic-new-*.woff2` のステータスを見る

### B. 別プロファイルの Chrome に CDP で接続する（GUI セッションで動かす）
本人の使用中のプロファイルには触れない。Mac の GUI ログイン中に、ターミナル（SSH ではなく GUI 側）から次を実行する。

```sh
open -na "Google Chrome" --args --user-data-dir=/tmp/ojm-font-probe \
  --remote-debugging-port=9333 https://music.ojimpo.com/
```

こちらから `ssh -L 9333:127.0.0.1:9333 kouki@100.71.255.6` でトンネルを張り、CDP で次を順に呼ぶ。
`DOM.getDocument` → `DOM.querySelector('.essay p')` → `CSS.enable` → `CSS.getPlatformFontsForNode(nodeId)`。
返ってくる `familyName` / `postScriptName` / `isCustomFont` が実際に使われたフォント。
本番ページではアコーディオンが閉じていても DOM は存在するが、念のため展開してから取る。
SSH 経由で `open` を叩いても、GUI セッション側の Chrome として起動するかは未確認。起動しない場合は本人に A をやってもらうほうが早い。

## 4. 実測結果ごとの対処（まだ実施しない）
- `isCustomFont: true` で familyName が Zen Kaku Gothic New：配信は正しい。字形が明朝に見えるなら、配信しているファイルの中身を疑う。woff2 の name テーブルと字形を確認する
- ローカルの明朝（Hiragino Mincho 等）：ウェブフォントがその文字に当たっていない。Network の失敗と、unicode-range の対象漏れを確認する。配信側の対策は、フォールバックの最後に `"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic"` を明示し、言語別の既定フォント（標準フォント）まで落ちないようにすること。デザインは変わらない。ウェブフォントが効かない場合も、少なくともゴシックで出るようになる
- ローカルの "Zen Kaku Gothic New"（Mac 側の実体）：@font-face のファミリー名をサイト固有の名前（例 `"ojm Zen Kaku Gothic New"`）に変え、`--body`・`--track`・`--text` の参照も合わせて変える。ローカル実体との名前の衝突を避けられる

このリポジトリには修正を入れていない。デプロイもしていない。

---

## 追記（2026-12-05 08:10、ザック実測で解決）

ユーザー本人の訂正：事象は「明朝化」ではなく「本文が Zen Kaku Gothic New でなく Antique で表示される」。ザックが Antique の字形（端の張り）を明朝と誤読していた。

本人の Mac の GUI セッションで別プロファイルの Chrome 158 をリモートデバッグ起動し、CDP `CSS.getPlatformFontsForNode` で本番を実測：
- `.essay p` → **Zen Kaku Gothic New**（isCustomFont=true、165 glyphs）
- `.more-btn .ex` → Zen Kaku Gothic Antique（仕様どおり）
- `.essay h4 .cnd` → Zen Old Mincho Black（仕様どおり）

つまり自己ホスト化（07:53 反映）後の現行本番では、Mac Chrome でも本文は New で正しく描画される。ユーザーのスクショは Google Fonts 配信時代の表示（New が Mac Chrome で当たらず、次点の Antique に落ちていた）。配信経路を自己ホストに変えたことで解消した、というのが実測と整合する結論。
