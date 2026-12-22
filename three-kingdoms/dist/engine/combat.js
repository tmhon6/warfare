/* Battle clock and inputs. Both the human attacker and human defender play
   from screen left. Only core.js can apply a round, retreat or decide a duel. */
(function(W) {
  'use strict';
  const seconds = 6;
  const strings={
    chapter:['Chapter 93 · Ambush','제93회 · 복병'],captain:['Field captain','부장'],pick:['Choose your general','장수 선택'],
    thrust:['Thrust','찌르기'],parry:['Parry','막기'],feint:['Feint','속임수'],
    rideOut:['Choose your first move to ride out','첫 기술을 골라 출전하세요'],
    tieRule:['Win the duel to take the field. A draw brings in both armies.','일기토에서 이기면 승리합니다. 비기면 양군이 맞붙습니다.'],
    readMove:['$1 prepares $2','$1의 다음 수 · $2'],watch:['Watch your rival and change your move','상대의 동작을 보고 기술을 바꾸세요'],
    pass:['Pass $1 of 4','제$1합 / 4'],point:['$1 wins this pass','$1의 득점'],locked:['Weapons locked','무기가 맞부딪쳤습니다'],
    exchangeDuel:['$1 against $2','$1 대 $2'],drawn:['The duel is drawn. Sound the drums!','일기토 무승부! 진군의 북을 울려라!'],
    drawnReport:['Single combat ended level, $1–$2','일기토 무승부 $1–$2'],
    duelReport:['$1 defeated $2, $3–$4','$1{이/가} $2{을/를} 꺾었습니다. $3–$4'],
    trap:['Jiang Wei’s reserves are hiding in the hills.','강유의 복병이 산에 숨어 있습니다.'],
    pincer:['Flank this round to intercept the reinforcements.','이번 합에 우회하면 적의 증원군을 막습니다.'],
    countered:['The mountain pass is sealed.','산길을 차단했습니다.'],reinforced:['Wei reinforcements arrive · +2,000','위나라 증원군 도착 · +2,000'],
    archers:['Archers','궁병'],infantry:['Infantry','보병'],advance:['Advance into melee','근접전 개시'],
    arrowsLeft:['Fire a volley · $1 left','화살 발사 · $1회 남음'],rout:['Draw','무승부'],deploy:['Your soldiers await orders.','병사들이 명을 기다립니다.'],
    fieldOrders:['Fire from range or send in your infantry.','화살을 쏘거나 보병을 출격시키세요.'],closing:['Enemy advancing. Send infantry or fire again.','적이 다가옵니다. 보병 또는 궁병을 지휘하세요.'],
    volleyHit:['$1 volley · $2 opposing troops fall back','$1 궁병 · 상대 병사 $2명 후퇴'],

    battleStart:['Give an order to start the battle','명령을 내려 전투를 시작하세요'],
    nextOrder:['Change orders before the timer runs out.','시간 안에 전술을 바꿀 수 있습니다.'],
    pauseBattle:['Pause','일시 정지'], resumeBattle:['Resume','계속'], paused:['Paused','일시 정지'],
    overhead:['Overhead','위에서 보기'], groundCam:['Field view','전장 시점'],
    cameraTip:['Drag to orbit or zoom','끌어서 회전 또는 확대'],
    resolve:['Auto-resolve','자동 전투'], drumShort:['+60% losses on both sides','양쪽 피해 +60%'],
    confirmYield:['Yield','성 포기'],
    summary:['Battle report','전투 결과'], champion:['Duel','일기토'],
    seconds:['$1s','$1초'],
    howLive:['<b>On a draw</b>, send your infantry forward or fire one of two archer volleys. Arrows are most effective before the lines meet. The enemy closes after five seconds. Change your orders during each six-second melee round. Drag the view to move the camera.',
      '<b>무승부</b>가 되면 보병을 출격시키거나 화살을 두 번까지 발사할 수 있습니다. 근접전 전에 쏘면 더 강합니다. 5초 후 적이 돌격합니다. 매 합 6초 동안 명령을 바꿀 수 있습니다. 전장을 끌어 시점을 바꾸세요.']
  };
  for(const [id,pair] of Object.entries(strings))[W.STR.en[id],W.STR.ko[id]]=pair;
  const t=W.t,icon=W.icon,$=id=>document.getElementById(id);
  const fmt=n=>Math.round(n*1000).toLocaleString();
  const beats={charge:'flank',hold:'charge',flank:'hold'};
  const orderTerms={archers:['','궁병','弓兵','弓兵'],infantry:['','보병','步兵','歩兵'],charge:['','돌격','突擊','突撃'],hold:['','수비','守備','守備'],flank:['','우회','迂迴','迂回'],fire:['','화공','火攻','火攻め'],drums:['','전고','戰鼓','陣太鼓']};
  const term=key=>W.mixed?'<span class="orderTerm" lang="'+W.scriptLang+'">'+W.termText(orderTerms[key])+'</span>':'';
  const skills={charge:'charge',hold:'wall',flank:'ambush'};
  const esc=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const nm=f=>esc(W.nm(f));
  function insignia(f){return '<span class="standard" data-house="'+f.id+'" style="--c:'+f.color+'">'+esc(W.emblem(f)||'戰')+'</span>';}
  W.insignia=insignia;
  const team=f=>W.factionMark(f)+'<span class="placeName">'+nm(f)+'</span>';
  class Combat {
    constructor(game,b,then,modal,sound){
      this.game=game;this.b=b;this.then=then;this.mineA=b.att===game.s.player;
      this.me=this.mineA?'A':'D';this.foe=this.mineA?'D':'A';
      this.ids=this.mineA?[b.att,b.def]:[b.def,b.att];
      this.groups=[b['g'+this.me],b['g'+this.foe]];
      this.strength=[b[this.me],b[this.foe]];
      this.display=this.strength.slice();this.time=seconds;this.speed=1;
      this.drums=false;this.paused=false;this.live=false;this.order=null;
      this.since=0;this.cooldown=0;this.frameAt=0;
      this.mount(modal,sound);
    }
    mount(modal,sound){
      const {game:g,b}=this, fs=this.ids.map(id=>g.F[id]);
      const heading=this.mineA?t('combat',nm(g.P[b.to])):t('defendT',nm(g.F[b.att]),nm(g.P[b.to]));
      const army=(f,i)=>'<div class="army side'+i+'" data-force="'+f.id+'" style="--c:'+f.color+'">'+insignia(f)+
        '<div><div class="strength"><span>'+team(f)+' <small>'+t(i?'them':'us')+'</small></span><b id="n'+i+'">'+fmt(this.strength[i])+'</b></div>'+
        '<div class="power"><i id="power'+i+'"></i></div><small>'+this.groups[i].map(n=>nm(g.s.gens[n])).join(' · ')+'</small></div></div>';
      $('modal').dataset.lock='1';$('modal').classList.add('theatre');$('game').inert=$('home').inert=true;
      modal('<div class="warhead">'+army(fs[0],0)+'<div class="place"><div class="eyebrow">'+g.date()+' · '+
        (b.lesson&&!b.campaignField?W.local('Mountains','산지','山地','山地'):esc(W.tx(g.terrain[g.P[b.to].terrain||'plain'].name)))+'</div><h2>'+heading+'</h2></div>'+army(fs[1],1)+'</div>'+
        '<div class="stage"><div id="field" aria-label="'+t('cameraTip')+'"></div><div class="camButtons">'+
        '<button data-act="cam" title="'+t('cameraTip')+'">'+icon('fit')+'<span>'+t('overhead')+'</span></button>'+sound()+'</div>'+
        '<div id="exchange" role="status"></div></div>'+
        '<div id="command"><div class="progress"><i id="clock"></i></div>'+
        '<div class="commandBar"><div><b id="round"></b><span id="enemy"></span></div><div class="transport">'+
        '<strong id="time"></strong><button data-act="speed">1×</button><button data-act="pause"></button>'+(W.screenButton?.()||'')+'</div></div>'+
        '<div id="instructions"></div><div id="tactical"></div><div id="last" aria-live="polite"></div></div>');
      this.field=new W.BattleField($('field'),fs,this.strength,g.P[b.to].terrain,g.P[b.to]);
      $('field').classList.toggle('projected',!!this.field.ctx);
      this.observer=new ResizeObserver(()=>{
        if(this.closed)return;
        const f=this.field;
        if(f.w===f.host.clientWidth&&f.h===f.host.clientHeight)return;
        // Resizing a WebGL canvas clears it. Draw again before the browser
        // paints, including when paused or using reduced motion.
        f.resize();f.update(this.state(),0);
      });this.observer.observe($('field'));
      this.onVisibility=()=>{this.frameAt=0;if(document.hidden&&this.live&&!this.b.over&&!this.panelOpen){this.paused=true;this.sync();}};
      document.addEventListener('visibilitychange',this.onVisibility);
      this.opening();this.sync();this.field.update(this.state(),0);
      const ctx=document.createElement('button');ctx.type='button';ctx.className='fieldContext';
      ctx.textContent=W.local('Help','도움말','說明','ヘルプ');
      ctx.onclick=e=>{e.stopPropagation();W.battleContext(this);};
      $('box').querySelector('.stage').append(ctx);
      this.loop=this.loop.bind(this);this.raf=requestAnimationFrame(this.loop);
    }
    nameOf(side) {
      const i=this.b.duel[side];
      return i===null?t('captain'):nm(this.game.s.gens[i]);
    }
    opening() {
      this.header=document.querySelector('.warhead');
      W.markNames?.(this.header);
      this.armiesHTML=this.header.innerHTML;
      if(this.b.lesson){
        $('command').classList.add('training');
        if(this.b.campaignField){
          $('box').querySelector('.camButtons').insertAdjacentHTML('beforeend','<button data-act="onMap">'+t('fieldSkip')+'</button>');
        }
        $('box').querySelector('.stage').insertAdjacentHTML('beforeend','<button class="navKey navBack" data-act="duelBack">'+W.nav.back()+'</button>');
      }
      this.field.chapter=!!this.b.lesson;
      this.field.commandMap=this.b.quickBattle&&this.b.role==='command';
      this.phase='duel';this.time=3.3;this.recovery=0;this.pass=null;
      this.elapsed=0;this.shots=[];this.reload=0;this.approach=0;
      // Start in the film-like tracking view. First person stays a single tap away.
      this.firstPerson=!!(this.b.lesson&&!this.b.rescue&&!this.b.campaignField&&this.b.role!=='command');
      this.b.formations=!!(this.b.campaignField||this.b.defenseOffer||this.b.quickBattle);
      this.camStart();
      if(this.b.lesson&&this.b.role!=='command'){
        this.time=W.arenaDuration;
        $('command').classList.add('challenge');
        this.showScore();this.arena=new W.Arena(this);
        this.keys=e=>{if(e.code==='KeyP'&&!e.repeat&&!this.panelOpen)this.act('pause');};
        document.addEventListener('keydown',this.keys);
        return;
      }
      const button=(move,i)=>'<button data-act="duel" data-v="'+move+'">'+icon(move)+'<span><b>'+t(move)+
        '</b><small>'+t('winWith',t(W.duelCounters[move]))+'</small></span><kbd>'+(i+1)+'</kbd></button>';
      $('command').classList.add('challenge');
      $('tactical').innerHTML='<div class="tactics">'+['thrust','parry','feint'].map(button).join('')+'</div>';
      this.showScore();
      this.keys=e=>{
        if(this.closed||this.panelOpen||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='SELECT')return;
        if(e.code==='KeyP'){this.act('pause');return;}
        const move={Digit1:'thrust',Digit2:'parry',Digit3:'feint'}[e.code];
        if(move&&this.phase==='duel')this.act('duel',move);
      };
      document.addEventListener('keydown',this.keys);
      if(this.b.role==='command'){
        if(this.b.defenseOffer){
          this.b.duel.won='tie';this.field.chapter=true;this.deploy();return;
        }
        // Commander starts with the novel's undecided duel, with no input required.
        for(let i=0;i<4;i++)this.game.duelPass(this.b,this.b.duel.intent);
        this.deploy();
      }
    }
    camStart(){
      const f=this.field;f.zoom=1;f.orbit=0;f.high=false;f.dirty=true;
      $('field').classList.remove('overhead');
      this.cameraLabel();
    }
    cameraLabel(){
      const saddle=this.phase==='duel'&&this.b.lesson;
      const label=saddle?(this.firstPerson?'followCam':'saddle'):this.field.high?'groundCam':'overhead';
      const name=saddle?(this.firstPerson?W.local('Follow','추적 시점','跟隨','追従'):W.local('First person','1인칭','第一人稱','一人称')):t(label);
      $('box').querySelector('[data-act="cam"] span').textContent=name;
      $('field').classList.toggle('riding',!!this.firstPerson);
      const tip=t(saddle?'mobileHelp':'cameraTip');
      $('field').setAttribute('aria-label',tip);
      $('box').querySelector('[data-act="cam"]').title=name;
    }
    showScore(){
      const {b,game:g}=this,d=b.duel;
      const champion=(side,i)=>{
        const f=g.F[this.ids[i]],you=side===this.me;
        const choose=you&&!this.live&&!b.over&&!b.story&&b['g'+side].length>1;
        const name=choose?'<select id="champion" aria-label="'+t('pick')+'">'+b['g'+side].map(j=>
          '<option value="'+j+'" '+(d[side]===j?'selected':'')+'>'+nm(g.s.gens[j])+'</option>').join('')+'</select>':
          '<strong>'+this.nameOf(side)+'</strong>';
        return '<div class="champ side'+i+'" data-force="'+f.id+'" style="--c:'+f.color+'">'+(b.campaignField?W.campaign.face(g.s.gens[d[side]],f):insignia(f))+'<div><small>'+
          team(f)+' · '+t(you?'us':'them')+'</small>'+name+'</div><b>'+d.score[side]+'</b></div>';
      };
      this.header.classList.add('duelHead');
      this.header.innerHTML=champion(this.me,0)+'<div class="place"><div class="eyebrow">'+
        (b.rescue?W.local('Protect the cart','수레 호위','護送糧車','兵糧車を守れ'):b.quickBattle?W.local('Spear duel','창 대결','長槍對決','槍の一騎討ち'):b.story?t('chapter'):t('champion'))+'</div><h2 id="dialogTitle">'+(b.rescue?W.local('Jieting','가정','街亭','街亭'):nm(g.P[b.to]))+'</h2></div>'+champion(this.foe,1);
      W.markNames?.(this.header);
      if($('champion'))$('champion').onchange=e=>{
        const i=+e.target.value;
        if(!this.live&&b['g'+this.me].includes(i)){d[this.me]=i;this.field.dirty=true;if(b.campaignField)this.showScore();this.sync();}
      };
    }
    isRevealed(){
      const id=this.b.duel[this.me];
      return !!this.b.lesson||this.time<=(id!==null&&this.game.has([id],'duel')?1.65:1.22);
    }
    showIntent(){
      const d=this.b.duel;
      const next=this.paused?t('paused'):!this.live&&!this.b.lesson?t('rideOut'):this.recovery?
        t('exchangeDuel',t(this.pass[this.me]),t(this.pass[this.foe])):
        this.isRevealed()?t('readMove',this.nameOf(this.foe),t(d.intent)):t('watch');
      const el=$('enemy');
      if(el.textContent!==next){el.textContent=next;W.markNames?.(el);}
      el.classList.toggle('tell',(this.live||this.b.lesson)&&this.isRevealed()&&!this.recovery);
    }
    deploy(){
      this.phase='deploy';this.live=false;this.order=null;this.time=seconds;this.firstPerson=false;
      this.header.innerHTML=this.armiesHTML;this.header.classList.remove('duelHead');
      $('command').classList.remove('challenge');this.camStart();
      this.previewUntil=performance.now()+2200;this.paintOrders();this.sync();if(!this.b.quickBattle&&!this.b.defenseOffer)this.note(this.b.melee?t(this.b.duel.won===this.me?'duelUp':'duelDown',Math.round(100*W.duelEdge(this.b))):t('drawn'));W.play('drums');
    }
    duelTick(dt) {
      if(this.arena){this.arena.tick(dt);return;}
      if(!this.live)return;
      const d=this.b.duel;
      if(this.recovery>0){
        this.recovery=Math.max(0,this.recovery-dt);
        if(this.recovery)return;
        if(this.b.over){this.finish();return;}
        if(d.won==='tie'||this.b.melee){this.deploy();return;}
        this.time=3.3;this.pass=null;this.sync();W.play('march');return;
      }
      this.time=Math.max(0,this.time-dt);
      if(!this.time){
        this.pass=this.game.duelPass(this.b,this.order);this.recovery=1.08;
        W.play(this.pass.point?'hit':'steel');
        this.impactWord(this.pass.point?'thrust':'guard');
        this.showScore();this.sync();
        this.note(this.pass.point?t('point',this.nameOf(this.pass.point)):t('locked'));
        this.notice=.93;
      }
      this.clock();this.showIntent();
    }
    paintOrders(){
      const {b,game:g,me}=this;
      const deploy=this.phase==='deploy';
      const button=(a,v,label,tip,symbol)=>'<button data-act="'+a+'" data-v="'+v+'">'+(a==='shape'||a==='tac'&&v!=='fire'?diagram(v):icon(symbol))+
        '<span><b>'+label+'</b>'+term(a==='infantry'?a:v)+
        '<small>'+tip+'</small></span></button>';
      const L=W.local;
      const names={charge:L('Wedge','쐐기진','鋒矢陣','鋒矢の陣'),hold:L('Shield wall','방패진','盾牆','盾の壁'),flank:L('Wide wings','학익진','鶴翼陣','鶴翼の陣')};
      this.formationNames=names;
      const outline={charge:'M4 15L16 4 28 15M4 23L16 12 28 23',hold:'M4 6H28M4 14H28M4 22H28',flank:'M3 5L7 16 16 22 25 16 29 5M11 6L16 12 21 6'};
      const diagram=k=>'<svg class="formationGlyph" viewBox="0 0 32 28" aria-hidden="true"><path d="'+outline[k]+'"/></svg>';
      const opts=Object.keys(beats).concat(b['fire'+me]?['fire']:[]);
      const shape=Object.keys(beats).map(x=>button('shape',x,names[x],t('winWith',names[beats[x]]),x)).join('');
      const orders=deploy?button('infantry','charge',t('infantry'),t('advance'),'charge'):
        opts.map(x=>button('tac',x,(names[x]||t(x))+(skills[x]&&g.has(this.groups[0],skills[x])?' ★':''),
          x==='fire'?t('fireOnce'):t('winWith',names[beats[x]]||t(beats[x])),x)).join('');
      const archers=button('volley','archers',t('archers'),t('arrowsLeft',b.arrows[me]),'bow');
      $('tactical').innerHTML='<div class="tactics">'+(deploy?archers+orders:orders)+
        (deploy||b.drums?'':'<button class="drum" data-act="drums" title="'+t('stake')+'">'+icon('drums')+'<span><b>'+t('drums')+'</b>'+
          term('drums')+'<small>'+t('drumShort')+'</small></span></button>')+
        '</div><div class="reserve">'+(!deploy?'<button data-act="volley">'+icon('bow')+'<span>'+t('archers')+' · '+b.arrows[me]+'</span></button>':'')+
        '<button data-act="bquit" title="'+t(this.mineA?'retreatBtn':'yieldBtn')+'">'+t(b.lesson?'breakAway':this.mineA?'retreatBtn':'confirmYield')+
        '</button><button data-act="bauto">'+t('resolve')+'</button></div>';
      if(b.plan&&b.plan!=='campaign'&&!b.round){
        // First contact carries out the order chosen on the ridge.
        $('tactical').querySelector('.reserve').remove();
        if(!deploy)$('tactical').querySelector('.tactics').innerHTML=archers;
      }
      const free=!b.plan||b.plan==='campaign'||b.round;
      $('box').querySelector('.shapeStrip')?.remove();
      if(deploy&&free){
        this.shape??='hold';
        $('tactical').insertAdjacentHTML('beforebegin','<div class="shapeStrip">'+shape+'</div>');
        this.field.high=!!this.field.commandMap||this.field.reduced;this.cameraLabel();
      }
      if(free&&!b.lureUsed){
        $('tactical').querySelector('.reserve').insertAdjacentHTML('afterbegin','<button data-act="lure">'+(deploy?L('Hide wings','양익 숨기기','兩翼埋伏','両翼を隠す'):L('Feigned retreat','거짓 후퇴','佯退','偽装退却'))+'</button>');
      }
      const weight=g.lean(b,this.foe);
      this.fav=Object.keys(beats).sort((a,b)=>weight[b]-weight[a])[0];
      $('round').textContent=deploy?(b.defenseOffer?L('Defend','수비'):b.melee?W.local('The armies meet','양군이 맞섭니다','兩軍對陣','両軍対峙'):t('rout')):t('roundT',b.round+1);
      $('enemy').textContent=deploy?(b.story?t('trap'):t('deploy')):
        b.peek?t('scouted',names[b.peek]||t(b.peek)):
        this.tell&&this.tellRound===b.round&&this.phase==='troops'?W.local('Scouts: their line is forming a ','정찰 보고 · 적이 진형을 바꿉니다: ','斥候：敵軍正變陣為','斥候：敵は陣を変えている：')+(names[this.tell]||t(this.tell))+W.local('! Answer it now.',' · 지금 대응하세요!','！快應對。','！今すぐ対応を。'):
        // An honest read: how likely each of his formations is, not a single guess that is often wrong.
        (()=>{const sum=weight.charge+weight.hold+weight.flank||1;
          return W.local('He may form: ','적의 예상 진형 · ','敵陣預測：','敵の陣形予想：')+Object.keys(beats).sort((x,y)=>weight[y]-weight[x]).map(k=>(names[k]||t(k))+' '+Math.round(100*weight[k]/sum)+'%').join(' · ');})();
      W.markNames?.($('enemy'));
      if(b.plan&&b.plan!=='campaign'&&!b.round&&!deploy)$('enemy').textContent=t(this.order);
      $('enemy').classList.remove('tell');
      if(deploy&&b.quickBattle&&b.role==='command'&&!this.live){
        this.originalPlan??={aiNext:b.aiNext,peek:b.peek};
        const select=document.createElement('select');
        select.className='trapPractice';
        const ko=W.ui==='ko';
        select.setAttribute('aria-label',ko?'첫 교전 연습':'Practice the first round');
        for(const [key,label] of [['',ko?'자유 전투':'Free battle'],['charge',ko?'연습 · 쐐기진':'Drill · Wedge'],['hold',ko?'연습 · 방패진':'Drill · Wall']])
          select.add(new Option(label,key));
        select.value=this.drill||'';
        select.onchange=()=>{
          this.drill=select.value;
          Object.assign(b,this.drill?{aiNext:this.drill,peek:this.drill}:this.originalPlan);
          this.field.dirty=true;this.previewUntil=performance.now()+1750;
          $('exchange').classList.remove('shown');this.sync();
        };
        $('enemy').replaceChildren(select);
      }
    }
    sync(){
      if(this.b.over&&!this.recovery)return;
      const duel=this.phase==='duel',deploy=this.phase==='deploy';
      const btn=a=>$('command').querySelector('[data-act="'+a+'"]');
      for(const el of $('command').querySelectorAll('[data-act=shape]'))el.setAttribute('aria-pressed',String(el.dataset.v===this.shape));
      for(const el of $('tactical').querySelectorAll('button')){
        const a=el.dataset.act;
        if(a==='lure'&&deploy)el.setAttribute('aria-pressed',String(!!this.hiddenWings));
        if(['tac','duel','drums'].includes(a))el.setAttribute('aria-pressed',String(a==='drums'?this.drums:el.dataset.v===this.order));
        el.disabled=duel?!!this.recovery:(!!this.b.lure&&['lure','tac','drums'].includes(a))||a==='volley'&&(!this.b.arrows[this.me]||this.reload>0);
      }
      btn('speed').textContent=this.speed+'×';
      btn('pause').textContent=t(this.paused?'resumeBattle':'pauseBattle');
      btn('pause').disabled=!this.live||!!this.b.over;
      if(this.arena){
        if(this.paused)this.arena.clearInputs();
        $('command').classList.toggle('playing',this.live);
        this.arena.hud();return;
      }
      if(duel){
        $('round').textContent=t('pass',Math.min(4,this.b.duel.passes.length+(this.recovery?0:1)));
        this.showIntent();
      }
      $('instructions').textContent=t(duel?'tieRule':this.paused?'paused':deploy?(this.live?'closing':'fieldOrders'):this.b.ambush?'pincer':'nextOrder');
      if(this.b.lesson&&!this.paused){
        const b=this.b;
        const hint=deploy?(this.live?'closing':'volleyHint'):
          b.ambush?'storyHint':b.reserves==='arrived'?'escapeHint':'nextOrder';
        $('instructions').textContent=!b.quickBattle||deploy?t(hint):b.ambush?
          W.local('Use Wide wings to cut off reinforcements.','우회하여 적의 지원군을 막으세요.','用迂迴戰術阻截援軍。','迂回して敵の援軍を止めよう。'):
          b.round===1&&b.reserves?b.reserves==='blocked'?
            W.local('Pass secured. Press your advantage.','산길을 확보했습니다. 밀어붙이세요.','山口已守住，乘勝追擊！','峠を確保。ここで攻めよう。'):
            W.local('Enemy reinforcements! Counter their next move.','적의 지원군이 왔습니다. 다음 공격에 맞서세요.','敵軍增援抵達！反制下一招。','敵の援軍だ！ 次の一手に備えよう。'):t('nextOrder');
        W.markNames?.($('instructions'));
      }
      $('command').classList.toggle('playing',this.live);

      $('command').classList.toggle('forming',deploy);
      if(this.b.plan&&this.b.plan!=='campaign'&&this.phase==='troops'&&!this.b.round&&!this.paused)
        $('instructions').textContent=this.b.plan==='gate'?
          W.local('Your men advance on the gate. Watch the road behind you.','아군이 성문으로 진격합니다. 후방을 살피세요.','士兵正攻向城門。留意身後。','兵が城門へ進む。背後に注意。'):
          W.local('Your men move to cut off the governor in the pass.','아군이 산길로 우회해 태수의 길을 막습니다.','士兵繞行山口，攔截太守。','兵が峠に回り込み、太守を足止めする。');
      if(deploy&&this.shape&&!this.live)$('instructions').textContent=W.local('Pick a formation, then send archers or infantry.','진형을 고르고 궁병이나 보병을 보내세요.','選擇陣形，再派弓兵或步兵。','陣形を選んで弓兵か歩兵を出そう。');
      const tip=$('instructions'),say=(en,ko)=>W.ui==='ko'?ko:en;
      if(deploy&&this.drill)tip.textContent=this.drill==='charge'?
        say('Wedges chase. Tap Hide wings, then Infantry.','쐐기진은 추격해요. 양익 숨기기 후 보병을 보내세요.'):
        say('Walls stay put. Send Wide wings to surround them.','방패진은 쫓지 않아요. 학익진으로 포위하세요.');
      if(this.b.quickBattle&&deploy&&!this.drill&&!this.live)tip.textContent=say('Choose a drill above or send infantry.','위에서 연습을 고르거나 보병을 보내세요.');
      if(this.hiddenWings)tip.textContent=this.drill==='hold'?
        say('No chase! Try Infantry to see why, or switch to Wide wings.','추격하지 않아요! 보병으로 확인하거나 학익진을 고르세요.'):
        say('Wings hidden. Tap Infantry to bait a wedge.','양익 매복 중. 보병을 보내 쐐기진을 유인하세요.');
      if(this.phase==="troops"&&!this.b.lureUsed&&this.b.quickBattle&&!this.b.formations){
        const charge=this.b.aiNext==='charge';
        tip.textContent=charge?say('Wedge advancing! Tap Feigned retreat.','쐐기진 접근! 거짓 후퇴로 유인하세요.'):
          say('No pursuit. Save your trap for a wedge.','추격하지 않아요. 쐐기진에 매복을 쓰세요.');
        $('enemy').textContent=say('Facing ','상대 · ')+(this.formationNames[this.b.aiNext]||t(this.b.aiNext));
      }
      if(this.phase==='troops'&&this.b.log.at(-1)?.lure)tip.textContent=this.b.log.at(-1).lure==='caught'?
        say('Wedge trapped! Choose your next formation.','쐐기진 포위 성공! 다음 진형을 고르세요.'):
        say('No pursuit. Counter their next formation.','추격하지 않았어요. 다음 진형에 맞서세요.');
      if(this.b.lure)this.signalTrap();
      if(this.b.formations&&!this.drill&&!this.b.lure&&!this.hiddenWings){
        const b=this.b,known=b.peek||this.tellRound===b.round&&this.tell;
        if(deploy){
          tip.textContent=say('Pick a line, then launch a volley or advance. Shields block arrows.','진형을 고른 뒤 사격하거나 전진하세요. 방패는 화살을 막습니다.');
        }else if(this.phase==='troops'){
          const locked=this.committed===b.round;
          const last=b.log.at(-1),read=last?.['t'+this.me];
          const first=known?say('Scouts favor ','정찰 예상 · ')+W.shapeName(known):read&&beats[read]?
            say('They may counter your ','이전 진형에 대비합니다 · ')+W.shapeName(read):say('Watch their center','중앙을 살피세요');
          $('enemy').textContent=first;
          tip.textContent=locked?say('Committed · ','명령 확정 · ')+W.shapeName(this.order):
            say('Holding ','현재 · ')+W.shapeName(this.order)+say(' · One change this round',' · 이번 합에 한 번 변경');
          for(const el of $('tactical').querySelectorAll('[data-act=tac],[data-act=lure]'))el.disabled=locked;
        }
      }
      if(this.paused)tip.textContent=t('paused');
      tip.setAttribute('role','status');
      $('command').classList.toggle('bait',!!(this.hiddenWings||this.b.lure));
      this.clock();
    }
    signalTrap(){
      const chase=this.b.aiNext==='charge',k=1-this.time/this.lureStart;
      const say=(en,ko)=>W.ui==='ko'?ko:en;
      const line=k<.25?say('1 · Fall back to open a gap.','1 · 중앙을 열고 후퇴합니다.'):
        k<.56?(chase?say('2 · The wedge follows into the gap!','2 · 쐐기진이 따라옵니다!'):say('2 · They stop outside the gap.','2 · 적이 틈 앞에서 멈춥니다.')):
        chase?say('3 · Both wings close behind them!','3 · 양익이 뒤를 막습니다!'):say('3 · No chase! Our center is open.','3 · 유인 실패. 중앙이 노출됩니다!');
      const tip=$('instructions');
      if(tip.textContent!==line)tip.textContent=line;
      const label=this.formationNames[this.b.aiNext]||t(this.b.aiNext);
      if($('enemy').textContent!==label)$('enemy').textContent=label;
    }
    clock(){
      const duel=this.phase==='duel',deploy=this.phase==='deploy';
      const left=deploy?Math.max(0,5.2-this.elapsed):this.time;
      $('time').textContent=!this.live?'':t('seconds',Math.ceil(left));
      $('clock').style.transform='scaleX('+Math.min(1,left/(duel?3.3:deploy?5.2:seconds))+')';
    }
    state(){
      const {b,me,foe}=this,d=b.duel;
      const duel=this.phase==='duel'?{
        pov:this.firstPerson,arena:this.arena,
        move:this.arena?this.arena.actors.map(u=>u.guard?'parry':u.cut?'thrust':'ready'):[this.order||'ready',this.pass?.[foe]||((this.live||b.lesson)&&this.isRevealed()?d.intent:'ready')],
        point:this.pass?.point?(this.pass.point===me?1:-1):0,
        closing:this.live?Math.min(1,(3.3-this.time)/3.3):0,
        impact:this.pass?1.08-this.recovery:0,decided:!!b.over,
        white:[me,foe].map(side=>d[side]===this.game.GI.zhaoyun)
      }:null;
      return {formations:b.formations,live:this.live&&this.phase==='troops',duel,shots:this.shots,
        orders:[this.order||this.shape||'hold',b.aiNext||this.fav],hidden:!!this.hiddenWings,lure:this.hiddenWings?.01:b.lure?Math.max(.01,1-this.time/this.lureStart):0,
        winner:!duel&&b.over?((b.over==='win')===this.mineA?1:-1):0,strength:this.display};
    }
    advance(){
      this.phase='troops';this.order=this.b.plan==='pass'?'flank':this.shape||'charge';this.approach=1.4;
      if(this.hiddenWings){
        this.field.high=true;this.cameraLabel();this.hiddenWings=false;this.order='flank';this.b.lure=this.b.lureUsed=true;this.lureStart=seconds;
      }
      this.live=true;this.time=seconds;this.paintOrders();W.play('march');
    }
    volley(side){
      const b=this.b;
      if(!b.arrows[side]||b.over||this.phase==='duel')return;
      this.shots.push({side,index:side===this.me?0:1,age:0,open:this.phase==='deploy'});
      b.arrows[side]--;
      if(side===this.me){this.reload=2.25;this.live=true;this.paintOrders();$('exchange').classList.remove('shown');}
      W.play('arrows');
    }
    act(a,v){
      const {b,game:g}=this;
      if(this.panelOpen)return;
      if(a==='motion'){
        const f=this.field;f.reduced=!f.reduced;f.dirty=true;
        $('box').querySelector('[data-act=motion]').setAttribute('aria-pressed',String(f.reduced));
        this.sync();return;
      }
      if(a==='cam'){
        if(this.arena?.finished)return;
        const f=this.field;f.zoom=1;f.orbit=0;f.dirty=true;
        if(this.phase==='duel'&&b.lesson)this.firstPerson=!this.firstPerson;
        else f.high=!f.high;
        this.cameraLabel();if(!b.over)this.sync();
        $('field').classList.toggle('overhead',f.high);return;
      }
      if(b.over)return;
      if(this.arena&&['skill','focus','mount'].includes(a)){this.arena.action(a==='skill'?v:a);return;}
      if(a==='pause'&&this.live){this.paused=!this.paused;this.frameAt=0;}
      if(a==='speed')this.speed=this.speed===1?2:1;
      if(this.phase==='duel'){
        if(a==='duel'&&!this.arena&&!this.recovery&&Object.hasOwn(W.duelCounters,v)){
          this.order=v;
          if(!this.live){this.live=true;this.frameAt=0;this.showScore();W.play('march');}
          else W.play('select');
          this.field.dirty=true;
        }
        this.sync();return;
      }
      if(a==='shape'&&this.phase==='deploy'&&Object.hasOwn(beats,v)){
        this.shape=v;this.hiddenWings=false;this.field.dirty=true;this.previewUntil=performance.now()+1800;W.play('select');
      }
      if(a==='lure'&&this.phase==='deploy'&&!b.lureUsed){
        this.hiddenWings=!this.hiddenWings;
        this.shape=this.hiddenWings?'flank':'hold';
        this.previewUntil=performance.now()+2300;this.field.dirty=true;W.play('select');
      }
      if(b.formations&&this.phase==='troops'&&this.committed===b.round&&['tac','lure'].includes(a))return;
      if(a==='lure'&&this.phase==='troops'&&!b.lureUsed&&(!b.plan||b.plan==='campaign'||b.round)){
        b.lure=b.lureUsed=true;$('exchange').classList.remove('shown');this.order='flank';this.drums=false;this.time=Math.max(3.6,this.time);this.lureStart=this.time;
        this.field.high=true;this.field.dirty=true;this.cameraLabel();W.play('drums');
      }
      if(a==='volley'&&!this.reload)this.volley(this.me);
      if(a==='infantry'&&this.phase==='deploy')this.advance();
      if(this.phase==='troops'){
        if(a==='drums'&&!b.drums){this.drums=!this.drums;if(this.drums)W.play('drums');}
        if(a==='tac'&&!b.lure&&(beats[v]||v==='fire'&&b['fire'+this.me])){
          if(this.order===v)return;
          if(b.formations)this.committed=b.round;
          this.order=v;this.field.dirty=true;W.play('select');
        }
      }
      if(a==='bauto'){
        g.auto(b);
        if(b.reserves==='arrived'&&this.strength[1]!==b.D0){
          this.strength[1]=b.D0;this.field.reinforce(1,b.D0);
        }
        this.finish();return;
      }
      if(a==='bquit'){b.withdrew=true;g.quit(b);this.finish();return;}
      this.sync();
    }
    impactWord(kind,where){
      const f=this.field,host=f?.host;
      if(!host||this.closed)return;
      let x=.5,y=.40;
      if(where&&typeof where==='object'&&f.cam){
        const point=new THREE.Vector3(where.x,where.y,where.z).project(f.cam);
        if(Math.abs(point.z)<=1){x=.5+.5*point.x;y=.5-.5*point.y;}
      }else if(typeof where==='number'){x=where;}
      // Leave the point itself visible so the next telegraph stays readable.
      const left=x>.54;
      x=Math.max(.22,Math.min(.78,x+(left?-.125:.125)));
      y=Math.max(.23,Math.min(.68,y-.14));
      const el=document.createElement('div'),type=['guard','turned','shield','melee'].includes(kind)?'steel':
        ['rise','tiger','sweep','finish','break'].includes(kind)?'special':'';
      el.className='impactWord '+type;el.setAttribute('aria-hidden','true');
      el.style.left=x*100+'%';el.style.top=y*100+'%';el.style.setProperty('--lean',left?'9deg':'-10deg');
      const word=document.createElement('span');word.textContent=W.hitWord(kind);
      word.lang=W.nameStyle==='auto'&&W.ui==='en'?'en':W.scriptLang||W.ui;
      if(word.textContent.length>7)el.classList.add('long');
      el.append(word);
      host.querySelector('.impactWord')?.remove();host.append(el);
      el.addEventListener('animationend',()=>el.remove(),{once:true});
      setTimeout(()=>el.remove(),800);
    }
    note(message){
      $('exchange').innerHTML=message;$('exchange').classList.add('shown');this.notice=2.2;
      $('last').innerHTML=message;W.markNames?.($('exchange'));W.markNames?.($('last'));
    }
    resolve(){
      const {b,game:g}=this;
      g.round(b,this.order,this.drums);W.play(this.drums?'drums':'hit');
      const r=b.log.at(-1), edge=r.edge*(this.mineA?1:-1);
      if(r.lossA||r.lossD)this.impactWord(this.order==='charge'?'charge':this.order==='hold'?'shield':'melee',edge>=0?.58:.42);
      this.note('<span>'+(this.formationNames?.[r['t'+this.me]]||t(r['t'+this.me]))+' −'+fmt(r['loss'+this.me])+'</span><b>'+
        (b.formations?W.formationReason(r.tA,r.tD):t(edge>0?'edge1':edge<0?'edgeM':'edge0'))+'</b><span>'+(this.formationNames?.[r['t'+this.foe]]||t(r['t'+this.foe]))+' −'+fmt(r['loss'+this.foe])+'</span>');
      if(r.lure){
        this.note(b.lureOutcome==='caught'?W.local('They gave chase! Both wings close.','유인 성공! 양쪽에서 포위합니다.','敵軍追擊，兩翼合圍！','追撃を誘い、両翼から包囲！'):W.local('They held back. Your center is exposed.','적이 따라오지 않아 중앙이 노출됩니다.','敵軍未追，中軍暴露。','敵は追わず、中央が露出。'));
        delete b.lureOutcome;
      }
      if(b.reserves&&b.round===1){
        if(b.reserves==='arrived'){
          this.strength[1]=b.D0;
          this.field.reinforce(1,b.D0);
          this.note(t('reinforced'));W.play('drums');
        }else if(!b.over&&!r.lure)this.note(t('countered'));
      }
      this.drums=false;this.time=seconds;
      if(b.over){this.finish();return;}
      if(this.order==='fire')this.order='hold';
      this.paintOrders();this.sync();
      if(b.lesson&&!b.quickBattle&&b.round===1&&b.reserves){
        this.paused=true;this.sync();b.council(this);
      }
    }
    finish(){
      const {b}=this,won=(b.over==='win')===this.mineA;
      $('box').querySelector('[data-act=duelBack]')?.remove();
      $('box').querySelector('.fieldContext')?.remove();this.paused=false;this.live=false;this.since=0;this.shots=[];
      $('command').classList.remove('challenge','forming');
      const head=b.rescue?(won?W.local('The cart is safe','수레를 지켰습니다','糧車脫險','兵糧車を救出'):W.local('The road stays blocked','길목이 막혔습니다','道路仍被封鎖','道は塞がれたまま')):t(b.lesson&&b.withdrew?'safeReturn':this.mineA?(won?'bWin':'bLose'):(won?'bHeld':'bLost'));
      const trapReport=b.log.find(q=>q.lure);
      const trapLabel=trapReport?.lure==='caught'?W.local('Ambush sprung','매복 성공','伏擊成功','伏兵成功'):W.local('Trap avoided','유인 실패','誘敵失敗','誘いは失敗');
      const battleLog=b.log.map(r=>r.duel?'<li>'+this.duelText(r.duel)+'</li>':
        '<li><span>'+(this.formationNames?.[r['t'+this.me]]||t(r['t'+this.me]))+' −'+fmt(r['loss'+this.me])+'</span><b>'+(r.lure?trapLabel:t('turn',r.round))+
        (r.drums?' '+icon('drums'):'')+'</b><span>'+(this.formationNames?.[r['t'+this.foe]]||t(r['t'+this.foe]))+' −'+fmt(r['loss'+this.foe])+'</span></li>').join('');
      $('exchange').classList.remove('shown');
      $('command').innerHTML='<div class="resolution"><div><div class="eyebrow">'+t('summary')+'</div><h3>'+head+'</h3></div>'+
        '<ul class="blog">'+battleLog+'</ul><button class="btn gold" data-act="bdone">'+(b.rescue?W.local('Return to map','지도로 돌아가기','返回地圖','地図に戻る'):t('ok'))+' '+icon('arrow')+'</button></div>';
      if(b.campaignField){
       const end=$('command').querySelector('.resolution');
       end.querySelector('.eyebrow').textContent=this.nameOf(this.me)+' · '+nm(this.game.P[b.to]);
       const place=nm(this.game.P[b.to]);
       end.classList.add('fieldDecision');
       end.querySelector('h3').innerHTML=won?W.local('Victory · '+place+' is yours','승리 · '+place+' 점령','勝利 · 攻下'+place,'勝利 · '+place+'を占領'):
         b.withdrew?W.local('You pulled back from '+place,place+'에서 물러났습니다','自'+place+'撤退',place+'から撤退'):
         W.local('Defeat · '+place+' holds',''+place+' 공략 실패','落敗 · '+place+'未破','敗北 · '+place+'は落ちず');
       end.querySelector('button').textContent=W.local('Return to map','지도로 돌아가기','返回地圖','地図に戻る');
       end.querySelector('.blog').insertAdjacentHTML('beforeend','<li>'+(won?fmt(b.A)+W.local(' of your troops march in · +4 gold','명이 입성합니다 · 금 +4',' 人入城 · 金 +4',' 人が入城 · 金 +4'):
         fmt(b.A)+W.local(' of your troops fall back','명이 퇴각합니다',' 人撤回',' 人が撤退'))+'</li>');
      }else if(b.plan&&this.phase==='duel'){
       $('command').querySelector('.resolution .eyebrow').textContent=b.plan==='gate'?
         W.local('At the gate','성문 앞','城門前','城門の前'):W.local('In the pass','산길','山口','峠');
      }else if(b.duel?.trial&&this.phase==='duel'&&!b.rescue){
       const {n,best,moves,words}=b.duel.trial;
       const line=document.querySelector('.resolution .eyebrow');
       line.textContent=n===3&&won?words.master:words.count+' '+n+'/3'+(best? '   ·   ★ '+best+'/3':'');
       const actions=document.createElement('div');actions.className='duelActions';
       const next=$('command').querySelector('[data-act=bdone]');
       next.replaceWith(actions);actions.append(next);
       const retry=document.createElement('button');retry.className='btn';retry.dataset.act='rematch';retry.textContent=words.retry;
       actions.append(retry);
       const detail=document.createElement('li');
       detail.textContent=moves.length?moves.join('   ·   '):words.teach;
       $('command').querySelector('.blog').append(detail);
      }
      if(b.quickBattle){
        const next=$('command').querySelector('[data-act=bdone]');
        let actions=next.parentElement;
        if(!actions.classList.contains('duelActions')){
          actions=document.createElement('div');actions.className='duelActions';
          next.replaceWith(actions);actions.append(next);
          const again=document.createElement('button');again.className='btn';again.dataset.act='rematch';
          again.textContent=W.local('Rematch','재대결','再戰','再戦');actions.append(again);
        }
        const again=actions.querySelector('[data-act=rematch]');
        next.textContent=W.local('Guard the convoy','수송대 호위','護送車隊','輸送隊を守る');
        if(!won||b.withdrew){next.classList.remove('gold');again.classList.add('gold');actions.prepend(again);}
        const home=document.createElement('button');home.type='button';home.dataset.act='battleHome';
        home.className='navKey navBack';home.textContent=W.nav.back();$('box').querySelector('.stage').append(home);
      }
      if(trapReport||b.reserves||b.withdrew){
        const desc=document.createElement('div');desc.className='resultWhy';
        const text=[];
        if(trapReport)text.push(trapReport.lure==='caught'?W.local('The wedge pursued. Your wings surrounded it.','쐐기진이 추격해 와서 양익이 포위했습니다.','追兵陷入兩翼合圍。','追撃する敵を挟み撃ちにした。'):W.local('They refused the bait. Your center was exposed.','적은 추격하지 않아 중앙이 위험해졌습니다.','敵軍未追，中軍暴露。','敵は追わず、中央が露出。'));
        if(b.reserves)text.push(b.reserves==='arrived'?W.local('2,000 enemy reserves arrived. Wide wings can block the pass in round one.','적군 2,000명이 합류했습니다. 첫 교전에 학익진으로 막으세요.','敵軍增援兩千。首回合用鶴翼陣攔截。','援軍二千。初戦で鶴翼の陣を使って防ごう。'):W.local('You cut off the enemy reserves.','적의 원군을 차단했습니다.','援軍被阻。','援軍を阻止。'));
        if(b.withdrew)text.push(W.local('Your army left the field.','부대가 철수했습니다.','部隊撤離。','部隊が撤退。'));
        desc.textContent=text.join(' ');$('command').querySelector('h3').after(desc);
      }
      if(this.phase!=='duel')this.updateCounts(1);W.play(b.lesson&&b.withdrew?'plan':won?'win':'lose');
      W.markNames?.($('command'));
      $('command').querySelector('button').focus({preventScroll:true});
    }
    duelText(d){
      if(d.won==='tie')return t('drawnReport',d.score[this.me],d.score[this.foe]);
      const rival=d.won==='A'?'D':'A';
      return t('duelReport',this.nameOf(d.won),this.nameOf(rival),d.score[d.won],d.score[rival]);
    }
    updateCounts(q){
      for(let i=0;i<2;i++){
        const n=this.b[i?this.foe:this.me];
        this.display[i]+=(n-this.display[i])*q;
        if(Math.abs(this.display[i]-n)<.00045)this.display[i]=n;
        $('n'+i).textContent=fmt(this.display[i]);
        $('power'+i).style.width=(this.display[i]/this.strength[i]*100)+'%';
      }
    }
    tick(dt){
      if(this.paused||this.arena?.optionsOpen)return;
      if(this.arena?.intro){this.arena.introTick(dt);return;}
      this.since+=dt;
      if(this.phase==='duel'&&(this.live||this.recovery))this.duelTick(dt);
      else if(this.live){
        const before=this.elapsed;this.elapsed+=dt;
        if(this.reload>0){
          this.reload=Math.max(0,this.reload-dt);
          if(!this.reload)this.sync();
        }
        if(before<.8&&this.elapsed>=.8||before<8&&this.elapsed>=8)this.volley(this.foe);
        for(const shot of this.shots){
          shot.age+=dt;
          if(shot.age>=1.45&&!shot.hit){
            shot.hit=true;
            const targetShape=shot.side===this.me?this.b.aiNext:this.order||this.shape;
            const loss=this.game.volleyHit(this.b,shot.side,shot.open,this.b.formations?targetShape:null);
            if(loss)this.impactWord('volley',shot.index?.38:.62);
            if(!this.b.lure)this.note((this.b.formations&&targetShape==='hold'?W.local('Shielded · ','방패 엄호 · '):'')+t('volleyHit',nm(this.game.F[this.ids[shot.index]]),fmt(loss)));
            W.play('steel');
          }
        }
        this.shots=this.shots.filter(s=>s.age<1.7);
        if(this.phase==='deploy'&&this.elapsed>=5.2){this.advance();this.sync();}
        if(this.phase==='troops'){
          if(this.approach>0)this.approach-=dt;
          else this.time-=dt;
          if(this.b.lure)this.signalTrap();
          // Halfway through a round the enemy's line starts to take shape. The scouts call it, and are right
          // about three times in four, so there is something to read and still time to answer it.
          {const b=this.b;
           if(!b.lure&&!b.peek&&(!b.quickBattle||b.formations)&&this.tellRound!==b.round&&!(this.approach>0)&&this.time<=seconds*.58&&this.time>0&&Object.hasOwn(beats,b.aiNext)){
             this.tellRound=b.round;
             const others=Object.keys(beats).filter(k=>k!==b.aiNext);
             this.tell=Math.random()<.74?b.aiNext:others[Math.floor(Math.random()*others.length)];
             W.play('drums');this.sync();
           }}
          if(this.time<=0)this.resolve();
          this.cooldown-=dt;
          if(this.cooldown<=0&&this.approach<=0){W.play('steel');this.cooldown=.48+Math.random()*.44;}
        }
        if(!this.b.over)this.clock();
        this.updateCounts(1-Math.exp(-dt*4.8));
      }
      if(this.notice>0&&(this.notice-=dt)<=0)$('exchange').classList.remove('shown');
    }
    loop(now){
      if(this.closed)return;
      this.raf=requestAnimationFrame(this.loop);
      const f=this.field;
      if(document.hidden||this.panelOpen)return;
      // Software WebGL can keep an idle frame until the first input.
      const active=now<this.previewUntil||this.arena?.intro||this.live||this.arena&&!f.reduced&&!f.soft||this.b.over&&this.since<2.8||this.notice>0;
      const elapsed=this.frameAt?(now-this.frameAt)*.001:0;
      if(!f.soft&&active&&!this.paused&&this.frameAt&&elapsed>.135&&elapsed<3){
        this.slowFrames=(this.slowFrames||0)+1;
        if(this.slowFrames===3){
          f.soft=true;
          if(f.r){f.r.shadowMap.enabled=false;f.resize();}
        }
      }
      if(this.frameAt&&!f.dirty&&elapsed<(f.soft?(active&&(this.arena||f.high)?.032:.09):f.reduced?.05:active?.015:.05))return;
      this.frameAt=now;
      if(!f.dirty&&(this.paused||(!active&&(f.reduced||f.soft||f.commandMap||this.b.over))))return;
      const dt=this.paused?0:Math.max(0,Math.min(this.arena?.intro?.30:this.arena?(f.soft?.145:.086):.35,elapsed))*this.speed;
      if(!this.paused)this.tick(dt);
      f.update(this.state(),this.arena&&this.live&&!this.paused?this.arena.renderDelta??dt:dt);
    }
    close(){
      if(this.arena&&!this.arena.released)this.arena.release();
      document.removeEventListener('keydown',this.keys);
      this.closed=true;cancelAnimationFrame(this.raf);this.observer.disconnect();
      document.removeEventListener('visibilitychange',this.onVisibility);
      this.field.dispose();$('game').inert=$('home').inert=false;
      $('modal').classList.remove('theatre','on');$('modal').dataset.lock='';
      $('box').classList.remove('combat');$('box').replaceChildren();
    }
  }
  W.Combat=Combat;
})(window.WARFARE);
