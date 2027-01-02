// Tigertrap Pass, chapter 5. An original side-view sparring exercise.
// Draw in centimeters. Only the camera moves relative to a planted hoof.
(function(W){
'use strict';
const {sin,cos,PI,abs,min,max,hypot,atan2}=Math;
const clamp=x=>max(0,min(x,1)),ease=x=>(x=clamp(x),x*x*(3-2*x));
const txt=(en,ko)=>W.ui==='ko'?ko:en;
const names=W.nameKeys;
const name=id=>W.castIndex.find(row=>row[1][2]===id)[1][max(0,names.indexOf(W.lang))];
const ink='#15151b',gold='#ecc277',ivory='#fff2cf',red='#bb3c25',teal='#357977';
const horseName=()=>['Red Hare','적토마','赤兔馬','赤兔马','赤兎馬','Jeoktoma','Sekitoba','Xích Thố','เซ็กเธาว์','Sek Thao'][max(0,names.indexOf(W.lang))];
const pass=()=>['Hulao Pass','호로관','虎牢關','虎牢关','虎牢関','Horogwan','Korōkan','Hổ Lao Quan','เฮาโลก๋วน','Haolokuan'][max(0,names.indexOf(W.lang))];
function art(c){
 const paths=new Map();
 function path(d,color,border=ink,width=2){
   let p=paths.get(d);if(!p){p=new Path2D(d);paths.set(d,p);}
   if(color){c.fillStyle=color;c.fill(p);}
   if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke(p);}
 }
 function line(color,w,...q){
   c.beginPath();c.moveTo(q[0],q[1]);for(let j=2;j<q.length;j+=2)c.lineTo(q[j],q[j+1]);
   c.strokeStyle=color;c.lineWidth=w;c.stroke();
 }
 function oval(x,y,w,h,color,a=0){
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,2*PI);c.fill();
 }
 function ribbon(x,y,len,wide,sway,color){
   c.beginPath();c.moveTo(x,y);
   c.bezierCurveTo(x-len*.45,y+sway,x-len*.63,y-sway*.72,x-len,y+wide*.65+sway);
   c.bezierCurveTo(x-len*.61,y+wide+sway*.2,x-len*.44,y+wide+sway*.6,x,y+wide);
   c.fillStyle=color;c.fill();
 }
 function scenery(w,h,k,base,travel,time,leg){
   const sky=c.createLinearGradient(0,0,0,h);
   sky.addColorStop(0,leg===2?'#724451':leg===1?'#627983':'#9ba2a5');sky.addColorStop(.44,leg===2?'#ffbb84':'#f8edd7');sky.addColorStop(.8,'#c3b9aa');sky.addColorStop(1,'#6a645e');
   c.fillStyle=sky;c.fillRect(0,0,w,h);
   const sun=min(w*.125,h*.16);
   oval(w*.69,h*.29,sun,sun,'#bc442ad9');
   for(let j=0;j<4;j++){
     const pace=[.025,.07,.135,.22][j],p=travel*k*pace;
     const y0=base-h*(.53-.117*j);
     c.fillStyle=['#97969791','#818185a1','#64666bb8','#393e47bd'][j];
     c.beginPath();c.moveTo(0,base);
     for(let x=0;x<=w+5;x+=4){
       const u=(x-p)/h+j*7;
       const y=y0+h*(.092*sin(8*u)+.04*cos(22*u)+.026*sin(44*u)+.007*sin(136*u)+.01*cos(80*u));
       c.lineTo(x,y);
     }
     c.lineTo(w,base);c.fill();
   }
   if(leg==null||leg===2){
   c.save();c.translate(w*.48+(travel-(leg===2?1260:0))*k*.17,base-h*.125);c.scale(h/490,h/490);
   path('M-1150 37L-1150 -14L-85 -54L-75 -92H75L85 -54L1150 -19V37H25V-18Q0 -52 -25 -18V37Z','#44434a',null);
   for(let i=0;i<2;i++){
     c.save();c.translate(0,-90-i*37);c.scale(i?.71:1,1);
     path('M-57 1V-24H57V1Z','#26252a');
     for(let x=-47;x<52;x+=14)line('#c8b69e',3,x,-5,x,-23);
     path('M-92 -34Q-60 -22 -22 -51H22Q60 -22 92 -34L79 -22H-79Z',ink);
     c.restore();
   }
   c.restore();
   }
   if(leg==null||leg===0)for(let i=-1;i<w/(58*k)+2;i++){
     const x=i*58*k+(travel*k*.46)%(58*k),y=base-19*k;
     c.save();c.translate(x,y);c.scale(k,k);c.globalAlpha=.81;
     line(ink,2,0,8,0,-87);
     ribbon(0,-80,34,35,7*sin(time*4+i),i%4?'#24262c':'#7b3023');
     line('#ddceb6',1,-4,-75,-21,-73);c.restore();
   }
   c.fillStyle='#bfb5a6';c.fillRect(0,base-k*13,w,h-base+13*k);
   // Road marks are placed in world centimeters, projected by the same
   // moving lens as the planted hooves, even through a change of focal length.
   const span=w/k,first=Math.floor((-span*.5-travel)/14)-6;
   for(let j=first;j<first+span/14+13;j++){
     const x=w*.5+(j*14+sin(j*28)*6+travel)*k;
     line(j%3?'#655e543e':'#f5e6c68c',1.2,x,base+(abs(j*17)%41-11)*k,x+(7+abs(j%9)*4)*k,base+(abs(j*17)%41-11)*k);
   }
   const shade=c.createLinearGradient(0,base,0,h);shade.addColorStop(0,'#16151b00');shade.addColorStop(1,'#17161bec');
   c.fillStyle=shade;c.fillRect(0,base,w,h-base);
 }
 function rider(u,right,t,attack,guard,duck,scout=false,courier=false){
   const h=u.ride,b=h.beat,run=h.run,g=h.gallop,coat=scout?'#d9d4c6':right?'#af3925':'#4e5962',light=scout?'#fff8db':right?'#e57949':'#859093',dark=scout?'#787475':right?'#642323':'#2b303c',accent=courier?'#145950':right?red:teal;
   const brace=run*.5*h.load+attack*.28-guard*.2;
   const lift=run*((1-g)*2.2*cos(2*b+.96)+g*(5.8*cos(b-2.48)+1.45*cos(2*b-1.4)))+1.9*abs(h.load)+.65*sin(2.1*t);
   const pitch=run*g*.065*cos(b-.46)+.047*h.load+brace*.052;
   oval(0,1,113,6,'#211b2066');
   // The shoulder rotates with the forearm. Solve the elbow (or stifle)
   // between it and the cannon, retaining a single ground-space toe.
   function leg(f,near){
     const front=f.front,x0=front?54.4:-59;
     const x=x0+f.side*2.2+100*f.travel,y=-5-100*f.lift-7*sin(f.toe);
     // The fetlock yields under load without moving the planted toe.
     const compression=f.planted?g*min(1,f.age*38)*max(0,1-abs(f.travel)*2.4):0;
     const ax=x-4+9*sin(f.toe)-compression*2,ay=y-10*cos(f.toe)+compression*3;
     const bend=(front?1:.84)*f.travel-(front?1.26:.38)*f.fold+(front?-.04:.2);
     const kx=ax-(front?33:36)*sin(bend),ky=ay-(front?33:36)*cos(bend);
     const reach=front?31:23;
     const hx=x0+(front?4:-2)+f.travel*reach+brace*4;
     const hy=(front?-111:-120)+lift+pitch*hx+(front?2:-2)*brace;
     const dx=kx-hx,dy=ky-hy,l=max(1,hypot(dx,dy)),a=front?34:38,m=front?38:45;
     const q=(a*a-m*m+l*l)/(2*l),arc=(front?-1:1)*Math.sqrt(max(6,a*a-q*q));
     const ex=hx+q*dx/l+dy*arc/l,ey=hy+q*dy/l-dx*arc/l;
     const tone=near?coat:dark;
     if(f.planted)oval(x,0,11,2,ink);
     function bone(x1,y1,x2,y2,r,s,col){
       c.save();c.translate(x1,y1);c.rotate(atan2(y2-y1,x2-x1));const d=hypot(x2-x1,y2-y1);
       c.beginPath();c.arc(0,0,r,PI*.5,PI*1.5);c.lineTo(d,-s);c.arc(d,0,s,-PI*.5,PI*.5);c.closePath();
       c.fillStyle=col;c.fill();c.restore();
     }
     bone(kx,ky,ax,ay,6,4.1,ink);bone(ex,ey,kx,ky,11,5.7,dark);bone(hx,hy,ex,ey,front?22:27,12,tone);
     if(near){line(light,2,kx+3,ky,kx*.27+ax*.73+2,ky*.27+ay*.73);line(coat,8,ex,ey,kx,ky);}
     line(ink,8,ax,ay,x,y);c.save();c.translate(x,y);c.rotate(-f.toe);path('M-6 -4L4 -5L10 4L-6 4Z',ink);c.restore();
   }
   for(const f of h.feet)if(!f.lead)leg(f,false);
   c.save();c.translate(0,-121+lift);c.rotate(pitch);
   c.save();c.translate(-80,-17);c.rotate(-.97+.71*run+.12*sin(3*t));
   for(let j=0;j<5;j++)ribbon(0,j*2,90+6*j,19-j*2,12*sin(6*t+.7*j),j===3?dark:ink);
   c.restore();
   path('M-91 15Q-106 -33 -64 -36Q-39 -37 -17 -29Q10 -25 42 -42C77 -53 93 -8 73 19Q60 39 30 33Q8 48 -35 28L-64 28Z',coat);
   path('M-84 -2Q-58 -26 -35 13Q6 36 60 9L67 29Q50 37 27 32Q4 45 -45 23Z',dark,null);
   path('M-92 -11Q-81 -39 -43 -30Q-71 -28 -92 -11Z',light,null);
   c.save();c.translate(47,-13);c.rotate(.29*g+.048*run*cos(b-1)+.024*sin(2*t)+.14*brace);
   path('M-23 -10Q12 -85 60 -72L66 -45Q48 -43 39 -5Q32 25 10 33L-13 20Z',coat,coat);
   for(let j=0;j<8;j++)ribbon(61-j*9,-73+j*j*.91,29+23*run,13,6*sin(t*9+j*.7),ink);
   path('M-17 -11Q12 -73 57 -70Q18 -49 13 -3Z',dark,null);
   path('M17 -25Q25 -53 50 -59Q31 -44 17 -25Z',light,null);
   c.translate(57,-65);c.rotate(-.19*g+.055*run*sin(b));
   path('M-9 4L-15 -21L-2 -10L8 -23L9 -6L18 0L36 32Q42 45 28 47L10 26Q-9 27 -13 12Z',coat);
   path('M8 -5L16 1L34 32L26 30L17 13L12 10Z',light,null);
   path('M22 32L34 29Q44 42 32 47L24 44Z',dark);
   line(ink,3,4,5,15,9);oval(10,9,4,2,ivory);oval(11,9,2,2,ink);oval(34,37,2.5,2,ink);
   line(ink,4,-6,-6,1,21,26,39);line(gold,2,-6,-6,1,21,26,39);line(ink,4,19,31,30,24);oval(1,20,4,4,gold);
   const bit=c.getTransform().transformPoint({x:25,y:40});
   c.restore();c.restore();
   for(const f of h.feet)if(f.lead)leg(f,true);
   c.save();c.translate(0,-121+lift);c.rotate(pitch);
   path('M-51 -21Q-42 -42 -15 -37L26 -41L37 2L-35 15Z',accent);
   path('M-48 -17L-33 10L31 0',null,gold,3);
   path('M-12 -38L-1 37L10 36L4 -39Z',ink);
   path('M-42 -51Q-8 -31 24 -52L34 -34Q-5 -19 -44 -32Z','#382523');
   path('M67 -28Q94 2 65 24L51 16L63 0Z',dark,null);
   path('M66 -29Q86 1 59 18',null,light,3);
   line(ink,7,33,-30,63,9);oval(51,-6,6,6,gold);
   // Hips follow the saddle. Bent knees absorb the vertical impulse.
   const seat=-43-6*run-.46*lift,lean=.09+.35*g+.44*attack+.85*duck-.22*guard-.78*pitch-.19*h.load+.034*run*sin(b);
   // The stirrup hangs from the saddle while the knee takes the stride.
   const knee=18+.23*(seat+43)+g*1.4*cos(b-.6);
   line(gold,2,-5,-32,6,15,19,15);

   line(ink,23,-10,seat,knee,-20,5,14);line('#696069',10,-11,seat,knee,-21);
   path('M9 -20L23 -18L12 8L24 13L22 18H-3Z',ink);line(gold,2,7,-13,19,-11);
   c.translate(-10,seat);c.rotate(lean);
   for(let j=0;j<4;j++)ribbon(-5,-52+j*9,55+run*34+j*6,18,12*sin(6*t+j*.45)+32*(1-run),j===1?dark:accent);
   path('M-26 -55L-11 -64H13L24 -48L15 -9L24 6L-27 11L-18 -10Z',ink);
   for(let j=0;j<6;j++)line(j===4?gold:'#756f69',3,-16,-42+j*8,12,-45+j*8);
   path('M-23 -54Q-6 -65 9 -50L4 -34L-30 -36Z',dark,gold,2);
   line(accent,8,-18,-59,11,-58);
   c.save();c.translate(2,-75);c.rotate(-lean*.74);
   path('M-16 4L-13 -15Q9 -22 16 -9L19 4L15 4L13 14L-4 17Z','#e5b180');
   line(ink,3,4,-4,15,-1);line(ink,1.6,9,2,14,1);
   if(courier){
     ribbon(-10,-16,42,8,5*sin(7*t),teal);
     path('M-19 3L-19 -14Q-6 -32 13 -17L18 -7L-9 -6L-10 4Z',accent,gold,1.5);
     path('M-6 7Q8 15 15 7Q8 36 -14 51L-9 33L-21 44Q-6 26 -6 7Z',ink);
   }else if(right){
     for(let j=0;j<2;j++){
       c.beginPath();c.moveTo(-4,-22);c.bezierCurveTo(-22,-98,-69-j*13,-53,-103-j*14,-13+10*sin(5*t+j));
       c.strokeStyle=ink;c.lineWidth=4;c.stroke();c.setLineDash([6,5]);c.strokeStyle=gold;c.lineWidth=2;c.stroke();c.setLineDash([]);
     }
     path('M-23 9L-18 -20L-4 -33L13 -21L19 -8L-3 -12L-7 10Z',ink,gold);
     oval(-1,-20,5,6,red);
   }else if(scout){
     ribbon(-6,-19,46,10,7*sin(t*8),ivory);
     path('M-21 8L-17 -17L-5 -26L12 -17L19 -6L-5 -8L-8 11Z',teal,gold);
   }else{
     path('M-15 -2L-5 5L7 9L17 6L9 26L6 21L0 31L-7 21L-20 28L-15 12L-24 13Z',ink);
     oval(-8,-22,10,10,ink);path('M-22 4L-19 -18L-1 -23L15 -16L18 -8L-11 -7L-12 2Z',ink);
     line(gold,3,-19,-9,16,-12);
   }
   c.restore();
   const rein=c.getTransform().inverse().transformPoint(bit);
   c.beginPath();c.moveTo(27,-22);c.quadraticCurveTo(72,3,rein.x,rein.y);c.strokeStyle=ink;c.lineWidth=2;c.stroke();
   line(ink,11,4,-48,20,-26,29,-22);
   const gx=19+28*attack,gy=-31-21*guard-5*attack;
   line(ink,14,-12,-47,-8+18*attack,-24,gx,gy);line('#827769',4,-12,-45,-8+18*attack,-25,gx,gy);
   if(courier){
     line(ink,12,-22,-58,9,-19);line('#cb9751',8,-22,-58,9,-19);
     line(gold,4,-30,-54,-17,-65);line(red,4,-11,-35,2,-46);
     oval(gx,gy,7,7,ink);c.restore();return;
   }
   c.translate(gx,gy);c.rotate(-lean-.54+.48*attack-.86*guard+.26*duck);
   line(ink,6,-89,0,132,0);line('#c2a47a',1.6,-89,-1,130,-1);
   line(gold,6,101,0,114,0);ribbon(113,1,36,6,10+4*sin(7*t),red);
   if(right)path('M111 0Q117 -9 108 -22Q123 -14 133 -18L125 -5L118 -6V0Z',ivory);
   path(right?'M125 0L138 -6L167 0L138 6Z':'M120 -2Q137 -13 143 -5L167 0Q155 -1 142 3Q132 -4 120 3Z',ivory);
   oval(0,0,8,8,ink);c.restore();
 }
 return {scenery,rider,oval,line};
}
// The courier and the opera share the same shot. Camera position and road
// marks use the mount's distance. A planted hoof stays at its world point.
W.courierShot=(canvas,leg,fast)=>{
 const u={x:0,z:0,yaw:0,mounted:true},c=canvas.getContext('2d'),pen=art(c);
 const ford=leg===1&&fast,bridge=leg===1&&!fast;
 const drops=[];
 W.advanceMount(u,0);
 let clock=0;
 function step(dt,sound){
   const speed=(fast?6.15:3.05)*ease((clock+.04)/.74)*(1-ease((clock-2.38)/.72));
   u.x+=speed*dt;clock+=dt;
   W.advanceMount(u,dt,sound);
   if(ford)for(const f of u.ride.feet){
     if(f.planted&&f.age===0&&speed>1){
       const x=100*(u.x+f.travel)+(f.front?54.4:-59)+f.side*2.2;
       for(let j=0;j<8;j++)drops.push({x,t:clock,j});
     }
   }
 }
 return function paint(t,sound=false){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const r=min(2,devicePixelRatio||1,1400/w);
   if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
     canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
   }
   while(t-clock>1e-7)step(min(1/120,t-clock),sound);
   c.setTransform(r,0,0,r,0,0);c.lineJoin=c.lineCap='round';
   const pull=ease(t/1.28),k=min(w/(370+92*pull),h/(305+50*pull)),base=h*.54+119*k;
   const dx=14*pull,cx=w/2+dx*k,D=u.x*100;
   pen.scenery(w,h,k,base,D+dx,t,leg);
   c.save();c.translate(cx,base);c.scale(k,k);
   const span=w/k,post=bridge?102:243;
   for(let p=Math.floor((D-span*.55)/post);p*post<D+span*.65;p++){
     const x=p*post-D;
     c.save();c.translate(x,0);
     if(bridge){
       pen.line('#342823',12,0,-12,0,-74);
       pen.line('#b48454',4,-2,-14,-2,-72);
       pen.oval(0,-74,9,6,'#382624');
       for(const y of [-31,-54])pen.line('#493129',6,0,y,post,y);
     }else if(leg===0&&!fast){
       for(let j=0;j<16;j++)pen.line('#353e38',3,j*4,-12,j*4+17,-40-14*sin(4*j));
     }else if(leg===2){
       pen.line('#331e1b',6,0,-14,0,-162);
       pen.line('#331e1b',5,-43,-156,4,-156);
       pen.oval(-34,-130,13,20,'#bb3c25');pen.line('#ffc777',2,-34,-146,-34,-106);
     }
     c.restore();
   }
   if(ford||bridge){
     c.fillStyle=ford?'#47666b':'#9a7353';c.fillRect(-span,-13,span*2,h/k);
     const n=bridge?30:46;
     for(let p=Math.floor((D-span*.6)/n);p*n<D+span*.65;p++){
       const x=p*n-D;
       if(bridge){pen.line('#372e2a',2,x,-13,x,90);pen.line('#deb986',2,x+3,-12,x+3,60);}
       else for(let j=0;j<5;j++){
         const y=-8+14*j+4*sin(3*p+j+t*6);
         pen.line('#bad6d3',2,x,y,x+16+8*sin(j+p),y);
       }
     }
   }
   c.scale(-1,1);pen.rider(u,true,t,0,0,0,false,true);
   if(ford)for(const q of drops){
     const a=t-q.t,y=a*(480*a-166-72*sin(q.j*4.83));
     if(a>=0&&y<0)pen.oval(q.x-D-a*(76+117*cos(q.j*2.48)),y,3,1.8,'#e8f8f2');
   }
   c.restore();
 };
};
// Track the two horses in one road coordinate system. The lens opens from
// Red Hare's shoulder to the gap between pursuer and scout. No looping cut.
W.pursuitFilm=canvas=>{
 const c=canvas.getContext('2d'),pen=art(c);
 function mount(x){
   const u={x,z:0,yaw:0,mounted:true};
   W.advanceMount(u,0);return u;
 }
 const hare=mount(0),scout=mount(5.6);
 let clock=-1.25;
 return {canvas,paint(t){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const r=min(2,devicePixelRatio||1,1420/w);
   if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
     canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
   }
   c.setTransform(r,0,0,r,0,0);c.lineJoin=c.lineCap='round';
   while(t-clock>1e-7){
     const dt=min(1/120,t-clock);
     hare.x+=6.1*dt;scout.x+=5.89*dt;
     W.advanceMount(hare,dt);W.advanceMount(scout,dt);clock+=dt;
   }
   const pair=ease((t-1.1)/3.25),gap=(scout.x-hare.x)*100;
   const k=min(w/369,h/339)*(1-pair)+pair*min(w/(gap+395),h/370);
   const base=h*.52+132*k,center=pair*gap*.5;
   pen.scenery(w,h,k,base,hare.x*100+center,t);
   for(const u of [scout,hare]){
     const x=w*.5+(center-(u.x-hare.x)*100)*k;
     if(x<-235*k)continue;
     c.save();c.translate(x,base);
     c.scale(-k,k);
     pen.rider(u,u===hare,t,0,0,0,u===scout);
     c.restore();
   }
 }};
};
W.passDuel=(sheet,parent)=>{
 const title=pass(),d=sheet('passDuel',title),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let hero=name('張飛'),foe=name('呂布'),scout=name('公孫瓚'),steed=horseName();
 const tr=txt,label=[tr('Block','막기'),tr('Duck','숙이기'),tr('Counter','반격')];
 const button=(key,text)=>'<button data-side="'+key+'">'+text+'</button>';
 const head=d.querySelector('header');

 head.querySelector('h2').insertAdjacentHTML('afterend',button('context',tr('Help','도움말'))+button('pause',tr('Pause','일시 정지')));
 head.querySelector('[data-side=context]').classList.add('helpKey');
 d.view.innerHTML='<div class="passStage"><canvas aria-hidden="true"></canvas><div class="passNames"><strong>'+hero+' · '+tr('You','나')+'</strong><strong>'+foe+'</strong></div><div class="passScore"></div><div class="sealFlash" aria-hidden="true"></div></div>'+
 '<div class="passDeck"><div class="spearClock"><i></i></div><div role="status" class="passLine"></div><div class="passKeys"></div></div>';
 d.holdPicker=()=>{const was=paused;paused=true;return ()=>{paused=was;last=0;refresh();};};
 d.refreshNames=()=>{
   hero=name('張飛');foe=name('呂布');scout=name('公孫瓚');steed=horseName();
   head.querySelector('h2').textContent=pass();
   d.querySelector('.passNames strong').textContent=hero+' · '+tr('You','나');
   d.querySelector('.passNames strong:last-child').textContent=foe;
   refresh();
 };
 const find=s=>d.querySelector(s),canvas=find('canvas'),c=canvas.getContext('2d'),pen=art(c),line=find('.passLine'),keys=find('.passKeys'),score=find('.passScore'),clock=find('.spearClock i'),pause=find('[data-side=pause]'),flash=find('.sealFlash');
 let mode,challenge,age,elapsed,turn,signal,seals,errors,combo,best,paused=false,covered=false,last=0,frame=0,travel=0;
 let mounts=[],mistake='',follow=false,buffer=false,comboStep=0;
 const waiting=()=>mode==='parry'&&!follow&&!buffer;
 const twoStrikes=()=>seals===2||challenge&&seals===1;
 const introTime=5.9,brake=3.85;
 const pace=t=>6.1*(1-ease((t-brake)/1.24));
 const clockTime=()=>max(1.32,2.36-seals*.26-(mode==='reply'?.3:0));
 const ending=()=>seals>=3||errors>=3;
 const won=()=>seals>=3;
 const actionMode=()=>mode==='ready'||mode==='reply';
 const choose=()=>mode==='reply'?2:signal;
 const live=()=>!paused&&!covered&&!document.hidden&&d.open;
 const events=new AbortController();
 function refresh(){
   const intro=mode==='intro',end=mode==='end';
   d.dataset.streak=String(Math.min(3,combo));
   d.dataset.state=mode;
   pause.hidden=end;pause.textContent=paused?tr('Resume','계속'):tr('Pause','일시 정지');
   clock.parentElement.hidden=!challenge||end||intro;
   score.textContent=intro?tr('Chapter 5 · The pursuit','제5회 · 추격'):end?tr('Best combo · ','최고 연속 성공 · ')+best:
     (challenge?tr('Challenge','도전'):tr('Practice','연습'))+'　'+tr('Seals ','인장 ')+seals+'/3　'+(challenge?tr('Misses ','실수 ')+errors+'/3':tr('Combo ','연속 ')+combo);
   flash.textContent=mode==='strike'?tr('Seal +1','인장 +1'):mode==='miss'?tr('Reset','다시'):mode==='parry'?(signal?tr('Clear!','회피!'):tr('Blocked!','방어!')):'';
   let cue='',buttons='';
   if(paused){
     cue=tr('Paused · Your progress is safe here.','일시 정지 · 현재 상태가 유지됩니다.');
     buttons=button('retry',tr('Retry','다시 도전'))+button('intro',reduce?tr('Practice','연습'):tr('Replay intro','도입 다시 보기'))+button('title',tr('Main menu','메인 메뉴'));
   }else if(intro){
     cue=age<2.9?tr(foe+' rides '+steed+' in pursuit of '+scout+'.',foe+'가 '+steed+'를 타고 '+scout+'을 쫓습니다.'):
       tr(hero+' rides out to stop the chase.',hero+'가 추격을 막으러 나옵니다.');
     buttons=button('skip',tr('Practice','연습'))+button('switch',tr('Challenge','도전'));
   }else if(end){
     cue=won()?tr(scout+' gets away! Three seals won.','구출 성공! 인장 세 개를 모았습니다.'):tr('Regroup. Block a thrust and duck a sweep.','다시 준비하세요. 찌르기는 막고 휘두르기는 숙이세요.');
     buttons=button('retry',tr('Retry','다시 도전'))+button('switch',challenge?tr('Practice','연습'):tr('Challenge','도전'))+button('title',tr('Main menu','메인 메뉴'));
   }else{
     cue=mode==='miss'?mistake:
       mode==='strike'?tr('Clean counter!','반격 성공!'):mode==='parry'?tr('His guard is opening…','빈틈이 생깁니다…'):
       mode==='reply'?tr('Opening!','빈틈!'):signal?tr('High sweep!','높은 휘두르기!'):tr('Straight thrust!','정면 찌르기!');
     if(mode==='ready'&&comboStep)cue=tr('Again! ','한 번 더! ')+cue;
     if(mode==='parry'&&follow)cue=tr('Another strike coming!','연속 공격이 옵니다!');
     if(mode==='parry'&&buffer)cue=tr('Counter ready!','반격 준비 완료!');
     if(waiting())cue=tr('Counter now!','지금 반격하세요!');
     if(actionMode()&&!challenge)cue+=' '+tr('Tap ','누르세요 · ')+label[choose()]+'.';
     buttons=label.map((v,i)=>button(String(i),v)).join('');
   }
   line.textContent=cue;if(!intro||paused||!keys.querySelector('[data-side=skip]'))keys.innerHTML=buttons;
   if(!paused&&!intro&&!end){
     for(const [i,b] of [...keys.children].entries()){
       b.disabled=!(actionMode()||i===2&&waiting());b.setAttribute('aria-keyshortcuts',String(i+1));
       if(!challenge&&(actionMode()&&i===choose()||waiting()&&i===2))b.className='gold';
     }
   }else if(keys.children.length)keys.children[intro&&!paused?0:1].className='gold';
 }
 function step(next){
   mode=next;age=0;
   if(mode==='ready'){
     if(follow){signal=1-signal;comboStep=1;follow=false;}
     else{signal=challenge?Math.floor(Math.random()*2):turn%2;comboStep=0;}
   }
   refresh();
 }
 function reset(opening,fast=false){
   challenge=fast;paused=follow=buffer=false;comboStep=0;elapsed=turn=seals=errors=combo=best=travel=0;last=0;
   mounts=[0,1].map(()=>({x:0,z:0,yaw:0,mounted:true}));
   for(const u of mounts)W.advanceMount(u,0);
   if(opening){
     // Enter the tracking shot at full stride.
     for(let i=0;i<180;i++){mounts[1].x+=6.1/120;W.advanceMount(mounts[1],1/120);}
     W.play('march');
   }
   step(opening?'intro':'ready');
 }
 function answer(i){
   if(!live())return;
   if(i===2&&waiting()){buffer=true;refresh();return;}
   if(!actionMode())return;
   if(i!==choose()){
     combo=0;
     if(!challenge){
       refresh();line.textContent=mode==='reply'?tr('His weapon is aside. Tap Counter.','무기가 비켰어요. 반격하세요.'):
         signal?tr('The blade is high. Duck under it.','높은 공격입니다. 숙이세요.'):tr('Stop the point with Block.','막기로 창끝을 막으세요.');
       W.play('select');return;
     }
     mistake=i===-1?tr('Too late. Watch the next cue.','늦었어요. 다음 신호를 보세요.'):tr('Try ','다음에는 ')+label[choose()]+tr(' for that move.',' 동작을 쓰세요.');
     errors++;turn++;step('miss');W.play('drums');return;
   }
   combo++;best=max(best,combo);
   if(i===2){seals++;turn++;step('strike');W.play('hit');}
   else {
     // The first exchange teaches a single defense. Later the second
     // strike comes from the opposite height, then the player can counter.
     follow=twoStrikes()&&!comboStep;
     step('parry');W.play(signal?'cue':'steel');
   }
 }
 function tick(dt){
   elapsed+=dt;
   const before=age;age+=dt;
   if(mode==='intro'){
     if(before<2.9&&age>=2.9)refresh();
     if(age>=introTime){step('ready');W.play('cue');}
   }else if(mode==='parry'&&age>.46){
     if(follow){step('ready');W.play('cue');}
     else{step('reply');if(buffer){buffer=false;answer(2);}}
   }
   else if((mode==='miss'||mode==='strike')&&age>.74){
     if(ending()){step('end');W.play(won()?'win':'lose');}
     else {step('ready');W.play('cue');}
   }else if(actionMode()&&challenge&&age>=clockTime())answer(-1);
   const horse=mounts[1];
   for(let rem=dt;rem>1e-6;){
     const sub=min(rem,1/120),speed=mode==='intro'?pace(age-rem+sub):0;
     horse.x+=sub*speed;travel+=sub*speed;
     W.advanceMount(horse,sub,mode==='intro');rem-=sub;
   }
 }
 function draw(){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const dpr=min(2,devicePixelRatio||1,1450/w);
   if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
     canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
   }
   c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';
   const intro=mode==='intro',t=reduce?0:elapsed;
   const pull=intro?ease((age-2.8)/2.17):1;
   const wide=min(w/695,h/377),close=min(w/378,h/370);
   const reveal=intro?1-ease((age-.45)/1.31):0;
   const impact=!reduce&&mode==='strike'?sin(PI*clamp(age/.74)):0;
   const k=(1+.065*impact)*(close+(wide-close)*pull)+reveal*((w<h?min(w/338,h/364):min(w/308,h/167))-close);
   const base=(h*.55+128*k)*(1-reveal)+reveal*h*(w<h?.88:.84);
   const dx=171*pull;
   // Account for the moving center of the tracking shot in the ground texture.
   pen.scenery(w,h,k,base,travel*100+dx,t);
   if(intro&&mounts[1].ride.run>.15){
     c.save();c.translate(w/2+dx*k,base);c.scale(k,k);
     for(let i=0;i<12;i++){
       const life=(travel*.55+i*.379)%1;
       c.globalAlpha=(1-life)*.5*mounts[1].ride.run;
       pen.oval(70+life*225,-life*(13+i%4*6),5+life*23,2+life*11,'#fff1cb');
     }
     c.restore();
   }
   const parry=mode==='parry',hit=mode==='strike',miss=mode==='miss',reply=mode==='reply';
   const pulse=reduce?1:sin(PI*clamp(age/(parry?.46:.74)));
   const threat=mode==='ready',block=parry&&!signal?pulse:0,duck=parry&&signal?pulse:0;
   const strike=hit?pulse:0,wind=threat?(reduce?.68:.67+.095*sin(t*4)):0;
   const show=(n,x,a,b,q)=>{
     c.save();c.translate(w/2+x*k,base);c.scale((n?-1:1)*k,k);
     pen.rider(mounts[n],!!n,t,a,b,q);c.restore();
   };
   // The left rider waits at the pass as Red Hare approaches.
   if(pull>.15){
     const gap=intro?max(0,6.1*(brake+.62)-travel)*100:0;
     show(0,dx-342-gap+impact*36,strike,block,duck);
   }
   show(1,dx+impact*30-(parry||miss?pulse*33:0),parry||miss?pulse:signal?0:wind,reply?1:signal?wind:0,0);
   if(intro&&age<2.9){
     // A calligraphic seal stays out of the silhouette on either phone layout.
     const r=min(1,w/490,h/214);
     c.save();c.translate(10,h-9);c.scale(r,r);
     c.globalAlpha=1-ease((age-2.25)/.65);
     c.fillStyle='#761e17';c.fillRect(0,-31,129,31);
     c.strokeStyle=ivory;c.lineWidth=1;c.strokeRect(3,-28,123,25);
     c.fillStyle=ivory;c.font='bold 17px serif';c.fillText('赤兔馬 · 적토마',10,-10,109);c.restore();
   }
   if(!intro&&mode!=='end'){
     c.save();c.translate(w/2,base);c.scale(k,k);
     if(threat){
       c.strokeStyle='#ffeab9';c.lineWidth=8;
       c.beginPath();c.moveTo(119,signal?-283:-204);
       if(signal)c.quadraticCurveTo(5,-343,-110,-247);else c.lineTo(-96,-204);
       c.stroke();c.strokeStyle='#ab2517';c.lineWidth=5;c.setLineDash([12,9]);c.lineDashOffset=-t*45;c.stroke();c.setLineDash([]);c.fillStyle='#8a2016';c.beginPath();
       const y=signal?-247:-204;
       c.moveTo(-118,y);c.lineTo(-90,y-13);c.lineTo(-90,y+9);c.fill();
     }else if(reply){
       c.strokeStyle='#ffe9a3';c.lineWidth=5;c.beginPath();c.arc(62,-210,24+4*sin(5*t),0,PI*2);c.stroke();
     }else if((parry&&!signal||hit)&&!reduce){
       for(let i=0;i<13;i++){
         const a=i*2.4,r=(i%3+1)*14*pulse,x=hit?44:0;
         pen.line(i%2?ivory:gold,3,x+cos(a)*r,-195+sin(a)*r,x+cos(a)*r*1.8,-195+sin(a)*r*1.8);
       }
     }
     c.restore();
   }
   clock.style.transform='scaleX('+(actionMode()?clamp(1-age/clockTime()):1)+')';
 }
 function schedule(){
   if(!frame&&live()&&mode!=='end'&&(!reduce||challenge||!actionMode()))frame=requestAnimationFrame(loop);
 }
 function loop(now){
   frame=0;if(!live())return;
   if(last&&now-last<(actionMode()&&!challenge?66:19)){schedule();return;}
   const dt=last?min(actionMode()?.16:.42,(now-last)*.001):0;last=now;
   tick(dt);draw();schedule();
 }
 const redraw=()=>{last=performance.now();draw();schedule();};
 const obs=new ResizeObserver(()=>{if(d.open)draw();});obs.observe(canvas);
 function context(){
   covered=true;
   const panel=W.contextView(pass()+' · '+tr('Chapter 5','제5회'),[
     [tr('What happened','지금까지'),tr(foe+' is chasing '+scout+' toward the allied lines. '+hero+' has stepped in to help.',foe+'가 '+scout+'을 쫓자 '+hero+'가 길을 막습니다.')],
     [tr('Where','장소'),tr('At the pass east of Luoyang. '+foe+' rides '+steed+' (赤兔馬).','낙양 동쪽 호로관입니다. '+foe+'의 말은 적토마입니다.')],
     [tr('Your goal','목표'),tr('Play as '+hero+'. Block a straight thrust. Duck under a high sweep. Counter when the guard opens. Win three seals.',hero+'로 싸웁니다. 찌르기는 막고 휘두르기는 숙이세요. 빈틈에 반격해 인장 세 개를 모으세요.')],
     [tr('Practice and challenge','연습과 도전'),tr('Practice waits for you. Watch for a second attack before countering. In Challenge, answer before the bar empties. Three misses end the bout. Keys 1, 2, 3 also work.','연습은 기다려 줍니다. 반격하기 전에 두 번째 공격을 확인하세요. 도전은 시간이 끝나기 전에 누르세요. 세 번 놓치면 종료됩니다. 숫자 1, 2, 3도 쓸 수 있어요.')],
     [tr('In the novel','소설에서는'),tr('The two fight fifty bouts with no winner. Then '+name('關羽')+' and '+name('劉備')+' join in. The seals are just for this game.','두 장수는 오십 합을 겨루고도 승부를 내지 못합니다. 관우와 유비가 합류합니다. 인장은 게임에만 있습니다.')]
   ],()=>{covered=false;if(d.open)redraw();});
   W.contextArt(panel,c=>{c.width=canvas.width;c.height=canvas.height;c.getContext('2d').drawImage(canvas,0,0);});
 }
 d.act=k=>{
   if(covered)return;
   if(k==='context')return context();
   if(k==='title'){d.close();parent.close();if(document.querySelector('#modal.on')||!document.querySelector('#home.on'))location.assign(location.pathname+'?title=1');return;}
   if(k==='pause'&&mode!=='end'){paused=!paused;refresh();}
   else if(k==='skip'||k==='retry')reset(false,challenge);
   else if(k==='intro')reset(!reduce);
   else if(k==='switch')reset(false,!challenge);
   else if(['0','1','2'].includes(k))answer(+k);
   redraw();
 };
 d.addEventListener('keydown',e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
   if(['1','2','3'].includes(e.key)){e.preventDefault();d.act(String(+e.key-1));}
   else if(e.code==='KeyP'){e.preventDefault();d.act('pause');}
 });
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&mode!=='end'){paused=true;refresh();}
   else if(d.open)redraw();
 },{signal:events.signal});
 d.addEventListener('close',()=>{cancelAnimationFrame(frame);events.abort();obs.disconnect();});
 reset(!reduce);redraw();
};
})(window.WARFARE);
