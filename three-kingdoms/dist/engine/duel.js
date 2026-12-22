/* The duel on screen: a fighting game in a ring of soldiers. bout.js decides what happens; this file moves the bodies,
   follows them with a camera and reads the player's hand. The challenge scene and the ending come from arena.js. */
(function (W) {
  'use strict';
  const L = W.local, t = W.t, $ = id => document.getElementById(id);
  const { sin, cos, PI, abs, min, max, hypot, atan2, exp, tan } = Math;
  const sat = x => max(0, min(1, x)), ease = x => { x = sat(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, wrap = a => atan2(sin(a), cos(a));
  const SEEN = 'warfare:strategy:fights';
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
      crush: L('leaps in for one crushing blow', '뛰어들어 내리치는 강력한 일격', '躍起重擊', '跳び込んで叩きつける一撃'), storm: L('whirls through him, four cuts', '회전하며 네 번 벱니다', '旋身四連斬', '回転しながら四度斬る'),
      circle: L('sweeps all round and restores strength', '사방을 휩쓸고 체력을 되찾습니다', '橫掃四方並恢復體力', '周囲を薙ぎ払い、体力を回復'), ruse: L('vanishes and strikes from behind', '사라졌다가 뒤에서 공격합니다', '隱身後從背後出擊', '姿を消し、背後から斬る')
    }[kind] };
  };
  const GLAIVE = ['guanyu', 'xuhuang', 'weiyan', 'caozhang', 'guohuai', 'menghuo', 'dingfeng', 'huanggai'], SWORD = ['liubei', 'caocao', 'sunquan', 'zhouyu', 'zhugeliang', 'luxun', 'simayi', 'xunyu', 'pangtong', 'lusu', 'caopi', 'caorui', 'simazhao', 'zhonghui', 'shixie', 'liushan', 'zhugeke', 'sunliang', 'liuzhang', 'zhanglu'];
  const idOf = g => g.id || W.game?.scn?.generals.find(x => x.id && g.name && x.name && x.name.hanja === g.name.hanja)?.id;
  W.duelArm = g => { const id = idOf(g); return GLAIVE.includes(id) ? 'glaive' : SWORD.includes(id) ? 'sword' : 'spear'; };
  W.duelArmName = g => ({ glaive: L('Glaive: wide, heavy, slow', '언월도: 넓고 무겁고 느림', '長刀：寬而重，較慢', '偃月刀：広く重いが遅い'), sword: L('Sword: quick, short reach', '검: 빠르지만 짧음', '劍：迅捷但較短', '剣：速いが短い'), spear: L('Spear: long reach', '창: 긴 사거리', '長槍：攻擊距離長', '槍：間合いが長い') })[W.duelArm(g)];
  W.duelStyle = wits => ({
    bold: L('Walks straight in and swings hard. Make him miss, then strike.', '곧장 다가와 세게 휘두릅니다. 피한 뒤 공격하세요.', '直逼而來，出手沉重。先讓他落空，再出擊。', 'まっすぐ迫り、強く振るう。かわしてから打て。'),
    wary: L('Keeps his distance, guards well and punishes a careless attack. Break his guard with heavy blows.', '거리를 두고 잘 막으며 섣부른 공격을 응징합니다. 강타로 방어를 무너뜨리세요.', '保持距離，善守，專懲莽攻。用重擊破防。', '間合いを保ち、よく防ぎ、軽率な攻めを罰する。強打で守りを崩せ。'),
    sly: L('Circles, dodges and feints. Wait for the real blow.', '빙빙 돌며 피하고 속임수를 씁니다. 진짜 공격을 기다리세요.', '遊走、閃避、虛招。等他真正出手。', '回り込み、かわし、惑わす。本当の一撃を待て。'),
    plain: L('A soldier’s fighter: solid, with no bad habits.', '빈틈없이 정석대로 싸웁니다.', '穩健紮實，沒有壞習慣。', '堅実で、癖のない戦い方。')
  })[wits] || '';
  // The whole fight in five lines, for the first duel and for Help.
  W.duelRules = () => [
    [L('Strike', '공격', '攻擊', '攻撃'), L('Tap up to three times. End with Heavy for a sweep or a leaping blow. Running at him, it becomes a lunge.', '세 번까지 이어집니다. 강타로 끝내면 휩쓸기나 도약 공격, 달려가며 누르면 돌진 찌르기입니다.', '可連擊三次。以重擊收尾是橫掃或躍擊；奔向對手時是突刺。', '三回まで続く。強打で締めると薙ぎ払いか跳び込み、走り込みながらだと突進になる。')],
    [L('Heavy', '강타', '重擊', '強打'), L('Slow, but it breaks a guard. Move toward him for a leap, sideways for a sweep.', '느리지만 방어를 깨뜨립니다. 앞으로 움직이면 도약, 옆으로 움직이면 휩쓸기입니다.', '較慢，但能破防。向前是躍擊，向側是橫掃。', '遅いが守りを崩す。前へで跳び込み、横へで薙ぎ払い。')],
    [L('Guard', '방어', '格擋', '防御'), L('Hold it to stop strikes. Raise it at the last moment to turn the blow and stagger him.', '누르고 있으면 공격을 막습니다. 마지막 순간에 올리면 튕겨 내어 상대가 비틀거립니다.', '按住可擋攻擊。最後一刻舉起可彈開，令他踉蹌。', '押し続けて攻撃を防ぐ。直前に上げれば弾き、相手がよろめく。')],
    [L('Dodge', '회피', '閃避', '回避'), L('Rolls the way you are moving, and no blow can touch you. Then hit back while he recovers.', '움직이는 방향으로 구르며 맞지 않습니다. 상대가 자세를 되찾기 전에 반격하세요.', '朝移動方向翻滾，期間不會被擊中。趁他收招時反擊。', '動いている方向へ転がり、その間は当たらない。相手が立て直す前に反撃しよう。')],
    [L('Breath', '호흡', '氣息', '呼吸'), L('Every blow and dodge spends it. Swing without rest and your arms turn to lead.', '공격하고 피할 때마다 줄어듭니다. 쉬지 않고 휘두르면 팔이 무거워집니다.', '出招與閃避都會消耗。不停揮擊，手臂會越來越沉。', '攻撃や回避で減る。休まず振ると腕が鉛になる。')]
  ];

  /* ---- poses. `h` is the side of the weapon hand. Coiling is +h, letting go is -h. ---- */
  const P = {
    idle: h => ({ hx: .33 * h, hy: 1.0, hz: .2, pitch: -.34, yaw: -.12 * h, twist: .3 * h, lean: .07, sink: .06, wide: .03, lunge: .12, grip: .44 }),
    walk: h => ({ hx: .33 * h, hy: 1.0, hz: .18, pitch: -.5, yaw: -.05 * h, twist: .2 * h, lean: .1, sink: .03, wide: 0, lunge: 0, grip: .44 }),
    chopA: h => ({ hx: .3 * h, hy: 1.58, hz: -.04, pitch: -2.15, yaw: .2 * h, twist: .4 * h, lean: -.12, sink: .02, wide: .03, lunge: .1, grip: .34 }),
    chopB: h => ({ hx: .08 * h, hy: 1.06, hz: .52, pitch: .34, yaw: -.1 * h, twist: -.4 * h, lean: .3, sink: .12, wide: .04, lunge: .6, grip: .4 }),
    riseA: h => ({ hx: .06 * h, hy: .84, hz: .2, pitch: .8, yaw: -.7 * h, twist: -.55 * h, lean: .28, sink: .16, wide: .04, lunge: .3, grip: .36 }),
    riseB: h => ({ hx: .26 * h, hy: 1.5, hz: .4, pitch: -1.15, yaw: .35 * h, twist: .3 * h, lean: -.04, sink: .02, wide: .04, lunge: .55, grip: .36 }),
    thrustA: h => ({ hx: .36 * h, hy: 1.12, hz: -.34, pitch: -.04, yaw: -.6 * h, twist: .72 * h, lean: -.06, sink: .1, wide: .04, lunge: .05, grip: .52 }),
    thrustB: h => ({ hx: .06 * h, hy: 1.2, hz: .66, pitch: -.02, yaw: .5 * h, twist: -.52 * h, lean: .34, sink: .17, wide: .03, lunge: .95, grip: .2 }),
    overA: h => ({ hx: .16 * h, hy: 1.74, hz: -.1, pitch: -2.6, yaw: 0, twist: .22 * h, lean: -.32, sink: .06, wide: .06, lunge: 0, grip: .3 }),
    overB: h => ({ hx: .03 * h, hy: .9, hz: .58, pitch: .62, yaw: 0, twist: -.16 * h, lean: .56, sink: .24, wide: .07, lunge: .8, grip: .36 }),
    sweepA: h => ({ hx: .46 * h, hy: .98, hz: -.02, pitch: .04, yaw: 1.25 * h, twist: .85 * h, lean: .12, sink: .2, wide: .09, lunge: .1, grip: .3 }),
    sweepB: h => ({ hx: -.14 * h, hy: .96, hz: .46, pitch: .1, yaw: -1.2 * h, twist: -.95 * h, lean: .2, sink: .22, wide: .09, lunge: .45, grip: .3 }),
    leapA: h => ({ hx: .14 * h, hy: 1.72, hz: -.06, pitch: -2.5, yaw: 0, twist: .2 * h, lean: -.2, sink: 0, wide: .05, lunge: .1, grip: .3, tuck: 1 }),
    leapB: h => ({ hx: .03 * h, hy: .92, hz: .56, pitch: .6, yaw: 0, twist: -.16 * h, lean: .6, sink: .26, wide: .07, lunge: .75, grip: .36 }),
    spinA: h => ({ hx: .44 * h, hy: 1.1, hz: .1, pitch: .02, yaw: 1.1 * h, twist: .6 * h, lean: .1, sink: .16, wide: .09, lunge: .1, grip: .3 }),
    spinB: h => ({ hx: .44 * h, hy: 1.12, hz: .16, pitch: .03, yaw: 1.0 * h, twist: .3 * h, lean: .12, sink: .12, wide: .1, lunge: .2, grip: .3 }),
    guard: h => ({ hx: .2 * h, hy: 1.02, hz: .42, pitch: -1.02, yaw: -.62 * h, twist: .12 * h, lean: .02, sink: .13, wide: .06, lunge: .16, grip: .5 }),
    block: h => ({ hx: .22 * h, hy: 1.0, hz: .3, pitch: -1.1, yaw: -.7 * h, twist: .2 * h, lean: -.2, sink: .16, wide: .06, lunge: .1, grip: .48 }),
    parry: h => ({ hx: .34 * h, hy: 1.44, hz: .4, pitch: -.9, yaw: .85 * h, twist: .35 * h, lean: -.06, sink: .06, wide: .05, lunge: .3, grip: .4 }),
    hit: h => ({ hx: .46 * h, hy: .96, hz: -.02, pitch: -.5, yaw: .8 * h, twist: .4 * h, lean: -.4, sink: .1, wide: .05, lunge: -.3, grip: .3 }),
    stagger: h => ({ hx: .44 * h, hy: .76, hz: .16, pitch: .55, yaw: .6 * h, twist: .24 * h, lean: .42, sink: .18, wide: .08, lunge: .1, grip: .3 }),
    down: h => ({ hx: .5 * h, hy: 1.2, hz: .0, pitch: -.5, yaw: 1.2 * h, twist: .1 * h, lean: -.1, sink: 0, wide: .08, lunge: 0, grip: .1 }),
    roll: h => ({ hx: .26 * h, hy: .98, hz: .22, pitch: -.8, yaw: -.2 * h, twist: .1 * h, lean: .7, sink: .3, wide: .02, lunge: 0, grip: .4, tuck: .9 }),
    win: h => ({ hx: .34 * h, hy: 1.66, hz: .12, pitch: -1.62, yaw: 0, twist: .1 * h, lean: -.08, sink: 0, wide: .06, lunge: .1, grip: -.4 })
  };
  const toward = (a, b, k) => { for (const i in b) a[i] = a[i] == null ? b[i] : a[i] + (b[i] - a[i]) * k; if (!('tuck' in b)) a.tuck = (a.tuck || 0) * (1 - k); return a; };
  const rider = (x, z, yaw) => ({ x, z, yaw, r: .78, mounted: true, run: 0, step: 0, cut: 0, cool: 0, guard: 0, stun: 0, dodge: 0, evade: 0, wind: 0, follow: 0, bounce: 0, motion: 0 });

  class Duel extends W.Arena {
    constructor(c) {
      super(c, true);
      const g = c.game, d = c.b.duel; this.mine = g.s.gens[d[c.me]]; this.his = g.s.gens[d[c.foe]]; this.wits = g.wits?.(this.his) || 'plain'; this.art = W.duelArt(this.mine); this.hisArt = W.duelArt(this.his);
      this.first = seen() < 1; this.p = rider(-6.52, -.85, 0); this.q = rider(5.62, .92, PI); this.actors = [this.p, this.q]; for (const u of this.actors) W.advanceMount?.(u, 0);
      this.cover = []; this.yaw = .1; this.pitch = .19; this.guided = true; this.finished = false; this.hide = null; this.bind = null; this.slow = 0; this.flash = 0; this.hold = 0; this.lens = 42; this.puffs = []; this.shaking = 0; this.cheer = 0; this.fade = 0; this.ghost = { me: 100, foe: 100 }; this.stick = { x: 0, y: 0 }; this.keys = new Set(); this.inkTime = 0; this.inkSide = 0;
      this.events = new AbortController(); c.firstPerson = false; c.field.roam = this; c.field.endGesture(); c.field.host.classList.add('free');
      this.stage = $('field').parentElement; this.stage.classList.add('arena', 'bout'); $('box').classList.add('boutBox');
      this.build(); this.hands();
      if (!c.field.reduced && !c.b.rematch) this.callOut(); else queueMicrotask(() => { if (!c.closed) this.muster(); });
    }

    /* ---- the page ---- */
    build() {
      const bar = (who, label) => '<div class="side ' + who + '"><div class="life" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="' + label + '"><em></em><i></i></div><div class="wind" aria-hidden="true"><i></i></div><div class="soul" aria-hidden="true"><i></i></div></div>';
      this.stage.insertAdjacentHTML('beforeend', '<div id="brush" aria-hidden="true"></div><div class="boutTop">' + bar('mine', L('Your strength', '내 체력', '我方體力', '自分の体力')) + '<b class="boutTime"></b>' + bar('his', L('His strength', '상대 체력', '敵方體力', '相手の体力')) + '</div>' +
        '<div class="combo mine" aria-hidden="true"></div><div class="combo his" aria-hidden="true"></div><p class="duelSay" role="status"></p><div class="cry" aria-live="assertive" hidden></div>');
      const q = s => this.stage.querySelector(s); this.ink = q('#brush'); this.sayBox = q('.duelSay'); this.cryBox = q('.cry'); this.timeBox = q('.boutTime'); this.combos = { me: q('.combo.mine'), foe: q('.combo.his') };
      this.bars = Object.fromEntries([['me', '.side.mine'], ['foe', '.side.his']].map(([k, s]) => { const e = q(s); return [k, { life: e.querySelector('.life'), wind: e.querySelector('.wind'), soul: e.querySelector('.soul') }]; }));
      const key = (id, art, name, k) => '<button type="button" data-duel="' + id + '">' + art + '<b>' + name + '</b><kbd>' + k + '</kbd></button>', svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      $('tactical').innerHTML = '<div class="fightPad"><div class="padStick" role="group" aria-label="' + L('Move', '이동', '移動', '移動') + '"><i></i><kbd>WASD</kbd></div><div class="padKeys">' +
        '<button type="button" data-duel="art" class="artKey"><i></i><b>' + this.art.name + '</b><kbd>I</kbd></button>' + key('guard', W.icon('parry'), L('Guard', '방어', '格擋', '防御'), 'L') + key('heavy', svg('M5 19L15 9M12 4C18 4 21 8 20 13C17 13 13 10 12 4ZM4 16L8 20'), L('Heavy', '강타', '重擊', '強打'), 'K') + key('dodge', W.icon('feint'), L('Dodge', '회피', '閃避', '回避'), 'Space') + key('strike', svg('M4 20L17 7M14 4L20 4L20 10M7 13L11 17'), L('Strike', '공격', '攻擊', '攻撃'), 'J') + '</div></div>';
      this.bar = $('command').querySelector('.commandBar'); this.barHome = this.bar.parentElement; this.barNext = this.bar.nextSibling; this.stage.append(this.bar);      // level with Help while the fight lasts
      this.keysUI = Object.fromEntries([...$('tactical').querySelectorAll('[data-duel]')].map(b => [b.dataset.duel, b])); this.pad = $('tactical').querySelector('.padStick'); W.markNames?.($('tactical'));
    }
    muster() {
      if (this.released || this.bout) return; this.dismount(); if (!this.first) return this.ride();
      const card = this.card = document.createElement('div'); card.className = 'duelCard';
      card.innerHTML = '<h3>' + L('How to fight', '싸우는 법', '戰鬥要訣', '戦い方') + '</h3><ul>' + W.duelRules().map(([a, b]) => '<li><b>' + a + '</b><span>' + b + '</span></li>').join('') + '</ul><button type="button" class="btn gold">' + L('Fight', '대결 시작', '開戰', '勝負') + '</button>';
      this.stage.append(card); const go = card.querySelector('button'); go.addEventListener('click', e => { e.stopPropagation(); this.ride(); }, { signal: this.events.signal }); go.focus({ preventScroll: true });
    }
    // Both men leave their horses and meet in the middle.
    dismount() { for (const [i, u] of this.actors.entries()) { Object.assign(u, { mounted: false, ride: null, x: i ? 2.6 : -2.6, z: 0, yaw: i ? PI : 0, run: 0, tool: { glaive: 'glaive', sword: 'dao' }[W.duelArm(i ? this.his : this.mine)] || 'spear', rig: P.idle(i ? 1 : -1) }); u.ribbon?.setDrawRange(0, 0); u.ribbon = null; u.points = []; } this.az = null; this.wipe(); }
    wipe() { const s = this.stage; if (this.c.field.reduced) return; s.classList.remove('wipe'); void s.offsetWidth; s.classList.add('wipe'); }
    ride() {
      this.card?.remove(); this.card = null; const c = this.c, d = this.mine, h = this.his;
      this.bout = new W.Bout({ mine: { atk: d.atk, def: d.def, skills: d.skills, arm: W.duelArm(d) }, his: { atk: h.atk, def: h.def, skills: h.skills, wits: this.wits, arm: W.duelArm(h) }, gentle: this.first });
      c.live = true; c.frameAt = 0; c.sync(); this.cry(L('Ready', '준비', '準備', '用意'), 1.4); W.play('drums');
    }
    endIntro() { const was = this.intro; super.endIntro(); if (was) this.muster(); }

    /* ---- the player's hand ---- */
    blocked() { return !!this.intro || !this.bout || this.c.paused || this.c.panelOpen || this.finished || this.c.closed || !!this.bout.over; }
    clearInputs() { this.stick.x = this.stick.y = 0; this.thumb = null; this.holding = false; this.keys.clear(); if (this.pad) this.pad.firstChild.style.transform = ''; if (this.bout) this.bout.me.want.guard = false; }
    send(what) { if (this.blocked()) return; this.steer(); this.bout.me.press(what); this.c.field.dirty = true; }
    guard(on) { this.holding = on; if (on && this.blocked()) return; if (this.bout) this.bout.me.want.guard = on; }
    // The stick and the keys move him as the camera sees it.
    steer() {
      const k = this.keys, x = this.stick.x + (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0), y = this.stick.y + (k.has('up') ? 1 : 0) - (k.has('down') ? 1 : 0), n = max(1, hypot(x, y)), w = this.bout.me.want, a = (this.az ?? PI / 2) + PI;      // `a` is where the camera looks
      w.x = (cos(a) * y - sin(a) * x) / n; w.z = (sin(a) * y + cos(a) * x) / n;
    }
    hands() {
      const host = this.c.field.host, on = (el, n, f, o) => el.addEventListener(n, f, { signal: this.events.signal, ...o });
      for (const name of ['onpointerdown', 'onpointermove', 'onpointerup', 'onpointercancel', 'onlostpointercapture']) host[name] = null;
      const grab = (e, el, base) => { this.thumb = { id: e.pointerId, x: base ? base.x : e.clientX, y: base ? base.y : e.clientY }; el.setPointerCapture(e.pointerId); slide(e); };
      const slide = e => { const s = this.thumb; if (!s || s.id !== e.pointerId) return; let x = e.clientX - s.x, y = e.clientY - s.y; const far = hypot(x, y), R = 46; if (far > R) { const k = 1 - R / far; if (!s.fixed) { s.x += x * k * .6; s.y += y * k * .6; } x *= R / far; y *= R / far; } this.stick.x = far < 7 ? 0 : x / R; this.stick.y = far < 7 ? 0 : -y / R; this.pad.firstChild.style.transform = 'translate(' + x * .8 + 'px,' + y * .8 + 'px)'; };
      const drop = e => { if (this.thumb?.id === e.pointerId) { this.thumb = null; this.stick.x = this.stick.y = 0; this.pad.firstChild.style.transform = ''; } };
      on(this.pad, 'pointerdown', e => { e.preventDefault(); const r = this.pad.getBoundingClientRect(); grab(e, this.pad, { x: r.left + r.width / 2, y: r.top + r.height / 2 }); }); on(this.pad, 'pointermove', slide);
      // Anywhere on the left half is the stick, too. The right half strikes. A mouse strikes with one button and hits hard with the other.
      on(host, 'pointerdown', e => { if (e.pointerType === 'mouse') return this.send(e.button === 2 ? 'heavy' : 'strike'); const r = host.getBoundingClientRect(); if (e.clientX - r.left < r.width / 2 && !this.thumb) grab(e, host); else this.send('strike'); }); on(host, 'pointermove', slide);
      for (const el of [host, this.pad]) for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(el, n, drop);
      on(this.stage, 'contextmenu', e => e.preventDefault()); on($('tactical'), 'contextmenu', e => e.preventDefault());
      for (const [id, b] of Object.entries(this.keysUI)) {
        on(b, 'pointerdown', e => { if (e.button > 0) return; e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('held'); if (id === 'guard') this.guard(true); else this.send(id); });
        for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(b, n, () => { b.classList.remove('held'); if (id === 'guard') this.guard(false); });
        on(b, 'click', e => { if (e.detail || id === 'guard') return; this.send(id); });
      }
      const walk = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' }, act = { KeyJ: 'strike', KeyK: 'heavy', Space: 'dodge', KeyI: 'art', Enter: 'art' };
      on(document, 'keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey || !this.bout || this.c.panelOpen) return; const own = e.target.closest?.('button,select,a'); if (own && !own.dataset.duel && (e.code === 'Space' || e.code === 'Enter')) return;
        if (walk[e.code]) { e.preventDefault(); this.keys.add(walk[e.code]); return; } if (e.code === 'KeyL' || e.code === 'ShiftLeft') { e.preventDefault(); if (!e.repeat) this.guard(true); return; } if (act[e.code]) { e.preventDefault(); if (!e.repeat) this.send(act[e.code]); }
      });
      on(document, 'keyup', e => { if (walk[e.code]) this.keys.delete(walk[e.code]); if (e.code === 'KeyL' || e.code === 'ShiftLeft') this.guard(false); }); on(window, 'blur', () => this.clearInputs());
    }
    action() {}

    /* ---- what the rules report ---- */
    say(line, life = 1.1, tone = '') { this.lineLife = life; if (this.sayBox.textContent !== line) { this.sayBox.textContent = line; if (line) W.markNames?.(this.sayBox); } this.sayBox.dataset.tone = tone; this.sayBox.classList.toggle('on', !!line); }
    cry(word, life = .9, tone = '') { const c = this.cryBox; c.hidden = true; void c.offsetWidth; c.textContent = word; c.dataset.tone = tone.split(' ')[0]; c.classList.toggle('name', tone.endsWith('art')); c.hidden = false; W.markNames?.(c); this.cryLife = life; }
    man(who) { return who === 'me' ? this.p : this.q; }
    puff(u, r = 1, n = 8, life = .55) { if (this.c.field.reduced) return; this.puffs.push({ x: u.x, z: u.z, r, n, life, t: 0 }); if (this.puffs.length > 7) this.puffs.shift(); }
    spark(who, y = 1.25, k = .72) { const a = this.man(who === 'me' ? 'foe' : 'me'), b = this.man(who); this.impact = { x: mix(a.x, b.x, k), y: y + (b.y || 0), z: mix(a.z, b.z, k) }; this.flash = this.c.field.reduced ? 0 : .31; return this.impact; }
    stop(s, shake = 0) { if (this.c.field.reduced) return; this.hold = max(this.hold, s); this.shaking = max(this.shaking, shake); }
    react() {
      const b = this.bout;
      for (const e of b.events.splice(0)) {
        const mine = e.who === 'me', u = e.who && this.man(e.who);
        if (e.k === 'fight') { this.cry(L('Fight!', '대결!', '開戰！', '勝負！'), .8); W.play('march'); this.cheer = 1; }
        else if (e.k === 'move') { const m = W.boutMoves[e.id]; if (!m.art) W.play('swish'); if (m.slow) u.flareTime = m.start * .8; }
        else if (e.k === 'art') { const a = mine ? this.art : this.hisArt; this.eyes(mine ? this.mine : this.his); this.cry(a.name, 1, (mine ? 'good' : 'bad') + ' art'); W.play('charge'); this.puff(u, 1.6, 10, .8); this.cheer = 1; }
        else if (e.k === 'dodge') { u.rolling = { dir: wrap(e.dir - u.yaw) }; this.puff(u, .9, 6); W.play('swish'); }
        else if (e.k === 'slip') { this.slow = max(this.slow, .3); W.play('cue'); if (mine) this.say(L('Clean away!', '깔끔하게 피했습니다!', '漂亮閃過！', '見事にかわした！'), .7, 'good'); }
        else if (e.k === 'appear') { this.puff(u, 1.5, 10, .7); W.play('swish'); }
        else if (e.k === 'parry') { this.c.impactWord('counter', this.spark(e.who, 1.4, .5)); W.play('steel'); W.play('cue'); this.stop(.12, .5); this.slow = max(this.slow, .4); u.turned = .3; if (mine) this.say(L('Turned aside! Strike!', '튕겨 냈습니다! 공격하세요!', '彈開了！快攻！', '弾いた！今だ、打て！'), .9, 'good'); else this.say(L('He turned your blow', '공격이 튕겨 나갔습니다', '你的攻擊被彈開', '攻撃を弾かれた'), .9, 'bad'); }
        else if (e.k === 'block') { this.c.impactWord('guard', this.spark(e.who, 1.3, .58)); W.play('steel'); this.stop(e.heavy ? .09 : .04, e.heavy ? .5 : .15); }
        else if (e.k === 'broken') { this.cry(L('Guard broken!', '방어가 깨졌다!', '破防！', '守りが崩れた！'), .9, mine ? 'bad' : 'good'); W.play('break'); this.stop(.16, .8); this.cheer = 1; }
        else if (e.k === 'spent' && mine) this.say(L('Out of breath! Step back and recover', '숨이 찼습니다! 물러나 숨을 고르세요', '氣力耗盡！後退調息', '息切れ！下がって整えよう'), 1.2, 'bad');
        else if (e.k === 'tired') this.say(L('Not enough breath to dodge', '피할 호흡이 모자랍니다', '氣息不足，無法閃避', '呼吸が足りずかわせない'), .9, 'bad');
        else if (e.k === 'wall') { this.puff(u, 1.2, 8); this.c.impactWord('shield', this.spark(e.who, 1.2, 1)); W.play('break'); this.stop(.08, .6); this.cheer = 1; }
        else if (e.k === 'hit') this.struck(e, u, mine);
        else if (e.k === 'over') this.closing(e.who);
      }
    }
    struck(e, u, mine) {
      const big = e.fall || e.art; this.c.impactWord(e.left <= 0 ? 'finish' : e.id === 'sweep' ? 'sweep' : big ? 'break' : e.id === 's3' || e.id === 'dash' ? 'strike' : e.counter ? 'counter' : 'thrust', this.spark(e.who, e.id === 'sweep' ? .8 : 1.3)); W.play(big ? 'break' : 'hit'); this.stop(big ? .13 : .055, big ? .9 : .3); if (big) { this.cheer = 1; this.puff(u, 1.1, 7); } if (e.counter && !big) this.slow = max(this.slow, .12);
      if (mine) { this.stage.classList.remove('hurt'); void this.stage.offsetWidth; this.stage.classList.add('hurt'); }
      const box = this.combos[mine ? 'foe' : 'me']; if (e.combo > 1) { box.innerHTML = '<b>' + e.combo + '</b> ' + L('hits', '연타', '連擊', '連撃'); box.classList.remove('on'); void box.offsetWidth; box.classList.add('on'); }
      if (e.counter && !mine) this.say(L('Caught him mid-swing!', '빈틈을 찔렀습니다!', '搶先一擊！', '出ばなを捉えた！'), .8, 'good');
    }
    eyes(g) { if (this.c.field.reduced) return; const art = W.campaign.face(g); if (!art) return; this.glance?.remove(); const el = this.glance = document.createElement('div'); el.className = 'inkGlance flash'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i>' + art + '</i>'; el.dataset.side = g === this.mine ? 'shu' : 'wei'; this.stage.insertBefore(el, this.ink); el.addEventListener('animationend', () => el.remove(), { once: true }); setTimeout(() => el.remove(), 1200); }
    closing(who) { this.finale = 0; this.clearInputs(); this.stage.classList.add('ko'); $('box').classList.add('koBox'); this.say('', 0); if (who === 'tie') { this.cry(L('Neither yields', '승부가 나지 않는다', '不分勝負', '引き分け'), 1.4); return; } this.slow = .95; this.stop(.2, 1); this.cry('K.O.', 1.5, who === 'me' ? 'good' : 'bad'); W.play('break'); W.play('drums'); this.cheer = 1; }

    /* ---- bodies ---- */
    pose(dt) {
      const b = this.bout; for (const [i, u] of this.actors.entries()) {
        const f = i ? b.foe : b.me, h = i ? 1 : -1, r = u.rig, m = f.move, K = v => 1 - exp(-dt * v); let run = 0; u.slash = false; u.flip = 0; u.spin = 0; u.gone = f.gone; u.flare = 0; if (u.flareTime > 0) { u.flareTime -= dt; u.flare = sat(1.4 * sin(PI * sat(u.flareTime / .4))); }
        const dx = f.x - u.x, dz = f.z - u.z, far = hypot(dx, dz); u.x = f.x; u.z = f.z; u.y = f.y; u.yaw += wrap(f.yaw - u.yaw) * K(26); u.turned = max(0, (u.turned || 0) - dt); u.bank = 0;
        const end = this.finished && b.over !== 'tie' ? b.over : null, falling = f.state === 'down';
        u.fall = falling ? min(1, (u.fall || 0) + dt / .3) : max(0, (u.fall || 0) - dt / .34); if (falling && !u.lay && u.fall > .95) { u.lay = true; this.puff(u, 1.3, 9, .7); } if (!falling) u.lay = false; if (falling && u.fall < 1) u.y = sin(PI * u.fall) * .55;
        if (end && f.state !== 'down') toward(r, P.win(h), K(7));
        else if (falling || f.state === 'rise') toward(r, P.down(h), K(12));
        else if (u.turned > 0) toward(r, P.parry(h), K(34));
        else if (f.state === 'act' && m) {
          const a = m.start / f.pace, v = f.t / a, set = { chop: 'chop', rise: 'rise', thrust: 'thrust', over: 'over', sweep: 'sweep', leap: 'leap', spin: 'spin' }[m.pose];
          if (v < .74) toward(r, P[set + 'A'](h), K(m.start > .3 ? 13 : 30)); else { toward(r, P[set + 'B'](h), K(v < 1.9 ? 34 : 14)); if (f.t < a + m.live / f.pace + .07) u.slash = m.slow || m.art ? 2 : 1; }
          if (m.pose === 'spin' && v > .9) { const s = sat((f.t - a * .9) / (m.live / f.pace)); u.spin = s < 1 ? h * s * PI * 2 * m.hits : 0; } if (m.pose === 'sweep' && m.art) { const s = sat((f.t - a * .8) / (m.live / f.pace + a * .2)); u.spin = s < 1 ? -h * s * PI * 2 : 0; } if (m.art && m.pose === 'leap' && v < 1) u.flip = ease(v) * PI * 2;
          if (m.leap && f.t >= a && !u.landed) { u.landed = true; this.puff(u, 1.4, 10); this.stop(0, .5); }
        } else if (f.state === 'dodge') { toward(r, P.roll(h), K(30)); const d = u.rolling?.dir ?? 0, s = ease(f.t / W.boutRules.dodge.time); if (abs(d) < 1) u.flip = s * PI * 2; else if (abs(d) > 2.2) u.flip = -s * PI * 2; else { u.dodge = .42 * (1 - s); } }
        else if (f.state === 'block') toward(r, P.block(h), K(30));
        else if (f.state === 'hit') toward(r, P.hit(h), K(30));
        else if (f.state === 'stagger') toward(r, P.stagger(h), K(16));
        else { run = min(1, far / max(dt, .001) / 3.6); toward(r, f.guarding ? P.guard(h) : run > .35 ? P.walk(h) : P.idle(h), K(f.guarding ? 28 : 13)); }
        if (f.state !== 'dodge') u.dodge = 0; if (f.state !== 'act') u.landed = false; const back = dx * cos(f.yaw) + dz * sin(f.yaw) < -.001; u.step += far * 3.3 * (back ? -1 : 1); u.run += (run - u.run) * K(13); u.stun = 0;
      }
    }

    /* ---- the camera: from the side on a wide screen, over your shoulder on a tall one ---- */
    film(cam, field) {
      const { p, q } = this, dt = min(.1, this.lastDt || .016), tall = cam.aspect < 1, line = atan2(q.z - p.z, q.x - p.x), gap = hypot(q.x - p.x, q.z - p.z), over = tall ? .56 : 1.36, options = this.finished && this.bout.over !== 'tie' ? [(this.bout.over === 'foe' ? q : p).yaw + .62] : [line + PI - over, line + PI + over];      // at the end, look the winner in the face
      if (this.az == null) this.az = options[0]; const best = options.sort((a, b) => abs(wrap(a - this.az)) - abs(wrap(b - this.az)))[0]; this.az += wrap(best - this.az) * (1 - exp(-dt * (tall ? 3.4 : 2.6)));
      const ko = this.finale != null && !this.finished, end = this.finished && this.bout?.over !== 'tie', w = this.bout?.over === 'foe' ? q : p, lens = this.lens = tall ? 50 : 38, half = tan(lens * PI / 360), wide = (gap / 2 * abs(sin(this.az - line)) + (tall ? 1.02 : 1.7)) / (half * cam.aspect), deep = gap / 2 * abs(cos(this.az - line));
      let d = max(tall ? 4.3 : 5, wide + deep * (tall ? .8 : .4)) * (ko ? .78 : 1), x = mix(p.x, q.x, tall ? .45 : .5), z = mix(p.z, q.z, tall ? .45 : .5), y = tall ? 1.0 : 1.12; if (end) { x = w.x; z = w.z; d = tall ? 4.1 : 4.4; }
      const s = this.view ||= { d, x, z, y }; const k = 1 - exp(-dt * 6); s.d = mix(s.d, d, k * .8); s.x = mix(s.x, x, k); s.z = mix(s.z, z, k); s.y = mix(s.y, y + .3 * max(p.y || 0, q.y || 0), k);
      const shake = this.shaking > 0 ? this.shaking * .09 : 0, j = field.t * 71, rise = tall ? .34 : .17, foot = tall ? .3 : .13;
      cam.position.set(s.x + cos(this.az) * s.d + shake * sin(j), max(.6, s.y + s.d * rise + shake * sin(j * 1.3)), s.z + sin(this.az) * s.d + shake * cos(j * .9)); cam.lookAt(s.x, s.y - s.d * half * foot, s.z); this.yaw = this.az + PI;
    }
    // The ring of soldiers, half of them yours.
    ring(u, side, count, n, time) {
      const inner = Math.ceil(count * .56), row = n < inner ? 0 : 1, k = row ? n - inner : n, all = row ? count - inner : inner, a = (side > 0 ? PI / 2 : -PI / 2) + (k + .5 + (row ? .3 : 0)) / all * PI, r = W.boutRules.ring + 1.15 + row * 1.15;
      u.back = row; u.odd = k % 2; u.x = cos(a) * r; u.z = sin(a) * r; u.yaw = atan2(-cos(a), -sin(a)) + .2 * u.stance; u.run = 0; const roar = this.cheer * abs(sin(time * 8 + u.phase)); u.attack = -.35 * roar; u.brace = row ? 0 : .35 * (1 - roar);
    }
    blocks(u, cam) { const field = this.c.field; if (u.back && (field.soft || field.compact && u.odd)) return true; const x = u.x - cam.position.x, z = u.z - cam.position.z; if (hypot(x, z) < 2.2) return true; const vx = this.view.x - cam.position.x, vz = this.view.z - cam.position.z, l = hypot(vx, vz) || 1, f = (x * vx + z * vz) / l; return f < l - .5 && abs(x * vz - z * vx) / l < 3.4 || f < 0; }

    /* ---- time ---- */
    tick(real) {
      const b = this.bout; if (this.released || !b) return; let dt = real; this.fade = real; this.lastDt = real; this.shaking = max(0, this.shaking - real * 3.4); this.cheer = max(0, this.cheer - real * .7); if (this.cryLife > 0 && (this.cryLife -= real) <= 0) this.cryBox.hidden = true; if (this.lineLife > 0 && (this.lineLife -= real) <= 0) this.say('', 0);
      if (this.slow > 0) { this.slow = max(0, this.slow - dt); dt *= this.c.field.reduced ? .7 : .3 + .7 * (1 - min(1, this.slow / .16)); } if (this.hold > 0) { const h = min(dt, this.hold); this.hold -= h; dt -= h * .95; }
      this.renderDelta = dt; this.flash = max(0, this.flash - dt); for (const x of this.puffs) x.t += dt; this.puffs = this.puffs.filter(x => x.t < x.life);
      if (!b.over && !this.blocked()) { this.steer(); if (this.holding) b.me.want.guard = true; } b.tick(dt); this.react(); this.pose(dt);
      if (this.finished) { this.recover -= real; this.inkTime = max(0, this.inkTime - real); if (this.recover <= 0) { this.hud(); return this.resolve(); } } else if (this.finale != null) { this.finale += dt; if (this.finale > (b.over === 'tie' ? .8 : 1.1)) this.settle(); }
      this.hud();
    }
    settle() {
      if (this.finished) return; const { c, bout } = this, b = c.b, d = b.duel, s = bout.score(); this.finished = true; this.recover = 2.6; this.clearInputs(); this.stage.classList.add('done'); this.cryBox.hidden = true; if (bout.over !== 'tie') { this.az = this.view = null; this.wipe(); }
      d.score[c.me] = s.A; d.score[c.foe] = s.D; d.won = bout.over === 'tie' ? 'tie' : bout.over === 'me' ? c.me : c.foe; b.log.push({ duel: d }); try { localStorage.setItem(SEEN, String(seen() + 1)); } catch {}
      const won = d.won === c.me, pct = Math.round(100 * W.duelEdge(b)); this.ink.innerHTML = d.won === 'tie' ? '' : W.campaign.face(c.game.s.gens[d[d.won]]) || ''; this.ink.hidden = !this.ink.firstChild; this.inkTime = 2.5; this.inkSide = won ? 0 : 1;
      this.say(d.won === 'tie' ? t('closeDraw') : won ? L('Duel won! Your army fights ' + pct + '% stronger.', '일기토 승리! 아군이 ' + pct + '% 강해집니다.', '單挑得勝！我軍戰力 +' + pct + '%。', '一騎討ちに勝利！自軍の戦力 +' + pct + '%。') : L('Duel lost. Their army fights ' + pct + '% stronger.', '일기토 패배. 적군이 ' + pct + '% 강해집니다.', '單挑落敗。敵軍戰力 +' + pct + '%。', '一騎討ちに敗北。敵軍の戦力 +' + pct + '%。'), 9, won ? 'good' : d.won === 'tie' ? '' : 'bad'); W.play(won ? 'win' : d.won === 'tie' ? 'select' : 'lose'); c.showScore(); this.hud();
    }
    hud() {
      const b = this.bout; if (this.released) return;
      if (b) {
        for (const who of ['me', 'foe']) { const f = b[who], x = this.bars[who]; this.ghost[who] = f.combo > 0 && f.comboAge < .5 ? max(f.hp, this.ghost[who]) : max(f.hp, this.ghost[who] - this.fade * 60); x.life.lastChild.style.width = f.hp + '%'; x.life.firstChild.style.width = this.ghost[who] + '%'; x.life.setAttribute('aria-valuenow', Math.round(f.hp)); x.wind.firstChild.style.width = f.breath + '%'; x.wind.classList.toggle('low', f.breath < 22 || !!f.spent); x.soul.firstChild.style.width = f.spirit + '%'; x.soul.classList.toggle('full', f.spirit >= 100); }
        const left = Math.ceil(max(0, W.boutRules.span - b.time)); if (this.timeBox.textContent !== String(left)) this.timeBox.textContent = left; const art = this.keysUI.art, full = b.me.spirit >= 100; art.style.setProperty('--charge', b.me.spirit + '%'); art.classList.toggle('full', full); if (full && !this.told) { this.told = true; if (!b.over) this.say(this.art.name + L(' is ready', ' 준비 완료', ' 已就緒', ' 準備完了'), 1.4, 'good'); } if (!full) this.told = false;
        for (const k of ['me', 'foe']) if (b[k === 'me' ? 'foe' : 'me'].combo === 0) this.combos[k].classList.remove('on');
      }
      this.stage.classList.toggle('fought', !!b && (b.time > 1 || this.finished)); this.ink.className = (this.finished && this.inkTime > 0 ? 'visible ' : '') + (this.inkSide ? 'jiang' : 'zhao'); this.stage.classList.toggle('takingBreak', this.c.paused);
    }
    release() {
      if (this.released) return; if (this.bar) this.barHome.insertBefore(this.bar, this.barNext); if (this.intro) { this.dialogue.remove(); $('box')?.classList.remove('mustering'); this.intro = null; } this.released = true; this.events.abort(); this.stage.classList.remove('arena', 'bout', 'fought', 'done', 'ko', 'wipe', 'hurt', 'takingBreak'); $('box')?.classList.remove('boutBox', 'koBox');
      for (const el of [this.ink, this.sayBox, this.cryBox, this.card, this.glance, this.combos.me, this.combos.foe, this.stage.querySelector('.boutTop')]) el?.remove(); this.c.field.host.classList.remove('free', 'riding'); this.c.field.controls();
    }
  }
  W.Duel = Duel;
})(window.WARFARE);
