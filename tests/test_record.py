"""Record（週の聴取記録）の検証・集計・manifest 組み込みテスト。"""
import json
import sqlite3
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import content_lib  # noqa: E402
import record_week  # noqa: E402
import validate_data  # noqa: E402

JST = timezone(timedelta(hours=9))


def make_week(week="2026-12-21", playlist_url=None):
    sun = (datetime.strptime(week, "%Y-%m-%d") + timedelta(days=6)).strftime("%Y-%m-%d")
    return {
        "week": week, "date": sun, "title": "題", "lead": "リード",
        "angle": "designation", "bg": None, "ornament": None,
        "playlistUrl": playlist_url,
        "playlist": [{"artist": f"A{i}", "title": f"T{i}", "tag": "よく聴いた",
                      "plays": 1, "days": 1, "loved": False,
                      "spotifyUri": None, "url": None, "artwork": None}
                     for i in range(12)],
        "article": {"blocks": [{"type": "p", "text": "本文"},
                               {"type": "figure", "kind": "daily", "caption": "図"}]},
        "summary": {"plays": 10}, "daily": {f"2026-12-{21 + i}": 1 for i in range(7)},
        "bands": {}, "designationTop": [], "designationCount": 0,
        "archive": {"top_tracks": [], "top_artists": [], "albums_through": [],
                    "new_artists": [], "returns": []},
    }


class ValidateRecordTest(unittest.TestCase):
    def test_valid(self):
        doc = {"schema": "ojimpo-record/v1",
               "weeks": [make_week("2026-12-21"), make_week("2026-12-14")]}
        self.assertEqual(validate_data.validate_record_obj(doc), [])

    def test_playlist_url_null_and_set(self):
        doc = {"schema": "ojimpo-record/v1", "weeks": [make_week()]}
        self.assertEqual(validate_data.validate_record_obj(doc), [])
        doc["weeks"][0]["playlistUrl"] = \
            "https://open.spotify.com/playlist/" + "a" * 22
        self.assertEqual(validate_data.validate_record_obj(doc), [])
        doc["weeks"][0]["playlistUrl"] = "https://example.com/x"
        self.assertTrue(validate_data.validate_record_obj(doc))

    def test_rejects_bad_week_and_count(self):
        w = make_week("2026-12-22")  # 火曜
        w["playlist"] = w["playlist"][:11]
        errs = validate_data.validate_record_obj(
            {"schema": "ojimpo-record/v1", "weeks": [w]})
        self.assertTrue(any("月曜" in e for e in errs))
        self.assertTrue(any("12曲" in e for e in errs))


class ManifestTest(unittest.TestCase):
    def test_record_in_manifest(self):
        with tempfile.TemporaryDirectory() as td:
            cdir = Path(td)
            (cdir / "record.json").write_text(
                json.dumps({"schema": "ojimpo-record/v1", "weeks": [make_week()]}),
                encoding="utf-8")
            m = content_lib.write_manifest(cdir)
            self.assertTrue(m["record"].startswith("/content/record.json?v="))
            self.assertIn("record", m["hashes"])


class AggregateTest(unittest.TestCase):
    def test_designation_gap_and_playlist(self):
        with tempfile.TemporaryDirectory() as td:
            db = Path(td) / "lastfm.sqlite"
            con = sqlite3.connect(db)
            con.execute("CREATE TABLE scrobbles (played_at_unix INTEGER, "
                        "artist TEXT, album TEXT, track TEXT, loved INTEGER)")
            con.execute("CREATE TABLE spotify_play_contexts ("
                        "played_at_unix INTEGER, track_name TEXT, artist_name TEXT, "
                        "context_type TEXT, duration_ms INTEGER, track_uri TEXT)")
            mon = int(datetime(2026, 12, 21, tzinfo=JST).timestamp())
            # 前週1曲＋今週: 同一曲を12曲ぶん散らす
            con.execute("INSERT INTO scrobbles VALUES (?,?,?,?,?)",
                        (mon - 3600, "Old", "Al", "Prev", 0))
            for i in range(12):
                for j in range(3):
                    con.execute("INSERT INTO scrobbles VALUES (?,?,?,?,?)",
                                (mon + i * 3600 + j * 300, f"A{i}", "Al",
                                 f"T{i}", 1 if i == 0 else 0))
            # 一曲指名候補: 前曲終了 mon+1000、次曲は開始 mon+1200（gap 200秒）
            con.execute("INSERT INTO spotify_play_contexts VALUES (?,?,?,?,?,?)",
                        (mon + 1000, "Prev", "Old", "playlist", 180000, None))
            con.execute("INSERT INTO spotify_play_contexts VALUES (?,?,?,?,?,?)",
                        (mon + 1200 + 180, "T0", "A0", None, 180000,
                         "spotify:track:" + "b" * 22))
            # gap 30秒は候補にしない
            con.execute("INSERT INTO spotify_play_contexts VALUES (?,?,?,?,?,?)",
                        (mon + 1410 + 180, "T1", "A1", None, 180000, None))
            con.commit()
            con.close()
            agg, uri_index = record_week.aggregate(db, "2026-12-21",
                                                   end_unix=mon + 7 * 86400)
            self.assertEqual(agg["summary"]["plays"], 36)
            self.assertEqual(agg["summary"]["prev_plays"], 1)
            self.assertEqual(agg["designation_top"],
                             [{"artist": "A0", "track": "T0", "count": 1}])
            self.assertEqual(len(agg["archive"]["record_playlist"]), 12)
            self.assertEqual(uri_index[("a0", "t0")], "spotify:track:" + "b" * 22)


if __name__ == "__main__":
    unittest.main()
