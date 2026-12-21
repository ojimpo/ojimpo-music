# コンテンツ分離 設計・移行記録

> **ステータス**: **Phase 1・Phase 2 完了（2026-12-21）**
> **対象**: `ojimpo/ojimpo-music`（サイトのガワ）・NAS コンテンツ正本（`content/`）・`ojimpo/musica`（private: リコメンドエンジン）

---

## ユーザー最終決定（変更不可・2026-12-21 確定）

- **コンテンツ正本はリポジトリに入れず、NAS 正本（`/home/kouki/docker/ojimpo-music/content/`）＋自動スナップショット（`content-snapshots/`）** で管理する
- **`ojimpo/musica` はリコメンドエンジンだけの private リポジトリ**（コンテンツ正本は持たない。description: `Will you marry me when I get classical music?`）
- **`ojimpo/ojimpo-music` はサイトのガワのみ**。過去履歴（`.git`）は書き換えない
- **Cloudflare 設定は変えない**（`/api/manifest` の `no-store` とハッシュ付き URL で即時反映）
- 見た目と挙動は変えない（曲の完了直後にだけ再生済みへ切り替わる／感想シートの Liked・曲行固定列・kind 表示出し分けを維持）
- 公開 API の公開範囲を広げない。`/discover-map.json`・`/map`・号単独 URL・OGP・`/assets/...` の配信を止めない

---

## 1. 背景と分離前後の実測

`ojimpo-music` リポジトリは本来「公開カタログサイトのガワ（UI・ルーティング・API 受け口・検証基盤）」であるべきだが、分離前は号データ・画像アセット・高頻度の聴取状況更新・歌詞同期まで同居しており、コンテンツ更新のたびにリポジトリへコミットが積み上がっていた。

| 項目 | 分離前（2026-12-21 Phase 1 前） | Phase 2 完了時点 |
|---|---|---|
| 作業ツリーの `data/` | 約 208 KB（`issues.js`, `weeks.js`, `lyrics.js`, `site.js`） | `site.js` のみ（約 2.3 KB） |
| 作業ツリーの `assets/` | 約 90 MB（`covers/` 40MB, `bg/` 26MB, `og/` 11MB, `art/` 4.7MB, `fonts/` 9.4MB, `icon/` 100KB） | ガワ資産のみ（`fonts/`, `icon/` 約 9.5 MB） |
| コンテンツ更新に伴う git コミット | 聴取更新 30分ごと・歌詞同期・号追加のたびにコミット＋`?v=` 更新 | **0 回**（NAS `content/` をアトミック更新＋自動スナップショット） |
| `.git/` 過去履歴 | 約 173〜178 MB | 書き換えなし（新規バイナリ・高頻度更新が止まり増加頭打ち） |

---

## 2. 確定アーキテクチャ: NAS 正本＋`musica` エンジン＋`ojimpo-music` ガワ

