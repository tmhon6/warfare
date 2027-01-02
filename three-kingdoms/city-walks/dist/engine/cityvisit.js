// One visit, with an independent record of seals for each city and season.
// The campaign's army, treasury, scenario state and saved games stay untouched.
(function(W,T){
'use strict';
const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
const {min,max,abs,exp,hypot,cos,sin,PI,atan2}=Math,clamp=(v,l=0,h=1)=>max(l,min(h,v)),mix=(a,b,t)=>a+(b-a)*t;
const R=W.walkRoutes,names=['Spring','Summer','Autumn','Winter'];
const point=new T.Vector3(),cameraVec=new T.Vector3();
const choice=(label,run,primary=false)=>({label,run,primary});
const key='warfare.cityVisit.v1';
let book={},storable=true;
try{book=JSON.parse(localStorage.getItem(key)||'{}');if(!book||typeof book!=='object'||Array.isArray(book))book={}}catch{storable=false;book={}}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(book))}catch{storable=false}};
const coats={
  magistrate:['long','guan','beard','#264d99'],second:['short','scarf','beard','#b64224'],
  shop:['short','knot','beard','#a25128',null,'#7ed3ba'],traveler:['long','straw',null,'#90509b','basket'],
  partyA:['long','buns','shawl','#9a2858','parasol'],partyB:['short','cap','beard','#47632a','bundle']
};
// Cloth, headwear and carried objects distinguish the two streets even
// when the dye is hard to see. Reuse the animated pieces in the crowd rig.
const imperialDress={
  magistrate:['long','guan','beard','#782138',null,'#edc581'],
  shop:['long','buns','shawl','#71448a',null,'#ffdda4'],
  second:['short','cap','beard','#334968',null,'#f3985a'],
  partyA:['short','scarf','shawl','#973525','bundle','#ffe8ae'],
  partyB:['long','cap',null,'#1c6867',null,'#e9b261']
};
// The boatmen fly a sail and ripples. The palace watch flies a bronze bell.
// Dye and embroidery share the moving cloth, so no emblem floats off the folds.
function banner(river){
  const c=W.kitArt.canvas(480,288),g=c.getContext('2d'),noise=W.kitArt.rand(river?117:763);
  const silk=river?'#92291e':'#293c58',gold='#f5ce80';
  g.fillStyle=silk;g.fillRect(0,0,480,288);
  g.lineJoin='round';g.lineCap='round';
  g.strokeStyle=gold;g.fillStyle=gold;
  g.lineWidth=4;g.strokeRect(16,16,448,256);
  g.lineWidth=1.7;g.strokeRect(23,23,434,242);
  for(const x of [44,436])for(const y of [42,246]){
    g.save();g.translate(x,y);g.rotate(PI/4);g.fillRect(-8,-8,16,16);g.restore();
  }
  for(const x of [47,433]){
    for(let i=0;i<7;i++){const y=71+i*24;g.beginPath();g.moveTo(x,y-6);g.lineTo(x+5,y);g.lineTo(x,y+6);g.lineTo(x-5,y);g.closePath();g.stroke()}
  }
  g.lineWidth=5;g.beginPath();g.arc(240,144,103,0,PI*2);g.stroke();
  g.beginPath();g.arc(240,144,93,0,PI*2);g.fill();
  g.fillStyle=g.strokeStyle=silk;g.lineWidth=6;
  const line=(pairs,solid=false)=>{
    g.beginPath();for(const [x,y] of pairs)g.lineTo(x,y);
    if(solid)g.fill();else g.stroke();
  };
  if(river){
    line([[166,160],[218,170],[270,169],[314,154],[283,186],[194,186]],true);
    line([[225,169],[225,72],[187,88],[225,91]]);
    g.beginPath();g.moveTo(234,76);g.bezierCurveTo(264,102,283,115,287,155);g.lineTo(234,161);g.fill();
    g.strokeStyle=gold;g.lineWidth=3;
    for(let j=0;j<3;j++)line([[231,117+14*j],[273+j*6,114+j*14]]);
    g.strokeStyle=silk;g.lineWidth=4;
    for(let j=0;j<2;j++){
      g.beginPath();g.moveTo(188,196+12*j);
      for(let i=0;i<4;i++)g.quadraticCurveTo(201+i*26,206+12*j,214+i*26,196+12*j);
      g.stroke();
    }
  }else{
    g.beginPath();g.arc(240,89,18,PI,2*PI);g.stroke();
    line([[199,96],[281,96],[289,175],[303,196],[177,196],[191,175]],true);
    line([[240,195],[240,213]]);
    g.strokeStyle=gold;g.lineWidth=4;
    for(const y of [107,170,184])line([[190,y],[289,y]]);
    for(const x of [211,224,256,269])for(const y of [122,138,154]){
      g.beginPath();g.arc(x,y,3.9,0,2*PI);g.fillStyle=gold;g.fill();
    }
    line([[240,109],[240,169]]);
  }
  // Cross threads and sun-bleached edges.
  for(let x=0;x<480;x++){
    g.fillStyle='rgba(32,15,13,'+(.16*(.5+.5*sin(x*.045))+.16*noise())+')';
    g.fillRect(x,0,1,288);
  }
  for(let i=0;i<2500;i++){
    g.fillStyle=i%3?'#f8deac21':'#391c1c22';g.fillRect(noise()*480,noise()*288,noise()*22,noise()*1.8);
  }
  for(let i=0;i<120;i++)g.clearRect(480-noise()**3*23,noise()*288,23,noise()*3+.6);
  return new T.CanvasTexture(c);
}
// Hang two scrolls against the sloped faces of the south gate. The silk
// and the shop puzzle both use the painter's original, weathered beam.
function silkwork(s,art,river){
  const c=W.kitArt.canvas(160,400),g=c.getContext('2d');
  const texture=new T.CanvasTexture(c),material=new T.MeshBasicMaterial({map:texture,alphaTest:.5});
  const gate=s.gates.find(g=>g.main),y=river?.56:.67,slope=.09/(river?1.25:1.55);
  const geom=new T.PlaneGeometry(.26,.65);
  const pair=[-1,1].map(sign=>{
    const piece=new T.Mesh(geom,material);
    piece.name='Gate silk';piece.visible=false;
    piece.position.set(sign*(river?1.01:.79),y,gate.z+(river?.75-slope*y+.014:1.019));
    piece.rotation.x=river?-Math.atan(slope):0;s.town.add(piece);
    return piece;
  });
  let last;
  function dress(motif){
    if(last===motif)return;
    last=motif;
    for(const p of pair)p.visible=!!motif;
    if(!motif)return;
    const pine=motif===2,seed=W.kitArt.rand(812),gold='#f2c675';
    g.clearRect(0,0,160,400);
    g.fillStyle=pine?'#1d5953':'#93281e';g.fillRect(9,10,142,334);
    g.fillStyle=gold;g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(15,18,130,318);
    for(const y of [6,343]){g.fillRect(0,y,160,9);g.fillStyle='#603420';g.fillRect(4,y+3,152,5);g.fillStyle=gold}
    for(let j=0;j<11;j++){
      const x=15+j*13;
      g.fillRect(x,352,3,12);g.fillRect(x-2,364,7,24+seed()*10);
    }
    for(const y of [48,172,296]){
      g.save();g.translate(80,y);g.rotate(PI/4);
      g.strokeRect(-17,-17,34,34);g.fillRect(-10,-10,20,20);g.restore();
    }
    const subjects=pine?[21,519]:river?[97,247]:[195,347];
    for(const [i,y] of [110,234].entries()){
      g.fillRect(21,y-49,118,98);
      g.drawImage(art,subjects[i]*1.6,16,160,128,24,y-46,112,92);
    }
    for(let x=10;x<150;x++){
      g.fillStyle='rgba(35,12,6,'+(.1+.07*cos(x*.16)+seed()*.075)+')';
      g.fillRect(x,11,1,332);
    }
    for(let j=0;j<360;j++){g.fillStyle=j%3?'#ffd49947':'#27110f50';g.fillRect(10+seed()*135,12+seed()*330,seed()*6,seed()*3)}
    texture.needsUpdate=true;
  }
  return {dress,silk:c};
}
const portraits=['table','second','magistrate','shop','traveler'];
function stageCast(towns,s,graph){
  // Share the offline paintings between both cities and the dialogue.
  // While an image decodes, the original animated rig is still available.
  function sheet(id,key){
    const image=$(id);
    if(!image)return;
    if(!towns.models[key]){
      const tex=towns.models[key]=new T.Texture(image);
      const ready=()=>{tex.needsUpdate=true;towns.map.draw()};
      if(image.naturalWidth)ready();
      else image.addEventListener?.('load',ready,{once:true});
    }
    return towns.wash(towns.models[key],{opera:true,look:s.look});
  }
  const cast=sheet('#castAtlas','operaSheet'),guests=sheet('#travelAtlas','travelSheet');
  const river=s.id==='xiangyang';
  const group=s.company=new T.Group();
  group.visible=false;s.town.add(group);
  for(const role of [...portraits,'partyA','partyB']){
    const material=portraits.includes(role)?cast:guests;
    if(!material)continue;
    const image=material.uniforms.map.value.image;
    const ruler=role==='table';
    const person=ruler?s.court.find(p=>p.kind==='ruler'):graph.targets[role].person;
    const geo=W.figures.opera(role,river);
    const body=new T.Mesh(geo,material),outline=new T.Mesh(geo,towns.ink());
    body.name=role;body.add(outline);outline.renderOrder=-1;
    body.visible=false;group.add(body);
    let facing;
    person.costume={pose(x,y,z,turn,size,t,px,pz){
      if(!image.naturalWidth||!group.visible)return false;
      const near=easeIn((1.7-hypot(x-px,z-pz))/1.08);
      const greet=atan2(px-x,pz-z);
      const target=person.face??turn+near*clamp(R.angle(greet-turn),ruler?-.32:-PI,ruler?.32:PI);
      if(facing==null||towns.map.reduce||person.face!=null)facing=target;
      else facing+=R.angle(target-facing)*.24;
      const breath=towns.map.reduce?0:sin(t*2+person.c*PI);
      body.position.set(x,y,z);body.scale.set(size,size*(1+.007*breath),size);
      body.rotation.set(.013*breath,facing,0,'YXZ');
      body.visible=true;
      return true;
    }};
  }
  function easeIn(q){q=clamp(q);return q*q*(3-2*q)}
}
function actors(towns,s,graph){
  const P=W.figures.P,me=towns.figures(s,'hero',1);
  const hero={coat:new T.Color('#1c6773'),sash:new T.Color('#f0b854'),wear:[P.short,P.knot,0,P.shawl],hold:0};
  const dress=s.id==='luoyang'?{...coats,...imperialDress}:coats;
  for(const [id,[style,hat,extra,dye,load,belt]] of Object.entries(dress)){
    const p=graph.targets[id].person;
    p.coat=new T.Color(dye);p.sash=new T.Color(belt||'#ffcc67');p.wear=[P[style],P[hat],P[load]||0,P[extra]||0];
    p.hold=id==='magistrate'?.85:id==='partyB'?.9:.18;p.size=1.09;p.fixed=true;
  }
  // The traveler takes one of the two places by the well. Keep the other
  // speaker clear of the traveler's straw hat and the porter's shoulder pole.
  const traveler=graph.targets.traveler.person;
  s.idle=s.idle.filter(p=>p.fixed||p.role||p.shop||p.kind!=='folk'||hypot(p.x-traveler.x,p.z-traveler.z)>.23);
  stageCast(towns,s,graph);
  if(towns.models.travelSheet)me.mesh.material.uniforms.map.value=towns.models.travelSheet;
  let clothTime=0;
  const canvas=W.kitArt.canvas(64),g=canvas.getContext('2d'),shade=g.createRadialGradient(32,32,0,32,32,32);
  shade.addColorStop(0,'#291208a8');shade.addColorStop(.39,'#311b106e');shade.addColorStop(1,'#38201400');
  g.fillStyle=shade;g.fillRect(0,0,64,64);
  const obj=new T.Object3D(),shadow=new T.Mesh(new T.PlaneGeometry(.16,.2),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5}));
  shadow.rotation.x=-PI/2;s.town.add(shadow);
  const lamp=new T.Mesh(new T.PlaneGeometry(.34,.205,14,4),new T.MeshBasicMaterial({map:banner(s.id==='xiangyang'),side:T.DoubleSide,alphaTest:.55}));
  const L=s.ladder;
  lamp.position.set(L.prize+.17,L.h+.577,L.wall-.16);s.town.add(lamp);
  lamp.name='Watch banner';
  const cloth=lamp.geometry.attributes.position;
  const baseCloth=cloth.array.slice();
  let turn=PI,wind=0,unfurled=0;
  function update(m,visible,climbing,raised,dt,still=false){
    if(m){display.animate(dt,still);returning.animate(dt,still,m)}
    lamp.visible=!!m||!!raised;
    if(raised){
      unfurled=still?1:min(1,unfurled+dt*1.7);
      wind+=still?0:dt;
      const open=.14+.86*unfurled*unfurled*(3-2*unfurled);
      lamp.scale.x=open;lamp.position.x=L.prize+.17*open;
      for(let i=0;i<cloth.count;i++){
        const u=baseCloth[i*3]/.34+.5,top=baseCloth[i*3+1];
        const swell=sin(5.4*wind-u*7.7+top*3);
        cloth.setY(i,top+u*(.012*swell-.009));
        cloth.setZ(i,u*.029*swell);
      }
      cloth.needsUpdate=true;
    }else{
      unfurled=0;lamp.scale.x=.14;lamp.position.x=L.prize+.17*.14;
    }
    me.mesh.visible=me.ink.visible=visible;shadow.visible=visible&&!climbing;
    if(!m)return;
    const pace=hypot(m.vx,m.vz);
    const aim=climbing?PI:pace>.025?atan2(m.vx,m.vz):PI-m.yaw;
    turn+=R.angle(aim-turn)*(1-exp(-dt*15));
    obj.position.set(m.x,m.y,m.z);
    obj.rotation.set(climbing?-.14:0,turn,0);obj.updateMatrix();
    hero.hold=climbing?1.18:0;
    if(!still)clothTime+=dt;
    me.put(hero,obj.matrix,m.far/.168*PI,climbing?1.24:min(1,pace*2),clothTime);me.done();
    shadow.position.set(m.x,m.foot+.006,m.z);
  }
  update(null,false,false,false,0);
  const river=s.id==='xiangyang',art=towns.models[river?'crossing':'riders'].image;
  const display=W.festivalArt(s,river),returning=W.homecoming(towns,s,river);
  function celebrate(design,plain=false){
    display.set(design);
    const style=plain?0:design;
    hero.coat.set(['#1c6773','#284988','#b83e2b'][style]);
    hero.wear[1]=[P.knot,P.cap,P.scarf][style];
  }
  return {update,art,celebrate,returning,box:W.watchBox(towns,s,river),...silkwork(s,art,river)};
}
W.cityVisit=function({map,towns,camera,trial,request,canvas,reduce,leave,changeSeason}){
  const panel=$('#sheet'),joy=$('#joy'),nub=joy.firstChild,ui=$('#walk'),task=$('#task'),marker=$('#callouts');
  let survey=null,answer=null;
  let s,graph,actor,river,state,errand,which=1,trail=[],trip=null,active=null,pinned=null,compass=null;
  let releaseTime=0,overlook=0,settle=false,watching=false,reveal=0;
  let lastTalk=null,turning=null,walk=false,wall=false,climb=null,mode=1,tilt=0,reset=false,lesson=0,flashTimer,held={};
  const actions=$('#action'),go=$('#guide'),goal=$('#goal'),symbols={};
  const who=()=>river?'Xiangyang':'Luoyang';
  const logId=()=>s.id+'.'+trial.s.turn;
  function notify(text){
    const flash=$('#flash');flash.classList.remove('screenHelp');clearTimeout(flashTimer);
    flash.textContent=text;flash.hidden=false;$('#lesson').hidden=true;
    flashTimer=setTimeout(()=>flash.hidden=true,2500);
  }
  // The player can inspect the scene without changing the boom, collision
  // checks, or the world coordinates used to pick people and objects.
  const widest=.5,closest=3.5;
  let zoom=1,lens=1,focus=null;
  const center=new T.Vector2(),shift=new T.Vector2();
  const zoomButton=$('#zoomReset');
  function magnify(value,x=canvas.clientWidth/2,y=canvas.clientHeight/2){
    const previous=zoom;
    zoom=clamp(value,widest,closest);
    if(abs(zoom-1)<.008)zoom=1;
    // Offset in units of the cropped viewport. Keep the point under
    // the fingers (or the cursor) fixed and never expose a blank edge.
    const ratio=max(1,zoom)/max(1,previous),limit=max(0,zoom-1)*.5;
    center.x=clamp(center.x*ratio+(x/canvas.clientWidth-.5)*(ratio-1),-limit,limit);
    center.y=clamp(center.y*ratio+(y/canvas.clientHeight-.5)*(ratio-1),-limit,limit);
    zoomButton.hidden=zoom===1;
    zoomButton.textContent=zoom.toFixed(abs(zoom-1)<.05?2:1)+'×  ↺';
    request();
  }
  zoomButton.onclick=()=>magnify(1);
  function wheel(e){
    if(!walk||survey||panel.open)return;
    e.preventDefault();
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);
    magnify(zoom*exp(clamp(-pixels*(e.ctrlKey?.009:.002),-.42,.42)),e.clientX,e.clientY);
  }
  function speakTo(p){
    const ruler=p.role==='table',m=map.me;
    const person=ruler?s.court.find(a=>a.kind==='ruler'):p.person;
    if(!person)return;
    const bearing=atan2(m.x-person.x,m.z-person.z);
    turning=person;
    const angle=person.face=ruler?person.t+clamp(R.angle(bearing-person.t),-.32,.32):bearing;
    const floor=person.y??towns.floor(s,person.x,person.z);
    focus={x:s.p.x+person.x,z:s.p.y+person.z,angle,ruler,
      y:3.4+floor+W.figures.TALL*(ruler?1.072:1.632)*person.size,
      prior:{yaw:m.yaw,toYaw:m.toYaw,pitch:m.pitch,toPitch:m.toPitch,arrivalPitch:m.arrivalPitch},
      boomYaw,boomPitch,settle,releaseTime,overlook,opening:true,t:0};
    map.talk=[person.x,person.z];
    document.body.classList.add('speaking');
  }
  function pullBack(){
    document.body.classList.remove('speaking');
    if(!focus?.opening)return;
    Object.assign(map.me,focus.prior);
    ({boomYaw,boomPitch,settle,releaseTime,overlook}=focus);
    focus=focus.t?{opening:false,t:0}:null;
  }
  function dialoguePose(dt,street){
    const a=focus;
    let target=street;
    if(a.opening){
      // Keep the eye line in free space above the sheet, or to its left
      // when the controls dock on a landscape display.
      const aspect=canvas.clientWidth/canvas.clientHeight,wide=aspect>=1.2;
      const height=wide?.086:a.ruler?.139:.124;
      const offset=wide?min(.245,232/canvas.clientWidth)*aspect*height:0;
      const dx=sin(a.angle),dz=cos(a.angle),dist=.19;
      const look=new T.Vector3(a.x+dz*offset,a.y-height*(wide?.07:.247),a.z-dx*offset);
      const eye=look.clone();eye.x+=dx*dist;eye.z+=dz*dist;
      target={eye,look,fov:360/PI*Math.atan(height/(2*dist))};
    }
    if(!a.from){
      // Interpolate from the last frame, including a partially completed
      // move if a conversation was dismissed early. Rotate the line of
      // sight by the short arc even when the speaker is behind us.
      const dir=camera.getWorldDirection(new T.Vector3());
      a.from={eye:camera.position.clone(),dir,fov:camera.fov,
        crop:camera.view?.enabled?new T.Vector2(camera.view.offsetX/camera.view.width,camera.view.offsetY/camera.view.height):new T.Vector2()};
      a.duration=max(.52,a.from.eye.distanceTo(target.eye)*.44,
        dir.angleTo(target.look.clone().sub(target.eye))*.25);
    }
    a.t=reduce.matches?1:min(1,a.t+dt/a.duration);
    if(a.t===1){
      if(!a.opening)focus=null;
      return target;
    }
    request();
    const t=ease(a.t),from=a.from,to=target.look.clone().sub(target.eye).normalize();
    const yaw=atan2(from.dir.x,from.dir.z);
    const angle=yaw+t*R.angle(atan2(to.x,to.z)-yaw);
    const pitch=mix(Math.asin(clamp(from.dir.y,-1,1)),Math.asin(clamp(to.y,-1,1)),t);
    const eye=from.eye.clone().lerp(target.eye,t);
    const look=new T.Vector3(sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch)).add(eye);
    return {eye,look,fov:mix(from.fov,target.fov,t),crop:from.crop.clone().lerp(target.crop||new T.Vector2(),t)};
  }
  function release(){
    if(map.stick)map.stick.x=map.stick.y=0;
    map.held?.clear();held={};pair=null;nub.style.transform='';joy.removeAttribute('style');
  }
  function stop(){
    trip=null;watching=false;endAnswer();release();
    if(map.me){map.me.moving=false;map.me.vx=map.me.vz=map.me.run=0}
  }
  function close(){
    if(survey&&!survey.returning)leaveLookout();
    pullBack();
    if(panel.open)panel.close();map.talk=null;$('#speaker').hidden=true;
    if(turning){delete turning.face;turning=null}
    $('#drawing').replaceChildren();$('#choices').replaceChildren();request();
  }
  function show({title,body='',actions=[],markup='',mount}){
    panel.classList.toggle('crafting',markup.includes('class="pool"')||markup.includes('class="sealDesk"'));
    panel.classList.toggle('charting',markup.includes('data-river-chart'));
    const same=panel.open&&$('#heading').textContent===title;
    const scroll=same?panel.scrollTop:0,pick=same?document.activeElement?.dataset?.pick:null;
    const previous=panel.open;
    stop();$('#flash').hidden=true;
    $('#location').textContent=who()+'   ·   '+names[trial.s.turn];
    const column=map.talk?portraits.indexOf(lastTalk?.role):-1;
    const image=$('#castAtlas');
    $('#speaker').hidden=column<0;
    if(column>=0){
      image.style.left=(-100*column)+'%';image.style.top=river?'0%':'-100%';
      image.alt=column===0?(river?'Governor':'Emperor'):lastTalk.name;
    }
    $('#heading').textContent=title;$('#speech').textContent=body;
    $('#drawing').innerHTML=markup;const buttons=$('#choices');buttons.replaceChildren();buttons.classList.remove('seals');buttons.classList.remove('stops');
    for(const a of actions){
      const b=document.createElement('button');b.type='button';b.textContent=a.label;b.disabled=!!a.disabled;
      if(a.primary)b.className='primary';
      b.onclick=()=>{if(!b.disabled)a.run()};buttons.append(b);
    }
    if(!panel.open)panel.showModal();
    mount?.(panel);
    if(previous){
      const key=pick!=null&&/^\d+$/.test(pick)&&panel.querySelector('[data-pick="'+pick+'"]:not(:disabled)');
      const seal=same&&buttons.classList.contains('seals')&&buttons.querySelector('button:not(:disabled)');
      (key||seal||$('#heading')).focus?.({preventScroll:true});
    }
    panel.scrollTop=scroll;request();
  }
  panel.oncancel=e=>{e.preventDefault();close()};
  $('#dismiss').onclick=close;
  panel.onclick=e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right)close()}};
  const discover=(label,id)=>choice(label,()=>{close();seek(id)});
  const motif=(st=state)=>[1,2].includes(st?.silk)?st.silk:0;
  const festival=(st=state)=>st?.festival===1||st?.festival===2?st.festival:0;
  const celebration=()=>river?'Kites over the Han':'The avenue of lights';
  function interview(p){
    const first=p.role==='partyA',other=graph.targets[first?'partyB':'partyA'];
    const theme=river?['Swallow','Carp']:['Star','Lotus'];
    const goods=river?'kites':'lanterns';
    const labels=river?['Reed','Wave','Fish']:['Sun','Moon','Cloud'];
    // The second clue compares the two marks left after fixing one.
    // Different answers by city and season, independent of the main errand.
    const code=['201','120','012','210','102','021','201','120'][trial.s.turn+(river?0:4)];
    const sequence=Array.from(code,Number),fixed=(trial.s.turn+(river?0:1))%3;
    const [a,b]=sequence.filter((_,i)=>i!==fixed);
    const clueA=labels[sequence[fixed]]+' goes '+['first','in the middle','last'][fixed]+'.';
    const clueB=labels[b]+' comes after '+labels[a]+'.';
    const heard=state.witnesses=((state.witnesses|0)&3)|(first?1:2);
    save();
    function chooseDesign(){
      const selected=festival(),actions=[];
      for(let i=1;i<=2;i++)if(i!==selected)actions.push(choice(theme[i-1]+' '+goods,()=>{
        state.festival=i;actor.celebrate(i,state.plainCoat);save();chooseDesign();
      },!selected&&i===1));
      if(selected)actions.push(choice(state.plainCoat?'Wear festival coat':'Wear travel coat',()=>{
        state.plainCoat=!state.plainCoat;
        actor.celebrate(selected,state.plainCoat);save();chooseDesign();
      }));
      if(selected)actions.unshift(choice(river?'Walk to the bridge':'Walk the avenue',()=>{
        close();
        if(!river&&can(graph.targets.partyA)){faceFestival();return}
        seek(river?'magistrate':'partyA');if(trip)trip.festival=true;
      },true));
      actions.push(choice('Keep walking',close));
      const where=river?'swing above the bridge':'light the avenue inside the gate';
      show({title:selected?celebration():'The seals release',body:selected?
        theme[selected-1]+' '+goods+' '+where+'. You wear '+(state.plainCoat?'your travel coat.':selected===1?'an indigo coat and cap.':'a red coat and headscarf.')+' Ask either neighbor to change the design.':
        'The chest opens. Inside lie two designs and matching festival clothes. Choose what the city will wear this season.',actions});
    }
    if(festival()||state.unlatched===true)return chooseDesign();
    if(heard!==3){
      const message=river?(first?'The river wind is perfect. But our kite silk is locked away.':'I wove the kite tails. The last storm washed the order off our chest.'):
        (first?'The palace asks for light along the avenue. My lantern frames are locked away.':'I wrote a verse to remember the three seals. Rain took the first line.');
      const place=first?(river?'near the well':'by the palace road'):'inside the south gate';
      show({title:p.name+' · '+celebration(),body:message+' I remember one thing. '+(first?clueA:clueB)+' Ask the '+other.name.toLowerCase()+' '+place+'.',
        actions:[discover('Find '+other.name,other.role),choice('Keep walking',close)]});
      return;
    }
    const glyphs=river?[
      'M9 31Q13 16 14 6M14 8l1-5M11 22L5 13M11 25l9-13M21 31l3-23M21 27l7-11M22 21l-4-5',
      'M2 15Q10 15 13 8C19 0 29 6 26 12Q24 15 21 11Q14 13 12 18Q9 21 2 21M3 27Q8 29 14 24T29 24',
      'M2 16Q11 3 23 14L30 9V23L23 18Q12 30 2 16ZM11 10Q15 16 11 22M8 15v1M13 10l5-5 2 7'
    ]:[
      'M23 16a7 7 0 1 1-14 0a7 7 0 1 1 14 0M16 2v4m0 20v4M2 16h4m20 0h4M6 6l3 3m14 14 3 3M6 26l3-3M23 9l3-3',
      'M23 4A13 13 0 1 0 28 23Q16 24 15 14Q14 7 23 4Z',
      'M9 25C0 25 0 14 8 14C6 2 25 2 24 13C32 12 32 23 24 23H13Q8 20 13 17Q17 15 17 18'
    ];
    function lock(keys=[],hint=false){
      if(keys.join('')===code){state.unlatched=true;save();return chooseDesign()}
      const mistake=keys.length===3,actions=labels.map((l,i)=>({...choice(l,()=>lock([...keys,i])),disabled:keys.includes(i)}));
      const wrong=keys.findIndex((v,i)=>v!==sequence[i]);
      const advice=wrong<0?'Next · '+labels[sequence[keys.length]]:
        wrong===0?'Reset and start with '+labels[sequence[0]]+'.':'Undo once, then tap '+labels[sequence[wrong]]+'.';
      const status=mistake?(keys[fixed]!==sequence[fixed]?clueA:clueB):hint?advice:'Tap the seals in order';
      const slots=[0,1,2].map(i=>{
        const k=keys[i];
        return '<span>'+(k==null?'·':labels[k])+'</span>';
      }).join('');
      actions.push(choice('Undo',()=>lock(keys.slice(0,-1))),choice('Hint',()=>lock(keys,true)),choice('Reset',()=>lock()));
      actions[3].disabled=actions[5].disabled=!keys.length;
      if(mistake){actions[4]=choice('Try again',()=>lock(),true);actions[5]=choice('Leave',close)}
      show({title:'The festival chest',body:clueA+' '+clueB+' Use each seal once.',
        markup:'<div class="latch">'+slots+'</div><div class="fit" role="status">'+(mistake?'Still locked · ':'')+status+'</div>',
        actions,mount(){
          const buttons=$('#choices');
          buttons.classList.add('seals');
          glyphs.forEach((d,i)=>{
            const key=buttons.children[i];
            key.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="'+d+'"/></svg>'+labels[i];
          });
        }});
    }
    lock();
  }
  // Keep the historical journal performance separate from what a visitor
  // chooses to hang on the avenue or paint on the returning sail.
  const custom=(st,r)=>r?!!st.ledge:
    Array.isArray(st.encore)&&st.encore.length===5&&st.encore.every(n=>[0,1,2].includes(n));
  function streetPage(st,r){
    const original=W.readVisitPage(st,r,trial.s.turn);
    if(!original)return null;
    const marked=st.salute===true?{...original,salute:true}:original;
    if(st.displayOwn!==true||!custom(st,r))return marked;
    return r?{...marked,pilot:true}:{...marked,score:st.encore,echo:false};
  }
  function dressGates(){
    for(const site of towns.sites)if(site.actor){
      const st=book[site.id+'.'+trial.s.turn]||{};
      site.actor.returning.set(streetPage(st,site.id==='xiangyang'));
      site.actor.dress(motif(st));site.actor.celebrate(festival(st),st.plainCoat);
    }
  }
  function painting(){
    const shop=can(graph.targets.shop),hung=motif(),pieces=state.leaves;
    const ready=pieces==='0123'||hung;
    const type=river?'sails':'riders',place=river?'grain shop':'bookshop';
    const captions=river?['Pine on the left','Tall mast','Sun and small boat','Pine on the right']:
      ['Pine on the left','Sun over the riders','Riders on the open road','Pine on the right'];
    const detail=river?'Four sailboats cross the Han. The tallest mast is just left of the sun.':
      'Seven riders race east. The sun hangs above the third horse.';
    const labels=['',type,'pines'];
    function crop(start,width,label){
      const c=W.kitArt.canvas(width,160);
      c.setAttribute('role','img');c.setAttribute('aria-label',label);
      c.getContext('2d').drawImage(actor.art,start,0,width,160,0,0,width,160);
      return c;
    }
    function mount(){
      const box=document.createElement('div');box.className='panels';
      const row=document.createElement('div');
      row.className=hung?'mounted':'';
      function textile(){
        const c=W.kitArt.canvas(160,400);
        c.setAttribute('aria-hidden','true');c.getContext('2d').drawImage(actor.silk,0,0);
        row.append(c);
      }
      if(hung)textile();
      row.append(box);
      if(hung)textile();
      $('#drawing').append(row);
      for(let i=0;i<2;i++)box.append(crop(i*512,512,captions.slice(i*2,i*2+2).join(', ')));
    }
    function hang(n){
      state.silk=n;save();actor.dress(n);painting();
    }
    function walkToShop(){
      close();seek('shop');if(trip)trip.mend=true;
    }
    if(!shop||ready){
      const change=shop&&ready;
      const body=hung?'Twin silks with '+labels[hung]+' now hang at the south gate. '+detail:
        ready?'The four pieces fit. Choose a design for this season’s gate silks.':
        detail+' A copy at the '+place+' fell apart. Mend it to decorate the gate.';
      const actions=[];
      if(change){
        if(hung)actions.push(choice('Walk to the gate',()=>{
          close();seek('magistrate');if(trip)trip.silks=true;
        },true));
        if(hung!==1)actions.push(choice(river?'Hang sails':'Hang riders',()=>hang(1),!hung));
        if(hung!==2)actions.push(choice('Hang pines',()=>hang(2)));
      }else if(!wall&&!climb)actions.push(choice('Walk to '+place,walkToShop,true));
      actions.push(choice('Keep walking',close));
      show({title:hung?'South gate silks':ready?'The picture is whole':'Gate painting',body,mount,actions});
      return;
    }
    const valid=typeof pieces==='string'&&pieces.length===4&&pieces.split('').sort().join('')==='0123';
    const seed=['2310','3021','1302','2031'][(trial.s.turn+(river?0:2))%4];
    const order=Array.from(valid?pieces:seed,Number);
    let selected=-1;
    const cells=[],status=document.createElement('div');
    status.className='fit';status.setAttribute('role','status');
    function refresh(){
      const count=order.filter((v,i)=>v===i).length;
      status.textContent=selected<0?count+' of 4 in place':'Piece '+(selected+1)+' selected · Tap another';
      cells.forEach((b,i)=>{
        const k=order[i],name=captions[k];
        b.setAttribute('aria-label','Piece '+(i+1)+', '+name);
        b.setAttribute('aria-pressed',i===selected);
        const caption=document.createElement('span');
        caption.textContent=(i===selected?'✓ ':'')+(i+1);
        b.replaceChildren(crop(k*256,256,name),caption);
      });
    }
    function swap(i,j){
      [order[i],order[j]]=[order[j],order[i]];selected=-1;
      state.leaves=order.join('');save();
      if(state.leaves==='0123')painting();else refresh();
    }
    function fit(){
      const i=order.findIndex((v,i)=>v!==i);
      if(i>=0)swap(i,order.indexOf(i));
    }
    show({title:river?'A torn ferry painting':'The scattered riders',
      body:'Match the beam above the gate. Read across each row. Tap two pieces to swap them.',
      mount(){
        const drawing=$('#drawing'),grid=document.createElement('div');
        grid.className='leaves';
        drawing.append(crop(0,1024,captions.join(', ')));
        for(let i=0;i<4;i++){
          const b=document.createElement('button');b.type='button';
          b.onclick=()=>{if(selected>=0&&selected!==i)swap(selected,i);else{selected=selected===i?-1:i;refresh()}};
          cells.push(b);grid.append(b);
        }
        drawing.append(grid);drawing.append(status);refresh();
      },actions:[choice('Fit one piece',fit),choice('Keep walking',close)]});
  }
  function replay(id,i){
    const river=id==='xiangyang',page=W.readVisitPage(book[id+'.'+i],river,i);
    if(!page)return journal();
    W.visitReplay({river,page,season:i,show,close,back:journal});
    $('#location').textContent=(river?'Xiangyang':'Luoyang')+' · '+names[i]+' · Journal';
  }
  function aimAtGift(){
    const m=map.me;
    m.toYaw+=R.angle(atan2((river?-2.88:0)-m.x,m.z-(river?13.19:14.32))-m.toYaw);
    m.toPitch=which===0?(river?.022:.23):river?.31:.335;
    watching=true;settle=false;
    request();
  }
  function giftWalk(){
    close();unpin();
    const p=graph.gift;
    if(R.gap(map.me,p)<.16){aimAtGift();return}
    seek(p.role,false,true);
    if(trip)trip.gift=true;
  }
  const visitGift=()=>choice(river?'Visit the ferry':'Visit the chimes',giftWalk);
  function done(body){
    actor.returning.set(streetPage(state,river));
    state.seal=true;
    if(state.rescued)state.lifeline=true;
    save();
    show({title:river?'The ferry is away':'Music in the court',body,
      markup:'<div class="log prize"><span class="print" lang="zh-Hant">'+(river?'襄陽':'洛陽')+'</span><span>Season seal earned<br><b>'+names[trial.s.turn]+' · '+who()+'</b></span></div>',
      actions:[choice(river?'Watch the ferry':'Hear my performance',()=>replay(s.id,trial.s.turn),true),visitGift(),choice('Keep exploring',close),choice('Visit the wall',()=>{close();seek('ladder')})]});
  }
  function load(){
    const id=logId();
    if(!book[id]||typeof book[id]!=='object')book[id]={};
    state=book[id];actor.returning.set(streetPage(state,river));actor.dress(motif());actor.celebrate(festival(),state.plainCoat);
    errand=W.cityErrands({state,river,season:trial.s.turn,show,done,close,findTraveler:()=>{close();seek('traveler')},lead:()=>{close();seek(errand.goal().role)},changed:()=>{if(state.displayOwn===true&&!river)actor.returning.set(streetPage(state,false));save();request()}});
  }
  function placesAction(){
    return climb?choice('Resume climb',close,true):wall?choice('Climb down',()=>{close();descend()},true):choice('Places',visits,true);
  }
  function unpin(){
    pinned?.hide();pinned=null;compass=null;request();
  }
  $('#unpin').onclick=unpin;
  function visits(){
    if(climb||wall)return menu();
    const a=graph.targets,dst=pinned?.to||a[errand.goal().role],m=map.me;
    const ids=['magistrate','ladder','partyA','second','shop','traveler','partyB','table','instrument','local'];
    const name=id=>({ladder:'Climb the wall',table:river?'War room':'Palace',shop:river?'Grain shop':'Bookshop'})[id]||a[id].name;
    const points=can(dst)?[]:R.route(towns,m,graph,dst,trail)||[];
    let mode=Number(!!pinned);
    function landing(manual){
      close();unpin();
      if(!manual&&actor.returning.earned)return giftWalk();
      if(can(graph.gift))return notify('Ferry landing · Plan the crossing in the war room');
      seek('landing',manual,true);
    }
    const buttons=ids.map(id=>choice(name(id),()=>{close();seek(id,mode===1)}));
    const maker=state.witnesses===1?a.partyB:a.partyA;
    const tip=festival()?'See either maker to change festival clothes.':'Ask the '+maker.name.toLowerCase()+' about the festival.';
    const detail=state.raised?'':river?' The flag earns a drum stroke.':' The flag earns two bell cues.';
    show({title:'Where to?',body:tip+detail,actions:[...buttons,choice('Gate painting',painting)],
      mount:()=>W.streetAtlas({drawing:$('#drawing'),buttons:$('#choices'),s,m,ids,dst,points,mode,select:i=>mode=i,landing:river?landing:null})});
  }
  function journal(){
    const pages=[];
    const heading='<div class="album"><span></span>'+['Xiangyang','Luoyang'].map(t=>'<b>'+t+'</b>').join('');
    const cells=names.map((season,i)=>{
      const token=id=>{
        const st=book[id+'.'+i]||{};
        const clues=(st.witnesses|0)&3;
        const earned=st.seal||st.raised||st.ledge||motif(st)||festival(st)||clues;
        let stamp='';
        if(W.readVisitPage(st,id==='xiangyang',i)){
          const name=(id==='xiangyang'?'Xiangyang ferry':'Luoyang bells')+' · '+season;
          stamp='<button class="page" aria-label="Replay '+name+'" data-page="'+pages.length+'"><span class="print" lang="zh-Hant">'+(id==='xiangyang'?'襄陽':'洛陽')+'</span><span>▶ Replay</span></button>';
          pages.push(()=>replay(id,i));
        }
        return '<div class="token">'+(stamp|| (st.seal?'<span aria-label="Seal earned" class="print" lang="zh-Hant">'+(id==='xiangyang'?'襄陽':'洛陽')+'</span>':''))+
          (st.salute===true?'<span>'+(id==='xiangyang'?'Streamers':'Jade knots')+'</span>':'')+(st.raised?'<span class="raised">⚑ Flag</span>':'')+(st.lifeline?'<span>Rescue</span>':'')+(st.ledge?'<span>'+(id==='xiangyang'?'Pilot cord':st.encore?'Encore':'Bamboo')+'</span>':'')+(motif(st)?'<span>Gate silks</span>':'')+(festival(st)?'<span>'+(id==='xiangyang'?'Kites':'Lanterns')+'</span>':clues?'<span>'+(clues===3?'Both clues':'One clue')+'</span>':'')+(earned?'':'<span class="blank">—</span>')+'</div>';
      };
      return '<span>'+season+'</span>'+token('xiangyang')+token('luoyang');
    }).join('');
    const resume=state.witnesses===1?'partyB':'partyA';
    const follow=(!wall&&!climb&&state.witnesses)?[discover(festival()?'Festival clothes':'Follow clue',resume)]:[];
    if(!wall&&!climb&&actor.returning.earned){
      follow.unshift(visitGift());
      if(custom(state,river)){
        const own=state.displayOwn===true;
        const label=river?(own?'Restore sun sail':'Fly pilot’s knot'):(own?'Restore court tune':'Hang my call');
        follow.splice(1,0,choice(label,()=>{
          state.displayOwn=!own;actor.returning.set(streetPage(state,river));save();
          const body=river?(own?'The sun returns to your sail.':'The sail now carries the knot from the pilot’s cord.'):
            (own?'The avenue chimes play the court tune again.':'The five chimes now play the notes you wrote on the wall. Tap them one by one.');
          show({title:river?'Ferry silk':'Avenue chimes',body:body+' Your journal keeps the original record.',
            actions:[visitGift(),choice('Journal',journal),choice('Keep exploring',close)]});
        }));
      }
    }
    show({title:'Your travel journal',body:pages.length?'Tap Replay for the last finished trip or performance of each season. New attempts keep that record until you finish again.':'Finish a city errand to collect a seal. West wall flags earn an extra stroke in Xiangyang and two opening cues in Luoyang.',
      mount(panel){for(const b of panel.querySelectorAll?.('[data-page]')||[])b.onclick=pages[+b.dataset.page]},
      markup:W.travelPrints(book)+heading+cells+'</div>',actions:[choice('Back',menu),choice('Explore',close,true),...follow,...(motif()?[choice('View gate silks',painting)]:[])]});
  }
  // Use the document root so the canvas, touch controls and modal sheet
  // stay together. A system gesture or Escape may also exit full screen.
  const screenButtons=[$('#fullView'),$('#fullWalk')];
  const full=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
  const fullLabel=()=>full()?'Exit full screen':'Full screen';
  let menuScreen;
  function syncScreen(){
    for(const button of screenButtons){
      button.setAttribute('aria-label',fullLabel());
      button.setAttribute('title',fullLabel());
      button.setAttribute('aria-pressed',full());
    }
    if(menuScreen)menuScreen.textContent=fullLabel();
    request();
  }
  async function toggleFull(){
    const exiting=full(),owner=exiting?document:document.documentElement;
    const action=exiting?document.exitFullscreen||document.webkitExitFullscreen:
      owner?.requestFullscreen||owner?.webkitRequestFullscreen;
    try{
      if(!action)throw Error();
      await action.call(owner);
      if(panel.open)close();
      syncScreen();
    }catch{
      const message=exiting?'Use the browser’s exit control to leave full screen.':
        'Full screen is unavailable in this view. Open the game directly in a browser. On iPhone, try Share → Add to Home Screen and open it from there.';
      if(panel.open)$('#speech').textContent=message;
      else{
        $('#flash').classList.add('screenHelp');$('#flash').textContent=message;$('#flash').hidden=false;clearTimeout(flashTimer);
        flashTimer=setTimeout(()=>$('#flash').hidden=true,6000);
      }
    }
  }
  for(const button of screenButtons)button.onclick=toggleFull;
  for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener?.(event,syncScreen);
  function menu(){
    const seals=Object.values(book).filter(v=>v&&v.seal).length;
    const local=!(climb||wall);
    const intro=river?'Fish from the bridge, help the ferry crew or find the kite maker in the river market.':
      'Carve a seal on the imperial avenue, light its lanterns or play the palace bells.';
    show({title:who(),body:intro,
      markup:'<div class="log"><span>'+seals+' of 8 season seals</span><span>'+(state.raised?'Flag raised':'Flag waiting')+'</span></div>'+
        (storable?'':'<p>This browser keeps progress for this visit only.</p>'),
      actions:[placesAction(),...(local?[discover(graph.targets.local.name,'local')]:[]),choice('Journal',journal),choice('How to play',help),choice(fullLabel(),toggleFull),choice('Next season',()=>{
        close();unpin();stop();changeSeason();load();lastTalk=null;if(wall)wall={};notify(names[trial.s.turn]+' · '+who());request();
      }),choice('Return to gate',()=>{close();begin(s,false)}),choice('City view',()=>{close();leave()})]});
    if(local)$('#choices').children[1].classList.add('localTip');
    menuScreen=$('#choices').children[local?4:3];
  }
  function help(){
    show({title:'Explore on foot',body:'Drag the left side to walk and the right to look. Push farther to run. Pinch together to zoom out and spread to zoom in. The wheel and + / − keys also work. Tap the zoom number or press 0 to reset. Tap Guide to follow a route. Tap 2× speed to hurry, or Stop to explore.',
      markup:'<p>In Places, choose Walk myself and tap a map number or a name. Follow the chevrons. Clear removes the trail. Guide takes over.</p><p>First looks through your eyes. Third follows your character. Hover looks down from above. Tap a person or their speech mark to approach or talk. After a win, use Journal to visit your ferry or chimes. Tap the sail to send the ferry out, or tap any chime to play it. After a rescue, try Crew salute. In Luoyang, try Bell duet. Follow the pattern with no time limit. Tap the models or the keys above. Keyboard numbers also work. Find the pilot’s cord or write a watch call on the ledge to customize your sail or chimes in Journal.</p><p>Look for a ladder west of the gate. At its foot choose Explore ledge for the red box or Climb wall for the flag. After raising it, try Lookout. Pause on any rung or press Ledge to cross to the box. Tap it to inspect the contents. On the ledge, push up to continue or down to return. On a computer use WASD, drag to look and press E to interact.</p>',
      actions:[choice('Explore',close),placesAction()]});
  }
  function aimReset(){lens=1;shift.set(0,0);magnify(1)}
  function showCam(i){
    if(map.me&&i!==which){
      if(watching&&nearGift()){which=i;aimAtGift()}
      else{
        settle=true;map.me.arrivalPitch=null;
        if(!climb){
          const audience=!river&&can(graph.targets.table)&&cos(map.me.yaw)>.83;
          map.me.toPitch=audience?.15:.01;
        }
        if(wall)wall.celebrate=false;
      }
    }
    which=i;
    for(const b of all('[data-cam]'))b.setAttribute('aria-pressed',Number(b.dataset.cam)===i);
    request();
  }
  const landingPitch=()=>which===1?(river?.435:.655):which===0?(river?.065:.31):.01;
  function begin(site,arrival=true){
    focus=null;aimReset();
    if(actor){actor.box.update(null,0,true);actor.update(null,false,false,state?.raised,0)}
    survey=null;document.body.classList.remove('surveying');
    unpin();stop();map.me=null;map.walk=map.walkTo=0;s=site;
    towns.who=s;map.close=1;
    if(!map.enterWalk())throw Error('The street is still loading.');
    map.walk=1;walk=true;river=s.id==='xiangyang';
    graph=s.visits??=R.stops(s);actor=s.actor??=actors(towns,s,graph);
    trail=[];wall=false;climb=null;lastTalk=active=null;load();reset=true;
    if(state.started)lastTalk=graph.targets.magistrate;
    // Keep the gate on the left third and the first speaker on the right.
    map.me.x=.33;if(!river)map.me.z=21.85;
    map.me.y=map.me.foot=W.groundAt(towns,s,map.me.x,map.me.z,map.me.foot);
    map.me.toPitch=map.me.pitch=landingPitch();
    map.me.arrivalPitch=map.me.toPitch;reveal=0;
    // Frame the gate above the visitor even if Hover was already selected.
    // Only settle into the tighter overhead camera on deliberate input.
    releaseTime=0;overlook=which===2?1:0;settle=false;
    showCam(which);marker.replaceChildren();
    for(const p of Object.values(graph.targets)){
      const b=symbols[p.role]=document.createElement('button');
      b.hidden=true;b.setAttribute('aria-label',p.name);
      const seal=document.createElement('b');seal.textContent=coats[p.role]?'•••':p.role==='ladder'?'↟':'✧';b.append(seal);
      b.onclick=()=>seek(p.role);marker.append(b);
    }
    lesson=arrival?7:0;
    document.body.classList.add('entered');ui.hidden=false;
    request();
  }
  function end(){
    close();focus=null;unpin();stop();survey=null;document.body.classList.remove('surveying');
    if(actor){actor.box.update(null,0,true);actor.update(null,false,false,state?.raised,0)}
    walk=false;map.leaveWalk();map.me=null;map.walk=0;map.talk=null;climb=null;wall=false;
    ui.hidden=true;$('#flash').hidden=true;document.body.classList.remove('entered');
  }
  function can(p){
    const m=map.me;
    if(!p||wall||climb)return false;
    const distance=R.gap(m,p.person);
    if(p.role==='shop'&&R.gap(m,p)>.37)return false;
    if(p.role==='ladder'&&m.z<s.ladder.wall+.28)return false;
    return distance<(p.role==='magistrate'&&!river?.96:p.reach)&&abs(m.foot-(p.role==='table'||p.role==='instrument'?s.hallAt[1]:.052))<.34;
  }
  function talk(p){
    if(pinned?.to===p)unpin();
    const m=map.me,other=p.person;
    stop();lesson=0;
    if(p.role==='ladder'){startClimb();return}
    if(coats[p.role]||p.role==='table')speakTo(p);
    else map.talk=[other.x,other.z];
    settle=true;
    m.toYaw+=R.angle(atan2(other.x-m.x,m.z-other.z)-m.toYaw);
    m.toPitch=p.role==='table'?(river?-.15:.15):.005;
    lastTalk=p;
    if(p.role==='local')W.visitSpecialty({book,river,season:trial.s.turn,save,show,close,journal,reduced:reduce.matches});
    else if(p.role==='partyA'||p.role==='partyB')interview(p);
    else errand.interact(p.role);
    request();
  }
  function seek(id,manual=false,approach=false){
    if(wall||climb)return summit();
    const p=id==='landing'?graph.gift:graph.targets[id];if(!p)return;
    unpin();
    if(!manual&&!approach&&can(p))return talk(p);
    stop();lastTalk=null;lesson=0;
    const points=R.route(towns,map.me,graph,p,trail);
    if(!points)return rescue();
    if(manual){
      pinned=W.walkTrail(towns,s,map.me,p,trail,points);
      notify(can(p)?'Already here · Tap the action to begin':'Follow the chevrons · Guide can take over');request();return;
    }
    settle=true;trip={points,to:p,best:Infinity,still:0};request();
  }
  function rescue(){
    stop();
    show({title:'The path is blocked',body:'Step back into the street or return to the gate for a clear route.',actions:[choice('Keep walking',close,true),choice('Return to gate',()=>{close();begin(s,false)})]});
  }
  function guide(){
    if(wall||climb)return summit();
    if(trip){stop();request();return}
    if(pinned?.to.role==='landing'){
      if(actor.returning.earned)return giftWalk();
      return seek('landing',false,true);
    }
    seek(pinned?.to.role||errand.goal().role);
  }
  function startClimb(detour=false){
    unpin();
    stop();settle=true;lesson=0;const m=map.me,L=s.ladder;
    const stopAt=.115+.68*clamp((L.shelf-m.y)/(L.h+.006-m.y));
    climb={u:0,d:1,stopAt:detour?stopAt:null,start:{x:m.x,z:m.z,y:m.y,yaw:m.yaw}};wall=false;
    notify(detour?'Follow the rungs to the red box':'Climbing · push down to reverse');request();
  }
  function takeShelf(){
    const q=climb,L=s.ladder;
    if(!q||q.rest||q.cross)return;
    release(); // The last held direction must not cancel a new detour.
    q.stopAt=.115+.68*clamp((L.shelf-q.start.y)/(L.h+.006-q.start.y));
    q.d=q.stopAt>=q.u?1:-1;q.hold=false;q.mark=null;
    notify(L.side<0?'Crossing left to the box':'Crossing right to the box');
    request();
  }
  function resumeShelf(d){
    close();release();climb.rest=false;climb.open=false;climb.d=d;climb.cross=-1;request();
  }
  function summit(){
    release();
    const L=s.ladder,m=map.me;
    if(climb){
      if(climb.rest){climb.open=true;return errand.box()}
      if(climb.cross){
        if(climb.cross>0){climb.cross=-1;climb.d=-1}
        else climb.cross=1;
      }else{climb.d*=-1;climb.stopAt=null;climb.hold=false;climb.mark=null}
      request();return;
    }
    if(!wall)return;
    wall.down=false;wall.goal=null;
    if(!state.raised&&abs(m.x-L.prize)<.3){
      state.raised=true;wall.celebrate=true;wall.reveal=0;save();
      notify(river?'The lookout signals clear water · +1 stroke':'The watch will cue your first two notes');
      request();
    }else if(!state.raised){wall.goal=L.prize;request()}
    else descend();
  }
  // Sight along the real avenue and river. The lookout never moves the
  // visitor. A requested trail starts only after both feet reach the road.
  function lookout(i=0){
    if(!wall||!state.raised||wall.down||wall.goal!=null)return;
    const m=map.me,[hx,,hz]=s.hallAt,door=s.shopDoor;
    const views=[
      [river?'The war room':'The imperial palace',hx,river?1.04:1.5,hz,river?34:30,'table',
        river?'Beyond the market roofs, a river chart waits in the hall.':'Follow the straight avenue through the two courtyards. The throne stands beyond the stairs.'],
      [river?'The grain shop':'The bookshop',door.insideX,.52,door.insideZ,36,'shop',
        river?'Look for the hanging sign west of the well. The keeper packs the ferry orders.':'The bookseller keeps the court score under the eaves west of the avenue.'],
      river?['The Han fleet',18.9,.66,-4.1,28,'traveler','The flagship lies off the east bank. Find the traveler by the well to gain a rowing partner.']:
        ['White Horse Temple',-23.5,1.18,1.5,29,'traveler','The temple stands outside the western wall. The traveler on the east road can teach you the court rhythm.']
    ];
    const [title,x,y,z,lens,id,body]=views[i];
    const lift=river&&i===2?5.76:2.84;
    const eye=new T.Vector3(s.p.x+m.x,3.4+s.ladder.h+lift,s.p.y+s.ladder.wall+.06);
    const dx=x-m.x,dz=z-s.ladder.wall-.06;
    const fov=canvas.clientWidth<canvas.clientHeight?lens:lens*.87;
    const yaw=atan2(dx,-dz),pitch=atan2(y-s.ladder.h-lift,hypot(dx,dz))-Math.atan(.35*Math.tan(fov*PI/360));
    const dir=new T.Vector3(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch));
    survey={eye,dir,fov,from:looking(),time:0,duration:max(i===0&&!survey?1.62:1.2,eye.distanceTo(camera.position)*.39)};
    document.body.classList.add('surveying');
    const place=id==='traveler'?'Traveler':id==='shop'?(river?'Grain shop':'Bookshop'):(river?'War room':'Palace');
    show({title,body,actions:[
      choice('Next view',()=>lookout((i+1)%views.length)),choice('Back to wall',close),
      choice('Climb down · Trail to '+place,()=>{leaveLookout(id);close()},true)]});
    $('#location').textContent='Lookout · '+(i+1)+' of 3';
  }
  function looking(){
    return {eye:camera.position.clone(),dir:camera.getWorldDirection(new T.Vector3()),fov:camera.fov};
  }
  function leaveLookout(mark){
    survey={from:looking(),returning:true,time:0,duration:max(1.62,(camera.position.y-3.4-s.ladder.h)*.39),mark};
  }
  function surveyPose(dt,street){
    const v=survey;
    v.time=reduce.matches?1:min(1,v.time+dt/v.duration);
    const a=ease(v.time),from=v.from;
    const to=v.returning?{eye:street.eye,dir:street.look.clone().sub(street.eye).normalize(),fov:street.fov}:v;
    const eye=from.eye.clone().lerp(to.eye,a);
    const yaw=atan2(from.dir.x,-from.dir.z);
    const turn=yaw+a*R.angle(atan2(to.dir.x,-to.dir.z)-yaw);
    const pitch=mix(Math.asin(clamp(from.dir.y,-1,1)),Math.asin(clamp(to.dir.y,-1,1)),a);
    const look=new T.Vector3(sin(turn)*cos(pitch),sin(pitch),-cos(turn)*cos(pitch)).add(eye);
    if(v.time<1)request();
    else if(v.returning){
      survey=null;document.body.classList.remove('surveying');
      if(v.mark&&wall){descend();wall.mark=v.mark}
      request();
    }
    return {eye,look,fov:mix(from.fov,to.fov,a)};
  }
  function descend(){
    stop();wall.celebrate=false;wall.goal=s.ladder.x;wall.down=true;
    map.me.toYaw=map.me.yaw+R.angle(-map.me.yaw);map.me.toPitch=.04;request();
  }
  function onWall(dt){
    const L=s.ladder,m=map.me,keys=map.held;
    const ahead=map.stick.y+Number(keys.has('up'))-Number(keys.has('down'));
    const sideways=map.stick.x+Number(keys.has('right'))-Number(keys.has('left'));
    if(climb){
      const q=climb;
      if(q.rest){
        if(abs(ahead)>.35)resumeShelf(Math.sign(ahead));
        return;
      }
      if(q.cross){
        q.step=clamp(q.step+dt*1.32*q.cross);
        const x=L.x+L.side*.272*ease(q.step);
        m.vx=(x-m.x)/dt;m.far+=abs(x-m.x);m.x=x;
        m.z=mix(L.z+.055-.18*(q.u-.115)/.68,L.z+.051,ease(q.step));
        m.foot=m.y=L.shelf+.012*sin(PI*q.step);
        if(q.step===0||q.step===1){
          q.cross=0;m.vx=0;q.rest=q.step===1;
          if(q.rest){release();$('#flash').hidden=true}
        }
        return;
      }
      if(abs(ahead)>.35){
        const direction=Math.sign(ahead);
        if(direction!==q.d){q.stopAt=null;q.mark=null}
        q.d=direction;q.hold=false;
      }
      if(sideways*L.side>.5&&q.stopAt==null&&q.u>.13&&q.u<.8)takeShelf();
      if(q.hold)return;
      q.u=clamp(q.u+dt*q.d*.40);
      if(q.stopAt!=null&&(q.u-q.stopAt)*q.d>=0){
        q.u=q.stopAt;q.stopAt=null;q.cross=1;q.step=0;
      }
      const u=q.u,a=clamp(u/.16),b=clamp((u-.785)/.215),t=clamp((u-.115)/.68);
      m.x=mix(q.start.x,L.x,a);m.z=mix(mix(q.start.z,L.z+.055,a)-t*.18,L.wall,b);
      m.y=m.foot=mix(q.start.y,L.h+.006,t)+.036*sin(b*PI);
      m.yaw=m.toYaw=mix(q.start.yaw,q.start.yaw+R.angle(-q.start.yaw),a);
      if(q.fromYaw!==undefined){
        m.x=mix(m.x,q.fromX,ease(b));
        m.yaw=m.toYaw=R.angle(q.fromYaw)*ease(b);
      }
      m.pitch=m.toPitch=.04;m.far+=dt*.37;
      if(u===1||u===0){
        if(u===1){wall={};notify(state.raised?'Walk the wall · drag to look':'Go left to the flag or tap Raise flag')}
        else{wall=false;trail=[];m.foot=m.y=towns.floor(s,m.x,m.z)}
        climb=null;release();
        if(u===0&&q.mark)seek(q.mark,true);
      }
      return;
    }
    const input=abs(sideways)+abs(ahead)>.12;
    if(input){wall.goal=null;wall.down=false;wall.celebrate=false;wall.mark=null}
    if(wall.goal!=null){
      if(abs(wall.goal-m.x)<(wall.down?.005:.045)){
        wall.goal=null;m.vx=0;
        if(wall.down){climb={u:1,d:-1,mark:wall.mark,fromYaw:m.yaw,fromX:m.x,start:{x:L.x,z:L.z+.16,y:towns.floor(s,L.x,L.z+.16),yaw:0}};wall=false}
        else summit();
        return;
      }
      m.vx=clamp((wall.goal-m.x)*6,-.78,.78);
    }else m.vx=clamp(sideways*cos(m.yaw)+ahead*sin(m.yaw),-1,1)*.84;
    m.yaw+=(m.toYaw-m.yaw)*(1-exp(-15*dt));m.pitch+=(m.toPitch-m.pitch)*(1-exp(-15*dt));
    const x=clamp(m.x+m.vx*dt,L.left,L.right);m.far+=abs(x-m.x);m.x=x;
  }
  function faceFestival(){
    const m=map.me;
    m.toYaw+=R.angle(atan2(-m.x,m.z-(river?12.08:12))-m.toYaw);
    m.toPitch=river?.29:.14;
    notify(celebration());request();
  }
  function advance(dt){
    if(!walk)return;
    if(survey)return;
    if(panel.open){
      const m=map.me,e=reduce.matches?1:1-exp(-dt*11);
      m.yaw+=R.angle(m.toYaw-m.yaw)*e;m.pitch+=(m.toPitch-m.pitch)*e;
      return;
    }
    lesson-=dt;
    if(wall||climb){onWall(dt);return}
    const m=map.me;
    if(trip?.fast)dt*=2;
    const n=max(1,Math.ceil(dt/.036));
    for(let j=0;j<n;j++){
      const status=trip?R.guide(map,trip,dt/n):map.stride(dt/n);
      // Let street level come up gradually over the first few paces.
      // A deliberate look, guide or interaction takes ownership immediately.
      if(trip||which===2||m.toPitch!==m.arrivalPitch||m.toYaw!==0)m.arrivalPitch=null;
      else m.toPitch=m.arrivalPitch=mix(landingPitch(),which===0?.01:.17,ease(m.far/(river?1.85:1.66)));
      R.record(towns,m,trail);
      if(status==='blocked'){rescue();break}
      if(status==='arrived'){
        const {to:p,mend,silks,gift,festival:parade}=trip;trip=null;
        if(!can(p)){rescue();break}
        if(gift){
          aimAtGift();
          notify(river?'Tap the sail or signal the ferry':'Tap a chime or play all five');break;
        }
        if(p.role==='local'){talk(p);break}
        if(mend){painting();break}
        if(parade){faceFestival();break}
        if(silks){
          m.toYaw+=R.angle(atan2(-m.x,m.z-s.gates.find(g=>g.main).z)-m.toYaw);
          m.toPitch=which===1?(river?.22:.31):.08;
          notify('South gate · '+(motif()===2?'Pines':river?'Sails':'Riders'));
          break;
        }
        notify(p.name+' · '+(p.role==='ladder'?'Climb':'Ready'));
        break;
      }
    }
  }
  function renderHUD(){
    if(!walk)return;
    const nearby=!trip&&actor.returning.earned&&nearGift();
    if(answer&&(!nearby||panel.open))endAnswer();
    if(pinned?.to.role==='landing'&&can(pinned.to)){
      unpin();
      if(actor.returning.earned)aimAtGift();
      else notify('Ferry landing · Plan the crossing in the war room');
    }
    if(pinned){
      if(can(pinned.to))pinned.hide();
      else if(!pinned.update()){unpin();notify('Trail lost · Try again from the street')}
    }
    $('#unpin').hidden=!pinned;
    const m=map.me,aim=errand.goal(),route=trip||pinned,dst=route?.to||graph.targets[aim.role];
    // Follow the next corner instead of pointing straight through a wall.
    // The ordinary compass reuses the route without allocating trail geometry.
    if(route||can(dst)||wall||climb)compass=null;
    else if(!panel.open){
      if(compass?.to!==dst||compass.retry&&R.gap(m,compass.retry)>.4){
        const points=R.route(towns,m,graph,dst,trail);
        compass=points?W.walkTrail(towns,s,m,dst,trail,points,false):{to:dst,retry:{x:m.x,z:m.z}};
      }
      if(compass.update&&!compass.update())compass={to:dst,retry:{x:m.x,z:m.z}};
    }
    const next=trip?.points[0]||(can(dst)?dst.person:pinned?.points[0]||compass?.points?.[0]||dst);
    const L=s.ladder;
    let title='',guideLabel=trip?(trip.fast?'1× speed':'2× speed'):'Guide';
    const bearing=wall?atan2((state.raised?L.x:L.prize)-m.x,0):atan2(next.x-m.x,m.z-next.z);
    $('#arrow').style.transform='rotate('+(bearing-m.yaw-PI/2)+'rad)';
    if(climb){
      if(climb.rest){title=river?'Boatman’s ledge':'Bell keeper’s ledge';guideLabel='Go down'}
      else if(climb.cross){title='Crossing the ledge'}
      else if(climb.hold)title='On the ladder · '+Math.round(climb.u*100)+'%';
      else title=(climb.d>0?'Ascending':'Descending')+' · '+Math.round(climb.u*100)+'%';
    }else if(wall){
      title=state.raised?'Lookout · Flag raised':'Find the flag on the west wall';guideLabel='Descend';
    }else{
      if(pinned&&can(dst))title=dst.name+' · Here';
      else if(route){
        const left=route.points.reduce((v,p,i,a)=>v+R.gap(i?a[i-1]:m,p),0);
        const stop=trip?.gift&&!river?'Avenue chimes':dst.role==='shop'?(river?'Grain shop':'Bookshop'):dst.name;
        title=(trip?'To ':'Trail · ')+stop+' · '+Math.ceil(left*10)+'\u00a0m';
      }else title=aim.label;
      if(!trip&&can(dst))guideLabel=coats[dst.role]?'Talk':'Use';
    }
    if(nearby&&!route&&state.won){
      title=river?(actor.returning.rescue?'Tap the sail or the skiff':'Tap the sail to set off'):'Tap any chime to play it';
      guideLabel='Journal';
    }
    if(answer){title=answer.line;guideLabel='Stop'}
    if(go.textContent!==guideLabel)go.textContent=guideLabel;
    go.hidden=!!climb&&!climb.rest||!!(wall&&state.raised)||!!(!wall&&!trip&&can(dst));
    $('#arrow').hidden=!!climb||!!(wall&&state.raised)||!!(nearby&&!route&&state.won)||!!answer;
    if(task.textContent!==title)task.textContent=title;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const scores=Object.values(graph.targets).map(p=>({p,d:R.gap(m,p.person)})).sort((a,b)=>a.d-b.d);
    active=null;if(lastTalk&&!can(lastTalk))lastTalk=null;
    for(const {p,d} of scores){
      const b=symbols[p.role],q=p.person;
      if(can(p)&&(lastTalk!==p||p===dst)&&(!active||p===dst))active=p;
      const street=p.role==='partyA'||p.role==='second'||p.role==='local';
      let on=!(wall||climb||trip||panel.open)&&d<(street?4.45:p===dst?3.8:1.75);
      if(on){
        const y=q.y??(p.role==='table'?s.hallAt[1]:towns.floor(s,q.x,q.z));
        point.set(s.p.x+q.x,3.4+y+p.altitude,s.p.y+q.z).project(camera);
        // Leave room for the tip of a full-size speech mark above
        // distant hats, especially on the longer Hover approach.
        const x=(.5+.5*point.x)*width,v=(.5-.5*point.y)*height-(coats[p.role]?12:0);
        on=point.z>-1&&point.z<1&&x>18&&x<width-18&&v>=129&&v<height-95;
        if(on){
          b.style.transform='translate('+(Math.round(x)-22)+'px,'+(Math.round(v)-26)+'px)';
          b.classList.toggle('main',p===dst);
          // A name and a double contour identify the objective even without
          // colour. Leave the strip under the compass free for smaller phones.
          b.classList.toggle('named',(!!coats[p.role]||p.role==='local')&&(p===dst||street&&d<3.35)&&v>172&&x>65&&x<width-65);
        }
      }
      if(b.hidden===on)b.hidden=!on;
    }
    const act=climb?(climb.rest?'Open box':'Reverse'):wall?(state.raised?'Climb down':'Raise flag'):trip?'Stop':active?(
      coats[active.role]?'Talk · '+active.name:({local:graph.targets.local.name,instrument:river?'Beat drum':'Play bells',ladder:'Climb wall',table:river?'Read map':'Meet court'})[active.role]):pinned?'Follow guide':'Go to '+({shop:river?'shop':'bookshop',table:river?'war room':'court',instrument:river?'drum':'bells'}[dst.role]||dst.name.toLowerCase());
    if(actions.textContent!==act)actions.textContent=act;
    $('#places').hidden=!!(climb?.cross||wall&&(!state.raised||wall.down||wall.goal!=null));
    const extra=climb?.rest?'Climb on':climb?(climb.hold?'Continue':'Pause'):wall?'Lookout':'Places';
    if($('#places').textContent!==extra)$('#places').textContent=extra;
    const ledge=$('#ledge');
    ledge.hidden=climb?!!(climb.cross||climb.rest||climb.stopAt!=null):!!(wall||trip||active?.role!=='ladder');
    const sideLabel=climb?(L.side<0?'Ledge ←':'Ledge →'):'Explore ledge';
    if(ledge.textContent!==sideLabel)ledge.textContent=sideLabel;
    const signal=$('#signal');
    // The nearby signal takes precedence over a distant replay prompt.
    // Never displace a conversation or a player's own pinned destination.
    actions.hidden=!!answer||!!(nearby&&(!active||watching)&&!pinned);
    signal.hidden=!nearby||!!answer;
    signal.classList.toggle('primary',actions.hidden);
    const invite=$('#answer');
    invite.hidden=!nearby||!!answer||!!active&&!watching||!!pinned||(river&&!actor.returning.rescue);
    const duet=river?'Crew salute':'Bell duet';
    if(invite.textContent!==duet)invite.textContent=duet;
    const cue=river?'Signal ferry':'Ring chimes';
    if(signal.textContent!==cue)signal.textContent=cue;
    const picture=$('#painting'),atShop=can(graph.targets.shop);
    picture.hidden=!!trip||!(atShop||can(graph.targets.magistrate));
    const titleArt=motif()?'Gate silks':atShop?'Mend painting':'Gate painting';
    if(picture.textContent!==titleArt)picture.textContent=titleArt;
    $('#lesson').hidden=lesson<=0||!!trip||!!panel.open||!$('#flash').hidden;
  }
  const lookAt=new T.Vector3();
  const ease=v=>{const t=clamp(v);return t*t*(3-2*t)};
  let boomYaw=0,boomPitch=0,panorama=0;
  function pose(dt){
    const m=map.me;
    const snap=reset||reduce.matches;
    // Ease into the first guided turn after arrival. Dragging takes over immediately.
    if(settle)releaseTime=min(1,releaseTime+dt/.82);
    const r=ease(releaseTime),speed=dt*mix(.6,1.84,r);
    mode=snap?which:mode+clamp((which-mode)*(1-exp(-dt*10)),-speed,speed);
    if(overlook&&settle){
      overlook=reduce.matches?0:max(0,overlook-dt*.82);
      if(overlook)request();
    }
    if(settle||!actor.returning.earned)watching=false;
    const target=watching?1:0;
    reveal=snap?target:reveal+clamp(target-reveal,-dt*1.65,dt*1.65);
    if(reveal!==target)request();
    const vista=ease(max(overlook,reveal));
    const follow=min(1,mode),hover=max(0,mode-1);
    // A guide can reverse direction in a single step. Let the camera turn
    // around the walker instead of cutting across the street behind them.
    const ax=m.x,az=m.z,turn=snap?PI:dt*mix(.64,6.2,r),tip=snap?2:dt*mix(.55,2.6,r);
    const yawGap=R.angle(m.yaw-boomYaw),pitchGap=m.pitch-boomPitch;
    boomYaw+=clamp(yawGap,-turn,turn);boomPitch+=clamp(pitchGap,-tip,tip);
    if(abs(yawGap)>turn||abs(pitchGap)>tip)request();
    const pitch=boomPitch+hover*ease(overlook)*(river?.265:.42),f=sin(boomYaw),g=-cos(boomYaw);
    // Distance to the eaves, in city units. Finish lowering the camera
    // before the player reaches each lintel, even at a run or a low FPS.
    let gate=0;
    for(const q of s.gates){
      const dx=ax-q.x,dz=az-q.z;
      if(abs(dx)>5||abs(dz)>5)continue;
      const a=cos(q.turn),b=sin(q.turn);
      gate=max(gate,ease(1-max(abs(dz*a+dx*b)-1.48,abs(dx*a-dz*b)-q.w*.5)/.85));
    }
    // The court approach also passes under one or two freestanding arches.
    // Stay low through them instead of rising briefly between the beams.
    const side=abs(ax-s.hallAt[0]);
    const hall=ease(1-max(abs(az-s.hallAt[2])-2.66,side-(river?2.35:3.4))/.85);
    const court=ease(1-max(az+(river?.9:.54),s.hallAt[2]-az,side-(river?1.15:1.9))/.85);
    const shop=ease((1.85-R.gap(m,s.shopDoor))/.85);
    // Both ends of the ladder meet the selected view. Retracing a climb
    // follows exactly the same camera path, including the pullback.
    const u=climb?climb.u:wall?1:0,onLadder=ease(min(u,1-u)/.22);
    const sheltered=max(shop,gate,hall,court)*(1-ease(u/.22));
    // The high view follows the available headroom. Lower it before the
    // shallow arches, then lift again as the court opens around the player.
    const chamber=hall*ease((s.hallAt[2]+(river?1.6:2.65)-az)/(river?.9:1.28));
    const loft=mix(.25,river?.337:.475,chamber);
    const openAisle=river?0:chamber*ease((.55-side)/.4);
    // Share a wide zoom between a longer camera arm and a wider lens.
    // The roof and obstruction checks below shorten the arm indoors.
    const response=reduce.matches?1:1-exp(-dt*(zoom<1||lens<1?11:21));
    lens=mix(lens,zoom,response);shift.lerp(center,response);
    if(abs(lens-zoom)<.001&&shift.distanceTo(center)<.001){lens=zoom;shift.copy(center)}
    const wide=max(0,1/lens-1),extension=wide*.51*follow*(1-vista)*(1-onLadder);
    const outside=follow*(.38+(.16+.76*vista)*hover)*(1+extension);
    const inside=min(outside,mix(.32+hover*(.155*openAisle-.01),.18+.087*hover,shop));
    const height=follow*(.266+.82*hover)*(1+extension);
    const ceiling=mix(min(loft+.044,mix(.295,(river?.80:1.445)-m.y-.119,chamber)),.266+.063*hover-m.y-.119,shop);
    let distance=mix(outside,inside,sheltered);
    const high=mix(.22,loft,hover);
    const tucked=min(min(height,high)-pitch*inside,ceiling);
    let rise=mix(height-pitch*outside,tucked,sheltered);
    distance=mix(distance,.52,onLadder);
    rise=clamp(mix(rise,.23-pitch*.52,onLadder),-.065,1.2);
    // The parapet rises .16 above the walk. Keep a trailing camera
    // clear of it when looking up and lower gently onto the ladder.
    rise=mix(rise,max(rise,.106*follow),ease((u-.78)/.22));
    // Look over the bridge rail instead of straight into its timbers.
    const ferry=river?ease(reveal)*(1-abs(mode-1)):0;
    distance+=.22*ferry;rise+=.26*ferry;
    const maxY=m.y+rise+.119;
    // Shorten the boom when a post, wall or doorway would hide the avatar.
    let fraction=1;
    if(!climb&&!wall&&distance>.02){
      for(let i=1;i<=18;i++){
        const t=i/18,x=ax-f*distance*t,z=az-g*distance*t;
        if(R.blocked(s,x,z,m.y+.03+(maxY-m.y-.13)*t,.028)){
          fraction=max(.03,(i-1.35)/18);break;
        }
      }
    }
    tilt=reset?fraction:min(fraction,tilt+(fraction-tilt)*(1-exp(-dt*9)));
    reset=false;
    const d=distance*tilt,h=rise*tilt;
    const face=clamp(d/.22);
    cameraVec.set(s.p.x+ax-d*f,3.4+m.y+mix(.163,.119,face)+h,s.p.y+az-d*g);
    const roomLook=sheltered*hover*(1-vista)*mix(.265,.066,shop);
    const look=mix(mix(1,.155+roomLook+1.495*vista*hover,face),.05,onLadder);
    lookAt.set(s.p.x+ax+look*f,3.4+m.y+mix(.163,.14,face)+Math.tan(pitch)*look+.13*ferry*tilt,s.p.y+az+look*g);
    // Rise just above the bridge handrail to see the rescued crew.
    if(river)cameraVec.y+=.12*ease(reveal)*(1-follow);
    let shelfEye=0;
    if(climb?.step){
      const t=ease(climb.step),drift=s.ladder.side*.05*t;
      cameraVec.x+=drift;lookAt.x+=drift;
      // From the rungs, lean toward the latch in First or lift above the
      // shelf in Hover. Blend back along exactly the same way out.
      shelfEye=(1-follow)*t;
      const overhead=hover*t;
      const cx=s.p.x+ax,cy=3.4+m.y,cz=s.p.y+az;
      cameraVec.set(mix(cameraVec.x,cx,shelfEye),
        mix(cameraVec.y,cy+.194,shelfEye)+overhead*.153,
        mix(cameraVec.z,cz+.03,shelfEye)-overhead*.25);
      lookAt.set(mix(lookAt.x,cx+s.ladder.side*.113,shelfEye),
        mix(lookAt.y,cy+.093,shelfEye)-.028*overhead,
        mix(lookAt.z,cz-.107,shelfEye));
    }
    if(actor.box.update(climb,dt,reduce.matches))request();
    // Frame the whole new banner against the roofline, then yield to the
    // visitor's first motion. Keep the same camera as the rest of the walk.
    const nearFlag=wall&&wall.goal===s.ladder.prize?ease((1.42-abs(m.x-s.ladder.prize))/1.27):0;
    const goalView=wall&&wall.celebrate?1:nearFlag;
    panorama=snap?goalView:panorama+clamp(goalView-panorama,-dt*1.42,dt*1.42);
    if(abs(panorama-goalView)>.001)request();
    if(panorama>0){
      const a=ease(panorama),ox=s.p.x+ax,oy=3.4+m.y,oz=s.p.y+az;
      cameraVec.set(mix(cameraVec.x,ox+.26,a),mix(cameraVec.y,oy+.49,a),mix(cameraVec.z,oz+(river?.97:.85),a));
      lookAt.set(mix(lookAt.x,ox+.1,a),mix(lookAt.y,oy+.30,a),mix(lookAt.z,oz-.015,a));
    }
    const show=d>.095&&shelfEye<.72||panorama>.11;
    actor.update(m,show&&(!focus||!focus.opening&&focus.t>.7),!!climb&&!climb.cross&&!climb.rest,state.raised,dt,reduce.matches);
    if(wall&&wall.celebrate&&wall.reveal<.67&&!reduce.matches){wall.reveal+=dt;request()}
    // Open the portrait lens gently along the imperial aisle so both
    // attendants flank the ruler, even in the closer first-person view.
    const portrait=canvas.clientWidth/canvas.clientHeight<.9;
    const aisle=river||!portrait?0:ease((2.65-hypot(side,az-s.hallAt[2]))/2);
    // Hold the imperial inscription above the arch on tall phones.
    // Ease back to the normal street lens before crossing the threshold.
    const approach=(river?4*ease((az-13)/2.7):15*ease((az-19.6)/2.15));
    // Keep the bow and kitten inside a narrow portrait frame as the
    // ferry turns. Return to the walking lens with the same eased motion.
    const harbor=river?ease(reveal)*(9-4*follow-3*hover):0;
    const street={eye:cameraVec,look:lookAt,fov:(portrait?69+9*aisle+approach+15*shelfEye+harbor:55)
      +sheltered*hover*(portrait?6:10)};
    street.crop=shift;
    if(lens!==1){
      const magnification=lens*(1+extension*tilt*(1-sheltered));
      street.fov=min(107,360/PI*Math.atan(Math.tan(street.fov*PI/360)/magnification));
    }
    if(focus)return dialoguePose(dt,street);
    return survey?surveyPose(dt,street):street;
  }
  function project(crop){
    // Share one projection with picking, name tags and visibility tests.
    if(crop&&(crop.x||crop.y)){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      camera.setViewOffset(w,h,crop.x*w,crop.y*h,w,h);
    }else if(camera.view?.enabled)camera.clearViewOffset();
    else camera.updateProjectionMatrix();
  }
  function act(){
    if(panel.open)return;
    if(wall||climb)return summit();
    if(trip){stop();request();return}
    if(answer)return;
    if(!pinned&&(watching||!active)&&actor.returning.earned&&nearGift())signal();
    else if(active&&can(active))talk(active);
    else guide();
  }
  $('#places').onclick=()=>{
    if(climb?.rest)return resumeShelf(1);
    if(climb){release();climb.hold=!climb.hold;request();return}
    if(wall)return lookout();
    visits();
  };
  // The two banks of the street have different talk ranges. The whole
  // lane can see the chimes, and the boat can hear you across the bridge.
  function nearGift(){
    const m=map.me;
    return !!m&&!wall&&!climb&&(river?abs(m.x)<.49&&abs(m.z-13.24)<1.13:
      abs(m.x)<.91&&m.z>15.55&&m.z<17.32);
  }
  // No timer and no audio requirement. The buttons and the moving 3D
  // models feed the same sequence. A missed note keeps the good prefix.
  const replies=$('#replies');
  function endAnswer(){
    if(!answer)return;
    answer=null;replies.hidden=true;replies.replaceChildren();request();
  }
  function nextBeat(){
    const {order,index,labels}=answer;
    answer.line=order.map((n,i)=>i<index?'✓':i===index?'['+labels[n]+']':labels[n]).join('  ');
    $('#task').textContent=answer.line;
  }
  $('#answer').onclick=()=>{
    if(panel.open||trip||!nearGift()||!actor.returning.earned||river&&!actor.returning.rescue)return;
    stop();aimAtGift();lesson=0;
    const labels=river?['Ferry','Skiff']:['1','2','3','4','5'];
    const tunes=river?['0101','1001','0110','1010']:['02431','41203','13240','30412'];
    const order=Array.from(tunes[trial.s.turn],Number);
    answer={order,index:0,labels};
    for(const [i,label] of labels.entries()){
      const b=document.createElement('button');b.textContent=label;
      b.setAttribute('aria-label',river?'Answer '+label:'Chime '+label);
      b.onclick=()=>{if(answer)signal(i)};replies.append(b);
    }
    replies.hidden=false;nextBeat();
    notify(river?'Answer the boats in order · No rush':'Play the bracketed chime · Count from the left');
  };
  function answerBeat(i){
    const q=answer,want=q.order[q.index];
    if(i!==want){notify('Try '+(river?'the '+q.labels[want].toLowerCase():'chime '+q.labels[want])+' · Keep your place');return}
    if(++q.index<q.order.length){
      nextBeat();notify('✓ '+q.index+' of '+q.order.length+' · Next '+q.labels[q.order[q.index]]);return;
    }
    endAnswer();state.salute=true;save();
    actor.returning.set(streetPage(state,river));
    actor.returning.play();
    notify(river?'Both crews salute you · Silk streamers raised':'The court answers · Jade knots on the beam');
  }
  function signal(i=-1){
    const gift=actor.returning;
    if(panel.open||trip||!gift.earned||!nearGift())return;
    if(answer&&i<0)return;
    if(!answer&&(river||i<0))aimAtGift();
    const note=gift.play(i,!!answer);lesson=0;request();
    if(answer)return answerBeat(i);
    if(river)notify(i===1?'The skiff crew answers with three beats':gift.rescue?'Two crews made it home':'The ferry answers the drum');
    else if(i>=0)notify('Chime '+(i+1)+' · '+note);
    else if(state.displayOwn===true&&custom(state,false))notify('Your watch call rings down the avenue');
    else notify(gift.echo?'The echo rings out':'The avenue answers the court');
  }
  $('#signal').onclick=()=>signal();
  function tap(x,y){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(climb?.rest){
      const L=s.ladder;
      point.set(s.p.x+L.x+L.side*.385,3.4+L.shelf+.06,s.p.y+L.z-.056).project(camera);
      if(hypot(x-(1+point.x)*w/2,y-(1-point.y)*h/2)<max(48,w*(which===0?.33:.155)))summit();
      return;
    }
    if(actor.returning.earned&&nearGift()){
      const i=actor.returning.pick(camera,w,h,x,y);
      if(i>=0){signal(i);return}
    }
    let found,best=Infinity;
    for(const p of Object.values(graph.targets)){
      if((!coats[p.role]&&p.role!=='local')||symbols[p.role].hidden)continue;
      const q=p.person,y0=q.y??towns.floor(s,q.x,q.z);
      // Test a capsule from feet to hat. Its padding works at phone size
      // without making the whole street a conversation target.
      const screen=t=>{
        point.set(s.p.x+q.x,3.4+y0+t,s.p.y+q.z).project(camera);
        return [(point.x+1)*w/2,(1-point.y)*h/2];
      };
      const [u,a]=screen(.025),[v,b]=screen(.195);
      const t=clamp((y-a)/(b-a||1));
      const distance=hypot(x-mix(u,v,t),y-mix(a,b,t));
      if(distance<clamp(abs(a-b)*.24,22,41)&&distance<best){found=p;best=distance}
    }
    if(found)seek(found.role);
  }
  $('#painting').onclick=painting;
  $('#ledge').onclick=()=>{if(climb)return takeShelf();if(!trip&&can(graph.targets.ladder))startClimb(true)};
  $('#back').onclick=leave;$('#menu').onclick=menu;
  actions.onclick=act;
  go.onclick=()=>{
    if(answer){endAnswer();return}
    if(!trip&&!pinned&&state.won&&actor.returning.earned&&nearGift())return journal();
    if(trip){trip.fast=!trip.fast;request();return}
    if(climb?.rest)return resumeShelf(-1);
    if(wall)return descend();
    guide();
  };
  goal.onclick=()=>{
    if(answer){
      const next=answer.labels[answer.order[answer.index]];
      notify(river?'Tap '+next:'Tap chime '+next+' from the left');return;
    }
    if(!trip&&!pinned&&state.won&&actor.returning.earned&&nearGift())return signal();
    if(trip)stop();else visits();request();
  };
  for(const b of all('[data-cam]'))b.onclick=()=>showCam(+b.dataset.cam);
  // Two fingers anywhere on the same side zoom. When thumbs land on
  // opposite controls, wait for a deliberate spread. A stick already in
  // motion keeps ownership so a player can keep running while looking.
  let pair=null;
  function secondTouch(e,part){
    const first=held.head||held.stick;
    if(!first||pair||e.pointerType!=='touch'||!first.touch||first.id===e.pointerId)return false;
    // A thumb on the stick can keep walking while two other fingers zoom.
    const walking=!!(held.stick&&held.head);
    if(!walking&&held.stick?.moved&&part==='head')return false;
    first.tap=false;
    const a={id:first.id,x:first.x,y:first.y},b={id:e.pointerId,x:e.clientX,y:e.clientY};
    pair={a,b,active:!!held[part],walking,start:max(16,hypot(b.x-a.x,b.y-a.y)),zoom,
      x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    canvas.setPointerCapture(e.pointerId);
    if(pair.active){
      if(walking)delete held.head;
      else{
        held={};
        if(map.stick)map.stick.x=map.stick.y=0;
        joy.removeAttribute('style');nub.style.transform='';
      }
      request();
    }
    return pair.active;
  }
  function spread(e){
    if(!pair)return false;
    const {a,b}=pair,point=e.pointerId===a.id?a:e.pointerId===b.id?b:null;
    if(!point)return pair.active&&!pair.walking;
    point.x=e.clientX;point.y=e.clientY;
    const size=max(16,hypot(b.x-a.x,b.y-a.y));
    if(!pair.active){
      if(abs(size-pair.start)<max(12,.12*pair.start)){
        // A short dead zone prevents drift before distinguishing a
        // two-thumb walk from a pinch that straddles the center line.
        if(hypot(a.x+b.x-2*pair.x,a.y+b.y-2*pair.y)<18)return true;
        if(hypot(a.x+b.x-2*pair.x,a.y+b.y-2*pair.y)>42)pair=null;
        return false;
      }
      pair.active=true;held={};
      if(map.stick)map.stick.x=map.stick.y=0;
      joy.removeAttribute('style');nub.style.transform='';
    }
    magnify(pair.zoom*size/pair.start,pair.x,pair.y);
    // At either limit let a reversing pinch respond immediately.
    if(zoom===closest||zoom===widest){pair.start=size;pair.zoom=zoom}
    return true;
  }
  function down(e){
    if(panel.open||survey)return;
    const x=e.clientX,y=e.clientY,part=x<canvas.clientWidth*.48&&(e.pointerType!=='mouse'||y>canvas.clientHeight*.54)?'stick':'head';
    if(pair||secondTouch(e,part)||held[part])return;
    request();
    const single=!held.head&&!held.stick&&!trip&&!wall&&(!climb||climb.rest);
    if(held.head)held.head.tap=false;
    if(held.stick)held.stick.tap=false;
    if(wall)wall.celebrate=false;
    // Keep a guided walk going until a single drag takes over. Otherwise
    // the first finger of a pinch would interrupt the route.
    held[part]={x,y,touch:e.pointerType==='touch',id:e.pointerId,sx:x,sy:y,tap:single,started:performance.now()};
    if(part==='stick'){joy.style.left=x+'px';joy.style.top=y+'px';joy.style.bottom='auto'}
    canvas.setPointerCapture(e.pointerId);lesson=0;
  }
  function drag(e){
    if(spread(e))return;
    const finger=held.stick?.id===e.pointerId?held.stick:held.head?.id===e.pointerId?held.head:null;
    if(!finger)return;
    if((finger.tap||trip)&&hypot(e.clientX-finger.sx,e.clientY-finger.sy)<6)return;
    if(trip){trip=null;watching=false;endAnswer()}
    finger.tap=false;finger.moved=true;settle=true;
    const q=held.stick?.id===e.pointerId?held.stick:null;
    if(q){
      let x=e.clientX-q.x,y=e.clientY-q.y,r=hypot(x,y);
      if(r>40){x*=40/r;y*=40/r}
      nub.style.transform='translate('+x+'px,'+y+'px)';
      map.stick={x:r<4?0:x/40,y:r<4?0:-y/40};request();
    }else if(held.head?.id===e.pointerId&&!climb){
      const a=held.head;releaseTime=1;map.me.arrivalPitch=null;map.turnHead((e.clientX-a.x)/max(1,lens),(e.clientY-a.y)/max(1,lens));a.x=e.clientX;a.y=e.clientY;
    }
  }
  function up(e){
    if(pair&&(pair.a.id===e.pointerId||pair.b.id===e.pointerId)){
      const consumed=pair.active;pair=null;
      if(consumed){request();return}
    }
    const finger=held.stick?.id===e.pointerId?held.stick:held.head?.id===e.pointerId?held.head:null;
    if(!finger)return;
    if(held.stick?.id===e.pointerId){
      map.stick.x=map.stick.y=0;delete held.stick;joy.removeAttribute('style');nub.style.transform='';
    }else if(held.head?.id===e.pointerId)delete held.head;
    if(trip&&!finger.moved&&e.type==='pointerup')stop();
    if(finger.tap&&e.type==='pointerup'&&!panel.open&&performance.now()-finger.started<520&&
        hypot(e.clientX-finger.sx,e.clientY-finger.sy)<7)tap(e.clientX,e.clientY);
    request();
  }
  function keypress(e,down){
    if(!walk||survey||document.body.classList.contains('airborne')||panel.open||e.ctrlKey||e.metaKey||e.altKey)return;
    const dir={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowRight:'right',ArrowLeft:'left',ArrowUp:'up',ArrowDown:'down'}[e.code];
    if(dir){
      if(down)settle=true;
      if(down&&trip)stop();
      down?map.held.add(dir):map.held.delete(dir);lesson=0;
    }else if(down&&!e.repeat&&answer&&/^Digit[1-5]$/.test(e.code)&&Number(e.code.at(-1))<=answer.labels.length)signal(+e.code.at(-1)-1);
    else if(down&&!e.repeat&&answer&&e.code==='Escape')endAnswer();
    else if(down&&!e.repeat&&!river&&/^Digit[1-5]$/.test(e.code)&&actor.returning.earned&&nearGift())signal(+e.code.at(-1)-1);
    else if(down&&['Equal','NumpadAdd','Minus','NumpadSubtract','Digit0'].includes(e.code))
      magnify(e.code==='Digit0'?1:zoom*(e.code==='Equal'||e.code==='NumpadAdd'?1.2:1/1.2));
    else if(down&&!e.repeat&&e.code==='KeyE')act();
    else if(down&&!e.repeat&&e.code==='KeyC')showCam((which+1)%3);
    else if(down&&!e.repeat&&e.code==='Escape'&&!full())leave();
    else return;
    e.preventDefault();request();
  }
  window.addEventListener('keydown',e=>keypress(e,true));window.addEventListener('keyup',e=>keypress(e,false));
  window.addEventListener('blur',release);
  return {begin,end,dressGates,pose,project,renderHUD,advance,down,drag,up,wheel,release,
    get active(){return walk},get paused(){return panel.open},
    get moving(){
      if(!walk)return false;
      const m=map.me;
      if(focus?.t<1||lens!==zoom||!shift.equals(center))return true;
      if(survey)return survey.time<1;
      if(panel.open)return abs(R.angle(m.toYaw-m.yaw))>.003||abs(m.toPitch-m.pitch)>.003;
      return !!(actor.returning.playing||reveal!==(watching?1:0)||overlook&&settle||climb&&!climb.rest&&!climb.hold||trip||wall?.goal!=null||
        wall?.celebrate&&wall.reveal<.67&&!reduce.matches||Object.keys(held).length||
        map.held?.size||map.stick?.x||map.stick?.y||m.moving||
        abs(mode-which)>.006||abs(m.yaw-m.toYaw)>.005||abs(m.pitch-m.toPitch)>.005);
    }};
};
})(window.WARFARE,window.THREE);
