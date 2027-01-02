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
// Pigments, roof and house profiles and planting are Astra's: pull requests 26 and 28.
const LOOKS={
  xiangyang:{
    // Cool river haze, blue kiln tiles, oxidised ridges and straw in the hamlets.
    name:'襄陽',roofs:['#355866','#506468','#88735d','#6b8987','#686653','#48605b','#918883','#524e51'],ridge:'#83978a',hallRoof:'#345568',thatch:'#b39b6c',gilt:'#c29759',
    wall:'#9d9f8e',wallTop:'#ccc9ae',stone:'#bcbba7',post:'#903d2a',trim:'#593b31',
    gate:{tiers:2,slope:.182,lift:.105,depth:.62},
    house:{slope:.39,lift:.034,hip:.33,court:.14},
    patina:{stain:'#394634',salt:'#c7c8a2',damp:.86},
    bay:{post:'#773c2e',beam:'#573f35',frame:'#432f24',glow:'#efd29a',amber:'#dba96b',gilt:'#c9a05c'},home:{plaster:'#ded5b6',dark:'#4a382e'},
    base:'#a7b590',fields:['#759781','#a2b489','#c5bb87','#85a597','#bdc58c','#7da29b','#a5b586'],wet:.55,bund:'#566e56',
    floor:'#c9b995',street:'#ddcba4',road:'#c9b28e',water:'#689e9f',deep:'#346f73',rock:'#647e78',rockLit:'#d6dcc2',
    light:[1.08,1.045,.95],shade:[.66,.73,.81],haze:'#d5ddcf',sky:['#80a7ad','#bfd1c8','#ece6cd'],hills:'#668985',mist:1,
    trees:{leaf:['#648060','#a2a463','#43745e','#78844a','#a18c53','#58857b'],willow:['#98ad58','#738e4e','#a3af77','#618863'],pine:['#3c6458','#486f5d','#375453','#69805a'],bamboo:['#839c57','#6b904c','#638574']},
    rockMid:'#7fa07c',shoot:'#dfe6b0',peaks:[150,128,84,40],wood:['pines','grove','firs'],
    grass:['#7f9f5b','#8fae6a','#6f9460','#b4a469'],dyes:['#7d9a94','#8a7f66','#cfc8ae','#5f7480','#9a8468','#a8b49b'],lamp:{light:[1.16,1.13,1.02],shade:[.7,.73,.72]},
    tone:{leaf:['#e9efd0','#d2e2c6','#efe6bb','#cfe2d4'],pine:['#dfe9da','#c6d6cc','#e6ecd0'],willow:['#e6eac2','#d3dfb4']}
  },
  luoyang:{
    // Dry loess, smoke-grey tile, iron-rich clay and the dark palace roof.
    name:'洛陽',roofs:['#654d44','#505568','#945f49','#655e67','#897c68','#483e42','#a07e5b','#746855'],ridge:'#908065',hallRoof:'#464356',gold:'#c09952',thatch:'#c2a065',gilt:'#dca65b',
    wall:'#c5a272',wallTop:'#e5c897',stone:'#ddcaa4',post:'#aa3622',trim:'#7d3326',
    gate:{tiers:3,slope:.141,lift:.063,depth:.47},
    house:{slope:.34,lift:.017,hip:.12,court:.32},
    patina:{stain:'#624737',salt:'#e0b57c',damp:.34},
    bay:{post:'#a33c26',beam:'#793626',frame:'#5d2b22',glow:'#f3cf96',amber:'#dfa965',gilt:'#dca65b'},home:{plaster:'#f0d6a4',dark:'#57372b'},
    base:'#c9b77f',fields:['#d5b871','#c29854','#9da669','#dbba86','#a1a86c','#b49560','#ddbc7c'],wet:0,bund:'#897044',
    floor:'#d4b988',street:'#e3c897',road:'#d4b37b',water:'#87a9a3',deep:'#517c81',rock:'#9f8d67',rockLit:'#e2d7ad',
    light:[1.1,1.035,.91],shade:[.75,.68,.68],haze:'#ecdfc0',sky:['#91aabb','#dfd1b9','#f9e6bd'],hills:'#988f74',mist:.35,
    trees:{leaf:['#8d913e','#68804c','#b5944f','#536c43','#9d9c5a','#7a7052'],willow:['#9f9c55','#969344','#7a8f59'],pine:['#3f564b','#587855','#5d6741'],plum:['#d39287','#e7baad','#b57062','#efcfad']},
    rockMid:'#b39f6c',shoot:'#fff0b8',peaks:[84,68,46,24],wood:['grove','pines','grove'],campWide:1.5,
    grass:['#b4a658','#9fa257','#c5b06a','#87704b'],dyes:['#b5503a','#c99a53','#e2d3ae','#6f7f86','#8b5b46','#d6b98a'],lamp:{light:[1.16,.94,.62],shade:[.72,.54,.38]},
    tone:{leaf:['#f0e8bf','#dcdcae','#f2dca8','#d6dab4'],pine:['#e6e0c8','#d2d2b8'],willow:['#ece6ba','#dcd8a8'],plum:['#ffffff','#fff2e6','#f6dcd6']}
  }
};
const WATER=['#3f7677','#639b99','#93bdb4'];                // one water for the map and both cities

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
    this.id=id;this.p=p;this.map=map;this.look=LOOKS[id];this.kit=new W.Kit();this.kit.houseStyle=this.look.house;this.r=rand([...id].reduce((n,c)=>n*31+c.charCodeAt(0),7));this.noise=noise(id.length*97+id.charCodeAt(0));
    this.trees=[];this.paths=[];this.flags=[];this.boats=[];this.smokes=[];this.guards=[];this.idle=[];this.court=[];this.glows=[];this.hang=[];this.held=[];this.streets=[];this.roads=[];this.waters=[];this.ponds=[];this.floors=[];this.hills=[];this.gates=[];this.anchors={};this.decks=[];this.plots=[];this.crops={};this.pools=[];this.peaks=[];this.ready=false;
    for(const line of W.riverLines(map.scn)){const near=Object.assign(line.map(([x,y])=>[x-p.x,y-p.y]),{ws:line.ws,wide:line.wide,silt:line.silt});let a=near.findIndex(([x,z])=>hypot(x,z)<R+16),b=near.findLastIndex(([x,z])=>hypot(x,z)<R+16);if(a<0)continue;a=max(0,a-1);b=min(near.length-1,b+1);
      this.waters.push({line:Object.assign(near.slice(a,b+1),{ws:near.ws.slice(a,b+1),wide:line.wide,silt:line.silt||0}),river:true})}
  }
  // Astra's planting, settled: open sightlines, room between crowns, nothing in water or crops.
  // Trees you can walk up to are built in the round. Woods, banks and hills are painted groves.
  clear(){
    const streets=[...this.roads,...this.streets],kept=[],cells=new Map(),key=(x,z)=>floor(x)*200+floor(z);
    const flanks=this.id==='xiangyang'?
      [['willow',-2.3,15.96,.94],['leaf',-1.8,16.3,.68],['willow',2.1,15.8,.86],
       ['pine',-3.24,10.71,1.05],['willow',2.8,10.96,.85],['bamboo',2.34,11.08,.78],
       ['bamboo',-1.8,11,.62],['leaf',4.86,10.82,.71],['willow',-5.1,10.61,.76]]:
      [['pine',-5.4,19.3,1.1],['leaf',5.6,19.4,1.05],['plum',-6.6,19.7,.84],['plum',6.7,19.6,.91]];
    const state=this.r;this.r=rand(4197);for(const args of flanks)this.tree(...args);this.r=state;
    for(const t of this.trees){
      const clump=CLUMP[t.kind],edge=hypot(t.x,t.z);
      if(edge>R*(clump?.95:.875)||this.wet(t.x,t.z,clump?.3:.055)||this.plots.some(q=>inside(t.x,t.z,q.poly)))continue;
      if(streets.some(q=>toLine(t.x,t.z,q.line)<q.w/2+(clump?.6:.22)))continue;
      let tight=false;for(let i=-1;i<2&&!tight;i++)for(let j=-1;j<2;j++)for(const b of cells.get(key(t.x+i,t.z+j))||[])if((t.x-b.x)**2+(t.z-b.z)**2<(.18*(b.s+t.s))**2)tight=true;
      if(tight)continue;const k=key(t.x,t.z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(t);kept.push(t);
    }
    const reach=t=>!CLUMP[t.kind]&&t.kind!=='poplar'&&!t.paint&&(inside(t.x,t.z,this.wall)||hypot(t.x-this.arrive.x,t.z-this.arrive.z)<7.6);
    this.trees=kept.filter(reach);this.groves=kept.filter(t=>!reach(t));
  }
  // Distance from the edge of a road or a stream; below zero is on it, or in it.
  track(x,z,q){if(!q.line.ws)return toLine(x,z,q.line)-q.w/2;let best=1e9;const l=q.line,w=l.ws;for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));best=min(best,hypot(x-a[0]-t*dx,z-a[1]-t*dz)-mix(w[i-1],w[i],t)/2)}return best}
  hold(x,z,w,d){this.held.push([x-w/2,z-d/2,x+w/2,z+d/2])}
  free(x,z,w,d){const a=x-w/2,b=z-d/2,c=x+w/2,e=z+d/2;return !this.held.some(h=>a<h[2]&&c>h[0]&&b<h[3]&&e>h[1])}
  wet(x,z,gap=0){return this.waters.some(q=>this.track(x,z,q)<gap)||this.ponds.some(q=>{const d=hypot((x-q.x)/q.rx,(z-q.z)/q.rz),g=gap/min(q.rx,q.rz);return d<1+g&&!(q.hole&&d<q.hole/q.rx-g)})}
  rise(x,z){
    let y=0;for(const q of this.hills){const u=(x-q.x)/(q.r*(q.sx||1)),v=(z-q.z)/(q.r*(q.sz||1)),d=u*u+v*v;if(d<1){const n=this.noise(x*.17+q.x,z*.17+q.z,4),ridge=1-abs(this.noise(x*.11+9+q.x,z*.11+q.z,3))*2.1;y=max(y,q.h*(1-d)**1.35*(.62+.42*ridge+.34*n))}}
    return max(0,y);
  }
  // Ground of the shared world under this spot, hills of the city included.
  y(x,z){const q=hypot(x,z);return this.rise(x,z)*(1-ease((q-36)/9))+(q>24?max(0,this.map.at(this.p.x+x,this.p.y+z)-LAND):0)}
  tree(kind,x,z,s=1,paint=false){
    // Preserve the layout RNG, including the subsequent people and shops.
    const size=s*(1.05+this.r()*.5),t=this.r()*6.3,c=this.r();
    const r=rand(round((x+54)*19007+(z+54)*32911+t*4096));
    if(kind==='leaf'&&this.id==='xiangyang'&&abs(x)<15&&r()<.27)kind='bamboo';
    if(kind==='leaf'&&this.id==='luoyang'&&abs(x)<2&&r()<.28)kind='plum';
    const spread=(kind==='pine'?.86:1)*(.74+.51*r());
    const height=(kind==='pine'?1.16:kind==='plum'?.79:1)*(.84+.33*r());
    this.trees.push({kind,x,z,s:size,t,c,spread,height,depth:spread*(.76+.4*r()),
      lean:(r()-.5)*(kind==='willow'?.38:.23),light:.89+.24*r(),paint});
  }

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
    const k=this.kit,r=this.r,L=this.look,roof=L.roofs[floor(r()*L.roofs.length)],poor=r()<.05,pick=poor?{roof:L.thatch,mat:'thatch'}:{roof};
    k.put(x,0,z,turn,()=>{
      const m=mirror?-1:1;k.house(0,-d*.24,w*.84,d*.36,0,{...pick,h:.32+r()*.1});
      if(r()>.25)k.house(m*w*.31,d*.17,d*.42,w*.24,PI/2,{roof:L.roofs[floor(r()*L.roofs.length)],h:.27});
      if(r()>.6)k.house(-m*w*.31,d*.17,d*.4,w*.22,PI/2,{roof:L.roofs[floor(r()*L.roofs.length)],h:.26});
      if(r()>.35){const p=k.to([-m*w*.22,0,d*.2]);this.tree(r()>.62&&this.id==='luoyang'?'plum':r()>.8?'pine':'leaf',p[0],p[2],.5)}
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
  wait(x,z,t,more){const p={x,z,t,c:this.r(),...more};this.idle.push(p);return p}
  wood(kind,x,z,rx,rz,n,s=1){const clump={leaf:'grove',pine:this.look.wood[0]}[kind];if(clump)n=Math.ceil(n/3);for(let i=0;i<n;i++){const a=this.r()*2*PI,q=sqrt(this.r()),u=x+cos(a)*q*rx,v=z+sin(a)*q*rz;if(!this.wet(u,v,.3)&&!this.near(u,v))this.tree(clump||kind,u,v,s)}}
  // A painted mountain standing on the land, w units wide.
  peak(kind,x,z,w,h=1){this.peaks.push({kind,x,z,w,h,c:this.r(),s:1})}
  near(x,z){return this.wall&&inside(x,z,this.wall)||this.roads.some(q=>toLine(x,z,q.line)<q.w*.9+.2)||!this.free(x,z,.3,.3)||this.plots.some(q=>inside(x,z,q.poly))}
}

// What stops a walker, sorted into squares one unit wide.
function footing(s){
    for(const q of [...s.trees,...s.groves])if(hypot(q.x,q.z)<36)s.kit.hard.push([q.x,q.z,.045*q.s,.045*q.s,1,0,-1,1]);
    s.hard=s.kit.hard;s.cells=new Map();s.hard.forEach((h,i)=>{const r=hypot(h[2],h[3])+.08;for(let x=floor(h[0]-r);x<=h[0]+r;x++)for(let z=floor(h[1]-r);z<=h[1]+r;z++){const k=x*1000+z;if(!s.cells.has(k))s.cells.set(k,[]);s.cells.get(k).push(i)}});
}
W.footing=footing;
const s_free=(s,x,z,w,d)=>s.free(x,z,w,d);
/* ---- Xiangyang: a river fortress that bends with the Han ---- */
function xiangyang(s){
  const k=s.kit,r=s.r,L=s.look;
  const wall=s.wall=[[-9,-9.5],[-2,-11],[5,-9.8],[10.2,-4.5],[12,3],[9.5,8.6],[6,9.5],[-6,9.5],[-10,6.5],[-11,-1]];
  s.size=12;s.hills.push({x:-29,z:3,r:12.5,h:5.4,sz:1.15},{x:-25,z:20,r:9.5,h:3.6},{x:-37,z:-13,r:10,h:4},{x:-38,z:22,r:11,h:4.6},{x:22,z:37,r:10,h:3,sx:1.3});
  // The Xian hills and Longzhong in the west, and the ranges north of Fancheng.
  for(const [k,x,z,w,h] of [['karst',-33,-5,15],['karst',-38,7,18],['karst',-29,12,12],['ridge',-35,18,19],['karst',-41,-16,17],['ridge',-26,-33,20],['karst',-12,-40,17],['ridge',6,-43,24],['karst',21,-41,15],['ridge',36,-35,20],['karst',44,-22,14],['karst',-36,31,15],['ridge',30,41,18]])s.peak(k,x,z,w,h);
  s.waters.push({line:bend([[-19,-16.5],[-15.2,-12],[-14.8,-2],[-14,8],[-7.8,13.3],[0,13.55],[8,13.3],[13.4,11.2],[21,7.5]]),w:3.3});
  const side=(a,b,u)=>({x:mix(a[0],b[0],u),z:mix(a[1],b[1],u),t:-atan2(b[1]-a[1],b[0]-a[0])+PI});
  const W1=side(wall[8],wall[9],.5),E1=side(wall[3],wall[4],.5),N1=side(wall[1],wall[2],.5);
  const gates=[{x:0,z:9.5,w:3.3},{x:W1.x,z:W1.z,w:2.3},{x:E1.x,z:E1.z,w:2.3},{x:N1.x,z:N1.z,w:2.3}];
  s.circuit(wall,gates,{h:1.15,t:.95});
  s.gate(0,9.5,0,{w:3.3,main:true,name:'south'});s.gate(W1.x,W1.z,W1.t,{w:2.3,levels:1,name:'west'});s.gate(E1.x,E1.z,E1.t,{w:2.3,levels:1,name:'east'});s.gate(N1.x,N1.z,N1.t,{w:2.3,levels:1,name:'north'});
  wall.forEach(([x,z],i)=>{if(i===6||i===7)return;const river=i===2||i===4;s.tower(x,z,river?.5:.1*i,river?{w:2,h:1.25,storeys:3,s:1.15}:{w:1.5,h:1.2,storeys:1,flag:i%2===0})});
  s.floors.push({poly:wall,col:L.floor});
  const main=[[0,16.4],[0,9.5],[0,3],[-.7,-1.6]],east=[[0,2.6],[6,1.2],[E1.x,E1.z],[15.6,-.9]],west=[[0,2.6],[-5.5,2.2],[W1.x,W1.z],[-16.5,2.6]],north=[[4,1.7],[3.8,-5],[N1.x,N1.z],[1.6,-13.9]];
  s.streets.push({line:main,w:1.15},{line:east,w:.85},{line:west,w:.85},{line:north,w:.75});
  s.roads.push({line:[[0,15.9],[-.4,24],[-3.6,34],[-5.4,45.7],[-6.2,52]],w:1.15},{line:[[1.7,-22],[2.4,-31],[5.7,-45.6],[6.5,-52]],w:1.05},{line:[[-16,2.6],[-18,10],[-16,18],[-7,27],[-2.5,31]],w:.7});
  for(const q of s.streets)for(let i=1;i<q.line.length;i++)for(let j=0;j<=8;j++){const u=j/8;s.hold(mix(q.line[i-1][0],q.line[i][0],u),mix(q.line[i-1][1],q.line[i][1],u),q.w+.15,q.w+.15)}
  // The governor's hall, where Liu Biao once held court.
  const H=[-.7,-5.4];s.hold(H[0],H[1]+.1,7.3,7);
  k.hall(H[0],H[1]-.6,4,1.9,0,{open:'room',bays:7,name:'荊州',room:(k,q)=>warRoom(s,k,q),ground:'plank',tint:'#8f6f50',inner:'#aebdb8',roof:L.hallRoof,ridge:L.ridge,stone:L.stone,post:L.post,levels:2,h:.72,rise:1,base:.3,steps:1});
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
  well(s,-1.1,1.7);for(const [x,z] of [[.72,7.2],[-.7,6.5],[.7,5.3],[-.72,4.6],[-.95,16.5],[-1.2,8.7]])clutter(s,x,z);
  // Everyone else, packed in lots that follow the walls.
  s.pack(-10.6,-10.6,11.8,9.2,1.36,1.24,(a,b)=>inside(a,b,wall)&&toLine(a,b,[...wall,wall[0]])>.72);s.pack(-10.6,-10.6,11.8,9.2,1.02,.8,(a,b)=>inside(a,b,wall)&&toLine(a,b,[...wall,wall[0]])>.66,true);
  // Shade trees in every gap that is left.
  for(let i=0,n=0;i<900&&n<64;i++){const x=(r()-.5)*22,z=(r()-.5)*20;if(!inside(x,z,wall)||toLine(x,z,[...wall,wall[0]])<.9||!s.free(x,z,.34,.34))continue;s.hold(x,z,.7,.7);s.tree(r()>.3?'leaf':r()>.5?'pine':'bamboo',x,z,.58);n++}
  // The bridge and the road camp.
  bridge(s,0,11.5,0,15.65,1.12);
  // Fancheng keeps the other bank.
  const [S0,S1]=across(s,1.65,-11,-1),F=S1-.9,fort=[[-5,F-5.8],[7,F-6.4],[8.6,F-.6],[-3.8,F+.6]];s.held.push([-5.4,F-7,9,F+1]);s.circuit(fort,[{x:1.9,z:F+.04,w:2.2}],{h:.9,t:.75,towers:3});s.gate(1.9,F+.04,-.096,{w:2.2,h:1.05,levels:1,name:'fancheng',hd:.66,rise:.45});
  fort.forEach(([x,z],i)=>s.tower(x,z,.2*i,{w:1.2,h:1,storeys:1,flag:i<2}));s.floors.push({poly:fort,col:L.floor});
  for(let z=F-4.9;z<F-1;z+=1.5)for(let x=-3.4;x<7;x+=1.6)if(abs(x-1.9)>.9)s.lot(x+(r()-.5)*.2,z,1.3,1.15,(r()-.5)*.1,r()>.5);
  k.hall(1.9,F-4.2,2.2,1,0,{roof:L.hallRoof,ridge:L.ridge,stone:L.stone,post:L.post,h:.5,rise:.6,base:.16,fine:4});
  // A bridge of boats across the Han.
  pontoon(s,1.62,S0+.35,1.72,S1-.35);
  // Riverfront: jetties, a stockade in the water, lookouts and the fleet.
  const bank=[[14.2,-9.6],[16.3,-5],[17.2,-.8],[17.5,3.2]];
  k.bar(bank.map(([x,z])=>[x-.3,0,z]),.5,.16,{mat:'brick',col:L.stone});
  for(const [x,z,l] of [[16.4,-5.6,2.3],[17.1,-1,2.7],[17.3,3,2.2]]){k.put(x+l/2-.3,.1,z,0,()=>{k.box(0,0,0,l,.07,.42,{mat:'plain',col:'#a58a66'});for(let i=0;i<5;i++)for(const g of [-1,1])k.cyl(-l/2+.2+i*(l-.4)/4,-.3,g*.18,.03,.03,.48,5,{col:'#5d4733'})});}
  for(let i=0;i<22;i++){const u=i/21,x=mix(20.4,20.9,sin(u*PI)),z=mix(-7.5,5.2,u);k.cyl(x,-.3,z,.045,.02,.85,5,{col:'#70573e'})}
  for(const [x,z] of [[15,-7.8],[16.5,2.9],[16.4,6.2]])lookout(s,x,z);
  s.ship(18.9,-4.1,.15,true);s.ship(18.4,2.1,-.1);s.ship(19.2,2.6,.05);s.ship(19.1,4.4,.2);s.ship(18.4,-6.7,.3);s.ship(-6,-16.9,1.6);s.ship(11,-14.2,1.9);s.anchors.navy=[18.2,1.5,-1];
  for(const [x,z,t] of [[13.7,-4.5,.1],[14.7,4.1,0],[14.8,6,0],[12.9,-6.9,.4]])k.house(x,z,1.5,.62,t+PI/2,{roof:L.roofs[1],h:.36});
  for(const [x,z] of [[-2.7,17.2],[-4.3,16.8],[-3.4,18.8],[-5.5,18.4],[-8.2,16.9],[9.2,16.4],[11,16.9]])k.house(x,z,1.1,.6,(r()-.5)*.5,{roof:r()>.5?L.thatch:L.roofs[2],mat:'thatch',h:.3});
  // Zhuge Liang's cottage at Longzhong, in the hills to the west.
  const c=[-20.6,-2.2],y=s.rise(...c);k.put(c[0],y,c[1],.5,()=>{k.house(0,0,1.3,.7,0,{roof:L.thatch,mat:'thatch',h:.34});k.house(-1.05,.5,.8,.55,1.2,{roof:L.thatch,mat:'thatch',h:.28})});s.wood('bamboo',-21.3,-3.4,2.6,1.7,46,.8);s.wood('bamboo',-19.6,-.2,2,1.2,26,.72);
  const t=[-24.2,16.4];k.put(t[0],s.rise(...t)-.05,t[1],0,()=>{k.box(0,0,0,.9,.1,.9,{col:L.stone});for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.3,.1,b*.3,.035,.035,.5,5,{col:L.post});k.roof(0,.6,0,1.1,1.1,.5,{col:L.roofs[0],ridge:L.ridge,lift:.12})});
  s.wood('bamboo',-15.8,8.5,1.1,5,40,.75);s.wood('bamboo',-12.5,15.8,4.5,1.5,44,.75);
  for(let i=0;i<30;i++){const u=i/29;s.tree('willow',mix(-12.6,-4.5,u)+(r()-.5),15.5+(r()-.5)*.5-4*max(0,.5-u)*.6,.72)}
  for(let i=0;i<12;i++)for(const g of [-1,1])s.tree('willow',mix(4,12.6,i/11),15.5-max(0,i-6)*.12+(g>0?.2:-.1)+r()*.3,.7);
  for(let i=0;i<20;i++){s.tree('willow',mix(-26,-3,i/19),-13.1-3*ease(i/8)*.2+r()*.7-(i<5?2:0),.75);s.tree('willow',mix(22.9,31,i/19)+r(),mix(-6,12,i/19),.75)}
  const C=W.country;C.farm(s,7.2,19.6,.08,{wet:true});C.farm(s,-8.4,20.8,-.12,{wet:true});C.farm(s,15.6,18.2,.2,{wet:true,plough:false});C.farm(s,5.6,29.5,-.05,{wet:true});C.farm(s,-10.5,31.5,.1);
  // The fish pond of the Xi family south of the city, where officials came to drink.
  {const [a,b]=[13.4,27.2];s.hold(a,b,6.4,5);s.ponds.push({x:a,z:b,rx:2.5,rz:1.6});k.put(a-.5,0,b-.1,.3,()=>{for(const u of [-1,1])for(const v of [-1,1])k.cyl(u*.36,-.2,v*.36,.035,.035,.72,6,{col:L.post});k.box(0,.1,0,1,.06,1,{mat:'plank',topMat:'plank',col:'#b08a5c'});k.roof(0,.55,0,1.36,1.36,.5,{col:L.hallRoof,ridge:L.ridge,lift:.1,fine:4});k.cast(0,0,1,1,.8)});s.decks.push({a:[a-.5,b+.2],b:[a-.5,b+1.9],w:.3,y:()=>.15});k.box(a-.5,.06,b+1.05,.44,.05,1.5,{mat:'plank',topMat:'plank',col:'#b08a5c'});k.hall(a+1.2,b-2.3,2,.8,0,{roof:L.roofs[1],ridge:L.ridge,stone:L.stone,post:L.post,h:.45,rise:.5,base:.1,fine:4});for(let i=0;i<11;i++){const q=i*.57;s.tree(i%3?'willow':'plum',a+3.3*cos(q),b+2.3*sin(q),.72)}s.chat(a+.6,b+2.1,3)}
  C.hamlet(s,-4.6,26.6,8,.1);
  hillTrees(s,'pine',420,'leaf');
  s.people([...main.slice(0,3),[-.55,-.85]],26,{wide:.38});s.people([...main.slice(0,1),[0,24],[-3.6,33]],14,{wide:.3});s.people(east,20,{wide:.28});s.people(west,14,{wide:.28});s.people(north,10,{wide:.24});s.people([[1.6,-13],[1.62,S0],[1.72,S1],[1.9,F+1]],9,{wide:.12});s.people([[-6.9,5.45],[-3,5.45]],16,{wide:.22,speed:.05});s.people([[16.9,-5.6],[16.2,-1],[16.8,3]],10,{wide:.2,speed:.1});
  s.people([[0,24],...main],3,{wide:.22,speed:.34,kind:'rider'});s.people([[-4,34],[-.4,24],...main.slice(0,3)],4,{wide:.24,speed:.11,kind:'cart'});s.people(east,2,{wide:.2,speed:.3,kind:'rider'});
  for(let i=0;i<5;i++)for(const j of [0,1]){s.wait(-6.7+i*.85,4.62+j*1.1,0,{shop:TRADE[(i+j*3)%6]});if(r()>.3)s.wait(-6.85+i*.85+r()*.3,5.18+j*1.1,PI)}
  for(const [x,z,n] of [[.5,17.3,3],[-.62,17.9,2],[.42,7.9,3],[-.45,6.4,2],[.48,5.1,4],[-.42,4,3],[.9,2,3],[-1.5,2.1,2],[-.3,.2,3],[2.6,1.5,2]])s.chat(x,z,n);
  s.cast={magistrate:s.wait(.46,16.2,-.5,{role:'magistrate'}),partyA:s.wait(-.3,7.75,.9,{role:'partyA'}),partyB:s.wait(.16,7.95,-1.6,{role:'partyB'}),traveler:s.wait(-.82,1.62,-1.2,{role:'traveler'})};
  s.anchors.guardCity=[-2.9,2.1,9.5];s.anchors.cityWalk=[2.1,.75,16.3];
  camp(s,2.1,16.5);
  s.arrive={x:0,z:9.6,wide:.92,start:[0,16.7]};
}