```text
[ojimpo/musica (private: エンジンのみ)]     [NAS 正本・公開配信層]              [ojimpo/ojimpo-music (ガワのみ)]
  NAS ~/dev/musica                           /home/kouki/docker/ojimpo-music/   NAS ~/dev/ojimpo-music
  ├─ engine/                                 ├─ content/ (公開コンテンツ正本)    ├─ index.html / map.html
  │   ├─ outcomes.py                         │   ├─ manifest.json               ├─ css/ / js/ / data/site.js
  │   ├─ taste_map.py ──────────────────────▶│   ├─ issues.json   (24号)        ├─ assets/fonts/ / assets/icon/
  │   ├─ similar_candidates.py               │   ├─ weeks.json    (2週)         ├─ feedback/app.py (API + OGP)
  │   ├─ alias_check.py                      │   ├─ heard.json                  └─ scripts/ + tests/
  │   ├─ cross_media.py / live_edges.py      │   ├─ lyrics.json                     │
  │   └─ pathfind.py / flow_pool.py          │   ├─ discover-map.json               ▼ (ガワ変更時のみ deploy.sh)
  ├─ config/ (aliases等)                     │   └─ assets/{covers,bg,art,og}/  /docker/ojimpo-music/site/
  ├─ profile/taste-profile.md (正本)├─ content-snapshots/ (直近30世代)
  └─ legacy/ (旧形式アーカイブ)               │   └─ <YYYYMMDD-HHMMSS>/ (hardlink)
                                             │
[書き手スクリプト (git コミットしない)]         │
  ├─ publish_issue.py (定期便・リクエスト) ──▶│
  ├─ update_heard.py (30分ごと) ────────────▶│
  ├─ update_lyrics.py (Cosense同期) ────────▶│
  └─ generate_og.py (横長OGP 1200x630) ─────▶│
                                             │
          ┌──────────────────────────────────┴──────────────────────────────────┐
          ▼ (:ro マウント)                     ▼ (:ro マウント)                  ▼ (:ro マウント)
   nginx 本番 (:8540)                 feedback コンテナ                nginx プレビュー (:8541)
   - /           -> site/             - /api/manifest: manifest.json   - /        -> dev/ojimpo-music
   - /content/   -> content/          - /api/heard-live: issues+heard  - /content/-> content/
   - /assets/{covers,bg,art,og}/      - OGP差し込み・旧URL 301         - /assets/{covers,bg,art,og}/
       -> content/assets/.../           (content/issues+weeks+assets/og)   -> content/assets/.../
   - /discover-map.json                                                - /discover-map.json
       -> content/discover-map.json                                    - 書き込みAPI 403遮断
```

---

## 3. ガワ／コンテンツ／エンジン棚卸し

| 区分 | 資産 | 配置先 | 判断理由・備考 |
|---|---|---|---|
| **ガワ** | `index.html`, `map.html`, `flow/`, `lineage/`, `sample/`, `css/`, `js/`, `data/site.js`, `manifest.webmanifest` | `ojimpo-music` | UI・ルーティング・種別定義・設定 |
| **ガワ** | `assets/fonts/`, `assets/icon/` | `ojimpo-music` | 自己ホストフォント・favicon/アイコンはサイト全体で共有 |
| **ガワ** | `feedback/app.py`, `Dockerfile` | `ojimpo-music` | 公開 API・OGP 差し込み・認証受け口（実行時に `content/` を読む） |
| **ガワ（運用・書き手）** | `scripts/validate_data.py`, `publish_issue.py`, `update_heard.py`, `update_lyrics.py`, `generate_og.py`, `content_snapshot.sh`, `content_lib.py`, `visual_check.py`, `deploy.sh`, `run_tests.sh`, `tests/` | `ojimpo-music` | コンテンツ検証ゲート・スナップショット・サイト描画と密結合する公開ツール群 |
| **コンテンツ** | `issues.json`, `weeks.json`, `heard.json`, `lyrics.json`, `discover-map.json`, `manifest.json` | NAS `content/`（git 外） | 号・週・聴取・歌詞・マップの公開正本 |
| **コンテンツ** | `assets/covers/`, `assets/bg/`, `assets/art/motif-*.png`, `assets/og/og-*.png` | NAS `content/assets/`（git 外） | 号ごとのジャケット・背景・モチーフ・横長 OGP（既存 `/assets/...` へ nginx alias） |
| **コンテンツ（境界・URL 互換配置）** | `assets/art/vinyl.png`（既定フォールバックヴィネット）、`assets/og/og.png`（サイト共通 OGP） | NAS `content/assets/`（git 外） | 性質はガワ寄りだが、`/assets/art/`・`/assets/og/` を丸ごと `content/assets/` へ alias する設計上、URL 互換維持のため `content/assets/` に配置 |
| **除外（非公開・不要中間物）** | `assets/art/raw/`（初期生成の作業原画）、`assets/covers/media-generation-*.json`（生成メタ JSON） | 公開 `content/` に含めず git からも削除（過去履歴のみ保持） | 公開不要・従来から `deploy.sh` 除外／プレビュー 404 遮断対象 |
| **エンジン** | `outcomes.py`, `taste_map.py`, `similar_candidates.py`, `alias_check.py`, `cross_media.py`, `live_edges.py`, `pathfind.py`, `config/{aliases,alias-exclusions,known-artists}.json` | `ojimpo/musica`（private） | 聴取分析・好み地図・候補探索・名寄せロジック |
| **エンジン（境界・二重配置）** | `flow_pool.py` | `ojimpo-music/scripts/flow_pool.py`（簡易フォールバック・テスト用）＋`musica/engine/flow_pool.py`（今後の高度化母体） | 現状は直近号の実曲から単純生成する試作。今後エンジン側の高度化は `musica` 側で進め、`feedback-data/flow-pool.json` へ同形式で上書きする方針 |
| **エンジン（好みプロファイル正本）** | `profile/taste-profile.md` | **`musica/profile/` が正本**（2026-12-21 本人決定）、NAS `feedback-data/taste-profile.md` は実行用コピー | 夜間分析が musica を更新してコミット・pushし、feedback-data へ実行用コピーを同期する。エンジンを共通のエンジンとして育てるのが主目的で、エンジン内容の頻繁なコミットは許容 |
| **私的データ・秘密情報** | `feedback-data/{feedback.jsonl,guest.jsonl,flow-sessions.jsonl,outcomes*.json,taste-map.json,survey-answers.jsonl,spotify-token.json}`, `feedback/secrets.env` | NAS `feedback-data/` / `feedback/secrets.env`（git 外） | 公開 repo・公開配信（`content/`, `site/`）はもちろん、`musica` にもトークン・`secrets.env`・生ログは入れない |

