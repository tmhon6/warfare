// The land outside the walls. Painted trees and mountains from the game's own art
// sheets, crops that follow the seasons, farms with people at work, and the
// suburbs every walled city had. city3d.js decides where; this file knows how.
(function(W){
'use strict';
const {min,max,abs,sin,cos,PI,hypot,round,floor,sqrt}=Math,A=W.kitArt,{rand}=A;
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>max(0,min(1,x));

/* ---- one sheet of trees and mountains, cut from dist/art ---- */
const COLS=4,ROWS=3,CELL=512;
// sheet, crop, how wide one plant stands for each unit of its size, how grey the brush is
const CUTS={
  leaf:{cell:0,from:['biomes',1178,346,350,292],w:1.34,grey:.36,mask:[[1266,452],[1256,404],[1290,366],[1350,350],[1424,362],[1484,392],[1530,446],[1530,566],[1486,578],[1500,624],[1420,638],[1300,638],[1244,620],[1262,580],[1214,556],[1176,514],[1206,466]]},
  grove:{cell:1,from:['landmarks',432,418,394,350],w:2.7,grey:.16},
  pine:{cell:2,from:['biomes',1250,690,280,278],w:1.3,grey:.34,mask:[[1250,774],[1300,735],[1338,694],[1440,692],[1526,732],[1526,792],[1484,806],[1478,834],[1528,836],[1530,885],[1500,966],[1262,966],[1296,908],[1372,868],[1414,850],[1404,802],[1330,810],[1260,802]]},
  pines:{cell:3,from:['landmarks',0,419,414,354],w:2.7,grey:.12},
  firs:{cell:4,from:['biomes',4,344,495,306],w:3,grey:.5},
  plum:{cell:5,from:['biomes',514,360,500,290],w:2.2,grey:.3},
  bamboo:{cell:6,from:['biomes',1034,344,178,300],w:.98,grey:.4},
  willow:{cell:7,w:1.5,grey:0},
  poplar:{cell:8,from:['biomes',836,668,124,214],w:.66,grey:.4},
  karst:{cell:9,from:['biomes',516,2,502,320],w:1,grey:.5},
  crags:{cell:10,from:['biomes',2,20,500,304],w:1,grey:.32},
  ridge:{cell:11,from:['biomes',1036,756,226,178],w:1,grey:.45}
};
for(const q of Object.values(CUTS))q.tall=q.from?q.from[4]/q.from[3]:1.12;
let sheet;
W.groveArt=()=>!!(W.biomes?.naturalWidth&&W.landmarks?.naturalWidth);
W.groveSheet=function(){
  if(sheet)return sheet;if(!W.groveArt())return null;
  const c=A.canvas(COLS*CELL,ROWS*CELL),g=c.getContext('2d');g.imageSmoothingQuality='high';
  for(const q of Object.values(CUTS)){
    const x=q.cell%COLS*CELL,y=floor(q.cell/COLS)*CELL,pad=6;
    g.save();g.beginPath();g.rect(x,y,CELL,CELL);g.clip();
    if(q.from){const [s,a,b,w,h]=q.from;if(q.mask){g.beginPath();for(const [u,v] of q.mask)g.lineTo(x+pad+(u-a)/w*(CELL-2*pad),y+pad+(v-b)/h*(CELL-2*pad));g.clip()}g.drawImage(W[s],a,b,w,h,x+pad,y+pad,CELL-2*pad,CELL-2*pad)}
    else{g.translate(x,y);weeping(g)}
    g.restore();
    // Mountains fade into mist at the sides and the foot.
    if(q.cell>8){g.save();g.beginPath();g.rect(x,y,CELL,CELL);g.clip();g.globalCompositeOperation='destination-out';for(const [a,b,c,d] of [[x,0,x+CELL*.2,0],[x+CELL,0,x+CELL*.8,0],[0,y+CELL,0,y+CELL*.72]]){const h=g.createLinearGradient(a,b,c,d);h.addColorStop(0,'#000');h.addColorStop(.3,'rgba(0,0,0,.8)');h.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=h;g.fillRect(x,y,CELL,CELL)}g.restore()}
  }
  // The brush of a neighbour must not show at the edge of a crop.
  const wipe=(name,x,y,w,h)=>{const q=CUTS[name];g.clearRect(q.cell%COLS*CELL+x*CELL,floor(q.cell/COLS)*CELL+y*CELL,w*CELL,h*CELL)};
  wipe('bamboo',.9,0,.1,.5);wipe('bamboo',.86,.28,.14,.4);wipe('poplar',0,0,.05,.6);
  sheet=c;return c;
};
// A willow by the water, strand by strand.
function weeping(g){
  const r=rand(77),n=CELL;g.lineCap='round';
  const bough=(x,y,a,l,w)=>{const u=x+cos(a)*l,v=y+sin(a)*l;g.strokeStyle='#5b4636';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+cos(a-.2)*l*.5,y+sin(a-.2)*l*.5,u,v);g.stroke();g.strokeStyle='rgba(214,184,140,.4)';g.lineWidth=w*.3;g.beginPath();g.moveTo(x-w*.2,y);g.lineTo(u-w*.2,v);g.stroke();return [u,v]};
  const tips=[];g.save();
  const [a,b]=bough(n*.5,n*.96,-PI/2-.06,n*.34,26);for(const [q,l] of [[-2.5,.2],[-2.05,.27],[-1.55,.3],[-1.05,.27],[-.62,.21]]){const [x,y]=bough(a,b,q,n*l,13);tips.push([x,y]);for(const d of [-.5,.45]){tips.push(bough(x,y,q+d,n*.11,6))}}
  for(let pass=0;pass<3;pass++)for(let i=0;i<190;i++){
    const u=(r()+r())/2*2-1,x=n*(.5+.43*u),top=n*(.13+.24*u*u+.13*r()*(pass?1:.7)),len=n*(.2+.36*r())*(1-.25*abs(u)),sway=(r()-.5)*26+u*16,c=[[54,76,52],[92,118,70],[142,160,102]][pass];
    g.strokeStyle='rgba('+c.map(v=>v+round((r()-.5)*26))+','+(.5+.4*r())+')';g.lineWidth=1.3+r()*2;g.beginPath();g.moveTo(x,top);g.bezierCurveTo(x+u*20,top+len*.3,x+sway,top+len*.6,x+sway*.8,min(n*.93,top+len));g.stroke();
    for(let j=2;j<9;j+=1.4){const t=j/9,X=x+sway*.8*t+u*10*(1-t),Y=min(n*.92,top+len*t);g.fillStyle=g.strokeStyle;g.beginPath();g.ellipse(X,Y,1.5+r()*1.4,4.6+r()*4,(r()-.5)*.6,0,7);g.fill()}
  }
  g.restore();
}
const V=`attribute vec4 at,cell;attribute vec4 size;attribute vec3 tone;uniform float uTime;varying vec2 vUv;varying vec3 vP,vC;varying float vG,vH,vUp;
void main(){vec4 p=modelMatrix*vec4(at.xyz,1.);vec4 e=viewMatrix*p;float up=abs(viewMatrix[1][2]);vUp=up;vec2 u=uv;
 e.x+=(u.x-.5)*size.x*sign(at.w)+size.w*size.y*u.y+sin(uTime*1.1+p.x*1.3+p.z)*.012*u.y*min(1.,size.y);
 e.y+=(u.y-.03-.41*up)*size.y;e.z+=.32*size.y*up;vUv=cell.xy+u*cell.zw;vG=size.z;vC=tone;vH=u.y;vP=p.xyz+vec3(0.,size.y*u.y,0.);gl_Position=projectionMatrix*e;}`;
const F=haze=>`uniform sampler2D map,uGrain;uniform float uSnow,uPeak;uniform vec3 uLight;varying vec2 vUv;varying vec3 vP,vC;varying float vG,vH,vUp;${haze}
void main(){vec4 t=texture2D(map,vUv);
#ifdef FAR
 float veil=t.a*uPeak*(1.-smoothstep(.62,.9,vUp));if(veil<.01)discard;
#else
 float veil=1.;if(t.a<.42)discard;
#endif
float near=distance(vP,uEye);if(near<.5&&texture2D(uGrain,gl_FragCoord.xy/61.).r>near*2.)discard;
 vec3 c=mix(t.rgb,vec3(dot(t.rgb,vec3(.3,.55,.15))),vG)*vC*mix(vec3(1.),uLight,.5);c*=mix(.82,1.,smoothstep(0.,.3,vH));
 c*=.95+.055*texture2D(uGrain,vUv*9.).g+.055*texture2D(uGrain,vUv*2.3).r;
 c=mix(c,vec3(.95,.97,.98)*(.72+.35*dot(t.rgb,vec3(.34))),uSnow*smoothstep(.35,.8,dot(t.rgb,vec3(.4))+.35*vH));gl_FragColor=vec4(haze(c,vP),veil);}`;
// Every tree and far mountain of a city in one call. They turn to face you, and lie
// back as the view rises, so a grove is the same brush drawing from any height.
W.groveMesh=function(T,list,shared,look,haze,tex,far=false){
  const n=list.length,g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);g.instanceCount=n;
  const at=new Float32Array(4*n),cell=new Float32Array(4*n),size=new Float32Array(4*n),tone=new Float32Array(3*n).fill(1);
  list.forEach((t,i)=>{const c=CUTS[t.kind]||CUTS.leaf,w=t.w||c.w*t.s*(t.spread||1),tall=t.w?t.w*c.tall*(t.h||1):c.w*t.s*c.tall*(t.height||1),e=1/CELL;at.set([t.x,t.y,t.z,(t.c>.5?-1:1)*(c.cell>8?2:1)],4*i);cell.set([(c.cell%COLS)/COLS+e/COLS,1-(floor(c.cell/COLS)+1)/ROWS+e/ROWS,(1-2*e)/COLS,(1-2*e)/ROWS],4*i);size.set([w,tall,c.grey,c.cell>8?0:(t.lean||0)*.6],4*i)});
  for(const [k,a,s] of [['at',at,4],['cell',cell,4],['size',size,4],['tone',tone,3]])g.setAttribute(k,new T.InstancedBufferAttribute(a,s));
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...shared,map:{value:tex},uLight:{value:new T.Vector3(...look.light)}},vertexShader:V,fragmentShader:F(haze),side:T.DoubleSide,transparent:far,depthWrite:!far,defines:far?{FAR:1}:{}}));m.frustumCulled=false;return m;
};
W.groveCuts=CUTS;

