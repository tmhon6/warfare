const assert=require('node:assert/strict');
global.window=global;global.Path2D=class {moveTo(){} lineTo(){} closePath(){} quadraticCurveTo(){} bezierCurveTo(){}};
for(const f of ['engine/core','engine/landscape','art/coasts','engine/scenery','scenarios/three-kingdoms','engine/masonry','engine/figures','engine/city3d','engine/visit-paths'])require('./dist/'+f+'.js');
const W=WARFARE,scn=W.scenarios['three-kingdoms'],R=W.walkRoutes;
W.Map3D=class{};require('./dist/engine/footsteps.js');
for(const id of ['xiangyang','luoyang']){
 const s=W.layCity(id,scn.provinces.find(q=>q.id===id),{scn,at:()=>3.4});
 W.footing(s);
 const visits=R.stops(s);
 const c=Object.assign(Object.create(W.Cities3D.prototype),{who:s});
 const fmt=p=>[p.x,p.z,p.foot??0].map(v=>v.toFixed(2)).join(',');
 const who=new Set();
 const midway={s,x:0,z:id==='xiangyang'?14.7:5.6,foot:.052};
 const towardHall=R.route(c,midway,visits,visits.targets.table);
 assert(towardHall[0].z<midway.z,'guide doubled back');
 for(const fps of [24,60,120]){
   const walker=Object.assign(new W.Map3D(),{cities:c,close:1,draw(){}});
   walker.enterWalk();
   const m=walker.me,path=[];
   function walkTo(key){
     const to=visits.targets[key],points=R.route(c,m,visits,to,path);
     assert(points,'no route from '+fmt(m)+' to '+key);
     const trip={points,to,best:Infinity,still:0};
     const log=points.map(fmt).join(' | ');
     for(let i=0;i<fps*100;i++){
       const status=R.guide(walker,trip,1/fps);
       R.record(c,m,path);
       if(status==='arrived')break;
       if(status==='blocked')throw Error(id+' '+fps+' to '+key+' stuck '+fmt(m)+' aiming at '+fmt(trip.points[0])+' via '+log);
     }
     assert(R.gap(m,to)<.07,key+' never reached');
     assert(R.gap(m,to.person)<to.reach,key+' not in reach '+R.gap(m,to.person));
     if(key==='shop')assert(Math.abs(m.foot-.08)<.001);
     who.add(key);
   }
   for(const key of ['magistrate','local','partyA','partyB','partyA','second','shop','traveler','table','instrument','magistrate','ladder','second','table','shop','instrument','traveler','local','magistrate'])walkTo(key);
   if(id==='luoyang'){
     // After dropping off either side, the visitor must return to the foot of the stairs.
     for(const x of [-.89,.89]){
       Object.assign(m,{x,z:-6.91,foot:.05,y:.05,run:0});path.length=0;
       walkTo('table');
     }
     // A market stall hides the avenue until the visitor retraces the last corner.
     Object.assign(m,{x:4.06,z:11.55,foot:.12,y:.12,run:0});path.length=0;
     for(const [x,z] of [[4.48,11.97],[4.37,11.86],[4.26,11.75],[4.15,11.64]])path.push({x,z,foot:.12});
     walkTo('instrument');
   }
 }
 console.log(id,'walks to '+[...who].join(', ')+' at 24, 60, and 120 fps');
}
