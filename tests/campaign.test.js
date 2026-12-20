'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../engine/core.js');
require('../scenarios/three-kingdoms.js');

const scenario = W.scenarios['three-kingdoms'];
const campaign = (side = 'shu', year = '219', random = () => .5) =>
  new W.Game(scenario, side, null, random, year);
const reload = g => new W.Game(scenario, null, JSON.parse(JSON.stringify(g.s)), g.rnd);
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-10, x + ' ≠ ' + y);

function season(g) {
  let result = g.endTurn({ fight: true });
  while (result.paused) {
    const battle = result.battle;
    assert.equal(battle.def, g.s.player);
    g.auto(battle);
    assert.ok(battle.over && battle.round <= 3);
    g.conclude(battle);
    result = g.resume();
  }
  for (const id of [...g.s.pending]) g.choose(id, 0);
  while (g.s.offers.length) g.answer(0, true);
}

for (const start of ['208', '219', '228']) {
  for (const side of ['wei', 'shu', 'wu']) {
    test(side + ' ' + start + ' can use its signature strategy and play two years or finish', () => {
      const g = campaign(side, start);
      assert.equal(g.year(), +start);
      assert.equal(g.s.player, side);
      assert.ok(g.adopt(g.F[side].plan));
      const eligible = g.owned(side).some(a => g.maxSend(a) && g.adj[a].some(b =>
        !g.owns(side, b) && !g.pact(side, g.s.prov[b].owner) && g.planBonus(a, b).a > 1));
      assert.ok(eligible, 'No legal opening attack receives the bonus');
      for (let i = 1; i <= 8 && !g.s.over; i++) {
        if (g.plans().length) assert.ok(g.adopt('treasury'));
        season(g);
        if (!g.s.over) assert.equal(g.s.turn, i);
        for (const p of Object.values(g.s.prov)) {
          assert.ok(Number.isInteger(p.troops) && p.troops >= 1);
          assert.ok(p.ready >= 0 && p.ready <= p.troops);
        }
      }
      for (const e of g.s.log) assert.ok(g.text(e.m));
    });
  }
}

test('v3 saves without edicts resume, and reloading cannot double the treasury payout', () => {
  const original = campaign();
  assert.equal(original.s.v, 3);
  delete original.s.edict;
  const g = reload(original), gold = g.s.fac.shu.gold;
  assert.equal(g.adopt('fleet'), false);
  assert.ok(g.adopt('treasury'));
  const saved = reload(g);
  assert.equal(saved.plan(), 'treasury');
  assert.equal(saved.adopt('treasury'), false);
  assert.equal(saved.s.fac.shu.gold, gold + 10);
  for (let i = 1; i <= 3; i++) {
    season(saved);
    assert.equal(saved.plan(), 'treasury');
    assert.deepEqual(saved.plans(), []);
  }
  season(saved);
  assert.equal(saved.plan(), null);
  assert.ok(saved.adopt('walls'));
  // The AI can capture the original border towns over winter.
  const home = saved.owned('shu').find(a => saved.adj[a].some(b => !saved.owns('shu', b)));
  const rival = saved.adj[home].find(b => !saved.owns('shu', b));
  assert.equal(saved.fight(rival, home, 1).modD, 1.2);
  assert.equal(saved.fight(home, rival, 1).modD, 1);
});

test('signature bonuses apply on the right terrain and only to the player', () => {
  for (const [side, year, from, to, plainFrom, plainTo] of [
    ['wei', '219', 'changan', 'hanzhong', 'hefei', 'jianye'],
    ['wu', '219', 'jianye', 'xiapi', 'nanhai', 'jiaozhi'],
    ['shu', '219', 'hanzhong', 'changan', 'jiangling', 'xiangyang'],
    ['shu', '208', 'jiangxia', 'xiangyang']
  ]) {
    const g = campaign(side, year);
    const before = g.forecast(from, to, 2);
    assert.ok(g.adopt(g.F[side].plan));
    close(g.forecast(from, to, 2), 1.25 * before);
    assert.equal(g.fight(from, to, 2).modA, 1.25);
    assert.equal(g.fight(to, from, 2).modA, 1);
    if (plainFrom) assert.equal(g.fight(plainFrom, plainTo, 2).modA, 1);
  }
});

test('the forecast counts generals only at the half-army threshold', () => {
  const g = campaign();
  g.adopt('passes');
  for (const n of [3, 4, 7]) {
    const { b } = g.march('hanzhong', 'changan', n, { fight: true });
    assert.equal(b.gA.length > 0, n >= 4);
    const power = g.power(b);
    close(g.forecast(b.from, b.to, n), power.a / power.d);
  }
});

test('scouts reveal a binding first move even against an enemy with Insight', () => {
  const g = campaign('wei', '228', () => 0);
  assert.ok(g.adopt('scouts'));
  const b = g.fight('changan', 'hanzhong', 5);
  assert.ok(g.has(b.gD, 'insight'));
  const seen = b.peek;
  assert.ok(seen && seen === b.aiNext);
  g.round(b, 'charge');
  assert.equal(b.log[0].tD, seen);
  assert.equal(b.peek, null);
});

test('drums amplify both losses once per battle', () => {
  const g = campaign();
  const clash = drums => g.round(g.fight('hanzhong', 'changan', 7), 'hold', drums);
  const normal = clash(false), loud = clash(true);
  for (const key of ['lossA', 'lossD']) close(loud.log[0][key], 1.6 * normal.log[0][key]);
  g.round(loud, 'hold', true);
  assert.equal(loud.log[1].drums, false);
  assert.equal(clash(true).log[0].drums, true);
});

test('a pact blocks an attack without spending any troops', () => {
  const g = campaign();
  const before = JSON.stringify(g.s);
  assert.equal(g.march('jiangling', 'jiangxia', 5, { fight: true }).kind, 'pact');
  assert.equal(JSON.stringify(g.s), before);
  assert.ok(g.breakPact('shu', 'wu'));
  assert.ok(g.blocked('shu', 'wu'));
  assert.equal(g.march('jiangling', 'jiangxia', 5, { fight: true }).kind, 'battle');
});

test('taking the required share ends the game for either side and stops the council', () => {
  for (const winner of ['shu', 'wei']) {
    const g = campaign();
    const need = Math.ceil(g.ids.length * g.rules.winShare);
    for (const id of g.ids.filter(id => !g.owns(winner, id))) {
      if (g.s.over) break;
      g.setOwner(id, winner, 2);
    }
    assert.equal(g.owned(winner).length, need);
    assert.equal(g.s.over.won, winner === 'shu');
    assert.deepEqual(g.plans(), []);
    assert.deepEqual(reload(g).s.over, g.s.over);
  }
});