/* ---- crops ---- */
// Three crops, four seasons: each strip of a row is a small painting of stalks.
const STAGE={grain:[.075,.13,.14,.03],rice:[.045,.1,.11,.022],greens:[.045,.055,.05,.02]};
function cropArt(kind){
  const w=512,h=128,c=A.canvas(w,4*h),g=c.getContext('2d'),r=rand(kind.length*53+9);g.lineCap='round';
  for(let s=0;s<4;s++){g.save();g.beginPath();g.rect(0,s*h,w,h);g.clip();g.translate(0,s*h);
    const wrap=(x,fn)=>{for(const d of [-w,0,w]){g.save();g.translate(x+d,h);fn();g.restore()}};
    if(kind==='greens'){if(s<3)for(let i=0;i<9;i++)wrap(i*w/9+28,()=>{for(let j=0;j<11;j++){const a=-PI*(.08+.84*j/10),l=40+r()*26;g.fillStyle=['#5f8a4c','#86ab5e','#456f45'][j%3];g.beginPath();g.ellipse(cos(a)*l*.5,sin(a)*l*.6-8,l*.52,13,a,0,7);g.fill();g.strokeStyle='#b6cf8a';g.lineWidth=1.6;g.beginPath();g.moveTo(0,-6);g.lineTo(cos(a)*l*.9,sin(a)*l*1.1-8);g.stroke()}});else for(let i=0;i<50;i++)wrap(r()*w,()=>{g.strokeStyle='#8a7350';g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo((r()-.5)*16,-16-r()*24);g.stroke()})}
    else{const gold=s===2,bare=s===3,n=bare?110:230;for(let i=0;i<n;i++)wrap(r()*w,()=>{const l=bare?28+r()*32:h*(.5+.46*r()),b=(r()-.5)*(gold?44:38),col=bare?['#b79a62','#8f7546']:gold?['#d9ae4e','#b98a36','#ecc970']:kind==='rice'?['#8fb25a','#6b9450','#b4c972']:['#9fb35c','#7c9a4e','#bdc67c'];
      g.strokeStyle=col[floor(r()*col.length)];const q=1.7+r()*1.6;g.fillStyle=g.strokeStyle;g.beginPath();g.moveTo(-q,0);g.quadraticCurveTo(b*.2-q,-l*.6,b,-l);g.quadraticCurveTo(b*.2+q,-l*.6,q,0);g.fill();
      if(gold){g.fillStyle=col[i%3];g.beginPath();g.ellipse(b+(b>0?4:-4),-l+8,4,13,b>0?.5:-.5,0,7);g.fill()}})}
    g.restore()}
  return c;
}
W.cropField=function(city,s,list,kind){
  const T=city.T,b={pos:[],nor:[],uv:[],col:[],shade:[],idx:[]};
  for(const e of [-1,1]){const n=b.pos.length/3;for(const [u,v] of [[-.5,0],[.5,0],[.5,1],[-.5,1]]){b.pos.push(u,v,e*(.1-.5*v));b.nor.push(0,1,0);b.uv.push((u+.5),v);b.col.push(1,1,1);b.shade.push(.66+.34*v)}b.idx.push(n,n+1,n+2,n,n+2,n+3)}
  const g=new T.BufferGeometry(),f=(k,a,q)=>g.setAttribute(k,new T.Float32BufferAttribute(a,q));f('position',b.pos,3);f('normal',b.nor,3);f('uv',b.uv,2);f('color',b.col,3);f('shade',b.shade,1);g.setIndex(b.idx);
  const tex=city.models['crop'+kind]??=(()=>{const t=new T.CanvasTexture(cropArt(kind));t.wrapS=T.RepeatWrapping;return t})();
  const m=new T.InstancedMesh(g,city.wash(tex,{look:s.look,cut:.35,sway:.1,both:true}),list.length),o=new T.Object3D(),col=new T.Color();
  list.forEach((p,i)=>{o.position.set(p.x,s.landHeight(p.x,p.z)-.004,p.z);o.rotation.set(0,p.t,0);o.scale.set(p.l,1,p.k);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,col.setScalar(.92+.2*p.c))});m.frustumCulled=false;
  // Spring shoots, summer green, autumn gold, winter stubble.
  m.season=q=>{const u=g.attributes.uv,y=g.attributes.position,t=STAGE[kind][q];for(let i=0;i<8;i++){const v=i%4>1?1:0;u.setY(i,1-(q+1)/4+(v*.98+.01)/4);y.setY(i,v*t);y.setZ(i,(i<4?-1:1)*(.1-.5*v)*t*2.2)}u.needsUpdate=y.needsUpdate=true};
  return m;
};

