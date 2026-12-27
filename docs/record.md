# Record（週の聴取記録）— 週次発行手順

2026-12-27 本人決定。メニュー新項目 Record（Themes / Catalog / Map / Record）。
`/record` に週の記録が新しい週から上下に連なる。1週分は、記録プレイリスト12曲
（号ページのスリーブ＋曲リスト形式）、記事（切り口は週ごとにデータから自動生成）、
アーカイブ折りたたみ（標準で閉じる。「アーカイブ」見出し1回だけ、各セクション
明朝タイトル＋シェブロン、行に46pxアートワーク）。

## データ形式（正本は NAS content/record.json）

```json
{
  "schema": "ojimpo-record/v1",
  "weeks": [
    {
      "week": "2026-12-21",          // 月曜
      "date": "2026-12-27",          // 日曜（表示日付）
      "title": "指名して戻る週だった",
      "lead": "…（100字以内）",
      "angle": "designation",
      "bg": {"wide": "assets/bg/…", "tall": "assets/bg/…"},
      "ornament": "assets/art/…",
      "playlistUrl": null,           // 未発行は null。発行後に差し込む
      "playlist": [                  // 記録プレイリスト12曲
        {"artist": "7co", "title": "エクレアボーイ", "tag": "よく聴いた",
         "plays": 10, "days": 5, "loved": true,
         "spotifyUri": "spotify:track:…", "url": "https://open.spotify.com/track/…",
         "artwork": "https://…"}
      ],
      "article": {"blocks": [
        {"type": "p", "text": "… **太字** が使える …"},
        {"type": "figure", "kind": "designation", "caption": "**図1　…**　…"},
        {"type": "figure", "kind": "daily", "caption": "**図2　…**　…"}
      ]},
      "summary": {"plays": 501, "prev_plays": 628, "artists": 210, "…": "…"},
      "daily": {"2026-12-21": 83, "…": 0},
      "bands": {"morning_6_9": 133, "…": 0},
      "designationTop": [{"artist": "7co", "track": "エクレアボーイ", "count": 9}],
      "designationCount": 0,
      "archive": {"top_tracks": [], "top_artists": [], "albums_through": [],
                  "new_artists": [], "returns": []},
      "generatedAt": "2026.12.27 15:23",
      "period": {"definition": "mon-sun week (JST)", "start": "…", "end": "…"}
    }
  ]
}
```

- 週定義は月曜〜日曜（JST）。`weeks` は新しい週が先（降順）。
- 集計の正本は NAS scrobble-gateway SQLite（`~/dev/scrobble-gateway/data/lastfm.sqlite`、
  読み取り専用）。一曲指名候補は `spotify_play_contexts` の null context、
  gap `G>60` 秒、`G=(次played_at-次duration)-前played_at`（played_at は終了時刻）。
  **候補表示であり断定しない**（図のキャプションにも明記する）。
  context 記録は 2026-12-15 開始のため、それ以前の週は候補ゼロになる。
- アルバム通し聴き = 同一 artist+album 連続・間隔30分未満・4曲以上。
- 記録プレイリスト12曲の選定: よく聴いた5曲 → アルバム通し代表（最大4）→
  新しく出会った2曲 → 戻ってきた2曲 → よく聴いた続き。同一アーティスト2曲まで。
- アートワーク: 曲URIを `spotify_play_contexts` → `content/issues.json` の順で解決し、
  Spotify oEmbed でジャケットURLを取得して
  `~/docker/ojimpo-music/feedback-data/record-artwork-cache.json` にキャッシュする。
  解決できない曲は `unresolved` として出力されるので、Spotify検索
  （MCP `search_tracks` 等。**間隔8〜15秒、429が出たら即停止して報告**）で解決し、
  `--resolved <json>`（`{"<artist>|<track>": {"uri": "spotify:track:…"}}`）で渡して再実行する。
  未解決のまま公開しても表示はモチーフ代替絵になる。

## 週次発行手順（scripts/record_week.py）

```bash
cd ~/dev/ojimpo-music
# 1. 集計＋切り口候補を出す（記事を書く材料。unresolved もここで分かる）
python3 scripts/record_week.py aggregate --week <月曜YYYY-MM-DD> --out /tmp/record-week.json

# 2. 切り口候補（angles）から1つ選び、記事JSONを書く
#    {title, lead, angle, blocks:[{type:p,text}|{type:figure,kind:designation|daily,caption}]}
#    数字は集計JSONの実数だけを使う。一曲指名は「候補」と書く。

# 3. 公開（検証 → スナップショット → record.json/manifest アトミック書き出し → 全体検証）
python3 scripts/record_week.py publish --week <月曜> --article /tmp/record-article.json
#    unresolved を検索で解決した場合は --resolved /tmp/resolved.json を併用。
#    既存週の再生成で playlistUrl を保持する場合は --keep-playlist-url。

# 4. 記録プレイリストを Spotify に発行したら（別担当）、URLを差し込むだけ
python3 scripts/record_week.py set-playlist --week <月曜> \
  --url https://open.spotify.com/playlist/<id>
```

- コンテンツ更新のみなので `deploy.sh` や `?v=` 更新は不要
  （`/api/manifest` のハッシュ付きURLで即時反映）。
- ガワ（record.html / js/record.js / css）変更時のみ通常の `./scripts/deploy.sh`。
- nginx（git外 `~/docker/ojimpo-music/nginx.conf`）に `location = /record` の
  rewrite が要る（record.html へ）。編集後は単一ファイル bind mount のため
  ojimpo-music コンテナを再起動して裏取りする。
