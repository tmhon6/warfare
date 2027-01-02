// How much detail this device can draw. The first guess comes from its memory
// and processor, never from the width of the screen. After that the time each
// moving frame takes decides: slow frames step down at once, and a device that
// stays smooth may try one step more. 0 is light, 1 is good, 2 is full.
(function(W){
'use strict';
const KEY='warfare:strategy:detail:2',DAY=864e5,SLOW=24,SMOOTH=18;
const memory=navigator.deviceMemory,cores=navigator.hardwareConcurrency||8;
const touch=matchMedia('(pointer: coarse)').matches;
function guess(kind){
  // Safari does not report memory and understates the processor.
  if(memory===undefined&&touch)return 1;
  if(kind==='map')return memory<=4||cores<=4?0:2;
  return memory<=4?1:2;
}
let all={},last;
try{const old=JSON.parse(localStorage.getItem(KEY));if(old&&typeof old==='object')all=old}catch(e){}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(all))}catch(e){/* private mode: measure again next time */}};
function entry(kind){
  const e=all[kind],ok=e&&[0,1,2].includes(e.level)&&[0,1,2].includes(e.top)&&Date.now()-e.at<2*DAY;
  // A hot phone is slow for a while, so an old reading is not kept for good.
  return ok?e:all[kind]={level:guess(kind),top:memory<=4?1:2,at:Date.now()};
}
W.detail={
  level:kind=>entry(kind).level,
  // Feed it the length of each moving frame in milliseconds. It answers -1 or 1
  // when the level has just changed, and 0 otherwise.
  watch(kind){
    let times=[],sum=0,skip=8,smooth=0;
    const step=(e,by)=>{
      e.level+=by;if(by<0)e.top=e.level;
      e.at=Date.now();skip=8;smooth=0;keep();show();return by;
    };
    return ms=>{
      if(!(ms>0)||ms>1500)return 0;             // back from another tab
      if(skip){skip--;return 0}                 // the first frames still build their shaders
      times.push(ms);sum+=ms;
      // Thirty frames, or sooner when they crawl.
      if(times.length<30&&!(sum>2500&&times.length>7))return 0;
      const mid=times.sort((a,b)=>a-b)[times.length>>1],e=entry(kind);times=[];sum=0;
      last={kind,mid};show();
      if(mid>SLOW){smooth=0;return e.level?step(e,-1):0}
      smooth=mid<SMOOTH?smooth+1:0;
      return smooth>=3&&e.level<e.top?step(e,1):0;
    };
  },
  // Dots drawn per point of the screen.
  ratio(kind,w,h){
    const real=window.devicePixelRatio||1,level=entry(kind).level,area=Math.max(1,w*h);
    if(kind==='map')return !level?Math.min(real,1.5):level===1||!touch?Math.min(real,2):Math.min(real,3,Math.max(2,Math.sqrt(3e6/area)));
    const most=!level?[2,9e5]:level===1?[2.25,134e4]:touch?[2.75,26e5]:[2.25,21e5];
    return Math.min(Math.max(1.25,real),most[0],Math.sqrt(most[1]/area));
  }
};
// Add ?speed to the address to see what was measured, for testing on a phone.
let sign;
function show(){
  if(!/[?&]speed\b/.test(location.search))return;
  if(!sign){
    sign=document.createElement('div');sign.setAttribute('aria-hidden','true');
    sign.style.cssText='position:fixed;left:50%;top:env(safe-area-inset-top,0);transform:translateX(-50%);z-index:99999;padding:2px 8px;background:#1c1712d9;color:#f6ecd6;font:12px/1.4 sans-serif;pointer-events:none;white-space:nowrap';
  }
  (document.fullscreenElement||document.body).append(sign);
  const {kind,mid}=last;
  sign.textContent=(kind==='map'?'Map':'Battle')+' · detail '+(entry(kind).level+1)+' of 3 · '+Math.round(1000/mid)+' frames a second';
}
})(window.WARFARE);
