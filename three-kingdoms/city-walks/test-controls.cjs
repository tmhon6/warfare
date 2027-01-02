// Run with node test-controls.cjs. Simulate pointer, keyboard and dialog events
// in the real visit controller. Three.js runs the character and camera math.
// The canvas is inert. This test does not measure rendering speed.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
const T=global.THREE=require('./dist/lib/three.min.js');
const noop=()=>{},gradient=()=>({addColorStop:noop});
const pixels=(width,height)=>({width,height,data:new Uint8ClampedArray(4*width*height)});
const ctx=new Proxy({
  createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),measureText:()=>({width:40}),
  createLinearGradient:gradient,createRadialGradient:gradient
},{get:(o,k)=>o[k]??noop});
global.ImageData=function(w,h){return pixels(w,h)};
global.Path2D=class {moveTo(){} lineTo(){} closePath(){} quadraticCurveTo(){} bezierCurveTo(){}};

class Element {
  constructor(){
    this.style={};this.dataset={};this.children=[];this.attrs={};
    this.open=false;this.hidden=false;this.textContent='';
    const names=new Set();
    this.classList={add:k=>names.add(k),remove:k=>names.delete(k),contains:k=>names.has(k),
      toggle:(k,v)=>v?names.add(k):names.delete(k)};
  }
  set innerHTML(s){this.html=s;this.replaceChildren();if(s.startsWith('<svg'))this.textContent=s.split('</svg>').at(-1)}
  setAttribute(k,v){this.attrs[k]=String(v)}
  removeAttribute(k){if(k==='style')this.style={};delete this.attrs[k]}
  get innerHTML(){return this.html}
  get firstChild(){return this.children[0]}
  append(el){this.children.push(el)}
  replaceChildren(...a){this.children=a}
  getContext(){return ctx}
  querySelector(){return null} // Errand fields have their own DOM tests.
  showModal(){this.open=true}
  close(){this.open=false}
  click(){assert(!this.disabled&&!this.hidden,'control unavailable: '+this.textContent);this.onclick()}
}
const elements=new Map(),el=id=>{
  if(!elements.has(id))elements.set(id,new Element());
  return elements.get(id);
};
el('#castAtlas').naturalWidth=1983;
el('#travelAtlas').naturalWidth=1536;
el('#joy').append(new Element());
const cameras=[0,1,2].map(i=>{const b=new Element();b.dataset.cam=String(i);return b});
global.document={body:new Element(),querySelector:el,createElement:()=>new Element(),
  querySelectorAll:q=>q==='[data-cam]'?cameras:[]};
const listeners={},saved=new Map();
global.addEventListener=(k,f)=>listeners[k]=f;
// Two in-progress v1 saves predate the painting and festival fields.
const legacy={
  'xiangyang.3':{started:true,smith:'oar',cargo:[2,1,1],shop:true,chart:[7,6]},
  'luoyang.3':{started:true,smith:'tuned',shop:true,table:true,hits:2,reversed:true}
};
const preview='warfare.cityVisit.v1';
saved.set(preview,JSON.stringify(legacy));
global.localStorage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
// Don't keep Node alive for the last transient notification.
const timer=global.setTimeout;
global.setTimeout=(...args)=>timer(...args).unref();

for(const f of ['engine/core','engine/landscape','art/coasts','engine/scenery','scenarios/three-kingdoms',
  'engine/masonry','engine/figures','engine/city3d','engine/map3d','engine/footsteps',
  'engine/visit-paths','engine/visit-sight','engine/cityerrands','engine/visit-festival','engine/visit-atlas','engine/visit-homecoming','engine/visit-specialties','engine/cityvisit'])require('./dist/'+f+'.js');
const W=global.WARFARE,scn=W.scenarios['three-kingdoms'];
const camera=new T.PerspectiveCamera(69,1,.012,2900),canvas={clientWidth:390,clientHeight:844,setPointerCapture:noop};
const map=Object.assign(Object.create(W.Map3D.prototype),{
  T,scn,cam:camera,scene:new T.Scene(),small:false,walk:0,draw:noop,at:()=>3.4,own:()=>'wei',
  r:{capabilities:{isWebGL2:true,getMaxAnisotropy:()=>4}}
});
map.scene.fog=new T.Fog(0xe0dac0,42,110);
const towns=map.cities=new W.Cities3D(map);
const trial={s:{turn:0,player:'wei'},F:Object.fromEntries(scn.factions.map(f=>[f.id,f]))};
const reduce={matches:false};
const visit=W.cityVisit({map,towns,camera,canvas,trial,reduce,request:noop,leave:()=>visit.end(),
  changeSeason(){trial.s.turn=(trial.s.turn+1)%4;towns.dress(trial)}});
const key=(code,down=true)=>listeners[down?'keydown':'keyup']({code,preventDefault:noop});
const pointer=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,pointerType:'touch'});
const closeTo=(n,v,tol=.002)=>assert.ok(Math.abs(n-v)<tol,n+' is not close to '+v);
const click=id=>el('#'+id).click(),text=id=>el('#'+id).textContent;
function choose(label){
  assert(visit.paused,'expected open dialog for '+label);
  const buttons=el('#choices').children;
  const b=buttons.find(b=>b.textContent===label);
  assert(b,'missing '+label+' in '+buttons.map(b=>b.textContent).join(', '));
  b.click();
}

