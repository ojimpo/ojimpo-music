# ojimpo music

平日の朝に届く音楽レコメンド定期便の公開カタログサイト（[https://music.ojimpo.com](https://music.ojimpo.com)）。
ビルド不要の静的フロントエンドと、軽量な Python バックエンド（`feedback/`）で構成されています。

- **Themes（`/themes`）**: 週テーマで平日5号（月オープン・火ディグ・水ノイズ・木ダイブ・金クローズ）を束ねて表示
- **Catalog（`/catalog`）**: 過去号・リクエスト号の一覧（種別フィルタ・ページ送り `/page/N`）
- **号単独ページ（`/themes/<id>`・`/catalog/<id>`）**: 曲リスト、再生時間、聴取進捗、展開式解説アコーディオン、号ごとの横長 OGP 画像
- **Map（`/map`）**: カタログの可視化マップ
- **再生中の帯 & Guest Selector**: 現在再生中／最後に聴いた曲の表示、右下ボタンから開くリクエスト投稿シート

## スクリーンショット

### Themes 一覧
![Themes 一覧](docs/images/themes.png)

### Catalog 一覧
![Catalog 一覧](docs/images/catalog.png)

### 号単独ページ（通常表示 / プレビュー用バリアント `demo` 比較）
| 通常表示 | プレビュー専用バリアント（`demo`） |
|---|---|
| ![号単独 通常表示](docs/images/single.png) | ![プレビュー バリアント demo](docs/images/preview-variant-demo.png) |

## システム構成

| 要素 | 役割 |
|---|---|
| **静的サイト**（本リポジトリ） | HTML / CSS / JS / ガワ設定（`data/site.js`）/ 移行期号データ（`data/issues.js`, `weeks.js`）/ 画像・自己ホストフォント（`assets/`）。ビルド工程なし |
| **NAS コンテンツ置き場**（`content/`・git 外） | 聴取状況（`heard.json`）・フッター歌詞（`lyrics.json`）・Discover Map（`discover-map.json`）・`manifest.json` の正本＋自動ハードリンクスナップショット |
| **feedback API**（`feedback/app.py`） | OGP 差し込み・旧 URL リダイレクト、公開 API（`/api/manifest`・`/api/nowplaying`・`/api/heard-live`・`/api/guest`）、本人認証済みフィードバック／Spotify Liked 操作（`/api/feedback*`、Cloudflare Access 配下） |
| **定期便発行**（外部運用） | 平日朝・週2回リクエスト便の選曲、プレイリスト・ジャケ・OGP 生成、`data/issues.js`・`data/weeks.js` 更新とデプロイ |
| **聴取反映**（heard refresh + `/api/heard-live`） | 30分ごとに `scripts/update_heard.py` が `content/heard.json` をアトミック更新（git コミット不要）。加えてサーバ側 Spotify URI 照合の `/api/heard-live` で完了済み曲だけライブ反映（再生途中・途中スキップは切り替えない） |

## ディレクトリ構成

```text
index.html                  SPA 骨格（ヘッダ・フィード・Guest Selector・感想シート）
map.html                    Discover Map（/map）
css/
  style.css                 本番スタイル
  variants.css              プレビュー専用バリアント上書き（body[data-variant="..."] スコープ）
data/
  site.js                   サイト設定（defaultView・種別一覧・API エンドポイント）
  issues.js                 号データ（移行期埋め込み、聴取値は content/heard.json が優先）
  weeks.js                  週テーマ（月曜起点）
js/
  util.js / tone.js         共通ユーティリティ・ジャケットからの配色抽出
  app.js                    描画・ルーティング・/api/manifest 経由の heard.json 反映・種別出し分け
  disc.js                   レコード盤スライド・回転演出
  guest.js                  Guest Selector 投稿シート（POST /api/guest）
  nowplaying.js             公開再生中バー（GET /api/nowplaying）
  lyric.js                  フッター歌詞（/api/manifest 経由で content/lyrics.json を取得）
  owner.js                  本人認証時のみの感想・Liked・再生中バー連携
  variant.js                Tailnet 内プレビュー限定のバリアント切替（本番では無視）
assets/
  covers/ bg/ art/ og/      ジャケット・背景・挿絵ヴィネット・横長 OGP
  fonts/                    自己ホストフォント（Archivo Expanded / Archivo / Noto Sans JP）
feedback/                   Python バックエンド（app.py / Dockerfile）
scripts/
  validate_data.py          データ検査（data/*.js および --content-dir で content/*.json を検証）
  update_heard.py           heard refresh 書き手（outcomes.json -> content/heard.json、コミット不要）
  update_lyrics.py          lyrics sync 書き手（JSON -> content/lyrics.json、コミット不要）
  content_snapshot.sh       content/ のハードリンクスナップショット取得（直近30世代保持）
  content_lib.py            アトミック書き出し・SHA-256・manifest.json 再構築ヘルパー
  run_tests.sh              データ検査＋挙動テスト一括実行
  visual_check.py           headless Chrome 見た目検査（tests/golden/ 比較）
  deploy.sh                 検証ゲート付き本番デプロイスクリプト
  generate_og.py            号ごとの横長 OGP 画像生成（1200x630）
tests/                      単体テストおよび見た目検査の正解画像（tests/golden/）
docs/
  content-separation.md     コンテンツ分離 設計・移行記録（Phase 1 実装済み）
  images/                   README 掲載用スクリーンショット
```

## ドキュメントの役割分担（正本）

- **[README.md](README.md)**（このファイル）: プロジェクト概要・構成・各種コマンドの入口
- **[AGENTS.md](AGENTS.md)**（`CLAUDE.md` と同一内容）: デザイン確定仕様・不変条件・運用ルールの**作業者向け正本**。リポジトリや本番を触るエージェント・作業者は必ず先に読むこと
- **[DEVLOG.md](DEVLOG.md)**: 実装・運用変更と判断経緯のタイムスタンプ付き履歴
- **[docs/content-separation.md](docs/content-separation.md)**: コンテンツ分離の設計・移行記録（Phase 1 実装済み／NAS 正本・`musica` はエンジン専用）

## 検証・テストの実行方法

### 1. データ検査＋挙動テスト（1コマンド）

```sh
./scripts/run_tests.sh
```

以下を順に実行します（Python 標準ライブラリ＋Node.js のみで動作）：

- `python3 scripts/validate_data.py [対象ディレクトリ] [--content-dir <content/>]`: `data/{site,issues,weeks}.js` を Node.js `vm` で読み込み、号 id 重複、kind 妥当性、Spotify track URL 形式、`plays`/`lastPlayAt` 整合性、`meta` 文字幅（全角換算12文字以内）、`lead` 100文字以内、日付実在、画像実在、`weeks` 月曜・重複・テーマ週所属、および `content/{heard,lyrics,manifest,discover-map}.json` を検証
- `python3 -m unittest discover -s tests -v`:
  - `/api/heard-live` の応答スキーマ（号 id・曲 index・plays・lastPlayAt のみ、曲名等を含まない）、`heard.json` 正本優先、配信時刻 04:30 JST・途中スキップ境界、`/api/manifest` のホワイトリスト出力
  - `kindLabelFor` の文脈出し分け（Catalog の `extra`/`request`→「リクエスト」、Themes の `extra`→「番外編」）
  - `update_heard.py`・`update_lyrics.py`・`content_snapshot.sh`（アトミック置換・変更なし no-op・ハードリンク世代保持）およびフロントの `heard.json` 優先適用
  - `validate_data.py` の正常系・異常系
  - `js/variant.js` のプレビュー限定ホスト判定

### 2. 見た目検査（headless Chrome）

```sh
python3 scripts/visual_check.py
```

一時ローカルサーバでリポジトリを配信し、主要4画面（Themes 一覧・Catalog 一覧・号単独 `/themes/2026-12-21`・感想シート展開状態）を headless Chrome で撮影して `tests/golden/` と突き合わせます（寸法・単色崩れ・平均色差・縮小 RMS 差分＋主要 DOM 不変条件）。

意図した見た目変更を行った場合は、正解画像を更新してコミットします：

```sh
python3 scripts/visual_check.py --update
```

## デプロイ手順（本番反映）

変更をコミットしたあと、必ず統一スクリプトを通します：

```sh
./scripts/deploy.sh
# 見た目変更を含む場合は見た目検査も合わせて通す
./scripts/deploy.sh --with-visual
```

`scripts/deploy.sh` は以下を一括実行し、検証に落ちた場合はデプロイしません：

1. 追跡ファイルの未コミット変更がないことを確認
2. `./scripts/run_tests.sh`（および `--with-visual` 時は `scripts/visual_check.py`）を実行
3. `index.html` の `?v=` を最新コミットハッシュに更新してコミット・`git push`
4. 本番配信ディレクトリ（`site/`）へ `rsync -a`（`--delete` 禁止）＋ `chmod -R a+rX`＋ `content/discover-map.json` 実在確認
5. ローカル nginx と公開 `https://music.ojimpo.com` の主要パス（`/`, `/themes`, `/catalog`, `/themes/2026-12-21`, `/map`, `/discover-map.json`, `/api/nowplaying`, `/api/heard-live`, `/api/manifest`）HTTP 200・新 `?v=` 配信を裏取り

非常用の手作業手順や詳細ルールは [AGENTS.md](AGENTS.md) を参照してください。

## コンテンツ運用（heard refresh / lyrics sync / スナップショット復旧）

聴取状況（`heard.json`）・フッター歌詞（`lyrics.json`）・Discover Map（`discover-map.json`）は git 管理から外し、NAS 上の `/home/kouki/docker/ojimpo-music/content/` を正本として配信しています。**更新時に git コミット、`?v=` 更新、`site/` コピーは不要です。**

### heard refresh（30分ごとの聴取反映）

```sh
python3 scripts/update_heard.py
```

- `feedback-data/outcomes.json` を検証し、`content/heard.json` と差分があるときだけ実行します（差分が無ければ完全 no-op）
- 変更時のみ書き込み前に `scripts/content_snapshot.sh` でスナップショットを取得し、`content/heard.json` と `content/manifest.json`（ハッシュ付き URL）をアトミック置換します

### lyrics sync（フッター歌詞の更新）

```sh
python3 scripts/update_lyrics.py /path/to/lyrics.json
# または標準入力から渡す
cat lyrics.json | python3 scripts/update_lyrics.py -
```

- `[{"text": "...", "source": "..."}, ...]` 形式を検証し、差分があるときだけ事前スナップショット＋`content/lyrics.json`・`content/manifest.json` をアトミック置換します

### スナップショットと復旧手順

- **自動取得**: `update_heard.py` / `update_lyrics.py` の変更書き込み前に、`scripts/content_snapshot.sh` が `rsync -a --link-dest`（ハードリンク方式）で `/home/kouki/docker/ojimpo-music/content-snapshots/<YYYYMMDD-HHMMSS>/` へ世代保存します（既定で直近 30 世代を保持、最新は `latest` シンボリックリンク）
- **手動取得**:

```sh
./scripts/content_snapshot.sh
```

- **復旧手順**:

```sh
# 1. 保持されているスナップショット世代を確認
ls -la /home/kouki/docker/ojimpo-music/content-snapshots/

# 2. まず一時ディレクトリへ復元して検証（例: latest または任意の日時ディレクトリ）
TMP_RESTORE="$(mktemp -d /tmp/ojimpo-restore-XXXXXX)"
rsync -a --delete /home/kouki/docker/ojimpo-music/content-snapshots/<timestamp>/ "$TMP_RESTORE/"
python3 scripts/validate_data.py . --content-dir "$TMP_RESTORE"

# 3. 検証が通ったら本番 content/ へ戻し、パーミッションをそろえる
rsync -a --delete "$TMP_RESTORE/" /home/kouki/docker/ojimpo-music/content/
chmod -R a+rX /home/kouki/docker/ojimpo-music/content
rm -rf "$TMP_RESTORE"

# 4. 公開 /api/manifest と /content/heard.json の反映を確認
curl -fsS https://music.ojimpo.com/api/manifest
```

## Tailnet 内プレビューとバリアント試作

本番と同一のコード・実データで見た目試作を確認するため、Tailnet 内に読み取り専用のプレビュー配信口（作業ツリーを直接 `:ro` マウント、公開側には非露出）を用意しています。具体的な接続先 URL とインフラ構成は [AGENTS.md](AGENTS.md) を参照してください。

- **安全境界**: `.git`・`feedback/`・`scripts/`・`tests/`・管理用ファイルは nginx で 404 遮断、書き込み・認証系 API（`/api/feedback*`・`/api/guest`）はサーバ側で 403 遮断（本番データに一切書けない）。読み取り専用の `/api/nowplaying`・`/api/heard-live`・`/api/manifest` および `/content/`・`/discover-map.json` のみ GET/HEAD で提供
- **バリアント切替**: プレビュー側でのみ `?variant=<id>` クエリと左下の切替トグルが有効になります。本番 `music.ojimpo.com` では `js/variant.js` のホスト判定により完全に無視され、トグルも表示されません
- **試作の追加方法**: `css/variants.css` に `body[data-variant="<id>"]` スコープで上書きスタイルを書き、`js/variant.js` の `VARIANTS` 配列へ追加します（動作確認用のダミーとして `demo` を同梱）

## 新しい号を追加するときの要点

1. 画像を配置（ジャケット `assets/covers/`、背景 `assets/bg/`、挿絵ヴィネット `assets/art/`）
2. `data/issues.js` 先頭に号オブジェクトを追加（週テーマ号は `data/weeks.js` に該当月曜の週が存在すること）
3. 横長 OGP 画像を生成：`python3 scripts/generate_og.py <号id>`
4. `./scripts/run_tests.sh` で検証し、コミット後に `./scripts/deploy.sh` で本番反映

主な項目仕様（詳細は [AGENTS.md](AGENTS.md)）：

| 項目 | 必須 | 内容 |
|---|---|---|
| `date` | 必須 | `YYYY-MM-DD`。配信日 |
| `id` | 任意 | 号の識別子（省略時は `date`）。同日に複数号がある場合は `<date>-extra` 等で一意化 |
| `kind` | 必須 | `data/site.js` の `kinds` キー（週テーマは `intro`/`dig`/`noise`/`deepdive`/`wrapup`、単発・リクエストは `request`/`extra` 等） |
| `title` / `lead` | 必須 | 見出し / リード文（100文字以内） |
| `art` / `jacket` | `art` 必須 | 原画 / 完成カバー画像（差し替え時は `?v=` を付与） |
| `bg` / `ornament` | 任意 | 背景 `{ wide, tall }` / 挿絵ヴィネット（省略時既定あり） |
| `tracks` | 必須 | 1曲以上。`title`, `artist`, `url`（Spotify track URL）, `meta`（全角換算12文字以内）, `plays`, `lastPlayAt` 等 |
| `more` | 必須 | 解説 `{ title, intro, body }`。`body` の `## ` は小見出し、`{n}` は n 番目（0始まり）の曲リンク |

## フォント・タイポグラフィ

- **日本語**: 自己ホストの Noto Sans JP（400/500/700、`assets/fonts/notosansjp/`）。見出し・解説小見出しは Zen Old Mincho（長体）
- **欧文・数字**: 自己ホストの Archivo Expanded（500/700）および情報行向けの通常幅 Archivo

## エージェント・作業者向け不変条件（抜粋）

変更前に必ず [AGENTS.md](AGENTS.md) の正本を確認してください。特に以下は厳守事項です：

- 再生済み切替は曲の完了直後のみ（再生中・途中スキップで切り替えない）
- 感想シート内の Liked ボタン右端残置・曲行右側固定列（再生時間・矢印・Liked・コメント）を崩さない
- `kind` 表示の出し分け（Catalog では `extra`/`request` とも「リクエスト」、Themes では `extra` は「番外編」）を維持する
- `content/discover-map.json` の配信（`/discover-map.json`）を止めない
- 公開 API の公開範囲を広げない（`/api/heard-live` は号 id・曲 index・回数・時刻のみ、`/api/manifest` は公開 URL・ハッシュのみ）
- `AGENTS.md` と `CLAUDE.md` は同一内容を保ち、変更履歴は `DEVLOG.md` にタイムスタンプ付きで記録する
