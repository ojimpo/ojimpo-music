# コンテンツ分離 設計案

> **ステータス**: 設計案（未実装・承認待ち）
> **対象**: `ojimpo-music`（サイト本体）とコンテンツ／リコメンドエンジンの分離

---

## 1. 背景と現状の実測

`ojimpo-music` リポジトリは本来「公開カタログサイトのガワ（UI・ルーティング・API 受け口・検証基盤）」であるべきだが、現在は号データ・画像アセット・高頻度の聴取状況更新まで同居しており、コンテンツ更新のたびにリポジトリへコミットが積み上がっている。

### 実測値（2026-12-21 時点）

| 項目 | 実測値 | 内訳・備考 |
|---|---|---|
| 総コミット数 | 818 件（整備直後 827 件） | 聴取状況更新 96 件（関連含むと 155 件）、`?v=` 更新 178 件（現 193 件） |
| `.git/` サイズ | 約 173〜178 MB | 画像バイナリと高頻度更新の蓄積が主因 |
| `assets/` サイズ | 約 90 MB | **コンテンツ資産 約 81.7 MB**（`covers/` 40MB、`bg/` 26MB、`og/` 11MB、`art/` 4.7MB）＋ **ガワ資産 約 9.5 MB**（`fonts/` 9.4MB、`icon/` 100KB） |
| `data/` サイズ | 約 208 KB | `issues.js`（193KB）、`site.js`（2.3KB）、`lyrics.js`（1.5KB）、`weeks.js`（0.9KB） |

### 現行アーキテクチャの課題

1. **コミットノイズ**: 30分ごとの聴取反映（heard refresh）が `data/issues.js` の `plays` / `lastPlayAt` を書き換え、そのたびにデプロイ用の `?v=` 更新コミットが連発される。
2. **バイナリ肥大**: 号が増えるたびにジャケット・背景・挿絵・OGP（1号あたり数 MB）がガワリポジトリの `.git` に積み上がる。
3. **責務の混在**: サイト側（`feedback/app.py`、`scripts/generate_og.py`、`scripts/flow_pool.py`）が `data/issues.js` を正規表現でパースしており、コンテンツ書式の揺れに弱い。
4. **キャッシュの結合**: Cloudflare ゾーンの Browser Cache TTL が `max-age=14400`（4時間）で上書きするため、データだけの更新でも `index.html` の `?v=` を毎回書き換えてコミットする運用になっている。

---

## 2. 中心案（推奨）: `musica` 切り出し＋公開生成物エクスポート方式

### 全体像

リコメンドエンジンとコンテンツの正本を別リポジトリ（第一候補: **`musica`**、非公開）へ切り出し、そこから**公開用の JSON と画像だけを生成して NAS 上の配信ディレクトリへ出力**する。`ojimpo-music`（ガワ）は実行時に同一オリジンからその生成物を読む。

```text
[musica (private repo)]                    [NAS 公開配信層]                 [ojimpo-music (public repo)]
  ├─ リコメンドエンジン                      /docker/ojimpo-music/            ├─ index.html / map.html
  ├─ 私的データ（好み・分析・下書き）          ├─ content/  (公開生成物)        ├─ css/ / js/ / data/site.js
  ├─ 号正本（文章・選曲メタ・週テーマ）         │   ├─ manifest.json           ├─ assets/fonts/ / assets/icon/
  └─ publish パイプライン ──(allowlist抽出)──▶ │   ├─ issues.<hash>.json      ├─ feedback/app.py (API + OGP)
        │                                     │   ├─ weeks.<hash>.json       └─ scripts/ + tests/
        └─ 公開前ゲート: validate_data.py      │   ├─ lyrics.<hash>.json               │
                                              │   ├─ heard.json (30分更新)             ▼ (ガワ変更時のみ deploy.sh)
[高頻度ジョブ (git コミットしない)]             │   ├─ discover-map.json       /docker/ojimpo-music/site/
  ├─ heard refresh (30分ごと) ───────────────▶ │   └─ assets/{covers,bg,art,og}/
  ├─ 歌詞同期 (Cosense) ─────────────────────▶ │
  └─ Discover Map 再計算 ────────────────────▶ │
                                              │
          ┌───────────────────────────────────┴──────────────────────────────────┐
          ▼ (:ro マウント)                      ▼ (:ro マウント)                  ▼ (:ro マウント)
   nginx 本番 (:8540)                  feedback コンテナ                nginx プレビュー (:8541)
   - /           -> site/              - OGP 差し込み: issues.json      - /        -> dev/ojimpo-music
   - /content/   -> content/           - /api/heard-live: heard.json    - /content/-> content/
   - /assets/{covers,bg,art,og}/       - /api/manifest: manifest.json   - /assets/{covers,bg,art,og}/
       -> content/assets/...
```

