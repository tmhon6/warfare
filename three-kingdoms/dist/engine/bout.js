/* A duel on foot: a fighting game in a ring of soldiers. Rules, clock and the rival's mind only: no page and no drawing, so bots can
   fight it without a browser. Both generals obey the same rules. Everything hangs on distance and on a circle of answers:
     a strike beats a heavy blow that is still winding up, a heavy blow breaks a guard, a guard stops strikes, and a dodge makes any blow miss. */
(function (W) {
  'use strict';
  const { sin, cos, PI, abs, min, max, hypot, atan2 } = Math, clamp = (x, a, b) => max(a, min(b, x)), wrap = a => atan2(sin(a), cos(a));
  const R = W.boutRules = {
    span: 90, ring: 7.4, body: .98,                                         // seconds, metres to the shield wall, and how close two men can stand
    walk: 3.5, back: 2.7, side: 3.1, guardWalk: 1.5,
    parry: .16, reguard: .34,                                               // a guard raised this late turns the blow; a guard flicked on and off does not
    dodge: { time: .36, free: [.03, .27], far: 2.5, cost: 21 }, breath: 24, tired: .6, cost: { strike: 7.5, slow: 16 },   // breath a second, and what blows cost
    stagger: .85, broken: 1.25, down: .62, rise: .42, wall: { hurt: 4, stun: .5, speed: 2.2 },
    counter: 1.3, flank: 1.2, chip: .12, wound: .66, mercy: .84                          // every blow is scaled by the last, to set how long a duel runs
  };
  // start: wind-up. live: the blade can hit. rest: recovery. arc: how wide it sweeps, in radians. step: speed of the lunge. crack: breath a guard loses.
  const MOVES = W.boutMoves = {
    s1: { start: .17, live: .1, rest: .25, reach: 2.45, arc: 1.3, hurt: 4.2, push: 1.3, stun: .36, step: 3.4, crack: 5, strike: 's2', heavy: 'sweep', pose: 'chop' },
    s2: { start: .15, live: .1, rest: .27, reach: 2.45, arc: 1.5, hurt: 4.2, push: 1.4, stun: .38, step: 3.4, crack: 5, strike: 's3', heavy: 'smash', pose: 'rise' },
    s3: { start: .22, live: .1, rest: .44, reach: 3.05, arc: .55, hurt: 7.5, push: 5, stun: .52, step: 5.4, crack: 9, pose: 'thrust' },
    dash: { start: .15, live: .12, rest: .36, reach: 2.95, arc: .55, hurt: 6.5, push: 3.4, stun: .46, step: 6.5, crack: 8, heavy: 'smash', pose: 'thrust' },
    heavy: { start: .5, live: .13, rest: .46, reach: 2.85, arc: .8, hurt: 13, push: 3, down: true, step: 2.8, crack: 52, slow: true, pose: 'over' },
    sweep: { start: .34, live: .16, rest: .42, reach: 2.75, arc: 3.4, hurt: 9.5, push: 2.4, down: true, step: 1.6, crack: 34, slow: true, pose: 'sweep' },
    smash: { start: .4, live: .12, rest: .5, reach: 2.6, arc: .9, hurt: 13, push: 2.6, down: true, step: 0, leap: 2.2, crack: 48, slow: true, pose: 'leap' },
    leap: { start: .52, live: .12, rest: .5, reach: 2.35, arc: .95, hurt: 14, push: 2.6, down: true, step: 0, leap: 3.7, crack: 48, slow: true, pose: 'leap' },
    // Signature moves, one for each kind of talent.
    crush: { start: .5, live: .16, rest: .5, reach: 3.1, arc: 1.2, hurt: 27, push: 6, down: true, step: 0, leap: 4.6, crack: 80, armour: true, art: true, pose: 'leap' },
    storm: { start: .34, live: .72, rest: .46, reach: 2.75, arc: 7, hurt: 6.6, hits: 4, push: .9, stun: .5, step: 3.6, crack: 20, art: true, pose: 'spin' },
    circle: { start: .36, live: .2, rest: .4, reach: 3.2, arc: 7, hurt: 16, push: 5, down: true, step: 0, crack: 60, heal: 14, art: true, pose: 'sweep' },
    ruse: { start: .62, live: .12, rest: .4, reach: 2.6, arc: 1.4, hurt: 21, push: 3, down: true, step: 0, crack: 60, vanish: true, art: true, pose: 'over' }
  };
  W.boutArt = skills => { const has = k => (skills || []).includes(k); return has('charge') || has('duel') ? 'crush' : has('swift') || has('ambush') ? 'storm' : has('insight') || has('fire') ? 'ruse' : 'circle'; };
  // Three kinds of weapon. A glaive is slow, wide and heavy; a sword is quick and short.
  const ARMS = W.boutArms = { spear: { reach: 1, pace: 1, hurt: 1, arc: 1 }, glaive: { reach: 1.02, pace: .92, hurt: 1.13, arc: 1.25 }, sword: { reach: .9, pace: 1.13, hurt: .94, arc: 1.1 } };

  class Fighter {
    constructor(o, x, yaw) {
      Object.assign(this, { x, z: 0, y: 0, vx: 0, vz: 0, yaw, hp: 100, breath: 100, spirit: 15, state: 'free', t: 0, move: null, done: 0, guarding: false, guardAge: 9, lastGuard: 9, combo: 0, comboAge: 9, buffer: null, bufferAge: 9, want: { x: 0, z: 0, guard: false }, atk: o.atk, def: o.def, arm: ARMS[o.arm] || ARMS.spear, art: W.boutArt(o.skills) });
      this.haste = this.arm.pace * (.94 + .02 * o.atk);
    }
    // Out of breath, his arms are lead.
    get pace() { return this.spent ? this.haste * .64 : this.haste; }
    get free() { return this.state === 'free'; }
    get helpless() { return ['hit', 'stagger', 'down', 'rise', 'block'].includes(this.state); }
    get safe() { return this.state === 'down' || this.state === 'rise' || this.state === 'dodge' && this.t >= R.dodge.free[0] && this.t <= R.dodge.free[1] || this.gone; }
    press(what) { this.buffer = what; this.bufferAge = 0; }
  }

  class Bout {
    constructor({ mine, his, rnd, gentle }) {
      this.rnd = rnd || Math.random; this.me = new Fighter(mine, -2.6, 0); this.foe = new Fighter(his, 2.6, PI); this.me.key = 'me'; this.foe.key = 'foe'; this.all = [this.me, this.foe];
      this.power = (a, d) => clamp(1 + .042 * (a.atk - d.def), .82, 1.22); this.time = 0; this.hold = 1.5; this.over = null; this.events = []; this.gentle = !!gentle; this.mind = new Mind(this, this.foe, this.me, his.wits, gentle);
    }
    say(k, x) { this.events.push({ k, ...x }); }
    other(f) { return f === this.me ? this.foe : this.me; }
    gap() { return hypot(this.me.x - this.foe.x, this.me.z - this.foe.z); }
    bearing(f) { const o = this.other(f); return atan2(o.z - f.z, o.x - f.x); }

    begin(f, id) {
      const m = MOVES[id], o = this.other(f); f.state = 'act'; f.move = m; f.id = id; f.t = 0; f.done = 0; f.yaw = this.bearing(f); f.guarding = false; f.blocked = false; f.gone = false; const cost = m.art ? 0 : m.slow ? R.cost.slow : R.cost.strike; f.spent = f.breath < cost && !m.art; if (f.spent) this.say('spent', { who: f.key }); f.breath = max(0, f.breath - cost); f.pause = .3;
      if (m.leap) f.jump = clamp(hypot(o.x - f.x, o.z - f.z) - 1.45, 0, m.leap) / m.start * f.pace; this.say('move', { who: f.key, id, art: !!m.art });
      if (m.art) { f.spirit = 0; this.hold = .62; this.say('art', { who: f.key, art: id }); if (m.heal) { f.hp = min(100, f.hp + m.heal); f.breath = 100; } }
    }
    // What a fighter may do next, from the button he pressed last.
    answer(f) {
      const b = f.buffer; if (!b || f.bufferAge > .24) return; const m = f.move, chain = f.state === 'act' && !m.art && f.t >= (m.start + m.live) / f.pace, d = this.gap();
      if (b === 'dodge') { if (f.free || chain || f.state === 'act' && m.slow && f.t < m.start * .6 / f.pace) return this.dodge(f); return; }
      if (f.free) {
        if (b === 'art') { if (f.spirit < 100) { f.buffer = null; return; } f.buffer = null; return this.begin(f, f.art); }
        f.buffer = null; const push = f.want.x * cos(this.bearing(f)) + f.want.z * sin(this.bearing(f)), across = abs(f.want.x * -sin(this.bearing(f)) + f.want.z * cos(this.bearing(f)));
        if (b === 'strike') return this.begin(f, f.dashed > 0 || push > .6 && d > 2.8 ? 'dash' : 's1');        // running in, or out of a roll: a lunge
        return this.begin(f, push > .5 && d > 2.5 ? 'leap' : across > .6 && push < .5 ? 'sweep' : 'heavy');
      }
      if (chain) { if (b === 'art' && f.spirit >= 100 && f.landed) { f.buffer = null; return this.begin(f, f.art); } const n = m[b]; if (n) { f.buffer = null; this.begin(f, n); } }
    }
    dodge(f) {
      f.buffer = null; if (f.breath < R.dodge.cost * .7) { if (f === this.me) this.say('tired', {}); return; }
      f.breath = max(0, f.breath - R.dodge.cost); const n = hypot(f.want.x, f.want.z), a = n > .3 ? atan2(f.want.z, f.want.x) : this.bearing(f) + PI; f.state = 'dodge'; f.t = 0; f.dir = a; f.guarding = false; f.slipped = false; f.forward = cos(a - this.bearing(f)) > .5; this.say('dodge', { who: f.key, dir: a });
    }

    tick(dt) { let left = dt; while (left > 1e-6) { const s = min(1 / 120, left); this.step(s); left -= s; } }
    step(dt) {
      if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0 && !this.begun) { this.begun = true; this.say('fight', {}); } return; }
      if (this.over) { for (const f of this.all) this.run(f, dt); this.move(dt); return; }
      this.time += dt; this.mind.think(dt);
      for (const f of this.all) this.run(f, dt); this.move(dt); for (const f of this.all) if (f.state === 'act') this.reach(f);
      if (this.time >= R.span && !this.over) { const d = this.me.hp - this.foe.hp; this.end(abs(d) < 6 ? 'tie' : d > 0 ? 'me' : 'foe'); }
    }
    run(f, dt) {
      const o = this.other(f), k = f.pace; f.t += dt; f.bufferAge += dt; f.comboAge += dt; f.lastGuard += dt; f.dashed = max(0, (f.dashed || 0) - dt); if (f.comboAge > .75) f.combo = 0;
      const back = to => { f.state = to; f.t = 0; f.move = null; f.gone = false; f.y = 0; };
      if (f.state === 'act') {
        const m = f.move, a = m.start / k, b = a + m.live / k; let speed = 0;
        if (f.t < a) { f.yaw += clamp(wrap(this.bearing(f) - f.yaw), -2.4 * dt, 2.4 * dt); speed = m.step * sin(PI * clamp(f.t / a, 0, 1)) * .8; if (m.leap) { speed = f.jump; f.y = sin(PI * clamp(f.t / a, 0, 1)) * (m.art ? 1.5 : .95); } }
        else if (f.t < b) { speed = m.step * (m.hits ? 1 : .9); f.y = 0; if (m.hits) f.yaw += clamp(wrap(this.bearing(f) - f.yaw), -5 * dt, 5 * dt); }
        // The ruse: gone in the dust, then behind him.
        if (m.vanish) { f.gone = f.t > .1 && f.t < a * .72; if (!f.moved && f.t > a * .5) { f.moved = true; const y = o.yaw + PI; f.x = o.x + cos(y) * 1.5; f.z = o.z + sin(y) * 1.5; this.keep(f); f.yaw = this.bearing(f); this.say('appear', { who: f.key }); } } else f.moved = false;
        if (this.gap() < 1.2 && speed > 0 && !m.leap) speed = 0; f.vx = cos(f.yaw) * speed; f.vz = sin(f.yaw) * speed;
        if (f.t >= b && !f.missed && !f.done && !f.blocked) { f.missed = true; this.say('miss', { who: f.key, id: f.id }); }
        this.answer(f); if (f.state === 'act' && f.move === m && f.t >= b + (m.rest + (f.blocked && m.slow ? .14 : 0)) / k) { back('free'); f.missed = f.moved = false; f.landed = false; }
      } else if (f.state === 'dodge') {
        const v = R.dodge.far / R.dodge.time * PI / 2 * sin(PI * clamp(f.t / R.dodge.time, 0, 1)); f.vx = cos(f.dir) * v; f.vz = sin(f.dir) * v; f.yaw += wrap(this.bearing(f) - f.yaw) * min(1, dt * 12); if (f.t >= R.dodge.time) { back('free'); f.dashed = f.forward ? .28 : 0; }
      } else if (f.helpless) {
        const drag = Math.exp(-dt * (f.state === 'down' ? 3.6 : 6)); f.vx *= drag; f.vz *= drag; if (f.t >= f.wait) { if (f.state === 'down' && !this.over) { back('rise'); f.wait = R.rise; } else if (f.state !== 'down') back('free'); }
      } else {
        const w = f.want, n = hypot(w.x, w.z), g = w.guard && !this.over;
        if (g && !f.guarding) { f.guarding = true; f.guardAge = f.lastGuard < R.reguard || f.dull ? 9 : 0; } else if (!g && f.guarding) { f.guarding = false; f.lastGuard = 0; } f.guardAge += dt;
        const a = this.bearing(f), to = n > .05 ? cos(atan2(w.z, w.x) - a) : 0, top = f.guarding ? R.guardWalk : to > .4 ? R.walk : to < -.4 ? R.back : R.side, s = n > .05 ? top * min(1, n) / n : 0, e = 1 - Math.exp(-dt * 16);
        f.vx += (w.x * s - f.vx) * e; f.vz += (w.z * s - f.vz) * e; f.yaw += wrap(a - f.yaw) * min(1, dt * 14); if (!this.over) this.answer(f);
      }
      if (f.state === 'free') f.spent = false; if (f.guarding || f.state === 'dodge' || f.state === 'act') f.pause = max(f.pause || 0, .22); else if (f.pause > 0) f.pause -= dt; else f.breath = min(100, f.breath + R.breath * dt);
    }
    keep(f) {                              // the shield wall
      const r = hypot(f.x, f.z); if (r <= R.ring) return 0; const nx = f.x / r, nz = f.z / r, out = f.vx * nx + f.vz * nz; f.x = nx * R.ring; f.z = nz * R.ring; if (out > 0) { f.vx -= nx * out; f.vz -= nz * out; } return out;
    }
    move(dt) {
      for (const f of this.all) { f.x += f.vx * dt; f.z += f.vz * dt; const out = this.keep(f);
        if (out > R.wall.speed && (f.state === 'hit' || f.state === 'down') && !f.walled && !this.over) { f.walled = true; f.hp = max(1, f.hp - R.wall.hurt); f.wait = max(f.wait, f.t + R.wall.stun); this.say('wall', { who: f.key }); } }
      const [a, b] = this.all, d = this.gap() || .01; if (d < R.body && !a.gone && !b.gone && abs(a.y - b.y) < 1) { const p = (R.body - d) / 2, nx = (b.x - a.x) / d, nz = (b.z - a.z) / d; a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p; for (const f of this.all) this.keep(f); }
    }
    reach(f) {
      const m = f.move, o = this.other(f), k = f.pace, a = m.start / k, b = a + m.live / k; if (f.t < a || f.t > b || this.over) return; const n = m.hits || 1; if (f.done >= n || f.blocked && n === 1) return; if (m.hits && f.t < a + (f.done + .15) * (m.live / k) / n) return;
      if (this.gap() > m.reach * f.arm.reach + .12 || abs(wrap(this.bearing(f) - f.yaw)) > m.arc * f.arm.arc / 2) return;
      if (o.safe) { if (o.state === 'dodge' && !o.slipped) { o.slipped = true; o.spirit = min(100, o.spirit + 13); this.say('slip', { who: o.key }); } return; }
      f.done++; const last = f.done >= n, away = this.bearing(f), facing = abs(wrap(this.bearing(o) - o.yaw)) < 1.5;
      if (o.free && o.guarding && facing) {
        if (o.guardAge <= R.parry && !m.art) { f.state = 'stagger'; f.t = 0; f.wait = R.stagger; f.move = null; f.y = 0; f.vx = -cos(away) * 2.4; f.vz = -sin(away) * 2.4; o.breath = min(100, o.breath + 14); o.spirit = min(100, o.spirit + 15); f.buffer = null; return this.say('parry', { who: o.key }); }
        o.breath -= m.crack * (.86 + .035 * f.atk); o.hp = max(1, o.hp - (m.slow || m.art ? m.hurt * R.chip : 0)); f.blocked = true; const v = m.slow || m.art ? 4 : 2.4; o.vx = cos(away) * v; o.vz = sin(away) * v; f.vx *= .2; f.vz *= .2; o.state = 'block'; o.t = 0; o.wait = m.slow || m.art ? .34 : .17; this.say('block', { who: o.key, heavy: !!m.slow });
        if (o.breath <= 0) { o.breath = 25; o.state = 'stagger'; o.wait = R.broken; o.guarding = false; o.lastGuard = 0; this.say('broken', { who: o.key }); } return;
      }
      const counter = o.state === 'act' && o.t < (o.move.start + o.move.live) / o.pace, side = !o.helpless && !facing, tough = o.state === 'act' && o.move.armour && o.t < o.move.start / o.pace;
      o.combo++; o.comboAge = 0; const scale = o.combo < 4 ? 1 : o.combo < 6 ? .75 : .5, hurt = m.hurt * R.wound * (f === this.foe ? R.mercy : 1) * f.arm.hurt * this.power(f, o) * (counter ? R.counter : 1) * (side ? R.flank : 1) * (f.spent ? R.tired : 1) * scale; o.hp = max(0, o.hp - hurt); f.landed = true; f.spirit = min(100, f.spirit + (m.art ? 0 : hurt * 1.3)); o.spirit = min(100, o.spirit + hurt * .8);
      const fall = m.down || m.hits && last; this.say('hit', { who: o.key, hurt, id: f.id, counter, side, fall, combo: o.combo, left: o.hp, art: !!m.art });
      if (o.hp <= 0) { o.state = 'down'; o.t = 0; o.wait = 99; o.move = null; o.y = 0; o.vx = cos(away) * 5.5; o.vz = sin(away) * 5.5; return this.end(f.key); }
      if (tough) return; const v = m.push * 1.5; o.vx = cos(away) * v; o.vz = sin(away) * v; o.state = fall ? 'down' : 'hit'; o.t = 0; o.wait = fall ? R.down : m.stun * (counter ? 1.3 : 1); o.move = null; o.y = 0; o.gone = false; o.guarding = false; o.walled = false; o.buffer = null;
    }
    end(who) { if (this.over) return; this.over = who; for (const f of this.all) f.want = { x: 0, z: 0, guard: false }; this.say('over', { who }); }
    // For the record: five for the winner, and as many as his wounds are worth for the loser.
    score() {
      const worth = x => clamp(Math.round((100 - x) / 20), 0, 5), a = worth(this.foe.hp), d = worth(this.me.hp);
      if (this.over === 'me') return { A: 5, D: min(4, d) }; if (this.over === 'foe') return { A: min(4, a), D: 5 }; return this.over === 'tie' ? { A: min(a, d), D: min(a, d) } : { A: min(4, a), D: min(4, d) };
    }
  }

  /* ---- the rival's mind. He sees a blow only after his eyes catch up, and his nature decides the rest. ---- */
  const NATURE = W.boutNature = {
    bold: { near: 1.9, rate: 1.75, guard: .3, dodge: .2, parry: .12, punish: .88, heavy: .34, circle: .25, feint: .04, bait: .05 },
    wary: { near: 3.15, rate: .75, guard: .62, dodge: .2, parry: .3, punish: .92, heavy: .2, circle: .55, feint: .05, bait: .4 },
    sly: { near: 2.75, rate: 1.1, guard: .3, dodge: .46, parry: .14, punish: .88, heavy: .3, circle: .8, feint: .42, bait: .3 },
    plain: { near: 2.45, rate: 1.1, guard: .44, dodge: .22, parry: .14, punish: .88, heavy: .27, circle: .4, feint: .08, bait: .15 }
  };
  class Mind {
    constructor(b, me, him, wits, gentle, react) {
      this.b = b; this.f = me; this.o = him; this.n = NATURE[wits] || NATURE.plain; this.gentle = gentle; const skill = (me.atk + me.def - 2) / 8; this.react = react ?? .5 - .15 * skill + (gentle ? .1 : 0); this.skill = skill;
      this.seen = []; this.last = null; this.plan = null; this.wait = .5; this.side = b.rnd() < .5 ? 1 : -1; this.sideFor = .6; this.drift = 0; this.weave = .3; this.habit = { strike: 1, heavy: 1, guard: 1 }; this.follow = null; this.rest = 0;
    }
    think(dt) {
      const { b, f, o, n } = this, rnd = b.rnd, d = b.gap(), a = b.bearing(f); this.rest = max(0, this.rest - dt); this.clock = (this.clock || 0) + dt;
      // Eyes: each new blow is noticed only after his reaction time.
      if (o.move !== this.last || o.state === 'act' && o.t < dt * 1.5 && o.move !== this.mark) { if (o.move) { this.mark = o.move; this.seen.push({ at: this.clock + this.react * (.75 + .5 * rnd()), move: o.move, id: o.id }); this.habit[o.move.slow ? 'heavy' : 'strike'] += 1; } this.last = o.move; }
      if (o.guarding) this.habit.guard += dt * 1.4; for (const k in this.habit) this.habit[k] = 1 + (this.habit[k] - 1) * Math.exp(-dt * .11);
      const go = (ang, s = 1) => { f.want.x = cos(ang) * s; f.want.z = sin(ang) * s; }, stop = () => { f.want.x = f.want.z = 0; };
      while (this.seen.length && this.seen[0].at <= this.clock) { const s = this.seen.shift(); if (o.move === s.move && o.state === 'act') this.meet(s, d, a, go); }
      const p = this.plan; if (p) { p.left -= dt; if (p.left <= 0) { if (p.kind === 'guard') f.want.guard = false; this.plan = null; } }
      if (this.plan?.kind === 'guard') { const threat = o.state === 'act' && o.t < (o.move.start + o.move.live + .05) / o.pace; f.want.guard = !this.plan.late || this.clock >= this.plan.late; stop(); if (threat) this.plan.left = max(this.plan.left, .14); return; } f.want.guard = false;
      if (f.state === 'act') { this.link(d, a, go); return; } this.follow = null; if (!f.free) { stop(); if (f.state === 'hit' || f.state === 'rise') { this.was = 'hit'; this.sense = 0; } return; }
      // A man off balance, or one who has just struck at nothing, is a gift.
      const loose = o.state === 'stagger' || o.state === 'act' && o.t > (o.move.start + o.move.live) / o.pace + this.react * .4 && !o.landed || !!o.spent && o.state === 'act';
      if (loose && !this.took && this.rest <= 0) { this.took = true; if (rnd() < n.punish) { if (o.state === 'stagger' && o.wait - o.t > .62 && d < 2.9 && rnd() < .5) { go(a, .2); f.press('heavy'); } else if (d < 2.75) f.press('strike'); else if (d < 4.6) { go(a); f.press('dodge'); this.follow = 'dash'; } return; } } if (!loose) this.took = false;
      if (this.follow === 'dash' && f.dashed > 0) { f.press('strike'); this.follow = null; return; } if (f.dashed > 0 && d < 3.1 && rnd() < dt * 14) { f.press('strike'); return; }
      if (f.spirit >= 100 && this.rest <= 0 && !o.safe && (o.state === 'act' || o.helpless || rnd() < dt * .9) && d < (f.art === 'crush' ? 4.8 : f.art === 'ruse' ? 5 : 2.8)) { f.press('art'); this.rest = .8; return; }
      // A strike is too quick to answer once it has begun, so inside its reach he guards on a hunch, and the hunch grows with your habits.
      this.sense = (this.sense ?? .2) - dt; if (this.sense <= 0) { this.sense = .2; const total = this.habit.strike + this.habit.heavy, lean = this.habit.strike / total, sure = min(1, (total - 2) / 7), near = d < 3.05 && !o.helpless, closing = (o.vx * cos(a) + o.vz * sin(a)) < -.8 || o.state === 'act' || this.was === 'hit';
        if (near && f.breath > 24 && rnd() < (n.guard * (.3 + .6 * sure * lean) + .42 * sure * lean) * (this.gentle ? .5 : 1) * (closing ? 1 : .35) * (.75 + .5 * this.skill)) { this.plan = { kind: 'guard', left: .32 + .4 * rnd(), late: 0 }; f.dull = rnd() > n.parry * 1.2 + .62 * sure * max(0, lean - .55) * 2; this.was = null; return; } this.was = null; }
      // Otherwise: keep the distance his nature likes, circle, and choose a moment.
      this.sideFor -= dt; if (this.sideFor <= 0) { this.side = rnd() < .5 ? 1 : -1; this.sideFor = .6 + rnd() * 1.5; this.weave = rnd() < n.circle ? 1 : .15; this.drift = -.3 + .6 * rnd(); }
      const rage = f.hp < 40 ? 1.35 : 1, tired = f.breath < 26, near = tired ? 3.9 : n.near + this.drift, out = hypot(f.x, f.z) > R.ring - 1; let to = clamp((d - near) * 1.7, -1, 1); if (o.state === 'down' || o.state === 'rise') to = clamp((d - 2.9) * 1.4, -1, 1);
      const side = this.side * (this.weave ?? .3), x = cos(a) * to + cos(a + PI / 2) * side, z = sin(a) * to + sin(a + PI / 2) * side, len = max(1, hypot(x, z)); f.want.x = x / len; f.want.z = z / len; if (out && to < 0) { go(a + this.side * 1.2); }
      if (this.rest > 0 || tired || o.state === 'down') return;
      const rate = n.rate * rage * (this.gentle ? .55 : 1) * (.8 + .35 * this.skill), guards = this.habit.guard / (this.habit.guard + this.habit.strike + this.habit.heavy);
      if (d < 3.1 && rnd() < rate * dt * 1.5) {
        const heavy = n.heavy + (o.guarding ? .32 : 0) + guards * .35, r = rnd(), across = abs(o.vx * -sin(a) + o.vz * cos(a)) > 1.6; if (r < heavy) { if (across && rnd() < .6) go(a + PI / 2 * this.side); else go(a, .2); f.press('heavy'); this.fake = rnd() < n.feint; } else { go(a, .4); f.press('strike'); } this.string = 0; this.rest = .25;
      } else if (d >= 3.1 && d < 5.4 && rnd() < rate * dt * .42) { go(a); if (rnd() < .5) f.press('heavy'); else { f.press('dodge'); this.follow = 'dash'; } this.rest = .3; }
      else if (d < 2.7 && rnd() < n.bait * dt * 1.1 && f.breath > 55) { go(a + PI + this.side * .5); f.press('dodge'); this.rest = .15; }
    }
    // What to do about the blow he has just noticed.
    meet(s, d, a, go) {
      const { b, f, o, n } = this, rnd = b.rnd, m = s.move, time = (m.start / o.pace) - o.t, reach = m.reach * o.arm.reach + (m.leap || m.step * m.start * .7) + .25; if (d > reach || !f.free && !(f.state === 'act' && f.t > (f.move.start + f.move.live) / f.pace)) return; if (time < -.02 && !m.hits) return;
      const strike = this.habit.strike / (this.habit.strike + this.habit.heavy); let g = n.guard * (m.slow ? .35 : .75 + .5 * strike), dg = n.dodge * (m.slow ? 2.1 : .8) + (m.art ? .35 : 0); if (this.gentle) { g *= .6; dg *= .6; } if (f.breath < 24) dg = 0; if (f.breath < m.crack) g *= .3; const r = rnd();
      if (m.slow && time > .24 && d < 2.5 && rnd() < .3 + .25 * this.skill) { this.plan = null; f.want.guard = false; f.press('strike'); return; }     // beat a slow blow to it
      if (r < g) { const parry = rnd() < n.parry * (.6 + this.skill) && time > .05; this.plan = { kind: 'guard', left: max(.2, time + .25), late: parry ? this.clock + time - .07 : 0 }; f.dull = !parry; return; }
      if (r < g + dg) { const s2 = rnd() < .65 ? this.side * PI / 2 : PI; const late = time > .3; if (late) this.seen.unshift({ at: this.clock + time - .16, move: m, id: s.id, sure: s2 }); else { this.plan = null; f.want.guard = false; go(a + (s.sure ?? s2)); f.press('dodge'); this.rest = 0; } }
    }
    // In the middle of his own string: go on, change, or stop.
    link(d, a, go) {
      const { b, f, n } = this, rnd = b.rnd, m = f.move; if (m.art) return; if (this.fake && m.slow && f.t > m.start * .42) { this.fake = false; go(a + this.side * 1.1); f.press('dodge'); this.follow = 'dash'; this.rest = 0; return; }
      if (f.t < (m.start + m.live * .7) / f.pace || this.told === m && this.toldAt === f.id + f.done + this.string) return; this.told = m; this.toldAt = f.id + f.done + this.string; this.string = (this.string || 0) + 1;
      const r = rnd(); if (f.landed && f.done) { if (m.strike || m.heavy) f.press(r < .62 || !m.heavy ? 'strike' : 'heavy'); } else if (f.blocked) { if (r < .36) f.press('strike'); else if (r < .56 && m.heavy) f.press('heavy'); else this.rest = .35; } else if (r < .3 && d < 3) f.press('strike'); else this.rest = .3;
    }
  }
  W.Bout = Bout; W.BoutMind = Mind;
  if (typeof module !== 'undefined') module.exports = Bout;
})((typeof window !== 'undefined' ? window : globalThis).WARFARE);
