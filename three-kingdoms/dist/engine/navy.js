// Turn-based skirmish. Movement is free until the admiral gives an order.
(function(W){
'use strict';
const L=(en,ko)=>W.ui==='ko'?ko:en;
const fleet=()=>L('River fleet','수군'),battle=()=>L('River battle','수전');
const control=(action,text,attrs='')=>'<button class="navKey" data-order="'+action+'" '+attrs+'>'+text+'</button>';
const label=(game,r)=>W.nm(game.P[r.from])+' → '+W.nm(game.P[r.to]);
const supported=()=>L('Fleet support · +50% attack','수군 지원 · 공격력 +50%');
function sheet(title){
 const d=document.createElement('dialog');
 d.className='riverView';d.setAttribute('aria-label',title);
 d.innerHTML='<header>'+W.nav.menu()+'<h2>'+title+'</h2><button class="navKey navBack" data-order="back">'+W.nav.back()+'</button></header><main></main>';
 d.onkeydown=e=>e.stopPropagation();
 d.onclick=e=>{e.stopPropagation();const k=e.target.closest('[data-order]')?.dataset.order;if(k==='back')d.close();else if(k)d.act(k);};
 d.onclose=()=>d.remove();document.body.append(d);d.showModal();
 return d;
}
W.riverOption=(game,from,to)=>{
 if(game.fleetActive(from,to))return '<div class="fleetReady">'+supported()+'</div>';
 if(game.s.naval?.turn===game.s.turn||!game.riverRoutes().some(r=>r.from===from&&r.to===to))return '';
 return '<button class="btn callFleet" data-act="navy">'+L('Win fleet support · +50% attack','수전 도전 · 공격력 +50%')+'</button>';
};
W.fleetOrders=(game,from,to,save,focus)=>{
 const d=sheet(fleet()),main=d.querySelector('main'),s=game.s,turn=s.turn;
 const routes=game.riverRoutes().sort((a,b)=>score(b)-score(a));
 function score(r){return (r.from===from?2:0)+(r.to===to?1:0);}
 // The crossing in question is drawn on the campaign map, so the order reads as a place and not only as two names.
 let picked=0,chart=null;
 const shown=()=>s.naval?.turn===s.turn?s.naval:routes[picked];
 const choice=()=>!(s.naval?.turn===s.turn)&&routes.length>1;
 const paint=()=>{const r=shown();if(chart&&r&&d.open&&chart.clientWidth&&W.turnMap)W.turnMap(chart,game,r.from,r.to,false,1,choice()?routes:null);};
 // A tap on the map picks the crossing whose arrow is nearest.
 const tap=e=>{
  if(!choice()||!chart?.turnSpots)return;
  const box=chart.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
  const reach=q=>{const dx=q.bx-q.ax,dy=q.by-q.ay,u=Math.max(0,Math.min(1,((x-q.ax)*dx+(y-q.ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-q.ax-u*dx,y-q.ay-u*dy)-(u>.5?4:0);};
  const near=chart.turnSpots.map((q,i)=>[reach(q),i]).sort((a,b)=>a[0]-b[0])[0];
  if(near&&near[0]<46&&near[1]!==picked){picked=near[1];d.refreshNames();}
 };
 const watch=new ResizeObserver(paint);d.addEventListener('close',()=>watch.disconnect(),{once:true});
 d.openMenu=b=>W.nav.menuList(b,[[battle(),()=>W.riverBattle()],[W.nav.back(),()=>d.close()]]);
 d.refreshNames=()=>{
  const post=s.naval?.turn===s.turn?s.naval:null;
  const intro=L('Win a river battle to give one crossing 50% more attack power this season. No troops are spent.','수전에서 승리하면 이번 계절에 한 경로의 공격력이 50% 오릅니다. 병력은 소모되지 않습니다.');
  const orders=post?
   '<h3>'+label(game,post)+'</h3>'+(game.fleetActive(post.from,post.to)&&game.maxSend(post.from)>0?
    '<p>'+supported()+'</p>'+control('cross',L('Plan attack','공격 준비')):
    '<p>'+L('The fleet returns next season.','다음 계절에 수군이 돌아옵니다.')+'</p>'):
   (routes.length?'<h3>'+label(game,routes[picked]).replace(' → ',' <span class="routeArrow">→</span> ')+'</h3>'+
    '<p>'+(routes.length>1?L('Tap another arrow on the map to choose a different crossing. ','지도의 다른 화살표를 누르면 경로를 바꿀 수 있습니다. '):'')+intro+'</p>'+
    '<button class="btn gold" data-order="fight">'+L('Fight for this crossing','이 경로에서 수전 시작')+' ›</button>':
    '<p>'+L('No open crossing. Ready troops next to an enemy river city or in your own river city.','공격할 수 있는 물길이 없습니다. 강가의 성이나 인접 성에 병력을 준비하세요.')+'</p>');
  const place=shown();
  main.innerHTML='<section class="fleetList">'+(place&&W.turnMap?'<div class="harbor chart"><canvas role="img" aria-label="'+label(game,place)+'"></canvas>'+
    '<p>'+L('The fleet carries the attack from ','수군이 ')+W.nm(game.P[place.from])+L(' across the water to ','에서 물길을 건너 ')+W.nm(game.P[place.to])+L('.','(으)로 공격을 돕습니다.')+'</p></div>':
    '<div class="harbor">'+ship(false)+'</div>')+'<div>'+orders+
   control('practice',L('Practice battle','수전 연습'))+'</div></section>';
  watch.disconnect();chart=main.querySelector('canvas');if(chart){watch.observe(chart);chart.onclick=tap;chart.style.cursor=choice()?'pointer':'';paint();}
 };
 function cross(){d.close();focus(s.naval.from,s.naval.to);}
 d.act=k=>{
  if(k==='practice')return W.riverBattle();
  if(k==='cross')return cross();
  const r=k==='fight'?routes[picked]:null;if(!r)return;
  W.riverBattle({
   route:()=>label(game,r),cross,
   won:()=>{const ok=game.secureRiver(r.from,r.to,turn);if(ok)save();d.refreshNames();return ok;}
  });
 };
 d.refreshNames();
};
// Parchment batten sails, two standards, oars, and a raised stern cabin.
function ship(enemy){
 return '<svg class="junk '+(enemy?'rival':'flagship')+'" viewBox="0 0 166 105" aria-hidden="true">'+
 '<g stroke="#281c1b" stroke-width="2" stroke-linejoin="round">'+
 '<path fill="#fff6cc" stroke="none" opacity=".78" d="M2 93l30 4 57-1 63-5-12 5 25-1-31 6-85 2z"/>'+
 '<path d="M40 83V19M86 84V3M133 87l8-51M86 10L28 82m58-69 52 67" fill="none"/>'+
 '<path fill="currentColor" d="M86 5Q72 1 64 5T39 4l9 6-9 7q13-6 26-3t21-2zM40 20l-25 3 25 8zM141 36l-18 5 16 5z"/>'+
 '<path fill="#ffe8b0" d="M86 16q28 8 38 27l-6 21-54 3q7-14 6-39zM41 32l17 7-5 26-33 2q10-13 10-26z"/>'+
 '<path d="M86 16v51M41 32v34M70 30l45 1m-46 7 52 2m-52 7h54m-55 8 52 1m-92-9 28-2m-32 12 30-3" fill="none" stroke="#775036" stroke-width="1.8"/>'+
 '<path fill="#76432a" d="M19 78V62h37v17M66 83V70h42v13z"/>'+
 '<path fill="currentColor" d="M11 59q20 2 27-9 6 10 26 9l-8 6H19zM59 70l29-10 27 10z"/>'+
 '<path d="M24 68h26m19 8h34" stroke="#f2bd68" stroke-dasharray="4 3" stroke-width="6"/>'+
 '<path fill="#603527" d="M8 71q75 21 145-6l-23 29H32z"/>'+
 '<path fill="currentColor" stroke="#ffd17c" d="M13 75q70 18 135-5l-6 9q-62 19-120 5z"/>'+
 '<path fill="none" stroke="#281c1b" stroke-width="4" d="M44 83 30 98m30-14L45 99m32-15L62 99m32-16L79 98m33-17L97 97m32-20-15 18"/>'+
 '<path fill="none" stroke="#f8d18c" d="M44 83 30 98m30-14L45 99m32-15L62 99m32-16L79 98m33-17L97 97m32-20-15 18"/></g></svg>';
}
const channels=()=>[L('North','북쪽'),L('Center','중앙'),L('South','남쪽')];
function fresh(hard){
 return {hard,hull:hard?3:4,enemy:hard?[4,5,4]:[3,4,3],lane:1,turn:0,charge:0,threat:[1],result:''};
}
function exchange(s,order){
 if(s.result||!['brace','arrows','fire'].includes(order)||order==='fire'&&s.charge||!s.enemy[s.lane])return;
 const block=order==='brace',fire=order==='fire',i=s.lane;
 const hit=block?0:Math.min(s.enemy[i],fire?3:1);
 s.enemy[i]-=hit;
 const damage=!block&&s.threat.includes(i)&&s.enemy[i]>0?1:0;
 s.hull-=damage;
 s.charge=fire?2:block?0:Math.max(0,s.charge-1);
 s.turn++;
 const alive=[0,1,2].filter(j=>s.enemy[j]);
 if(!alive.length)s.result='win';
 else if(!s.hull)s.result='loss';
 else{
   if(!s.enemy[i])s.lane=alive[0];
   const k=s.turn%alive.length;
   s.threat=[alive[k]];
   if(s.hard&&alive.length>1&&s.turn%3!==0)s.threat.push(alive[(k+1)%alive.length]);
 }
 return {hit,damage,block,fire,i};
}
W.riverBattle=function(mission){
 const d=sheet(battle()),main=d.querySelector('main');
 let s=fresh(false),feedback='',reward=false;
 const route=()=>mission?mission.route():L('Red Cliffs','적벽');
 const tips=()=>L('Tap a ship to aim. Red lanes fire back unless you sink the ship or brace.','적선을 눌러 조준하세요. 붉은 수로에서는 적선을 격침하거나 방어해야 피해를 피합니다.');
 const draw=()=>{
  const won=s.result==='win',done=!!s.result;
  const lane=(hp,i)=>{
   const danger=s.threat.includes(i)&&!done,selected=s.lane===i;
   return '<button class="channel'+(danger?' warned':'')+'" data-order="lane'+i+'" aria-pressed="'+selected+'" '+(!hp||done?'disabled':'')+' aria-label="'+
    channels()[i]+' · '+hp+(danger?L(' · incoming fire',' · 적의 공격'):'')+'">'+
    (selected&&s.hull?ship(false):'')+
    '<span class="wake">'+(hp?danger?L('Incoming','공격 예고'):channels()[i]:L('Clear','돌파'))+'</span>'+
    (hp?ship(true)+'<span class="strength">'+'●'.repeat(hp)+'</span>':'')+'</button>';
  };
  main.innerHTML='<section class="sea" aria-label="'+route()+'"><div class="seaTop"><strong>'+route()+'</strong><span>'+L('Hull','내구도')+' '+'◆'.repeat(s.hull)+'◇'.repeat((s.hard?3:4)-s.hull)+'</span></div>'+
   '<div class="channels">'+s.enemy.map(lane).join('')+'</div></section>'+
   '<section class="helm"><p role="status">'+(done?
    '<strong>'+(won?L('Victory','승리'):L('Regroup','재정비'))+' · '+s.turn+L(' turns','턴')+'</strong> '+
      (reward?supported():won?L('The river is yours.','물길을 확보했습니다.'):L('Brace when the red lane is about to fire.','붉은 수로에서 방어하세요.')):
      (feedback||tips()))+'</p><div class="commands">'+(done?
     (reward?control('cross',L('Plan attack','공격 준비')):control('retry',won?L('Play again','다시 하기'):L('Retry','재도전')))+
     (!mission&&won?control('hard',L('Veteran','고급')):'')+control('finish',mission?fleet():L('Finish','완료')):
    control('arrows',L('Arrows','화살')+'<small>'+L('1 hit','피해 1')+'</small>')+
    control('fire',L('Fire ship','화공선')+'<small>'+(s.charge?L('Ready in ','충전까지 ')+s.charge+L(s.charge===1?' turn':' turns','턴'):L('3 hits','피해 3'))+'</small>',s.charge?'disabled':'')+
    control('brace',L('Brace','방어')+'<small>'+L('Block + reload','방어 + 충전')+'</small>'))+'</div></section>';
 };
 d.refreshNames=draw;
 d.openMenu=b=>W.nav.menuList(b,[
  [L('How to play','게임 방법'),()=>{feedback=tips();draw();}],
  [L('Restart battle','처음부터'),()=>d.act('retry')],
  [W.nav.back(),()=>d.close()]
 ]);
 d.act=k=>{
  if(k==='finish')return d.close();
  if(k==='cross'&&reward){d.close();return mission.cross();}
  if(k==='retry'||k==='hard'){s=fresh(s.hard||k==='hard');feedback='';reward=false;draw();return;}
  if(s.result)return;
  if(k.startsWith('lane')){
   s.lane=Number(k.slice(4));
   feedback=s.threat.includes(s.lane)?L('Incoming fire! Sink this ship, brace, or switch lanes.','공격 경고! 격침하거나 방어하거나 수로를 바꾸세요.'):L('Clear shot. Attack before the enemy turns.','공격 기회입니다. 적이 방향을 바꾸기 전에 공격하세요.');
   draw();return;
  }
  const r=exchange(s,k);if(!r)return;
  if(s.result==='win'&&mission)reward=mission.won();
  feedback=r.block?L('Braced. Fire ship ready.','방어 성공. 화공선 준비 완료.'):
    (s.enemy[r.i]?L('Hit! ','명중! '):L('Ship defeated. ','적선 격침. '))+
    (r.damage?L('Hull −1. Watch the red lane.','내구도 −1. 붉은 수로를 조심하세요.'):L('Aim for the next ship.','다음 적선을 조준하세요.'));
  draw();W.play?.(r.block?'plan':'hit');
  const row=main.querySelectorAll('.channel')[r.i];
  row.classList.add(r.block?'guarded':r.fire?'blaze':'volley');
 };
 draw();
};
})(window.WARFARE);
