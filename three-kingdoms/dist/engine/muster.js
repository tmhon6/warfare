/* The last step of the zoom: outside the south gate, among your own men. The same field as a battle, with no enemy on it.
   You walk your general along the ranks, meet another officer of the city, have the men drill or follow you, and pull
   back out to the street. Nothing here changes the campaign. */
(function (W) {
  'use strict';
  if (!W.FrayView) return;
  const $ = id => document.getElementById(id), { PI, hypot, atan2, max, sin } = Math, L = (en, ko) => W.ui === 'ko' ? ko : en;
  // Anyone's army will do as the other side of a battle that is never fought.
  const stranger = (game, id) => game.ids.find(x => x !== id && game.s.prov[x].owner !== game.s.player);
  W.canMuster = (game, id) => !!(window.THREE && W.BattleField && id && game?.s.prov[id]?.owner === game.s.player && game.s.prov[id].troops >= 1.5 && stranger(game, id));
  class Muster extends W.FrayView {
    constructor(game, id, then, modal, sound) { const b = game.fight(stranger(game, id), id, 1); b.defence = true; super(game, b, then, modal, sound); }
    mount(modal, sound) {
      const f = this.fray, h = f.heroes, second = f.army[0].officers[0] ?? null; this.muster = true; this.fac = [this.fac[0], this.fac[0]];
      f.units = f.units.filter(u => !u.side); f.minds = [null, null]; f.judge = () => {}; f.army[1].hero = second; f.army[1].officers = []; this.actors.forEach(a => { a.away = false; });
      Object.assign(h.me, { x: -10, z: 3, yaw: PI }); Object.assign(h.foe, { x: second === null ? 999 : -14.5, z: second === null ? 0 : -3.6, yaw: 0, out: true, side: 0 }); Object.assign(this.actors[0], { x: -10, z: 3, yaw: PI }); Object.assign(this.actors[1], { x: h.foe.x, z: h.foe.z, yaw: 0, away: second === null });
      for (const u of f.units) { u.x += 1.5; u.home = { x: u.x, z: u.z }; for (const m of u.figs) m.x += 1.5; } this.zoom = .62; this.goal = 0; this.phase = 'play'; this.drill = 0; this.first = false; this.taught = true;
      super.mount(modal, sound); this.box.classList.add('muster'); this.box.querySelector('.frayDay h2').textContent = L('Before ', '') + W.nm(this.game.P[this.b.to]) + L('', ' 성문 앞');
      this.say(L('These are your men. Walk among them.', '아군이 도열해 있습니다. 병사들 사이를 걸어 보세요.'), 3.2);
    }
    get person() { return this.low; }
    get over() { return false; }
    lens(to) { if (to > .72) return this.leave(); super.lens(Math.min(to, .6)); }
    leave() { if (this.closed) return; const then = this.then; this.close(); then?.(); }
    paint() {
      this.box.dataset.view = 'fight'; if (this.painted === 'walk') return; this.painted = 'walk'; const key = (act, name) => '<button type="button" data-act="' + act + '">' + name + '</button>';
      this.panel.innerHTML = '<div class="fightPad"><div class="padSide"><div class="padStick" role="group" aria-label="' + L('Move', '이동') + '"><i></i></div></div><div class="shouts walkKeys">' + key('musterFollow', L('Walk with me', '나를 따르라')) + key('musterStand', L('Back in line', '제자리로')) + key('musterDrill', L('Drill', '훈련')) + '<button type="button" class="gold" data-act="musterOut">' + L('Back to the city', '성으로 돌아가기') + '</button></div></div>';
      this.pad = this.panel.querySelector('.padStick'); const on = (n, f) => this.pad.addEventListener(n, f, { signal: this.events.signal }); on('pointerdown', e => { e.preventDefault(); const r = this.pad.getBoundingClientRect(); this.grab(e, this.pad, { x: r.left + r.width / 2, y: r.top + r.height / 2 }); }); on('pointermove', e => this.slide(e)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(n, e => this.drop(e)); this.size();
    }
    // Nobody to strike here: a tap on the field is only a tap.
    send() {}
    act(a) {
      if (a === 'frayOut' || a === 'musterOut' || a === 'frayPause') return this.leave(); const f = this.fray;
      if (a === 'frayHelp') return this.say(L('Drag the stick to walk. Zoom out to go back to the city.', '왼쪽 스틱으로 걷고, 축소하면 성으로 돌아갑니다.'), 3.4);
      if (a === 'musterFollow') { f.army[0].way = this.az; for (const u of f.units) f.command(u, { type: 'follow' }); W.play('march'); this.cry(L('With me!', '나를 따르라!'), .9); }
      if (a === 'musterStand') { for (const u of f.units) f.command(u, { type: 'move', x: u.home.x, z: u.home.z }); W.play('drums'); this.cry(L('In line!', '제자리로!'), .9); }
      if (a === 'musterDrill') { this.drill = 5.4; W.play('drums'); this.cry(L('Thrust!', '찔러!'), .9); }
    }
    pause() {}
    change() { if (this.low && !this.settled) { this.settled = true; this.az = PI; } this.clear(); this.painted = null; this.paint(); }
    tick(real) {
      super.tick(real); const f = this.fray, h = f.me; for (const u of f.units) if (u.state === 'stand' && u.order.type === 'hold' && hypot(u.x - u.home.x, u.z - u.home.z) < 1.4) u.yaw = 0;
      if (this.drill > 0) { const was = this.drill; this.drill -= real; const k = max(0, sin((5.4 - this.drill) * 3.5)) ** 2; for (const u of f.units) { u.level = u.kind === 'horse' ? 0 : 1; for (const m of u.figs) m.attack = k; } if (Math.floor(was / 1.8) !== Math.floor(this.drill / 1.8)) W.play('steel'); }
      const o = f.foe, g = this.gen(1); if (g && o.x < 900) { const d = hypot(o.x - h.x, o.z - h.z); if (d < 4) { o.yaw = atan2(h.z - o.z, h.x - o.x); if (!this.met && this.lineLife <= .2) { this.met = true; const bio = W.officerNote?.(g); this.say(this.nm(1) + (bio ? ': ' + bio : ''), 4.6, 'good'); } } else if (d > 8) this.met = false; }
    }
  }
  W.openMuster = (game, id, then, modal, sound) => { try { return new Muster(game, id, then, modal, sound); } catch (err) { console.warn('No walk without 3D', err); return null; } };
})(window.WARFARE);
