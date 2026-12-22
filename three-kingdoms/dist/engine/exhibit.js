// The catalogue owns its filters, favorites and object navigation. Keep them
// mounted while visitors switch between the other parts of the collection.
(function(W){
'use strict';
const $=s=>document.querySelector(s),L=(en,ko)=>W.ui==='ko'?ko:en;
W.local??=L;
const rooms={objects:L('Artifacts','유물'),opera:L('Opera art','경극 그림'),films:L('Films','영상'),art:L('Game art','게임 그림')};
const exhibit=$('#exhibit'),view=$('#showcase'),contents=view.querySelector('article');
const cast=[
 ['zhangfei','張飛','jangbi',42,'He guards the bridge alone so the people behind him can escape.','홀로 다리를 지키며 뒤따르는 이들이 피할 시간을 법니다.'],
 ['guanyu','關羽','guanyu',5,'He rides out to fight and returns before his cup of wine has cooled.','적장과 맞서 싸우고 술잔이 식기도 전에 돌아옵니다.'],
 ['caocao','曹操','caocao',30,'He leads a night raid on the enemy grain depot.','밤중에 적의 군량 창고를 기습합니다.'],
 ['zhaoyun','趙雲',5,41,'He rides back through the fighting to find a missing child.','잃어버린 아이를 찾아 전장으로 다시 뛰어듭니다.'],
 ['lubu','呂布',6,5,'Three sworn brothers challenge this rider at the pass.','관문에서 세 의형제의 도전을 받습니다.'],
 ['zhugeliang','諸葛亮',7,46,'He sends straw-covered boats into the mist to collect arrows.','안개 속에 짚을 두른 배를 띄워 화살을 모읍니다.'],
 ['zhouyu','周瑜',8,49,'He commands the fleet as the fire ships approach the enemy.','불붙은 배가 적군에 다가갈 때 함대를 지휘합니다.'],
 ['sunquan','孫權',2,44,'His advisers disagree. The decision to fight on the river is his.','신하들의 의견이 갈리자 강에서 싸울지 직접 결정합니다.'],
 ['dianwei','典韋',1,16,'He holds the camp gate during a night attack.','한밤중 기습을 받은 진영의 문을 지킵니다.'],
 ['jiangwei','姜維',0,93,'He sees through a trick and sets a trap of his own.','상대의 계책을 간파하고 오히려 덫을 놓습니다.'],
 ['masu','馬謖',3,95,'He takes high ground, leaving his army cut off from water.','높은 곳에 진을 쳤다가 물길이 끊깁니다.'],
 ['zhanghe','張郃',4,95,'He surrounds the high ground and cuts off the water supply.','고지를 포위하고 물 공급을 끊습니다.']
];
const clips=[
 ['Tianshui-Intro','Gate-Poster',93,'The silent gate','고요한 성문','A scout sees an empty gate. Should the army advance?','정찰병이 비어 있는 성문을 보았습니다. 진군해도 될까요?','intro'],
 ['Jieting-Intro','Grain-Poster',95,'The last crossing','마지막 나루','A grain convoy faces a dangerous crossing.','군량을 실은 수송대가 위험한 나루를 건넙니다.','crossing'],
 ['Hidden-Tiger-Gameplay','Changban-Defense',42,'Hold the bridge','다리를 지켜라','Stop the riders until the last group gets across.','마지막 무리가 건널 때까지 기병을 막으세요.','changban'],
 ['Jieting-Convoy','Jieting-Defense',95,'Defend the carts','수레를 지켜라','Watch when the player raises the shield.','방패를 올리는 순간을 눈여겨보세요.','convoy']
];
// The game portraits are original. Link the stage studies separately.
const catalog='https://www.beijingopera.org/';
const patterns={zhangfei:'045-zhang-fei',guanyu:'028-guan-yu',caocao:'004-cao-cao',
 dianwei:'008-dian-wei',jiangwei:'108-jiang-wei',masu:'110-ma-su',zhanghe:'046-zhang-he'};
const external=(href,text)=>'<a class="artSource" href="'+href+'" target="_blank" rel="noopener noreferrer">'+text+' ↗</a>';
const catalogLink=()=>external(catalog+L('en/',''),L('He Yongquan’s Peking opera catalogue','허융취안의 경극 검보 도록'));
function source(id){
 const slug=patterns[id];
 if(!slug)return catalogLink();
 const url=catalog+(id==='caocao'||id==='jiangwei'?L('en/',''):'')+'masks/07-'+slug+'/';
 return external(url,L('See the stage design by He Yongquan','허융취안의 경극 분장 보기'));
}
const stills=[
 ['ink-han.png',L('From clay to ink','유물과 수묵화'),L('Three models from the Han dynasty','한나라 모형 유물 세 점'),
   ()=>L('A watchtower, a granary and a well supplied the shapes for these drawings. The archer under the eaves comes from the clay tower. The blue ribbons and glint of water belong to the game.',
   '한나라 망루, 곡창, 우물 모형을 보고 그렸습니다. 처마 밑의 궁수는 실제 모형에도 있습니다. 푸른 리본과 물 위의 빛은 게임에서 더했습니다.')],
 ['Changban-JP1115.jpg',L('Changban Bridge','장판교'),L('Utagawa Kuniyoshi · 1852','우타가와 구니요시 · 1852년'),
   ()=>L('Look for '+who(0)+' on the bridge, spear in hand. Kuniyoshi spreads the pursuing army across three sheets, making one rider seem large enough to stop them all. This Japanese woodblock print retells a battle fought in 208.',
   '다리 위에서 창을 든 '+who(0)+'의 모습을 찾아보세요. 구니요시는 석 장의 종이에 추격군을 펼쳐 그려 기마 장수 한 명이 모두를 막아설 듯 보이게 했습니다. 208년의 전투를 그린 일본 목판화입니다.')],
 ['redhare.webp',L('Red Hare','적토마'),L('The courier’s ride','급보를 전하는 말'),
   ()=>L('The mane streams back in the same direction as the ridges. Follow those slanting brushstrokes from the mist to the horse’s chest to see how the picture suggests a gallop.',
   '산등성이를 따라 말갈기가 뒤로 흩날립니다. 안개에서 말의 가슴까지 비스듬한 붓질을 따라가면 달리는 기세가 느껴집니다.')],
 ['gorge.webp',L('The mountain road','산길'),L('A narrow crossing','좁은 다리'),
   ()=>L('The bridge is the only straight line between the steep slopes. Imagine moving a column of grain carts across it. Where would you post a lookout?',
   '가파른 산비탈 사이에 다리만 곧게 뻗어 있습니다. 군량 수레가 줄지어 다리를 건넌다면 어디에 보초를 세울까요?')],
 ['river.webp',L('Light on the river','강 위의 빛'),L('A fleet’s point of view','수군의 시선'),
   ()=>L('The viewpoint sits low on the water. A trail of gold leads your eye between the two banks. This is the approach to a river battle before the first ships appear.',
   '수면 가까이에서 바라본 강입니다. 금빛 물결이 양쪽 강둑 사이로 시선을 이끕니다. 수전이 시작되기 전, 아직 배가 보이지 않는 순간입니다.')],
 ['pass.webp',L('Beyond the pass','관문 너머'),L('Ink mountains and a red sun','먹빛 산과 붉은 해'),
   ()=>L('Each ridge is paler than the one in front. The layers make the valley feel deep while leaving the foreground clear for the armies.',
   '멀리 있는 산일수록 먹빛이 옅어집니다. 산이 겹겹이 쌓여 골짜기가 깊어 보이고 앞쪽에는 군대가 들어설 자리가 남습니다.')]
];
const chapter=n=>L('Chapter '+n,'제'+n+'회');
const names=new Map(W.castIndex.map(([,forms])=>[forms[2],forms]));
const who=i=>names.get(cast[i][1])[['zh','hangul','hanja','hanzi','kanji','ko','ja'].indexOf(W.lang)]||cast[i][1];
const face=i=>{
 const slot=cast[i][2];
 return typeof slot==='number'?'<span class="faceTile" style="background-position:'+slot%3*50+'% '+Math.floor(slot/3)*50+'%"></span>':
   '<span class="faceTile soloInk '+slot+'" style="background-image:url(art/'+slot+'.webp)"></span>';
};
const entry=(i,picture,name,note='')=>'<button class="artOpen" data-entry="'+i+'">'+picture+'<span class="artName">'+name+'</span><span class="study">'+note+'</span></button>';
const heading=text=>'<h2 class="collectionTitle">'+text+'</h2>';
const pic=src=>'<img loading="lazy" src="'+src+'" alt="">';
const nav=$('#rooms');
nav.setAttribute('aria-label',L('Collections','전시실'));
nav.innerHTML=Object.entries(rooms).map(([id,label])=>'<button data-room="'+id+'">'+label+'</button>').join('');
let room=Object.hasOwn(rooms,location.hash.slice(1))?location.hash.slice(1):'objects',active=0,quiz;
const remembered={};
function switchRoom(id){
 remembered[room]=window.scrollY;room=id;quiz=null;
 render();window.scrollTo(0,remembered[id]||0);
}
function render(){
 for(const el of nav.children)el.setAttribute('aria-pressed',el.dataset.room===room);
 $('#collection').hidden=room!=='objects';exhibit.hidden=room==='objects';
 if(room==='opera'){
   exhibit.innerHTML='<section class="showIntro"><div><h2>'+L('Faces of the novel','소설 속 얼굴들')+'</h2><p>'+
     L('These game portraits borrow the bold colors and shapes of Chinese opera. Tap a face to see the character’s role in the novel.','중국 경극의 선명한 색과 무늬를 살린 게임 초상화입니다. 얼굴을 눌러 소설 속 역할을 살펴보세요.')+
     '</p>'+catalogLink()+'</div><button data-quiz>'+L('Guess the character','인물 맞히기')+'</button></section>'+
     '<div class="objects portraits">'+cast.map(([id,,slot,ch],i)=>entry(i,face(i),who(i),W.characterRole(id))).join('')+'</div>';
 }else if(room==='films'){
   exhibit.innerHTML='<div class="movies">'+clips.map(([file,poster,ch,en,ko],i)=>
    (i%2?'':heading(i===0?L('Chapter films','소설 장면'):L('Gameplay','플레이 영상')))+
    entry(i,'<span class="poster">'+pic('media/'+poster+'.jpg')+'<i aria-hidden="true">▶</i></span>',L(en,ko),chapter(ch)+(i<2?' · CC':''))).join('')+'</div>';
 }else if(room==='art'){
   exhibit.innerHTML='<div class="objects studies">'+stills.map(([src,title,note],i)=>
    (i===0?heading(L('Art and history','그림과 역사')):i===2?heading(L('Game illustrations','게임 삽화')):'')+
    entry(i,'<span class="frame">'+pic('art/'+src)+'</span>',title,note)).join('')+'</div>';
 }
}
nav.onclick=e=>{const el=e.target.closest('[data-room]');if(el)switchRoom(el.dataset.room);};
const button=(id,label)=>'<button data-move="'+id+'">'+label+'</button>';
function frame(title){
 view.setAttribute('aria-label',title);
 view.querySelector('header').innerHTML=W.nav.menu()+'<b>'+title+'</b><button type="button" class="navKey navBack">'+L('Museum','박물관')+'</button>';
 view.querySelector('.navBack').onclick=()=>view.close();
 if(!view.open)view.showModal();
 view.scrollTop=0;
}
function show(i){
 active=i;quiz=null;
 const total=room==='opera'?cast.length:room==='art'?stills.length:clips.length;
 frame(rooms[room]+' · '+(i+1)+' / '+total);
 const steps='<footer>'+button((i+total-1)%total,L('‹ Previous','‹ 이전'))+button((i+1)%total,L('Next ›','다음 ›'))+'</footer>';
 if(room==='opera'){
   const [id,key,,ch,en,ko]=cast[i];
   contents.innerHTML='<div class="stagePortrait">'+face(i)+'</div><div class="stageDesc"><small>'+W.characterRole(id)+' · '+chapter(ch)+'</small><h2>'+who(i)+(key===who(i)?'':' <em>'+key+'</em>')+'</h2><p>'+L(en,ko)+'</p>'+source(id)+W.armory.card(id)+'</div>'+steps;
 }else if(room==='films'){
   const [file,poster,ch,en,ko,why,kr,scene]=clips[i];
   contents.innerHTML='<video playsinline controls autoplay poster="media/'+poster+'.jpg" src="media/'+file+'.mp4">'+
    (i<2?'<track kind="captions" label="English" srclang="en" src="media/'+file+'.vtt">':'')+'</video>'+
    '<div class="stageDesc"><small>'+chapter(ch)+'</small><h2>'+L(en,ko)+'</h2><p>'+L(why,kr)+'</p><div class="filmLinks"><a href="./?scene='+scene+'">'+L('Play in game','게임 열기')+'</a><a download href="media/'+file+'.mp4">'+L('Save video','영상 저장')+'</a></div></div>'+steps;
 }else{
   const [src,title,note,description]=stills[i];
   const more=i===0?'<button class="studyObjects">'+L('Compare with the artifacts','유물과 비교하기')+'</button>':
     i===1?'<p class="printCredit">The Metropolitan Museum of Art, New York · Gift of Harold de Raasloff, 1918 · JP1115.4a–c · Public Domain</p>'+
       external('https://www.metmuseum.org/art/collection/search/893320',L('View The Met’s record','메트로폴리탄 미술관 소장 정보')):'';
   contents.innerHTML='<a href="art/'+src+'" target="_blank" rel="noopener"><img class="still" src="art/'+src+'" alt="'+title+'"></a>'+
     '<div class="stageDesc"><small>'+note+'</small><h2>'+title+'</h2><p>'+description()+'</p>'+more+'</div>'+steps;
 }
}
function round(){
 const i=quiz.order[quiz.at];
 if(quiz.at>=5){
   frame(L('Result','결과'));
   contents.innerHTML='<section class="score"><h2>'+quiz.points+' / 5</h2><p>'+L('You matched '+quiz.points+' of 5 portraits on the first try.','다섯 명 중 '+quiz.points+'명을 첫 시도에 맞혔습니다.')+'</p>'+button('again',L('Play again','다시 도전'))+'</section>';return;
 }
 frame(L('Round ','문제 ')+(quiz.at+1)+' / 5');
 const [,key,,ch,en,ko]=cast[i],solved=quiz.done;
 contents.innerHTML='<div class="stagePortrait">'+face(i)+'</div><div class="stageDesc"><small>'+chapter(ch)+'</small><p>'+L(en,ko)+'</p><div class="answers">'+
 (solved?'<h2>'+who(i)+'</h2>'+button('next',quiz.at===4?L('See score','결과 보기'):L('Next ›','다음 ›')):
 quiz.choices.map(j=>'<button data-guess="'+j+'" '+(quiz.missed.has(j)?'disabled':'')+'>'+who(j)+'</button>').join(''))+
 '</div><p role="status">'+(solved?L('Correct!','정답입니다!'):quiz.missed.size?L('Try another name.','다른 이름을 골라 보세요.'):'')+'</p></div>';
}
function mix(list){
 for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
 return list;
}
function question(){
 if(quiz.at===5)return round();
 const i=quiz.order[quiz.at];quiz.missed=new Set();quiz.done=false;
 quiz.choices=mix([i,...mix(cast.map((_,j)=>j).filter(x=>x!==i)).slice(0,2)]);round();
}
function start(){quiz={order:mix(cast.map((_,i)=>i)),at:0,points:0};question();}
exhibit.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-quiz'))start();else if(b.dataset.entry!=null)show(+b.dataset.entry);
};
view.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.classList.contains('studyObjects')){view.close();W.compareStudies(b);return;}
 if(b.dataset.guess!=null){
   const choice=+b.dataset.guess;
   if(choice===quiz.order[quiz.at]){if(!quiz.missed.size)quiz.points++;quiz.done=true;}
   else quiz.missed.add(choice);
   round();
 }else if(b.dataset.move==='again')start();
 else if(b.dataset.move==='next'){quiz.at++;question();}
 else if(b.dataset.move!=null)show(+b.dataset.move);
});
view.addEventListener('close',()=>{contents.querySelector('video')?.pause();contents.replaceChildren();quiz=null;});
view.holdPicker=()=>{const v=contents.querySelector('video');if(v&&!v.paused){v.pause();return ()=>{if(view.open)v.play().catch(()=>{});};}};
W.refreshExhibit=()=>{render();if(view.open&&['opera','art'].includes(room))quiz?round():show(active);};
W.openMenu=b=>W.nav.menuList(b,[...Object.entries(rooms).map(([id,label])=>[label,()=>switchRoom(id)]),[L('Return to game','게임으로 돌아가기'),W.nav.leave]]);
render();
const requested=new URLSearchParams(location.search).get('cast');
if(room==='opera'&&requested){
 const i=cast.findIndex(r=>r[0]===requested);if(i>=0)show(i);
}
})(window.WARFARE);
