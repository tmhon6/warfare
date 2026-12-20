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
    aiCaution: 1.45,       // the odds a computer kingdom wants before it attacks
    aiBribe: 0.05, aiTribute: 0.03,   // how often a computer kingdom tries to buy a general or a local lord, per season
    lordCaution: 2.2,      // …and before it attacks a local lord: mostly it leaves them to history
    truceAt: 1.4,          // smaller kingdoms ally against the biggest when it is this many times their size
    pactTurns: 8,          // how long an alliance lasts, in seasons
    truceTurns: 6,         // how long a bought truce lasts
    oathTurns: 8,          // how long nobody trusts a kingdom that broke its word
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
    theyHold: '$1 holds most of the realm and claims the throne.',
    died: '$1 has died.', succeeds: '$1 now rules $2.', arrives: '$1 has joined $2.', defect: '$1 went over to $2.', bribeFail: '$1 refused the gold of $2.',
    tribute: '$1 submitted to $2.', ransom: '$2 paid a ransom and $1 is free.', allied: '$1 and $2 have sworn an alliance.', truce: '$1 and $2 agreed a truce.',
    broke: '$1 broke its word to $2.', pactOver: 'The pact between $1 and $2 has run out.',
    grows: '$1 has grown as a commander.', goalDone: 'Goal met: $1', goalLost: 'Goal missed: $1', card: '$1 used a stratagem: $2.'
  });
  Object.assign(STR.ko, {
    took: '$1{이/가} $3의 $2{을/를} 빼앗았습니다.', held: '$1{이/가} $3의 공격에서 $2{을/를} 지켜냈습니다.', captured: '$1{이/가} $2에서 사로잡혔습니다.', fallen: '$1{이/가} 멸망했습니다.',
    court: '$1{이/가} 수도를 잃고 조정을 $2에 새로 세웠습니다.', gone: '$1{은/는} 이제 없습니다.',
    allFallen: '경쟁하던 나라가 모두 무너졌습니다. 천하는 당신의 것입니다.', youHold: '천하의 대부분을 차지했습니다. 다른 나라들이 무릎을 꿇습니다.',
    theyHold: '$1{이/가} 천하의 대부분을 차지하고 황제를 칭했습니다.',
    died: '$1{이/가} 세상을 떠났습니다.', succeeds: '$1{이/가} $2의 새 군주가 되었습니다.', arrives: '$1{이/가} $2에 합류했습니다.', defect: '$1{이/가} $2 편으로 넘어갔습니다.', bribeFail: '$1{이/가} $2의 금을 물리쳤습니다.',
    tribute: '$1{이/가} $2에 복속했습니다.', ransom: '$2{이/가} 몸값을 내고 $1{을/를} 되찾았습니다.', allied: '$1{과/와} $2{이/가} 동맹을 맺었습니다.', truce: '$1{과/와} $2{이/가} 휴전했습니다.',
    broke: '$1{이/가} $2{과/와}의 약속을 깼습니다.', pactOver: '$1{과/와} $2의 약속 기한이 끝났습니다.',
    grows: '$1{이/가} 장수로서 한층 성장했습니다.', goalDone: '목표 달성: $1', goalLost: '목표 실패: $1', card: '$1{이/가} 책략을 썼습니다: $2.'
  });
  W.t = function (key) { const a = arguments; return W.josa(((STR[W.ui] || STR.en)[key] || STR.en[key] || key).replace(/\$(\d)/g, (m, i) => a[+i])); };

  /* A scenario may offer several starting years (scn.starts). A start can change who holds what, where the generals are, and the pacts in force. */
  W.startOf = function (scn, id) { const st = scn.starts || []; return st.find(x => x.id === id) || st.find(x => x.main) || st[0] || { id: 'base', year: scn.startYear }; };
  W.ownerAt = function (scn, st, p) { return (st.own && st.own[p.id]) || p.owner; };
  W.gone = function (g) { return g.died !== undefined ? g.died : g.gone; };   // `gone` is for a man whose end came by the sword, not by the calendar: it only keeps him out of later starts
  W.hereAt = function (g, year) { return (g.from || -1e9) <= year && (W.gone(g) === undefined || W.gone(g) > year); };   // is this general on the stage that year?
  W.rulerAt = function (scn, st, fid) {                 // the general who rules a kingdom when a start begins
    const f = scn.factions.find(x => x.id === fid), gs = scn.generals || [];
    for (const id of f.line || []) { const g = gs.find(x => x.id === id); if (g && (g.died === undefined || g.died > st.year)) return g; }
    return null;
  };
  function Game(scn, player, save, rnd, startId) {
    this.scn = scn;
    this.rules = Object.assign({}, RULES, scn.rules || {});
    this.terrain = Object.assign({}, TERRAIN, scn.terrain || {});
    this.rnd = rnd || Math.random;
    this.P = {}; this.adj = {}; this.F = {}; this.GI = {};
    scn.provinces.forEach(p => { this.P[p.id] = p; this.adj[p.id] = []; });
    scn.links.forEach(l => { this.adj[l[0]].push(l[1]); this.adj[l[1]].push(l[0]); });
    scn.factions.forEach(f => { this.F[f.id] = f; });
    (scn.generals || []).forEach((g, i) => { if (g.id) this.GI[g.id] = i; });
    this.ids = scn.provinces.map(p => p.id);
    this.EV = {}; (scn.events || []).forEach(e => { this.EV[e.id] = e; });
    if (save) { this.s = save; this.start = W.startOf(scn, save.start); Object.assign(this.rules, this.start.rules || {}); return; }
    const st = this.start = W.startOf(scn, startId); Object.assign(this.rules, st.rules || {});
    const s = this.s = { v: 3, scn: scn.id, start: st.id, year0: st.year || scn.startYear, player: player, turn: 0, prov: {}, fac: {}, gens: [], log: [], over: null, pacts: {}, block: {}, flags: {}, fired: {}, pending: [], offers: [], hand: [], fx: { fort: {}, empty: {}, fire: -1 }, goals: [] };
    scn.provinces.forEach(p => { const n = st.troops && st.troops[p.id] !== undefined ? st.troops[p.id] : p.troops; s.prov[p.id] = { owner: W.ownerAt(scn, st, p), troops: n, ready: n, start: n }; });
    scn.factions.forEach(f => { s.fac[f.id] = { gold: (st.gold && st.gold[f.id]) || f.gold || 0, alive: true, capital: (st.capital && st.capital[f.id]) || f.capital || null, ruler: null, oath: 0 }; });
    scn.factions.forEach(f => { if (!f.neutral && !this.owned(f.id).length) s.fac[f.id].alive = false; });
    (scn.generals || []).forEach(g => {
      const fac = (st.fac && st.fac[g.id]) || g.fac, x = { name: g.name, fac: fac, at: (st.at && st.at[g.id]) || g.at, atk: g.atk, def: g.def, alive: W.gone(g) === undefined || W.gone(g) > s.year0, loyal: g.loyal === undefined ? 3 : g.loyal, held: null, away: (g.from || -1e9) > s.year0 };
      x.skills = g.skills || []; x.wins = 0;
      if (x.alive && !x.away) this.seat(x);
      s.gens.push(x);
    });
    scn.factions.forEach(f => { const g = W.rulerAt(scn, st, f.id); if (g) { const x = s.gens[this.GI[g.id]]; s.fac[f.id].ruler = this.GI[g.id]; if (x.away) { x.away = false; this.seat(x); } x.loyal = 5; } });
    (st.pacts || []).forEach(p => { this.pactSet(p[0], p[1], p[2], p[3], true); });
    if (player) { s.goals = (((scn.goals || {})[st.id] || {})[player] || []).map(g => ({ id: g.id, done: false, lost: false })); this.drawCard(); this.drawCard(); }
  }
  const G = Game.prototype;

  G.year = function (t) { return this.s.year0 + Math.floor((t == null ? this.s.turn : t) / 4); };
  G.date = function (t) {
    t = t == null ? this.s.turn : t; const y = this.year(t);
    return W.ui === 'ko' ? y + '년 ' + ['봄', '여름', '가을', '겨울'][t % 4] : SEASONS[t % 4] + ' ' + y;
  };
  G.owned = function (f) { return this.ids.filter(id => this.s.prov[id].owner === f); };
  G.income = function (f) { return this.owned(f).reduce((a, id) => a + this.P[id].income, 0); };
  G.troops = function (f) { return this.owned(f).reduce((a, id) => a + this.s.prov[id].troops, 0); };
  G.supply = function (f) { return this.income(f) * this.rules.supplyPerIncome; };
  G.isKingdom = function (f) { return !this.F[f].neutral; };
  G.kingdoms = function () { return this.scn.factions.filter(f => !f.neutral && this.s.fac[f.id].alive).map(f => f.id); };
  G.active = function (g) { return g.alive && !g.held && !g.away; };
  G.gensAt = function (id, f) { return this.s.gens.filter(g => this.active(g) && g.at === id && (!f || g.fac === f)); };
  G.gensOf = function (f) { return this.s.gens.filter(g => this.active(g) && g.fac === f); };
  G.gen = function (id) { const g = this.s.gens[this.GI[id]]; return g && this.active(g) ? g : null; };   // a general by his id, if he is alive and free
  G.owns = function (f, id) { return this.s.prov[id].owner === f; };
  G.rulerName = function (f) { const i = this.s.fac[f].ruler; return i !== null && i !== undefined ? W.nm(this.s.gens[i]) : (this.F[f].ruler ? W.nm(this.F[f].ruler) : ''); };
  /* put a general somewhere his own side holds: where he is meant to be if they hold it, otherwise the capital */
  G.seat = function (g) {
    const s = this.s; if (s.prov[g.at] && s.prov[g.at].owner === g.fac) return;
    const cap = s.fac[g.fac] && s.fac[g.fac].capital, own = this.owned(g.fac);
    if (cap && s.prov[cap].owner === g.fac) g.at = cap; else if (own.length) g.at = own[0]; else g.alive = this.F[g.fac].neutral ? false : g.alive;
  };
  G.bonus = function (id, f) {
    let a = 0, d = 0;
    this.gensAt(id, f).forEach(g => { a = Math.max(a, g.atk); d = Math.max(d, g.def); });
    return { atk: a, def: d };
  };
  G.defMult = function (id) {
    const p = this.P[id], st = this.s.prov[id];
    let m = this.terrain[p.terrain || 'plain'].def;
    if (this.s.fac[st.owner] && this.s.fac[st.owner].capital === id) m += this.rules.capitalDefence;
    if ((this.s.fx.fort[id] || 0) > this.s.turn) m += 0.5;   // freshly fortified
    return m;
  };
  /* a message is kept as a key and ids, ['took', 'f:wei', 'p:hanzhong', 'f:shu'], so it follows the chosen language and spelling */
  G.tok = function (t) { const k = t[0], id = t.slice(2); if (k === 'q') { const d = this.goalDef(id); return d ? this.fill(d.text) : id; } return W.nm(k === 'f' ? this.F[id] : k === 'p' ? this.P[id] : this.s.gens[+id]); };
  /* scenario text with names filled in: {f:wei} a kingdom, {r:wei} its ruler, {p:ye} a province, {g:guanyu} a general */
  G.fill = function (text, rulers) {                 // rulers: who ruled when the text was written, for old news
    return W.josa(W.tx(text).replace(/\{([frpg]):(\w+)\}/g, (m, k, id) => k === 'f' ? W.nm(this.F[id]) : k === 'r' ? (rulers && rulers[id] != null ? W.nm(this.s.gens[rulers[id]]) : this.rulerName(id)) : k === 'p' ? W.nm(this.P[id]) : W.nm(this.s.gens[this.GI[id]])));
  };
  G.text = function (m) {
    if (m[0] === 'evt') { const e = this.EV[m[1]], o = e.options[m[2]] || {}; return this.fill(e.title, m[3]) + (o.news ? ': ' + this.fill(o.news, m[3]) : ''); }
    return W.t.apply(null, [m[0]].concat(m.slice(1).map(t => this.tok(t))));
  };
  G.say = function (f, m, kind) { const e = { t: this.s.turn, f: f, m: m, kind: kind || 'info' }; this.s.log.push(e); if (this.s.log.length > 200) this.s.log.shift(); return e; };

  /* The council meets in spring. One kingdom plan plus two rotating alternatives.
     Old v3 campaigns need no migration. An absent plan gives no bonus. */
  G.plans = function () {
    const s = this.s, personal = this.F[s.player].plan;
    if (!personal || s.over || s.turn % 4 || this.plan()) return [];
    const choices = ['scouts', 'treasury', 'walls'];
    const i = (this.year() - s.year0) % choices.length;
    return [personal, choices[i], choices[(i + 1) % choices.length]];
  };
  G.plan = function () {
    const edict = this.s.edict;
    return edict && edict.year === this.year() ? edict.id : null;
  };
  G.adopt = function (id) {
    if (!this.plans().includes(id)) return false;
    this.s.edict = { year: this.year(), id };
    if (id === 'treasury') this.s.fac[this.s.player].gold += 10;
    return true;
  };
  G.planBonus = function (from, to) {
    const s = this.s, plan = this.plan();
    if (this.owns(s.player, to)) return plan === 'walls' ? { a: 1, d: 1.2 } : { a: 1, d: 1 };
    const dest = this.P[to].terrain || 'plain', origin = this.P[from].terrain || 'plain';
    const active = this.owns(s.player, from) && (
      (plan === 'cavalry' && [origin, dest].some(t => t === 'plain' || t === 'hills')) ||
      (plan === 'passes' && (origin === 'mountain' || dest === 'mountain' || from === s.fac[s.player].capital)) ||
      (plan === 'fleet' && (origin === 'river' || dest === 'river')));
    return { a: active ? 1.25 : 1, d: 1 };
  };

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
    const bonus = this.planBonus(from, to);
    const attack = n * 2 >= A.troops ? this.bonus(from, A.owner).atk : 0;
    return (bonus.a * n * (1 + k * attack)) / (bonus.d * Math.max(1, D.troops) * this.defMult(to) * this.rules.homeGround * (1 + k * this.bonus(to, D.owner).def));
  };
  /* March n troops along a road. Into a friend's province it is a move. Into an enemy's it is a battle:
     settled at once by numbers and luck, or, with opts.fight, handed back as a battle to be fought round by round. */
  G.march = function (from, to, n, opts) {
    const s = this.s, A = s.prov[from], D = s.prov[to], f = A.owner;
    n = Math.min(n, this.maxSend(from));
    if (n <= 0 || this.adj[from].indexOf(to) < 0) return null;
    if (D.owner !== f && this.pact(f, D.owner)) return { kind: 'pact', from: from, to: to, with: D.owner };   // a truce or alliance bars the road
    if (D.owner === f) {
      const lead = n * 2 >= A.troops ? this.gensAt(from, f) : [];   // generals ride with the main body
      A.troops -= n; A.ready -= n; D.troops += n;
      lead.forEach(g => { g.at = to; });
      return { kind: 'move', from: from, to: to, n: n, att: f };
    }
    if (opts && opts.fight) return { kind: 'battle', b: this.fight(from, to, n) };
    const luck = () => 0.85 + 0.3 * this.rnd(), r = this.forecast(from, to, n) * luck() / luck();
    if (r > 1) return this.settle(from, to, n, true, n - Math.min(n - 1, Math.round(n * 0.6 / Math.pow(r, 1.3))), D.troops - Math.ceil(D.troops * 0.6));
    return this.settle(from, to, n, false, n - Math.max(1, Math.min(n, Math.round(n * Math.min(0.9, 0.45 + 0.25 * (1 / r - 1))))), D.troops - Math.min(D.troops - 1, Math.round(D.troops * 0.5 * Math.pow(r, 1.3))));
  };
  /* the battle is over: aLeft attackers and dLeft defenders are still standing */
  G.settle = function (from, to, n, win, aLeft, dLeft) {
    const s = this.s, A = s.prov[from], D = s.prov[to], f = A.owner, df = D.owner;
    const lead = n * 2 >= A.troops ? this.gensAt(from, f) : [], guard = this.gensAt(to, df);
    const ev = { from: from, to: to, n: n, att: f, def: df, was: D.troops };
    A.troops -= n; A.ready = Math.max(0, A.ready - n);
    if (win) {
      aLeft = Math.max(1, Math.round(aLeft)); let left = Math.max(0, Math.floor(dLeft));
      const back = this.adj[to].filter(x => s.prov[x].owner === df).sort((a, b) => s.prov[b].troops - s.prov[a].troops)[0];
      if (back && left > 0) s.prov[back].troops += left; else left = 0;
      guard.forEach(g => {                             // defending generals fall back; with nowhere to go they are taken prisoner (a ruler always slips away)
        if (back) g.at = back; else if (s.fac[df].ruler === s.gens.indexOf(g)) { g.at = to; }
        else if (this.F[df].neutral) { if (g.loyal <= 2) { g.fac = f; this.say(f, ['defect', 'g:' + s.gens.indexOf(g), 'f:' + f], 'general'); } else g.alive = false; }   // a beaten local lord serves the victor or retires
        else { g.held = f; this.say(f, ['captured', 'g:' + s.gens.indexOf(g), 'p:' + to], 'general'); }
      });
      const wasCapital = s.fac[df].capital === to;
      D.owner = f; D.troops = aLeft; D.ready = 0; delete s.fx.fort[to];
      lead.forEach(g => { g.at = to; });
      ev.kind = 'win'; ev.aLoss = n - aLeft; ev.dLoss = ev.was - left;
      this.say(f, ['took', 'f:' + f, 'p:' + to, 'f:' + df], 'capture');
      this.glory(lead);
      this.afterCapture(f, df, to, wasCapital);
    } else {
      aLeft = Math.max(0, Math.min(n, Math.floor(aLeft))); dLeft = Math.max(1, Math.round(dLeft));
      A.troops += aLeft; ev.kind = 'lose'; ev.aLoss = n - aLeft; ev.dLoss = Math.max(0, ev.was - dLeft); D.troops = dLeft; D.ready = Math.min(D.ready, D.troops);
      this.say(f, ['held', 'f:' + df, 'p:' + to, 'f:' + f], 'battle');
      this.glory(guard);
    }
    return ev;
  };
  G.glory = function (gens) {                          // every third victory makes a general better at what he is worst at
    gens.forEach(g => { g.wins = (g.wins || 0) + 1; if (g.wins % 3 === 0 && Math.min(g.atk, g.def) < 6) { if (g.atk <= g.def) g.atk++; else g.def++; this.say(g.fac, ['grows', 'g:' + this.s.gens.indexOf(g)], 'life'); } });
  };

  /* ---- a battle fought round by round ----
     Each round both sides pick a tactic. Charge beats flank, flank beats hold, hold beats charge. Fire is a special, once a battle.
     Generals' skills tilt it: charge, wall (hold), ambush (flank), fire, insight (reads the enemy), duel, rally, swift. */
  const BEATS = { charge: 'flank', flank: 'hold', hold: 'charge' };
  G.has = function (list, skill) { return list.some(i => { const g = this.s.gens[i]; return g.alive && (g.skills || []).indexOf(skill) >= 0; }); };
  G.fight = function (from, to, n) {
    const s = this.s, A = s.prov[from], D = s.prov[to], f = A.owner, df = D.owner, ix = g => s.gens.indexOf(g);
    const gA = (n * 2 >= A.troops ? this.gensAt(from, f) : []).map(ix), gD = this.gensAt(to, df).map(ix);
    const b = { from: from, to: to, n: n, att: f, def: df, A: n, D: D.troops, A0: n, D0: D.troops, round: 0, gA: gA, gD: gD, modA: 1, modD: 1, log: [], over: null, peek: null, duel: false };
    const bonus = this.planBonus(from, to);
    b.modA = bonus.a; b.modD = bonus.d;
    b.drums = false;
    b.fireA = this.has(gA, 'fire') || (f === s.player && s.fx.fire === s.turn); b.fireD = this.has(gD, 'fire') || (df === s.player && s.fx.fire === s.turn);
    b.aiNext = this.aiTactic(b, f === s.player ? 'D' : 'A'); this.setPeek(b);
    return b;
  };
  G.best = function (list, key) { let m = 0; list.forEach(i => { const g = this.s.gens[i]; if (g.alive) m = Math.max(m, g[key]); }); return m; };
  G.power = function (b) {
    const k = this.rules.starBonus;
    return { a: b.A * (1 + k * this.best(b.gA, 'atk')) * b.modA, d: b.D * (1 + k * this.best(b.gD, 'def')) * this.defMult(b.to) * this.rules.homeGround * b.modD };
  };
  G.lean = function (b, side) {                       // what a commander is inclined to do
    const gs = side === 'A' ? b.gA : b.gD, w = { charge: 1, hold: 1, flank: 1 }, at = this.best(gs, 'atk'), de = this.best(gs, 'def'), p = this.power(b), r = side === 'A' ? p.a / p.d : p.d / p.a;
    if (at > de) w.charge += 1; if (de > at) w.hold += 1; if (this.has(gs, 'charge')) w.charge += 1.5; if (this.has(gs, 'wall')) w.hold += 1.5; if (this.has(gs, 'ambush')) w.flank += 1.5;
    if (r < 0.8) w.hold += 1; if (r > 1.4) w.charge += 0.7; if (side === 'D') w.hold += 0.5;
    return w;
  };
  G.aiTactic = function (b, side) {
    const w = this.lean(b, side); if ((side === 'A' ? b.fireA : b.fireD) && this.rnd() < 0.45) return 'fire';
    let x = this.rnd() * (w.charge + w.hold + w.flank); for (const k of ['charge', 'hold', 'flank']) { x -= w[k]; if (x <= 0) return k; } return 'hold';
  };
  G.setPeek = function (b) {
    if (this.plan() === 'scouts' && !b.round) { b.peek = b.aiNext; return; }
    const mine = b.att === this.s.player ? b.gA : b.gD; b.peek = this.has(mine, 'insight') && this.rnd() < 0.6 ? b.aiNext : null; };
  G.duel = function (b) {                              // champions meet between the lines; the loser's army loses heart
    if (b.duel || !b.gA.length || !b.gD.length) return null; b.duel = true;
    const top = l => l.map(i => this.s.gens[i]).sort((x, y) => y.atk - x.atk)[0], a = top(b.gA), d = top(b.gD);
    const sa = a.atk + (a.skills.indexOf('duel') >= 0 ? 1.5 : 0) + this.rnd() * 3, sd = d.atk + (d.skills.indexOf('duel') >= 0 ? 1.5 : 0) + this.rnd() * 3, aw = sa >= sd;
    if (aw) b.modD *= 0.85; else b.modA *= 0.85; (aw ? a : d).wins = ((aw ? a : d).wins || 0) + 1;
    const res = { a: this.s.gens.indexOf(a), d: this.s.gens.indexOf(d), won: aw ? 'A' : 'D' }; b.log.push({ duel: res }); return res;
  };
  G.round = function (b, mine, drums) {                       // the player's tactic against the computer's; either side may be the player
    if (b.over) return b; const s = this.s, pA = b.att === s.player; let tA = pA ? mine : b.aiNext, tD = pA ? b.aiNext : mine;
    const foe = pA ? b.gD : b.gA;                      // a commander with insight sometimes answers what he sees coming
    if (!b.peek && this.has(foe, 'insight') && mine !== 'fire' && this.rnd() < 0.4) { const counter = Object.keys(BEATS).find(k => BEATS[k] === mine); if (pA) tD = counter; else tA = counter; }
    return this.clash(b, tA, tD, drums && !b.drums);
  };
  G.clash = function (b, tA, tD, drums) {
    const p = this.power(b), r = p.a / p.d, luck = () => 0.9 + 0.2 * this.rnd(); let dealA = 1, dealD = 1, lossA, lossD; b.round++;
    if (tA === 'fire') b.fireA = false; if (tD === 'fire') b.fireD = false;
    if (tA !== 'fire' && tD !== 'fire') { if (BEATS[tA] === tD) { dealA = 1.6; dealD = 0.5; } else if (BEATS[tD] === tA) { dealA = 0.5; dealD = 1.6; } }
    const sk = (l, t, name) => this.has(l, name) && t === ({ charge: 'charge', wall: 'hold', ambush: 'flank' })[name];
    if (sk(b.gA, tA, 'charge') || sk(b.gA, tA, 'ambush')) dealA *= 1.35; if (sk(b.gD, tD, 'charge') || sk(b.gD, tD, 'ambush')) dealD *= 1.35;
    if (sk(b.gA, tA, 'wall')) dealD *= 0.7; if (sk(b.gD, tD, 'wall')) dealA *= 0.7;
    if (this.has(b.gA, 'rally')) dealD *= 0.85; if (this.has(b.gD, 'rally')) dealA *= 0.85;
    if (b.round === 1) { if (this.has(b.gA, 'swift')) dealA *= 1.3; if (this.has(b.gD, 'swift')) dealD *= 1.3; }
    lossD = 0.22 * b.D * Math.pow(Math.min(2, r), 0.8) * dealA * luck(); lossA = 0.22 * b.A * Math.pow(Math.min(2, 1 / r), 0.8) * dealD * luck();
    if (tA === 'fire') { lossD = b.D * (this.has(b.gD, 'insight') ? 0.18 : 0.36) * (tD === 'hold' ? 0.7 : 1); lossA *= 0.6; }
    if (tD === 'fire') { lossA = b.A * (this.has(b.gA, 'insight') ? 0.18 : 0.36) * (tA === 'hold' ? 0.7 : 1); lossD *= 0.6; }
    // Sounding the drums commits both lines. A good counter can rout a larger force.
    if (drums) { b.drums = true; lossA *= 1.6; lossD *= 1.6; }
    lossA = Math.min(b.A, lossA); lossD = Math.min(b.D, lossD); b.A -= lossA; b.D -= lossD;
    b.log.push({ round: b.round, drums: !!drums, tA: tA, tD: tD, lossA: lossA, lossD: lossD, edge: tA === 'fire' || tD === 'fire' ? 0 : BEATS[tA] === tD ? 1 : BEATS[tD] === tA ? -1 : 0 });
    const q = this.power(b);
    if (b.D <= 0.3 * b.D0 || b.D < 0.5) b.over = 'win'; else if (b.A <= 0.35 * b.A0 || b.A < 0.5) b.over = 'lose'; else if (b.round >= 3) b.over = q.a > q.d ? 'win' : 'lose';
    if (!b.over) { b.aiNext = this.aiTactic(b, b.att === this.s.player ? 'D' : 'A'); this.setPeek(b); }
    return b;
  };
  G.auto = function (b) { while (!b.over) this.clash(b, b.att === this.s.player ? this.aiTactic(b, 'A') : b.aiNext, b.att === this.s.player ? b.aiNext : this.aiTactic(b, 'D')); return b; };
  G.quit = function (b) { if (b.over) return b; if (b.att === this.s.player) { b.A *= 0.9; b.over = 'lose'; } else { b.over = 'win'; b.yield = true; } return b; };   // the attacker pulls back, or the defender gives up the town to save the army
  G.conclude = function (b) { return this.settle(b.from, b.to, b.n, b.over === 'win', b.A, b.over === 'win' ? b.D * (b.yield ? 0.95 : 0.7) : b.D); };

  /* ---- stratagems: a small hand of cards, one more each season ---- */
  const CARDS = W.CARDS = { rumour: 'foe', discord: 'foe', march: 'own', levy: 'own', fort: 'own', empty: 'own', fire: null, harvest: null };   // what each card is played on
  G.drawCard = function () { const s = this.s, ks = Object.keys(CARDS); if (s.hand.length < 4) s.hand.push(ks[Math.floor(this.rnd() * ks.length)]); };
  G.cardFits = function (card, id) {
    const s = this.s, me = s.player, t = CARDS[card]; if (!t) return true; if (!id) return false; const o = s.prov[id].owner;
    return t === 'own' ? o === me : o !== me && !this.pact(me, o) && this.touches(me, id);
  };
  G.playCard = function (i, id) {
    const s = this.s, card = s.hand[i], me = s.player; if (!card || !this.cardFits(card, id)) return false; const p = id && s.prov[id];
    if (card === 'rumour') this.addTroops(id, -Math.max(1, Math.round(p.troops * 0.25)));
    else if (card === 'discord') this.gensAt(id).forEach(g => { if (g.loyal < 5) g.loyal = Math.max(0, g.loyal - 2); });
    else if (card === 'march') p.ready = p.troops;
    else if (card === 'levy') { p.troops += 3; }
    else if (card === 'fort') s.fx.fort[id] = s.turn + 4;
    else if (card === 'empty') s.fx.empty[id] = s.turn;
    else if (card === 'fire') s.fx.fire = s.turn;
    else if (card === 'harvest') s.fac[me].gold += 8;
    s.hand.splice(i, 1); return true;
  };

  /* ---- goals and score ---- */
  G.goalDef = function (id) { return ((((this.scn.goals || {})[this.s.start] || {})[this.s.player]) || []).find(g => g.id === id); };
  G.checkGoals = function () {
    const s = this.s, year = this.year();
    s.goals.forEach(x => {
      if (x.done || x.lost) return; const d = this.goalDef(x.id); if (!d) return;
      if (d.keep) { if (!d.test(this)) { x.lost = true; this.say(s.player, ['goalLost', 'q:' + x.id], 'goal'); } else if (year > d.by) { x.done = true; s.fac[s.player].gold += d.reward; this.say(s.player, ['goalDone', 'q:' + x.id], 'goal'); } }
      else if (d.test(this)) { x.done = true; s.fac[s.player].gold += d.reward; this.say(s.player, ['goalDone', 'q:' + x.id], 'goal'); }
      else if (year > d.by) { x.lost = true; this.say(s.player, ['goalLost', 'q:' + x.id], 'goal'); }
    });
  };
  G.score = function () {
    const s = this.s, me = s.player; let pts = this.owned(me).length * 10 + this.gensOf(me).length * 3;
    s.goals.forEach(x => { if (x.done) pts += 40; }); if (s.over && s.over.won) pts += 150;
    this.kingdoms().forEach(k => { if (k !== me && this.pact(me, k)) pts += 5; });
    return pts;
  };

  G.afterCapture = function (f, df, id, wasCapital) {
    const s = this.s, rest = this.owned(df);
    if (!rest.length) {                               // a side with no land is finished: its less loyal generals take service with the victor
      s.fac[df].alive = false; s.fac[df].capital = null;
      s.gens.forEach((g, i) => {
        if (g.fac !== df || !g.alive || g.away) return;
        if (g.loyal <= 2 && s.fac[df].ruler !== i) { g.fac = f; g.held = null; g.at = id; this.say(f, ['defect', 'g:' + i, 'f:' + f], 'general'); } else g.alive = false;
      });
      s.gens.forEach(g => { if (g.held === df) { g.held = null; this.seat(g); } });
      Object.keys(s.pacts).forEach(k => { if (k.split('|').indexOf(df) >= 0) delete s.pacts[k]; });
      if (this.isKingdom(df)) this.say(df, ['fallen', 'f:' + df], 'fall');
    } else {
      if (wasCapital) {
        const loot = Math.floor(s.fac[df].gold / 2);
        s.fac[df].gold -= loot; s.fac[f].gold += loot;
        s.fac[df].capital = rest.sort((a, b) => this.P[b].income - this.P[a].income || s.prov[b].troops - s.prov[a].troops)[0];
        if (this.isKingdom(df)) this.say(df, ['court', 'f:' + df, 'p:' + s.fac[df].capital], 'fall');
      }
      s.gens.forEach(g => { if (g.fac === df && this.active(g) && g.at === id) this.seat(g); });
    }
    this.checkOver();
  };

  /* ---- pacts: a truce or an alliance between two sides, for a number of seasons ---- */
  G.pkey = function (a, b) { return a < b ? a + '|' + b : b + '|' + a; };
  G.pact = function (a, b) { const p = this.s.pacts[this.pkey(a, b)]; return p && p.until > this.s.turn ? p : null; };
  G.pactSet = function (a, b, turns, ally, quiet) { this.s.pacts[this.pkey(a, b)] = { until: this.s.turn + turns, ally: !!ally }; if (!quiet) this.say(a, [ally ? 'allied' : 'truce', 'f:' + a, 'f:' + b], 'pact'); };
  G.pactEnd = function (a, b) { delete this.s.pacts[this.pkey(a, b)]; };
  G.blocked = function (a, b) { return (this.s.block[this.pkey(a, b)] || 0) > this.s.turn || this.s.fac[a].oath > this.s.turn || this.s.fac[b].oath > this.s.turn; };
  G.truceCost = function (f, o) { return Math.round(5 + this.income(o) * 0.35 + Math.max(0, this.troops(f) - this.troops(o)) * 0.1); };
  G.buyTruce = function (f, o) {                     // pay a rival for peace on that border
    const cost = this.truceCost(f, o), s = this.s;
    if (this.pact(f, o) || this.blocked(f, o) || s.fac[f].gold < cost || !s.fac[o].alive || !this.isKingdom(o)) return false;
    s.fac[f].gold -= cost; s.fac[o].gold += cost; this.pactSet(f, o, this.rules.truceTurns, false); return true;
  };
  G.breakPact = function (f, o) { if (!this.pact(f, o)) return false; this.pactEnd(f, o); this.s.fac[f].oath = this.s.turn + this.rules.oathTurns; this.say(f, ['broke', 'f:' + f, 'f:' + o], 'pact'); return true; };

  /* ---- gold instead of swords: bribes, tribute and ransom ---- */
  G.touches = function (f, id) { return this.adj[id].some(x => this.s.prov[x].owner === f); };
  G.bribeCost = function (g) { return Math.round((4 + 2 * (g.atk + g.def)) * (1 + g.loyal * 0.2)); };
  G.bribeOdds = function (f, g) {                    // 0 means he cannot be bought at any price
    if (g.loyal >= 5 || this.s.fac[g.fac].ruler === this.s.gens.indexOf(g)) return 0;
    return Math.max(0.05, Math.min(0.9, 0.8 - 0.17 * g.loyal + (g.held === f ? 0.2 : 0) + (this.owned(f).length > this.owned(g.fac).length ? 0.08 : 0)));
  };
  G.canBribe = function (f, g) { return g.alive && !g.away && g.fac !== f && (g.held === f || (!g.held && this.touches(f, g.at))) && (g.asked || -9) + 4 <= this.s.turn; };
  G.bribe = function (f, gi) {
    const s = this.s, g = s.gens[gi], cost = this.bribeCost(g);
    if (!this.canBribe(f, g) || s.fac[f].gold < cost) return null;
    s.fac[f].gold -= cost; g.asked = s.turn;
    if (this.rnd() < this.bribeOdds(f, g)) {
      const home = g.held === f ? s.fac[f].capital : this.adj[g.at].filter(x => s.prov[x].owner === f).sort((a, b) => s.prov[b].troops - s.prov[a].troops)[0];
      g.fac = f; g.held = null; g.at = home; g.loyal = Math.max(1, g.loyal - 1); this.seat(g);
      this.say(f, ['defect', 'g:' + gi, 'f:' + f], 'general'); return { ok: true, cost: cost };
    }
    this.say(f, ['bribeFail', 'g:' + gi, 'f:' + f], 'general'); return { ok: false, cost: cost };
  };
  G.tributeCost = function (f, id) {
    const p = this.s.prov[id]; let mine = 0; this.adj[id].forEach(x => { if (this.s.prov[x].owner === f) mine += this.s.prov[x].troops; });
    return Math.round((4 + p.troops * 2 + this.P[id].income * 3) * (mine >= p.troops * 2 ? 0.65 : 1));
  };
  G.tribute = function (f, id) {                     // pay a local lord to join without a fight
    const s = this.s, p = s.prov[id], cost = this.tributeCost(f, id);
    if (!this.F[p.owner].neutral || !this.touches(f, id) || s.fac[f].gold < cost) return false;
    const old = p.owner; s.fac[f].gold -= cost; p.owner = f; p.ready = 0;
    this.gensAt(id, old).forEach(g => { g.fac = f; }); this.say(f, ['tribute', 'p:' + id, 'f:' + f], 'capture');
    if (!this.owned(old).length) s.fac[old].alive = false;
    this.checkOver(); return true;
  };
  G.ransomCost = function (g) { return 3 + 2 * (g.atk + g.def); };
  G.captives = function (f, mine) { return this.s.gens.filter(g => g.alive && g.held && (mine ? g.fac === f : g.held === f)); };   // mine: my men in their hands; otherwise their men in mine
  G.ransom = function (gi) {
    const s = this.s, g = s.gens[gi], cost = this.ransomCost(g); if (!g.held || s.fac[g.fac].gold < cost || !s.fac[g.fac].alive) return false;
    s.fac[g.fac].gold -= cost; if (s.fac[g.held]) s.fac[g.held].gold += cost; g.held = null; this.seat(g);
    this.say(g.fac, ['ransom', 'g:' + gi, 'f:' + g.fac], 'general'); return true;
  };

  /* ---- lives and dated events ---- */
  G.newRuler = function (f) {
    const s = this.s, line = this.F[f].line || []; let pick = null;
    for (const id of line) { const g = s.gens[this.GI[id]]; if (g && g.alive && !g.held) { pick = this.GI[id]; break; } }
    if (pick === null) { const best = this.gensOf(f).sort((a, b) => b.atk + b.def - a.atk - a.def)[0]; pick = best ? s.gens.indexOf(best) : null; }
    s.fac[f].ruler = pick;
    if (pick !== null) { const g = s.gens[pick]; if (g.away) { g.away = false; } g.fac = f; g.loyal = 5; this.seat(g); this.say(f, ['succeeds', 'g:' + pick, 'f:' + f], 'life'); }
  };
  G.kill = function (id) { const i = typeof id === 'number' ? id : this.GI[id], g = this.s.gens[i]; if (!g || !g.alive) return; g.alive = false; g.held = null; if (this.s.fac[g.fac].ruler === i && this.s.fac[g.fac].alive) this.newRuler(g.fac); };
  G.joins = function (id, f, at) { const i = this.GI[id], g = this.s.gens[i]; if (!g || !g.alive || !this.s.fac[f].alive) return; g.away = false; g.held = null; g.fac = f; if (at) g.at = at; this.seat(g); this.say(f, ['arrives', 'g:' + i, 'f:' + f], 'life'); };
  G.setOwner = function (id, f, troops) {
    const s = this.s, p = s.prov[id], old = p.owner; if (old === f) return;
    const wasCap = s.fac[old].capital === id; this.gensAt(id, old).forEach(g => { if (this.F[old].neutral) g.fac = f; });
    p.owner = f; if (troops !== undefined) p.troops = troops; p.ready = 0; this.afterCapture(f, old, id, wasCap);
  };
  G.addTroops = function (id, n) { const p = this.s.prov[id]; p.troops = Math.max(1, p.troops + n); p.ready = Math.min(p.ready, p.troops); };
  /* a new season: the old die, the young arrive, pacts run out, and history knocks */
  G.newSeason = function () {
    const s = this.s, year = this.year(), season = s.turn % 4, gs = this.scn.generals || [];
    gs.forEach((d, i) => {
      const g = s.gens[i];
      if (g.alive && !g.away && d.died !== undefined && (year > d.died || (year === d.died && season >= (d.diedIn || 0)))) { this.say(g.fac, ['died', 'g:' + i], 'life'); this.kill(i); }
      else if (g.alive && g.away && (d.from || 0) <= year && s.fac[g.fac].alive) { g.away = false; this.seat(g); if (g.alive && !this.F[g.fac].neutral) this.say(g.fac, ['arrives', 'g:' + i, 'f:' + g.fac], 'life'); }
    });
    Object.keys(s.pacts).forEach(k => { if (s.pacts[k].until === s.turn) { const ab = k.split('|'); this.say(ab[0], ['pactOver', 'f:' + ab[0], 'f:' + ab[1]], 'pact'); delete s.pacts[k]; } });
    this.drawCard(); this.checkGoals();
    (this.scn.events || []).forEach(e => {
      if (s.fired[e.id] || e.year !== year || (e.season || 0) !== season) return;
      if (e.starts && e.starts.indexOf(s.start) < 0) return;
      if (e.when && !e.when(this)) return;
      if (e.by && !s.fac[e.by].alive) return;
      if (e.by === s.player && e.options.length > 1) s.pending.push(e.id); else this.choose(e.id, e.ai || 0);
    });
  };
  G.choose = function (id, k) {                       // an event's choice is made, by the player or by history
    const s = this.s, e = this.EV[id]; if (s.fired[id]) return; s.fired[id] = 1; s.pending = s.pending.filter(x => x !== id);
    const o = e.options[k], who = {}; if (o.run) o.run(this); this.scn.factions.forEach(f => { who[f.id] = s.fac[f.id].ruler; });
    this.say(e.by || s.player, ['evt', id, k, who], 'event'); this.checkOver();
  };
  G.answer = function (i, yes) {                      // an alliance offered to the player
    const o = this.s.offers.splice(i, 1)[0]; if (o && yes && !this.pact(o.from, this.s.player) && this.s.fac[o.from].alive) this.pactSet(o.from, this.s.player, this.rules.pactTurns, true);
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
  /* The player is done: every other side moves, then a new season starts. Returns what happened.
     With opts.fight, an attack on the player stops the turn and hands back the battle ({ paused, battle }); fight it, call conclude, then resume(). */
  G.endTurn = function (opts) {
    const s = this.s; if (s.over) return { log: [], marches: [] };
    this.run = { from: s.log.length, shown: [], order: this.scn.factions.map(f => f.id).filter(id => id !== s.player), oi: 0, todo: null, ti: 0, fight: !!(opts && opts.fight) };
    return this.resume();
  };
  G.resume = function () {
    const s = this.s, R = this.run;
    while (R.oi < R.order.length) {
      const f = R.order[R.oi];
      if (!s.fac[f].alive || s.over) { R.oi++; R.todo = null; continue; }
      if (this.F[f].neutral) { if (s.turn % this.rules.neutralGrowEvery === 0) this.owned(f).forEach(id => { const p = s.prov[id]; if (p.troops < p.start + 2) p.troops++; }); R.oi++; continue; }
      if (!R.todo) { this.startTurn(f); R.todo = this.aiPlan(f); R.ti = 0; }
      while (R.ti < R.todo.length && !s.over) { const res = this.aiAct(f, R.todo[R.ti++], R); if (res) return { paused: true, battle: res.b, marches: R.shown.splice(0) }; }
      R.todo = null; R.oi++;
    }
    if (!s.over) { s.turn++; this.newSeason(); if (s.fac[s.player].alive) this.startTurn(s.player); this.checkOver(); }
    this.run = null; return { log: s.log.slice(R.from), marches: R.shown };
  };

  /* ---- the computer's kingdoms ---- */
  G.threat = function (id, f, skip) {
    let m = 0;
    this.adj[id].forEach(x => { const o = this.s.prov[x]; if (o.owner !== f && x !== skip && this.isKingdom(o.owner) && !this.pact(f, o.owner)) m = Math.max(m, o.troops); });
    return m;
  };
  /* A computer kingdom's season: aiPlan does its dealings and recruiting and lists its provinces; aiAct moves one of them. */
  G.ai = function (f, shown) { const R = { shown: shown }; for (const id of this.aiPlan(f)) { if (this.s.over) return; this.aiAct(f, id, R); } };
  G.aiPlan = function (f) {
    const s = this.s, me = this.owned(f);
    const border = me.filter(id => this.adj[id].some(x => s.prov[x].owner !== f));
    // 0. diplomacy and gold: ally against a giant, buy back prisoners, now and then buy a general or a local lord
    const big = this.kingdoms().sort((a, b) => this.owned(b).length - this.owned(a).length)[0];
    if (big !== f && this.owned(big).length > me.length * this.rules.truceAt) this.kingdoms().forEach(o => {
      if (o === f || o === big || this.pact(f, o) || this.blocked(f, o)) return;
      if (o === s.player) { if ((s.fac[f].asked || -99) + 10 <= s.turn && !s.offers.some(x => x.from === f)) { s.fac[f].asked = s.turn; s.offers.push({ from: f, against: big }); } }
      else this.pactSet(f, o, this.rules.pactTurns, true);
    });
    this.captives(f, true).forEach(g => { if (s.fac[f].gold >= this.ransomCost(g) + 4) this.ransom(s.gens.indexOf(g)); });
    if (this.rnd() < this.rules.aiBribe) {
      const cand = s.gens.filter(g => this.canBribe(f, g) && !this.pact(f, g.fac) && this.bribeOdds(f, g) >= 0.35 && s.fac[f].gold >= this.bribeCost(g) + 8).sort((a, b) => b.atk + b.def - a.atk - a.def)[0];
      if (cand) this.bribe(f, s.gens.indexOf(cand));
    }
    if (this.rnd() < this.rules.aiTribute) {
      const lord = this.ids.filter(id => this.F[s.prov[id].owner].neutral && this.touches(f, id) && s.fac[f].gold >= this.tributeCost(f, id) + 6)[0];
      if (lord) this.tribute(f, lord);
    }
    // 1. raise troops: half to hold the most threatened border, half massed for the most promising attack
    let room = this.recruitMax(f), stage = null, sv = 0;
    border.forEach(id => this.adj[id].forEach(t => {
      const o = s.prov[t].owner; if (o === f || this.pact(f, o) || this.F[o].neutral) return;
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
    this.lead = big;
    return me.slice().sort((a, b) => s.prov[b].ready - s.prov[a].ready);
  };
  G.aiAct = function (f, id, R) {
    const s = this.s, lead = this.lead, shown = R.shown;
    {
      const p = s.prov[id]; if (p.owner !== f) return null;
      const targets = this.adj[id].filter(x => s.prov[x].owner !== f);
      if (!this.adj[id].some(x => s.prov[x].owner !== f && !this.pact(f, s.prov[x].owner)) && targets.length) return null;   // only friends next door: stand guard
      if (!targets.length) {           // a rear province: walk towards the nearest front
        const step = this.towardFront(id, f), n = this.maxSend(id);
        if (step && n > 0) this.march(id, step, n);
        return null;
      }
      let best = null, bv = -1e9, bn = 0;
      targets.forEach(t => {
        const keep = Math.max(1, Math.ceil(this.threat(id, f, t) * 0.4));
        const n = Math.min(this.maxSend(id), p.troops - keep);
        if (n < 1) return;
        const r = this.forecast(id, t, n), o = s.prov[t].owner;
        if (this.pact(f, o) || (o === s.player && s.fx.empty[t] === s.turn)) return;
        if (r < (this.F[o].neutral ? this.rules.lordCaution : this.rules.aiCaution)) return;
        const v = this.P[t].income * 2 + (s.fac[o].capital === t ? 6 : 0) + (o === lead && o !== f ? 2 : 0) + Math.min(r, 3) + this.rnd();
        if (v > bv) { bv = v; best = t; bn = n; }
      });
      if (best) {                                   // an attack on the player is a battle the player fights
        const ev = this.march(id, best, bn, R.fight && s.prov[best].owner === s.player ? { fight: true } : null);
        if (ev && ev.kind === 'battle') return ev; if (ev && shown) shown.push(ev);
      }
    }
    return null;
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