### 新リポジトリの仮仕様（未確定・確認事項あり）

- **リポジトリ名（第一候補）**: **`musica`**（ブランデー戦記「Musica」由来。当初案の `music-recommend-engine` は長いため短縮）
  - **名前衝突・分かりやすさの検討**: GitHub 個人アカウント配下（`ojimpo/musica`）であれば他者とは衝突せず、普段の会話やディレクトリ名も短くて扱いやすい。一方、自分のリポジトリ一覧で `ojimpo-music` との関連を一目で揃えたい場合は `ojimpo-musica` 等の接頭辞を付ける選択肢もある（ただし `ojimpo/` オーナー配下で接頭辞が重複する面もある）。
- **公開範囲**: **非公開（private）前提**
- **description 候補**（ブランデー戦記「Musica」の歌詞「私がクラシックを分かるようになったら結婚してくれる？」の英訳風。いずれも案として残す）:
  - 案 A（意訳）: `Will you marry me once classical music clicks?`
  - 案 B（直訳寄り）: `Will you marry me when I get classical music?`

### プライバシー境界の設計

private な `musica` と public な `ojimpo-music`・公開サイトの間で、私的データが誤って外に出ない境界を明確に切る。

| 区分 | 含まれるデータ | 置き場所 | 公開可否 |
|---|---|---|---|
| **秘密情報（認証）** | Spotify / Last.fm トークン・API キー・`secrets.env` | NAS 上の `feedback/secrets.env`・`feedback-data/spotify-token.json`（**git 外**） | 不可 |
| **私的データ（エンジン入力）** | 好みプロファイル、感想ログ（`feedback-data/feedback.jsonl`）、未承認の Guest Selector 投稿（`guest.jsonl`）、Flow セッション記録（`flow-sessions.jsonl`）、聴取履歴の分析中間物、未公開の下書き | `musica`（private）および NAS の `feedback-data/` | 不可 |
| **公開カタログ正本** | 号のタイトル・リード・解説・曲リスト・週テーマ・フッター歌詞・完成画像（ジャケ・背景・挿絵・OGP） | `musica`（private）※画像バイナリの扱いは後述 | 公開用に変換して可 |
| **公開生成物（配信用）** | `manifest.json`、`issues.<hash>.json`、`weeks.<hash>.json`、`lyrics.<hash>.json`、`heard.json`、`discover-map.json`、`assets/{covers,bg,art,og}/` | NAS 上の `/home/kouki/docker/ojimpo-music/content/` | 公開可 |

**流出防止の原則**:
- エクスポート処理は「除外リスト（denylist）」ではなく**許可リスト（allowlist）**で公開フィールドだけを書き出す。
- `heard.json` および `/api/heard-live` は現行どおり「号 id・曲 index・回数・最終再生開始時刻」のみとし、曲名やカタログ外の聴取履歴は一切出さない。
- `ojimpo-music`（ガワ）は実行時に同一オリジンの `/content/...` と `/api/...` を読むだけなので、private リポジトリのアクセストークンをフロントエンドや公開コンテナに置く必要がない。

### コミット頻度の整理（`musica` 側が同じ罠に陥らないための線引き）

「ガワのコミット汚れを `musica` にそのまま移すだけ」にしないため、更新種別ごとに git コミットする／しないを明確に分ける。

| 更新の種類 | 頻度目安 | `musica` へ git コミットするか | 理由 |
|---|---|---|---|
| エンジン・プロンプト・選定ロジック変更 | 随時 | **する** | 設計・判断の履歴として必須 |
| 号の発行（平日5号＋リクエスト週2号） | 週 5〜7 回 | **する**（テキスト正本のみ推奨） | 年 300〜360 コミット程度。記事正本として差分管理する価値が高い |
| 週テーマ追加・好みプロファイル更新 | 週 1〜数回 | **する** | 選曲判断の変遷を追える |
| 聴取状況更新（heard refresh） | 30分ごと（年 ~17,500 回） | **しない** | 生成物 `content/heard.json` へアトミック書き出し（tmp → rename）のみ |
| 歌詞同期（Cosense → `lyrics`） | 定期 | **しない** | 正本は Cosense 側。生成物 `content/lyrics.<hash>.json` 書き出しのみ |
| Discover Map / Flow プール再生成 | 定期・随時 | **しない** | 派生生成物。`content/discover-map.json` / `feedback-data/flow-pool.json` 書き出しのみ |
| `?v=` 更新コミット | （現行 193 件） | **コンテンツ更新では発生しない** | JSON / 画像はコンテンツハッシュ（または API 経路）で即時反映するため |

