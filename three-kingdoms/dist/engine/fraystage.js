/* The open field, drawn. Every man of the battle in fray.js has a body: the ones near the lens are the full figures of battle3d.js,
   the rest are lighter ones that stride, thrust and gallop in the vertex shader, so hundreds can share the field.
   Nothing here decides anything. Headings from the rules (0 looks along +x) become rotations about the vertical. */
(function (W, T) {
  'use strict';
  if (!T) return;
  const { sin, cos, PI, abs, min, max, hypot, atan2, exp } = Math, K = W.fieldKit, { CLOTH, METAL, PLATE, trim, wood } = K, COAT = 4, clamp = (x, a, b) => max(a, min(b, x)), mix = K.mix, rand = K.rand, ease = K.ease;
  const turnOf = yaw => PI / 2 - yaw;
  // A tuft of dry grass: thin blades that lean apart.
  function blades() { const at = [], n = 9; for (let i = 0; i < n; i++) { const a = i * 2.4, r = .05 + .05 * rand(i), h = .2 + .26 * rand(i + 3), lean = .1 + .22 * rand(i + 7), w = .011, x = cos(a) * r, z = sin(a) * r, px = -sin(a) * w, pz = cos(a) * w, mx = x + cos(a) * lean * .35, mz = z + sin(a) * lean * .35, tx = x + cos(a) * lean, tz = z + sin(a) * lean; at.push(x - px, 0, z - pz, x + px, 0, z + pz, mx, h * .62, mz, mx - px * .7, h * .62, mz - pz * .7, mx + px * .7, h * .62, mz + pz * .7, tx, h, tz); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.computeVertexNormals(); return g; }

  /* ---- light bodies ---- */
  // Parts are built apart, each marked with the limb it belongs to, and joined into one shape.
  function join(parts) {
    const out = new T.BufferGeometry(), names = ['position', 'normal', 'color', 'uv', 'pigment'], data = Object.fromEntries(names.map(n => [n, []])), limb = [], index = []; let base = 0;
    for (const [mark, geo] of parts) { const n = geo.attributes.position.count; for (const k of names) data[k].push(...geo.attributes[k].array); for (let i = 0; i < n; i++) limb.push(mark); for (const i of geo.index.array) index.push(i + base); base += n; geo.dispose(); }
    for (const k of names) out.setAttribute(k, new T.Float32BufferAttribute(data[k], k === 'uv' ? 2 : k === 'pigment' ? 1 : 3)); out.setAttribute('limb', new T.Float32BufferAttribute(limb, 1)); out.setIndex(index); return out;
  }
  // limb: 0 body, 1 and 2 legs, 3 a shaft, 4-7 a horse's legs, 8 its neck, 9 a blade, 11 its tail
  function body(f, kind) {
    const part = (mark, make) => [mark, K.equipment(make)], pig = K.pigment[f.id] || trim, up = kind === 'horse' ? .62 : 0, dye = { wei: 0x202541, wu: 0x733b28, shu: 0x65898d }[f.id] || 0x835c37, plate = f.id === 'wei' ? 0x8c8c94 : 0xd6cdbf, parts = [];
    if (kind !== 'horse') for (const a of [-1, 1]) parts.push(part(a < 0 ? 1 : 2, ({ tube, box }) => { tube(CLOTH, 0x35303a, a * .11, .45, 0, .092, .07, .78, 6); box(CLOTH, 0x1e1a1c, a * .115, .05, .045, .12, .1, .27); }));
    parts.push(part(0, ({ tube, shell, ball, box }) => {
      shell(CLOTH, dye, [[.6 + up, .27, .21], [.8 + up, .235, .185], [1.02 + up, .19, .145]], 9);
      shell(PLATE, plate, [[.94 + up, .205, .16], [1.16 + up, .245, .17], [1.36 + up, .215, .145], [1.44 + up, .1, .09]], 9); shell(CLOTH, pig, [[.99 + up, .222, .178], [1.025 + up, .225, .18]], 9); box(CLOTH, pig, 0, 1.25 + up, -.172, .17, .16, .02, .06);
      for (const a of [-1, 1]) ball(PLATE, plate, a * .26, 1.36 + up, 0, .115, .085, .125, 0, 0, -a * .3);
      ball(CLOTH, 0xd8a67c, 0, 1.56 + up, .012, .092, .12, .1);
      if (kind === 'bow') { shell(CLOTH, 0xb79970, [[1.62 + up, .235, .235], [1.645 + up, .22, .22], [1.74 + up, .06, .06], [1.76 + up, .002, .002]], 11); tube(CLOTH, pig, 0, 1.665 + up, 0, .125, .15, .035, 9); }
      else { shell(METAL, 0x77797d, [[1.5 + up, .13, .125, -.02], [1.6 + up, .128, .14], [1.7 + up, .1, .11], [1.76 + up, .03, .035], [1.775 + up, .002, .002]], 9); ball(CLOTH, pig, 0, 1.85 + up, -.02, .038, .095, .045); }
      tube(CLOTH, dye, -.27, 1.2 + up, .09, .062, .055, .34, 5, .75);
      if (kind === 'foot') { tube(CLOTH, 0x473329, -.2, 1.06, .27, .3, .3, .045, 12, PI / 2); tube(CLOTH, pig, -.2, 1.06, .3, .12, .12, .02, 9, PI / 2); }
      if (kind === 'spear') { box(CLOTH, 0x473329, -.21, .98, .25, .38, .74, .05); box(CLOTH, pig, -.21, 1.05, .28, .15, .17, .02); }
      if (kind === 'bow') { for (const a of [-1, 1]) tube(CLOTH, 0x53321f, -.24, 1.2 + a * .36, .36 - .07, .012, .02, .74, 4, -a * .3); tube(CLOTH, 0x5b3a2a, .1, 1.2, -.24, .07, .06, .52, 6, .1, 0, -.4); for (let i = 0; i < 3; i++) box(CLOTH, 0xf0ece2, .2 + i * .02, 1.5, -.24 + i * .02, .03, .13, .03); tube(CLOTH, dye, .24, 1.24, .13, .06, .05, .4, 5, 1.1); }
      if (kind === 'horse') for (const a of [-1, 1]) { tube(CLOTH, 0x35303a, a * .27, 1.27, .1, .095, .08, .56, 6, -.62, 0, a * .3); tube(CLOTH, 0x1e1a1c, a * .35, .92, .17, .07, .055, .42, 6, .18); }
    }));
    if (kind === 'spear' || kind === 'horse') parts.push(part(3, ({ tube, ball, box }) => { const y = 1.12 + up; tube(CLOTH, dye, .27, y + .1, .0, .06, .05, .32, 5, .5); ball(CLOTH, 0xd8a67c, .28, y, .16, .05, .05, .06); tube(CLOTH, wood, .28, y, .52, .02, .023, 2.5, 5, PI / 2); tube(METAL, 0xf3fbff, .28, y, 1.93, .001, .055, .36, 4, PI / 2); box(CLOTH, 0xcd2117, .28, y - .04, 1.7, .05, .09, .05); }));
    if (kind === 'foot') parts.push(part(9, ({ tube, box, ball }) => { tube(CLOTH, dye, .27, 1.2, .04, .062, .052, .34, 5, .7); ball(CLOTH, 0xd8a67c, .28, 1.08, .17, .05, .05, .06); box(METAL, 0xddefff, .28, 1.1, .62, .014, .07, .78, -.04); tube(CLOTH, 0x2a1d18, .28, 1.08, .15, .025, .025, .2, 5, PI / 2); }));
    if (kind === 'horse') {
      const hide = f.id === 'wei' ? 0x2c2422 : f.id === 'wu' ? 0x5a3a28 : 0xb8aea0, dark = 0x1a1514;
      parts.push(part(0, ({ ball, box, tube, shell }) => { ball(COAT, hide, 0, 1.13, 0, .285, .33, .78); ball(COAT, hide, 0, 1.18, .58, .25, .34, .32); ball(COAT, hide, 0, 1.2, -.6, .28, .34, .36); shell(CLOTH, dye, [[1.02, .315, .5, -.04], [1.36, .27, .45, -.04], [1.5, .1, .32, -.04]], 12); shell(CLOTH, pig, [[1.0, .322, .51, -.04], [1.06, .322, .51, -.04]], 12); tube(CLOTH, dark, 0, 1.26, .42, .3, .33, .05, 10, .5); }));
      parts.push(part(8, ({ tube, ball, box }) => { tube(COAT, hide, 0, 1.66, .92, .115, .21, .82, 7, .66); ball(COAT, hide, 0, 2.0, 1.27, .095, .125, .3, .62); ball(COAT, hide, 0, 1.86, 1.47, .07, .085, .13, .62); box(CLOTH, dark, 0, 1.78, .78, .04, .82, .13, .66); for (const a of [-1, 1]) { ball(COAT, hide, a * .055, 2.17, 1.14, .028, .085, .03); box(CLOTH, dark, a * .098, 1.97, 1.28, .012, .035, .42, .62); } box(CLOTH, pig, 0, 2.09, 1.36, .07, .03, .12, .62); }));
      parts.push(part(11, ({ tube }) => tube(CLOTH, dark, 0, 1.02, -1.02, .05, .11, .86, 6, .3)));
      [[-.16, .56, 4], [.16, .56, 5], [-.17, -.66, 6], [.17, -.66, 7]].forEach(([x, z, mark]) => parts.push(part(mark, ({ tube }) => { const h = mark > 5; tube(COAT, hide, x, .86, z, .125, .07, .56, 6, h ? .1 : 0); tube(COAT, hide, x, .37, z - (h ? .04 : 0), .062, .045, .5, 6, h ? -.12 : 0); tube(CLOTH, dark, x, .06, z, .055, .078, .12, 6); })));
    }
    return join(parts);
  }
  // gait: stride, how fast, the arm (-1 drawn back, 1 struck home), how level the weapon is
  function livery(field, kind) {
    const mat = field.lit.clone(), up = kind === 'horse' ? .62 : 0;
    mat.onBeforeCompile = s => { field.lit.onBeforeCompile(s); s.vertexShader = 'attribute float limb;attribute vec4 gait;\nvec3 about(vec3 v,vec2 c,float a){float y=v.y-c.x,z=v.z-c.y,k=cos(a),q=sin(a);return vec3(v.x,c.x+y*k-z*q,c.y+y*q+z*k);}\n' + s.vertexShader.replace('vPigment=pigment;', `vPigment=pigment;
      float st=gait.x,rn=gait.y,arm=gait.z,lev=gait.w;
      if(limb>.5&&limb<2.5){float k=limb<1.5?1.:-1.;transformed=about(transformed,vec2(.86,0.),-sin(st)*k*.62*rn);transformed.y+=max(0.,cos(st)*k)*rn*.15;}
      else if(limb>2.5&&limb<3.5){transformed=about(transformed,vec2(${(1.12 + up).toFixed(2)},.12),-1.28*(1.-lev)-.1*arm);transformed.z+=arm*.5*lev;}
      else if(limb>8.5&&limb<9.5){transformed=about(transformed,vec2(1.34,0.),-.95+.55*lev+1.25*arm);}
      else if(limb>3.5&&limb<7.5){float h=step(5.5,limb),k=mod(limb,2.);float ph=st+h*2.6+k*.55;float a=sin(ph)*rn*.72;transformed=about(transformed,vec2(1.08,h>.5?-.62:.56),-a);float fold=max(0.,cos(ph))*rn;transformed.y+=fold*.26*(1.-smoothstep(.1,.95,transformed.y));}
      else if(limb>7.5&&limb<8.5){transformed=about(transformed,vec2(1.3,.6),.16*rn+.1*sin(st+.6)*rn);}
      else if(limb>10.5){transformed=about(transformed,vec2(1.42,-.86),.95*rn+.14*sin(st));}
      transformed.y+=${kind === 'horse' ? '(.5+.5*sin(st+1.2))*rn*.11*step(limb,3.5)+(.5+.5*sin(st+1.2))*rn*.11*step(7.5,limb)' : 'abs(sin(st))*rn*.05*step(2.5,abs(limb-1.5)+1.6)'};
      transformed.z+=(transformed.y-${kind === 'horse' ? '1.2' : '0.'})*(.1*rn+.09*max(arm,0.));`); };
    mat.customProgramCacheKey = () => 'livery-' + kind; return mat;
  }

  class Stage {
    constructor(field, fray) {
      this.field = field; this.fray = fray; const sc = field.scene, soft = field.soft; field.verge.visible = false; field.cam.far = 260; field.cam.updateProjectionMatrix(); sc.fog.density = .0035; field.stock = K.vec(1, .972, .915); field.veil = 1;
      this.near = soft ? 9 : field.compact ? 20 : 36; this.crowd = [0, 1].map(side => Object.fromEntries(['foot', 'spear', 'horse', 'bow'].map(kind => {
        const n = fray.units.filter(u => u.side === side && u.kind === kind).reduce((s, u) => s + u.full, 0) + 24, m = K.batch(sc, body(field.armies[side].f, kind), livery(field, kind), n); m.geometry.setAttribute('gait', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); m.geometry.attributes.gait.setUsage(T.DynamicDrawUsage); m.castShadow = !soft && !field.compact; m.receiveShadow = !field.compact; m.cap = n;
        for (let i = 0; i < n; i++) m.setColorAt(i, new T.Color().setScalar(.68 + rand(i + side * 40) * .5)); field.instances.push(m); return [kind, m]; })));
      this.blobs = K.batch(sc, new T.PlaneGeometry(), field.contact.material.clone(), 760); this.blobs.material.opacity = .5; field.instances.push(this.blobs);
      for (const a of field.armies) field.mounts(a, false); this.flags = fray.units.map(u => K.banner(sc, field.armies[u.side], u.id + 1)); for (const a of field.armies) for (const b of a.banners) b(0, 0, 0, false, -60);
      this.land(); this.duel = { move: ['', ''], impact: 0, closing: 0, point: 0, white: [false, false] }; this.shadowSpan = 0; sc.add(field.key.target); this.o = new T.Object3D(); this.id = new T.Matrix4(); this.slowed = 0;
    }
    /* ---- the ground of this battle ---- */
    land() {
      const { field, fray } = this, sc = field.scene, g = field.ground.geometry, p = g.attributes.position; if (fray.hills.length) { for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + fray.height(p.getX(i), -p.getY(i))); p.needsUpdate = true; g.computeVertexNormals(); }
      // A material of their own: one shared with tinted figures takes on their colours in this version of three.js.
      const plain = field.lit.clone(); plain.onBeforeCompile = field.lit.onBeforeCompile; const scatter = (geo, list, mat = plain) => { const m = K.batch(sc, geo, mat, list.length); m.list = list; m.castShadow = !field.soft && !field.compact; return m; }, seed = [...fray.b.to].reduce((s, c) => s + c.charCodeAt(0), 7);
      const tree = K.equipment(({ tube, add }) => { tube(CLOTH, 0x6b5648, 0, 1.15, 0, .08, .16, 2.4, 6, .05); for (const [x, y, z, a, b, l] of [[.35, 2.5, .1, .15, -.7, 1.3], [-.35, 2.6, -.1, -.1, .62, 1.4], [.05, 2.9, .25, .5, 0, 1.4], [0, 2.8, -.3, -.55, .1, 1.3]]) tube(CLOTH, 0x6b5648, x, y, z, .025, .065, l, 5, a, 0, b);
        for (let n = 0; n < 26; n++) { const a = n * 2.4, q = Math.sqrt((n + .5) / 26), up = 1 - q * q, r = .3 + .26 * rand(n + 3), g = new T.IcosahedronGeometry(r, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .5 * (rand(Math.round(p.getX(i) * 90) + Math.round(p.getZ(i) * 70) + n) - .5); p.setXYZ(i, p.getX(i) * k * 1.25, p.getY(i) * k * .62, p.getZ(i) * k * 1.25); } g.computeVertexNormals(); add(g, CLOTH, [0x4a5140, 0x3a4132, 0x5b624d][n % 3], cos(a) * q * 1.35, 2.95 + up * 1.15 + .3 * (rand(n) - .5), sin(a) * q * 1.35); } });
      const trees = []; fray.woods.forEach((w, k) => { for (let i = 0; i < 17; i++) { const a = i * 2.4 + k, r = w.r * Math.sqrt((i + .5) / 17) * 1.02; trees.push([w.x + cos(a) * r, w.z + sin(a) * r, .72 + .5 * rand(i + seed), a]); } });
      for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, x = (rand(i + seed) - .5) * 96; trees.push([x, s * (29 + 9 * rand(i + 60 + seed)), .8 + .7 * rand(i + 9), i]); } this.trees = scatter(tree, trees);
      const rock = K.equipment(({ add }) => { add(new T.DodecahedronGeometry(1).scale(1, .62, .8), CLOTH, 0x5d5c5a); add(new T.DodecahedronGeometry(.55).scale(1, .7, 1), CLOTH, 0x4d4c4c, .9, -.1, .3, .4, .3); }), rocks = []; for (let i = 0; i < 46; i++) { const x = (rand(i + seed * 2) - .5) * 88, z = (rand(i + 300 + seed) - .5) * 62; rocks.push([x, z, .1 + .32 * rand(i + 5) ** 2 + (abs(z) > 26 ? .7 * rand(i + 77) : 0), i]); } this.rocks = scatter(rock, rocks);
      const tuft = blades(), grass = []; for (let i = 0; i < (field.soft ? 260 : field.compact ? 620 : 1300); i++) { const c = rand(i % 90 + 11), d = rand(i % 90 + 500), x = (c - .5) * 92 + (rand(i + 2) - .5) * 5, z = (d - .5) * 60 + (rand(i + 3) - .5) * 5; if (fray.wet(x)) continue; grass.push([x, z, .5 + rand(i + 4) * 1.1, i]); } this.grass = scatter(tuft, grass, new T.MeshBasicMaterial({ color: 0x59543f, side: T.DoubleSide })); this.grass.castShadow = false;
      for (const m of [this.trees, this.rocks, this.grass]) { for (const [x, z, s, a] of m.list) { const y = fray.height(x, z); K.put(m, null, x, y - (m === this.rocks ? .1 * s : 0), z, m === this.grass ? (rand(a) - .5) * .5 : 0, a, 0, s, s, s); } m.instanceMatrix.needsUpdate = true; }
      if (fray.river) { const w = new T.PlaneGeometry(6.6, 108, 6, 60), q = w.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) + .7 * sin(q.getY(i) * .16) + .3 * sin(q.getY(i) * .41)); const map = K.texture(128, 512, (c, W0, H) => { c.fillStyle = '#5f9bb0'; c.fillRect(0, 0, W0, H); c.strokeStyle = '#d5eef2'; c.lineWidth = 1.6; for (let i = 0; i < 70; i++) { const x = rand(i) * W0, y = rand(i + 90) * H; c.globalAlpha = .25 + .5 * rand(i + 7); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 5, y + 12, x + 1, y + 20 + 20 * rand(i + 3)); c.stroke(); } }); map.wrapT = T.RepeatWrapping; map.repeat.set(1, 4); this.stream = new T.Mesh(w, new T.MeshBasicMaterial({ map, transparent: true, opacity: .93 })); this.stream.rotation.x = -PI / 2; this.stream.position.y = .035; this.stream.renderOrder = -2; sc.add(this.stream); }
      if (fray.attacker) this.wall(-1); else this.wall(1);
    }
    // The walls of the city that is being fought for, behind the defenders.
    wall(dir) {
      const g = K.equipment(({ box, tube, add }) => { const H = 5.2; for (let i = -7; i <= 7; i++) { if (!i) continue; box(CLOTH, 0x7b7469, 0, H / 2, i * 7, 2.6, H, 7.05); box(CLOTH, 0x5b564e, dir * -1.32, H * .5, i * 7, .05, H, .12); for (let k = -3; k < 4; k++) box(CLOTH, 0x8b8478, -dir * 1.1, H + .35, i * 7 + k, .5, .75, .62); } box(CLOTH, 0x6d665c, 0, 3.1, 0, 3.6, 6.2, 7.1); box(CLOTH, 0x1c1512, -dir * 1.82, 1.9, 0, .08, 3.8, 3); for (const a of [-1, 1]) box(CLOTH, 0x6b2a1e, 0, 7.4, a * 2.6, 2.6, 2.4, .3); box(CLOTH, 0x51423a, 0, 7.3, 0, 2.7, 2.1, 5.6); add(new T.ConeGeometry(5.1, 1.9, 4).rotateY(PI / 4).scale(.62, 1, 1), CLOTH, 0x3f4647, 0, 9.4, 0); }); const m = this.city = new T.Mesh(g, this.field.lit); m.position.set(dir * 48, 0, 0); this.field.scene.add(m);
    }

    /* ---- one frame ---- */
    draw(view, dt) {
      const { field, fray } = this, cam = field.cam, t = field.t, soft = field.soft; view.film(cam, field, dt); cam.updateMatrixWorld(); for (const m of field.instances) m.count = 0;
      const c = cam.position, look = K.vec(); cam.getWorldDirection(look); const p = view.p, close = view.zoom < .62, list = [[], []], reach = field.compact ? 15 : 20;
      // The men nearest the lens get the full armour.
      if (close) for (const u of fray.units) { if (u.kind === 'horse' || u.state === 'gone' || this.veiled(u)) continue; if (hypot(u.x - c.x, u.z - c.z) > reach + 12) continue; for (const f of u.figs) { const dx = f.x - c.x, dz = f.z - c.z, d = hypot(dx, dz); f.full = false; if (d < reach && dx * look.x + dz * look.z > -1) list[u.side].push([d, f]); } }
      for (const l of list) { l.sort((a, b) => a[0] - b[0]); for (const [, f] of l.slice(0, this.near)) f.full = true; }
      for (const u of fray.units) { this.standard(u, t); if (u.state === 'gone' || this.veiled(u)) continue; const m = this.crowd[u.side][u.kind], army = field.armies[u.side], level = u.state === 'fight' || u.foes.length ? 1 : u.rush > 0 || u.state === 'march' && u.order.type === 'attack' ? .8 : u.kind === 'spear' && u.state === 'stand' ? .35 : 0; u.level = mix(u.level || 0, level, 1 - exp(-dt * 5));
        for (const f of u.figs) { const y = fray.height(f.x, f.z), d = hypot(f.x - c.x, f.z - c.z); if (view.zoom < .4 && (d < 1.7 || d < 4.6 && u.kind !== 'bow' && hypot(f.x + cos(f.yaw) * 2.3 - c.x, f.z + sin(f.yaw) * 2.3 - c.z) < 1.8 || this.between(c, p, f, u.side))) continue;
          if (f.full && close) this.soldier(army, u, f, y, t); else this.light(m, f, y, f.run, f.attack - f.flinch * .6, u.level, 0); K.put(this.blobs, null, f.x, y + .03, f.z, -PI / 2, 0, 0, u.kind === 'horse' ? 2.5 : .95, u.kind === 'horse' ? 2.5 : .95, 1); } }
      for (const f of fray.fallen) { const m = this.crowd[f.side][f.kind]; if (m.count >= m.cap) continue; const k = min(1, f.t / .38), ahead = f.kind !== 'horse' && f.id % 3 === 0; this.light(m, f, fray.height(f.x, f.z) + (f.kind === 'horse' ? .3 : ahead ? .24 : .13) * k - max(0, f.t - 3.4) * .3, 0, 0, -.3 * k, ahead ? -k : k, f.kind === 'horse'); }
      this.heroes(view, t, dt); this.weather(view, t, dt); if (this.stream) this.stream.material.map.offset.y = t * .03;
      this.sun(view); field.high = view.pitch > .56; field.veil = clamp(1.5 - view.zoom * 1.9, 0, 1); field.riverPlate = false; if (this.city) this.city.visible = true;
      for (const m of field.instances) { m.instanceMatrix.needsUpdate = true; if (m.geometry.attributes.gait) m.geometry.attributes.gait.needsUpdate = true; } if (field.ink) field.ink.draw(); else field.r.render(field.scene, cam); field.dirty = false;
    }
    veiled(u) { return u.side === 1 && u.hidden && !this.fray.sees(0, u) && !this.fray.over; }
    // Nobody may stand between the lens and the general.
    between(c, p, f, side) { const dx = c.x - p.x, dz = c.z - p.z, l = dx * dx + dz * dz; if (l < .05) return false; const k = ((f.x - p.x) * dx + (f.z - p.z) * dz) / l; const off = hypot(p.x + dx * k - f.x, p.z + dz * k - f.z); return k > .12 && k < 1.35 && off < (side ? .6 + .9 * k : .75 + 1.5 * k); }
    // A man goes down on his back or his face, a horse on its side.
    light(m, f, y, run, arm, level, fall, side) {
      const i = m.count; if (i >= m.cap) return; m.count++; const a = turnOf(f.yaw), s = .96 + .1 * rand(f.id + 3), c = cos(a) * s, q = sin(a) * s, e = m.instanceMatrix.array, o = i * 16, x = -1.5 * fall, cx = cos(x), sx = sin(x);
      e[o] = c; e[o + 1] = 0; e[o + 2] = -q; e[o + 3] = 0; e[o + 4] = q * sx; e[o + 5] = cx * s; e[o + 6] = c * sx; e[o + 7] = 0; e[o + 8] = q * cx; e[o + 9] = -sx * s; e[o + 10] = c * cx; e[o + 11] = 0; e[o + 12] = f.x; e[o + 13] = y; e[o + 14] = f.z; e[o + 15] = 1;
      if (side && fall) { const r = 1.45 * fall * (f.id % 2 ? 1 : -1), cr = cos(r), sr = sin(r); e[o] = c * cr; e[o + 1] = sr * s; e[o + 2] = -q * cr; e[o + 4] = -c * sr; e[o + 5] = cr * s; e[o + 6] = q * sr; e[o + 8] = q; e[o + 9] = 0; e[o + 10] = c; }
      const g = m.geometry.attributes.gait.array; o < 0 || (g[i * 4] = f.step || 0, g[i * 4 + 1] = run, g[i * 4 + 2] = clamp(arm, -1, 1), g[i * 4 + 3] = level);
    }
    soldier(army, u, f, y, t) {
      const v = f.body ||= { id: f.id, phase: f.phase, tall: .92 + rand(f.id + 8) * .16, stance: (rand(f.id + 147) - .5) * .7, frame: .9 + rand(f.id + 118) * .22, face: Math.floor(rand(f.id + 116) * 5), tunic: rand(f.id + 62), cape: rand(f.id + 17), sword: u.kind === 'foot', tower: u.kind === 'spear' && rand(f.id + 61) < .5 };
      v.x = f.x; v.y = y; v.z = f.z; v.yaw = turnOf(f.yaw); v.stride = f.step; v.run = min(1, f.run); v.attack = max(-.5, f.attack); v.brace = u.level > .5 && f.attack < .2 ? .5 : 0; v.flinch = f.flinch; v.fall = 0; const bow = u.kind === 'bow'; K.pose(army.mesh, v, t, null, bow, bow ? (u.reload > R.volley - .5 ? .1 : clamp(1.3 - u.reload, 0, 1)) : 0);
    }
    standard(u, t) {
      const f = this.flags[u.id]; if (u.state === 'gone' || this.veiled(u) || u.state === 'rout') return f(t, 0, 0, false, -60); const back = u.hd + .4, x = u.x - cos(u.yaw) * back * .2, z = u.z - sin(u.yaw) * back * .2; f(t, x, z, true, this.fray.height(x, z));
    }
    heroes(view, t, dt) {
      const { field, fray } = this; this.duel.arena = view; for (const [i, u] of view.actors.entries()) { if (u.away) continue; const y = u.y || 0; u.y = y + fray.height(u.x, u.z); K.rider(field.armies[i], i, this.duel, t, field); u.y = y; } void dt;
    }
    weather(view, t) {
      const { field, fray } = this, face = atan2(field.cam.position.x - view.p.x, field.cam.position.z - view.p.z); if (!field.reduced) { let n = 0; for (const u of fray.units) { if (u.state === 'gone' || this.veiled(u)) continue; const fast = u.kind === 'horse' ? .3 : .75; for (const f of u.figs) { if (f.run < fast || n > 118 || f.id % (u.kind === 'horse' ? 1 : 3)) continue; const k = (t * 1.5 + rand(f.id)) % 1; K.put(field.dust, null, f.x - cos(f.yaw) * (.6 + k), .2 + .5 * k + fray.height(f.x, f.z), f.z - sin(f.yaw) * (.6 + k), 0, face, 0, (1 - k) * 2 + .4, (1 - k) * 1.1 + .2, 1); n++; } }
        for (const b of view.puffs) for (let j = 0; j < b.n; j++) { const f = b.t / b.life, a = j * 2.4 + b.x, r = b.r * (.25 + f) * (.6 + .5 * rand(j + 7)); if (field.dust.count < 148) K.put(field.dust, null, b.x + cos(a) * r, .1 + .42 * f * rand(j + 3) * b.r + fray.height(b.x, b.z), b.z + sin(a) * r, 0, face, 0, (1 - f) * 1.5 * b.r, (1 - f) * .8 * b.r, 1); } }
      // Arrows in flight.
      const o = this.o, up = K.vec(0, 1, 0), v = K.vec(); for (const s of fray.air || []) { const { u, t: e } = s, k0 = 1 - s.left / 1.05, n = min(24, Math.ceil(u.figs.length * .7)), y0 = fray.height(u.x, u.z) + 1.5, y1 = fray.height(e.x, e.z) + .9, far = hypot(e.x - u.x, e.z - u.z), arc = far * .3; for (let j = 0; j < n; j++) { const k = clamp(k0 * 1.12 - rand(j + 5) * .12, 0, 1), f = u.figs[j % max(1, u.figs.length)]; if (!f || field.arrow.count >= 98) break; const tx = e.x + (rand(j) - .5) * e.hw * 1.8, tz = e.z + (rand(j + 31) - .5) * e.hw * 1.8, x = mix(f.x, tx, k), z = mix(f.z, tz, k), y = mix(y0, y1, k) + 4 * arc * k * (1 - k); v.set(tx - f.x, y1 - y0 + 4 * arc * (1 - 2 * k), tz - f.z).normalize(); o.position.set(x, y, z); o.quaternion.setFromUnitVectors(up, v); o.scale.set(1.3, 1.5, 1.3); o.updateMatrix(); field.arrow.setMatrixAt(field.arrow.count++, o.matrix); if (s.fire) K.put(field.flame, null, x, y, z, 0, face, 0, .5, .5, 1); } }
      for (const s of view.burns) for (let j = 0; j < 14; j++) { const k = (t * 1.2 + rand(j)) % 1; K.put(field.flame, null, s.x + (rand(j + 4) - .5) * 9, .3 + k * 3, s.z + (rand(j + 9) - .5) * 9, 0, face, 0, (1 - k) * 2.4, (1 - k) * 3, 1); K.put(field.smoke, null, s.x + (rand(j + 14) - .5) * 9, 2 + k * 6, s.z + (rand(j + 19) - .5) * 9, 0, face, 0, 3 + 3 * k, 3 + 3 * k, 1); }
      if (view.flash > 0 && view.impact) { const f = .31 - view.flash, { x, y, z } = view.impact; for (let i = 0; i < 15; i++) { const q = f * (1.8 + rand(10 + i) * 3), s = (1 - f / .31) ** 1.18; K.put(field.spark, null, x + q * sin(i), y + q * (rand(i + 32) * 1.58 - .62 - f), z + q * cos(i), i, .72, i * 2.41, .019 * s, .19 * s, .012 * s); } }
    }
    sun(view) { const { field } = this, key = field.key, span = mix(13, 46, ease(view.zoom * 1.3)), q = view.focus; key.position.set(q.x + 24, 24 + span * .4, q.z + 13); key.target.position.set(q.x, 0, q.z); if (key.castShadow && abs(span - this.shadowSpan) > 1.5) { this.shadowSpan = span; Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, far: 150 }); key.shadow.normalBias = .03 + span * .0012; key.shadow.camera.updateProjectionMatrix(); } }
    // A slow device gets fewer full figures before it gets fewer frames.
    pace(ms) { if (ms > 48 && this.near > 6) { if (++this.slowed > 14) { this.near = max(6, Math.round(this.near * .6)); this.slowed = 0; } } else this.slowed = max(0, this.slowed - .5); }
  }
  const R = W.frayRules; W.FrayStage = Stage;
})(window.WARFARE, window.THREE);
