/* サイト全体の設定。号（配信）のデータは data/issues.js */
window.OJIMPO_SITE = {
  // 種別。key は issues.js の kind、label は表示名。並び順がそのままフィルタの並び順
  // ルート / の既定表示。"themes" か "catalog"。あとから変えられるようここ一箇所で切り替える（2026-12-14 本人決定）
  defaultView: "themes",

  kinds: [
    // 週テーマ制（2026-12-14〜）：月オープン・火ディグ・水ノイズ・木ダイブ・金クローズ。
    // filter:false は Catalog の種別フィルタに出さない（Themes 側で見るため）
    { key: "intro",     label: "オープン", filter: false },
    { key: "dig",       label: "ディグ",   filter: false },
    { key: "noise",     label: "ノイズ",   filter: false },
    { key: "deepdive",  label: "ダイブ",   filter: false },
    { key: "wrapup",    label: "クローズ",   filter: false },
    { key: "listening", label: "聴く" },
    { key: "deepen",    label: "深掘り" },
    { key: "news",      label: "ニュース" },
    { key: "throwback", label: "聴き返し" },
    { key: "feature",   label: "特集" },
    { key: "request",   label: "リクエスト" },
    // extra は表示文脈で呼び分ける（2026-12-18 本人決定）：Catalog では「リクエスト」に統一し、
    // Themes では「番外編」のまま。label は Themes 側の表記。Catalog のフィルタチップは
    // リクエスト1つに統合する（extra/request 両方に一致させるのは js/app.js）ため filter:false
    { key: "extra",     label: "番外編", filter: false }
  ],

  // Guest Selector の送信先（公開受け口。投稿は未信頼データとして保存のみで、
  // 本人が確認・承認するまで採用されない。null にするとダミーに戻る）。
  // URL を入れると JSON（{ rec, name, context }）を POST する。成功は 2xx。
  // context は書いた時に見えていた号（atOpen／atSubmit。形は js/guest.js の gsVisibleIssue）。
  guestEndpoint: "/api/guest",

  // 本人フィードバックの受け口（Cloudflare Access の内側）。js/owner.js が使う
  feedbackEndpoint: "/api/feedback"
};
