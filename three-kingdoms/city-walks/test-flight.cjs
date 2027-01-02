// node test-flight.cjs — exercise the actual view controller with a synthetic
// animation clock. These are trajectory checks, not a device FPS benchmark.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
const T=global.THREE={...require('./dist/lib/three.min.js')};
const classes=new Set(['preparing']),nodes=new Map(),listeners={},noop=()=>{};
const node=id=>{
  if(!nodes.has(id))nodes.set(id,{
    style:{},dataset:{},hidden:id==='#skip'||id==='output',textContent:'',
    setAttribute:noop,addEventListener:noop,clientWidth:390,clientHeight:844
  });
  return nodes.get(id);
};
const buttons=[0,.36,.72,1].map(view=>({dataset:{view},setAttribute:noop}));
const cities=['xiangyang','luoyang'].map(town=>({dataset:{town},setAttribute:noop}));
global.document={body:{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}},
  querySelector:node,querySelectorAll:q=>q==='[data-view]'?buttons:cities,
  addEventListener:(k,f)=>listeners[k]=f};
const reduce={matches:false};
global.addEventListener=(k,f)=>listeners[k]=f;
global.matchMedia=()=>reduce;
global.devicePixelRatio=2.75;
global.setTimeout=()=>0;
let gateX,gateSpeed,gateY,vertical,landmark,actorX,actorSpeed;
let pending=[],index=0,time=100,step=1000/60,frame,visibleBirds=0;
global.requestAnimationFrame=f=>{pending.push(f);return ++index};
const tick=async(ms=step)=>{
  time+=ms;
  const jobs=pending;pending=[];
  for(const job of jobs)job(time);
  await Promise.resolve();
};
const until=async stop=>{
  let limit=1300;
  while(!stop()&&limit--)await tick();
  assert(stop(),node('#notice').textContent+' / animation never settled');
};
T.WebGLRenderer=class{
  setPixelRatio(v){assert(Number.isFinite(v)&&v>0)}
  setSize(){}
  render(scene,camera){
    const birds=scene.children[0];
    if(birds?.visible){
      birds.updateMatrixWorld();
      const q=new T.Vector3().fromBufferAttribute(birds.geometry.attributes.position,0).applyMatrix4(birds.matrixWorld).project(camera);
      if(Math.abs(q.x)<.91&&Math.abs(q.y)<.86&&Math.abs(q.z)<1)visibleBirds++;
    }
    if(district&&walk&&classes.has('airborne')&&!node('#flyTitle').hidden){
      const {p,gates}=district;
      const river=district.id==='xiangyang';
      const feature=new T.Vector3(p.x+(river?18.9:-23.5),3.4+(river?1:2),p.y+(river?-4.1:2.6)).project(camera);
      if(Math.abs(feature.x)<.98&&Math.abs(feature.y)<.92&&Math.abs(feature.z)<1)landmark++;
      {
        // Reserve the top two rows of walking controls for the final shot.
        const inscription=new T.Vector3(p.x,3.4+(river?2.877:3.268),p.y+(river?10.378:19.037)).project(camera);
        assert(inscription.y<.78,'name under the walking controls '+inscription.y);
      }
      if(mode===1){
        const head=new T.Vector3(p.x+.33,3.625,p.y+(river?15.7:21.85)).project(camera);
        if(actorX!=null)actorSpeed=Math.max(actorSpeed,Math.abs(head.x-actorX)*1000/step);
        actorX=head.x;
      }
      for(const side of [-1,1]){
        const jamb=new T.Vector3(p.x+side*(river?.36:.475),3.75,p.y+gates[0].z+(river?.75:.95)).project(camera);
        assert(Math.abs(jamb.x)<.95&&Math.abs(jamb.y)<.98,'arch clipped '+[mode,jamb.x,jamb.y]);
      }
      for(const h of [.48,1.48]){
        const q=new T.Vector3(p.x,3.4+h,p.y+gates[0].z).project(camera);
        if(h===1.48){
          if(gateY!=null)vertical=Math.max(vertical,Math.abs(q.y-gateY)*1000/step);
          gateY=q.y;
        }
        if(mode===1&&h===1.48){
          if(gateX!=null)gateSpeed=Math.max(gateSpeed,Math.abs(q.x-gateX)*1000/step);
          gateX=q.x;
          if(district.id==='xiangyang')assert(gateX<=.01,'gate swung across centre');
        }
        assert(Math.abs(q.x)<.87&&Math.abs(q.y)<.95&&Math.abs(q.z)<1,'gate left the frame '+q.toArray());
      }
    }
    frame={eye:camera.position.clone(),direction:camera.getWorldDirection(new T.Vector3()),zoom:node('input').value};
    assert([...frame.eye.toArray(),...frame.direction.toArray(),camera.fov].every(Number.isFinite));
  }
};
let district,walk=false,mode=1;
const sites=cities.map(({dataset:{town:id}},i)=>({id,p:{x:380*i,y:750*i},gates:[{main:true,z:i?18:9.5}],
  waters:[],noise:()=>.1,group:new T.Group()}));
