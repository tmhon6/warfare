// Run with node test-specialties.cjs. Exercise print combinations and timed
// casting using the public visit UI, with a deterministic animation clock.
'use strict';
const assert=require('node:assert/strict');
global.window=global;global.WARFARE={};
require('./dist/engine/visit-specialties');
let card,jobs=[],panel,fish,saves;
global.requestAnimationFrame=cb=>jobs.push(cb);
function tick(ms){for(const cb of jobs.splice(0))cb(ms);assert(jobs.length<=1)}
function show(spec){
  if(fish)fish.isConnected=false;
  card=spec;
  fish={isConnected:true,setAttribute(k,v){this[k]=v}};
  panel={open:true,querySelector:k=>k==='[data-swimmer]'?fish:{setAttribute(){}}};
  spec.mount?.(panel);
}
const press=i=>card.actions[i].run();
const enter=(book,river,season=0)=>{
  saves=0;
  WARFARE.visitSpecialty({book,river,season,save(){saves++},show,reduced:false});
};
const seen=new Set();
for(let n=0;n<18;n++){
  const book={};
  enter(book,false);
  for(let j=0;j<n%3;j++)press(0);
  for(let j=0;j<Math.floor(n/3)%3;j++)press(1);
  if(n>=9)press(2);
  assert.equal(saves,0);seen.add(card.markup);
  press(3);assert.deepEqual(book,{keepsakes:{stamp:n}});
  const restored=JSON.parse(JSON.stringify(book));enter(restored,false);press(3);
  assert.equal(restored.keepsakes.stamp,n);
}
assert.equal(seen.size,18);
const book={keepsakes:{stamp:17},'luoyang.3':{seal:true}};
for(const [season,period] of [5200,4300,3700].entries()){
  enter(book,true,season);tick(0);tick(100);press(0);
  assert.equal(saves,0);assert.match(card.body,/slipped/);
  tick(150);tick(150+period/4);
  assert.match(fish.transform,/translate\(172 89\)/);
  panel.open=false;press(0);tick(150+period/3);
  assert.equal(jobs.length,0);assert.equal(saves,1);
  assert.match(card.markup,/Tiger seal/);
}
assert.deepEqual(book,{keepsakes:{stamp:17,fish:7},'luoyang.3':{seal:true}});
const invalid={keepsakes:{stamp:99,fish:Infinity}};
assert.equal(WARFARE.travelPrints(invalid),'');
console.log('All 18 seal designs, 3 timed catches, retries and journal checks passed');
