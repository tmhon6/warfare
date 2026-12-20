/* Warfare — the rules engine. No drawing here: it only knows provinces, armies, generals and turns.
   A scenario is plain data (see scenarios/), so a new war is a new data file. */
(function (root) {
  'use strict';
  const W = root.WARFARE = root.WARFARE || {};
  W.scenarios = W.scenarios || {};
  W.order = W.order || [];
  W.register = function (s) { W.scenarios[s.id] = s; if (W.order.indexOf(s.id) < 0) W.order.push(s.id); };

  const RULES = {
    recruitCost: 2,        // gold for one unit of troops
    supplyPerIncome: 3,    // troops a kingdom can feed, per point of income
    starBonus: 0.08,       // each star of a general adds this much strength
    capitalDefence: 0.2,   // walls of a capital
    winShare: 0.66,        // share of the map that wins the game
    aiCaution: 1.3,        // the odds a computer kingdom wants before it attacks
    truceAt: 1.4,          // smaller kingdoms stop fighting each other when the biggest is this many times their size
    homeGround: 1.3,        // every defender's edge for fighting on its own ground
    stageShare: 3,         // the computer masses one new unit in this many for its next attack
    neutralGrowEvery: 3
  };
  const TERRAIN = {
    plain: { name: { en: 'Plains', ko: '평야' }, def: 1 },
    hills: { name: { en: 'Hills', ko: '구릉' }, def: 1.15 },
    river: { name: { en: 'River crossing', ko: '강가' }, def: 1.25 },
    mountain: { name: { en: 'Mountains', ko: '산악' }, def: 1.4 }
  };
  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  /* Words. W.ui is the language of the game ('ko' or 'en'). W.lang is how names are written; a scenario lists its choices in langs.
     A name is a plain string, or { hangul: '조조', ko: 'Jo Jo', hanzi: '曹操', zh: 'Cao Cao', kanji: '曹操', ja: 'Sō Sō' }. Other text is a string or { en, ko }. */
  W.ui = W.ui || 'ko'; W.lang = W.lang || null;
  W.nm = function (x) {
    if (x && x.name && x.name.en) return W.tx(x.name);
    const n = x && x.name !== undefined ? x.name : x; if (typeof n === 'string') return n;
    return n[W.lang] || n[Object.keys(n)[0]];
  };
  W.tx = function (o) { return typeof o === 'string' ? o : (o[W.ui] || o.en); };
  /* Korean particles: "위{이/가}" becomes "위가", "촉{이/가}" becomes "촉이" */
  W.josa = function (s) {
    return s.replace(/(.)\{([^\/{}]+)\/([^{}]+)\}/g, (m, ch, a, b) => { const k = ch.charCodeAt(0); return ch + (k >= 0xAC00 && k <= 0xD7A3 && (k - 0xAC00) % 28 ? a : b); });
  };
  const STR = W.STR = W.STR || { en: {}, ko: {} };
  Object.assign(STR.en, {
    took: '$1 took $2 from $3.', held: '$1 held $2 against $3.', captured: '$1 was captured at $2.', fallen: '$1 has fallen.',
    court: '$1 lost its capital and moved the court to $2.', gone: '$1 is no more.',
    allFallen: 'Every rival kingdom has fallen. The realm is yours.', youHold: 'You hold most of the realm. The others bow to you.',
    theyHold: '$1 holds most of the realm and claims the throne.'
  });
  Object.assign(STR.ko, {
    took: '$1{이/가} $3의 $2{을/를} 빼앗았습니다.', held: '$1{이/가} $3의 공격에서 $2{을/를} 지켜냈습니다.', captured: '$1{이/가} $2에서 사로잡혔습니다.', fallen: '$1{이/가} 멸망했습니다.',
    court: '$1{이/가} 수도를 잃고 조정을 $2에 새로 세웠습니다.', gone: '$1{은/는} 이제 없습니다.',
    allFallen: '경쟁하던 나라가 모두 무너졌습니다. 천하는 당신의 것입니다.', youHold: '천하의 대부분을 차지했습니다. 다른 나라들이 무릎을 꿇습니다.',
    theyHold: '$1{이/가} 천하의 대부분을 차지하고 황제를 칭했습니다.'
  });
  W.t = function (key) { const a = arguments; return W.josa(((STR[W.ui] || STR.en)[key] || STR.en[key] || key).replace(/\$(\d)/g, (m, i) => a[+i])); };

  function Game(scn, player, save, rnd) {
    this.scn = scn;
    this.rules = Object.assign({}, RULES, scn.rules || {});
    this.terrain = Object.assign({}, TERRAIN, scn.terrain || {});
    this.rnd = rnd || Math.random;
    this.P = {}; this.adj = {}; this.F = {};
    scn.provinces.forEach(p => { this.P[p.id] = p; this.adj[p.id] = []; });
    scn.links.forEach(l => { this.adj[l[0]].push(l[1]); this.adj[l[1]].push(l[0]); });
    scn.factions.forEach(f => { this.F[f.id] = f; });
    this.ids = scn.provinces.map(p => p.id);
    if (save) { this.s = save; return; }
    const s = this.s = { v: 2, scn: scn.id, player: player, turn: 0, prov: {}, fac: {}, gens: [], log: [], over: null };
    scn.provinces.forEach(p => { s.prov[p.id] = { owner: p.owner, troops: p.troops, ready: p.troops, start: p.troops }; });
    scn.factions.forEach(f => { s.fac[f.id] = { gold: f.gold || 0, alive: true, capital: f.capital || null }; });
    (scn.generals || []).forEach(g => { s.gens.push({ name: g.name, fac: g.fac, at: g.at, atk: g.atk, def: g.def, alive: true }); });
  }
  const G = Game.prototype;

  G.date = function (t) {
    t = t == null ? this.s.turn : t; const y = this.scn.startYear + Math.floor(t / 4);
    return W.ui === 'ko' ? y + '년 ' + ['봄', '여름', '가을', '겨울'][t % 4] : SEASONS[t % 4] + ' ' + y;
  };
  G.owned = function (f) { return this.ids.filter(id => this.s.prov[id].owner === f); };
  G.income = function (f) { return this.owned(f).reduce((a, id) => a + this.P[id].income, 0); };
  G.troops = function (f) { return this.owned(f).reduce((a, id) => a + this.s.prov[id].troops, 0); };
  G.supply = function (f) { return this.income(f) * this.rules.supplyPerIncome; };
  G.isKingdom = function (f) { return !this.F[f].neutral; };
  G.kingdoms = function () { return this.scn.factions.filter(f => !f.neutral && this.s.fac[f.id].alive).map(f => f.id); };
  G.gensAt = function (id, f) { return this.s.gens.filter(g => g.alive && g.at === id && (!f || g.fac === f)); };
  G.bonus = function (id, f) {
    let a = 0, d = 0;
    this.gensAt(id, f).forEach(g => { a = Math.max(a, g.atk); d = Math.max(d, g.def); });
    return { atk: a, def: d };
  };
  G.defMult = function (id) {
    const p = this.P[id], st = this.s.prov[id];
    let m = this.terrain[p.terrain || 'plain'].def;
    if (this.s.fac[st.owner] && this.s.fac[st.owner].capital === id) m += this.rules.capitalDefence;
    return m;
  };
  /* a message is kept as a key and ids, ['took', 'f:wei', 'p:hanzhong', 'f:shu'], so it follows the chosen language and spelling */
  G.tok = function (t) { const k = t[0], id = t.slice(2); return W.nm(k === 'f' ? this.F[id] : k === 'p' ? this.P[id] : this.s.gens[+id]); };
  G.text = function (m) { return W.t.apply(null, [m[0]].concat(m.slice(1).map(t => this.tok(t)))); };
  G.say = function (f, m, kind) { const e = { t: this.s.turn, f: f, m: m, kind: kind || 'info' }; this.s.log.push(e); if (this.s.log.length > 200) this.s.log.shift(); return e; };

  /* ---- recruiting ---- */
  G.recruitMax = function (f) {
    return Math.max(0, Math.min(Math.floor(this.s.fac[f].gold / this.rules.recruitCost), this.supply(f) - this.troops(f)));
  };
  G.recruit = function (f, id, n) {
    n = Math.min(n, this.recruitMax(f));
    if (n <= 0 || this.s.prov[id].owner !== f) return 0;
    this.s.fac[f].gold -= n * this.rules.recruitCost;
    this.s.prov[id].troops += n;   // new troops need a season of drill: they can't march until next turn
    return n;
  };

  /* ---- marching and battle ---- */
  G.maxSend = function (id) { const p = this.s.prov[id]; return Math.max(0, Math.min(p.ready, p.troops - 1)); };
  /* the odds of an attack, before luck: above 1 the attackers should win */
  G.forecast = function (from, to, n) {
    const A = this.s.prov[from], D = this.s.prov[to], k = this.rules.starBonus;
    return (n * (1 + k * this.bonus(from, A.owner).atk)) / (Math.max(1, D.troops) * this.defMult(to) * this.rules.homeGround * (1 + k * this.bonus(to, D.owner).def));
  };
  G.march = function (from, to, n) {
    const s = this.s, A = s.prov[from], D = s.prov[to], f = A.owner;
    n = Math.min(n, this.maxSend(from));
    if (n <= 0 || this.adj[from].indexOf(to) < 0) return null;
    const lead = n * 2 >= A.troops ? this.gensAt(from, f) : [];   // generals ride with the main body
    if (D.owner === f) {
      A.troops -= n; A.ready -= n; D.troops += n;
      lead.forEach(g => { g.at = to; });
      return { kind: 'move', from: from, to: to, n: n, att: f };
    }
    const df = D.owner, luck = () => 0.85 + 0.3 * this.rnd();
    const r = this.forecast(from, to, n) * luck() / luck();
    A.troops -= n; A.ready -= n;
    const ev = { from: from, to: to, n: n, att: f, def: df, was: D.troops };
    if (r > 1) {
      const aLoss = Math.min(n - 1, Math.round(n * 0.6 / Math.pow(r, 1.3)));
      const dLoss = Math.ceil(D.troops * 0.6);
      let left = D.troops - dLoss;
      const back = this.adj[to].filter(x => s.prov[x].owner === df).sort((a, b) => s.prov[b].troops - s.prov[a].troops)[0];
      if (back && left > 0) s.prov[back].troops += left; else left = 0;
      this.gensAt(to, df).forEach(g => { if (back) g.at = back; else { g.alive = false; this.say(f, ['captured', 'g:' + s.gens.indexOf(g), 'p:' + to], 'general'); } });
      const wasCapital = s.fac[df].capital === to;
      D.owner = f; D.troops = n - aLoss; D.ready = 0;
      lead.forEach(g => { g.at = to; });
      ev.kind = 'win'; ev.aLoss = aLoss; ev.dLoss = D && (ev.was - left);
      this.say(f, ['took', 'f:' + f, 'p:' + to, 'f:' + df], 'capture');
      this.afterCapture(f, df, to, wasCapital);
    } else {
      const aLoss = Math.max(1, Math.min(n, Math.round(n * Math.min(0.9, 0.45 + 0.25 * (1 / r - 1)))));
      const dLoss = Math.min(D.troops - 1, Math.round(D.troops * 0.5 * Math.pow(r, 1.3)));
      A.troops += n - aLoss; D.troops -= dLoss;
      ev.kind = 'lose'; ev.aLoss = aLoss; ev.dLoss = dLoss;
      this.say(f, ['held', 'f:' + df, 'p:' + to, 'f:' + f], 'battle');
    }
    return ev;
  };
  G.afterCapture = function (f, df, id, wasCapital) {
    const s = this.s, rest = this.owned(df);
    if (!rest.length) {
      s.fac[df].alive = false; s.fac[df].capital = null;
      s.gens.forEach(g => { if (g.fac === df) g.alive = false; });
      if (this.isKingdom(df)) this.say(df, ['fallen', 'f:' + df], 'fall');
    } else if (wasCapital) {
      const loot = Math.floor(s.fac[df].gold / 2);
      s.fac[df].gold -= loot; s.fac[f].gold += loot;
      s.fac[df].capital = rest.sort((a, b) => this.P[b].income - this.P[a].income || s.prov[b].troops - s.prov[a].troops)[0];
      this.say(df, ['court', 'f:' + df, 'p:' + s.fac[df].capital], 'fall');
    }
    this.checkOver();
  };
  G.checkOver = function () {
    const s = this.s; if (s.over) return s.over;
    const need = Math.ceil(this.ids.length * this.rules.winShare), ks = this.kingdoms();
    if (!s.fac[s.player].alive) s.over = { won: false, m: ['gone', 'f:' + s.player] };
    else if (ks.length === 1) s.over = { won: true, m: ['allFallen'] };
    else ks.forEach(k => {
      if (!s.over && this.owned(k).length >= need) s.over = k === s.player
        ? { won: true, m: ['youHold'] }
        : { won: false, m: ['theyHold', 'f:' + k] };
    });
    return s.over;
  };

  /* ---- turns ---- */
  G.startTurn = function (f) {
    const s = this.s; s.fac[f].gold += this.income(f);
    this.owned(f).forEach(id => { s.prov[id].ready = s.prov[id].troops; });
  };
  /* the player is done: every other side moves, then a new season starts. Returns what happened. */
  G.endTurn = function () {
    const s = this.s, from = s.log.length, shown = [];
    if (s.over) return shown;
    const order = this.scn.factions.map(f => f.id).filter(id => id !== s.player);
    for (const f of order) {
      if (!s.fac[f].alive || s.over) continue;
      if (this.F[f].neutral) {
        if (s.turn % this.rules.neutralGrowEvery === 0) this.owned(f).forEach(id => { const p = s.prov[id]; if (p.troops < p.start + 2) p.troops++; });
      } else { this.startTurn(f); this.ai(f, shown); }
    }
    if (!s.over) { s.turn++; this.startTurn(s.player); this.checkOver(); }
    return { log: s.log.slice(from), marches: shown };
  };

  /* ---- the computer's kingdoms ---- */
  G.threat = function (id, f, skip) {
    let m = 0;
    this.adj[id].forEach(x => { const o = this.s.prov[x]; if (o.owner !== f && x !== skip && this.isKingdom(o.owner)) m = Math.max(m, o.troops); });
    return m;
  };
  G.ai = function (f, shown) {
    const s = this.s, me = this.owned(f);
    const border = me.filter(id => this.adj[id].some(x => s.prov[x].owner !== f));
    // 1. raise troops: half to hold the most threatened border, half massed for the most promising attack
    let room = this.recruitMax(f), stage = null, sv = 0;
    border.forEach(id => this.adj[id].forEach(t => {
      const o = s.prov[t].owner; if (o === f) return;
      const v = this.forecast(id, t, Math.max(1, s.prov[id].troops - 1)) + this.P[t].income * 0.05 + this.rnd() * 0.1;
      if (v > sv) { sv = v; stage = id; }
    }));
    for (let i = 0; room-- > 0; i++) {
      const pool = border.length ? border : me; let best = null, bv = -1e9;
      pool.forEach(id => { const v = this.threat(id, f) - s.prov[id].troops + (s.fac[f].capital === id ? 2 : 0) + this.rnd(); if (v > bv) { bv = v; best = id; } });
      if (stage && i % this.rules.stageShare === 0) best = stage;
      if (!best || !this.recruit(f, best, 1)) break;
    }
    // 2. attack where the odds are good; bring reserves up from the rear
    const lead = this.kingdoms().sort((a, b) => this.owned(b).length - this.owned(a).length)[0];
    const truce = lead !== f && this.owned(lead).length > me.length * this.rules.truceAt;
    const todo = me.slice().sort((a, b) => s.prov[b].ready - s.prov[a].ready);
    for (const id of todo) {
      if (s.over) return;
      const p = s.prov[id]; if (p.owner !== f) continue;
      const targets = this.adj[id].filter(x => s.prov[x].owner !== f);
      if (!targets.length) {           // a rear province: walk towards the nearest front
        const step = this.towardFront(id, f), n = this.maxSend(id);
        if (step && n > 0) this.march(id, step, n);
        continue;
      }
      let best = null, bv = -1e9, bn = 0;
      targets.forEach(t => {
        const keep = Math.max(1, Math.ceil(this.threat(id, f, t) * 0.4));
        const n = Math.min(this.maxSend(id), p.troops - keep);
        if (n < 1) return;
        const r = this.forecast(id, t, n), o = s.prov[t].owner;
        if (truce && o !== lead && this.isKingdom(o)) return;
        if (r < this.rules.aiCaution) return;
        const v = this.P[t].income * 2 + (s.fac[o].capital === t ? 6 : 0) + (o === lead && o !== f ? 2 : 0) + Math.min(r, 3) + this.rnd();
        if (v > bv) { bv = v; best = t; bn = n; }
      });
      if (best) { const ev = this.march(id, best, bn); if (ev && shown) shown.push(ev); }
    }
  };
  G.towardFront = function (id, f) {
    const seen = {}, q = [[id, null]]; seen[id] = 1;
    while (q.length) {
      const cur = q.shift();
      for (const x of this.adj[cur[0]]) {
        if (seen[x]) continue; seen[x] = 1;
        const first = cur[1] || x;
        if (this.s.prov[x].owner !== f) return cur[1];   // cur[0] is on the front; step towards it
        q.push([x, first]);
      }
    }
    return null;
  };

  W.Game = Game; W.SEASONS = SEASONS;
  if (typeof module !== 'undefined') module.exports = W;
})(typeof window !== 'undefined' ? window : globalThis);
