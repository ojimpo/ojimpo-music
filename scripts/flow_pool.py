#!/usr/bin/env python3
"""Flow 候補プール生成。直近号の曲（実データ）からタグ付き候補を作る。

使い方: python3 scripts/flow_pool.py [issues.js] [out.json]
既定: data/issues.js -> feedback-data/flow-pool.json 相当のパスを引数で渡す。
エンジン（夜間分析・定期便）がより良いプールを作ったら同じ形式で上書きする。
形式: {generatedAt, greeting, tracks:[{uri,title,artist,album,lineage,reason,
       quiet(0-1), vocal(bool), familiarity(0-1), tags:[...]}]}
"""
import json, re, sys
from datetime import datetime, timedelta, timezone

JST = timezone(timedelta(hours=9))
QUIET_WORDS = ["静か", "囁き", "浮遊", "ジャズ", "スウィング", "安ら", "穏やか", "ゆる", "漂", "夜", "雪"]
INSTRUMENTAL = {"NEU!", "Hiroshi Yoshimura", "Nujabes", "toe", "Kiasmos", "Ólafur Arnalds",
                "Four Tet", "Burial", "Aphex Twin", "Liquid Liquid"}

def parse_issues(text):
    issues, cur = [], None
    for line in text.splitlines():
        m = re.match(r'\s*id: "([^"]+)",', line)
        if m:
            cur = {"id": m.group(1), "title": "", "kind": "", "tracks": []}
            issues.append(cur); continue
        m = re.match(r'\s*date: "(\d{4}-\d{2}-\d{2})",', line)
        if m and (cur is None or cur["tracks"] or cur.get("dated")):
            # id省略号（id=date）。id行の直後のdate行では新規にしない
            if cur is None or cur["id"] != m.group(1):
                cur = {"id": m.group(1), "title": "", "kind": "", "tracks": [], "dated": True}
                issues.append(cur)
            continue
        if cur is None: continue
        m = re.match(r'\s*kind: "([^"]+)",', line)
        if m and not cur["kind"]: cur["kind"] = m.group(1)
        m = re.match(r'\s*title: "([^"]+)",', line)
        if m and not cur["title"] and "tracks:" not in line: cur["title"] = m.group(1)
        if 'url: "https://open.spotify.com/track/' in line:
            def f(k):
                mm = re.search(rf'{k}: "([^"]*)"', line); return mm.group(1) if mm else ""
            def n(k):
                mm = re.search(rf'{k}: ([\d.]+)', line); return float(mm.group(1)) if mm else 0
            uri = "spotify:track:" + f("url").rstrip("/").split("/")[-1]
            cur["tracks"].append({
                "uri": uri, "title": f("title"), "artist": f("artist"), "album": f("album"),
                "note": f("note"), "meta": f("meta"), "plays": n("plays"),
                "loved": "loved: true" in line})
    return [i for i in issues if i["tracks"]]

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "data/issues.js"
    out = sys.argv[2] if len(sys.argv) > 2 else "flow-pool.json"
    issues = parse_issues(open(src, encoding="utf-8").read())[:6]
    seen, pool = set(), []
    # 号をまたいで交互に並べ、同じ系統が固まらないようにする
    rounds = max((len(i["tracks"]) for i in issues), default=0)
    for r in range(rounds):
        for iss in issues:
            if r >= len(iss["tracks"]): continue
            t = iss["tracks"][r]
            if t["uri"] in seen: continue
            seen.add(t["uri"])
            text = t["note"] + t["meta"] + iss["title"]
            quiet = 0.35 + 0.12 * sum(1 for w in QUIET_WORDS if w in text)
            pool.append({
                "uri": t["uri"], "title": t["title"], "artist": t["artist"], "album": t["album"],
                "lineage": iss["title"] or iss["id"],
                "reason": t["meta"] or t["note"],
                "quiet": round(min(quiet, 0.95), 2),
                "vocal": t["artist"] not in INSTRUMENTAL,
                "familiarity": round(min(0.25 + 0.2 * t["plays"] + (0.35 if t["loved"] else 0), 1.0), 2),
                "tags": [iss["kind"], iss["id"]] + ([t["note"]] if t["note"] else []),
            })
    pool = pool[:48]
    top = issues[0]["title"] if issues else ""
    data = {"generatedAt": datetime.now(JST).isoformat(timespec="seconds"),
            "greeting": f"今日は「{top}」の系統から流すよ" if top else "今日も掘っていくよ",
            "tracks": pool}
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
    print(f"pool {len(pool)} tracks -> {out}")

if __name__ == "__main__":
    main()