function exercise(site,hz,season,initialObjects){
  const dt=1/hz,river=site.id==='xiangyang',L=site.ladder;
  const sight=site.sight??=W.visitSight(site);
  const indices=Array.from(new Set(site.town.children.map(o=>o.geometry?.index).filter(i=>i?.usage===T.DynamicDrawUsage)));
  const versions=indices.map(i=>i.version);
  let full=0,prefix=0,reserve=0,used=0,treesFull=0,treesUsed=0;
  const treeVersions=site.leaves.map(({wood})=>wood.instanceMatrix.version);
  const gpu=indices.map(a=>a.array.slice());
  let frames=0,lastWalker=null,largestStep=0;
  const previousDirection=new T.Vector3(),direction=new T.Vector3();
  function frame(){
    const beforeX=map.me.x,beforeZ=map.me.z;
    visit.advance(dt);
    const {eye,look,fov}=visit.pose(dt),m=map.me;
    assert(Number.isFinite(eye.distanceTo(look))&&eye.distanceTo(look)>.01,'camera collapsed');
    if(!river&&m.y>1.4&&m.x<-3.8)assert(eye.z-site.p.y<18.91,'lookout tower intrusion');
    assert(Number.isFinite(fov)&&fov>15&&fov<120);
    assert(Number.isFinite(m.x+m.z+m.y+m.yaw+m.pitch+m.foot));
    assert(Math.hypot(m.x-beforeX,m.z-beforeZ)<.15,'walker jumped at '+text('task'));
    // Explicit returns to the gate create a new walker and camera. Otherwise
    // the boom should travel continuously, including at the ends of a climb.
    direction.subVectors(look,eye);
    if(lastWalker===m){
      const delta=camera.position.distanceTo(eye);
      largestStep=Math.max(largestStep,delta);
      assert(delta<Math.max(.065,4.35*dt),'camera jump of '+delta+' during '+text('task'));
      assert(previousDirection.angleTo(direction)<Math.max(.095,9*dt),'view snapped during '+text('task'));
    }
    lastWalker=m;previousDirection.copy(direction);
    camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.fov=fov;
    camera.updateProjectionMatrix();camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld();
    if(hz===24){
      sight.update(camera,site.paletteRevision);
      site.leaves.forEach(({wood,leaf,list},i)=>{
        assert(wood.instanceMatrix===leaf.instanceMatrix&&wood.count===leaf.count);
        if(treeVersions[i]===wood.instanceMatrix.version)return;
        treeVersions[i]=wood.instanceMatrix.version;
        treesUsed+=wood.count*19*4;treesFull+=list.length*35*4;
        for(const a of [wood.instanceMatrix,leaf.instanceColor])assert.equal(a.updateRange.count,wood.count*a.itemSize);
      });
      if(frames%4===0){
        map.visitVisibility=sight;towns.low=1;towns.high=5;
        towns.crowd(site,frames*dt);
        sight.limitCrowds();
        for(const mesh of [site.spots,site.folk,site.troop,site.near.mesh,site.kneel.mesh,site.riders?.mesh,site.carts?.mesh]){
          if(!mesh?.count)continue;
          const a=mesh.instanceMatrix;
          assert(a.updateRange.count===mesh.count*16&&mesh.count<=a.count);
          reserve+=a.array.byteLength;used+=a.updateRange.count*4;
        }
      }
      indices.forEach((index,i)=>{
        if(versions[i]===index.version&&index.updateRange.count<0)return;
        versions[i]=index.version;
        const n=index.updateRange.count;
        const start=index.updateRange.offset;
        assert(n>0&&start+n<=index.count);
        // Simulate the renderer consuming this range, including skipped uploads.
        if(frames%5===1)return;
        gpu[i].set(index.array.subarray(start,start+n),start);
        assert(Buffer.from(gpu[i].buffer).equals(Buffer.from(index.array.buffer)),"GPU index mismatch");
        index.updateRange.count=-1;
        full+=index.array.byteLength;prefix+=n*index.array.BYTES_PER_ELEMENT;
      });
    }
    visit.renderHUD();
    if(visit.paused)assert.notEqual(text('heading'),'The path is blocked',site.id+' stuck at '+m.x+','+m.z);
    frames++;
  }
  function run(seconds){for(let i=0;i<Math.ceil(seconds*hz);i++)frame()}
  function until(test,seconds){
    for(let n=0;n<seconds*hz;n++){frame();if(test())return}
    assert.fail(site.id+' '+hz+' Hz timeout: '+text('task')+' / '+text('action')+' at '+map.me.x+','+map.me.z);
  }
  const quiet=()=>!visit.moving;
  const cameraMode=i=>{
    cameras[i].click();until(quiet,2);
    assert.equal(cameras[i].attrs['aria-pressed'],'true');
  };
  function travel(place,role){
    click('places');choose(place);until(quiet,55);
    const target=site.visits.targets[role];
    assert(!visit.paused&&W.walkRoutes.gap(map.me,target)<.066,'guide missed '+place);
    assert(W.walkRoutes.gap(map.me,target.person)<target.reach,'too far to use '+place);
  }
  trial.s.turn=season;towns.dress(trial);
  const src=site.riders.mesh.geometry.index.array.slice();
  visit.begin(site);frame();
  if(hz===24){
  // All 3 vertices of each hidden triangle must be rejected by worn(),
  // and the ink pass must receive the same reduced index stream.
  const rider=site.riders.mesh,g=rider.geometry;

  const seen=new Set([0,...g.attributes.wear.array.subarray(0,rider.count*4)]);
  const kept=[];
  for(let i=0;i<src.length;i+=3){
    const tri=src.subarray(i,i+3);
    if(tri.some(j=>seen.has(g.attributes.limb.getZ(j))))kept.push(...tri);
  }
  assert(kept.length<src.length&&g.drawRange.count===kept.length);
  assert.deepEqual(g.index.array.subarray(0,kept.length),new src.constructor(kept));
  assert.equal(site.riders.ink.geometry,g);
  }
  const additions=site.town.children.filter(o=>!initialObjects.has(o));
  const avatar=additions.find(o=>o.geometry?.attributes.gait);
  const flag=additions.find(o=>o.name==='Watch banner');
  assert(avatar.visible&&flag.visible&&flag.scale.x<.2);
  assert(visit.active&&!visit.paused&&!el('#walk').hidden);
  assert.equal(el('#callouts').children.length,10);
  const speaker=el('#callouts').children.find(b=>b.attrs['aria-label']==='Magistrate');
  assert(speaker&&!speaker.hidden,'first speaker must fit portrait');
  assert(speaker.classList.contains('named'),'target needs a visible name');
  assert.equal(site.shopkeeper.wear[1],river?W.figures.P.knot:W.figures.P.buns);
  assert.equal(site.company.children.length,7,'one costume per speaking role');
  const travelerAtWell=site.cast.traveler;
  assert(site.idle.includes(travelerAtWell));
  assert(!site.idle.some(p=>p!==travelerAtWell&&Math.hypot(p.x-travelerAtWell.x,p.z-travelerAtWell.z)<.23),
    'a bystander overlaps the traveler at the well');
  for(const model of site.company.children){
    const {position,uv}=model.geometry.attributes;
    assert(position.array.every(Number.isFinite));
    assert(uv.array.every(Number.isFinite));
    const face=Array.from({length:uv.count},(_,i)=>i).filter(i=>uv.getX(i)>=0);
    assert(face.length>300,'missing painted face on '+model.name);
    // Use the head dimensions and eye line of the townsfolk, including
    // the seated pose at court. Exclude headgear, hair and beard.
    const xs=face.map(i=>position.getX(i)/W.figures.TALL);
    const ys=face.map(i=>position.getY(i)/W.figures.TALL);
    const faceWidth=Math.max(...xs)-Math.min(...xs);
    assert(faceWidth>.17&&faceWidth<.23,'face width outside street proportions');
    assert(Math.abs(Math.max(...ys)-Math.min(...ys)-.256)<.02,'face height outside street proportions');
    assert(Math.abs((Math.max(...ys)+Math.min(...ys))/2-(model.name==='table'?1.072:1.632))<.01);
    assert.equal(model.material.defines.PORTRAIT,1);
    const col=['table','second','magistrate','shop','traveler'].indexOf(model.name);
    const cells=col<0?3:5,expected=col<0?(model.name==='partyA'?1:2):col;
    assert(face.every(i=>Math.floor(uv.getX(i)*cells)===expected&&Math.floor(uv.getY(i)*2)===Number(river)),
      'wrong costume on '+model.name);
  }
  assert.match(text('action'),/Magistrate/);
  const arrowBearing=()=>W.walkRoutes.angle(parseFloat(el('#arrow').style.transform.slice(7))+Math.PI/2+map.me.yaw);
  closeTo(arrowBearing(),Math.atan2(site.cast.magistrate.x-map.me.x,map.me.z-site.cast.magistrate.z));
  const start={x:map.me.x,z:map.me.z};
  const gate=site.gates.find(g=>g.main);
  const aim=new T.Vector3(site.p.x,3.4+1.5,site.p.y+gate.z).project(camera);
  assert(Math.abs(aim.x)<1&&Math.abs(aim.y)<1,'entrance missing on arrival');

  // Exercise the projected callout, cancellation and a guide interrupted by
  // simultaneous look and walk gestures. Losing focus must release both.
  if(hz===60){
    const actor=site.cast.magistrate;
    const body=new T.Vector3(site.p.x+actor.x,3.4+(actor.y??towns.floor(site,actor.x,actor.z))+.11,site.p.y+actor.z).project(camera);
    const finger=pointer(4,(body.x+1)*canvas.clientWidth/2,(1-body.y)*canvas.clientHeight/2);
    visit.down(finger);visit.up({...finger,type:'pointercancel'});assert(!visit.paused);
    visit.down(finger);visit.up({...finger,type:'pointerup'});
  }else speaker.click();
  assert(visit.paused);
  assert(!el('#speaker').hidden);
  assert.equal(el('#castAtlas').style.left,'-200%');
  assert.equal(el('#castAtlas').style.top,river?'0%':'-100%');
  key('KeyW');run(.7);
  closeTo(map.me.z,start.z);
  closeTo(map.me.yaw,Math.atan2(site.cast.magistrate.x-start.x,start.z-site.cast.magistrate.z));
  assert(Number.isFinite(site.cast.magistrate.face));
  choose('Guide me there');run(.35);
  assert(el('#speaker').hidden);
  assert.equal(site.cast.magistrate.face,undefined);
  assert.equal(text('action'),'Stop');
  assert.equal(text('guide'),'2× speed');
  click('guide');run(.12);assert.equal(text('guide'),'1× speed');click('guide');
  const heading=map.me.toYaw;
  visit.down(pointer(1,73,668));visit.down(pointer(2,291,500));
  visit.drag(pointer(1,73,614));visit.drag(pointer(2,341,476));run(.3);
  assert.notEqual(text('action'),'Stop');
  assert(map.stick.y>.95&&map.me.pitch>.05&&map.me.yaw>heading+.10);
  assert(map.me.z<start.z-.1);
  listeners.blur();assert.equal(map.stick.y,0);assert.equal(map.held.size,0);
  visit.up(pointer(1,73,614));visit.up(pointer(2,341,476));until(quiet,2);
  key('KeyS');assert(map.held.has('down'));run(.2);key('KeyS',false);until(quiet,2);
  click('menu');choose('Return to gate');frame();
  closeTo(map.me.x,start.x);closeTo(map.me.z,start.z);

  // The plan uses real stops. Pinning is independent of auto-walk.
  click('places');
  assert(el('#choices').children.at(-1).innerHTML.includes('>You</text>'));
  const mapArt=el('#choices').children.at(-1).innerHTML;
  assert.equal(mapArt.includes('data-landing'),river);
  const modes=el('#drawing').firstChild.children;
  assert.equal(modes[0].attrs['aria-pressed'],'true');modes[1].click();
  assert.equal(modes[1].attrs['aria-pressed'],'true');
  choose(river?'War room':'Palace');run(.3);
  assert.match(text('task'),/^Trail/);assert(site.marks.visible&&site.marks.count===12);
  closeTo(map.me.x,start.x);closeTo(map.me.z,start.z);
  const first=new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(site.marks.instanceMatrix.array));
  assert(first.z<map.me.z-.31&&Math.abs(first.x-map.me.x)<.15,'start forward, not across the road');
  const marks=site.marks.instanceMatrix.version;
  run(.35);assert.equal(site.marks.instanceMatrix.version,marks);
  key('KeyW');run(.6);key('KeyW',false);until(quiet,2);
  assert(map.me.z<start.z-.2&&site.marks.instanceMatrix.version>marks);
  click('places');assert.equal(el('#drawing').firstChild.children[1].attrs['aria-pressed'],'true');
  click('dismiss');frame();click('unpin');frame();assert(!site.marks.visible);
  click('places');el('#drawing').firstChild.children[1].click();choose('Smith');frame();
  click('guide');run(.25);assert.equal(text('action'),'Stop');assert(!site.marks.visible);
  click('action');click('menu');choose('Return to gate');frame();

  // First person should be at eye height. Hover must give a higher view,
  // independent of screen rotation, and yield to real doors and ceilings.
  cameraMode(0);
  assert(!avatar.visible,'first person should hide the avatar');
  closeTo(camera.position.y,3.4+map.me.y+.163);
  closeTo(camera.position.x,site.p.x+map.me.x);
  closeTo(camera.position.z,site.p.y+map.me.z,.005);
  key('KeyC');until(quiet,2);assert.equal(cameras[1].attrs['aria-pressed'],'true');
  const third=camera.position.y;
  cameraMode(2);assert(camera.position.y>third+.4);
  assert(avatar.visible);
  canvas.clientWidth=844;canvas.clientHeight=390;frame();assert(camera.fov<69);
  canvas.clientWidth=390;canvas.clientHeight=844;frame();
  click('guide');run(.35);click('action');frame();assert(quiet(),'stop should cancel the guide');
  click('guide');until(quiet,28);assert.match(text('action'),/Smith/);
  // Interview the two makers in either order. Check recovery after
  // an incorrect deduction and both festival choices in the world.
  const people=river?['Kite maker','Weaver']:['Lamplighter','Poet'];
  const reverse=season%2,other=people[1-reverse];
  travel(people[reverse],reverse?'partyB':'partyA');click('action');choose('Find '+other);until(quiet,50);
  assert.equal(text('action'),'Talk · '+other);click('action');
  assert.equal(text('heading'),'The festival chest');
  const labels=river?['Reed','Wave','Fish']:['Sun','Moon','Cloud'];
  const code=['201','120','012','210','102','021','201','120'][season+(river?0:4)];
  for(const n of [...code].reverse())choose(labels[n]);
  assert.match(el('#drawing').innerHTML,/Still locked/);
  choose('Try again');choose('Hint');assert(el('#drawing').innerHTML.includes('Next · '+labels[code[0]]));
  choose(labels[code[1]]);choose('Hint');assert.match(el('#drawing').innerHTML,/Reset and start/);
  choose('Reset');choose(labels[code[0]]);choose(labels[code[2]]);choose('Hint');
  assert.match(el('#drawing').innerHTML,/Undo once/);choose('Undo');choose('Undo');
  for(const n of code)choose(labels[n]);
  assert.equal(text('heading'),'The seals release');
  choose(river?'Swallow kites':'Star lanterns');
  const display=site.town.children.find(o=>o.name===(river?'Bridge kites':'Avenue lanterns'));
  assert(display.visible&&display.count===(river?2:24));
  choose('Wear travel coat');run(.2);
  assert(display.visible);assert.equal(avatar.geometry.attributes.wear.getY(0),W.figures.P.knot);
  choose('Wear festival coat');run(.2);
  assert.equal(avatar.geometry.attributes.wear.getY(0),W.figures.P.cap);
  const old=display.material.map.version;
  choose(river?'Carp kites':'Lotus lanterns');assert(display.material.map.version>old);
  choose(river?'Walk to the bridge':'Walk the avenue');until(quiet,55);run(.5);
  assert(!visit.paused&&display.instanceMatrix.array.every(Number.isFinite));
  assert.equal(avatar.geometry.attributes.wear.getY(0),W.figures.P.scarf);
  // Discover the painting from Places. The guided route enters the
  // shop by its door and starts the repair only upon arrival.
  const silks=additions.filter(o=>o.name==='Gate silk');
  assert(silks.length===2&&silks.every(o=>!o.visible));
  click('places');choose('Gate painting');choose(river?'Walk to grain shop':'Walk to bookshop');
  until(()=>visit.paused,55);
  const pieces=()=>el('#drawing').children.find(c=>c.className==='leaves').children;
  assert.equal(pieces().length,4);
  pieces()[0].click();assert.equal(pieces()[0].attrs['aria-pressed'],'true');pieces()[1].click();
  const reordered=pieces().map(b=>b.attrs['aria-label']);
  choose('Keep walking');run(.5);click('painting');
  assert.deepEqual(pieces().map(b=>b.attrs['aria-label']),reordered);
  for(let n=0;n<3&&text('heading')!=='The picture is whole';n++)choose('Fit one piece');
  assert.equal(text('heading'),'The picture is whole');
  choose(river?'Hang sails':'Hang riders');
  assert(silks.every(o=>o.visible));
  const version=silks[0].material.map.version;
  choose('Hang pines');assert(silks[0].material.map.version>version);
  choose('Walk to the gate');until(quiet,60);run(.6);
  assert(!visit.paused&&W.walkRoutes.gap(map.me,site.visits.targets.magistrate)<.066);
  closeTo(W.walkRoutes.angle(map.me.yaw-Math.atan2(-map.me.x,map.me.z-gate.z)),0,.02);
  assert.equal(text('painting'),'Gate silks');
  travel(river?'Grain shop':'Bookshop','shop');run(.5);
  if(hz===24&&!river){
    towns.crowd(site,frames*dt);
    assert.equal(site.kneel.mesh.count,0,'offscreen courtiers at the bookshop');
  }
  closeTo(map.me.foot,.08);assert(camera.position.y-3.4<.34,'camera above lintel');
  cameraMode(1);assert(camera.position.y-3.4<.34);
  // Clip beyond the back wall when indoors. Turning to the door must
  // immediately restore the street, even in the middle of a camera pan.
  const door=site.shopDoor,front=river?1:-1;
  assert(Math.cos(arrowBearing())*front<-.95,'compass missed the shop door');
  sight.update(camera,site.paletteRevision);
  assert((camera.position.z-site.p.y-door.insideZ)*front+.11<.348);
  assert(!sight.inView(door.insideX,.23,door.insideZ-front*2,.1));
  for(let i=0;i<4;i++){
    visit.down(pointer(3,215,445));visit.drag(pointer(3,215+Math.PI/.0208,445));visit.up(pointer(3,366,445));run(.26);
  }
  run(.9);sight.update(camera,site.paletteRevision);
  assert(sight.inView(door.x,.25,door.z+front,.1));
  // Test the highest boom through each palace arch in both directions.
  cameraMode(2);
  travel(river?'War room':'Palace','table');
  run(.65);
  const highEye=camera.position.y,wide=camera.fov;
  cameraMode(1);run(.55);
  assert(highEye>camera.position.y+.07,'Hover must clear Third in the hall');
  assert(wide>camera.fov+4,'Hover needs a wider view');
  cameraMode(2);run(.55);
  if(hz===24){
    towns.crowd(site,frames*dt);
    assert(site.company.getObjectByName('table').visible,'the ruler is missing');
    assert(site.lamps.every(g=>g.material.opacity===.5),'indoor lighting changed');
  }
  if(hz===24&&!river){
    towns.crowd(site,frames*dt);
    assert(site.kneel.mesh.count>0,'court audience disappeared');
    console.log('visible court audience',site.kneel.mesh.count,'of',site.court.length);
  }
  if(!river){
    for(const i of [0,1,2]){
      cameraMode(i);run(.5);
      for(const sign of [-1,1]){
        const head=new T.Vector3(site.p.x+.34*sign,3.4+site.hallAt[1]+.32,site.p.y+site.hallAt[2]-1.12).project(camera);
        assert(Math.abs(head.x)<.92&&Math.abs(head.y)<.61,'court framing '+[i,head.x,head.y]);
      }
    }
  }
  travel(river?'Drum':'Bells','instrument');
  assert.match(text('action'),river?/drum/i:/bells/i);
  travel('Climb the wall','ladder');

  // Reverse partway, pause a second climb, reach the lookout, raise the
  // seasonal flag and return via the same ladder. No position teleports.
  cameraMode(season); // one run each in First, Third and Hover
  const base={x:map.me.x,z:map.me.z,y:map.me.y};
  // The shelf is optional and doesn't require a timed input.
  click('ledge');until(()=>text('action')==='Open box',4);run(.4);
  closeTo(map.me.x,L.x+L.side*.272);closeTo(map.me.y,L.shelf);
  assert(!visit.moving&&avatar.visible===(season!==0));
  const latch=new T.Vector3(site.p.x+L.x+L.side*.385,3.4+L.shelf+.06,site.p.y+L.z-.056).project(camera);
  assert(Math.abs(latch.x)<.94&&Math.abs(latch.y)<.9,'box out of frame '+latch.toArray());
  const tapChest=pointer(8,(latch.x+1)*canvas.clientWidth/2,(1-latch.y)*canvas.clientHeight/2);
  visit.down(tapChest);visit.up({...tapChest,type:'pointerup'});
  assert(visit.paused);run(.47);
  assert(site.town.getObjectByName(river?'Knotted cord':'Watch slips').visible);
  if(river)choose('Take the cord');else{choose('Write a tune');click('dismiss')}
  assert(!visit.paused);
  click('guide');until(()=>text('action')==='Climb wall',4);
  closeTo(map.me.x,base.x);closeTo(map.me.z,base.z);
  key('KeyE');run(1);assert.match(text('task'),/Ascending/);
  assert(avatar.visible&&avatar.geometry.attributes.gait.getW(0)>1,'missing climbing pose');
  assert(map.me.y>base.y+.15&&map.me.y<L.h);
  click('action');until(()=>text('action')==='Climb wall',3);
  closeTo(map.me.x,base.x);closeTo(map.me.z,base.z);closeTo(map.me.y,base.y,.01);
  click('action');key('KeyW');run(1.85);click('ledge');frame();key('KeyW',false);
  until(()=>text('action')==='Open box',4);
  click('guide');until(()=>text('action')==='Climb wall',4);
  click('action');run(.6);click('places');frame();
  const atRest=map.me.y;run(.35);closeTo(map.me.y,atRest);
  assert.equal(text('places'),'Continue');click('ledge');run(.2);
  const midway=map.me.y;
  click('menu');run(.3);closeTo(map.me.y,midway);
  choose('Resume climb');until(()=>text('action')==='Open box',3);
  click('places');until(()=>text('action')==='Raise flag',3);
  closeTo(map.me.y,L.h+.006);closeTo(map.me.x,L.x);closeTo(map.me.z,L.wall);
  // Change our mind while the guide is walking back to the ladder. A stale
  // descent intent used to drop us from the flag directly onto the ladder.
  key('KeyA');run(1.4);key('KeyA',false);frame();assert(map.me.x<L.x-.9);
  map.me.toPitch=.95;run(1);
  if(season===1)assert(camera.position.y>3.4+map.me.y+.18);
  map.me.toYaw=Math.PI;run(1);
  const beforeDescent=map.me.x;
  click('guide');run(.2);assert(map.me.x>beforeDescent+.1);
  click('action');until(()=>text('action')==='Climb down',6);
  assert(!visit.paused);closeTo(map.me.x,L.prize,.05);
  assert(flag.visible,'flag did not appear on the wall');
  run(.82);assert.equal(flag.scale.x,1);
  for(const dx of [0,.34]){
    const corner=new T.Vector3(site.p.x+L.prize+dx,3.4+L.h+.68,site.p.y+L.wall-.165).project(camera);
    assert(Math.abs(corner.x)<.95&&corner.y<.76&&corner.y>-.5,'banner outside the reward view');
  }
  assert.equal(text('places'),'Lookout');
  click('places');run(1.8);
  assert.equal(text('heading'),river?'The war room':'The imperial palace');
  const lookout=m=>new T.Vector3(site.p.x+m[0],3.4+m[1],site.p.y+m[2]).project(camera);
  const target=lookout([site.hallAt[0],river?1.04:1.5,site.hallAt[2]]);
  closeTo(target.x,0);closeTo(target.y,.35);
  choose('Next view');run(1.32);
  assert.equal(text('heading'),river?'The grain shop':'The bookshop');
  choose('Next view');run(1.32);
  assert.equal(text('heading'),river?'The Han fleet':'White Horse Temple');
  const far=lookout(river?[18.9,.66,-4.1]:[-23.5,1.18,1.5]);
  closeTo(far.x,0);closeTo(far.y,.35);
  closeTo(map.me.x,L.prize,.05);
  if(season===1){
    choose('Climb down · Trail to Traveler');
  }else{
    choose('Back to wall');run(2.4);assert(!visit.paused);
    click('action');
  }
  until(()=>text('task').includes('Descending'),6);
  closeTo(map.me.x,L.x,.05);
  until(()=>text('action')==='Climb wall',4);
  closeTo(map.me.x,L.x);closeTo(map.me.z,L.z+.16);
  closeTo(map.me.foot,towns.floor(site,map.me.x,map.me.z));
  if(season===1){assert.match(text('task'),/Trail · Traveler/);click('unpin');frame()}
  cameraMode(1);
  click('menu');assert.match(el('#drawing').innerHTML,/Flag raised/);
  choose('Journal');assert.match(el('#drawing').innerHTML,river?/Kites/:/Lanterns/);assert.match(el('#drawing').innerHTML,/Gate silks/);assert.match(el('#drawing').innerHTML,/⚑ Flag/);choose('Back');
  choose('Next season');frame();click('menu');assert.match(el('#drawing').innerHTML,/Flag waiting/);
  assert(flag.visible&&flag.scale.x<.2);assert(silks.every(o=>!o.visible));assert(!display.visible);
  choose('City view');assert(!visit.active&&el('#walk').hidden&&!map.me);
  trial.s.turn=season;towns.dress(trial);visit.begin(site);frame();
  click('menu');assert.match(el('#drawing').innerHTML,/Flag raised/);
  assert(silks.every(o=>o.visible)&&display.visible);
  click('dismiss');key('Escape');assert(!visit.active&&!map.me);
  // Project the real saved camera, not just the nominal third-person pose.
  for(const i of [0,2,1]){
    visit.begin(site);cameras[i].click();visit.end();visit.begin(site);frame();
    for(const h of [.5,1.48]){
      const arch=new T.Vector3(site.p.x,3.4+h,site.p.y+gate.z).project(camera);
      assert(Math.abs(arch.x)<.93&&Math.abs(arch.y)<.88,'gate lost on arrival '+i+' '+arch.toArray());
    }
    const first=el('#callouts').children.find(b=>b.attrs['aria-label']==='Magistrate');
    assert(!first.hidden,'first conversation missing in camera '+i);
    const sign=site.town.children.find(o=>o.material?.defines?.LETTERS&&o.geometry.attributes.position.count===4&&o.geometry.attributes.position.array[1]>1.95);
    const top=new T.Vector3().fromBufferAttribute(sign.geometry.attributes.position,2)
      .add(new T.Vector3(site.p.x,3.4,site.p.y)).project(camera);
    assert(top.y<.74&&Math.abs(top.x)<.97,'gate name obscured in camera '+i+' '+top.toArray());
    if(i===2){
      const startZ=camera.position.z;
      key('KeyW');run(.2);key('KeyW',false);run(1);
      assert(camera.position.z<startZ-.6,'Hover failed to settle');
    }
    visit.end();
  }
  if(hz===24){
    assert(prefix>0&&prefix<full);
    assert(treesUsed>0&&treesUsed<treesFull);
    console.log(site.id,'tree upload bytes',treesUsed,'of',treesFull);
    console.log(site.id,'sampled crowd matrices',used,'of',reserve,'bytes');
    console.log(site.id,'simulated changed index ranges',Math.round(prefix/1e6),'of',Math.round(full/1e6),'MB');
  }
  console.log(site.id,hz+' Hz',frames,'simulated frames passed, max camera step',largestStep.toFixed(3));
}

