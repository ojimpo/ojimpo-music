/* ============================================================
   本人専用フィードバック（Cloudflare Access で認証された時だけ有効）
   未認証ではボタンを一切出さない。感想は NAS の受け口に貯まり、
   平日定期便が Cosense のフィードバックログへ取り込む。
   送信先は data/site.js の feedbackEndpoint。
   ============================================================ */
const FB_API = (window.OJIMPO_SITE && window.OJIMPO_SITE.feedbackEndpoint) || "/api/feedback";
let fbMine = [];            // 自分の感想（サーバから取得した全件）
let fbCtx = null;           // いま開いているシートの対象 { date, track }（track=null は号全体）

const fbSheet = document.getElementById("fb-sheet");
const fbCtxEl = document.getElementById("fb-ctx");
const fbList = document.getElementById("fb-list");
const fbForm = document.getElementById("fb-form");
const fbText = fbForm.elements.text;
const fbStatus = document.getElementById("fb-status");
document.getElementById("fb-close").innerHTML = ICON.close;

const fbFor = (date, track) => fbMine.filter(e => e.issueDate === date && (e.trackIndex ?? null) === track);
const npNorm = s => (s || "").toLowerCase().replace(/[\s　・'"’“”「」『』（）()\[\]【】.,、。!！?？:：;；\-–—~〜]/g, "");
const fbForFree = (title, artist) => fbMine.filter(e => !e.issueDate && npNorm(e.trackTitle) === npNorm(title) && npNorm(e.trackArtist || "") === npNorm(artist || ""));

function fbPaint() {
  document.querySelectorAll(".issue").forEach(el => {
    const d = el.dataset.date;
    el.querySelectorAll(".tracks").forEach(ol => ol.querySelectorAll("li").forEach((li, k) => {
      const b = li.querySelector(".fb-btn"); if (!b) return;
      const n = fbFor(d, k).length;
      b.classList.toggle("has", n > 0);
      b.innerHTML = ICON.comment + (n ? `<span class="fb-n">${n}</span>` : "");
    }));
    const ib = el.querySelector(".fb-issue-btn");
    if (ib) {
      const n = fbFor(d, null).length;
      ib.classList.toggle("has", n > 0);
      ib.innerHTML = ICON.comment + (n ? `<span class="fb-n">${n}</span>` : "");
    }
  });
}

function fbRenderList() {
  const es = fbCtx.free ? fbForFree(fbCtx.title, fbCtx.artist) : fbFor(fbCtx.date, fbCtx.track);
  fbList.innerHTML = es.map(e =>
    `<div class="fb-item"><time>${esc(String(e.ts).slice(0, 10))} ${esc(String(e.ts).slice(11, 16))}</time>${esc(e.text)}</div>`).join("");
}

function fbRowEl(li) {
  const ol = document.createElement("ol");
  ol.className = "tracks fb-ctx-tracks";
  if (li) ol.appendChild(li);
  return ol;
}
/* 曲の対象表示はカタログの曲行そのものを複製して使う（フォント・体裁を完全一致させる）。
   感想ボタンは除き、リンクは誤タップで下書きを失わないよう表示だけにする */
function fbCtxRow(date, track) {
  const issueEl = document.querySelector('.issue[data-date="' + date + '"]');
  const list = issueEl && issueEl.querySelectorAll(".tracks")[0];
  const src = list && list.children[track];
  if (!src) return null;
  const c = src.cloneNode(true);
  const b = c.querySelector(".fb-btn"); if (b) b.remove();
  const a = c.querySelector("a.tl");
  if (a) { const s = document.createElement("span"); s.className = "tl"; s.innerHTML = a.innerHTML; a.replaceWith(s); }
  return fbRowEl(c);
}
function fbCtxIssue(it, date) {
  const li = document.createElement("li");
  li.innerHTML = `<span class="tk" aria-hidden="true"><span class="num">号</span></span><span class="tl"><span class="t"><b>${esc(it.title)}</b><small>${esc(date)} の号全体への感想</small></span></span>`;
  return fbRowEl(li);
}
function fbOpen(date, track) {
  const it = issueOf(date); if (!it) return;
  fbCtx = { date, track };
  fbCtxEl.innerHTML = "";
  const row = track == null ? fbCtxIssue(it, date) : fbCtxRow(date, track);
  if (row) fbCtxEl.appendChild(row);
  else if (track != null) { const t = it.tracks[track]; fbCtxEl.innerHTML = `<b>${esc(t.title)}</b><small>${esc(t.artist)}</small>`; }
  fbRenderList(); fbStatus.textContent = "";
  fbSheet.removeAttribute("inert"); fbSheet.setAttribute("aria-hidden", "false");
  fbSheet.classList.add("is-open"); document.documentElement.style.overflow = "hidden";
  setTimeout(() => fbText.focus({ preventScroll: true }), 50);
}
function fbOpenFree(np) {
  fbCtx = { free: true, title: np.title, artist: np.artist };
  const li = document.createElement("li");
  li.innerHTML = `<span class="tk" aria-hidden="true"><span class="num">♪</span></span><span class="tl"><span class="t"><b>${esc(np.title)}</b><small>${esc(np.artist)}（カタログ外の曲）</small>${np.album ? `<span class="info-l"><span class="x a">${DISC}${esc(np.album)}</span></span>` : ""}</span></span>`;
  fbCtxEl.innerHTML = "";
  fbCtxEl.appendChild(fbRowEl(li));
  fbRenderList(); fbStatus.textContent = "";
  fbSheet.removeAttribute("inert"); fbSheet.setAttribute("aria-hidden", "false");
  fbSheet.classList.add("is-open"); document.documentElement.style.overflow = "hidden";
  setTimeout(() => fbText.focus({ preventScroll: true }), 50);
}
function fbClose() {
  if (!fbSheet.classList.contains("is-open")) return;
  fbSheet.classList.remove("is-open"); fbSheet.setAttribute("inert", ""); fbSheet.setAttribute("aria-hidden", "true");
  document.documentElement.style.overflow = "";
}
document.getElementById("fb-close").addEventListener("click", fbClose);
document.getElementById("fb-back").addEventListener("click", fbClose);
document.addEventListener("keydown", e => { if (e.key === "Escape") fbClose(); });

feed.addEventListener("click", e => {
  const tb = e.target.closest(".fb-btn");
  if (tb) {
    const ol = tb.closest(".tracks"), li = tb.closest("li");
    fbOpen(tb.closest(".issue").dataset.date, [...ol.querySelectorAll("li")].indexOf(li));
    return;
  }
  const ib = e.target.closest(".fb-issue-btn");
  if (ib) fbOpen(ib.closest(".issue").dataset.date, null);
});

fbForm.addEventListener("submit", async e => {
  e.preventDefault();
  const text = fbText.value.trim();
  if (!text || !fbCtx) return;
  const btn = fbForm.querySelector(".submit");
  btn.setAttribute("aria-busy", "true");
  try {
    // 末尾スラッシュ必須: Cloudflare Access の対象は api/feedback/* で、スラッシュ無しの正確パスは素通りして認証ヘッダが付かない
    const r = await fetch(FB_API + "/", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fbCtx.free
        ? { issueDate: null, trackIndex: null, trackTitle: fbCtx.title, trackArtist: fbCtx.artist, text }
        : { issueDate: fbCtx.date, trackIndex: fbCtx.track, text })
    });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    fbMine.push(fbCtx.free
      ? { id: j.id, ts: new Date().toISOString(), issueDate: null, trackIndex: null, trackTitle: fbCtx.title, trackArtist: fbCtx.artist, text, processed: false }
      : { id: j.id, ts: new Date().toISOString(), issueDate: fbCtx.date, trackIndex: fbCtx.track, text, processed: false });
    fbText.value = ""; fbRenderList(); fbPaint();
    fbStatus.textContent = "送信しました。次の定期便で取り込まれます。";
  } catch (_) {
    fbStatus.textContent = "送信できませんでした。ログインし直してからもう一度試してください。";
  } finally {
    btn.removeAttribute("aria-busy");
  }
});