**画像バイナリ（現在約 82MB・月 30〜40MB 増）の扱い**については、`musica` 側の `.git` 肥大化を防ぐ観点から以下の3案を整理する（決めてほしい点にも含める）：
- **画像案 1（推奨）**: 画像は git に入れず **NAS の正本ストレージ（`content/assets/` または専用ディレクトリ）＋定期バックアップ**で管理し、`musica` の git にはテキスト正本（JSON/Markdown/YAML）とファイル参照・ハッシュのみ記録する。
- **画像案 2**: 当面は `musica` へそのままコミットし、`.git` が 500MB を超えた時点で LFS または NAS 正本へ切り出す。
- **画像案 3**: `musica` で最初から Git LFS を使う（無料枠 1GB / 帯域制限を意識する必要あり）。

---

## 3. コンテンツ置き場の候補比較とキャッシュ戦略

### 候補比較

| 観点 | 案 A（推奨・中心案）:<br>`musica`（private）→ NAS `content/` 配信 | 案 B:<br>NAS のディレクトリを直接正本・配信（git なし） | 案 C:<br>コンテンツ専用別リポジトリ（エンジンとはさらに分離） | 案 D:<br>外部オブジェクトストレージ（Cloudflare R2 等）配信 |
|---|---|---|---|---|
| **ガワの `.git` 肥大防止** | ◎ 完全に止まる | ◎ 完全に止まる | ◎ 完全に止まる | ◎ 完全に止まる |
| **正本の一元性・変更履歴** | ◎ エンジンと号正本が1箇所に揃い、選曲〜記事の文脈が追える | △ テキスト正本の差分履歴・レビューが弱い | ○ 履歴はあるがエンジンと2リポジトリ横断になる | △ ストレージ自体は履歴管理が弱い（別途正本が要る） |
| **プライバシー境界** | ◎ private リポジトリ内で完結し、allowlist で公開物のみ出力 | ○ NAS 内に閉じるが、私的データとの境界設計が緩くなりがち | △ 公開物専用にすれば明快だが同期経路が増える | ○ 公開バケットに生成物だけ置ける |
| **運用コスト・障害点** | ◎ 既存の NAS + Docker + nginx + Cloudflare Tunnel で完結 | ◎ 最小構成 | △ リポジトリ数・デプロイ経路が増えて煩雑 | △ 外部サービス・認証鍵・CORS・キャッシュパージ管理が増える |
| **プレビュー (:8541) / 検証との相性** | ◎ `content/` を `:ro` マウントするだけで本番実データ検証が可能 | ◎ 同様 | ○ 同様 | △ ローカル/プレビューからの取得経路に工夫が要る |

**案 A（`musica` 案）の利点**:
- 既存の NAS + Docker 基盤をそのまま活かせ、追加の有料サービスや外部障害点が増えない。
- リコメンドエンジン・好み分析・号正本が1つの private リポジトリにまとまるため、エージェントが選曲〜生成〜公開まで一気通貫で扱いやすい。
- 公開側（`ojimpo-music`）はガワに専念でき、public リポジトリとして綺麗に保てる。

**案 A（`musica` 案）の欠点と緩和策**:
- **欠点 1**: `ojimpo-music` 単体を clone しただけでは本番コンテンツが手元にない（ローカル確認やテストが動きにくい）。
  - **緩和策**: テスト・見た目検査用に最小限の固定フィクスチャ（2〜3号分）を `ojimpo-music/tests/fixtures/` に同梱し、単体でテスト完結させる（第7節）。実データ確認は Tailnet プレビュー（`:8541`）を使う。
- **欠点 2**: `musica` に画像までコミットすると `musica` の `.git` が肥大化する。
  - **緩和策**: 前述の「画像案 1（画像は NAS 正本＋バックアップ、git はテキストのみ）」を採れば回避できる。

### 実行時 JSON 取得と Cloudflare キャッシュ（`max-age=14400`）の扱い