assert.equal(towns.sites.length,2);
for(const site of towns.sites){
  for(const step of towns.raise(site)){}
  assert(site.ready);
  const initialObjects=new Set(site.town.children);
  for(const [season,hz] of [24,60,120].entries())exercise(site,hz,season,initialObjects);
}

// Resume both winter errands and solve an optional case without mutating the
// old inventory, route, note sequence or goal. Reopen between witnesses.
for(const s of towns.sites){
  const river=s.id==='xiangyang',record=s.id+'.3';
  trial.s.turn=3;towns.dress(trial);
  const tick=()=>{visit.advance(1/30);visit.pose(1/30);visit.renderHUD()};
  visit.begin(s);tick();
  const goal=text('task');
  assert.match(goal,river?/war map/:/court bells/);
  click('places');choose(river?'Weaver':'Poet');
  const arrive=()=>{
    for(let n=0;n<2400;n++){tick();if(!visit.moving)break}
    assert(!visit.paused&&!visit.moving);click('action');
  };
  arrive();choose('Keep walking');visit.end();visit.begin(s);tick();
  click('menu');choose('Journal');choose('Follow clue');arrive();
  for(const label of river?['Fish','Wave','Reed']:['Moon','Cloud','Sun'])choose(label);
  choose(river?'Swallow kites':'Star lanterns');choose('Keep walking');tick();
  assert.equal(text('task'),goal);visit.end();
  const st=JSON.parse(saved.get(preview))[record];
  for(const [k,v] of Object.entries(legacy[record]))assert.deepEqual(st[k],v);
  assert.equal(st.festival,1);assert.equal(saved.size,1);
}
console.log('Both winter festivals preserved in-progress v1 errands');

