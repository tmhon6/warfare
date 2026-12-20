/* Warfare — the 3D map: a lamplit war table at dusk. Painted land with mountains, forests and rivers, a walled town with a
   pagoda for every province, soft shadows, and labels drawn crisp on a flat layer above. Uses three.js (lib/three.min.js).
   If the device can't do 3D, ok stays false and the game falls back to the flat map. */
(function () {
  'use strict';
  const W = window.WARFARE, PITCH = 0.9, FOV = 36, TS = 2.048;   // TS: texture pixels per map unit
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
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  let rimDone = false;
  function rim(T) {   // house shading, as in Hollow Island: a soft rim of sky light on every lit surface
    if (rimDone) return; rimDone = true;
    const add = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{float rimK=1.0-max(dot(normalize(normal),normalize(vViewPosition)),0.0);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.30,.27,.42)*rimK*rimK*rimK;}'); };
    T.MeshLambertMaterial.prototype.onBeforeCompile = add; T.MeshPhongMaterial.prototype.onBeforeCompile = add;
  }

  function Map3D(canvas, labels, scn) {
    const T = window.THREE; this.ok = false; if (!T) return;
    try { this.r = new T.WebGLRenderer({ canvas: canvas, antialias: true }); } catch (e) { return; }
    rim(T);
    this.T = T; this.scn = scn; this.cv = canvas; this.lb = labels; this.lc = labels.getContext('2d'); this.ok = true;
    this.small = Math.min(window.innerWidth, window.innerHeight) < 520;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap; this.r.shadowMap.autoUpdate = false;
    const sc = this.scene = new T.Scene(), m = scn.map;
    const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256;
    const sg = sky.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 256);
    [[0, '#0d0f24'], [.5, '#1c2145'], [.85, '#3a3566'], [1, '#6a4a6e']].forEach(q => gr.addColorStop(q[0], q[1])); sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256);
    sc.background = new T.CanvasTexture(sky); sc.fog = new T.Fog(0x1b2447, 1900, 4800);
    this.cam = new T.PerspectiveCamera(FOV, 1, 10, 9000);
    sc.add(new T.HemisphereLight(0xe8e4ff, 0x3a2c3c, 0.8));
    const fill = new T.DirectionalLight(0x8a9cff, 0.26); fill.position.set(m.w / 2 + 600, 300, m.h / 2 + 500); sc.add(fill);
    const sun = this.sun = new T.DirectionalLight(0xffe2b4, 0.82); sun.position.set(m.w / 2 - 520, 640, m.h / 2 - 380); sun.target.position.set(m.w / 2, 0, m.h / 2); sc.add(sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(this.small ? 1024 : 2048, this.small ? 1024 : 2048); sun.shadow.radius = 3; sun.shadow.normalBias = 1.4;
    const s = sun.shadow.camera; s.left = -660; s.right = 660; s.top = 660; s.bottom = -660; s.near = 100; s.far = 2200; sc.add(sun);
    this.tx = m.w / 2; this.tz = m.h / 2; this.d = 700; this.maxD = 2000; this.w = 1; this.h = 1; this.dpr = 1;
    this.land(); this.forest(); this.towns(); this.glow(); this.army(); this.fx();
    const sea = new T.Mesh(new T.PlaneGeometry(12000, 12000), new T.MeshLambertMaterial({ color: 0x1f4f74, transparent: true, opacity: 0.86 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(m.w / 2, 0, m.h / 2); sc.add(sea);
    const bed = new T.Mesh(new T.PlaneGeometry(12000, 12000), new T.MeshBasicMaterial({ color: 0x163a58 })); bed.rotation.x = -Math.PI / 2; bed.position.set(m.w / 2, -7.9, m.h / 2); sc.add(bed);
    const sp = []; for (let i = 0; i < 260; i++) { const a = hash(i, 1) * 6.283, e = 0.05 + hash(i, 2) * 0.5, R = 7000; sp.push(m.w / 2 + Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, m.h / 2 - Math.abs(Math.sin(a)) * Math.cos(e) * R); }
    const sgm = new T.BufferGeometry(); sgm.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    sc.add(new T.Points(sgm, new T.PointsMaterial({ color: 0xdcd8ff, size: 2.2, sizeAttenuation: false, fog: false })));
    this.paths = new T.Group(); sc.add(this.paths);
    this.key = ''; this.selKey = ''; this.armyKey = ''; this.anim = null; this.game = null; this.ownOv = null; this.goal = null; this.floats = []; this.parts = []; this.arcs = []; this.shake = 0; this.now = 0; this.reach = [];
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.draw());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); else if (this.game) this.draw(); });
  }
  const M = Map3D.prototype;
  M.P = function (id) { return this.scn.provinces.find(p => p.id === id); };

  /* ---- the ground: heights first, then a painted picture laid over them ---- */
  M.land = function () {
    const T = this.T, scn = this.scn, D = scn.decor || {}, step = 5, nx = Math.floor(scn.map.w / step) + 1, nz = Math.floor(scn.map.h / step) + 1, n = nx * nz;
    let shore = new Float32Array(n);
    for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) shore[i] = !D.land || inside([k * step, j * step], D.land) ? 1 : 0;
    for (let pass = 0; pass < 4; pass++) {            // soften the coast
      const o = new Float32Array(n);
      for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) {
        let s = 0, c = 0;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = k + b, y = j + a; if (x >= 0 && y >= 0 && x < nx && y < nz) { s += shore[y * nx + x]; c++; } }
        o[j * nx + k] = s / c;
      }
      shore = o;
    }
    const H = this.H = new Float32Array(n), near = this.near = new Int16Array(n), wild = this.wild = new Float32Array(n), ps = scn.provinces;
    const roadD = this.roadD = new Float32Array(n), links = scn.links.map(l => [this.P(l[0]), this.P(l[1])]);
    for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) {
      const x = k * step, y = j * step; let best = 1e12, mw = Math.max(0, (300 - x) / 300) * 0.55;
      ps.forEach((p, pi) => {
        const q = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (q < best) { best = q; near[i] = pi; }
        const wgt = p.terrain === 'mountain' ? 1 : p.terrain === 'hills' ? 0.42 : 0; if (wgt) mw += wgt * Math.exp(-q / 9500);
      });
      let rd = 1e9; (D.rivers || []).forEach(r => { for (let a = 1; a < r.length; a++) rd = Math.min(rd, segDist(x, y, r[a - 1], r[a])); });
      let ld = 1e9; links.forEach(l => { ld = Math.min(ld, segDist(x, y, [l[0].x, l[0].y], [l[1].x, l[1].y])); }); roadD[i] = Math.min(ld, rd * 0.6, Math.sqrt(best) * 0.28);
      const L = Math.max(0, Math.min(1, (shore[i] - 0.5) * 2)), pad = 1 - Math.exp(-best / 1700), rf = sm(6, 34, rd), road = 0.55 + 0.45 * sm(4, 26, ld);
      const n1 = noise(x / 46, y / 46), n2 = noise(x / 19 + 9, y / 19 + 4), ridge = 1 - Math.abs(2 * n1 - 1);
      mw = Math.min(1.25, mw); wild[i] = mw * pad * rf * L;
      H[i] = shore[i] < 0.5 ? (shore[i] - 0.5) * 16 : (1.5 + 3 * L) * (0.4 + 0.6 * rf) + L * pad * rf * road * (mw * (0.15 + 0.6 * ridge * ridge + 0.25 * n2) * 92 + 5 * noise(x / 70 + 3, y / 70));
    }
    this.nx = nx; this.nz = nz; this.step = step; this.shore = shore;
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
    for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) { pos[i * 3] = k * step; pos[i * 3 + 1] = H[i]; pos[i * 3 + 2] = j * step; uv[i * 2] = k / (nx - 1); uv[i * 2 + 1] = 1 - j / (nz - 1); }
    for (let j = 0; j < nz - 1; j++) for (let k = 0; k < nx - 1; k++) { const a = j * nx + k, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    this.pic = document.createElement('canvas'); this.pic.width = Math.round((nx - 1) * step * TS); this.pic.height = Math.round((nz - 1) * step * TS);
    this.small_ = document.createElement('canvas'); this.small_.width = nx; this.small_.height = nz;
    this.tex = new T.CanvasTexture(this.pic); this.tex.anisotropy = this.r.capabilities.getMaxAnisotropy();
    this.ground = new T.Mesh(g, new T.MeshLambertMaterial({ map: this.tex })); this.ground.receiveShadow = true; this.ground.castShadow = true; this.scene.add(this.ground);
    const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d'), gi = gx.createImageData(256, 256);   // paper grain
    for (let i = 0; i < 65536; i++) { const v = 128 + (hash(i % 256, i >> 8) - 0.5) * 90; gi.data[i * 4] = gi.data[i * 4 + 1] = gi.data[i * 4 + 2] = v; gi.data[i * 4 + 3] = 255; } gx.putImageData(gi, 0, 0); this.grain = gc;
  };
  M.at = function (x, y) {                            // height of the ground at a map point
    const s = this.step, fx = Math.max(0, Math.min(this.nx - 1.001, x / s)), fy = Math.max(0, Math.min(this.nz - 1.001, y / s)), k = Math.floor(fx), j = Math.floor(fy), u = fx - k, v = fy - j, H = this.H, i = j * this.nx + k;
    return (H[i] * (1 - u) + H[i + 1] * u) * (1 - v) + (H[i + this.nx] * (1 - u) + H[i + this.nx + 1] * u) * v;
  };
  M.paint = function (game) {                         // paint the land: who holds it, borders, rivers, roads, town squares
    const nx = this.nx, nz = this.nz, scn = this.scn, D = scn.decor || {}, own = scn.provinces.map(p => this.own(p.id)), cs = own.map(o => rgb(game.F[o].color));
    const sc = this.small_.getContext('2d'), im = sc.createImageData(nx, nz), d = im.data;
    const low = [176, 186, 150], dry = [196, 184, 146], rock = [136, 128, 124], snow = [246, 244, 240], sand = [226, 208, 160], shoal = [74, 150, 168], deep = [22, 58, 88];
    for (let i = 0; i < nx * nz; i++) {
      const h = this.H[i], s = this.shore[i]; let c;
      if (s < 0.5) c = lerp3(deep, shoal, sm(0.2, 0.5, s));
      else { c = lerp3(low, dry, sm(4, 22, h) * 0.7 + (noise((i % nx) / 9, (i / nx | 0) / 9) - 0.5) * 0.35); c = lerp3(c, cs[this.near[i]], 0.6); if (s < 0.62) c = lerp3(c, sand, 0.75 * (1 - sm(0.5, 0.62, s))); c = lerp3(c, rock, sm(22, 52, h) * 0.62); c = lerp3(c, snow, sm(56, 78, h)); }
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
    }
    sc.putImageData(im, 0, 0);
    const g = this.pic.getContext('2d'), w = this.pic.width, h = this.pic.height, st = this.step * TS;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.setLineDash([]); g.globalAlpha = 1;
    g.drawImage(this.small_, -st / 2, -st / 2, w + st, h + st);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.35; g.fillStyle = g.createPattern(this.grain, 'repeat'); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.lineCap = g.lineJoin = 'round';
    const edge = (same) => {                           // lines where the nearest province changes
      g.beginPath();
      for (let j = 0; j < nz - 1; j++) for (let k = 0; k < nx - 1; k++) {
        const i = j * nx + k; if (this.shore[i] < 0.5) continue; const a = this.near[i], b = this.near[i + 1], c = this.near[i + nx];
        if (a !== b && (own[a] === own[b]) === same) { g.moveTo((k + .5) * st, (j - .5) * st); g.lineTo((k + .5) * st, (j + .5) * st); }
        if (a !== c && (own[a] === own[c]) === same) { g.moveTo((k - .5) * st, (j + .5) * st); g.lineTo((k + .5) * st, (j + .5) * st); }
      }
      g.stroke();
    };
    g.strokeStyle = 'rgba(255,250,230,.2)'; g.lineWidth = 2.5; edge(true);
    g.strokeStyle = 'rgba(255,244,214,.55)'; g.lineWidth = 11; edge(false); g.strokeStyle = 'rgba(28,18,40,.8)'; g.lineWidth = 5; edge(false);
    const path = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] * TS, p[1] * TS) : g.moveTo(p[0] * TS, p[1] * TS)); };
    (D.rivers || []).forEach(r => { path(r); g.strokeStyle = '#2f6f9e'; g.lineWidth = 20; g.stroke(); g.strokeStyle = '#5fa6cf'; g.lineWidth = 11; g.stroke(); g.strokeStyle = 'rgba(200,232,246,.5)'; g.lineWidth = 3; g.stroke(); });
    scn.links.forEach(l => { const a = this.P(l[0]), b = this.P(l[1]); path([[a.x, a.y], [b.x, b.y]]); g.strokeStyle = 'rgba(52,34,22,.55)'; g.lineWidth = 9; g.stroke(); g.setLineDash([14, 12]); g.strokeStyle = '#ecd9a6'; g.lineWidth = 4.5; g.stroke(); g.setLineDash([]); });
    scn.provinces.forEach(p => { const x = p.x * TS, y = p.y * TS, rg = g.createRadialGradient(x, y, 8, x, y, 52); rg.addColorStop(0, 'rgba(226,208,170,.95)'); rg.addColorStop(.62, 'rgba(206,186,146,.85)'); rg.addColorStop(1, 'rgba(206,186,146,0)'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, 52, 0, 7); g.fill(); });
    this.tex.needsUpdate = true;
  };
  M.forest = function () {                             // pines on the hills and scattered woods on the plains
    const T = this.T, m = this.scn.map, list = [];
    for (let y = 8; y < m.h - 8; y += 9) for (let x = 8; x < m.w - 8; x += 9) {
      const jx = x + (hash(x, y) - 0.5) * 9, jy = y + (hash(y, x) - 0.5) * 9, i = Math.round(jy / this.step) * this.nx + Math.round(jx / this.step);
      if (this.shore[i] < 0.66 || this.roadD[i] < 9) continue;
      const h = this.at(jx, jy), wood = noise(jx / 55 + 20, jy / 55 + 7), want = h > 58 ? 0 : this.wild[i] > 0.14 ? 0.34 : wood > 0.7 ? 0.3 : 0.008;
      if (hash(jx * 1.7, jy * 2.3) < want) list.push([jx, h, jy, 0.6 + hash(x * 3.1, y) * 0.55, hash(x, y * 5.3)]);
    }
    const geo = new T.ConeGeometry(3.4, 10, 6); geo.translate(0, 5.6, 0);
    const im = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ color: 0xffffff }), list.length), o = new T.Object3D(), c = new T.Color();
    list.forEach((d, i) => { o.position.set(d[0], d[1] - 0.6, d[2]); o.scale.set(d[3], d[3] * (0.9 + d[4] * 0.5), d[3]); o.rotation.y = d[4] * 6; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHSL(0.3 + d[4] * 0.1, 0.38, 0.2 + d[4] * 0.1)); });
    im.castShadow = true; im.receiveShadow = true; this.scene.add(im);
  };

  /* ---- a walled town with a pagoda for each province ---- */
  M.towns = function () {
    const T = this.T; this.town = {};
    const stone = new T.MeshLambertMaterial({ color: 0xb9b0a2 }), yardM = new T.MeshLambertMaterial({ color: 0x9c8a6c }), cream = new T.MeshLambertMaterial({ color: 0xf3ead6 }), wood = new T.MeshLambertMaterial({ color: 0x3a2a22 }),
      gold = new T.MeshPhongMaterial({ color: 0xe0b040, specular: 0xfff2c8, shininess: 70, emissive: 0x3d2800 });
    const gWall = new T.CylinderGeometry(15.5, 17, 5.5, 8, 1, true), gYard = new T.CylinderGeometry(15, 15, 3, 8), gTur = new T.BoxGeometry(5, 8, 5), gPole = new T.CylinderGeometry(0.5, 0.5, 20, 5), gBall = new T.SphereGeometry(1.6, 8, 6);
    const flagG = new T.PlaneGeometry(9, 6); flagG.translate(4.5, 0, 0);
    const mk = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; return o; };
    this.scn.provinces.forEach(p => {
      const g = new T.Group(), y = this.at(p.x, p.y); g.position.set(p.x, y, p.y);
      const roofM = new T.MeshLambertMaterial({ color: 0x888888, flatShading: true }), wallM = stone.clone(); wallM.side = T.DoubleSide;
      g.add(mk(gYard, yardM, 0, 1.5, 0), mk(gWall, wallM, 0, 2.75, 0));
      for (let a = 0; a < 4; a++) { const an = a * Math.PI / 2 + Math.PI / 8; g.add(mk(gTur, stone, Math.cos(an) * 15.6, 4, Math.sin(an) * 15.6)); }
      const tower = new T.Group(); g.add(tower);
      const build = tiers => {                         // stacked floors, each under a wide flared roof
        while (tower.children.length) tower.remove(tower.children[0]);
        let yy = 3;
        for (let i = 0; i < tiers; i++) {
          const wdt = 11 - i * 2.4, bh = 4.4; tower.add(mk(new T.BoxGeometry(wdt, bh, wdt), cream, 0, yy + bh / 2, 0)); yy += bh;
          const eave = mk(new T.BoxGeometry(wdt + 5.5, 0.7, wdt + 5.5), wood, 0, yy + 0.3, 0); tower.add(eave);
          const rf = mk(new T.ConeGeometry((wdt + 5) * 0.72, i === tiers - 1 ? 5 : 2.6, 4), roofM, 0, yy + 0.6 + (i === tiers - 1 ? 2.5 : 1.3), 0); rf.rotation.y = Math.PI / 4; tower.add(rf); yy += i === tiers - 1 ? 5.4 : 2.4;
        }
        tower.add(mk(gBall, gold, 0, yy + 1.2, 0)); return yy;
      };
      const pole = mk(gPole, wood, -13, 12, 9), flag = mk(flagG, new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }), -13, 18.5, 9);
      const gpole = mk(gPole, wood, 13, 10, 9), gflag = mk(flagG, new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide, emissive: 0x555555 }), 13, 16.5, 9); gflag.scale.set(0.8, 0.8, 1);
      const ring = new T.Mesh(new T.TorusGeometry(24, 1.6, 8, 48), new T.MeshBasicMaterial({ color: 0xf5c451 })); ring.rotation.x = Math.PI / 2; ring.position.y = 1.4;
      g.add(pole, flag, gpole, gflag, ring); this.scene.add(g);
      this.town[p.id] = { g: g, roofM: roofM, flag: flag, gpole: gpole, gflag: gflag, ring: ring, build: build, tiers: 0, top: 30 };
    });
  };
  M.glow = function () {
    const T = this.T, c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), rg = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.4, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, 128, 128);
    const m = new T.Mesh(new T.PlaneGeometry(120, 120), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0xf5c451, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7 }));
    m.rotation.x = -Math.PI / 2; m.visible = false; this.halo = m; this.scene.add(m);
  };
  /* soldiers drawn up outside each town, one for every thousand (ten at most), and the squad that marches */
  M.army = function () {
    const T = this.T, pts = [[0.01, 0], [1.9, 0], [1.7, 0.6], [0.9, 3.6], [0.7, 4.2], [1.25, 4.9], [1.35, 5.5], [1.0, 6.3], [0.01, 6.7]].map(p => new T.Vector2(p[0], p[1]));
    this.pawn = new T.LatheGeometry(pts, 10);
    const n = this.scn.provinces.length * 10;
    this.troopsM = new T.InstancedMesh(this.pawn, new T.MeshLambertMaterial({ color: 0xffffff }), n); this.troopsM.castShadow = true; this.troopsM.count = 0; this.troopsM.frustumCulled = false; this.scene.add(this.troopsM);
    this.squadMat = new T.MeshLambertMaterial({ color: 0xffffff });
    this.squad = new T.InstancedMesh(this.pawn, this.squadMat, 8); this.squad.count = 0; this.squad.frustumCulled = false; this.scene.add(this.squad);
    const b = this.banner = new T.Group(), pole = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 34, 5), new T.MeshLambertMaterial({ color: 0x3a2a22 })); pole.position.y = 17;
    const fg = new T.PlaneGeometry(18, 12); fg.translate(9, 0, 0); this.bflag = new T.Mesh(fg, new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); this.bflag.position.y = 27;
    const trim = new T.Mesh(new T.PlaneGeometry(20, 14), new T.MeshBasicMaterial({ color: 0xfff6d8, side: T.DoubleSide })); trim.position.set(9, 0, -0.2); this.bflag.add(trim);
    b.add(pole, this.bflag); b.visible = false; this.scene.add(b);
  };
  M.muster = function (game) {
    const T = this.T, s = game.s, o = new T.Object3D(), c = new T.Color(); let i = 0;
    this.scn.provinces.forEach(p => {
      const st = s.prov[p.id], t = this.town[p.id], n = Math.min(10, st.troops), k = t.k || 1.28; c.set(game.F[this.own(p.id)].color).lerp(new T.Color(0xffffff), 0.3);
      for (let q = 0; q < n; q++) { const x = p.x + ((q % 5) - 2) * 6.6, z = p.y + 19 * k + 5 + Math.floor(q / 5) * 6.8; o.position.set(x, this.at(x, z), z); o.rotation.y = 0; o.scale.set(1.6, 1.6, 1.6); o.updateMatrix(); this.troopsM.setMatrixAt(i, o.matrix); this.troopsM.setColorAt(i, c); i++; }
    });
    this.troopsM.count = i; this.troopsM.instanceMatrix.needsUpdate = true; if (this.troopsM.instanceColor) this.troopsM.instanceColor.needsUpdate = true; this.r.shadowMap.needsUpdate = true;
  };
  /* dust, sparks, a shock ring and drifting clouds */
  M.fx = function () {
    const T = this.T, tex = this.halo.material.map, mk = (add) => { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); s.visible = false; this.scene.add(s); return s; };
    this.dust = []; for (let i = 0; i < 26; i++) this.dust.push(mk(false)); this.spark = []; for (let i = 0; i < 30; i++) this.spark.push(mk(true));
    this.shock = new T.Mesh(new T.TorusGeometry(16, 1.4, 6, 40), new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0 })); this.shock.rotation.x = Math.PI / 2; this.shock.visible = false; this.scene.add(this.shock);
    this.clouds = []; const m = this.scn.map;
    for (let i = 0; i < 7; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, color: 0xf2f0ff, transparent: true, opacity: 0.2, depthWrite: false, fog: false })); s.scale.set(300 + hash(i, 3) * 220, 120 + hash(i, 4) * 60, 1); s.position.set(hash(i, 5) * (m.w + 400) - 200, 150 + hash(i, 6) * 70, hash(i, 7) * m.h); this.scene.add(s); this.clouds.push(s); }
  };
  M.puff = function (pool, x, y, z, vx, vy, vz, life, size, color) {
    const s = pool.find(q => !q.visible); if (!s) return; s.visible = true; s.position.set(x, y, z); s.material.color.set(color); s.userData = { vx: vx, vy: vy, vz: vz, life: life, max: life, size: size, grav: pool === this.spark ? 90 : -6 }; this.parts.push(s);
  };
  M.own = function (id) { return this.ownOv ? this.ownOv[id] : this.game.s.prov[id].owner; };
  /* show the game as it stands */
  M.setState = function (game, sel, reach, target) {
    const T = this.T, s = game.s, me = s.player; this.game = game;
    const own = game.ids.map(id => this.own(id)).join(',');
    this.sel = sel; this.reach = reach; this.target = target;
    if (own !== this.key) { this.key = own; this.paint(game); }
    const ak = own + '|' + game.ids.map(id => Math.min(10, s.prov[id].troops)).join('');
    this.scn.provinces.forEach(p => {
      const t = this.town[p.id], f = game.F[this.own(p.id)], cap = s.fac[this.own(p.id)].capital === p.id, tiers = cap ? 3 : 2;
      t.roofM.color.set(f.color).multiplyScalar(0.95); t.flag.material.color.set(f.color);
      if (tiers !== t.tiers) { t.tiers = tiers; t.top = t.build(tiers) + 6; const k = cap ? 1.55 : 1.28; t.g.scale.set(k, k, k); t.top *= k; t.k = k; this.armyKey = ''; this.r.shadowMap.needsUpdate = true; }
      const isSel = p.id === sel, r = reach.indexOf(p.id) >= 0;
      t.ring.visible = isSel || r; if (t.ring.visible) t.ring.material.color.set(isSel ? 0xf5c451 : this.own(p.id) !== me ? 0xff5544 : 0xffffff);
      t.gpole.visible = t.gflag.visible = game.gensAt(p.id).length > 0;
    });
    if (ak !== this.armyKey) { this.armyKey = ak; this.muster(game); }
    const sp = sel && this.P(sel); this.halo.visible = !!sp; if (sp) this.halo.position.set(sp.x, this.at(sp.x, sp.y) + 1, sp.y);
    const key = sel + '|' + reach.join(',') + '|' + target + '|' + own;   // the roads the chosen army can take, as arcs over the hills
    if (key !== this.selKey) {
      this.selKey = key; while (this.paths.children.length) { const o = this.paths.children[0]; this.paths.remove(o); o.geometry.dispose(); } this.arcs = [];
      if (sel) reach.forEach(id => {
        const a = this.P(sel), b = this.P(id), foe = this.own(id) !== me; let top = 0;
        for (let q = 0; q <= 10; q++) top = Math.max(top, this.at(a.x + (b.x - a.x) * q / 10, a.y + (b.y - a.y) * q / 10));
        const cv = new T.QuadraticBezierCurve3(new T.Vector3(a.x, this.at(a.x, a.y) + 12, a.y), new T.Vector3((a.x + b.x) / 2, top + 50, (a.y + b.y) / 2), new T.Vector3(b.x, this.at(b.x, b.y) + 12, b.y));
        const mat = new T.MeshBasicMaterial({ color: foe ? 0xff5544 : 0xfff0c0, transparent: true, opacity: id === target ? 1 : 0.6 });
        this.paths.add(new T.Mesh(new T.TubeGeometry(cv, 24, id === target ? 2.4 : 1.3, 6), mat));
        const p1 = cv.getPoint(0.9), p2 = cv.getPoint(0.97), head = new T.Mesh(new T.ConeGeometry(id === target ? 6 : 4.2, 12, 8), mat); head.position.copy(p2); head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p2.clone().sub(p1).normalize()); this.paths.add(head);
        for (let q = 0; q < 3; q++) { const bead = new T.Mesh(new T.SphereGeometry(id === target ? 3.6 : 2.6, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff })); this.paths.add(bead); this.arcs.push({ cv: cv, bead: bead, ph: q / 3 }); }
      });
    }
    this.draw();
  };

  /* ---- camera ---- */
  M.resize = function (w, h, dpr) {
    this.w = w; this.h = h; this.dpr = Math.min(dpr, 2); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.lb.width = Math.round(w * this.dpr); this.lb.height = Math.round(h * this.dpr);
    const t = Math.tan(FOV * Math.PI / 360);
    this.maxD = Math.min(3600, Math.max(this.scn.map.w / (2 * t * this.cam.aspect) * 1.04, this.scn.map.h * Math.sin(PITCH) / (2 * t) * 1.22));
    this.d = Math.min(this.d, this.maxD); this.r.shadowMap.needsUpdate = true; this.draw();
  };
  M.place = function () {
    const m = this.scn.map; this.d = Math.max(240, Math.min(this.maxD, this.d));
    this.tx = Math.max(0, Math.min(m.w, this.tx)); this.tz = Math.max(0, Math.min(m.h, this.tz));
    const sh = this.shake > 0 ? Math.sin(this.now * 70) * this.shake * 9 : 0;
    this.cam.position.set(this.tx + sh, this.d * Math.sin(PITCH), this.tz + this.d * Math.cos(PITCH)); this.cam.lookAt(this.tx + sh, 0, this.tz); this.cam.updateMatrixWorld();
  };
  M.focus = function (x, y, d) { this.goal = null; this.tx = x; this.tz = y; if (d) this.d = d; this.draw(); };
  M.glide = function (x, y, d) { this.goal = { x: x, z: y, d: d || this.d }; this.draw(); };   // ease the camera over
  M.sees = function (id) { const p = this.P(id), v = new this.T.Vector3(p.x, 10, p.y).project(this.cam); return Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.75; };
  M.fitAll = function () { this.glide(this.scn.map.w / 2, this.scn.map.h / 2 + 55, this.maxD); };
  M.pan = function (dx, dy) { this.goal = null; const u = 2 * this.d * Math.tan(FOV * Math.PI / 360) / this.h; this.tx -= dx * u; this.tz -= dy * u / Math.sin(PITCH); this.draw(); };
  M.zoom = function (f) { this.goal = null; this.d /= f; this.draw(); };
  M.pick = function (sx, sy) {                        // which province is under a tap: measured on the screen, from the town's foot up to its label
    const T = this.T, v = new T.Vector3(); this.place();
    const k = Math.max(this.w > 700 ? 0.95 : 0.7, Math.min(1.35, 640 / this.d)), reach = Math.max(30, 26 * k);
    let hit = null, best = 1e9;
    (this.rects || []).forEach(q => { if (sx > q.x - 4 && sx < q.x + q.w + 4 && sy > q.y - 3 && sy < q.y + q.h + 2) hit = q.id; });   // a tap on a label picks that label; the last drawn is on top
    if (hit) return hit;
    this.scn.provinces.forEach(p => {
      const t = this.town[p.id], y0 = t.g.position.y;
      v.set(p.x, y0, p.y).project(this.cam); if (v.z > 1) return; const ax = (v.x + 1) / 2 * this.w, ay = (1 - v.y) / 2 * this.h;
      v.set(p.x, y0 + t.top, p.y).project(this.cam); const bx = (v.x + 1) / 2 * this.w, by = (1 - v.y) / 2 * this.h - 22 * k;   // top of the troop badge
      const dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((sx - ax) * dx + (sy - ay) * dy) / (dx * dx + dy * dy || 1)));
      const q = Math.hypot((sx - ax - u * dx) * 0.8, sy - ay - u * dy);     // a little wider than tall, like the label
      if (q < best) { best = q; hit = p.id; }
    });
    return best < reach ? hit : null;
  };
  /* an army on the march: a squad under a banner walks the road, and a battle ends in sparks. ev.kind is move, win or lose */
  M.flash = function (ev, color, texts, done) {
    const a = this.P(ev.from), b = this.P(ev.to);
    this.squadMat.color.set(color).lerp(new this.T.Color(0xffffff), 0.4); this.bflag.material.color.set(color);
    this.anim = { a: a, b: b, kind: ev.kind, color: color, t0: this.now || performance.now() / 1000, dur: Math.max(0.7, Math.min(1.3, Math.hypot(b.x - a.x, b.y - a.y) / 150)), n: Math.max(3, Math.min(8, ev.n)), texts: texts || {}, done: done, hit: false, dustT: 0 };
    this.draw();
  };
  M.finish = function () { const an = this.anim; if (!an) return; this.anim = null; this.squad.count = 0; this.banner.visible = false; if (an.done) an.done(); this.draw(); };
  M.tick = function (t, dt) {
    const T = this.T; this.now = t;
    if (this.goal) { const g = this.goal, k = 1 - Math.exp(-dt * 7); this.tx += (g.x - this.tx) * k; this.tz += (g.z - this.tz) * k; this.d += (g.d - this.d) * k; if (Math.abs(g.x - this.tx) + Math.abs(g.z - this.tz) + Math.abs(g.d - this.d) < 1.5) this.goal = null; }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    for (const id in this.town) { const tw = this.town[id], ph = tw.g.position.x * 0.05; tw.flag.rotation.y = Math.sin(t * 3.2 + ph) * 0.45; tw.gflag.rotation.y = Math.sin(t * 3.6 + ph + 1) * 0.45;
      if (tw.ring.visible) { const s = (id === this.target ? 1.22 : 1) * (1 + Math.sin(t * 4.5) * 0.05); tw.ring.scale.set(s, s, s); } }
    if (this.halo.visible) this.halo.material.opacity = 0.55 + Math.sin(t * 3) * 0.2;
    this.arcs.forEach(q => { q.bead.position.copy(q.cv.getPoint((t * 0.55 + q.ph) % 1)); });
    this.clouds.forEach(c => { c.position.x += dt * 7; if (c.position.x > this.scn.map.w + 320) c.position.x = -320; });
    const an = this.anim;
    if (an) {
      const u = (t - an.t0) / an.dur, stop = an.kind === 'lose' ? 0.74 : an.kind === 'win' ? 0.86 : 0.9, dx = an.b.x - an.a.x, dz = an.b.y - an.a.y, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
      let f = u <= 1 ? 0.14 + (stop - 0.14) * (u * u * (3 - 2 * u)) : an.kind === 'lose' ? stop - (stop - 0.2) * Math.min(1, (u - 1.25) / 0.6) : stop; if (u > 1 && u < 1.25) f = stop;
      const o = new T.Object3D(), cx = an.a.x + dx * f, cz = an.a.y + dz * f;
      for (let i = 0; i < an.n; i++) { const col = (i % 3) - 1, row = Math.floor(i / 3), x = cx - uz * col * 8 - ux * row * 8.5, z = cz + ux * col * 8 - uz * row * 8.5; o.position.set(x, this.at(x, z) + Math.abs(Math.sin(t * 13 + i)) * 1.8, z); o.rotation.y = Math.atan2(ux, uz); o.scale.set(2.3, 2.3, 2.3); o.updateMatrix(); this.squad.setMatrixAt(i, o.matrix); }
      this.squad.count = an.n; this.squad.instanceMatrix.needsUpdate = true; this.banner.visible = true; this.banner.position.set(cx + ux * 6, this.at(cx, cz), cz + uz * 6); this.bflag.rotation.y = Math.sin(t * 9) * 0.5 + Math.atan2(-uz, -ux);
      if (t - an.dustT > 0.07 && (u < 1 || (an.kind === 'lose' && u > 1.25))) { an.dustT = t; this.puff(this.dust, cx - ux * 8 + (Math.random() - 0.5) * 8, this.at(cx, cz) + 1.5, cz - uz * 8 + (Math.random() - 0.5) * 8, 0, 5, 0, 0.7, 9 + Math.random() * 6, 0xd8c8a0); }
      if (u >= 1 && !an.hit) {                         // the clash
        an.hit = true;
        if (an.kind !== 'move') {
          const y = this.at(an.b.x, an.b.y); this.shake = 0.28;
          for (let i = 0; i < 26; i++) { const an2 = Math.random() * 6.283, sp = 30 + Math.random() * 70; this.puff(this.spark, an.b.x, y + 12, an.b.y, Math.cos(an2) * sp, 40 + Math.random() * 80, Math.sin(an2) * sp, 0.55 + Math.random() * 0.4, 10 + Math.random() * 10, i % 3 ? 0xffc04a : an.kind === 'win' ? 0xffffff : 0xff5a3c); }
          for (let i = 0; i < 8; i++) this.puff(this.dust, an.b.x + (Math.random() - 0.5) * 30, y + 4, an.b.y + (Math.random() - 0.5) * 30, 0, 9, 0, 1, 22 + Math.random() * 14, 0xcbbf9c);
          this.shock.visible = true; this.shock.position.set(an.b.x, y + 3, an.b.y); this.shock.userData.t0 = t; this.shock.material.color.set(an.kind === 'win' ? 0xfff0c0 : 0xff6a50);
          if (an.texts.d) this.floats.push({ p: an.b, text: an.texts.d, t0: t, col: '#ff8a70' }); if (an.texts.a) this.floats.push({ p: an.a, text: an.texts.a, t0: t + 0.15, col: '#ffd0a0' });
          if (an.texts.mid) this.floats.push({ p: an.b, text: an.texts.mid, t0: t, col: an.kind === 'win' ? '#ffe9a8' : '#ff8a70', big: true });
        }
      }
      if (u >= (an.kind === 'lose' ? 1.9 : an.kind === 'win' ? 1.45 : 1.02)) this.finish();
    }
    if (this.shock.visible) { const q = (t - this.shock.userData.t0) / 0.6, s = 1 + q * 3.2; this.shock.scale.set(s, s, s); this.shock.material.opacity = Math.max(0, 0.9 * (1 - q)); if (q >= 1) this.shock.visible = false; }
    this.parts = this.parts.filter(s => { const d = s.userData; d.life -= dt; if (d.life <= 0) { s.visible = false; return false; } d.vy -= d.grav * dt; s.position.x += d.vx * dt; s.position.y += d.vy * dt; s.position.z += d.vz * dt; const q = d.life / d.max, sz = d.size * (d.grav > 0 ? q : 1.6 - q * 0.6); s.scale.set(sz, sz, 1); s.material.opacity = (d.grav > 0 ? 1 : 0.5) * q; return true; });
    this.floats = this.floats.filter(f => t - f.t0 < 1.5);
  };
  /* names and troop counts, drawn flat and sharp over the 3D picture */
  M.labels = function () {
    const c = this.lc, game = this.game, T = this.T; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h); if (!game) return;
    const s = game.s, me = s.player, k = Math.max(this.w > 700 ? 0.95 : 0.7, Math.min(1.35, 640 / this.d)), v = new T.Vector3(), css = getComputedStyle(document.documentElement);
    const disp = css.getPropertyValue('--display') || 'Georgia,serif', body = css.getPropertyValue('--body') || 'sans-serif';
    const proj = (x, y, z) => { v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z]; };
    const list = this.scn.provinces.map(p => { const t = this.town[p.id], a = proj(p.x, t.g.position.y + t.top, p.y), b = proj(p.x, t.g.position.y, p.y + 30 * (t.k || 1.28)); return { p: p, x: a[0], y: a[1], z: a[2], by: b[1] }; })
      .filter(o => o.z < 1 && o.x > -60 && o.x < this.w + 60 && o.y > -40 && o.y < this.h + 60).sort((a, b) => b.z - a.z);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; this.rects = [];
    list.forEach(o => {
      const p = o.p, st = s.prov[p.id], ow = this.own(p.id), f = game.F[ow], cap = s.fac[ow].capital === p.id, txt = (cap ? '★ ' : '') + st.troops, bh = 22 * k;
      c.font = '700 ' + 15 * k + 'px ' + body; const bw = Math.max(bh * 1.5, c.measureText(txt).width + 15 * k), x = o.x - bw / 2, y = o.y - bh;
      c.beginPath(); if (c.roundRect) c.roundRect(x, y, bw, bh, bh / 2); else c.rect(x, y, bw, bh);
      c.fillStyle = f.color; c.shadowColor = 'rgba(8,6,16,.6)'; c.shadowBlur = 6 * k; c.shadowOffsetY = 2 * k; c.fill(); c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
      const mine = ow === me; c.lineWidth = (p.id === this.sel ? 3.4 : mine ? 2.4 : 1.4) * k; c.strokeStyle = p.id === this.sel ? '#ffffff' : mine ? '#f5c451' : '#0c0914'; c.stroke();   // your own towns wear a gold rim
      c.fillStyle = '#fff'; c.fillText(txt, o.x, y + bh / 2 + 0.5 * k);
      if (mine && game.maxSend(p.id) > 0 && !s.over && !this.ownOv) { c.beginPath(); c.arc(x + bw - 1 * k, y + 1 * k, 4.4 * k, 0, 7); c.fillStyle = '#f5c451'; c.fill(); c.lineWidth = 1.2 * k; c.strokeStyle = '#0c0914'; c.stroke(); }
      const name = W.nm(p), ny = Math.max(o.by, o.y + 16 * k); c.font = '700 ' + 13 * k + 'px ' + disp + ',' + body; c.lineWidth = 3.6 * k; c.strokeStyle = 'rgba(12,9,20,.92)'; c.strokeText(name, o.x, ny); c.fillStyle = '#f6efdc'; c.fillText(name, o.x, ny);
      const nw = Math.max(bw, c.measureText(name).width); this.rects.push({ id: p.id, x: o.x - nw / 2, y: y, w: nw, h: ny + 9 * k - y });
    });
    this.floats.forEach(f => {                         // losses rising off a battle
      const q = (this.now - f.t0) / 1.5; if (q < 0) return; const t = this.town[f.p.id], a = proj(f.p.x, t.g.position.y + t.top + 14, f.p.y); if (a[2] > 1) return;
      c.globalAlpha = Math.max(0, 1 - q * q); c.font = '900 ' + (f.big ? 30 : 17) * k + 'px ' + disp + ',' + body; const y = a[1] - (f.big ? 46 : 24) * k - q * 36 * k;
      c.lineWidth = 4.5 * k; c.strokeStyle = 'rgba(12,9,20,.95)'; c.strokeText(f.text, a[0], y); c.fillStyle = f.col; c.fillText(f.text, a[0], y); c.globalAlpha = 1;
    });
  };
  /* the picture is alive (flags, clouds, marching armies), so it is drawn in a loop: every frame while something moves, gently otherwise */
  M.draw = function () { this.need = true; if (!this.running) this.start(); };
  M.start = function () {
    if (this.running) return; this.running = true; let last = 0;
    const step = now => {
      if (!this.running) return; this.raf = requestAnimationFrame(step);
      const busy = this.need || this.anim || this.parts.length || this.floats.length || this.goal || this.shake > 0 || this.shock.visible || this.arcs.length;
      if (!busy && now - last < 55) return;            // idle: about 18 pictures a second, enough for flags and clouds
      const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; this.need = false;
      this.tick(now / 1000, dt); this.place(); this.r.render(this.scene, this.cam); this.labels();
    };
    this.raf = requestAnimationFrame(step);
  };
  M.stop = function () { this.running = false; cancelAnimationFrame(this.raf); };
  W.Map3D = Map3D;
})();
