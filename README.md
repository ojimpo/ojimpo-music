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

## システム構成（3層分離・Phase 2 完了）

| 要素 | 役割 |
|---|---|
| **静的サイトのガワ**（本リポジトリ `ojimpo/ojimpo-music`） | HTML / CSS / JS / ガワ設定（`data/site.js`）/ 自己ホストフォント・アイコン（`assets/fonts/`, `assets/icon/`）/ 検証・公開・デプロイスクリプト。ビルド工程なし |
| **NAS コンテンツ正本**（`/home/kouki/docker/ojimpo-music/content/`・git 外） | 号データ（`issues.json`）・週テーマ（`weeks.json`）・聴取状況（`heard.json`）・フッター歌詞（`lyrics.json`）・Discover Map（`discover-map.json`）・`manifest.json`・コンテンツ画像（`assets/{covers,bg,art,og}/`）の正本＋自動ハードリンクスナップショット |
| **リコメンドエンジン**（private リポジトリ `ojimpo/musica`・NAS `~/dev/musica`） | 聴取成果計測（`outcomes.py`）・好み地図＆Discover Map 生成（`taste_map.py`）・類似探索・名寄せ検出・読書/映画/ライブ連携・Flow 候補プール生成ロジック |
| **feedback API**（`feedback/app.py`） | `content/issues.json`・`weeks.json`・`assets/og/` 参照による OGP 差し込み・旧 URL リダイレクト、公開 API（`/api/manifest`・`/api/nowplaying`・`/api/heard-live`・`/api/guest`）、本人認証済みフィードバック／Spotify Liked 操作（`/api/feedback*`、Cloudflare Access 配下） |
| **聴取反映**（heard refresh + `/api/heard-live`） | 30分ごとに `scripts/update_heard.py` が `content/heard.json` をアトミック更新（git コミット不要）。加えてサーバ側 Spotify URI 照合の `/api/heard-live` で完了済み曲だけライブ反映（再生途中・途中スキップは切り替えない） |

## ディレクトリ構成

```text
index.html                  SPA 骨格（ヘッダ・フィード・Guest Selector・感想シート）
map.html                    Discover Map（/map）
css/
  style.css                 本番スタイル
  variants.css              プレビュー専用バリアント上書き（body[data-variant="..."] スコープ）
data/
  site.js                   ガワ設定（defaultView・種別一覧・API エンドポイント）
js/
  util.js / tone.js         共通ユーティリティ・ジャケットからの配色抽出
  app.js                    /api/manifest 経由の非同期初期化・描画・ルーティング・種別出し分け・エラー再試行
  disc.js                   レコード盤スライド・回転演出
  guest.js                  Guest Selector 投稿シート（POST /api/guest）
  nowplaying.js             公開再生中バー（GET /api/nowplaying）
  lyric.js                  フッター歌詞（/api/manifest 経由で content/lyrics.json を取得）
  owner.js                  本人認証時のみの感想・Liked・再生中バー連携
  variant.js                Tailnet 内プレビュー限定のバリアント切替（本番では無視）
assets/
  fonts/                    自己ホストフォント（Archivo Expanded / Archivo / Noto Sans JP）
  icon/                     ファビコン・アプリアイコン
feedback/                   Python バックエンド（app.py / Dockerfile）
scripts/
  validate_data.py          データ検査（data/site.js および content/*.json・画像実在を検証）
  publish_issue.py          定期便・号追加の書き手（マージ・検証ゲート・スナップショット・アトミック反映・OGP連携）
  update_heard.py           heard refresh 書き手（outcomes.json -> content/heard.json、コミット不要）
  update_lyrics.py          lyrics sync 書き手（JSON -> content/lyrics.json、コミット不要）
  generate_og.py            号ごとの横長 OGP 画像生成（1200x630 -> content/assets/og/）
  flow_pool.py              Flow 候補プール生成（content/issues.json + heard.json -> flow-pool.json）
  content_snapshot.sh       content/ のハードリンクスナップショット取得（直近30世代保持）
  content_lib.py            アトミック書き出し・SHA-256・manifest.json 再構築ヘルパー
  run_tests.sh              データ検査＋挙動テスト一括実行
  visual_check.py           headless Chrome 見た目検査（tests/golden/ 比較）
  deploy.sh                 検証ゲート付き本番デプロイスクリプト（ガワ変更時のみ）
tests/                      単体テストおよび見た目検査の正解画像（tests/golden/）
docs/
  content-separation.md     コンテンツ分離 設計・移行記録（Phase 1・2 完了／棚卸し表）
  images/                   README 掲載用スクリーンショット
```

