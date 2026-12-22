// The novel keeps its illustrated passages. Story follows the campaign chronology.
// Only this player's place in the story is saved, separately from the board.
(function(W){
'use strict';
const leads=[
 ['As the Han court loses its grip, three strangers meet under the peach blossoms. Their names are Liu Bei, Guan Yu and Zhang Fei.','한나라가 흔들리던 시절, 복숭아꽃 아래에서 유비와 관우와 장비가 만납니다.'],
 ['The great armies meet at Guandu. That night, Cao Cao rides out to burn his rival’s grain.','관도에서 두 대군이 맞섭니다. 한밤중에 조조는 적의 군량을 불태우러 떠납니다.'],
 ['Liu Bei needs a plan for a divided land. On his third visit, the man he hopes to meet is fast asleep.','유비는 난세를 헤쳐 나갈 지혜가 필요합니다. 세 번째로 찾아온 날, 그가 만나려던 사람은 깊이 잠들어 있습니다.'],
 ['With just three days to find a hundred thousand arrows, Zhuge Liang sends straw-covered boats into the fog.','사흘 안에 화살 십만 개를 구해야 하는 제갈량은 안개 속으로 짚단을 실은 배를 보냅니다.'],
 ['Fleeing the flames, Cao Cao finds an old acquaintance blocking his only road home.','불길을 피해 달아나던 조조는 유일한 퇴로를 지키는 옛 인연과 마주칩니다.'],
 ['At Tianshui, Jiang Wei sees through the trap. He rides out to meet Zhao Yun and matches him blow for blow.','천수에서 계책을 꿰뚫어 본 강유가 조운과 맞서 한 치도 물러서지 않습니다.'],
 ['A narrow road feeds the northern campaign. Wang Ping points to the water below the hill.','북벌군의 보급로가 좁은 길로 이어집니다. 왕평이 산 아래의 수원을 가리킵니다.'],
 ['With the pass lost, the city lies nearly defenseless. The gates swing open. A single instrument breaks the silence.','가정을 잃은 뒤 성에는 병사가 거의 남지 않았습니다. 성문이 열리고 고요 속에 거문고 소리가 울립니다.'],
 ['At Wan, fire leaps across the camp. Dian Wei reaches for his halberds. Someone has stolen them.','완성의 군영에 불길이 번집니다. 전위가 쌍철극을 찾지만 누군가 이미 훔쳐 갔습니다.'],
 ['Two armies are about to clash. Lü Bu offers a wager. If his arrow strikes the halberd at the gate, both must withdraw.','두 군대가 맞붙기 직전, 여포가 내기를 겁니다. 문 앞에 세운 극을 화살로 맞히면 양쪽 다 물러나는 겁니다.'],
 ['A challenger waits outside the camp. In the tent, the lords laugh when an unknown rider volunteers.','진영 밖에서 적장이 도전합니다. 이름 없는 기병이 나서자 제후들이 비웃습니다.'],
 ['Over a cup of wine, Cao Cao names the only two heroes in the world. Himself and his guest. A pair of chopsticks falls.','술잔을 기울이던 조조는 천하의 영웅은 자신과 눈앞의 손님뿐이라 말합니다. 젓가락이 떨어집니다.'],
 ['The brothers have been scattered. Surrounded on a hill, Guan Yu is offered a place in the enemy camp.','세 형제가 흩어졌습니다. 언덕에 포위된 관우에게 적이 귀순을 권합니다.'],
 ['At last a letter reaches Guan Yu. His sworn brother is alive.','마침내 관우에게 편지가 도착합니다. 의형제가 살아 있습니다.'],
 ['A white mark on a horse’s forehead is said to bring its rider trouble.','이마에 흰 점이 있는 말은 주인에게 화를 부른다는 말이 전해집니다.'],
 ['In the crush of the retreat, Liu Bei’s little son has disappeared. One rider turns against the fleeing crowd.','피란길의 혼란 속에서 유비의 어린 아들이 사라집니다. 한 기병이 인파를 거슬러 말을 돌립니다.'],
 ['The child is across. One man with a spear stands on the bridge. Behind him a cloud of dust rises above the trees.','아이가 무사히 건넜습니다. 다리 위에는 창을 든 한 사람뿐입니다. 뒤쪽 숲에서 흙먼지가 치솟습니다.'],
 ['In the south, advisers argue over surrender. Zhou Yu reminds them who knows the river best.','남쪽에서는 항복을 두고 의견이 갈립니다. 주유는 누가 강을 가장 잘 아는지 일깨웁니다.'],
 ['The fleets meet at Red Cliffs. Across the dark water, a handful of boats fly flags of surrender.','적벽에서 두 함대가 만납니다. 어두운 강 저편에서 배 몇 척이 항복의 깃발을 내겁니다.'],
 ['The allies now quarrel over territory. Lu Su invites Guan Yu to a banquet across the river.','동맹이던 두 나라는 이제 영토를 다툽니다. 노숙은 관우를 강 건너 연회에 초대합니다.'],
 ['The campaign has stalled. Tonight’s password is “chicken ribs.” Too little meat to enjoy, too much to throw away.','진군이 막혔습니다. 오늘 밤 암호는 계륵입니다. 먹을 살은 적고 버리기는 아까운 닭갈비입니다.'],
 ['On the river, men in white ask to shelter from the wind. They look like merchants.','강 위에서 흰옷을 입은 뱃사람들이 바람을 피하게 해 달라고 합니다. 상인처럼 보입니다.'],
 ['Seven times Zhuge Liang has taken Meng Huo captive. Six times he has set him free.','제갈량은 맹획을 일곱 번 사로잡았습니다. 그중 여섯 번은 다시 풀어 주었습니다.'],
 ['In the mountain passes, wooden carriers bring grain to the front. The enemy has captured a few of them.','깊은 산길을 따라 나무 수레가 전선에 군량을 실어 나릅니다. 그중 몇 대가 적의 손에 들어갑니다.']
];
const key='three-kingdoms:novel:v1';
function storyList(){
 const K=W.ui==='ko',word=(en,ko)=>K?ko:en,series=W.novelOrder().map(({id,chapter,title,outcome})=>({
   id,chapter,title,lines:[leads[id][K?1:0],outcome]
 }));
 series.push({id:24,chapter:120,title:word('The land reunites','천하 통일'),lines:[
  word('Generations pass. Shu falls to Wei. The house of Sima replaces Wei with a new dynasty called Jin.','세대가 바뀝니다. 촉이 위에 무너지고, 사마씨가 위의 뒤를 이어 진나라를 세웁니다.'),
  word('In 280, the last ruler of Wu surrenders. The divided land is one again under Jin. The story of the three brothers is still told.','280년, 오의 마지막 황제가 항복합니다. 진나라가 천하를 통일하고 세 의형제의 이야기는 오래도록 전해집니다.')]});
 const legacy=series.slice();W.openingScroll(series);
 return {K,word,series,legacy};
}
W.readingStories=n=>storyList().series.filter(item=>Number(item.chapter)===n);
// Keep both modes on the same chapter. The illustrated selection is shorter
// than the book, so never silently jump to an unrelated scene.
W.storyFromBook=(button,n,closeBook)=>{
 const previous=document.querySelector('#novel[open]');
 const {series,word}=W.historicalCampaign();
 const go=chapter=>{
   if(previous){closeBook();previous.followChapter?.(chapter);}
   else W.watchNovel(button,String(chapter));
 };
 const chapters=[...new Set(series.map(x=>Number(x.chapter)).filter(Boolean))].sort((x,y)=>x-y);
 if(chapters.includes(n))return go(n);
 const nearby=[chapters.filter(x=>x<n).at(-1),chapters.find(x=>x>n)].filter(Boolean);
 const choices=nearby.map(id=>[id,W.nameText(series.find(x=>Number(x.chapter)===id).title),word('Ch. '+id,'제'+id+'회')]);
 W.nav.choose(button,word('Nearby stories','가까운 이야기'),choices,null,go,{kind:'episodes',hint:word('Chapter '+n+' has no corresponding historical turn. Choose a nearby chapter.','제'+n+'회에 해당하는 역사 기록이 없습니다. 가까운 회차를 선택하세요.')});
};
W.watchNovel=function(button,jump){
 if(!W.novelOrder||document.querySelector('#novel'))return;
 const replay=W.historicalCampaign(),{word,K,series}=replay;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const timeline=word('Timeline','연표');
 const d=document.createElement('dialog');d.id='novel';
 const label=word('Story mode','이야기 모드'),chapter=n=>word('Chapter '+n,'제'+n+'회');
 d.setAttribute('aria-label',label);
 d.innerHTML='<header>'+W.nav.menu()+W.nav.help()+'<div><b>'+label+'</b></div>'+
   '<button data-reel="read">'+word('Read','원작')+'</button>'+
   '<button data-reel="context">'+word('Context','배경')+'</button>'+
   '<button data-reel="role" hidden>'+word('Play a role','역할 선택')+'</button>'+
   '<button class="navKey navBack" data-reel="close">'+W.nav.back()+'</button></header>'+
   '<section class="sceneWindow mapping"><div class="campaignWindow"><canvas class="movement" role="img"></canvas>'+
   '<button data-reel="extent" aria-pressed="false">'+word('Full map','전체 지도')+'</button></div>'+
   '<div class="orderStrip"><span></span><button data-reel="take"></button></div>'+
   '<div class="novelText" aria-live="polite"><div class="storyCast"></div><div class="storyTactics" hidden></div><small></small><h2></h2><p></p></div></section>'+
   '<div class="reelTrack"><i></i></div><nav><button data-reel="episodes" aria-haspopup="dialog"></button>'+
   '<button data-reel="prev">'+word('Previous','이전')+'</button><button data-reel="toggle"></button><button data-reel="next">'+word('Next','다음')+'</button></nav>';
 d.insertAdjacentHTML('beforeend','<section class="roles" hidden></section>');
 document.body.append(d);
 const $=s=>d.querySelector(s),sel=$('[data-reel=episodes]'),copy=$('.novelText'),toggle=$('[data-reel=toggle]'),track=$('.reelTrack i');
 const win=$('.sceneWindow'),map=$('.movement'),role=$('.roles'),pick=$('[data-reel=role]');
 const board=W.historyBoard(replay,map,$('.orderStrip'),$('.storyTactics'),reduced);
 let resumeHistory=false;
 const roles=W.bridgeRoles(),bridge=series.findIndex(item=>item.id===16);
 let branch=null,motion=null,wide=false,frameTime=-100,changed=true;
 const resize=new ResizeObserver(()=>{changed=true;});resize.observe(map);
 let n=0,paused=reduced,ended=false,time=0,when=0,duration=0,raf;
 try{
   const saved=JSON.parse(localStorage.getItem(key));
   if(saved?.format===4)n=Math.max(0,series.findIndex(s=>s.id===saved.id));
   else if(saved){
     const old=storyList(),ch=(saved.format===3?old.series.find(item=>item.id===saved.id):old.legacy[saved.n])?.chapter;
     if(ch)n=Math.max(0,series.findIndex(item=>item.chapter>=ch));
   }
 }catch{}
 if(jump){
   const i=jump==='pursuit'?series.findIndex(item=>item.chapter===5):String(jump).startsWith('changban')?bridge:series.findIndex(item=>item.chapter===Number(jump));
   if(i>=0)n=i;
 }
 // Opening the standalone role picker does not erase a reader's bookmark.
 let visiting=jump==='changban-play';
 function store(){if(visiting)return;try{if(ended)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify({id:series[n].id,format:4}));}catch{}}
 function buttons(){
   d.classList.toggle('halt',paused);toggle.textContent=board.manual?word('Return to history','역사로 돌아가기'):ended?word('Replay','다시 보기'):paused?word('Resume autoplay','자동 재생'):word('Pause autoplay','일시 정지');
   $('[data-reel=prev]').disabled=!n;
   $('[data-reel=next]').disabled=ended;
 }
 function draw(travel=false,refresh=false){
   const item=series[n],read=$('[data-reel=read]');
   const cast=refresh?W.storyOrder(replay,n).people:board.load(n,travel);
   const portraits=$('.storyCast');
   portraits.classList.toggle('arrive',board.traveling&&!refresh);
   portraits.innerHTML=cast.map(W.storyPortrait).join('');
   changed=true;
   read.textContent=word('Read Ch. '+item.chapter,'제'+item.chapter+'회 읽기');
   read.setAttribute('aria-label',word('Read chapter '+item.chapter,'제'+item.chapter+'회 읽기'));
   pick.hidden=item.id!==15&&item.id!==16;
   time=0;when=0;sel.textContent=timeline+' · '+(n+1)+' / '+series.length+'  ▾';
   const date=word(item.year+' CE',item.year+'년');
   map.setAttribute('aria-label',date+' · '+replay.route());
   copy.querySelector('small').textContent=date+'   ·   '+replay.route();
   copy.querySelector('h2').textContent=W.nameText(item.title);
   const p=copy.querySelector(':scope>p');p.textContent=W.nameText(item.line);W.markNames(p);W.linkCharacters(p);copy.scrollTop=0;
   duration=Math.max(9800,Math.min(23000,p.textContent.length*(K?144:76)+1700));
   track.style.transform='scaleX(0)';store();buttons();
 }
 function show(index){
   if(board.manual)paused=!resumeHistory;
   ended=false;n=Math.min(series.length-1,Math.max(0,index));draw(true);
 }
 function advance(){
   if(n<series.length-1)show(n+1);
   else{ended=paused=true;buttons();store();W.silence();}
 }
 function tick(now){
   if(!d.open)return;
   if(branch){
     if(motion&&(changed||(!reduced&&motion.clock<3750&&now-frameTime>=31))){
       motion.clock=Math.min(3750,motion.clock+(motion.last?Math.min(90,now-motion.last):0));
       motion.last=now;frameTime=now;changed=false;
       W.storyMap(motion.map,motion.scene.board,reduced?1:motion.clock/3750);
     }
   }else if(!paused&&!board.traveling&&!board.manual){
     if(when)time+=Math.min(250,now-when);
     when=now;track.style.transform='scaleX('+Math.min(1,time/duration)+')';
     if(time>=duration)advance();
   }
   if(!branch&&(changed||board.traveling||(!paused&&!reduced)||(!paused&&Math.floor(time/200)!==frameTime))){
     if(board.traveling)when=0;
     board.render(now,time/duration,changed);changed=false;frameTime=Math.floor(time/200);
   }
   raf=requestAnimationFrame(tick);
 }
 function pause(on){
   paused=on;when=0;buttons();if(paused)W.silence();else W.play('plan');
 }
 const hide=()=>{if(document.hidden){pause(true);if(branch)branch.paused=true;}};
 function roleStage(key){
   if(motion){resize.unobserve(motion.map);motion=null;}
   if(key==='story'){
     const stopped=branch.paused;branch=null;visiting=false;store();
     d.classList.remove('roleMode');role.hidden=true;role.replaceChildren();pick.hidden=false;
     changed=true;pause(stopped);pick.focus({preventScroll:true});return;
   }
   if(!branch){branch={paused};pause(true);}
   role.hidden=false;role.dataset.branch=key;d.classList.add('roleMode');pick.hidden=true;
   const button=(id,label,style='')=>'<button data-path="'+id+'" class="'+style+'">'+label+'</button>';
   const resume='';
   if(key==='role'){
     role.innerHTML='<div class="bridgeCast"><small>'+word('Chapters 41–42','제41~42회')+'</small><h2>'+W.nameText('Changban Bridge')+'</h2><p>'+
       word('One crossing. Three different missions.','하나의 다리, 세 가지 임무.')+'</p><div class="castRow">'+
       roles.cast.map(r=>button(r.start,W.campaign.face(r.person)+'<strong>'+W.nameText(r.name)+'</strong><span>'+r.goal+'</span>')).join('')+
       '</div>'+resume+'</div>';
   }else{
     const scene=roles.scenes[key],who=roles.cast[scene.role],done=!scene.options.length;
     const source=['safe','gone','report'].includes(key)?word('In the novel','소설 속 결말'):word('What if?','다른 결말');
     const options=done?button('role',word('Choose another role','역할 다시 선택'),'again'):scene.options.map(o=>button(o.key,W.nameText(o.name))).join('');
     role.innerHTML='<canvas aria-hidden="true"></canvas><section class="roleOrders"><div class="roleHead">'+W.campaign.face(who.person)+
       '<div><small>'+(done?source:who.goal)+'</small><h2>'+W.nameText(who.name)+'</h2></div></div><p>'+W.nameText(scene.desc)+'</p><div class="roleButtons">'+options+'</div>'+resume+'</section>';
     motion={map:role.querySelector('canvas'),clock:0,scene};
     resize.observe(motion.map);changed=true;
   }
   W.markNames(role);
   role.querySelector('button').focus({preventScroll:true});
 }
 role.onclick=e=>{const b=e.target.closest('[data-path]');if(b){e.stopPropagation();roleStage(b.dataset.path);}};
 function goBack(){
   if(!branch){d.close();return;}
   if(role.dataset.branch!=='role')roleStage('role');
   else if(visiting)d.close();
   else roleStage('story');
 }
 d.oncancel=e=>{e.preventDefault();goBack();};
 d.nameSample=()=>W.bookForm(copy.querySelector('[data-character]')?.dataset.character);
 d.holdPicker=()=>{
   const running=!paused;pause(true);
   return ()=>{if(d.open&&running&&!branch&&!ended)pause(false);};
 };
 d.refreshNames=()=>{
   const at=time,scroll=copy.scrollTop;
   draw(false,true);time=at;copy.scrollTop=scroll;
   if(branch)roleStage(role.dataset.branch);
 };

 d.followChapter=chapter=>{
   if(Number(series[n].chapter)===chapter)return;
   const index=series.findIndex(x=>Number(x.chapter)===chapter);
   if(index>=0)show(index);
 };
 d.openMenu=button=>{
   const actions=branch?[]:[[timeline,()=>act('episodes')],...['read','context','role'].flatMap(k=>{
     const control=$('[data-reel='+k+']');
     return control.hidden?[]:[[control.textContent,()=>act(k)]];
   })];
   W.nav.menuList(button,[...actions,...W.castShortcut(d,button),[word('Main menu','메인 메뉴'),()=>{store();W.nav.leave();}]]);
 };
 function act(k){
   if(k==='close')return goBack();
   if(k==='episodes'){
     const finish=d.holdPicker();
     W.nav.choose(sel,timeline,series.map((item,i)=>[i,W.nameText(item.title),item.year+' · '+chapter(item.chapter)]),n,
       index=>{if(index!==n||ended)show(index);},{kind:'episodes',finish});
     return;
   }
   if(k==='read'){
     const book=document.querySelector('.library23[open]');
     if(book){book.followChapter?.(series[n].chapter);d.close();return;}
     const resume=!paused;pause(true);
     W.readChapter(series[n].chapter,()=>{if(d.open&&resume&&!branch&&!ended)pause(false);});
     return;
   }
   if(k==='extent'){
     wide=!wide;board.extent(wide);changed=true;
     const extent=$('[data-reel=extent]');extent.setAttribute('aria-pressed',String(wide));
     extent.textContent=wide?word('Focus','확대'):word('Full map','전체 지도');return;
   }
   if(k==='context'){
     const item=series[n],prior=n&&series[n-1],resume=d.holdPicker();
     const context=W.contextView(item.year+' · '+item.title,[
       [word('Before this turn','이전 상황'),prior?prior.line:word('The Han court is losing its grip.','Han 조정의 힘이 약해집니다.')],
       [word('This turn','이번 상황'),item.line],
       [word('In the novel','소설 속 장면'),item.chapter===5?word('Chapter 5 stages a duel at Hulao Pass. The campaign follows the recorded fighting around Luoyang.','제5회에는 Hulao Pass에서의 일기토가 나옵니다. 지도에서는 Luoyang 일대의 전투 기록을 따릅니다.'):null],
       [word('Reading the map','지도 읽기'),word('The gold marker shows where the action ends. Routes and control are approximate. Early colors follow the commanders before their kingdoms were founded. Gray marks local or uncertain control.','금빛 표시는 사건의 중심지입니다. 경로와 영토는 대략적이며 건국 전에는 지휘관의 세력을 색으로 표시합니다. 회색은 지방 세력이거나 소속이 불확실한 곳입니다.')],
       [word('Historical sources','참고 자료'),word('Selected events from 184–280. Chronology checked against Rafe de Crespigny, Generals of the South, and the Timeline of the Three Kingdoms period. Chapters refer to the novel.','184~280년의 주요 사건을 골랐습니다. 연대는 라프 드 크레스피니의 《Generals of the South》와 삼국 시대 연표를 참고했습니다. 회차는 소설 기준입니다.')]
     ],resume);
     W.contextArt(context,canvas=>replay.paint(canvas,true));return;
   }
   if(k==='role')return roleStage('role');
   if(k==='take'){
     resumeHistory=!paused;board.take();pause(true);changed=true;copy.scrollTop=0;return;
   }
   if(k==='toggle'&&board.manual){draw();pause(!resumeHistory);return;}
   if(k==='toggle'){if(ended){show(0);pause(false);}else pause(!paused);}
   if(k==='prev'&&n)show(n-1);
   if(k==='next'&&!ended)advance();
 }
 d.onclick=e=>{
   const choice=e.target.closest('[data-order]');
   if(choice){
     const key=choice.dataset.order;
     if(key==='history'){draw();pause(false);return;}
     if(key==='rewrite'&&board.outcome){
       const victory=board.outcome==='win';
       store();d.close();document.querySelector('#bookReader[open]')?.close();
       W.beginRewrite(n,victory);
       return;
     }
     board.choice(key);changed=true;copy.scrollTop=0;
     return;
   }
   const k=e.target.closest('[data-reel]')?.dataset.reel;
   if(k)return act(k);
   const person=e.target.closest('[data-character]');
   if(person)return W.readProfile(person.dataset.character,person,d.holdPicker());
   if(!branch&&!board.manual&&win.contains(e.target)&&!e.target.closest('button,a')){
     const r=win.getBoundingClientRect();
     act(e.clientX<r.left+r.width/2?'prev':'next');
   }
 };
 d.onkeydown=e=>{
   e.stopPropagation();if(branch)return;
   const key={ArrowRight:'next',ArrowLeft:'prev',KeyP:'toggle'}[e.code];
   if(key){e.preventDefault();act(key);}
 };
 d.onclose=()=>{cancelAnimationFrame(raf);resize.disconnect();W.silence();document.removeEventListener('visibilitychange',hide);d.remove();button?.focus({preventScroll:true});};
 document.addEventListener('visibilitychange',hide);
 for(const picture of [...W.citySheets,W.cityIcons,W.landmarks,W.biomes])if(picture&&!picture.complete)picture.addEventListener('load',()=>{changed=true;},{once:true});
 d.showModal();draw();toggle.focus({preventScroll:true});if(jump==='changban-play')roleStage('role');raf=requestAnimationFrame(tick);
};
})(window.WARFARE);
