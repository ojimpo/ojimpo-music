/* サイト全体の設定。号（配信）のデータは data/issues.js */
window.OJIMPO_SITE = {
  // 種別。key は issues.js の kind、label は表示名。並び順がそのままフィルタの並び順
  kinds: [
    { key: "listening", label: "聞く" },
    { key: "deepen",    label: "深掘り" },
    { key: "news",      label: "ニュース" },
    { key: "throwback", label: "聴き返し" },
    { key: "feature",   label: "特集" },
    { key: "request",   label: "番外編" }
  ],

  // Guest Selector の送信先。null のあいだはダミー（送信せず受付表示だけ出す）。
  // URL を入れると JSON（{ rec, name, context }）を POST する。成功は 2xx。
  // context は書いた時に見えていた号（atOpen／atSubmit。形は js/guest.js の gsVisibleIssue）。
  guestEndpoint: null,

  // 本人フィードバックの受け口（Cloudflare Access の内側）。js/owner.js が使う
  feedbackEndpoint: "/api/feedback"
};
