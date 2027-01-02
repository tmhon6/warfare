// UI language is independent of the pronunciation and writing of names and terms.
(function(W){
'use strict';
const languages={
 en:['English','en','zh'],ko:['한국어','ko','hangul'],cn:['简体中文','zh-CN','hanzi'],
 tw:['繁體中文','zh-TW','hanja'],ja:['日本語','ja','kanji']
};
const scripts={
 zh:['Pinyin','Zhuge Liang','zh-Latn'],ko:['Romaja','Jegal Ryang','ko-Latn'],ja:['Rōmaji','Shokatsu Ryō','ja-Latn'],
 hangul:['한국어','제갈량','ko'],hanzi:['简体中文','诸葛亮','zh-Hans'],
 hanja:['Traditional · 繁體中文','諸葛亮','zh-Hant'],kanji:['日本語','諸葛亮','ja'],
 vi:['Tiếng Việt','Gia Cát Lượng','vi'],th:['ไทย','ขงเบ้ง','th'],thl:['Thai · Latin','Khongbeng','th-Latn']
};
W.edition=()=>{
 const url=new URL(location.href),requested=url.searchParams.get('reading');
 const valid=(map,id)=>Object.prototype.hasOwnProperty.call(map,id);
 const browser=navigator.language||'en';
 const auto=/^ko/i.test(browser)?'ko':/^ja/i.test(browser)?'ja':/^zh/i.test(browser)?(/tw|hant|hk|mo/i.test(browser)?'tw':'cn'):'en';
 W.setReading=(lang,style,persist=true)=>{
  if(W.uiOf(lang)!=='en'&&W.uiOf(lang)!=='ko'&&!W.words&&W.withWords)return W.withWords(W.uiOf(lang),()=>{W.setReading(lang,style,persist);W.afterWords?.()});
  if(!valid(languages,lang)||!(style==='auto'||valid(scripts,style)))return;
  W.readingMode=lang;W.nameStyle=style;
  W.ui=languages[lang][1];W.lang=style==='auto'?languages[lang][2]:style;
  W.mixed=style!=='auto'&&(W.lang!==languages[lang][2]||W.lang==='zh');
  W.scriptLang=scripts[W.lang][2];
  document.documentElement.lang=W.ui;document.body.classList.toggle('mixed',W.mixed);
  document.title=W.gameTitle()+' · '+W.nameText(W.t('chapterLine'));
  if(persist)W.saveReading(lang,style);
 };
 const saved=W.readingPreference();
 let [lang,style]=Array.isArray(saved)&&valid(languages,saved[0])?saved:[auto,'auto'];
 if(requested&&/^(en(-ko|-tw|-cn|-ja)?|ko|ja|cn|tw)$/.test(requested))[lang,style]=W.legacyReading(requested);
 const choice=url.searchParams.get('names');
 if(lang==='en'&&!choice&&(!saved||requested==='en'))style=saved?.[0]==='en'?saved[1]:'auto';
 if(choice==='auto'||valid(scripts,choice))style=choice;
 W.setReading(lang,valid(scripts,style)?style:'auto',!!(requested||choice||!saved));
 if(requested||choice){
  url.searchParams.delete('reading');url.searchParams.delete('names');
  try{history.replaceState(history.state,'',url.href);}catch{}
 }
 W.readingPicker=()=>W.nav.menu()+W.nav.language()+(W.screenButton?.()||'');
};
// Teaching vocabulary. Romanizations use the same source language as the name setting.
const readings={};
for(const row of `
望樓|wanglou|mangnu|bōrō
穀倉|gucang|gokchang|kokusō
水井|shuijing|umul|ido
軍師|junshi|gunsa|gunshi
太守|taishou|taesu|taishu
埋伏|maifu|maebok|fukuhei
烽火|fenghuo|bonghwa|noroshi
一騎討|dantiao|ilgito|ikkiuchi
槍|qiang|chang|yari
援軍|yuanjun|wongun|engun
撤收|cheshou|cheolsu|tesshū
將帥|jiangshuai|jangsu|bushō
軍營|junying|gunyeong|gun'ei
計策|jice|gyechaek|keiryaku
弟子|dizi|jeja|deshi
斥候|chihou|jeongchalbyeong|sekkō
軍糧|junliang|gullyang|hyōrō
水源|shuiyuan|suwon|suigen
弓兵|gongbing|gungbyeong|kyūhei
步兵|bubing|bobyeong|hohei
突擊|tuji|dolgyeok|totsugeki
守備|shoubei|subi|shubi
迂迴|yuhui|uhoe|ukai
火攻|huogong|hwagong|hizeme
戰鼓|zhangu|jeongo|jindaiko
桃園結義|Taoyuan jieyi|Dowon gyeorui|Tōen no chikai
三顧草廬|Sangu caolu|Samgo choryeo|Sanko no rei
草船借箭|Caochuan jiejian|Choseon chajeon|Sōsen shakusen
恩惠|enhui|eunhye|ongi
人材|rencai|injae|jinzai
空城計|Kongcheng ji|Gongseonggye|Kūjō no kei
勇氣|yongqi|yonggi|yūki
戟|ji|geuk|geki
武士|wushi|musa|bujin
英雄|yingxiong|yeongung|eiyū
約束|yueshu|yaksok|yakusoku
官印|guanyin|gwanin|kan'in
迷信|mixin|misin|meishin
救出|jiuchu|guchul|kyūshutsu
虛張聲勢|Xuzhang shengshi|Heojang seongse|kyosei
決斷|jueduan|gyeoldan|ketsudan
宴會|yanhui|yeonhoe|enkai
雞肋|jilei|gyereuk|keiroku
變裝|bianzhuang|byeonjang|hensō
七縱七擒|Qizong qiqin|Chiljong chilgeum|Shichijū shichikin
木牛流馬|Muniu liuma|Mogu yuma|Mokugyū ryūba
`.trim().split('\n')){
 const [key,zh,ko,ja]=row.split('|');readings[key]={zh,ko,ja};
}
W.termForms=([en,ko,tw,ja,cn])=>({hangul:ko,hanja:tw,kanji:ja||tw,hanzi:cn||W.simplify(tw),...readings[tw]});
W.termText=row=>{
 const forms=W.termForms(row),value=forms[W.lang]||forms.hanja;
 const note={ko:forms.hanja,hangul:forms.hanja,ja:forms.kanji,zh:forms.hanja}[W.lang];
 return value+(note&&note!==value?' ('+note+')':'');
};
W.wordNote=(...entries)=>!W.mixed?'':'<div class="wordNote">'+entries.map(row=>{
 const base=W.local(row[0],row[1],row[2],row[3]||row[2],row[4]);
 const val=W.termText(row);
 return '<span>'+(val===base||val.startsWith(base+' (')?'':base+' ')+'<span class="gloss" lang="'+W.scriptLang+'">'+val+'</span></span>';
}).join('')+'</div>';
W.addText=raw=>{
 const langs=['zh-TW','ja','zh-CN'];
 for(const l of langs)W.STR[l]??={};
 for(const line of raw.trim().split('\n')){
  const [key,tw,ja,cn]=line.split('|');
  if(!key||!tw||!ja)throw Error(line);
  [W.STR['zh-TW'][key],W.STR.ja[key],W.STR['zh-CN'][key]]=[tw,ja,cn||W.simplify(tw)];
 }
};
})(window.WARFARE);
