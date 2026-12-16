/* ============================================================
   再生中の帯（公開）。全員に常時表示する。
   再生中はレコードが回り、止まっている間は最後に聴いた曲と
   経過時間（3時間前 等）を出す。本人専用の保存・感想ボタンは js/owner.js が
   認証時のだけこの帯へ足す。データは認証なしの /api/nowplaying
   （Spotify 優先・Last.fm フォールバック、再生が無い時は
   Last.fm の最終再生＋時刻）から取る。
   更新は15秒間隔＋曲の終わり際は終了直後に寄せる（2026-12-16 本人報告：
   曲名表示が保存ボタンより遅れてずれていた。従来は帯60秒／ボタン30秒の
   別ポーリング＋サーバ側も別キャッシュだった。本人表示時は owner.js が
   同じ取得結果で帯も描き直すので、曲名とボタンは同時に切り替わる）。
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
  let lastPlayedAt = null, lastFetchedAt = 0;
  const paintAgo = () => {
    if (lastPlayedAt) { agoEl.textContent = fmtAgo(lastPlayedAt); agoEl.hidden = false; }
    else agoEl.hidden = true;
  };
  // 帯の描画本体。owner.js も同じ取得結果でこれを呼ぶ（曲名とボタンの同時切替）
  const paint = j => {
    if (!j || !j.title) { bar.hidden = true; return; }
    if (j.fetchedAt && j.fetchedAt < lastFetchedAt) return; // 古い応答で巻き戻さない
    if (j.fetchedAt) lastFetchedAt = j.fetchedAt;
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
    // 曲リストの未聴管理を即時に寄せる（2026-12-16 本人要望）。
    // 直近履歴（聴き終えた曲）と再生中の曲を表示だけ再生済みに切り替える
    if (window.ojimpoMarkLiveRecent) window.ojimpoMarkLiveRecent(j.recent);
    if (window.ojimpoMarkLiveByTitle) {
      if (j.playing) window.ojimpoMarkLiveByTitle(j.title, j.artist,
        Math.floor(Date.now() / 1000 - (j.progressMs || 0) / 1000));
      else if (j.playedAt) window.ojimpoMarkLiveByTitle(j.title, j.artist, j.playedAt);
    }
  };
  window.npPaint = paint;
  // 次回取得までの待ち時間：基本15秒、曲の終わりが近ければ終了+1.2秒に寄せる
  const nextDelay = j => {
    if (j && j.playing && j.durationMs != null && j.progressMs != null) {
      const age = j.fetchedAt ? Date.now() - j.fetchedAt : 0;
      const remain = j.durationMs - j.progressMs - age;
      if (remain < 15000) return Math.max(1500, remain + 1200);
    }
    return 15000;
  };
  window.npNextDelay = nextDelay;
  let timer = null;
  const poll = async () => {
    clearTimeout(timer);
    let delay = 15000;
    // 本人表示時は owner.js が同じ取得で帯も描くので、公開ポーリングは止める
    // （別々に引くと曲名だけ先に／遅れて切り替わるずれが戻るため）
    if (!document.hidden && !window.npOwnerActive) {
      try {
        const r = await fetch("/api/nowplaying");
        if (r.ok) {
          const j = await r.json();
          paint(j);
          delay = nextDelay(j);
        }
      } catch (_) { /* 取れない時は帯を出さない */ }
    }
    timer = setTimeout(poll, delay);
  };
  poll();
  setInterval(() => { if (!document.hidden && lastPlayedAt) paintAgo(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });
})();
