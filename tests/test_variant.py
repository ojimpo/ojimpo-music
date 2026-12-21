"""js/variant.js のホスト判定（本番では完全無視、Tailnetプレビューでのみ有効）テスト。"""
import json
import os
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _find_node():
    for c in (
        os.environ.get("NODE_BIN"),
        shutil.which("node"),
        str(Path.home() / ".local" / "bin" / "node"),
    ):
        if c and os.path.isfile(c) and os.access(c, os.X_OK):
            return c
    raise RuntimeError("node が見つかりません")


class VariantTests(unittest.TestCase):
    def test_preview_only_host_gating(self):
        script = f"""
const fs = require("fs");
const vm = require("vm");
const ctx = vm.createContext({{ window: {{}}, URLSearchParams }});
vm.runInContext(fs.readFileSync({json.dumps(str(ROOT / "js" / "variant.js"))}, "utf8"), ctx);
const v = ctx.window.__ojimpoVariant;
const cases = [
  {{ hostname: "music.ojimpo.com", port: "", search: "?variant=demo" }},
  {{ hostname: "sub.ojimpo.com", port: "8541", search: "?variant=demo" }},
  {{ hostname: "100.85.219.71", port: "8540", search: "?variant=demo" }},
  {{ hostname: "127.0.0.1", port: "8540", search: "?variant=demo" }},
  {{ hostname: "100.85.219.71", port: "8541", search: "?variant=demo" }},
  {{ hostname: "100.85.219.71", port: "8541", search: "?variant=unknown" }},
  {{ hostname: "100.85.219.71", port: "8541", search: "" }}
];
const out = cases.map(c => ({{
  host: c.hostname + ":" + c.port,
  preview: v.isPreviewHost(c),
  resolved: v.resolveVariant(c.search, c)
}}));
process.stdout.write(JSON.stringify(out));
"""
        r = subprocess.run([_find_node(), "-e", script], capture_output=True, text=True, check=True)
        out = json.loads(r.stdout)

        # 本番・本番ポートでは常に無効
        for i in range(4):
            self.assertFalse(out[i]["preview"], out[i])
            self.assertEqual(out[i]["resolved"], "", out[i])
        # Tailnet プレビュー (100.85.219.71:8541) でのみ有効
        self.assertTrue(out[4]["preview"])
        self.assertEqual(out[4]["resolved"], "demo")
        # 未登録バリアントや未指定は空文字（現行）
        self.assertTrue(out[5]["preview"])
        self.assertEqual(out[5]["resolved"], "")
        self.assertTrue(out[6]["preview"])
        self.assertEqual(out[6]["resolved"], "")


if __name__ == "__main__":
    unittest.main()