## ドキュメントの役割分担（正本）

- **[README.md](README.md)**（このファイル）: プロジェクト概要・構成・各種コマンドの入口
- **[AGENTS.md](AGENTS.md)**（`CLAUDE.md` と同一内容）: デザイン確定仕様・不変条件・運用ルールの**作業者向け正本**。リポジトリや本番を触るエージェント・作業者は必ず先に読むこと
- **[DEVLOG.md](DEVLOG.md)**: 実装・運用変更と判断経緯のタイムスタンプ付き履歴
- **[docs/content-separation.md](docs/content-separation.md)**: コンテンツ分離の設計・移行記録（Phase 1・2 完了／ガワ・コンテンツ・エンジン棚卸し）

## 検証・テストの実行方法

### 1. データ検査＋挙動テスト（1コマンド）

```sh
./scripts/run_tests.sh
```

以下を順に実行します（Python 標準ライブラリ＋Node.js のみで動作）：

- `python3 scripts/validate_data.py [サイトディレクトリ] [--content-dir <content/>]`: `data/site.js`（Node.js `vm`）および `content/{issues,weeks,heard,lyrics,manifest,discover-map}.json`＋参照画像実在を検証（号 id 重複、kind 妥当性、Spotify track URL 形式、`plays`/`lastPlayAt` 整合性、`meta` 全角換算12文字以内、`lead` 100文字以内、日付実在、`weeks` 月曜・重複・テーマ週所属）
- `python3 -m unittest discover -s tests -v`:
  - `/api/heard-live` の応答スキーマ（号 id・曲 index・plays・lastPlayAt のみ、曲名等を含まない）、`heard.json` 正本優先、配信時刻 04:30 JST・途中スキップ境界、OGP 差し込み、`/api/manifest` のホワイトリスト出力
  - `kindLabelFor` の文脈出し分け（Catalog の `extra`/`request`→「リクエスト」、Themes の `extra`→「番外編」）
  - `publish_issue.py`・`update_heard.py`・`update_lyrics.py`・`flow_pool.py`・`content_snapshot.sh`（マージ・検証ゲート・アトミック置換・変更なし no-op・ハードリンク世代保持・削除）およびフロントの `heard.json` 優先適用
  - `validate_data.py` の正常系・異常系
  - `js/variant.js` のプレビュー限定ホスト判定

### 2. 見た目検査（headless Chrome）

```sh
python3 scripts/visual_check.py
```

一時ローカルサーバでガワ＋`content/` を配信し、主要4画面（Themes 一覧・Catalog 一覧・号単独 `/themes/2026-12-21`・感想シート展開状態）を headless Chrome で撮影して `tests/golden/` と突き合わせます（寸法・単色崩れ・平均色差・縮小 RMS 差分＋主要 DOM 不変条件）。

意図した見た目変更を行った場合は、正解画像を更新してコミットします：

```sh
python3 scripts/visual_check.py --update
```

## デプロイ手順（ガワ変更時の本番反映）

号追加・聴取更新・歌詞更新・OGP 生成・Discover Map 生成では**デプロイ（git コミット・`?v=` 更新・`site/` コピー）は不要**です。
HTML / CSS / JS / `data/site.js` 等の**ガワ変更時のみ**、変更をコミットしたあと統一スクリプトを通します：

```sh
./scripts/deploy.sh
# 見た目変更を含む場合は見た目検査も合わせて通す
./scripts/deploy.sh --with-visual
```

`scripts/deploy.sh` は以下を一括実行し、検証に落ちた場合はデプロイしません：