現状、Cloudflare ゾーンの Browser Cache TTL が `max-age=14400`（4時間）で応答ヘッダを上書きするため、同一 URL のまま中身を差し替えてもブラウザは最大4時間古い内容を掴む。分離後は以下の設計で `?v=` コミット運用から脱却する。

#### 1. コンテンツ種別ごとの配信・キャッシュ方針

| データ種別 | 配信 URL（例） | キャッシュ戦略 | 更新時の即時反映の仕組み |
|---|---|---|---|
| **入口マニフェスト** | `GET /api/manifest`（`feedback` 経由、または nginx で no-store） | `Cache-Control: no-store`（非キャッシュ） | 常に最新を返す（数百バイト）。`issues` / `weeks` / `lyrics` の最新 URL（ハッシュ付き）を案内する |
| **号・週・歌詞 JSON** | `/content/issues.<hash8>.json`<br>`/content/weeks.<hash8>.json`<br>`/content/lyrics.<hash8>.json` | `Cache-Control: public, max-age=31536000, immutable` | 内容が変わるたびにファイル名のハッシュが変わるため、Cloudflare が `14400` を付けても**常に即座に新版を取得**できる |
| **聴取状況（30分更新＋ライブ）** | `GET /api/heard-live`（既存の公開エンドポイントに `heard.json` の正本値を統合） | `Cache-Control: no-store`（サーバ側メモリで10秒キャッシュ） | そもそも静的ファイルとして配信しないため CF キャッシュの影響を受けず、git コミットも不要 |
| **画像（ジャケ・背景・挿絵・OGP）** | `/assets/{covers,bg,art,og}/...`（nginx が `content/assets/` を配信。旧 URL 互換を維持） | 現行どおり `max-age=600`（CF 14400）＋差し替え時のみ `issues.<hash>.json` 側のパスに `?v=<hash>` を自動付与 | 既存 SNS シェア・外部リンク・OGP の URL を壊さず、画像差し替え時だけハッシュ更新でキャッシュ回避 |
| **Discover Map** | `/content/discover-map.<hash8>.json`（または `manifest` に載せて `/discover-map.json` 互換維持） | ハッシュ付き URL または CF 恒久策後に `no-cache` | 既存 `/map` から `manifest` 経由または既存パスで取得 |
| **ガワの CSS / JS** | `css/style.css?v=<git-hash>` 等（現行どおり） | 現行どおり `deploy.sh` が `?v=` 更新 | ガワのコード変更時だけ更新されるため、コミット回数が劇的に減る |

#### 2. フロントエンド起動フロー（`js/app.js`）

現行の同期 `<script src="data/*.js">` から、実行時 `fetch` 読み込みへ切り替える。

1. `index.html` はガワの `data/site.js` と `js/*.js` のみ `<script>` で読み込む。
2. 起動時に `fetch('/api/manifest')` で最新の JSON URL 群を取得。
3. `Promise.all([fetch(m.issues), fetch(m.weeks), fetch(m.lyrics), fetch('/api/heard-live')])` で並列取得し、従来の `ISSUES` / `WEEKS` / `LYRICS` 相当のメモリ構造へ流し込んで描画する。
4. 既存の 15秒ポーリング＋タブ復帰時の `/api/heard-live` 上書きはそのまま維持する。
5. **フォールバック／制約**: `file://` 直開きでの動作は非対応となるが、現行運用でも Tailnet プレビュー（`:8541`）およびローカル HTTP サーバで検証しているため実用上の支障はない。

> **恒久策（並行推奨）**: `AGENTS.md` に記載のとおり、Cloudflare ダッシュボードでゾーンの Browser Cache TTL を `Respect Existing Headers` に変更すれば、`manifest.json` も `/content/manifest.json` の静的配信（`Cache-Control: no-cache`）だけで完結し、`/api/manifest` すら不要にできる。ただし上記「`/api/manifest`＋ハッシュ付き JSON」設計を採れば、**Cloudflare 設定を変えられない／変える前でも確実に即時反映が動く**。

---

## 4. 書き手・読み手の棚卸し（変更前後の対照表）

現行システムで `data/` や `assets/` や `site/` を読み書きしている全コンポーネントを棚卸しし、分離後の接続先を整理する。

