// Slow painting in small steps. A painter is written as a generator that
// yields often; it can be run to the end at once, in quiet moments behind the
// menus, or under the loading screen with the progress shown.
(function(W){
'use strict';
W.drain=gen=>{for(;;){const s=gen.next();if(s.done)return s.value}};
// Share of the whole taken by each part. fn* yields any number of times.
W.part=function*(gen,from,to,n,say){
  let i=0;for(;;){const s=gen.next();if(s.done){yield {at:to,say};return s.value}yield {at:from+(to-from)*(1-Math.exp(-2.2*++i/n)),say}}
};
W.stage=function(gen){
  let hurry=false,stop=false,timer=0,at=0,say=null,listen=null,finish,fail,over=false;
  const promise=new Promise((a,b)=>{finish=a;fail=b});promise.catch(()=>{});
  const turn=deadline=>{
    timer=0;if(stop||over)return;
    const t=performance.now(),room=hurry?26:Math.max(4,Math.min(12,deadline?.timeRemaining?.()||6));
    try{do{const s=gen.next();if(s.done){over=true;at=1;listen?.(1,say);return finish(s.value)}if(s.value){at=Math.max(at,s.value.at);say=s.value.say||say}}while(performance.now()-t<room)}
    catch(e){over=true;console.error('loading',e);return fail(e)}
    listen?.(at,say);plan();
  };
  // Leave a frame for the progress bar between turns.
  const plan=()=>{if(hurry&&!document.hidden){requestAnimationFrame(()=>{timer=setTimeout(turn,0)})}
    else if(!hurry&&window.requestIdleCallback)timer=-requestIdleCallback(turn,{timeout:900});else timer=setTimeout(turn,hurry?16:60)};
  plan();
  return {promise,get at(){return at},get done(){return over},
    rush(fn){listen=fn;fn?.(at,say);if(hurry||over)return promise;hurry=true;if(timer<0)cancelIdleCallback(-timer);else clearTimeout(timer);plan();return promise},
    cancel(){stop=true}};
};
// The loading screen: one bar from the first tap to the finished map.
let box,shown=0,base=0;
W.loading={
  show(){
    if(!box){box=document.createElement('div');box.id='mapLoad';box.setAttribute('role','progressbar');box.setAttribute('aria-valuemin','0');box.setAttribute('aria-valuemax','100');box.innerHTML='<div><b></b><span></span><i><u></u></i></div>';document.documentElement.append(box)}
    clearTimeout(box.timer);if(box.hidden!==false||box.classList.contains('gone')){shown=base=0}box.hidden=false;box.classList.remove('gone');this.set(shown);
  },
  // Later stages continue from where the last one stopped.
  from(v){base=Math.max(shown,v||0)},
  set(v,say){
    shown=Math.max(shown,base+(1-base)*v);const n=Math.round(shown*100),ko=W.ui==='ko',text=say?(ko?say[1]:say[0]):box.say||(ko?'지도를 펼치는 중':'Unrolling the map');box.say=text;
    box.querySelector('b').textContent=text;box.querySelector('span').textContent=n+'%';box.querySelector('u').style.transform='scaleX('+shown+')';box.setAttribute('aria-valuenow',n);box.setAttribute('aria-label',text);
  },
  hide(){if(!box||box.hidden)return;this.set(1);box.classList.add('gone');box.say='';box.timer=setTimeout(()=>{box.hidden=true},380)},
  get open(){return !!box&&!box.hidden&&!box.classList.contains('gone')}
};
})(window.WARFARE);
