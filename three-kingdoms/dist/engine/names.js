/* Preserve the full name and punctuation for screen readers. Romanized
   names use a space, while the native scripts include compound surnames. */
(function(W){
  'use strict';
  // One script preference for the story, board, and full-screen details.
  // Keep each game mode's progress and interface language independent.
  const key='tiger:reading:v2';
  const primary={en:'zh',ko:'hangul',cn:'hanzi',tw:'hanja',ja:'kanji'};
  const valid=id=>W.scenarios['three-kingdoms'].langs.some(s=>s.id===id);
  W.legacyReading=id=>({'en-ko':['en','hangul'],'en-cn':['en','hanzi'],'en-tw':['en','hanja'],'en-ja':['en','kanji']})[id]||[id,'auto'];
  let session;
  W.readingPreference=()=>{
    let pair=session;
    try{pair=JSON.parse(localStorage.getItem(key))||session;}catch{}
    if(Array.isArray(pair)&&Object.hasOwn(primary,pair[0])&&(pair[1]==='auto'||valid(pair[1]))){
      return pair.slice(0,2);
    }
    try{
      const old=W.legacyReading(localStorage.getItem('tiger:reading:v1'));
      if(Array.isArray(old)&&Object.hasOwn(primary,old[0])){
        W.saveReading(...old);return old;
      }
    }catch{}
  };
  W.saveReading=(lang,style)=>{
    session=[lang,style];
    if(lang==='en'&&style==='auto')session.push('match');
    try{localStorage.setItem(key,JSON.stringify(session));}catch{}
  };
  W.sharedScript=()=>{
    const pair=W.readingPreference();
    return pair&&(pair[1]==='auto'?primary[pair[0]]:pair[1]);
  };
  // Map labels use the identity of the selected province, never a text
  // search. This distinguishes the province Wan (宛) from the city story.
  W.mapName=(entity,expanded)=>{
    const primary=W.nm(entity),forms=entity.name;
    let note='';
    if(expanded&&forms){
      if(['zh','hangul','ko','vi','th','thl'].includes(W.lang))note=forms.hanja;
      if(W.lang==='ja')note=forms.kanji;
    }
    return {primary,note:note&&note!==primary&&!primary.endsWith('('+note+')')?'('+note+')':''};
  };
  // Conventions vary by script. Choose a sound by the actual contact, with
  // romanized equivalents for the three Latin-alphabet reading options.
  const sounds={
    //          English    Hangul   Romaja    Simplified Traditional Pinyin    Japanese Rōmaji
    thrust:    ['POW!',    '퍽!',   'PEOK!',   '砰！','砰！','PĒNG!',   'ドッ！','DO!'],
    strike:    ['WHAM!',   '쾅!',   'KWANG!',  '嘭！','嘭！','PĒNG!',   'バン！','BAN!'],
    counter:   ['BAM!',    '팍!',   'PAK!',    '啪！','啪！','PĀ!',     'バシッ！','BASHI!'],
    guard:     ['CLANG!',  '챙!',   'CHAENG!', '锵！','鏘！','QIĀNG!',  'ガキン！','GAKIN!'],
    turned:    ['CLINK!',  '챙강!', 'CHAENGGANG!','铛！','鐺！','DĀNG!', 'キン！','KIN!'],
    rise:      ['KRAK!',   '콰직!', 'KWAJIK!', '喀嚓！','喀嚓！','KĀCHĀ!', 'ガツン！','GATSUN!'],
    break:     ['CRASH!',  '콰쾅!', 'KWAKWANG!', '喀嚓！','喀嚓！','KĀCHĀ!', 'バキッ！','BAKI!'],
    sweep:     ['SWISH!',  '촤악!', 'CHWAAK!', '唰！','唰！','SHUĀ!',   'ザッ！','ZA!'],
    tiger:     ['ROAR!',   '크앙!', 'KEUANG!', '吼！','吼！','HǑU!',    'ガオッ！','GAO!'],
    finish:    ['BOOM!',   '콰앙!', 'KWAANG!', '轰！','轟！','HŌNG!',   'ドーン！','DŌN!'],
    shield:    ['THUD!',   '퉁!',   'TUNG!',   '咚！','咚！','DŌNG!',   'ゴン！','GON!'],
    volley:    ['THUNK!',  '툭!',   'TUK!',    '笃！','篤！','DǓ!',     'トン！','TON!'],
    charge:    ['BANG!',   '쿵!',   'KUNG!',   '轰隆！','轟隆！','HŌNGLÓNG!','ドン！','DON!'],
    roar:      ['ROAR!', '우오오!', 'UOOO!', '喝！', '喝！', 'HÈ!', 'ゴオッ！', 'GOO!'],
    melee:     ['CLASH!',  '채챙!', 'CHAECHAENG!', '铿锵！','鏗鏘！','KĒNGQIĀNG!','カンッ！','KAN!']
  };
  W.hitWord=kind=>{
    const script=W.nameStyle==='auto'&&W.ui==='en'?'en':W.lang;
    return (sounds[kind]||sounds.thrust)[{en:0,hangul:1,ko:2,hanzi:3,hanja:4,zh:5,kanji:6,ja:7}[script]??0];
  };
  const names=new Map();
  const compounds=['諸葛','司馬','公孫','夏侯','太史'];
  function register(forms){
    if(!forms.vi)Object.assign(forms,W.namesake(forms.hanja,forms.zh));
    const size=compounds.some(prefix=>forms.hanja.startsWith(prefix))?2:1;
    for(const spelling of Object.values(forms)){
      const family=W.familyOf(spelling)??(spelling.includes(' ')?spelling.split(' ')[0]:spelling.slice(0,size));
      names.set(spelling,{...forms,family});
    }
  }
  for(const {name} of W.scenarios['three-kingdoms'].generals)register(name);
  // Characters who appear only in a story or a reading panel.
  for(const [hangul,zh,hanja,ko,ja] of [
    ['마준','Ma Zun','馬遵','Ma Jun','Ba Jun'],['양건','Liang Qian','梁虔','Yang Geon','Ryō Ken'],
    ['장익','Zhang Yi','張翼','Jang Ik','Chō Yoku'],['고상','Gao Xiang','高翔','Go Sang','Kō Shō'],
    ['원소','Yuan Shao','袁紹','Won So','En Shō'],['마속','Ma Su','馬謖','Ma Sok','Ba Shoku'],
    ['전위','Dian Wei','典韋','Jeon Wi','Ten I'],['여포','Lü Bu','呂布','Yeo Po','Ryo Fu'],
    ['화웅','Hua Xiong','華雄','Hwa Ung','Ka Yū'],['양수','Yang Xiu','楊修','Yang Su','Yō Shū']
  ])register({hangul,zh,hanja,ko,ja,hanzi:W.simplify?.(hanja)||hanja,kanji:hanja});
  const openingCast=new Set('丁原 董卓 李肅 何進 陳宮 孫堅 公孫瓚 趙雲 孫策 袁紹 王允 貂蟬 陶謙 太史慈 孔融 曹嵩 呂伯奢 李傕 郭汜 徐榮 司馬炎 孫皓'.split(' '));
  for(const [,v] of W.castIndex||[])if(openingCast.has(v[2])&&!names.has(v[0]))
    register(Object.fromEntries(['zh','hangul','hanja','hanzi','kanji','ko','ja'].map((key,i)=>[key,v[i]])));
  const kana={'Zhao Yun':'ちょう うん','Jiang Wei':'きょう い','Liu Bei':'りゅう び','Guan Yu':'かん う','Zhang Fei':'ちょう ひ','Zhuge Liang':'しょかつ りょう','Cao Cao':'そう そう','Sima Yi':'しば い','Ma Su':'ば しょく','Wang Ping':'おう へい','Ma Zun':'ば じゅん','Liang Qian':'りょう けん','Zhang Yi':'ちょう よく','Gao Xiang':'こう しょう','Dian Wei':'てん い','Yuan Shao':'えん しょう','Lü Bu':'りょ ふ','Hua Xiong':'か ゆう','Yang Xiu':'よう しゅう','Zhang Liao':'ちょう りょう','Sun Quan':'そん けん','Huang Gai':'こう がい','Zhou Yu':'しゅう ゆ','Lu Su':'ろ しゅく','Lü Meng':'りょ もう','Meng Huo':'もう かく','Zhang He':'ちょう こう'};
  for(const [pinyin,yomi] of Object.entries(kana))if(names.has(pinyin))names.set(yomi,{...names.get(pinyin),family:yomi.split(' ')[0]});
  const spellings=[...names.keys()].sort((a,b)=>b.length-a.length);
  const fullName=new RegExp(spellings.join('|'),'gu');
  // Match a whole person's name before any shorter place or kingdom, e.g. Jiang Wei.
  const places=new Map();
  for(const [zh,hangul,hanja,ko,ja,kanji] of [
    ['Xingyang','형양','滎陽','Hyeongyang','Keiyō'],['Yangren','양인','陽人','Yangin','Yōjin'],
    ['Guandu','관도','官渡','Gwando','Kanto'],['Yiling','이릉','夷陵','Ireung','Iryō'],
    ['Tong Pass','동관','潼關','Donggwan','Dōkan','潼関'],['Julu','거록','鉅鹿','Georok','Kyoroku'],
    ['Wuzhang Plains','오장원','五丈原','Ojangwon','Gojōgen'],
    ['Sima','사마씨','司馬','Sama','Shiba'],['Jin','진나라','晉','Jin','Shin','晋'],
    ['Red Hare','적토마','赤兔馬','Jeoktoma','Sekitoba','赤兎馬'],['Hulao Pass','호로관','虎牢關','Horogwan','Korōkan','虎牢関'],
    ['Zhuo','탁군','涿郡','Takgun','Takugun'],['Xiaopei','소패','小沛','Sopae','Shōhai'],['Chenliu','진류','陳留','Jillyu','Chinryū'],
    ['Chang’an','장안','長安','Jangan','Chōan'],['Xuzhou','서주','徐州','Seoju','Joshū'],['Ye','업성','鄴城','Eopseong','Gyōjō'],
    ['Xiangyang','양양','襄陽','Yangyang','Jōyō'],['Beihai','북해','北海','Bukhae','Hokkai'],['Luoyang','낙양','洛陽','Nagyang','Rakuyō'],
    ['Shu','촉','蜀','Chok','Shoku'],['Wei','위','魏','Wi','Gi'],['Wu','오','吳','O','Go','呉'],['Han','한','漢','Han','Kan'],
    ['Tianshui','천수','天水','Cheonsu','Tensui'],['Wuchao','오소','烏巢','Oso','Usō','烏巣'],
    ['Huarong Road','화용도','華容道','Hwayongdo','Kayōdō'],['Jieting','가정','街亭','Gajeong','Gaitei'],
    ['Wan','완성','宛城','Wanseong','Enjō'],['Changban','장판','長坂','Jangpan','Chōhan'],
    ['Changban Bridge','장판교','長坂橋','Jangpangyo','Chōhankyō'],
    ['Red Cliffs','적벽','赤壁','Jeokbyeok','Sekiheki'],['Jing Province','형주','荊州','Hyeongju','Keishū'],
    ['Tan Creek','단계','檀溪','Dangye','Dankei','檀渓'],['Dilu','적로','的盧','Jeongno','Tekiro'],
    ['Hanzhong','한중','漢中','Hanjung','Kanchū']
  ]){
    const data={zh,hangul,hanja,ko,ja,hanzi:W.simplify?.(hanja)||hanja,kanji:kanji||hanja,...W.namesake(hanja,zh)};
    for(const key of [zh,hangul,hanja,data.hanzi,data.kanji])places.set(key,data);
  }
  // Also cover province references in captions and accessible descriptions.
  // Don't treat a single syllable as a province inside ordinary prose.
  for(const {name} of W.scenarios['three-kingdoms'].provinces){
    for(const key of [name.zh]){
      if(key?.length>1&&!places.has(key))places.set(key,name);
    }
  }
  // Short Korean country names can also be everyday syllables. Match only the
  // uses that identify a kingdom. Always recognize a whole personal name first.
  W.bookForm=key=>names.get(key)||places.get(key);
  const locationKeys=[...places.keys()].filter(x=>x.length>1||!/[가-힣]/u.test(x)).sort((a,b)=>b.length-a.length)
    .map(x=>/^[A-Z]/.test(x)?'\\b'+x+'\\b':x);
  const narrative=new RegExp(fullName.source+'|'+locationKeys.join('|')+'|(?<![가-힣])(?:촉(?=$|[군의나에은이을과\\s])|위(?=$|군|나라|의 군|의 뒤|에 무너)|오(?=$|군|나라|의 수도|의 마지막)|한(?=나라|왕조))','gu');
  W.nameSearchText=text=>Array.from(text.matchAll(narrative),m=>{
    const data=names.get(m[0])||places.get(m[0]);
    return Object.values(data).join(' ')+' '+(kana[data.zh]||'');
  }).join(' ');
  function person(text){
    const el=document.createElement('span'),surname=document.createElement('span');
    el.className='person';surname.className='surname';
    if(text===names.get(text).hangul)el.lang='ko';
    surname.textContent=names.get(text).family;
    el.append(surname,text.slice(surname.textContent.length));
    return el;
  }
  W.placeTitle=key=>{
    if(!places.has(key))return key;
    const {primary,note}=W.mapName({name:places.get(key)},true);
    return [primary,note].filter(Boolean).join(' ');
  };
  const displayFor=(data,text)=>['魏','蜀','吳'].includes(data.hanja)?W.kingdomName(data):data[W.lang]||text;
  // The episode, tale and special move share a title, never a surname.
  const titles=text=>text.replace(/Hidden Tiger|숨은 호랑이|伏虎|潜む虎/gu,W.tigerName);
  W.nameText=text=>titles(text).replace(narrative,token=>displayFor(names.get(token)||places.get(token),token));
  const ignore='.navKey,.choiceList,.boardPickers,.relicName,.mapReading,.titleMark,.person,.placeName,.wordNote,.term,.orderTerm,.readingPicker,.hanja,.credit,.banner,.standard,select,svg,script,style';
  W.markNames=function(root,gloss=false){
    // Dialog names, tooltips and alternative text don't have DOM text nodes.
    for(const el of [root,...root.querySelectorAll('[aria-label],[title],[alt],[placeholder]')]){
      if(el.closest(ignore))continue;
      for(const k of ['aria-label','title','alt','placeholder']){
        const raw=el.getAttribute(k);
        if(raw){const text=W.nameText(raw);if(text!==raw)el.setAttribute(k,text);}
      }
    }
    const shown=new Map(),texts=[];
    const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while(walk.nextNode()){
      if(!walk.currentNode.parentElement.closest(ignore))texts.push(walk.currentNode);
    }
    for(const node of texts){
      const raw=titles(node.data),items=[];let end=0;
      if(raw!==node.data)node.data=raw;
      // The campaign already localizes its typed province and faction IDs.
      // Avoid reinterpreting a chosen reading as a different place in prose.
      for(const m of raw.matchAll(W.edition&&!W.campaign?narrative:fullName)){
        const text=m[0],name=names.get(text),data=name||places.get(text);
        const {hanja}=data;
        // Native-script UI supplies its own names and alternate readings.
        // Only rewrite personal names in prose when the player mixes scripts.
        const display=name&&!W.mixed?text:displayFor(data,text);
        if(!name&&!W.mixed&&display===text&&!node.parentElement.closest('[data-gloss]'))continue;
        const el=name?person(display):document.createElement('span');
        if(!name){el.className='placeName';el.textContent=display;}
        if(W.scriptLang)el.lang=W.scriptLang;
        items.push(raw.slice(end,m.index),el);
        end=m.index+text.length;
        // Annotate the first occurrence in prose only. The selected script
        // determines the annotation, independently of the interface language.
        const annotation=W.mixed?({
          hangul:hanja,ko:hanja,zh:hanja,vi:hanja,th:hanja,thl:hanja,ja:data.kanji,hanzi:data.zh,hanja:data.zh,
          kanji:name?kana[data.zh]||data.ja:data.ja
        })[W.lang]:W.ui==='en'||W.ui==='ko'?hanja:null;
        const context=node.parentElement.closest('dialog')||root;
        if(!shown.has(context))shown.set(context,new Set());
        if(gloss&&annotation&&display!==annotation&&!shown.get(context).has(hanja)&&node.parentElement.closest(W.mixed?'p,.readingPage h1,[data-gloss]':'p,[data-gloss]')){
          const chars=document.createElement('span');
          chars.lang=W.lang==='ja'?'ja':W.lang==='kanji'?'ja-Latn':annotation===hanja?'zh-Hant':'zh-Latn';chars.className='hanja';
          chars.append(W.ui==='ko'?'(':' (',name&&names.has(annotation)?person(annotation):annotation,')');
          items.push(chars);shown.get(context).add(hanja);
        }
      }
      if(items.length)node.replaceWith(...items,raw.slice(end));
    }
  };
})(window.WARFARE);
