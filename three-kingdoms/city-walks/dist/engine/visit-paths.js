// Guided walks use the same feet as manual input. All points are in city space.
(function(W){
'use strict';
const {abs,min,max,hypot,sin,cos,atan2,floor,PI}=Math;
const gap=(a,b)=>hypot(b.x-a.x,b.z-a.z);
const point=(x,z)=>({x,z});
function stops(s){
  const river=s.id==='xiangyang',door=s.shopDoor,smith=s.idle.find(p=>p.shop==='smith'&&abs(p.x)<2);
  const targets={},nodes=[];
  const add=(role,name,person,x,z,reach=.67,altitude=.238)=>{
    const pos=Array.isArray(person)?point(...person):person;
    return targets[role]={role,name,person:pos,x,z,reach,altitude};
  };
  const chain=(origin,points)=>{
    let last=origin;
    for(const pair of points){
      const node=Array.isArray(pair)?point(...pair):pair;
      node.next=[];
      if(last){node.next.push(last);last.next.push(node)}
      nodes.push(node);last=node;
    }
    return last;
  };
  // Frame the whole imperial arch from the road before the pontoon.
  if(!river)s.cast.magistrate.z=21.1;
  const start=add('magistrate','Magistrate',s.cast.magistrate,0,river?15.43:21.33,.78);
  // From the foot of the bridge the lantern hides the boat. Stop above
  // the channel, out of the way of the posts and the gate's callouts.
  const landing={role:'landing',name:'Ferry landing',x:0,z:13.34,person:point(0,13.34),reach:.53};
  const gate=chain(null,river?[start,landing,[0,11.19]]:[start,[0,19.5]]);
  const second=add('second','Smith',smith,river?.052:.62,smith.z,river?.91:1.09);
  // Give the festival makers their own verges, clear of stalls and doors.
  Object.assign(s.cast.partyA,{x:river?-.38:-.55,z:river?8.2:16.35,t:1.1});
  Object.assign(s.cast.partyB,{x:river?.4:.58,z:river?.38:.15,t:-1.1});
  const maker=add('partyA',river?'Kite maker':'Lamplighter',s.cast.partyA,0,s.cast.partyA.z,river?.91:1.05,.28);
  const avenue=chain(gate,[[0,river?9.5:18],maker,[0,river?6.5:13]]);
  const market=chain(avenue,[[0,smith.z],[0,river?2.6:7]]);
  chain(nodes[nodes.length-2],[second]);
  chain(market,[[door.x,river?2.38:7],[door.x,door.z],
    add('shop',door.name,s.shopkeeper,door.insideX,door.insideZ,.565)]);
  // Two side branches. Neither diverts the path through the main gate.
  if(river)chain(landing,[add('local','Fish the Han',[.53,12.61],.276,12.61,.395,.45)]);
  else chain(market,[[.52,7.65],add('local','Seal carver',[1.125,8.17],.813,8.17,.49,.49)]);
  const t=s.cast.traveler;
  chain(river?market:avenue,[add('traveler','Traveler',t,river?-.42:5.78,river?1.62:13)]);
  chain(market,[add('partyB',river?'Weaver':'Poet',s.cast.partyB,river?0:.17,s.cast.partyB.z,.64,.256)]);
  let hall;
  if(river)hall=chain(market,[[-.7,-.9],[-.7,-4]]);
  else{
    // A walker can drop off either side of the high palace steps. Approach
    // the bottom from level ground instead of trying to climb the side.
    const foot=chain(market,[[0,-1.8],[0,-5.2],[0,-6.29]]);
    hall=chain(foot,[[0,-7.2]]);
    chain(foot,[[-1.15,-6.29]]);
    chain(foot,[[1.15,-6.29]]);
  }
  const map=s.things.find(q=>q.map),instrument=s.things.find(q=>!q.map);
  const table=chain(hall,[add('table',river?'War map':'Court',map||[0,-10.22],river?-.7:0,river?-5.58:-9.29,river?.615:1.06,river?.23:.43)]);
  const play=add('instrument',river?'Drum':'Bells',instrument,river?-1.71:2.29,river?-6.3:-9.88,.49,.35);
  // Cross the court through the aisle between the incense stand and columns.
  chain(table,river?[[-1.52,-5.6],[-1.52,-6.3],play]:[[0,-9.73],[2.24,-9.73],play]);
  const ladder=s.ladder;
  chain(gate,river?[[-.77,11.18],[-1.15,11.27],[-2.04,11.34],[-2.73,11.39],[-2.82,10.4]]:[[-.8,19.27],[-2.95,19.26]]);
  chain(nodes.at(-1),[add('ladder','Wall ladder',ladder,ladder.x,ladder.z+.16,.51,.56)]);
  return {targets,nodes,gift:river?landing:maker};
}
function blocked(s,x,z,y,margin=.04){
  const cell=s.cells.get(floor(x)*1000+floor(z))||[];
  for(const i of cell){
    const h=s.hard[i];
    if(h[7]<=y+.078||h[6]>=y+.15)continue;
    const dx=x-h[0],dz=z-h[1];
    if(abs(dx*h[4]-dz*h[5])<h[2]+margin&&abs(dx*h[5]+dz*h[4])<h[3]+margin)return true;
  }
  return false;
}
function clear(c,s,a,b){
  // Sample a little more strictly than stride's .02 step and .042 radius.
  const n=Math.ceil(gap(a,b)/.018);
  let y=a.foot;
  for(let i=1;i<=n;i++){
    const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
    if(blocked(s,x,z,y,.044))return false;
    const Y=W.groundAt(c,s,x,z,y);
    if(Y>y+.16||!W.groundAt.dry&&s.wet(x,z,-.06))return false;
    y=Y;
  }
  return true;
}
// Keep a sparse, reversible trail for a visitor who has wandered off the main roads.
function record(c,m,path){
  const last=path.at(-1);
  if(!last||gap(m,last)>.145)path.push({x:m.x,z:m.z,foot:m.foot});
  else return;
  if(path.length<4)return;
  for(let i=max(0,path.length-100);i<path.length-3;i++){
    if(gap(path[i],m)<.22&&abs(path[i].foot-m.foot)<.09&&clear(c,m.s,m,path[i])){
      path.splice(i+1,path.length-i-2);break;
    }
  }
}
function route(c,m,graph,to,path=[]){
  if(!to)return null;
  // The guide network is a tree. Walk outward from the destination once.
  const toward=new Map([[to,null]]),q=[to],distance=new Map([[to,0]]);
  for(const at of q)for(const next of at.next)if(!toward.has(next)){
    toward.set(next,at);q.push(next);distance.set(next,distance.get(at)+gap(at,next));
  }
  const result=[];
  for(let j=path.length;j>=0;j--){
    const here=j===path.length?m:path[j];
    // The clear segment starts at this trail point. Keep it in the route
    // or the guide can cut through the corner we just walked around.
    if(j<path.length)result.push(here);
    const candidates=graph.nodes.map(p=>[p,gap(p,here)]).sort(([a,x],[b,y])=>x-y+.25*(distance.get(a)-distance.get(b)));
    for(const [p,d] of candidates){
      if(d>10&&j>0)continue;
      if(!clear(c,m.s,here,p))continue;
      for(let a=p;a;a=toward.get(a))result.push(a);
      // A walker halfway along a road may be nearer the node behind them.
      // Drop a reversal only if the next leg is clear at walking height.
      while(result.length>1){
        const [a,b]=result;
        // There is no reason to sidestep to the magistrate before
        // setting out across the bridge if we already face a clear road.
        const direct=a===graph.targets.magistrate||(a.x-m.x)*(b.x-a.x)+(a.z-m.z)*(b.z-a.z)<0;
        if(gap(m,a)>=.045&&(!direct||!clear(c,m.s,m,b)))break;
        result.shift();
      }
      return result;
    }
  }
  return null;
}
function guide(map,trip,dt){
  const m=map.me,p=trip.points[0],d=gap(m,p);
  const next=trip.points[1];
  const heading=atan2(p.x-m.x,m.z-p.z);
  // Look down the next block when the road bears slightly to one side.
  // On tight bends leave both camera and stride aimed at the doorway.
  const bend=next?angle(atan2(next.x-p.x,p.z-next.z)-heading):PI;
  const through=abs(bend)<.32;
  if(d<(trip.points.length===1?(trip.to.role==='shop'?.021:.053):.068)){
    trip.points.shift();trip.best=Infinity;trip.still=0;
    if(through)return guide(map,trip,dt);
    m.vx=m.vz=0;
    if(!trip.points.length){
      const who=trip.to.person;
      m.toYaw+=angle(atan2(who.x-m.x,m.z-who.z)-m.toYaw);
      m.toPitch=trip.to.role==='table'?(m.s.id==='luoyang'?.15:-.17):trip.to.role==='ladder'?.23:0;
      return 'arrived';
    }
    return;
  }
  if(d<trip.best-.009){trip.best=d;trip.still=0}
  else if((trip.still+=dt)>1.25)return 'blocked';
  const ahead=max(0,min(1,(.56-d)/.46,(.46-abs(bend))/.19));
  m.toYaw+=angle(heading+bend*ahead*ahead*(3-2*ahead)-m.toYaw);m.toPitch=.016;
  const old=map.stick;
  // Keep the feet aimed down the route while the camera rounds a corner.
  const speed=through?1:min(1,d*6.5),rel=heading-(m.yaw+(m.toYaw-m.yaw)*(1-Math.exp(-dt*26)));
  map.stick={x:sin(rel)*speed,y:cos(rel)*speed};
  map.stride(dt);map.stick=old;
}
function angle(x){return atan2(sin(x),cos(x))}
W.walkRoutes={stops,blocked,record,route,guide,angle,gap};
})(window.WARFARE);
