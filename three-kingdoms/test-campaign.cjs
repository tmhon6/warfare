// Run with node test-campaign.cjs. No browser state or external libraries required.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const path of ['engine/core','scenarios/three-kingdoms','engine/roster','engine/simplified','engine/names','engine/chronicle','engine/historyPlay','engine/paths','engine/overview','engine/arena'])require('./dist/'+path+'.js');
const W=global.WARFARE,D=W.scenarios['three-kingdoms'];
W.ui='en';W.lang='zh';W.campaign={chance:n=>Math.round(100*W.captureChance(n))+'%'};
W.play=()=>{};W.local=(en,ko)=>W.ui==='ko'?ko:en;
function seeded(i){return ()=>((i=(Math.imul(1664525,i)+1013904223)>>>0)/4294967296);}
const build=(me='wei',year='208',rnd=()=>.5)=>new W.Game(W.withPath(D,{grand:true,year}),me,null,rnd,year);

// Use the actual movement, input, collision, timing and scoring code, with inert presentation.
global.document={querySelector:()=>null};
function duel(policy,seed){
 const unit=(x,z,yaw)=>({x,z,yaw,r:.78,mounted:true,run:0,step:0,cut:0,cool:0,guard:0,dodge:0,evade:0,wind:0});
 const p=unit(-6.52,-.85,0),q=unit(5.62,.92,Math.PI);
 const score={A:0,D:0},c={b:{campaignField:true,duel:{score,passes:[]}},game:{s:{gens:[]}},field:{reduced:true},live:true,time:70,showScore(){},impactWord(){}};
 const a=Object.assign(Object.create(W.Arena.prototype),{p,q,c,actors:[p,q],runIn:true,precision:true,hot:true,goal:5,drawAt:6,exchange:0,parries:0,sweep:1,axis:{x:0,y:0},keys:new Set(),cover:[],yaw:.145,lock:0,elapsed:0,hiddenFor:0,manner:['fierce','steady','guarded','sly'][seed%4],guided:true,
  techniques:new Set(),clashes:0,gauge:{style:{setProperty(){}}},words:{},meter:{firstChild:{style:{}}},names:{},move:{},stage:{classList:{add(){},remove(){}}},hud(){},settle(){this.finished=true},gaze(){}});
 const old=Math.random, randomKey=seeded(seed*10921);
 try{
  Math.random=seeded(seed);
  for(let i=0;!a.finished&&i<4300;i++){
   const keys=['thrust','guard','dodge'];
   if(policy==='read'){
    if(i%6===0){
     if(a.bind){if(a.inBand())a.action('thrust');}
     else if(a.chain)a.action(keys[a.chain.key]);
     else if(q.wind>0&&q.wind<=.31)a.action(q.style==='lance'?'dodge':'guard');
     else if(q.exposed&&!p.cool&&!p.dodge)a.action('thrust');
    }
   }else if(i%6===0)a.action(policy==='mash'?keys[i/6%3]:policy==='random'?keys[Math.floor(randomKey()*3)]:policy);
   a.step(1/60);
  }
  assert.ok(a.finished);return score.A>score.D;
 }finally{Math.random=old;}
}
const duels={};
for(const style of ['read','thrust','mash','random']){
 let wins=0;
 for(let i=1;i<=40;i++)wins+=Number(duel(style,i));
 duels[style]=wins;
}
console.log('Duels won per 40 scripted fights',duels);

