// Run with Node 18+ from this directory. No downloads or browser required.
const assert = require('node:assert/strict');
global.window = global;
for (const path of ['engine/tongues','engine/core', 'scenarios/three-kingdoms', 'engine/roster', 'engine/namesakes',
                    'engine/simplified', 'engine/names', 'engine/chronicle', 'engine/historyPlay']) {
  require('./dist/' + path + '.js');
}
const W = global.WARFARE;
const names = new Set(W.castIndex.map(row => row[1][2]));
let battles = 0, marches = 0;
for (const ui of ['en', 'ko']) {
  for (const script of ['zh','hangul','hanja','hanzi','ko','ja','kanji','vi','th','thl']) {
    W.ui = ui;
    W.lang = script;
    const replay = W.historicalCampaign();
    assert.equal(replay.series.length, 47);
    assert.equal(new Set(replay.series.map(turn => turn.id)).size, 47);
    replay.series.forEach((turn, i) => {
      replay.seek(i);
      assert(!replay.route().includes('undefined'));
      assert.equal(Object.keys(turn.owners).length, 35);
      for (const [city, owner] of Object.entries(turn.owners)) {
        assert(replay.game.F[owner]);
        assert.equal(replay.game.s.prov[city].owner, owner);
      }
      const order = W.storyOrder(replay, i);
      for (const key of order.people) assert(names.has(key), key);
      if (order.battle) {
        for (let r = 0; r < 3; ++r) order.round();
        assert.equal(order.event.kind, order.loss ? 'lose' : 'win', turn.title);
        const snapshot = JSON.stringify(replay.game.s);
        for (const tactic of ['charge', 'hold', 'flank']) {
          const alt = W.storyOrder(replay,i);
          for (let r = 0; r < 3; ++r) alt.round(tactic);
          assert(alt.event && alt.battle.settled);
          assert.equal(JSON.stringify(replay.game.s),snapshot);
        }
        battles++;
      } else if (order.move) {
        order.move();
        assert.equal(order.event.kind, 'move');
        marches++;
      }
    });
    assert.equal(replay.game.owned('jin').length, 35);
    replay.seek(0);
    assert.equal(replay.game.owned('free').length, 35);
  }
}
console.log('47 events, ' + battles/20 + ' battles, ' + marches/20 +
            ' marches, 2 interfaces, 10 name styles and isolated tactical choices passed.');