| コンポーネント | 現在の読み取り元 | 現在の書き込み先 | 現在の git コミット | 分離後の読み取り元 | 分離後の書き込み先 | 分離後の git コミット |
|---|---|---|---|---|---|---|
| **定期便発行**（平日朝・週2回リクエスト便） | Cosense、Spotify/Last.fm、既存 `data/issues.js`・`weeks.js` | `ojimpo-music` の `data/{issues,weeks}.js`・`assets/{covers,bg,art}/` → `deploy.sh` → `site/` | 毎回あり（本体＋`?v=`） | `musica` 内の正本、Cosense、`feedback-data/`（感想・Guest 承認済み） | `musica` 正本 → publish で NAS `content/`（`issues.<h>.json`, `weeks.<h>.json`, `manifest.json`, `assets/`） | **`musica` のみ**（週 5〜7 回、テキスト正本のみ推奨。`ojimpo-music` は 0） |
| **聴取反映**（heard refresh、30分ごと） | Spotify / Last.fm、`ojimpo-music/data/issues.js` | `ojimpo-music/data/issues.js`（`plays`/`lastPlayAt` 書き換え）→ `site/` | 毎回あり（年数百〜数千回＋`?v=`） | Spotify / Last.fm、NAS `content/issues.<h>.json`（曲 URI 対照） | NAS `content/heard.json`（アトミック置換） | **なし（0回）** |
| **ライブ聴取判定**（`feedback/app.py` `/api/heard-live`） | `/site/data/issues.js`（正規表現パース）＋ Spotify `recently-played` | なし（メモリ10秒キャッシュ応答のみ） | なし | `/content/issues.json`（または symlink / manifest 経由の `json.load`）＋ `/content/heard.json` ＋ Spotify `recently-played` | なし（正本 `heard.json` とライブ値の大きい方を返す） | なし |
| **OGP 差し込み・旧 URL リダイレクト**（`feedback/app.py`） | `/site/index.html`、`/site/data/{issues,weeks}.js`（正規表現パース）、`/site/assets/og/` | なし（HTML 動的差し込み応答） | なし | `/site/index.html`、`/content/{issues,weeks}.json`（`json.load`）、`/content/assets/og/` | なし | なし |
| **OGP 画像生成**（`scripts/generate_og.py`） | `ojimpo-music` の `data/{issues,site}.js`、`css/style.css`、`js/{app,tone}.js`、`assets/{covers,bg,art}/` | `ojimpo-music/assets/og/og-<id>.png` | 毎回あり | ガワ側 `css/style.css`・`js/{app,tone}.js`・`data/site.js` ＋ **`--content-dir` で渡す `content/`** | `content/assets/og/og-<id>.png`（`--out-dir` 指定） | **なし**（派生画像として生成・配信のみ） |
| **歌詞同期**（Cosense 定期ジョブ） | Cosense「ojimpo music フッター歌詞」 | `ojimpo-music/data/lyrics.js` → `site/` | 毎回あり | 同左（Cosense） | NAS `content/lyrics.<h>.json`＋`manifest.json` 更新 | **なし**（正本は Cosense） |
| **Discover Map**（マップ生成ジョブ・`/map`） | 外部生成ジョブ → `site/discover-map.json`、`map.html` が `/discover-map.json` を `fetch` | `site/discover-map.json`（`deploy.sh` で `--delete` 禁止で保護中） | なし（git 外） | 同左（`map.html` は `/content/discover-map.json` または互換パス `/discover-map.json` を `fetch`） | NAS `content/discover-map.json`（ガワの `site/` と分離されるため誤削除リスクが構造的に消滅） | なし |
| **Flow 候補プール生成**（`scripts/flow_pool.py`） | `data/issues.js`（正規表現パース） | `feedback-data/flow-pool.json` | なし | `content/issues.json`（`json.load`）＋ `content/heard.json`（またはエンジンが直接生成） | `feedback-data/flow-pool.json`（変更なし） | なし |
| **本人フィードバック・Guest Selector**（`feedback/app.py`） | `feedback-data/{feedback.jsonl,guest.jsonl,processed.json}` | 同左 | なし | 同左（変更なし。`musica` の定期便が読み取って消化） | 同左（変更なし） | なし |

> **設計上の注目点（`scripts/generate_og.py`）**:
> OGP 画像は「本番の `css/style.css`・`js/app.js`・`js/tone.js` の描画をそのまま headless Chrome で撮る」仕様のため、**ツール本体はガワ側（`ojimpo-music/scripts/generate_og.py`）に残し、`--content-dir <path>` を受け取れる CLI インターフェースにする**のが自然である。これにより「盤やジャケ CSS を変えたら OGP も追随する」不変条件を保ったまま、エンジン側の publish パイプラインから呼び出せる。

