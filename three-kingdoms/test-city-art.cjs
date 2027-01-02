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
for(const f of ['engine/tongues','engine/core','engine/rivers','engine/landscape','art/coasts','engine/scenery','scenarios/three-kingdoms',
                'engine/masonry','engine/figures','engine/countryside','engine/city3d'])require('./dist/'+f+'.js');
global.WARFARE.whenArt??=noop;
const W=global.WARFARE,scn=W.scenarios['three-kingdoms'];
const first=new Map();
for(const small of [true,false]){
  const map={T,scn,small,scene:new T.Scene(),cam:new T.PerspectiveCamera(),
    r:{capabilities:{getMaxAnisotropy:()=>4}},at:(x,z)=>3.4+Math.sin(x/3+z/5)**2};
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
    // The painted groves stand on the same ground, clear of water, crops and roads.
    assert(s.grove.parent===ground.parent,'groves must not rise with the exaggerated town');
    assert.equal(s.greens.length,s.groves.length);
    for(const t of s.groves){
      assert(!s.wet(t.x,t.z),t.kind+' grove in water');assert(!s.plots.some(q=>W.within(t.x,t.z,q.poly)),t.kind+' grove in a field');
      ray.set(new T.Vector3(s.p.x+t.x,100,s.p.y+t.z),down);const [hit]=ray.intersectObject(ground,false),foot=s.landHeight(t.x,t.z)+ground.parent.position.y;
      assert(hit&&Math.abs(foot-hit.point.y)<.0001,s.id+' floating '+t.kind+' grove');
      if(foot>ground.parent.position.y+.2)hills++;
      profiles.push([t.kind,t.x,t.z,t.height,t.spread,t.lean]);
    }
    assert(new Set(profiles.map(p=>p[3])).size>50);
    assert(hills>0,'test must include slopes');
    if(small)first.set(s.id,profiles);
    else assert.deepEqual(profiles,first.get(s.id),'changing detail moved trees');
    const tiles=new Set();
    for(const m of s.town.children)if(m.material.defines?.CLAY){
      const c=m.geometry.attributes.color;
      for(let i=0;i<c.count;i++)tiles.add([c.getX(i),c.getY(i),c.getZ(i)].join());
    }
    assert(tiles.size>15,'roof pigments should vary');
    assert(Object.values(s.mats).some(m=>m.defines.RAMPART));
    assert(Object.values(s.mats).some(m=>m.defines.TIMBER));
    console.log(s.id,ground.geometry.parameters.widthSegments,'cells per side,',profiles.length,'roots,',hills,'on slopes,',tiles.size,'tile colors');
  }
}
