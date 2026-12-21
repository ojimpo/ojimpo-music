"""scripts/validate_data.py の単体テスト（正常系＋壊したフィクスチャで落ちる系）。"""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import validate_data  # noqa: E402


def _write_minimal_fixture(base: Path, *, site_js=None, weeks_js=None, issues_js=None, create_assets=True):
    (base / "data").mkdir(parents=True, exist_ok=True)
    if create_assets:
        for rel in (
            "assets/covers/c1.png",
            "assets/bg/w1.jpg",
            "assets/bg/t1.jpg",
            "assets/art/o1.png",
        ):
            p = base / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(b"\x89PNG\r\n\x1a\n")

    if site_js is None:
        site_js = (ROOT / "data" / "site.js").read_text(encoding="utf-8")
    if weeks_js is None:
        weeks_js = 'window.OJIMPO_WEEKS = [{ week: "2026-12-21", theme: "テスト週" }];\n'
    if issues_js is None:
        issues_js = """window.OJIMPO_ISSUES = [
  {
    date: "2026-12-21",
    kind: "intro",
    title: "テスト号",
    art: "assets/covers/c1.png?v=1",
    jacket: "assets/covers/c1.png?v=1",
    bg: { wide: "assets/bg/w1.jpg", tall: "assets/bg/t1.jpg" },
    ornament: "assets/art/o1.png",
    lead: "短いリード文です。",
    tracks: [
      {
        title: "Track One",
        artist: "Artist A",
        url: "https://open.spotify.com/track/0123456789abcdefghijkl",
        meta: "1999年・UK",
        plays: 1,
        lastPlayAt: 1797800000
      }
    ],
    more: {
      title: "解説見出し",
      intro: "解説の概要。",
      body: ["段落1。"]
    }
  }
];
"""
    (base / "data" / "site.js").write_text(site_js, encoding="utf-8")
    (base / "data" / "weeks.js").write_text(weeks_js, encoding="utf-8")
    (base / "data" / "issues.js").write_text(issues_js, encoding="utf-8")


class ValidateDataTests(unittest.TestCase):
    def test_current_repo_passes(self):
        errors = validate_data.validate(ROOT)
        self.assertEqual(errors, [], f"現行リポジトリでエラー: {errors}")

    def test_cli_exit_code_zero_on_valid_fixture(self):
        with tempfile.TemporaryDirectory() as td:
            _write_minimal_fixture(Path(td))
            r = subprocess.run(
                [sys.executable, str(ROOT / "scripts" / "validate_data.py"), td],
                capture_output=True,
                text=True,
            )
            self.assertEqual(r.returncode, 0, r.stderr)

    def test_duplicate_issue_id_fails(self):
        with tempfile.TemporaryDirectory() as td:
            p = Path(td)
            _write_minimal_fixture(
                p,
                issues_js="""window.OJIMPO_ISSUES = [
  {
    date: "2026-12-21", kind: "intro", title: "A",
    art: "assets/covers/c1.png", lead: "a",
    tracks: [{ title: "T", artist: "Ar" }],
    more: { title: "M", intro: "I", body: ["B"] }
  },
  {
    date: "2026-12-21", kind: "extra", title: "B",
    art: "assets/covers/c1.png", lead: "b",
    tracks: [{ title: "T", artist: "Ar" }],
    more: { title: "M", intro: "I", body: ["B"] }
  }
];""",
            )
            errs = validate_data.validate(p)
            self.assertTrue(any("重複" in e for e in errs), errs)

    def test_invalid_kind_and_url_and_plays_fail(self):
        with tempfile.TemporaryDirectory() as td:
            p = Path(td)
            _write_minimal_fixture(
                p,
                issues_js="""window.OJIMPO_ISSUES = [
  {
    id: "2026-12-20-bad",
    date: "2026-12-21",
    kind: "unknown_kind",
    title: "A",
    art: "assets/covers/missing.png",
    lead: "あ".repeat(101),
    tracks: [
      {
        title: "T",
        artist: "Ar",
        url: "https://example.com/not-spotify",
        meta: "あいうえおかきくけこさしす",
        plays: 2
      }
    ],
    more: { title: "M", intro: "I", body: ["B"] }
  }
];""",
            )
            r = subprocess.run(
                [sys.executable, str(ROOT / "scripts" / "validate_data.py"), td],
                capture_output=True,
                text=True,
            )
            self.assertNotEqual(r.returncode, 0)
            errs = validate_data.validate(p)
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
            p = Path(td)
            _write_minimal_fixture(
                p,
                weeks_js='window.OJIMPO_WEEKS = [{ week: "2026-12-22", theme: "火曜はNG" }];',
            )
            errs = validate_data.validate(p)
            joined = "\n".join(errs)
            self.assertIn("月曜ではありません", joined)
            self.assertIn("data/weeks.js にありません", joined)


if __name__ == "__main__":
    unittest.main()