// A single traveler visits both stops, signs prints earned before the
// stamp and reopens the album. Old errands and festival records survive.
{
  const baseline=JSON.parse(saved.get(preview));
  const tick=()=>{visit.advance(1/30);visit.pose(1/30);visit.renderHUD()};
  const ride=()=>{for(let n=0;n<2000&&!visit.paused;n++)tick();assert(visit.paused);};
  const enter=(id,season)=>{
    const site=towns.sites.find(s=>s.id===id);
    trial.s.turn=season;towns.who=site;towns.dress(trial);visit.begin(site);tick();
    return site;
  };
  const store=()=>JSON.parse(saved.get(preview)).keepsakes;
  reduce.matches=true;
  const riverTown=enter('xiangyang',3);
  click('menu');choose('Fish the Han');ride();
  assert.equal(text('heading'),'Fish the Han');
  assert(W.walkRoutes.gap(map.me,riverTown.visits.targets.local)<.065);
  choose('Lift net');assert.match(text('speech'),/slipped/);assert.equal(store(),undefined);
  for(let j=0;j<3;j++){
    for(let i=0;i<4;i++)choose('Move fish');
    choose('Lift net');assert.match(text('heading'),/New print/);
    if(j<2)choose('Keep fishing');
  }
  assert.equal(store().fish,7);
  choose('Journal');assert.match(el('#drawing').innerHTML,/Make a seal/);
  click('dismiss');visit.end();
  const capital=enter('luoyang',3);
  click('places');
  assert.match(el('#choices').children.at(-1).innerHTML,/data-stop="9"/);
  el('#drawing').firstChild.children[1].click();choose('Seal carver');tick();
  assert.match(text('task'),/^Trail/);click('guide');ride();
  assert(W.walkRoutes.gap(map.me,capital.visits.targets.local)<.065);
  assert.equal(text('heading'),'The seal carver');
  choose('Crane  ›');choose('Double rim  ›');choose('Red lines  ›');
  assert.equal(store().stamp,undefined);
  choose('Ink & press');
  assert.deepEqual(store(),{fish:7,stamp:13});
  choose('Journal');assert.equal((el('#drawing').innerHTML.match(/Hare seal/g)||[]).length,4);
  click('dismiss');visit.end();reduce.matches=false;
  const {keepsakes,...previous}=JSON.parse(saved.get(preview));
  assert.deepEqual(previous,baseline);
  console.log('New routes, manual net, 3 catches, seal printing and the cross-city journal passed');
}

