/* ============================================================
   Tailnet 内プレビュー専用バリアント切替
   - 本番 (music.ojimpo.com) および本番 nginx (:8540) では完全に何もしない
   - Tailnet 内プレビュー (100.85.219.71:8541) でのみ ?variant=xxx と
     左下トグルを有効にする
   ============================================================ */
(() => {
  const PREVIEW_HOST = "100.85.219.71";
  const PREVIEW_PORT = "8541";

  const VARIANTS = [
    { id: "", label: "現行" },
    { id: "demo", label: "demo（試作例）" },
  ];

  function isPreviewHost(loc) {
    const l = loc || (typeof window !== "undefined" ? window.location : null);
    if (!l) return false;
    const h = String(l.hostname || "").toLowerCase();
    const p = String(l.port || "");
    if (!h || h === "music.ojimpo.com" || h.endsWith(".ojimpo.com")) return false;
    return h === PREVIEW_HOST && p === PREVIEW_PORT;
  }

  function resolveVariant(search, loc) {
    if (!isPreviewHost(loc)) return "";
    const qs = new URLSearchParams(search != null ? search : (loc ? loc.search : ""));
    const raw = (qs.get("variant") || "").trim();
    return VARIANTS.some(v => v.id === raw) ? raw : "";
  }

  // 単体テストから判定関数を直接検証できるようエクスポート（本番でも副作用なし）
  if (typeof window !== "undefined") {
    window.__ojimpoVariant = { isPreviewHost, resolveVariant, VARIANTS };
  }

  if (typeof document === "undefined" || !isPreviewHost(window.location)) {
    return;
  }

  let current = resolveVariant(window.location.search, window.location);

  function applyVariant(id, syncUrl) {
    current = VARIANTS.some(v => v.id === id) ? id : "";
    if (current) {
      document.body.dataset.variant = current;
    } else {
      delete document.body.dataset.variant;
    }
    const bar = document.getElementById("variant-bar");
    if (bar) {
      bar.querySelectorAll(".vb-btn").forEach(btn => {
        btn.setAttribute("aria-pressed", String(btn.dataset.variant === current));
      });
    }
    if (syncUrl) {
      const u = new URL(window.location.href);
      if (current) u.searchParams.set("variant", current);
      else u.searchParams.delete("variant");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
  }

  function mountBar() {
    if (document.getElementById("variant-bar")) return;
    const bar = document.createElement("aside");
    bar.id = "variant-bar";
    bar.setAttribute("aria-label", "プレビュー用バリアント切替");
    const tag = document.createElement("span");
    tag.className = "vb-tag";
    tag.textContent = "PREVIEW · RO";
    bar.appendChild(tag);

    VARIANTS.forEach(v => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "vb-btn";
      btn.dataset.variant = v.id;
      btn.textContent = v.label;
      btn.setAttribute("aria-pressed", String(v.id === current));
      btn.addEventListener("click", () => applyVariant(v.id, true));
      bar.appendChild(btn);
    });
    document.body.appendChild(bar);
  }

  applyVariant(current, false);
  mountBar();
  window.addEventListener("popstate", () => {
    const fromUrl = resolveVariant(window.location.search, window.location);
    if (fromUrl) applyVariant(fromUrl, false);
  });
})();