---

## 4. Cloudflare キャッシュ（`max-age=14400`）への対処

Cloudflare 設定は変えず、以下の仕組みで即時反映を実現する：

| データ種別 | 配信 URL | キャッシュ戦略 | 即時反映の仕組み |
|---|---|---|---|
| **入口マニフェスト** | `GET /api/manifest`（`feedback/app.py`） | `Cache-Control: no-store`（CF `DYNAMIC`） | 常に最新 JSON を返す（ホワイトリスト出力） |
| **号・週・聴取・歌詞 JSON** | `/content/{issues,weeks,heard,lyrics}.json?v=<sha256先頭8桁>` | nginx `no-cache`（CF はクエリ込みキャッシュ） | 内容が変わるたびに `manifest.json` の `?v=` が変わるため即座に新版を取得 |
| **Discover Map** | `/discover-map.json`（`manifest` には `?v=<hash8>` も掲載） | nginx `no-cache` | 既存 `/map` の URL 互換を維持しつつ `content/discover-map.json` を配信 |
| **コンテンツ画像** | `/assets/{covers,bg,art,og}/...` | nginx `max-age=600`（alias で `content/assets/` 配信） | 既存 URL・OGP リンク完全互換。同名差し替え時は `issues.json` 側に `?v=` を付与 |
| **ライブ聴取判定** | `GET /api/heard-live` | `Cache-Control: no-store`（サーバ側10秒キャッシュ） | `content/issues.json` の Spotify ID と `content/heard.json` を参照し、Spotify `recently-played` 完了再生と大きい方を返す |
| **ガワの CSS / JS** | `css/style.css?v=<git-hash>` 等 | `deploy.sh` がガワ変更時のみ `?v=` 更新 | ガワ変更時のみ更新 |

---

## 5. 書き手・読み手の棚卸し（Phase 2 完了時点）