/* ---- Luoyang: an imperial capital on one axis ---- */
function luoyang(s){
  const k=s.kit,r=s.r,L=s.look,X=13,Z=18;
  const wall=s.wall=[[-X,-Z],[X,-Z],[X,Z],[-X,Z]];s.size=17;
  s.hills.push({x:-12,z:-31,r:9,h:2.2,sx:2.3,sz:.62},{x:17,z:-31.5,r:9,h:1.9,sx:2.2,sz:.6});
  // Mount Mang behind the capital, and the Yellow River country beyond.
  for(const [k,x,z,w] of [['crags',-21,-36,19],['ridge',-7,-38,20],['crags',8,-39,21],['ridge',23,-36,20],['crags',36,-31,18],['ridge',-36,-29,18],['ridge',-43,-12,14],['crags',-43,24,15],['ridge',43,20,15]])s.peak(k,x,z,w);
  const gates=[{x:0,z:Z,w:5.2},{x:-7.6,z:Z,w:2.5},{x:7.6,z:Z,w:2.5},{x:-5,z:-Z,w:2.5},{x:5,z:-Z,w:2.5},...[-5,7].flatMap(z=>[{x:-X,z,w:2.5},{x:X,z,w:2.5}])];
  s.circuit(wall,gates,{h:1.4,t:1.15,mat:'earth',lean:.16,towers:2.9});
  s.gate(0,Z,0,{w:5.2,d:1.9,h:1.55,ways:[[-1.5,.74,.84],[0,.95,1.06],[1.5,.74,.84]],levels:2,hw:3.9,hd:1,rise:.72,main:true,name:'south',mat:'earth'});
  for(const g of [-1,1]){que(s,g*4.1,Z+1.5,1);s.gate(g*7.6,Z,0,{w:2.5,levels:1,mat:'earth',h:1.5,name:g<0?'southwest':'southeast'});s.gate(g*5,-Z,PI,{w:2.5,levels:1,mat:'earth',h:1.5,name:g<0?'northwest':'northeast'});for(const z of [-5,7])s.gate(g*X,z,g*PI/2,{w:2.5,levels:1,mat:'earth',h:1.5,name:(g<0?'west':'east')+(z<0?'-upper':'-lower')})}
  for(const a of [-1,1])for(const b of [-1,1])s.tower(a*X,b*Z,0,{w:2.1,h:1.5,storeys:2,s:1.1});
  s.floors.push({poly:wall,col:L.floor});
  const [S0,S1]=across(s,0,Z+5,1),main=[[0,S0-1],[0,Z],[0,-1.4]],cross=z=>[[-X-4,z],[X+4,z]];
  s.streets.push({line:main,w:2.3,grand:true},{line:cross(7),w:1.05},{line:[[-X-4,-5],[-7.9,-5]],w:1},{line:[[7.9,-5],[X+4,-5]],w:1},{line:[[-7.6,Z],[-7.6,-16.5]],w:.9},{line:[[7.6,Z],[7.6,-16.5]],w:.9},{line:[[-X+1,-.6],[X-1,-.6]],w:1.1},{line:[[-12,13],[12,13]],w:.7});
  s.roads.push({line:[[0,S0-.6],[0,S1+1],[4.2,45.8],[5.2,52]],w:1.5},{line:[[0,24.6],[-6,24.9],[-15,24.4],[-26,20],[-34,10]],w:.9},{line:[[0,24.6],[6,24.9],[16,24.6],[27,21],[36,12]],w:.9},{line:[[-X-3,7],[-24,6.6],[-37,1.4],[-52,0]],w:1.1},{line:[[X+3,7],[25,6.6],[38,1.4],[52,0]],w:1.1},{line:[[5,-Z-1],[5,-26],[.8,-39],[0,-52]],w:.9});
  s.hold(0,8.6,3.7,21);for(const z of [7,-.6])s.hold(0,z,26,1.35);for(const g of [-1,1]){s.hold(g*7.6,0,1.15,36);s.hold(g*10.5,-5,6,1.3);s.hold(g*10,13,8.5,.95);s.hold(g*3.6,13,5.5,.95)}
  // The palace city.
  const px=7,pz=-16.6,pf=-1.8;s.hold(0,(pz+pf)/2,15,pf-pz+.5);const red={h:.72,col:'#b64a34',cap:L.roofs[0]};
  s.fence(-px,pf,-px,pz,red);s.fence(px,pz,px,pf,red);s.fence(-px,pz,px,pz,red);for(const g of [-1,1])s.fence(g*px,pf,g*2.5,pf,red);s.fence(-px,-5.2,-1.5,-5.2,red);s.fence(px,-5.2,1.5,-5.2,red);
  const royal={roof:L.hallRoof,ridge:L.gold,stone:L.stone,post:L.post};
  k.put(0,0,pf,0,()=>{k.arch(5,.95,1.2,{mat:'plain',col:'#b94d36',top:L.stone,ways:[[-1.3,.56,.66],[0,.72,.78],[1.3,.56,.66]],lean:.04})});
  k.put(0,.95,pf,0,()=>k.hall(0,0,4,.8,0,{...royal,base:.05,h:.52,rise:.66,levels:2,over:.34}));
  for(const g of [-1,1])que(s,g*3.5,pf+1.4,.94,'#b94d36');
  k.hall(0,-5.2,3,1,0,{...royal,open:'through',bays:5,base:.16,h:.6,rise:.66,steps:1});
  k.hall(0,-9.6,7,2.5,0,{...royal,open:'room',name:'嘉德殿',room:(k,q)=>throne(s,k,q),tint:'#8c7f78',inner:'#fff0d2',base:.27,terraces:3,h:.98,rise:1.35,levels:2,over:.62,steps:3,fine:6,kind:'hip',bays:11,upper:.5});s.anchors.cityHall=[0,4.9,-9.6];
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
  // The long avenue from the river: stone lamps, standards, and two pairs of watch pavilions.
  for(let z=Z+1.5;z<S0-1.6;z+=1.5)for(const g of [-1,1])stoneLamp(s,g*1.42,z);
  for(const g of [-1,1]){que(s,g*3.9,Z+9,.62);for(let z=Z+2.2;z<S0-1.4;z+=3)s.flags.push({x:g*1.86,y:0,z,h:1.05,w:.36});for(let z=Z+2.9;z<S0-1;z+=1.5)s.tree((z*2|0)%3?'plum':'pine',g*(2.5+.3*r()),z,.56,true)}
  // A gate across the avenue inside the walls, the second of four before the throne.
  k.put(0,0,8.15,0,()=>{k.arch(3.5,.9,.95,{mat:'plain',col:'#b94d36',top:L.stone,ways:[[0,1,.76]],lean:.04});k.put(0,.9,0,0,()=>k.hall(0,0,2.9,.62,0,{...royal,base:.04,h:.46,rise:.56,levels:2,over:.3}))});for(const g of [-1,1])s.fence(g*1.7,8.15,g*6.95,8.15,{h:.5,col:'#b64a34',cap:L.roofs[0]});
  // The bridge of boats over the Luo, and the road beyond it.
  pontoon(s,0,S0-.5,0,S1+.5,1.3);
  // Outside the walls: the observatory and the Hall of Light, the South Market by the water, villages and farms.
  const C=W.country;C.observatory(s,-9.4,28.4);C.ringHall(s,10.2,29.2);C.market(s,-5.2,22.2,0,stall,4);C.market(s,6,22.2,0,stall,4);
  C.hamlet(s,-15.8,21.6,9);C.hamlet(s,17.4,21.8,9);C.hamlet(s,18.4,2.6,8,PI/2);C.hamlet(s,5.6,S1+3.4,7);C.hamlet(s,-7,S1+4,7);
  C.farm(s,-20.6,30.6,.1);C.farm(s,20.4,29.6,-.06);C.farm(s,21.6,11.6,-.1);C.farm(s,22.4,-8.6,.06);C.farm(s,-21.8,12.6,.1);C.farm(s,-20.8,-8.4,-.08);C.farm(s,-20.2,-18.6,.04,{plough:false});C.farm(s,20.8,-19.4,0,{plough:false});
  for(let i=0;i<24;i++)for(const g of [-1,1])s.tree('willow',g*(2.6+i*1.5+r()),S0+.1-.25*r()-(abs(i-4)<2?1.2:0),.72);
  s.wood('leaf',-27,2,4,7,26,.7);s.wood('leaf',28,-1,4,7,30,.7);hillTrees(s,'pine',150,'leaf');
  s.people(main,54,{wide:.95});s.people([[0,S0-1],[0,S1+1],[2,46]],20,{wide:.34});s.people([[0,24.6],[-6,24.9],[-15,24.4]],10,{wide:.26});s.people([[0,24.6],[6,24.9],[16,24.6]],10,{wide:.26});s.people(cross(7),30,{wide:.36});for(const g of [-1,1]){s.people([[g*7.6,Z],[g*7.6,-16]],16,{wide:.3});s.people([[g*8.5,2.7],[g*12,2.7]],12,{wide:.3,speed:.05})}s.people([[-3,-6.32],[3,-6.32]],10,{wide:.5,speed:.05});
  s.people(main,6,{wide:.6,speed:.36,kind:'rider'});s.people(main,5,{wide:.7,speed:.12,kind:'cart'});s.people(cross(7),3,{wide:.3,speed:.3,kind:'rider'});s.people(cross(7),2,{wide:.3,speed:.11,kind:'cart'});
  for(let i=0;i<4;i++)for(const g of [-1,1])for(let j=0;j<3;j++){s.wait(g*(8.95+i*.9),1.94+j,0,{shop:TRADE[(i+j*2)%6]});if(r()>.35)s.wait(g*(8.95+i*.9)+.12,2.5+j,PI)}
  for(const [x,z,n] of [[1.5,Z+3,3],[-1.5,Z+1.7,2],[.9,Z+1.5,3],[-.8,15.4,3],[1,13.9,4],[-.95,11.8,2],[.85,10.2,3],[-.9,8.3,4],[1,6.2,3],[-1,4.5,3],[.8,2.6,2],[-.6,.9,3],[1.9,.3,3]])s.chat(x,z,n,.14);
  s.cast={magistrate:s.wait(.5,Z+2.35,-.35,{role:'magistrate'}),partyA:s.wait(-.42,16.35,.9,{role:'partyA'}),partyB:s.wait(.06,16.5,-1.5,{role:'partyB'}),traveler:s.wait(6.12,13.1,-1.3,{role:'traveler'})};
  s.anchors.guardCity=[-4.1,3,Z+1.5];s.anchors.cityWalk=[2.6,.75,Z+2.9];camp(s,9.6,Z+1.7);
  s.arrive={x:0,z:Z+.2,wide:1.3,start:[0,Z+3.1]};
}

