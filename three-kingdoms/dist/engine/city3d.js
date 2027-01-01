// Cities that stand in the same world as the campaign map. One set of walls,
// roads and roofs is seen from the sky and from the foot of the gate, so the
// camera can come down without ever changing pictures. map3d.js owns the
// camera and the clock; this file owns what it finds on the ground.
// Colors, roofs and planting per city are gathered in LOOKS for the art side.
(function(W){
'use strict';
const {min,max,abs,sin,cos,PI,hypot,round,floor,sqrt,atan2}=Math;
const A=W.kitArt,{rand,paint}=A,R=46,LAND=3.4;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t,ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const SUN=[-.62,.58,.53];                                   // one sun for every surface: a low light from the west

/* ---- the art table ---- */
const LOOKS={
  xiangyang:{
    // Roof, ridge, timber, stone and gate figures follow Astra's city-art/plans.js.
    name:'襄陽',roofs:['#4a6a71','#63706c','#8a8a72','#5f7779','#748073'],ridge:'#8fa9a0',hallRoof:'#426673',thatch:'#a89a76',gilt:'#dca458',
    wall:'#b9b7a2',wallTop:'#dee0c7',stone:'#c3c6b6',post:'#a04027',trim:'#69372a',
    gate:{tiers:2,slope:.182,lift:.105,depth:.62},
    bay:{post:'#8d3b28',wall:'#efe3c6',beam:'#69372a',frame:'#4f2c22',glow:'#e9b565'},
    base:'#b4c3a1',fields:['#8db39a','#a2c09c','#b5c79b','#92b7aa','#bfc697','#9bbda9','#a9b98a'],wet:.55,bund:'#5f7358',
    floor:'#d8cca6',street:'#e6d8b2',road:'#d8cba8',water:'#7cb0ab',deep:'#4f8a8c',rock:'#7d9488',rockLit:'#dfe3cf',
    light:[1.08,1.05,.96],shade:[.7,.75,.77],haze:'#d5ddcf',sky:['#8fb0b4','#c6d5cc','#e9e6d2'],hills:'#7f9b98',mist:1,
    trees:{leaf:['#62805a','#71905f','#527558'],willow:['#8fae62','#7fa35c'],pine:['#3f6652','#4b7159'],bamboo:['#7ea35a','#6b9455']}
  },
  luoyang:{
    name:'洛陽',roofs:['#635c5c','#57565f','#8d6252','#5a6376','#7c6b5c'],ridge:'#8f8468',hallRoof:'#4a4c62',gold:'#c9a860',thatch:'#b59c6c',gilt:'#ecb55b',
    wall:'#d2b07e',wallTop:'#efd7a3',stone:'#efe2c6',post:'#bd3922',trim:'#8d2d1f',
    gate:{tiers:3,slope:.141,lift:.063,depth:.47},
    bay:{post:'#bd3922',wall:'#fbe6c0',beam:'#8d2d1f',frame:'#6d241a',glow:'#efba5f'},
    base:'#cfc698',fields:['#dabf7a','#cfb06b','#c2bb82','#dccb93','#b3b57b','#c8a766','#d3c48b'],wet:0,bund:'#8d7c50',
    floor:'#dfc795',street:'#ecd3a0',road:'#e6c98f',water:'#8fb7b4',deep:'#5b8d93',rock:'#a39a78',rockLit:'#e9dfbe',
    light:[1.1,1.03,.92],shade:[.8,.72,.72],haze:'#ecdfc0',sky:['#8fadc0','#d9d3c0','#f9e6bd'],hills:'#a5a694',mist:.35,
    trees:{leaf:['#7c8a52','#8d9656','#6c7c4c'],willow:['#9ba35a','#8a9654'],pine:['#4a6b4b','#56764f'],plum:['#dba7a2','#e6bdb2']}
  }
};

/* ---- small geometry helpers ---- */
function noise(seed){
  const r=rand(seed),v=Float32Array.from({length:4096},()=>r()*2-1);
  const at=(i,j)=>v[((i&63)<<6)|(j&63)];
  const one=(x,y)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,s=f*f*(3-2*f),t=g*g*(3-2*g);return mix(mix(at(i,j),at(i+1,j),s),mix(at(i,j+1),at(i+1,j+1),s),t)};
  return (x,y,oct=4)=>{let a=0,k=.5;for(let i=0;i<oct;i++){a+=k*one(x,y);x=x*2.03+7.1;y=y*2.03+3.7;k*=.5}return a};
}
function inside(x,z,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function toLine(x,z,line){let best=1e9;for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));best=min(best,hypot(x-a[0]-t*dx,z-a[1]-t*dz))}return best}
function bend(pts,n=8){const out=[];for(let j=1;j<pts.length;j++){const a=pts[j-2]||pts[j-1],b=pts[j-1],d=pts[j],e=pts[j+1]||d;for(let m=0;m<n;m++){const t=m/n,u=t*t;out.push([0,1].map(i=>b[i]+.5*((d[i]-a[i])*t+(2*a[i]-5*b[i]+4*d[i]-e[i])*u+(3*b[i]-a[i]-3*d[i]+e[i])*u*t)))}}out.push(pts.at(-1));return out}

/* ---- one city ---- */
class Site{
  constructor(id,p,map){
    this.id=id;this.p=p;this.map=map;this.look=LOOKS[id];this.kit=new W.Kit();this.r=rand([...id].reduce((n,c)=>n*31+c.charCodeAt(0),7));this.noise=noise(id.length*97+id.charCodeAt(0));
    this.trees=[];this.paths=[];this.flags=[];this.boats=[];this.smokes=[];this.guards=[];this.idle=[];this.court=[];this.glows=[];this.hang=[];this.held=[];this.streets=[];this.roads=[];this.waters=[];this.ponds=[];this.floors=[];this.hills=[];this.gates=[];this.anchors={};this.decks=[];this.ready=false;
    for(const line of W.riverLines(map.scn)){const near=line.map(([x,y])=>[x-p.x,y-p.y]);if(near.some(([x,z])=>hypot(x,z)<R+12))this.waters.push({line:near,w:9*(line.wide||1),river:true})}
  }
  clear(){this.trees=this.trees.filter(t=>![...this.roads,...this.streets].some(q=>toLine(t.x,t.z,q.line)<q.w/2+.22)&&(t.z<0||!this.waters.some(q=>toLine(t.x,t.z,q.line)<q.w/2)))}
  hold(x,z,w,d){this.held.push([x-w/2,z-d/2,x+w/2,z+d/2])}
  free(x,z,w,d){const a=x-w/2,b=z-d/2,c=x+w/2,e=z+d/2;return !this.held.some(h=>a<h[2]&&c>h[0]&&b<h[3]&&e>h[1])}
  wet(x,z,gap=0){return this.waters.some(q=>toLine(x,z,q.line)<q.w/2+gap)||this.ponds.some(q=>hypot((x-q.x)/q.rx,(z-q.z)/q.rz)<1+gap/min(q.rx,q.rz))}
  rise(x,z){
    let y=0;for(const q of this.hills){const u=(x-q.x)/(q.r*(q.sx||1)),v=(z-q.z)/(q.r*(q.sz||1)),d=u*u+v*v;if(d<1){const n=this.noise(x*.17+q.x,z*.17+q.z,4),ridge=1-abs(this.noise(x*.11+9+q.x,z*.11+q.z,3))*2.1;y=max(y,q.h*(1-d)**1.35*(.62+.42*ridge+.34*n))}}
    return max(0,y);
  }
  // Ground of the shared world under this spot, hills of the city included.
  y(x,z){const q=hypot(x,z);return this.rise(x,z)*(1-ease((q-36)/9))+(q>24?max(0,this.map.at(this.p.x+x,this.p.y+z)-LAND):0)}
  tree(kind,x,z,s=1){this.trees.push({kind,x,z,s:s*(1.05+this.r()*.5),t:this.r()*6.3,c:this.r()})}

  /* -- fortifications -- */
  circuit(poly,gates,{h,t,towers=2.6,lean=.12,mat='brick',teeth=true}={}){
    const k=this.kit,{wall:col,wallTop:top}=this.look;
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],l=hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;
      // Leave the width of each gate block out of the run of wall.
      const cuts=gates.filter(g=>toLine(g.x,g.z,[a,b])<.3).map(g=>[(g.x-a[0])*ux+(g.z-a[1])*uz,g.w/2]).sort((p,q)=>p[0]-q[0]);
      let from=0;for(const [m,half] of [...cuts,[l,0]]){const to=m-half+(half?.12:0);if(to-from>.2)k.rampart(a[0]+ux*from,a[1]+uz*from,a[0]+ux*to,a[1]+uz*to,{h,t,col,top,lean,mat,teeth});from=m+half-.12}
      const n=max(1,round(l/towers));
      for(let j=1;j<n;j++){const m=l*j/n;if(cuts.some(([c,half])=>abs(m-c)<half+.7))continue;
        k.put(a[0]+ux*m+uz*t*.42,0,a[1]+uz*m-ux*t*.42,-atan2(uz,ux),()=>{k.box(0,0,0,.86,h*1.04,.66,{mat,topMat:'plain',col,top,lean:.07,low:.72});if(teeth)k.merlons(-.34,-.24,.34,-.24,h*1.04,{col});k.cast(0,0,.86,.66,h)})}
    }
  }
  tower(x,z,turn,{w=1.5,h=1.1,storeys=2,roof=this.look.hallRoof,s=1,flag=true}={}){
    const k=this.kit,L=this.look;
    k.put(x,0,z,turn,()=>{
      k.box(0,0,0,w,h,w,{mat:'brick',topMat:'plain',col:L.wall,top:L.wallTop,lean:.09,low:.7});k.merlons(-w/2+.12,w/2-.12,w/2-.12,w/2-.12,h,{col:L.wall});k.merlons(-w/2+.12,-w/2+.12,w/2-.12,-w/2+.12,h,{col:L.wall});
      let y=h,q=w*.66;
      for(let i=0;i<storeys;i++){const last=i===storeys-1;k.box(0,y,0,q,.42*s,q,{mat:'bay',topMat:null,nx:2,nz:2});y+=.42*s;k.roof(0,y,0,q+.44,q+.44,(last?.5:.24)*s,{col:roof,ridge:L.gold&&last?L.gold:L.ridge,fine:4,skirt:last?0:.42,lift:.07,trim:L.trim});y+=last?0:.13*s;q*=.8}
      k.cast(0,0,w,w,y+.2);
      if(flag){const p=k.to([0,y+.5*s,0]);this.flags.push({x:p[0],y:p[1]-.05,z:p[2],h:.5,w:.36})}
    });
  }
  gate(x,z,turn,{w=3,d=1.5,h=1.25,ways=[[0,.72,.82]],levels=2,hw=w*.7,hd=.8,name,main,roof=this.look.hallRoof,rise=.55,flags=true,mat='brick'}={}){
    const k=this.kit,L=this.look;
    k.put(x,0,z,turn,()=>{
      k.arch(w,h,d,{col:L.wall,top:L.wallTop,ways,mat});
      for(const g of [-1,1])k.merlons(-w/2+.14,g*(d/2-.13),w/2-.14,g*(d/2-.13),h,{col:L.wall});
      // Storeys step in by the same share, each with its balcony and its own swept roof.
      const G=L.gate,grand=main||levels>1,n=main?G.tiers:levels;let y=h,W0=main?w*1.1:hw+.62,D0=main?W0*G.depth:hd+.72;
      k.bar([[-w/2+.06,h,d/2-.05],[w/2-.06,h,d/2-.05]],.07,.06,{col:L.wallTop});
      for(let i=0;i<n;i++){
        const last=i===n-1,hh=(main?min(.72,w*1.1*.24):.5)*(1-i*.083),bw=W0*.77,bd=D0*.72,up=W0*G.slope,m=max(3,round(bw/.4));
        if(grand){k.box(0,y-.03,0,W0*.9,.05,D0*.93,{col:L.trim,top:L.gilt});for(const g of [-1,1])k.put(0,0,0,g>0?0:PI,()=>k.rail(W0*.88,y+.02,D0*.455,{col:L.post,top:L.gilt}))}
        k.box(0,y,0,bw,hh,bd,{mat:'bay',topMat:null,nx:m,nz:max(2,round(bd/.45)),low:.78});
        for(const g of [-1,1])for(let j=0;j<=m;j++)k.cyl(-bw/2+bw*j/m,y,g*(bd/2+.07),.03,.027,hh,6,{col:L.post,cap:false});
        k.box(0,y+hh*.8,0,bw*1.12,hh*.16,bd*1.16,{col:L.post,top:L.trim});
        if(main)k.close(()=>{for(const g of [-1,1])for(let j=0;j<=m;j++)k.put(0,0,0,g>0?0:PI,()=>k.bracket(-bw/2+bw*j/m,y+hh-.1,bd/2+.1,.92,L.post,L.gilt))});
        if(main&&i===min(1,n-1))k.board(L.name,0,y+hh*.2,bd/2+.14,min(.86,bw*.3),hh*.5);
        if(main)for(const g of [-1,1])k.lantern(g*bw*.56,y+hh*.86,bd/2+.2,.075);
        y+=hh;k.roof(0,y,0,W0,D0,up,{kind:'hip',col:roof,ridge:L.gold||L.ridge,fine:main?7:5,skirt:last?0:.24,lift:W0*G.lift*.62,trim:L.trim});
        y+=last?up:up*.62;W0*=.78;D0*=.8;
      }
      y-=rise;k.cast(0,0,w,d,h);k.cast(0,0,(main?w:hw),(main?D0*1.3:hd+.3),y+rise*.7);
      if(flags)for(const g of [-1,1]){const p=k.to(main?[g*(w/2-.3),0,d/2+.42]:[g*(w/2-.2),h,d/2-.16]);this.flags.push({x:p[0],y:p[1],z:p[2],h:main?1.45:.95,w:main?.56:.46})}
      if(main){const a=k.to([0,y+rise+.12,0]);this.anchors.gateRoads=[a[0],h*.98,a[2]+d/2];this.anchors.gateTop=[a[0],y+rise+.35,a[2]];}
    });
    this.gates.push({x,z,turn,w,main:!!main,name});
  }
  fence(x0,z0,x1,z1,{h=.3,col='#e9dfc8',cap=this.look.roofs[1],gap}={}){
    const k=this.kit,run=(a,b,c,d)=>{k.bar([[a,0,b],[c,0,d]],.07,h,{col});k.bar([[a,h,b],[c,h,d]],.15,.045,{col:cap});k.put((a+c)/2,0,(b+d)/2,-atan2(d-b,c-a),()=>k.cast(0,0,hypot(c-a,d-b),.08,h))};
    if(!gap)return run(x0,z0,x1,z1);
    const l=hypot(x1-x0,z1-z0),u=(.5-gap/2/l),v=.5+gap/2/l;run(x0,z0,mix(x0,x1,u),mix(z0,z1,u));run(mix(x0,x1,v),mix(z0,z1,v),x1,z1);
  }
  // A walled house with a yard, the grain of the whole city.
  lot(x,z,w,d,turn,mirror){
    const k=this.kit,r=this.r,L=this.look,roof=L.roofs[floor(r()*L.roofs.length)],poor=r()<(this.id==='xiangyang'?.2:.06),pick=poor?{roof:L.thatch,mat:'thatch'}:{roof};
    k.put(x,0,z,turn,()=>{
      const m=mirror?-1:1;k.house(0,-d*.24,w*.84,d*.36,0,{...pick,h:.32+r()*.1});
      if(r()>.25)k.house(m*w*.31,d*.17,d*.42,w*.24,PI/2,{roof:L.roofs[floor(r()*L.roofs.length)],h:.27});
      if(r()>.6)k.house(-m*w*.31,d*.17,d*.4,w*.22,PI/2,{roof:L.roofs[floor(r()*L.roofs.length)],h:.26});
      if(r()>.35){const p=k.to([-m*w*.22,0,d*.2]);this.tree(r()>.5?'leaf':Object.keys(L.trees).at(-1)==='plum'&&r()>.5?'plum':'leaf',p[0],p[2],.5)}
    });
    if(r()>.45)k.put(x,0,z,turn,()=>k.close(()=>k.light(()=>{const q=(mirror?1:-1)*w*(.1+.2*r());jar(k,q,d*.34,.8+.5*r());if(r()>.4)jar(k,q+.1,d*.31,.7);if(r()>.5)for(let i=0;i<5;i++)k.box(-q,.03*floor(i/2),d*.33+(i%2)*.05,.2,.028,.04,{col:i%2?'#8b6544':'#75543a'})})));
    if(r()<.1)this.smokes.push([x,.62,z]);
  }
  // Fill what is left between the streets, tightest spots last.
  pack(x0,z0,x1,z1,w,d,ok,small){
    for(let z=z0;z<z1;z+=.31)for(let x=x0;x<x1;x+=.29){
      if(!s_free(this,x,z,w,d)||[[-1,-1],[1,-1],[1,1],[-1,1]].some(([a,b])=>!ok(x+a*w/2,z+b*d/2)))continue;
      this.hold(x,z,w+.04,d+.06);const t=(this.r()-.5)*.12;
      if(small)this.kit.house(x,z,w*.88,d*.66,t,{roof:this.look.roofs[floor(this.r()*this.look.roofs.length)],h:.29+.06*this.r()});else this.lot(x,z,w,d,t,this.r()>.5);
    }
  }
  ward(x0,z0,x1,z1,w=1.36,d=1.28){const n=max(1,round((x1-x0)/w)),m=max(1,round((z1-z0)/d)),a=(x1-x0)/n,b=(z1-z0)/m;for(let j=0;j<m;j++)for(let i=0;i<n;i++)for(const g of [1,-1]){const x=g*(x0+(i+.5)*a),z=z0+(j+.5)*b;if(this.free(x,z,a*.9,b*.86))this.lot(x,z,a*1.02,b*1.02,0,g<0)}}
  ship(x,z,turn,big=false){this.boats.push({x,z,t:turn,big,p:this.r()*6})}
  people(line,n,{wide=.3,speed=.16,kind='folk'}={}){let l=0;const at=[0];for(let i=1;i<line.length;i++)at.push(l+=hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));for(let i=0;i<n;i++)this.paths.push({line,at,l,u:this.r()*l,o:(this.r()-.5)*wide*2,v:speed*(.7+.6*this.r())*(this.r()>.5?1:-1),c:this.r(),kind})}
  // People who have stopped: a few talking in a ring, or one minding a stall.
  chat(x,z,n=3,q=.13){const a=this.r()*6;for(let i=0;i<n;i++){const e=a+i/n*2*PI+(this.r()-.5)*.5;this.idle.push({x:x+q*sin(e),z:z+q*cos(e),t:e+PI,c:this.r()})}}
  wait(x,z,t){this.idle.push({x,z,t,c:this.r()})}
  wood(kind,x,z,rx,rz,n,s=1){for(let i=0;i<n;i++){const a=this.r()*2*PI,q=sqrt(this.r()),u=x+cos(a)*q*rx,v=z+sin(a)*q*rz;if(!this.wet(u,v,.3)&&!this.near(u,v))this.tree(kind,u,v,s)}}
  near(x,z){return this.wall&&inside(x,z,this.wall)||this.roads.some(q=>toLine(x,z,q.line)<q.w*.9+.2)||!this.free(x,z,.3,.3)}
}

