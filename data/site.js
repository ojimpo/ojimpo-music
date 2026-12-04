/* サイト全体の設定。号（配信）のデータは data/issues.js */
window.OJIMPO_SITE = {
  // 種別。key は issues.js の kind、label は表示名。並び順がそのままフィルタの並び順
  kinds: [
    { key: "listening", label: "聞く" },
    { key: "news",      label: "ニュース" },
    { key: "review",    label: "振り返り" },
    { key: "feature",   label: "特集" },
    { key: "request",   label: "番外編" }
  ],

  // 聴取記録の保存キー（localStorage。端末ごと）
  storageKey: "ojimpo-music-heard",

  // Guest Selector の送信先。null のあいだはダミー（送信せず受付表示だけ出す）。
  // URL を入れると JSON（{ rec, name, context }）を POST する。成功は 2xx。
  // context は書いた時に見えていた号（atOpen／atSubmit。形は js/guest.js の gsVisibleIssue）。
  guestEndpoint: null,

  // サンプル用の聴取済み初期値 { 日付: [曲の番号(0始まり), …] }。
  // 本番では空オブジェクト {} にする（保存済みの記録があればそちらが優先される）
  seedHeard: {
    "2026-12-04": [0, 1],
    "2026-12-01": [0, 1, 2, 3],
    "2026-11-30": [0, 1, 2, 3]
  }
};
