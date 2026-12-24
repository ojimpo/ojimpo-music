/* ============================================================
   描画・聴取進捗の表示・フィルタ・解説の開閉
   設定は data/site.js、号・週・聴取状況は /api/manifest 経由の JSON。
   ここには号ごとの値を書かない。
   読み込み順：util → tone → app → disc → guest（index.html）
   ============================================================ */
const SITE = window.OJIMPO_SITE;
const KIND = Object.fromEntries(SITE.kinds.map(k => [k.key, k.label]));
/* 種別ラベルは表示文脈で呼び分ける（2026-12-18 本人決定）：kind:"extra" は
   Catalog では「リクエスト」に統一し、Themes では「番外編」のまま。
   カードDOMは Themes/Catalog/単独で共有されるため、ビュー切替のたびに塗り替える */
const kindLabelFor = (kind, context) =>
  context === "catalog" && kind === "extra" ? "リクエスト" : (KIND[kind] || kind);
function paintKindLabels(context) {
  document.body.dataset.kindContext = context;
  document.querySelectorAll(".issue").forEach(el => {
    const it = issueOf(el.dataset.id); if (!it) return;
    const text = dowOf(it.date) + "・" + kindLabelFor(it.kind, context);
    const k = el.querySelector(".head .kind"); if (k) k.textContent = text;
    const jk = el.querySelector(".j-kind"); if (jk) jk.textContent = text;
  });
  document.querySelectorAll("#issue-nav a").forEach(a => {
    const it = issueOf(a.dataset.id); if (!it) return;
    const nk = a.querySelector(".nkind");
    if (nk) nk.textContent = kindLabelFor(it.kind, context);
  });
}
const ASSET_ORNAMENT = "assets/art/vinyl.png";
// アルバム名の頭に付けるレコード盤の線画（言語に関係なく「アルバム名」と分かるように。2026-12-07 本人決定）
const DISC = '<svg class="disc" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><circle cx="6" cy="6" r="5.2"/><circle cx="6" cy="6" r="1.4"/></svg>';

// 号・週データは /api/manifest 経由で非同期取得する（Phase 2）
let ISSUES = [];
let WEEKS = [];
let _resolveOjimpoReady = null;
window.ojimpoReady = new Promise(resolve => { _resolveOjimpoReady = resolve; });

function normalizeIssues(raw) {
  const list = (Array.isArray(raw) ? raw : []).map(it => ({
    ...it,
    id: it.id || it.date,
    jacket: it.jacket || null,
    bg: it.bg || { wide: it.art, tall: it.art },
    ornament: it.ornament || ASSET_ORNAMENT,
    url: it.url || spotifySearch(it.title),
    tracks: (Array.isArray(it.tracks) ? it.tracks : []).map(t => ({
      ...t,
      url: t.url || spotifySearch(t.title + " " + t.artist)
    }))
  }));
  const seen = new Set();
  list.forEach(it => {
    if (seen.has(it.id)) console.warn("ojimpo: id が重複しています", it.id);
    seen.add(it.id);
  });
  return list;
}

const feed = document.getElementById("feed");
/* 号の識別は id（省略時は date と同一視）。date は表示専用で、同日に複数号があり得る */
const issueOf = id => ISSUES.find(i => i.id === id);
const issueIdOf = it => it.id || it.date;
const DOW = ["日", "月", "火", "水", "木", "金", "土"];
const dowOf = ds => DOW[new Date(ds + "T00:00:00Z").getUTCDay()];

/* ---------- 聴取の記録（表示のみ・読み取り専用）：配信後の再生で判定する（2026-12-11 本人決定）。
   各曲の plays（配信後の再生回数）があればそこから導出し、無い号だけ heard: [曲番号, …] を読む ---------- */
/* ライブ上書き（2026-12-16 本人要望：曲リストを見ながら聴くので未聴管理の間隔を詰めたい。
   同日本人訂正：完了してすぐに切り替わってほしいのであって、完了前に切り替わるのは気持ち悪い）。
   正本は従来どおり heard refresh（30分ごと）が issues.js に書く plays。
   2026-12-21 本人承認で判定をサーバ側URI照合へ移行：/api/heard-live を15秒間隔で引き、
   Spotify直近再生を曲URIで照合した結果で未再生→再生済みと経過時間を上書きする。
   タブが裏に回って観測が止まっても、復帰直後の取得で追いつく。
   あわせて再生中バーの取得で曲の終了を検知し、完了直後にも切り替える（最速経路）。
   途中でやめた／スキップした曲は切り替えない。
   x2バッジの回数は正本側の確定を待つ（上書きは未再生→再生済みと経過時間だけ）。 */
const liveHeardAt = new Map(); // "号id:曲番号" -> 再生開始時刻(unix秒)
const heardSet = id => {
  const it = issueOf(id);
  const set = it.tracks.some(t => t.plays != null)
    ? new Set(it.tracks.map((t, k) => t.plays > 0 ? k : -1).filter(k => k >= 0))
    : new Set((it.heard || []).filter(k => Number.isInteger(k)));
  it.tracks.forEach((t, k) => { if (liveHeardAt.has(id + ":" + k)) set.add(k); });
  return set;
};

/* ---------- 種別フィルタのチップ ---------- */
document.getElementById("filters").innerHTML =
  [{ key: "all", label: "すべて" }, ...SITE.kinds.filter(k => k.filter !== false)]
    .map((k, i) => `<button class="chip" data-kind="${esc(k.key)}" aria-pressed="${i === 0}">${esc(k.label)}</button>`).join("");