// What stops a walker, sorted into squares one unit wide.
function footing(s){
    for(const q of s.trees)if(hypot(q.x,q.z)<30)s.kit.hard.push([q.x,q.z,.045*q.s,.045*q.s,1,0,-1,1]);
    s.hard=s.kit.hard;s.cells=new Map();s.hard.forEach((h,i)=>{const r=hypot(h[2],h[3])+.08;for(let x=floor(h[0]-r);x<=h[0]+r;x++)for(let z=floor(h[1]-r);z<=h[1]+r;z++){const k=x*1000+z;if(!s.cells.has(k))s.cells.set(k,[]);s.cells.get(k).push(i)}});
}
W.footing=footing;
const s_free=(s,x,z,w,d)=>s.free(x,z,w,d);
/* ---- Xiangyang: a river fortress that bends with the Han ---- */
function xiangyang(s){
  const k=s.kit,r=s.r,L=s.look;
  const wall=s.wall=[[-9,-9.5],[-2,-11],[5,-9.8],[10.2,-4.5],[12,3],[9.5,8.6],[6,9.5],[-6,9.5],[-10,6.5],[-11,-1]];
  s.size=12;s.hills.push({x:-29,z:3,r:12.5,h:7.6,sz:1.15},{x:-24,z:19,r:10,h:5},{x:-37,z:-13,r:10,h:5.4},{x:-38,z:22,r:11,h:6.5},{x:18,z:34,r:10,h:4.4,sx:1.3});
  s.waters.push({line:bend([[-19,-16.5],[-14.8,-12],[-14.4,-2],[-13.6,8],[-7.5,12.9],[0,13.1],[8,12.8],[13,10.8],[20,7.5]]),w:2.5});
  const side=(a,b,u)=>({x:mix(a[0],b[0],u),z:mix(a[1],b[1],u),t:-atan2(b[1]-a[1],b[0]-a[0])+PI});
  const W1=side(wall[8],wall[9],.5),E1=side(wall[3],wall[4],.5),N1=side(wall[1],wall[2],.5);
  const gates=[{x:0,z:9.5,w:3.3},{x:W1.x,z:W1.z,w:2.3},{x:E1.x,z:E1.z,w:2.3},{x:N1.x,z:N1.z,w:2.3}];
  s.circuit(wall,gates,{h:1.15,t:.95});
  s.gate(0,9.5,0,{w:3.3,main:true,name:'south'});s.gate(W1.x,W1.z,W1.t,{w:2.3,levels:1,name:'west'});s.gate(E1.x,E1.z,E1.t,{w:2.3,levels:1,name:'east'});s.gate(N1.x,N1.z,N1.t,{w:2.3,levels:1,name:'north'});
  wall.forEach(([x,z],i)=>{if(i===6||i===7)return;const river=i===2||i===4;s.tower(x,z,river?.5:.1*i,river?{w:2,h:1.25,storeys:3,s:1.15}:{w:1.5,h:1.2,storeys:1,flag:i%2===0})});
  s.floors.push({poly:wall,col:L.floor});
  const main=[[0,15.5],[0,9.5],[0,3],[-.7,-1.6]],east=[[0,2.6],[6,1.2],[E1.x,E1.z],[15.6,-.9]],west=[[0,2.6],[-5.5,2.2],[W1.x,W1.z],[-16.5,2.6]],north=[[4,1.7],[3.8,-5],[N1.x,N1.z],[1.6,-13.9]];
  s.streets.push({line:main,w:1.15},{line:east,w:.85},{line:west,w:.85},{line:north,w:.75});
  s.roads.push({line:[[0,15],[-.4,24],[-4,34],[-5.5,46]],w:1.15},{line:[[1.6,-20.3],[2.4,-30],[5,-46]],w:1.05},{line:[[-16,2.6],[-18,10],[-16,18],[-7,27],[-2.5,31]],w:.7});
  for(const q of s.streets)for(let i=1;i<q.line.length;i++)for(let j=0;j<=8;j++){const u=j/8;s.hold(mix(q.line[i-1][0],q.line[i][0],u),mix(q.line[i-1][1],q.line[i][1],u),q.w+.15,q.w+.15)}
  // The governor's hall, where Liu Biao once held court.
  const H=[-.7,-5.4];s.hold(H[0],H[1]+.1,7.3,7);
  k.hall(H[0],H[1]-.6,4,1.9,0,{open:'room',bays:7,name:'荊州',room:(k,q)=>throne(s,k,q,false),roof:L.hallRoof,ridge:L.ridge,stone:L.stone,post:L.post,levels:2,h:.72,rise:1,base:.3,steps:1});
  k.hall(H[0],H[1]-3,3.2,1.2,0,{roof:L.roofs[1],ridge:L.ridge,stone:L.stone,post:L.post,h:.52,rise:.7,base:.18});
  for(const g of [-1,1])k.hall(H[0]+g*2.75,H[1]+.5,2.5,.95,-g*PI/2,{roof:L.roofs[2],ridge:L.ridge,stone:L.stone,post:L.post,h:.45,rise:.55,base:.12,fine:4});
  for(const [a,b,c,d] of [[-3.6,3.5,-3.6,-3.3],[3.6,-3.3,3.6,3.5],[-3.6,-3.3,3.6,-3.3]])s.fence(H[0]+a,H[1]+b,H[0]+c,H[1]+d,{h:.42});
  s.fence(H[0]-3.6,H[1]+3.5,H[0]+3.6,H[1]+3.5,{h:.42,gap:1.3});k.hall(H[0],H[1]+3.5,1.5,.6,0,{open:'through',roof:L.roofs[0],ridge:L.ridge,post:L.post,h:.5,rise:.42,base:.06,over:.24,fine:4});
  s.floors.push({poly:[[H[0]-3.5,H[1]-3.2],[H[0]+3.5,H[1]-3.2],[H[0]+3.5,H[1]+3.4],[H[0]-3.5,H[1]+3.4]],col:L.street});s.anchors.cityHall=[H[0],2.9,H[1]];
  for(const g of [-1,1]){s.tree('pine',H[0]+g*1.5,H[1]+2.2,.8);s.flags.push({x:H[0]+g*1.05,y:0,z:H[1]+3.9,h:1.1,w:.38})}
  // Barracks and a drill yard by the south-east wall.
  s.hold(6.3,5.3,6.4,4.6);for(let i=0;i<4;i++)k.house(4.1+i*1.45,3.9,1.9,.62,PI/2,{roof:L.roofs[i%5],h:.36});
  for(let i=0;i<3;i++)k.house(4.6+i*1.7,7.1,1.3,.6,0,{roof:L.roofs[(i+2)%5],h:.34});s.floors.push({poly:[[3.4,5.1],[9,5.1],[9,6.5],[3.4,6.5]],col:'#d9c9a2'});
  for(let i=0;i<14;i++)s.guards.push({x:4.3+(i%7)*.5,z:5.55+floor(i/7)*.45,t:PI,yard:true});
  // Round granaries.
  s.hold(-6.6,-5.8,4,4.4);for(let i=0;i<6;i++){const x=-7.7+(i%3)*1.15,z=-7+floor(i/3)*1.5;k.cyl(x,0,z,.42,.4,.55,12,{mat:'earth',col:'#d2c29a'});k.cyl(x,.52,z,.58,.02,.5,12,{mat:'thatch',col:L.thatch,cap:false});k.cast(x,z,.9,.9,.8)}
  // Market.
  s.hold(-5,5.4,4.6,2.7);['#8aa39c','#b58a5f','#7c9190','#a7a178','#94695a'].forEach((c,i)=>{for(const j of [0,1]){const x=-6.7+i*.85,z=4.9+j*1.1;for(const a of [-1,1])for(const b of [-1,1])k.cyl(x+a*.27,0,z+b*.2,.018,.018,.3,4,{col:'#5b4636',cap:false});k.roof(x,.3,z,.68,.56,.12,{kind:'gable',mat:'plain',col:j?c:['#8aa39c','#a7a178'][i%2],fine:1,lift:0});k.box(x,0,z,.5,.14,.26,{col:'#8f7558'});k.cast(x,z,.6,.5,.3)}});
  for(let i=0;i<5;i++)for(const j of [0,1])k.put(-6.7+i*.85,0,4.9+j*1.1,0,()=>k.close(()=>k.light(()=>wares(k,i+j*3,.14,.42,.2))));
  [[.46,8.3],[-.46,7.5],[.46,6.3],[-.46,5.6],[.48,4.4],[2.3,2.72],[-2.1,2.78],[3.6,2.3]].forEach(([x,z],i)=>stall(s,x,z,z<3&&i>4?PI:x>0?-PI/2:PI/2,i));
  for(let i=0;i<9;i++)for(const g of [-1,1])shopSign(s,g*.66,8.55-i*.72-(g>0?.34:0),g,i+(g>0?3:0));for(let i=0;i<6;i++)shopSign(s,1.6+i*.72,2.42-i*.17,0,i+2);
  well(s,-1.1,1.7);for(const [x,z] of [[.72,7.2],[-.7,6.5],[.7,5.3],[-.72,4.6],[-.95,15.5],[-1.2,8.7]])clutter(s,x,z);
  // Everyone else, packed in lots that follow the walls.
  s.pack(-10.6,-10.6,11.8,9.2,1.36,1.24,(a,b)=>inside(a,b,wall)&&toLine(a,b,[...wall,wall[0]])>.72);s.pack(-10.6,-10.6,11.8,9.2,1.02,.8,(a,b)=>inside(a,b,wall)&&toLine(a,b,[...wall,wall[0]])>.66,true);
  // The bridge and the road camp.
  bridge(s,0,11.5,0,14.8,1.05);
  // Fancheng keeps the other bank.
  const fort=[[-5,-27.8],[7,-28.4],[8.6,-22.6],[-3.8,-21.4]];s.held.push([-5.4,-29,9,-21]);s.circuit(fort,[{x:1.9,z:-21.96,w:2.2}],{h:.9,t:.75,towers:3});s.gate(1.9,-21.96,-.096,{w:2.2,h:1.05,levels:1,name:'fancheng',hd:.66,rise:.45});
  fort.forEach(([x,z],i)=>s.tower(x,z,.2*i,{w:1.2,h:1,storeys:1,flag:i<2}));s.floors.push({poly:fort,col:L.floor});
  for(let z=-26.9;z<-23;z+=1.5)for(let x=-3.4;x<7;x+=1.6)if(abs(x-1.9)>.9)s.lot(x+(r()-.5)*.2,z,1.3,1.15,(r()-.5)*.1,r()>.5);
  k.hall(1.9,-26.2,2.2,1,0,{roof:L.hallRoof,ridge:L.ridge,stone:L.stone,post:L.post,h:.5,rise:.6,base:.16,fine:4});
  // A bridge of boats across the Han.
  pontoon(s,1.55,-13.6,1.75,-20.2);
  // Riverfront: jetties, a stockade in the water, lookouts and the fleet.
  const bank=[[14.2,-9.6],[16.3,-5],[17.2,-.8],[17.5,3.2]];
  k.bar(bank.map(([x,z])=>[x-.3,0,z]),.5,.16,{mat:'brick',col:L.stone});
  for(const [x,z,l] of [[16.4,-5.6,2.3],[17.1,-1,2.7],[17.3,3,2.2]]){k.put(x+l/2-.3,.1,z,0,()=>{k.box(0,0,0,l,.07,.42,{mat:'plain',col:'#a58a66'});for(let i=0;i<5;i++)for(const g of [-1,1])k.cyl(-l/2+.2+i*(l-.4)/4,-.3,g*.18,.03,.03,.48,5,{col:'#5d4733'})});}
  for(let i=0;i<22;i++){const u=i/21,x=mix(20.4,20.9,sin(u*PI)),z=mix(-7.5,5.2,u);k.cyl(x,-.3,z,.045,.02,.85,5,{col:'#70573e'})}
  for(const [x,z] of [[15,-7.8],[16.5,2.9],[16.4,6.2]])lookout(s,x,z);
  s.ship(18.9,-4.1,.15,true);s.ship(18.4,2.1,-.1);s.ship(19.2,2.6,.05);s.ship(19.1,4.4,.2);s.ship(18.4,-6.7,.3);s.ship(-6,-16.9,1.6);s.ship(11,-14.2,1.9);s.anchors.navy=[18.2,1.5,-1];
  for(const [x,z,t] of [[13.7,-4.5,.1],[14.7,4.1,0],[14.8,6,0],[12.9,-6.9,.4]])k.house(x,z,1.5,.62,t+PI/2,{roof:L.roofs[1],h:.36});
  for(const [x,z] of [[-2.7,16.2],[-4.3,15.9],[-3.4,17.9],[-5.4,17.6],[-7.6,16.4],[8.2,15.6],[9.9,16.3],[8.8,17.7]])k.house(x,z,1.1,.6,(r()-.5)*.5,{roof:r()>.5?L.thatch:L.roofs[2],mat:'thatch',h:.3});
  // Zhuge Liang's cottage at Longzhong, in the hills to the west.
  const c=[-20.6,-2.2],y=s.rise(...c);k.put(c[0],y,c[1],.5,()=>{k.house(0,0,1.3,.7,0,{roof:L.thatch,mat:'thatch',h:.34});k.house(-1.05,.5,.8,.55,1.2,{roof:L.thatch,mat:'thatch',h:.28})});s.wood('bamboo',-21.3,-3.4,2.6,1.7,46,.8);s.wood('bamboo',-19.6,-.2,2,1.2,26,.72);
  const t=[-24.2,16.4];k.put(t[0],s.rise(...t)-.05,t[1],0,()=>{k.box(0,0,0,.9,.1,.9,{col:L.stone});for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.3,.1,b*.3,.035,.035,.5,5,{col:L.post});k.roof(0,.6,0,1.1,1.1,.5,{col:L.roofs[0],ridge:L.ridge,lift:.12})});
  s.wood('bamboo',-15.8,8.5,1.1,5,40,.75);s.wood('bamboo',-12.5,15.8,4.5,1.5,44,.75);
  for(let i=0;i<30;i++){const u=i/29;s.tree('willow',mix(-12.6,-5.5,u)+(r()-.5),14.7+(r()-.5)*.5-4*max(0,.5-u)*.6,.72)}
  for(let i=0;i<12;i++)for(const g of [-1,1])s.tree('willow',mix(3.4,12,i/11),14.5+(g>0?.2:-.1)+r()*.3,.7);
  for(let i=0;i<20;i++){s.tree('willow',mix(-26,-3,i/19),-13.1-3*ease(i/8)*.2+r()*.7-(i<5?2:0),.75);s.tree('willow',mix(22.9,31,i/19)+r(),mix(-6,12,i/19),.75)}
  hillTrees(s,'pine',420,'leaf');
  s.people(main,26,{wide:.38});s.people([...main.slice(0,1),[0,24],[-3.6,33]],14,{wide:.3});s.people(east,20,{wide:.28});s.people(west,14,{wide:.28});s.people(north,10,{wide:.24});s.people([[1.55,-13.8],[1.75,-20.2],[1.9,-22]],7,{wide:.12});s.people([[-6.9,5.45],[-3,5.45]],16,{wide:.22,speed:.05});s.people([[16.9,-5.6],[16.2,-1],[16.8,3]],10,{wide:.2,speed:.1});
  s.people([[0,24],...main],3,{wide:.22,speed:.34,kind:'rider'});s.people([[-4,34],[-.4,24],...main.slice(0,3)],4,{wide:.24,speed:.11,kind:'cart'});s.people(east,2,{wide:.2,speed:.3,kind:'rider'});
  for(let i=0;i<5;i++)for(const j of [0,1]){s.wait(-6.7+i*.85,4.62+j*1.1,0);if(r()>.3)s.wait(-6.85+i*.85+r()*.3,5.18+j*1.1,PI)}
  for(const [x,z,n] of [[.5,16.3,3],[-.62,16.9,2],[.42,7.9,3],[-.45,6.4,2],[.48,5.1,4],[-.42,4,3],[.9,2,3],[-1.5,2.1,2],[-.3,.2,3],[2.6,1.5,2]])s.chat(x,z,n);
  s.anchors.guardCity=[-2.9,2.1,9.5];s.anchors.cityWalk=[2.1,.75,15.3];
  camp(s,1.35,15.1);
  s.arrive={x:0,z:9.6,wide:1,start:[0,15.7]};
}

