/* ============================================================
   Guest Selector。送信先は data/site.js の guestEndpoint。null のあいだはダミー（送らず、受付表示だけ出す）
   投稿は確認後に扱う前提で、公開一覧は置かない
   ============================================================ */
const gsForm = document.getElementById("gs-form"), gsDone = document.getElementById("gs-done");
const gsBtn = gsForm.querySelector(".submit");
// form.name はフォーム自身の name 属性を返すので、入力欄は elements 経由で取る
const gsRec = gsForm.elements.rec, gsName = gsForm.elements.name;
document.querySelector("#gs-done .ok i").innerHTML = ICON.check;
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
