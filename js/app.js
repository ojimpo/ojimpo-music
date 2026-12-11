/* ============================================================
   描画・聴取進捗の表示・フィルタ・解説の開閉
   データは data/site.js と data/issues.js。ここには号ごとの値を書かない
   読み込み順：util → tone → app → disc → guest（index.html）
   ============================================================ */
const SITE = window.OJIMPO_SITE;
const KIND = Object.fromEntries(SITE.kinds.map(k => [k.key, k.label]));
const ASSET_ORNAMENT = "assets/art/vinyl.png";
// アルバム名の頭に付けるレコード盤の線画（言語に関係なく「アルバム名」と分かるように。2026-12-07 本人決定）
const DISC = '<svg class="disc" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><circle cx="6" cy="6" r="5.2"/><circle cx="6" cy="6" r="1.4"/></svg>';

// 号データの正規化：省略された項目を埋める
const ISSUES = window.OJIMPO_ISSUES.map(it => ({
  ...it,
  id: it.id || it.date,
  jacket: it.jacket || null,
  bg: it.bg || { wide: it.art, tall: it.art },
  ornament: it.ornament || ASSET_ORNAMENT,
  url: it.url || spotifySearch(it.title),
  tracks: it.tracks.map(t => ({ ...t, url: t.url || spotifySearch(t.title + " " + t.artist) }))
}));
{
  const seen = new Set();
  ISSUES.forEach(it => { if (seen.has(it.id)) console.warn("ojimpo: id が重複しています", it.id); seen.add(it.id); });
}

const feed = document.getElementById("feed");
/* 号の識別は id（省略時は date と同一視）。date は表示専用で、同日に複数号があり得る */
const issueOf = id => ISSUES.find(i => i.id === id);
const issueIdOf = it => it.id || it.date;
const DOW = ["日", "月", "火", "水", "木", "金", "土"];
const dowOf = ds => DOW[new Date(ds + "T00:00:00Z").getUTCDay()];

/* ---------- 聴取の記録（表示のみ・読み取り専用）：配信後の再生で判定する（2026-12-11 本人決定）。
   各曲の plays（配信後の再生回数）があればそこから導出し、無い号だけ heard: [曲番号, …] を読む ---------- */
const heardSet = id => {
  const it = issueOf(id);
  if (it.tracks.some(t => t.plays != null))
    return new Set(it.tracks.map((t, k) => t.plays > 0 ? k : -1).filter(k => k >= 0));
  return new Set((it.heard || []).filter(k => Number.isInteger(k)));
};

/* ---------- 種別フィルタのチップ ---------- */
document.getElementById("filters").innerHTML =
  [{ key: "all", label: "すべて" }, ...SITE.kinds]
    .map((k, i) => `<button class="chip" data-kind="${esc(k.key)}" aria-pressed="${i === 0}">${esc(k.label)}</button>`).join("");

/* ---------- 部品 ---------- */
// 解説本文：{n} を、n 番目の曲名のリンク（アクセント色のマーカー＋↗）に置き換える
function essayLine(it, text) {
  return esc(text).split(/(\{\d+\})/).map(part => {
    const m = /^\{(\d+)\}$/.exec(part); if (!m) return part;
    const t = it.tracks[+m[1]]; if (!t) return "";
    return '<a class="trk" href="' + esc(t.url) + '" target="_blank" rel="noopener" aria-label="' + esc(t.title) + " / " + esc(t.artist) + ' を開く">' + esc(t.title) + '<span class="out" aria-hidden="true">' + ICON.out + "</span></a>";
  }).join("");
}

// 再生時間の整形（秒→m:ss）
function fmtDur(sec) {
  if (sec == null) return "";
  const m = Math.floor(sec / 60), s = sec % 60;
  return m + ":" + String(s).padStart(2, "0");
}
function totalDur(it) {
  return it.tracks.every(t => t.duration != null) ? it.tracks.reduce((a, t) => a + t.duration, 0) : null;
}