/* ---- Luoyang: an imperial capital on one axis ---- */
function luoyang(s){
  const k=s.kit,r=s.r,L=s.look,X=13,Z=18;
  const wall=s.wall=[[-X,-Z],[X,-Z],[X,Z],[-X,Z]];s.size=17;
  s.hills.push({x:-12,z:-29,r:9,h:2.7,sx:2.3,sz:.62},{x:17,z:-29.5,r:9,h:2.3,sx:2.2,sz:.6});
  const gates=[{x:0,z:Z,w:5.2},{x:-7.6,z:Z,w:2.5},{x:7.6,z:Z,w:2.5},{x:-5,z:-Z,w:2.5},{x:5,z:-Z,w:2.5},...[-5,7].flatMap(z=>[{x:-X,z,w:2.5},{x:X,z,w:2.5}])];
  s.circuit(wall,gates,{h:1.4,t:1.15,mat:'earth',lean:.16,towers:2.9});
  s.gate(0,Z,0,{w:5.2,d:1.9,h:1.55,ways:[[-1.5,.74,.84],[0,.95,1.06],[1.5,.74,.84]],levels:2,hw:3.9,hd:1,rise:.72,main:true,name:'south',mat:'earth'});
  for(const g of [-1,1]){que(s,g*4.1,Z+1.5,1);s.gate(g*7.6,Z,0,{w:2.5,levels:1,mat:'earth',h:1.5,name:g<0?'southwest':'southeast'});s.gate(g*5,-Z,PI,{w:2.5,levels:1,mat:'earth',h:1.5,name:g<0?'northwest':'northeast'});for(const z of [-5,7])s.gate(g*X,z,g*PI/2,{w:2.5,levels:1,mat:'earth',h:1.5,name:(g<0?'west':'east')+(z<0?'-upper':'-lower')})}
  for(const a of [-1,1])for(const b of [-1,1])s.tower(a*X,b*Z,0,{w:2.1,h:1.5,storeys:2,s:1.1});
  s.floors.push({poly:wall,col:L.floor});
  const main=[[0,23],[0,Z],[0,-1.4]],cross=z=>[[-X-4,z],[X+4,z]];
  s.streets.push({line:main,w:2.3,grand:true},{line:cross(7),w:1.05},{line:[[-X-4,-5],[-7.9,-5]],w:1},{line:[[7.9,-5],[X+4,-5]],w:1},{line:[[-7.6,Z],[-7.6,-16.5]],w:.9},{line:[[7.6,Z],[7.6,-16.5]],w:.9},{line:[[-X+1,-.6],[X-1,-.6]],w:1.1},{line:[[-12,13],[12,13]],w:.7});
  s.roads.push({line:[[0,22],[0,34],[2,46]],w:1.5},{line:[[-X-3,7],[-26,8],[-46,6]],w:1.1},{line:[[X+3,7],[28,9],[46,12]],w:1.1},{line:[[5,-Z-1],[6,-26],[2,-46]],w:.9});
  s.hold(0,8.6,3.7,21);for(const z of [7,-.6])s.hold(0,z,26,1.35);for(const g of [-1,1]){s.hold(g*7.6,0,1.15,36);s.hold(g*10.5,-5,6,1.3);s.hold(g*10,13,8.5,.95);s.hold(g*3.6,13,5.5,.95)}
  // The palace city.
  const px=7,pz=-16.6,pf=-1.8;s.hold(0,(pz+pf)/2,15,pf-pz+.5);const red={h:.72,col:'#b64a34',cap:L.roofs[0]};
  s.fence(-px,pf,-px,pz,red);s.fence(px,pz,px,pf,red);s.fence(-px,pz,px,pz,red);for(const g of [-1,1])s.fence(g*px,pf,g*2.5,pf,red);s.fence(-px,-5.2,-1.5,-5.2,red);s.fence(px,-5.2,1.5,-5.2,red);
  const royal={roof:L.hallRoof,ridge:L.gold,stone:L.stone,post:L.post};
  k.put(0,0,pf,0,()=>{k.arch(5,.95,1.2,{mat:'plain',col:'#b94d36',top:L.stone,ways:[[-1.3,.56,.66],[0,.72,.78],[1.3,.56,.66]],lean:.04})});
  k.put(0,.95,pf,0,()=>k.hall(0,0,4,.8,0,{...royal,base:.05,h:.52,rise:.66,levels:2,over:.34}));
  for(const g of [-1,1])que(s,g*3.5,pf+1.4,.94,'#b94d36');
  k.hall(0,-5.2,3,1,0,{...royal,open:'through',bays:5,base:.16,h:.6,rise:.66,steps:1});
  k.hall(0,-9.6,7,2.5,0,{...royal,open:'room',name:'嘉德殿',room:(k,q)=>throne(s,k,q,true),base:.27,terraces:3,h:.98,rise:1.35,levels:2,over:.62,steps:3,fine:6,kind:'hip',bays:11,upper:.5});s.anchors.cityHall=[0,4.9,-9.6];
  k.hall(0,-14.3,5,1.6,0,{...royal,base:.25,h:.7,rise:.95,terraces:1,over:.5,fine:6,kind:'court'});
  for(const g of [-1,1]){k.hall(g*5.3,-8.9,4.4,1.1,-g*PI/2,{...royal,base:.16,h:.55,rise:.66});k.hall(g*5.1,-13.7,2,1.1,0,{...royal,base:.14,h:.5,rise:.6});k.hall(g*4.6,-3.4,2.6,.8,0,{...royal,ridge:L.ridge,base:.1,h:.46,rise:.5,fine:4});for(const z of [-3.6,-7.3,-12])s.tree('pine',g*2.6,z,.72)}
  s.floors.push({poly:[[-px,pz],[px,pz],[px,pf],[-px,pf]],col:'#f0e4c6'});
  // Ancestral temple and altar of soil, one on each hand.
  for(const g of [-1,1]){s.hold(g*4.4,3.2,4.4,5.2);k.hall(g*4.4,2.5,2.9,1.3,0,{...royal,ridge:L.ridge,base:.3,h:.56,rise:.8,levels:g<0?2:1});for(const [a,b,c,d] of [[-2,2.5,-2,-2.4],[2,-2.4,2,2.5],[-2,-2.4,2,-2.4]])s.fence(g*4.4+a,3.2+b,g*4.4+c,3.2+d,{h:.4});s.fence(g*4.4-2,5.7,g*4.4+2,5.7,{h:.4,gap:.9});for(const q of [-1.3,1.3])s.tree('pine',g*4.4+q,4.8,.6)}
  // Offices along the bronze camel avenue.
  for(const g of [-1,1])for(const z of [9.3,11.2,14.4,16.2]){s.hold(g*3.5,z,3.1,1.75);k.hall(g*3.6,z,1.35,.9,-g*PI/2,{roof:L.roofs[1],ridge:L.ridge,stone:L.stone,post:L.post,h:.5,rise:.55,base:.12,fine:4});k.house(g*4.7,z,1.3,.55,PI/2,{roof:L.roofs[2]})}
  for(let z=.6;z<17;z+=.98)for(const g of [-1,1]){if(abs(z-7)<.8||abs(z-13)<.5)continue;s.tree('leaf',g*1.55,z,.62)}
  for(const g of [-1,1])camel(s,g*1.15,1.2,g);
  // Markets east and west, then the wards, mirrored across the axis.
  for(const g of [-1,1]){s.hold(g*10.3,3.2,3.8,3.2);['#b5503a','#d2a255','#8c9a83','#c98e5f'].forEach((c,i)=>{for(let j=0;j<3;j++){const x=g*(8.95+i*.9),z=2.2+j*1;for(const a of [-1,1])for(const b of [-1,1])k.cyl(x+a*.28,0,z+b*.2,.018,.018,.32,4,{col:'#6b4434',cap:false});k.roof(x,.32,z,.7,.58,.13,{kind:'gable',mat:'plain',col:(i+j)%2?c:'#e6d3ab',fine:1,lift:0});k.cast(x,z,.6,.5,.3)}})}
  for(const [a,b,c,d] of [[8.15,-16.9,12.3,-5.6],[8.15,-4.4,12.3,-1.2],[8.15,0,12.3,1.6],[8.15,4.85,12.3,6.45],[8.15,7.6,12.3,12.6],[8.15,13.45,12.3,16.95],[5.25,7.6,7.1,12.6],[5.25,13.45,7.1,16.95]])s.ward(a,b,c,d);
  for(const g of [-1,1])for(let i=0;i<4;i++)for(let j=0;j<3;j++)k.put(g*(8.95+i*.9),0,2.2+j,0,()=>k.close(()=>{k.box(0,0,0,.52,.13,.24,{col:'#8f6a48'});k.light(()=>wares(k,i+j*2,.13,.44,.2))}));
  [[1,16.4],[-1,15.2],[1,14.5],[-1,12.3],[1,11.6],[-1,10.4],[1,9.1],[-1,5.9],[1,5.1],[-1,3.4]].forEach(([x,z],i)=>stall(s,x,z,x>0?-PI/2:PI/2,i));
  for(const g of [-1,1]){for(let i=0;i<5;i++){shopSign(s,g*(2.6+i*.85),13.42,0,i+(g>0?3:0));shopSign(s,g*(2.9+i*.95),7.62,0,i+(g>0?5:1))}for(let i=0;i<8;i++)shopSign(s,g*7.08,16.4-i*1.15,g,i);well(s,g*6.4,13);well(s,g*8.9,-.55)}
  for(const [x,z] of [[1.28,15.6],[-1.28,13.8],[1.28,10.3],[-1.28,9.3],[1.28,4.3],[2.2,Z+1.1],[-2.3,Z+1],[6.9,12.2],[-6.9,9.2]])clutter(s,x,z);
  // White Horse Temple, west of the walls.
  const t=[-23.5,1.5];s.held.push([t[0]-3.2,t[1]-3.6,t[0]+3.2,t[1]+3.6]);k.put(t[0],0,t[1],0,()=>{k.hall(0,-1.7,2.6,1.2,0,{roof:L.hallRoof,ridge:L.ridge,stone:L.stone,post:L.post,h:.55,rise:.7,base:.18});
    let y=0,q=1.2;k.box(0,0,1.1,1.6,.24,1.6,{mat:'brick',topMat:'plain',col:L.stone});y=.24;for(let i=0;i<5;i++){k.box(0,y,1.1,q,.4,q,{mat:'bay',topMat:null,nx:3,nz:3});y+=.4;k.roof(0,y,1.1,q+.5,q+.5,i===4?.62:.24,{col:L.hallRoof,ridge:L.ridge,skirt:i===4?0:.46,lift:.07});y+=i===4?.62:.13;q*=.86}k.cyl(0,y-.04,1.1,.05,.01,.5,6,{col:L.gold});k.cast(0,1.1,1.3,1.3,y)});
  for(const [a,b,c,d] of [[-2.6,3,-2.6,-3],[2.6,-3,2.6,3],[-2.6,-3,2.6,-3]])s.fence(t[0]+a,t[1]+b,t[0]+c,t[1]+d,{h:.4,col:'#c8735a'});s.fence(t[0]-2.6,t[1]+3,t[0]+2.6,t[1]+3,{h:.4,col:'#c8735a',gap:1});s.wood('plum',t[0],t[1],4.3,4.2,40,.66);
  for(const g of [-1,1])for(const z of [Z+2.1,Z+3.5,Z+4.7])k.put(g*1.45,0,z,0,()=>{k.box(0,0,0,.2,.12,.2,{col:L.stone,lean:.02});k.box(0,.12,0,.11,.2,.11,{col:L.stone});k.box(0,.32,0,.19,.15,.19,{mat:'bay',topMat:null,nx:1,nz:1});k.roof(0,.47,0,.38,.38,.13,{col:L.hallRoof,ridge:L.gold,fine:2,lift:.03});k.cast(0,0,.2,.2,.5)});
  // The floating bridge over the Luo, and the road inn beyond it.
  const mid=s.waters.filter(q=>q.river).map(q=>q.line.filter(([x])=>abs(x)<5).map(v=>v[1])).flat().filter(z=>z>Z&&z<40),bz=mid.length?mid.reduce((a,b)=>a+b)/mid.length:26;pontoon(s,0,bz-2.3,0,bz+2.3,1.3);
  for(const [x,z,q] of [[7.3,20.9,0],[9,21.4,.1],[-7.2,20.9,0],[-8.9,21.4,-.1],[-3.9,bz+4,0],[-5.5,bz+4.6,.1],[5.6,bz+4.6,0],[7.2,bz+4.2,0]])k.house(x,z,1.25,.66,q,{roof:L.roofs[floor(r()*4)],h:.34});
  for(let i=0;i<26;i++)for(const g of [-1,1])s.tree('leaf',g*(1.3+(i<4?.3:0)),bz+3.4+i*.72,.66);
  for(let i=0;i<22;i++){s.tree('willow',-30+i*2.1+r(),bz-3.2+abs(i-11)*.12*(i<11?-.5:-2)+r()*.5,.72)}
  for(let i=0;i<9;i++){const a=r()*2*PI,q=23+r()*17,x=cos(a)*q,z=sin(a)*q*.9;if(!s.wet(x,z,2)&&!s.near(x,z)&&s.rise(x,z)<.1)village(s,x,z)}
  s.wood('leaf',-20,14,6,4,26,.7);s.wood('leaf',22,-3,5,8,34,.7);hillTrees(s,'pine',150,'leaf');
  s.people(main,54,{wide:.95});s.people([[0,23],[0,34],[2,45]],22,{wide:.4});s.people(cross(7),30,{wide:.36});for(const g of [-1,1]){s.people([[g*7.6,Z],[g*7.6,-16]],16,{wide:.3});s.people([[g*8.5,2.7],[g*12,2.7]],12,{wide:.3,speed:.05})}s.people([[-3,-7.1],[3,-7.1]],10,{wide:.5,speed:.05});
  s.people([[0,34],...main],6,{wide:.6,speed:.36,kind:'rider'});s.people([[0,34],...main],5,{wide:.7,speed:.12,kind:'cart'});s.people(cross(7),3,{wide:.3,speed:.3,kind:'rider'});s.people(cross(7),2,{wide:.3,speed:.11,kind:'cart'});
  for(let i=0;i<4;i++)for(const g of [-1,1])for(let j=0;j<3;j++){s.wait(g*(8.95+i*.9),1.94+j,0);if(r()>.35)s.wait(g*(8.95+i*.9)+.12,2.5+j,PI)}
  for(const [x,z,n] of [[1.5,Z+3,3],[-1.5,Z+1.7,2],[.9,Z+1.5,3],[-.8,15.4,3],[1,13.9,4],[-.95,11.8,2],[.85,10.2,3],[-.9,8.3,4],[1,6.2,3],[-1,4.5,3],[.8,2.6,2],[-.6,.9,3],[1.9,.3,3]])s.chat(x,z,n,.14);
  s.anchors.guardCity=[-4.1,3,Z+1.5];s.anchors.cityWalk=[2.6,.75,Z+2.9];camp(s,1.85,Z+2.7);
  s.arrive={x:0,z:Z+.2,wide:1.3,start:[0,Z+3.1]};
}

/* ---- what fills a street ---- */
function jar(k,x,z,s=1,col='#8a5a3c'){k.cyl(x,0,z,.035*s,.055*s,.05*s,8,{col,cap:false});k.cyl(x,.05*s,z,.055*s,.03*s,.05*s,8,{col,cap:false,low:1});k.cyl(x,.1*s,z,.036*s,.038*s,.014*s,8,{col:'#5d3b28'})}
function fruit(k,x,y,z,col,n=7,q=.022){for(let i=0;i<n;i++){const a=i*2.4,d=q*.95*sqrt(i);k.piece('plain',b=>k.sheet(b,(u,v)=>{const e=u*2*PI,f=sin(PI*v)*q;return [x+d*cos(a)+f*sin(e),y+q*.9-q*cos(PI*v)+(i?0:q*.8),z+d*sin(a)+f*cos(e)]},6,3,1,1,col,(u,v)=>.7+.3*v))}}
function wares(k,kind,y,w,d){
  const n=3,at=i=>-w/2+w*(i+.5)/n;
  for(let i=0;i<n;i++){const x=at(i),q=(kind+i)%6;
    if(q===0||q===3){k.box(x,y,0,w/n*.86,.03,d*.8,{col:'#a77f4f',top:'#7d5a36'});fruit(k,x-.025,y+.022,-d*.16,q?'#d9843a':'#b9382c');fruit(k,x+.03,y+.022,d*.16,q?'#8fa54a':'#e0b64a')}
    else if(q===1)for(let j=0;j<5;j++)k.box(x+(j%3-1)*.04,y+.032*floor(j/3),(j>2?.012:0),.034,.03,d*.8,{col:['#a53a2e','#2f5f68','#d8a94c','#e9dec2','#5b7a4e'][(j+kind)%5]});
    else if(q===2)k.put(x,y,0,0,()=>{jar(k,-.03,-.03,.72,'#6f8a80');jar(k,.032,.02,.86,'#9a6a45');jar(k,-.03,.055,.6,'#d9cdb0')});
    else if(q===4)for(const e of [-1,1]){k.cyl(x+e*.03,y,e*.03,.03,.04,.05,8,{col:'#b88e50'});fruit(k,x+e*.03,y+.045,e*.03,e>0?'#e8ddc0':'#9fae63',5,.016)}
    else for(let j=0;j<3;j++)k.cyl(x+(j-1)*.038,y,(j%2)*.05-.02,.02,.026,.07+.012*j,7,{col:['#d9c79c','#cdb684','#e2d3ab'][j]})}
}
function stall(s,x,z,turn,i){const k=s.kit,c=['#b5503a','#3f6a70','#d2a255','#7b8f58','#8a4a5a'][i%5];s.kit.put(x,0,z,turn,()=>k.close(()=>{
  k.box(0,0,0,.5,.13,.2,{col:'#94704a',top:'#b08a5c'});
  k.light(()=>{for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.27,0,b*.15+.02,.011,.01,b>0?.33:.37,5,{col:'#5b4636',cap:false});
    // A striped cloth that sags between its poles.
    for(let j=0;j<8;j++)k.piece('plain',b=>{const f=(u,v)=>{const X=(j+u)/8-.5;return [X*.66,.375-.055*v-.022*sin(PI*(X+.5))-.02*sin(PI*v),-.19+.46*v]};k.sheet(b,(u,v)=>f(u,1-v),1,4,1,1,j%2?c:'#efe2c2');k.sheet(b,(u,v)=>{const p=f(1-u,1-v);return [p[0],p[1]-.004,p[2]]},1,4,1,1,j%2?c:'#efe2c2',()=>.62);k.face(b,[[((j)/8-.5)*.66,.27,.272],[((j+1)/8-.5)*.66,.27,.272],[((j+1)/8-.5)*.66,.305,.27],[((j)/8-.5)*.66,.305,.27]],[[0,0],[.1,0],[.1,.1],[0,.1]],j%2?c:'#efe2c2')});
    wares(k,i,.13,.48,.19);jar(k,.34,.08,1);k.box(-.34,0,.04,.1,.1,.1,{col:'#9a7349',lean:.004})})}));const a=x+.3*sin(turn),b=z+.3*cos(turn),q=.24;s.wait(x-q*sin(turn),z-q*cos(turn),turn);if(s.r()>.25)s.wait(a,b,turn+PI+(s.r()-.5)*.5);if(s.r()>.5)s.wait(a+.14*cos(turn),b-.14*sin(turn),turn+PI-.4);s.kit.put(x,0,z,turn,()=>s.kit.cast(0,0,.6,.4,.3))}
