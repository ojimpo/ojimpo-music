/* フッター歌詞：/api/manifest 経由で content/lyrics.json を取得しランダムに1件出す
   （正本は Cosense「ojimpo music フッター歌詞」、NAS content/lyrics.json へ同期）。
   fetch 失敗時や空配列時は #foot-lyric を非表示のまま保ち、画面を壊さない。 */
(() => {
  const el = document.getElementById("foot-lyric");
  if (!el) return;

  function render(list) {
    if (!Array.isArray(list) || !list.length) return;
    const valid = list.filter(x => x && typeof x.text === "string" && x.text && typeof x.source === "string" && x.source);
    if (!valid.length) return;
    const pick = valid[Math.floor(Math.random() * valid.length)];
    const textEl = el.querySelector(".fl-text");
    const srcEl = el.querySelector(".fl-src");
    if (!textEl || !srcEl) return;
    textEl.textContent = pick.text;
    srcEl.textContent = pick.source;
    el.hidden = false;
  }

  const manifestP = window.ojimpoManifestPromise
    || fetch("/api/manifest", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).catch(() => null);

  manifestP.then(async m => {
    if (!m || typeof m.lyrics !== "string" || !m.lyrics) return;
    try {
      const r = await fetch(m.lyrics);
      if (!r.ok) return;
      render(await r.json());
    } catch (_) { /* 取得失敗時は歌詞なしで継続 */ }
  }).catch(() => {});
})();
