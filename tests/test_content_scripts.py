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
import flow_pool  # noqa: E402
import publish_issue  # noqa: E402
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
            for rel in ("assets/covers/c1.png", "assets/bg/w1.jpg", "assets/bg/t1.jpg"):
                p = content_dir / rel
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(b"\x89PNG\r\n\x1a\n")
            content_lib.atomic_write_json(
                content_dir / "weeks.json",
                [{"week": "2026-12-21", "theme": "テスト週"}],
            )
            content_lib.atomic_write_json(
                content_dir / "issues.json",
                [
                    {
                        "date": "2026-12-21",
                        "kind": "intro",
                        "title": "テスト号",
                        "art": "assets/covers/c1.png",
                        "bg": {"wide": "assets/bg/w1.jpg", "tall": "assets/bg/t1.jpg"},
                        "lead": "短いリード。",
                        "tracks": [
                            {
                                "title": "T1",
                                "artist": "A1",
                                "url": "https://open.spotify.com/track/1111111111111111111111",
                            }
                        ],
                        "more": {"title": "解説", "intro": "概要", "body": ["本文"]},
                    }
                ],
            )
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
            content_lib.atomic_write_json(content_dir / "record.json", {"schema": "ojimpo-record/v1", "weeks": [{
        "week": "2026-12-21", "date": "2026-12-27", "title": "題", "lead": "リード",
        "bg": None, "ornament": None, "playlistUrl": None,
        "playlist": [{"artist": "A", "title": "T", "tag": "よく聴いた",
                      "plays": 1, "days": 1, "loved": False}] * 12,
        "article": {"blocks": [{"type": "p", "text": "本文"}]},
        "summary": {"plays": 10},
        "daily": {f"2026-12-{21 + i}": 1 for i in range(7)},
        "archive": {"top_tracks": [], "top_artists": [], "albums_through": [],
                    "new_artists": [], "returns": []}}]})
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

    def test_publish_issue_merge_validate_snapshot_and_remove(self):
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            content_dir = base / "content"
            snap_dir = base / "snapshots"
            staging = base / "staging"
            content_dir.mkdir()
            (staging / "covers").mkdir(parents=True)
            (staging / "bg").mkdir(parents=True)
            (staging / "covers" / "c1.png").write_bytes(b"\x89PNG\r\n\x1a\n")
            (staging / "bg" / "w1.jpg").write_bytes(b"\xff\xd8\xff")
            (staging / "bg" / "t1.jpg").write_bytes(b"\xff\xd8\xff")

            # 初期 content を用意
            (content_dir / "assets" / "covers").mkdir(parents=True)
            (content_dir / "assets" / "covers" / "old.png").write_bytes(b"\x89PNG\r\n\x1a\n")
            content_lib.atomic_write_json(content_dir / "weeks.json", [{"week": "2026-12-21", "theme": "今週"}])
            content_lib.atomic_write_json(
                content_dir / "issues.json",
                [
                    {
                        "date": "2026-12-21",
                        "kind": "intro",
                        "title": "既存号",
                        "art": "assets/covers/old.png",
                        "lead": "既存リード",
                        "tracks": [
                            {"title": "Old", "artist": "Artist", "url": "https://open.spotify.com/track/1111111111111111111111"}
                        ],
                        "more": {"title": "解説", "intro": "概要", "body": ["本文"]},
                    }
                ],
            )
            content_lib.atomic_write_json(content_dir / "heard.json", {"updatedAt": "2026-12-21T12:00:00+09:00", "issues": {}})
            content_lib.atomic_write_json(content_dir / "lyrics.json", SAMPLE_LYRICS)
            content_lib.atomic_write_json(content_dir / "record.json", {"schema": "ojimpo-record/v1", "weeks": [{
        "week": "2026-12-21", "date": "2026-12-27", "title": "題", "lead": "リード",
        "bg": None, "ornament": None, "playlistUrl": None,
        "playlist": [{"artist": "A", "title": "T", "tag": "よく聴いた",
                      "plays": 1, "days": 1, "loved": False}] * 12,
        "article": {"blocks": [{"type": "p", "text": "本文"}]},
        "summary": {"plays": 10},
        "daily": {f"2026-12-{21 + i}": 1 for i in range(7)},
        "archive": {"top_tracks": [], "top_artists": [], "albums_through": [],
                    "new_artists": [], "returns": []}}]})
            content_lib.write_manifest(content_dir)

            new_issue = {
                "id": "2026-12-28",
                "date": "2026-12-28",
                "kind": "intro",
                "title": "来週の新号",
                "art": "assets/covers/c1.png",
                "bg": {"wide": "assets/bg/w1.jpg", "tall": "assets/bg/t1.jpg"},
                "lead": "来週のリード文",
                "tracks": [
                    {"title": "New Track", "artist": "New Artist", "url": "https://open.spotify.com/track/2222222222222222222222"}
                ],
                "more": {"title": "解説", "intro": "概要", "body": ["本文"]},
            }

            # 週テーマ無しでテーマ週号を公開しようとすると検証ゲートで拒否され書き込まれない
            with self.assertRaises(ValueError) as cm:
                publish_issue.publish_issue(
                    issue_obj=new_issue,
                    content_dir=content_dir,
                    snapshot_dir=snap_dir,
                    assets_dir=staging,
                )
            self.assertIn("weeks.json にありません", str(cm.exception))
            self.assertEqual(len(json.loads((content_dir / "issues.json").read_text(encoding="utf-8"))), 1)
            self.assertFalse(snap_dir.exists())

            # 週テーマ付きで公開成功：スナップショット取得・アセットコピー・manifest 更新
            res = publish_issue.publish_issue(
                issue_obj=new_issue,
                weeks_to_add=[{"week": "2026-12-28", "theme": "来週のテーマ"}],
                content_dir=content_dir,
                snapshot_dir=snap_dir,
                assets_dir=staging,
            )
            self.assertEqual(res["id"], "2026-12-28")
            self.assertEqual(res["totalIssues"], 2)
            self.assertIsNotNone(res["snapshot"])
            self.assertTrue((content_dir / "assets" / "covers" / "c1.png").is_file())
            self.assertEqual(
                [x.get("id") or x.get("date") for x in json.loads((content_dir / "issues.json").read_text(encoding="utf-8"))],
                ["2026-12-28", "2026-12-21"],
            )

            # 同一 id 重複は拒否される
            with self.assertRaises(ValueError) as cm2:
                publish_issue.publish_issue(
                    issue_obj=new_issue,
                    content_dir=content_dir,
                    snapshot_dir=snap_dir,
                )
            self.assertIn("重複", str(cm2.exception))

            # --remove 相当で安全に削除できる
            rem = publish_issue.remove_issue(
                issue_id="2026-12-28",
                content_dir=content_dir,
                snapshot_dir=snap_dir,
            )
            self.assertEqual(rem["totalIssues"], 1)
            self.assertEqual(
                [x.get("id") or x.get("date") for x in json.loads((content_dir / "issues.json").read_text(encoding="utf-8"))],
                ["2026-12-21"],
            )

    def test_flow_pool_reads_content_json_and_heard(self):
        with tempfile.TemporaryDirectory() as td:
            cdir = Path(td)
            content_lib.atomic_write_json(
                cdir / "issues.json",
                [
                    {
                        "id": "2026-12-21",
                        "date": "2026-12-21",
                        "kind": "intro",
                        "title": "テスト号",
                        "tracks": [
                            {
                                "title": "Song 1",
                                "artist": "Artist 1",
                                "album": "Alb 1",
                                "url": "https://open.spotify.com/track/1111111111111111111111",
                                "meta": "夜の静かなビート",
                                "plays": 0,
                                "loved": False,
                            }
                        ],
                    }
                ],
            )
            content_lib.atomic_write_json(
                cdir / "heard.json",
                {
                    "issues": {
                        "2026-12-21": {
                            "0": {"plays": 2, "playDays": 2, "loved": True, "lastPlayAt": 1797820000}
                        }
                    }
                },
            )
            issues = flow_pool.load_issues(cdir / "issues.json")
            pool = flow_pool.build_pool(issues)
            self.assertEqual(len(pool["tracks"]), 1)
            tr = pool["tracks"][0]
            self.assertEqual(tr["uri"], "spotify:track:1111111111111111111111")
            # heard.json の plays=2, loved=True が優先反映: 0.25 + 0.4 + 0.35 = 1.0
            self.assertEqual(tr["familiarity"], 1.0)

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

    def test_content_files_removed_from_repo_and_index(self):
        for rel in (
            "data/lyrics.js",
            "data/issues.js",
            "data/weeks.js",
            "assets/covers",
            "assets/bg",
            "assets/art",
            "assets/og",
        ):
            self.assertFalse((ROOT / rel).exists(), f"{rel} が repo に残っています")
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("data/lyrics.js", html)
        self.assertNotIn("data/issues.js", html)
        self.assertNotIn("data/weeks.js", html)


if __name__ == "__main__":
    unittest.main()
