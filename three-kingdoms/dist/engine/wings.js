/* The battle of three wings. Rules only: no page, no drawing, no clock, so a battle can be tested without a browser.
   Each army forms a left wing, a centre and a right wing, and may keep a reserve. Every round each wing attacks, holds or
   draws the enemy on. A wing that breaks leaves the next one open, and the men who broke it turn on that flank.
   Lanes are numbered 0, 1, 2 from left to right as the player sees them, for both sides. */
(function (W) {
  'use strict';
  const R = W.wingRules = {
    rounds: 4, bite: .27,                    // how much an even fight costs in a round
    general: .04, officer: .06,              // each star of the commander for the whole army, and of an officer for his own wing
    breakAt: .42, flight: .6,                // a wing breaks when fewer than this share still stand; this share of them gets away
    flank: 1.35, fresh: 1.25,                // men striking a flank, and a reserve in its first round
    stale: .3,                               // a wing that falls back twice running fools nobody: the trap loses this much
    trust: { bold: .8, plain: .66, wary: .72, sly: .45 },   // how often a commander's preparations mean what they seem
    walls: 1.08,                             // men fighting in sight of their own walls
    muddle: .45,                             // how often an officer left to himself gives a poor order
    refuse: .05,                             // what refusing a duel costs in heart
    decoy: 2                                 // how large a wing looks under false standards
  };
  // What the row deals and what it takes, by order.
  const CLASH = {
    attack: { attack: [1.1, 1.1], hold: [.95, 1], lure: [.5, 1.5] },
    hold: { attack: [1, .95], hold: [.3, .3], lure: [.6, .2] },
    lure: { attack: [1.5, .5], hold: [.2, .6], lure: [.15, .15] }
  };
  const GROUND = { plain: ['open', 'open', 'wood'], hills: ['hill', 'open', 'wood'], river: ['ford', 'open', 'wood'], mountain: ['hill', 'open', 'hill'] };
  const FIGHTS = ['attack', 'hold', 'lure'];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sum = a => a.reduce((x, y) => x + y, 0);
  const chars = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h >>> 0; };

  class Wings {
    constructor(g, b) {
      this.g = g; this.b = b; this.rnd = () => g.rnd();
      this.mineA = b.att === g.s.player; this.me = this.mineA ? 'A' : 'D'; this.foe = this.mineA ? 'D' : 'A';
      this.round = 0; this.log = []; this.over = null;
      const base = GROUND[g.P[b.to].terrain || 'plain'] || GROUND.plain;
      this.ground = chars(b.to) % 2 ? base.slice().reverse() : base.slice();
      this.mult = { A: b.modA, D: g.defMult(b.to) * g.rules.homeGround * b.modD * R.walls };
      this.A = this.army('A', b.A, b.gA); this.D = this.army('D', b.D, b.gD);
      this.wits = this.temper(this[this.foe]);
      this.enemyDeploys();
      this.deploy([3, 3, 3], 1);
      this.report = this.scout();
      this.next = null;
    }
    gen(i) { return i === null || i === undefined ? null : this.g.s.gens[i]; }
    army(side, men, officers) {
      const star = side === 'A' ? 'atk' : 'def', list = officers.slice().sort((x, y) => this.worth(y) - this.worth(x));
      const best = Math.max(0, ...officers.map(i => this.gen(i)[star]));
      return { side, men, total: men, officers: list, heart: this.mult[side] * (1 + R.general * best), wings: [], reserve: 0, fled: 0, decoy: null, spent: false };
    }
    worth(i) { const g = this.gen(i); return g.atk + g.def; }
    temper(a) { const i = a.officers.slice().sort((x, y) => this.gen(y).atk - this.gen(x).atk)[0]; return this.g.wits(this.gen(i)); }
    has(i, skill) { const g = this.gen(i); return !!g && (g.skills || []).includes(skill); }
    any(a, skill) { return a.officers.some(i => this.has(i, skill)); }

    /* ---- forming up ---- */
    form(a, parts, reserve, leads) {
      const all = sum(parts) + reserve, wing = (n, i) => ({ men: a.men * n / all, start: a.men * n / all, lead: leads[i] ?? null, broken: false, free: false, fresh: false });
      a.wings = parts.map(wing); a.reserve = a.men * reserve / all;
    }
    // Officers go to the heaviest wings unless told otherwise.
    posts(a, parts) { const order = [0, 1, 2].sort((i, j) => parts[j] - parts[i]), out = [null, null, null]; order.forEach((lane, k) => { out[lane] = a.officers[k] ?? null; }); return out; }
    deploy(parts, reserve, leads, decoy) {     // the player's own line, in tenths of the army
      const a = this[this.me]; this.parts = parts.slice(); this.held = reserve;
      this.form(a, parts, reserve, leads || this.posts(a, parts)); a.decoy = decoy ?? null; return this;
    }
    enemyDeploys() {
      const a = this[this.foe], r = this.rnd(), flip = this.rnd() < .5;
      let parts, reserve;
      if (this.wits === 'bold') { parts = r < .5 ? [2, 5, 2] : [5, 3, 1]; reserve = 1; }
      else if (this.wits === 'wary') { parts = r < .5 ? [3, 3, 2] : [2, 4, 2]; reserve = 2; }
      else if (this.wits === 'sly') { parts = r < .4 ? [1, 4, 4] : r < .75 ? [4, 1, 3] : [2, 3, 4]; reserve = 10 - sum(parts); }
      else { parts = r < .5 ? [3, 4, 2] : [3, 3, 3]; reserve = 10 - sum(parts); }
      if (flip) parts.reverse();
      this.form(a, parts, reserve, this.posts(a, parts));
    }
    // What the scouts make of the enemy line: rough sizes, and from a cunning commander sometimes a lie.
    scout() {
      const w = this[this.foe].wings, sizes = w.map(x => x.men), sly = this.wits === 'sly';
      this.lied = sly && this.rnd() < .5;
      if (this.lied) { const hi = sizes.indexOf(Math.max(...sizes)), lo = sizes.indexOf(Math.min(...sizes)); [sizes[hi], sizes[lo]] = [sizes[lo], sizes[hi]]; }
      return sizes.map(n => ({ men: n * (.82 + .36 * this.rnd()), sure: false }));
    }
    // The enemy commander looks at your line too. False standards make one wing seem twice its size.
    looks(i) {
      const a = this[this.me], n = a.wings[i].men;
      if (a.decoy !== i || this.decoySeen) return n;
      return n * R.decoy;
    }

    /* ---- strength ---- */
    force(side, i, order, extra = 0) {
      const a = this[side], w = a.wings[i], g = this.gen(w.lead), ground = this.ground[i];
      let k = a.heart * (1 + R.officer * (g ? order === 'attack' ? g.atk : g.def : 0));
      if (w.fresh) k *= R.fresh;
      if (ground === 'hill' && order === 'hold') k *= 1.2;
      if (ground === 'ford' && order === 'attack') k *= .82;
      return (w.men + extra) * k;
    }
    ratio(i, side = this.me, order = 'hold') {        // my strength against his in one lane, as far as I can tell
      const other = side === 'A' ? 'D' : 'A', mine = this.force(side, i, order), his = this.force(other, i, 'hold');
      const w = this[other].wings[i], seen = side === this.me ? (this.report[i].sure ? w.men : this.report[i].men) : this.looks(i);
      return mine / Math.max(.05, his * seen / Math.max(.001, w.men));
    }

    // What an order is worth in one lane, against the orders the other side may give: his expected loss less your own, as shares.
    value(side, i, order, guess) {
      const r = Math.max(.2, Math.min(2.4, this.ratio(i, side, order))), twice = this[side].wings[i].lured ? R.stale : 0;
      return FIGHTS.reduce((v, o) => { let [deal, take] = CLASH[order][o]; if (order === 'lure' && o === 'attack') { deal -= twice; take += twice; }
        return v + guess[o] * (deal * Math.pow(r, .85) - take * Math.pow(1 / r, .85)); }, 0);
    }

    /* ---- the enemy commander ---- */
    plan() {
      const a = this[this.foe], mine = this[this.me], last = this.round === R.rounds - 1, must = this.foe === 'A', rnd = this.rnd;
      if (mine.decoy !== null && !this.decoySeen && this.round && rnd() < ({ sly: .45, bold: .1, wary: .1, plain: .2 })[this.wits]) this.decoySeen = true;
      const odds = [0, 1, 2].map(i => a.wings[i].broken || mine.wings[i].broken ? 0 : this.ratio(i, this.foe, 'attack'));
      // He weighs each order against what you did last, then leans the way his nature does.
      const lean = { bold: [.3, -.05, -.15], wary: [-.12, .16, 0], sly: [0, 0, .16], plain: [0, .03, 0] }[this.wits], heat = this.wits === 'sly' ? .16 : .1;
      const orders = [0, 1, 2].map(i => {
        if (!odds[i]) return 'hold';
        const guess = { attack: .4, hold: .35, lure: .25 }, prior = this.mind?.[i], clear = this.has(a.wings[i].lead, 'insight') ? .5 : .28;
        if (prior) for (const k of FIGHTS) guess[k] = guess[k] * (1 - clear) + (k === prior ? clear : 0);
        const scores = FIGHTS.map((o, k) => this.value(this.foe, i, o, guess) + lean[k] + heat * (rnd() + rnd() - 1) * 2 + (must && o === 'attack' ? .06 + .05 * this.round : 0));
        return FIGHTS[scores.indexOf(Math.max(...scores))];
      });
      // An army that has to take the city cannot stand and wait.
      if (must && (last || !orders.includes('attack'))) { const best = odds.indexOf(Math.max(...odds)); if (odds[best]) orders[best] = 'attack'; }
      let commit = null;
      if (a.reserve > 0) {
        const hole = a.wings.findIndex((w, i) => w.broken && mine.wings[i].free), weak = [0, 1, 2].filter(i => odds[i] && odds[i] < .7 && a.wings[i].men < a.wings[i].start * .72)[0], push = [0, 1, 2].filter(i => odds[i] > .95 && odds[i] < 1.7)[0];
        if (hole >= 0 && rnd() < .8) commit = hole; else if (weak !== undefined && rnd() < .65) commit = weak; else if (this.round && push !== undefined && rnd() < .4) commit = push; else if (last) commit = push ?? weak ?? null;
      }
      this.next = { orders, commit };
      this.tell = orders.map((o, i) => this.reads(o, i));
      return this.next;
    }
    // What you can make out of each enemy wing before the round: usually true, less so when the commander is cunning.
    reads(order, i) {
      const mine = this[this.me], a = this[this.foe];
      if (a.wings[i].broken || mine.wings[i].broken) return null;
      if (this.has(mine.wings[i].lead, 'insight') || this.g.plan() === 'scouts' && !this.round) return { order, sure: true };
      const p = R.trust[this.wits];
      return { order: this.rnd() < p ? order : FIGHTS.filter(x => x !== order)[Math.floor(this.rnd() * 2)], sure: false, odds: p };
    }

    /* ---- a round ---- */
    // orders: three words. commit: the wing that gets the reserve, or null. fire: the wooded wing to burn, or null.
    play(orders, commit = null, fire = null) {
      if (this.over) return null;
      if (!this.next) this.plan();
      const mine = this[this.me], his = this[this.foe], news = { round: this.round + 1, lanes: [], commit: {}, before: { A: this.count('A'), D: this.count('D') } };
      const send = (a, i, key) => {
        if (i === null || i === undefined || a.reserve <= 0) return;
        const w = a.wings[i];
        if (w.broken) Object.assign(w, { men: 0, start: 0, broken: false, free: false, lead: null });
        w.men += a.reserve; w.start = Math.max(w.start * .85, w.men) ; w.fresh = true; news.commit[key] = { lane: i, men: a.reserve }; a.reserve = 0;
        const other = a === mine ? his : mine; other.wings[i].free = false;
      };
      send(mine, commit, 'me'); send(his, this.next.commit, 'foe');
      const O = { [this.me]: orders.slice(), [this.foe]: this.next.orders.slice() }, burn = fire !== null && this.ground[fire] === 'wood' && this.b['fire' + this.me];
      if (burn) this.b['fire' + this.me] = false;
      const luck = () => .9 + .2 * this.rnd();
      // Free wings strike the flank of the next lane.
      const aim = side => { const a = this[side], e = this[side === 'A' ? 'D' : 'A'], hit = [0, 0, 0], from = [];
        a.wings.forEach((w, i) => { if (!w.free || w.broken || w.men <= 0) return;
          const near = i === 1 ? [0, 2] : [1, 2 - i], to = near.filter(j => !e.wings[j].broken).sort((x, y) => i === 1 ? a.wings[x].men - a.wings[y].men : 0)[0];
          if (to === undefined) return; hit[to] += w.men * a.heart * (1 + R.officer * (this.gen(w.lead)?.atk || 0)) * R.flank; from.push({ from: i, to }); });
        return { hit, from }; };
      const swing = { A: aim('A'), D: aim('D') };
      const cut = { A: [0, 0, 0], D: [0, 0, 0] }, cost = { A: [0, 0, 0], D: [0, 0, 0] };
      for (let i = 0; i < 3; i++) {
        const a = this.A.wings[i], d = this.D.wings[i];
        if (a.broken || d.broken || a.men <= 0 || d.men <= 0) continue;
        const oa = O.A[i], od = O.D[i], fa = this.force('A', i, oa) + swing.A.hit[i], fd = this.force('D', i, od) + swing.D.hit[i];
        let [da, dd] = CLASH[oa][od];
        if (oa === 'lure' && od === 'attack' && a.lured) { da -= R.stale; dd += R.stale; }
        if (od === 'lure' && oa === 'attack' && d.lured) { dd -= R.stale; da += R.stale; }
        const perk = (side, w, order) => (order === 'attack' && this.has(w.lead, 'charge') ? 1.3 : 1) * (order === 'attack' && this.ground[i] === 'open' ? 1.08 : 1) *
          (order === 'lure' && (this.has(w.lead, 'ambush') || this.ground[i] === 'wood') ? 1.28 : 1) * (!this.round && this.has(w.lead, 'swift') ? 1.25 : 1);
        const guard = (side, w, order) => (order === 'hold' && this.has(w.lead, 'wall') ? .72 : 1) * (this.any(this[side], 'rally') ? .88 : 1);
        // A wing struck in the flank cannot lead anyone into a trap.
        if (swing.D.hit[i] && oa === 'lure') da = .6; if (swing.A.hit[i] && od === 'lure') dd = .6;
        if (swing.A.hit[i]) da = Math.max(da, 1.05); if (swing.D.hit[i]) dd = Math.max(dd, 1.05);
        cut.D[i] = R.bite * d.men * Math.pow(clamp(fa / fd, .2, 2.4), .85) * da * perk('A', a, oa) * guard('D', d, od) * luck();
        cut.A[i] = R.bite * a.men * Math.pow(clamp(fd / fa, .2, 2.4), .85) * dd * perk('D', d, od) * guard('A', a, oa) * luck();
        if (burn && i === fire) { const w = this.me === 'A' ? 'D' : 'A'; cut[w][i] = Math.max(cut[w][i], this[w].wings[i].men * (this.any(his, 'insight') ? .22 : .4)); }
      }
      for (const side of ['A', 'D']) this[side].wings.forEach((w, i) => { const loss = Math.min(w.men, cut[side][i]); w.men -= loss; cost[side][i] += loss; w.fresh = false; });
      for (const side of ['A', 'D']) this[side].wings.forEach((w, i) => {
        if (w.broken || !cut[side][i] && w.men > 0) return;
        const other = this[side === 'A' ? 'D' : 'A'].wings[i];
        if (w.men < w.start * R.breakAt || w.men < .05) { w.gone = true; this[side].fled += w.men * R.flight; cost[side][i] += w.men * (1 - R.flight); }
        void other;
      });
      for (const side of ['A', 'D']) this[side].wings.forEach(w => { if (w.gone) { delete w.gone; w.broken = true; w.men = 0; w.free = false; } });
      for (let i = 0; i < 3; i++) { const a = this.A.wings[i], d = this.D.wings[i]; if (d.broken && !a.broken && a.men > 0) a.free = true; if (a.broken && !d.broken && d.men > 0) d.free = true; }
      for (let i = 0; i < 3; i++) news.lanes.push({ mine: O[this.me][i], his: O[this.foe][i], told: this.tell?.[i]?.order || null, lost: cost[this.me][i], took: cost[this.foe][i],
        myBreak: this[this.me].wings[i].broken && cut[this.me][i] > 0, hisBreak: this[this.foe].wings[i].broken && cut[this.foe][i] > 0, fire: burn && i === fire, live: cut.A[i] > 0 || cut.D[i] > 0 });
      news.swing = { me: swing[this.me].from, foe: swing[this.foe].from };
      this.report.forEach((r, i) => { if (news.lanes[i].live && (O.A[i] === 'attack' || O.D[i] === 'attack')) r.sure = true; if (this[this.foe].wings[i].fresh || news.commit.foe?.lane === i) r.sure = true; });
      for (const side of ['A', 'D']) this[side].wings.forEach((w, i) => { w.lured = O[side][i] === 'lure'; });
      this.mind = O[this.me]; this.round++; this.next = null; this.log.push(news);
      this.judge(); this.sync(); news.over = this.over;
      if (!this.over) this.plan();
      return news;
    }
    count(side) { const a = this[side]; return sum(a.wings.map(w => w.men)) + a.reserve + a.fled; }
    standing(side) { const a = this[side]; return (sum(a.wings.map(w => w.men * (1 + R.officer * (this.gen(w.lead)?.[side === 'A' ? 'atk' : 'def'] || 0)))) + a.reserve) * a.heart; }
    judge() {
      const lost = a => a.wings.filter(w => w.broken).length, la = lost(this.A), ld = lost(this.D), pa = this.standing('A'), pd = this.standing('D');
      const done = (a, n) => n === 3 || n === 2 && a.reserve <= 0;
      if (done(this.A, la) || done(this.D, ld)) this.over = done(this.D, ld) && (!done(this.A, la) || pa > pd) ? 'win' : 'lose';
      else if (this.round >= R.rounds) { this.over = ld > la || ld && ld === la && pa > pd ? 'win' : 'lose'; this.dusk = true; }   // at dusk the gates stay shut unless the line has been broken
      if (this.over) this.b.over = this.over;
    }
    sync() { this.b.A = this.count('A'); this.b.D = this.count('D'); this.b.round = this.round; }
    retreat() {                                    // leaving the field costs a tenth, and a defender gives up the city
      const a = this[this.me]; a.wings.forEach(w => { w.men *= .9; }); this.sync(); this.b.withdrew = true; this.over = this.b.over = this.mineA ? 'lose' : 'win'; if (!this.mineA) this.b.yield = true; return this;
    }
    // A sensible hand for one round, with how much each choice matters.
    advise() {
      if (!this.next) this.plan();
      const clear = [0, 0, 0];
      const mine = this[this.me], his = this[this.foe], left = R.rounds - this.round;
      const orders = [0, 1, 2].map(i => {
        if (mine.wings[i].broken || his.wings[i].broken) return 'hold';
        const tell = this.tell[i], p = tell.sure ? 1 : tell.odds, guess = {};
        for (const o of FIGHTS) guess[o] = o === tell.order ? p : (1 - p) / 2;
        const scores = FIGHTS.map(o => this.value(this.me, i, o, guess) + (this.mineA && o === 'attack' ? .04 + .08 * (R.rounds - left) : 0));
        const rank = scores.slice().sort((x, y) => y - x); clear[i] = rank[0] - rank[1];
        return FIGHTS[scores.indexOf(Math.max(...scores))];
      });
      let commit = null;
      if (mine.reserve > 0) {
        const hole = mine.wings.findIndex((w, i) => w.broken && his.wings[i].free);
        const live = [0, 1, 2].filter(i => !mine.wings[i].broken && !his.wings[i].broken).map(i => ({ i, r: this.ratio(i, this.me, 'attack') }));
        if (hole >= 0) commit = hole;
        else if (this.round || left === 1) { const push = live.filter(x => x.r > .8 && x.r < 1.6).sort((x, y) => y.r - x.r)[0]; if (push) { commit = push.i; orders[push.i] = this.tell[push.i].order === 'attack' ? orders[push.i] : 'attack'; } }
      }
      return { orders, commit, clear };
    }
    // Left to themselves the officers do no better than the odds on the map: each reads his own front, and often wrongly.
    delegate() { const q = this.advise(); q.orders = q.orders.map(o => this.rnd() < R.muddle ? FIGHTS[Math.floor(this.rnd() * 3)] : o); return q; }
    // Weak against his strong, strong against his weak, as Sun Bin raced Tian Ji's horses.
    advisedLine() {
      const h = this[this.foe].heart, m = this[this.me].heart, need = this.report.map(r => r.men * h / m), order = [0, 1, 2].sort((i, j) => need[i] - need[j]), parts = [1, 1, 1], unit = this[this.me].men / 10;
      let left = 7; const reserve = 1; left -= reserve;
      for (const [k, i] of order.entries()) { if (k === 2) break; while (left > 0 && parts[i] * unit < need[i] * (k ? 1.25 : 1.5)) { parts[i]++; left--; } }
      while (left > 0) { parts[order[2]] * unit < need[order[2]] ? parts[order[2]]++ : parts[order[0]]++; left--; }
      return { parts, reserve };
    }
    auto() { while (!this.over) { const q = this.delegate(); this.play(q.orders, q.commit); } return this; }
  }
  W.Wings = Wings;
  if (typeof module !== 'undefined') module.exports = Wings;
})((typeof window !== 'undefined' ? window : globalThis).WARFARE);