/* ---- farms ---- */
// One field: painted furrows below, rows of plants on top, people between them.
function plot(s,x,z,w,d,turn,kind,{gap=.155,people=0,bare=false}={}){
  const c=cos(turn),n=sin(turn),at=(u,v)=>[x+u*c+v*n,z+v*c-u*n],q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>at(a*w/2,b*d/2));
  s.plots.push({poly:q,x,z,w,d,turn,kind,bare});s.hold(x,z,max(w,d)*.9,max(w,d)*.9);
  if(!bare){const rows=floor((d-.2)/gap),parts=max(1,round(w/.7));for(let i=0;i<rows;i++)for(let j=0;j<parts;j++){if(s.r()<.035)continue;const [X,Z]=at(-w/2+.12+(w-.24)*(j+.5)/parts,-d/2+.16+i*gap);(s.crops[kind]??=[]).push({x:X,z:Z,t:turn,l:(w-.24)/parts*1.02,k:1,c:s.r()})}}
  for(let i=0;i<people;i++){const row=floor(s.r()*((d-.3)/gap))+.5,[X,Z]=at((s.r()-.5)*w*.8,-d/2+.16+row*gap),plant=kind==='rice'&&s.r()>.35;s.wait(X,Z,turn+(s.r()>.5?PI/2:-PI/2)+(s.r()-.5)*.4,{role:'farmer',work:plant?2:1})}
  return at;
}
// Step back from a river until the whole yard is dry.
function dry(s,x,z,r){for(let n=0;n<14;n++){if(!s.wet(x,z,.3)&&[0,1,2,3,4,5,6,7].every(i=>!s.wet(x+r*cos(i*PI/4),z+r*sin(i*PI/4),.3)))return [x,z];z-=.6*Math.sign(z);}return null}
// A family's holding: house, shed, yard wall, hay, a threshing floor and fields around it.
function farm(s,x,z,turn,{wet=false,fields,tiled=false,plough=true}={}){
  const spot=dry(s,x,z,2.4);if(!spot)return;[x,z]=spot;
  const k=s.kit,L=s.look,r=s.r,main=wet?'rice':'grain',roof={roof:tiled?L.roofs[1]:L.thatch,mat:tiled?'tile':'thatch'};
  s.hold(x,z,3.4,3.4);
  k.put(x,0,z,turn,()=>{
    k.house(0,-.62,1.7,.66,0,{...roof,h:.32});k.house(-1.12,.1,.9,.52,PI/2,{...roof,h:.27});
    // An open shed for the ox, with straw and a cart wheel against the post.
    k.put(1.14,0,.02,0,()=>{for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.36,0,b*.24,.022,.018,.3,5,{col:'#6b5138',cap:false});k.cover(0,.3,0,.98,.74,.2,{kind:'gable',mat:'thatch',col:L.thatch,fine:2,lift:0});k.cast(0,0,.9,.7,.4);k.close(()=>k.put(0,0,-.05,PI/2,()=>k.light(()=>W.figures.stand(k,true))))});
    for(const [a,b,c,d] of [[-1.5,-1.05,1.56,-1.05],[-1.5,-1.05,-1.5,1],[1.56,-1.05,1.56,1],[-1.5,1,-.35,1],[.35,1,1.56,1]])k.bar([[a,0,b],[c,0,d]],.055,.14,{col:'#cdb58a'});
    for(const [a,b,q] of [[.8,.72,1],[1.16,.66,.78]]){k.cyl(a,0,b,.15*q,.19*q,.16*q,10,{mat:'thatch',col:'#e0c27a',cap:false});k.cyl(a,.16*q,b,.2*q,.02,.22*q,10,{mat:'thatch',col:'#d3b168',cap:false});k.cast(a,b,.34*q,.34*q,.34*q)}
    k.close(()=>k.light(()=>{jar(k,-.5,-.18,1.1);jar(k,-.62,-.1,.8);k.box(.52,0,-.2,.3,.012,.24,{col:'#d9b86a'});for(let i=0;i<6;i++)k.box(-.98,.03*floor(i/2),.72+(i%2)*.05,.24,.028,.045,{col:i%2?'#8b6544':'#75543a'});
      // A mortar for hulling grain, and a rake left against the wall.
      k.cyl(.12,0,.3,.05,.065,.07,8,{col:'#b0a58f'});k.cyl(.12,.05,.3,.012,.01,.16,5,{col:'#6b5138'});k.bar([[-1.42,.02,.5],[-1.47,.3,.5]],.012,.012,{col:'#7b5f40'})}));
    const p=k.to([-1.9,0,-1.2]),q=k.to([2,0,-.9]);s.tree(wet?'bamboo':'poplar',p[0],p[2],.8);s.tree(s.id==='luoyang'?'plum':'leaf',q[0],q[2],.55);if(wet)s.tree('bamboo',p[0]+.5,p[2]+.3,.7);
    const y=k.to([.2,0,.45]),w=k.to([-.3,0,.1]);s.wait(y[0],y[2],turn+.6,{role:'farmer',farmwife:true});s.chat(w[0],w[2],2,.14);
  });
  s.pools.push([x,z,1.5,1.05,'#e9d6a4',.75]);if(r()<.8)s.smokes.push([x+.4*cos(turn),.66,z-.62]);
  const list=fields||[[-1.9,2.5,3.2,2.3,main,2],[1.75,2.5,3.5,2.3,main,2],[-1.9,5.05,3.2,2.2,main,1],[1.75,5.05,3.5,2.2,'bare',0],[-3.1,-.1,1.5,2,'greens',1]];
  for(const [a,b,w,d,kind,n] of list){const X=x+a*cos(turn)+b*sin(turn),Z=z+b*cos(turn)-a*sin(turn),bare=kind==='bare';
    if([[-1,-1],[1,-1],[1,1],[-1,1],[0,0]].some(([u,v])=>{const p=X+u*w/2*cos(turn)+v*d/2*sin(turn),q=Z+v*d/2*cos(turn)-u*w/2*sin(turn);return s.wet(p,q,.25)||s.rise(p,q)>.16||[...s.roads,...s.streets].some(t=>s.track(p,q,t)<.15)}))continue;
    const at=plot(s,X,Z,w,d,turn,bare?main:kind,{people:n,bare});
    if(bare&&plough){const e=w/2-.45,f=.16,o=(s.r()-.5)*d*.4;s.paths.push(loop([at(-e,o-f),at(e,o-f),at(e+.12,o),at(e,o+f),at(-e,o+f),at(-e-.12,o),at(-e,o-f)],{kind:'plough',v:.085,c:s.r()}))}
  }
}
function loop(line,more){const at=[0];let l=0;for(let i=1;i<line.length;i++)at.push(l+=hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));return {line,at,l,u:0,o:0,...more}}
// Ten or so houses along a lane, with a shrine to the soil god under the old tree.
function hamlet(s,x,z,n=8,turn=0){
  const spot=dry(s,x,z,1.6);if(!spot)return;[x,z]=spot;
  const L=s.look,r=s.r;let done=0;
  for(let i=0;i<60&&done<n;i++){const u=(r()-.5)*7,v=(r()-.5)*4.6,X=x+u*cos(turn)+v*sin(turn),Z=z+v*cos(turn)-u*sin(turn);if(abs(v)<.55||s.wet(X,Z,.8)||!s.free(X,Z,1.35,1)||s.rise(X,Z)>.1||[...s.roads,...s.streets].some(t=>s.track(X,Z,t)<.6))continue;
    s.hold(X,Z,1.35,1);const th=r()>.4;s.kit.house(X,Z,1+.3*r(),.58,turn+(v>0?PI:0)+(r()-.5)*.2,{roof:th?L.thatch:L.roofs[i%4],mat:th?'thatch':'tile',h:.3});if(r()>.5)s.tree('leaf',X+.75,Z+.35,.55);if(r()<.35)s.smokes.push([X,.6,Z]);done++}
  s.tree('leaf',x+.6,z-.1,1.05);s.kit.put(x+.15,0,z+.3,turn,k=>{k.box(0,0,0,.3,.07,.26,{col:L.stone});k.box(0,.07,-.02,.2,.14,.14,{mat:'bay',topMat:null,nx:1,nz:1});k.cover(0,.21,-.02,.34,.28,.09,{col:L.roofs[0],ridge:L.ridge,fine:2,lift:.02});k.cast(0,0,.3,.26,.3)});
  s.chat(x-.4,z+.35,3,.15);s.people([[x-3.6*cos(turn),z+3.6*sin(turn)],[x+3.6*cos(turn),z-3.6*sin(turn)]],5,{wide:.2,speed:.1});
}
function jar(k,x,z,s=1,col='#8a5a3c'){k.cyl(x,0,z,.035*s,.055*s,.05*s,8,{col,cap:false});k.cyl(x,.05*s,z,.055*s,.03*s,.05*s,8,{col,cap:false,low:1});k.cyl(x,.1*s,z,.036*s,.038*s,.014*s,8,{col:'#5d3b28'})}

