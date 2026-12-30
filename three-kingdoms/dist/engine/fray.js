/* The open field: one battle seen from any height. Companies march, wheel, charge and break, and in the middle of them two generals
   fight on foot with the moves of bout.js. Rules, clock and the enemy's mind only: no page and no drawing, so a battle can be fought
   without a browser. Metres and seconds. The player is side 0 and starts on the left, whether he attacks or defends.
   Headings are angles in the x-z plane: 0 looks along +x. */
(function (W) {
  'use strict';
  const { sin, cos, PI, abs, min, max, hypot, atan2, sqrt, exp, ceil, floor, round } = Math;
  const clamp = (x, a, b) => max(a, min(b, x)), wrap = a => atan2(sin(a), cos(a)), mix = (a, b, k) => a + (b - a) * k, sum = a => a.reduce((x, y) => x + y, 0);
  const R = W.frayRules = {
    x: 46, z: 26, start: 21, span: 240, figures: 128,          // half the field, how far apart they form up, dusk, and how many figures stand for the larger army
    bite: .01, mass: 1.15, home: 1.2, flank: 1.38, rear: 1.75, set: 1.2, rush: 1.22, high: 1.16,
    nerve: 118, breakAt: 14, flight: .6,                        // heart lost with a whole company, where it runs, and the share who get away
    range: 21, volley: 4.4, arrow: .023,
    fell: .22, awe: .45,                                          // what one man felled by a general costs his company: a share of a figure, and heart
    aura: 9, wounded: 20                                         // how far a general's voice carries, and what his fall costs the army
  };
  const KINDS = W.frayKinds = {
    foot: { speed: 2.7, share: .3, gap: [1.12, 1.25], z: -13 }, spear: { speed: 2.5, share: .3, gap: [1.12, 1.25], z: 0 },
    horse: { speed: 6.4, share: .18, gap: [1.75, 2.7], z: 14 }, bow: { speed: 2.7, share: .22, gap: [1.35, 1.35], z: 1 }
  };
  // Who has the better of whom, man for man. Swords get inside spears, spears stop horses, horses ride down archers.
  const MATCH = W.frayMatch = {
    foot: { foot: 1, spear: 1.25, horse: .85, bow: 1.5 }, spear: { foot: .85, spear: 1, horse: 1.6, bow: 1.3 },
    horse: { foot: 1.15, spear: .6, horse: 1, bow: 1.9 }, bow: { foot: .5, spear: .55, horse: .45, bow: .8 }
  };
  const ARROWS = { foot: .72, spear: 1.1, horse: 1.1, bow: 1 };

  /* ---- the two generals: bout.js, with the whole field round them ---- */
  class Heroes extends W.Bout {
    constructor(fray, mine, his) {
      super({ mine, his, rnd: fray.rnd }); this.fray = fray; this.hold = 0; this.begun = true; this.swing = 0;
      this.minds = { me: new W.BoutMind(this, this.me, this.foe, mine.wits), foe: this.mind };
      for (const [f, side] of [[this.me, 0], [this.foe, 1]]) Object.assign(f, { side, x: (side ? 1 : -1) * (R.start - 5), z: side ? 2 : -2, yaw: side ? PI : 0, tgt: null, felled: 0, hurtAgo: 9, struck: new Map(), sprint: 1, out: false, present: !!(side ? his.real : mine.real) || !side });
      this.foe.present = !!his.real; if (!this.foe.present) { this.foe.out = true; this.foe.x = 999; }
    }
    other(f) { return f.tgt || (f === this.me ? this.foe : this.me); }
    rival(f) { return f === this.me ? this.foe : this.me; }
    gap() { const f = this.cur || this.me, t = f.tgt; return t ? hypot(t.x - f.x, t.z - f.z) : 9; }
    bearing(f) { const t = f.tgt; if (t) return atan2(t.z - f.z, t.x - f.x); return hypot(f.want.x, f.want.z) > .1 ? atan2(f.want.z, f.want.x) : f.yaw; }
    // Whom he is squaring up to: the enemy general if he is close, or else the man he is moving at.
    pick(f) {
      const o = this.rival(f), look = hypot(f.want.x, f.want.z) > .1 ? atan2(f.want.z, f.want.x) : f.yaw; let best = null, low = 1e9;
      const weigh = (t, bias) => { const d = hypot(t.x - f.x, t.z - f.z); if (d > 5.6) return; const s = d - 1.5 * cos(atan2(t.z - f.z, t.x - f.x) - look) - (t === f.tgt ? .5 : 0) - bias; if (s < low) { low = s; best = t; } };
      if (!o.out && o.state !== 'down') weigh(o, 1.6); for (const m of this.fray.near(f, 1 - f.side, 5.6)) weigh(m, m.act ? .5 : 0); f.tgt = best;
    }
    begin(f, id) { this.swing++; f.struck.clear(); super.begin(f, id); if (this.hold > 0) this.hold = 0; }
    step(dt) {
      this.time += dt; for (const f of this.all) { if (f.out) continue; if (f.state !== 'act') this.pick(f); else if (f.tgt?.gone) f.tgt = null; f.hurtAgo += dt; if (f.hurtAgo > 5 && f.hp > 0) f.hp = min(100, f.hp + 1.7 * dt); }
      for (const f of this.all) if (!f.out && f.hp > 0) this.guide(f, dt);
      for (const f of this.all) if (!f.out) { this.cur = f; this.run(f, dt); } this.move(dt); for (const f of this.all) if (!f.out && f.state === 'act') { this.cur = f; this.reach(f); }
    }
    // The general who is not in the player's hands: fences with his rival, cuts at soldiers, and otherwise keeps with his men.
    guide(f, dt) {
      const o = this.rival(f); if (f === this.me && this.fray.mine) return; f.want.guard = false;
      if (f.tgt === o && !o.out) { this.cur = f; this.minds[f.key].think(dt); return; }
      const t = f.tgt; if (!f.free) { if (f.state === 'act' && f.landed && f.t > (f.move.start + f.move.live) / f.pace && this.rnd() < dt * 7) f.press(this.rnd() < .75 ? 'strike' : 'heavy'); return; }
      const go = (x, z, near) => { const dx = x - f.x, dz = z - f.z, d = hypot(dx, dz); if (d > near) { f.want.x = dx / d; f.want.z = dz / d; } else f.want.x = f.want.z = 0; return d; };
      if (t && f.hp > 34) { const d = go(t.x, t.z, 1.7); f.wait2 = (f.wait2 || 0) - dt; if (d < 2.5 && f.wait2 <= 0 && f.breath > 22) { f.press(f.spirit >= 100 ? 'art' : this.rnd() < .22 ? 'heavy' : 'strike'); f.wait2 = .6 + .8 * this.rnd(); } return; }
      const u = this.fray.post(f); if (u) { const back = f.hp < 40 ? 7 : 1; go(u.x - cos(u.yaw) * (u.hd + back), u.z - sin(u.yaw) * (u.hd + back), 1.6); }
    }
    keep(f) { let out = 0; for (const [k, v, lim] of [['x', 'vx', R.x], ['z', 'vz', R.z]]) if (abs(f[k]) > lim) { f[k] = clamp(f[k], -lim, lim); f[v] = 0; } return out; }
    move(dt) {
      for (const f of this.all) {
        if (f.out) continue; const loose = f.free && !f.guarding && !f.tgt && hypot(f.want.x, f.want.z) > .5; f.sprint = mix(f.sprint, loose ? 1.75 : 1, 1 - exp(-dt * 4)); const wade = f.free && this.fray.pressOn(f) ? .72 : 1, water = this.fray.wet(f.x) ? .7 : 1;
        f.x += f.vx * f.sprint * wade * water * dt; f.z += f.vz * f.sprint * wade * water * dt; this.keep(f);
      }
      const [a, b] = this.all; if (a.out || b.out) return; const d = hypot(a.x - b.x, a.z - b.z) || .01, body = W.boutRules.body; if (d < body && !a.gone && !b.gone && abs(a.y - b.y) < 1) { const p = (body - d) / 2, nx = (b.x - a.x) / d, nz = (b.z - a.z) / d; a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p; }
    }
    reach(f) {
      const m = f.move, k = f.pace, a = m.start / k, b = a + m.live / k, o = this.rival(f); if (f.tgt === o && !o.out) super.reach(f); if (f.state !== 'act' || f.t < a || f.t > b) return;
      const hit = m.hits ? floor((f.t - a) / (m.live / k) * m.hits) : 0, far = m.reach * f.arm.reach + .3, arc = max(1.1, m.arc * f.arm.arc) / 2; let any = false;
      for (const s of this.fray.near(f, 1 - f.side, far)) {
        if (f.struck.get(s) === hit || abs(wrap(atan2(s.z - f.z, s.x - f.x) - f.yaw)) > arc && hypot(s.x - f.x, s.z - f.z) > .7) continue; f.struck.set(s, hit); any = true;
        s.hp -= m.hurt * f.arm.hurt * (.88 + .05 * f.atk) * (f.spent ? .6 : 1); s.flinch = 1; s.act = null; s.rest = .8; const v = m.push * (m.down ? 1.1 : .7), q = atan2(s.z - f.z, s.x - f.x); s.kx = cos(q) * v; s.kz = sin(q) * v; f.spirit = min(100, f.spirit + (m.art ? 0 : 1.6)); f.landed = true;
        if (s.hp <= 0) { f.felled++; f.breath = min(100, f.breath + 2.5); this.fray.fell(s, f); } this.say('cut', { who: f.key, x: s.x, z: s.z, down: s.hp <= 0, big: !!(m.down || m.art) });
      }
      if (any) f.done = max(f.done, 1);
    }
    // A soldier's blow at a general.
    jab(f, s) {
      const a = atan2(s.z - f.z, s.x - f.x), facing = abs(wrap(a - f.yaw)) < 1.4; if (f.out || f.hp <= 0) return;
      if (f.safe) { if (f.state === 'dodge' && !f.slipped) { f.slipped = true; f.spirit = min(100, f.spirit + 8); this.say('slip', { who: f.key }); } return; }
      if (f.free && f.guarding && facing) { if (f.guardAge <= W.boutRules.parry + .04) { s.rest = 1.6; s.flinch = 1; s.hp -= 5; f.spirit = min(100, f.spirit + 6); if (s.hp <= 0) { f.felled++; this.fray.fell(s, f); } this.say('parry', { who: f.key, x: s.x, z: s.z }); return; } f.breath = max(0, f.breath - 5); this.say('block', { who: f.key, x: s.x, z: s.z }); return; }
      const hurt = (s.unit.kind === 'horse' ? 5.4 : 3.5) * (f === this.me && this.fray.mine ? 1 : .72) * (1.12 - .04 * f.def); f.hp = max(0, f.hp - hurt); f.hurtAgo = 0; f.spirit = min(100, f.spirit + hurt * .8); this.say('hit', { who: f.key, hurt, small: true, left: f.hp, combo: 0 });
      if (f.hp <= 0) { f.state = 'down'; f.t = 0; f.wait = 99; f.move = null; f.y = 0; f.vx = -cos(a) * 3; f.vz = -sin(a) * 3; return this.end(f === this.me ? 'foe' : 'me'); }
      if (f.free && (f.sting || 0) < this.time) { f.sting = this.time + .9; f.state = 'hit'; f.t = 0; f.wait = .18; f.vx = -cos(a) * 1.6; f.vz = -sin(a) * 1.6; }
    }
    end(who) { const f = who === 'me' ? this.foe : this.me; if (f.lost) return; f.lost = true; f.want = { x: 0, z: 0, guard: false }; this.fray.wound(f); }
  }

  /* ---- the field ---- */
  class Fray {
    constructor(g, b, opts = {}) {
      this.g = g; this.b = b; this.rnd = opts.rnd || (() => g.rnd()); this.events = []; this.time = 0; this.over = null; this.mine = false; this.log = [];
      const w = this.line = new W.Wings(g, b); this.sides = [w.me, w.foe]; this.wits = [opts.wits || 'plain', w.wits]; this.attacker = w.mineA ? 0 : 1;
      this.army = this.sides.map((s, i) => { const a = w[s], hero = b.duel?.[s] ?? a.officers[0] ?? null; return { side: i, key: s, start: a.men, heart: a.heart, hero, officers: a.officers.filter(x => x !== hero), fled: 0, broke: 0, skill: k => w.any(a, k), plan: null, next: 1 + this.rnd() }; });
      this.total = this.army.map(a => a.start); this.per = max(.012, max(...this.total) / (opts.figures || R.figures));
      this.lay(); this.units = []; for (const a of this.army) this.form(a); this.fallen = [];
      const man = i => { const x = this.army[i].hero, q = x === null ? null : g.s.gens[x]; return { atk: q?.atk || 2, def: q?.def || 2, skills: q?.skills || [], arm: q && W.duelArm ? W.duelArm(q) : 'spear', wits: i ? w.wits : 'plain', real: !!q }; };
      this.heroes = new Heroes(this, man(0), man(1)); this.me = this.heroes.me; this.foe = this.heroes.foe;
      this.minds = [null, new Commander(this, 1, w.wits, this.army[1])];
    }
    say(k, x) { this.events.push({ k, ...x }); }

    /* ---- ground ---- */
    lay() {
      const w = this.line, z = [-15, 0, 15]; this.hills = []; this.woods = []; this.river = this.g.P[this.b.to].terrain === 'river';
      w.ground.forEach((k, i) => { const x = (this.attacker ? -1 : 1) * 5; if (k === 'hill') this.hills.push({ x, z: z[i], r: 10, h: 2.5 }); if (k === 'wood') this.woods.push({ x: this.river ? x * 2 : x * .3, z: z[i] * 1.16, r: 6.8 }); });
    }
    height(x, z) { let y = 0; for (const h of this.hills) { const d = hypot(x - h.x, z - h.z) / h.r; if (d < 1) y = max(y, h.h * (.5 + .5 * cos(PI * d))); } return y; }
    wooded(x, z) { return this.woods.some(w => hypot(x - w.x, z - w.z) < w.r); }
    wet(x) { return this.river && abs(x) < 3.1; }

    /* ---- forming up ---- */
    form(a) {
      const dir = a.side ? -1 : 1, leads = a.officers.slice(), kinds = ['spear', 'horse', 'foot', 'bow'], lead = Object.fromEntries(kinds.map(k => [k, leads.shift() ?? null]));
      const share = { ...Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.share])) }; if (a.side) { const r = this.rnd(); if (this.wits[1] === 'bold') share.horse += .08, share.bow -= .08; else if (this.wits[1] === 'wary') share.spear += .06, share.horse -= .06; else if (r < .5) share.foot += .05, share.bow -= .05; }
      for (const kind of ['foot', 'spear', 'horse', 'bow']) {
        const men = a.start * share[kind], n = clamp(round(men / this.per), kind === 'horse' ? 4 : 6, 60), k = KINDS[kind], flip = a.side && this.rnd() < .5 && kind !== 'spear' ? -1 : 1;
        const files = clamp(ceil(sqrt(n * (kind === 'horse' ? 1.6 : kind === 'bow' ? 3.4 : 2.3))), 3, 14), u = { id: this.units.length, side: a.side, army: a, kind, men, start: men, heart: 100, lead: lead[kind], x: -dir * (R.start + (kind === 'bow' ? 8 : kind === 'horse' ? 2 : 0)), z: (kind === 'bow' ? 0 : k.z * (a.side ? this.flipped ??= flip : 1)), yaw: a.side ? PI : 0, files, gap: k.gap, full: n, order: { type: 'hold' }, state: 'stand', foes: [], run: 0, momentum: 0, rush: 0, still: 9, reload: 1 + this.rnd() * 3, figs: [], hidden: false, tired: 0 };
        u.home = { x: u.x, z: u.z }; for (let i = 0; i < n; i++) u.figs.push(this.man(u, i)); this.units.push(u); this.dress(u); for (const f of u.figs) { const p = this.slot(u, f); f.x = p.x; f.z = p.z; }
      }
    }
    man(u, i) { const r = this.rnd; return { unit: u, file: i % u.files, rank: floor(i / u.files), id: i + u.id * 64, x: 0, z: 0, yaw: u.yaw, hp: u.kind === 'horse' ? 15 : 9, run: 0, step: r() * 6.28, phase: r() * 6.28, jx: (r() - .5) * .34, jz: (r() - .5) * .3, flinch: 0, attack: 0, rest: r() * 2, look: r() * .5, act: null, kx: 0, kz: 0, foe: null }; }
    dress(u) { const ranks = max(1, ...u.figs.map(f => f.rank + 1)); u.hw = u.files * u.gap[0] / 2; u.hd = ranks * u.gap[1] / 2; }
    slot(u, f) { const across = (f.file - (u.files - 1) / 2) * u.gap[0] + f.jx, back = f.rank * u.gap[1] - u.hd + f.jz + u.gap[1] / 2, c = cos(u.yaw), s = sin(u.yaw); return { x: u.x - c * back - s * across, z: u.z - s * back + c * across }; }
    standing(side) { return this.units.filter(u => u.side === side && u.state !== 'rout' && u.state !== 'gone'); }
    general(side) { return side ? this.foe : this.me; }
    post(f) { const own = this.standing(f.side); return own.filter(u => u.kind !== 'bow' && u.kind !== 'horse').sort((a, b) => (b.foes.length - a.foes.length) || a.id - b.id)[0] || own[0]; }
    near(p, side, r) { const out = []; for (const u of this.units) { if (u.side !== side || u.state === 'gone' || u.state === 'rout' || hypot(u.x - p.x, u.z - p.z) > r + max(u.hw, u.hd) + 5) continue; for (const f of u.figs) if (abs(f.x - p.x) < r && abs(f.z - p.z) < r && hypot(f.x - p.x, f.z - p.z) < r) out.push(f); } return out; }
    pressOn(f) { return this.near(f, 1 - f.side, 1.05).length > 0; }

    /* ---- orders ---- */
    // type: 'attack' (to: company), 'move' (x, z), 'hold', 'back', 'follow'
    command(u, order) { if (u.state === 'rout' || u.state === 'gone' || this.over) return false; if (order.type === 'move') order = { type: 'move', x: clamp(order.x, -R.x + 4, R.x - 4), z: clamp(order.z, -R.z + 3, R.z - 3) }; u.order = order; u.via = null; if (u.foes.length && (order.type === 'move' || order.type === 'back')) u.breaking = 0; return true; }
    face(u, e) { return abs(wrap(atan2(e.z - u.z, e.x - u.x) - u.yaw)); }
    // How far a company's edge is from its middle, seen from one side.
    edge(u, x, z) { const a = wrap(atan2(z - u.z, x - u.x) - u.yaw), c = cos(a) / (u.hd + .35), s = sin(a) / (u.hw + .2); return 1 / sqrt(c * c + s * s); }
    space(u, e) { return hypot(u.x - e.x, u.z - e.z) - this.edge(u, e.x, e.z) - this.edge(e, u.x, u.z); }
    sees(side, u) { return !u.hidden || this.army[side].skill('insight'); }

    /* ---- the clock ---- */
    tick(dt) { let left = min(dt, 6); while (left > 1e-6) { const s = min(1 / 30, left); this.step(s); left -= s; } }
    step(dt) {
      this.time += dt; if (this.over) { this.coda = (this.coda || 0) + dt; for (const u of this.units) this.men(u, dt); this.heroes.tick(dt); this.age(dt); return; }
      for (const m of this.minds) m?.think(dt);
      const live = this.units.filter(u => u.state !== 'gone');
      for (const u of live) { u.foes = []; if (u.state !== 'rout') { const wood = this.wooded(u.x, u.z); u.wood = wood; } }
      for (const u of live) for (const e of live) if (u.side < e.side && u.state !== 'rout' && e.state !== 'rout' && this.space(u, e) < 1.25) { u.foes.push(e); e.foes.push(u); }
      for (const u of live) { const close = this.units.some(e => e.side !== u.side && e.state !== 'gone' && e.state !== 'rout' && hypot(e.x - u.x, e.z - u.z) < 14), was = u.hidden; u.hidden = !!u.wood && !u.foes.length && !close && u.state !== 'rout'; if (was && !u.hidden) u.sprung = 5; u.sprung = max(0, (u.sprung || 0) - dt); }
      for (const u of live) this.march(u, dt); for (const u of live) this.fight(u, dt); for (const u of live) this.shoot(u, dt); this.shafts(dt); this.voice(dt); for (const u of live) this.nerve(u, dt); for (const u of live) this.men(u, dt);
      this.heroes.tick(dt); this.age(dt); this.judge();
    }
    age(dt) { for (const f of this.fallen) f.t += dt; while (this.fallen.length && this.fallen[0].t > 5.2) this.fallen.shift(); }

    march(u, dt) {
      const k = KINDS[u.kind]; u.rush = max(0, u.rush - dt); if (u.state === 'rout') { u.away += dt; if (u.away > 9) this.gone(u); return; }
      let goal = null, want = null; const o = u.order, h = this.general(u.side);
      if (o.type === 'attack') { const e = o.to; if (!e || e.state === 'rout' || e.state === 'gone') { u.order = { type: 'hold' }; this.onward(u); return; }
        if (u.via) { goal = u.via; if (hypot(u.x - goal.x, u.z - goal.z) < 3.5) u.via = goal = null; }
        if (!goal) { const d = hypot(e.x - u.x, e.z - u.z); if (u.kind === 'bow' && d < this.reachOf(u) * .9) want = atan2(e.z - u.z, e.x - u.x); else goal = e; } }
      else if (o.type === 'move') { goal = o; if (hypot(o.x - u.x, o.z - u.z) < .7) { u.order = { type: 'hold' }; goal = null; } }
      else if (o.type === 'back') { const x = u.home.x; goal = { x, z: u.z }; if (abs(u.x - x) < 1) { u.order = { type: 'hold' }; goal = null; } }
      else if (o.type === 'follow' && !h.out) { const off = { spear: [3.4, 0], foot: [4, -9], horse: [4, 10], bow: [11, 0] }[u.kind], c = cos(u.army.way ?? (u.side ? PI : 0)), s = sin(u.army.way ?? (u.side ? PI : 0)); goal = { x: h.x - c * off[0] - s * off[1], z: h.z - s * off[0] + c * off[1] }; if (hypot(goal.x - u.x, goal.z - u.z) < 1.4) goal = null; }
      const foe = u.foes[0]; u.moving = false;
      if (foe) {
        const leaving = (o.type === 'move' || o.type === 'back' || o.type === 'follow') && goal; if (!u.engaged) { u.engaged = foe; this.meet(u, foe); }
        if (!leaving) { const main = u.foes.includes(u.engaged) ? u.engaged : u.engaged = foe; want = atan2(main.z - u.z, main.x - u.x); u.yaw += clamp(wrap(want - u.yaw), -.42 * dt, .42 * dt); const gap = this.space(u, main), push = gap > .35 && (o.type === 'attack' || gap > .9) ? min(1.6, gap) : 0; u.x += cos(want) * push * dt; u.z += sin(want) * push * dt; u.state = 'fight'; u.momentum = 0; u.run = push / 3; u.still = 0; this.keepIn(u); return; }
        u.breaking = (u.breaking || 0) + dt; if (u.breaking < .7) { u.state = 'fight'; return; }
      } else { u.engaged = null; u.breaking = 0; }
      if (goal) {
        const dx = goal.x - u.x, dz = goal.z - u.z, d = hypot(dx, dz) || 1; want = atan2(dz, dx); const off = abs(wrap(want - u.yaw)), back = (o.type === 'back' || foe) && off > 2, turn = (u.kind === 'horse' ? 2.2 : 1.35) * dt; if (!back || u.kind === 'horse') u.yaw += clamp(wrap(want - u.yaw), -turn, turn);
        const pace = (off < .9 || back ? 1 : .35) * (u.wood && u.kind === 'horse' ? .55 : u.wood ? .8 : 1) * (this.wet(u.x) ? .55 : 1) * (u.army.skill('swift') ? 1.1 : 1) * (back && u.kind !== 'horse' ? .8 : 1) * (u.rush > 0 && u.kind !== 'horse' ? 1.35 : 1);
        const v = k.speed * pace; u.speed = mix(u.speed || 0, v, 1 - exp(-dt * (u.kind === 'horse' ? 1.1 : 2.4))); const s = min(d, u.speed * dt); u.x += dx / d * s; u.z += dz / d * s; u.moving = true; u.state = 'march'; u.still = 0; u.momentum = u.kind === 'horse' ? clamp(u.momentum + dt * (u.speed > 4.4 && off < .5 ? .8 : -1.5), 0, 1) : 0;
      } else {
        u.speed = 0; u.momentum = max(0, u.momentum - dt * 2); u.still += dt; u.state = 'stand';
        const e = this.units.filter(e => e.side !== u.side && e.state !== 'rout' && e.state !== 'gone' && this.sees(u.side, e)).sort((p, q) => hypot(p.x - u.x, p.z - u.z) - hypot(q.x - u.x, q.z - u.z))[0]; want ??= e && hypot(e.x - u.x, e.z - u.z) < 24 ? atan2(e.z - u.z, e.x - u.x) : null; if (want !== null) u.yaw += clamp(wrap(want - u.yaw), -.8 * dt, .8 * dt);
        if (o.type === 'hold' && e && u.kind !== 'bow' && this.space(u, e) < 3.4) u.order = { type: 'attack', to: e, own: true };        // a company does not wait to be cut down
      }
      // Friends make room for one another.
      for (const e of this.units) if (e !== u && e.side === u.side && e.state !== 'rout' && e.state !== 'gone') { const s = this.space(u, e); if (s < .4) { const a = atan2(u.z - e.z, u.x - e.x) + (u.moving ? .5 : 0), p = min(2.4, .8 + (.4 - s)) * dt * (u.moving ? 1 : .5); u.x += cos(a) * p; u.z += sin(a) * p; } }
      this.keepIn(u);
    }
    keepIn(u) { u.x = clamp(u.x, -R.x + 2, R.x - 2); u.z = clamp(u.z, -R.z + 2, R.z - 2); }
    // A company that has beaten its man looks for the next one near by.
    onward(u) { if (u.kind === 'bow') return; const e = this.units.filter(e => e.side !== u.side && e.state !== 'rout' && e.state !== 'gone' && this.sees(u.side, e) && hypot(e.x - u.x, e.z - u.z) < 17).sort((p, q) => hypot(p.x - u.x, p.z - u.z) - hypot(q.x - u.x, q.z - u.z))[0]; if (e) u.order = { type: 'attack', to: e, own: true }; }
    // The first shock.
    meet(u, e) {
      if (u.sprung > 0 && u.kind !== 'bow') { e.heart -= 12; u.rush = max(u.rush, 5); this.say('ambush', { u, e }); this.log.push({ k: 'ambush', side: u.side, kind: u.kind, t: this.time }); u.sprung = 0; }
      if (u.kind !== 'horse' || u.momentum < .55) return; const braced = e.kind === 'spear' && this.face(e, u) < 1.05 && !e.moving, gift = (u.army.skill('charge') ? 1.25 : 1);
      if (braced) { this.lose(u, u.men * .1); u.heart -= 15; this.lose(e, min(e.men * .02, u.men * .1)); this.say('spiked', { u, e }); this.log.push({ k: 'spiked', side: u.side, kind: u.kind, t: this.time }); }
      else { const behind = this.face(e, u) > 1.05; this.lose(e, min(e.men * .13, u.men * .34) * gift); e.heart -= (behind ? 24 : 14) * gift; u.rush = 3.5; this.say('crash', { u, e, behind }); this.log.push({ k: 'crash', side: u.side, kind: e.kind, behind, t: this.time }); }
      u.momentum = 0;
    }
    worth(u, attack) { const q = u.lead === null || u.lead === undefined ? null : this.g.s.gens[u.lead]; return u.army.heart * (1 + W.wingRules.officer * (q ? attack ? q.atk : q.def : 0)); }
    fight(u, dt) {
      if (!u.foes.length || u.state === 'rout') { u.pressed = 0; return; } u.pressed = 0;
      for (const e of u.foes) {
        const a = this.face(e, u), side = a < 1.05 ? 1 : a < 2.1 ? R.flank : R.rear, busy = e.breaking > .7 ? R.rear : 1, set = side === 1 && e.still > 2 && e.order.type === 'hold' ? e.army.skill('wall') ? .74 : 1 / R.set : 1, share = u.men / u.foes.length;
        const up = this.height(u.x, u.z) - this.height(e.x, e.z), ground = up > .7 ? R.high : up < -.7 ? 1 / R.high : 1, wade = this.wet(u.x) ? .82 : 1, wood = u.wood && u.kind === 'horse' ? .65 : 1, q = clamp(this.worth(u, true) / this.worth(e, false), .3, 3);
        const cut = R.bite * share ** R.mass * e.men ** (1 - R.mass) * q * MATCH[u.kind][e.kind] * max(side, busy) * set * ground * wade * wood * (u.rush > 0 ? R.rush : 1) * (.7 + .3 * clamp(u.heart / 60, 0, 1)) / (e.side === this.attacker ? 1 : R.home) * dt; this.lose(e, cut);
        if (side > 1) { e.heart -= (side === R.rear ? 3 : 1.7) * dt; e.pressed = side; if (!e.turnedOn) { e.turnedOn = true; this.say('flank', { u, e }); this.log.push({ k: 'flank', side: u.side, kind: e.kind, t: this.time }); } } else if (e.foes.length === 1) e.turnedOn = false;
      }
    }
    lose(u, men) { const m = min(men, u.men); u.men -= m; u.heart -= m / u.start * R.nerve; }
    reachOf(u) { return R.range + (this.height(u.x, u.z) > 1 ? 5 : 0); }
    shoot(u, dt) {
      if (u.kind !== 'bow' || u.state === 'rout' || u.foes.length || u.moving) return; u.reload -= dt; if (u.reload > 0) return; const far = this.reachOf(u), o = u.order.type === 'attack' ? u.order.to : null, ok = e => e && e.side !== u.side && e.state !== 'rout' && e.state !== 'gone' && this.sees(u.side, e) && hypot(e.x - u.x, e.z - u.z) < far;
      const t = ok(o) ? o : this.units.filter(ok).sort((a, b) => (a.foes.length ? 9 : 0) + hypot(a.x - u.x, a.z - u.z) - (b.foes.length ? 9 : 0) - hypot(b.x - u.x, b.z - u.z))[0]; if (!t) { u.reload = .5; return; }
      u.reload = R.volley * (.9 + .2 * this.rnd()); const key = 'fire' + u.army.key, fire = t.wood && this.b[key]; if (fire) this.b[key] = false; this.air ??= []; this.air.push({ u, t, left: 1.05, men: u.men, fire }); this.say('volley', { u, t, fire });
    }
    shafts(dt) {
      if (!this.air) return; for (const s of this.air) { s.left -= dt; if (s.left > 0) continue; const e = s.t; if (e.state === 'gone' || e.state === 'rout') continue;
        const loss = min(e.men * .08, s.men * R.arrow * ARROWS[e.kind] * clamp(this.worth(s.u, true) / this.worth(e, false), .5, 1.8) * (e.wood ? .5 : 1) * (e.foes.length ? .6 : 1)); this.lose(e, loss); e.heart -= 1.1; if (s.fire) { this.lose(e, e.men * .2); e.heart -= 18; this.log.push({ k: 'fire', side: s.u.side, kind: e.kind, t: this.time }); } this.say('rain', { e, fire: s.fire, side: s.u.side }); }
      this.air = this.air.filter(s => s.left > 0);
    }
    // Men fight better when their general is among them, and worse when his enemy is.
    voice(dt) { for (const h of this.heroes.all) { if (h.out || h.hp <= 0) continue; for (const u of this.units) { if (u.state === 'rout' || u.state === 'gone') continue; const d = hypot(u.x - h.x, u.z - h.z) - max(u.hw, u.hd) * .6; if (d < R.aura) { if (u.side === h.side) u.heart = min(100, u.heart + (u.foes.length ? .55 : 1.4) * dt); else if (h.felled) u.heart -= .22 * dt; } } } }
    nerve(u, dt) {
      if (u.state === 'rout') return; const rally = u.army.skill('rally') ? 1.4 : 1; if (!u.foes.length) u.heart = min(100, u.heart + (u.state === 'stand' ? .9 : .3) * rally * dt); const his = sum(u.foes.map(e => e.men)); if (his > u.men * 2.2) u.heart -= .8 * dt;
      if (u.heart > R.breakAt && u.men > u.start * .16) return;
      u.state = 'rout'; u.away = 0; u.order = { type: 'back' }; u.army.broke++; this.say('rout', { u }); this.log.push({ k: 'rout', side: u.side, kind: u.kind, t: this.time });
      for (const e of this.units) { if (e === u || e.state === 'rout' || e.state === 'gone') continue; const d = hypot(e.x - u.x, e.z - u.z); if (e.side === u.side) { if (d < 20) e.heart -= 9; } else if (d < 20) e.heart = min(100, e.heart + 9); }
    }
    gone(u) { if (u.state === 'gone') return; u.army.fled += u.men * R.flight; u.men = 0; u.state = 'gone'; u.figs = []; }
    wound(f) { const side = f.side; this.say('fallen', { side }); this.log.push({ k: 'fallen', side, t: this.time }); for (const u of this.units) if (u.side === side) u.heart -= R.wounded; else u.heart = min(100, u.heart + 8); }
    fell(s, by) { const u = s.unit; this.drop(s); this.lose(u, this.per * R.fell); u.heart -= R.awe; }
    drop(s) { const u = s.unit, i = u.figs.indexOf(s); if (i < 0) return; u.figs.splice(i, 1); s.gone = true; for (const f of u.figs) if (f.file === s.file && f.rank > s.rank) f.rank--; this.fallen.push({ x: s.x, z: s.z, yaw: s.yaw, t: 0, kind: u.kind, side: u.side, id: s.id, kx: s.kx || 0, kz: s.kz || 0 }); if (this.fallen.length > 40) this.fallen.shift(); if (u.figs.length) this.dress(u); }

    /* ---- every man ---- */
    men(u, dt) {
      if (u.state === 'gone') return; const horse = u.kind === 'horse', top = horse ? 7.4 : 3.9, routed = u.state === 'rout';
      if (!routed) { const keep = max(1, ceil(u.full * u.men / u.start)); while (u.figs.length > keep) { const front = u.figs.filter(f => f.foe && !f.foe.gone), pool = front.length ? front : u.figs.filter(f => !f.rank); this.drop((pool.length ? pool : u.figs)[floor(this.rnd() * (pool.length || u.figs.length))]); } }
      const rivals = u.foes.length ? u.foes.flatMap(e => e.figs) : null, heroes = this.heroes.all.filter(h => h.side !== u.side && !h.out && h.hp > 0 && hypot(h.x - u.x, h.z - u.z) < max(u.hw, u.hd) + 9);
      for (const f of u.figs) {
        f.flinch = max(0, f.flinch - dt * 2.6); f.rest = max(0, f.rest - dt); let gx, gz, face = u.yaw, hurry = top, strike = 0;
        if (routed) { const a = (u.side ? 0 : PI) + (f.phase - PI) * .22; gx = f.x + cos(a) * 9; gz = f.z + sin(a) * 9; hurry = top * (.95 + .12 * sin(f.phase)); f.foe = null; f.act = null; }
        else {
          const p = this.slot(u, f); gx = p.x; gz = p.z; hurry = min(top, max(u.moving ? u.speed * 1.35 : 2.6, .6));
          const h = heroes.find(h => hypot(h.x - f.x, h.z - f.z) < (f.token ? 9 : 5.5)); if (h) { const r = this.brave(f, h, dt); if (r) { gx = r.x; gz = r.z; face = r.face; strike = r.strike; hurry = r.hurry; } }
          else if (rivals) {
            f.act = null; f.token = false; f.look -= dt; if (f.look <= 0 || f.foe?.gone) { f.look = .35 + .3 * this.rnd(); let best = null, low = f.rank > 2 ? 2.6 : 4.4; for (const e of rivals) { const d = hypot(e.x - f.x, e.z - f.z); if (d < low) { low = d; best = e; } } f.foe = best; }
            const e = f.foe; if (e && !e.gone) { const a = atan2(e.z - f.z, e.x - f.x), d = hypot(e.x - f.x, e.z - f.z), keep = horse || e.unit.kind === 'horse' ? 1.7 : 1.15; face = a; const lead = clamp(d - keep, -.6, 1.6); gx = f.x + cos(a) * lead + cos(a + PI / 2) * .5 * sin(this.time * 1.3 + f.phase); gz = f.z + sin(a) * lead + sin(a + PI / 2) * .5 * sin(this.time * 1.3 + f.phase); if (hypot(gx - p.x, gz - p.z) > 4.2) { gx = p.x; gz = p.z; } hurry = 2.3; if (d < keep + .8) strike = max(0, sin(this.time * (horse ? 3.4 : 4.6) + f.phase)) ** 3; }
          } else { f.foe = null; f.act = null; f.token = false; }
        }
        const dx = gx - f.x, dz = gz - f.z, d = hypot(dx, dz), s = min(d, hurry * dt * (d > .5 ? 1 : max(.15, d * 2))); let vx = d > .02 ? dx / d * s : 0, vz = d > .02 ? dz / d * s : 0; if (f.flinch > .3) { vx = vz = 0; }
        f.x += vx + f.kx * dt; f.z += vz + f.kz * dt; const drag = exp(-dt * 5); f.kx *= drag; f.kz *= drag; const v = s / max(dt, 1e-4); f.run += (clamp(v / (horse ? 6.2 : 3), 0, 1.25) - f.run) * (1 - exp(-dt * 9)); f.step += s * (horse ? 1.25 : 3.1);
        const to = v > 1.1 && !strike && !f.act ? atan2(dz, dx) : face, back = v > 1.1 && !routed && u.order.type === 'back' && u.kind !== 'horse'; f.yaw += wrap((back ? u.yaw : to) - f.yaw) * (1 - exp(-dt * (horse ? 5 : 9))); f.attack += (strike - f.attack) * (1 - exp(-dt * 18));
        for (const h of this.heroes.all) if (!h.out && !h.gone) { const x = f.x - h.x, z = f.z - h.z, q = hypot(x, z), own = h.side === u.side, r = horse ? 1.35 : own ? 1.7 : .8; if (q < r && q > .001) { const k = own ? 1 - exp(-dt * 7) : 1, t = mix(q, r, k); f.x = h.x + x / q * t; f.z = h.z + z / q * t; } }
      }
    }
    // A soldier with a general in front of him. Three at a time find the nerve to strike; the rest keep a spear's length away.
    brave(f, h, dt) {
      const a = atan2(h.z - f.z, h.x - f.x), d = hypot(h.x - f.x, h.z - f.z), horse = f.unit.kind === 'horse', reach = horse ? 2.7 : 2.1; h.crowd ??= new Set(); for (const s of h.crowd) if (s.gone || !s.token || s.unit.state === 'rout' || hypot(s.x - h.x, s.z - h.z) > 9) { s.token = false; h.crowd.delete(s); }
      if (!f.token && f.rest <= 0 && !f.flinch && d < 4.6 && h.crowd.size < 3) { f.token = true; h.crowd.add(f); } if (f.flinch > 0) { f.act = null; }
      let want = 2.7 + .5 * sin(f.phase), strike = 0, hurry = 2.2;
      if (f.token) { want = reach - .45; hurry = 3.3; if (!f.act && d < reach && f.rest <= 0) f.act = { t: 0, at: .52 + .25 * this.rnd(), done: false }; }
      if (f.act) { const q = f.act; q.t += dt; hurry = .3; strike = q.t < q.at ? -.55 * clamp(q.t / .3, 0, 1) : clamp(1.35 - (q.t - q.at) / .3, 0, 1); if (!q.done && q.t >= q.at) { q.done = true; if (d < reach + .35) this.heroes.jab(h, f); } if (q.t > q.at + .5) { f.act = null; f.rest = 1.3 + 1.6 * this.rnd(); f.token = false; h.crowd.delete(f); } }
      const away = d - want, side = f.token ? 0 : .35 * sin(this.time * .8 + f.phase); return { x: f.x + cos(a) * away + cos(a + PI / 2) * side, z: f.z + sin(a) * away + sin(a + PI / 2) * side, face: a, strike, hurry };
    }

    /* ---- the end ---- */
    judge() {
      for (const a of this.army) { const own = this.standing(a.side); if (own.length && sum(own.map(u => u.men)) < a.start * .14) for (const u of own) u.heart = 0; }
      const mine = this.standing(0), his = this.standing(1); if (mine.length && his.length && this.time < R.span) return; let won;
      if (!mine.length || !his.length) won = mine.length > 0; else { this.dusk = true; const at = this.attacker, a = this.army[at], d = this.army[1 - at]; won = (d.broke > a.broke && this.force(at) > this.force(1 - at)) === (at === 0); }   // at dusk the gates stay shut unless the line has given way
      this.finish(won);
    }
    force(side) { return sum(this.standing(side).map(u => u.men * u.army.heart)); }
    finish(won) { this.won = won; this.over = won === (this.attacker === 0) ? 'win' : 'lose'; this.b.over = this.over; for (const u of this.units) { if (u.side === (won ? 1 : 0) && u.state !== 'gone' && u.state !== 'rout') { u.state = 'rout'; u.away = 0; } u.foes = []; if (u.state !== 'rout') u.order = { type: 'hold' }; } this.sync(); this.say('over', { won }); }
    count(side) { const a = this.army[side]; return sum(this.units.filter(u => u.side === side).map(u => u.men)) + a.fled; }
    sync() { this.b[this.sides[0]] = this.count(0); this.b[this.sides[1]] = this.count(1); this.b.round = 4; }
    retreat() { for (const u of this.units) if (!u.side) u.men *= .9; this.sync(); this.b.withdrew = true; this.won = false; this.over = this.b.over = this.attacker === 0 ? 'lose' : 'win'; if (this.attacker) this.b.yield = true; this.log.push({ k: 'left', side: 0, t: this.time }); return this; }
    // Leave the rest to your officers.
    officers(on) { if (this.minds[0] && !this.minds[0].spare) return; if (!on) { this.minds[0] = null; return; } const m = this.minds[0] = new Commander(this, 0, 'plain', this.army[0]); m.spare = true; m.eager = this.time + 5; }
    delegate(on = true) { this.minds[0] = on ? new Commander(this, 0, 'plain', this.army[0]) : null; return this; }
    auto() { this.mine = false; this.delegate(); let n = 0; while (!this.over && n++ < 9000) { this.step(1 / 20); this.events.length = 0; } return this; }
  }

  /* ---- a commander's mind: what to throw at whom, and when ---- */
  class Commander {
    constructor(f, side, wits, army) {
      Object.assign(this, { f, side, wits, army }); this.attacks = f.attacker === side; const r = f.rnd();
      this.eager = { bold: 0, plain: this.attacks ? 3 : 24, wary: this.attacks ? 10 : 999, sly: this.attacks ? 5 : 34 }[wits] + 4 * r; this.wild = { bold: .24, plain: .26, wary: .18, sly: .14 }[wits]; this.clock = 1.2; this.stung = 0;
    }
    think(dt) {
      this.clock -= dt; if (this.clock > 0) return; this.clock = .8 + .6 * this.f.rnd(); const { f, side } = this, mine = f.standing(side), his = f.standing(1 - side).filter(e => f.sees(side, e)); if (!his.length) { for (const u of mine) if (u.order.type === 'hold' && f.time > 12) f.command(u, { type: 'move', x: 0, z: u.z }); return; }
      const near = min(...his.flatMap(e => mine.map(u => f.space(u, e)))), hit = mine.some(u => u.foes.length), go = f.time > this.eager || hit || near < 13; if (mine.some(u => u.kind !== 'bow' && u.men < u.start * .93)) this.stung += 1; const ready = go || this.stung > 14;
      for (const u of mine) if (!this.spare || this.idle(u, his)) this.direct(u, mine, his, ready);
    }
    // While the player is fighting with his own hands, officers look after any company he has not told what to do.
    idle(u, his) { const f = this.f, o = u.order; if (!u.word) return true; if (o.type === 'attack' || u.word === 'hold' || u.word === 'follow' || u.word === 'back') return false; if (o.type === 'move') return false; if (u.word === 'attack' || his.some(e => f.space(u, e) < 9)) { u.word = null; return true; } return false; }
    ratio(u, e) { const f = this.f; return u.men * f.worth(u, true) * MATCH[u.kind][e.kind] / (e.men * f.worth(e, false) * MATCH[e.kind][u.kind]); }
    direct(u, mine, his, ready) {
      const f = this.f, rnd = f.rnd, dir = this.side ? -1 : 1, d = e => hypot(e.x - u.x, e.z - u.z);
      if (u.kind === 'bow') {
        const rider = his.find(e => e.kind === 'horse' && d(e) < 15 && !e.foes.length), shield = mine.find(m => m.kind === 'spear') || mine.find(m => m.kind === 'foot'); if (u.foes.length) return; if (rider && shield) return f.command(u, { type: 'move', x: shield.x - dir * 7, z: shield.z });
        const t = his.slice().sort((a, b) => d(a) - d(b))[0]; if (d(t) < f.reachOf(u) * .95) { if (u.order.type !== 'hold') f.command(u, { type: 'hold' }); return; } if (!ready) return; const front = mine.filter(m => m.kind !== 'bow' && m.kind !== 'horse').sort((a, b) => d(a) - d(b))[0]; return front ? f.command(u, { type: 'move', x: front.x - dir * 8, z: mix(u.z, front.z, .5) }) : f.command(u, { type: 'attack', to: t });
      }
      if (u.foes.length) { if (u.order.type !== 'attack') f.command(u, { type: 'attack', to: u.foes[0] }); if (u.kind === 'horse' && u.foes[0].kind === 'spear' && u.heart < 70 && !u.pressed && f.face(u.foes[0], u) < 1.05 && rnd() < .5) f.command(u, { type: 'move', x: u.x - dir * 13, z: clamp(u.z * 1.3, -20, 20) }); return; }
      if (u.order.type === 'move' && u.kind === 'horse' && rnd() < .8 && hypot(u.order.x - u.x, u.order.z - u.z) > 3) return;
      const press = u.kind === 'horse' ? 1.2 : 1; const list = his.map(e => {
        const a = abs(wrap(atan2(u.z - e.z, u.x - e.x) - e.yaw)), side = a > 2.1 ? R.rear : a > 1.05 ? R.flank : 1, busy = e.foes.length ? 1.35 : 1, taken = mine.filter(m => m !== u && m.order.type === 'attack' && m.order.to === e).length; let s = clamp(this.ratio(u, e), .1, 4) ** .6 * side * busy * press / (1 + d(e) / 24) / (1 + .28 * taken); if (u.kind === 'horse' && e.kind === 'spear' && !e.foes.length) s *= .35; return { e, s: s * (1 + this.wild * (rnd() + rnd() - 1) * 2) };
      }).sort((a, b) => b.s - a.s), t = list[0];
      if (!ready) { const hill = f.hills[0]; if (hill && u.kind === 'spear' && !this.attacks && u.order.type === 'hold' && hypot(hill.x - u.x, hill.z - u.z) > 4 && !this.taken) { this.taken = true; f.command(u, { type: 'move', x: hill.x, z: hill.z }); } return; }
      if (u.order.type === 'attack' && u.order.to === t.e) return;
      if (u.order.type === 'attack' && list.find(x => x.e === u.order.to)?.s > t.s * .75) return;
      f.command(u, { type: 'attack', to: t.e });
      // Horsemen ride round to the side if nobody has pinned the enemy down.
      if (u.kind === 'horse' && d(t.e) > 9 && abs(wrap(atan2(u.z - t.e.z, u.x - t.e.x) - t.e.yaw)) < 1.2) { const s = (u.z || .1) > t.e.z ? 1 : -1, z = clamp(t.e.z + s * (t.e.hw + 8), -R.z + 4, R.z - 4); u.via = { x: t.e.x + (t.e.side ? 1 : -1) * 3, z }; }
    }
  }
  W.Fray = Fray; W.FrayCommander = Commander;
  if (typeof module !== 'undefined') module.exports = Fray;
})((typeof window !== 'undefined' ? window : globalThis).WARFARE);