for(const s of sites)s.group.position.set(s.p.x,3.4,s.p.y);
global.WARFARE={Map3D:class{},scenarios:{'three-kingdoms':{factions:[]}},biomes:{decode:async()=>{}},
  motionBudget:()=>({step:noop,scale:1}),visitSight:()=>({update:noop,limitCrowds:noop}),
  Cities3D:class{
    constructor(){this.sites=sites;this.shared={uFar:{value:new T.Vector2()},uHaze:{value:new T.Color()}}}
    *raise(s){s.ready=true}
    update(){}dress(){}
  },
  cityVisit:({map,camera})=>({
    project:()=>camera.updateProjectionMatrix(),
    begin(s){walk=true;district=s;map.me={z:s.id==='xiangyang'?15.7:21.85}},
    get active(){return walk},get moving(){return false},
    pose(){
      if(mode!==1){
        const river=district.id==='xiangyang';
        const a=mode===2?(river?.275:.43):(river?.065:.31);
        const d=mode===2?1.30:0,h=mode===2?1.205-1.30*a:.163,look=mode===2?1.65:1;
        const eye=new T.Vector3(district.p.x+.33,3.452+h,district.p.y+map.me.z+d);
        return {eye,look:eye.clone().add(new T.Vector3(0,(mode===2?.14:.163)+Math.tan(a)*look-h,-look-d)),fov:river?73:84};
      }
      const pitch=district.id==='xiangyang'?.435:.655;
      const eye=new T.Vector3(district.p.x+.33,3.452+.385-.38*pitch,district.p.y+map.me.z+.38);
      return {eye,look:eye.clone().add(new T.Vector3(0,(.14+.155*Math.tan(pitch)-eye.y+3.452)/.535,-1)),fov:district.id==='xiangyang'?73:84};
    },
    renderHUD:noop,advance:noop,release:noop,end(){walk=false}
  })
};
require('./dist/engine/citytour.js');
(async()=>{
  const airborne=()=>classes.has('airborne');
  await until(airborne);
  for(const id of [0,1]){
    if(id){cities[id].onclick();await until(airborne)}
    for(mode of [1,0,2])for(const fps of [24,60,120]){
      step=1000/fps;
      if(!airborne())node('#again').onclick();
      gateX=gateY=actorX=null;gateSpeed=vertical=actorSpeed=landmark=0;
      let last=null,frames=0,maxStep=0;visibleBirds=0;
      while(airborne()&&++frames<900){
        await tick();
        if(last){
          assert(frame.zoom>=last.zoom,'fly-in reversed');
          maxStep=Math.max(maxStep,frame.direction.angleTo(last.direction));
          assert(frame.eye.y<=last.eye.y+.00001,'altitude reversed '+[mode,frame.zoom,last.eye.y,frame.eye.y]);
        }
        last=frame;
        if(frames===17){
          global.document.hidden=true;listeners.visibilitychange();await tick(27000);
          global.document.hidden=false;listeners.visibilitychange();
        }
      }
      assert(Math.abs((frames-2)/fps-(id?7.4:6.48))<.07);
      console.log('peak vertical gate motion',Math.round(vertical*422),'px/s');
      assert(vertical>0&&vertical<(mode===1?.43:.53),'vertical lurch '+vertical);
      assert(landmark/fps>1.15,'landmark lost '+landmark/fps);
      if(mode===1){
        console.log('landmark seconds',(landmark/fps).toFixed(2),'peak avatar px/s',Math.round(actorSpeed*195));
        assert(actorSpeed<(id?.51:.81),'avatar slides '+actorSpeed);
        assert(gateSpeed>0&&gateSpeed<.4,'abrupt lateral tracking '+gateSpeed);
        console.log('peak lateral gate motion',Math.round(gateSpeed*195),'px/s');
      }
      assert(maxStep*fps<1,'camera turn too fast');
      assert.equal(frame.zoom,720);assert(node('#skip').hidden);
      assert(visibleBirds>fps*.4,'flock missed the camera');
      assert(walk);
      const landing=frame;await tick();
      assert(frame.eye.distanceTo(landing.eye)<1e-6&&frame.direction.angleTo(landing.direction)<1e-6,'handoff jumped');
      walk=false;
      console.log(sites[id].id,['First','Third','Hover'][mode],fps+' Hz',frames+' frames','max radians/sec',(maxStep*fps).toFixed(2));
      await tick();
    }
  }
  mode=1;
  // Zooming to a painted eave and entering the street never returns to a wide shot.
  node('input').value=1000;node('input').oninput();await tick();
  // In landscape Detail sits closer than the walker's eyes. Travel
  // between those endpoints without pulling back to the wide shot.
  const z=frame.eye.z,walkZ=district.p.y+21.85+.38;
  node('#enter').onclick();
  assert(walk);assert(airborne());
  for(let i=0;airborne()&&i<400;i++){
    await tick();assert(frame.eye.z<=Math.max(z,walkZ)+.001&&frame.eye.z>=Math.min(z,walkZ)-.001);
  }
  assert(!airborne());
  // Use a fresh landing for skip/reduced-motion coverage.
  walk=false;node('input').value=200;node('input').oninput();await tick();
  node('#enter').onclick();node('#skip').onclick();await tick();
  assert(walk&&!airborne());
  walk=false;reduce.matches=true;node('#again').onclick();await tick();
  assert(!airborne()&&walk);assert.equal(frame.zoom,720);walk=false;
  node('input').value=100;node('input').oninput();await tick();
  node('#enter').onclick();await tick();
  assert(walk&&!airborne());
  console.log('resume, detail, skip and reduced motion passed');
})().catch(e=>{console.error(e);process.exitCode=1});
