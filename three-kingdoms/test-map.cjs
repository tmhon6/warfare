// Run with node test-map.cjs. No browser or third-party packages needed.
const assert=require('node:assert/strict');
const fs=require('node:fs');
global.window=global;
for(const file of ['engine/core','scenarios/three-kingdoms','engine/towns',
                   'engine/map3d','engine/chronicle']){
  require('./dist/'+file+'.js');
}
const W=global.WARFARE;
W.ui='en';
assert.notEqual(W.boardFlight,W.mapFlight,'story must not replace the campaign camera');
for(const file of ['index','board']){
  const html=fs.readFileSync(__dirname+'/dist/'+file+'.html','utf8');
  assert.match(html,/engine\/towns\.js.*engine\/map3d\.js.*engine\/ui\.js/s);
}
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b);
for(const hz of [30,60,120]){
  for(const [a,b] of [[1150,64],[64,1150]]){
    const route=W.boardFlight(140,580,a,320,400,b);
    let last=a,frames=0,point;
    do{
      point=route.step(1/hz);
      assert((point.d-last)*(b-a)>=-1e-7);
      assert(point.x>=140&&point.x<=320&&point.z>=400&&point.z<=580);
      last=point.d;
      assert(++frames<hz*1.6);
    }while(!point.done);
    assert.deepEqual([point.x,point.z,point.d],[320,400,b]);
  }
}
const crossing=W.boardFlight(320,400,71,840,370,77);
assert(crossing.step(.42).d>500,'pull back for a long trip');
const flat=W.boardFlight(180,590,1/.85,320,400,1/9,false,355*1.54);
assert(flat.step(.5).d<1/.85,'Canvas must scale travel distances to the viewport');
const cam=Object.assign(Object.create(W.Map3D.prototype),{
  tx:300,tz:430,w:390,h:355,d:1070,minD:22,worldD:3500,draw(){}
});
function anchor(x,y){
  const [a,b]=cam.offset(x,y,cam.d);
  return [cam.tx+a,cam.tz+b];
}
for(const [x,y] of [[60,90],[350,170],[195,178]]){
  const [a,b]=anchor(x,y);
  cam.zoom(1.7,x+9,y-4,true,9,-4);
  const [c,d]=anchor(x+9,y-4);
  near(a,c);near(b,d);
}
cam.zoom(2);cam.zoom(2);
near(cam.goal.d,cam.d/4);
cam.pan(13,5);assert.equal(cam.goal,null);
cam.reduce=true;cam.glide(200,100,5);
assert.deepEqual([cam.tx,cam.tz,cam.d,cam.goal],[200,100,22,null]);
cam.zoom(.001);near(cam.d,cam.worldD);
near(W.cityBlend(3),0);near(W.cityBlend(5.1),1);

// Exercise both resolutions, clipping and the click areas of every town.
// The browser checks the painting. This stand-in checks calls for NaNs.
const calls=[];
function surface(){
  const canvas={};
  const check=(...args)=>{for(const v of args)if(typeof v==='number')assert(Number.isFinite(v))};
  const ctx=new Proxy({canvas,globalAlpha:1,
    createRadialGradient(){return {addColorStop:check}},
    createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},
    measureText(s){return {width:7*s.length}},
    fillText(s,...args){check(...args);calls.push(s)}
  },{get:(obj,key)=>obj[key]??check});
  canvas.getContext=()=>ctx;return canvas;
}
global.document={createElement:surface};
W.mapName=p=>({primary:p.id});W.factionPin=()=>{};
const game={badge:()=>'8?'},ctx=surface().getContext();
const cities=W.scenarios['three-kingdoms'].provinces;
for(const p of cities){
  for(const scale of [5.5,16]){
    const rects=[];calls.length=0;
    const capital=['chengdu','jianye','luoyang'].includes(p.id);
    assert(W.cityStudy(ctx,game,p,{color:'#416f92'},500,400,scale,rects,[],1000,800,true,capital));
    assert(rects.some(r=>r.id===p.id&&r.x<500&&r.x+r.w>500&&r.y<400&&r.y+r.h>400));
    assert(calls.includes(p.id+'  ·  8?'));
    if(scale>10)assert(calls.includes('Great hall'));
  }
}
console.log('Campaign zoom, motion preferences, map anchors and '+cities.length+' city plans passed.');