---

## 5. 段階分け移行計画（作業量・リスク・戻し方）

一度に全置換せず、効果が最も大きくリスクが低い「高頻度更新の外出し」から2段階で進める。

### Phase 0: 準備・意思決定（0.5日）
- リポジトリ名（`musica` か `ojimpo-musica` か）、description、画像バイナリ方針を確定。
- GitHub に private リポジトリを作成し、NAS に `/home/kouki/docker/ojimpo-music/content/` を用意。
- （任意）Cloudflare Browser Cache TTL の変更可否を確認。

### Phase 1: 高頻度ノイズの切り離し（聴取状況 `heard.json` ＋ 歌詞 ＋ Discover Map）

**やること**:
1. NAS に `content/` ディレクトリを作り、nginx（本番・プレビュー）と `feedback` コンテナに `:ro` マウントを追加。
2. heard refresh（30分ごと）の書き込み先を `ojimpo-music/data/issues.js` から **`content/heard.json`**（スキーマ: `{ updatedAt, issues: { "<id>": { "<idx>": { plays, lastPlayAt } } } }`）へ切り替える。git commit と `deploy.sh` 呼び出しを停止。
3. `feedback/app.py` の `/api/heard-live` が、`issues.js` の `plays` ではなく `content/heard.json` と Spotify `recently-played` の大きい方を返すように変更。
4. `js/app.js` は初期描画後すぐ `/api/heard-live` を1回取得して反映する（既存の15秒ポーリングの初回発火を即時にするだけ。現行でも既にライブ上書き経路が存在するため変更が小さい）。※`x2` などの回数表示も `heard.json` 由来の確定値とライブ値を区別して返せば現行ルール（「x2 回数は正本確定待ち」）をそのまま維持できる。
5. 同様に歌詞同期の出力先を `content/lyrics.json`（`/api/manifest` または `/api/lyrics` 経由）へ、Discover Map を `content/discover-map.json`（nginx で `/discover-map.json` に alias して互換維持）へ移す。

- **作業量**: 小〜中（1〜2日）
- **得られる効果**: これだけでコミットノイズの大半（30分ごとの聴取更新＋それに連鎖する `?v=` コミット）が即座にゼロになる。
- **リスク**: 低。`issues.js` の静的配信構造には一切手を付けないため、ページ初期表示・OGP・ルーティングへの影響がない。
- **戻し方**: heard refresh の出力先を従来の `data/issues.js` 書き戻しに戻し、`feedback/app.py` の参照元を1コミット revert するだけで即時ロールバック可能。

### Phase 2: 号データ JSON 化・画像分離・`musica` への正本移行

**やること**:
1. `musica` リポジトリにエンジンと号正本を整備し、`publish` スクリプトが `content/` へ `manifest.json`・`issues.<h>.json`・`weeks.<h>.json`・`assets/{covers,bg,art,og}/` を出力する形を作る。
2. `scripts/validate_data.py` を JSON 形式＋`--site-dir` / `--content-dir` 分離指定に対応させ、`musica` の publish 前ゲートに組み込む。
3. `scripts/generate_og.py` を `--content-dir` 対応（`issues.json` 読み込み＋`content/assets/og/` 出力）に改修。
4. nginx（本番・プレビュー）で `/content/` と `/assets/{covers,bg,art,og}/` を `content/` から配信するよう設定（既存画像 URL をそのまま維持）。
5. `feedback/app.py`（OGP 差し込み・`/api/heard-live`・`/api/manifest`）を `issues.json` / `weeks.json` の `json.load` に切り替え（正規表現パースを廃止）。
6. `js/app.js` を `/api/manifest` → JSON 並列 `fetch` の非同期初期化へ切り替え、Tailnet プレビュー（`:8541`）と見た目検査（`scripts/visual_check.py`）で全画面一致を確認。
7. 本番反映・数日の安定稼働を確認したあと、`ojimpo-music` から `data/{issues,weeks,lyrics}.js` と `assets/{covers,bg,art,og}/` を削除（`data/site.js` と `assets/{fonts,icon}/` は残す）。

