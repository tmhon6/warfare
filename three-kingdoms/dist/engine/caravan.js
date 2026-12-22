// The film and the live crossing share a set of ink drawings, with separate
// jointed legs, a rolling axle and cloth, and independent layers of scenery.
(function(W){
'use strict';
const {sin,cos,PI,max,min,abs}=Math,tau=2*PI;
let sheet,river,gate,ready;
const fur=[];
function image(id){
 const probe=document.createElement('div');probe.className='ink'+id;
 document.body.append(probe);const url=getComputedStyle(probe).backgroundImage;probe.remove();
 const img=new Image();img.src=url.slice(4,-1).replace(/^["']|["']$/g,'');return img.decode().then(()=>img);
}
const load=()=>ready??=Promise.all(['--escort','--gorge','--eastGate'].map(image)).then(a=>{[sheet,river,gate]=a;
 for(const [x,y] of [[156,791],[656,805]]){
  const tile=document.createElement("canvas");tile.width=tile.height=52;
  const h=tile.getContext("2d");
  for(let i=0;i<4;i++){
   h.setTransform(i%2?-1:1,0,0,i>1?-1:1,i%2?52:0,i>1?52:0);
   h.drawImage(sheet,x,y,26,26,0,0,26,26);
  }
  fur.push(h.createPattern(tile,"repeat"));
 }});
function line(c,x,y,u,v,w,color){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function oval(c,x,y,w,h,ink,angle=0){
 c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fillStyle=ink;c.fill();
}
function pennon(c,x,y,dir,t,colour,len){
 c.save();c.translate(x,y);c.scale(dir*len/94,len/94);
 const tip=(i,j)=>{const u=i/20;return [i*4.6,u*9+u*(6*sin(t*9-u*8)+4*sin(t*6-u*15))+j*(1-.92*u)]};
 c.beginPath();c.moveTo(0,0);for(let i=1;i<=20;i++)c.lineTo(...tip(i,0));
 for(let i=20;i>=0;i--)c.lineTo(...tip(i,23));c.closePath();
 c.fillStyle=colour;c.fill();c.strokeStyle='#151419';c.lineWidth=2;c.stroke();c.restore();
}
function shadow(c,x,y,s){
 oval(c,x,y,142*s,10*s,'#30281c45');oval(c,x-13*s,y,83*s,4*s,'#100e0a48');
}
function dust(c,x,y,scale,t,sign,count=10){
 c.save();c.translate(x,y);c.scale(sign*scale,scale);
 for(let j=0;j<count;j++){
  const p=(t*1.58+j*.721)%1,d=135+295*p+(j*47%87);
  c.globalAlpha=(1-p)*.84;oval(c,-d,-(23+j%5*13)*sin(PI*p),5+j%4*2,1+j%3,j%3?'#ede2c5':'#30251b',p*2);
 }
 c.restore();
}
// A continuous contour from the shoulder or rump to the fetlock. The near
// leg is feathered into the ink of the original body above the belly.
function leg(c,kind,x,y,front,phase,far,walk,rest){
 const p=phase-Math.floor(phase),stance=walk?.54:.226,u=max(0,(p-stance)/(1-stance));
 const arc=sin(PI*u),lift=rest?0:arc*arc*(1+.41*cos(PI*u));
 const reach=walk?46:75;
 const stride=rest?(front?.06:-.24)+(far?.37:-.18):
  (stance*.5-p+u*u*(3-2*u))*2/stance;
 const footX=x+(front?14:-13)+reach*stride,footY=463-(walk?35:64)*lift;
 const toe=rest?0:lift*(walk?.48:.95)*(1+.76*cos(PI*u));
 const ax=footX-9*cos(toe)+19*sin(toe),ay=footY-19*cos(toe)-9*sin(toe);
 const dx=footX-x;
 const lower=front?58:64,angle=front?dx*.0048-.93*lift-.013:dx*.0048+.12-.22*lift;
 const kx=ax-lower*sin(angle),ky=ay-lower*cos(angle);
 const m=front?-1:1;
 const gx=x+dx*.34+m*(front?7:18),gy=y+68-9*lift;
 const mx=x+(kx-x)*.48+m*((front?19:34)+lift*17)*Math.max(.36,1-Math.abs(dx)/195),my=y+(ky-y)*.55;
 const path=[[x,y-44,front?28:32],[x,y-16,front?33:36],[x+(gx-x)*.42,y+21,front?29:34],
             [gx*.47+mx*.53,(gy+my)*.5,front?22:27],[mx,my,front?18:21],
             [mx*.44+kx*.56,my*.44+ky*.56,front?11:13],[kx,ky,13],
             [kx*.64+ax*.36,ky*.64+ay*.36,8],[ax,ay,9],[footX-4,footY-11,8]];
 const white=kind===1;
 const ink=white?'#473e3b':'#1a191b';
 const shades=white?(far?['#9e9692','#797370','#6b6763']:['#f4f2ec','#e8e5df','#ada79e']):
   (far?['#4b4845','#333130','#211f20']:kind===2?['#716b64','#544f4c','#383433']:['#675f5a','#554f4c','#353332']);
 c.save();
 // Compute both sides with the same normals through the joints.
 const edge=s=>path.map(([x,y,w],i)=>{
   const a=path[max(0,i-1)],b=path[min(i+1,path.length-1)];
   const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
   return [x+s*w*(b[1]-a[1])/l,y-s*w*(b[0]-a[0])/l];
 });
 const a=edge(-1),b=edge(1),outline=[...a,...b.reverse()];
 c.beginPath();
 let prev=outline[outline.length-1];
 c.moveTo((prev[0]+a[0][0])*.5,(prev[1]+a[0][1])*.5);
 for(let j=0;j<outline.length;j++){
  const p=outline[j],q=outline[(j+1)%outline.length];
  c.quadraticCurveTo(...p,.5*(p[0]+q[0]),.5*(p[1]+q[1]));
 }
 c.closePath();
 const slope=c.createLinearGradient(x,y-22,x,y+166);
 const feather=(g,col)=>{if(far)g.addColorStop(0,col);else{
   g.addColorStop(0,col+'00');g.addColorStop(.22,col+'54');g.addColorStop(.37,col);
 }};
 feather(slope,shades[0]);slope.addColorStop(.66,shades[1]);slope.addColorStop(1,shades[2]);
 c.fillStyle=slope;c.fill();
 const brush=c.createLinearGradient(x,y+20,x,y+121);
 feather(brush,ink);brush.addColorStop(1,ink);c.strokeStyle=brush;c.lineWidth=2;c.stroke();
 c.save();c.clip();
 c.globalAlpha=far?.15:.155;c.fillStyle=fur[+white];c.fill();
 c.globalAlpha=.23;
 const highlight=edge(-.5);
 c.beginPath();c.moveTo(...highlight[1]);
 for(let j=2;j<highlight.length-1;j++){const k=highlight[j],l=highlight[j+1];c.quadraticCurveTo(...k,.5*(k[0]+l[0]),.5*(k[1]+l[1]))}
 c.strokeStyle=white?'#fff':'#e7ded2';c.lineWidth=4.5;c.stroke();
 for(let j=0;j<47;j++){
  const i=2+(j%6),e=path[i],f=path[i+1],q=(j*.3211)%1;
  const X=e[0]+(f[0]-e[0])*q+e[2]*.45,Y=e[1]+(f[1]-e[1])*q;
  line(c,X,Y,X+10,Y-14,.93,ink);
 }
 c.restore();
 c.translate(footX,footY);c.rotate(toe);
 c.fillStyle='#2c2928';c.beginPath();c.moveTo(-13,-1);c.lineTo(-12,-14);c.lineTo(3,-17);c.quadraticCurveTo(10,-16,15,0);c.closePath();c.fill();c.strokeStyle='#131214';c.lineWidth=2;c.stroke();
 line(c,-9,-12,4,-14,1.8,'#cac3b8');line(c,3,-10,7,-4,1.2,'#968b83');c.restore();
}
const crops=[
 'M0 0H505V258L431 274Q407 315 351 325L328 341L292 345L247 341L219 328Q165 313 143 277L127 269L86 322H0Z',
 'M505 518H1015V761H951Q887 832 845 839L800 864L731 843L704 832Q663 830 642 785L625 778L600 855H505Z',
 'M1018 517H1536V745L1445 765Q1400 818 1340 827L1280 835L1220 821L1195 816L1142 787L1141 778L1085 889H1018Z'
].map(d=>new Path2D(d));
const links=[[[178,261],[362,274]],[[179,248],[362,264]],[[165,242],[359,252]]];
function horse(c,kind,x,y,sz,t,sign=1,rest=false){
 if(!sheet)return;
 const walk=kind===2,phase=rest?.17:t*(walk?1.38:1.99),a=phase*tau;
 const rise=rest?0:walk?4*sin(a*2):7*sin(a+.2)-2*cos(2*a);
 shadow(c,x,y,sz);c.save();c.translate(x,y);c.scale(sign*sz,sz);c.translate(-255,-466);
 function limb(front,far){
  const [bx,by]=links[kind][+front];
  const q=rest?.13+(far?.084:0):phase-(walk?(front?.5:0)+(far?.5:0):(front?.38:0)+(far?.14:0));
  leg(c,kind,bx+(far?-7:1),by+rise,front,q,far,walk,rest);
 }
 for(const f of [true,false])limb(f,true);
 c.save();c.translate(0,rise);const xx=kind*512;
 if(kind===0){c.clip(crops[0]);c.drawImage(sheet,0,518,505,376,0,6,505,376);}
 else{
  c.translate(-xx,-512);c.clip(crops[kind]);c.drawImage(sheet,xx-7,517,Math.min(519,1543-xx),365,xx-7,517,Math.min(519,1543-xx),365);
 }
 c.restore();
 for(const f of [false,true])limb(f,false);
 c.restore();
}
function cart(c,x,y,s,t,sign=1,rest=false,guard=false){
 if(!sheet)return;
 const bounce=rest?0:1.8*sin(t*30);
 shadow(c,x,y,s);c.save();c.translate(x,y);c.scale(sign*s,s);c.translate(-1176,-488+bounce);
 c.drawImage(sheet,1008,160,528,340,1008,160,528,340);
 c.save();c.translate(1176,395);c.rotate(rest?0:t*4.27);
 c.beginPath();c.arc(0,0,90,0,tau);c.clip();c.drawImage(sheet,1085,304,182,182,-91,-91,182,182);
 c.restore();
 
 if(guard)for(let j=0;j<3;j++){
  const u=1074+j*84;
  oval(c,u,314,48,67,'#201e20');oval(c,u,314,44,63,'#9ad9e0');oval(c,u,314,37,56,'#243039');oval(c,u,315,16,21,'#aabac0');
 }
 line(c,1337,365,1637,352,10,'#221f1b');line(c,1337,361,1637,348,3,'#a59071');
 c.restore();horse(c,2,x+sign*s*410,y,s*.94,t,sign,rest);
}
function post(c,x,y,i,t){
 if(!sheet)return;const tower=i===1;
 shadow(c,x,y,tower?.31:.33);
 if(tower)c.drawImage(sheet,75,0,367,515,x-42,y-114,82,116);
 else c.drawImage(sheet,514,25,473,483,x-48,y-96,96,98);
 
}
// Parallax across the pass. The timber deck and mountain ridge have
// different camera distances. Travel is continuous across the cut.
function scenic(c,t,u,zoom=1){
 const w=1672,h=941,deck=710;
 c.save();c.translate(640,540);c.scale(zoom,zoom);c.translate(-640,-540);
 const px=-132-118*u;
 c.drawImage(river,0,0,w,deck,px,540-deck*.92,w*.92,deck*.92);
 for(let j=0;j<47;j++){
  const x=1570-((j*129+t*(12+j%4*11))%2020),y=393+sin(t*.6+j*2)*49;
  c.save();c.translate(x,y);c.scale(1,.1);const g=c.createRadialGradient(0,0,0,0,0,173);
  g.addColorStop(0,'#fff9ef5c');g.addColorStop(1,'#fff9ef00');c.fillStyle=g;c.fillRect(-175,-175,350,350);c.restore();
 }
 c.drawImage(river,0,deck,w,h-deck,-22-357*u,539,w,h-deck);
 for(let j=0;j<100;j++){
  const x=1550-((j*138+t*(71+11*(j%4)))%1900),y=650+(j*199%86);
  line(c,x,y,x+16+sin(j+t*2)*10,y-1,2,'#fff9eb89');
 }
 c.restore();
}
function arrows(c,t,n){
 for(let i=0;i<n;i++){
  const u=(t*.94+i*1.715)%1,x=235+i*76%840+530*u-352,y=u*735-124;
  line(c,x-63,y-85,x,y,6,'#201f25');line(c,x-60,y-84,x-2,y,1.9,'#ecefec');
  line(c,x-62,y-84,x-53,y-66,10,'#373230');line(c,x-4,y-10,x+1,y,10,'#282828');
 }
}
function crossing(c,t,u,close,live){
 const z=close?1.42+.17*u:1;
 scenic(c,t,u,z);
 if(!close&&!live){
  // Two escorts disappear on the far bank as the next cart arrives.
  for(let j=0;j<3;j++){
   const x=325+u*1080-j*187;horse(c,1,x,541,.364,t+j*.31);dust(c,x,540,.37,t,1);
  }
  for(let j=0;j<3;j++)cart(c,-406+u*1050-j*433,547,.41,t+j*.52);
 }else{
  const x=live?360:242+u*262;
  if(!live){
   horse(c,1,1041+u*1053,534,.69,t);
   cart(c,x-852,543,.84,t+.62);
  }
  cart(c,x,547,live?.74:.91,t,1,false,live?.ward>0);
  if(live){
   const near=live.raiders.filter(r=>r.life>0).sort((a,b)=>a.gap-b.gap).slice(0,3);
   for(let j=near.length-1;j>=0;j--){
    const r=near[j],cx=782+min(2.1,r.gap/355)*632;
    horse(c,0,cx,539+13*j,.74,t+r.k*.33,-1);dust(c,cx,540,.78,t,-1);
   }
   if(live.charge>0)horse(c,1,-250+(2.2-live.charge)*812,558,.91,t);
   if(live.rain>0)arrows(c,t,12);
  }else if(u>.5)arrows(c,t,5);
 }
}
function chase(c,t,u,clash,wide){
 c.drawImage(gate,-164-600*u,0,2160,720);
 const horizon=506;
 for(let i=0;i<15;i++){
  const x=2200-((i*239+t*(134+i%3*45))%2700),y=horizon+10+i%4*6;
  horse(c,0,x,y,.21+.016*(i%4),t+i*.23,-1);
 }
 const x=clash?120+u*462:wide?-152+u*980:280+u*460;
 if(clash){
  horse(c,0,1200-462*u,548,.99,t+.39,-1);dust(c,1190-462*u,548,.98,t,-1);
 }else{
  for(let j=0;j<3;j++)horse(c,1,x-288+(1-j)*217,wide?517:543,wide?.39:.64,t+j*.713);
 }
 horse(c,1,x,wide?525:559,wide?.55:1.09,t);dust(c,x,wide?525:558,wide?.55:1.09,t,1,32);
 for(let j=0;j<29;j++){
  const x=1400-((t*1434+93*j)%1640),y=563+(j*75%162);
  line(c,x,y,x-86,y+2,j%3+1,j%2?'#efe8df80':'#17171d80');
 }
}
W.caravan={load,horse,post,cart,crossing,chase,dust,pennon,arrows};
})(window.WARFARE);
