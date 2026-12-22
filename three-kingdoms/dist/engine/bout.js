/* A duel between two generals. Rules and clock only: no page, no drawing, so bots can fight it without a browser.
   Two things to remember, and everything follows from them:
     meet his blow from the side it comes from, and strike where his guard is not.
   Sides are 'left', 'high' and 'right' as the player sees them. */
(function (W) {
  'use strict';
  const SIDES = ['left', 'high', 'right'];
  const R = W.boutRules = {
    span: 100,                         // seconds before the armies grow tired of waiting
    parry: .36, sharp: .16,            // how early a parry may be raised, and how late for a perfect one
    miss: .42,                         // a parry raised for nothing leaves you open this long
    evade: .46, evadeCost: 24, guardCost: 15, parryCost: 7, breath: 13,   // breath out of 100, and what comes back in a second
    cut: .36, clang: .8,               // seconds a cut takes, and what striking his guard costs
    open: { base: .5, parry: .36, sharp: .56, evade: .3, most: 2.6 },     // how long he stays open after his attack
    blow: 12.5, red: 22, wrong: 1.25, hit: 3.3, finish: 7.5,                   // damage out of 100, before the generals' stars
    spirit: { parry: 6, sharp: 11, evade: 6, hit: 2.5, finish: 7, hurt: 4 },
    pass: 11                           // damage of a lance landed in a charge
  };
  // A signature move by a general's talent. Each does something different, so when to use it is a choice.
  const ARTS = W.boutArts = {
    crush: { special: 'break', damage: 23 },              // one great blow
    storm: { special: 'tiger', damage: 12, stun: 2.4 },   // knocks him open for a long moment
    circle: { special: 'sweep', damage: 13, heal: 12, breath: 100 },   // recovers breath and strength
    ruse: { special: 'rise', damage: 15, blind: 1 }       // his next attack goes wide
  };
  W.boutArt = skills => { const has = k => (skills || []).includes(k); return has('charge') || has('duel') ? 'crush' : has('swift') || has('ambush') ? 'storm' : has('insight') || has('fire') ? 'ruse' : 'circle'; };
  // How each nature fights: blows in a row, the pace of them, how often he feints, uses a blow that cannot be blocked, or answers a clumsy cut.
  const STYLE = {
    bold: { run: [3, 5], pace: .86, feint: .06, red: .24, answer: .2, shift: .26, tired: .35 },
    wary: { run: [1, 3], pace: 1.02, feint: .08, red: .14, answer: .6, shift: .14, tired: -.1 },
    sly: { run: [2, 3], pace: .98, feint: .27, red: .14, answer: .35, shift: .2, tired: 0 },
    plain: { run: [2, 3], pace: 1, feint: .1, red: .14, answer: .28, shift: .24, tired: .1 }
  };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  class Bout {
    constructor({ mine, his, rnd, gentle }) {
      this.rnd = rnd || Math.random; this.style = STYLE[his.wits] || STYLE.plain; this.wits = his.wits || 'plain';
      const edge = (a, d) => clamp(1 + .055 * (a - d), .78, 1.28);
      this.power = { me: edge(mine.atk, his.def), foe: edge(his.atk, mine.def) };
      this.haste = clamp(1.09 - .035 * his.atk, .9, 1.06);      // a master of the spear is also quicker
      this.art = { me: W.boutArt(mine.skills), foe: W.boutArt(his.skills) };
      this.hp = { me: 100, foe: 100 }; this.breath = 100; this.spirit = 20; this.time = 0; this.gentle = !!gentle;
      this.events = []; this.over = null; this.stance = null; this.lock = 0; this.guarding = false; this.streak = 0; this.count = 0; this.wheeled = false; this.exchanges = 0;
      this.ward = null; this.used = { left: 0, high: 0, right: 0 };
      this.charge();
    }
    say(k, x) { this.events.push({ k, ...x }); }
    pick(list) { return list[Math.floor(this.rnd() * list.length)]; }
    side(not) { return this.pick(SIDES.filter(s => s !== not)); }
    get raging() { return this.hp.foe <= 45; }

    /* ---- the charge: both ride in, and his lance leans before it lands ---- */
    charge() {
      const sly = this.rnd() < this.style.feint, first = this.side(); this.phase = 'charge'; this.t = 0; this.span = 2.5;
      this.lance = { side: first, turn: sly ? { at: 1.55, to: this.side(first) } : null, choice: null }; this.say('charge', { side: first });
    }
    endCharge() {
      const his = this.lance.side, mine = this.lance.choice, guard = this.guarding;
      if (mine && mine !== his) { this.hurt('foe', R.pass * this.power.me, { side: mine, lance: true }); this.gain(R.spirit.hit * 2); }
      else if (mine) this.say('clash', { side: his });
      else if (guard) { this.breath = Math.max(0, this.breath - 20); this.say('block', { side: his, lance: true }); }
      else this.hurt('me', R.pass * this.power.foe, { side: his, lance: true });
      if (!this.over) this.face(.75);
    }

    /* ---- circling: a moment to breathe, or to strike first ---- */
    face(t) { this.phase = 'face'; this.t = 0; this.span = t ?? .7 + .5 * this.rnd(); this.ward = this.side(); this.probed = false; this.say('face', { ward: this.ward }); }

    /* ---- his attack: a run of blows, one after another ---- */
    assault(quick) {
      const [a, b] = this.style.run, rage = this.raging, n = clamp(a + Math.floor(this.rnd() * (b - a + 1)) + (rage && this.rnd() < .5 ? 1 : 0) - (this.exchanges < 1 ? 1 : 0), 1, 5);
      this.phase = 'assault'; this.run = []; this.met = { parry: 0, sharp: 0, evade: 0, block: 0, hurt: 0 }; this.exchanges++; let last = null, twice = null;
      for (let i = 0; i < n; i++) {
        let s = this.pick(SIDES); if (s === last && s === twice) s = this.side(s); twice = last; last = s;
        const red = i === n - 1 && this.exchanges > 1 && this.rnd() < this.style.red * (rage ? 1.7 : 1), feint = !red && this.exchanges > 1 && this.rnd() < this.style.feint * (rage ? 1.2 : 1);
        const pace = this.style.pace * this.haste * (rage ? .86 : 1) * (this.gentle && this.exchanges < 3 ? 1.3 : 1);
        const wind = (i ? .62 + .16 * this.rnd() : quick ? .62 : .98) * pace * (red ? 1.35 : 1);
        this.run.push({ side: s, red, wind: feint ? wind + .3 : wind, feint: feint ? { at: .46 * pace, from: this.side(s) } : null });
      }
      if (this.blind) { this.blind = false; this.run[0].wide = true; }
      this.next();
    }
    next() {
      const b = this.run.shift(); if (!b) return this.openUp();
      this.blow = { ...b, left: b.wind, total: b.wind, shown: b.feint ? b.feint.from : b.side }; this.say('wind', { side: this.blow.shown, red: b.red, time: b.wind });
    }
    land() {
      const b = this.blow, s = this.stance; this.blow = null;
      if (b.wide) { this.met.evade++; this.say('wide', { side: b.side }); this.gap = .2; return; }
      if (this.dodge > 0) { this.met.evade++; this.gain(R.spirit.evade); this.say('evade', { side: b.side, red: b.red }); }
      else if (s && s.side === b.side && !b.red) {
        const sharp = s.age <= R.sharp; this.met[sharp ? 'sharp' : 'parry']++; this.gain(sharp ? R.spirit.sharp : R.spirit.parry); this.breath = Math.min(100, this.breath + (sharp ? 16 : 10)); this.streak++; this.stance = null; this.lock = 0;
        this.say('parry', { side: b.side, sharp });
      } else if (this.guarding && !b.red && this.winded <= 0) {
        this.met.block++; this.breath -= R.guardCost * this.power.foe; this.streak = 0; this.say('block', { side: b.side });
        if (this.breath <= 0) { this.breath = 0; this.winded = 1.15; this.guarding = false; this.say('winded', {}); }
      } else { this.met.hurt++; this.streak = 0; this.stance = null; this.hurt('me', (b.red ? R.red : R.blow) * (s && s.side !== b.side ? R.wrong : 1) * this.power.foe, { side: b.side, red: b.red, wrong: s && s.side !== b.side, guard: this.guarding }); }
      this.gap = .16;
    }

    /* ---- your turn: he is open, but for the side his weapon covers ---- */
    openUp() {
      const m = this.met, o = R.open; this.phase = 'open'; this.cuts = []; this.blow = null; this.gap = 0;
      const answered = m.parry + m.sharp + m.evade;
      this.window = answered ? clamp(o.base + o.parry * m.parry + o.sharp * m.sharp + o.evade * m.evade * .6 + this.style.tired - .12 * m.hurt, .5, o.most) : .42;
      this.full = this.window; this.ward = this.side(); this.busy = 0; this.shift = null; this.say('open', { ward: this.ward, time: this.window });
    }
    cut(side) {
      if (this.busy > 0) { this.wait = side; return; }
      this.busy = R.cut; this.used[side]++;
      if (side === this.ward) {
        this.window -= R.clang; this.say('clang', { side }); this.shift = null; this.cuts = [];
        if (this.phase === 'open' && this.rnd() < this.style.answer) { this.window = 0; this.counter = true; }
        return;
      }
      this.cuts.push(side); const three = new Set(this.cuts.slice(-3)).size === 3;
      this.gain(three ? R.spirit.finish : R.spirit.hit); this.hurt('foe', (three ? R.finish : R.hit) * this.power.me, { side, finish: three, n: this.cuts.length });
      if (three) this.cuts = [];
      // He covers the wound. A cautious man guards the side you like best.
      const likes = SIDES.slice().sort((a, b) => this.used[b] - this.used[a])[0];
      this.shift = { t: this.style.shift, to: this.wits === 'wary' && this.rnd() < .5 ? likes : side };
    }

    /* ---- what the player does ---- */
    input(what, side) {
      if (this.over || this.pause > 0) return false;
      if (what === 'guard') { this.guarding = !!side && this.winded <= 0; return true; }
      if (this.winded > 0) return false;
      if (what === 'art') return this.unleash();
      if (what === 'evade') { if (this.dodge > 0 || this.lock > 0 || this.breath < R.evadeCost * .6) { if (this.breath < R.evadeCost * .6) this.say('tired', {}); return false; } this.breath = Math.max(0, this.breath - R.evadeCost); this.dodge = R.evade; this.lock = R.evade + .12; this.stance = null; this.say('dodge', { side: side || this.blow?.shown }); return true; }
      if (what !== 'side' || !SIDES.includes(side)) return false;
      if (this.phase === 'charge') { if (this.lance.choice) return false; this.lance.choice = side; this.say('aim', { side }); return true; }
      if (this.phase === 'open') { this.cut(side); return true; }
      if (this.phase === 'face') {                           // striking first: one cut, and he comes at you at once
        if (this.probed || this.lock > 0) return false; this.probed = true; this.lock = .3; this.breath = Math.max(0, this.breath - 8);
        if (side === this.ward) { this.say('clang', { side }); this.quick = true; } else { this.gain(R.spirit.hit); this.hurt('foe', R.hit * this.power.me, { side, n: 1, first: true }); }
        if (!this.over) { this.span = this.t + .34; } return true;
      }
      if (this.phase === 'assault') {
        if (this.lock > 0 || this.dodge > 0) return false;
        this.breath = Math.max(0, this.breath - R.parryCost); this.stance = { side, age: 0 }; this.lock = R.miss; this.say('raise', { side }); return true;
      }
      return false;
    }
    gain(n) { const was = this.spirit; this.spirit = Math.min(100, this.spirit + n); if (was < 100 && this.spirit >= 100) this.say('ready', {}); }
    unleash() {
      if (this.spirit < 100 || !['assault', 'open', 'face'].includes(this.phase)) return false;
      const a = ARTS[this.art.me], bold = this.phase === 'assault' && this.blow?.red;       // breaking his own great blow counts for more
      this.spirit = 0; this.stance = null; this.lock = 0; this.dodge = 0; this.pause = 1.05; this.run = []; this.blow = null; this.say('art', { who: 'me', art: this.art.me, special: a.special, broke: bold });
      if (a.heal) this.hp.me = Math.min(100, this.hp.me + a.heal); if (a.breath) this.breath = 100; if (a.blind) this.blind = true;
      this.after = () => { this.hurt('foe', a.damage * this.power.me * (bold ? 1.35 : 1), { art: true });
        if (this.over) return; if (a.stun) { this.met = { parry: 0, sharp: 0, evade: 0, block: 1, hurt: 0 }; this.openUp(); this.window = this.full = a.stun; this.say('open', { ward: this.ward, time: this.window, stun: true }); } else this.face(.8); };
      return true;
    }
    hurt(who, n, how) {
      this.hp[who] = Math.max(0, this.hp[who] - n); if (who === 'me') this.gain(R.spirit.hurt);
      this.say('hit', { who, n, ...how, left: this.hp[who] });
      if (this.hp[who] <= 0) return this.end(who === 'foe' ? 'me' : 'foe');
    }
    end(who) { if (this.over) return; this.over = who; this.phase = 'over'; this.say('over', { who }); }

    /* ---- time ---- */
    tick(dt) {
      if (this.over) return; let left = dt; while (left > 1e-6 && !this.over) { const s = Math.min(1 / 90, left); this.step(s); left -= s; }
    }
    step(dt) {
      if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) { const f = this.after; this.after = null; f?.(); } return; }
      this.time += dt; this.t += dt;
      this.lock = Math.max(0, this.lock - dt); this.dodge = Math.max(0, (this.dodge || 0) - dt); const was = this.winded > 0; this.winded = Math.max(0, (this.winded || 0) - dt); if (was && !this.winded) this.breath = Math.max(this.breath, 35);
      if (!this.guarding && this.winded <= 0) this.breath = Math.min(100, this.breath + R.breath * dt * (this.phase === 'assault' ? .7 : 1.3));
      if (this.stance) { this.stance.age += dt; if (this.stance.age > R.parry) { this.stance = null; this.say('lower', {}); } }
      if (this.phase === 'charge') {
        const l = this.lance; if (l.turn && this.t >= l.turn.at) { l.side = l.turn.to; l.turn = null; this.say('lean', { side: l.side }); }
        if (this.t >= this.span) this.endCharge();
      } else if (this.phase === 'face') {
        if (this.t < this.span) return;
        if (!this.wheeled && (this.hp.foe <= 55 || this.hp.me <= 45) && !this.probed) { this.wheeled = true; this.say('wheel', {}); return this.charge(); }
        const quick = this.quick || this.probed; this.quick = false; this.assault(quick);
      } else if (this.phase === 'assault') {
        if (this.gap > 0) { this.gap -= dt; if (this.gap <= 0) this.next(); return; }
        const b = this.blow; if (!b) return this.next(); b.left -= dt;
        if (b.feint && b.shown !== b.side && b.total - b.left >= b.feint.at) { b.shown = b.side; this.say('turn', { side: b.side, time: b.left }); }
        if (b.left <= 0) this.land();
      } else if (this.phase === 'open') {
        this.window -= dt; this.busy = Math.max(0, this.busy - dt);
        if (this.shift) { this.shift.t -= dt; if (this.shift.t <= 0) { if (this.ward !== this.shift.to) { this.ward = this.shift.to; this.say('ward', { side: this.ward }); } this.shift = null; } }
        if (!this.busy && this.wait) { const s = this.wait; this.wait = null; if (this.window > 0) this.cut(s); }
        if (this.window <= 0 && this.busy <= .12 && !this.over) { this.wait = null; const c = this.counter; this.counter = false; if (c) { this.say('answer', {}); this.assault(true); } else this.face(); }
      }
      if (this.time >= R.span && !this.over && this.phase !== 'open') { const d = this.hp.me - this.hp.foe; this.end(Math.abs(d) < 8 ? 'tie' : d > 0 ? 'me' : 'foe'); }
    }
    // Hits for the record: five for the winner, and as many as his wounds are worth for the loser.
    score() {
      const worth = x => clamp(Math.round((100 - x) / 20), 0, 5), a = worth(this.hp.foe), d = worth(this.hp.me);
      if (this.over === 'me') return { A: 5, D: Math.min(4, d) }; if (this.over === 'foe') return { A: Math.min(4, a), D: 5 };
      return this.over === 'tie' ? { A: Math.min(a, d), D: Math.min(a, d) } : { A: Math.min(4, a), D: Math.min(4, d) };
    }
  }
  W.Bout = Bout; W.boutSides = SIDES;
  if (typeof module !== 'undefined') module.exports = Bout;
})((typeof window !== 'undefined' ? window : globalThis).WARFARE);
