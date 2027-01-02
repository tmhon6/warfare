// The object IDs, order and museum records stay unchanged across filters.
(function(W){
'use strict';
const $=s=>document.querySelector(s),bar=$('.collectionNav'),grid=$('.objects');
const filter=$('#filter'),museum=$('#museum'),fav=$('#favorites'),save=$('#save');
const dialog=$('#artifact'),info=$('#collectionInfo');
const prefs='tiger:reading:v2',listKey='art-shortlist-1';
const defaults={en:'zh',ko:'hangul',tw:'hanja',cn:'hanzi',ja:'kanji'};
const byUi=()=>defaults[W.codeOf(W.ui)];
const tags={vi:'vi',th:'th',thl:'th-Latn',hangul:'ko',ko:'ko-Latn',kanji:'ja',ja:'ja-Latn',zh:'zh-Latn',hanja:'zh-Hant',hanzi:'zh-Hans'};
const key=i=>rows[i][1]+'-'+rows[i][2];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let picks=new Set(),only=false,visible=[],opened=[],current=-1;
function restore(){
 let pair;
 try{pair=JSON.parse(localStorage.getItem(prefs));}catch{}
 const browser=/^ko/i.test(navigator.language)?'ko':/^ja/i.test(navigator.language)?'ja':/^zh/i.test(navigator.language)?(/tw|hant|hk|mo/i.test(navigator.language)?'tw':'cn'):'en';
 const code=Object.hasOwn(defaults,pair?.[0])?pair[0]:browser;
 W.ui=W.uiOf(code);
 W.nameStyle=Object.hasOwn(tags,pair?.[1])?pair[1]:'auto';
 W.lang=W.nameStyle==='auto'?byUi():W.nameStyle;
 try{picks=new Set(JSON.parse(localStorage.getItem(listKey)||'[]'));}catch{}
}
restore();
const L=(en,ko)=>W.say(en,ko);
document.documentElement.lang=W.ui;
const title=L('Museum','박물관'),about=L('About','소개');
document.title=W.brandFor(W.lang,W.ui,true).full+' · '+title;
const star='<svg class="star" aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 3 6.5 7 1-5.1 5 1.2 7-6.1-3.4-6.1 3.4 1.2-7-5.1-5 7-1Z"/></svg>';
const arrow=right=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="'+(right?'M9 5l7 7-7 7':'M15 5l-7 7 7 7')+'"/></svg>';
const labels=[
 ['Watchtower with archers','궁수가 있는 망루'],['Granary tower','곡창 누각'],['Well and bucket','두레박이 있는 우물'],['Central watchtower','중앙 망루'],
 ['Watchtower and court','앞뜰이 있는 망루'],['Courtyard house','뜰이 있는 집'],['Ram pen and rider','양 우리와 기마상'],['Model house','집 모형'],
 ['Kneeling attendant','무릎 꿇은 시종'],['Mirror with four animals','사신 무늬 거울'],['Mill','맷돌'],['Model mill','맷돌 모형'],
 ['Duck pond','오리 연못'],['Crossbow trigger','쇠뇌 방아쇠'],['Crossbow trigger','쇠뇌 방아쇠'],['Halberd blade','극의 날'],
 ['Sword blade','검날'],['Dragon head finial','용머리 장식'],['Pole end','장대 끝 장식'],['Model granary','곡창 모형'],
 ['Watchtower','망루'],['Standing horse','서 있는 말'],['Chariot canopy shaft','마차 덮개 기둥'],['Chariot procession','마차 행렬 부조'],
 ['Tomb doorway tile','무덤 문인방 벽돌'],['Drum handle','북 손잡이'],['Four-lobed mirror','네 잎 무늬 거울'],['Walking tiger','걷는 호랑이'],
 ['Mirror with linked arcs','연호 무늬 거울'],['Sword','검'],['Horse','말'],['Two wild horses','야생마 한 쌍'],
 ['Horse’s head','말 머리'],['White Tiger mirror','백호 무늬 거울'],['Scabbard tip','칼집 끝 장식'],['Tiger and boar relief','호랑이와 멧돼지 부조'],
 ['Granary urn','곡식 저장 항아리'],['Dragon relief','용 부조'],['Dog','개'],['Granary','곡창'],
 ['Dragon-head well','용머리 장식 우물'],['Two-story building','이층 건물'],['Tower upper story','누각 위층'],['Mastiff','마스티프'],
 ['Shed with grain mill','맷돌이 있는 헛간'],['Model stove','아궁이 모형'],['Board game player','놀이하는 사람'],['Sheep shed','양 우리'],
 ['Pigsty with tower','누각이 있는 돼지우리'],['Human-shaped lamp','사람 모양 등잔'],['Incense burner','향로'],['TLV mirror','규구문 거울']
];
const name=i=>L(...labels[i]);
function word(id){
 const s=W.lang,t=terms[id],extra=s==='ja'?t.kanji:['hangul','zh','ko'].includes(s)?t.hanja:'';
 return (t[s]||t.zh)+(extra?' ('+extra+')':'');
}
const caption=i=>'<span class="study" lang="'+tags[W.lang]+'">'+esc(word(i+1))+'</span>';
function dateLine(i){
 const raw=rows[i][5]+' '+rows[i][4];
 const era=raw.includes('Eastern Han')?'east':raw.includes('Western Han')?'west':raw.includes('Han dynasty')?'han':raw.includes('Zhou dynasty')?'zhou':null;
 const date=rows[i][4].replace(/^(Eastern Han|Western Han|Han|Zhou) dynasty,?\s*/,'').replace(/^\((.+)\)$/,'$1');
 return [era&&word(era),date].filter(Boolean).join(' · ');
}
function pin(i){
 return '<button type="button" class="pin" data-favorite="'+i+'" aria-label="'+esc(L('Favorite ','즐겨찾기 · ')+name(i))+'" aria-pressed="'+picks.has(key(i))+'">'+star+'</button>';
}
function header(el,text,back){
 el.innerHTML=W.nav.menu()+'<b>'+esc(text)+'</b><button type="button" class="navKey navBack">'+(el===bar?W.nav.back():title)+'</button>';
 el.querySelector('.navBack').onclick=back;
}
header(bar,title,()=>W.nav.leave());
header(dialog.querySelector('header'),'',()=>dialog.close());
header(info.querySelector('header'),about,()=>info.close());
$('#prev').innerHTML=arrow(false)+L('Previous','이전');
$('#next').innerHTML=L('Next','다음')+arrow(true);
$('#paint').setAttribute('aria-label',L('Ink illustration','수묵화'));
$('#about').textContent=about;
$('#about').onclick=()=>info.showModal();
info.querySelector('section').innerHTML='<h2>'+L('From clay to ink','유물과 수묵화')+'</h2><p>'+
 L('Most of these 52 objects date to the Han dynasty. The Zhou drum handle is here for comparison.','세 박물관에서 모은 유물 52점은 대부분 한대의 것입니다. 주나라의 북 손잡이도 함께 비교해 보세요.')+
 '</p><img src="art/ink-han.png" loading="lazy" alt="'+L('Watchtower, granary and well','망루, 곡창, 우물')+'"><p>'+
 L('The first three objects inspired the game’s watchtower, granary and well. Open any of the three to see its ink illustration beside the photograph. The colors and ribbons are artistic choices.','첫 세 유물은 게임 속 망루와 곡창, 우물의 모델입니다. 이 세 유물은 열면 사진과 수묵화가 나란히 보입니다. 색과 장식은 상상으로 더했습니다.')+
 '</p><a href="media/Museum-Photos.pdf" target="_blank" rel="noopener">'+L('All photos · PDF','사진 모음 · PDF')+'</a>'+
 '<p>'+L('The three museums offer these photographs under CC0. Favorites are saved in this browser when storage is available. Save list downloads a text file.','세 박물관은 이 사진을 CC0로 공개했습니다. 즐겨찾기는 브라우저에 저장되며 목록을 텍스트 파일로 내려받을 수 있습니다.')+'</p>'+
 '<p>'+L('Photo sheets','사진 모음')+'</p><a href="media/Han-Met.jpg" download>Met</a><a href="media/Han-Cleveland.jpg" download>Cleveland</a><a href="media/Han-Chicago.jpg" download>Chicago</a><br>'+
 '<a href="https://www.metmuseum.org/policies/image-resources" target="_blank" rel="noopener">The Met ↗</a>'+
 '<a href="https://www.clevelandart.org/open-access" target="_blank" rel="noopener">Cleveland Museum of Art ↗</a>'+
 '<a href="https://www.artic.edu/open-access/open-access-images" target="_blank" rel="noopener">Art Institute of Chicago ↗</a>';
filter.setAttribute('aria-label',L('Subject','주제'));
museum.setAttribute('aria-label',title);
filter.add(new Option(L('All subjects','모든 주제'),''));
[L('Towers & buildings','건축과 누각'),L('Grain & water','곡식과 물'),L('Horses & animals','말과 동물'),L('Arms & equipment','무기와 장비'),L('Life & symbols','생활과 상징')].forEach((v,i)=>filter.add(new Option(v,i)));
for(const [value,text] of [['',L('All museums','모든 박물관')],['Met',L('The Met','메트로폴리탄')],['CMA',L('Cleveland','클리블랜드')],['AIC',L('Chicago','시카고')]])museum.add(new Option(text,value));
save.textContent=L('Save list','목록 저장');
function counts(){
 $('#count').textContent=L(visible.length+(visible.length===1?' object':' objects'),visible.length+'점');
 fav.innerHTML=star+L('Favorites','즐겨찾기')+(picks.size?' '+picks.size:'');
 fav.setAttribute('aria-pressed',only);
 save.hidden=!picks.size;
}
function render(){
 visible=[];
 const category=i=>{const k=groups.findIndex(g=>g.includes(i));return k<0?4:k;};
 const grouped=!filter.value&&!only;
 const sections=Array.from({length:6},()=>[]);
 rows.forEach((r,i)=>sections[grouped&&i<3?0:category(i)+1].push(i));
 grid.innerHTML=sections.map((section,j)=>{
   const cards=section.map(i=>{
   const [src,m]=rows[i];
   const group=j-1;
   if((only&&!picks.has(key(i)))||(filter.value&&Number(filter.value)!==group)||(museum.value&&museum.value!==m))return '';
   visible.push(i);
   return '<article><button type="button" class="artOpen" data-view="'+i+'"><span class="frame"><img loading="lazy" src="'+src+'" alt=""></span>'+
     '<span class="artName">'+esc(name(i))+'</span>'+caption(i)+'</button>'+pin(i)+'</article>';
   }).join('');
   return cards&&grouped?'<h2 class="collectionTitle">'+(j?filter.options[j].text:L('Photo and ink','사진과 수묵화'))+'</h2>'+cards:cards;
 }).join('')||'<div class="empty">'+(only&&!picks.size?L('Tap a star to save an object here.','별을 눌러 유물을 저장하세요.'):L('No objects match these filters.','조건에 맞는 유물이 없습니다.'))+
   '<button id="reset">'+L('See all objects','전체 보기')+'</button></div>';
 counts();
}
// Bounds in the original photos and the three 512 × 1024 ink panels.
// Match the top and foot of each object. The margins differ on every plate.
const studies=[
 // photo width, height, top, visible height, ink top, visible height
 [468,624,49,528,84,812],
 [496,624,49,538,162,720],
 [460,625,36,553,132,760]
];
function pairSize(i){
 const [w,h,top,size,inkTop,inkSize]=studies[i];
 const ratio=size/inkSize,inkWidth=512*ratio,style=$('#pair').style;
 style.setProperty('--fit',(100*h/(w+inkWidth))+'cqw');
 style.setProperty('--photo-w',w/h);
 style.setProperty('--ink-w',inkWidth/h);
 style.setProperty('--ink-offset',(100*(top-inkTop*ratio)/h)+'%');
 style.setProperty('--plate',i*50+'%');
}
function compare(on){
 $('#compare').textContent=on?L('Photo only','사진만 보기'):L('Compare','비교');
 $('#compare').setAttribute('aria-pressed',on);
 $('#paint').hidden=!on;
 $('#pair').classList.toggle('comparing',on);
}
function detail(i){
 current=i;
 const pos=opened.indexOf(i),[src,m,id,original,date,period,acc,credit,url,image,license]=rows[i];
 dialog.setAttribute('aria-label',name(i));
 dialog.querySelector('header b').textContent=(pos+1)+' / '+opened.length;
 $('#prev').disabled=pos===0;$('#next').disabled=pos===opened.length-1;
 $('#photo').src=src;$('#photo').alt=original;
 const paired=!!studies[i];
 $('#compare').hidden=!paired;
 if(paired)pairSize(i);
 compare(paired);
 const panel=dialog.querySelector('.objectText');
 const clues=[
   L('Look for the archers under the eaves. Compare the platform with the tower used in the game.','처마 밑의 궁수를 찾아보세요. 망루의 발판을 게임 속 그림과 비교해 보세요.'),
   L('The model raises the grain store off the ground. Look for its supports in the ink drawing.','곡식을 지면에서 띄워 두는 구조입니다. 그림에서도 받침대를 찾아보세요.'),
   L('Find the bucket, then follow its rope up to the frame. Compare it with the well in the ink drawing.','두레박에서 줄을 따라 위쪽 틀을 찾아보세요. 수묵화 속 우물과 비교해 보세요.')
 ];
 panel.innerHTML='<div class="objectHeading"><div><h2>'+esc(name(i))+'</h2>'+caption(i)+'</div>'+pin(i)+'</div>'+
    (clues[i]?'<p>'+clues[i]+'</p>':'')+'<p>'+esc(dateLine(i))+'</p><a target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(museums[m])+' ↗</a>'+
    '<details><summary>'+L('Museum record & credits','소장 정보와 출처')+'</summary><p>'+esc(original)+'</p><p>'+
    esc([period,date].filter(Boolean).join(' · '))+'</p><small>'+esc([acc,credit,license].filter(Boolean).join(' · '))+'</small></details>';
 if(!dialog.open)dialog.showModal();
 panel.scrollTop=dialog.scrollTop=0;
}
let fromArt=false;
W.compareStudies=()=>{fromArt=true;opened=studies.map((_,i)=>i);detail(0);};
function step(dir){
 const i=opened[opened.indexOf(current)+dir];
 if(i!==undefined)detail(i);
}
$('#prev').onclick=()=>step(-1);
$('#next').onclick=()=>step(1);
$('#compare').onclick=()=>compare($('#paint').hidden);
dialog.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1);}
};
dialog.onclose=()=>{
 if(fromArt){fromArt=false;$('#exhibit [data-entry="0"]')?.focus({preventScroll:true});return;}
 const b=grid.querySelector('[data-view="'+current+'"]');
 if(b){b.focus({preventScroll:true});b.scrollIntoView({block:'nearest'});}
 else fav.focus({preventScroll:true});
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='reset'){only=false;filter.value=museum.value='';render();filter.focus();}
 if(b.dataset.view!=null){opened=visible.slice();detail(+b.dataset.view);}
 if(b.dataset.favorite!=null){
   const i=+b.dataset.favorite,k=key(i);
   if(picks.has(k))picks.delete(k);else picks.add(k);
   try{localStorage.setItem(listKey,JSON.stringify([...picks]));}catch{}
   for(const pin of document.querySelectorAll('[data-favorite="'+i+'"]'))pin.setAttribute('aria-pressed',picks.has(k));
   if(only){render();if(!dialog.open)fav.focus({preventScroll:true});}else counts();
 }
});
filter.onchange=museum.onchange=render;
fav.onclick=()=>{only=!only;render();};
save.onclick=()=>{
 const picked=rows.map((r,i)=>picks.has(key(i))?[i+1,name(i),word(i+1),r[3],r[1],r[2],r[9]].join(' · '):'').filter(Boolean);
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([picked.join('\n')],{type:'text/plain'}));a.download='Hidden-Tiger-Picks.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
W.applyPreference=(kind,value)=>{
 if(kind==='language'){
  const code=W.uiOf(value)?value:'en';
  try{localStorage.setItem(prefs,JSON.stringify([code,W.nameStyle]));}catch{}
  return location.reload();
 }
 W.nameStyle=value;W.lang=value==='auto'?byUi():value;
 try{localStorage.setItem(prefs,JSON.stringify([W.codeOf(W.ui),value,'match']));}catch{}
 render();if(dialog.open)detail(current);W.refreshExhibit?.();
};
window.addEventListener('pageshow',e=>{if(e.persisted){restore();render();if(dialog.open)detail(current);W.refreshExhibit?.();}});
render();
})(window.WARFARE);
