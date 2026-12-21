/* 号（配信）のデータ。新しい号は配列の先頭に足す（新しい順）。書き方は README.md の「新しい号を足す」を参照。
 *
 * id       : 号の識別子。省略した号は date と同一視される（後方互換）。同日に複数号があるときは
 *            date にサフィックスを付けた一意の id を明示する（例 "2026-12-10-extra"）。
 *            号の特定・感想の紐付け・再生中の照合はすべて id で行う
 *            同日に番外編・リクエスト（kind: "extra" / "request"）を複数出すときは、発行順に "<date>-extra"、
 *            "<date>-extra-2"、"<date>-extra-3"… とする（1件目には番号を付けない）。
 *            定期便と同日の番外編では、定期便は id 省略（=date）のままで、番外編だけが
 *            サフィックスを持つ。サフィックスは一意性のためだけのもので、表示には影響しない
 * date     : "YYYY-MM-DD"。表示用の配信日。同日に複数号があってよい（識別は id で行う）
 * kind     : data/site.js の kinds の key（週テーマ制：intro/dig/noise/deepdive/wrapup）
 * inThemes : 任意。番外編・リクエストを Themes にも入れる場合だけ true（テーマ関係ありの場合のみ。リクエスト便は原則 Catalog のみ）
 * title    : 見出し
 * lead     : リード文（概要）
 * art      : ジャケットに使う原画（完成形カバーが無い号は CSS で色帯と文字を組む）
 * jacket   : 完成形カバー（あれば art より優先して、そのまま表示する）
 * bg       : 背景専用画像 { wide: 横長画面用, tall: 縦長画面用 }。省略すると art で代用
 * ornament : 挿絵（線画ヴィネット）。白線の透過PNG。省略すると assets/art/vinyl.png
 * url      : Spotify のプレイリスト URL。省略すると Spotify の検索リンク
 * guest    : 任意。Guest Selector 採用曲の投稿者名（文字列）。曲名の上に「Guest Selector by 名前」バッジが出る。空文字なら名前なしで「Guest Selector」のみ
 * heard    : 任意。配信後に再生した曲番号（0始まり）の配列。表示専用。plays がある号はそちらから導出する
 * meta     : 曲行のメタ1行。LLMが曲ごとに一番伝える価値のある情報を選んで書く（材料：アルバム名・年・国・note・号の文脈）。
 *            スマホで1行に収まるよう全角換算12字以内（全角=1・半角=0.55）。材料に無い事実は書かない。無い曲は従来表示
 * plays / playDays / loved / lastPlayAt : 配信後の再生回数・再生日数・Spotify Liked・最終再生時刻(unix秒)。heard refresh が outcomes から書き込む
 * tracks   : [{ title, artist, year, country, album?, note?, url? }]。year が分からないときは null
 *            country は英語表記（Japan / USA / UK / Turkey 等）。album は収録アルバム名（レコード盤のアイコン付きで出る。『』は付けずそのまま書く。曲のアルバム名のときだけ album に入れる）、note はそれ以外の短い一言（豆知識・選曲の経緯など。和文15字程度）。どちらも省略可で、両方あれば album のあとに note が続く
 * more     : { title, intro, body: [...] }。body は段落の配列。
 *            "## " で始まる要素は小見出し、本文中の {0} {1}… は n 番目（0始まり）の曲名＋再生ボタンになる
 */
