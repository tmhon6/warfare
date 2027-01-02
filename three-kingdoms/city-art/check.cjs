// node three-kingdoms/city-art/check.cjs
const assert = require('node:assert/strict');
const T = require('../dist/lib/three.min.js');
global.window = global;
global.document = {createElement() {
  const idle = () => {};
  const context = new Proxy({}, {get(o,k){ return o[k]??idle }});
  return {getContext:()=>context};
}};
for (const f of ['plans','ink','land','pavilions','speed']) require('./'+f+'.js');
const W = global.WARFARE;
const budget=W.motionBudget();
for (let i=0;i<12;i++)budget.step(16.6);
budget.step(91);budget.step(0);budget.step(3000);
assert.equal(budget.scale,1);
for(let i=0;i<50;i++)budget.step(51);
assert.equal(budget.scale,.55);
for(let i=0;i<300;i++)budget.step(16.4);
assert.equal(budget.scale,1);
const digest=require('node:crypto').createHash;
function shape(g){
  const h=digest('sha256');
  for(const m of g.children){
    const geo=m.geometry;
    for(const a of Object.values(geo.attributes)){
      assert(a.array.every(Number.isFinite),m.name+' has invalid coordinates');
      h.update(a.array);
    }
    assert(geo.index.array.every(i=>i<geo.attributes.position.count));
    h.update(geo.index.array);
  }
  return h.digest('hex');
}
const designs=new Set();
for (const p of Object.values(W.cityPlates)){
  const art=W.cityStudy(T,p,{}),g=art.group;
  assert.deepEqual(art.anchors.gate,[0,0]);
  assert(g.children.length<=7);
  const total=g.children.reduce((n,obj)=>n+obj.geometry.index.count/3,0);
  assert(total<50000);
  const signature=shape(g);
  for(const d of [600,300,100,55,100,300,600])art.update(d);
  assert.equal(shape(g),signature,'zoom changed physical layout');
  const another=W.cityStudy(T,p,{});
  assert.equal(shape(another.group),signature,'re-entry changed layout');
  another.dispose();
  // Confirm there is a real route through the main gate and solid piers at either side.
  const stone=g.children.find(m=>m.name==='Timber and stone');
  const ray=x=>new T.Raycaster(new T.Vector3(x,2.5,9),new T.Vector3(0,0,-1),0,18)
    .intersectObject(stone).length;
  assert.equal(ray(0),0);
  assert(ray(-5)>0&&ray(5)>0);
  designs.add(signature);art.dispose();
  console.log(p.name,total,'triangles,',g.children.length,'batches');
}
assert.equal(designs.size,2);
console.log('Stable layouts, gate openings, frame adaptation and recovery passed.');