function shopSign(s,x,z,side,i){const k=s.kit;k.put(x,0,z,side?0:PI/2,()=>k.close(()=>k.light(()=>{const g=side||1;k.cyl(0,0,0,.013,.011,.5,5,{col:'#4e3a2c'});k.box(-g*.07,.46,0,.17,.014,.014,{col:'#4e3a2c'});const u=i%4/4,v=(i>>2)%2?0:.5;for(const e of [1,-1])k.piece('shop',b=>k.face(b,[[-g*.08-e*.055,.235,e*.002],[-g*.08+e*.055,.235,e*.002],[-g*.08+e*.055,.45,e*.002],[-g*.08-e*.055,.45,e*.002]],[[u,v],[u+.25,v],[u+.25,v+.5],[u,v+.5]],'#ffffff',[.9,.9,1,1]))})))}
function well(s,x,z){const k=s.kit;k.put(x,0,z,.3,()=>k.close(()=>{k.cyl(0,0,0,.13,.125,.1,10,{col:'#b9b3a2',mat:'brick'});k.light(()=>{k.cyl(0,.09,0,.095,.095,.013,10,{col:'#26353a'});for(const g of [-1,1])k.cyl(g*.15,0,0,.014,.012,.36,5,{col:'#6a5038'});k.cyl(0,.27,0,.02,.02,.05,6,{col:'#8d6b46'});k.cover(0,.35,0,.48,.34,.13,{kind:'gable',col:s.look.roofs[1],fine:2,lift:0});k.cyl(.19,0,.06,.032,.04,.06,7,{col:'#a07a4a'})})}));s.chat(x,z,2,.26)}
function clutter(s,x,z){const k=s.kit,r=s.r;k.put(x,0,z,r()*3,()=>k.close(()=>{k.box(0,0,0,.13,.11,.11,{col:'#9b7448',lean:.004});k.light(()=>{k.box(.03,.11,.0,.1,.085,.09,{col:'#87623c',lean:.004});jar(k,.14,.04,1.15);jar(k,.13,-.07,.85,'#6d7f76');for(let i=0;i<3;i++)k.cyl(-.13,.0+i*.0,-.05+i*.06,.04,.046,.09,7,{col:['#d9c79c','#cbb583','#e0d2ac'][i]});k.cyl(-.02,0,.12,.05,.062,.07,9,{col:'#b38b4f',cap:false});fruit(k,-.02,.05,.12,'#8fa54a',6,.02)})}))}

/* ---- the throne hall ---- */
// Built in place inside the hall, so you walk in from the yard. Front is +z.
function throne(s,k,{w,d,h,gw},grand){
  const back=-d/2,red='#a8382a',gold='#d8a646',dark='#3b2419',frame=k.at.at(-1),spin=atan2(frame.s,frame.c),world=(x,y,z)=>k.to([x,y,z]);
  const person=(list,o,x,y,z,t)=>{const p=world(x,y,z);list.push({...o,x:p[0],y:p[1],z:p[2],t:t+spin,c:s.r()})};
  s.hallAt=world(0,0,0);s.hallFloor=s.hallAt[1];s.throneAt=world(0,.32,back+.3);
  k.indoors(()=>{
    const U=(d-.55)/.5;k.light(()=>k.piece('rug',b=>k.face(b,[[-.2,.004,d/2+.03],[.2,.004,d/2+.03],[.2,.004,back+.6],[-.2,.004,back+.6]],[[0,0],[0,1],[U,1],[U,0]],'#ffffff')));
    /* lacquered columns in two rows, with banners between */
    const m=max(2,round(w/2/.95));for(const g of [-1,1])for(let i=0;i<m;i++)for(const z of grand?[-d*.2,d*.24]:[d*.12]){const x=g*(.52+i*(w/2-.66)/(m-1||1));k.cyl(x,0,z,.085,.07,.045,8,{col:'#cfc7b4'});k.cyl(x,.045,z,.05,.046,h-.045,10,{col:red,cap:false,low:.86});k.light(()=>{for(const [y,q] of [[.06,.012],[h-.2,.02],[h-.12,.012]])k.cyl(x,y,z,.056,.056,q,10,{col:gold,cap:false});if(z>0||!grand){s.hang.push({p:world(x-g*.0,h*.84,z+.07),w:.26,h:.2})}})}
    /* beams overhead */
    k.light(()=>{for(const z of grand?[-d*.2,d*.24]:[d*.12])k.box(0,h-.09,z,w,.07,.06,{col:'#7c2d22',bottom:true});for(let x=-w/2+.5;x<w/2;x+=.95)k.box(x,h-.06,0,.05,.05,d,{col:'#8d3a2a',bottom:true})});
    /* the dais: two steps, a painted screen, a wide seat */
    const D=grand?1:.8;k.box(0,0,back+.33*D,2.1*D,.06,.64*D,{col:'#8b4330',top:'#9c5038'});k.box(0,.06,back+.27*D,1.36*D,.06,.46*D,{col:'#9d4b35',top:'#b0603f'});
    k.light(()=>{k.bar([[-1.05*D,.055,back+.65*D],[1.05*D,.055,back+.65*D]],.014,.012,{col:gold});k.bar([[-.68*D,.115,back+.5*D],[.68*D,.115,back+.5*D]],.014,.012,{col:gold})});
    k.box(0,.12,back+.055,1.3*D,min(.62,h*.72)*D,.03,{col:'#5d2118'});k.light(()=>{const q=min(.62,h*.72)*D;k.piece('screen',b=>k.face(b,[[-.63*D,.13,back+.073],[.63*D,.13,back+.073],[.63*D,.11+q,back+.073],[-.63*D,.11+q,back+.073]],[[0,0],[1,0],[1,1],[0,1]],'#ffffff'));for(const g of [-1,0,1])k.box(g*.4*D,.12+q,back+.055,.16,.05,.03,{col:gold,lean:.008})});
    k.box(0,.12,back+.23*D,.34,.05,.2,{col:dark,top:'#c49a4a'});k.light(()=>{k.box(0,.17,back+.145*D,.34,.15,.018,{col:gold,lean:.008});k.box(0,.185,back+.155*D,.28,.11,.014,{col:red});k.box(0,.32,back+.145*D,.13,.03,.02,{col:gold,lean:.006});for(const g of [-1,1]){k.box(g*.16,.17,back+.23*D,.02,.05,.18,{col:gold});k.box(g*.16,.22,back+.3*D,.03,.022,.03,{col:gold});k.cyl(g*.16,.17,back+.145*D,.011,.01,.18,6,{col:gold})}k.box(0,.17,back+.23*D,.28,.014,.16,{col:'#8e2b24',lean:.006});
      k.box(0,.12,back+.44*D,.3,.05,.1,{col:'#54291d',top:'#7a3b29'});k.box(-.05,.17,back+.44*D,.08,.008,.06,{col:'#efe4c6'});k.box(.06,.17,back+.44*D,.03,.026,.03,{col:'#47706c'})});
    person(s.court,{kind:'ruler'},0,.18,back+.25*D,0);
    /* curtains drawn to either side */
    k.light(()=>{for(const g of [-1,1])for(const [x,q] of [[.86*D,.22],[w/2-.16,.26]])k.piece('plain',b=>k.sheet(b,(u,v)=>[g*x+(u-.5)*q*(1+.5*(1-v)*0),.02+(h-.12)*v,back+.05+.022*sin(u*PI*9)*(1.2-v*.5)],22,3,1,1,'#99332a',(u,v)=>.64+.36*abs(sin(u*PI*4.5))));k.box(0,h-.13,back+.07,w,.11,.03,{col:'#7a241c'});k.bar([[-w/2,h-.135,back+.09],[w/2,h-.135,back+.09]],.012,.014,{col:gold})});
    /* bronze lamp trees and incense */
    for(const g of [-1,1]){const lamp=(x,z,y)=>{k.cyl(x,y,z,.055,.03,.025,8,{col:'#6f5a2e'});k.light(()=>{k.cyl(x,y,z,.011,.009,.4,6,{col:'#8a6f38'});for(let i=0;i<5;i++){const a=i*2.5,q=i===4?0:.085,Y=y+.2+i*.05;k.bar([[x,Y-.03,z],[x+q*cos(a),Y,z+q*sin(a)]],.008,.008,{col:'#8a6f38'});k.cyl(x+q*cos(a),Y,z+q*sin(a),.014,.024,.012,7,{col:'#a58745'});k.cyl(x+q*cos(a),Y+.012,z+q*sin(a),.009,.001,.03,5,{col:'#ffe9a8'})}});const p=world(x,y+.34,z);s.glows.push([...p,.62])};
      lamp(g*.8*D,back+.5*D,.06);if(grand){lamp(g*(w/2-.3),d*.3,0);lamp(g*1.5,d*.36,0)}else lamp(g*(w/2-.26),d*.3,0);
      const X=g*.5*D,Z=back+.78*D;k.cyl(X,.045,Z,.05,.065,.06,9,{col:'#8b6b34'});k.light(()=>{for(let i=0;i<3;i++)k.cyl(X+.045*sin(i*2.1),0,Z+.045*cos(i*2.1),.01,.012,.05,5,{col:'#7a5c2b'});k.cyl(X,.1,Z,.06,.012,.05,9,{col:'#a9853f'});k.cyl(X,.15,Z,.01,.01,.014,5,{col:gold})})}
    /* ministers at low tables, guards by the walls */
    const rows=grand?[[.33,.0],[.76,.02],[1.2,.04],[1.64,.06],[2.1,.08]]:[[.32,.02],[.76,.05]];
    for(const g of [-1,1])rows.forEach(([x,o],i)=>{for(const z of grand?[back+.94+o,back+1.3+o,back+1.66+o]:[back+.86+o,back+1.16+o]){const X=g*(x+.06),t=atan2(-X*.85,back+.35-z);
      k.light(()=>k.box(X,0,z,.2,.008,.22,{col:i%2?'#a98d55':'#8d7a4a'}));const a=X+.155*sin(t),b=z+.155*cos(t);k.put(a,0,b,t,()=>{k.box(0,.052,0,.23,.014,.1,{col:'#54291d',top:'#6b3626'});k.light(()=>{for(const e of [-1,1])k.box(e*.1,0,0,.014,.052,.08,{col:'#54291d'});k.box(-.05,.066,0,.075,.006,.05,{col:'#efe4c6'});k.cyl(.05,.066,.012,.012,.016,.02,6,{col:'#a58745'});k.box(.0,.066,-.03,.06,.012,.014,{col:'#c9b27a'})})});
      person(s.court,{kind:'court'},X,.008,z,t)}});
    for(const g of [-1,1]){for(const z of [d*.38,.0])person(s.idle,{kind:'soldier'},g*(w/2-.14),.0,z,-g*PI/2);person(s.idle,{kind:'soldier'},g*1.16*D,0,back+.5*D,0);person(s.idle,{kind:'soldier'},g*(gw/2+.12),0,d/2-.1,PI)}
    /* along the walls: a rack of spears, chests, tall vases */
    for(const g of [-1,1]){const x=g*(w/2-.1);k.box(x,0,back+.36,.14,.13,.24,{col:'#6a3323',top:'#7e4230'});k.light(()=>{k.box(x,.055,back+.36,.15,.014,.25,{col:gold});const X=g*(w/2-.42);k.cyl(X,0,back+.14,.035,.07,.1,9,{col:'#47706c',cap:false});k.cyl(X,.1,back+.14,.07,.028,.1,9,{col:'#56837c',cap:false,low:1});k.cyl(X,.2,back+.14,.03,.042,.03,9,{col:'#3c5f5c'})});k.bar([[g*(w/2-.09),.24,.12],[g*(w/2-.09),.24,.5]],.02,.02,{col:'#5a3424'});k.light(()=>{for(let i=0;i<5;i++){const z=.15+i*.08;k.cyl(g*(w/2-.07),0,z,.007,.006,.44,5,{col:'#7a5636',cap:false});k.cyl(g*(w/2-.07),.44,z,.014,.001,.07,4,{col:'#dfe3e2'})}})}
  });
  // Lanterns under the eaves, outside.
  k.light(()=>{for(const g of [-1,1])k.lantern(g*(gw/2+.16),h*.86,d/2+.2,.06)});
}

/* ---- shared features ---- */
function que(s,x,z,k=1,col){const L=s.look,K=s.kit;K.put(x,0,z,0,()=>{K.box(0,0,0,1.15,2*k,1.15,{mat:col?'plain':'earth',topMat:'plain',col:col||L.wall,top:L.wallTop,lean:.14,low:.72});K.box(0,2*k,0,1.02,.42,1.02,{mat:'bay',topMat:null,nx:2,nz:2});K.roof(0,2*k+.42,0,1.6,1.6,.56,{col:L.hallRoof,ridge:L.gold||L.ridge,lift:.1,fine:5,trim:L.trim});K.cast(0,0,1.15,1.15,2.7*k)})}
function lookout(s,x,z){const k=s.kit,L=s.look;k.put(x,0,z,.3,()=>{for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.26,0,b*.26,.04,.03,1.25,5,{col:'#6a5038'});k.box(0,1.2,0,.8,.06,.8,{col:'#8d7453'});for(const [a,b,c,d] of [[-.38,.38,.38,.38],[.38,.38,.38,-.38],[.38,-.38,-.38,-.38],[-.38,-.38,-.38,.38]])k.bar([[a,1.26,b],[c,1.26,d]],.04,.18,{col:'#7b6346'});for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.3,1.26,b*.3,.025,.025,.42,4,{col:'#6a5038'});k.roof(0,1.68,0,1,1,.34,{col:L.thatch,mat:'thatch',ridge:L.ridge,fine:2,lift:.02});k.cast(0,0,.7,.7,1.7)})}
function bridge(s,x0,z0,x1,z1,w){s.decks.push({a:[x0,z0],b:[x1,z1],w:w/2+.1,y:u=>.06+.2*sin(PI*u)});const k=s.kit,L=s.look,l=hypot(x1-x0,z1-z0),t=-atan2(z1-z0,x1-x0);k.put((x0+x1)/2,0,(z0+z1)/2,t,()=>{const up=i=>.05+.2*sin(PI*i/8);for(let i=0;i<8;i++){const a=up(i),b=up(i+1),m=(a+b)/2;k.piece('plank',q=>{const x0=-l/2+l*i/8,x1=-l/2+l*(i+1)/8,z=w/2,u=l/8/A.SPAN.plank;k.face(q,[[x0,a,z],[x1,b,z],[x1,b,-z],[x0,a,-z]],[[i*u,0],[i*u+u,0],[i*u+u,1],[i*u,1]],'#c98f62');k.face(q,[[x0,a-.1,z],[x1,b-.1,z],[x1,b,z],[x0,a,z]],[[0,0],[.3,0],[.3,.1],[0,.1]],'#8a5a3c');k.face(q,[[x1,b-.1,-z],[x0,a-.1,-z],[x0,a,-z],[x1,b,-z]],[[0,0],[.3,0],[.3,.1],[0,.1]],'#8a5a3c')})}for(const e of [-1,1])for(const g of [-1,1]){k.box(e*(l/2+.02),-.02,g*(w/2+.02),.09,.66,.09,{col:'#8b3424'});k.box(e*(l/2+.02),.64,g*(w/2+.02),.26,.03,.05,{col:'#8b3424'});k.light(()=>k.lantern(e*(l/2+.02),.62,g*(w/2+.02)+.11,.1))}for(const g of [-1,1]){k.bar(Array.from({length:9},(_,i)=>[-l/2+l*i/8,up(i)+.17,g*(w/2-.04)]),.045,.04,{col:'#b04a31'});for(let i=0;i<=8;i++)k.box(-l/2+l*i/8,up(i),g*(w/2-.04),.05,.23,.05,{col:'#8b3424'})}})}
function pontoon(s,x0,z0,x1,z1,w=.8){s.decks.push({a:[x0,z0],b:[x1,z1],w:w/2+.1,y:()=>.18});const k=s.kit,l=hypot(x1-x0,z1-z0),n=round(l/.72),t=-atan2(z1-z0,x1-x0);k.put((x0+x1)/2,0,(z0+z1)/2,t,()=>{k.box(0,.12,0,l+.5,.05,w*.72,{mat:'plank',topMat:'plank',col:'#c9ac80'});for(let i=0;i<=n;i++)for(const g of [-1,1])k.cyl(-l/2+l*i/n,.16,g*w*.34,.016,.016,.2,4,{col:'#6b4f3a',cap:false});for(let i=0;i<n;i++)k.box(-l/2+l*(i+.5)/n,-.04,0,.26,.17,w*1.9,{col:'#7a5f45',lean:-.03});for(const g of [-1,1])k.bar([[-l/2,.34,g*w*.34],[l/2,.34,g*w*.34]],.025,.025,{col:'#5b4434'})})}
function camel(s,x,z,g){s.kit.put(x,0,z,-g*PI/2,k=>{const c='#8a6b3a';k.box(0,0,0,.5,.16,.3,{col:s.look.stone});for(const a of [-.15,.15])for(const b of [-.06,.06])k.cyl(a,.16,b,.02,.02,.2,4,{col:c});k.box(0,.34,0,.42,.16,.16,{col:c,lean:.02});for(const a of [-.08,.09])k.cyl(a,.48,0,.07,.015,.12,6,{col:c});k.bar([[.18,.42,0],[.29,.5,0],[.32,.66,0]],.05,.05,{col:c});k.box(.36,.68,0,.13,.06,.06,{col:c})})}
function village(s,x,z){const n=5+floor(s.r()*5);for(let i=0;i<n;i++){const u=x+(s.r()-.5)*5,v=z+(s.r()-.5)*3.6;if(s.wet(u,v,1)||!s.free(u,v,1.3,.9))continue;s.hold(u,v,1.3,.9);s.kit.house(u,v,1.1,.6,(s.r()-.5)*.6,{roof:s.r()>.5?s.look.thatch:s.look.roofs[i%4],mat:'thatch',h:.3});if(s.r()>.4)s.tree('leaf',u+.9,v+.4,.66)}}
function camp(s,x,z){for(let i=0;i<18;i++)s.guards.push({x:x+(i%6)*.3,z:z+floor(i/6)*.34,t:0,camp:true});for(let i=0;i<8;i++)s.guards.push({x:(i%2?.95:-.95)*(s.id==='luoyang'?1.5:1),z:s.gates.find(g=>g.main).z+1.3+floor(i/2)*.55,t:i%2?-PI/2:PI/2});s.flags.push({x:x+1.75,y:0,z:z-.35,h:.9,w:.36,camp:true},{x:x+2.3,y:0,z:z-.3,h:.9,w:.36,camp:true})}
function hillTrees(s,kind,n,other){for(let i=0;i<9000&&n>0;i++){const a=s.r()*2*PI,q=12+s.r()*31,x=cos(a)*q,z=sin(a)*q,y=s.rise(x,z);if(y<.25||s.noise(x*.2,z*.2,2)<-.16||s.near(x,z))continue;s.tree(s.r()>.3?kind:other,x,z,.62+.2*s.r());n--}
  for(let i=0;i<90;i++){const x=(s.r()-.5)*84,z=(s.r()-.5)*84;if(s.wall&&inside(x*.86,z*.86,s.wall)||s.wet(x,z,.4)||s.near(x,z)||s.rise(x,z)>.2)continue;s.wood(s.r()>.4?'leaf':other,x,z,1.3,.8,3,.68)}}

