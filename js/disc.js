/* ============================================================
   ビニール盤とジャケットのティルト（app.js の後に読み込む。feed・RM・clamp を使う）
   - PC（マウス）：ジャケに乗ると、ジャケが左へずれて右へ盤が出る。スリーブから外れると戻る。出ている状態でクリック → リンク
   - タッチ：1回目のタップで出す（リンクは止める）、2回目でリンク。ほかの場所に触れたら戻す
   - キーボード：ジャケにフォーカスで出る。Enter でリンク
   傾くのはジャケだけ。盤は別要素なのでスライド・回転と干渉しない
   ============================================================ */
function showDisc(sl) {
  document.querySelectorAll(".sleeve.out").forEach(s => s !== sl && s.classList.remove("out"));
  sl.classList.add("out");
}
function hideDisc(sl) { if (sl) sl.classList.remove("out"); }

function bindSleeves() {
  document.querySelectorAll(".sleeve").forEach(sl => {
    if (sl.dataset.discBound === "1") return;
    sl.dataset.discBound = "1";
    const j = sl.querySelector(".jacket");
    if (!j) return;
    j.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") showDisc(sl); });
    sl.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") hideDisc(sl); });
    j.addEventListener("focus", () => { if (j.matches(":focus-visible")) showDisc(sl); });
    sl.addEventListener("focusout", e => { if (!sl.contains(e.relatedTarget) && !sl.matches(":hover")) hideDisc(sl); });
  });
}
window.ojimpoBindSleeves = bindSleeves;
bindSleeves();
if (window.ojimpoReady) window.ojimpoReady.then(bindSleeves);
document.addEventListener("pointerdown", e => {
  if (e.pointerType === "mouse") return;
  document.querySelectorAll(".sleeve.out").forEach(s => { if (!s.contains(e.target)) hideDisc(s); });
}, { passive: true });

/* ---------- 3D ティルト（バネ・光・影） ---------- */
const TILT_MAX = 8;
const tilts = new WeakMap();
function tiltOf(j) {
  let t = tilts.get(j);
  if (!t) { t = { j, x: 0, y: 0, vx: 0, vy: 0, g: 0, tx: 0, ty: 0, on: false, raf: 0, last: 0 }; tilts.set(j, t); }
  return t;
}
function aim(t, e) {
  const r = t.j.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const u = clamp(.5 + (e.clientX - cx) / t.j.offsetWidth, 0, 1), v = clamp(.5 + (e.clientY - cy) / t.j.offsetHeight, 0, 1);
  t.ty = (u - .5) * 2 * TILT_MAX;
  t.tx = -(v - .5) * 2 * TILT_MAX;
  t.on = true; kick(t);
}
function release(t) { t.on = false; t.tx = t.ty = 0; kick(t); }
function kick(t) { if (!t.raf) { t.last = 0; t.raf = requestAnimationFrame(n => step(t, n)); } }
function step(t, now) {
  const dt = t.last ? Math.min(.032, (now - t.last) / 1000) : 1 / 60;
  t.last = now;
  const k = t.on ? 320 : 170, c = t.on ? 30 : 10;
  t.vx += (k * (t.tx - t.x) - c * t.vx) * dt; t.x += t.vx * dt;
  t.vy += (k * (t.ty - t.y) - c * t.vy) * dt; t.y += t.vy * dt;
  paintTilt(t, dt);
  const still = Math.abs(t.x - t.tx) + Math.abs(t.y - t.ty) < .02 && Math.abs(t.vx) + Math.abs(t.vy) < .05;
  if (still && !t.on && t.g < .01) {
    t.raf = 0; t.x = t.y = t.vx = t.vy = t.g = 0;
    const s = t.j.style;
    ["transform", "--gx", "--gy", "--sx", "--ga", "--dx", "--dy"].forEach(p => s.removeProperty(p));
    return;
  }
  if (still && t.on && Math.abs(t.g - (.25 + Math.hypot(t.x, t.y) / TILT_MAX * .75)) < .01) { t.raf = 0; return; }
  t.raf = requestAnimationFrame(n => step(t, n));
}
function paintTilt(t, dt) {
  const s = t.j.style, nx = t.x / TILT_MAX, ny = t.y / TILT_MAX;
  const amt = clamp(Math.hypot(nx, ny), 0, 1);
  t.g = (t.g || 0) + ((t.on ? .25 + amt * .75 : 0) - (t.g || 0)) * Math.min(1, dt * 9);
  const w = t.j.offsetWidth || 400;
  s.transform = `perspective(${(w * 3.2).toFixed(0)}px) rotateX(${t.x.toFixed(2)}deg) rotateY(${t.y.toFixed(2)}deg) translateZ(${(amt * w * .02).toFixed(1)}px)`;
  s.setProperty("--gx", (50 + ny * 46).toFixed(1) + "%");
  s.setProperty("--gy", (50 - nx * 46).toFixed(1) + "%");
  s.setProperty("--sx", clamp(50 - ny * 55 + nx * 25, 0, 100).toFixed(1) + "%");
  s.setProperty("--ga", t.g.toFixed(3));
  s.setProperty("--dx", (-ny * 12).toFixed(1));
  s.setProperty("--dy", (nx * 10).toFixed(1));
}

let downAt = null;
feed.addEventListener("pointerdown", e => {
  const j = e.target.closest(".jacket, .vinyl"); if (!j) return;
  downAt = [e.clientX, e.clientY];
  if (!RM.matches && e.pointerType !== "mouse" && j.classList.contains("jacket")) aim(tiltOf(j), e);
});
feed.addEventListener("pointermove", e => {
  const j = e.target.closest(".jacket"); if (!j || RM.matches) return;
  if (e.pointerType === "mouse" || e.buttons) aim(tiltOf(j), e);
});
const letGo = e => { const j = e.target.closest && e.target.closest(".jacket"); if (j) release(tiltOf(j)); };
// pointerleave は子要素から出たときも飛ぶので、ジャケット自身のものだけ拾う
feed.addEventListener("pointerleave", e => { if (e.target.classList && e.target.classList.contains("jacket")) letGo(e); }, true);
feed.addEventListener("pointercancel", letGo, true);   // 縦スクロールへ移った
feed.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") letGo(e); }, true);

// ジャケ／盤のクリック：なぞった後は開かない。盤が収まっていれば、まず盤を出す（リンクは2回目）
feed.addEventListener("click", e => {
  const hit = e.target.closest(".jacket, .vinyl"); if (!hit) return;
  const moved = downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 10;
  downAt = null;
  if (moved) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  const sl = hit.closest(".sleeve");
  if (!sl.classList.contains("out")) { e.preventDefault(); e.stopImmediatePropagation(); showDisc(sl); }
}, true);
RM.addEventListener("change", () => document.querySelectorAll(".jacket").forEach(j => release(tiltOf(j))));