const PLANS={xiangyang,luoyang},CLUMP={grove:1,pines:1,firs:1};

/* ---- what fills a street ---- */
function jar(k,x,z,s=1,col='#8a5a3c'){k.cyl(x,0,z,.035*s,.055*s,.05*s,8,{col,cap:false});k.cyl(x,.05*s,z,.055*s,.03*s,.05*s,8,{col,cap:false,low:1});k.cyl(x,.1*s,z,.036*s,.038*s,.014*s,8,{col:'#5d3b28'})}
function fruit(k,x,y,z,col,n=7,q=.022){for(let i=0;i<n;i++){const a=i*2.4,d=q*.95*sqrt(i);k.piece('plain',b=>k.sheet(b,(u,v)=>{const e=u*2*PI,f=sin(PI*v)*q;return [x+d*cos(a)+f*sin(e),y+q*.9-q*cos(PI*v)+(i?0:q*.8),z+d*sin(a)+f*cos(e)]},6,3,1,1,col,(u,v)=>.7+.3*v))}}
const TRADE=['grain','wine','horse','books','smith','silk'],CLOTH={wine:0,horse:1,grain:2,silk:3,smith:5,books:7};
function wares(k,kind,y,w,d){
  const n=3,at=i=>-w/2+w*(i+.5)/n,name=TRADE[kind%6];
  for(let i=0;i<n;i++){const x=at(i);
    if(name==='grain'){if(i===1)for(const e of [-1,1]){k.cyl(x+e*.03,y,e*.03,.03,.04,.05,8,{col:'#b88e50'});fruit(k,x+e*.03,y+.045,e*.03,e>0?'#e8ddc0':'#c9a75a',5,.014)}else for(let j=0;j<4;j++)k.cyl(x+(j%2-.5)*.06,y,(j>>1)*.07-.035,.026,.034,.075,7,{col:['#d9c79c','#cdb684','#e2d3ab','#cbb583'][j]})}
    else if(name==='silk')for(let j=0;j<6;j++)k.box(x+(j%3-1)*.042,y+.032*floor(j/3),0,.036,.03,d*.84,{col:['#a53a2e','#2f5f68','#d8a94c','#e9dec2','#5b7a4e','#6d3f63'][(j+i*2)%6]});
    else if(name==='wine')k.put(x,y,0,0,()=>{const J=[[-.048,-.035,.5,'#7c4a32'],[.006,-.045,.56,'#9a6a45'],[.054,-.02,.46,'#5f4034'],[-.03,.045,.42,'#8a5a3c'],[.035,.05,.5,'#6a4636']];for(const [a,b,z,c] of J){jar(k,a,b,z,c);k.cyl(a,.1*z,b,.03*z,.026*z,.02*z,7,{col:'#b53a2c'})}});
    else if(name==='books')for(let j=0;j<5;j++){const Y=y+.016+(j>2?.027:0),z=(j>2?j-3.5:j-1)*.04;k.put(x,Y,z,PI/2,()=>{k.piece('plain',b=>k.sheet(b,(u,v)=>{const a=u*2*PI;return [.014*cos(a),.014*sin(a),(v-.5)*.11]},8,1,1,1,j%2?'#e9dcb6':'#d9c698'));k.box(0,-.006,.06,.012,.012,.012,{col:'#6a3a26'});k.box(0,-.006,-.06,.012,.012,.012,{col:'#6a3a26'});k.box(0,-.0145,0,.03,.029,.012,{col:'#9a2f26'})})}
    else if(name==='smith'){if(i===0)for(let j=0;j<4;j++){k.box(x-.05+j*.034,y,0,.012,.006,d*.8,{col:'#c9d0d0'});k.box(x-.05+j*.034,y,d*.3,.022,.012,.012,{col:'#a97e3a'});k.box(x-.05+j*.034,y,d*.38,.012,.012,.05,{col:'#4b2f22'})}
      // Helmets and shields at their true size: a helmet is 26 cm across, a shield 80.
      else if(i===1)for(let j=0;j<5;j++){const X=x+(j%3-1)*.042+(j>2?.021:0),Z=j>2?.045:-.02,Y=y+.002;k.cyl(X,Y,Z,.0145,.0125,.012,10,{col:'#56616a',cap:false});k.cyl(X,Y+.012,Z,.0125,.0035,.011,10,{col:'#6d7a80'});k.cyl(X,Y+.023,Z,.003,.001,.01,5,{col:'#a53a2e'});k.cyl(X,Y,Z,.0155,.0155,.003,10,{col:'#a97e3a',cap:false})}
      else for(let j=0;j<3;j++)k.put(x,y+.009*j,0,.3*j,()=>{k.cyl(0,0,0,.041,.039,.007,14,{col:j%2?'#8a3a2c':'#a04a34',top:'#b5563c'});if(j===2)k.cyl(0,.007,0,.012,.003,.006,9,{col:'#c9a04a'})})}
    // Saddles on their blankets, and coils of rope.
    else if(i===1)for(const [a,b] of [[-.03,-.03],[.035,.03]])for(let j=0;j<3;j++)k.cyl(x+a,y+j*.007,b,.026-.002*j,.026-.002*j,.007,11,{col:j%2?'#c3a468':'#a98a52'});
    else{k.box(x,y,0,.062,.012,.085,{col:i%4?'#9a2f26':'#2f5a60',lean:.002});k.box(x,y+.012,0,.04,.014,.05,{col:'#6b3f28',lean:.006});for(const e of [-1,1])k.box(x,y+.02,e*.024,.03,.02,.007,{col:'#4b2c1e',lean:.003})}}
}
function hangCloth(k,x,y,z,kind,w=.11,h=.2){const i=CLOTH[kind],u=i%4/4,v=i>3?0:.5;k.box(x,y,z,w+.05,.012,.012,{col:'#4e3a2c'});for(const e of [1,-1])k.piece('shop',b=>k.face(b,[[x-e*w/2,y-h,z+e*.002],[x+e*w/2,y-h,z+e*.002],[x+e*w/2,y,z+e*.002],[x-e*w/2,y,z+e*.002]],[[u,v],[u+.25,v],[u+.25,v+.5],[u,v+.5]],'#ffffff',[.92,.92,1,1]))}
function stall(s,x,z,turn,i){const k=s.kit,c=['#b5503a','#3f6a70','#d2a255','#7b8f58','#8a4a5a'][i%5],kind=TRADE[i%6];s.kit.put(x,0,z,turn,()=>k.close(()=>{
  k.box(0,0,0,.5,.13,.2,{col:'#94704a',top:'#b08a5c'});
  k.light(()=>{for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.27,0,b*.15+.02,.011,.01,b>0?.33:.37,5,{col:'#5b4636',cap:false});
    // A striped cloth that sags between its poles.
    for(let j=0;j<8;j++)k.piece('plain',b=>{const f=(u,v)=>{const X=(j+u)/8-.5;return [X*.66,.375-.055*v-.022*sin(PI*(X+.5))-.02*sin(PI*v),-.19+.46*v]};k.sheet(b,(u,v)=>f(u,1-v),1,4,1,1,j%2?c:'#efe2c2');k.sheet(b,(u,v)=>{const p=f(1-u,1-v);return [p[0],p[1]-.004,p[2]]},1,4,1,1,j%2?c:'#efe2c2',()=>.62);k.face(b,[[((j)/8-.5)*.66,.27,.272],[((j+1)/8-.5)*.66,.27,.272],[((j+1)/8-.5)*.66,.305,.27],[((j)/8-.5)*.66,.305,.27]],[[0,0],[.1,0],[.1,.1],[0,.1]],j%2?c:'#efe2c2')});
    wares(k,i,.13,.48,.19);jar(k,.34,.08,1);k.box(-.34,0,.04,.1,.1,.1,{col:'#9a7349',lean:.004});k.cyl(.33,0,.19,.012,.01,.52,5,{col:'#4e3a2c',cap:false});hangCloth(k,.33,.5,.2,kind,.12,.21)})}));
  const q=.24;s.wait(x-q*sin(turn),z-q*cos(turn),turn,{shop:kind});s.kit.put(x,0,z,turn,()=>{s.kit.cast(0,0,.6,.4,.3);if(kind==='horse')k.close(()=>{for(const [X,c,t] of [[-.5,'#7a4a2e',.25],[-.76,'#c9b79a',-.1]])k.put(X,0,-.04,t,()=>{k.light(()=>W.figures.stand(k,false,c));k.hull(0,0,0,.05,.16,.17)})})});
  const a=x+.34*sin(turn),b=z+.34*cos(turn);if(s.r()>.35)s.wait(a+.2*cos(turn),b-.2*sin(turn),turn+PI-.4)}
function shopSign(s,x,z,side,i){const k=s.kit;k.put(x,0,z,side?0:PI/2,()=>k.close(()=>k.light(()=>{const g=side||1;k.cyl(0,0,0,.013,.011,.5,5,{col:'#4e3a2c'});k.box(-g*.07,.46,0,.17,.014,.014,{col:'#4e3a2c'});const u=i%4/4,v=(i>>2)%2?0:.5;for(const e of [1,-1])k.piece('shop',b=>k.face(b,[[-g*.08-e*.055,.235,e*.002],[-g*.08+e*.055,.235,e*.002],[-g*.08+e*.055,.45,e*.002],[-g*.08-e*.055,.45,e*.002]],[[u,v],[u+.25,v],[u+.25,v+.5],[u,v+.5]],'#ffffff',[.9,.9,1,1]))})))}
function well(s,x,z){const k=s.kit;k.put(x,0,z,.3,()=>k.close(()=>{k.cyl(0,0,0,.13,.125,.1,10,{col:'#b9b3a2',mat:'brick'});k.light(()=>{k.cyl(0,.09,0,.095,.095,.013,10,{col:'#26353a'});for(const g of [-1,1])k.cyl(g*.15,0,0,.014,.012,.36,5,{col:'#6a5038'});k.cyl(0,.27,0,.02,.02,.05,6,{col:'#8d6b46'});k.cover(0,.35,0,.48,.34,.13,{kind:'gable',col:s.look.roofs[1],fine:2,lift:0});k.cyl(.19,0,.06,.032,.04,.06,7,{col:'#a07a4a'})})}));s.chat(x,z,2,.26)}
function clutter(s,x,z){const k=s.kit,r=s.r;k.put(x,0,z,r()*3,()=>k.close(()=>{k.box(0,0,0,.13,.11,.11,{col:'#9b7448',lean:.004});k.light(()=>{k.box(.03,.11,.0,.1,.085,.09,{col:'#87623c',lean:.004});jar(k,.14,.04,1.15);jar(k,.13,-.07,.85,'#6d7f76');for(let i=0;i<3;i++)k.cyl(-.13,.0+i*.0,-.05+i*.06,.04,.046,.09,7,{col:['#d9c79c','#cbb583','#e0d2ac'][i]});k.cyl(-.02,0,.12,.05,.062,.07,9,{col:'#b38b4f',cap:false});fruit(k,-.02,.05,.12,'#8fa54a',6,.02)})}))}

/* ---- the two halls ---- */
// Both are built in place, so you walk in from the yard. Front is +z.
function inHall(s,k){const o=k.at.at(-1),spin=atan2(o.s,o.c);return {world:(x,y,z)=>k.to([x,y,z]),person(list,more,x,y,z,t){const p=k.to([x,y,z]),q={...more,x:p[0],y:p[1],z:p[2],t:t+spin,c:more.c??s.r()};list.push(q);return q},thing(x,y,z,more){const p=k.to([x,y,z]);(s.things??=[]).push({x:p[0],y:p[1],z:p[2],...more})}}}
function lampTree(s,k,at,x,z,y,col='#a58745',q=.62){k.cyl(x,y,z,.055,.03,.025,8,{col:'#6f5a2e'});k.light(()=>{k.cyl(x,y,z,.011,.009,.4,6,{col:'#8a6f38'});for(let i=0;i<5;i++){const a=i*2.5,d=i===4?0:.085,Y=y+.2+i*.05;k.bar([[x,Y-.03,z],[x+d*cos(a),Y,z+d*sin(a)]],.008,.008,{col:'#8a6f38'});k.cyl(x+d*cos(a),Y,z+d*sin(a),.014,.024,.012,7,{col});k.cyl(x+d*cos(a),Y+.012,z+d*sin(a),.009,.001,.03,5,{col:'#ffe9a8'})}});s.glows.push([...at.world(x,y+.34,z),q])}

