/* The bridge is a standalone action stage. Crossing counts, lanes and
   cooldowns are game rules and never write into the strategy campaign. */
(function(W){
'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const L=(...s)=>W.local(...s);
const route=[
 [[3.4,0],[5.5,-1],[7.4,1],[9.35,0],[11.6,-1,1]],
 [[15.4,1],[17.1,0],[18.6,-1],[20.1,1],[21.5,0],[23.7,-1,0,1]],
 [[27.2,-1],[28.6,1],[30,0],[31.35,-1],[32.65,1],[34.02,-1],[36.1,-1,0,1]]
];
const finishTimes=[12.42,24.51,36.94];
class BridgeRun{
 constructor(random=Math.random){
  this.plan=[];this.list=[];this.gate=0;this.lane=0;this.z=0;this.turn=0;this.steps=0;
  this.mount={mounted:true,x:0,z:0,yaw:0};W.advanceMount?.(this.mount,0);
  this.t=0;this.saved=0;this.guard=4;this.streak=0;this.record=0;this.parried=0;
  this.spark=0;this.swing=0;this.cool=0;this.echo=0;this.hitLane=0;this.lost=0;
  this.report=null;this.state='ready';this.note=()=>{};
  for(let wave=0;wave<3;wave++){
   const flip=random()<.5?-1:1;
   for(const [j,[at,...lanes]] of route[wave].entries()){
    for(const a of lanes){
     const captain=j===route[wave].length-1&&a===0;
     const delay=captain?1.91:2.87-wave*.22;
     this.plan.push({at,start:at-delay,lane:a*flip,delay,id:this.plan.length,group:lanes.length>1,captain});
    }
   }
  }
  this.plan.sort((a,b)=>a.start-b.start);
 }
 start(){if(this.state==='ready'||this.state==='paused')this.state='live';}
 choose(n){
  if(this.state!=='live'||![-1,0,1].includes(n))return;
  this.lane=n;
 }
 repel(o){
  o.back=true;o.age=0;this.streak++;this.parried++;this.record=Math.max(this.record,this.streak);
 }
 roar(){
  if(this.state!=='live'||this.cool>0||!this.list.some(o=>!o.back&&!o.escaped))return false;
  this.cool=7.5;this.echo=.85;this.swing=0;
  for(const o of this.list)if(!o.back&&!o.escaped)this.repel(o);
  this.note('roar');return true;
 }
 tick(dt){
  if(this.state!=='live')return;
  while(dt>.00001&&this.state==='live'){
   const step=Math.min(1/60,dt);dt-=step;
   this.t+=step;
   for(const k of ['spark','swing','cool','echo','lost'])this[k]=Math.max(0,this[k]-step);
   const gap=this.lane*1.92-this.z;
   this.turn=clamp(gap*1.58,-1,1);
   const travel=this.turn*step*6.93;
   this.z+=travel;this.steps+=Math.abs(travel)*3.5;
   this.mount.z=this.z;this.mount.yaw=this.turn*.33;
   W.advanceMount?.(this.mount,step);
   while(this.gate<this.plan.length&&this.plan[this.gate].start<=this.t){
    const next=this.plan[this.gate++];this.list.push({...next,age:0,x:16});
    if(next.group&&this.plan[this.gate]?.at!==next.at)this.note('warn');
   }
   for(const o of this.list){
    if(o.back||o.escaped){
     o.age+=step;o.x+=step*(o.back?(o.age<.26?2.4:8.3):-8.7);
     continue;
    }
    o.x=2.24+13.76*(o.at-this.t)/o.delay;
    if(o.at>this.t)continue;
    this.hitLane=o.lane;
    if((Math.abs(this.z-1.92*o.lane)<.84&&this.swing===0)||this.echo>.36){
      this.repel(o);this.swing=.47;this.spark=.46;this.cool=Math.max(0,this.cool-.54);
      this.note('block');
    }else{
      o.escaped=true;this.guard--;this.streak=0;this.lost=.6;this.note('miss');
      if(!this.guard){this.state='lost';this.note('lost');break;}
    }
   }
   this.list=this.list.filter(o=>o.back?o.age<1.54:o.escaped?o.age<.87:true);
   if(this.state==='live'&&this.t>=finishTimes[this.saved]){
     this.saved++;
     if(this.saved===3){this.state='won';this.note('won');}else this.note('safe');
   }
  }
 }
}
W.BridgeRun=BridgeRun;
W.changban=function(host,sound,home,convoy){
 const ac=new AbortController(),events={signal:ac.signal};
 let g,view,stage,panel,raf,last,clock=0,observer,textTime=0,beat='',prior,cries,deck,rows,animating=false;
 const one=sel=>host.querySelector(sel);
 const stand=()=>L('Changban Bridge','장판교','長坂橋','長坂橋');
 const hero=()=>L('Zhang Fei','장비','張飛','張飛');
 const go=()=>L('Hold the bridge','다리 사수','守住橋頭','橋を守る');
 const groups=()=>L('Groups safe','대피 완료','已撤離','避難済み');
 const left=()=>L('Left','왼쪽','左','左'),mid=()=>L('Center','가운데','中','中央'),right=()=>L('Right','오른쪽','右','右');
 const shout=()=>L('Roar','호통','怒吼','一喝');
 const btn=(id,txt,cl='')=>'<button type="button" class="'+cl+'" data-bridge="'+id+'">'+txt+'</button>';
 function message(evt){
   const lines={
    safe:L('A group is safe','한 무리 대피 완료','一隊已安全撤離','一組が避難完了'),
    warn:L('Several at once!','동시 돌격!','齊攻！','同時に来るぞ！'),
    block:L('Blocked','막았다','攔下了','防いだ'),
    roar:L('They fall back!','적이 물러난다!','敵軍撤退！','敵が退く！'),
    miss:L('They broke through','돌파당했다','敵軍突破','突破された'),
    ready:L('Match the approaching lane','적이 오는 길을 누르세요','點選敵軍來襲的路線','敵の来る列を選ぶ'),
    use:L('Roar now!','지금 호통!','快怒吼！','今だ、一喝！'),
    space:L('Hold your position','자리를 지키세요','堅守陣地','持ち場を守れ')
   };return lines[evt]||'';
 }
 function clear(){
   cancelAnimationFrame(raf);observer?.disconnect();view?.dispose();view=null;
 }
 function exit(fn){clear();delete host.refreshBridge;ac.abort();fn();}
 function cover(){
   const ended=['won','lost'].includes(g.state),pause=g.state==='paused',victory=g.state==='won';
   const head=pause?L('Paused','일시 정지','已暫停','一時停止'):ended?(victory?L('Everyone crossed','모두 무사히 건넜습니다','全員渡橋','全員が渡り切った'):L('The line broke','방어선이 무너졌습니다','防線失守','防衛線が崩れた')):stand();
   const how=L('Tap the lane a pursuer is in to block them. Use Roar against a group.','적이 달려오는 길을 눌러 막으세요. 여럿이 오면 호통을 치세요.','點選敵軍來襲的路線來阻擋。多人齊攻時用怒吼。','敵の列をタップして防ぐ。複数で来たら一喝。');
   const goal=L('Protect three groups as they cross.','세 무리가 다리를 건너도록 지키세요.','掩護三隊百姓渡橋。','民の三組を守り抜こう。');
   const stats=groups()+' '+g.saved+'/3 · '+L('Best streak','최다 연속 방어','最長連擋','最多連続防御')+' '+g.record;
   const title=ended||pause?stand():L('Level 3','3단계','第三關','第三戦');
   panel.innerHTML='<div class="spanBrief"><header>'+W.nav.names()+btn('home',W.nav.back(),'navKey navBack')+'</header><div class="feiPortrait"></div><section><div class="spanEyebrow">'+title+'　·　'+hero()+'</div><h1 data-gloss>'+head+'</h1><p>'+(ended?stats:goal+' '+how)+'</p>'+
     btn('go',pause?L('Resume','계속하기','繼續','再開'):ended?L('Play again','다시 하기','再戰','もう一度'):go(),'spanPrimary')+
     '<div class="spanLinks">'+(ended?btn('convoy',L('Convoy','수송대','糧隊','輸送隊')):pause?btn('reset',L('Restart','다시 시작','重新開始','やり直す')):sound())+'</div></section></div>';
   panel.hidden=false;deck.inert=true;W.markNames(panel,true);one('[data-bridge=go]').focus({preventScroll:true});
 }
 function note(id){
   if(id==='won'||id==='lost'){W.play(id==='won'?'win':'lose');return;}
   if(id==='roar'){
      W.play('break');W.play('drums');cries.textContent=W.hitWord('roar');
   }else W.play(id==='block'?'steel':id==='miss'?'hit':id==='warn'?'cue':'recruit');
   beat=id;textTime=id==='block'?.52:1.02;
 }
 function drawWorld(){
   if(view.ctx)W.drawBridgeFlat(view,g,clock);else view.spanFrame(g,clock);
   const pending=g.list.filter(o=>!o.back&&!o.escaped).sort((a,b)=>a.at-b.at);
   const soon=pending[0],left=soon?soon.at-g.t:0;
   const double=pending.filter(o=>o.at===soon?.at).length>=2;
   const canShout=g.cool<=0&&pending.length>0,advise=canShout&&double&&left<1.78;
   const active=(g.t<2.8?'ready':'space');
   const cue=advise?'use':textTime>0?beat:active;
   const key=[cue,g.saved,g.guard,g.lane,g.cool>0?Math.ceil(g.cool):0,canShout,advise,g.streak,soon?.id,pending.length].join('/');
   if(key!==prior){
     prior=key;
     rows.safe.textContent=groups()+' '+g.saved+' / 3';
     rows.health.innerHTML=[0,1,2,3].map(j=>'<i class="'+(j<g.guard?'whole':'')+'"></i>').join('');
     rows.health.setAttribute('aria-label',L('Guard','방어','防禦','防御')+' '+g.guard+'/4');
     rows.cue.textContent=message(cue)+(cue==='block'&&g.streak>1?' ×'+g.streak:'');
     rows.cue.dataset.cue=cue;
     rows.cool.textContent=g.cool>0?' '+Math.ceil(g.cool):'';
     rows.power.disabled=!canShout;rows.power.classList.toggle('prompt',advise);
     for(const [k,node] of rows.lanes.entries()){
       node.setAttribute('aria-pressed',g.lane===k-1?'true':'false');
       node.classList.toggle('target',pending.some(o=>o.at===soon?.at&&o.lane===k-1));
     }
   }
   const start=finishTimes[g.saved-1]||0,finish=finishTimes[g.saved]||start+1;
   const progress=g.saved===3?1:clamp((g.t-start)/(finish-start));
   rows.travel.style.transform='scaleX('+progress+')';rows.folk.style.left=progress*95+'%';
   const pct=Math.max(0,1-g.cool/7.5);
   rows.power.style.setProperty('--ready',pct*100+'%');
   for(let j=0;j<3;j++){
     const u=pending[j],m=rows.marks[j];
     m.hidden=!u;if(!u)continue;
     const [x,y]=view.projectPoint(u.x,u.captain?3.07:2.17,u.lane*1.92);
     m.style.left=(100*x)+'%';m.style.top=(100*y)+'%';
     m.classList.toggle('nearest',u.at===soon.at);
   }
   rows.art.hidden=g.echo<=0||view.reduced;
   if(!rows.art.hidden){
     const q=1-g.echo/.85;
     rows.art.style.transform='translateX('+105*(Math.max(0,1-8*q)**2+Math.max(0,(q-.72)/.28)**2)+'%)';
   }
   rows.hit.hidden=g.spark<=.01||g.echo>0||view.reduced;
   if(!rows.hit.hidden){
     const [x,y]=view.projectPoint(2.24,2.34,1.92*g.hitLane);
     rows.hit.style.left=clamp(x,.19,.81)*100+'%';rows.hit.style.top=clamp(y,.21,.69)*100+'%';
     rows.hit.style.opacity=clamp(g.spark*5);
   }
   rows.hurt.style.opacity=g.lost;
 }
 function frame(n){
    if(!view)return;
    const dt=last?clamp((n-last)/1000,0,.083):0;last=n;
    if(g.state==='live'){
      clock+=dt;textTime-=dt;g.tick(dt);drawWorld();
      if(g.state!=='live'){cover();animating=false;return;}
      raf=requestAnimationFrame(frame);
    }else animating=false;
 }
 function play(){
   if(g.state==='won'||g.state==='lost'){g=new BridgeRun();g.note=note;clock=0;prior=null;beat='';textTime=0;}
   g.start();panel.hidden=true;deck.inert=false;last=0;W.play('battle');drawWorld();
   if(!animating){animating=true;raf=requestAnimationFrame(frame);}
 }
 function pause(){
   if(g.state!=='live')return;
   g.state='paused';cancelAnimationFrame(raf);animating=false;cover();
 }
 function control(id){
   if(id==='go')return play();
   if(id==='home')return exit(home);
   if(id==='convoy')return exit(convoy);
   if(id==='pause')return pause();
   if(id==='reset'){g.state='lost';return play();}
   if(g.state!=='live')return;
   if(id==='roar')g.roar();else{g.choose(Number(id));W.play('click');}
   drawWorld();
 }
 function boot(){
   g=new BridgeRun();g.note=note;
   host.refreshBridge=()=>{
     one('.spanWho').innerHTML=W.nameText(hero())+'<strong>'+W.nameText(stand())+'</strong>';
     if(!panel.hidden)cover();
   };
   host.hidden=false;host.className='bridgeGame';host.scrollTop=0;
   document.title=W.gameTitle()+' · '+W.nameText(stand());
   host.innerHTML='<div class="spanDeck"><header class="spanHeader"><div class="spanWho">'+hero()+'<strong>'+stand()+'</strong></div>'+
   '<div class="spanScore"><span></span><div class="spanHearts"></div></div>'+(W.screenButton?.()||'')+sound()+btn('pause','Ⅱ')+btn('home',W.nav.back(),'navKey navBack')+'</header>'+
   '<div class="spanStage"><div class="spanWorld"></div><div class="spanHurt"></div>'+
   '<div class="spanTransit"><div></div><i><svg viewBox="0 0 43 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">'+[4,17,30].map((x,i)=>'<g transform="translate('+x+' '+(i===1?6:1)+') scale('+(i===1?.72:1)+')"><circle cx="3" cy="3" r="2.3" fill="currentColor"/><path d="M3 8l-1 6-4 6M2 14l5 6M0 10l7 1"/></g>').join('')+'</svg></i></div>'+
   '<div class="spanCue" role="status"></div><i class="spanMark"></i><i class="spanMark"></i><i class="spanMark"></i>'+
   '<span class="spanHit">'+W.hitWord('melee')+'</span><div class="spanArt" hidden><em></em></div></div>'+
   '<div class="spanKeys">'+[left(),mid(),right()].map((s,i)=>btn(i-1,'<i></i>'+s,'spanLane')).join('')+
   btn('roar','<b>'+shout()+'</b><span></span>','spanRoar')+'</div></div><div class="spanCurtain"></div>';
   W.markNames(host);deck=one('.spanDeck');panel=one('.spanCurtain');stage=one('.spanStage');cries=one('.spanArt em');
   rows={safe:one('.spanScore span'),health:one('.spanHearts'),cue:one('.spanCue'),travel:one('.spanTransit div'),folk:one('.spanTransit i'),power:one('.spanRoar'),cool:one('.spanRoar span'),marks:host.querySelectorAll('.spanMark'),lanes:host.querySelectorAll('.spanLane'),art:one('.spanArt'),hurt:one('.spanHurt'),hit:one('.spanHit')};
   one('[data-bridge=pause]').setAttribute('aria-label',L('Pause','일시 정지','暫停','一時停止'));
   view=new W.BattleField(one('.spanWorld'),[{id:'shu',warden:true,emblem:'張'},{id:'wei',emblem:'曹'}],[4,5],'span');
   view.endGesture();view.canvas.style.pointerEvents='none';
   observer=new ResizeObserver(()=>{if(view){view.resize();drawWorld();}});
   observer.observe(stage);drawWorld();cover();
   W.caravan.load().then(()=>{if(view?.ctx)drawWorld();});
 }
 host.addEventListener('click',e=>{
   const b=e.target.closest('[data-bridge]');if(b)control(b.dataset.bridge);
 },events);
 host.addEventListener('pointerdown',e=>{
   if(g.state!=='live'||!e.target.closest('.spanStage')||e.button>0)return;
   const rect=stage.getBoundingClientRect();
   const u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height;
   const choice=g.list.filter(x=>!x.back&&!x.escaped).map(x=>{
     const [px,py]=view.projectPoint(x.x,x.captain?1.9:1,x.lane*1.92);
     return {lane:x.lane,dist:Math.hypot((px-u)*rect.width,(py-v)*rect.height)};
   }).sort((a,b)=>a.dist-b.dist)[0];
   control(String(choice&&choice.dist<Math.min(rect.width*.16,84)?choice.lane:Math.min(1,Math.floor(3*u)-1)));
 },events);
 document.addEventListener('keydown',e=>{
   if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
   if(e.key==='Escape'){if(g.state==='paused')play();else pause();return;}
   if(g.state!=='live')return;
   const cmd=({KeyA:'-1',KeyS:'0',KeyD:'1',Digit1:'-1',Digit2:'0',Digit3:'1',ArrowLeft:'-1',ArrowDown:'0',ArrowUp:'0',ArrowRight:'1',Space:'roar',KeyR:'roar',KeyP:'pause'})[e.code];
   if(cmd){e.preventDefault();control(cmd);}
 },events);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();},events);
 window.addEventListener('pagehide',pause,events);
 boot();
};
})(window.WARFARE);
