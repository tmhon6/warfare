// Discard only geometry outside the current view. Keep the painted detail
// on a fast phone, without splitting materials into hundreds of draw calls.
(function(W,T){
'use strict';
function masonry(g){
  const index=g.index,src=index.array,pos=g.attributes.position;
  const clusters=new Map(),v=new T.Vector3();
  for(let i=0;i<src.length;i+=3){
    const a=src[i],b=src[i+1],c=src[i+2];
    const id=Math.floor((pos.getX(a)+pos.getX(b)+pos.getX(c))/9)*1000+
             Math.floor((pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/9);
    let cell=clusters.get(id);
    if(!cell){cell={box:new T.Box3(),items:[],on:null};clusters.set(id,cell)}
    for(let j=i;j<i+3;j++){
      cell.box.expandByPoint(v.fromBufferAttribute(pos,src[j]));
      cell.items.push(src[j]);
    }
  }
  const cells=[...clusters.values()];
  if(cells.length<2)return null;
  for(const cell of cells){
    cell.box.expandByScalar(.09);
    cell.items=new src.constructor(cell.items);
  }
  index.setUsage(T.DynamicDrawUsage);
  return frustum=>{
    let changed=false;
    for(const cell of cells){
      const on=frustum.intersectsBox(cell.box);
      if(cell.on!==on){cell.on=on;cell.offset=-1;changed=true}
    }
    if(!changed)return;
    let n=0,first=Infinity,last=0;
    for(const cell of cells)if(cell.on){
      if(cell.offset!==n){
        cell.offset=n;src.set(cell.items,n);
        first=Math.min(first,n);last=n+cell.items.length;
      }
      n+=cell.items.length;
    }
    g.setDrawRange(0,n);
    // Keep an unchanged prefix on the GPU. Hidden meshes can skip an
    // upload, so include pending edits until Three resets count to -1.
    if(last){
      const range=index.updateRange;
      if(range.count>0){
        first=Math.min(first,range.offset);
        last=Math.max(last,range.offset+range.count);
      }
      range.offset=first;range.count=last-first;
      index.needsUpdate=true;
    }
  };
}
function orchard({wood,leaf,list}){
  const raw=wood.instanceMatrix.array.slice(),shell=new T.Sphere();
  // Every crown shares its trunk's transform. Update the visible rows once.
  leaf.instanceMatrix=wood.instanceMatrix;
  const streams=[wood.instanceMatrix,leaf.instanceColor];
  for(const a of streams)a.setUsage(T.DynamicDrawUsage);
  const bounds=[],m=new T.Matrix4();
  for(const part of [wood,leaf]){
    part.geometry.computeBoundingSphere();shell.union(part.geometry.boundingSphere);
  }
  shell.radius+=.25;
  for(let i=0;i<list.length;i++)bounds.push(shell.clone().applyMatrix4(m.fromArray(raw,i*16)));
  const seen=new Int8Array(list.length).fill(-1);
  let pigment,dyes;
  return (frustum,season)=>{
    let changed=false;
    // dress() rewrites every foliage colour from its original tree identity.
    if(pigment!==season){dyes=leaf.instanceColor.array.slice();pigment=season;changed=true}
    for(let i=0;i<list.length;i++){
      const on=Number(frustum.intersectsSphere(bounds[i]));
      if(on!==seen[i]){seen[i]=on;changed=true}
    }
    if(!changed)return;
    let n=0;
    for(let i=0;i<list.length;i++)if(seen[i]){
      for(let c=0;c<16;c++)wood.instanceMatrix.array[n*16+c]=raw[i*16+c];
      for(let c=0;c<3;c++)leaf.instanceColor.array[n*3+c]=dyes[i*3+c];
      n++;
    }
    wood.count=leaf.count=n;
    if(n)for(const a of streams){
      a.updateRange.offset=0;a.updateRange.count=n*a.itemSize;a.needsUpdate=true;
    }
  };
}
// Each close figure shares one rig with every possible garment and load.
// Skip runs of triangles that the worn() shader rejects for the entire
// current batch. Keep the source order, including for the shared ink pass.
function wardrobe(mesh){
  const g=mesh.geometry,{wear,limb}=g.attributes,index=g.index;
  const source=index.array.slice(),runs=[];
  for(let i=0;i<source.length;i+=3){
    const tag=(1<<limb.getZ(source[i]))|(1<<limb.getZ(source[i+1]))|(1<<limb.getZ(source[i+2]));
    if(!runs.length||runs.at(-1).tag!==tag)runs.push({tag,begin:i});
    runs.at(-1).end=i+3;
  }
  for(const run of runs)run.items=source.subarray(run.begin,run.end);
  index.setUsage(T.DynamicDrawUsage);
  let last=0;
  return ()=>{
    if(!mesh.count||!mesh.visible)return;
    let mask=1;
    for(let i=0;i<mesh.count*4;i++)mask|=1<<wear.array[i];
    if(last===mask)return;
    last=mask;
    let n=0;
    for(const run of runs)if(run.tag&mask){
      index.array.set(run.items,n);n+=run.items.length;
    }
    g.setDrawRange(0,n);
    index.updateRange.offset=0;
    index.updateRange.count=Math.max(n,index.updateRange.count);
    index.needsUpdate=true;
  };
}
W.visitSight=function(site){
  const outfits=new Map();
  let children=0;
  function dress(){
    if(children!==site.town.children.length){
      children=site.town.children.length;
      for(const m of site.town.children){
        const g=m.geometry;
        if(m.isInstancedMesh&&g.attributes.wear&&!m.material.defines.OUTLINE&&!outfits.has(g))outfits.set(g,wardrobe(m));
      }
    }
    for(const update of outfits.values())update();
  }
  const geometry=new Set(),patches=[],trees=site.leaves.map(orchard);
  // Each crowd pass writes visible actors contiguously. Don't upload
  // the unused portion of the instance arrays or the 440-shadow reserve.
  const crowds=[site.spots,site.folk,site.troop,site.near?.mesh,site.kneel?.mesh,site.riders?.mesh,site.carts?.mesh]
    .filter(Boolean).map(mesh=>{
      const {wear,gait,sash}=mesh.geometry.attributes;
      const attributes=[mesh.instanceMatrix,mesh.instanceColor,wear,gait,sash].filter(Boolean);
      return {mesh,attributes};
    });
  const local=new T.Matrix4().makeTranslation(site.p.x,3.4,site.p.y);
  const frustum=new T.Frustum(),old=new T.Matrix4(),pv=new T.Matrix4(),ball=new T.Sphere();
  const river=site.id==='xiangyang',[hx,hy,hz]=site.hallAt,{insideX,insideZ}=site.shopDoor;
  const rooms=[
    [insideX,.08,insideZ-(river?.11:-.11),.38,.348,.35,river?1:-1],
    [hx,hy,hz,river?1.82:3.23,river?.98:1.28,river?.70:.96,1]
  ];
  let season=-1;
  for(const mesh of site.town.children){
    const g=mesh.geometry;
    if(!mesh.isInstancedMesh&&g?.attributes.soft&&g.index?.count>1800)geometry.add(g);
  }
  for(const g of geometry){
    const fn=masonry(g);if(fn)patches.push(fn);
  }
  return {
    update(camera,colorVersion){
      pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(local);
      if(pv.equals(old)&&season===colorVersion)return;
      old.copy(pv);season=colorVersion;
      frustum.setFromProjectionMatrix(pv);
      // In enclosed rooms with every ray pointing away from the opening,
      // drop the unseen streets past the back wall. Never touch the GPU
      // projection or clip the view when looking back through the door.
      const n=frustum.planes[4].normal,proj=camera.projectionMatrix.elements;
      const slope=Math.hypot(1/proj[0],1/proj[5]),threshold=slope/Math.hypot(1,slope);
      const {x:X,y:Y,z:Z}=camera.position;
      for(const [x,y,z,w,d,h,sign] of rooms){
        if(n.z*sign<=threshold||Math.abs(X-site.p.x-x)>=w||Math.abs(Z-site.p.y-z)>=d||Y-3.4<=y||Y-3.4>=y+h)continue;
        frustum.planes[4].setComponents(0,0,sign,d+.16-z*sign);
      }
      for(const clip of patches)clip(frustum);
      for(const grove of trees)grove(frustum,season);
    },
    limitCrowds(){
      dress();
      for(const {mesh,attributes} of crowds){
        if(!mesh.count)continue;
        for(const a of attributes){
          a.updateRange.offset=0;
          a.updateRange.count=mesh.count*a.itemSize;
        }
      }
    },
    inView(x,y,z,radius){
      ball.center.set(x,y,z);ball.radius=radius;
      return frustum.intersectsSphere(ball);
    }
  };
};
})(window.WARFARE,window.THREE);
