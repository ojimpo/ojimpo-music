"""NAS コンテンツ置き場（content/）向け共通ヘルパー。

アトミック JSON 書き出し、SHA-256 計算、manifest.json 再構築、スナップショット呼び出しを提供する。
標準ライブラリのみ。
"""
import hashlib
import json
import os
import subprocess
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CONTENT_DIR = Path(
    os.environ.get("OJIMPO_CONTENT_DIR", "/home/kouki/docker/ojimpo-music/content")
)
DEFAULT_SNAPSHOT_DIR = Path(
    os.environ.get(
        "OJIMPO_SNAPSHOT_DIR", "/home/kouki/docker/ojimpo-music/content-snapshots"
    )
)
DEFAULT_OUTCOMES_PATH = Path(
    os.environ.get(
        "OJIMPO_OUTCOMES_PATH",
        "/home/kouki/docker/ojimpo-music/feedback-data/outcomes.json",
    )
)
JST = timezone(timedelta(hours=9))

# manifest.json に載せる公開コンテンツファイル定義:
#   (manifestキー, content内ファイル名, 公開URLパス)
MANIFEST_ENTRIES = (
    ("issues", "issues.json", "/content/issues.json"),
    ("weeks", "weeks.json", "/content/weeks.json"),
    ("heard", "heard.json", "/content/heard.json"),
    ("lyrics", "lyrics.json", "/content/lyrics.json"),
    ("discoverMap", "discover-map.json", "/discover-map.json"),
    ("record", "record.json", "/content/record.json"),
)


def now_jst_iso() -> str:
    return datetime.now(JST).isoformat(timespec="seconds")


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def atomic_write_bytes(path: Path, data: bytes, mode: int = 0o644) -> None:
    """同一ディレクトリに一時ファイルを書き fsync してから os.replace で置換する。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(
        prefix=f".{path.name}.", suffix=".tmp", dir=str(path.parent)
    )
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.chmod(tmp_path, mode)
        os.replace(tmp_path, path)
    except BaseException:
        try:
            tmp_path.unlink(missing_ok=True)
        except OSError:
            pass
        raise


def atomic_write_json(path: Path, obj, *, sort_keys: bool = False) -> None:
    payload = (
        json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=sort_keys) + "\n"
    ).encode("utf-8")
    atomic_write_bytes(path, payload)


def build_manifest(content_dir: Path, *, updated_at: str | None = None) -> dict:
    """content_dir 内の公開ファイルのハッシュを計算し、manifest 辞書を組み立てる。"""
    manifest = {
        "version": 1,
        "updatedAt": updated_at or now_jst_iso(),
        "hashes": {},
    }
    for key, filename, url_base in MANIFEST_ENTRIES:
        target = content_dir / filename
        if target.is_file():
            digest = sha256_file(target)
            short = digest[:8]
            manifest[key] = f"{url_base}?v={short}"
            manifest["hashes"][key] = short
    return manifest


def write_manifest(content_dir: Path, *, updated_at: str | None = None) -> dict:
    """manifest.json を再構築してアトミック書き出しする（ハッシュ不変ならスキップ）。"""
    manifest_path = content_dir / "manifest.json"
    new_m = build_manifest(content_dir, updated_at=updated_at)
    if manifest_path.is_file():
        try:
            old_m = json.loads(manifest_path.read_text(encoding="utf-8"))
            if (
                old_m.get("version") == new_m["version"]
                and old_m.get("hashes") == new_m["hashes"]
                and all(old_m.get(k) == new_m.get(k) for k, _, _ in MANIFEST_ENTRIES)
            ):
                return old_m
        except Exception:
            pass
    atomic_write_json(manifest_path, new_m)
    return new_m


def take_snapshot(
    content_dir: Path,
    snapshot_dir: Path,
    *,
    keep: int = 30,
) -> Path | None:
    """content_dir にファイルが存在するときだけスナップショットを取得する。"""
    if not content_dir.is_dir() or not any(content_dir.iterdir()):
        return None
    script = ROOT / "scripts" / "content_snapshot.sh"
    env = os.environ.copy()
    env["CONTENT_DIR"] = str(content_dir)
    env["SNAPSHOT_DIR"] = str(snapshot_dir)
    env["KEEP_SNAPSHOTS"] = str(keep)
    res = subprocess.run(
        ["bash", str(script)],
        env=env,
        capture_output=True,
        text=True,
        check=True,
    )
    out = res.stdout.strip().splitlines()
    return Path(out[-1]) if out else None
