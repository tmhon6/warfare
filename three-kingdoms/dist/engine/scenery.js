/* Map miniatures. All coordinates are in campaign map units. */
(function(W){
'use strict';
const cuts=[[0,12,443,388],[456,30,377,365],[845,32,406,380],[0,414,418,355],[431,429,391,342],[837,429,409,343],[0,781,421,450],[445,827,372,365],[851,817,400,409]];
function sprite(c,id,x,y,w){
 if(!W.landmarks.naturalWidth)return;
 const r=cuts[id],h=w*r[3]/r[2];c.drawImage(W.landmarks,...r,x-w/2,y-h*.83,w,h);
}
W.sprite=sprite;
// These painted pieces belong to places. Changing rulers moves the standard, not the buildings.
const cities=[
 ['hanzhong','tianshui','luoyang','jinyang','wuwei','changan','chengdu','jiangzhou',
  'ye','chenliu','xuchang','beiping','xiangping','changsha','zitong','wan'],
 ['jianye','xiangyang','hefei','wu','chaisang','yongan','wuling','jianan','lingling','jiaozhi',
  'beihai','xiapi','shouchun','jiangling','jiangxia','kuaiji','jianning','nanhai',null,'guiyang']
];
// Each sheet is packed a little differently. Keep the full outline inside its own cell.
// Twelve landmarks unique to their locations. Hand-measured gutters keep
// tall towers and broad city walls on the same ground line.
const icons={
 luoyang:[0,18,360,314],hanzhong:[368,10,348,339],jianye:[722,10,357,333],chengdu:[1087,26,361,303],
 wuwei:[0,407,381,280],changan:[407,354,290,368],jiangxia:[714,412,367,294],xiangping:[1088,362,360,356],
 xuchang:[0,789,360,210],chenliu:[364,751,347,292],jiaozhi:[721,743,359,291],yongan:[1103,723,322,351]
};
if(W.cityIcons)W.citySheets.push(W.cityIcons);
const tileCache=new Map();
W.cityTile=function(id){
 if(tileCache.has(id))return tileCache.get(id);
 const hero=icons[id]&&W.cityIcons;
 if(hero&&!hero.complete)return null;
 const special=hero?.naturalWidth&&icons[id];
 const n=cities[0].includes(id)?0:1,i=cities[n].indexOf(id),sheet=special?hero:W.citySheets[n];
 if(i<0||!sheet.naturalWidth)return null;
 const xs=n?[0,281,557,833,1117,1402]:[0,313,626,943,1254];
 const ys=n?[0,280,556,827,1122]:[0,314,615,935,1254];
 const row=Math.floor(i/(xs.length-1)),col=i%(xs.length-1);
 const [x,y,w,h]=special||[xs[col]+2,ys[row]+1,xs[col+1]-xs[col]-4,ys[row+1]-ys[row]-4];
 const k=254/Math.max(w,h),tw=w*k,th=h*k,tx=128-tw*.5;
 const tile=document.createElement('canvas');tile.width=tile.height=256;
 const ctx=tile.getContext('2d');
 ctx.imageSmoothingQuality='high';ctx.drawImage(sheet,x,y,w,h,tx,1,tw,th);
 // Use the actual line of the walls as the foot of the miniature. The
 // sheets have varying transparent margins. Ignore isolated flecks of ink.
 const alpha=ctx.getImageData(0,0,256,256).data;
 let bottom=255;
 for(;bottom>0;bottom--){
   let pixels=0;
   for(let j=0;j<256;j++)if(alpha[(bottom*256+j)*4+3]>100)pixels++;
   if(pixels>16)break;
 }
 if(bottom>0&&bottom<255){
   ctx.clearRect(0,0,256,256);
   ctx.drawImage(sheet,x,y,w,h,tx,1+(255-bottom),tw,th);
 }
 tileCache.set(id,tile);return tile;
};

W.paintReady=()=>W.landmarks.naturalWidth+(W.biomes?.naturalWidth||0);
const scenic=(c,index,x,y,w)=>{
 if(!W.biomes?.naturalWidth)return false;
 const h=w*2/3;
 c.drawImage(W.biomes,512*(index%3)+1,[0,336,663][Math.floor(index/3)],510,[326,316,335][Math.floor(index/3)],x-w/2,y-h*.82,w,h);
 return true;
};
W.paintLand=function(c,scn,coast,sites=true){
 const ps=scn.provinces,by=Object.fromEntries(ps.map(p=>[p.id,p]));
 const roads=scn.links.map(([a,b])=>[by[a],by[b]]);
 let z=421;const dice=()=>((z=z*16807%2147483647)/2147483647);
 const clear=(x,y,r)=>ps.every(p=>Math.hypot(x-p.x,y-p.y)>r+23)&&roads.every(([a,b])=>{
  const u=b.x-a.x,v=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*u+(y-a.y)*v)/(u*u+v*v)));
  return Math.hypot(x-a.x-u*t,y-a.y-v*t)>r;
 });
 c.save();
