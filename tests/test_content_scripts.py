"""Phase 1 コンテンツ管理スクリプト（update_heard / update_lyrics / content_snapshot / validate_content）の単体テスト。"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import content_lib  # noqa: E402
import update_heard  # noqa: E402
import update_lyrics  # noqa: E402
import validate_data  # noqa: E402


SAMPLE_OUTCOMES = {
    "generated_at": "2026-12-21T12:00:00+09:00",
    "issues": [
        {
            "id": "2026-12-21",
            "date": "2026-12-21",
            "tracks": [
                {
                    "index": 0,
                    "title": "Amen Brother",
                    "artist": "The Winstons",
                    "plays_after": 1,
                    "distinct_days_after": 1,
                    "loved": False,
                    "last_play_at": 1797815307,
                },
                {
                    "index": 1,
                    "title": "Funky Drummer",
                    "artist": "James Brown",
                    "plays_after": 0,
                    "distinct_days_after": 0,
                    "loved": True,
                    "last_play_at": None,
                },
            ],
        }
    ],
}

SAMPLE_LYRICS = [
    {"text": "The rhymes will heal 'cause I believe in music", "source": "Luv(sic) pt.2 / Nujabes"},
    {"text": "私がクラシックを分かるようになったら結婚してくれる？", "source": "Musica / ブランデー戦記"},
]


class ContentScriptsTests(unittest.TestCase):
    def test_update_heard_atomic_noop_and_snapshot(self):
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            outcomes_p = base / "outcomes.json"
            content_dir = base / "content"
            snap_dir = base / "snapshots"
            content_dir.mkdir()

            outcomes_p.write_text(json.dumps(SAMPLE_OUTCOMES), encoding="utf-8")

            # 初回: content_dir が空なのでスナップショットなしで書き込み
            r1 = update_heard.update_heard(
                outcomes_path=outcomes_p,
                content_dir=content_dir,
                snapshot_dir=snap_dir,
            )
            self.assertTrue(r1["changed"])
            self.assertIsNone(r1["snapshot"])
            self.assertTrue((content_dir / "heard.json").is_file())
            self.assertTrue((content_dir / "manifest.json").is_file())

            heard_doc = json.loads((content_dir / "heard.json").read_text(encoding="utf-8"))
            self.assertEqual(
                heard_doc["issues"]["2026-12-21"]["0"],
                {"plays": 1, "playDays": 1, "loved": False, "lastPlayAt": 1797815307},
            )
            self.assertEqual(
                heard_doc["issues"]["2026-12-21"]["1"],
                {"plays": 0, "playDays": 0, "loved": True, "lastPlayAt": None},
            )
            m1 = json.loads((content_dir / "manifest.json").read_text(encoding="utf-8"))
            self.assertTrue(m1["heard"].startswith("/content/heard.json?v="))

            # 2回目（変更なし）: no-op でスナップショットもファイル更新もしない
            mtime_before = (content_dir / "heard.json").stat().st_mtime_ns
            r2 = update_heard.update_heard(
                outcomes_path=outcomes_p,
                content_dir=content_dir,
                snapshot_dir=snap_dir,
            )
            self.assertFalse(r2["changed"])
            self.assertIsNone(r2["snapshot"])
            self.assertEqual((content_dir / "heard.json").stat().st_mtime_ns, mtime_before)
            self.assertFalse(snap_dir.exists())

            # 3回目（変更あり）: 書き込み前スナップショットが取られ、manifest ハッシュが更新される
            mod = json.loads(json.dumps(SAMPLE_OUTCOMES))
            mod["issues"][0]["tracks"][1]["plays_after"] = 2
            mod["issues"][0]["tracks"][1]["distinct_days_after"] = 1
            mod["issues"][0]["tracks"][1]["last_play_at"] = 1797820000
            outcomes_p.write_text(json.dumps(mod), encoding="utf-8")

            r3 = update_heard.update_heard(
                outcomes_path=outcomes_p,
                content_dir=content_dir,
                snapshot_dir=snap_dir,
            )
            self.assertTrue(r3["changed"])
            self.assertIsNotNone(r3["snapshot"])
            snap_heard = json.loads(
                (Path(r3["snapshot"]) / "heard.json").read_text(encoding="utf-8")
            )
            # スナップショットには書き換え前の値（plays=0）が残っている
            self.assertEqual(snap_heard["issues"]["2026-12-21"]["1"]["plays"], 0)
            # 現行 content には新しい値（plays=2）が入っている
            cur_heard = json.loads((content_dir / "heard.json").read_text(encoding="utf-8"))
            self.assertEqual(cur_heard["issues"]["2026-12-21"]["1"]["plays"], 2)
            m3 = json.loads((content_dir / "manifest.json").read_text(encoding="utf-8"))
            self.assertNotEqual(m3["hashes"]["heard"], m1["hashes"]["heard"])

    def test_update_lyrics_validation_and_noop(self):
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            content_dir = base / "content"
            snap_dir = base / "snapshots"
            content_dir.mkdir()

            bad_p = base / "bad.json"
            bad_p.write_text(json.dumps([{"text": "", "source": "x"}]), encoding="utf-8")
            with self.assertRaises(ValueError):
                update_lyrics.update_lyrics(
                    input_path=str(bad_p),
                    content_dir=content_dir,
                    snapshot_dir=snap_dir,
                )
            self.assertFalse((content_dir / "lyrics.json").exists())

            good_p = base / "good.json"
            good_p.write_text(json.dumps(SAMPLE_LYRICS, ensure_ascii=False), encoding="utf-8")
            r1 = update_lyrics.update_lyrics(
                input_path=str(good_p),
                content_dir=content_dir,
                snapshot_dir=snap_dir,
            )
            self.assertTrue(r1["changed"])
            self.assertEqual(r1["count"], 2)

            # 同一内容なら no-op
            r2 = update_lyrics.update_lyrics(
                input_path=str(good_p),
                content_dir=content_dir,
                snapshot_dir=snap_dir,
            )
            self.assertFalse(r2["changed"])
            self.assertIsNone(r2["snapshot"])

    def test_snapshot_hardlink_and_retention(self):
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            content_dir = base / "content"
            snap_dir = base / "snapshots"
            content_dir.mkdir()
            (content_dir / "keep.json").write_text('{"a": 1}\n', encoding="utf-8")

            env = os.environ.copy()
            env["CONTENT_DIR"] = str(content_dir)
            env["SNAPSHOT_DIR"] = str(snap_dir)
            env["KEEP_SNAPSHOTS"] = "3"
            script = str(ROOT / "scripts" / "content_snapshot.sh")

            snaps = []
            for _ in range(5):
                r = subprocess.run(["bash", script], env=env, capture_output=True, text=True, check=True)
                snaps.append(Path(r.stdout.strip()))

            # 保持上限3世代だけ残る
            dirs = sorted(
                d.name for d in snap_dir.iterdir()
                if d.is_dir() and not d.is_symlink()
            )
            self.assertEqual(len(dirs), 3, dirs)

            # 未変更ファイルは直前世代と同一 inode（ハードリンク共有）
            ino_a = (snap_dir / dirs[-1] / "keep.json").stat().st_ino
            ino_b = (snap_dir / dirs[-2] / "keep.json").stat().st_ino
            self.assertEqual(ino_a, ino_b)

    def test_validate_content_ok_and_errors(self):
        with tempfile.TemporaryDirectory() as td:
            content_dir = Path(td)
            content_lib.atomic_write_json(
                content_dir / "heard.json",
                {
                    "updatedAt": "2026-12-21T12:00:00+09:00",
                    "issues": {
                        "2026-12-21": {
                            "0": {"plays": 1, "playDays": 1, "loved": False, "lastPlayAt": 1797815307}
                        }
                    },
                },
            )
            content_lib.atomic_write_json(content_dir / "lyrics.json", SAMPLE_LYRICS)
            content_lib.atomic_write_json(content_dir / "discover-map.json", {"nodes": []})
            content_lib.write_manifest(content_dir)

            self.assertEqual(validate_data.validate_content(content_dir), [])

            # 壊れた heard.json（plays > 0 だが lastPlayAt が null）と空の lyrics.json を検出
            content_lib.atomic_write_json(
                content_dir / "heard.json",
                {
                    "issues": {
                        "2026-12-21": {
                            "0": {"plays": 1, "playDays": 1, "loved": "yes", "lastPlayAt": None}
                        }
                    }
                },
            )
            content_lib.atomic_write_json(content_dir / "lyrics.json", [])
            errs = validate_data.validate_content(content_dir)
            joined = "\n".join(errs)
            self.assertIn("loved は真偽値", joined)
            self.assertIn("lastPlayAt が正の整数", joined)
            self.assertIn("lyrics.json: 1件以上の配列", joined)

    def test_frontend_apply_heard_entry_priority(self):
        # 本番 js/app.js の applyHeardEntry が issues.js の値より heard.json を優先すること
        app_src = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
        m = re.search(r"function applyHeardEntry\([\s\S]*?\n\}", app_src)
        self.assertIsNotNone(m, "js/app.js に applyHeardEntry が見つかりません")
        node = None
        for c in (os.environ.get("NODE_BIN"), shutil.which("node"), str(Path.home() / ".local" / "bin" / "node")):
            if c and os.path.isfile(c) and os.access(c, os.X_OK):
                node = c
                break
        self.assertIsNotNone(node)
        script = f"""
{m.group(0)}
const track = {{ plays: 1, playDays: 1, loved: false, lastPlayAt: 1700000000 }};
const c1 = applyHeardEntry(track, {{ plays: 3, playDays: 2, loved: true, lastPlayAt: 1797820000 }});
const afterUp = {{ ...track }};
// heard.json で 0 / null に戻された場合も issues.js より優先して上書きする
const c2 = applyHeardEntry(track, {{ plays: 0, playDays: 0, loved: false, lastPlayAt: null }});
const afterZero = {{ ...track }};
// 同一値なら changed=false
const c3 = applyHeardEntry(track, {{ plays: 0, playDays: 0, loved: false, lastPlayAt: null }});
process.stdout.write(JSON.stringify({{ c1, afterUp, c2, afterZero, c3 }}));
"""
        r = subprocess.run([node, "-e", script], capture_output=True, text=True, check=True)
        out = json.loads(r.stdout)
        self.assertTrue(out["c1"])
        self.assertEqual(out["afterUp"], {"plays": 3, "playDays": 2, "loved": True, "lastPlayAt": 1797820000})
        self.assertTrue(out["c2"])
        self.assertEqual(out["afterZero"], {"plays": 0, "playDays": 0, "loved": False, "lastPlayAt": None})
        self.assertFalse(out["c3"])

    def test_lyrics_js_removed_from_repo_and_index(self):
        self.assertFalse((ROOT / "data" / "lyrics.js").exists())
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("data/lyrics.js", html)


if __name__ == "__main__":
    unittest.main()
