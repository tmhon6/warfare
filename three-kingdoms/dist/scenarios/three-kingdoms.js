/* Three Kingdoms. The map and the garrisons below are those of AD 219; `starts` adds the years 208 and 228.
   Map units are 1000 wide by 820 tall. Troops are in thousands of soldiers. */
WARFARE.register({
  id: 'three-kingdoms',
  name: { en: 'Three Kingdoms', ko: '삼국지' },
  place: { en: 'China', ko: '중국' },
  startYear: 219,
  practice: { chapter: 93, year: '228', side: 'shu', from: 'hanzhong', to: 'tianshui' },
  /* how names are written: each language in its own script and in roman letters. The first is the default. hanja supplies traditional Korean readings on demand. */
  langs: [
    { id: 'hangul', label: '한글' }, { id: 'hanzi', label: '简体中文' }, { id: 'hanja', label: '繁體中文' }, { id: 'kanji', label: '日本語' },
    { id: 'ko', label: { en: 'Korean romaja', ko: '한국어 로마자' } }, { id: 'zh', label: { en: 'Pinyin', ko: '중국어 병음' } }, { id: 'ja', label: { en: 'Rōmaji', ko: '일본어 로마자' } },
    { id: 'vi', label: 'Tiếng Việt' }, { id: 'th', label: 'ไทย' }, { id: 'thl', label: { en: 'Thai romanized', ko: '태국어 로마자' } }
  ],
  blurb: {
    en: 'The Han empire has broken apart. {f:wei} holds the north, {f:shu} the mountains of the west and {f:wu} the great river. Unite the realm.',
    ko: '한나라가 무너졌습니다. {f:wei}{은/는} 북쪽을, {f:shu}{은/는} 서쪽의 산악을, {f:wu}{은/는} 큰 강을 차지했습니다. 천하를 통일하세요.'
  },
  /* shown before the first turn. {f:id} is a kingdom, {r:id} its ruler, {p:id} a province */
  story: {
    en: "It is AD 219. The Han dynasty has ruled for four hundred years, but it is now an empire in name only. Three lords have carved it up: {r:wei} in the north, {r:shu} in the west and {r:wu} in the south-east. Each says he will set the world right. Only one can.",
    ko: "서기 219년. 400년을 이어 온 한나라는 이제 이름만 남았습니다. 세 영웅이 천하를 나누었습니다. 북쪽의 {r:wei}, 서쪽의 {r:shu}, 동남쪽의 {r:wu}. 저마다 세상을 바로잡겠다고 하지만, 그럴 수 있는 것은 하나뿐입니다."
  },
  map: { w: 1000, h: 820 },
  factions: [
    { id: 'wei', plan: 'cavalry', emblem: '魏', name: { hangul: "위", ko: "Wi", hanja: "魏", hanzi: "魏", zh: "Wei", kanji: "魏", ja: "Gi" }, ruler: { hangul: "조조", ko: "Jo Jo", hanja: "曹操", hanzi: "曹操", zh: "Cao Cao", kanji: "曹操", ja: "Sō Sō" }, color: '#394781', line: ['caocao', 'caopi', 'caorui', 'simazhao'], capital: 'xuchang', gold: 12, level: 'easy',
      intro: { en: "You are {r:wei}, lord of the north. You hold the old capitals and the richest farmland, and your army is the largest. But your borders are long: {f:shu} presses from the mountains at {p:hanzhong}, and {f:wu} guards the river across from {p:hefei}. Hold the line at {p:xiangyang} and {p:hefei}, then break one rival before the two join against you.",
        ko: "당신은 북방의 주인 {r:wei}입니다. 옛 수도들과 가장 기름진 땅을 가졌고 군대도 가장 큽니다. 하지만 국경이 깁니다. {f:shu}{은/는} {p:hanzhong}의 산에서 밀고 내려오고, {f:wu}{은/는} {p:hefei} 앞의 강을 지킵니다. {p:xiangyang}{과/와} {p:hefei}에서 버티면서, 두 나라가 손잡기 전에 한쪽을 먼저 꺾으세요." },
      about: { en: 'The largest kingdom, rich and strong, but with enemies on every side.', ko: '가장 크고 부유하며 강한 나라. 하지만 사방이 적입니다.' } },
    { id: 'shu', plan: 'passes', emblem: '蜀', name: { hangul: "촉", ko: "Chok", hanja: "蜀", hanzi: "蜀", zh: "Shu", kanji: "蜀", ja: "Shoku" }, ruler: { hangul: "유비", ko: "Yu Bi", hanja: "劉備", hanzi: "刘备", zh: "Liu Bei", kanji: "劉備", ja: "Ryū Bi" }, color: '#5ecaca', line: ['liubei', 'liushan'], capital: 'chengdu', gold: 10, level: 'hard',
      intro: { en: "You are {r:shu}, who rose from nothing to rule the west. Your land is small but ringed by mountains, and no one has better generals. {p:hanzhong} is your northern gate and {p:jiangling} your foothold on the great river; both touch the enemy. {f:wei} is far stronger than you. Strike where its line is thin, and don't quarrel with {f:wu} while {f:wei} towers over you both.",
        ko: "당신은 맨손으로 일어나 서쪽을 차지한 {r:shu}입니다. 땅은 작지만 산이 둘러싸고 있고, 장수는 누구보다 뛰어납니다. {p:hanzhong}{은/는} 북쪽 관문이고 {p:jiangling}{은/는} 큰 강의 발판인데, 둘 다 적과 맞닿아 있습니다. {f:wei}{은/는} 훨씬 강합니다. 적의 방어가 얇은 곳을 치고, {f:wei}{이/가} 두 나라보다 큰 동안에는 {f:wu}{과/와} 다투지 마세요." },
      about: { en: 'Small, but walled in by mountains and led by the finest generals.', ko: '작지만 험한 산이 지켜 주고, 가장 뛰어난 장수들이 이끕니다.' } },
    { id: 'wu', plan: 'fleet', emblem: '吳', name: { hangul: "오", ko: "O", hanja: "吳", hanzi: "吴", zh: "Wu", kanji: "呉", ja: "Go" }, ruler: { hangul: "손권", ko: "Son Gwon", hanja: "孫權", hanzi: "孙权", zh: "Sun Quan", kanji: "孫権", ja: "Son Ken" }, color: '#cc7942', line: ['sunquan', 'sunliang'], capital: 'jianye', gold: 10, level: 'medium',
      intro: { en: "You are {r:wu}, the third of your family to rule the south-east. The great river is your wall and your rich cities lie along the coast. {f:wei} looms across the river at {p:hefei}. Upstream, {f:shu} holds {p:jiangling}, which you have long wanted. The wild south has no strong master yet. Grow there, keep the river line, and choose your moment.",
        ko: "당신은 강동에서 3대째 다스려 온 {r:wu}입니다. 큰 강이 성벽이 되어 주고, 부유한 성들이 바닷가를 따라 있습니다. 강 건너 {p:hefei}에는 {f:wei}{이/가} 버티고 있습니다. 상류의 {p:jiangling}{은/는} {f:shu}{이/가} 쥐고 있는데, 오래 탐내 온 땅입니다. 남쪽의 거친 땅에는 아직 강한 주인이 없습니다. 그곳에서 힘을 키우고 강을 지키며 때를 기다리세요." },
      about: { en: 'Masters of the great river, with rich cities along the coast.', ko: '큰 강의 주인. 바닷가를 따라 부유한 성들이 있습니다.' } },
    { id: 'free', name: { en: 'Local lords', ko: '지방 호족', hanja: '地方豪族', kanji: '地方豪族' },
      about: { en: 'Small lords on the edges of the map. They defend their land but attack no one.', ko: '지도 가장자리의 작은 세력들. 자기 땅은 지키지만 먼저 공격하지 않습니다.' }, color: '#8b8372', neutral: true }
  ],
  provinces: [
    { id: 'wuwei', name: { hangul: "무위", ko: "Muwi", hanja: "武威", hanzi: "武威", zh: "Wuwei", kanji: "武威", ja: "Bui" }, x: 120, y: 200, owner: 'wei', troops: 3, income: 1, terrain: 'plain' },
    { id: 'tianshui', name: { hangul: "천수", ko: "Cheonsu", hanja: "天水", hanzi: "天水", zh: "Tianshui", kanji: "天水", ja: "Tensui" }, x: 230, y: 300, owner: 'wei', troops: 4, income: 1, terrain: 'mountain' },
    { id: 'changan', name: { hangul: "장안", ko: "Jangan", hanja: "長安", hanzi: "长安", zh: "Chang'an", kanji: "長安", ja: "Chōan" }, x: 350, y: 310, owner: 'wei', troops: 7, income: 2, terrain: 'hills' },
    { id: 'jinyang', name: { hangul: "진양", ko: "Jinyang", hanja: "晉陽", hanzi: "晋阳", zh: "Jinyang", kanji: "晋陽", ja: "Shin'yō" }, x: 480, y: 170, owner: 'wei', troops: 3, income: 2, terrain: 'hills' },
    { id: 'luoyang', name: { hangul: "낙양", ko: "Nagyang", hanja: "洛陽", hanzi: "洛阳", zh: "Luoyang", kanji: "洛陽", ja: "Rakuyō" }, x: 480, y: 310, owner: 'wei', troops: 5, income: 3, terrain: 'plain' },
    { id: 'ye', name: { hangul: "업", ko: "Eop", hanja: "鄴", hanzi: "邺", zh: "Ye", kanji: "鄴", ja: "Gyō" }, x: 600, y: 210, owner: 'wei', troops: 6, income: 3, terrain: 'plain' },
    { id: 'beiping', name: { hangul: "북평", ko: "Bukpyeong", hanja: "北平", hanzi: "北平", zh: "Beiping", kanji: "北平", ja: "Hokuhei" }, x: 690, y: 100, owner: 'wei', troops: 3, income: 2, terrain: 'plain' },
    { id: 'xiangping', name: { hangul: "양평", ko: "Yangpyeong", hanja: "襄平", hanzi: "襄平", zh: "Xiangping", kanji: "襄平", ja: "Jōhei" }, x: 850, y: 70, owner: 'free', troops: 5, income: 1, terrain: 'hills' },
    { id: 'beihai', name: { hangul: "북해", ko: "Bukhae", hanja: "北海", hanzi: "北海", zh: "Beihai", kanji: "北海", ja: "Hokkai" }, x: 775, y: 240, owner: 'wei', troops: 3, income: 2, terrain: 'plain' },
    { id: 'chenliu', name: { hangul: "진류", ko: "Jillyu", hanja: "陳留", hanzi: "陈留", zh: "Chenliu", kanji: "陳留", ja: "Chinryū" }, x: 610, y: 310, owner: 'wei', troops: 4, income: 2, terrain: 'plain' },
    { id: 'xuchang', name: { hangul: "허창", ko: "Heochang", hanja: "許昌", hanzi: "许昌", zh: "Xuchang", kanji: "許昌", ja: "Kyoshō" }, x: 590, y: 395, owner: 'wei', troops: 8, income: 3, terrain: 'plain' },
    { id: 'xiapi', name: { hangul: "하비", ko: "Habi", hanja: "下邳", hanzi: "下邳", zh: "Xiapi", kanji: "下邳", ja: "Kahi" }, x: 760, y: 345, owner: 'wei', troops: 4, income: 2, terrain: 'plain' },
    { id: 'wan', name: { hangul: "완", ko: "Wan", hanja: "宛", hanzi: "宛", zh: "Wan", kanji: "宛", ja: "En" }, x: 490, y: 410, owner: 'wei', troops: 5, income: 2, terrain: 'plain' },
    { id: 'shouchun', name: { hangul: "수춘", ko: "Suchun", hanja: "壽春", hanzi: "寿春", zh: "Shouchun", kanji: "寿春", ja: "Jushun" }, x: 695, y: 415, owner: 'wei', troops: 4, income: 2, terrain: 'plain' },
    { id: 'hefei', name: { hangul: "합비", ko: "Hapbi", hanja: "合肥", hanzi: "合肥", zh: "Hefei", kanji: "合肥", ja: "Gappi" }, x: 710, y: 490, owner: 'wei', troops: 6, income: 2, terrain: 'river' },
    { id: 'xiangyang', name: { hangul: "양양", ko: "Yangyang", hanja: "襄陽", hanzi: "襄阳", zh: "Xiangyang", kanji: "襄陽", ja: "Jōyō" }, x: 480, y: 490, owner: 'wei', troops: 7, income: 2, terrain: 'river' },
    { id: 'hanzhong', name: { hangul: "한중", ko: "Hanjung", hanja: "漢中", hanzi: "汉中", zh: "Hanzhong", kanji: "漢中", ja: "Kanchū" }, x: 320, y: 400, owner: 'shu', troops: 8, income: 2, terrain: 'mountain' },
    { id: 'zitong', name: { hangul: "자동", ko: "Jadong", hanja: "梓潼", hanzi: "梓潼", zh: "Zitong", kanji: "梓潼", ja: "Shidō" }, x: 245, y: 455, owner: 'shu', troops: 4, income: 2, terrain: 'mountain' },
    { id: 'chengdu', name: { hangul: "성도", ko: "Seongdo", hanja: "成都", hanzi: "成都", zh: "Chengdu", kanji: "成都", ja: "Seito" }, x: 180, y: 530, owner: 'shu', troops: 7, income: 4, terrain: 'plain' },
    { id: 'jiangzhou', name: { hangul: "강주", ko: "Gangju", hanja: "江州", hanzi: "江州", zh: "Jiangzhou", kanji: "江州", ja: "Kōshū" }, x: 290, y: 560, owner: 'shu', troops: 4, income: 2, terrain: 'hills' },
    { id: 'yongan', name: { hangul: "영안", ko: "Yeongan", hanja: "永安", hanzi: "永安", zh: "Yong'an", kanji: "永安", ja: "Eian" }, x: 385, y: 520, owner: 'shu', troops: 4, income: 1, terrain: 'mountain' },
    { id: 'jiangling', name: { hangul: "강릉", ko: "Gangneung", hanja: "江陵", hanzi: "江陵", zh: "Jiangling", kanji: "江陵", ja: "Kōryō" }, x: 470, y: 575, owner: 'shu', troops: 9, income: 3, terrain: 'river' },
    { id: 'wuling', name: { hangul: "무릉", ko: "Mureung", hanja: "武陵", hanzi: "武陵", zh: "Wuling", kanji: "武陵", ja: "Buryō" }, x: 400, y: 640, owner: 'shu', troops: 3, income: 1, terrain: 'hills' },
    { id: 'lingling', name: { hangul: "영릉", ko: "Yeongneung", hanja: "零陵", hanzi: "零陵", zh: "Lingling", kanji: "零陵", ja: "Reiryō" }, x: 450, y: 715, owner: 'shu', troops: 3, income: 1, terrain: 'hills' },
    { id: 'jianning', name: { hangul: "건녕", ko: "Geonnyeong", hanja: "建寧", hanzi: "建宁", zh: "Jianning", kanji: "建寧", ja: "Kennei" }, x: 200, y: 670, owner: 'free', troops: 6, income: 1, terrain: 'mountain' },
    { id: 'jiaozhi', name: { hangul: "교지", ko: "Gyoji", hanja: "交趾", hanzi: "交趾", zh: "Jiaozhi", kanji: "交趾", ja: "Kōshi" }, x: 380, y: 785, owner: 'free', troops: 4, income: 1, terrain: 'plain' },
    { id: 'jiangxia', name: { hangul: "강하", ko: "Gangha", hanja: "江夏", hanzi: "江夏", zh: "Jiangxia", kanji: "江夏", ja: "Kōka" }, x: 575, y: 540, owner: 'wu', troops: 7, income: 2, terrain: 'river' },
    { id: 'chaisang', name: { hangul: "시상", ko: "Sisang", hanja: "柴桑", hanzi: "柴桑", zh: "Chaisang", kanji: "柴桑", ja: "Saisō" }, x: 670, y: 600, owner: 'wu', troops: 6, income: 2, terrain: 'river' },
    { id: 'jianye', name: { hangul: "건업", ko: "Geoneop", hanja: "建業", hanzi: "建业", zh: "Jianye", kanji: "建業", ja: "Kengyō" }, x: 805, y: 505, owner: 'wu', troops: 8, income: 4, terrain: 'river' },
    { id: 'wu', name: { hangul: "오", ko: "O", hanja: "吳", hanzi: "吴", zh: "Wu", kanji: "呉", ja: "Go" }, x: 875, y: 555, owner: 'wu', troops: 4, income: 3, terrain: 'plain' },
    { id: 'kuaiji', name: { hangul: "회계", ko: "Hoegye", hanja: "會稽", hanzi: "会稽", zh: "Kuaiji", kanji: "会稽", ja: "Kaikei" }, x: 860, y: 635, owner: 'wu', troops: 3, income: 2, terrain: 'plain' },
    { id: 'jianan', name: { hangul: "건안", ko: "Geonan", hanja: "建安", hanzi: "建安", zh: "Jian'an", kanji: "建安", ja: "Ken'an" }, x: 780, y: 710, owner: 'free', troops: 4, income: 1, terrain: 'mountain' },
    { id: 'changsha', name: { hangul: "장사", ko: "Jangsa", hanja: "長沙", hanzi: "长沙", zh: "Changsha", kanji: "長沙", ja: "Chōsa" }, x: 550, y: 645, owner: 'wu', troops: 5, income: 2, terrain: 'plain' },
    { id: 'guiyang', name: { hangul: "계양", ko: "Gyeyang", hanja: "桂陽", hanzi: "桂阳", zh: "Guiyang", kanji: "桂陽", ja: "Keiyō" }, x: 560, y: 725, owner: 'wu', troops: 3, income: 1, terrain: 'hills' },
    { id: 'nanhai', name: { hangul: "남해", ko: "Namhae", hanja: "南海", hanzi: "南海", zh: "Nanhai", kanji: "南海", ja: "Nankai" }, x: 650, y: 785, owner: 'wu', troops: 3, income: 2, terrain: 'plain' }
  ],
  links: [
    ['wuwei', 'tianshui'], ['tianshui', 'changan'], ['tianshui', 'hanzhong'], ['changan', 'luoyang'], ['changan', 'hanzhong'],
    ['changan', 'wan'], ['jinyang', 'luoyang'], ['jinyang', 'ye'], ['jinyang', 'beiping'], ['luoyang', 'chenliu'], ['luoyang', 'wan'],
    ['luoyang', 'xuchang'], ['ye', 'beiping'], ['ye', 'beihai'], ['ye', 'chenliu'], ['beiping', 'xiangping'], ['beihai', 'xiapi'],
    ['chenliu', 'xuchang'], ['chenliu', 'xiapi'], ['xuchang', 'wan'], ['xuchang', 'shouchun'], ['xiapi', 'shouchun'], ['xiapi', 'jianye'],
    ['wan', 'xiangyang'], ['shouchun', 'hefei'], ['hefei', 'jianye'], ['hefei', 'chaisang'], ['xiangyang', 'jiangling'],
    ['xiangyang', 'jiangxia'], ['xiangyang', 'hanzhong'], ['hanzhong', 'zitong'], ['zitong', 'chengdu'], ['zitong', 'jiangzhou'],
    ['chengdu', 'jiangzhou'], ['chengdu', 'jianning'], ['jiangzhou', 'yongan'], ['jiangzhou', 'jianning'], ['yongan', 'jiangling'],
    ['jiangling', 'wuling'], ['jiangling', 'jiangxia'], ['jiangling', 'changsha'], ['wuling', 'lingling'], ['wuling', 'changsha'],
    ['lingling', 'guiyang'], ['lingling', 'changsha'], ['lingling', 'jiaozhi'], ['jianning', 'jiaozhi'], ['jiangxia', 'chaisang'],
    ['jiangxia', 'changsha'], ['chaisang', 'jianye'], ['chaisang', 'changsha'], ['chaisang', 'jianan'], ['jianye', 'wu'],
    ['wu', 'kuaiji'], ['kuaiji', 'jianan'], ['jianan', 'nanhai'], ['changsha', 'guiyang'], ['guiyang', 'nanhai'], ['nanhai', 'jiaozhi']
  ],
  generals: [
    { id: 'caocao', name: { hangul: "조조", ko: "Jo Jo", hanja: "曹操", hanzi: "曹操", zh: "Cao Cao", kanji: "曹操", ja: "Sō Sō" }, skills: ['rally'], fac: 'wei', at: 'xuchang', atk: 3, def: 3, loyal: 5, died: 220,
      bio: { en: "Ruler of {f:wei}. A brilliant, ruthless strategist, and a poet.", ko: "{f:wei}의 군주. 냉철하고 뛰어난 전략가이자 시인." } },
    { id: 'simayi', name: { hangul: "사마의", ko: "Sama Ui", hanja: "司馬懿", hanzi: "司马懿", zh: "Sima Yi", kanji: "司馬懿", ja: "Shiba I" }, skills: ['insight'], fac: 'wei', at: 'luoyang', atk: 2, def: 4, loyal: 3, wits: 'wary', died: 251,
      bio: { en: "Patient, cunning adviser. He never loses by rushing.", ko: "참을성 많고 꾀 많은 책사. 서두르다 지는 법이 없습니다." } },
    { id: 'zhangliao', name: { hangul: "장료", ko: "Jang Ryo", hanja: "張遼", hanzi: "张辽", zh: "Zhang Liao", kanji: "張遼", ja: "Chō Ryō" }, skills: ['charge'], fac: 'wei', at: 'hefei', atk: 4, def: 3, loyal: 4, died: 222,
      bio: { en: "The terror of {f:wu}. He once broke a huge army at {p:hefei} with 800 men.", ko: "{f:wu}의 공포. {p:hefei}에서 800명으로 대군을 무너뜨렸습니다." } },
    { id: 'caoren', name: { hangul: "조인", ko: "Jo In", hanja: "曹仁", hanzi: "曹仁", zh: "Cao Ren", kanji: "曹仁", ja: "Sō Jin" }, skills: ['wall'], fac: 'wei', at: 'xiangyang', atk: 2, def: 4, loyal: 5, died: 223,
      bio: { en: "Cousin of {g:caocao}. The best defender of walls in the north.", ko: "{g:caocao}의 사촌. 성을 지키는 데는 북방 제일." } },
    { id: 'xuhuang', name: { hangul: "서황", ko: "Seo Hwang", hanja: "徐晃", hanzi: "徐晃", zh: "Xu Huang", kanji: "徐晃", ja: "Jo Kō" }, skills: ['ambush'], fac: 'wei', at: 'wan', atk: 3, def: 2, loyal: 4, died: 227,
      bio: { en: "A disciplined commander who never leaves an opening.", ko: "군율이 엄하고 빈틈을 보이지 않는 지휘관." } },
    { id: 'zhanghe', name: { hangul: "장합", ko: "Jang Hap", hanja: "張郃", hanzi: "张郃", zh: "Zhang He", kanji: "張郃", ja: "Chō Kō" }, skills: ['ambush'], fac: 'wei', at: 'changan', atk: 3, def: 3, loyal: 2, died: 231,
      bio: { en: "Veteran of a hundred battles, quick to adapt.", ko: "백전노장. 상황에 맞춰 빠르게 움직입니다." } },
    { id: 'caozhang', name: { hangul: "조창", ko: "Jo Chang", hanja: "曹彰", hanzi: "曹彰", zh: "Cao Zhang", kanji: "曹彰", ja: "Sō Shō" }, skills: ['charge'], fac: 'wei', at: 'beiping', atk: 3, def: 1, loyal: 4, from: 216, died: 223,
      bio: { en: "Son of {g:caocao}. Fierce in a charge, careless in defense.", ko: "{g:caocao}의 아들. 돌격은 사납지만 수비는 허술합니다." } },
    { id: 'liubei', name: { hangul: "유비", ko: "Yu Bi", hanja: "劉備", hanzi: "刘备", zh: "Liu Bei", kanji: "劉備", ja: "Ryū Bi" }, skills: ['rally'], fac: 'shu', at: 'chengdu', atk: 2, def: 2, loyal: 5, died: 223, diedIn: 1,
      bio: { en: "Ruler of {f:shu}. Loved by his people; his sworn brothers follow him anywhere.", ko: "{f:shu}의 군주. 백성의 사랑을 받고, 의형제들이 어디든 따릅니다." } },
    { id: 'zhugeliang', name: { hangul: "제갈량", ko: "Jegal Ryang", hanja: "諸葛亮", hanzi: "诸葛亮", zh: "Zhuge Liang", kanji: "諸葛亮", ja: "Shokatsu Ryō" }, skills: ['fire', 'insight'], fac: 'shu', at: 'chengdu', atk: 3, def: 5, loyal: 5, died: 234, diedIn: 2,
      bio: { en: "The Sleeping Dragon, chief minister of {f:shu}. The finest mind of the age.", ko: "와룡이라 불리는 {f:shu}의 승상. 당대 최고의 지략가." } },
    { id: 'guanyu', name: { hangul: "관우", ko: "Gwan U", hanja: "關羽", hanzi: "关羽", zh: "Guan Yu", kanji: "関羽", ja: "Kan U" }, skills: ['duel'], fac: 'shu', at: 'jiangling', atk: 5, def: 3, loyal: 5, gone: 220,
      bio: { en: "Sworn brother of {g:liubei}. Proud, and feared by every enemy.", ko: "{g:liubei}의 의형제. 긍지 높고 모든 적이 두려워하는 맹장." } },
    { id: 'zhangfei', name: { hangul: "장비", ko: "Jang Bi", hanja: "張飛", hanzi: "张飞", zh: "Zhang Fei", kanji: "張飛", ja: "Chō Hi" }, skills: ['charge'], fac: 'shu', at: 'zitong', atk: 5, def: 2, loyal: 5, died: 221, diedIn: 1,
      bio: { en: "Sworn brother of {g:liubei}. He roars like thunder and charges like a storm.", ko: "{g:liubei}의 의형제. 천둥 같은 호통, 폭풍 같은 돌격." } },
    { id: 'zhaoyun', name: { hangul: "조운", ko: "Jo Un", hanja: "趙雲", hanzi: "赵云", zh: "Zhao Yun", kanji: "趙雲", ja: "Chō Un" }, skills: ['duel'], fac: 'shu', at: 'yongan', atk: 4, def: 4, loyal: 5, died: 229,
      bio: { en: "Calm and fearless. He once rode alone through an army to save a child.", ko: "침착하고 두려움을 모르는 장수. 홀로 적진을 뚫고 아이를 구했습니다." } },
    { id: 'machao', name: { hangul: "마초", ko: "Ma Cho", hanja: "馬超", hanzi: "马超", zh: "Ma Chao", kanji: "馬超", ja: "Ba Chō" }, skills: ['charge'], fac: 'shu', at: 'hanzhong', atk: 5, def: 2, loyal: 2, died: 222,
      bio: { en: "Horse-lord of the far west, splendid in battle.", ko: "서쪽 변방의 기마 명장. 싸움터에서 눈부십니다." } },
    { id: 'huangzhong', name: { hangul: "황충", ko: "Hwang Chung", hanja: "黃忠", hanzi: "黄忠", zh: "Huang Zhong", kanji: "黄忠", ja: "Kō Chū" }, skills: ['duel'], fac: 'shu', at: 'hanzhong', atk: 4, def: 2, loyal: 3, died: 220,
      bio: { en: "The old general whose arrows never miss.", ko: "화살이 빗나가는 법이 없는 노장." } },
    { id: 'sunquan', name: { hangul: "손권", ko: "Son Gwon", hanja: "孫權", hanzi: "孙权", zh: "Sun Quan", kanji: "孫権", ja: "Son Ken" }, skills: ['rally'], fac: 'wu', at: 'jianye', atk: 2, def: 3, loyal: 5, died: 252,
      bio: { en: "Ruler of {f:wu}. Young, shrewd, and good at choosing the right people.", ko: "{f:wu}의 군주. 젊고 영리하며 사람을 잘 씁니다." } },
    { id: 'luxun', name: { hangul: "육손", ko: "Yuk Son", hanja: "陸遜", hanzi: "陆逊", zh: "Lu Xun", kanji: "陸遜", ja: "Riku Son" }, skills: ['fire'], fac: 'wu', at: 'chaisang', atk: 3, def: 5, loyal: 5, died: 245,
      bio: { en: "A quiet scholar who turned out to be the best general in {f:wu}.", ko: "조용한 선비인 줄 알았으나 {f:wu} 최고의 장수." } },
    { id: 'lumeng', name: { hangul: "여몽", ko: "Yeo Mong", hanja: "呂蒙", hanzi: "吕蒙", zh: "Lü Meng", kanji: "呂蒙", ja: "Ryo Mō" }, skills: ['ambush'], fac: 'wu', at: 'jiangxia', atk: 4, def: 3, loyal: 4, died: 220,
      bio: { en: "A rough soldier who made himself a strategist by study.", ko: "거친 무장이었으나 공부로 지략가가 되었습니다." } },
    { id: 'ganning', name: { hangul: "감녕", ko: "Gam Nyeong", hanja: "甘寧", hanzi: "甘宁", zh: "Gan Ning", kanji: "甘寧", ja: "Kan Nei" }, skills: ['charge'], fac: 'wu', at: 'jianye', atk: 4, def: 2, loyal: 2, died: 222,
      bio: { en: "Once a river pirate. A bold raider.", ko: "강의 도적 출신. 대담한 기습의 명수." } },
    { id: 'zhoutai', name: { hangul: "주태", ko: "Ju Tae", hanja: "周泰", hanzi: "周泰", zh: "Zhou Tai", kanji: "周泰", ja: "Shū Tai" }, skills: ['wall'], fac: 'wu', at: 'wu', atk: 2, def: 4, loyal: 5, died: 225,
      bio: { en: "Bodyguard of {g:sunquan}, covered in scars from saving his lord.", ko: "{g:sunquan}의 호위. 주군을 구하다 얻은 흉터가 온몸에 있습니다." } },
    { id: 'lingtong', name: { hangul: "능통", ko: "Neung Tong", hanja: "凌統", hanzi: "凌统", zh: "Ling Tong", kanji: "凌統", ja: "Ryō Tō" }, skills: ['duel'], fac: 'wu', at: 'changsha', atk: 3, def: 2, loyal: 4, died: 237,
      bio: { en: "A brave young commander, always first into the fight.", ko: "용감한 젊은 장수. 언제나 선봉에 섭니다." } },
    { id: 'gongsunkang', name: { hangul: "공손강", ko: "Gongson Gang", hanja: "公孫康", hanzi: "公孙康", zh: "Gongsun Kang", kanji: "公孫康", ja: "Kōson Kō" }, fac: 'free', at: 'xiangping', atk: 2, def: 2, loyal: 2, died: 221,
      bio: { en: "Lord of the far north-east. He bows to no one.", ko: "먼 동북의 군벌. 누구에게도 굽히지 않습니다." } },
    { id: 'menghuo', name: { hangul: "맹획", ko: "Maeng Hoek", hanja: "孟獲", hanzi: "孟获", zh: "Meng Huo", kanji: "孟獲", ja: "Mō Kaku" }, skills: ['ambush'], fac: 'free', at: 'jianning', atk: 3, def: 3, loyal: 1, from: 220,
      bio: { en: "King of the southern tribes.", ko: "남쪽 부족들의 왕." } },
    { id: 'shixie', name: { hangul: "사섭", ko: "Sa Seop", hanja: "士燮", hanzi: "士燮", zh: "Shi Xie", kanji: "士燮", ja: "Shi Shō" }, fac: 'free', at: 'jiaozhi', atk: 1, def: 3, loyal: 1, died: 226,
      bio: { en: "Scholar-governor of the deep south. He prefers peace.", ko: "남쪽 끝의 학자 태수. 평화를 바랍니다." } },
    /* people of other years: they arrive (from) and leave the stage (died) on their dates */
    { id: 'xiahoudun', name: { hangul: "하후돈", ko: "Hahu Don", hanja: "夏侯惇", hanzi: "夏侯惇", zh: "Xiahou Dun", kanji: "夏侯惇", ja: "Kakō Ton" }, skills: ['duel'], fac: 'wei', at: 'xuchang', atk: 3, def: 3, loyal: 5, died: 220,
      bio: { en: "Cousin and most trusted general of {g:caocao}. He lost an eye in battle and fought on.", ko: "{g:caocao}의 사촌이자 가장 믿는 장수. 싸움터에서 한쪽 눈을 잃고도 계속 싸웠습니다." } },
    { id: 'xiahouyuan', name: { hangul: "하후연", ko: "Hahu Yeon", hanja: "夏侯淵", hanzi: "夏侯渊", zh: "Xiahou Yuan", kanji: "夏侯淵", ja: "Kakō En" }, skills: ['swift'], fac: 'wei', at: 'changan', atk: 4, def: 2, loyal: 5, died: 219,
      bio: { en: "Famous for lightning marches: three hundred miles in three days.", ko: "번개 같은 행군으로 이름난 장수. 사흘에 오백 리를 달립니다." } },
    { id: 'xunyu', name: { hangul: "순욱", ko: "Sun Uk", hanja: "荀彧", hanzi: "荀彧", zh: "Xun Yu", kanji: "荀彧", ja: "Jun Iku" }, skills: ['insight'], fac: 'wei', at: 'xuchang', atk: 1, def: 4, loyal: 4, died: 212,
      bio: { en: "Chief adviser to {g:caocao}, who kept the home front in order.", ko: "{g:caocao}의 으뜸 책사. 뒤에서 나라 살림을 지켰습니다." } },
    { id: 'caopi', name: { hangul: "조비", ko: "Jo Bi", hanja: "曹丕", hanzi: "曹丕", zh: "Cao Pi", kanji: "曹丕", ja: "Sō Hi" }, skills: ['rally'], fac: 'wei', at: 'ye', atk: 2, def: 3, loyal: 5, from: 211, died: 226,
      bio: { en: "Son and heir of {g:caocao}. A poet with a cold heart.", ko: "{g:caocao}의 아들이자 후계자. 마음이 차가운 시인." } },
    { id: 'caorui', name: { hangul: "조예", ko: "Jo Ye", hanja: "曹叡", hanzi: "曹叡", zh: "Cao Rui", kanji: "曹叡", ja: "Sō Ei" }, skills: ['rally'], fac: 'wei', at: 'luoyang', atk: 2, def: 3, loyal: 5, from: 226, died: 239,
      bio: { en: "Grandson of {g:caocao}. A capable emperor who loved building palaces.", ko: "{g:caocao}의 손자. 유능하지만 궁궐 짓기를 좋아한 황제." } },
    { id: 'caozhen', name: { hangul: "조진", ko: "Jo Jin", hanja: "曹眞", hanzi: "曹真", zh: "Cao Zhen", kanji: "曹真", ja: "Sō Shin" }, skills: ['wall'], fac: 'wei', at: 'changan', atk: 3, def: 3, loyal: 5, from: 220, died: 231,
      bio: { en: "Kinsman of the ruling house, guardian of the western front.", ko: "황실의 친족. 서쪽 전선을 지킵니다." } },
    { id: 'guohuai', name: { hangul: "곽회", ko: "Gwak Hoe", hanja: "郭淮", hanzi: "郭淮", zh: "Guo Huai", kanji: "郭淮", ja: "Kaku Wai" }, skills: ['wall'], fac: 'wei', at: 'tianshui', atk: 3, def: 3, loyal: 4, from: 220, died: 255,
      bio: { en: "Steady commander who knows every pass in the west.", ko: "서쪽의 고갯길을 모두 아는 든든한 지휘관." } },
    { id: 'dengai', name: { hangul: "등애", ko: "Deung Ae", hanja: "鄧艾", hanzi: "邓艾", zh: "Deng Ai", kanji: "鄧艾", ja: "Tō Gai" }, skills: ['ambush'], fac: 'wei', at: 'tianshui', atk: 4, def: 4, loyal: 3, from: 235, died: 264,
      bio: { en: "A farm clerk who became a great general. He studies every hill he passes.", ko: "농사 관리에서 명장이 된 사람. 지나는 산마다 살펴 둡니다." } },
    { id: 'simazhao', name: { hangul: "사마소", ko: "Sama So", hanja: "司馬昭", hanzi: "司马昭", zh: "Sima Zhao", kanji: "司馬昭", ja: "Shiba Shō" }, skills: ['insight'], fac: 'wei', at: 'luoyang', atk: 3, def: 3, loyal: 3, from: 239, died: 265,
      bio: { en: "Son of {g:simayi}. Everyone in the street knows what he wants.", ko: "{g:simayi}의 아들. 그의 속셈은 길 가는 사람도 다 압니다." } },
    { id: 'zhonghui', name: { hangul: "종회", ko: "Jong Hoe", hanja: "鍾會", hanzi: "钟会", zh: "Zhong Hui", kanji: "鍾会", ja: "Shō Kai" }, skills: ['insight'], fac: 'wei', at: 'luoyang', atk: 4, def: 2, loyal: 1, from: 250, died: 264,
      bio: { en: "Brilliant and far too ambitious.", ko: "뛰어나지만 야심이 지나칩니다." } },
    { id: 'weiyan', name: { hangul: "위연", ko: "Wi Yeon", hanja: "魏延", hanzi: "魏延", zh: "Wei Yan", kanji: "魏延", ja: "Gi En" }, skills: ['charge'], fac: 'shu', at: 'hanzhong', atk: 4, def: 3, loyal: 2, from: 211, died: 234,
      bio: { en: "Bold and proud. He gets on with no one.", ko: "대담하고 자존심이 강합니다. 누구와도 잘 지내지 못합니다." } },
    { id: 'pangtong', name: { hangul: "방통", ko: "Bang Tong", hanja: "龐統", hanzi: "庞统", zh: "Pang Tong", kanji: "龐統", ja: "Hō Tō" }, skills: ['insight'], fac: 'shu', at: 'jiangxia', atk: 2, def: 3, loyal: 4, from: 209, died: 214,
      bio: { en: "The Young Phoenix. As clever as {g:zhugeliang}, people say.", ko: "봉추. {g:zhugeliang}만큼 꾀가 있다고들 합니다." } },
    { id: 'liushan', name: { hangul: "유선", ko: "Yu Seon", hanja: "劉禪", hanzi: "刘禅", zh: "Liu Shan", kanji: "劉禅", ja: "Ryū Zen" }, fac: 'shu', at: 'chengdu', atk: 1, def: 1, loyal: 5, from: 223, died: 271,
      bio: { en: "Son of {g:liubei}. He leaves ruling to others.", ko: "{g:liubei}의 아들. 다스리는 일은 남에게 맡깁니다." } },
    { id: 'jiangwei', name: { hangul: "강유", ko: "Gang Yu", hanja: "姜維", hanzi: "姜维", zh: "Jiang Wei", kanji: "姜維", ja: "Kyō I" }, skills: ['ambush'], fac: 'shu', at: 'hanzhong', atk: 4, def: 3, loyal: 3, from: 228, died: 264,
      bio: { en: "A young officer of the north who came over to {g:zhugeliang} and carried on his work.", ko: "북쪽의 젊은 장교였으나 {g:zhugeliang}에게 와서 그의 뜻을 이었습니다." } },
    { id: 'wangping', name: { hangul: "왕평", ko: "Wang Pyeong", hanja: "王平", hanzi: "王平", zh: "Wang Ping", kanji: "王平", ja: "Ō Hei" }, skills: ['wall'], fac: 'shu', at: 'zitong', atk: 3, def: 4, loyal: 3, from: 228, died: 248,
      bio: { en: "He cannot read ten characters, but never loses his head in battle.", ko: "글자는 열 자도 모르지만 싸움터에서 흔들리는 법이 없습니다." } },
    { id: 'zhouyu', name: { hangul: "주유", ko: "Ju Yu", hanja: "周瑜", hanzi: "周瑜", zh: "Zhou Yu", kanji: "周瑜", ja: "Shū Yu" }, skills: ['fire'], fac: 'wu', at: 'chaisang', atk: 5, def: 4, loyal: 5, died: 210,
      bio: { en: "Commander of the river fleet. Handsome, musical, and deadly with fire.", ko: "강의 수군을 이끄는 대도독. 잘생기고 음악에 밝으며 화공의 명수." } },
    { id: 'lusu', name: { hangul: "노숙", ko: "No Suk", hanja: "魯肅", hanzi: "鲁肃", zh: "Lu Su", kanji: "魯粛", ja: "Ro Shuku" }, skills: ['insight'], fac: 'wu', at: 'chaisang', atk: 2, def: 4, loyal: 5, died: 217,
      bio: { en: "A generous man who sees further than most. The alliance with {g:liubei} is his work.", ko: "너그럽고 멀리 내다보는 사람. {g:liubei}{과/와}의 동맹은 그의 작품입니다." } },
    { id: 'huanggai', name: { hangul: "황개", ko: "Hwang Gae", hanja: "黃蓋", hanzi: "黄盖", zh: "Huang Gai", kanji: "黄蓋", ja: "Kō Gai" }, skills: ['fire'], fac: 'wu', at: 'chaisang', atk: 3, def: 3, loyal: 5, died: 215,
      bio: { en: "An old soldier who would take any hurt for his lord.", ko: "주군을 위해서라면 어떤 고통도 참는 노장." } },
    { id: 'zhuran', name: { hangul: "주연", ko: "Ju Yeon", hanja: "朱然", hanzi: "朱然", zh: "Zhu Ran", kanji: "朱然", ja: "Shu Zen" }, skills: ['wall'], fac: 'wu', at: 'jiangxia', atk: 3, def: 4, loyal: 4, from: 219, died: 249,
      bio: { en: "Small in size, tireless in defense.", ko: "몸집은 작지만 수비에서는 지칠 줄 모릅니다." } },
    { id: 'dingfeng', name: { hangul: "정봉", ko: "Jeong Bong", hanja: "丁奉", hanzi: "丁奉", zh: "Ding Feng", kanji: "丁奉", ja: "Tei Hō" }, skills: ['duel'], fac: 'wu', at: 'jianye', atk: 4, def: 3, loyal: 4, from: 225, died: 271,
      bio: { en: "He rose from the ranks and fought into old age.", ko: "병졸에서 올라와 늙도록 싸운 장수." } },
    { id: 'zhugeke', name: { hangul: "제갈각", ko: "Jegal Gak", hanja: "諸葛恪", hanzi: "诸葛恪", zh: "Zhuge Ke", kanji: "諸葛恪", ja: "Shokatsu Kaku" }, skills: ['insight'], fac: 'wu', at: 'jianye', atk: 3, def: 2, loyal: 3, from: 234, died: 253,
      bio: { en: "Nephew of {g:zhugeliang}. Quick-witted and overconfident.", ko: "{g:zhugeliang}의 조카. 재치 있지만 자신만만합니다." } },
    { id: 'lukang', name: { hangul: "육항", ko: "Yuk Hang", hanja: "陸抗", hanzi: "陆抗", zh: "Lu Kang", kanji: "陸抗", ja: "Riku Kō" }, skills: ['wall'], fac: 'wu', at: 'jiangling', atk: 3, def: 5, loyal: 5, from: 246, died: 274,
      bio: { en: "Son of {g:luxun}. The last great shield of the river.", ko: "{g:luxun}의 아들. 강을 지킨 마지막 큰 방패." } },
    { id: 'sunliang', name: { hangul: "손량", ko: "Son Ryang", hanja: "孫亮", hanzi: "孙亮", zh: "Sun Liang", kanji: "孫亮", ja: "Son Ryō" }, fac: 'wu', at: 'jianye', atk: 1, def: 1, loyal: 5, from: 252, died: 260,
      bio: { en: "Youngest son of {g:sunquan}, a child on the throne.", ko: "{g:sunquan}의 막내아들. 어린 나이에 자리에 올랐습니다." } },
    { id: 'liuzhang', name: { hangul: "유장", ko: "Yu Jang", hanja: "劉璋", hanzi: "刘璋", zh: "Liu Zhang", kanji: "劉璋", ja: "Ryū Shō" }, fac: 'free', at: 'chengdu', atk: 1, def: 2, loyal: 2, died: 219,
      bio: { en: "Mild lord of the rich west. Kind, and easily led.", ko: "부유한 서쪽 땅의 온화한 주인. 착하지만 귀가 얇습니다." } },
    { id: 'zhanglu', name: { hangul: "장로", ko: "Jang Ro", hanja: "張魯", hanzi: "张鲁", zh: "Zhang Lu", kanji: "張魯", ja: "Chō Ro" }, fac: 'free', at: 'hanzhong', atk: 1, def: 3, loyal: 1, died: 216,
      bio: { en: "Priest-king of the mountain valley. He feeds travelers for free.", ko: "산골짜기의 교주. 나그네에게 밥을 그냥 줍니다." } },
    { id: 'gongsunyuan', name: { hangul: "공손연", ko: "Gongson Yeon", hanja: "公孫淵", hanzi: "公孙渊", zh: "Gongsun Yuan", kanji: "公孫淵", ja: "Kōson En" }, fac: 'free', at: 'xiangping', atk: 2, def: 2, loyal: 1, from: 228, died: 238,
      bio: { en: "Lord of the far north-east. He plays every side.", ko: "먼 동북의 군벌. 모든 편에 줄을 댑니다." } }
  ],
  /* The starting years. Each one may change who holds what (own), garrisons (troops), where people stand (at), whom they serve (fac),
     capitals, gold and the pacts in force: [side, side, seasons, alliance?]. */
  starts: [
    { id: '208', year: 208, name: { en: 'Before Red Cliffs', ko: '적벽 전야' }, level: { wei: 'easy', shu: 'hard', wu: 'medium' },
      blurb: { en: '{r:wei} leads a vast army south. {r:shu} has one town. {r:wu} must fight or bow.', ko: '{r:wei}{이/가} 대군을 이끌고 남쪽으로 내려옵니다. {r:shu}에게는 성 하나뿐. {r:wu}{은/는} 싸울지 굽힐지 골라야 합니다.' },
      story: { en: "It is AD 208. {r:wei} has crushed the north and now leads a huge army south. {r:shu} is a general without a home, sheltering at {p:jiangxia}. {r:wu} must choose: bow, or fight on the river.",
        ko: "서기 208년. {r:wei}{은/는} 북쪽을 평정하고 대군을 이끌고 남쪽으로 내려옵니다. {r:shu}{은/는} 근거지 없이 {p:jiangxia}에 몸을 의탁하고 있습니다. {r:wu}{은/는} 골라야 합니다. 머리를 숙일 것인가, 강에서 싸울 것인가." },
      intro: {
        wei: { en: "You are {r:wei}. The north is yours and the river is in sight. Finish {f:shu} at {p:jiangxia} and {f:wu} beyond it before they can combine, and beware of fire on the water this winter.",
          ko: "당신은 {r:wei}입니다. 북쪽은 당신 것이고 큰 강이 눈앞에 있습니다. {p:jiangxia}의 {f:shu}{과/와} 그 너머의 {f:wu}{이/가} 힘을 합치기 전에 끝내세요. 올겨울 강 위의 불을 조심하세요." },
        shu: { en: "You are {r:shu}, with one town, a few thousand men and the best followers in the land. Survive the winter beside {f:wu}. Then the south and the rich west lie open, if you take the chances history offers.",
          ko: "당신은 {r:shu}입니다. 가진 것은 성 하나와 몇천의 병사, 그리고 천하에서 가장 뛰어난 부하들입니다. {f:wu}{과/와} 함께 이번 겨울을 넘기세요. 그러면 남쪽과 부유한 서쪽이 열립니다. 역사가 주는 기회를 잡는다면." },
        wu: { en: "You are {r:wu}, twenty-six years old, lord of the lower river. {r:wei} demands your submission. {g:zhouyu} says the northerners cannot fight on water. Decide this winter, then look upstream.",
          ko: "당신은 스물여섯 살의 {r:wu}, 큰 강 하류의 주인입니다. {r:wei}{은/는} 항복을 요구합니다. {g:zhouyu}{은/는} 북쪽 군사는 물 위에서 싸우지 못한다고 말합니다. 올겨울 결단을 내리고, 그다음 상류를 바라보세요." } },
      about: { wei: { en: 'Master of the north, at the height of his power.', ko: '북방의 주인. 힘이 절정에 이르렀습니다.' }, shu: { en: 'One town and a band of heroes. The hardest road.', ko: '성 하나와 영웅들. 가장 험한 길.' }, wu: { en: 'The lower river and a fine fleet, with the enemy at the gate.', ko: '큰 강 하류와 훌륭한 수군. 적이 문 앞에 와 있습니다.' } },
      own: { wuwei: 'free', tianshui: 'free', jiangling: 'wei', hanzhong: 'free', zitong: 'free', chengdu: 'free', jiangzhou: 'free', yongan: 'free', wuling: 'free', lingling: 'free',
        jiangxia: 'shu', changsha: 'free', guiyang: 'free', nanhai: 'free' },
      troops: { jiangling: 9, xiangyang: 5, xuchang: 6, hefei: 4, changan: 5, jiangxia: 8, chaisang: 8, jianye: 6, wuwei: 7, tianshui: 6, hanzhong: 9, chengdu: 10, zitong: 6, jiangzhou: 6, yongan: 6,
        wuling: 6, lingling: 5, changsha: 7, guiyang: 5, nanhai: 5, jiaozhi: 6, jianan: 6, jianning: 8, xiangping: 7 },
      capital: { shu: 'jiangxia' }, gold: { wei: 14, shu: 6, wu: 10 }, rules: { aiCaution: 1.8 },
      fac: { machao: 'free', huangzhong: 'free' },
      at: { caocao: 'jiangling', caoren: 'xiangyang', zhanghe: 'ye', machao: 'wuwei', huangzhong: 'changsha', liubei: 'jiangxia', zhugeliang: 'jiangxia', guanyu: 'jiangxia', zhangfei: 'jiangxia', zhaoyun: 'jiangxia',
        sunquan: 'jianye', lumeng: 'jianye', ganning: 'chaisang', luxun: 'wu', zhoutai: 'wu', lingtong: 'kuaiji' },
      pacts: [['shu', 'wu', 6, true]] },
    { id: '219', year: 219, main: true, name: { en: 'The realm in three', ko: '천하삼분' }, pacts: [['shu', 'wu', 6, true]] },
    { id: '228', year: 228, name: { en: 'The northern expeditions', ko: '출사표' }, level: { wei: 'easy', shu: 'hard', wu: 'medium' },
      blurb: { en: 'The first lords are gone. {g:zhugeliang} marches north for {f:shu}, with {f:wu} as his ally.', ko: '첫 영웅들은 떠났습니다. {g:zhugeliang}{이/가} {f:shu}{을/를} 위해 북으로 진군하고, {f:wu}{이/가} 동맹으로 함께합니다.' },
      story: { en: "It is AD 228. The first lords are gone. {r:wei} is a young emperor in the north, {r:shu} leaves the war to {g:zhugeliang}, and {r:wu} waits on the river. {f:shu} and {f:wu} are allies again, and {g:zhugeliang} is about to march north.",
        ko: "서기 228년. 첫 영웅들은 세상을 떠났습니다. 북쪽에는 젊은 황제 {r:wei}, {r:shu}{은/는} 전쟁을 {g:zhugeliang}에게 맡겼고, {r:wu}{은/는} 강에서 때를 기다립니다. {f:shu}{과/와} {f:wu}{은/는} 다시 동맹이 되었고, {g:zhugeliang}{은/는} 곧 북으로 진군합니다." },
      intro: {
        wei: { en: "You are {r:wei}. You are stronger than both rivals together, but they are allies and {g:zhugeliang} is coming through the mountains. {g:simayi} is your best shield; watch him too.",
          ko: "당신은 {r:wei}입니다. 두 나라를 합친 것보다 강하지만 둘은 동맹이고, {g:zhugeliang}{이/가} 산을 넘어 오고 있습니다. {g:simayi}{은/는} 가장 든든한 방패입니다. 그 방패도 잘 지켜보세요." },
        shu: { en: "You are {r:shu}, and your sword is {g:zhugeliang}. The kingdom is small and its great generals are aging. Strike north from {p:hanzhong} while he lives, and keep the alliance with {f:wu}.",
          ko: "당신은 {r:shu}이고, 당신의 칼은 {g:zhugeliang}입니다. 나라는 작고 명장들은 늙어 갑니다. 그가 살아 있는 동안 {p:hanzhong}에서 북으로 치고, {f:wu}{과/와}의 동맹을 지키세요." },
        wu: { en: "You are {r:wu}. You hold the whole river now, from {p:jiangling} to the sea. Let {f:shu} wear down {f:wei} in the west, and strike across at {p:hefei} when the moment comes.",
          ko: "당신은 {r:wu}입니다. 이제 {p:jiangling}에서 바다까지 강 전체가 당신 것입니다. 서쪽에서 {f:shu}{이/가} {f:wei}{을/를} 지치게 두고, 때가 오면 강 건너 {p:hefei}{을/를} 치세요." } },
      own: { jiangling: 'wu', wuling: 'wu', lingling: 'wu', jianning: 'shu' }, troops: { jiangling: 7, jianning: 3, hanzhong: 9, changan: 8, tianshui: 5 },
      fac: { menghuo: 'shu' }, at: { zhugeliang: 'hanzhong', zhaoyun: 'hanzhong', luxun: 'jiangling', simayi: 'wan', menghuo: 'jianning' },
      pacts: [['shu', 'wu', 20, true]] }
  ],
  /* History on its dates. Each event fires once, in its year and season (0 spring … 3 winter), if `when` holds.
     `by` is the side that decides: the player chooses when it is theirs, otherwise history's own choice (the first option) is taken. */
  events: [
    { id: 'redcliffs', starts: ['208'], year: 208, season: 3, by: 'wu', when: g => g.owns('wei', 'jiangling') && g.owns('wu', 'chaisang') && g.s.fac.shu.alive,
      title: { en: 'Red Cliffs', ko: '적벽' },
      text: { en: "{r:wei} has come south with a vast army and a captured fleet, its ships chained together against the waves. {g:zhouyu} and {g:zhugeliang} urge you to stand with {f:shu} and fight with fire. Your ministers urge surrender.",
        ko: "{r:wei}{이/가} 대군과 빼앗은 함대를 이끌고 내려왔습니다. 배들은 파도에 흔들리지 않게 쇠사슬로 묶여 있습니다. {g:zhouyu}{과/와} {g:zhugeliang}{은/는} {f:shu}{과/와} 손잡고 불로 싸우자고 합니다. 대신들은 항복을 권합니다." },
      options: [
        { label: { en: 'Ally with {f:shu} and burn the fleet', ko: '{f:shu}{과/와} 손잡고 함대를 불태운다' }, news: { en: 'fire on the river destroyed the fleet of {f:wei}', ko: '강 위의 불길이 {f:wei}의 함대를 삼켰습니다' },
          run: g => { g.pactSet('shu', 'wu', 20, true, true); const p = g.s.prov.jiangling; g.addTroops('jiangling', -Math.ceil(p.troops * 0.6)); g.addTroops('xiangyang', -2); g.s.flags.redcliffs = 1; } },
        { label: { en: 'Buy peace from {f:wei}', ko: '{f:wei}에 화친을 청한다' }, news: { en: '{f:wu} bowed to {f:wei}', ko: '{f:wu}{이/가} {f:wei}에 머리를 숙였습니다' },
          run: g => { g.s.fac.wu.gold = Math.max(0, g.s.fac.wu.gold - 6); g.pactSet('wu', 'wei', 8, false, true); } }
      ] },
    { id: 'jingsouth', starts: ['208'], year: 209, season: 1, by: 'shu', when: g => g.s.flags.redcliffs && ['wuling', 'lingling', 'guiyang', 'changsha'].some(p => g.owns('free', p)),
      title: { en: 'The four commanderies', ko: '형남 네 군' },
      text: { en: "With {f:wei} driven back, the four commanderies south of the river have no protector. Their governors will open the gates to a strong hand.", ko: "{f:wei}{이/가} 물러나자 강 남쪽 네 군에는 지켜 줄 이가 없습니다. 태수들은 강한 손길에 성문을 열 것입니다." },
      options: [
        { label: { en: 'Take them', ko: '차지한다' }, news: { en: '{f:shu} took the four commanderies, and {g:huangzhong} joined', ko: '{f:shu}{이/가} 네 군을 얻고 {g:huangzhong}{이/가} 합류했습니다' },
          run: g => { const h = g.s.gens[g.GI.huangzhong]; if (h.alive) { h.fac = 'shu'; } ['wuling', 'lingling', 'guiyang', 'changsha'].forEach(p => { if (g.owns('free', p)) g.setOwner(p, 'shu', 3); }); if (h.alive) g.seat(h); } },
        { label: { en: 'Stay at {p:jiangxia}', ko: '{p:jiangxia}에 머문다' }, news: { en: '{f:shu} stayed where it was', ko: '{f:shu}{은/는} 움직이지 않았습니다' } }
      ] },
    { id: 'tongpass', starts: ['208'], year: 211, season: 1, by: 'wei', when: g => g.owns('wei', 'changan') && (g.owns('free', 'wuwei') || g.owns('free', 'tianshui')),
      title: { en: 'Tong Pass', ko: '동관' },
      text: { en: "{g:machao} and the lords of the west have risen and are marching on {p:changan}.", ko: "{g:machao}{과/와} 서쪽의 군벌들이 일어나 {p:changan}{을/를} 향해 옵니다." },
      options: [
        { label: { en: 'Divide them, then strike', ko: '이간한 뒤 친다' }, news: { en: '{f:wei} broke the lords of the west', ko: '{f:wei}{이/가} 서쪽 군벌들을 깨뜨렸습니다' },
          run: g => { const m = g.s.gens[g.GI.machao]; if (m.alive && m.fac === 'free') m.at = g.owns('free', 'hanzhong') ? 'hanzhong' : m.at; g.addTroops('changan', -2);
            ['tianshui', 'wuwei'].forEach(p => { if (g.owns('free', p)) { if (m.alive && m.fac === 'free' && m.at === p) m.alive = false; g.setOwner(p, 'wei', 3); } }); } },
        { label: { en: 'Only defend {p:changan}', ko: '{p:changan}만 지킨다' }, news: { en: '{f:wei} held {p:changan}', ko: '{f:wei}{이/가} {p:changan}{을/를} 지켰습니다' }, run: g => g.addTroops('changan', 2) }
      ] },
    { id: 'enteryi', starts: ['208'], year: 211, season: 3, by: 'shu', when: g => g.owns('free', 'chengdu') && g.gen('liubei') && g.s.fac.shu.alive,
      title: { en: 'An invitation to the west', ko: '서쪽에서 온 초대' },
      text: { en: "{g:liuzhang}, the mild lord of the rich west, asks {g:liubei} to come and guard his northern border. {g:pangtong} whispers that the whole land could be yours.",
        ko: "부유한 서쪽 땅의 온화한 주인 {g:liuzhang}{이/가} {g:liubei}에게 북쪽 국경을 지켜 달라고 청합니다. {g:pangtong}{은/는} 그 땅 전부가 당신 것이 될 수 있다고 속삭입니다." },
      options: [
        { label: { en: 'Go west', ko: '서쪽으로 간다' }, news: { en: '{g:liubei} entered the west', ko: '{g:liubei}{이/가} 서쪽 땅에 들어갔습니다' },
          run: g => { ['yongan', 'jiangzhou'].forEach(p => { if (g.owns('free', p)) g.setOwner(p, 'shu', 4); }); g.s.flags.inyi = 1; } },
        { label: { en: 'Refuse', ko: '거절한다' }, news: { en: '{g:liubei} stayed out of the west', ko: '{g:liubei}{은/는} 서쪽에 들어가지 않았습니다' } }
      ] },
    { id: 'chengdu', starts: ['208'], year: 214, season: 1, by: 'shu', when: g => g.s.flags.inyi && g.owns('free', 'chengdu') && g.s.fac.shu.alive,
      title: { en: 'The gates of {p:chengdu}', ko: '{p:chengdu}의 성문' },
      options: [{ news: { en: '{g:liuzhang} opened the gates of {p:chengdu} to {f:shu}, and {g:machao} rode in to join', ko: '{g:liuzhang}{이/가} {f:shu}에 {p:chengdu}의 성문을 열었고, {g:machao}{이/가} 달려와 합류했습니다' },
        run: g => { const l = g.s.gens[g.GI.liuzhang]; l.alive = false; g.setOwner('chengdu', 'shu', 5); if (g.owns('free', 'zitong')) g.setOwner('zitong', 'shu', 3); g.s.fac.shu.capital = 'chengdu';
          const m = g.s.gens[g.GI.machao]; if (m.alive && m.fac === 'free') { m.fac = 'shu'; m.at = 'chengdu'; g.seat(m); } g.gensOf('shu').forEach(x => { if (x === g.s.gens[g.s.fac.shu.ruler]) x.at = 'chengdu'; }); } }] },
    { id: 'zhanglu', starts: ['208'], year: 215, season: 2, by: 'wei', when: g => g.owns('free', 'hanzhong') && g.owns('wei', 'changan'),
      title: { en: '{g:zhanglu} of {p:hanzhong}', ko: '{p:hanzhong}의 {g:zhanglu}' },
      text: { en: "{g:zhanglu} has ruled {p:hanzhong} for thirty years. Your army is at his passes. He has sealed his storehouses instead of burning them: he means to surrender.",
        ko: "{g:zhanglu}{은/는} 30년 동안 {p:hanzhong}{을/를} 다스려 왔습니다. 당신의 군대가 관문 앞에 있습니다. 그는 창고를 불태우지 않고 봉해 두었습니다. 항복할 뜻입니다." },
      options: [
        { label: { en: 'Take {p:hanzhong}', ko: '{p:hanzhong}{을/를} 얻는다' }, news: { en: '{g:zhanglu} gave up {p:hanzhong} to {f:wei}', ko: '{g:zhanglu}{이/가} {p:hanzhong}{을/를} {f:wei}에 바쳤습니다' }, run: g => g.setOwner('hanzhong', 'wei', 5) },
        { label: { en: 'Leave him be', ko: '내버려 둔다' }, news: { en: '{f:wei} left {p:hanzhong} alone', ko: '{f:wei}{은/는} {p:hanzhong}{을/를} 내버려 두었습니다' } }
      ] },
    { id: 'dingjun', starts: ['208'], year: 219, season: 0, by: 'shu', when: g => g.owns('wei', 'hanzhong') && g.owns('shu', 'zitong') && g.gen('huangzhong') && g.gen('huangzhong').fac === 'shu',
      title: { en: 'Mount Dingjun', ko: '정군산' },
      text: { en: "{g:huangzhong} holds the heights above the enemy camp at {p:hanzhong}. The old general asks leave to charge.", ko: "{g:huangzhong}{이/가} {p:hanzhong}의 적진을 내려다보는 고지를 차지했습니다. 노장이 돌격을 청합니다." },
      options: [
        { label: { en: 'Charge', ko: '돌격' }, news: { en: '{g:huangzhong} outmaneuvered the enemy commander at Mount Dingjun', ko: '{g:huangzhong}{이/가} 정군산에서 적장을 물리쳤습니다' },
          run: g => { g.addTroops('hanzhong', -4); const x = g.gen('xiahouyuan'); if (x && x.fac === 'wei') g.kill('xiahouyuan'); } },
        { label: { en: 'Wait', ko: '기다린다' }, news: { en: '{f:shu} waited below {p:hanzhong}', ko: '{f:shu}{은/는} {p:hanzhong} 아래에서 기다렸습니다' } }
      ] },
    { id: 'fancheng', year: 219, season: 2, by: 'shu', when: g => g.owns('shu', 'jiangling') && g.owns('wei', 'xiangyang') && g.gen('guanyu') && g.gen('guanyu').fac === 'shu',
      title: { en: '{g:guanyu} looks north', ko: '{g:guanyu}의 북진' },
      text: { en: "The autumn rains have swollen the river. {g:guanyu} wants to strike north from {p:jiangling} at {p:xiangyang} while the enemy camps are flooded. But every soldier sent north is one fewer watching {f:wu}.",
        ko: "가을비로 강물이 불어났습니다. {g:guanyu}{은/는} 적진이 물에 잠긴 틈에 {p:jiangling}에서 {p:xiangyang}{을/를} 치려 합니다. 하지만 북쪽으로 보낸 병사만큼 {f:wu}{을/를} 지켜볼 병사가 줄어듭니다." },
      options: [
        { label: { en: 'March north', ko: '북으로 진군한다' }, news: { en: 'the flood drowned seven armies before {p:xiangyang}', ko: '{p:xiangyang} 앞에서 물이 일곱 군대를 삼켰습니다' },
          run: g => { g.addTroops('xiangyang', -4); g.addTroops('jiangling', -3); g.s.flags.fancheng = 1; } },
        { label: { en: 'Stay and guard the river', ko: '강을 지킨다' }, news: { en: '{g:guanyu} kept his army at {p:jiangling}', ko: '{g:guanyu}{은/는} 군대를 {p:jiangling}에 두었습니다' }, run: g => g.addTroops('jiangling', 2) }
      ] },
    { id: 'whiterobes', year: 219, season: 3, by: 'wu', when: g => g.pact('shu', 'wu') && g.owns('wu', 'jiangxia') && g.owns('shu', 'jiangling'),
      title: { en: 'Crossing the river in white robes', ko: '백의도강' },
      text: { en: "{g:lumeng} has a plan: hide soldiers in merchant boats, slip past the watchtowers and take {p:jiangling} while its army looks north. It means betraying the alliance with {f:shu}.",
        ko: "{g:lumeng}에게 계책이 있습니다. 병사들을 상선에 숨겨 봉화대를 지나, 군대가 북쪽만 보고 있는 {p:jiangling}{을/를} 차지하는 것입니다. 그러면 {f:shu}{과/와}의 동맹을 저버리게 됩니다." },
      options: [
        { label: { en: 'Break the alliance and take the river', ko: '동맹을 깨고 강을 차지한다' }, news: { en: '{f:wu} turned on {f:shu} and made peace with {f:wei}', ko: '{f:wu}{이/가} {f:shu}{을/를} 등지고 {f:wei}{과/와} 화친했습니다' },
          run: g => { g.pactEnd('shu', 'wu'); g.s.block[g.pkey('shu', 'wu')] = g.s.turn + 10; if (g.s.fac.wei.alive) g.pactSet('wu', 'wei', 8, false, true); g.addTroops('jiangling', -Math.floor(g.s.prov.jiangling.troops / 2)); g.addTroops('jiangxia', 3); g.s.flags.betrayed = 1; } },
        { label: { en: 'Keep faith with {f:shu}', ko: '{f:shu}{과/와}의 신의를 지킨다' }, news: { en: '{f:wu} renewed its alliance with {f:shu}', ko: '{f:wu}{이/가} {f:shu}{과/와}의 동맹을 다시 다졌습니다' }, run: g => g.pactSet('shu', 'wu', 12, true, true) }
      ] },
    { id: 'guanyufate', year: 220, season: 0, by: 'wu', when: g => { const x = g.s.gens[g.GI.guanyu]; return x.alive && x.held === 'wu'; },
      title: { en: 'The fate of {g:guanyu}', ko: '{g:guanyu}의 운명' },
      text: { en: "{g:guanyu} is your prisoner. He will never serve you. {f:wei} would be glad to see him gone; {f:shu} will never forgive it.", ko: "{g:guanyu}{이/가} 포로가 되었습니다. 그는 결코 당신을 섬기지 않을 것입니다. {f:wei}{은/는} 그가 사라지길 바라지만, {f:shu}{은/는} 결코 용서하지 않을 것입니다." },
      options: [
        { label: { en: 'Keep him in custody', ko: '계속 억류한다' }, news: { en: '{g:guanyu} never returned to the field', ko: '{g:guanyu}{은/는} 전장에 돌아오지 못했습니다' }, run: g => { g.kill('guanyu'); g.pactEnd('shu', 'wu'); g.s.block[g.pkey('shu', 'wu')] = g.s.turn + 12; } },
        { label: { en: 'Send him home', ko: '돌려보낸다' }, news: { en: '{g:guanyu} was sent home to {f:shu}', ko: '{g:guanyu}{이/가} {f:shu}에 돌아갔습니다' },
          run: g => { const x = g.s.gens[g.GI.guanyu]; x.held = null; g.seat(x); delete g.s.block[g.pkey('shu', 'wu')]; g.pactSet('shu', 'wu', 8, true, true); } }
      ] },
    { id: 'hanends', year: 220, season: 3, when: g => g.s.fac.wei.alive,
      title: { en: 'The end of the Han', ko: '한나라의 끝' }, options: [{ news: { en: '{r:wei} made the last Han emperor step down and took the throne', ko: '{r:wei}{이/가} 한의 마지막 황제를 물러나게 하고 스스로 황제가 되었습니다' }, run: g => { g.s.fac.wei.gold += 6; } }] },
    { id: 'shuemperor', year: 221, season: 1, when: g => g.s.fac.shu.alive && g.s.fired.hanends,
      title: { en: 'An emperor in the west', ko: '서쪽의 황제' }, options: [{ news: { en: '{r:shu} took the title of emperor, to carry on the Han', ko: '{r:shu}{이/가} 한을 잇겠다며 황제에 올랐습니다' }, run: g => { g.s.fac.shu.gold += 5; } }] },
    { id: 'east', year: 221, season: 2, by: 'shu', when: g => g.gen('liubei') && !g.pact('shu', 'wu') && g.owns('wu', 'jiangling') && g.owns('shu', 'yongan'),
      title: { en: '{g:liubei} looks east', ko: '{g:liubei}의 동쪽 원정' },
      text: { en: "{p:jiangling} is lost and {f:wu} has betrayed you. {g:liubei} wants to lead the whole army down the river for revenge. {g:zhugeliang} warns that the real enemy is {f:wei}.",
        ko: "{p:jiangling}{을/를} 잃었고 {f:wu}{은/는} 배신했습니다. {g:liubei}{은/는} 온 군대를 이끌고 강을 따라 내려가 복수하려 합니다. {g:zhugeliang}{은/는} 진짜 적은 북쪽에 있다고 말립니다." },
      options: [
        { label: { en: 'March on {f:wu}', ko: '{f:wu}{을/를} 친다' }, news: { en: '{f:shu} gathered a great army at {p:yongan}', ko: '{f:shu}{이/가} {p:yongan}에 대군을 모았습니다' },
          run: g => { g.addTroops('yongan', 7); g.s.block[g.pkey('shu', 'wu')] = g.s.turn + 8; g.s.flags.yiling = 1; } },
        { label: { en: 'Make peace with {f:wu}', ko: '{f:wu}{과/와} 화친한다' }, news: { en: '{f:shu} and {f:wu} made peace', ko: '{f:shu}{과/와} {f:wu}{이/가} 화친했습니다' }, run: g => { delete g.s.block[g.pkey('shu', 'wu')]; g.pactSet('shu', 'wu', 12, true, true); } }
      ] },
    { id: 'yiling', year: 222, season: 1, by: 'wu', when: g => g.s.flags.yiling && g.gen('luxun') && g.gen('luxun').fac === 'wu' && g.owns('shu', 'yongan'),
      title: { en: 'The fire of {g:luxun}', ko: '{g:luxun}의 화공' },
      text: { en: "{f:shu} has strung its camps for miles through the summer woods. {g:luxun} has waited half a year for this.", ko: "{f:shu}{이/가} 여름 숲을 따라 수십 리에 걸쳐 진을 늘어세웠습니다. {g:luxun}{은/는} 이 순간을 반년 동안 기다렸습니다." },
      options: [
        { label: { en: 'Burn the camps', ko: '진영을 불태운다' }, news: { en: 'fire swept the camps of {f:shu} at {p:yongan}', ko: '{p:yongan}에서 {f:shu}의 진영이 불길에 휩싸였습니다' }, run: g => g.addTroops('yongan', -Math.ceil(g.s.prov.yongan.troops / 2)) },
        { label: { en: 'Hold the line', ko: '방어선을 지킨다' }, news: { en: '{f:wu} held its line', ko: '{f:wu}{이/가} 방어선을 지켰습니다' }, run: g => { if (g.owns('wu', 'jiangling')) g.addTroops('jiangling', 2); } }
      ] },
    { id: 'envoy', year: 223, season: 2, by: 'shu', when: g => !g.pact('shu', 'wu') && g.s.fac.wu.alive && g.s.fac.shu.alive && g.gen('zhugeliang'),
      title: { en: 'An envoy to {f:wu}', ko: '{f:wu}에 보내는 사신' },
      text: { en: "{g:zhugeliang} wants to send an envoy to mend the alliance. The two kingdoms cannot fight {f:wei} and each other at once.", ko: "{g:zhugeliang}{은/는} 동맹을 되살릴 사신을 보내려 합니다. 두 나라가 서로 싸우면서 {f:wei}{과/와}도 싸울 수는 없습니다." },
      options: [
        { label: { en: 'Renew the alliance', ko: '동맹을 다시 맺는다' }, news: { en: '{f:shu} and {f:wu} are allies again', ko: '{f:shu}{과/와} {f:wu}{이/가} 다시 동맹이 되었습니다' }, run: g => { delete g.s.block[g.pkey('shu', 'wu')]; g.pactSet('shu', 'wu', 20, true, true); } },
        { label: { en: 'Send no one', ko: '보내지 않는다' }, news: { en: '{f:shu} sent no envoy', ko: '{f:shu}{은/는} 사신을 보내지 않았습니다' } }
      ] },
    { id: 'south', year: 225, season: 0, by: 'shu', when: g => g.owns('free', 'jianning') && g.gen('zhugeliang') && g.owns('shu', 'chengdu'),
      title: { en: 'The southern campaign', ko: '남쪽 원정' },
      text: { en: "{g:menghuo} has raised the southern tribes. {g:zhugeliang} believes hearts matter more than walls: beat him, free him, and do it again until he gives in for good.",
        ko: "{g:menghuo}{이/가} 남쪽 부족들을 일으켰습니다. {g:zhugeliang}{은/는} 성보다 마음을 얻어야 한다고 믿습니다. 이기고, 놓아주고, 진심으로 따를 때까지 되풀이하는 것입니다." },
      options: [
        { label: { en: 'Capture him and free him, seven times', ko: '일곱 번 잡고 일곱 번 놓아준다' }, news: { en: '{g:menghuo} swore loyalty to {f:shu}', ko: '{g:menghuo}{이/가} {f:shu}에 충성을 맹세했습니다' },
          run: g => { g.s.fac.shu.gold = Math.max(0, g.s.fac.shu.gold - 5); g.setOwner('jianning', 'shu', Math.max(3, g.s.prov.jianning.troops - 2)); const m = g.s.gens[g.GI.menghuo]; if (m.alive) m.loyal = 4; } },
        { label: { en: 'Leave the south alone', ko: '남쪽은 내버려 둔다' }, news: { en: '{f:shu} left the south alone', ko: '{f:shu}{은/는} 남쪽을 내버려 두었습니다' } }
      ] },
    { id: 'north', year: 228, season: 1, by: 'shu', when: g => g.gen('zhugeliang') && g.owns('shu', 'hanzhong') && g.owns('wei', 'tianshui'),
      title: { en: 'The northern expedition', ko: '북벌' },
      text: { en: "{g:zhugeliang} has written to his lord that the Han cannot share the land with usurpers. The towns around {p:tianshui} are ready to open their gates.", ko: "{g:zhugeliang}{이/가} 출사표를 올렸습니다. 한은 역적과 한 하늘 아래 설 수 없다고. {p:tianshui} 주변 고을들이 성문을 열 준비가 되어 있습니다." },
      options: [
        { label: { en: 'March out of {p:hanzhong}', ko: '{p:hanzhong}에서 출진한다' }, news: { en: 'the towns around {p:tianshui} rose for {f:shu}', ko: '{p:tianshui} 주변 고을들이 {f:shu}에 호응했습니다' }, run: g => { g.addTroops('hanzhong', 4); g.addTroops('tianshui', -2); } },
        { label: { en: 'Build strength at home', ko: '안에서 힘을 기른다' }, news: { en: '{f:shu} stayed home and filled its granaries', ko: '{f:shu}{은/는} 안에서 곡식을 쌓았습니다' }, run: g => { g.s.fac.shu.gold += 6; } }
      ] },
    { id: 'wuemperor', year: 229, season: 1, when: g => g.s.fac.wu.alive,
      title: { en: 'Three emperors', ko: '세 황제' }, options: [{ news: { en: '{r:wu} took the title of emperor; now there are three', ko: '{r:wu}{이/가} 황제에 올랐습니다. 이제 황제가 셋입니다' }, run: g => { g.s.fac.wu.gold += 5; } }] },
    { id: 'liaodong', year: 238, season: 0, by: 'wei', when: g => g.owns('free', 'xiangping') && g.gen('simayi') && g.gen('simayi').fac === 'wei' && g.owns('wei', 'beiping'),
      title: { en: 'The march to the north-east', ko: '요동 원정' },
      text: { en: "{g:gongsunyuan} has called himself a king in the north-east. {g:simayi} says he needs a hundred days to go, a hundred to fight and a hundred to return.", ko: "{g:gongsunyuan}{이/가} 동북에서 왕을 칭했습니다. {g:simayi}{은/는} 가는 데 백 일, 싸우는 데 백 일, 돌아오는 데 백 일이면 된다고 합니다." },
      options: [
        { label: { en: 'Send {g:simayi}', ko: '{g:simayi}{을/를} 보낸다' }, news: { en: '{g:simayi} took {p:xiangping}', ko: '{g:simayi}{이/가} {p:xiangping}{을/를} 함락했습니다' },
          run: g => { g.s.fac.wei.gold = Math.max(0, g.s.fac.wei.gold - 4); g.s.gens.forEach(x => { if (x.fac === 'free' && x.at === 'xiangping') x.alive = false; }); g.setOwner('xiangping', 'wei', 3); } },
        { label: { en: 'Leave him be', ko: '내버려 둔다' }, news: { en: '{f:wei} let the north-east be', ko: '{f:wei}{은/는} 동북을 내버려 두었습니다' } }
      ] },
    { id: 'coup', year: 249, season: 0, when: g => g.s.fac.wei.alive && g.gen('simayi') && g.gen('simayi').fac === 'wei',
      title: { en: 'The coup at the tombs', ko: '고평릉의 변' }, options: [{ news: { en: '{g:simayi} seized the court of {f:wei} while its regent was away', ko: '섭정이 자리를 비운 사이 {g:simayi}{이/가} {f:wei}의 조정을 장악했습니다' },
        run: g => { const x = g.s.gens[g.GI.simayi]; x.loyal = 5; g.s.fac.wei.ruler = g.GI.simayi; g.addTroops(g.s.fac.wei.capital, -2); } }] },
    { id: 'yinping', year: 263, season: 2, by: 'wei', when: g => g.gen('dengai') && g.gen('dengai').fac === 'wei' && g.owns('shu', 'zitong') && g.touches('wei', 'zitong'),
      title: { en: 'The road no one guards', ko: '음평의 샛길' },
      text: { en: "{g:dengai} proposes to lead his men over trackless mountains, wrapped in felt, and come down behind the passes of {f:shu}.", ko: "{g:dengai}{이/가} 길 없는 산을 넘자고 합니다. 담요를 몸에 감고 굴러 내려가 {f:shu}의 관문 뒤로 나오는 것입니다." },
      options: [
        { label: { en: 'Cross the mountains', ko: '산을 넘는다' }, news: { en: '{g:dengai} came down behind {p:zitong}', ko: '{g:dengai}{이/가} {p:zitong} 뒤에 나타났습니다' }, run: g => { g.addTroops('zitong', -Math.ceil(g.s.prov.zitong.troops / 2)); if (g.owns('shu', 'chengdu')) g.addTroops('chengdu', -2); } },
        { label: { en: 'Too dangerous', ko: '너무 위험하다' }, news: { en: '{f:wei} kept to the main roads', ko: '{f:wei}{은/는} 큰길을 지켰습니다' } }
      ] }
  ],
  /* What each side is asked to do from each start, by the end of which year, and the gold it earns. `keep` goals must hold true until that year is over. */
  goals: {
    '208': {
      wei: [
        { id: 'w1', by: 209, reward: 10, text: { en: 'Take {p:jiangxia} by the end of 209', ko: '209년까지 {p:jiangxia} 점령' }, test: g => g.owns('wei', 'jiangxia') },
        { id: 'w2', by: 212, keep: true, reward: 10, text: { en: 'Hold {p:jiangling} until 213', ko: '213년까지 {p:jiangling} 지키기' }, test: g => g.owns('wei', 'jiangling') },
        { id: 'w3', by: 216, reward: 12, text: { en: 'Hold {p:hanzhong} by the end of 216', ko: '216년까지 {p:hanzhong} 차지' }, test: g => g.owns('wei', 'hanzhong') },
        { id: 'w4', by: 225, reward: 20, text: { en: 'Bring down a rival kingdom by 225', ko: '225년까지 경쟁국 하나 멸망시키기' }, test: g => g.kingdoms().length < 3 }
      ],
      shu: [
        { id: 's1', by: 209, keep: true, reward: 8, text: { en: 'Survive at {p:jiangxia} until 210', ko: '210년까지 {p:jiangxia}에서 버티기' }, test: g => g.owns('shu', 'jiangxia') },
        { id: 's2', by: 212, reward: 10, text: { en: 'Hold five provinces by the end of 212', ko: '212년까지 영토 5곳 차지' }, test: g => g.owned('shu').length >= 5 },
        { id: 's3', by: 215, reward: 12, text: { en: 'Hold {p:chengdu} by the end of 215', ko: '215년까지 {p:chengdu} 차지' }, test: g => g.owns('shu', 'chengdu') },
        { id: 's4', by: 220, reward: 15, text: { en: 'Hold {p:hanzhong} by the end of 220', ko: '220년까지 {p:hanzhong} 차지' }, test: g => g.owns('shu', 'hanzhong') }
      ],
      wu: [
        { id: 'u1', by: 209, keep: true, reward: 8, text: { en: 'Hold {p:chaisang} until 210', ko: '210년까지 {p:chaisang} 지키기' }, test: g => g.owns('wu', 'chaisang') },
        { id: 'u2', by: 211, reward: 12, text: { en: 'Take {p:jiangling} by the end of 211', ko: '211년까지 {p:jiangling} 점령' }, test: g => g.owns('wu', 'jiangling') },
        { id: 'u3', by: 216, reward: 15, text: { en: 'Take {p:hefei} by the end of 216', ko: '216년까지 {p:hefei} 점령' }, test: g => g.owns('wu', 'hefei') },
        { id: 'u4', by: 222, reward: 12, text: { en: 'Hold eight provinces by the end of 222', ko: '222년까지 영토 8곳 차지' }, test: g => g.owned('wu').length >= 8 }
      ]
    },
    '219': {
      wei: [
        { id: 'w1', by: 222, reward: 12, text: { en: 'Take {p:hanzhong} by the end of 222', ko: '222년까지 {p:hanzhong} 점령' }, test: g => g.owns('wei', 'hanzhong') },
        { id: 'w2', by: 224, keep: true, reward: 10, text: { en: 'Hold {p:xiangyang} and {p:hefei} until 225', ko: '225년까지 {p:xiangyang}{과/와} {p:hefei} 지키기' }, test: g => g.owns('wei', 'xiangyang') && g.owns('wei', 'hefei') },
        { id: 'w3', by: 235, reward: 25, text: { en: 'Bring down a rival kingdom by 235', ko: '235년까지 경쟁국 하나 멸망시키기' }, test: g => g.kingdoms().length < 3 }
      ],
      shu: [
        { id: 's1', by: 221, keep: true, reward: 12, text: { en: 'Hold {p:jiangling} until 222 (history lost it in 219)', ko: '222년까지 {p:jiangling} 지키기 (역사에서는 219년에 잃음)' }, test: g => g.owns('shu', 'jiangling') },
        { id: 's2', by: 228, reward: 15, text: { en: 'Take {p:changan} by the end of 228', ko: '228년까지 {p:changan} 점령' }, test: g => g.owns('shu', 'changan') },
        { id: 's3', by: 234, reward: 25, text: { en: 'Take {p:luoyang}, the old capital, by 234', ko: '234년까지 옛 수도 {p:luoyang} 점령' }, test: g => g.owns('shu', 'luoyang') }
      ],
      wu: [
        { id: 'u1', by: 221, reward: 12, text: { en: 'Take {p:jiangling} by the end of 221', ko: '221년까지 {p:jiangling} 점령' }, test: g => g.owns('wu', 'jiangling') },
        { id: 'u2', by: 225, keep: true, reward: 10, text: { en: 'Hold {p:jianye} and {p:jiangxia} until 226', ko: '226년까지 {p:jianye}{과/와} {p:jiangxia} 지키기' }, test: g => g.owns('wu', 'jianye') && g.owns('wu', 'jiangxia') },
        { id: 'u3', by: 234, reward: 20, text: { en: 'Take {p:hefei} by 234 (history never did)', ko: '234년까지 {p:hefei} 점령 (역사에서는 끝내 못함)' }, test: g => g.owns('wu', 'hefei') }
      ]
    },
    '228': {
      wei: [
        { id: 'w1', by: 234, keep: true, reward: 12, text: { en: 'Hold {p:changan} and {p:tianshui} until 235', ko: '235년까지 {p:changan}{과/와} {p:tianshui} 지키기' }, test: g => g.owns('wei', 'changan') && g.owns('wei', 'tianshui') },
        { id: 'w2', by: 240, reward: 15, text: { en: 'Take {p:hanzhong} by the end of 240', ko: '240년까지 {p:hanzhong} 점령' }, test: g => g.owns('wei', 'hanzhong') },
        { id: 'w3', by: 250, reward: 25, text: { en: 'Bring down a rival kingdom by 250', ko: '250년까지 경쟁국 하나 멸망시키기' }, test: g => g.kingdoms().length < 3 }
      ],
      shu: [
        { id: 's1', by: 230, reward: 12, text: { en: 'Take {p:tianshui} by the end of 230', ko: '230년까지 {p:tianshui} 점령' }, test: g => g.owns('shu', 'tianshui') },
        { id: 's2', by: 234, reward: 18, text: { en: 'Take {p:changan} while {g:zhugeliang} lives, by 234', ko: '{g:zhugeliang} 생전인 234년까지 {p:changan} 점령' }, test: g => g.owns('shu', 'changan') },
        { id: 's3', by: 240, reward: 25, text: { en: 'Take {p:luoyang} by the end of 240', ko: '240년까지 {p:luoyang} 점령' }, test: g => g.owns('shu', 'luoyang') }
      ],
      wu: [
        { id: 'u1', by: 234, reward: 15, text: { en: 'Take {p:hefei} by the end of 234', ko: '234년까지 {p:hefei} 점령' }, test: g => g.owns('wu', 'hefei') },
        { id: 'u2', by: 240, reward: 15, text: { en: 'Take {p:shouchun} by the end of 240', ko: '240년까지 {p:shouchun} 점령' }, test: g => g.owns('wu', 'shouchun') },
        { id: 'u3', by: 250, reward: 25, text: { en: 'Take {p:xuchang} by the end of 250', ko: '250년까지 {p:xuchang} 점령' }, test: g => g.owns('wu', 'xuchang') }
      ]
    }
  },
  /* shown with the final score */
  history: { en: 'In history none of the three won. {f:shu} fell in 263, the house of {g:simayi} took the throne of {f:wei} in 265 as the Jin dynasty, and Jin conquered {f:wu} in 280.',
    ko: '실제 역사에서는 세 나라 모두 이기지 못했습니다. {f:shu}{은/는} 263년에 무너졌고, 265년 {g:simayi}의 집안이 {f:wei}의 자리를 빼앗아 진나라를 세웠으며, 280년 진이 {f:wu}{을/를} 정복했습니다.' },
  /* drawing only: the coast, and the two great rivers */
  decor: {
    land: [[55, 150], [140, 105], [300, 115], [420, 85], [560, 45], [700, 22], [820, 12], [905, 35], [915, 95], [850, 125], [790, 140], [755, 165], [760, 195], [820, 200], [880, 215], [845, 265], [805, 300], [830, 360], [860, 430], [905, 500], [925, 565], [905, 645], [865, 705], [800, 765], [720, 805], [640, 815], [540, 805], [470, 815], [380, 815], [300, 785], [215, 745], [140, 705], [100, 620], [85, 520], [65, 420], [45, 300]],
    // Courses follow the real rivers as far as the map's squeezed distances allow.
    // wide 1 is 9 units across; silt tints the water with loess.
    rivers: [
      // The Yellow River: past Lanzhou, around the Ordos, down to Tongguan, then east to the Bohai Sea.
      Object.assign([[92, 274], [128, 268], [160, 262], [190, 244], [214, 214], [232, 182], [262, 148], [305, 124], [352, 116], [394, 122], [416, 144], [415, 178], [407, 214], [404, 250], [401, 284], [412, 300], [440, 291], [474, 276], [516, 277], [560, 282], [604, 270], [648, 256], [688, 232], [724, 204], [762, 178]], { silt: 1 }),
      // The Yangtze: through the Three Gorges, past Jiangling, Dongting and Poyang to the sea.
      Object.assign([[92, 634], [130, 622], [168, 612], [206, 602], [250, 594], [290, 588], [326, 568], [352, 549], [386, 547], [418, 546], [438, 560], [452, 588], [472, 603], [500, 606], [522, 592], [538, 570], [551, 546], [560, 522], [580, 513], [604, 522], [626, 548], [648, 572], [672, 572], [700, 562], [726, 542], [746, 518], [762, 492], [778, 474], [806, 468], [840, 471], [874, 480], [908, 490]], { })
    ],
    streams: [
      // The Han, from Hanzhong past Xiangyang to the Yangtze, and its second arm around the long island below the city.
      Object.assign([[258, 404], [290, 421], [322, 426], [354, 431], [388, 440], [418, 459], [446, 473], [466, 474], [481, 472], [493, 476], [501, 487], [503, 498], [508, 509], [524, 520], [540, 530], [556, 533]], { wide: .7 }),
      Object.assign([[497, 480], [507, 484], [516, 495], [520, 508], [526, 521]], { wide: .42 }),
      // The Luo south of Luoyang, and the Yi that joins it.
      Object.assign([[396, 338], [428, 343], [455, 347], [480, 346], [503, 341], [521, 324], [533, 303], [541, 281]], { wide: .46, silt: .4 }),
      Object.assign([[440, 388], [456, 372], [474, 362], [496, 352], [508, 337]], { wide: .26, silt: .3 }),
      // The Wei past Chang'an and the Fen past Jinyang.
      Object.assign([[168, 306], [196, 284], [232, 274], [272, 283], [310, 287], [346, 281], [376, 288], [402, 297]], { wide: .5, silt: .8 }),
      Object.assign([[486, 112], [500, 136], [507, 164], [500, 192], [474, 216], [444, 238], [422, 256], [404, 264]], { wide: .34, silt: .6 }),
      // The Huai north of Shouchun, and the Zhang north of Ye.
      Object.assign([[556, 436], [604, 428], [648, 404], [690, 387], [728, 384], [766, 386], [806, 380], [850, 396]], { wide: .5 }),
      Object.assign([[540, 176], [572, 184], [612, 181], [656, 176], [704, 160], [758, 158]], { wide: .3, silt: .4 }),
      // The Min past Chengdu and the Jialing to Jiangzhou.
      Object.assign([[142, 430], [154, 466], [150, 504], [150, 544], [170, 580], [196, 601]], { wide: .36 }),
      Object.assign([[284, 384], [276, 424], [284, 466], [276, 504], [302, 530], [322, 556], [328, 568]], { wide: .36 }),
      // The Xiang and the Yuan to Lake Dongting, the Gan to Lake Poyang.
      Object.assign([[472, 772], [480, 738], [480, 702], [506, 680], [524, 660], [523, 636], [512, 614]], { wide: .42 }),
      Object.assign([[326, 632], [366, 662], [406, 667], [442, 652], [470, 632], [494, 614]], { wide: .36 }),
      Object.assign([[636, 752], [624, 712], [632, 672], [642, 632], [647, 596], [652, 574]], { wide: .42 }),
      // The Pearl, the Qiantang and the Liao.
      Object.assign([[414, 752], [470, 772], [530, 764], [590, 762], [622, 772], [628, 806]], { wide: .36 }),
      Object.assign([[784, 676], [814, 662], [834, 634], [846, 606], [878, 597], [912, 600]], { wide: .4 }),
      Object.assign([[796, 22], [812, 52], [818, 88], [812, 116], [816, 136]], { wide: .36 })
    ]
  }
});