- **作業量**: 中〜大（3〜5日＋数日の並行稼働確認）
- **リスク**: 中。フロントエンドの同期→非同期初期化に伴う初回描画タイミング・URL ルーティング（`/themes/<id>`, `/catalog/<id>`, `/page/N`）・感想シート／Owner 連携の初期化順序に注意が必要。
- **戻し方**: ステップ 6〜7 の間に並行期間を置く（`ojimpo-music` 側の旧 `data/*.js` と `assets/` はすぐ消さない）。異常が出たら `ojimpo-music` を移行直前コミットへ revert して `deploy.sh` を走らせるだけで旧方式へ即復帰できる。

### Phase 3: 後片付け・ドキュメント更新（0.5日）
- `feedback/app.py` や `scripts/flow_pool.py` の旧 JS 正規表現パーサを撤去。
- `AGENTS.md` / `CLAUDE.md` / `README.md` を新構成へ更新。

---

## 6. 過去履歴（`.git` 173〜178MB）の扱い

### 比較

| 方針 | 内容 | 利点 | 欠点・リスク |
|---|---|---|---|
| **案 1（推奨）: 履歴は書き換えない** | Phase 2 完了時に通常コミットで `data/`（号データ）と `assets/`（コンテンツ画像）を削除し、過去の git 履歴はそのまま残す | ・既存コミットハッシュ・リリース・`DEVLOG.md` の記録が壊れない<br>・`force-push` 不要で安全<br>・以降コンテンツが追加されないため、`.git` は約 178MB でほぼ頭打ちになる（GitHub 推奨上限 1GB に対して十分小さい） | ・新規 clone 時に約 180MB の転送が1回発生する（ただし `git clone --depth 1` で回避可能） |
| **案 2: `git filter-repo` で履歴を書き換える** | 画像・聴取コミットを歴史から削除して `force-push` | ・`.git` が数 MB まで縮む | ・全コミットハッシュが変わり、過去の `DEVLOG.md`・`?v=`・外部参照と不整合になる<br>・作業ミスによる履歴破損リスク |
| **案 3: 新規リポジトリを切り直す** | ガワ専用の新リポジトリを起こし、現 `ojimpo-music` をアーカイブ | ・完全にクリーンな履歴で開始できる | ・URL / remote / GitHub リリース / Issue 履歴が分断される<br>・UI の変遷（`DEVLOG.md` と対応するコミット）が追いにくくなる |

**結論**: **案 1（書き換えない）を推奨**。178MB は実用上の問題が小さく、分離によって今後の増加が止まること自体が本質的な解決になる。将来もしガワ資産や別要因で 500MB を超えるようなことがあれば、その時点で改めて見直せばよい。

---

## 7. 既存土台（検証・デプロイ・プレビュー）の継続活用方針

直前に整備した以下の土台は、コンテンツ分離後もそのまま活かす（むしろ責務分離によって今より扱いやすくなる）。

### 1. `scripts/validate_data.py`（パス引数対応 → コンテンツ非依存の共通バリデータへ）
- 現状すでに「対象ディレクトリを引数に取る」設計になっている。
- 分離後は入力を拡張し、`--site-dir <ガワ>`（`data/site.js`）と `--content-dir <コンテンツ>`（`issues.json`, `weeks.json`, `heard.json`, `assets/`）の2パスを受け取れるようにする（移行期間中は旧 JS 形式も自動判別で併存可）。
- **`musica` の発行パイプラインから公開前ゲートとして直接呼び出す**ことで、ガワ側・コンテンツ側のどちらで変更しても同一の不変条件（id 重複、kind 妥当性、Spotify URL 形式、meta 全角12字、lead 100字、画像実在、weeks 整合）を1箇所のコードで保証できる。

### 2. `scripts/deploy.sh`（ガワ専用デプロイとコンテンツ公開の責務分離）
- **`ojimpo-music/scripts/deploy.sh`**: 役割を「ガワのデプロイ」に純化する。
  - 検証ゲート（`./scripts/run_tests.sh`＋任意 `--with-visual`）→ `index.html` の `?v=` 更新 → `site/` へ `rsync`（ガワのみ）→ HTTP 200・新 `?v=` 裏取り、という流れはそのまま維持。
  - コンテンツ（`content/`）が `site/` と別ディレクトリになるため、`discover-map.json` を誤って消すリスク自体が構造的に無くなる。
- **`musica` 側の公開スクリプト（例: `scripts/publish.sh`）**:
  - エクスポート → `ojimpo-music/scripts/validate_data.py --site-dir ... --content-dir <staging>` で検証 → NAS の `content/` へアトミック反映 → `/api/manifest` と主要 URL の HTTP 200 確認。
  - `ojimpo-music` の git には一切触れない。