// Luoyang: the emperor's hall. Gold, black lacquer and yellow silk, all on one axis.
function throne(s,k,{w,d,h,gw}){
  const back=-d/2,gold='#e0ae4c',black='#2c211e',at=inHall(s,k);
  s.hallAt=at.world(0,0,0);s.throneAt=at.world(0,.42,back+.3);
  k.indoors(()=>{
    const U=(d-.7)/.5;k.light(()=>k.piece('rug',b=>k.face(b,[[-.24,.004,d/2+.03],[.24,.004,d/2+.03],[.24,.004,back+.74],[-.24,.004,back+.74]],[[0,0],[0,1],[U,1],[U,0]],'#ffffff')));
    /* black lacquer columns, each with a gold dragon winding up it */
    const m=3;for(const g of [-1,1])for(let i=0;i<m;i++)for(const z of [-d*.16,d*.27]){const x=g*(.6+i*(w/2-.78)/(m-1));k.cyl(x,0,z,.09,.075,.05,10,{col:gold});k.cyl(x,.05,z,.056,.05,h-.05,12,{col:black,cap:false,low:.9});
      k.light(()=>{const n=22,P=i=>{const a=i/n*PI*5*g,y=.1+(h-.3)*i/n;return [x+.061*sin(a),y,z+.061*cos(a)]};for(let i=0;i<n;i++){const [a,b,c]=P(i),[e,f,q]=P(i+1);k.bar([[a,b,c],[e,f,q]],.026,.026,{col:i%2?gold:'#c98e32'})}k.box(P(n)[0],P(n)[1],P(n)[2],.05,.045,.05,{col:gold,lean:.008});for(const y of [h-.16,h-.07])k.cyl(x,y,z,.066,.066,.02,12,{col:gold,cap:false})})}
    k.light(()=>{for(const z of [-d*.16,d*.27])k.box(0,h-.09,z,w,.07,.06,{col:'#3d2420',bottom:true});for(let x=-w/2+.5;x<w/2;x+=.95)k.box(x,h-.05,0,.05,.04,d,{col:'#50302a',bottom:true})});
    /* three steps up to the throne */
    for(const [q,y,D,c] of [[2.3,0,.76,'#6b2b22'],[1.72,.055,.6,'#7c3428'],[1.16,.11,.44,'#8d3d2e']]){k.box(0,y,back+D/2,q,.055,D,{col:c,top:'#a8563c'});k.light(()=>k.bar([[-q/2,y+.05,back+D],[q/2,y+.05,back+D]],.016,.013,{col:gold}))}
    /* a gold screen with two dragons and the sun */
    const H=.66;k.box(0,.165,back+.05,1.3,H,.03,{col:'#4b1a14'});k.light(()=>{k.piece('dragon',b=>k.face(b,[[-.63,.175,back+.068],[.63,.175,back+.068],[.63,.155+H,back+.068],[-.63,.155+H,back+.068]],[[0,0],[1,0],[1,1],[0,1]],'#ffffff'));for(const g of [-1,0,1])k.box(g*.42,.165+H,back+.05,.2,.05,.034,{col:gold,lean:.01});
      for(const g of [-1,1]){k.cyl(g*.72,.0,back+.05,.03,.026,h-.14,8,{col:gold,cap:false})}});
    /* the seat */
    k.box(0,.165,back+.2,.38,.05,.2,{col:black,top:gold});k.light(()=>{k.box(0,.215,back+.115,.38,.18,.02,{col:gold,lean:.012});k.box(0,.235,back+.127,.3,.12,.014,{col:'#e7c558'});k.box(0,.39,back+.115,.14,.045,.024,{col:gold,lean:.014});for(const g of [-1,1]){k.box(g*.18,.215,back+.2,.024,.055,.18,{col:gold});k.box(g*.18,.265,back+.285,.036,.034,.036,{col:gold,lean:.006})}k.box(0,.215,back+.2,.3,.016,.16,{col:'#d9a93c',lean:.006})});
    at.person(s.court,{kind:'ruler',dye:'#c9952e'},0,.225,back+.215,0);
    /* two attendants with tall round fans */
    for(const g of [-1,1]){at.person(s.idle,{kind:'folk',role:'attendant',fixed:true,still:true},g*.34,.165,back+.13,0);k.light(()=>{const x=g*.43,z=back+.16;k.cyl(x,.165,z,.008,.007,.34,5,{col:'#6a3a26',cap:false});for(const [r,c,o] of [[.1,'#8e2b24',0],[.083,gold,.004],[.06,'#2f6a66',.008],[.03,gold,.012]])k.piece('plain',b=>{for(let i=0;i<14;i++){const a=i/14*2*PI,e=(i+1)/14*2*PI;k.face(b,[[x,.56,z+o],[x+r*cos(a),.56+r*1.2*sin(a),z+o],[x+r*cos(e),.56+r*1.2*sin(e),z+o]],[[0,0],[.1,0],[.1,.1]],c)}})})}
    /* imperial yellow silk */
    k.light(()=>{for(const g of [-1,1])for(const [x,q] of [[.98,.3],[1.5,.3],[w/2-.2,.34]])k.piece('plain',b=>k.sheet(b,(u,v)=>{const tie=1-.34*Math.exp(-(((v-.45)/.16)**2));return [g*x+(u-.5)*q*tie,.02+(h-.12)*v,back+.05+.024*sin(u*PI*9)*(1.2-v*.5)]},22,7,1,1,'#d9a93c',(u,v)=>.62+.4*abs(sin(u*PI*4.5))));k.box(0,h-.14,back+.07,w,.12,.03,{col:'#b9852c'});for(let i=0;i<22;i++)k.box(-w/2+w*(i+.5)/22,h-.17,back+.088,.03,.05,.008,{col:i%2?'#a53023':'#2f6a66',lean:.003})});
    /* incense, lamps, and a rack of bronze bells to strike */
    for(const g of [-1,1]){lampTree(s,k,at,g*.95,back+.6,.0);lampTree(s,k,at,g*(w/2-.3),d*.34,0);lampTree(s,k,at,g*1.5,d*.4,0);const X=g*.42,Z=back+.98;k.cyl(X,.05,Z,.055,.075,.07,10,{col:'#8b6b34'});k.light(()=>{for(let i=0;i<3;i++)k.cyl(X+.05*sin(i*2.1),0,Z+.05*cos(i*2.1),.012,.014,.055,5,{col:'#7a5c2b'});for(const e of [-1,1])k.box(X+e*.07,.115,Z,.012,.05,.03,{col:'#a9853f'});k.cyl(X,.12,Z,.066,.014,.055,10,{col:'#a9853f'});k.cyl(X,.175,Z,.012,.014,.018,6,{col:gold})});s.incense=(s.incense||[]).concat([at.world(X,.2,Z)])}
    {const x=w/2-.62,z=-.28;k.put(x,0,z,-PI/2,()=>{for(const e of [-1,1])k.box(e*.36,0,0,.05,.44,.07,{col:black});k.light(()=>{for(const [y,n,r] of [[.42,7,.02],[.24,5,.032]]){k.box(0,y,0,.8,.03,.04,{col:'#8e2b24'});k.bar([[-.4,y+.03,0],[.4,y+.03,0]],.046,.008,{col:gold});for(let i=0;i<n;i++){const X=-.31+.62*i/(n-1),R=r*(1-.07*i);k.cyl(X,y-R*3.1,0,R*1.15,R*.72,R*2.5,8,{col:'#7f8d63'});k.cyl(X,y-R*.6,0,R*.2,R*.2,R*.7,5,{col:'#93a06f'})}}for(const e of [-1,1])k.box(e*.41,.42,0,.05,.05,.05,{col:gold,lean:.01})})});
      at.thing(x-.14,.2,z,{reach:.34,label:['Strike the bells','편종을 친다'],thing:api=>{[392,523,587,784,659].forEach((f,i)=>setTimeout(()=>W.chime?.(f),i*260));const L=W.town.L;return api.talk({role:'attendant'},L('The note climbs to the roof and hangs there. Every minister in the hall looks up.','소리가 지붕까지 올라가 맴돕니다. 대전의 신하들이 모두 고개를 듭니다.'),[api.bye(L('Step back','물러난다'))],{name:L('Bronze bells','편종')})}})}
    /* ministers in rows, left and right, facing the throne */
    const rows=[[.4,0],[.86,.03],[1.32,.06],[1.78,.09],[2.22,.12]];
    for(const g of [-1,1])rows.forEach(([x,o],i)=>{for(const z of [back+1.12+o,back+1.46+o]){if(g>0&&i>3)continue;const X=g*(x+.06),t=atan2(-X*.8,back+.35-z);k.light(()=>k.box(X,0,z,.2,.008,.22,{col:i%2?'#b0924f':'#8f2f26'}));const a=X+.155*sin(t),b=z+.155*cos(t);k.put(a,0,b,t,()=>{k.box(0,.052,0,.23,.014,.1,{col:'#241815',top:'#3a2621'});k.light(()=>{for(const e of [-1,1])k.box(e*.1,0,0,.014,.052,.08,{col:'#241815'});k.box(-.05,.066,0,.075,.006,.05,{col:'#efe4c6'});k.cyl(.05,.066,.012,.012,.016,.02,6,{col:'#a58745'})})});at.person(s.court,{kind:'court'},X,.008,z,t)}});
    for(const g of [-1,1]){at.person(s.idle,{kind:'soldier'},g*(w/2-.14),0,d*.38,-g*PI/2);at.person(s.idle,{kind:'soldier'},g*1.3,0,back+.5,0);at.person(s.idle,{kind:'soldier'},g*(gw/2+.12),0,d/2-.1,PI)}
  });
  k.light(()=>{for(const g of [-1,1])k.lantern(g*(gw/2+.16),h*.86,d/2+.2,.06)});
}

// Xiangyang: the river commander's war room. Timber, daylight, steel and one great map.
function warRoom(s,k,{w,d,h,gw}){
  const back=-d/2,wood='#6a4a33',dark='#4a3424',steel='#8f9a9b',teal='#3b6a70',at=inHall(s,k);
  s.hallAt=at.world(0,0,0);s.throneAt=at.world(0,.36,back+.25);
  k.indoors(()=>{
    /* rough square posts and open rafters */
    for(const g of [-1,1])for(const x of [.98,1.6])for(const z of [d*.33])k.box(g*x,0,z,.075,h,.075,{col:wood,low:.86});
    k.light(()=>{for(let x=-w/2+.3;x<w/2;x+=.5)k.box(x,h-.07,0,.05,.06,d,{col:wood,bottom:true});k.box(0,h-.12,d*.33,w,.06,.07,{col:dark,bottom:true});k.box(0,h-.12,-d*.2,w,.06,.07,{col:dark,bottom:true})});
    /* the map table, waist high, with the river and the fleet on it */
    const tw=.92,td=.46,tz=.06;k.box(0,.075,tz,tw,.02,td,{col:dark,top:dark});for(const a of [-1,1])for(const b of [-1,1])k.box(a*(tw/2-.05),0,tz+b*(td/2-.05),.04,.075,.04,{col:wood});
    k.light(()=>{k.piece('chart',b=>k.face(b,[[-tw/2+.015,.0965,tz+td/2-.015],[tw/2-.015,.0965,tz+td/2-.015],[tw/2-.015,.0965,tz-td/2+.015],[-tw/2+.015,.0965,tz-td/2+.015]],[[0,0],[1,0],[1,1],[0,1]],'#ffffff'));
      for(const [x,z,c] of [[-.02,.0,'#2f4b86'],[.06,.03,'#2f4b86'],[-.24,.06,'#2f8a78'],[-.2,.13,'#2f8a78'],[.3,.12,'#c2562e'],[.24,.17,'#c2562e'],[.34,.05,'#c2562e']]){k.box(x,.097,tz+z,.022,.012,.022,{col:c});k.cyl(x,.109,tz+z,.0025,.002,.045,4,{col:dark,cap:false});k.box(x+.012,.138,tz+z,.022,.015,.002,{col:c})}
      for(const [x,z] of [[-.34,.1],[.1,.14],[.4,.15]]){k.box(x,.097,tz+z,.06,.012,.018,{col:'#7a5638',lean:-.004});k.cyl(x,.105,tz+z,.002,.002,.04,4,{col:dark,cap:false});k.box(x,.116,tz+z,.03,.026,.002,{col:'#efe4c6'})}});
    at.thing(0,.14,tz,{reach:.5,label:['War map','작전 지도'],map:true,thing:api=>{const L=W.town.L;return api.talk({role:'attendant'},W.town.front(),[{label:L('Open the campaign map','전략 지도를 연다'),go:()=>{api.host.act('leaveWalk');return null}},api.bye(L('Step back','물러난다'))],{name:L('War map','작전 지도')})}});
    /* his seat: a camp chair under three river banners */
    k.box(0,0,back+.2,.9,.045,.4,{col:wood,top:'#8a6446'});k.light(()=>{for(const g of [-1,1]){k.put(g*.1,.045,back+.17,0,()=>{k.bar([[0,0,-.08],[0,.1,.08]],.018,.014,{col:dark});k.bar([[0,0,.08],[0,.1,-.08]],.018,.014,{col:dark})});k.box(g*.11,.15,back+.17,.018,.016,.17,{col:dark})}k.box(0,.14,back+.17,.2,.014,.16,{col:'#9a5a34'});k.box(0,.16,back+.09,.21,.13,.016,{col:'#9a5a34',lean:.006});
      k.piece('plain',b=>k.sheet(b,(u,v)=>[(u-.5)*(.24+.03*sin(v*9)),.157+.02*(1-abs(2*u-1))*0+.002+(v>.45?(v-.45)*.26:0),back+.24-.16*min(v,.5)/.5*.9],8,6,1,1,'#c98a45',(u,v)=>.7+.3*((v*9+abs(u-.5)*5|0)%2)))});
    for(const x of [-.5,0,.5])k.light(()=>{k.box(x,h-.13,back+.05,.3,.018,.018,{col:dark});k.piece('plain',b=>k.sheet(b,(u,v)=>[x+(u-.5)*.26,.24+(h-.38)*v,back+.045+.008*sin(u*6+v*5)],6,5,1,1,x?teal:'#2b4f5a',(u,v)=>.8+.2*v));s.hang.push({p:at.world(x,h-.22,back+.085),w:.2,h:.15})});
    at.person(s.court,{kind:'ruler',dye:'#33545c'},0,.155,back+.19,0);
    /* officers around the table */
    [[-.62,.02,PI/2],[.62,.1,-PI/2],[-.3,-.3,.3],[.34,-.3,-.35],[.18,.42,PI+.2]].forEach(([x,z,t],i)=>at.person(s.idle,{kind:'folk',role:'officer',c:(i*.217+.08)%1,fixed:i<4},x,.004,tz+z,t));
    /* racks of spears, swords and oars; armor on stands; shields; the war drum */
    for(const g of [-1,1]){const X=g*(w/2-.08);k.bar([[X,.26,-.5],[X,.26,.12]],.022,.022,{col:dark});k.bar([[X,.08,-.5],[X,.08,.12]],.022,.022,{col:dark});k.light(()=>{for(let i=0;i<8;i++){const z=-.46+i*.075;if(g<0){k.cyl(X+.02,0,z,.008,.007,.5,5,{col:'#8a6442',cap:false});k.cyl(X+.02,.5,z,.016,.001,.08,4,{col:steel});k.cyl(X+.02,.47,z,.02,.01,.035,5,{col:'#a53a2c'})}else{k.cyl(X-.02,0,z,.009,.008,.42,5,{col:'#8a6442',cap:false});k.box(X-.02,.4,z,.012,.16,.045,{col:'#9a724c',lean:.002})}}});
      for(const z of [.32]){k.light(()=>k.put(g*(w/2-.22),0,z,-g*.9,()=>{k.cyl(0,0,0,.05,.03,.02,8,{col:dark});k.cyl(0,.02,0,.01,.01,.12,5,{col:dark});for(let i=0;i<4;i++)k.cyl(0,.055+i*.018,0,.034-.002*i,.03-.001*i,.022,9,{col:i%2?'#4d5a5c':'#5f6d70',cap:false});k.cyl(0,.125,0,.03,.012,.015,9,{col:'#4d5a5c'});k.cyl(0,.142,0,.0165,.0155,.012,8,{col:steel,cap:false});k.cyl(0,.153,0,.0155,.003,.014,8,{col:steel});k.cyl(0,.166,0,.004,.002,.018,4,{col:'#a53a2c'})}))}}
    k.put(-1.3,0,-.42,.5,()=>{for(const e of [-1,1])k.box(0,0,e*.07,.2,.09,.02,{col:dark});k.light(()=>k.put(0,.2,0,0,()=>{k.piece('plain',b=>k.sheet(b,(u,v)=>{const a=u*2*PI,q=.11+.022*sin(PI*v);return [q*cos(a),q*sin(a),(v-.5)*.16]},16,4,1,1,'#a2382a',(u,v)=>.74+.3*sin(PI*v)));for(const e of [1,-1])k.piece('plain',b=>{for(let i=0;i<16;i++){const a=i/16*2*PI*e,c=(i+1)/16*2*PI*e;k.face(b,[[0,0,e*.081],[.108*cos(a),.108*sin(a),e*.081],[.108*cos(c),.108*sin(c),e*.081]],[[0,0],[.1,0],[.1,.1]],'#e5d2a6')}})}))});
    at.thing(-1.22,.2,-.28,{reach:.3,label:['Beat the war drum','북을 친다'],thing:api=>{[0,420,640,860].forEach(ms=>setTimeout(()=>W.play?.('charge'),ms));const L=W.town.L;return api.talk({role:'attendant'},L('Outside, four thousand boots hit the ground at once. An officer coughs. “Is it an attack, my lord?”','밖에서 군사들이 한꺼번에 일어서는 소리가 들립니다. 한 장수가 헛기침을 합니다. “적습입니까, 주공?”'),[api.bye(L('Put the sticks down','북채를 내려놓는다'))],{name:L('War drum','전고')})}});
    /* a model warship, crates, rope and an anchor */
    k.put(1.25,0,-.42,-.3,()=>{k.box(0,0,0,.34,.14,.16,{col:wood,top:'#87613f'});k.light(()=>{k.box(0,.145,0,.24,.03,.06,{col:'#7a5638',lean:-.012});k.box(-.03,.175,0,.12,.03,.045,{col:'#96704a'});k.cyl(.04,.17,0,.004,.003,.17,5,{col:dark,cap:false});for(let i=0;i<4;i++)k.box(.04,.21+i*.028,.004,.1-.008*i,.024,.003,{col:'#efe2bd'})})});
    k.light(()=>{for(let i=0;i<3;i++)k.cyl(1.0,i*.016,.5-.0,.07-.004*i,.07-.004*i,.016,12,{col:i%2?'#c3a468':'#b08f55'});for(let i=0;i<4;i++)k.put(-1.05-.05*i,.0,.52,.12*i,()=>k.piece('plain',b=>{const r=.075,n=14,z=.02*i;for(let j=0;j<n;j++){const a=j/n*2*PI,c=(j+1)/n*2*PI;k.face(b,[[0,r,z+.02],[r*cos(a),r+r*sin(a),z],[r*cos(c),r+r*sin(c),z]],[[0,0],[.1,0],[.1,.1]],i%2?'#8d3a2c':'#3b5d66')}}))});
    for(const g of [-1,1]){lampTree(s,k,at,g*.72,back+.3,0,'#8f8a70',.44);at.person(s.idle,{kind:'soldier'},g*(gw/2+.12),.004,d/2-.1,PI)}
  });
  k.light(()=>{for(const g of [-1,1])k.lantern(g*(gw/2+.16),h*.86,d/2+.2,.06)});
}

