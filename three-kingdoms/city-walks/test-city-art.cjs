// Run with node test-city-art.cjs. Exercise the actual meshes without a GPU.
// Canvas calls are inert here. Inspect the painted textures in the browser.
const assert=require('node:assert/strict');
global.window=global;
const T=global.THREE=require('./dist/lib/three.min.js');
const noop=()=>{},gradient=()=>({addColorStop:noop});
const pixels=(width,height)=>({width,height,data:new Uint8ClampedArray(4*width*height)});
global.ImageData=function(w,h){return pixels(w,h)};
const ctx=new Proxy({
  createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),measureText:()=>({width:40}),
  createLinearGradient:gradient,createRadialGradient:gradient
},{get:(o,k)=>o[k]??noop});
global.document={createElement(){return {getContext:()=>ctx}}};
global.Path2D=class {moveTo(){} lineTo(){} closePath(){} quadraticCurveTo(){} bezierCurveTo(){}};
for(const f of ['engine/core','engine/landscape','art/coasts','engine/scenery','scenarios/three-kingdoms',
                'engine/masonry','engine/figures','engine/city3d','engine/visit-sight'])require('./dist/'+f+'.js');
const W=global.WARFARE,scn=W.scenarios['three-kingdoms'];
const first=new Map();
for(const small of [true,false]){
  const map={T,scn,small,scene:new T.Scene(),cam:new T.PerspectiveCamera(),
    r:{capabilities:{isWebGL2:!small,getMaxAnisotropy:()=>4}},at:(x,z)=>3.4+Math.sin(x/3+z/5)**2};
  const cities=new W.Cities3D(map);
  assert.equal(cities.sites.length,2);
  for(const s of cities.sites){
    for(const step of cities.raise(s)){} // finish all incremental build stages
    assert(s.ready);
    const ground=s.group.children.find(m=>m.material===s.earth);
    for(const guard of s.guards)assert(!s.wet(guard.x,guard.z,.06),s.id+' guard on water');
    assert(ground.parent===s.grass.parent);
    const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
    const a=new T.Matrix4(),b=new T.Matrix4(),point=new T.Vector3();
    s.group.updateMatrixWorld(true);
    // Check the top of the ladder against the rendered wall, including
    // Luoyang's high merlons that the pedestrian collision grid skips.
    const wall=s.town.children.filter(o=>o.material.defines?.RAMPART);
    const landing=s.ladder;
    for(const shift of [-.047,0,.047]){
      ray.set(new T.Vector3(s.p.x+landing.x+shift,7,s.p.y+landing.wall+(s.id==='xiangyang'?.305:.365)),down);
      const obstruction=ray.intersectObjects(wall,false).find(hit=>hit.point.y>3.4+landing.h+.033);
      assert(!obstruction,s.id+' ladder leads through masonry');
    }
    // Simulate the high camera's exaggerated buildings, keeping terrain fixed.
    s.town.scale.set(1.38,1.6,1.38);
    s.group.updateMatrixWorld(true);
    const profiles=[];
    let hills=0;
    for(const {kind,list,wood,leaf} of s.leaves){
      assert(wood.parent===ground.parent && leaf.parent===ground.parent);
      wood.geometry.computeBoundingBox();
      assert(wood.geometry.boundingBox.min.y<0,kind+' needs a buried root');
      list.forEach((t,i)=>{
        wood.getMatrixAt(i,a); leaf.getMatrixAt(i,b);
        assert.deepEqual(a.elements,b.elements,kind+' foliage must follow its trunk');
        assert(!s.wet(t.x,t.z),kind+' in water');
        point.setFromMatrixPosition(a).applyMatrix4(wood.matrixWorld);
        ray.set(new T.Vector3(point.x,100,point.z),down);
        const [hit]=ray.intersectObject(ground,false);
        assert(hit&&Math.abs(point.y-hit.point.y)<.0001,s.id+' floating '+kind+' at '+t.x+', '+t.z);
        if(point.y>ground.parent.position.y+.2)hills++;
        profiles.push([kind,t.x,t.z,t.height,t.spread,t.lean]);
      });
    }
    assert.equal(profiles.length,s.trees.length);
    assert(new Set(profiles.map(p=>p[3])).size>50);
    assert(hills>0,'test must include slopes');
    if(small)first.set(s.id,profiles);
    else assert.deepEqual(profiles,first.get(s.id),'changing detail moved trees');
    // A real roof near the centre must cast into the single shared sun map.
    const {tex,n,span}=s.sun;
    const pixels=tex.image.data,light=cities.shared.uSun.value;
    assert.equal(pixels.byteLength,n*n);
    assert(pixels.byteLength<=1536**2);
    assert.equal(tex.format,small?T.LuminanceFormat:T.RedFormat);
    assert(s.mats[s.id==='xiangyang'?'crossing':'riders'].defines.BUILT);
    assert(s.mats.lantern.defines.LANTERN);
    const tiles=new Set(),peak=new T.Vector3();
    for(const m of s.town.children)if(m.material.defines?.CLAY){
      assert(m.material.uniforms.uHeight.value===tex);
      const {color:c,position:p}=m.geometry.attributes;
      for(let i=0;i<c.count;i++){
        tiles.add([c.getX(i),c.getY(i),c.getZ(i)].join());
        if(p.getY(i)>peak.y&&Math.hypot(p.getX(i),p.getZ(i))<12)peak.fromBufferAttribute(p,i);
      }
    }
    const at=(x,a)=>Math.floor((.5+(x-peak.y*a/light.y)/span)*n);
    const offset=at(peak.z,light.z)*n+at(peak.x,light.x);
    let high=0;
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)high=Math.max(high,pixels[offset+i*n+j]);
    assert(peak.y>1&&high/44>=peak.y-.18,'roof missing from projected shadow');
    assert(tiles.size>15,'roof pigments should vary');
    assert(Object.values(s.mats).some(m=>m.defines.RAMPART));
    assert(Object.values(s.mats).some(m=>m.defines.TIMBER));
    // A year changes the visible ground, sky, foliage and masonry, without
    // rebuilding geometry, repacking positions or accumulating a colour shift.
    map.own=()=>scn.factions[0].id;
    map.scene.fog=new T.Fog(0xffffff,16,45);
    const trial={F:Object.fromEntries(scn.factions.map(f=>[f.id,f])),s:{player:map.own()}};
    const gate=s.gates.find(g=>g.main);
    map.cam.position.set(s.p.x,4.2,s.p.y+gate.z+7);
    cities.who=s;
    const view={near:1,d:7,low:1,pitch:0,px:48};
    const sample=(a)=>Array.from(a).filter((v,i)=>i%13===0).join(',');
    const year=[],leaf=s.leaves.find(v=>v.kind==='plum');
    assert(leaf,'flowering trees should be present');
    const before=sample(leaf.leaf.instanceMatrix.array);
    for(let turn=0;turn<=4;turn++){
      trial.s.turn=turn;
      cities.dress(trial);
      cities.update(view,1.6,390,840,1);
      assert.equal(s.drift.visible,turn%2===0);
      assert.equal(s.drift.material.uniforms.bloom.value,turn%4===0?1:0);
      assert.equal(cities.shared.uSnow.value>0,turn===3);
      assert.equal(sample(leaf.leaf.instanceMatrix.array),before);
      assert.equal(s.sun.tex,tex);
      assert(s.dome.material.uniforms.uCloud===cities.shared.uCloud);
      assert(s.mats.tile.uniforms.uRain===cities.shared.uRain);
      year.push([cities.shared.uCloud.value.toArray().join(),cities.shared.uBeam.value.toArray().join(),
        cities.shared.uRain.value,cities.shared.uWater.value.toArray().join(),
        sample(s.grass.instanceColor.array),sample(leaf.leaf.instanceColor.array),s.earth.uniforms.uSeason.value.toArray().join()]);
    }
    assert.deepEqual(year[4],year[0],'spring did not repeat cleanly');
    year[0].forEach((_,i)=>assert.equal(new Set(year.map(e=>e[i])).size,4,'seasonal treatment repeated '+i));
    cities.update({...view,d:60},1.6,390,840,1);
    assert(!s.drift.visible);
    if(!small){
      const count=()=>{
        let total=0;
        s.group.traverseVisible(m=>{
          const g=m.geometry;
          if(g)total+=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)*(m.count??1)/3;
        });
        return Math.floor(total);
      };
      const cam=map.cam;
      cam.aspect=390/840;cam.fov=78;cam.near=.03;cam.far=2900;
      cam.updateProjectionMatrix();
      cam.lookAt(s.p.x,5,s.p.y+gate.z);cam.updateMatrixWorld();
      cities.update(view,1.6,390,840,1);
      const frames=s.leaves.map(({leaf})=>leaf.instanceMatrix.array.slice());
      const full=count(),v=map.visitVisibility=W.visitSight(s);
      v.update(cam,s.paletteRevision);cities.update(view,1.6,390,840,1);
      const saved=count();
      for(const {list,meshes:[paint,ink]} of s.fleet){
        assert.equal(paint.count,ink.count);
        assert(paint.count<=list.length);
        assert(ink.geometry.drawRange.count<paint.geometry.index.count,'keep sails clear of hull ink');
      }
      assert(saved<full*.9,'discard hidden detail');
      console.log(s.id,'gate triangle budget',full,'to',saved);
      const triplet=(a,i)=>Array.from(a.subarray(3*i,3*i+3));
      for(const turn of [2,3,0]){
        trial.s.turn=turn;cities.dress(trial);
        const colors=s.leaves.map(({leaf})=>leaf.instanceColor.array.slice());
        for(const az of [0,1.4,3.1,-.79]){
          cam.lookAt(s.p.x+Math.sin(az)*5,4.1,cam.position.z-Math.cos(az)*5);
          cam.updateMatrixWorld();
          v.update(cam,s.paletteRevision);cities.update(view,1.6,390,840,1);
          for(const [k,{wood,leaf}] of s.leaves.entries()){
            assert.equal(wood.count,leaf.count);
            for(let i=0;i<leaf.count;i++){
              const x=leaf.instanceMatrix.array[16*i+12];
              assert.equal(wood.instanceMatrix.array[16*i+12],x);
              const idx=frames[k].findIndex((u,j)=>j%16===12&&u===x&&frames[k][j+2]===leaf.instanceMatrix.array[16*i+14]);
              assert(idx>=0);
              assert.deepEqual(triplet(leaf.instanceColor.array,i),triplet(colors[k],(idx-12)/16));
            }
          }
        }
      }
      map.visitVisibility=null;
    }
    console.log(s.id,ground.geometry.parameters.widthSegments,'cells per side,',profiles.length,'roots,',hills,'on slopes,',tiles.size,'tile colors');
  }
}