/* ---- what stood outside Luoyang ---- */
// The Spirit Terrace, the court observatory south of the walls, where Zhang Heng
// worked: a square platform of packed earth with galleries around its foot.
function observatory(s,x,z){
  const k=s.kit,L=s.look;s.hold(x,z,6.6,6.6);
  k.put(x,0,z,0,()=>{
    k.box(0,0,0,5.4,.16,5.4,{mat:'brick',topMat:'plain',col:L.stone,top:L.stone});
    k.box(0,.16,0,4.1,.62,4.1,{mat:'earth',topMat:'plain',col:'#c9a878',top:'#dcc294',lean:.16});k.box(0,.78,0,2.9,.62,2.9,{mat:'earth',topMat:'plain',col:'#c9a878',top:'#dcc294',lean:.14});k.box(0,1.4,0,1.9,.16,1.9,{mat:'brick',topMat:'plain',col:L.stone,top:L.wallTop});
    for(const t of [0,PI/2,PI,-PI/2])k.put(0,0,0,t,()=>{k.house(t?0:-1.5,2.32,t?4:1.5,.42,0,{roof:L.roofs[0],h:.36,bays:t?7:3});if(!t)k.house(1.5,2.32,1.5,.42,0,{roof:L.roofs[0],h:.36,bays:3})});
    for(let i=0;i<19;i++)k.box(0,.16+i*.065,2.56-i*.085,1.05,.07,.1,{mat:'brick',topMat:'plain',col:L.stone,top:L.stone});
    k.put(0,1.56,0,0,()=>{for(const [a,b,c,d] of [[-.86,.86,-.86,-.86],[-.86,-.86,.86,-.86],[.86,-.86,.86,.86],[-.86,.86,-.55,.86],[.55,.86,.86,.86]]){for(const y of [.05,.11])k.bar([[a,y,b],[c,y,d]],.022,.02,{col:L.post});for(let i=0;i<=5;i++)k.box(mix(a,c,i/5),0,mix(b,d,i/5),.03,.14,.03,{col:L.post})}
      // The bronze armillary sphere.
      k.box(0,0,0,.34,.08,.34,{col:L.stone});k.light(()=>{for(let i=0;i<4;i++)k.bar([[.13*cos(i*PI/2+.8),.08,.13*sin(i*PI/2+.8)],[.05*cos(i*PI/2+.8),.2,.05*sin(i*PI/2+.8)]],.03,.03,{col:'#7d6a38'});
        const ring=(tx,tz,R,w)=>{const P=Array.from({length:21},(_,i)=>{const a=i/20*2*PI,X=R*cos(a),Y=R*sin(a);return [X*cos(tz),.5+Y*cos(tx)+X*sin(tz)*sin(tx)*.5,Y*sin(tx)+X*sin(tz)]});for(let i=1;i<21;i++)k.bar([P[i-1],P[i]],w,w,{col:i%2?'#9a8446':'#86723a'})};ring(0,0,.3,.026);ring(1.35,0,.3,.026);ring(.66,.3,.26,.02);ring(0,PI/2,.3,.022)})});
    k.cast(0,0,5.4,5.4,.5);k.cast(0,0,3.6,3.6,1.5);
  });
  s.wait(x+.5,z+3.2,.3,{role:'magistrate',c:.3});s.chat(x-1.2,z+3.3,2);
}
// The Hall of Light and its ring of water, where the emperor taught and sacrificed.
function ringHall(s,x,z){
  const k=s.kit,L=s.look,royal={roof:L.hallRoof,ridge:L.gold||L.ridge,stone:L.stone,post:L.post};s.hold(x,z,8,8);
  s.ponds.push({x,z,rx:3.85,rz:3.85,hole:3.15});for(const t of [PI/2,-PI/2,0,PI]){const a=[x+3*sin(t),z+3*cos(t)],b=[x+4.05*sin(t),z+4.05*cos(t)];s.decks.push({a,b,w:.34,y:()=>.07});k.put((a[0]+b[0])/2,0,(a[1]+b[1])/2,t,()=>k.light(()=>{k.box(0,-.02,0,.56,.08,1.1,{mat:'brick',topMat:'plain',col:L.stone,top:L.stone});for(const e of [-1,1])k.bar([[e*.26,.06,-.52],[e*.26,.06,.52]],.05,.08,{col:'#eee3c8'})}))}
  k.put(x,0,z,0,()=>{
    for(const [q,y] of [[2.3,0],[1.9,.075],[1.5,.15]])k.cyl(0,y,0,q,q-.02,.076,28,{mat:'plain',col:L.stone});
    k.put(0,.225,0,0,()=>{k.cyl(0,0,0,.95,.95,.52,20,{mat:'bay',cap:false,low:.8});for(let i=0;i<12;i++)k.cyl(1.2*sin(i*PI/6+.26),0,1.2*cos(i*PI/6+.26),.045,.04,.52,6,{col:L.post,cap:false});
      const dome=(y,R,r0,h)=>{k.light(()=>{k.piece('tile',b=>k.sheet(b,(u,v)=>{const a=u*2*PI,t=v,q=mix(R,r0,t);return [q*sin(a),y+h*(.4*t+.6*t*t),q*cos(a)]},28,5,24,3,L.hallRoof,(u,v)=>.86+.14*v));k.piece('eave',b=>k.sheet(b,(u,v)=>{const a=u*2*PI;return [R*sin(a),y-.07*(1-v),R*cos(a)]},28,1,16,1,'#ffffff'));k.piece('plain',b=>k.sheet(b,(u,v)=>{const a=-u*2*PI,q=mix(R,r0*.9,v);return [q*sin(a),y-.06,q*cos(a)]},28,1,1,1,'#7a4a30',()=>.55))})};
      dome(.52,1.56,.74,.34);k.cyl(0,.8,0,.66,.66,.3,18,{mat:'bay',cap:false});dome(1.1,1,.03,.5);k.light(()=>{k.cyl(0,1.58,0,.06,.03,.12,8,{col:L.gold});k.cyl(0,1.7,0,.05,.005,.14,8,{col:L.gold})})});
    k.cast(0,0,2.6,2.6,1.6);
  });
  for(const [a,b] of [[-5,-3.4],[-5,3.4],[5,-3.4],[5,3.4],[-3,-5],[3,-5]])s.tree('pine',x+a*.92,z+b*.92,.8);s.chat(x-5.1,z+.6,2);
}
// A riverside market: booths in two rows, sacks, and boats drawn up below.
function market(s,x,z,turn,stall,n=5){
  const k=s.kit,c=cos(turn),q=sin(turn);s.hold(x,z,abs(c)*n*1.1+abs(q)*3+.6,abs(q)*n*1.1+abs(c)*3+.6);
  for(let i=0;i<n;i++)for(const e of [-1,1]){const u=(i-(n-1)/2)*1.02,v=e*.72;stall(s,x+u*c+v*q,z+v*c-u*q,turn+(e>0?PI:0),i*2+(e>0?1:0))}
  s.people([[x-n*.5*c,z+n*.5*q],[x+n*.5*c,z-n*.5*q]],12,{wide:.3,speed:.07});s.pools.push([x,z,n*.62,1.5,'#ead7a6',.7]);
}
W.country={plot,farm,hamlet,observatory,ringHall,market,loop};
})(window.WARFARE);
