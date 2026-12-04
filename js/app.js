/* ============================================================
   描画・聴取記録・フィルタ・解説の開閉
   データは data/site.js と data/issues.js。ここには号ごとの値を書かない
   読み込み順：util → tone → app → disc → guest（index.html）
   ============================================================ */
const SITE = window.OJIMPO_SITE;
const KIND = Object.fromEntries(SITE.kinds.map(k => [k.key, k.label]));
const ASSET_ORNAMENT = "assets/art/vinyl.png";

// 号データの正規化：省略された項目を埋める
const ISSUES = window.OJIMPO_ISSUES.map(it => ({
  ...it,
  jacket: it.jacket || null,
  bg: it.bg || { wide: it.art, tall: it.art },
  ornament: it.ornament || ASSET_ORNAMENT,
  url: it.url || spotifySearch(it.title),
  tracks: it.tracks.map(t => ({ ...t, url: t.url || spotifySearch(t.title + " " + t.artist) }))
}));
{
  const seen = new Set();
  ISSUES.forEach(it => { if (seen.has(it.date)) console.warn("ojimpo: date が重複しています", it.date); seen.add(it.date); });
}

const feed = document.getElementById("feed");
const issueOf = d => ISSUES.find(i => i.date === d);

/* ---------- 聴取の記録：曲単位。{ 日付: [聴いた曲の番号, …] }。配信の「聞いた」は全曲が聴取済みのこと ---------- */
const heard = (() => {
  let o; try { o = JSON.parse(localStorage.getItem(SITE.storageKey)); } catch (e) {}
  o = o || SITE.seedHeard || {};
  return new Map(Object.entries(o).map(([d, a]) => [d, new Set(a)]));
})();
const save = () => {
  try { localStorage.setItem(SITE.storageKey, JSON.stringify(Object.fromEntries([...heard].map(([d, s]) => [d, [...s]])))); } catch (e) {}
};
const heardSet = d => { if (!heard.has(d)) heard.set(d, new Set()); return heard.get(d); };
const isDone = d => heardSet(d).size >= issueOf(d).tracks.length;

/* ---------- 種別フィルタのチップ ---------- */
document.getElementById("filters").innerHTML =
  [{ key: "all", label: "すべて" }, ...SITE.kinds]
    .map((k, i) => `<button class="chip" data-kind="${esc(k.key)}" aria-pressed="${i === 0}">${esc(k.label)}</button>`).join("");

/* ---------- 部品 ---------- */
// 解説本文：{n} を、n 番目の曲名＋その場の再生ボタンに置き換える
function essayLine(it, text) {
  return esc(text).split(/(\{\d+\})/).map(part => {
    const m = /^\{(\d+)\}$/.exec(part); if (!m) return part;
    const t = it.tracks[+m[1]]; if (!t) return "";
    return '<span class="trk"><b>' + esc(t.title) + '</b><a class="ip" href="' + esc(t.url) + '" target="_blank" rel="noopener" aria-label="' + esc(t.title) + " / " + esc(t.artist) + ' を再生">' + ICON.play + "</a></span>";
  }).join("");
}

// 曲行：聴いた／未聴のボタン＋曲のリンク（曲名・アーティスト・年・国・補足）。中段と解説内で同じものを使い、状態は同期する
function trackRows(it) {
  return it.tracks.map((t, k) => `
    <li>
      <button class="tk" type="button" aria-pressed="false" aria-label="${esc(t.title)} を聞いた"><span class="num">${k + 1}</span>${ICON.check}</button>
      <a class="tl" href="${esc(t.url)}" target="_blank" rel="noopener" aria-label="${esc(t.title)} / ${esc(t.artist)} を開く">
        <span class="t"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small>
          <span class="info-l">${t.year ? `<span class="y">${esc(t.year)}</span>` : `<span class="y na">年不明</span>`}<span class="c">${esc(t.country)}</span><span class="x">${esc(t.note)}</span></span></span>
        <span class="go">${ICON.out}</span></a>
    </li>`).join("");
}

// 曲間の溝：曲数ぶんの区切りを、音溝の帯（半径 37〜96%）に等間隔で置く
function grooveGaps(n) {
  const a = 37, b = 96, stops = ["transparent 0 34%", "#0b0b0d 34% 37%"];
  let p = a;
  for (let k = 1; k < n; k++) {
    const g = a + (b - a) * k / n;
    stops.push(`transparent ${p}% ${g - .6}%`, `rgba(255,255,255,.055) ${g - .6}% ${g + .6}%`);
    p = g + .6;
  }
  stops.push(`transparent ${p}% 96%`, "#0c0c0e 96% 100%");
  return `radial-gradient(circle closest-side, ${stops.join(", ")})`;
}