// 曲行 v5（2026-12-11 本人採用）：曲名とアーティストは別行（アーティスト行は単独、省略なし全文）、
// Likedは曲名の直後に緑丸・黒チェック、メタ行は全曲に必ず1行（meta。LLMが書く）、
// 再生履歴（配信後の回数と最終再生からの経過）は左配置（リング＝1回、x2バッジ、経過時間は円の下）。metaが無い曲は従来の情報行にフォールバック
const LIKED = '<span class="liked-ic" role="img" aria-label="Liked" title="Liked"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.4" fill="#1DB954"/><path d="M8.1 12.6l2.5 2.5 5.3-5.6" fill="none" stroke="#121212" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
// 再生履歴 N2（2026-12-11 本人決定）：左配置。リング（真鍮色の輪）＝1回再生、
// 2回以上は円の右上に「x2」バッジ、経過時間は円の下。経過時間は閲覧時刻基準、
// 日本語表記で切り捨て（60分未満=分、24時間未満=時間、7日未満=日、以降=週。
// 英語の ago 表記は浮くため同日中に日本語へ戻した。x2バッジは英語表記のまま）
const agoJa = unix => {
  const min = Math.max(1, Math.floor((Date.now() / 1000 - unix) / 60));
  return min < 60 ? min + "分前" : min < 1440 ? Math.floor(min / 60) + "時間前"
    : min < 10080 ? Math.floor(min / 1440) + "日前" : Math.floor(min / 10080) + "週間前";
};
const histBadge = t => t.plays >= 2 ? `<span class="pbadge">x${t.plays}</span>` : "";
const histAgo = t => !t.plays
  ? '<span class="lago none">未再生</span>'
  : t.lastPlayAt ? `<span class="lago">${agoJa(t.lastPlayAt)}</span>` : "";
