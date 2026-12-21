# コンテンツ分離 設計・移行記録

> **ステータス**: **Phase 1 実装済み（2026-12-21）** ／ Phase 2 未実装
> **対象**: `ojimpo-music`（サイトのガワ）・NAS コンテンツ正本（`content/`）・`musica`（リコメンドエンジン）

---

## ユーザー最終決定（変更不可・2026-12-21 確定）

当初の設計案では「コンテンツ正本を `musica` リポジトリに入れる」案を検討したが、ユーザーの最終決定により以下で確定した：

- **コンテンツ正本はリポジトリに入れず、NAS 正本（`/home/kouki/docker/ojimpo-music/content/`）＋自動スナップショット（`content-snapshots/`）** で管理する
- **`musica` はリコメンドエンジンだけ**（コンテンツ正本は持たない）
- **`ojimpo-music` はサイトのガワのみ**。過去履歴（`.git`）は書き換えない
- **Cloudflare 設定は変えない**（`/api/manifest` の `no-store` とハッシュ付き URL で即時反映）
- 見た目と挙動は変えない（曲の完了直後にだけ再生済みへ切り替わる／感想シートの Liked・曲行固定列・kind 表示出し分けを維持）
- 公開 API の公開範囲を広げない。`/discover-map.json` の配信を止めない

---

## 1. 背景と分離前の実測

`ojimpo-music` リポジトリは本来「公開カタログサイトのガワ（UI・ルーティング・API 受け口・検証基盤）」であるべきだが、分離前は号データ・画像アセット・高頻度の聴取状況更新・歌詞同期まで同居しており、コンテンツ更新のたびにリポジトリへコミットが積み上がっていた。

### 実測値（2026-12-21 Phase 1 着手前）

| 項目 | 実測値 | 内訳・備考 |
|---|---|---|
| 総コミット数 | 818 件（土台整備後 827 件） | 聴取状況更新 96 件（関連含むと 155 件）、`?v=` 更新 178 件（現 193 件） |
| `.git/` サイズ | 約 173〜178 MB | 画像バイナリと高頻度更新の蓄積が主因 |
| `assets/` サイズ | 約 90 MB | **コンテンツ資産 約 81.7 MB**（`covers/` 40MB、`bg/` 26MB、`og/` 11MB、`art/` 4.7MB）＋ **ガワ資産 約 9.5 MB**（`fonts/` 9.4MB、`icon/` 100KB） |
| `data/` サイズ | 約 208 KB | `issues.js`（193KB）、`site.js`（2.3KB）、`lyrics.js`（1.5KB・Phase 1 で削除済み）、`weeks.js`（0.9KB） |

---

## 2. 確定アーキテクチャ: NAS 正本＋`musica` エンジン＋`ojimpo-music` ガワ

```text
[musica (private repo: エンジンのみ)]       [NAS 正本・公開配信層]              [ojimpo-music (public repo: ガワのみ)]
  ├─ リコメンドエンジン                       /home/kouki/docker/ojimpo-music/   ├─ index.html / map.html
  ├─ 選曲ロジック・プロンプト                   ├─ content/ (公開コンテンツ正本)    ├─ css/ / js/ / data/site.js
  └─ (コンテンツ正本は持たない)                │   ├─ manifest.json               ├─ assets/fonts/ / assets/icon/
                                              │   ├─ heard.json   (Phase 1 済)   ├─ feedback/app.py (API + OGP)
[書き手スクリプト (git コミットしない)]         │   ├─ lyrics.json  (Phase 1 済)   └─ scripts/ + tests/
  ├─ update_heard.py (30分ごと) ─────────────▶ │   ├─ discover-map.json (P1 済)        │
  ├─ update_lyrics.py (Cosense同期) ─────────▶ │   ├─ issues.json  (Phase 2 予定)      ▼ (ガワ変更時のみ deploy.sh)
  ├─ Discover Map 生成 ──────────────────────▶ │   ├─ weeks.json   (Phase 2 予定) /docker/ojimpo-music/site/
  └─ 定期便発行 (Phase 2) ───────────────────▶ │   └─ assets/{covers,bg,art,og}/
                                              ├─ content-snapshots/ (自動世代保存)
                                              │   ├─ <YYYYMMDD-HHMMSS>/ (rsync --link-dest、直近30世代)
                                              │   └─ latest -> <最新>
                                              │
          ┌───────────────────────────────────┴──────────────────────────────────┐
          ▼ (:ro マウント)                      ▼ (:ro マウント)                  ▼ (:ro マウント)
   nginx 本番 (:8540)                  feedback コンテナ                nginx プレビュー (:8541)
   - /           -> site/              - /api/manifest: manifest.json   - /        -> dev/ojimpo-music
   - /content/   -> content/           - /api/heard-live: heard.json    - /content/-> content/
   - /discover-map.json                - OGP 差し込み                   - /discover-map.json
       -> content/discover-map.json                                     - 書き込みAPI 403遮断
```

