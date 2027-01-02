// One choice list for language, names, editions and story navigation.
(function(W){
'use strict';
const L=(en,ko,tw,ja)=>W.local(en,ko,tw,ja);
const label=()=>L('Names','이름','姓名','人名');
const back=()=>L('Back','뒤로','返回','戻る');
const scripts=()=>[
 ['zh',L('Pinyin','병음','漢語拼音','ピンイン'),'Zhang Fei'],
 ['hanzi',L('Simplified','간체자','简体中文','簡体字'),'张飞'],
 ['hanja',L('Traditional','번체자','繁體中文','繁体字'),'張飛'],
 ['hangul',L('Hangul','한글','韓文','ハングル'),'장비'],
 ['ko',L('Romaja','한국어 로마자','韓語羅馬字','韓国語ローマ字'),'Jang Bi'],
 ['kanji',L('Kanji','일본 한자','日本漢字','日本語'),'張飛'],
 ['ja',L('Rōmaji','일본어 로마자','日語羅馬字','ローマ字'),'Chō Hi'],
 ['th',L('Thai','태국 문자','泰文','タイ文字'),'เตียวหุย'],
 ['thl',L('Thai romanized','태국어 로마자','泰語羅馬字','タイ語ローマ字'),'Tiao Hui'],
 ['vi',L('Vietnamese','베트남어','越南文','ベトナム語'),'Trương Phi']
];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
function trigger(key,title,value=''){
 return '<button type="button" class="navKey" data-pick="'+key+'" aria-haspopup="dialog" aria-label="'+esc(title)+'">'+
  '<span>'+esc(title)+'</span>'+(value?'<small>'+esc(value)+'</small>':'')+'</button>';
}
function names(full=false){
 const short={ko:L('Romaja','로마자','韓語羅馬字','韓国語'),ja:L('Rōmaji','로마지','日語羅馬字','ローマ字')};
 return trigger('names',label(),full?short[W.lang]||scripts().find(s=>s[0]===W.lang)?.[1]:'');
}
// Keep the way back to English recognizable in every locale.
const languageTitle='Language';
const languages=[['en','English'],['ko','한국어'],['cn','简体中文'],['tw','繁體中文'],['ja','日本語']];
const language=(full=true)=>trigger('language',languageTitle,full?W.uiName(W.ui):'');
const menuLabel=()=>L('Menu','메뉴','選單','メニュー');
const menuIcon='<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M3 5h18M3 12h18M3 19h18"/></svg>';
const menu=()=>'<button type="button" class="navKey menuIcon" data-pick="menu" aria-haspopup="dialog" aria-label="'+esc(menuLabel())+'" title="'+esc(menuLabel())+'">'+menuIcon+'</button>';
const help=()=>'<button type="button" class="navKey helpKey" data-pick="help" aria-haspopup="dialog">'+L('Help','도움말','說明','ヘルプ')+'</button>';
function readingHelp(b){
 const host=b.closest('dialog'),resume=host.holdPicker?.(),book=host.id==='bookReader';
 const heading=L('Help','도움말'),lines=book?[
   L('Tap the middle of a paragraph to listen from there or save a bookmark. Open Menu → Bookmarks to return. Tap either edge to turn the page.','듣기를 누르면 기기의 음성으로 화면에 보이는 첫 문단부터 읽습니다. 일시 정지, 이어 듣기, 속도 변경, 정지가 가능합니다.'),
   L('Tap the chapter number to jump to a chapter. Use Aa to change the text size.','회차 번호로 원하는 회를 찾고 Aa로 글자 크기를 바꿔 보세요.'),
   L('Tap a highlighted name to see a portrait and profile. Open Menu to change Names or the reading edition.','강조된 이름을 눌러 초상과 소개를 보세요. 메뉴에서 이름 표기와 판본을 바꿀 수 있어요.'),
   L('In illustrated chapters, tap a scene to play or pause it. The link under the title jumps to the scenes.','삽화가 있는 회에서는 본문 속 장면을 눌러 재생하거나 멈추세요. 제목 아래에서 장면을 바로 찾을 수 있어요.'),
   L('Tap Story to watch this chapter. Back returns you to the book.','이야기를 누르면 이 회를 감상할 수 있어요. 뒤로를 누르면 책으로 돌아옵니다.')
 ]:[
   L('Tap the left side to go back or the right side to advance. Use the playback button to pause or play.','화면 왼쪽을 누르면 이전 장면, 오른쪽은 다음 장면입니다. 재생 버튼으로 멈추거나 이어 보세요.'),
   L('Tap a portrait for a profile. Take command lets you play a battle. Return to history restores the recorded outcome. Troops and tactics are game reconstructions.','초상화를 눌러 인물 정보를 보세요. 직접 지휘로 전투를 해 본 뒤 역사로 돌아갈 수 있습니다. 병력과 전술은 게임에서 재구성한 것입니다.'),
   L('Timeline jumps to a historical turn. Full map shows the whole campaign. Gray marks local control. Use Menu to change Names.','연표에서 원하는 시점으로 이동하세요. 전체 지도에서 모든 성을 볼 수 있습니다. 회색은 지방 세력입니다. 메뉴에서 이름 표기를 바꿀 수 있습니다.'),
   L('Tap Read to open the matching chapter in the book.','원작을 누르면 같은 회차의 글을 읽을 수 있어요.')
 ];
 const d=document.createElement('dialog');d.className='choiceList readingHelp';d.setAttribute('aria-label',heading);
 d.innerHTML='<header><h2>'+heading+'</h2><button class="navKey navBack">'+back()+'</button></header><main>'+lines.map(s=>'<p>'+esc(s)+'</p>').join('')+'</main>';
 d.querySelector('button').onclick=()=>d.close();
 d.onkeydown=e=>e.stopPropagation();d.onclose=()=>{d.remove();resume?.();if(b.isConnected)b.focus({preventScroll:true});};
 document.body.append(d);d.showModal();
}
const version=()=>'<span class="versionStamp">'+esc(W.version)+'</span>';
function menuList(source,actions){
 if(W.readingReferences&&source.closest('#novel,#bookReader')){
   actions=[...actions.slice(0,-1),...W.readingReferences(source),...actions.slice(-1)];
 }
 if(W.applyPreference)actions=[[label(),()=>pickPreference(source,'names')],...actions];
 const resume=source.closest('dialog')?.holdPicker?.();
 let next;
 choose(source,menuLabel(),actions.map(([name],i)=>[i,name]),null,i=>{next=actions[i][1];},
   {kind:'navList',finish:()=>{resume?.();next?.();}});
}
// Keep navigation above a native dialog. Regular campaign sheets are below it.
function dialogMenu(button){
 const d=button.closest('dialog');
 const extra=Array.from(d.querySelectorAll('header button[data-side]:not([data-side=close])'))
   .filter(b=>!b.hidden&&!b.disabled).map(b=>[b.textContent,()=>b.click()]);
 const reader=document.querySelector('#bookReader[open]'),story=document.querySelector('#novel[open]');
 if(!d.matches('.relay,.passDuel,.operaRecap,.hareFilm')&&!document.querySelector('#modal.theatre')){
   if(!reader&&W.readChapter)extra.push([L('Read the novel','원작 읽기'),()=>W.readChapter()]);
   if(!story&&W.watchNovel)extra.push([L('Story mode','이야기 모드'),()=>W.watchNovel(button)]);
 }
 menuList(button,[
  ...extra,
  [L('Main menu','메인 메뉴','主選單','メインメニュー'),leave]
 ]);
}
function choices(items,current,kind){
 const tile=([id,name,note],i)=>
   '<button type="button" data-index="'+i+'" aria-pressed="'+(current===id)+'"><span>'+esc(name)+'</span>'+
   (note?'<small>'+esc(note)+'</small>':'')+'</button>';
 if(kind!=='nameGrid')return items.map(tile).join('');
 const cell=id=>{
   const index=items.findIndex(row=>row[0]===id);
   return index<0?'':tile(items[index],index).replace('<button ','<button data-script="'+id+'" ');
 };
 return '<div class="scriptHeading">'+L('Script','문자','文字','文字')+'</div>'+
  '<div class="scriptHeading">'+L('Latinized','로마자 표기','羅馬字','ローマ字')+'</div>'+
  ['hanja','zh','hanzi','hangul','ko','kanji','ja','th','thl','vi','auto'].map(cell).join('');
}
function choose(source,title,items,current,accept,{kind='',hint='',finish}={}){
 const d=document.createElement('dialog');
 d.className='choiceList '+kind;
 d.setAttribute('aria-label',title);
 d.innerHTML='<header><h2>'+esc(title)+'</h2><button type="button" class="navKey navBack">'+back()+'</button></header>'+
  (hint?'<p>'+esc(hint)+'</p>':'')+'<main>'+choices(items,current,kind)+'</main>';
 if(kind==='navList'){
   d.querySelector('h2').insertAdjacentHTML('beforeend',version());
   d.querySelector('main').insertAdjacentHTML('afterbegin',W.screenButton(true));
 }
 const active=d.querySelector('[aria-pressed=true]');
 d.onkeydown=e=>e.stopPropagation();
 d.onclick=e=>{
  e.stopPropagation();
  const b=e.target.closest('button');
  if(!b){if(e.target===d&&e.clientX>=d.getBoundingClientRect().left&&e.clientX<=d.getBoundingClientRect().right&&e.clientY>=d.getBoundingClientRect().top&&e.clientY<=d.getBoundingClientRect().bottom)return;
   if(e.target!==d)return;
  }
  d.close();
  if(b?.hasAttribute('data-index'))accept(items[+b.dataset.index][0]);
 };
 d.onclose=()=>{
   d.remove();finish?.();
   if(kind!=='navList'&&source.isConnected)source.focus({preventScroll:true});
 };
 document.body.append(d);d.showModal();
 if(active){active.focus({preventScroll:true});active.scrollIntoView({block:'nearest'});}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-pick]');
 if(!b)return;
 const k=b.dataset.pick;
 if(k==='help'){e.stopPropagation();readingHelp(b);return;}
 if(k==='menu'){
   e.stopPropagation();
   const owner=b.closest('dialog,#box,#home,#setup,.collectionNav,.bookbar');
   if(owner?.openMenu)owner.openMenu(b);
   else if(owner?.matches('dialog')&&!W.setReading)dialogMenu(b);
   else if(W.openMenu)W.openMenu(b);
   else{
     const go=href=>()=>location.assign(href);
     menuList(b,[
       [L('Films & photos','영상과 사진','影片與照片','映像と写真'),go('media.html#films')],
       [L('Museum','박물관','博物館','博物館'),go('gallery.html')],
       [L('Game guide','게임 안내','遊戲指南','ゲームガイド'),go('./?explore=1')],
       [L('Main menu','메인 메뉴','主選單','メインメニュー'),go('./?title=1')]
     ]);
   }
   return;
 }
 if(k!=='names'&&k!=='language')return;
 e.stopPropagation();
 pickPreference(b,k);
},true);
function nameOptions(host){
 const items=scripts(),sample=W.scenarios?.['three-kingdoms']?.generals.find(g=>g.id==='zhangfei')?.name;
 if(sample)for(const item of items)item[2]=sample[item[0]]||item[2];
 return items;
}
// Both choices take effect in place. Switching languages must leave the
// second control and the way back to English visible without reopening.
function startPreferences(host){
 const d=document.createElement('dialog');
 d.className='choiceList nameGrid startPreferences';
 d.setAttribute('aria-label',languageTitle);
 d.innerHTML='<header><h2 lang="en">'+languageTitle+'</h2><button type="button" class="navKey navBack"></button></header><main></main>';
 const main=d.querySelector('main'),ui=languages;
 let forms;
 function render(){
   forms=nameOptions(host);
   d.querySelector('.navBack').textContent=back();
   main.innerHTML='<section role="group" aria-label="Language" class="uiChoices">'+choices(ui,W.codeOf(W.ui))+'</section>'+
     '<h3 id="scriptTitle">'+L('Character names','인물 이름')+'</h3>'+
     '<section role="group" aria-labelledby="scriptTitle" class="nameChoices">'+choices(forms,W.lang,'nameGrid')+'</section>';
 }
 d.onclick=e=>{
   e.stopPropagation();
   const b=e.target.closest('button');
   if(b?.classList.contains('navBack'))return d.close();
   if(!b){
     if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}
     return;
   }
   const script=b.hasAttribute('data-script'),index=+b.dataset.index;
   const pos=main.scrollTop;
   W.applyPreference(script?'names':'language',(script?forms:ui)[index][0]);
   render();main.scrollTop=pos;
   main.querySelector((script?'.nameChoices':'.uiChoices')+' [aria-pressed=true]')?.focus({preventScroll:true});
 };
 d.onkeydown=e=>e.stopPropagation();
 d.onclose=()=>{d.remove();host.querySelector('[data-pick=language]')?.focus({preventScroll:true});};
 // Chinese and Japanese words may still be on their way when the button is tapped.
 W.afterWords=()=>{if(d.open)render()};
 render();document.body.append(d);d.showModal();
 main.querySelector('.uiChoices [aria-pressed=true]')?.focus({preventScroll:true});
}
function pickPreference(b,k){
 const host=b.closest('dialog,#box,#game,.bookbar,#home,#setup,.collectionNav');
 if(k==='language'&&host?.id==='home')return startPreferences(host);
 const finish=host?.holdPicker?.();
 const episode=!!W.setReading||!!document.querySelector('.collectionNav');
 const isName=k==='names';
 const options=isName?nameOptions(host):languages;
 if(episode&&isName)options.unshift(['auto',L('Match language','언어에 맞추기','跟隨語言','言語に合わせる')]);
 choose(b,isName?label():languageTitle,options,
   isName?(episode?W.nameStyle:W.lang):(episode?W.readingMode:W.codeOf(W.ui)),value=>{
    W.applyPreference(k,value);
    if(isName){
      for(const view of document.querySelectorAll('dialog[open]'))view.refreshNames?.(view===host);
    }
    const replacement=host?.querySelector('[data-pick="'+k+'"]');
    if(!b.isConnected)replacement?.focus({preventScroll:true});
   },{finish,kind:isName?'nameGrid':'',hint:host?.nameHint?.()});
}
function leave(){
 const parentDialog=window.frameElement?.closest('dialog#excursion');
 if(parentDialog)parentDialog.close();
 else location.assign('./?title=1');
}
W.nav={back,names,menu,help,menuIcon,menuList,version,language,trigger,choose,leave};
})(window.WARFARE);
