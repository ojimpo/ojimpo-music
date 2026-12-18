# ojimpo music

プレイリスト（号）を1号ずつ並べるカタログサイト。ビルド不要の静的サイトです。

## 開き方

- `index.html` をブラウザで開く（ファイルを直接開いても動く）
- ただし `file://` ではブラウザが画像の色の読み取りを禁じるため、色の自動抽出（差し色・ガラスの色）が働かず無彩色になります。色付きで見るときは HTTP で配信します：

```sh
cd ojimpo-music
python3 -m http.server 8080    # http://localhost:8080/
```

- 外部通信は Google Fonts（Zen Kaku Gothic Antique / Zen Old Mincho）だけ。オフラインでは明朝・ゴシックの代替フォントに落ちます。

## 構成

```
index.html            骨組み（ヘッダー・フィード置き場・Guest Selector の円形ボタンとシート）
css/style.css         見た目のすべて
data/site.js          サイト設定（種別の一覧、Guest Selector の送信先）
data/issues.js        号のデータ（ここに足していく）
js/util.js            共通の小道具（アイコン、エスケープ、reduced-motion 判定）
js/tone.js            ジャケの原画から色を拾う（差し色・ガラスの色・背景の切り抜き位置）
js/app.js             描画、聴取進捗の表示、種別フィルタ、解説の開閉
js/disc.js            ビニール盤のスライド・回転とジャケのティルト
js/guest.js           Guest Selector
assets/covers/        ジャケット・カバー原画
assets/bg/            背景専用画像（号ごと）
assets/art/           挿絵（線画ヴィネット）
assets/og/            OGP画像（サイト共通＋号ごとの横長）
scripts/generate_og.py 号ごとのOGP横長画像の生成
assets/fonts/         Suginami Sans（OFL.txt 同梱）
```

データ（`data/`）と表示（`css/`・`js/`）は分かれています。号を足すときに触るのは `data/issues.js` と画像だけです。
スクリプトは通常の `<script>` で、`index.html` に書いた順に読み込まれます（モジュールや `fetch` は使っていないので、ファイルを直接開いても動きます）。

## 新しい号を足す

1. 画像を置く
   - ジャケット原画：`assets/covers/cover-YYYY-MM-DD.png`（完成形カバーがあるなら `jacket` に指定）
   - 背景専用画像：`assets/bg/` に横長用・縦長用（同じ1枚でもよい）
   - 挿絵：`assets/art/` に白線の透過PNG（号ごとのモチーフ。表示は 56〜60px なので 2x の 120px 前後で足りる）
2. `data/issues.js` の配列の**先頭**に1件足す（新しい順）：

```js
{
  date: "2026-12-05", kind: "listening", title: "号のタイトル",
  art: "assets/covers/cover-2026-12-05.png",
  bg: { wide: "assets/bg/bg-xxx-wide.jpg", tall: "assets/bg/bg-xxx-tall.jpg" },
  ornament: "assets/art/xxx.png",
  lead: "リード文（概要）。",
  tracks: [
    { title: "曲名", artist: "アーティスト", year: 1999, country: "日本", note: "補足" },
    { title: "曲名2", artist: "アーティスト2", year: null, country: "アメリカ", note: "" }
  ],
  more: {
    title: "解説の見出し",
    intro: "見出しの下に出る一文。",
    body: [
      "導入の段落。",
      "## 小見出し",
      "本文中で曲に触れるときは{0}のように書く。{0}は1曲目の曲名＋再生ボタンになる。"
    ]
  }
}
```

3. OGP横長画像を生成する：`python3 scripts/generate_og.py <号id>`（1200x630。背景をぼかした上に実物ジャケとレコード盤が浮かぶ構図で、本番CSSの描画をheadless Chromeで撮る。出力は `assets/og/og-<号id>.png`。生成しないと og:image は正方形ジャケにフォールバックする）

同日に番外編（`kind: "request"`）を複数出すときは、`id` を発行順に `<date>-extra`、`<date>-extra-2`、`<date>-extra-3`… と明示する（1件目には番号を付けない）。定期便と同日の番外編では、定期便は `id` 省略（=`date`）のままで、番外編だけがサフィックスを持つ。サフィックスは一意性のためだけのもので、表示（date・種別・タイトル）には影響しない。

| 項目 | 必須 | 内容 |
|---|---|---|
| `date` | 必須 | `YYYY-MM-DD`。表示用の配信日。同日に複数号があってよい |
| `id` | 任意 | 号の識別子。省略時は `date` と同一視される。同日に複数号があるときは `date` にサフィックスを付けた一意の値を明示する（例 `2026-12-10-extra`）。号の特定・感想の紐付けは `id` で行う。同日に番外編（`kind: "request"`）を複数出すときは発行順に `<date>-extra`、`<date>-extra-2`、`<date>-extra-3`… とする（1件目には番号を付けない）。定期便と同日の番外編では定期便は `id` 省略（=`date`）のままで、番外編だけがサフィックスを持つ。サフィックスは一意性のためだけのもので、表示には影響しない |
| `kind` | 必須 | `data/site.js` の `kinds` の `key`。`extra` の表示は Catalog では「リクエスト」、Themes では「番外編」（2026-12-18 本人決定。`js/app.js` の `kindLabelFor` が文脈で呼び分ける） |
| `title` / `lead` | 必須 | 見出し／リード文 |
| `art` | 必須 | ジャケット原画。色の抽出元でもある |
| `tracks` | 必須 | 曲の配列。`year` が分からなければ `null`（「Unknown」と出る）。曲ごとに `url` を足せば Spotify の検索リンクの代わりにその URL へ飛ぶ |
| `more` | 必須 | 解説。`body` の `## ` 始まりは小見出し、`{n}` は n 番目（0 始まり）の曲 |
| `jacket` | 任意 | 完成形カバー。あればそのまま表示。無ければ色帯＋タイトル＋`art` を CSS で組む |
| `bg` | 任意 | `{ wide, tall }`。省略時は `art` で代用 |
| `ornament` | 任意 | 挿絵。省略時は `assets/art/vinyl.png` |
| `url` | 任意 | プレイリストの URL。省略時は Spotify の検索リンク |

曲数は号ごとに変えられます（進捗バー・盤の溝は曲数に合わせて組み変わります）。

## 新しい種別を足す

`data/site.js` の `kinds` に `{ key, label }` を足すだけです。フィルタのチップは `kinds` から作られます。

## 聴取進捗（表示のみ）

聴取進捗（セグメントバー、「n / 全曲」、状態ラベル、曲ごとのチェック）は読み取り専用の表示です。操作用のボタンや localStorage への保存はありません（一般公開前提）。状態は `data/issues.js` の各号に任意で `heard: [聴取済みの曲番号（0始まり）]` を書いて供給します。省略した号は全曲未聴として表示します。

## Guest Selector

`data/site.js` の `guestEndpoint` が `null` のあいだはダミーで、送信せずに受付表示だけを出します。URL を入れると `{ rec, name }` を JSON で POST し、2xx で受付表示に進みます（失敗時はアラート）。受け側は未実装です。

## フォント

日付などの欧文・数字は Suginami Sans（`assets/fonts/`、SIL OFL 1.1、`OFL.txt` 同梱）。収録は Extended Bold の 1 本だけで、日本語は含みません。日本語は Zen Kaku Gothic Antique、見出しは Zen Old Mincho。