| コンポーネント | 読み取り元 | 書き込み先 | git コミット | 備考 |
|---|---|---|---|---|
| **定期便・リクエスト便発行** | Cosense, Spotify/Last.fm, 既存 `content/issues.json` | **`scripts/publish_issue.py`** → NAS `content/{issues,weeks,manifest}.json`＋`content/assets/` | **なし（0回）** | マージ・検証ゲート・事前スナップショット・アトミック置換・`--generate-og` 連携 |
| **OGP 画像生成** | `content/issues.json`, `content/assets/`, `data/site.js` | **`scripts/generate_og.py`** → NAS `content/assets/og/og-<id>.png` | **なし（0回）** | 一時 HTTP サーバ経由で headless Chrome 撮影（1200×630） |
| **聴取反映（heard refresh、30分ごと）** | `musica/engine/outcomes.py`（`content/issues.json` + Last.fm DB → `outcomes.json`） | **`scripts/update_heard.py`** → NAS `content/{heard,manifest}.json` | **なし（0回）** | 変更なしは完全 no-op、変更時は事前スナップショット |
| **歌詞同期（Cosense）** | Cosense「ojimpo music フッター歌詞」→ JSON | **`scripts/update_lyrics.py`** → NAS `content/{lyrics,manifest}.json` | **なし（0回）** | 変更なしは完全 no-op、変更時は事前スナップショット |
| **Discover Map** | Last.fm DB/API, `musicbrainz.json`, `live.json` | **`musica/engine/taste_map.py`** → `feedback-data/taste-map.json`＋NAS `content/discover-map.json`＋`manifest.json` | **なし（0回）** | 公開 URL `/discover-map.json`・`/map` 不変 |
| **ライブ聴取判定（`/api/heard-live`）** | `content/issues.json`, `content/heard.json`, Spotify `recently-played` | なし | なし | 応答スキーマ不変（号id・曲index・plays・lastPlayAt のみ） |
| **OGP 差し込み・旧 URL 301** | `content/issues.json`, `content/weeks.json`, `content/assets/og/`, `site/index.html` | なし | なし | JS 正規表現パーサ完全廃止 |
| **フロントエンド（`js/app.js`, `js/lyric.js`）** | 起動時に `/api/manifest` → `issues.json` / `weeks.json` / `heard.json` / `lyrics.json` を並列 fetch | なし | なし | 取得失敗時はエラー表示＋再試行ボタン（真っ白にならない） |

---

## 6. 移行完了記録

### Phase 1: 高頻度ノイズの切り離し（完了・2026-12-21）
- NAS `content/`・`content-snapshots/` 新設、`heard.json` / `lyrics.json` / `discover-map.json` / `manifest.json` 移行、`data/lyrics.js` 削除、`update_heard.py` / `update_lyrics.py` / `content_snapshot.sh` / `/api/manifest` 実装。

### Phase 2: 号データ JSON 化・画像分離・`publish_issue.py`・`ojimpo/musica` 切り出し（完了・2026-12-21）
- `data/issues.js`（24号）・`data/weeks.js`（2週）を `content/issues.json`・`content/weeks.json` へ移行し、`assets/{covers,bg,art,og}/`（`art/raw/`・生成メタ JSON 除外）を `content/assets/` へ移行。git から削除（過去履歴は保持）。
- 本番・プレビュー両 nginx に `/assets/{covers,bg,art,og}/` → `/content/assets/.../` alias を追加し、既存 URL・OGP 互換を完全維持。
- `feedback/app.py` から JS 正規表現パーサを撤去し、`content/{issues,weeks,heard}.json`・`content/assets/og/` の JSON 参照へ一本化。`/api/manifest` に `issues` / `weeks` を追加。
- フロントエンド（`index.html`, `js/app.js`, `js/disc.js`, `js/owner.js`, `css/style.css`）を `/api/manifest` からの非同期初期化と取得失敗時のエラー＋再試行 UI へ移行。見た目検査4画面で既存ゴールデンと差分ほぼゼロ（`max_mean_rgb_diff: 0.0`）を確認。
- `scripts/publish_issue.py` を新設し、ダミー号での公開→公開 URL / OGP 確認→スナップショット復旧（本番残存ゼロ）まで実機検証。
- `scripts/{validate_data,generate_og,flow_pool,visual_check}.py`・`deploy.sh`・`run_tests.sh`・`tests/` を新構成へ対応。
- private リポジトリ `ojimpo/musica`（description: `Will you marry me when I get classical music?`、ローカル NAS `~/dev/musica`）を作成し、エンジン資産を切り出し。

---

## 7. 過去履歴（`.git`）の扱い（確定）

- **履歴は書き換えない**。既存コミットハッシュ・リリース・`DEVLOG.md` の記録を保持し、`force-push` を行わない。