window.OJIMPO_ISSUES = [
{
 date: "2026-12-21",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-21.png",
 kind: "intro",
 title: "声の前に、景色がある",
 art: "assets/covers/art-2026-12-21.png",
 jacket: "assets/covers/jacket-2026-12-21.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-21-wide.jpg",
  tall: "assets/bg/bg-2026-12-21-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/09WcJntojyhN6TTv3g60ZH",
 lead: "今週のテーマは「ビートが景色を作る週」。7秒のドラムブレイクから808、サンプルの雪崩まで、声が乗る前に景色ができている9曲で開く。",
 tracks: [
  { title: "Amen Brother", artist: "The Winstons", album: "Color Him Father", year: 1969, country: "USA", note: "7秒のブレイク", meta: "7秒が世界を変えた", url: "https://open.spotify.com/track/32Rf95ZT8gxisQMK6xAhba", duration: 157, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797815307 },
  { title: "Funky Drummer", artist: "James Brown", year: 1970, country: "USA", note: "クライドのドラム", meta: "ドラムが主役、1970年", url: "https://open.spotify.com/track/0M1qMQORBCpkDxWngawXJp", duration: 334, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797815463 },
  { title: "Planet Rock", artist: "Afrika Bambaataa, The Soulsonic Force", album: "Planet Rock", year: 1982, country: "USA", note: "TR-808とKraftwerk", meta: "808が景色を作る", url: "https://open.spotify.com/track/4FupIlegZgvXUuK79qcoKW", duration: 320, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797815798 },
  { title: "Rockit", artist: "Herbie Hancock", album: "Future Shock", year: 1983, country: "USA", note: "スクラッチが主役", meta: "ターンテーブルが楽器", url: "https://open.spotify.com/track/2nWHzbBWBOePUvAImQv2So", duration: 328, plays: 2, playDays: 1, loved: false, lastPlayAt: 1797817146 },
  { title: "Human Behaviour", artist: "Björk", album: "Debut", year: 1993, country: "Iceland", note: "ジョビンのサンプル", meta: "動物の目で人間を見る", url: "https://open.spotify.com/track/6MYYN85MjM7TARWshRwjyW", duration: 252, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797817474 },
  { title: "Midnight In A Perfect World", artist: "DJ Shadow", album: "Endtroducing.....", year: 1996, country: "USA", note: "サンプルだけの夜", meta: "サンプルで作る真夜中", url: "https://open.spotify.com/track/1a9maLxqpx3cxjY1lTj62B", duration: 298, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797817727 },
  { title: "Great Five Lakes", artist: "Buffalo Daughter", album: "New Rock", year: 1998, country: "Japan", note: "ロックとビートの接合", meta: "五大湖、1998年", url: "https://open.spotify.com/track/11Td0ikpKUcSBM5ob5DOGr", duration: 341, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797818026 },
  { title: "Archangel", artist: "Burial", album: "Untrue", year: 2007, country: "UK", note: "切り刻んだR&Bの声", meta: "雨のロンドン、2007年", url: "https://open.spotify.com/track/2agb1CPPGWXqXnrKn6cx7u", duration: 238, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797818512 },
  { title: "Since I Left You", artist: "The Avalanches", album: "Since I Left You", year: 2000, country: "Australia", note: "サンプルの雪崩", meta: "別れの歌を組み替える", url: "https://open.spotify.com/track/1AAYbsAIgEJMbxgLgpjE9y", duration: 263, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797818751 }
 ],
 more: {
  title: "ビートが景色を作る週、入口",
  intro: "今週のテーマは「ビートが景色を作る週」。日曜夜に3案を出した中から選ばれたもので、材料は先週の「サンプリング元によくなるビートが有名な曲ってのはディグのタネとしていいのかもしれないね」という言葉と、TR-808特集の案、そして昨日聴いたtubakiii「Walkin」への「ラップがかなり静かな感じだな／余白がある感じ」という感想。声が乗る前から景色ができている曲、余白の中で声が歩く曲、サンプリング元の景色が別の曲に移っていくところ。その入口として、1969年の7秒のドラムブレイクから2007年の雨のロンドンまで、9曲を年代順に並べた。",
  body: [
   "## 7秒と、ドラムが主役の5分",
   "最初は{0}、1969年のシングル「Color Him Father」のB面。1分26秒あたりで他の楽器が止まり、ドラマー、グレゴリー・コールマンが4小節だけ一人で叩く。この7秒が後にアーメンブレイクと呼ばれ、ヒップホップからジャングル、ドラムンベースまで、数千曲にサンプリングされることになる。曲を長くするために足された、と言われる部分が、半世紀分の景色の種になった。聴くときは、その7秒の前後で空気がどう変わるかだけ追えばいい。",
   "続く{1}は1970年、ジェームス・ブラウンが途中で「クライドに叩かせろ」と言ってドラマーのクライド・スタッブルフィールドに場を譲る曲。ここではビートが伴奏ではなく、曲の主役として前に出てくる。後にこのドラムも大量にサンプリングされるが、原曲の時点ですでに「ドラムソロが景色を作る」という構図が完成しているのが面白いところ。",
   "## 808と、ターンテーブルが楽器になる",
   "{2}は1982年。Kraftwerk「Trans-Europe Express」の旋律と「Numbers」のリズムを、ローランドTR-808で再演奏して作られた曲で、エレクトロというジャンルの出発点になった。先週の木曜ダイブでモータリックな反復を聴いた耳には、その機械の脈がニューヨークのダンスフロアに移った瞬間として聴こえるはず。YMOの影響も公言されている線で、東京とデュッセルドルフとブロンクスが同じビートでつながる。",
   "{3}は1983年、ジャズピアニストのハービー・ハンコックが、ビル・ラズウェルとマイケル・ベインホーン、そしてターンテーブルのグランドミキサーDXTと組んだ曲。スクラッチが効果音ではなく、旋律を担う楽器として真ん中にいる。ビートを作る道具そのものが演奏になる、という今週のテーマのもう一つの顔。",
   "## サンプルの上に、声が歩く",
   "{4}は1993年、ビョークのソロデビュー作『Debut』の冒頭曲。アントニオ・カルロス・ジョビン周辺の録音「Go Down Dying」のティンパニをサンプリングした打楽器の景色の上を、動物の目から人間を見た歌詞が歩いていく。声が景色を説明するのではなく、景色の中に声が置かれている感覚が、この週の軸そのもの。",
   "{5}は1996年、DJ Shadowの『Endtroducing.....』から。デヴィッド・アクセルロッドのピアノやフィンランドのペッカ・ポーヨラなど、他人のレコードの断片だけで真夜中の景色を組み立てた曲。ラップはないのにヒップホップで、歌はないのに旋律が歌っている。サンプリング元の景色が、まったく別の夜に移っていく実例として置いた。",
   "## 東京の接合と、雨のロンドン",
   "{6}は1998年、Buffalo Daughterの『New Rock』から。ドラムンベースやテクノと、ギター・ベース・ドラムのロックを接合しようとしたアルバムのシングル曲で、ペンディングにあったBuffalo Daughterのdig候補を今週の入口に使った。渋谷系の棚に置かれがちな名前だが、ここで鳴っているのはもっと荒い、ビートとロックの継ぎ目そのもの。",
   "{7}は2007年、Burialの『Untrue』から。Ray J「One Wish」のアカペラを切り刻んでピッチを変え、別の旋律に組み直した声が、雨とレコードのノイズの中で繰り返される。声はあるのに歌い手はいない、という余白の作り方が、昨日の「静かなラップ／余白がある感じ」という感想と地続きにある。",
   "## 締めは、別れの歌を組み替える雪崩",
   "最後は{8}、2000年のThe Avalanches。The Main Attraction「Everyday」の「君と別れてから」という歌声を中心に、無数のサンプルを雪崩みたいに重ねて、別れの歌を明るいダンス曲に組み替えてしまった曲。ビートが景色を作る、という今週の言葉を一番素直に体現している締めとして置いた。火曜はこの中から反応のあった線を掘り、水曜は月火の煮詰まりを発散させる。まずは入口の9曲、声より先に景色ができているかどうか、耳で確かめてほしい。"
  ]
 }
},
{
 id: "2026-12-19-extra",
 date: "2026-12-19",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-19-extra.png",
 kind: "request",
 title: "太陽の息子と、甘いビート",
 art: "assets/covers/art-2026-12-19-extra.png",
 jacket: "assets/covers/jacket-2026-12-19-extra.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-19-extra-wide.jpg",
  tall: "assets/bg/bg-2026-12-19-extra-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/55tjjRtohNQG8KkGZdEKie",
 lead: "Nujabesの盟友Uyama Hirotoと、メロディックなビートのSweet William。ジャズの生演奏とサンプリングの手つきが往復する9曲のリクエスト特集。",
 tracks: [
  { title: "81Summer", artist: "Uyama Hiroto", album: "a son of the sun", year: 2008, country: "Japan", note: "デビュー作の入口", meta: "太陽の息子、2008年", url: "https://open.spotify.com/track/7BTaTzwmOpQ2LMcoUiBqMk", duration: 242, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797750961 },
  { title: "Beat Theme", artist: "Sweet William", album: "Beat Theme", year: 2021, country: "Japan", note: "ビートが主役の表題曲", meta: "表題曲、2021年", url: "https://open.spotify.com/track/7HjR3zGjP56nnhj2dJxkBd", duration: 215, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797751203 },
  { title: "Waltz For Life Will Born", artist: "Uyama Hiroto", album: "a son of the sun", year: 2008, country: "Japan", note: "ジャズ・ワルツ", meta: "生まれる命のワルツ", url: "https://open.spotify.com/track/6coAgeZQCltMaK46O4eCGQ", duration: 291, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797751420 },
  { title: "からかひ", artist: "Sweet William, Ichiko Aoba", album: "からかひ", year: 2018, country: "Japan", note: "青葉市子との共作", meta: "青葉市子と、2018年", url: "https://open.spotify.com/track/2FRXvyA5CJGnqFpH7f27Qn", duration: 242, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797751711 },
  { title: "Ribbon In the Sea", artist: "Uyama Hiroto", album: "a son of the sun", year: 2008, country: "Japan", note: "Nujabes制作", meta: "Nujabes制作、2008年", url: "https://open.spotify.com/track/5qcSDCBD2dymKZ81IRgZQn", duration: 264, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797752076 },
  { title: "Walkin", artist: "Sweet William", album: "Jasmine Instrumentals", year: 2019, country: "Japan", note: "インスト版の追加曲", meta: "歩くビート、2019年", url: "https://open.spotify.com/track/5wSPiGcjOITIWQ9nu9LMY9", duration: 169, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797752341 },
  { title: "Soul Of Freedom feat. Cise Starr", artist: "Uyama Hiroto, Cise Starr", album: "freedom of the son", year: 2014, country: "Japan", note: "6年ぶりの2作目から", meta: "自由の魂、2014年", url: "https://open.spotify.com/track/3oQqC98i1EhNRcXqIMoWQD", duration: 302, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797752510 },
  { title: "Gloria", artist: "Sweet William", album: "Beat Theme", year: 2021, country: "Japan", note: "ジャジーなピアノの締め", meta: "ピアノの締め", url: "https://open.spotify.com/track/6alxkctz5kA8DN4Qh8sszK", duration: 217, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797752813 },
  { title: "Walk In The Sunset", artist: "Uyama Hiroto", album: "a son of the sun", year: 2008, country: "Japan", note: "夕景の長尺", meta: "夕日を歩く、2008年", url: "https://open.spotify.com/track/3QY0phoYpRrmPyb5BH6deU", duration: 315, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797753031 }
 ],
 more: {
  title: "生演奏のジャズと、サンプリングの甘さのあいだ",
  intro: "Uyama HirotoはNujabesの盟友として知られるマルチ奏者で、サックスや鍵盤を自分で弾きながら、ヒップホップのビートにジャズの生演奏を重ねてきた人。Sweet Williamは1990年生まれ愛知県出身のビートメーカーで、唾奇との『Jasmine』（2017年）で知られ、メロディックで優しい質感のトラックに定評がある。世代も手つきも違う二人だが、どちらも「ビートの上で旋律が歌う」音楽を作っている。2008年から2021年まで、その往復を9曲でたどる。",
  body: [
   "## 入口は太陽の息子から",
   "{0}は2008年のデビュー作『a son of the sun』の冒頭曲。Nujabesがエグゼクティブ・プロデュースとマスタリングを担ったアルバムで、ピアノやギター、サックスの生演奏が、サンプリング中心だったジャジー・ヒップホップに演奏の呼吸を持ち込んだ。夏の題名どおり、明るく開けた入口になっている。",
   "対するSweet Williamの{1}は2021年の『Beat Theme』の表題曲で、本人いわく「インストゥルメンタルやビートが主役のアルバムを初めて作った」作品の顔。ピアノとパーカッションの反復が、90年代ヒップホップやゲーム音楽の記憶を横切りながら進む。Uyamaの生演奏の厚みに対して、こちらは削ぎ落としたループの甘さが持ち味だ。",
   "## ワルツと、青葉市子の歌",
   "{2}は、もともと2006年のhydeout productionsのコンピレーションに収められたジャズ・ワルツで、デビュー作にも再録されたUyamaの代表曲の一つ。三拍子の揺れの中で旋律がゆっくり生まれてくる感覚は、ビート音楽でありながらジャズの作曲として聴ける。サックス奏者としてのUyamaの顔が一番よく出る曲でもある。",
   "Sweet William側の歌ものは{3}、青葉市子との共作シングル（2018年）。ささやくような歌と、和楽器の響きを思わせる静かなビートが重なって、ヒップホップの文脈から少し離れた場所に着地する。ビートメーカーが歌い手と組むとき、伴奏に徹するのではなく景色そのものを作る、というSweet Williamの記名性がよく分かる一曲。",
   "## Nujabesの手つきと、インストの歩み",
   "{4}はデビュー作の中でNujabes自身が制作を手がけた曲。盟友のアルバムに一曲だけ自分のビートを置く、という形で、二人の関係が音に残っている。Uyamaの演奏の多層さとNujabesのループの簡潔さが、同じアルバムの中で聴き比べられるのがこの号の小さな仕掛けでもある。",
   "続く{5}は、唾奇との『Jasmine』のインストゥルメンタル版（2019年）にだけ入った追加曲。ラップを抜いたことで、ベルベットみたいな鍵盤とサンプルの継ぎ目が前に出てくる。『Jasmine』は沖縄のさんぴん茶にちなんだ題名で、日本のヒップホップの名盤として語られることが多いアルバム。その骨格だけを聴く3分弱は、Sweet Williamのトラックの強さを確かめるのにちょうどいい。",
   "## 6年ぶりの自由と、ピアノの締め",
   "{6}は2014年の2作目『freedom of the son』から。Nujabesの死後、レーベルroph recordingsを立ち上げて出した、6年ぶりのアルバムで、Cise StarrのラップがUyamaの演奏の上を滑っていく。『a son of the sun』から『freedom of the son』へ、題名の変化そのものが、太陽の息子が自分の足で歩き出す物語になっている。",
   "Sweet Williamの{7}は『Beat Theme』の最後を飾る、ジャジーなピアノが前面に出る曲。ビートが主役のアルバムの締めが、結局はピアノの旋律で閉じていくところに、この二人を並べた理由が集まっている。サンプリングでも生演奏でも、最後に残るのは旋律の歌だ、という共通点。",
   "## 締めは夕日を歩く",
   "最後はUyamaに戻って{8}、デビュー作の終盤の5分超え。夕景の中を歩くようなテンポで、サックスと鍵盤が長くうねっていく。土曜の午前に聴くには少し夕方の曲だけど、一週間の終わりに向けて静かに閉じていく並びとして置いた。ジャズの生演奏とサンプリングの甘さ、そのあいだを行き来する耳の足がかりになればと思う。"
  ]
 }
},
{
 id: "2026-12-18-extra",
 date: "2026-12-18",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-18-extra.png",
 kind: "extra",
 title: "反復の蛍光、午前の仕事",
 art: "assets/covers/art-2026-12-18-extra.png",
 jacket: "assets/covers/jacket-2026-12-18-extra.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-18-extra-wide.jpg",
  tall: "assets/bg/bg-2026-12-18-extra-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/2PiYbDOjbFU5JBLG2VMtgp",
 lead: "公式の代表曲集ではなく、反復の上で歌が浮く質感とホーン、シンセの音色に寄せたStereolab単独12曲。1995年から2025年まで、仕事中に小音量でも残る54分。",
 tracks: [
  { title: "Fluorescences", artist: "Stereolab", album: "Oscillons From The Anti-Sun", year: 1996, country: "UK", note: "蛍光色の反復", meta: "蛍光の反復、1996年", url: "https://open.spotify.com/track/4Zulz8294593pYbNEcqShW", duration: 203, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797573018 },
  { title: "The Noise Of Carpet", artist: "Stereolab", album: "Emperor Tomato Ketchup", year: 1996, country: "UK", note: "短く跳ねるギター", meta: "カーペットのノイズ", url: "https://open.spotify.com/track/0e6mmWkezsU1oXBtmKhZUu", duration: 185, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797573335 },
  { title: "Brakhage", artist: "Stereolab", album: "Dots And Loops", year: 1997, country: "UK", note: "ホーンとループ", meta: "ホーンと反復、1997年", url: "https://open.spotify.com/track/7FEbd1KOgIhaZyqmLMBJSV", duration: 331, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797573520 },
  { title: "Percolator", artist: "Stereolab", album: "Emperor Tomato Ketchup", year: 1996, country: "UK", note: "沸くような律動", meta: "パーコレーターの律動", url: "https://open.spotify.com/track/2jb4UXfvv5wtPGvNcG5o6L", duration: 255, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797573851 },
  { title: "French Disko", artist: "Stereolab", album: "Refried Ectoplasm [Switched On Volume 2]", year: 1995, country: "UK", note: "緊張感のある反復", meta: "緊張感の定番、1995年", url: "https://open.spotify.com/track/1zlSbHws6z78V66ju87pwW", duration: 216, plays: 2, playDays: 2, loved: true, lastPlayAt: 1797683866 },
  { title: "Come And Play In The Milky Night", artist: "Stereolab", album: "Cobra And Phases Group Play Voltage In The Milky Night", year: 1999, country: "UK", note: "夜の浮遊感", meta: "ミルキー・ナイト", url: "https://open.spotify.com/track/1UuYnDfAji9CYbwPEYIswL", duration: 279, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797574322 },
  { title: "Baby Lulu", artist: "Stereolab", album: "Sound-Dust", year: 2001, country: "UK", note: "甘く揺れる歌", meta: "甘い浮遊、2001年", url: "https://open.spotify.com/track/0XvTBL737qtxG5HJR7ApHr", duration: 314, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797574601 },
  { title: "Vonal Declosion", artist: "Stereolab", album: "Margerine Eclipse", year: 2004, country: "UK", note: "跳ねるシンセ", meta: "2004年の跳ねる歌", url: "https://open.spotify.com/track/2RnqVWuk4Hf46qcO4UZmGi", duration: 212, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797574916 },
  { title: "Aerial Troubles", artist: "Stereolab", album: "Instant Holograms On Metal Film", year: 2025, country: "UK", note: "2025年の新作", meta: "2025年の新作から", url: "https://open.spotify.com/track/4Qnub0myMdKdCdymx5cS3d", duration: 201, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797575129 },
  { title: "Miss Modular", artist: "Stereolab", album: "Dots And Loops", year: 1997, country: "UK", note: "ホーンの世界観", meta: "ホーンの世界観", url: "https://open.spotify.com/track/3VDsr2U5zGlr97uQtN6mDq", duration: 269, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797575330 },
  { title: "Margerine Melodie", artist: "Stereolab", album: "Margerine Eclipse", year: 2004, country: "UK", note: "長くうねる旋律", meta: "マーガリンの旋律", url: "https://open.spotify.com/track/23a9dpI8iU3AyvRo5oLEcO", duration: 378, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797575600 },
  { title: "Lo Boob Oscillator", artist: "Stereolab", album: "Refried Ectoplasm [Switched On Volume 2]", year: 1995, country: "UK", note: "モータリックな締め", meta: "オシレーターの締め", url: "https://open.spotify.com/track/5uriUCTByK25sTt1zp2UeK", duration: 397, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797575978 }
 ],
 more: {
  title: "代表曲ではなく、耳に残った質感から組む",
  intro: "Spotifyの公式プレイリストではなく、今週の反応から組んだStereolab単独の番外編。火曜の「French Disko」の緊張感、木曜の「Ping Pong」「Miss Modular」の保存、そして「モータリックを知れたのも良かった」という言葉が入口になっている。初期の荒いノイズ寄りは避け、反復の上で歌が浮くこと、ホーンの世界観、シンセの音色、甘いメロディが残る曲を、1995年から2025年の新作まで12曲54分に並べた。仕事中に音量を絞っても、律動と質感だけは手元に残るはず。",
  body: [
   "## 入口は蛍光色の反復から",
   "{0}は1996年のEPで知られる曲で、明るいシンセの反復の上を、ラエティシア・サディエとメアリー・ハンセンの声が軽く重なっていく。Stereolabの入口として、ノイズではなく蛍光色のポップから入るのがこの号の狙いで、仕事の始まりに置いても耳を引っ張りすぎない。続く{1}は1996年の『Emperor Tomato Ketchup』から、短く跳ねるギターと歌の掛け合いが、反復に少しだけ荒い手触りを戻す。",
   "{2}は1997年の『Dots And Loops』の冒頭曲。ホーンの短いフレーズとループするリズムが少しずつ層を増やしていき、「Miss Modular」で気に入られたホーンの世界観が、ここではもっと開けた形で鳴る。タイトルは実験映画作家スタン・ブラッケージへの参照で、音の断片を貼り合わせる感覚も含めてStereolabらしい一曲。{3}は同じく『Emperor Tomato Ketchup』から、沸騰するようなシンセとベースの律動が、題名どおりパーコレーターみたいに泡立っていく。",
   "## 既知のアンカーは二つだけ",
   "この号で既知のアンカーは{4}と後半の「Miss Modular」の二つだけ。{4}は火曜に「緊張感があっていい」と残った曲で、止まらないビートとフランス語の歌の切迫感が、仕事中の集中を少しだけ前に押す。代表曲だから入れたのではなく、今週の耳の足がかりとして置いた。",
   "中盤は浮遊の側へ寄せる。{5}は1999年の『Cobra And Phases Group Play Voltage In The Milky Night』から、夜のミルキーな質感の中で歌と管楽器がゆっくり回る。{6}は2001年の『Sound-Dust』からで、甘いメロディと揺れるアンサンブルが、反復の上でも歌の芯が消えないStereolabの強さを見せる。音量を絞ると細部は引くけれど、揺れそのものは残るタイプの曲。",
   "## 2004年から2025年へ、温故知新の線",
   "{7}は2004年の『Margerine Eclipse』から。跳ねるシンセと明るい歌が、1990年代の反復を2000年代のポップへ運んだ形で、古さではなく質感として残っている。そこから一気に{8}、2025年の新作『Instant Holograms On Metal Film』へ跳ぶ。三十年近く経っても、反復と浮く歌とシンセの色合いは同じ手つきで、温故知新という言葉がそのまま当てはまる並びにした。",
   "後半のアンカー{9}は木曜に保存された曲で、「このホーンの感じ世界観があって好き」という反応の中心。ここで一度、知っている景色に戻ってから、{10}の長くうねる旋律へ入る。2004年の曲だが、後半の長尺として仕事の流れに沈むにはちょうどいい長さで、メロディが反復の中で少しずつ姿を変えていく。",
   "## 締めはオシレーターの脈で",
   "最後は{11}、1995年のシングルで知られる6分半。モータリックな脈が止まらずに回り続け、歌とシンセがその上を漂う。木曜に知ったモータリックという言葉の、Stereolab側の答えみたいな締めで、54分の仕事の区切りまで律動だけが残る。公式の代表曲集とは違う並びだけど、今週の耳から組むならこの順番が一番近い。"
  ]
 }
},
{
 date: "2026-12-18",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-18.png",
 kind: "wrapup",
 title: "足がかりから、線が伸びた",
 art: "assets/covers/art-2026-12-18.png",
 jacket: "assets/covers/jacket-2026-12-18.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-18-wide.jpg",
  tall: "assets/bg/bg-2026-12-18-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/4MG2uwLbtMuWEt7414XgKL",
 lead: "海外を好きなものを足がかりに掘った一週間。UKインディーとシューゲイズ、反復の上で浮く歌を、10曲で閉じる金曜クローズ便。",
 tracks: [
  { title: "Ankle Injuries", artist: "Fujiya & Miyagi", album: "Transparent Things", year: 2006, country: "UK", note: "モータリックな囁き", meta: "反復と囁き、2006年", url: "https://open.spotify.com/track/4FnRRY3oEAor3gMEvsuBrp", duration: 305, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797546374 },
  { title: "Sight of You", artist: "Pale Saints", album: "The Comforts of Madness", year: 1990, country: "UK", note: "4ADのドリームポップ", meta: "4AD、1990年", url: "https://open.spotify.com/track/7fectUUMiPjZijOJIJaN3S", duration: 338, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797546813 },
  { title: "Pearl", artist: "Chapterhouse", album: "Whirlpool", year: 1991, country: "UK", note: "シューゲイズの疾走", meta: "疾走する残響", url: "https://open.spotify.com/track/7gVcaSCDGYVuOALeSlvjHJ", duration: 304, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797547151 },
  { title: "This Must Be the Place (Naive Melody)", artist: "Talking Heads", album: "Speaking in Tongues", year: 1983, country: "USA", note: "Tom Tom Clubの母体", meta: "母体の歌、1983年", url: "https://open.spotify.com/track/5FAN3M34V4lID5m39SIYDZ", duration: 295, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797547456 },
  { title: "Sugar Water", artist: "Cibo Matto", album: "Viva! La Woman", year: 1996, country: "Japan", note: "ニューヨークのアヴァンポップ", meta: "東京×NY、1996年", url: "https://open.spotify.com/track/2mQnPuVeoJXwS8p9J4JUIb", duration: 270, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797547751 },
  { title: "Checking In, Checking Out", artist: "The High Llamas", album: "Gideon Gaye", year: 1994, country: "UK", note: "Stereolabの隣人", meta: "ラウンジの隣人", url: "https://open.spotify.com/track/1Gx4ZWQOA11lekHxOy9vcF", duration: 346, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797548022 },
  { title: "Medicine", artist: "Momma", album: "Household Name", year: 2022, country: "USA", note: "Blondshellの近傍", meta: "ギター、2022年", url: "https://open.spotify.com/track/3SI5APT0Vc1jMwhUL25qdL", duration: 254, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797548368 },
  { title: "Is There Something in the Movies?", artist: "Samia", album: "The Baby", year: 2020, country: "USA", note: "映画への問い", meta: "歌の芯、2020年", url: "https://open.spotify.com/track/1n96oXchJtgq5FGyvVLrvE", duration: 210, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797548623 },
  { title: "Locket", artist: "Crumb", album: "Locket", year: 2017, country: "USA", note: "浮遊するグルーヴ", meta: "浮遊、2017年", url: "https://open.spotify.com/track/2vfPsGhqMbqmhjMGQ52dYf", duration: 318, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797548833 },
  { title: "Cybele's Reverie", artist: "Stereolab", album: "Emperor Tomato Ketchup", year: 1996, country: "UK", note: "ホーンと反復の締め", meta: "締めのホーン", url: "https://open.spotify.com/track/34Z7cKjpyRP9DToijk5S6K", duration: 283, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797549351 }
 ],
 more: {
  title: "知らない曲の向こうに、知っている耳があった",
  intro: "「海外を、好きなものを足がかりに掘る週」の締め。月曜はUKインディーとシューゲイズの入口、火曜は系譜をたどってStereolabとBlondshellに保存が集まり、水曜の発散を経て、木曜はモータリックな反復の上で歌が浮く質感が残った。金曜はその線をもう少しだけ伸ばす。新しい名前ばかりでも、耳の足がかりは今週聴いた曲のどこかにある、という並びの10曲。",
  body: [
   "## 入口は、止まらないビートの囁きから",
   "ブライトンのFujiya & Miyagiの{0}は2006年の『Transparent Things』から。NEU!以来のモータリックな反復を、2000年代のインディーが囁くような歌で受け継いだ形で、木曜に「モータリックは読書に向いてるかも」と出た感覚の、もう一つの答えみたいな曲。止まらないのにうるさくない、という反復の美徳がここにもある。",
   "月曜のシューゲイズの線からは2曲。リーズのPale Saintsの{1}は1990年、4ADからのデビュー作『The Comforts of Madness』収録で、残響の海の中でメロディだけがはっきり立っている。続くChapterhouseの{2}は1991年の『Whirlpool』からで、疾走するギターの壁にSlowdiveのレイチェル・ゴスウェルの声が重なる。月曜に「耳馴染み感しかない」と言われたAlcestの感覚は、この辺の血を引いている。",
   "## 系譜を戻ると、歌の芯に着く",
   "火曜に保存されたTom Tom Club「Genius Of Love」の母体がTalking Headsで、その{3}は1983年の『Speaking in Tongues』から。ファンクのグルーヴの上に、素朴なメロディと愛の歌がそのまま乗っている。ビートの系譜を掘っていくと、結局は歌の芯に着く、という今週のもう一つの発見がこの曲に集まっている。",
   "中盤は東京とニューヨークの鏡。Cibo Mattoの{4}は、羽鳥美保と本田ゆかがニューヨークで組んだユニットの1996年のデビュー作『Viva! La Woman』から。サンプリングとラウンジとポップが同じ皿に乗るアヴァンポップで、Stereolabの話から名前が挙がった日本の側の近しい存在として、ここに置いた。",
   "The High Llamasの{5}は1994年の『Gideon Gaye』から。中心人物のショーン・オヘイガンはStereolabの編曲にも関わった人で、ラウンジの意匠と緻密なポップの組み立ては、木曜の反復と番外編のラウンジ×フュージョンの、ちょうど中間にいる。整っているのに少し変、という質感の系譜は国境を越えてつながっている。",
   "## 現行のギターポップへ、線を伸ばす",
   "後半は今の海外インディーへ。Mommaの{6}は2022年の『Household Name』からで、火曜に別日リピートまで進んだBlondshellの近傍にいる、ギターの歪みと歌の近さが同居する音。Samiaの{7}は2020年の『The Baby』からで、映画の中に何かあるのか、と問いかける歌の芯の強さが、メロディ重視の耳にまっすぐ届くタイプの曲。",
   "Crumbの{8}は2017年のEP表題曲。ゆっくりうねるグルーヴの上で歌が浮遊する質感は、木曜に気に入られたMen I Trustの隣の部屋で、ジャズやサイケデリアの手触りが少し混ざっている。反復と浮遊という今週の型は、現行のバンドにも静かに続いている。",
   "## 締めはStereolabに戻る",
   "最後はStereolabの{9}、1996年の『Emperor Tomato Ketchup』から。木曜の「Miss Modular」で「このホーンの感じ世界観があって好き」と出たホーンの響きが、ここではより開けたポップの形で鳴る。火曜の「French Disko」の緊張感、木曜の「Ping Pong」の反復、その先にある滑らかさで一週間を閉じる。足がかりから伸びた線は、まだ掘りきれてはいないけれど、次に掘る場所の目印にはなったはず。"
  ]
 }
},
{
 id: "2026-12-17-extra",
 date: "2026-12-17",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-17-extra.png",
 kind: "extra",
 title: "整ったラウンジ、情的なソロ",
 art: "assets/covers/art-2026-12-17-extra.png",
 jacket: "assets/covers/jacket-2026-12-17-extra.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-17-extra-wide.jpg",
  tall: "assets/bg/bg-2026-12-17-extra-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/1v6gDI253sqIsufELRlpwD",
 lead: "整ったラウンジの質感の上で、ギターやシンセやハープのソロが情的にうねる10曲。1979年のYMOと渡辺香津美を軸に、午後の仕事に流れるラウンジ×フュージョン特集。",
 tracks: [
  { title: "Soul Sauce", artist: "Cal Tjader", album: "Soul Sauce", year: 1964, country: "USA", note: "ヴィブラフォンのラテン", meta: "ヴィブラフォン、1964年", url: "https://open.spotify.com/track/7rs02j1JLO1fZgOPrkuy0D", duration: 147, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797483805 },
  { title: "Soul Vibrations", artist: "Dorothy Ashby", album: "Afro-Harping", year: 1968, country: "USA", note: "ハープとファンク", meta: "ハープ、1968年", url: "https://open.spotify.com/track/2EYLIdBeJZrQqFA0xkzQnu", duration: 200, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797483952 },
  { title: "コズミック・サーフィン", artist: "YELLOW MAGIC ORCHESTRA", album: "イエロー・マジック・オーケストラ（US版）", year: 1979, country: "Japan", note: "エキゾチカとシンセ", meta: "エキゾチカ、1979年", url: "https://open.spotify.com/track/4ngCkr56fx3yPCTt99rtQD", duration: 267, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797484153 },
  { title: "Estrelar", artist: "Marcos Valle", album: "Marcos Valle", year: 1983, country: "Brazil", note: "ブギーの歌もの", meta: "ブギー、1983年", url: "https://open.spotify.com/track/2koS4fD3kzizdnzWzyrxyT", duration: 313, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797484420 },
  { title: "Jazz Carnival", artist: "Azymuth", album: "Light as a Feather", year: 1979, country: "Brazil", note: "サンバ・フュージョン", meta: "サンバ、1979年", url: "https://open.spotify.com/track/3qVGz2hYGmfoDCcrjMkJRJ", duration: 573, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797484734 },
  { title: "OH! TENGO SUERTE", artist: "Masayoshi Takanaka", album: "SEYCHELLES", year: 1976, country: "Japan", note: "南国のギター", meta: "ギター、1976年", url: "https://open.spotify.com/track/7E4qUlNYocWix5FKBdw5CN", duration: 253, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797485308 },
  { title: "アカサカ・ムーン", artist: "Kazumi Watanabe", album: "KYLYN", year: 1979, country: "Japan", note: "渡辺香津美と坂本龍一", meta: "香津美×坂本、1979年", url: "https://open.spotify.com/track/5779mign9u9escKMXLgL6w", duration: 273, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797485561 },
  { title: "スーパー・ストラット", artist: "デオダート", album: "デオダート2 -ラプソディー・イン・ブルー-", year: 1973, country: "Brazil", note: "オーケストラ・ファンク", meta: "管弦ファンク、1973年", url: "https://open.spotify.com/track/5eMiimQqa2O8sWgZgFVAqj", duration: 540, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797485834 },
  { title: "Rare Air", artist: "Mildlife", album: "Automatic", year: 2020, country: "Australia", note: "シンセのうねり", meta: "シンセ、2020年", url: "https://open.spotify.com/track/7sVN5FA6DWPMrPU6yoreKp", duration: 413, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797486374 },
  { title: "Maria También", artist: "Khruangbin", album: "Con Todo El Mundo", year: 2018, country: "USA", note: "残響ギターの締め", meta: "残響ギター、2018年", url: "https://open.spotify.com/track/5EvSpCCDpZOJvFwr4ZWSk0", duration: 191, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797486836 }
 ],
 more: {
  title: "整然とした伴奏の上で、誰かが一人で熱くなる",
  intro: "1979年のYMOのツアーみたいなやつ、という言葉から組んだ番外編。整ったラウンジやエキゾチカの質感が土台にあって、その上でギターやシンセ、ハープのソロが情的にうねる。歌ものは最小限で、午後の仕事に流しても集中を邪魔しにくいのに、耳を寄せると誰かが一人で熱くなっている。1964年から2020年まで、その型の10曲を並べた。",
  body: [
   "## 入口はヴィブラフォンとハープから",
   "{0}は1964年のカル・ジェイダーの代表曲で、ディジー・ガレスピーの「Guachi Guaro」を下敷きにしたラテン・ジャズ。ヴィブラフォンの金属的な響きが、整ったリズムの上を軽やかに滑っていく。2分半で終わる短さも含めて、ラウンジの入口としてこれ以上ないくらい潔い。",
   "ドロシー・アシュビーの{1}は1968年の『Afro-Harping』から。クラシックの楽器であるハープを、ファンクのグルーヴの中に置いた人で、指で弾かれる弦の粒立ちが、太いベースとドラムの上を転がっていく。優雅なはずの楽器が、ここでは一番ファンキーなソロを取っている。",
   "## 1979年の東京、エキゾチカとシンセ",
   "{2}はYMOのデビュー作から、1979年のUS版の録音。細野晴臣のエキゾチカ趣味とシンセサイザーが出会った曲で、南国のラウンジの意匠を、機械の正確さで再演している。整っているのに少し変、というこの号の型の原点がここにある。",
   "歌ものは一曲だけ、マルコス・ヴァーリの{3}、1983年。ブラジルのボサノヴァ世代がブギーとフュージョンに寄った時期の曲で、跳ねるベースとシンセの上で、ポルトガル語の歌が軽やかに踊る。言葉の意味が分からなくても、声そのものが楽器として気持ちいい。",
   "## 中盤は長尺のサンバ・フュージョン",
   "アジムスの{4}は1979年の『Light as a Feather』から、9分半の長尺。リオのトリオがロサンゼルスで録音したサンバ・フュージョンで、ジョゼ・ロベルト・ベルトラミのキーボードが、サンバのリズムの上を長くうねっていく。仕事中に流すと、気づいたら曲の真ん中にいるタイプの没入感がある。",
   "高中正義の{5}は1976年のソロ・デビュー作『SEYCHELLES』から。南国の海を思わせる整った伴奏の上で、ギターが歌うように鳴る。日本のフュージョンが、ラウンジの意匠とギター・ヒーローの情熱を同居させていた時期の記録で、音の明るさが午後の光に合う。",
   "## この号の核、1979年の渡辺香津美と坂本龍一",
   "{6}は1979年の『KYLYN』から。渡辺香津美のギターと坂本龍一の鍵盤が双頭リーダーで、矢野顕子や高橋幸宏も参加した、日本のフュージョン史の転換点とされるアルバムの一曲。整ったアンサンブルの上で、香津美のギターが一番情的に泣くのがここで、この号の核に置いた。",
   "デオダートの{7}は1973年、ブラジル出身の編曲家エウミール・デオダートが、オーケストラとファンクのリズム隊を合体させた9分。管弦の厚みが整然と並ぶ中を、エレピとギターが前に出てくる。ラウンジの優雅さとファンクの熱が、同じ曲の中で喧嘩せずに同居している。",
   "## 現代の継承者で締める",
   "メルボルンのMildlifeの{8}は2020年の『Automatic』から。「The Magnificent Moon」で気に入られたシンセの音色が、ここでは7分弱のうねりとして続いていく。1970年代のフュージョンの意匠を、現代のインディーの手つきで再演した音で、古さではなく質感として残っている。",
   "締めはヒューストンのKhruangbinの{9}、2018年。残響の深いギターが、タイのファンクや中東の旋律の記憶を引いて、ゆっくりと歌う。整ったリズムの上でギターだけが遠くまで響く形は、この号の型そのもので、午後の仕事の終わりに向けて静かに閉じていく。"
  ]
 }
},
{
 date: "2026-12-17",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-17.png",
 kind: "deepdive",
 title: "反復のなかで、歌が浮く",
 art: "assets/covers/art-2026-12-17.png",
 jacket: "assets/covers/jacket-2026-12-17.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-17-wide.jpg",
  tall: "assets/bg/bg-2026-12-17-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/5X6AZMQBlRfnydNOgWN1sG",
 lead: "火曜に「緊張感があっていい」と言ったStereolabの線を太くする木曜。モータリックな反復の上で歌がどう浮くか、9曲でたどる。",
 tracks: [
  { title: "Ping Pong", artist: "Stereolab", album: "Mars Audiac Quintet", year: 1994, country: "UK", note: "反復のポップ", meta: "反復と歌、1994年", url: "https://open.spotify.com/track/1L2WnvgGTcT51ecdXOVAWA", duration: 182, plays: 3, playDays: 1, loved: true, lastPlayAt: 1797480410 },
  { title: "ISI", artist: "NEU!", album: "NEU! 75", year: 1975, country: "Germany", note: "モータリックの源流", meta: "モータリック源流", url: "https://open.spotify.com/track/0vKwN94q5JCFZZjpOggTkg", duration: 307, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797460470 },
  { title: "Papercuts", artist: "Broadcast", album: "The Noise Made By People", year: 2000, country: "UK", note: "電子音と囁き", meta: "電子音と囁き", url: "https://open.spotify.com/track/4LHF7lmjy9bmap895FaH7U", duration: 271, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797460777 },
  { title: "Cavern", artist: "Liquid Liquid", album: "Liquid Liquid", year: 1983, country: "USA", note: "引用され続けるベース", meta: "引用されるベース", url: "https://open.spotify.com/track/6j370rNNGiu8zOnoSTioPk", duration: 320, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797461049 },
  { title: "The Conservation of Energy", artist: "Vanishing Twin", album: "Choose Your Own Adventure", year: 2016, country: "UK", note: "現代の継承者", meta: "現代の継承者", url: "https://open.spotify.com/track/0r32Vbx3YyKfNLLvvR0OIE", duration: 253, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797461369 },
  { title: "STAR FRUITS SURF RIDER", artist: "Cornelius", album: "FANTASMA", year: 1997, country: "Japan", note: "東京側の反復", meta: "東京側の反復", url: "https://open.spotify.com/track/5RWtoXiVyAzH0iW3lqQNby", duration: 344, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797461654 },
  { title: "Find Me the Pulse of the Universe", artist: "Laetitia Sadier", album: "Silencio", year: 2012, country: "France", note: "歌い手のソロ", meta: "歌い手のソロ", url: "https://open.spotify.com/track/11RqWN8Z8G2L7JnwAT4VUN", duration: 173, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797461972 },
  { title: "Tailwhip", artist: "Men I Trust", album: "Tailwhip", year: 2017, country: "Canada", note: "再会の枠", meta: "再会、2017年", url: "https://open.spotify.com/track/7fax7NlxOq2X9kMZw8QLE2", duration: 225, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797462146 },
  { title: "Miss Modular", artist: "Stereolab", album: "Dots And Loops", year: 1997, country: "UK", note: "締めの浮遊感", meta: "締めの浮遊感", url: "https://open.spotify.com/track/3VDsr2U5zGlr97uQtN6mDq", duration: 269, plays: 2, playDays: 2, loved: true, lastPlayAt: 1797575330 }
 ],
 more: {
  title: "止まらない反復の上で、歌だけが自由に漂う",
  intro: "火曜のディグ便でStereolab「French Disko」に「緊張感があっていい」と反応があり、水曜の例示番外編ではNEU!「Hallogallo」で「モータリックってなに？」という問いが出た。木曜はその二つが交差するところを掘る。一定のビートが止まらずに回り続ける音楽の系譜を、1975年のドイツから現代のロンドンと東京までたどる9曲。",
  body: [
   "## 入口はStereolabのポップな反復から",
   "{0}は1994年の『Mars Audiac Quintet』収録で、Stereolabの中でも一番ポップに開けた曲の一つ。同じコード進行が淡々と回り続ける上に、ラエティシア・サディエの歌が力の抜けた調子で乗る。火曜の「French Disko」の緊張感とは少し違って、こちらは反復が気持ちよさに転ぶ側のStereolabで、今日の入口に置いた。",
   "その反復の源流が{1}。NEU!は1970年代のデュッセルドルフの二人組で、ドラムが一定のビートを機械のように刻み続ける「モータリック・ビート」の発明者とされる。昨日聴いた「Hallogallo」がその代表で、「Isi」は1975年の『NEU! 75』から、ピアノの旋律が反復の上に浮かぶ、より歌に近い一曲。モータリックは高速道路を走り続ける感覚のことで、止まらないことがそのまま推進力になる。",
   "## 電子音の囁きと、引用され続けるベース",
   "バーミンガムのBroadcastは、Stereolabの隣の部屋にいるようなバンドだった。{2}は2000年の『The Noise Made by People』からで、古い電子音の質感とトリッシュ・キーナンの囁くような歌が、反復するリズムの上を漂う。昨日は「Come On Let's Go」を聴いたので、今日はもう少し深いところへ。",
   "中盤でビートの種の話に寄せる。ニューヨークのLiquid Liquidの{3}は1983年の曲で、そのベースラインはグランドマスター・フラッシュ「White Lines」にそのまま使われたことで有名になった。サンプリング元として引用され続けるビートという、火曜の感想で出てきた掘り方の実例そのもので、反復するベースが曲の主役になる形はStereolabの系譜とも地続きにある。",
   "## 現代の継承者と、東京側の反復",
   "ロンドンのVanishing Twinは、StereolabやBroadcastの系譜を現代に引き継ぐバンドとして語られることが多い。{4}は2016年のデビューアルバムからで、反復するリズムと浮遊する歌の組み合わせが、30年以上前の源流とどうつながっているかが聴きどころになる。",
   "日本側にも同じ血は流れている。Corneliusの{5}は1997年の『FANTASMA』からで、サンプリングと反復で組み立てられた音の上を、軽やかな歌が滑っていく。渋谷系とロンドンのインディーが同じラウンジ／エレクトロニカの水脈を共有していた時期の記録で、海外digの週に東京側の足がかりとして置いた。",
   "## 歌い手のソロ、再会の枠、そして締め",
   "{6}はStereolabの歌い手ラエティシア・サディエの2012年のソロ作『Silencio』から。バンドの反復から離れて、歌と最低限の伴奏だけになったときに何が残るか。今日の並びの中で一番静かな曲で、反復の緊張感が歌そのものの力に置き換わる瞬間が聴ける。",
   "8曲目は再会の枠。Men I Trustの{7}は、2026.11.09の便で一度出して1回再生だった曲を、文脈を変えてもう一度置いた。モントリオールのバンドの、ゆるく反復するグルーヴと浮遊する歌は、今日のStereolabの系譜の並びの中で聴くと、また違って聞こえるはず。",
   "締めはStereolabに戻って{8}、1997年の『Dots and Loops』から。ジャズやラウンジの要素が増えて、反復がより滑らかになった時期の曲で、入口の「Ping Pong」の硬さと比べると、同じバンドの中で反復の質感がどう変わったかが分かる。止まらないビートの上で歌が浮く、という今日の型の完成形として最後に置いた。"
  ]
 }
},
{
 id: "2026-12-16-extra-4",
 date: "2026-12-16",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-16-extra-4.png",
 kind: "request",
 title: "雪の夜に、スウィングを",
 art: "assets/covers/art-2026-12-16-extra-4.png",
 jacket: "assets/covers/jacket-2026-12-16-extra-4.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-16-extra-4-wide.jpg",
  tall: "assets/bg/bg-2026-12-16-extra-4-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/3pxtlg3unAJv0qjDYTMpmv",
 lead: "チャーリー・ブラウンのピアノからマイルスの毒まで。クリスマスの定番をジャズの手つきで聴き直す9曲、雪の夜のスウィング特集。",
 tracks: [
  { title: "Christmas Time Is Here - Vocal", artist: "Vince Guaraldi Trio", album: "A Charlie Brown Christmas", year: 1965, country: "USA", note: "スヌーピーのクリスマス", meta: "チャーリー・ブラウン", url: "https://open.spotify.com/track/06Pfxmp9TtC2H00apclouT", duration: 166, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797417764 },
  { title: "Sugar Rum Cherry (Dance of the Sugar-Plum Fairy)", artist: "Duke Ellington", album: "The Nutcracker Suite", year: 1960, country: "USA", note: "くるみ割り人形のジャズ化", meta: "くるみ割り、1960年", url: "https://open.spotify.com/track/4N5hYVvwSBXowJ6zYB63xX", duration: 184, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797417931 },
  { title: "Have Yourself A Merry Little Christmas", artist: "Ella Fitzgerald", album: "Ella Wishes You A Swinging Christmas", year: 1960, country: "USA", note: "歌の温かさ", meta: "エラの歌、1960年", url: "https://open.spotify.com/track/1ta7346unwX9mJOqbSB9wD", duration: 176, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797418115 },
  { title: "Christmas In New Orleans", artist: "Louis Armstrong, Benny Carter", album: "The Decca Singles 1949-1958", year: 1955, country: "USA", note: "故郷のクリスマス", meta: "ニューオーリンズ", url: "https://open.spotify.com/track/6K9qv0rAJ0QUjPnlRpMwvd", duration: 175, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797418292 },
  { title: "Here Comes Santa Claus", artist: "Ramsey Lewis Trio", album: "Sound Of Christmas", year: 1961, country: "USA", note: "ピアノトリオの軽快さ", meta: "ピアノトリオ、1961年", url: "https://open.spotify.com/track/3D2uwNConeiGJmzopkVkCU", duration: 159, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797418467 },
  { title: "Baby, It's Cold Outside", artist: "Jimmy Smith, Wes Montgomery", album: "Jimmy And Wes (The Dynamic Duo)", year: 1966, country: "USA", note: "オルガンとギター", meta: "オルガン×ギター", url: "https://open.spotify.com/track/3vTgsy05toM4SYKCV899UL", duration: 357, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797418626 },
  { title: "The Little Drummer Boy", artist: "Kenny Burrell", album: "Have Yourself a Soulful Little Christmas", year: 1966, country: "USA", note: "ギターの静かな行進", meta: "ギター、1966年", url: "https://open.spotify.com/track/6nOUh6zbuVBVUSxjcRVE32", duration: 212, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797418984 },
  { title: "God Rest Ye Merry, Gentlemen", artist: "Oscar Peterson", album: "An Oscar Peterson Christmas", year: 1995, country: "Canada", note: "ピアノの疾走", meta: "ピアノ、1995年", url: "https://open.spotify.com/track/4g4CiZQyCf9Mt1CfPIiD3M", duration: 206, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797419196 },
  { title: "Blue Xmas (To Whom It May Concern)", artist: "Miles Davis, Gil Evans", album: "Jingle Bell Swing", year: 1962, country: "USA", note: "ギル・エヴァンス編曲", meta: "マイルスの毒、1962年", url: "https://open.spotify.com/track/4xaYrhNS7U8tc7baaWdT8Z", duration: 160, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797419402 }
 ],
 more: {
  title: "定番は、ジャズに渡すと少し大人になる",
  intro: "クリスマスの曲は、誰もが知っているメロディをどう着せるかで決まる。ピアノトリオの静けさ、ビッグバンドの厚み、歌の温かさ、オルガンとギターの掛け合い。1955年から1995年まで、ジャズの側からクリスマスを聴き直す9曲を並べた。入口は一番やさしいところから、締めは少し毒のあるところへ。",
  body: [
   "## 入口はチャーリー・ブラウンから",
   "{0}は1965年のテレビアニメ『A Charlie Brown Christmas』の曲で、ヴィンス・ガラルディ・トリオのピアノに子供たちの合唱が重なる。クリスマスソングなのに、どこか物悲しいコードの響きが残るのがこの曲の核で、華やかさより静かな夜の空気が先に立つ。ジャズのクリスマス盤の入口として、これ以上ない1曲目だ。",
   "次はデューク・エリントンがチャイコフスキーの『くるみ割り人形』をジャズ化した1960年の組曲から{1}。金平糖の精の踊りが、サックスとブラスの厚い響きでラム酒漬けのチェリーみたいに大人びた味になる。クラシックの原曲を知っていても知らなくても、エリントンのオーケストラの色そのものが聴きどころになる。",
   "## 歌の温かさと、故郷のクリスマス",
   "{2}は1960年のエラ・フィッツジェラルドのクリスマス盤から。ビッグバンドを背に、歌い回しはあくまで自然で、メロディの良さがそのまま届く。ジャズの即興の派手さではなく、歌の器の大きさで聴かせるタイプのクリスマスで、前の2曲の器楽のあとに声が入ると、部屋の温度が一段上がる。",
   "ルイ・アームストロングの{3}は、故郷ニューオーリンズのクリスマスを歌う1955年の録音。雪とは縁のない南部の港町のクリスマスで、トランペットとあの声が、クリスマスの風景が土地ごとに違うことを教えてくれる。ベニー・カーターの編曲の上を、サッチモの声が楽しそうに転がっていく。",
   "## ピアノトリオ、オルガン、ギター",
   "ラムゼイ・ルイス・トリオの{4}は1961年の『Sound Of Christmas』から。ピアノ、ベース、ドラムの3人だけで、サンタの到来を軽やかに跳ねさせる。シカゴのピアノトリオらしい、ゴスペルとブルースの手触りが混ざったスウィングで、曲の短さも含めて気持ちよく進む。",
   "中盤の山はジミー・スミスとウェス・モンゴメリーの{5}。ハモンドオルガンとギターという、ジャズで一番相性のいい組み合わせの一つで、冬の夜に引き止める歌詞の曲を、言葉なしの掛け合いに置き換えている。約6分、オルガンのうねりとギターの親指弾きの丸い音が、交互に主役を譲り合う。",
   "ケニー・バレルの{6}は1966年のクリスマス盤から。ギターを中心にした静かな行進で、太鼓を叩く少年の曲が、派手な演出なしに凛として進んでいく。バレルのギターはブルースの語彙を持ちながら品があって、クリスマスの曲との相性がいい。",
   "## 締めはピアノの疾走と、マイルスの毒",
   "オスカー・ピーターソンの{7}は1995年のクリスマス盤からで、この並びでは一番新しい録音。キャロルの旋律を、圧倒的なピアノの技術で疾走させる。カナダ出身のピアニストが晩年に残したクリスマス盤で、若い頃の勢いとは別の、円熟した速さが聴ける。",
   "締めはマイルス・デイヴィスとギル・エヴァンスの{8}、1962年の録音。クリスマスへの皮肉を歌うボブ・ドローのボーカルに、マイルスのトランペットが短く刺すように入る。甘いクリスマスばかりではない、という締め方で、入口のチャーリー・ブラウンの物悲しさと円を描いて戻ってくる。雪の夜のスウィングは、少しの毒があるくらいがちょうどいい。"
  ]
 }
},
{
 id: "2026-12-16-extra-3",
 date: "2026-12-16",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-16-extra-3.png",
 kind: "request",
 title: "めぐりめぐって、歌う",
 art: "assets/covers/art-2026-12-16-extra-3.png",
 jacket: "assets/covers/jacket-2026-12-16-extra-3.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-16-extra-3-wide.jpg",
  tall: "assets/bg/bg-2026-12-16-extra-3-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/3EVY5vVm0F5hIwByfTV9zo",
 lead: "歌手志望が作家になり、作家の息抜きから歌う場所へ戻った芦田菜名子。提供曲と7coの曲を交互に置き、2020年の作家仕事から今までの巡り巡る足跡を10曲で辿る特集。",
 tracks: [
  { title: "SHELLY", artist: "WATWING", album: "SHELLY", year: 2020, country: "Japan", note: "作詞・共作曲、編曲RYUJA", meta: "作詞・共作曲、2020年", url: "https://open.spotify.com/track/2sOdc1zyQziMDRae0cBwik", duration: 214, plays: 0, playDays: 0, loved: false },
  { title: "APPLE PIE", artist: "7co", album: "APPLE PIE", year: 2022, country: "Japan", note: "7coの1stシングル", meta: "7coの1曲目、2022年", url: "https://open.spotify.com/track/12st2vDht1Eqyt2NCUvH12", duration: 242, plays: 0, playDays: 0, loved: false },
  { title: "Stand by you", artist: "RIKU", album: "HiGH&LOW THE WORST BEST ALBUM", year: 2022, country: "Japan", note: "共作曲・共編曲", meta: "映画劇中歌の作曲", url: "https://open.spotify.com/track/2myMaSQa9EM2dvvkNJIXZS", duration: 265, plays: 0, playDays: 0, loved: false },
  { title: "TOMATO", artist: "7co", album: "TOMATO", year: 2023, country: "Japan", note: "作詞・共作曲", meta: "元カレへの毒、2023年", url: "https://open.spotify.com/track/0t1KmhSF38ocsO3QL8ODdd", duration: 192, plays: 3, playDays: 3, loved: true, lastPlayAt: 1797665699 },
  { title: "控えめに言ってシンデレラ", artist: "LIT MOON", album: "控えめに言ってシンデレラ", year: 2023, country: "Japan", note: "共作詞・共作曲", meta: "デビュー曲の作詞作曲", url: "https://open.spotify.com/track/5THihhQykiYDSCkeEFbXYj", duration: 202, plays: 0, playDays: 0, loved: false },
  { title: "hi cheese", artist: "7co", album: "hi cheese", year: 2024, country: "Japan", note: "作詞・共作曲", meta: "妄想癖女子の歌", url: "https://open.spotify.com/track/2x2Ojszzjzd36mUK2hfoxX", duration: 161, plays: 0, playDays: 0, loved: false },
  { title: "KAGUYA", artist: "@onefive", album: "KAGUYA", year: 2024, country: "Japan", note: "作詞・共作曲", meta: "ヒップホップ×EDM", url: "https://open.spotify.com/track/3LRvA2TuKAPaViyqNZgn0L", duration: 234, plays: 0, playDays: 0, loved: false },
  { title: "0.0000%", artist: "7co", album: "0.0000%", year: 2025, country: "Japan", note: "作詞・共作曲", meta: "中国で1位になった曲", url: "https://open.spotify.com/track/6tJmPnHeCidKixJ7VEdGgy", duration: 156, plays: 4, playDays: 2, loved: true, lastPlayAt: 1797481528 },
  { title: "sayonara radio", artist: "7co, oceanfromtheblue", album: "sayonara radio", year: 2026, country: "Japan", note: "韓国R&Bシンガーと共演", meta: "韓国R&Bとの共演", url: "https://open.spotify.com/track/5tTT9ClnbfuVRhGUMd3EIa", duration: 236, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797390185 },
  { title: "エクレアボーイ", artist: "7co", album: "エクレアボーイ", year: 2026, country: "Japan", note: "作詞・共作曲", meta: "酔っ払いのラブソング", url: "https://open.spotify.com/track/6DBEAEnL4qp0qtDetTqmqA", duration: 171, plays: 10, playDays: 4, loved: true, lastPlayAt: 1797778987 }
 ],
 more: {
  title: "夢破れて、作る側へ。それから歌う側へ",
  intro: "芦田菜名子は、7coのボーカルであり、他アーティストへ曲を渡す作家でもある。3歳でバイオリンを始め、11歳で離れ、中学で歌に戻って歌詞を書き、高校で作曲も始めた。大阪・京都・兵庫で路上ライブをしながらレコード会社のオーディションを受け続け、落ち続けた。音楽専門学校で上京し、DTMに触れたら作ることが楽しくなった。2018年にオーディションでグランプリを取り、一度はレコード会社に所属したが、すぐに辞めて作家に転向した。作家事務所で出会ったのが、安室奈美恵やBTS、ちゃんみななどを手がけてきたトラックメイカーRYUJAで、3年後の2022年に2人は7coを始めた。もともとは職業作家同士の息抜きだったという。今日は提供曲と7coの曲を交互に置いて、その巡り巡る足跡を聴く。",
  body: [
   "## 作家としての足跡から始める",
   "入口の{0}は2020年、WATWINGの4枚目のデジタルシングルで、グループ初のサマーチューンとして出た曲。作詞は芦田菜名子、作曲はRYUJAと芦田菜名子、編曲はRYUJA。つまり7coが始まる2年前に、すでにこの2人は同じクレジットに並んでいる。夏のドライブデートを歌うアップテンポなダンスボーカル曲で、英語のフレーズを細かく刻む歌詞の手触りは、後の7coの饒舌さの原型みたいにも聞こえる。作家としての仕事が、後のユニットの下地になっていたことが分かる1曲目だ。",
   "次は2022.03.18、7coの1stシングル{1}。浮気癖のある相手への怒りを、アップルパイを顔面に投げたいという物騒で可笑しい比喩で歌う。作詞は芦田菜名子、作曲は芦田菜名子とRYUJA。提供曲では相手の声に合わせて整えていた言葉が、自分の声になると一気に具体的で毒のある日常語になる。息抜きで始めたはずのプロジェクトの1曲目から、その個性ははっきりしていた。",
   "## 映画の劇中歌と、元カレへの毒",
   "{2}は映画『HiGH&LOW THE WORST X』の劇中歌で、THE RAMPAGEのRIKUにとって初のソロ楽曲であり、作詞もRIKU自身が手がけた。芦田菜名子は宮﨑志音と共に作曲と編曲を担当している。立ちはだかる現実の前で、仲間を守ることが本当の強さだという歌詞を、まっすぐなバラードのメロディで支える仕事だ。自分の歌では毒を吐く人が、他人の物語ではこういう真っ直ぐさも書ける。その振れ幅が作家の腕になる。",
   "2023年の{3}は逆に、7co側の毒が全開の曲。タバコの匂いがようやく消えた部屋、Instagramでアピる元カレ、君が嫌いなトマト、という具合に、別れた相手への未練と軽蔑が具体的な小物で積み上がっていく。作詞は芦田菜名子、作曲はRYUJAと芦田菜名子。提供曲の整った言葉と並べると、自分の名前で出す曲ではどこまで素の言葉を許しているかがよく見える。",
   "その5日後にあたる2023.07.12に出た{4}は、LIT MOONのデビュー曲。芦田菜名子はShuya Masayoshiと共に作詞し、Ryotaro Koga、Shuya Masayoshiと共に作曲している。女神に主役へ選んでほしいと願いながら、通行人ABCD、その他大勢のetc.と自分を数える歌詞は、アイドルのデビュー曲でありながら、主役になれない側の気持ちを正確に書いている。オーディションに落ち続けた経験が、こういう場所で効いているのかもしれない。",
   "## 妄想と、かぐや姫と、0.0000%",
   "2024年の{5}は、妄想癖の女子を歌ったアーバンポップで、7co初のMVも作られた曲。反省点は恋に落ちてしまったこと、という言い回しに象徴されるように、恋の痛みを笑いに変える距離感が持ち味になっている。作詞は芦田菜名子、作曲はRYUJAと芦田菜名子、編曲はRYUJA。ヒップホップやR&Bをベースにしたトラックの上で、ポップスのメロディが軽く跳ねる、7coの標準形と言っていい1曲だ。",
   "同じ2024年の{6}は@onefiveへの提供曲で、作詞は芦田菜名子、作曲はRyotaro Kogaと芦田菜名子。ヒップホップとEDMと日本の伝統的な音楽を融合させた曲と説明されていて、かぐや姫という題材をダンスミュージックの速度で転がす。アイドルへの提供でも、言葉の刻み方とメロディのキャッチーさは7coと地続きだ。作家仕事と自分のプロジェクトが、別々の顔ではなく同じ手つきの表裏であることが分かる。",
   "{7}は2025.02.14に出た7coの曲で、中国のQQ MusicのJ-POP週間チャートで1位を取ったという実績がある。タイトルの数字の冷たさとは裏腹に、恋の確率みたいなものを歌う曲で、2分36秒と短い。息抜きから始まったプロジェクトが、国境を越えて届くところまで来た。作家として食えるようになった人が、趣味のつもりで始めた歌でここまで来る、という巡り方がこの曲に表れている。",
   "## 韓国へ広がって、酔っ払いの歌へ",
   "{8}は韓国のR&Bシンガーoceanfromtheblueとの共演曲。7coは韓国でのイベント出演など海外へ活動を広げていて、この曲もその流れの中にある。デュエットとしての空気感が前に出る分、芦田菜名子の歌詞の具体性は少し後ろに下がるが、声の質感そのものが国境を越える道具になっている。作家として他人の声に曲を渡してきた人が、今度は自分の声を他人の音楽に渡している、とも読める。",
   "締めの{9}は2026.11.11に出た新曲で、心地よいローファイビートに人生の迷いや照れ隠しの冗談を乗せたラブソング。こんばんわん、酔っ払いの者です、と名乗る主人公が、億万長者だったら、親友がオザケンだったら、39で独身だったら家でビションフリーゼ飼うか、と仮定法を積み重ねていく。作詞は芦田菜名子、作曲はRYUJAと芦田菜名子、編曲はRYUJA。歌手として夢破れた人が、作る側に回り、結局また歌う場所に戻ってきて、こういう具体的な歌詞を自分の声で歌っている。今日の10曲は、その遠回りそのものの記録になっている。"
  ]
 }
},
{
 id: "2026-12-16-extra-2",
 date: "2026-12-16",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-16-extra-2.png",
 kind: "extra",
 inThemes: true,
 title: "月火の隣の部屋",
 art: "assets/covers/art-2026-12-16-extra-2.png",
 jacket: "assets/covers/jacket-2026-12-16-extra-2.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-16-extra-2-wide.jpg",
  tall: "assets/bg/bg-2026-12-16-extra-2-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/6fQEtq0OmiNZl3iXS55x4K",
 lead: "月曜のUK indieとシューゲイズ、火曜のStereolabへの反応から横へ跳ぶ9曲。発散の先に、木曜のダイブと来週のテーマへ戻る糸口を置いた、作り直しの番外編。",
 tracks: [
  { title: "The World’s Biggest Paving Slab", artist: "English Teacher", album: "This Could Be Texas", year: 2024, country: "UK", note: "リーズ発のUK indie", meta: "リーズ発、2024年", url: "https://open.spotify.com/track/0QZwfrjDdVGKjKfIzopBfL", duration: 186, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797399794 },
  { title: "Vitamin C", artist: "CAN", album: "Ege Bamyasi", year: 1972, country: "Germany", note: "ケルンの反復", meta: "ケルンの反復、1972年", url: "https://open.spotify.com/track/4zdsBics0asw0gj4L5wu5v", duration: 212, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797399981 },
  { title: "Vapour Trail - 2001 Remaster", artist: "Ride", album: "Nowhere (Expanded)", year: 1990, country: "UK", note: "Nowhereの締め", meta: "Nowhereの締め、1990年", url: "https://open.spotify.com/track/58AWfmYbSeMywgJtXkey7Q", duration: 258, plays: 1, playDays: 1, loved: true, lastPlayAt: 1797400194 },
  { title: "She's Leaving You", artist: "MJ Lenderman", album: "Manning Fireworks", year: 2024, country: "USA", note: "アッシュビルの歌", meta: "アッシュビル、2024年", url: "https://open.spotify.com/track/4hJ5jWbqstdYt555NhdtNk", duration: 278, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797400452 },
  { title: "Andromeda", artist: "Weyes Blood", album: "Titanic Rising", year: 2019, country: "USA", note: "大きな室内楽ポップ", meta: "Titanic Rising、2019年", url: "https://open.spotify.com/track/51EMSRpNm9Rg5rGViVCczv", duration: 280, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797400731 },
  { title: "One Rizla", artist: "shame", album: "Songs of Praise", year: 2018, country: "UK", note: "南ロンドンの初期曲", meta: "南ロンドン、2018年", url: "https://open.spotify.com/track/5McXC8UIDBlBciOLyRVZ7E", duration: 215, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797401011 },
  { title: "Death Is A Relief", artist: "Holy Fawn", album: "Dimensional Bleed", year: 2022, country: "USA", note: "フェニックスの轟音", meta: "フェニックス、2022年", url: "https://open.spotify.com/track/547Io2VkgfeN4SPRMiDGRt", duration: 354, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797401226 },
  { title: "Chosen to Deserve", artist: "Wednesday", album: "Rat Saw God", year: 2023, country: "USA", note: "カントリーと轟音", meta: "Rat Saw God、2023年", url: "https://open.spotify.com/track/1c2meJL1RaGILGSw9Lnj0P", duration: 332, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797401580 },
  { title: "September Gurls", artist: "Big Star", album: "Radio City", year: 1974, country: "USA", note: "パワーポップの源流", meta: "Radio City、1974年", url: "https://open.spotify.com/track/74njazGdnO2igjEkb0mGiy", duration: 168, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797401913 }
 ],
 more: {
  title: "発散の起点は、月火のプレイリスト",
  intro: "今週のテーマは「海外を、好きなものを足がかりに掘る週」。月曜はbar italia、mary in the junkyard、Westside Cowboy、Fontaines D.C.、Slowdive、Alcestが保存まで届き、火曜はPortraits Of Tracyの系譜からStereolab「French Disko」が刺さって、「Stereolab側がよかった」という反応が残った。この番外編は、その月・火の選曲と反応だけを起点に横へ跳ぶ。新しい曲であることは条件にしない。どの曲も、月曜か火曜のどこから発散して、木曜ダイブや来週のシューゲイズへどう戻れるかを持っている。",
  body: [
   "## 月曜のUK indieから、別の街へ",
   "入口の{0}は、リーズのEnglish Teacher。月曜にbar italiaとmary in the junkyardで触れたUK indieの線を、ロンドンではなくリーズの隣の部屋へずらす。ギターとシンセが細かく絡む演奏の上で、Lily Fontaineが喋るように歌い、故郷の巨大な舗装石を自分の比喩にしてしまう。デビュー作『This Could Be Texas』は2024年のMercury Prizeを取ったが、この曲自体は賞の重さより、街の景色をそのまま歌に変える軽さが先に立つ。木曜以降、英国の新しいバンドをもう少し掘るなら、ここが入口になる。",
   "Fontaines D.C.「Starburster」からは、南ロンドンのshameの{5}へ。ただし置き場所は後半で、まず曲の話をすると、ジャングリーなギターのリフにCharlie Steenの投げやりな声が乗る、バンドが最初に書いた曲だという。2014年にパブの上の練習場所で生まれ、歌詞は学校の教科書に書かれたという逸話まで含めて、若さの粗さがそのまま残っている。Fontaines D.C.の緊張感とは別の、ロンドンのポストパンクの初期衝動として聴ける。",
   "## 火曜のStereolabから、反復の源流へ",
   "火曜の反応で一番はっきりしていたのは「Stereolab側がよかった」で、「French Disko」には緊張感があるという感想も残った。そこで{1}は、1972年のケルンのCAN。Jaki Liebezeitのドラムがほとんど機械みたいに正確な脈を刻み、その上をDamo Suzukiの声とギターとキーボードが漂う。Stereolabの反復がどこから来たのかを、ポップな表面を剥がして聴くような曲で、木曜ダイブでStereolab線を太くするときの物差しになる。発散先は半世紀前のドイツだが、戻る糸は火曜の反応に直結している。",
   "## 月曜のシューゲイズから、来週へ橋を架ける",
   "月曜のAlcest「Solar Song」には「これは結構そのままライドじゃないか、良い意味で」という感想が付いた。なら本家のRideの{2}を置くのが一番素直な発散だ。1990年の『Nowhere』の締めで、2本の12弦ギターが渦巻くリフを繰り返し、フィル多めのドラムが前へ押し、最後は弦楽のモチーフだけが残る。Slowdive「Sugar for the Pill」の浮遊感とは違い、こちらはメロディがはっきり歌として立つ。来週シューゲイズを掘るなら、英国側の入口として真ん中に置ける曲だ。",
   "Deafheaven「Heathen」からは、フェニックスのHoly Fawnの{6}へ。静かな歌とドローンから始まって、轟音の壁と叫びへ開いていく約6分で、ブラックメタルとシューゲイズのあいだにある音だ。2022年の『Dimensional Bleed』の先行曲で、同年の春にはDeafheavenのツアーに同行していたというつながりもある。月曜の重い側をもう一段先へ進める発散で、来週のシューゲイズが轟音側へ寄る場合の糸口になる。",
   "## 火曜の夢の質感から、アメリカの歌へ",
   "火曜のBeach House「Master of None」とPortraits Of Tracyの夢みたいな質感からは、Weyes Bloodの{4}へ横へ跳ぶ。Natalie Meringの大きな声が、ピアノと弦とLinnDrumの上でゆっくり開いていく、2019年の『Titanic Rising』の先行曲。アンドロメダ座と銀河にちなんだラブソングで、1970年代のFMラジオみたいな温かさがある。火曜の浮遊感を、バンドの音ではなく一人の歌の大きさで受け直す曲だ。",
   "Blondshell「Kiss City」が保存まで届いた線からは、ノースカロライナのWednesdayの{7}。Karly Hartzmanが、自分の最悪の話を先に全部話してしまう歌を、カントリーの手触りと轟音のギターで歌う。『Rat Saw God』はMy Bloody Valentineを初めて聴いた記憶と南部の景色を重ねたアルバムで、この曲はそのなかでも一番歌として開けている。シューゲイズとカントリーが交差する場所として、来週への橋にもなる。",
   "Westside Cowboy「Don't Throw Rocks」には「ストロークスっぽい」という感想が付いた。そのギターバンドの気持ちよさを、アメリカ側の別の形で受けるとMJ Lendermanの{3}になる。アッシュビルの歌い手が、ラスベガスで浮気がばれた中年男を、乾いたユーモアと伸びるギターソロで描く。Wednesdayのギタリストでもあるので、前の曲と地続きのシーンから出てきた歌としても聴ける。月曜の軽快さが、少し苦い歌に変わる発散だ。",
   "## 締めは、メロディの源流へ",
   "最後はTeenage Fanclub「Sparky's Dream」と火曜のSqueeze「Up The Junction」、どちらも保存や好反応のあったメロディの線から、1974年のBig Starの{8}へ遡る。Alex Chiltonが書いた、ジャングリーなギターと甘いハーモニーのパワーポップで、タイトルはBeach Boys「California Girls」への目配せだという。当時はほとんど売れなかった『Radio City』の曲が、後のギターポップの源流として残った。月・火で刺さったメロディの気持ちよさが、どこから来ているのかを確かめる締め方だ。",
   "今日の9曲は、ニュースでも新譜でもなく、月・火のプレイリストとその反応から跳んだ先だけを並べた。気になる隣の部屋があれば、それが木曜ダイブや来週のテーマの入口になる。"
  ]
 }
},
{
 id: "2026-12-16-extra",
 date: "2026-12-16",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-16-extra.png",
 kind: "extra",
 inThemes: true,
 title: "糸を残して、横へ跳ぶ",
 art: "assets/covers/art-2026-12-16-extra.png",
 jacket: "assets/covers/jacket-2026-12-16-extra.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-16-extra-wide.jpg",
  tall: "assets/bg/bg-2026-12-16-extra-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/34B2VJOm50jQO4YewxVKCB",
 lead: "月・火で刺さったStereolabとサンプリングの線を起点に、ドイツ、ニューヨーク、アイルランドへ横へ跳ぶ9曲。発散の先に、木曜と来週へ戻る糸を残した番外編。",
 tracks: [
  { title: "Come On Let's Go", artist: "Broadcast", album: "The Noise Made By People", year: 2000, country: "UK", note: "Stereolabの暗い従妹", meta: "Stereolabの暗い従妹", url: "https://open.spotify.com/track/2omiaJwimfJMlcM6yw2YmA", duration: 197, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797402612 },
  { title: "Hallogallo", artist: "NEU!", album: "NEU!", year: 1972, country: "Germany", note: "モータリックの原点", meta: "モータリックの原点", url: "https://open.spotify.com/track/4NbIe1w78zaCY3lWZa17ZI", duration: 607, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797402810 },
  { title: "Moody", artist: "ESG", album: "ESG", year: 1981, country: "USA", note: "ハウスの土台", meta: "ハウスの土台になった", url: "https://open.spotify.com/track/6jjxVP7mXgDboCpkICaTvi", duration: 170, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797403418 },
  { title: "Juicy Fruit", artist: "Mtume", album: "Juicy Fruit", year: 1983, country: "USA", note: "Juicyの元ネタ", meta: "Juicyの元ネタ", url: "https://open.spotify.com/track/223kK8LVBwzkk3Ck7Ua0Sk", duration: 353, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797403588 },
  { title: "MAGIC", artist: "Vince Staples, Mustard", album: "RAMONA PARK BROKE MY HEART", year: 2022, country: "USA", note: "Evelyn Kingを引用", meta: "Evelynの声を引用", url: "https://open.spotify.com/track/7jN5Abri3a1crehbnlWa1F", duration: 226, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797403941 },
  { title: "Boadicea", artist: "Enya", album: "The Celts", year: 1987, country: "Ireland", note: "Fugeesの元ネタ", meta: "Fugeesの元ネタ", url: "https://open.spotify.com/track/2AUcU2mCQlEFZpvkfvIM8q", duration: 212, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797404167 },
  { title: "Tugboat", artist: "Galaxie 500", album: "Today", year: 1988, country: "USA", note: "ドリームポップの源流", meta: "ドリームポップの源流", url: "https://open.spotify.com/track/2wSmwBjoS5skbNYAMBi5qG", duration: 237, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797404380 },
  { title: "Horror Head", artist: "Curve", album: "Doppelgänger", year: 1992, country: "UK", note: "シューゲイズとビート", meta: "シューゲイズ×ビート", url: "https://open.spotify.com/track/1SoPOB7wsqbR9wDPU1KapO", duration: 223, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797404618 },
  { title: "Des Goblin", artist: "Gurriers", album: "Come And See", year: 2024, country: "Ireland", note: "ダブリン発ダンスパンク", meta: "Fontainesの隣の熱", url: "https://open.spotify.com/track/3wDKP0WgT24CSeYS79Ye90", duration: 257, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797404841 }
 ],
 more: {
  title: "発散は、糸を切ることじゃない",
  intro: "今週のテーマは「海外を、好きなものを足がかりに掘る週」。月曜は海外インディの入口を並べ、火曜はPortraits Of Tracyの系譜をたどって、Tom Tom ClubとStereolabが保存まで届いた。昨夜はIce Cubeの元ネタからEvelyn \"Champagne\" Kingへ遡る聴き方も生まれた。今日の番外編は、その反応を起点に横へ跳ぶ。新しい曲であることは条件にしない。どの曲も、今週のどこから発散して、木曜や来週のどこへ戻れるかを持っている。",
  body: [
   "## Stereolabの線を、横と源流へ",
   "入口の{0}は、バーミンガムのBroadcast。古いシンセと女性ボーカルという道具立てはStereolabに近いが、明るいラウンジ感より、少し暗くて夢のなかの放送みたいな質感が前に出る。火曜に「Stereolab側がよかった」と答えた線を、同じ英国の隣の部屋へずらす一曲で、木曜ダイブでStereolab側を太くするときの比較対象にもなる。",
   "次は一気に源流へ跳んで、ドイツのNEU!の{1}。約10分、ほとんど変わらない4つ打ちの脈の上を、ギターの雲みたいな層が漂う。Stereolabが1990年代に持ち直したモータリックな反復の原点で、「French Disko」の緊張感がどこから来たのかを、ビートそのものを主役にして聴ける。発散先は1972年のドイツだが、戻る糸は火曜の反応に直結している。",
   "## ビートを種に、引用の往復へ",
   "ニューヨークのESGの{2}は、ベースとパーカッションと声だけに削ぎ落としたファンク。同じEPの「UFO」はヒップホップで500回以上サンプリングされ、「Moody」はハウスDJの定番になった。昨夜の「ヒップホップに引用されがちなアーティストは親和性が高そう」という気づきを、ディスコ側ではなくノーウェイヴ側から確かめる曲で、ビートを種に掘る週の材料にもなる。",
   "Mtumeの{3}は、The Notorious B.I.G.「Juicy」の元ネタ。冷たいシンセベースとドラムマシンの上でTawatha Ageeが柔らかく歌う、1983年のR&B。原曲を知ると、「Juicy」のメロディの気持ちよさがどこから来たのかが分かるし、逆に原曲の余白の多さが、引用される理由そのものだと見えてくる。",
   "Vince StaplesとMustardの{4}は、昨夜聴いたEvelyn \"Champagne\" King「The Show Is Over」を引用している。Ice Cube「You Know How We Do It」と同じ素材が、2022年の西海岸ではもっと乾いて軽い足取りになる。同じ声が時代を変えて鳴るのを聴き比べるのが、この曲の糸口だ。",
   "Enyaの{5}は一番遠くへ跳ぶ曲で、キーボードと幾重にも重ねた声だけの、霧みたいな小品。ところがFugees「Ready or Not」はこの曲をサンプリングして土台にしている。引用されがちな音楽は、ファンクやディスコだけではない、という発散で、ビートの種は意外な場所にも落ちている。",
   "## 来週のシューゲイズへ橋を架ける",
   "Galaxie 500の{6}は、ゆっくりしたテンポと大きなリバーブのなかで、素朴なメロディが浮かぶアメリカのドリームポップ。月曜にSlowdiveとAlcestで触れたシューゲイズの線を、大西洋の反対側の源流へずらす。来週シューゲイズを掘るなら、英国側だけでなくこの緩さも入口になる。",
   "Curveの{7}は逆に、シューゲイズのギターの壁に電子的なビートと太いベースをぶつけた英国の曲。Toni Hallidayの声がノイズのなかを泳ぐ感じは、火曜のStereolabの反復とも、来週のシューゲイズともつながる。ビートとシューゲイズが交差する場所として置いた。",
   "最後はダブリンのGurriersの{8}。月曜に保存まで届いたFontaines D.C.と同じアイルランドのシーンから、ダンスミュージックの影響を強く受けたパンクを持ってきた。歪んだベースと喋るようなボーカルが前に出る、現在の海外インディの熱で締める。月曜の入口から始まった週が、まだ掘っていない隣のバンドへ開いている、という終わり方だ。",
   "今日の9曲は、ニュースでも新譜でもなく、月・火の選曲と反応から跳んだ先ばかりを並べた。発散した先で気になる糸があれば、それが木曜ダイブや来週のテーマの入口になる。"
  ]
 }
},
{
 date: "2026-12-16",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-16.png",
 kind: "noise",
 title: "発売日の棚から、雪と列車",
 art: "assets/covers/art-2026-12-16.png",
 jacket: "assets/covers/jacket-2026-12-16.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-16-wide.jpg",
  tall: "assets/bg/bg-2026-12-16-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/7E2MnOjcHkjdmf1cUshhLq",
 lead: "今日2026.12.16の発売棚から8曲。サバンナの入口、雪の華のリミックス、50周年の銀河鉄道999、北の海峡まで、テーマの外側を横切る水曜のノイズ便。",
 tracks: [
  { title: "どれくらい", artist: "Bialystocks", album: "Savanna", year: 2026, country: "Japan", note: "新作の1曲目", meta: "Savannaの入口", url: "https://open.spotify.com/track/15JgwioS52hM86W3fz1yWt", duration: 209, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797373933 },
  { title: "Bigger Than Big", artist: "Awich, Kohjiya, T-Pablow", album: "Bigger Than Big", year: 2026, country: "Japan", note: "今日発売の共演", meta: "今日発売の共演", url: "https://open.spotify.com/track/6C33IuIYWA4cFalYyUcjpp", duration: 171, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797374142 },
  { title: "No Pasa Nada", artist: "RHYMESTER, SOIL & “PIMP” SESSIONS", album: "No Pasa Nada", year: 2026, country: "Japan", note: "ジャズとラップ", meta: "ジャズとラップ", url: "https://open.spotify.com/track/3VmuX2r1qZiPUhu9iDC217", duration: 249, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797374313 },
  { title: "さんかくしかく", artist: "OAU", album: "さんかくしかく", year: 2026, country: "Japan", note: "結成20周年の新曲", meta: "結成20周年の新曲", url: "https://open.spotify.com/track/3xvP7ZVwx65Us9ltTuQc6k", duration: 249, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797374563 },
  { title: "LEGEND", artist: "CHANMINA", album: "LEGEND", year: 2026, country: "Japan", note: "アルバム表題曲", meta: "表題曲、CDは今日", url: "https://open.spotify.com/track/6skV0ToPcsNwnLLoBb6xDQ", duration: 223, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797374812 },
  { title: "雪の華 - Night Tempo Piano House Remix", artist: "Mika Nakashima, Night Tempo", album: "雪の華 (Night Tempo Piano House Remix)", year: 2026, country: "Japan", note: "2003年の曲を再構築", meta: "雪の華、ハウス化", url: "https://open.spotify.com/track/2DGgmZRWKBIU3PWqsfD2X1", duration: 336, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797375036 },
  { title: "銀河鉄道999 - シン・ミックス", artist: "Godiego", album: "ゴダイゴ The 50th Anniversary EP -Christmas- & シン・ミックスBEST \"GODIEGO Pop Legends : New Mix Selection\"", year: 2026, country: "Japan", note: "50周年の新ミックス", meta: "50周年の新ミックス", url: "https://open.spotify.com/track/6Zupx4e0SfUUkSr9DM2sBq", duration: 217, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797375372 },
  { title: "北の海峡", artist: "彩青", album: "北の海峡", year: 2026, country: "Japan", note: "9枚目のシングル", meta: "彩青、9枚目", url: "https://open.spotify.com/track/3pOeRPjiFFB30m2eD1zFlQ", duration: 266, plays: 0, playDays: 0, loved: false }
 ],
 more: {
  title: "発売日の棚から、雪と列車",
  intro: "水曜はテーマの外側から拾う日。今日2026.12.16は発売が重なっていて、Bialystocksの新作、ゴダイゴの50周年、ちゃんみなのCD発売、雪の華のリミックスが同じ棚に並んでいる。普段の掘り方ではまず並ばない8曲を、発売日という一点だけで束ねた。",
  body: [
   "## 今日の棚から",
   "冒頭の{0}は、Bialystocksが今日出した4枚目のアルバム『Savanna』の1曲目。前作から約2年2カ月ぶりで、報道番組のテーマ曲「一瞬」やアニメのエンディング「言伝」など既発曲を含む全9曲の入口に置かれた新曲だ。アルバムの顔になる1曲目がどういう温度で始まるか、そこだけでも今日聴く理由になる。",
   "{1}も今日発売。Awich、Kohjiya、T-Pablowの3人が並ぶ共演で、2分51秒。声の圧とフロウの切り替えが主役の曲で、メロディを追う耳とは別の場所を刺激する。続く{2}はRHYMESTERとSOIL & “PIMP” SESSIONSの共演で、2026.11.25に出た曲。生バンドのジャズの疾走の上にラップが乗る形で、ビートの手触りという意味では昨日の話とも遠くでつながっている。",
   "{3}はOAUが今日出した新曲。結成20周年を迎えたバンドで、「マルバツじゃ収まらない何か」というメッセージが込められているという。アコースティックな編成の温かさと、20年続けてきたバンドの足取りを聴く1曲。年明けにはビルボードライブ東阪公演も控えている。",
   "## 雪と、列車と、海峡",
   "{4}はちゃんみなのアルバム『LEGEND』の表題曲。配信は2026.11.11で、CDは今日発売。メジャー・デビュー10周年の集大成とされるアルバムの核で、ラップと歌唱の振れ幅が大きい。普段の棚にはまず無い種類の圧を、ノイズとして置く。",
   "{5}は中島美嘉の2003年の「雪の華」を、韓国人プロデューサーNight Tempoがピアノハウスに組み直したリミックスで、今日配信。冬の定番として知られる曲の骨格が、ダンスミュージックの足取りに乗るとどう変わるか。原曲の記憶があるほど、ずらし方が聞こえるはずだ。",
   "{6}はゴダイゴ。デビュー50周年の今日、11年ぶりの新曲4曲入りEP『ゴダイゴ 50th Anniversary EP -Christmas-』と、マスターテープから新たにミックスしたベスト盤が同時発売された。ここに入れたのは、そのベスト盤側の「銀河鉄道999」のシン・ミックス。1979年の曲が50周年の手つきでどう鳴り直すか、列車のジャケはここから来ている。",
   "最後の{7}は彩青の9枚目のシングルで、今日発売。演歌の歌唱と海峡という題材は、今週の海外digの対極にある。ノイズ便の締めとして、聴き慣れた方向から一番遠い場所に置いた。発売日の棚は、好みの地図の外側をそのまま見せてくれる。"
  ]
 }
},
{
 id: "2026-12-15-extra",
 date: "2026-12-15",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-15-extra.png",
 kind: "request",
 title: "同じ手つき、違う声",
 art: "assets/covers/art-2026-12-15-extra.png",
 jacket: "assets/covers/jacket-2026-12-15-extra.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-15-extra-wide.jpg",
  tall: "assets/bg/bg-2026-12-15-extra-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/5TDCtlAhLzHXs7SwShXisj",
 lead: "今日出たKOZの新作で鳴っていたビートの主、Greedy Bairnを追う。本人の友人でもあるビートメイカーの手つきを、声の違うラッパー横断で9曲聴き比べる特集。",
 tracks: [
  { title: "Like a Dream", artist: "KOZ", album: "The Gradation", year: 2026, country: "Japan", note: "Greedy Bairnのビート", meta: "KOZ新作の入口", url: "https://open.spotify.com/track/2Kuz8xb2OdPauZ8ylvksTL", duration: 175, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797289668 },
  { title: "UPSIDE DOWN", artist: "KOZ", album: "The Gradation", year: 2026, country: "Japan", note: "復帰シングル", meta: "復帰シングルのビート", url: "https://open.spotify.com/track/5AKY7FsvlQSVOgUOgRIyUX", duration: 155, plays: 2, playDays: 1, loved: false, lastPlayAt: 1797292476 },
  { title: "おかえり", artist: "KOZ", album: "The Gradation", year: 2026, country: "Japan", note: "Greedy Bairnのビート", meta: "KOZ、2026年作", url: "https://open.spotify.com/track/4scUjs9nAso5Rde9hs0bju", duration: 237, plays: 2, playDays: 1, loved: true, lastPlayAt: 1797292632 },
  { title: "POP MINE", artist: "Qua", album: "FANCY POP STARS", year: 2026, country: "Japan", note: "作曲・制作Greedy Bairn", meta: "Qua、2026年作", url: "https://open.spotify.com/track/6yce2vpxLIqVWOvrz9D9ii", duration: 106, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797292869 },
  { title: "Crush On", artist: "Salvador Mani", album: "Crush On", year: 2025, country: "Japan", note: "制作Greedy Bairn", meta: "ハウスビートの疾走", url: "https://open.spotify.com/track/11Us6Iik1iFbhr41YVK9Z8", duration: 114, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797295651 },
  { title: "Jet it & Go", artist: "IR", album: "DIRTY POP", year: 2023, country: "Japan", note: "作曲Greedy Bairn", meta: "IR、2023年作", url: "https://open.spotify.com/track/0qpExCF5iQB23WdH2CkWuo", duration: 107, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797295766 },
  { title: "TöySrüs (feat. uyuni & Whoopee Bomb)", artist: "Qua", album: "FANCY POP STARS", year: 2026, country: "Japan", note: "作曲・制作Greedy Bairn", meta: "客演2人の掛け合い", url: "https://open.spotify.com/track/5PccbLaR3fMdSO8hAM4KdA", duration: 192, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797295874 },
  { title: "Lolipop - Greedy Bairn Remix", artist: "Qua, Greedy Bairn", album: "LOLIPOPPIN'S (Remixes)", year: 2022, country: "Japan", note: "リミックス", meta: "リミックスの手つき", url: "https://open.spotify.com/track/6vK9sp7zhzbsjDCp05GGLK", duration: 153, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797296067 },
  { title: "Players Note (feat. Kaddy & IR)", artist: "Greedy Bairn", album: "Players Note (feat. Kaddy & IR)", year: 2021, country: "Japan", note: "自名義の曲", meta: "自名義、2021年作", url: "https://open.spotify.com/track/5asxszZFnQ72K7dL3WTB0k", duration: 129, plays: 1, playDays: 1, loved: false, lastPlayAt: 1797296220 }
 ],
 more: {
  title: "ビートメイカーを主語にして聴く",
  intro: "Greedy Bairnは、ラッパーの名前の後ろでビートを作る人。クレジットを辿ると、Qua、Kaddy、IR、Salvador Mani、そしてKOZと、声の違う相手に曲を渡してきた足跡が見える。本人の友人でもある。今日はアーティストではなくビートメイカーを主語にして、同じ手つきが違う声の下でどう鳴るかを聴く9曲。",
  body: [
   "## KOZの新作から",
   "入口は今日2026.12.15に出たKOZ『The Gradation』。13年ぶりのアルバムで、Greedy Bairnは{0}、{1}、{2}の3曲のビートを担当している。{1}は2026.04.24に出た復帰シングルで、アルバムの先触れになった曲。{0}はシングルでも出ていた曲がアルバムの3曲目に収まった形で、今日の号のきっかけそのものだ。{2}は3曲の中で一番長く、約4分。タイトルの通り帰ってきた感じを、ビートの重さと余白の置き方でどう支えているかが聴きどころになる。",
   "KOZは2008年にHIPHOPグループS.T.Mの一員としてデビューし、2010年にDJ PMXのプロデュースで『THE ONE WAY』を出したラッパー。長い空白のあとの復帰作で、若いビートメイカーの音に乗っている、という世代の交差もこの3曲の面白さだ。",
   "## 声が変わると、手つきはどう見えるか",
   "Quaの{3}は1分46秒の短い曲で、アルバム『FANCY POP STARS』収録。作曲と制作の両方にGreedy Bairnの名前がある。Quaはメロディの感覚を前面に出すタイプのラッパーで、短い尺の中でビートがどこまで前に出るか、逆にどこで引くかを見ると、KOZの曲との違いが分かりやすい。",
   "Salvador Maniの{4}は、疾走感と浮遊感のあるハウスビートにラップを乗せた曲として紹介されている。4つ打ち寄りの足取りになると、同じ作り手でも重心の置き方が変わる。IRの{5}も1分47秒と短く、アルバム『DIRTY POP』の中の1曲。短い曲が続く並びでは、イントロの置き方や、曲が終わるタイミングの決め方に手つきが出る。",
   "{6}はuyuniとWhoopee Bombを迎えた掛け合いの曲で、約3分12秒。声が3人分増えると、ビートは交通整理の仕事も引き受ける。誰のパートで音が薄くなり、どこで戻ってくるかを追うと、制作側の判断が見えてくる。",
   "## リミックスと、自名義",
   "{7}は2022年のリミックス。原曲のある曲を組み直す仕事は、ゼロからビートを作るのとは別の手つきで、残すものと捨てるものの選び方に個性が出る。最後の{8}は2021年にGreedy Bairn名義で出た曲で、KaddyとIRを迎えている。今日の並びでIRは2回目、Kaddyはここで初めて声が聞こえる。後ろに控える側だった名前が表に出た一曲で締める。",
   "メロディを追う聴き方では、ビートは伴奏として背景に下がりがちだ。でも作り手を固定して声だけを替えていくと、背景だと思っていたものに輪郭が出てくる。今日の9曲は、その輪郭を確かめるための聴き比べになっている。"
  ]
 }
},
{
 date: "2026-12-15",
 bgSharp: true,
 ornament: "assets/art/motif-2026-12-15.png",
 kind: "dig",
 title: "トレイシーの肖像をたどる",
 art: "assets/covers/art-2026-12-15.png",
 jacket: "assets/covers/jacket-2026-12-15.jpg",
 bg: {
  wide: "assets/bg/bg-2026-12-15-wide.jpg",
  tall: "assets/bg/bg-2026-12-15-tall.jpg"
 },
 url: "https://open.spotify.com/playlist/7M4Shr1Ztmpjb43RyPoA5r",
 lead: "昨日の入口で一番転がったPortraits Of Tracyを掘る。名前の由来、サンプルの元、本人が挙げた愛聴先、共演の新作まで、線をたどる9曲。",
 tracks: [
  {
   title: "Can't Get Over Losing You (feat. Portraits Of Tracy)",
   artist: "The Avalanches",
   album: "No Bad Memories",
   year: 2026,
   country: "Australia",
   note: "Tracy客演の新作",
   meta: "Tracy客演の2026年作",
   url: "https://open.spotify.com/track/32oEEIjEsjx4oB2bMnNYYs",
   duration: 170,
   plays: 1, playDays: 1, loved: false, lastPlayAt: 1797286886
  },
  {
   title: "Master of None",
   artist: "Beach House",
   album: "Beach House",
   year: 2006,
   country: "USA",
   note: "The Partyのサンプル元",
   meta: "The Partyの元ネタ",
   url: "https://open.spotify.com/track/3stWWPN41byqp8loPdy92u",
   duration: 199,
   plays: 1, playDays: 1, loved: false, lastPlayAt: 1797287055
  },
  {
   title: "Portrait of Tracy",
   artist: "Jaco Pastorius",
   album: "Jaco Pastorius",
   year: 1976,
   country: "USA",
   note: "名前の由来",
   meta: "名前の由来、1976年",
   url: "https://open.spotify.com/track/5NBAy2oiS9OIWyAZhklsH2",
   duration: 142,
   plays: 1, playDays: 1, loved: false, lastPlayAt: 1797287255
  },
  {
   title: "Genius Of Love",
   artist: "Tom Tom Club",
   album: "Tom Tom Club",
   year: 1981,
   country: "USA",
   note: "本人が挙げた愛聴先",
   meta: "ビートの系譜の核",
   url: "https://open.spotify.com/track/4NBzFOhtVta7Dk3mWa7jL2",
   duration: 334,
   plays: 5, playDays: 5, loved: true, lastPlayAt: 1797806983
  },
  {
   title: "Up The Junction",
   artist: "Squeeze",
   album: "Cool For Cats",
   year: 1979,
   country: "UK",
   note: "本人が挙げた愛聴先",
   meta: "UK、1979年の物語",
   url: "https://open.spotify.com/track/1zU0kAJdEPyRs4x5gkQQER",
   duration: 191,
   plays: 1, playDays: 1, loved: true, lastPlayAt: 1797287734
  },
  {
   title: "Cars",
   artist: "Gary Numan",
   album: "The Pleasure Principle",
   year: 1979,
   country: "UK",
   note: "本人が挙げた愛聴先",
   meta: "シンセの冷たい疾走",
   url: "https://open.spotify.com/track/4QQEzkxcONBthDLfzqIh9S",
   duration: 239,
   plays: 1, playDays: 1, loved: false, lastPlayAt: 1797287925
  },
  {
   title: "French Disko",
   artist: "Stereolab",
   album: "Refried Ectoplasm [Switched On Volume 2]",
   year: 1995,
   country: "UK",
   note: "LA移住後の衝撃",
   meta: "LAで世界が変わった",
   url: "https://open.spotify.com/track/1zlSbHws6z78V66ju87pwW",
   duration: 216,
   plays: 5, playDays: 4, loved: true, lastPlayAt: 1797683866
  },
  {
   title: "Bad Habit",
   artist: "Steve Lacy",
   album: "Gemini Rights",
   year: 2022,
   country: "USA",
   note: "ビート再現動画の対象",
   meta: "ベースが歌う2022年",
   url: "https://open.spotify.com/track/4k6Uh1HXdhtusDW5y8Gbvy",
   duration: 232,
   plays: 1, playDays: 1, loved: true, lastPlayAt: 1797288380
  },
  {
   title: "Kiss City",
   artist: "Blondshell",
   album: "Blondshell",
   year: 2023,
   country: "USA",
   note: "Tracyに惚れた側",
   meta: "Tracyに惚れた側の曲",
   url: "https://open.spotify.com/track/1YlqPQXvRAUzDYAkqNw89K",
   duration: 144,
   plays: 2, playDays: 2, loved: true, lastPlayAt: 1797402521
  }
 ],
 more: {
  title: "トレイシーの肖像をたどる",
  intro: "Portraits Of Tracyは、ルイジアナ州バトンルージュ出身、現在ロサンゼルス在住のTracy Geneviève Amareのプロジェクト。学校のノートパソコンで作った2023年のコンセプト作『Drive Home』と、その中の「The Party」がバイラルし、2026年7月のEP『Q: From Where Do Our Primal Instincts Originate? A: MTV!』では作詞・演奏・プロデュース・ミックス・マスタリングまで一人で担った。昨日の月曜オープン便で「Caught In A Jam」を入口に置いたら、その日の午後にEPの他曲まで自分で掘っていた。今日はその先。彼女の名前、サンプル、本人が公言している愛聴先、共演相手という、実際に線の引ける隣だけをたどる。",
  body: [
   "## まず、共演の新作から",
   "冒頭の{0}は、オーストラリアのThe Avalanchesが2026年10月に出した4作目『No Bad Memories』の収録曲で、Tracyが客演している。サンプルでコラージュを作るAvalanchesと、サンプルを自分の物語に変えてきたTracyの組み合わせで、ガレージロックみたいなドラムの上を彼女の声が跳ねる。Avalanches側は「2024年に書き始めて2025年に録り直した。彼女は本当に素敵に聞こえる」と語っている。アルバムには細野晴臣や池田亮司も参加していて、Tracyは池田亮司との曲にもう1曲出ている。昨日の入口から一番近い「今」の線がこれ。",
   "## サンプルの元と、名前の由来",
   "{1}は「The Party」のサンプル元。Beach Houseの2006年のデビュー作の曲で、The Weekndも「The Party & The After Party」で同じ曲をサンプルしていた。Tracyの「The Party」は、その系譜をもう一段先へ転がしたものとして聴くと面白い。浮遊するオルガンとVictoria Legrandの声が、彼女の手でラップの疾走に変わる。",
   "{2}は名前の由来そのもの。ジャコ・パストリアスが1976年のソロデビュー作で妻に捧げた、フレットレスベースのハーモニクスだけで描く2分22秒の肖像画。Tracyはこの曲からプロジェクト名を取った。ヒップホップやR&Bでもよくサンプルされてきた曲で、ベースという楽器が主旋律を歌う感覚は、昨日「ベースリフに反応する耳」の話をしていたことともつながる。メロディの物差しとは別の、音と手触りの物差しで聴いてみてほしい1曲。",
   "## 本人が挙げた愛聴先を、3曲",
   "「Caught In A Jam」についてTracy本人が挙げたラブレターの宛先が、Squeeze、Gary Numan、Tom Tom Club、Queenだった。そのうち未聴の3組を置く。{3}はTalking HeadsのChris FrantzとTina Weymouthの別ユニットTom Tom Clubの1981年の曲で、ファンクのグルーヴにラップと合唱が乗る。後年のヒップホップやポップに何度もサンプルされてきた、ビートの系譜の核みたいな曲。{4}はSqueezeの1979年、コーラスを置かずに若い二人の生活が崩れていく物語を3分で歌い切る。メロディの良さと物語の切れ味が同居していて、UKのポップソングライティングの見本みたいな曲。{5}はGary Numanの1979年、シンセサイザーのリフが冷たく疾走する。車の中だけが安全だという歌詞の孤独と、機械的なビートの気持ちよさが同居している。Tracyのキーターとシンセの使い方は、この辺の血を引いている。",
   "## ロサンゼルスで世界が変わった",
   "{6}はStereolab。Tracyはロサンゼルスへ移ってからBeach BoysとStereolabに夢中になり、「世界が変わった」と語っている。フランス語の歌とモータリックな反復、オルガンの持続音。EPのサイケでスペーシーな質感はここから来ている。昨日「みんな音が良い」と言っていた耳に、音の作り方そのものが面白い1曲として置く。",
   "## ビートを作る側の系譜と、惚れた側",
   "{7}はSteve Lacy。TracyはYouTubeでMadlibやSteve Lacyなど影響元のビートを再現する動画で知られていった。ベースラインが歌い、ギターが合いの手を入れるこの曲は、サウンドとビートの手触りで好きになる入口としてちょうどいい。最後の{8}はBlondshell。KEXPのポッドキャストで「最近Portraits Of Tracyに惚れた」と語り、「Royal Courts (Great Misfortune)」の左折の多さを掘り下げていた側の人。2023年のデビュー作のこの曲は、2分23秒でギターが荒れて歌詞が剥き出しになる。掘る線は、影響元だけじゃなく、同じものに惚れた同世代からも引ける。",
   "今日の9曲は、昨日の「海外を、好きなものを足がかりに掘る週」の火曜ディグ便。気になった線が1本でも残れば、木曜のダイブ便や来週のシューゲイズの週へつながっていく。"
  ]
 }
},
{
id: "2026-12-14-extra", date: "2026-12-14", bgSharp: true,
ornament: "assets/art/motif-2026-12-14-extra.png", kind: "request", title: "pop, pop, pop music",
art: "assets/covers/art-2026-12-14-extra.png",
jacket: "assets/covers/jacket-2026-12-14-extra.jpg?v=2",
bg: { wide: "assets/bg/bg-2026-12-14-extra-wide.jpg", tall: "assets/bg/bg-2026-12-14-extra-tall.jpg"},
url: "https://open.spotify.com/playlist/1aNRwZz6hwPVsMZwAtgk5A",
lead: "少年ナイフを聴きたい、という今日の一言から。カート・コバーンが愛した大阪のポップと、Nirvanaのポップな側面を往復する10曲。授業の原点から転がってきた番外編。",
tracks: [
{ url: "https://open.spotify.com/track/4D0wQe7yfxp31A3FWugzQp", duration: 160, title: "Twist Barbie", artist: "Shonen Knife", year: 2026, country: "Japan", album: "Let's Knife Re-Cut", note: "1992年の曲の再録", meta: "コバーンが演奏した曲", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797233897},
{ url: "https://open.spotify.com/track/2SHTKB8YYlawTGIuJ2b2ok", duration: 168, title: "About A Girl", artist: "Nirvana", year: 1989, country: "USA", album: "Bleach", note: "初期のポップな核", meta: "Bleachのポップな核", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797234057},
{ url: "https://open.spotify.com/track/6gYlmiXeUT61Zj1n7KW8FB", duration: 161, title: "Flying Jelly Attack", artist: "Shonen Knife", year: 2026, country: "Japan", album: "Let's Knife Re-Cut", note: "1992年の曲の再録", meta: "ゼリーの襲撃", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797234226},
{ url: "https://open.spotify.com/track/0brL7VMo7onJJTGMSdajic", duration: 114, title: "Molly's Lips", artist: "Nirvana", year: 1992, country: "USA", album: "Incesticide", note: "ヴァセリンズのカバー", meta: "ヴァセリンズのカバー", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797234388},
{ url: "https://open.spotify.com/track/0jGYjUpOTf8P0iaqUg8VSK", duration: 177, title: "バナナチップス", artist: "Shonen Knife", year: 1998, country: "Japan", album: "HAPPY HOUR", note: "奈良美智ジャケのアルバム", meta: "奈良美智ジャケの号", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797234503},
{ url: "https://open.spotify.com/track/0jltYdHf56wzmdPmy1wR70", duration: 237, title: "Riding On The Rocket（ロケットにのって）", artist: "Shonen Knife", year: 2026, country: "Japan", album: "Let's Knife Re-Cut", note: "1992年の曲の再録", meta: "ロケットにのって", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797234680},
{ url: "https://open.spotify.com/track/0nKxQeKar9oFerIGJ8H3nc", duration: 235, title: "Top Of The World", artist: "Shonen Knife", year: 1994, country: "Japan", album: "If I Were A Carpenter", note: "カーペンターズのカバー", meta: "カーペンターズのカバー", plays: 4, playDays: 3, loved: false, lastPlayAt: 1797467226},
{ url: "https://open.spotify.com/track/0TJ8gTy7FJtsNDI4hgUhW7", duration: 222, title: "Osaka Rock City", artist: "Shonen Knife", year: 2012, country: "Japan", album: "Pop Tune", note: "大阪へのラブレター", meta: "大阪へのラブレター", plays: 2, playDays: 2, loved: false, lastPlayAt: 1797337315},
{ url: "https://open.spotify.com/track/4CeeEOM32jQcH3eN9Q2dGj", duration: 302, title: "Smells Like Teen Spirit", artist: "Nirvana", year: 1991, country: "USA", album: "Nevermind", note: "1991年の宿題曲", meta: "1991年の宿題曲", plays: 2, playDays: 2, loved: false, lastPlayAt: 1797337537},
{ url: "https://open.spotify.com/track/1e2muf2wvXgs9xiszwpfvA", duration: 196, title: "Pop Tune", artist: "Shonen Knife", year: 2012, country: "Japan", album: "Pop Tune", note: "題名そのままの宣言", meta: "題名そのままの宣言", plays: 2, playDays: 2, loved: false, lastPlayAt: 1797337840}
],
more: {
title: "pop, pop, pop music",
intro: "少年ナイフは1981年12月29日に大阪で結成された3人組で、山野直子が40年以上フロントマンと作詞作曲を担ってきた。日常で「面白い」「かわいい」「美味しい」と感じた言葉をノートに書き留め、そこから歌詞を伸ばす作り方が、そのまま音になっている。カート・コバーンはその音楽を「pop, pop, pop music」と繰り返して愛し、1991年のUKツアーと1993年のUSツアーに少年ナイフを招いた。この番外編は、その交流を軸に少年ナイフとNirvanaを往復する10曲。",
body: [
"## コードを教えてもらって、本当に演奏した曲から",
"冒頭の{0}は、1992年のアルバムLet's Knifeの曲で、ここでは2026年の再録盤Let's Knife Re-Cutの版を入れた。2分40秒、バービー人形をねじるみたいな速さで駆け抜けるポップパンクで、少年ナイフの「かわいいもの」と「うるさいギター」が同じ速度で走る感じがよく出ている。山野直子が2022年にDavid HoenigmanのIndie Rock授業へゲストで来たときの記録によると、カート・コバーンはシークレットライブでこの曲を演りたいと言い、山野直子にギターコードを教えてもらってすぐ覚え、本当に演奏した。静かで優しく、深い青い目の純粋な人だった、というのが山野直子の証言で、破滅型ロックスターのイメージより、好きなものに素直にときめく人の姿が浮かぶ。",
"続く{1}はNirvanaの1stアルバムBleach（1989年）の中でも際立ってポップな曲。重いグランジの土台の上に、ビートルズ直系みたいなメロディが乗っている。コバーンが少年ナイフに惹かれた理由は、たぶんここにある。うるさい音楽の中に、どうしても消えないポップの芯があること。{2}のゼリーの襲撃も同じで、食べ物の名前を叫ぶだけの歌詞に、ラモーンズ直系の疾走が付く。意味の軽さと音の本気さが同居しているのが少年ナイフの発明だと思う。",
"## カバーがつなぐ系譜",
"{3}はスコットランドのヴァセリンズのカバーで、1990年のBBCピールセッション録音。2分弱、コバーンが「世界で一番のソングライター」とまで言ったユージン・ケリーの曲を、嬉しそうに速く演奏している。好きなバンドの曲を自分でも演ってしまう、という点で、{0}のエピソードとまったく同じ仕草だ。{4}は1998年のHAPPY HOURから。ジャケットは奈良美智が描き、まだ無名だった奈良とはFAXでやり取りしたという話がゲスト講義の質疑応答に残っている。バナナチップスという食べ物の歌で、ジャケのバナナはここから取った。{5}はロケットに乗る歌で、Let's Knifeの曲の中でもスケールが大きい。宇宙へ行くという子どもの空想を、大人の演奏力でまっすぐやる。",
"{6}はカーペンターズのトリビュート盤If I Were A Carpenter（1994年）への収録曲で、後に映画ワイルド・スピードX3 TOKYO DRIFTでも使われた。原曲の柔らかいハーモニーを、歪んだギターとまっすぐな歌で塗り替えているのに、曲の幸福感はそのまま残る。少年ナイフがやると、カバーは「自分のものにする」というより「好きなものを自分の速度で走らせる」ことになる。",
"## 大阪から世界へ、そして宿題の曲",
"{7}は2012年のPop Tune収録で、大阪へのラブレター。1980年代に大阪のローカルシーンから出て、Kレコーズのカルヴィン・ジョンソンに見出され、アメリカで演奏し、Nirvanaとツアーを回り、2019年には年の半分を海外で過ごしていたバンドが、地元の名前をそのままタイトルにして歌う。ゲスト講義で山野直子は、海外の観客と日本の観客の差はこの20年であまりなくなった、大阪はジョークへの反応が良く東京は洗練されている、と答えていた。",
"{8}は説明不要の1991年の曲で、2020年春のIndie Rock授業では1991年の週の宿題プレイリストに入っていた。あの授業がojimpo musicの原点だったと気づいた日に、この曲を番外編へ入れるのは筋が通っている。静と動の往復、サビで全部が開ける感じは、少年ナイフのポップとは正反対の方法で同じ「開ける」感覚を作っている。締めの{9}は題名そのまま、ポップな曲を作るという宣言みたいな歌。1983年の1stアルバムBurning Farmは日本語中心で、コバーンが愛したのもその盤だった。言葉が分からなくても伝わるポップさが、40年以上続く理由なのだと思う。",
"## この番外編の経緯",
"2026.12.14、2020年春に受けたDavid HoenigmanのIndie Rock授業がojimpo musicの原点だったと気づき、感謝メールを送った。その流れで、先生が2022年に少年ナイフの山野直子をゲストに招いた記録を読み、「少年ナイフ、ojimpo musicで聴きたいかも。ニルヴァーナに絡めてもいいし」というリクエストになった。テーマ週の号とは別に、Catalogの番外編として発行する。"
]
}
},
{
date: "2026-12-14", bgSharp: true,
ornament: "assets/art/motif-2026-12-14.png", kind: "intro", title: "足がかりから、海外へ",
art: "assets/covers/art-2026-12-14.png",
jacket: "assets/covers/jacket-2026-12-14.jpg",
bg: { wide: "assets/bg/bg-2026-12-14-wide.jpg", tall: "assets/bg/bg-2026-12-14-tall.jpg"},
url: "https://open.spotify.com/playlist/3WMv2cUzD0m2pmeXIowcCH",
lead: "今週のテーマは「海外を、好きなものを足がかりに掘る週」。保存まで届いた海外の曲を足がかりに、まだ聴いていない隣の部屋を、足がかりと交互に9曲のぞいてみる月曜の入口。",
tracks: [
{ url: "https://open.spotify.com/track/2gBHfUuzqb4JP662SOIX7O", duration: 228, title: "Nurse!", artist: "bar italia", year: 2023, country: "UK", album: "Tracey Denim", note: "保存まで届いた足がかり", meta: "保存まで届いた足がかり", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797201179},
{ url: "https://open.spotify.com/track/43cAeXFkMQvARz9NDqXPTf", duration: 298, title: "this is my california", artist: "mary in the junkyard", year: 2024, country: "UK", album: "this is my california", note: "Trooper Saluteの近傍", meta: "Trooperの隣", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797201407},
{ url: "https://open.spotify.com/track/04cJ1hFXt4ouGCnm7n74Ke", duration: 182, title: "Don't Throw Rocks", artist: "Westside Cowboy", year: 2026, country: "UK", album: "So Much Country ‘Till We Get There", note: "マンチェスターの新鋭", meta: "マンチェスターの新鋭", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797201706},
{ url: "https://open.spotify.com/track/09ttHg3ZNVgDlYBZa1ZBw0", duration: 221, title: "Starburster", artist: "Fontaines D.C.", year: 2024, country: "Ireland", album: "Romance", note: "保存まで届いた疾走", meta: "保存まで届いた疾走", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797201888},
{ url: "https://open.spotify.com/track/7dxizz58rFUUPFSnnpNN1C", duration: 253, title: "Caught In A Jam", artist: "Portraits Of Tracy", year: 2026, country: "USA", album: "Q: From Where Do Our Primal Instincts Originate? A: MTV!", note: "Trooper Salute近傍の首位", meta: "Trooper近傍の首位", plays: 2, playDays: 1, loved: true, lastPlayAt: 1797225600},
{ url: "https://open.spotify.com/track/1tpjZwsodyFBEo6kxrxLQr", duration: 197, title: "Sparky's Dream", artist: "Teenage Fanclub", year: 1995, country: "UK", album: "Grand Prix", note: "対バンの線の先", meta: "対バンの線の先", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797202364},
{ url: "https://open.spotify.com/track/0eVz3hV2xOXdneGpnWDFpb", duration: 271, title: "Sugar for the Pill", artist: "Slowdive", year: 2017, country: "UK", album: "Slowdive", note: "保存済みの橋", meta: "保存済みの橋", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797202562},
{ url: "https://open.spotify.com/track/6KuH3nAvDE4UuIz5geUQkA", duration: 303, title: "Heathen", artist: "Deafheaven", year: 2025, country: "USA", album: "Lonely People With Power", note: "保存済みの足がかり", meta: "保存済みの足がかり", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797202833},
{ url: "https://open.spotify.com/track/02TfEK4pbzgVlrB5mSMTCP", duration: 324, title: "Solar Song", artist: "Alcest", year: 2010, country: "France", album: "Écailles de lune", note: "未聴のブラックゲイズ", meta: "未聴のブラックゲイズ", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797203136}
],
more: {
title: "足がかりから、海外へ",
intro: "2026.12.14の週のテーマは「海外を、好きなものを足がかりに掘る週」。国内オルタナロックはある程度聴いていて、好きになれるけど全く触れていないものはあまり残っていない。一方で海外はそもそも聴いていないから、まだまだ出会える余地がある。すでに好きなものを足がかりに掘っていって、少しでも気に入ったものがあればだいぶ良いディグになる、という本人の言語化が今週の出発点。文化的な距離の大きい方向は刺さらなかったので、今週は英米・欧州インディー／オルタナという親和性の高い範囲で掘る。月曜はその入口として、足がかりと、その隣にいる未聴の人たちを並べた9曲。",
body: [
"## 足がかりは、もう保存まで届いている",
"冒頭の{0}は、土曜の番外編で初聴から保存まで届いたbar italia。ロンドンの3人組で、気だるい歌とざらついたギターが重なるこの曲が、今週の最初の足がかりになる。続く{1}はTrooper Saluteの近傍にいたmary in the junkyard。ロンドンの実験的ロックの3人組で、クラシックの素養を持つメンバーがいる。2024年のこのシングルは、夢の中のカリフォルニアではなく自分の夢を見つける歌で、柔らかい歌声と深いベースラインが静かに広がる。{2}はマンチェスターのWestside Cowboyで、mary in the junkyardの前座も務めたことがある。きらめきと叫びを行き来するギターの音色が、若いバンドの勢いそのままに前に出る。",
"## 疾走の系譜と、近傍の首位",
"{3}はFontaines D.C.の「Starburster」で、こちらも初聴から保存まで届いた足がかり。息継ぎの音までリズムにしたような疾走感がある。{4}はTrooper Salute近傍で類似度が一番高かったPortraits Of Tracy。ルイジアナ出身でロサンゼルス在住のマルチインストゥルメンタリストが一人で作るプロジェクトで、2026年のEPからのこの曲は、跳ねるシンセと太いベースラインの上を早口の歌が転がり、後半でグランジ寄りの展開に変わる。ジャンルの境目を平気で跨ぐ作りが、国内の領地とは違う角度から刺さるかどうか。",
"## 対バンの線と、シューゲイズの橋",
"{5}はTeenage Fanclubの1995年の代表曲。Rideやスピッツ、羊文学と同日に名前が並ぶ対バンの線の先にいた一組で、ギターポップの王道の気持ちよさがある。{6}はSlowdiveの2017年の曲で、保存済みの橋。轟音ではなく、浮遊するギターと歌声の層で聴かせるシューゲイズの静かな側。{7}はDeafheavenの2025年の曲で、こちらも保存済みの足がかり。ブラックメタルとシューゲイズの境目にいるバンドの、重さと美しさが同居する音。締めの{8}は、その先にいるAlcest。フランスのブラックゲイズの先駆けで、2010年のアルバム『Écailles de lune』の中でも穏やかなほうの一曲。重ねた歌声が空へ抜けていくような質感で、今週の掘り進む先の見本として置いた。",
"9曲のうち、未聴のアーティストはmary in the junkyard、Westside Cowboy、Portraits Of Tracy、Alcestの4組。足がかりの曲と交互に置いたので、知らない曲が続いて疲れる並びにはしていない。気になる曲があれば火曜にその隣を掘り、「今は分からない」曲は保留のまま置いておく。判断は急がなくていい。"
]
}
},
{
id: "2026-12-12-extra",
date: "2026-12-12", bgSharp: true,
ornament: "assets/art/motif-2026-12-12-extra.png", kind: "extra", title: "市原までの103分",
art: "assets/covers/art-2026-12-12-extra.png",
jacket: "assets/covers/jacket-2026-12-12-extra.jpg",
bg: { wide: "assets/bg/bg-2026-12-12-extra-wide.jpg", tall: "assets/bg/bg-2026-12-12-extra-tall.jpg"},
url: "https://open.spotify.com/playlist/64akc1ql9uyFruZxNHjFNK",
lead: "草加から市原へ、一人で集中して聴ける土曜の朝の103分。出発の覚醒から湾岸の推進力、系譜の掘り下げを経て、自転車への切り替えの開放感まで。",
tracks: [
{ url: "https://open.spotify.com/track/01Wc6RiaghdtkpJXV9WmAj", duration: 251, title: "見知らぬ糸", artist: "SPITZ", year: 2026, country: "Japan", album: "見知らぬ糸", note: "出発のアンカー", meta: "出発のアンカー", plays: 3, playDays: 3, loved: false, lastPlayAt: 1797805179},
{ url: "https://open.spotify.com/track/6oSMcbm3LKdqMr1oJH0SqU", duration: 156, title: "ジャージ", artist: "サバシスター", year: 2022, country: "Japan", album: "鯖ノ壱", note: "ブランデー戦記の隣", meta: "ブランデーの隣", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797026784},
{ url: "https://open.spotify.com/track/6QlBJnSLWIZ6eFSWYevBW6", duration: 210, title: "サラダボウル", artist: "Aooo", year: 2024, country: "Japan", album: "Aooo", note: "ブランデー戦記の近傍", meta: "ブランデーの近傍", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797026941},
{ url: "https://open.spotify.com/track/2NiM0Zoxu0knDbJOARicU1", duration: 264, title: "tryna", artist: "Laura day romance", year: 2026, country: "Japan", album: "tryna/地下鉄", note: "今いちばん熱い", meta: "今いちばん熱い", plays: 27, playDays: 8, loved: true, lastPlayAt: 1797771445},
{ url: "https://open.spotify.com/track/2gBHfUuzqb4JP662SOIX7O", duration: 228, title: "Nurse!", artist: "bar italia", year: 2023, country: "UK", album: "Tracey Denim", note: "Double Virgoの隣", meta: "海外の新規枠", plays: 2, playDays: 2, loved: true, lastPlayAt: 1797201179},
{ url: "https://open.spotify.com/track/09ttHg3ZNVgDlYBZa1ZBw0", duration: 221, title: "Starburster", artist: "Fontaines D.C.", year: 2024, country: "Ireland", album: "Romance", note: "高速の推進力", meta: "高速の推進力", plays: 2, playDays: 2, loved: true, lastPlayAt: 1797201888},
{ url: "https://open.spotify.com/track/7b5ZmnRg42LXGAprG0q9hs", duration: 228, title: "オシャレ大作戦", artist: "ネクライトーキー", year: 2018, country: "Japan", album: "ONE!", note: "ブランデー戦記の近傍", meta: "ブランデーの近傍", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797027867},
{ url: "https://open.spotify.com/track/4aZkww5Rhpfuvzmd50yQaQ", duration: 226, title: "内緒", artist: "UNFAIR RULE", year: 2024, country: "Japan", album: "ひとりごと", note: "Laura day romanceの近傍", meta: "Lauraの近傍", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797028095},
{ url: "https://open.spotify.com/track/67ZjPP9Jol63IuJduIx0uv", duration: 216, title: "サブリナ", artist: "家入レオ", year: 2012, country: "Japan", album: "LEO", note: "絶対好き枠", meta: "絶対好き枠", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797028322},
{ url: "https://open.spotify.com/track/5RbV7Ps6HM2tBbxTd3FnDh", duration: 273, title: "水星", artist: "DAOKO", year: 2015, country: "Japan", album: "DAOKO", note: "リズムの覚醒", meta: "リズムの覚醒", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797028538},
{ url: "https://open.spotify.com/track/4wOgBRh7btZbfiERDDYweM", duration: 269, title: "恋におちたら", artist: "Crystal Kay", year: 2005, country: "Japan", album: "恋におちたら", note: "橋候補から", meta: "橋候補から", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797028813},
{ url: "https://open.spotify.com/track/4REdESsPwdig5dM8wwn3bH", duration: 262, title: "ミカヅキ", artist: "さユり", year: 2017, country: "Japan", album: "ミカヅキの航海", note: "絶対好き枠", meta: "絶対好き枠", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797029082},
{ url: "https://open.spotify.com/track/006u4CXVO2cusq08RrMElQ", duration: 332, title: "10月無口な君を忘れる", artist: "あたらよ", year: 2021, country: "Japan", album: "10月無口な君を忘れる", note: "絶対好き枠の首位", meta: "絶対好き枠首位", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797029345},
{ url: "https://open.spotify.com/track/43EeCJAnw8N3iDOlWdqAa3", duration: 263, title: "鬼ヶ島", artist: "Bialystocks", year: 2026, country: "Japan", album: "Savanna", note: "別日リピート組", meta: "別日リピート組", plays: 2, playDays: 2, loved: false, lastPlayAt: 1797566293},
{ url: "https://open.spotify.com/track/24LdCqA8eGxtKGKaxFhSpO", duration: 237, title: "Bilemedim Ki", artist: "Derya Yıldırım & Grup Şimşek", year: 2025, country: "Turkey", album: "Yarın Yoksa", note: "感想のあった曲", meta: "感想のあった曲", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797029942},
{ url: "https://open.spotify.com/track/5RnlUyTKgmd7V6tXdQcKVK", duration: 119, title: "Ready or Not Here I Come (Can't Hide from Love)", artist: "The Delfonics", year: 1969, country: "USA", album: "The Sound Of Sexy Soul", note: "系譜の元ネタ", meta: "系譜の元ネタ", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797030179},
{ url: "https://open.spotify.com/track/3vZO25GdYuqFrR1kzZADnp", duration: 227, title: "Ready or Not", artist: "Fugees", year: 1996, country: "USA", album: "The Score", note: "系譜の先", meta: "系譜の先", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797030299},
{ url: "https://open.spotify.com/track/7egrIESpqX43G3r54eD14b", duration: 208, title: "Pastime Paradise", artist: "Stevie Wonder", year: 1976, country: "USA", album: "Songs In The Key Of Life", note: "系譜dig候補", meta: "系譜dig候補", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797030527},
{ url: "https://open.spotify.com/track/0s1nGaLTeCvTl3if7sllIG", duration: 176, title: "Feather", artist: "Nujabes", year: 2005, country: "Japan", album: "Modal Soul", note: "ジャズ軸のアンカー", meta: "ジャズ軸", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797030735},
{ url: "https://open.spotify.com/track/7Aflm6F9jMApKat1tjvhxT", duration: 352, title: "光るとき", artist: "羊文学", year: 2022, country: "Japan", album: "our hope", note: "集中の山場", meta: "集中の山場", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797030911},
{ url: "https://open.spotify.com/track/1ZIhuqlZhs9iJGxiG66UPV", duration: 235, title: "slowboat", artist: "Homecomings", year: 2024, country: "Japan", album: "see you frail angel. sea adore you.", note: "別日リピート組", meta: "別日リピート組", plays: 2, playDays: 2, loved: false, lastPlayAt: 1797472956},
{ url: "https://open.spotify.com/track/27udJcfu06TvbbOpgfxIlw", duration: 245, title: "金木犀の夜", artist: "きのこ帝国", year: 2018, country: "Japan", album: "タイム・ラプス", note: "夜明け前の残り香", meta: "夜明け前の残り香", plays: 2, playDays: 2, loved: true, lastPlayAt: 1797497022},
{ url: "https://open.spotify.com/track/1xRYcOjkWUT0p9juSMqjcG", duration: 217, title: "Intentions", artist: "宇多田ヒカル", year: 2026, country: "Japan", album: "Intentions", note: "別日リピート組", meta: "別日リピート組", plays: 3, playDays: 3, loved: false, lastPlayAt: 1797813546},
{ url: "https://open.spotify.com/track/1ZcyDDA4S9BQxJaVQNiKQ1", duration: 184, title: "Musica", artist: "Brandy Senki", year: 2022, country: "Japan", album: "Musica", note: "到着前のギア上げ", meta: "到着前のギア上げ", plays: 15, playDays: 7, loved: false, lastPlayAt: 1797807977},
{ url: "https://open.spotify.com/track/08WMcRBYuUEzTnbQ5v9wuq", duration: 265, title: "ら･ら･ら", artist: "大黒摩季", year: 1995, country: "Japan", album: "LA.LA.LA", note: "橋候補から", meta: "橋候補から", plays: 2, playDays: 1, loved: false, lastPlayAt: 1797034878},
{ url: "https://open.spotify.com/track/3KyXkORcoKrjWi0ig3jSef", duration: 313, title: "ひとつだけ", artist: "矢野顕子", year: 1980, country: "Japan", album: "ごはんができたよ", note: "到着の開放感", meta: "到着の開放感", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797033116}
],
more: {
title: "市原までの103分",
intro: "2026.12.12の土曜の朝、草加の自宅から市原まで車で移動し、その後自転車に乗るための番外編。一人運転で集中して聴ける前提なので、疲労時の低認知負荷な既知曲だけの構成にはせず、新規開拓と系譜の掘り下げを主役に置いた。26曲・約103分で、到着頃に一区切りつく長さ。",
body: [
"## 出発の覚醒",
"序盤は目を覚ます組み立て。{0}は直近で別日に繰り返し聴かれているスピッツの新しめの曲で、出発のアンカーとして置いた。続く{1}はブランデー戦記の近傍で最上位に出ていたサバシスターの初期曲、短く荒いギターロックで一気に速度が上がる。{2}は同じくブランデー戦記の近傍のAooo、跳ねるリズムとコーラスの掛け合いが朝の頭にちょうどいい刺激になる。{3}は今いちばん熱いLaura day romanceの新曲で、サビがちゃんと盛り上がるポップとオルタナのバランスが、高速に乗る頃の推進力になるはず。",
"## 湾岸の推進力",
"中盤の前半は新規開拓の山。{4}は別日リピートしたDouble Virgoの隣にいたbar italia、ロンドンの3人組で、気だるい歌とざらついたギターが重なる。{5}はアイルランドのFontaines D.C.、息継ぎの音までリズムにしたような疾走感で、運転の集中と相性がいい。{6}はブランデー戦記の近傍からネクライトーキー、明るく跳ねるバンドサウンド。{7}はLaura day romanceの近傍のUNFAIR RULEで、まっすぐなギターロック。{8}は絶対好き枠に入っていた家入レオのデビュー曲で、10代の声の切れ味が今の耳にどう響くか。{9}はDAOKOの代表曲、水星のリズムの気持ちよさは運転向き。{10}は橋候補からCrystal Kay、m-floの領地と宇多田ヒカルの領地のあいだにある歌声。{11}は絶対好き枠のさユり、弾き語りからバンドへ開いていく展開を味わう曲。{12}は絶対好き枠の首位だったあたらよの代表曲で、5分半のバラードを集中して聴けるのは一人運転ならでは。",
"## 系譜を掘る",
"中盤の後半は元ネタと先を並べる掘り下げ。{13}は別日リピートしたBialystocks、ジャズとソウルの素養がにじむ歌もの。{14}は感想で「ちょっと今風でかっこいい」と反応のあったDerya Yıldırım & Grup Şimşek、トルコのサイケとファンクの混ざり方が運転の景色を変える。{15}から{16}は系譜のペアで、The Delfonicsの1969年のソウルが、Fugeesの1996年のヒップホップにどう姿を変えたかを続けて聴く。{17}はCoolioの元ネタ側として系譜dig候補に挙がっていたStevie Wonderで、弦のうねりが冬の朝に合う。{18}はジャズ／ヒップホップ軸のアンカーとしてNujabes、短く軽やかに景色を流す。",
"## 到着と切り替え",
"終盤は集中から開放へ。{19}は羊文学の6分弱、轟音と静けさの振幅が大きい山場。{20}は別日リピートしたHomecomingsで速度を落とし、{21}はきのこ帝国の夜の曲で、明けていく空との境目に置いた。{22}は別日リピート組の宇多田ヒカル、{23}はヘビロテ中のブランデー戦記で到着前にもう一度ギアを上げる。{24}は橋候補から大黒摩季、声の太さで自転車への切り替えの背中を押す。締めの{25}は矢野顕子のピアノと歌、到着して車を降りる頃の開放感に寄せて終わる。"
]
}
},
{
id: "2026-12-11-extra-2",
date: "2026-12-11", bgSharp: true,
ornament: "assets/art/motif-2026-12-11-extra-2.png", kind: "extra", title: "あいだにいる人たち",
art: "assets/covers/art-2026-12-11-extra-2.png",
jacket: "assets/covers/jacket-2026-12-11-extra-2.jpg?v=2",
bg: { wide: "assets/bg/bg-2026-12-11-extra-2-wide.jpg", tall: "assets/bg/bg-2026-12-11-extra-2-tall.jpg"},
url: "https://open.spotify.com/playlist/2BddeesKvTV0mI5V5kwUxF",
lead: "好きな領地と領地のあいだに、まだ聴いていない人たちがいる。Discover Mapが見つけた候補10組を、なぜ好きそうなのかの根拠と一緒に一曲ずつ聴いてみる番外編。",
heard: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
tracks: [
{ url: "https://open.spotify.com/track/7lncoC6OYbsvQIHItcDryl",
duration: 289, title: "天使さん", artist: "rubens", year: 2024, country: "Japan", album: "天使さん", note: "tiny yawnの隣人", meta: "tiny yawnの隣人", plays: 4, playDays: 3, loved: false, lastPlayAt: 1797498314},
{ url: "https://open.spotify.com/track/7tGBp2myJBSbzSSja17np0",
duration: 215, title: "メトロポリタン", artist: "なきごと", year: 2023, country: "Japan", album: "NAKIGOTO,", note: "yonigeとLauraの間", meta: "yonigeとLauraの間", plays: 2, playDays: 1, loved: false, lastPlayAt: 1796980540},
{ url: "https://open.spotify.com/track/0aaZG5azeJei81A2WptwC8",
duration: 189, title: "拝啓、少年よ", artist: "Hump Back", year: 2018, country: "Japan", album: "拝啓、少年よ", note: "橋候補の常連", meta: "橋候補の常連", plays: 2, playDays: 1, loved: false, lastPlayAt: 1796980756},
{ url: "https://open.spotify.com/track/4ar4H8F1RB994QWHReqb1a",
duration: 316, title: "Unreachable", artist: "yuragi", year: 2018, country: "Japan", album: "Still Dreaming, Still Deafening", note: "国内シューゲの要", meta: "国内シューゲの要", plays: 2, playDays: 1, loved: false, lastPlayAt: 1796980946},
{ url: "https://open.spotify.com/track/6JkG5JP89A9QiVz4SyW68u",
duration: 211, title: "鯨骨群衆", artist: "揺れるは幽霊", year: 2024, country: "Japan", album: "鯨骨群衆", note: "kurayamisakaの近傍", meta: "kurayamisakaの近傍", plays: 2, playDays: 1, loved: true, lastPlayAt: 1796981261},
{ url: "https://open.spotify.com/track/3mqX1yPWmXSm0ipVYxTB76",
duration: 216, title: "惑星", artist: "a子", year: 2024, country: "Japan", album: "GENE", note: "DAOKOの隣人", meta: "DAOKOの隣人", plays: 2, playDays: 1, loved: true, lastPlayAt: 1796981472},
{ url: "https://open.spotify.com/track/4OCBHqtgfVt8q897xxVTCZ",
duration: 213, title: "19才", artist: "ちゃくら", year: 2023, country: "Japan", album: "19才", note: "ブランデー戦記の隣", meta: "ブランデー戦記の隣", plays: 2, playDays: 1, loved: true, lastPlayAt: 1796981700},
{ url: "https://open.spotify.com/track/1uWfB7ztQBeUdItdo8tQfK",
duration: 281, title: "future nova", artist: "School Food Punishment", year: 2010, country: "Japan", album: "future nova/after laughter", note: "橋候補の首位", meta: "橋候補の首位", plays: 2, playDays: 1, loved: false, lastPlayAt: 1796981914},
{ url: "https://open.spotify.com/track/3Q9Q02GrP0z93xH6vEzn5z",
duration: 233, title: "想像の雨", artist: "siraph", year: 2016, country: "Japan", album: "siraph", note: "元SFPの2人がいる", meta: "元SFPの2人がいる", plays: 2, playDays: 1, loved: false, lastPlayAt: 1796982201},
{ url: "https://open.spotify.com/track/3lGBvPUgO7MJltUnBlOpe9",
duration: 221, title: "Mass Appeal", artist: "Gang Starr", year: 1994, country: "USA", album: "Hard To Earn", note: "ギャングスタ星座から", meta: "ギャングスタ星座から", plays: 2, playDays: 1, loved: false, lastPlayAt: 1796983422}
],
more: {
title: "あいだにいる人たち",
intro: "2026.12.11に公開したDiscover Mapは、再生履歴のアーティストを点、類似度とジャンルの重なりを線にして、好みの領地を描く地図。その地図で、重いお気に入り複数から強い線が来ている「これとこれが好きなら」の候補と、遠い領地同士の間にある橋候補を拾い、まだほとんど聴いていない10組を一曲ずつ集めた番外編。根拠は各曲の解説に書いた。",
body: [
"## これとこれが好きなら",
"{0}は、tiny yawn（類似度1.00）とLaura day romance、kurayamisakaから同時に線が来ていたrubensの代表曲。2022年に東京で結成された4人組で、この曲は国内外で注目を集めた出世作。マス・ロック寄りの緻密なギターの絡みの上に、セレナさんの歌がまっすぐ乗る。{1}はyonige、Chilli Beans.、Laura day romanceの三方から呼ばれていたなきごとの代表曲で、2ピースとは思えない骨太なバンドサウンドと、水上えみりさんの言葉の切れ味が持ち味。{2}はSundae May Clubとyonige、クリープハイプの間にあるHump Backの看板曲で、橋候補としても何度も浮かんでいた一組。真っ直ぐなギターロックの疾走感は、領地の中心とは少し違う角度から刺さるはず。",
"## シューゲのあいだ",
"{3}は、kurayamisakaやFor Tracy Hydeなど国内シューゲ勢の近傍に何度も現れたyuragi（揺らぎ）の初期の代表曲。滋賀発の4人組で、轟音ギターの壁と透明なボーカルの対比は、きのこ帝国の領地と地続きのはずなのに、なぜか手が伸びていなかった一組。{4}はkurayamisakaとHammer Head Shark、tiny yawnの近傍にいた揺れるは幽霊。2024年に岡山で活動を始めたばかりのシューゲ／オルタナで、深海に沈んだ鯨の骨に群がる生き物を歌うタイトルどおり、静けさと轟音が同居する。",
"## ポップのあいだ",
"{5}は7Co、Mega Shinnosuke、DAOKOから線が来ていたa子のメジャーデビューシングル。ウィスパーボイスと緻密なトラックの組み合わせは、DAOKOの領地のすぐ隣にある。{6}はPeanut Buttersとブランデー戦記の近傍にいたちゃくらの初期曲。10代の終わりの焦燥をそのまま歌う、荒削りでまっすぐなギターロックで、ブランデー戦記をヘビロテしている今なら、隣の部屋の音として聴こえるはず。",
"## 橋の上から",
"{7}は橋候補の首位だったSchool Food Punishment。PollyとSpangle call Lilli lineという、離れた二つの領地の真ん中にいる。2010年のこの曲は、ピアノとエレクトロニカとポストロックが混ざる、時代を先取りした音。{8}はそのSchool Food Punishmentの元メンバー2人を含むsiraphの初期曲で、Spangle call Lilli lineとCeroの間という橋の位置も、系譜を思えば納得がいく。地図の線と実際の人のつながりが重なった一曲。",
"## 最後は星座から",
"締めの{9}は、The Notorious B.I.G.とCommonのあいだに浮かんでいたGang Starr。地図の端で四角形の星座みたいになっていた、あのヒップホップの未踏地からの一曲。DJ Premierのジャズ・サンプリングのビートにGuruのラップが乗る、1994年の古典。国内オルタナの大陸から遠く離れた星を、最後にひとつ拾って終わる。10組のうち何組が領地に取り込まれるかは、これからの再生が決める。"
]
}
},
{
id: "2026-12-11-extra",
date: "2026-12-11", bgSharp: true,
ornament: "assets/art/motif-2026-12-11-extra.png", kind: "extra", title: "常磐線が止まった朝の徒歩4.6km",
art: "assets/covers/art-2026-12-11-extra.png",
jacket: "assets/covers/jacket-2026-12-11-extra.jpg",
bg: { wide: "assets/bg/bg-2026-12-11-extra-wide.jpg", tall: "assets/bg/bg-2026-12-11-extra-tall.jpg"},
url: "https://open.spotify.com/playlist/5vyEWnYgUbqpTwbp14Y8PA",
lead: "亀有の人身事故で常磐線各駅停車が止まった金曜の朝、綾瀬から金町まで4.6km・約1時間を歩くための14曲。歩く速さに寄せた定番と近況を、到着の『みなと』まで歩き切る。",
heard: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
tracks: [
{ url: "https://open.spotify.com/track/3L7ISJTvKx56uhsF28aJ4p",
duration: 228, title: "きらり", artist: "Fujii Kaze", year: 2022, country: "Japan", album: "LOVE ALL SERVE ALL", note: "歩き出しの一曲目", meta: "歩き出しの一曲目", plays: 3, playDays: 3, loved: false, lastPlayAt: 1797494952},
{ url: "https://open.spotify.com/track/3P2aSkjcbUYbcYr13EFE8n",
duration: 271, title: "空も飛べるはず", artist: "SPITZ", year: 1994, country: "Japan", album: "CYCLE HIT 1991-1997 Spitz Complete Single Collection", note: "1994年のシングル", meta: "1994年のシングル", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796945364},
{ url: "https://open.spotify.com/track/734EMcGt57JKYQzejY1uGQ",
duration: 192, title: "Sad number", artist: "Laura day romance", year: 2019, country: "Japan", album: "Sad number/ランドリー", meta: "2019年のシングル", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796945637},
{ url: "https://open.spotify.com/track/1ZcyDDA4S9BQxJaVQNiKQ1",
duration: 184, title: "Musica", artist: "Brandy Senki", year: 2022, country: "Japan", album: "Musica", meta: "ヘビロテ中の2022年作", plays: 19, playDays: 8, loved: false, lastPlayAt: 1797807977},
{ url: "https://open.spotify.com/track/1KNtWqY7PTkDywG27CKYT6",
duration: 292, title: "Cakes", artist: "Homecomings", year: 2019, country: "Japan", album: "Cakes", meta: "歩く速さに合う2019年作", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796946013},
{ url: "https://open.spotify.com/track/4Q3exidwhXA6YNtEiikmtw",
duration: 330, title: "エイプリルブルー", artist: "AprilBlue", year: 2019, country: "Japan", album: "Blue Peter", meta: "『Blue Peter』収録", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796946306},
{ url: "https://open.spotify.com/track/51PO4Pg1WoBo717fvkKmJm",
duration: 245, title: "残ってる", artist: "Kayoko Yoshizawa", year: 2018, country: "Japan", album: "女優姉妹", meta: "『女優姉妹』収録", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796946636},
{ url: "https://open.spotify.com/track/09QWfvBCi7tzKvyCUnRsUr",
duration: 325, title: "そなちね", artist: "Tempalay", year: 2019, country: "Japan", album: "21世紀より愛をこめて", meta: "2019年作、Tempalay", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796946882},
{ url: "https://open.spotify.com/track/4jDP4tLg9PXzstVrtOFVv3",
duration: 224, title: "seasons", artist: "kurayamisaka", year: 2022, country: "Japan", album: "kimi wo omotte iru", meta: "2022年作、季節はずれ", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796947207},
{ url: "https://open.spotify.com/track/4m7P0cmkECx4ClKV0VIAX4",
duration: 198, title: "Synergy", artist: "Satoko Shibata", year: 2024, country: "Japan", album: "Your Favorite Things", meta: "2024年作、歩く速さ", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796947432},
{ url: "https://open.spotify.com/track/59hVbgr8rfYkDbHfr8RcGI",
duration: 152, title: "IRIS OUT", artist: "Kenshi Yonezu", year: 2025, country: "Japan", album: "IRIS OUT", note: "2025年のシングル", meta: "2025年のシングル", plays: 3, playDays: 2, loved: false, lastPlayAt: 1797491407},
{ url: "https://open.spotify.com/track/27udJcfu06TvbbOpgfxIlw",
duration: 245, title: "金木犀の夜", artist: "Kinokoteikoku", year: 2018, country: "Japan", album: "タイム・ラプス", meta: "『タイム・ラプス』収録", plays: 3, playDays: 3, loved: true, lastPlayAt: 1797497022},
{ url: "https://open.spotify.com/track/64Ce9XO5NHzgPiKZ71j9Rl",
duration: 294, title: "Flavor Of Life", artist: "Hikaru Utada", year: 2007, country: "Japan", album: "HEART STATION", note: "2007年のシングル", meta: "2007年のシングル", plays: 3, playDays: 2, loved: false, lastPlayAt: 1797212388},
{ url: "https://open.spotify.com/track/2ntQxD8vf8suUCiRPzjNpv",
duration: 271, title: "みなと", artist: "SPITZ", year: 2016, country: "Japan", album: "醒めない", note: "到着の締め", meta: "到着の締め、2016年", plays: 3, playDays: 2, loved: true, lastPlayAt: 1797743363}
],
more: {
title: "常磐線が止まった朝の徒歩4.6km",
intro: "2026.12.11の朝、亀有駅の人身事故で常磐線各駅停車が運転見合わせになった。本人は綾瀬駅から金町の会社まで約4.6km・1時間ほどを歩くことにして、その徒歩用に発行を依頼した番外編。新しい曲の探索ではなく、歩く速さに合うテンポと、朝の頭に負担のない定番を中心に、14曲・約57分で到着までちょうど収まる長さに組んだ。",
body: [
"## 歩き出しは、明るいほうへ",
"一曲目の{0}は、もとは自動車のCMソングとして書かれた藤井風の代表曲のひとつ。跳ねるピアノとファンク寄りのリズムの上に、力の抜けた歌が軽く乗る。止まった電車を待つか歩くかを決めた直後の、気持ちを切り替えるための一曲として置いた。続く{1}は1994年のスピッツのシングルで、疾走感のあるギターロック。タイトルどおり空へ抜けるような開放感があって、歩き始めの足取りを前に出す役割を担う。",
"{2}はLaura day romanceの初期の代表曲で、透き通った歌声と清涼感のあるギターポップが持ち味。{3}はブランデー戦記の初期曲で、うねるベースラインと蓮月さんの歌の色気が前に出る、少しダークなグルーヴ。どちらも本人がライブで何度も聴いてきたアーティストで、歩きながら考え事をしなくて済む、身体に馴染んだ曲の並びになっている。",
"## 亀有を過ぎて、中盤の景色",
"{4}はHomecomingsの2019年のアルバム表題曲。穏やかなギターのアルペジオと畳野さんの柔らかい歌声が、冬の朝の光のような質感を作る。{5}はエイプリルブルーのバンド名を冠した一曲で、5分半の長尺の中でギターの層が少しずつ厚くなっていく。どちらも速さで引っ張る曲ではなく、歩幅に合わせて景色が流れていく中盤に置いた。",
"{6}は吉澤嘉代子の『女優姉妹』収録曲で、物語性のある歌詞を、演劇的な抑揚のある歌唱で聴かせる彼女らしい一曲。{7}はTempalayの代表曲のひとつで、サイケデリックな質感のギターと、脱力した歌が不思議な浮遊感を作る。歩く単調さの中で、頭の中だけ少し遠くへ行ける2曲。",
"## 後半は、少しだけ速度を上げる",
"{8}はkurayamisakaの『kimi wo omotte iru』収録曲。轟音に寄るギターと、透明感のある歌声のコントラストがこのバンドの核で、季節の移ろいを歌うタイトルどおり、12月の朝の空気にも合う。{9}は柴田聡子の『Your Favorite Things』から。軽やかなリズムと、日常の言葉をそのまま歌にする彼女の作風が、歩く速度とよく噛み合う。",
"{10}は2025年の米津玄師のシングルで、2分半に密度の高い展開を詰め込んだ、今回いちばん速くて新しい曲。金町が近づいてきたところで一度だけギアを上げる。{11}はきのこ帝国の『タイム・ラプス』収録曲で、シューゲイザー寄りのギターの壁と佐藤千亜妃の歌声が、夕方ではなく朝の帰り道のような切なさを作る。",
"## 到着は、港で",
"{12}は2007年の宇多田ヒカルのシングルで、ピアノとストリングスを基調にした、彼女のバラードの中でも特に長く愛されている一曲。歩き終わりが見えてきたところで、速度を落として呼吸を整える。締めの{13}はスピッツの『醒めない』収録曲で、船と港のイメージを歌う、穏やかで少し寂しい曲。電車が止まった朝の徒歩は、港に着くように終わる。14曲・約57分、4.6kmの道のりとほぼ同じ長さの番外編。"
]
}
},
{
date: "2026-12-11", bgSharp: true,
heard: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
ornament: "assets/art/motif-2026-12-11.png?v=2", kind: "feature", title: "虹の町と、新しい標準",
art: "assets/covers/art-2026-12-11.png",
jacket: "assets/covers/jacket-2026-12-11.jpg",
bg: { wide: "assets/bg/bg-2026-12-11-wide.jpg", tall: "assets/bg/bg-2026-12-11-tall.jpg"},
url: "https://open.spotify.com/playlist/7rVX6gBhIUKYCioCGbrqDo",
lead: "定番の「Rainbow Town」から、2週間ごとの連続リリースで新しい定番を作りにいく2026年のSUKISHAまで。客演の声とファンクの手触りをたどる10曲。",
tracks: [
{ url: "https://open.spotify.com/track/5b6ZcC3q855F3Sv1rV9jsF",
duration: 238, title: "Rainbow Town", artist: "SUKISHA, kiki vivi lily", year: 2019, country: "Japan", album: "Over the Rainbow", note: "履歴で128回", meta: "定番の2019年作", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796938574},
{ url: "https://open.spotify.com/track/68IM1E6gBT2s7b5G8rc8Qc",
duration: 281, title: "Blue in Green", artist: "SUKISHA, kiki vivi lily", year: 2019, country: "Japan", album: "Over the Rainbow", note: "履歴で44回", meta: "『Over the Rainbow』", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796938875},
{ url: "https://open.spotify.com/track/2YguBhIVwAOFt708bJlbkM",
duration: 242, title: "Pink Jewelry Dream", artist: "SUKISHA, kiki vivi lily", year: 2019, country: "Japan", album: "Over the Rainbow", note: "履歴で30回", meta: "『Over the Rainbow』", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796940334},
{ url: "https://open.spotify.com/track/3b2frYNSBci8eM85TYbLUj",
duration: 246, title: "表情筋", artist: "SUKISHA, kojikoji", year: 2020, country: "Japan", album: "表情筋", note: "履歴で9回", meta: "2020年、kojikojiと", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796940576},
{ url: "https://open.spotify.com/track/75H1Ufaw0bGUuKzgn2w2Df",
duration: 184, title: "おうちであそぼう (feat. Michael Kaneko)", artist: "SUKISHA", year: 2020, country: "Japan", album: "Just Chilling at Home", note: "履歴で9回", meta: "Michael Kaneko客演", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796940845},
{ url: "https://open.spotify.com/track/4vVX2zUT8pZ5MTaEnPds5g",
duration: 243, title: "Sunshine", artist: "SUKISHA", year: 2025, country: "Japan", album: "Art of Dazzling Swirl", note: "履歴で5回", meta: "2025年作、近作", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796941030},
{ url: "https://open.spotify.com/track/0n97CEnfyl9kgma5iXuPnr",
duration: 190, title: "導火線", artist: "SUKISHA, 楓", year: 2026, country: "Japan", note: "2026年の連続リリース", meta: "2026年の連続リリース", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796941273},
{ url: "https://open.spotify.com/track/2LpbW0q33kSqhb42WBksti",
duration: 210, title: "おとぎばなし", artist: "SUKISHA, 楓", year: 2026, country: "Japan", note: "昨日1回再生", meta: "2026年の連続リリース", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796941464},
{ url: "https://open.spotify.com/track/3A7aYlARmrSAiQGXH35rrd",
duration: 182, title: "HELP ME!!", artist: "SUKISHA, 楓", year: 2026, country: "Japan", note: "11月20日発売", meta: "11月20日発売", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796941676},
{ url: "https://open.spotify.com/track/3ScGh3Hpy12OwWqlCMoVcK",
duration: 274, title: "All You Need Is FUNK (feat. 浪岡真太郎)", artist: "SUKISHA", year: 2026, country: "Japan", note: "12月4日発売・未聴", meta: "12月4日発売の新曲", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796942116}
],
more: {
title: "虹の町と、新しい標準",
intro: "SUKISHAはシンガー／トラックメイカーの池澤寛行によるプロジェクトで、作詞・作曲・編曲・演奏・ミックス・マスタリングまでを基本的に一人で完結させる。2026年は2週間に1曲の連続リリース企画「New Standard」が進行中で、旧来の代表曲に代わる新しい定番を作ろうとしている。その現在地を、聴取履歴の足場からたどる10曲。",
body: [
"## 虹の町は、もう定番になっている",
"冒頭の{0}は、2018年の企画で最優秀賞を取り、2019年のコラボアルバム『Over the Rainbow』に収まった、kiki vivi lilyとの代表曲。ジャジーなキーボードと跳ねるベースラインの上に、kiki vivi lilyの軽い歌声が乗るネオ・シティポップで、本人の履歴では128回・111日にわたって聴かれている、SUKISHAの曲の中で突出した定番。12月8日にも再生があり、過去の曲というより今も現役の足場として置く。",
"{1}は同じアルバムから、イーブンビートで身体が揺れるほうの一曲。履歴44回・42日。{2}はドリーミーな質感のほうで、履歴30回・24日。3曲並べると、SUKISHAの作るグルーヴと、客演の声が曲の色を決めるという、この人の音楽の基本形が見える。歌が前面で主張しすぎず、伴奏の手触りと一緒に聴かせるバランスが一貫している。",
"## 家の中のグルーヴ",
"{3}はkojikojiを迎えた2020年のシングル。タイトルの脱力感そのままに、ゆるいファンクの上で言葉が転がる。履歴9回。{4}はMichael Kanekoをフィーチャーした、2020年のアルバム『Just Chilling at Home』の一曲で、家で過ごす時間のための軽いグルーヴ。履歴9回。どちらも保存済みで、この時期のSUKISHAが「部屋の中の音楽」として聴かれてきたことが分かる並びになっている。",
"{5}は2025年のアルバム『Art of Dazzling Swirl』の冒頭曲。スタジオに観客を入れてリアルタイム録音された作品で、打ち込みの精密さよりも演奏の熱が前に出る。履歴5回。ここまでが足場で、後半は2026年の現在へ跳ぶ。",
"## 2週間ごとに、新しい標準を",
"2026年のSUKISHAは、2週間に1曲の連続リリース「New Standard」を続けている。Real Soundの紹介では、清竜人を迎えた「きみに夢中さ」が第18弾とされ、11月20日発売の{8}の時点で22曲目に届いている計算になる。旧来の定番に代わる新しい代表曲群を作る、という企画の狙い自体が面白い。定番は聴き手が時間をかけて作るものだという前提を、作り手の側から更新しにいっている。",
"その中から、楓との組み合わせを3曲並べた。{6}は履歴4回で保存済み、{7}は昨日12月10日に1回再生されたばかり、{8}は11月20日発売で履歴2回。楓は2026年の連続リリースで複数回登場する客演で、甘い歌声とSUKISHAのファンクな伴奏の相性が、この企画の推進力になっているという評価もある。{8}はその中でも速くてエネルギッシュなほうで、歌い回しにラップの要素も混じる。",
"締めの{9}は12月4日発売の最新曲で、浪岡真太郎を迎えたファンク。履歴上はまだ未聴で、ここが今回の探索の先端になる。「Rainbow Town」から7年、客演の声と自分のグルーヴで曲の色を決める作り方は変わらないまま、出す速度と量が変わった。その変化を、定番の側から新しい標準の側へ歩いて聴く10曲。"
]
}
},
{
id: "2026-12-10-extra",
date: "2026-12-10", bgSharp: true,
ornament: "assets/art/motif-2026-12-10-extra.png", kind: "extra", title: "心にやさしい、安らぐテクノ",
    heard: [0, 1, 2, 3, 4, 5, 6, 7, 8],
art: "assets/covers/art-2026-12-10-extra.png?v=2",
jacket: "assets/covers/jacket-2026-12-10-extra.jpg?v=2",
bg: { wide: "assets/bg/bg-2026-12-10-extra-wide.jpg?v=2", tall: "assets/bg/bg-2026-12-10-extra-tall.jpg?v=2"},
url: "https://open.spotify.com/playlist/5vHZmfQRKj5xukXQ2jjf1z",
lead: "吉村弘とAphex Twinの静けさから入り、Four TetとKiasmosでそっとリズムが立って、最後はÓlafur Arnaldsで静かに沈む、9曲・約39分の安らぐテクノ。",
tracks: [
{ url: "https://open.spotify.com/track/7t3VZQzCG5IW3PHRHT6Tip",
duration: 282, title: "Blink", artist: "Hiroshi Yoshimura", year: 1982, country: "Japan", album: "Music for Nine Post Cards", note: "履歴で3回", meta: "吉村弘の1982年作", plays: 2, playDays: 2, loved: false, lastPlayAt: 1797411133},
{ url: "https://open.spotify.com/track/1uaGSDFsLdReQgg8p7Obwh",
duration: 126, title: "Avril 14th", artist: "Aphex Twin", year: 2001, country: "UK", album: "Drukqs", note: "履歴で4回", meta: "2001年、ピアノの小品", plays: 2, playDays: 1, loved: true, lastPlayAt: 1796870467},
{ url: "https://open.spotify.com/track/084zl8HE50PgWhWdWQYotM",
duration: 199, title: "owari no kisetsu", artist: "Rei Harakami", year: 2005, country: "Japan", album: "[lust]", note: "履歴で4回", meta: "2005年作、[lust]収録", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796857299},
{ url: "https://open.spotify.com/track/56oReVXIfUO9xkX7pHmEU0",
duration: 372, title: "On the Nature of Daylight", artist: "Max Richter", year: 2018, country: "UK", album: "The Blue Notebooks (15 Years)", meta: "弦楽だけの静かな中心", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796857499},
{ url: "https://open.spotify.com/track/2ZIaH69kaz55RM4Pjx6KXl",
duration: 252, title: "Two Thousand and Seventeen", artist: "Four Tet", year: 2017, country: "UK", album: "New Energy", meta: "『New Energy』収録", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796865551},
{ url: "https://open.spotify.com/track/2bB6iDVgm25WkYv0yBz1BD",
duration: 361, title: "Looped", artist: "Kiasmos", year: 2014, country: "Iceland", album: "Kiasmos", meta: "アイスランド、2014年", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796865804},
{ url: "https://open.spotify.com/track/7vwL1jcumgCE1OMKFGNX4c",
duration: 248, title: "Breathe This Air", artist: "Jon Hopkins, Purity Ring", year: 2013, country: "UK", album: "Immunity", meta: "『Immunity』収録、UK", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796866165},
{ url: "https://open.spotify.com/track/0vp09QgBhShrQOL2w7P8k4",
duration: 290, title: "Recovery", artist: "Rival Consoles", year: 2015, country: "UK", album: "Odyssey / Sonne", meta: "2015年、UKのテクノ", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796866414},
{ url: "https://open.spotify.com/track/6Xajr512QEGAZ20bqAWkyT",
duration: 209, title: "Near Light", artist: "Ólafur Arnalds", year: 2011, country: "Iceland", album: "Living Room Songs", meta: "『Living Room Songs』", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796866704}
],
more: {
title: "心にやさしい、安らぐテクノ",
intro: "本人の依頼「心にやさしい心が安らぐテクノというかエレクトロニカ」で作った番外編。冒頭の3曲は本人の聴取履歴にある静かな曲で、その足場から穏やかなエレクトロニカのほうへ探索を重ねた9曲・約39分。静けさから入り、中盤でそっと拍が立ち、最後はまた静かに沈む並びになっている。",
body: [
"## ピアノの静けさから",
"先頭の{0}は、吉村弘が原美術館の空間のために書いた連作『Music for Nine Post Cards』の一曲。ピアノ一台だけの小品で、音と音のあいだに長い余白があり、短い旋律の断片が、まばたきのように点いては消える。本人の履歴では3回聴かれている、静けさの足場のひとつ。",
"{1}は、高速なブレイクビーツが大半を占める『Drukqs』の中で、ぽつんと置かれたピアノだけの一曲。自動演奏ピアノで録られていて、タッチの均一さがオルゴールめいた無垢な質感を生んでいる。甘く、少し切ない旋律が2分あまりで静かに終わる。本人の履歴では4回。",
"{2}は、京都の電子音楽家レイ・ハラカミの代表作『[lust]』を締める一曲。丸みのある電子音と柔らかいグリッチの粒が、子守唄のような旋律を繰り返す。歌はなく、体温のある電子音だけで、終わっていく季節の静かな余韻を作る。本人の履歴では4回。",
"## 弦が開き、拍が立つ",
"{3}は、弦楽合奏だけのスローな一曲。もとは2004年の『The Blue Notebooks』の収録曲で、低い弦のうねりの上に挽歌のような旋律がゆっくりと重なり、映像作品にもたびたび使われてきたリヒターの代表曲のひとつ。アーティスト自体はSleep／Dream系の作品で本人の履歴に13回あるけれど、この曲そのものの再生回数は未確認なので、足場には数えず、探索として置く。",
"{4}は、撥弦楽器を思わせる明るい音色の反復から始まるインストゥルメンタル。控えめなビートと温かいシンセが少しずつ厚みを増して、牧歌的な景色が開けていく。フォー・テットの作品の中でも攻撃性のない、光のほうを向いた一曲で、ここから並びは少しずつ外へ広がり始める。",
"{5}は、オーラブル・アルナルズとヤヌス・ラスムセンによるアイスランドのデュオ、キアスモスのデビュー作から。一定のキックの上に、くぐもったピアノの断片とシンセの持続音が重なるミニマル・テクノで、踊るための拍でありながら、音量を上げずに聴いても崩れない静けさがある。今回の並びの中で、いちばん「テクノ」に寄る場所。",
"## 歌とシンセを経て、静けさへ戻る",
"{6}は、ジョン・ホプキンスの『Immunity』収録曲を、ピュリティ・リングを迎えて歌唱版にしたもの。繊細なピアノのアルペジオと柔らかいビートの上に、透明感のある歌声が息づかいのように乗る。9曲の中で歌が前面に出るのはこの曲くらいで、静けさの流れを壊さずに、人の声の温もりだけを足す。",
"{7}は、シンセサイザーの音を人の手の揺らぎのように扱うライバル・コンソールズの一曲。重なり合うシンセのアルペジオが徐々に熱を帯びていくけれど、破裂する手前で踏みとどまる。拍の輪郭を保ったまま、温度だけを残して次へ渡す役割。",
"締めの{8}は、中盤のキアスモスの片割れでもあるオーラブル・アルナルズが、自宅のリビングで一週間かけて録った連作『Living Room Songs』の一曲。ピアノと弦楽に、電子音の柔らかい拍が寄り添う。最初の{0}と同じく、部屋の中で鳴っているような近さの静けさで、39分を閉じる。"
]
}
},
 {
date: "2026-12-10", bgSharp: true,
ornament: "assets/art/motif-2026-12-10.png", kind: "throwback", title: "秋に止まったままの6曲",
    heard: [0, 1, 2, 3, 4, 5],
art: "assets/covers/art-2026-12-10.png",
jacket: "assets/covers/jacket-2026-12-10.jpg",
bg: { wide: "assets/bg/bg-2026-12-10-wide.jpg", tall: "assets/bg/bg-2026-12-10-tall.jpg"},
url: "https://open.spotify.com/playlist/0dog79z7S5lAwAOujMdDXQ",
lead: "この30日間は一度も流れていないのに、その前は100回以上、幾度も戻っていた6曲。最後に聴いたのは8月から11月のはじめ。秋に止まったままのお気に入りを、もう一度。",
tracks: [
{ url: "https://open.spotify.com/track/3W4yKXVQ2BPWUZT8gsCf7W",
duration: 248, title: "大好物", artist: "スピッツ", year: 2021, country: "Japan", album: "大好物", note: "196回・164日", meta: "2021年作、196回聴いた", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796852176},
{ url: "https://open.spotify.com/track/1YXot2MLAG9sttepCtBRM7",
duration: 229, title: "踊り子", artist: "Vaundy", year: 2023, country: "Japan", album: "replica", note: "181回・147日", meta: "2023年作、181回聴いた", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796853662},
{ url: "https://open.spotify.com/track/0KjLpnmtUU96hdak2C4ZbC",
duration: 234, title: "サービスエリア", artist: "吉澤嘉代子", year: 2021, country: "Japan", album: "赤星青星", note: "176回・154日", meta: "『赤星青星』収録", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796853904},
{ url: "https://open.spotify.com/track/61e3DNqX7Xyl6g9o8LZI22",
duration: 314, title: "パラノイドパレード", artist: "きのこ帝国", year: 2013, country: "Japan", album: "ロンググッドバイ", note: "164回・140日", meta: "2013年作、164回聴いた", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796854139},
{ url: "https://open.spotify.com/track/6Efh7DYf2U7e6etkdZlnAr",
duration: 285, title: "空洞です", artist: "ゆらゆら帝国", year: 2007, country: "Japan", album: "空洞です", note: "138回・118日", meta: "2007年作、138回聴いた", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796854488},
{ url: "https://open.spotify.com/track/5cdFxxGV3b3gcGuXTpPWXt",
duration: 254, title: "そばかす", artist: "JUDY AND MARY", year: 2001, country: "Japan", album: "The Great Escape -COMPLETE BEST-", note: "133回・116日", meta: "2001年作、133回聴いた", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796854774}
],
more: {
title: "秋に止まったままの6曲",
intro: "30日以上再生がなく、それ以前に複数日にわたって100回以上聴いていた6曲を、回数の多い順に並べる。",
body: [
"選曲の基準は、11月10日から12月10日までの30日間に同じ曲の再生記録がなく、その前に複数日に再訪していたことです。回数は採用した録音だけで数え直し、ライブ版や別収録の表記は除きました。再生の記録は2021年1月からの Last.fm の履歴に基づきます。",
"## 100回超えが、秋から止まっている",
"{0}は196回・164日。最後は10月10日でした。{1}は181回・147日で最後は11月6日、{2}は176回・154日で最後は11月8日。3曲とも秋の初めにぴたりと止まっています。",
"## 止まった理由は、たぶん無い",
"{3}は164回・140日で最後は8月20日。{4}は138回・118日で最後は10月27日、締めの{5}は133回・116日で最後は10月15日。飽きたのでも嫌いになったのでもなく、ただ次の曲へ移っただけの6曲です。久しぶりに聴くと、止まった日の続きから始まります。",
"## 今日の6曲",
"{0}は『ひみつスタジオ』収録と同じ録音で、保存されているシングル版を置きます。{1}は『replica』から、{2}は『赤星青星』から。{3}は『ロンググッドバイ』の1曲で、{4}は2007年のシングル、{5}はベスト盤『The Great Escape』からの1曲です。6曲すべて保存済みです。"
]
}
},
 {
date: "2026-12-09", bgSharp: true,
ornament: "assets/art/motif-2026-12-09.png", kind: "news", title: "車輪が回る、春の灯り",
    heard: [0, 1, 2, 3, 4, 5, 6],
art: "assets/covers/art-2026-12-09.png?v=6",
jacket: "assets/covers/jacket-2026-12-09.jpg?v=9",
bg: { wide: "assets/bg/bg-2026-12-09-wide.jpg?v=5", tall: "assets/bg/bg-2026-12-09-tall.jpg?v=5"},
url: "https://open.spotify.com/playlist/5C0Rjhe2OAp52nOTpbCJJp",
lead: "Laura day romanceの「車輪」と米津玄師の「春が灯り」。今日配信の2曲に、夜の長尺、中東の歌の交換、Q-Tipの客演を添えて、7曲で一週間をめぐる。",
tracks: [
{ url: "https://open.spotify.com/track/2NiM0Zoxu0knDbJOARicU1",
duration: 264, title: "tryna", artist: "Laura day romance", year: null, country: "Japan", note: "「車輪」の参考音源", meta: "「車輪」の参考音源", plays: 44, playDays: 11, loved: true, lastPlayAt: 1797771445},
{ url: "https://open.spotify.com/track/59hVbgr8rfYkDbHfr8RcGI",
duration: 152, title: "IRIS OUT", artist: "米津玄師", year: 2025, country: "Japan", note: "「春が灯り」の参考音源", meta: "「春が灯り」の参考音源", plays: 4, playDays: 3, loved: false, lastPlayAt: 1797491407},
{ url: "https://open.spotify.com/track/43EeCJAnw8N3iDOlWdqAa3",
duration: 263, title: "鬼ヶ島", artist: "Bialystocks", year: 2026, country: "Japan", album: "Savanna", meta: "2026年作、『Savanna』", plays: 4, playDays: 4, loved: false, lastPlayAt: 1797566293},
{ url: "https://open.spotify.com/track/4cZmqx53yxuKUeCO6QADtD",
duration: 149, title: "Chair", artist: "きゃりーぱみゅぱみゅ", year: 2026, country: "Japan", album: "原宿のマザー", meta: "『原宿のマザー』収録", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796768017},
{ url: "https://open.spotify.com/track/6A1LL1iufmp1YYKLmue3wC",
duration: 890, title: "Shy Occult", artist: "Burial", year: 2026, country: "UK", album: "Shy Occult / Laters", meta: "2026年作、UKから", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796768167},
{ url: "https://open.spotify.com/track/2u2nDDhUqmo5RNlgPRZTNM",
duration: 400, title: "Wallah Wala Wallah", artist: "Dudu Tassa & Jonny Greenwood", year: 2026, country: "Israel", album: "Jarak Qaribak: Jalsa", note: "Redwan El Asmarが歌う", meta: "イスラエルの歌の交換", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796769182},
{ url: "https://open.spotify.com/track/4Ed68Q7beWP05GeFaUbiZp",
duration: 195, title: "TAXIDERMY", artist: "Roc Marciano", year: 2026, country: "USA", album: "Mount Marci II", note: "Q-Tip客演", meta: "Q-Tip客演、2026年作", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796769583}
],
more: {
title: "車輪が回る、春の灯り",
intro: "前回（12月2日朝）からの1週間の音楽ニュース7件と、それぞれの入口になる曲。国内4件・海外3件。",
body: [
"## Laura day romance、「車輪」を書き下ろし",
"TVアニメ『狼と香辛料 MERCHANT MEETS THE WISE WOLF』第2期（2027年1月〜）のEDテーマに、新曲「車輪」を書き下ろしました。本予告映像で楽曲の一部が初公開されています。「車輪」はまだ配信されていないので、同じバンドの{0}を参考音源に置きます。今朝の本人の感想は「サビがちゃんと盛り上がる」でした。",
"## 米津玄師、「春が灯り」を12月14日に配信",
"新曲「春が灯り」が12月14日に配信されます。『劇場版 薬屋のひとりごと 亡妃の秘宝』の主題歌で、脚本を読み込む中で童謡「チューリップ」と「あんたがたどこさ」を参照したといいます。まだ配信されていないので、参考音源に{1}を置きます。全履歴26回・保存済みの、近くの米津の曲です。",
"## Bialystocks、「鬼ヶ島」を今日先行配信",
"4thアルバム『Savanna』（12月16日発売）から、{2}が今日先行配信されました。こたけ正義感の単独ライブのEDテーマとして書き下ろした曲です。アーティストは全履歴206件の既知ですが、この曲は初聴です。",
"## きゃりーぱみゅぱみゅ、「Chair」を世界同時配信",
"約5年ぶりのオリジナルアルバム『原宿のマザー』（2027年1月29日配信）から、先行シングル{3}が今日0時に世界同時配信されました。全曲を中田ヤスタカがプロデュースしています。ミニマルなエレクトロニックサウンドとシュールな歌詞が印象的な1曲です。",
"## Burial、2曲で28分の夜",
"Burialの新作EP『Shy Occult / Laters』が12月4日に配信されました。{4}は約14分50秒の長尺で、繰り返される一文「You are sacred to me」が、囁きから叫びへ姿を変えます。12インチは2027年3月5日発売予定です。",
"## Dudu Tassa & Jonny Greenwood、中東の歌を交換する",
"RadioheadのJonny GreenwoodとイスラエルのDudu TassaによるプロジェクトJarak Qaribakの第2弾『Jalsa』が12月4日に配信されました。生まれた国とは別の国のレパートリーを歌わせる企画で、{5}はRedwan El Asmarが歌います。先週の特集のアナドル・ロックからの地続きです。",
"## Roc Marciano、Q-Tipを迎えた新作",
"Roc Marcianoの新作『Mount Marci II』が12月5日に発売されました。12曲・約35分、全曲セルフプロデュースで、ゲストは3人だけです。{6}にはQ-Tipが参加しています。先週の月曜便の90年代ヒップホップからの地続きです。"
]
}
},
  {
    date: "2026-12-08",
    bgSharp: true,
    ornament: "assets/art/motif-2026-12-08.png", kind: "deepen", title: "ふたつの言葉、ひとつのベースライン",
    heard: [0, 1, 2, 3, 4],
    art: "assets/covers/art-2026-12-08.png?v=5",
    jacket: "assets/covers/jacket-2026-12-08.jpg?v=9",
    bg: { wide: "assets/bg/bg-2026-12-08-wide.jpg?v=4", tall: "assets/bg/bg-2026-12-08-tall.jpg?v=4" },
    url: "https://open.spotify.com/playlist/1pkEsEVx8GCQ5Y3RTkOBPq",
    lead: "11月11日に「ベースラインが良い」と気に入られた1曲から。同じシングルの仏語版と英語版で同じベースラインを聴き比べ、同じアーティストの別作品と、別のバンドのベースへつなぐ。",
    tracks: [
      { url: "https://open.spotify.com/track/7hRlKQepxO18TKr5DreeET",
      duration: 252, title: "Rendez-vous avec toi", artist: "Christine and the Queens", year: 2026, country: "France", album: "Rendez-vous avec toi / Rendez-vous in your arms" , meta: "仏語版、2026年作", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796681357},
      { url: "https://open.spotify.com/track/5tHdQAVrdRW6NkNDniaKY9",
      duration: 252, title: "Rendez-vous in your arms", artist: "Christine and the Queens", year: 2026, country: "France", album: "Rendez-vous avec toi / Rendez-vous in your arms" , meta: "英語版、2026年作", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796681609},
      { url: "https://open.spotify.com/track/2ILilOGEh31uHITYFazrLM",
      duration: 233, title: "Tilted", artist: "Christine and the Queens", year: 2016, country: "France", album: "Chaleur Humaine" , meta: "2016年作、フランス", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796681861},
      { url: "https://open.spotify.com/track/3dWRcazAn4jN75zh3VKyI6",
      duration: 200, title: "Girlfriend", artist: "Christine and the Queens", year: 2018, country: "France", album: "Chris", note: "Dâm-Funk客演" , meta: "Dâm-Funk客演", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796682095},
      { url: "https://open.spotify.com/track/1dyUxu73YVV4661xsoib5b",
      duration: 213, title: "Dean Town", artist: "Vulfpeck", year: 2016, country: "USA", album: "The Beautiful Game" , meta: "2016年作、ベースの曲", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796682501}
    ],
    more: {
      title: "「Rendez-vous avec toi」から、ベースラインを聴く",
      intro: "11月11日の1曲への好反応を起点に、ベースラインに耳を置く5曲。",
      body: [
        "11月11日のニュース便で採用したChristine and the Queens「Rendez-vous avec toi」に、本人から「好きかも」「ベースラインが良い」という反応があった。Last.fmでは配信当日の朝に1回だけの再生で、同じ朝には英語版の{1}も1回流れている。同じシングルの2バージョンを続けて聴いた記録だ。",
        "## 同じ伴奏、違う言葉",
        "同じシングルの仏語版と英語版は、伴奏もベースラインも同じで、言葉だけが替わる。{0}と{1}を続けて聴くと、言葉の違いが伴奏の聴こえ方をどう変えるかが分かる。{2}は仏語の「Christine」と対になる英語版で、起点の仏語／英語の対と呼応する。",
        "## 今日の5曲",
        "{0}は起点の1曲で、保存済み。{1}は同じシングルの英語版。{2}と{3}は履歴にない2曲で、{3}はDâm-Funkを迎えたファンク寄りの1曲。{4}は別のバンドで比べる1曲で、こちらも保存済み。既知3曲・履歴上未確認2曲。"
      ]
    }
  },
  {
    date: "2026-12-07",
    bgSharp: true,
    ornament: "assets/art/motif-2026-12-07.png", kind: "listening", title: "4曲のループ、90年代へ",
    heard: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    art: "assets/covers/art-2026-12-07.png?v=7",
    jacket: "assets/covers/jacket-2026-12-07.jpg?v=11",
    bg: { wide: "assets/bg/bg-2026-12-07-wide.jpg?v=6", tall: "assets/bg/bg-2026-12-07-tall.jpg?v=6" },
    url: "https://open.spotify.com/playlist/5lvapr2Yixn7eAidsUfrSJ",
    lead: "11月29日に始まった90年代ヒップホップの4曲ループ。同じ4曲が朝・昼・夜に回り、kettleは通し聴きのあと締めの2曲へ戻る。ループの続きを、同じ時代の隣の曲で辿る。",
    tracks: [
      { url: "https://open.spotify.com/track/1DIXPcTDzTj8ZMHt3PDt8p",
      duration: 241, title: "Gangsta's Paradise", artist: "Coolio", year: 1995, country: "USA", album: "Gangsta's Paradise" , meta: "1995年作、USAから", plays: 4, playDays: 3, loved: true, lastPlayAt: 1797327384},
      { url: "https://open.spotify.com/track/0Q0IVlqMV64kNLlwjPj0Hl",
      duration: 299, title: "Killing Me Softly With His Song", artist: "Fugees", year: 1996, country: "USA", album: "The Score (Expanded Edition)" , meta: "『The Score』収録", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796594886},
      { url: "https://open.spotify.com/track/7G3lxTsMfSx4yarMkfgnTC",
      duration: 291, title: "The World Is Yours", artist: "Nas", year: 1994, country: "USA", album: "Illmatic" , meta: "1994年作、『Illmatic』", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796595188},
      { url: "https://open.spotify.com/track/1gSDTZHemEViEBiXysrlo0",
      duration: 252, title: "Can I Kick It?", artist: "A Tribe Called Quest", year: 1990, country: "USA", album: "People's Instinctive Travels and the Paths of Rhythm" , meta: "1990年作、USAから", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796595479},
      { url: "https://open.spotify.com/track/119c93MHjrDLJTApCVGpvx",
      duration: 252, title: "C.R.E.A.M. (Cash Rules Everything Around Me)", artist: "Wu-Tang Clan", year: 1993, country: "USA", album: "Enter the Wu-Tang (36 Chambers)" , meta: "1993年作、USAから", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796595731},
      { url: "https://open.spotify.com/track/7nYvUtkQMx1v80S2FH2s9J",
      duration: 249, title: "Regulate", artist: "Warren G", year: 1994, country: "USA", album: "Regulate… G Funk Era" , meta: "1994年作、USAから", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796595985},
      { url: "https://open.spotify.com/track/5ByAIlEEnxYdvpnezg7HTX",
      duration: 303, title: "Juicy - 2005 Remaster", artist: "The Notorious B.I.G.", year: 1994, country: "USA", album: "Ready to Die" , meta: "『Ready to Die』収録", plays: 2, playDays: 2, loved: false, lastPlayAt: 1796723386},
      { url: "https://open.spotify.com/track/0uEp9E98JB5awlA084uaIg",
      duration: 320, title: "Doo Wop (That Thing)", artist: "Ms. Lauryn Hill", year: 1998, country: "USA", album: "The Miseducation of Lauryn Hill" , meta: "1998年作、ソロ作", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796596538},
      { url: "https://open.spotify.com/track/08dLQF2mZa9rKVaYyl41XL",
      duration: 230, title: "kettle", artist: "スピッツ", year: 2026, country: "Japan", album: "kettle" , meta: "2026年作、新作から", plays: 18, playDays: 11, loved: false, lastPlayAt: 1797803926}
    ],
    more: {
      title: "90年代の4曲ループと、kettleの締め",
      intro: "直近7日の再生記録の観測と、そこから選んだ9曲の並びを読む。",
      body: [
        "直近7日（11月30日〜12月6日）の再生は595件で、前の7日の394件から増えました。そのなかでスピッツは108件・27.4%から81件・13.6%へ。30日で見るとスピッツ257件、米津玄師95件、宇多田ヒカル92件、ブランデー戦記92件でした。件数が増えるなかで、ブランデー戦記が41件・6.9%へ上がっています。",
        "## 4曲のループが回り始めた",
        "11月29日16:37にクーリオ「Gangsta's Paradise」が初めて流れ、翌30日の朝に{0}・Fugees「Ready or Not」・2パック「Changes」・Bone Thugs-N-Harmony「Tha Crossroads」の4曲が07:17〜07:35に並びました。12月1日には同じ4曲が朝・昼・夜の3回、12月2日の午後にも回っています。{0}は9回・5日で、初めての再生は11月29日。「Ready or Not」と「Tha Crossroads」も初めての再生がこの週で、「Changes」は2022年に1回だけでした。同じ4曲の並びが繰り返されるのは、偶然のシャッフルでは説明しにくいところです。12月4日22:10には{0}から「TOO HOT」「Fantastic Voyage」へ、クーリオの隣へ広がっています。",
        "## kettleは通し聴きのあと、締めの2曲へ",
        "『kettle』は11月30日10:03〜10:48と12月2日17:54〜18:39に13曲が収録順に並びました。通し聴きが2回です。そのあと12月4日には{8}と「萌黄色」の2曲だけが3回、12月5日の朝も部分的な通しのあとに同じ2曲が戻りました。通しで聴いたことと、締めの2曲に戻ることは分けて見たいところです。後者は、曲単位の関心を調べる候補になります。",
        "## 今日の9曲",
        "冒頭は{0}。今週いちばん回った曲を足場に置きました。{1}は同じ『The Score』のもう1曲で、履歴にはありません。{2}は3回、{3}は2回、{4}は原曲が1回、{5}は1回、{7}は1回の薄い既知で、{6}は同名の別曲（DAOKOの「Juicy」）と区別して履歴にはありません。{8}は11回で、もう1つの足場です。既知7曲・履歴上未確認2曲。{4}は9月24日にカバー版（El Michels Affair）へ好反応があった曲の原曲で、{3}はジャズのサンプリングから、{5}は{0}と同じGファンクの並びへつなぎます。最後の{8}で、今週のもう1つの戻り先へ着地します。"
      ]
    }
  }
];