// ラベル：差し色の円に、配信名と日付を円周に沿って刷る（回転が目に見える手がかり）
function label(it, i) {
  const [y, m, d] = it.date.split("-");
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs><path id="lp${i}" d="M50 50 m-12.6 0 a12.6 12.6 0 1 1 25.2 0 a12.6 12.6 0 1 1 -25.2 0"/>
      <radialGradient id="lg${i}" cx="38%" cy="32%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient></defs>
    <circle cx="50" cy="50" r="17.2" style="fill: var(--accent, #f2f0ec)"/>
    <circle cx="50" cy="50" r="17.2" fill="url(#lg${i})"/>
    <circle cx="50" cy="50" r="9.2" fill="none" style="stroke: var(--on-accent, #141216)" stroke-opacity=".35" stroke-width=".35"/>
    <text font-size="3.1" style="fill: var(--on-accent, #141216)"><textPath href="#lp${i}" textLength="76" lengthAdjust="spacing">ojimpo music · ${y}.${m}.${d} ·</textPath></text>
    <rect x="49.4" y="41.6" width="1.2" height="4.4" rx=".6" style="fill: var(--on-accent, #141216)" fill-opacity=".55"/>
    <circle cx="50" cy="50" r="1.5" fill="#0a0a0c"/>
  </svg>`;
}

// ジャケット：完成形カバーがあればそのまま、無ければ色帯（タイトル・種別・日付）＋原画
const cover = (it, lazy) => it.jacket
  ? `<img src="${esc(it.jacket)}" alt="" loading="${lazy}" decoding="async">`
  : (() => {
      const [, m, d] = it.date.split("-");
      return `<span class="band"><span class="j-title">${esc(it.title)}</span>
        <span class="j-foot"><span class="j-kind">${esc(KIND[it.kind] || it.kind)}</span><span class="j-date">${m}.${d}</span></span></span>
        <span class="art"><img src="${esc(it.art)}" alt="" loading="${lazy}" decoding="async"></span>`;
    })();

/* ---------- 号を描く ---------- */
ISSUES.forEach((it, i) => {
  const [y, m, d] = it.date.split("-");
  const el = document.createElement("article");
  el.className = "issue";
  el.dataset.kind = it.kind; el.dataset.date = it.date;
  el.setAttribute("aria-labelledby", `h${i}`);
  const lazy = i ? "lazy" : "eager";
  el.innerHTML = `
    <div class="bg" aria-hidden="true"><picture>
      <source media="(orientation: portrait)" srcset="${esc(it.bg.tall)}">
      <img src="${esc(it.bg.wide)}" alt="" loading="${lazy}" decoding="async"></picture></div>
    <div class="panel glass">
      <div class="head">
        <div class="meta">
          <div class="row d"><span class="date">${y}.${m}.${d}</span></div>
          <div class="row k"><span class="kind">${esc(KIND[it.kind] || it.kind)}</span></div>
        </div>
        <h2 id="h${i}"><span class="cnd">${esc(it.title)}</span></h2>
        <img class="art-v" src="${esc(it.ornament)}" alt="" loading="${lazy}" decoding="async">
        <p class="lead">${esc(it.lead)}</p>
      </div>
      <div class="inner">
        <div class="sleeve">
          <a class="vinyl" href="${esc(it.url)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">
            <span class="platter" style="--gaps: ${grooveGaps(it.tracks.length)}">${label(it, i)}</span>
            <span class="gloss"></span>
          </a>
          <a class="jacket cv" href="${esc(it.url)}" target="_blank" rel="noopener" aria-label="${esc(it.title)} を Spotify で開く">${cover(it, lazy)}</a>
        </div>
        <div class="info">
          <span class="state"><i></i><span class="lbl"></span></span>
          <div class="prog"><div class="segs" aria-hidden="true">${it.tracks.map(() => "<i></i>").join("")}</div>
            <span class="cnt" role="status"><b class="c-n">0</b> <span class="of">/ ${it.tracks.length}</span> 曲</span></div>
          <div class="actions">
            <a class="open" href="${esc(it.url)}" target="_blank" rel="noopener"><span class="disc">${ICON.play}</span><span>プレイリストを開く</span></a>
            <button class="heard-btn" aria-label="聞いた" aria-pressed="false">${ICON.check}<span class="tip">聞いた</span></button>
          </div>
          <ol class="tracks">${trackRows(it)}</ol>
        </div>
      </div>
      <section class="more${i === 0 ? " is-open" : ""}" aria-label="解説">
        <button class="more-btn" type="button" aria-expanded="${i === 0}" aria-controls="m${i}">
          <span><span class="kk">解説</span><span class="tt">${esc(it.more.title)}</span><span class="ex">${esc(it.more.intro)}</span></span>
          <span class="chev" aria-hidden="true">${ICON.chev}</span>
        </button>
        <div class="more-body" id="m${i}"${i === 0 ? "" : " inert"}>
          <div class="more-in">
            <div class="essay">${it.more.body.map(p => p.startsWith("## ") ? "<h4>" + esc(p.slice(3)) + "</h4>" : "<p>" + essayLine(it, p) + "</p>").join("")}</div>
            <div class="more-pl">
              <h3>プレイリスト<span class="pc"><span class="c-n">0</span> / ${it.tracks.length}</span></h3>
              <ol class="tracks">${trackRows(it)}</ol>
            </div>
          </div>
        </div>
      </section>
    </div>`;
  feed.appendChild(el);

  const im = new Image();
  im.onload = () => tone(el, im);
  im.src = it.jacket || it.art;
});

/* ---------- 聞いた／未聴 ---------- */
function paintHeard(el) {
  const d = el.dataset.date, set = heardSet(d), n = set.size, tr = issueOf(d).tracks;
  const done = n >= tr.length, part = n > 0 && !done;
  el.classList.toggle("heard", done);
  el.classList.toggle("part", part);
  el.querySelector(".state .lbl").textContent = done ? "聞いた" : part ? "聴取中" : "未聴";
  el.querySelector(".heard-btn").setAttribute("aria-pressed", done);
  el.querySelectorAll(".c-n").forEach(x => (x.textContent = n));
  el.querySelectorAll(".segs i").forEach((s, k) => s.classList.toggle("on", set.has(k)));
  // 中段と解説内の曲行は同じ並び。k は各リスト内の位置
  el.querySelectorAll(".tracks").forEach(ol => ol.querySelectorAll("li").forEach((li, k) => {
    const on = set.has(k), b = li.querySelector(".tk");
    li.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
    b.setAttribute("aria-label", tr[k].title + (on ? " を未聴に戻す" : " を聞いた"));
  }));
}
document.querySelectorAll(".issue").forEach(paintHeard);

// 曲ごと：丸ボタンで切り替え。中段と解説内のどちらを押しても両方に反映する
feed.addEventListener("click", e => {
  const b = e.target.closest(".tk"); if (!b) return;
  const el = b.closest(".issue"), set = heardSet(el.dataset.date);
  const k = [...b.closest("ol").children].indexOf(b.closest("li"));
  set.has(k) ? set.delete(k) : set.add(k);
  save(); paintHeard(el); applyFilter();
});
// 配信まるごと：全曲を聴取済みに／全部外す
feed.addEventListener("click", e => {
  const b = e.target.closest(".heard-btn"); if (!b) return;
  const el = b.closest(".issue"), d = el.dataset.date, set = heardSet(d);
  if (isDone(d)) set.clear(); else issueOf(d).tracks.forEach((_, k) => set.add(k));
  save(); paintHeard(el); applyFilter();
});

/* ---------- 解説の開閉 ---------- */
feed.addEventListener("click", e => {
  const b = e.target.closest(".more-btn"); if (!b) return;
  const sec = b.closest(".more"), open = !sec.classList.contains("is-open");
  sec.classList.toggle("is-open", open);
  b.setAttribute("aria-expanded", open);
  sec.querySelector(".more-body").inert = !open;
});

/* ---------- 主ボタン：光の当たる位置を指に追従させる ---------- */
document.addEventListener("pointermove", e => {
  const o = e.target.closest && e.target.closest(".open"); if (!o) return;
  const r = o.getBoundingClientRect();
  o.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
});
document.addEventListener("pointerleave", e => {
  const o = e.target.closest && e.target.closest(".open"); if (o) o.style.removeProperty("--mx");
}, true);

/* ---------- フィルタ ---------- */
let kind = "all", unheardOnly = false;
function applyFilter() {
  let n = 0;
  document.querySelectorAll(".issue").forEach(el => {
    const show = (kind === "all" || el.dataset.kind === kind) && (!unheardOnly || !isDone(el.dataset.date));
    el.hidden = !show; if (show) n++;
    if (!show) hideDisc(el.querySelector(".sleeve"));
  });
  document.getElementById("empty").classList.toggle("show", n === 0);
  const first = document.querySelector(".issue:not([hidden])");
  document.querySelectorAll(".issue").forEach(el => el.classList.toggle("first-shown", el === first));
}
document.getElementById("filters").addEventListener("click", e => {
  const c = e.target.closest(".chip"); if (!c) return;
  kind = c.dataset.kind;
  document.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", x === c));
  c.scrollIntoView({ inline: "nearest", block: "nearest", behavior: RM.matches ? "auto" : "smooth" });
  applyFilter();
});
const ut = document.getElementById("unheardOnly");
ut.addEventListener("click", () => { unheardOnly = !unheardOnly; ut.setAttribute("aria-pressed", unheardOnly); applyFilter(); });
applyFilter(); /* 初期表示で先頭の号に first-shown を付ける */
