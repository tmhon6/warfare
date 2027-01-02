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
    // Cool river haze, blue kiln tiles, oxidised ridges and straw in the hamlets.
    name:'襄陽',roofs:['#355866','#506468','#88735d','#6b8987','#686653','#48605b','#918883','#524e51'],ridge:'#82b8a2',hallRoof:'#1c5562',thatch:'#b39b6c',gilt:'#c29759',
    wall:'#9d9f8e',wallTop:'#ccc9ae',stone:'#bcbba7',post:'#245252',trim:'#173b48',
    gate:{tiers:2,slope:.182,lift:.105,depth:.62},
    house:{slope:.39,lift:.034,hip:.33,court:.14},
    patina:{stain:'#394634',salt:'#c7c8a2',damp:.86},
    bay:{post:'#285653',wall:'#e0e9d7',beam:'#1e4952',frame:'#303f39',glow:'#dba96b'},
    base:'#a7b590',fields:['#759781','#a2b489','#c5bb87','#85a597','#bdc58c','#7da29b','#a5b586'],wet:.55,bund:'#566e56',
    floor:'#adb9ad',street:'#c5cfc1',road:'#b7baa0',water:'#45aba0',deep:'#195969',rock:'#647e78',rockLit:'#d6dcc2',
    light:[1.01,1.08,1.07],shade:[.61,.76,.85],haze:'#b6dcd9',sky:['#5189a3','#78bccc','#c3e7e0'],hills:'#668985',mist:1,
    trees:{leaf:['#648060','#a2a463','#43745e','#78844a','#a18c53','#58857b'],willow:['#98ad58','#738e4e','#a3af77','#618863'],pine:['#3c6458','#486f5d','#375453','#69805a'],bamboo:['#839c57','#6b904c','#638574']}
  },
  luoyang:{
    // Dry loess, smoke-grey tile, iron-rich clay and the dark palace roof.
    name:'洛陽',roofs:['#654d44','#505568','#945f49','#655e67','#897c68','#483e42','#a07e5b','#746855'],ridge:'#908065',hallRoof:'#392f40',gold:'#e7a939',thatch:'#c2a065',gilt:'#dca65b',
    wall:'#c48956',wallTop:'#edcb87',stone:'#e4c59a',post:'#c32e19',trim:'#7d3326',
    gate:{tiers:3,slope:.141,lift:.063,depth:.47},
    house:{slope:.34,lift:.017,hip:.12,court:.32},
    patina:{stain:'#624737',salt:'#e0b57c',damp:.34},
    bay:{post:'#a33c26',wall:'#f0d6a4',beam:'#793626',frame:'#5d2b22',glow:'#dfa965'},
    base:'#c9b77f',fields:['#d5b871','#c29854','#9da669','#dbba86','#a1a86c','#b49560','#ddbc7c'],wet:0,bund:'#897044',
    floor:'#d4b988',street:'#e3c897',road:'#d4b37b',water:'#87a9a3',deep:'#517c81',rock:'#9f8d67',rockLit:'#e2d7ad',
    light:[1.1,1.035,.91],shade:[.75,.68,.68],haze:'#ecdfc0',sky:['#7a86aa','#edb17f','#ffe0a4'],hills:'#988f74',mist:.35,
    trees:{leaf:['#8d913e','#68804c','#b5944f','#536c43','#9d9c5a','#7a7052'],willow:['#9f9c55','#969344','#7a8f59'],pine:['#3f564b','#587855','#5d6741'],plum:['#d39287','#e7baad','#b57062','#efcfad']}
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
// Waterways are fixed. Group the longer bends into short spans so a
// footstep or a route search only projects onto nearby segments.
const bends=new WeakMap();
function nearLine(x,z,line,r){
  let spans=bends.get(line);
  if(!spans){
    spans=[];
    for(let a=0;a<line.length-1;a+=8){
      const b=min(a+8,line.length-1);
      let left=Infinity,right=-Infinity,front=Infinity,back=-Infinity;
      for(let i=a;i<=b;i++){
        const p=line[i];
        left=min(left,p[0]);right=max(right,p[0]);
        front=min(front,p[1]);back=max(back,p[1]);
      }
      spans.push({a,b,left,right,front,back});
    }
    bends.set(line,spans);
  }
  for(const q of spans){
    if(x<q.left-r||x>q.right+r||z<q.front-r||z>q.back+r)continue;
    for(let i=q.a+1;i<=q.b;i++){
      const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1];
      const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));
      if(hypot(x-a[0]-t*dx,z-a[1]-t*dz)<r)return true;
    }
  }
  return false;
}
function toLine(x,z,line){let best=1e9;for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));best=min(best,hypot(x-a[0]-t*dx,z-a[1]-t*dz))}return best}
function bend(pts,n=8){const out=[];for(let j=1;j<pts.length;j++){const a=pts[j-2]||pts[j-1],b=pts[j-1],d=pts[j],e=pts[j+1]||d;for(let m=0;m<n;m++){const t=m/n,u=t*t;out.push([0,1].map(i=>b[i]+.5*((d[i]-a[i])*t+(2*a[i]-5*b[i]+4*d[i]-e[i])*u+(3*b[i]-a[i]-3*d[i]+e[i])*u*t)))}}out.push(pts.at(-1));return out}

// Fixed sunlight direction keeps the baked shadows on the architecture.
// The sky light, sun colour, soil, moisture and plants change independently.
const SEASONS=[
  {sky:['#94b7c4','#ffd2cb','#fff0d3'],haze:'#ebd6c6',sun:[1.08,.93,.87],ambient:[1.06,.98,1.03],
    field:[.96,1.08,.9],water:[.99,1.06,1.05],rain:.32,snow:0,grass:'#b7ca76'},
  {sky:['#407aa3','#84c2de','#ecf0da'],haze:'#b5dadb',sun:[1.05,1.13,1.16],ambient:[.83,.97,1.08],
    field:[.73,.99,.82],water:[.62,.97,.99],rain:.94,snow:0,grass:'#4b852e'},
  {sky:['#8b97a9','#efb57e','#f9db9e'],haze:'#f1c28c',sun:[1.27,.95,.64],ambient:[1.01,.9,.89],
    field:[1.12,.91,.67],water:[1.12,.88,.68],rain:.05,snow:0,grass:'#db8b37'},
  {sky:['#8299b0','#ccd9e3','#f8f9fc'],haze:'#d3e0e9',sun:[.83,.93,1.05],ambient:[.87,.99,1.16],
    field:[.9,.91,.99],water:[.96,.99,1.09],rain:.18,snow:.64,grass:'#ad9c80'}
];

/* ---- one city ---- */
class Site{
  constructor(id,p,map){
    this.id=id;this.p=p;this.map=map;this.look=LOOKS[id];this.kit=new W.Kit();this.kit.houseStyle=this.look.house;this.kit.wallAccess=ladderSite(id);this.r=rand([...id].reduce((n,c)=>n*31+c.charCodeAt(0),7));this.noise=noise(id.length*97+id.charCodeAt(0));
    this.trees=[];this.paths=[];this.flags=[];this.boats=[];this.smokes=[];this.guards=[];this.idle=[];this.court=[];this.glows=[];this.hang=[];this.held=[];this.streets=[];this.roads=[];this.waters=[];this.ponds=[];this.floors=[];this.hills=[];this.gates=[];this.anchors={};this.decks=[];this.ready=false;
    for(const line of W.riverLines(map.scn)){const near=line.map(([x,y])=>[x-p.x,y-p.y]);if(near.some(([x,z])=>hypot(x,z)<R+12))this.waters.push({line:near,w:9*(line.wide||1),river:true})}
  }
  clear(){
    const streets=[...this.roads,...this.streets],kept=[];
    // Keep the main sightline open. River trees lean over the water,
    // while the avenue has small court gardens behind the stone lanterns.
    const flanks=this.id==='xiangyang'?
      [['willow',-2.3,14.84,.94],['leaf',-1.74,15.2,.68],['willow',2,14.63,.86],
       ['pine',-3.24,10.71,1.05],['willow',2.8,10.96,.85],['bamboo',2.34,11.08,.78],
       ['bamboo',-1.8,11,.62],['leaf',4.86,10.82,.71],['willow',-5.1,10.61,.76]]:
      [['pine',-3.83,19.54,1.1],['leaf',3.62,19.82,1.05],['plum',3.3,20.61,.84],
       ['plum',-2.18,21.94,1.55],['plum',2.31,21.58,1.33],['leaf',-2.93,21.06,.99]];
    const state=this.r;this.r=rand(4197);
    for(const args of flanks)this.tree(...args);
    // Two trees on the inner bank frame the crossing even on a narrow phone.
    // Keep the gate opening and the line of sentries clear.
    if(this.id==='xiangyang'){
      this.tree('plum',-1.43,11.51,2.24);
      this.tree('willow',1.68,11.47,1.12);
    }
    this.r=state;
    for(const t of this.trees){
      // Avoid the torn outer edge, where the campaign relief shows through.
      if(hypot(t.x,t.z)>R*.875||this.wet(t.x,t.z,.055))continue;
      if(streets.some(q=>toLine(t.x,t.z,q.line)<q.w/2+.22))continue;
      if(kept.some(b=>(t.x-b.x)**2+(t.z-b.z)**2<(.18*(b.s+t.s))**2))continue;
      kept.push(t);
    }
    this.trees=kept;
  }
  hold(x,z,w,d){this.held.push([x-w/2,z-d/2,x+w/2,z+d/2])}
  free(x,z,w,d){const a=x-w/2,b=z-d/2,c=x+w/2,e=z+d/2;return !this.held.some(h=>a<h[2]&&c>h[0]&&b<h[3]&&e>h[1])}
  wet(x,z,gap=0){return this.waters.some(q=>nearLine(x,z,q.line,q.w/2+gap))||this.ponds.some(q=>hypot((x-q.x)/q.rx,(z-q.z)/q.rz)<1+gap/min(q.rx,q.rz))}
  rise(x,z){
    let y=0;for(const q of this.hills){const u=(x-q.x)/(q.r*(q.sx||1)),v=(z-q.z)/(q.r*(q.sz||1)),d=u*u+v*v;if(d<1){const n=this.noise(x*.17+q.x,z*.17+q.z,4),ridge=1-abs(this.noise(x*.11+9+q.x,z*.11+q.z,3))*2.1;y=max(y,q.h*(1-d)**1.35*(.62+.42*ridge+.34*n))}}
    return max(0,y);
  }
  // Ground of the shared world under this spot, hills of the city included.
  y(x,z){const q=hypot(x,z);return this.rise(x,z)*(1-ease((q-36)/9))+(q>24?max(0,this.map.at(this.p.x+x,this.p.y+z)-LAND):0)}
  tree(kind,x,z,s=1){
    // Preserve the layout RNG, including the subsequent people and shops.
    const size=s*(1.05+this.r()*.5),t=this.r()*6.3,c=this.r();
    const r=rand(round((x+54)*19007+(z+54)*32911+t*4096));
    if(kind==='leaf'&&this.id==='xiangyang'&&abs(x)<15&&r()<.27)kind='bamboo';
    if(kind==='leaf'&&this.id==='luoyang'&&abs(x)<2&&r()<.28)kind='plum';
    const spread=(kind==='pine'?.86:1)*(.74+.51*r());
    const height=(kind==='pine'?1.16:kind==='plum'?.79:1)*(.84+.33*r());
    this.trees.push({kind,x,z,s:size,t,c,spread,height,depth:spread*(.76+.4*r()),
      lean:(r()-.5)*(kind==='willow'?.38:.23),light:.89+.24*r()});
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
      for(const g of [-1,1])k.merlons(-w/2+.14,g*(d/2-.13),w/2-.14,g*(d/2-.13),h,{col:L.wall,mat});
      if(main)k.light(()=>{
        // An inset painted timber lintel, carried on two dark corbels.
        const width=this.id==='xiangyang'?1.42:1.78,H=width/6.4,b=h-H-.081;
        const Z=d*.5-.012;
        k.box(0,b-.035,Z-.037,width+.15,H+.07,.12,{col:'#58392b'});
        for(const sign of [-1,1]){
          k.box(0,b+(sign<0?-.018:H+.004),Z+.021,width+.14,.014,.02,{col:L.gilt});
          k.box(sign*(width*.5+.018),b-.02,Z+.016,.032,H+.04,.04,{col:L.post});
          k.box(sign*(width*.5+.028),b-.099,Z-.037,.108,.068,.119,{col:L.trim,lean:-.015});
        }
        const a=width/2;
        k.piece(this.id==='xiangyang'?'crossing':'riders',p=>k.face(p,
          [[-a,b,Z+.025],[a,b,Z+.025],[a,b+H,Z+.025],[-a,b+H,Z+.025]],
          [[0,0],[1,0],[1,1],[0,1]],'#ffffff'));
      });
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
        if(main&&i===min(1,n-1)){
          // Hang the inscription just outside the upper rail. Looking up
          // from the bridge, the sill used to cut through the characters.
          const face=D0*.455+.035;
          for(const side of [-1,1])k.box(side*.29,y+hh*.44,bd/2+.04,.042,.041,2*(face-bd/2),{col:L.post});
          k.board(L.name,0,y+hh*.26,face,min(.86,bw*.3),hh*.44);
        }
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
  *pack(x0,z0,x1,z1,w,d,ok,small){
    for(let z=z0;z<z1;z+=.31){
      yield;
      for(let x=x0;x<x1;x+=.29){
        if(!s_free(this,x,z,w,d)||[[-1,-1],[1,-1],[1,1],[-1,1]].some(([a,b])=>!ok(x+a*w/2,z+b*d/2)))continue;
        this.hold(x,z,w+.04,d+.06);const t=(this.r()-.5)*.12;
        if(small)this.kit.house(x,z,w*.88,d*.66,t,{roof:this.look.roofs[floor(this.r()*this.look.roofs.length)],h:.29+.06*this.r()});else this.lot(x,z,w,d,t,this.r()>.5);
      }
    }
  }
  ward(x0,z0,x1,z1,w=1.36,d=1.28){const n=max(1,round((x1-x0)/w)),m=max(1,round((z1-z0)/d)),a=(x1-x0)/n,b=(z1-z0)/m;for(let j=0;j<m;j++)for(let i=0;i<n;i++)for(const g of [1,-1]){const x=g*(x0+(i+.5)*a),z=z0+(j+.5)*b;if(this.free(x,z,a*.9,b*.86))this.lot(x,z,a*1.02,b*1.02,0,g<0)}}
  ship(x,z,turn,big=false){this.boats.push({x,z,t:turn,big,p:this.r()*6})}
  people(line,n,{wide=.3,speed=.16,kind='folk'}={}){let l=0;const at=[0];for(let i=1;i<line.length;i++)at.push(l+=hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));for(let i=0;i<n;i++)this.paths.push({line,at,l,u:this.r()*l,o:(this.r()-.5)*wide*2,v:speed*(.7+.6*this.r())*(this.r()>.5?1:-1),c:this.r(),kind})}
  // People who have stopped: a few talking in a ring, or one minding a stall.
  chat(x,z,n=3,q=.13){const a=this.r()*6;for(let i=0;i<n;i++){const e=a+i/n*2*PI+(this.r()-.5)*.5;this.idle.push({x:x+q*sin(e),z:z+q*cos(e),t:e+PI,c:this.r()})}}
  wait(x,z,t,more){const p={x,z,t,c:this.r(),...more};this.idle.push(p);return p}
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
function* xiangyang(s){
  const k=s.kit,r=s.r,L=s.look;
  const wall=s.wall=[[-9,-9.5],[-2,-11],[5,-9.8],[10.2,-4.5],[12,3],[9.5,8.6],[6,9.5],[-6,9.5],[-10,6.5],[-11,-1]];
  s.size=12;s.hills.push({x:-29,z:3,r:12.5,h:7.6,sz:1.15},{x:-24,z:19,r:10,h:5},{x:-37,z:-13,r:10,h:5.4},{x:-38,z:22,r:11,h:6.5},{x:18,z:34,r:10,h:4.4,sx:1.3});
  s.waters.push({line:bend([[-19,-16.5],[-14.8,-12],[-14.4,-2],[-13.6,8],[-7.5,12.9],[0,13.1],[8,12.8],[13,10.8],[20,7.5]]),w:2.5});
  const side=(a,b,u)=>({x:mix(a[0],b[0],u),z:mix(a[1],b[1],u),t:-atan2(b[1]-a[1],b[0]-a[0])+PI});
  const W1=side(wall[8],wall[9],.5),E1=side(wall[3],wall[4],.5),N1=side(wall[1],wall[2],.5);
  const gates=[{x:0,z:9.5,w:3.3},{x:W1.x,z:W1.z,w:2.3},{x:E1.x,z:E1.z,w:2.3},{x:N1.x,z:N1.z,w:2.3}];
  s.circuit(wall,gates,{h:1.15,t:.95});
  yield;
  s.gate(0,9.5,0,{w:3.3,main:true,name:'south'});
  yield;
  s.gate(W1.x,W1.z,W1.t,{w:2.3,levels:1,name:'west'});s.gate(E1.x,E1.z,E1.t,{w:2.3,levels:1,name:'east'});s.gate(N1.x,N1.z,N1.t,{w:2.3,levels:1,name:'north'});
  yield;
  wall.forEach(([x,z],i)=>{if(i===6||i===7)return;const river=i===2||i===4;s.tower(x,z,river?.5:.1*i,river?{w:2,h:1.25,storeys:3,s:1.15}:{w:1.5,h:1.2,storeys:1,flag:i%2===0})});
  s.floors.push({poly:wall,col:L.floor});
  const main=[[0,15.5],[0,9.5],[0,3],[-.7,-1.6]],east=[[0,2.6],[6,1.2],[E1.x,E1.z],[15.6,-.9]],west=[[0,2.6],[-5.5,2.2],[W1.x,W1.z],[-16.5,2.6]],north=[[4,1.7],[3.8,-5],[N1.x,N1.z],[1.6,-13.9]];
  s.streets.push({line:main,w:1.15},{line:east,w:.85},{line:west,w:.85},{line:north,w:.75});
  s.roads.push({line:[[0,15],[-.4,24],[-4,34],[-5.5,46]],w:1.15},{line:[[1.6,-20.3],[2.4,-30],[5,-46]],w:1.05},{line:[[-16,2.6],[-18,10],[-16,18],[-7,27],[-2.5,31]],w:.7});
  for(const q of s.streets)for(let i=1;i<q.line.length;i++)for(let j=0;j<=8;j++){const u=j/8;s.hold(mix(q.line[i-1][0],q.line[i][0],u),mix(q.line[i-1][1],q.line[i][1],u),q.w+.15,q.w+.15)}
  yield;
  // The governor's hall, where Liu Biao once held court.
  const H=[-.7,-5.4];s.hold(H[0],H[1]+.1,7.3,7);
  k.hall(H[0],H[1]-.6,4,1.9,0,{open:'room',bays:7,name:'荊州',room:(k,q)=>warRoom(s,k,q),ground:'plank',tint:'#8f6f50',inner:'#aebdb8',roof:L.hallRoof,ridge:L.ridge,stone:L.stone,post:L.post,levels:2,h:.72,rise:1,base:.3,steps:1});
  yield;
  k.hall(H[0],H[1]-3,3.2,1.2,0,{roof:L.roofs[1],ridge:L.ridge,stone:L.stone,post:L.post,h:.52,rise:.7,base:.18});
  for(const g of [-1,1])k.hall(H[0]+g*2.75,H[1]+.5,2.5,.95,-g*PI/2,{roof:L.roofs[2],ridge:L.ridge,stone:L.stone,post:L.post,h:.45,rise:.55,base:.12,fine:4});
  for(const [a,b,c,d] of [[-3.6,3.5,-3.6,-3.3],[3.6,-3.3,3.6,3.5],[-3.6,-3.3,3.6,-3.3]])s.fence(H[0]+a,H[1]+b,H[0]+c,H[1]+d,{h:.42});
  s.fence(H[0]-3.6,H[1]+3.5,H[0]+3.6,H[1]+3.5,{h:.42,gap:1.3});k.hall(H[0],H[1]+3.5,1.5,.6,0,{open:'through',roof:L.roofs[0],ridge:L.ridge,post:L.post,h:.5,rise:.42,base:.06,over:.24,fine:4});
  s.floors.push({poly:[[H[0]-3.5,H[1]-3.2],[H[0]+3.5,H[1]-3.2],[H[0]+3.5,H[1]+3.4],[H[0]-3.5,H[1]+3.4]],col:L.street});s.anchors.cityHall=[H[0],2.9,H[1]];
  for(const g of [-1,1]){s.tree('pine',H[0]+g*1.5,H[1]+2.2,.8);s.flags.push({x:H[0]+g*1.05,y:0,z:H[1]+3.9,h:1.1,w:.38})}
  yield;
  // Barracks and a drill yard by the south-east wall.
  s.hold(6.3,5.3,6.4,4.6);for(let i=0;i<4;i++)k.house(4.1+i*1.45,3.9,1.9,.62,PI/2,{roof:L.roofs[i%5],h:.36});
  for(let i=0;i<3;i++)k.house(4.6+i*1.7,7.1,1.3,.6,0,{roof:L.roofs[(i+2)%5],h:.34});s.floors.push({poly:[[3.4,5.1],[9,5.1],[9,6.5],[3.4,6.5]],col:'#d9c9a2'});
  for(let i=0;i<14;i++)s.guards.push({x:4.3+(i%7)*.5,z:5.55+floor(i/7)*.45,t:PI,yard:true});
  // Round granaries.
  s.hold(-6.6,-5.8,4,4.4);for(let i=0;i<6;i++){const x=-7.7+(i%3)*1.15,z=-7+floor(i/3)*1.5;k.cyl(x,0,z,.42,.4,.55,12,{mat:'earth',col:'#d2c29a'});k.cyl(x,.52,z,.58,.02,.5,12,{mat:'thatch',col:L.thatch,cap:false});k.cast(x,z,.9,.9,.8)}
  yield;
  // Market.
  s.hold(-5,5.4,4.6,2.7);['#8aa39c','#b58a5f','#7c9190','#a7a178','#94695a'].forEach((c,i)=>{for(const j of [0,1]){const x=-6.7+i*.85,z=4.9+j*1.1;for(const a of [-1,1])for(const b of [-1,1])k.cyl(x+a*.27,0,z+b*.2,.018,.018,.3,4,{col:'#5b4636',cap:false});k.roof(x,.3,z,.68,.56,.12,{kind:'gable',mat:'plain',col:j?c:['#8aa39c','#a7a178'][i%2],fine:1,lift:0});k.box(x,0,z,.5,.14,.26,{col:'#8f7558'});k.cast(x,z,.6,.5,.3)}});
  for(let i=0;i<5;i++)for(const j of [0,1])k.put(-6.7+i*.85,0,4.9+j*1.1,0,()=>k.close(()=>k.light(()=>wares(k,i+j*3,.14,.42,.2))));
  yield;
  [[.46,8.3],[-.46,7.5],[.46,6.3],[-.46,5.6],[.48,4.4],[2.3,2.72],[-2.1,2.78],[3.6,2.3]].forEach(([x,z],i)=>stall(s,x,z,z<3&&i>4?PI:x>0?-PI/2:PI/2,i));
  for(let i=0;i<9;i++)for(const g of [-1,1])shopSign(s,g*.66,8.55-i*.72-(g>0?.34:0),g,i+(g>0?3:0));for(let i=0;i<6;i++)shopSign(s,1.6+i*.72,2.42-i*.17,0,i+2);
  well(s,-1.1,1.7);for(const [x,z] of [[.72,7.2],[-.7,6.5],[.7,5.3],[-.72,4.6],[-.95,15.5],[-1.2,8.7]])clutter(s,x,z);
  yield;
  // Everyone else, packed in lots that follow the walls.
  yield* s.pack(-10.6,-10.6,11.8,9.2,1.36,1.24,(a,b)=>inside(a,b,wall)&&toLine(a,b,[...wall,wall[0]])>.72);
  yield* s.pack(-10.6,-10.6,11.8,9.2,1.02,.8,(a,b)=>inside(a,b,wall)&&toLine(a,b,[...wall,wall[0]])>.66,true);
  yield;
  // The bridge and the road camp.
  bridge(s,0,11.5,0,14.8,1.05);
  yield;
  // Fancheng keeps the other bank.
  const fort=[[-5,-27.8],[7,-28.4],[8.6,-22.6],[-3.8,-21.4]];s.held.push([-5.4,-29,9,-21]);s.circuit(fort,[{x:1.9,z:-21.96,w:2.2}],{h:.9,t:.75,towers:3});s.gate(1.9,-21.96,-.096,{w:2.2,h:1.05,levels:1,name:'fancheng',hd:.66,rise:.45});
  fort.forEach(([x,z],i)=>s.tower(x,z,.2*i,{w:1.2,h:1,storeys:1,flag:i<2}));s.floors.push({poly:fort,col:L.floor});
  for(let z=-26.9;z<-23;z+=1.5)for(let x=-3.4;x<7;x+=1.6)if(abs(x-1.9)>.9)s.lot(x+(r()-.5)*.2,z,1.3,1.15,(r()-.5)*.1,r()>.5);
  k.hall(1.9,-26.2,2.2,1,0,{roof:L.hallRoof,ridge:L.ridge,stone:L.stone,post:L.post,h:.5,rise:.6,base:.16,fine:4});
  // A bridge of boats across the Han.
  pontoon(s,1.55,-13.6,1.75,-20.2);
  yield;
  // Riverfront: jetties, a stockade in the water, lookouts and the fleet.
  const bank=[[14.2,-9.6],[16.3,-5],[17.2,-.8],[17.5,3.2]];
  k.bar(bank.map(([x,z])=>[x-.3,0,z]),.5,.16,{mat:'brick',col:L.stone});
  for(const [x,z,l] of [[16.4,-5.6,2.3],[17.1,-1,2.7],[17.3,3,2.2]]){k.put(x+l/2-.3,.1,z,0,()=>{k.box(0,0,0,l,.07,.42,{mat:'plain',col:'#a58a66'});for(let i=0;i<5;i++)for(const g of [-1,1])k.cyl(-l/2+.2+i*(l-.4)/4,-.3,g*.18,.03,.03,.48,5,{col:'#5d4733'})});}
  for(let i=0;i<22;i++){const u=i/21,x=mix(20.4,20.9,sin(u*PI)),z=mix(-7.5,5.2,u);k.cyl(x,-.3,z,.045,.02,.85,5,{col:'#70573e'})}
  for(const [x,z] of [[15,-7.8],[16.5,2.9],[16.4,6.2]])lookout(s,x,z);
  s.ship(18.9,-4.1,.15,true);s.ship(18.4,2.1,-.1);s.ship(19.2,2.6,.05);s.ship(19.1,4.4,.2);s.ship(18.4,-6.7,.3);s.ship(-6,-16.9,1.6);s.ship(11,-14.2,1.9);s.anchors.navy=[18.2,1.5,-1];
  for(const [x,z,t] of [[13.7,-4.5,.1],[14.7,4.1,0],[14.8,6,0],[12.9,-6.9,.4]])k.house(x,z,1.5,.62,t+PI/2,{roof:L.roofs[1],h:.36});
  for(const [x,z] of [[-2.7,16.2],[-4.3,15.9],[-3.4,17.9],[-5.4,17.6],[-7.6,16.4],[8.2,15.6],[9.9,16.3],[8.8,17.7]])k.house(x,z,1.1,.6,(r()-.5)*.5,{roof:r()>.5?L.thatch:L.roofs[2],mat:'thatch',h:.3});
  yield;
  // Zhuge Liang's cottage at Longzhong, in the hills to the west.
  const c=[-20.6,-2.2],y=s.rise(...c);k.put(c[0],y,c[1],.5,()=>{k.house(0,0,1.3,.7,0,{roof:L.thatch,mat:'thatch',h:.34});k.house(-1.05,.5,.8,.55,1.2,{roof:L.thatch,mat:'thatch',h:.28})});s.wood('bamboo',-21.3,-3.4,2.6,1.7,46,.8);s.wood('bamboo',-19.6,-.2,2,1.2,26,.72);
  const t=[-24.2,16.4];k.put(t[0],s.rise(...t)-.05,t[1],0,()=>{k.box(0,0,0,.9,.1,.9,{col:L.stone});for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.3,.1,b*.3,.035,.035,.5,5,{col:L.post});k.roof(0,.6,0,1.1,1.1,.5,{col:L.roofs[0],ridge:L.ridge,lift:.12})});
  s.wood('bamboo',-15.8,8.5,1.1,5,40,.75);s.wood('bamboo',-12.5,15.8,4.5,1.5,44,.75);
  for(let i=0;i<30;i++){const u=i/29;s.tree('willow',mix(-12.6,-5.5,u)+(r()-.5),14.7+(r()-.5)*.5-4*max(0,.5-u)*.6,.72)}
  for(let i=0;i<12;i++)for(const g of [-1,1])s.tree('willow',mix(3.4,12,i/11),14.5+(g>0?.2:-.1)+r()*.3,.7);
  for(let i=0;i<20;i++){s.tree('willow',mix(-26,-3,i/19),-13.1-3*ease(i/8)*.2+r()*.7-(i<5?2:0),.75);s.tree('willow',mix(22.9,31,i/19)+r(),mix(-6,12,i/19),.75)}
  yield;
  hillTrees(s,'pine',420,'leaf');
  s.people([...main.slice(0,3),[-.55,-.85]],26,{wide:.38});s.people([...main.slice(0,1),[0,24],[-3.6,33]],14,{wide:.3});s.people(east,20,{wide:.28});s.people(west,14,{wide:.28});s.people(north,10,{wide:.24});s.people([[1.55,-13.8],[1.75,-20.2],[1.9,-22]],7,{wide:.12});s.people([[-6.9,5.45],[-3,5.45]],16,{wide:.22,speed:.05});s.people([[16.9,-5.6],[16.2,-1],[16.8,3]],10,{wide:.2,speed:.1});
  s.people([[0,24],...main],3,{wide:.22,speed:.34,kind:'rider'});s.people([[-4,34],[-.4,24],...main.slice(0,3)],4,{wide:.24,speed:.11,kind:'cart'});s.people(east,2,{wide:.2,speed:.3,kind:'rider'});
  for(let i=0;i<5;i++)for(const j of [0,1]){s.wait(-6.7+i*.85,4.62+j*1.1,0,{shop:TRADE[(i+j*3)%6]});if(r()>.3)s.wait(-6.85+i*.85+r()*.3,5.18+j*1.1,PI)}
  for(const [x,z,n] of [[.5,16.3,3],[-.62,16.9,2],[.42,7.9,3],[-.45,6.4,2],[.48,5.1,4],[-.42,4,3],[.9,2,3],[-1.5,2.1,2],[-.3,.2,3],[2.6,1.5,2]])s.chat(x,z,n);
  s.cast={magistrate:s.wait(.46,15.2,-.5,{role:'magistrate'}),partyA:s.wait(-.3,7.75,.9,{role:'partyA'}),partyB:s.wait(.16,7.95,-1.6,{role:'partyB'}),traveler:s.wait(-.82,1.62,-1.2,{role:'traveler'})};
  s.anchors.guardCity=[-2.9,2.1,9.5];s.anchors.cityWalk=[2.1,.75,15.3];
  deliveries(s,-1.33,10.5,.17,false);
  deliveries(s,1.35,11.04,-.36,true);
  camp(s,1.35,15.1);
  s.arrive={x:0,z:9.6,wide:1,start:[0,15.7]};
}

