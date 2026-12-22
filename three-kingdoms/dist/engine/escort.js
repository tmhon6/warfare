// Chapter 95 escort simulation. All distances are measured on the 900 x 600
// battle map. A raid can join the road ahead of OR behind a moving cart.
(function(W){
'use strict';
const min=Math.min,max=Math.max,abs=Math.abs,dist=(p,r)=>Math.hypot(p[0]-r.x,p[1]-r.y);
const pads=[[254,325],[446,270],[560,410],[621,200],[783,275]];
const flank=[
 null,{from:[28,215],bend:[225,208],join:.32},
 {from:[765,565],bend:[620,490],join:.61},
 {from:[357,112],bend:[390,249],join:.735}
];
// Scouts race ahead. Mail resists arrows until a guard makes contact.
// The last troop is led by a captain. His double standard signals two sacks.
const raids=[
 [[.5,0,'ss'],[3.9,1,'ss'],[6.4,0,'hs'],[10.4,2,'ss'],[13.6,0,'sh'],[17.2,3,'ss'],[21,0,'hs']],
 [[.3,0,'hss'],[2.6,1,'ss'],[5.1,2,'hs'],[8.2,0,'shs'],[11.1,1,'ss'],[14,3,'ssh'],[17,2,'ss'],[20.4,0,'hs'],[23.6,3,'ss']],
 [[.3,1,'shs'],[2.2,0,'hss'],[5,2,'ss'],[7.9,0,'shs'],[10.5,3,'sh'],[12.9,1,'ss'],[15.2,2,'hss'],[17,3,'ss'],[20.3,0,'hsh'],[23,2,'sh'],[25.4,0,'scs']]
];
function start(t,day){
 const plan=[];
 for(const [at,lane,row] of raids[day]){
  const wave=t.hard&&row.length===2?row+(lane===0?'h':'s'):row;
  [...wave].forEach((type,j)=>plan.push({at:at+.62*j,lane,type,first:j===0}));
 }
 plan.sort((a,b)=>a.at-b.at);
 const capacity=(t.hard?3:4)+(t.perk===1?1:0);
 Object.assign(t,{day,plan,capacity,radius:t.hard?95:111,count:plan.length,next:0,time:0,duration:30+day*3,raiders:[],fx:[],hp:capacity,
   paused:false,reload:pads.map(()=>0),ward:0,shield:0,volley:0,charge:0,spent:false,aim:false,rain:0,
   salvo:null,cart:null,saved:0,bounced:0,lost:0,struck:0,hit:0,combat:0,focus:null});
}
function orders(t,cmd,p,play){
 if(t.paused||t.hp<=0||t.time>=t.duration)return;
 if(cmd==='aim'&&!t.volley&&t.raiders.length){t.aim=!t.aim;t.focus=null;return;}
 if(cmd==='shield'&&!t.shield){
  t.ward=t.hard?1.28:2.12;t.shield=(t.hard?11.8:9.6)*(t.perk===2?.7:1);t.aim=false;play('steel');return;
 }
 if(cmd==='charge'&&!t.spent){
  t.spent=true;t.aim=false;t.charge=2.2;play('march');return;
 }
 if(cmd!=='fire'||t.volley||!t.raiders.length)return;
 t.aim=false;t.focus=null;
 // The player picks the impact point. Snap close taps to a visible rider.
 const near=t.raiders.slice().sort((a,b)=>dist(p,a)-dist(p,b))[0];
 if(dist(p,near)<(t.hard?55:81))p=[near.x,near.y];
 t.volley=(t.hard?7.2:6.1)*(t.perk===2?.7:1);t.rain=1.28;
 t.fx.push({ring:1,x:p[0],y:p[1],age:0,life:.77});
 for(let i=0;i<17;i++){
  const a=2.4*i,d=21*Math.sqrt(i),x=p[0]+d*Math.cos(a),y=p[1]+d*Math.sin(a);
  t.fx.push({from:[x+114,y-202],to:[x,y],age:-.009*i,life:.33});
 }
 // Commit the volley now; resolve as the shafts reach the ground.
 t.salvo={p,delay:.31};play('battle');
}
function advance(t,dt,at,len,play){
 t.time+=dt;
 for(const k of ['ward','shield','volley','charge','rain','hit','combat'])t[k]=max(0,t[k]-dt);
 const pos=.84*t.time/t.duration*len,cart=at(pos/len);
 t.cart=cart;
 while(t.next<t.count&&t.time>=t.plan[t.next].at){
  const k=t.next++,o=t.plan[k],h=o.type==='h',boss=o.type==='c',f=flank[o.lane],u=f?f.join:1,pt=at(u);
  const d=f?Math.hypot(pt.x-f.from[0],pt.y-f.from[1])*1.09:0;
  const hp=(boss?10:h?6:3)+(t.hard&&h?1:0);
  t.raiders.push({k,life:hp,max:hp,u:u*len,x:pt.x,y:pt.y,armour:h||boss,boss,gap:len,front:-1,
   f,off:d,extent:d,pt,speed:((h?49:boss?56:68)+t.day*4+(k%3)*3+(t.hard?5:0))*(t.hard?1:.925),pin:0,blink:0});
  if(o.first&&o.lane)play('drums');
 }
 if(t.salvo&&(t.salvo.delay-=dt)<=0){
  for(const r of t.raiders)if(dist(t.salvo.p,r)<=t.radius){r.life-=r.armour?2:4;r.pin=.45;r.blink=.19;t.struck++;}
  t.salvo=null;
 }
 for(const r of t.raiders){
  if(r.life<=0)continue;
  const guard=pads.some((p,i)=>t.build[i]===2&&dist(p,r)<125);
  if(guard)r.armour=false;
  r.pin=max(0,r.pin-dt);r.blink=max(0,r.blink-dt);
  const step=r.pin?0:dt*r.speed*(guard?.58:1);
  if(r.off>0){
   r.off=max(0,r.off-step);
   const u=1-r.off/r.extent,v=1-u,f=r.f;
   const arc=(i,j)=>v*v*f.from[i]+2*v*u*f.bend[i]+u*u*j;
   r.x=arc(0,r.pt.x);r.y=arc(1,r.pt.y);r.front=f.from[0]>r.pt.x?-1:1;
  }else{
   r.front=r.u>pos?-1:1;r.u+=step*r.front*(r.front>0?1.5:1);
   const xy=at(r.u/len);r.x=xy.x;r.y=xy.y+(r.k%2?11:-7);
  }
  r.gap=r.off+abs(r.u-pos);
  if(t.charge>0&&!r.charged&&r.gap<168){
   r.life-=5;r.pin=1.4;r.armour=false;r.charged=true;r.blink=.2;t.combat=1;continue;
  }
  if(r.off<=0&&r.gap<36){
   if(!t.ward){t.hp-=r.boss?2:1;t.lost++;t.hit=.34;}else t.bounced++;
   r.life=0;r.contact=true;play(t.ward?'steel':'hit');
  }
 }
 pads.forEach((p,i)=>{
  if(!t.build[i]||(t.reload[i]-=dt)>0)return;
  const guard=t.build[i]===2;
  const r=t.raiders.filter(j=>j.life>0&&dist(p,j)<=(guard?125:t.perk===0?204:170)).sort((a,b)=>a.gap-b.gap)[0];
  if(!r)return;
  t.reload[i]=guard?1.88:1.04;r.life-=guard&&r.max>3?2:1;r.blink=.13;
  t.fx.push({from:[p[0],p[1]-(guard?43:84)],to:[r.x,r.y-22],age:0,life:.24});
 });
 for(const r of t.raiders)if(r.life<=0){
  if(!r.contact)t.saved++;
  t.fx.push({burst:true,x:r.x,y:r.y-24,age:0,life:.43});
 }
 t.raiders=t.raiders.filter(r=>r.life>0);
 if(!t.raiders.length)t.aim=false;
 t.fx=t.fx.filter(f=>(f.age+=dt)<f.life);
}
W.escort={pads,flank,start,orders,advance,raids};
})(typeof window==='object'?window.WARFARE:module.exports);