1. 追跡ファイルの未コミット変更がないことを確認
2. `./scripts/run_tests.sh`（および `--with-visual` 時は `scripts/visual_check.py`）を実行
3. `index.html` の `?v=` を最新コミットハッシュに更新してコミット・`git push`
4. 本番配信ディレクトリ（`site/`）へ `rsync -a`（`--delete` 禁止、`content/` には一切触れない）＋ `chmod -R a+rX`＋ `content/` 必須ファイル実在確認
5. ローカル nginx と公開 `https://music.ojimpo.com` の主要パス（`/`, `/themes`, `/catalog`, `/themes/2026-12-21`, `/catalog/2026-12-19-extra`, `/map`, `/discover-map.json`, `/api/nowplaying`, `/api/heard-live`, `/api/manifest`, ジャケット・OGP 画像）HTTP 200・新 `?v=` 配信を裏取り

非常用の手作業手順や詳細ルールは [AGENTS.md](AGENTS.md) を参照してください。

## コンテンツ運用（定期便発行 / heard refresh / lyrics sync / OGP / Discover Map / 復旧）

公開コンテンツ正本は git 管理から外し、NAS 上の `/home/kouki/docker/ojimpo-music/content/` で管理しています。**更新時に git コミット、`?v=` 更新、`site/` コピーは不要です。**

### 定期便発行・新しい号の公開（`scripts/publish_issue.py`）

1. **画像を配置**（以下いずれか）:
   - 直接配置先: `/home/kouki/docker/ojimpo-music/content/assets/{covers,bg,art}/`
   - または一時ディレクトリへまとめ、`--assets-dir /path/to/staging` でスクリプトにコピーさせる（`chmod 644` 自動付与）
2. **1号分の JSON（`issue.json`）を用意し、ドライラン検証**:

```sh
python3 scripts/publish_issue.py /path/to/issue.json --dry-run
# 新しい週テーマ（月曜）も同時に登録する場合
python3 scripts/publish_issue.py /path/to/issue.json --week 2026-12-28 --theme "週テーマ名" --dry-run
```

3. **本番公開＋横長 OGP 自動生成**:

```sh
python3 scripts/publish_issue.py /path/to/issue.json --generate-og
# 週テーマ同時登録＋画像コピーもまとめて行う場合
python3 scripts/publish_issue.py /path/to/issue.json \
  --week 2026-12-28 --theme "週テーマ名" \
  --assets-dir /path/to/staging \
  --generate-og
```

- 処理順: ①既存 `issues.json`（と `weeks.json`）へマージ（号 id 重複や週テーマ矛盾は即エラー）②`validate_data.py` 相当の全検証（通らないデータは公開側に一切出さない）③書き込み前スナップショット自動取得 ④`issues.json`・`weeks.json`・`manifest.json` のアトミック置換 ⑤`--generate-og` 時は `content/assets/og/og-<id>.png` を生成 ⑥書き出し後の最終検証
- **取り消し**: `python3 scripts/publish_issue.py --remove <issue_id>` または下のスナップショット復旧手順を実行

主な号 JSON 項目仕様（詳細は [AGENTS.md](AGENTS.md)）：

| 項目 | 必須 | 内容 |
|---|---|---|
| `date` | 必須 | `YYYY-MM-DD`。配信日 |
| `id` | 任意 | 号の識別子（省略時は `date`）。同日に複数号がある場合は `<date>-extra` 等で一意化 |
| `kind` | 必須 | `data/site.js` の `kinds` キー（週テーマは `intro`/`dig`/`noise`/`deepdive`/`wrapup`、単発・リクエストは `request`/`extra` 等） |
| `title` / `lead` | 必須 | 見出し / リード文（100文字以内） |
| `art` / `jacket` | `art` 必須 | 原画 / 完成カバー画像パス（`assets/covers/...`。差し替え時は `?v=` を付与） |
| `bg` / `ornament` | 任意 | 背景 `{ wide, tall }`（`assets/bg/...`） / 挿絵ヴィネット（`assets/art/...`、省略時 `assets/art/vinyl.png`） |
| `tracks` | 必須 | 1曲以上。`title`, `artist`, `url`（Spotify track URL）, `meta`（全角換算12文字以内）等 |
| `more` | 必須 | 解説 `{ title, intro, body }`。`body` の `## ` は小見出し、`{n}` は n 番目（0始まり）の曲リンク |

### OGP 画像の単体再生成（`scripts/generate_og.py`）

```sh
python3 scripts/generate_og.py                # 古い号だけ再生成
python3 scripts/generate_og.py 2026-12-21     # 指定号だけ生成
python3 scripts/generate_og.py --force        # 全号強制再生成
```

