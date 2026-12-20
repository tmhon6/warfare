/* Warfare — screens, the map and touch controls. The rules live in core.js, the 3D map in map3d.js. */
(function () {
  'use strict';
  const W = window.WARFARE, $ = id => document.getElementById(id);
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('warfare:' + k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('warfare:' + k, JSON.stringify(v)); } catch (e) { /* private mode: play without saving */ } },
    del(k) { try { localStorage.removeItem('warfare:' + k); } catch (e) { } }
  };
  Object.assign(W.STR.en, {
    sub: 'Great wars of history, one map at a time. Pick a war.', allGames: '← All games', allWars: '← All wars', wars: 'All wars',
    more: 'More wars to come', moreP: 'Each war is its own map, sides and generals on the same rules.', names: 'Names in', language: 'Language',
    choose: 'Choose your kingdom', ruler: 'Ruler', nprov: '$1 provinces', cont: 'Continue', easy: 'Easier', medium: 'Medium', hard: 'Hard',
    end: 'End turn', victory: 'Victory', defeat: 'Defeat', again: 'Play again', num: '$1,000',
    hintNone: 'Tap one of your provinces to raise troops or march. Provinces with a gold dot still have troops that can march. Drag to move the map, pinch to zoom.',
    send: 'Send <b id="sendN">$1</b> of $2', against: ' against <b>$1</b>', attack: 'Attack', march: 'March', cancel: 'Cancel',
    troops: 'Troops: <b>$1</b>', canMarch: ' ($1 can march)', income: 'Gold each season: <b>$1</b>', capital: ', walled capital', defence: 'Defence ×$1', gen: '(attack $1, defence $2)',
    raise1: 'Raise 1,000 ($1 gold)', raise5: 'Raise 5,000 ($1 gold)', hintGo: 'Tap a linked province to march there or attack it.',
    hintSpent: 'These troops have marched already, or are new. They can move next season.', noGold: ' Not enough gold to raise troops.',
    noFood: " Your lands can't feed a bigger army: take more provinces.",
    odds4: 'Very likely to win', odds3: 'Likely to win', odds2: 'Could go either way', odds1: 'Risky', odds0: 'Almost hopeless',
    won: 'Victory at $1. You lost $2, they lost $3.', lost: 'Beaten back at $1. You lost $2, they lost $3.', yourMove: '$1. Your move.',
    how: 'How to play', start: 'Start',
    h1: '<b>Goal:</b> hold most of the map ($1 of $2 provinces), or knock out every rival kingdom.',
    h2: '<b>Each season</b> your provinces pay gold. Spend it to raise troops in any province you hold.',
    h3: '<b>March:</b> tap your province, then a linked one. Choose how many to send. You must leave 1,000 behind.',
    h4: '<b>Battles:</b> more troops win. The defender always has a small edge, and mountains, rivers and capitals add to it. Generals (the little flag) make an army stronger, and ride along when at least half the army marches.',
    h5: 'Troops march once a season. Press <b>End turn</b> and the other kingdoms move.',
    chronicle: 'Chronicle', whole: 'See whole map', over: 'Start over', back: 'Back to the map', map: 'Map', v3: '3D', v2: 'Flat',
    happened: 'What happened in $1', quiet: 'A quiet season. Nothing changed hands.', ok: 'Continue',
    charge: 'Charge', hold: 'Hold', flank: 'Flank', fire: 'Fire', sk_charge: 'Shock', sk_wall: 'Iron wall', sk_ambush: 'Ambush', sk_fire: 'Fire', sk_insight: 'Insight', sk_duel: 'Duellist', sk_rally: 'Leader', sk_swift: 'Swift',
    rps: 'Charge beats flank, flank beats hold, hold beats charge.', tends: 'Their commander favours $1.', peek: 'Insight: this round they will probably $1.', roundT: 'Round $1 of 3', us: 'You', them: 'Enemy',
    edge1: 'You outplayed them!', edge0: 'An even exchange.', edgeM: 'They outplayed you.', duelBtn: 'Challenge to a duel', duelWon: '$1 beat $2 in single combat!', retreatBtn: 'Retreat', yieldBtn: 'Give up the town, save the army', autoBtn: 'Auto',
    fightT: 'Battle', defendT: '$1 attacks $2!', bWin: 'Victory!', bLose: 'Beaten back.', bHeld: 'You held!', bLost: 'The town is lost.', vs: 'against',
    c_rumour: 'Rumours', d_rumour: 'A quarter of the garrison of an enemy province next to you melts away.', c_discord: 'Sow discord', d_discord: 'Generals in an enemy province next to you lose 2 loyalty.',
    c_march: 'Forced march', d_march: 'Troops in one of your provinces may march again this season.', c_levy: 'Levy', d_levy: 'One of your provinces gains 3,000 troops.', c_fort: 'Fortify', d_fort: 'One of your provinces defends far better for four seasons.',
    c_empty: 'Empty fort', d_empty: 'The enemy will not attack one of your provinces this season.', c_fire: 'Fire attack', d_fire: 'You may use Fire in your battles this season.', c_harvest: 'Good harvest', d_harvest: 'Gain 8 gold.',
    cardsT: 'Stratagems', useCard: 'Play', pickTarget: '$1: tap the province.', cardUsed: '$1 played.', cardBad: 'Not there.', noCards: 'No stratagems. You gain one each season.',
    goalsT: 'Goals', reward: '+$1 gold', gDone: 'done', gLost: 'missed', scoreT: 'Score $1', rank4: 'Master of the realm', rank3: 'Hegemon', rank2: 'Able ruler', rank1: 'Warlord', rank0: 'Nobody',
    h8: '<b>Battles:</b> when you attack or are attacked, you fight up to three rounds and pick a tactic each round. Generals have skills that favour one tactic, read the enemy, duel or use fire.',
    h9: '<b>Stratagems and goals:</b> you gain a stratagem card each season, and each kingdom has goals with deadlines that pay gold. Find both at the bottom right of the map.',
    year: 'Start in', asHistory: 'as in history', loyal: 'loyalty $1/5', bribe: 'Bribe ($1 gold)', persuade: 'Win him over ($1 gold)', bHi: 'likely to accept', bMid: 'could go either way', bLo: 'unlikely to accept', bNo: 'cannot be bought',
    bribeYes: '$1 has come over to you.', bribeNo: '$1 refused. The gold is spent.', tributeBtn: 'Offer tribute ($1 gold): they join you', tributeDone: '$1 has joined you without a fight.',
    pactAlly: 'Allied with you · $1 seasons left', pactTruce: 'Truce with you · $1 seasons left', pactOther: 'Allied with $1', truceOther: 'Truce with $1', dealings: 'Dealings',
    buyTruce: 'Buy a truce ($1 gold, $2 seasons)', breakPact: 'Break your word', breakWarn: 'If you break it, no one will make a pact with you for $1 seasons.', noTrust: 'They will not deal with you for now.',
    pactBars: 'You have a pact with $1. Break it first if you mean to attack.', heldBy: 'prisoner of $1', ransomBtn: 'Pay ransom ($1 gold)', captivesT: 'Prisoners',
    offerT: 'An offer from $1', offerP: '$1 proposes an alliance against $2, for $3 seasons. Allies cannot attack each other.', accept: 'Accept', decline: 'Decline',
    h6: '<b>Gold has other uses:</b> bribe an enemy general next to your land, pay a local lord to join you, buy a truce, or ransom a captured general. Tap a province, or a kingdom in the legend.',
    h7: '<b>History:</b> events arrive on their real dates and people die when they did. When a choice is yours, the first option is what really happened.',
    perSeason: '+$1 a season', win: 'Victory!', lose: 'Beaten back', hSide: 'You are', youTag: 'YOU', youAre: 'You are $1, led by $2. Your lands and towns are this colour.', hDate: 'Season', hGold: 'Gold', hArmy: 'Army', brief: 'The situation', you: 'You', others: 'The others', yourGens: 'Your generals', who: 'Who is who',
    holds: '$1 provinces · $2 troops', capAt: 'Capital: $1', rulerIs: 'Ruler: $1', mine: 'Yours', foe: 'Rival', lord: 'Local lord', atPlace: 'at $1', noGens: 'No generals left.',
    foot: '© 2026 TM Hong. All rights reserved. Free to play for personal use.'
  });
  Object.assign(W.STR.ko, {
    sub: '역사 속 큰 전쟁을 지도 위에서. 전쟁을 고르세요.', allGames: '← 모든 게임', allWars: '← 모든 전쟁', wars: '모든 전쟁',
    more: '더 많은 전쟁이 곧 옵니다', moreP: '전쟁마다 지도와 세력, 장수는 다르고 규칙은 같습니다.', names: '이름 표기', language: '언어',
    choose: '나라를 고르세요', ruler: '군주', nprov: '영토 $1곳', cont: '이어하기', easy: '쉬움', medium: '보통', hard: '어려움',
    end: '턴 종료', victory: '승리', defeat: '패배', again: '다시 하기', num: '$1,000명',
    hintNone: '내 영토를 누르면 병사를 모으거나 진군할 수 있습니다. 금색 점이 있는 곳은 아직 움직일 수 있는 병사가 있습니다. 끌어서 지도를 옮기고, 두 손가락으로 확대하세요.',
    send: '$2 중 <b id="sendN">$1</b> 출전', against: ' · 상대 <b>$1</b>', attack: '공격', march: '진군', cancel: '취소',
    troops: '병력: <b>$1</b>', canMarch: ' ($1 진군 가능)', income: '계절마다 금: <b>$1</b>', capital: ', 성벽을 두른 수도', defence: '방어 ×$1', gen: '(공격 $1, 방어 $2)',
    raise1: '1,000명 모집 (금 $1)', raise5: '5,000명 모집 (금 $1)', hintGo: '길로 이어진 곳을 누르면 진군하거나 공격합니다.',
    hintSpent: '이 병사들은 이미 움직였거나 새로 모집되었습니다. 다음 계절에 움직일 수 있습니다.', noGold: ' 병사를 모을 금이 부족합니다.',
    noFood: ' 지금 영토로는 더 큰 군대를 먹일 수 없습니다. 영토를 넓히세요.',
    odds4: '승리가 거의 확실', odds3: '이길 가능성이 높음', odds2: '승패를 알 수 없음', odds1: '위험함', odds0: '거의 가망 없음',
    won: '$1에서 승리! 아군 손실 $2, 적군 손실 $3.', lost: '$1에서 물러났습니다. 아군 손실 $2, 적군 손실 $3.', yourMove: '$1. 당신의 차례입니다.',
    how: '게임 방법', start: '시작',
    h1: '<b>목표:</b> 지도의 대부분(영토 $2곳 중 $1곳)을 차지하거나, 경쟁하는 나라를 모두 무너뜨리세요.',
    h2: '<b>계절마다</b> 영토에서 금이 들어옵니다. 금으로 내 영토 어디에서나 병사를 모을 수 있습니다.',
    h3: '<b>진군:</b> 내 영토를 누른 다음 길로 이어진 곳을 누르세요. 보낼 병력을 정합니다. 1,000명은 남겨 두어야 합니다.',
    h4: '<b>전투:</b> 병력이 많은 쪽이 유리합니다. 지키는 쪽은 언제나 조금 유리하고, 산과 강, 수도에서는 더 유리합니다. 장수(작은 깃발)는 군대를 강하게 하며, 군대의 절반 이상이 움직이면 함께 갑니다.',
    h5: '병사는 한 계절에 한 번 움직입니다. <b>턴 종료</b>를 누르면 다른 나라들이 움직입니다.',
    chronicle: '연대기', whole: '지도 전체 보기', over: '처음부터', back: '지도로 돌아가기', map: '지도', v3: '3D', v2: '평면',
    happened: '$1에 일어난 일', quiet: '조용한 계절이었습니다. 주인이 바뀐 땅이 없습니다.', ok: '계속',
    charge: '돌격', hold: '수비', flank: '우회', fire: '화공', sk_charge: '맹공', sk_wall: '철벽', sk_ambush: '기습', sk_fire: '화공', sk_insight: '간파', sk_duel: '일기토', sk_rally: '통솔', sk_swift: '신속',
    rps: '돌격은 우회를, 우회는 수비를, 수비는 돌격을 이깁니다.', tends: '적장은 $1{을/를} 즐깁니다.', peek: '간파: 이번에 적은 $1{을/를} 쓸 듯합니다.', roundT: '$1라운드 / 3', us: '아군', them: '적군',
    edge1: '수를 읽었습니다!', edge0: '서로 팽팽합니다.', edgeM: '수를 읽혔습니다.', duelBtn: '일기토를 건다', duelWon: '$1{이/가} 일기토에서 $2{을/를} 꺾었습니다!', retreatBtn: '후퇴', yieldBtn: '성을 내주고 군사를 살린다', autoBtn: '자동',
    fightT: '전투', defendT: '$1{이/가} $2{을/를} 공격합니다!', bWin: '승리!', bLose: '물러났습니다.', bHeld: '지켜냈습니다!', bLost: '성을 잃었습니다.', vs: '대',
    c_rumour: '유언비어', d_rumour: '내 땅 옆 적 영토의 병력 4분의 1이 흩어집니다.', c_discord: '이간계', d_discord: '내 땅 옆 적 영토의 장수들이 충성 2를 잃습니다.',
    c_march: '강행군', d_march: '내 영토 한 곳의 병사들이 이번 계절에 한 번 더 움직입니다.', c_levy: '징병', d_levy: '내 영토 한 곳에 3,000명이 더해집니다.', c_fort: '축성', d_fort: '내 영토 한 곳의 방어가 네 계절 동안 크게 오릅니다.',
    c_empty: '공성계', d_empty: '이번 계절 적이 내 영토 한 곳을 공격하지 않습니다.', c_fire: '화공', d_fire: '이번 계절 내 전투에서 화공을 쓸 수 있습니다.', c_harvest: '풍년', d_harvest: '금 8을 얻습니다.',
    cardsT: '책략', useCard: '사용', pickTarget: '$1: 영토를 누르세요.', cardUsed: '$1 사용.', cardBad: '그곳에는 쓸 수 없습니다.', noCards: '책략이 없습니다. 계절마다 하나씩 얻습니다.',
    goalsT: '목표', reward: '금 +$1', gDone: '달성', gLost: '실패', scoreT: '점수 $1', rank4: '천하의 주인', rank3: '패왕', rank2: '명군', rank1: '군웅', rank0: '필부',
    h8: '<b>전투:</b> 공격하거나 공격받으면 최대 세 라운드를 싸우며, 라운드마다 전술을 고릅니다. 장수마다 한 전술에 강하거나, 적의 수를 읽거나, 일기토나 화공을 쓰는 특기가 있습니다.',
    h9: '<b>책략과 목표:</b> 계절마다 책략 카드를 하나 얻고, 나라마다 기한이 있는 목표를 이루면 금을 받습니다. 둘 다 지도 오른쪽 아래에 있습니다.',
    year: '시작 연도', asHistory: '역사대로', loyal: '충성 $1/5', bribe: '매수 (금 $1)', persuade: '회유 (금 $1)', bHi: '받아들일 듯함', bMid: '반반', bLo: '어려움', bNo: '매수 불가',
    bribeYes: '$1{이/가} 당신 편이 되었습니다.', bribeNo: '$1{이/가} 거절했습니다. 금만 날렸습니다.', tributeBtn: '조공으로 복속시키기 (금 $1)', tributeDone: '$1{이/가} 싸우지 않고 당신에게 왔습니다.',
    pactAlly: '당신과 동맹 · $1계절 남음', pactTruce: '당신과 휴전 · $1계절 남음', pactOther: '$1{과/와} 동맹', truceOther: '$1{과/와} 휴전', dealings: '외교',
    buyTruce: '휴전 사기 (금 $1, $2계절)', breakPact: '약속을 깬다', breakWarn: '약속을 깨면 $1계절 동안 아무도 당신과 약속하지 않습니다.', noTrust: '지금은 당신과 약속하려 하지 않습니다.',
    pactBars: '$1{과/와} 약속이 있습니다. 공격하려면 먼저 약속을 깨야 합니다.', heldBy: '$1의 포로', ransomBtn: '몸값 내기 (금 $1)', captivesT: '포로',
    offerT: '$1의 제안', offerP: '$1{이/가} $2에 맞서 $3계절 동안 동맹을 맺자고 합니다. 동맹끼리는 서로 공격할 수 없습니다.', accept: '받아들인다', decline: '거절한다',
    h6: '<b>금의 다른 쓰임:</b> 내 땅 옆의 적장을 매수하고, 지방 호족을 조공으로 복속시키고, 휴전을 사고, 사로잡힌 장수의 몸값을 낼 수 있습니다. 영토나 범례의 나라를 눌러 보세요.',
    h7: '<b>역사:</b> 사건은 실제 연도에 일어나고 인물은 실제로 세상을 떠난 해에 떠납니다. 선택이 당신 몫일 때 첫 번째가 실제 역사입니다.',
    perSeason: '계절마다 +$1', win: '승리!', lose: '후퇴', hSide: '당신', youTag: '나', youAre: '당신은 $1의 $2입니다. 이 색이 당신의 땅과 성입니다.', hDate: '계절', hGold: '금', hArmy: '병력', brief: '상황', you: '당신', others: '다른 세력', yourGens: '당신의 장수들', who: '인물',
    holds: '영토 $1곳 · 병력 $2', capAt: '수도: $1', rulerIs: '군주: $1', mine: '내 영토', foe: '경쟁국', lord: '지방 호족', atPlace: '$1', noGens: '남은 장수가 없습니다.',
    foot: '© 2026 TM Hong. 모든 권리 보유. 개인적인 용도로 자유롭게 즐기세요.'
  });
  const t = W.t, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nm = x => esc(W.nm(x)), num = n => t('num', n);
  let scn = null, game = null, sel = null, target = null, sendN = 0, flash = null, m3 = null, busy = false, skip = false, lastGold = null, startId = null, newsFrom = 0, newsTitle = '', fight = null, pendCard = -1, want3d = store.get('view') !== '2d';
  W.ui = store.get('ui') === 'en' ? 'en' : 'ko';

  function words() { document.documentElement.lang = W.ui; document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); }); }
  function show(id) { ['home', 'setup', 'game'].forEach(s => $(s).classList.toggle('on', s === id)); words(); if (id === 'game') resize(); window.scrollTo(0, 0); }
  function fill(text, s) {                            // scenario text with names filled in; before a game the names are those of the chosen starting year
    if (game) return esc(game.fill(text));
    s = s || scn; const st = W.startOf(s, s === scn ? startId : null), gs = s.generals || [];
    return esc(W.josa(W.tx(text).replace(/\{([frpg]):(\w+)\}/g, (m, k, id) => {
      if (k === 'p') return W.nm(s.provinces.find(p => p.id === id)); if (k === 'g') return W.nm(gs.find(g => g.id === id));
      const f = s.factions.find(x => x.id === id), ru = W.rulerAt(s, st, id); return k === 'r' ? W.nm(ru || f.ruler) : W.nm(f);
    })));
  }
  function seg(act, list, cur) { return '<div class="seg">' + list.map(l => '<button data-act="' + act + '" data-v="' + l[0] + '" class="' + (cur === l[0] ? 'on' : '') + '">' + l[1] + '</button>').join('') + '</div>'; }
  const uiSeg = () => seg('ui', [['ko', '한국어'], ['en', 'English']], W.ui);
  const nameSeg = () => scn && scn.langs ? seg('lang', scn.langs.map(l => [l.id, esc(W.tx(l.label))]), W.lang).replace('class="seg"', 'class="seg grid3"') : '';
  function pickers() { const n = nameSeg(); return '<div class="row" style="margin:0 0 16px;justify-content:center">' + uiSeg() + '</div>' + (n ? '<p class="label">' + t('names') + '</p><div class="row" style="margin:0 0 20px;justify-content:center">' + n + '</div>' : ''); }

  /* ---------- home and setup ---------- */
  function home() {
    game = null; scn = null; if (m3) m3.stop();
    $('hoLang').innerHTML = pickers();
    $('scnList').innerHTML = W.order.map(id => {
      const s = W.scenarios[id];
      return '<button class="card hot" data-act="scn" data-v="' + id + '"><h2>' + nm(s) + '<span class="tag">' + esc(W.tx(s.place)) + ' · AD ' + s.startYear + '</span></h2><p>' + fill(s.blurb, s) + '</p></button>';
    }).join('') + '<div class="card soon"><h2>' + t('more') + '</h2><p>' + t('moreP') + '</p></div>';
    show('home');
  }
  function setup(id) {
    scn = W.scenarios[id]; game = null; if (m3) m3.stop();
    if (scn.langs) { const l = store.get('lang:' + scn.id); W.lang = scn.langs.some(x => x.id === l) ? l : scn.langs[0].id; } else W.lang = null;
    const st = W.startOf(scn, store.get('start:' + scn.id)); startId = st.id;
    $('suTitle').textContent = W.nm(scn);
    $('suBlurb').innerHTML = fill(st.blurb || scn.blurb, scn);
    $('suLang').innerHTML = pickers() + (scn.starts && scn.starts.length > 1 ? '<p class="label">' + t('year') + '</p><div class="row" style="margin:0 0 20px;justify-content:center">' +
      seg('year', scn.starts.map(x => [x.id, x.year + ' · ' + esc(W.tx(x.name))]), startId) + '</div>' : '');
    const sv = store.get('save:' + scn.id);
    $('suSave').innerHTML = sv && sv.v === 3 && sv.scn === scn.id && !sv.over ? '<button class="card hot" data-act="continue"><h2>' + t('cont') + '</h2><p class="who">' +
      nm(scn.factions.find(f => f.id === sv.player)) + ', ' + new W.Game(scn, null, sv).date() + '</p></button>' : '';
    $('suFactions').innerHTML = '<p class="label">' + t('choose') + '</p>' + scn.factions.filter(f => !f.neutral).map(f => {
      const n = scn.provinces.filter(p => W.ownerAt(scn, st, p) === f.id).length, ru = W.rulerAt(scn, st, f.id); if (!n) return '';
      return '<button class="card" style="--c:' + f.color + '" data-act="start" data-v="' + f.id + '">' + (f.emblem ? '<span class="mark">' + f.emblem + '</span>' : '') + '<h2>' + nm(f) +
        '<span class="tag">' + t((st.level && st.level[f.id]) || f.level || 'medium') + '</span></h2><p class="who">' + t('ruler') + ': ' + esc(W.nm(ru || f.ruler)) + ' · ' + t('nprov', n) + '</p><p>' + esc(W.tx((st.about && st.about[f.id]) || f.about || '')) + '</p></button>';
    }).join('');
    show('setup');
  }
  function start(player, save) {
    game = new W.Game(scn, player, save, null, startId); sel = target = null; terrLayer = null; busy = false; lastGold = null; newsFrom = game.s.log.length;
    if (want3d && !(m3 && m3.scn === scn)) { const c = $('map3'), fresh = c.cloneNode(false); c.parentNode.replaceChild(fresh, c); m3 = new W.Map3D(fresh, $('labels'), scn); if (!m3.ok) m3 = null; } W.view = m3;
    if (m3) { m3.ownOv = null; m3.key = ''; m3.armyKey = ''; } W.game = game;
    show('game'); fit(true); refresh();
    if (!save) brief(true); else flow();
  }
  function save() { if (game) store.set('save:' + scn.id, game.s); }
  const is3d = () => !!(want3d && m3);

  /* ---------- the map ---------- */
  const cv = $('map'), ctx = cv.getContext('2d');
  let view = { x: 0, y: 0, k: 1 }, minK = 0.3, dpr = 1, cw = 0, ch = 0, terrLayer = null, terrKey = '';
  function resize() {
    const r = $('wrap').getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5); cw = r.width; ch = r.height;
    $('map').style.display = is3d() ? 'none' : 'block'; $('map3').style.display = $('labels').style.display = is3d() ? 'block' : 'none';
    if (is3d()) { m3.resize(cw, ch, dpr); return; }
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    if (scn) { minK = Math.min(cw / scn.map.w, ch / scn.map.h); clamp(); }
    draw();
  }
  function fit(first) {
    if (!scn || !cw) return;
    if (is3d()) { const c = game && game.P[game.s.fac[game.s.player].capital]; if (first && c && m3.maxD > 1500) m3.focus(c.x, c.y + 60, 1150); else m3.fitAll(); return; }
    minK = Math.min(cw / scn.map.w, ch / scn.map.h);
    view.k = first && minK < 0.6 ? Math.max(minK, Math.min(0.85, Math.max(cw / scn.map.w, ch / scn.map.h))) : minK;
    const c = game && game.P[game.s.fac[game.s.player].capital] || { x: scn.map.w / 2, y: scn.map.h / 2 };
    view.x = cw / 2 - c.x * view.k; view.y = ch / 2 - c.y * view.k; clamp();
  }
  function clamp() {
    view.k = Math.max(minK, Math.min(2.4, view.k));
    const mw = scn.map.w * view.k, mh = scn.map.h * view.k;
    view.x = mw <= cw ? (cw - mw) / 2 : Math.min(0, Math.max(cw - mw, view.x));
    view.y = mh <= ch ? (ch - mh) / 2 : Math.min(0, Math.max(ch - mh, view.y));
  }
  function mix(hex, t) { // blend a colour into the parchment
    const n = parseInt(hex.slice(1), 16), a = [n >> 16, n >> 8 & 255, n & 255], b = [233, 219, 184];
    return a.map((v, i) => Math.round(v * t + b[i] * (1 - t)));
  }
  function territory() { // soft colour for the land each side holds: every spot takes the colour of its nearest province
    const key = game.ids.map(id => game.s.prov[id].owner).join(',');
    if (terrLayer && key === terrKey) return terrLayer;
    const step = 5, w = Math.ceil(scn.map.w / step), h = Math.ceil(scn.map.h / step);
    const c = terrLayer || document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    const ps = scn.provinces.map(p => ({ x: p.x, y: p.y, c: mix(game.F[game.s.prov[p.id].owner].color, 0.5) }));
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      let best = 1e12, col = null; const px = x * step, py = y * step;
      for (const p of ps) { const q = (p.x - px) * (p.x - px) + (p.y - py) * (p.y - py); if (q < best) { best = q; col = p.c; } }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); terrLayer = c; terrKey = key; return c;
  }
  function line(pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); }
  function reachOf() { const s = game.s; return sel && s.prov[sel].owner === s.player && game.maxSend(sel) > 0 && !s.over ? game.adj[sel] : []; }
  function draw() {
    if (!game || !cw) return;
    if (is3d()) { m3.setState(game, sel, reachOf(), target); return; }
    const s = game.s, me = s.player, D = scn.decor || {};
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#1d4a6b'; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * view.x, dpr * view.y);
    ctx.lineJoin = ctx.lineCap = 'round';
    // land
    ctx.save();
    if (D.land) { line(D.land); ctx.closePath(); ctx.clip(); }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(territory(), 0, 0, scn.map.w, scn.map.h);
    ctx.restore();
    if (D.land) { line(D.land); ctx.closePath(); ctx.strokeStyle = '#5b4a2f'; ctx.lineWidth = 3; ctx.stroke(); }
    (D.rivers || []).forEach(r => { line(r); ctx.strokeStyle = 'rgba(70,130,170,.75)'; ctx.lineWidth = 7; ctx.stroke(); });
    // roads
    ctx.setLineDash([3, 9]); ctx.strokeStyle = 'rgba(60,45,25,.55)'; ctx.lineWidth = 3;
    scn.links.forEach(l => { const a = game.P[l[0]], b = game.P[l[1]]; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); });
    ctx.setLineDash([]);
    // where the chosen army can go
    const reach = reachOf();
    reach.forEach(id => {
      const a = game.P[sel], b = game.P[id], foe = s.prov[id].owner !== me;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = foe ? 'rgba(190,40,30,.85)' : 'rgba(255,255,255,.85)'; ctx.lineWidth = id === target ? 9 : 5; ctx.stroke();
    });
    // provinces
    const R = 25;
    scn.provinces.forEach(p => {
      const st = s.prov[p.id], f = game.F[st.owner], cap = s.fac[st.owner].capital === p.id;
      ctx.beginPath(); ctx.arc(p.x, p.y, R + (cap ? 3 : 0), 0, 7); ctx.fillStyle = f.color; ctx.fill();
      ctx.lineWidth = p.id === sel ? 6 : 3; ctx.strokeStyle = p.id === sel ? '#ffd84a' : reach.indexOf(p.id) >= 0 ? (st.owner !== me ? '#ff5a4a' : '#fff') : cap ? '#f6d98a' : 'rgba(30,22,12,.8)'; ctx.stroke();
      if (cap) { ctx.fillStyle = '#ffd84a'; ctx.font = '22px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', p.x, p.y - R - 12); }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(st.troops, p.x, p.y + 1);
      if (st.owner === me && game.maxSend(p.id) > 0) { ctx.beginPath(); ctx.arc(p.x + R * .72, p.y - R * .72, 6, 0, 7); ctx.fillStyle = '#ffd84a'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#2a2118'; ctx.stroke(); }
      const gn = game.gensAt(p.id).length;
      if (gn) { ctx.fillStyle = '#2a2118'; ctx.fillRect(p.x - R - 4, p.y - R - 6, 3, 22); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x - R - 1, p.y - R - 6); ctx.lineTo(p.x - R + 13, p.y - R - 1); ctx.lineTo(p.x - R - 1, p.y - R + 5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      const label = W.nm(p); ctx.font = 'bold 17px Georgia,serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(241,228,198,.9)';
      ctx.strokeText(label, p.x, p.y + R + 14); ctx.fillStyle = '#2a2118'; ctx.fillText(label, p.x, p.y + R + 14);
    });
    // the last march
    if (flash) {
      const a = game.P[flash.from], b = game.P[flash.to], t = Math.min(1, (performance.now() - flash.t0) / 500);
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.strokeStyle = flash.color; ctx.lineWidth = 10; ctx.globalAlpha = .9; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = flash.color; ctx.beginPath(); ctx.moveTo(x + 22 * Math.cos(ang), y + 22 * Math.sin(ang)); ctx.lineTo(x + 16 * Math.cos(ang + 2.4), y + 16 * Math.sin(ang + 2.4)); ctx.lineTo(x + 16 * Math.cos(ang - 2.4), y + 16 * Math.sin(ang - 2.4)); ctx.fill();
      ctx.globalAlpha = 1;
      if (performance.now() - flash.t0 < 900) requestAnimationFrame(draw); else { flash = null; requestAnimationFrame(draw); }
    }
  }
  function showMarch(ev) { if (ev && is3d()) { m3.flash(ev, ev.kind === 'move' ? '#ffffff' : game.F[ev.att].color); return; } if (ev) { flash = { from: ev.from, to: ev.to, t0: performance.now(), color: ev.kind === 'move' ? '#ffffff' : game.F[ev.att].color }; draw(); } }

  /* ---------- touch: drag to move the map, pinch to zoom, tap to choose ---------- */
  const cv0 = $('wrap'), pts = new Map(), SLOP = 14; let moved = 0, pinch = 0, sx0 = 0, sy0 = 0;   // SLOP: how far a finger may wobble and still count as a tap
  cv0.addEventListener('pointerdown', e => { if (e.target.tagName !== 'CANVAS') return; cv0.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { moved = 0; sx0 = e.clientX; sy0 = e.clientY; } pinch = 0; });
  cv0.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) { const was = moved; moved = Math.max(moved, Math.hypot(e.clientX - sx0, e.clientY - sy0)); if (moved > SLOP) { const jx = was <= SLOP ? e.clientX - sx0 : dx, jy = was <= SLOP ? e.clientY - sy0 : dy; if (is3d()) m3.pan(jx, jy); else { view.x += jx; view.y += jy; clamp(); draw(); } } }
    else if (pts.size === 2) {
      const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), r = cv0.getBoundingClientRect();
      if (pinch) zoom(d / pinch, (a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top);
      pinch = d; moved = 99;
    }
  });
  function up(e) { const had = pts.has(e.pointerId); pts.delete(e.pointerId); pinch = 0; if (had && e.type === 'pointerup' && moved <= SLOP && !pts.size) { const r = cv0.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); } }
  cv0.addEventListener('pointerup', up); cv0.addEventListener('pointercancel', up);
  cv0.addEventListener('wheel', e => { e.preventDefault(); const r = cv0.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  function zoom(f, cx, cy) { if (is3d()) { m3.zoom(f); return; } const k0 = view.k; view.k = Math.max(minK, Math.min(2.4, k0 * f)); const r = view.k / k0; view.x = cx - (cx - view.x) * r; view.y = cy - (cy - view.y) * r; clamp(); draw(); }
  function tap(sx, sy) {
    if (!game) return;
    if (busy) { skip = true; if (m3) m3.finish(); return; }
    let hit = null;
    if (pendCard >= 0) { const c = game.s.hand[pendCard], id = is3d() ? m3.pick(sx, sy) : null, i = pendCard; pendCard = -1; if (id && game.playCard(i, id)) { save(); sel = id; target = null; refresh(); toast(t('cardUsed', t('c_' + c))); } else { refresh(); toast(t('cardBad')); } return; }
    if (is3d()) hit = m3.pick(sx, sy);
    else { const mx = (sx - view.x) / view.k, my = (sy - view.y) / view.k, lim = Math.max(40, 34 / view.k); let best = lim * lim;
      scn.provinces.forEach(p => { const q = (p.x - mx) * (p.x - mx) + (p.y - my) * (p.y - my); if (q < best) { best = q; hit = p.id; } }); }
    const s = game.s;
    if (hit && sel && hit !== sel && !s.over && s.prov[sel].owner === s.player && game.maxSend(sel) > 0 && game.adj[sel].indexOf(hit) >= 0) { target = hit; sendN = game.maxSend(sel); }
    else { sel = hit; target = null; }
    refresh();
  }

  /* ---------- the panel under the map ---------- */
  function stars(n) { return n ? '★'.repeat(n) : '–'; }
  function oddsWord(r) { return r >= 1.6 ? ['odds4', '#1f7a3a'] : r >= 1.2 ? ['odds3', '#1f7a3a'] : r >= 0.9 ? ['odds2', '#9a6a00'] : r >= 0.65 ? ['odds1', '#a8322a'] : ['odds0', '#a8322a']; }
  function provInfo(id) {
    const s = game.s, p = game.P[id], st = s.prov[id], f = game.F[st.owner], cap = s.fac[st.owner].capital === id;
    const gens = game.gensAt(id).map(g => genLine(g)).join('');
    const rel = st.owner === s.player ? ['mine', 'mine'] : f.neutral ? ['lord', ''] : ['foe', 'foe'];
    return '<h3><span class="dot" style="background:' + f.color + '"></span>' + nm(p) + (cap ? ' ★' : '') + ' <small>· ' + nm(f) + '</small><span class="rel ' + rel[1] + '">' + t(rel[0]) + '</span></h3>' +
      '<div class="meta">' + t('troops', num(st.troops)) + (st.owner === s.player ? t('canMarch', num(game.maxSend(id))) : '') + ' · ' + t('income', p.income) + '<br>' +
      esc(W.tx(game.terrain[p.terrain || 'plain'].name)) + (cap ? t('capital') : '') + ' · ' + t('defence', (game.defMult(id) * game.rules.homeGround).toFixed(2)) + '</div>' + gens;
  }
  function gbio(g) { const d = (scn.generals || [])[game.s.gens.indexOf(g)]; return d && d.bio ? d.bio : ''; }
  function oddsOf(g) { const o = game.bribeOdds(game.s.player, g); return o <= 0 ? 'bNo' : o >= 0.55 ? 'bHi' : o >= 0.3 ? 'bMid' : 'bLo'; }
  function bribeBtn(g) {                               // a purse for an enemy general within reach, or for a prisoner
    const me = game.s.player, gi = game.s.gens.indexOf(g); if (g.fac === me || !game.canBribe(me, g)) return '';
    const o = oddsOf(g), c = game.bribeCost(g);
    return '<br><button class="btn" data-act="bribe" data-v="' + gi + '"' + (o === 'bNo' || game.s.fac[me].gold < c ? ' disabled' : '') + '>' + t(g.held === me ? 'persuade' : 'bribe', c) + '</button> <small>' + t(o) + '</small>';
  }
  function genLine(g, where) {
    const b = gbio(g), me = game.s.player;
    return '<p class="gen"><b>' + nm(g) + '</b> <em>' + t('gen', stars(g.atk), stars(g.def)) + '</em>' + (g.skills && g.skills.length ? ' <span class="sk">' + g.skills.map(x => t('sk_' + x)).join(' · ') + '</span>' : '') + ' <small>· ' + t('loyal', g.loyal) + (g.held ? ' · ' + t('heldBy', nm(game.F[g.held])) : where ? ' · ' + t('atPlace', nm(game.P[g.at])) : '') + '</small>' +
      (b ? '<br><small>' + fill(b) + '</small>' : '') + bribeBtn(g) +
      (g.held && g.fac === me ? '<br><button class="btn" data-act="ransom" data-v="' + game.s.gens.indexOf(g) + '"' + (game.s.fac[me].gold < game.ransomCost(g) ? ' disabled' : '') + '>' + t('ransomBtn', game.ransomCost(g)) + '</button>' : '') + '</p>';
  }
  function pactLine(fid) {
    const me = game.s.player, out = [];
    game.kingdoms().forEach(o => { if (o === fid) return; const p = game.pact(fid, o); if (!p) return;
      out.push(o === me ? t(p.ally ? 'pactAlly' : 'pactTruce', p.until - game.s.turn) : t(p.ally ? 'pactOther' : 'truceOther', nm(game.F[o]))); });
    return out.length ? '<br><small style="color:var(--jade)">' + out.join(' · ') + '</small>' : '';
  }
  function sideCard(fid, full) {
    const f = game.F[fid], st = game.s.fac[fid], me = game.s.player, gens = game.s.gens.filter(g => g.alive && !g.away && g.fac === fid), ru = game.rulerName(fid);
    let deal = '';
    if (full && fid !== me && !f.neutral && st.alive && !game.s.over) {
      const p = game.pact(me, fid), c = game.truceCost(me, fid);
      deal = '<h4>' + t('dealings') + '</h4>' + (p ? '<button class="btn red" data-act="break" data-v="' + fid + '">' + t('breakPact') + '</button><p><small>' + t('breakWarn', game.rules.oathTurns) + '</small></p>'
        : game.blocked(me, fid) ? '<p><small>' + t('noTrust') + '</small></p>'
        : '<button class="btn" data-act="truce" data-v="' + fid + '"' + (game.s.fac[me].gold < c ? ' disabled' : '') + '>' + t('buyTruce', c, game.rules.truceTurns) + '</button>');
    }
    const mine = full && fid !== me ? game.s.gens.filter(g => g.alive && g.held === me && g.fac === fid) : [];
    return '<div class="side" style="--c:' + f.color + '"><b>' + nm(f) + '</b>' + (ru ? ' <small>· ' + t('rulerIs', esc(ru)) + '</small>' : '') + (fid === me ? '<span class="rel mine">' + t('you') + '</span>' : '') +
      '<br><small>' + t('holds', game.owned(fid).length, num(game.troops(fid))) + (st.capital ? ' · ' + t('capAt', nm(game.P[st.capital])) : '') + '</small>' + pactLine(fid) +
      (f.about ? '<p>' + esc(W.tx((game.start.about && game.start.about[fid]) || f.about)) + '</p>' : '') + deal +
      (full ? (gens.length ? gens.map(g => genLine(g, true)).join('') : '<p><small>' + t('noGens') + '</small></p>') : '') + '</div>';
  }
  function legend() {
    const s = game.s; $('tools').innerHTML = s.over ? '' : '<button data-act="cards">' + t('cardsT') + ' <b>' + s.hand.length + '</b></button>' + (s.goals.length ? '<button data-act="goals">' + t('goalsT') + ' <b>' + s.goals.filter(x => x.done).length + '/' + s.goals.length + '</b></button>' : '');
    $('legend').innerHTML = scn.factions.slice().sort((a, b) => (b.id === s.player) - (a.id === s.player)).map(f => '<button data-act="side" data-v="' + f.id + '" data-me="' + t('youTag') + '" class="' + (f.id === s.player ? 'me' : '') + (s.fac[f.id].alive ? '' : ' dead') + '"><i style="background:' + f.color + '"></i>' + nm(f) + ' <b>' + game.owned(f.id).length + '</b></button>').join('');
  }
  function brief(first) {
    const s = game.s, me = s.player, f = game.F[me], others = scn.factions.filter(x => x.id !== me).map(x => sideCard(x.id, false)).join('');
    modal('<h2>' + esc(game.date(0)) + ' · ' + t('brief') + '</h2>' + ((game.start.story || scn.story) ? '<p>' + fill(game.start.story || scn.story) + '</p>' : '') +
      '<h4>' + t('you') + '</h4><div class="side" style="--c:' + f.color + '"><b>' + nm(f) + '</b> <small>· ' + t('holds', game.owned(me).length, num(game.troops(me))) + '</small>' + (((game.start.intro && game.start.intro[me]) || f.intro) ? '<p>' + fill((game.start.intro && game.start.intro[me]) || f.intro) + '</p>' : '') + '</div>' +
      '<h4>' + t('others') + '</h4>' + others +
      '<h4>' + t('yourGens') + '</h4>' + (s.gens.filter(g => g.alive && !g.away && g.fac === me).map(g => genLine(g, true)).join('') || '<p><small>' + t('noGens') + '</small></p>') +
      '<div class="row" style="margin-top:14px"><button class="btn gold" data-act="' + (first ? 'help' : 'close') + '">' + t(first ? 'how' : 'ok') + '</button>' + (first ? '<button class="btn plain" data-act="close">' + t('start') + '</button>' : '') + '</div>');
  }
  function who() { modal('<h2>' + t('who') + '</h2>' + scn.factions.map(f => sideCard(f.id, true)).join('') + '<button class="btn gold" data-act="close">' + t('ok') + '</button>'); }
  function refresh() {
    if (!game) return;
    legend();
    const s = game.s, me = s.player, F = s.fac[me];
    $('tMe').textContent = W.nm(game.F[me]); $('tSide').style.setProperty('--c', game.F[me].color); $('tSide').dataset.act = 'side'; $('tSide').dataset.v = me;
    $('tDate').textContent = game.date();
    $('tGold').textContent = F.gold; $('tInc').textContent = t('perSeason', game.income(me)); $('tArmy').textContent = game.troops(me); $('tCap').textContent = '/ ' + game.supply(me);
    if (lastGold !== null && lastGold !== F.gold) { const g = $('tGold'); g.classList.remove('bump'); void g.offsetWidth; g.classList.add('bump'); } lastGold = F.gold;
    $('endBtn').disabled = !!s.over;
    let h = '';
    if (s.over) h = '<h3>' + t(s.over.won ? 'victory' : 'defeat') + ' · ' + t('scoreT', game.score()) + ' · ' + rank() + '</h3><div class="meta">' + esc(game.text(s.over.m)) + (scn.history ? '<br><small>' + fill(scn.history) + '</small>' : '') + '</div><div class="row"><button class="btn gold" data-act="again">' + t('again') + '</button><button class="btn plain" data-act="home">' + t('wars') + '</button></div>';
    else if (!sel) h = '<h3><span class="dot" style="background:' + game.F[me].color + '"></span>' + nm(game.F[me]) + '<span class="rel mine">' + t('you') + '</span></h3><div class="meta">' + t('youAre', nm(game.F[me]), esc(game.rulerName(me))) + '</div><p class="hint">' + t('hintNone') + '</p>';
    else if (target) {
      const foe = s.prov[target].owner !== me, max = game.maxSend(sel); sendN = Math.max(1, Math.min(sendN, max));
      h = '<h3>' + nm(game.P[sel]) + ' → ' + nm(game.P[target]) + '</h3><div class="meta">' + t('send', num(sendN), num(max)) +
        (foe ? t('against', num(s.prov[target].troops)) + ' · <span class="odds" id="odds"></span>' : '') +
        '<input type="range" id="slider" min="1" max="' + max + '" value="' + sendN + '"></div>' +
        '<div class="row"><button class="btn ' + (foe ? 'red' : 'gold') + '" data-act="go">' + t(foe ? 'attack' : 'march') + '</button><button class="btn plain" data-act="cancel">' + t('cancel') + '</button></div>';
    } else {
      h = provInfo(sel);
      if (s.prov[sel].owner === me) {
        const m = game.recruitMax(me), c = game.rules.recruitCost;
        h += '<div class="row"><button class="btn" data-act="rec" data-v="1"' + (m < 1 ? ' disabled' : '') + '>' + t('raise1', c) + '</button>' +
          '<button class="btn" data-act="rec" data-v="5"' + (m < 5 ? ' disabled' : '') + '>' + t('raise5', c * 5) + '</button></div>' +
          '<p class="hint">' + t(game.maxSend(sel) > 0 ? 'hintGo' : 'hintSpent') + (m < 1 ? t(F.gold < c ? 'noGold' : 'noFood') : '') + '</p>';
      }
    }
    if (sel && !target && !s.over && game.F[s.prov[sel].owner].neutral && game.touches(me, sel)) { const c = game.tributeCost(me, sel); h += '<div class="row"><button class="btn" data-act="tribute" data-v="' + sel + '"' + (F.gold < c ? ' disabled' : '') + '>' + t('tributeBtn', c) + '</button></div>'; }
    $('panel').innerHTML = h;
    if (target && !s.over) { const sl = $('slider'); sl.oninput = () => { sendN = +sl.value; odds(); }; odds(); }
    draw();
  }
  function odds() {
    $('sendN').textContent = num(sendN); const o = $('odds'); if (!o) return;
    const w = oddsWord(game.forecast(sel, target, sendN)); o.textContent = t(w[0]); o.style.color = w[1];
  }
  let toastT = 0;
  function toast(x) { const e = $('toast'); e.textContent = x; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2800); }
  function modal(html) { $('box').innerHTML = html; $('modal').classList.add('on'); }
  function help() {
    modal('<h2>' + t('how') + '</h2><ul><li>' + t('h1', Math.ceil(game.ids.length * game.rules.winShare), game.ids.length) + '</li><li>' + t('h2') + '</li><li>' + t('h3') + '</li><li>' + t('h4') + '</li><li>' + t('h5') + '</li><li>' + t('h8') + '</li><li>' + t('h6') + '</li><li>' + t('h9') + '</li><li>' + t('h7') + '</li></ul><button class="btn gold" data-act="close">' + t('start') + '</button>');
  }
  function menu() {
    const n = nameSeg();
    modal('<h2>' + nm(scn) + '</h2><h4>' + t('language') + '</h4><div>' + uiSeg() + '</div>' + (n ? '<h4>' + t('names') + '</h4><div>' + n + '</div>' : '') +
      (W.Map3D && window.THREE ? '<h4>' + t('map') + '</h4><div>' + seg('view', [['3d', t('v3')], ['2d', t('v2')]], is3d() ? '3d' : '2d') + '</div>' : '') +
      '<div class="row" style="margin-top:16px"><button class="btn" data-act="brief">' + t('brief') + '</button><button class="btn" data-act="who">' + t('who') + '</button><button class="btn" data-act="help">' + t('how') + '</button><button class="btn" data-act="log">' + t('chronicle') + '</button><button class="btn" data-act="fit">' + t('whole') + '</button></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn plain" data-act="again">' + t('over') + '</button><button class="btn plain" data-act="home">' + t('wars') + '</button><button class="btn gold" data-act="close">' + t('back') + '</button></div>');
  }
  function chronicle(list, title) {
    const rows = list.slice().reverse().map(e => '<li><span class="dot" style="background:' + game.F[e.f].color + '"></span>' + (title ? '' : '<small>' + game.date(e.t) + ':</small> ') + (e.kind === 'event' ? '<b style="color:#ffe9a8">' + esc(game.text(e.m)) + '</b>' : esc(game.text(e.m))) + '</li>').join('');
    modal('<h2>' + (title || t('chronicle')) + '</h2>' + (rows ? '<ul style="list-style:none;padding-left:0">' + rows + '</ul>' : '<p>' + t('quiet') + '</p>') + '<button class="btn gold" data-act="close">' + t('ok') + '</button>');
  }
  function rank() { const p = game.score(); return t(p >= 450 ? 'rank4' : p >= 300 ? 'rank3' : p >= 180 ? 'rank2' : p >= 90 ? 'rank1' : 'rank0'); }
  function goals() {
    modal('<h2>' + t('goalsT') + ' · ' + t('scoreT', game.score()) + '</h2>' + game.s.goals.map(x => { const d = game.goalDef(x.id); return '<div class="side" style="--c:' + (x.done ? 'var(--jade)' : x.lost ? 'var(--line)' : 'var(--lamp)') + ';opacity:' + (x.lost ? .55 : 1) + '"><b style="font-size:15px">' + fill(d.text) + '</b><br><small>' + t('reward', d.reward) + (x.done ? ' · ' + t('gDone') : x.lost ? ' · ' + t('gLost') : '') + '</small></div>'; }).join('') +
      '<p><small>' + rank() + '</small></p><button class="btn gold" data-act="close">' + t('ok') + '</button>');
  }
  function cards() {
    const h = game.s.hand;
    modal('<h2>' + t('cardsT') + '</h2>' + (h.length ? h.map((c, i) => '<div class="card2"><div><b>' + t('c_' + c) + '</b><br><small>' + t('d_' + c) + '</small></div><button class="btn gold" data-act="card" data-v="' + i + '">' + t('useCard') + '</button></div>').join('') : '<p>' + t('noCards') + '</p>') +
      '<button class="btn plain" data-act="close">' + t('ok') + '</button>');
  }
  /* a battle on the screen: both armies, the rounds so far, and the tactics to choose from */
  function battle(b, then) { fight = { b: b, then: then }; busy = false; drawBattle(); }
  function drawBattle() {
    const b = fight.b, me = game.s.player, mineA = b.att === me, gl = l => l.map(i => game.s.gens[i]).filter(g => g.alive);
    const side = (who) => { const A = who === 'A', f = game.F[A ? b.att : b.def], n = A ? b.A : b.D, n0 = A ? b.A0 : b.D0, gs = gl(A ? b.gA : b.gD);
      return '<div class="army" style="--c:' + f.color + '"><b>' + nm(f) + '</b> <small>' + t((A === mineA) ? 'us' : 'them') + '</small><div class="bar"><i style="width:' + Math.max(0, Math.min(100, n / n0 * 100)) + '%"></i></div><b class="n">' + Math.round(n * 1000).toLocaleString() + '</b>' +
        (gs.length ? '<br><small>' + gs.map(g => nm(g) + (g.skills.length ? ' (' + g.skills.map(x => t('sk_' + x)).join(', ') + ')' : '')).join(' · ') + '</small>' : '') + '</div>'; };
    const rows = b.log.map(l => { if (l.duel) return '<li>' + t('duelWon', nm(game.s.gens[l.duel.won === 'A' ? l.duel.a : l.duel.d]), nm(game.s.gens[l.duel.won === 'A' ? l.duel.d : l.duel.a])) + '</li>';
      const mt = mineA ? l.tA : l.tD, ft = mineA ? l.tD : l.tA, e = mineA ? l.edge : -l.edge, ml = mineA ? l.lossA : l.lossD, fl = mineA ? l.lossD : l.lossA;
      return '<li><b>' + l.round + '.</b> ' + t(mt) + ' ' + t('vs') + ' ' + t(ft) + ' · <b style="color:' + (e > 0 ? 'var(--jade)' : e < 0 ? 'var(--flare)' : 'var(--dim)') + '">' + t(e > 0 ? 'edge1' : e < 0 ? 'edgeM' : 'edge0') + '</b><br><small>' + t('us') + ' −' + Math.round(ml * 1000).toLocaleString() + ' · ' + t('them') + ' −' + Math.round(fl * 1000).toLocaleString() + '</small></li>'; }).join('');
    let foot;
    if (b.over) { const won = (b.over === 'win') === mineA; foot = '<h3 style="margin:8px 0;color:' + (won ? 'var(--lamp)' : 'var(--flare)') + '">' + t(mineA ? (won ? 'bWin' : 'bLose') : (won ? 'bHeld' : 'bLost')) + '</h3><button class="btn gold" data-act="bdone">' + t('ok') + '</button>'; }
    else {
      const w = game.lean(b, mineA ? 'D' : 'A'), fav = ['charge', 'hold', 'flank'].sort((x, y) => w[y] - w[x])[0], canFire = mineA ? b.fireA : b.fireD, duel = !b.duel && b.round === 0 && game.has(mineA ? b.gA : b.gD, 'duel') && (mineA ? b.gD : b.gA).length;
      foot = '<p class="hint"><b>' + t('roundT', b.round + 1) + '</b> · ' + t('tends', t(fav)) + (b.peek ? '<br><b style="color:var(--jade)">' + t('peek', t(b.peek)) + '</b>' : '') + '</p>' +
        '<div class="tac">' + ['charge', 'hold', 'flank'].map(x => '<button class="btn" data-act="tac" data-v="' + x + '">' + t(x) + '</button>').join('') + (canFire ? '<button class="btn red" data-act="tac" data-v="fire">' + t('fire') + '</button>' : '') + '</div>' +
        '<p><small>' + t('rps') + '</small></p><div class="row">' + (duel ? '<button class="btn" data-act="duel">' + t('duelBtn') + '</button>' : '') + '<button class="btn plain" data-act="bquit">' + t(mineA ? 'retreatBtn' : 'yieldBtn') + '</button><button class="btn plain" data-act="bauto">' + t('autoBtn') + '</button></div>';
    }
    $('modal').dataset.lock = '1';
    modal('<h2>' + (mineA ? t('fightT') + ' · ' + nm(game.P[b.to]) : t('defendT', nm(game.F[b.att]), nm(game.P[b.to]))) + '</h2><div class="vs">' + side(mineA ? 'A' : 'D') + side(mineA ? 'D' : 'A') + '</div>' + (rows ? '<ul class="blog">' + rows + '</ul>' : '') + foot);
  }
  /* after the other sides have moved: history's choices first, then offers, then the news of the season */
  function flow() {
    if (!game) return; const s = game.s; $('modal').dataset.lock = '';
    if (s.over) { $('modal').classList.remove('on'); return refresh(); }
    if (s.pending.length) {
      const e = game.EV[s.pending[0]]; $('modal').dataset.lock = '1';
      return modal('<h2>' + esc(game.date()) + ' · ' + fill(e.title) + '</h2>' + (e.text ? '<p>' + fill(e.text) + '</p>' : '') + e.options.map((o, k) =>
        '<p><button class="btn ' + (k ? '' : 'gold') + '" style="width:100%;text-align:left" data-act="opt" data-v="' + k + '">' + fill(o.label) + (k === (e.ai || 0) ? ' <small>(' + t('asHistory') + ')</small>' : '') + '</button></p>').join(''));
    }
    if (s.offers.length) {
      const o = s.offers[0]; $('modal').dataset.lock = '1';
      return modal('<h2>' + t('offerT', nm(game.F[o.from])) + '</h2><p>' + t('offerP', nm(game.F[o.from]), nm(game.F[o.against]), game.rules.pactTurns) + '</p><div class="row"><button class="btn gold" data-act="offer" data-v="y">' + t('accept') + '</button><button class="btn plain" data-act="offer" data-v="n">' + t('decline') + '</button></div>');
    }
    const me = 'f:' + s.player, news = s.log.slice(Math.min(newsFrom, s.log.length)).filter(x => x.kind !== 'battle' || x.m.indexOf(me) >= 0); newsFrom = s.log.length;
    refresh();
    if (news.length && newsTitle) chronicle(news, newsTitle); else { $('modal').classList.remove('on'); if (newsTitle) toast(t('yourMove', game.date())); }
    newsTitle = '';
  }

  /* ---------- buttons ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) { if (e.target.id === 'modal' && !$('modal').dataset.lock) $('modal').classList.remove('on'); return; }
    const a = b.dataset.act, v = b.dataset.v; if (b.tagName === 'A') e.preventDefault();
    if (busy) { skip = true; if (m3) m3.finish(); return; }           // any button during a replay skips it
    if (a === 'scn') setup(v);
    else if (a === 'home') { $('modal').classList.remove('on'); home(); }
    else if (a === 'ui') { W.ui = v; store.set('ui', v); words(); if (game) { menu(); refresh(); } else if (scn) setup(scn.id); else home(); }
    else if (a === 'lang') { W.lang = v; store.set('lang:' + scn.id, v); if (game) { menu(); refresh(); } else setup(scn.id); }
    else if (a === 'view') { want3d = v === '3d'; store.set('view', v); if (want3d && !m3) { m3 = new W.Map3D($('map3'), $('labels'), scn); if (!m3.ok) m3 = null; } resize(); fit(false); refresh(); menu(); }
    else if (a === 'year') { startId = v; store.set('start:' + scn.id, v); setup(scn.id); }
    else if (a === 'start') { store.del('save:' + scn.id); start(v); save(); }
    else if (a === 'continue') { const sv = store.get('save:' + scn.id); start(sv.player, sv); }
    else if (a === 'again') { $('modal').classList.remove('on'); store.del('save:' + scn.id); setup(scn.id); }
    else if (a === 'close') { $('modal').classList.remove('on'); if (game && (game.s.pending.length || game.s.offers.length)) flow(); }
    else if (a === 'menu') menu();
    else if (a === 'help') help();
    else if (a === 'brief') brief(false);
    else if (a === 'who') who();
    else if (a === 'cards') cards();
    else if (a === 'goals') goals();
    else if (a === 'card') { const i = +v, c = game.s.hand[i]; $('modal').classList.remove('on');
      if (W.CARDS[c]) { pendCard = i; sel = target = null; refresh(); $('panel').innerHTML = '<h3>' + t('c_' + c) + '</h3><p class="hint">' + t('pickTarget', t('d_' + c)) + '</p><button class="btn plain" data-act="cardno">' + t('cancel') + '</button>'; }
      else if (game.playCard(i)) { save(); refresh(); toast(t('cardUsed', t('c_' + c))); } }
    else if (a === 'cardno') { pendCard = -1; refresh(); }
    else if (a === 'tac') { game.round(fight.b, v); drawBattle(); }
    else if (a === 'duel') { game.duel(fight.b); drawBattle(); }
    else if (a === 'bauto') { game.auto(fight.b); drawBattle(); }
    else if (a === 'bquit') { game.quit(fight.b); drawBattle(); }
    else if (a === 'bdone') { const f = fight; fight = null; $('modal').dataset.lock = ''; $('modal').classList.remove('on'); f.then(game.conclude(f.b)); }
    else if (a === 'opt') { game.choose(game.s.pending[0], +v); save(); flow(); }
    else if (a === 'offer') { game.answer(0, v === 'y'); save(); flow(); }
    else if (a === 'bribe') { const g = game.s.gens[+v], res = game.bribe(game.s.player, +v); if (res) { save(); $('modal').classList.remove('on'); refresh(); toast(t(res.ok ? 'bribeYes' : 'bribeNo', W.nm(g))); } }
    else if (a === 'ransom') { if (game.ransom(+v)) { save(); refresh(); who(); } }
    else if (a === 'tribute') { const nmP = W.nm(game.P[v]); if (game.tribute(game.s.player, v)) { save(); refresh(); toast(t('tributeDone', nmP)); } }
    else if (a === 'truce') { if (game.buyTruce(game.s.player, v)) { save(); refresh(); modal('<h2>' + nm(game.F[v]) + '</h2>' + sideCard(v, true) + '<button class="btn gold" data-act="close">' + t('ok') + '</button>'); } }
    else if (a === 'break') { if (game.breakPact(game.s.player, v)) { save(); refresh(); modal('<h2>' + nm(game.F[v]) + '</h2>' + sideCard(v, true) + '<button class="btn gold" data-act="close">' + t('ok') + '</button>'); } }
    else if (a === 'side') modal('<h2>' + nm(game.F[v]) + '</h2>' + sideCard(v, true) + '<button class="btn gold" data-act="close">' + t('ok') + '</button>');
    else if (a === 'log') chronicle(game.s.log.slice(-60));
    else if (a === 'fit') { $('modal').classList.remove('on'); fit(false); draw(); }
    else if (a === 'cancel') { target = null; refresh(); }
    else if (a === 'rec') { if (game.recruit(game.s.player, sel, +v)) { save(); refresh(); } }
    else if (a === 'go') {
      const was = {}; game.ids.forEach(id => { was[id] = game.s.prov[id].owner; });
      const first = game.march(sel, target, sendN, { fight: true }); if (!first) return;
      if (first.kind === 'pact') { target = null; refresh(); return toast(t('pactBars', W.nm(game.F[first.with]))); }
      const after = ev => {
        const done = () => { busy = false; if (m3) m3.ownOv = null; sel = ev.from; if (ev.kind !== 'move') toast(t(ev.kind === 'win' ? 'won' : 'lost', W.nm(game.P[ev.to]), num(ev.aLoss), num(ev.dLoss))); if (ev.kind !== 'lose') sel = ev.to; target = null; save(); refresh(); };
        if (is3d()) { busy = true; target = null; sel = null; m3.ownOv = was; $('panel').innerHTML = ''; draw(); play(ev, done); }   // the town changes hands when the squad arrives
        else { done(); showMarch(ev); }
      };
      if (first.kind === 'battle') battle(first.b, after); else after(first);
    }
    else if (a === 'end') {
      const before = game.s.turn, owners = {}, log0 = game.s.log.length; game.ids.forEach(id => { owners[id] = game.s.prov[id].owner; });
      sel = target = null; pendCard = -1; skip = false;
      const finish = () => { busy = false; if (m3) m3.ownOv = null; save(); newsFrom = Math.min(log0, game.s.log.length); newsTitle = t('happened', game.date(before)); flow(); };
      const turn = r => {                               // replay what the others did; when they attack you, stop and fight
        const list = is3d() ? r.marches.slice(0, 12) : []; let i = 0;
        const next = () => {
          if (i < list.length && !skip) { const ev = list[i++]; if (!m3.sees(ev.to)) m3.glide(game.P[ev.to].x, game.P[ev.to].y + 40);
            return setTimeout(() => play(ev, () => { if (ev.kind === 'win') owners[ev.to] = ev.att; draw(); setTimeout(next, 120); }), m3.goal ? 380 : 0); }
          r.marches.forEach(ev => { if (ev.kind === 'win') owners[ev.to] = ev.att; });
          if (!r.paused) return finish();
          if (is3d()) m3.glide(game.P[r.battle.to].x, game.P[r.battle.to].y + 40);
          battle(r.battle, ev => { const go = () => { if (ev.kind === 'win') owners[ev.to] = ev.att; busy = true; draw(); turn(game.resume()); }; if (is3d()) { busy = true; play(ev, go); } else go(); });
        };
        next();
      };
      busy = true; if (m3) m3.ownOv = owners; $('panel').innerHTML = ''; draw(); turn(game.endTurn({ fight: true }));
    }
  });
  function play(ev, done) {
    const texts = ev.kind === 'move' ? {} : { a: '−' + num(ev.aLoss), d: '−' + num(ev.dLoss), mid: ev.att === game.s.player ? t(ev.kind === 'win' ? 'win' : 'lose') : '' };
    m3.flash(ev, game.F[ev.att].color, texts, done);
  }
  window.addEventListener('resize', resize);
  home();
  const q = new URLSearchParams(location.search).get('war'); if (q && W.scenarios[q]) setup(q);
})();
