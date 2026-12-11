/* ============================================================
   再生中の帯（公開）。全員に常時表示する。
   再生中はレコードが回り、止まっている間は最後に聴いた曲と
   経過時間（3時間前 等）を出す。本人専用の保存・感想ボタンは js/owner.js が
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
    hdr.after(bar);
    const setTop = () => { bar.style.top = hdr.offsetHeight + "px"; };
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
  // 経過時間は曲行（js/app.js の agoJa）と同形式・同粒度の日本語表記
  // （2026-12-11 英語表記に揃えたが浮くため同日中に日本語へ戻した。
  // 帯だけは再生直後の「たった今」を残す）
  const fmtAgo = ts => {
    const sec = Math.max(0, Date.now() / 1000 - ts);
    if (sec < 90) return "たった今";
    const min = Math.floor(sec / 60);
    return min < 60 ? min + "分前" : min < 1440 ? Math.floor(min / 60) + "時間前"
      : min < 10080 ? Math.floor(min / 1440) + "日前" : Math.floor(min / 10080) + "週間前";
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
