/* Warfare — the 3D map: land with mountains and rivers, a tower for every province. Uses three.js (lib/three.min.js).
   If the device can't do 3D, ok stays false and the game falls back to the flat map. */
(function () {
  'use strict';
  const W = window.WARFARE, PITCH = 0.92, FOV = 38;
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

  function Map3D(canvas, scn) {
    const T = window.THREE; this.ok = false; if (!T) return;
    try { this.r = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'low-power' }); } catch (e) { return; }
    this.T = T; this.scn = scn; this.cv = canvas; this.ok = true;
    this.scene = new T.Scene(); this.scene.background = new T.Color(0x86b4c8);
    this.scene.fog = new T.Fog(0x86b4c8, 1800, 4200);
    this.cam = new T.PerspectiveCamera(FOV, 1, 10, 6000);
    this.scene.add(new T.HemisphereLight(0xffffff, 0x8a7a60, 0.62));
    const sun = new T.DirectionalLight(0xfff2d6, 0.5); sun.position.set(-400, 700, 300); this.scene.add(sun);
    this.tx = scn.map.w / 2; this.tz = scn.map.h / 2; this.d = 700; this.maxD = 2000; this.w = 1; this.h = 1;
    this.land(); this.roads(); this.towns();
    this.pool = []; this.key = ''; this.dirty = true; this.anim = null;
    const sea = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.MeshLambertMaterial({ color: 0x5f97b3 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(scn.map.w / 2, 0, scn.map.h / 2); this.scene.add(sea);
  }
  const M = Map3D.prototype;

  /* ---- the ground ---- */
  M.land = function () {
    const T = this.T, scn = this.scn, D = scn.decor || {}, step = 5, nx = Math.floor(scn.map.w / step) + 1, nz = Math.floor(scn.map.h / step) + 1, n = nx * nz;
    let shore = new Float32Array(n);
    for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) shore[i] = !D.land || inside([k * step, j * step], D.land) ? 1 : 0;
    for (let pass = 0; pass < 3; pass++) {           // soften the coast
      const o = new Float32Array(n);
      for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) {
        let s = 0, c = 0;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = k + b, y = j + a; if (x >= 0 && y >= 0 && x < nx && y < nz) { s += shore[y * nx + x]; c++; } }
        o[j * nx + k] = s / c;
      }
      shore = o;
    }
    const H = this.H = new Float32Array(n), near = this.near = new Int16Array(n), ps = scn.provinces;
    for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) {
      const x = k * step, y = j * step; let best = 1e12, mw = Math.max(0, (330 - x) / 330) * 0.6;
      ps.forEach((p, pi) => {
        const q = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (q < best) { best = q; near[i] = pi; }
        const wgt = p.terrain === 'mountain' ? 1 : p.terrain === 'hills' ? 0.45 : 0; if (wgt) mw += wgt * Math.exp(-q / 9000);
      });
      let rd = 1e9; (D.rivers || []).forEach(r => { for (let a = 1; a < r.length; a++) rd = Math.min(rd, segDist(x, y, r[a - 1], r[a])); });
      const L = Math.max(0, Math.min(1, (shore[i] - 0.5) * 2)), pad = 1 - Math.exp(-best / 1500), rf = sm(7, 30, rd);
      const nn = 0.6 * noise(x / 38, y / 38) + 0.4 * noise(x / 15 + 9, y / 15 + 4);
      H[i] = shore[i] < 0.5 ? (shore[i] - 0.5) * 14 : (1.5 + 3 * L) * (0.45 + 0.55 * rf) + L * pad * rf * (Math.min(1.3, mw) * (0.2 + 0.8 * nn) * 78 + 5 * noise(x / 60 + 3, y / 60));
    }
    this.nx = nx; this.nz = nz; this.step = step; this.shore = shore;
    const pos = new Float32Array(n * 3), idx = [];
    for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) { pos[i * 3] = k * step; pos[i * 3 + 1] = H[i]; pos[i * 3 + 2] = j * step; }
    for (let j = 0; j < nz - 1; j++) for (let k = 0; k < nx - 1; k++) { const a = j * nx + k, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(idx); g.computeVertexNormals();
    this.ground = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })); this.scene.add(this.ground);
    (D.rivers || []).forEach(r => {                   // rivers: a ribbon laid in the valley cut for it
      const pts = []; for (let a = 1; a < r.length; a++) { const len = Math.hypot(r[a][0] - r[a - 1][0], r[a][1] - r[a - 1][1]), m = Math.ceil(len / 6); for (let s = 0; s < m; s++) pts.push([r[a - 1][0] + (r[a][0] - r[a - 1][0]) * s / m, r[a - 1][1] + (r[a][1] - r[a - 1][1]) * s / m]); }
      pts.push(r[r.length - 1]);
      const v = [], ix = [];
      pts.forEach((p, a) => { const q = pts[Math.min(pts.length - 1, a + 1)], o = pts[Math.max(0, a - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, y = Math.max(0.6, this.at(p[0], p[1]) + 0.7);
        v.push(p[0] - dy / l * 5, y, p[1] + dx / l * 5, p[0] + dy / l * 5, y, p[1] - dx / l * 5); if (a) { const b = a * 2; ix.push(b - 2, b, b - 1, b - 1, b, b + 1); } });
      const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); rg.setIndex(ix); rg.computeVertexNormals();
      this.scene.add(new T.Mesh(rg, new T.MeshBasicMaterial({ color: 0x4f8fb5, side: T.DoubleSide })));
    });
  };
  M.at = function (x, y) {                            // height of the ground at a map point
    const s = this.step, fx = Math.max(0, Math.min(this.nx - 1.001, x / s)), fy = Math.max(0, Math.min(this.nz - 1.001, y / s)), k = Math.floor(fx), j = Math.floor(fy), u = fx - k, v = fy - j, H = this.H, i = j * this.nx + k;
    return (H[i] * (1 - u) + H[i + 1] * u) * (1 - v) + (H[i + this.nx] * (1 - u) + H[i + this.nx + 1] * u) * v;
  };
  M.paint = function (game) {                         // colour the land by who holds it
    const T = this.T, col = this.ground.geometry.attributes.color, a = col.array, cs = this.scn.provinces.map(p => new T.Color(game.F[game.s.prov[p.id].owner].color));
    const green = new T.Color(0xcdd3a0), rock = new T.Color(0x9a9488), snow = new T.Color(0xf4f4f0), sand = new T.Color(0xe6d7a8), bed = new T.Color(0x4d86a3), c = new T.Color();
    for (let i = 0; i < this.H.length; i++) {
      const h = this.H[i];
      if (this.shore[i] < 0.5) c.copy(bed);
      else { c.copy(green).lerp(cs[this.near[i]], 0.62); if (this.shore[i] < 0.6) c.lerp(sand, 0.6); c.lerp(rock, sm(20, 50, h) * 0.5); c.lerp(snow, sm(58, 80, h) * 0.9); }
      a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;
    }
    col.needsUpdate = true;
  };
  M.roads = function () {
    const T = this.T, list = [];
    this.scn.links.forEach(l => { const a = this.P(l[0]), b = this.P(l[1]), len = Math.hypot(b.x - a.x, b.y - a.y), m = Math.floor(len / 13); for (let s = 2; s < m - 1; s++) list.push([a.x + (b.x - a.x) * s / m, a.y + (b.y - a.y) * s / m, Math.atan2(b.y - a.y, b.x - a.x)]); });
    const im = new T.InstancedMesh(new T.BoxGeometry(7, 1.2, 2.6), new T.MeshLambertMaterial({ color: 0x6b5637 }), list.length), o = new T.Object3D();
    list.forEach((d, i) => { o.position.set(d[0], this.at(d[0], d[1]) + 0.8, d[1]); o.rotation.set(0, -d[2], 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    this.scene.add(im);
  };
  M.P = function (id) { return this.scn.provinces.find(p => p.id === id); };

  /* ---- a walled town with a tower for each province ---- */
  M.towns = function () {
    const T = this.T; this.town = {};
    const gBase = new T.CylinderGeometry(15, 18, 6, 8), gKeep = new T.CylinderGeometry(7.5, 9.5, 14, 6), gRoof = new T.ConeGeometry(12, 9, 6), gRing = new T.TorusGeometry(24, 2.4, 6, 40),
      gDot = new T.SphereGeometry(4, 10, 8), gPole = new T.CylinderGeometry(0.7, 0.7, 26, 5), gFlag = new T.BufferGeometry();
    gFlag.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 12, -4, 0, 0, -8, 0]), 3)); gFlag.computeVertexNormals();
    this.scn.provinces.forEach(p => {
      const g = new T.Group(), y = this.at(p.x, p.y); g.position.set(p.x, y, p.y);
      const mat = new T.MeshLambertMaterial({ color: 0x888888, flatShading: true }), mat2 = new T.MeshLambertMaterial({ color: 0xdddddd, flatShading: true }), roofM = new T.MeshLambertMaterial({ color: 0x3a2c1c, flatShading: true });
      const base = new T.Mesh(gBase, mat); base.position.y = 3; const keep = new T.Mesh(gKeep, mat2); keep.position.y = 13; const roof = new T.Mesh(gRoof, roofM); roof.position.y = 24.5;
      const ring = new T.Mesh(gRing, new T.MeshBasicMaterial({ color: 0xffd84a })); ring.rotation.x = Math.PI / 2; ring.position.y = 2;
      const dot = new T.Mesh(gDot, new T.MeshBasicMaterial({ color: 0xffd84a })); dot.position.set(17, 9, 9);
      const pole = new T.Mesh(gPole, roofM); pole.position.set(-15, 13, 4);
      const flag = new T.Mesh(gFlag, new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); flag.position.set(-15, 26, 4);
      const cvs = document.createElement('canvas'); cvs.width = 256; cvs.height = 160;
      const tex = new T.CanvasTexture(cvs), spr = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); spr.position.y = 50; spr.renderOrder = 10;
      g.add(base, keep, roof, ring, dot, pole, flag, spr); this.scene.add(g);
      this.town[p.id] = { g: g, mat: mat, mat2: mat2, roofM: roofM, roof: roof, keep: keep, ring: ring, dot: dot, pole: pole, flag: flag, cvs: cvs, tex: tex, spr: spr, key: '' };
    });
  };
  M.label = function (t, troops, name, color) {
    const c = t.cvs.getContext('2d'); c.clearRect(0, 0, 256, 160);
    c.font = 'bold 62px Georgia,serif'; const tw = Math.max(84, c.measureText(troops).width + 44), x = 128 - tw / 2;
    c.fillStyle = color; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath();
    if (c.roundRect) c.roundRect(x, 6, tw, 76, 38); else c.rect(x, 6, tw, 76);
    c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(troops, 128, 47);
    c.font = 'bold 40px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",Georgia,serif'; c.lineWidth = 8; c.strokeStyle = 'rgba(255,248,225,.95)'; c.lineJoin = 'round';
    c.strokeText(name, 128, 122, 250); c.fillStyle = '#2a2118'; c.fillText(name, 128, 122, 250);
    t.tex.needsUpdate = true;
  };
  /* show the game as it stands */
  M.setState = function (game, sel, reach, target) {
    const T = this.T, s = game.s, me = s.player, own = game.ids.map(id => s.prov[id].owner).join(',');
    if (own !== this.key) { this.key = own; this.paint(game); }
    this.scn.provinces.forEach(p => {
      const t = this.town[p.id], st = s.prov[p.id], f = game.F[st.owner], cap = s.fac[st.owner].capital === p.id, name = W.nm(p);
      t.mat.color.set(f.color); t.mat2.color.set(f.color).lerp(new T.Color(0xffffff), 0.55); t.roofM.color.set(cap ? 0xd9a520 : 0x3a2c1c);
      const k = cap ? 1.35 : 1; t.keep.scale.set(k, k, k); t.keep.position.y = 6 + 7 * k; t.roof.scale.set(k, k, k); t.roof.position.y = 6 + 14 * k + 4.5 * k;
      const isSel = p.id === sel, r = reach.indexOf(p.id) >= 0;
      t.ring.visible = isSel || r; if (t.ring.visible) { t.ring.material.color.set(isSel ? 0xffd84a : st.owner !== me ? 0xff4a3a : 0xffffff); const rs = p.id === target ? 1.25 : 1; t.ring.scale.set(rs, rs, rs); }
      t.dot.visible = st.owner === me && game.maxSend(p.id) > 0 && !s.over;
      t.pole.visible = t.flag.visible = game.gensAt(p.id).length > 0;
      const key = st.troops + '|' + name + '|' + f.color + '|' + cap;
      if (key !== t.key) { t.key = key; this.label(t, (cap ? '★ ' : '') + st.troops, name, f.color); }
    });
    // paths the chosen army can take
    this.pool.forEach(m => { m.visible = false; });
    if (sel) reach.forEach((id, i) => {
      let m = this.pool[i]; if (!m) { m = this.pool[i] = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: 0.85 })); this.scene.add(m); }
      const a = this.P(sel), b = this.P(id), len = Math.hypot(b.x - a.x, b.y - a.y); let top = 0;
      for (let q = 0; q <= 10; q++) top = Math.max(top, this.at(a.x + (b.x - a.x) * q / 10, a.y + (b.y - a.y) * q / 10));
      m.visible = true; m.material.color.set(s.prov[id].owner !== me ? 0xd8372b : 0xffffff);
      m.scale.set(Math.max(1, len - 50), 1.5, id === target ? 9 : 5); m.position.set((a.x + b.x) / 2, top + 4, (a.y + b.y) / 2); m.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x);
    });
    this.draw();
  };

  /* ---- camera ---- */
  M.resize = function (w, h, dpr) {
    this.w = w; this.h = h; this.r.setPixelRatio(Math.min(dpr, 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const t = Math.tan(FOV * Math.PI / 360);
    this.maxD = Math.min(3200, Math.max(this.scn.map.w / (2 * t * this.cam.aspect) * 1.04, this.scn.map.h * Math.sin(PITCH) / (2 * t) * 1.22));
    this.d = Math.min(this.d, this.maxD); this.draw();
  };
  M.place = function () {
    const m = this.scn.map; this.d = Math.max(260, Math.min(this.maxD, this.d));
    this.tx = Math.max(0, Math.min(m.w, this.tx)); this.tz = Math.max(0, Math.min(m.h, this.tz));
    this.cam.position.set(this.tx, this.d * Math.sin(PITCH), this.tz + this.d * Math.cos(PITCH)); this.cam.lookAt(this.tx, 0, this.tz);
    const k = Math.max(0.75, Math.min(2.6, this.d / 620)); for (const id in this.town) this.town[id].spr.scale.set(58 * k, 36 * k, 1);
  };
  M.focus = function (x, y, d) { this.tx = x; this.tz = y; if (d) this.d = d; this.draw(); };
  M.fitAll = function () { this.focus(this.scn.map.w / 2, this.scn.map.h / 2 + 55, this.maxD); };
  M.pan = function (dx, dy) { const u = 2 * this.d * Math.tan(FOV * Math.PI / 360) / this.h; this.tx -= dx * u; this.tz -= dy * u / Math.sin(PITCH); this.draw(); };
  M.zoom = function (f) { this.d /= f; this.draw(); };
  M.pick = function (sx, sy) {                        // which province is under a tap
    const T = this.T; this.place(); this.cam.updateMatrixWorld();
    const v = new T.Vector3(sx / this.w * 2 - 1, -(sy / this.h) * 2 + 1, 0.5).unproject(this.cam).sub(this.cam.position).normalize();
    let hit = null, best = 1e9;
    this.scn.provinces.forEach(p => {                 // nearest town to the line of sight, measured at the tower's middle
      const y = this.at(p.x, p.y) + 14, t = (y - this.cam.position.y) / v.y, x = this.cam.position.x + v.x * t, z = this.cam.position.z + v.z * t, q = Math.hypot(p.x - x, p.y - z);
      if (q < best) { best = q; hit = p.id; }
    });
    return best < Math.max(34, this.d * 0.055) ? hit : null;
  };
  M.flash = function (ev, color) {                    // an army on the march
    const T = this.T; if (!this.ball) { this.ball = new T.Mesh(new T.SphereGeometry(7, 14, 10), new T.MeshBasicMaterial()); this.scene.add(this.ball); }
    this.ball.material.color.set(color); this.anim = { a: this.P(ev.from), b: this.P(ev.to), t0: performance.now() }; this.draw();
  };
  M.draw = function () {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0; this.place();
      if (this.ball) {
        const an = this.anim; this.ball.visible = !!an;
        if (an) { const t = Math.min(1, (performance.now() - an.t0) / 650), x = an.a.x + (an.b.x - an.a.x) * t, z = an.a.y + (an.b.y - an.a.y) * t; this.ball.position.set(x, this.at(x, z) + 24 + Math.sin(t * Math.PI) * 30, z); if (t >= 1) this.anim = null; }
      }
      this.r.render(this.scene, this.cam);
      if (this.anim || (this.ball && this.ball.visible)) this.draw();
    });
  };
  W.Map3D = Map3D;
})();
