// The neighbourhood's work stays in the same town during walking and flight.
// No texture, draw call or animation until a design is actually chosen.
(function(W,T){
'use strict';
const {sin,cos,PI}=Math;
function paintKite(c,fish){
  const g=c.getContext('2d'),ink='#35283a',gold='#fac976',cream='#fff1bc';
  const dye=fish?'#ae3620':'#154963',bright=fish?'#ef8139':'#35948b';
  g.clearRect(0,0,320,320);g.lineJoin='round';g.lineWidth=5;g.strokeStyle=ink;
  function path(fill,...points){
    g.fillStyle=fill;g.beginPath();
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.closePath();g.fill();g.stroke();
  }
  function oval(x,y,w,h,color){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fill();g.stroke();
  }
  g.save();g.translate(160,0);
  for(const sign of [-1,1]){
    g.save();g.scale(sign,1);
    if(fish){
      path(bright,27,98,146,70,114,138,48,159);
      path(dye,0,184,109,294,31,274,0,244);
      path(gold,29,221,87,281,47,266);
    }else{
      path(dye,0,91,68,76,153,16,139,90,98,144,42,167,0,155);
      path(cream,20,132,63,114,122,70,96,130,33,155);
      path(gold,3,98,65,87,136,43,63,104,4,122);
      path(dye,2,146,102,305,3,218);
    }
    g.restore();
  }
  oval(0,125,fish?66:37,104,dye);
  oval(0,144,fish?53:27,65,cream);
  if(fish){
    for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
      const y=107+i*25+Math.abs(j)*9;
      oval(j*29,y,13,14,i%2?bright:gold);
    }
  }else oval(0,87,29,22,'#cb4127');
  for(const sign of [-1,1]){
    const x=sign*(fish?35:21);oval(x,58,11,12,gold);oval(x,55,4,5,ink);
  }
  g.restore();
}
function paper(c,lotus){
  const g=c.getContext('2d'),wash=g.createLinearGradient(0,0,0,320);
  for(const [at,col] of [[0,'#64242a'],[.18,lotus?'#a62d26':'#155259'],[.54,lotus?'#ee6337':'#39a494'],[.85,lotus?'#ba3920':'#23575d'],[1,'#491c27']])wash.addColorStop(at,col);
  g.fillStyle=wash;g.fillRect(0,0,320,320);
  for(let y=12;y<320;y+=13){g.fillStyle='#43221c42';g.fillRect(0,y,320,3)}
  g.fillStyle='#ffd58b';
  for(const y of [15,24,292,301])g.fillRect(0,y,320,5);
  for(let j=0;j<4;j++){
    g.save();g.translate(40+j*80,160);g.scale(1,1.63);
    g.fillStyle='#ffefaa';
    if(lotus){
      for(const angle of [-.92,0,.92]){
        g.save();g.translate(0,22);g.rotate(angle);
        g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-17,-23,0,-46);g.quadraticCurveTo(17,-23,0,0);g.fill();g.restore();
      }
    }else{
      g.beginPath();
      for(let i=0;i<16;i++){const r=i%2?11:i%4?21:34;g.lineTo(r*cos(i*PI/8),r*sin(i*PI/8))}
      g.fill();
    }
    g.restore();
  }
}
W.festivalArt=function(site,river){
  let model,art,skin,thread,choice=0,time=0;
  const places=[],cord=[],anchor=new T.Vector3(),dummy=new T.Object3D();
  function make(){
    art=W.kitArt.canvas(320);skin=new T.CanvasTexture(art);
    const material=new T.MeshBasicMaterial({map:skin,alphaTest:.45,side:river?T.DoubleSide:T.FrontSide});
    let form;
    if(river){
      form=new T.PlaneGeometry(.47,.47,4,4);
      const p=form.attributes.position;
      for(let i=0;i<p.count;i++)p.setZ(i,.047-.18*Math.abs(p.getX(i)));
      for(const sign of [-1,1]){
        const x=sign<0?-.69:.84,y=sign===1?1.34:1.58,z=12.08;
        places.push([x,y,z]);
        cord.push(.545*sign,.66,11.48,x,y,z+.047);
      }
    }else{
      // A lathed octagonal silk shell with a short pendant below. The
      // cords sag between the avenue trees, leaving the middle for riders.
      form=new T.LatheGeometry([[0,-.113],[.009,-.11],[.005,-.066],[.021,-.065],[.024,-.053],[.042,-.04],[.052,0],[.042,.04],[.024,.053],[.025,.065],[0,.067]].map(([x,y])=>new T.Vector2(x,y)),8);
      for(const n of [4,10,15,16]){
        const z=.6+.98*n,at=x=>.58+.048*x*x;
        for(let i=0;i<16;i++){
          const a=(i-8)*1.55/8,b=(i-7)*1.55/8;
          cord.push(a,at(a),z,b,at(b),z);
        }
        for(const x of [-1.05,-.68,-.29,.29,.68,1.05])places.push([x,at(x)-.066,z]);
      }
    }
    model=new T.InstancedMesh(form,material,places.length);
    model.instanceMatrix.setUsage(T.DynamicDrawUsage);
    model.name=river?'Bridge kites':'Avenue lanterns';
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(cord,3));
    thread=new T.LineSegments(g,new T.LineBasicMaterial({color:0x5b3725}));
    site.town.add(model,thread);
  }
  function animate(dt,still){
    if(!choice)return;
    if(!still)time+=dt;
    const t=still?0:time;
    for(let i=0;i<places.length;i++){
      const [x,y,z]=places[i],wave=sin(t*1.83+i*.74);
      dummy.position.set(x,y,z);
      dummy.rotation.set(river?-.41+.06*wave:.046*wave,river?-.22*x:.15,river?-.19*x+.14*wave:.09*wave);
      if(river){dummy.position.z+=.047;dummy.position.add(anchor.set(0,0,-.047).applyQuaternion(dummy.quaternion))}
      dummy.updateMatrix();model.setMatrixAt(i,dummy.matrix);
    }
    model.instanceMatrix.needsUpdate=true;
  }
  function set(value){
    if(choice===value)return;
    choice=value;
    if(!model)make();
    model.visible=thread.visible=!!choice;
    if(choice){
      (river?paintKite:paper)(art,choice===2);
      skin.needsUpdate=true;animate(0,true);
    }
  }
  return {set,animate};
};
})(window.WARFARE,window.THREE);
