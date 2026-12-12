/* 号（配信）のデータ。新しい号は配列の先頭に足す（新しい順）。書き方は README.md の「新しい号を足す」を参照。
 *
 * id       : 号の識別子。省略した号は date と同一視される（後方互換）。同日に複数号があるときは
 *            date にサフィックスを付けた一意の id を明示する（例 "2026-12-10-extra"）。
 *            号の特定・感想の紐付け・再生中の照合はすべて id で行う
 *            同日に番外編（kind: "request"）を複数出すときは、発行順に "<date>-extra"、
 *            "<date>-extra-2"、"<date>-extra-3"… とする（1件目には番号を付けない）。
 *            定期便と同日の番外編では、定期便は id 省略（=date）のままで、番外編だけが
 *            サフィックスを持つ。サフィックスは一意性のためだけのもので、表示には影響しない
 * date     : "YYYY-MM-DD"。表示用の配信日。同日に複数号があってよい（識別は id で行う）
 * kind     : data/site.js の kinds の key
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
id: "2026-12-12-extra",
date: "2026-12-12", bgSharp: true,
ornament: "assets/art/motif-2026-12-12-extra.png", kind: "request", title: "市原までの103分",
art: "assets/covers/art-2026-12-12-extra.png",
jacket: "assets/covers/jacket-2026-12-12-extra.jpg",
bg: { wide: "assets/bg/bg-2026-12-12-extra-wide.jpg", tall: "assets/bg/bg-2026-12-12-extra-tall.jpg"},
url: "https://open.spotify.com/playlist/64akc1ql9uyFruZxNHjFNK",
lead: "草加から市原へ、一人で集中して聴ける土曜の朝の103分。出発の覚醒から湾岸の推進力、系譜の掘り下げを経て、自転車への切り替えの開放感まで。",
tracks: [
{ url: "https://open.spotify.com/track/01Wc6RiaghdtkpJXV9WmAj", duration: 251, title: "見知らぬ糸", artist: "SPITZ", year: 2026, country: "Japan", album: "見知らぬ糸", note: "出発のアンカー", meta: "出発のアンカー", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797026533},
{ url: "https://open.spotify.com/track/6oSMcbm3LKdqMr1oJH0SqU", duration: 156, title: "ジャージ", artist: "サバシスター", year: 2022, country: "Japan", album: "鯖ノ壱", note: "ブランデー戦記の隣", meta: "ブランデーの隣", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797026784},
{ url: "https://open.spotify.com/track/6QlBJnSLWIZ6eFSWYevBW6", duration: 210, title: "サラダボウル", artist: "Aooo", year: 2024, country: "Japan", album: "Aooo", note: "ブランデー戦記の近傍", meta: "ブランデーの近傍", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797026941},
{ url: "https://open.spotify.com/track/2NiM0Zoxu0knDbJOARicU1", duration: 264, title: "tryna", artist: "Laura day romance", year: 2026, country: "Japan", album: "tryna/地下鉄", note: "今いちばん熱い", meta: "今いちばん熱い", plays: 2, playDays: 1, loved: true, lastPlayAt: 1797027151},
{ url: "https://open.spotify.com/track/2gBHfUuzqb4JP662SOIX7O", duration: 228, title: "Nurse!", artist: "bar italia", year: 2023, country: "UK", album: "Tracey Denim", note: "Double Virgoの隣", meta: "海外の新規枠", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797027416},
{ url: "https://open.spotify.com/track/09ttHg3ZNVgDlYBZa1ZBw0", duration: 221, title: "Starburster", artist: "Fontaines D.C.", year: 2024, country: "Ireland", album: "Romance", note: "高速の推進力", meta: "高速の推進力", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797027645},
{ url: "https://open.spotify.com/track/7b5ZmnRg42LXGAprG0q9hs", duration: 228, title: "オシャレ大作戦", artist: "ネクライトーキー", year: 2018, country: "Japan", album: "ONE!", note: "ブランデー戦記の近傍", meta: "ブランデーの近傍", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797027867},
{ url: "https://open.spotify.com/track/4aZkww5Rhpfuvzmd50yQaQ", duration: 226, title: "内緒", artist: "UNFAIR RULE", year: 2024, country: "Japan", album: "ひとりごと", note: "Laura day romanceの近傍", meta: "Lauraの近傍", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797028095},
{ url: "https://open.spotify.com/track/67ZjPP9Jol63IuJduIx0uv", duration: 216, title: "サブリナ", artist: "家入レオ", year: 2012, country: "Japan", album: "LEO", note: "絶対好き枠", meta: "絶対好き枠", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797028322},
{ url: "https://open.spotify.com/track/5RbV7Ps6HM2tBbxTd3FnDh", duration: 273, title: "水星", artist: "DAOKO", year: 2015, country: "Japan", album: "DAOKO", note: "リズムの覚醒", meta: "リズムの覚醒", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797028538},
{ url: "https://open.spotify.com/track/4wOgBRh7btZbfiERDDYweM", duration: 269, title: "恋におちたら", artist: "Crystal Kay", year: 2005, country: "Japan", album: "恋におちたら", note: "橋候補から", meta: "橋候補から", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797028813},
{ url: "https://open.spotify.com/track/4REdESsPwdig5dM8wwn3bH", duration: 262, title: "ミカヅキ", artist: "さユり", year: 2017, country: "Japan", album: "ミカヅキの航海", note: "絶対好き枠", meta: "絶対好き枠", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797029082},
{ url: "https://open.spotify.com/track/006u4CXVO2cusq08RrMElQ", duration: 332, title: "10月無口な君を忘れる", artist: "あたらよ", year: 2021, country: "Japan", album: "10月無口な君を忘れる", note: "絶対好き枠の首位", meta: "絶対好き枠首位", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797029345},
{ url: "https://open.spotify.com/track/43EeCJAnw8N3iDOlWdqAa3", duration: 263, title: "鬼ヶ島", artist: "Bialystocks", year: 2026, country: "Japan", album: "Savanna", note: "別日リピート組", meta: "別日リピート組", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797029678},
{ url: "https://open.spotify.com/track/24LdCqA8eGxtKGKaxFhSpO", duration: 237, title: "Bilemedim Ki", artist: "Derya Yıldırım & Grup Şimşek", year: 2025, country: "Turkey", album: "Yarın Yoksa", note: "感想のあった曲", meta: "感想のあった曲", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797029942},
{ url: "https://open.spotify.com/track/5RnlUyTKgmd7V6tXdQcKVK", duration: 119, title: "Ready or Not Here I Come (Can't Hide from Love)", artist: "The Delfonics", year: 1969, country: "USA", album: "The Sound Of Sexy Soul", note: "系譜の元ネタ", meta: "系譜の元ネタ", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797030179},
{ url: "https://open.spotify.com/track/3vZO25GdYuqFrR1kzZADnp", duration: 227, title: "Ready or Not", artist: "Fugees", year: 1996, country: "USA", album: "The Score", note: "系譜の先", meta: "系譜の先", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797030299},
{ url: "https://open.spotify.com/track/7egrIESpqX43G3r54eD14b", duration: 208, title: "Pastime Paradise", artist: "Stevie Wonder", year: 1976, country: "USA", album: "Songs In The Key Of Life", note: "系譜dig候補", meta: "系譜dig候補", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797030527},
{ url: "https://open.spotify.com/track/0s1nGaLTeCvTl3if7sllIG", duration: 176, title: "Feather", artist: "Nujabes", year: 2005, country: "Japan", album: "Modal Soul", note: "ジャズ軸のアンカー", meta: "ジャズ軸", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797030735},
{ url: "https://open.spotify.com/track/7Aflm6F9jMApKat1tjvhxT", duration: 352, title: "光るとき", artist: "羊文学", year: 2022, country: "Japan", album: "our hope", note: "集中の山場", meta: "集中の山場", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797030911},
{ url: "https://open.spotify.com/track/1ZIhuqlZhs9iJGxiG66UPV", duration: 235, title: "slowboat", artist: "Homecomings", year: 2024, country: "Japan", album: "see you frail angel. sea adore you.", note: "別日リピート組", meta: "別日リピート組", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797031263},
{ url: "https://open.spotify.com/track/27udJcfu06TvbbOpgfxIlw", duration: 245, title: "金木犀の夜", artist: "きのこ帝国", year: 2018, country: "Japan", album: "タイム・ラプス", note: "夜明け前の残り香", meta: "夜明け前の残り香", plays: 1, playDays: 1, loved: true, lastPlayAt: 1797031499},
{ url: "https://open.spotify.com/track/1xRYcOjkWUT0p9juSMqjcG", duration: 217, title: "Intentions", artist: "宇多田ヒカル", year: 2026, country: "Japan", album: "Intentions", note: "別日リピート組", meta: "別日リピート組", plays: 1, playDays: 1, loved: false, lastPlayAt: 1797031744},
{ url: "https://open.spotify.com/track/1ZcyDDA4S9BQxJaVQNiKQ1", duration: 184, title: "Musica", artist: "Brandy Senki", year: 2022, country: "Japan", album: "Musica", note: "到着前のギア上げ", meta: "到着前のギア上げ", plays: 2, playDays: 1, loved: false, lastPlayAt: 1797034694},
{ url: "https://open.spotify.com/track/08WMcRBYuUEzTnbQ5v9wuq", duration: 265, title: "ら･ら･ら", artist: "大黒摩季", year: 1995, country: "Japan", album: "LA.LA.LA", note: "橋候補から", meta: "橋候補から", plays: 0, playDays: 0, loved: false},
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
ornament: "assets/art/motif-2026-12-11-extra-2.png", kind: "request", title: "あいだにいる人たち",
art: "assets/covers/art-2026-12-11-extra-2.png",
jacket: "assets/covers/jacket-2026-12-11-extra-2.jpg?v=2",
bg: { wide: "assets/bg/bg-2026-12-11-extra-2-wide.jpg", tall: "assets/bg/bg-2026-12-11-extra-2-tall.jpg"},
url: "https://open.spotify.com/playlist/2BddeesKvTV0mI5V5kwUxF",
lead: "好きな領地と領地のあいだに、まだ聴いていない人たちがいる。Discover Mapが見つけた候補10組を、なぜ好きそうなのかの根拠と一緒に一曲ずつ聴いてみる番外編。",
heard: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
tracks: [
{ url: "https://open.spotify.com/track/7lncoC6OYbsvQIHItcDryl",
duration: 289, title: "天使さん", artist: "rubens", year: 2024, country: "Japan", album: "天使さん", note: "tiny yawnの隣人", meta: "tiny yawnの隣人", plays: 2, playDays: 1, loved: false, lastPlayAt: 1796980251},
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
ornament: "assets/art/motif-2026-12-11-extra.png", kind: "request", title: "常磐線が止まった朝の徒歩4.6km",
art: "assets/covers/art-2026-12-11-extra.png",
jacket: "assets/covers/jacket-2026-12-11-extra.jpg",
bg: { wide: "assets/bg/bg-2026-12-11-extra-wide.jpg", tall: "assets/bg/bg-2026-12-11-extra-tall.jpg"},
url: "https://open.spotify.com/playlist/5vyEWnYgUbqpTwbp14Y8PA",
lead: "亀有の人身事故で常磐線各駅停車が止まった金曜の朝、綾瀬から金町まで4.6km・約1時間を歩くための14曲。歩く速さに寄せた定番と近況を、到着の『みなと』まで歩き切る。",
heard: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
tracks: [
{ url: "https://open.spotify.com/track/3L7ISJTvKx56uhsF28aJ4p",
duration: 228, title: "きらり", artist: "Fujii Kaze", year: 2022, country: "Japan", album: "LOVE ALL SERVE ALL", note: "歩き出しの一曲目", meta: "歩き出しの一曲目", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796945136},
{ url: "https://open.spotify.com/track/3P2aSkjcbUYbcYr13EFE8n",
duration: 271, title: "空も飛べるはず", artist: "SPITZ", year: 1994, country: "Japan", album: "CYCLE HIT 1991-1997 Spitz Complete Single Collection", note: "1994年のシングル", meta: "1994年のシングル", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796945364},
{ url: "https://open.spotify.com/track/734EMcGt57JKYQzejY1uGQ",
duration: 192, title: "Sad number", artist: "Laura day romance", year: 2019, country: "Japan", album: "Sad number/ランドリー", meta: "2019年のシングル", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796945637},
{ url: "https://open.spotify.com/track/1ZcyDDA4S9BQxJaVQNiKQ1",
duration: 184, title: "Musica", artist: "Brandy Senki", year: 2022, country: "Japan", album: "Musica", meta: "ヘビロテ中の2022年作", plays: 6, playDays: 2, loved: false, lastPlayAt: 1797034694},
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
duration: 152, title: "IRIS OUT", artist: "Kenshi Yonezu", year: 2025, country: "Japan", album: "IRIS OUT", note: "2025年のシングル", meta: "2025年のシングル", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796947630},
{ url: "https://open.spotify.com/track/27udJcfu06TvbbOpgfxIlw",
duration: 245, title: "金木犀の夜", artist: "Kinokoteikoku", year: 2018, country: "Japan", album: "タイム・ラプス", meta: "『タイム・ラプス』収録", plays: 2, playDays: 2, loved: true, lastPlayAt: 1797031499},
{ url: "https://open.spotify.com/track/64Ce9XO5NHzgPiKZ71j9Rl",
duration: 294, title: "Flavor Of Life", artist: "Hikaru Utada", year: 2007, country: "Japan", album: "HEART STATION", note: "2007年のシングル", meta: "2007年のシングル", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796948640},
{ url: "https://open.spotify.com/track/2ntQxD8vf8suUCiRPzjNpv",
duration: 271, title: "みなと", artist: "SPITZ", year: 2016, country: "Japan", album: "醒めない", note: "到着の締め", meta: "到着の締め、2016年", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796948934}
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
ornament: "assets/art/motif-2026-12-10-extra.png", kind: "request", title: "心にやさしい、安らぐテクノ",
    heard: [0, 1, 2, 3, 4, 5, 6, 7, 8],
art: "assets/covers/art-2026-12-10-extra.png?v=2",
jacket: "assets/covers/jacket-2026-12-10-extra.jpg?v=2",
bg: { wide: "assets/bg/bg-2026-12-10-extra-wide.jpg?v=2", tall: "assets/bg/bg-2026-12-10-extra-tall.jpg?v=2"},
url: "https://open.spotify.com/playlist/5vHZmfQRKj5xukXQ2jjf1z",
lead: "吉村弘とAphex Twinの静けさから入り、Four TetとKiasmosでそっとリズムが立って、最後はÓlafur Arnaldsで静かに沈む、9曲・約39分の安らぐテクノ。",
tracks: [
{ url: "https://open.spotify.com/track/7t3VZQzCG5IW3PHRHT6Tip",
duration: 282, title: "Blink", artist: "Hiroshi Yoshimura", year: 1982, country: "Japan", album: "Music for Nine Post Cards", note: "履歴で3回", meta: "吉村弘の1982年作", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796856891},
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
duration: 264, title: "tryna", artist: "Laura day romance", year: null, country: "Japan", note: "「車輪」の参考音源", meta: "「車輪」の参考音源", plays: 19, playDays: 4, loved: true, lastPlayAt: 1797027151},
{ url: "https://open.spotify.com/track/59hVbgr8rfYkDbHfr8RcGI",
duration: 152, title: "IRIS OUT", artist: "米津玄師", year: 2025, country: "Japan", note: "「春が灯り」の参考音源", meta: "「春が灯り」の参考音源", plays: 2, playDays: 2, loved: false, lastPlayAt: 1796947630},
{ url: "https://open.spotify.com/track/43EeCJAnw8N3iDOlWdqAa3",
duration: 263, title: "鬼ヶ島", artist: "Bialystocks", year: 2026, country: "Japan", album: "Savanna", meta: "2026年作、『Savanna』", plays: 3, playDays: 3, loved: false, lastPlayAt: 1797029678},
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
      duration: 241, title: "Gangsta's Paradise", artist: "Coolio", year: 1995, country: "USA", album: "Gangsta's Paradise" , meta: "1995年作、USAから", plays: 2, playDays: 1, loved: true, lastPlayAt: 1796637146},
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
      duration: 230, title: "kettle", artist: "スピッツ", year: 2026, country: "Japan", album: "kettle" , meta: "2026年作、新作から", plays: 6, playDays: 4, loved: false, lastPlayAt: 1796944508}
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
  },
  {
    date: "2026-12-04",
    ornament: "assets/art/motif-2026-12-04.png", kind: "feature", title: "アナドル・ロック",
    heard: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    art: "assets/covers/art-2026-12-04.png",
    jacket: "assets/covers/jacket-2026-12-04.jpg",
    bg: { wide: "assets/bg/bg-2026-12-04-wide.jpg", tall: "assets/bg/bg-2026-12-04-tall.jpg" },
    url: "https://open.spotify.com/playlist/4jYkiMgQ8IJc5GmoW2JoNm",
    lead: "同じ民謡が、違うバンドの音になるまで。1970年代トルコの録音と、現代のアムステルダムとハンブルクのバンドを、10曲で行き来する。",
    tracks: [
      { url: "https://open.spotify.com/track/1exhrdO2hEcQZZFfwXw8Wu",
      duration: 461, title: "Cemalim", artist: "Erkin Koray", year: 1974, country: "Turkey", album: "Elektronik Türküler" , meta: "1974年作、トルコ", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796337336},
      { url: "https://open.spotify.com/track/4NYQ1giz24QOgb2MYajhBi",
      duration: 243, title: "Cemalım", artist: "Altın Gün", year: 2018, country: "Netherlands", album: "On" , meta: "同じ民謡、2018年版", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796337809},
      { url: "https://open.spotify.com/track/34O420JpYalFVVbjSwEFTn",
      duration: 249, title: "Haliç'te Gün Batışı", artist: "Moğollar", year: null, country: "Turkey", album: "Anadolu Pop" , meta: "トルコのアナドル・ロック", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796338041},
      { url: "https://open.spotify.com/track/41PAQYlr5EikDxgSr1rhJL",
      duration: 203, title: "Resimdeki Gözyaşları", artist: "Cem Karaca", year: null, country: "Turkey", album: "Resimdeki Gözyaşları" , meta: "トルコのアナドル・ロック", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796338290},
      { url: "https://open.spotify.com/track/7iDB2RmJfPGIrgN42PBDLw",
      duration: 265, title: "Dağlar Dağlar - 1. Versiyon", artist: "Barış Manço", year: null, country: "Turkey", album: "Dağlar Dağlar" , meta: "トルコのアナドル・ロック", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796720112},
      { url: "https://open.spotify.com/track/4KPatsGlhe8gB1l45dTzVW",
      duration: 224, title: "İnce İnce Bir Kar Yağar", artist: "Selda Bağcan", year: 1976, country: "Turkey", album: "Türkülerimiz 2" , meta: "1976年作、トルコ", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796720377},
      { url: "https://open.spotify.com/track/4gV7p4DvsWA6tymMcMPKa2",
      duration: 261, title: "Şaşkın", artist: "Erkin Koray", year: null, country: "Turkey", album: "Şaşkın" , meta: "トルコのアナドル・ロック", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796720602},
      { url: "https://open.spotify.com/track/5QO3UJc1gF1ummP75n2b3R",
      duration: 240, title: "Goca Dünya", artist: "Altın Gün", year: 2018, country: "Netherlands", album: "On" , meta: "2018年作、『On』収録", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796720863},
      { url: "https://open.spotify.com/track/5IW1jdBfYhZ8BVGGj7C8Nk",
      duration: 313, title: "Nem Kaldi", artist: "Derya Yıldırım & Grup Şimşek", year: null, country: "Germany", album: "Nem Kaldi" , meta: "ハンブルクのバンド", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796721104},
      { url: "https://open.spotify.com/track/366cSjkLBWFLDxKRqFpioB",
      duration: 168, title: "Hop Bico", artist: "Derya Yıldırım & Grup Şimşek", year: null, country: "Germany", album: "Yarın Yoksa" , meta: "『Yarın Yoksa』収録", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796730520}
    ],
    more: {
      title: "アナドル・ロック——同じ民謡が、違うバンドの音になるまで",
      intro: "同じ旋律の聴き比べから、イスタンブールのバンドの編み直し、再発盤の棚の先にある現代のバンドまで。",
      body: [
        "## 同じ旋律を、二つのバンドで",
        "草野マサムネさんの番組は、2021年4月の「トルコのロックで漫遊記」で Erkin Koray の「Cemalım」と Altın Gün を紹介していました。今日はその Koray の曲{0}を借りて、次に Altın Gün の同じ題材{1}を置きます。Koray の『Elektronik Türküler』（1974年）版は約7分40秒。歌の節が戻ってくる間に、弦の音が横へ伸び、低音が足元を押します。Altın Gün の『On』（2018年）版は、耳に残る旋律を約4分にまとめ、ベースと打楽器の刻みが体の揺れを早めに決めます。二つは同じ録音の別マスターではなく、別の演奏です。まず歌を口ずさめそうな箇所を拾って、次は歌が切れたところのベースを追うと、曲の骨格と編曲の仕事を分けて聴けます。",
        "## イスタンブールのバンドが民謡を編み直す",
        "アナドル・ロックが形になったのは1960年代後半のトルコの都市部です。民謡の節回しやサズ系の弦を、エレキギター、ベース、ドラムの編成へ持ち込むことで、旋律の輪郭を保ちながら、反復の長さや音の重心を組み直せるようになりました。イスタンブールで1967年に出発した Moğollar は、その音楽を「Anadolu Pop」と呼んだ初期の中心格です。{2}は、歌がなくても旋律の輪郭が見える入口。上の旋律が反復のどこで少しずつ姿を変えるかに耳を置くと面白いです。続く Cem Karaca の{3}は、歌の語尾が伸びたあと、伴奏がどう間を埋めるかを聴いてください。{4}は弓で伸びる音の導入から息の長い歌へ。{5}まで来ると、真っすぐ届く歌と、背後で反復する電気楽器の緊張が前に出ます。",
        "## 再発盤の棚から、アムステルダムとハンブルクへ",
        "{6}は、冒頭の長尺版より短い単位でリフが回り、旋律の粘りと拍の切れ味を一緒に味わえます。{7}は、そこからファンク寄りの足取りへ。『On』の公式解説は、Manço、Bağcan、Koray から受けた影響と、民謡の担い手 Neşet Ertaş への敬意を明記しています。Derya Yıldırım & Grup Şimşek の出発点は、2014年のハンブルクの演劇祭。{8}では、声と弦が間を広く取り、低音はその隙間を埋め切りません。締めの{9}は、同じバンドが Leon Michels の制作で録った『Yarın Yoksa』から。声を前に置いたまま、ドラムとベースが曲をせかさずに進めます。聴き終わったら{0}に戻って、同じ節が二度目に来たとき、背後で何が変わったかを追うと、選曲全体がつながります。"
      ]
    }
  },

  {
    date: "2026-12-03",
    ornament: "assets/art/motif-2026-12-03.png", kind: "throwback", title: "静かな揺れ、ほどけるギター",
    heard: [0, 1, 2, 3, 4],
    art: "assets/covers/art-2026-12-03.png",
    jacket: "assets/covers/jacket-2026-12-03.jpg",
    bg: { wide: "assets/bg/bg-2026-12-03-wide.jpg", tall: "assets/bg/bg-2026-12-03-tall.jpg" },
    url: "https://open.spotify.com/playlist/4WifgxzCltIp3qtTjDgEMx",
    lead: "この30日間は聴いていないのに、その前は幾度も戻っていた曲を5曲。静かな揺れから始めて、ギターがほどけていくまで。",
    tracks: [
      { url: "https://open.spotify.com/track/1ZIhuqlZhs9iJGxiG66UPV",
      duration: 235, title: "slowboat", artist: "Homecomings", year: null, country: "Japan", note: "92回・73日" , meta: "92回聴いたお気に入り", plays: 4, playDays: 4, loved: false, lastPlayAt: 1797031263},
      { url: "https://open.spotify.com/track/1GNpmBMk3MUR5uGmcEMttA",
      duration: 224, title: "セゾン", artist: "カネコアヤノ", year: 2019, country: "Japan", album: "燦々" , meta: "2019年作、『燦々』収録", plays: 2, playDays: 2, loved: true, lastPlayAt: 1796428798},
      { url: "https://open.spotify.com/track/7rWtdYFW5l5NlwocQKgoKM",
      duration: 243, title: "カプチーノ", artist: "椎名林檎", year: 2014, country: "Japan", album: "逆輸入 ～港湾局～" , meta: "『逆輸入』収録、2014年", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796251457},
      { url: "https://open.spotify.com/track/0WMobDsDQyLqnWg7FIQeeJ",
      duration: 230, title: "クラシック", artist: "JUDY AND MARY", year: 1997, country: "Japan", album: "THE POWER SOURCE" , meta: "1997年作、旧作", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796251700},
      { url: "https://open.spotify.com/track/0Dy4xCryw1F6rO3c42gVMK",
      duration: 336, title: "桜が咲く前に", artist: "きのこ帝国", year: 2015, country: "Japan", album: "猫とアレルギー" , meta: "『猫とアレルギー』収録", plays: 2, playDays: 2, loved: true, lastPlayAt: 1796986050}
    ],
    more: {
      title: "静かな揺れから、ギターがほどけるまで",
      intro: "30日以上再生がなく、それ以前に複数日にわたって聴いていた5曲を、静かな曲から順に並べる。",
      body: [
        "選曲の基準は、11月3日から12月3日までの30日間に同じ曲の再生記録がなく、その前に複数日に再訪していたことです。回数は採用した録音だけで数え直し、ライブ版やベスト盤の表記は除きました。再生の記録は2021年1月からの Last.fm の履歴に基づきます。",
        "入口は{0}。92回・73日聴いてきて、最後は11月3日でした。声と伴奏の隙間が広く、次の音までの間合いを聴ける曲です。",
        "## 声の輪郭が近づく",
        "{1}は117回・107日、最後は7月24日。声の輪郭が一歩近づく曲で、ギターと歌の間に残る余白を1曲目と比べられます。{2}は107回・91日。言葉を置く位置と伴奏の跳ね方に耳を移すと、流れが明るく切り替わります。",
        "## ギターがほどけるまで",
        "{3}は11回・11日と回数こそ少ないものの、ギターが前へ出てくるところと、伸びる歌の釣り合いが印象に残る曲です。締めは{4}、110回・101日。歌の周りにギターが広がる余韻で終わります。"
      ]
    }
  },

  {
    date: "2026-12-02",
    ornament: "assets/art/motif-2026-12-02.png", kind: "news", title: "路面電車から生まれたジャズ",
    heard: [0, 1, 2, 3, 4, 5],
    art: "assets/covers/art-2026-12-02.png",
    jacket: "assets/covers/jacket-2026-12-02.jpg",
    bg: { wide: "assets/bg/bg-2026-12-02-wide.jpg", tall: "assets/bg/bg-2026-12-02-tall.jpg" },
    url: "https://open.spotify.com/playlist/3ZiNJR0mIW7SEWWO9AU8yc",
    lead: "11月25日朝から12月2日朝までのニュースから、国内3件・海外3件。宇多田ヒカルの共作、舐達麻の新曲、路面電車の運転席から生まれたアルバムなど、6曲で追う。",
    tracks: [
      { url: "https://open.spotify.com/track/1xRYcOjkWUT0p9juSMqjcG",
      duration: 217, title: "Intentions", artist: "宇多田ヒカル", year: 2026, country: "Japan", note: "Floating Pointsと共作" , meta: "Floating Pointsと共作", plays: 8, playDays: 6, loved: false, lastPlayAt: 1797031744},
      { url: "https://open.spotify.com/track/2mMfRKpbjpZEGYtmMZdJcS",
      duration: 263, title: "ONE DAY (feat. VIGORMAN)", artist: "舐達麻", year: 2026, country: "Japan", note: "ビートはUyama Hiroto" , meta: "ビートはUyama Hiroto", plays: 3, playDays: 2, loved: false, lastPlayAt: 1796427796},
      { url: "https://open.spotify.com/track/4DwiHZHNKyd3149LYvm41v",
      duration: 287, title: "City Zen", artist: "Double Virgo", year: 2026, country: "UK", note: "bar italiaの2人" , meta: "bar italiaの2人", plays: 2, playDays: 2, loved: false, lastPlayAt: 1796428059},
      { url: "https://open.spotify.com/track/22rlnqlE2RGFwlF3mdrEah",
      duration: 390, title: "Riviera", artist: "Erica Tucceri", year: 2026, country: "Australia", album: "Route 96" , meta: "オーストラリア、2026年", plays: 2, playDays: 2, loved: false, lastPlayAt: 1796428347},
      { url: "https://open.spotify.com/track/71fZtcuQhLHth7mXUBJP4S",
      duration: 267, title: "昨日のつづき", artist: "H ZETTRIO", year: 2026, country: "Japan", note: "連続配信96曲目" , meta: "連続配信96曲目", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796165294},
      { url: "https://open.spotify.com/track/3LnfmFuUAaz25L243npm8X",
      duration: 328, title: "Where Is the Line - Live at Harpa Hall, Reykjavík", artist: "Björk", year: 2026, country: "Iceland", note: "2021年Harpa公演" , meta: "2021年Harpa公演", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796165562}
    ],
    more: {
      title: "路面電車から生まれたジャズ、ラップをつなぐ歌声",
      intro: "先週の音楽ニュース6件と、それぞれの入口になる曲。前回（11月25日朝）からの1週間分。",
      body: [
        "## 宇多田ヒカル、Floating Pointsとの共作を配信",
        "JR東海のCMで先に使われていた{0}が、フル尺で公開されました。共同制作は Floating Points。保存済みの「Electricity」から入って、歌の後ろで拍がどう進むかを比べるのが入口です。CMの断片から、フル尺で聴ける段階へ移ったニュースです。",
        "## 舐達麻 × VIGORMAN、ビートはUyama Hiroto",
        "{1}は、G PLANTS の脱退公表後のリリース。ビートは Uyama Hiroto が担当し、元になったのは自身の「One Day」（2014年）です。編成の変化を、新曲の声の配置から聴けます。最近話していた、ラップと歌の交代に注目を。",
        "## Double Virgo、ギターの間にシタール",
        "bar italia のメンバー2人によるロンドンのデュオが、『Shakedown』以降初の新曲{2}を配信しました。同じ奏者が別名義で違う編成を試している1曲。シタールとギターの輪郭を、低音がまとめるところが聴きどころです。",
        "## Erica Tucceri、運転席のメモから初アルバム",
        "メルボルン出身・ロンドン拠点のフルート奏者。路面電車を運転する仕事の合間に浮かんだ旋律を、勤務後にスマホへ歌って残したのが制作の出発点で、初アルバム『Route 96』が配信されました。{3}は、フルートを聴きながら、ダブ寄りの低音と空間にも耳を移せる曲です。",
        "## H ZETTRIO、連続配信の96曲目",
        "ピアノ・ベース・ドラムのトリオが、公式の100か月連続シングル企画の第96弾{4}を公開しました。アルバム周期とは違う、毎月の発表で変化を追える取り組みです。柔らかいピアノの旋律に、ベースがどの位置で返すかを聴いてください。",
        "## Björk、レイキャビクの合唱公演をアルバム化",
        "2021年の Harpa 公演が、50人の Hamrahlíð Choir とオルガンを迎えたライブアルバムになりました。『Medúlla』中心の公演を、現地の合唱団との録音で残した作品です。{5}では、合唱が和声と打楽器的なリズムの両方に聞こえる場面があります。"
      ]
    }
  },

  {
    date: "2026-12-01",
    ornament: "assets/art/motif-2026-12-01.png", kind: "deepen", title: "声と伴奏の距離",
    heard: [0, 1, 2, 3, 4],
    art: "assets/covers/art-2026-12-01.png",
    jacket: "assets/covers/jacket-2026-12-01.jpg",
    bg: { wide: "assets/bg/bg-2026-12-01-wide.jpg", tall: "assets/bg/bg-2026-12-01-tall.jpg" },
    url: "https://open.spotify.com/playlist/3a2ixFXehZHPhKNLONKci9",
    lead: "月曜便で取り上げた「無添加」を起点に、同じアルバムの曲と別のバンドの曲で、歌と伴奏の距離を聴き比べる5曲。5曲とも既知の曲から選んだ。",
    tracks: [
      { url: "https://open.spotify.com/track/3eBnnXKEXXgsVIp9xhVdpR",
      duration: 321, title: "無添加", artist: "エルスウェア紀行", year: null, country: "Japan", note: "起点・保存済み" , meta: "起点・保存済み", plays: 2, playDays: 2, loved: true, lastPlayAt: 1796342923},
      { url: "https://open.spotify.com/track/0HNUvAmscgfyIMyQfsZn5x",
      duration: 238, title: "温度と一部", artist: "エルスウェア紀行", year: null, country: "Japan", note: "朝に続けて流れた曲" , meta: "朝に続けて流れた曲", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796076715},
      { url: "https://open.spotify.com/track/6YdoLMSxmmbv8Dw5l5ENDJ",
      duration: 316, title: "ひかりの国", artist: "エルスウェア紀行", year: null, country: "Japan", note: "同じアルバムから" , meta: "同じアルバムから", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796076953},
      { url: "https://open.spotify.com/track/0O6uPtRh1zw2FsUg2gY9Uj",
      duration: 291, title: "あなたを踊らせたい", artist: "エルスウェア紀行", year: null, country: "Japan", note: "保存済み" , meta: "保存済みの1曲", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796077273},
      { url: "https://open.spotify.com/track/2eJcQPq8NIdPw0ijl1lZRu",
      duration: 285, title: "透明", artist: "Laura day romance", year: null, country: "Japan", note: "別のバンドで比較" , meta: "別のバンドで比較", plays: 2, playDays: 2, loved: true, lastPlayAt: 1796994456}
    ],
    more: {
      title: "「無添加」から、声と伴奏の距離を聴く",
      intro: "週末の実際の再生順から始め、同じアルバムの2曲に戻り、最後は別のバンドで比べる。",
      body: [
        "起点は{0}。昨年の12月から聴いていて、これまでに73回・58日。11月30日の月曜便で採用し、Spotify でも保存済みでした。音数よりも、歌い出しの間と声の終わりに耳を置く曲です。11月28日と29日の朝は、どちらも{0}の直後に{1}が流れました。実際の並びを、そのまま今日の入口にします。{1}では、伸ばした声のあと、伴奏が何を置くかを聴き比べてください。",
        "## 同じアルバムの中で",
        "{2}は、声の奥にある音にも耳を向けて、歌が前に来る瞬間との距離の変化を聴く曲です。{3}で少し体を動かす側へ。歌に続いて、拍の輪郭に注意を移します。",
        "## 別のバンドで比べる",
        "最後は別のバンドの{4}。Laura day romance でも、歌を追うときとギターを追うときで、同じ箇所の聴こえ方が変わります。今回の5曲はすべて既知の曲です。アーティスト全体の好みを決めるものではなく、耳の置き方を変えるための5曲として並べました。"
      ]
    }
  },

  {
    date: "2026-11-30",
    ornament: "assets/art/motif-2026-11-30.png", kind: "listening", title: "スピッツの新作のあとで",
    heard: [0, 1, 2, 3, 4, 7, 8],
    art: "assets/covers/art-2026-11-30.png",
    jacket: "assets/covers/jacket-2026-11-30.jpg",
    bg: { wide: "assets/bg/bg-2026-11-30-wide.jpg", tall: "assets/bg/bg-2026-11-30-tall.jpg" },
    url: "https://open.spotify.com/playlist/5JjS8D2rVWoCyvFLuKsrT5",
    lead: "先週の再生記録を集計すると、全体の件数が減るなかでスピッツの比率が上がっていた。新作を一周したあと、どの曲に戻ったかを、履歴にない7曲と一緒に辿る。",
    tracks: [
      { url: "https://open.spotify.com/track/0DgetEMM7IyRvEBv4wytZC",
      duration: 227, title: "破る歌", artist: "スピッツ", year: null, country: "Japan", album: "kettle" , meta: "新作『kettle』から", plays: 9, playDays: 6, loved: false, lastPlayAt: 1796806836},
      { url: "https://open.spotify.com/track/6RQ1lcLa3mCdnPb9fjzqAu",
      duration: 301, title: "ペーパームーンにこしかけて", artist: "the pillows", year: 1992, country: "Japan", album: "ホワイト インカーネイション" , meta: "1992年作、the pillows", plays: 1, playDays: 1, loved: true, lastPlayAt: 1796024630},
      { url: "https://open.spotify.com/track/1X9ykmmV01u14Pbyn9UWnT",
      duration: 220, title: "Metal Baby", artist: "Teenage Fanclub", year: 1991, country: "UK", album: "Bandwagonesque" , meta: "1991年作、UKから", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796024931},
      { url: "https://open.spotify.com/track/4iNVdv8dp78FqTR6Wn8WHf",
      duration: 232, title: "Nothing to Be Done", artist: "The Pastels", year: 1989, country: "UK", album: "Sittin' Pretty" , meta: "1989年作、UKから", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796025151},
      { url: "https://open.spotify.com/track/4pwNvwPxMa0q2SbqHDJDMx",
      duration: 263, title: "Cattle And Cane", artist: "The Go-Betweens", year: 1983, country: "Australia", album: "Before Hollywood" , meta: "1983年作、豪州から", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796025384},
      { url: "https://open.spotify.com/track/4NT4LbSip4Es4stbiC27jT",
      duration: 171, title: "Any Time Of Day", artist: "The Lemon Twigs", year: 2023, country: "USA", album: "Everything Harmony" , meta: "2023年作、USAから", plays: 0, playDays: 0, loved: false},
      { url: "https://open.spotify.com/track/2Wk8vEamlVBBalBi24NnU1",
      duration: 176, title: "Sarah", artist: "Alex G", year: 2012, country: "USA", album: "Trick" , meta: "2012年作、Alex G", plays: 0, playDays: 0, loved: false},
      { url: "https://open.spotify.com/track/3eBnnXKEXXgsVIp9xhVdpR",
      duration: 321, title: "無添加", artist: "エルスウェア紀行", year: null, country: "Japan", note: "73回・58日" , meta: "73回聴いたお気に入り", plays: 3, playDays: 3, loved: true, lastPlayAt: 1796342923},
      { url: "https://open.spotify.com/track/4gFlHAye7To29Fs4UszQUH",
      duration: 180, title: "I Get Along Without You Very Well (Except Sometimes) - Vocal Version", artist: "チェット・ベイカー", year: 1954, country: "USA", album: "Chet Baker Sings" , meta: "1954年作、Chet Baker", plays: 1, playDays: 1, loved: false, lastPlayAt: 1796030713}
    ],
    more: {
      title: "スピッツの新作を一周したあと、どの曲に戻ったか",
      intro: "直近7日の再生記録の観測と、そこから選んだ9曲の並びを読む。",
      body: [
        "直近7日（11月23〜29日）の再生は394件で、前の7日の571件から減りました。そのなかでスピッツは28件・4.9%から108件・27.4%へ。30日で見るとスピッツ218件、米津玄師161件、エイプリルブルー119件でした。再生が減るなかで、スピッツの比率が上がった週です。",
        "## 通し聴きと、作品を離れた再登場",
        "新作『kettle』は、11月25日の朝に13曲が収録順に並びました。同作は54件・4日。{0}と「灯を護る」は各8件・2日で、スタジオ版とライブ版が半々でした。通しで聴いたことと、別の日・別の並びに曲が戻ってくることは分けて見たいところです。後者は、曲単位の関心を調べる候補になります。",
        "## 朝に現れた曲",
        "{7}は4件・3日、そのうち朝5〜9時が3件でした。直近7日の全体では、同じ時間帯は22.8%。朝の並びに馴染む曲なのかもしれません。11月28日と29日の朝は、直後にどちらも「温度と一部」が流れていました。",
        "## 今日の9曲",
        "冒頭は{0}。ライブ版と聴き比べられるよう、スタジオ版を置きました。既知は{0}と{7}の2曲で、残り7曲は履歴にない曲です。{1}のギターの残響と素直な旋律でスピッツからつなぎ、{2}の歪んだギター、{3}の揃いすぎないギターポップ、{4}の少し引っかかるギターの反復へ。{5}でオルガンとコーラスに音色を広げ、{6}の身近な声をはさんで、{7}で耳を声と伴奏の距離に戻し、最後は{8}で、歌と小編成の間合いを比べます。"
      ]
    }
  }
];