/* ---- shared features ---- */
// Where a river running across your way begins and ends, going north or south from z.
function across(s,x,z,dir){const wet=z=>s.waters.some(q=>q.river&&s.track(x,z,q)<0);let a=z;while(!wet(a)&&abs(a)<44)a+=dir*.05;let b=a;while(wet(b)&&abs(b)<46)b+=dir*.05;return [a,b]}
function stoneLamp(s,x,z){const k=s.kit,L=s.look;k.put(x,0,z,0,()=>{k.box(0,0,0,.23,.05,.23,{col:L.stone,lean:.01});k.box(0,.05,0,.12,.22,.12,{col:L.wallTop,lean:.006});k.box(0,.27,0,.18,.035,.18,{col:L.post,top:L.gilt});k.box(0,.305,0,.13,.12,.13,{col:'#f3ab58'});k.light(()=>{for(const a of [-1,1])for(const b of [-1,1])k.box(a*.065,.305,b*.065,.018,.12,.018,{col:L.trim})});k.roof(0,.425,0,.28,.28,.1,{col:L.hallRoof,ridge:L.gold||L.ridge,fine:2,lift:.02});k.cast(0,0,.2,.2,.5)})}
function que(s,x,z,k=1,col){const L=s.look,K=s.kit;K.put(x,0,z,0,()=>{K.box(0,0,0,1.15,2*k,1.15,{mat:col?'plain':'earth',topMat:'plain',col:col||L.wall,top:L.wallTop,lean:.14,low:.72});K.box(0,2*k,0,1.02,.42,1.02,{mat:'bay',topMat:null,nx:2,nz:2});K.roof(0,2*k+.42,0,1.6,1.6,.56,{col:L.hallRoof,ridge:L.gold||L.ridge,lift:.1,fine:5,trim:L.trim});K.cast(0,0,1.15,1.15,2.7*k)})}
function lookout(s,x,z){const k=s.kit,L=s.look;k.put(x,0,z,.3,()=>{for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.26,0,b*.26,.04,.03,1.25,5,{col:'#6a5038'});k.box(0,1.2,0,.8,.06,.8,{col:'#8d7453'});for(const [a,b,c,d] of [[-.38,.38,.38,.38],[.38,.38,.38,-.38],[.38,-.38,-.38,-.38],[-.38,-.38,-.38,.38]])k.bar([[a,1.26,b],[c,1.26,d]],.04,.18,{col:'#7b6346'});for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.3,1.26,b*.3,.025,.025,.42,4,{col:'#6a5038'});k.roof(0,1.68,0,1,1,.34,{col:L.thatch,mat:'thatch',ridge:L.ridge,fine:2,lift:.02});k.cast(0,0,.7,.7,1.7)})}
function bridge(s,x0,z0,x1,z1,w){s.decks.push({a:[x0,z0],b:[x1,z1],w:w/2+.1,y:u=>.06+.2*sin(PI*u)});const k=s.kit,L=s.look,l=hypot(x1-x0,z1-z0),t=-atan2(z1-z0,x1-x0);k.put((x0+x1)/2,0,(z0+z1)/2,t,()=>{const up=i=>.05+.2*sin(PI*i/8);for(let i=0;i<8;i++){const a=up(i),b=up(i+1),m=(a+b)/2;k.piece('plank',q=>{const x0=-l/2+l*i/8,x1=-l/2+l*(i+1)/8,z=w/2,u=l/8/A.SPAN.plank;k.face(q,[[x0,a,z],[x1,b,z],[x1,b,-z],[x0,a,-z]],[[i*u,0],[i*u+u,0],[i*u+u,1],[i*u,1]],'#c98f62');k.face(q,[[x0,a-.1,z],[x1,b-.1,z],[x1,b,z],[x0,a,z]],[[0,0],[.3,0],[.3,.1],[0,.1]],'#8a5a3c');k.face(q,[[x1,b-.1,-z],[x0,a-.1,-z],[x0,a,-z],[x1,b,-z]],[[0,0],[.3,0],[.3,.1],[0,.1]],'#8a5a3c')})}for(const e of [-1,1])for(const g of [-1,1]){k.box(e*(l/2+.02),-.02,g*(w/2+.02),.09,.66,.09,{col:'#8b3424'});k.box(e*(l/2+.02),.64,g*(w/2+.02),.26,.03,.05,{col:'#8b3424'});k.light(()=>k.lantern(e*(l/2+.02),.62,g*(w/2+.02)+.11,.1))}for(const g of [-1,1]){k.bar(Array.from({length:9},(_,i)=>[-l/2+l*i/8,up(i)+.17,g*(w/2-.04)]),.045,.04,{col:'#b04a31'});for(let i=0;i<=8;i++)k.box(-l/2+l*i/8,up(i),g*(w/2-.04),.05,.23,.05,{col:'#8b3424'})}})}
function pontoon(s,x0,z0,x1,z1,w=.8){s.decks.push({a:[x0,z0],b:[x1,z1],w:w/2+.1,y:()=>.18});const k=s.kit,l=hypot(x1-x0,z1-z0),n=round(l/.72),t=-atan2(z1-z0,x1-x0);k.put((x0+x1)/2,0,(z0+z1)/2,t,()=>{k.box(0,.12,0,l+.5,.05,w*.72,{mat:'plank',topMat:'plank',col:'#c9ac80'});for(let i=0;i<=n;i++)for(const g of [-1,1])k.cyl(-l/2+l*i/n,.16,g*w*.34,.016,.016,.2,4,{col:'#6b4f3a',cap:false});for(let i=0;i<n;i++)k.box(-l/2+l*(i+.5)/n,-.04,0,.26,.17,w*1.9,{col:'#7a5f45',lean:-.03});for(const g of [-1,1])k.bar([[-l/2,.34,g*w*.34],[l/2,.34,g*w*.34]],.025,.025,{col:'#5b4434'})})}
function camel(s,x,z,g){s.kit.put(x,0,z,-g*PI/2,k=>{const c='#8a6b3a';k.box(0,0,0,.5,.16,.3,{col:s.look.stone});for(const a of [-.15,.15])for(const b of [-.06,.06])k.cyl(a,.16,b,.02,.02,.2,4,{col:c});k.box(0,.34,0,.42,.16,.16,{col:c,lean:.02});for(const a of [-.08,.09])k.cyl(a,.48,0,.07,.015,.12,6,{col:c});k.bar([[.18,.42,0],[.29,.5,0],[.32,.66,0]],.05,.05,{col:c});k.box(.36,.68,0,.13,.06,.06,{col:c})})}
function village(s,x,z){const n=5+floor(s.r()*5);for(let i=0;i<n;i++){const u=x+(s.r()-.5)*5,v=z+(s.r()-.5)*3.6;if(s.wet(u,v,1)||!s.free(u,v,1.3,.9))continue;s.hold(u,v,1.3,.9);s.kit.house(u,v,1.1,.6,(s.r()-.5)*.6,{roof:s.r()>.5?s.look.thatch:s.look.roofs[i%4],mat:'thatch',h:.3});if(s.r()>.4)s.tree('leaf',u+.9,v+.4,.66)}}
function camp(s,x,z){
  for(let i=0;i<18;i++)s.guards.push({x:x+(i%6)*.3,z:z+floor(i/6)*.34,t:0,camp:true});
  // The river gate has only a narrow shelf between the wall and moat.
  const gate=s.gates.find(g=>g.main),river=s.id==='xiangyang';
  for(let i=0;i<8;i++)s.guards.push({x:(i%2?1:-1)*(river?.95:1.15),
    z:gate.z+(river?1.04:1.3)+floor(i/2)*(river?.32:.55),t:i%2?-PI/2:PI/2});
  s.flags.push({x:x+1.75,y:0,z:z-.35,h:.9,w:.36,camp:true},{x:x+2.3,y:0,z:z-.3,h:.9,w:.36,camp:true});
}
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
  for(let i=0;i<260;i++)blot((r()-.5)*2*R,(r()-.5)*2*R,2+r()*7,r()>.5?'#fff3c4':r()>.5?'#4b6a45':L.fields[i%7],.05+.16*r());
  /* fields: long parcels in a loose grid that leans with the land */
  const du=3.5,dv=2.35,N=Math.ceil(R*1.5/dv),at=(i,j)=>{const u=i*du+.8*s.noise(i*.9,j*.9,1)+(j%2)*du*.5,v=j*dv+.3*s.noise(i*.9+40,j*.9,1),a=.13+.22*s.noise(u*.045+3,v*.045,2);return [u*cos(a)-v*sin(a),u*sin(a)+v*cos(a)]};
  const city=s.wall;
  yield;for(let j=-N;j<N;j++){yield;for(let i=-N;i<N;i++){
    const a0=at(i,j),b0=at(i+1,j),k0=at(i,j+1),k1=at(i+1,j+1),q=[a0,b0,[b0[0]+(k0[0]-a0[0]),b0[1]+(k0[1]-a0[1])],k0],x=(q[0][0]+q[2][0])/2,z=(q[0][1]+q[2][1])/2;
    if(hypot(x,z)>R*1.1||inside(x,z,city)||inside(x*.93,z*.93,city)||q.some(([a,b])=>s.wet(a,b,.3))||s.rise(x,z)>.12)continue;
    const grow=s.noise(x*.05+20,z*.05,3);if(grow<-.24&&r()>.3)continue;
    const col=L.fields[floor(r()*7)],paddy=L.wet&&r()<L.wet&&s.wet(x,z,13);g.save();g.beginPath();q.forEach(p=>g.lineTo(...p));g.closePath();g.globalAlpha=.62+.3*r();g.fillStyle=col;g.fill();g.clip();
    if(paddy){g.globalAlpha=.3;g.fillStyle='#a9cbbf';g.fillRect(x-4,z-3,8,6);g.globalAlpha=.3;g.fillStyle='#e9f3df';for(let n=0;n<5;n++)g.fillRect(x-2+r()*2,z-1+r()*2,1.6*r()+.4,.07)}
    const [a,b,d,e]=q,rows=paddy?9:13;g.strokeStyle=paddy?'#4f7a52':L.shoot;g.globalAlpha=paddy?.34:.3;g.lineWidth=paddy?.05:.075;
    for(let t=.5;t<rows;t++){const u=t/rows,w=.03*(r()-.5);g.beginPath();g.moveTo(mix(a[0],e[0],u),mix(a[1],e[1],u)+w);g.lineTo(mix(b[0],d[0],u),mix(b[1],d[1],u)+w);if(paddy)g.setLineDash([.1,.1]);g.stroke()}
    g.restore();g.globalAlpha=.34;g.strokeStyle=L.bund;g.lineWidth=.07;g.beginPath();g.moveTo(...e);g.lineTo(...a);g.lineTo(...b);g.stroke();g.globalAlpha=.3;g.strokeStyle='#fff6c8';g.lineWidth=.06;g.beginPath();g.moveTo(...b);g.lineTo(...d);g.lineTo(...e);g.stroke();g.globalAlpha=1;
  }}
  // Soft washes run across the boundaries, as on damp paper.
  const pool=(x,z,a,b,c,o)=>{g.globalAlpha=o;g.fillStyle=c;g.beginPath();g.ellipse(x,z,a,b,0,0,7);g.fill();g.globalAlpha=1};
  for(let i=0;i<1500;i++){if(i%400===399)yield;pool((r()-.5)*2*R,(r()-.5)*2*R,.6+r()*3.4,.3+r()*1.3,i%2?'#3f5a35':'#fff6c8',.02+r()*.07)}
  /* hills in mineral colors, ochre at the foot and blue-green on top, with dry strokes down the slope */
  if(s.hills.length){
    const n=round(size/5),im=new ImageData(n,n),q=2*R/n,lit=paint(L.rockLit),half=paint(L.rockMid),dark=paint(L.rock),H=new Float32Array((n+2)*(n+2));
    for(let j=0;j<n+2;j++){if(j%16===15)yield;for(let i=0;i<n+2;i++)H[j*(n+2)+i]=s.rise((i-.5)*q-R,(j-.5)*q-R)}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(j+1)*(n+2)+i+1,h=H[o],dx=(H[o+1]-H[o-1])/(2*q),dz=(H[o+n+2]-H[o-n-2])/(2*q),l=clamp(.5+(-dx*SUN[0]-dz*SUN[2])*.62+.1),t=4*(j*n+i),e=ease(h/.5),up=ease(h/3.4);for(let b=0;b<3;b++){const body=mix(lit[b],half[b],ease(up*1.5)),top=mix(body,dark[b],ease(up*1.4-.35)*.8);im.data[t+b]=255*clamp(top*mix(.66,1.16,ease(l*1.1)))}im.data[t+3]=255*e*.94}
    const t=A.canvas(n);t.getContext('2d').putImageData(im,0,0);g.imageSmoothingQuality='high';g.drawImage(t,-R,-R,2*R,2*R);
    g.lineCap='round';for(let i=0;i<9000;i++){if(i%500===499)yield;const x=(r()-.5)*2*R,z=(r()-.5)*2*R,h=s.rise(x,z);if(h<.35)continue;const e=.18,dx=(s.rise(x+e,z)-s.rise(x-e,z))/(2*e),dz=(s.rise(x,z+e)-s.rise(x,z-e))/(2*e),l=hypot(dx,dz);if(l<.3)continue;const len=(.25+.5*r())*min(1.5,l),sh=clamp(.5+(dx*SUN[0]+dz*SUN[2])*.8);g.strokeStyle=sh>.42?'#1f3b3a':'#f3ecc8';g.globalAlpha=(.07+.24*abs(sh-.42)*1.6)*min(1,l);g.lineWidth=.03+.06*r();g.beginPath();g.moveTo(x,z);g.quadraticCurveTo(x-dx/l*len*.5+(r()-.5)*.16,z-dz/l*len*.5+(r()-.5)*.16,x-dx/l*len,z-dz/l*len);g.stroke()}g.globalAlpha=1;
  }
  yield;
  /* worked ground: threshing floors, lanes, and the beds of the farm fields */
  for(const [x,z,a,b,c,o] of s.pools){for(let i=0;i<5;i++)pool(x+(r()-.5)*a*.3,z+(r()-.5)*b*.3,a*(.75+.3*r()),b*(.75+.3*r()),c,o*.34)}
  for(const f of s.plots){const wet=f.kind==='rice'&&!f.bare,c=cos(f.turn),n=sin(f.turn),P=(u,v)=>[f.x+u*c+v*n,f.z+v*c-u*n];
    g.globalAlpha=1;g.beginPath();f.poly.forEach(p=>g.lineTo(...p));g.closePath();g.strokeStyle=L.bund;g.lineWidth=.2;g.stroke();g.strokeStyle='#dcd29c';g.lineWidth=.12;g.stroke();g.fillStyle=f.bare?'#8f6d48':wet?'#8fb5a4':f.kind==='greens'?'#94784c':'#b08f56';g.fill();g.save();g.clip();
    for(let i=0;i<f.w*f.d*5;i++){const [x,z]=P((r()-.5)*f.w,(r()-.5)*f.d);pool(x,z,.1+r()*.4,.05+r()*.14,wet?(i%2?'#dcece0':'#56806f'):i%2?'#5d4329':'#e2c288',.1+.2*r())}
    for(let v=-f.d/2+.16;v<f.d/2;v+=.155){const [a,b]=P(-f.w/2,v),[d,e]=P(f.w/2,v);g.globalAlpha=wet?.3:.5;g.strokeStyle=wet?'#47745a':'#5f4429';g.lineWidth=.045;g.beginPath();g.moveTo(a,b);g.lineTo(d,e);g.stroke();g.globalAlpha=.3;g.strokeStyle='#f0d9a0';g.lineWidth=.03;g.beginPath();g.moveTo(a,b+.05);g.lineTo(d,e+.05);g.stroke()}g.restore();g.globalAlpha=1;
  }
  /* roads, then water, so a bank always closes over a track */
  for(const q of s.roads){const l=jitter(bend(q.line),.12);g.globalAlpha=.55;trail(g,l,'#76634a',q.w+.2);g.globalAlpha=1;trail(g,l,'#fff0c4',q.w+.06);trail(g,l,L.road,q.w-.04);g.globalAlpha=.22;for(const o of [-.2,.2])trail(g,l.map(([x,z])=>[x+o*q.w,z]),'#7d6646',.05);g.globalAlpha=1}
  /* the same water, banks and bars as on the map, with the small bites of a real shore */
  const lay=(c,line,grow,part,col)=>{c.beginPath();if(line.ws)for(const p of W.riverBanks(line,grow,part,.16))c.lineTo(p[0],p[1]);c.closePath();c.fillStyle=col;c.fill()},rivers=s.waters.filter(q=>q.river).map(q=>q.line),moats=s.waters.filter(q=>!q.river).map(q=>[jitter(q.line,.14),q.w]);
  for(const l of rivers){const k=sqrt(l.wide);lay(g,l,3.2*k,1,'#efe3bd70');lay(g,l,1.7*k,1,'#f3e9c9c0')}for(const [l,w0] of moats){trail(g,l,'#737958',w0+.62);trail(g,l,'#efe3b2',w0+.5)}
  // Astra's damp bank: mud, silt and small stones feathered into the fields.
  const shore=rand(284),mud=L.wet?'#787655':'#9e784c';
  for(const [l,w0] of [...rivers.map(l=>[l]),...moats])for(let i=1;i<l.length;i++){const [x,z]=l[i-1],dx=l[i][0]-x,dz=l[i][1]-z,len=hypot(dx,dz);if(len<.001||hypot(x,z)>R)continue;
    for(const side of [-1,1])for(let j=shore()*.2;j<len;j+=.18+shore()*.14){const t=j/len,v=side*((w0||l.ws[i])*.5+shore()*.38)/len,a=x+dx*t-dz*v,b=z+dz*t+dx*v;g.fillStyle=[L.base+'88',L.bund+'66','#d1c39299',mud+'99'][floor(shore()*4)];g.beginPath();g.ellipse(a,b,.14+.34*shore(),.07+.2*shore(),atan2(dz,dx),0,2*PI);g.fill();
      if(shore()<.3){const q=.04+.08*shore();g.fillStyle='#3d4039b0';g.fillRect(a,b,q*1.5,q);g.fillStyle=L.rockLit;g.fillRect(a,b,q,q*.48)}}}
  yield;
  for(const l of rivers)lay(g,l,.3,1,'#3d4b46d0');for(const [l,w0] of moats)trail(g,l,'#3d4b46',w0+.2);
  WATER.forEach((col,i)=>{const part=[1,.84,.5][i];for(const l of rivers)lay(g,l,0,part,W.silted(col,l.silt));for(const [l,w0] of moats)trail(g,l,col,w0*part)});
  for(const p of s.ponds){g.globalAlpha=1;for(const [d,c] of [[.3,'#efe3b2'],[.1,'#3d4b46'],[0,WATER[0]],[-.14,WATER[1]]]){g.beginPath();g.ellipse(p.x,p.z,p.rx+d,p.rz+d,0,0,7);if(p.hole)g.ellipse(p.x,p.z,p.hole-d,(p.hole-d)*p.rz/p.rx,0,0,7,true);g.fillStyle=c;g.fill('evenodd')}w.beginPath();w.ellipse(p.x,p.z,p.rx,p.rz,0,0,7);if(p.hole)w.ellipse(p.x,p.z,p.hole,p.hole*p.rz/p.rx,0,0,7,true);w.fillStyle='#f00';w.fill('evenodd')}
  for(const l of rivers)lay(w,l,0,.97,'#f00');for(const [l,w0] of moats)trail(w,l,'#f00',w0*.96);
  for(const l of rivers)for(const b of W.riverBars(l))for(const [c,a,k,col] of [[g,.9,1.1,'#55645a'],[g,1,1,'#e3d6ac'],[g,.5,.6,'#f6edc8'],[w,1,1,'#000']]){c.save();c.translate(b.x,b.y);c.rotate(b.t);c.globalAlpha=a;c.beginPath();for(let i=0;i<26;i++){const q=i/26*6.283,m=k*(1+.16*sin(q*3+b.x)+.1*sin(q*5+b.y));c.lineTo(b.l*m*cos(q),b.w*m*1.3*sin(q))}c.closePath();c.fillStyle=col;c.fill();c.restore()}
  yield;
  // Ripples run with the stream, pale in the middle and dark under the banks.
  for(const [l,w0] of [...rivers.map(l=>[l]),...moats])for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],d=hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[0]-a[0])/d,z=(b[1]-a[1])/d,W1=w0||l.ws[i];
    for(let n=0;n<d*W1*1.5;n++){const t=r()*d,o=(r()-.5)*.9,q=.12+.6*r(),X=a[0]+x*t-z*o*W1,Z=a[1]+z*t+x*o*W1,k=(r()-.5)*.16;g.strokeStyle=abs(o)>.4?'#2f5853':n%3?'#e4f1df':'#3d706e';g.globalAlpha=.1+.34*r();g.lineWidth=.03+.05*r();g.beginPath();g.moveTo(X-x*q,Z-z*q);g.quadraticCurveTo(X-z*k,Z+x*k,X+x*q,Z+z*q);g.stroke()}}g.globalAlpha=1;
  yield;
  /* city floor */
  for(const f of s.floors){fill(f.poly,f.col);w.fillStyle='#0f0';w.globalAlpha=1;w.beginPath();f.poly.forEach(p=>w.lineTo(p[0],p[1]));w.fill();g.save();g.beginPath();f.poly.forEach(p=>g.lineTo(...p));g.clip();const xs=f.poly.map(p=>p[0]),zs=f.poly.map(p=>p[1]),x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs);for(let i=0;i<(x1-x0)*(z1-z0)*.35;i++)blot(mix(x0,x1,r()),mix(z0,z1,r()),.4+r()*1.6,r()>.5?'#fff8e2':'#8d7a5c',.06+.16*r());g.restore()}
  for(const q of s.streets){trail(g,q.line,'#7a664b88',q.w+.12);trail(g,q.line,L.street,q.w);w.lineCap='butt';if(q.grand)trail(w,q.line,'#0ff',q.w*.96);w.lineCap='round';g.globalAlpha=.3;if(q.grand)for(const o of [-.38,.38])trail(g,q.line.map(([x,z])=>[x+o*q.w*.5,z]),'#a98e66',.05);g.globalAlpha=1}
  for(let i=0;i<s.streets.length*60;i++){const q=s.streets[i%s.streets.length],j=1+floor(r()*(q.line.length-1)),t=r(),x=mix(q.line[j-1][0],q.line[j][0],t)+(r()-.5)*q.w*.8,z=mix(q.line[j-1][1],q.line[j][1],t)+(r()-.5)*q.w*.8;g.strokeStyle='rgba(120,98,70,'+(.1+.25*r())+')';g.lineWidth=.03;g.beginPath();g.moveTo(x,z);g.lineTo(x+(r()-.5)*.5,z+(r()-.5)*.25);g.stroke()}
  yield;
  /* shadows of everything that stands */
  const sx=-SUN[0]/SUN[1]*.82,sz=-SUN[2]/SUN[1]*.82,sh=A.canvas(size),q=sh.getContext('2d');q.setTransform(k,0,0,k,size/2,size/2);q.fillStyle=q.strokeStyle='#39425c';q.lineJoin='round';q.lineWidth=.05;
  for(const b of s.kit.shadows){const P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{const x=u*b.w/2,z=v*b.d/2;return [b.x+x*b.c+z*b.s,b.z+z*b.c-x*b.s]}),T=P.map(([x,z])=>[x+sx*b.h,z+sz*b.h]);for(let i=0;i<4;i++){const j=(i+1)%4;q.beginPath();for(const p of [P[i],P[j],T[j],T[i]])q.lineTo(...p);q.closePath();q.fill();q.stroke()}q.beginPath();T.forEach(p=>q.lineTo(...p));q.closePath();q.fill()}
  yield;for(const t of s.groves){const b=(W.groveCuts?.[t.kind]?.w||1.3)*t.s*.36;q.beginPath();q.ellipse(t.x+b*.42,t.z-b*.06,b*.9,b*.36,0,0,7);q.fill()}
  for(const t of s.trees){
    const h=t.s*t.height,r=t.s*t.spread*(t.kind==='pine'?.32:.44);
    const dx=(sx+t.lean*cos(t.t))*.72*h,dz=(sz-t.lean*sin(t.t))*.72*h;
    // Dappled crown, connected stem shadow, then dark soil at the root.
    q.beginPath();q.moveTo(t.x,t.z);q.lineTo(t.x+dx,t.z+dz);q.lineWidth=.074*t.s;q.stroke();
    for(let i=0;i<4;i++){
      const a=t.t+i*1.57;
      q.beginPath();q.ellipse(t.x+dx+cos(a)*r*.43,t.z+dz+sin(a)*r*.34,r*.75,r*.56,a,0,2*PI);q.fill();
    }
    blot(t.x,t.z,.52*t.s,'#343f26',.55);
    blot(t.x,t.z,.19*t.s,'#2d271f',.81);
  }
  g.globalAlpha=.34;g.globalCompositeOperation='multiply';g.setTransform(1,0,0,1,0,0);g.drawImage(sh,0,0);g.globalAlpha=.22;g.drawImage(sh,-1,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;
  yield;
  /* a torn watercolor edge, so the land runs into the map around it */
  const f=A.canvas(256),e=f.getContext('2d'),im=e.createImageData(256,256);for(let j=0;j<256;j++)for(let i=0;i<256;i++){const x=(i/255-.5)*2*R,z=(j/255-.5)*2*R,d=hypot(x,z)+4.5*s.noise(x*.14,z*.14,4);im.data[4*(j*256+i)+3]=255*(1-ease((d-R*.74)/(R*.19)))}e.putImageData(im,0,0);
  g.globalCompositeOperation='destination-in';g.drawImage(f,0,0,size,size);g.globalCompositeOperation='source-over';
  return [c,m];
}

