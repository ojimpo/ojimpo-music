/* ============================================================
   本人専用フィードバック（Cloudflare Access で認証された時だけ有効）
   未認証ではボタンを一切出さない。感想は NAS の受け口に貯まり、
   平日定期便が Cosense のフィードバックログへ取り込む。
   送信先は data/site.js の feedbackEndpoint。
   ============================================================ */
const FB_API = (window.OJIMPO_SITE && window.OJIMPO_SITE.feedbackEndpoint) || "/api/feedback";
let fbMine = [];            // 自分の感想（サーバから取得した全件）
let fbCtx = null;           // いま開いているシートの対象 { id, date, track }（track=null は号全体）

const fbSheet = document.getElementById("fb-sheet");
const fbCtxEl = document.getElementById("fb-ctx");
const fbList = document.getElementById("fb-list");
const fbForm = document.getElementById("fb-form");
const fbText = fbForm.elements.text;
const fbStatus = document.getElementById("fb-status");
document.getElementById("fb-close").innerHTML = ICON.close;

/* 感想の照合は issueId 優先。issueId の無い旧データは、その号の date＋trackIndex で照合する */
const fbFor = (id, track) => {
  const iss = issueOf(id), d = iss ? iss.date : id;
  return fbMine.filter(e => (e.issueId ? e.issueId === id : e.issueDate === d) && (e.trackIndex ?? null) === track);
};
const npNorm = s => (s || "").toLowerCase().replace(/[\s　・'"’“”「」『』（）()\[\]【】.,、。!！?？:：;；\-–—~〜]/g, "");
const fbForFree = (title, artist) => fbMine.filter(e => !e.issueDate && npNorm(e.trackTitle) === npNorm(title) && npNorm(e.trackArtist || "") === npNorm(artist || ""));

function fbPaint() {
  if (typeof npPaintFb === "function") npPaintFb();
  document.querySelectorAll(".issue").forEach(el => {
    const id = el.dataset.id;
    el.querySelectorAll(".tracks").forEach(ol => ol.querySelectorAll("li").forEach((li, k) => {
      const b = li.querySelector(".fb-btn"); if (!b) return;
      const n = fbFor(id, k).length;
      b.classList.toggle("has", n > 0);
      b.innerHTML = ICON.comment + (n ? `<span class="fb-n">${n}</span>` : "");
    }));
    const ib = el.querySelector(".fb-issue-btn");
    if (ib) {
      const n = fbFor(id, null).length;
      ib.classList.toggle("has", n > 0);
      ib.innerHTML = ICON.comment + (n ? `<span class="fb-n">${n}</span>` : "");
    }
  });
}

function fbRenderList() {
  const es = fbCtx.free ? fbForFree(fbCtx.title, fbCtx.artist) : fbFor(fbCtx.id, fbCtx.track);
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
   感想ボタンは除くがLikedボタンは残す（感想を書きながらLikedも付けられる。2026-12-20）。
   リンクは誤タップで下書きを失わないよう表示だけにする */
function fbCtxRow(id, track) {
  const issueEl = document.querySelector('.issue[data-id="' + id + '"]');
  const list = issueEl && issueEl.querySelectorAll(".tracks")[0];
  const src = list && list.children[track];
  if (!src) return null;
  const c = src.cloneNode(true);
  c.querySelectorAll(".fb-btn").forEach(b => b.remove());
  const a = c.querySelector("a.tl");
  if (a) { const s = document.createElement("span"); s.className = "tl"; s.innerHTML = a.innerHTML; a.replaceWith(s); }
  return fbRowEl(c);
}
function fbCtxIssue(it, date) {
  const li = document.createElement("li");
  li.innerHTML = `<span class="tk" aria-hidden="true"><span class="num">号</span></span><span class="tl"><span class="t"><b>${esc(it.title)}</b><small>${esc(date)} の号全体への感想</small></span></span>`;
  return fbRowEl(li);
}
function fbOpen(id, track) {
  const it = issueOf(id); if (!it) return;
  fbCtx = { id, date: it.date, track };
  fbCtxEl.innerHTML = "";
  const row = track == null ? fbCtxIssue(it, it.date) : fbCtxRow(id, track);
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


/* ---------- 曲リストのLiked（右側の固定列。本人認証時のみ操作可） ---------- */
const LIKE_ICON = {
  plus: '<span class="like-plus" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 8.6v6.8M8.6 12h6.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>',
  check: '<span class="liked-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.4" fill="#1DB954"/><path d="M8.1 12.6l2.5 2.5 5.3-5.6" fill="none" stroke="#121212" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></span>',
};
function likePaint(sid, saved) {
  document.querySelectorAll('.like-btn[data-sid="' + sid + '"]').forEach(b => {
    b.dataset.liveSaved = "1";
    b.dataset.saved = saved ? "1" : "0";
    b.classList.toggle("saved", !!saved);
    b.innerHTML = saved ? LIKE_ICON.check : LIKE_ICON.plus;
    b.setAttribute("aria-label", saved ? "Liked済み（押すと外す）" : "Likedする");
  });
}
async function likeSync() {
  const ids = [...new Set([...document.querySelectorAll(".like-btn[data-sid]")].map(b => b.dataset.sid).filter(Boolean))];
  for (let i = 0; i < ids.length; i += 50) {
    try {
      const r = await fetch(FB_API + "/saved?ids=" + ids.slice(i, i + 50).join(","));
      if (!r.ok) continue;
      const g = await r.json();
      Object.entries(g.saved || {}).forEach(([sid, saved]) => likePaint(sid, saved));
    } catch (_) {}
  }
}

async function likeToggle(lb) {
  const sid = lb.dataset.sid, target = lb.dataset.saved !== "1";
  likePaint(sid, target);
  try {
    const r = await fetch(FB_API + "/like", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ spotifyId: sid, save: target }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error("like");
    likePaint(sid, !!j.saved);
  } catch (_) { likePaint(sid, !target); }
}
/* 感想シートは feed の外にあるので、シート内のLikedボタンにも同じ処理を繋ぐ */
fbSheet.addEventListener("click", e => {
  const lb = e.target.closest(".like-btn");
  if (lb && lb.dataset.sid) likeToggle(lb);
});

feed.addEventListener("click", async e => {
  const lb = e.target.closest(".like-btn");
  if (lb && lb.dataset.sid) { likeToggle(lb); return; }
  const tb = e.target.closest(".fb-btn");
  if (tb) {
    const ol = tb.closest(".tracks"), li = tb.closest("li");
    fbOpen(tb.closest(".issue").dataset.id, [...ol.querySelectorAll("li")].indexOf(li));
    return;
  }
  const ib = e.target.closest(".fb-issue-btn");
  if (ib) fbOpen(ib.closest(".issue").dataset.id, null);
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
        ? { issueId: null, issueDate: null, trackIndex: null, trackTitle: fbCtx.title, trackArtist: fbCtx.artist, text }
        : { issueId: fbCtx.id, issueDate: fbCtx.date, trackIndex: fbCtx.track, text })
    });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    fbMine.push(fbCtx.free
      ? { id: j.id, ts: new Date().toISOString(), issueId: null, issueDate: null, trackIndex: null, trackTitle: fbCtx.title, trackArtist: fbCtx.artist, text, processed: false }
      : { id: j.id, ts: new Date().toISOString(), issueId: fbCtx.id, issueDate: fbCtx.date, trackIndex: fbCtx.track, text, processed: false });
    fbText.value = ""; fbRenderList(); fbPaint();
    fbStatus.textContent = "送信しました。次の定期便で取り込まれます。";
  } catch (_) {
    fbStatus.textContent = "送信できませんでした。ログインし直してからもう一度試してください。";
  } finally {
    btn.removeAttribute("aria-busy");
  }
});

