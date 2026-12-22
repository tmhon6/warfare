/* Tianshui chapter. The player and the opponent share body collisions and
   line-of-sight tests. BattleField draws the same positions in both cameras. */
(function(W) {
 'use strict';
 const t=W.t,$=id=>document.getElementById(id);
 const strings={
   turned:['Deflected','튕겨 냈습니다'],counter:['Opening! Thrust now','빈틈! 지금 찌르세요'],
   watchPoint:['Watch the spear','창끝을 보세요'],lateStrike:['Wait for the thrust','찌르기를 기다리세요'],
   counterHint:['Block as the ring closes or dodge to the side. Then thrust.','원이 작아질 때 막거나 옆으로 피한 후 찌르세요.'],
   followThrough:['Thrust before the guard returns.','상대가 다시 방어하기 전에 찌르세요.'],
   followCam:['Follow','따라가기'],onFoot:['Dismount','내리기'],rideHorse:['Mount','말 타기'],
   runHelp:['Move with WASD, arrows or the stick. Drag to look. Hide behind a wagon or your guards.','방향키나 스틱으로 이동하고 화면을 끌어 둘러보세요. 수레나 아군 뒤에 숨을 수 있습니다.'],
   mobileHelp:['Move with the stick. Drag to look. Hide behind carts or guards.','스틱으로 이동하고 화면을 끌어 보세요. 수레나 아군 뒤에 숨으세요.'],
   first3:['First to 3','3점 선승'],duelUp:['Duel won! Your army takes heart · +$1%','일기토 승리! 아군의 사기가 오릅니다 · 전력 +$1%'],duelDown:['Duel lost. The enemy takes heart · +$1%','일기토 패배. 적군의 사기가 오릅니다 · 전력 +$1%'],blocks:['Blocks $1/3','막기 $1/3'],readyRun:['Move to begin','움직이면 시작'],
   closeIn:['Move within spear reach','공격 거리까지 접근'],nearby:['In reach','공격 가능'],enemySwing:['Block or dodge!','막거나 피하세요!'],
   screen:['Behind your guards','아군 엄호'],inCover:['In cover','은폐 중'],dodge:['Dodge','회피'],guard:['Block','막기'],
   safe:['Evaded','피했습니다'],justBlocked:['Blocked','막았습니다'],recoil:['Strike now','지금 공격하세요'],touch:['Touch','득점'],
   clashMiss:['Out of reach','사거리 밖'],touch3:['3 touches win. Block 3 times at a tied score to draw.','3점이면 승리합니다. 동점일 때 세 번 막으면 비깁니다.'],
   atReady:['Move','이동'],aim:['Face rival','상대 보기'],closeDraw:['Neither yields','승부가 나지 않습니다'],
   blockedWay:['Move into open ground to mount','넓은 곳에서 말을 타세요'],holdGuard:['Time your block','타이밍 맞춰 막기'],
   nearbyHit:['Strike up close','가까이서 공격'],dashHint:['Evade a strike','공격 피하기'],coverHelp:['Out of sight. Circle around to surprise Jiang Wei.','몸을 숨겼습니다. 옆으로 돌아 강유를 놀라게 하세요.'],
   menReady:['Behind your archers','궁병 뒤에서'],stopped:['Paused','일시 정지']
 };
 for(const [id,pair] of Object.entries(strings))[W.STR.en[id],W.STR.ko[id]]=pair;
 const {hypot,atan2,cos,sin,PI,abs,min,max}=Math;
 const dist=(a,b)=>hypot(b.x-a.x,b.z-a.z);
 const dir=(a,b)=>atan2(b.z-a.z,b.x-a.x);
 const angle=a=>atan2(sin(a),cos(a));
 const approach=(a,b,k)=>a+angle(b-a)*min(1,k);
 const bound=(v,r)=>max(-r,min(v,r));
 const span=45;
 // Each post on the map is a physical blocker, including the shield bearers.
 function obstacles(){
   const list=[];
   for(const [x,z,r,kind,yaw] of [[-1.85,-3.5,1.25,'cart',.18],[2.9,4.05,1.19,'cart',-.5],
    [-6,5.8,1.3,'rocks',0],[6,-5.8,1.4,'rocks',0],[.5,8.5,1.15,'boxes',.4],[-5.25,-8.2,1.2,'boxes',-.2],
    [7.7,1.2,1.08,'boxes',.19],[-8.3,-1.85,1.1,'rocks',0]]){
     list.push({x,z,r,kind,yaw});
   }
   for(const [x,z,side] of [[-3.95,3.12,0],[-5.8,-4.2,0],[4.7,-2.85,1],[6,6.6,1]]){
     for(let j=-1;j<=1;j++)list.push({kind:'guard',x:x+.12*abs(j),z:z+j*.81,r:.42,side});
   }
   return list;
 }
 function between(a,b,list,extra=0){
   const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
   if(len<.001)return null;
   let near=2,block=null;
   for(const o of list){
     const u=((o.x-a.x)*dx+(o.z-a.z)*dz)/len;
     if(u<=0||u>=1||u>=near)continue;
     if(hypot(a.x+u*dx-o.x,a.z+u*dz-o.z)<o.r+extra){block=o;near=u;}
   }
   return block;
 }
 const fighter=(x,z,yaw)=>({x,z,yaw,r:.78,mounted:true,run:0,step:0,cut:0,cool:0,guard:0,stun:0,dodge:0,evade:0,wind:0});
 function attempt(p,dx,dz,list,other,dt){
   const oldX=p.x,oldZ=p.z;
   p.x+=dx*dt;p.z+=dz*dt;
   for(let j=0;j<3;j++){
     for(const o of [...list,other]){
       const gap=dist(o,p),need=p.r+o.r+(o===other?.54:0);
       if(gap<need){
         const a=dir(o,p);p.x=o.x+cos(a)*need;p.z=o.z+sin(a)*need;
       }
     }
     p.x=bound(p.x,10.2);p.z=bound(p.z,10.1);
   }
   const d=hypot(p.x-oldX,p.z-oldZ);
   const speed=d/(dt||1);
   // Track the displacement after collisions, including a retreat or side pass.
   const length=1.64+1.96*Math.min(1,speed/5.65);
   p.strideMetres=(p.strideMetres||length)+(length-(p.strideMetres||length))*(1-Math.exp(-dt*12));
   if(d>1e-5){
    const course=dir({x:oldX,z:oldZ},p);
    p.course=p.course==null?course:approach(p.course,course,dt*16);
   }
   p.step+=d*(p.mounted?2*Math.PI/p.strideMetres:3.65);p.run+=(min(1,speed/(p.mounted?2.05:3.8))-p.run)*min(1,dt*13);
 }
 class Arena{
  constructor(c){
   this.c=c;this.p=fighter(-3.85,-.35,0);this.q=fighter(3.45,.76,PI);
   // Give the mounted opening room for two strides before spear reach.
   this.runIn=!!(c.b.campaignField || c.b.plan || c.b.practiceDuel);
   if(this.runIn){this.p=fighter(-6.52,-.85,0);this.q=fighter(5.62,.92,PI);}
   // A campaign duel is the long, hot one: first to five, a rival who speeds up as the
   // points mount and who strikes twice in a row. Lessons and practice keep the gentle rules.
   this.hot=!!c.b.campaignField&&!c.b.rescue;
   this.precision=this.hot||!!c.b.quickBattle&&!c.b.practiceDuel;
   this.goal=c.b.rescue?2:this.hot?5:3;this.drawAt=this.hot?6:3;this.span=this.hot?70:span;
   if(this.hot)c.time=this.span;
   // Who the rival is decides how he fights. A fierce attacker presses with heavy blows that must be dodged,
   // a stout defender turns counters, a trickster keeps changing his timing.
   {const g=this.hot&&c.game.s.gens[c.b.duel.D],has=k=>!!g&&(g.skills||[]).includes(k);
    this.manner=!g?'steady':g.atk>=5||has('duel')||has('charge')?'fierce':g.def>=4||has('wall')?'guarded':has('insight')||has('ambush')||has('fire')?'sly':'steady';}
   this.actors=[this.p,this.q];for(const u of this.actors)W.advanceMount?.(u,0);this.cover=obstacles();this.yaw=.145;this.pitch=.19;
   this.keys=new Set();this.axis={x:0,y:0};this.finished=false;this.hide=null;this.parries=0;
   this.sweep=1;this.exchange=0;this.hitStop=0;this.lock=0;this.elapsed=0;this.coolText=0;this.first=true;
   this.flash=0;this.tilt=0;this.recover=0;this.inkSide=1;this.inkTime=0;this.inkAttack=false;
   c.field.roam=this;c.field.endGesture();c.field.host.classList.add('free');
   const buttons=[['thrust','nearbyHit','J','thrust'],['guard','holdGuard','K','parry'],['dodge','dashHint','Space','feint']];
   $('tactical').innerHTML='<div class="tactics">'+buttons.map(([id,tip,key,icon])=>
     '<button data-act="skill" data-v="'+id+'">'+W.icon(icon)+'<span><b>'+t(id)+'</b><small>'+t(tip)+'</small></span><kbd>'+key+'</kbd></button>').join('')+'</div>';
   const stage=this.stage=$('field').parentElement;stage.classList.add('arena');
   stage.insertAdjacentHTML('beforeend','<div id="brush" aria-hidden="true"></div><div id="rivalCue" aria-hidden="true"><i></i></div>'+
     '<div id="stick" role="group" aria-label="'+t('atReady')+'"><i></i></div><div id="guardNotice" role="status"></div>');
   this.stick=$('stick');this.ink=$('brush');
   // Run on the combat clock, so a paused duel freezes the panel, too.
   if(!c.b.rescue&&!c.field.reduced){
     const cut=this.eyePanel=document.createElement('div');
     cut.className='inkGlance';cut.setAttribute('aria-hidden','true');
     cut.innerHTML='<i></i>';cut.hidden=true;this.stage.insertBefore(cut,this.ink);
   }
   this.buttons=Array.from($('tactical').querySelectorAll('button'));
   this.camBar=stage.querySelector('.camButtons');
   this.camBar.insertAdjacentHTML('afterbegin','<button data-act="focus" title="'+t('aim')+'" aria-label="'+t('aim')+'">'+W.icon('fit')+'</button>'+
    '<button data-act="mount">'+t('onFoot')+'</button>');
   this.camBar.querySelector('[data-act=cam] svg')?.remove();
   if(c.b.rescue){
    // Every successful counter moves the supply wagon a stage closer to the flag.
    this.escort=document.createElement('div');this.escort.className='escortTrack';this.escort.setAttribute('aria-hidden','true');
    this.escort.innerHTML='<i></i><svg viewBox="0 0 30 26"><path d="M3 5h18l-2 11H6ZM19 9l9-7M8 5V2h9v3" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="9" cy="20" r="3"/><circle cx="17" cy="20" r="3"/></svg>';
    stage.append(this.escort);
    this.ink.hidden=true;
   }
   this.controls();this.moves();
   if(!c.b.rescue)this.challenge();
   this.guided=!!this.gauge;
   if(this.guided){
     this.stage.classList.add('coached');
     if(this.runIn&&!c.field.reduced&&!c.b.rematch)this.callOut();
   }
   if(!c.b.rescue){
    // In the chapter only the three actions need to stay on screen.
    this.stage.classList.add('storyDuel');
    const more=this.more=document.createElement('button');
    const options=W.local('Options','설정','選項','設定');more.textContent=options;more.className='moreControls';
    more.setAttribute('aria-label',options);
    more.setAttribute('aria-expanded','false');
    const motion=document.createElement('button');
    motion.dataset.act='motion';motion.setAttribute('aria-pressed',String(c.field.reduced));
    motion.textContent=W.ui==='ko'?'동작 줄이기':'Reduce motion';
    this.camBar.append(motion,more);
    this.camBar.addEventListener('click',e=>{
     if(!e.target.closest('button'))return;
     const open=e.target===more&&more.getAttribute('aria-expanded')!=='true';
     more.setAttribute('aria-expanded',String(open));
     this.optionsOpen=open;c.frameAt=0;

     if(open)this.clearInputs();
     this.camBar.classList.toggle('expanded',open);
    },{signal:this.events.signal});
    document.addEventListener('pointerdown',e=>{
      if(this.optionsOpen&&!this.camBar.contains(e.target))more.click();
    },{capture:true,signal:this.events.signal});
    document.addEventListener('keydown',e=>{
      if(this.optionsOpen&&e.key==='Escape'){e.stopImmediatePropagation();more.click();more.focus();}
    },{capture:true,signal:this.events.signal});
   }
  }
  callOut(){
    const c=this.c,stage=this.stage,L=W.local;
    this.intro={t:0,phase:-1,x:this.actors.map(u=>u.x)};
    $('box').classList.add('mustering');
    const el=this.dialogue=document.createElement('div');el.className='challengeScene';
    const line=document.createElement('div');line.className='callout';line.setAttribute('role','status');
    const button=document.createElement('button');
    button.textContent=L('Skip intro','건너뛰기','跳過','スキップ');button.dataset.act='skipIntro';
    button.addEventListener('click',e=>{e.stopPropagation();this.endIntro();},{signal:this.events.signal});
    el.append(line,button);stage.append(el);
    const totals=c.strength.map((n,i)=>W.nm(c.game.F[c.ids[i]])+'  '+Math.round(n*1000).toLocaleString());
    this.callLines=[
      [W.nm(c.game.P[c.b.to]),totals.join('    /    ')],
      [c.nameOf(c.me),L('Who dares face me in single combat?','누가 감히 나와 일기토를 벌이겠느냐?','誰敢出陣與我一戰？','我と一騎打ちをする者はいるか！')],
      [c.nameOf(c.foe),L('I accept! Let our armies bear witness.','내가 상대하겠다! 양군은 지켜보라!','我來迎戰！兩軍為證！','受けて立とう！両軍の前で決着だ！')]
    ];
    this.introTick(0);
  }
  introTick(dt){
    const s=this.intro;
    s.t+=dt*(this.c.b.quickBattle?1.28:1);
    if(s.t>=7.6)return this.endIntro();
    const phase=s.t<2.3?0:s.t<5.02?1:2;
    if(phase!==s.phase){
     s.phase=phase;
     const line=this.dialogue.firstChild,[who,words]=this.callLines[phase];
     const speaker=document.createElement('strong');speaker.textContent=who;
     line.replaceChildren(speaker,document.createTextNode(words));W.markNames?.(line);
     W.play(phase?'march':'drums');
    }
    for(const [i,u] of this.actors.entries()){
      // A charge has a short period at full speed and a longer braking
      // phase. Substep at low refresh rates so each hoof keeps its contact.
      const steps=Math.max(1,Math.ceil(dt*90)),step=dt/steps;
      if(!dt)u.ride=null;
      for(let j=0;j<steps;j++){
        const v=Math.min(1,Math.max(0,(s.t-dt+(j+1)*step-(i?4.53:1.84))/1.58));
        const eased=v<.18?v*v/.36:v<.65?v-.09:.735-(1-v)*(1-v)/.7;
        u.x=s.x[i]+(i?1:-1)*5.14*(1-eased/.735);
        W.advanceMount?.(u,step,!i);
      }
    }
  }
  endIntro(){
    if(!this.intro)return;
    for(const [i,u] of this.actors.entries()){
     u.x=this.intro.x[i];u.ride=null;W.advanceMount?.(u,0,!i);
    }
    this.intro=null;this.dialogue.remove();$('box').classList.remove('mustering');
    this.c.frameAt=0;this.c.field.dirty=true;this.hud();
  }
  // The same clock drives the opponent, touch hints and parry resolution.
  contactWindow(){return this.q.style==='lance'?.48:.42;}
  coach(){
    const {p,q,c}=this,L=W.local,go=this.canRush(),b=this.bind,open=this.inBand();
    const waiting=L('Watch the spear','창끝을 보세요','留意槍尖','槍先を見よう');
    let key=-1,line=waiting;
    if(c.paused||this.finished||this.intro)line=c.paused?t('stopped'):'';
    else if(this.chain){
      const combo=this.chain;
      if(combo.queued)line=this.words.linked;
      else{key=combo.key;line=this.words.second+' · '+this.names[combo.move];}
    }
    else if(b){
      if(open){key=0;line=this.words.now;}
      else line=L('Wait for gold','금빛을 기다리세요','等候金光','金色を待とう');
    }else if(p.queued&&q.wind)line=this.words.queued;
    else if(p.rush)line=L('Get ready to thrust','찌르기 준비','準備出槍','突きの準備');
    else if(this.hide)line=t('coverHelp');
    else if(p.stun)line=L('Recovering…','회복 중…','恢復中…','体勢を戻している…');
    else if(this.precision&&p.bounce&&this.coolText)line=this.text;
    else if(this.precision&&q.wind>0){
      const heavy=q.style==='lance',sweep=q.style==='delay',time=q.wind;
      if(p.dodge||p.guard)line=heavy&&p.guard?L('Heavy blow breaks guard','강타에 방어가 뚫립니다'):sweep&&p.dodge?L('Sweep catches a dodge','회피를 노리는 휩쓸기'):L('Wait for contact','맞닿을 때까지 기다리세요');
      else if(time>this.contactWindow())line=heavy?L('Heavy blow · wait to dodge','강타 · 회피 준비'):sweep?L('Sweep · wait to block','휩쓸기 · 방어 준비'):q.flurry?L('Double strike · two blocks','연속 찌르기 · 두 번 막기'):L('Watch the point · wait','창끝을 보고 기다리세요');
      else{
        key=heavy?2:1;
        line=heavy?L('Dodge now!','지금 회피!'):q.flurry?L('Block 1 of 2','첫 타 방어!'):L('Block now!','지금 방어!');
      }
    }
    else if(q.wind>0&&p.slip&&p.slip>=q.wind)line=L('Sidestep · get ready','회피 중 · 반격 준비','側閃 · 準備反擊','回避中 · 反撃の準備');
    else if(q.wind>0&&q.style==='lance'&&p.guard&&p.early&&!p.evade){
      if(q.wind>.68)line=L('Early block · prepare to dodge','방어가 빨라요 · 회피 준비','格擋太早 · 準備閃避','防御が早い · 回避の準備');
      else{key=2;line=L('Dodge for a counter','회피 후 반격','閃避後反擊','回避して反撃');}
    }
    else if(q.wind>0&&q.style==='lance'&&!p.evade&&!p.guard&&!p.cut){
      if(q.wind>.68)line=L('Watch for the dive','내려찍기를 조심하세요','提防飛撲','飛び込みに注意');
      else{key=2;line=L('Dodge now! Swipe or tap','지금 회피! 밀거나 누르세요','滑動或點擊閃避！','スワイプかタップで回避！');}
    }
    else if(q.wind>0&&q.style==='delay'&&q.wind>.8&&!p.guard&&!p.cut)line=this.words.flank;
    else if(q.wind>0&&!p.guard&&!p.guardCool&&!p.cut){
      key=1;line=L('Block now!','지금 막기!','現在格擋！','今だ、防げ！');
    }else if(p.guard&&q.wind>0)line=L('Guard up · wait','방어 중 · 기다리세요','格擋中 · 等候','防御中 · 待とう');
    else if((q.exposed||p.surprise)&&!p.cool){
      key=0;line=L('Counter! Tap Thrust','반격! 찌르세요','反擊！快突刺','反撃！突こう');
    }else if(this.coolText>0&&this.text&&!q.wind&&!p.rush&&!p.cut&&!p.stun&&!q.exposed)line=this.text;
    else if(go){
      key=0;line=L('Tap Charge · Auto-aim on','돌진을 누르세요 · 자동 조준','點擊衝鋒 · 自動瞄準','突進をタップ · 自動照準');
    }else if(q.stun||p.cut)line=waiting;
    else if(q.rebuff>0)line=L('Too early · watch the tip','너무 빨라요 · 창끝을 보세요','太早了 · 留意槍尖','早すぎる · 槍先に注意');
    if(this.precision&&q.wind&&!c.paused&&!this.finished&&!this.intro&&!this.bind){
      const reach=this.contactWindow();
      this.stage.dataset.beat=q.wind<=reach?'now':'watch';
      this.stage.style.setProperty('--beat',String(1-q.wind/q.duration));
      this.stage.style.setProperty('--window',String(reach/q.duration*100)+'%');
    }else delete this.stage.dataset.beat;
    this.buttons.forEach((el,i)=>{
      el.classList.remove('ready');el.classList.toggle('nextMove',i===key&&!el.disabled);
    });
    const inst=$('instructions'),notice=$('guardNotice');
    const brink=this.hot&&!this.first&&max(this.c.b.duel.score.A,this.c.b.duel.score.D)===this.goal-1&&!this.finished;
    const help=this.first&&go?(this.hot?L('Land 5 hits. Tap the gold button.','다섯 번 맞히세요. 금빛 버튼을 누르세요.','擊中五次。點金色按鈕。','五本先取。金色のボタンを押そう。')+' '+(({fierce:L('He is a fierce attacker: dodge his heavy blows and expect two in a row.','상대는 맹공형입니다. 무거운 일격은 피하고 연속 공격에 대비하세요.','對手猛攻：重擊要閃，提防連擊。','相手は猛攻型。重い一撃は避け、連撃に備えよ。'),guarded:L('He defends patiently. Counter as soon as you see an opening.','상대는 수비형입니다. 반격을 잘 받아치니 확실한 틈을 노리세요.','對手善守：會架開反擊，看準破綻再刺。','相手は守備型。反撃を受け流すので、確かな隙を突け。'),sly:L('He is a trickster: his timing keeps changing, so watch the spear.','상대는 책략형입니다. 박자가 계속 바뀌니 창끝을 보세요.','對手多詐：節奏多變，盯住槍尖。','相手は策士型。間合いが変わるので槍先を見よ。')})[this.manner]||''):L('Land 3 hits. Tap the gold button.','세 번 맞히세요. 금빛 버튼을 누르세요.','擊中三次。點金色按鈕。','三本先取。金色のボタンを押そう。')):line;
    const guide=this.precision&&!this.first&&!b&&!this.chain&&!c.paused?
      L('Block sweeps · Dodge heavy blows · Counter after contact','휩쓸기는 방어 · 강타는 회피 · 맞받은 뒤 반격'):help;
    inst.textContent=guide;inst.dataset.hint=guide;
    notice.textContent=line;notice.hidden=!!b||!line;
    notice.dataset.mode=this.chain?'chain':key>=0?'suggested':'';
    this.stage.classList.toggle('firstMove',this.first);
  }
  moves(){
   const L=W.local;
   const title=L('Combos','연속기','連招','連携技');
   this.names={
    break:L('Sky Breaker','파천격','破天擊','破天撃'),
    rise:L('Rising Dragon','승룡','升龍','昇竜'),
    sweep:L('Crescent Moon','초승달','新月','三日月'),
    tiger:W.tigerName()
   };
   const row=(id,start,hint)=>'<div><h3>'+this.names[id]+'</h3><span>'+start+' → '+t('thrust')+'</span><p>'+hint+'</p></div>';
   this.stage.insertAdjacentHTML('beforeend','<button id="moveList">'+title+'</button><aside id="comboName" role="status" hidden></aside>'+
    '<dialog id="combos" aria-labelledby="comboHead"><header><h2 id="comboHead">'+title+'</h2><button>'+W.nav.back()+'</button></header>'+
      (this.c.b.rescue?'':row('break',t('thrust'),L('Charge, then tap Thrust in the gold band to vault above the spears. He’ll read a second charge.','돌진 후 마름모가 금빛 띠에 들어오면 다시 찔러 공중으로 뛰어오르세요. 다음에는 다른 기술을 쓰세요.','直線衝鋒，菱形進入色帶時再刺。得手後換招。','正面から突進。ひし形が帯に入ったらもう一度突く。成功したら技を変えよう。')))+
      row('rise',t('guard'),L('Block when the ring closes. Thrust as the spears meet to lift his guard.','원이 좁혀질 때 막고, 창이 맞닿으면 곧바로 찔러 올리세요.','光圈收緊時格擋，雙槍相碰時向上挑。','輪が縮んだら防ぎ、槍が当たる瞬間に突き上げよう。'))+
      row('sweep',t('dodge'),L('Dodge the dive. Tap Thrust as he passes to spin through the air.','내려찍기를 피한 뒤 상대가 지나갈 때 찌르면 공중에서 회전합니다.','向側面閃過敵槍，擦身而過時出槍橫掃。','横にかわし、相手が通り過ぎる時に突いて薙ぎ払おう。'))+
      row('tiger',t('inCover'),L('Stay hidden for a moment. Step out and thrust quickly for a longer lunge.','잠시 몸을 숨기세요. 나오는 순간 찌르면 더 멀리 돌진합니다.','先躲在掩體後，現身立刻出槍，突進更遠。','少し隠れ、飛び出すと同時に突くと遠くまで踏み込める。'))+
      '<footer>'+(this.c.b.rescue?L('First to two. A draw leaves the road blocked.','두 점 선승. 비기면 길이 막힙니다.','先得兩分。平手則道路仍被封鎖。','二本先取。引き分けなら道は塞がれたまま。'):this.c.b.campaignField?L('First to 5 hits wins the duel. Block 6 times at a tied score to draw. He strikes faster as the duel goes on, and sometimes twice in a row.','다섯 번 먼저 맞히면 일기토에서 이깁니다. 동점일 때 여섯 번 막으면 비깁니다. 대결이 길어질수록 상대가 빨라지고, 두 번 연달아 찌르기도 합니다.','先得五分者勝。平分時格擋六次則平手。對手越戰越快，有時連刺兩次。','五本先取。同点で六回防ぐと引き分け。相手は次第に速くなり、二連続で突くこともある。'):t('touch3'))+'</footer></dialog>');
   this.moveList=$('moveList');this.book=$('combos');this.move=$('comboName');
   this.moveList.onclick=()=>{
     if(this.finished)return;
     this.wasPaused=this.c.paused;this.c.paused=true;this.clearInputs();this.book.showModal();
   };
   this.book.oncancel=e=>{e.preventDefault();this.book.close();};
   this.book.querySelector('button').onclick=()=>this.book.close();
   this.book.onclose=()=>{if(!this.released){this.c.paused=this.wasPaused;this.c.frameAt=0;this.c.sync();}};
  }
  challenge(){
   const L=W.local;
   this.techniques=new Set();this.clashes=0;this.readCharge=false;
   this.words={
    charge:L('Charge','돌진','衝鋒','突進'),
    lead:L('Tap Charge · Auto-aim on','돌진을 누르세요 · 자동 조준','點擊衝鋒 · 自動瞄準','突進をタップ · 自動照準'),
    teach:L('Charge, then thrust when ◆ enters the band.','돌진 후 ◆가 띠에 들어오면 찌르세요.','衝鋒後，◆ 進入色帶時出槍。','突進後、◆ が帯に入ったら突こう。'),
    rush:L('Closing in','접근 중','正在逼近','接近中'),
    wait:L('Wait for the band','띠를 기다리세요','等候時機','帯まで待とう'),
    now:L('Thrust now!','지금 찌르기!','出槍！','今だ、突け！'),
    early:L('Too early','너무 빨라요','太早了','早すぎる'),
    late:L('Too late','늦었어요','太遲了','遅すぎる'),
    read:L('He’s ready','간파당했어요','已被看穿','見切られた'),
    adapt:L('He expects a charge. Block or dodge, then thrust.','돌진을 읽혔어요. 막거나 피한 뒤 찌르세요.','他看穿了衝鋒。格擋或閃避後再刺。','突進を読まれた。防ぐかかわしてから突こう。'),
    seals:L('Win with three different moves to earn all three seals.','서로 다른 세 기술로 승리해 인장 세 개를 모으세요.','用三種招式取勝，集齊三枚印記。','異なる三つの技で勝利し、三つの印を集めよう。'),
    count:L('Seals','인장','印記','印'),
    retry:L('Rematch','다시 대결','再戰','再戦'),
    master:L('Three seals earned','인장 세 개 획득','三印齊全','三つの印を獲得')
   };
   this.stage.insertAdjacentHTML('beforeend','<div class="spearTiming" hidden aria-hidden="true"><div><i></i><b></b></div><span></span></div>');
   this.gauge=this.stage.querySelector('.spearTiming');
   Object.assign(this.words,{
     flank:L('Side attack · watch the tip','측면 공격 · 창끝을 보세요','側擊 · 留意槍尖','横からの攻撃に注意'),
     second:L('Bonus hit','추가 공격','追擊','追撃'),
     spin:L('Spin','회전','迴旋','回転'),lift:L('Lift','올리기','挑擊','斬上げ'),
     queued:L('Ready!','준비 완료!','準備好！','準備完了！'),
     linked:L('Double strike!','두 번 연속!','二連擊！','二連撃！'),
     hit:L('Clean hit!','명중!','命中！','命中！'),
     again:L('Again! Block!','한 번 더! 막으세요!','再來！格擋！','もう一度！防げ！'),
     riposte:L('He turns it! Block!','받아쳤습니다! 막으세요!','被架開！快格擋！','受け流された！防げ！'),
   });
   const note=document.createElement('p');note.className='chainNote';
   note.textContent=L('After a counter, tap Spin or Lift before the gold bar runs out to land a second hit.','반격 후 금빛 게이지가 사라지기 전에 회전 또는 올리기를 누르면 한 번 더 공격합니다.','反擊後，趁金條未消失按迴旋或挑擊，可再擊一次。','反撃の後、金色のバーが消える前に回転か斬上げで追撃しよう。');
   this.book.querySelector('header').after(note);
   this.stage.insertAdjacentHTML('beforeend','<div class="chainMeter" hidden aria-hidden="true"><i></i></div>');
   this.meter=this.stage.querySelector('.chainMeter');
   if(!this.c.b.plan)this.book.querySelector('footer').append(' '+this.words.seals);
   if(this.c.b.quickBattle)this.book.querySelector('footer').textContent=L('First to three hits wins. ','세 번 먼저 맞히면 승리합니다. ','先得三分獲勝。','三本先取。')+this.words.seals;
   this.best=0;try{this.best=Number(localStorage.getItem('hiddenTiger:tianshui:seals'))||0;}catch{}
  }
  // A charge only closes an unobstructed gap. The enemy has priority if
  // the lance is already committed, and will read consecutive charges.
  canRush(){
   const {p,q}=this;
   return !!this.gauge&&!this.readCharge&&!p.cut&&!p.dodge&&!p.guard&&!p.cool&&!p.stun&&!p.surprise&&
    !q.exposed&&!q.stun&&!q.wind&&!q.cut&&dist(p,q)>(p.mounted?3.81:3.39)&&dist(p,q)<(this.runIn&&p.mounted?12.75:10)&&!between(p,q,this.cover,.38);
  }
  lockSpears(){
   const {p,q}=this;
   const n=this.clashes++,gate=this.c.b.plan==='gate',duration=(n?1.84:2.32)+(gate?.18:0);
   const middle=n?.5:.535;let width=(n?.31:.41)+(gate?.03:0);
   if(this.c.b.campaignField){
     const g=this.c.game.s.gens,d=this.c.b.duel,mine=g[d.A],theirs=g[d.D];
     width=Math.max(.13,Math.min(.36,(n?.2:.27)*(1+.07*((mine?mine.atk:2)-(theirs?theirs.def:2)))));
   }
   this.bind={t:0,duration,lo:middle-width,hi:middle+width};
   this.gauge.hidden=false;
   this.gauge.style.setProperty('--left',(middle-width)*100+'%');
   this.gauge.style.setProperty('--width',width*200+'%');
   p.rush=p.cut=p.cool=p.follow=q.cut=q.follow=q.wind=q.guard=0;
   p.locked=q.locked=true;p.yaw=dir(p,q);q.yaw=dir(q,p);
   this.lookAt();this.coolText=0;
   this.contact((p.x+q.x)/2,p.mounted?2.26:1.83,(p.z+q.z)/2);
   this.gaze('wei',.54);this.c.impactWord('melee',this.impact);W.play('steel');this.hitStop=0;
  }
  inBand(){
   const b=this.bind;
   return b&&b.t>=b.lo*b.duration&&b.t<=b.hi*b.duration;
  }
  unlock(){
   this.p.locked=this.q.locked=false;this.bind=null;
   if(this.gauge)this.gauge.hidden=true;
  }
  answerClash(action){
   const {p,q}=this,ok=this.inBand(),early=this.bind.t<this.bind.lo*this.bind.duration;
   this.unlock();
   if(action==='thrust'&&ok){
     if(this.clashes===1)this.exchange=0; // A canceled windup is not a completed attack.
     this.beginMove('break');p.cut=.48;p.cool=.81;p.queued=0;p.opening=null;
     q.exposed=.63;q.cool=.83;q.aim=dir(q,p);p.yaw=dir(p,q);
     this.contact(p.x*.42+q.x*.58,1.87,p.z*.42+q.z*.58);
     W.play('break');return;
   }
   this.prepare();q.duration=q.wind=.64;
   if(action==='dodge'||action==='guard'){
     // Breaking away resets the distance. It cannot manufacture a free counter.
     if(this.precision){
       q.wind=q.flurry=0;q.cool=.86;p.bounce=.32;p.cool=.38;p.follow=.21;
       this.message('turned',.46);return;
     }
     q.duration=q.wind=.31;this.action(action);return;
   }
   p.bounce=.27;p.cool=.72;p.follow=.21;
   this.text=early?this.words.early:this.words.late;this.coolText=.34;W.play('drums');
  }
  beginMove(id){
    const p=this.p;
    p.special=id;p.motion=id?.58:0;
    if(!id)return;
    this.gaze('shu',.69);this.slow=.91;this.move.textContent=this.names[id];this.move.hidden=false;
    this.stage.classList.add('special');W.play('march');
  }
  // A counter can link into one more technique. Don't interrupt the first
  // rider's landing. Buffer a fast tap until both feet are back in position.
  offerChain(first){
    const spin=first==='rise';
    this.chain={key:spin?2:1,move:spin?'sweep':'rise',time:0,window:.9,queued:false};
    this.meter.hidden=false;this.meter.firstChild.style.transform='scaleX(1)';
    this.stage.classList.add('chainOpen');W.play('cue');
  }
  dropChain(){
    this.chain=null;
    if(this.meter)this.meter.hidden=true;
    this.stage.classList.remove('chainOpen');
  }
  advanceChain(dt){
    const link=this.chain,{p,q}=this;
    link.time+=dt;
    if(this.hide||dist(p,q)>=4.5||p.stun||link.time>link.window){this.dropChain();return;}
    this.meter.firstChild.style.transform='scaleX('+(1-link.time/link.window)+')';
    if(!link.queued||p.motion||p.dodge)return;
    this.dropChain();
    this.linked=true;
    q.stun=q.wind=0;q.exposed=.62;q.cool=.85;
    p.opening=link.move;p.cool=p.guard=p.queued=0;
    this.action('thrust');
    this.move.textContent=this.words.linked;
  }
  controls(){
   this.events=new AbortController();
   const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:this.events.signal});
   const {c,stick}=this,host=c.field.host;
   let look=null,thumb=null,holdTimer;
   const stickMove=e=>{
    if(e.pointerId!==thumb)return;
    const r=stick.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2;
    const radius=hypot(dx,dy),d=max(r.width*.39,radius);
    // A relaxed thumb stays still. Filter small, unintended diagonal inputs.
    const dead=r.width*.077,scale=max(0,radius-dead)/max(1,d-dead);
    const norm=max(1,radius);
    this.axis={x:abs(dx)<abs(dy)*.23?0:dx/norm*scale,y:abs(dy)<abs(dx)*.23?0:-dy/norm*scale};
    stick.firstChild.style.transform='translate('+dx/d*72+'%,'+dy/d*72+'%)';
    if(radius>dead)this.start();
   };
   const clear=()=>{thumb=null;this.axis={x:0,y:0};stick.firstChild.style.transform='';};
   this.clearInputs=()=>{clearTimeout(holdTimer);clear();this.keys.clear();look=null;this.lock=0;};
   on(stick,'pointerdown',e=>{if(this.blocked())return;thumb=e.pointerId;stick.setPointerCapture(thumb);stickMove(e);});
   on(stick,'pointermove',stickMove);
   for(const name of ['pointerup','pointercancel','lostpointercapture'])on(stick,name,e=>{if(e.pointerId===thumb)clear();});
   // One thumb can steer while another pans the view or taps a skill.
   for(const name of ['onpointerdown','onpointermove','onpointerup','onpointercancel','onlostpointercapture'])host[name]=null;
   on(host,'pointerdown',e=>{
    if(this.blocked()||look||e.target!==c.field.canvas)return;
    host.setPointerCapture(e.pointerId);
    look={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:this.yaw,pitch:this.pitch,at:performance.now()};
    holdTimer=setTimeout(()=>{
      if(!look||look.moved||this.blocked())return;
      look.held=true;this.action('guard');
    },205);
   });
   on(host,'pointermove',e=>{
    if(!look||look.id!==e.pointerId||this.blocked())return;
    const x=e.clientX-look.x,y=e.clientY-look.y;
    if(!look.moved&&hypot(x,y)<(e.pointerType==='touch'?13:7))return;
    if(look.held)return;
    clearTimeout(holdTimer);look.moved=true;
    if(e.pointerType==='touch'&&this.q.wind&&performance.now()-look.at<270&&abs(x)>abs(y)*1.3)return;
    this.lock=Infinity;
    this.yaw=look.yaw-x*2.55/host.clientWidth;
    this.pitch=max(-.07,min(.6,look.pitch-y*.0036));c.field.dirty=true;
   });
   on(host,'pointerup',e=>{
    if(look?.id!==e.pointerId)return;
    clearTimeout(holdTimer);
    const x=e.clientX-look.x,y=e.clientY-look.y;
    if(!look.held&&e.pointerType==='touch'&&this.q.wind&&abs(x)>42&&abs(x)>1.3*abs(y)&&performance.now()-look.at<270){
      this.pitch=look.pitch;this.lookAt();this.action('dodge',Math.sign(x));
    }else if(look.moved)this.lock=.72;
    else if(!look.held)this.action('thrust');
    look=null;
   });
   for(const name of ['lostpointercapture','pointercancel'])on(host,name,e=>{if(look?.id===e.pointerId){clearTimeout(holdTimer);look=null;this.lock=0;}});
   on(host,'contextmenu',e=>e.preventDefault());
   const skills={KeyJ:'thrust',KeyK:'guard',Space:'dodge',Digit1:'thrust',Digit2:'guard',Digit3:'dodge'};
   const walk=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
   on(document,'keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||this.blocked())return;
    const k=e.code;
    if(k==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
    if(walk.includes(k)||skills[k])e.preventDefault();
    if(e.repeat)return;
    if(walk.includes(k)){this.keys.add(k);this.start();}
    else if(skills[k])this.action(skills[k]);
    else if(k==='KeyF')this.action('mount');
    else if(k==='KeyR')this.action('focus');
    else if(k==='KeyV')c.act('cam');
   });
   on(document,'keyup',e=>this.keys.delete(e.code));
   on(window,'blur',this.clearInputs);
  }
  blocked(){return !!this.intro||this.optionsOpen||this.c.paused||this.c.panelOpen||this.finished||this.c.closed;}
  start(){
   if(this.blocked())return;
   if(!this.c.live){this.c.live=true;this.c.frameAt=0;this.first=false;this.c.sync();W.play('march');}
   this.c.field.dirty=true;
  }
  movement(){
   const down=(a,b)=>Number(this.keys.has(a)||this.keys.has(b));
   const x=this.axis.y+down('KeyW','ArrowUp')-down('KeyS','ArrowDown');
   const z=this.axis.x+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
   const d=max(1,hypot(x,z));
   return {x:(x*cos(this.yaw)-z*sin(this.yaw))/d,z:(x*sin(this.yaw)+z*cos(this.yaw))/d};
  }
  message(id,life=.72){this.text=t(id);this.coolText=life;}
  gaze(side,span){
   const el=this.eyePanel;
   if(!el||this.c.field.reduced)return;
   if(this.c.b.campaignField){
     const art=W.campaign.face(this.c.game.s.gens[this.c.b.duel[side==='shu'?'A':'D']]);
     if(!art)return;
     el.firstChild.innerHTML=art;
   }
   el.dataset.side=side;this.eyeSpan=this.eyeTime=span;
   el.style.transform='translateX(-112%)';el.hidden=false;
  }
  frameGaze(dt){
   const el=this.eyePanel;
   if(!el||el.hidden)return;
   this.eyeTime=max(0,this.eyeTime-dt);
   if(!this.eyeTime||this.finished){el.hidden=true;return;}
   const u=1-this.eyeTime/this.eyeSpan,inset=Math.max(0,1-u*6.5),outset=Math.max(0,(u-.78)/.22);
   el.style.transform='translateX('+(-105*(inset**3+outset**2))+'%)';
  }
  cutin(side,duration){this.inkTime=duration;this.inkSide=side;this.inkAttack=true;}
  action(a,side=0){
   if(this.blocked())return;
   const {c,p,q}=this;
   const skill=['thrust','guard','dodge'].indexOf(a);
   if(this.chain&&skill>=0){
     if(this.precision&&!this.chain.queued&&skill!==this.chain.key){
       this.dropChain();this.hud();return;
     }
     if(skill===this.chain.key&&!this.chain.queued){
       this.chain.queued=true;W.play('select');this.hud();
     }
     return;
   }
   if(this.bind){
    if(['thrust','guard','dodge'].includes(a))this.answerClash(a);
    this.hud();return;
   }
   if(a==='focus'){this.lookAt();this.pitch=.19;c.field.zoom=1;c.field.dirty=true;return;}
   if(a==='mount'&&(p.rush||p.motion))return;
   if(a==='mount'){
    if(!p.mounted&&(this.cover.some(o=>dist(o,p)<o.r+.78)||dist(p,q)<2.1)){
     this.message('blockedWay');this.hud();return;
    }
    p.mounted=!p.mounted;W.advanceMount?.(p,0);p.r=p.mounted?.78:.36;c.field.dirty=true;
    this.camBar.querySelector('[data-act=mount]').textContent=t(p.mounted?'onFoot':'rideHorse');
    this.coolText=0;this.hud();return;
   }
   this.start();
   if(p.stun)return;
   // A strike commits the rider. Do not chain simultaneous inputs into a free dodge or auto-counter.
   if(this.precision&&a==='thrust'&&q.wind&&(p.guard||p.dodge)){
     // Releasing a guard to strike before impact leaves the rider open.
     p.guard=0;p.bounce=.26;p.cool=.5;
     this.text=W.local('Too soon · wait for contact','너무 빨라요 · 막은 뒤 찌르세요');this.coolText=.62;
     return;
   }
   if(this.precision&&skill>=0&&(p.cut||p.bounce||p.dodge||p.guard&&!q.exposed))return;
   if(p.rush){
    if(a==='thrust')return;
    p.rush=0;
   }
   if(a==='thrust'&&this.canRush()){
    p.rush=1.44;p.special=null;p.queued=0;p.opening=null;
    p.yaw=dir(p,q);this.lookAt();W.play('charge');this.hud();return;
   }
   // A thumb tap near the end of a dodge or just before contact is queued.
   if(!this.precision&&a==='thrust'&&(p.dodge||(q.wind>0&&(p.guard||p.slip>=q.wind)))){
    p.queued=max(.58,q.wind+.35);this.hud();return;
   }
   if(p.dodge)return;
   if(a==='thrust'&&!p.cool){
    const ready=dist(p,q)<(p.surprise?5.1:4.5)&&!between(p,q,this.cover);
    this.beginMove(ready?(p.surprise?'tiger':q.exposed&&p.opening?p.opening:null):null);
    p.queued=0;p.opening=null;
    p.cut=.48;p.cool=.81;p.guard=0;p.follow=0;
    this.lookAt();p.yaw=dir(p,q);W.play('select');
    if(dist(p,q)<5)this.cutin(0,.37);
   }else if(a==='guard'&&!p.guardCool&&!p.cut){
    p.early=q.style==='lance'&&(!q.wind||q.wind>(c.b.plan==='pass'?.78:.62));
    p.blockLength=this.hot&&this.exchange>2?.5:max(c.b.plan==='pass'?.81:.69,this.guided?q.wind+.23:0);p.guard=p.blockLength;p.guardCool=this.hot&&this.exchange>2?.7:.92;this.lookAt();p.yaw=dir(p,q);
    if(this.precision){p.guard=p.blockLength=this.contactWindow()+.02;p.guardCool=.85;}
    W.play('click');
   }else if(a==='dodge'&&!p.evade){
    const v=this.movement();p.dash=side?this.yaw+side*PI/2:hypot(v.x,v.z)>.2?atan2(v.z,v.x):this.yaw+this.sweep*PI/2;
    p.dashSide=sin(p.dash-this.yaw);
    const read=q.wind>0&&q.wind<=(this.precision?this.contactWindow():q.style==='lance'?.69:.46);
    if(read)q.aim=dir(q,p);
    p.dodge=.42;p.evade=1.19;p.slip=read?q.wind+.52:.46;p.cut=p.guard=0;W.play('march');
   }
   this.hud();
  }
  lookAt(){this.lock=0;this.yaw=dir(this.p,this.q);}
  blocksLabel(){return t('blocks',this.parries).replace('/3','/'+this.drawAt);}
  // How far the duel has come. Every point and every block quickens the rival.
  heat(){const d=this.c.b.duel;return this.hot?d.score.A+d.score.D+.5*this.parries:0;}
  tempo(){const d=this.c.b.duel,last=this.hot&&max(d.score.A,d.score.D)>=this.goal-1;return max(.45,1-.085*this.heat())*(last?.82:1);}
  point(which,parry=false){
   const {p,q,c}=this,d=c.b.duel;
   if(parry){this.parries++;this.message('justBlocked');W.play('steel');}
   else{
    d.score[which]++;c.showScore();
    if(c.b.campaignField)document.querySelector('#box [data-act=duelBack]')?.remove();
    if(this.escort){
     this.escort.style.setProperty('--distance',(d.score.A*50)+'%');
     this.escort.classList.toggle('pursued',which==='D');
    }
    if(which==='A'&&this.words){
      this.text=this.linked?this.words.linked:this.words.hit;this.coolText=.86;
    }else this.message(which==='A'?'touch':'enemySwing');
    W.play('hit');
   }
   if(this.techniques){
    this.readCharge=which==='A'&&p.special==='break';
    if(which==='A'&&p.special)this.techniques.add(p.special);
   }
   d.passes.push({point:which,parry,move:which==='A'?p.special:null});
   const f=parry?.48:which==='A'?.81:.19;
   this.contact(p.x+(q.x-p.x)*f,which==='A'||p.mounted?1.99:1.33,p.z+(q.z-p.z)*f);
   const terminal=d.score[which]>=this.goal;
   const hit=parry?'guard':which==='A'&&p.special?p.special:terminal?'finish':
     which==='D'?'strike':q.exposed?'counter':'thrust';
   c.impactWord(hit,this.impact);
   p.rush=0;
   const loser=which==='D'?p:q;
   loser.stun=parry?.25:.71;
   q.exposed=parry?1.43:0;p.surprise=0;
   if(parry){
     if(!c.field.reduced)this.slow=c.b.rescue?.42:.34;
     p.opening='rise';p.guard=.19;p.cool=0;this.message('counter',.73);}
   else{
    p.cool=max(p.cool,.81);p.guard=0;p.opening=null;
    if(which==='A'&&p.special){this.slow=max(this.slow,.59);this.hitStop=.11;}
   }
   if(p.cut)p.follow=.31;
   if(which==='D'||parry)q.follow=.32;
   p.cut=q.cut=q.wind=0;q.cool=(parry?1.47:1.61)*this.tempo();this.sweep*=-1;
   if(which==='D')this.cutin(1,.45);
   if(which==='A'||parry)this.cutin(0,.54);
   if(!parry&&which==='A'&&this.guided&&!terminal&&!this.linked&&['rise','sweep'].includes(p.special)){
     this.offerChain(p.special);
   }
   this.linked=false;
   if(max(d.score.A,d.score.D)>=this.goal||(!c.b.quickBattle&&this.parries>=this.drawAt&&d.score.A===d.score.D))this.settle();
  }
  settle(){
    this.endIntro();
    const {c}=this,b=c.b,d=b.duel;
    this.finished=true;this.dropChain();this.unlock();this.clearInputs();this.recover=1.1;
    d.won=d.score.A===d.score.D?'tie':d.score.A>d.score.D?'A':'D';
    if(this.techniques&&!b.plan){
     const n=this.techniques.size;
     // Only a won duel improves the personal best. Never modify campaign saves.
     if(d.won==='A'&&n>this.best){
      this.best=n;try{localStorage.setItem('hiddenTiger:tianshui:seals',String(n));}catch{}
     }
     d.trial={n,best:this.best,moves:[...this.techniques].map(k=>this.names[k]),words:this.words};
    }
    b.log.push({duel:d});
    if(d.won!=='tie'&&!b.campaignField)b.over=d.won==='A'?'win':'lose';
    if(b.campaignField){
      this.ink.innerHTML=d.won==='tie'?'':W.campaign.face(c.game.s.gens[d[d.won]]);
      this.ink.hidden=!this.ink.firstChild;
    }
    this.inkTime=.9;this.inkSide=d.won==='D'?1:0;this.inkAttack=false;
    this.message(d.won==='tie'?'closeDraw':d.won==='A'?'bWin':'bLose',1.1);
    if(b.campaignField&&d.won!=='tie')this.text=t(d.won==='A'?'duelUp':'duelDown',Math.round(100*W.duelEdge(b)));
    c.showScore();
  }
  resolve(){
    const {c}=this,b=c.b;
    this.release();
    if(b.rescue){
      // On a tie the already-outnumbered escort cannot reopen the route.
      if(b.duel.won==='tie')b.over='lose';
      c.finish();return;
    }
    if(b.campaignField&&b.role==='both'){
     // The duel only opens a campaign battle. Its winner's army takes heart, then both armies fight for the city.
     c.game.afterDuel(b);b.plan=null;
     document.querySelector('#box [data-act=duelBack]')?.remove();
     c.arena=null;c.field.roam=null;c.deploy();return;
    }
    if(b.duel.won==='tie'&&b.role==='both'){
     c.arena=null;c.field.roam=null;c.deploy();return;
    }
    if(b.duel.won==='tie'){
     if(b.quickBattle)c.game.auto(b);
     else{c.game.round(b,'hold',false);b.withdrew=true;c.game.quit(b);}
    }
    c.finish();
  }
  // The raised point is a warning. Only the final extension can score.
  prepare(){
    const q=this.q;
    const n=this.exchange++;
    // A planted lance commits early. A sweep punishes a repeated sidestep.
    q.style=this.guided&&n>0&&(n%3===1||this.parries&&q.style!=='lance')?'lance':
      n%3===0?'drive':n%3===1?'quick':'delay';
    if(this.hot&&n>0){
      if(this.manner==='fierce'&&n%2===1)q.style='lance';
      if(this.manner==='sly')q.style=['drive','quick','delay','delay'][Math.floor(Math.random()*4)];
    }
    // Vary the approach after the introductory straight attack. Keep a
    // dive readable and never follow a dive with another dive.
    if(this.guided&&n>1&&q.style!=='lance')q.style=Math.random()<.56?'delay':'quick';
    if(this.precision&&n>0&&this.sameDefense>=2)q.style=this.lastDefense==='guard'?'lance':'delay';
    q.duration=(q.style==='lance'?1.22:q.style==='quick'?.94:q.style==='delay'?1.46:1.15)+.13*Math.random();
    if(this.hot){
      q.duration*=max(.62,1-.06*this.heat())*(this.manner==='guarded'?1.1:this.manner==='fierce'?.94:this.manner==='sly'?.85+.4*Math.random():1);
      // Now and then two blows come as one attack. The first must be turned and the second met at once.
      q.flurry=!this.second&&q.style!=='lance'&&q.style!=='delay'&&this.heat()>=1.5&&Math.random()<(this.manner==='fierce'?.7:this.manner==='guarded'?.2:.45);
    }
    this.second=false;
    if(this.precision)q.duration=max(q.duration,.83);
    q.wind=q.duration;q.aim=dir(q,this.p);q.guard=0;q.cut=q.follow=0;
    W.play('drums');
  }
  contact(x,y,z,life=.31){
    this.flash=life;this.impact={x,y,z};
    if(!this.c.field.reduced)this.hitStop=.075;
  }
  deflect(){
    const {p,q}=this;
    this.contact(p.x*.38+q.x*.62,p.mounted?1.89:1.65,p.z*.38+q.z*.62);
    this.c.impactWord('turned',this.impact);
    p.cut=0;p.follow=.24;p.cool=.52;p.bounce=.31;
    if(!q.wind){this.prepare();q.duration=q.wind=.92;}
    q.guard=.39;
    W.play('steel');this.message('turned',.34);
  }
  step(dt){
    const {c,p,q}=this;
    c.time=max(0,c.time-dt);this.elapsed+=dt;
    if(this.bind){
     const b=this.bind,old=this.inBand();b.t+=dt;
     for(const u of this.actors){u.run*=Math.exp(-dt*12);u.vx=u.vz=0;}
     if(!old&&this.inBand())W.play('cue');
     if(!c.time)this.settle();
     else if(b.t>=b.hi*b.duration)this.answerClash('late');
     return;
    }
    const last=p.cut,wind=q.wind;
    for(const u of this.actors){
      for(const k of ['stun','cut','guard','dodge','evade','cool','wind','follow','exposed','bounce','guardCool','surprise','queued','slip','motion','rebuff'])
        u[k]=max(0,(u[k]||0)-dt);
    }
    if(this.chain)this.advanceChain(dt);
    if(!q.exposed)p.opening=null;
    // Use wind at the START of this step. Guard must still be up on the
    // exact frame the spear arrives, even if a counter is already queued.
    if(p.queued&&!p.stun&&!p.dodge&&!wind&&!p.cool)this.action('thrust');
    this.lock=max(0,this.lock-dt);
    const v=this.movement(),moving=hypot(v.x,v.z)>.08;
    let speed=(p.mounted?5.65:4.8)*(p.guard?.46:p.cut?.32:p.bounce?.24:1);
    const response=1-Math.exp(-dt*(!moving?24:p.mounted?13:20));
    // Ease off the forward component at spear distance. Keep strafing and retreat unrestricted.
    const gapNow=dist(p,q),bearing=dir(p,q),fx=cos(bearing),fz=sin(bearing);
    if(!this.lock&&!p.rush&&!p.dodge&&gapNow<3.7&&!between(p,q,this.cover)){
      const slow=max(0,fx*v.x+fz*v.z)*min(1,(3.7-gapNow)/1.15);
      v.x-=fx*slow;v.z-=fz*slow;
    }
    p.vx=(p.vx||0)*(1-response)+v.x*speed*response;
    p.vz=(p.vz||0)*(1-response)+v.z*speed*response;
    let dx=p.vx,dz=p.vz;
    if(p.rush){
      p.rush=max(0,p.rush-dt);
      const reach=p.mounted?3.88:3.45;
      if(between(p,q,this.cover,.27)||!p.rush){p.rush=0;this.message('blockedWay');}
      else if(dist(p,q)<=reach){
       p.rush=0;p.cut=.48;p.cool=.81;p.special=null;p.yaw=dir(p,q);
       p.vx=p.vz=dx=dz=0;
      }else{
       this.lookAt();p.yaw=dir(p,q);
       const ramp=min(1,(1.44-p.rush)/.23);
       const launch=this.runIn&&p.mounted?.18+.82*ramp*ramp*(3-2*ramp):min(1,(1.57-p.rush)*4);
       const settle=this.runIn&&p.mounted?min(1,.35+(dist(p,q)-reach)*.58):1;
       const pace=(p.mounted?6.8:5.48)*launch*settle;
       dx=pace*cos(p.yaw);dz=pace*sin(p.yaw);
      }
    }
    if(p.dodge){const power=(this.guided?8.85:11.7)*sin(p.dodge/.42*PI);dx=power*cos(p.dash);dz=power*sin(p.dash);}
    if(p.cut>.27&&dist(p,q)>2.62){
      const lunge=(p.special==='tiger'?14.5:p.special==='sweep'?11.4:q.exposed?9.3:6.4)*sin(PI*(.48-p.cut)/.21);
      dx+=cos(p.yaw)*lunge;dz+=sin(p.yaw)*lunge;
    }
    if(p.stun||p.bounce){const force=p.stun?2.89*p.stun:2.6*p.bounce;dx=-force*cos(dir(p,q));dz=-force*sin(dir(p,q));}
    if(p.dodge||p.stun||p.bounce){p.vx=p.vz=0;}
    attempt(p,dx,dz,this.cover,q,dt);
    const d=dist(p,q),look=dir(p,q);
    // Reacquire the rival while circling. Manual look temporarily overrides tracking.
    if(!this.lock&&(!p.dodge||p.slip))this.yaw=approach(this.yaw,look,dt*(p.slip?13:moving?6.8:7.9));
    const facing=p.rush||p.cut||p.guard||!this.lock?look:this.yaw;
    p.bank=approach(p.bank||0,min(1,max(-1,angle(facing-p.yaw)))*p.run,dt*5);
    p.yaw=approach(p.yaw,facing,dt*13);
    const blocked=between(p,q,this.cover);
    this.hide=blocked;
    let course=look+PI,pace=0;
    if(blocked){
      q.wind=0;this.hiddenFor=(this.hiddenFor||0)+dt;
      if(this.lastSeen&&dist(q,this.lastSeen)>2.8&&this.hiddenFor<1.1){
        course=dir(q,this.lastSeen);pace=1.35;
      }else{
        course=dir(q,blocked)+this.sweep*1.35;
        pace=this.hiddenFor>1.4?1.8:0;
      }
    }else{
      if(this.hiddenFor>.52)p.surprise=1.12;
      this.lastSeen={x:p.x,z:p.z};this.hiddenFor=0;
      if(q.stun){pace=-3.48*q.stun;}
      else if(wind){
        // Commit to a line. A late sidestep carries the player past the tip.
        if(q.wind>(q.style==='lance'?.70:.46))q.aim=approach(q.aim,dir(q,p),dt*6);
        course=q.aim;
        if(q.wind<.28)pace=(q.style==='lance'?8.9:q.style==='quick'?3.55:5.36)*sin(PI*q.wind/.28);
        else if(q.wind>.54&&d<2.95)pace=-.81;
        else if(q.wind>.6&&q.style==='delay'){course+=this.sweep*1.38;pace=1.88;}
      }else if(q.exposed){pace=q.exposed>.61?.33:0;course=q.aim??course;}
      else if(this.chain){pace=0;}
      else if(q.cool>.16){pace=1.72;course+=this.sweep*(d<3.62?2.13:1.34);}
      else if(d>(this.exchange%3===1?3.12:3.48)){
        pace=min(4.1,1.61+(d-3.08)*1.33);
        course+=this.sweep*(.25+.12*sin(this.elapsed*2.4));
        const o=between(q,p,this.cover,q.r+.08);
        if(o){
          const side=angle(dir(q,o)-course)>0?-1:1;
          course+=side*min(1.5,(o.r+q.r+.21)/max(.1,dist(q,o))*1.5);
        }
      }else if(!q.cool&&!q.cut)this.prepare();
    }
    if(this.runIn&&d<4.25)this.runIn=false;
    if(this.runIn&&p.rush&&pace>0)pace*=.46+.54*max(0,min(1,(8.5-d)/2.8));
    const facingQ=wind?q.aim:blocked?course:q.exposed?q.aim:look+PI;
    q.bank=approach(q.bank||0,min(1,max(-1,angle(facingQ-q.yaw)))*q.run,dt*5);
    q.yaw=approach(q.yaw,facingQ,dt*(q.exposed?2.5:8.2));
    attempt(q,cos(course)*pace,sin(course)*pace,this.cover,p,dt);
    const open=!between(p,q,this.cover),gap=dist(p,q);
    if(last>.275&&p.cut<=.275&&!p.stun){
      if(!open||gap>(p.mounted?3.38:3.06)||abs(angle(dir(p,q)-p.yaw))>.66){this.linked=false;this.message('clashMiss',.44);}
      else if(this.hot&&q.exposed&&p.special!=='break'&&!this.linked&&!p.special&&q.exposed<.24){
        // A late, unprepared cut can be turned. A clean parry or sidestep always pays off.
        q.exposed=0;this.deflect();q.duration=q.wind=min(q.wind||.76,.76);q.flurry=false;
        this.text=this.words.riposte;this.coolText=.62;
      }
      else if(q.exposed||!q.stun&&(p.surprise||abs(angle(dir(q,p)-q.yaw))>1.12))this.point('A');
      else if(!q.stun&&(!wind||wind>.25)){
        if(this.gauge&&!this.readCharge)this.lockSpears();
        else {this.deflect();if(this.readCharge){this.text=this.words.read;this.coolText=.42;}}
      }
    }
    if(!this.finished&&!this.bind&&wind&&!q.wind&&!q.stun&&open){
      q.cut=.25;q.follow=.34;q.cool=1.33*this.tempo();
      const heavy=this.precision&&q.style==='lance',sweep=this.precision&&q.style==='delay';
      const defense=p.guard?'guard':p.dodge||p.slip?'dodge':'';
      this.sameDefense=defense===this.lastDefense?this.sameDefense+1:1;this.lastDefense=defense;
      const evaded=gap>3.46||p.dodge||abs(angle(dir(q,p)-q.aim))>.52||(heavy&&p.slip);
      if(heavy&&p.guard&&gap<=3.46||sweep&&!p.guard&&gap<4.15){
        p.queued=0;this.point('D');
        this.text=heavy?W.local('Guard broken · dodge heavy blows','강타는 회피하세요'):W.local('Sweep · block the arc','휩쓸기는 막으세요');
        this.coolText=1.1;
      }else if(evaded&&!(sweep&&p.guard&&gap<4.15)){
        this.readCharge=false;
        q.exposed=1.44;p.opening=p.slip?'sweep':null;this.sweep*=-1;this.message('counter',.7);
        if(p.slip&&!c.field.reduced){this.slow=.55;W.play('cue');}
      }else if(!this.precision&&p.guard&&q.style==='lance'&&p.early){
        p.guard=0;p.guardCool=.38;p.bounce=.23;p.queued=0;p.opening=null;
        q.cool=.74;q.rebuff=.68;this.readCharge=true;
        this.contact((p.x+q.x)/2,1.85,(p.z+q.z)/2);W.play('steel');
      }else if(p.guard&&q.flurry){
        // A double strike leaves no opening until the second block.
        p.guard=0;p.guardCool=0;p.queued=0;p.opening=null;
        this.contact((p.x+q.x)/2,1.85,(p.z+q.z)/2);W.play('steel');c.impactWord('guard',this.impact);
        this.second=true;this.prepare();q.style='quick';q.duration=q.wind=.68;q.cool=0;q.flurry=false;
        this.text=this.words.again;this.coolText=.62;
      }else if(p.guard)this.point(null,true);
      else{p.queued=0;this.point('D');}
    }
    if(!this.finished&&!c.time)this.settle();
  }
  tick(dt){
    this.frameGaze(dt);
    if(this.guided&&!this.finished&&!this.slow&&!this.bind&&!(this.hot&&this.exchange>2)){
      if(this.q.wind&&!this.p.guard)dt*=.68;
      else if(this.q.exposed&&!this.p.cut)dt*=.72;
    }
    if(this.slow>0){
      // Consume wall time here. The duel, cloth, camera, and AI share one clock.
      this.slow=max(0,this.slow-dt);
      dt*=this.c.field.reduced?.64:.33+.67*(1-min(1,this.slow/.19));
      if(!this.slow){this.move.hidden=true;this.stage.classList.remove('special');}
    }
    if(this.hitStop){const held=min(dt,this.hitStop);this.hitStop-=held;dt-=held*.88;}
    this.renderDelta=dt;
    this.inkTime=max(0,this.inkTime-dt);this.coolText=max(0,this.coolText-dt);
    this.flash=max(0,this.flash-dt);
    if(this.finished){this.recover-=dt;if(this.recover<=0){this.resolve();return;}}
    while(dt>1e-8){
      const next=min(1/60,dt);
      if(!this.finished)this.step(next);
      else if(this.p.motion)this.p.motion=max(0,this.p.motion-next);
      for(const u of this.actors)W.advanceMount?.(u,next,u===this.p);
      dt-=next;
    }
    this.hud();
  }
  hud(){
    const {c,p,q}=this;
    if(this.released)return;
    const set=(id,s)=>{
      const el=$(id);
      if(id==='instructions'?el.dataset.hint===s:el.textContent===s)return;
      el.textContent=s;
      if(id==='instructions'){el.dataset.hint=s;W.markNames(el);}
    };
    const block=this.hide,soon=q.wind>0&&q.wind<=(c.b.plan==='pass'?.73:.61),near=dist(p,q)<=(p.mounted?3.38:3.06);
    const cue=c.paused?'stopped':this.first?'readyRun':block?(block.kind==='guard'&&!block.side?'screen':'inCover'):
       soon?'enemySwing':p.guard?'guard':q.exposed||p.surprise?'counter':q.wind?(q.style==='delay'?'lateStrike':'watchPoint'):near?'nearby':'closeIn';
    set('round',c.b.rescue?W.local('First to 2','2점 선승','先得兩分','二本先取'):this.hot?W.local('First to 5','5점 선승','先得五分','五本先取'):t('first3'));
    set('enemy',this.blocksLabel()+'  ·  '+dist(p,q).toFixed(1)+' m');
    const teach=!c.paused&&!this.finished;
    const prompt=teach&&soon&&!p.guard&&!p.guardCool?W.local('Block now!','지금 막기!','現在格擋！','今だ、防げ！'):
      teach&&!p.cool&&q.exposed?W.local('Thrust now!','지금 찌르기!','快突刺！','今だ、突け！'):null;
    this.buttons[1].classList.toggle('ready',teach&&soon&&!p.guardCool);
    set('guardNotice',prompt||(this.coolText&&!c.paused&&!soon?this.text:t(cue)));
    $('guardNotice').dataset.mode=soon?'alert':block?'covered':'';
    set('instructions',t(this.first?(innerWidth<800?'mobileHelp':'runHelp'):block?'coverHelp':q.exposed||p.surprise?'followThrough':'counterHint'));
    set('time',Math.ceil(c.time)+'s');
    $('clock').style.transform='scaleX('+c.time/this.span+')';
    this.ink.className=(this.finished&&this.inkTime>0?'visible ':'')+(this.inkSide?'jiang ':'zhao ')+(this.inkAttack?'strike':'');
    const ready=p.surprise?'tiger':q.exposed&&p.opening?p.opening:null;
    this.buttons[0].classList.toggle('ready',!!ready&&!p.cool&&!this.finished);
    this.buttons[0].querySelector('b').textContent=ready&&!p.cool?t('thrust')+' ✦':t('thrust');
    if(ready&&!p.cool&&!this.finished)set('instructions',this.names[ready]+' · '+t('followThrough'));
    if(this.gauge&&!this.finished){
     const w=this.words,rush=this.canRush(),b=this.bind,open=this.inBand();
     const label=this.buttons[0].querySelector('b');
     const hint=this.buttons[0].querySelector('small');
     const notice=this.first&&rush?w.lead:b?(open?w.now:w.wait):p.rush?w.rush:
       soon&&!p.guard?prompt:ready&&!p.cool?w.now:this.coolText?this.text:this.readCharge&&!q.wind&&!block?w.read:null;
     if(notice&&!c.paused)set('guardNotice',notice);
     if(b){
      this.gauge.style.setProperty('--tip',(b.t/b.duration)*100+'%');
      this.gauge.classList.toggle('onTarget',open);
      this.gauge.querySelector('span').textContent=open?w.now:w.wait;
     }
     this.stage.classList.toggle('locked',!!b);
     this.stage.classList.toggle('takingBreak',c.paused);
     const count=this.techniques.size;
     const even=c.b.duel.score.A===c.b.duel.score.D;
     set('enemy',c.b.quickBattle?w.count+' '+count+'/3':c.b.plan?even?this.blocksLabel():'':
       this.parries&&even?this.blocksLabel():w.count+' '+count+'/3');
     if(!c.paused){
      if(b||this.first&&rush||p.rush)set('instructions',w.teach);
      else if(!ready&&!block)set('instructions',this.readCharge?w.adapt:rush?w.teach:count&&!c.b.plan?w.seals:t('counterHint'));
     }
     this.buttons[0].classList.toggle('ready',!!(open||ready&&!p.cool||rush));
     this.buttons[1].classList.toggle('ready',soon&&!p.guardCool);
     this.buttons[2].classList.toggle('ready',soon&&!p.evade);
     label.textContent=rush||p.rush?w.charge:t('thrust')+(open||ready&&!p.cool?' ✦':'');
     hint.textContent=b?(open?w.now:w.wait):rush||p.rush?this.names.break:ready&&!p.cool?this.names[ready]:t('nearbyHit');
    }
    this.buttons.forEach((el,i)=>{
      el.setAttribute('aria-pressed',String(!![p.cut,p.guard,p.dodge][i]));
      el.disabled=this.finished||c.paused||!!p.stun||!![p.cool||p.rush,p.guardCool||p.cut,p.evade][i];
    });
    if(this.guided){
      // Replace the defensive actions only during the bonus window.
      for(const i of [1,2]){
        const b=this.buttons[i];
        const link=this.chain?.key===i;
        const title=link?(i===2?this.words.spin:this.words.lift):t(i===1?'guard':'dodge');
        const tip=link?(this.chain.queued?this.words.queued:this.words.second):t(i===1?'holdGuard':'dashHint');
        const main=b.querySelector('b'),sub=b.querySelector('small');
        if(main.textContent!==title)main.textContent=title;
        if(sub.textContent!==tip)sub.textContent=tip;
      }
      if(this.chain)this.buttons.forEach((b,i)=>b.disabled=c.paused||this.chain.queued||this.chain.key!==i);
      else if(this.precision&&!this.bind&& !this.finished){
        if(p.bounce||p.dodge||p.cut||p.guard&&!q.exposed){
          this.buttons.forEach(el=>el.disabled=true);
          if(!c.paused&&!p.stun&&!p.bounce&&q.wind&&(p.guard||p.dodge))this.buttons[0].disabled=false;
        }
      }
      else if(!c.paused&&!this.finished&&q.wind&&!p.stun&&(p.guard||p.slip>=q.wind))this.buttons[0].disabled=false;
      if(!this.finished)this.coach();
      else $('guardNotice').hidden=true;
    }
  }
  release(){
    delete this.stage.dataset.beat;this.endIntro();this.dropChain();this.meter?.remove();
    this.stage.classList.remove('coached','firstMove');
    this.released=true;this.events.abort();this.clearInputs();
    this.stage.classList.remove('arena','special','locked','storyDuel','takingBreak');this.gauge?.remove();
    this.more?.remove();this.camBar.classList.remove('expanded');
    for(const el of [this.book,this.moveList,this.move,this.escort])el?.remove();
    for(const el of [this.eyePanel,this.stick,this.ink,$('guardNotice'),$('rivalCue'),...this.camBar.querySelectorAll('[data-act=mount],[data-act=focus]')])el?.remove();
    this.c.field.host.classList.remove('free','riding');this.c.field.controls();
  }
 }
 W.Arena=Arena;
 W.arenaDuration=span;
})(window.WARFARE);