// Blend regional washes continuously across borders. Crops, ridges and water stay
// in place when a faction changes hands. Build once for both map projections.
 const wash=(x,y,w,h,tint,alpha)=>{
   c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha=alpha*.56;
   const q=c.createRadialGradient(0,0,.15,0,0,1);
   q.addColorStop(0,tint);q.addColorStop(1,tint+'00');
   c.fillStyle=q;c.fillRect(-1,-1,2,2);c.restore();
 };
 wash(120,193,242,184,'#f2c292',.48);
 wash(637,76,327,155,'#b5ccd0',.45);
 wash(850,55,176,152,'#d6ebf0',.64);
 wash(580,321,258,179,'#e3df9d',.38);
 wash(254,358,211,156,'#8fa3ce',.48);
 wash(200,527,140,94,'#add17d',.88);
 wash(576,532,282,117,'#70c9bd',.38);
 wash(818,588,171,228,'#79cdb2',.35);
 wash(404,767,469,168,'#3e9181',.7);
 const stroke=(path,col,width)=>{c.strokeStyle=col;c.lineWidth=width;c.stroke(path);};
 // A farm occupies a clearing, not a whole tile. One cottage and a winding
 // footpath tie two or three irregular parcels to a single homestead.
 function farmstead(wet,size){
   if(scenic(c,wet?6:7,0,0,31*size))return;
   c.save();c.scale(size,size);c.rotate((dice()-.5)*.8);
   const crops=wet?['#79b2aa','#aad2bb','#8cbb82']:['#d6b66f','#dfc98a','#b6bf73'];
   const patch=(path,col,edge,width)=>{
     const r=new Path2D(path);c.fillStyle=col;c.fill(r);
     if(edge)stroke(r,edge,width);return r;
   };
   const cropset=wet?[
     'M-16 0Q-11 -8 3 -7L7 -3Q-8 -4 -13 3Z',
     'M-12 4Q-6 -2 8 -2L14 2Q-4 1 -9 8Z',
     'M-7 8Q0 3 14 3L10 8Q6 7 0 10Z'
   ]:[
     'M-15 -3L-4 -8L-2 1L-14 4Z',
     'M-3 -8L8 -6L13 -2L0 1Z',
     'M-7 4L13 0L10 7L-2 9Z'
   ];
   const n=dice()>.43?3:2;
   for(let i=0;i<n;i++){
     const path=patch(cropset[i],crops[(i+Math.floor(dice()*2))%3],wet?'#527c65':'#93835a',.5);
     c.save();c.clip(path);
     for(let j=-16;j<16;j+=3){
       const furrow=new Path2D();furrow.moveTo(j,-9);furrow.lineTo(j+(wet?6:2),10);
       stroke(furrow,wet?'#eeffff65':'#fff1b97d',.68);
     }
     c.restore();
   }
   const path=new Path2D('M-17 7 Q-6 1 0 2 T17 -3');
   stroke(path,wet?'#5c9ba4':'#e7d5ab',1.1);
   c.translate(8,-7);
   patch('M-6 0L2 -2L9 1L1 4L-5 3Z','#293f4559');
   patch('M-4 -2H4V2H-4Z','#fff4de','#4d4938',.55);
   patch('M-5 -1L-2 -5H3L6 -1Z','#495768');
   patch('M-1 2V-1H1V2Z','#4f4136');
   c.restore();
 }
 // Short tidal creeks, lakes, reed banks and little sandbars in the river lowlands.
 function lake(x,y,rx,ry,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  const path=new Path2D();
  for(let i=0;i<42;i++){
    const t=i*Math.PI/21,r=1+.16*Math.sin(5*t+x)+.08*Math.cos(9*t);
    path.lineTo(rx*r*Math.cos(t),ry*r*Math.sin(t));
  }
  path.closePath();stroke(path,'#4e7c73',2);stroke(path,'#daead1',1.1);
  c.fillStyle='#6fa4a7';c.fill(path);c.clip(path);c.rotate(-angle);
  for(let i=0;i<24;i++) {c.fillStyle='#a9ded488';c.fillRect((dice()-.5)*rx*2.2,(dice()-.5)*ry*2.6,1+dice()*9,.85);}
  c.restore();
 }
 for(const v of [[506,610,34,15,-.2],[647,570,16,35,.1],[803,580,22,13,-.3],[748,450,22,12,-.4],[701,566,9,5,0],[547,610,7,5,0]])lake(...v);
 // Leave broad areas of quiet terrain. Woods collect on ridges and in
 // the south. The dry plain and the valleys have a few cultivated clusters.
 const plots=[];
 for(let j=0;j<790;j++){
   const X=42+dice()*880,Y=54+dice()*714;
   if(!clear(X,Y,14))continue;
   const basin=X>120&&X<284&&Y>472&&Y<591;
   const wheat=X>426&&X<789&&Y>232&&Y<446;
   const delta=X>425&&X<851&&Y>465&&Y<634;
   if(!basin&&!wheat&&!delta||plots.some(([x,y])=>Math.hypot(x-X,y-Y)<(basin?48:68)))continue;
   plots.push([X,Y]);c.save();c.translate(X,Y);
   farmstead(!wheat,.67+dice()*.44);
   if(dice()>.54&&clear(X+22,Y+6,9)){c.translate(22,6);farmstead(!wheat,.42+dice()*.23);}
   c.restore();
 }
 const stands=[];
 for(let i=0;i<660;i++){
   const X=40+dice()*891,Y=42+dice()*760;
   const ridge=X<407&&Y>250&&Y<485,deep=Y>622||X>760&&Y<136;
   if(!clear(X,Y,14)||plots.some(([x,y])=>Math.hypot(x-X,y-Y)<28))continue;
   if(stands.some(([x,y])=>Math.hypot(x-X,y-Y)<(deep?26:ridge?33:56)))continue;
   if(X<350&&Y<247||Y<190&&X<756||!deep&&!ridge&&dice()<.6)continue;
   stands.push([X,Y]);
   const n=2+Math.floor(dice()*(deep?8:ridge?4:2));
   if(W.biomes?.naturalWidth){
     c.save();c.globalAlpha=.9;
     const mix=dice(),art=deep?(mix<.25?1:5):ridge?(mix<.35?8:3):(mix<.3?4:5);
     scenic(c,art,X,Y,(deep?23:ridge?18:14)+dice()*19);
     c.restore();continue;
   }
   c.save();c.globalAlpha=.77;
   for(let j=0;j<n;j++){
     const dx=dice()*26-13,dy=j*2.4-7;
     if(clear(X+dx,Y+dy,5))sprite(c,deep||dice()<.3?3:4,X+dx,Y+dy,8+dice()*(deep?12:9));
   }
   c.restore();
 }
 // Larger compositions identify the mountain gates and dry frontier.
 for(const [art,x,y,w] of [[0,103,378,112],[0,180,425,88],[3,249,419,48],[0,238,204,73],[2,221,163,100],[2,341,180,79],[2,95,247,52],[8,490,140,80],[3,548,149,53],[0,796,103,78],[3,706,159,47],[4,641,103,45],[8,384,335,43],[8,270,380,44],[4,124,542,46],[1,135,623,76],[1,356,510,56],[1,421,699,64],[1,730,718,84],[8,820,402,61],[4,675,482,42]]){
   if(ps.some(p=>Math.hypot(p.x-x,p.y-y)<w*.32+12))continue;
   scenic(c,art,x,y,w);
 }
 // Irregular wet edges leave the pale paper visible between brush marks.
 const belt=(x,y,dx,dy,n,s)=>{
   for(let i=0;i<n;i++){
     const X=x+i*dx+(dice()-.5)*14,Y=y+i*dy+(dice()-.5)*13;
     const size=s*(.64+dice()*.75);
     if(ps.some(p=>Math.hypot(p.x-X,p.y-Y)<(26+size*.26)))continue;
     c.save();c.translate(X,Y);c.scale(size,size*.85);
     for(let j=0;j<3;j++){
       const q=c.createLinearGradient(0,-.53,0,.14);
       q.addColorStop(0,j?'#334540ab':'#203e45b5');q.addColorStop(.44,'#56696076');q.addColorStop(1,'#b7bd9700');
       const crest=new Path2D();
       const h=.26+dice()*.39,a=dice()*.22-.11;
       crest.moveTo(-.6,.09);
       for(let u=-12;u<=12;u++){
         const X=u/23,crestY=.09-h*Math.max(0,1-Math.abs(X-a)*2.3)**1.6;
         crest.lineTo(X,crestY+dice()*.086);
       }
       crest.lineTo(.6,.17);crest.closePath();c.fillStyle=q;c.fill(crest);
       c.save();c.clip(crest);
       for(let n=0;n<17;n++){
         const b=dice()*.24-.12;
         c.strokeStyle=n%3?'#27393450':'#ffefd99e';c.lineWidth=.004+dice()*.015;
         c.beginPath();c.moveTo(a+b,-h);c.quadraticCurveTo(b,-h*.39,b*3,.12);c.stroke();
       }
       c.restore();c.translate(.24,.13);c.scale(.72,.72);
     }
     c.restore();
     wash(X,Y+size*.08,size*.6,size*.17,'#efe6cf',.86);
   }
 };
 belt(47,340,27,4,15,63);belt(105,433,26,9,10,42);belt(137,562,10,22,9,42);
 belt(695,735,16,-16,12,34);belt(255,153,18,8,13,39);belt(803,99,22,6,5,31);
 // A few isolated landmarks, always smaller than a garrison.
 for(const [x,y,id,w] of [[378,380,6,16],[621,206,8,17],[125,339,6,18],[418,522,8,17],[727,643,6,20],[553,728,8,16]]){
   if(clear(x,y,7))sprite(c,id,x,y,w);
 }
 // The road and gate share a threshold, with earth graded down to the local
 // landscape. No displaced drop shadow under the entire city.
 c.globalAlpha=1;c.lineCap=c.lineJoin='round';
 if(sites)for(const p of ps){
   c.save();c.translate(p.x,p.y);const size=W.cityScale(p,false);c.scale(size,size);
   const stone=p.terrain==='mountain',soil=stone?'#879294':'#ad9f76';
   wash(0,3,30,25,soil,1);
   const base=new Path2D('M-21 2L-17 -9 -6 -13 12 -10 20 -3 20 7 12 14 2 16 -11 15 -19 10Z');
   stroke(base,'#50625566',.9);c.fillStyle=soil+'9f';c.fill(base);
   for(const [a,b] of roads){
     const end=a===p?b:b===p?a:null;if(!end)continue;
     const d=Math.atan2(end.y-p.y,end.x-p.x);
     const way=new Path2D();way.moveTo(0,6);way.quadraticCurveTo(Math.cos(d)*13,Math.sin(d)*13,Math.cos(d)*26,Math.sin(d)*26);
     stroke(way,'#e9dbbcad',2.3);
   }
   // A close contact line along the foot of the rampart, behind the gate.
   const ledge=new Path2D('M-18 5Q-9 13 0 13Q11 13 18 5');
   stroke(ledge,'#5e503aca',4.3);stroke(ledge,'#baa079',2.7);

   for(const side of [-1,1])for(let j=0;j<6;j++){
     const x=side*(13+dice()*8),y=3+dice()*9;
     c.fillStyle=stone?'#514c43':'#3c4a32';c.beginPath();c.ellipse(x,y,1.6,1.1,0,0,7);c.fill();
     c.fillStyle=stone?'#b8ad91':'#859058';c.beginPath();c.ellipse(x-.34,y-.9,1.2,.8,0,0,7);c.fill();
   }
   c.restore();
 }
 c.globalCompositeOperation='destination-in';c.fillStyle='#fff';c.globalAlpha=1;c.fill(coast);
 c.restore();
};
// A landmark's footprint follows the city's role, never the army count.
W.cityScale=(p,capital)=>capital?1.45:icons[p.id]?(p.id==='changan'?1.15:1.23):p.income>=3?1.1:p.income===1?.79:p.terrain==='river'?.93:.98;
// Both renderers draw the same roads directly on the terrain. Crossings
// replace short stretches of road so they can never obscure a city.
W.road=function(c,a,b,active=false){
 const d=Math.hypot(b.x-a.x,b.y-a.y);if(!d)return;
 const t=Math.min(.24,11/d);
 c.save();c.lineCap='round';
 c.beginPath();c.moveTo(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);c.lineTo(b.x-(b.x-a.x)*t,b.y-(b.y-a.y)*t);
 c.lineWidth=active?5.2:2.55;c.strokeStyle=active?'#193541':'#88663da3';c.stroke();
 c.lineWidth=active?3.25:1.36;c.strokeStyle=active?'#ffdf7a':'#f3d9ab';c.stroke();
 c.restore();
};
// Use one centerline for relief, paint, and the position of each bridge.
const watercourses=new WeakMap();
W.riverLines=scn=>{
 if(watercourses.has(scn))return watercourses.get(scn);
 const lines=(scn.decor?.rivers||[]).map(raw=>{
   const pts=raw.flatMap(p=>p[0]===400&&p[1]===160?[[362,226],[377,182],[394,162],[413,165],[426,195]]:[p]);
   const out=[];
   for(let j=1;j<pts.length;j++){
     const a=pts[j-2]||pts[j-1],b=pts[j-1],d=pts[j],e=pts[j+1]||d;
     for(let m=0;m<8;m++){
       const t=m/8,u=t*t;
       out.push([0,1].map(i=>b[i]+.5*((d[i]-a[i])*t+(2*a[i]-5*b[i]+4*d[i]-e[i])*u+(3*b[i]-a[i]-3*d[i]+e[i])*u*t)+Math.sin(t*Math.PI)*Math.sin(3*j+i+7*t)*1.45));
     }
   }
   return out.concat(pts.slice(-1));
 });
 watercourses.set(scn,lines);return lines;
};
W.crossings=function(c,scn){
 const by=Object.fromEntries(scn.provinces.map(p=>[p.id,p])),seen=[];
 for(const [i,j] of scn.links){
  const a=by[i],b=by[j],u=b.x-a.x,v=b.y-a.y;
  for(const river of W.riverLines(scn))for(let n=1;n<river.length;n++){
   const [x,y]=river[n-1],dx=river[n][0]-x,dy=river[n][1]-y,det=u*dy-v*dx;
   if(!det)continue;
   const t=((x-a.x)*dy-(y-a.y)*dx)/det,r=((x-a.x)*v-(y-a.y)*u)/det;
   if(r<0||r>=1||t<0||t>1)continue;
   const mx=a.x+t*u,my=a.y+t*v;
   if(seen.some(([x,y])=>Math.hypot(x-mx,y-my)<17)||scn.provinces.some(p=>Math.hypot(p.x-mx,p.y-my)<20))continue;
   seen.push([mx,my]);c.save();c.translate(mx,my);c.rotate(Math.atan2(v,u));
   const half=Math.min(9,4.9*Math.hypot(u,v)*Math.hypot(dx,dy)/Math.abs(det));
   c.fillStyle='#485054';c.fillRect(-half,-2.4,2*half,5.4);
   c.fillStyle='#f1dfb8';c.fillRect(-half,-1.4,2*half,3.1);
   c.restore();
  }
 }
};
// Use the same silhouettes in the atlas, the relief map and the interface.
// The shape always follows the current owner, even when a city changes hands.
W.factionOutline={
 // A mountain pass, angular chevron, curling wave and a neutral diamond.
 shu:[[-10,9],[-6,-5],[-4,-8],[-2,-10],[2,-10],[4,-8],[6,-5],[10,9],[3,9],[1,1],[0,0],[-1,1],[-3,9]],
 wei:[[-10,-9],[0,-3],[10,-9],[10,3],[0,10],[-10,3]],
 wu:[[-11,7],[-8,4],[-6,-3],[-4,-7],[0,-10],[5,-10],[9,-8],[11,-4],[10,-2],[8,-4],[6,-3],[5,-5],[2,-3],[1,0],[3,4],[7,5],[11,2],[10,6],[6,9],[1,10],[-6,10],[-11,9]],
 lord:[[0,-11],[3,-4],[11,-3],[5,2],[7,10],[0,6],[-7,10],[-5,2],[-11,-3],[-3,-4]],
 free:[[0,-9],[9,0],[0,9],[-9,0]]
};
const marks=Object.fromEntries(Object.entries(W.factionOutline).map(([id,points])=>[id,'M'+points.join('L')+'Z']));
// Hooked crest with a second current in the trough. Keep the foam in
// negative space so the wave reads on dark terrain and gold banners.
marks.wu='M-11 7 C-4 4 -9 -9 2 -10 Q10 -11 11 -2 L8 -4 6 -2 5 -5 C-2 -3 2 10 11 2 Q10 11 -2 10 L-11 9Z';
const foam='M-6 -1 Q-5 -10 3 -10 Q10 -10 11 -2 L8 -4 6 -2 5 -5 2 -4 Q4 -7 0 -6 L-1 -4 -2 -5Z M-9 8 Q-5 7 -3 0 Q-3 6 3 8 Q-2 8 -3 5 Q-5 8 -9 8Z';
const froth=new Path2D(foam);
const pinPaths=Object.fromEntries(Object.entries(marks).map(([id,d])=>[id,new Path2D(d)]));
W.factionMark=f=>'<svg class="factionMark" data-faction="'+f.id+'" aria-hidden="true" viewBox="-12 -12 24 24"><path fill="'+f.color+'" stroke="#fff4d4" stroke-width="1.35" stroke-linejoin="round" d="'+(marks[f.id]||marks.free)+'"/>'+(f.id==='wu'?'<path fill="#fff6db" d="'+foam+'"/><circle fill="#fff6db" cx="9" cy="0" r="1.1"/>':'')+'</svg>';
W.factionPin=(c,x,y,r,f,lit=false)=>{
 const path=pinPaths[f.id]||pinPaths.free;
 c.save();c.translate(x,y);c.scale(r/9,r/9);c.lineJoin='round';
 c.strokeStyle='#111d29';c.lineWidth=3.6*9/r;c.stroke(path);
 c.strokeStyle=lit?'#ffcf58':'#fff8d8';c.lineWidth=(lit?2.4:1.75)*9/r;c.stroke(path);
 c.fillStyle=f.color;c.fill(path);
 if(f.id==='wu'){c.fillStyle='#fff6db';c.fill(froth);}
 c.restore();
};