/* ---------- 再生中の帯（Last.fm の now playing を本人認証つきで引く） ---------- */
let npCur = null, npMatch = null;
function npInit() {
  const bar = document.createElement("div");
  bar.id = "np-bar"; bar.hidden = true;
  bar.innerHTML = `<span class="np-disc" aria-hidden="true"></span><span class="np-main"><span class="np-title"></span><span class="np-artist"></span></span><button class="np-like" type="button" hidden aria-label="Spotifyのライブラリに保存"></button><button class="np-fb" type="button" aria-label="再生中の曲に感想を書く">${ICON.comment}</button>`;
  // ヘッダーの直下に付くバーとして、header の直後に置き、スクロールしてもヘッダー下に留める
  const hdr = document.querySelector("header");
  if (hdr) {
    hdr.after(bar);
    const setTop = () => { bar.style.top = hdr.offsetHeight + "px"; };
    setTop();
    addEventListener("resize", setTop);
  } else {
    feed.prepend(bar);
  }
  const titleEl = bar.querySelector(".np-title"), artistEl = bar.querySelector(".np-artist");
  const likeBtn = bar.querySelector(".np-like");
  let npSid = null, npSaved = null, npKey = "";
  const renderLike = () => {
    likeBtn.innerHTML = npSaved ? NP_ICON.check : NP_ICON.plus;
    likeBtn.classList.toggle("saved", !!npSaved);
    likeBtn.setAttribute("aria-label", npSaved ? "Spotifyのライブラリから外す" : "Spotifyのライブラリに保存");
  };
  const setLike = (sid, saved) => { npSid = sid; npSaved = saved; likeBtn.hidden = false; renderLike(); };
  likeBtn.addEventListener("click", async () => {
    if (!npSid || npSaved === null) return;
    const target = !npSaved, key = npKey;
    npSaved = target; renderLike();
    try {
      const r = await fetch(FB_API + "/like", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ spotifyId: npSid, save: target }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error("like");
      if (key === npKey) { npSaved = !!j.saved; renderLike(); }
    } catch (e) { if (key === npKey) { npSaved = !target; renderLike(); } }
  });
  const NP_ICON = {
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 8.6v6.8M8.6 12h6.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.4" fill="#1DB954"/><path d="M8.1 12.6l2.5 2.5 5.3-5.6" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const trackIdOf = tr => {
    const m = ((tr && tr.url) || "").match(/track\/([A-Za-z0-9]{22})/);
    return m ? m[1] : null;
  };
  const findMatch = np => {
    if (np.playlistId && np.spotifyId) {
      const iss = ISSUES.find(x => (x.url || "").includes("/playlist/" + np.playlistId));
      if (iss) {
        const k = iss.tracks.findIndex(tr => trackIdOf(tr) === np.spotifyId);
        if (k >= 0) return { date: iss.date, idx: k };
      }
    }
    if (np.spotifyId) {
      for (const it of ISSUES) {
        const k = it.tracks.findIndex(tr => trackIdOf(tr) === np.spotifyId);
        if (k >= 0) return { date: it.date, idx: k };
      }
    }
    const t = npNorm(np.title), a = npNorm(np.artist);
    if (!t) return null;
    for (const it of ISSUES) {
      const k = it.tracks.findIndex(tr => npNorm(tr.title) === t && (!a || npNorm(tr.artist).includes(a) || a.includes(npNorm(tr.artist))));
      if (k >= 0) return { date: it.date, idx: k };
    }
    return null;
  };
  const poll = async () => {
    if (document.hidden) return;
    try {
      const r = await fetch(FB_API + "/nowplaying");
      if (!r.ok) return;
      const j = await r.json();
      if (!j.playing) { npCur = null; npMatch = null; bar.hidden = true; return; }
      npCur = j; npMatch = findMatch(j);
      titleEl.textContent = j.title;
      artistEl.textContent = j.artist;
      bar.hidden = false;
      const key = (j.spotifyId || "") + "|" + j.title + "|" + j.artist;
      if (key !== npKey) {
        npKey = key; npSid = null; npSaved = null; likeBtn.hidden = true;
        if (j.spotifyId) {
          setLike(j.spotifyId, j.saved);
        } else if (npMatch) {
          const iss = ISSUES.find(x => x.date === npMatch.date);
          const sid = iss ? trackIdOf(iss.tracks[npMatch.idx]) : null;
          if (sid) fetch(FB_API + "/saved?ids=" + sid).then(r => r.json()).then(g => {
            if (key === npKey && g && g.ok && sid in (g.saved || {})) setLike(sid, g.saved[sid]);
          }).catch(() => {});
        } else {
          fetch(FB_API + "/resolve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: j.title, artist: j.artist }) }).then(r => r.json()).then(g => {
            if (key === npKey && g && g.ok && g.spotifyId) setLike(g.spotifyId, g.saved);
          }).catch(() => {});
        }
      }
    } catch (_) { /* 取れない時は帯を出さない */ }
  };
  bar.querySelector(".np-fb").addEventListener("click", () => {
    if (!npCur) return;
    if (npMatch) fbOpen(npMatch.date, npMatch.idx); else fbOpenFree(npCur);
  });
  poll();
  setInterval(poll, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });
}

/* ---------- 認証状態の確認（通らなければ何もしない） ---------- */
(async () => {
  try {
    const r = await fetch(FB_API + "/status");
    if (!r.ok) return;
    const j = await r.json();
    if (!j.ok) return;
    document.body.classList.add("owner");
    const link = document.getElementById("admin-link");
    if (link) link.textContent = "管理者ログイン済み";
    const lr = await fetch(FB_API + "/list");
    if (lr.ok) { fbMine = (await lr.json()).entries || []; fbPaint(); }
    npInit();
  } catch (_) { /* 未認証・未接続では何もしない */ }
})();