/* ---- Luoyang: an imperial capital on one axis ---- */
function* luoyang(s){
  const k=s.kit,r=s.r,L=s.look,X=13,Z=18;
  const wall=s.wall=[[-X,-Z],[X,-Z],[X,Z],[-X,Z]];s.size=17;
  s.hills.push({x:-12,z:-29,r:9,h:2.7,sx:2.3,sz:.62},{x:17,z:-29.5,r:9,h:2.3,sx:2.2,sz:.6});
  const gates=[{x:0,z:Z,w:5.2},{x:-7.6,z:Z,w:2.5},{x:7.6,z:Z,w:2.5},{x:-5,z:-Z,w:2.5},{x:5,z:-Z,w:2.5},...[-5,7].flatMap(z=>[{x:-X,z,w:2.5},{x:X,z,w:2.5}])];
  s.circuit(wall,gates,{h:1.4,t:1.15,mat:'earth',lean:.16,towers:2.9});
  yield;
  s.gate(0,Z,0,{w:5.2,d:1.9,h:1.55,ways:[[-1.5,.74,.84],[0,.95,1.06],[1.5,.74,.84]],levels:2,hw:3.9,hd:1,rise:.72,main:true,name:'south',mat:'earth'});
  yield;
  for(const g of [-1,1]){yield;que(s,g*4.1,Z+1.5,1);s.gate(g*7.6,Z,0,{w:2.5,levels:1,mat:'earth',h:1.5,name:g<0?'southwest':'southeast'});s.gate(g*5,-Z,PI,{w:2.5,levels:1,mat:'earth',h:1.5,name:g<0?'northwest':'northeast'});for(const z of [-5,7])s.gate(g*X,z,g*PI/2,{w:2.5,levels:1,mat:'earth',h:1.5,name:(g<0?'west':'east')+(z<0?'-upper':'-lower')})}
  for(const a of [-1,1])for(const b of [-1,1])s.tower(a*X,b*Z,0,{w:2.1,h:1.5,storeys:2,s:1.1});
  s.floors.push({poly:wall,col:L.floor});
  const main=[[0,23],[0,Z],[0,-1.4]],cross=z=>[[-X-4,z],[X+4,z]];
  s.streets.push({line:main,w:2.3,grand:true},{line:cross(7),w:1.05},{line:[[-X-4,-5],[-7.9,-5]],w:1},{line:[[7.9,-5],[X+4,-5]],w:1},{line:[[-7.6,Z],[-7.6,-16.5]],w:.9},{line:[[7.6,Z],[7.6,-16.5]],w:.9},{line:[[-X+1,-.6],[X-1,-.6]],w:1.1},{line:[[-12,13],[12,13]],w:.7});
  s.roads.push({line:[[0,22],[0,34],[2,46]],w:1.5},{line:[[-X-3,7],[-26,8],[-46,6]],w:1.1},{line:[[X+3,7],[28,9],[46,12]],w:1.1},{line:[[5,-Z-1],[6,-26],[2,-46]],w:.9});
  s.hold(0,8.6,3.7,21);for(const z of [7,-.6])s.hold(0,z,26,1.35);for(const g of [-1,1]){s.hold(g*7.6,0,1.15,36);s.hold(g*10.5,-5,6,1.3);s.hold(g*10,13,8.5,.95);s.hold(g*3.6,13,5.5,.95)}
  yield;
  // The palace city.
  const px=7,pz=-16.6,pf=-1.8;s.hold(0,(pz+pf)/2,15,pf-pz+.5);const red={h:.72,col:'#b64a34',cap:L.roofs[0]};
  s.fence(-px,pf,-px,pz,red);s.fence(px,pz,px,pf,red);s.fence(-px,pz,px,pz,red);for(const g of [-1,1])s.fence(g*px,pf,g*2.5,pf,red);s.fence(-px,-5.2,-1.5,-5.2,red);s.fence(px,-5.2,1.5,-5.2,red);
  const royal={roof:L.hallRoof,ridge:L.gold,stone:L.stone,post:L.post};
  k.put(0,0,pf,0,()=>{k.arch(5,.95,1.2,{mat:'plain',col:'#b94d36',top:L.stone,ways:[[-1.3,.56,.66],[0,.72,.78],[1.3,.56,.66]],lean:.04})});
  k.put(0,.95,pf,0,()=>k.hall(0,0,4,.8,0,{...royal,base:.05,h:.52,rise:.66,levels:2,over:.34}));
  for(const g of [-1,1])que(s,g*3.5,pf+1.4,.94,'#b94d36');
  k.hall(0,-5.2,3,1,0,{...royal,open:'through',bays:5,base:.16,h:.6,rise:.66,steps:1});
  yield;
  k.hall(0,-9.6,7,2.5,0,{...royal,open:'room',name:'嘉德殿',room:(k,q)=>throne(s,k,q),tint:'#8c7f78',inner:'#fff0d2',base:.27,terraces:3,h:.98,rise:1.35,levels:2,over:.62,steps:3,fine:6,kind:'hip',bays:11,upper:.5});s.anchors.cityHall=[0,4.9,-9.6];
  yield;
  k.hall(0,-14.3,5,1.6,0,{...royal,base:.25,h:.7,rise:.95,terraces:1,over:.5,fine:6,kind:'court'});
  for(const g of [-1,1]){k.hall(g*5.3,-8.9,4.4,1.1,-g*PI/2,{...royal,base:.16,h:.55,rise:.66});k.hall(g*5.1,-13.7,2,1.1,0,{...royal,base:.14,h:.5,rise:.6});k.hall(g*4.6,-3.4,2.6,.8,0,{...royal,ridge:L.ridge,base:.1,h:.46,rise:.5,fine:4});for(const z of [-3.6,-7.3,-12])s.tree('pine',g*2.6,z,.72)}
  s.floors.push({poly:[[-px,pz],[px,pz],[px,pf],[-px,pf]],col:'#f0e4c6'});
  yield;
  // Ancestral temple and altar of soil, one on each hand.
  for(const g of [-1,1]){s.hold(g*4.4,3.2,4.4,5.2);k.hall(g*4.4,2.5,2.9,1.3,0,{...royal,ridge:L.ridge,base:.3,h:.56,rise:.8,levels:g<0?2:1});for(const [a,b,c,d] of [[-2,2.5,-2,-2.4],[2,-2.4,2,2.5],[-2,-2.4,2,-2.4]])s.fence(g*4.4+a,3.2+b,g*4.4+c,3.2+d,{h:.4});s.fence(g*4.4-2,5.7,g*4.4+2,5.7,{h:.4,gap:.9});for(const q of [-1.3,1.3])s.tree('pine',g*4.4+q,4.8,.6)}
  yield;
  // Offices along the bronze camel avenue.
  for(const g of [-1,1])for(const z of [9.3,11.2,14.4,16.2]){s.hold(g*3.5,z,3.1,1.75);k.hall(g*3.6,z,1.35,.9,-g*PI/2,{roof:L.roofs[1],ridge:L.ridge,stone:L.stone,post:L.post,h:.5,rise:.55,base:.12,fine:4});k.house(g*4.7,z,1.3,.55,PI/2,{roof:L.roofs[2]})}
  for(let z=.6;z<17;z+=.98)for(const g of [-1,1]){if(abs(z-7)<.8||abs(z-13)<.5)continue;s.tree('leaf',g*1.55,z,.62)}
  for(const g of [-1,1])camel(s,g*1.15,1.2,g);
  yield;
  // Markets east and west, then the wards, mirrored across the axis.
  for(const g of [-1,1]){s.hold(g*10.3,3.2,3.8,3.2);['#b5503a','#d2a255','#8c9a83','#c98e5f'].forEach((c,i)=>{for(let j=0;j<3;j++){const x=g*(8.95+i*.9),z=2.2+j*1;for(const a of [-1,1])for(const b of [-1,1])k.cyl(x+a*.28,0,z+b*.2,.018,.018,.32,4,{col:'#6b4434',cap:false});k.roof(x,.32,z,.7,.58,.13,{kind:'gable',mat:'plain',col:(i+j)%2?c:'#e6d3ab',fine:1,lift:0});k.cast(x,z,.6,.5,.3)}})}
  yield;
  for(const [a,b,c,d] of [[8.15,-16.9,12.3,-5.6],[8.15,-4.4,12.3,-1.2],[8.15,0,12.3,1.6],[8.15,4.85,12.3,6.45],[8.15,7.6,12.3,12.6],[8.15,13.45,12.3,16.95],[5.25,7.6,7.1,12.6],[5.25,13.45,7.1,16.95]]){s.ward(a,b,c,d);yield}
  yield;
  for(const g of [-1,1])for(let i=0;i<4;i++)for(let j=0;j<3;j++)k.put(g*(8.95+i*.9),0,2.2+j,0,()=>k.close(()=>{k.box(0,0,0,.52,.13,.24,{col:'#8f6a48'});k.light(()=>wares(k,i+j*2,.13,.44,.2))}));
  yield;
  [[1,16.4],[-1,15.2],[1,14.5],[-1,12.3],[1,11.6],[-1,10.4],[1,9.1],[-1,5.9],[1,5.1],[-1,3.4]].forEach(([x,z],i)=>stall(s,x,z,x>0?-PI/2:PI/2,i));
  for(const g of [-1,1]){for(let i=0;i<5;i++){shopSign(s,g*(2.6+i*.85),13.42,0,i+(g>0?3:0));shopSign(s,g*(2.9+i*.95),7.62,0,i+(g>0?5:1))}for(let i=0;i<8;i++)shopSign(s,g*7.08,16.4-i*1.15,g,i);well(s,g*6.4,13);well(s,g*8.9,-.55)}
  for(const [x,z] of [[1.28,15.6],[-1.28,13.8],[1.28,10.3],[-1.28,9.3],[1.28,4.3],[2.2,Z+1.1],[-2.3,Z+1],[6.9,12.2],[-6.9,9.2]])clutter(s,x,z);
  yield;
  // White Horse Temple, west of the walls.
  const t=[-23.5,1.5];s.held.push([t[0]-3.2,t[1]-3.6,t[0]+3.2,t[1]+3.6]);k.put(t[0],0,t[1],0,()=>{k.hall(0,-1.7,2.6,1.2,0,{roof:L.hallRoof,ridge:L.ridge,stone:L.stone,post:L.post,h:.55,rise:.7,base:.18});
    let y=0,q=1.2;k.box(0,0,1.1,1.6,.24,1.6,{mat:'brick',topMat:'plain',col:L.stone});y=.24;for(let i=0;i<5;i++){k.box(0,y,1.1,q,.4,q,{mat:'bay',topMat:null,nx:3,nz:3});y+=.4;k.roof(0,y,1.1,q+.5,q+.5,i===4?.62:.24,{col:L.hallRoof,ridge:L.ridge,skirt:i===4?0:.46,lift:.07});y+=i===4?.62:.13;q*=.86}k.cyl(0,y-.04,1.1,.05,.01,.5,6,{col:L.gold});k.cast(0,1.1,1.3,1.3,y)});
  for(const [a,b,c,d] of [[-2.6,3,-2.6,-3],[2.6,-3,2.6,3],[-2.6,-3,2.6,-3]])s.fence(t[0]+a,t[1]+b,t[0]+c,t[1]+d,{h:.4,col:'#c8735a'});s.fence(t[0]-2.6,t[1]+3,t[0]+2.6,t[1]+3,{h:.4,col:'#c8735a',gap:1});s.wood('plum',t[0],t[1],4.3,4.2,40,.66);
  for(const g of [-1,1])for(const z of [Z+2.1,Z+3.5,Z+4.7])k.put(g*1.45,0,z,0,()=>{k.box(0,0,0,.2,.12,.2,{col:L.stone,lean:.02});k.box(0,.12,0,.11,.2,.11,{col:L.stone});k.box(0,.32,0,.19,.15,.19,{mat:'bay',topMat:null,nx:1,nz:1});k.roof(0,.47,0,.38,.38,.13,{col:L.hallRoof,ridge:L.gold,fine:2,lift:.03});k.cast(0,0,.2,.2,.5)});
  yield;
  // The floating bridge over the Luo, and the road inn beyond it.
  const mid=s.waters.filter(q=>q.river).map(q=>q.line.filter(([x])=>abs(x)<5).map(v=>v[1])).flat().filter(z=>z>Z&&z<40),bz=mid.length?mid.reduce((a,b)=>a+b)/mid.length:26;pontoon(s,0,bz-2.3,0,bz+2.3,1.3);
  for(const [x,z,q] of [[7.3,20.9,0],[9,21.4,.1],[-7.2,20.9,0],[-8.9,21.4,-.1],[-3.9,bz+4,0],[-5.5,bz+4.6,.1],[5.6,bz+4.6,0],[7.2,bz+4.2,0]])k.house(x,z,1.25,.66,q,{roof:L.roofs[floor(r()*4)],h:.34});
  for(let i=0;i<26;i++)for(const g of [-1,1])s.tree('leaf',g*(1.3+(i<4?.3:0)),bz+3.4+i*.72,.66);
  for(let i=0;i<22;i++){s.tree('willow',-30+i*2.1+r(),bz-3.2+abs(i-11)*.12*(i<11?-.5:-2)+r()*.5,.72)}
  yield;
  for(let i=0;i<9;i++){const a=r()*2*PI,q=23+r()*17,x=cos(a)*q,z=sin(a)*q*.9;if(!s.wet(x,z,2)&&!s.near(x,z)&&s.rise(x,z)<.1)village(s,x,z)}
  s.wood('leaf',-20,14,6,4,26,.7);s.wood('leaf',22,-3,5,8,34,.7);hillTrees(s,'pine',150,'leaf');
  yield;
  s.people(main,54,{wide:.95});s.people([[0,23],[0,34],[2,45]],22,{wide:.4});s.people(cross(7),30,{wide:.36});for(const g of [-1,1]){s.people([[g*7.6,Z],[g*7.6,-16]],16,{wide:.3});s.people([[g*8.5,2.7],[g*12,2.7]],12,{wide:.3,speed:.05})}s.people([[-3,-6.32],[3,-6.32]],10,{wide:.5,speed:.05});
  s.people([[0,34],...main],6,{wide:.6,speed:.36,kind:'rider'});s.people([[0,34],...main],5,{wide:.7,speed:.12,kind:'cart'});s.people(cross(7),3,{wide:.3,speed:.3,kind:'rider'});s.people(cross(7),2,{wide:.3,speed:.11,kind:'cart'});
  for(let i=0;i<4;i++)for(const g of [-1,1])for(let j=0;j<3;j++){s.wait(g*(8.95+i*.9),1.94+j,0,{shop:TRADE[(i+j*2)%6]});if(r()>.35)s.wait(g*(8.95+i*.9)+.12,2.5+j,PI)}
  for(const [x,z,n] of [[1.5,Z+3,3],[-1.5,Z+1.7,2],[.9,Z+1.5,3],[-.8,15.4,3],[1,13.9,4],[-.95,11.8,2],[.85,10.2,3],[-.9,8.3,4],[1,6.2,3],[-1,4.5,3],[.8,2.6,2],[-.6,.9,3],[1.9,.3,3]])s.chat(x,z,n,.14);
  s.cast={magistrate:s.wait(.5,Z+2.35,-.35,{role:'magistrate'}),partyA:s.wait(-.42,16.35,.9,{role:'partyA'}),partyB:s.wait(.06,16.5,-1.5,{role:'partyB'}),traveler:s.wait(6.12,13.1,-1.3,{role:'traveler'})};
  s.anchors.guardCity=[-4.1,3,Z+1.5];s.anchors.cityWalk=[2.6,.75,Z+2.9];camp(s,1.85,Z+2.7);
  deliveries(s,-2.04,Z+1.49,.42,true);
  deliveries(s,1.74,Z+1.56,-.16,false);
  s.arrive={x:0,z:Z+.2,wide:1.3,start:[0,Z+3.1]};
}