/* ---- shaders: a light wash, a shaded wash, paper grain and distance ---- */
const HAZE='uniform vec3 uHaze;uniform vec2 uFar;uniform vec3 uEye;vec3 haze(vec3 c,vec3 p){float d=distance(p,uEye);float h=smoothstep(uFar.x,uFar.y,d);return mix(c,uHaze,h*.96);}';
// The ground of the campaign map: the painted land with the kingdoms glazed over it. The glaze lifts
// around a built city as you come down. The map and the city's own land both ask here, so they agree.
W.GROUND='uniform sampler2D uMap,uTint;uniform vec2 uWorld;uniform vec3 uLift[2];uniform float uRise,uWash;vec3 ground(vec2 p){vec2 u=vec2(p.x/uWorld.x,1.-p.y/uWorld.y);vec3 b=texture2D(uMap,u).rgb;vec4 t=texture2D(uTint,u);float k=0.;for(int i=0;i<2;i++)k=max(k,uLift[i].z*(1.-smoothstep(34.,150.,distance(p,uLift[i].xy))));k*=uRise;b*=mix(vec3(1.),vec3(.97,.93,.78),k);float l=dot(b,vec3(.3,.55,.15));float a=min(1.,t.a*uWash)*(1.-k);b=mix(b,vec3(l*1.05),min(.8,a*2.)*smoothstep(.85,1.4,uWash));return mix(b,t.rgb*(.34+.92*l),a);}';
const VERT=`varying vec3 vLocal;
attribute float shade;uniform float uTime;uniform float uSway;varying vec2 vUv;varying vec3 vN,vC,vP;varying float vS;
void main(){vLocal=position;vec4 p=vec4(position,1.);vec3 n=normal;vC=color;vS=shade;vUv=uv;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
 vC=mix(vC,vC*instanceColor,uv.x<-1.?0.:1.);
#endif
 p=modelMatrix*p;p.x+=sin(uTime*1.4+p.x*1.7+p.z*1.3)*uSway*max(0.,position.y-.2);vP=p.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*p;}`;