/* ---------- 再生中の帯への本人用ボタン（帯本体は js/nowplaying.js が公開表示する） ---------- */
let npCur = null, npMatch = null;
function npInit() {
  const bar = document.getElementById("np-bar");
  if (!bar) return;
  // 本人表示時はこちらの取得で帯（曲名）も描き、公開ポーリングを止める
  // （2026-12-16 本人報告：曲名表示と保存ボタンの更新がずれていた）
  window.npOwnerActive = true;
  const NP_ICON = {
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 8.6v6.8M8.6 12h6.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.4" fill="#1DB954"/><path d="M8.1 12.6l2.5 2.5 5.3-5.6" fill="none" stroke="#121212" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const likeBtn = document.createElement("button");
  likeBtn.className = "np-like"; likeBtn.type = "button"; likeBtn.hidden = true;
  likeBtn.setAttribute("aria-label", "Spotifyのライブラリに保存");
  const fbBtn = document.createElement("button");
  fbBtn.className = "np-fb"; fbBtn.type = "button"; fbBtn.hidden = true;
  fbBtn.setAttribute("aria-label", "この曲に感想を書く");
  fbBtn.innerHTML = ICON.comment;
  bar.append(likeBtn, fbBtn);
  // 再生中バーの感想ボタンも、カタログの曲行と同じく件数バッジで表示を変える
  // （2026-12-16 本人報告：コメントを入れても再生中バーだけ表示が変わらなかった）
  window.npPaintFb = () => {
    if (!npCur) return;
    const n = npMatch ? fbFor(npMatch.id, npMatch.idx).length
                      : fbForFree(npCur.title, npCur.artist).length;
    fbBtn.classList.toggle("has", n > 0);
    fbBtn.innerHTML = ICON.comment + (n ? '<span class="fb-n">' + n + '</span>' : '');
    fbBtn.setAttribute("aria-label", n ? 'この曲の感想（' + n + '件）を見る・書く' : 'この曲に感想を書く');
  };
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
  const trackIdOf = tr => {
    const m = ((tr && tr.url) || "").match(/track\/([A-Za-z0-9]{22})/);
    return m ? m[1] : null;
  };
  const findMatch = np => {
    if (np.playlistId && np.spotifyId) {
      const iss = ISSUES.find(x => (x.url || "").includes("/playlist/" + np.playlistId));
      if (iss) {
        const k = iss.tracks.findIndex(tr => trackIdOf(tr) === np.spotifyId);
        if (k >= 0) return { id: iss.id, date: iss.date, idx: k };
      }
    }
    if (np.spotifyId) {
      for (const it of ISSUES) {
        const k = it.tracks.findIndex(tr => trackIdOf(tr) === np.spotifyId);
        if (k >= 0) return { id: it.id, date: it.date, idx: k };
      }
    }
    const t = npNorm(np.title), a = npNorm(np.artist);
    if (!t) return null;
    for (const it of ISSUES) {
      const k = it.tracks.findIndex(tr => npNorm(tr.title) === t && (!a || npNorm(tr.artist).includes(a) || a.includes(npNorm(tr.artist))));
      if (k >= 0) return { id: it.id, date: it.date, idx: k };
    }
    return null;
  };
  let npTimer = null;
  const poll = async () => {
    clearTimeout(npTimer);
    let delay = 15000;
    if (!document.hidden) try {
      const r = await fetch(FB_API + "/nowplaying");
      if (!r.ok) throw new Error("nowplaying");
      let j = await r.json();
      if (!j.playing) {
        // 停止中は帯に出ている「最後に聴いた曲」に対しても保存・感想ボタンを出す
        // （2026-12-11 本人報告：Liked表示が消えた。従来は再生中だけの設計で、
        // 停止後に再読み込みするとチェックだけ消え、感想ボタンはCSSの都合で残る不整合があった）
        const pr = await fetch("/api/nowplaying").catch(() => null);
        const pj = pr && pr.ok ? await pr.json().catch(() => null) : null;
        if (!pj || !pj.title) { npCur = null; npMatch = null; npKey = ""; likeBtn.hidden = true; fbBtn.hidden = true; npTimer = setTimeout(poll, delay); return; }
        j = { playing: false, title: pj.title, artist: pj.artist || "", album: pj.album || "", spotifyId: null, saved: null, playedAt: pj.playedAt || null, fetchedAt: pj.fetchedAt || null, recent: pj.recent || null };
      }
      npCur = j; npMatch = findMatch(j);
      // 曲名表示も同じ取得結果で描く（ボタンと同時に切り替わる）。
      // 曲リストの未聴管理は完了検知（js/app.js）へ、URI照合の正確な号・曲番号つきで渡す
      // （完了直後にだけ再生済みへ切り替える。2026-12-16 本人訂正）
      if (window.npPaint) window.npPaint({
        playing: !!j.playing, title: j.title, artist: j.artist || "",
        url: j.spotifyId ? "https://open.spotify.com/track/" + j.spotifyId : null,
        artistUrl: j.artistId ? "https://open.spotify.com/artist/" + j.artistId : null,
        playedAt: j.playedAt || null, fetchedAt: j.fetchedAt || null,
        progressMs: j.progressMs ?? null, durationMs: j.durationMs ?? null,
        recent: j.recent || null, spotifyId: j.spotifyId || null, match: npMatch,
      });
      if (window.npNextDelay) delay = window.npNextDelay(j);
      fbBtn.hidden = false;
      window.npPaintFb();
      const key = (j.spotifyId || "") + "|" + j.title + "|" + j.artist;
      if (key !== npKey) {
        npKey = key; npSid = null; npSaved = null; likeBtn.hidden = true;
        if (j.spotifyId) {
          setLike(j.spotifyId, j.saved);
        } else if (npMatch) {
          const iss = ISSUES.find(x => x.id === npMatch.id);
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
    } catch (_) { /* 取れない時はボタンを出さない */ }
    npTimer = setTimeout(poll, delay);
  };
  fbBtn.addEventListener("click", () => {
    if (!npCur) return;
    if (npMatch) fbOpen(npMatch.id, npMatch.idx); else fbOpenFree(npCur);
  });
  poll();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });
}

/* ---------- 認証状態の確認（通らなければ何もしない） ---------- */
(async () => {
  try {
    const r = await fetch(FB_API + "/status");
    if (!r.ok) return;
    const j = await r.json();
    if (!j.ok) return;
    try { localStorage.setItem("ojimpo-owner", "1"); } catch (e) {} /* 以後の表示を Umami 集計から外す目印 */
    document.body.classList.add("owner");
    const link = document.getElementById("admin-link");
    if (link) link.textContent = "管理者ログイン済み";
    if (window.ojimpoReady) await window.ojimpoReady;
    const lr = await fetch(FB_API + "/list");
    if (lr.ok) { fbMine = (await lr.json()).entries || []; fbPaint(); }
    likeSync();
    npInit();
  } catch (_) { /* 未認証・未接続では何もしない */ }
})();
