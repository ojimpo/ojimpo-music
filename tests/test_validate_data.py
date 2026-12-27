"""scripts/validate_data.py の単体テスト（Phase 2: data/site.js + content/ JSON + content/assets）。"""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import content_lib  # noqa: E402
import validate_data  # noqa: E402


def _write_minimal_fixture(
    base: Path,
    *,
    site_js=None,
    weeks=None,
    issues=None,
    heard=None,
    lyrics=None,
    create_assets=True,
):
    site_dir = base / "site"
    content_dir = base / "content"
    (site_dir / "data").mkdir(parents=True, exist_ok=True)
    content_dir.mkdir(parents=True, exist_ok=True)

    if create_assets:
        for rel in (
            "assets/covers/c1.png",
            "assets/bg/w1.jpg",
            "assets/bg/t1.jpg",
            "assets/art/o1.png",
        ):
            p = content_dir / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(b"\x89PNG\r\n\x1a\n")

    if site_js is None:
        site_js = (ROOT / "data" / "site.js").read_text(encoding="utf-8")
    if weeks is None:
        weeks = [{"week": "2026-12-21", "theme": "テスト週"}]
    if issues is None:
        issues = [
            {
                "date": "2026-12-21",
                "kind": "intro",
                "title": "テスト号",
                "art": "assets/covers/c1.png?v=1",
                "jacket": "assets/covers/c1.png?v=1",
                "bg": {"wide": "assets/bg/w1.jpg", "tall": "assets/bg/t1.jpg"},
                "ornament": "assets/art/o1.png",
                "lead": "短いリード文です。",
                "tracks": [
                    {
                        "title": "Track One",
                        "artist": "Artist A",
                        "url": "https://open.spotify.com/track/0123456789abcdefghijkl",
                        "meta": "1999年・UK",
                        "plays": 1,
                        "lastPlayAt": 1797800000,
                    }
                ],
                "more": {
                    "title": "解説見出し",
                    "intro": "解説の概要。",
                    "body": ["段落1。"],
                },
            }
        ]
    if heard is None:
        heard = {
            "updatedAt": "2026-12-21T12:00:00+09:00",
            "issues": {
                "2026-12-21": {
                    "0": {
                        "plays": 1,
                        "playDays": 1,
                        "loved": False,
                        "lastPlayAt": 1797800000,
                    }
                }
            },
        }
    if lyrics is None:
        lyrics = [{"text": "歌詞テスト", "source": "Song / Artist"}]

    (site_dir / "data" / "site.js").write_text(site_js, encoding="utf-8")
    content_lib.atomic_write_json(content_dir / "weeks.json", weeks)
    content_lib.atomic_write_json(content_dir / "issues.json", issues)
    content_lib.atomic_write_json(content_dir / "heard.json", heard)
    content_lib.atomic_write_json(content_dir / "lyrics.json", lyrics)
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
    return site_dir, content_dir


class ValidateDataTests(unittest.TestCase):
    def test_current_repo_and_nas_content_pass(self):
        cdir = content_lib.DEFAULT_CONTENT_DIR
        errors = validate_data.validate(ROOT, content_dir=cdir if cdir.is_dir() else None)
        self.assertEqual(errors, [], f"現行リポジトリ＋contentでエラー: {errors}")

    def test_cli_exit_code_zero_on_valid_fixture(self):
        with tempfile.TemporaryDirectory() as td:
            site_dir, content_dir = _write_minimal_fixture(Path(td))
            r = subprocess.run(
                [
                    sys.executable,
                    str(ROOT / "scripts" / "validate_data.py"),
                    str(site_dir),
                    "--content-dir",
                    str(content_dir),
                ],
                capture_output=True,
                text=True,
            )
            self.assertEqual(r.returncode, 0, r.stderr)

    def test_duplicate_issue_id_fails(self):
        with tempfile.TemporaryDirectory() as td:
            site_dir, content_dir = _write_minimal_fixture(
                Path(td),
                issues=[
                    {
                        "date": "2026-12-21",
                        "kind": "intro",
                        "title": "A",
                        "art": "assets/covers/c1.png",
                        "lead": "a",
                        "tracks": [{"title": "T", "artist": "Ar"}],
                        "more": {"title": "M", "intro": "I", "body": ["B"]},
                    },
                    {
                        "date": "2026-12-21",
                        "kind": "extra",
                        "title": "B",
                        "art": "assets/covers/c1.png",
                        "lead": "b",
                        "tracks": [{"title": "T", "artist": "Ar"}],
                        "more": {"title": "M", "intro": "I", "body": ["B"]},
                    },
                ],
            )
            errs = validate_data.validate(site_dir, content_dir=content_dir)
            self.assertTrue(any("重複" in e for e in errs), errs)

    def test_invalid_kind_and_url_and_plays_fail(self):
        with tempfile.TemporaryDirectory() as td:
            site_dir, content_dir = _write_minimal_fixture(
                Path(td),
                issues=[
                    {
                        "id": "2026-12-20-bad",
                        "date": "2026-12-21",
                        "kind": "unknown_kind",
                        "title": "A",
                        "art": "assets/covers/missing.png",
                        "lead": "あ" * 101,
                        "tracks": [
                            {
                                "title": "T",
                                "artist": "Ar",
                                "url": "https://example.com/not-spotify",
                                "meta": "あいうえおかきくけこさしす",
                                "plays": 2,
                            }
                        ],
                        "more": {"title": "M", "intro": "I", "body": ["B"]},
                    }
                ],
            )
            r = subprocess.run(
                [
                    sys.executable,
                    str(ROOT / "scripts" / "validate_data.py"),
                    str(site_dir),
                    "--content-dir",
                    str(content_dir),
                ],
                capture_output=True,
                text=True,
            )
            self.assertNotEqual(r.returncode, 0)
            errs = validate_data.validate(site_dir, content_dir=content_dir)
            joined = "\n".join(errs)
            self.assertIn("date (2026-12-21) で始まっていません", joined)
            self.assertIn("kind が data/site.js", joined)
            self.assertIn("lead が 100 文字", joined)
            self.assertIn("art のファイルが存在しません", joined)
            self.assertIn("Spotify track 形式", joined)
            self.assertIn("lastPlayAt", joined)
            self.assertIn("meta が全角換算12文字", joined)

    def test_weeks_non_monday_and_missing_theme_week_fail(self):
        with tempfile.TemporaryDirectory() as td:
            site_dir, content_dir = _write_minimal_fixture(
                Path(td),
                weeks=[{"week": "2026-12-22", "theme": "火曜はNG"}],
            )
            errs = validate_data.validate(site_dir, content_dir=content_dir)
            joined = "\n".join(errs)
            self.assertIn("月曜ではありません", joined)
            self.assertIn("weeks.json にありません", joined)


if __name__ == "__main__":
    unittest.main()