// Returning players with finished v1 errands have no replay objects. Read
// the original clues, guide to a real city location and perform there.
const finished={
  'xiangyang.0':{won:true,seal:true,started:true,smith:'oar',shop:true,table:true,
    chart:[7,2,7,6,5,6,7,8,9],rescued:true,lifeline:true,traveler:true,cargo:[0,0,2]},
  'luoyang.0':{seal:true,started:true,won:true,table:true,shop:true,smith:'tuned',hits:5,reversed:true}
};
saved.set(preview,JSON.stringify(finished));
delete require.cache[require.resolve('./dist/engine/cityvisit.js')];
require('./dist/engine/cityvisit.js');
const again=W.cityVisit({map,towns,camera,canvas,trial,reduce,request:noop,leave:noop,
  changeSeason(){trial.s.turn=(trial.s.turn+1)%4;towns.dress(trial)}});
let clock=0;
Object.defineProperty(global,'performance',{value:{now:()=>clock}});
const step=()=>{
  clock+=1000/30;again.advance(1/30);
  const {eye,look,fov}=again.pose(1/30);
  camera.position.copy(eye);camera.lookAt(look);camera.fov=fov;camera.aspect=400/880;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();again.renderHUD();
};
for(const site of towns.sites){
  const river=site.id==='xiangyang';
  trial.s.turn=0;towns.dress(trial);reduce.matches=false;
  again.begin(site);step();
  const group=site.town.getObjectByName(river?'Ferry landing':'Avenue chimes');
  assert(group?.visible&&group.children.length===2);
  const name=site.town.children.find(o=>o.material?.defines?.LETTERS&&o.geometry.attributes.position.count===4&&o.geometry.attributes.position.array[1]>1.95);
  const corner=new T.Vector3().fromBufferAttribute(name.geometry.attributes.position,2)
    .add(new T.Vector3(site.p.x,3.4,site.p.y)).project(camera);
  assert(corner.y<.74&&Math.abs(corner.x)<.97,'keep the gate name clear of the walking controls');
  const initial=map.me.pitch;
  key('KeyW');for(let i=0;i<46;i++)step();key('KeyW',false);
  assert(map.me.pitch<initial-.12&&map.me.pitch>.13);
  again.down(pointer(9,255,412));again.drag(pointer(9,255,434));again.up(pointer(9,255,434));
  const angle=map.me.toPitch;
  key('KeyW');for(let i=0;i<16;i++)step();key('KeyW',false);
  closeTo(map.me.toPitch,angle);
  click('menu');choose('Return to gate');step();
  click('menu');choose('Journal');
  assert.equal(el('#drawing').innerHTML.match(/data-page=/g).length,2);
  choose(river?'Visit the ferry':'Visit the chimes');
  for(let i=0;i<2400;i++){step();if(!again.moving)break}
  assert(!again.paused&&!again.moving&&!el('#signal').hidden);
  assert(W.walkRoutes.gap(map.me,site.visits.gift)<.06);
  const mesh=group.getObjectByName(river?'Supply ferry':'Bronze bells');
  assert(mesh&&group.children.every(m=>m.visible&&m.instanceMatrix.array.every(Number.isFinite)));
  // Switching views at the river used to drop the ferry behind the
  // bridge rail or above the frame. Inspect the actual static geometry.
  site.group.updateMatrixWorld(true);
  for(const view of [0,2,1]){
    cameras[view].click();
    for(let j=0;j<75;j++)step();
    const checks=river?[[mesh,0,[-.08,.55,0]],[mesh,0,[.48,.29,.04]],
      [group.getObjectByName('Rescued skiff'),0,[.23,.23,0]]]:
      Array.from({length:5},(_,i)=>[mesh,i,[0,-.11,0]]);
    for(const [model,index,pos] of checks){
      const matrix=new T.Matrix4();model.getMatrixAt(index,matrix);
      const target=new T.Vector3(...pos).applyMatrix4(matrix).add(new T.Vector3(site.p.x,3.4,site.p.y));
      const screen=target.clone().project(camera);
      assert(Math.abs(screen.x)<.92&&Math.abs(screen.y)<.63&&Math.abs(screen.z)<1,'reward cropped');
      const ray=new T.Raycaster(camera.position,target.clone().sub(camera.position).normalize(),.03,target.distanceTo(camera.position)-.04);
      const walls=site.town.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.soft);
      assert.equal(ray.intersectObjects(walls,false).length,0,'reward obscured');
    }
  }
  const tapModel=(part,index,pos)=>{
    const mat=new T.Matrix4();part.getMatrixAt(index,mat);
    const screen=new T.Vector3(...pos).applyMatrix4(mat).add(new T.Vector3(site.p.x,3.4,site.p.y)).project(camera);
    assert(Math.abs(screen.x)<1&&Math.abs(screen.y)<1,'screen '+screen.toArray());
    const touch=pointer(6,(screen.x+1)*canvas.clientWidth/2,(1-screen.y)*canvas.clientHeight/2);
    again.down(touch);again.up({...touch,type:'pointerup'});step();
  };
  if(river){
    tapModel(mesh,0,[-.08,.55,0]);assert.match(text('flash'),/Two crews/);
    tapModel(group.getObjectByName('Rescued skiff'),0,[.23,.23,0]);assert.match(text('flash'),/three beats/);
  }else{
    for(let i=0;i<5;i++){
      tapModel(mesh,i,[0,-.11,0]);assert.equal(text('flash'),'Chime '+(i+1)+' · '+['Mid','Low','Mid','High','Mid'][i]);
    }
    key('Digit2');assert.equal(text('flash'),'Chime 2 · Low');
  }
  for(let i=0;i<155;i++)step();
  const position=mesh.instanceMatrix.array.slice();
  click('signal');assert(again.moving);
  for(let i=0;i<6;i++)step();
  assert.notDeepEqual(mesh.instanceMatrix.array,position);
  assert.match(text('flash'),river?/Two crews/:/echo/);
  for(let i=0;i<155;i++)step();
  assert(!again.moving);
  // No guide. A player following the straight road from the right side
  // of the gate should have time to notice both makers and use the gift.
  click('menu');choose('Return to gate');step();
  key('KeyW');
  const passes=new Map();
  for(let i=0;i<520;i++){
    step();
    for(const label of [...el('#callouts').children.filter(b=>!b.hidden).map(b=>b.attrs['aria-label']),
        text('action'),el('#signal').hidden?'':text('signal')])passes.set(label,(passes.get(label)||0)+1);
  }
  key('KeyW',false);
  for(const role of ['partyA','second']){
    const label=site.visits.targets[role].name;
    for(const tag of [label,'Talk · '+label])assert(passes.get(tag)>=10,site.id+' missed '+tag+' '+passes.get(tag));
  }
  assert(passes.get(river?'Signal ferry':'Ring chimes')>=36,'reward missed from the street');
  click('menu');choose('Next season');step();
  assert(!group.visible&&el('#signal').hidden);
  again.end();
}
assert.deepEqual(JSON.parse(saved.get(preview)),finished);
console.log('Completed v1 errands replay, guide and animate in their own season without rewriting progress');