### プライバシー境界の設計

| 区分 | 含まれるデータ | 置き場所 | 公開可否 |
|---|---|---|---|
| **秘密情報（認証）** | Spotify / Last.fm トークン・API キー・`secrets.env` | NAS 上の `feedback/secrets.env`・`feedback-data/spotify-token.json`（**git 外**） | 不可 |
| **私的データ（エンジン入力）** | 好みプロファイル、感想ログ（`feedback-data/feedback.jsonl`）、未承認の Guest Selector 投稿（`guest.jsonl`）、Flow セッション記録（`flow-sessions.jsonl`）、聴取履歴分析（`outcomes.json` 等） | NAS の `feedback-data/`（git 外／非公開） | 不可 |
| **公開コンテンツ正本** | `heard.json`・`lyrics.json`・`discover-map.json`・`manifest.json`（Phase 2 で `issues.json`・`weeks.json`・完成画像も移行予定） | NAS 上の `/home/kouki/docker/ojimpo-music/content/`＋`content-snapshots/` | 公開可 |
| **サイトのガワ** | HTML / CSS / JS / `data/site.js` / 自己ホストフォント・アイコン / `feedback/app.py` / 検証・運用スクリプト | `ojimpo-music`（public repo） | 公開可 |

**流出防止の原則**:
- `heard.json` および `/api/heard-live` は現行どおり号 id・曲 index・回数・時刻のみ（`/api/heard-live` は `{plays, lastPlayAt}` のみ）とし、曲名やカタログ外の聴取履歴は一切出さない。
- `/api/manifest` は `feedback/app.py` のホワイトリスト（`version`, `updatedAt`, `heard`, `lyrics`, `discoverMap`, `hashes`）のみを返す。

### スナップショットと復旧設計（Phase 1 実装済み）

- コンテンツ正本を git に置かない代わりに、書き込みスクリプト（`update_heard.py` / `update_lyrics.py`）が**変更を書き込む直前**に `scripts/content_snapshot.sh` を自動実行する。
- 方式は `rsync -a --link-dest=<latest>` によるハードリンク世代保存（追加ツールやパスワード管理が不要で、未変更ファイルは inode を共有してディスクを圧迫しない）。
- 保存先は `/home/kouki/docker/ojimpo-music/content-snapshots/<YYYYMMDD-HHMMSS>/`、保持上限は直近 30 世代（`KEEP_SNAPSHOTS` で調整可能）。変更が無いとき（30分ごとの heard refresh で差分 0 のとき）はスナップショットを取らず完全 no-op とする。
- 復旧手順は [README.md](../README.md) に明記し、一時ディレクトリへの復元・`diff -rq` 0 差分を確認済み。

---

## 3. Cloudflare キャッシュ（`max-age=14400`）への対処

Cloudflare 設定は変えず、以下の仕組みで即時反映を実現する（Phase 1 で実稼働確認済み）：

| データ種別 | 配信 URL | キャッシュ戦略 | 即時反映の仕組み |
|---|---|---|---|
| **入口マニフェスト** | `GET /api/manifest`（`feedback/app.py`） | `Cache-Control: no-store`（CF `DYNAMIC`） | 常に最新 JSON を返す（約 300 バイト） |
| **聴取状況正本** | `/content/heard.json?v=<sha256先頭8桁>` | nginx `no-cache`（CF はクエリ込みでキャッシュ） | 内容が変わるたびに `manifest.json` の `?v=` ハッシュが変わるため即座に新版を取得 |
| **フッター歌詞** | `/content/lyrics.json?v=<sha256先頭8桁>` | 同上 | 同上 |
| **Discover Map** | `/discover-map.json`（`manifest` には `?v=<hash8>` も掲載） | nginx `no-cache` | 既存 `/map` の URL 互換を維持しつつ `content/discover-map.json` を配信 |
| **ライブ聴取判定** | `GET /api/heard-live` | `Cache-Control: no-store`（サーバ側10秒キャッシュ） | `content/heard.json` を正本値として優先参照し、Spotify `recently-played` の完了再生と大きい方を返す |
| **ガワの CSS / JS** | `css/style.css?v=<git-hash>` 等 | 現行どおり `deploy.sh` が `?v=` 更新 | ガワ変更時のみ更新 |

---

## 4. 書き手・読み手の棚卸し（Phase 1 完了時点）