/* ---- the land, painted once ---- */
function* paintLand(s,size){
  const L=s.look,c=A.canvas(size),g=c.getContext('2d'),m=A.canvas(size/2),w=m.getContext('2d'),r=rand(s.id.charCodeAt(0)*131+5),k=size/(2*R);
  for(const [q,n] of [[g,size],[w,size/2]])q.setTransform(n/(2*R),0,0,n/(2*R),n/2,n/2);
  const fill=(pts,col)=>{g.beginPath();pts.forEach(p=>g.lineTo(p[0],p[1]));g.closePath();g.fillStyle=col;g.fill()};
  const trail=(q,line,col,width)=>{q.beginPath();line.forEach(p=>q.lineTo(p[0],p[1]));q.strokeStyle=col;q.lineWidth=width;q.stroke()};
  const jitter=(line,a)=>line.map(([x,z],i)=>[x+a*s.noise(x*1.7+3,z*1.7,2),z+a*s.noise(x*1.7,z*1.7+8,2)]);
  g.lineJoin=g.lineCap=w.lineJoin=w.lineCap='round';
  g.fillStyle=L.base;g.fillRect(-R,-R,2*R,2*R);
  const blot=(x,z,q,col,a)=>{const h=g.createRadialGradient(x,z,0,x,z,q);h.addColorStop(0,col+round(a*255).toString(16).padStart(2,'0'));h.addColorStop(1,col+'00');g.fillStyle=h;g.fillRect(x-q,z-q,2*q,2*q)};
  for(let i=0;i<240;i++)blot((r()-.5)*2*R,(r()-.5)*2*R,2+r()*7,r()>.5?'#f6f0d8':r()>.5?L.rock:L.fields[i%7],.05+.16*r());
  /* fields: a loose grid that leans with the land */
  const du=2.5,dv=1.55,N=Math.ceil(R*1.5/dv),at=(i,j)=>{const u=i*du+.5*s.noise(i*.9,j*.9,1),v=j*dv+.35*s.noise(i*.9+40,j*.9,1)+(i%2)*.2,a=.16+.26*s.noise(u*.045+3,v*.045,2);return [u*cos(a)-v*sin(a),u*sin(a)+v*cos(a)]};
  const city=s.wall;
  yield;for(let j=-N;j<N;j++){yield;for(let i=-N;i<N;i++){
    const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],x=(q[0][0]+q[2][0])/2,z=(q[0][1]+q[2][1])/2;
    if(hypot(x,z)>R*1.1||inside(x,z,city)||inside(x*.93,z*.93,city)||q.some(([a,b])=>s.wet(a,b,.25))||s.rise(x,z)>.12)continue;
    const grow=s.noise(x*.05+20,z*.05,3);if(grow<-.2&&r()>.35)continue;
    const col=L.fields[floor(r()*7)],paddy=L.wet&&r()<L.wet;g.save();g.beginPath();q.forEach(p=>g.lineTo(...p));g.closePath();g.globalAlpha=.9;g.fillStyle=col;g.fill();g.clip();
    if(paddy){g.globalAlpha=.34;g.fillStyle='#cfe3dc';g.fillRect(x-2,z-.5+r()*.5,4,.35);g.fillRect(x-2,z+.2+r()*.3,4,.16)}
    const along=r()>.5,[a,b,d,e]=q,rows=paddy?7:9;g.strokeStyle=paddy?'#3f6f5a':L.bund;g.globalAlpha=paddy?.3:.34;g.lineWidth=paddy?.045:.06;
    for(let t=.5;t<rows;t++){const u=t/rows;g.beginPath();if(along){g.moveTo(mix(a[0],e[0],u),mix(a[1],e[1],u));g.lineTo(mix(b[0],d[0],u),mix(b[1],d[1],u))}else{g.moveTo(mix(a[0],b[0],u),mix(a[1],b[1],u));g.lineTo(mix(e[0],d[0],u),mix(e[1],d[1],u))}if(paddy)g.setLineDash([.1,.1]);g.stroke()}
    g.restore();g.globalAlpha=.55;g.beginPath();q.forEach(p=>g.lineTo(...p));g.closePath();g.strokeStyle='#eee7c6';g.lineWidth=.16;g.stroke();g.strokeStyle=L.bund;g.globalAlpha=.62;g.lineWidth=.05;g.stroke();g.globalAlpha=1;
  }}
  /* hills: light from the west, then dry brush strokes that fall with the slope */
  if(s.hills.length){
    const n=round(size/5),im=new ImageData(n,n),q=2*R/n,lit=paint(L.rockLit),dark=paint(L.rock),H=new Float32Array((n+2)*(n+2));
    for(let j=0;j<n+2;j++){if(j%16===15)yield;for(let i=0;i<n+2;i++)H[j*(n+2)+i]=s.rise((i-.5)*q-R,(j-.5)*q-R)}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(j+1)*(n+2)+i+1,h=H[o],dx=(H[o+1]-H[o-1])/(2*q),dz=(H[o+n+2]-H[o-n-2])/(2*q),l=clamp(.5+(-dx*SUN[0]-dz*SUN[2])*.62+.1),t=4*(j*n+i),e=ease(h/.5);for(let b=0;b<3;b++)im.data[t+b]=255*clamp(mix(dark[b]*mix(.8,1,l),lit[b],ease(l*1.12)));im.data[t+3]=255*e}
    const t=A.canvas(n);t.getContext('2d').putImageData(im,0,0);g.imageSmoothingQuality='high';g.drawImage(t,-R,-R,2*R,2*R);
    g.strokeStyle='#26332f';for(let i=0;i<9000;i++){if(i%500===499)yield;const x=(r()-.5)*2*R,z=(r()-.5)*2*R,h=s.rise(x,z);if(h<.35)continue;const e=.18,dx=(s.rise(x+e,z)-s.rise(x-e,z))/(2*e),dz=(s.rise(x,z+e)-s.rise(x,z-e))/(2*e),l=hypot(dx,dz);if(l<.3)continue;const len=(.25+.5*r())*min(1.5,l),sh=clamp(.5+(dx*SUN[0]+dz*SUN[2])*.8);g.globalAlpha=(.08+.26*sh)*min(1,l);g.lineWidth=.03+.07*r();g.beginPath();g.moveTo(x,z);g.quadraticCurveTo(x-dx/l*len*.5+(r()-.5)*.16,z-dz/l*len*.5+(r()-.5)*.16,x-dx/l*len,z-dz/l*len);g.stroke()}g.globalAlpha=1;
  }
  yield;
  /* roads, then water, so a bank always closes over a track */
  for(const q of s.roads){const l=jitter(bend(q.line),.12);trail(g,l,'#5e4c38',q.w+.18);trail(g,l,L.road,q.w);trail(g,l,'#fff6dc66',q.w*.4);g.globalAlpha=.25;for(const o of [-.2,.2])trail(g,l.map(([x,z])=>[x+o*q.w,z]),'#7d6646',.05);g.globalAlpha=1}
  const runs=s.waters.map(q=>[q.river?q.line:jitter(q.line,.14),q.w*(q.river?.93:1)]);
  for(const [grow,part,col,a] of [[1.1,1,'#e9e3c4',.9],[.2,1,'#3a5350',1],[0,1,L.deep,1],[0,.86,L.water,1],[0,.46,'#c6ddd3',.36]]){g.globalAlpha=a;for(const [l,W0] of runs)trail(g,l,col,W0*part+grow)}g.globalAlpha=1;
  for(const [l,W0] of runs){
    trail(w,l,'#f00',W0*.96);
    for(let i=1;i<l.length;i++)for(let j=0;j<3;j++){const t=r(),x=mix(l[i-1][0],l[i][0],t)+(r()-.5)*W0*.75,z=mix(l[i-1][1],l[i][1],t)+(r()-.5)*W0*.75;g.strokeStyle=r()>.5?'#f2f4e260':'#3b707450';g.lineWidth=.05;g.beginPath();g.moveTo(x-.5,z);g.quadraticCurveTo(x,z-.1,x+.5*r()+.2,z);g.stroke()}
  }
  yield;
  /* city floor */
  for(const f of s.floors){fill(f.poly,f.col);w.fillStyle='#0f0';w.beginPath();f.poly.forEach(p=>w.lineTo(p[0],p[1]));w.fill();g.save();g.beginPath();f.poly.forEach(p=>g.lineTo(...p));g.clip();const xs=f.poly.map(p=>p[0]),zs=f.poly.map(p=>p[1]),x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs);for(let i=0;i<(x1-x0)*(z1-z0)*.35;i++)blot(mix(x0,x1,r()),mix(z0,z1,r()),.4+r()*1.6,r()>.5?'#fff8e2':'#8d7a5c',.06+.16*r());g.restore()}
  for(const q of s.streets){trail(g,q.line,'#7a664b88',q.w+.12);trail(g,q.line,L.street,q.w);w.lineCap='butt';if(q.grand)trail(w,q.line,'#0ff',q.w*.96);w.lineCap='round';g.globalAlpha=.3;if(q.grand)for(const o of [-.38,.38])trail(g,q.line.map(([x,z])=>[x+o*q.w*.5,z]),'#a98e66',.05);g.globalAlpha=1}
  for(let i=0;i<s.streets.length*60;i++){const q=s.streets[i%s.streets.length],j=1+floor(r()*(q.line.length-1)),t=r(),x=mix(q.line[j-1][0],q.line[j][0],t)+(r()-.5)*q.w*.8,z=mix(q.line[j-1][1],q.line[j][1],t)+(r()-.5)*q.w*.8;g.strokeStyle='rgba(120,98,70,'+(.1+.25*r())+')';g.lineWidth=.03;g.beginPath();g.moveTo(x,z);g.lineTo(x+(r()-.5)*.5,z+(r()-.5)*.25);g.stroke()}
  yield;
  /* shadows of everything that stands */
  const sx=-SUN[0]/SUN[1]*.82,sz=-SUN[2]/SUN[1]*.82,sh=A.canvas(size),q=sh.getContext('2d');q.setTransform(k,0,0,k,size/2,size/2);q.fillStyle=q.strokeStyle='#39425c';q.lineJoin='round';q.lineWidth=.05;
  for(const b of s.kit.shadows){const P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{const x=u*b.w/2,z=v*b.d/2;return [b.x+x*b.c+z*b.s,b.z+z*b.c-x*b.s]}),T=P.map(([x,z])=>[x+sx*b.h,z+sz*b.h]);for(let i=0;i<4;i++){const j=(i+1)%4;q.beginPath();for(const p of [P[i],P[j],T[j],T[i]])q.lineTo(...p);q.closePath();q.fill();q.stroke()}q.beginPath();T.forEach(p=>q.lineTo(...p));q.closePath();q.fill()}
  yield;for(const t of s.trees){q.beginPath();q.ellipse(t.x+.3*t.s,t.z-.02,.5*t.s,.34*t.s,0,0,7);q.fill()}
  g.globalAlpha=.34;g.globalCompositeOperation='multiply';g.setTransform(1,0,0,1,0,0);g.drawImage(sh,0,0);g.globalAlpha=.22;g.drawImage(sh,-1,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;
  yield;
  /* a torn watercolor edge, so the land runs into the map around it */
  const f=A.canvas(256),e=f.getContext('2d'),im=e.createImageData(256,256);for(let j=0;j<256;j++)for(let i=0;i<256;i++){const x=(i/255-.5)*2*R,z=(j/255-.5)*2*R,d=hypot(x,z)+4.5*s.noise(x*.14,z*.14,4);im.data[4*(j*256+i)+3]=255*(1-ease((d-R*.74)/(R*.19)))}e.putImageData(im,0,0);
  g.globalCompositeOperation='destination-in';g.drawImage(f,0,0,size,size);g.globalCompositeOperation='source-over';
  return [c,m];
}

/* ---- shaders: a light wash, a shaded wash, paper grain and distance ---- */
const HAZE='uniform vec3 uHaze;uniform vec2 uFar;uniform vec3 uEye;vec3 haze(vec3 c,vec3 p){float d=distance(p,uEye);float h=smoothstep(uFar.x,uFar.y,d);return mix(c,uHaze,h*.94);}';
const VERT=`attribute float shade;uniform float uTime;uniform float uSway;varying vec2 vUv;varying vec3 vN,vC,vP;varying float vS;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;vC=color;vS=shade;vUv=uv;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
 vC=mix(vC,vC*instanceColor,uv.x<-1.?0.:1.);
#endif
 p=modelMatrix*p;p.x+=sin(uTime*1.4+p.x*1.7+p.z*1.3)*uSway*max(0.,position.y-.2);vP=p.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*p;}`;
const WASH=`uniform sampler2D map,uPaper,uGrain;uniform vec3 uLight,uShade,uSun;uniform float uCut,uSnow;varying vec2 vUv;varying vec3 vN,vC,vP;varying float vS;${HAZE}
void main(){vec4 t=texture2D(map,vUv);if(t.a<uCut)discard;vec3 N=normalize(vN);
 float g=texture2D(uPaper,vP.xz*.13+vP.y*.11).r,q=texture2D(uPaper,(vP.xz+vP.yy)*1.3).r;
 float k=smoothstep(.43,.63,dot(N,uSun)*.5+.5+(g-.5)*.2);
#define PRINT(c,s) c*=.93+.07*texture2D(uGrain,s*.86).g+.07*texture2D(uGrain,s*.21).r;
#ifdef INDOOR
 k=.5+.5*N.y*.6+.25*N.z;
#endif
 vec3 c=vC*t.rgb*mix(uShade,uLight,k)*vS*(.88+.24*q);float e=1.-smoothstep(1.2,6.,distance(vP,uEye));
 if(e>0.){float f=texture2D(uPaper,vec2(vP.x+vP.z*.83,vP.y*1.2+vP.z*.31)*5.3).r;c*=1.+(f-.5)*.26*e;}
PRINT(c,vec2(vP.x+vP.z*.7,vP.y+vP.z*.5))
#ifndef INDOOR
 c*=mix(mix(.7,1.,smoothstep(-.02,.2+g*.12,vP.y-3.45)),1.,N.y*N.y);
#endif
 c=mix(c,vec3(.95,.97,.98)*mix(.8,1.,k),uSnow*smoothstep(.45,.75,N.y+(g-.5)*.5));
 gl_FragColor=vec4(haze(c,vP),1.);}`;
const INKV=`attribute vec3 soft;uniform float uW;uniform vec2 uRes;varying vec3 vP;void main(){vec4 p=vec4(position,1.);vec3 n=soft;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
 p=modelMatrix*p;vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;vec2 s=(projectionMatrix*viewMatrix*vec4(mat3(modelMatrix)*n,0.)).xy*uRes;float l=length(s);if(l>1e-5)gl_Position.xy+=s/l*uW*2./uRes*gl_Position.w;}`;