// Keep the flag and its garrison in the same tap target on both maps.
// All bars use the strongest garrison on the whole board as their scale.
W.armyPins=(c,g,pins,rects,wide)=>{
 const men=id=>g.known?g.known(id):g.s.prov[id].troops,high=Math.max(...g.ids.map(men));
 const count=wide?12:13;
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.font='bold '+count+'px sans-serif';
 const badges=[],width=c.canvas.width/c.getTransform().a;
 for(const {id,x,y,r} of pins){
   const p=g.s.prov[id],mine=p.owner===g.s.player,amount=men(id);
   const label=g.badge?g.badge(id):W.mapArmy(amount),risk=mine&&g.risks?.(id).some(x=>x.could);
   const w=Math.max(wide?18:24,Math.ceil(c.measureText(label).width)+5),h=wide?18:21;
   const intersects=b=>badges.some(a=>a.x<b.x+b.w+1&&a.x+a.w+1>b.x&&a.y<b.y+b.h+1&&a.y+a.h+1>b.y)||
      pins.some(a=>a.id!==id&&a.x+a.r>b.x&&a.x-a.r<b.x+b.w&&a.y+a.r>b.y&&a.y-a.r<b.y+b.h);
   const box=[[x+r+1,y-h/2],[x-w/2,y-h-r-1],[x-r-w-1,y-h/2],[x-w/2,y+r+1]].map(([a,b])=>({id,x:Math.round(a),y:Math.round(b),w,h}))
     .find(b=>b.x>0&&b.y>0&&b.x+b.w<width&&!intersects(b));
   if(!box){
     // In a very dense cluster, leave a proportional ring on the marker.
     c.beginPath();c.arc(x,y,r+2,-Math.PI/2,-Math.PI/2+Math.PI*2*amount/high);c.lineWidth=2;c.strokeStyle=mine?'#ffe6a6':'#fff8e0';c.stroke();continue;
   }
   // Outline the digits only. Keep the transparent label area tappable.
   const cx=box.x+w/2,cy=box.y+h/2-1,bar=wide?14:20;
   c.lineWidth=2.8;c.strokeStyle='#24241ee0';c.strokeText(label,cx,cy);
   c.fillStyle=risk?'#ff9a86':mine?'#ffda79':'#fff9eb';c.fillText(label,cx,cy);
   c.fillStyle='#28211d82';c.fillRect(cx-bar/2,box.y+h-3,bar,2);
   c.fillStyle=mine?'#ffd478':'#dbe9e6';c.fillRect(cx-bar/2,box.y+h-3,Math.max(2,bar*amount/high),2);
   badges.push(box);rects.push(box);
 }
 c.restore();
 return badges;
};