/* ---------- 部品 ---------- */
// 解説本文：{n} を n 番目の曲名のリンク（アクセント色のマーカー＋↗）に、
// [n] を出典マーカー（真鍮色の小さい上付き、末尾の出典リスト該当行へのリンク）に置き換える。
// 出典は more.sources: [{label, url}]（1始まり、2026-12-24 本人採用の Wikipedia 式）
function essayLine(it, text) {
  const srcs = (it.more && it.more.sources) || [];
  return esc(text).split(/(\{\d+\}|\[\d+\])/).map(part => {
    let m = /^\{(\d+)\}$/.exec(part);
    if (m) {
      const t = it.tracks[+m[1]]; if (!t) return "";
      return '<a class="trk" href="' + esc(t.url) + '" target="_blank" rel="noopener" aria-label="' + esc(t.title) + " / " + esc(t.artist) + ' を開く">' + esc(t.title) + '<span class="out" aria-hidden="true">' + ICON.out + "</span></a>";
    }
    m = /^\[(\d+)\]$/.exec(part);
    if (m) {
      const n = +m[1], src = srcs[n - 1]; if (!src) return part;
      const id = issueIdOf(it);
      return '<sup class="cite" id="cite-' + esc(id) + "-" + n + '"><a href="#src-' + esc(id) + "-" + n + '" aria-label="出典' + n + 'へ">[' + n + "]</a></sup>";
    }
    return part;
  }).join("");
}

// 解説末尾の出典リスト（more.sources がある号だけ）。小さく薄い文字で、
// 番号＋label（url へのリンク）＋本文のマーカーへ戻る ↑ リンク
function essaySources(it) {
  const srcs = (it.more && it.more.sources) || [];
  if (!srcs.length) return "";
  const id = issueIdOf(it);
  const rows = srcs.map((src, k) => {
    const n = k + 1;
    return '<li id="src-' + esc(id) + "-" + n + '"><a class="src-back" href="#cite-' + esc(id) + "-" + n + '" aria-label="本文の出典' + n + 'へ戻る">↑</a><span class="src-num">' + n + '.</span> <a class="src-link" href="' + esc(src.url) + '" target="_blank" rel="noopener">' + esc(src.label) + "</a></li>";
  }).join("");
  return '<div class="essay-sources"><span class="src-label">出典</span><ol>' + rows + "</ol></div>";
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
const LIKE_PLUS = '<span class="like-plus" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 8.6v6.8M8.6 12h6.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>';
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
    const titleHtml = esc(t.title);
    const sid = ((t.url || "").match(/track\/([A-Za-z0-9]{22})/) || [])[1] || "";
    const meta = t.meta
      ? `<span class="tmeta">${esc(t.meta)}</span>`
      : `<span class="info-l">${t.year ? `<span class="y">${esc(t.year)}</span>` : `<span class="y na">Unknown</span>`}<span class="c">${esc(t.country)}</span>${t.album ? `<span class="x a">${DISC}${esc(t.album)}</span>` : ""}${t.note ? `<span class="x">${esc(t.note)}</span>` : ""}</span>`;
    return `
    <li>
      <span class="lrail"><span class="tk" aria-hidden="true"><span class="num">${k + 1}</span>${ICON.check}${histBadge(t)}</span>${histAgo(t)}</span>
      <a class="tl" href="${esc(t.url)}" target="_blank" rel="noopener" aria-label="${esc(t.title)} / ${esc(t.artist)} を開く">
        <span class="t">${t.guest !== undefined ? `<span class="gs-badge">${ICON.pen}<span>Guest Selector${t.guest ? " by " + esc(t.guest) : ""}</span></span>` : ""}<b class="titleline">${titleHtml}</b><small>${esc(t.artist)}</small>${meta}</span>
        ${t.duration != null ? `<span class="dur">${fmtDur(t.duration)}</span>` : ""}<span class="go">${ICON.out}</span></a>
      <span class="reactcol"><button class="like-btn${t.loved ? " saved" : ""}" type="button" data-sid="${sid}" data-saved="${t.loved ? 1 : 0}" aria-label="${t.loved ? "Liked済み（押すと外す）" : "Likedする"}">${t.loved ? LIKED : LIKE_PLUS}</button><button class="fb-btn" type="button" aria-label="感想を書く">${ICON.comment}</button></span>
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
function renderIssues() {
  const pager = document.getElementById("pager");
  if (pager && feed.contains(pager)) {
    const emptyEl = document.getElementById("empty");
    if (emptyEl) emptyEl.after(pager); else feed.after(pager);
  }
  feed.innerHTML = "";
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
          <h2 id="h${i}"><a class="issue-link" href="${esc(issuePath(it))}"><span class="cnd">${esc(it.title)}</span></a></h2>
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
              <div class="essay">${it.more.body.map(p => p.startsWith("## ") ? "<h4><span class=\"cnd\">" + esc(p.slice(3)) + "</span></h4>" : "<p>" + essayLine(it, p) + "</p>").join("")}${essaySources(it)}<div class="essay-end" aria-hidden="true"><img src="${esc(it.ornament)}" alt="" loading="lazy" decoding="async"></div></div>
            </div>
          </div>
        </section>
      </div>`;
    feed.appendChild(el);

    const im = new Image();
    im.onload = () => tone(el, im);
    im.src = it.jacket || it.art;
  });
}