| コンポーネント | 読み取り元（現在） | 書き込み先（現在） | git コミット | 備考 |
|---|---|---|---|---|
| **聴取反映（heard refresh、30分ごと）** | `feedback-data/outcomes.json` | **`scripts/update_heard.py`** → NAS `content/heard.json`＋`manifest.json` | **なし（0回）** | Phase 1 実装済み。変更なしは完全 no-op、変更時は事前スナップショット |
| **歌詞同期（Cosense）** | Cosense「ojimpo music フッター歌詞」→ JSON | **`scripts/update_lyrics.py`** → NAS `content/lyrics.json`＋`manifest.json` | **なし（0回）** | Phase 1 実装済み。`data/lyrics.js` は git から削除済み |
| **Discover Map** | 外部生成ジョブ、`map.html` は `/discover-map.json` | NAS `content/discover-map.json` | **なし（0回）** | Phase 1 実装済み。nginx が `/discover-map.json` を `content/` から配信 |
| **ライブ聴取判定（`/api/heard-live`）** | `content/heard.json`（優先）＋`/site/data/issues.js`（曲URI対応）＋Spotify `recently-played` | なし | なし | Phase 1 実装済み。応答スキーマ不変（号id・曲index・plays・lastPlayAt のみ） |
| **フロントエンド（`js/app.js`, `js/lyric.js`）** | 起動時に `/api/manifest` → `heard.json` / `lyrics.json` を fetch（失敗時は埋め込み継続・歌詞非表示） | なし | なし | Phase 1 実装済み。`heard.json` が `issues.js` の値より優先 |
| **定期便発行（平日朝・リクエスト週2回）** | Cosense、Spotify/Last.fm、既存号データ | `data/{issues,weeks}.js`・`assets/` → `deploy.sh` | あり（Phase 2 で NAS `content/` へ移行予定） | Phase 1 では未変更（平日 04:30 発行への影響ゼロ） |
| **OGP 差し込み・生成** | `/site/data/{issues,weeks}.js`、`assets/og/` | `assets/og/og-<id>.png` | あり（Phase 2 で `content/` へ移行予定） | Phase 1 では未変更 |

---

## 5. 段階分け移行計画と進捗

### Phase 1: 高頻度ノイズの切り離し（実装済み・2026-12-21）
- NAS に `/home/kouki/docker/ojimpo-music/content/` と `/home/kouki/docker/ojimpo-music/content-snapshots/` を新設。
- `heard.json`（現行 `issues.js`/`outcomes.json` から初期移行、24号・237曲）、`lyrics.json`（現行 `data/lyrics.js` から移行、9件）、`discover-map.json`（`site/discover-map.json` から移行）、`manifest.json` を配置。
- `compose.yaml`・`nginx.conf`・`nginx-preview.conf` を更新し、本番・プレビュー・feedback へ `content/` を `:ro` マウント。`/content/`・`/discover-map.json`・`/api/manifest` を公開・プレビュー両方で配信。
- `feedback/app.py` に `GET /api/manifest`（`no-store`・公開ホワイトリスト）を追加し、`/api/heard-live` の正本参照を `content/heard.json` 優先へ更新。
- フロントエンド（`js/app.js`, `js/lyric.js`, `js/owner.js`, `index.html`）を `/api/manifest` 経由の `heard.json` / `lyrics.json` 読み込みへ移行（fetch 失敗時は埋め込みデータで継続、歌詞は非表示で壊れない）。`data/lyrics.js` を git から削除。
- 書き手スクリプト（`scripts/update_heard.py`, `scripts/update_lyrics.py`, `scripts/content_snapshot.sh`, `scripts/content_lib.py`）とデータ検証拡張（`scripts/validate_data.py --content-dir`）・単体テストを追加。
- これにより、**heard refresh（30分ごと）と lyrics sync による git コミットと `?v=` 更新がゼロ**になった。

### Phase 2: 号データ JSON 化・画像分離・`musica` エンジン連携（未実装・今後の課題）
- 号データ（`issues.json`, `weeks.json`）とコンテンツ画像（`covers/`, `bg/`, `art/`, `og/`）を NAS `content/` へ移行し、定期便発行（`musica` エンジン）の出力先を `content/` へ切り替える。
- `feedback/app.py`（OGP 差し込み・`/api/heard-live`）と `scripts/generate_og.py`・`scripts/flow_pool.py` を `content/issues.json` の `json.load` へ切り替え、JS 正規表現パーサを撤去。
- `js/app.js` から `data/issues.js`・`data/weeks.js` の埋め込みを外し、`/api/manifest` からの非同期初期化へ一本化。
- `ojimpo-music` の単体テスト・見た目検査用に `tests/fixtures/content/` を用意し、ガワ単体で完結する検証構成へ移行。
- 安定稼働後に `ojimpo-music` から `data/{issues,weeks}.js` と `assets/{covers,bg,art,og}/` を削除（過去履歴は書き換えない）。

---

## 6. 過去履歴（`.git`）の扱い（確定）

- **履歴は書き換えない**。既存コミットハッシュ・リリース・`DEVLOG.md` の記録を保持し、`force-push` を行わない。高頻度コミットと今後の画像追加が止まることで `.git` の増加は頭打ちになる。
