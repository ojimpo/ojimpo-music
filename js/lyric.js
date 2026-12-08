/* フッター歌詞：data/lyrics.js からランダムに1件出す（Cosense の専用ページが正本） */
(() => {
  const list = window.OJIMPO_LYRICS || [];
  if (!list.length) return;
  const el = document.getElementById("foot-lyric");
  if (!el) return;
  const pick = list[Math.floor(Math.random() * list.length)];
  el.querySelector(".fl-text").textContent = pick.text;
  el.querySelector(".fl-src").textContent = pick.source;
  el.hidden = false;
})();