function trackRows(it) {
  return it.tracks.map((t, k) => {
    const titleHtml = t.loved ? (() => { const m = t.title.match(/^(.*\s)(\S+)$/) || t.title.match(/^(.*)(.{3})$/); return m ? `${esc(m[1])}<span class="tw">${esc(m[2])}${LIKED}</span>` : `<span class="tw">${esc(t.title)}${LIKED}</span>`; })() : esc(t.title);
    const meta = t.meta
      ? `<span class="tmeta">${esc(t.meta)}</span>`
      : `<span class="info-l">${t.year ? `<span class="y">${esc(t.year)}</span>` : `<span class="y na">Unknown</span>`}<span class="c">${esc(t.country)}</span>${t.album ? `<span class="x a">${DISC}${esc(t.album)}</span>` : ""}${t.note ? `<span class="x">${esc(t.note)}</span>` : ""}</span>`;
    return `
    <li>
      <span class="lrail"><span class="tk" aria-hidden="true"><span class="num">${k + 1}</span>${ICON.check}${histBadge(t)}</span>${histAgo(t)}</span>
      <a class="tl" href="${esc(t.url)}" target="_blank" rel="noopener" aria-label="${esc(t.title)} / ${esc(t.artist)} を開く">
        <span class="t">${t.guest !== undefined ? `<span class="gs-badge">${ICON.pen}<span>Guest Selector${t.guest ? " by " + esc(t.guest) : ""}</span></span>` : ""}<b class="titleline">${titleHtml}</b><small>${esc(t.artist)}</small>${meta}</span>
        ${t.duration != null ? `<span class="dur">${fmtDur(t.duration)}</span>` : ""}<span class="go">${ICON.out}</span></a>
      <span class="reactcol"><button class="fb-btn" type="button" aria-label="感想を書く">${ICON.comment}</button></span>
    </li>`;
  }).join("");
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
        <span class="j-foot"><span class="j-kind">${dowOf(it.date)}・${esc(KIND[it.kind] || it.kind)}</span><span class="j-date">${m}.${d}</span></span></span>
        <span class="art"><img src="${esc(it.art)}" alt="" loading="${lazy}" decoding="async"></span>`;
    })();

/* ---------- 号を描く ---------- */
ISSUES.forEach((it, i) => {
  const [y, m, d] = it.date.split("-");
  const el = document.createElement("article");
  el.className = "issue";
  el.dataset.kind = it.kind; el.dataset.date = it.date; el.dataset.id = it.id;
  el.setAttribute("aria-labelledby", `h${i}`);
  const lazy = i ? "lazy" : "eager";
  el.innerHTML = `
    <div class="bg" aria-hidden="true"><picture>
      <source media="(orientation: portrait)" srcset="${esc(it.bg.tall)}">
      <img${it.bgSharp ? ' class="sharp"' : ''} src="${esc(it.bg.wide)}" alt="" loading="${lazy}" decoding="async"></picture></div>
    <div class="panel glass">
      <div class="head">
        <div class="meta">
          <div class="row d"><span class="date">${y}.${m}.${d}</span></div>
          <div class="row k"><span class="kind">${dowOf(it.date)}・${esc(KIND[it.kind] || it.kind)}</span></div>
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
          <span class="state"><i></i><span class="lbl"></span>${totalDur(it) != null ? `<span class="tot">${fmtDur(totalDur(it))}</span>` : ""}</span>
          <div class="prog"><div class="segs" aria-hidden="true">${it.tracks.map(() => "<i></i>").join("")}</div>
            <span class="cnt" role="status"><b class="c-n">0</b> <span class="of">/ ${it.tracks.length}</span> 曲</span></div>
          <div class="actions">
            <a class="open" href="${esc(it.url)}" target="_blank" rel="noopener"><span class="disc">${ICON.play}</span><span>プレイリストを開く</span></a>
            <button class="fb-issue-btn" type="button" aria-label="この号に感想を書く">${ICON.comment}</button>
          </div>
          <ol class="tracks">${trackRows(it)}</ol>
        </div>
      </div>
      <section class="more${i === 0 ? " is-open" : ""}" aria-label="解説">
        <button class="more-btn" type="button" aria-expanded="${i === 0}" aria-controls="m${i}">
          <span><span class="kk">解説</span><span class="tt"><span class="cnd">${esc(it.more.title)}</span></span><span class="ex">${esc(it.more.intro)}</span></span>
          <span class="chev" aria-hidden="true">${ICON.chev}</span>
        </button>
        <div class="more-body" id="m${i}"${i === 0 ? "" : " inert"}>
          <div class="more-in">
            <div class="essay">${it.more.body.map(p => p.startsWith("## ") ? "<h4><span class=\"cnd\">" + esc(p.slice(3)) + "</span></h4>" : "<p>" + essayLine(it, p) + "</p>").join("")}<div class="essay-end" aria-hidden="true"><img src="${esc(it.ornament)}" alt="" loading="lazy" decoding="async"></div></div>
            <div class="more-pl">
              <h3>プレイリスト<span class="pc"><span class="c-n">0</span> / ${it.tracks.length}${totalDur(it) != null ? ` ・ ${fmtDur(totalDur(it))}` : ""}</span></h3>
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

/* ---------- 聴取進捗の表示（読み取り専用） ---------- */
function paintHeard(el) {
  const id = el.dataset.id, set = heardSet(id), n = set.size, tr = issueOf(id).tracks;
  const done = n >= tr.length, part = n > 0 && !done;
  el.classList.toggle("heard", done);
  el.classList.toggle("part", part);
  el.querySelector(".state .lbl").textContent = done ? "再生済み" : part ? "一部再生済み" : "未再生";
  el.querySelectorAll(".c-n").forEach(x => (x.textContent = n));
  el.querySelectorAll(".segs i").forEach((s, k) => s.classList.toggle("on", set.has(k)));
  // 中段と解説内の曲行は同じ並び。k は各リスト内の位置
  el.querySelectorAll(".tracks").forEach(ol => ol.querySelectorAll("li").forEach((li, k) => li.classList.toggle("on", set.has(k))));
}
document.querySelectorAll(".issue").forEach(paintHeard);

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

/* ---------- フィルタ＋ページ送り（1ページ8件・2026-12-10 本人決定） ---------- */
const PAGE_SIZE = 8;
let kind = "all", page = 1;
function applyView(push) {
  const list = ISSUES.filter(it => kind === "all" || it.kind === kind);
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  if (page > pages) page = pages;
  if (page < 1) page = 1;
  const slice = new Set(list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(it => it.id));
  document.querySelectorAll(".issue").forEach(el => {
    const show = slice.has(el.dataset.id);
    el.hidden = !show;
    if (!show && typeof hideDisc === "function") hideDisc(el.querySelector(".sleeve")); /* disc.js は app.js より後に読まれるため初期表示では未定義 */
  });
  document.getElementById("empty").classList.toggle("show", list.length === 0);
  document.querySelectorAll("#issue-nav a").forEach(a => { a.hidden = !slice.has(a.dataset.id); });
  const pager = document.getElementById("pager");
  pager.hidden = pages <= 1;
  document.getElementById("pg-cur").textContent = page;
  document.getElementById("pg-total").textContent = pages;
  document.getElementById("pg-prev").disabled = page <= 1;
  document.getElementById("pg-next").disabled = page >= pages;
  const visible = [...document.querySelectorAll(".issue:not([hidden])")];
  if (visible.length) visible[visible.length - 1].appendChild(pager);
  markNavActive();
  clampNav();
  paintPagerTone();
  const first = document.querySelector(".issue:not([hidden])");
  document.querySelectorAll(".issue").forEach(el => el.classList.toggle("first-shown", el === first));
  if (push) history.pushState(null, "", page > 1 ? "/page/" + page : "/");
}
/* ページャーは地の上に直接乗るので、裏の背景の明るさで文字色を反転する（ナビと同じ方式） */
const pagerCtx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
function paintPagerTone() {
  const pager = document.getElementById("pager");
  const host = pager.closest(".issue");
  if (!host) { pager.classList.remove("on-light"); return; }
  const img = host.querySelector(".bg img");
  if (!img || !img.complete || !img.naturalWidth) return;
  const pr = pager.getBoundingClientRect(), ir = img.getBoundingClientRect();
  if (!pr.width || !ir.width) return;
  const scale = Math.max(ir.width / img.naturalWidth, ir.height / img.naturalHeight);
  const pos = getComputedStyle(img).objectPosition.split(/\s+/).map(v => parseFloat(v) / 100);
  const px = isNaN(pos[0]) ? .5 : pos[0], py = isNaN(pos[1]) ? .5 : pos[1];
  const offX = (ir.width - img.naturalWidth * scale) * px;
  const offY = (ir.height - img.naturalHeight * scale) * py;
  try {
    pagerCtx.canvas.width = 8; pagerCtx.canvas.height = 8;
    pagerCtx.drawImage(img,
      (pr.left - ir.left - offX) / scale, (pr.top - ir.top - offY) / scale,
      pr.width / scale, pr.height / scale, 0, 0, 8, 8);
    const d = pagerCtx.getImageData(0, 0, 8, 8).data;
    let lum = 0;
    for (let i = 0; i < d.length; i += 4) lum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    const L = lum / 64 / 255;
    const light = pager.classList.contains("on-light");
    pager.classList.toggle("on-light", light ? L > 0.44 : L > 0.56);
  } catch (e) { /* 読めない画像では現状のまま */ }
}
addEventListener("load", paintPagerTone);
addEventListener("resize", paintPagerTone);
setTimeout(paintPagerTone, 1500);
function goPage(n) { page = n; applyView(true); window.scrollTo({ top: 0, behavior: "auto" }); }
/* ナビの上端＝パネル上端の線（184px）。ジャンプ時は対象パネルの上端をこの線に合わせる */
const NAV_TOP = 184;
function scrollToIssue(el, smooth) {
  const panel = el.querySelector(".panel");
  const y = panel.getBoundingClientRect().top + window.scrollY - NAV_TOP;
  window.scrollTo({ top: Math.max(0, y), behavior: smooth ? "smooth" : "auto" });
}
/* 一番下までスクロールしたら、ナビの下端はフィードの末尾（最後の号の下端）で止める */
function clampNav() {
  if (!issueNav || !issueNav.offsetHeight) return;
  const last = [...document.querySelectorAll(".issue:not([hidden])")].pop();
  if (!last) return;
  const over = (NAV_TOP + issueNav.offsetHeight) - last.querySelector(".panel").getBoundingClientRect().bottom;
  issueNav.style.transform = over > 0 ? `translateY(${-over}px)` : "";
}
document.getElementById("pg-prev").addEventListener("click", () => goPage(page - 1));
document.getElementById("pg-next").addEventListener("click", () => goPage(page + 1));
/* ページ番号はパス /page/N から読む（?p= は移行前の予備） */
const pageFromURL = () => {
  const m = /^\/page\/(\d+)\/?$/.exec(location.pathname);
  if (m) return parseInt(m[1], 10);
  const q = parseInt(new URLSearchParams(location.search).get("p"), 10);
  return q > 0 ? q : 1;
};
addEventListener("popstate", () => {
  page = pageFromURL();
  applyView(false);
  window.scrollTo({ top: 0, behavior: "auto" });
});
document.getElementById("filters").addEventListener("click", e => {
  const c = e.target.closest(".chip"); if (!c) return;
  kind = c.dataset.kind; page = 1;
  document.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", x === c));
  c.scrollIntoView({ inline: "nearest", block: "nearest", behavior: RM.matches ? "auto" : "smooth" });
  applyView(true);
});
/* ---------- 号ナビ（横長画面の左レール） ---------- */
const issueNav = document.getElementById("issue-nav");
function markNavActive() {
  if (!issueNav) return;
  let cur = null;
  document.querySelectorAll(".issue:not([hidden])").forEach(el => {
    if (el.getBoundingClientRect().top <= 200) cur = el.dataset.id;
  });
  issueNav.querySelectorAll("a").forEach(a => a.classList.toggle("on", a.dataset.id === cur));
}
if (issueNav) {
  ISSUES.forEach(it => {
    const a = document.createElement("a");
    a.href = "#"; a.dataset.kind = it.kind; a.dataset.date = it.date; a.dataset.id = it.id;
    const [y, m, d] = it.date.split("-");
    a.innerHTML = `<span class="nd"><span class="ndate">${y}.${m}.${d}</span></span><span class="nk">${dowOf(it.date)}・<span class="nkind">${esc(KIND[it.kind] || it.kind)}</span></span><span class="nt">${esc(it.title)}</span>`;
    a.addEventListener("click", e => {
      e.preventDefault();
      const el = document.querySelector(`.issue[data-id="${it.id}"]`);
      if (el) scrollToIssue(el, true); /* ナビのスクロールは reduced-motion でもアニメーションさせる（2026-12-08 本人希望） */
    });
    issueNav.appendChild(a);
  });
  let navTick = false;
  addEventListener("scroll", () => {
    if (navTick) return; navTick = true;
    requestAnimationFrame(() => { markNavActive(); paintNavTone(); clampNav(); navTick = false; });
  }, { passive: true });
  /* 背景の明るさでナビの文字色を切り替える（板は敷かない、2026-12-08 本人希望）。
     ナビの裏にある号の背景画像を canvas でサンプリングして平均輝度を出し、
     明るければ暗色・暗ければ明色にする。境界でのちらつき防止にヒステリシスを持つ */
  const navCtx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  function navLuminance() {
    const nr = issueNav.getBoundingClientRect();
    if (!nr.width) return null;
    const cy = nr.top + nr.height / 2;
    let host = null;
    document.querySelectorAll(".issue:not([hidden])").forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top <= cy && r.bottom >= cy) host = el;
    });
    if (!host) return null;
    const img = host.querySelector(".bg img");
    if (!img || !img.complete || !img.naturalWidth) return null;
    const ir = img.getBoundingClientRect();
    const scale = Math.max(ir.width / img.naturalWidth, ir.height / img.naturalHeight);
    const pos = getComputedStyle(img).objectPosition.split(/\s+/).map(v => parseFloat(v) / 100);
    const px = isNaN(pos[0]) ? .5 : pos[0], py = isNaN(pos[1]) ? .5 : pos[1];
    const offX = (ir.width - img.naturalWidth * scale) * px;
    const offY = (ir.height - img.naturalHeight * scale) * py;
    try {
      navCtx.canvas.width = 8; navCtx.canvas.height = 8;
      navCtx.drawImage(img,
        (nr.left - ir.left - offX) / scale, (nr.top - ir.top - offY) / scale,
        nr.width / scale, nr.height / scale, 0, 0, 8, 8);
      const d = navCtx.getImageData(0, 0, 8, 8).data;
      let lum = 0;
      for (let i = 0; i < d.length; i += 4) lum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      return lum / 64 / 255;
    } catch (e) { return null; }
  }
  function paintNavTone() {
    const L = navLuminance();
    if (L === null) return;
    const light = issueNav.classList.contains("on-light");
    issueNav.classList.toggle("on-light", light ? L > 0.44 : L > 0.56);
  }
  addEventListener("resize", () => { paintNavTone(); clampNav(); });
  addEventListener("load", paintNavTone);
  setTimeout(paintNavTone, 1500);
  paintNavTone();
}

/* 初期表示：?p= と #号id を解決してから描く */
{
  page = pageFromURL();
  let target = null;
  if (location.hash.length > 1) {
    const id = decodeURIComponent(location.hash.slice(1));
    const idx = ISSUES.findIndex(it => it.id === id);
    if (idx >= 0) { page = Math.floor(idx / PAGE_SIZE) + 1; target = id; }
  }
  applyView(false);
  if (target) {
    const el = document.querySelector(`.issue[data-id="${CSS.escape(target)}"]`);
    if (el) scrollToIssue(el, false);
  }
}