let encounters=0,captures=0,offers=0;
for(let seed=1;seed<=20;seed++)for(const y of ['208','219','228'])for(const me of ['wei','shu','wu']){
 const g=build(me,y,seeded(seed));
 for(let turn=0;turn<8&&!g.s.over;turn++){
  const r=g.endTurn({fight:false});
  for(const e of r.marches.filter(x=>x.def===me&&x.review)){encounters++;if(e.kind==='win')captures++;}
  for(const f of g.kingdoms())assert.ok(g.s.fac[f].grain>=0&&g.s.fac[f].grain<=30);
 }
 if(offers>15)continue;
 const manual=build(me,y,seeded(seed));
 for(let t=0;t<6&&!manual.s.over;t++){
  let r=manual.endTurn({intercept:true});
  if(!r.paused)continue;
  const b=r.battle;
  assert.ok(b.defenseOffer);assert.equal(b.def,me);
  b.duel.won='tie';b.formations=true;
  for(let j=0;j<3&&!b.over;j++)manual.round(b,W.counterTo[b.aiNext],false);
  assert.ok(b.over);manual.conclude(b);
  assert.ok(!manual.resume().paused);offers++;
 }
}
console.log('180 idle campaigns', {encounters,captures,offers});
const replay=W.historicalCampaign();
let branches=0;
const results={read:0,charge:0,hold:0,flank:0};
for(let i=0;i<replay.series.length;i++){
 if(!W.storyOrder(replay,i).battle)continue;
 for(const won of [true,false]){
  const path=W.rewritePath(i,won),b=path.branch,g=new W.Game(W.withPath(D,path),b.player,null,seeded(i),path.year);
  assert.equal(g.owns(b.player,b.city),won);
  assert.ok(!g.s.over);
  for(let t=0;t<4&&!g.s.over;t++)g.endTurn();
  const restore=new W.Game(D,b.player,JSON.parse(JSON.stringify(g.s)),seeded(i));
  assert.equal(restore.s.path.branch.id,b.id);assert.equal(restore.s.turn,g.s.turn);branches++;
 }
 for(let j=1;j<=10;j++)for(const key of Object.keys(results)){
  const mode=W.storyOrder(replay,i);mode.vary(seeded(i*1000+j*37));mode.scoutNow();
  for(let turn=0;turn<3&&!mode.battle.over;turn++){
   mode.round(key==='read'?W.counterTo[turn?mode.likely:mode.battle.aiNext]:key);
   mode.scoutNow();assert.equal(mode.scout,0);
  }
  if(mode.battle.over==='win')results[key]++;
 }
}
console.log('Alternate campaigns',branches,'Story victories',results);
assert.ok(duels.read>=36&&duels.thrust===0&&duels.mash<=5&&duels.random<15);
assert.ok(encounters>0&&captures>0&&captures<encounters&&offers>0);
assert.equal(branches,36);
for(const fixed of ['charge','flank','hold'])assert.ok(results.read>results[fixed]);
{
 const g=build(),stock=g.s.fac.wei,from='jiangling',to='jiangxia',grain=stock.grain;
 assert.equal(W.turnAdvice(g).city,from);
 assert.equal(g.targetCities(),24);assert.equal(g.targetCities('wu'),19);
 const old=JSON.parse(JSON.stringify(g.s));
 delete old.fac.wei.grain;old.fac.shu.grain=0;
 const restored=new W.Game(D,'wei',old,seeded(23));
 assert.equal(restored.s.fac.wei.grain,grain);assert.equal(restored.s.fac.shu.grain,0);
 assert.equal(g.rations(from,5).cost,1);assert.equal(g.rations(from,5.001).cost,2);
 const full=g.forecast(from,to,7),loaded=g.fight(from,to,7);
 assert.equal(stock.grain,grain);
 stock.grain=0;
 assert.ok(Math.abs(g.forecast(from,to,7)/full-.8)<1e-8);
 assert.equal(g.fight(from,to,7).modA,loaded.modA*.8);
 assert.equal(g.guardPrice(),2);
 const gold=stock.gold;
 assert.ok(g.guardCity(from,{grain:true,n:0}));assert.equal(stock.gold,gold-2);
 stock.grain=grain;
 const before=g.s.prov[from].ready;
 assert.equal(g.recruit('wei',from,1),1);assert.equal(g.s.prov[from].ready,before);
 assert.equal(g.march(from,'xiangyang',1).kind,'move');assert.equal(stock.grain,grain);
 assert.ok(!g.rations(from,1).isolated);
 for(const id of g.adj[from])g.s.prov[id].owner='shu';
 assert.equal(g.rations(from,5).cost,2);
 const normal=new W.Game(D,'wei',null,seeded(23),'208');
 assert.equal(normal.rations(from,7).cost,0);assert.equal(normal.s.fac.wei.grain,undefined);
}
for(const method of ['map','lead','skip']){
 const g=build(),stock=g.s.fac.wei,before=stock.grain;
 const query=()=>g.march('jiangling','jiangxia',7,method==='map'?{}:{field:true});
 if(method==='map')assert.equal(query().grainSpent,2);
 else{
  const {b}=query();assert.equal(stock.grain,before);
  b.duel.won='tie';b.formations=true;
  assert.ok(g.volleyHit({...b},'A',true,'hold')<g.volleyHit({...b},'A',true,'charge'));
  if(method==='lead')while(!b.over)g.round(b,W.counterTo[b.aiNext],false);
  assert.equal(g.finishField(b,method==='skip').grainSpent,2);
  assert.equal(g.finishField(b,true),null);
 }
 assert.equal(stock.grain,before-2);
}
{
 const g=build(),stock=g.s.fac.wei;
 const gold=stock.gold,grain=stock.grain;
 assert.ok(g.guardCity('jiangling',{grain:true,n:0}));
 assert.equal(stock.gold,gold);assert.equal(stock.grain,grain-1);
 assert.ok(!g.guardCity('jiangling',{grain:true,n:0}));
 g.endTurn();assert.equal(stock.grain,grain);
 g.endTurn();assert.equal(stock.grain,grain+g.harvest('wei'));
 stock.grain=28;g.s.hand=['harvest'];g.playCard(0);assert.equal(stock.grain,30);
 g.endTurn();assert.equal(stock.grain,30);
}
console.log('Grain, supply roads, season changes, guards, old saves, attack settlements and formations passed.');
