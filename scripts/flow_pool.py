#!/usr/bin/env python3
"""Flow 候補プール生成。直近号の曲（実データ）からタグ付き候補を作る。

使い方: python3 scripts/flow_pool.py [issues.json] [out.json]
既定: /home/kouki/docker/ojimpo-music/content/issues.json -> flow-pool.json
同じディレクトリに heard.json があれば plays/loved の正本値を優先適用する。
エンジン（夜間分析・定期便）がより良いプールを作ったら同じ形式で上書きする。
形式: {generatedAt, greeting, tracks:[{uri,title,artist,album,lineage,reason,
       quiet(0-1), vocal(bool), familiarity(0-1), tags:[...]}]}
"""
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

JST = timezone(timedelta(hours=9))
DEFAULT_ISSUES_JSON = os.environ.get(
    "OJIMPO_ISSUES_JSON",
    "/home/kouki/docker/ojimpo-music/content/issues.json",
)
SPOTIFY_TRACK_RE = re.compile(r"open\.spotify\.com/track/([A-Za-z0-9]{22})")
QUIET_WORDS = ["静か", "囁き", "浮遊", "ジャズ", "スウィング", "安ら", "穏やか", "ゆる", "漂", "夜", "雪"]
INSTRUMENTAL = {
    "NEU!", "Hiroshi Yoshimura", "Nujabes", "toe", "Kiasmos", "Ólafur Arnalds",
    "Four Tet", "Burial", "Aphex Twin", "Liquid Liquid",
}


def load_issues(src_path: Path) -> list[dict]:
    raw = json.loads(src_path.read_text(encoding="utf-8"))
    heard_map = {}
    heard_path = src_path.parent / "heard.json"
    if heard_path.is_file():
        try:
            doc = json.loads(heard_path.read_text(encoding="utf-8"))
            if isinstance(doc, dict) and isinstance(doc.get("issues"), dict):
                heard_map = doc["issues"]
        except Exception:
            heard_map = {}

    issues = []
    for it in raw:
        if not isinstance(it, dict):
            continue
        iid = it.get("id") or it.get("date") or ""
        h_rows = heard_map.get(iid) if isinstance(heard_map.get(iid), dict) else {}
        tracks = []
        for idx, tr in enumerate(it.get("tracks") or []):
            if not isinstance(tr, dict):
                continue
            m = SPOTIFY_TRACK_RE.search(str(tr.get("url") or ""))
            if not m:
                continue
            h_row = h_rows.get(str(idx)) if isinstance(h_rows.get(str(idx)), dict) else {}
            plays = h_row.get("plays", tr.get("plays", 0))
            loved = h_row.get("loved", tr.get("loved", False))
            tracks.append({
                "uri": "spotify:track:" + m.group(1),
                "title": tr.get("title") or "",
                "artist": tr.get("artist") or "",
                "album": tr.get("album") or "",
                "note": tr.get("note") or "",
                "meta": tr.get("meta") or "",
                "plays": float(plays) if isinstance(plays, (int, float)) else 0.0,
                "loved": bool(loved),
            })
        if tracks:
            issues.append({
                "id": iid,
                "title": it.get("title") or "",
                "kind": it.get("kind") or "",
                "tracks": tracks,
            })
    return issues


def build_pool(issues: list[dict], *, limit_issues: int = 6, max_tracks: int = 48) -> dict:
    selected = issues[:limit_issues]
    seen, pool = set(), []
    # 号をまたいで交互に並べ、同じ系統が固まらないようにする
    rounds = max((len(i["tracks"]) for i in selected), default=0)
    for r in range(rounds):
        for iss in selected:
            if r >= len(iss["tracks"]):
                continue
            t = iss["tracks"][r]
            if t["uri"] in seen:
                continue
            seen.add(t["uri"])
            text = t["note"] + t["meta"] + iss["title"]
            quiet = 0.35 + 0.12 * sum(1 for w in QUIET_WORDS if w in text)
            pool.append({
                "uri": t["uri"],
                "title": t["title"],
                "artist": t["artist"],
                "album": t["album"],
                "lineage": iss["title"] or iss["id"],
                "reason": t["meta"] or t["note"],
                "quiet": round(min(quiet, 0.95), 2),
                "vocal": t["artist"] not in INSTRUMENTAL,
                "familiarity": round(min(0.25 + 0.2 * t["plays"] + (0.35 if t["loved"] else 0), 1.0), 2),
                "tags": [iss["kind"], iss["id"]] + ([t["note"]] if t["note"] else []),
            })
    pool = pool[:max_tracks]
    top = selected[0]["title"] if selected else ""
    return {
        "generatedAt": datetime.now(JST).isoformat(timespec="seconds"),
        "greeting": f"今日は「{top}」の系統から流すよ" if top else "今日も掘っていくよ",
        "tracks": pool,
    }


def main(argv=None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    src = Path(argv[0]) if len(argv) > 0 else Path(DEFAULT_ISSUES_JSON)
    out = Path(argv[1]) if len(argv) > 1 else Path("flow-pool.json")
    issues = load_issues(src)
    data = build_pool(issues)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"pool {len(data['tracks'])} tracks -> {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
