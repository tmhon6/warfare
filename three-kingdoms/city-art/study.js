/* Disposable inspection rig for art review. No campaign camera or save access. */
(async function (W,T) {
  'use strict';
  const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s);
  const notice=$('#notice'),panel=$('output'),canvas=$('canvas'),slider=$('input');
  try {
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
    const camera=new T.PerspectiveCamera(45,1,.6,2800),scene=new T.Scene();
    await Promise.all([W.biomes,W.landmarks].map(a=>a.decode()));
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
    let district,city,position=.5,goal=.5,turn=0,aspect;
    let frame=0,previous=0,flight=null,ratio,maxRatio,budget=W.motionBudget();
    function label(){
      slider.value=Math.round(position*1000);
      for(const b of all('[data-view]')) b.setAttribute('aria-pressed',Math.abs(+b.dataset.view-goal)<.24);
    }
    function paint(){
      const u=position, t=city==='xiangyang',scale=t?1:1.12;
      const pitch=1.28-1.25*u-.117*u**6;
      const dist=scale*450*Math.pow((t?50:62)/450,u);
      // The axes never turn through north when the player visits or reverses.
      const az=turn*(1-.78*u**6)+(t?.28:-.155)*(1-u);
      const z=-(t?69:96)*(1-u),y=2+(t?9:12)*u**2;
      camera.position.set(Math.sin(az)*dist*Math.cos(pitch),y+dist*Math.sin(pitch),z+Math.cos(az)*dist*Math.cos(pitch));
      camera.lookAt(0,y,z);
      district.update(dist);renderer.render(scene,camera);
    }
    function size() {
      const w=canvas.clientWidth,h=canvas.clientHeight;
      aspect=w/h;camera.aspect=aspect;
      camera.fov=2*Math.atan(Math.max(.414,.38/aspect))*180/Math.PI;
      camera.updateProjectionMatrix();
      maxRatio=Math.min(devicePixelRatio||1,Math.sqrt(3400000/(w*h)));
      ratio=maxRatio;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
      previous=0;budget=W.motionBudget();
      if(district)request();
    }
    // Only sustained motion counts. Do not count asset loading or idle time.
    function showStats(){
      const r=renderer.info.render;
      const note=budget.fps?budget.fps+' fps · '+Math.round(100*budget.scale)+'% while moving':'Zoom to sample frames';
      panel.textContent=note+' · '+r.calls+' draws · '+r.triangles.toLocaleString('en')+' triangles';
    }
    function resolution(scale){
      const next=maxRatio*scale;
      if(Math.abs(next-ratio)>.001){
        ratio=next;renderer.setPixelRatio(ratio);
      }
    }
    function render(now){
      frame=0;
      if(flight){
        const t=clamp((now-flight.start)/flight.ms);
        position=flight.from+(goal-flight.from)*t*t*(3-2*t);
        if(t===1)flight=null;
        label();
      }
      const moving=!!flight||pointers.size>0;
      if(moving&&previous)budget.step(now-previous);
      previous=moving?now:0;
      resolution(moving?budget.scale:1);
      paint();
      if(!panel.hidden)showStats();
      if(flight)request();
    }
    function request(){if(!frame)frame=requestAnimationFrame(render)}
    function move(to,animate=false){
      goal=clamp(to);flight=null;
      if(animate&&!reduce.matches){
        flight={start:performance.now(),ms:450+Math.abs(position-goal)*1100,from:position};
      }else position=goal;
      label();request();
    }
    function choose(id){
      if(id===city)return;
      city=id;district?.dispose();district=W.cityStudy(T,W.cityPlates[id],W);
      scene.add(district.group);previous=turn=0;budget=W.motionBudget();
      for(const b of all('[data-town]'))b.setAttribute('aria-pressed',b.dataset.town===id);
      move(position);
    }
    for(const b of all('[data-town]'))b.onclick=()=>choose(b.dataset.town);
    for(const b of all('[data-view]'))b.onclick=()=>move(+b.dataset.view,true);
    slider.oninput=()=>move(+slider.value/1000);
    $('#stats').onclick=()=>{
      panel.hidden=!panel.hidden;$('#stats').setAttribute('aria-expanded',!panel.hidden);
      showStats();
    };
    function toggle(){document.body.classList.toggle('clean')}
    $('#hide').onclick=()=>{toggle();canvas.focus()};
    const pointers=new Map();
    let before,origin,tapped;
    function separation(){
      const [a,b]=pointers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    }
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
      tapped=pointers.size===1;origin=e;
      if(pointers.size===2)before=separation();
    };
    canvas.onpointermove=e=>{
      const old=pointers.get(e.pointerId);if(!old)return;
      pointers.set(e.pointerId,e);
      if(Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>5)tapped=false;
      if(pointers.size===1&&!tapped){
        turn=clamp(turn-(e.clientX-old.clientX)*.004,-.73,.73);
        move(position+(old.clientY-e.clientY)/canvas.clientHeight*.92);
      }else if(pointers.size===2){
        const d=separation();if(d>5&&before>5)move(position+Math.log(d/before)*.45);before=d;
      }
    };
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      if(!pointers.delete(e.pointerId))return;
      if(!pointers.size)request();
      if(tapped&&e.type==='pointerup')toggle();
      tapped=false;
    };
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();move(goal-clamp(e.deltaY*(e.deltaMode?16:1)*.00092,-.17,.17),true);
    },{passive:false});
    canvas.onkeydown=e=>{
      if(e.key==='Escape')document.body.classList.remove('clean');
      if(['ArrowUp','ArrowDown','+','-'].includes(e.key))move(goal+(['+','ArrowUp'].includes(e.key)?.1:-.1),true);
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        turn=clamp(turn+(e.key==='ArrowLeft'?-.09:.09),-.73,.73);request();
      }
    };
    window.addEventListener('resize',size);
    canvas.addEventListener('webglcontextrestored',request);
    size();choose('xiangyang');notice.hidden=true;
  }catch(e){
    notice.textContent='The 3D view could not start. Open in a browser with WebGL enabled. '+e.message;
    console.error(e);
  }
})(window.WARFARE,window.THREE);
