// Visible titles use two lines. Keep the tab/window title accessible as plain text.
(function(W){
 'use strict';
 W.version='v66';
 const names={
   hangul:['숨은 호랑이','ko'],ko:['Sumeun Horangi','ko-Latn'],
   hanzi:['伏虎','zh-Hans'],hanja:['伏虎','zh-Hant'],zh:['Fúhǔ','zh-Latn'],
   vi:['Phục Hổ','vi'],kanji:['潜む虎','ja'],ja:['Hisomu Tora','ja-Latn']
 };
 const fallback={ko:'hangul',cn:'hanzi',tw:'hanja','zh-CN':'hanzi','zh-TW':'hanja',ja:'kanji'};
 // In a move or story sentence keep the existing English vocabulary for Pinyin mode.
 W.tigerName=()=>W.lang!=='zh'&&names[W.lang]?.[0]||names[fallback[W.ui]]?.[0]||'Hidden Tiger';
 W.brandFor=(script=W.lang,ui=W.ui,board=!!W.campaign)=>{
   const main=board?'Three Kingdoms':'Hidden Tiger',choice=Object.hasOwn(names,script)?script:fallback[ui];
   const [sub='',lang='en']=board?['三國志','zh-Hant']:names[choice]||[];
   return {main,sub,lang,full:sub?main+' ('+sub+')':main};
 };
 W.gameTitle=()=>W.brandFor().full;
 W.titleMark=(brand=W.brandFor())=>'<span class="titleMark gameMark"><span lang="en">'+brand.main+'</span>'+
   (brand.sub?'<small lang="'+brand.lang+'">'+brand.sub+'</small>':'')+'</span>';
})(window.WARFARE=window.WARFARE||{});
