/* ============================================================
   Record（週の聴取記録、2026-12-27 本人決定）
   /record に週の記録が新しい週から上下に連なる。
   1週分: 記録プレイリスト12曲（号ページのスリーブ＋曲リスト形式）、
   記事（切り口は週ごとにデータから生成）、アーカイブ折りたたみ
   （標準で閉じる。「アーカイブ」見出し1回、各セクション明朝タイトル
   ＋シェブロン、行に46pxアートワーク）。
   データは /api/manifest 経由の content/record.json
   （scripts/record_week.py が生成。playlistUrl は null 可で
   「プレイリストは未発行」表示、後からURLを差し込める）。
   一曲指名は候補表示で断定しない。
   ============================================================ */
(() => {
  const feed = document.getElementById("feed");
  const ORNAMENT = "assets/art/vinyl.png";
  const DOW = ["日", "月", "火", "水", "木", "金", "土"];
  const dowOf = ds => DOW[new Date(ds + "T00:00:00Z").getUTCDay()];
  const md = ds => ds.slice(5).replace("-", ".");

  // 記事本文: **太字** だけを安全に変換する
  const rich = text => esc(text).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");

  function trackLi(k, title, artist, meta, url) {
    const inner = `<span class="t"><b class="titleline">${esc(title)}</b><small>${esc(artist)}</small><span class="tmeta">${esc(meta)}</span></span>`;
    const link = url
      ? `<a class="tl" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${esc(title)} / ${esc(artist)} を開く">${inner}</a>`
      : `<a class="tl">${inner}</a>`;
    return `<li><span class="lrail"><span class="tk" aria-hidden="true"><span class="num">${k}</span></span></span>${link}</li>`;
  }
  const metaOf = t =>
    `${t.plays}回 / ${t.days}日` + (t.loved ? "・保存済み" : "") + (t.tag ? `・${t.tag}` : "");

  function artImg(url, ornament) {
    return url
      ? `<img class="lr-art" src="${esc(url)}" alt="" loading="lazy" decoding="async">`
      : `<span class="lr-art lr-art-none"><img src="${esc(ornament || ORNAMENT)}" alt=""></span>`;
  }
  const rows = (items, ornament) => items.map(([a, b, c, art]) =>
    `<div class="lr-row">${artImg(art, ornament)}<span class="lr-main"><b>${esc(a)}</b><small>${esc(b)}</small></span><span class="lr-num">${esc(c)}</span></div>`
  ).join("");

  function designationFig(w, caption) {
    const des = (w.designationTop || []).slice(0, 6);
    if (!des.length) return "";
    const max = Math.max(...des.map(e => e.count));
    const bars = des.map(e =>
      `<div class="lr-run"><span class="lr-when">${e.count}回</span><span class="lr-track"><span class="lr-bar" style="width:${Math.max(8, 100 * e.count / max).toFixed(0)}%"></span></span><span class="lr-label"><b>${esc(e.track)}</b>　${esc(e.artist)}</span></div>`
    ).join("");
    return `<figure class="lr-fig"><figcaption>${rich(caption)}</figcaption>${bars}</figure>`;
  }

  function dailyFig(w, caption) {
    const entries = Object.entries(w.daily || {});
    if (!entries.length) return "";
    const max = Math.max(...entries.map(([, v]) => v), 1);
    const cols = entries.map(([ds, v], i) =>
      `<div class="lr-day${i >= 5 ? " off" : ""}"><b>${v}</b><div class="lr-col" style="height:${Math.max(3, 72 * v / max).toFixed(0)}px"></div><span>${md(ds)} ${dowOf(ds)}</span></div>`
    ).join("");
    return `<figure class="lr-fig"><figcaption>${rich(caption)}</figcaption><div class="lr-days">${cols}</div></figure>`;
  }

  function archiveHtml(w) {
    const s = w.summary, arc = w.archive, orn = w.ornament;
    const summary = `<div class="lr-summary">
        <div><b>${s.plays}</b><span>総再生数（前週${s.prev_plays}）</span></div>
        <div><b>${s.artists}</b><span>聴いたアーティスト</span></div>
        <div><b>${s.new_artists}</b><span>新規アーティスト</span></div>
        <div><b>${s.album_runs}</b><span>アルバム通し聴き</span></div>
      </div>`;
    const sections = [
      ["よく聴いた曲",
        `<ol class="tracks">${arc.top_tracks.map((t, i) =>
          trackLi(i + 1, t.track, t.artist, metaOf(t), null)).join("")}</ol>`],
      ["よく聴いたアーティスト", rows(arc.top_artists.map(a =>
        [a.artist, `代表曲 ${a.top_track}`,
         `${a.plays}回（${a.delta > 0 ? "+" : ""}${a.delta}）`, a.artwork]), orn)],
      ["通して聴いたアルバム", rows(arc.albums_through.map(a =>
        [`『${a.album}』`, a.artist,
         `${a.runs}回通し・${a.plays}再生・${a.distinct_tracks}曲`, a.artwork]), orn)],
      ["新しく出会った名前", rows(arc.new_artists.slice(0, 6).map(e =>
        [e.artist, e.top_track, `${e.plays}回`, e.artwork]), orn)],
      ["戻ってきた名前", rows(arc.returns.slice(0, 6).map(e =>
        [e.artist, e.top_track, `${e.plays}回・${e.gap_days}日ぶり`, e.artwork]), orn)],
    ];
    const folds = sections.map(([t, body]) =>
      `<details class="lr-fold"><summary><span class="tt"><span class="cnd">${esc(t)}</span></span><svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></summary><div class="lr-fold-in">${body}</div></details>`
    ).join("");
    return `<div class="lr-archive"><h4><span class="cnd">アーカイブ</span></h4>${summary}${folds}</div>`;
  }

  function weekHtml(w, idx, weeks) {
    const [y, m, d] = w.date.split("-");
    const orn = w.ornament || ORNAMENT;
    const bg = w.bg || {};
    const playlist = w.playlist.map((p, i) =>
      trackLi(i + 1, p.title, p.artist, metaOf(p), p.url)).join("");
    const jacketInner = `<div class="band"><div class="j-title" style="font-size:9.2cqw">${esc(w.title)}</div><div class="j-foot"><span class="j-kind">日・記録</span><span class="j-date">${m}.${d}</span></div></div><div class="art lr-jacket-art"><img src="${esc(orn)}" alt=""></div>`;
    const jacket = w.playlistUrl
      ? `<a class="jacket cv" href="${esc(w.playlistUrl)}" target="_blank" rel="noopener" aria-label="${esc(w.title)} の記録プレイリストを Spotify で開く">${jacketInner}</a>`
      : `<div class="jacket cv" role="img" aria-label="記録プレイリストのジャケット代替">${jacketInner}</div>`;
    const action = w.playlistUrl
      ? `<a class="open" href="${esc(w.playlistUrl)}" target="_blank" rel="noopener"><span>プレイリストを開く</span></a>`
      : `<span class="open lr-open-off" aria-disabled="true"><span>プレイリストは未発行</span></span>`;
    const blocks = (w.article.blocks || []).map(b => {
      if (b.type === "figure" && b.kind === "designation") return designationFig(w, b.caption || "");
      if (b.type === "figure" && b.kind === "daily") return dailyFig(w, b.caption || "");
      return `<p>${rich(b.text || "")}</p>`;
    }).join("");
    const older = weeks[idx + 1], newer = weeks[idx - 1];
    const weeknav = `<nav class="lr-weeknav" aria-label="週の移動">
      ${older ? `<a href="#record-${esc(older.week)}">← 前週<small>${md(older.week)} – ${md(older.date)}</small></a>` : `<span class="off">← 前週<small>未発行</small></span>`}
      <a href="/record">記録一覧</a>
      ${newer ? `<a class="next" href="#record-${esc(newer.week)}">次週 →<small>${md(newer.week)} – ${md(newer.date)}</small></a>` : `<span class="next off">次週 →<small>未発行</small></span>`}
    </nav>`;
    return `<article class="issue${idx === 0 ? " first-shown" : ""}" id="record-${esc(w.week)}" style="--accent:#c9a86a">
  <div class="bg" aria-hidden="true"><picture>
    <source media="(orientation: portrait)" srcset="${esc(bg.tall || bg.wide || "")}">
    <img src="${esc(bg.wide || bg.tall || "")}" alt="" loading="${idx ? "lazy" : "eager"}"></picture></div>
  <div class="panel glass">
    <div class="head">
      <div class="meta">
        <div class="row d"><span class="date">${y}.${m}.${d}</span></div>
        <div class="row k"><span class="kind">日・記録</span></div>
      </div>
      <h2><span class="cnd">${esc(w.title)}</span></h2>
      <img class="art-v" src="${esc(orn)}" alt="">
      <p class="lead">${esc(w.lead)}</p>
    </div>
    <div class="inner">
      <div class="sleeve">${jacket}</div>
      <div class="info">
        <span class="state"><span class="lbl">記録プレイリスト</span><span class="tot">${w.playlist.length}曲・この週を代表する曲</span></span>
        <div class="actions">${action}</div>
        <ol class="tracks">${playlist}</ol>
      </div>
    </div>
    <section class="more is-open" aria-label="記事">
      <div class="more-body"><div class="more-in"><div class="essay">
      ${blocks}
      </div>${archiveHtml(w)}
      <div class="essay"><div class="essay-end" aria-hidden="true"><img src="${esc(orn)}" alt=""></div></div>
      </div></div>
    </section>${weeknav}
  </div>
</article>`;
  }

  async function load() {
    let url = "/content/record.json";
    try {
      const m = await fetch("/api/manifest", { cache: "no-store" })
        .then(r => (r.ok ? r.json() : null)).catch(() => null);
      if (m && typeof m.record === "string") url = m.record;
    } catch (e) { /* manifest が取れなければ素のパスで読む */ }
    const doc = await fetch(url).then(r => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
    const weeks = (doc.weeks || []).slice()
      .sort((a, b) => b.week.localeCompare(a.week));
    feed.innerHTML = weeks.map((w, i) => weekHtml(w, i, weeks)).join("");
    if (location.hash.length > 1) {
      const el = document.getElementById(location.hash.slice(1));
      if (el) el.scrollIntoView();
    }
  }

  load().catch(e => {
    console.error("ojimpo record: load failed", e);
    feed.innerHTML = `<div class="load-error glass" role="alert">
      <p>Record データの読み込みに失敗しました。<br>通信状況を確認してもう一度お試しください。</p>
      <button class="load-retry" type="button">再試行</button></div>`;
    const btn = feed.querySelector(".load-retry");
    if (btn) btn.addEventListener("click", () => load().catch(() => {}));
  });
})();