const WASH=`
#if defined(CLAY) || defined(RAMPART) || defined(TIMBER)
 varying vec3 vLocal;
 uniform vec3 uStain,uSalt;
 uniform float uDamp;
#endif
uniform sampler2D map,uPaper,uGrain;uniform vec3 uLight,uShade,uSun;uniform float uCut,uSnow;varying vec2 vUv;varying vec3 vN,vC,vP;varying float vS;${HAZE}
void main(){vec4 t=texture2D(map,vUv);if(t.a<uCut)discard;vec3 N=normalize(vN);
 float g=texture2D(uPaper,vP.xz*.13+vP.y*.11).r,q=texture2D(uPaper,(vP.xz+vP.yy)*1.3).r;
 float k=smoothstep(.43,.63,dot(N,uSun)*.5+.5+(g-.5)*.2);
#define PRINT(c,s) c*=.93+.07*texture2D(uGrain,s*.86).g+.07*texture2D(uGrain,s*.21).r;
#ifdef INDOOR
 k=.5+.5*N.y*.6+.25*N.z;
#endif
 vec3 c=vC*t.rgb*mix(uShade,uLight,k)*vS*(.88+.24*q);float e=1.-smoothstep(1.2,6.,distance(vP,uEye));
 if(e>0.){float f=texture2D(uPaper,vec2(vP.x+vP.z*.83,vP.y*1.2+vP.z*.31)*5.3).r;c*=1.+(f-.5)*.26*e;}
#if defined(CLAY) || defined(RAMPART) || defined(TIMBER)
 // Use unscaled city-space positions, so stains stay on the same tile
 // when distant buildings are enlarged. One paper texture supplies all scales.
 vec2 plane=vLocal.xz+vec2(.31,.79)*vLocal.y;
 float blot=texture2D(uPaper,plane*.33).r;
 float tooth=texture2D(uPaper,plane*1.87).r;
 float broken=blot*.68+tooth*.32;
 #ifdef CLAY
   // Water collects at overlaps and the last tile course at the eaves.
   float edge=1.-smoothstep(.0,.21,vUv.y);
   float runoff=texture2D(uPaper,vec2(vUv.x*.92,vUv.y*.071)+plane*.16).r;
   float damp=smoothstep(.505,.715,.5*broken+.5*runoff+.115*edge);
   float pale=smoothstep(.58,.8,blot*.67+tooth*.33);
   c*=.99+.36*(broken-.5)-.145*edge;
   c=mix(c,uStain,.48*damp*uDamp);
   c=mix(c,uSalt,(.17*pale+.11*damp*(1.-uDamp))*(1.-.5*edge));
 #endif
 #ifdef RAMPART
   // Rain trails are long and vertical. Splashback rises unevenly from the soil.
   vec2 wall=vec2(vLocal.x+vLocal.z*.77,vLocal.y);
   float rain=texture2D(uPaper,wall*vec2(1.48,.12)).r;
   float wet=1.-smoothstep(.05,.41,wall.y+.34*(broken-.5)+.16*(rain-.5));
   float trail=smoothstep(.53,.77,.64*rain+.36*tooth);
   float mottling=smoothstep(.50,.78,broken+.13*trail);
   c*=1.+.42*(broken-.5)-.19*trail;
   c=mix(c,uStain,clamp(.39*wet+.37*mottling*uDamp+.16*trail,0.,.76));
   c=mix(c,uSalt,.31*smoothstep(.54,.79,1.-broken+.1*rain)*(1.-wet));
 #endif
 #ifdef TIMBER
   // Rubbed pigment on the posts, weather-greyed grain along planks.
   vec2 grainDir=abs(N.y)>.65?vLocal.xz*vec2(.27,2.4):vec2((vLocal.x+vLocal.z)*3.,vLocal.y*.31);
   float streak=texture2D(uPaper,grainDir).r;
   c*=1.+.3*(streak-.5)+.18*(blot-.5);
   float worn=smoothstep(.62,.78,mix(streak,broken,.42));
   c=mix(c,vec3(.56,.414,.28),worn*.44);
 #endif
#endif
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
const SEASON=['#f2c9c4','#ffffff','#d98d4a','#a9a79c'];
const LANDV='varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
const LANDF=`uniform sampler2D map,uWet,uPaper,uTurf,uGrit,uGrain;uniform float uHigh,uTime,uSnow;uniform vec3 uSeason;varying vec2 vUv;varying vec3 vP;${HAZE}${W.GROUND}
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
 // Toward the edge, and from high up, this land is the map's own.
 float l=dot(c,vec3(.3,.55,.15)),far=length(vUv-.5)*92.,edge=max(smoothstep(19.,38.,far)*.9,uHigh*(.97-.5*mask.g));
 c=mix(c,ground(vP.xz)*mix(.5+.84*l,1.,max(uHigh,wet*.7)),edge);gl_FragColor=vec4(haze(c,vP),t.a);}`;
const FLAGV=`attribute vec3 dye;uniform float uTime;varying vec2 vUv;varying vec3 vP;varying float vL;void main(){vUv=uv;vec4 p=instanceMatrix*vec4(position,1.);float a=uTime*3.2+p.x*1.9+p.z*2.3-uv.x*4.2;p=modelMatrix*p;float g=length(instanceMatrix[2].xyz);p.z+=sin(a)*.085*uv.x*g;p.y+=(cos(a*.7)*.03*uv.x-.05*uv.x*uv.x)*smoothstep(.2,1.,g);vL=.86+.2*cos(a)*g;vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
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
  const c=style==='willow'?A.canvas(128):A.dabs(5,style==='plum'?'round':style),n=c.width,g=c.getContext('2d',{willReadFrequently:true}),art=W.biomes,from={round:[1215,372,270,150],plum:[700,392,200,150]}[style];
  if(style==='willow'){
    // Pendulous sprays. Broken, tapered tips instead of broad bamboo leaves.
    const r=rand(2971);
    for(let i=0;i<41;i++){
      const u=r()*2-1,x=64+u*40,y=6+r()*19+8*u*u,h=49+r()*(67-y)-9*u*u;
      const bow=u*(9+5*r()),shade=round(127+74*r()+i*.8);
      const tip=t=>x+bow*t*(2-t)+3*sin(5*t+i);
      g.strokeStyle='#898979';g.lineWidth=1.3;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+bow,y+h*.24,tip(1),y+h);g.stroke();
      for(let j=0;j<18;j++){
        const t=(j+r())/18,a=tip(t),b=y+h*t,d=(j%2?1:-1)*(2+r()*4),l=(7+r()*13)*(1-.24*t);
        const v=round(shade*(1.06-t*.29)+20*r());
        g.fillStyle='rgb('+v+','+v+','+v+')';g.beginPath();g.moveTo(a,b);
        g.quadraticCurveTo(a+1.5*d,b+l*.24,a+d,b+l);
        g.quadraticCurveTo(a+d*.55,b+l*.47,a,b);g.fill();
      }
    }
  }
  // Give the centre of a spray enough coverage to survive mip filtering.
  // Outside this broken silhouette the individual brush tips stay visible.
  if(style==='hang'||style==='needle'){
    const r=rand(style==='hang'?1943:231);
    g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-over';
    for(let i=0;i<46;i++){
      const x=n*(.5+(r()-.5)*.52),y=n*(.5+(r()-.5)*.48),v=round(107+62*r());
      g.fillStyle='rgb('+v+','+v+','+v+')';g.beginPath();
      g.ellipse(x,y,n*(.038+.052*r()),n*(.11+.08*r()),style==='hang'?(r()-.5)*.44:r()*PI,0,2*PI);g.fill();
    }
    g.restore();
  }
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
// Sample the actual two triangles in each PlaneGeometry cell. Analytic hill
// heights differ from the rendered surface, particularly on the coarse grid.
function landHeight(position,n,x,z){
  const u=clamp((x+R)*n/(2*R),0,n),v=clamp((z+R)*n/(2*R),0,n);
  const i=min(floor(u),n-1),j=min(floor(v),n-1),a=j*(n+1)+i;
  const f=u-i,g=v-j,right=position.getY(a+1),down=position.getY(a+n+1);
  return f+g<=1 ? position.getY(a)*(1-f-g)+right*f+down*g :
    position.getY(a+n+2)*(f+g-1)+right*(1-g)+down*(1-f);
}
// Trunks and foliage share an affine frame. A broad tree and its narrow
// neighbour can share a batch while leaning and spreading independently.
function plantFrame(o,s,t){
  const wide=t.s*t.spread,high=t.s*t.height;
  o.position.set(t.x,s.landHeight(t.x,t.z),t.z);
  o.rotation.set(0,t.t,0);
  o.scale.set(wide,high,t.s*t.depth);
  o.updateMatrix();
  o.matrix.elements[4]=t.lean*high*cos(t.t);
  o.matrix.elements[6]=-t.lean*high*sin(t.t);
  return o.matrix;
}
function treeModel(T,kind){
  const k=new W.Kit(),leaf={pos:[],nor:[],uv:[],col:[],shade:[],idx:[]};
  const r=rand(kind.length*31+kind.charCodeAt(1)),pine=kind==='pine',drop=kind==='willow',plum=kind==='plum';
  const bark=pine?'#564333':drop?'#66553c':plum?'#543a32':'#5a4635';
  // Tapered forks touch the bole and terminate inside their own foliage.
  function limb(a,b,r0,r1,n=3,col=bark){
    k.piece('plain',part=>k.sheet(part,(u,v)=>{
      const t=u*2*PI,q=mix(r0,r1,v);
      return [mix(a[0],b[0],v)+q*sin(t),mix(a[1],b[1],v),mix(a[2],b[2],v)+q*cos(t)];
    },n,1,.1,.65,col,(u,v)=>.69+.33*v));
  }
  function card(x,y,z,w,h,turn,tip,n,light=1){
    const c=cos(turn),s=sin(turn),b=leaf.pos.length/3,flip=r()>.5?1:-1;
    const tint=r()-.5;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const px=u*w/2,py=v*h/2*cos(tip),pz=v*h/2*sin(tip);
      leaf.pos.push(x+px*c+pz*s,y+py,z+pz*c-px*s);
      leaf.nor.push(...n);leaf.uv.push((flip*u+1)/2,(v+1)/2);
      leaf.col.push(1+tint*.31,1+tint*.045,1-tint*.25);
      leaf.shade.push(light*(.92+v*.21));
    }
    leaf.idx.push(b,b+1,b+2,b,b+2,b+3);
  }
  if(kind==='bamboo'){
    for(let i=0;i<4;i++){
      const a=i*1.6,x=cos(a)*.11,z=sin(a)*.11,h=.85+r()*.42;
      limb([x,-.15,z],[x*1.9,h,z*1.9],.022,.008,4,'#8e874b');
      for(let j=0;j<3;j++)card(x*1.7,h*(.61+j*.17),z*1.7,.45,.47,a+j*1.3,.5,[cos(a)*.5,.6,sin(a)*.5]);
    }
  }else{
    const foot=[0,-.16,0],fork=[-.027,plum?.25:.37,.013],top=[pine?.07:.09,pine?1.09:drop?.9:.94,-.02];
    limb(foot,fork,.077,.044,5);limb(fork,top,.048,.013,4);
    const arms=pine?4:drop?5:3;
    for(let i=0;i<arms;i++){
      const a=2.4*i+.35,dx=cos(a),dz=sin(a);
      const d=pine?.22-i*.033:drop?.28+.053*r():.215+.073*r();
      const y=pine?.53+i*.156:drop?.76+.085*r():(plum?.51:.65)+i*.062;
      const v=pine?i*.187:drop?.18+i*.062:i*.105;
      const joint=fork.map((p,j)=>mix(p,top[j],v)),end=[dx*d,y,dz*d];
      limb(joint,end,.031,.009);
      if(drop){
        // A horizontal cap joins the ends of the hanging fronds.
        card(end[0],y,end[2],.48,.52,-a,.78,[dx*.42,.8,dz*.42],1.08);
        for(let j=-1;j<=1;j++){
          const t=a+j*.41,l=.46+r()*.39;
          card(cos(t)*d,y-l*.33,sin(t)*d,.32+r()*.14,l,PI/2-t,-.15,[cos(t),.36,sin(t)],.92+r()*.14);
        }
      }else{
        const size=pine?.74-i*.083:plum?.48:.59;
        for(let j=0;j<4;j++){
          const t=a+j*1.57;
          card(end[0]*.78+.045*sin(t),y+.06*r(),end[2]*.78+.036*cos(t),
            size*(.96+r()*.19),size*(pine?.61:.91),t,pine?.85+.45*r():j===3?1.32:r()*.88-.44,
            [cos(t)*.6,pine?.8:.46,sin(t)*.6],.88+.08*i+.04*r());
        }
      }
    }
    const q=pine?.44:drop?.76:plum?.55:.63;
    for(let i=0;i<4;i++)card(top[0],top[1]-.014+.023*i,top[2],q,q*.87,i*1.59,i===3?1.41:.41,[cos(i)*.3,.94,sin(i)*.3],1.14);
  }
  const g=new T.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new T.Float32BufferAttribute(a,s));
  f('position',leaf.pos,3);f('normal',leaf.nor,3);f('uv',leaf.uv,2);f('color',leaf.col,3);f('shade',leaf.shade,1);g.setIndex(leaf.idx);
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
    this.shared={uTime:{value:0},uHaze:{value:new T.Color('#d8dccb')},uFar:{value:new T.Vector2(1e5,2e5)},uEye:{value:map.cam.position},uSun:{value:new T.Vector3(...SUN).normalize()},uPaper:{value:tex(A.paper())},uGrain:{value:(()=>{const b=new Uint8Array(4*65536),r=rand(40);for(let i=0;i<b.length;i++)b[i]=r()*255;const t=new T.DataTexture(b,256,256);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})()},uRes:{value:new T.Vector2(1,1)},uW:{value:1},uSnow:{value:0},uPeak:{value:0},...map.soil};
    this.models={};this.sky=null;this.owners='';
    for(const id of Object.keys(LOOKS)){const p=map.scn.provinces.find(p=>p.id===id);if(p)this.sites.push(new Site(id,p,map))}
  }
  // Where the kingdoms' colors lift off the land.
  static sites(scn){return Object.keys(LOOKS).map(id=>scn.provinces.find(p=>p.id===id))}
  *raise(s){
    PLANS[s.id](s);s.clear();yield;
    yield* this.solid(s);yield;yield* this.land(s);yield;yield* this.living(s);yield;
    s.ready=true;
  }
  site(id){return this.sites.find(s=>s.id===id&&s.ready)}
  // How much this spot belongs to one of these cities, 0 to 1.
  near(x,z){let n=0,who=null;for(const s of this.sites){if(!s.ready)continue;const d=hypot(x-s.p.x,z-s.p.y),v=1-ease((d-30)/34);if(v>n){n=v;who=s}}this.who=who;return n}
  wash(map,o={}){
    const T=this.T,L=o.look||LOOKS.xiangyang;
    const uniforms={...this.shared,map:{value:map},uLight:{value:new T.Vector3(...L.light)},
      uShade:{value:new T.Vector3(...L.shade)},uCut:{value:o.cut||0},uSway:{value:o.sway||0}};
    const defines=o.indoor?{INDOOR:1}:{};
    const finish={tile:'CLAY',brick:'RAMPART',earth:'RAMPART',bay:'TIMBER',home:'TIMBER',plank:'TIMBER',plain:'TIMBER'}[o.mat];
    if(!o.indoor&&finish&&L.patina){
      defines[finish]=1;
      uniforms.uDamp={value:L.patina.damp};
      uniforms.uStain={value:new T.Vector3(...paint(L.patina.stain))};
      uniforms.uSalt={value:new T.Vector3(...paint(L.patina.salt))};
    }
    return new T.ShaderMaterial({uniforms,defines,vertexShader:VERT,fragmentShader:WASH,
      vertexColors:true,side:o.both?T.DoubleSide:T.FrontSide});
  }
  ink(){const T=this.T;return this.inked??=new T.ShaderMaterial({uniforms:{...this.shared,uInk:{value:new T.Color('#4b3226')}},vertexShader:INKV,fragmentShader:INKF,side:T.BackSide})}
  *solid(s){
    const T=this.T,g=s.group=new T.Group();g.position.set(s.p.x,LAND,s.p.y);g.visible=false;this.map.scene.add(g);s.mats={};s.town=new T.Group();g.add(s.town);
    s.fine=[];s.inner=[];s.lines=[];const look=s.look,lamp=look.lamp;
    for(const key of Object.keys(s.kit.parts).sort((a,b)=>/[~^]/.test(a)-/[~^]/.test(b))){
      const [,mat,kind]=key.match(/^([^~^]+)([~^]?)/),geo=s.kit.geometry(key);geo.deleteAttribute('soft');geo.computeBoundingSphere();
      const map=this.models[mat==='bay'||mat==='home'?mat+s.id:mat]??=this.tex(A.surface(mat,s.look[mat])),m=new T.Mesh(geo,s.mats[mat+(kind==='^'?kind:'')]??=this.wash(map,{mat,look:kind==='^'?{...look,...lamp}:look,indoor:kind==='^'}));s.town.add(m);
      // No outlines: a dark hull around each piece lies exactly on the wall behind it, and the two flicker.
      if(kind==='~')s.fine.push(m);else if(kind==='^')s.inner.push(m);m.visible=!kind;yield;
    }
    footing(s);yield;
    // Roofs the camera must clear.
    const n=s.grid=new Float32Array(96*96);for(const b of s.kit.blocks){const q=hypot(b.w,b.d)/2;for(let j=floor((b.z-q+48));j<=b.z+q+48;j++)for(let i=floor(b.x-q+48);i<=b.x+q+48;i++){if(i<0||j<0||i>95||j>95)continue;const x=i-47.5-b.x,z=j-47.5-b.z,u=x*b.c-z*b.s,v=x*b.s+z*b.c;if(abs(u)<b.w/2+.5&&abs(v)<b.d/2+.5)n[j*96+i]=max(n[j*96+i],b.h)}}
    s.triangles=s.kit.triangles;s.detail=s.kit.count(k=>/[~^]/.test(k));s.kit.parts={};s.kit.hard=[];
  }
  *land(s){
    const T=this.T,[c,m]=yield* paintLand(s,this.map.small?1024:2048),n=this.map.small?64:96,geo=new T.PlaneGeometry(2*R,2*R,n,n);geo.rotateX(-PI/2);const p=geo.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,s.y(p.getX(i),p.getZ(i))+.05);geo.computeBoundingSphere();
    // Anything planted later stands on this mesh, not on the curve it was cut from.
    s.landHeight=(x,z)=>landHeight(p,n,x,z);
    const map=new T.CanvasTexture(c);map.premultiplyAlpha=true;map.anisotropy=min(this.map.small?2:8,this.map.r.capabilities.getMaxAnisotropy());
    s.earth=new T.ShaderMaterial({uniforms:{...this.shared,map:{value:map},uWet:{value:new T.CanvasTexture(m)},uTurf:{value:this.models.turf??=this.tex(turf())},uGrit:{value:this.models.grit??=this.tex(grit())},uHigh:{value:1},uSeason:{value:new T.Vector3(1,1,1)}},vertexShader:LANDV,fragmentShader:LANDF,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const mesh=new T.Mesh(geo,s.earth);mesh.renderOrder=-3;s.group.add(mesh);
  }
  *living(s){
    const T=this.T,g=s.town,o=new T.Object3D(),plain=this.models.plain??=this.tex(A.surface('plain')),col=new T.Color();
    /* trees and far mountains: one sheet, one call */
    s.leaves=[];const kinds=[...new Set(s.trees.map(t=>t.kind))];
    for(const kind of kinds){
      const list=s.trees.filter(t=>t.kind===kind),m=this.models['tree'+kind]??=treeModel(T,kind);
      const style={pine:'needle',bamboo:'hang',willow:'willow',plum:'plum'}[kind]||'round';
      const dab=this.models['dab'+style]??=crown(T,style);
      const wood=new T.InstancedMesh(m.wood,this.trunk??=this.wash(plain),list.length),leaf=new T.InstancedMesh(m.leaf,this['leaf'+style+s.id]??=this.wash(dab,{look:s.look,cut:.32,sway:.016,both:true}),list.length);
      list.forEach((t,i)=>{
        const matrix=plantFrame(o,s,t);
        wood.setMatrixAt(i,matrix);leaf.setMatrixAt(i,matrix);
        leaf.setColorAt(i,col.set('#fff'));
      });
      // The town is exaggerated high above the map. The ground never scales.
      for(const q of [wood,leaf]){q.frustumCulled=false;s.group.add(q)}s.leaves.push({kind,list,leaf,wood});yield;
    }
    {const at=q=>({...q,y:s.landHeight(q.x,q.z)-.02-(q.w?.3:0)}),far=[...s.peaks].sort((a,b)=>hypot(b.x,b.z)-hypot(a.x,a.z));s.greens=s.groves.map(at);
      // Mountains are see-through at the foot, so they are a second sheet laid behind the trees.
      s.grove=W.groveMesh(T,s.greens,this.shared,s.look,HAZE,null);s.range=W.groveMesh(T,far.map(at),this.shared,s.look,HAZE,null,true);s.range.renderOrder=-1;for(const m of [s.grove,s.range]){m.visible=false;s.group.add(m)}
      W.whenArt(()=>{if(this.gone)return;const c=this.models.groves??=(()=>{const t=new T.CanvasTexture(W.groveSheet());t.anisotropy=min(4,this.map.r.capabilities.getMaxAnisotropy());return t})();for(const m of [s.grove,s.range])m.material.uniforms.map.value=c;s.painted=true;this.map.draw?.()})}
    yield;s.fields=[];for(const [kind,list] of Object.entries(s.crops)){const m=W.cropField(this,s,list,kind);s.fields.push(m);s.group.add(m);yield}
    /* grass and reeds along the last stretch of the road */
    const tufts=[],gate=s.gates.find(g=>g.main);for(let i=0;i<5200&&tufts.length<(this.map.small?260:760);i++){const x=(s.r()-.5)*22,z=gate.z+1+s.r()*15;if(s.wet(x,z,-.05)||s.ponds.some(q=>q.hole&&hypot(x-q.x,z-q.z)<q.rx+.7)||s.plots.some(q=>inside(x,z,q.poly))||[...s.roads,...s.streets].some(q=>toLine(x,z,q.line)<q.w/2+.06)||!s.free(x,z,.1,.1)&&inside(x,z,s.wall))continue;const bank=s.wet(x,z,.5);const edge=s.roads.some(q=>toLine(x,z,q.line)<q.w/2+.5);if(!bank&&s.r()>(edge?.9:.02))continue;tufts.push([x,z,bank?.17+.2*s.r():.05+.08*s.r(),bank])}
    {const m=this.models.tuft??=(()=>{const b={pos:[],nor:[],uv:[],col:[],shade:[],idx:[]};for(let i=0;i<3;i++){const a=i*1.05,c=cos(a)*.5,q=sin(a)*.5,n=b.pos.length/3;for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){b.pos.push(u*c,v,u*q);b.nor.push(0,1,0);b.uv.push((u+1)/2,1-v*.98);b.col.push(1,1,1);b.shade.push(.72+.28*v)}b.idx.push(n,n+1,n+2,n,n+2,n+3)}const g=new T.BufferGeometry(),f=(k,a,q)=>g.setAttribute(k,new T.Float32BufferAttribute(a,q));f('position',b.pos,3);f('normal',b.nor,3);f('uv',b.uv,2);f('color',b.col,3);f('shade',b.shade,1);g.setIndex(b.idx);return g})();
      const blade=this.models.blade??=(()=>{
        const c=A.canvas(64),q=c.getContext('2d'),r=rand(9);
        for(let i=0;i<23;i++){
          const x=16+r()*32,l=17+r()*42,b=(r()-.5)*30,v=150+round(r()*105);
          q.fillStyle='rgb('+v+','+v+','+v+')';q.beginPath();q.moveTo(x-1.4,0);
          q.quadraticCurveTo(x+b*.17-1.6,l*.62,x+b,l);
          q.quadraticCurveTo(x+b*.17+1.6,l*.62,x+1.4,0);q.fill();
        }
        return this.tex(c,false);
      })();
      const k=s.grass=new T.InstancedMesh(m,this.wash(blade,{look:s.look,cut:.35,sway:.05,both:true}),tufts.length);
      const tone=s.look.grass;
      tufts.forEach(([x,z,h,bank],i)=>{
        const patch=clamp(.55+s.noise(x*1.2,z*1.2,2)),height=h*(.33+.72*patch);
        o.position.set(x,s.landHeight(x,z)-.014,z);o.rotation.set(0,s.r()*6,0);
        o.scale.set(h*(.74+.4*patch),height,h*.81);o.updateMatrix();
        k.setMatrixAt(i,o.matrix);k.setColorAt(i,col.set(tone[i%4]).multiplyScalar((bank?.94:1.07)+.25*patch));
      });
      k.frustumCulled=false;s.group.add(k);
    }
    yield;
    /* people, guards */
    const body=(key,n,mat)=>{const m=new T.InstancedMesh(this.models[key],mat,n);m.frustumCulled=false;g.add(m);return m};
    this.models.folk??=person(false);this.models.guard??=person(true);this.cloth??=this.wash(plain);
    s.near=this.figures(s,'folk',72);s.kneel=this.figures(s,'kneel',s.court.length);s.riders=this.figures(s,'rider',s.paths.filter(p=>p.kind==='rider').length);s.carts=this.figures(s,'cart',s.paths.filter(p=>p.kind==='cart').length);s.ploughs=this.figures(s,'plough',s.paths.filter(p=>p.kind==='plough').length);yield;
    {const q=new T.PlaneGeometry(1,1);q.rotateX(-PI/2);const m=s.spots=new T.InstancedMesh(q,this.spotted??=new T.ShaderMaterial({vertexShader:SPOTV,fragmentShader:SPOTF,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),440);m.frustumCulled=false;m.renderOrder=-2;m.count=0;g.add(m)}
    const dyes=s.look.dyes;
    const F=W.figures;for(const p of s.guards)p.kind='soldier';for(const p of [...s.paths,...s.idle,...s.guards,...s.court]){p.kind??='folk';p.c??=s.r();const o=F.outfit(p,p.c*57|0),q=(p.c*331.7)%1;p.wear=o.wear;p.woman=!!o.woman;p.hold=p.tool=o.hold;p.dye0=dyes[floor(p.c*dyes.length)];p.coat=new T.Color(o.dye||p.dye0);p.sash=new T.Color(o.sash||(p.kind==='rider'?F.COATS[floor(q*F.COATS.length)]:F.SASH[floor(q*F.SASH.length)]));p.size=p.kind==='ruler'?1.16:p.kind==='folk'&&!p.role&&!p.shop&&q>.93?.66:.95+.13*((p.c*17.3)%1);if(p.size<.7){p.wear=[p.wear[0],q>.965?F.P.buns:F.P.knot,0,0];p.hold=0}}
    s.folk=body('folk',s.paths.length+s.idle.length,this.cloth);s.folk.setColorAt(0,col);
    s.guards.sort((a,b)=>!!a.camp-!!b.camp);s.army=s.guards.length;s.troop=body('guard',s.guards.length,this.cloth);s.troop.setColorAt(0,col);
    /* boats */
    s.fleet=[];for(const big of [false,true]){const list=s.boats.filter(b=>b.big===big);if(!list.length)continue;this.models['boat'+big]??=boat(big);const m=body('boat'+big,list.length,this.cloth);list.forEach((b,i)=>m.setColorAt(i,col.set('#fff')));s.fleet.push({list,meshes:[m]})}
    yield;
    /* flags: the cloth carries the kingdom, nothing else does */
    const pole=new W.Kit();pole.cyl(0,0,0,.022,.014,1,5,{col:'#4b382b'});const cloth=new T.PlaneGeometry(1,1,7,3);cloth.translate(.5,-.5,0);
    s.poles=new T.InstancedMesh(pole.geometry('plain'),this.cloth,s.flags.length);s.banner=new T.ShaderMaterial({uniforms:{...this.shared,map:{value:null}},vertexShader:FLAGV,fragmentShader:FLAGF,side:T.DoubleSide});s.cloths=new T.InstancedMesh(cloth,s.banner,s.flags.length+s.hang.length);s.hang.forEach((h,i)=>{o.rotation.set(0,0,0);o.position.set(h.p[0]-h.w/2,h.p[1],h.p[2]);o.scale.set(h.w,h.h,.05);o.updateMatrix();s.cloths.setMatrixAt(s.flags.length+i,o.matrix)});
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
    const mesh=new T.InstancedMesh(g,skin(false),n),ink={visible:false,count:0};mesh.setColorAt(0,new T.Color());mesh.frustumCulled=false;mesh.count=0;s.town.add(mesh);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    return {n,count:0,mesh,ink,wear,gait,sash,put(p,matrix,step,amp,roll=0){if(this.count>=n)return false;const i=this.count++;mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,p.coat);wear.setXYZW(i,...p.wear);gait.setXYZW(i,step,amp,roll,p.hold||0);sash.setXYZ(i,p.sash.r,p.sash.g,p.sash.b);return true},
      done(){mesh.count=ink.count=this.count;this.count=0;if(mesh.count)for(const a of [mesh.instanceMatrix,mesh.instanceColor,wear,gait,sash])a.needsUpdate=true}};
  }
  crowd(s,t){
    const now=t;
    const o=this.o??=new this.T.Object3D(),low=this.low,eye=this.map.cam.position,strolling=this.map.walk>.05,grow=ease((112-(this.high||0))/34),ex0=eye.x-s.p.x,ez0=eye.z-s.p.y,spot=s.spots,sd=-atan2(-SUN[2],-SUN[0]);let far=0,troop=0,spots=0;
    const shade=(x,y,z,w,l,turn=sd,push=.4)=>{if(spots>=440)return;o.position.set(x+cos(turn)*l*push,y+.012,z-sin(turn)*l*push);o.rotation.set(0,turn,0);o.scale.set(l*1.25,1,w);o.updateMatrix();spot.setMatrixAt(spots++,o.matrix)};
    // People step round you as you pass.
    const apart=(x,z,r)=>{const a=x-ex0,b=z-ez0,d=hypot(a,b)||1e-4;return strolling&&d<r?[ex0+a/d*mix(d,r,.9),ez0+b/d*mix(d,r,.9)]:[x,z]};
    // Nobody walks between you and the person you are talking to.
    const ring=[],talk=this.map.talk,tx=talk?talk[0]-ex0:0,tz=talk?talk[1]-ez0:0,tl=tx*tx+tz*tz||1;
    const inside=low>.5&&s.hallAt&&hypot(s.hallAt[0]-ex0,s.hallAt[2]-ez0)<5;
    const stand=(p,x,y,z,turn,step,amp)=>{if(p.work){p.hold=p.face!==undefined?0:p.tool;amp=.06}
      if(!p.fixed&&p.y===undefined)[x,z]=apart(x,z,p.face===undefined?.23:.36);if(talk&&p.face===undefined&&!p.fixed){const k=clamp(((x-ex0)*tx+(z-ez0)*tz)/tl,0,1),a=x-ex0-k*tx,b=z-ez0-k*tz,d=hypot(a,b);if(d<.2&&k<.92){const e=(a*-tz+b*tx<0?-1:1)*(.24-d)/sqrt(tl);x+=-tz*e;z+=tx*e}}p.X=x;p.Z=z;if(p.face!==undefined){turn=p.face;amp=.1;step=PI/2+.3*sin(t*1.3)}const q=hypot(x-ex0,z-ez0),k=p.size*(low>.5?clamp((q-(strolling?.06:3))*9):1)*grow;if(k<.01)return;
      const close=q<7&&low>.3;if(close&&strolling&&p.y===undefined&&W.groundAt&&!p.fixed)y=p.foot=W.groundAt(this,s,x,z,p.foot??y);if(q<(inside?9:20)&&low>.2){shade(x,y,z,.075*k,.085*k,sd,0);if(!inside||p.y===undefined)shade(x,y,z,.07*k,.17*k,sd,.46)}
      o.position.set(x,y,z);o.rotation.set(0,turn,0);o.scale.setScalar(k);o.updateMatrix();
      if(close){ring.push([q,p,o.matrix.clone(),step,amp]);return}
      if(p.kind==='soldier'){s.troop.setMatrixAt(troop,o.matrix);s.troop.setColorAt(troop++,p.coat)}else{s.folk.setMatrixAt(far,o.matrix);s.folk.setColorAt(far++,p.coat)}
    };
    s.paths.forEach((p,i)=>{const t=p.pause??now;let u=(p.u+p.v*t)%p.l;if(u<0)u+=p.l;let j=1;while(j<p.at.length-1&&p.at[j]<u)j++;const a=p.line[j-1],b=p.line[j],l=p.at[j]-p.at[j-1]||1,f=(u-p.at[j-1])/l,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,x=mix(a[0],b[0],f)-dz*p.o,z=mix(a[1],b[1],f)+dx*p.o,y=this.floor(s,x,z),turn=atan2(dx,dz)+(p.v<0?PI:0),v=abs(p.v),run=p.v*t+p.u,way=p.v<0?-run:run;
      if(p.kind==='rider'||p.kind==='cart'||p.kind==='plough'){const m=p.kind==='rider'?s.riders:p.kind==='cart'?s.carts:s.ploughs,[X,Z]=apart(x,z,p.kind==='rider'?.26:.34),k=p.size*grow*(low>.5?clamp((hypot(X-ex0,Z-ez0)-(strolling?.1:3.2))*6):1);if(k<.01)return;if(low>.2){shade(X,y,Z,.13*k,.3*k,turn-PI/2,0);if(p.kind==='cart')shade(X-sin(turn)*.19,y,Z-cos(turn)*.19,.2*k,.3*k,turn-PI/2,0)}o.position.set(X,y,Z);o.rotation.set(0,turn,0);o.scale.setScalar(k);o.updateMatrix();m.put(p,o.matrix,way/.2*2*PI,.75,way/(.52*W.figures.TALL));return}
      const amp=clamp(v/.13,.4,1);stand(p,x,y,z,turn,way/(.145*amp)*2*PI+i,amp)});
    const lit=low>.5&&s.hallAt&&hypot(s.hallAt[0]-ex0,s.hallAt[2]-ez0)<24;for(const m of s.inner)m.visible=lit;s.kneel.mesh.visible=lit;s.kneel.ink.visible=false;for(const g of s.lamps){g.visible=lit;if(lit)g.material.opacity=.34+.025*sin(t*.9+g.position.x*9)}
    if(lit){for(const p of s.court){o.position.set(p.x,p.y,p.z);o.rotation.set(0,p.t+.05*sin(t*.3+p.c*20),0);o.scale.setScalar(p.size);o.updateMatrix();s.kneel.put(p,o.matrix,PI/2+.5*sin(t*.7+p.c*30),.1)}s.kneel.done()}
    for(const p of s.idle)if(p.y===undefined||lit)stand(p,p.x,p.y??this.floor(s,p.x,p.z),p.z,p.t+(p.work?.03:.12)*sin(t*.5+p.c*9),p.work?t*(1.5+p.c)+p.c*20:PI/2+.3*sin(t*.9+p.c*20),.12);
    for(let i=0;i<s.army;i++){const p=s.guards[i];stand(p,p.x,this.floor(s,p.x,p.z),p.z,p.t,PI/2,.05)}
    ring.sort((a,b)=>a[0]-b[0]);for(const [q,p,m,step,amp] of ring){if(s.near.put(p,m,step,amp));else if(p.kind==='soldier'){s.troop.setMatrixAt(troop,m);s.troop.setColorAt(troop++,p.coat)}else{s.folk.setMatrixAt(far,m);s.folk.setColorAt(far++,p.coat)}}
    s.folk.count=far;s.troop.count=troop;for(const m of [s.folk,s.troop])if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
    for(const m of [s.near,s.riders,s.carts,s.ploughs])m?.done();spot.count=spots;if(spots)spot.instanceMatrix.needsUpdate=true;
    for(const {list,meshes} of s.fleet){list.forEach((b,i)=>{o.position.set(b.x,.02+.02*sin(t*1.1+b.p),b.z+.05*sin(t*.3+b.p));o.rotation.set(.015*sin(t*.9+b.p),b.t,.03*sin(t*.8+b.p));o.scale.setScalar(1);o.updateMatrix();for(const m of meshes)m.setMatrixAt(i,o.matrix)});for(const m of meshes)m.instanceMatrix.needsUpdate=true}
    for(const p of s.puffs){const k=(t*.12+p.i/4+p.at[0])%1;p.m.position.set(p.at[0]+k*.7,p.at[1]+k*1.9,p.at[2]);p.m.scale.setScalar(.16+k*.75);p.m.material.opacity=.3*sin(PI*k)}
    for(const q of s.mists)q.m.position.x=q.x+1.2*sin(t*.05+q.x);
  }
  floor(s,x,z){const d=this.deck(s,x,z);return d>0?d-.008:.052+s.y(x,z)}
  deck(s,x,z){for(const q of s.decks){const dx=q.b[0]-q.a[0],dz=q.b[1]-q.a[1],l=dx*dx+dz*dz,u=((x-q.a[0])*dx+(z-q.a[1])*dz)/l;if(u>-.03&&u<1.03&&abs((x-q.a[0])*dz-(z-q.a[1])*dx)/sqrt(l)<q.w)return q.y(clamp(u))}return 0}
  // Colours that follow the campaign: the owner's flags and the season's leaves.
  dress(game){
    if(!game)return;const T=this.T,season=game.s.turn%4;
    for(const s of this.sites){if(!s.ready)continue;const f=game.F[this.map.own(s.id)],mine=f.id===game.s.player,key=f.id+season+mine;if(s.dressed===key)continue;s.dressed=key;
      const c=A.canvas(128,96),g=c.getContext('2d');g.fillStyle=W.sealInk(f);g.fillRect(0,0,128,96);g.clearRect(112,0,16,14);g.clearRect(112,38,16,14);g.clearRect(112,80,16,16);g.strokeStyle='#f6e7c0';g.lineWidth=5;g.strokeRect(7,7,98,82);W.factionPin(g,56,48,25,{...f,color:'#f6e7c0'},false);s.banner.uniforms.map.value?.dispose();s.banner.uniforms.map.value=new T.CanvasTexture(c);
      const tone=new T.Color(),warm=new T.Color();
      for(const {kind,list,leaf} of s.leaves){const set=s.look.trees[kind]||s.look.trees.leaf;list.forEach((t,i)=>{tone.set(set[floor(t.c*set.length)]);if(kind==='leaf'&&season!==1){if(season===0&&t.c>.84)tone.set(t.c>.92?'#e9bdb8':'#e3cbbd');else if(season)tone.lerp(warm.set(SEASON[season]),season===2?.35+.5*t.c:.6)}if(kind==='plum'&&season!==0)tone.set(season===2?'#c98a52':season===3?'#9a948a':'#83994f');if(kind==='willow'&&season>1)tone.lerp(warm.set(SEASON[season]),.4);tone.multiplyScalar(1.13*t.light);leaf.setColorAt(i,tone)});leaf.instanceColor.needsUpdate=true}
      // The painted trees keep their own greens; the season washes over them.
      {const a=s.grove.geometry.attributes.tone,TONE=s.look.tone,group={grove:'leaf',poplar:'leaf',pines:'pine',firs:'pine',bamboo:'pine'};s.greens.forEach((q,i)=>{const k=group[q.kind]||q.kind,set=TONE[k]||['#ffffff'];tone.set(set[floor(q.c*set.length)]);
        if(k==='leaf'){if(season===0)tone.lerp(warm.set('#ffe9e0'),.35);if(season===2)tone.lerp(warm.set(q.c>.5?'#f0b45e':'#e08a52'),.55+.35*q.c);if(season===3)tone.lerp(warm.set('#b9ac98'),.7)}
        else if(k==='willow'){if(season>1)tone.lerp(warm.set(season===2?'#e6c476':'#b3a88e'),.6)}
        else if(k==='plum'&&season)tone.set(season===1?'#9fbf7e':season===2?'#d99a5c':'#a39a8e');
        a.setXYZ(i,tone.r*(q.light||1),tone.g*(q.light||1),tone.b*(q.light||1))});a.needsUpdate=true}
      for(const m of s.fields)m.season(season);
      s.earth.uniforms.uSeason.value.set(...[[1,1.02,.97],[.95,1.03,.9],[1.06,.97,.82],[.97,.97,1]][season]);this.shared.uSnow.value=season===3?.55:0;
      s.army=s.guards.length-(mine?0:s.guards.filter(q=>q.camp).length);
    }
  }
  // Painted distance, only ever seen once the camera drops to the horizon. A
  // third of the circle is painted and repeated, so the ridges stay fine.
  horizon(s){
    const T=this.T,L=s.look,X=2048,Y=640,foot=Y-70,c=A.canvas(X,Y),g=c.getContext('2d'),n=noise(31),h=g.createLinearGradient(0,0,0,foot);h.addColorStop(0,L.sky[0]);h.addColorStop(.6,L.sky[1]);h.addColorStop(1,L.sky[2]);g.fillStyle=h;g.fillRect(0,0,X,Y);
    for(let i=0;i<58;i++){const x=(n(i*3.1,2,1)*.9+.5)*X,y=96+(n(i*1.7,8,1)*.6+.5)*(foot-246),w=90+260*abs(n(i*2.3,4,1));for(const d of [-X,0,X]){const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(255,252,240,'+(.16+.3*abs(n(i*4.1,3,1)))+')');q.addColorStop(.6,'rgba(255,252,240,.1)');q.addColorStop(1,'rgba(255,252,240,0)');g.save();g.translate(x+d,y);g.scale(w*1.5,w*(.04+.1*abs(n(i*1.3,6,1))));g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()}}
    const base=paint(L.hills),haze=paint(L.haze),ring=(x,k,o)=>{const u=x/X*2*PI;return n(cos(u)*k+o,sin(u)*k+o,5)};
    for(let layer=0;layer<4;layer++){const t=layer/3,col=base.map((v,i)=>round(255*mix(haze[i],v,.22+.4*t))),tall=L.peaks[layer],y=x=>foot-tall*(.12+1.5*max(0,ring(x,1.6+layer*1.1,layer*9+4)+.3)+.34*abs(ring(x,7+layer*3,layer)));
      g.beginPath();g.moveTo(0,foot+4);for(let x=0;x<=X;x+=2)g.lineTo(x,y(x));g.lineTo(X,foot+4);g.closePath();const q=g.createLinearGradient(0,foot-tall,0,foot);q.addColorStop(0,'rgb('+col+')');q.addColorStop(1,L.haze);g.fillStyle=q;g.fill();
      g.beginPath();for(let x=0;x<=X;x+=2)g.lineTo(x,y(x));g.strokeStyle='rgba(52,66,66,'+(.07+.13*t)+')';g.lineWidth=1;g.stroke();
      g.strokeStyle='rgba(52,66,66,'+(.03+.07*t)+')';for(let x=6;x<X;x+=5+abs(n(x,layer,1))*9){const top=y(x),d=tall*.34*abs(n(x*.7,5,1));g.beginPath();g.moveTo(x,top+2);g.quadraticCurveTo(x+3,top+d*.6,x+(n(x,9,1))*9,top+d);g.stroke()}}
    g.fillStyle=L.haze;g.fillRect(0,foot-1,X,Y-foot+1);
    const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;map.repeat.x=3;const q=1500*2*PI/3/X,m=new T.Mesh(new T.CylinderGeometry(1500,1500,Y*q,60,1,true),new T.MeshBasicMaterial({map,side:T.BackSide,depthWrite:false,depthTest:false,fog:false}));m.geometry.translate(0,Y*q/2-(Y-foot)*q,0);
    m.renderOrder=-20;m.frustumCulled=false;m.visible=false;this.map.scene.add(m);
    /* and the sky goes on overhead */
    const cap=new T.Mesh(new T.ConeGeometry(1502,900,60,1,true),new T.MeshBasicMaterial({color:L.sky[0],side:T.BackSide,depthWrite:false,depthTest:false,fog:false}));cap.position.y=Y*q-(Y-foot)*q+448;cap.renderOrder=-21;cap.frustumCulled=false;m.add(cap);
    const e=A.canvas(512,256),b=e.getContext('2d'),r=b.createRadialGradient(150,110,0,150,110,46);r.addColorStop(0,'rgba(214,92,58,.9)');r.addColorStop(.93,'rgba(208,84,52,.82)');r.addColorStop(1,'rgba(208,84,52,0)');b.fillStyle=r;b.fillRect(80,40,140,140);b.strokeStyle='#3b4547';b.lineCap='round';for(const [x,y,q] of [[330,92,9],[356,80,7],[372,98,8],[398,88,6],[412,108,7],[344,120,6],[438,96,5]]){b.lineWidth=q*.28;b.beginPath();b.moveTo(x-q,y-q*.3);b.quadraticCurveTo(x-q*.4,y-q*.55,x,y);b.quadraticCurveTo(x+q*.4,y-q*.55,x+q,y-q*.3);b.stroke()}
    const sun=new T.Mesh(new T.PlaneGeometry(620,310),new T.MeshBasicMaterial({map:new T.CanvasTexture(e),transparent:false,alphaTest:0,depthWrite:false,depthTest:false,fog:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor}));sun.position.set(s.id==='luoyang'?-300:-330,s.id==='luoyang'?600:520,-1380);sun.lookAt(0,0,0);sun.renderOrder=-19;sun.frustumCulled=false;m.add(sun);return m;
  }
  // Highest thing under this spot, for the camera to clear.
  roof(x,z){const s=this.who;if(!s)return 0;const a=x-s.p.x+47.5,b=z-s.p.y+47.5,i=floor(a),j=floor(b),f=a-i,g=b-j,at=(i,j)=>i<0||j<0||i>95||j>95?0:s.grid[j*96+i];return max(s.rise(x-s.p.x,z-s.p.y),mix(mix(at(i,j),at(i+1,j),f),mix(at(i,j+1),at(i+1,j+1),f),g))}
  update(view,t,w,h,dpr){
    const s=this.who,low=this.low=view.low;this.high=view.d;const u=this.shared;u.uTime.value=t;u.uRes.value.set(w*dpr,h*dpr);
    u.uW.value=dpr*mix(.36,.7,ease(1-view.d/190));
    for(const q of this.sites){if(!q.ready)continue;const size=q.size*view.px;q.group.visible=q===s||!s||view.d>150;q.town.scale.set(1,1+.3*ease((view.d-150)/500),1);q.earth.uniforms.uHigh.value=ease((view.d-95)/230);for(const l of q.lines)l.visible=size>34;const fine=size>70,lively=view.d<110&&q===s;for(const m of [q.folk,q.troop,q.near.mesh,q.near.ink,q.spots,q.riders?.mesh,q.riders?.ink,q.carts?.mesh,q.carts?.ink,q.ploughs?.mesh])if(m)m.visible=lively;for(const m of q.fields)m.visible=view.d<64&&q===s;q.grass.visible=view.d<52&&q===s;q.grass.scale.y=max(.01,ease((52-view.d)/20));q.grove.visible=!!q.painted&&view.px>1.1;q.range.visible=!!q.painted&&u.uPeak.value>.01&&q===s;for(const l of q.leaves)l.leaf.visible=l.wood.visible=view.px>2.4;for(const p of q.puffs)p.m.visible=view.d<120&&q===s;for(const m of q.mists){m.m.visible=view.d<240&&q===s;m.m.material.opacity=.34*ease((240-view.d)/120)*(1-.45*low)}q.poles.visible=fine;const dense=view.d<78&&q===s;if(!dense)for(const m of q.fine)m.visible=false;else{const e=this.map.cam.position,X=e.x-q.p.x,Z=e.z-q.p.y;for(const m of q.fine){const b=m.geometry.boundingSphere,f=max(0,hypot(b.center.x-X,b.center.z-Z)-b.radius);m.visible=low<.5||f<(this.map.walk>.5?17:36)}}if(!lively)for(const m of q.inner)m.visible=false}
    for(const q of this.sites)if(q.ready){const on=q===s&&view.pitch<.95;if(on&&!q.dome)q.dome=this.horizon(q);if(q.dome){q.dome.visible=on;q.dome.position.copy(this.map.cam.position)}}
    const k=view.near*ease((260-view.d)/150);if(s){u.uHaze.value.set(s.look.haze);u.uFar.value.set(mix(4000,view.d*1.9+22,k),mix(9000,view.d*4.4+84,k))}else u.uFar.value.set(1e5,2e5);
    u.uRise.value=ease((640-view.d)/520);u.uPeak.value=ease((165-view.d)/85);
    this.wild=k;this.map.scene.fog.color.copy(u.uHaze.value);this.map.scene.fog.near=u.uFar.value.x;this.map.scene.fog.far=u.uFar.value.y;
    if(s&&view.d<120)this.crowd(s,t);
  }
  dispose(){this.gone=true;for(const m of Object.values(this.models)){m.dispose?.();m.wood?.dispose();m.leaf?.dispose()}this.shared.uPaper.value.dispose()}
}
// The plan of one city as plain data, for tests and for the art side.
W.layCity=(id,p,map)=>{const s=new Site(id,p,map);PLANS[id](s);s.clear();return s};
W.within=inside;W.Cities3D=Cities;W.solidCity=id=>!!LOOKS[id];W.cityLooks=LOOKS;
})(window.WARFARE);
