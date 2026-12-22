/* The duel on screen. bout.js decides what happens; this file rides the horses, swings the spears and reads the player's hand.
   It borrows the challenge scene and the ending from the story duel in arena.js. */
(function (W) {
  'use strict';
  const L = W.local, t = W.t, $ = id => document.getElementById(id);
  const { sin, cos, PI, abs, min, max, hypot, atan2, exp } = Math;
  const sat = x => max(0, min(1, x)), ease = x => { x = sat(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
  const SIDES = W.boutSides, SEEN = 'warfare:strategy:duels';
  const seen = () => { try { return +localStorage.getItem(SEEN) || 0; } catch { return 0; } };

  /* ---- who fights how, in words ---- */
  const NAMED = {
    guanyu: ['Green Dragon Blade', '청룡언월도', '青龍偃月', '青龍偃月'], zhangfei: ['Roar of Changban', '장판의 호통', '長坂一喝', '長坂の一喝'],
    zhaoyun: ['Seven Times Through', '칠진칠출', '七進七出', '七進七出'], machao: ['Gale of Xiliang', '서량의 질풍', '西涼疾風', '西涼の疾風'],
    huangzhong: ['Dingjun Strike', '정군산의 일격', '定軍一擊', '定軍山の一撃'], zhangliao: ['Terror of Hefei', '합비의 공포', '威震逍遙津', '合肥の恐怖'],
    xiahoudun: ['One-Eyed Fury', '외눈의 분노', '獨眼之怒', '隻眼の怒り'], xiahouyuan: ['Five Hundred Li Ride', '삼일오백리', '三日五百里', '三日五百里'],
    ganning: ['Hundred Riders', '백기 야습', '百騎劫營', '百騎夜襲'], lumeng: ['White-Robed Crossing', '백의도강', '白衣渡江', '白衣渡江'],
    weiyan: ['Ziwu Valley Rush', '자오곡 돌파', '子午奇襲', '子午谷突破'], dengai: ['Yinping Descent', '음평 넘기', '偷渡陰平', '陰平越え'],
    zhouyu: ['Flames of Red Cliffs', '적벽의 불길', '赤壁烈火', '赤壁の炎'], luxun: ['Fire at Yiling', '이릉의 불길', '夷陵火攻', '夷陵の炎'],
    zhugeliang: ['Eightfold Array', '팔진도', '八陣圖', '八陣図'], simayi: ['Wolf’s Glance', '낭고', '狼顧', '狼顧'],
    caoren: ['Iron Wall', '철벽', '鐵壁', '鉄壁'], zhoutai: ['Twelve Wounds', '열두 상처', '十二創', '十二の傷']
  };
  const KIND = { crush: ['Sky Breaker', '파천격', '破天擊', '破天撃'], circle: ['Crescent Moon', '초승달', '新月', '三日月'], ruse: ['Rising Dragon', '승룡', '升龍', '昇竜'] };
  W.duelArt = g => {
    const id = g.id || W.game?.scn?.generals.find(x => x.id && g.name && x.name && x.name.hanja === g.name.hanja)?.id;
    const kind = W.boutArt(g.skills), n = NAMED[id] || KIND[kind];
    return { kind, name: n ? L(...n) : W.tigerName(), does: {
      crush: L('one crushing blow', '강력한 일격', '一記重擊', '強烈な一撃'), storm: L('knocks him wide open', '상대를 무방비로 만듦', '令敵門戶大開', '相手を無防備にする'),
      circle: L('restores breath and strength', '호흡과 체력 회복', '恢復氣息與體力', '呼吸と体力を回復'), ruse: L('his next attack misses', '상대의 다음 공격이 빗나감', '敵下一擊落空', '次の攻撃を外させる')
    }[kind] };
  };
  W.duelStyle = wits => ({
    bold: L('Long, hard runs of blows. He is open for longer when they end.', '길고 거센 연속 공격을 합니다. 공격이 끝나면 빈틈이 깁니다.', '連攻又長又猛，攻罷破綻也久。', '長く激しい連撃。終わると大きな隙ができる。'),
    wary: L('Short attacks. He punishes a cut into his guard and learns the side you favour.', '짧게 공격합니다. 방어한 곳을 치면 되받아치고, 자주 노리는 쪽을 외워 둡니다.', '攻勢短促。砍中他的防守必遭反擊，還會記住你慣用的方向。', '攻撃は短い。守りを打てば反撃し、よく狙う側を覚える。'),
    sly: L('He feints. A blow may change sides at the last moment.', '속임수를 씁니다. 공격 방향을 막판에 바꾸기도 합니다.', '擅長虛招，出手後可能變向。', '虚を突く。攻撃の向きが直前に変わることがある。'),
    plain: L('A soldier’s duel: steady and honest.', '정석대로 침착하게 싸웁니다.', '穩紮穩打，招式正直。', '正攻法で堅実に戦う。')
  })[wits] || '';

  // The whole duel in four lines, for the first ride and for Help.
  W.duelRules = () => [
    [L('He strikes', '상대가 공격할 때', '敵攻時', '相手の攻撃'), L('Swipe or tap toward the side it comes from to parry. Each parry opens him wider.', '공격이 오는 쪽으로 밀거나 눌러 받아내세요. 받아낼수록 빈틈이 커집니다.', '向來招方向滑動或點擊即可招架。招架越多，破綻越大。', '攻撃が来る側へスワイプかタップで受け流す。受けるほど隙が広がる。')],
    [L('He is open', '빈틈이 보일 때', '敵露破綻', '隙が見えたら'), L('Cut where his guard is not. Three different sides in a row land a heavy blow.', '방어하지 않는 쪽을 베세요. 세 방향을 차례로 다르게 베면 큰 피해를 줍니다.', '砍他沒防守的一側。連續三個不同方向可打出重擊。', '守っていない側を斬る。三方向を続けて打てば重い一撃。')],
    [L('A red blow', '붉은 공격', '紅色攻擊', '赤い攻撃'), L('It cannot be stopped. Swipe down to evade.', '막을 수 없습니다. 아래로 밀어 피하세요.', '無法格擋。向下滑動閃避。', '防げない。下へスワイプしてかわす。')],
    [L('In trouble', '위험할 때', '危急時', '危ない時'), L('Hold to guard. It is safe but costs breath and wins no opening.', '길게 눌러 막으세요. 안전하지만 호흡을 쓰고 빈틈은 생기지 않습니다.', '長按格擋。安全但耗氣息，也不會造成破綻。', '長押しで防御。安全だが呼吸を使い、隙は生まれない。')]
  ];

  /* ---- poses. `s` is the side as the player sees it: -1 left, 0 high, 1 right ---- */
  const at = side => ({ left: -1, high: 0, right: 1 })[side];
  // Third person, in the rider's own frame. `h` is his spear hand and `s` is already turned to his side of the field.
  const body = {
    rest: h => ({ hx: .38 * h, hy: 1.06, hz: .15, pitch: -.6, yaw: .42 * h, twist: -.2 * h, lean: 0 }),
    lance: (h, s) => ({ hx: .3 * h, hy: 1.12, hz: .3, pitch: s ? -.12 : -.5, yaw: .55 * s, twist: .2 * s, lean: .16 }),
    wind: (h, s) => s ? { hx: (s === h ? .5 : .22) * s, hy: 1.24, hz: .02, pitch: -.42, yaw: 1.28 * s, twist: .55 * s, lean: -.1 } : { hx: .16 * h, hy: 1.62, hz: .06, pitch: -1.95, yaw: 0, twist: 0, lean: -.2 },
    cut: (h, s) => s ? { hx: -.2 * s, hy: 1.12, hz: .52, pitch: .02, yaw: -.75 * s, twist: -.4 * s, lean: .2 } : { hx: .08 * h, hy: 1.02, hz: .58, pitch: .5, yaw: 0, twist: 0, lean: .36 },
    ward: (h, s) => s ? { hx: .34 * s, hy: 1.16, hz: .44, pitch: -1.12, yaw: .62 * s, twist: .18 * s, lean: .05 } : { hx: -.52 * h, hy: 1.66, hz: .34, pitch: -.1, yaw: 1.5 * h, twist: 0, lean: .03 },
    hurt: h => ({ hx: .5 * h, hy: .98, hz: .02, pitch: -1.25, yaw: .9 * h, twist: -.5 * h, lean: -.34 }),
    slack: h => ({ hx: .44 * h, hy: .92, hz: .12, pitch: .22, yaw: .7 * h, twist: -.34 * h, lean: .2 })
  };
  // First person, in the camera's frame: hand position, tilt, and how far the point swings left.
  const eye = {
    rest: w => ({ gx: w ? .16 : .31, gy: -.21, gz: -.54, tilt: -.06, turn: .1 }),
    lance: (w, s) => ({ gx: (w ? .14 : .27) + .05 * s, gy: -.19, gz: -.6, tilt: s ? -.05 : -.22, turn: .08 - .2 * s }),
    wind: (w, s) => s ? { gx: s < 0 ? -.12 : (w ? .24 : .42), gy: -.13, gz: -.46, tilt: -.3, turn: -1.15 * s } : { gx: w ? .1 : .2, gy: .02, gz: -.42, tilt: -1.35, turn: .1 },
    cut: (w, s) => s ? { gx: s < 0 ? (w ? .2 : .32) : -.06, gy: -.17, gz: -.86, tilt: .02, turn: .8 * s } : { gx: w ? .08 : .14, gy: -.25, gz: -.84, tilt: .34, turn: .06 },
    ward: (w, s) => s ? { gx: s < 0 ? (w ? -.13 : -.2) : (w ? .19 : .33), gy: -.17, gz: -.58, tilt: -1.08, turn: s < 0 ? .5 : -.42 } : { gx: w ? .2 : .36, gy: .12, gz: -.6, tilt: -.16, turn: 1.32 },
    hurt: w => ({ gx: w ? .24 : .42, gy: -.34, gz: -.4, tilt: -.5, turn: -.7 }),
    slack: w => ({ gx: w ? .2 : .34, gy: -.33, gz: -.46, tilt: .3, turn: -.3 })
  };
  const rider = (x, z, yaw) => ({ x, z, yaw, r: .78, mounted: true, run: 0, step: 0, cut: 0, cool: 0, guard: 0, stun: 0, dodge: 0, evade: 0, wind: 0, follow: 0, bounce: 0, motion: 0 });
  const blend = (a, b, k) => { for (const i in b) a[i] = a[i] == null ? b[i] : a[i] + (b[i] - a[i]) * k; return a; };

  class Duel extends W.Arena {
    constructor(c) {
      super(c, true);
      const g = c.game, d = c.b.duel; this.mine = g.s.gens[d[c.me]]; this.his = g.s.gens[d[c.foe]]; this.wits = g.wits?.(this.his) || 'plain'; this.art = W.duelArt(this.mine);
      this.first = seen() < 1; this.p = rider(-6.52, -.85, 0); this.q = rider(5.62, .92, PI); this.actors = [this.p, this.q]; for (const u of this.actors) W.advanceMount?.(u, 0);
      this.cover = []; this.yaw = .1; this.pitch = .19; this.guided = true; this.finished = false; this.hide = null; this.bind = null; this.slow = 0; this.flash = 0; this.hold = 0; this.mid = { x: 0, z: 0 }; this.face = 0; this.gap = 11; this.spin = .1; this.shove = 0;
      this.events = new AbortController(); this.taught = { parry: 0, cut: 0, red: 0, lance: 0 }; this.inkTime = 0; this.inkSide = 0; this.ghost = { me: 100, foe: 100 }; this.fade = 0;
      c.firstPerson = true; c.field.roam = this; c.field.endGesture(); c.field.host.classList.add('free');
      this.stage = $('field').parentElement; this.stage.classList.add('arena', 'bout'); $('box').classList.add('boutBox');
      this.build(); this.hands();
      if (!c.field.reduced && !c.b.rematch) this.callOut(); else queueMicrotask(() => { if (!c.closed) this.muster(); });
    }

    /* ---- the page ---- */
    build() {
      const arc = (side, a) => { const r = 80, p = d => (r * cos((a + d) * PI / 180)).toFixed(1) + ' ' + (r * sin((a + d) * PI / 180)).toFixed(1), path = 'M' + p(-36) + 'A' + r + ' ' + r + ' 0 0 1 ' + p(36);
        return '<g data-side="' + side + '"><path class="base" d="' + path + '"/><path class="fill" pathLength="100" d="' + path + '"/><path class="tip" transform="rotate(' + (a + 180) + ')" d="M-62 -13L-38 0L-62 13L-56 0Z"/></g>'; };
      this.stage.insertAdjacentHTML('beforeend', '<div id="brush" aria-hidden="true"></div><div class="boutTop"><div class="life mine" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="' + L('Your strength', '내 체력', '我方體力', '自分の体力') + '"><em></em><i></i></div><b class="boutTime"></b>' +
        '<div class="life his" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="' + L('His strength', '상대 체력', '敵方體力', '相手の体力') + '"><em></em><i></i></div><div class="wind" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="' + L('Breath', '호흡', '氣息', '呼吸') + '"><span>' + L('Breath', '호흡', '氣息', '呼吸') + '</span><div><i></i></div></div></div>' +
        '<svg class="dial" viewBox="-100 -100 200 200" aria-hidden="true">' + arc('left', 180) + arc('high', -90) + arc('right', 0) + '</svg><p class="duelSay" role="status"></p><div class="artName" aria-hidden="true" hidden></div>');
      const q = s => this.stage.querySelector(s); this.ink = q('#brush'); this.dial = q('.dial'); this.arcs = Object.fromEntries(SIDES.map(s => [s, this.dial.querySelector('[data-side=' + s + ']')])); this.sayBox = q('.duelSay'); this.artBox = q('.artName');
      this.bars = { me: q('.life.mine'), foe: q('.life.his') }; this.windBar = q('.wind'); this.timeBox = q('.boutTime');
      const arrow = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const key = (id, art, name, k, cls = '') => '<button type="button" data-duel="' + id + '" class="' + cls + '">' + art + '<b>' + name + '</b><kbd>' + k + '</kbd></button>';
      $('tactical').innerHTML = '<div class="duelPad"><div class="padSides">' + key('left', arrow('M20 12H5M11 5L4 12L11 19'), L('Left', '왼쪽', '左', '左'), '←') + key('high', arrow('M12 20V5M5 11L12 4L19 11'), L('High', '위', '上', '上'), '↑') + key('right', arrow('M4 12H19M13 5L20 12L13 19'), L('Right', '오른쪽', '右', '右'), '→') + '</div><div class="padMore">' +
        key('guard', W.icon('parry'), L('Hold to guard', '눌러서 방어', '長按格擋', '長押しで防御'), L('Space', '스페이스', '空白鍵', 'スペース')) + '<button type="button" data-duel="art" class="artKey"><i></i><b>' + this.art.name + '</b><small>' + this.art.does + '</small><kbd>Enter</kbd></button>' + key('evade', W.icon('feint'), L('Evade', '피하기', '閃避', 'かわす'), '↓') + '</div></div>';
      this.keysUI = Object.fromEntries([...$('tactical').querySelectorAll('[data-duel]')].map(b => [b.dataset.duel, b]));
      W.markNames?.($('tactical'));
    }
    // The first duel explains itself on one card. After that you simply ride.
    muster() {
      if (this.released || this.bout) return;
      if (!this.first) return this.ride();
      const card = this.card = document.createElement('div'), row = (a, b) => '<li><b>' + a + '</b><span>' + b + '</span></li>'; card.className = 'duelCard';
      card.innerHTML = '<h3>' + L('How to duel', '일기토 방법', '單挑要訣', '一騎討ちの心得') + '</h3><ul>' +
        W.duelRules().map(([a, b]) => row(a, b)).join('') + '</ul><button type="button" class="btn gold">' + L('Ride out', '출전', '出戰', '出陣') + '</button>';
      this.stage.append(card); const go = card.querySelector('button'); go.addEventListener('click', e => { e.stopPropagation(); this.ride(); }, { signal: this.events.signal }); go.focus({ preventScroll: true });
    }
    ride() {
      this.card?.remove(); this.card = null; const c = this.c, d = this.mine, h = this.his;
      this.bout = new W.Bout({ mine: d, his: { atk: h.atk, def: h.def, skills: h.skills, wits: this.wits }, gentle: this.first });
      c.live = true; c.frameAt = 0; c.sync(); this.say(this.first ? '' : W.nm(h) + ' · ' + W.duelStyle(this.wits), 3); W.play('march'); this.cutTo('charge');
    }
    endIntro() { const was = this.intro; super.endIntro(); if (was) this.muster(); }

    /* ---- the player's hand ---- */
    blocked() { return !!this.intro || !this.bout || this.c.paused || this.c.panelOpen || this.finished || this.c.closed || !!this.finale; }
    clearInputs() { this.touch = null; clearTimeout(this.pressing); this.bout?.input('guard', false); }
    send(what, side) {
      if (this.blocked()) return; if (what === 'guard') { this.bout.input('guard', side); return; }
      if (SIDES.includes(what)) this.bout.input('side', what); else this.bout.input(what);
      this.react(); this.c.field.dirty = true;
    }
    hands() {
      const host = this.c.field.host, on = (el, n, f) => el.addEventListener(n, f, { signal: this.events.signal });
      for (const name of ['onpointerdown', 'onpointermove', 'onpointerup', 'onpointercancel', 'onlostpointercapture']) host[name] = null;
      on(host, 'pointerdown', e => {
        if (this.blocked() || this.touch || e.button > 0) return; host.setPointerCapture(e.pointerId); this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
        this.pressing = setTimeout(() => { if (this.touch && !this.touch.moved) { this.touch.held = true; this.send('guard', true); } }, 190);
      });
      on(host, 'pointermove', e => {
        const s = this.touch; if (!s || s.id !== e.pointerId) return; const x = e.clientX - s.x, y = e.clientY - s.y;
        if (hypot(x, y) < (s.way ? 46 : e.pointerType === 'touch' ? 24 : 30)) return; const way = abs(x) > abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'high' : 'evade';
        s.x = e.clientX; s.y = e.clientY; if (way === s.way) return;            // one long stroke is one blow; a new direction is a new one
        clearTimeout(this.pressing); if (s.held) { s.held = false; this.send('guard', false); }      // from guard straight into a stroke
        s.moved = true; s.way = way; this.send(way);
      });
      const lift = e => { const s = this.touch; if (!s || s.id !== e.pointerId) return; clearTimeout(this.pressing); this.touch = null; if (s.held) return this.send('guard', false); if (s.moved || e.type !== 'pointerup') return;
        // A tap: which side of the rival was it on?
        const r = host.getBoundingClientRect(), x = e.clientX - r.left - (this.spot?.x ?? r.width / 2), y = e.clientY - r.top - (this.spot?.y ?? r.height * .45); this.send(y < 0 && abs(x) < abs(y) * 1.1 ? 'high' : x < 0 ? 'left' : 'right'); };
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(host, n, lift);
      on(host, 'contextmenu', e => e.preventDefault());
      for (const [id, b] of Object.entries(this.keysUI)) {
        on(b, 'pointerdown', e => { if (e.button > 0) return; e.preventDefault(); if (id === 'guard') { b.setPointerCapture(e.pointerId); this.send('guard', true); } else this.send(id); });
        if (id === 'guard') for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(b, n, () => this.send('guard', false));
        on(b, 'click', e => { if (e.detail || id === 'guard') return; this.send(id); });
        on(b, 'contextmenu', e => e.preventDefault());
      }
      const keys = { ArrowLeft: 'left', KeyA: 'left', KeyJ: 'left', ArrowUp: 'high', KeyW: 'high', KeyI: 'high', ArrowRight: 'right', KeyD: 'right', KeyL: 'right', ArrowDown: 'evade', KeyS: 'evade', KeyK: 'evade', Enter: 'art', KeyF: 'art' };
      on(document, 'keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey || this.blocked()) return; const own = e.target.closest?.('button,select,a'); if (own && !own.dataset.duel && (e.code === 'Space' || e.code === 'Enter')) return;
        if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) this.send('guard', true); return; } if (!keys[e.code]) return; e.preventDefault(); if (!e.repeat) this.send(keys[e.code]);
      });
      on(document, 'keyup', e => { if (e.code === 'Space') this.send('guard', false); }); on(window, 'blur', () => this.clearInputs());
    }
    action() {}

    /* ---- what the rules report, turned into blows and sounds ---- */
    say(line, life = 1.1, tone = '') { this.line = line; this.lineLife = life; if (this.sayBox.textContent !== line) { this.sayBox.textContent = line; if (line) W.markNames?.(this.sayBox); } this.sayBox.dataset.tone = tone; this.sayBox.classList.toggle('on', !!line); }
    word(kind, at) { this.c.impactWord(kind, at); }
    spark(k = .6, y = 2, life = .31) { const { p, q } = this; this.impact = { x: mix(p.x, q.x, k), y, z: mix(p.z, q.z, k) }; this.flash = this.c.field.reduced ? 0 : life; return this.impact; }
    shake(ms) { if (!this.c.field.reduced) this.hold = max(this.hold, ms); }
    react() {
      const b = this.bout, { p, q } = this, side = { left: L('the left', '왼쪽', '左側', '左'), high: L('above', '위', '上方', '上'), right: L('the right', '오른쪽', '右側', '右') };
      for (const e of b.events.splice(0)) {
        if (e.k === 'wind') { this.swing = null; if (!e.red) W.play('swish'); if (e.red) { W.play('drums'); if (this.taught.red++ < 2 || this.first) this.say(L('Unstoppable! Evade!', '막을 수 없습니다! 피하세요!', '無法格擋！快閃避！', '防げない！かわせ！'), 1.1, 'bad'); } }
        else if (e.k === 'turn') { this.feinted = true; }
        else if (e.k === 'parry') { this.taught.parry++; this.answer = { side: e.side, t: .2 }; this.word(e.sharp ? 'counter' : 'turned', this.spark(.5, 2.05)); W.play('steel'); if (e.sharp) W.play('cue'); this.shake(e.sharp ? .1 : .05); this.shove = .5; if (e.sharp) { this.slow = max(this.slow, .3); this.say(L('Perfect parry!', '완벽한 방어!', '完美招架！', '見事な受け流し！'), .8, 'good'); } }
        else if (e.k === 'block') { this.word('guard', this.spark(.42, 1.95)); W.play('steel'); this.shake(.05); this.shove = -.35; if (this.first) this.say(L('Safe, but it wins no opening. Parry instead!', '안전하지만 빈틈은 없습니다. 받아쳐 보세요!', '安全，但沒有破綻。試著招架！', '安全だが隙は生まれない。受け流そう！'), 1.5); }
        else if (e.k === 'evade' || e.k === 'wide') { W.play('cue'); this.slow = max(this.slow, e.red ? .42 : .15); if (e.red) this.say(L('Clean away!', '깔끔하게 피했습니다!', '漂亮閃過！', '見事にかわした！'), .8, 'good'); if (e.k === 'wide') this.say(L('He strikes at nothing!', '허공을 칩니다!', '他撲了個空！', '空を切った！'), .9, 'good'); }
        else if (e.k === 'dodge') { p.dodge = .42; p.dashSide = e.side === 'right' ? -1 : 1; p.dash = this.face + p.dashSide * PI / 2; this.lane = { from: this.face, to: this.face - p.dashSide * .5, t: 0 }; }
        else if (e.k === 'winded') { W.play('drums'); this.say(L('Out of breath!', '숨이 찼습니다!', '氣力耗盡！', '息切れ！'), 1.2, 'bad'); }
        else if (e.k === 'tired') this.say(L('Not enough breath to evade', '피할 호흡이 모자랍니다', '氣息不足，無法閃避', '呼吸が足りずかわせない'), .9, 'bad');
        else if (e.k === 'ready') { W.play('cue'); this.say(this.art.name + L(' is ready', ' 준비 완료', ' 已就緒', ' 準備完了'), 1.3, 'good'); }
        else if (e.k === 'open') { this.swing = null; if (this.first && this.taught.cut < 3) this.say(L('He is open! Cut where his guard is not.', '빈틈입니다! 방어하지 않는 쪽을 베세요.', '破綻！砍他沒防守的一側。', '隙あり！守っていない側を斬れ。'), 2.2, 'good'); }
        else if (e.k === 'clang') { this.myCut = { side: e.side, t: 0, stop: true }; this.answer = { side: e.side, t: .3, his: true }; this.word('turned', this.spark(.62, 2)); W.play('steel'); this.shove = -.4; this.say(L('His guard was there', '방어에 막혔습니다', '砍中了他的防守', '守りに阻まれた'), .8, 'bad'); }
        else if (e.k === 'answer') this.say(L('He strikes back!', '되받아칩니다!', '他立刻反擊！', '反撃してくる！'), .8, 'bad');
        else if (e.k === 'aim') { W.play('select'); }
        else if (e.k === 'clash') { this.word('melee', this.spark(.5, 2.1)); W.play('steel'); this.shake(.12); this.slow = max(this.slow, .5); this.say(L('Lances cross on the same side', '같은 쪽에서 창이 부딪칩니다', '雙槍在同一側相撞', '同じ側で槍がぶつかる'), 1.2); }
        else if (e.k === 'wheel') { W.play('drums'); this.say(L('He wheels round to charge again!', '말을 돌려 다시 돌진합니다!', '他勒馬回頭，再次衝鋒！', '馬首を返し、再び突撃！'), 1.6); }
        else if (e.k === 'charge') { W.play('charge'); this.cutTo('charge'); if (this.taught.lance++ < 1 || this.first) this.say(L('Watch his lance. Aim yours at another side!', '상대의 창끝을 보고 다른 쪽을 겨누세요!', '看準他的長槍，瞄準另一側！', '相手の槍を見て、別の側を狙え！'), 2.4); }
        else if (e.k === 'art') this.perform(e);
        else if (e.k === 'hit') this.struck(e, side);
        else if (e.k === 'over') this.closing(e.who);
      }
    }
    struck(e, side) {
      const mine = e.who === 'foe', u = mine ? this.q : this.p, fatal = e.left <= 0;
      if (mine) {
        this.taught.cut++; if (!e.art && !e.lance) this.myCut = { side: e.side, t: 0 }; this.word(e.art ? W.boutArts[this.art.kind].special : e.finish ? 'finish' : e.lance ? 'break' : 'thrust', this.spark(.8, 2)); W.play(e.finish || e.art ? 'break' : 'hit'); this.shake(e.finish || e.art || e.lance ? .13 : .05); this.shove = e.finish ? .9 : .3;
        u.flinch = .3; if (e.finish || e.art || e.lance) { u.stun = .6; this.slow = max(this.slow, e.lance ? .55 : .4); }
        if (e.finish) this.say(L('Three sides! A heavy blow', '세 방향 연속! 강력한 일격', '三面連擊！重創！', '三方向！重い一撃'), 1.1, 'good'); else if (e.lance) this.say(L('Your lance strikes home!', '창이 명중했습니다!', '長槍命中！', '槍が命中！'), 1.2, 'good');
        if (!this.raged && this.bout.raging && !fatal) { this.raged = true; this.eyes(this.his); this.after = L('He is hurt and fights harder now', '상처를 입고 더 거세게 싸웁니다', '他負傷後攻勢更猛', '手負いとなり、攻めが激しくなる'); }
      } else {
        this.word(e.red ? 'break' : 'strike', this.spark(.14, 1.95)); W.play('hit'); this.shake(.09); this.shove = -.8; u.flinch = .34; if (e.red || e.lance) u.stun = .55; this.stage.classList.remove('hurt'); void this.stage.offsetWidth; this.stage.classList.add('hurt');
        this.say(e.lance ? L('His lance finds you', '상대의 창에 맞았습니다', '你中了一槍', '相手の槍を受けた') : e.red ? L('That one must be evaded', '붉은 공격은 피해야 합니다', '紅色攻擊必須閃避', '赤い攻撃はかわすしかない') : this.feinted ? L('A feint! It came from ' + side[e.side], '속임수! ' + side[e.side] + '에서 왔습니다', '虛招！實從' + side[e.side] + '來', '虚を突かれた！' + side[e.side] + 'から') : e.wrong ? L('It came from ' + side[e.side], side[e.side] + '에서 왔습니다', '他從' + side[e.side] + '攻來', side[e.side] + 'からの攻撃だった') : this.first ? L('Parry toward ' + side[e.side], side[e.side] + '으로 받아내세요', '向' + side[e.side] + '招架', side[e.side] + 'へ受け流そう') : '', 1.2, 'bad');
      }
      this.feinted = false;
    }
    // A signature move leaves the saddle. The rules wait while it is in the air.
    perform(e) {
      const { p } = this; p.special = e.special; p.motion = .58; this.air = 1.15; p.cut = .48; this.slow = 0; this.swing = null; this.eyes(this.mine); W.play('charge');
      this.artBox.textContent = this.art.name; this.artBox.hidden = false; W.markNames?.(this.artBox); this.say('', 0);
    }
    eyes(g) { if (this.c.field.reduced) return; const art = W.campaign.face(g); if (!art) return; this.glance?.remove(); const el = this.glance = document.createElement('div'); el.className = 'inkGlance flash'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i>' + art + '</i>'; el.dataset.side = g === this.mine ? 'shu' : 'wei'; this.stage.insertBefore(el, this.ink); el.addEventListener('animationend', () => el.remove(), { once: true }); setTimeout(() => el.remove(), 1200); }
    closing(who) {
      if (who === 'tie') return this.settle(); const { p, q } = this;
      this.finale = { t: 0, who, art: this.air > 0 || q.wind > 0 || p.motion > 0, hit: false }; this.say('', 0); this.swing = null;
      if (this.finale.art) return; if (this.scene === 'charge') { this.cutTo('ring'); this.gap = 3.6; this.place(); }
      if (who === 'me') { p.special = W.boutArts[this.art.kind].special; p.motion = .58; p.cut = .48; this.air = 1.5; } else { q.style = 'lance'; q.duration = 1.3; q.wind = .69; this.dive = true; }
    }

    /* ---- staging: where the two horses are ---- */
    cutTo(scene) {                      // a hard cut, covered by a stroke of ink
      const s = this.stage; if (!this.c.field.reduced) { s.classList.remove('wipe'); void s.offsetWidth; s.classList.add('wipe'); }
      this.scene = scene; this.passing = 0; const { p, q } = this;
      if (scene === 'charge') { this.face = 0; this.mid = { x: 0, z: 0 }; this.gap = 22; this.side = .8; } else { this.face = -.25 + .5 * Math.random(); this.gap = 5; this.side = 0; }
      this.place(); for (const u of this.actors) { u.run = 0; u.ride = null; u.stun = u.flinch = 0; W.advanceMount?.(u, 0); if (u.points) u.points.length = 0; } this.yaw = this.face; this.spin = Math.random() < .5 ? .09 : -.09;
    }
    place() {
      const { p, q } = this, c = cos(this.face), s = sin(this.face), g = this.gap / 2, w = this.side || 0;
      p.x = this.mid.x - g * c - w * s; p.z = this.mid.z - g * s + w * c; q.x = this.mid.x + g * c + w * s; q.z = this.mid.z + g * s - w * c; p.yaw = w ? this.face : atan2(q.z - p.z, q.x - p.x); q.yaw = p.yaw + PI;
    }
    move(dt) {
      const b = this.bout, { p, q } = this;
      if (this.scene === 'charge') {
        const u = sat(b.t / b.span), h = u < .3 ? u * u / .6 / .85 : (u - .15) / .85; if (b.phase === 'charge') { this.gap = mix(22, 2.9, h); p.rush = q.rush = 1; }
        else if (this.passing < .34) { this.passing += dt; this.gap -= dt * 8.5; p.rush = q.rush = 0; } else return this.cutTo('ring');
        this.place();
      } else {
        const want = this.finale ? 3.2 : b.phase === 'open' ? 3.05 : b.phase === 'face' ? 4.3 : this.dive ? 3.6 : 3.35 - (this.swing ? .3 : 0), lunge = this.myCut && this.myCut.t < .26 ? -.25 : 0;
        this.gap += (want + lunge - this.gap) * (1 - exp(-dt * (b.phase === 'assault' ? 4.6 : 6))) + this.shove * dt * 5; this.shove *= exp(-dt * 7); this.gap = max(2.7, this.gap);
        if (this.lane) { this.lane.t += dt / .4; this.face = mix(this.lane.from, this.lane.to, ease(this.lane.t)); if (this.lane.t >= 1) this.lane = null; } else this.face += this.spin * dt * (b.phase === 'face' ? 2.2 : this.finale ? 0 : 1);
        // The ring drifts back to the middle of the field, away from the ranks.
        this.mid.x *= exp(-dt * .3); this.mid.z *= exp(-dt * .3); p.rush = q.rush = 0; this.place();
      }
      const turn = atan2(sin(this.face - this.yaw), cos(this.face - this.yaw)); this.yaw += turn * (1 - exp(-dt * 7));
      for (const u of this.actors) { const d = hypot(u.x - (u.ox ?? u.x), u.z - (u.oz ?? u.z)), v = d / max(dt, .001); u.ox = u.x; u.oz = u.z; if (v > 30) continue; const len = 1.64 + 1.96 * min(1, v / 5.65); u.strideMetres = mix(u.strideMetres || len, len, 1 - exp(-dt * 12)); u.step += d * 2 * PI / u.strideMetres; u.run += (min(1, v / 2.05) - u.run) * min(1, dt * 13); W.advanceMount?.(u, dt, u === p); }
    }

    /* ---- where each spear is ---- */
    pose(dt) {
      const b = this.bout, { p, q } = this, w = this.c.field.cam.aspect < 1, turn = i => i ? -1 : 1;       // left on screen is the rider's own left, and the rival's right
      const set = (u, i, name, side, k) => { const s = side == null ? 0 : -at(side) * turn(i), h = i ? 1 : -1; u.rig = blend(u.rig || {}, body[name](h, s), k); if (!i) p.eye = blend(p.eye || {}, eye[name](w, side == null ? 0 : at(side)), k); };
      const fast = 1 - exp(-dt * 22), calm = 1 - exp(-dt * 11);
      // The rival.
      q.slash = false; const blow = b.blow;
      const end = this.finished && b.over !== 'tie' ? b.over : null;      // the winner lifts his spear, the loser sags in the saddle
      if (end) set(q, 1, end === 'foe' ? 'wind' : 'slack', end === 'foe' ? 'high' : null, calm);
      else if (this.dive || q.wind > 0) { /* the leap has its own pose */ }
      else if (q.flinch > 0) set(q, 1, 'hurt', null, fast);
      else if (this.answer?.his) set(q, 1, 'ward', this.answer.side, fast);
      else if (this.scene === 'charge') set(q, 1, 'lance', b.lance.side, calm);
      else if (this.swing) { this.swing.t += dt; q.slash = true; set(q, 1, 'cut', this.swing.side, 1 - exp(-dt * 26)); if (this.swing.t > .3) this.swing = null; }
      else if (blow) { set(q, 1, 'wind', blow.shown, 1 - exp(-dt * (blow.left < .3 ? 20 : 13))); if (blow.left < .11 && !blow.red) this.swing = { side: blow.side, t: 0 }; }
      else if (b.phase === 'open') set(q, 1, this.bout.window < .3 ? 'ward' : 'ward', b.ward, 1 - exp(-dt * 15));
      else if (b.phase === 'face') set(q, 1, 'ward', b.ward, calm); else set(q, 1, 'rest', null, calm);
      // You.
      p.slash = false;
      if (end) set(p, 0, end === 'me' ? 'wind' : 'slack', end === 'me' ? 'high' : null, calm);
      else if (p.flinch > 0) set(p, 0, 'hurt', null, fast);
      else if (this.myCut) { const m = this.myCut; m.t += dt; if (m.t < .07) set(p, 0, 'wind', m.side, 1 - exp(-dt * 40)); else { p.slash = true; set(p, 0, m.stop ? 'ward' : 'cut', m.side, 1 - exp(-dt * 24)); } if (m.t > .3) this.myCut = null; }
      else if (this.answer && !this.answer.his) set(p, 0, 'ward', this.answer.side, fast);
      else if (this.scene === 'charge') set(p, 0, 'lance', b.lance.choice, calm);
      else if (b.stance) set(p, 0, 'ward', b.stance.side, 1 - exp(-dt * 30));
      else if (b.guarding) set(p, 0, 'ward', 'high', fast);
      else if (b.winded > 0) set(p, 0, 'slack', null, calm); else set(p, 0, 'rest', null, calm);
      if (this.answer && (this.answer.t -= dt) <= 0) this.answer = null;
      for (const u of this.actors) { for (const k of ['stun', 'dodge', 'follow', 'flinch', 'bounce']) u[k] = max(0, (u[k] || 0) - dt); }
    }

    /* ---- time ---- */
    tick(real) {
      const b = this.bout, { p, q } = this; if (this.released || !b) return; let dt = real; this.fade = real;
      if (this.finished) { this.renderDelta = dt * .5; this.recover -= dt; this.inkTime = max(0, this.inkTime - dt); this.flash = max(0, this.flash - dt); this.pose(dt * .5); for (const u of this.actors) if (u.motion) u.motion = max(0, u.motion - dt * .5); this.hud(); if (this.recover <= 0) this.resolve(); return; }
      if (this.slow > 0) { this.slow = max(0, this.slow - dt); dt *= this.c.field.reduced ? .7 : .34 + .66 * (1 - min(1, this.slow / .16)); }
      if (this.hold > 0) { const h = min(dt, this.hold); this.hold -= h; dt -= h * .92; }
      // While you learn, he waits for you a little.
      if (this.first && !this.finale) { if (b.blow && !b.stance && this.taught.parry < 3 && b.blow.left < .75) dt *= .5; else if (b.phase === 'open' && this.taught.cut < 4) dt *= .55; else if (b.phase === 'charge' && !b.lance.choice && b.t > 1.2) dt *= .6; }
      this.renderDelta = dt; this.flash = max(0, this.flash - dt); if (this.lineLife > 0 && (this.lineLife -= real) <= 0) { this.say(this.after || '', this.after ? 1.5 : 0); this.after = ''; }
      if (this.air > 0) { this.air -= dt; const long = this.finale ? 1.5 : 1.15; p.motion = max(0, .58 * this.air / long); p.cut = max(0, p.motion - .1); if (this.air <= 0) { p.motion = p.cut = 0; p.special = null; this.artBox.hidden = true; } }
      if (!this.finale) { b.tick(dt); this.react(); }
      // The blow that cannot be stopped is a leap from the saddle.
      if (!this.finale) { const red = b.blow?.red ? b.blow : null; if (red) { q.style = 'lance'; q.duration = red.total; q.wind = max(.001, red.left); this.dive = true; } else if (this.dive) { this.dive = false; q.wind = 0; q.follow = .3; q.rig = null; } }
      this.pose(dt); if (!this.released) this.move(dt); this.finish(dt); if (!this.released) this.hud();
    }
    finish(dt) {
      const f = this.finale; if (!f || this.finished) return; f.t += dt; const { q } = this; if (this.dive && !f.art) q.wind = max(0, q.wind - dt * .8);
      if (!f.hit && f.t > (f.art ? .05 : f.who === 'me' ? .8 : .82)) {
        f.hit = true; if (!f.art) { this.word('finish', this.spark(f.who === 'me' ? .82 : .15, 2)); W.play('break'); this.shake(.2); (f.who === 'me' ? q : this.p).stun = .7; (f.who === 'me' ? q : this.p).flinch = 1.4; } this.slow = .8; this.dive = false; q.wind = 0;
      }
      if (f.t > (f.art ? .9 : 1.45)) this.settle();
    }
    settle() {
      if (this.finished) return; const { c, bout } = this, b = c.b, d = b.duel, s = bout.score(); this.finished = true; this.recover = 2.3; this.clearInputs(); this.stage.classList.add('done'); if (bout.over === 'me') { c.firstPerson = false; c.field.dirty = true; }
      d.score[c.me] = s.A; d.score[c.foe] = s.D; d.won = bout.over === 'tie' ? 'tie' : bout.over === 'me' ? c.me : c.foe; b.log.push({ duel: d }); try { localStorage.setItem(SEEN, String(seen() + 1)); } catch {}
      const won = d.won === c.me; this.ink.innerHTML = d.won === 'tie' ? '' : W.campaign.face(c.game.s.gens[d[d.won]]) || ''; this.ink.hidden = !this.ink.firstChild; this.inkTime = 1.8; this.inkSide = won ? 0 : 1;
      this.say(d.won === 'tie' ? t('closeDraw') : (pct => won ? L('Duel won! Your army fights ' + pct + '% stronger.', '일기토 승리! 아군이 ' + pct + '% 강해집니다.', '單挑得勝！我軍戰力 +' + pct + '%。', '一騎討ちに勝利！自軍の戦力 +' + pct + '%。') : L('Duel lost. Their army fights ' + pct + '% stronger.', '일기토 패배. 적군이 ' + pct + '% 강해집니다.', '單挑落敗。敵軍戰力 +' + pct + '%。', '一騎討ちに敗北。敵軍の戦力 +' + pct + '%。'))(Math.round(100 * W.duelEdge(b))), 9, won ? 'good' : d.won === 'tie' ? '' : 'bad'); W.play(won ? 'win' : d.won === 'tie' ? 'select' : 'lose'); c.showScore(); this.hud();
    }

    /* ---- the marks on screen ---- */
    mark(x, y, size) {                  // called by the 3D view with the rival's chest in per cent of the stage
      const h = this.c.field.host; this.spot = { x: h.clientWidth * x / 100, y: h.clientHeight * y / 100 }; const s = max(150, min(size, h.clientWidth * .74, h.clientHeight * .7)); this.dial.style.width = this.dial.style.height = s + 'px'; this.dial.style.transform = 'translate(' + (this.spot.x - s / 2) + 'px,' + (this.spot.y - s / 2) + 'px)';
    }
    hud() {
      const b = this.bout; if (this.released) return; const show = !!b && !this.finished && !this.finale && !this.intro && !(this.air > 0) && this.scene; this.dial.classList.toggle('on', !!show);
      if (b) {
        const blow = b.blow, charge = b.phase === 'charge'; let lit = null, k = 0, mode = '';
        if (charge) { lit = b.lance.side; k = sat(b.t / b.span); mode = 'lance'; } else if (blow) { lit = blow.shown; k = 1 - blow.left / blow.total; mode = blow.red ? 'red' : 'blow'; }
        for (const s of SIDES) {
          const g = this.arcs[s], ward = !charge && !blow && (b.phase === 'open' || b.phase === 'face') && b.ward === s, cls = [lit === s || mode === 'red' ? mode : '', ward ? 'ward' : '', b.phase === 'open' && !ward ? 'gap' : '', b.stance?.side === s || charge && b.lance.choice === s ? 'mine' : '', lit === s && mode === 'blow' && blow.left < W.boutRules.parry ? 'now' : ''].join(' ').trim();
          if (g.getAttribute('class') !== cls) g.setAttribute('class', cls); g.style.setProperty('--k', lit === s || mode === 'red' ? (100 - 100 * k).toFixed(0) : 100);
        }
        for (const who of ['me', 'foe']) { const v = b.hp[who], el = this.bars[who]; this.ghost[who] = max(v, this.ghost[who] - this.fade * (this.finale || this.finished ? 90 : 26)); el.lastChild.style.width = v + '%'; el.firstChild.style.width = this.ghost[who] + '%'; el.setAttribute('aria-valuenow', Math.round(v)); }
        this.windBar.querySelector('i').style.width = b.breath + '%'; this.windBar.setAttribute('aria-valuenow', Math.round(b.breath)); this.windBar.classList.toggle('low', b.breath < 28 || b.winded > 0);
        const left = Math.ceil(max(0, W.boutRules.span - b.time)); if (this.timeBox.textContent !== String(left)) this.timeBox.textContent = left;
        const art = this.keysUI.art, full = b.spirit >= 100; art.style.setProperty('--charge', b.spirit + '%'); art.classList.toggle('full', full); art.disabled = !full || this.blocked() && !this.c.paused; this.keysUI.guard.classList.toggle('held', b.guarding);
      }
      this.stage.classList.toggle('fought', !!b && (b.exchanges > 0 || !!this.finale || this.finished));
      this.ink.className = (this.finished && this.inkTime > 0 ? 'visible ' : '') + (this.inkSide ? 'jiang' : 'zhao');
      this.stage.classList.toggle('takingBreak', this.c.paused);
    }
    release() {
      if (this.released) return; this.intro && (this.dialogue.remove(), $('box')?.classList.remove('mustering'), this.intro = null); this.released = true; clearTimeout(this.pressing); this.events.abort();
      this.stage.classList.remove('arena', 'bout', 'fought', 'done', 'wipe', 'hurt', 'takingBreak'); $('box')?.classList.remove('boutBox');
      for (const el of [this.ink, this.dial, this.sayBox, this.artBox, this.card, this.glance, this.stage.querySelector('.boutTop')]) el?.remove(); this.c.field.host.classList.remove('free', 'riding'); this.c.field.controls();
    }
  }
  W.Duel = Duel;
})(window.WARFARE);
