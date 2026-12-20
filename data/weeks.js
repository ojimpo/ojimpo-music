/* 週テーマの正本（2026-12-14 本人決定で週テーマ制を開始）。
 * week  : その週の月曜 "YYYY-MM-DD"。号は date から週を導出する
 * theme : テーマ名（全文表示、省略しない）
 * Themes 画面に出るのはここに載っている週だけ。旧構成の過去号は Catalog のみ。
 * テーマ週の号は Catalog 一覧には出さない（重複回避。単独URLは /themes/<号id>、
 * 週ページは /themes/week-<月曜>）。
 * 番外編・リクエスト（kind:"extra" / "request"）は、テーマと関係あるものだけ号データに inThemes:true を
 * 付けると Themes にも入る。付けなければ Catalog のみ（散歩用など）。 */
window.OJIMPO_WEEKS = [
  { week: "2026-12-21", theme: "ビートが景色を作る週" },
  { week: "2026-12-14", theme: "海外を、好きなものを足がかりに掘る週" }
];
