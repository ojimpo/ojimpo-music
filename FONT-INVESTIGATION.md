# 原因究明依頼：本番サイトの本文フォントがユーザーの Mac Chrome でだけ明朝に化ける

## 事象
- サイト https://music.ojimpo.com/（このリポジトリを NAS の nginx で配信）の解説本文（`.essay`）が、ユーザー（尾島航基）の Mac の Chrome でだけ明朝体（Zen Old Mincho のような字形）で描画される
- 同じページのリード文（`.more-btn .ex`、Zen Kaku Gothic Antique）は正しくゴシックで表示されている
- ユーザーのスクリーンショット（証拠）：`~/workspace/user/media_library/image/image-2109df7f.png`（通常ウィンドウ）と `~/workspace/user/media_library/image/image-444d40b7.png`（シークレットウィンドウ。キャッシュ・拡張なしでも再現）
- ザックの Linux Chromium では同じ URL・同じ CSS で正しく Zen Kaku Gothic New のゴシックで描画される（`document.fonts.check` も true）

## 既知の事実
- CSS：`--body: "Zen Kaku Gothic New", "Zen Kaku Gothic Antique", system-ui, sans-serif;`、`.essay { font-family: var(--body); }`、`.essay p { transform: scaleY(.95); }`。他に .essay へ font-family を当てる規則はない。JS の上書きもない
- 2026-12-05 07:53 の対策済み事項：Zen Kaku Gothic New を Google Fonts から外し、Fontsource の静的サブセット（400/500/700、assets/fonts/zennew/、363ファイル）で自己ホストに切替えた。index.html の Google Fonts リンクからは New を除外済み。NAS 上の curl では新 CSS（zennew 参照 363件）と woff2 の 200 を確認済み。ただしユーザーの 07:54 のスクショがこの反映より前に撮られた可能性は残る（まず現行状態の再確認から始めること）
- ユーザーの Mac には Zen Kaku 系フォントのローカルインストールは無い（~/Library/Fonts・/Library/Fonts・system_profiler で確認済み）
- Mac へは `~/workspace/keiba-bridge/nas-ssh.sh kouki@100.71.255.6` で SSH 可。ただし SSH セッションからの headless Chrome はフォント環境が GUI セッションと異なり、全フォントが明朝に潰れて再現にならない（実測済み）。GUI セッション側で動いている Chrome で検証する手段を工夫すること（例：リモートデバッグポート付きで起動した Chrome へ SSH トンネル経由で CDP 接続し、`CSS.getPlatformFontsForNode` で実際に使われたフォント名を取る）

## やってほしいこと
1. 現行の本番（自己ホスト版）がユーザーの環境相当でどう描画されるか再確認し、事象がまだ再現するか切り分ける
2. 再現するなら、実際に本文テキストに使われているフォント名を CDP 等で特定する（推測でなく実測）
3. 原因を特定し、根拠とともに報告書をこのリポジトリの `FONT-REPORT.md` に書く。配信側で直せる原因なら修正案も書く（本番への反映はザックが判断するので、デプロイはしない）
4. 標準出力で要約を返す

## 制約
- サイトのデザイン・内容は変更しない。フォント配信まわりの調査と局所的な実験のみ
- ユーザーの使用中の Chrome プロファイルや設定を勝手に変更しない（読み取りと、別プロファイルでの実験は可）
- 秘密情報は扱わない