// Apply the items recovered along the ramparts, then take them down.
// Neither choice should disturb the record of the original performance.
const unlocked=structuredClone(finished);
Object.assign(unlocked['xiangyang.0'],{ledge:true});
Object.assign(unlocked['luoyang.0'],{ledge:true,encore:[0,1,2,1,0]});
saved.set(preview,JSON.stringify(unlocked));
delete require.cache[require.resolve('./dist/engine/cityvisit.js')];
require('./dist/engine/cityvisit.js');
const equipped=W.cityVisit({map,towns,camera,canvas,trial,reduce,request:noop,leave:noop,changeSeason:noop});
trial.s.turn=0;towns.dress(trial);
for(const site of towns.sites){
  const river=site.id==='xiangyang',record=site.id+'.0';
  equipped.begin(site);equipped.pose(.03);equipped.renderHUD();
  click('menu');
  for(const on of [true,false]){
    choose('Journal');
    choose(river?(on?'Fly pilot’s knot':'Restore sun sail'):(on?'Hang my call':'Restore court tune'));
    const {displayOwn,...original}=JSON.parse(saved.get(preview))[record];
    assert.equal(displayOwn,on);assert.deepEqual(original,unlocked[record]);
    if(river)assert.equal(site.town.getObjectByName('Supply ferry').userData.pilot,on);
    else assert.equal(site.actor.returning.play(0),on?'Low':'Mid');
  }
  choose(river?'Visit the ferry':'Visit the chimes');
  function tick(){
    clock+=1000/30;
    equipped.advance(1/30);equipped.pose(1/30);equipped.renderHUD();
  }
  for(let i=0;i<900;i++){tick();if(!equipped.moving)break}
  assert(el('#action').hidden&&!el('#signal').hidden,[site.id,text("action"),text("task"),map.me.x,map.me.z,text("flash")].join(" "));
  key('KeyE');assert(equipped.moving);tick();
  click('answer');tick();assert(!el('#replies').hidden);
  const initial=text('task');
  key('Digit2');assert.equal(text('task'),initial);
  key('Digit1');assert(text('task').includes('✓'));tick();
  key('Escape');tick();assert(el('#replies').hidden);
  click('answer');tick();
  for(const note of river?[0,1,0,1]:[0,2,4,3,1]){
    el('#replies').children[note].click();tick();
  }
  assert(el('#replies').hidden);
  const gift=site.town.getObjectByName(river?'Silk streamers':'Jade knots');
  assert(gift.visible&&gift.instanceMatrix.array.every(Number.isFinite));
  assert.equal(JSON.parse(saved.get(preview))[record].salute,true);
  equipped.end();
  equipped.begin(site);tick();assert(gift.visible);equipped.end();
}
console.log('Pilot knot, wall tune, crew salute and chime duet passed with original journal intact');

