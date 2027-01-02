// Run with node test-map.cjs. No browser or third-party packages needed.
const assert=require('node:assert/strict');
const fs=require('node:fs');
global.window=global;
for(const file of ['engine/tongues','engine/core','scenarios/three-kingdoms','engine/landscape','engine/places','engine/towns',
                   'engine/map3d','engine/chronicle','engine/city']){
  require('./dist/'+file+'.js');
}
const W=global.WARFARE;
W.ui='en';
assert.notEqual(W.boardFlight,W.mapFlight,'story must not replace the campaign camera');
for(const file of ['index','board']){
  const html=fs.readFileSync(__dirname+'/dist/'+file+'.html','utf8');
  assert.match(html,/engine\/city\.js.*engine\/ui\.js/s);
  assert.match(html,/engine\/navigation\.css.*engine\/paper\.css/s);
  assert.match(html,/name="theme-color" content="#f3e8d0"/);
  assert.match(html,/engine\/landscape\.js.*engine\/towns\.js.*engine\/map3d\.js.*engine\/ui\.js/s);
}
// The campaign header overrides the light-on-dark defaults used for films.
const paper=fs.readFileSync(__dirname+'/dist/engine/paper.css','utf8');
const ui=fs.readFileSync(__dirname+'/dist/engine/ui.js','utf8');
const manifest=require('./manifest.json');
assert.match(paper,/--rice:\s*#f3e8d0/);
assert.match(paper,/--brush:\s*#1c1916/);
assert.match(paper,/--seal:\s*#a32a1c/);
assert.match(paper,/--nav-ink:\s*var\(--brush\)/);
// Combat can be a campaign pop-up or a river battle above fleet orders.
assert.doesNotMatch(paper,/#modal\s+#box(?!:not\(\.combat\))/);
assert.match(paper,/dialog\.riverView:has\(>main>\.fleetList\)/);
assert.doesNotMatch(paper,/dialog\.riverView\s*[{,]/);
assert.match(paper,/art\/pass\.webp/);
assert(manifest['art/pass.webp']);
for(const [year,art] of [[208,'river'],[219,'guanyu'],[228,'gorge']]){
  assert(ui.includes("'"+year+"':'"+art+"'"));
  assert(manifest['art/'+art+'.webp']);
}
assert.match(ui,/data-act="firstGame".*Recommended first game/s);
assert.match(ui,/a==='firstGame'.*?canResume\(scn,sv\).*?confirmCampaign\('wei',sv\)/s);
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b);
for(const hz of [30,60,120]){
  for(const [a,b] of [[1150,64],[64,1150]]){
    const route=W.boardFlight(140,580,a,320,400,b);
    let last=a,frames=0,point;
    do{
      point=route.step(1/hz);
      assert((point.d-last)*(b-a)>=-1e-7);
      assert(point.x>=140&&point.x<=320&&point.z>=400&&point.z<=580);
      last=point.d;
      assert(++frames<hz*1.6);
    }while(!point.done);
    assert.deepEqual([point.x,point.z,point.d],[320,400,b]);
  }
}
const crossing=W.boardFlight(320,400,71,840,370,77);
assert(crossing.step(.42).d>500,'pull back for a long trip');
const flat=W.boardFlight(180,590,1/.85,320,400,1/9,false,355*1.54);
assert(flat.step(.5).d<1/.85,'Canvas must scale travel distances to the viewport');
const cam=Object.assign(Object.create(W.Map3D.prototype),{
  tx:300,tz:430,w:390,h:355,d:1070,minD:22,worldD:3500,draw(){}
});
cam.resize(390,0,1);
assert.equal(cam.h,355,'ignore a collapsed viewport during rotation');
function anchor(x,y){
  const [a,b]=cam.offset(x,y,cam.d);
  return [cam.tx+a,cam.tz+b];
}
for(const [x,y] of [[60,90],[350,170],[195,178]]){
  const [a,b]=anchor(x,y);
  cam.zoom(1.7,x+9,y-4,true,9,-4);
  const [c,d]=anchor(x+9,y-4);
  near(a,c);near(b,d);
}
cam.zoom(2);cam.zoom(2);
near(cam.goal.d,cam.d/4);
cam.pan(13,5);assert.equal(cam.goal,null);
cam.reduce=true;cam.glide(200,100,5);
assert.deepEqual([cam.tx,cam.tz,cam.d,cam.goal],[200,100,22,null]);
cam.zoom(.001);near(cam.d,cam.worldD);
// Reversing a trip follows the same framing in either direction.
const sample=(a,b,fraction)=>{
  const f=W.boardFlight(...a,...b);
  return f.step(fraction*Math.min(1.48,.37+.232*Math.abs(Math.log(a[2]/b[2]))+
    .47*Math.min(1,Math.hypot(a[0]-b[0],a[1]-b[1])/500)));
};
const here=[465,417,1359],there=[320,400,66];
for(const t of [.1,.23,.5,.9]){
  const u=sample(here,there,t),v=sample(there,here,1-t);
  for(const key of ['x','z','d'])near(u[key],v[key]);
}

// The buttons offer the same amounts the slider can actually send, with
// command limits and the partial final thousand included. Preview is read-only.
let previewCount=0;
for(const start of W.scenarios['three-kingdoms'].starts){
  for(const side of ['wei','shu','wu']){
    const g=new W.Game(W.scenarios['three-kingdoms'],side,null,()=>.47,start.id);
    g.muster();g.beguile();
    const saved=JSON.stringify(g.s);
    for(const from of g.owned(side)){
      for(const to of g.adj[from]){
        const max=g.maxSend(from,to),choices=g.marchChoices(from,to);
        if(max<=1)assert.deepEqual(choices,[]);
        if(!choices.length)continue;
        assert.equal(choices.at(-1).amount,max);
        let last=0;
        for(const choice of choices){
          const n=choice.amount;
          assert(n>last && n<=max && n>=1);
          assert.equal(n,Math.min(max,Math.ceil(n)));
          if(choice.kind==='stay')assert(!g.rides(from,n));
          if(choice.kind==='lead'){
            assert(g.rides(from,n));
            assert(n===1||!g.rides(from,n-1));
          }
          last=n;
        }
        previewCount++;
      }
    }
    assert.equal(JSON.stringify(g.s),saved);
  }
}
assert(previewCount>100);
console.log('Verified officer choices across '+previewCount+' routes.');

// Exercise both resolutions, clipping and the click areas of every town.
// The browser checks the painting. This stand-in checks calls for NaNs.
const calls=[];
function surface(){
  const canvas={};
  const check=(...args)=>{for(const v of args)if(typeof v==='number')assert(Number.isFinite(v))};
  const ctx=new Proxy({canvas,globalAlpha:1,getTransform:()=>({a:1,d:1,f:0}),
    createLinearGradient(){return {addColorStop:check}},
    createRadialGradient(){return {addColorStop:check}},
    createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},
    measureText(s){return {width:7*s.length}},
    fillText(s,...args){check(...args);calls.push(s)}
  },{get:(obj,key)=>obj[key]??check});
  canvas.getContext=()=>ctx;return canvas;
}
global.document={createElement:surface};
W.mapName=p=>({primary:p.id});W.factionPin=W.sealMark=W.chartNames=()=>{};
W.cityScale=(_,capital)=>capital?1.45:1;
const game={badge:()=>'8?',F:{wei:{id:'wei',color:'#416f92'}},s:{player:'wei',fac:{wei:{}}},scn:{}};
const ctx=surface().getContext(),cities=W.scenarios['three-kingdoms'].provinces;
for(const p of cities){
  game.scn.provinces=[p];
  game.s.fac.wei.capital=['chengdu','jianye','luoyang'].includes(p.id)?p.id:'';
  for(const scale of [.36,.9,1.4,3.6,5.5,16]){
    calls.length=0;
    const rects=W.paintCities(ctx,game,1000,800,scale,()=>[500,400],p.id,null,[],()=>'wei');
    assert(rects.some(r=>r.id===p.id&&r.x<500&&r.x+r.w>500&&r.y<400&&r.y+r.h>400));
    assert(calls.includes(p.id)&&calls.includes('8?'),p.id+' at '+scale);
    if(scale>10)assert(calls.includes('South gate')&&calls.length>3,p.id+' landmarks');
  }
}
// Every replay must be drawable, including rulers outside the regular roster.
const replay=W.historicalCampaign();
for(const [n,event] of replay.series.entries()){
  replay.seek(n);
  for(const id of new Set([event.from,event.to])){
    if(replay.game.P[id])W.townStamp(ctx,replay.game,id,100,100,16);
  }
}
const historic=['ye','luoyang','chengdu','hanzhong','xuchang','jianye','wu','changan'];
const form=(id,year)=>W.cityForm(cities.find(p=>p.id===id),year);
for(const id of historic)assert.equal(form(id).kind,id);
assert.equal(new Set(cities.map(p=>W.cityForm(p).kind)).size,11);
for(const [id,year,label] of [['ye',210,'Bronze Bird Terrace'],['luoyang',220,'Three gates'],
                               ['jianye',212,'Stone City'],['jianye',229,'Palace']]){
  const p=cities.find(p=>p.id===id);
  game.scn.provinces=[p];
  for(const y of [year-1,year,year-1]){
    game.year=()=>y;calls.length=0;
    W.paintCities(ctx,game,1000,800,16,()=>[500,400],id,null,[],()=>'wei');
    assert.equal(calls.includes(label),y===year,id+' '+y+' '+label);
  }
}
delete game.year;
game.scn.provinces=cities;
for(const [w,h] of [[320,240],[390,355],[848,733],[1210,860]]){
  const px=Math.min(w/1056,h/943);
  const boxes=W.paintCities(ctx,game,w,h,px,(x,y)=>[w/2+(x-500)*px,h/2+(y-415)*px],'hanzhong',null,[],()=>'wei');
  assert.equal(new Set(boxes.map(q=>q.id)).size,cities.length);
  const labels=boxes.slice(cities.length);
  for(const [i,a] of labels.entries())for(const b of labels.slice(0,i)){
    assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,'overlap '+a.id+' '+b.id);
  }
}
console.log('Camera round trip, zoom anchors, label spacing and '+cities.length+' cities at six scales passed.');

// The same street view sits over either map. Exercise the real draw and
// pick code without a GPU, using the stand-in canvas above.
function checkStreets(){
  const plate=surface(),actors=surface(),places={
    children:[],style:{setProperty(){}},replaceChildren(){this.children=[]},
    append(b){this.children.push(b)},
    querySelector(q){return this.children.find(b=>q==='[data-act="'+b.dataset.act+'"]')}
  };
  const bounds=(left,top,width,height)=>()=>({left,top,width,height});
  const vista={lastChild:places,style:{},getBoundingClientRect:bounds(-50,-50,500,500)};
  const root={firstChild:vista,lastChild:{lastChild:{}},style:{},querySelectorAll:()=>[plate,actors]};
  const wrap={offsetWidth:400,insertBefore(){},querySelector(){},getBoundingClientRect:bounds(0,0,400,400),
    classList:{toggle(k,v){this[k]=v},remove(k){delete this[k]},contains(k){return this[k]}}};
  const save={document,matchMedia:global.matchMedia,devicePixelRatio:global.devicePixelRatio,
    cancelAnimationFrame:global.cancelAnimationFrame,sealMark:W.sealMark,factionMark:W.factionMark,surfaces:W.surfaces};
  let hit;
  global.document={createElement:tag=>tag==='div'?root:{style:{},dataset:{},click(){hit=this.dataset.act}}};
  global.matchMedia=()=>({matches:true});global.devicePixelRatio=1;global.cancelAnimationFrame=()=>{};
  W.surfaces={peaks:{naturalWidth:0},ridge:{naturalWidth:0}};
  W.factionMark=()=>'';
  const street=W.cityStreet(wrap),k=W.cityZoom(400,400);
  const g=new W.Game(W.scenarios['three-kingdoms'],'shu',null,()=>.5,'228');
  for(const p of cities){
    const id=p.id,form=W.cityApproach(p,228,false);
    g.s.turn=(g.s.turn+1)%4;
    const before=JSON.stringify(g.s),own=g.owns(g.s.player,id);
    street.setView(g,id,400,400,1,200,200);assert(!street.visible);
    street.setView(g,id,400,400,k,200,200);assert(street.opaque);
    const click=(x,y,act)=>{
      assert(street.tap(200+x/2,y/2));assert.equal(hit,act,id);
    };
    click(form.court,250,'cityHall');
    click(-235,500,own?'guardCity':'gateIntel');
    click(0,570,'gateRoads');
    if(form.fleet)click(220,670,own?'navy':'gateRoads');
    assert(!street.tap(100,25));
    street.toggle();street.setView(g,id,400,400,k,200,200);
    assert(!street.visible&&!street.tap(200,285));
    assert.equal(JSON.stringify(g.s),before,'visiting does not alter '+id);
  }
  street.setView(g,null);assert(!street.plan);
  Object.assign(global,{document:save.document,matchMedia:save.matchMedia,devicePixelRatio:save.devicePixelRatio,cancelAnimationFrame:save.cancelAnimationFrame});
  W.sealMark=save.sealMark;W.factionMark=save.factionMark;W.surfaces=save.surfaces;
  console.log('Street, plan and campaign actions passed for all '+cities.length+' cities.');
}
// Every city is itself: its own landmark, a note in both languages, and no neighbour with the same look and light.
{
  const P=W.scenarios['three-kingdoms'].provinces,marks=new Map();
  for(const p of P){
    for(const year of [208,228]){
      const q=W.placeOf(p.id,year);assert(q,'no character for '+p.id);
      assert(q.air&&q.skin&&[-1,1].includes(q.side));assert(q.name.every(Boolean)&&q.note.every(Boolean)&&q.name.length===2&&q.note.length===2,p.id);
    }
    const q=W.placeOf(p.id,228);assert(!marks.has(q.mark),p.id+' shares a landmark with '+marks.get(q.mark));marks.set(q.mark,p.id);
    for(const r of P)if(r.id!==p.id&&Math.hypot(r.x-p.x,r.y-p.y)<125){
      const o=W.placeOf(r.id,228);assert([q.light!==o.light,q.look!==o.look,q.far!==o.far,q.front!==o.front,q.trees!==o.trees,q.side!==o.side].filter(Boolean).length>=2,p.id+' looks like '+r.id);
    }
  }
  console.log('35 cities, 35 landmarks.');
}
checkStreets();

// The cities that stand in the world itself. Their plan is plain data.
for(const name of ['rivers','masonry','figures','countryside','city3d'])require('./dist/engine/'+name+'.js');
{
  const scn=W.scenarios?.['three-kingdoms']||Object.values(W.scenarios||{})[0]||campaign.scn,flat={scn,at:()=>3.4},built=['xiangyang','luoyang'].map(id=>{
    const s=W.layCity(id,scn.provinces.find(p=>p.id===id),flat),main=s.gates.find(g=>g.main);
    assert(main,id+' needs a main gate');assert(Math.hypot(main.x-s.arrive.x,main.z-s.arrive.z)<1,id+' must arrive at its own gate');
    for(const k of ['cityHall','gateRoads','guardCity','cityWalk','gateTop'])assert.equal(s.anchors[k]?.length,3,id+' sign '+k);
    for(const b of Object.values(s.kit.parts))assert(b.pos.every(Number.isFinite)&&b.nor.every(Number.isFinite)&&b.soft.length===b.pos.length,id+' has a broken surface');
    assert(s.kit.triangles<90000,id+' is over its triangle budget: '+s.kit.triangles);
    assert(!s.trees.some(t=>Math.abs(t.x-main.x)<.5&&t.z>main.z&&t.z<main.z+9),'nothing may grow in the road to the gate');
    return s;
  });
  const [x,l]=built;
  assert(l.size>x.size*1.3,'the capital must look larger');assert.notDeepEqual(W.cityLooks.xiangyang.wall,W.cityLooks.luoyang.wall);
  assert(x.waters.some(q=>q.river),'the Han must pass Xiangyang');assert(l.waters.some(q=>q.river),'the Luo must pass Luoyang');
  // On foot: hold the stick and go from the road to the throne, and out again.
  W.Map3D??=class{};require('./dist/engine/footsteps.js');const M=W.Map3D.prototype,deck=W.Cities3D.prototype.deck;
  for(const [s,way] of [[x,[[0,9.5],[0,3],[-.7,-.9],[-.7,-4],[-.7,-5.58],[-1.42,-5.6],[-1.4,-6.3],[-1.42,-5.6],[-.7,-5.58],[-.7,-4],[-.7,-.9],[0,2.6],[6,1.3],[11.1,-.75],[6,1.3],[0,2.6],[-5.5,2.2],[0,2.6],[0,16.6],[-.4,24],[4,25.6],[-.4,24],[0,16.6]]],[l,[[0,18],[0,-1.8],[0,-5.2],[0,-7.2],[0,-10],[0,-7.2],[0,-5.2],[0,7],[7.6,7],[12.5,7],[7.6,7],[7.6,13],[0,13],[0,20],[0,24.6],[-5.2,24.8],[0,24.6],[0,29.5]]]]){
    W.footing(s);const [a,b]=s.arrive.start,walker={me:{s,x:a,z:b,foot:.05,y:.05,yaw:0,toYaw:0,pitch:0,toPitch:0,vx:0,vz:0,run:0,far:0},stick:{x:0,y:1},held:new Set(),walkTo:1,cities:{deck}},me=walker.me;let top=0;
    for(const [u,v] of way){let n=0;while(Math.hypot(me.x-u,me.z-v)>.15){assert(++n<3600,s.id+': the way to '+u+','+v+' is blocked at '+me.x.toFixed(2)+','+me.z.toFixed(2));me.yaw=me.toYaw=Math.atan2(u-me.x,v-me.z>0?-(v-me.z):me.z-v);M.stride.call(walker,1/60);top=Math.max(top,me.foot)}}
    assert(top>.25,s.id+' has no steps up to its hall');
    // Straight at a wall: nobody walks through it.
    Object.assign(me,{x:s.arrive.start[0]+(s===l?4:2.6),z:s.gates.find(g=>g.main).z+1.6,foot:.05,y:.05,vx:0,vz:0,yaw:0,toYaw:0});for(let i=0;i<600;i++)M.stride.call(walker,1/60);assert(me.z>s.gates.find(g=>g.main).z,s.id+' let a walker through its wall');
  }
  // Life outside the walls: fields with people in them, an ox at the plough, and nobody standing in a river.
  for(const s of built){
    assert(s.plots.length>=15,s.id+' needs its farms');assert(s.idle.filter(p=>p.role==='farmer'&&p.work).length>=15,s.id+' needs farmers at work');assert(s.paths.some(p=>p.kind==='plough'),s.id+' needs an ox at the plough');
    for(const q of s.plots)assert(!W.within(q.x,q.z,s.wall),s.id+' has a field inside its walls');
    for(const p of [...s.idle,...s.guards])if(p.y===undefined)assert(!s.wet(p.x,p.z,0)||W.Cities3D.prototype.deck(s,p.x,p.z)>0,s.id+' has someone standing in water at '+p.x.toFixed(1)+','+p.z.toFixed(1));
  }
  // One river: the city's banks are the map's banks.
  for(const s of built)for(const q of s.waters.filter(q=>q.river)){const same=W.riverLines(scn).some(l=>l.wide===q.line.wide&&l.some(([a,b])=>Math.hypot(a-s.p.x-q.line[3][0],b-s.p.y-q.line[3][1])<1e-9));assert(same&&q.line.ws.length===q.line.length,s.id+' has a river of its own')}
  console.log('Both throne halls can be reached on foot, and no wall lets you through.');
  console.log('Xiangyang and Luoyang stand in the world: '+built.map(s=>s.kit.triangles).join(' and ')+' triangles.');
}
