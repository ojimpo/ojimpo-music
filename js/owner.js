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
  const es = fbFor(fbCtx.date, fbCtx.track);
  fbList.innerHTML = es.map(e =>
    `<div class="fb-item"><time>${esc(String(e.ts).slice(0, 10))} ${esc(String(e.ts).slice(11, 16))}</time>${esc(e.text)}</div>`).join("");
}

function fbOpen(date, track) {
  const it = issueOf(date); if (!it) return;
  fbCtx = { date, track };
  if (track == null) {
    fbCtxEl.innerHTML = `<b>${esc(it.title)}</b>（${esc(date)} の号全体への感想）`;
  } else {
    const t = it.tracks[track];
    fbCtxEl.innerHTML = `<b>${esc(t.title)}</b><small>${esc(t.artist)}</small>`;
  }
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
    const r = await fetch(FB_API, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ issueDate: fbCtx.date, trackIndex: fbCtx.track, text })
    });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    fbMine.push({ id: j.id, ts: new Date().toISOString(), issueDate: fbCtx.date, trackIndex: fbCtx.track, text, processed: false });
    fbText.value = ""; fbRenderList(); fbPaint();
    fbStatus.textContent = "送信しました。次の定期便で取り込まれます。";
  } catch (_) {
    fbStatus.textContent = "送信できませんでした。ログインし直してからもう一度試してください。";
  } finally {
    btn.removeAttribute("aria-busy");
  }
});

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
  } catch (_) { /* 未認証・未接続では何もしない */ }
})();
