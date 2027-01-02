// What people say, sell and ask of you on foot, in every language and across campaigns. Run: node test-town.cjs
const assert=require('assert');global.window=global;
for(const f of ['engine/tongues','engine/words','engine/simplified','engine/core','scenarios/three-kingdoms','engine/paths','engine/places'])require('./dist/'+f+'.js');
const W=global.WARFARE,S=W.scenarios['three-kingdoms'];W.figures={P:{long:1,short:2,armour:3,cap:5,straw:6,knot:7,scarf:8,buns:9,helmet:10,pole:12,basket:13,parasol:14,bundle:15,spear:16,beard:18,shawl:19,guan:20}};
W.campaign={leader:(g,id)=>g.gensAt(id,g.s.prov[id].owner)[0]||null};require('./dist/engine/townlife.js');
for(const c of ['rumour','discord','levy','fort','empty','fire','march'])for(const k of ['c_','d_']){W.STR.en[k+c]='Card '+c;W.STR.ko[k+c]='계책 '+c;}
const T=W.town,rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
const make=(side,year,seed)=>{const g=new W.Game(W.withPath(S,{grand:true,year}),side,null,rng(seed),year);g.muster();return g.beguile();};
const P=W.figures.P,folk=[{kind:'folk',size:.6},{kind:'soldier',size:1},{kind:'folk',size:1,wear:[P.short,P.straw,P.pole,0]},{kind:'folk',size:1,wear:[P.long,P.guan,0,0]},{kind:'folk',size:1,wear:[P.long,P.buns,0,0]},{kind:'folk',size:1,wear:[P.short,P.straw,0,0]},{kind:'folk',size:1,wear:[P.long,P.knot,0,0]},{role:'officer'},{role:'attendant'},{role:'traveler'}];
const clean=(x,at)=>{assert(typeof x==='string'&&x.length>1,at+': empty');assert(!/undefined|NaN|\[object|[{}]|null/.test(x),at+': '+x);
  if(W.cjk())assert(!/[A-Za-z]{2,}|[\uAC00-\uD7A3]/.test(x.replace(/Card \w+/g,'')),at+' is not translated: '+x);};
let lines=0,sales=0;
for(const side of ['wei','shu','wu'])for(const year of ['208','219','228'])for(let k=1;k<5;k++){
  const g=make(side,year,k*7);g.s.turn=k;
  for(const id of ['xiangyang','luoyang'])for(const ui of ['en','ko','zh-TW','zh-CN','ja']){
    W.ui=ui;W.lang=W.usualNames(ui);g.s.town=null;W.game=g;
    for(const p of folk)for(const q of T.news(g,id,p)){assert(q.en&&q.ko,'a line needs both languages: '+JSON.stringify(q));clean(g.fill(q),side+year+id+ui);lines++;}
    for(let c=.01;c<1;c+=.07)clean(g.fill(T.counsel(g,id,{c})[0]),'counsel');
    clean(T.front(),'front');
    for(const kind of Object.keys(T.SHOPS)){
      const s=JSON.stringify(g.s),q=T.shop(g,id,kind);for(const x of [q.name,q.hello,q.item,q.effect])clean(x,kind);assert(q.price>0&&Number.isInteger(q.price));
      const before=T.purse(g).gold,troops=g.troops(side);
      if(q.why){assert.equal(q.buy(),null);assert.equal(T.purse(g).gold,before,'a refused sale costs nothing');}
      else{const r=q.buy();clean(r,kind+' sold');assert.equal(before-T.purse(g).gold,q.price,kind+' must cost what it says');assert.equal(g.troops(side),troops);assert(T.shop(g,id,kind).why,kind+' sells once a season');sales++;}
      const keep=JSON.parse(s);g.s=keep;
    }
    const e=T.errand(g,id);assert(['spy','case','supper','traveler','count'].includes(e.kind));assert.equal(e.kind==='count',!T.mine(g,id));assert.equal(T.errand(g,id),e,'one errand a season');clean(T.title(g,id,e),'title');
    g.s.turn++;assert.notEqual(T.errand(g,id),e,'a new season brings a new one');g.s.turn--;
  }
}
for(const c of T.CASES)for(const k of ['title','ask','a','b','A','B','look','seen','good','bad'])assert(c[k].length===2&&c[k].every(x=>x.length>1),c.id+' '+k);
for(const c of T.CASES){assert(c.rule.length===3&&c.rule[c.right]);assert(T.DRESS[c.id].length===2);}
{ // a season's errand is worth about what two gold would buy, never an army
  const g=make('wei','219',3),n=g.s.prov.luoyang.troops;T.gift(g,'luoyang');assert(Math.abs(g.s.prov.luoyang.troops-n-1)<1e-9);
}
{ // the notebook survives a save
  const g=make('wei','219',5);T.errand(g,'luoyang').step=1;T.book(g).bought['luoyang:grain']=1;const h=new W.Game(g.scn,'wei',JSON.parse(JSON.stringify(g.s)),rng(1));assert.equal(T.errand(h,'luoyang').step,1);assert(T.shop(h,'luoyang','grain').why);
}
console.log('Town life passed: '+lines+' lines, '+sales+' sales and '+T.CASES.length+' cases in five languages.');