### 3. `tests/` と `./scripts/run_tests.sh`（ガワ単体で完結するフィクスチャ構成）
- `ojimpo-music/tests/fixtures/content/` に**最小限の固定フィクスチャ**（テーマ週 1〜2 号＋Catalog/extra 1 号＋軽量ダミー画像）を同梱する。
- これにより、`musica` や本番 `content/` が手元にない環境（CI や単体 clone）でも、`./scripts/run_tests.sh` が以下の既存テストをそのまま全件実行できる：
  - `test_heard_live.py`（応答スキーマ、04:30 JST 境界、途中スキップ除外）
  - `test_kind_labels.py`（Catalog/Themes の種別出し分け）
  - `test_validate_data.py`（バリデータの正常系・異常系）
  - `test_variant.py`（プレビュー限定ホスト判定）

### 4. `scripts/visual_check.py` と `tests/golden/`（見た目検査の安定化）
- 現状は実データを使っているため、新号が追加されると一覧画面（`themes` / `catalog`）のトップが変わり、将来的に正解画像との差分が出やすい構造になっている。
- 分離後は `visual_check.py` の一時ローカルサーバが既定で **`tests/fixtures/content/` を `/content/` として配信**（オプション `--content-dir` で実データ確認も可）するようにすれば、**号が増えても正解画像 `tests/golden/` が一切ブレない**純粋な UI 回帰検査に進化する。

### 5. Tailnet 内プレビュー（`:8541`）
- `compose.yaml` の `preview` コンテナに `content/` を `:ro` マウントして `/content/` と `/assets/{covers,bg,art,og}/` を配信するだけ。
- ガワ側の CSS / JS / バリアント試作は、今までどおり本番と同一の実データでリロード即反映できる。

---

## 8. 推奨案のまとめと決めてほしい点

### 推奨案（結論）
1. **置き場所**: リコメンドエンジン＋号正本を非公開リポジトリ **`musica`**（第一候補）へ切り出し、公開用 JSON・画像だけを NAS の `content/` ディレクトリへエクスポート配信する（案 A）。
2. **キャッシュ**: `/api/manifest`（非キャッシュ）＋ハッシュ付き JSON（`issues.<hash>.json` 等）＋ `/api/heard-live`（`heard.json` 統合）で、Cloudflare `max-age=14400` 環境下でも `?v=` コミット無しで即時反映させる（並行して CF の `Respect Existing Headers` 変更も推奨）。
3. **コミット方針**: `musica` へコミットするのはエンジンと号発行（週 5〜7 回）まで。聴取反映・歌詞同期・Discover Map・OGP 生成は git コミットしない。
4. **進め方**: **Phase 1（聴取状況＋歌詞の外出し）→ Phase 2（号データ JSON 化・画像分離・`musica` 移行）** の2段階で進める。
5. **過去履歴**: `ojimpo-music` の `.git`（約 178MB）は書き換えずそのまま残す。

### ユーザー（おじ）に決めてほしい点

1. **新リポジトリ名**: 第一候補の **`musica`**（`ojimpo/musica`）でよいか、それとも `ojimpo-musica` のように接頭辞を付けるか。
2. **新リポジトリの description**: ブランデー戦記「Musica」由来の2案（または別案・保留）のうちどれにするか。
   - 案 A（意訳）: `Will you marry me once classical music clicks?`
   - 案 B（直訳寄り）: `Will you marry me when I get classical music?`
3. **非公開（private）前提の確認**: `musica` は private リポジトリで進めてよいか。
4. **画像バイナリ（現在約 82MB・今後も増加）の扱い**:
   - 推奨（画像案 1）: git には入れず NAS 正本ストレージ＋定期バックアップで管理（`musica` にはテキスト正本と参照・ハッシュのみ）
   - 案 2: 当面 `musica` にそのままコミットし、大きくなったら見直す
   - 案 3: Git LFS を使う
5. **段階の進め方**: まず **Phase 1（聴取状況・歌詞の外出し）だけ先に実装**して運用感を確かめるか、Phase 1→2 を続けて一気に進めるか。
6. **Cloudflare Browser Cache TTL 設定**: このタイミングで CF ダッシュボードから `Respect Existing Headers` へ変更する作業も合わせるか、当面は設定変更なしで動く「`/api/manifest`＋ハッシュ付き JSON」方式だけで進めるか。
7. **過去履歴の扱い**: `ojimpo-music` の `.git`（約 178MB）は書き換えず残す方針でよいか。
