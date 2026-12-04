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
function gsOpen() {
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

async function gsSend(rec, name) {
  if (!SITE.guestEndpoint) { await new Promise(r => setTimeout(r, 600)); return true; }   // ダミー
  try {
    const res = await fetch(SITE.guestEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rec, name }) });
    return res.ok;
  } catch (e) { return false; }
}

gsForm.addEventListener("submit", async e => {
  e.preventDefault();
  const rec = gsRec.value.trim(), name = gsName.value.trim();
  if (!rec) { gsRec.setAttribute("aria-invalid", "true"); gsRec.focus(); return; }
  gsBtn.setAttribute("aria-busy", "true");
  const ok = await gsSend(rec, name);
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
