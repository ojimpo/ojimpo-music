/* ============================================================
   画像から色を拾う
   - tint   : 暗部の平均色 → ガラスの下地色・背景の地
   - veil   : 画像全体の明るさ → ガラスの濃さ
   - accent : 面積と彩度で選んだ主役の色 → 主ボタン・聴取の点・盤のラベル
   - band   : accent を明るく寄せた色 → CSS で組むカバーの色帯
   - focus  : 主役の色が集まる位置 → 背景・カバーの切り抜き位置
   配色の出どころはジャケットの原画（背景専用画像が別にあっても揃える）
   ============================================================ */
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const dd = mx - mn, s = l > .5 ? dd / (2 - mx - mn) : dd / (mx + mn);
  const h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
  return [h * 60, s, l];
}
function hsl2rgb(h, s, l) {
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map(v => Math.round(v * 255));
}
const lin = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const lum = ([r, g, b]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);

function tone(el, img) {
  let data; const W = 48, H = 48;
  try {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(img, 0, 0, W, H);
    data = x.getImageData(0, 0, W, H).data;
  } catch (e) {
    // file:// で開くと canvas が汚染扱いになり読めない。既定の無彩色で成立させる（HTTP で配信すれば色が付く）
    return;
  }
  const px = []; let L = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const [h, s, l] = rgb2hsl(r, g, b), y = lum([r, g, b]);
    const k = i / 4;
    px.push({ r, g, b, h, s, l, y, x: k % W, yy: Math.floor(k / W) }); L += y;
  }
  const mean = L / px.length;
  const dark = [...px].sort((a, b) => a.l - b.l).slice(0, Math.floor(px.length * .35));
  const avg = (arr, key) => arr.reduce((s, p) => s + p[key], 0) / arr.length;
  let tint = [avg(dark, "r"), avg(dark, "g"), avg(dark, "b")];
  { const [h, s, l] = rgb2hsl(...tint); tint = hsl2rgb(h, Math.min(s, .45), clamp(l, .06, .16)); }

  const bins = Array.from({ length: 18 }, () => ({ w: 0, r: 0, g: 0, b: 0, x: 0, y: 0 }));
  for (const p of px) {
    if (p.s < .16 || p.l < .2 || p.l > .94) continue;
    const w = p.s * p.s * (1 - Math.abs(p.l - .55));
    const B = bins[Math.floor(p.h / 20) % 18];
    B.w += w; B.r += p.r * w; B.g += p.g * w; B.b += p.b * w; B.x += p.x * w; B.y += p.yy * w;
  }
  const best = bins.reduce((a, b) => (b.w > a.w ? b : a));
  const vivid = best.w > px.length * .012;

  const set = (k, v) => el.style.setProperty(k, v);
  set("--tint", tint.join(" "));
  set("--veil", clamp(.26 + mean * 1.1, .28, .66).toFixed(3));
  if (vivid) {
    const raw = [best.r / best.w, best.g / best.w, best.b / best.w];
    const [h, s, rl] = rgb2hsl(...raw);
    const acc = hsl2rgb(h, clamp(s, .2, .82), clamp(rl, .56, .74));
    set("--accent", `rgb(${acc.join(" ")})`);
    set("--on-accent", lum(acc) > .3 ? "#141216" : "#ffffff");
    set("--glow", `rgb(${acc.join(" ")} / .55)`);
    set("--band", `rgb(${hsl2rgb(h, clamp(s, .25, .7), .76).join(" ")})`);
    set("--band-ink", `rgb(${hsl2rgb(rgb2hsl(...tint)[0], .35, .12).join(" ")})`);
    const fx = clamp(best.x / best.w / (W - 1) * 100, 15, 85), fy = clamp(best.y / best.w / (H - 1) * 100, 20, 80);
    set("--focus", `${fx.toFixed(0)}% ${fy.toFixed(0)}%`);
  }
}
