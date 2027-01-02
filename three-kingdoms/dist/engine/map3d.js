/* Aerial relief table. Project the labels and picking regions over a
   shared terrain mesh. Keep the atlas available on devices without WebGL. */
(function () {
  'use strict';
  const W = window.WARFARE, FOV = 36, TOP = 3.4;   // TOP: height of the map's surface above the table
  function inside(pt, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function segDist(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }
  // With later set, the heavy painting waits for steps() and can be shared out.
  function Map3D(canvas, labels, scn, later=false) {
    const T = window.THREE; this.ok = false; if (!T) return;
    // The map is built once at the level this device has shown it can draw.
    const level = W.detail.level('map'); this.small = level < 2; this.pace = W.detail.watch('map');
    try { this.r = new T.WebGLRenderer({ canvas: canvas, antialias: level > 0 }); } catch (e) { return; }
    this.T = T; this.scn = scn; this.cv = canvas; this.lb = labels; this.lc = labels.getContext('2d'); this.ok = true;
    const gl = this.r.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    this.software=info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    // Avoid stalling on a large terrain upload in emulated WebGL. Canvas
    // has the same political map, zoom, city drawings and touch targets.
    if(this.software){this.r.dispose();this.ok=false;return;}
    this.reduce = W.calm();
    this.r.shadowMap.enabled = !this.small; this.r.shadowMap.type = T.PCFSoftShadowMap; this.r.shadowMap.autoUpdate = false;
    const sc = this.scene = new T.Scene(), m = scn.map; sc.background = new T.Color(0x90acac); sc.fog = new T.Fog(0xd8dccb, 1e5, 2e5);
    this.cam = new T.PerspectiveCamera(FOV, 1, 10, 9000);
    sc.add(new T.HemisphereLight(0xf2faff, 0x9faed0, .74));
    const sun = this.sun = new T.DirectionalLight(0xfffaf1, .45); sun.position.set(m.w / 2 - 580, 660, m.h / 2 - 300); sun.target.position.set(m.w / 2, 0, m.h / 2); sc.add(sun.target);
    sun.castShadow = !this.small; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0008;
    const s = sun.shadow.camera; s.left = -640; s.right = 640; s.top = 640; s.bottom = -640; s.near = 100; s.far = 2200; sc.add(sun);
    this.tx = m.w / 2; this.tz = m.h / 2; this.d = 700; this.minD = 22; this.maxD = 2000; this.worldD = 3800; this.w = 1; this.h = 1; this.dpr = 1;
    this.key = ''; this.anim = null; this.game = null; this.ownOv = null; this.goal = null; this.floats = []; this.parts = []; this.shake = 0; this.now = 0; this.reach = [];
    this.close = 0; this.face = this.turn = 0; this.lift = 0; this.above = this.over = 0; this.sx = this.sy = 0; this.walk = this.walkTo = this.press = 0; this.me = null;
    if (!later) for (const _ of this.steps());
    if (document.fonts) document.fonts.ready.then(() => { if (this.game && !this.disposed) this.draw(); });
    this.onVisibility = () => { if (document.hidden) this.stop(); else if (this.game && this.cv.offsetWidth) this.draw(); };
    document.addEventListener('visibilitychange', this.onVisibility);
  }
  // A phone that asks for less motion gets it, unless its owner chose to fly.
  W.calm=()=>{let fly=null;try{fly=JSON.parse(localStorage.getItem('warfare:strategy:fly'))}catch(e){}return matchMedia('(prefers-reduced-motion: reduce)').matches&&fly!==true};
  const M = Map3D.prototype;
  const SAY={map:['Painting the land','산천을 그리는 중'],sea:['Filling the sea','바다를 채우는 중'],rise:['Raising the mountains','산맥을 세우는 중'],xiangyang:['Building Xiangyang','양양성을 짓는 중'],luoyang:['Building Luoyang','낙양성을 짓는 중'],mark:['Drawing the borders','국경을 긋는 중'],light:['Lighting the lanterns','등불을 밝히는 중']};
  M.steps = function* () {
    if (this.built) return;
    yield* W.part(this.table(), 0, .1, 9, SAY.sea);
    yield* W.part(this.chart(), .1, .52, 420, SAY.map);
    yield* W.part(this.shore(), .52, .57, 9, SAY.sea);
    yield* W.part(this.relief(), .57, .64, 60, SAY.rise);
    this.glow(); this.army(); this.fx(); yield;
    if (W.Cities3D && this.r.capabilities.isWebGL2) {
      const c = this.cities = new W.Cities3D(this); let i = 0;
      for (const s of c.sites) yield* W.part(c.raise(s), .64 + .14 * i, .64 + .14 * ++i, 46, SAY[s.id]);
      this.refresh = () => c.dress(this.game);
    }
    this.built = true;
  };
  // With a campaign chosen: its colors, its towns, and one look at everything
  // so the graphics chip has prepared it before the camera first moves.
  M.settle = function* (game) {
    this.game = game;
    const key = game.ids.map(id => this.own(id)).join(',');
    if (key !== this.key) { this.key = key; this.paint(); } yield { at: .3, say: SAY.mark };
    this.cities?.dress(game); yield { at: .36 };
    yield* W.part(W.townSteps(game, this.cities), .36, .7, 30, SAY.light);
    if (this.warm !== true) yield* W.part(this.prepare(), .7, 1, 60, SAY.light);
  };
  M.prepare = function* () {
    const T = this.T, list = [], eye = this.cam.clone(), pic = new T.WebGLRenderTarget(48, 48), old = this.r.getRenderTarget(), auto = this.r.shadowMap.needsUpdate;
    this.cities?.sites.forEach(s => { s.dome ??= this.cities.horizon(s); });
    yield;
    this.scene.traverse(o => { if (o.isMesh || o.isSprite || o.isLine || o.isPoints) list.push([o, o.visible, o.frustumCulled]); });
    const groups = []; this.scene.traverse(o => { if (o.isGroup && !o.visible) { groups.push(o); o.visible = true; } });
    for (const q of list) q[0].visible = false;
    eye.position.set(480, 30, 530); eye.lookAt(480, TOP, 490); eye.near = .1; eye.far = 9000; eye.updateProjectionMatrix(); eye.updateMatrixWorld();
    // Nothing else is drawn meanwhile: the loading screen covers the map.
    for (const q of list) {
      const o = q[0], empty = o.isInstancedMesh && !o.count; o.visible = true; o.frustumCulled = false; if (empty) o.count = 1;
      this.r.setRenderTarget(pic); this.r.render(this.scene, eye); this.r.setRenderTarget(old);
      o.visible = false; o.frustumCulled = q[2]; if (empty) o.count = 0; yield;
    }
    for (const q of list) q[0].visible = q[1]; for (const g of groups) g.visible = false;
    pic.dispose(); this.r.shadowMap.needsUpdate = auto; this.warm = true;
  };
  // A new campaign on the same land keeps the finished map.
  M.adopt = function (scn) { if (scn.provinces !== this.scn.provinces) return false; this.scn = scn; return true; };
  M.P = function (id) { return this.scn.provinces.find(p => p.id === id); };
  // Bilinear elevation sampling keeps marching units on the relief.
  M.at = function (x,z) {
    if(!this.ground || !Number.isFinite(x+z))return TOP;
    const g=this.ground,{width,height,widthSegments:w,heightSegments:h}=g.parameters;
    const u=Math.max(0,Math.min(w-.001,x*w/width)),v=Math.max(0,Math.min(h-.001,z*h/height));
    const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j;
    const row=k=>{const a=k*(w+1)+i;
      return (1-s)*g.attributes.position.getZ(a)+s*g.attributes.position.getZ(a+1);};
    return TOP+(1-t)*row(j)+t*row(j+1);
  };
  M.own = function (id) { return this.ownOv ? this.ownOv[id] : this.game.s.prov[id].owner; };

  /* ---- the table and the map lying on it ---- */
  M.table = function* () {
    // Continue the campaign relief past the frontier. With a high camera the
    // same map includes the neighboring coastlines. Only the playable area
    // pays for a dense height mesh and a high-resolution dynamic texture.
    const T=this.T, area=document.createElement('canvas'),g=area.getContext('2d');
    const w=3200,h=2240,k=Math.min(1,this.r.capabilities.maxTextureSize/w,this.small?.625:.875);
    area.width=Math.round(w*k);area.height=Math.round(h*k);
    g.scale(k,k);g.translate(1120,690);
    g.fillStyle=g.createPattern(W.ocean(),'repeat');g.fillRect(-1120,-690,w,h);
    yield* W.outlandSteps(g,.6);
    // Ease the outer edge of the relief into the horizon at wide zoom.
    const horizon=g.createLinearGradient(0,-600,0,-235);
    horizon.addColorStop(0,'#769ba0');horizon.addColorStop(.28,'#91b3b3db');
    horizon.addColorStop(.72,'#99bcc445');horizon.addColorStop(1,'#c9d7d900');
    g.fillStyle=horizon;g.fillRect(-1120,-690,w,455);
    const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(area)});
    const ground=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    ground.rotation.x=-Math.PI/2;ground.position.set(w/2-1120,TOP-.35,h/2-690);
    this.scene.add(ground);
  };
  M.chart = function* () {
    const T = this.T, m = this.scn.map, big = Math.min(this.r.capabilities.maxTextureSize, this.small || !this.r.capabilities.isWebGL2 ? 2048 : 3072);
    this.scroll=yield* W.campaignPaperSteps(this.scn,big/m.w);
    const pic=this.pic=document.createElement('canvas');
    pic.width=big;pic.height=Math.round(m.h*big/m.w);
    this.tex=new T.CanvasTexture(pic);
    // The kingdoms' colors are a second, lighter sheet, glazed over the land in the shader.
    const tint=this.dye=document.createElement('canvas');tint.width=m.w*2;tint.height=m.h*2;this.glaze=new T.CanvasTexture(tint);
    const spots=(W.Cities3D?.sites?.(this.scn)||[]).filter(Boolean);
    this.soil={uMap:{value:this.tex},uTint:{value:this.glaze},uWorld:{value:new T.Vector2(m.w,m.h)},uRise:{value:0},uWash:{value:1},uLift:{value:[0,1].map(i=>new T.Vector3(spots[i]?.x||0,spots[i]?.y||0,spots[i]?1:0))}};
    this.tex.anisotropy=Math.min(this.small?2:4,this.r.capabilities.getMaxAnisotropy());
  };
  // The chart sits on one continuous elevation mesh. Rivers, coastline and
  // the footprint of each town stay level so walls and routes meet the ground.
  M.relief = function* () {
    const T=this.T, {w,h}=this.scn.map, ps=this.scn.provinces, coast=this.scn.decor?.land;
    const step=this.small?4.1:2.95;
    const geo=this.ground=new T.PlaneGeometry(w,h,Math.ceil(w/step),Math.ceil(h/step));
    const pos=geo.attributes.position, colours=[];
    const rivers=W.riverLines(this.scn);
    const ramp=d=>Math.max(0,Math.min(1,d));
    // Which stretches of river matter to each square of the map.
    const reach=new Map();for(const r of rivers)for(let j=1;j<r.length;j++){const a=r[j-1],b=r[j];
      for(let u=Math.floor((Math.min(a[0],b[0])-23)/25);u<=Math.floor((Math.max(a[0],b[0])+23)/25);u++)for(let v=Math.floor((Math.min(a[1],b[1])-23)/25);v<=Math.floor((Math.max(a[1],b[1])+23)/25);v++){const k=u*64+v;if(!reach.has(k))reach.set(k,[]);reach.get(k).push([a,b,r.ws[j]/2])}}

    for(let i=0;i<pos.count;i++){
      if(i%700===699)yield;
      const x=pos.getX(i)+w/2,z=h/2-pos.getY(i);
      let high=0;
      if(!coast||inside([x,z],coast)){
        let d2=Infinity;
        for(const p of ps)d2=Math.min(d2,(p.x-x)**2+(p.y-z)**2);
        let m=ramp((Math.sqrt(d2)-30)/19);
        m=m*m*(3-2*m);
        for(const [a,b,half] of reach.get(Math.floor(x/25)*64+Math.floor(z/25))||[]){if(m<=0)break;m=Math.min(m,ramp((segDist(x,z,a,b)-half-1.5)/16));}
        if(coast)for(let j=0;j<coast.length&&m>0;j++){
          const a=coast[j],b=coast[(j+1)%coast.length];
          if(x+24<Math.min(a[0],b[0])||x-24>Math.max(a[0],b[0])||
             z+24<Math.min(a[1],b[1])||z-24>Math.max(a[1],b[1]))continue;
          m=Math.min(m,ramp((segDist(x,z,a,b)-7)/17));
        }
        const z0=W.metres(x,z);
        const neighborhood=(W.metres(x-9,z)+W.metres(x+9,z)+W.metres(x,z-9)+W.metres(x,z+9))*.25;
        // Compress absolute height to keep passes visible from a low camera.
        // Preserve saddles and smaller side valleys in the local residual.
        const local=(.5*z0+.125*(W.metres(x-3,z)+W.metres(x+3,z)+W.metres(x,z+3)+W.metres(x,z-3)));
        const vertical=27*(1-Math.exp(-local/3000))+.004*(local-neighborhood);
        high=m*Math.max(0,Math.min(43,vertical));
      }
      pos.setZ(i,high);
      const snow=ramp((high-25)/10);
      colours.push(1+snow*.11,1+snow*.15,1+snow*.20);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));yield;geo.computeVertexNormals();yield;
    const mat=new T.MeshBasicMaterial({map:this.tex,vertexColors:true});
    // The same ground the built cities ask for, so neither ever shows an edge.
    this.wild={value:0};if(W.GROUND)mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,this.soil);
      sh.vertexShader='varying vec2 vLand;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvLand=(modelMatrix*vec4(transformed,1.)).xz;');
      sh.fragmentShader='varying vec2 vLand;\n'+W.GROUND+'\n'+sh.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=ground(vLand);')};
    const mesh=new T.Mesh(geo,mat);
    mesh.rotation.x=-Math.PI/2;mesh.position.set(w/2,TOP,h/2);mesh.receiveShadow=true;
    this.scene.add(mesh);
  };
  // The sea and the far shores never change, so a captured city repaints only the land.
  M.shore = function* () {
    const sea=document.createElement('canvas'),c=sea.getContext('2d'),{w,h}=this.scn.map;sea.width=this.pic.width;sea.height=this.pic.height;
    c.scale(sea.width/w,sea.height/h);c.fillStyle=c.createPattern(W.ocean(),'repeat');c.fillRect(0,0,w,h);yield* W.outlandSteps(c,1);this.sea=sea;
  };
  M.paint = function () {
    const c=this.pic.getContext('2d'),{w,h}=this.scn.map,owners=this.scn.provinces.map(p=>this.own(p.id)),split=!!W.GROUND;
    if(!split||!this.bare){
      if(!this.sea)for(const _ of this.shore());
      c.drawImage(this.sea,0,0);c.save();c.scale(this.pic.width/w,this.pic.height/h);c.drawImage(this.scroll.render(split?null:owners),0,0,w,h);c.restore();this.tex.needsUpdate=true;this.bare=true;
    }
    if(split){const g=this.dye.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);this.scroll.tint(g,owners);this.glaze.needsUpdate=true}
  };
  M.glow = function () {
    const T = this.T, c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), rg = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.4, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, 128, 128);
    const m = new T.Mesh(new T.PlaneGeometry(110, 110), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0xf5c451, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7 }));
    m.rotation.x = -Math.PI / 2; m.visible = false; this.halo = m; this.scene.add(m);
  };
  // A marching column carries a standard. Garrison counts are on the labels.
  M.army = function () {
    const T=this.T;
    const profile=[[.15,0],[1.5,0],[1.15,2],[1.38,4],[.72,4.3],[1,5.1],[.67,5.8],[.08,6]];
    this.pawn=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),8);
    const mat=()=>new T.MeshPhongMaterial({color:0xffffff,specular:0x49483f,shininess:30});
    this.squadMat = mat(); this.squad = new T.InstancedMesh(this.pawn, this.squadMat, 18); this.squad.castShadow = true; this.squad.count = 0; this.squad.frustumCulled = false; this.scene.add(this.squad);
    const b = this.banner = new T.Group(), pole = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 30, 6), new T.MeshLambertMaterial({ color: 0x2a1a14 })); pole.position.y = 15;
    const fg = new T.PlaneGeometry(8, 16); fg.translate(4.4, -8, 0); this.bflag = new T.Mesh(fg, new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); this.bflag.position.y = 30;
    b.add(pole, this.bflag); b.visible = false; this.scene.add(b);
  };
  M.fx = function () {
    const T = this.T, tex = this.halo.material.map, mk = (add) => { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); s.visible = false; this.scene.add(s); return s; };
    this.dust = []; for (let i = 0; i < 16; i++) this.dust.push(mk(false)); this.spark = []; for (let i = 0; i < 30; i++) this.spark.push(mk(true));
    this.shock = new T.Mesh(new T.TorusGeometry(16, 1.2, 6, 48), new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0 })); this.shock.rotation.x = Math.PI / 2; this.shock.visible = false; this.scene.add(this.shock);
  };
  M.puff = function (pool, x, y, z, vx, vy, vz, life, size, color) {
    const s = pool.find(q => !q.visible); if (!s) return; s.visible = true; s.position.set(x, y, z); s.material.color.set(color); s.userData = { vx: vx, vy: vy, vz: vz, life: life, max: life, size: size, grav: pool === this.spark ? 90 : -6 }; this.parts.push(s);
  };
  /* show the game as it stands */
  M.setState = function (game, sel, reach, target) {
    this.game=game;this.sel=sel;this.reach=reach;this.target=target;
    if(this.hold)return;                       // still behind the loading screen
    const key=game.ids.map(id=>this.own(id)).join(',');
    if(key!==this.key){this.key=key;this.paint();}
    this.cities?.dress(game);
    this.draw();
  };

  /* ---- camera ---- */
  M.resize = function (w, h) {
    if (!(w>0 && h>0)) return;
    // When the screen opens up around a city, nothing on it may jump.
    const hold=this.cities&&(this.close>.3||this.still)&&this.h>1&&(w!==this.w||h!==this.h)?{w:this.w,h:this.h}:null;
    this.w = w; this.h = h; this.dpr = W.detail.ratio('map', w, h); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.lb.width = Math.round(w * this.dpr); this.lb.height = Math.round(h * this.dpr);
    const t = Math.tan(FOV * Math.PI / 360);
    this.maxD = Math.min(3800, Math.max(this.scn.map.w/(2*t*this.cam.aspect)*1.056, this.scn.map.h/(2*t)*1.15));
    // The farthest view holds the three kingdoms and a little of what lies around them, no more.
    this.worldD=this.maxD*1.12;
    this.minD=this.minD0=Math.max(22,h/(2*t*27));
    // Same scale, same spot: the picture stays put, then eases to the new middle.
    if(hold){this.d*=h/hold.h;this.sx+=(hold.w-w)/2;this.sy+=(hold.h-h)/2;if(this.goal?.quick)this.goal=null;}
    // A change of sharpness at the gate must not lift the camera off it.
    else this.d = Math.max(this.cities?this.lowest(this.close):this.minD,Math.min(this.d, this.worldD));
    this.r.shadowMap.needsUpdate = true; this.draw();
    if(hold&&this.game){this.place();this.r.render(this.scene,this.cam);this.labels();}
  };
  M.place = function () {
    // Any city can stand in the middle from near by. Farther out the view settles on the realm.
    {const m=this.scn.map,ps=this.scn.provinces,b=this.bounds||=[Math.min(...ps.map(p=>p.x))-30,Math.max(...ps.map(p=>p.x))+30,Math.min(...ps.map(p=>p.y))-30,Math.max(...ps.map(p=>p.y))+30],q=ease((this.d-380)/(this.worldD-380));
    this.tx=Math.max(mix(b[0],m.w/2,q),Math.min(mix(b[1],m.w/2,q),this.tx));this.tz=Math.max(mix(b[2],m.h/2+5,q),Math.min(mix(b[3],m.h/2+5,q),this.tz));}
    // Near in, the land speaks. From far off a little more color tells whose it is.
    if(this.soil)this.soil.uWash.value=mix(.8,1.5,ease((this.d-420)/800));
    this.close=this.cities?this.cities.near(this.tx,this.tz):0;this.minD=this.lowest(this.close);
    this.d=Math.max(this.minD||22,Math.min(this.worldD||3800,this.d));
    const v=this.pose(this.d);this.pitch=v.pitch;
    // Ease from 68 degrees up to a plan view. Keep the straits open at close zoom.
    const sh = this.shake > 0 ? Math.sin(this.now * 70) * this.shake * 9 : 0;
    if(this.cities){
      // Clear the roofs on the way in, and settle again behind them. A planned flight brings its own clearance.
      const flat=this.d*Math.cos(v.pitch),y=this.d*Math.sin(v.pitch);
      if(!this.goal?.city){const need=this.close>.3&&!this.walk?Math.max(0,this.cities.roof(this.tx+sh+flat*Math.sin(v.yaw),this.tz+flat*Math.cos(v.yaw))+.55-y):0,dt=this.dt||.016;this.lift+=(need-this.lift)*(1-Math.exp(-dt*(need>this.lift?16:5)));if(this.lift<.002)this.lift=0;}
      const near=this.walk>.5?.03:this.d<300?Math.max(.06,this.d*.05):10,far=this.d<300?2600:9000;
      if(this.walk)v.fov=mix(v.fov,this.w<this.h?66:52,ease(this.walk));
      if(this.cam.fov!==v.fov||this.cam.near!==near||this.cam.far!==far){this.cam.fov=v.fov;this.cam.near=near;this.cam.far=far;this.cam.updateProjectionMatrix();}
      if(this.sx||this.sy)this.cam.setViewOffset(this.w,this.h,-this.sx,-this.sy,this.w,this.h);else if(this.cam.view?.enabled)this.cam.clearViewOffset();
    }
    const {eye,look}=this.eyes(this.tx+sh,this.tz,this.d,v,this.lift);
    if(this.walk&&this.me){
      const q=this.sight(),k=ease(this.walk),far=Math.hypot(look[0]-eye[0],look[1]-eye[1],look[2]-eye[2])||1;
      for(let i=0;i<3;i++){const g=i===1?TOP:0,dir=mix((look[i]-eye[i])/far,q.look[i]-q.eye[i],k);eye[i]=mix(eye[i],q.eye[i]+g,k);look[i]=eye[i]+dir;}
    }
    this.cam.position.set(...eye); this.cam.lookAt(...look); this.cam.updateMatrixWorld();
    // Down at the gate only the nearer strip of the map's relief can be seen.
    if(this.ground?.index){const p=this.ground.parameters,row=p.widthSegments*6,low=this.cities?.low>=1&&this.d<40,from=low?Math.max(0,Math.floor((this.cam.position.z-120)/p.height*p.heightSegments)):0,to=low?Math.min(p.heightSegments,Math.ceil((this.cam.position.z+120)/p.height*p.heightSegments)):p.heightSegments;this.ground.setDrawRange(from*row,Math.max(0,to-from)*row);}
    if(this.cities){this.cities.update({...v,d:this.high(),px:this.pixels(),near:this.close,pitch:v.pitch},this.now,this.w,this.h,this.dpr);}
  };
  // Where the camera stands, and the spot it looks at.
  M.eyes=function(x,z,d,v,lift=0){const flat=d*Math.cos(v.pitch);return {eye:[x+flat*Math.sin(v.yaw),TOP+d*Math.sin(v.pitch)+lift,z+flat*Math.cos(v.yaw)],look:[x,TOP+v.look,z]};};
  M.focus = function (x, y, d) { this.goal = null; this.tx = x; this.tz = y; if (d) this.d = d; this.draw(); };
  M.glide = function (x, y, d=this.d,quick=false) {
    d=Math.max(this.lowest(this.cities?this.cities.near(x,y):0),Math.min(this.worldD,d));
    if(!quick)this.over=this.face=0;this.leaveWalk?.();
    if (this.reduce) return this.focus(x,y,d);
    this.goal=W.boardFlight(this.tx,this.tz,this.d,x,y,d,quick);
    this.draw();
  };   // ease the camera over
  M.cityScreen = function(id){
    const p=this.P(id),v=new this.T.Vector3(p.x,TOP,p.y).project(this.cam);
    return [(1+v.x)*this.w/2,(1-v.y)*this.h/2];
  };
  M.sees = function (id) { const p = this.P(id), v = new this.T.Vector3(p.x, 10, p.y).project(this.cam); return Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.75; };
  M.fitAll = function (instant=false) {
    const m=this.scn.map;
    if(instant)this.focus(m.w/2,m.h/2+5,this.maxD);
    else this.glide(m.w/2,m.h/2+5,this.maxD);
  };
  M.angleAt=function(d){
    const t=Math.min(1,Math.max(0,(d-490)/1200));
    return 1.187+.382*t*t*(3-2*t);
  };
  // One descent, from the map to the road before the gate. The camera tips
  // toward the horizon, swings a little to one side and opens its view. All of
  // it follows how large the city looks, never the shape of the window, so the
  // panel can slide away mid-pinch and going up retraces the way down exactly.
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,HALF=Math.tan(FOV*Math.PI/360);
  M.size=function(d=this.d){return this.h/(2*HALF*d)};                 // map units to pixels, before the view widens
  M.high=function(d=this.d){return 521/this.size(d)};                  // height as a small map window would count it
  M.frame=function(s=this.cities?.who){
    const W0=window.innerWidth,H0=window.innerHeight,all=W0<900,w=all?W0:this.w,tall=W0<H0,fov=tall?56:43;
    const k=Math.min(w/Math.max(6.3,Math.min(w/65,11)),H0*.85/6.2)/(s?.arrive?.wide||1);      // the gate and its towers fit at this scale
    return {fov,tall,end:k*Math.tan(fov*Math.PI/360)/HALF};
  };
  M.pose=function(d=this.d){
    const n=this.close||0,base=this.angleAt(d);
    if(!n||!this.cities)return {pitch:base,yaw:0,fov:FOV,look:0,low:0,u:0};
    const {fov,tall,end}=this.frame(),u=n*Math.max(0,Math.min(1,Math.log(this.size(d)/2.2)/Math.log(end/2.2))),up=this.above||0;
    return {u,pitch:(base+(.118-base)*Math.pow(u,1.08))*(1-up)+1.12*up,
      yaw:(.5*Math.sin(Math.PI*u)**2+(this.turn||0)*ease((u-.5)/.42))*(1-up),
      fov:FOV+(fov-FOV)*ease(u),look:(tall?1:1.5)*ease((u-.74)/.26)*(1-up),low:ease((u-.5)/.3)};
  };
  // How far back to stand so the gate and both its towers fit the screen.
  M.stand=function(s){return this.h/(2*HALF*this.frame(s).end)};
  M.lowest=function(n){return n>.6?this.stand()*.72:this.minD0||22};
  M.pixels=function(d=this.d){return this.h/(2*Math.tan(this.pose(d).fov*Math.PI/360)*d)};
  // Come down on the gate like a hawk: aim first, then drop.
  M.swoop=function(id,instant=false){
    const s=this.cities?.site(id);if(!s)return false;
    const x=s.p.x+s.arrive.x,z=s.p.y+s.arrive.z,d=this.stand(s);this.face=this.over=0;
    if(instant||this.reduce){this.turn=0;this.focus(x,z,d);return true;}
    this.fly(x,z,d,Math.min(4.3,1.3+.74*Math.abs(Math.log(this.d/d))),s);return true;
  };
  // The plan is the same city from straight above, not a separate drawing.
  M.overlook=function(id){
    const s=this.cities?.site(id);if(!s)return;const a=Math.min(1,this.w/this.h);
    this.face=0;this.over=1;this.fly(s.p.x+(s.id==='xiangyang'?2:0),s.p.y,s.size*(s.id==='luoyang'?1.06:1.3)/(Math.tan(20*Math.PI/180)*a),this.reduce?.01:1.5);
  };
  M.fly=function(x,z,d,time,city=null){
    const a={x:this.tx,z:this.tz,d:this.d,sx:this.sx,sy:this.sy,lift:this.lift,turn:this.turn,above:this.above},over=this.over||0,A=this.high(a.d),B=this.high(d),down=B<A;this.leaveWalk?.();
    const site=city||(this.close>.6&&!down?this.cities.who:null),hi=Math.max(A,B),lo=Math.min(A,B),far=site&&hi>95&&lo<60;
    const rise=Math.max(0,Math.hypot(x-a.x,z-a.z)*1.5-Math.max(a.d,d));
    // The line through the air, by share of the way. Coming down it holds the
    // whole city in view, then slides to the gate. Going up it runs backwards.
    const top=down?a:{x,z},foot=down?{x,z}:a,line=t=>{
      const q=a.d*Math.pow(d/a.d,t),k=1-t,back=k*k*(1+2*t);
      let X,Z;if(far){const h=Math.log(this.high(q)),p=ease((Math.log(hi)-h)/(Math.log(hi)-Math.log(Math.min(80,hi*.8)))),g=ease((Math.log(120)-h)/(Math.log(120)-Math.log(lo)));X=mix(mix(top.x,site.p.x+1,p),foot.x,g);Z=mix(mix(top.z,site.p.y,p),foot.z,g);}
      else{const part=Math.abs(d-a.d)<.5?t:(q-a.d)/(d-a.d);X=a.x+(x-a.x)*part;Z=a.z+(z-a.z)*part;}
      return {x:X,z:Z,d:q+rise*4*t*k,sx:a.sx*back,sy:a.sy*back,turn:mix(this.face,a.turn,back),above:mix(over,a.above,back)};
    };
    const plan=this.pace3(line,a.lift);if(!plan)return this.focus(x,z,d);
    time=time<.1?time:Math.max(1.1,Math.min(4.3,plan.length/.25+.5));let clock=0;
    this.goal={x,z,d,city:city||site,time,step:dt=>{clock+=Math.min(dt,.08);const u=Math.min(1,clock/time);return u===1?{...plan.at(1),x,z,d,sx:0,sy:0,done:true}:plan.at(u)}};
    this.draw();
  };
  // Look ahead along a flight and time it so the picture itself moves evenly:
  // a soft start, one steady pace, a long soft landing. Without this a move that
  // is even in metres still lurches on screen wherever the view tilts or turns.
  M.pace3=function(line,lift0=0){
    const T=this.T,N=150,cam=this.probe??=new T.PerspectiveCamera(),v=new T.Vector3(),keep={close:this.close,turn:this.turn,above:this.above},who=this.cities?.who,pts=[],poses=[];
    for(let i=0;i<=N;i++){
      const p=line(i/N);p.d=Math.max(20*.3,p.d);this.close=this.cities?this.cities.near(p.x,p.z):0;this.turn=p.turn;this.above=p.above;p.v=this.pose(p.d);const e=this.eyes(p.x,p.z,p.d,p.v);
      p.need=this.close>.3?Math.max(0,this.cities.roof(e.eye[0],e.eye[2])+.55-(e.eye[1]-TOP)):0;pts.push(p);
    }
    Object.assign(this,keep);if(this.cities)this.cities.who=who;
    // Rise over roofs well before they arrive.
    const wide=pts.map((_,i)=>{let m=0;for(let j=Math.max(0,i-9);j<=Math.min(N,i+9);j++)m=Math.max(m,pts[j].need);return m});
    pts.forEach((p,i)=>{let s=0,n=0;for(let j=-12;j<=12;j++){const k=13-Math.abs(j);s+=k*wide[Math.max(0,Math.min(N,i+j))];n+=k}p.lift=Math.max(s/n,0)+lift0*Math.max(0,1-i/20)**2;});
    const see=p=>{const e=this.eyes(p.x,p.z,p.d,p.v,p.lift);cam.fov=p.v.fov;cam.aspect=this.w/this.h;cam.near=.05;cam.far=9000;cam.setViewOffset(this.w,this.h,-p.sx,-p.sy,this.w,this.h);cam.position.set(...e.eye);cam.lookAt(...e.look);cam.updateMatrixWorld();cam.updateProjectionMatrix();return e};
    const sum=[0],spots=[];for(const i of [-.8,-.4,0,.4,.8])for(const j of [-.8,-.45,-.1,.25,.6])spots.push([i,j]);
    for(let i=0;i<N;i++){
      const e=see(pts[i]),world=spots.map(([x,y])=>{v.set(x,y,.5).unproject(cam).sub(cam.position).normalize();const down=v.y<-.001?(TOP-e.eye[1])/v.y:1e9,k=Math.min(down,pts[i].d*2.2);return [e.eye[0]+v.x*k,e.eye[1]+v.y*k,e.eye[2]+v.z*k]});
      see(pts[i+1]);let m=0;world.forEach((w,j)=>{v.set(...w).project(cam);const dx=(v.x-spots[j][0])*this.w/this.h/2,dy=(v.y-spots[j][1])/2;m+=dx*dx+dy*dy});sum.push(sum[i]+Math.sqrt(m/spots.length));
    }
    const length=sum[N];if(!(length>1e-4))return null;
    const speed=u=>ease(u/.24+.04)*(1-ease((u-.55)/.45)),K=120,run=[0];for(let i=1;i<=K;i++)run.push(run[i-1]+speed((i-.5)/K));
    const pick=(a,b,k)=>{const o={};for(const n of ['x','z','d','sx','sy','lift','turn','above'])o[n]=n==='d'?a.d*Math.pow(b.d/a.d,k):mix(a[n],b[n],k);return o};
    return {length,at:u=>{const q=u*K,i=Math.min(K-1,Math.floor(q)),s=mix(run[i],run[i+1],q-i)/run[K]*length;let a=0,b=N;while(b-a>1){const m=a+b>>1;if(sum[m]<=s)a=m;else b=m}return pick(pts[a],pts[b],Math.max(0,Math.min(1,(s-sum[a])/(sum[b]-sum[a]||1))))}};
  };
  // Where something in a built city falls on the screen.
  M.spot=function(s,[x,y,z]){const v=this.v3??=new this.T.Vector3();v.set(s.p.x+x,TOP+y,s.p.y+z).project(this.cam);return [(1+v.x)*this.w/2,(1-v.y)*this.h/2,v.z]};
  // Intersect the cursor's sight line with the city plane. This also
  // compensates for the pitch changing during a pinch or wheel gesture.
  M.offset=function(x,y,d){
    const {pitch,yaw}=this.pose(d),s=Math.sin(pitch),k=this.pixels(d);
    x-=this.sx||0;y-=this.sy||0;
    const v=(this.h/2-y)/k;
    // Near the horizon a finger would cover miles, so its reach is capped.
    const factor=1/(1-Math.min(this.cities?.5:1,v*Math.cos(pitch)/(d*s)));
    const a=(x-this.w/2)*factor/k,b=-v*factor/s;
    return yaw?[a*Math.cos(yaw)+b*Math.sin(yaw),b*Math.cos(yaw)-a*Math.sin(yaw)]:[a,b];
  };
  M.pan=function(dx,dy,cx=this.w/2,cy=this.h/2){
    this.goal=null;
    // Inside the city a finger looks around, or walks along the avenue.
    if(this.walkTo)return this.turnHead(-dx,-dy);
    const a=this.offset(cx-dx,cy-dy,this.d),b=this.offset(cx,cy,this.d);
    this.tx+=a[0]-b[0];this.tz+=a[1]-b[1];this.draw();
  };
  M.zoom=function(f,cx=this.w/2,cy=this.h/2,direct=false,dx=0,dy=0){
    // At the foot of the gate the way leads on through it.
    if(this.cities&&f!==1){
      const s=this.close>.6&&this.cities.who,at=s&&this.d<=this.minD*1.04&&Math.abs(this.face)<.05&&Math.hypot(this.tx-s.p.x-s.arrive.x,this.tz-s.p.y-s.arrive.z)<4;
      // Keep pressing in and you walk; pinch out and you are back above.
      if(this.walkTo||at&&f>1){this.press=(this.press||0)+Math.log(f);if(!this.walkTo&&this.press>.42)this.enterWalk();else if(this.walkTo&&this.press<-.42){const s=this.me.s;this.leaveWalk();this.swoop(s.id);}else if(this.walkTo)this.press=Math.min(0,this.press);return this.draw();}
      this.press=0;
    }
    const base=!direct&&this.goal?.quick?this.goal:null;this.over=0;
    const old=base?.d??this.d,d=Math.max(this.minD,Math.min(this.worldD,old/f));
    const a=this.offset(cx-dx,cy-dy,old),b=this.offset(cx,cy,d);
    let x=(base?.x??this.tx)+a[0]-b[0],z=(base?.z??this.tz)+a[1]-b[1];
    if(this.cities&&this.close>.5&&d<old){
      // The last stretch of a dive leans toward the nearest gate, and turns to face it.
      const s=this.cities.who,X=x-s.p.x,Z=z-s.p.y;
      const e=this.high(d);if(e>40){let best=7,to=null;for(const g of s.gates){const t=Math.atan2(Math.sin(g.turn),Math.cos(g.turn)),q=Math.hypot(g.x-X,g.z-Z);if(g.name!=='fancheng'&&Math.abs(t)<1.9&&q<best){best=q;to={...g,t}}}this.aim=to||{x:s.arrive.x,z:s.arrive.z,t:0};this.face=this.aim.t;}
      const g=this.aim||{x:s.arrive.x,z:s.arrive.z},pull=1-Math.pow(d/old,1.9*ease((52-e)/38));x+=(s.p.x+g.x-x)*pull;z+=(s.p.y+g.z-z)*pull;
    }
    if(direct)this.focus(x,z,d);else this.glide(x,z,d,true);
  };
  M.scale = function () { return Math.max(.72, Math.min(1.35, Math.pow(1.7 * this.h / this.d, .52))); };
  M.pick = function (sx, sy, overFeature=false) {                        // which province is under a tap: its label first, then the nearest piece on screen
    const T = this.T, v = new T.Vector3(); this.place();
    // Prefer the lettering, then the actual walls, then a small touch halo.
    const rects=this.rects||[];
    for(let i=rects.length-1;i>=0;i--){
      const q=rects[i];
      if(sx>=q.x&&sx<=q.x+q.w&&sy>=q.y&&sy<=q.y+q.h)return q.id;
    }
    let hit=null,best=overFeature?11:25;
    for(const p of this.scn.provinces){
      v.set(p.x,TOP,p.y).project(this.cam);
      if(v.z>1||v.z< -1)continue;
      const gap=Math.hypot((1+v.x)*this.w/2-sx,(1-v.y)*this.h/2-sy);
      if(gap<best){best=gap;hit=p.id}
    }
    return hit;
  };
  M.flash = function (ev, color, texts, done) {
    if (this.reduce) { if (done) done(); return; }
    const a = this.P(ev.from), b = this.P(ev.to);
    this.squadMat.color.set(color).lerp(new this.T.Color(0xffffff), 0.2); this.bflag.material.color.set(color);
    this.anim = { a: a, b: b, kind: ev.kind, color: color, t0: performance.now() / 1000, dur: Math.max(0.75, Math.min(1.3, Math.hypot(b.x - a.x, b.y - a.y) / 150)), n: Math.max(2, Math.min(6, ev.n)), texts: texts || {}, done: done, hit: false, dustT: 0 };
    this.draw();
  };
  M.finish = function () { const an = this.anim; if (!an) return; this.anim = null; this.squad.count = 0; this.banner.visible = false; if (an.done) an.done(); this.draw(); };
  // Follow a target without a jolt: speed builds up and dies away.
  M.ease=function(key,to,w,dt){let x=this[key]-to,v=this['v'+key]||0;const q=Math.exp(-w*dt),c=(v+w*x)*dt;this[key]=to+(x+c)*q;this['v'+key]=(v-w*c)*q;};
  M.tick = function (t, dt) {
    const T = this.T; this.now = t;
    if(this.goal){
      const point=this.goal.step(dt);
      this.tx=point.x;this.tz=point.z;this.d=point.d;
      if(point.lift!==undefined){this.lift=point.lift;for(const k of ['sx','sy','turn','above']){this[k]=point[k];this['v'+k]=0;}}
      if(point.done)this.goal=null;
    }
    this.dt=dt;const planned=this.goal?.city;
    if(!planned&&(this.sx||this.sy)){this.ease('sx',0,8,dt);this.ease('sy',0,8,dt);if(Math.hypot(this.sx,this.sy)<.4&&Math.hypot(this.vsx,this.vsy)<8)this.sx=this.sy=this.vsx=this.vsy=0;}
    if(this.me){
      this.stride(dt);this.ease('walk',this.walkTo,this.walkTo?3.4:3,dt);if(Math.abs(this.walk-this.walkTo)<.0015&&Math.abs(this.vwalk)<.01){this.walk=this.walkTo;this.vwalk=0;if(!this.walk)this.me=null;}
      if(this.walk===1){this.tx=this.me.s.p.x+this.me.x;this.tz=this.me.s.p.y+this.me.z;}
    }
    if(!planned&&!this.goal?.time)this.ease('turn',this.face,7,dt),this.ease('above',this.over||0,5.5,dt);if(Math.abs(this.above-(this.over||0))<.002&&Math.abs(this.vabove)<.02){this.above=this.over||0;this.vabove=0;}
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    this.sun.intensity = .45 + Math.sin(t * 2.1) * 0.006;                    // the lamp breathes
    const an = this.anim;
    if (an) {
      const u = Math.max(0, t - an.t0) / an.dur, stop = an.kind === 'lose' ? 0.72 : an.kind === 'win' ? 0.84 : 0.9, dx = an.b.x - an.a.x, dz = an.b.y - an.a.y, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
      let f = u <= 1 ? 0.14 + (stop - 0.14) * u : an.kind === 'lose' ? stop - (stop - 0.2) * Math.min(1, (u - 1.25) / 0.6) : stop; if (u > 1 && u < 1.25) f = stop;
      const o=new T.Object3D(),cx=an.a.x+dx*f,cz=an.a.y+dz*f;
      for(let i=0;i<an.n*3;i++){
        const row=Math.floor(i/3)*3.8, offset=(i%3-1)*3.5;
        const x=cx-row*ux-offset*uz,z=cz-row*uz+offset*ux;
        o.position.set(x,this.at(x,z)+.26+.34*Math.sin(t*18+i),z);
        o.rotation.z=.13*Math.sin(t*10+i);
        o.updateMatrix();this.squad.setMatrixAt(i,o.matrix);
      }
      this.squad.count=an.n*3;this.squad.instanceMatrix.needsUpdate=true;
      this.banner.visible=true;this.banner.position.set(cx,this.at(cx,cz),cz);this.bflag.rotation.y=Math.sin(t*8)*.35;
      if(t-an.dustT>.12&&u<2){
        an.dustT=t;
        this.puff(this.dust,cx+(Math.random()-.5)*8,this.at(cx,cz)+2,cz+(Math.random()-.5)*8,0,4,0,.5,12,0xe8d9b0);
      }
      if (u >= 1 && !an.hit) {
        an.hit = true;
        if (an.kind !== 'move') {
          this.shake = 0.26;
          for (let i = 0; i < 26; i++) { const an2 = Math.random() * 6.283, sp = 30 + Math.random() * 70; this.puff(this.spark, an.b.x, TOP + 14, an.b.y, Math.cos(an2) * sp, 40 + Math.random() * 80, Math.sin(an2) * sp, 0.55 + Math.random() * 0.4, 10 + Math.random() * 10, i % 3 ? 0xffc04a : an.kind === 'win' ? 0xffffff : 0xff5a3c); }
          this.shock.visible = true; this.shock.position.set(an.b.x, TOP + 1, an.b.y); this.shock.userData.t0 = t; this.shock.material.color.set(an.kind === 'win' ? 0xfff0c0 : 0xff6a50);
          if (an.texts.d) this.floats.push({ p: an.b, text: an.texts.d, t0: t, col: '#ff8a70' }); if (an.texts.a) this.floats.push({ p: an.a, text: an.texts.a, t0: t + 0.15, col: '#ffd0a0' });
          if (an.texts.mid) this.floats.push({ p: an.b, text: an.texts.mid, t0: t, col: an.kind === 'win' ? '#ffe9a8' : '#ff8a70', big: true });
        }
      }
      if (u >= (an.kind === 'lose' ? 1.9 : an.kind === 'win' ? 1.45 : 1.02)) this.finish();
    }
    if (this.shock.visible) { const q = (t - this.shock.userData.t0) / 0.6, s = 1 + q * 3.2; this.shock.scale.set(s, s, s); this.shock.material.opacity = Math.max(0, 0.9 * (1 - q)); if (q >= 1) this.shock.visible = false; }
    this.parts = this.parts.filter(s => { const d = s.userData; d.life -= dt; if (d.life <= 0) { s.visible = false; return false; } d.vy -= d.grav * dt; s.position.x += d.vx * dt; s.position.y += d.vy * dt; s.position.z += d.vz * dt; const q = d.life / d.max, sz = d.size * (d.grav > 0 ? q : 1.6 - q * 0.6); s.scale.set(sz, sz, 1); s.material.opacity = (d.grav > 0 ? 1 : 0.45) * q; return true; });
    this.floats = this.floats.filter(f => t - f.t0 < 1.5);
  };
  /* names and troop counts, drawn flat and sharp over the 3D picture */
  M.labels = function () {
    const c=this.lc,game=this.game;
    W.geoHits=[];c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.w,this.h);
    const fade=this.cities?1-ease(this.cities.low*1.5):1;
    if(!game||fade<.02){this.rects=[];return;}
    c.globalAlpha=fade;
    const px=this.pixels(),v=new this.T.Vector3();
    const proj=(x,y,z)=>{
      v.set(x,y,z).project(this.cam);
      return [(v.x+1)/2*this.w,(1-v.y)/2*this.h,v.z];
    };
    const point=(x,z)=>{
      const p=proj(x,TOP,z);
      const distance=this.d+(this.tz-z)*Math.cos(this.pitch);
      return [...p,px*this.d/Math.max(this.d*.75,distance)];
    };
    if(this.target&&this.sel&&!this.anim)W.routeStroke(c,game.P[this.sel],game.P[this.target],point);
    this.rects=W.paintCities(c,game,this.w,this.h,px,point,this.sel,this.target,this.reach,id=>this.own(id),!!this.anim);
    if(!this.floats.length)return;
    const k=this.scale(),disp='Georgia',body='sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    this.floats.forEach(f => {                         // losses rising off a battle
      const q = (this.now - f.t0) / 1.5; if (q < 0) return; const a = proj(f.p.x, TOP + 27, f.p.y); if (a[2] > 1) return;
      c.globalAlpha = Math.max(0, 1 - q * q); c.font = '900 ' + (f.big ? 30 : 17) * k + 'px ' + disp + ',' + body; const y = a[1] - (f.big ? 46 : 24) * k - q * 36 * k;
      c.lineWidth = 4.5 * k; c.strokeStyle = 'rgba(12,9,20,.95)'; c.strokeText(f.text, a[0], y); c.fillStyle = f.col; c.fillText(f.text, a[0], y); c.globalAlpha = 1;
    });
  };
  M.draw = function () { if (this.disposed || this.hold) return; this.need = true; if (!this.running) this.start(); };
  M.start = function () {
    if (this.running) return; this.running = true; let last = performance.now(), moving = false;
    const step = now => {
      if (!this.running) return; this.raf = requestAnimationFrame(step);
      const living = this.cities && !this.reduce && this.close > .4 && this.high() < 130;
      const busy = this.need || this.anim || Math.abs(this.turn - this.face) > .003 || this.sx || this.sy || this.above !== (this.over || 0) || this.walk !== this.walkTo || this.me?.moving || this.stick?.x || this.stick?.y || this.held?.size || this.parts.length || this.floats.length || this.goal || this.shake > 0 || this.shock.visible;
      if(!busy){
        // People, flags and boats keep a city alive at half speed while nobody touches it.
        if(living&&!this.finer){if(now-last<31)return;moving=false;}
        else{if(!this.finer)return this.stop();this.finer=false;this.resize(this.w,this.h);}
      }
      // Only unbroken movement is timed. Less detail takes effect at once, more waits until the map rests.
      const change = moving ? this.pace(now - last) : 0; moving = true;
      if (change < 0 && !this.goal?.city) this.resize(this.w, this.h); else if (change) this.finer = true;
      const dt = Math.max(0, Math.min(0.15, (now - last) / 1000 || 0.016)); last = now; this.need = false;
      this.tick(now / 1000, dt); this.place();
      this.r.render(this.scene, this.cam); this.labels();
      if(this.game)W.updateZoomKey?.();
    };
    this.raf = requestAnimationFrame(step);
  };
  M.stop = function () { this.running = false; cancelAnimationFrame(this.raf); };
  M.dispose = function () {
    if (this.disposed) return;
    this.stop(); this.disposed = true; this.cities?.dispose();
    document.removeEventListener('visibilitychange', this.onVisibility);
    const resources = new Set();
    this.scene.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      if (o.material) {
        resources.add(o.material);
        if (o.material.map) resources.add(o.material.map);
      }
      if (o.isInstancedMesh) resources.add(o);
    });
    resources.forEach(obj => obj.dispose());
    this.sun.shadow.dispose(); this.r.dispose();
  };
  W.Map3D = Map3D;
})();
