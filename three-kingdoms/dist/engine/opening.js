// A wind crossing the pass. The standards, birds and leaves are animated
// independently of the ink plate. Stop drawing whenever the scene is covered.
(function(W){
 'use strict';
 const {cos,sin,PI}=Math;
 function flag(c,x,y,k,t,seed){
  c.save();c.translate(x,y);c.scale(k,k);c.rotate(.055*sin(seed));
  c.fillStyle='#090c0e';c.fillRect(-1.8,-119,3.6,121);
  c.beginPath();c.moveTo(-3,-116);c.lineTo(0,-132);c.lineTo(3,-116);c.fill();
  const edge=(u,v)=>[u*(58+5*sin(t*2+seed))+4*v,-113+v*(29+8*(1-u))+u*(9+6*sin(6*u-4*t+seed+v*.65)+4*sin(12*u-6*t+seed))];
  c.beginPath();c.moveTo(0,-113);
  for(let j=1;j<=24;j++)c.lineTo(...edge(j/24,0));
  c.lineTo(...edge(.72,.48));
  for(let j=24;j>=0;j--)c.lineTo(...edge(j/24,1));
  c.closePath();c.fillStyle=seed%5?'#191b1e':'#66332a';c.fill();c.strokeStyle='#0c0e11';c.lineWidth=1.4;c.stroke();
  c.beginPath();c.moveTo(0,-110);for(let j=0;j<22;j++)c.lineTo(...edge(j/24,.08));c.strokeStyle='#e2c38e8a';c.stroke();c.restore();
 }
 function stage(canvas,t){
   const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(2,devicePixelRatio,1700/w);
   if(!w||!h)return;
   if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);}
   const c=canvas.getContext('2d'),phone=w<h*.94,base=phone?h*.55:h;
   c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);
   const start=1-Math.pow(1-Math.min(1,t/2.7),3);
   c.save();
   if(!phone){c.beginPath();c.rect(w*.52,0,w*.48,h);c.clip();}
   for(let i=0;i<15;i++){
     const x=((i*.267+t*.009)%1.2-.09)*w,y=base*(phone?.96:1.035)+base*(1-start)*.17;
     const k=base*(.00055+.0013*(i*7%11)/11);
     flag(c,x,y,k,t,i);
   }
   const shade=c.createLinearGradient(0,base*.77,0,base);
   shade.addColorStop(0,'#12131400');shade.addColorStop(1,phone?'#121314':'#0a0c0ed1');
   c.fillStyle=shade;c.fillRect(0,.77*base,w,.23*base);c.restore();
   const gust=14*sin(t*.91)+11*sin(t*1.4);
   for(let j=0;j<39;j++){
    const a=.38+(j*17%11)*.088;
    const x=(j*457.7+(t*91+gust)*a+start*285*a)%(w+90)-45;
    const y=base*(.025+(j*37%101)*.009)+sin(t*1.6+j+x*.009)*18+.027*x;
    if(!phone&&x<w*.48||phone&&y>base*.91)continue;
    const vis=Math.min(1,phone?1:(x/w-.48)*8);
    if(Math.abs(x/w-(phone?.32:.687))<(phone?.19:.095)&&y<.6*base)continue;
    c.save();c.translate(x,y);c.rotate(j+2.1*t+.9*sin(t*1.4+j));c.scale(a*(1+base/1200),a*sin(j+4*t));c.globalAlpha=vis*.91;
    c.fillStyle=j%4===0?'#d89746':j%4===2?'#13141a':'#e6dac3';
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
