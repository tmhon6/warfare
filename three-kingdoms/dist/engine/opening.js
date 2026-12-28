// A wind crossing the pass. Birds and leaves are animated
// independently of the ink plate. Stop drawing whenever the scene is covered.
(function(W){
 'use strict';
 const {cos,sin,PI}=Math;
 // Original brush lettering for 三國志. Keep the actual text in the heading
 // for readers and leave the moving wind independent of the still painting.
 W.titleInk=()=>`<svg class="brushTitle" aria-hidden="true" viewBox="0 0 390 129" fill="currentColor">
 <defs><filter id="dryedge" x="-5%" y="-10%" width="110%" height="120%" color-interpolation-filters="sRGB">
   <feTurbulence type="fractalNoise" baseFrequency=".51" numOctaves="3" seed="23" result="fibres"/>
   <feDisplacementMap in="SourceGraphic" in2="fibres" scale="2.2" xChannelSelector="R" yChannelSelector="G"/>
 </filter></defs>
 <g filter="url(#dryedge)">
 <g transform="rotate(-4 56 64)">
  <path d="M21 31Q45 33 74 23Q81 20 93 29L94 32Q92 34 79 34L39 40Q26 41 21 31M30 58Q49 59 69 52Q75 50 85 58L82 61L51 65L44 65L47 66Q37 68 30 58M4 91Q20 93 45 88L83 83L98 80Q110 82 119 93Q120 97 114 98C83 91 50 96 26 101Q11 104 4 91"/>
  <path d="M15 89L76 82L46 87M42 102L90 96L80 96M31 32L73 23L64 27M48 70L63 66L70 66Z"/>
 </g>
 <g transform="translate(122 5) skewX(-3)">
  <path d="M10 17Q18 15 26 23L23 85Q25 103 19 111Q13 111 11 92L13 43Q13 24 10 17M17 19Q38 19 91 10L97 7Q107 9 116 20Q110 27 111 54L112 95Q110 113 104 116L94 102L79 98L93 98Q99 98 99 88L100 21Q95 17 54 23L25 28ZM21 94L91 86L99 94L24 102Z"/>
  <path d="M27 42L74 34Q80 32 91 37L89 40L39 48Q33 48 27 42M28 53L36 55L47 51L55 55L52 66L36 70L34 73Q31 71 28 53M36 60L37 65L45 63L46 57Z" fill-rule="evenodd"/>
  <path d="M27 77L58 67Q56 73 36 84Q30 84 27 77M50 26Q57 23 63 29Q61 48 71 63L83 74L90 59L92 79Q94 87 88 87Q69 81 59 56L53 32ZM78 46Q85 47 86 52Q77 70 47 85L43 84Q65 68 78 46M72 24L84 25Q92 35 82 33ZM15 42L10 79L12 49M107 40L114 83L111 47Z"/>
 </g>
 <g transform="translate(239 3) rotate(-5 60 60)">
  <path d="M13 38Q46 36 91 26Q102 24 108 33L106 36L71 38L29 46Q19 46 13 38M47 10Q56 6 66 13L61 55L51 56Q56 19 47 10M28 58Q52 57 76 51Q84 49 92 57L90 60Q63 59 42 65Q36 66 28 58M19 74Q22 91 10 102Q3 102 6 92ZM32 75Q42 76 42 83C48 100 67 98 83 95L89 78L92 94L98 100C93 110 49 115 38 99Q34 91 32 75M52 68Q73 71 70 83Q64 91 52 68M88 66Q111 69 114 84Q108 94 101 83ZM28 39L84 25L61 33M80 109L59 113L54 111M52 15L48 48L49 28Z"/>
 </g>
 <g transform="translate(358 72) rotate(4)" fill="#a32a1c">
  <path d="M1 0L25 1L26 36L0 35Z"/>
  <path fill="none" stroke="#f3e8d0" stroke-width="1.1" d="M3 2L23 3L24 33L2 33Z"/>
  <text x="13" y="25" font-family="serif" text-anchor="middle" font-size="18" fill="#f3e8d0">虎</text>
 </g>
 </g></svg>`;
 function flock(c,w,h,t,phone){
   const x0=((t*.014+.34)%1.45-.14)*w;
   const y0=(phone?.255:.23)*h+Math.sin(t*.51)*7;
   for(let j=0;j<8;j++){
     const x=x0-(phone?12:19)*j,y=y0+(j%2?6:-4)*j;
     if(x>(phone?.25:.5)*w||y<35)continue;
     c.save();c.translate(x,y);c.scale(1-j*.07,1-j*.07);
     const wing=Math.sin(t*4-j*1.28)*5;
     c.beginPath();c.moveTo(-10,-wing-1);c.quadraticCurveTo(-3,-4,0,0);
     c.quadraticCurveTo(5,-5,11,-wing);c.quadraticCurveTo(6,-wing,0,2);
     c.quadraticCurveTo(-4,-wing+1,-10,-wing-1);
     c.fillStyle='#1c1916ab';c.fill();c.restore();
   }
 }
 function stage(canvas,t){
   const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(2,devicePixelRatio,1700/w);
   if(!w||!h)return;
   if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);}
   const c=canvas.getContext('2d'),phone=w<=h,base=phone?h*.55:h;
   c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);
   const start=1-Math.pow(1-Math.min(1,t/2.7),3);
   flock(c,w,h,t,phone);
   const gust=14*sin(t*.91)+11*sin(t*1.4);
   for(let j=0;j<28;j++){
    const a=.38+(j*17%11)*.088;
    const x=(j*457.7+(t*91+gust)*a+start*285*a)%(w+90)-45;
    const y=base*(.025+(j*37%101)*.009)+sin(t*1.6+j+x*.009)*18+.027*x;
    if(!phone&&x<w*.48||phone&&y>base*.91)continue;
    const vis=Math.min(1,phone?1:(x/w-.48)*8);
    if(Math.abs(x/w-(phone?.5:.735))<(phone?.19:.095)&&y<.6*base)continue;
    c.save();c.translate(x,y);c.rotate(j+2.1*t+.9*sin(t*1.4+j));c.scale(a*(1+base/1200),a*sin(j+4*t));c.globalAlpha=vis*.78;
    c.fillStyle=j%4===0?'#bd7230':j%4===2?'#1c1916':'#a32a1c';
    c.beginPath();c.moveTo(-9,0);c.quadraticCurveTo(0,-7,8,.4);c.quadraticCurveTo(1,3,-9,0);c.fill();c.restore();
   }
 }
 W.openingWind=holder=>{
   if(holder.querySelector('canvas'))return;
   const canvas=document.createElement('canvas'),root=holder.closest('#home'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
   holder.replaceChildren(canvas);
   root.nameSample=()=>W.scenarios['three-kingdoms'].generals.find(g=>g.id==='zhangfei')?.name;
   let id=0,time=0,last=0;
   function frame(now){
     if(!root.classList.contains('on')||document.hidden||reduce.matches||document.querySelector('#modal.on,dialog[open]')){last=0;id=0;return;}
     if(now-last>32){time+=last?Math.min(100,now-last)*.001:.01;last=now;stage(canvas,time);}
     id=requestAnimationFrame(frame);
   }
   function update(){
     if(reduce.matches){canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);}
     else if(!id)frame(performance.now());
   }
   const obs=new MutationObserver(update);
   for(const n of [root,document.getElementById('modal')])obs.observe(n,{attributes:true,attributeFilter:['class']});
   obs.observe(document.body,{childList:true});
   document.addEventListener('visibilitychange',update);reduce.addEventListener('change',update);
   update();
 };
})(window.WARFARE);
