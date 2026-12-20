/* Warfare — the map as a war table. An ink-and-wash map on parchment lies on a dark lacquered table under lamplight;
   every province is a lacquered pagoda piece with its troops stacked beside it as counters. The map itself is drawn sharp with
   vector strokes onto one large picture, and names and numbers are drawn flat above the 3D scene. Uses three.js (lib/three.min.js).
   If the device can't do 3D, ok stays false and the game falls back to the flat map. */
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
  function Map3D(canvas, labels, scn) {
    const T = window.THREE; this.ok = false; if (!T) return;
    try { this.r = new T.WebGLRenderer({ canvas: canvas, antialias: true }); } catch (e) { return; }
    this.T = T; this.scn = scn; this.cv = canvas; this.lb = labels; this.lc = labels.getContext('2d'); this.ok = true;
    this.small = Math.min(window.innerWidth, window.innerHeight) < 520;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap; this.r.shadowMap.autoUpdate = false;
    const sc = this.scene = new T.Scene(), m = scn.map; sc.background = new T.Color(0x0b0807);
    this.cam = new T.PerspectiveCamera(FOV, 1, 10, 9000);
    sc.add(new T.HemisphereLight(0xfff1dc, 0x2a1c18, 0.62));
    const sun = this.sun = new T.DirectionalLight(0xffe0b0, 0.6); sun.position.set(m.w / 2 - 380, 720, m.h / 2 + 300); sun.target.position.set(m.w / 2, 0, m.h / 2); sc.add(sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(this.small ? 1024 : 2048, this.small ? 1024 : 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0008;
    const s = sun.shadow.camera; s.left = -640; s.right = 640; s.top = 640; s.bottom = -640; s.near = 100; s.far = 2200; sc.add(sun);
    this.tx = m.w / 2; this.tz = m.h / 2; this.d = 700; this.maxD = 2000; this.w = 1; this.h = 1; this.dpr = 1;
    this.table(); this.chart(); this.towns(); this.glow(); this.army(); this.fx();
    this.paths = new T.Group(); sc.add(this.paths);
    this.key = ''; this.selKey = ''; this.armyKey = ''; this.anim = null; this.game = null; this.ownOv = null; this.goal = null; this.floats = []; this.parts = []; this.arcs = []; this.shake = 0; this.now = 0; this.reach = [];
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { this.key = ''; if (this.game) this.setState(this.game, this.sel, this.reach || [], this.target); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); else if (this.game) this.draw(); });
  }
  const M = Map3D.prototype;
  M.P = function (id) { return this.scn.provinces.find(p => p.id === id); };
  M.at = function () { return TOP; };
  M.own = function (id) { return this.ownOv ? this.ownOv[id] : this.game.s.prov[id].owner; };

  /* ---- the table and the map lying on it ---- */
  M.table = function () {
    const T = this.T, m = this.scn.map, c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#2a1710'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) { const y = hash(i, 1) * 512, a = 0.05 + hash(i, 2) * 0.12; g.strokeStyle = hash(i, 3) > 0.5 ? 'rgba(90,52,30,' + a + ')' : 'rgba(10,5,3,' + a + ')'; g.lineWidth = 0.6 + hash(i, 4) * 2.4; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 70 + i) * 4); g.stroke(); }
    const tex = new T.CanvasTexture(c); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(9, 9);
    const top = new T.Mesh(new T.PlaneGeometry(7000, 7000), new T.MeshLambertMaterial({ map: tex })); top.rotation.x = -Math.PI / 2; top.position.set(m.w / 2, 0, m.h / 2); top.receiveShadow = true; this.scene.add(top);
    const board = new T.Mesh(new T.BoxGeometry(m.w + 70, TOP - 0.3, m.h + 70), new T.MeshPhongMaterial({ color: 0x3a120e, specular: 0x5a3a2a, shininess: 50 })); board.position.set(m.w / 2, (TOP - 0.3) / 2, m.h / 2); board.castShadow = true; board.receiveShadow = true; this.scene.add(board);
    const gold = new T.MeshPhongMaterial({ color: 0xd9a93a, specular: 0xfff0c0, shininess: 90, emissive: 0x2a1c00 });
    [[m.w / 2, -24, m.w + 60, 7], [m.w / 2, m.h + 24, m.w + 60, 7], [-24, m.h / 2, 7, m.h + 60], [m.w + 24, m.h / 2, 7, m.h + 60]].forEach(q => { const b = new T.Mesh(new T.BoxGeometry(q[2], 1.6, q[3]), gold); b.position.set(q[0], TOP + 0.3, q[1]); this.scene.add(b); });
  };
  M.chart = function () {
    const T = this.T, m = this.scn.map, big = this.r.capabilities.maxTextureSize >= 4096 && !this.small ? 4096 : this.r.capabilities.maxTextureSize >= 4096 && (navigator.deviceMemory === undefined || navigator.deviceMemory >= 4) ? 4096 : 2048;
    this.S = big / m.w; const mk = () => { const c = document.createElement('canvas'); c.width = big; c.height = Math.round(m.h * this.S); return c; };
    this.pic = mk(); this.paper = mk(); this.ink = mk();
    this.tex = new T.CanvasTexture(this.pic); this.tex.anisotropy = this.r.capabilities.getMaxAnisotropy();
    const mesh = new T.Mesh(new T.PlaneGeometry(m.w, m.h), new T.MeshLambertMaterial({ map: this.tex })); mesh.rotation.x = -Math.PI / 2; mesh.position.set(m.w / 2, TOP, m.h / 2); mesh.receiveShadow = true; this.scene.add(mesh);
    const ps = this.scn.provinces, box = [[-40, -40], [m.w + 40, -40], [m.w + 40, m.h + 40], [-40, m.h + 40]];
    this.cells = ps.map(p => { let poly = box; ps.forEach(q => { if (q !== p && poly.length) poly = clipHalf(poly, p, q); }); return poly; });   // each province's own ground: nearer to it than to any other
    this.drawPaper(); this.drawInk();
  };
  M.landPath = function (g) { const S = this.S, L = (this.scn.decor || {}).land; g.beginPath(); if (!L) { g.rect(0, 0, g.canvas.width, g.canvas.height); return; } L.forEach((p, i) => i ? g.lineTo(p[0] * S, p[1] * S) : g.moveTo(p[0] * S, p[1] * S)); g.closePath(); };
  M.drawPaper = function () {                           // sea, waves, and the bare parchment of the land
    const g = this.paper.getContext('2d'), S = this.S, w = this.paper.width, h = this.paper.height;
    const sea = g.createLinearGradient(0, 0, w, h); sea.addColorStop(0, '#1c2f4a'); sea.addColorStop(1, '#16263c'); g.fillStyle = sea; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(190,214,226,.13)'; g.lineWidth = 1.1 * S;                                   // wave scales
    const R = 13 * S; for (let j = 0, y = 0; y < h + R; y += R * 0.5, j++) for (let x = (j % 2) * R; x < w + R; x += R * 2) { g.beginPath(); g.arc(x, y, R, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(x, y, R * 0.55, Math.PI, 0); g.stroke(); }
    g.lineJoin = 'round'; [[30, .07], [20, .1], [11, .16], [5, .28]].forEach(q => { this.landPath(g); g.strokeStyle = 'rgba(214,232,240,' + q[1] + ')'; g.lineWidth = q[0] * 2 * S; g.stroke(); });   // pale water along the coast
    g.save(); this.landPath(g); g.clip();
    g.fillStyle = '#e8d6ad'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = hash(i, 11) * w, y = hash(i, 12) * h, r = (60 + hash(i, 13) * 200) * S, rg = g.createRadialGradient(x, y, 0, x, y, r); const dark = hash(i, 14) > 0.5; rg.addColorStop(0, dark ? 'rgba(150,110,60,.16)' : 'rgba(255,246,220,.2)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d'), gi = gx.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) { const v = 128 + (hash(i % 256, i >> 8) - 0.5) * 110; gi.data[i * 4] = gi.data[i * 4 + 1] = gi.data[i * 4 + 2] = v; gi.data[i * 4 + 3] = 255; } gx.putImageData(gi, 0, 0);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.3; g.fillStyle = g.createPattern(gc, 'repeat'); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.restore();
  };
  M.drawInk = function () {                             // everything drawn in ink that never changes: coast, rivers, roads, mountains, woods, town marks
    const g = this.ink.getContext('2d'), S = this.S, scn = this.scn, D = scn.decor || {}, ps = scn.provinces, INK = '#2b1d14';
    g.lineCap = g.lineJoin = 'round';
    const path = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] * S, p[1] * S) : g.moveTo(p[0] * S, p[1] * S)); };
    (D.rivers || []).forEach(r => { path(r); g.strokeStyle = '#23405f'; g.lineWidth = 8 * S; g.stroke(); g.strokeStyle = '#6f9cc0'; g.lineWidth = 4.6 * S; g.stroke(); g.strokeStyle = 'rgba(225,240,248,.7)'; g.lineWidth = 1.2 * S; g.stroke(); });
    scn.links.forEach(l => { const a = this.P(l[0]), b = this.P(l[1]); path([[a.x, a.y], [b.x, b.y]]); g.setLineDash([1.2 * S, 6 * S]); g.strokeStyle = '#7a2e1c'; g.lineWidth = 2.6 * S; g.stroke(); g.setLineDash([]); });
    const links = scn.links.map(l => [this.P(l[0]), this.P(l[1])]), marks = [];
    for (let y = 14; y < scn.map.h - 10; y += 17) for (let x = 14; x < scn.map.w - 10; x += 21) {
      const jx = x + ((y / 17 | 0) % 2) * 10 + (hash(x, y) - 0.5) * 12, jy = y + (hash(y, x) - 0.5) * 9; if (D.land && !inside([jx, jy], D.land)) continue;
      let near = 1e9, mw = Math.max(0, (300 - jx) / 300) * 0.5; ps.forEach(p => { const q = Math.hypot(p.x - jx, p.y - jy); near = Math.min(near, q); const wg = p.terrain === 'mountain' ? 1 : p.terrain === 'hills' ? 0.45 : 0; if (wg) mw += wg * Math.exp(-q * q / 9500); });
      let rd = 1e9; (D.rivers || []).forEach(r => { for (let a = 1; a < r.length; a++) rd = Math.min(rd, segDist(jx, jy, r[a - 1], r[a])); }); let ld = 1e9; links.forEach(l => { ld = Math.min(ld, segDist(jx, jy, [l[0].x, l[0].y], [l[1].x, l[1].y])); });
      if (near < 44 || rd < 12 || ld < 10) continue; mw = Math.min(1.2, mw) * (0.35 + 0.95 * noise(jx / 70, jy / 70));
      if (mw > 0.5 && hash(jx * 1.3, jy) < 0.62) marks.push([jx, jy, 'm', 6.5 + mw * 7 + hash(jx, jy * 2) * 3]);
      else if (mw > 0.26 && hash(jx * 1.3, jy) < 0.3) marks.push([jx, jy, 'h', 6 + hash(jx, jy * 2) * 3]);
      else if (noise(jx / 48 + 20, jy / 48 + 7) > 0.66 && hash(jx * 2.1, jy * 1.7) < 0.55) marks.push([jx, jy, 't', 3.4 + hash(jx, jy * 3) * 1.6]);
    }
    marks.sort((a, b) => a[1] - b[1]).forEach(q => {
      const x = q[0] * S, y = q[1] * S, z = q[3] * S;
      if (q[2] === 'm') {                               // a peak in the old manner: a lit face, a shaded face, a cap of snow
        g.beginPath(); g.moveTo(x - z, y + z * 0.5); g.lineTo(x - z * 0.15, y - z * 0.75); g.lineTo(x + z * 0.1, y - z * 0.55); g.lineTo(x + z, y + z * 0.5); g.closePath(); g.fillStyle = '#d8c69c'; g.fill();
        g.beginPath(); g.moveTo(x - z * 0.15, y - z * 0.75); g.lineTo(x + z * 0.1, y - z * 0.55); g.lineTo(x + z, y + z * 0.5); g.lineTo(x + z * 0.2, y + z * 0.5); g.lineTo(x + z * 0.05, y - z * 0.1); g.closePath(); g.fillStyle = 'rgba(70,58,62,.62)'; g.fill();
        if (z > 11.5 * S) { g.beginPath(); g.moveTo(x - z * 0.38, y - z * 0.32); g.lineTo(x - z * 0.15, y - z * 0.75); g.lineTo(x + z * 0.1, y - z * 0.55); g.lineTo(x + z * 0.3, y - z * 0.26); g.lineTo(x + z * 0.08, y - z * 0.36); g.lineTo(x - z * 0.08, y - z * 0.22); g.closePath(); g.fillStyle = '#f7f2e6'; g.fill(); }
        g.beginPath(); g.moveTo(x - z, y + z * 0.5); g.lineTo(x - z * 0.15, y - z * 0.75); g.lineTo(x + z * 0.1, y - z * 0.55); g.lineTo(x + z, y + z * 0.5); g.strokeStyle = INK; g.lineWidth = 0.9 * S; g.stroke();
        g.lineWidth = 0.5 * S; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x - z * (0.2 + k * 0.17), y + z * (0.5 - k * 0.02)); g.lineTo(x - z * (0.12 + k * 0.1), y - z * (0.1 - k * 0.12)); g.stroke(); }
      } else if (q[2] === 'h') { g.beginPath(); g.moveTo(x - z, y + z * 0.3); g.quadraticCurveTo(x, y - z * 0.9, x + z, y + z * 0.3); g.fillStyle = 'rgba(150,140,96,.45)'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1 * S; g.stroke(); }
      else { g.fillStyle = '#3d5a36'; g.strokeStyle = INK; g.lineWidth = 0.6 * S; [[0, 0], [z * 1.3, z * 0.5], [-z * 1.2, z * 0.6]].forEach(o => { g.beginPath(); g.arc(x + o[0], y + o[1] - z, z, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x + o[0], y + o[1]); g.lineTo(x + o[0], y + o[1] + z * 0.8); g.stroke(); }); }
    });
    this.landPath(g); g.strokeStyle = INK; g.lineWidth = 2.2 * S; g.stroke();
    ps.forEach(p => { const x = p.x * S, y = p.y * S; g.beginPath(); g.arc(x, y, 21 * S, 0, 7); g.fillStyle = 'rgba(232,214,173,.9)'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.1 * S; g.stroke(); g.beginPath(); g.arc(x, y, 18.4 * S, 0, 7); g.lineWidth = 0.5 * S; g.stroke(); });
    const m = scn.map, cx = (m.w - 78) * S, cy = (m.h - 70) * S, r = 34 * S;                             // a compass in the corner of the sea
    g.strokeStyle = 'rgba(232,206,140,.8)'; g.fillStyle = 'rgba(232,206,140,.8)'; g.lineWidth = 1 * S; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, r * 0.78, 0, 7); g.stroke();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, l = k % 2 ? r * 0.6 : r * 1.25; g.beginPath(); g.moveTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.lineTo(cx + Math.cos(a + 1.57) * r * 0.13, cy + Math.sin(a + 1.57) * r * 0.13); g.lineTo(cx + Math.cos(a - 1.57) * r * 0.13, cy + Math.sin(a - 1.57) * r * 0.13); g.closePath(); if (k % 2) g.stroke(); else g.fill(); }
    g.font = '700 ' + 15 * S + 'px "Noto Serif KR",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('北', cx, cy - r * 1.62);
  };
  M.paint = function (game) {                           // parchment, then a wash of each side's colour over its lands, then the ink
    const g = this.pic.getContext('2d'), S = this.S, ps = this.scn.provinces, own = ps.map(p => this.own(p.id));
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.paper, 0, 0);
    g.save(); this.landPath(g); g.clip(); g.lineJoin = 'round';
    const cell = i => { g.beginPath(); this.cells[i].forEach((p, k) => k ? g.lineTo(p[0] * S, p[1] * S) : g.moveTo(p[0] * S, p[1] * S)); g.closePath(); };
    const T = this.T, wash = f => { const c = new T.Color(f.color), h = {}; c.getHSL(h); if (!f.neutral) c.setHSL(h.h, Math.min(0.62, h.s * 1.25), 0.46); return '#' + c.getHexString(); };   // richer than the piece colours, so the wash reads on parchment
    ps.forEach((p, i) => { const f = game.F[own[i]]; cell(i); g.fillStyle = wash(f); g.globalAlpha = f.neutral ? 0.2 : 0.46; g.fill(); });
    ps.forEach((p, i) => { const f = game.F[own[i]]; g.save(); cell(i); g.clip(); g.strokeStyle = wash(f); g.globalAlpha = f.neutral ? 0.25 : 0.55; g.lineWidth = 16 * S; g.stroke(); g.restore(); });   // the wash pools darker at each edge
    g.globalAlpha = 1;
    const eq = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.5, edges = [];                // shared edges between neighbouring provinces
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const A = this.cells[i], B = this.cells[j];
      for (let a = 0; a < A.length; a++) { const p = A[a], q = A[(a + 1) % A.length]; for (let b = 0; b < B.length; b++) { const u = B[b], v = B[(b + 1) % B.length]; if (eq(p, v) && eq(q, u)) edges.push([p, q, own[i] !== own[j]]); } } }
    edges.forEach(e => { g.beginPath(); g.moveTo(e[0][0] * S, e[0][1] * S); g.lineTo(e[1][0] * S, e[1][1] * S); if (e[2]) { g.setLineDash([]); g.strokeStyle = 'rgba(248,236,200,.75)'; g.lineWidth = 5 * S; g.stroke(); g.strokeStyle = '#2b1d14'; g.lineWidth = 2.2 * S; g.stroke(); } else { g.setLineDash([2 * S, 4 * S]); g.strokeStyle = 'rgba(43,29,20,.45)'; g.lineWidth = 1 * S; g.stroke(); } });
    g.setLineDash([]); g.restore();
    g.drawImage(this.ink, 0, 0); this.tex.needsUpdate = true;
  };

  /* ---- the pieces: a lacquered pagoda for each province ---- */
  M.towns = function () {
    const T = this.T; this.town = {};
    const cream = new T.MeshPhongMaterial({ color: 0xf2e6cc, specular: 0x554433, shininess: 20 }), wood = new T.MeshPhongMaterial({ color: 0x2a1a14, specular: 0x443322, shininess: 30 }),
      gold = new T.MeshPhongMaterial({ color: 0xe0b040, specular: 0xfff2c8, shininess: 90, emissive: 0x3d2800 });
    const gBase = new T.CylinderGeometry(16, 17.5, 3, 40), gRim = new T.TorusGeometry(16.4, 0.8, 8, 48), gPole = new T.CylinderGeometry(0.45, 0.45, 22, 6), gBall = new T.SphereGeometry(1.5, 12, 8);
    const roofG = (r, h) => { const pts = [[r * 1.04, -0.5], [r, 0], [r * 0.62, h * 0.16], [r * 0.33, h * 0.44], [r * 0.14, h * 0.8], [0.01, h]].map(p => new T.Vector2(p[0], p[1])); const g = new T.LatheGeometry(pts, 4); g.rotateY(Math.PI / 4); return g; };   // a four-sided roof with an upswept curve
    const flagG = new T.PlaneGeometry(5, 12); flagG.translate(2.8, -6, 0);
    const mk = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; return o; };
    this.scn.provinces.forEach(p => {
      const g = new T.Group(); g.position.set(p.x, TOP, p.y);
      const lac = new T.MeshPhongMaterial({ color: 0x888888, specular: 0x999999, shininess: 60 }), roofM = new T.MeshPhongMaterial({ color: 0x888888, specular: 0x333333, shininess: 18, flatShading: true }), trim = new T.MeshPhongMaterial({ color: 0x888888, specular: 0x444444, shininess: 30 });
      g.add(mk(gBase, lac, 0, 1.5, 0)); const rim = mk(gRim, gold, 0, 3, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
      const tower = new T.Group(); g.add(tower);
      const build = tiers => {
        while (tower.children.length) tower.remove(tower.children[0]);
        let yy = 3;
        for (let i = 0; i < tiers; i++) {
          const wd = 13 - i * 3, bh = 4.6; tower.add(mk(new T.BoxGeometry(wd, bh, wd), cream, 0, yy + bh / 2, 0)); tower.add(mk(new T.BoxGeometry(wd + 0.6, 1.1, wd + 0.6), trim, 0, yy + 0.55, 0)); yy += bh;
          const last = i === tiers - 1; tower.add(mk(roofG(wd * 0.98, last ? 7.5 : 3.6), roofM, 0, yy, 0)); yy += last ? 7.5 : 2.3;
        }
        tower.add(mk(gBall, gold, 0, yy + 1, 0)); return yy + 2;
      };
      const gpole = mk(gPole, wood, -13.5, 14, 8), gflag = mk(flagG, new T.MeshLambertMaterial({ color: 0xfff6e0, side: T.DoubleSide, emissive: 0x443322 }), -13.5, 24.5, 8);
      const ring = new T.Mesh(new T.TorusGeometry(22, 1.3, 8, 56), new T.MeshBasicMaterial({ color: 0xf5c451 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.6;
      g.add(gpole, gflag, ring); this.scene.add(g);
      this.town[p.id] = { g: g, lac: lac, roofM: roofM, trim: trim, flag: gflag, gpole: gpole, gflag: gflag, ring: ring, build: build, tiers: 0, top: 30, k: 1 };
    });
  };
  M.glow = function () {
    const T = this.T, c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), rg = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.4, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, 128, 128);
    const m = new T.Mesh(new T.PlaneGeometry(110, 110), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0xf5c451, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7 }));
    m.rotation.x = -Math.PI / 2; m.visible = false; this.halo = m; this.scene.add(m);
  };
  /* troops are counters stacked beside the piece, one for every thousand (twelve at most); a marching army is a stack under a banner */
  M.army = function () {
    const T = this.T; this.pawn = new T.CylinderGeometry(4.3, 4.3, 1.5, 20);
    const n = this.scn.provinces.length * 12, mat = () => new T.MeshPhongMaterial({ color: 0xffffff, specular: 0xffffff, shininess: 70 });
    this.troopsM = new T.InstancedMesh(this.pawn, mat(), n); this.troopsM.castShadow = true; this.troopsM.receiveShadow = true; this.troopsM.count = 0; this.troopsM.frustumCulled = false; this.scene.add(this.troopsM);
    this.squadMat = mat(); this.squad = new T.InstancedMesh(this.pawn, this.squadMat, 8); this.squad.castShadow = true; this.squad.count = 0; this.squad.frustumCulled = false; this.scene.add(this.squad);
    const b = this.banner = new T.Group(), pole = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 30, 6), new T.MeshLambertMaterial({ color: 0x2a1a14 })); pole.position.y = 15;
    const fg = new T.PlaneGeometry(8, 16); fg.translate(4.4, -8, 0); this.bflag = new T.Mesh(fg, new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); this.bflag.position.y = 30;
    b.add(pole, this.bflag); b.visible = false; this.scene.add(b);
  };
  M.muster = function (game) {
    const T = this.T, s = game.s, o = new T.Object3D(), c = new T.Color(); let i = 0;
    this.scn.provinces.forEach(p => {
      const st = s.prov[p.id], t = this.town[p.id], n = Math.min(12, st.troops), k = t.k; c.set(game.F[this.own(p.id)].color).lerp(new T.Color(0xffffff), 0.18);
      for (let q = 0; q < n; q++) { o.position.set(p.x + 17 * k + (q >= 6 ? 9.4 : 0), TOP + 0.75 + (q % 6) * 1.6, p.y + 10 * k); o.rotation.y = q * 0.7; o.updateMatrix(); this.troopsM.setMatrixAt(i, o.matrix); this.troopsM.setColorAt(i, c); i++; }
    });
    this.troopsM.count = i; this.troopsM.instanceMatrix.needsUpdate = true; if (this.troopsM.instanceColor) this.troopsM.instanceColor.needsUpdate = true; this.r.shadowMap.needsUpdate = true;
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
    if (own !== this.key) { this.key = own; this.paint(game); }
    const ak = own + '|' + game.ids.map(id => Math.min(12, s.prov[id].troops)).join(',');
    this.scn.provinces.forEach(p => {
      const t = this.town[p.id], f = game.F[this.own(p.id)], cap = s.fac[this.own(p.id)].capital === p.id, tiers = cap ? 3 : 2;
      t.lac.color.set(f.color).multiplyScalar(0.85); t.trim.color.set(f.color); t.roofM.color.set(cap ? '#c9972a' : f.color).lerp(new T.Color(cap ? 0xc9972a : 0x20212a), cap ? 0 : 0.45);
      if (tiers !== t.tiers) { t.tiers = tiers; const k = cap ? 1.3 : 1; t.top = (t.build(tiers) + 4) * k; t.g.scale.set(k, k, k); t.k = k; this.armyKey = ''; this.r.shadowMap.needsUpdate = true; }
      const isSel = p.id === sel, r = reach.indexOf(p.id) >= 0;
      t.ring.visible = isSel || r; if (t.ring.visible) t.ring.material.color.set(isSel ? 0xf5c451 : this.own(p.id) !== me ? 0xff5544 : 0xffffff);
      t.gpole.visible = t.gflag.visible = game.gensAt(p.id).length > 0;
    });
    if (ak !== this.armyKey) { this.armyKey = ak; this.muster(game); }
    const sp = sel && this.P(sel); this.halo.visible = !!sp; if (sp) this.halo.position.set(sp.x, TOP + 0.4, sp.y);
    const key = sel + '|' + reach.join(',') + '|' + target + '|' + own;   // the roads the chosen army can take, as arcs over the table
    if (key !== this.selKey) {
      this.selKey = key; while (this.paths.children.length) { const o = this.paths.children[0]; this.paths.remove(o); o.geometry.dispose(); } this.arcs = [];
      if (sel) reach.forEach(id => {
        const a = this.P(sel), b = this.P(id), foe = this.own(id) !== me, len = Math.hypot(b.x - a.x, b.y - a.y);
        const cv = new T.QuadraticBezierCurve3(new T.Vector3(a.x, TOP + 6, a.y), new T.Vector3((a.x + b.x) / 2, TOP + 18 + len * 0.22, (a.y + b.y) / 2), new T.Vector3(b.x, TOP + 6, b.y));
        const mat = new T.MeshBasicMaterial({ color: foe ? 0xff5544 : 0xfff0c0, transparent: true, opacity: id === target ? 1 : 0.6 });
        this.paths.add(new T.Mesh(new T.TubeGeometry(cv, 24, id === target ? 2 : 1.1, 6), mat));
        const p1 = cv.getPoint(0.88), p2 = cv.getPoint(0.96), head = new T.Mesh(new T.ConeGeometry(id === target ? 5 : 3.6, 11, 8), mat); head.position.copy(p2); head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p2.clone().sub(p1).normalize()); this.paths.add(head);
        for (let q = 0; q < 3; q++) { const bead = new T.Mesh(new T.SphereGeometry(id === target ? 3 : 2.2, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff })); this.paths.add(bead); this.arcs.push({ cv: cv, bead: bead, ph: q / 3 }); }
      });
    }
    this.draw();
  };

  /* ---- camera ---- */
  M.resize = function (w, h, dpr) {
    this.w = w; this.h = h; this.dpr = Math.min(dpr, 2); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.lb.width = Math.round(w * this.dpr); this.lb.height = Math.round(h * this.dpr);
    const t = Math.tan(FOV * Math.PI / 360);
    this.maxD = Math.min(3800, Math.max(this.scn.map.w / (2 * t * this.cam.aspect) * 1.08, this.scn.map.h * Math.sin(PITCH) / (2 * t) * 1.2));
    this.d = Math.min(this.d, this.maxD); this.r.shadowMap.needsUpdate = true; this.draw();
  };
  M.place = function () {
    const m = this.scn.map; this.d = Math.max(300, Math.min(this.maxD, this.d));
    this.tx = Math.max(0, Math.min(m.w, this.tx)); this.tz = Math.max(0, Math.min(m.h, this.tz));
    const sh = this.shake > 0 ? Math.sin(this.now * 70) * this.shake * 9 : 0;
    this.cam.position.set(this.tx + sh, this.d * Math.sin(PITCH), this.tz + this.d * Math.cos(PITCH)); this.cam.lookAt(this.tx + sh, 0, this.tz); this.cam.updateMatrixWorld();
  };
  M.focus = function (x, y, d) { this.goal = null; this.tx = x; this.tz = y; if (d) this.d = d; this.draw(); };
  M.glide = function (x, y, d) { this.goal = { x: x, z: y, d: d || this.d }; this.draw(); };   // ease the camera over
  M.sees = function (id) { const p = this.P(id), v = new this.T.Vector3(p.x, 10, p.y).project(this.cam); return Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.75; };
  M.fitAll = function () { this.glide(this.scn.map.w / 2, this.scn.map.h / 2 + 20, this.maxD); };
  M.pan = function (dx, dy) { this.goal = null; const u = 2 * this.d * Math.tan(FOV * Math.PI / 360) / this.h; this.tx -= dx * u; this.tz -= dy * u / Math.sin(PITCH); this.draw(); };
  M.zoom = function (f) { this.goal = null; this.d /= f; this.draw(); };
  M.scale = function () { return Math.max(this.w > 700 ? 0.95 : 0.7, Math.min(1.35, 640 / this.d)); };
  M.pick = function (sx, sy) {                        // which province is under a tap: its label first, then the nearest piece on screen
    const T = this.T, v = new T.Vector3(); this.place();
    const k = this.scale(), reach = Math.max(30, 26 * k);
    let hit = null, best = 1e9;
    (this.rects || []).forEach(q => { if (sx > q.x - 4 && sx < q.x + q.w + 4 && sy > q.y - 3 && sy < q.y + q.h + 2) hit = q.id; });
    if (hit) return hit;
    this.scn.provinces.forEach(p => {
      const t = this.town[p.id];
      v.set(p.x, TOP, p.y).project(this.cam); if (v.z > 1) return; const ax = (v.x + 1) / 2 * this.w, ay = (1 - v.y) / 2 * this.h;
      v.set(p.x, TOP + t.top, p.y).project(this.cam); const bx = (v.x + 1) / 2 * this.w, by = (1 - v.y) / 2 * this.h - 22 * k;
      const dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((sx - ax) * dx + (sy - ay) * dy) / (dx * dx + dy * dy || 1)));
      const q = Math.hypot((sx - ax - u * dx) * 0.8, sy - ay - u * dy);
      if (q < best) { best = q; hit = p.id; }
    });
    return best < reach ? hit : null;
  };
  /* an army on the march: a stack of counters under a banner hops along the road; a battle ends in sparks. ev.kind is move, win or lose */
  M.flash = function (ev, color, texts, done) {
    const a = this.P(ev.from), b = this.P(ev.to);
    this.squadMat.color.set(color).lerp(new this.T.Color(0xffffff), 0.2); this.bflag.material.color.set(color);
    this.anim = { a: a, b: b, kind: ev.kind, color: color, t0: this.now || performance.now() / 1000, dur: Math.max(0.75, Math.min(1.3, Math.hypot(b.x - a.x, b.y - a.y) / 150)), n: Math.max(2, Math.min(6, ev.n)), texts: texts || {}, done: done, hit: false, dustT: 0 };
    this.draw();
  };
  M.finish = function () { const an = this.anim; if (!an) return; this.anim = null; this.squad.count = 0; this.banner.visible = false; if (an.done) an.done(); this.draw(); };
  M.tick = function (t, dt) {
    const T = this.T; this.now = t;
    if (this.goal) { const g = this.goal, k = 1 - Math.exp(-dt * 7); this.tx += (g.x - this.tx) * k; this.tz += (g.z - this.tz) * k; this.d += (g.d - this.d) * k; if (Math.abs(g.x - this.tx) + Math.abs(g.z - this.tz) + Math.abs(g.d - this.d) < 1.5) this.goal = null; }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    this.sun.intensity = 0.6 + Math.sin(t * 7.3) * 0.012 + Math.sin(t * 2.1) * 0.02;                    // the lamp breathes
    for (const id in this.town) { const tw = this.town[id]; if (tw.gflag.visible) tw.gflag.rotation.y = Math.sin(t * 2.6 + tw.g.position.x * 0.05) * 0.35;
      if (tw.ring.visible) { const s = (id === this.target ? 1.2 : 1) * (1 + Math.sin(t * 4.5) * 0.05); tw.ring.scale.set(s, s, s); } }
    if (this.halo.visible) this.halo.material.opacity = 0.5 + Math.sin(t * 3) * 0.2;
    this.arcs.forEach(q => { q.bead.position.copy(q.cv.getPoint((t * 0.55 + q.ph) % 1)); });
    const an = this.anim;
    if (an) {
      const u = (t - an.t0) / an.dur, stop = an.kind === 'lose' ? 0.72 : an.kind === 'win' ? 0.84 : 0.9, dx = an.b.x - an.a.x, dz = an.b.y - an.a.y, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
      let f = u <= 1 ? 0.14 + (stop - 0.14) * u : an.kind === 'lose' ? stop - (stop - 0.2) * Math.min(1, (u - 1.25) / 0.6) : stop; if (u > 1 && u < 1.25) f = stop;
      const hop = u <= 1 ? Math.abs(Math.sin(u * Math.PI * 3)) * 13 : an.kind === 'lose' && u > 1.25 ? Math.abs(Math.sin((u - 1.25) / 0.6 * Math.PI * 2)) * 10 : 0, o = new T.Object3D(), cx = an.a.x + dx * f, cz = an.a.y + dz * f;
      for (let i = 0; i < an.n; i++) { o.position.set(cx, TOP + 0.75 + i * 1.6 + hop, cz); o.rotation.y = i * 0.7; o.updateMatrix(); this.squad.setMatrixAt(i, o.matrix); }
      this.squad.count = an.n; this.squad.instanceMatrix.needsUpdate = true; this.banner.visible = true; this.banner.position.set(cx, TOP + hop, cz); this.bflag.rotation.y = Math.sin(t * 8) * 0.35;
      if (hop < 1.2 && t - an.dustT > 0.12 && u < 2) { an.dustT = t; this.puff(this.dust, cx + (Math.random() - 0.5) * 8, TOP + 2, cz + (Math.random() - 0.5) * 8, 0, 4, 0, 0.5, 12, 0xe8d9b0); }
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
    const c = this.lc, game = this.game, T = this.T; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h); if (!game) return;
    const s = game.s, me = s.player, k = this.scale(), v = new T.Vector3(), css = getComputedStyle(document.documentElement);
    const disp = css.getPropertyValue('--display') || 'Georgia,serif', body = css.getPropertyValue('--body') || 'sans-serif';
    const proj = (x, y, z) => { v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z]; };
    const list = this.scn.provinces.map(p => { const t = this.town[p.id], a = proj(p.x, TOP + t.top, p.y), b = proj(p.x, TOP, p.y + 24 * t.k); return { p: p, x: a[0], y: a[1], z: a[2], by: b[1] }; })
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
      const name = W.nm(p), ny = Math.max(o.by, o.y + 16 * k); c.font = '700 ' + 13.5 * k + 'px ' + disp + ',' + body; c.lineWidth = 3.8 * k; c.strokeStyle = 'rgba(248,238,210,.95)'; c.strokeText(name, o.x, ny); c.fillStyle = '#23160e'; c.fillText(name, o.x, ny);
      const nw = Math.max(bw, c.measureText(name).width); this.rects.push({ id: p.id, x: o.x - nw / 2, y: y, w: nw, h: ny + 9 * k - y });
    });
    this.floats.forEach(f => {                         // losses rising off a battle
      const q = (this.now - f.t0) / 1.5; if (q < 0) return; const t = this.town[f.p.id], a = proj(f.p.x, TOP + t.top + 14, f.p.y); if (a[2] > 1) return;
      c.globalAlpha = Math.max(0, 1 - q * q); c.font = '900 ' + (f.big ? 30 : 17) * k + 'px ' + disp + ',' + body; const y = a[1] - (f.big ? 46 : 24) * k - q * 36 * k;
      c.lineWidth = 4.5 * k; c.strokeStyle = 'rgba(12,9,20,.95)'; c.strokeText(f.text, a[0], y); c.fillStyle = f.col; c.fillText(f.text, a[0], y); c.globalAlpha = 1;
    });
  };
  M.draw = function () { this.need = true; if (!this.running) this.start(); };
  M.start = function () {
    if (this.running) return; this.running = true; let last = 0;
    const step = now => {
      if (!this.running) return; this.raf = requestAnimationFrame(step);
      const busy = this.need || this.anim || this.parts.length || this.floats.length || this.goal || this.shake > 0 || this.shock.visible || this.arcs.length;
      if (!busy && now - last < 70) return;            // idle: a few pictures a second, enough for the lamp and the banners
      const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; this.need = false;
      this.tick(now / 1000, dt); this.place(); this.r.render(this.scene, this.cam); this.labels();
    };
    this.raf = requestAnimationFrame(step);
  };
  M.stop = function () { this.running = false; cancelAnimationFrame(this.raf); };
  W.Map3D = Map3D;
})();