// The silhouettes and merchandise along the main road are part of the
// existing masonry batches. Leave the passage, the flags and the bridge free.
function streetCraft(s){
  const k=s.kit,river=s.id==='xiangyang',gold='#efb745',ivory='#ffedbe',lacquer='#b0231c',
    teal='#087778',ink='#163e4b',red='#e44f27',honey='#f99b28',dark='#512d25';
  const box=(x,y,z,w,h,d,col)=>k.box(x,y,z,w,h,d,{col,bottom:true});
  const rod=(x,y,z,r,h,col)=>k.cyl(x,y,z,r,r,h,8,{col});
  const uv=[[0,0],[.1,0],[.1,.1],[0,.1]];
  // Embroidered figures are faceted in relief, with separate front and rear.
  function inlay(b,pts,col){
    const [a,d,e]=pts;
    if((d[0]-a[0])*(e[1]-a[1])<(d[1]-a[1])*(e[0]-a[0]))pts.reverse();
    k.face(b,pts,uv,col);
  }
  function oval(b,x,y,z,w,h,col,n=14){
    const at=i=>[x+w*cos(2*PI*i/n),y+h*sin(2*PI*i/n),z];
    for(let i=0;i<n;i++)k.face(b,[[x,y,z],at(i),at(i+1)],uv,col);
  }
  function ribbon(point,n,col){
    k.piece('plain',b=>{
      k.sheet(b,point,n,1,1,1,col);
      k.sheet(b,(u,v)=>point(1-u,v),n,1,1,1,col,()=>.84);
    });
  }
  function sun(x,y,z,r){
    k.piece('plain',b=>{
      for(let i=0;i<12;i++){
        const a=i*PI/6,at=(l,t)=>[x+r*l*cos(a+t),y+r*l*sin(a+t),z];
        inlay(b,[at(.52,0),at(.69,-.18),at(1,0),at(.69,.18)],i%2?ivory:gold);
      }
      oval(b,x,y,z+.003,.58*r,.58*r,gold,20);
      oval(b,x,y,z+.006,.4*r,.4*r,'#95211b',20);
      oval(b,x,y,z+.009,.27*r,.27*r,ivory,18);
    });
  }
  function tassel(x,y,z,size,col){
    rod(x,y-.06*size,z,.008*size,.061*size,gold);
    k.cyl(x,y-.15*size,z,.022*size,.009*size,.09*size,7,{col});
    rod(x,y-.069*size,z,.016*size,.025*size,gold);
  }
  function junk(x,z,turn,q,color){
    k.put(x,0,z,turn,()=>{
      const frame=(u,v,side)=>{
        const f=u*2-1;
        return [.87*f,-.14+.32*v+.135*f*f,side*(.12+.14*v)*(1-.77*f*f)];
      };
      k.piece('plain',b=>{
        for(const side of [-1,1]){
          for(const [lo,hi,c] of [[0,.66,'#58372a'],[.66,.86,teal],[.86,1,'#c49958']])
            k.sheet(b,(u,v)=>frame(side>0?u:1-u,mix(lo,hi,v),side),10,1,1,1,c);
          const face=[frame(side<0?0:1,0,-1),frame(side<0?0:1,0,1),frame(side<0?0:1,1,1),frame(side<0?0:1,1,-1)];
          k.face(b,side>0?face.reverse():face,uv,ink);
        }
        k.sheet(b,(u,v)=>frame(u,1,1-2*v),10,1,1,1,'#b9874e');
      });
      for(const side of [-1,1])for(let i=0;i<3;i++)rod(side*.19,.18,-.12+i*.12,.014,.18,dark);
      rod(.085,.17,0,.024,1.47,dark);rod(.085,1.64,0,.03,.05,gold);
      const sail=(u,v,d=0)=>[.085+.16*v+(u-.43)*(1.11-.32*v),
        .39+v*1.02+.13*u+.10*u*v,.032+.16*sin(PI*u)+.004*sin(PI*6*v)+d];
      for(let i=0;i<6;i++){
        ribbon((u,v)=>sail(u,(i+v)/6),10,i===0||i===5?color:i%2?'#f7d999':'#ffe8ba');
      }
      for(let i=0;i<=6;i++)ribbon((u,v)=>sail(u,i/6+(v-.5)*.015,.012),10,'#99582e');
      // A round shipowner's mark, bent with the sail.
      k.piece('plain',b=>{
        for(const [r,d,c] of [[.207,.025,color],[.146,.035,ivory],[.11,.043,color]]){
          const circle=(i,scale)=>sail(.5+scale*r*cos(i*PI/10),.5+scale*r*.83*sin(i*PI/10),d);
          const at=i=>circle(i,1);
          for(let i=0;i<20;i++){
            k.face(b,[sail(.5,.5,d),circle(i,.5),circle(i+1,.5)],uv,c);
            k.face(b,[circle(i,.5),at(i),at(i+1),circle(i+1,.5)],uv,c);
          }
        }
      });
      ribbon((u,v)=>[.08-u*.48,1.51+.055*sin(PI*2*u)+v*.119*(1-.85*u),-.015-.05*u],8,red);
      for(let i=0;i<4;i++)k.cyl(-.58+.095*i,.23,.085,.047,.062,.102,8,{col:i%2?gold:'#98522f'});
    },q);
  }
  function carp(x,y,z,q,col){
    k.put(x,y,z,.13,()=>{
      // Split tail, fins and a painted eye on either side of a carved fish.
      k.piece('plain',b=>{
        k.sheet(b,(u,v)=>{
          const a=u*PI*2,f=sin(PI*v);
          return [.32*(v-.5),.085*f*cos(a)+.02*v,.045*f*sin(a)];
        },9,8,1,1,col);
      });
      for(const g of [-1,1])k.put(0,0,0,g<0?PI:0,()=>k.piece('plain',b=>{
        const leaf=(pts,z,c)=>inlay(b,pts.map(([x,y])=>[x*g,y,z]),c);
        leaf([[-.10,.019],[-.235,.09],[-.2,.006],[-.235,-.062]],.002,col);
        leaf([[-.07,.07],[-.055,.129],[.062,.069]],.002,honey);
        leaf([[.03,.01],[-.065,-.07],[-.032,-.007]],.048,gold);
        oval(b,.086*g,.035,.042,.022,.022,ivory,9);
        oval(b,.089*g,.036,.046,.012,.012,ink,8);
        for(const a of [-.075,-.03,.015])leaf([[a,.043],[a+.012,.058],[a+.024,.043],[a+.012,.029]],.045,ivory);
      }));
    },q);
  }
  // These two vendors have fixed positions so the boatman stays on the
  // deck and the artisan stays behind the counter when the street fills.
  if(river)s.idle.push({x:1.01,z:13.52,t:-2.28,c:.41,role:'boatman',deck:.215,fixed:true});
  else{
    k.hull(1.125,.01,8.17,.216,.138,.67);
    s.idle.push({x:1.304,z:8.13,t:-PI/2,c:.29,role:'carver',fixed:true});
  }
  k.as('~silk',()=>k.light(()=>{
    if(river){
      junk(1.32,13.1,.63,.94,teal);
      junk(-1.42,12.27,-.37,.81,'#c04528');
      // The fisher's creel is lashed to the outside of the eastern rail.
      k.put(.532,.334,12.61,0,()=>{
        k.cyl(0,0,0,.057,.08,.114,10,{col:'#c48c46'});
        for(const j of [0,1,2])rod(0,.036+j*.033,0,.07+j*.007,.008,dark);
        rod(0,.115,0,.062,.004,ink);
        rod(0,.08,0,.009,.317,'#bf935a');
        carp(0,.328,0,.38,red);
      });
      for(const [i,z] of [7.13,5.18,3.41].entries()){
        for(const side of [-1,1]){
          rod(.638*side,0,z,.023,.85,ink);
          rod(.638*side,.81,z,.03,.055,gold);
        }
        const cable=u=>.811-.112*sin(u*PI);
        ribbon((u,v)=>[(u-.5)*1.28,cable(u)+v*.009,z],14,'#594133');
        for(let j=0;j<5;j++){
          const u=.124+j*.188,x=(u-.5)*1.28,y=cable(u),drop=.072+(j%2)*.048;
          rod(x,y-drop,z,.004,drop,gold);
          carp(x,y-drop-.025,z,j===2?.62:.46,[teal,red,honey,ink][(i+j)%4]);
        }
      }
    }else{
      // Red silk hangs between the two side arches. The middle route stays
      // open from the approach through the restored beam to the palace.
      for(const side of [-1,1]){
        const x=side*.782;
        rod(side*2.37,.965,19.039,.031,.45,gold);
        box(side*2.37,1.279,18.99,.079,.085,.274,dark);
        tassel(side*2.37,1.13,19.081,1.1,lacquer);
        box(x,1.025,18.972,.43,.037,.095,gold);
        box(x,.246,18.972,.363,.78,.018,lacquer);
        for(const g of [-1,1]){
          box(x+g*.151,.246,18.988,.014,.78,.009,gold);
          tassel(x+g*.15,.246,18.99,.81,'#b52422');
        }
        sun(x,.717,18.997,.139);
        for(let i=0;i<3;i++)box(x,.31+i*.034,18.99,.254-.05*i,.013,.008,gold);
        for(const j of [0,1]){
          const lo=side<0?-2.38:.8;
          ribbon((u,v)=>[lo+1.58*u,1.12+j*.108-.237*sin(PI*u)+.105*v,19.034+.091*sin(PI*u)+j*.008+.015*v],24,j?'#c12221':'#861526');
          ribbon((u,v)=>[lo+1.58*u,1.118+j*.108-.237*sin(PI*u)+.015*v,19.05+.091*sin(PI*u)+j*.008],24,gold);
        }
      }
      // The processional standards occur in pairs, flanking the view instead
      // of cutting across the roof line. Their collars echo the palace chimes.
      for(const [i,z] of [15.94,12.9,9.63,6.08,2.8,.77].entries())for(const side of [-1,1]){
        const x=side*.878;
        k.put(x,0,z,.13*-side,()=>{
          const q=i%2===0?1:.89;
          box(0,.015,0,.144,.088,.144,'#7d5142');
          rod(0,.076,0,.042,q+.046,'#852118');
          for(const h of [.113,.175,q-.05,q+.05])rod(0,h,0,.051,.025,gold);
          k.cyl(0,q+.086,0,.071,.018,.114,8,{col:gold});
          box(0,q,.021,.41,.027,.049,'#522627');
          box(0,q-.61,.062,.293,.609,.013,i%2?'#8c1930':'#c52e19');
          for(const g of [-1,1]){
            box(g*.126,q-.61,.074,.012,.609,.008,gold);
            tassel(g*.125,q-.61,.072,.79,lacquer);
          }
          box(0,q-.605,.074,.301,.018,.014,gold);
          sun(0,q-.203,.08,.116);
          k.piece('plain',b=>{
            for(const g of [-1,1])for(let j=0;j<3;j++){
              const d=q-.396-.049*j;
              inlay(b,[[0,d,.081],[g*.094,d+.052,.081],[g*.094,d+.075,.081],[0,d+.02,.081]],j%2?ivory:gold);
            }
          });
        });
      }
      k.put(1.125,0,8.17,-PI/2,()=>{
        box(0,0,0,.63,.093,.214,dark);
        box(0,.093,0,.68,.014,.24,lacquer);
        for(let j=0;j<6;j++){
          const X=(j-2.5)*.09;
          box(X,.107,0,.056,.027,.057,j%2?'#f0d79e':'#74a699');
          rod(X,.134,0,.016,.022,gold);
        }
        for(const a of [-1,1])rod(a*.293,0,-.065,.021,.458,dark);
        k.roof(0,.439,0,.82,.52,.22,{kind:'gable',col:'#362c43',ridge:gold,lift:.026,fine:3});
        box(0,.284,0,.222,.154,.042,lacquer);
        sun(0,.361,.028,.069);
      });
    }
  }));
}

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
function stall(s,x,z,turn,i){const k=s.kit,c=(s.id==='xiangyang'?['#146573','#027e79','#33517d','#00645c','#218993']:['#c42f18','#872139','#be5025','#a82522','#d68b26'])[i%5],kind=TRADE[i%6];s.kit.put(x,0,z,turn,()=>k.close(()=>{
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
// A scaffold ladder up the west stretch of the south wall. It is scenery
// until the player chooses to climb, so it never obstructs walking routes.
function ladderSite(id){
  const river=id==='xiangyang';
  return {x:river?-2.66:-3.12,wall:river?9.5:18,h:river?1.15:1.4};
}
function scaffold(s){
  const river=s.id==='xiangyang',k=s.kit,{x,wall,h}=k.wallAccess;
  const z=wall+(river?.562:.67);
  s.ladder={x,z,wall,h,left:river?-5.32:-5.61,right:river?-2.06:-2.92,prize:river?-4.87:-5.22};
  // Carpenter's staging beside the rungs, outside the walkable road.
  // Face away from Luoyang's western que. The plank tops and the climber
  // share the height of a particular rung, even on uneven ground.
  const side=river?-1:1,shelf=.038+(river?9:11)*.061;
  Object.assign(s.ladder,{side,shelf});
  k.put(x,0,z,0,()=>k.light(()=>{
    const lean=y=>-.18*y/h;
    for(const g of [-1,1]){
      k.bar([[g*.074,.045,0],[g*.074,h+.19,lean(h+.19)]],.014,.018,{col:'#684331'});
      for(const y of [.12,h*.51,h-.064]){
        for(let j=0;j<3;j++)k.box(g*.074,y+j*.009,lean(y),.022,.006,.024,{col:'#b69562'});
      }
    }
    for(let i=1;i<=(river?18:22);i++){
      const y=.038+i*.061;
      k.box(0,y,lean(y),.167,.012,.014,{col:i%4?'#b79565':'#917754'});
    }
    const beam='#613521',end=side*.445;
    for(let i=0;i<5;i++){
      k.box(side*(.112+i*.079),shelf-.021,.004,.076,.021,.254,{col:['#be905a','#a26d42','#c69862'][i%3]});
    }
    for(const edge of [.089,.405]){
      const a=side*edge;
      k.bar([[a,shelf-.23,-.136],[a,shelf-.038,.113]],.024,.024,{col:beam});
      k.box(a,shelf-.043,0,.035,.022,.27,{col:beam});
      for(const dz of [-.085,.09])k.cyl(a,shelf,dz,.006,.006,.003,6,{col:'#453324'});
    }
    // A red lacquer box with brass corners and a ring latch.
    const bx=end-side*.06;
    k.box(bx,shelf,-.056,.102,.065,.088,{col:'#892718'});
    k.box(bx,shelf+.065,-.056,.112,.014,.096,{col:'#501f18'});
    for(const dx of [-.038,.038])k.box(bx+dx,shelf,-.056,.009,.081,.099,{col:'#d59b48'});
    k.box(bx,shelf+.041,-.006,.021,.026,.006,{col:'#f2cb6b'});
    // A folded pennant on the lookout. The full-size banner unfurls on arrival.
    const post=s.ladder.prize-x;
    k.cyl(post,h,wall-z-.165,.014,.009,.72,6,{col:'#613925'});
    k.cyl(post,h+.71,wall-z-.165,.023,.002,.05,6,{col:'#f6c96e'});
    for(const e of [-1,1])k.box(post+e*.018,h+.43,wall-z-.165,.019,.275,.024,{col:'#a04328'});
  }));
}

// Two walk-in shops on vacant lots by the west cross streets. Their local +Z
// points out of the doorway. Goods, shelving and the vendor face the visitor.
function openShops(s){
  const grain=s.id==='xiangyang',k=s.kit,L=s.look,kind=grain?'grain':'books';
  const x=grain?-3.03:-2.22,z=grain?1.40:8.22,front=grain?1:-1,yaw=grain?0:PI;
  const name=grain?'Grain merchant':'Bookseller',base=.08,H=grain?.49:.535;
  const timber=grain?'#71412c':'#502c25',rail=grain?'#9a6841':'#914133';
  const dyed=grain?'#386b69':'#80382b',gold=grain?'#d9af5e':'#d2a154';
  s.shopDoor={x,z:z+front*.54,insideX:x,insideZ:z+front*.11,name};
  // Don't advance the city stream (including the rest of its crowd).
  const stream=s.r;
  try{
    s.r=rand(grain?4820:8129);
    s.shopkeeper=s.wait(x,z-front*.24,yaw,{fixed:true,still:true,shop:kind,y:base});
  }finally{s.r=stream}
  k.put(x,0,z,yaw,()=>{
    // A shallow stone threshold and a clear gap of .46 under the lintel.
    k.box(0,0,0,.88,base,.86,{mat:'brick',col:L.stone,topMat:'plain'});
    k.box(0,.04,.47,.53,.027,.098,{mat:'brick',col:L.stone});
    k.box(0,base,-.39,.856,H-base,.046,{mat:'bay',topMat:null,nx:3,nz:1});
    for(const g of [-1,1]){
      k.box(g*.411,base,0,.04,H-base,.79,{mat:'bay',topMat:null,nx:1,nz:3});
      k.box(g*.33,base,.37,.19,H-base,.042,{mat:'door',col:grain?'#9e805a':'#974e3c',nx:1,nz:1});
      k.cyl(g*.223,base,.39,.021,.018,H-base,8,{col:rail,cap:false});
      k.box(g*.335,base,.052,.107,.10,.32,{col:timber,top:rail});
    }
    k.box(0,base,-.096,.58,.092,.109,{col:timber,top:rail});
    k.box(0,base+.092,-.096,.61,.009,.125,{col:rail,top:grain?'#c28b52':'#ae6440'});
    k.cast(0,0,.91,.90,H+.29);
    k.roof(0,H,.02,grain?1.072:.986,1.04,grain?.27:.31,
      {kind:grain?'gable':'court',col:grain?'#45656c':'#494458',ridge:grain?L.ridge:L.gilt,
       trim:timber,lift:grain?.047:.038,fine:4});
    k.light(()=>{
      k.box(0,H-.097,.39,.846,.077,.043,{col:dyed,bottom:true});
      k.box(0,H-.102,.412,.855,.007,.012,{col:gold});
      k.put(0,H-.133,.432,0,()=>k.board(grain?'米行':'書肆',0,0,0,.51,.193),.44);
      k.close(()=>{
        // Patterns on the floor, trim and the underside of the roof.
        const panel=(mat,x0,x1,y0,y1,Z)=>k.piece(mat,b=>k.face(b,
          [[x0,y0,Z],[x1,y0,Z],[x1,y1,Z],[x0,y1,Z]],[[0,0],[1,0],[1,1],[0,1]],'#ffffff'));
        k.piece('floor',b=>k.face(b,[[-.425,.081,.426],[.425,.081,.426],[.425,.081,-.38],[-.425,.081,-.38]],
          [[0,0],[1.75,0],[1.75,1.65],[0,1.65]],grain?'#f6efcf':'#c69b88'));
        k.box(0,H-.052,0,.805,.028,.766,{col:'#735039',bottom:true});
        for(const v of [-.31,-.11,.11,.31])k.box(0,H-.075,v,.82,.032,.033,{col:timber,bottom:true});
        k.box(0,.129,-.038,.565,.012,.009,{col:gold});
        for(const g of [-1,1]){
          k.bracket(g*.35,H-.087,.37,.52,rail,gold);
          k.lantern(g*.314,H-.077,.49,.044);
          k.cyl(g*.223,base,.39,.026,.025,.035,8,{col:L.stone});
          k.cyl(g*.223,base+.035,.39,.023,.023,.007,8,{col:gold});
          k.box(g*.25,.083,-.039,.013,.086,.013,{col:rail});
          // Short fabric banners over the side panels leave the sightline open.
          hangCloth(k,g*.312,H-.188,.422,kind,.106,.163);
        }
        if(grain){
          // A gold landscape between the two drying racks, framed in teal.
          k.box(0,.164,-.356,.43,.23,.02,{col:dyed});
          panel('screen',-.198,.198,.176,.382,-.344);
          for(const g of [-1,1]){
            k.box(g*.30,.39,-.31,.16,.012,.014,{col:timber});
            for(let j=0;j<4;j++){
              const X=g*(.244+j*.039),h=.079+.016*((j+2*g+4)%3);
              k.cyl(X,.39-h,-.31,.018,.005,h,7,{col:j%2?'#c1893c':'#d9b25f'});
              k.cyl(X,.369,-.31,.013,.013,.009,7,{col:'#a93e2d'});
            }
            for(let j=0;j<3;j++){
              const X=g*.33,Z=-.045+j*.098,h=.061+.013*((j+g+1)%3),Y=.18;
              k.cyl(X,Y,Z,.033,.042,h,9,{mat:'thatch',col:j%2?'#d7b05d':'#cf9651'});
              for(const v of [.2,.78])k.cyl(X,Y+v*h,Z,.036+.009*v,.036+.009*v,.005,9,{col:'#84592f',cap:false});
              k.cyl(X,Y+h,Z,.039,.005,.019,10,{col:['#efe0ae','#e0a443','#ab6942'][j]});
            }
            k.put(g*.319,base,.295,0,()=>jar(k,0,0,g<0?1.23:.97,g<0?'#547678':'#ac5c33'));
          }
          // Two hanging pans, a bronze crossbar and three sample measures.
          k.box(-.206,.181,-.103,.01,.122,.01,{col:timber});
          k.box(-.206,.298,-.103,.149,.009,.01,{col:gold});
          for(const g of [-1,1]){
            const X=-.206+g*.062;
            k.cyl(X,.229,-.103,.012,.033,.013,9,{col:'#b79051'});
            for(const j of [-1,1])k.cyl(X+j*.012,.24,-.103,.0016,.0016,.06,4,{col:gold,cap:false});
          }
          for(let j=0;j<3;j++){
            const X=.077+j*.076;
            k.cyl(X,.181,-.1,.025,.032,.026,8,{col:timber});
            fruit(k,X,.21,-.1,['#ffe3a8','#d99936','#c37c57'][j],5,.009);
          }
        }else{
          // Stacks of scrolls. A few tied bundles show their circular ends.
          k.box(0,.084,-.342,.738,.303,.031,{col:'#362923'});
          for(let j=0;j<5;j++)k.box(0,.092+j*.072,-.321,.739,.009,.077,{col:rail,bottom:true});
          for(let j=-2;j<=2;j++)k.box(j*.178,.089,-.315,.01,.3,.076,{col:timber});
          for(let i=0;i<4;i++)for(let j=0;j<4;j++){
            const X=(i-1.5)*.178,Y=.101+j*.072;
            if((i===1||i===2)&&j>=2){
              // Round scroll ends, vermilion ties and dark wooden rollers.
              for(let n=-2;n<=2;n++){
                const x=X+n*.029,y=Y+.015+(n%2===0?.012:0);
                k.box(x,y-.011,-.31,.025,.022,.055,{col:n%2?'#50817b':'#c18f51',lean:.002});
                k.box(x,y-.012,-.298,.026,.024,.009,{col:'#9f3728'});
                k.piece('plain',b=>{
                  for(let m=0;m<8;m++){
                    const end=j=>[x+.013*cos(j*PI/4),y+.013*sin(j*PI/4),-.279];
                    k.face(b,[[x,y,-.279],end(m),end(m+1)],[[.5,.5],[0,1],[1,1]],'#fbdb9c');
                  }
                });
                k.box(x,y-.003,-.277,.006,.006,.006,{col:timber});
              }
              continue;
            }
            for(let a=0;a<2+(i+j)%2;a++){
              const u=X+.008*sin(i*2+j+a);
              k.box(u,Y+a*.016,-.307,.125,.015,.056,{col:['#d1b681','#65928a','#aa4d37','#dfc690'][(a+i+j)%4]});
              k.box(u-.034,Y+a*.016,-.307,.011,.016,.058,{col:'#7c3021'});
              k.box(u+.028,Y+a*.016+.002,-.277,.032,.011,.004,{col:'#fae3a0'});
              if(a===0)k.box(u+.037,Y+.003,-.274,.008,.008,.003,{col:'#ad3821'});
            }
          }
          k.put(-.33,.18,.055,PI/2,()=>wares(k,3,0,.30,.086),.75);
          k.put(.33,.18,.055,PI/2,()=>wares(k,5,0,.30,.086),.78);
          // An open river chart laid flat on the desk, a brush pot and seal.
          k.piece('chart',b=>k.face(b,[[-.131,.183,-.035],[.138,.183,-.041],[.126,.183,-.153],[-.133,.183,-.144]],
            [[0,0],[1,0],[1,1],[0,1]],'#ffffff'));
          k.cyl(.205,.181,-.105,.025,.03,.065,10,{col:'#43777c'});
          for(let j=0;j<4;j++)k.cyl(.189+.009*j,.246,-.104,.003,.002,.038+.012*(j%3),5,{col:gold});
          k.box(-.207,.181,-.085,.046,.028,.043,{col:'#9b3c26',top:gold,lean:.004});
          k.box(-.207,.209,-.085,.019,.019,.019,{col:gold,lean:.003});
        }
      });
    });
  });
}

// Portal and private chambers share a visual signature. Sun disks and paired
// cranes belong to the court, woven sails and curling water to the river post.
// All work stays on the existing timber batches, clear of the collision hulls.
function enrichHall(s,k,at,{w,d,h,gw},royal){
  const front=(d+.1)*.6,back=-d/2,door=min(.66,.8*h);
  const soot=royal?'#341e1e':'#432d22',red=royal?'#a62d20':'#984833';
  const sky=royal?'#1f4848':'#204553',green=royal?'#528278':'#41767b';
  const gilt=royal?'#efc570':'#bc9151',silk=royal?'#ffdfa1':'#e8d8ad';
  const dusk=royal?'#784326':'#644129';
  const sides=[-1,1],uv=[[0,0],[.12,0],[.12,.12],[0,.12]];
  const block=(x,y,z,a,b,c,col,lean=0)=>k.box(x,y,z,a,b,c,{col,lean,bottom:true});
  const ring=(x,y,z,r,t,col)=>k.cyl(x,y,z,r,r,t,8,{col,cap:false});
  // Front-facing inlays, embossed into the surface. Points may be mirrored.
  const relief=(b,pts,col)=>{
    const [p,q,r]=pts;
    if((q[0]-p[0])*(r[1]-p[1])<(q[1]-p[1])*(r[0]-p[0]))pts.reverse();
    k.face(b,pts,uv,col);
  };
  function lozenge(b,x,y,z,a,c,col){
    relief(b,[[x-a,y,z],[x,y-c,z],[x+a,y,z],[x,y+c,z]],col);
  }
  function disc(b,x,y,z,r,col,n=16){
    for(let j=0;j<n;j++){
      const tip=i=>[x+r*cos(i*2*PI/n),y+r*sin(i*2*PI/n),z];
      k.face(b,[[x,y,z+.001],tip(j),tip(j+1)],uv,col);
    }
  }
  // Painted border follows the rise and fall of a shallow silk hem.
  function band(b,n,curve,col){
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n;
      relief(b,[curve(u,0),curve(v,0),curve(v,1),curve(u,1)],col);
    }
  }
  function pendant(x,y,z,a,len,flip){
    const half=a*.5,ground=royal?'#942f21':'#25525a';
    // Two tapered ends hanging on a bronze-tipped spindle.
    block(x,y,z,a+.064,.014,.018,soot);
    for(const g of sides)block(x+g*(half+.027),y-.003,z,.014,.02,.022,gilt);
    const m=royal?.11:.071;
    const bottom=u=>y-len+.026*abs(u);
    const fold=u=>z+.003-.019*max(0,(abs(u)-.71)/.29);
    k.piece('plain',b=>{
      const cloth=(u,v)=>[x+half*u,mix(bottom(u),y,v),fold(u)];
      for(const [L,R,col] of [[-1,-.84,dusk],[-.84,-.77,gilt],[-.77,-.71,soot],[-.71,.71,ground],[.71,.77,soot],[.77,.84,gilt],[.84,1,dusk]]){
        const q=[cloth(L,0),cloth(R,0),cloth(R,1),cloth(L,1)];
        k.face(b,q,uv,col,[.79,.94,1,.95]);
        k.face(b,q.reverse(),uv,ground,[.78,.72,.68,.68]);
      }
      for(const [o,col] of [[.012,gilt],[.023,green]])band(b,8,(u,v)=>{
        const t=2*u-1;return [x+t*half,bottom(t)+o+v*.005,fold(t)+.002];
      },col);
      const ink=(z0,pts,col)=>relief(b,pts.map(([u,v])=>[x+flip*u*m,y-len*.48+v*m,z+.005+z0*.001]),col);
      if(royal){
        disc(b,x,y-len*.475,z+.005,m*.65,gilt);
        disc(b,x,y-len*.475,z+.007,m*.55,'#b7502e');
        // Crane among flame clouds, wing tips picked out in ivory.
        ink(4,[[-.75,-.31],[.28,-.03],[.17,.14],[-.25,.03]],'#fff2ce');
        ink(4,[[-.05,-.02],[.13,.04],[-.21,.58],[-.73,.86]],silk);
        ink(4,[[-.73,.86],[-.25,.56],[-.61,.43]],soot);
        ink(5,[[-.23,.02],[.04,-.03],[-.24,-.55],[-.65,-.72]],'#ffedbf');
        ink(5,[[.17,.02],[.27,-.03],[.49,.28],[.43,.37]],'#fff1d0');
        ink(5,[[.38,.28],[.49,.42],[.67,.34],[.5,.22]],silk);
        ink(6,[[.58,.36],[.75,.29],[.58,.29]],soot);
        for(const q of [-1,1])lozenge(b,x,y-len*.5+q*.157,z+.006,.026,.021,gilt);
      }else{
        // Stitched hull, mast, two ochre sails and curling river lines.
        ink(1,[[-.8,-.22],[-.6,-.43],[.5,-.4],[.83,-.17]],gilt);
        ink(1,[[-.08,-.26],[0,-.26],[0,1.13],[-.08,1.13]],silk);
        ink(1,[[-.14,.9],[-.72,-.07],[-.14,0]],silk);
        ink(1,[[.06,.68],[.06,-.01],[.7,-.12]],'#df9753');
        ink(2,[[0,1.14],[.53,1.08],[0,.92]],'#e97546');
        for(const j of [0,1])band(b,10,(u,v)=>[x+(u-.5)*a*.68,y-len*.48-m*(.66+.27*j+.094*sin(u*PI*3)+.07*v),z+.007],j?gilt:silk);
      }
    });
    k.cyl(x,y-len-.057,z,.013,.006,.06,6,{col:royal?'#b33e20':'#bd8655',cap:false});
    ring(x,y-len-.013,z,.009,.014,gilt);
  }
  k.light(()=>{
    // All columns and joinery land on the actual porch used by the hall kit.
    const span=royal?.27:.19,L=royal?.52:.34;
    const beam=royal?door+.077:door+.014;
    const pitch=gw;
    block(0,beam,front+.02,4.72*pitch,.066,.073,soot);
    block(0,beam-.009,front+.044,4.78*pitch,.012,.054,gilt);
    block(0,beam+.016,front+.058,4.70*pitch,.032,.009,sky);
    k.piece('plain',b=>{
      for(let j=-8;j<=8;j++){
        const x=j*pitch*.257;
        lozenge(b,x,beam+.032,front+.064,.029,.013,j%2?gilt:silk);
      }
    });
    for(const g of sides){
      for(const i of [.5,1.5,2.5]){
        const x=g*i*pitch;
        k.cyl(x,-.003,front,.071,.056,.043,8,{col:royal?'#c4b49a':'#777e69'});
        ring(x,.041,front,.052,.027,sky);
        ring(x,.068,front,.049,.008,gilt);
        ring(x,beam-.05,front,.049,.018,gilt);
      }
      pendant(g*pitch,beam,front+.071,span,L,-g);
    }
    // Interior pieces use the same near-hall culling as the original furnishings.
    k.indoors(()=>{
      if(royal){
        const z=back+.474;
        // The canopy projects over the seat. Its underside is visible at eye height.
        block(0,.814,z-.174,1.58,.024,.42,soot);
        block(0,.801,z-.183,1.45,.014,.346,sky);
        for(const g of sides){
          block(g*.713,.742,z-.19,.038,.07,.45,red);
          block(g*.713,.802,z-.19,.048,.014,.446,gilt);
          block(g*.71,.818,z-.02,.04,h-.818,.04,dusk);
          // Chains hang outside the faces of the attendants.
          for(const x of [.673,.76]){
            const l=x>.7?.195:.136;
            k.cyl(g*x,.78-l,z+.039,.003,.003,l,5,{col:gilt,cap:false});
            k.cyl(g*x,.746-l,z+.039,.006,.017,.037,7,{col:'#9ec3a2'});
            k.cyl(g*x,.664-l,z+.039,.024,.008,.085,7,{col:'#bb4525',cap:false});
            ring(g*x,.73-l,z+.039,.01,.018,gilt);
          }
        }
        block(0,.779,z+.023,1.66,.073,.061,red);
        block(0,.809,z+.054,1.7,.016,.015,gilt);
        k.piece('plain',b=>{
          for(let i=-2;i<=2;i++){
            const swag=(u,v)=>[(i+u-.5)*.315,.759-.064*sin(PI*u)+v*.037,z+.064+.011*sin(PI*u)];
            band(b,8,swag,sky);
            band(b,8,(u,v)=>{const [x,y,t]=swag(u,v*.21);return [x,y,t+.002]},gilt);
            lozenge(b,i*.315,.746,z+.078,.043,.042,gilt);
            lozenge(b,i*.315,.746,z+.08,.029,.028,'#4d8d7c');
          }
          disc(b,0,.776,z+.082,.069,'#70261a',24);
          disc(b,0,.776,z+.085,.055,gilt,24);
          for(let i=0;i<8;i++){
            const a=i*PI/4;
            const tip=(r,l)=>[cos(a)*r-sin(a)*l,.776+sin(a)*r+cos(a)*l,z+.088];
            relief(b,[tip(.008,0),tip(.027,-.008),tip(.049,0),tip(.027,.008)],'#a4321e');
          }
          disc(b,0,.776,z+.09,.014,green,10);
          // Clouds and turquoise inlaid between gilt step nosings.
          for(const [n,y,Z] of [[10,.028,back+.76],[7,.083,back+.6],[5,.138,back+.44]]){
            for(let j=-n;j<=n;j++){
              const X=j*.103;
              lozenge(b,X,y,Z+.003,.045,.018,'#50211a');
              lozenge(b,X,y,Z+.005,.031,.012,j%3?gilt:'#75a896');
            }
          }
        });
        // Add hammered brass details to the chimes, emphasizing just
        // the lip and the pair of studs on the outward face of each bell.
        k.put(w/2-.62,0,-.28,-PI/2,()=>{
          for(const [y,n,r] of [[.42,7,.02],[.24,5,.032]])for(let j=0;j<n;j++){
            const x=-.31+.62*j/(n-1),R=r*(1-.07*j);
            ring(x,y-R*3.12,0,R*1.18,.004,gilt);
            k.piece('plain',b=>{
              for(const i of sides)lozenge(b,x+i*R*.39,y-R*2,R*.94,R*.19,R*.18,silk);
            });
          }
        });
        // Cloud spandrels on the beams closest to the procession.
        for(const g of sides)for(const z of [-d*.16,d*.27]){
          const x=g*.6;
          block(x,h-.165,z,.224,.036,.115,red,.009);
          block(x,h-.13,z,.31,.029,.141,green,-.01);
          block(x,h-.104,z,.39,.02,.151,gilt);
          k.piece('plain',b=>{
            for(const side of sides){
              const P=(a,b,v)=>[x+side*a,h-.105-b,z+.059+v];
              for(const [width,col,v] of [[.155,red,0],[.126,gilt,.002],[.096,sky,.004]]){
                relief(b,[P(.044,0,v),P(width+.07,0,v),P(.078,width*.62,v),P(.044,width*.79,v)],col);
              }
            }
          });
        }
      }else{
        // Painted river lintels behind the commander, beneath the open rafters.
        for(const g of sides){
          const x=g*.99;
          block(x,.052,back+.025,.51,.45,.021,soot);
          block(x,.069,back+.04,.478,.41,.01,sky);
          for(const y of [.068,.474])block(x,y,back+.051,.51,.009,.016,gilt);
          k.piece('plain',b=>{
            const z=back+.051;
            disc(b,x+g*.097,.368,z,.065,g===1?'#df7746':'#ffd994');
            // Serrated peaks layered above a pale river in the valley.
            for(let l=0;l<3;l++){
              const edge=u=>.285-l*.066+.047*sin(15*u+3*l+g)+.016*sin(36*u-g);
              band(b,22,(u,v)=>[x+(u-.5)*.464,mix(.098,edge(u),v),z+.003+l*.002],
                ['#809577','#456863','#203d40'][l]);
            }
            for(let j=0;j<3;j++){
              band(b,14,(u,v)=>[x+(u-.5)*(.45-.048*j),.092+.014*j+.004*sin(3*PI*u+2*j)+.003*v,z+.011],j===1?green:silk);
            }
          });
        }
        // The map rests in a fitted frame, with brass corner shoes, curled
        // dispatches, a seal dish and weighted bamboo slips at the near edge.
        for(const g of sides){
          block(g*.453,.094,.06,.013,.009,.458,dusk);
          block(0,.094,.06+g*.224,.906,.009,.012,dusk);
          block(0,.078,.06+g*.232,.905,.004,.003,gilt);
          for(const j of sides){
            const z=.06+g*.224;
            block(.433*j,.096,z,.054,.007,.014,gilt);
            block(.453*j,.096,z-g*.021,.014,.007,.045,gilt);
            k.cyl(.426*j,.103,z,.004,.003,.003,6,{col:soot});
          }
        }
        k.put(-.343,.098,-.083,-.1,()=>{
          for(let j=0;j<11;j++)block((j-5)*.011,0,0,.0104,.004,.103,j%2?'#cda35e':'#d7b372');
          for(const g of sides)block(0,.004,g*.033,.121,.001,.003,soot);
          for(let i=-4;i<5;i++)for(let j=0;j<5;j++){
            const z=.023-j*.011;
            block(i*.011,.004,z,.003+(i*j%3)*.0005,.0007,.004,soot);
          }
        });
        k.put(.359,.097,-.093,.24,()=>{
          k.cyl(-.037,0,0,.029,.035,.012,10,{col:soot});
          k.cyl(-.037,.012,0,.03,.03,.002,10,{col:'#b53821'});
          block(.028,0,.01,.045,.017,.045,green);
          block(.028,.017,.01,.027,.011,.018,'#8cbc98',.003);
          for(const j of [0,1]){
            const x=.053+j*.017;
            block(x,.001,-.032,.005,.005,.115,dusk);
            block(x,.001,-.088,.006,.005,.012,soot);
          }
        });
        // Rope bindings on front posts and on the nearby weapon rack.
        for(const g of sides)for(const x of [.98,1.6]){
          for(const y of [.04,h-.185,h-.166])block(x*g,y,d*.33,.081,.012,.081,'#ad8e5b');
        }
        // Hide drum with concentric stitched rims and a lacquered sun boss.
        k.put(-1.3,.2,-.42,.5,()=>k.piece('plain',b=>{
          const rim=(r,t,z,col)=>band(b,24,(u,v)=>[(r+t*v)*cos(PI*2*u),(r+t*v)*sin(PI*2*u),z],col);
          rim(.09,.017,.082,red);rim(.086,.004,.083,dusk);
          disc(b,0,0,.084,.037,sky);disc(b,0,0,.086,.021,red);
          for(let i=0;i<20;i++){
            const a=i*PI/10;
            lozenge(b,.098*cos(a),.098*sin(a),.084,.004,.005,gilt);
          }
        }));
      }
    });
  });
}

function throne(s,k,{w,d,h,gw}){
  const back=-d/2,gold='#e0ae4c',black='#2c211e',at=inHall(s,k);
  s.hallAt=at.world(0,0,0);s.throneAt=at.world(0,.42,back+.3);
  enrichHall(s,k,at,{w,d,h,gw},true);
  k.indoors(()=>{
    const U=(d-.7)/.5;k.light(()=>k.piece('rug',b=>k.face(b,[[-.24,.004,d/2+.03],[.24,.004,d/2+.03],[.24,.004,back+.74],[-.24,.004,back+.74]],[[0,0],[0,1],[U,1],[U,0]],'#ffffff')));
    /* black lacquer columns, each with a gold dragon winding up it */
    const m=3;for(const g of [-1,1])for(let i=0;i<m;i++)for(const z of [-d*.16,d*.27]){const x=g*(.6+i*(w/2-.78)/(m-1));k.cyl(x,0,z,.09,.075,.05,10,{col:gold});k.cyl(x,.05,z,.056,.05,h-.05,12,{col:black,cap:false,low:.9});
      k.light(()=>{const n=22,P=i=>{const a=i/n*PI*5*g,y=.1+(h-.3)*i/n;return [x+.061*sin(a),y,z+.061*cos(a)]};for(let i=0;i<n;i++){const [a,b,c]=P(i),[e,f,q]=P(i+1);k.bar([[a,b,c],[e,f,q]],.026,.026,{col:i%2?gold:'#c98e32'})}k.box(P(n)[0],P(n)[1],P(n)[2],.05,.045,.05,{col:gold,lean:.008});for(const y of [h-.16,h-.07])k.cyl(x,y,z,.066,.066,.02,12,{col:gold,cap:false})})}
    k.light(()=>{for(const z of [-d*.16,d*.27])k.box(0,h-.09,z,w,.07,.06,{col:'#3d2420',bottom:true});for(let x=-w/2+.5;x<w/2;x+=.95)k.box(x,h-.05,0,.05,.04,d,{col:'#50302a',bottom:true})});
    /* three steps up to the throne */
    for(const [q,y,D,c] of [[2.3,0,.76,'#6b2b22'],[1.72,.055,.6,'#7c3428'],[1.16,.11,.44,'#8d3d2e']]){k.box(0,y,back+D/2,q,.055,D,{col:c,top:'#a8563c'});k.light(()=>k.bar([[-q/2,y+.05,back+D],[q/2,y+.05,back+D]],.016,.013,{col:gold}))}
    /* a gold screen with two dragons and the sun */
    const H=.66;k.box(0,.165,back+.05,1.3,H,.03,{col:'#4b1a14'});k.light(()=>{k.piece('dragon',b=>k.face(b,[[-.63,.175,back+.071],[.63,.175,back+.071],[.63,.155+H,back+.071],[-.63,.155+H,back+.071]],[[0,0],[1,0],[1,1],[0,1]],'#ffffff'));for(const g of [-1,0,1])k.box(g*.42,.165+H,back+.05,.2,.05,.034,{col:gold,lean:.01});
      for(const g of [-1,1]){k.cyl(g*.72,.0,back+.05,.03,.026,h-.14,8,{col:gold,cap:false})}});
    // A dark lacquer screen keeps the imperial robe distinct against the
    // painted sun. Stepped jade insets, brass shoes and a pair of firebirds.
    const cinnabar='#8f2820',jade='#205254',pale='#ffdb84';
    k.box(0,.165,back+.2,.39,.05,.2,{col:black,top:gold});
    k.light(()=>{
      k.box(0,.215,back+.115,.38,.173,.024,{col:cinnabar,top:gold,lean:.009});
      k.box(0,.221,back+.131,.326,.158,.012,{col:jade,top:pale});
      k.box(0,.381,back+.115,.212,.035,.027,{col:cinnabar,top:gold,lean:.014});
      k.box(0,.215,back+.212,.326,.014,.152,{col:'#76201b',lean:.004});
      k.box(0,.177,back+.302,.362,.025,.009,{col:'#a03020',top:gold});
      for(let i=-4;i<=4;i++)k.box(i*.039,.187,back+.309,.012,.009,.007,{col:i%2?pale:jade,lean:.002});
      for(const side of [-1,1]){
        const X=side*.176;
        k.box(X,.165,back+.302,.028,.047,.022,{col:gold,lean:.004});
        k.box(X,.205,back+.207,.026,.07,.18,{col:'#551d19',top:pale});
        k.cyl(X,.215,back+.125,.012,.009,.183,7,{col:black});
        for(const Y of [.222,.269,.362,.394])k.cyl(X,Y,back+.125,.016,.015,.009,7,{col:gold});
        k.bar([[X,.261,back+.145],[X,.278,back+.264],[X,.301,back+.287],[X,.298,back+.314]],.016,.014,{col:gold});
        k.box(X,.302,back+.288,.017,.017,.02,{col:pale,lean:.004});
        const stroke=points=>k.bar(points.map(([x,y])=>[side*x,y,back+.142]),.007,.006,{col:gold});
        stroke([[0,.385],[.102,.385],[.157,.398],[.203,.425],[.195,.439]]);
        stroke([[.087,.255],[.137,.283],[.117,.344],[.073,.336],[.091,.304],[.107,.319]]);
        stroke([[.07,.362],[.139,.357],[.158,.33]]);
        k.box(side*.112,.282,back+.146,.02,.013,.006,{col:pale,lean:.002});
        const x=side*.208,z=back+.267;
        k.cyl(x,.166,z,.024,.016,.032,8,{col:jade});
        k.cyl(x,.198,z,.008,.006,.112,6,{col:'#9a6632'});
        k.cyl(x,.30,z,.013,.028,.017,9,{col:gold});
        k.cyl(x,.317,z,.013,.002,.029,7,{col:'#fff1ac'});
      }
    });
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
  enrichHall(s,k,at,{w,d,h,gw},false);
  k.indoors(()=>{
    /* rough square posts and open rafters */
    for(const g of [-1,1])for(const x of [.98,1.6])for(const z of [d*.33])k.box(g*x,0,z,.075,h,.075,{col:wood,low:.86});
    k.light(()=>{for(let x=-w/2+.3;x<w/2;x+=.5)k.box(x,h-.07,0,.05,.06,d,{col:wood,bottom:true});k.box(0,h-.12,d*.33,w,.06,.07,{col:dark,bottom:true});k.box(0,h-.12,-d*.2,w,.06,.07,{col:dark,bottom:true})});
    /* the map table, waist high, with the river and the fleet on it */
    const tw=.92,td=.46,tz=.06;k.box(0,.075,tz,tw,.02,td,{col:dark,top:dark});for(const a of [-1,1])for(const b of [-1,1])k.box(a*(tw/2-.05),0,tz+b*(td/2-.05),.04,.075,.04,{col:wood});
    k.light(()=>{k.piece('chart',b=>k.face(b,[[-tw/2+.015,.0965,tz+td/2-.015],[tw/2-.015,.0965,tz+td/2-.015],[tw/2-.015,.0965,tz-td/2+.015],[-tw/2+.015,.0965,tz-td/2+.015]],[[0,0],[1,0],[1,1],[0,1]],'#ffffff'));
      for(const [x,z,c] of [[-.02,.0,'#2f4b86'],[.06,.03,'#2f4b86'],[-.24,.06,'#0bc580'],[-.2,.13,'#0bc580'],[.3,.12,'#f13a29'],[.24,.17,'#f13a29'],[.34,.05,'#f13a29']]){k.box(x,.097,tz+z,.022,.012,.022,{col:c});k.cyl(x,.109,tz+z,.0025,.002,.045,4,{col:dark,cap:false});k.box(x+.018,.132,tz+z,.036,.024,.004,{col:c,top:'#fff0c2'});k.box(x+.018,.13,tz+z,.036,.003,.005,{col:'#fff3d5'})}
      for(const [x,z] of [[-.34,.1],[.1,.14],[.4,.15]]){k.box(x,.097,tz+z,.06,.012,.018,{col:'#7a5638',lean:-.004});k.cyl(x,.105,tz+z,.002,.002,.04,4,{col:dark,cap:false});k.box(x,.116,tz+z,.03,.026,.002,{col:'#efe4c6'})}});
    at.thing(0,.14,tz,{reach:.5,label:['War map','작전 지도'],map:true,thing:api=>{const L=W.town.L;return api.talk({role:'attendant'},W.town.front(),[{label:L('Open the campaign map','전략 지도를 연다'),go:()=>{api.host.act('leaveWalk');return null}},api.bye(L('Step back','물러난다'))],{name:L('War map','작전 지도')})}});
    /* his seat: a camp chair under three river banners */
    k.box(0,0,back+.2,.9,.045,.4,{col:wood,top:'#8a6446'});k.light(()=>{for(const g of [-1,1]){k.put(g*.1,.045,back+.17,0,()=>{k.bar([[0,0,-.08],[0,.1,.08]],.018,.014,{col:dark});k.bar([[0,0,.08],[0,.1,-.08]],.018,.014,{col:dark})});k.box(g*.11,.15,back+.17,.018,.016,.17,{col:dark})}k.box(0,.14,back+.17,.2,.014,.16,{col:'#9a5a34'});k.box(0,.16,back+.09,.21,.13,.016,{col:'#9a5a34',lean:.006});
      // Exposed joints, a lacquer footrest and braided binding on the camp chair.
      k.box(0,.05,back+.278,.254,.021,.076,{col:'#372620',top:'#8f4830'});
      for(const g of [-1,1]){
        k.box(g*.103,.045,back+.25,.016,.107,.016,{col:dark});
        k.box(g*.11,.161,back+.244,.026,.013,.027,{col:'#d4a358',lean:.003});
        for(const y of [.08,.088,.096])k.box(g*.103,y,back+.25,.019,.004,.019,{col:'#c59a68'});
      }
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
function que(s,x,z,k=1,col){const L=s.look,K=s.kit;K.put(x,0,z,0,()=>{K.box(0,0,0,1.15,2*k,1.15,{mat:col?'plain':'earth',topMat:'plain',col:col||L.wall,top:L.wallTop,lean:.14,low:.72});K.box(0,2*k,0,1.02,.42,1.02,{mat:'bay',topMat:null,nx:2,nz:2});K.roof(0,2*k+.42,0,1.6,1.6,.56,{col:L.hallRoof,ridge:L.gold||L.ridge,lift:.1,fine:5,trim:L.trim});K.cast(0,0,1.15,1.15,2.7*k)})}
function lookout(s,x,z){const k=s.kit,L=s.look;k.put(x,0,z,.3,()=>{for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.26,0,b*.26,.04,.03,1.25,5,{col:'#6a5038'});k.box(0,1.2,0,.8,.06,.8,{col:'#8d7453'});for(const [a,b,c,d] of [[-.38,.38,.38,.38],[.38,.38,.38,-.38],[.38,-.38,-.38,-.38],[-.38,-.38,-.38,.38]])k.bar([[a,1.26,b],[c,1.26,d]],.04,.18,{col:'#7b6346'});for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.3,1.26,b*.3,.025,.025,.42,4,{col:'#6a5038'});k.roof(0,1.68,0,1,1,.34,{col:L.thatch,mat:'thatch',ridge:L.ridge,fine:2,lift:.02});k.cast(0,0,.7,.7,1.7)})}
function bridge(s,x0,z0,x1,z1,w){
  s.decks.push({a:[x0,z0],b:[x1,z1],w:w*.423,y:u=>.06+.2*sin(PI*u)});
  const k=s.kit,l=hypot(x1-x0,z1-z0),t=-atan2(z1-z0,x1-x0),r=rand(710);
  k.put((x0+x1)/2,0,(z0+z1)/2,t,()=>{
    const wear=rand(903);
    const up=i=>.05+.2*sin(PI*i/8),z=w/2;
    for(let i=0;i<8;i++){
      const x0=-l/2+l*i/8,x1=x0+l/8,a=up(i),b=up(i+1);
      k.piece('plank',q=>{
        // Dark bearers in the narrow seams. A handful of newer boards
        // interrupt the old deck without changing the walkable curve.
        k.face(q,[[x0,a-.006,z],[x1,b-.006,z],[x1,b-.006,-z],[x0,a-.006,-z]],
          [[0,0],[.7,0],[.7,1],[0,1]],'#4d3c2b');
        for(let j=0;j<5;j++){
          const n=i*5+j,lo=(j+.01+.043*wear())/5,hi=(j+.992-.039*wear())/5;
          const x=mix(x0,x1,lo),X=mix(x0,x1,hi),V=r()*.002;
          const y=mix(a,b,lo)+V,Y=mix(a,b,hi)+V,U=floor(r()*8)/8;
          const col=[9,10,24,34].includes(n)?'#e1bb87':['#99816d','#a98b71','#938572','#786957'][floor(4*r())];
          const ends=()=>z-.024*wear()**2;
          k.face(q,[[x,y,ends()],[X,Y,ends()],[X,Y,-ends()],[x,y,-ends()]],
            [[U,0],[U+.125,0],[U+.125,1],[U,1]],col);
        }
        k.face(q,[[x0,a-.1,z],[x1,b-.1,z],[x1,b,z],[x0,a,z]],[[0,0],[.3,0],[.3,.1],[0,.1]],'#8a5a3c');
        k.face(q,[[x1,b-.1,-z],[x0,a-.1,-z],[x0,a,-z],[x1,b,-z]],[[0,0],[.3,0],[.3,.1],[0,.1]],'#8a5a3c');
      });
    }
    for(const e of [-1,1])for(const g of [-1,1]){
      const x=e*(l/2+.02),Z=g*(z+.02);
      k.box(x,-.02,Z,.09,.66,.09,{col:'#813d2c',lean:.002});
      k.light(()=>{
        k.box(x,.64,Z-g*.058,.074,.033,.259,{col:'#6b3927'});
        k.box(x,.67,Z,.102,.05,.102,{col:'#574939',lean:.011});
        for(const y of [.11,.54,.575]){
          k.box(x,y,Z,.096,.024,.096,{col:wear()>.5?'#574338':'#463b32'});
          for(const face of [-1,1])k.box(x+.048*face,y+.007,Z,.004,.01,.011,{col:'#a48458'});
        }
        // Long scars beside the ironwork. The cut reveals sun-bleached grain.
        k.piece('plain',q=>{
          for(const face of [-1,1])for(let j=0;j<8;j++){
            const u=Z+(wear()-.5)*.072,v=.16+wear()*.31,l=.03+wear()*.08;
            const at=(a,b)=>[x+face*(.0456-.003*b),b,a];
            const pts=[at(u,v),at(u-.002,v+l*.56),at(u+.001,v+l),at(u+.003,v+l*.38)];
            k.face(q,face<0?pts.reverse():pts,[[0,0],[.012,0],[.012,.11],[0,.11]],j%3?'#b59972':'#443328');
          }
        });
        k.lantern(x,.614,Z-g*.143,.085);
      });
    }
    for(const g of [-1,1]){
      const Z=g*(z-.04);
      k.bar(Array.from({length:9},(_,i)=>[-l/2+l*i/8,up(i)+.17,Z]),.045,.04,{col:'#96472f'});
      for(let i=0;i<=8;i++){
        const x=-l/2+l*i/8,y=up(i),repair=g<0&&i===6;
        k.box(x,y,Z,.05,.23,.05,{col:repair?'#927658':'#773b2a'});
        k.light(()=>{
          k.box(x,y+.23,Z,.056,.016,.056,{col:'#77634c',lean:.005});
          k.box(x,y+.02,Z,.056,.043,.056,{col:'#4f4239'});
          if(repair)for(let j=0;j<4;j++)k.box(x,y+.117+j*.011,Z,.054,.008,.055,{col:'#baa171'});
        });
      }
    }
  });
}
function pontoon(s,x0,z0,x1,z1,w=.8){
  const k=s.kit,l=hypot(x1-x0,z1-z0),n=round(l/.72),t=-atan2(z1-z0,x1-x0);
  const dx=(x1-x0)/l*.25,dz=(z1-z0)/l*.25;
  s.decks.push({a:[x0-dx,z0-dz],b:[x1+dx,z1+dz],w:w*.31,y:()=>.18});
  k.put((x0+x1)/2,0,(z0+z1)/2,t,()=>{
    const r=rand(4711),span=l+.5,z=w*.36,boards=round(span/.097);
    k.light(()=>k.box(0,.12,0,span,.05,w*.72,{mat:'plank',col:'#483726'}));
    k.light(()=>k.piece('plank',q=>{
      for(let j=0;j<boards;j++){
        const x=span*(j/boards-.5)+.001,X=x+span/boards-.003-.0035*r();
        const y=.173+r()*.005,U=floor(r()*8)/8;
        const tone=[5,10,11,28,29,46].includes(j)?'#dcbb89':['#b79972','#96806a','#a88d70','#aa9577'][floor(r()*4)];
        k.face(q,[[x,y,z],[X,y,z],[X,y,-z],[x,y,-z]],
          [[U,0],[U+.125,0],[U+.125,1],[U,1]],tone);
      }
    }));
    for(let i=0;i<=n;i++)for(const g of [-1,1]){
      const x=-l/2+l*i/n,Z=g*w*.34;
      k.cyl(x,.16,Z,.016,.016,.2,4,{col:'#6b4f3a',cap:false});
      k.light(()=>{
        k.cyl(x,.36,Z,.022,.015,.018,6,{col:'#a08862'});
        for(let j=0;j<3;j++)k.cyl(x,.303+j*.011,Z,.021,.021,.009,6,{col:'#b49b6e'});
      });
    }
    for(let i=0;i<n;i++)k.box(-l/2+l*(i+.5)/n,-.04,0,.26,.17,w*1.9,{col:'#7a5f45',lean:-.03});
    for(const g of [-1,1])k.bar([[-l/2,.34,g*w*.34],[l/2,.34,g*w*.34]],.025,.025,{col:'#5b4434'});
  });
}
function camel(s,x,z,g){s.kit.put(x,0,z,-g*PI/2,k=>{const c='#8a6b3a';k.box(0,0,0,.5,.16,.3,{col:s.look.stone});for(const a of [-.15,.15])for(const b of [-.06,.06])k.cyl(a,.16,b,.02,.02,.2,4,{col:c});k.box(0,.34,0,.42,.16,.16,{col:c,lean:.02});for(const a of [-.08,.09])k.cyl(a,.48,0,.07,.015,.12,6,{col:c});k.bar([[.18,.42,0],[.29,.5,0],[.32,.66,0]],.05,.05,{col:c});k.box(.36,.68,0,.13,.06,.06,{col:c})})}
function village(s,x,z){const n=5+floor(s.r()*5);for(let i=0;i<n;i++){const u=x+(s.r()-.5)*5,v=z+(s.r()-.5)*3.6;if(s.wet(u,v,1)||!s.free(u,v,1.3,.9))continue;s.hold(u,v,1.3,.9);s.kit.house(u,v,1.1,.6,(s.r()-.5)*.6,{roof:s.r()>.5?s.look.thatch:s.look.roofs[i%4],mat:'thatch',h:.3});if(s.r()>.4)s.tree('leaf',u+.9,v+.4,.66)}}
function deliveries(s,x,z,turn,jars){
  const k=s.kit;
  k.put(x,.046,z,turn,()=>{
    k.cast(0,0,.47,.235,.18);
    k.hull(0,0,0,.47,.16,.235);
    k.close(()=>k.light(()=>{
      k.box(.06,0,0,.235,.155,.198,{col:'#8e6544',lean:.003});
      for(let i=0;i<5;i++)k.box(.06,.008+.03*i,.099,.231,.026,.007,{col:i===2?'#93714e':'#b69263'});
      for(const u of [-.018,.137])k.box(u,0,0,.026,.159,.22,{col:'#544332'});
      if(jars){
        jar(k,-.15,.015,1.54,'#87513c');jar(k,.139,.171,.98,'#536253');
        k.put(.04,.159,0,0,()=>jar(k,0,0,1.18,'#706a49'));
      }else{
        for(const [X,Y,H] of [[.054,.16,.115],[-.135,0,.146],[-.044,0,.096]]){
          const Z=X===-.044?.139:0;
          k.cyl(X,Y,Z,.059,.079,H,10,{mat:'thatch',col:'#bd955d'});
          for(let i=1;i<=4;i++){
            const rad=.06+.005*i;
            k.cyl(X,Y+H*i/4,Z,rad,rad,.007,10,{col:'#765847',cap:false});
          }
          fruit(k,X,Y+H,Z,'#a85926',10,.015);
        }
      }
    }));
  });
}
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
  for(const q of s.roads){const l=jitter(bend(q.line),.12);trail(g,l,'#5e4c38',q.w+.18);trail(g,l,L.road,q.w);trail(w,l,'#0f0',q.w);trail(g,l,'#fff6dc66',q.w*.4);g.globalAlpha=.25;for(const o of [-.2,.2])trail(g,l.map(([x,z])=>[x+o*q.w,z]),'#7d6646',.05);g.globalAlpha=1}
  const runs=s.waters.map(q=>[q.river?q.line:jitter(q.line,.14),q.w*(q.river?.93:1)]);
  // Feather the damp bank into the fields. Keep the actual water course
  // fixed so its painted edge still meets the deck and the walking mask.
  const shore=rand(284),mud=L.wet?'#787655':'#9e784c';
  for(const [l,width] of runs){
    trail(g,l,mud+'44',width+1.26);
    trail(g,l,L.bund+'88',width+.72);
    for(let i=1;i<l.length;i++){
      const [x,z]=l[i-1],dx=l[i][0]-x,dz=l[i][1]-z,len=hypot(dx,dz);
      if(len<.001)continue;
      for(const side of [-1,1])for(let j=shore()*.14;j<len;j+=.14+shore()*.1){
        const t=j/len,v=side*(width*.5+shore()*.38)/len;
        const a=x+dx*t-dz*v,b=z+dz*t+dx*v;
        g.fillStyle=[L.base+'88',L.bund+'88','#d1c39299',mud+'aa'][floor(shore()*4)];
        g.beginPath();g.ellipse(a,b,.14+.39*shore(),.08+.24*shore(),atan2(dz,dx),0,2*PI);g.fill();
        if(shore()<.32){
          const size=.04+.08*shore();
          g.fillStyle='#3d4039b0';g.fillRect(a,b,size*1.5,size);
          g.fillStyle=L.rockLit;g.fillRect(a,b,size,size*.48);
        }
      }
    }
  }
  yield;
  for(const [grow,part,col,a] of [[.18,1,'#3a5350',.77],[0,1,L.deep,1],[0,.86,L.water,1],[0,.46,'#c6ddd3',.29]]){
    g.globalAlpha=a;for(const [l,W0] of runs)trail(g,l,col,W0*part+grow);
  }
  g.globalAlpha=1;
  for(const [l,W0] of runs){
    trail(w,l,'#f00',W0*.96);
    for(let i=1;i<l.length;i++)for(let j=0;j<3;j++){const t=r(),x=mix(l[i-1][0],l[i][0],t)+(r()-.5)*W0*.75,z=mix(l[i-1][1],l[i][1],t)+(r()-.5)*W0*.75;g.strokeStyle=r()>.5?'#f2f4e260':'#3b707450';g.lineWidth=.05;g.beginPath();g.moveTo(x-.5,z);g.quadraticCurveTo(x,z-.1,x+.5*r()+.2,z);g.stroke()}
  }
  yield;
  /* city floor */
  for(const f of s.floors){fill(f.poly,f.col);w.fillStyle='#0f0';w.beginPath();f.poly.forEach(p=>w.lineTo(p[0],p[1]));w.fill();g.save();g.beginPath();f.poly.forEach(p=>g.lineTo(...p));g.clip();const xs=f.poly.map(p=>p[0]),zs=f.poly.map(p=>p[1]),x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs);for(let i=0;i<(x1-x0)*(z1-z0)*.35;i++)blot(mix(x0,x1,r()),mix(z0,z1,r()),.4+r()*1.6,r()>.5?'#fff8e2':'#8d7a5c',.06+.16*r());g.restore()}
  for(const q of s.streets){trail(g,q.line,'#7a664b88',q.w+.12);trail(g,q.line,L.street,q.w);w.lineCap='butt';trail(w,q.line,q.grand?'#0ff':'#0f0',q.w*.96);w.lineCap='round';g.globalAlpha=.3;if(q.grand)for(const o of [-.38,.38])trail(g,q.line.map(([x,z])=>[x+o*q.w*.5,z]),'#a98e66',.05);g.globalAlpha=1}
  for(let i=0;i<s.streets.length*60;i++){const q=s.streets[i%s.streets.length],j=1+floor(r()*(q.line.length-1)),t=r(),x=mix(q.line[j-1][0],q.line[j][0],t)+(r()-.5)*q.w*.8,z=mix(q.line[j-1][1],q.line[j][1],t)+(r()-.5)*q.w*.8;g.strokeStyle='rgba(120,98,70,'+(.1+.25*r())+')';g.lineWidth=.03;g.beginPath();g.moveTo(x,z);g.lineTo(x+(r()-.5)*.5,z+(r()-.5)*.25);g.stroke()}
  yield;
  // Twin red stone borders down the central avenue, painted before shadow.
  if(s.id==='luoyang')for(const side of [-1,1]){
    for(const [x,w,c] of [[.72,.158,'#90351e'],[.72,.086,'#daa855'],[.72,.048,'#a83d26']])
      trail(g,[[x*side,-1.7],[x*side,20.55]],c,w);
  }
  // Wheels polish the centres of thoroughfares. Loose earth builds up
  // outside both ruts. Apply the marks to the ground paint before shadows.
  const traffic=rand(5573);
  for(const road of [...s.roads,...s.streets]){
    if(road.w<.8)continue;
    const path=bend(road.line);
    for(const edge of [-1,1]){
      const points=path.map(([x,z],i)=>{
        const a=path[max(0,i-1)],b=path[min(path.length-1,i+1)];
        const angle=atan2(b[1]-a[1],b[0]-a[0]),rut=edge*.178+.07*sin(x*.73-z*.85);
        return [x-rut*sin(angle),z+rut*cos(angle)];
      });
      trail(g,points,'#48321f78',.094);trail(g,points,'#d9ba8c65',.042);
      for(let i=1;i<points.length;i++){
        const [x,z]=points[i-1],[X,Z]=points[i],n=hypot(X-x,Z-z)*6;
        for(let j=0;j<n;j++){
          const f=traffic(),u=mix(x,X,f)+.2*(traffic()-.5),v=mix(z,Z,f)+.2*(traffic()-.5);
          g.fillStyle=traffic()>.5?'#58452f7a':'#fff2d36d';
          g.fillRect(u,v,.018+traffic()*.044,.015+traffic()*.039);
        }
      }
    }
  }
  yield;
  /* shadows of everything that stands */
  const sx=-SUN[0]/SUN[1]*.82,sz=-SUN[2]/SUN[1]*.82,sh=A.canvas(size),q=sh.getContext('2d');q.setTransform(k,0,0,k,size/2,size/2);q.fillStyle=q.strokeStyle='#39425c';q.lineJoin='round';q.lineWidth=.05;
  for(const b of s.kit.shadows){const P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{const x=u*b.w/2,z=v*b.d/2;return [b.x+x*b.c+z*b.s,b.z+z*b.c-x*b.s]}),T=P.map(([x,z])=>[x+sx*b.h,z+sz*b.h]);for(let i=0;i<4;i++){const j=(i+1)%4;q.beginPath();for(const p of [P[i],P[j],T[j],T[i]])q.lineTo(...p);q.closePath();q.fill();q.stroke()}q.beginPath();T.forEach(p=>q.lineTo(...p));q.closePath();q.fill()}
  yield;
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
const HAZE='uniform vec3 uHaze;uniform vec2 uFar;uniform vec3 uEye;vec3 haze(vec3 c,vec3 p){float d=distance(p,uEye);float h=smoothstep(uFar.x,uFar.y,d);return mix(c,uHaze,h*.94);}';
const VERT=`varying vec3 vLocal;
attribute float shade;uniform float uTime;uniform float uSway;varying vec2 vUv;varying vec3 vN,vC,vP;varying float vS;
void main(){vLocal=position;vec4 p=vec4(position,1.);vec3 n=normal;vC=color;vS=shade;vUv=uv;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
 vC=mix(vC,vC*instanceColor,uv.x<-1.?0.:1.);
#endif
 // Keep paper and sunlight in world space. Project from the local frame
 // so a tiny depth difference survives a large map translation.
 vP=(modelMatrix*p).xyz;
 float sway=sin(uTime*1.4+vP.x*1.7+vP.z*1.3)*uSway*max(0.,position.y-.2);
 vP.x+=sway;vN=normalize(mat3(modelMatrix)*n);
 vec4 eye=modelViewMatrix*p;
 eye.xyz+=viewMatrix[0].xyz*sway;
 gl_Position=projectionMatrix*eye;}`;
// Sunlight does not move relative to the city. Project each exterior triangle
// once onto y=0, retaining the highest point along each ray. R8, no per-frame
// shadow pass. City-local coordinates survive the campaign's zoom scaling.
function* sunDepth(T,s,map){
  const n=map.small?1024:1536,span=48,k=n/span,mid=n*.5-.5,depth=new Uint8Array(n*n);
  const sx=-SUN[0]/SUN[1],sz=-SUN[2]/SUN[1];
  for(const [key,b] of Object.entries(s.kit.parts)){
    if(key.includes('^'))continue;
    const a=b.pos,idx=b.idx;
    for(let t=0;t<idx.length;t+=3){
      if(t%12288===0&&t)yield;
      const p=idx[t]*3,q=idx[t+1]*3,e=idx[t+2]*3;
      const h=a[p+1],j=a[q+1],l=a[e+1];
      if(max(h,j,l)<.06)continue;
      const x=(a[p]+h*sx)*k+mid,y=(a[p+2]+h*sz)*k+mid;
      const u=(a[q]+j*sx)*k+mid,v=(a[q+2]+j*sz)*k+mid;
      const r=(a[e]+l*sx)*k+mid,w=(a[e+2]+l*sz)*k+mid;
      const i0=max(0,Math.ceil(min(x,u,r))),i1=min(n-1,floor(max(x,u,r)));
      const j0=max(0,Math.ceil(min(y,v,w))),j1=min(n-1,floor(max(y,v,w)));
      const area=(u-x)*(w-y)-(r-x)*(v-y);
      if(i0>i1||j0>j1||abs(area)<.001)continue;
      const dx=(w-y)/area,dy=(x-r)/area,ex=(y-v)/area,ey=(u-x)/area;
      for(let row=j0;row<=j1;row++){
        let B=(i0-x)*dx+(row-y)*dy,C=(i0-x)*ex+(row-y)*ey;
        for(let i=i0;i<=i1;i++,B+=dx,C+=ex){
          if(B<0||C<0||B+C>1)continue;
          const z=round((h+(j-h)*B+(l-h)*C)*44),dest=row*n+i;
          if(depth[dest]<z)depth[dest]=min(z,255);
        }
      }
    }
  }
  const format=map.r.capabilities.isWebGL2?T.RedFormat:T.LuminanceFormat;
  const tex=new T.DataTexture(depth,n,n,format,T.UnsignedByteType);
  tex.needsUpdate=true;
  return {tex,n,span};
}
const CAST=`
#ifdef BUILT
uniform sampler2D uHeight;
uniform vec2 uField;
float visibility(vec3 p,vec3 n){
  // Lift the receiver out of its own depth sample, then interpolate the four
  // visibility results. Keep a little diffuse skylight in every doorway.
  float stepSize=uField.y/uField.x;
  p+=n*(stepSize*.86);
  vec2 at=(p.xz-p.y*uSun.xz/uSun.y)/uField.y;
  float edge=max(abs(at.x),abs(at.y));
  if(edge>=.5)return 1.;
  vec2 pix=(at+.5)*uField.x-.5,f=fract(pix),b=(floor(pix)+.5)/uField.x;
  vec2 d=vec2(1./uField.x,0.);
  vec4 z=vec4(texture2D(uHeight,b).r,texture2D(uHeight,b+d.xy).r,
              texture2D(uHeight,b+d.yx).r,texture2D(uHeight,b+d.xx).r);
  vec4 o=smoothstep(vec4(.012),vec4(.063),z*(255./44.)-p.y);
  vec2 pc=mix(o.xz,o.yw,f.x);
  return 1.-mix(pc.x,pc.y,f.y)*(1.-smoothstep(.44,.5,edge));
}
#endif
`;

const WASH=`
varying vec3 vLocal;
#if defined(CLAY) || defined(RAMPART) || defined(TIMBER)
 uniform vec3 uStain,uSalt;
 uniform float uDamp;
#endif
uniform sampler2D map,uPaper,uGrain;uniform vec3 uLight,uShade,uSun,uBeam,uAmbient;uniform float uCut,uSnow,uRain;varying vec2 vUv;varying vec3 vN,vC,vP;varying float vS;${HAZE}
${CAST}
void main(){vec4 t=texture2D(map,vUv);if(t.a<uCut)discard;
#ifdef PORTRAIT
 if(vUv.x<0.)t=vec4(1.);
#endif
 vec3 N=normalize(vN);
 // Keep paper coordinates small on architectural surfaces. The map
 // origin is hundreds of units away and the nearest details are .001 apart.
#if defined(BUILT) || defined(INDOOR)
 vec3 paper=vLocal;
#else
 vec3 paper=vP;
#endif
 float g=texture2D(uPaper,paper.xz*.13+paper.y*.11).r,q=texture2D(uPaper,(paper.xz+paper.yy)*1.3).r;
 float k=smoothstep(.43,.63,dot(N,uSun)*.5+.5+(g-.5)*.2);
#define PRINT(c,s) c*=.93+.07*texture2D(uGrain,s*.86).g+.07*texture2D(uGrain,s*.21).r;
#ifdef INDOOR
 k=.5+.5*N.y*.6+.25*N.z;
#endif
#ifdef BUILT
 // Diffuse daylight on dry surfaces, diffuse sky and reflected earth beneath
 // overhangs. Keep contact colours cool instead of painting everything black.
 float facing=max(0.,dot(N,uSun));
 float exposed=visibility(vLocal,N);
 float sun=exposed*pow(facing,.78);
 float sky=clamp(.54+.46*N.y,0.,1.);
 vec3 bounce=mix(vec3(.49,.405,.355),vec3(.76,.806,.85),sky);
 vec3 lighting=bounce*uAmbient+sun*vec3(.60,.485,.34)*uBeam;
 lighting*=mix(.86,1.,exposed);
 vec3 albedo=t.rgb*vC;
 float luma=dot(albedo,vec3(.28,.58,.14));
 albedo=mix(albedo,vec3(luma),.135);
 vec3 c=albedo*lighting*mix(.32,1.,vS)*(.94+.12*q);
 #ifdef LETTERS
 c=albedo*max(lighting,vec3(.86,.84,.78));
 #endif
 #ifdef WINDOW
 // Each individual bay can have a different amount of light behind the screen.
 vec2 wuv=fract(vUv);
 float pane=step(.195,wuv.x)*step(wuv.x,.805)*step(.27,wuv.y)*step(wuv.y,.705);
 float window=texture2D(uPaper,vec2(vLocal.x+vLocal.z,vLocal.y)*.52-wuv*vec2(.21,.31)).r;
 c*=mix(1.,.45+.63*smoothstep(.34,.65,window),pane);
 c*=.70+.30*smoothstep(.02,.44,1.-wuv.y);
 #endif
 #ifdef LANTERN
 float fade=texture2D(uPaper,vLocal.xy*2.8+vLocal.z).r;
 c=mix(albedo,vec3(.78,.52,.27),.48*smoothstep(.53,.73,fade));
 c*=(.76+sun*.32)*vS*mix(uAmbient,vec3(1.06,.78,.55),.48);
 #endif
#else
 vec3 c=vC*t.rgb*mix(uShade,uLight,k)*vS;
 #ifdef INDOOR
   c*=.96+.08*q;
 #else
   c*=.88+.24*q;
 #endif
 #ifndef INDOOR
   c*=mix(uAmbient,uBeam,.34*k);
 #endif
#endif
float e=1.-smoothstep(1.2,6.,distance(vP,uEye));
 #ifdef INDOOR
 e*=.25;
#endif
 if(e>0.){float f=texture2D(uPaper,vec2(paper.x+paper.z*.83,paper.y*1.2+paper.z*.31)*5.3).r;c*=1.+(f-.5)*.26*e;}
#if defined(CLAY) || defined(RAMPART) || defined(TIMBER)
 // Use unscaled city-space positions, so stains stay on the same tile
 // when distant buildings are enlarged. One paper texture supplies all scales.
 vec2 plane=vLocal.xz+vec2(.31,.79)*vLocal.y;
 float blot=texture2D(uPaper,plane*.33).r;
 float tooth=texture2D(uPaper,plane*1.87).r;
 float broken=blot*.68+tooth*.32;
 #ifdef CLAY
   // Water runs down the valleys. A run of replacement tiles can be seen
   // next to a roof that's been exposed to many winters.
   float edge=1.-smoothstep(.0,.24,vUv.y);
   float runoff=texture2D(uPaper,vec2(vUv.x*.92,vUv.y*.071)+plane*.16).r;
   float damp=smoothstep(.49,.64,.57*broken+.43*runoff+.07*edge+.065*uRain);
   vec2 cell=floor(vUv*vec2(8.,11.));
   float batch=texture2D(uGrain,(cell+.5)/256.).b;
   float area=texture2D(uPaper,floor(vLocal.xz*6.)*.048).r;
   float repaired=smoothstep(.592,.66,area)*smoothstep(.13,.50,batch);
   float ash=smoothstep(.58,.69,1.-broken+.09*batch);
   c*=1.+.65*(broken-.5)-.28*edge+.27*(batch-.5)-damp*.26;
   vec3 scales=mix(vec3(.45,.31,.17),vec3(.29,.37,.17),uDamp);
   c=mix(c,scales*lighting,.68*damp*smoothstep(.43,.63,tooth+edge*.12));
   c=mix(c,vec3(.52,.48,.38)*lighting,.36*ash);
   c=mix(c,vec3(.235,.234,.228)*lighting,repaired*.76);
   c+=vec3(.064,.059,.047)*sun*(.15+.85*q);
 #endif
 #ifdef RAMPART
   // Streaks run down from the coping. Scale them in world space so
   // they cross several blocks, breaking up the repeat of the brickwork.
   vec2 wall=vec2(vLocal.x+vLocal.z*.77,vLocal.y);
   float rain=texture2D(uPaper,wall*vec2(1.48,.12)).r;
   float wash=texture2D(uPaper,wall*vec2(.44,.19)+.31).r;
   float low=wall.y+.68*(broken-.5)+.35*(rain-.5)-uRain*.09;
   float wet=1.-smoothstep(.07,.52,low);
   float trail=smoothstep(.49,.66,.48*rain+.35*wash+.17*tooth+.055*uRain);
   float mottling=smoothstep(.52,.665,broken+.15*trail);
   float flake=.39*tooth+.36*wash+.25*blot+.075*(q-.5);
   float scar=smoothstep(.576,.601,flake);
   float rim=smoothstep(.565,.579,flake)-scar;
   c*=1.+.54*(broken-.5)-.29*trail;
   c=mix(c,uStain*lighting,.29*scar+.19*trail);
   c*=1.-.35*rim;
   c=mix(c,uSalt*lighting,.54*smoothstep(.56,.64,1.-flake+.06*rain)*(1.-wet));
   // Deposits above the darker splash line, then lichen in the joints.
   float tide=(1.-smoothstep(.018,.075,abs(low-.28)))*smoothstep(.44,.62,tooth);
   c+=tide*vec3(.16,.14,.10)*lighting;
   float growth=smoothstep(.47,.61,.61*tooth+.39*rain+.095*wet);
   c=mix(c,uStain*lighting*(.66+tooth*.49),clamp(.55*wet+.39*mottling*uDamp,0.,.86));
   c=mix(c,vec3(.215,.284,.103)*lighting,growth*uDamp*wet*.83);
 #endif
 #ifdef TIMBER
   vec2 grainDir=abs(N.y)>.65?vLocal.xz*vec2(.27,2.4):vec2((vLocal.x+vLocal.z)*3.,vLocal.y*.31);
   float streak=texture2D(uPaper,grainDir).r;
   c*=1.+.54*(streak-.5)+.31*(blot-.5);
   #ifdef PAINTED
     // Distinguish old lacquer from stone, metal fittings and bare timber.
     float lacquer=smoothstep(.052,.18,vC.r-vC.g)*(1.-smoothstep(.43,.67,vC.g));
     float nick=.39*streak+.28*tooth+.21*blot+.12*q;
     float wear=nick+.071*max(N.y,0.)+.028*(1.-smoothstep(.1,.7,vLocal.y));
     float bare=smoothstep(.529,.548,wear);
     float lip=smoothstep(.515,.532,wear)-bare;
     vec3 grey=mix(vec3(.26,.17,.10),vec3(.68,.57,.41),smoothstep(.35,.70,streak));
     c*=1.-lacquer*(.15+.46*lip);
     c=mix(c,grey*lighting*(.63+.55*tooth),bare*lacquer*.94);
     c*=1.-.34*lacquer*(1.-smoothstep(.04,.34,vLocal.y+.14*(tooth-.5)));
   #endif
   #ifdef BOARDS
     // Wheels rut the boards. Exposed ends darken while the raised
     // fibres in the middle of the bridge are polished silver by feet.
     float side=abs(vLocal.x+.012*(streak-.5));
     float foot=1.-smoothstep(.18,.45,side+.15*(tooth-.5));
     float line=vLocal.x+.016*sin(2.54*vLocal.z)+.013*(streak-.5);
     float tyre=abs(abs(line)-.178);
     float track=(1.-smoothstep(.004,.038,tyre+.03*(blot-.5)))*(.25+.75*smoothstep(.27,.68,tooth));
     float rot=smoothstep(.275,.52,side+.22*(broken-.5)+.042*uRain);
     c=mix(c,vec3(.52,.46,.37)*lighting*(.68+.54*streak),.49*foot);
     c*=.88+foot*.24-track*.32-.32*rot;
     c=mix(c,uStain*lighting*.66,.53*rot);
   #endif
 #endif

#endif
#ifndef INDOOR
 PRINT(c,vec2(paper.x+paper.z*.7,paper.y+paper.z*.5))
#endif
#ifndef INDOOR
 c*=mix(mix(.7,1.,smoothstep(-.02,.2+g*.12,vP.y-3.45)),1.,N.y*N.y);
#endif
 float settle=uSnow*smoothstep(.45,.75,N.y+(g-.5)*.5);
 #ifdef BOARDS
   settle*=clamp(1.12-.5*foot-.48*track+.97*(broken-.5),.04,1.);
 #endif
 c=mix(c,vec3(.95,.97,.98)*mix(.8,1.,k),settle);
 gl_FragColor=vec4(haze(c,vP),1.);}`;
const INKV=`attribute vec3 soft;uniform float uW;uniform vec2 uRes;varying vec3 vP;void main(){vec4 p=vec4(position,1.);vec3 n=soft;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
 vP=(modelMatrix*p).xyz;
 gl_Position=projectionMatrix*(modelViewMatrix*p);
 vec2 s=(projectionMatrix*vec4(mat3(modelViewMatrix)*n,0.)).xy*uRes;
 float l=length(s);if(l>1e-5)gl_Position.xy+=s/l*uW*2./uRes*gl_Position.w;}`;
const INKF=`uniform vec3 uInk;varying vec3 vP;${HAZE} void main(){gl_FragColor=vec4(haze(uInk,vP),1.);}`;
// Figures up close: dressed from one model, walking in the shader.
const FIGURE=W.figures.WALK+`attribute float shade;attribute vec3 soft;uniform float uW;uniform vec2 uRes;varying vec2 vUv;varying vec3 vN,vC,vP;varying float vS;
void main(){if(!worn()){gl_Position=vec4(3.,3.,3.,1.);return;}vec3 q=position,n=OUTLINE>0?soft:normal;walk(q,n);
 float d=limb.x>5.5&&limb.x<6.5?0.:limb.w;vec3 dye=vec3(1.);
#ifdef USE_INSTANCING_COLOR
 dye=instanceColor;
#endif
 vC=color*(d<.5?vec3(1.):d<1.5?dye:sash);vS=shade;vUv=uv;
 vec4 local=instanceMatrix*vec4(q,1.);n=mat3(instanceMatrix)*n;
 vP=(modelMatrix*local).xyz;vN=normalize(mat3(modelMatrix)*n);
 gl_Position=projectionMatrix*(modelViewMatrix*local);
 if(OUTLINE>0){vec2 s=(projectionMatrix*vec4(mat3(modelViewMatrix)*n,0.)).xy*uRes;float l=length(s);if(l>1e-5)gl_Position.xy+=s/l*uW*1.3/uRes*gl_Position.w;}}`;
const SPOTV='varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*(modelViewMatrix*(instanceMatrix*vec4(position,1.)));}',SPOTF='varying vec2 vUv;void main(){float d=dot(vUv,vUv);gl_FragColor=vec4(.16,.17,.24,.5*(1.-smoothstep(.1,1.,d)));}';
const LANDV='varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 p=vec4(position,1.);vP=(modelMatrix*p).xyz;gl_Position=projectionMatrix*(modelViewMatrix*p);}';
const LANDF=`uniform sampler2D map,uWet,uPaper,uDye,uTurf,uGrit,uGrain;uniform vec2 uWorld;uniform float uHigh,uTime,uSnow;uniform vec3 uSeason,uWater,uBeam,uAmbient;varying vec2 vUv;varying vec3 vP;${HAZE}
void main(){vec4 t=texture2D(map,vUv);if(t.a<.01)discard;vec3 mask=texture2D(uWet,vUv).rgb;float wet=mask.r;vec3 c=t.rgb/max(t.a,.001);
 float a=texture2D(uPaper,vP.xz*.5).r,b=texture2D(uPaper,vP.xz*2.7).r,d=distance(vP,uEye);
 float near=1.-smoothstep(5.,30.,d);c*=1.+(a-.5)*.16+(b-.5)*.22*near;if(near>0.&&wet<.5){float g=clamp((c.g-max(c.r*.94,c.b*1.06))*7.,0.,1.);vec3 t1=texture2D(uTurf,vP.xz*.62).rgb,t2=texture2D(uTurf,vP.zx*1.9+.3).rgb,h1=texture2D(uGrit,vP.xz*.9).rgb,h2=texture2D(uGrit,vP.zx*2.3+.4).rgb;c*=mix(vec3(1.),mix(t1*t2*1.22,h1*mix(vec3(1.),h2,.7)*1.16,max(mask.g,1.-g)*.85*(1.-g)),near*mix(.62,.9,g));}// Keep dirt roads legible in summer while fields change colour.
 c*=mix(mix(uSeason,mix(uBeam,uAmbient,.63),.8*mask.g),uWater,wet);
 c=mix(c,vec3(.95,.96,.96),uSnow*(1.-wet)*(1.-.30*mask.g)*smoothstep(.3,.62,a*.5+b*.2+.2));
 if(mask.b>.3){vec2 cell=vec2(.135,.084),s=vP.xz/cell,w=fwidth(s);s.x+=.5*mod(floor(s.y),2.);vec2 id=floor(s),f=fract(s),e=min(f,1.-f);
  float n=texture2D(uPaper,(id+.5)/256.*7.).r,m=texture2D(uPaper,vP.xz*1.9+n).r,far=1.-smoothstep(9.,34.,d);
  float gap=1.-min(smoothstep(.008,.03+w.x,e.x),smoothstep(.012,.05+w.y,e.y)),lit=(1.-smoothstep(.05,.13+w.y,f.y))*(1.-gap);
  vec3 stone=c*(1.+.34*(n-.5)+.2*(m-.5)*near)*mix(vec3(1.),vec3(.95,1.,1.03),step(.56,n));stone*=1.-gap*.34*far;stone+=lit*.05*near;
  float in1=smoothstep(.5,.6,mask.b),kerb=smoothstep(.3,.38,mask.b)*(1.-in1);c=mix(c,stone,in1*(.35+.65*far));c=mix(c,vec3(.86,.82,.72)*(.86+.3*m),kerb*.8);c*=1.-.3*(1.-smoothstep(0.,.06,abs(mask.b-.53)))*far;}
 if(wet>.3){vec2 w=vP.xz;float n=texture2D(uPaper,vec2(w.x*.16+uTime*.012,w.y*.62-uTime*.02)).r,m=texture2D(uPaper,vec2(w.x*.41-uTime*.021,w.y*1.3+uTime*.016)).r;
  float line=smoothstep(.57,.6,n*.6+m*.4)-smoothstep(.62,.66,n*.6+m*.4);vec3 e=normalize(uEye-vP);float f=pow(1.-clamp(e.y,0.,1.),3.);
  vec3 s=mix(c,uHaze*.97,f*.42);s+=(m-.5)*.09;s=mix(s,vec3(.93,.96,.9),line*.26);c=mix(c,s,smoothstep(.3,.7,wet));}
 c*=.95+.055*texture2D(uGrain,vP.xz*.86).g+.055*texture2D(uGrain,vP.xz*.21).r;
 vec3 dye=texture2D(uDye,vec2(vP.x/uWorld.x,1.-vP.z/uWorld.y)).rgb;float l=dot(c,vec3(.3,.55,.15));
 c=mix(c,mix(dye*(.42+.78*l),dye,.25),uHigh*.72*(1.-.8*max(mask.g,mask.r)));gl_FragColor=vec4(haze(c,vP),t.a);}`;
const FLAGV=`attribute vec3 dye;uniform float uTime;varying vec2 vUv;varying vec3 vP;varying float vL;void main(){vUv=uv;vec4 p=instanceMatrix*vec4(position,1.);float a=uTime*3.2+p.x*1.9+p.z*2.3-uv.x*4.2;p.y-=.057*uv.x*(1.-.45*uv.y);p=modelMatrix*p;float g=length(instanceMatrix[2].xyz);p.z+=sin(a)*.085*uv.x*g;p.y+=(cos(a*.7)*.03*uv.x-.05*uv.x*uv.x)*smoothstep(.2,1.,g);vL=.86+.14*cos(a)*g+.087*sin(19.*uv.x+uv.y*1.4+a);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
const FLAGF=`uniform sampler2D map,uPaper;varying vec2 vUv;varying vec3 vP;varying float vL;${HAZE} void main(){vec4 t=texture2D(map,vUv);float fogged=texture2D(uPaper,vUv*2.7).r,thread=texture2D(uPaper,vUv*vec2(10.,2.)).r;
 if(t.a<.5||vUv.y<.05*thread||vUv.x>1.025-.07*fogged)discard;
 vec3 ink=mix(t.rgb,vec3(.64,.54,.38),.13+.18*smoothstep(.55,.71,thread));
 gl_FragColor=vec4(haze(ink*vL*(.82+.34*fogged),vP),1.);}`;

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
// The wind leaves drifts by the rails, or on the wide avenue. All pieces
// share a mesh. The same local positions survive the zoom and season change.
function drift(T,s){
  const river=s.id==='xiangyang',r=rand(river?813:601),p=[],idx=[],c=[],shape=[];
  const deck=s.decks[0];
  for(let clump=0;clump<(river?58:103);clump++){
    const onDeck=river||clump>=50;
    const side=r()<.5?-1:1,z0=onDeck?mix(deck.a[1]+.1,deck.b[1]-.1,r()):19.15+3.4*r();
    const x0=side*(onDeck?.29+.1*r():.69+.39*r());
    for(let j=0;j<8;j++){
      const x=j===0?(r()-.5)*(river?.73:1.45):x0+.16*(r()-.5),z=z0+.28*(r()-.5);
      if(onDeck&&(abs(x)>.415||z<deck.a[1]+.04||z>deck.b[1]-.04))continue;
      if(!onDeck&&s.wet(x,z,.024))continue;
      const a=r()*2*PI,w=.006+.008*r(),l=w*(1.25+r()*.85),b=p.length/3;
      const u=(z-deck.a[1])/(deck.b[1]-deck.a[1])*8,i=floor(u);
      const h=onDeck?mix(deck.y(i/8),deck.y((i+1)/8),u-i)-(river?.005:0):s.landHeight(x,z)+.003;
      const k=r(),Y=h+r()*.003;
      for(const [dx,dz,shade] of [[-w,0,.75],[0,l,1],[w,0,.78],[0,-l,.83],[0,0,1.05]]){
        p.push(x,Y,z);shape.push(dx*cos(a)-dz*sin(a),shade>1?.003:0,dx*sin(a)+dz*cos(a));
        c.push(k,shade,0);
      }
      for(let t=0;t<4;t++)idx.push(b+t,b+(t+1)%4,b+4);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [key,v] of [['position',p],['offset',shape],['color',c]])geo.setAttribute(key,new T.Float32BufferAttribute(v,3));
  geo.setIndex(idx);
  const mat=new T.ShaderMaterial({vertexColors:true,uniforms:{bloom:{value:1}},
    vertexShader:`uniform float bloom;attribute vec3 offset;varying vec3 vTint;
      void main(){
        vec3 petal=mix(vec3(1.,.51,.53),vec3(1.,.94,.88),color.r);
        vec3 leaf=mix(vec3(.66,.14,.032),vec3(1.,.76,.12),color.r);
        vTint=mix(leaf,petal,bloom)*color.g;
        vec3 p=position+offset*mix(1.18,.71,bloom);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:'varying vec3 vTint;void main(){gl_FragColor=vec4(vTint,1.);}'});
  return new T.Mesh(geo,mat);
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
  let flySheet;
  const mast=(z,H,span)=>{
    const cloth=(u,v)=>[(u-.5)*span+.06,h*.5+H*(.28+.66*v)+.02*sin(u*PI),z+.035+.1*sin(u*PI)*sin(v*PI)];
    k.cyl(0,h*.5,z,.018,.012,H,5,{col:'#6b4f38'});
    for(let i=0;i<=4;i++){
      const line=Array.from({length:5},(_,j)=>{
        const p=cloth(j/4,i/4);p[2]+=.008;return p;
      });
      k.bar(line,.014,.017,{col:'#755136'});
    }
    for(const side of [0,1])k.bar([cloth(side,0),cloth(side,1)],.012,.012,{col:'#6c4a32'});
    flySheet=()=>k.piece('plain',b=>{
      for(const g of [1,-1])k.sheet(b,(u,v)=>{
        const p=cloth(g>0?u:1-u,v);p[2]+=g*.003;return p;
      },4,4,1,1,'#e8dcbb',(u,v)=>.86+.14*((v*4|0)%2));
    });
  };
  if(big){
    // A tower ship on the Han. The projecting decks break the dark hull
    // into two waterlines, with a light pavilion above the screened bays.
    const lacquer='#86352a',edge='#d9a453',cedar='#6b4834',blue='#2c5051';
    for(const side of [-1,1]){
      k.bar(Array.from({length:11},(_,i)=>{
        const q=i/10;
        return [side*half(q)*.935,top(q)*.84-.062,(.5-q)*l*.99];
      }),.023,.022,{col:edge});
      for(let j=-2;j<=2;j++){
        const z=j*.22-.11;
        k.bar([[side*.255,.248,z-.16],[side*.376,.204,z],[side*.53,.026,z+.23]],.019,.018,{col:cedar});
        k.bar([[side*.49,.071,z+.17],[side*.55,.003,z+.26]],.061,.024,{col:'#a06942'});
      }
    }
    for(const [i,y,W,D] of [[0,h*.62,.56,1.33],[1,h*.62+.257,.45,.97]]){
      k.box(0,y,-.15,W,.223,D,{col:i?blue:'#754332',top:cedar});
      for(const side of [-1,1]){
        const x=side*(W/2+.007);
        for(let j=-2;j<=2;j++){
          const z=-.15+j*D*.191;
          k.box(x,y+.052,z,.016,.108,D*.133,{col:'#302828',top:edge});
          k.box(x+side*.01,y+.041,z,.02,.013,D*.155,{col:edge});
          k.box(x+side*.006,y,z+D*.088,.028,.234,.023,{col:lacquer});
        }
        k.box(0,y+.035,-.15+side*D*.5,W*.53,.135,.027,{col:'#42332c'});
      }
      k.box(0,y+.214,-.15,W+.122,.041,D+.112,{col:lacquer,top:'#a07547',bottom:true});
      k.box(0,y+.242,-.15,W+.13,.008,D+.119,{col:edge});
      for(const side of [-1,1]){
        const x=side*(W/2+.033);
        k.box(x,y+.345,-.15,.017,.018,D+.09,{col:edge});
        for(let j=-3;j<=3;j++)k.box(x,y+.25,-.15+(D+.04)*j/6,.02,.127,.02,{col:lacquer,top:edge});
      }
    }
    k.box(0,.716,-.15,.31,.178,.65,{col:blue});
    for(const g of [-1,1])for(const z of [-.43,-.15,.13])k.box(g*.164,.71,z,.022,.199,.026,{col:'#b85235'});
    k.put(0,.878,-.15,PI/2,()=>k.roof(0,0,0,.98,.562,.154,{kind:'hip',mat:'plain',col:'#314552',ridge:edge,fine:3,lift:.061}));
    k.cyl(0,1,-.18,.015,.012,.43,6,{col:cedar});
    for(const side of [1,-1])k.piece('plain',b=>k.sheet(b,(u,v)=>{
      const t=side>0?u:1-u;
      return [.054*sin(2*PI*t),1.29+.14*v-.036*sin(PI*t),-.18-.46*t];
    },9,1,1,1,'#b0281c'));
    k.put(0,0,.865,-1.04,()=>mast(0,1.62,.78));
    for(const z of [-.93,.46])k.bar([[0,1.79,.865],[0,.32,z]],.009,.009,{col:'#c3a270'});
  }
  else{k.roof(0,h*.62+.15,-.2,w*.8,.55,.1,{kind:'gable',mat:'plain',col:'#a08a5c',fine:2,lift:0});mast(.2,.95,.5)}
  // A second, expanded back face bleeds through thin cloth. The painted
  // battens already outline the sail. Keep the brush pass on the timber.
  const timber=k.parts.plain.idx.length;
  if(big)k.put(0,0,.865,-1.04,flySheet);else flySheet();
  const geometry=k.geometry('plain');
  geometry.userData.timber=timber;
  return geometry;

}

/* ---- all of them together ---- */
class Cities{
  constructor(map){
    const T=this.T=map.T;this.map=map;this.sites=[];this.low=0;this.gone=false;
    const tex=(c,wrap=true)=>{const t=new T.CanvasTexture(c);if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=min(map.small?2:8,map.r.capabilities.getMaxAnisotropy());return t};this.tex=tex;
    this.shared={uTime:{value:0},uHaze:{value:new T.Color('#d8dccb')},uFar:{value:new T.Vector2(1e5,2e5)},uEye:{value:map.cam.position},uSun:{value:new T.Vector3(...SUN).normalize()},uPaper:{value:tex(A.paper())},uGrain:{value:(()=>{const b=new Uint8Array(4*65536),r=rand(40);for(let i=0;i<b.length;i++)b[i]=r()*255;const t=new T.DataTexture(b,256,256);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})()},uRes:{value:new T.Vector2(1,1)},uW:{value:1},uSnow:{value:0}};
    this.season=0;
    Object.assign(this.shared,{
      uBeam:{value:new T.Vector3(1,1,1)},uAmbient:{value:new T.Vector3(1,1,1)},
      uRain:{value:0},uWater:{value:new T.Vector3(1,1,1)},
      uZenith:{value:new T.Vector3()},uCloud:{value:new T.Vector3()},uSilk:{value:new T.Vector3()}
    });
    this.weather(0);
    this.models={};this.sky=null;this.owners='';
    for(const id of Object.keys(LOOKS)){const p=map.scn.provinces.find(p=>p.id===id);if(p)this.sites.push(new Site(id,p,map))}
  }
  *raise(s){
    yield* layout(s);yield;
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
    if(o.opera)defines.PORTRAIT=1;
    if(o.sun&&!o.indoor){
      defines.BUILT=1;
      uniforms.uHeight={value:o.sun.tex};
      uniforms.uField={value:new T.Vector2(o.sun.n,o.sun.span)};
      if(o.mat==='bay')defines.WINDOW=1;
      if(o.mat==='plank')defines.BOARDS=1;
      if(o.mat==='plain')defines.PAINTED=1;
      if(o.mat==='lantern')defines.LANTERN=1;
      if(o.mat.startsWith('sign')||o.mat==='crossing'||o.mat==='riders')defines.LETTERS=1;
    }
    const finish={tile:'CLAY',brick:'RAMPART',earth:'RAMPART',bay:'TIMBER',plank:'TIMBER',plain:'TIMBER'}[o.mat];
    if(o.sun&&!o.indoor&&finish&&L.patina){
      defines[finish]=1;
      uniforms.uDamp={value:L.patina.damp};
      uniforms.uStain={value:new T.Vector3(...paint(L.patina.stain))};
      uniforms.uSalt={value:new T.Vector3(...paint(L.patina.salt))};
    }
    return new T.ShaderMaterial({uniforms,defines,vertexShader:VERT,fragmentShader:WASH,
      vertexColors:true,side:o.both?T.DoubleSide:T.FrontSide});
  }
  ink(){const T=this.T;return this.inked??=new T.ShaderMaterial({uniforms:{...this.shared,uInk:{value:new T.Color('#4b3226')}},vertexShader:INKV,fragmentShader:INKF,side:T.BackSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})}
  *solid(s){
    const T=this.T,g=s.group=new T.Group();g.position.set(s.p.x,LAND,s.p.y);g.visible=false;this.map.scene.add(g);s.mats={};s.town=new T.Group();g.add(s.town);
    s.sun=yield* sunDepth(T,s,this.map);
    this.models['cast'+s.id]=s.sun.tex;
    s.fine=[];s.inner=[];s.lines=[];const look=s.look,lamp=s.id==='luoyang'?{light:[1.16,.94,.62],shade:[.72,.54,.38]}:{light:[1.16,1.13,1.02],shade:[.7,.73,.72]};
    for(const key of Object.keys(s.kit.parts).sort((a,b)=>/[~^]/.test(a)-/[~^]/.test(b))){
      const [,mat,kind]=key.match(/^([^~^]+)([~^]?)/),geo=s.kit.geometry(key);geo.computeBoundingSphere();
      const map=this.models[mat==='bay'?mat+s.id:mat]??=this.tex(A.surface(mat,s.look.bay)),cloth=key==='plain~silk',m=new T.Mesh(geo,s.mats[cloth?'brocade':mat+(kind==='^'?kind:'')]??=this.wash(map,{mat:cloth?'brocade':mat,sun:s.sun,look:kind==='^'?lamp:look,indoor:kind==='^'}));s.town.add(m);
      const put=(q,ink)=>{if(kind==='~'){q.ink=ink;s.fine.push(q)}else if(kind==='^')s.inner.push(q);q.visible=!kind};put(m);
      yield;if(!/crossing|riders|lantern|door|eave|soffit|floor|coffer|sign|rug|screen|shop|chart|dragon/.test(mat)&&!(kind==='^'&&mat==='bay')){const o=new T.Mesh(geo,this.ink());o.renderOrder=-1;s.town.add(o);put(o,true);if(!kind)s.lines.push(o)}
    }
    footing(s);yield;
    // Roofs the camera must clear.
    const n=s.grid=new Float32Array(96*96);for(const b of s.kit.blocks){const q=hypot(b.w,b.d)/2;for(let j=floor((b.z-q+48));j<=b.z+q+48;j++)for(let i=floor(b.x-q+48);i<=b.x+q+48;i++){if(i<0||j<0||i>95||j>95)continue;const x=i-47.5-b.x,z=j-47.5-b.z,u=x*b.c-z*b.s,v=x*b.s+z*b.c;if(abs(u)<b.w/2+.5&&abs(v)<b.d/2+.5)n[j*96+i]=max(n[j*96+i],b.h)}}
    s.triangles=s.kit.triangles;s.detail=s.kit.count(k=>/[~^]/.test(k));s.kit.parts={};s.kit.hard=[];
  }
  *land(s){
    const T=this.T,[c,m]=yield* paintLand(s,this.map.small?1024:2048),n=this.map.small?64:96,geo=new T.PlaneGeometry(2*R,2*R,n,n);geo.rotateX(-PI/2);const p=geo.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,s.y(p.getX(i),p.getZ(i))+.05);geo.computeBoundingSphere();
    s.landHeight=(x,z)=>landHeight(p,n,x,z);
    const map=new T.CanvasTexture(c);map.premultiplyAlpha=true;map.anisotropy=min(this.map.small?2:8,this.map.r.capabilities.getMaxAnisotropy());
    s.earth=new T.ShaderMaterial({uniforms:{...this.shared,map:{value:map},uWet:{value:new T.CanvasTexture(m)},uTurf:{value:this.models.turf??=this.tex(turf())},uGrit:{value:this.models.grit??=this.tex(grit())},uDye:{value:this.map.tex},uWorld:{value:new T.Vector2(this.map.scn.map.w,this.map.scn.map.h)},uHigh:{value:1},uSeason:{value:new T.Vector3(1,1,1)}},vertexShader:LANDV,fragmentShader:LANDF,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const mesh=new T.Mesh(geo,s.earth);mesh.renderOrder=-3;s.group.add(mesh);
  }
  *living(s){
    const T=this.T,g=s.town,o=new T.Object3D(),plain=this.models.plain??=this.tex(A.surface('plain')),col=new T.Color();
    /* trees */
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
    /* grass and reeds along the last stretch of the road */
    const tufts=[],gate=s.gates.find(g=>g.main);for(let i=0;i<5200&&tufts.length<(this.map.small?260:760);i++){const x=(s.r()-.5)*22,z=gate.z+1+s.r()*15;if(s.wet(x,z,-.05)||[...s.roads,...s.streets].some(q=>toLine(x,z,q.line)<q.w/2+.06)||!s.free(x,z,.1,.1)&&inside(x,z,s.wall))continue;const bank=s.wet(x,z,.5);const edge=s.roads.some(q=>toLine(x,z,q.line)<q.w/2+.5);if(!bank&&s.r()>(edge?.9:.02))continue;tufts.push([x,z,bank?.17+.2*s.r():.05+.08*s.r(),bank])}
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
      const tone=s.id==='luoyang'?['#b4a658','#9fa257','#c5b06a','#87704b']:['#7f9f5b','#8fae6a','#6f9460','#b4a469'];
      tufts.forEach(([x,z,h,bank],i)=>{
        const patch=clamp(.55+s.noise(x*1.2,z*1.2,2)),height=h*(.33+.72*patch);
        o.position.set(x,s.landHeight(x,z)-.014,z);o.rotation.set(0,s.r()*6,0);
        o.scale.set(h*(.74+.4*patch),height,h*.81);o.updateMatrix();
        k.setMatrixAt(i,o.matrix);k.setColorAt(i,col.set(tone[i%4]).multiplyScalar((bank?.94:1.07)+.25*patch));
      });
      s.blades=k.instanceColor.array.slice();
      k.frustumCulled=false;s.group.add(k);
    }
    yield;
    s.drift=drift(T,s);s.drift.visible=false;s.group.add(s.drift);
    /* people, guards */
    const body=(key,n,mat)=>{const m=new T.InstancedMesh(this.models[key],mat,n);m.frustumCulled=false;g.add(m);return m};
    this.models.folk??=person(false);this.models.guard??=person(true);this.cloth??=this.wash(plain);
    s.near=this.figures(s,'folk',72);s.kneel=this.figures(s,'kneel',s.court.length);s.riders=this.figures(s,'rider',s.paths.filter(p=>p.kind==='rider').length);s.carts=this.figures(s,'cart',s.paths.filter(p=>p.kind==='cart').length);yield;
    {const q=new T.PlaneGeometry(1,1);q.rotateX(-PI/2);const m=s.spots=new T.InstancedMesh(q,this.spotted??=new T.ShaderMaterial({vertexShader:SPOTV,fragmentShader:SPOTF,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),440);m.frustumCulled=false;m.renderOrder=-2;m.count=0;g.add(m)}
    const dyes=s.id==='luoyang'?['#b63a2a','#d7a74b','#ebcfa1','#5c4155','#8b4148','#d6b98a']:['#448d89','#8c7856','#ede3bd','#425a80','#477375','#7ca493'];
    const F=W.figures;for(const p of s.guards)p.kind='soldier';for(const p of [...s.paths,...s.idle,...s.guards,...s.court]){p.kind??='folk';p.c??=s.r();const o=F.outfit(p,p.c*57|0),q=(p.c*331.7)%1;p.wear=o.wear;p.woman=!!o.woman;p.hold=o.hold;p.dye0=dyes[floor(p.c*dyes.length)];p.coat=new T.Color(o.dye||p.dye0);p.sash=new T.Color(o.sash||(p.kind==='rider'?F.COATS[floor(q*F.COATS.length)]:F.SASH[floor(q*F.SASH.length)]));p.size=p.kind==='ruler'?1.16:p.kind==='folk'&&!p.role&&!p.shop&&q>.93?.66:.95+.13*((p.c*17.3)%1);if(p.size<.7){p.wear=[p.wear[0],q>.965?F.P.buns:F.P.knot,0,0];p.hold=0}}
    s.folk=body('folk',s.paths.length+s.idle.length,this.cloth);s.folk.setColorAt(0,col);
    s.guards.sort((a,b)=>!!a.camp-!!b.camp);s.army=s.guards.length;s.troop=body('guard',s.guards.length,this.cloth);s.troop.setColorAt(0,col);
    /* boats */
    s.fleet=[];
    for(const big of [false,true]){
      const list=s.boats.filter(b=>b.big===big);if(!list.length)continue;
      const key='boat'+big,geo=this.models[key]??=boat(big);
      const m=body(key,list.length,this.cloth);
      list.forEach((b,i)=>m.setColorAt(i,col.set('#fff')));
      const outline=this.models[key+'Ink']??=new T.BufferGeometry();
      for(const attr of ['position','soft'])outline.setAttribute(attr,geo.attributes[attr]);
      outline.setIndex(geo.index);outline.setDrawRange(0,geo.userData.timber);
      const ink=body(key+'Ink',list.length,this.ink());
      s.fleet.push({list,meshes:[m,ink]});
    }
    yield;
    /* flags: the cloth carries the kingdom, nothing else does */
    const pole=new W.Kit();pole.cyl(0,0,0,.022,.014,1,5,{col:'#4b382b'});const cloth=new T.PlaneGeometry(1,1,13,4);cloth.translate(.5,-.5,0);
    s.poles=new T.InstancedMesh(pole.geometry('plain'),this.cloth,s.flags.length);s.banner=new T.ShaderMaterial({uniforms:{...this.shared,map:{value:null}},vertexShader:FLAGV,fragmentShader:FLAGF,side:T.DoubleSide});s.cloths=new T.InstancedMesh(cloth,s.banner,s.flags.length+s.hang.length);s.hang.forEach((h,i)=>{o.rotation.set(0,0,0);o.position.set(h.p[0]-h.w/2,h.p[1],h.p[2]);o.scale.set(h.w,h.h,.12);o.updateMatrix();s.cloths.setMatrixAt(s.flags.length+i,o.matrix)});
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
    const wear=make('wear',4),gait=make('gait',4),sash=make('sash',3),skin=(line)=>new T.ShaderMaterial({uniforms:{...this.shared,map:{value:this.models.plain},uLight:{value:new T.Vector3(...s.look.light)},uShade:{value:new T.Vector3(...s.look.shade)},uCut:{value:0},uInk:{value:new T.Color('#4b3226')}},defines:{OUTLINE:line?1:0,...(kind==='hero'?{HERO:1,PORTRAIT:1}:{})},vertexShader:FIGURE,fragmentShader:line?INKF:WASH,polygonOffset:line,polygonOffsetFactor:1,polygonOffsetUnits:1,vertexColors:true,side:line?T.BackSide:T.FrontSide});
    const mesh=new T.InstancedMesh(g,skin(false),n),ink=new T.InstancedMesh(g,skin(true),n);mesh.setColorAt(0,new T.Color());ink.instanceMatrix=mesh.instanceMatrix;ink.instanceColor=mesh.instanceColor;
    for(const m of [mesh,ink]){m.frustumCulled=false;m.count=0;s.town.add(m)}mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    return {n,count:0,mesh,ink,wear,gait,sash,put(p,matrix,step,amp,roll=0){if(this.count>=n)return false;const i=this.count++;mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,p.coat);wear.setXYZW(i,...p.wear);gait.setXYZW(i,step,amp,roll,p.hold||0);sash.setXYZ(i,p.sash.r,p.sash.g,p.sash.b);return true},
      done(){mesh.count=ink.count=this.count;this.count=0;if(mesh.count)for(const a of [mesh.instanceMatrix,mesh.instanceColor,wear,gait,sash])a.needsUpdate=true}};
  }
  crowd(s,t){
    if(s.company){
      s.company.visible=true;
      for(const m of s.company.children)m.visible=false;
    }
    const now=t;
    const o=this.o??=new this.T.Object3D(),low=this.low,eye=this.map.cam.position,strolling=this.map.walk>.05,grow=ease((112-(this.high||0))/34),ex0=eye.x-s.p.x,ez0=eye.z-s.p.y,spot=s.spots,sd=-atan2(-SUN[2],-SUN[0]);let far=0,troop=0,spots=0;
    const shade=(x,y,z,w,l,turn=sd,push=.4)=>{if(spots>=440)return;o.position.set(x+cos(turn)*l*push,y+.012,z-sin(turn)*l*push);o.rotation.set(0,turn,0);o.scale.set(l*1.25,1,w);o.updateMatrix();spot.setMatrixAt(spots++,o.matrix)};
    const foot=this.map.me;
    const visitor=strolling&&foot?.s===s?foot:null;
    const px=visitor?.x??ex0,pz=visitor?.z??ez0;
    // Guide traffic inward before each constriction and clamp lateral
    // avoidance there. Keep fore- and hindquarters clear of both piers.
    const south=s.gates.find(q=>q.main).z,river=s.id==='xiangyang';
    const lane=(x,z,big)=>{
      if(abs(x)>1.09)return x;
      const wall=ease((abs(z-south)-1.33)/1.25);
      const deck=s.decks[0],gap=ease(max(0,deck.a[1]-.25-z,z-deck.b[1]-.25)/1.05);
      const limit=min(mix((river?.355:.465)-(big?.143:.054),1.09,wall),mix(big?.286:.365,1.09,gap));
      return clamp(x,-limit,limit);
    };
    // In the trailing view, keep the space between player and camera clear.
    const dx=ex0-px,dz=ez0-pz,boom=dx*dx+dz*dz;
    const passing=(x,z,wide)=>{
      if(!this.map.eyeCorridor||!visitor||boom<.004||boom>1)return 1;
      const a=x-px,b=z-pz,t=clamp((a*dx+b*dz)/boom);
      return ease((hypot(a-dx*t,b-dz*t)-(wide?.17:.1))/.095);
    };
    const sight=this.map.visitVisibility;
    // People step round you as you pass.
    const apart=(x,z,r)=>{const a=x-px,b=z-pz,d=hypot(a,b)||1e-4;return strolling&&d<r?[px+a/d*mix(d,r,.9),pz+b/d*mix(d,r,.9)]:[x,z]};
    // Nobody walks between you and the person you are talking to.
    const ring=[],talk=this.map.talk,tx=talk?talk[0]-ex0:0,tz=talk?talk[1]-ez0:0,tl=tx*tx+tz*tz||1;
    const stand=(p,x,y,z,turn,step,amp)=>{
      if(!p.fixed&&p.y===undefined)[x,z]=apart(x,z,p.face===undefined?.23:.36);if(talk&&p.face===undefined&&!p.fixed){const k=clamp(((x-ex0)*tx+(z-ez0)*tz)/tl,0,1),a=x-ex0-k*tx,b=z-ez0-k*tz,d=hypot(a,b);if(d<.2&&k<.92){const e=(a*-tz+b*tx<0?-1:1)*(.24-d)/sqrt(tl);x+=-tz*e;z+=tx*e}}if(p.lane){
        x=lane(x,z,false);
        const speaker=s.cast.magistrate;
        if(strolling&&speaker){
          const away=ease((.48-abs(z-speaker.z))/.32);
          x=min(x,mix(1.15,speaker.x-.208,away));
        }
      }
      p.X=x;p.Z=z;if(sight&&!sight.inView(x,y+.11,z,.37))return;if(p.face!==undefined){turn=p.face;amp=.1;step=PI/2+.3*sin(t*1.3)}const q=hypot(x-ex0,z-ez0),k=p.size*(p.fixed?1:passing(x,z,false))*(low>.5?clamp((q-(strolling?.06:3))*9):1)*grow;if(k<.01)return;
      // Full rigs depend on apparent size. Keep ground separation for shadows.
      const range=hypot(q,eye.y-LAND-y-.1);
      const close=range<7&&low>.3;if(close&&strolling&&p.y===undefined&&W.groundAt&&!p.fixed)y=p.foot=W.groundAt(this,s,x,z,p.foot??y);if(q<24&&low>.2){shade(x,y,z,.075*k,.085*k,sd,0);shade(x,y,z,.07*k,.17*k,sd,.46)}
      o.position.set(x,y,z);o.rotation.set(0,turn,0);o.scale.setScalar(k);o.updateMatrix();
      if(close&&p.costume?.pose(x,y,z,turn,k,t,px,pz))return;
      if(close){ring.push([range,p,o.matrix.clone(),step,amp]);return}
      if(p.kind==='soldier'){s.troop.setMatrixAt(troop,o.matrix);s.troop.setColorAt(troop++,p.coat)}else{s.folk.setMatrixAt(far,o.matrix);s.folk.setColorAt(far++,p.coat)}
    };
    s.paths.forEach((p,i)=>{const t=p.pause??now;let u=(p.u+p.v*t)%p.l;if(u<0)u+=p.l;let j=1;while(j<p.at.length-1&&p.at[j]<u)j++;const a=p.line[j-1],b=p.line[j],l=p.at[j]-p.at[j-1]||1,f=(u-p.at[j-1])/l,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,x=mix(a[0],b[0],f)-dz*p.o,z=mix(a[1],b[1],f)+dx*p.o,y=this.floor(s,x,z),turn=atan2(dx,dz)+(p.v<0?PI:0),v=abs(p.v),run=p.v*t+p.u,way=p.v<0?-run:run;
      p.lane=abs(a[0])<.01&&abs(b[0])<.01&&abs(dz)>.95&&z>south-4;
      if(p.kind==='rider'||p.kind==='cart'){const m=p.kind==='rider'?s.riders:s.carts,[offset,Z]=apart(x,z,p.kind==='rider'?.26:.34),X=p.lane?lane(offset,Z,true):offset,k=p.size*grow*passing(X,Z,true)*(low>.5?clamp((hypot(X-ex0,Z-ez0)-(strolling?.1:3.2))*6):1);if(k<.01||sight&&!sight.inView(X,y+.17,Z,.57))return;const level=this.floor(s,X,Z);if(low>.2){shade(X,level,Z,.13*k,.3*k,turn-PI/2,0);if(p.kind==='cart')shade(X-sin(turn)*.19,level,Z-cos(turn)*.19,.2*k,.3*k,turn-PI/2,0)}o.position.set(X,level,Z);o.rotation.set(0,turn,0);o.scale.setScalar(k);o.updateMatrix();m.put(p,o.matrix,way/.2*2*PI,.75,way/(.52*W.figures.TALL));return}
      const amp=clamp(v/.13,.4,1),X=p.lane?lane(x,z,false):x;stand(p,X,p.lane?this.floor(s,X,z):y,z,turn,way/(.145*amp)*2*PI+i,amp)});
    const inside=low>.5&&s.hallAt&&hypot(s.hallAt[0]-ex0,s.hallAt[2]-ez0)<24;
    for(const m of s.inner)m.visible=inside;
    s.kneel.mesh.visible=s.kneel.ink.visible=inside;
    // Keep the warm light steady across the silk, lacquer and wall panels.
    for(const g of s.lamps)g.visible=inside;
    if(inside){
      for(const p of s.court){
        if(sight&&!sight.inView(p.x,p.y+.11,p.z,.36))continue;
        const turn=p.t+.05*sin(t*.3+p.c*20);
        if(p.costume?.pose(p.x,p.y,p.z,turn,p.size,t,px,pz))continue;
        o.position.set(p.x,p.y,p.z);o.rotation.set(0,turn,0);o.scale.setScalar(p.size);o.updateMatrix();
        s.kneel.put(p,o.matrix,PI/2+.5*sin(t*.7+p.c*30),.1);
      }
      s.kneel.done();
    }
    for(const p of s.idle)if(p.y===undefined||inside)stand(p,p.x,p.y??p.deck??this.floor(s,p.x,p.z),p.z,p.t+.12*sin(t*.5+p.c*9),PI/2+.3*sin(t*.9+p.c*20),.12);
    for(let i=0;i<s.army;i++){const p=s.guards[i];stand(p,p.x,this.floor(s,p.x,p.z),p.z,p.t,PI/2,.05)}
    ring.sort((a,b)=>a[0]-b[0]);let traced=0;for(const [q,p,m,step,amp] of ring){if(s.near.put(p,m,step,amp)){if(q<3.6)traced++}else if(p.kind==='soldier'){s.troop.setMatrixAt(troop,m);s.troop.setColorAt(troop++,p.coat)}else{s.folk.setMatrixAt(far,m);s.folk.setColorAt(far++,p.coat)}}
    s.folk.count=far;s.troop.count=troop;for(const m of [s.folk,s.troop])if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
    for(const m of [s.near,s.riders,s.carts])m?.done();s.near.ink.count=min(s.near.ink.count,traced);spot.count=spots;if(spots)spot.instanceMatrix.needsUpdate=true;
    for(const {list,meshes} of s.fleet){
      let count=0;
      for(const b of list){
        if(sight&&!sight.inView(b.x,b.big?.86:.5,b.z,b.big?1.88:1.04))continue;
        o.position.set(b.x,.02+.02*sin(t*1.1+b.p),b.z+.05*sin(t*.3+b.p));
        o.rotation.set(.015*sin(t*.9+b.p),b.t,.03*sin(t*.8+b.p));o.scale.setScalar(1);o.updateMatrix();
        for(const m of meshes)m.setMatrixAt(count,o.matrix);
        count++;
      }
      for(const m of meshes){m.count=count;if(count)m.instanceMatrix.needsUpdate=true}
    }
    for(const p of s.puffs){const k=(t*.12+p.i/4+p.at[0])%1;p.m.position.set(p.at[0]+k*.7,p.at[1]+k*1.9,p.at[2]);p.m.scale.setScalar(.16+k*.75);p.m.material.opacity=.3*sin(PI*k)}
    for(const q of s.mists)q.m.position.x=q.x+1.2*sin(t*.05+q.x);
  }
  floor(s,x,z){const d=this.deck(s,x,z);return d>0?d-.008:.052+s.y(x,z)}
  deck(s,x,z){for(const q of s.decks){const dx=q.b[0]-q.a[0],dz=q.b[1]-q.a[1],l=dx*dx+dz*dz,u=((x-q.a[0])*dx+(z-q.a[1])*dz)/l;if(u>-.03&&u<1.03&&abs((x-q.a[0])*dz-(z-q.a[1])*dx)/sqrt(l)<q.w)return q.y(clamp(u))}return 0}
  weather(season){
    this.season=season;this.daylight=null;
    const light=SEASONS[season],u=this.shared;
    this.mistColor=new this.T.Color(light.haze);
    u.uBeam.value.set(...light.sun);u.uAmbient.value.set(...light.ambient);
    u.uWater.value.set(...light.water);u.uRain.value=light.rain;u.uSnow.value=light.snow;
    u.uZenith.value.set(...paint(light.sky[0]));
    u.uCloud.value.set(...paint(light.sky[1]));
    u.uSilk.value.set(...paint(light.sky[2]));
  }
  // Colours that follow the campaign: the owner's flags and the season's leaves.
  dress(game){
    if(!game)return;const T=this.T,season=game.s.turn%4;
    if(this.season!==season)this.weather(season);
    const light=SEASONS[season];
    for(const s of this.sites){if(!s.ready)continue;const f=game.F[this.map.own(s.id)],mine=f.id===game.s.player,key=f.id+season+mine;if(s.dressed===key)continue;s.dressed=key;
      const c=A.canvas(128,96),g=c.getContext('2d');g.fillStyle=W.sealInk(f);g.fillRect(0,0,128,96);g.clearRect(112,0,16,14);g.clearRect(112,38,16,14);g.clearRect(112,80,16,16);g.strokeStyle='#f6e7c0';g.lineWidth=5;g.strokeRect(7,7,98,82);W.factionPin(g,56,48,25,{...f,color:'#f6e7c0'},false);
      const tear=rand(492);
      for(let j=0;j<175;j++){
        const y=tear()*96;g.clearRect(128-tear()**3*12,y,12,tear()*2);
        if(j<45)g.clearRect(tear()*128,96-tear()*6,tear()*2,6);
      }
      s.banner.uniforms.map.value?.dispose();s.banner.uniforms.map.value=new T.CanvasTexture(c);
      const tone=new T.Color(),sprout=new T.Color('#acc75a'),brush=new T.Color(light.grass);
      const gold=['#e2a333','#b45323','#d47722','#ffbf4b','#a53e1e'];
      for(const {kind,list,leaf} of s.leaves){
        const set=s.look.trees[kind]||s.look.trees.leaf;
        list.forEach((t,i)=>{
          tone.set(set[floor(t.c*set.length)]);
          const plum=kind==='plum',pine=kind==='pine',willow=kind==='willow';
          if(season===0){
            if(plum||kind==='leaf'&&t.c>.76)tone.set(t.c>.57?'#ffe2d5':'#fdabb1');
            else if(!pine)tone.lerp(sprout,willow?.62:.32);
          }else if(season===1){
            if(!pine)tone.set(['#286841','#337437','#518739','#216352','#448051'][floor(t.c*5)]);
          }else if(season===2){
            if(!pine&&kind!=='bamboo')tone.set(willow?'#ecae39':gold[floor(t.c*5)]);
            else tone.lerp(brush,pine?.12:.5);
          }else tone.lerp(brush,pine?.21:.84);
          tone.multiplyScalar((season===0&&plum?1.24:1.13)*t.light);
          leaf.setColorAt(i,tone)
        });
        leaf.instanceColor.needsUpdate=true;
      }
      s.paletteRevision=(s.paletteRevision||0)+1;
      const grass=s.grass.instanceColor;
      for(let i=0;i<grass.count;i++){
        tone.fromArray(s.blades,i*3).lerp(brush,.52+.24*(i%7)/6);
        s.grass.setColorAt(i,tone);
      }
      grass.needsUpdate=true;
      s.earth.uniforms.uSeason.value.set(...light.field);
      s.drift.material.uniforms.bloom.value=season===0?1:0;
      s.army=s.guards.length-(mine?0:s.guards.filter(q=>q.camp).length);
    }
  }
  // Painted distance, only ever seen once the camera drops to the horizon. A
  // third of the circle is painted and repeated, so the ridges stay fine.
  horizon(s){
    // Keep the ink hills and cloud silhouettes on one reusable sheet.
    // White and umber brush strokes are resolved against the current sky.
    const T=this.T,L=s.look,X=2048,Y=640,foot=Y-70,c=A.canvas(X,Y),g=c.getContext('2d'),n=noise(31);
    g.fillStyle='#808080';g.fillRect(0,0,X,Y);
    for(let i=0;i<54;i++){const x=(n(i*3.1,2,1)*.9+.5)*X,y=96+(n(i*1.7,8,1)*.6+.5)*(foot-246),w=90+260*abs(n(i*2.3,4,1));for(const d of [-X,0,X]){const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(255,252,240,.34)');q.addColorStop(.6,'rgba(255,252,240,.14)');q.addColorStop(1,'rgba(255,252,240,0)');g.save();g.translate(x+d,y);g.scale(w,w*(.1+.22*abs(n(i*1.3,6,1))));g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()}}
    const base=paint(L.hills).map(v=>v*.68),haze=paint('#808080'),ring=(x,k,o)=>{const u=x/X*2*PI;return n(cos(u)*k+o,sin(u)*k+o,5)};
    for(let layer=0;layer<4;layer++){const t=layer/3,col=base.map((v,i)=>round(255*mix(haze[i],v,.22+.4*t))),tall=(s.id==='xiangyang'?[196,168,112,56]:[74,58,38,20])[layer],y=x=>foot-tall*(.12+1.5*max(0,ring(x,1.6+layer*1.1,layer*9+4)+.3)+.34*abs(ring(x,7+layer*3,layer)));
      g.beginPath();g.moveTo(0,foot+4);for(let x=0;x<=X;x+=2)g.lineTo(x,y(x));g.lineTo(X,foot+4);g.closePath();const q=g.createLinearGradient(0,foot-tall,0,foot);q.addColorStop(0,'rgb('+col+')');q.addColorStop(1,'#808080');g.fillStyle=q;g.fill();
      g.beginPath();for(let x=0;x<=X;x+=2)g.lineTo(x,y(x));g.strokeStyle='rgba(52,66,66,'+(.07+.13*t)+')';g.lineWidth=1;g.stroke();
      g.strokeStyle='rgba(52,66,66,'+(.03+.07*t)+')';for(let x=6;x<X;x+=5+abs(n(x,layer,1))*9){const top=y(x),d=tall*.34*abs(n(x*.7,5,1));g.beginPath();g.moveTo(x,top+2);g.quadraticCurveTo(x+3,top+d*.6,x+(n(x,9,1))*9,top+d);g.stroke()}}
    g.fillStyle='#808080';g.fillRect(0,foot-1,X,Y-foot+1);
    const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;
    const q=1500*2*PI/3/X;
    const sky=new T.ShaderMaterial({uniforms:{...this.shared,map:{value:map}},
      side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
      vertexShader:`varying vec2 vUV;void main(){
        vUV=uv;vec3 p=position;p.y+=max(0.,p.y-330.)*1.49;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader:`varying vec2 vUV;uniform sampler2D map,uPaper;uniform float uRain;
        uniform vec3 uZenith,uCloud,uSilk,uHaze;
        void main(){
          float v=clamp((vUV.y-.1094)*1.123,0.,1.);
          vec2 uv=vec2(vUV.x*3.,vUV.y);
          // Wind shifts only the cloud layer. Peaks stay on the same bearing.
          float mist=texture2D(uPaper,uv*vec2(2.4,4.7)).r-.5;
          uv.x+=smoothstep(.37,.59,v)*(.28*uRain+.04*mist);
          vec3 wash=texture2D(map,uv).rgb-.502;
          vec3 tint=mix(uSilk,uCloud,smoothstep(.025,.51,v));
          tint=mix(tint,uZenith,smoothstep(.42,1.,v));
          float hills=clamp(-wash.g*8.,0.,1.);
          tint=mix(tint,uHaze,hills*.67)+wash*(1.24-.84*max(0.,wash.g));
          tint+=mist*.092;
          tint=mix(uHaze,tint,smoothstep(.05,.17,vUV.y));
          gl_FragColor=vec4(mix(tint,uZenith,smoothstep(.91,1.,v)),1.);
        }`});
    const m=new T.Mesh(new T.CylinderGeometry(1500,1500,Y*q,60,1,true,1,6),sky);
    m.geometry.translate(0,Y*q/2-(Y-foot)*q,0);
    m.renderOrder=-20;m.frustumCulled=false;m.visible=false;this.map.scene.add(m);
    const cap=new T.Mesh(new T.ConeGeometry(1502,900,60,1,true),new T.ShaderMaterial({
      uniforms:{uZenith:this.shared.uZenith},side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
      vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform vec3 uZenith;void main(){gl_FragColor=vec4(uZenith,1.);}'
    }));
    cap.position.y=foot*q+(foot*q-330)*1.49+448;cap.renderOrder=-21;cap.frustumCulled=false;m.add(cap);
    const e=A.canvas(512,256),b=e.getContext('2d'),r=b.createRadialGradient(150,120,0,150,120,117);
    r.addColorStop(0,'rgba(255,236,185,.17)');r.addColorStop(1,'rgba(255,238,208,0)');b.fillStyle=r;b.fillRect(0,0,300,256);
    b.strokeStyle='#3b4547';b.lineCap='round';for(const [x,y,q] of [[330,92,9],[356,80,7],[372,98,8],[398,88,6],[412,108,7],[344,120,6],[438,96,5]]){b.lineWidth=q*.28;b.beginPath();b.moveTo(x-q,y-q*.3);b.quadraticCurveTo(x-q*.4,y-q*.55,x,y);b.quadraticCurveTo(x+q*.4,y-q*.55,x+q,y-q*.3);b.stroke()}
    const sun=new T.Mesh(new T.PlaneGeometry(620,310),new T.MeshBasicMaterial({map:new T.CanvasTexture(e),transparent:false,alphaTest:0,depthWrite:false,depthTest:false,fog:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor}));sun.position.set(s.id==='luoyang'?-40:-330,s.id==='luoyang'?560:470,-1380);sun.lookAt(0,0,0);sun.renderOrder=-19;sun.frustumCulled=false;m.add(sun);return m;
  }
  // Highest thing under this spot, for the camera to clear.
  roof(x,z){const s=this.who;if(!s)return 0;const a=x-s.p.x+47.5,b=z-s.p.y+47.5,i=floor(a),j=floor(b),f=a-i,g=b-j,at=(i,j)=>i<0||j<0||i>95||j>95?0:s.grid[j*96+i];return max(s.rise(x-s.p.x,z-s.p.y),mix(mix(at(i,j),at(i+1,j),f),mix(at(i,j+1),at(i+1,j+1),f),g))}
  update(view,t,w,h,dpr){
    for(const site of this.sites)if(site.company)site.company.visible=false;
    const s=this.who,low=this.low=view.low;this.high=view.d;const u=this.shared;u.uTime.value=t;u.uRes.value.set(w*dpr,h*dpr);
    if(this.daylight!==s){
      this.daylight=s;
      const light=SEASONS[this.season],river=s?.id==='xiangyang';
      const local=s?(this.season===3?.24:this.season===0?.79:.54):0;
      for(const [i,tone] of [u.uZenith,u.uCloud,u.uSilk].entries()){
        const a=paint(light.sky[i]),b=s?paint(s.look.sky[i]):a;
        tone.value.set(...a.map((c,j)=>mix(c,b[j],local)));
      }
      const grade=(colors,mults)=>colors.map((c,j)=>c*mix(1,mults[j],local));
      u.uBeam.value.set(...grade(light.sun,river?[.86,1.07,1.16]:[1.04,1.01,.94]));
      u.uAmbient.value.set(...grade(light.ambient,river?[.84,1.03,1.08]:[1.02,.98,.93]));
    }
    u.uW.value=dpr*mix(.36,.7,ease(1-view.d/190));
    for(const q of this.sites){if(!q.ready)continue;const size=q.size*view.px;q.group.visible=q===s||!s||view.d>150;const far=q===s?1-view.near*ease((430-view.d)/240):1;q.town.scale.set(1+.34*far,1+.6*far,1+.34*far);q.earth.uniforms.uHigh.value=q===s?1-view.near*ease((230-view.d)/170):1;for(const l of q.lines)l.visible=size>34;const fine=size>70,lively=view.d<110&&q===s;for(const m of [q.folk,q.troop,q.near.mesh,q.near.ink,q.spots,q.riders?.mesh,q.riders?.ink,q.carts?.mesh,q.carts?.ink])if(m)m.visible=lively;q.grass.visible=view.d<52&&q===s;q.drift.visible=q===s&&view.d<26&&(this.season===0||this.season===2);q.grass.scale.y=max(.01,ease((52-view.d)/20));for(const l of q.leaves)l.leaf.visible=l.wood.visible=view.px>2.4;for(const p of q.puffs)p.m.visible=view.d<120&&q===s;for(const m of q.mists){m.m.visible=view.d<240&&q===s;m.m.material.opacity=.34*ease((240-view.d)/120)*(1-.45*low)}q.poles.visible=fine;const dense=view.d<78&&q===s;if(!dense)for(const m of q.fine)m.visible=false;else{const e=this.map.cam.position,X=e.x-q.p.x,Z=e.z-q.p.y;for(const m of q.fine){const b=m.geometry.boundingSphere,f=max(0,hypot(b.center.x-X,b.center.z-Z)-b.radius);m.visible=low<.5||f<(m.ink?5:17)}}if(!lively)for(const m of q.inner)m.visible=false}
    for(const q of this.sites)if(q.ready){const on=q===s&&view.pitch<.95;if(on&&!q.dome)q.dome=this.horizon(q);if(q.dome){q.dome.visible=on;q.dome.position.copy(this.map.cam.position)}}
    const k=view.near*ease((260-view.d)/150);if(s){u.uHaze.value.set(s.look.haze).lerp(this.mistColor,this.season===3?.73:.39);u.uFar.value.set(mix(4000,view.d*1.7+26,k),mix(9000,view.d*5+150,k))}else u.uFar.value.set(1e5,2e5);
    this.wild=k;this.map.scene.fog.color.copy(u.uHaze.value);this.map.scene.fog.near=u.uFar.value.x;this.map.scene.fog.far=u.uFar.value.y;
    if(s&&view.d<120)this.crowd(s,t);
  }
  dispose(){this.gone=true;
    for(const s of this.sites){
      s.drift?.geometry.dispose();s.drift?.material.dispose();
      s.dome?.material.uniforms.map.value.dispose();
    }
    for(const m of Object.values(this.models)){m.dispose?.();m.wood?.dispose();m.leaf?.dispose()}this.shared.uPaper.value.dispose()}
}
// The plan of one city as plain data, for tests and for the art side.
// Retain the immediate layout API for tools, and allow the interactive
// viewer to yield between districts during its first build.
function* layout(s){
  yield* (s.id==='luoyang'?luoyang(s):xiangyang(s));
  yield;
  openShops(s);scaffold(s);streetCraft(s);s.clear();
}
W.layCity=(id,p,map)=>{const s=new Site(id,p,map);for(const _ of layout(s)){}return s};
W.Cities3D=Cities;W.solidCity=id=>!!LOOKS[id];W.cityLooks=LOOKS;
})(window.WARFARE);
