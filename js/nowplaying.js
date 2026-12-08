/* ============================================================
   再生中の帯（公開）。全員に常時表示する。
   再生中はレコードが回り、止まっている間は最後に聴いた曲と
   「○分前」を出す。本人専用の保存・感想ボタンは js/owner.js が
   認証時のだけこの帯へ足す。データは認証なしの /api/nowplaying
   （Spotify 優先・Last.fm フォールバック、再生が無い時は
   Last.fm の最終再生＋時刻）から取る。
   ============================================================ */
(() => {
  const bar = document.createElement("div");
  bar.id = "np-bar"; bar.hidden = true;
  bar.innerHTML = `<span class="np-disc" aria-hidden="true"></span><span class="np-main"><a class="np-title"></a><a class="np-artist"></a><span class="np-ago" hidden></span></span><span class="np-label"></span>`;
  const hdr = document.querySelector("header");
  if (hdr) {
    const anchor = hdr.closest(".hwrap") || hdr;
    anchor.after(bar);
    const setTop = () => { bar.style.top = anchor.offsetHeight + "px"; };
    setTop();
    addEventListener("resize", setTop);
  } else {
    document.getElementById("feed").prepend(bar);
  }
  const disc = bar.querySelector(".np-disc");
  const titleEl = bar.querySelector(".np-title");
  const artistEl = bar.querySelector(".np-artist");
  const agoEl = bar.querySelector(".np-ago");
  const labelEl = bar.querySelector(".np-label");
  const fmtAgo = ts => {
    const s = Math.max(0, Math.floor(Date.now() / 1000) - ts);
    if (s < 90) return "たった今";
    const m = Math.round(s / 60);
    if (m < 60) return m + "分前";
    const h = Math.round(m / 60);
    if (h < 24) return h + "時間前";
    return Math.round(h / 24) + "日前";
  };
  let lastPlayedAt = null;
  const paintAgo = () => {
    if (lastPlayedAt) { agoEl.textContent = fmtAgo(lastPlayedAt); agoEl.hidden = false; }
    else agoEl.hidden = true;
  };
  const poll = async () => {
    if (document.hidden) return;
    try {
      const r = await fetch("/api/nowplaying");
      if (!r.ok) return;
      const j = await r.json();
      if (!j.title) { bar.hidden = true; return; }
      titleEl.textContent = j.title;
      if (j.playing && j.url) {
        titleEl.href = j.url; titleEl.target = "_blank"; titleEl.rel = "noopener";
      } else {
        titleEl.removeAttribute("href"); titleEl.removeAttribute("target");
      }
      artistEl.textContent = j.artist || "";
      if (j.playing && j.artistUrl) {
        artistEl.href = j.artistUrl; artistEl.target = "_blank"; artistEl.rel = "noopener";
      } else {
        artistEl.removeAttribute("href"); artistEl.removeAttribute("target");
      }
      if (j.playing) {
        labelEl.textContent = "再生中";
        lastPlayedAt = null;
        disc.classList.add("spin");
        bar.classList.remove("idle");
        agoEl.hidden = true;
      } else {
        labelEl.textContent = "最後に聴いた曲";
        lastPlayedAt = j.playedAt || null;
        disc.classList.remove("spin");
        bar.classList.add("idle");
        paintAgo();
      }
      bar.hidden = false;
    } catch (_) { /* 取れない時は帯を出さない */ }
  };
  poll();
  setInterval(poll, 60000);
  setInterval(() => { if (!document.hidden && lastPlayedAt) paintAgo(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });
})();
