# 原因究明依頼：カタログの解説本文フォントが Zen Kaku Gothic New にならない（v2・2026-12-05 午後）

このファイルは、ユーザーが自分の Claude Code セッションに渡すための調査依頼書。v1（同日朝）の内容は症状の理解が誤っていたため、この v2 で全面差し替え。

## 事象（ユーザー本人の訂正済みの症状）
- サイト https://music.ojimpo.com/（このリポジトリを NAS の nginx コンテナで配信）の解説本文（`.essay`）が、**Zen Kaku Gothic New で描画されるべきところ Zen Kaku Gothic Antique で描画される**。明朝化ではない（朝の調査はこの点を取り違えていた）。
- ユーザーは 2026-12-05 午後の時点でも「どうしても直らない」と申告している。**どの端末・ブラウザで再現しているかは未確認**（今日のユーザーの確認は主に iPhone。Mac の実プロファイルでも直っていない可能性あり）。まず再現環境の特定から始めること。

## 現在の実装（事実）
- CSS 変数：`--body: "Zen Kaku Gothic New", "Zen Kaku Gothic Antique", system-ui, sans-serif;`（style.css 2961行目）、`.essay { font-family: var(--body); }`。`.essay` に font-family を当てる規則は他にない。JS の上書きもない。
- Zen Kaku Gothic New は **自己ホスト**：Fontsource の静的サブセット（400/500/700、unicode-range 分割、@font-face 363件が style.css 冒頭にあり、実ファイルは assets/fonts/zennew/ に 363個）。2026-12-05 07:53 に Google Fonts 配信から切り替えた。
- Google Fonts の link は Antique と Zen Old Mincho のみ（index.html 9行目）。New は含まれない。
- `.essay p { transform: scaleY(.95); }` があるが、フォント選択とは無関係のはず。
- 配信側の確認済み事項：本番の CSS は zennew 参照を含み、サブセット woff2 は 200 で返る（NAS 上の curl で確認）。

## 朝の測定結果と、その限界（重要）
- ザックがユーザーの Mac の GUI セッションで **新規の使い捨て Chrome プロファイル**をリモートデバッグで起動し、本番 URL で CDP `CSS.getPlatformFontsForNode` を取ったところ、`.essay p` は **Zen Kaku Gothic New（isCustomFont=true）** と出た。document.fonts でも New 400 のサブセット 46件が読み込み済みだった。
- つまり「新規プロファイルの Mac Chrome」では自己ホスト版は効いている。効いていないのは **ユーザーの実環境**（実プロファイルの Mac Chrome か、iPhone Safari か、両方か）であり、そこは未測定。
- Mac へは `~/workspace/keiba-bridge/nas-ssh.sh kouki@100.71.255.6` で SSH 可。ただし SSH からの headless Chrome はフォント環境が GUI と異なり再現にならない（実測済み）。GUI セッション側の Chrome で測ること。
- ユーザーの Mac に Zen Kaku 系のローカルインストールは無い（確認済み）。

## 疑わしい方向（仮説。実測で潰すこと）
1. iPhone Safari の unicode-range サブセット適用の癖：自己ホストのサブセットが iOS でだけ当たらず、次点の Antique（Google Fonts、iOS でも読める）に落ちている。
2. 実プロファイル側のキャッシュ／古い CSS・フォントファイルの残留（`?v=` は css/js のみ。フォントファイル自体の URL は不変）。
3. @font-face の書き方（weight/style/unicode-range の対応付け）の不備で、特定環境でのみマッチしない。
4. フォントファイルの配信 MIME・圧縮まわり（同一オリジンなので CORS は無いはずだが、iOS の要求する形式差はありうる）。

## やってほしいこと
1. 再現環境を特定する（ユーザーに「iPhone か Mac か両方か」を確認してからでもよい）。
2. 再現環境で、解説本文のテキストに **実際に使われているフォント名** を実測で特定する（Mac なら実プロファイルの Chrome ＋ CDP、iPhone なら Mac の Web Inspector 等）。推測で報告書を書かない。
3. 原因を特定し、根拠とともに `FONT-REPORT.md` に書く。直し方が配信側（このリポジトリ）で完結するなら修正までやってよいが、**本番デプロイ（NAS への同期）はユーザーの確認後に行う**こと。
4. 検証は「直した環境で実測して New になったこと」まで含める。document.fonts.check の true だけで済ませない。

## 制約
- サイトのデザイン・内容は変更しない。フォント配信まわりの調査と修正のみ。
- ユーザーの使用中の Chrome プロファイルや端末設定を勝手に変更しない（読み取りと、別プロファイルでの実験は可）。
- 秘密情報は扱わない。
