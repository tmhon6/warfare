// Original chapter cinematics. One clock drives the light, weather and cloth.
// Mounted action and the bridge crossing use the same animation as the defense.
(function(W){
'use strict';
const {sin,cos,PI,min,max}=Math,clamp=t=>min(1,max(0,t)),L=W.local;
function glow(c,x,y,r,colour){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,colour);g.addColorStop(1,'rgba(255,240,209,0)');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function streamer(c,x,y,length,t,colour){
 c.save();c.translate(x,y);c.scale(length/95,length/95);
 const pulse=.67+.27*sin(t*1.6)+.08*sin(t*4.1);
 const path=(u,v)=>{
  const bend=u*tau*1.28-t*5.1+x;
  return [-88*u-3*u*sin(bend),u*(22-17*pulse)+u*(11*sin(bend)+6*sin(bend*.53))+v*(1-.68*u)];
 };
 c.beginPath();c.moveTo(0,0);
 for(let i=1;i<27;i++)c.lineTo(...path(i/26,0));
 for(let i=25;i>=0;i--)c.lineTo(...path(i/26,7+2*sin(i*.43)));
 c.closePath();c.fillStyle=colour;c.fill();c.strokeStyle='#16191db0';c.lineWidth=.8;c.stroke();
 c.beginPath();for(let i=0;i<26;i++)c.lineTo(...path(i/26,1.25));
 c.strokeStyle='#fff9';c.stroke();c.restore();
}
const tau=2*PI;
function leaves(c,t,amount=22){
 const gust=sin(t*1.33)+.32*sin(t*3.26);
 for(let j=0;j<amount;j++){
  const speed=39+(j*13%9)*9,phase=j*17.8;
  const x=825-((j*137.89+t*speed+gust*9)%880);
  const y=12+(j*919.1%375)+.11*(740-x)+22*sin(.014*x+phase-t*.6)+7*gust;
  // Protect the general's face and the open sky.
  if(x>120&&x<223&&y<184)continue;
  const size=.42+(j*97%11)*.093;
  c.save();c.translate(x,y);c.rotate(phase+t*1.74+.65*sin(t*2.9+phase));c.scale(size,size*sin(t*4.1+phase));
  c.fillStyle=j%5?'#1d1c1dd9':'#eee7d7cc';c.beginPath();c.moveTo(-7,0);
  c.quadraticCurveTo(-1,-5.7,7,.4);c.quadraticCurveTo(0,4,-7,0);c.fill();
  c.strokeStyle='#bbb5a666';c.lineWidth=.55;c.beginPath();c.moveTo(-6,0);c.lineTo(5,0);c.stroke();c.restore();
 }
}
function mist(c,t,Y,x0=230){
 c.save();c.beginPath();c.rect(x0,Y-32,768-x0,67);c.clip();
 for(let j=0;j<23;j++){
  const x=870-((j*133+t*(11+j%3*3))%885),y=Y+sin(j*1.9+t*.24)*10;
  c.save();c.translate(x,y);c.scale(1,.083+(j%3)*.014);glow(c,0,0,77+(j%7)*12,'rgba(245,244,238,.20)');c.restore();
 }
 c.restore();
}
function wind(c,t,progress){
 // Measured ridge line in the opening illustration's 768 × 512 art space.
 const u=progress??((t+5.6)%32)/32;
 const sx=201+452*u,sy=118-66*sin(PI*u);
 c.save();
 c.beginPath();c.moveTo(158,0);c.lineTo(705,0);
 for(const point of [[699,58],[661,50],[635,61],[609,89],[578,78],[551,93],[518,103],[489,91],[461,101],[423,92],[392,85],[375,93],[324,71],[298,81],[275,103],[221,109],[181,82]])c.lineTo(...point);
 c.closePath();c.clip();
 const shade=c.createLinearGradient(0,0,0,118);
 shade.addColorStop(0,'#14182056');shade.addColorStop(1,'#38465709');c.fillStyle=shade;c.fillRect(147,0,574,128);
 glow(c,sx,sy,96,'rgba(255,212,141,.69)');
 c.beginPath();c.arc(sx,sy,17,0,tau);c.fillStyle='#fffbe6';c.fill();
 c.strokeStyle='#fff3ccaa';c.lineWidth=1.6;c.stroke();
 for(let j=0;j<9;j++){
  const dx=850-(j*191+17*t)%797;c.save();c.translate(dx,36+(j*31%65));c.scale(1,.052);
  const grad=c.createRadialGradient(0,0,0,0,0,105);grad.addColorStop(0,'#76726f50');grad.addColorStop(1,'#77716b00');c.fillStyle=grad;c.fillRect(-105,-105,210,210);c.restore();
 }
 c.restore();
 c.save();c.globalAlpha=sin(PI*u)*.92;glow(c,sx,sy+22,155,'#ffeec652');
 c.translate(sx+18,sy+99);c.rotate(-.38);c.scale(.75,2.6);glow(c,0,0,94,'#fff3d857');c.restore();
 mist(c,t,161);mist(c,t+7,328,395);
 for(let j=0;j<5;j++){
  const x=738-((t*22+j*19)%545),y=116-17*sin(t*.5)+j*3.4+sin(j*34)*5;
  const flap=sin(5.6*t-j*1.9)*3;
  c.beginPath();c.moveTo(x-5,y+flap);c.quadraticCurveTo(x-3,y-1,x,y+1);
  c.quadraticCurveTo(x+3,y-2,x+5,y+flap);c.strokeStyle='#232324ce';c.lineWidth=1.35;c.stroke();
 }
 streamer(c,703,318,105,t,'#2c4145');streamer(c,430,294,54,t,'#36383c');
 streamer(c,44,91,68,t,'#334449');
 // Individual strands lift off the base of the white plume in the same gust.
 for(let j=0;j<9;j++){
  const y=132+sin(t*3.5-j*.17)*12+j*4.5;
  c.beginPath();c.moveTo(174,88+j*.45);c.bezierCurveTo(125,38+j*3,118,116+j*4,83,115+j*5);
  c.quadraticCurveTo(62,125+j*3,25,y);c.lineWidth=j%2?.85:1.35;c.strokeStyle=j%3?'#fffdf1cb':'#3d3c3b91';c.stroke();
 }
 leaves(c,t);
}
W.splashWind=el=>{
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 el.classList.add('breezy');el.append(canvas);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const epoch=performance.now();let last=-100,raf;
 function draw(now){
  if(!canvas.isConnected)return;
  if(!reduced.matches)raf=requestAnimationFrame(draw);
  if(!reduced.matches&&(now-last<31||el.closest(".nowShowing")||document.querySelector("dialog[open]")))return;
  last=now;
  const w=Math.max(1,Math.min(1740,Math.round(el.clientWidth*Math.min(2,devicePixelRatio))));
  if(canvas.width!==w){canvas.width=w;canvas.height=Math.round(w*2/3);}
  c.setTransform(canvas.width/768,0,0,canvas.height/512,0,0);c.clearRect(0,0,768,512);
  wind(c,reduced.matches?0:(now-epoch)/1000);
 }
 const change=()=>{cancelAnimationFrame(raf);draw(performance.now())};
 reduced.addEventListener('change',change);change();
 // Cancel immediately when a page turn removes this panel.
 const watch=new MutationObserver(()=>{if(!canvas.isConnected){cancelAnimationFrame(raf);watch.disconnect();reduced.removeEventListener('change',change);}});
 watch.observe(document.getElementById('folio'),{childList:true});
};
W.introButton=(host,id)=>{
 const button=document.createElement('button');button.className='filmStart';button.type='button';
 button.textContent=L('Watch intro','도입 영상','觀看序幕','序章を見る');
 button.setAttribute('aria-label',button.textContent);
 if(!id)button.innerHTML='<span>'+button.textContent+'</span>';
 button.onclick=()=>W.openFilm(id);host.append(button);
};
// Use the same full-resolution plates in the playable and offline editions.
let reel;
W.loadPlates=()=>reel??=Promise.all(['--plate','--mapFilm','--councilFilm'].map(async id=>{
 const probe=document.createElement('div');probe.className='ink'+id;document.body.append(probe);
 const image=new Image(),src=getComputedStyle(probe).backgroundImage;probe.remove();
 image.src=src.slice(4,-1).replace(/^["']|["']$/g,'');await image.decode();
 const mono=document.createElement('canvas');mono.width=image.width;mono.height=image.height;
 const pen=mono.getContext('2d');pen.filter='grayscale(100%)';pen.drawImage(image,0,0);return mono;
}));
function grainRoad(c,u,t){
 const route=[[116,421],[151,411],[183,397],[199,384],[209,363],[221,345],[245,339],[273,336],[301,330],[358,319],[373,309],[383,293],[401,285],[425,281],[466,281],[503,274],[530,257],[546,230],[570,220],[604,203],[624,177],[641,151],[671,131],[691,113]];
 const n=clamp(u*1.22)*(route.length-1),end=min(route.length-2,Math.floor(n));
 const x=route[end][0]+(route[end+1][0]-route[end][0])*(n-end);
 const y=route[end][1]+(route[end+1][1]-route[end][1])*(n-end);
 c.save();c.lineCap='round';c.lineJoin='round';c.beginPath();
 for(let i=0;i<=end;i++)c.lineTo(...route[i]);c.lineTo(x,y);
 c.lineWidth=6;c.strokeStyle='#171c21';c.stroke();c.lineWidth=2.35;c.strokeStyle='#95e6ed';c.stroke();
 c.beginPath();c.arc(x,y,7,0,tau);c.fillStyle='#141921';c.fill();c.beginPath();c.arc(x,y,4,0,tau);c.fillStyle='#cbfcff';c.fill();
 c.beginPath();c.arc(x,y,12+3*sin(6*t),0,tau);c.lineWidth=1.2;c.strokeStyle='#202429';c.stroke();c.restore();
}
function impact(c,t){
 const q=clamp(t/.86);
 if(q>=1)return;
 c.save();c.translate(338,245);c.globalAlpha=1-q;glow(c,0,0,143,'#fffdf2');
 for(let j=0;j<45;j++){
  const a=j*2.4,r=(15+410*q)*(.36+.62*Math.abs(sin(j*23)));
  c.strokeStyle=j%3?'#fffdf4':'#ffdda2';c.lineWidth=j%2?2.2:1;
  c.beginPath();c.moveTo(r*cos(a),r*sin(a)+q*q*65);c.lineTo((r+17)*cos(a),(r+17)*sin(a)+q*q*65);c.stroke();
 }
 c.restore();
}
const beats=[0,4.1,7.5,10.7,15];
W.filmLength=beats.at(-1);
W.chapterText=id=>{
 const titles=[L('The silent gate','고요한 성문','寂靜的城門','静かな城門'),L('The last crossing','마지막 다리','最後的渡口','最後の渡し')];
 const lines=[
  [L('Zhao Yun approaches the gate of Tianshui.','조운이 천수성에 다가간다.','趙雲奔向天水城門。','趙雲が天水の城門に迫る。'),
   L('Five thousand soldiers wait in the hills.','산속에는 군사 오천이 숨어 있다.','五千伏兵藏在山中。','山には五千の伏兵がいる。'),
   L('Jiang Wei has seen through the plan.','강유는 이미 계책을 간파했다.','姜維已經識破了計策。','姜維はすでに策を見抜いた。'),
   L('Now the two generals meet.','두 장수의 창이 맞부딪친다.','兩員大將短兵相接。','二人の武将の槍がぶつかる。')],
  [L('Ma Su has taken the high ground.','마속은 산 위에 진을 쳤다.','馬謖已在山頂紮營。','馬謖は山頂に陣を敷いた。'),
   L('Wang Ping fears losing the river.','왕평은 물길이 끊길까 걱정한다.','王平擔心水源被斷。','王平は水の道を断たれることを恐れる。'),
   L('Zhang He moves to cut off the road.','장합이 길을 막으러 온다.','張郃前來截斷糧道。','張郃が道を封じに来る。'),
   L('Can you get the carts across?','수레를 무사히 건너게 할 수 있을까?','你能護送糧車過橋嗎？','荷車を無事に渡せるか。')]
 ][id];
 const location=W.placeTitle(id?'Jieting':'Tianshui');
 const label=L('Chapter ','제','第','第')+(id?'95':'93')+L('','회','回','回')+'   /   '+location;
 const cue=id?['plan','start','march','drums']:['start','march','drums','steel'];
 return {title:titles[id],label,lines,cue};
};
W.makeFilm=async(id,canvas)=>{
 const [[gate,land,council]]=await Promise.all([W.loadPlates(),W.caravan.load()]),c=canvas.getContext('2d',{alpha:false});
 const {title,label,lines,cue}=W.chapterText(id);
 const sub=lines.map(line=>{
  const div=document.createElement('div');div.textContent=line;W.markNames(div);
  const walker=document.createTreeWalker(div,NodeFilter.SHOW_TEXT),parts=[];
  while(walker.nextNode()){
   const n=walker.currentNode;parts.push([n.data,n.parentElement.classList.contains('surname')]);
  }return parts;
 });
 const sheets=id?[council,council,land,council]:[gate,gate,gate,gate];
 const cuts=id?[1,0,0,2]:[0,3,1,2];
 // Source centre (x,y) and virtual lens at the beginning and end of each shot.
 const framing=id?[
 [372,218,1.05,419,188,1.22],[427,194,1.23,387,215,1.04],
 [302,272,1.24,400,224,1.02],[321,285,1.32,384,252,1.01]]:
 [[395,218,1.03,475,182,1.33],[389,264,1.03,464,228,1.26],
 [330,198,1.12,329,192,1.47],[340,240,1.45,384,229,1.02]];
 return {title,label,lines:lines.map(W.nameText),cue,draw(t,footage,clean=false){
  const k=t<4.1?0:t<7.5?1:t<10.7?2:3,dt=t-beats[k],u=clamp(dt/(beats[k+1]-beats[k]));
  const f=framing[k],s=!id&&k===3?.65*(1-Math.pow(1-u,18))+.35*u:u*(2-u);
  const z=f[2]+(f[5]-f[2])*s,x=f[0]+(f[3]-f[0])*s,y=f[1]+(f[4]-f[1])*s;
  c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
  c.fillStyle='#0e0f13';c.fillRect(0,0,1280,720);c.save();
  if(footage){c.drawImage(footage,0,0,1280,720);}
  else if(id&&(k>=2||k===0&&dt<1.8)){
   W.caravan.crossing(c,t,k===0?dt/1.8:u,k===3);
   leaves(c,t*1.23,11);
  }else if(!id&&(k===1||k===2&&dt>1.83||k===0&&dt<1.65)){
   const face=k===2,action=face?(dt-1.83)/1.37:k===0?dt/1.65:u;
   W.caravan.chase(c,t,action,face,k===0);
   leaves(c,t*3,24);
  }else{
  const source=sheets[k],cut=cuts[k],cols=source===land?1:2;
  const w=source.width/cols,h=source.height/cols;
  c.translate(640,360);c.scale(z*1280/768,z*1280/768);
  c.translate(-max(384/z,min(768-384/z,x)),-max(216/z,min(512-216/z,y)));
  c.drawImage(source,(cut%cols)*w+1,Math.floor(cut/cols)*h+1,w-2,h-2,0,0,768,512);
  if(!id&&k===0)wind(c,dt*1.3,.154+.45*u);
  else if(id&&k===2){mist(c,dt*2,98,0);grainRoad(c,u,t);}
  else{
   if(id&&k===3){mist(c,t,252,360);streamer(c,573,44,88,t,'#364a50');}
   if(!id&&k===3){
    impact(c,dt);
    // Slow the sparks after the clash. A silver glint follows each edge.
    c.save();c.globalAlpha=clamp((dt-.06)*3)*clamp((3.94-dt)*1.8);
    for(let j=0;j<30;j++){
     const h=.2+(j*29%43)/45,r=25+Math.sqrt(dt)*h*190,a=j*2.4;
     const X=348+r*cos(a),Y=261+r*sin(a)+15*dt*dt;
     c.strokeStyle=j%3?'#f7e7beaa':'#fffdf0';c.lineWidth=h*1.6;c.beginPath();
     c.moveTo(X,Y);c.lineTo(X+7*cos(a),Y+6*sin(a)+dt*3);c.stroke();
    }
    const d=clamp((dt-.68)/1.54);
    c.globalAlpha=sin(d*PI)*.9;glow(c,344+95*d,250-110*d,29,'#eafaff');
    c.restore();
   }
   const steam=id&&k<2?315:399;mist(c,t,steam,0);leaves(c,t*(id?1.1:2.5),id?13:31);
   if(!id&&k===2)glow(c,95,89,240,'#ffe6aa4d');
  }
  }
  c.restore();
  const vignette=c.createRadialGradient(640,310,180,630,290,780);
  vignette.addColorStop(0,'#09090a00');vignette.addColorStop(1,'#08080caf');c.fillStyle=vignette;c.fillRect(0,0,1280,720);
  if(!clean){
  const base=c.createLinearGradient(0,518,0,721);
  base.addColorStop(0,'#0b0c0f00');base.addColorStop(.68,'#0b0c0fa5');base.addColorStop(1,'#0b0c0f9d');
  c.fillStyle=base;c.fillRect(0,490,1280,231);
  c.save();c.globalAlpha=clamp(dt*5)*clamp((beats[k+1]-t)*5);
  if(k===0&&t<3.75){
   c.save();c.globalAlpha*=clamp((3.75-t)*2)*clamp((t-.19)*4);
   const shade=c.createRadialGradient(75,18,10,95,21,390);
   shade.addColorStop(0,'#0a0c0fe8');shade.addColorStop(1,'#0a0c0f00');
   c.fillStyle=shade;c.fillRect(0,0,490,414);
   c.shadowColor='#000';c.shadowBlur=5;c.font='400 46px Georgia,serif';c.fillStyle='#fffaf0';
   const title=W.brandFor();c.fillText(title.main,52,76);
   c.font='400 29px "Noto Serif CJK KR",serif';c.fillStyle='#f1e5ce';c.fillText(title.sub,55,118,366);
   c.restore();
  }
  const font=(size,bold)=> (bold?'700 ':'400 ')+size+'px Georgia,"Noto Serif CJK KR",serif';
  let px=44;
  const measure=()=>sub[k].reduce((n,[str,bold])=>{c.font=font(px,bold);return n+c.measureText(str).width},0);
  px=Math.min(px,px*1148/measure());let dx=(1280-measure())/2;
  c.fillStyle='#fffdf6';c.shadowColor='black';c.shadowBlur=5;
  for(const [text,bold] of sub[k]){c.font=font(px,bold);c.fillText(text,dx,655);dx+=c.measureText(text).width;}
  c.restore();
  }
  const fade=Math.max(clamp(1-t*2.8),clamp((t-14.32)/.68),k&&clamp(1-dt*6)*.43);
  c.fillStyle='rgba(10,10,12,'+fade+')';c.fillRect(0,0,1280,720);
  return k;
 }};
};
// The film temporarily occupies the illustration, so no new screen or player
// is needed. The same area and the same orders are restored at the end.
let session=null,includeCaptions=false;
try{includeCaptions=localStorage.getItem('tiger:cc')==='1';}catch{}
W.finishFilm=()=>session?.exit(false);
W.filmState=()=>session?.state();
W.filmSound=()=>session?.sound();
W.openFilm=(id,restore={})=>{
 const host=document.querySelector('#folio .artboard,#folio .defenseMap');
 if(!host)return;
 W.finishFilm();
 const folio=document.getElementById('folio'),button=folio.querySelector('.filmStart');
 const text=W.chapterText(id),next=W.placeTitle(id?'Tianshui':'Jieting');
 const pause=L('Pause','일시 정지','暫停','一時停止'),play=L('Play','재생','播放','再生');
 const cc=L('Captions','자막','字幕','字幕'),close=W.nav.back();
 const watch=document.createElement('div');watch.className='pictureShow';watch.setAttribute('role','group');watch.setAttribute('aria-label',text.title);
 const icon=(path)=>'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
 const startIcon=icon('<path d="M6 3v18l14-9Z" fill="currentColor"/>');
 const pauseIcon=icon('<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/>');
 watch.innerHTML='<video playsinline webkit-playsinline disablepictureinpicture preload="auto" aria-hidden="true"></video>'+
  '<div class="spoken" hidden></div><div class="filmActions">'+
  '<button data-pause></button><button data-cc aria-label="'+cc+'">CC</button>'+
  '<button data-next>'+next+icon('<path d="m9 5 7 7-7 7" stroke="currentColor" stroke-width="2" fill="none"/>')+'</button>'+
  '<button class="sheetClose" data-stop aria-label="'+close+'">'+close+'</button></div><progress max="15" value="0"></progress>';
 const $=sel=>watch.querySelector(sel),video=$('video'),toggle=$('[data-pause]'),spoken=$('.spoken');
 let finished=false,paused=!!restore.paused,clock=restore.at||0,ink=null,raf=0,hide=0,loading=0,cut=-1,epoch=0,previous=-1,alternate=false;
 // The drawn fallback uses the chapter's score too, without starting the
 // strategy screen's repeating music. Its audio follows the same film clock.
 let fallbackTrack;
 function syncTrack(){
  if(!fallbackTrack)return;
  fallbackTrack.muted=!W.sound;
  if(finished||paused){fallbackTrack.pause();return;}
  if(Math.abs(fallbackTrack.currentTime-clock)>.09)fallbackTrack.currentTime=clock;
  if(fallbackTrack.paused)fallbackTrack.play().catch(()=>{});
 }
 const keyboard=document.activeElement===button&&button.matches(':focus-visible');
 host.classList.add('nowShowing');host.append(watch);folio.classList.add('watching');
 if(button)button.hidden=true;
 const observe=new MutationObserver(()=>{if(!watch.isConnected)exit(false)});
 observe.observe(folio,{childList:true,subtree:true});
 function exit(focus=true){
  if(finished)return;
  finished=true;syncTrack();observe.disconnect();clearTimeout(hide);clearTimeout(loading);cancelAnimationFrame(raf);
  video.onerror=video.onplaying=video.onended=null;
  video.onloadeddata=video.onloadedmetadata=null;video.pause();video.removeAttribute('src');video.load();
  document.removeEventListener('keydown',keys);document.removeEventListener('visibilitychange',visibility);
  window.removeEventListener('pagehide',leaving);
  watch.remove();host.classList.remove('nowShowing');
  if(session?.exit===exit){session=null;folio.classList.remove('watching');}
  if(button?.isConnected){button.hidden=false;if(focus&&keyboard)button.focus({preventScroll:true});}
 }
 function wake(){
  if(finished)return;
  watch.classList.remove('quiet');clearTimeout(hide);
  if(!paused)hide=setTimeout(()=>{if(!watch.querySelector('button:focus-visible'))watch.classList.add('quiet')},1550);
 }
 function syncButton(){
  toggle.setAttribute('aria-label',paused?play:pause);toggle.innerHTML=paused?startIcon:pauseIcon;
  watch.classList.toggle('held',paused);wake();
 }
 function captions(){
  $('[data-cc]').setAttribute('aria-pressed',String(includeCaptions));
  spoken.hidden=!includeCaptions;
 }
 function showText(){
  const k=clock<4.1?0:clock<7.5?1:clock<10.7?2:3;
  if(k===cut)return;
  cut=k;spoken.textContent=text.lines[k];W.markNames(spoken);
  if(ink)syncTrack();
 }
 const advance=now=>{
  if(finished||paused||!watch.isConnected)return;
  clock=ink?Math.min(15,(now-epoch)/1000):video.currentTime;
  if(clock>=15||(!ink&&video.ended)){exit();return;}
  if(now-previous>31){
   if(ink)ink.draw(clock,null,true);
   previous=now;$('progress').value=clock;showText();
  }
  raf=requestAnimationFrame(advance);
 };
 function run(){
  if(finished)return;
  cancelAnimationFrame(raf);clearTimeout(loading);
  watch.dataset.film=ink?'ink':id?'3d':'ride';
  if(!paused){epoch=performance.now()-clock*1000;raf=requestAnimationFrame(advance);}
  else if(ink)ink.draw(clock,null,true);
  showText();syncTrack();wake();
 }
 async function fallback(){
  if(finished||alternate)return;
  alternate=true;clearTimeout(loading);cancelAnimationFrame(raf);
  video.pause();video.hidden=true;video.onplaying=video.onerror=null;
  if(W.filmTracks){
   fallbackTrack=new Audio(W.filmTracks[id]);fallbackTrack.volume=.84;
   fallbackTrack.onloadedmetadata=()=>{if(!finished&&ink)syncTrack();};
  }
  const c=document.createElement('canvas');c.width=1280;c.height=720;watch.prepend(c);
  try{ink=await W.makeFilm(id,c);if(!finished)run();}
  catch{if(!finished){watch.dataset.film='error';spoken.textContent=L('Film unavailable','영상을 열 수 없습니다','無法播放','再生できません');spoken.hidden=false;paused=true;toggle.hidden=true;wake();}}
 }
 function startMedia(){
  if(finished||paused)return;
  if(ink)return run();
  video.play().catch(e=>{
   if(finished||paused||alternate)return;
   if(!video.muted&&e.name==='NotAllowedError'){video.muted=true;video.play().catch(()=>{if(!paused)fallback()});}
   else if(e.name==='NotAllowedError'){paused=true;syncButton();}
   else if(e.name!=='AbortError')fallback();
  });
 }
 function switchPause(){
  paused=!paused;
  if(paused){video.pause();syncTrack();cancelAnimationFrame(raf);clearTimeout(loading);}
  else{video.muted=!W.sound;startMedia();}
  syncButton();
 }
 function keys(e){
  if(e.key==='Escape'){e.preventDefault();exit();}
  if(e.key===' '&&[folio,watch,host,document.body].includes(document.activeElement)){e.preventDefault();switchPause();}
 }
 function visibility(){if(document.hidden&&!paused)switchPause();}
 function leaving(){exit(false);}
 session={exit,state:()=>({id,at:clock,paused}),sound:()=>{video.muted=!W.sound;syncTrack();}};
 document.addEventListener('keydown',keys);document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',leaving);
 watch.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')wake()});
 watch.addEventListener('focusin',wake);watch.addEventListener('focusout',wake);
 watch.onclick=e=>{if(!e.target.closest('button'))switchPause();};
 toggle.onclick=switchPause;
 $('[data-cc]').onclick=()=>{includeCaptions=!includeCaptions;captions();wake();try{localStorage.setItem('tiger:cc',includeCaptions?'1':'0')}catch{}};
 $('[data-stop]').onclick=()=>exit();
 $('[data-next]').onclick=()=>{exit(false);W.openFilm(1-id);};
 W.silence();captions();syncButton();
 if(keyboard)toggle.focus({preventScroll:true});
 video.muted=!W.sound||!navigator.userActivation?.isActive;video.volume=.84;
 video.onerror=fallback;video.onended=()=>exit();video.onplaying=run;
 video.onloadedmetadata=()=>{if(clock>0)video.currentTime=clock;};
 video.onloadeddata=()=>{if(paused&&!alternate)run();};
 video.src=document.getElementById(id?'crossingMotion':'gateMotion').content;
 loading=setTimeout(()=>{if(!finished&&!paused&&video.readyState<2)fallback();},7500);
 if(paused)video.load();else startMedia();
};
})(window.WARFARE);