const INKF=`uniform vec3 uInk;varying vec3 vP;${HAZE} void main(){gl_FragColor=vec4(haze(uInk,vP),1.);}`;
// Figures up close: dressed from one model, walking in the shader.
const FIGURE=W.figures.WALK+`attribute float shade;attribute vec3 soft;uniform float uW;uniform vec2 uRes;varying vec2 vUv;varying vec3 vN,vC,vP;varying float vS;
void main(){if(!worn()){gl_Position=vec4(3.,3.,3.,1.);return;}vec3 q=position,n=OUTLINE>0?soft:normal;walk(q,n);
 float d=limb.x>5.5&&limb.x<6.5?0.:limb.w;vec3 dye=vec3(1.);
#ifdef USE_INSTANCING_COLOR
 dye=instanceColor;
#endif
 vC=color*(d<.5?vec3(1.):d<1.5?dye:sash);vS=shade;vUv=uv;vec4 p=modelMatrix*instanceMatrix*vec4(q,1.);n=mat3(modelMatrix)*mat3(instanceMatrix)*n;vP=p.xyz;vN=normalize(n);gl_Position=projectionMatrix*viewMatrix*p;
 if(OUTLINE>0){vec2 s=(projectionMatrix*viewMatrix*vec4(n,0.)).xy*uRes;float l=length(s);if(l>1e-5)gl_Position.xy+=s/l*uW*1.3/uRes*gl_Position.w;}}`;
const SPOTV='varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',SPOTF='varying vec2 vUv;void main(){float d=dot(vUv,vUv);gl_FragColor=vec4(.16,.17,.24,.5*smoothstep(1.,.1,d));}';
const LANDV='varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
const LANDF=`uniform sampler2D map,uWet,uPaper,uDye,uTurf,uGrit,uGrain;uniform vec2 uWorld;uniform float uHigh,uTime,uSnow;uniform vec3 uSeason;varying vec2 vUv;varying vec3 vP;${HAZE}
void main(){vec4 t=texture2D(map,vUv);if(t.a<.01)discard;vec3 mask=texture2D(uWet,vUv).rgb;float wet=mask.r;vec3 c=t.rgb/max(t.a,.001);
 float a=texture2D(uPaper,vP.xz*.5).r,b=texture2D(uPaper,vP.xz*2.7).r,d=distance(vP,uEye);
 float near=1.-smoothstep(5.,30.,d);c*=1.+(a-.5)*.16+(b-.5)*.22*near;if(near>0.&&wet<.5){float g=clamp((c.g-max(c.r*.94,c.b*1.06))*7.,0.,1.);vec3 t1=texture2D(uTurf,vP.xz*.62).rgb,t2=texture2D(uTurf,vP.zx*1.9+.3).rgb,h1=texture2D(uGrit,vP.xz*.9).rgb,h2=texture2D(uGrit,vP.zx*2.3+.4).rgb;c*=mix(vec3(1.),mix(t1*t2*1.22,h1*mix(vec3(1.),h2,.7)*1.16,max(mask.g,1.-g)*.85*(1.-g)),near*mix(.62,.9,g));}c=mix(c*uSeason,c,wet);
 c=mix(c,vec3(.95,.96,.96),uSnow*(1.-wet)*smoothstep(.3,.62,a*.5+b*.2+.2));
 if(mask.b>.3){vec2 cell=vec2(.135,.084),s=vP.xz/cell,w=fwidth(s);s.x+=.5*mod(floor(s.y),2.);vec2 id=floor(s),f=fract(s),e=min(f,1.-f);
  float n=texture2D(uPaper,(id+.5)/256.*7.).r,m=texture2D(uPaper,vP.xz*1.9+n).r,far=1.-smoothstep(9.,34.,d);
  float gap=1.-min(smoothstep(.008,.03+w.x,e.x),smoothstep(.012,.05+w.y,e.y)),lit=(1.-smoothstep(.05,.13+w.y,f.y))*(1.-gap);
  vec3 stone=c*(1.+.34*(n-.5)+.2*(m-.5)*near)*mix(vec3(1.),vec3(.95,1.,1.03),step(.56,n));stone*=1.-gap*.34*far;stone+=lit*.05*near;
  float in1=smoothstep(.5,.6,mask.b),kerb=smoothstep(.3,.38,mask.b)*(1.-in1);c=mix(c,stone,in1*(.35+.65*far));c=mix(c,vec3(.86,.82,.72)*(.86+.3*m),kerb*.8);c*=1.-.3*smoothstep(.06,0.,abs(mask.b-.53))*far;}
 if(wet>.3){vec2 w=vP.xz;float n=texture2D(uPaper,vec2(w.x*.16+uTime*.012,w.y*.62-uTime*.02)).r,m=texture2D(uPaper,vec2(w.x*.41-uTime*.021,w.y*1.3+uTime*.016)).r;
  float line=smoothstep(.57,.6,n*.6+m*.4)-smoothstep(.62,.66,n*.6+m*.4);vec3 e=normalize(uEye-vP);float f=pow(1.-clamp(e.y,0.,1.),3.);
  vec3 s=mix(c,uHaze*.97,f*.55);s+=(m-.5)*.09;s=mix(s,vec3(.93,.96,.9),line*.26);c=mix(c,s,smoothstep(.3,.7,wet));}
 c*=.95+.055*texture2D(uGrain,vP.xz*.86).g+.055*texture2D(uGrain,vP.xz*.21).r;
 vec3 dye=texture2D(uDye,vec2(vP.x/uWorld.x,1.-vP.z/uWorld.y)).rgb;float l=dot(c,vec3(.3,.55,.15));
 c=mix(c,mix(dye*(.42+.78*l),dye,.25),uHigh*.72*(1.-.8*max(mask.g,mask.r)));gl_FragColor=vec4(haze(c,vP),t.a);}`;
