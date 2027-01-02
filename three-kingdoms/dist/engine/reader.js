// Texts: Chinese from https://www.gutenberg.org/ebooks/23950, English from
// https://www.gutenberg.org/ebooks/77416 and https://en.wikisource.org/wiki/San_Kuo/Volume_2
// Reading copy with normalized paragraph breaks, without the editorial notes.
// Never modify the edition. Apply the player's name choices in a separate reading view.
(function(W){
'use strict';
const aliases={
 'Liu Yen':'劉焉','Tou Wu':'竇武','Ch‘ên Fan':'陳蕃','Ts‘ao Chieh':'曹節','Ts‘ai Yung':'蔡邕','Chang Jang':'張讓',
 'Ma Yüan-i':'馬元義','Fêng Hsü':'封諝','Lu Chih':'盧植','Huangfu Sung':'皇甫嵩','Chu Chien':'朱儁',
 'Tsou Ching':'鄒靖','Têng Mou':'鄧茂','Ts‘ao T‘êng':'曹騰','Chang Liang':'張梁','Kung Ching':'龔景',
 'Han Chung':'韓忠','Chao Hung':'趙弘','Sun Chung':'孫仲',
 'Sun Ch‘ien':'孫乾','Ts‘ai Mao':'蔡瑁','Shên P‘ei':'審配','Chang Hsiu':'張繡','Ting Fêng':'丁奉','Li Tien':'李典',
 'Hsü Shêng':'徐盛','Têng Chih':'鄧芝','Hua Hsin':'華歆','Yang Hsiu':'楊修','K‘ung Jung':'孔融','Yüan Shang':'袁尚',
 'Hsiahou Pa':'夏侯霸','Mi Hêng':'禰衡','Kao Shun':'高順','Yang Fêng':'楊奉','Chang Jên':'張任','Chou T‘ai':'周泰',
 'Ch‘êng Yü':'程昱','T‘aishih Tzŭ':'太史慈','Kuo T‘u':'郭圖','K‘an Tsê':'闞澤','Kao Ting':'高定','T‘ien Fêng':'田豐',
 'Sun Huan':'孫桓','Chu Shou':'沮授','Sung Hsien':'宋憲','Wei Hsü':'魏續','Kan Fu-jên':'甘夫人','Mi Fu-jên':'糜夫人',
 'Chang Pao':'張苞','Ts‘ao Chih':'曹植','Hsü Yüan-chih':'徐庶','Yang Tê-tsu':'楊修','Ts‘ui Chou-p‘ing':'崔鈞',
 'Shih Kuang-yuan':'石廣元','Mêng Kung-wei':'孟建',
 'Ch‘ên Yüan-lung':'陳登','Ch‘ên Têng':'陳登','Wang Tzŭ-fu':'王子服','Tung Ch‘êng':'董承','P‘ei Yüan-shao':'裴元紹',
 'Ho Chin':'何進','Ting Yüan':'丁原','Lü Po-shê':'呂伯奢','Ts‘ao Sung':'曹嵩','Ho Miao':'何苗',
 'Yüan Pên-ch‘u':'袁紹','Sun Po-fu':'孫策','Ch‘ên Kung-t‘ai':'陳宮','Tung Chung-ying':'董卓','Kungsun Po-kuei':'公孫瓚',
 'Liu Pei':'劉備','Kuan Yü':'關羽','Chang Fei':'張飛','Ts‘ao Ts‘ao':'曹操','Chao Yün':'趙雲','Chuko Liang':'諸葛亮','K‘ung-ming':'諸葛亮',
 'Sun Ch‘üan':'孫權','Lü Pu':'呂布','Chou Yü':'周瑜','Chiang Wei':'姜維','Wei Yen':'魏延','Yüan Shao':'袁紹','Lu Su':'魯肅','Tung Cho':'董卓','Chang Ho':'張郃',
 'Têng Ai':'鄧艾','Chang Liao':'張遼','Liu Piao':'劉表','Huang Chung':'黃忠','Hsü Huang':'徐晃','Lu Hsün':'陸遜','Ma Ch‘ao':'馬超','Ts‘ao Chên':'曹眞',
 'Yüan Shu':'袁術','Ma Tai':'馬岱','Lü Mêng':'呂蒙','Liu Chang':'劉璋','Hsiahou Tun':'夏侯惇','Kan Ning':'甘寧','Ts‘ao P‘ei':'曹丕','Yü Chin':'于禁',
 'Kuan Hsing':'關興','Wang P‘ing':'王平','Huang Kai':'黃蓋','Mêng Ta':'孟達','Chung Hui':'鍾會','Kuan P‘ing':'關平','Sun Chien':'孫堅','Chang Chao':'張昭',
 'Chang Lu':'張魯','Mi Chu':'糜竺','P‘ang Tê':'龐德','Chang Sung':'張松','Kuo Huai':'郭淮','Chia Hsü':'賈詡','Hsün Yü':'荀彧','Fa Chêng':'法正','Han Sui':'韓遂',
 'Hsiahou Yüan':'夏侯淵','Wang Yün':'王允','Liu Fêng':'劉封','Ts‘ao Hsiu':'曹休','Ts‘ao Shuang':'曹爽','Liao Hua':'廖化','Hsü Shu':'徐庶','Kungsun Tsan':'公孫瓚',
 'Yüan-tê':'劉備','Kuan Yün-ch‘ang':'關羽','Yün-ch‘ang':'關羽','Chao Tzŭ-lung':'趙雲','Tzŭ-lung':'趙雲','I-tê':'張飛',
 'Hsün Yu':'荀攸','Ts‘ao Jui':'曹叡','Hsin P‘i':'辛毗','Sun Li':'孫禮','Ma Su':'馬謖','P‘ang T‘ung':'龐統','Sun Ts‘ê':'孫策','Ch‘ên Kung':'陳宮','Ssuma I':'司馬懿','Ssu-ma I':'司馬懿'
};
const cities={'Chieht‘ing':'Jieting','Chieht’ing':'Jieting','Hanchung':'Hanzhong','T‘ienshui':'Tianshui','Ch‘êngtu':'Chengdu','Ch‘angan':'Chang’an','Ch‘angpan':'Changban'};
const surnames={'Ssuma':['Sima','사마','司馬','司马','司馬','Sama','Shiba'],'Ssŭma':['Sima','사마','司馬','司马','司馬','Sama','Shiba']};
// The two volumes use different Unicode aspiration marks. Fold only
// the matched tokens, leaving the edition and punctuation intact.
Object.assign(aliases,{
 'Hsü Kung-ming':'徐晃','Kuan Lu':'管輅','Wang Lang':'王朗','Ma Tsun':'馬遵','Kao Hsiang':'高翔','Yin Shang':'尹賞','Hsiahou Mou':'夏侯楙','Ts‘ao Tsun':'曹遵',
 'Li Ts‘ui':'李傕','Kuo Ssŭ':'郭汜','Li Ju':'李儒','Li Su':'李肅','Wang K‘uang':'王匡','Han Fu':'韓馥',
 'Hu Chên':'胡軫','Chao Ts‘ên':'趙岑','Pao Hsin':'鮑信','Pao Chung':'鮑忠','Ch‘êng P‘u':'程普',
 'Han Tang':'韓當','Tsu Mou':'祖茂','P‘an Fêng':'潘鳳','Yü Shê':'俞涉','Mu Shun':'穆順','Wu An-kuo':'武安國',
 'K‘ung Yung':'孔融','T‘ao Ch‘ien':'陶謙','Ma T‘êng':'馬騰','Chiao Mao':'喬瑁','Yüan Wei':'袁隗','Yüan I':'袁遺',
 'Sun Wên-t‘ai':'孫堅','Ts‘ao Tzŭ-hsiao':'曹仁','Yüan Kung-lu':'袁術',
 'Kungssun Tsan':'公孫瓚','Chuko Chin':'諸葛瑾','Chuko Tan':'諸葛誕','Chang Chio':'張角','Tiao Ch‘an':'貂蟬',
 'Yen Liang':'顏良','Wên Ch‘ou':'文醜','Hua Hsiung':'華雄','Hsü Ch‘u':'許褚','Tien Wei':'典韋','Kuo Chia':'郭嘉',
 'Ts‘ao Jên':'曹仁','Ts‘ao Hung':'曹洪','Ts‘ao Chang':'曹彰','Liu Shan':'劉禪','Liu Ch‘i':'劉琦',
 'T‘ai-shih Tz‘ŭ':'太史慈','T‘aishih Tz‘ŭ':'太史慈','Huang Tsu':'黃祖','Huang K‘uei':'黃奎',
 'Liu Yüan-tê':'劉備','Ts‘ao Mêng-tê':'曹操','Chang I-tê':'張飛','Lü Fêng-hsien':'呂布','Chuko K‘ung-ming':'諸葛亮',
 'Sun Chung-mou':'孫權','Chou Kung-chin':'周瑜','Ssŭma I':'司馬懿','Ssŭma Chao':'司馬昭','Ssŭma Shih':'司馬師',
 'Ssuma Chao':'司馬昭','Ssuma Shih':'司馬師','P‘ang T‘ung':'龐統','Mêng Huo':'孟獲','Ma Liang':'馬良'
});
const styles={'Tzŭ-chien':'曹植','Chung-ta':'司馬懿','Chou-p‘ing':'崔鈞','Kung-wei':'孟建','Tê-tsu':'楊修','Yüan-lung':'陳登','Po-kuei':'公孫瓚','Wên-chü':'孔融','Tzŭ-i':'太史慈','Tzŭ-shih':'王允','Kung-ming':'諸葛亮','Wên-t‘ai':'孫堅','Tzŭ-hsiao':'曹仁','Kung-lu':'袁術','Kung-t‘ai':'陳宮','Chung-ying':'董卓','Yüan-tê':'劉備','Yün-ch‘ang':'關羽','K‘ung-ming':'諸葛亮','Tzŭ-lung':'趙雲','I-tê':'張飛',
 'Mêng-tê':'曹操','Chung-mou':'孫權','Kung-chin':'周瑜','Fêng-hsien':'呂布','Po-fu':'孫策','Pên-ch‘u':'袁紹',
 'Fêng-hsiao':'郭嘉','Yüan-chih':'徐庶','Shih-yüan':'龐統','Wên-yüan':'張遼','Tzŭ-ching':'魯肅'};
const sites={
 'Hsütu':['Xudu','허도','許都','许都','許都','Heodo','Kyoto'],
 'Hsüch‘ang':['Xuchang','허창','許昌','许昌','許昌','Heochang','Kyoshō'],
 'Hsiap‘i':['Xiapi','하비','下邳','下邳','下邳','Habi','Kahi'],
 'Chêng Yüan-chih':['Zheng Yuanzhi','정원지','鄭遠志','郑远志','鄭遠志','Jeong Wonji','Tei Enshi'],
 'Peihai':['Beihai','북해','北海','北海','北海','Bukhae','Hokkai'],
 'Hsiaop‘ei':['Xiaopei','소패','小沛','小沛','小沛','Sopae','Shōhai'],
 'Ch‘ênliu':['Chenliu','진류','陳留','陈留','陳留','Jillyu','Chinryū'],
 'Liang Ch‘ien':['Liang Qian','양건','梁虔','梁虔','梁虔','Yang Geon','Ryō Ken'],
 'Liang Hsü':['Liang Xu','양서','梁緒','梁绪','梁緒','Yang Seo','Ryō Sho'],
 'Chihsien':['Ji County','기현','冀縣','冀县','冀県','Gihyeon','Kiken'],
 'Shangkuei':['Shanggui','상규','上邽','上邽','上邽','Sanggyu','Jōkei'],
 'Wei River':['Wei River','위수','渭水','渭水','渭水','Wisu','Isui'],
 'Tigertrap Pass':['Hulao Pass','호로관','虎牢關','虎牢关','虎牢関','Horogwan','Korōkan'],
 'Ssŭshui Pass':['Sishui Pass','사수관','汜水關','汜水关','汜水関','Sasugwan','Shisuikan'],
 'Loyang':['Luoyang','낙양','洛陽','洛阳','洛陽','Nagyang','Rakuyō'],
 'Chingchou':['Jingzhou','형주','荊州','荆州','荊州','Hyeongju','Keishū'],
 'Hsüchou':['Xuzhou','서주','徐州','徐州','徐州','Seoju','Joshū'],
 'Hsiangyang':['Xiangyang','양양','襄陽','襄阳','襄陽','Yangyang','Jōyō'],
 'Ch‘ishan':['Qishan','기산','祁山','祁山','祁山','Gisan','Kizan'],
 'Ch‘angan':['Chang’an','장안','長安','长安','長安','Jangan','Chōan'],
 'Ch‘êngtu':['Chengdu','성도','成都','成都','成都','Seongdo','Seito'],
 'T‘ushan':['Tushan','토산','土山','土山','土山','Tosan','Dozan'],
 'Paima':['Baima','백마','白馬','白马','白馬','Baengma','Hakuba'],
 'Red Hare':['Red Hare','적토마','赤兔馬','赤兔马','赤兎馬','Jeoktoma','Sekitoba']
};
sites['Ch‘ên-liu']=sites['Ch‘ênliu'];
sites['River Wei']=sites['Wei River'];
sites['The Hare']=sites['Red Hare'];
// Additional printed spellings in the translation, keyed to distinct cast
// entries. Keep chapter-specific homonyms out of the general aliases.
const later={
 'Chuko Chan':'諸葛瞻','Wei Kuan':'衛瓘','Sun Hao':'孫皓','Sun Hsiu':'孫休','Sun Ch‘ên':'孫綝',
 'Ssu-ma Yen':'司馬炎','Ssŭma Yen':'司馬炎','Ssuma Yen':'司馬炎','Huang Hao':'黃皓','Tu Yü':'杜預',
 'Wang Chün':'王濬','Wang Hun':'王渾','Chia Ch‘ung':'賈充','Yang Hu':'羊祜','Lu K‘ang':'陸抗',
 'Ts‘ao Huan':'曹奐','King Mao':'曹髦','King Jui':'曹叡','Ch‘iu Chien':'丘建','Hu Lieh':'胡烈',
 'Têng Chung':'鄧忠','Tung Chüeh':'董厥','Wang Su':'王肅','Chang Hua':'張華','Hu Fên':'胡奮',
 'Chang T‘i':'張悌','Yu Ch‘uan':'于詮','Sun Hsün':'孫峻','Wên Yang':'文鴦','Ch‘iao Chou':'譙周',
 'Ch‘in Lang':'秦朗','Ts‘ui Liang':'崔諒','Yung K‘ai':'雍闓','Hao Chao':'郝昭','Fu Ch‘ien':'傅僉'
};
const additions={
 'Liu P‘ei':'劉備','Kuan Yu':'關羽','Ts‘ao A-man':'曹操','Tso Tz‘u':'左慈','Ma T‘eng':'馬騰',
 'Chao Yun':'趙雲','Sun Ch‘uan':'孫權','Ts‘ao Pei':'曹丕','Ts‘ao Chěn':'曹眞','Menghuo':'孟獲',
 'Emperor Hsien':'劉協','Hua T‘o':'華佗','Chou Fang':'周魴','Kungsun Yüan':'公孫淵',
 'Wang Shuang':'王雙','Yen Yen':'嚴顏','Lady Sun':'孫夫人','Lady Kan':'甘夫人','Lady Ts‘ai':'蔡夫人',
 'Lady Mi':'糜夫人','O-Tou':'劉禪','Liu Ch‘an':'劉禪','Lü Fan':'呂範','Hsü Yu':'許攸','Mi Fang':'糜芳',
 'Chien Yung':'簡雍','Chiang Kan':'蔣幹','Ch‘ên T‘ai':'陳泰','Chi Ling':'紀靈','Yüan T‘an':'袁譚',
 'Liu Ts‘ung':'劉琮','Yang Sung':'楊松','Wên P‘ing':'文聘','Yü Chi':'于吉','Ling T‘ung':'凌統',
 'Hsiahou Shang':'夏侯尚','Yo Chin':'樂進','Yüeh Chin':'樂進','Chou Ts‘ang':'周倉','Chiang Wan':'蔣琬',
 'Chu Jan':'朱然','Wên Ch‘in':'文欽','Huang Ch‘üan':'黃權','Man Ch‘ung':'滿寵','Ku Yung':'顧雍',
 'Kao Lan':'高覽','Kao Kan':'高幹','Liu Yeh':'劉曄','Ch‘ê Chou':'車胄','Yü Fan':'虞翻','Niu Chin':'牛金',
 'Chao Fan':'趙範','Ts‘ai Yang':'蔡陽','Hsü Chu':'許褚','Hsu Ch‘ü':'許褚','P‘an T‘ung':'龐統'
};
const indexed=new Set(W.castIndex.map(x=>x[1][2]));
for(const [spelling,id] of Object.entries({...additions,...later})){
 if(indexed.has(id)&&!Object.hasOwn(aliases,spelling))aliases[spelling]=id;
}
const keys=['zh','hangul','hanja','hanzi','kanji','ko','ja'];
// The spelling a reader has chosen, from a row in that order.
const form=row=>row&&(row[keys.indexOf(W.lang)]||W.namesake(row[2],row[0])[W.lang]||row[0]);
// Historical terms in the English edition. Use full phrases first so a
// dynasty never replaces the surname in Han Sui or the Wei in Jiang Wei.
const era={
 'Han':['Han','한(漢)','漢','汉','漢','Han','Kan'],
 'Hans':['Han','한(漢)','漢','汉','漢','Han','Kan'],
 'Ts‘in':['Qin','진(秦)','秦','秦','秦','Jin','Shin'],
 'Ch‘u':['Chu','초(楚)','楚','楚','楚','Cho','So'],
 'Chou':['Zhou','주(周)','周','周','周','Ju','Shū'],
 'Kuang-Wu':['Guangwu','광무제','光武帝','光武帝','光武帝','Gwangmuje','Kōbutei'],
 'Chülu':['Julu','거록','鉅鹿','巨鹿','鉅鹿','Georok','Kyoroku'],
 'Yuchow':['Youzhou','유주','幽州','幽州','幽州','Yuju','Yūshū'],
 'Changshan':['Changshan','상산','常山','常山','常山','Sangsan','Jōzan'],
 'Kuangtsung':['Guangzong','광종','廣宗','广宗','広宗','Gwangjong','Kōsō'],
 'Yingch‘uan':['Yingchuan','영천','潁川','颍川','潁川','Yeongcheon','Eisen'],
 'Changshê':['Changshe','장사','長社','长社','長社','Jangsa','Chōsha'],
 'P‘eikuo':['Pei','패국','沛國','沛国','沛国','Paeguk','Haikoku'],
 'Nanyang':['Nanyang','남양','南陽','南阳','南陽','Namyang','Nan’yō'],
 'Junan':['Runan','여남','汝南','汝南','汝南','Yeonam','Jonan'],
 'Han River':['Han River','한수','漢水','汉水','漢水','Hansu','Kansui'],
 'Han Waters':['Han River','한수','漢水','汉水','漢水','Hansu','Kansui']
};
W.historyName=id=>form(({
 chen:['Chen Shou','진수','陳壽','陈寿','陳寿','Jin Su','Chin Ju'],
 luo:['Luo Guanzhong','나관중','羅貫中','罗贯中','羅貫中','Na Gwanjung','Ra Kanchū'],
 records:['Sanguozhi','삼국지','三國志','三国志','三国志','Samgukji','Sangokushi'],
 romance:['Sanguo Yanyi','삼국지연의','三國演義','三国演义','三国志演義','Samgukji Yeonui','Sangokushi Engi'],
 han:era.Han
})[id])||id;
W.historyText=()=>{
 const ko=W.ui==='ko',chen=W.historyName('chen'),luo=W.historyName('luo');
 const author=(label,original)=>label===original?original:label+(ko?'':' ')+'('+original+')';
 const title=(id,original)=>{
   const name=W.historyName(id);
   if(ko)return '《'+name+'》'+(name===original?'':'('+original+')');
   return name===original?original:original+', '+name;
 };
 const records=title('records','三國志'),romance=title('romance','三國演義');
 const [wei,shu,wu]=['Wei','Shu','Wu'].map(id=>W.kingdomName(W.bookForm(id)));
 if(W.cjk()){
   const ja=W.ui==='ja',s=(tw,jp)=>ja?jp:W.ui==='zh-CN'?W.simplify(tw):tw,who=(name,own)=>name===own||!W.mixed&&/[\u3400-\u9fff]/.test(name)?name:name+'（'+own+'）',han=W.historyName('han');
   return [
    s('故事始於三國建立之前。220 年'+han+'朝滅亡後，北方的'+wei+'、西南山地的'+shu+'與東南長江下游的'+wu+'三國爭奪天下。280 年，西晉統一中國。','物語は三つの国が生まれる前から始まります。220年に'+han+'王朝が倒れると、北の'+wei+'、南西の山地の'+shu+'、南東の長江下流域の'+wu+'が天下を争いました。280年、西晋が中国を再び統一します。'),
    s('三世紀末，西晉史家'+who(chen,'陳壽')+'編纂《三國志》，主要以人物傳記記述三國歷史。','3世紀の終わり、西晋の歴史家'+who(chen,'陳寿')+'が『三国志』を編みました。主に人物の伝記によって三国の歴史を記しています。'),
    s('《三國演義》相傳為十四世紀作家'+who(luo,'羅貫中')+'所著，在史實之上融入傳說與想像，桃園結義即是其中名場面。','『三国志演義』は、14世紀の作家'+who(luo,'羅貫中')+'の作と伝えられる小説です。歴史に伝説と想像の場面を織り交ぜています。桃園の誓いもその一つです。')
   ];
 }
 return ko?[
   '이야기는 세 나라가 세워지기 전부터 시작합니다. 220년 '+W.historyName('han')+' 왕조가 무너진 뒤 북쪽의 '+wei+', 서남쪽의 '+shu+', 동남쪽 장강 유역의 '+wu+' 세 나라가 천하를 다퉜습니다. 280년 서진이 중국을 통일했습니다.',
   '3세기 말 서진의 역사가 '+author(chen,'陳壽')+'는 세 나라의 인물과 사건을 전기 중심으로 기록한 역사서 '+records+'를 편찬했습니다.',
   romance+'는 역사에 전설과 상상력을 더한 소설입니다. 전통적으로 14세기 작가 '+author(luo,'羅貫中')+'의 작품으로 전해집니다. 도원결의가 그 대표적인 장면입니다.'
 ]:[
   'The story begins before the kingdoms existed. After the '+W.historyName('han')+' dynasty fell in 220 CE, three powers fought for China. '+wei+' held the north, '+shu+' the mountainous southwest, and '+wu+' the lower Yangtze in the southeast. Western Jin reunited China in 280.',
   'In the late third century, the historian '+author(chen,'陳壽')+' compiled Records of the Three Kingdoms ('+records+'). He told the history of the three states mainly through biographies.',
   'Romance of the Three Kingdoms ('+romance+') is the novel traditionally attributed to the 14th-century writer '+author(luo,'羅貫中')+'. It weaves history together with folklore and imagined scenes, including the oath in the peach garden.'
 ];
};
// These short forms are only safe in their Chapter 1 context.
const firstPeople={Chio:'張角',Pao:'張寶',Liang:'張梁',Tsou:'鄒靖',Fei:'張飛',Yen:'劉焉','Têng':'鄧茂','Chêng':'程遠志',Huangfu:'皇甫嵩',Chu:'朱儁','Ts‘ao':'曹操',Tung:'董卓'};
const firstWords={
 Huan:['Huan','환제','桓帝','桓帝','桓帝','Hwanje','Kantei'],Ling:['Ling','영제','靈帝','灵帝','霊帝','Yeongje','Reitei'],
 'Chien-Ning':['Jianning','건녕','建寧','建宁','建寧','Geonnyeong','Kennei'],
 'Wên-tê Hall':['Wende Hall','온덕전','溫德殿','温德殿','温徳殿','Ondeokjeon','Ontokuden'],
 Chang:['Zhang','장','張','张','張','Jang','Chō'],Changs:['Zhangs','장씨 형제','張氏兄弟','张氏兄弟','張氏兄弟','Jang brothers','Chō brothers'],
 Hsien:['Immortal','신선','仙','仙','仙','Sinseon','Sen'],
 'T‘ien Kung':['Tiangong','천공','天公','天公','天公','Cheongong','Tenkō'],
 'Ti Kung':['Digong','지공','地公','地公','地公','Jigong','Chikō'],
 'Jên Kung':['Rengong','인공','人公','人公','人公','Ingong','Jinkō'],
 Lu:['Lu','노','魯','鲁','魯','No','Ro'],Kung:['Gong','공','恭','恭','恭','Gong','Kyō'],
 Chingling:['Jingling','경릉','竟陵','竟陵','竟陵','Gyeongneung','Kyōryō'],
 'Hsiao-yü':['Xiaowei','교위','校尉','校尉','校尉','Gyowi','Kōi'],
 Cho:['Zhuo','탁','涿','涿','涿','Tak','Taku'],Ching:['Jing','경제','景帝','景帝','景帝','Gyeongje','Keitei'],
 'Liu Hung':['Liu Hong','유홍','劉弘','刘弘','劉弘','Yu Hong','Ryū Kō'],
 Liu:['Liu','유','劉','刘','劉','Yu','Ryū'],Pei:['Bei','비','備','备','備','Bi','Bi'],
 'Chêng Yüan':['Zheng Xuan','정현','鄭玄','郑玄','鄭玄','Jeong Hyeon','Tei Gen'],
 'Shou-ch‘ang':['Shouchang','수장','壽長','寿长','寿長','Sujang','Juchō'],
 Tahsing:['Taihang','태항','太行','太行','太行','Taehang','Taikō'],
 'Chi-tu-yü':['Jiduwei','기도위','騎都尉','骑都尉','騎都尉','Gidowi','Kitoi'],
 Hsiahou:['Xiahou','하후','夏侯','夏侯','夏侯','Hahu','Kakō'],
 Sung:['Song','조숭','曹嵩','曹嵩','曹嵩','Jo Sung','Sō Sū'],
 'A-man':['Aman','아만','阿瞞','阿瞒','阿瞞','Aman','Aman'],
 'Ho Yung':['He Yong','하옹','何顒','何颙','何顒','Ha Ong','Ka Gyō']
};
// Additional names attested in both texts, by chapter. Ambiguous English
// spellings have separate entries for their Chinese identities in each chapter.
const inChapter={
 "Hsü Ch‘ang":{"2":"許昌"},
 "Chang Chün":{"2":"張鈞"},
 "Liu Hui":{"2":"劉恢"},
 "Liu T‘ao":{"2":"劉陶"},
 "Liu Yü":{"2":"劉虞"},
 "Chang Chü":{"2":"張舉"},
 "Tuan Kuei":{"2":"段珪","3":"段珪"},
 "Ch‘ên Lin":{"2":"陳琳","3":"陳琳","22":"陳琳","32":"陳琳","56":"陳琳"},
 "Niu Fu":{"3":"牛輔","9":"牛輔"},
 "Cheng T‘ai":{"3":"鄭泰"},
 "Wu K‘uang":{"3":"吳匡"},
 "Min Kung":{"3":"閔貢"},
 "P‘êng Po":{"3":"彭伯"},
 "Chou Pi":{"4":"周毖","6":"周毖"},
 "Ting Kuan":{"4":"丁管"},
 "Wei Hung":{"5":"衛弘"},
 "Liu Tai":{"5":"劉岱","22":"劉岱","24":"劉岱"},
 "Chang Ch‘ao":{"5":"張超"},
 "Chang Yang":{"5":"張楊","22":"張楊"},
 "Liu Hsieh":{"5":"劉協"},
 "Yang Piao":{"6":"楊彪","13":"楊彪","14":"楊彪","20":"楊彪","22":"楊彪","60":"楊彪"},
 "Ch‘ên Hsiang":{"6":"陳翔"},
 "Fan P‘ang":{"6":"范滂"},
 "K‘ung Yu":{"6":"孔昱"},
 "Fan K‘ang":{"6":"范康"},
 "T‘an Fu":{"6":"檀敷"},
 "Chang Chien":{"6":"張儉"},
 "K‘uai Liang":{"6":"蒯良","7":"蒯良","8":"蒯良","18":"蒯良","23":"蒯良"},
 "Fêng Chi":{"7":"逢紀","22":"逢紀","31":"逢紀","32":"逢紀"},
 "Hsin P‘ing":{"7":"辛評","31":"辛評","32":"辛評","33":"辛評"},
 "Kêng Wu":{"7":"耿武"},
 "Yen Kang":{"7":"嚴綱"},
 "Chang Hu":{"7":"張虎","98":"張虎","100":"張虎","103":"張虎"},
 "Ch‘ên Shêng":{"7":"陳生"},
 "Lü Kung":{"7":"呂公"},
 "Chang Wên":{"8":"張溫","38":"張溫","86":"張溫"},
 "Li Mêng":{"9":"李蒙","10":"李蒙"},
 "Wang Fang":{"9":"王方","10":"王方"},
 "Chang Chi":{"10":"張濟","13":"張濟","16":"張濟"},
 "Fan Ch‘ou":{"10":"樊稠"},
 "Lü Ch‘ien":{"10":"呂虔","18":"呂虔","23":"呂虔","26":"呂虔","32":"呂虔"},
 "Chang K‘ai":{"10":"張闓","11":"張闓"},
 "Ts‘ao Tê":{"10":"曹德"},
 "Ts‘ao Pao":{"10":"曹豹","14":"曹豹","16":"曹豹"},
 "Li Ying":{"11":"李膺"},
 "Kuan Hai":{"11":"管亥"},
 "Tsung Pao":{"11":"宗寶"},
 "T‘ien K‘ai":{"11":"田楷"},
 "Chang Yen":{"11":"張燕","21":"張燕","33":"張燕"},
 "Hsüeh Lan":{"11":"薛蘭"},
 "Li Fêng":{"11":"李封","12":"李封","17":"李豐","94":"李豐","109":"李豐"},
 "Tsang Pa":{"11":"臧霸","18":"臧霸","20":"臧霸","48":"臧霸"},
 "Hou Ch‘êng":{"12":"侯成","19":"侯成"},
 "Yang Mi":{"13":"楊密"},
 "Huangfu Li":{"13":"皇甫酈"},
 "Hu Miao":{"13":"胡邈"},
 "Sung Kuo":{"13":"宋果"},
 "Hu Ts‘ai":{"13":"胡才"},
 "Han Jung":{"13":"韓融"},
 "Han Hsien":{"13":"韓暹","14":"韓暹","17":"韓暹"},
 "Li Hsien":{"14":"李暹"},
 "Li Pieh":{"14":"李別"},
 "Tung Chao":{"14":"董昭","61":"董昭","76":"董昭"},
 "Wang Li":{"14":"王立"},
 "Liu Ai":{"14":"劉艾"},
 "Mao Chieh":{"14":"毛玠","39":"毛玠","46":"毛玠","50":"毛玠"},
 "Hsün Chêng":{"14":"荀正"},
 "Chu Chih":{"15":"朱治","44":"朱治"},
 "Chang Hung":{"15":"張紘","29":"張紘","38":"張紘","53":"張紘","61":"張紘"},
 "Chang Ying":{"15":"張英"},
 "Chiang Ch‘in":{"15":"蔣欽","49":"蔣欽","51":"蔣欽","55":"蔣欽","56":"蔣欽","68":"蔣欽","76":"蔣欽"},
 "Ch‘ên Wu":{"15":"陳武","49":"陳武","55":"陳武","68":"陳武"},
 "Hsüeh Li":{"15":"薛禮"},
 "Yü Mi":{"15":"于糜"},
 "Fan Nêng":{"15":"樊能"},
 "Yen Pai-hu":{"15":"嚴白虎"},
 "Yen Yü":{"15":"嚴輿","115":"閻宇"},
 "Ling Ts‘ao":{"15":"凌操","38":"凌操"},
 "Chou Hsin":{"15":"周昕"},
 "Sun Ching":{"15":"孫靜","29":"孫靜","108":"孫靜"},
 "Tung Hsi":{"15":"董襲","38":"董襲","67":"董襲","68":"董襲","92":"董禧"},
 "Yang Ta-chiang":{"15":"楊大將","16":"楊大將","17":"楊大將"},
 "Han Yin":{"16":"韓胤"},
 "Ch‘ên Kuei":{"16":"陳珪","17":"陳珪","19":"陳珪","21":"陳珪"},
 "Wang Tsê":{"16":"王則"},
 "Yen Hsiang":{"17":"閻象","23":"嚴象"},
 "Chang Hsün":{"17":"張勳"},
 "Chin Shang":{"17":"金尚"},
 "Tien Man":{"17":"典滿"},
 "Wang Hou":{"17":"王垕"},
 "Tuan Wei":{"17":"段煨"},
 "Wu Hsi":{"17":"伍習"},
 "Chang Hsien":{"17":"張先"},
 "Li T‘ung":{"18":"李通","58":"李通"},
 "Ts‘ao Hsing":{"18":"曹性"},
 "Liu An":{"19":"劉安"},
 "Liu Hsiung":{"20":"劉雄"},
 "Chao Yen":{"20":"趙彥","69":"趙顏"},
 "Fu Wan":{"20":"伏完","66":"伏完"},
 "Chu Ling":{"21":"朱靈","58":"朱靈","59":"朱靈"},
 "Lu Chao":{"21":"路昭"},
 "Hsü Ch‘iu":{"21":"徐璆"},
 "Ma Jung":{"22":"馬融"},
 "Chü Shou":{"22":"沮授","30":"沮授","31":"沮授"},
 "Pien Jang":{"22":"邊讓"},
 "Chao Yan":{"22":"趙彥"},
 "Wang Chung":{"22":"王忠"},
 "Han Sung":{"23":"韓嵩","42":"韓嵩"},
 "Chi T‘ai":{"23":"吉太"},
 "Empress Fu":{"24":"伏后"},
 "Liu P‘i":{"26":"劉辟","27":"劉辟","28":"劉辟","31":"劉辟"},
 "Ch‘ên Chên":{"26":"陳震","28":"陳震","29":"陳震","81":"陳震","91":"陳震","98":"陳震"},
 "Tu Yüan":{"27":"杜遠"},
 "Hu Hua":{"27":"胡華"},
 "K‘ung Hsiu":{"27":"孔秀"},
 "Mêng T‘an":{"27":"孟坦"},
 "Pien Hsi":{"27":"卞喜"},
 "Wang Chih":{"27":"王植"},
 "Hu Pan":{"27":"胡班","73":"胡班"},
 "Ch‘in Ch‘i":{"27":"秦琪","28":"秦琪"},
 "Kuo Ch‘ang":{"28":"郭常"},
 "Kuan Ning":{"28":"關寧","66":"管寧"},
 "Kuan Ting":{"28":"關定"},
 "Liu Hsün":{"29":"劉勳","64":"劉循"},
 "Yu Fan":{"29":"虞翻"},
 "Sun K‘uang":{"29":"孫匡"},
 "Hsü Kung":{"29":"許貢"},
 "Lady Wu":{"29":"吳太夫人","38":"吳太夫人","80":"吳氏"},
 "Chêng Pao":{"29":"鄭寶"},
 "Han Mêng":{"30":"韓猛"},
 "Shih Huan":{"30":"史渙","31":"史渙","32":"史渙"},
 "Chao Jui":{"30":"趙叡"},
 "Hsin Ming":{"30":"辛明"},
 "Yüan Hsi":{"31":"袁熙","32":"袁熙"},
 "Wang Chao":{"32":"汪昭"},
 "Wang Hsiu":{"32":"王修","33":"王修"},
 "Ts‘ên Pi":{"32":"岑璧"},
 "Lü K‘uang":{"32":"呂曠","35":"呂曠"},
 "Ch‘êng Yu":{"32":"程昱"},
 "Lü Hsiang":{"32":"呂翔","35":"呂翔"},
 "Ma Yen":{"32":"馬延","50":"馬延"},
 "Fêng Li":{"32":"馮禮"},
 "Li Fu":{"32":"李孚","80":"李伏","94":"李輔","104":"李福","105":"李福","116":"李輔"},
 "Ts‘ui Yen":{"33":"崔琰","39":"崔琰","68":"崔琰"},
 "P‘êng An":{"33":"彭安"},
 "Wuhuan Ch‘u":{"33":"烏桓觸"},
 "Wang Yen":{"33":"王琰"},
 "T‘ien Ch‘ou":{"33":"田疇"},
 "Chang Wu":{"34":"張武"},
 "Ch‘ên Sun":{"34":"陳孫"},
 "Wang Wei":{"34":"王威","41":"王威"},
 "P‘ang Tê-kung":{"35":"龐德公"},
 "Shih Kuang-yüan":{"37":"石廣元"},
 "Huang Ch‘êng-yen":{"37":"黃承彥"},
 "Yen Chün":{"38":"嚴畯","43":"嚴畯"},
 "Hsüeh Tsung":{"38":"薛綜","43":"薛綜"},
 "Ch‘êng Ping":{"38":"程秉","83":"程秉"},
 "Chu Huan":{"38":"朱桓","85":"朱桓","96":"朱桓"},
 "Lu Chi":{"38":"陸績","43":"陸績"},
 "P‘an Chang":{"38":"潘璋","51":"潘璋","55":"潘璋","77":"潘璋","82":"潘璋","83":"潘璋"},
 "Kuei Lan":{"38":"媯覽"},
 "Tai Yüan":{"38":"戴員"},
 "Pien Hung":{"38":"邊洪"},
 "Sun Kao":{"38":"孫高"},
 "Fu Ying":{"38":"傅嬰"},
 "Su Fei":{"38":"蘇飛","39":"蘇飛"},
 "Ch‘ên Chiu":{"38":"陳就"},
 "Têng Lung":{"38":"鄧龍"},
 "Han Hao":{"39":"韓浩","70":"韓浩"},
 "Chih Hsi":{"40":"脂習"},
 "Chang Yün":{"40":"張允","41":"張允","45":"張允"},
 "Li Kuei":{"40":"李珪"},
 "Liu Hsien":{"40":"劉先","52":"劉賢"},
 "Sung Chung":{"40":"宋忠"},
 "Hsiahou En":{"41":"夏侯恩"},
 "Yen Ming":{"41":"晏明"},
 "Chung Chin":{"41":"鍾縉","42":"鍾縉","58":"鍾進"},
 "Chung Shên":{"41":"鍾紳","42":"鍾紳"},
 "Wu Ch‘ên":{"42":"吳臣"},
 "Pu Chih":{"43":"步騭","68":"步騭","73":"步騭"},
 "Liu Fu":{"48":"劉馥"},
 "Chiao Ch‘u":{"48":"焦觸"},
 "Chang Nan":{"48":"張南","82":"張南","83":"張南","84":"張南"},
 "Ts‘ai Chung":{"49":"蔡中"},
 "Ch‘ên Chiao":{"51":"陳矯","78":"陳矯"},
 "Liu Tu":{"52":"劉度"},
 "Hsing Tao-jung":{"52":"邢道榮"},
 "Ch‘ên Ying":{"52":"陳應"},
 "Pao Lung":{"52":"鮑隆"},
 "Chin Hsüan":{"53":"金旋"},
 "Kung Chih":{"53":"鞏志"},
 "Liu P‘an":{"53":"劉磐"},
 "Yang Ling":{"53":"楊齡","92":"楊陵"},
 "Sung Ch‘ien":{"53":"宋謙"},
 "Chia Hua":{"53":"賈華","54":"賈華"},
 "Chung Yao":{"56":"鍾繇"},
 "Wang Ts‘an":{"56":"王粲"},
 "Sun Yü":{"57":"孫瑜"},
 "Ch‘ên Ch‘ün":{"58":"陳群"},
 "Li K‘an":{"59":"李堪"},
 "Yang Ch‘iu":{"59":"楊秋"},
 "Hou Hsüan":{"59":"侯選"},
 "Wei K‘ang":{"59":"韋康","64":"韋康"},
 "Chang Ling":{"59":"張陵"},
 "Chang Hêng":{"59":"張衡"},
 "P‘ang Hsi":{"59":"龐羲"},
 "Wang Lei":{"60":"王累"},
 "Yang Huai":{"61":"楊懷","62":"楊懷"},
 "Kao P‘ei":{"61":"高沛"},
 "Chou Shan":{"61":"周善"},
 "Lu Mêng":{"61":"呂蒙"},
 "Liu Pa":{"62":"劉巴","65":"劉巴"},
 "Chang Su":{"62":"張肅"},
 "Lêng Pao":{"62":"冷苞","63":"冷苞"},
 "Têng Hsien":{"62":"鄧賢","94":"鄧賢"},
 "Wu Lan":{"62":"吳蘭","64":"吳蘭","69":"吳蘭","72":"吳蘭"},
 "P‘êng Yang":{"63":"彭羕","79":"彭羕"},
 "Fei Kuan":{"64":"費觀","65":"費觀"},
 "Li Yen":{"64":"李嚴","65":"李嚴","85":"李嚴","87":"李嚴","91":"李嚴","94":"李嚴","100":"李嚴","101":"李嚴","104":"李嚴"},
 "Chao Ch‘ü":{"64":"趙衢"},
 "Chiang Hsü":{"64":"姜敘"},
 "Chao Ang":{"64":"趙昂"},
 "Chêng Tu":{"65":"鄭度"},
 "Chang Wei":{"65":"張衛","67":"張衛"},
 "Li Hui":{"65":"李恢"},
 "Hsü Ching":{"65":"許靖","73":"許靖","77":"許靖","80":"許靖"},
 "Ping Yüan":{"66":"邴原"},
 "Yang Ang":{"67":"楊昂"},
 "Yang Jên":{"67":"楊任"},
 "Ch‘ang Ch‘i":{"67":"昌奇"},
 "Chu Kuang":{"67":"朱光"},
 "Ku Li":{"67":"谷利"},
 "Ts‘ao Ang":{"68":"曹昂"},
 "Hsü Chih":{"69":"許芝","80":"許芝","109":"徐質"},
 "Kuo En":{"69":"郭恩"},
 "Wang Chi":{"69":"王基","110":"王基","111":"王基","112":"王基"},
 "Wang Pi":{"69":"王必"},
 "Kêng Chi":{"69":"耿紀"},
 "Wei Huang":{"69":"韋晃"},
 "Chi Miao":{"69":"吉邈"},
 "Chi Mu":{"69":"吉穆"},
 "Jên K‘uei":{"69":"任夔"},
 "Hsiahou Tê":{"70":"夏侯德"},
 "Ts‘ai Yen":{"71":"蔡琰"},
 "Ch‘ên Shih":{"71":"陳式","98":"陳式","100":"陳式"},
 "Tu Hsi":{"71":"杜襲"},
 "Wu Chih":{"72":"吳質"},
 "Fei Shih":{"73":"費詩","91":"費詩"},
 "Hsiahou Ts‘un":{"73":"夏侯存"},
 "Wang Fu":{"73":"王甫","76":"王甫","77":"王甫"},
 "P‘an Chün":{"73":"潘濬","75":"潘濬"},
 "Chao Lei":{"73":"趙累","76":"趙累","77":"趙累"},
 "Lu Ch‘ang":{"73":"呂常"},
 "Tung Hêng":{"74":"董衡"},
 "Tung Ch‘ao":{"74":"董超"},
 "Chiang Chi":{"75":"蔣濟","86":"蔣濟","107":"蔣濟"},
 "Lü Chien":{"75":"呂建","76":"呂建"},
 "Sun Chiao":{"75":"孫皎"},
 "Fu Shih-jên":{"76":"傅士仁"},
 "Hsü Shang":{"76":"徐商"},
 "Ma Chung":{"77":"馬忠","83":"馬忠","87":"馬忠","88":"馬忠","89":"馬忠","90":"馬忠","98":"馬忠","100":"馬忠","101":"馬忠"},
 "Liu Mao":{"77":"劉瑁"},
 "Ts‘ao Hsiung":{"78":"曹熊"},
 "Chia K‘uei":{"79":"賈逵","96":"賈逵"},
 "Shên Tan":{"79":"申耽","95":"申耽"},
 "Tsu Pi":{"80":"祖弼"},
 "Chang Yin":{"80":"張音"},
 "Chia Hsu":{"80":"賈詡"},
 "Liu Pao":{"80":"劉豹"},
 "Ch‘in Mi":{"81":"秦宓"},
 "Fan Chiang":{"81":"范疆","83":"范疆"},
 "Chang Ta":{"81":"張達","83":"張達"},
 "Chang Shao":{"81":"張紹"},
 "Wu Pan":{"81":"吳班","82":"吳班","83":"吳班","84":"吳班","98":"吳班","100":"吳班","102":"吳班"},
 "Chao Tsŭ":{"82":"趙咨"},
 "Hsing Chên":{"82":"邢貞"},
 "Liu Ning":{"82":"劉寧","84":"劉寧"},
 "T‘an Hsiung":{"82":"譚雄"},
 "Fêng Hsi":{"82":"馮習","83":"馮習","84":"馮習"},
 "Ts‘ui Yü":{"82":"崔禹"},
 "Shih Chi":{"83":"史蹟"},
 "Hsia Hsün":{"83":"夏恂"},
 "Chou P‘ing":{"83":"周平"},
 "Lu Chün":{"83":"陸駿"},
 "Lu Yü":{"83":"陸紆"},
 "Lu Hsun":{"83":"陸遜"},
 "Fu T‘ung":{"84":"傅彤"},
 "Ch‘ang Tiao":{"85":"常雕"},
 "Tu Ch‘iung":{"85":"杜瓊","91":"杜瓊"},
 "Tung Yün":{"85":"董允","91":"董允","105":"董允","115":"董允"},
 "Sun Shao":{"86":"孫韶"},
 "Wang K‘ang":{"87":"王伉","91":"王伉"},
 "Lü K‘ai":{"87":"呂凱","89":"呂凱","91":"呂凱"},
 "Wang Lien":{"87":"王連"},
 "Fan Chien":{"87":"樊建","99":"樊建","102":"樊建","111":"樊建"},
 "Chu Pao":{"87":"朱褒"},
 "Lu K‘ai":{"88":"呂凱","90":"呂凱","120":"陸凱"},
 "Lady Chên":{"91":"甄夫人"},
 "Chang T‘ao":{"91":"張韜"},
 "Hsiang Ch‘ung":{"91":"向寵"},
 "Tung Yun":{"91":"董允"},
 "Tu Wei":{"91":"杜微"},
 "Yang Hung":{"91":"楊洪"},
 "Mêng Kuang":{"91":"孟光"},
 "Lai Min":{"91":"來敏"},
 "Yin Mo":{"91":"尹默"},
 "Li Chuan":{"91":"李譔"},
 "Han Tê":{"92":"韓德"},
 "Han Ch‘i":{"92":"韓琪"},
 "Han Ch‘iung":{"92":"韓瓊"},
 "Han Yao":{"92":"韓瑤"},
 "Ch‘êng Wu":{"92":"程武"},
 "Hsüeh Tsê":{"92":"薛則"},
 "P‘an Sui":{"92":"潘遂"},
 "Han Chên":{"94":"韓禎"},
 "Wan Chêng":{"95":"萬政"},
 "Ch‘üan Ts‘ung":{"96":"全琮"},
 "Chang P‘u":{"96":"張普"},
 "Hsüeh Ch‘iao":{"96":"薛喬"},
 "Ma Yü":{"97":"馬玉"},
 "Yen Chih":{"97":"閻芝"},
 "Ting Li":{"97":"丁立"},
 "Pai Shou":{"97":"白壽"},
 "Têng T‘ung":{"97":"鄧銅"},
 "Kung Ch‘i":{"97":"龔起"},
 "Fei Yao":{"97":"費耀"},
 "Han Chi":{"98":"韓暨"},
 "Sun Têng":{"98":"孫登"},
 "Tai Ling":{"99":"戴陵"},
 "Yang Chi":{"99":"楊暨"},
 "Ch‘in Liang":{"100":"秦良"},
 "Wei P‘ing":{"101":"魏平"},
 "Chêng Wên":{"102":"鄭文"},
 "Hu Chung":{"102":"胡忠"},
 "Ts‘ên Wei":{"102":"岑威"},
 "Liu Shao":{"103":"劉劭"},
 "T‘ien Yu":{"103":"田豫"},
 "Chang Ch‘iu":{"103":"張球"},
 "Hsiahou Hui":{"103":"夏侯惠","104":"夏侯惠"},
 "Liao Li":{"104":"廖立"},
 "Chao Chih":{"104":"趙直"},
 "Tsung Yu":{"105":"宗預"},
 "Tsung Yü":{"105":"宗預"},
 "Ma Chün":{"105":"馬鈞"},
 "Tung Hsün":{"105":"董尋"},
 "Lady Kuo":{"105":"郭夫人"},
 "Chia Fan":{"106":"賈範"},
 "Lun Chih":{"106":"倫直"},
 "Pei Yen":{"106":"卑衍"},
 "Hu Tsun":{"106":"胡遵","108":"胡遵","110":"胡遵","112":"胡遵"},
 "Liu Fang":{"106":"劉放"},
 "Ts‘ao Fang":{"106":"曹芳","107":"曹芳","109":"曹芳","114":"曹芳"},
 "Ts‘ao Yü":{"106":"曹宇"},
 "Huan Fan":{"106":"桓範","107":"桓範"},
 "Têng Yang":{"106":"鄧颺"},
 "Ts‘ao Hsi":{"106":"曹羲","107":"曹羲"},
 "Li Shêng":{"106":"李勝"},
 "Kao Jou":{"107":"高柔"},
 "P‘an Chü":{"107":"潘舉"},
 "Hsin Ch‘ang":{"107":"辛敞"},
 "Hsü Yün":{"107":"許允"},
 "Yin Ta-mu":{"107":"尹大目","110":"尹大目"},
 "Chang Tang":{"107":"張當"},
 "Yang Tsung":{"107":"楊綜"},
 "Chü An":{"107":"句安","108":"句安"},
 "Li Hsin":{"107":"李歆"},
 "Lady Hsü":{"108":"徐夫人"},
 "Lady Wang":{"108":"王夫人"},
 "Lü Tai":{"108":"呂岱"},
 "Fu Ku":{"108":"傅嘏","110":"傅嘏"},
 "Huan Chia":{"108":"桓嘉"},
 "Han Tsung":{"108":"韓綜"},
 "Liu Lüeh":{"108":"劉略"},
 "Chiang Yen":{"108":"蔣延"},
 "Yü Sung":{"108":"虞松"},
 "Ts‘ai Lin":{"108":"蔡林"},
 "T‘eng Yin":{"108":"滕胤"},
 "Wang T‘ao":{"109":"王韜"},
 "Ts‘ao Chü":{"109":"曹據"},
 "Ts‘ao Mao":{"109":"曹髦","110":"曹髦","111":"曹髦","114":"曹髦"},
 "Wang Ching":{"110":"王經","114":"王經"},
 "Pao Su":{"111":"鮑素"},
 "Shih Tsuan":{"111":"師纂","113":"師纂","117":"師纂","118":"師纂"},
 "Wu Kang":{"111":"吳綱"},
 "Shih Pao":{"111":"石苞"},
 "Ch‘êng Ts‘ui":{"112":"成倅"},
 "Ch‘ên Chün":{"112":"陳俊"},
 "Yü Ch‘üan":{"112":"于詮"},
 "Ch‘üan Tuan":{"112":"全端"},
 "Chiang Shu":{"112":"蔣舒","113":"蔣舒","115":"蔣舒","116":"蔣舒"},
 "Wang Chên":{"112":"王真"},
 "Li P‘êng":{"112":"李鵬"},
 "Ch‘üan Chi":{"113":"全紀"},
 "Liu Ch‘eng":{"113":"劉丞"},
 "Ch‘üan Shang":{"113":"全尚"},
 "Liu Ch‘êng":{"113":"劉丞"},
 "Têng Ch‘êng":{"113":"鄧程"},
 "Mêng Tsung":{"113":"孟宗"},
 "Wei Miao":{"113":"魏邈"},
 "Shih Shuo":{"113":"施朔"},
 "Chang Pu":{"113":"張布","120":"張布"},
 "Wang Han":{"113":"王含","115":"王含","116":"王含"},
 "Chiang Pin":{"113":"蔣斌","115":"蔣斌","116":"蔣斌"},
 "Hu Chi":{"113":"胡濟","115":"胡濟"},
 "Chêng Lun":{"113":"鄭倫"},
 "Tang Chün":{"113":"黨均","114":"黨均"},
 "Chiao Po":{"114":"焦伯"},
 "Ch‘êng Chi":{"114":"成濟"},
 "Wang Kuan":{"114":"王瓘"},
 "Hsün Hsü":{"115":"荀勗"},
 "Têng Tun":{"115":"鄧敦"},
 "Shao T‘i":{"115":"邵悌","116":"邵悌"},
 "Wang Hsiang":{"116":"王祥","119":"王祥"},
 "Hsün K‘ai":{"116":"荀愷"},
 "Wang Ch‘i":{"116":"王頎","117":"王頎"},
 "Ch‘ien Hung":{"116":"牽弘","117":"牽弘"},
 "Yang Hsin":{"116":"楊欣"},
 "T‘ien Hsü":{"117":"田續","119":"田續"},
 "Ch‘iu Pên":{"117":"丘本"},
 "Li Hu":{"118":"李虎"},
 "Chiang Hsien":{"118":"蔣顯"},
 "Hu Yüan":{"119":"胡淵"},
 "Shan T‘ao":{"119":"山濤"},
 "P‘ei Hsiu":{"119":"裴秀"},
 "Chang Chieh":{"119":"張節"},
 "Wan Yü":{"120":"萬彧"},
 "Shang Kuang":{"120":"尚廣"},
 "Sun Chi":{"120":"孫冀"},
 "Wu Yen":{"120":"伍延"},
 "Sun Hsin":{"120":"孫歆"},
 "Ts‘ên Hun":{"120":"岑昏"},
 "Chou Chih":{"120":"周旨"},
 "Lu Ching":{"120":"陸景"},
 "T‘ao Chün":{"120":"陶濬"},
 "Chang Hsiang":{"120":"張象"},
 "Wan Yu":{"120":"萬彧"},
 "Wang Jung":{"120":"王戎"}
};
const readings=Object.keys({...inChapter,...aliases,...cities,...surnames,...styles,...sites,...era,Wei:1,Shu:1,Wu:1});
const opening=[...new Set([...readings,...Object.keys(firstPeople),...Object.keys(firstWords)])];
const fold=x=>x.toLowerCase().replace(/[ʻʼ’']/gu,'‘');
const folded=new Map(opening.map(x=>[fold(x),x]));
function matcher(list){return new RegExp('(?<![\\p{L}-])('+list.sort((a,b)=>b.length-a.length).join('|').replace(/‘/g,"[‘ʻʼ’']")+")(?![\\p{L}-]|[‘ʻʼ][a-z])",'giu');}
const pattern=matcher(readings),openingPattern=matcher(opening);
const byName=new Map(W.castIndex.map(q=>[q[1][2],q]));
// Keep the identity from the source text. Two people can have identical
// romanizations, and a courtesy name can refer to different people.
const nativeNames=new Map();
for(const [,forms] of W.castIndex)nativeNames.set(forms[2],forms[2]);
for(const [,forms,courtesy] of W.castIndex){
 if(courtesy[2]&&!nativeNames.has(courtesy[2]))nativeNames.set(courtesy[2],forms[2]);
}
const chinesePattern=new RegExp([...nativeNames.keys()].filter(x=>/^[\p{Script=Han}]{2,}$/u.test(x)).sort((a,b)=>b.length-a.length).join('|'),'gu');
function nameButton(key,text){
 const b=document.createElement('button');
 b.type='button';b.dataset.character=key;b.className='bookPerson';
 b.setAttribute('aria-haspopup','dialog');b.textContent=text;return b;
}
W.linkCharacters=root=>{
 for(const el of root.querySelectorAll('.person')){
   const key=W.bookForm(el.textContent)?.hanja;
   if(byName.has(key))el.replaceWith(nameButton(key,el.textContent));
 }
};
// Spell a romanized name the way an English voice must read it to say each sound as written:
// Jang Bi → Jahng Bee, Gwan U → Gwahn Oo, Sō Sō → Soh Soh, Chō Hi → Choh Hee.
{
 const each=(text,say)=>text.replace(/[\p{L}\p{M}]+/gu,word=>say(word.normalize('NFC').toLowerCase()).replace(/^./,c=>c.toUpperCase()));
 const korean={yeo:'yuh',yae:'yeh',wae:'weh',eo:'uh',eu:'uh',ae:'eh',oe:'weh',ya:'yah',yo:'yoh',yu:'yoo',ye:'yeh',wa:'wah',wo:'wuh',wi:'wee',we:'weh',ui:'ee',a:'ah',e:'eh',i:'ee',o:'oh',u:'oo'};
 const japanese={a:'ah',i:'ee',u:'oo',e:'eh',o:'oh','ā':'ah','ī':'ee','ū':'oo','ē':'eh','ō':'oh'};
 // Vowels that meet are kept apart with a hyphen (Miin → Mee-een), and the Japanese pairs ai and ei are
 // given the English spellings that sound the same (Tai → Tigh, Rei → Ray).
 const group=(word,pattern,table)=>word.replace(new RegExp('(?:'+pattern+')+','g'),run=>run.match(new RegExp(pattern,'g')).map(v=>table[v]).join('-'));
 W.spokenName={
  ko:text=>each(text,w=>group(w.replace(/ss/g,'s').replace(/tt/g,'t').replace(/kk/g,'k').replace(/pp/g,'p').replace(/jj/g,'j'),'yeo|yae|wae|eo|eu|ae|oe|ya|yo|yu|ye|wa|wo|wi|we|ui|[aeiou]',korean)),
  ja:text=>each(text.replace(/['’]/g,''),w=>group(w,'ai|ei|[aiueoāīūēō]',{...japanese,ai:'igh',ei:'ay'}).replace(/^igh/,'eye'))
 };
}
function adapter(chapter,edition,script=W.lang,speech=false){
 const seen=new Set(),index=keys.indexOf(script),at=row=>row[index]||W.namesake(row[2],row[0])[script]||row[0];
 const chinese=edition==='zh',adapt=edition==='adapt';
 function identify(raw,text,pos){
   if(chinese)return [nativeNames.get(raw),raw];
   const x=folded.get(fold(raw));
   if(inChapter[x]){
     const id=inChapter[x][chapter],entry=byName.get(id);
     return entry?[id,adapt?entry[1][index]:raw]:[null,raw];
   }
   if(later[x]&&chapter<80)return [null,raw];
   if(x==='The Hare'&&!raw.endsWith('Hare'))return [null,raw];
   const style=x==='Kung-ming'&&chapter===13?'徐晃':x==='Kung-ming'&&chapter===69?'管輅':styles[x];
   const key=x==='Chang Pao'&&chapter<=2?'張寶':x==='Han Fu'&&chapter===27?'韓福':
     x==='Liu Yen'?[25,27].includes(chapter)?'劉延':chapter>=91&&chapter<120?'劉琰':'劉焉':x==='Chêng Yüan-chih'&&chapter===1?'程遠志':style||aliases[x];
   if(!adapt)return [key,raw];
   if(era[x]){
     const following=text.slice(pos+raw.length),prior=text.slice(0,pos);
     if(chapter!==1&&['Han','Chou','Ch‘u','Ts‘in'].includes(x)){
       if(x==='Chou'&&!/\b(?:of|under|ancient|early|later|Eastern|Western)\s+$/.test(prior)&&!/^\s+(?:Dynasty|dynasty|kings?)\b/.test(following))return [null,raw];
       if(/^\s+[A-ZÀ-Ž]/.test(following)&&!/^\s+(?:Dynasty|House|Empire|Emperor|Court|State|Kingdom|Throne|Ruler|Palace|Princes?)\b/i.test(following))return [null,raw];
     }
     return [null,at(era[x])];
   }
   if(chapter===1){
     const alt=x==='Chang'&&!/^ family/.test(text.slice(pos+raw.length))?(/slay $/.test(text.slice(0,pos))?'張飛':'張角'):
       x==='Pei'&&/^ as a lad/.test(text.slice(pos+raw.length))?'劉備':firstPeople[x];
     if(alt&&byName.has(alt))return [alt,at(byName.get(alt)[1])];
     if(firstWords[x])return [null,at(firstWords[x])];
   }
   const row=byName.get(key);
   if(row&&x==='Liu Yüan-tê'&&row[2].length){
     seen.add(key);return [key,at(row[2])];
   }
   if(row&&style&&row[2].length){
     const first=!seen.has(key);seen.add(key);
     return [key,at(row[2])+(first?' ('+at(row[1])+')':'')];
   }
   if(row)return [key,at(row[1])];
   if(['Shu','Wei','Wu'].includes(x))return [null,speech?W.bookForm(x)[script]:W.kingdomName(W.bookForm(x))];
   if(sites[x]||surnames[x])return [null,at(sites[x]||surnames[x])||raw];
   if(cities[x])return [null,W.bookForm(cities[x])?.[script]||cities[x]];
   return [null,W.bookForm(key)?.[script]||raw];
 }
 return (el,text)=>{
   let start=0,spoken='';
   for(const m of text.matchAll(chinese?chinesePattern:adapt&&chapter===1?openingPattern:pattern)){
     // An unmatched Wei or Wu before another name can be a surname.
     // Only translate isolated kingdom names and explicit kingdom phrases.
     const bare=folded.get(fold(m[0]));
     const surname=adapt&&['Wei','Wu','Shu'].includes(bare)&&
       /^(?:\s+[A-ZÀ-Ž]|[-‘’])/.test(text.slice(m.index+m[0].length))&&
       !/\b(?:of|to|from|against|into|in)\s+$/i.test(text.slice(0,m.index));
     const [key,value]=surname?[null,m[0]]:identify(m[0],text,m.index);
     if(speech)spoken+=text.slice(start,m.index)+(speech==='mark'?'\u0001'+value+'\u0002':value);
     else el.append(text.slice(start,m.index),byName.has(key)?nameButton(key,value):value);
     start=m.index+m[0].length;
   }
   if(speech)return spoken+text.slice(start);
   el.append(text.slice(start));
 };
}
// Use the same scene as Story mode where the chapter is illustrated. Keep
// landscape plates for chapters without a specific painting.
const synopsis=(`劉備, 關羽 and 張飛 swear brotherhood in a peach garden.|They raise volunteers to fight the Yellow Turbans.|Their rescue of 董卓 ends in an insult.
張飛 punishes a corrupt inspector.|何進 plots against the powerful court eunuchs.
董卓 faces opposition from 丁原 at court.|A fine horse helps 李肅 persuade 呂布 to change sides.
董卓 removes the young emperor and installs his brother.|曹操 takes a jeweled blade into a dangerous meeting.
An appeal from 曹操 brings the regional lords together.|Three sworn brothers challenge 呂布 at the pass.
董卓 orders the capital burned and moves the court west.|孫堅 hides an imperial seal found in a ruined well.
袁紹 and 公孫瓚 clash over the north.|孫堅 crosses the river to attack 劉表.
王允 uses a marriage promise to divide two powerful men.|呂布 meets 貂蟬 in the pavilion and provokes 董卓.
呂布 helps 王允 overthrow 董卓.|李傕 follows advice to attack the capital.
馬騰 raises troops to defend the court.|曹操 launches a campaign to avenge his father.
劉備 rides to the aid of 孔融.|呂布 catches 曹操 in a dangerous trap.
陶謙 repeatedly offers his province to 劉備.|曹操 fights 呂布 for control of his home territory.
李傕 and 郭汜 turn on one another.|楊奉 and 董承 help the emperor escape.
曹操 moves the imperial court to a new capital.|呂布 takes advantage of an unguarded city at night.
太史慈 meets 孫策 in single combat.|孫策 presses his campaign south of the river.
A remarkable archery shot by 呂布 averts a battle.|A surprise attack forces 曹操 to flee.
袁術 sends seven armies against 呂布.|曹操 joins forces with rivals who share an enemy.
賈詡 predicts when pursuit will work and when it will fail.|夏侯惇 keeps fighting after losing an eye.
曹操 closes in on the last stronghold of 呂布.|Betrayal by his men leaves 呂布 at the mercy of his enemies.
曹操 takes the place of honor at an imperial hunt.|The emperor sends 董承 a secret command hidden in a belt.
Over warm wine, 曹操 asks 劉備 to name the heroes of the age.|關羽 tricks a city commander into opening the gates.
袁紹 and 曹操 prepare their armies for war.|關羽 and 張飛 turn an ambush against its makers.
禰衡 insults the powerful men assembled at a banquet.|A physician tries to poison 曹操 and pays with his life.
曹操 takes revenge on the palace conspirators.|Defeated and separated from his brothers, 劉備 seeks help from 袁紹.
關羽 agrees to serve under three conditions.|He rides to relieve a siege and faces 顏良.
袁紹 loses another leading general.|關羽 leaves the gifts of 曹操 behind to find his brother.
關羽 escorts the family of 劉備 across hostile territory.|Five guarded passes stand between him and a reunion.
張飛 doubts the loyalty of 關羽 until he sees him fight.|The scattered companions reunite at an old city.
孫策 orders the death of a popular mystic.|His younger brother 孫權 inherits the lands east of the river.
The armies of 曹操 and 袁紹 face a supply crisis.|A night raid burns the grain that could have saved 袁紹.
曹操 defeats the remnants of the northern army.|劉備 seeks shelter with 劉表.
The sons of 袁紹 fight over their inheritance.|A plan to divert a river threatens a besieged city.
曹丕 meets his future wife amid the fall of a city.|A final plan left by 郭嘉 settles the northeast.
A private conversation is overheard from behind a screen.|劉備 escapes a banquet plot by leaping a stream on horseback.
A reclusive scholar tells 劉備 where to look for talent.|A mysterious adviser joins the struggling leader.
A stratagem wins a fortified city for 劉備.|Before leaving, 徐庶 recommends 諸葛亮.
A scholar confirms the reputation of the Sleeping Dragon.|劉備 keeps visiting a thatched cottage in search of 諸葛亮.
諸葛亮 outlines a future in which three powers share China.|The family of 孫權 seeks revenge along the river.
A young heir asks 諸葛亮 how to survive a succession dispute.|Fire and an ambush test the new strategist’s first command.
A divided household prepares to surrender its province.|諸葛亮 lays a fiery trap in an abandoned town.
劉備 slows his retreat to protect fleeing civilians.|趙雲 rides back through the enemy to rescue the infant heir.
張飛 stands alone at a bridge and challenges the pursuing army.|劉備 escapes toward a river crossing.
諸葛亮 debates the scholars who favor surrender.|魯肅 argues that the south must resist.
諸葛亮 provokes 周瑜 into speaking his mind.|孫權 commits to war against 曹操.
A naval defeat exposes the weakness of the northern fleet.|A visitor to 周瑜 carries home a forged letter.
諸葛亮 uses straw boats and fog to collect enemy arrows.|黃蓋 accepts a public beating to make a deception convincing.
A secret letter offers a false surrender.|龐統 persuades the northerners to chain their ships together.
曹操 recites a poem at a riverside feast.|The northern soldiers practice fighting from linked warships.
諸葛亮 calls for the wind the allies need.|周瑜 launches a fire attack against the chained fleet.
諸葛亮 predicts the route of the fleeing army.|關羽 must choose between military orders and an old debt to 曹操.
曹仁 defends his position against the southern army.|諸葛亮 takes advantage of a victory won by 周瑜.
魯肅 tries to reclaim disputed land.|趙雲 wins a city and refuses a tempting marriage.
關羽 spares the veteran 黃忠 after a duel.|孫權 faces 張遼 on another front.
A marriage scheme draws 劉備 into enemy territory.|The bride’s mother meets the groom and gives her blessing.
The new bride helps 劉備 return home.|周瑜 finds his own pursuit anticipated by 諸葛亮.
曹操 hosts a grand feast and an archery contest.|A final failed scheme breaks the health of 周瑜.
諸葛亮 crosses the river to mourn a rival.|龐統 reveals his ability by settling a backlog of cases in a day.
馬超 raises an army to avenge his family.|曹操 discards his robe and cuts his beard to escape recognition.
許褚 challenges 馬超 in a fierce duel.|A cleverly altered letter drives a wedge between 馬超 and 韓遂.
A visiting envoy tests the learning of the northern court.|龐統 urges 劉備 to seize a western base.
趙雲 intercepts a boat carrying the young heir away.|A letter from 孫權 persuades 曹操 to withdraw.
劉備 takes a mountain gateway on his western advance.|黃忠 and 魏延 compete to lead the next attack.
An ambush costs 劉備 his adviser 龐統.|張飛 turns a captured veteran into an ally.
諸葛亮 sets a trap for 張任.|Local resistance forces 馬超 to seek a new home.
馬超 and 張飛 duel at a mountain pass.|劉備 takes control of the western province.
關羽 attends a dangerous banquet armed with a single blade.|A plot within the palace costs the empress her life.
曹操 secures the approaches to the west.|張遼 checks a much larger army at a river crossing.
甘寧 leads a hundred riders in a night raid.|A wandering mystic unsettles 曹操 with a series of tricks.
A diviner predicts trouble at court.|Five loyalists risk their lives trying to restore imperial power.
張飛 tricks the guards of a narrow pass.|黃忠 wins a mountain position by outthinking its defenders.
黃忠 lets the enemy wear itself out before attacking.|趙雲 holds a river camp against superior numbers.
諸葛亮 presses the advantage in the mountains.|曹操 orders a retreat after a cryptic password spreads through camp.
劉備 takes a royal title and appoints his generals.|關羽 begins a major offensive in the east.
龐德 brings a coffin to show his resolve.|關羽 uses floodwater to overwhelm seven armies.
關羽 undergoes surgery while playing a board game.|呂蒙 disguises soldiers as merchants to cross the river.
徐晃 breaks through to relieve a siege.|Cut off from home, 關羽 retreats to a small walled town.
The spirit of 關羽 appears on a mountain.|An ominous encounter haunts 曹操 at the capital.
A physician proposes a dangerous cure for 曹操.|The dying ruler gives instructions for the succession.
曹植 must compose a poem in seven steps to save his life.|劉封 answers for failing to rescue 關羽.
曹丕 forces the last emperor of 漢 to abdicate.|劉備 claims the imperial title to continue the dynasty.
張飛 is killed while preparing to avenge his brother.|劉備 leads an expedition against 吳.
孫權 seeks recognition from 魏 to protect his flank.|劉備 rewards his troops as the eastern campaign advances.
劉備 receives the men responsible for his brother’s death.|陸遜 takes command despite the doubts of older officers.
陸遜 sets the long line of enemy camps ablaze.|A maze of stone formations checks the pursuit.
劉備 entrusts his son to 諸葛亮.|The new government faces threats from five directions.
A scholar defends his state in a battle of words.|徐盛 uses fire and deception to stop 曹丕.
諸葛亮 leads an expedition into the south.|孟獲 is captured and offered another chance.
The army crosses a dangerous river and again captures 孟獲.|A false surrender leads to a third capture.
A fourth encounter tests the patience of 諸葛亮.|An appeal to a powerful ally ends in a fifth capture for 孟獲.
The army finds a way to frighten off the enemy’s beasts.|After a seventh defeat, 孟獲 finally accepts peace.
諸葛亮 honors the dead on the return journey.|He petitions the emperor for permission to march north.
趙雲 defeats five enemy officers.|諸葛亮 uses deception to bring three cities within reach.
姜維 proves a match for the strategist and joins his side.|諸葛亮 confronts 王朗 in a debate before the armies.
Snow helps 諸葛亮 counter a new force from the west.|司馬懿 moves quickly to catch 孟達 before help arrives.
馬謖 ignores a warning and loses a vital crossroads.|With few defenders left, 諸葛亮 opens the gates and plays the zither.
諸葛亮 enforces military law against a trusted officer.|A false defection lures 曹休 into a trap.
諸葛亮 argues for another northern expedition.|姜維 sends a deceptive letter to the enemy.
An overconfident pursuit ends in an ambush.|諸葛亮 returns to take a fortress that held out before.
諸葛亮 defeats a northern force.|司馬懿 leads a counterinvasion toward the western mountains.
A raid on the camps defeats 曹眞.|諸葛亮 challenges 司馬懿 to a contest of formations.
A strange apparition confuses the defenders of the northwest.|張郃 rides into an ambush during a pursuit.
司馬懿 contests a crossing of the river.|諸葛亮 devises wooden carriers to supply his army.
A sudden rain saves 司馬懿 in a burning valley.|At the plains, 諸葛亮 prays for more time to finish his work.
諸葛亮 dies before the northern campaign is complete.|A wooden likeness of the strategist frightens off the pursuit.
A plan left by 諸葛亮 resolves a struggle over command.|The ruler of 魏 orders a monumental bronze vessel moved.
公孫淵 loses his last stronghold in the northeast.|司馬懿 feigns illness to deceive 曹爽.
A coup places the government of 魏 in the hands of the family of 司馬懿.|姜維 faces a setback in the mountains.
丁奉 leads an assault through the snow.|A banquet becomes the setting for a deadly political plot.
An attempt to trap 司馬懿’s son nearly succeeds.|The emperor of 魏 is forced from his throne.
A lone rider drives back a pursuing army.|姜維 turns a desperate position by the river into victory.
鄧艾 anticipates the next move of 姜維.|諸葛誕 raises a rebellion against 司馬昭.
An attempt to relieve a besieged city ends in disaster.|姜維 probes the enemy’s defenses along a long wall.
A dangerous regent is brought down by a palace plot.|姜維 outmaneuvers 鄧艾 in a contest of formations.
The young emperor of 魏 confronts the men who control his court.|姜維 turns abandoned supplies into a trap.
The court orders 姜維 to abandon his campaign.|He requests a posting on the frontier to escape political enemies.
鍾會 divides his army for the invasion of 蜀.|A vision of 諸葛亮 appears at a mountain shrine.
鄧艾 takes a perilous route through the mountains.|諸葛瞻 makes a last stand at the approach to the capital.
The court of 蜀 debates surrender as enemy troops draw near.|The victorious commanders compete for credit.
姜維 risks everything on a plan to restore 蜀.|A new dynasty replaces 魏 through another forced abdication.
杜預 helps plan the final campaign against 吳.|孫皓 surrenders, ending the division of China.`).split('\n');
function summaryLines(n){
 return synopsis[n-1].split('|').map(text=>{
   const item=document.createElement('li');
   for(const key of text.split(/(\p{Script=Han}+)/gu)){
     if(key==='漢')item.append(W.historyName('han'));
     else if(['魏','吳','蜀'].includes(key))item.append(W.kingdomName(W.bookForm(({魏:'Wei',吳:'Wu',蜀:'Shu'})[key])));
     else if(byName.has(key))item.append(nameButton(key,form(byName.get(key)[1])));
     else item.append(key);
   }
   return item;
 });
}
function chapterPlate(n){
 const el=document.createElement('figure');
 el.className='bookPlate';el.setAttribute('aria-hidden','true');
 const art=document.createElement('div');el.append(art);
 const tile=[2,3,4,6,7,8,9,10,11].indexOf(n);
 const story=W.novelOrder().find(row=>row.chapter===n);
 if(tile>=0){
   el.style.setProperty('--ratio','1.5');
   art.className='scrollPanel';
   art.style.backgroundPosition=tile%3*50+'% '+Math.floor(tile/3)*50+'%';
 }else if(story&&n!==42){
   const id=story.id;
   art.className='stampArt sheet'+Math.floor(id/8);
   art.style.setProperty('--tx',id%2*100+'%');
   art.style.setProperty('--ty',Math.floor(id%8/2)*100/3+'%');
 }else{
   const sheet=({42:'changban',20:'caocao',27:'guanyu',48:'caocao',58:'caocao',74:'guanyu',76:'guanyu',94:'jieting',96:'jieting',120:'dawn'})[n]||
     ['dawn','pass','valley','gorge','field'][n%5];
   const ratio=({dawn:3,pass:1.5,jieting:1.5,field:1983/793,valley:1672/941,gorge:1672/941})[sheet]||2061/763;
   el.style.setProperty('--ratio',ratio);
   art.className='landscape';
   art.style.backgroundImage='url(art/'+sheet+'.webp)';
 }
 return el;
}
let flight;
function load(){
 if(W.libraryText)return Promise.resolve();
 if(!flight)flight=new Promise((ok,no)=>{
  const file=document.createElement('script');file.src='engine/bookText.js?v33';
  file.onload=()=>W.libraryText?ok():no();file.onerror=no;document.head.append(file);
 }).catch(e=>{flight=null;throw e;});
 return flight;
}
W.castShortcut=(host,button)=>{
 const participants=[...new Set(Array.from(host.querySelectorAll('[data-character]'),b=>b.dataset.character))].filter(key=>byName.has(key));
 if(!participants.length)return [];
 return [[W.say('Characters','등장인물'),()=>{
  const resume=host.holdPicker?.();
  const items=participants.map(key=>{
   const row=byName.get(key),name=form(row[1]);
   return [key,name,name!==key?key:''];
  });
  let who;
  W.nav.choose(button,W.say('Characters','등장인물'),items,null,key=>{who=key;},
    {finish:()=>{if(who)W.readProfile(who,button,resume);else resume?.();}});
 }]];
};
W.readChapter=async function(ch,close){
 const tx=(en,ko)=>W.say(en,ko);
 const d=document.createElement('dialog');d.className='extraView library23';d.id='bookReader';
 const title=tx('Read the novel','원작 읽기');
 d.setAttribute('aria-label',title);
 const editions=[['adapt',tx('Adapted English','맞춤 영문'),tx('English with your name style','영문에 선택한 이름 표기 적용')],
  ['en',tx('English · 1925','영문 · 1925'),tx('Original spellings','원래 이름 표기')],['zh','繁體中文',tx('Chinese text','중국어 원문')]];
 const chapter=n=>tx('Chapter '+n,'제'+n+'회');
 let illustrations,n,size=0,edition='adapt',saved;
 try{
  saved=JSON.parse(localStorage.getItem('warfare.reader.place'));
  const v=localStorage.getItem('warfare.reader.lang');
  if(editions.some(([id])=>id===v))edition=v;
  size=Math.max(0,(+localStorage.getItem('warfare.reader.size')||0)%3);
 }catch{}
 n=Math.min(120,Math.max(1,parseInt(ch??saved?.chapter)||1));
 d.innerHTML='<header>'+W.nav.menu()+'<button data-book="tongue" class="tongueKey"></button>'+W.nav.help()+
  '<button data-book="chapter" aria-haspopup="dialog"></button>'+
  (W.storyFromBook?'<button data-book="story" aria-label="'+tx('Story mode','이야기 모드')+'">'+tx('Story','이야기')+'</button>':'')+
  '<button data-book="edition" aria-haspopup="dialog">'+tx('Edition','판본')+'</button>'+
  '<button data-book="size" aria-label="'+tx('Text size','글자 크기')+'">Aa</button>'+
  '<button class="navKey navBack" data-book="close">'+W.nav.back()+'</button></header>'+
  '<main tabindex="0"><article></article></main>';
 const get=k=>d.querySelector('[data-book="'+k+'"]'),main=d.querySelector('main'),page=d.querySelector('article');
 // Speak in short phrases. Cancel and restart the current phrase on resume
 // so phone engines that don't implement pause still keep the reader's place.
 const audio=document.createElement('div');audio.className='audioBar';audio.hidden=true;
 main.before(audio);
 const synth=window.speechSynthesis,narration=new WeakMap();
 const voiceFor=locale=>{
   const voices=synth.getVoices().filter(v=>v.lang.replace('_','-').slice(0,2)===locale.slice(0,2));
   return voices.find(v=>v.lang.replace('_','-')===locale&&v.localService)||voices.find(v=>v.lang.replace('_','-')===locale)||voices[0];
 };

 let rows=[],row=0,parts=[],part=0,voiceJob=null,playing=false,rate=1,watchdog;
 const speakLabel=()=>tx('Listen','듣기');
 function cancelVoice(){
   const old=voiceJob;voiceJob=null;clearTimeout(watchdog);
   if(old&&synth){old.onend=null;old.onerror=null;synth.cancel();}
 }
 function stopVoice(note=''){
   playing=false;cancelVoice();rows[row]?.classList.remove('spoken');rows=[];parts=[];row=part=0;
   audio.hidden=!note;audio.replaceChildren();
   if(note){
     const info=document.createElement('span');info.setAttribute('role','status');info.textContent=note;
     const close=document.createElement('button');close.textContent=tx('Close','닫기');close.onclick=()=>stopVoice();
     audio.append(info,close);
   }
 }
 function tools(){
   audio.hidden=false;
   audio.innerHTML='<button data-voice="toggle"></button><span role="status"></span>'+
    '<button data-voice="rate" aria-label="'+tx('Reading speed','읽기 속도')+'"></button>'+
    '<button data-voice="stop">'+tx('Stop','정지')+'</button>';
   syncVoice();
 }
 function syncVoice(){
   if(!rows.length)return;
   audio.querySelector('[data-voice=toggle]').textContent=playing?tx('Pause','일시 정지'):tx('Resume','계속 듣기');
   audio.querySelector('span').textContent=(row+1)+' / '+rows.length;
   audio.querySelector('[data-voice=rate]').textContent=rate+'×';
 }
 const speechError=()=>stopVoice(tx('No voice responded. Enable a text-to-speech voice on this device or try another browser.','음성 재생을 시작할 수 없습니다. 기기의 음성 합성 설정을 확인하거나 다른 브라우저로 열어 보세요.'));
 function readNext(){
   if(!playing||!d.open)return;
   const el=rows[row];
   if(!el){
     // The end of a chapter is not the end of the listening: turn to the next one and read on.
     if(n>=120)return stopVoice(tx('The novel is complete','전권 듣기 완료'));
     n++;draw();main.scrollTop=0;return listen(0);
   }
   if(!parts.length){
     // One voice per passage, including names. Do not drain the device's
     // speech queue and load a new language in the middle of a sentence.
     const locale=edition==='zh'?'zh-TW':'en-US';
     let rest=(narration.get(el)||el.textContent).replace(/([가-힣])\s*\([\p{Script=Han}]+\)/gu,'$1').trim();
     while(rest){
       let len=Math.min(210,rest.length);
       if(len<rest.length){
         const chunk=rest.slice(0,len);
         const stop=Array.from(chunk.matchAll(/[.!?。！？][’”"']?(?=\s|$)|[。！？]/gu)).at(-1);
         if(stop&&stop.index>55)len=stop.index+stop[0].length;
         else if(chunk.lastIndexOf(' ')>70)len=chunk.lastIndexOf(' ');
       }
       const phrase=rest.slice(0,len);rest=rest.slice(len).trim();
       if(/[\p{L}\p{N}]/u.test(phrase))parts.push({locale,phrase});
     }
     el.classList.add('spoken');syncVoice();
   }
   if(part>=parts.length){
     el.classList.remove('spoken');row++;part=0;parts=[];return readNext();
   }
   const box=el.getBoundingClientRect(),windowBox=main.getBoundingClientRect();
   if(!part||box.bottom<windowBox.top||box.top>windowBox.bottom)main.scrollTop+=box.top-windowBox.top-14;
   const {locale,phrase}=parts[part];
   try{
     const job=voiceJob=new SpeechSynthesisUtterance(phrase);
     job.rate=rate;job.lang=locale;
     const chosen=voiceFor(locale);
     if(chosen)job.voice=chosen;
     job.onstart=()=>{if(job===voiceJob)clearTimeout(watchdog);};
     job.onend=()=>{if(job!==voiceJob)return;clearTimeout(watchdog);voiceJob=null;part++;readNext();};
     job.onerror=()=>{if(job===voiceJob)speechError();};
     watchdog=setTimeout(()=>{if(job===voiceJob)speechError();},12000);
     synth.speak(job);
   }catch{speechError();}
 }
 function listen(index){
   if(!synth||!window.SpeechSynthesisUtterance)return speechError();
   illustrations?.pause();stopVoice();
   rows=Array.from(page.querySelectorAll(':scope > p'));
   if(!rows.length)return;
   row=Number.isInteger(index)?index:Math.max(0,rows.findIndex(el=>el.getBoundingClientRect().bottom>main.getBoundingClientRect().top+10));
   playing=true;tools();readNext();
 }
 function pauseVoice(){if(playing){playing=false;cancelVoice();syncVoice();}}
 audio.addEventListener('click',e=>{
   e.stopPropagation();
   const command=e.target.dataset.voice;
   if(command==='stop')stopVoice();
   if(command==='toggle'){
     if(playing)pauseVoice();
     else {illustrations?.pause();playing=true;syncVoice();readNext();}
   }
   if(command==='rate'){
     const options=[.8,1,1.2,1.5];rate=options[(options.indexOf(rate)+1)%options.length];
     syncVoice();if(playing){cancelVoice();readNext();}
   }
 });
 d.pauseNarration=pauseVoice;
 window.addEventListener('pagehide',pauseVoice);
 function resize(){page.style.fontSize=[19,23,27][size]+'px';}
 function labels(){
  get('chapter').textContent=tx('Ch. '+n,'제'+n+'회');
  get('chapter').setAttribute('aria-label',chapter(n));
  get('edition').title=editions.find(([id])=>id===edition)[1];
  // One small key, top left: 中 opens the Chinese text, ENG goes back to the English you were reading.
  const key=get('tongue'),chinese=edition==='zh';
  key.textContent=chinese?'ENG':'中';key.lang=chinese?'en':'zh-Hant';
  key.setAttribute('aria-label',chinese?tx('Read in English','영문으로 읽기'):tx('Read in Chinese','중국어 원문으로 읽기'));
 }
 // Track the paragraph in view. Changing script, type size or edition reflows lines.
 function place(){
  if(!page.children.length||main.scrollTop<2)return {chapter:n,line:0,fraction:0,edition};
  const top=main.getBoundingClientRect().top;
  const blocks=Array.from(page.children);
  const first=blocks.find(el=>el.getBoundingClientRect().bottom>top)||blocks.at(-1);
  const scene=first.dataset.scene;
  const line=blocks.filter(el=>!el.dataset.scene).indexOf(scene?first.previousElementSibling:first);
  const r=first.getBoundingClientRect();
  return {chapter:n,line,scene,fraction:(top-r.top)/Math.max(1,r.height),edition,progress:main.scrollTop/main.scrollHeight};
 }
 function restore(pos){
  if(!pos||pos.chapter!==n||!pos.line){main.scrollTop=0;return;}
  const line=(pos.scene&&Array.from(page.querySelectorAll('[data-scene]')).find(el=>el.dataset.scene===pos.scene))||
    page.querySelectorAll(':scope > :not([data-scene])')[pos.line];
  if(!line||(edition==='zh')!==(pos.edition==='zh')){main.scrollTop=(pos.progress||0)*main.scrollHeight;return;}
  const r=line.getBoundingClientRect();
  main.scrollTop+=r.top-main.getBoundingClientRect().top+r.height*pos.fraction;
 }
 function remember(){
  if(page.children.length)try{localStorage.setItem('warfare.reader.place',JSON.stringify(place()));}catch{}
 }
 function setEdition(id){
  edition=id;
  try{localStorage.setItem('warfare.reader.lang',id);}catch{}
 }
 // Choices made in the tales are kept on this device, so a chapter remembers what you decided.
 const taleChoices=()=>{try{return JSON.parse(localStorage.getItem('warfare.reader.tales')||'{}');}catch{return {};}};
 function paintTale(card,tale){
   const [name,topic,scene,real,alt,whatIf,novel,ask]=tale.row,picked=taleChoices()[tale.i];
   const say=(en,ko,tw,ja)=>W.local(en,ko,tw,ja);
   // Not <button>: the reader strips its buttons bare, and these must look like choices on the page.
   const option=(k,label)=>'<div class="talePick" role="button" tabindex="0" data-pick="'+k+'">'+label+'</div>';
   const options=[option(0,real),option(1,alt)];if(tale.flip)options.reverse();
   card.innerHTML='<div class="taleHead"><span>'+say('What would you do?','당신이라면?','你會怎麼做？','あなたならどうする？')+' · '+topic+'</span><strong>'+name+'</strong></div>'+
     (picked===undefined?'<div class="taleBody">'+scene+'</div><div class="taleOptions">'+options.join('')+'</div>':
      '<div class="taleBody"><em>'+say('Your choice','나의 선택','你的選擇','あなたの選択')+'</em> '+(picked?alt:real)+'</div>'+
      (picked?'<div class="taleBody"><em>'+say('A different possibility','다른 가능성','另一種可能','別の可能性')+'</em> '+whatIf+'</div>':'')+
      '<div class="taleBody"><em>'+say('In the novel','소설 속 이야기','小說裡','原作では')+'</em> '+novel+'</div>'+
      '<blockquote>'+ask+'</blockquote><div class="taleOptions">'+option('again',say('Choose again','다시 선택','重新選擇','選び直す'))+'</div>');
   W.markNames?.(card,true);
 }
 function draw(position){
  stopVoice();labels();
  if(!W.libraryText)return;
  const chinese=edition==='zh',adapt=edition==='adapt';
  const names=adapter(n,edition);
  const [head,...body]=W.libraryText[chinese?'zh':'en'][n];
  illustrations?.dispose();
  page.lang=chinese?'zh-Hant':'en';page.replaceChildren();
  const line=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;page.append(el);return el;};
  main.querySelector('.bookPlate')?.remove();
  main.prepend(chapterPlate(n));
  const navigation=line('nav','');navigation.className='chapterNav';
  navigation.setAttribute('aria-label',tx('Chapter navigation','회차 이동'));
  navigation.innerHTML='<button data-book="prev" aria-label="'+tx('Previous chapter','이전 장')+'" '+(n===1?'disabled':'')+'>‹</button>'+
    '<button data-book="chapter" aria-haspopup="dialog">'+chapter(n)+' / 120</button>'+
    '<button data-book="next" aria-label="'+tx('Next chapter','다음 장')+'" '+(n===120?'disabled':'')+'>›</button>'+
    '<button data-book="listen">'+tx('Listen','듣기')+'</button>';
  names(line('h3',''),head);
  line('aside',chinese?'羅貫中 · 三國演義':W.historyName('luo')+tx(' · Translated by C. H. Brewitt-Taylor, 1925. Contains violence. ',' 원작 · 1925년 브루잇테일러의 영문 번역. 폭력적 묘사가 있을 수 있습니다. ')+(adapt?tx('Tap an underlined name for a portrait.','밑줄 친 이름을 누르면 인물 정보를 볼 수 있습니다.'):''));
  line('aside',tx('Tap the middle of a paragraph to listen or bookmark.','문단 가운데를 누르면 듣거나 책갈피를 꽂을 수 있습니다.')).className='readingTip';
  // A tale that belongs to this chapter opens it: decide first, then read how the novel tells it.
  for(const tale of W.talesFor?.(n)||[]){
    const card=document.createElement('section');card.className='taleCard';card.dataset.tale=tale.i;page.append(card);
    paintTale(card,tale);
  }
  const digest=line('details','');digest.className='origins chapterDigest';
  const toggle=document.createElement('summary');toggle.textContent=tx('Chapter summary','회차 요약');digest.append(toggle);
  const list=document.createElement('ul');digest.append(list);
  list.append(...summaryLines(n));
  if(n===1){
   const about=line('details','');about.className='origins';
   const heading=document.createElement('summary');heading.textContent=tx('The three kingdoms and the two books','세 나라와 두 권의 책');about.append(heading);
   for(const text of W.historyText()){const note=document.createElement('div');note.textContent=text;about.append(note);}
  }
  // In English prose use the matching Latin reading only for audio.
  // Keep chapter-specific aliases and first mentions in step with the page.
  const latin={hangul:'ko',hanja:'zh',hanzi:'zh',kanji:'ja',vi:'zh',th:'zh',thl:'zh'}[W.lang]||W.lang;
  // The narrator keeps one voice. Korean and Japanese names are respelled for it, sound by sound,
  // so that it says them the Korean or Japanese way and not as English words.
  const sayAs=W.spokenName[latin];
  const spoken=adapt?adapter(n,edition,latin,sayAs?'mark':true):null;
  if(spoken)spoken(null,head);
  for(const raw of body){
    const row=line('p','');names(row,raw);
    if(spoken)narration.set(row,sayAs?spoken(null,raw).replace(/\u0001([^\u0002]*)\u0002/g,(m,name)=>sayAs(name)):spoken(null,raw));
  }
  line('aside',chinese?'三國演義 · 羅貫中 · 23950':(W.historyName('luo')+' · translated by C. H. Brewitt-Taylor · Kelly & Walsh, Shanghai, 1925 · '+(n<=60?'Vol. I · transcription 77416':'Vol. II · Wikisource, San Kuo')+' · '+tx('Reading text without editorial notes.','편집자 주석은 생략했습니다.')));
  const nav=document.createElement('div');nav.innerHTML='<button data-book="prev" '+(n===1?'disabled':'')+'>'+tx('Previous chapter','이전 장')+'</button><button data-book="next" '+(n===120?'disabled':'')+'>'+tx('Next chapter','다음 장')+'</button>';page.append(nav);
  illustrations=W.inlineStories(d,page,n,chinese);
  markPage();restore(position);remember();
 }
 // A bookmark points into the source paragraphs, independent of illustrations,
 // type size and whichever chapter was opened last.
 const markKey='warfare.reader.bookmarks';
 let marks=[];
 try{marks=JSON.parse(localStorage.getItem(markKey)||'[]').filter(m=>m?.n>=1&&m.n<=120&&Number.isInteger(m.i)&&m.i>=0&&editions.some(x=>x[0]===m.edition));}catch{}
 const paragraphs=()=>Array.from(page.querySelectorAll(':scope > p'));
 const activeLine=()=>rows[row]||paragraphs().find(p=>p.getBoundingClientRect().bottom>main.getBoundingClientRect().top+12)||paragraphs().at(-1);
 function markPage(){
   const lines=paragraphs();lines.forEach(el=>el.classList.remove('savedLine'));
   for(const m of marks)if(m.n===n&&m.edition===edition)lines[m.i]?.classList.add('savedLine');
 }
 function bookmark(i){
   const at=marks.findIndex(m=>m.n===n&&m.edition===edition&&m.i===i);
   if(at!==-1)marks.splice(at,1);
   else marks.unshift({n,i,edition});
   markPage();
   try{localStorage.setItem(markKey,JSON.stringify(marks));}catch{}
 }
 function openLine(index,start=false){
   const el=paragraphs()[index];if(!el)return;
   stopVoice();main.scrollTop+=el.getBoundingClientRect().top-main.getBoundingClientRect().top-14;
   if(start)listen(index);
   else{el.tabIndex=-1;el.focus({preventScroll:true});}
   remember();
 }
 const pp=i=>chapter(n)+' · '+tx('Paragraph '+(i+1),(i+1)+'문단');
 function paragraphTools(el=activeLine()){
   const i=paragraphs().indexOf(el);if(i<0)return;
   illustrations?.pause();pauseVoice();
   const marked=marks.some(m=>m.n===n&&m.edition===edition&&m.i===i);
   const actions=[['listen',tx('Listen from here','여기부터 듣기')],['save',marked?tx('Remove bookmark','책갈피 삭제'):tx('Bookmark this paragraph','이 문단에 책갈피')]];
   if(rows.length)actions.unshift(['resume',tx('Resume audio','계속 듣기')]);
   W.nav.choose(get('chapter'),pp(i),actions,null,key=>{
     if(key==='listen')openLine(i,true);
     if(key==='save')bookmark(i);
     if(key==='resume'){playing=true;syncVoice();readNext();}
   },{hint:el.textContent.slice(0,85)+(el.textContent.length>85?'…':'')});
 }
 function bookmarks(){
   pauseVoice();const here=paragraphs().indexOf(activeLine());
   const items=here<0?[]:[[-1,tx('Current paragraph','현재 문단'),pp(here)]];
   for(const [i,m] of marks.entries()){
     const who=adapter(m.n,m.edition,W.lang,true);
     const text=W.libraryText[m.edition==='zh'?'zh':'en'][m.n][m.i+1];if(!text)continue;
     items.push([i,chapter(m.n)+' · ¶ '+(m.i+1),who(null,text).slice(0,65)+(text.length>65?'…':'')]);
   }
   W.nav.choose(get('chapter'),tx('Bookmarks','책갈피'),items,null,k=>{
     if(k===-1)return paragraphTools();
     const m=marks[k];n=m.n;setEdition(m.edition);draw();openLine(m.i);
   },{hint:tx('Tap the middle of a paragraph to save it or listen from there.','문단 가운데를 눌러 책갈피를 꽂거나 그곳부터 들으세요.')});
 }
 d.holdPicker=()=>{illustrations?.pause();pauseVoice();};
 d.nameHint=()=>edition!=='adapt'?tx('Choosing a style switches to the English text with game names.','표기를 선택하면 게임 이름을 적용한 영문판으로 전환됩니다.'):'';
 d.nameSample=()=>{
  const top=main.getBoundingClientRect().top;
  const b=Array.from(page.querySelectorAll('[data-character]')).find(x=>x.getBoundingClientRect().bottom>top);
  const row=byName.get(b?.dataset.character);
  if(row)return Object.fromEntries(keys.map((k,i)=>[k,row[1][i]]));
 };
 d.refreshNames=direct=>{
   const here=place(),expanded=Array.from(page.querySelectorAll('.origins'),el=>el.open);
   if(direct)setEdition('adapt');draw(here);
   page.querySelectorAll('.origins').forEach((el,i)=>el.open=expanded[i]);restore(here);
 };
 d.onclick=e=>{
  e.stopPropagation();const b=e.target.closest('button'),k=b?.dataset.book;
  const pick=e.target.closest('.talePick');
  if(pick){
   const card=pick.closest('.taleCard'),tale=(W.talesFor?.(n)||[]).find(x=>String(x.i)===card.dataset.tale),all=taleChoices();
   if(pick.dataset.pick==='again')delete all[tale.i];else all[tale.i]=Number(pick.dataset.pick);
   try{localStorage.setItem('warfare.reader.tales',JSON.stringify(all));}catch{}
   paintTale(card,tale);return;
  }
  if(k==='listen'){listen();return;}
  if(b?.dataset.character){
    const running=playing;pauseVoice();
    return W.readProfile(b.dataset.character,b,()=>{
      if(running&&d.open&&rows.length&&!playing){playing=true;syncVoice();readNext();}
    });
  }
  if(e.target.closest('.inlineStory')||k==='story')pauseVoice();
  if(e.target.closest('.inlineStory'))return;
  if(k==='close'){d.close();return;}
  if(e.target.closest('.origins,.audioBar')||(!b&&e.target.closest('.chapterNav')))return;
  if(!b&&main.contains(e.target)&&window.getSelection()?.isCollapsed){
   const r=main.getBoundingClientRect(),forward=e.clientX>r.left+r.width/2;
   const para=e.target.closest('p');
   if(para?.parentElement===page&&Math.abs(e.clientX-r.left-r.width/2)<r.width*.19)return paragraphTools(para);
   if(forward&&main.scrollTop+main.clientHeight>=main.scrollHeight-2){
    if(n<120){n++;draw();}
   }else if(!forward&&main.scrollTop<2){
    if(n>1){n--;draw();main.scrollTop=main.scrollHeight;}
   }else main.scrollTop+=Math.max(80,main.clientHeight-48)*(forward?1:-1);
   return;
  }
  if(k==='story'){remember();W.storyFromBook(b,n,()=>get('close').click());return;}
  if(k==='chapter'||k==='edition'||k==='tongue')pauseVoice();
  if(k==='tongue'){
   const here=place();
   if(edition==='zh'){let back='adapt';try{back=localStorage.getItem('warfare.reader.english')||'adapt';}catch{}setEdition(back==='en'?'en':'adapt');}
   else{try{localStorage.setItem('warfare.reader.english',edition);}catch{}setEdition('zh');}
   draw(here);return;
  }
  if(k==='chapter')W.nav.choose(b,tx('Chapters','목차'),Array.from({length:120},(_,i)=>[i+1,String(i+1)]),n,
   id=>{if(n!==id){n=id;draw();}},{kind:'chapters'});
  if(k==='edition')W.nav.choose(b,tx('Reading edition','판본'),editions,edition,
   id=>{const here=place();setEdition(id);draw(here);});
  if(k==='size'){const here=place();size=(size+1)%3;resize();restore(here);try{localStorage.setItem('warfare.reader.size',size);}catch{}}
  if(k==='prev'||k==='next'){if(b.disabled)return;n+=k==='next'?1:-1;draw();main.focus({preventScroll:true});}
 };
 d.followChapter=chapter=>{
  const next=Number(chapter);
  if(next>=1&&next<=120&&next!==n){n=next;draw();}
 };
 d.openMenu=button=>W.nav.menuList(button,[
  [speakLabel(),listen],
  [tx('Bookmarks','책갈피')+(marks.length?' · '+marks.length:''),bookmarks],
  [tx('Chapters','목차'),()=>get('chapter').click()],
  [tx('Reading edition','판본')+' · '+get('edition').title,()=>get('edition').click()],
  ...(get('story')?[[tx('Story mode','이야기 모드'),()=>get('story').click()]]:[]),
  ...W.castShortcut(d,button),
  [tx('Main menu','메인 메뉴'),()=>{remember();W.nav.leave();}]
 ]);
 let pending;
 main.onscroll=()=>{clearTimeout(pending);pending=setTimeout(remember,350);};
 window.addEventListener('pagehide',remember);
 d.oncancel=remember;
 get('close').addEventListener('click',remember);
 d.onkeydown=e=>e.stopPropagation();d.onclose=()=>{stopVoice();window.removeEventListener('pagehide',pauseVoice);illustrations?.dispose();clearTimeout(pending);window.removeEventListener('pagehide',remember);d.remove();close?.();};
 document.body.append(d);d.showModal();resize();labels();page.textContent=tx('Opening the book…','책을 여는 중…');
 try{await load();if(d.open)draw(saved);}catch{page.textContent=tx('The book couldn’t load. Go back and reopen it to try again.','책을 열 수 없습니다. 뒤로 가서 다시 열어 주세요.');}
};
})(window.WARFARE);
