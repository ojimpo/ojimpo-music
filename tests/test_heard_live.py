"""feedback/app.py の /api/heard-live（fetch_heard_live）の挙動テスト。

前提（仕様・不変条件）:
- Spotify recently-played の played_at は「再生終了時刻」であり、曲が終わるまで
  recently-played に現れないため、再生完了前に再生済みへ切り替わることはない。
- 配信時刻（号の日付 04:30 JST）より前の再生は数えない（played_at が配信時刻以前、
  および再生開始時刻が配信時刻より前のものはいずれも数えない）。
- 前曲の終了時刻から明らかに聴取時間が曲長に届かない途中スキップは数えない。
- 公開応答には号id・曲index・plays・lastPlayAtのみを含め、曲名・アーティスト名等の
  履歴は一切含めない。
"""
import json
import os
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "feedback"))
import app as fb_app  # noqa: E402

JST = timezone(timedelta(hours=9))

TRACK_A = "1111111111111111111111"
TRACK_B = "2222222222222222222222"
TRACK_C = "3333333333333333333333"
TRACK_D = "4444444444444444444444"
TRACK_OTHER = "9999999999999999999999"


def _iso_utc(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _make_item(track_id: str, end_dt: datetime, dur_sec: int, name="Secret Title", artist="Secret Artist"):
    return {
        "played_at": _iso_utc(end_dt),
        "track": {
            "id": track_id,
            "name": name,
            "artists": [{"name": artist}],
            "duration_ms": dur_sec * 1000,
        },
    }


SAMPLE_ISSUES_JS = f"""window.OJIMPO_ISSUES = [
  {{
    date: "2026-12-21",
    kind: "intro",
    title: "テスト号",
    tracks: [
      {{ title: "Track A", artist: "Artist A", url: "https://open.spotify.com/track/{TRACK_A}", plays: 0 }},
      {{ title: "Track B", artist: "Artist B", url: "https://open.spotify.com/track/{TRACK_B}", plays: 0 }},
      {{ title: "Track C", artist: "Artist C", url: "https://open.spotify.com/track/{TRACK_C}", plays: 0 }},
      {{ title: "Track D", artist: "Artist D", url: "https://open.spotify.com/track/{TRACK_D}", plays: 2, lastPlayAt: 1797800000 }}
    ]
  }}
];
"""


class HeardLiveTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        data_dir = Path(self._tmp.name) / "data"
        data_dir.mkdir(parents=True, exist_ok=True)
        (data_dir / "issues.js").write_text(SAMPLE_ISSUES_JS, encoding="utf-8")
        self._orig_site_dir = fb_app.SITE_DIR
        self._orig_content_dir = fb_app.CONTENT_DIR
        self._orig_heard = dict(fb_app._HEARD)
        fb_app.SITE_DIR = self._tmp.name
        fb_app.CONTENT_DIR = os.path.join(self._tmp.name, "content")
        fb_app._HEARD.update(at=0.0, data=None)

    def tearDown(self):
        fb_app.SITE_DIR = self._orig_site_dir
        fb_app.CONTENT_DIR = self._orig_content_dir
        fb_app._HEARD.update(self._orig_heard)
        self._tmp.cleanup()

    def test_response_schema_and_no_history_leak(self):
        # 2026-12-21 04:30 JST 以降に完了した曲だけを返すこと。
        # 曲名・アーティスト名・カタログ外曲IDは応答に含まれないこと。
        items = [
            _make_item(TRACK_A, datetime(2026, 12, 21, 5, 0, 0, tzinfo=JST), 180,
                       name="Sensitive Song Name", artist="Sensitive Artist"),
            _make_item(TRACK_OTHER, datetime(2026, 12, 21, 5, 5, 0, tzinfo=JST), 200,
                       name="Private Track", artist="Private Artist"),
        ]
        with mock.patch.object(fb_app, "_sp_api", return_value=({"items": items}, 200)):
            res = fb_app.fetch_heard_live()

        self.assertEqual(set(res.keys()), {"fetchedAt", "issues"})
        self.assertIsInstance(res["fetchedAt"], int)
        self.assertEqual(set(res["issues"].keys()), {"2026-12-21"})
        rows = res["issues"]["2026-12-21"]
        # Track A (idx 0) と正本 plays=2 の Track D (idx 3) のみ
        self.assertEqual(set(rows.keys()), {"0", "3"})
        for idx, row in rows.items():
            self.assertEqual(set(row.keys()), {"plays", "lastPlayAt"}, f"余分なキー: {idx} -> {row}")
            self.assertIsInstance(row["plays"], int)
            self.assertIsInstance(row["lastPlayAt"], int)

        serialized = str(res)
        self.assertNotIn("Sensitive", serialized)
        self.assertNotIn("Private", serialized)
        self.assertNotIn(TRACK_OTHER, serialized)

    def test_cutoff_boundary_0430_jst(self):
        # 配信時刻は号の日付 04:30:00 JST。
        # 1) played_at が 04:30:00 JST ちょうど（開始は 04:27:00）→ 配信前なので数えない
        # 2) 開始が 04:29:59（終了が 04:32:59）→ 配信前開始なので数えない
        # 3) 開始が 04:30:00（終了が 04:33:00）→ 配信後なので数える
        items = [
            _make_item(TRACK_A, datetime(2026, 12, 21, 4, 30, 0, tzinfo=JST), 180),
            _make_item(TRACK_B, datetime(2026, 12, 21, 4, 32, 59, tzinfo=JST), 180),
            _make_item(TRACK_C, datetime(2026, 12, 21, 4, 33, 0, tzinfo=JST), 180),
        ]
        # B と C の終了間隔が1秒しかないので途中スキップ判定に掛からないよう別々に検証する
        for track_id, end_dt, expected_idx in [
            (TRACK_A, datetime(2026, 12, 21, 4, 30, 0, tzinfo=JST), None),
            (TRACK_B, datetime(2026, 12, 21, 4, 32, 59, tzinfo=JST), None),
            (TRACK_C, datetime(2026, 12, 21, 4, 33, 0, tzinfo=JST), "2"),
        ]:
            fb_app._HEARD.update(at=0.0, data=None)
            with mock.patch.object(
                fb_app, "_sp_api", return_value=({"items": [_make_item(track_id, end_dt, 180)]}, 200)
            ):
                res = fb_app.fetch_heard_live()
            rows = res["issues"].get("2026-12-21", {})
            live_idxs = {k for k in rows if k != "3"}  # idx 3 は正本 plays=2
            if expected_idx is None:
                self.assertEqual(live_idxs, set(), f"{end_dt} は数えないはず: {rows}")
            else:
                self.assertEqual(live_idxs, {expected_idx}, f"{end_dt} は数えるはず: {rows}")

    def test_mid_track_skip_excluded(self):
        # 途中スキップ判定:
        # 1曲目(Track A, 180秒) が 05:03:00 に終了。
        # 2曲目(Track B, 200秒) が 05:04:00 に終了 → 実際の聴取は最大60秒で曲長200秒に届かないため除外。
        # 3曲目(Track C, 180秒) が 05:07:05 に終了 → 前曲終了05:04:00から185秒経過しており完了として数える。
        items = [
            _make_item(TRACK_A, datetime(2026, 12, 21, 5, 3, 0, tzinfo=JST), 180),
            _make_item(TRACK_B, datetime(2026, 12, 21, 5, 4, 0, tzinfo=JST), 200),
            _make_item(TRACK_C, datetime(2026, 12, 21, 5, 7, 5, tzinfo=JST), 180),
        ]
        with mock.patch.object(fb_app, "_sp_api", return_value=({"items": items}, 200)):
            res = fb_app.fetch_heard_live()

        rows = res["issues"]["2026-12-21"]
        self.assertIn("0", rows)       # Track A: 完了
        self.assertNotIn("1", rows)    # Track B: 途中スキップなので除外
        self.assertIn("2", rows)       # Track C: 完了
        self.assertEqual(rows["0"]["plays"], 1)
        self.assertEqual(rows["2"]["plays"], 1)
        # lastPlayAt は再生開始時刻（end - dur）
        expected_start_c = int(datetime(2026, 12, 21, 5, 4, 5, tzinfo=JST).timestamp())
        self.assertEqual(rows["2"]["lastPlayAt"], expected_start_c)

    def test_heard_json_overrides_issues_js_and_keeps_schema(self):
        # content/heard.json がある場合、issues.js 内の plays より heard.json を優先すること
        # 応答形式は {plays, lastPlayAt} のみのまま（loved / playDays 等を漏らさない）
        cdir = Path(fb_app.CONTENT_DIR)
        cdir.mkdir(parents=True, exist_ok=True)
        (cdir / "heard.json").write_text(json.dumps({
            "updatedAt": "2026-12-21T12:00:00+09:00",
            "issues": {
                "2026-12-21": {
                    "0": {"plays": 3, "playDays": 2, "loved": True, "lastPlayAt": 1797819000},
                    "3": {"plays": 0, "playDays": 0, "loved": False, "lastPlayAt": None},
                }
            }
        }), encoding="utf-8")

        with mock.patch.object(fb_app, "_sp_api", return_value=({"items": []}, 200)):
            res = fb_app.fetch_heard_live()

        rows = res["issues"]["2026-12-21"]
        self.assertEqual(set(rows.keys()), {"0"})
        self.assertEqual(rows["0"], {"plays": 3, "lastPlayAt": 1797819000})

    def test_load_manifest_public_whitelist(self):
        cdir = Path(fb_app.CONTENT_DIR)
        cdir.mkdir(parents=True, exist_ok=True)
        (cdir / "manifest.json").write_text(json.dumps({
            "version": 1,
            "updatedAt": "2026-12-21T12:00:00+09:00",
            "heard": "/content/heard.json?v=11111111",
            "lyrics": "/content/lyrics.json?v=22222222",
            "discoverMap": "/discover-map.json?v=33333333",
            "hashes": {"heard": "11111111", "lyrics": "22222222", "secret": "should-drop"},
            "internalNote": "should-not-expose",
        }), encoding="utf-8")

        m = fb_app.load_manifest_public()
        self.assertEqual(m["version"], 1)
        self.assertEqual(m["heard"], "/content/heard.json?v=11111111")
        self.assertNotIn("internalNote", m)
        self.assertNotIn("secret", m["hashes"])


if __name__ == "__main__":
    unittest.main()
