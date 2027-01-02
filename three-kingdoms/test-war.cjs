// The war of deception: reports, banners, limits and losses. Run: node test-war.cjs
const assert=require('assert');global.window=global;
for(const f of ['engine/tongues','engine/core','scenarios/three-kingdoms','engine/paths','engine/wings','engine/bout','engine/fray'])require('./dist/'+f+'.js');
const W=global.WARFARE;W.ui='en';W.lang='zh';const S=W.scenarios['three-kingdoms'];
const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
const make=(side,year,seed)=>{const g=new W.Game(W.withPath(S,{grand:true,year}),side,null,rng(seed),year);g.muster();return g.beguile();};
let reports=0;
for(let k=1;k<30;k++)for(const y of ['208','219','228']){
  const g=make('wu',y,k);
  for(const id of g.ids){const q=g.report(id),n=g.s.prov[id].troops;if(q.exact){assert.equal(q.mid,n);continue;}
    reports++;if(n<q.lo||n>q.hi)assert(q.doubt,'a false report needs a cunning commander');}
}
{ // three banners at most, on your own cities only, and a plain game has none of this
  const g=make('wei','219',2),up=g.owned('wei').filter(id=>g.setFlag(id,'many'));
  assert.equal(up.length,3);assert(!g.setFlag(g.owned('wu')[0],'many'));
  assert(!new W.Game(S,'wei',null,rng(1),'219').guile());
}
{ // a cautious rival is held off by many banners and drawn in by few
  const set=kind=>{const g=make('shu','219',7),p=g.s.prov;p.jiangling.troops=p.jiangling.ready=kind==='few'?18:3;p.xiangyang.troops=p.xiangyang.ready=40;if(kind)g.setFlag('jiangling',kind);g.lookOver=()=>{};return g;};
  const open=set('').risks('jiangling').find(x=>x.from==='xiangyang'),many=set('many').risks('jiangling').find(x=>x.from==='xiangyang'),few=set('few').risks('jiangling').find(x=>x.from==='xiangyang');
  assert(open.could);assert(many.r<open.r);assert(few.could);
  const g=set('few');assert.equal(g.trap('wei','jiangling'),g.rules.ambush);
}
{ // an attack is no larger than its officers can lead
  const g=make('shu','219',3),p=g.s.prov.jiangling;p.troops=p.ready=200;
  assert.equal(g.maxSend('jiangling','xiangyang'),g.command('jiangling'));assert.equal(g.maxSend('jiangling','wuling'),199);
}
{ // three wings: nobody appears from nowhere, every battle ends, and thinking beats charging
  const field=(seed,think)=>{const g=make('shu','219',seed),p=g.s.prov;p.jiangling.troops=p.jiangling.ready=40;p.xiangyang.troops=12;g.wits=()=>['bold','wary','sly','plain'][seed%4];
    const b=g.fight('jiangling','xiangyang',22);b.modA*=1.05;const w=new W.Wings(g,b),a0=w.count('A'),d0=w.count('D');
    assert(Math.abs(a0-22)<1e-6&&Math.abs(d0-12)<1e-6);
    if(think){const l=w.advisedLine();assert.equal(l.parts.reduce((x,y)=>x+y,0)+l.reserve,10);w.deploy(l.parts,l.reserve);}
    let a=a0,d=d0,n=0;while(!w.over){const q=think?w.advise():{orders:['attack','attack','attack'],commit:0};w.play(q.orders,q.commit);assert(w.count('A')<=a+1e-9&&w.count('D')<=d+1e-9);a=w.count('A');d=w.count('D');assert(++n<=W.wingRules.rounds);}
    assert.equal(b.over,w.over);return w.over==='win';};
  let mash=0,mind=0;for(let k=1;k<=400;k++){mash+=field(k,false);mind+=field(k,true);}
  assert(mind>mash*1.5,'thinking must pay: '+mind+' against '+mash);
}
{ // the duel: it always ends, nobody leaves the ring, mashing one button or all of them loses, and knowing how to fight wins
  const duel=(seed,how,wits,o={})=>{const R=rng(seed*31+7),b=new W.Bout({mine:{atk:o.ma||4,def:o.md||3,skills:o.ms||['duel']},his:{atk:o.ha||4,def:o.hd||3,skills:['wall'],wits},rnd:rng(seed*17+3)}),f=b.me,mind=how==='skill'?new W.BoutMind(b,f,b.foe,'plain',false,.36):null;
    let t=0,last=0;while(!b.over&&t<140){b.tick(1/60);t+=1/60;b.events.length=0;for(const m of b.all)assert(Number.isFinite(m.x+m.z+m.hp+m.breath+m.spirit)&&Math.hypot(m.x,m.z)<W.boutRules.ring+.6&&m.hp>=0&&m.breath>=0);if(b.hold>0)continue;
      if(mind){mind.think(1/60);continue;}const a=b.bearing(f)+(how==='mash'?(R()-.5)*2.4:0);f.want.x=Math.cos(a);f.want.z=Math.sin(a);
      if(t-last>(how==='mash'?.16:.12)){last=t;const r=R();f.want.guard=false;f.press(how==='spam'||r<.65?'strike':r<.85?'heavy':r<.95?'dodge':'art');}}
    assert(b.over,'a duel must end');const s=b.score();assert(s.A>=0&&s.A<=5&&s.D>=0&&s.D<=5&&(b.over==='tie'?s.A===s.D:b.over==='me'?s.A>s.D:s.D>s.A));return b.over==='me';};
  const rate=(how,wits,o)=>{let n=0;for(let k=1;k<=70;k++)n+=duel(k,how,wits,o);return n/70;};
  for(const w of ['plain','bold','wary','sly']){const mash=rate('mash',w),spam=rate('spam',w),skill=rate('skill',w);assert(mash<.3&&spam<.35,w+': mashing must not win ('+mash+', '+spam+')');assert(skill>.35&&skill>mash+.2,w+': skill must win ('+skill+')');}
  assert(rate('skill','plain',{ma:5,ha:2,hd:2})>rate('skill','plain',{ma:2,md:2,ha:5,hd:4}));
  for(const ms of [['duel'],['swift'],['fire'],['rally']]){let n=0;for(let k=1;k<=12;k++)n+=duel(k,'skill','plain',{ms});assert(n>1,'every signature move must be usable: '+ms);}
}
{ // the open field: every battle ends, men only ever leave it, nobody strays or breaks the sums, and sensible orders beat standing still or rushing
  const R=W.frayRules,sum=(f,s)=>f.count(s),near=(u,l)=>u&&l.slice().sort((a,b)=>Math.hypot(a.x-u.x,a.z-u.z)-Math.hypot(b.x-u.x,b.z-u.z))[0];
  // Someone who holds the line first, then pins the enemy and sends the horse round the side.
  const good=f=>{
  const mine=f.standing(0),his=f.standing(1),k=(l,x)=>l.find(u=>u.kind===x),at=(u,e)=>{if(u&&e&&!u.foes.length&&(u.order.type!=='attack'||u.order.to!==e))f.command(u,{type:'attack',to:e})};
  const [ms,mf,mh,mb]=['spear','foot','horse','bow'].map(x=>k(mine,x)),[hs,hf,hh,hb]=['spear','foot','horse','bow'].map(x=>k(his,x)),d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const near=Math.min(...mine.flatMap(u=>his.map(e=>d(u,e))));
  if(mb&&his.length){const t=his.slice().sort((a,b)=>d(a,mb)-d(b,mb))[0];if(d(t,mb)>19&&!mb.foes.length&&f.time>4)f.command(mb,{type:'move',x:Math.min(t.x-16,(ms||mf||mb).x-6),z:(ms||mb).z});}
  if(f.time<7)return;
  at(ms,hh&&d(hh,ms||hh)<18?hh:hf||hh||hs||hb);at(mf,hs||hf||hb||hh);
  if(mh&&!mh.foes.length){const pinned=his.filter(e=>e.foes.length&&e.kind!=='spear')[0]||his.find(e=>e.kind==='bow')||his.filter(e=>e.foes.length)[0];if(pinned&&f.time>14&&(mh.order.to!==pinned)){f.command(mh,{type:'attack',to:pinned});const s=mh.z>pinned.z?1:-1;mh.via={x:pinned.x+6,z:Math.max(-22,Math.min(22,pinned.z+s*(pinned.hw+8)))};}}
};
  const battle=(seed,n,how,o={})=>{const g=make('shu','219',seed),p=g.s.prov;p.jiangling.troops=p.jiangling.ready=60;p.xiangyang.troops=p.xiangyang.ready=o.d||12;const w=['bold','wary','sly','plain'][seed%4];g.wits=()=>w;
    const b=o.guard?g.fight('xiangyang','jiangling',n):g.fight('jiangling','xiangyang',n);if(o.nobody)b.duel.A=b.duel.D=null;const f=new W.Fray(g,b),a0=sum(f,0),d0=sum(f,1);let a=a0,d=d0,next=0,steps=0;assert(a0>0&&d0>0);assert.equal(f.attacker,o.guard?1:0);
    if(how==='auto')f.auto();else while(!f.over){if(f.time>=next){next=f.time+2;if(how==='good')good(f);if(how==='rush')for(const u of f.standing(0))if(u.order.type!=='attack'){const e=near(u,f.standing(1));if(e)f.command(u,{type:'attack',to:e});}}
      f.step(1/20);f.events.length=0;const x=sum(f,0),y=sum(f,1);assert(x<=a+1e-6&&y<=d+1e-6,'nobody appears from nowhere');a=x;d=y;assert(++steps<R.span*20+40,'a battle must end');
      if(steps%40===0)for(const u of f.units){assert(Number.isFinite(u.x+u.z+u.men+u.heart)&&Math.abs(u.x)<R.x+30&&Math.abs(u.z)<R.z+12,'a company left the field');for(const m of u.figs)assert(Number.isFinite(m.x+m.z));}}
    assert.equal(b.over,f.over);assert(b.A>=0&&b.D>=0&&b.A<=Math.max(a0,d0)+1e-6);assert.equal(f.won,(f.over==='win')===(f.attacker===0));return f.won?1:0;};
  let still=0,rush=0,mind=0,auto=0,few=0,N=14;for(let k=1;k<=N;k++){still+=battle(k,26,'still');rush+=battle(k,26,'rush');mind+=battle(k,26,'good');auto+=battle(k,32,'auto');few+=battle(k,16,'auto');}
  assert(mind>rush+1&&mind>still+N*.3,'orders must matter: '+[mind,rush,still]);assert(auto>few+N*.25,'numbers must matter: '+[auto,few]);
  for(let k=1;k<=6;k++){battle(k,30,'good',{guard:true});battle(k,20,'auto',{nobody:true});}
}
console.log('Deception and battle rules passed ('+reports+' reports).');