/* ---------- 聴取進捗の表示（読み取り専用） ---------- */
function paintHeard(el) {
  const id = el.dataset.id, it = issueOf(id);
  if (!it) return;
  const set = heardSet(id), n = set.size, tr = it.tracks;
  const done = n >= tr.length, part = n > 0 && !done;
  el.classList.toggle("heard", done);
  el.classList.toggle("part", part);
  el.querySelector(".state .lbl").textContent = done ? "再生済み" : part ? "一部再生済み" : "未再生";
  el.querySelectorAll(".c-n").forEach(x => (x.textContent = n));
  el.querySelectorAll(".segs i").forEach((s, k) => s.classList.toggle("on", set.has(k)));
  // k は曲リスト内の位置
  el.querySelectorAll(".tracks").forEach(ol => ol.querySelectorAll("li").forEach((li, k) => {
    const t = tr[k]; if (!t) return;
    li.classList.toggle("on", set.has(k));
    const tk = li.querySelector(".tk");
    if (tk) {
      let badge = tk.querySelector(".pbadge");
      if (t.plays >= 2) {
        if (!badge) { badge = document.createElement("span"); badge.className = "pbadge"; tk.appendChild(badge); }
        badge.textContent = "x" + t.plays;
      } else if (badge) {
        badge.remove();
      }
    }
    const at = liveHeardAt.get(id + ":" + k), lago = li.querySelector(".lago");
    if (lago) {
      if (t.plays > 0) {
        const latest = at && (!t.lastPlayAt || at > t.lastPlayAt) ? at : t.lastPlayAt;
        lago.textContent = latest ? agoJa(latest) : "";
        lago.classList.remove("none");
      } else if (at) {
        lago.textContent = agoJa(at);
        lago.classList.remove("none");
      } else {
        lago.textContent = "未再生";
        lago.classList.add("none");
      }
    }
    const lb = li.querySelector(".like-btn");
    if (lb && lb.dataset.liveSaved !== "1" && typeof t.loved === "boolean") {
      lb.dataset.saved = t.loved ? "1" : "0";
      lb.classList.toggle("saved", t.loved);
      lb.innerHTML = t.loved ? LIKED : LIKE_PLUS;
      lb.setAttribute("aria-label", t.loved ? "Liked済み（押すと外す）" : "Likedする");
    }
  }));
}

/* ---------- コンテンツマニフェスト（Phase 2: issues / weeks / heard / lyrics を実行時取得） ----------
   起動時に /api/manifest を取得し、ハッシュ付き URL から issues.json / weeks.json /
   heard.json を並列 fetch して描画する（heard.json は issues.json 内の値より優先）。
   fetch 失敗時は真っ白にならないようエラー表示と再試行ボタンを出す。 */
function applyHeardEntry(track, row) {
  if (!track || !row || typeof row !== "object") return false;
  let changed = false;
  if (typeof row.plays === "number" && Number.isInteger(row.plays) && row.plays >= 0) {
    if (track.plays !== row.plays) { track.plays = row.plays; changed = true; }
  }
  if (typeof row.playDays === "number" && Number.isInteger(row.playDays) && row.playDays >= 0) {
    if (track.playDays !== row.playDays) { track.playDays = row.playDays; changed = true; }
  }
  if (typeof row.loved === "boolean") {
    if (track.loved !== row.loved) { track.loved = row.loved; changed = true; }
  }
  if ("lastPlayAt" in row) {
    const nextAt = (typeof row.lastPlayAt === "number" && row.lastPlayAt > 0) ? row.lastPlayAt : null;
    if ((track.lastPlayAt ?? null) !== nextAt) { track.lastPlayAt = nextAt; changed = true; }
  }
  return changed;
}
function applyHeardData(heardDoc) {
  const byIssue = heardDoc && typeof heardDoc === "object" ? heardDoc.issues : null;
  if (!byIssue || typeof byIssue !== "object") return 0;
  let updatedIssues = 0;
  Object.entries(byIssue).forEach(([id, rows]) => {
    const it = issueOf(id);
    if (!it || !rows || typeof rows !== "object") return;
    let touched = false;
    Object.entries(rows).forEach(([idxStr, row]) => {
      const k = Number(idxStr);
      if (Number.isInteger(k) && k >= 0 && it.tracks[k]) {
        if (applyHeardEntry(it.tracks[k], row)) touched = true;
      }
    });
    if (touched) {
      const el = document.querySelector('.issue[data-id="' + id + '"]');
      if (el) paintHeard(el);
      updatedIssues++;
    }
  });
  return updatedIssues;
}
function fetchManifest() {
  return fetch("/api/manifest", { cache: "no-store" })
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
}
window.ojimpoManifestPromise = fetchManifest();

/* ライブ上書きの入口（js/nowplaying.js / js/owner.js から呼ぶ）。
   配信時刻（号の日付 04:30 JST）より前の再生は数えない（配信後の再生のみ、という定義を守る） */
