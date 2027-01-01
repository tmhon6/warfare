// Meeting people on foot: who is in front of you, what you can say to them, and
// where the season's errand leads. The rules are in townlife.js.
(function(W){
'use strict';
const T=W.town,{L}=T,{hypot,atan2,cos,sin,max,min,abs,round,PI}=Math;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);

W.encounters=function(wrap,host){
  const box=document.createElement('div');box.id='meet';box.hidden=true;
  box.innerHTML='<div class="marks" aria-hidden="true"></div><p class="errandLine" role="status" hidden></p><button type="button" class="hail" hidden></button><section class="speech" role="dialog" hidden></section>';
  wrap.append(box);
  const marks=box.querySelector('.marks'),line=box.querySelector('.errandLine'),hail=box.querySelector('.hail'),speech=box.querySelector('.speech');
  let near=null,who=null,node=null,changed=false,map=null,game=null,site=null,shownLine='',note='',noteUntil=0;
  const id=()=>site.id,own=()=>T.mine(game,id()),say=x=>esc(game.fill(x));
  const crowd=()=>[...site.idle,...site.paths,...(site.guards.slice(0,site.army||0))];
  const face=g=>g?W.campaign?.face(g)||'':'';
  const done=()=>{changed=true;host.save?.();};

  /* ---- the errand's people ---- */
  const e=()=>T.errand(game,id());
  const plain=p=>p.kind==='folk'&&!p.role&&!p.shop&&p.size>.7&&p.y===undefined,man=p=>plain(p)&&!p.woman;
  const full=p=>{const q=T.looks(p);return q.key+'|'+q.coat[0]};
  function suspect(){
    const q=e();if(q.who!==undefined)return site.idle[q.who];
    const all=crowd().filter(p=>p.kind==='folk'&&!p.shop),tally=(f,p)=>all.filter(o=>f(o)===f(p)).length,key=p=>T.looks(p).key;
    const fit=site.idle.map((p,i)=>[p,i]).filter(([p])=>man(p)&&tally(full,p)===1),good=fit.filter(([p])=>{const n=tally(key,p);return n>1&&n<9});
    const list=good.length?good:fit.length?fit:site.idle.map((p,i)=>[p,i]).filter(([p])=>man(p));
    q.who=T.pick(list,game.s.guile?.seed||1,'spy',id(),game.s.turn)[1];return site.idle[q.who];
  }
  function clue(){const q=e();if(q.kind!=='spy'||!q.step)return '';const k=T.looks(suspect());return [k.hat,k.load,q.coat&&[k.coat[0]+' coat',k.coat[1]+' 옷']].filter(Boolean).map(x=>L(...x)).join(', ')}
  function dress(q,c){
    const look=q.kind==='case'?T.DRESS[T.CASES[q.case].id]:null,key=look?q.case:-1;if(c.dressed===key||!c.partyA)return;c.dressed=key;if(look)[c.partyA,c.partyB].forEach((p,i)=>p.wear=look[i].map(x=>x?W.figures.P[x]:0));
  }
  function targets(){
    const q=e(),c=site.cast||{},out=[];if(!own())return out;dress(q,c);
    if(!q.step&&!q.over&&c.magistrate)return [[c.magistrate,L('Errand','의뢰')]];
    if(q.over||!q.step)return out;
    if(q.kind==='case'){if(!q.a)out.push([c.partyA,L(...T.CASES[q.case].a)]);if(!q.b)out.push([c.partyB,L(...T.CASES[q.case].b)]);if(q.a&&q.b)out.push([c.magistrate,L('Decide','판결')])}
    if(q.kind==='supper'){const from=map.me,best=q.step===1?site.idle.filter(p=>p.shop==='wine'):site.guards.filter(p=>!p.camp&&!p.yard);best.sort((a,b)=>hypot(a.x-from.x,a.z-from.z)-hypot(b.x-from.x,b.z-from.z));if(best[0])out.push([best[0],q.step===1?L('Wine seller','술장수'):L('Gate guard','성문 수비병')])}
    return out;
  }

  /* ---- what is said ---- */
  const bye=(text=L('Goodbye','안녕히 가십시오'))=>({label:text,go:null,quiet:true});
  // The two people in a dispute keep their trade; on other days they are townsmen.
  const title=p=>{const r=T.role(p),q=e();if(r!=='partyA'&&r!=='partyB')return T.ROLE[r]||T.ROLE.townsman;return q?.kind==='case'?T.CASES[q.case][r==='partyA'?'a':'b']:T.ROLE.townsman};
  const talk=(p,text,options=[bye()],extra={})=>({p,name:extra.name||L(...title(p)),face:extra.face||'',text,options,...extra});
  function start(p){
    const r=T.role(p),q=e();
    if(p.shop)return store(p);
    if(own()&&p===site.cast?.magistrate)return magistrate(p);
    if(own()&&q.kind==='case'&&q.step&&!q.over&&(p===site.cast.partyA||p===site.cast.partyB))return party(p);
    if(own()&&q.kind==='traveler'&&q.step&&!q.over&&p.role==='traveler')return traveler(p);
    if(r==='commander')return commander(p);
    if(r==='minister')return talk(p,say(T.counsel(game,id(),p)[0]),[bye(L('Thank you','알겠소'))]);
    return chat(p);
  }
  function chat(p){
    const q=e(),r=T.role(p),list=T.news(game,id(),p),n=p.said??=Math.floor(T.lot(p.c,game.s.turn)*list.length),text=say(list[n%list.length]);p.said=n+1;
    const opts=[];
    if(own()&&q.kind==='spy'&&q.step&&!q.over){
      if(!q.coat&&r!=='child')opts.push({label:L('Have you seen a stranger?','낯선 사람을 보았소?'),go:()=>{q.coat=1;done();return talk(p,L('Yes! He asked me how many men are on the wall. His coat was '+T.looks(suspect()).coat[0]+'.','예! 성벽에 군사가 몇이냐고 제게 묻더군요. '+T.looks(suspect()).coat[1]+' 옷을 입고 있었습니다.'))}});
      if(r==='child')opts.push({label:L('Have you seen a stranger?','낯선 사람을 보았니?'),go:()=>talk(p,where())});
      if(plain(p))opts.push({label:L('Accuse: you are the spy','네가 첩자다'),go:()=>accuse(p)});
    }
    if(own()&&q.kind==='supper'&&q.step===2&&!q.over&&r==='soldier')opts.push({label:L('Give him the wine','술을 건넨다'),go:()=>{
      let reward;if(game.s.grainWatch?.turn!==game.s.turn){game.s.grainWatch={turn:game.s.turn,city:id()};reward=L('The guards will stand all night. This city defends 50% better until next season.','수비병들이 밤새 성벽을 지킵니다. 다음 계절까지 이 성의 수비력이 50% 오릅니다.')}else reward=T.gift(game,id());
      T.thank(game,id(),q,true);done();W.play?.('cue');return talk(p,L('You brought this yourself? I will tell the others. No one sleeps on this wall tonight.','직접 가져오셨습니까? 모두에게 알리겠습니다. 오늘 밤 이 성벽에서는 아무도 졸지 않을 것입니다.'),[bye()],{reward})}});
    if(!own()&&q.kind==='count'&&!q.over&&(r==='porter'||r==='soldier'))opts.push({label:L('Ask about the army','군사에 대해 묻는다'),go:()=>tally(p,r)});
    if(list.length>1)opts.push({label:L('What else do you hear?','다른 소식은 없소?'),go:()=>chat(p)});
    return talk(p,text,[...opts,bye()]);
  }
  function where(){
    const p=suspect(),g=site.gates.find(q=>q.main),d=p.z-g.z,side=abs(p.x)<1.6?L('on the main street','큰길에'):p.x<0?L('on the west side','서쪽에'):L('on the east side','동쪽에');
    const part=d>0?L('outside the gate','성문 밖'):d>-6?L('just inside the gate','성문 바로 안쪽'):d>-13?L('in the middle of the city','성 한가운데'):L('near the hall','관아 가까이');
    return L('I saw someone strange! He is standing '+part+', '+side+'.','이상한 사람을 봤어요! '+part+', '+side+' 서 있어요.');
  }
  function accuse(p){
    const q=e();
    if(p===suspect()){
      const at=T.rivals(game,id())[0]||T.heard(game,id())[0],gold=3;T.purse(game).gold+=gold;let reward=L('+'+gold+' gold','금 +'+gold);
      if(at&&game.s.guile){const n=T.count(game,at);reward+=' · '+esc(game.fill({en:'{p:'+at+'} has '+n+' soldiers',ko:'{p:'+at+'}의 병력 '+n+'명'}))}
      T.thank(game,id(),q,true);done();W.play?.('cue');
      return talk(p,L('He drops everything and runs, straight into your guards. Sewn into his coat is a count of every soldier in this city.','그가 모든 것을 버리고 달아나다 수비병에게 붙잡힙니다. 옷 속에서 이 성의 병력을 적은 쪽지가 나옵니다.'),[bye(L('Take him away','끌고 가라'))],{name:L('The spy','첩자'),reward});
    }
    q.wrong=(q.wrong||0)+1;if(q.wrong>1)T.thank(game,id(),q,false);done();
    return talk(p,q.over?L('Another honest person. While everyone is staring at you, the real spy walks out of the gate.','이번에도 무고한 사람입니다. 모두가 주공을 바라보는 사이 진짜 첩자가 성문을 빠져나갑니다.'):
      L('“Me? I was born on this street! Ask anyone!” People start to stare. One more mistake and the spy will run.','“저요? 저는 이 거리에서 태어났습니다! 아무에게나 물어보십시오!” 사람들이 쳐다보기 시작합니다. 한 번 더 틀리면 첩자가 달아날 것입니다.'));
  }
  function magistrate(p){
    const q=e(),name=L('City magistrate','현령');
    if(q.over)return talk(p,q.over==='done'?L('Well done. I have nothing more for you this season.','훌륭하십니다. 이번 계절에는 더 부탁드릴 일이 없습니다.'):L('It happens to the best of us. Come back next season.','누구나 그럴 때가 있습니다. 다음 계절에 다시 오십시오.'),[bye()],{name});
    if(q.kind==='case'){
      const c=T.CASES[q.case];
      if(!q.step)return talk(p,L(...c.ask),[{label:L('I will hear them','들어 보겠소'),go:()=>{q.step=1;done();return null}},bye(L('Not now','나중에'))],{name});
      if(!q.a||!q.b)return talk(p,L('Hear both sides first. They are just inside the gate.','먼저 양쪽의 말을 들으십시오. 둘은 성문 바로 안쪽에 있습니다.'),[bye()],{name});
      return talk(p,q.seen?L(...c.seen):L('You have heard them both. What is your decision?','두 사람의 말을 모두 들으셨습니다. 어떻게 판결하시겠습니까?'),[...(q.seen?[]:[{label:L(...c.look),go:()=>{q.seen=1;done();return magistrate(p)}}]),...c.rule.map((r,i)=>({label:L(...r),go:()=>{
        const right=i===c.right,reward=right?T.gift(game,id()):'';T.thank(game,id(),q,right);done();W.play?.(right?'cue':'click');return talk(p,L(...(right?c.good:c.bad)),[bye()],{name,reward})}}))],{name});
    }
    if(q.kind==='spy'){
      const k=T.looks(suspect());
      if(!q.step)return talk(p,L('A spy is counting our soldiers. My men saw him from behind. He '+k.hat[2]+' and '+k.load[2]+'. Ask people what else they saw, then accuse him. Be sure.','첩자가 우리 군사를 세고 있습니다. 부하들이 뒷모습을 보았습니다. '+k.hat[3]+' '+k.load[3]+'. 사람들에게 더 물어보고 첩자를 지목하십시오. 확실해야 합니다.'),[{label:L('I will find him','찾아내겠소'),go:()=>{q.step=1;done();return null}},bye(L('Not now','나중에'))],{name});
return talk(p,L('He '+k.hat[2]+' and '+k.load[2]+'. '+(q.coat?'His coat is '+k.coat[0]+'.':'Someone must have seen the color of his coat.'),k.hat[3]+' '+k.load[3]+'. '+(q.coat?k.coat[1]+' 옷입니다.':'누군가는 옷 색깔을 보았을 것입니다.')),[bye()],{name});
    }
    if(q.kind==='supper')return talk(p,q.step?L('The wine stalls are on the main street. The guards are at the gate.','술 가게는 큰길에 있습니다. 수비병은 성문에 있습니다.'):L('The gate guards have stood since dawn with nothing warm. Buy them a jar of wine and take it to them yourself. They will remember it.','성문 수비병들이 새벽부터 따뜻한 것 하나 없이 서 있습니다. 술 한 동이를 사서 직접 가져다주십시오. 두고두고 기억할 것입니다.'),q.step?[bye()]:[{label:L('I will do it','그렇게 하겠소'),go:()=>{q.step=1;done();return null}},bye(L('Not now','나중에'))],{name});
    return talk(p,q.step?L('Look near the wells. He is washing off the dust of the road.','우물 근처를 찾아보십시오. 길 먼지를 씻고 있을 것입니다.'):L('A traveler has come from enemy land. He is resting by a well. Talk to him before he moves on.','적의 땅에서 나그네가 왔습니다. 우물가에서 쉬고 있습니다. 떠나기 전에 이야기해 보십시오.'),q.step?[bye()]:[{label:L('I will find him','찾아보겠소'),go:()=>{q.step=1;done();return null}},bye(L('Not now','나중에'))],{name});
  }
  function party(p){
    const q=e(),c=T.CASES[q.case],a=p===site.cast.partyA;q[a?'a':'b']=1;done();
    return talk(p,L(...(a?c.A:c.B)),[bye(q.a&&q.b?L('I will decide now','이제 판결하겠소'):L('I will hear the other side','상대의 말도 듣겠소'))],{name:L(...(a?c.a:c.b))});
  }
  function traveler(p){
    const q=e(),list=T.heard(game,id()).slice(0,3);
    return talk(p,L('I have slept in every town on this road. Which one do you want to know about?','이 길의 모든 성에서 묵어 보았습니다. 어느 성이 궁금하십니까?'),[...list.map(at=>({label:esc(game.fill('{p:'+at+'}')),go:()=>{const n=T.count(game,at);T.thank(game,id(),q,true);done();W.play?.('cue');return talk(p,L('I counted their cooking fires from the hill. '+n+' soldiers, no more and no less.','언덕에서 밥 짓는 불을 세어 보았습니다. 군사는 꼭 '+n+'명입니다.'),[bye()],{reward:say({en:'{p:'+at+'}: '+n+' soldiers',ko:'{p:'+at+'}: 병력 '+n+'명'})})}})),bye(L('Not now','나중에'))]);
  }
  // Inside an enemy city: three people each know a part of the garrison.
  function parts(){const n=round(game.s.prov[id()].troops*10)*100,a=round(n*.45/100)*100,b=round(n*.3/100)*100;return {n,porter:a,soldier:b,vendor:max(0,n-a-b)}}
  function tally(p,r){
    const q=e(),n=parts(),f=x=>x.toLocaleString('en-US');q.step=1;q[r]=1;done();
    const text={porter:L('I carry one sack of rice for every hundred men in the barracks. Today I carried '+n.porter/100+'.','병영 군사 백 명마다 쌀 한 자루를 나릅니다. 오늘은 '+n.porter/100+'자루를 날랐습니다.'),soldier:L('Why do you ask? Well, everyone can see us. '+n.soldier/100+' companies on the wall, a hundred men in each.','왜 묻소? 하긴 누구나 볼 수 있으니. 성벽에 '+n.soldier/100+'개 부대, 부대마다 백 명이오.'),vendor:L('The rest sleep in tents, ten men in each. I sold cloth for '+n.vendor/10+' tents.','나머지는 천막에서 잡니다. 천막마다 열 명이지요. 천막 '+n.vendor/10+'채 분량의 천을 팔았습니다.')}[r];
    if(!(q.porter&&q.soldier&&q.vendor))return talk(p,text,[bye()],p.shop?{name:L(...T.SHOPS[p.shop].name)}:{});
    const wrong=[n.n-n.vendor,n.n+n.soldier].filter(x=>x!==n.n&&x>0),choices=[n.n,...wrong].sort((x,y)=>x-y);
    return talk(p,text+' '+L('That is everyone. How many soldiers are there?','이것으로 전부입니다. 군사는 모두 몇 명일까요?'),choices.map(x=>({label:f(x),go:()=>{const ok=x===n.n;if(ok)T.count(game,id());T.thank(game,id(),q,ok);done();W.play?.(ok?'cue':'click');return talk(p,ok?L('You say nothing and walk on. Now you know.','아무 말 없이 지나갑니다. 이제 알게 되었습니다.'):L('The numbers don’t add up. You will have to rely on the scouts’ estimate.','수가 맞지 않습니다. 정찰병의 추정에 맡길 수밖에 없습니다.'),[bye()],{reward:ok?say({en:'{p:'+id()+'}: '+f(n.n)+' soldiers',ko:'{p:'+id()+'}: 병력 '+f(n.n)+'명'}):''})}})),p.shop?{name:L(...T.SHOPS[p.shop].name)}:{});
  }
  function store(p){
    const k=T.shop(game,id(),p.shop),q=e(),opts=[],gold=Math.floor(T.purse(game).gold);
    if(own()&&q.kind==='supper'&&q.step===1&&p.shop==='wine'&&!q.over)opts.push({label:L('A jar for the gate guards','성문 수비병에게 줄 술'),sub:L('1 gold','금 1'),off:gold<1,go:()=>{T.purse(game).gold-=1;q.step=2;done();W.play?.('click');return talk(p,L('Take it while it is warm.','따뜻할 때 가져가십시오.'),[bye()],{name:k.name})}});
    if(!own()&&q.kind==='count'&&!q.over)opts.push({label:L('Ask about the army','군사에 대해 묻는다'),go:()=>tally(p,'vendor')});
    if(k.own)opts.push({label:L('Buy: ','사기: ')+esc(k.item),sub:L(k.price+' gold','금 '+k.price),off:!!k.why,go:()=>{const r=k.buy();if(!r)return store(p);done();W.play?.('click');return talk(p,esc(r),[bye()],{name:k.name,reward:esc(k.effect)})}});
    return talk(p,esc(k.why&&k.own?k.why:k.own?k.hello:k.why),[...opts,bye()],{name:k.name,sign:k.sign,ware:k.own?{item:esc(k.item),effect:esc(k.effect)}:null,purse:k.own?gold:undefined});
  }
  function commander(p){
    const g=W.campaign?.leader(game,id()),name=g?W.nm(g):L('City captain','수비 부장'),x={name,face:face(g)};
    if(!own())return talk(p,L('You walk into my hall alone? Either you are very brave, or you are lost.','혼자서 내 관아에 들어왔소? 아주 용감하거나 길을 잃었거나 둘 중 하나겠군.'),[bye(L('I was just leaving','지나가던 길이었소'))],x);
    const advice=W.turnAdvice?.(game),risk=game.risks(id()).sort((a,b)=>b.r-a.r)[0];
    return talk(p,advice?esc(advice.line):L('The city is quiet, my lord. What are your orders?','성은 조용합니다, 주공. 무엇을 명하시겠습니까?'),[
      {label:L('Hold a council','군사 회의를 연다'),go:()=>{host.act('advisors');return null}},
      {label:L('Who could attack this city?','누가 이 성을 공격할 수 있소?'),go:()=>talk(p,risk?say({en:(risk.could?'The danger is real. ':'Watch this one, but he will not dare yet. ')+'From {p:'+risk.from+'}, {f:'+risk.f+'} could send about '+T.thousand(risk.n)+' men.',ko:(risk.could?'실제로 위험합니다. ':'지켜봐야 하지만 아직은 나서지 못할 것입니다. ')+'{f:'+risk.f+'}{이/가} {p:'+risk.from+'}에서 '+T.thousand(risk.n)+'명쯤 보낼 수 있습니다.'}):L('No rival borders this city. Move some of these men to the front.','이 성에 맞닿은 적이 없습니다. 군사 일부를 전선으로 옮기십시오.'),[{label:L('Something else','다른 이야기'),go:()=>commander(p)},bye()],x)},
      bye(L('Carry on','계속하시오'))],x);
  }

  /* ---- on the screen ---- */
  function render(){
    speech.hidden=!node;box.classList.toggle('speaking',!!node);if(!node)return;
    const k=node;
    speech.innerHTML='<header>'+(k.face?'<span class="mug">'+k.face+'</span>':k.sign?'<span class="signCloth" lang="zh-Hant">'+k.sign+'</span>':'')+'<h3>'+esc(k.name)+'</h3>'+(k.purse!==undefined?'<span class="purse"><i class="coin"></i>'+k.purse+'</span>':'')+'</header><p>'+k.text+'</p>'+
      (k.ware?'<p class="ware"><b>'+k.ware.item+'</b><span>'+k.ware.effect+'</span></p>':'')+(k.reward?'<p class="reward">'+k.reward+'</p>':'')+
      '<div class="say">'+k.options.map((o,i)=>'<button type="button" data-i="'+i+'" class="'+(o.quiet?'quiet':'')+'"'+(o.off?' disabled':'')+'><span>'+o.label+'</span>'+(o.sub?'<small>'+o.sub+'</small>':'')+'</button>').join('')+'</div>';
    W.markNames?.(speech);
  }
  function open(p){
    who=p;const me=map.me;p.pause??=map.now;p.face=atan2(me.x-(p.X??p.x),me.z-(p.Z??p.z));
    me.toYaw=me.yaw+wrapTo(atan2((p.X??p.x)-me.x,-((p.Z??p.z)-me.z))-me.yaw);const dist=hypot((p.X??p.x)-me.x,(p.Z??p.z)-me.z);{const top=(p.y??p.foot??site.y(p.X??p.x,p.Z??p.z)+.05)+(p.thing?.05:p.kind==='court'||p.kind==='ruler'?.11:.145*(p.size||1));me.toPitch=max(-.75,atan2(top-me.y-.163,max(.25,dist))-(innerWidth<innerHeight?.27:innerHeight<621?-.02:.12));}map.stick.x=map.stick.y=0;
    node=p.thing?p.thing(api):start(p);W.play?.('click');if(!node)return close();render();near=null;hail.hidden=true;map.talk=[p.X??p.x,p.Z??p.z];speech.querySelector('button:not(:disabled)')?.focus({preventScroll:true});map.draw();
  }
  const wrapTo=a=>atan2(sin(a),cos(a));
  function close(){
    if(who&&!who.thing){if(who.v&&who.pause!==undefined)who.u-=who.v*(map.now-who.pause);delete who.pause;delete who.face;}
    if(map){map.talk=null;if(map.me)map.me.toPitch=.02;}near=null;who=node=null;render();map?.draw();
  }
  function answer(i){const o=node?.options[i];if(!o||o.off)return;W.play?.('click');const next=o.go?o.go():null;if(!next){close();return}node=next;render();speech.scrollTop=0;speech.querySelector('button:not(:disabled)')?.focus({preventScroll:true})}
  speech.addEventListener('click',ev=>{const b=ev.target.closest('[data-i]');if(b){ev.stopPropagation();answer(+b.dataset.i)}});
  hail.addEventListener('click',ev=>{ev.stopPropagation();if(near)open(near)});
  for(const el of [speech,hail])for(const k of ['pointerdown','pointermove','pointerup'])el.addEventListener(k,ev=>ev.stopPropagation());

  const pool=[];
  function mark(i,x,y,text,edge,turn){const m=pool[i]??=marks.appendChild(Object.assign(document.createElement('div'),{className:'mark',innerHTML:'<b></b><i></i>'}));m.hidden=false;if(m.firstChild.textContent!==text)m.firstChild.textContent=text;m.classList.toggle('edge',edge);m.style.transform='translate('+round(x)+'px,'+round(y)+'px) translate(-50%,'+(edge?'-50%':'-100%')+')';m.lastChild.style.transform=edge?'rotate('+turn.toFixed(2)+'rad)':'';}
  const api={
    get talking(){return !!node},talk,bye,host,
    show(on){if(box.hidden===!on)return;box.hidden=!on;if(!on){if(node)close();near=null;hail.hidden=true;if(changed){changed=false;host.leave?.();}}},
    // Called with every picture while you are on foot.
    frame(m,g,s,w,h){
      map=m;game=g;site=s;const me=m.me;if(!me||!g)return;
      if(node){
        if(hypot(m.stick.x,m.stick.y)>.45||m.held?.size||me.moving&&hypot(me.vx,me.vz)>.12)close();
      }else if(m.walk>.96){
        let best=.56,hit=null;const see=(p,x,z,reach=0)=>{const dx=x-me.x,dz=z-me.z,d=hypot(dx,dz)-reach;if(d>.56)return;const a=abs(wrapTo(atan2(dx,-dz)-me.yaw));if(a>(d<.25?1.25:.8))return;const score=d+.22*a-(p.role||p.shop?.1:0);if(score<best){best=score;hit=p}};
        const inside=s.hallAt&&hypot(me.x-s.hallAt[0],me.z-s.hallAt[2])<4.2;
        for(const p of s.idle)if(p.y===undefined||inside)see(p,p.X??p.x,p.Z??p.z,p.shop?.14:0);
        for(const p of s.paths)if(p.kind==='folk'&&p.X!==undefined)see(p,p.X,p.Z);
        for(let i=0;i<(s.army||0);i++)see(s.guards[i],s.guards[i].X??s.guards[i].x,s.guards[i].Z??s.guards[i].z);
        if(inside)for(const p of s.court)see(p,p.x,p.z,p.kind==='ruler'?.5:.12);
        for(const p of s.things||[])see(p,p.x,p.z,p.reach||.2);
        if(hit!==near){near=hit;hail.hidden=!hit;if(hit){hail.textContent=hit.thing?L(...hit.label):hit.shop?L(...T.SHOPS[hit.shop].name):hit===s.cast?.magistrate&&own()?L('City magistrate','현령'):L('Talk','말 걸기');hail.classList.toggle('shop',!!hit.shop)}}
      }
      // Pointers to the errand, at the edge of the view when it is behind you.
      let n=0;
      if(!node)for(const [p,text] of targets()){
        const x=p.X??p.x,z=p.Z??p.z,d=hypot(x-me.x,z-me.z);if(d>9&&text===L('Errand','의뢰'))continue;const [u,v,q]=m.spot(s,[x,(p.y??.05)+.25,z]),ahead=q<1&&u>30&&u<w-30&&v>50&&v<h-150;
        if(ahead)mark(n++,u,v,text+(d>3?' · '+round(d*10)+' m':''),false,0);
        else{const a=wrapTo(atan2(x-me.x,-(z-me.z))-me.yaw),r=min(w*.5-34,h*.3);mark(n++,min(w-60,max(60,w/2+sin(a)*r)),h*.4-cos(a)*h*.16,text+' · '+round(d*10)+' m',true,a)}
      }
      for(let i=n;i<pool.length;i++)pool[i].hidden=true;
      if(!own()){const q=T.errand(g,s.id);if(!q.step)q.step=1;}
      const q=T.book(g).errand[s.id],text=!node&&q?T.task(g,s.id,q,clue()):'';
      if(text!==shownLine){shownLine=text;line.hidden=!text;line.innerHTML=text?'<b>'+esc(T.title(g,s.id,q))+'</b>'+esc(text):''}
    },
    key(code){if(node){const i=+code.replace(/^(Digit|Numpad)/,'')-1;if(i>=0&&i<9){answer(i);return true}if(code==='Escape'){close();return true}return false}if(near&&['KeyE','Enter','Space'].includes(code)){open(near);return true}return false},
    tap(x,y){if(near&&!node){const p=near,[u,v]=map.spot(site,[p.X??p.x,(p.y??.05)+.1,p.Z??p.z]);if(hypot(u-x,(v-y)*.6)<70){open(p);return true}}return false},
    _:{open,close,answer,targets,suspect,get node(){return node},get near(){return near}}
  };
  return api;
};
})(window.WARFARE);
