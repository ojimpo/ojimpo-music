"""js/app.js の kindLabelFor（Catalog/Themes の kind 表示出し分け）の単体テスト。

本番コード（data/site.js と js/app.js の kindLabelFor 定義）をそのまま Node.js で
評価して検証する。
"""
import json
import os
import re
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


class KindLabelTests(unittest.TestCase):
    def test_kind_label_for_from_production_app_js(self):
        app_src = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
        m_kind = re.search(r"const KIND\s*=\s*[^;]+;", app_src)
        m_fn = re.search(r"const kindLabelFor\s*=\s*[^;]+;", app_src, re.S)
        self.assertIsNotNone(m_kind, "js/app.js に const KIND が見つかりません")
        self.assertIsNotNone(m_fn, "js/app.js に const kindLabelFor が見つかりません")

        script = f"""
const fs = require("fs");
const vm = require("vm");
const ctx = vm.createContext({{ window: {{}} }});
vm.runInContext(fs.readFileSync({json.dumps(str(ROOT / "data" / "site.js"))}, "utf8"), ctx);
vm.runInContext(`
  const SITE = window.OJIMPO_SITE;
  {m_kind.group(0)}
  {m_fn.group(0)}
  window.__OUT = {{
    catalog_extra: kindLabelFor("extra", "catalog"),
    themes_extra: kindLabelFor("extra", "themes"),
    catalog_request: kindLabelFor("request", "catalog"),
    themes_request: kindLabelFor("request", "themes"),
    themes_intro: kindLabelFor("intro", "themes"),
    themes_dig: kindLabelFor("dig", "themes"),
    catalog_feature: kindLabelFor("feature", "catalog"),
    extra_filter: SITE.kinds.find(k => k.key === "extra").filter,
    request_filter: SITE.kinds.find(k => k.key === "request").filter
  }};
`, ctx);
process.stdout.write(JSON.stringify(ctx.window.__OUT));
"""
        r = subprocess.run([_find_node(), "-e", script], capture_output=True, text=True, check=True)
        out = json.loads(r.stdout)

        # 不変条件: Catalogでは extra/request とも「リクエスト」、Themesでは extra は「番外編」
        self.assertEqual(out["catalog_extra"], "リクエスト")
        self.assertEqual(out["themes_extra"], "番外編")
        self.assertEqual(out["catalog_request"], "リクエスト")
        self.assertEqual(out["themes_request"], "リクエスト")
        self.assertEqual(out["themes_intro"], "オープン")
        self.assertEqual(out["themes_dig"], "ディグ")
        self.assertEqual(out["catalog_feature"], "特集")
        # Catalog フィルタチップは「リクエスト」1つに統合（extra は filter: false）
        self.assertIs(out.get("extra_filter"), False)
        self.assertNotEqual(out.get("request_filter"), False)


if __name__ == "__main__":
    unittest.main()
