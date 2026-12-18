/* ============================================================
   Guest Selector。送信先は data/site.js の guestEndpoint。null のあいだはダミー（送らず、受付表示だけ出す）
   投稿は確認後に扱う前提で、公開一覧は置かない
   ============================================================ */
const gsForm = document.getElementById("gs-form"), gsDone = document.getElementById("gs-done");
const gsBtn = gsForm.querySelector(".submit");
// form.name はフォーム自身の name 属性を返すので、入力欄は elements 経由で取る
const gsRec = gsForm.elements.rec, gsName = gsForm.elements.name;
document.querySelector("#gs-done .ok i").innerHTML = ICON.check;

// ---- 右下の円形ボタン＋下から出るシート ----
const gsFab = document.getElementById("gs-fab"), gsSheet = document.getElementById("gs-sheet");
gsFab.innerHTML = ICON.pen;
document.getElementById("gs-close").innerHTML = ICON.close;
const gsPanel = gsSheet.querySelector(".gs-panel");

// ---- 投稿の文脈：その時いちばん画面に見えていた号（カード） ----
// 各 .issue の矩形と画面の縦の重なりを測り、最大のものを採る。必要な瞬間（開いた時・送信時）にだけ測る。
// フィルタで隠れたカードは高さ 0 なので自然に除外される。同点なら上（新しい号）を優先
function gsVisibleIssue() {
  const vh = window.innerHeight || document.documentElement.clientHeight;
  let best = null, bestPx = 0, bestH = 0;
  for (const el of feed.querySelectorAll(".issue")) {
    const r = el.getBoundingClientRect();
    const px = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    if (px > bestPx) { bestPx = px; best = el; bestH = r.height; }
  }
  if (!best) return null;
  const idx = ISSUES.findIndex(i => i.id === best.dataset.id);
  if (idx < 0) return null;
  const it = ISSUES[idx];
  return {
    id: it.id, date: it.date, kind: it.kind, kindLabel: kindLabelFor(it.kind, document.body.dataset.kindContext), title: it.title,
    index: idx + 1, total: ISSUES.length,   // 通し番号（data/issues.js の並び＝新しい順、1 始まり）
    visibleRatio: +(bestPx / Math.min(vh, bestH)).toFixed(2)   // 1 に近いほど、その号が画面を占めていた
  };
}
let gsCtxOpen = null;

function gsOpen() {
  gsCtxOpen = gsVisibleIssue();
  gsSheet.removeAttribute("inert"); gsSheet.setAttribute("aria-hidden", "false");
  gsSheet.classList.add("is-open"); document.documentElement.style.overflow = "hidden";
  setTimeout(() => (gsForm.hidden ? gsDone : gsRec).focus({ preventScroll: true }), 50);
}
function gsClose() {
  if (!gsSheet.classList.contains("is-open")) return;
  gsSheet.classList.remove("is-open"); gsSheet.setAttribute("inert", ""); gsSheet.setAttribute("aria-hidden", "true");
  document.documentElement.style.overflow = ""; gsFab.focus({ preventScroll: true });
}
gsFab.addEventListener("click", gsOpen);
document.getElementById("gs-close").addEventListener("click", gsClose);
document.getElementById("gs-back").addEventListener("click", gsClose);
document.addEventListener("keydown", e => {
  if (!gsSheet.classList.contains("is-open")) return;
  if (e.key === "Escape") { gsClose(); return; }
  if (e.key !== "Tab") return;   // シート内でフォーカスを循環させる
  const f = [...gsPanel.querySelectorAll("button, input, textarea")].filter(x => !x.closest("[hidden]"));
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === gsPanel)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
gsRec.addEventListener("input", () => gsRec.removeAttribute("aria-invalid"));

async function gsSend(post) {
  if (!SITE.guestEndpoint) { await new Promise(r => setTimeout(r, 600)); return true; }   // ダミー
  try {
    const res = await fetch(SITE.guestEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(post) });
    return res.ok;
  } catch (e) { return false; }
}

gsForm.addEventListener("submit", async e => {
  e.preventDefault();
  const rec = gsRec.value.trim(), name = gsName.value.trim();
  if (!rec) { gsRec.setAttribute("aria-invalid", "true"); gsRec.focus(); return; }
  gsBtn.setAttribute("aria-busy", "true");
  // context：開いた時点と送信時点で見えていた号。送信先や下流はこのオブジェクトをそのまま扱える
  const post = { rec, name, context: { atOpen: gsCtxOpen, atSubmit: gsVisibleIssue(), at: new Date().toISOString() } };
  const ok = await gsSend(post);
  gsBtn.removeAttribute("aria-busy");
  if (!ok) { alert("送信できませんでした。時間をおいてもう一度お試しください。"); return; }
  document.getElementById("gs-r-rec").textContent = rec;
  document.getElementById("gs-r-name").textContent = name || "—";
  gsForm.reset(); gsForm.hidden = true; gsDone.hidden = false;
  gsDone.focus({ preventScroll: true });
});
document.getElementById("gs-again").addEventListener("click", () => {
  gsDone.hidden = true; gsForm.hidden = false; gsRec.focus();
});