const liveCutoff = it => Date.parse(it.date + "T04:30:00+09:00") / 1000;
function markLiveHeard(id, idx, atUnix) {
  const it = issueOf(id); if (!it || !it.tracks[idx]) return false;
  const at = atUnix || Math.floor(Date.now() / 1000);
  if (at < liveCutoff(it)) return false;
  const key = id + ":" + idx, prev = liveHeardAt.get(key);
  if (prev && prev >= at) return false;
  liveHeardAt.set(key, at);
  const el = document.querySelector('.issue[data-id="' + id + '"]');
  if (el) paintHeard(el);
  return true;
}
const liveNorm = s => (s || "").toLowerCase().replace(/[\s　・'\"’“”「」『』（）()\[\]【】.,、。!！?？:：;；\-–—~〜]/g, "");
function markLiveByTitle(title, artist, atUnix) {
  const t = liveNorm(title), a = liveNorm(artist);
  if (!t) return;
  ISSUES.forEach(it => it.tracks.forEach((tr, k) => {
    if (liveNorm(tr.title) === t && (!a || liveNorm(tr.artist).includes(a) || a.includes(liveNorm(tr.artist))))
      markLiveHeard(it.id, k, atUnix);
  }));
}
/* 完了検知：再生中の曲を観測し続け、次の曲／停止への遷移が
   「終了直前（残り4秒以内）まで再生していた」あとの出来事なら完了とみなす。
   終わり際は取得間隔とサーバ側キャッシュを詰める（js/nowplaying.js / feedback/app.py）ので、
   最後の観測は残り数秒以内に寄る。途中でスキップした遷移は残り時間が大きいため完了にしない。
   Last.fm は半分聴いた時点で scrobble するため、再生中／途中終了した曲の直近履歴は
   完了前に再生済みにしないよう抑制する（正本の plays 確定は従来どおり）。 */
let livePrev = null;
const liveSuppressed = []; // 途中終了した再生 {t, a, startAt(ms)}
const liveKeyOf = j => j.spotifyId ? "sp:" + j.spotifyId
  : liveNorm(j.title) + "|" + liveNorm(j.artist);
function liveSuppress(p) {
  if (!p || !p.startAt) return;
  liveSuppressed.push({ t: liveNorm(p.title), a: liveNorm(p.artist), startAt: p.startAt });
  if (liveSuppressed.length > 20) liveSuppressed.shift();
}
function liveFinishPrev(atMs) {
  const p = livePrev; if (!p) return;
  livePrev = null;
  const completed = p.endAt != null && p.lastRemainMs != null
    && p.lastRemainMs <= 4000 && atMs >= p.endAt - 2500;
  if (completed) {
    const at = Math.floor(p.startAt / 1000);
    if (p.match) markLiveHeard(p.match.id, p.match.idx, at);
    else markLiveByTitle(p.title, p.artist, at);
  } else liveSuppress(p);
}
function liveObserve(j) {
  if (!j || !j.title) return;
  const fetchedAt = j.fetchedAt || Date.now();
  if (!j.playing) { liveFinishPrev(fetchedAt); return; }
  const progress = j.progressMs, duration = j.durationMs, key = liveKeyOf(j);
  // 同じ曲のリピート再生（終了時刻付近で progress が巻き戻る）は前の再生の完了として扱う
  const restarted = livePrev && livePrev.key === key && progress != null
    && livePrev.progressMs != null && progress < livePrev.progressMs - 5000
    && livePrev.endAt != null && fetchedAt >= livePrev.endAt - 2500;
  if (livePrev && (livePrev.key !== key || restarted)) liveFinishPrev(fetchedAt);
  if (!livePrev) {
    livePrev = {
      key, title: j.title, artist: j.artist || "", match: j.match || null,
      progressMs: progress, durationMs: duration,
      startAt: progress != null ? fetchedAt - progress : fetchedAt,
      endAt: progress != null && duration != null ? fetchedAt + (duration - progress) : null,
      lastRemainMs: progress != null && duration != null ? duration - progress : null,
      lastFetchedAt: fetchedAt,
    };
    return;
  }
  if (fetchedAt <= livePrev.lastFetchedAt) return; // キャッシュされた同じ取得結果で進めない
  livePrev.lastFetchedAt = fetchedAt;
  if (j.match) livePrev.match = j.match;
  if (progress != null && duration != null) {
    livePrev.progressMs = progress;
    livePrev.durationMs = duration;
    livePrev.endAt = fetchedAt + (duration - progress);
    livePrev.lastRemainMs = duration - progress;
  }
}
const liveRecentSuppressed = r => {
  const t = liveNorm(r.title), a = liveNorm(r.artist), at = r.playedAt * 1000;
  const samePlay = s => s.t === t && Math.abs(at - s.startAt) <= 180000
    && (!s.a || !a || s.a.includes(a) || a.includes(s.a));
  if (livePrev && samePlay({ t: liveNorm(livePrev.title), a: liveNorm(livePrev.artist), startAt: livePrev.startAt }))
    return true; // 再生中の曲は scrobble 済みでも完了までは切り替えない
  return liveSuppressed.some(samePlay);
};
function markLiveRecent(list) {
  (list || []).forEach(r => {
    if (r && r.playedAt && !liveRecentSuppressed(r)) markLiveByTitle(r.title, r.artist, r.playedAt);
  });
}
/* サーバ側URI照合の取得（15秒間隔＋タブ復帰時に即取得）。
   返るのは号id・曲index・回数・最終再生時刻だけ。回数は表示に使わず、
   未再生→再生済みと経過時間の上書きだけに使う（回数は正本確定待ち）。 */
let heardLiveTimer = null;
async function pollHeardLive() {
  clearTimeout(heardLiveTimer);
  if (!document.hidden) {
    try {
      const r = await fetch("/api/heard-live");
      if (r.ok) {
        const j = await r.json();
        Object.entries(j.issues || {}).forEach(([id, rows]) => {
          Object.entries(rows || {}).forEach(([idx, v]) => {
            if (v && v.plays > 0) markLiveHeard(id, +idx, v.lastPlayAt || undefined);
          });
        });
      }
    } catch (_) { /* 取れない時は正本表示のまま */ }
  }
  heardLiveTimer = setTimeout(pollHeardLive, 15000);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && ISSUES.length) pollHeardLive(); });