// Vector shoreline on the same projection as our relief, with fewer
// vertices for the overview. Faction boundaries stay on the campaign board.
const shores=W.shores.map(d=>new Path2D(d));
delete W.shores;
const waves=new Path2D();
for(let j=-21;j<44;j++)for(let i=-26;i<47;i++){
 const x=i*67+(j%2)*30,y=j*42+5*Math.sin(i*4+j);
 waves.moveTo(x,y);waves.quadraticCurveTo(x+6,y-7,x+12,y);waves.quadraticCurveTo(x+18,y-7,x+24,y);
 waves.moveTo(x+7,y+5);waves.lineTo(x+17,y+5);
}

W.outlands=(c,k)=>{
 const islands=shores[+(k>.59)],s=Math.min(2,1/k);
 c.save();c.strokeStyle='#fff4da46';c.lineWidth=Math.min(3,1.35/k);c.stroke(waves);
 for(const [width,color] of [[5*s,'#74c1cd45'],[2.4*s,'#abdbe68c'],[1.1*s,'#0f354b']]){
  c.lineWidth=width;c.strokeStyle=color;c.stroke(islands);
 }
 c.fillStyle='#beab83';c.fill(islands);c.strokeStyle='#fff0be';c.lineWidth=.65*s;c.stroke(islands);
 c.save();c.clip(islands);
 W.drawRelief(c);
 c.restore();
 for(const [x,y,r] of [[1150,508,69],[830,923,57],[971,384,41],[1315,739,47]])sprite(c,7,x,y,r);
 c.restore();
};
// Use physical features for orientation. Only the campaign layer shows factions.
// Labels describe the landscape of this campaign. Their notes reference
// actual cities and links. Each note can also be reached from the map guide.
const features=[
 ['qin',284,354,'high','Qinling Mountains','친링산맥','秦嶺','秦岭','秦嶺山脈','Chillyeong','Shinrei',
  'The road between Hanzhong and Chang’an climbs through these mountains. Hanzhong guards the approach from the south.',
  '한중과 장안을 잇는 길이 이 산맥을 넘습니다. 남쪽에서 올라오는 길목을 한중이 지킵니다.'],
 ['yang',626,585,'water','Yangtze','장강','長江','长江','長江','Janggang','Chōkō',
  'The river ties the ports of Jiangling, Jiangxia and Chaisang together. The road east leads toward Jianye. Look for the slender bridges where roads cross the water.',
  '장강은 강릉과 강하, 시상을 잇습니다. 동쪽으로 가면 건업이 나옵니다. 길이 강을 건너는 곳에는 작은 다리가 있습니다.'],
 ['yellow',533,260,'water','Yellow River','황하','黃河','黄河','黄河','Hwangha','Kōga',
  'Ye lies north of the river. Chenliu sits on the other side, with roads to the cities of the central plain.',
  '황하 북쪽에는 업이 있습니다. 맞은편 진류에서는 중원의 여러 성으로 길이 뻗습니다.'],
 ['basin',184,479,'plain','Sichuan Basin','사천 분지','四川盆地','四川盆地','四川盆地','Sacheon','Shisen',
  'The pale green paddies around Chengdu mark the fertile basin. The road north bends through Zitong on the way to Hanzhong.',
  '성도 주변 연녹색 논은 비옥한 분지에 있습니다. 북쪽 한중으로 가는 길은 재동을 거칩니다.'],
 ['plain',635,349,'plain','Central Plains','중원','中原','中原','中原','Jungwon','Chūgen',
  'Grain fields surround Xuchang. Roads from here reach Luoyang, Wan, Chenliu and Shouchun, so a garrison can guard several approaches.',
  '허창 주변에 곡식밭이 펼쳐집니다. 낙양과 완성, 진류, 수춘으로 길이 이어져 한 곳에서 여러 방향을 지킬 수 있습니다.'],
 ['west',128,150,'high','Hexi Corridor','하서회랑','河西走廊','河西走廊','河西回廊','Haseo Hoerang','Kasei Kairō',
  'Wuwei sits on the dry western frontier. On this board its only road leads through Tianshui.',
  '건조한 서쪽 변경에 무위가 있습니다. 이 지도에서 무위를 나가는 길은 천수로만 이어집니다.'],
 ['gorge',360,540,'high','Three Gorges','삼협','三峽','三峡','三峡','Samhyeop','Sankyō',
  'The river squeezes through steep cliffs. Yong’an links the western hills with Jiangling in the east.',
  '가파른 절벽 사이로 강줄기가 좁아집니다. 영안은 서쪽 산지와 동쪽 강릉을 잇는 길목입니다.'],
 ['south',552,687,'high','Nanling Mountains','남령산맥','南嶺','南岭','南嶺山脈','Namneong','Nanrei',
  'South of Changsha, two routes through the hills lead toward Nanhai. One passes Guiyang and the other passes Lingling.',
  '장사 남쪽에서 구릉을 지나 남해로 가는 길은 두 갈래입니다. 한쪽은 계양을, 다른 쪽은 영릉을 지납니다.'],
 ['hills',-280,565,'high','Himalayas','히말라야','喜馬拉雅山脈','喜马拉雅山脉','ヒマラヤ山脈','Himallaya','Himaraya',
  'The snow peaks lie far to the west of the playable cities. Travel east to find the western heartland.',
  '눈 덮인 봉우리들은 전장보다 훨씬 서쪽에 있습니다. 동쪽으로 가면 촉의 중심지가 나타납니다.'],
 ['sea',1169,495,'water','Pacific Ocean','태평양','太平洋','太平洋','太平洋','Taepyeongyang','Taiheiyō',
  'Look back toward the river mouth on the west coast of this stretch of ocean. Jianye guards the lower river.',
  '바다 건너 서쪽의 강 하구를 보세요. 건업이 강 하류를 지킵니다.']
];
W.landmarksList=()=>features.map(([id,x,y,kind,zh,hangul,hanja,hanzi,kanji,ko,ja,en,kr])=>({
 id,x,y,kind,title:({zh,hangul,hanja,hanzi,kanji,ko,ja})[W.lang]||zh,
 body:W.nameText((W.ui==='ko'?kr:en).replaceAll('Chang’an',"Chang'an").replaceAll('Yong’an',"Yong'an"))
}));
W.chartNames=(c,k,w,h,project,blocked)=>{
 W.geoHits=[];
 if(W.hideMapLabels||document.querySelector('#game.teaching')||document.querySelector('#game:not(.charted) #panel.marchOrders'))return;
 const broad=document.querySelector('#game.charted');
 const limit=broad?(w<600?6:10):(w<600?1:2);
 const avoid=blocked.concat([{x:0,y:h-189,w:56,h:189},{x:w-316,y:h-54,w:316,h:54}]);
 const size=w<500?12:Math.min(16,13+k);
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 for(const feature of W.landmarksList().sort((a,b)=>Number(b.id===W.guideFeature)-Number(a.id===W.guideFeature))){
   if(W.geoHits.length>=limit)break;
   const {x,y,kind,title}=feature,[u,v,z]=project(x,y);
   if(z>1||u<0||u>w||v<47||v>h-18)continue;
   const water=kind==='water';
   c.font=(water?'italic ':'')+'600 '+size+'px Georgia,serif';
   const width=c.measureText(title).width+14;
   const choices=water?[-19,21]:[0,-16,17];
   const r=choices.map(d=>({x:u-width/2,y:v+d-14,w:width,h:28})).find(r=>
     r.x>3&&r.y>49&&r.x+r.w<w-3&&r.y+r.h<h-6&&
     !avoid.some(b=>r.x<b.x+b.w+5&&r.x+r.w>b.x-5&&r.y<b.y+b.h+5&&r.y+r.h>b.y-5));
   if(!r)continue;
   avoid.push(r);W.geoHits.push({...r,feature});
   const sy=r.y+14;
   c.lineWidth=3.8;c.strokeStyle='#fff4dadd';c.strokeText(title,u,sy);
   c.fillStyle=water?'#095173':'#243b40';c.fillText(title,u,sy);
 }
 c.restore();
};
})(window.WARFARE);