- `content/issues.json` と `content/assets/` を読み込み、`content/assets/og/og-<号id>.png`（1200×630）を出力します。

### heard refresh（30分ごとの聴取反映）

```sh
# 1. 成果計測（エンジン側: ~/dev/musica/engine/outcomes.py が content/issues.json を読んで outcomes.json を生成）
python3 /home/kouki/dev/musica/engine/outcomes.py
# 2. 公開聴取状況のアトミック更新（差分が無ければ完全 no-op）
python3 scripts/update_heard.py
```

### lyrics sync（フッター歌詞の更新）

```sh
python3 scripts/update_lyrics.py /path/to/lyrics.json
# または標準入力から渡す
cat lyrics.json | python3 scripts/update_lyrics.py -
```

### Discover Map 生成

```sh
python3 /home/kouki/dev/musica/engine/taste_map.py
```

- `feedback-data/taste-map.json` と公開用 `content/discover-map.json` をアトミック書き出しし、`content/manifest.json` を更新します（公開 URL `/discover-map.json`・`/map` は不変）。

### スナップショットと復旧手順

- **自動取得**: `publish_issue.py` / `update_heard.py` / `update_lyrics.py` の変更書き込み前に、`scripts/content_snapshot.sh` が `rsync -a --link-dest`（ハードリンク方式）で `/home/kouki/docker/ojimpo-music/content-snapshots/<YYYYMMDD-HHMMSS>/` へ世代保存します（既定で直近 30 世代を保持、最新は `latest` シンボリックリンク）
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

# 4. 公開 /api/manifest とサイト応答の反映を確認
curl -fsS https://music.ojimpo.com/api/manifest
```

## Tailnet 内プレビューとバリアント試作

本番と同一のコード・実データで見た目試作を確認するため、Tailnet 内に読み取り専用のプレビュー配信口（作業ツリーと `content/` を直接 `:ro` マウント、公開側には非露出）を用意しています。具体的な接続先 URL とインフラ構成は [AGENTS.md](AGENTS.md) を参照してください。

- **安全境界**: `.git`・`feedback/`・`scripts/`・`tests/`・管理用ファイルは nginx で 404 遮断、書き込み・認証系 API（`/api/feedback*`・`/api/guest`）はサーバ側で 403 遮断（本番データに一切書けない）。読み取り専用の `/api/nowplaying`・`/api/heard-live`・`/api/manifest` および `/content/`・`/assets/{covers,bg,art,og}/`・`/discover-map.json` のみ GET/HEAD で提供
- **バリアント切替**: プレビュー側でのみ `?variant=<id>` クエリと左下の切替トグルが有効になります。本番 `music.ojimpo.com` では `js/variant.js` のホスト判定により完全に無視され、トグルも表示されません
- **試作の追加方法**: `css/variants.css` に `body[data-variant="<id>"]` スコープで上書きスタイルを書き、`js/variant.js` の `VARIANTS` 配列へ追加します（動作確認用のダミーとして `demo` を同梱）

## フォント・タイポグラフィ

- **日本語**: 自己ホストの Noto Sans JP（400/500/700、`assets/fonts/notosansjp/`）。見出し・解説小見出しは Zen Old Mincho（長体）
- **欧文・数字**: 自己ホストの Archivo Expanded（500/700）および情報行向けの通常幅 Archivo

## エージェント・作業者向け不変条件（抜粋）

変更前に必ず [AGENTS.md](AGENTS.md) の正本を確認してください。特に以下は厳守事項です：

- 再生済み切替は曲の完了直後のみ（再生中・途中スキップで切り替えない）
- 感想シート内の Liked ボタン右端残置・曲行右側固定列（再生時間・矢印・Liked・コメント）を崩さない
- `kind` 表示の出し分け（Catalog では `extra`/`request` とも「リクエスト」、Themes では `extra` は「番外編」）を維持する
- `content/discover-map.json` の配信（`/discover-map.json`）および `/assets/{covers,bg,art,og}/` の URL 互換を止めない
- 公開 API の公開範囲を広げない（`/api/heard-live` は号 id・曲 index・回数・時刻のみ、`/api/manifest` は公開 URL・ハッシュのみ）
- `AGENTS.md` と `CLAUDE.md` は同一内容を保ち、変更履歴は `DEVLOG.md` にタイムスタンプ付きで記録する