window.ojimpoMarkLiveHeard = markLiveHeard;
window.ojimpoMarkLiveByTitle = markLiveByTitle;
window.ojimpoMarkLiveRecent = markLiveRecent;
window.ojimpoLiveObserve = liveObserve;
// ライブ上書きした曲の経過時間（1分前→2分前…）を進める
setInterval(() => {
  if (!liveHeardAt.size || document.hidden) return;
  const ids = new Set([...liveHeardAt.keys()].map(k => k.slice(0, k.lastIndexOf(":"))));
  ids.forEach(id => {
    const el = document.querySelector('.issue[data-id="' + id + '"]');
    if (el) paintHeard(el);
  });
}, 60000);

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
const mondayOf = ds => {
  const d = new Date(ds + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
const isExtraKind = it => it.kind === "extra" || it.kind === "request";
const weekItems = w => ISSUES.filter(it =>
  mondayOf(it.date) === w.week && (!isExtraKind(it) || it.inThemes === true));
/* テーマ週の号は Themes に出すので Catalog 一覧には出さない（重複回避。
   2026-12-14 本人訂正）。テーマと関係ない番外編（inThemes なし）は Catalog のみ。
   URL（2026-12-14 本人決定）：週ページ /themes/week-<月曜>、Themes号の単独
   /themes/<id>、Catalog号の単独 /catalog/<id>。Themes号の旧 /catalog/<id> は
   サーバー側で /themes/<id> へリダイレクトする */
const isThemeIssue = it => WEEKS.some(w =>
  mondayOf(it.date) === w.week && (!isExtraKind(it) || it.inThemes === true));
const issuePath = it => (isThemeIssue(it) ? "/themes/" : "/catalog/") + it.id;
const weekPath = w => "/themes/week-" + (typeof w === "string" ? w : w.week);

let view = "catalog", weekIdx = 0, singleId = null, singleFrom = "/catalog";
function applyView(push) {
  if (view === "themes") return applyThemes(push);
  if (view === "single") return applySingle(push);
  paintKindLabels("catalog");
  const list = ISSUES.filter(it => !isThemeIssue(it) &&
    (kind === "all" || it.kind === kind || (kind === "request" && it.kind === "extra")));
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
  alignNav();
  markNavActive();
  clampNav();
  paintPagerTone();
  const first = document.querySelector(".issue:not([hidden])");
  document.querySelectorAll(".issue").forEach(el => el.classList.toggle("first-shown", el === first));
  document.querySelector(".row2").hidden = false;
  document.querySelectorAll(".week-head").forEach(h => { h.hidden = true; });
  document.getElementById("back-link").hidden = true;
  document.body.classList.remove("obi", "single");
  resetSingleBg();
  setNavPressed("catalog");
  fixNpTop();
  if (push) history.pushState(null, "", page > 1 ? "/page/" + page : "/catalog");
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
/* ナビの上端の線＝最初のパネル上端に合わせ、スクロールで184pxまで上がって止まる。
   ヘッダ高さが変わってもラインがずれないよう実測で追随させる（2026-12-14 本人指摘）。
   ジャンプ時は対象パネルの上端を184pxの線に合わせる */
const NAV_TOP = 184;
let navLineTop = NAV_TOP;
function alignNav() {
  if (!issueNav || !issueNav.offsetHeight) return;
  const panel = document.querySelector(".issue:not([hidden]) .panel");
  if (!panel) return;
  const docTop = panel.getBoundingClientRect().top + window.scrollY;
  navLineTop = Math.max(NAV_TOP, Math.min(docTop, docTop - window.scrollY));
  issueNav.style.top = (navLineTop - 4) + "px"; /* コンテナのpadding 4px分 */
  issueNav.style.maxHeight = `calc(100vh - ${navLineTop + 24}px)`;
}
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
  const over = (navLineTop - 4 + issueNav.offsetHeight) - last.querySelector(".panel").getBoundingClientRect().bottom;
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
document.getElementById("filters").addEventListener("click", e => {
  const c = e.target.closest(".chip"); if (!c) return;
  kind = c.dataset.kind; page = 1;
  document.querySelectorAll("#filters .chip").forEach(x => x.setAttribute("aria-pressed", x === c));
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
let paintNavTone = () => {};
function renderIssueNav() {
  if (!issueNav) return;
  issueNav.innerHTML = "";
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
}
if (issueNav) {
  let navTick = false;
  addEventListener("scroll", () => {
    if (navTick) return; navTick = true;
    requestAnimationFrame(() => { alignNav(); markNavActive(); paintNavTone(); clampNav(); navTick = false; });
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
  paintNavTone = function() {
    const L = navLuminance();
    if (L === null) return;
    const light = issueNav.classList.contains("on-light");
    issueNav.classList.toggle("on-light", light ? L > 0.44 : L > 0.56);
  };
  addEventListener("resize", () => { alignNav(); paintNavTone(); clampNav(); });
  addEventListener("load", () => { alignNav(); paintNavTone(); });
  setTimeout(() => { alignNav(); paintNavTone(); }, 1500);
  /* 再生中バーの挿入や画像読み込みでパネル上端が動く間もラインをそろえる */
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => alignNav());
    ro.observe(feed);
    ro.observe(document.body);
    ro.observe(document.querySelector("header"));
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => alignNav());
}

/* ---------- Themes / 単独ビュー / ルーティング（2026-12-14 本人決定） ----------
   Themes：テーマ週（data/weeks.js）だけ。テーマは左右矢印で前後の週へ。
   帯はトレーシングペーパー（半透明の生成り面、テクスチャなし、下ボーダーなし）。
   番外編は inThemes:true のものだけ Themes に入る。
   URL：/themes、/themes/week-<月曜>（週ページ）、/themes/<号id>（Themes号の単独）、
   /catalog、/catalog/<号id>（Catalog号の単独）、/page/N。
   ルート / の既定は data/site.js の defaultView。URL はスクロールでは切り替えない
   （途中までスクロールしてリロードすると表示が崩れるため。2026-12-14 本人指摘）。 */
function setNavPressed(v) {
  document.querySelectorAll(".bar .chip[data-view]").forEach(c =>
    c.setAttribute("aria-pressed", String(c.dataset.view === v)));
}
/* 再生中バーは sticky で top = ヘッダ高さ。row2 を隠すとヘッダが縮むため追随させる */
function fixNpTop() {
  const np = document.getElementById("np-bar");
  const hdr = document.querySelector("header");
  if (np && hdr) np.style.top = hdr.offsetHeight + "px";
}

/* 週見出し（帯）を各週の最初の号の前に置く */
const obiRo = typeof ResizeObserver === "function" ? new ResizeObserver(sizeObiBg) : null;
function renderWeekHeads() {
  if (obiRo) obiRo.disconnect();
  for (const [wi, w] of WEEKS.entries()) {
    const items = weekItems(w);
    const first = items.length ? feed.querySelector(`.issue[data-id="${CSS.escape(items[0].id)}"]`) : null;
    const fri = new Date(w.week + "T00:00:00Z"); fri.setUTCDate(fri.getUTCDate() + 4);
    const fmt = ds => ds.replaceAll("-", ".");
    /* ピルは平日5枠を常時表示し、未発行はグレーアウト（2026-12-14 本人指示）。
       番外編（inThemes）はあるときだけピルが出現する */
    const slots = [["intro", 0], ["dig", 1], ["noise", 2], ["deepdive", 3], ["wrapup", 4]]
      .map(([kind, off]) => {
        const d = new Date(w.week + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + off);
        const date = d.toISOString().slice(0, 10);
        return { date, kind, it: items.find(x => x.date === date && x.kind === kind) || null };
      });
    const extras = items.filter(it => isExtraKind(it))
      .map(it => ({ date: it.date, kind: it.kind, it }));
    const pills = [...slots, ...extras]
      .sort((a, b) => a.date.localeCompare(b.date) || (a.it && isExtraKind(a.it) ? 1 : 0) - (b.it && isExtraKind(b.it) ? 1 : 0))
      .map(({ date, kind, it }) => {
        const label = `${dowOf(date)}・${KIND[kind] || kind}`;
        return it
          ? `<a href="/themes/${esc(it.id)}" data-target="${esc(it.id)}" aria-label="${fmt(it.date)} ${esc(label)}「${esc(it.title)}」へ">${esc(label)}</a>`
          : `<span class="wk-pill-pending" aria-disabled="true" aria-label="${fmt(date)} ${esc(label)}（未発行）">${esc(label)}</span>`;
      }).join("");
    const head = document.createElement("section");
    head.className = "week-head";
    head.dataset.week = w.week;
    head.hidden = true;
    const bgImg = items[0] && items[0].bg
      ? `<div class="wk-bg" aria-hidden="true"><img${items[0].bgSharp ? ' class="sharp"' : ""} src="${esc(innerHeight > innerWidth ? items[0].bg.tall : items[0].bg.wide)}" alt=""></div>`
      : "";
    head.innerHTML = `${bgImg}
      <button class="wk-arrow wk-prev" type="button" aria-label="前の週へ" ${wi >= WEEKS.length - 1 ? "disabled" : ""}>‹</button>
      <div class="wk-main">
        <div class="wk-range">${fmt(w.week)} — ${fmt(fri.toISOString().slice(0, 10)).slice(5)}</div>
        <div class="wk-theme"><a class="wk-theme-link" href="${weekPath(w)}">${esc(w.theme)}</a></div>
        <div class="wk-kinds">${pills}</div>
        <div class="wk-pos">${WEEKS.length - wi} / ${WEEKS.length} 週</div>
      </div>
      <button class="wk-arrow wk-next" type="button" aria-label="次の週へ" ${wi <= 0 ? "disabled" : ""}>›</button>`;
    if (first) feed.insertBefore(head, first); else feed.prepend(head);
  }
  if (obiRo) {
    document.querySelectorAll(".week-head, .issue").forEach(el => obiRo.observe(el));
  }
}
/* 帯の背景は見出しと最初の号を通して一枚（高さを見出し＋最初の号ぶんに伸ばす） */
function sizeObiBg() {
  const head = document.querySelector(".week-head:not([hidden])");
  const first = document.querySelector(".issue:not([hidden])");
  const bg = head && head.querySelector(".wk-bg");
  if (head && first && bg) bg.style.height = (240 + head.offsetHeight + first.offsetHeight) + "px";
}
addEventListener("load", sizeObiBg);
addEventListener("resize", sizeObiBg);

/* 単独ビューの戻るリンク */
const backLink = document.createElement("a");
backLink.id = "back-link";
backLink.className = "back-link pg-btn"; /* ページャーと同じピル（2026-12-14 本人指示） */
backLink.hidden = true;
feed.before(backLink);
/* 単独ページのフッターはほかのページと同じ黒地（2026-12-14 本人要望）。
   号の背景はフッターまで伸ばさない */
function sizeSingleBg() { resetSingleBg(); }
function resetSingleBg() {
  document.querySelectorAll(".issue .bg").forEach(bg => { bg.style.bottom = ""; });
}

function showOnly(ids, navIds) {
  const set = new Set(ids);
  document.querySelectorAll(".issue").forEach(el => {
    el.hidden = !set.has(el.dataset.id);
    el.classList.remove("first-shown");
    if (el.hidden && typeof hideDisc === "function") hideDisc(el.querySelector(".sleeve"));
  });
  document.getElementById("pager").hidden = true;
  document.getElementById("empty").classList.toggle("show", ids.length === 0);
  const navSet = new Set(navIds || []);
  document.querySelectorAll("#issue-nav a").forEach(a => { a.hidden = !navSet.has(a.dataset.id); });
}
function applyThemes(push) {
  paintKindLabels("themes");
  weekIdx = Math.max(0, Math.min(WEEKS.length - 1, weekIdx));
  const w = WEEKS[weekIdx];
  document.querySelector(".row2").hidden = true;
  backLink.hidden = true;
  document.body.classList.add("obi");
  document.body.classList.remove("single");
  resetSingleBg();
  setNavPressed("themes");
  if (!w) { showOnly([]); fixNpTop(); return; }
  showOnly(weekItems(w).map(it => it.id), weekItems(w).map(it => it.id)); /* Themesにも左ナビ（2026-12-14 本人指示） */
  document.getElementById("empty").classList.remove("show");
  document.querySelectorAll(".week-head").forEach(h => { h.hidden = h.dataset.week !== w.week; });
  sizeObiBg();
  alignNav();
  clampNav();
  fixNpTop();
  if (push) history.pushState(null, "", weekPath(w));
}
function applySingle(push) {
  document.querySelector(".row2").hidden = true;
  document.querySelectorAll(".week-head").forEach(h => { h.hidden = true; });
  document.body.classList.remove("obi");
  document.body.classList.add("single");
  const it = issueOf(singleId);
  const themeIssue = !!(it && isThemeIssue(it));
  setNavPressed(themeIssue ? "themes" : "catalog");
  showOnly(singleId ? [singleId] : []);
  /* 単独ビューでも背景をヘッダと戻るリンクの後ろまで回り込ませる（2026-12-14 本人指摘） */
  document.querySelector(".issue:not([hidden])")?.classList.add("first-shown");
  const fromThemes = themeIssue || singleFrom.startsWith("/themes");
  paintKindLabels(fromThemes ? "themes" : "catalog");
  if (themeIssue && !singleFrom.startsWith("/themes/week-")) singleFrom = weekPath(mondayOf(it.date));
  backLink.href = singleFrom;
  backLink.textContent = fromThemes ? "‹ Themes に戻る" : "‹ Catalog に戻る";
  backLink.hidden = false;
  sizeSingleBg();
  fixNpTop();
  if (push && it) history.pushState(null, "", issuePath(it));
}

/* URL から表示を決める */
function routeFromURL() {
  const p = location.pathname.replace(/\/$/, "") || "/";
  let m;
  if (p === "/themes") {
    view = "themes"; weekIdx = 0;
  } else if ((m = /^\/themes\/week-(\d{4}-\d{2}-\d{2})$/.exec(p))) {
    view = "themes";
    const i = WEEKS.findIndex(w => w.week === m[1]);
    weekIdx = i >= 0 ? i : 0;
  } else if ((m = /^\/(themes|catalog)\/(.+)$/.exec(p))) {
    const id = decodeURIComponent(m[2]);
    const it = issueOf(id);
    if (it) {
      view = "single"; singleId = id;
      singleFrom = isThemeIssue(it) ? weekPath(mondayOf(it.date)) : "/catalog";
      /* 旧URL・逆側URLは canonical へ寄せる（サーバー側リダイレクトの保険） */
      if (p !== issuePath(it)) history.replaceState(null, "", issuePath(it));
    } else { view = m[1] === "themes" ? "themes" : "catalog"; weekIdx = 0; }
  } else if (p === "/catalog" || /^\/page\/\d+$/.test(p)) {
    view = "catalog"; page = pageFromURL();
  } else if (location.hash.length > 1 && issueOf(decodeURIComponent(location.hash.slice(1)))) {
    view = "single"; singleId = decodeURIComponent(location.hash.slice(1));
    const it = issueOf(singleId);
    singleFrom = isThemeIssue(it) ? weekPath(mondayOf(it.date)) : "/catalog";
  } else {
    view = SITE.defaultView === "catalog" ? "catalog" : "themes";
    weekIdx = 0; page = pageFromURL();
  }
  applyView(false);
  window.scrollTo({ top: 0, behavior: "auto" });
}
addEventListener("popstate", routeFromURL);

/* ナビ・タイトル・戻るリンク・帯の操作 */
document.querySelectorAll(".bar .chip[data-view]").forEach(c =>
  c.addEventListener("click", e => {
    e.preventDefault();
    view = c.dataset.view;
    if (view === "themes") weekIdx = 0; else { kind = "all"; page = 1;
      document.querySelectorAll("#filters .chip").forEach(x =>
        x.setAttribute("aria-pressed", String(x.dataset.kind === "all"))); }
    applyView(true);
    window.scrollTo({ top: 0, behavior: "auto" });
  }));
feed.addEventListener("click", e => {
  const themeLink = e.target.closest("a.wk-theme-link");
  if (themeLink) {
    e.preventDefault();
    const head = themeLink.closest(".week-head");
    const i = head ? WEEKS.findIndex(w => w.week === head.dataset.week) : -1;
    if (i >= 0) weekIdx = i;
    applyThemes(location.pathname !== themeLink.getAttribute("href"));
    window.scrollTo({ top: 0, behavior: "auto" });
    return;
  }
  const pill = e.target.closest(".wk-kinds a[data-target]");
  if (pill) {
    e.preventDefault();
    const el = document.querySelector(`.issue[data-id="${CSS.escape(pill.dataset.target)}"]`);
    if (el) scrollToIssue(el, true);
    return;
  }
  const prev = e.target.closest(".wk-prev"), next = e.target.closest(".wk-next");
  if (prev || next) {
    weekIdx += prev ? 1 : -1;
    applyThemes(true);
    window.scrollTo({ top: 0, behavior: "auto" });
    return;
  }
  const link = e.target.closest("a.issue-link");
  if (link && view !== "single") {
    e.preventDefault();
    singleFrom = view === "themes" && WEEKS[weekIdx] ? weekPath(WEEKS[weekIdx]) : "/catalog";
    singleId = decodeURIComponent(link.getAttribute("href").replace(/^\/(themes|catalog)\//, ""));
    view = "single";
    applySingle(true);
    window.scrollTo({ top: 0, behavior: "auto" });
  }
});
backLink.addEventListener("click", e => {
  e.preventDefault();
  if (singleFrom.startsWith("/themes")) {
    view = "themes";
    const wk = singleFrom.replace("/themes/week-", "");
    const i = WEEKS.findIndex(w => w.week === wk);
    weekIdx = i >= 0 ? i : 0;
    applyThemes(true);
  } else {
    view = "catalog"; page = 1; applyView(true);
  }
  window.scrollTo({ top: 0, behavior: "auto" });
});
addEventListener("keydown", e => {
  if (view !== "themes") return;
  if (e.key === "ArrowLeft" && weekIdx < WEEKS.length - 1) { weekIdx++; applyThemes(true); window.scrollTo({ top: 0, behavior: "auto" }); }
  if (e.key === "ArrowRight" && weekIdx > 0) { weekIdx--; applyThemes(true); window.scrollTo({ top: 0, behavior: "auto" }); }
});

function showLoadError() {
  document.getElementById("empty").classList.remove("show");
  document.getElementById("pager").hidden = true;
  backLink.hidden = true;
  document.querySelector(".row2").hidden = true;
  feed.innerHTML = `<div class="load-error glass" role="alert">
    <p>カタログデータの読み込みに失敗しました。<br>通信状況を確認してもう一度お試しください。</p>
    <button class="load-retry" type="button">再試行</button>
  </div>`;
  const btn = feed.querySelector(".load-retry");
  if (btn) {
    btn.addEventListener("click", () => {
      btn.disabled = true;
      btn.textContent = "読み込み中…";
      bootstrapContent(true);
    });
  }
}

async function fetchJsonStrict(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url);
  return r.json();
}

async function bootstrapContent(forceReload) {
  try {
    if (forceReload) window.ojimpoManifestPromise = fetchManifest();
    const manifest = await window.ojimpoManifestPromise;
    if (!manifest || typeof manifest.issues !== "string" || typeof manifest.weeks !== "string") {
      throw new Error("manifest missing issues/weeks");
    }
    const [rawIssues, rawWeeks, heardDoc] = await Promise.all([
      fetchJsonStrict(manifest.issues),
      fetchJsonStrict(manifest.weeks),
      typeof manifest.heard === "string" && manifest.heard
        ? fetch(manifest.heard).then(r => (r.ok ? r.json() : null)).catch(() => null)
        : Promise.resolve(null),
    ]);
    if (!Array.isArray(rawIssues) || !Array.isArray(rawWeeks)) {
      throw new Error("invalid content json");
    }
    ISSUES = normalizeIssues(rawIssues);
    WEEKS = rawWeeks.slice().sort((a, b) => b.week.localeCompare(a.week));
    if (heardDoc) applyHeardData(heardDoc);
    renderIssues();
    renderIssueNav();
    renderWeekHeads();
    document.querySelectorAll(".issue").forEach(paintHeard);
    if (typeof window.ojimpoBindSleeves === "function") window.ojimpoBindSleeves();
    routeFromURL();
    paintNavTone();
    paintPagerTone();
    pollHeardLive();
    if (_resolveOjimpoReady) { _resolveOjimpoReady(); _resolveOjimpoReady = null; }
  } catch (e) {
    console.error("ojimpo: content load failed", e);
    showLoadError();
  }
}

bootstrapContent(false);
