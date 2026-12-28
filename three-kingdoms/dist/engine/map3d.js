/* Aerial relief table. Project the labels and picking regions over a
   shared terrain mesh. Keep the atlas available on devices without WebGL. */
(function () {
  'use strict';
  const W = window.WARFARE, PITCH = 0.98, FOV = 36, TOP = 3.4;   // TOP: height of the map's surface above the table
  function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v;
  }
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
  function clipHalf(poly, a, b) {                      // keep the part of a polygon nearer to a than to b
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, nx = b.x - a.x, ny = b.y - a.y, side = p => (p[0] - mx) * nx + (p[1] - my) * ny, out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q);
      if (sp <= 0) out.push(p);
      if ((sp < 0 && sq > 0) || (sp > 0 && sq < 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    return out;
  }
  // Displace samples by position rather than by province so neighbouring regions
  // trace the same irregular border, even when walking in opposite directions.
  function trace(points, closed, strength) {
    const path = new Path2D();
    const count = points.length - (closed ? 0 : 1);
    path.moveTo(points[0][0], points[0][1]);
    for (let i = 0; i < count; i++) {
      const a = points[i], b = points[(i + 1) % points.length];
      const len = Math.hypot(b[0]-a[0], b[1]-a[1]);
      const n = Math.max(1, Math.round(len / 3));
      for (let j = 1; j <= n; j++) {
        const u = j / n, x = a[0] + (b[0]-a[0])*u, y = a[1] + (b[1]-a[1])*u;
        const w = Math.min(strength, len * .14) * Math.sin(Math.PI*u);
        const bend = k => (noise(x/22+k, y/22) - .5) + .45 * (noise(x/5, y/5+k) - .5);
        path.lineTo(x+w*bend(19), y+w*bend(37));
      }
    }
    if (closed) path.closePath();
    return path;
  }
  function Map3D(canvas, labels, scn) {
    const T = window.THREE; this.ok = false; if (!T) return;
    this.small = Math.min(window.innerWidth, window.innerHeight) < 520 || navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
    try { this.r = new T.WebGLRenderer({ canvas: canvas, antialias: !this.small }); } catch (e) { return; }
    this.T = T; this.scn = scn; this.cv = canvas; this.lb = labels; this.lc = labels.getContext('2d'); this.ok = true;
    const gl = this.r.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    this.software=info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    if(this.software)this.small=true;
    this.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.r.shadowMap.enabled = !this.small; this.r.shadowMap.type = T.PCFSoftShadowMap; this.r.shadowMap.autoUpdate = false;
    const sc = this.scene = new T.Scene(), m = scn.map; sc.background = new T.Color(0x90acac);
    this.cam = new T.PerspectiveCamera(FOV, 1, 10, 9000);
    sc.add(new T.HemisphereLight(0xf2faff, 0x9faed0, .74));
    const sun = this.sun = new T.DirectionalLight(0xfffaf1, .45); sun.position.set(m.w / 2 - 580, 660, m.h / 2 - 300); sun.target.position.set(m.w / 2, 0, m.h / 2); sc.add(sun.target);
    sun.castShadow = !this.small; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0008;
    const s = sun.shadow.camera; s.left = -640; s.right = 640; s.top = 640; s.bottom = -640; s.near = 100; s.far = 2200; sc.add(sun);
    this.tx = m.w / 2; this.tz = m.h / 2; this.d = 700; this.maxD = 2000; this.w = 1; this.h = 1; this.dpr = 1;
    this.table(); this.chart(); this.towns(); this.glow(); this.army(); this.fx();
    this.key = ''; this.anim = null; this.game = null; this.ownOv = null; this.goal = null; this.floats = []; this.parts = []; this.shake = 0; this.now = 0; this.reach = [];
    if (document.fonts) document.fonts.ready.then(() => { if (this.game && !this.disposed) this.draw(); });
    this.onVisibility = () => { if (document.hidden) this.stop(); else if (this.game && this.cv.offsetWidth) this.draw(); };
    document.addEventListener('visibilitychange', this.onVisibility);
  }
  const M = Map3D.prototype;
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
  M.table = function () {
    // Continue the campaign relief past the frontier. With a high camera the
    // same map includes the neighboring coastlines. Only the playable area
    // pays for a dense height mesh and a high-resolution dynamic texture.
    const T=this.T, area=document.createElement('canvas'),g=area.getContext('2d');
    const w=3200,h=2240,k=Math.min(1,this.r.capabilities.maxTextureSize/w,this.small?.625:.875);
    area.width=Math.round(w*k);area.height=Math.round(h*k);
    g.scale(k,k);g.translate(1120,690);
    g.fillStyle=g.createPattern(W.ocean(),'repeat');g.fillRect(-1120,-690,w,h);
    W.outlands(g,.6);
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
  M.chart = function () {
    const T = this.T, m = this.scn.map, big = Math.min(this.r.capabilities.maxTextureSize, this.small || !this.r.capabilities.isWebGL2 ? 2048 : 3072);
    this.S = big / m.w; const mk = () => { const c = document.createElement('canvas'); c.width = big; c.height = Math.round(m.h * this.S); return c; };
    this.pic = mk(); this.paper = mk(); this.ink = mk();
    this.tex = new T.CanvasTexture(this.pic); this.tex.anisotropy = Math.min(this.software ? 1 : this.small ? 2 : 4, this.r.capabilities.getMaxAnisotropy());
    const ps = this.scn.provinces, box = [[-40, -40], [m.w + 40, -40], [m.w + 40, m.h + 40], [-40, m.h + 40]];
    this.cells = ps.map(p => { let poly = box; ps.forEach(q => { if (q !== p && poly.length) poly = clipHalf(poly, p, q); }); return poly; });   // each province's own ground: nearer to it than to any other
    const land = (this.scn.decor || {}).land;
    this.coast = trace(land || box, true, land ? 18 : 0);
    this.districts = this.cells.map(poly => trace(poly, true, 13));
    this.drawPaper(); this.drawInk(); this.relief();
    for(const art of [W.landmarks,W.biomes])if(art&&!art.complete)art.addEventListener('load',()=>{
      if(this.disposed)return;this.drawPaper();this.drawInk();if(this.game)this.paint(this.game);this.draw();
    },{once:true});
  };
  M.drawPaper = function () {                           // base terrain and coast
    const g = this.paper.getContext('2d'), S = this.S, w = this.paper.width, h = this.paper.height;
    g.fillStyle=g.createPattern(W.ocean(),'repeat');g.fillRect(0,0,w,h);
    g.save();
    g.scale(S,S);
    const width = w / S, height = h / S;
    W.outlands(g,1);
    g.lineJoin = 'round';
    g.strokeStyle='#c6efeb42';g.lineWidth=12;g.stroke(this.coast);
    g.clip(this.coast);W.drawRelief(g);
    g.restore();
  };
  M.drawInk = function () {                             // everything drawn in ink that never changes: coast, rivers, roads, mountains, woods, town marks
    const g = this.ink.getContext('2d'), S = this.S, scn = this.scn, D = scn.decor || {}, ps = scn.provinces;
    g.lineCap = g.lineJoin = 'round';

    g.clearRect(0,0,this.ink.width,this.ink.height);
    g.save(); g.scale(S,S);
    W.paintLand(g,scn,this.coast,false);
    W.riverLines(scn).forEach(r => {
      const bed = trace(r, false, .16);
      g.strokeStyle = '#dbeedeaa'; g.lineWidth = 7; g.stroke(bed);
      g.strokeStyle = '#44686c'; g.lineWidth = 5.5; g.stroke(bed);
      g.strokeStyle = '#8bb9bc'; g.lineWidth = 4.1; g.stroke(bed);
    });
    g.clip(this.coast); g.setTransform(1,0,0,1,0,0);
    g.scale(S,S);
    for(const [a,b] of scn.links)W.road(g,this.P(a),this.P(b));
    g.restore();
    g.save();g.scale(S,S);W.crossings(g,scn);
    g.lineWidth=2.5;g.strokeStyle='#235467aa';g.stroke(this.coast);
    g.lineWidth=1.05;g.strokeStyle='#caefea';g.stroke(this.coast);
    W.sprite(g,7,955,461,53);g.restore();
    // The soft, narrow shade straddles the gate on the terrain.
    for(const p of ps){
      g.save();g.translate(p.x*S,(p.y+8)*S);g.scale(21*S,8*S);
      const shade=g.createRadialGradient(0,0,.3,0,0,1);
      shade.addColorStop(0,'#2b2015a3');shade.addColorStop(1,'#2b201500');
      g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
    }
  };
  // The chart sits on one continuous elevation mesh. Rivers, coastline and
  // the footprint of each town stay level so walls and routes meet the ground.
  M.relief = function () {
    const T=this.T, {w,h}=this.scn.map, ps=this.scn.provinces, coast=this.scn.decor?.land;
    const step=this.software?9:this.small?4.1:2.95;
    const geo=this.ground=new T.PlaneGeometry(w,h,Math.ceil(w/step),Math.ceil(h/step));
    const pos=geo.attributes.position, colours=[];
    const rivers=W.riverLines(this.scn);
    const ramp=d=>Math.max(0,Math.min(1,d));

    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)+w/2,z=h/2-pos.getY(i);
      let high=0;
      if(!coast||inside([x,z],coast)){
        let d2=Infinity;
        for(const p of ps)d2=Math.min(d2,(p.x-x)**2+(p.y-z)**2);
        let m=ramp((Math.sqrt(d2)-30)/19);
        m=m*m*(3-2*m);
        for(const r of rivers)for(let j=1;j<r.length && m>0;j++){
          const a=r[j-1],b=r[j];
          if(x+22<Math.min(a[0],b[0])||x-22>Math.max(a[0],b[0])||
             z+22<Math.min(a[1],b[1])||z-22>Math.max(a[1],b[1]))continue;
          m=Math.min(m,ramp((segDist(x,z,a,b)-6)/16));
        }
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
    geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:this.tex,vertexColors:true}));
    mesh.rotation.x=-Math.PI/2;mesh.position.set(w/2,TOP,h/2);mesh.receiveShadow=true;
    this.scene.add(mesh);
  };
  M.paint = function (game) {                           // campaign ownership and routes
    const g = this.pic.getContext('2d'), S = this.S, ps = this.scn.provinces, own = ps.map(p => this.own(p.id));
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.paper, 0, 0);
    g.save(); g.scale(S, S); g.clip(this.coast); g.lineJoin = 'round';
    // Keep the central terrain visible and strengthen frontier colours.
    ps.forEach((p, i) => {
      const f = game.F[own[i]], district = this.districts[i];
      if (f.neutral) return;
      const dye = g.createRadialGradient(p.x, p.y, 12, p.x, p.y, 125);
      const wash=({wei:'#5c7fa7',shu:'#4aa996',wu:'#d97448'})[f.id]||f.color;
      dye.addColorStop(0,wash+'45');dye.addColorStop(.73,wash+'64');dye.addColorStop(1,wash+'7c');
      g.fillStyle = dye; g.fill(district);
    });
    const eq = (a, b) => Math.abs(a[0]-b[0]) + Math.abs(a[1]-b[1]) < .01;
    for (let i = 0; i < ps.length; i++) {
      const A = this.cells[i];
      for (let j = i+1; j < ps.length; j++) {
        const B = this.cells[j];
        for (let a = 0; a < A.length; a++) {
          const p = A[a], q = A[(a+1)%A.length];
          if (!B.some((v,b) => eq(q,v) && eq(p,B[(b+1)%B.length]))) continue;
          const edge = trace([p,q], false, 13);
          if (own[i] !== own[j]) {
            g.setLineDash([]);g.strokeStyle='#75472424';g.lineWidth=6;g.stroke(edge);
            g.strokeStyle='#583f2fa6';g.lineWidth=1.55;g.stroke(edge);
            g.strokeStyle='#fff6d890';g.lineWidth=.6;g.stroke(edge);
          } else {
            g.setLineDash([]); g.strokeStyle = 'rgba(39,54,64,.08)'; g.lineWidth = .76; g.stroke(edge);
          }
        }
      }
    }
    g.restore();
    g.drawImage(this.ink,0,0);
    W.paperGrain(g,.082);
    if(this.sel&&this.target){
      g.save();g.scale(S,S);W.road(g,this.P(this.sel),this.P(this.target),true);g.restore();
    }
    this.tex.needsUpdate=true;
  };

  // Merge the walls, roof ridges, windows and gatehouses of a town into
  // one static geometry, shared across the campaign. Capitals gain a keep.
  function citadel(T,capital){
    const verts=[], colors=[], normal=[];
    const v=new T.Vector3(), col=new T.Color();
    const brick=0x89745c, tile=0x30363a, timber=0x592b1e, paper=0xe8c695;
    function add(g,c,x,y,z,angle=0){
      g.rotateY(angle);g.translate(x,y,z);col.set(c);
      const pos=g.attributes.position,n=g.attributes.normal;
      const count=g.index?g.index.count:pos.count;
      for(let i=0;i<count;i++){
        const j=g.index?g.index.getX(i):i;
        v.fromBufferAttribute(pos,j);verts.push(v.x,v.y,v.z);
        const shade=Math.min(1,.64+v.y*.083);
        colors.push(col.r*shade,col.g*shade,col.b*shade);
        v.fromBufferAttribute(n,j);normal.push(v.x,v.y,v.z);
      }
      g.dispose();
    }
    const box=(c,x,y,z,w,h,d,angle)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,angle);
    function roof(x,y,z,w,d,h,c){
      // Hipped tile roof, raised corners, shadow under the eaves and a ridge beam.
      const faces=[],rim=[];
      for(let j=0;j<=3;j++){
        const k=j/3,a=w*(1-k)*.5+(w-d)*.42*k,b=.5*d*(1-k);
        const s=y+h*k*k;
        rim.push([[-a,s,b],[a,s,b],[a,s,-b],[-a,s,-b]].map(([X,Y,Z])=>
          [x+X,Y+h*.25*(1-k),z+Z]));
      }
      for(let j=0;j<3;j++)for(let k=0;k<4;k++){
        const a=rim[j],b=rim[j+1],l=(k+1)%4;
        faces.push(...a[k],...a[l],...b[k],...b[k],...a[l],...b[l]);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(faces,3));g.computeVertexNormals();
      add(g,c,0,0,0);
      box(0x211b17,x,y+h*.18,z,w,.39,d);
      box(0xa99670,x,y+h+.12,z,(w-d)*.93+1,.34,.47);
    }
    function hall(x,y,z,w,d,h,c,details){
      box(timber,x,y+.5*h,z,w,h,d);
      box(paper,x,y+.52*h,z,w+.14,.49*h,d+.14);
      if(details){
        for(let j=-3;j<=3;j++)box(timber,x+j*w/6,y+.52*h,z,.42,.9*h,d+.3);
        box(0x281c16,x,y+.4*h,z+d/2,w*.2,h*.8,.51);
        box(0xc39b5c,x,y+.1,z,w+.9,.35,d+.8);
      }
      roof(x,y+h,z,w*1.31,d*1.38,d*.45,c);
    }
    box(0x82674c,0,.42,0,32,1.2,27);
    for(const a of [-1,1]){
      box(brick,15*a,2.35,0,2,4.7,27);
      box(brick,0,2.35,12.6*a,30,4.7,1.88);
      box(0x574738,15*a,4.73,0,2.25,.46,27);
      box(0x574738,0,4.73,12.6*a,30,.46,2.15);
      for(let j=-6;j<=6;j++){
        box(brick,15.6*a,5.25,j*1.93,.8,1.1,1.2);
        box(brick,j*2.3,5.25,13.15*a,1.24,1.1,.8);
      }
      for(const b of [-1,1]){
        box(0x8a7257,a*14.8,2.7,12*b,4.4,5.4,4.6);
        hall(a*14.8,5.4,12*b,4.8,3.9,2.3,tile,false);
      }
      for(let j=-1;j<=1;j++)hall(a*10,1,j*6,5.4,3.8,3.3,tile,false);
    }
    box(0x362418,0,2.4,13.66,4.6,4.8,.39);
    hall(0,5,12.1,7.8,4.4,2.65,tile,true);
    box(0xc0a982,0,1.66,-1,14,2.3,12);
    let y=2.82;
    for(let i=0;i<(capital?3:2);i++){
      hall(0,y,-1,13-2*i,9-1.6*i,4.4,capital?0xb17c38:tile,true);y+=6.68;
    }
    const geo=new T.BufferGeometry();
    for(const [attr,data] of [['position',verts],['normal',normal],['color',colors]])
      geo.setAttribute(attr,new T.Float32BufferAttribute(data,3));
    return geo;
  }
  M.towns = function () {
    const T=this.T;this.town={};
    this.forts=[citadel(T,false),citadel(T,true)];
    const walls=new T.MeshLambertMaterial({vertexColors:true});
    const circle=new T.TorusGeometry(21,.47,6,64);
    this.scn.provinces.forEach(p=>{
      const g=new T.Group();g.position.set(p.x,TOP,p.y);
      const buildings=new T.Mesh(this.forts[0],walls);buildings.castShadow=true;buildings.receiveShadow=true;
      buildings.rotation.y=(hash(p.x,p.y)-.5)*.46;
      const ring=new T.Mesh(circle,new T.MeshBasicMaterial({color:0xeaca8e,transparent:true}));
      ring.rotation.x=Math.PI/2;ring.position.y=.65;
      g.add(buildings,ring);this.scene.add(g);
      this.town[p.id]={g,buildings,ring,tiers:0,top:29,k:1};
      const illustrate=()=>{
        if(this.disposed||!buildings.visible)return;
        const tile=W.cityTile(p.id);if(!tile)return;
        const tex=new T.CanvasTexture(tile);
        const city=new T.Sprite(new T.SpriteMaterial({map:tex,alphaTest:.22,depthWrite:false,depthTest:true}));
        city.center.set(.5,0);city.position.set(0,0,9);city.renderOrder=2;
        city.scale.setScalar(p.terrain==='mountain'?48:45);
        g.add(city);this.town[p.id].icon=city;buildings.visible=false;
        this.draw();
      };
      illustrate();
      if(buildings.visible)for(const img of W.citySheets)if(!img.complete)img.addEventListener('load',illustrate,{once:true});
    });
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
    const T = this.T, s = game.s, me = s.player; this.game = game;
    const own = game.ids.map(id => this.own(id)).join(',');
    this.sel = sel; this.reach = reach; this.target = target;
    const paintKey=own+'|'+(target?sel+'-'+target:'');
    if(paintKey!==this.key){this.key=paintKey;this.paint(game);}
    this.scn.provinces.forEach(p => {
      const t = this.town[p.id], cap = s.fac[this.own(p.id)].capital === p.id, tiers = cap ? 3 : 2;
      if(t.tiers!==tiers){
        t.tiers=tiers;t.buildings.geometry=this.forts[cap?1:0];
        t.k=W.cityScale(p,cap);t.top=46*t.k;t.g.scale.setScalar(t.k);
        this.r.shadowMap.needsUpdate=true;
      }
      const isSel = p.id === sel, r = target ? p.id === target : reach.indexOf(p.id) >= 0;
      t.ring.visible = isSel || p.id===target || (!sel&&r); if (t.ring.visible) t.ring.material.color.set(isSel ? 0xf5c451 : this.own(p.id) !== me ? 0xffbb62 : 0xffffff);
    });
    const sp = sel && this.P(sel); this.halo.visible = !!sp&&!target; if (sp) this.halo.position.set(sp.x, TOP + 0.4, sp.y);
    this.draw();
  };

  /* ---- camera ---- */
  M.resize = function (w, h, dpr) {
    this.w = w; this.h = h; this.dpr = Math.min(dpr, this.small ? 1.5 : 2); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.lb.width = Math.round(w * this.dpr); this.lb.height = Math.round(h * this.dpr);
    const t = Math.tan(FOV * Math.PI / 360);
    this.maxD = Math.min(3800, Math.max(this.scn.map.w / (2 * t * this.cam.aspect) * 1.155, this.scn.map.h * Math.sin(PITCH) / (2 * t) * 1.2));
    this.worldD=Math.max(this.maxD,Math.min(7800,Math.max(1900/(2*t*this.cam.aspect),1130/(2*t))));
    this.minD=Math.max(22,h/(2*t*27));
    this.d = Math.max(this.minD,Math.min(this.d, this.worldD)); this.r.shadowMap.needsUpdate = true; this.draw();
  };
  M.place = function () {
    this.d=Math.max(this.minD||22,Math.min(this.worldD||3800,this.d));
    this.tx=Math.max(-705,Math.min(1420,this.tx));this.tz=Math.max(-168,Math.min(992,this.tz));
    this.pitch=this.angleAt(this.d);
    // Ease from 68 degrees up to a plan view. Keep the straits open at close zoom.
    const sh = this.shake > 0 ? Math.sin(this.now * 70) * this.shake * 9 : 0;
    this.cam.position.set(this.tx + sh, TOP + this.d * Math.sin(this.pitch), this.tz + this.d * Math.cos(this.pitch)); this.cam.lookAt(this.tx + sh, TOP, this.tz); this.cam.updateMatrixWorld();
  };
  M.focus = function (x, y, d) { this.goal = null; this.tx = x; this.tz = y; if (d) this.d = d; this.draw(); };
  M.glide = function (x, y, d=this.d,quick=false) {
    d=Math.max(this.minD,Math.min(this.worldD,d));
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
    if(instant)this.focus(m.w/2,m.h/2+32,this.maxD);
    else this.glide(m.w/2,m.h/2+32,this.maxD);
  };
  M.angleAt=function(d){
    const t=Math.min(1,Math.max(0,(d-490)/1200));
    return 1.187+.382*t*t*(3-2*t);
  };
  M.pixels=function(d=this.d){return this.h/(2*Math.tan(FOV*Math.PI/360)*d)};
  // Intersect the cursor's sight line with the city plane. This also
  // compensates for the pitch changing during a pinch or wheel gesture.
  M.offset=function(x,y,d){
    const pitch=this.angleAt(d),s=Math.sin(pitch),k=this.pixels(d);
    const v=(this.h/2-y)/k;
    const factor=1/(1-v*Math.cos(pitch)/(d*s));
    return [(x-this.w/2)*factor/k,-v*factor/s];
  };
  M.pan=function(dx,dy,cx=this.w/2,cy=this.h/2){
    this.goal=null;
    const a=this.offset(cx-dx,cy-dy,this.d),b=this.offset(cx,cy,this.d);
    this.tx+=a[0]-b[0];this.tz+=a[1]-b[1];this.draw();
  };
  M.zoom=function(f,cx=this.w/2,cy=this.h/2,direct=false,dx=0,dy=0){
    const base=!direct&&this.goal?.quick?this.goal:null;
    const old=base?.d??this.d,d=Math.max(this.minD,Math.min(this.worldD,old/f));
    const a=this.offset(cx-dx,cy-dy,old),b=this.offset(cx,cy,d);
    const x=(base?.x??this.tx)+a[0]-b[0],z=(base?.z??this.tz)+a[1]-b[1];
    if(direct)this.focus(x,z,d);else this.glide(x,z,d,true);
  };
  M.scale = function () { return Math.max(.72, Math.min(1.35, Math.pow(1.7 * this.h / this.d, .52))); };
  M.pick = function (sx, sy, overFeature=false) {                        // which province is under a tap: its label first, then the nearest piece on screen
    const T = this.T, v = new T.Vector3(); this.place();
    const k = this.scale(), reach = overFeature?12:Math.max(30, 26 * k);
    let hit = null, best = 1e9;
    (this.rects || []).forEach(q => { if (sx > q.x && sx < q.x + q.w && sy > q.y && sy < q.y + q.h) hit = q.id; });
    if (hit) return hit;
    this.scn.provinces.forEach(p => {
      const t = this.town[p.id];
      if(this.pixels()*t.k>4.1)return;
      v.set(p.x, TOP, p.y).project(this.cam); if (v.z > 1) return; const ax = (v.x + 1) / 2 * this.w, ay = (1 - v.y) / 2 * this.h;
      v.set(p.x, TOP + t.top, p.y).project(this.cam); const bx = (v.x + 1) / 2 * this.w, by = (1 - v.y) / 2 * this.h - 22 * k;
      const dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((sx - ax) * dx + (sy - ay) * dy) / (dx * dx + dy * dy || 1)));
      const q = Math.hypot((sx - ax - u * dx) * 0.8, sy - ay - u * dy);
      if (q < best) { best = q; hit = p.id; }
    });
    return best < reach ? hit : null;
  };
  /* an army on the march: a column advances under its standard; a battle ends in sparks. ev.kind is move, win or lose */
  M.flash = function (ev, color, texts, done) {
    if (this.reduce) { if (done) done(); return; }
    const a = this.P(ev.from), b = this.P(ev.to);
    this.squadMat.color.set(color).lerp(new this.T.Color(0xffffff), 0.2); this.bflag.material.color.set(color);
    this.anim = { a: a, b: b, kind: ev.kind, color: color, t0: performance.now() / 1000, dur: Math.max(0.75, Math.min(1.3, Math.hypot(b.x - a.x, b.y - a.y) / 150)), n: Math.max(2, Math.min(6, ev.n)), texts: texts || {}, done: done, hit: false, dustT: 0 };
    this.draw();
  };
  M.finish = function () { const an = this.anim; if (!an) return; this.anim = null; this.squad.count = 0; this.banner.visible = false; if (an.done) an.done(); this.draw(); };
  M.tick = function (t, dt) {
    const T = this.T; this.now = t;
    if(this.goal){
      const point=this.goal.step(dt);
      this.tx=point.x;this.tz=point.z;this.d=point.d;
      if(point.done)this.goal=null;
    }
    const px=this.pixels();
    for(const tw of Object.values(this.town)){
      const mix=W.cityBlend(px*tw.k);
      tw.g.visible=mix<1;
      if(tw.icon) {
        tw.icon.material.opacity=1-mix;
        tw.icon.scale.setScalar((1-.23*mix)*44);
        tw.icon.position.z=9+8*mix;
      }
      tw.ring.material.opacity=1-mix;
    }
    if(this.town[this.sel])this.halo.visible=!this.target&&px*this.town[this.sel].k<3.8;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    this.sun.intensity = .45 + Math.sin(t * 2.1) * 0.006;                    // the lamp breathes
    for (const id in this.town) { const tw = this.town[id];
      if (tw.ring.visible) { const s = (id === this.target ? 1.2 : 1) * (1 + Math.sin(t * 4.5) * 0.05); tw.ring.scale.set(s, s, s); } }
    if (this.halo.visible) this.halo.material.opacity = .24 + Math.sin(t * 3) * .06;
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
    const c = this.lc, game = this.game, T = this.T; W.geoHits=[]; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h); if (!game || this.anim) {this.rects=[];return;}
    const s = game.s, me = s.player, k = this.scale(), v = new T.Vector3(), css = getComputedStyle(document.documentElement);
    const disp = css.getPropertyValue('--display') || 'Georgia,serif', body = css.getPropertyValue('--body') || 'sans-serif';
    const proj = (x, y, z) => { v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z]; };
    const close=new Set(),townHits=[],reservations=[];
    if(this.pixels()>2.1){
      for(const p of this.scn.provinces){
        const id=p.id,tw=this.town[id],k=this.pixels()*tw.k;
        if(!W.cityBlend(k))continue;
        const [x,y,z]=proj(p.x,TOP,p.y);
        if(z>1||z< -1)continue;
        if(W.cityStudy(c,game,p,game.F[this.own(id)],x,y,k,townHits,reservations,this.w,this.h,id===this.sel,tw.tiers===3)){
          close.add(id);
        }
      }
    }
    const list = this.scn.provinces.filter(p=>!close.has(p.id)).map(p => { const t = this.town[p.id], a = proj(p.x, TOP + t.top, p.y), b = proj(p.x, TOP, p.y + 24 * t.k); return { p: p, x: a[0], y: a[1], z: a[2], by: b[1] }; })
      .filter(o => o.z < 1 && o.x > -60 && o.x < this.w + 60 && o.y > -40 && o.y < this.h + 60).sort((a, b) => b.z - a.z);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; this.rects = townHits;
    const density=this.h/this.d*1.62, wide=density<.73;
    const blocks=reservations,overlap=(a,b)=>a.x<b.x+b.w+3&&a.x+a.w+3>b.x&&a.y<b.y+b.h+3&&a.y+a.h+3>b.y;
    const edge=r=>r.x<4||r.x+r.w>this.w-4||r.y<43||r.y+r.h>this.h-5||
       (r.y+r.h>this.h-43&&r.x+r.w>this.w-248)||(r.x<52&&r.y+r.h>this.h-160)||(this.sel&&!this.target&&r.x+r.w>this.w-98&&r.y<103);
    const keys=list.map(o=>{
      const id=o.p.id,f=this.own(id),cap=s.fac[f].capital===id,chosen=id===this.sel||id===this.target,near=this.reach.includes(id);
      const [x,y]=proj(o.p.x,TOP,o.p.y),rad=Math.max(5,Math.min(30,13*density));
      const top=Math.min(o.y,y-35*density*this.town[id].k);
      blocks.push({x:x-rad,y:top,w:rad*2,h:Math.max(9,y-top+rad*.45)});
      const pin=wide?Math.max(3.45,Math.min(5.3,density*16)):5.65;
      const bx=wide?x:x+rad*1.12,by=wide?y:y+Math.min(7,density*5);
      const size=pin+(cap?.6:0)+(chosen?1:0);
      W.factionPin(c,bx,by,size,game.F[f],cap||chosen);
      blocks.push({x:bx-size-1,y:by-size-1,w:size*2+2,h:size*2+2});
      return {...o,id,f,cap,chosen,near,anchor:{id,x:bx,y:by,r:size+1},score:chosen?12:near?7:cap?4:f===me?2:1};
    }).sort((a,b)=>b.score-a.score);
    if(W.hideMapLabels)return;
    if(!this.ownOv&&!document.getElementById('lesson'))blocks.push(...W.armyPins(c,game,keys.map(q=>q.anchor),this.rects,wide));
    let ambient=this.target||document.getElementById('lesson')||density<.46?0:density<.76?4:density<1?9:20;
    for(const o of keys){
      const {id,f,cap,chosen,near}=o, mine=f===me, {primary,note}=W.mapName(o.p,chosen&&density>.95);
      if(!chosen&&(!ambient||o.x<0||o.x>this.w||o.by<45||o.y>this.h))continue;
      const font=chosen?Math.max(14,Math.min(16,15*k)):13;
      const digits=game.badge?game.badge(id):W.mapArmy(s.prov[id].troops);
      c.font='700 '+font+'px '+body;
      const count=(this.ownOv||document.getElementById('lesson'))&&chosen?Math.ceil(c.measureText(digits).width)+14:0;
      const extra=note&&chosen;
      const full=count+Math.ceil(Math.max(c.measureText(primary).width,extra?c.measureText(note).width*.79:0))+13;
      const h=font+11+(extra?15:0);
      let r;
      {
        const w=full;
        const options=[[o.x,o.by+h/2+2],[o.x,o.y-h/2-3]];
        if(chosen||near)for(const dir of [-1,1])options.push([o.x+dir*(w/2+23*density),(o.y+o.by)/2]);
        if(chosen)for(let j=1;j<4;j++)for(const dx of [-1,1]){
          options.push([o.x+dx*j*10,o.by+h/2+4],[o.x+dx*j*10,o.y-h/2-5]);
        }
        r=options.map(([x,y])=>({id,x:Math.round(x-w/2),y:Math.round(y-h/2),w,h})).find(q=>!edge(q)&&!blocks.some(v=>overlap(q,v)));
        if(!r&&chosen){
          r=options.map(([x,y])=>({id,x:Math.round(x-w/2),y:Math.round(y-h/2),w,h})).find(q=>!edge(q)&&!this.rects.some(v=>overlap(q,v)));
        }
      }
      if(!r)continue;
      this.rects.push(r);blocks.push(r);
      if(!chosen)ambient--;
      const {x,y,w}=r;
      c.save();c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,5);else c.rect(x,y,w,h);
      c.fillStyle=chosen?'#ffdfa1':'#fff3d6f2';c.shadowColor='#12100f94';c.shadowBlur=4;c.shadowOffsetY=2;c.fill();c.shadowColor='transparent';
      if(chosen){c.lineWidth=1.4;c.strokeStyle='#fff2c6';c.stroke();}
      if(count){c.save();c.clip();c.fillStyle=game.F[f].color;c.fillRect(x+w-count,y,count,h);
      c.restore();
      c.fillStyle=f==='wei'?'#fff':'#07141c';c.fillText(digits,x+w-count/2,y+h/2+.7);}
      if(w>count){c.fillStyle=chosen?'#181511':'#362c21';c.fillText(primary,x+(w-count)/2,y+h/2+(extra?-6:.6));
        if(extra){c.font='500 '+Math.max(12,font*.8)+'px '+body;c.fillText(note,x+(w-count)/2,y+h-9,w-count-6);}}
      if(chosen&&mine&&game.maxSend(id)>0&&!s.over&&!this.ownOv&&!wide&&document.getElementById('lesson')){
        c.beginPath();c.arc(x+w,y,4.2,0,7);c.fillStyle='#ffcd48';c.fill();c.lineWidth=1.4;c.strokeStyle='#180e03';c.stroke();
      }
      c.restore();
    }
    W.chartNames(c,density,this.w,this.h,(x,z)=>proj(x,this.at(x,z),z),blocks);
    this.floats.forEach(f => {                         // losses rising off a battle
      const q = (this.now - f.t0) / 1.5; if (q < 0) return; const t = this.town[f.p.id], a = proj(f.p.x, TOP + t.top + 14, f.p.y); if (a[2] > 1) return;
      c.globalAlpha = Math.max(0, 1 - q * q); c.font = '900 ' + (f.big ? 30 : 17) * k + 'px ' + disp + ',' + body; const y = a[1] - (f.big ? 46 : 24) * k - q * 36 * k;
      c.lineWidth = 4.5 * k; c.strokeStyle = 'rgba(12,9,20,.95)'; c.strokeText(f.text, a[0], y); c.fillStyle = f.col; c.fillText(f.text, a[0], y); c.globalAlpha = 1;
    });
  };
  M.draw = function () { if (this.disposed) return; this.need = true; if (!this.running) this.start(); };
  M.start = function () {
    if (this.running) return; this.running = true; let last = performance.now();
    const step = now => {
      if (!this.running) return; this.raf = requestAnimationFrame(step);
      const busy = this.need || this.anim || this.parts.length || this.floats.length || this.goal || this.shake > 0 || this.shock.visible;
      if(!busy)return this.stop();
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
    this.stop(); this.disposed = true;
    document.removeEventListener('visibilitychange', this.onVisibility);
    const resources = new Set(this.forts);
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