const FLAGV=`attribute vec3 dye;uniform float uTime;varying vec2 vUv;varying vec3 vP;varying float vL;void main(){vUv=uv;vec4 p=instanceMatrix*vec4(position,1.);float a=uTime*3.2+p.x*1.9+p.z*2.3-uv.x*4.2;p=modelMatrix*p;p.z+=sin(a)*.085*uv.x;p.y+=cos(a*.7)*.03*uv.x-.05*uv.x*uv.x;vL=.86+.2*cos(a);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
const FLAGF=`uniform sampler2D map;varying vec2 vUv;varying vec3 vP;varying float vL;${HAZE} void main(){vec4 t=texture2D(map,vUv);if(t.a<.5)discard;gl_FragColor=vec4(haze(t.rgb*vL,vP),1.);}`;

function turf(){
  const n=512,c=A.canvas(n),g=c.getContext('2d'),r=rand(41);g.fillStyle='#f4f3ec';g.fillRect(0,0,n,n);g.lineCap='round';
  for(let i=0;i<2600;i++){const x=r()*n,y=r()*n,l=5+r()*15,k=r();g.strokeStyle=k>.55?'rgba(58,86,52,'+(.12+.3*r())+')':k>.2?'rgba(255,255,236,'+(.2+.5*r())+')':'rgba(70,58,40,'+(.1+.22*r())+')';g.lineWidth=.8+r()*1.7;const b=(r()-.5)*9;for(const dx of [0,-n])for(const dy of [0,n]){g.beginPath();g.moveTo(x+dx,y+dy);g.quadraticCurveTo(x+dx+b*.3,y+dy-l*.6,x+dx+b,y+dy-l);g.stroke()}}
  return c;
}
// Trodden earth: pebbles, straw and fine cracks.
function grit(){
  const n=512,c=A.canvas(n),g=c.getContext('2d'),r=rand(97);g.fillStyle='#f1eee6';g.fillRect(0,0,n,n);
  const wrap=(x,y,q,fn)=>{for(const dx of [-n,0,n])for(const dy of [-n,0,n])if(x+dx+q>0&&x+dx-q<n&&y+dy+q>0&&y+dy-q<n){g.save();g.translate(x+dx,y+dy);fn();g.restore()}};
  for(let i=0;i<70;i++){const q=20+r()*60,d=r()>.5,a=.05+.12*r();wrap(r()*n,r()*n,q,()=>{const h=g.createRadialGradient(0,0,0,0,0,q);h.addColorStop(0,d?'rgba(120,98,70,'+a+')':'rgba(255,252,240,'+a*2+')');h.addColorStop(1,'rgba(120,98,70,0)');g.fillStyle=h;g.fillRect(-q,-q,2*q,2*q)})}
  for(let i=0;i<900;i++){const q=1.2+r()*r()*6,a=r()*3,l=r();wrap(r()*n,r()*n,q*2,()=>{g.rotate(a);g.fillStyle='rgba(60,48,38,.34)';g.beginPath();g.ellipse(.8,1.2,q*1.15,q*.8,0,0,7);g.fill();g.fillStyle=l>.6?'#fbf8ee':l>.25?'#d9d2c2':'#b5ab98';g.beginPath();g.ellipse(0,0,q,q*.68,0,0,7);g.fill()})}
  g.lineCap='round';for(let i=0;i<150;i++){const a=r()*6.3,l=6+r()*16;wrap(r()*n,r()*n,l,()=>{g.rotate(a);g.strokeStyle=r()>.5?'rgba(226,200,130,.6)':'rgba(84,66,48,.32)';g.lineWidth=.8+r();g.beginPath();g.moveTo(-l/2,0);g.quadraticCurveTo(0,(r()-.5)*5,l/2,0);g.stroke()})}
  return c;
}
// A spray of leaves cut from the painted trees of the map, so the wood seen from
// above and the tree you walk under share one brush. The season adds its color.
function crown(T,style){
  const c=A.dabs(5,style==='plum'?'round':style),n=c.width,g=c.getContext('2d',{willReadFrequently:true}),art=W.biomes,from={round:[1215,372,270,150],plum:[700,392,200,150]}[style];
  let d=g.getImageData(0,0,n,n);
  if(from&&art?.naturalWidth)try{
    const k=art.naturalWidth/1536,q=A.canvas(n),h=q.getContext('2d');h.drawImage(art,from[0]*k,from[1]*k,from[2]*k,from[3]*k,0,0,n,n);const p=h.getImageData(0,0,n,n).data;let sum=0,m=0;
    for(let i=0;i<p.length;i+=4)if(p[i+3]>200){sum+=p[i]*.3+p[i+1]*.55+p[i+2]*.15;m++}
    if(m>n*n*.3){const mean=sum/m;for(let i=0;i<p.length;i+=4){const l=p[i]*.3+p[i+1]*.55+p[i+2]*.15,o=p[i+3]>120;for(let b=0;b<3;b++)d.data[i+b]=o?max(0,min(255,(l+(p[i+b]-l)*.3)/mean*196)):150;if(!o)d.data[i+3]=0}}
  }catch(e){/* the plain brush will do */}
  d=d.data;for(let i=0;i<d.length;i+=4)if(d[i+3]<8)d[i]=d[i+1]=d[i+2]=170;
  const t=new T.DataTexture(new Uint8Array(d.buffer),n,n,T.RGBAFormat);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.flipY=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
/* ---- trees, people and boats as shared models ---- */
function treeModel(T,kind){
  const k=new W.Kit(),leaf={pos:[],nor:[],uv:[],col:[],shade:[],idx:[]},r=rand(kind.length*31+kind.charCodeAt(1)),bark=kind==='bamboo'?'#8aa05a':'#5d4b3b';
  const card=(x,y,z,w,h,turn,tip,n)=>{const c=cos(turn),s=sin(turn),b=leaf.pos.length/3;for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const px=u*w/2,py=v*h/2*cos(tip),pz=v*h/2*sin(tip);leaf.pos.push(x+px*c+pz*s,y+py,z+pz*c-px*s);leaf.nor.push(...n);leaf.uv.push((u+1)/2,(v+1)/2);leaf.col.push(1,1,1);leaf.shade.push(1)}leaf.idx.push(b,b+1,b+2,b,b+2,b+3)};
  const cloud=(x,y,z,q,n)=>{for(let i=0;i<n;i++){const a=r()*6.28,e=(r()-.35)*1.9,d=q*.42,nx=cos(a)*cos(e),ny=sin(e),nz=sin(a)*cos(e);card(x+nx*d,y+ny*d*.8,z+nz*d,q*1.25,q*1.05,a+PI/2+(r()-.5),(r()-.5)*.8,[nx*.8,ny*.7+.35,nz*.8])}};
  if(kind==='pine'){k.cyl(0,0,0,.055,.03,.9,5,{col:bark,cap:false});for(const [y,q,x] of [[.55,.42,.16],[.72,.4,-.15],[.9,.36,.06],[1.08,.25,0]])for(let i=0;i<4;i++){const a=i*1.57+y*4;card(x+cos(a)*q*.24,y,sin(a)*q*.24,q*1.5,q*.8,a,1.1,[cos(a)*.3,.85,sin(a)*.3])}}
  else if(kind==='bamboo'){for(let i=0;i<4;i++){const a=i*1.6,x=cos(a)*.13,z=sin(a)*.13;k.cyl(x,0,z,.017,.012,1.1,4,{col:bark,cap:false});for(let j=0;j<3;j++)card(x+(r()-.5)*.18,.62+j*.22,z+(r()-.5)*.18,.42,.4,r()*3,(r()-.5)*.6,[cos(a)*.5,.6,sin(a)*.5])}}
  else if(kind==='willow'){k.cyl(0,0,0,.07,.045,.62,5,{col:bark,cap:false});for(let i=0;i<11;i++){const a=i/11*6.28,d=.3+.07*r();card(cos(a)*d,.62+.12*r(),sin(a)*d,.44,.74,a+PI/2,.12,[cos(a)*.8,.35,sin(a)*.8])}cloud(0,.95,0,.44,5)}
  else{k.cyl(0,0,0,.06,.04,.55,5,{col:bark,cap:false});cloud(-.14,.68,.04,.44,6);cloud(.17,.74,-.05,.42,6);cloud(.02,.95,.02,.4,6)}
  const g=new T.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new T.Float32BufferAttribute(a,s));f('position',leaf.pos,3);f('normal',leaf.nor,3);f('uv',leaf.uv,2);f('color',leaf.col,3);f('shade',leaf.shade,1);g.setIndex(leaf.idx);
  return {wood:k.geometry('plain'),leaf:g};
}
function person(soldier){
  const k=new W.Kit(),o={low:.75};
  k.cyl(0,0,0,.036,.027,.07,7,{col:'#ffffff',cap:false,...o});k.cyl(0,.066,0,.029,.021,.045,7,{col:'#ffffff'});
  k.piece('plain',b=>k.sheet(b,(u,v)=>{const a=u*2*PI,q=.0165*sin(PI*v);return [q*sin(a),.126-.0165*cos(PI*v),q*cos(a)]},7,5,1,1,'#e2b795'));
  for(const g of [-1,1])k.bar([[g*.026,.1,0],[g*.037,.075,.012],[g*.03,.055,.026]],.013,.013,{col:soldier?'#e9e9e9':'#ffffff'});
  if(soldier){k.cyl(0,.131,0,.0195,.006,.018,7,{col:'#4b5358'});k.cyl(.036,0,.03,.0035,.0035,.25,4,{col:'#6b4d33',cap:false});k.cyl(.036,.25,.03,.007,.001,.03,4,{col:'#dfe3e2'});k.box(-.034,.035,.032,.045,.062,.008,{col:'#6a3a2c'})}
  else{k.cyl(0,.137,0,.011,.009,.014,6,{col:'#2b2622'})}
  return k.geometry('plain');
}
function boat(big){
  const k=new W.Kit(),l=big?2.5:1.35,w=big?.7:.36,h=big?.34:.19,half=u=>w/2*(1-abs(2*u-1)**3.2*.72),top=u=>h*(.72+.5*abs(2*u-1)**2.4);
  k.piece('plain',b=>{for(const g of [1,-1])k.sheet(b,(u,v)=>{const q=g>0?u:1-u;return [g*mix(.45,1,v)*half(q),top(q)*v-.04,(q-.5)*l*-1*mix(.9,1,v)]},10,2,1,.3,'#8b6a4b',(u,v)=>.7+.3*v)});
  k.piece('plain',b=>{const n=10;for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n,z=q=>-(q-.5)*l,y=h*.62;k.face(b,[[-half(u),y,z(u)],[half(u),y,z(u)],[half(v),y,z(v)],[-half(v),y,z(v)]],[[0,0],[.1,0],[.1,.1],[0,.1]],'#b99a6e')}});
  for(const g of [-1,1])k.bar(Array.from({length:9},(_,i)=>{const u=i/8;return [g*half(u),top(u)-.05,-(u-.5)*l]}),.03,.05,{col:'#6a4c36'});
  const mast=(z,H,W0)=>{k.cyl(0,h*.5,z,.018,.012,H,5,{col:'#6b4f38'});k.piece('plain',b=>{for(const g of [1,-1])k.sheet(b,(u,v)=>[(g>0?u-.5:.5-u)*W0+.06,h*.5+H*(.28+.66*v)+.02*sin(u*PI),z+.035+.1*sin(u*PI)*sin(v*PI)+(g>0?.004:-.004)],4,5,1,1,'#e8dcbb',(u,v)=>.86+.14*((v*5|0)%2))});for(let i=0;i<5;i++)k.bar([[-W0/2+.06,h*.5+H*(.28+.66*i/4),z+.05],[.06,h*.5+H*(.28+.66*i/4),z+.15],[W0/2+.06,h*.5+H*(.28+.66*i/4),z+.05]],.012,.014,{col:'#7a5b3f'})};
  if(big){let y=h*.62,W0=w*.82,L0=1.35;for(let i=0;i<3;i++){k.box(0,y,-.15,W0,.24,L0,{mat:'plain',col:['#a5815a','#8f6f4f','#a5815a'][i],top:'#c2a67a'});k.merlons(-W0/2+.03,-.15+L0/2-.03,W0/2-.03,-.15+L0/2-.03,y+.24,{col:'#7c5d43',size:.09,gap:.06,h:.07,t:.03});y+=.24;W0*=.78;L0*=.72}mast(.72,1.5,.72)}
  else{k.roof(0,h*.62+.15,-.2,w*.8,.55,.1,{kind:'gable',mat:'plain',col:'#a08a5c',fine:2,lift:0});mast(.2,.95,.5)}
  return k.geometry('plain');
}

/* ---- all of them together ---- */
class Cities{
  constructor(map){
    const T=this.T=map.T;this.map=map;this.sites=[];this.low=0;this.gone=false;
    const tex=(c,wrap=true)=>{const t=new T.CanvasTexture(c);if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=min(map.small?2:8,map.r.capabilities.getMaxAnisotropy());return t};this.tex=tex;
    this.shared={uTime:{value:0},uHaze:{value:new T.Color('#d8dccb')},uFar:{value:new T.Vector2(1e5,2e5)},uEye:{value:map.cam.position},uSun:{value:new T.Vector3(...SUN).normalize()},uPaper:{value:tex(A.paper())},uGrain:{value:(()=>{const b=new Uint8Array(4*65536),r=rand(40);for(let i=0;i<b.length;i++)b[i]=r()*255;const t=new T.DataTexture(b,256,256);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})()},uRes:{value:new T.Vector2(1,1)},uW:{value:1},uSnow:{value:0}};
    this.models={};this.sky=null;this.owners='';
    for(const id of Object.keys(LOOKS)){const p=map.scn.provinces.find(p=>p.id===id);if(p)this.sites.push(new Site(id,p,map))}
  }
  *raise(s){
    s.id==='luoyang'?luoyang(s):xiangyang(s);s.clear();yield;
    yield* this.solid(s);yield;yield* this.land(s);yield;yield* this.living(s);yield;
    s.ready=true;
  }
  site(id){return this.sites.find(s=>s.id===id&&s.ready)}
  // How much this spot belongs to one of these cities, 0 to 1.
  near(x,z){let n=0,who=null;for(const s of this.sites){if(!s.ready)continue;const d=hypot(x-s.p.x,z-s.p.y),v=1-ease((d-30)/34);if(v>n){n=v;who=s}}this.who=who;return n}
  wash(map,o={}){const T=this.T,L=o.look||LOOKS.xiangyang;return new T.ShaderMaterial({uniforms:{...this.shared,map:{value:map},uLight:{value:new T.Vector3(...L.light)},uShade:{value:new T.Vector3(...L.shade)},uCut:{value:o.cut||0},uSway:{value:o.sway||0}},defines:o.indoor?{INDOOR:1}:{},vertexShader:VERT,fragmentShader:WASH,vertexColors:true,side:o.both?T.DoubleSide:T.FrontSide})}
  ink(){const T=this.T;return this.inked??=new T.ShaderMaterial({uniforms:{...this.shared,uInk:{value:new T.Color('#4b3226')}},vertexShader:INKV,fragmentShader:INKF,side:T.BackSide})}
  *solid(s){
    const T=this.T,g=s.group=new T.Group();g.position.set(s.p.x,LAND,s.p.y);g.visible=false;this.map.scene.add(g);s.mats={};s.town=new T.Group();g.add(s.town);
    s.fine=[];s.inner=[];s.lines=[];const look=s.look,lamp={light:[1.12,.9,.64],shade:[.7,.52,.4]};
    for(const key of Object.keys(s.kit.parts).sort((a,b)=>/[~^]/.test(a)-/[~^]/.test(b))){
      const [,mat,kind]=key.match(/^([^~^]+)([~^]?)/),geo=s.kit.geometry(key);geo.computeBoundingSphere();
      const map=this.models[mat==='bay'?mat+s.id:mat]??=this.tex(A.surface(mat,s.look.bay)),m=new T.Mesh(geo,s.mats[mat+(kind==='^'?kind:'')]??=this.wash(map,{look:kind==='^'?lamp:look,indoor:kind==='^'}));s.town.add(m);
      const put=(q,ink)=>{if(kind==='~'){q.ink=ink;s.fine.push(q)}else if(kind==='^')s.inner.push(q);q.visible=!kind};put(m);
      yield;if(!/door|eave|soffit|floor|coffer|sign|rug|screen|shop/.test(mat)&&!(kind==='^'&&mat==='bay')){const o=new T.Mesh(geo,this.ink());o.renderOrder=-1;s.town.add(o);put(o,true);if(!kind)s.lines.push(o)}
    }
    footing(s);yield;
    // Roofs the camera must clear.
    const n=s.grid=new Float32Array(96*96);for(const b of s.kit.blocks){const q=hypot(b.w,b.d)/2;for(let j=floor((b.z-q+48));j<=b.z+q+48;j++)for(let i=floor(b.x-q+48);i<=b.x+q+48;i++){if(i<0||j<0||i>95||j>95)continue;const x=i-47.5-b.x,z=j-47.5-b.z,u=x*b.c-z*b.s,v=x*b.s+z*b.c;if(abs(u)<b.w/2+.5&&abs(v)<b.d/2+.5)n[j*96+i]=max(n[j*96+i],b.h)}}
    s.triangles=s.kit.triangles;s.detail=s.kit.count(k=>/[~^]/.test(k));s.kit.parts={};s.kit.hard=[];
  }
  *land(s){
    const T=this.T,[c,m]=yield* paintLand(s,this.map.small?1024:2048),n=this.map.small?64:96,geo=new T.PlaneGeometry(2*R,2*R,n,n);geo.rotateX(-PI/2);const p=geo.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,s.y(p.getX(i),p.getZ(i))+.05);geo.computeBoundingSphere();
    const map=new T.CanvasTexture(c);map.premultiplyAlpha=true;map.anisotropy=min(this.map.small?2:8,this.map.r.capabilities.getMaxAnisotropy());
    s.earth=new T.ShaderMaterial({uniforms:{...this.shared,map:{value:map},uWet:{value:new T.CanvasTexture(m)},uTurf:{value:this.models.turf??=this.tex(turf())},uGrit:{value:this.models.grit??=this.tex(grit())},uDye:{value:this.map.tex},uWorld:{value:new T.Vector2(this.map.scn.map.w,this.map.scn.map.h)},uHigh:{value:1},uSeason:{value:new T.Vector3(1,1,1)}},vertexShader:LANDV,fragmentShader:LANDF,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const mesh=new T.Mesh(geo,s.earth);mesh.renderOrder=-3;s.group.add(mesh);
  }
  *living(s){
    const T=this.T,g=s.town,o=new T.Object3D(),plain=this.models.plain??=this.tex(A.surface('plain')),col=new T.Color();
    /* trees */
    s.leaves=[];const kinds=[...new Set(s.trees.map(t=>t.kind))];
    for(const kind of kinds){
      const list=s.trees.filter(t=>t.kind===kind),m=this.models['tree'+kind]??=treeModel(T,kind),style=kind==='pine'?'needle':kind==='willow'||kind==='bamboo'?'hang':'round',dab=this.models['dab'+(kind==='plum'?'plum':style)]??=crown(T,kind==='plum'?'plum':style);
      const wood=new T.InstancedMesh(m.wood,this.trunk??=this.wash(plain),list.length),leaf=new T.InstancedMesh(m.leaf,this['leaf'+(kind==='plum'?'plum':style)+s.id]??=this.wash(dab,{look:s.look,cut:.4,sway:.02,both:true}),list.length);
      list.forEach((t,i)=>{o.position.set(t.x,s.y(t.x,t.z),t.z);o.rotation.set(0,t.t,0);o.scale.setScalar(t.s);o.updateMatrix();wood.setMatrixAt(i,o.matrix);leaf.setMatrixAt(i,o.matrix);leaf.setColorAt(i,col.set('#fff'))});
      for(const q of [wood,leaf]){q.frustumCulled=false;g.add(q)}s.leaves.push({kind,list,leaf,wood});yield;
    }
    /* grass and reeds along the last stretch of the road */
    const tufts=[],gate=s.gates.find(g=>g.main);for(let i=0;i<5200&&tufts.length<(this.map.small?260:760);i++){const x=(s.r()-.5)*22,z=gate.z+1+s.r()*15;if(s.wet(x,z,-.05)||[...s.roads,...s.streets].some(q=>toLine(x,z,q.line)<q.w/2+.06)||!s.free(x,z,.1,.1)&&inside(x,z,s.wall))continue;const bank=s.wet(x,z,.5);const edge=s.roads.some(q=>toLine(x,z,q.line)<q.w/2+.5);if(!bank&&s.r()>(edge?.9:.02))continue;tufts.push([x,z,bank?.17+.2*s.r():.05+.08*s.r(),bank])}
    {const m=this.models.tuft??=(()=>{const b={pos:[],nor:[],uv:[],col:[],shade:[],idx:[]};for(let i=0;i<3;i++){const a=i*1.05,c=cos(a)*.5,q=sin(a)*.5,n=b.pos.length/3;for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){b.pos.push(u*c,v,u*q);b.nor.push(0,1,0);b.uv.push((u+1)/2,1-v*.98);b.col.push(1,1,1);b.shade.push(.72+.28*v)}b.idx.push(n,n+1,n+2,n,n+2,n+3)}const g=new T.BufferGeometry(),f=(k,a,q)=>g.setAttribute(k,new T.Float32BufferAttribute(a,q));f('position',b.pos,3);f('normal',b.nor,3);f('uv',b.uv,2);f('color',b.col,3);f('shade',b.shade,1);g.setIndex(b.idx);return g})();
      const blade=this.models.blade??=(()=>{const c=A.canvas(64),q=c.getContext('2d'),r=rand(9);q.lineCap='round';for(let i=0;i<26;i++){const x=8+r()*48,l=26+r()*36,b=(r()-.5)*26,v=150+round(r()*105);q.strokeStyle='rgb('+v+','+v+','+v+')';q.lineWidth=1.6+r()*1.6;q.beginPath();q.moveTo(x,0);q.quadraticCurveTo(x+b*.2,l*.6,x+b,l);q.stroke()}return this.tex(c,false)})();
      const k=s.grass=new T.InstancedMesh(m,this.wash(blade,{look:s.look,cut:.35,sway:.05,both:true}),tufts.length),tone=s.id==='luoyang'?['#b4a658','#9fa257','#c5b06a']:['#7f9f5b','#8fae6a','#6f9460'];
      tufts.forEach(([x,z,h,bank],i)=>{o.position.set(x,.03,z);o.rotation.set(0,s.r()*6,0);o.scale.set(h*.8,h,h*.8);o.updateMatrix();k.setMatrixAt(i,o.matrix);k.setColorAt(i,col.set(tone[i%3]).multiplyScalar(bank?1.05:1.2))});k.frustumCulled=false;g.add(k)}
    yield;
    /* people, guards */
    const body=(key,n,mat)=>{const m=new T.InstancedMesh(this.models[key],mat,n);m.frustumCulled=false;g.add(m);return m};
    this.models.folk??=person(false);this.models.guard??=person(true);this.cloth??=this.wash(plain);
    s.near=this.figures(s,'folk',72);s.kneel=this.figures(s,'kneel',s.court.length);s.riders=this.figures(s,'rider',s.paths.filter(p=>p.kind==='rider').length);s.carts=this.figures(s,'cart',s.paths.filter(p=>p.kind==='cart').length);yield;
    {const q=new T.PlaneGeometry(1,1);q.rotateX(-PI/2);const m=s.spots=new T.InstancedMesh(q,this.spotted??=new T.ShaderMaterial({vertexShader:SPOTV,fragmentShader:SPOTF,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),220);m.frustumCulled=false;m.renderOrder=-2;m.count=0;g.add(m)}
    const dyes=s.id==='luoyang'?['#b5503a','#c99a53','#e2d3ae','#6f7f86','#8b5b46','#d6b98a']:['#7d9a94','#8a7f66','#cfc8ae','#5f7480','#9a8468','#a8b49b'];
    const F=W.figures;for(const p of s.guards)p.kind='soldier';for(const p of [...s.paths,...s.idle,...s.guards,...s.court]){p.kind??='folk';p.c??=s.r();const o=F.outfit(p,p.c*57|0),q=(p.c*331.7)%1;p.wear=o.wear;p.hold=o.hold;p.coat=new T.Color(o.dye||dyes[floor(p.c*dyes.length)]);p.sash=new T.Color(o.sash||(p.kind==='rider'?F.COATS[floor(q*F.COATS.length)]:F.SASH[floor(q*F.SASH.length)]));p.size=p.kind==='ruler'?1.16:p.kind==='folk'&&q>.93?.66:.95+.13*((p.c*17.3)%1);if(p.size<.7){p.wear=[p.wear[0],q>.965?F.P.buns:F.P.knot,0,0];p.hold=0}}
    s.folk=body('folk',s.paths.length+s.idle.length,this.cloth);s.folk.setColorAt(0,col);
    s.guards.sort((a,b)=>!!a.camp-!!b.camp);s.army=s.guards.length;s.troop=body('guard',s.guards.length,this.cloth);s.troop.setColorAt(0,col);
    /* boats */
    s.fleet=[];for(const big of [false,true]){const list=s.boats.filter(b=>b.big===big);if(!list.length)continue;this.models['boat'+big]??=boat(big);const m=body('boat'+big,list.length,this.cloth);list.forEach((b,i)=>m.setColorAt(i,col.set('#fff')));const ink=body('boat'+big,list.length,this.ink());s.fleet.push({list,meshes:[m,ink]})}
    yield;
    /* flags: the cloth carries the kingdom, nothing else does */
    const pole=new W.Kit();pole.cyl(0,0,0,.022,.014,1,5,{col:'#4b382b'});const cloth=new T.PlaneGeometry(1,1,7,3);cloth.translate(.5,-.5,0);
    s.poles=new T.InstancedMesh(pole.geometry('plain'),this.cloth,s.flags.length);s.banner=new T.ShaderMaterial({uniforms:{...this.shared,map:{value:null}},vertexShader:FLAGV,fragmentShader:FLAGF,side:T.DoubleSide});s.cloths=new T.InstancedMesh(cloth,s.banner,s.flags.length+s.hang.length);s.hang.forEach((h,i)=>{o.rotation.set(0,0,0);o.position.set(h.p[0]-h.w/2,h.p[1],h.p[2]);o.scale.set(h.w,h.h,.2);o.updateMatrix();s.cloths.setMatrixAt(s.flags.length+i,o.matrix)});
    s.flags.forEach((f,i)=>{o.rotation.set(0,0,0);o.position.set(f.x,f.y,f.z);o.scale.set(1,f.h,1);o.updateMatrix();s.poles.setMatrixAt(i,o.matrix);s.poles.setColorAt(i,col.set('#fff'));o.position.set(f.x+.015,f.y+f.h*.97,f.z);o.scale.set(f.w,f.h*.52,1);o.updateMatrix();s.cloths.setMatrixAt(i,o.matrix)});for(const m of [s.poles,s.cloths]){m.frustumCulled=false;g.add(m)}
    /* hearth smoke and, by the river, mist */
    const puff=this.models.puff??=(()=>{const c=A.canvas(64),q=c.getContext('2d'),h=q.createRadialGradient(32,32,0,32,32,32);h.addColorStop(0,'rgba(255,255,255,.9)');h.addColorStop(.5,'rgba(255,255,255,.35)');h.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=h;q.fillRect(0,0,64,64);return this.tex(c,false)})();
    s.puffs=[];for(const at of s.smokes.slice(0,9))for(let i=0;i<4;i++){const m=new T.Sprite(new T.SpriteMaterial({map:puff,color:0xf2eee2,transparent:true,opacity:0,depthWrite:false,fog:false}));g.add(m);s.puffs.push({m,at,i})}
    s.lamps=s.glows.map(([x,y,z,q])=>{const m=new T.Sprite(new T.SpriteMaterial({map:puff,color:0xffa544,transparent:true,opacity:.5,depthWrite:false,fog:false,blending:T.AdditiveBlending}));m.position.set(x,y,z);m.scale.setScalar(q);m.visible=false;g.add(m);return m});
    s.mists=[];if(s.look.mist>.5)for(const [x,z,w,h] of [[-24,8,18,3],[-31,-4,20,3.4],[-22,22,15,2.6],[16,30,16,2.4],[-6,-18,20,1.5],[12,-13,14,1.4],[-36,16,18,3.4]]){const m=new T.Sprite(new T.SpriteMaterial({map:puff,color:0xf1f2e6,transparent:true,opacity:.3,depthWrite:false,fog:false}));m.position.set(x,s.rise(x,z)*.35+.9,z);m.scale.set(w,h,1);g.add(m);s.mists.push({m,x})}
    this.crowd(s,0);
  }
  // A mesh of figures that can walk, with its ink outline.
  figures(s,kind,n){
    if(!n)return null;const T=this.T,F=W.figures,g=(this.models['fig'+kind]??=F[kind]()).clone(),make=(k,size)=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*size),size);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);return a};
    const wear=make('wear',4),gait=make('gait',4),sash=make('sash',3),skin=(line)=>new T.ShaderMaterial({uniforms:{...this.shared,map:{value:this.models.plain},uLight:{value:new T.Vector3(...s.look.light)},uShade:{value:new T.Vector3(...s.look.shade)},uCut:{value:0},uInk:{value:new T.Color('#4b3226')}},defines:{OUTLINE:line?1:0},vertexShader:FIGURE,fragmentShader:line?INKF:WASH,vertexColors:true,side:line?T.BackSide:T.FrontSide});
    const mesh=new T.InstancedMesh(g,skin(false),n),ink=new T.InstancedMesh(g,skin(true),n);mesh.setColorAt(0,new T.Color());ink.instanceMatrix=mesh.instanceMatrix;ink.instanceColor=mesh.instanceColor;
    for(const m of [mesh,ink]){m.frustumCulled=false;m.count=0;s.town.add(m)}mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    return {n,count:0,mesh,ink,wear,gait,sash,put(p,matrix,step,amp,roll=0){if(this.count>=n)return false;const i=this.count++;mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,p.coat);wear.setXYZW(i,...p.wear);gait.setXYZW(i,step,amp,roll,p.hold||0);sash.setXYZ(i,p.sash.r,p.sash.g,p.sash.b);return true},
      done(){mesh.count=ink.count=this.count;this.count=0;if(mesh.count)for(const a of [mesh.instanceMatrix,mesh.instanceColor,wear,gait,sash])a.needsUpdate=true}};
  }
  crowd(s,t){
    const o=this.o??=new this.T.Object3D(),low=this.low,eye=this.map.cam.position,strolling=this.map.walk>.05,grow=ease((112-(this.high||0))/34),ex0=eye.x-s.p.x,ez0=eye.z-s.p.y,spot=s.spots,sd=-atan2(-SUN[2],-SUN[0]);let far=0,troop=0,spots=0;
    const shade=(x,y,z,w,l,turn=sd,push=.4)=>{if(spots>=220)return;o.position.set(x+cos(turn)*l*push,y+.012,z-sin(turn)*l*push);o.rotation.set(0,turn,0);o.scale.set(l*1.25,1,w);o.updateMatrix();spot.setMatrixAt(spots++,o.matrix)};
    // People step round you as you pass.
    const apart=(x,z,r)=>{const a=x-ex0,b=z-ez0,d=hypot(a,b)||1e-4;return strolling&&d<r?[ex0+a/d*mix(d,r,.9),ez0+b/d*mix(d,r,.9)]:[x,z]};
    const ring=[];
    const stand=(p,x,y,z,turn,step,amp)=>{
      if(!p.fixed)[x,z]=apart(x,z,.23);const q=hypot(x-ex0,z-ez0),k=p.size*(low>.5?clamp((q-(strolling?.06:3))*9):1)*grow;if(k<.01)return;
      const close=q<7&&low>.3;if(q<24&&low>.2)shade(x,y,z,.085*k,.2*k);
      o.position.set(x,y,z);o.rotation.set(0,turn,0);o.scale.setScalar(k);o.updateMatrix();
      if(close){ring.push([q,p,o.matrix.clone(),step,amp]);return}
      if(p.kind==='soldier'){s.troop.setMatrixAt(troop,o.matrix);s.troop.setColorAt(troop++,p.coat)}else{s.folk.setMatrixAt(far,o.matrix);s.folk.setColorAt(far++,p.coat)}
    };
    s.paths.forEach((p,i)=>{let u=(p.u+p.v*t)%p.l;if(u<0)u+=p.l;let j=1;while(j<p.at.length-1&&p.at[j]<u)j++;const a=p.line[j-1],b=p.line[j],l=p.at[j]-p.at[j-1]||1,f=(u-p.at[j-1])/l,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,x=mix(a[0],b[0],f)-dz*p.o,z=mix(a[1],b[1],f)+dx*p.o,y=.055+this.deck(s,x,z),turn=atan2(dx,dz)+(p.v<0?PI:0),v=abs(p.v),run=p.v*t+p.u,way=p.v<0?-run:run;
      if(p.kind==='rider'||p.kind==='cart'){const m=p.kind==='rider'?s.riders:s.carts,[X,Z]=apart(x,z,p.kind==='rider'?.26:.34),k=p.size*grow*(low>.5?clamp((hypot(X-ex0,Z-ez0)-(strolling?.1:3.2))*6):1);if(k<.01)return;if(low>.2){shade(X,y,Z,.13*k,.3*k,turn-PI/2,0);if(p.kind==='cart')shade(X-sin(turn)*.19,y,Z-cos(turn)*.19,.2*k,.3*k,turn-PI/2,0)}o.position.set(X,y,Z);o.rotation.set(0,turn,0);o.scale.setScalar(k);o.updateMatrix();m.put(p,o.matrix,way/.2*2*PI,.75,way/(.52*W.figures.TALL));return}
      const amp=clamp(v/.13,.4,1);stand(p,x,y,z,turn,way/(.145*amp)*2*PI+i,amp)});
    const inside=low>.5&&s.hallAt&&hypot(s.hallAt[0]-ex0,s.hallAt[2]-ez0)<24;for(const m of s.inner)m.visible=inside;s.kneel.mesh.visible=s.kneel.ink.visible=inside;for(const g of s.lamps){g.visible=inside;if(inside)g.material.opacity=.5+.07*sin(t*7+g.position.x*9)+.05*sin(t*11.3)}
    if(inside){for(const p of s.court){o.position.set(p.x,p.y,p.z);o.rotation.set(0,p.t+.05*sin(t*.3+p.c*20),0);o.scale.setScalar(p.size);o.updateMatrix();s.kneel.put(p,o.matrix,PI/2+.5*sin(t*.7+p.c*30),.1)}s.kneel.done()}
    for(const p of s.idle)if(p.y===undefined||inside)stand(p,p.x,p.y??.055+this.deck(s,p.x,p.z),p.z,p.t+.12*sin(t*.5+p.c*9),PI/2+.3*sin(t*.9+p.c*20),.12);
    for(let i=0;i<s.army;i++){const p=s.guards[i];stand(p,p.x,.055+this.deck(s,p.x,p.z),p.z,p.t,PI/2,.05)}
    ring.sort((a,b)=>a[0]-b[0]);let traced=0;for(const [q,p,m,step,amp] of ring){if(s.near.put(p,m,step,amp)){if(q<3.6)traced++}else if(p.kind==='soldier'){s.troop.setMatrixAt(troop,m);s.troop.setColorAt(troop++,p.coat)}else{s.folk.setMatrixAt(far,m);s.folk.setColorAt(far++,p.coat)}}
    s.folk.count=far;s.troop.count=troop;for(const m of [s.folk,s.troop])if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
    for(const m of [s.near,s.riders,s.carts])m?.done();s.near.ink.count=min(s.near.ink.count,traced);spot.count=spots;if(spots)spot.instanceMatrix.needsUpdate=true;
    for(const {list,meshes} of s.fleet){list.forEach((b,i)=>{o.position.set(b.x,.02+.02*sin(t*1.1+b.p),b.z+.05*sin(t*.3+b.p));o.rotation.set(.015*sin(t*.9+b.p),b.t,.03*sin(t*.8+b.p));o.scale.setScalar(1);o.updateMatrix();for(const m of meshes)m.setMatrixAt(i,o.matrix)});for(const m of meshes)m.instanceMatrix.needsUpdate=true}
    for(const p of s.puffs){const k=(t*.12+p.i/4+p.at[0])%1;p.m.position.set(p.at[0]+k*.7,p.at[1]+k*1.9,p.at[2]);p.m.scale.setScalar(.16+k*.75);p.m.material.opacity=.3*sin(PI*k)}
    for(const q of s.mists)q.m.position.x=q.x+1.2*sin(t*.05+q.x);
  }
  deck(s,x,z){for(const q of s.decks){const dx=q.b[0]-q.a[0],dz=q.b[1]-q.a[1],l=dx*dx+dz*dz,u=((x-q.a[0])*dx+(z-q.a[1])*dz)/l;if(u>-.03&&u<1.03&&abs((x-q.a[0])*dz-(z-q.a[1])*dx)/sqrt(l)<q.w)return q.y(clamp(u))}return 0}
  // Colours that follow the campaign: the owner's flags and the season's leaves.
  dress(game){
    if(!game)return;const T=this.T,season=game.s.turn%4;
    for(const s of this.sites){if(!s.ready)continue;const f=game.F[this.map.own(s.id)],mine=f.id===game.s.player,key=f.id+season+mine;if(s.dressed===key)continue;s.dressed=key;
      const c=A.canvas(128,96),g=c.getContext('2d');g.fillStyle=W.sealInk(f);g.fillRect(0,0,128,96);g.clearRect(112,0,16,14);g.clearRect(112,38,16,14);g.clearRect(112,80,16,16);g.strokeStyle='#f6e7c0';g.lineWidth=5;g.strokeRect(7,7,98,82);W.factionPin(g,56,48,25,{...f,color:'#f6e7c0'},false);s.banner.uniforms.map.value?.dispose();s.banner.uniforms.map.value=new T.CanvasTexture(c);
      const tone=new T.Color(),warm=new T.Color(['#f2c9c4','#ffffff','#d98d4a','#a9a79c'][season]);
      for(const {kind,list,leaf} of s.leaves){const set=s.look.trees[kind]||s.look.trees.leaf;list.forEach((t,i)=>{tone.set(set[floor(t.c*set.length)]);if(kind==='leaf'&&season!==1){if(season===0&&t.c>.84)tone.set(t.c>.92?'#e9bdb8':'#e3cbbd');else if(season)tone.lerp(warm,season===2?.35+.5*t.c:.6)}if(kind==='plum'&&season!==0)tone.set(season===2?'#c98a52':season===3?'#9a948a':'#83994f');if(kind==='willow'&&season>1)tone.lerp(warm,.4);tone.multiplyScalar(1.12);leaf.setColorAt(i,tone)});leaf.instanceColor.needsUpdate=true}
      s.earth.uniforms.uSeason.value.set(...[[1,1.02,.97],[.95,1.03,.9],[1.06,.97,.82],[.97,.97,1]][season]);this.shared.uSnow.value=season===3?.55:0;
      s.army=s.guards.length-(mine?0:s.guards.filter(q=>q.camp).length);
    }
  }
  // Painted distance, only ever seen once the camera drops to the horizon. A
  // third of the circle is painted and repeated, so the ridges stay fine.
  horizon(s){
    const T=this.T,L=s.look,X=2048,Y=640,foot=Y-70,c=A.canvas(X,Y),g=c.getContext('2d'),n=noise(31),h=g.createLinearGradient(0,0,0,foot);h.addColorStop(0,L.sky[0]);h.addColorStop(.6,L.sky[1]);h.addColorStop(1,L.sky[2]);g.fillStyle=h;g.fillRect(0,0,X,Y);
    for(let i=0;i<54;i++){const x=(n(i*3.1,2,1)*.9+.5)*X,y=96+(n(i*1.7,8,1)*.6+.5)*(foot-246),w=90+260*abs(n(i*2.3,4,1));for(const d of [-X,0,X]){const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(255,252,240,.34)');q.addColorStop(.6,'rgba(255,252,240,.14)');q.addColorStop(1,'rgba(255,252,240,0)');g.save();g.translate(x+d,y);g.scale(w,w*(.1+.22*abs(n(i*1.3,6,1))));g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()}}
    const base=paint(L.hills),haze=paint(L.haze),ring=(x,k,o)=>{const u=x/X*2*PI;return n(cos(u)*k+o,sin(u)*k+o,5)};
    for(let layer=0;layer<4;layer++){const t=layer/3,col=base.map((v,i)=>round(255*mix(haze[i],v,.22+.4*t))),tall=(s.id==='xiangyang'?[196,168,112,56]:[74,58,38,20])[layer],y=x=>foot-tall*(.12+1.5*max(0,ring(x,1.6+layer*1.1,layer*9+4)+.3)+.34*abs(ring(x,7+layer*3,layer)));
      g.beginPath();g.moveTo(0,foot+4);for(let x=0;x<=X;x+=2)g.lineTo(x,y(x));g.lineTo(X,foot+4);g.closePath();const q=g.createLinearGradient(0,foot-tall,0,foot);q.addColorStop(0,'rgb('+col+')');q.addColorStop(1,L.haze);g.fillStyle=q;g.fill();
      g.beginPath();for(let x=0;x<=X;x+=2)g.lineTo(x,y(x));g.strokeStyle='rgba(52,66,66,'+(.07+.13*t)+')';g.lineWidth=1;g.stroke();
      g.strokeStyle='rgba(52,66,66,'+(.03+.07*t)+')';for(let x=6;x<X;x+=5+abs(n(x,layer,1))*9){const top=y(x),d=tall*.34*abs(n(x*.7,5,1));g.beginPath();g.moveTo(x,top+2);g.quadraticCurveTo(x+3,top+d*.6,x+(n(x,9,1))*9,top+d);g.stroke()}}
    g.fillStyle=L.haze;g.fillRect(0,foot-1,X,Y-foot+1);
    const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;map.repeat.x=3;const q=1500*2*PI/3/X,m=new T.Mesh(new T.CylinderGeometry(1500,1500,Y*q,60,1,true),new T.MeshBasicMaterial({map,side:T.BackSide,depthWrite:false,depthTest:false,fog:false}));m.geometry.translate(0,Y*q/2-(Y-foot)*q,0);
    m.renderOrder=-20;m.frustumCulled=false;m.visible=false;this.map.scene.add(m);
    /* and the sky goes on overhead */
    const cap=new T.Mesh(new T.ConeGeometry(1502,900,60,1,true),new T.MeshBasicMaterial({color:L.sky[0],side:T.BackSide,depthWrite:false,depthTest:false,fog:false}));cap.position.y=Y*q-(Y-foot)*q+448;cap.renderOrder=-21;cap.frustumCulled=false;m.add(cap);
    const e=A.canvas(512,256),b=e.getContext('2d'),r=b.createRadialGradient(150,110,0,150,110,62);r.addColorStop(0,'rgba(214,92,58,.9)');r.addColorStop(.93,'rgba(208,84,52,.82)');r.addColorStop(1,'rgba(208,84,52,0)');b.fillStyle=r;b.fillRect(80,40,140,140);b.strokeStyle='#3b4547';b.lineCap='round';for(const [x,y,q] of [[330,92,9],[356,80,7],[372,98,8],[398,88,6],[412,108,7],[344,120,6],[438,96,5]]){b.lineWidth=q*.28;b.beginPath();b.moveTo(x-q,y-q*.3);b.quadraticCurveTo(x-q*.4,y-q*.55,x,y);b.quadraticCurveTo(x+q*.4,y-q*.55,x+q,y-q*.3);b.stroke()}
    const sun=new T.Mesh(new T.PlaneGeometry(620,310),new T.MeshBasicMaterial({map:new T.CanvasTexture(e),transparent:false,alphaTest:0,depthWrite:false,depthTest:false,fog:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor}));sun.position.set(s.id==='luoyang'?-40:-330,s.id==='luoyang'?560:470,-1380);sun.lookAt(0,0,0);sun.renderOrder=-19;sun.frustumCulled=false;m.add(sun);return m;
  }
  // Highest thing under this spot, for the camera to clear.
  roof(x,z){const s=this.who;if(!s)return 0;const a=x-s.p.x+47.5,b=z-s.p.y+47.5,i=floor(a),j=floor(b),f=a-i,g=b-j,at=(i,j)=>i<0||j<0||i>95||j>95?0:s.grid[j*96+i];return max(s.rise(x-s.p.x,z-s.p.y),mix(mix(at(i,j),at(i+1,j),f),mix(at(i,j+1),at(i+1,j+1),f),g))}
  update(view,t,w,h,dpr){
    const s=this.who,low=this.low=view.low;this.high=view.d;const u=this.shared;u.uTime.value=t;u.uRes.value.set(w*dpr,h*dpr);
    u.uW.value=dpr*mix(.36,.7,ease(1-view.d/190));
    for(const q of this.sites){if(!q.ready)continue;const size=q.size*view.px;q.group.visible=q===s||!s||view.d>150;const far=q===s?1-view.near*ease((430-view.d)/240):1;q.town.scale.set(1+.34*far,1+.6*far,1+.34*far);q.earth.uniforms.uHigh.value=q===s?1-view.near*ease((230-view.d)/170):1;for(const l of q.lines)l.visible=size>34;const fine=size>70,lively=view.d<110&&q===s;for(const m of [q.folk,q.troop,q.near.mesh,q.near.ink,q.spots,q.riders?.mesh,q.riders?.ink,q.carts?.mesh,q.carts?.ink])if(m)m.visible=lively;q.grass.visible=view.d<52&&q===s;q.grass.scale.y=max(.01,ease((52-view.d)/20));for(const l of q.leaves)l.leaf.visible=l.wood.visible=view.px>2.4;for(const p of q.puffs)p.m.visible=view.d<120&&q===s;for(const m of q.mists){m.m.visible=view.d<240&&q===s;m.m.material.opacity=.34*ease((240-view.d)/120)*(1-.45*low)}q.poles.visible=fine;const dense=view.d<78&&q===s;if(!dense)for(const m of q.fine)m.visible=false;else{const e=this.map.cam.position,X=e.x-q.p.x,Z=e.z-q.p.y;for(const m of q.fine){const b=m.geometry.boundingSphere,f=max(0,hypot(b.center.x-X,b.center.z-Z)-b.radius);m.visible=low<.5||f<(m.ink?5:17)}}if(!lively)for(const m of q.inner)m.visible=false}
    for(const q of this.sites)if(q.ready){const on=q===s&&view.pitch<.95;if(on&&!q.dome)q.dome=this.horizon(q);if(q.dome){q.dome.visible=on;q.dome.position.copy(this.map.cam.position)}}
    const k=view.near*ease((260-view.d)/150);if(s){u.uHaze.value.set(s.look.haze);u.uFar.value.set(mix(4000,view.d*1.7+26,k),mix(9000,view.d*5+150,k))}else u.uFar.value.set(1e5,2e5);
    this.wild=k;this.map.scene.fog.color.copy(u.uHaze.value);this.map.scene.fog.near=u.uFar.value.x;this.map.scene.fog.far=u.uFar.value.y;
    if(s&&view.d<120)this.crowd(s,t);
  }
  dispose(){this.gone=true;for(const m of Object.values(this.models)){m.dispose?.();m.wood?.dispose();m.leaf?.dispose()}this.shared.uPaper.value.dispose()}
}
// The plan of one city as plain data, for tests and for the art side.
W.layCity=(id,p,map)=>{const s=new Site(id,p,map);id==='luoyang'?luoyang(s):xiangyang(s);s.clear();return s};
W.Cities3D=Cities;W.solidCity=id=>!!LOOKS[id];W.cityLooks=LOOKS;
})(window.WARFARE);
