/* The battlefield of three wings: an ink field seen from behind your own line, and the orders under it.
   wings.js decides everything. This file only shows it, so skipping or closing an animation never changes a result. */
(function (W) {
  'use strict';
  const L = (en, ko) => W.ui === 'ko' ? ko : en, $ = id => document.getElementById(id), icon = W.icon;
  const esc = x => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'), num = n => Math.round(n * 1000).toLocaleString('en-US'), near = n => (Math.max(1, Math.round(n * 2)) * 500).toLocaleString('en-US');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2, mix = (a, b, k) => a + (b - a) * k;
  const lanes = () => [L('Left', '좌익'), L('Centre', '중군'), L('Right', '우익')];
  const ORDER = { attack: ['charge', 'Attack', '공격'], hold: ['hold', 'Hold', '방어'], lure: ['flank', 'Lure', '유인'] };
  const orderName = o => L(ORDER[o][1], ORDER[o][2]);
  const groundName = g => ({ open: L('Open ground', '평지'), hill: L('Hill', '언덕'), wood: L('Wood', '숲'), ford: L('Ford', '여울') })[g];
  const groundTip = g => ({ open: L('attacks hit harder', '공격이 강해짐'), hill: L('holding is stronger', '방어가 강해짐'), wood: L('traps hit harder', '유인이 강해짐'), ford: L('attacks are weaker', '공격이 약해짐') })[g];
  const nature = k => ({ bold: L('Bold. He attacks, and seldom hides what he means to do.', '맹장형. 공격을 즐기고 속내를 잘 숨기지 않습니다.'), wary: L('Cautious. He holds his ground and keeps a deep reserve.', '신중형. 자리를 지키고 예비대를 두텁게 둡니다.'),
    sly: L('Cunning. Expect traps, and do not trust what you see.', '지략형. 함정에 주의하고 보이는 것을 믿지 마세요.'), plain: L('Steady. He attacks where he is stronger.', '침착형. 우세한 곳을 공격합니다.') })[k];

  /* ---- little ink figures, drawn once per side and stamped ---- */
  function sheet(color, enemy) {
    const S = 4, make = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w * S; c.height = h * S; const x = c.getContext('2d'); x.scale(S, S); x.lineCap = x.lineJoin = 'round'; paint(x); c.w = w; c.h = h; return c; };
    const ink = '#1d1712', skin = '#f0dcb8', steel = '#d9d6cb';
    const man = kind => make(16, 24, x => {
      x.translate(8, 23); x.strokeStyle = ink; x.lineWidth = 1.5;
      x.beginPath(); x.moveTo(-1.6, -6); x.lineTo(-2.4, 0); x.moveTo(1.6, -6); x.lineTo(2.6, 0); x.stroke();
      x.beginPath(); x.moveTo(-3.1, -13.6); x.quadraticCurveTo(0, -15, 3.1, -13.6); x.lineTo(4.1, -4.8); x.quadraticCurveTo(0, -3.4, -4.1, -4.8); x.closePath();
      x.fillStyle = color; x.fill(); x.lineWidth = 1; x.stroke();
      x.lineWidth = .7; x.beginPath(); x.moveTo(-3.6, -9.2); x.lineTo(3.6, -9.2); x.moveTo(0, -14); x.lineTo(0, -4.6); x.stroke();
      x.beginPath(); x.arc(0, -16.4, 2.5, 0, 7); x.fillStyle = skin; x.fill(); x.lineWidth = .9; x.stroke();
      x.beginPath(); x.arc(0, -17, 2.8, Math.PI, 0); x.closePath(); x.fillStyle = ink; x.fill(); x.beginPath(); x.moveTo(0, -19.5); x.lineTo(.6, -22); x.lineWidth = 1.1; x.stroke();
      if (kind === 'shield') { x.beginPath(); x.moveTo(-5.4, -12.6); x.lineTo(.2, -12.6); x.lineTo(.2, -6.4); x.lineTo(-2.6, -3.8); x.lineTo(-5.4, -6.4); x.closePath(); x.fillStyle = enemy ? '#6d3b2a' : '#e8d6a6'; x.fill(); x.lineWidth = 1; x.stroke(); }
      else { x.lineWidth = 1.05; x.beginPath(); x.moveTo(4.6, -1); x.lineTo(5.4, -20); x.stroke(); x.beginPath(); x.moveTo(5.4, -23); x.lineTo(6.6, -19.4); x.lineTo(4.4, -19.4); x.closePath(); x.fillStyle = steel; x.fill(); x.lineWidth = .6; x.stroke(); }
    });
    const rider = make(44, 44, x => {
      x.translate(22, 42); x.strokeStyle = ink; x.fillStyle = enemy ? '#3a302b' : '#efe5d0'; x.lineWidth = 1.4;
      x.beginPath(); for (const [a, b, c] of [[-8, -12, -10], [-5, -12, -4], [6, -12, 5], [9, -13, 11]]) { x.moveTo(a, b); x.lineTo(c, 0); } x.lineWidth = 2.2; x.stroke(); x.lineWidth = 1.2;
      x.beginPath(); x.moveTo(-11, -16); x.quadraticCurveTo(-12, -22, -4, -21); x.quadraticCurveTo(4, -20, 8, -22); x.quadraticCurveTo(11, -28, 14, -31); x.lineTo(19, -26.5); x.lineTo(17.6, -24); x.lineTo(14, -25); x.quadraticCurveTo(13, -16, 9, -12); x.quadraticCurveTo(0, -9.6, -9, -11.4); x.closePath(); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(-11, -18); x.quadraticCurveTo(-17, -16, -16, -7); x.lineWidth = 2; x.stroke();
      x.beginPath(); x.moveTo(8, -23); x.quadraticCurveTo(9, -29, 13, -31.4); x.lineWidth = 2.4; x.stroke();
      x.beginPath(); x.moveTo(-4, -21); x.quadraticCurveTo(-12, -26, -11, -33); x.lineTo(-3, -33); x.closePath(); x.fillStyle = enemy ? '#7d2b1d' : '#a3302a'; x.fill(); x.lineWidth = 1; x.stroke();
      x.beginPath(); x.moveTo(-3.6, -33); x.lineTo(3.4, -33); x.lineTo(4.4, -20); x.lineTo(-4.4, -20); x.closePath(); x.fillStyle = color; x.fill(); x.stroke();
      x.beginPath(); x.arc(0, -36, 2.9, 0, 7); x.fillStyle = skin; x.fill(); x.stroke(); x.beginPath(); x.arc(0, -36.8, 3.3, Math.PI, 0); x.closePath(); x.fillStyle = '#c89b3c'; x.fill(); x.stroke();
      x.beginPath(); x.moveTo(0, -40); x.quadraticCurveTo(-5, -42, -8, -38); x.strokeStyle = '#b3392b'; x.lineWidth = 1.8; x.stroke(); x.strokeStyle = ink;
      x.beginPath(); x.moveTo(-6, -17); x.lineTo(17, -40); x.lineWidth = 1.4; x.stroke(); x.beginPath(); x.moveTo(17, -40); x.quadraticCurveTo(22, -39, 20.6, -33.6); x.quadraticCurveTo(18, -36, 15.4, -38.2); x.closePath(); x.fillStyle = steel; x.fill(); x.lineWidth = .8; x.stroke();
    });
    return { men: [man('spear'), man('spear'), man('shield')], rider };
  }

  class WingView {
    constructor(game, b, then, modal, sound) {
      this.game = game; this.b = b; this.then = then; this.mineA = b.att === game.s.player;
      this.w = new W.Wings(game, b); this.phase = 'form'; this.orders = ['hold', 'hold', 'hold']; this.commit = null; this.fire = null; this.decoy = null;
      this.sides = [this.w.me, this.w.foe]; this.fac = this.sides.map(s => game.F[s === 'A' ? b.att : b.def]);
      this.start = this.sides.map(s => this.w.count(s)); this.shown = this.start.slice();
      this.leads = this.w[this.w.me].wings.map(x => x.lead); this.said = [];
      this.reduced = matchMedia('(prefers-reduced-motion:reduce)').matches; this.bits = []; this.words = []; this.shafts = []; this.clock = 0;
      this.mount(modal, sound);
    }
    nm(i) { return i === null || i === undefined ? L('Captain', '부장') : esc(W.nm(this.game.s.gens[i])); }
    face(i, f) { const g = i === null || i === undefined ? null : this.game.s.gens[i]; return (g && W.campaign.face(g)) || W.insignia(f); }
    mount(modal, sound) {
      const { b, game: g } = this, place = esc(W.nm(g.P[b.to]));
      const army = (f, k) => '<div class="army side' + k + '" style="--c:' + f.color + '">' + W.insignia(f) + '<div><div class="strength"><span>' + W.factionMark(f) + '<span class="placeName">' + esc(W.nm(f)) + '</span></span><b id="n' + k + '">' + num(this.start[k]) + '</b></div><div class="power"><i id="power' + k + '"></i></div></div></div>';
      $('modal').dataset.lock = '1'; $('modal').classList.add('theatre'); $('game').inert = $('home').inert = true;
      modal('<div class="warhead">' + army(this.fac[0], 0) + '<div class="place"><h2>' + (this.mineA ? L('Battle of ' + place, place + ' 전투') : L('Defence of ' + place, place + ' 수성전')) + '</h2></div>' + army(this.fac[1], 1) + '<div class="camButtons">' + sound() + (W.screenButton?.() || '') + '</div><button type="button" class="fieldContext" data-act="wingHelp">' + L('Help', '도움말') + '</button></div>' +
        '<div class="stage wingStage"><canvas id="wingField" aria-hidden="true"></canvas><div id="wingTags"></div></div><div id="command" class="wingOrders"></div>');
      this.box = $('box'); this.cv = $('wingField'); this.c = this.cv.getContext('2d'); this.art = [sheet(this.fac[0].color, false), sheet(this.fac[1].color, true)];
      W.markNames?.(this.box.querySelector('.warhead'));
      this.observer = new ResizeObserver(() => this.size()); this.observer.observe(this.box.querySelector('.stage'));
      this.stageTap = e => { if (this.phase === 'play') this.fast = true; }; this.cv.addEventListener('pointerdown', this.stageTap);
      this.loop = this.loop.bind(this); this.size(); this.muster(); this.paint(); this.raf = requestAnimationFrame(this.loop);
    }

    /* ---- the panel ---- */
    paint() { this.tags(); ({ form: () => this.paintForm(), orders: () => this.paintOrders(), play: () => this.paintPlay(), done: () => this.paintDone() })[this.phase](); W.markNames?.($('command')); W.markNames?.($('wingTags'));
      // Keep the panel one height for the whole battle, so the field never jumps under the armies.
      const el = $('command'), wide = innerWidth; if (this.wide !== wide) { this.wide = wide; this.tall = 0; el.style.minHeight = ''; } this.tall = Math.max(this.tall || 0, el.offsetHeight); el.style.minHeight = this.tall + 'px'; }
    tags() {
      const w = this.w, mine = w[w.me], his = w[w.foe], names = lanes();
      const tell = i => { const q = w.tell?.[i]; if (this.phase !== 'orders' || !q) return ''; const sly = w.wits === 'sly' && !q.sure;
        return '<em class="tell ' + q.order + (sly ? ' sly' : '') + '">' + icon(ORDER[q.order][0]) + (q.sure ? L('Will ', '확실 · ') : sly ? L('Seems to ', '겉보기 · ') : L('Likely to ', '예상 · ')) + L(ORDER[q.order][1].toLowerCase(), ORDER[q.order][2]) + '</em>'; };
      $('wingTags').innerHTML = [0, 1, 2].map(i => {
        const h = his.wings[i], m = mine.wings[i], rep = w.report[i], size = h.broken ? L('Broken', '붕괴') : rep.sure || w.over ? num(h.men) : L('about ', '약 ') + near(rep.men);
        return '<div class="wingTag foe' + (h.broken ? ' broken' : '') + '" style="--x:' + this.laneX(i) / this.W * 100 + '%"><b>' + (h.broken ? '' : this.nm(h.lead)) + '</b><span>' + size + '</span>' + tell(i) + '</div>' +
          '<div class="wingTag own' + (m.broken ? ' broken' : '') + '" style="--x:' + this.laneX(i) / this.W * 100 + '%"><b>' + (m.broken ? '' : this.nm(m.lead)) + '</b><span>' + (m.broken ? L('Broken', '붕괴') : num(m.men)) + '</span></div>' +
          (this.phase === 'form' || this.phase === 'orders' ? '<div class="wingGround" style="--x:' + this.laneX(i) / this.W * 100 + '%">' + groundName(w.ground[i]) + '<small>' + groundTip(w.ground[i]) + '</small></div>' : ''); }).join('');
      void names;
    }
    paintForm() {
      const w = this.w, a = w[w.me], unit = a.men / 10, names = lanes(), foe = w[w.foe], chief = foe.officers.slice().sort((x, y) => this.game.s.gens[y].atk - this.game.s.gens[x].atk)[0];
      const col = i => '<div class="wingCol"><h4>' + names[i] + ' <strong>' + num(w.parts[i] * unit) + '</strong></h4><button type="button" class="wingLead" data-act="wLead" data-v="' + i + '"' + (a.officers.length ? '' : ' disabled') + ' aria-label="' + names[i] + ' · ' + this.nm(this.leads[i]) + '">' + this.face(this.leads[i], this.fac[0]) + '<span>' + this.nm(this.leads[i]) + '</span></button>' +
        '<div class="wingCount"><button type="button" data-act="wLess" data-v="' + i + '" aria-label="' + L('Fewer men', '병력 줄이기') + '"' + (w.parts[i] <= 1 ? ' disabled' : '') + '>−</button><button type="button" data-act="wMore" data-v="' + i + '" aria-label="' + L('More men', '병력 늘리기') + '"' + (w.held <= 0 ? ' disabled' : '') + '>+</button></div>' +
        '<button type="button" class="wingDecoy" data-act="wDecoy" data-v="' + i + '" aria-pressed="' + (this.decoy === i) + '">' + L('False standards', '가짜 깃발') + '</button></div>';
      $('command').innerHTML = '<p class="wingNote"><b>' + (chief === undefined ? L('No general leads them.', '적을 이끄는 장수가 없습니다.') : L(this.nm(chief) + ' commands.', '적장 · ' + this.nm(chief))) + '</b> ' + nature(w.wits) + (w.wits === 'sly' ? '' : ' ' + L('Sizes are estimates.', '병력은 추정치입니다.')) + '</p>' +
        '<div class="wingCols">' + [0, 1, 2].map(col).join('') + '</div><p class="wingReserve"><span>' + L('Reserve', '예비대') + ' <b>' + num(w.held * unit) + '</b></span><small>' + (w.held ? L('Take − from a wing to add to it. Send it in once, when it matters.', '−를 누르면 예비대로 옵니다. 결정적일 때 한 번 투입하세요.') : L('Everyone is in the line. Nobody is left to plug a gap.', '모두 전열에 있습니다. 구멍을 메울 병력이 없습니다.')) + '</small></p>' +
        '<div class="wingGo"><button class="btn" data-act="wAdvise">' + L('Advice', '조언') + '</button><button class="btn gold" data-act="wBegin">' + L('Form the line', '진형 완성') + '</button></div>' + (this.mineA && !this.b.melee ? '<div class="wingMore"><button type="button" data-act="duelBack">' + L('Back to the map', '지도로 돌아가기') + '</button></div>' : '');
    }
    paintOrders() {
      const w = this.w, mine = w[w.me], his = w[w.foe], names = lanes(), fire = w.b['fire' + w.me];
      const burns = i => fire && w.ground[i] === 'wood';
      const col = i => {
        const m = mine.wings[i], h = his.wings[i], fallen = m.broken, open = h.broken && !m.broken;
        const body = fallen ? '<p class="wingState bad">' + L('Broken. They will turn on your next wing.', '무너졌습니다. 적이 옆 부대를 칩니다.') + '</p>' : open ? '<p class="wingState good">' + L('Broke through. They strike the next wing from the side.', '돌파 성공. 옆 부대의 측면을 칩니다.') + '</p>' :
          Object.keys(ORDER).map(o => (o === 'lure' && burns(i) ? '<div class="wingHalf">' : '') + '<button type="button" class="wingOrder" data-act="wOrder" data-v="' + i + ':' + o + '" aria-pressed="' + (this.orders[i] === o && this.fire !== i) + '">' + icon(ORDER[o][0]) + '<span>' + orderName(o) + '</span></button>').join('') +
          (burns(i) ? '<button type="button" class="wingOrder fire" data-act="wFire" data-v="' + i + '" aria-pressed="' + (this.fire === i) + '">' + icon('fire') + '<span>' + L('Burn', '화공') + '</span></button></div>' : '');
        return '<div class="wingCol"><h4>' + names[i] + '</h4>' + body + (mine.reserve > 0 ? '<button type="button" class="wingDecoy" data-act="wCommit" data-v="' + i + '" aria-pressed="' + (this.commit === i) + '">' + L('+ Reserve', '+ 예비대') + '</button>' : '') + '</div>';
      };
      const left = W.wingRules.rounds - w.round;
      const head = this.mineA ? (left === 1 ? L('Last round before dusk. Break a wing or the gates stay shut.', '해 지기 전 마지막 합입니다. 한 부대라도 무너뜨려야 성문이 열립니다.') : L('Break two wings, or hold the upper hand at dusk.', '두 부대를 무너뜨리거나 해 질 때까지 우세를 지키세요.')) : (left === 1 ? L('Last round before dusk. Hold on.', '해 지기 전 마지막 합입니다. 버티세요.') : L('Keep your line whole until dusk and the city is safe.', '해 질 때까지 전열을 지키면 성이 안전합니다.'));
      $('command').innerHTML = '<p class="wingNote"><b>' + L('Round ' + (w.round + 1) + ' of ' + W.wingRules.rounds, '제' + (w.round + 1) + '합 / ' + W.wingRules.rounds) + '</b> ' + (this.hint ? '<span class="hint">' + this.hint + '</span>' : head) + '</p><div class="wingCols">' + [0, 1, 2].map(col).join('') + '</div>' +
        '<div class="wingGo"><button class="btn" data-act="wAdvise"' + (this.advised === w.round ? ' disabled' : '') + '>' + L('Advice', '조언') + '</button><button class="btn gold" data-act="wFight">' + L('Sound the drums', '북을 울려라') + '</button></div>' +
        '<div class="wingMore"><button type="button" data-act="wAuto">' + L('Let the officers decide', '장수들에게 맡기기') + '</button><button type="button" data-act="wQuit">' + (this.mineA ? L('Withdraw', '철수') : L('Give up the city', '성 포기')) + '</button></div>';
    }
    paintPlay() {
      const known = this.t > 1.65, names = lanes(), q = this.news, chip = (o, side) => '<span class="' + side + (o ? ' ' + o : '') + '">' + (o ? icon(ORDER[o][0]) + orderName(o) : '?') + '</span>';
      const sum = q.lanes.map((x, i) => '<div class="wingCol"><h4>' + names[i] + '</h4><div class="wingMeet">' + (x.live ? chip(x.mine, 'you') + '<i>' + L('against', '대') + '</i>' + chip(known ? x.his : null, 'him') : '<em>' + L('No enemy here', '적 없음') + '</em>') + '</div></div>').join('');
      $('command').innerHTML = '<div class="wingCall"><b>' + L('Round ' + this.news.round, '제' + this.news.round + '합') + '</b><div class="wingCols">' + sum + '</div><p role="status">' + (this.said.join(' ') || '&nbsp;') + '</p><small>' + L('Tap the field to hurry.', '전장을 누르면 빨라집니다.') + '</small></div>';
    }
    say(line) { this.said.push(line); if (this.said.length > 3) this.said.shift(); if (this.phase === 'play') this.paintPlay(); W.markNames?.($('command')); }
    paintDone() {
      const w = this.w, b = this.b, won = (w.over === 'win') === this.mineA, place = esc(W.nm(this.game.P[b.to]));
      const head = this.mineA ? (won ? L('Victory · ' + place + ' is yours', '승리 · ' + place + ' 점령') : b.withdrew ? L('You pulled back from ' + place, place + '에서 물러났습니다') : L('Defeat · ' + place + ' holds', '패배 · ' + place + ' 공략 실패')) :
        won ? L('Victory · ' + place + ' is safe', '승리 · ' + place + ' 사수') : L(place + ' has fallen', place + ' 함락');
      // Men of a fallen city are also lost in the flight from it, as the campaign map will count them.
      const kept = s => w.count(s) * (s === 'D' && w.over === 'win' ? b.yield ? .95 : .7 : 1), mine = kept(w.me), his = kept(w.foe);
      $('command').innerHTML = '<div class="resolution wingEnd"><div><div class="eyebrow">' + L('Battle report', '전투 결과') + '</div><h3>' + head + '</h3></div><ul class="wingStory">' + this.story().map(x => '<li>' + x + '</li>').join('') + '</ul>' +
        '<p class="wingLoss"><span>' + L('Your losses', '아군 손실') + ' <b>' + num(this.start[0] - mine) + '</b></span><span>' + L('Enemy losses', '적군 손실') + ' <b>' + num(this.start[1] - his) + '</b></span></p>' +
        '<button class="btn gold" data-act="bdone">' + L('Return to map', '지도로 돌아가기') + ' ' + icon('arrow') + '</button></div>';
      $('command').querySelector('button').focus({ preventScroll: true });
    }
    // Which moments decided it, in the order they happened.
    story() {
      const out = [], names = lanes().map(x => x.toLowerCase()), w = this.w, d = this.b.duel;
      if (this.b.melee && d?.won) out.push(L(this.nm(d[d.won]) + ' won the duel ' + Math.max(d.score.A, d.score.D) + '–' + Math.min(d.score.A, d.score.D) + '.', '일기토 승자 · ' + this.nm(d[d.won]) + ' ' + Math.max(d.score.A, d.score.D) + '–' + Math.min(d.score.A, d.score.D)));
      for (const q of w.log) {
        const at = L('Round ' + q.round + ': ', '제' + q.round + '합 · ');
        q.lanes.forEach((x, i) => {
          if (x.fire) out.push(at + L('fire tore through their ' + names[i] + '.', names[i] + '의 적이 불길에 휩싸였습니다.'));
          else if (x.live && x.mine === 'lure' && x.his === 'attack') out.push(at + L('their ' + names[i] + ' chased you into a trap.', names[i] + '의 적이 함정에 빠졌습니다.'));
          else if (x.live && x.his === 'lure' && x.mine === 'attack') out.push(at + L('your ' + names[i] + ' was drawn into a trap.', '아군 ' + names[i] + W.josa(names[i] + '{이/가}').slice(names[i].length) + ' 함정에 빠졌습니다.'));
          if (x.hisBreak) out.push(at + L('their ' + names[i] + ' broke.', '적의 ' + W.josa(names[i] + '{이/가}') + ' 무너졌습니다.'));
          if (x.myBreak) out.push(at + L('your ' + names[i] + ' broke.', '아군 ' + W.josa(names[i] + '{이/가}') + ' 무너졌습니다.'));
        });
      }
      if (w.dusk) out.push((w.over === 'win') === this.mineA ? (this.mineA ? L('At dusk their line had given way.', '해 질 무렵 적의 전열이 갈라졌습니다.') : L('Dusk fell with the gates still shut.', '성문을 지킨 채 해가 졌습니다.')) : this.mineA ? L('Dusk fell before their line gave way.', '적의 전열이 무너지기 전에 해가 졌습니다.') : L('At dusk your line had given way.', '해 질 무렵 아군의 전열이 갈라졌습니다.'));
      return out.length > 5 ? [...out.slice(0, 1), ...out.slice(-4)] : out;
    }
    help() {
      const d = document.createElement('dialog'); d.className = 'extraView wingHelp'; const li = (a, b) => '<li><b>' + a + '</b> ' + b + '</li>';
      d.innerHTML = '<header><h2>' + L('How a battle works', '전투 방법') + '</h2><button type="button" class="navKey navBack">' + W.nav.back() + '</button></header><main><ul>' +
        li(orderName('attack'), L('presses hard. Best where you are stronger.', '강하게 밀어붙입니다. 우세한 곳에서 좋습니다.')) + li(orderName('hold'), L('stands firm and wastes a lure.', '굳게 지키며 유인을 헛되게 만듭니다.')) +
        li(orderName('lure'), L('falls back. An enemy who attacks is caught on both sides. It works less well twice in a row.', '물러납니다. 공격해 온 적을 양쪽에서 에워쌉니다. 연달아 쓰면 효과가 떨어집니다.')) +
        li(L('Breaking a wing', '부대 붕괴'), L('opens the next one. The winners turn and strike it from the side.', '옆 부대가 드러납니다. 이긴 부대가 측면을 칩니다.')) + li(L('Reserve', '예비대'), L('goes in once, fresh. Use it to finish a wing or to plug a hole.', '한 번만 투입합니다. 승부를 끝내거나 구멍을 메우세요.')) +
        li(L('Officers', '장수'), L('help the wing they lead: attack stars when it attacks, defence stars when it holds or lures.', '맡은 부대를 강하게 합니다. 공격할 때는 공격 별, 방어와 유인에는 방어 별이 쓰입니다.')) +
        li(L('False standards', '가짜 깃발'), L('make one wing look twice its size, so he shies away from it.', '한 부대를 두 배로 보이게 해 적이 피하게 합니다.')) +
        li(L('Sun Bin’s advice', '손빈의 조언'), L('Send your weakest against his strongest, and your strongest where he is weak.', '약한 부대로 강한 적을 붙잡고, 강한 부대로 약한 곳을 치세요.')) + '</ul></main>';
      document.body.append(d); d.querySelector('button').onclick = () => d.close(); d.onclose = () => d.remove(); d.addEventListener('click', e => e.stopPropagation()); d.showModal();
    }

    /* ---- input ---- */
    act(a, v) {
      const w = this.w, i = Number(v);
      if (a === 'wingHelp') return this.help();
      if (this.phase === 'play') return;
      if (this.phase === 'form') {
        const parts = w.parts.slice(); let held = w.held;
        if (a === 'wMore' && held > 0) { parts[i]++; held--; } else if (a === 'wLess' && parts[i] > 1) { parts[i]--; held++; }
        else if (a === 'wLead') {       // the next officer takes this wing, and swaps places if he already leads another
          const pool = [...w[w.me].officers, null], now = pool.indexOf(this.leads[i]), next = pool[(now + 1) % pool.length], old = next === null ? -1 : this.leads.indexOf(next); if (old >= 0) this.leads[old] = this.leads[i]; this.leads[i] = next;
        } else if (a === 'wDecoy') this.decoy = this.decoy === i ? null : i;
        else if (a === 'wAdvise') { const q = w.advisedLine(); parts.splice(0, 3, ...q.parts); held = q.reserve; this.leads = w.posts(w[w.me], parts); }
        else if (a === 'wBegin') { w.plan(); this.phase = 'orders'; W.play('drums'); this.paint(); return; } else return;
        W.play('select'); w.deploy(parts, held, this.leads, this.decoy); this.muster(); this.paint(); return;
      }
      if (this.phase !== 'orders') return;
      if (a === 'wOrder') { const [k, o] = v.split(':'); this.orders[k] = o; if (this.fire === +k) this.fire = null; W.play('select'); }
      else if (a === 'wFire') { this.fire = this.fire === i ? null : i; W.play('select'); }
      else if (a === 'wCommit') { this.commit = this.commit === i ? null : i; W.play('select'); }
      else if (a === 'wAdvise') {      // one piece of advice a round: the wing where the choice matters most, and why
        if (this.advised === w.round) return; this.advised = w.round;
        const q = w.advise(), lane = q.clear.indexOf(Math.max(...q.clear)), o = q.orders[lane], where = lanes()[lane].toLowerCase(), tell = w.tell[lane];
        this.orders[lane] = o; if (this.fire === lane) this.fire = null; W.play('plan');
        this.hint = o === 'attack' ? L('You are the stronger on the ' + where + '. Press them there.', where + '에서는 아군이 우세합니다. 밀어붙이세요.') : o === 'lure' ? L('Their ' + where + ' looks ready to come at you. Draw it in.', '적의 ' + W.josa(where + '{이/가}') + ' 달려들 듯합니다. 유인하세요.') :
          tell?.order === 'lure' ? L('Their ' + where + ' may be setting a trap. Stand firm there.', '적의 ' + W.josa(where + '{이/가}') + ' 함정을 파는 듯합니다. 굳게 지키세요.') : L('The ' + where + ' is not ready to attack. Hold it.', W.josa(where + '{은/는}') + ' 공격할 때가 아닙니다. 지키세요.');
      }
      else if (a === 'wAuto') { this.auto = true; const q = w.delegate(); this.orders = q.orders; this.commit = q.commit; return this.fight(); }
      else if (a === 'wQuit') { w.retreat(); this.finish(); return; }
      else if (a === 'wFight') return this.fight(); else return;
      this.paint();
    }
    fight() {
      const before = this.squads.map(s => s.men.length); void before;
      this.old = { me: this.w[this.w.me].wings.map(x => ({ ...x })), foe: this.w[this.w.foe].wings.map(x => ({ ...x })) };
      this.news = this.w.play(this.orders.slice(), this.commit, this.fire); this.fire = this.commit = null; this.said = [];
      this.phase = 'play'; this.t = 0; this.fast = false; this.done = {}; this.fallen = {}; this.stage(); this.paint(); W.play('march');
    }
    finish() { this.phase = 'done'; const won = (this.w.over === 'win') === this.mineA; this.shown = this.sides.map(s => this.w.count(s)); this.header(); this.paint(); W.play(won ? 'win' : 'lose'); }
    header() { this.shown.forEach((n, k) => { const el = $('n' + k); if (el) { el.textContent = num(n); $('power' + k).style.width = clamp(n / this.start[k] * 100, 0, 100) + '%'; } }); }

    /* ---- the field ---- */
    laneX(i) { return this.W / 2 + (i - 1) * Math.min(this.W * .32, 270); }
    size() {
      if (this.closed) return; const host = this.cv.parentElement, w = host.clientWidth, h = host.clientHeight; if (!w || !h || w === this.W && h === this.H) return;
      const d = Math.min(devicePixelRatio || 1, 2); this.W = w; this.H = h; this.d = d; this.cv.width = w * d; this.cv.height = h * d; this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
      this.top = h * .2; this.u = clamp(Math.min(w / 390, h / 370), .72, 1.8); this.y = { foe: mix(this.top, h, .32), mid: mix(this.top, h, .53), me: mix(this.top, h, .73), rear: mix(this.top, h, .885) };
      this.backdrop(); if (this.squads) { this.squads.forEach(s => { s.cx = this.laneX(s.lane); s.cy = s.homeY = this.y[s.side ? 'foe' : 'me']; this.rank(s); s.men.forEach(m => { m.x = s.cx + m.ox; m.y = s.cy + m.oy; }); }); this.tags(); }
    }
    backdrop() {
      const { W: w, H: h, top, d } = this, c = this.ground = document.createElement('canvas'); c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.scale(d, d);
      let seed = 11; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const paper = x.createLinearGradient(0, 0, 0, h); paper.addColorStop(0, '#efe4cb'); paper.addColorStop(.3, '#eadbb9'); paper.addColorStop(1, '#d3bd92'); x.fillStyle = paper; x.fillRect(0, 0, w, h);
      const plate = W.surfaces?.[this.mineA ? 'bastion' : 'peaks'];
      const lay = () => { const ph = top * 1.55, pw = Math.max(w, ph * 3), iw = plate.naturalWidth, ih = plate.naturalHeight; if (!iw) return; x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .82; const sw = Math.min(iw, iw * w / pw), sh = ih; x.drawImage(plate, (iw - sw) / 2, 0, sw, sh, 0, 0, w, ph); x.restore();
        const fade = x.createLinearGradient(0, top * .95, 0, top * 1.6); fade.addColorStop(0, '#eadbb900'); fade.addColorStop(1, '#eadbb9'); x.fillStyle = fade; x.fillRect(0, top * .95, w, top * .66); this.land(x, r); };
      if (plate && !plate.naturalWidth) plate.addEventListener?.('load', () => { if (!this.closed) this.backdrop(); }, { once: true });
      plate?.naturalWidth ? lay() : this.land(x, r);
    }
    land(x, r) {
      const { W: w, H: h, top, u } = this, mid = this.y.mid, half = Math.min(w * .32, 270) * .5;
      x.save(); x.lineCap = 'round';
      for (let k = 0; k < 150; k++) { const px = r() * w, py = mix(top * 1.35, h, r()), s = mix(.5, 1.2, (py - top) / h); x.strokeStyle = 'rgba(70,52,30,' + (.08 + .12 * r()) + ')'; x.lineWidth = .8; x.beginPath(); for (let q = -1; q < 2; q++) { x.moveTo(px + q * 2 * s, py); x.lineTo(px + q * 3.4 * s, py - (4 + 3 * r()) * s); } x.stroke(); }
      // Broad washes, trodden tracks and stones, so an empty field still reads as ground.
      for (let k = 0; k < 16; k++) { const px = r() * w, py = mix(top * 1.4, h, r()), rx = (50 + 120 * r()) * u, g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(120,88,44,' + (.05 + .07 * r()) + ')'); g.addColorStop(1, 'rgba(120,88,44,0)'); x.save(); x.translate(px, py); x.scale(1, .32); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, 7); x.fill(); x.restore(); }
      for (let k = 0; k < 26; k++) { const px = r() * w, py = mix(top * 1.5, h, r()), s = (1.6 + 3 * r()) * u; x.fillStyle = 'rgba(92,76,54,.55)'; x.strokeStyle = 'rgba(40,28,16,.55)'; x.lineWidth = .8; x.beginPath(); x.ellipse(px, py, s * 1.5, s, r(), 0, 7); x.fill(); x.stroke(); }
      if (this.mineA) for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const px = w / 2 + e * (Math.min(w * .32, 270) * 1.42 + k * 26 * u), py = h - (10 + k * 11) * u, s = 13 * u; if (px < -s || px > w + s) continue; x.fillStyle = '#e9ddbf'; x.strokeStyle = '#3a2a18'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(px - s, py); x.lineTo(px, py - s * 1.25); x.lineTo(px + s, py); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(px, py - s * 1.25); x.lineTo(px - 3 * u, py); x.moveTo(px, py - s * 1.25); x.lineTo(px + 3 * u, py); x.stroke(); }
      const tree = (px, py, s) => { x.strokeStyle = '#2b2219'; x.lineWidth = 1.6 * s; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 2 * s, py - 9 * s, px - 1 * s, py - 19 * s); x.stroke();
        for (const [a, b, q] of [[-5, -15, 7], [5, -18, 7], [-1, -23, 8], [1, -12, 6]]) { x.fillStyle = 'rgba(' + (44 + 18 * r() | 0) + ',' + (62 + 18 * r() | 0) + ',' + (44 + 8 * r() | 0) + ',.82)'; x.beginPath(); x.ellipse(px + a * s, py + b * s, q * s, q * .5 * s, r() * .4 - .2, 0, 7); x.fill(); } };
      this.w.ground.forEach((g, i) => {
        const cx = this.laneX(i);
        if (g === 'wood') { const list = []; for (let k = 0; k < 15; k++) { const e = r() * 6.28, q = .62 + .5 * r(); list.push([cx + Math.cos(e) * half * q, mid + Math.sin(e) * 40 * u * q]); } list.sort((a, b) => a[1] - b[1]).forEach(([a, b]) => tree(a, b, u * (.75 + .3 * r()))); }
        if (g === 'hill') for (let k = 0; k < 4; k++) { const q = 1 - k * .2; x.beginPath(); x.ellipse(cx, mid - k * 7 * u, half * .98 * q, 33 * u * q, 0, 0, 7); x.fillStyle = 'rgba(120,98,58,.13)'; x.fill(); x.strokeStyle = 'rgba(66,48,26,.5)'; x.lineWidth = 1; x.stroke(); for (let e = .3; e < 2.9; e += .2) { const ax = cx + Math.cos(e) * half * .98 * q, ay = mid - k * 7 * u + Math.sin(e) * 33 * u * q; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + Math.cos(e) * 5, ay + 4 + 3 * r()); x.stroke(); } }
        if (g === 'ford') { const a = i === 0 ? -20 : cx - half * 1.1, b = i === 2 ? w + 20 : cx + half * 1.1; x.save(); x.beginPath(); x.moveTo(a, mid - 15 * u); x.bezierCurveTo(mix(a, b, .3), mid - 26 * u, mix(a, b, .7), mid - 4 * u, b, mid - 17 * u); x.lineTo(b, mid + 17 * u); x.bezierCurveTo(mix(a, b, .7), mid + 27 * u, mix(a, b, .3), mid + 6 * u, a, mid + 18 * u); x.closePath(); x.fillStyle = 'rgba(88,132,146,.52)'; x.fill(); x.strokeStyle = 'rgba(36,58,66,.55)'; x.lineWidth = 1.2; x.stroke(); x.clip(); x.strokeStyle = 'rgba(244,247,240,.75)'; for (let k = 0; k < 22; k++) { const px = mix(a, b, r()), py = mid + (r() * 34 - 17) * u; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 6, py - 2.6, px + 13, py); x.stroke(); } x.restore(); }
      });
      // Your own walls stand behind you when you defend.
      if (!this.mineA) { const y = h - 13 * u; x.fillStyle = '#6f604a'; x.fillRect(0, y, w, 20 * u); x.strokeStyle = '#2b2219'; x.lineWidth = 1.2; for (let px = -4; px < w; px += 15 * u) { x.fillStyle = '#85745a'; x.fillRect(px, y - 7 * u, 9 * u, 8 * u); x.strokeRect(px, y - 7 * u, 9 * u, 8 * u); } x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
      const edge = x.createRadialGradient(w / 2, h * .55, Math.min(w, h) * .35, w / 2, h * .55, Math.max(w, h) * .72); edge.addColorStop(0, '#0000'); edge.addColorStop(1, 'rgba(58,38,16,.42)'); x.fillStyle = edge; x.fillRect(0, 0, w, h); x.restore();
    }
    // One figure stands for a fixed number of men, the same on both sides.
    muster() {
      const w = this.w, total = Math.max(...this.start), per = this.per = Math.max(.1, total / 84), old = this.squads;
      this.squads = [0, 1].flatMap(side => [0, 1, 2].map(lane => {
        const wing = w[this.sides[side]].wings[lane], men = side && !w.report[lane].sure ? w.report[lane].men : wing.men, n = wing.broken ? 0 : clamp(Math.round(men / per), 2, 46);
        const s = { side, lane, men: [], cx: this.laneX(lane), cy: this.y[side ? 'foe' : 'me'], homeY: this.y[side ? 'foe' : 'me'], gone: wing.broken, lead: wing.lead };
        const was = old?.find(q => q.side === side && q.lane === lane);
        for (let k = 0; k < n; k++) { const m = was?.men[k]; s.men.push(m || { x: s.cx + (Math.random() - .5) * 60, y: s.cy + (side ? -40 : 60) * (.6 + Math.random()), k: k % 3 === 2 ? 2 : k % 2, p: Math.random() * 6.28 }); }
        this.rank(s); return s; }));
      const spare = Math.round(w[this.sides[0]].reserve / per); this.rear = Array.from({ length: Math.min(30, spare) }, (_, k) => this.rear?.[k] || { p: Math.random() * 6.28, k: k % 3 });
    }
    rank(s) {
      const u = this.u, wide = Math.min(this.W * .32, 270) * .84, gap = 9 * u, cols = Math.max(3, Math.min(Math.floor(wide / gap), Math.ceil(Math.sqrt(s.men.length * 2.6))));
      s.men.forEach((m, k) => { const row = Math.floor(k / cols), inRow = Math.min(cols, s.men.length - row * cols); m.ox = (k % cols - (inRow - 1) / 2) * gap; m.oy = (s.side ? -row : row) * 8 * u + (k % 2) * 1.6; });
    }
    // Turn the round's report into movements. t runs from 0; the numbers are seconds.
    stage() {
      const q = this.news, { mid, me, foe } = this.y, reach = 21 * this.u;
      if (q.commit.me) this.rush(0, q.commit.me.lane); if (q.commit.foe) this.rush(1, q.commit.foe.lane);
      for (const s of this.squads) {
        const x = q.lanes[s.lane], mine = s.side ? x.his : x.mine, his = s.side ? x.mine : x.his, dir = s.side ? -1 : 1, swing = (s.side ? q.swing.foe : q.swing.me).find(z => z.from === s.lane);
        const contact = mid + dir * reach; s.path = [];
        if (swing) { s.path = [[.4, s.cx, s.cy], [1.5, mix(this.laneX(swing.from), this.laneX(swing.to), .62), mid + dir * -6]]; s.turn = true; }
        else if (!x.live) s.path = [];
        else if (mine === 'attack' && his === 'lure') s.path = [[.4, s.cx, s.cy], [1.1, s.cx, contact], [1.75, s.cx, mid - dir * 34 * this.u]];
        else if (mine === 'lure' && his === 'attack') { s.path = [[.4, s.cx, s.cy], [1, s.cx, contact], [1.7, s.cx, mid + dir * 74 * this.u]]; s.pincer = true; }
        else if (mine === 'attack') s.path = [[.4, s.cx, s.cy], [1.2, s.cx, his === 'attack' ? contact : mid - dir * 8]];
        else if (his === 'attack') s.path = [[.4, s.cx, s.cy], [1.2, s.cx, mid + dir * reach * 1.55]];
        else if (mine === 'lure') s.path = [[.4, s.cx, s.cy], [1, s.cx, contact + dir * 10], [1.9, s.cx, s.homeY + dir * 12]];
        else s.arrows = x.live;
      }
    }
    rush(side, lane) {           // the reserve joins its wing
      let s = this.squads.find(q => q.side === side && q.lane === lane); const n = clamp(Math.round((side ? this.news.commit.foe : this.news.commit.me).men / this.per), 2, 22);
      if (s.gone) { s.gone = false; s.men = []; s.lead = null; s.cx = this.laneX(lane); s.cy = s.homeY; }
      for (let k = 0; k < n; k++) s.men.push({ x: this.W / 2 + (Math.random() - .5) * this.W * .5, y: side ? this.top * 1.1 : this.H + 10, k: k % 3 === 2 ? 2 : k % 2, p: Math.random() * 6.28 });
      this.rank(s); if (!side) this.rear = []; this.say(side ? L('Their reserve comes in on your ' + lanes()[lane].toLowerCase() + '.', '적의 예비대가 ' + lanes()[lane] + '에 투입됩니다.') : L('Your reserve goes in.', '예비대가 투입됩니다.'));
    }
    once(key, at, run) { if (this.t >= at && !this.done[key]) { this.done[key] = true; run(); } }
    pop(x, y, text, color, big) { this.words.push({ x, y, text, color, age: 0, big }); }
    playing(dt) {
      this.t += dt * (this.fast ? 3 : 1); const t = this.t, q = this.news, names = lanes();
      this.once('drum', .35, () => W.play('charge'));
      this.once('arrows', .5, () => { if (this.squads.some(s => s.arrows)) { W.play('arrows'); for (const s of this.squads) if (s.arrows) s.men.slice(0, 12).forEach((m, k) => this.shafts.push({ x: m.x, y: m.y - 14, tx: s.cx + (Math.random() - .5) * 60, ty: this.y[s.side ? 'me' : 'foe'] + (Math.random() - .5) * 24, age: -k * .05 })); } });
      for (let k = 0; k < 5; k++) this.once('steel' + k, 1.25 + k * .34, () => { if (q.lanes.some(x => x.live && (x.mine === 'attack' || x.his === 'attack'))) W.play(k % 2 ? 'steel' : 'hit'); });
      if (t > 1.2 && t < 2.9) q.lanes.forEach((x, i) => { if (x.live && (x.mine !== 'hold' || x.his !== 'hold') && Math.random() < dt * 26) { const px = this.laneX(i) + (Math.random() - .5) * 74 * this.u, y = this.y.mid + (x.mine === 'lure' && x.his === 'attack' ? 38 : x.his === 'lure' && x.mine === 'attack' ? -38 : 0) * this.u; this.bits.push({ x: px, y: y + (Math.random() - .5) * 26, age: 0, life: .5 + Math.random() * .5, kind: Math.random() < .3 ? 'spark' : 'dust', r: 5 + Math.random() * 9 }); } });
      if (t > 1 && q.lanes.some(x => x.fire)) q.lanes.forEach((x, i) => { if (x.fire && Math.random() < dt * 60) this.bits.push({ x: this.laneX(i) + (Math.random() - .5) * 90 * this.u, y: this.y.mid + (Math.random() - .5) * 50, age: 0, life: .9, kind: 'flame', r: 8 + Math.random() * 10 }); });
      this.once('reveal', 1.66, () => this.paintPlay());
      this.once('trap', 1.7, () => q.lanes.forEach((x, i) => { if (!x.live) return; if (x.mine === 'lure' && x.his === 'attack') { this.pop(this.laneX(i), this.y.mid + 14 * this.u, L('TRAPPED!', '매복!'), '#1f6a57', true); this.say(L('Their ' + names[i].toLowerCase() + ' takes the bait.', '적의 ' + W.josa(names[i] + '{이/가}') + ' 미끼를 물었습니다.')); W.play('break'); }
        else if (x.his === 'lure' && x.mine === 'attack') { this.pop(this.laneX(i), this.y.mid - 14 * this.u, L('A TRAP!', '함정!'), '#a2301f', true); this.say(L('Your ' + names[i].toLowerCase() + ' has run into a trap.', '아군 ' + W.josa(names[i] + '{이/가}') + ' 함정에 빠졌습니다.')); W.play('break'); } }));
      // Losses fall through the melee, not all at the end.
      const k = clamp((t - 1.2) / 1.6, 0, 1); this.shown = this.sides.map((s, z) => mix(q.before[s], this.w.count(s), k)); this.header();
      for (const s of this.squads) { const wing = this.w[this.sides[s.side]].wings[s.lane], x = q.lanes[s.lane]; if (s.gone) continue;
        if (this.done.sure !== s && s.side && x.live && !s.true) { s.true = true; const was = this.old.foe[s.lane], n = clamp(Math.round((was.men + (q.commit.foe?.lane === s.lane ? q.commit.foe.men : 0)) / this.per), 2, 50); if (x.mine === 'attack' || x.his === 'attack') { while (s.men.length > n) s.men.pop(); while (s.men.length < n) s.men.push({ x: s.cx, y: s.cy - 30, k: s.men.length % 3, p: Math.random() * 6 }); this.rank(s); } s.from = s.men.length; }
        s.from ??= s.men.length;
        const loss = s.side ? x.took : x.lost, base = loss + wing.men || 1, want = wing.broken ? Math.ceil(s.from * .4) : Math.max(1, Math.round(s.from * wing.men / base)), now = Math.round(mix(s.from, want, k));
        while (s.men.length > now) { const m = s.men.splice(Math.floor(Math.random() * Math.min(s.men.length, 12)), 1)[0]; this.bits.push({ x: m.x, y: m.y, age: 0, life: 6, kind: 'body', side: s.side, r: 5 }); } }
      this.once('count', 2.75, () => q.lanes.forEach((x, i) => { if (!x.live) return; this.pop(this.laneX(i), this.y.me - 26 * this.u, '−' + num(x.lost), '#8e2a1b'); this.pop(this.laneX(i), this.y.foe + 18 * this.u, '−' + num(x.took), '#1d4b40'); }));
      this.once('break', 2.95, () => q.lanes.forEach((x, i) => {
        for (const [side, broke] of [[0, x.myBreak], [1, x.hisBreak]]) if (broke) { const s = this.squads.find(z => z.side === side && z.lane === i); s.gone = true; s.flee = s.men.map(m => ({ ...m, vx: (i - 1 || (Math.random() < .5 ? -.6 : .6)) * (60 + 50 * Math.random()), vy: (side ? -1 : 1) * (50 + 70 * Math.random()), age: 0 })); s.men = [];
          this.pop(this.laneX(i), side ? this.y.foe + 40 * this.u : this.y.me - 50 * this.u, side ? L('THEY BREAK!', '적 붕괴!') : L('BROKEN!', '붕괴!'), side ? '#1f6a57' : '#a2301f', true); if (!side && this.decoy === i) this.decoy = null; this.say(side ? L('Their ' + names[i].toLowerCase() + ' breaks and runs!', '적의 ' + W.josa(names[i] + '{이/가}') + ' 무너져 달아납니다!') : L('Your ' + names[i].toLowerCase() + ' is broken!', '아군 ' + W.josa(names[i] + '{이/가}') + ' 무너졌습니다!')); W.play('break'); } }));
      if (t >= 4.1) this.settle();
    }
    settle() {
      for (const s of this.squads) { Object.assign(s, { path: null, pincer: false, arrows: false, turn: false, from: undefined, true: false, back: true }); }
      if (this.w.over) return this.finish();
      this.orders = this.orders.map((o, i) => o); this.phase = 'orders'; this.fast = false; this.paint();
      this.hint = ''; if (this.auto) { const q = this.w.delegate(); this.orders = q.orders; this.commit = q.commit; this.fight(); }
    }
    move(dt) {
      const quick = this.fast ? 3 : 1, h = dt * quick;
      for (const s of this.squads) {
        if (s.path?.length) { const p = s.path; let a = p[0], b = p.at(-1); for (let k = 0; k < p.length - 1; k++) if (this.t >= p[k][0]) { a = p[k]; b = p[k + 1]; } const z = ease(clamp((this.t - a[0]) / Math.max(.01, b[0] - a[0]), 0, 1)); s.cx = mix(a[1], b[1], z); s.cy = mix(a[2], b[2], z); }
        else { const f = 1 - Math.exp(-h * 3.4); s.cx = mix(s.cx, this.laneX(s.lane), f); s.cy = mix(s.cy, s.homeY, f); }
        const open = s.pincer && this.t > 1.35, fighting = s.path?.length && this.t > 1.15 && this.t < 3;
        s.men.forEach((m, k) => { let ox = m.ox, oy = m.oy; if (open) { const e = k % 2 ? 1 : -1; ox = e * (30 + (k % 5) * 5) * this.u; oy = (-44 + (k % 9) * 9) * this.u; }
          const f = 1 - Math.exp(-h * (4.2 + (k % 5) * .7)), sway = fighting ? 3.4 : .4; m.x = mix(m.x, s.cx + ox + Math.sin(this.clock * 9 + m.p) * sway * .5, f); m.y = mix(m.y, s.cy + oy + Math.cos(this.clock * 11 + m.p * 2) * sway * .5, f); });
        if (s.flee) { s.flee.forEach(m => { m.x += m.vx * h; m.y += m.vy * h; m.age += h; }); s.flee = s.flee.filter(m => m.age < 1.7); }
      }
      for (const list of ['bits', 'words', 'shafts']) { for (const q of this[list]) q.age += h; }
      this.bits = this.bits.filter(q => q.age < q.life); this.words = this.words.filter(q => q.age < 1.9); this.shafts = this.shafts.filter(q => q.age < .75);
    }
    draw() {
      const { c: x, d, W: w, H: h, u } = this; x.setTransform(d, 0, 0, d, 0, 0); x.drawImage(this.ground, 0, 0, w, h);
      for (const q of this.bits) if (q.kind === 'body') { x.globalAlpha = .55 * clamp((q.life - q.age) / 2, 0, 1); x.fillStyle = '#3a2417'; x.beginPath(); x.ellipse(q.x, q.y, 5.4 * u, 2.1 * u, q.x % 1, 0, 7); x.fill(); x.fillStyle = this.fac[q.side].color; x.beginPath(); x.ellipse(q.x + 1, q.y - .8, 3 * u, 1.3 * u, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
      const all = []; for (const s of this.squads) { for (const m of s.men) all.push([m.y, m.x, this.art[s.side].men[m.k], 1, m.p]); for (const m of s.flee || []) all.push([m.y, m.x, this.art[s.side].men[m.k], clamp(1.7 - m.age, 0, 1), m.p]);
        if (!s.gone && s.men.length) { const back = s.side ? -1 : 1, ly = s.cy + (s.side ? 7 : -5) * u; this.standard(s, s.cx - 4 * u, s.cy - 1); if (s.lead !== null && s.lead !== undefined) all.push([ly + back, s.cx + 3 * u, this.art[s.side].rider, 1, 0, true, s.side]); } }
      this.rear.forEach((m, k) => all.push([this.y.rear + (k % 2) * 7, w / 2 + (k - (this.rear.length - 1) / 2) * 9.6 * u, this.art[0].men[m.k % 3], .92, m.p]));
      all.sort((a, b) => a[0] - b[0]); const moving = this.phase === 'play';
      for (const [y, px, img, alpha, p, big, flip] of all) { const s = u * (big ? 1.02 : .92), bob = moving && !this.reduced ? Math.abs(Math.sin(this.clock * 9 + p)) * 1.6 : 0; x.globalAlpha = alpha * .28; x.fillStyle = '#2b1b0d'; x.beginPath(); x.ellipse(px, y + .6, (big ? 12 : 4.6) * u, (big ? 3 : 1.6) * u, 0, 0, 7); x.fill(); x.globalAlpha = alpha; if (flip) { x.save(); x.translate(px, 0); x.scale(-1, 1); x.drawImage(img, -img.w * s / 2, y - img.h * s - bob + 1, img.w * s, img.h * s); x.restore(); } else x.drawImage(img, px - img.w * s / 2, y - img.h * s - bob + 1, img.w * s, img.h * s); }
      x.globalAlpha = 1;
      for (const q of this.shafts) if (q.age > 0) { const k = q.age / .75, px = mix(q.x, q.tx, k), arc = y => mix(q.y, q.ty, y) - Math.sin(y * Math.PI) * 58 * u, k2 = Math.min(1, k + .05); x.strokeStyle = '#2b2015'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, arc(k)); x.lineTo(mix(q.x, q.tx, k2), arc(k2)); x.stroke(); }
      for (const q of this.bits) { const k = q.age / q.life; if (q.kind === 'dust') { x.fillStyle = 'rgba(148,118,76,' + .3 * (1 - k) + ')'; x.beginPath(); x.arc(q.x, q.y - 8 * k, q.r * (1 + k), 0, 7); x.fill(); } else if (q.kind === 'spark') { x.strokeStyle = 'rgba(255,244,205,' + (1 - k) + ')'; x.lineWidth = 1.8; const a = q.r * 2; x.beginPath(); for (let e = 0; e < 4; e++) { const z = a + e * 1.57; x.moveTo(q.x + Math.cos(z) * 2, q.y + Math.sin(z) * 2); x.lineTo(q.x + Math.cos(z) * (5 + 5 * k), q.y + Math.sin(z) * (5 + 5 * k)); } x.stroke(); }
        else if (q.kind === 'flame') { const gr = x.createRadialGradient(q.x, q.y - 24 * k, 0, q.x, q.y - 24 * k, q.r * (1 + k)); gr.addColorStop(0, 'rgba(255,226,130,' + .9 * (1 - k) + ')'); gr.addColorStop(.5, 'rgba(230,92,34,' + .7 * (1 - k) + ')'); gr.addColorStop(1, 'rgba(60,40,34,0)'); x.fillStyle = gr; x.beginPath(); x.arc(q.x, q.y - 24 * k, q.r * (1 + k), 0, 7); x.fill(); } }
      x.textAlign = 'center'; x.lineJoin = 'round';
      for (const q of this.words) { const k = q.age / 1.9, grow = q.big ? 1 + .5 * Math.exp(-q.age * 9) : 1; x.globalAlpha = clamp(4 * (1 - k), 0, 1); x.font = (q.big ? '700 ' + 19 * u * grow : '700 ' + 15 * u) + 'px ' + (q.big ? 'Cinzel,Georgia,"Noto Serif KR",serif' : 'system-ui,sans-serif'); x.lineWidth = 4; x.strokeStyle = '#fdf4dcee'; x.strokeText(q.text, q.x, q.y - 16 * k); x.fillStyle = q.color; x.fillText(q.text, q.x, q.y - 16 * k); x.globalAlpha = 1; }
    }
    standard(s, px, py) {
      const x = this.c, u = this.u, f = this.fac[s.side], h = 44 * u, wave = this.reduced ? 0 : Math.sin(this.clock * 2.4 + s.lane) * 2 * u, big = this.decoy === s.lane && !s.side ? 3 : 1;
      for (let k = 0; k < big; k++) { const bx = px + (k ? (k === 1 ? -15 : 17) * u : 0), hh = h * (k ? .84 : 1); x.strokeStyle = '#2a1e13'; x.lineWidth = 1.7 * u; x.beginPath(); x.moveTo(bx, py); x.lineTo(bx, py - hh); x.stroke(); x.beginPath(); x.moveTo(bx, py - hh); x.quadraticCurveTo(bx + 9 * u, py - hh + wave, bx + 17 * u, py - hh + 1); x.lineTo(bx + 16 * u + wave * .4, py - hh + 19 * u); x.quadraticCurveTo(bx + 8 * u, py - hh + 17 * u + wave, bx, py - hh + 19 * u); x.closePath(); x.fillStyle = f.color; x.fill(); x.lineWidth = 1; x.stroke(); x.fillStyle = '#fff3d6'; x.font = '700 ' + 12 * u + 'px "Noto Serif CJK KR","Noto Serif KR",serif'; x.textAlign = 'center'; x.fillText(W.emblem(f) || '戰', bx + 8.4 * u, py - hh + 14 * u); }
    }
    loop(now) {
      if (this.closed) return; this.raf = requestAnimationFrame(this.loop); if (document.hidden) { this.at = 0; return; }
      const dt = this.at ? Math.min(.05, (now - this.at) / 1000) : 0; if (this.at && now - this.at < 15) return; this.at = now; this.clock += dt;
      if (this.phase === 'play') { let left = dt; while (left > 0 && this.phase === 'play') { const s = Math.min(.034, left); this.playing(s); left -= s; } }
      this.move(dt); this.draw();
    }
    close() {
      this.closed = true; cancelAnimationFrame(this.raf); this.observer.disconnect(); $('game').inert = $('home').inert = false;
      $('modal').classList.remove('theatre', 'on'); $('modal').dataset.lock = ''; this.box.classList.remove('combat'); this.box.replaceChildren();
    }
  }
  W.WingView = WingView;
})(window.WARFARE);