// New camera and display controls. Render from real scene coordinates in both
// orientations and project the actual eyes, including the seated court pose.
async function inspect(){
  const events={};
  document.addEventListener=(name,fn)=>events[name]=fn;
  const v=W.cityVisit({map,towns,camera,canvas,trial,reduce,request:noop,leave:noop,changeSeason:noop});
  const step=(n=1)=>{
    for(let i=0;i<n;i++){
      v.advance(1/60);
      const {eye,look,fov,crop}=v.pose(1/60);
      camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.fov=fov;
      v.project(crop);camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld();
    }
  };
  const tapMenu=label=>el('#choices').children.find(b=>b.textContent===label).click();
  trial.s.turn=0;
  for(const s of towns.sites){
    towns.dress(trial);v.begin(s);reduce.matches=false;step(30);
    const clickRole=id=>el('#callouts').children.find(b=>b.attrs['aria-label']===s.visits.targets[id].name).onclick();
    const pinch=(a,b,y,ratio=2)=>{
      const width=canvas.clientWidth;
      const at=(id,delta)=>pointer(id,a+delta,y);
      v.down(at(1,-b));v.down(at(2,b));
      v.drag(at(1,-b*ratio));v.drag(at(2,b*ratio));
      v.up({...at(1,-b*ratio),type:'pointerup'});v.up({...at(2,b*ratio),type:'pointerup'});
      assert.equal(canvas.clientWidth,width);assert(!v.paused);step(40);
    };
    const m=map.me;
    for(const i of [0,1,2]){
      cameras[i].click();step(120);
      const before=camera.fov,point=new T.Vector3(.36,.31,.5).unproject(camera);
      const start=[m.x,m.z,m.yaw,m.pitch];
      pinch(canvas.clientWidth*.68,canvas.clientWidth*.085,canvas.clientHeight*.345);
      const screen=point.project(camera);
      closeTo(screen.x,.36);closeTo(screen.y,.31);
      closeTo(Math.tan(before*Math.PI/360)/Math.tan(camera.fov*Math.PI/360),2);
      assert(!el('#zoomReset').hidden);
      assert.deepEqual([m.x,m.z,m.yaw,m.pitch],start);
      click('zoomReset');step(40);closeTo(camera.fov,before);
      pinch(canvas.clientWidth/2,60,300);
      assert(!map.stick.x&&!map.stick.y&&camera.fov<before);
      v.wheel({deltaY:-500,preventDefault:noop});v.wheel({deltaY:-500,preventDefault:noop});step(40);
      closeTo(Math.tan(before*Math.PI/360)/Math.tan(camera.fov*Math.PI/360),3.5);
      key('Digit0');step(40);closeTo(camera.fov,before);
      const distance=()=>Math.hypot(camera.position.x-s.p.x-m.x,camera.position.z-s.p.y-m.z);
      const base=distance();
      pinch(canvas.clientWidth/2,87,310,.5);
      assert(!camera.view?.enabled&&camera.fov>before&&camera.fov<=107);
      if(i===1)assert(distance()>base+.1,'walking camera did not pull back');
      assert.match(text('zoomReset'),/^0.5×/);
      pinch(canvas.clientWidth/2,42,310,2);step(45);
      closeTo(camera.fov,before);assert(el('#zoomReset').hidden);
    }
    cameras[1].click();step(120);
    pinch(canvas.clientWidth*.68,30,324);
    const pre=camera.fov,projection=camera.projectionMatrix.clone(),pos=camera.position.clone();
    clickRole('magistrate');step(75);assert(v.paused&&!camera.view?.enabled);
    assert(document.body.classList.contains('speaking'));click('dismiss');step(80);
    closeTo(camera.fov,pre);closeTo(pos.distanceTo(camera.position),0);
    camera.projectionMatrix.elements.forEach((a,i)=>closeTo(a,projection.elements[i]));
    assert(!document.body.classList.contains('speaking'));
    click('zoomReset');step(50);
    reduce.matches=true;
    for(const [w,h] of [[390,844],[844,390]]){
      canvas.clientWidth=w;canvas.clientHeight=h;
      for(const role of ['table','second','magistrate','traveler','shop','partyA','partyB']){
        const p=s.visits.targets[role],king=role==='table';
        const a=king?s.court.find(q=>q.kind==='ruler'):p.person;
        const floor=king?s.hallAt[1]-.004:towns.floor(s,p.x,p.z);
        Object.assign(m,{x:p.x,z:p.z,y:floor,foot:floor,vx:0,vz:0});
        clickRole(role);step();
        assert(v.paused&&document.body.classList.contains('speaking'),role);
        const dy=W.figures.TALL*a.size*(king?1.072:1.632);
        const face=new T.Vector3(s.p.x+a.x,3.4+(a.y??towns.floor(s,a.x,a.z))+dy,s.p.y+a.z).project(camera);
        assert(Math.abs(face.x-(w<h?0:-.49))<.04&&Math.abs(face.y-(w<h?.494:.14))<.04,role+' framing');
        click('dismiss');step();
      }
    }
    canvas.clientWidth=390;canvas.clientHeight=844;
    document.documentElement={requestFullscreen(){document.fullscreenElement=this;events.fullscreenchange()}};
    document.exitFullscreen=()=>{document.fullscreenElement=null;events.fullscreenchange()};
    click('fullWalk');await Promise.resolve();
    assert(!v.paused&&el('#fullWalk').attrs['aria-label']==='Exit full screen');
    assert.equal(el('#fullView').attrs['aria-pressed'],'true');
    click('fullWalk');await Promise.resolve();
    assert.equal(el('#fullWalk').attrs['aria-pressed'],'false');
    click('menu');tapMenu('Full screen');await Promise.resolve();
    assert(!v.paused&&el('#fullView').attrs['aria-pressed']==='true');
    click('menu');tapMenu('Exit full screen');await Promise.resolve();
    assert(!v.paused&&el('#fullView').attrs['aria-pressed']==='false');
    document.documentElement.requestFullscreen=()=>Promise.reject(Error());
    click('menu');tapMenu('Full screen');await Promise.resolve();
    assert.match(text('speech'),/unavailable/);click('dismiss');
    v.begin(s);step(5);
    const oldZ=map.me.z;
    v.down(pointer(61,44,677));v.drag(pointer(61,44,615));
    step(6);pinch(280,61,405,.5);
    assert(map.me.z<oldZ-.15&&map.stick.y>.9,'walking should continue during zoom');
    v.up({...pointer(61,44,615),type:'pointerup'});step(30);
    click('zoomReset');step(5);
    if(s.id==='xiangyang'){
      click('places');
      const atlas=el('#choices').children.at(-1);
      atlas.onclick({target:{closest:k=>k==='[data-landing]'}});
      assert(!v.paused);
      pinch(280,55,396,.5);
      step(650);
      assert(W.walkRoutes.gap(map.me,s.visits.gift)<.1,'pinching interrupted route to ferry');
    }
    v.end();
  }
  console.log('Both cities passed pinch, wheel, reset, conversation framing, lens return and mocked fullscreen checks');
}
inspect().catch(e=>{console.error(e);process.exitCode=1});
