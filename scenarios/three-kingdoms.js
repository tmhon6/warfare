/* Three Kingdoms, AD 219. China is split between Wei in the north, Shu in the west and Wu in the south-east.
   Map units are 1000 wide by 820 tall. Troops are in thousands of soldiers. */
WARFARE.register({
  id: 'three-kingdoms',
  name: { en: 'Three Kingdoms', ko: '삼국지' },
  place: { en: 'China', ko: '중국' },
  startYear: 219,
  /* how names are written: each language in its own script and in roman letters. The first is the default */
  langs: [
    { id: 'hangul', label: '한글' }, { id: 'hanzi', label: '中文' }, { id: 'kanji', label: '日本語' },
    { id: 'ko', label: { en: 'Korean romaja', ko: '한국어 로마자' } }, { id: 'zh', label: { en: 'Pinyin', ko: '중국어 병음' } }, { id: 'ja', label: { en: 'Rōmaji', ko: '일본어 로마자' } }
  ],
  blurb: {
    en: 'The Han empire has broken apart. {f:wei} holds the north, {f:shu} the mountains of the west and {f:wu} the great river. Unite the realm.',
    ko: '한나라가 무너졌습니다. {f:wei}{은/는} 북쪽을, {f:shu}{은/는} 서쪽의 산악을, {f:wu}{은/는} 큰 강을 차지했습니다. 천하를 통일하세요.'
  },
  map: { w: 1000, h: 820 },
  factions: [
    { id: 'wei', name: { hangul: "위", ko: "Wi", hanzi: "魏", zh: "Wei", kanji: "魏", ja: "Gi" }, ruler: { hangul: "조조", ko: "Jo Jo", hanzi: "曹操", zh: "Cao Cao", kanji: "曹操", ja: "Sō Sō" }, color: '#3f6fb8', capital: 'xuchang', gold: 12, level: 'easy',
      about: { en: 'The largest kingdom, rich and strong, but with enemies on every side.', ko: '가장 크고 부유하며 강한 나라. 하지만 사방이 적입니다.' } },
    { id: 'shu', name: { hangul: "촉", ko: "Chok", hanzi: "蜀", zh: "Shu", kanji: "蜀", ja: "Shoku" }, ruler: { hangul: "유비", ko: "Yu Bi", hanzi: "刘备", zh: "Liu Bei", kanji: "劉備", ja: "Ryū Bi" }, color: '#2f9a5a', capital: 'chengdu', gold: 10, level: 'hard',
      about: { en: 'Small, but walled in by mountains and led by the finest generals.', ko: '작지만 험한 산이 지켜 주고, 가장 뛰어난 장수들이 이끕니다.' } },
    { id: 'wu', name: { hangul: "오", ko: "O", hanzi: "吴", zh: "Wu", kanji: "呉", ja: "Go" }, ruler: { hangul: "손권", ko: "Son Gwon", hanzi: "孙权", zh: "Sun Quan", kanji: "孫権", ja: "Son Ken" }, color: '#c9473d', capital: 'jianye', gold: 10, level: 'medium',
      about: { en: 'Masters of the great river, with rich cities along the coast.', ko: '큰 강의 주인. 바닷가를 따라 부유한 성들이 있습니다.' } },
    { id: 'free', name: { en: 'Local lords', ko: '지방 호족' }, color: '#8b8372', neutral: true }
  ],
  provinces: [
    { id: 'wuwei', name: { hangul: "무위", ko: "Muwi", hanzi: "武威", zh: "Wuwei", kanji: "武威", ja: "Bui" }, x: 120, y: 200, owner: 'wei', troops: 3, income: 1, terrain: 'plain' },
    { id: 'tianshui', name: { hangul: "천수", ko: "Cheonsu", hanzi: "天水", zh: "Tianshui", kanji: "天水", ja: "Tensui" }, x: 230, y: 300, owner: 'wei', troops: 4, income: 1, terrain: 'mountain' },
    { id: 'changan', name: { hangul: "장안", ko: "Jangan", hanzi: "长安", zh: "Chang'an", kanji: "長安", ja: "Chōan" }, x: 350, y: 310, owner: 'wei', troops: 7, income: 2, terrain: 'hills' },
    { id: 'jinyang', name: { hangul: "진양", ko: "Jinyang", hanzi: "晋阳", zh: "Jinyang", kanji: "晋陽", ja: "Shin'yō" }, x: 480, y: 170, owner: 'wei', troops: 3, income: 2, terrain: 'hills' },
    { id: 'luoyang', name: { hangul: "낙양", ko: "Nagyang", hanzi: "洛阳", zh: "Luoyang", kanji: "洛陽", ja: "Rakuyō" }, x: 480, y: 310, owner: 'wei', troops: 5, income: 3, terrain: 'plain' },
    { id: 'ye', name: { hangul: "업", ko: "Eop", hanzi: "邺", zh: "Ye", kanji: "鄴", ja: "Gyō" }, x: 600, y: 210, owner: 'wei', troops: 6, income: 3, terrain: 'plain' },
    { id: 'beiping', name: { hangul: "북평", ko: "Bukpyeong", hanzi: "北平", zh: "Beiping", kanji: "北平", ja: "Hokuhei" }, x: 690, y: 100, owner: 'wei', troops: 3, income: 2, terrain: 'plain' },
    { id: 'xiangping', name: { hangul: "양평", ko: "Yangpyeong", hanzi: "襄平", zh: "Xiangping", kanji: "襄平", ja: "Jōhei" }, x: 850, y: 70, owner: 'free', troops: 5, income: 1, terrain: 'hills' },
    { id: 'beihai', name: { hangul: "북해", ko: "Bukhae", hanzi: "北海", zh: "Beihai", kanji: "北海", ja: "Hokkai" }, x: 775, y: 240, owner: 'wei', troops: 3, income: 2, terrain: 'plain' },
    { id: 'chenliu', name: { hangul: "진류", ko: "Jillyu", hanzi: "陈留", zh: "Chenliu", kanji: "陳留", ja: "Chinryū" }, x: 610, y: 310, owner: 'wei', troops: 4, income: 2, terrain: 'plain' },
    { id: 'xuchang', name: { hangul: "허창", ko: "Heochang", hanzi: "许昌", zh: "Xuchang", kanji: "許昌", ja: "Kyoshō" }, x: 590, y: 395, owner: 'wei', troops: 8, income: 3, terrain: 'plain' },
    { id: 'xiapi', name: { hangul: "하비", ko: "Habi", hanzi: "下邳", zh: "Xiapi", kanji: "下邳", ja: "Kahi" }, x: 760, y: 345, owner: 'wei', troops: 4, income: 2, terrain: 'plain' },
    { id: 'wan', name: { hangul: "완", ko: "Wan", hanzi: "宛", zh: "Wan", kanji: "宛", ja: "En" }, x: 490, y: 410, owner: 'wei', troops: 5, income: 2, terrain: 'plain' },
    { id: 'shouchun', name: { hangul: "수춘", ko: "Suchun", hanzi: "寿春", zh: "Shouchun", kanji: "寿春", ja: "Jushun" }, x: 695, y: 415, owner: 'wei', troops: 4, income: 2, terrain: 'plain' },
    { id: 'hefei', name: { hangul: "합비", ko: "Hapbi", hanzi: "合肥", zh: "Hefei", kanji: "合肥", ja: "Gappi" }, x: 710, y: 490, owner: 'wei', troops: 6, income: 2, terrain: 'river' },
    { id: 'xiangyang', name: { hangul: "양양", ko: "Yangyang", hanzi: "襄阳", zh: "Xiangyang", kanji: "襄陽", ja: "Jōyō" }, x: 480, y: 490, owner: 'wei', troops: 7, income: 2, terrain: 'river' },
    { id: 'hanzhong', name: { hangul: "한중", ko: "Hanjung", hanzi: "汉中", zh: "Hanzhong", kanji: "漢中", ja: "Kanchū" }, x: 320, y: 400, owner: 'shu', troops: 8, income: 2, terrain: 'mountain' },
    { id: 'zitong', name: { hangul: "자동", ko: "Jadong", hanzi: "梓潼", zh: "Zitong", kanji: "梓潼", ja: "Shidō" }, x: 245, y: 455, owner: 'shu', troops: 4, income: 2, terrain: 'mountain' },
    { id: 'chengdu', name: { hangul: "성도", ko: "Seongdo", hanzi: "成都", zh: "Chengdu", kanji: "成都", ja: "Seito" }, x: 180, y: 530, owner: 'shu', troops: 7, income: 4, terrain: 'plain' },
    { id: 'jiangzhou', name: { hangul: "강주", ko: "Gangju", hanzi: "江州", zh: "Jiangzhou", kanji: "江州", ja: "Kōshū" }, x: 290, y: 560, owner: 'shu', troops: 4, income: 2, terrain: 'hills' },
    { id: 'yongan', name: { hangul: "영안", ko: "Yeongan", hanzi: "永安", zh: "Yong'an", kanji: "永安", ja: "Eian" }, x: 385, y: 520, owner: 'shu', troops: 4, income: 1, terrain: 'mountain' },
    { id: 'jiangling', name: { hangul: "강릉", ko: "Gangneung", hanzi: "江陵", zh: "Jiangling", kanji: "江陵", ja: "Kōryō" }, x: 470, y: 575, owner: 'shu', troops: 9, income: 3, terrain: 'river' },
    { id: 'wuling', name: { hangul: "무릉", ko: "Mureung", hanzi: "武陵", zh: "Wuling", kanji: "武陵", ja: "Buryō" }, x: 400, y: 640, owner: 'shu', troops: 3, income: 1, terrain: 'hills' },
    { id: 'lingling', name: { hangul: "영릉", ko: "Yeongneung", hanzi: "零陵", zh: "Lingling", kanji: "零陵", ja: "Reiryō" }, x: 450, y: 715, owner: 'shu', troops: 3, income: 1, terrain: 'hills' },
    { id: 'jianning', name: { hangul: "건녕", ko: "Geonnyeong", hanzi: "建宁", zh: "Jianning", kanji: "建寧", ja: "Kennei" }, x: 200, y: 670, owner: 'free', troops: 6, income: 1, terrain: 'mountain' },
    { id: 'jiaozhi', name: { hangul: "교지", ko: "Gyoji", hanzi: "交趾", zh: "Jiaozhi", kanji: "交趾", ja: "Kōshi" }, x: 380, y: 785, owner: 'free', troops: 4, income: 1, terrain: 'plain' },
    { id: 'jiangxia', name: { hangul: "강하", ko: "Gangha", hanzi: "江夏", zh: "Jiangxia", kanji: "江夏", ja: "Kōka" }, x: 575, y: 540, owner: 'wu', troops: 7, income: 2, terrain: 'river' },
    { id: 'chaisang', name: { hangul: "시상", ko: "Sisang", hanzi: "柴桑", zh: "Chaisang", kanji: "柴桑", ja: "Saisō" }, x: 670, y: 600, owner: 'wu', troops: 6, income: 2, terrain: 'river' },
    { id: 'jianye', name: { hangul: "건업", ko: "Geoneop", hanzi: "建业", zh: "Jianye", kanji: "建業", ja: "Kengyō" }, x: 805, y: 505, owner: 'wu', troops: 8, income: 4, terrain: 'river' },
    { id: 'wu', name: { hangul: "오", ko: "O", hanzi: "吴", zh: "Wu", kanji: "呉", ja: "Go" }, x: 875, y: 555, owner: 'wu', troops: 4, income: 3, terrain: 'plain' },
    { id: 'kuaiji', name: { hangul: "회계", ko: "Hoegye", hanzi: "会稽", zh: "Kuaiji", kanji: "会稽", ja: "Kaikei" }, x: 860, y: 635, owner: 'wu', troops: 3, income: 2, terrain: 'plain' },
    { id: 'jianan', name: { hangul: "건안", ko: "Geonan", hanzi: "建安", zh: "Jian'an", kanji: "建安", ja: "Ken'an" }, x: 780, y: 710, owner: 'free', troops: 4, income: 1, terrain: 'mountain' },
    { id: 'changsha', name: { hangul: "장사", ko: "Jangsa", hanzi: "长沙", zh: "Changsha", kanji: "長沙", ja: "Chōsa" }, x: 550, y: 645, owner: 'wu', troops: 5, income: 2, terrain: 'plain' },
    { id: 'guiyang', name: { hangul: "계양", ko: "Gyeyang", hanzi: "桂阳", zh: "Guiyang", kanji: "桂陽", ja: "Keiyō" }, x: 560, y: 725, owner: 'wu', troops: 3, income: 1, terrain: 'hills' },
    { id: 'nanhai', name: { hangul: "남해", ko: "Namhae", hanzi: "南海", zh: "Nanhai", kanji: "南海", ja: "Nankai" }, x: 650, y: 785, owner: 'wu', troops: 3, income: 2, terrain: 'plain' }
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
    { name: { hangul: "조조", ko: "Jo Jo", hanzi: "曹操", zh: "Cao Cao", kanji: "曹操", ja: "Sō Sō" }, fac: 'wei', at: 'xuchang', atk: 3, def: 3 },
    { name: { hangul: "사마의", ko: "Sama Ui", hanzi: "司马懿", zh: "Sima Yi", kanji: "司馬懿", ja: "Shiba I" }, fac: 'wei', at: 'luoyang', atk: 2, def: 4 },
    { name: { hangul: "장료", ko: "Jang Ryo", hanzi: "张辽", zh: "Zhang Liao", kanji: "張遼", ja: "Chō Ryō" }, fac: 'wei', at: 'hefei', atk: 4, def: 3 },
    { name: { hangul: "조인", ko: "Jo In", hanzi: "曹仁", zh: "Cao Ren", kanji: "曹仁", ja: "Sō Jin" }, fac: 'wei', at: 'xiangyang', atk: 2, def: 4 },
    { name: { hangul: "서황", ko: "Seo Hwang", hanzi: "徐晃", zh: "Xu Huang", kanji: "徐晃", ja: "Jo Kō" }, fac: 'wei', at: 'wan', atk: 3, def: 2 },
    { name: { hangul: "장합", ko: "Jang Hap", hanzi: "张郃", zh: "Zhang He", kanji: "張郃", ja: "Chō Kō" }, fac: 'wei', at: 'changan', atk: 3, def: 3 },
    { name: { hangul: "조창", ko: "Jo Chang", hanzi: "曹彰", zh: "Cao Zhang", kanji: "曹彰", ja: "Sō Shō" }, fac: 'wei', at: 'beiping', atk: 3, def: 1 },
    { name: { hangul: "유비", ko: "Yu Bi", hanzi: "刘备", zh: "Liu Bei", kanji: "劉備", ja: "Ryū Bi" }, fac: 'shu', at: 'chengdu', atk: 2, def: 2 },
    { name: { hangul: "제갈량", ko: "Jegal Ryang", hanzi: "诸葛亮", zh: "Zhuge Liang", kanji: "諸葛亮", ja: "Shokatsu Ryō" }, fac: 'shu', at: 'chengdu', atk: 3, def: 5 },
    { name: { hangul: "관우", ko: "Gwan U", hanzi: "关羽", zh: "Guan Yu", kanji: "関羽", ja: "Kan U" }, fac: 'shu', at: 'jiangling', atk: 5, def: 3 },
    { name: { hangul: "장비", ko: "Jang Bi", hanzi: "张飞", zh: "Zhang Fei", kanji: "張飛", ja: "Chō Hi" }, fac: 'shu', at: 'zitong', atk: 5, def: 2 },
    { name: { hangul: "조운", ko: "Jo Un", hanzi: "赵云", zh: "Zhao Yun", kanji: "趙雲", ja: "Chō Un" }, fac: 'shu', at: 'yongan', atk: 4, def: 4 },
    { name: { hangul: "마초", ko: "Ma Cho", hanzi: "马超", zh: "Ma Chao", kanji: "馬超", ja: "Ba Chō" }, fac: 'shu', at: 'hanzhong', atk: 5, def: 2 },
    { name: { hangul: "황충", ko: "Hwang Chung", hanzi: "黄忠", zh: "Huang Zhong", kanji: "黄忠", ja: "Kō Chū" }, fac: 'shu', at: 'hanzhong', atk: 4, def: 2 },
    { name: { hangul: "손권", ko: "Son Gwon", hanzi: "孙权", zh: "Sun Quan", kanji: "孫権", ja: "Son Ken" }, fac: 'wu', at: 'jianye', atk: 2, def: 3 },
    { name: { hangul: "육손", ko: "Yuk Son", hanzi: "陆逊", zh: "Lu Xun", kanji: "陸遜", ja: "Riku Son" }, fac: 'wu', at: 'chaisang', atk: 3, def: 5 },
    { name: { hangul: "여몽", ko: "Yeo Mong", hanzi: "吕蒙", zh: "Lü Meng", kanji: "呂蒙", ja: "Ryo Mō" }, fac: 'wu', at: 'jiangxia', atk: 4, def: 3 },
    { name: { hangul: "감녕", ko: "Gam Nyeong", hanzi: "甘宁", zh: "Gan Ning", kanji: "甘寧", ja: "Kan Nei" }, fac: 'wu', at: 'jianye', atk: 4, def: 2 },
    { name: { hangul: "주태", ko: "Ju Tae", hanzi: "周泰", zh: "Zhou Tai", kanji: "周泰", ja: "Shū Tai" }, fac: 'wu', at: 'wu', atk: 2, def: 4 },
    { name: { hangul: "능통", ko: "Neung Tong", hanzi: "凌统", zh: "Ling Tong", kanji: "凌統", ja: "Ryō Tō" }, fac: 'wu', at: 'changsha', atk: 3, def: 2 },
    { name: { hangul: "공손강", ko: "Gongson Gang", hanzi: "公孙康", zh: "Gongsun Kang", kanji: "公孫康", ja: "Kōson Kō" }, fac: 'free', at: 'xiangping', atk: 2, def: 2 },
    { name: { hangul: "맹획", ko: "Maeng Hoek", hanzi: "孟获", zh: "Meng Huo", kanji: "孟獲", ja: "Mō Kaku" }, fac: 'free', at: 'jianning', atk: 3, def: 3 },
    { name: { hangul: "사섭", ko: "Sa Seop", hanzi: "士燮", zh: "Shi Xie", kanji: "士燮", ja: "Shi Shō" }, fac: 'free', at: 'jiaozhi', atk: 1, def: 3 }
  ],
  /* drawing only: the coast, and the two great rivers */
  decor: {
    land: [[55, 150], [140, 105], [300, 115], [420, 85], [560, 45], [700, 22], [820, 12], [905, 35], [915, 95], [850, 125], [790, 140], [755, 165], [760, 195], [820, 200], [880, 215], [845, 265], [805, 300], [830, 360], [860, 430], [905, 500], [925, 565], [905, 645], [865, 705], [800, 765], [720, 805], [640, 815], [540, 805], [470, 815], [380, 815], [300, 785], [215, 745], [140, 705], [100, 620], [85, 520], [65, 420], [45, 300]],
    rivers: [
      [[150, 265], [270, 235], [345, 240], [400, 160], [430, 245], [470, 275], [560, 270], [640, 262], [705, 215], [760, 180]],
      [[120, 560], [230, 590], [300, 600], [350, 545], [425, 550], [470, 605], [530, 580], [600, 575], [650, 560], [735, 540], [770, 475], [840, 470], [905, 490]]
    ]
  }
});
