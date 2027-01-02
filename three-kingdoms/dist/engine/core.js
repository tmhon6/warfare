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
    hireCost: 4,           // gold for one unit of mercenaries, hired above what the land can feed (up to half as many again)
    restAfterMove: true,   // troops that were raised, gathered or marched this season cannot attack until the next
    rivalShare: 0.52,      // a rival kingdom that holds this share of the map wins the grand campaign: 19 of 35 cities
    conquests: 2,          // cities the player may take in one season of the grand campaign (a computer kingdom takes one)
    grandShare: 0.68,      // share of the map that wins the grand campaign: 24 of 35 cities
    aiCaution: 1.45,       // the odds a computer kingdom wants before it attacks
    aiBribe: 0.05, aiTribute: 0.03,   // how often a computer kingdom tries to buy a general or a local lord, per season
    lordCaution: 2.2,      // …and before it attacks a local lord: mostly it leaves them to history
    truceAt: 1.4,          // smaller kingdoms ally against the biggest when it is this many times their size
    pactTurns: 8,          // how long an alliance lasts, in seasons
    truceTurns: 6,         // how long a bought truce lasts
    oathTurns: 8,          // how long nobody trusts a kingdom that broke its word
    homeGround: 1.3,        // every defender's edge for fighting on its own ground
    stageShare: 3,         // the computer masses one new unit in this many for its next attack
    neutralGrowEvery: 3,
    // A war of deception (campaigns only). Troop numbers are in thousands.
    banners: 3,            // how many of your cities can fly false banners at once
    bannerMany: 15, bannerTimes: 2.5, bannerFew: 0.35,   // what "many" and "few" banners make a city look like
    ambush: 1.35,          // the edge of a garrison attacked by an army that expected fewer
    spyCost: 2,            // gold for a scout who counts a rival garrison exactly
    captain: 15, perOfficer: 5, perStar: 4,   // men an attack can be led by: a nameless captain, then each officer and star of attack
    relief: 0.1,           // share of each neighbouring friendly garrison that comes to help a city under attack
    raids: 1, raidShare: 0.4,   // extra attacks a season a rival makes on your cities that look weaker than this share of his army
    plunder: 0.2           // share of the loser's gold carried off with a city
  };
  const TERRAIN = {
    plain: { name: { en: 'Plains', ko: '평야' }, def: 1 },
    hills: { name: { en: 'Hills', ko: '구릉' }, def: 1.15 },
    river: { name: { en: 'River crossing', ko: '강가' }, def: 1.25 },
    mountain: { name: { en: 'Mountains', ko: '산악' }, def: 1.4 }
  };
  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  /* Words. W.ui is the language of the game ('en', 'ko', 'zh-CN', 'zh-TW' or 'ja'; tongues.js). W.lang is how names are written; a scenario lists its choices in langs.
     A name is a plain string, or { hangul: '조조', ko: 'Jo Jo', hanzi: '曹操', zh: 'Cao Cao', kanji: '曹操', ja: 'Sō Sō' }. Other text is a string or { en, ko }. */
  W.ui = W.ui || 'ko'; W.lang = W.lang || null;
  const kingdoms = {魏:'위',蜀:'촉',吳:'오'};
  W.koreanKingdoms = () => ['hangul','ko'].includes(W.lang) || (W.ui==='ko' && W.lang==='zh');
  W.kingdomName=(n,compact=false)=>{
    const spelling=n[W.lang]||n.zh||W.tx(n);
    if(!W.koreanKingdoms()||!Object.hasOwn(kingdoms,n.hanja))return spelling;
    // In Korean a kingdom is written in Korean with its Hanja in brackets, 위(魏). The short form is the Korean alone.
    return compact?(W.lang==='ko'?n.ko:n.hangul||spelling):spelling+'('+n.hanja+')';
  };
  // The one-character sign on banners and cards follows the same rule.
  W.emblem=f=>f&&f.emblem?(W.koreanKingdoms()&&kingdoms[f.emblem]||f.emblem):'';
  W.nm = function (x) {
    if(x?.emblem&&x.name&&Object.hasOwn(kingdoms,x.emblem))return W.kingdomName(x.name);
    if (x && x.name && x.name.en) return W.tx(x.name);
    const n = x && x.name !== undefined ? x.name : x; if (typeof n === 'string') return n;
    return n[W.lang] || (n.hanja && W.namesake?.(n.hanja, n.zh)[W.lang]) || n.zh || n[Object.keys(n)[0]];
  };
  W.tx = function (o) { return typeof o === 'string' ? o : (W.ui === 'ko' ? o.ko || o.en : o[W.ui] || W.say(o.en)); };
  /* Korean particles: "위{이/가}" becomes "위가", "촉{이/가}" becomes "촉이" */
  W.josa = function (s) {
    return s.replace(/(.)(\(([魏蜀吳])\))?\{([^\/{}]+)\/([^{}]+)\}/g, (m, ch, note, glyph, a, b) => { const k = (kingdoms[glyph]||kingdoms[ch]||ch).charCodeAt(0); return ch + (note||"") + (k >= 0xAC00 && k <= 0xD7A3 && (k - 0xAC00) % 28 ? a : b); });
  };
  const STR = W.STR = W.STR || { en: {}, ko: {} };
  Object.assign(STR.en, {
    fieldSpoils: 'Field victory at $1 earned 4 gold.',
    took: '$1 took $2 from $3.', held: '$1 held $2 against $3.', captured: '$1 was captured at $2.', fallen: '$1 has fallen.',
    court: '$1 lost its capital and moved the court to $2.', gone: '$1 is no more.',
    united:'All 35 cities fly your banner. The land is united.',
    allFallen: 'Every rival kingdom has fallen. The realm is yours.', youHold: 'You hold most of the realm. The others bow to you.',
    theyHold: '$1 holds most of the realm and claims the throne.',
    died: '$1 has died.', succeeds: '$1 now rules $2.', arrives: '$1 has joined $2.', defect: '$1 went over to $2.', bribeFail: '$1 refused the gold of $2.',
    tribute: '$1 submitted to $2.', ransom: '$2 paid a ransom and $1 is free.', allied: '$1 and $2 have sworn an alliance.', truce: '$1 and $2 agreed a truce.',
    broke: '$1 broke its word to $2.', pactOver: 'The pact between $1 and $2 has run out.',
    grows: '$1 has grown as a commander.', saw: '$1 saw through the false banners at $2.', sawF: 'Scouts of $1 saw through the false banners at $2.',
    feared: '$1 saw the banners at $2, feared a trap and held back.', fearedF: 'The army of $1 saw the banners at $2, feared a trap and held back.',
    lured: '$1 marched on $2 expecting a weak garrison. It was a trap.', luredF: 'The army of $1 marched on $2 expecting a weak garrison. It was a trap.',
    plundered: '$1 carried off $3 gold from $2.',
    goalDone: 'Goal met: $1', goalLost: 'Goal missed: $1', card: '$1 used a stratagem: $2.'
  });
  Object.assign(STR.ko, {
    fieldSpoils: '$1 야전 승리로 금 4 획득.',
    took: '$1{이/가} $3의 $2{을/를} 빼앗았습니다.', held: '$1{이/가} $3의 공격에서 $2{을/를} 지켜냈습니다.', captured: '$1{이/가} $2에서 사로잡혔습니다.', fallen: '$1{이/가} 멸망했습니다.',
    court: '$1{이/가} 수도를 잃고 조정을 $2에 새로 세웠습니다.', gone: '$1{은/는} 이제 없습니다.',
    united:'35개 성에 모두 아군의 깃발이 휘날립니다. 천하를 통일했습니다.',
    allFallen: '경쟁하던 나라가 모두 무너졌습니다. 천하는 당신의 것입니다.', youHold: '천하의 대부분을 차지했습니다. 다른 나라들이 무릎을 꿇습니다.',
    theyHold: '$1{이/가} 천하의 대부분을 차지하고 황제를 칭했습니다.',
    died: '$1{이/가} 세상을 떠났습니다.', succeeds: '$1{이/가} $2의 새 군주가 되었습니다.', arrives: '$1{이/가} $2에 합류했습니다.', defect: '$1{이/가} $2 편으로 넘어갔습니다.', bribeFail: '$1{이/가} $2의 금을 물리쳤습니다.',
    tribute: '$1{이/가} $2에 복속했습니다.', ransom: '$2{이/가} 몸값을 내고 $1{을/를} 되찾았습니다.', allied: '$1{과/와} $2{이/가} 동맹을 맺었습니다.', truce: '$1{과/와} $2{이/가} 휴전했습니다.',
    broke: '$1{이/가} $2{과/와}의 약속을 깼습니다.', pactOver: '$1{과/와} $2의 약속 기한이 끝났습니다.',
    grows: '$1{이/가} 장수로서 한층 성장했습니다.', saw: '$1{이/가} $2의 거짓 깃발을 간파했습니다.', sawF: '$1의 정찰병이 $2의 거짓 깃발을 간파했습니다.',
    feared: '$1{이/가} $2의 깃발을 보고 함정을 의심해 물러났습니다.', fearedF: '$1의 군대가 $2의 깃발을 보고 함정을 의심해 물러났습니다.',
    lured: '$1{이/가} $2의 수비가 약하다고 믿고 쳐들어왔습니다. 함정이었습니다.', luredF: '$1의 군대가 $2의 수비가 약하다고 믿고 쳐들어왔습니다. 함정이었습니다.',
    plundered: '$1{이/가} $2에서 금 $3{을/를} 약탈했습니다.',
    goalDone: '목표 달성: $1', goalLost: '목표 실패: $1', card: '$1{이/가} 책략을 썼습니다: $2.'
  });
  W.t = function (key) { const a = arguments; return W.josa((STR[W.ui]?.[key] || (STR.en[key] ? W.sayKey(key, STR.en[key]) : key)).replace(/\$(\d)/g, (m, i) => a[+i])); };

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
    if(save?.path&&!scn.path)scn=W.withPath(scn,save.path);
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
    if(scn.path)s.path=scn.path;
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
  // The v3 save and scenario unit is a thousand. Preserve it, but settle
  // movements and losses at the resolution of one soldier.
  const strength=x=>Math.round(x*1000)/1000;
  const validStrength=x=>Number.isFinite(x)&&strength(x)===x;
  W.mapArmy=n=>String(n>0?Math.max(1,Math.round(n)):0);
  W.shortArmy=n=>W.ui!=='ko'&&!W.cjk()?W.mapArmy(n)+'k':n>=10?String(Math.round(n)/10)+(W.ui==='ko'?'만':W.ui==='zh-TW'?'萬':'万'):W.mapArmy(n)+(W.ui==='ko'?'천':'千');
  // Invert the Poisson CDF relative to its mode. Starting at weight 1
  // avoids exp(-lambda) underflow for armies of tens of thousands. Stop
  // when an additional tail term no longer changes the floating-point sum.
  W.poissonCount=function(mean,random=Math.random){
    if(!Number.isFinite(mean)||mean<0)throw new RangeError('Invalid Poisson mean');
    if(!mean)return 0;
    const mode=Math.floor(mean);
    let low=mode,weight=1,mass=1;
    while(low>0){
      const next=weight*low/mean;
      if(mass+next===mass)break;
      weight=next;mass+=weight;low--;
    }
    let high=mode,up=1;
    for(;;){
      up*=mean/(high+1);
      if(mass+up===mass)break;
      high++;mass+=up;
    }
    let cut=random()*mass;
    for(let i=low;i<high;i++){
      cut-=weight;if(cut<=0)return i;
      weight*=mean/(i+1);
    }
    return high;
  };
  // Called once for a newly chosen campaign, never on loading, previewing
  // a plan, running a scripted lesson or opening a standalone battle.
  G.muster=function(){
    for(const p of Object.values(this.s.prov)){
      p.start=p.ready=p.troops=Math.max(1000,W.poissonCount(p.troops*1000,this.rnd))/1000;
    }
  };

  G.year = function (t) { return this.s.year0 + Math.floor((t == null ? this.s.turn : t) / 4); };
  G.date = function (t) {
    t = t == null ? this.s.turn : t; const y = this.year(t);
    if(W.ui==='ja'||W.ui.startsWith('zh-'))return y+'年 '+['春','夏','秋','冬'][t%4];
    return W.ui === 'ko' ? y + '년 ' + ['봄', '여름', '가을', '겨울'][t % 4] : SEASONS[t % 4] + ' ' + y + ' CE';
  };
  G.owned = function (f) { return this.ids.filter(id => this.s.prov[id].owner === f); };
  G.income = function (f) { return this.owned(f).reduce((a, id) => a + this.P[id].income, 0); };
  G.troops = function (f) { return strength(this.owned(f).reduce((a, id) => a + this.s.prov[id].troops, 0)); };
  G.supply = function (f) { return this.income(f) * this.rules.supplyPerIncome+(f==='lord'?12:0); };
  G.conquests=function(f=this.s.player){ const x=this.s.fac[f]; return x&&x.gained===this.s.turn?(x.gains||1):0; };
  G.gain=function(f){ const x=this.s.fac[f]; x.gains=x.gained===this.s.turn?(x.gains||1)+1:1; x.gained=this.s.turn; };
  G.secured=function(f=this.s.player){
    return !!this.s.path?.grand&&this.conquests(f)>=(f===this.s.player?this.rules.conquests:1);
  };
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
  /* ---- a war of deception ----
     Rival garrisons are only estimated, and your own cities can fly false banners. A rival acts on what he believes.
     Lessons, story battles and sandboxes never call beguile(), so they keep open numbers and the plain rules. */
  const lot = (seed, ...k) => {                       // the same question always gets the same answer
    let h = (seed ^ 0x9e3779b9) | 0; for (const c of k.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296;
  };
  G.beguile = function () {
    const s = this.s; s.guile = s.guile || { seed: Math.floor(this.rnd() * 1e9), flags: {}, wary: {}, spied: {}, raids: {} }; return this;
  };
  G.guile = function () { return !!this.s.guile && !this.scripted && !this.lesson; };
  // How a general reads a report. The cunning doubt everything, the bold charge at weakness, the cautious fear strength.
  G.wits = function (g) {
    if (!g) return 'plain';
    const d = (this.scn.generals || [])[this.s.gens.indexOf(g)], has = k => (g.skills || []).indexOf(k) >= 0;
    return d && d.wits || (has('insight') || has('ambush') || has('fire') ? 'sly' : g.atk >= 5 || has('duel') || has('charge') ? 'bold' : g.def >= 4 || has('wall') ? 'wary' : 'plain');
  };
  G.reader = function (id) { return this.gensAt(id, this.s.prov[id].owner).sort((a, b) => b.atk - a.atk || b.def - a.def)[0] || null; };
  G.flag = function (id) { const f = this.guile() && this.s.guile.flags[id]; return f && this.owns(this.s.player, id) ? f : null; };
  G.flagsUp = function () { return this.guile() ? Object.keys(this.s.guile.flags).filter(id => this.flag(id)) : []; };
  G.shown = function (id, kind) {                     // the garrison a city appears to have
    const n = this.s.prov[id].troops, k = kind || this.flag(id)?.kind, r = this.rules;
    return k === 'many' ? Math.max(r.bannerMany, Math.round(n * r.bannerTimes)) : k === 'few' ? Math.max(1, Math.round(n * r.bannerFew)) : n;
  };
  G.setFlag = function (id, kind) {
    if (!this.guile() || !this.owns(this.s.player, id)) return false;
    const flags = this.s.guile.flags;
    if (!kind) { delete flags[id]; return true; }
    if (!['many', 'few'].includes(kind) || !this.flag(id) && this.flagsUp().length >= this.rules.banners) return false;
    if (flags[id]?.kind !== kind) flags[id] = { kind, seen: flags[id]?.seen || {} };
    return true;
  };
  G.seenBy = function (id, f) { return (this.flag(id)?.seen?.[f] || -1) >= this.s.turn; };
  G.believed = function (f, id) {                     // what kingdom f takes a garrison for
    return f !== this.s.player && this.flag(id) && !this.seenBy(id, f) ? this.shown(id) : this.s.prov[id].troops;
  };
  G.watchers = function (id) {                        // the strongest army of each rival kingdom on the roads into one of your cities
    const best = {}; this.adj[id].forEach(x => { const o = this.s.prov[x].owner;
      if (o !== this.s.player && this.isKingdom(o) && !this.pact(o, this.s.player) && (!best[o] || this.s.prov[x].troops > this.s.prov[best[o]].troops)) best[o] = x; });
    return best;
  };
  // The chance, each season, that the army at `from` sees through a banner. Rivals grow warier every time they catch you or walk into a trap.
  G.seeOdds = function (from, to, kind) {
    const w = this.wits(this.reader(from)), f = this.s.prov[from].owner;
    const base = (kind === 'few' ? { sly: .3, bold: .04, wary: .3, plain: .14 } : { sly: .3, bold: .24, wary: .05, plain: .14 })[w];
    const mine = this.gensAt(to, this.s.player).some(g => this.wits(g) === 'sly') ? .5 : 1;
    return Math.min(.85, (base + .12 * (this.s.guile.wary[f] || 0)) * mine);
  };
  G.lookOver = function (f) {                         // a rival's scouts study the banners at the start of his season
    if (!this.guile()) return;
    const q = this.s.guile; if (q.wary[f] && this.s.turn % 4 === 0) q.wary[f]--;
    this.flagsUp().forEach(id => {
      const from = this.watchers(id)[f]; if (!from || this.seenBy(id, f)) return;
      if (this.rnd() < this.seeOdds(from, id, this.flag(id).kind)) {
        this.flag(id).seen[f] = this.s.turn + 3; q.wary[f] = Math.min(4, (q.wary[f] || 0) + 1);
        const g = this.reader(from); this.say(f, g ? ['saw', 'g:' + this.s.gens.indexOf(g), 'p:' + id] : ['sawF', 'f:' + f, 'p:' + id], 'guile');
      }
    });
  };
  // What you know of a garrison: exact for your own, your allies, the local lords and wherever a scout has counted, a range elsewhere.
  // The truth lies inside the range, unless a cunning commander holds the city: his report may be false.
  G.report = function (id) {
    const p = this.s.prov[id], o = p.owner, n = p.troops, q = this.s.guile, sure = { lo: n, hi: n, mid: n, exact: true, doubt: null };
    if (!this.guile() || o === this.s.player || !this.isKingdom(o) || this.pact(o, this.s.player)?.ally || (q.spied[id] ?? -1) >= this.s.turn) return sure;
    const sly = this.gensAt(id, o).find(g => this.wits(g) === 'sly') || null, year = Math.floor(this.s.turn / 4);
    let seem = n;
    if (sly && lot(q.seed, 'lie', id, year) < .4) {
      const press = Math.max(0, ...this.adj[id].map(x => this.s.prov[x].owner === o ? 0 : this.s.prov[x].troops));
      seem = n < press * .7 ? Math.max(n * 2.2, 8) : n * .45;
    }
    const u = .12 + .76 * lot(q.seed, 'fog', id, year), lo = Math.max(1, Math.floor(seem / Math.pow(1.9, u))), hi = Math.max(lo + 1, Math.ceil(seem * Math.pow(1.9, 1 - u)));
    return { lo, hi, mid: Math.sqrt(lo * hi), exact: false, doubt: sly };
  };
  G.knownTroops = function (f) { return f === this.s.player || !this.guile() ? this.troops(f) : this.owned(f).reduce((a, id) => a + this.known(id), 0); };
  // Who could come for one of your cities, going by what each neighbour believes about it.
  G.risks = function (id) {
    if (!this.guile() || !this.owns(this.s.player, id)) return [];
    return Object.entries(this.watchers(id)).map(([f, from]) => {
      const n = strength(Math.min(this.known(from) - 1, this.command(from))), r = n >= 1 ? this.forecast(from, id, n, 'rival') : 0, kind = this.flag(id)?.kind;
      return { f, from, n, r, could: r >= this.rules.aiCaution, who: this.reader(from), wits: this.wits(this.reader(from)), seen: this.seenBy(id, f), odds: kind ? this.seeOdds(from, id, kind) : 0 };
    });
  };
  // The number on the map: 9, or 9? when it is only an estimate, or 3→15 for a city of yours under false banners.
  G.badge = function (id) {
    if (!this.guile()) return W.mapArmy(this.s.prov[id].troops);
    if (this.flag(id)) { const real = W.mapArmy(this.s.prov[id].troops), seem = W.mapArmy(this.shown(id)); return real === seem ? real : real + '→' + seem; }
    const q = this.report(id); return W.mapArmy(q.mid) + (q.exact ? '' : '?');
  };
  G.known = function (id) { return this.report(id).mid; };
  G.canSpy = function (id) { return this.guile() && !this.report(id).exact && this.s.fac[this.s.player].gold >= this.rules.spyCost; };
  G.spy = function (id) {
    if (!this.canSpy(id)) return false;
    this.s.fac[this.s.player].gold -= this.rules.spyCost; this.s.guile.spied[id] = this.s.turn + 1; return true;
  };
  // An attack is only as large as its officers can lead. Marches between friendly cities have no limit.
  G.command = function (id) {
    if (!this.guile()) return Infinity;
    const r = this.rules; return this.gensAt(id, this.s.prov[id].owner).reduce((a, g) => a + r.perOfficer + r.perStar * g.atk, r.captain);
  };
  G.rides = function (from, n) { return n * 2 >= this.s.prov[from].troops || this.guile() && n >= this.command(from); };
  // Neighbouring garrisons of the same side send help to a city under attack.
  G.relief = function (to, from, view) {
    const o = this.s.prov[to].owner;
    if (!this.guile() || !this.isKingdom(o)) return 0;
    return this.rules.relief * this.adj[to].reduce((a, x) => a + (x !== from && this.s.prov[x].owner === o ? Math.max(0, (view ? view(x) : this.s.prov[x].troops) - 1) : 0), 0);
  };
  G.bonus = function (id, f) {
    let a = 0, d = 0;
    this.gensAt(id, f).forEach(g => { a = Math.max(a, g.atk); d = Math.max(d, g.def); });
    return { atk: a, def: d };
  };
  // Grain feeds a watch for the current season. No extra marchable units,
  // no new mandatory save fields and no advantage for a city that changes hands.
  G.fed = function(id) {
    const s=this.s;
    return s.grainWatch?.turn===s.turn && s.grainWatch.city===id && this.owns(s.player,id);
  };
  G.guardCity = function(to,order) {
    const {from,n,grain}=order, s=this.s, me=s.player;
    if(s.over||!s.prov[to]||!this.owns(me,to)||!validStrength(n)||n<0||(n>0&&n<1)||(!n&&!grain))return false;
    const local=from===to;
    if(n&&(local?!Number.isInteger(n)||n>this.recruitMax(me):!this.adj[to].includes(from)||!this.owns(me,from)||n>this.maxSend(from)))return false;
    if(grain&&(s.grainWatch?.turn===s.turn||s.fac[me].gold<2+(local?n*this.rules.recruitCost:0)))return false;
    if(n){
      if(local)this.recruit(me,to,n);
      else this.march(from,to,n);
    }
    if(grain){
      s.fac[me].gold-=2;
      s.grainWatch={turn:s.turn,city:to};
    }
    return true;
  };
  // Preview on a copy. Officers who travel with the main force affect both
  // garrisons. Trial orders use neither the live RNG nor the player's treasury.
  G.guardTrial=function(city,order){
    const copy=new Game(this.scn,this.s.player,JSON.parse(JSON.stringify(this.s)),()=>.5);
    const ok=copy.guardCity(city,order);
    const held=copy.s.prov[city],foes=copy.adj[city].filter(x=>{
      const p=copy.s.prov[x];
      return p.owner!==held.owner&&copy.isKingdom(p.owner)&&!copy.pact(held.owner,p.owner)&&copy.known(x)>1;
    });
    const threats=foes.map(from=>{
      const n=strength(Math.min(copy.known(from)-1,copy.command(from)));
      return {from,n,r:copy.forecast(from,city,n)};
    }).sort((a,b)=>b.r-a.r);
    return {ok,held,threat:threats[0],def:copy.defMult(city)*copy.rules.homeGround,
      gold:copy.s.fac[held.owner].gold,source:copy.s.prov[order.from],leaders:copy.gensAt(city,held.owner)};
  };
  G.defMult = function (id) {
    const p = this.P[id], st = this.s.prov[id];
    let m = this.terrain[p.terrain || 'plain'].def;
    if (this.s.fac[st.owner] && this.s.fac[st.owner].capital === id) m += this.rules.capitalDefence;
    if ((this.s.fx.fort[id] || 0) > this.s.turn) m += 0.5;   // freshly fortified
    return this.fed(id)?1.5*m:m;
  };
  /* a message is kept as a key and ids, ['took', 'f:wei', 'p:hanzhong', 'f:shu'], so it follows the chosen language and spelling */
  G.tok = function (t) { const k = t[0], id = t.slice(2); if (k === 'n') return id; if (k === 'q') { const d = this.goalDef(id); return d ? this.fill(d.text) : id; } return W.nm(k === 'f' ? this.F[id] : k === 'p' ? this.P[id] : this.s.gens[+id]); };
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
    return [personal,...[...choices.slice(i),...choices.slice(0,i)].filter(x=>x!==personal).slice(0,2)];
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
  // New and newly arrived troops rest for the season, as a computer kingdom's always have. Lessons keep the old, instant rule.
  G.rests = function () { return !!this.rules.restAfterMove && !this.scripted && !this.lesson; };
  G.recruitMax = function (f) {
    return Math.max(0, Math.min(Math.floor(this.s.fac[f].gold / this.rules.recruitCost), Math.floor(strength(this.supply(f) - this.troops(f)))));
  };
  G.recruit = function (f, id, n) {
    n = Math.min(n, this.recruitMax(f));
    if (n <= 0 || this.s.prov[id].owner !== f) return 0;
    this.s.fac[f].gold -= n * this.rules.recruitCost;
    this.s.prov[id].troops = strength(this.s.prov[id].troops+n);
    if (f === this.s.player && !this.rests()) this.s.prov[id].ready = strength(this.s.prov[id].ready+n);
    return n;
  };

  // Mercenaries: when the land can feed no more, the player's gold can still buy soldiers, at twice the price.
  G.hireMax = function (f) {
    if (f !== this.s.player || !this.rules.hireCost || this.recruitMax(f) > 0) return 0;
    return Math.max(0, Math.min(Math.floor(this.s.fac[f].gold / this.rules.hireCost), Math.floor(strength(this.supply(f) * 1.5 - this.troops(f)))));
  };
  G.hire = function (f, id, n) {
    n = Math.min(n, this.hireMax(f));
    if (n <= 0 || this.s.prov[id].owner !== f) return 0;
    this.s.fac[f].gold -= n * this.rules.hireCost;
    this.s.prov[id].troops = strength(this.s.prov[id].troops+n);
    if (!this.rests()) this.s.prov[id].ready = strength(this.s.prov[id].ready+n);
    return n;
  };

  /* ---- marching and battle ---- */
  G.maxSend = function (id, to) {                    // name the target of an attack and the officers' limit counts too
    const p = this.s.prov[id]; let free=strength(Math.min(p.ready,p.troops-1));
    if (to && this.s.prov[to].owner !== p.owner) free = Math.min(free, this.command(id));
    return free>=1?free:0;
  };
  // Offer distinct orders at the actual command threshold. The last
  // slider stop can represent a partial thousand after battle losses.
  G.marchChoices = function (from,to) {
    const max=this.maxSend(from,to), choices=[];
    if(max<=1)return choices;
    const add=(kind,n)=>{
      const amount=Math.min(max,n);
      if(amount>=1 && !choices.some(q=>q.amount===amount))choices.push({kind,amount});
    };
    if(this.gensAt(from,this.s.player).length && this.rides(from,max)){
      let lo=1,hi=Math.ceil(max);
      while(lo<hi){
        const mid=Math.floor((lo+hi)/2);
        if(this.rides(from,mid))hi=mid;else lo=mid+1;
      }
      add('stay',lo-1);
      if(lo<max)add('lead',lo);
    }else add('half',Math.floor(max/2));
    add('all',max);
    return choices.length>1?choices:[];
  };
  // Reinforcements travel by friendly roads. Keep officers in their posts and
  // draw from interior cities first, then the nearest exposed garrisons.
  G.gatherPlan = function (to, requested = Infinity, exclude = null) {
    const s=this.s, me=s.player, plan={max:0,orders:[]};
    if (s.over || !this.adj[to] || !this.owns(me,to)) return plan;
    const seen=new Set([to]), sources=[];
    for (const city of seen) {
      for (const id of this.adj[city]) {
        if (seen.has(id) || !this.owns(me,id)) continue;
        seen.add(id);
        const available=id===exclude?0:this.maxSend(id);
        if (!available) continue;
        plan.max=strength(plan.max+available);
        sources.push({id,available,front:this.adj[id].some(x=>!this.owns(me,x))});
      }
    }
    for (const {id,available,front} of sources.sort((a,b)=>a.front-b.front)) {
      if (requested<=0) break;
      const n=Math.min(available,requested);
      plan.orders.push({from:id,n,left:strength(s.prov[id].troops-n),front});
      requested=strength(requested-n);
    }
    return plan;
  };
  G.gather = function (to,n,exclude = null) {
    if (!validStrength(n) || n<=0) return false;
    const plan=this.gatherPlan(to,n,exclude), p=this.s.prov;
    if (n>plan.max) return false;
    for (const row of plan.orders) {
      p[row.from].troops=row.left;
      p[row.from].ready=strength(p[row.from].ready-row.n);
    }
    p[to].troops=strength(p[to].troops+n);
    if(!this.rests())p[to].ready=strength(p[to].ready+n);
    return true;
  };
  // A fleet may secure one contested river crossing per season. Old saves
  // have no fleet order, and capturing a port never transfers its bonus.
  G.riverRoutes = function () {
    const {player,over,prov}=this.s;
    if(over||this.secured())return [];
    const river=id=>this.P[id].terrain==='river';
    return this.owned(player).flatMap(from=>this.adj[from]
      .filter(to=>(river(from)||river(to))&&prov[to].owner!==player&&
        !this.pact(player,prov[to].owner)&&this.maxSend(from)>0)
      .map(to=>({from,to})));
  };
  G.fleetActive = function (from,to) {
    const {naval,turn,prov,player}=this.s;
    return !!naval&&naval.turn===turn&&naval.from===from&&naval.to===to&&
      naval.owner===player&&player===prov[from].owner&&naval.rival===prov[to].owner;
  };
  G.secureRiver = function (from,to,turn) {
    const s=this.s;
    if(turn!==s.turn||s.naval?.turn===turn||!this.riverRoutes().some(x=>x.from===from&&x.to===to))return false;
    s.naval={from,to,turn,owner:s.player,rival:s.prov[to].owner};
    return true;
  };
  /* the odds of an attack, before luck: above 1 the attackers should win */
  // The strength of an attack against its defence. By default the player's attacks are judged by what the player knows.
  // sight 'true' uses the real garrison, 'rival' uses what the attacking kingdom believes.
  G.forecast = function (from, to, n, sight) {
    const A = this.s.prov[from], D = this.s.prov[to], k = this.rules.starBonus, me = this.s.player;
    const bonus = this.planBonus(from, to);
    const attack = this.rides(from, n) ? this.bonus(from, A.owner).atk : 0;
    const view = sight === 'rival' ? x => this.believed(A.owner, x) : sight !== 'true' && A.owner === me ? x => this.known(x) : null;
    const men = (view ? view(to) : D.troops) + this.relief(to, from, view);
    const trap = sight === 'rival' ? 1 : this.trap(A.owner, to);
    return ((this.fleetActive(from,to)?1.5:1) * bonus.a * n * (1 + k * attack)) / (bonus.d * trap * Math.max(1, men) * this.defMult(to) * this.rules.homeGround * (1 + k * this.bonus(to, D.owner).def));
  };
  G.trap = function (f, to) { return f !== this.s.player && this.flag(to)?.kind === 'few' && !this.seenBy(to, f) ? this.rules.ambush : 1; };
  // The player's odds when the garrison is only estimated: the worst and the best the report allows.
  G.outlook = function (from, to, n) {
    const r = this.forecast(from, to, n), q = this.report(to);
    if (q.exact || this.s.prov[from].owner !== this.s.player) return { low: r, high: r, mid: r, sure: true, doubt: null };
    const help = this.relief(to, from, x => this.known(x)), base = Math.max(1, q.mid + help);
    return { low: r * base / Math.max(1, q.hi + help), high: r * base / Math.max(1, q.lo + help), mid: r, sure: false, doubt: q.doubt };
  };
  /* March n troops along a road. Into a friend's province it is a move. Into an enemy's it is a battle:
     settled at once by numbers and luck, or, with opts.fight, handed back as a battle to be fought round by round. */
  G.march = function (from, to, n, opts) {
    const s = this.s, A = s.prov[from], D = s.prov[to], f = A.owner;
    n = strength(Math.min(n, this.maxSend(from, to)));
    if (!Number.isFinite(n) || n < 1 || this.adj[from].indexOf(to) < 0) return null;
    if(D.owner!==f&&this.secured(f)&&!opts?.raid)return null;
    if (D.owner !== f && this.pact(f, D.owner)) return { kind: 'pact', from: from, to: to, with: D.owner };   // a truce or alliance bars the road
    if (D.owner === f) {
      const lead = n * 2 >= A.troops ? this.gensAt(from, f) : [];   // generals ride with the main body
      A.troops=strength(A.troops-n); A.ready=strength(A.ready-n); D.troops=strength(D.troops+n);
      if (f === s.player && !this.rests()) D.ready=strength(D.ready+n);
      lead.forEach(g => { g.at = to; });
      return { kind: 'move', from: from, to: to, n: n, att: f };
    }
    if (opts && opts.fight) return { kind: 'battle', b: Object.assign(this.fight(from, to, n), { full: true }) };
    if (opts?.field && f === s.player) {
      const b=this.fight(from,to,n);
      // The contest has its own troop counters. The board is untouched until one assault is settled.
      Object.assign(b,{campaignField:true,lesson:true,role:'both',plan:'campaign',season:s.turn});
      return {kind:'battle',b};
    }
    return this.assault(from,to,n,false);
  };
  const fieldBoost = W.fieldBoost = 1.25, fieldGold = W.fieldGold = 4;
  G.finishField = function (b, skip=false) {
    const s=this.s;
    if (!b.campaignField || b.settled || (!b.over && !skip) || s.turn!==b.season ||
        b.att!==s.player || this.secured(b.att) || s.prov[b.from].owner!==b.att || s.prov[b.to].owner!==b.def ||
        this.maxSend(b.from,b.to)<b.n || this.pact(b.att,b.def)) return null;
    b.settled=true;
    const won = !skip && !b.withdrew && b.over==='win';
    // Leaving for the map rolls the map odds. A battle fought to the end decides the city by itself:
    // the attackers still standing march in, or fall back to where they came from.
    const ev = skip ? this.assault(b.from,b.to,b.n,false) : this.settle(b.from,b.to,b.n,won,b.A,won?b.D*.7:b.D);
    ev.trap=b.log?.find(r=>r.lure)?.lure;
    ev.field = won ? 'won' : skip ? 'skipped' : 'lost';
    ev.reward = won && ev.kind==='win' ? fieldGold : 0;
    if (ev.reward) {
      s.fac[b.att].gold += ev.reward;
      this.say(b.att,['fieldSpoils','p:'+b.to],'capture');
    }
    return ev;
  };
  // Area of the part of the two independent luck rolls where attack * ratio > defence.
  const low=.85, range=.30, high=low+range;
  W.captureChance = function (r) {
    if(r<=low/high)return 0;
    if(r>=high/low)return 1;
    return r<1 ? (r*high-low)**2/(2*r*range**2) : 1-(high-r*low)**2/(2*r*range**2);
  };
  G.assault = function (from,to,n,boost) {
    const D=this.s.prov[to];
    const luck=()=>low+range*this.rnd(),base=this.forecast(from,to,n,'true'),roll=luck()/luck();
    const r=base*(boost?fieldBoost:1)*roll;
    // Record the actual inputs before settlement changes ownership, officers and fleet eligibility.
    const review={base,roll,field:!!boost,available:this.maxSend(from,to),report:this.s.prov[from].owner===this.s.player?this.report(to):null,home:this.s.prov[from].troops,
      officer:1+this.rules.starBonus*this.bonus(from,this.s.prov[from].owner).atk,
      ground:this.defMult(to)*this.rules.homeGround,naval:this.fleetActive(from,to),plan:this.planBonus(from,to).a};
    const settle=(a,d)=>Object.assign(this.settle(from,to,n,win,a,d),{review});
    // Keep the published capture odds. Sample casualties conditionally on
    // the actual battle roll, bounded by the force and required garrison.
    const win=r>1;
    const meanA=n*(win?.6/Math.pow(r,1.3):Math.min(.9,.45+.25*(1/r-1)));
    const meanD=D.troops*(win?.6:.5*Math.pow(r,1.3));
    if(this.scripted){
      const a=win?Math.min(n-1,Math.round(meanA)):Math.max(1,Math.min(n,Math.round(meanA)));
      const d=win?Math.ceil(meanD):Math.min(D.troops-1,Math.round(meanD));
      return settle(n-a,D.troops-d);
    }
    const survivors=(force,expected,min)=>Math.max(min,strength(force-W.poissonCount(expected*1000,this.rnd)/1000));
    return settle(survivors(n,meanA,win?1:0),survivors(D.troops,meanD,win?0:1));
  };
  /* the battle is over: aLeft attackers and dLeft defenders are still standing */
  G.settle = function (from, to, n, win, aLeft, dLeft) {
    const s = this.s, A = s.prov[from], D = s.prov[to], f = A.owner, df = D.owner;
    const lead = this.rides(from, n) ? this.gensAt(from, f) : [], guard = this.gensAt(to, df);
    const overrun = this.guile() && D.troops <= n * this.rules.raidShare, duped = this.trap(f, to) > 1, warlord = this.reader(from);
    const ev = { from: from, to: to, n: n, att: f, def: df, was: D.troops };
    A.troops=strength(A.troops-n); A.ready=Math.max(0,strength(A.ready-n));
    if (win) {
      aLeft=Math.min(n,Math.max(1,strength(aLeft))); let left=Math.min(D.troops,Math.max(0,strength(dLeft)));
      const back = this.adj[to].filter(x => s.prov[x].owner === df).sort((a, b) => s.prov[b].troops - s.prov[a].troops)[0];
      if (back && left > 0) s.prov[back].troops=strength(s.prov[back].troops+left); else left = 0;
      guard.forEach(g => {                             // defending generals fall back; with nowhere to go they are taken prisoner (a ruler always slips away)
        if (back && !(overrun && s.fac[df].ruler !== s.gens.indexOf(g) && !this.F[df].neutral && this.rnd() < .5)) g.at = back; else if (s.fac[df].ruler === s.gens.indexOf(g)) { g.at = to; }
        else if (this.F[df].neutral) { if (g.loyal <= 2) { g.fac = f; this.say(f, ['defect', 'g:' + s.gens.indexOf(g), 'f:' + f], 'general'); } else g.alive = false; }   // a beaten local lord serves the victor or retires
        else { g.held = f; this.say(f, ['captured', 'g:' + s.gens.indexOf(g), 'p:' + to], 'general'); }
      });
      const wasCapital = s.fac[df].capital === to;
      if(s.path?.grand)this.gain(f);
      D.owner = f; D.troops = aLeft; D.ready = 0; delete s.fx.fort[to];
      lead.forEach(g => { g.at = to; });
      ev.kind = 'win'; ev.aLoss=strength(n-aLeft); ev.dLoss=strength(ev.was-left);
      if (s.guile) delete s.guile.flags[to];
      if (this.guile() && this.isKingdom(df) && !wasCapital) {   // a capital loses half its treasury in afterCapture
        const loot = Math.floor(s.fac[df].gold * this.rules.plunder);
        if (loot > 0) { s.fac[df].gold -= loot; s.fac[f].gold += loot; ev.loot = loot; if (df === s.player || f === s.player) this.say(f, ['plundered', 'f:' + f, 'p:' + to, 'n:' + loot], 'capture'); }
      }
      this.say(f, ['took', 'f:' + f, 'p:' + to, 'f:' + df], 'capture');
      this.glory(lead);
      this.afterCapture(f, df, to, wasCapital);
    } else {
      aLeft=Math.max(0,Math.min(n,strength(aLeft))); dLeft=Math.min(D.troops,Math.max(1,strength(dLeft)));
      A.troops=strength(A.troops+aLeft); ev.kind='lose'; ev.aLoss=strength(n-aLeft); ev.dLoss=strength(ev.was-dLeft); D.troops = dLeft; D.ready = Math.min(D.ready, D.troops);
      if (duped) { const q = s.guile; q.wary[f] = Math.min(4, (q.wary[f] || 0) + 1); q.flags[to].seen[f] = s.turn + 3;
        this.say(f, warlord ? ['lured', 'g:' + s.gens.indexOf(warlord), 'p:' + to] : ['luredF', 'f:' + f, 'p:' + to], 'guile'); }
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
  // A full battle goes on after the duel: its winner's army fights with more heart (duelHeart).
  const duelHeart = W.duelHeart = 1.25, engaged = b => b.duel.won === 'tie' || !!b.melee;
  // The wider the margin of the duel, the more heart: 5% for each point of difference, 25% at most. A narrow loss can still be won back by the army.
  W.duelEdge = b => Math.min(duelHeart - 1, .05 * Math.abs(b.duel.score.A - b.duel.score.D));
  G.afterDuel = function (b) { const w = b.duel.won; if (w === 'A' || w === 'D') { b.melee = true; b['mod' + w] *= 1 + W.duelEdge(b); } return b; };
  G.has = function (list, skill) { return list.some(i => { const g = this.s.gens[i]; return g.alive && (g.skills || []).indexOf(skill) >= 0; }); };
  G.fight = function (from, to, n) {
    const s = this.s, A = s.prov[from], D = s.prov[to], f = A.owner, df = D.owner, ix = g => s.gens.indexOf(g);
    const gA = (this.rides(from, n) ? this.gensAt(from, f) : []).map(ix), gD = this.gensAt(to, df).map(ix);
    const b = { from: from, to: to, n: n, att: f, def: df, A: n, D: D.troops, A0: n, D0: D.troops, round: 0, gA: gA, gD: gD, modA: 1, modD: 1, log: [], over: null, peek: null, duel: {
      A:this.champion(gA),D:this.champion(gD),score:{A:0,D:0},passes:[],won:null,intent:this.duelIntent()
    } };
    const bonus = this.planBonus(from, to);
    b.modA = bonus.a; b.modD = bonus.d * this.trap(f, to) * (1 + this.relief(to, from) / Math.max(1, D.troops));
    if (this.guile()) { b.help = strength(this.relief(to, from)); if (f === s.player) b.report = this.report(to); b.duped = this.trap(f, to) > 1; }
    b.drums = false;b.arrows={A:2,D:2};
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
  // Resolve a challenge in four passes. A side with no named general
  // sends its field captain (null). No campaign state changes until conclude.
  const COUNTERS = {thrust:'feint',parry:'thrust',feint:'parry'};
  W.duelCounters=COUNTERS;
  G.champion = function (list) {
    const rating=i=>this.s.gens[i].atk+(this.has([i],'duel')?3:0);
    return list.reduce((best,i)=>best===null||rating(i)>rating(best)?i:best,null);
  };
  G.duelIntent = function () {
    return ['thrust','parry','feint'][Math.min(2,Math.floor(this.rnd()*3))];
  };
  G.duelPass = function (b, move) {
    const d=b.duel;
    if(b.over||d.won||!Object.hasOwn(COUNTERS,move))return null;
    const playerA=b.att===this.s.player;
    const A=playerA?move:d.intent,D=playerA?d.intent:move;
    const point=A===D?null:COUNTERS[A]===D?'A':'D';
    if(point)d.score[point]++;
    const pass={A,D,point};
    d.passes.push(pass);
    const diff=d.score.A-d.score.D,remaining=4-d.passes.length;
    if(!remaining || Math.abs(diff)>remaining){
      d.won=diff>0?'A':diff<0?'D':'tie';
      b.log.push({duel:d});
      if(d.won!=='tie'){ if(b.full)this.afterDuel(b); else b.over=d.won==='A'?'win':'lose'; }
    }else d.intent=this.duelIntent();
    return pass;
  };
  // Ranged fire attrits a formation until the infantry engage. Cover and
  // friendly troops in the line of fire reduce a volley after the advance.
  G.volleyHit = function (b,side,open) {
    if(b.over||!engaged(b))return 0;
    const other=side==='A'?'D':'A';
    const loss=Math.min(b[other]*.24,b[side]*(open?.104:.053));
    b[other]-=loss;return loss;
  };
  G.round = function (b, mine, drums) {                       // the player's tactic against the computer's; either side may be the player
    if (b.over || !engaged(b)) return b; const s = this.s, pA = b.att === s.player; let tA = pA ? mine : b.aiNext, tD = pA ? b.aiNext : mine;
    const foe = pA ? b.gD : b.gA;                      // a commander with insight sometimes answers what he sees coming
    if (!b.lure && !b.peek && this.has(foe, 'insight') && mine !== 'fire' && this.rnd() < 0.4) { const counter = Object.keys(BEATS).find(k => BEATS[k] === mine); if (pA) tD = counter; else tA = counter; }
    return this.clash(b, tA, tD, drums && !b.drums);
  };
  G.clash = function (b, tA, tD, drums) {
    if (b.over || !engaged(b)) return b;
    const p = this.power(b), r = p.a / p.d, luck = () => 0.9 + 0.2 * this.rnd(); let dealA = 1, dealD = 1, lossA, lossD; b.round++;
    if (tA === 'fire') b.fireA = false; if (tD === 'fire') b.fireD = false;
    if (tA !== 'fire' && tD !== 'fire') { if (BEATS[tA] === tD) { dealA = 1.6; dealD = 0.5; } else if (BEATS[tD] === tA) { dealA = 0.5; dealD = 1.6; } }
    // A feigned retreat is committed once per battle. The wings spring
    // only on pursuers. A disciplined line leaves the center exposed.
    let lureResult;
    if(b.lure){
      const ours=b.att===this.s.player,trap=(ours?tD:tA)==='charge';
      lureResult=b.lureOutcome=trap?'caught':'waited';b.lure=false;
      dealA=ours===trap?(trap?2.12:1.24):(trap?.36:.65);
      dealD=ours===trap?(trap?.36:.65):(trap?2.12:1.24);
    }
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
    if(lureResult){
      const exchange=b.log.at(-1);exchange.lure=lureResult;
      exchange.edge=((lureResult==='caught')===(b.att===this.s.player))?1:-1;
    }
    // A returning column belongs to chapter 93 only, including auto-resolution.
    if(b.ambush){
      b.ambush=false;
      b.reserves=tA==='flank'?'blocked':'arrived';
      if(b.reserves==='arrived'){b.D+=2;b.D0+=2;}
    }
    const q = this.power(b);
    if (b.D <= 0.3 * b.D0 || b.D < 0.5) b.over = 'win'; else if (b.A <= 0.35 * b.A0 || b.A < 0.5) b.over = 'lose'; else if (b.round >= 3) b.over = q.a > q.d ? 'win' : 'lose';
    if (!b.over) { b.aiNext = this.aiTactic(b, b.att === this.s.player ? 'D' : 'A'); this.setPeek(b); }
    return b;
  };
  G.auto = function (b) {
    while (!b.over && !b.duel.won) this.duelPass(b, this.duelIntent());
    if(!b.over&&b.lure)this.round(b,'flank',false);
    while (!b.over) this.clash(b, b.att === this.s.player ? this.aiTactic(b, 'A') : b.aiNext, b.att === this.s.player ? b.aiNext : this.aiTactic(b, 'D')); return b; };
  G.quit = function (b) { if (b.over) return b; if (b.att === this.s.player) { b.A *= 0.9; b.over = 'lose'; } else { b.over = 'win'; b.yield = true; } return b; };   // the attacker pulls back, or the defender gives up the town to save the army
  G.conclude = function (b) {
    if(b.campaignField)return this.finishField(b);
    if (!b.over || b.settled) return null;
    b.settled=true;
    const single=!b.melee&&(b.duel.won==='A'||b.duel.won==='D');
    const left=b.over==='win'&&!single ? b.D*(b.yield?.95:.7) : b.D;
    return this.settle(b.from,b.to,b.n,b.over==='win',b.A,left);
  };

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
    else if (card === 'levy') { p.troops=strength(p.troops+3); p.ready=strength(p.ready+3); }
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
  G.canBribe = function (f, g) { return g.alive && !g.away && g.fac !== f && (g.held === f || (!g.held && this.touches(f, g.at))) && (g.asked ?? -9) + 4 <= this.s.turn; };
  G.bribe = function (f, gi) {
    const s = this.s, g = s.gens[gi], cost = this.bribeCost(g);
    if (!this.canBribe(f, g) || !this.bribeOdds(f,g) || s.fac[f].gold < cost) return null;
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
    if (this.secured(f)||!this.F[p.owner].neutral || !this.touches(f, id) || s.fac[f].gold < cost) return false;
    if(s.path?.grand)this.gain(f);
    const old = p.owner; s.fac[f].gold -= cost; p.owner = f; p.ready = 0;
    this.gensAt(id, old).forEach(g => { g.fac = f; }); this.say(f, ['tribute', 'p:' + id, 'f:' + f], 'capture');
    if (!this.owned(old).length) s.fac[old].alive = false;
    this.checkGoals();this.checkOver(); return true;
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
  G.addTroops = function (id, n) { const p = this.s.prov[id]; p.troops = Math.max(1, strength(p.troops + n)); p.ready = Math.min(p.ready, p.troops); };
  /* a new season: the old die, the young arrive, pacts run out, and history knocks */
  G.newSeason = function () {
    const s = this.s, year = this.year(), season = s.turn % 4, gs = this.scn.generals || [];
    gs.forEach((d, i) => {
      const g = s.gens[i];
      if (g.alive && !g.away && d.died !== undefined && d.id!==s.path?.hero && (year > d.died || (year === d.died && season >= (d.diedIn || 0)))) { this.say(g.fac, ['died', 'g:' + i], 'life'); this.kill(i); }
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
    if(s.path?.grand){ const mine=this.owned(s.player).length; if(mine>=Math.ceil(this.ids.length*this.rules.grandShare))return s.over={won:true,m:[mine===this.ids.length?'united':'youHold']}; }
    if (!s.fac[s.player].alive) s.over = { won: false, m: ['gone', 'f:' + s.player] };
    else if (ks.length === 1&&!s.path?.grand) s.over = { won: true, m: ['allFallen'] };
    else if(s.path?.grand){
      // In the grand campaign a rival wins by growing too large, so it has to be watched and checked.
      const limit=Math.ceil(this.ids.length*this.rules.rivalShare);
      if(this.rules.rivalShare)ks.forEach(k => { if (!s.over && k !== s.player && this.owned(k).length >= limit) s.over = { won: false, m: ['theyHold', 'f:' + k] }; });
    }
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
    this.run = { from: s.log.at(-1), shown: [], order: this.scn.factions.map(f => f.id).filter(id => id !== s.player), oi: 0, todo: null, ti: 0, fight: !!(opts && opts.fight) };
    return this.resume();
  };
  G.resume = function () {
    const s = this.s, R = this.run;
    while (R.oi < R.order.length) {
      const f = R.order[R.oi];
      if (!s.fac[f].alive || s.over) { R.oi++; R.todo = null; continue; }
      if (this.F[f].neutral) { if (s.turn % this.rules.neutralGrowEvery === 0) this.owned(f).forEach(id => { const p = s.prov[id]; if (p.troops < p.start + 2) p.troops=strength(p.troops+1); }); R.oi++; continue; }
      if (!R.todo) { this.startTurn(f); R.todo = this.aiPlan(f); R.ti = 0; }
      while (R.ti < R.todo.length && !s.over) { const res = this.aiAct(f, R.todo[R.ti++], R); if (res) return { paused: true, battle: res.b, marches: R.shown.splice(0) }; }
      R.todo = null; R.oi++;
    }
    for(const order of s.acts||[]){
      if(order.kind==='guard'&&order.turn===s.turn)order.held=this.owns(s.player,order.to);
    }
    if (!s.over) { s.turn++; this.newSeason(); if (s.fac[s.player].alive) this.startTurn(s.player); this.checkOver(); }
    this.run = null; return { log: s.log.slice(s.log.indexOf(R.from)+1), marches: R.shown };
  };

  /* ---- the computer's kingdoms ---- */
  G.threat = function (id, f, skip) {
    let m = 0;
    this.adj[id].forEach(x => { const o = this.s.prov[x]; if (o.owner !== f && x !== skip && this.isKingdom(o.owner) && !this.pact(f, o.owner)) m = Math.max(m, f === this.s.player ? this.known(x) : this.believed(f, x)); });
    return m;
  };
  /* A computer kingdom's season: aiPlan does its dealings and recruiting and lists its provinces; aiAct moves one of them. */
  G.ai = function (f, shown) { const R = { shown: shown }; for (const id of this.aiPlan(f)) { if (this.s.over) return; this.aiAct(f, id, R); } };
  G.aiPlan = function (f) {
    this.lookOver(f);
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
      const v = this.forecast(id, t, Math.max(1, Math.min(s.prov[id].troops - 1, this.command(id))), 'rival') + this.P[t].income * 0.05 + this.rnd() * 0.1;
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
    const s = this.s, lead = this.lead, shown = R.shown, me = s.player;
    const p = s.prov[id], full = this.secured(f), tally = s.guile?.raids;
    const raids = this.guile() && this.isKingdom(f) ? this.rules.raids - (tally[f]?.t === s.turn ? tally[f].n : 0) : 0;
    if (p.owner !== f || full && raids <= 0) return null;
    const targets = this.adj[id].filter(x => s.prov[x].owner !== f);
    if (!this.adj[id].some(x => s.prov[x].owner !== f && !this.pact(f, s.prov[x].owner)) && targets.length) return null;   // only friends next door: stand guard
    if (!targets.length) {             // a rear province: walk towards the nearest front
      if (full) return null;
      const step = this.towardFront(id, f), n = this.maxSend(id);
      if (step && n > 0) this.march(id, step, n);
      return null;
    }
    let best = null, bv = -1e9, bn = 0, raid = false, feared = null;
    targets.forEach(t => {
      const o = s.prov[t].owner, keep = Math.max(1, Math.ceil(this.threat(id, f, t) * 0.4));
      const n = strength(Math.min(this.maxSend(id, t), p.troops - keep));
      if (n < 1 || this.pact(f, o)) return;
      if (o === me && s.fx.empty[t] === s.turn) return;
      // Beyond his one conquest a season, a rival still raids any city of yours that looks nearly empty.
      const weak = o === me && this.believed(f, t) <= n * this.rules.raidShare;
      if (full && !weak) return;
      const need = this.F[o].neutral ? this.rules.lordCaution : this.rules.aiCaution, r = this.forecast(id, t, n, 'rival');
      if (r < need) {                  // he would have come, had he known
        if (o === me && this.flag(t)?.kind === 'many' && !this.seenBy(t, f) && this.forecast(id, t, n, 'true') >= need) feared = t;
        return;
      }
      const v = this.P[t].income * 2 + (s.fac[o].capital === t ? 6 : 0) + (o === lead && o !== f ? 2 : 0) + Math.min(r, 3) + this.rnd();
      if (v > bv) { bv = v; best = t; bn = n; raid = full && weak; }
    });
    if (feared && this.flag(feared).feared !== s.turn) {
      this.flag(feared).feared = s.turn; const g = this.reader(id);
      this.say(f, g ? ['feared', 'g:' + s.gens.indexOf(g), 'p:' + feared] : ['fearedF', 'f:' + f, 'p:' + feared], 'guile');
    }
    if (best) {                        // an attack on the player is a battle the player fights
      if (raid) tally[f] = { t: s.turn, n: (tally[f]?.t === s.turn ? tally[f].n : 0) + 1 };
      const ev = this.march(id, best, bn, { raid, fight: !!R.fight && s.prov[best].owner === me });
      if (ev && ev.kind === 'battle') return ev; if (ev && shown) shown.push(ev);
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
