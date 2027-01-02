/* Warfare — screens, the map and touch controls. The rules live in core.js, the 3D map in map3d.js. */
(function () {
  'use strict';
  const W = window.WARFARE, $ = id => document.getElementById(id);
  // This entry point keeps the strategy campaign independent from action saves.
  const boardOnly=!W.tianshui&&(document.body.hasAttribute('data-tabletop')||/\/board\.html$/.test(location.pathname)||new URL(location.href).searchParams.get('board')==='shu');
  const campaign=W.campaign;
  const prefix=boardOnly?'warfare:strategy:':'warfare:';
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(prefix + k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(prefix + k, JSON.stringify(v)); } catch (e) { /* private mode: play without saving */ } },
    del(k) { try { localStorage.removeItem(prefix + k); } catch (e) { } }
  };
  W.STR.en.hideLabels='Hide labels';W.STR.en.showLabels='Show labels';
  W.STR.ko.hideLabels='표시 숨기기';W.STR.ko.showLabels='표시 켜기';
  Object.assign(W.STR.en, {
    sub: 'Great wars of history, one map at a time. Pick a war.', allGames: '← All games', allWars: '← All wars', wars: 'All wars',
    more: 'More wars to come', moreP: 'Each war is its own map, sides and generals on the same rules.', names: 'Names in', language: 'Language',
    choose: 'Choose your kingdom', ruler: 'Ruler', nprov: '$1 provinces', cont: 'Continue', easy: 'Easier', medium: 'Medium', hard: 'Hard',
    end: 'End turn', victory: 'Victory', defeat: 'Defeat', again: 'Play again', num: '$1,000',
    hintNone: 'A gold underline marks your troops. Tap a city to look inside. Region pulls back and keeps it selected. To attack, pick your city and a neighboring rival in either order. Tap the same city again to clear. Drag to move or pinch to zoom.',
    send: 'Send <b id="sendN">$1</b> of $2', against: ' against <b>$1</b>', attack: 'Attack', march: 'March', cancel: 'Cancel',
    troops: 'Troops: <b>$1</b>', canMarch: ' ($1 can march)', income: 'Gold each season: <b>$1</b>', capital: ', walled capital', defence: 'Defense ×$1', gen: '(attack $1, defense $2)',
    raise1: 'Raise 1,000 ($1 gold)', raise5: 'Raise 5,000 ($1 gold)', hintGo: 'Tap a linked province to march there or attack it.',
    hintSpent: 'These troops are resting. Gather troops or recruit to march now.', noGold: ' Not enough gold to raise troops.',
    noFood: " Your lands can't feed a bigger army: take more provinces.",
    odds4: 'Very likely to win', odds3: 'Likely to win', odds2: 'Could go either way', odds1: 'Risky', odds0: 'Almost hopeless',
    won: 'Victory at $1. You lost $2, they lost $3.', lost: 'Beaten back at $1. You lost $2, they lost $3.', yourMove: '$1. Your move.',
    how: 'How to play', start: 'Start',
    h1: '<b>Goal:</b> hold most of the map ($1 of $2 provinces), or knock out every rival kingdom.',
    h2: '<b>Each season</b> your provinces pay gold. Spend it to raise troops in any province you hold.',
    h3: '<b>March:</b> tap your province, then a linked one. Choose how many to send. You must leave 1,000 behind.',
    h4: '<b>Battles:</b> more troops win. The defender always has a small edge, and mountains, rivers and capitals add to it. Generals make an army stronger, and ride along when at least half the army marches.',
    h5: 'Recruits and reinforcements defend at once and can march next season. Troops rest after fighting. Press <b>End turn</b> and the other kingdoms move.',
    chronicle: 'Chronicle', whole: 'See whole map', over: 'Start over', back: 'Back to the map', map: 'Map', v3: '3D', v2: 'Flat',
    happened: 'What happened in $1', quiet: 'A quiet season. Nothing changed hands.', ok: 'Continue',
    charge: 'Charge', hold: 'Hold', flank: 'Flank', fire: 'Fire', sk_charge: 'Shock', sk_wall: 'Iron wall', sk_ambush: 'Ambush', sk_fire: 'Fire', sk_insight: 'Insight', sk_duel: 'Duelist', sk_rally: 'Leader', sk_swift: 'Swift',
    rps: 'Wedge beats wide wings. Wide wings beat a shield wall. A shield wall stops a wedge.', tends: 'Their commander favors $1.', peek: 'Insight: this round they will probably $1.', roundT: 'Round $1 of 3', us: 'You', them: 'Enemy',
    edge1: 'You outplayed them!', edge0: 'An even exchange.', edgeM: 'They outplayed you.', duelBtn: 'Challenge to a duel', duelWon: '$1 beat $2 in single combat!', retreatBtn: 'Retreat', yieldBtn: 'Give up the town, save the army', autoBtn: 'Auto',
    fightT: 'Battle', defendT: '$1 attacks $2!', bWin: 'Victory!', bLose: 'Beaten back.', bHeld: 'You held!', bLost: 'The town is lost.', vs: 'against',
    c_rumour: 'Rumors', d_rumour: 'A quarter of the garrison of an enemy province next to you melts away.', c_discord: 'Sow discord', d_discord: 'Generals in an enemy province next to you lose 2 loyalty.',
    c_march: 'Forced march', d_march: 'Troops in one of your provinces may march again this season.', c_levy: 'Levy', d_levy: 'One of your provinces gains 3,000 troops.', c_fort: 'Fortify', d_fort: 'One of your provinces defends far better for four seasons.',
    c_empty: 'Empty fort', d_empty: 'The enemy will not attack one of your provinces this season.', c_fire: 'Fire attack', d_fire: 'You may use Fire in your battles this season.', c_harvest: 'Good harvest', d_harvest: 'Gain 8 gold.',
    cardsT: 'Stratagems', useCard: 'Play', pickTarget: '$1: tap the province.', cardUsed: '$1 played.', cardBad: 'That stratagem cannot be used on that city.', noCards: 'No stratagems. You gain one each season.',
    goalsT: 'Goals', reward: '+$1 gold', gDone: 'done', gLost: 'missed', scoreT: 'Score $1', rank4: 'Master of the realm', rank3: 'Hegemon', rank2: 'Able ruler', rank1: 'Warlord', rank0: 'Nobody',
    h8: '<b>Single combat.</b> Your general rides out first. Thrust beats Feint, Feint beats Parry, and Parry beats Thrust. Watch for the opposing move and change yours before the pass ends. A lead after four passes or an unbeatable lead wins the battle.',
    h9: '<b>Stratagems and goals:</b> you gain a stratagem card each season, and each kingdom has goals with deadlines that pay gold. Find both at the bottom right of the map.',
    year: 'Start in', asHistory: 'as in history', loyal: 'loyalty $1/5', bribe: 'Bribe ($1 gold)', persuade: 'Win him over ($1 gold)', bHi: 'likely to accept', bMid: 'could go either way', bLo: 'unlikely to accept', bNo: 'cannot be bought',
    bribeYes: '$1 has come over to you.', bribeNo: '$1 refused. The gold is spent.', tributeBtn: 'Offer tribute ($1 gold): they join you', tributeDone: '$1 has joined you without a fight.',
    pactAlly: 'Allied with you · $1 seasons left', pactTruce: 'Truce with you · $1 seasons left', pactOther: 'Allied with $1', truceOther: 'Truce with $1', dealings: 'Dealings',
    buyTruce: 'Buy a truce ($1 gold, $2 seasons)', breakPact: 'Break your word', breakWarn: 'If you break it, no one will make a pact with you for $1 seasons.', noTrust: 'They will not deal with you for now.',
    pactBars: 'You have a pact with $1. Break it first if you mean to attack.', heldBy: 'prisoner of $1', ransomBtn: 'Pay ransom ($1 gold)', captivesT: 'Prisoners',
    offerT: 'An offer from $1', offerP: '$1 proposes an alliance against $2, for $3 seasons. Allies cannot attack each other.', accept: 'Accept', decline: 'Decline',
    h6: '<b>Gold has other uses:</b> bribe an enemy general next to your land, pay a local lord to join you, buy a truce, or ransom a captured general. Tap a province, or a kingdom in the legend.',
    h7: '<b>History:</b> events arrive on their real dates and people die when they did. When a choice is yours, the first option is what really happened.',
    perSeason: '+$1 a season', win: 'Victory!', lose: 'Beaten back', hSide: 'You are', youTag: 'YOU', youAre: 'You are $1, led by $2. Your lands and towns are this color.', hDate: 'Season', hGold: 'Gold', hArmy: 'Total army', brief: 'The situation', you: 'You', others: 'The others', yourGens: 'Your generals', who: 'Military roster',
    holds: '$1 provinces · $2 troops', capAt: 'Capital: $1', rulerIs: 'Ruler: $1', mine: 'Yours', foe: 'Rival', lord: 'Local lord', atPlace: 'at $1', noGens: 'No generals left.',
    foot: '© 2026 TM Hong. All rights reserved. Free to play for personal use.'
  });
  Object.assign(W.STR.ko, {
    sub: '역사 속 큰 전쟁을 지도 위에서. 전쟁을 고르세요.', allGames: '← 모든 게임', allWars: '← 모든 전쟁', wars: '모든 전쟁',
    more: '더 많은 전쟁이 곧 옵니다', moreP: '전쟁마다 지도와 세력, 장수는 다르고 규칙은 같습니다.', names: '이름 표기', language: 'Language',   // always in English, so that anyone can find it
    choose: '나라를 고르세요', ruler: '군주', nprov: '영토 $1곳', cont: '이어하기', easy: '쉬움', medium: '보통', hard: '어려움',
    end: '턴 종료', victory: '승리', defeat: '패배', again: '다시 하기', num: '$1,000명',
    hintNone: '금색 밑줄이 있는 성은 아군입니다. 성을 눌러 내부를 둘러보세요. 주변을 누르면 선택을 유지한 채 지도가 축소됩니다. 공격하려면 아군 성과 이웃한 적의 성을 순서에 상관없이 누르세요. 같은 성을 다시 누르면 선택이 해제됩니다. 드래그로 이동하고 두 손가락으로 확대하거나 축소하세요.',
    send: '$2 중 <b id="sendN">$1</b> 출전', against: ' · 상대 <b>$1</b>', attack: '공격', march: '진군', cancel: '취소',
    troops: '병력: <b>$1</b>', canMarch: ' ($1 진군 가능)', income: '계절마다 금: <b>$1</b>', capital: ', 성벽을 두른 수도', defence: '방어 ×$1', gen: '(공격 $1, 방어 $2)',
    raise1: '1,000명 모집 (금 $1)', raise5: '5,000명 모집 (금 $1)', hintGo: '길로 이어진 곳을 누르면 진군하거나 공격합니다.',
    hintSpent: '병력이 휴식 중입니다. 지금 출전하려면 병력을 집결하거나 모집하세요.', noGold: ' 병사를 모을 금이 부족합니다.',
    noFood: ' 지금 영토로는 더 큰 군대를 먹일 수 없습니다. 영토를 넓히세요.',
    odds4: '승리가 거의 확실', odds3: '이길 가능성이 높음', odds2: '승패를 알 수 없음', odds1: '위험함', odds0: '거의 가망 없음',
    won: '$1에서 승리! 아군 손실 $2, 적군 손실 $3.', lost: '$1에서 물러났습니다. 아군 손실 $2, 적군 손실 $3.', yourMove: '$1. 당신의 차례입니다.',
    how: '게임 방법', start: '시작',
    h1: '<b>목표:</b> 지도의 대부분(영토 $2곳 중 $1곳)을 차지하거나, 경쟁하는 나라를 모두 무너뜨리세요.',
    h2: '<b>계절마다</b> 영토에서 금이 들어옵니다. 금으로 내 영토 어디에서나 병사를 모을 수 있습니다.',
    h3: '<b>진군:</b> 내 영토를 누른 다음 길로 이어진 곳을 누르세요. 보낼 병력을 정합니다. 1,000명은 남겨 두어야 합니다.',
    h4: '<b>전투:</b> 병력이 많은 쪽이 유리합니다. 지키는 쪽은 언제나 조금 유리하고, 산과 강, 수도에서는 더 유리합니다. 장수(작은 깃발)는 군대를 강하게 하며, 군대의 절반 이상이 움직이면 함께 갑니다.',
    h5: '새 병력과 지원군은 바로 수비하고 다음 계절부터 출전할 수 있습니다. 전투를 마친 부대는 휴식합니다. <b>턴 종료</b>를 누르면 다른 나라들이 움직입니다.',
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
    h8: '<b>일기토</b>에서 찌르기는 속임수를, 속임수는 막기를, 막기는 찌르기를 이깁니다. 상대의 수를 보고 기술을 바꾸세요. 4합 안에 우세를 확정하면 승리합니다.',
    h9: '<b>책략과 목표:</b> 계절마다 책략 카드를 하나 얻고, 나라마다 기한이 있는 목표를 이루면 금을 받습니다. 둘 다 지도 오른쪽 아래에 있습니다.',
    year: '시작 연도', asHistory: '역사대로', loyal: '충성 $1/5', bribe: '매수 (금 $1)', persuade: '회유 (금 $1)', bHi: '받아들일 듯함', bMid: '반반', bLo: '어려움', bNo: '매수 불가',
    bribeYes: '$1{이/가} 당신 편이 되었습니다.', bribeNo: '$1{이/가} 거절했습니다. 금만 날렸습니다.', tributeBtn: '조공으로 복속시키기 (금 $1)', tributeDone: '$1{이/가} 싸우지 않고 당신에게 왔습니다.',
    pactAlly: '당신과 동맹 · $1계절 남음', pactTruce: '당신과 휴전 · $1계절 남음', pactOther: '$1{과/와} 동맹', truceOther: '$1{과/와} 휴전', dealings: '외교',
    buyTruce: '휴전 사기 (금 $1, $2계절)', breakPact: '약속을 깬다', breakWarn: '약속을 깨면 $1계절 동안 아무도 당신과 약속하지 않습니다.', noTrust: '지금은 당신과 약속하려 하지 않습니다.',
    pactBars: '$1{과/와} 약속이 있습니다. 공격하려면 먼저 약속을 깨야 합니다.', heldBy: '$1의 포로', ransomBtn: '몸값 내기 (금 $1)', captivesT: '포로',
    offerT: '$1의 제안', offerP: '$1{이/가} $2에 맞서 $3계절 동안 동맹을 맺자고 합니다. 동맹끼리는 서로 공격할 수 없습니다.', accept: '받아들인다', decline: '거절한다',
    h6: '<b>금의 다른 쓰임:</b> 내 땅 옆의 적장을 매수하고, 지방 호족을 조공으로 복속시키고, 휴전을 사고, 사로잡힌 장수의 몸값을 낼 수 있습니다. 영토나 범례의 나라를 눌러 보세요.',
    h7: '<b>역사:</b> 사건은 실제 연도에 일어나고 인물은 실제로 세상을 떠난 해에 떠납니다. 선택이 당신 몫일 때 첫 번째가 실제 역사입니다.',
    perSeason: '계절마다 +$1', win: '승리!', lose: '후퇴', hSide: '당신', youTag: '나', youAre: '당신은 $1의 $2입니다. 이 색이 당신의 땅과 성입니다.', hDate: '계절', hGold: '금', hArmy: '총병력', brief: '상황', you: '당신', others: '다른 세력', yourGens: '당신의 장수들', who: '세력별 인물',
    holds: '영토 $1곳 · 병력 $2', capAt: '수도: $1', rulerIs: '군주: $1', mine: '내 영토', foe: '경쟁국', lord: '지방 호족', atPlace: '$1', noGens: '남은 장수가 없습니다.',
    foot: '© 2026 TM Hong. 모든 권리 보유. 개인적인 용도로 자유롭게 즐기세요.'
  });
  const t = W.t, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nm = x => esc(W.nm(x)), num = n => Math.round(n*1000).toLocaleString('en-US')+(W.ui==='ko'?'명':'');
  const query=new URLSearchParams(location.search);
  const directBoard=['atlas','play','board'].some(key=>query.has(key))||
    (['reading','names'].some(key=>query.has(key))&&!['tutorial','history','officers','title','story','explore'].some(key=>query.has(key)));
  const openAtlas=new URL(location.href).searchParams.get('atlas');
  let scn = null, game = null, sel = null, target = null, tried = null, sendN = 0, flash = null, m3 = null, busy = false, skip = false, lastGold = null, startId = null, newsFrom = null, newsTitle = '', fight = null, pendCard = -1, want3d = !!(W.Map3D&&window.THREE);
  const savedUI=()=>{const ui=W.uiOf(W.readingPreference?.()?.[0])||store.get('ui')||W.uiByBrowser();return W.words||!/^zh|^ja/.test(ui)?ui:'en';};
  W.ui=savedUI();

  if(W.screenButton&&$('menuBtn'))$('menuBtn').insertAdjacentHTML('afterend',W.screenButton());
  if(boardOnly){
    $('menuBtn').insertAdjacentHTML('afterend',helpKey());
    $('menuBtn').innerHTML=W.nav.menuIcon;
    $('menuBtn').classList.add('menuIcon');
    $('menuBtn').setAttribute('aria-haspopup','dialog');
    $('top').insertAdjacentHTML('beforeend','<button id="mapBack" type="button" class="navKey navBack" data-act="mapBack"></button>');
  }
  function boardTitle(){
    if(!boardOnly)return;
    const brand=W.brandFor(W.lang||W.sharedScript()||'zh',W.readingPreference()?.[0]||W.ui);
    $('version').textContent=W.version;
    $('mapBack').textContent=W.nav.back();
    $('top').querySelector('.helpKey').textContent=guideLabel();
    $('menuBtn').title=W.say('Menu','메뉴');
    $('menuBtn').setAttribute('aria-label',W.say('Menu','메뉴'));
    document.title=brand.full+' · '+W.say('Strategy board','전략 지도');
    for(const link of document.querySelectorAll('a[data-t="allGames"]')){
      link.innerHTML='<span aria-hidden="true">←</span> '+W.titleMark(brand);
    }
  }
  function words() { W.syncScreen?.(); document.documentElement.lang = W.ui; document.documentElement.dataset.names = W.lang || ''; document.querySelectorAll('[data-t]').forEach(e => { if(!boardOnly||e.dataset.t!=='allGames')e.textContent=t(e.dataset.t); }); boardTitle(); }
  function show(id) { ['home', 'setup', 'game'].forEach(s => $(s).classList.toggle('on', s === id)); words(); if (id === 'game') resize(); window.scrollTo(0, 0); }
  function fill(text, s) {                            // scenario text with names filled in; before a game the names are those of the chosen starting year
    if (game) return esc(game.fill(text));
    s = s || scn; const st = W.startOf(s, s === scn ? startId : null), gs = s.generals || [];
    return esc(W.josa(W.tx(text).replace(/\{([frpg]):(\w+)\}/g, (m, k, id) => {
      if (k === 'p') return W.nm(s.provinces.find(p => p.id === id)); if (k === 'g') return W.nm(gs.find(g => g.id === id));
      const f = s.factions.find(x => x.id === id), ru = W.rulerAt(s, st, id); return k === 'r' ? W.nm(ru || f.ruler) : W.nm(f);
    })));
  }
  function seg(act, list, cur) { return '<div class="seg">' + list.map(l => '<button data-act="' + act + '" data-v="' + l[0] + '" aria-pressed="' + (cur === l[0]) + '" class="' + (cur === l[0] ? 'on' : '') + '">' + l[1] + '</button>').join('') + '</div>'; }
  const uiSeg = () => seg('ui', ['en','ko','zh-CN','zh-TW','ja'].map(k=>[k,W.uiName(k)]), W.ui);
  // Keep the UI and proper names independent, even before a campaign exists.
  function boardPickers(){
    return '<div class="boardPickers">'+W.nav.menu()+W.screenButton()+helpKey()+W.nav.language(false)+'</div>';
  }
  const icon = W.icon;
  W.sound = store.get('sound') !== false;
  const soundBtn = () => '<button class="sound" data-act="sound" aria-label="' + t('sound') + '" aria-pressed="' + W.sound + '">' + icon(W.sound ? 'sound' : 'mute') + '</button>';
  const zhWar='three-kingdoms';
  const lang=(en,ko)=>W.say(en,ko);
  let characterCache;
  const characterRole=g=>g.id.startsWith('novel-')?({M:lang('Arts and medicine','의술과 도술'),R:lang('Royal court','황실'),S:lang('Court and counsel','조정과 책략'),G:lang('Warrior','무장')})[g.type]||lang('Story character','이야기 인물'):W.characterRole(g.id);
  W.readProfile=readProfile;
  if (W.tianshui) return W.tianshui(soundBtn);
  function boardScript(id){
    return (id==='three-kingdoms'&&W.sharedScript())||store.get('lang:'+id)||W.usualNames(W.ui);
  }
  function chooseScript(id,script){
    store.set('lang:'+id,script);
    if(id==='three-kingdoms')W.saveReading(W.readingPreference()?.[0]||W.codeOf(W.ui),script);
  }
  if(boardOnly){
    const url=new URL(location.href),style=url.searchParams.get('names');
    const reading=url.searchParams.get('reading');
    const pair=W.legacyReading(reading);
    const requested=['en','ko','ja','tw','cn'].includes(pair?.[0]);
    if(requested||style==='auto'||W.scenarios['three-kingdoms'].langs.some(l=>l.id===style)){
      const script=style==='auto'||W.scenarios['three-kingdoms'].langs.some(l=>l.id===style)?style:reading==='en'?(W.sharedScript()||'zh'):pair[1];
      if(requested&&(W.words||['en','ko'].includes(pair[0]))){W.ui=W.uiOf(pair[0]);store.set('ui',W.ui);}
      W.saveReading(requested?pair[0]:W.readingPreference()?.[0]||W.codeOf(W.ui),script);
      url.searchParams.delete('names');url.searchParams.delete('reading');
      try{history.replaceState(history.state,'',url.href);}catch{}
    }
    function syncMapScript(){
      const far=W.uiOf(W.readingPreference?.()?.[0]);
      if(/^zh|^ja/.test(far)&&!W.words)return W.withWords(far,syncMapScript);
      const ui=savedUI(),script=boardScript(scn?.id||zhWar);
      if(busy||fight||lessonMode||script===W.lang&&ui===W.ui)return;
      W.ui=ui;W.lang=script;
      renderReading();
    }
    window.addEventListener('pageshow',e=>{if(e.persisted)syncMapScript();});
    window.addEventListener('storage',e=>{if(e.key==='tiger:reading:v2')syncMapScript();});
    document.body.classList.add('tabletop');
    const back=document.querySelector('#home footer a');
    if(location.protocol==='file:')back.hidden=true;else back.href='index.html';
    Object.assign(W.STR.en,{toBattle:'Resolve attack',allGames:'← Three Kingdoms',h8:'In Strategy mode, your generals resolve attacks on the board.',howLive:'Check the odds and the number of troops you will leave behind before you commit.'});
    Object.assign(W.STR.ko,{toBattle:'공격 실행',allGames:'← Three Kingdoms',h8:'전략 모드에서는 장수들이 전투를 자동으로 진행합니다.',howLive:'공격 전에 승산과 남겨 둘 병력을 확인하세요.'});
  }
  if(campaign){
    W.STR.ko.allWars='뒤로';W.STR.en.allWars='Back';
    W.STR.ko.wars='메인 메뉴';W.STR.en.wars='Main menu';
    for(const lang of ['ko','en']){
      const strings=W.STR[lang];
      strings.toBattle=strings.mapHit;strings.h8=strings.fieldInfo;
    }
    for(const lang of ['zh-TW','zh-CN','ja'])if(W.STR[lang])for(const k of ['allWars','wars','toBattle','h8','howLive'])delete W.STR[lang][k];
  }
  const canResume = (s, v) => v && v.v === 3 && v.scn === s.id && !v.over;
  const shortSave = (s,sv)=>{
    const g=new W.Game(s,null,sv);
    return (sv.player==='lord'?g.rulerName('lord'):nm(g.F[sv.player]))+' · '+g.date()+(sv.path?.grand?' · '+g.owned(sv.player).length+'/24':'');
  };
  const grandChoice=()=>store.get('pace')!=='classic';
  function campaignOptions(data,year){
    const grand=grandChoice();
    $('pace').innerHTML=seg('pace',[['grand',lang('Grand campaign','천하 통일')],['classic',lang('Classic','기본')]],grand?'grand':'classic')+
      '<small>'+(grand?lang('Hold 24 of 35 cities · Up to two conquests per season · Autosaves','성 24개 확보 · 한 계절에 두 성까지 공략 · 자동 저장'):lang('No limit on conquests, for you or your rivals. Hold 24 cities or defeat every rival kingdom.','성 24개를 차지하거나 모든 경쟁국을 물리치세요.'))+'</small>';
    const lords=W.lordChoices(data,year);
    $('independent').innerHTML='<details><summary>'+lang('Start as a local warlord','지방 군주로 시작')+'</summary><p>'+
      lang('Begin with one city and 18 gold. Capture a second city to earn 10 gold.','성 하나와 금 18로 시작합니다. 두 번째 성을 점령하면 금 10을 얻습니다.')+'</p>'+
      lords.map(({city,person,base})=>gameBtn('start',campaign.face(person)+'<span><b>'+nm(person)+'</b><small>'+nm(base)+'</small></span>','btn lordChoice','data-v="lord" data-city="'+city+'"')).join('')+'</details>';
  }
  const gameBtn=(a,label,cls='btn',extras='')=>'<button type="button" class="'+cls+'" data-act="'+a+'" '+extras+'>'+label+'</button>';
  const riverButton=()=>gameBtn('river',lang('River battle','수전'),'btn riverStart');
  const readButton=()=>gameBtn('readBook',lang('Read the novel','원작 읽기'),'btn readBook');
  const storyButton=()=>W.novelOrder?gameBtn('novel',lang('Story mode','이야기 모드'),'btn storyMode'):'';
  function titleScreen(){
    W.lang=boardScript(zhWar);
    const data=W.scenarios[zhWar],sv=store.get('save:'+zhWar),again=canResume(data,sv);
    const brand=W.brandFor();
    $('home').classList.add('launch');
    $('home').querySelector('.wordmark').innerHTML='<i aria-hidden="true">虎</i><span>'+lang('Main menu','메인 메뉴')+'</span> <small class="build">'+W.version+'</small>';
    const header=$('home').querySelector('header');
    header.querySelectorAll(':scope > [data-pick], :scope > .helpKey, :scope > .screenToggle').forEach(b=>b.remove());
    header.insertAdjacentHTML('afterbegin',W.nav.menu()+W.screenButton()+helpKey()+W.nav.language(false));
    $('hoLang').innerHTML=soundBtn();
    const newGame=lang(again?'New campaign':'Start campaign',again?'새 캠페인':'캠페인 시작');
    const action=again?'<span>'+lang('Continue campaign','캠페인 계속')+'<small>'+shortSave(data,sv)+'</small></span>':newGame;
    $('scnList').innerHTML='<article>'+W.titleInk()+
      '<h1 lang="en">'+brand.main+'<span class="inkReading" lang="'+brand.lang+'">'+brand.sub+'</span></h1>'+
      '<div class="launchActions">'+
      gameBtn(again?'resume':'scn',action+icon('arrow'),'btn playOn','data-v="'+zhWar+'"')+
      (again?gameBtn('scn',newGame,'btn playFresh','data-v="'+zhWar+'"'):'')+
      (W.novelOrder?gameBtn('novel',icon('film')+lang('Story mode','이야기 모드'),'btn storyMode'):'')+
      gameBtn('readBook',icon('book')+lang('Read the novel','원작 읽기'),'btn readBook')+
      '</div><div class="presenter" lang="en">Presented by <b>TM Hong</b> and <b>Minu Hong</b></div></article>';
    show('home');
    document.title=brand.full+' · '+lang('Main menu','메인 메뉴');
  }
  function quickGuide(){
    const data=W.scenarios[zhWar],total=data.provinces.length,goal=Math.ceil(total*(data.rules?.winShare||new W.Game(data,'shu',null,null,'228').rules.winShare));
    const steps=[
      lang('Pick a year and a kingdom, then choose a plan. For an easier start, try ','시작 연도와 나라를 고른 뒤 한 해의 전략을 선택하세요. 처음이라면 ')+
        annotated(data.factions.find(f=>f.id==='wei'))+lang(' in 208.',' 208년을 추천해요.'),
      lang('Tap one of your cities. Pick a connected city to attack a rival or reinforce a friend.','내 성을 누르고 길로 이어진 성을 고르세요. 적의 성은 공격하고 아군에게는 지원군을 보낼 수 있어요.'),
      lang('Use Gather troops to bring in reinforcements from connected cities. Choose how many to send. Resolve the attack on the map or fight on the field for a bonus.','병력 집결로 연결된 성에서 지원군을 모은 뒤 출전할 병력을 정하세요. 지도에서 공격을 처리하거나 직접 야전에서 싸워 보너스를 얻을 수 있어요.'),
      seasonRule(),seasonEnd()
    ];
    const action=lessonMode?'':gameBtn(game?'tutorial':'preview',lang('Start tutorial','튜토리얼 시작'),'btn gold');
    const rules='<ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol>';
    modal('<article class="historyCard quickCard"><header><h2>'+ (lessonMode?lang('Quick rules','기본 규칙'):W.watchTurn())+'</h2>'+gameBtn('close',W.nav.back())+'</header>'+
      '<p class="winRule">'+((game?game.s.path?.grand:grandChoice())?W.grandRule():lang('Win by holding '+goal+' of '+total+' cities or defeating both rival kingdoms.',total+'개 성 가운데 '+goal+'개를 차지하거나 다른 두 나라를 모두 물리치세요.'))+'</p>'+
      (lessonMode?rules:'<p>'+lang('Practice one turn. Choose a target, send troops and protect the city you leave behind. Your saved game stays safe.','한 턴을 연습합니다. 목표를 정하고 병력을 보내면서 본성도 지켜 보세요. 저장한 게임에는 영향이 없습니다.')+'</p>'+action+
      '<h4>'+lang('Quick rules','기본 규칙')+'</h4>'+rules)+
      (game?gameBtn('help',lang('All rules','전체 규칙'),'btn fullRules'):'')+'</article>');
  }
  function resumeCampaign(){
    setup(zhWar);
    const sv=store.get('save:'+scn.id);
    if(!canResume(scn,sv))return;
    withMap(()=>{
      start(sv.player,sv);
      const last=store.get('city');
      if(game.s.prov[last]?.owner===sv.player)locate(last,null,false);
      else if(!sv.turn&&sv.player==='shu'&&sv.start==='228')locate('hanzhong');
      else if(!game.plans().length)locate(sv.fac[sv.player].capital||game.owned(sv.player)[0]);
    });
  }
  // A visitor can watch the demonstration without creating or replacing a save.
  function preview(){
    if(game)return beginLesson();
    rememberSheet();$('modal').classList.remove('on');
    setup(zhWar);
    const demo=new W.Game(scn,'shu',null,()=>.5,'228');
    demo.adopt('passes');withMap(()=>{start('shu',demo.s);beginLesson(true);});
  }
  function home() {
    sheetPath=[];street.hide();
    W.game=game = null; scn = null; if (m3) m3.stop();
    if(boardOnly&&campaign){
      $('game').classList.remove('charted');
      W.openingWind($('motes'));
      return titleScreen();
    }
    $('hoLang').innerHTML = uiSeg() + soundBtn();
    $('motes').innerHTML = Array.from({length: 32}, (_, i) => '<i style="left:' + i*47%100 + '%;animation-delay:-' + i*.89 + 's;animation-duration:' + (7 + i%7) + 's"></i>').join('');
    $('scnList').innerHTML = W.order.map(id => {
      const s = W.scenarios[id], sv = store.get('save:' + id), resume = canResume(s, sv);
      const years = s.starts ? s.starts.map(x => x.year) : [s.startYear];
      const title = nm(s).replace(' ', '<br>');
      return '<article><div class="eyebrow">' + esc(W.tx(s.place)) + ' &nbsp;·&nbsp; AD ' + years[0] + (years.length > 1 ? ' – ' + years[years.length-1] : '') + '</div>' +
        '<h1>' + title + '</h1><p>' + (id === 'three-kingdoms' ? t('line') : fill(s.blurb,s)) + '</p>' +
        (resume ? '<button class="primary" data-act="resume" data-v="' + id + '">' + icon('goals') + '<span>' + t('cont') + '<small>' + shortSave(s, sv) + '</small>' + icon('arrow') + '</button>' : '') +
        '<button class="' + (resume ? 'secondary' : 'primary') + '" data-act="scn" data-v="' + id + '">' + icon('attack') + t(resume ? 'newWar' : 'open') + icon('arrow') + '</button>' +
        (s.practice ? '<button class="secondary" data-act="practice" data-v="' + id + '">' + icon('charge') + t('practice') + icon('arrow') + '</button>' : '') +
        '<button class="guide" data-act="guide" data-v="' + id + '">' + icon('book') + t('how') + '</button></article>';
    }).join('');
    show('home');
  }
  function yearCards(starts){
    const art={'208':'river','219':'guanyu','228':'gorge'};
    return '<div class="yearCards" role="group" aria-label="'+lang('Starting year','시작 연도')+'">'+starts.map(x=>{
      const active=x.id===startId;
      const image=art[x.year]?'<img alt="" src="art/'+art[x.year]+'.webp">':'';
      return '<button type="button" data-act="year" data-v="'+esc(x.id)+'" aria-pressed="'+active+'">'+image+
        '<b>'+x.year+'<small>'+lang(' CE','년')+'</small></b><span>'+esc(W.tx(x.name))+'</span></button>';
    }).join('')+'</div>';
  }
  function setup(id) {
    scn = W.scenarios[id]; game = null; if (m3) m3.stop();
    const lang = boardScript(id);
    W.lang = scn.langs ? (scn.langs.find(x => x.id === lang) || scn.langs[0]).id : null;
    const st = W.startOf(scn, store.get('start:' + id)); startId = st.id;
    if(campaign)campaignOptions(scn,startId);
    $('suTitle').textContent = W.nm(scn);
    // A newcomer gets one clear way in: the largest kingdom at the earliest start. Everything below stays open.
    const easy=campaign&&scn.starts?.find(x=>String(x.year)==='208')&&scn.factions.find(f=>f.id==='wei');
    $('suPrimer').innerHTML=primerButton()+(easy?'<button class="btn gold firstGame" data-act="firstGame">'+
      W.local('Recommended first game · Wei, 208 CE','처음이라면 추천 · 위, 208년')+'</button><p class="hint firstNote">'+
      W.local('The largest kingdom at the earliest start. Or choose your own below.','가장 큰 나라로 가장 이른 시기에 시작합니다. 아래에서 직접 골라도 됩니다.')+'</p>':'');
    $('suBlurb').innerHTML = fill(st.blurb || scn.blurb, scn);
    $('suLang').innerHTML = boardPickers() + soundBtn();
    $('years').innerHTML = scn.starts && scn.starts.length > 1 ?
      yearCards(scn.starts) : '';
    $('suSave').replaceChildren();
    $('suFactions').innerHTML = scn.factions.filter(f => !f.neutral).map(f => {
      const n = scn.provinces.filter(p => W.ownerAt(scn, st, p) === f.id).length, ru = W.rulerAt(scn, st, f.id); if (!n) return '';
      return '<button class="kingdom" style="--c:' + f.color + '" data-act="start" data-v="' + f.id + '">' +
        (campaign?'<span class="leaderInk">'+campaign.face(ru,f)+'</span>':W.portrait(ru && ru.id, W.emblem(f))) + '<i class="banner">' + W.emblem(f) + '</i><div class="copy"><span class="level">' +
        t((st.level && st.level[f.id]) || f.level || 'medium') + '</span><h2>' + W.factionMark(f) + nm(f) + '</h2><strong>' +
        esc(W.nm(ru || f.ruler)) + ' &nbsp;·&nbsp; ' + (n===1&&W.ui==='en'?'1 province':t('nprov', n)) + '</strong><p>' + esc(W.tx((st.about && st.about[f.id]) || f.about || '')) +
        '</p>' + (f.plan ? '<div class="trait">' + t(f.plan) + icon('arrow') + '</div>' : '') + '</div></button>';
    }).join('');
    W.markNames($('suBlurb'));W.markNames($('suFactions'));
    show('setup');
  }
  function renderReading(){
    if(fight)return;
    const panel=$('panel'),top=panel.scrollTop;
    if(game){
      words();
      if(lessonMode)lessonMode.action('redraw');
      else {refresh();panel.scrollTop=top;}
    }else if(scn)setup(scn.id);
    else titleScreen();
    if($('modal').classList.contains('on')){
      if(sheetPath.length)redrawSheet();
      else if(game&&!fight&&$('modal').dataset.lock)flow();
    }
  }
  W.applyPreference=(key,value)=>{
    const id=scn?.id||zhWar;
    if(key==='language'){
      value=W.uiOf(value)||'en';
      if(/^zh|^ja/.test(value)&&!W.words)return W.withWords(value,()=>{W.applyPreference(key,value);W.afterWords?.()});
      const prior=W.readingPreference()?.[1]||store.get('lang:'+id)||W.lang;
      // Names follow the language unless the player picked another style on purpose:
      // English with Pinyin becomes Korean with Hangul, and back again.
      const usual=W.usualNames,next=prior===usual(W.ui)?usual(value):prior;
      if(next!==prior)store.set('lang:'+id,next);
      W.ui=value;store.set('ui',W.ui);W.saveReading(W.codeOf(W.ui),next);
    }else chooseScript(id,value);
    W.lang=boardScript(id);renderReading();
  };
  function rulerPortrait(me) {
    const g = (scn.generals || [])[game.s.fac[me].ruler];
    return (campaign&&campaign.face(g))||W.portrait(g && g.id, W.emblem(game.F[me]));
  }
  const glyphs = { fleet:'舟', passes:'山', cavalry:'騎', scouts:'探', walls:'城', treasury:'金' };
  const seasonRule=()=>lang('One turn lasts one season (3 months). Give as many orders as your troops and gold allow. Troops that fight rest. Recruits and reinforcements defend at once and can march next season.',
    '한 턴은 한 계절(3개월)입니다. 병력과 금이 허락하는 한 여러 번 명령할 수 있어요. 전투한 병력은 쉬고, 신병과 지원군은 바로 수비하지만 출전은 다음 계절부터 할 수 있어요.');
  const seasonEnd=()=>lang('End turn lets rivals move. Next season you collect gold and your troops are ready again.',
    '턴을 끝내면 다른 나라가 움직입니다. 다음 계절에 금을 받고 병력은 다시 출전할 수 있어요.');
  function openingCouncil(){
    const plans=game.plans().filter(id=>!boardOnly||id!=='scouts');
    // Preview each plan on a copy. Only the gold Start button adopts it.
    const preview=id=>{
      const copy=new W.Game(scn,game.s.player,JSON.parse(JSON.stringify(game.s)),()=>.5);
      copy.adopt(id);return W.campaignFocus(copy);
    };
    const focus=preview(plans[0]);
    $('modal').dataset.lock='1';
    modal('<div class="firstCouncil"><h2 class="srOpening">'+lang('Campaign overview','캠페인 현황')+'</h2>'+
      W.campaignOverview(game,focus,true,fill)+
      '<div class="openingPlans"><h4>'+lang('Your plan this year','올해의 전략')+'</h4><div class="planRow">'+
      plans.map(id=>'<button type="button" class="navKey" data-plan="'+id+'" aria-pressed="'+(id===plans[0])+'">'+t(id)+'</button>').join('')+
      '</div><p aria-live="polite" class="planNote">'+t(plans[0]+'D')+'</p></div>'+
      gameBtn('adopt',lang('Start at ','시작 · ')+nm(game.P[focus.home]),'btn gold startHere','data-v="'+plans[0]+'" data-city="'+focus.home+'"')+
      '<p class="seasonRule">'+lang('One turn is 3 months. Give several orders, then tap End turn to let rivals move.','한 턴은 3개월입니다. 여러 번 명령한 뒤 턴 종료를 누르면 다른 나라가 움직입니다.')+'</p></div>');
    const box=$('box'),start=box.querySelector('.startHere');
    W.paintOverview(box.querySelector('.openingMap canvas'),game,focus);
    for(const option of box.querySelectorAll('[data-plan]'))option.onclick=e=>{
      e.stopPropagation();
      const id=option.dataset.plan;
      for(const b of box.querySelectorAll('[data-plan]'))b.setAttribute('aria-pressed',String(b===option));
      start.dataset.v=id;
      box.querySelector('.planNote').textContent=t(id+'D');
      const tip=box.querySelector('.openingTip');
      tip.replaceChildren(tip.querySelector('b'),' '+preview(id).advice);
    };
  }
  function explainEnd(){
    const s=game.s,ready=game.owned(s.player).filter(id=>game.maxSend(id)>0).length;
    modal('<div class="turnBrief"><h2>'+lang('End this season?','이번 계절을 끝낼까요?')+'</h2>'+
      '<div class="seasonDates">'+game.date()+' → '+game.date(s.turn+1)+'</div><p>'+seasonRule()+'</p><p>'+seasonEnd()+'</p><p>'+
      (ready?lang('You can still send troops from '+ready+(ready===1?' city.':' cities.'),'아직 '+ready+'개 성에서 병력을 보낼 수 있어요.'):
        lang('No more troops are ready to march.','지금 출전 가능한 병력이 없습니다.'))+'</p>'+
      gameBtn('advanceSeason',lang('End turn','턴 종료'),'btn gold')+gameBtn('keepPlaying',lang('Keep giving orders','계속 명령하기'))+gameBtn('close',W.nav.back())+'</div>');
  }
  function council() {
    if(campaign&&!game.s.turn)return openingCouncil();
    const me = game.s.player, intro = (game.start.intro && game.start.intro[me]) || game.F[me].intro;
    const goal = game.s.goals.find(x => !x.done && !x.lost);
    $('modal').dataset.lock = '1';
    modal('<div class="council">' + rulerPortrait(me) + '<div><div class="eyebrow">' + game.date() + ' · ' + nm(game.F[me]) +
      '</div><h2>' + t('council') + '</h2></div></div>' +
      (game.s.turn === 0 && intro ? '<p>' + fill(intro) + '</p>' : '') +
      (goal ? '<div class="mission">' + icon('goals') + fill(game.goalDef(goal.id).text) + '</div>' : '') +
      '<h4>' + t('choosePlan') + '</h4>' + game.plans().filter(id=>!boardOnly||id!=='scouts').map(id =>
        '<button class="edict" data-act="adopt" data-v="' + id + '"><i>' + glyphs[id] + '</i><span><b>' +
          t(id) + '</b><small>' + t(id+'D') + '</small></span>' + icon('arrow') + '</button>').join(''));
  }
  function confirmCampaign(id, sv,city) {
    modal('<h2>' + t('replacing') + '</h2><p>' +
      t('replace', nm(new W.Game(scn,null,sv).F[sv.player]), new W.Game(scn, null, sv).date()) +
      '</p><div class="row"><button class="btn plain" data-act="close">' + t('cancel') +
      '</button><button class="btn red" data-act="replace" data-city="'+(city||'')+'" data-v="' + id + '">' + t('newWar') + '</button></div>');
  }
  // The map is built once: quietly behind the menus, and under the loading
  // screen for whatever is still missing when a campaign begins.
  let forge=null,flatOnly=false,opening=false;
  function forgeMap(){
    if(!want3d||flatOnly||m3||forge)return;
    const c=$('map3'),fresh=c.cloneNode(false);c.parentNode.replaceChild(fresh,c);
    const map=new W.Map3D(fresh,$('labels'),scn||W.scenarios[zhWar],true);
    if(!map.ok){flatOnly=true;return;}
    forge={map,job:W.stage(map.steps())};
  }
  const twoFrames=()=>new Promise(done=>document.hidden?setTimeout(done,60):requestAnimationFrame(()=>requestAnimationFrame(done)));
  async function withMap(run){
    if(opening)return;
    forgeMap();
    if(!forge)return run();
    opening=true;W.loading.show();W.loading.from(0);
    try{
      const {map,job}=forge;await twoFrames();
      await job.rush((p,say)=>W.loading.set(p*.72,say));
      m3=map;forge=null;m3.hold=true;
      run();await twoFrames();
      if(game){const last=W.stage(m3.settle(game));await last.rush((p,say)=>W.loading.set(.72+.25*p,say));}
    }catch(e){
      // Better a flat map than none.
      console.error(e);if(forge){forge.map.dispose?.();forge=null;flatOnly=true;m3=null;run();}
    }
    // The first whole picture is drawn before the bar is full, not after.
    if(m3){m3.hold=false;if(game){refresh();await twoFrames();m3.draw();}}
    await twoFrames();W.loading.set(1);await twoFrames();W.loading.hide();opening=false;
  }
  W.warmMap=()=>{if(!game)forgeMap();};
  // A link that flies straight from the whole map to one built city, to try the
  // camera: index.html?try=luoyang. Nothing from it is saved.
  let trial=false;
  async function tryCity(id){
    setup('three-kingdoms');startId='219';
    W.loading.show();W.loading.from(0);
    if(!W.artReady)await new Promise(done=>W.whenArt(done));
    await withMap(()=>{start('wei',null);trial=true;game.adopt(game.plans()[0]);$('modal').classList.remove('on');$('modal').dataset.lock='';refresh();});
    if(!is3d()||!m3.cities?.site(id))return locate(id,null);
    locate(id,null,false);fit(true);m3.draw();
    setTimeout(()=>{if(game&&trial)inspectCity(id);},900);
  }
  function start(player, save,city) {
    region=null;trial=false;cancelFlat();
    $('modal').classList.remove('on'); $('modal').dataset.lock = '';
    newsTitle = ''; pendCard = -1; skip = false; flash = null;
    $('game').classList.remove('charted');W.guideFeature=null;
    if(campaign&&!save){
      const pick=player==='lord'?W.lordChoices(scn,startId).find(q=>q.city===city):null;
      if(player==='lord'&&!pick)return;
      scn=W.withPath(scn,{grand:grandChoice(),year:startId,city:pick?.city,hero:pick?.hero});
    }
    game = new W.Game(scn, player, save, null, startId);scn=game.scn; sel = target = null; busy = false; lastGold = null; newsFrom = game.s.log.at(-1);
    if(campaign&&!save)game.muster();
    if(campaign)game.beguile();
    if (m3 && !m3.adopt(scn)) { m3.dispose(); m3 = null; }
    if (want3d && !flatOnly && !m3) { const c = $('map3'), fresh = c.cloneNode(false); c.parentNode.replaceChild(fresh, c); m3 = new W.Map3D(fresh, $('labels'), scn); if (!m3.ok) m3 = null; } W.view = is3d()?m3:null;
    if (m3) { m3.ownOv = null; m3.key = ''; m3.armyKey = ''; } W.game = game;
    show('game'); fit(true); refresh();
    if (!save && !game.plans().length) visit(()=>brief(true)); else flow();
  }
  function save() { if (game&&!lessonMode&&!trial) store.set('save:' + scn.id, game.s); }
  const is3d = () => !!(want3d && m3);

  /* ---------- the map ---------- */
  const cv = $('map'), ctx = cv.getContext('2d');
  let view = { x: 0, y: 0, k: 1 }, minK = 0.3, dpr = 1, cw = 0, ch = 0;
  const world={west:-755,east:1455,north:-225,south:1065};
  const fitScale=()=>Math.min(cw/(world.east-world.west),Math.max(60,ch-84)/(world.south-world.north));
  const street=W.cityStreet($('wrap'));
  function resize(paint=true) {
    const r = $('wrap').getBoundingClientRect(); if (!r.width || !r.height) return;
    const turned=street.built&&m3?.cities?.low>.9&&(r.width>r.height)!==(cw>ch)&&Math.abs(r.width-cw)>40;
    const follow=(street.visible&&!street.built||turned)&&sel&&!target&&game&&(r.width!==cw||r.height!==ch);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5); cw = r.width; ch = r.height;
    $('map').style.display = is3d() ? 'none' : 'block'; $('map3').style.display = $('labels').style.display = is3d() ? 'block' : 'none';
    if (is3d()) { m3.resize(cw, ch); if(follow)inspectCity(sel,null,true); return; }
    const w=Math.round(cw*dpr),h=Math.round(ch*dpr);
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
    if (scn) {
      const fitBefore=Math.abs(view.k-minK)<.001;
      minK=fitScale();
      view.k=fitBefore?minK:Math.max(minK,view.k);
      clamp();
    }
    if(follow)inspectCity(sel,null,true);else if(paint)draw();
  }
  function fit(first) {
    region=null;
    if (!scn || !cw) return;
    if (is3d()) { const c = game && game.P[game.s.fac[game.s.player].capital]; if (first && c && m3.maxD > 1500) m3.focus(c.x, c.y + 60, 1150); else m3.fitAll(first); return; }
    minK = fitScale();
    if(!first)return flatGlide(scn.map.w/2,scn.map.h/2+5,Math.min(cw/(1.056*scn.map.w),ch/(1.15*scn.map.h)));
    cancelFlat();
    const whole=Math.min(cw/(1.056*scn.map.w),ch/(1.15*scn.map.h));
    view.k = Math.max(minK,whole);
    const c = game && game.P[game.s.fac[game.s.player].capital] || { x: scn.map.w / 2, y: scn.map.h / 2 };
    const local=whole<.52;
    if(local)view.k=Math.max(view.k,.73);
    view.x=cw/2-(local?c.x:scn.map.w/2)*view.k;
    view.y=ch/2-(local?c.y:scn.map.h/2+5)*view.k;
    clamp();
  }
  let flatFrame=0,flatTrip=null,region=null;
  function cancelFlat(){
    cancelAnimationFrame(flatFrame);flatFrame=0;flatTrip=null;
  }
  function flatGlide(x,y,k,quick=false,direct=false){
    cancelFlat();
    const trip=flatTrip=W.boardFlight((cw/2-view.x)/view.k,(ch/2-view.y)/view.k,1/view.k,x,y,1/k,quick,ch*1.54);
    let last=performance.now();
    function frame(now){
      const current=trip.step(Math.max(0,Math.min(.12,(now-last)/1000)));last=now;
      view.k=1/current.d;view.x=cw/2-current.x*view.k;view.y=ch/2-current.z*view.k;
      clamp();draw();
      if(!current.done)flatFrame=requestAnimationFrame(frame);else cancelFlat();
    }
    if(direct||matchMedia('(prefers-reduced-motion: reduce)').matches){
      view.k=k;view.x=cw/2-x*k;view.y=ch/2-y*k;clamp();cancelFlat();draw();
    }else flatFrame=requestAnimationFrame(frame);
  }
  function clamp() {
    view.k = Math.max(minK, Math.min(27, view.k));
    const k=view.k;
    const place=(start,stop,size,pos,pad)=>size-2*pad>=(stop-start)*k?
      size/2-(stop+start)*k/2:Math.min(pad-start*k,Math.max(size-pad-stop*k,pos));
    // Leave a little room to center the western ridge when zoomed in.
    const west=world.west-280*Math.min(1,Math.max(0,k/fitScale()-1.7));
    view.x=place(west,world.east,cw,view.x,0);
    view.y=place(world.north,world.south,ch,view.y,42);
  }
  function reachOf() { const s = game.s; return sel && s.prov[sel].owner === s.player && game.maxSend(sel) > 0 && !s.over ? game.adj[sel].filter(x => game.owns(s.player,x)||(!game.secured()&&!game.pact(s.player, s.prov[x].owner))) : []; }
  for(const sheet of W.citySheets||[])sheet.addEventListener('load',()=>{if(game&&!is3d())draw();},{once:true});
  for(const art of [W.landmarks,W.biomes])art?.addEventListener('load',()=>{if(game&&!is3d())draw();},{once:true});
  function draw() {
    if (!game || !cw) return;
    const valid = pendCard < 0 ? null : game.ids.filter(id => game.cardFits(game.s.hand[pendCard],id));
    const road=lessonMode?.guide;
    if (is3d()) { m3.setState(game, sel, road?[]:valid || reachOf(), road?.[1]||target); return; }
    updateZoomKey();
    if(street.opaque&&!flash)return;
    W.drawAtlas(ctx, game, view, cw, ch, dpr, sel, road?.[1]||target, road?[]:reachOf(), valid);
    if(flash){
      cancelAnimationFrame(flash.frame);
      const a=game.P[flash.from],b=game.P[flash.to],t=Math.min(1,(performance.now()-flash.t0)/1400);
      // The clean atlas has already been drawn. Leave it as the final frame.
      if(t>=1){flash=null;return;}
      const retreat=flash.kind==='lose'&&t>.63;
      const progress=retreat?(1-t)/.37:Math.min(1,t/.63);
      const x=a.x+(b.x-a.x)*progress,y=a.y+(b.y-a.y)*progress;
      const facing=(b.x>=a.x?1:-1)*(retreat?-1:1);
      ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*6);W.road(ctx,a,b,true);
      ctx.translate(x,y);ctx.scale(facing/view.k,1/view.k);
      ctx.lineCap='round';ctx.lineJoin='round';
      // A standard bearer and two files of infantry, in screen units.
      const ink='#1c1916';
      const stroke=(x,y,u,v,width,col=ink)=>{
        ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
      };
      for(let j=0;j<6;j++){
        const step=Math.sin(t*40+j*1.3)*(progress===1?0:1);
        ctx.save();ctx.translate((j%3-1)*10+(j>=3?-3:0),j>=3?5:-2);
        ctx.fillStyle='#1c191659';ctx.beginPath();ctx.ellipse(0,1,5,1.8,0,0,Math.PI*2);ctx.fill();
        for(const side of [-1,1])stroke(side,-5,side*(1.3+step*1.55),0,2);
        ctx.translate(0,-Math.abs(step));
        stroke(3,0,4,-19,1.3);
        if(j===5){
          ctx.beginPath();ctx.moveTo(4,-23);ctx.quadraticCurveTo(-5,-22+step,-13,-24);
          ctx.lineTo(-9,-19);ctx.lineTo(-13,-15);ctx.quadraticCurveTo(-4,-13+step,4,-15);
          ctx.closePath();ctx.fillStyle=flash.color;ctx.fill();ctx.stroke();stroke(4,-14,4,-25,1.5);
          stroke(-6,-20,1,-19,1,'#fff0cd');
        }
        stroke(0,-10,0,-5,6);stroke(0,-9,0,-6,4,flash.color);stroke(1,-9,3,-8,2);
        ctx.fillStyle='#f3e8d0';ctx.beginPath();ctx.arc(0,-12,2.7,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.fillStyle=ink;ctx.beginPath();ctx.arc(0,-13,3,Math.PI,2*Math.PI);ctx.fill();
        stroke(-3,-13,3,-13,1.7);ctx.restore();
      }
      ctx.restore();flash.frame=requestAnimationFrame(draw);
    }
  }
  function showMarch(ev) { if (ev && is3d()) { m3.flash(ev, ev.kind === 'move' ? '#ffffff' : game.F[ev.att].color); return; } if (ev&&!matchMedia('(prefers-reduced-motion: reduce)').matches) { flash = { from: ev.from, to: ev.to, kind:ev.kind, t0: performance.now(), color: ev.kind === 'move' ? '#ffffff' : game.F[ev.att].color }; draw(); } }

  /* ---------- touch: drag to move the map, pinch to zoom, tap to choose ---------- */
  // Whatever you do in the street goes through the same orders as the map.
  const press=a=>{const b=document.createElement('button');b.hidden=true;b.dataset.act=a;$('panel').append(b);b.click();b.remove();};
  const meet=W.encounters?.($('wrap'),{save,act:a=>{if(a==='leaveWalk'){m3.leaveWalk();$('mapView').querySelector('[data-act=town]')?.click();}else press(a);},leave:()=>{if(game)refresh();}});
  W.meeting=meet;
  const thumbs=W.thumbs?.($('wrap'),()=>m3,(x,y)=>{if(!meet?.tap(x,y))tap(x,y);});
  const cv0 = $('wrap'), pts = new Map(), SLOP = 14; let moved = 0, pinch = 0, midX=0, midY=0, sx0 = 0, sy0 = 0;   // SLOP: how far a finger may wobble and still count as a tap
  cv0.addEventListener('pointerdown', e => { if (e.target.tagName !== 'CANVAS') return; cv0.setPointerCapture(e.pointerId); if(thumbs?.on){pts.clear();pinch=0;moved=99;return thumbs.down(e);} pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { moved = 0; sx0 = e.clientX; sy0 = e.clientY; }
    pinch=0;
    if(pts.size===2){
      const [a,b]=pts.values();moved=99;
      pinch=Math.hypot(a.x-b.x,a.y-b.y);midX=(a.x+b.x)/2;midY=(a.y+b.y)/2;
    } });
  cv0.addEventListener('pointermove', e => {
    if(thumbs?.on)return thumbs.move(e);
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) { const was = moved; moved = Math.max(moved, Math.hypot(e.clientX - sx0, e.clientY - sy0)); if (moved > SLOP) { const jx = was <= SLOP ? e.clientX - sx0 : dx, jy = was <= SLOP ? e.clientY - sy0 : dy; if (is3d()) {
        const rect=cv0.getBoundingClientRect();m3.pan(jx,jy,e.clientX-rect.left,e.clientY-rect.top);
      } else { cancelFlat();view.x += jx; view.y += jy; clamp(); draw(); } } }
    else if (pts.size === 2) {
      const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), r = cv0.getBoundingClientRect();
      const mx=(a[0].x+a[1].x)/2,my=(a[0].y+a[1].y)/2;
      if(pinch>3&&d>3)zoom(d/pinch,mx-r.left,my-r.top,true,mx-midX,my-midY);
      midX=mx;midY=my;
      pinch = d; moved = 99;
    }
  });
  function up(e) { if(thumbs?.on)return thumbs.up(e); const had = pts.has(e.pointerId); pts.delete(e.pointerId); pinch = 0; if (had && e.type === 'pointerup' && moved <= SLOP && !pts.size) { const r = cv0.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); } }
  cv0.addEventListener('pointerup', up); cv0.addEventListener('pointercancel', up);
  cv0.addEventListener('wheel',e=>{
    e.preventDefault();const r=cv0.getBoundingClientRect();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?ch:1);
    zoom(Math.exp(Math.max(-.32,Math.min(.32,-delta*.0026))),e.clientX-r.left,e.clientY-r.top);
  },{passive:false});
  // Keep pressing in at the foot of the wall and you are standing among your men.
  let nearer=0;
  function pressIn(f){
    const deep=is3d()?m3.d<=m3.minD*(street.built?1.12:1.03):view.k>=26.4;
    if(f<=1||street.built||!deep||!street.visible||target||busy||!W.canMuster(game,sel)){nearer=0;return false;}
    nearer+=Math.log(f);if(nearer<.55)return false;
    nearer=0;pts.clear();pinch=0;openWalk(sel);return true;
  }
  // Some phones ask every page to hold still, often to save power. Ask once.
  function askToFly(id){
    visit(()=>modal('<div class="flyAsk"><h2>'+lang('Fly down to the city?','성으로 날아 내려갈까요?')+'</h2><p>'+
      lang('Your phone is set to remove animations, so the camera jumps straight to the gate. You can turn the flight on for this game.','휴대전화에서 애니메이션을 끄도록 설정되어 있어 화면이 성문으로 바로 넘어갑니다. 이 게임에서만 비행 장면을 켤 수 있습니다.')+'</p>'+
      '<button class="btn red" data-act="fly" data-v="1" data-city="'+id+'">'+lang('Fly down','날아 내려가기')+'</button><button class="btn" data-act="fly" data-v="0" data-city="'+id+'">'+lang('Jump to the gate','바로 가기')+'</button></div>'));
  }
  function setFly(on){store.set('fly',on);if(m3)m3.reduce=W.calm();}
  function openWalk(id){
    if(busy||!W.canMuster?.(game,id))return;
    if(m3)m3.stop();document.body.classList.add('episode','onField');
    fight=W.openMuster(game,id,()=>{fight=null;document.body.classList.remove('episode','onField');$('modal').classList.remove('on');$('modal').dataset.lock='';if(is3d())m3.start?.();refresh();},theatre,soundBtn);
    if(!fight){document.body.classList.remove('episode','onField');refresh();}
  }
  function zoom(f,cx,cy,direct=false,dx=0,dy=0){
    if(!(f>0&&Number.isFinite(f)))return;
    if(pressIn(f))return;
    if(f>1)diving=true;
    if(is3d()){m3.zoom(f,cx,cy,direct,dx,dy);return;}
    const base=!direct&&flatTrip?.quick?flatTrip:null;
    const old=base?1/base.d:view.k,k=Math.max(minK,Math.min(27,old*f));
    const x=base?.x??(cw/2-view.x)/old,y=base?.z??(ch/2-view.y)/old;
    flatGlide(x+(cx-cw/2)*(1/old-1/k)-dx/old,y+(cy-ch/2)*(1/old-1/k)-dy/old,k,true,direct);
  }
  function cityScale(id){
    const p=game.P[id];return W.cityScale(p,game.s.fac[game.s.prov[id].owner].capital===id);
  }
  function nearCity(id){
    if(!id)return false;
    const p=game.P[id],k=cityScale(id);
    if(is3d()&&m3.cities?.site(id))return m3.cities.near(m3.tx,m3.tz)>.5&&m3.cities.who.id===id&&m3.high()<110;
    if(is3d())return m3.pixels()*k>4.05&&Math.abs(m3.tx-p.x)<20*k&&Math.abs(m3.tz-p.y)<17*k;
    return view.k*k>4.05&&Math.abs(view.x+p.x*view.k-cw/2)<20*view.k*k&&Math.abs(view.y+p.y*view.k-ch/2)<17*view.k*k;
  }
  // Remember the actual camera before entering a city. Region reverses
  // that trip, including an off-centre pan or a visit from the full map.
  function regionFrame(){
    const frame=is3d()?[m3.tx,m3.tz,m3.d]:[(cw/2-view.x)/view.k,(ch/2-view.y)/view.k,view.k];
    return {game,frame,w:cw,h:ch,wide:$('game').classList.contains('charted')};
  }
  function leaveCity(){
    const last=region;
    region=null;
    if(!last||last.game!==game||last.id!==sel||target)return focusRoute();
    if(last.wide)survey(true);
    if(is3d()&&m3.close>.5&&m3.cities.low>.02&&!last.wide){
      // The panel returns first, so the climb itself is one unbroken move.
      const [x,z,d]=last.frame,time=Math.min(3,.9+.5*Math.abs(Math.log(d/m3.d)));
      m3.face=m3.over=0;m3.fly(x,z,d,time);openSky(false);m3.fly(x,z,d,time);return;
    }
    if(Math.abs(last.w-cw)>2||Math.abs(last.h-ch)>2)return last.wide?chartView():focusRoute();
    if(is3d())m3.glide(...last.frame);
    else flatGlide(...last.frame);
  }
  function inspectCity(id,origin=regionFrame(),instant=false){
    const p=game.P[id],k=cityScale(id);
    if(origin){
      const k0=is3d()?m3.pixels(origin.frame[2]):origin.frame[2];
      region=(is3d()&&m3.cities?.site(id)?m3.high(origin.frame[2])>110:k0*k<4)?{...origin,id}:null;
    }
    if(is3d()&&m3.cities?.site(id)&&m3.reduce&&store.get('fly')==null)return askToFly(id);
    if(is3d()&&m3.cities?.site(id)){openSky(true);if(m3.swoop(id,instant))return;}
    const px=W.cityZoom(cw,ch)/k;
    if(is3d())m3[instant?'focus':'glide'](p.x,p.y,m3.h/(2*Math.tan(m3.cam.fov*Math.PI/360)*px));
    else flatGlide(p.x,p.y,px,false,instant);
  }
  // A preview travels with the road during pan, pinch, and the camera trip.
  // Only a confirmed order moves a garrison.
  const column=document.createElement('div');
  column.className='marchColumn';column.hidden=true;column.setAttribute('aria-hidden','true');
  $('wrap').insertBefore(column,$('mapBar'));
  function marchPreview(){
    if(!campaign||!game||busy||!target||!sel||!$('slider')||lessonMode||game.s.over||flash){
      column.hidden=true;return;
    }
    const xy=id=>is3d()?m3.cityScreen(id):[view.x+game.P[id].x*view.k,view.y+game.P[id].y*view.k];
    const [a,b]=xy(sel),[x,y]=xy(target);
    const dx=x-a,dy=y-b,d=Math.hypot(dx,dy);
    if(d<74||d>Math.max(cw,ch)*1.1){column.hidden=true;return;}
    const n=Math.min(5,Math.ceil(sendN/2),Math.floor((d-45)/10));
    const key=sel+'-'+target+'-'+n+'-'+game.s.player;
    if(column.dataset.key!==key){
      column.dataset.key=key;
      column.innerHTML='<div class="marchParty">'+Array.from({length:n},(_,i)=>
        '<i style="--lag:-'+(i*.16)+'s"></i>').join('')+'<b></b></div>';
      column.style.setProperty('--dye',W.sealInk(game.F[game.s.player]));
    }
    const mirror=dx<0?-1:1;
    column.hidden=false;
    column.style.transform='translate('+((a+x)/2)+'px,'+((b+y)/2)+'px) scaleX('+mirror+')';
    column.style.setProperty('--dx',Math.abs(dx)*.10+'px');
    column.style.setProperty('--dy',dy*.10+'px');
  }
  function marchButtons(){
    if(lessonMode||!campaign)return '';
    const options=game.marchChoices(sel,target);
    const labels={stay:lang('Keep officers','장수 잔류'),lead:lang('Bring officers','장수 출전'),
      half:lang('Half','절반'),all:lang('All ready','전원 출전')};
    return options.length?'<div class="marchAmounts">'+options.map(({kind,amount})=>
      gameBtn('allocation',labels[kind]+'<b>'+num(amount)+'</b>','amountKey','data-v="'+Math.ceil(amount)+'"')
    ).join('')+'</div>':'';
  }
  // Coming down on a built city opens the whole screen to it. The panel waits
  // above the clouds and returns on the way up.
  let diving=false;                          // zooming in by hand chooses the city below
  function openSky(on){
    const g=$('game');if(!on)m3?.leaveWalk?.();if(g.classList.contains('hawk')===on)return;
    const p=$('panel');if(on){g.style.setProperty('--panelH',p.offsetHeight+'px');g.style.setProperty('--panelW',p.offsetWidth+'px');}
    g.classList.toggle('hawk',on);if(m3)m3.still=true;resize();if(m3)m3.still=false;
  }
  function updateZoomKey(){
    marchPreview();
    const low=is3d()&&m3.cities?m3.cities.low:0,here=low>.3&&m3.cities.who?.id,idle=game&&!target&&!busy&&!lessonMode&&pendCard<0&&!game.s.over&&!$('game').classList.contains('charted');
    if(here&&idle&&diving&&sel!==here){diving=false;sel=here;refresh();return;}
    if(!here)diving=diving&&low<.04;
    if(street.built&&street.plan&&!m3.over)street.toggle();
    const trip=is3d()&&m3.goal;
    openSky(idle&&!!sel&&(street.built&&street.plan||(trip&&!trip.quick?!!trip.city:!!here&&(low>.5||$('game').classList.contains('hawk')))));
    const key=$('mapView').querySelector('[data-act=town]');
    if(!key||!game||!sel||target||busy||lessonMode||pendCard>=0||game.s.over||$('game').classList.contains('charted')){
      street.setView(game,null);return;
    }
    const p=game.P[sel],k=(is3d()?m3.pixels():view.k)*cityScale(sel);
    const x=is3d()?cw/2+(p.x-m3.tx)*m3.pixels():view.x+p.x*view.k;
    const y=is3d()?ch/2+(p.y-m3.tz)*m3.pixels():view.y+p.y*view.k;
    street.setView(game,sel,cw,ch,k,x,y);
    const toggle=$('mapView').querySelector('[data-act=planView]'),feet=$('mapView').querySelector('[data-act=stroll]'),walking=!!(is3d()&&m3.me&&m3.walkTo);
    // On foot the map's own buttons step aside for the two thumbs.
    const afoot=!!(is3d()&&m3.me);
    if($('game').classList.contains('onFoot')!==afoot){$('game').classList.toggle('onFoot',afoot);m3.still=true;resize();m3.still=false;}
    thumbs?.show(walking&&!meet?.talking);meet?.show(walking);if(walking)meet?.frame(m3,game,m3.me.s,cw,ch);
    if(feet){const no=!walking&&!(is3d()&&street.built&&!street.plan&&m3.enterWalk&&low>.9&&!m3.goal&&m3.high()<60),name=walking?lang('Leave','나가기'):lang('Walk','걷기');if(questing&&(questing!==sel||m3.me))questing=null;if(questing&&!no){questing=null;m3.over=0;m3.enterWalk();return;}if(feet.hidden!==no)feet.hidden=no;if(feet.textContent!==name)feet.textContent=name;feet.classList.toggle('go',!walking);if(!walking&&!no){const r=$('wrap').getBoundingClientRect(),to=Math.round(innerWidth-r.right+10)+'px';if(feet.style.right!==to)feet.style.right=to;}else if(walking&&feet.style.right)feet.style.right='';}
    toggle.hidden=!street.visible&&!street.plan;
    const name=street.plan?lang('Street','거리'):lang('Plan','배치도');
    if(toggle.textContent!==name)toggle.textContent=name;
    const close=street.visible||nearCity(sel),label=close?lang('Region','주변'):lang('City view','성 보기');
    if(key.textContent!==label)key.textContent=label;
    if(key.getAttribute('aria-pressed')!==String(close))key.setAttribute('aria-pressed',String(close));
  }
  W.updateZoomKey=updateZoomKey;
  function tap(sx, sy) {
    if (!game) return;
    if (busy) { skip = true; if (m3) m3.finish(); return; }
    const geo=W.geoHits?.find(b=>sx>=b.x&&sx<=b.x+b.w&&sy>=b.y&&sy<=b.y+b.h);
    let hit = null;
    const plate=!is3d()&&W.atlasRects?.find(r=>sx>=r.x&&sx<=r.x+r.w&&sy>=r.y&&sy<=r.y+r.h);
    if (is3d()) hit = m3.pick(sx, sy,!!geo);
    else if(plate)hit=plate.id;
    else { const mx = (sx - view.x) / view.k, my = (sy - view.y) / view.k, lim = (geo?12:23)/view.k; let best = lim * lim;
      scn.provinces.forEach(p => { const q = (p.x - mx) * (p.x - mx) + (p.y - my) * (p.y - my); if (q < best) { best = q; hit = p.id; } }); }
    const s = game.s;
    if (pendCard >= 0) {
      const c = s.hand[pendCard];
      if (!hit || !game.playCard(pendCard,hit)) return toast(t('cardBad'));
      pendCard = -1; sel = hit; target = null; save(); refresh(); toast(t('cardUsed',t('c_'+c))); return;
    }
    if(street.visible){
      if(street.tap(sx,sy))return;
      leaveCity();
      sel=null;target=null;refresh();return;
    }
    if(!hit&&geo&&!W.hideMapLabels)return featureNote(geo.feature);
    if((game.s.debrief||$('game').classList.contains('charted'))&&!hit)return;
    const wasWide=$('game').classList.contains('charted'),origin=regionFrame();
    if(hit)survey(false);
    if (hit){clearReport();W.play('select');}
    if(hit&&campaign&&(hit===sel||hit===target)){
      if(hit===sel){
        if(nearCity(sel)||m3?.goal?.d<250||flatTrip?.d<.26)leaveCity();
        sel=null;
      }
      target=null;sendN=sel?game.maxSend(sel):0;
      if(wasWide){if(sel)focusRoute();else fit(false);}
      refresh();return;
    }
    // One of your cities and one of theirs is an attack, whichever you tap first. When it cannot be made, the panel says why.
    const mine=id=>!!id&&game.owns(s.player,id),was=sel;tried=null;
    if(hit&&was&&hit!==was&&!s.over&&mine(was)!==mine(hit)){
      const from=mine(was)?was:hit,to=from===was?hit:was;
      if(!barred(from,to)){sel=from;target=to;sendN=game.maxSend(from,to);focusRoute();refresh();return;}
      if(from===was||game.adj[from].includes(to))tried={from,to};
    }
    if (hit && sel && hit !== sel && !s.over && mine(sel) && mine(hit) && game.maxSend(sel) > 0 && game.adj[sel].indexOf(hit) >= 0) { target = hit; sendN = game.maxSend(sel, hit); focusRoute(); }
    else {
      if(!hit&&nearCity(sel))leaveCity();
      sel=hit;target=null;
      if(sel&&campaign&&!lessonMode)inspectCity(sel,origin);
      else if(sel&&(wasWide||(!is3d()?view.k<.8:m3.d>830)))focusRoute();
    }
    refresh();
  }

  /* ---------- the panel under the map ---------- */
  function stars(n) { return n ? '★'.repeat(n) : '–'; }
  function oddsWord(r) { return r >= 1.6 ? ['odds4', '#8ee1b2'] : r >= 1.2 ? ['odds3', '#8ee1b2'] : r >= 0.9 ? ['odds2', '#f0cb80'] : r >= 0.65 ? ['odds1', '#ffa08b'] : ['odds0', '#ffa08b']; }
  function annotated(entity){
    const {primary,note}=W.mapName(entity,true);
    return esc(primary)+(note?' <span class="mapReading" lang="'+(W.lang==='ja'?'ja':'zh-Hant')+'">'+esc(note)+'</span>':'');
  }
  // Troops as the player knows them: exact, or the range of the latest report.
  function force(id){const q=game.report(id);return q.exact?num(q.mid):Math.round(q.lo*1000).toLocaleString('en-US')+'–'+num(q.hi);}
  function chanceOf(from,to,n){const o=game.outlook(from,to,n),a=campaign.chance(o.low),b=campaign.chance(o.high);return a===b?a:a+'–'+b;}
  const witsWord=k=>({sly:lang('cunning','지략형'),bold:lang('bold','맹장형'),wary:lang('cautious','신중형'),plain:lang('steady','침착형')})[k];
  const witsHint=k=>({sly:lang('Cunning: hard to fool, and his own reports may lie.','지략형: 속이기 어렵고, 이쪽에 거짓 정보를 흘리기도 합니다.'),bold:lang('Bold: charges at a city that looks weak.','맹장형: 약해 보이는 성에 바로 달려듭니다.'),
    wary:lang('Cautious: fears a city full of banners.','신중형: 깃발이 많은 성을 두려워합니다.'),plain:lang('Steady: no special weakness.','침착형: 특별한 약점이 없습니다.')})[k];
  // An enemy city: what the report is worth, and a scout to settle it.
  function reportLine(id){
    if(!campaign||lessonMode||!game.guile()||!game.isKingdom(game.s.prov[id].owner)||game.owns(game.s.player,id))return '';
    const q=game.report(id),c=game.rules.spyCost;
    if(q.exact)return (game.s.guile.spied[id]??-1)>=game.s.turn?'<p class="report sure">'+lang('Counted by your scout.','정찰병이 직접 센 병력입니다.')+'</p>':'';
    return '<div class="report'+(q.doubt?' doubt':'')+'"><p>'+(q.doubt?lang(annotated(q.doubt)+' commands here and is cunning. This report may be false.',W.josa('이곳을 지키는 '+nm(q.doubt)+'{은/는}')+' 지략가입니다. 이 보고는 거짓일 수 있습니다.'):
      lang('An estimate. The true number is within this range.','추정치입니다. 실제 병력은 이 범위 안에 있습니다.'))+'</p>'+
      gameBtn('spy',lang('Send a scout · '+c+' gold','정찰병 보내기 · 금 '+c),'btn','data-v="'+id+'"'+(game.canSpy(id)?'':' disabled'))+'</div>';
  }
  // One of your border cities: which garrison it shows the enemy, and what each neighbour would do about it.
  function bannerCard(id){
    if(!campaign||lessonMode||!game.guile()||!game.owns(game.s.player,id))return '';
    const risks=game.risks(id),flag=game.flag(id),kind=flag?.kind||'';
    if(!risks.length&&!flag)return '';
    const used=game.flagsUp().length,max=game.rules.banners,full=!flag&&used>=max;
    const pick=(k,name,tip)=>'<button type="button" data-act="banner" data-v="'+k+'" aria-pressed="'+(kind===k)+'"'+(k&&full?' disabled':'')+'><b>'+name+'</b><small>'+tip+'</small></button>';
    const looks=k=>lang('looks like ','겉보기 ')+num(game.shown(id,k));
    const note=!kind?(full?lang('All '+max+' false banners are in use elsewhere.','거짓 깃발 '+max+'개를 모두 다른 성에 쓰고 있습니다.'):lang('Rivals see your real garrison.','적이 실제 병력을 그대로 봅니다.')):
      kind==='many'?lang('Rivals who believe it hold back. One who sees through it attacks what is really there.','이를 믿는 적은 물러납니다. 간파한 적은 실제 병력을 보고 공격합니다.'):
      lang('A rival who takes the bait walks into an ambush: your garrison fights 35% stronger.','미끼를 문 적은 매복에 걸립니다. 수비대가 35% 더 강하게 싸웁니다.');
    const rows=risks.map(x=>'<li class="'+(x.could?'risk':'calm')+'">'+W.factionMark(game.F[x.f])+'<span><b>'+(x.who?annotated(x.who):t('captain'))+'</b> · '+annotated(game.P[x.from])+
      '<small>'+(x.who?witsHint(x.wits)+' ':'')+(!kind?'':x.seen?lang('He has seen through your banners.','깃발을 이미 간파했습니다.'):lang(Math.round(100*x.odds)+'% chance each season to see through it.','계절마다 간파할 확률 '+Math.round(100*x.odds)+'%.'))+'</small></span>'+
      '<em>'+(x.could?lang('Could attack','공격 가능'):lang('Holds back','관망'))+'</em></li>').join('');
    return '<section class="bannerCard"><h4>'+lang('Banners','깃발')+'<small>'+lang(used+' of '+max+' false','거짓 깃발 '+used+' / '+max)+'</small></h4><div class="bannerPick">'+
      pick('',lang('True','그대로'),num(game.s.prov[id].troops))+pick('many',lang('Many','많게'),looks('many'))+pick('few',lang('Few','적게'),looks('few'))+'</div>'+
      '<p>'+note+'</p>'+(rows?'<ul>'+rows+'</ul>':'')+'</section>';
  }
  function guileIntro(){
    store.set('guileIntro',1);
    const row=(a,b)=>'<li><b>'+a+'</b> '+b+'</li>';
    modal('<div class="guileIntro"><h2>'+lang('War is deception','병법은 속임수다')+'</h2><p>'+lang('Numbers on the map can lie, yours and theirs.','지도의 숫자는 거짓일 수 있습니다. 내 것도, 적의 것도 마찬가지입니다.')+'</p><ul>'+
      row(lang('A “?” is an estimate.','“?”는 추정치입니다.'),lang('Tap a rival city for the range, or send a scout to count it. Cunning commanders send false reports.','적의 성을 누르면 범위가 보입니다. 정찰병을 보내면 정확히 셉니다. 지략가는 거짓 정보를 흘립니다.'))+
      row(lang('A red number is in danger.','빨간 숫자는 위험합니다.'),lang('Rivals raid cities that look weak. They take gold and capture generals.','적은 약해 보이는 성을 습격해 금을 빼앗고 장수를 사로잡습니다.'))+
      row(lang('Fly false banners.','거짓 깃발을 세우세요.'),lang('Make an empty city look full, or a strong one look weak and spring a trap. Each general reads them differently.','빈 성을 가득 차 보이게 하거나, 강한 성을 약해 보이게 해 함정을 파세요. 장수마다 반응이 다릅니다.'))+
      row(lang('Officers lead armies.','장수가 군대를 이끕니다.'),lang('The more generals in a city, the larger the attack it can launch. Nearby cities send help to defenders.','성에 장수가 많을수록 더 큰 군대로 공격할 수 있습니다. 이웃한 성은 수비를 돕습니다.'))+
      '</ul>'+gameBtn('keepPlaying',lang('To war','출정'),'btn gold')+gameBtn('close',W.nav.back())+'</div>');
  }
  function garrison(id){
    const p=game.s.prov[id],mine=p.owner===game.s.player,q=game.report(id),total=mine?p.troops:q.hi;
    // A resting soldier can already hold the gate. Never deduct the minimum
    // garrison a second time when some of the troops have fought this turn.
    const ready=game.maxSend(id),rest=Math.max(0,Math.round((total-p.ready)*1000)/1000),guard=Math.round((total-ready-rest)*1000)/1000;
    const bands=mine?[['ready',ready,lang('Ready','출전')],['guard',guard,lang('Guard','수비')],['rest',rest,lang('Resting','휴식')]]:q.exact?[['other',total,'']]:[['other',q.lo,''],['unsure',q.hi-q.lo,'']];
    const marks=bands.map(([kind,n])=>n?'<i class="'+kind+'" style="flex:'+n+'"></i>':'').join('');
    const key=mine?bands.filter(([,n])=>n).map(([kind,n,label])=>'<span class="'+kind+'">'+label+' '+num(n)+'</span>').join(''):'';
    return '<div class="cityStrength"><strong>'+t('troops',force(id))+'</strong>'+
      '<div aria-hidden="true" class="armyBands'+(total<=28?' units':'')+'" style="--n:'+Math.max(1,Math.round(total))+'">'+marks+'</div>'+
      (key?'<div class="armyKey">'+key+'</div>':'')+'</div>';
  }
  function provInfo(id, short) {
    const s = game.s, p = game.P[id], st = s.prov[id], f = game.F[st.owner], cap = s.fac[st.owner].capital === id;
    const gens = short ? '' : game.gensAt(id).map(g => genLine(g)).join('');
    const rel = st.owner === s.player ? ['mine', 'mine'] : f.neutral ? ['lord', ''] : ['foe', 'foe'];
    const stats=campaign&&short?garrison(id)+'<div class="meta">'+t('cityYield',p.income)+' · '+t('defence',(game.defMult(id)*game.rules.homeGround).toFixed(2))+'</div>':'';
    return '<h3>'+W.factionMark(f) + annotated(p) + (cap ? ' ★' : '') + ' <small>· ' + nm(f) + '</small><span class="rel ' + rel[1] + '">' + t(rel[0]) + '</span></h3>' +
      (stats||'<div class="meta">' + t('troops', num(st.troops)) + (st.owner === s.player ? t('canMarch', num(game.maxSend(id))) : '') + ' · ' + t('income', p.income) + '<br>' +
      esc(W.tx(game.terrain[p.terrain || 'plain'].name)) + (cap ? t('capital') : '') + ' · ' + t('defence', (game.defMult(id) * game.rules.homeGround).toFixed(2)) + '</div>') + gens;
  }
  W.officerNote=g=>{const s=gbio(g);if(!s||!game)return '';const box=document.createElement('i');box.innerHTML=fill(s,scn);return box.textContent;};
  function gbio(g) { const d = (scn.generals || [])[game.s.gens.indexOf(g)]; return d && d.bio ? d.bio : ''; }
  function oddsOf(g) { const o = game.bribeOdds(game.s.player, g); return o <= 0 ? 'bNo' : o >= 0.55 ? 'bHi' : o >= 0.3 ? 'bMid' : 'bLo'; }
  function bribeBtn(g) {                               // a purse for an enemy general within reach, or for a prisoner
    const me = game.s.player, gi = game.s.gens.indexOf(g); if (g.fac === me || !game.canBribe(me, g)) return '';
    const o = oddsOf(g), c = game.bribeCost(g);
    return '<br><button class="btn" data-act="bribe" data-v="' + gi + '"' + (o === 'bNo' || game.s.fac[me].gold < c ? ' disabled' : '') + '>' + t(g.held === me ? 'persuade' : 'bribe', c) + '</button> <small>' + t(o) + '</small>';
  }
  function genLine(g, where) {
    const b = gbio(g), me = game.s.player;
    return '<p class="gen">'+portraitLink(g)+'<b>' + annotated(g) + '</b> <em>' + t('gen', stars(g.atk), stars(g.def)) + '</em>' + (g.skills && g.skills.length ? ' <span class="sk">' + g.skills.map(x => t('sk_' + x)).join(' · ') + '</span>' : '') + (campaign&&!lessonMode&&game.guile()?' <span class="wits">' + witsWord(game.wits(g)) + '</span>':'') + ' <small>· ' + t('loyal', g.loyal) + (g.held ? ' · ' + t('heldBy', nm(game.F[g.held])) : where ? ' · ' + t('atPlace', annotated(game.P[g.at])) : '') + '</small>' +
      (W.armory?.line(scn.generals[game.s.gens.indexOf(g)]?.id)||'') + (b ? '<br><small>' + fill(b) + '</small>' : '') + bribeBtn(g) +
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
    return '<div class="side" style="--c:' + f.color + '"><b>' + W.factionMark(f) + nm(f) + '</b>' + (ru ? ' <small>· ' + t('rulerIs', esc(ru)) + '</small>' : '') + (fid === me ? '<span class="rel mine">' + t('you') + '</span>' : '') +
      '<br><small>' + t('holds', game.owned(fid).length, (fid!==me&&game.guile()?lang('about ','약 '):'')+num(Math.round(game.knownTroops(fid)))) + (st.capital ? ' · ' + t('capAt', annotated(game.P[st.capital])) : '') + '</small>' + pactLine(fid) +
      (f.about ? '<p>' + esc(W.tx((game.start.about && game.start.about[fid]) || f.about)) + '</p>' : '') + deal +
      (full ? (gens.length ? gens.map(g => genLine(g, true)).join('') : '<p><small>' + t('noGens') + '</small></p>') : '') + '</div>';
  }
  function inspectRoads(id,exclude){
    const P=game.s.prov,who=P[id].owner,roads=game.adj[id];
    const rivals=roads.filter(k=>k!==exclude&&P[k].owner!==who&&game.isKingdom(P[k].owner)&&!game.pact(who,P[k].owner));
    rivals.sort((a,b)=>game.known(b)-game.known(a));
    return {rivals,allies:roads.filter(k=>P[k].owner===who)};
  }
  function scoutLine(){
    const P=game.s.prov,home=nm(game.P[sel]),away=nm(game.P[target]),left=P[sel].troops-sendN;
    const other=inspectRoads(sel,target).rivals[0];
    if(other&&game.known(other)>1){
      const city=nm(game.P[other]),n=Math.round(Math.max(1,game.report(other).hi-1));
      return lang(home+' would keep '+num(left)+'. '+city+' could send up to '+num(n)+' along another road.',
       home+'에 '+num(left)+'이 남습니다. 다른 길로 '+city+'에서 최대 '+num(n)+'이 올 수 있습니다.');
    }
    if(P[target].owner===game.s.player)return lang(away+' would have '+num(P[target].troops+sendN)+' to defend it. The reinforcements can march again next season.',
      away+'의 수비 병력이 '+num(P[target].troops+sendN)+'으로 늘어납니다. 지원군은 다음 계절에 다시 출전할 수 있습니다.');
    const next=game.adj[target].filter(k=>k!==sel&&P[k].owner!==game.s.player&&!game.pact(game.s.player,P[k].owner)).sort((a,b)=>Number(isObjective(b))-Number(isObjective(a))||game.known(b)-game.known(a))[0];
    if(next)return lang('Taking '+away+' opens the road to '+nm(game.P[next])+'. '+num(left)+' would stay in '+home+'.',
     away+' 점령 후 '+nm(game.P[next])+' 방면으로 진군할 수 있습니다. '+home+'에는 '+num(left)+'이 남습니다.');
    return lang('This is the only open front here. '+num(left)+' would remain in '+home+'.', '이곳에서 열린 전선은 이 길뿐입니다. '+home+'에 '+num(left)+'이 남습니다.');
  }
  function scout(){
    const s=game.s,me=s.player,P=s.prov;
    const id=sel||game.owned(me).sort((a,b)=>inspectRoads(b).rivals.length-inspectRoads(a).rivals.length)[0];
    if(!id)return;
    const p=game.P[id],{rivals,allies}=inspectRoads(id),mine=P[id].owner===me;
    const city=k=>nm(game.P[k]),list=xs=>xs.map(city).join(', ');
    const ownerLabel=k=>P[k].owner===me?lang('Yours','아군'):nm(game.F[P[k].owner]);
    const near=target||id,dest=game.P[near],mult=(game.defMult(near)*game.rules.homeGround).toFixed(2);
    const terrain=esc(W.tx(game.terrain[dest.terrain||'plain'].name));
    const section=(name,line)=>'<h4>'+name+'</h4><p>'+line+'</p>';
    const guard=mine?lang('Your garrison','아군 수비대'):lang('Their garrison','상대 수비대');
    const watch=rivals.filter(i=>game.known(i)>1);
    const border=!watch.length?lang('No rival kingdom on a neighboring road currently has troops to spare after leaving a guard.','길로 연결된 적국의 성에는 지금 수비대를 제외하면 보낼 병력이 없습니다.'):
      lang('The largest force on an opposing road is at '+city(watch[0])+' with '+force(watch[0])+'. At least 1,000 must stay there.',
      '주변의 상대 세력 중 '+city(watch[0])+'의 병력이 '+force(watch[0])+'으로 가장 많습니다. 최소 1,000명은 남겨야 합니다.');
    const support=allies.length?lang('Reinforcements can come directly from '+list(allies)+'. Reinforcements defend at once and can march next season.',
      list(allies)+'에서 바로 지원할 수 있습니다. 지원군은 즉시 방어하고 다음 계절부터 출전할 수 있습니다.'):
      lang('There is no friendly road into this city. Help would have to come through a change of control or local recruiting.','직접 연결된 아군 성이 없어 길목을 확보하거나 현지에서 모집해야 합니다.');
    const why=lang(terrain+' · The defenders at '+city(near)+' count for ×'+mult+' before officers and plans. A larger army can still struggle here.',
      terrain+' · '+city(near)+'의 수비력은 장수와 작전 효과를 더하기 전에도 병력의 '+mult+'배입니다. 수가 많아도 방심할 수 없습니다.');
    const last=s.log.at(-1),lastMove=s.acts?.at(-1),goal=s.goals.find(q=>!q.done&&!q.lost);
    const note=lastMove?.kind==='courier'&&lastMove.turn>=(last?.t??0)?
     lang('The courier reached the gate. Your scouts earned 2 gold.','급보가 성문에 도착해 금 2를 얻었습니다.'):lastMove?.kind==='guard'&&lastMove.turn>=(last?.t??0)?
     city(lastMove.to)+(lastMove.n?' · '+num(lastMove.n)+lang(' added to the guard',' 수비 증원'):'')+(lastMove.grain?lang(' · Grain delivered',' · 군량 도착'):''):lastMove&&lastMove.turn>=(last?.t??0)?city(lastMove.from)+' → '+city(lastMove.to)+' · '+
     ({win:lang('Captured','점령'),lose:lang('Attack repelled','공격 실패'),move:lang('Reinforced','지원 완료')})[lastMove.kind]:
     last?esc(game.text(last.m)):lang('The campaign has just begun.','원정이 막 시작되었습니다.');
    const next=goal?fill(game.goalDef(goal.id).text):lang('Hold '+Math.ceil(game.ids.length*game.rules.winShare)+' cities to win.',Math.ceil(game.ids.length*game.rules.winShare)+'개 성을 지키면 승리합니다.');
    modal('<article class="scoutSheet"><h2>'+lang('Context','상황 설명')+'</h2>'+gameBtn('close',W.nav.back())+
      '<div class="scoutTown">'+city(id)+' · '+ownerLabel(id)+' · '+esc(game.date())+'</div>'+
      '<h4 class="roadTitle">'+lang('Connected cities','연결된 성')+'<em>'+lang('Troops in thousands','병력 단위 · 천 명')+'</em>'+'<small aria-hidden="true">↑ '+lang('N','북')+'</small></h4>'+
      '<div class="roadMap mapReading"><canvas aria-hidden="true"></canvas>'+
      [id,...game.adj[id]].map(k=>{
        const f=game.F[P[k].owner],cls='roadStop'+(k===id?' roadHome':k===target?' picked':'');
        const names=game.gensAt(k).map(x=>nm(x));
        const roster=names.slice(0,2).map(name=>'<small>'+name+'</small>').join('')+
          (names.length>2?'<small class="moreNames">+'+(names.length-2)+'</small>':'');
        const label=W.factionMark(f)+'<span>'+city(k)+' · '+game.badge(k)+roster+'</span>';
        const attrs='data-v="'+k+'" aria-label="'+[city(k),ownerLabel(k),force(k),...names].join(' · ')+'"';
        return lessonMode?'<div class="'+cls+'" '+attrs+'>'+label+'</div>':gameBtn('goCity',label,cls,attrs);
      }).join('')+'</div>'+
      section(lang('What just happened','지금까지'),note)+section(lang('Your goal','현재 목표'),next)+
      (target?section(lang('If you march','출진하면'),scoutLine()):'')+
      section(lang('Across the border','주변 정세'),border)+section(guard,support+(game.fed(id)?lang(' Grain is here. Defense is 50% higher until next turn.',' 군량 도착으로 다음 턴까지 수비력 +50%.'):''))+section(lang('Terrain & defense','지형과 방어'),why)+
      (lessonMode?'':gameBtn('today',lang('Present-day map','오늘날의 지도'))+'<details class="scoutPlaces"><summary>'+lang('Landmarks','지형')+'</summary>'+placesList()+'</details>')+'</article>');
    const map=$('box').querySelector('.roadMap');
    map.addEventListener('click',e=>{
      const more=e.target.closest('.moreNames');if(!more)return;
      e.stopPropagation();
      const cityId=more.closest('.roadStop').dataset.v;
      const view=document.createElement('dialog');view.className='cityRoster';view.setAttribute('aria-label',city(cityId));
      view.innerHTML='<header><b>'+city(cityId)+' · '+force(cityId)+'</b><button class="navKey navBack">'+W.nav.back()+'</button></header>'+
        game.gensAt(cityId).map(x=>'<div>'+W.campaign.face(x)+'<strong>'+nm(x)+'</strong></div>').join('');
      document.body.append(view);view.onclose=()=>view.remove();view.querySelector('button').onclick=()=>view.close();view.showModal();
    });
    W.paintRoadMap(map,game);
  }
  function placesList(){
    return W.landmarksList().map(f=>gameBtn('findLand',esc(f.title),'btn','data-v="'+f.id+'"')).join('');
  }
  function featureNote(f){
    modal('<article class="scoutSheet"><h2>'+esc(f.title)+'</h2>'+gameBtn('close',W.nav.back())+'<p>'+esc(f.body)+'</p>'+
      gameBtn('findLand',lang('See on map','지도에서 보기'),'btn gold','data-v="'+f.id+'"')+
      gameBtn('today',lang('Present-day map','오늘날의 지도'))+'<details class="scoutPlaces"><summary>'+lang('Other landmarks','다른 지형')+'</summary>'+placesList()+'</details></article>');
  }
  function findLand(id){
    const f=W.landmarksList().find(o=>o.id===id);if(!f)return;
    $('modal').classList.remove('on');survey(true);
    W.hideMapLabels=false;W.guideFeature=id;
    if(is3d()){m3.glide(f.x,f.y,Math.min(m3.worldD,Math.max(540,ch*1.04,ch/cw*490)));m3.place();}
    else flatGlide(f.x,f.y,Math.min(2.1,cw/320,ch/255));
    draw();legend();toast(f.title+' · '+f.body);
  }
  function legend() {
    const wide=$('game').classList.contains('charted');
    $('mapView').innerHTML=(wide?'<button data-act="chart">'+lang('Orders','명령')+'</button>':'')+
      '<button data-act="labels" aria-pressed="'+!!W.hideMapLabels+'">'+t(W.hideMapLabels?'showLabels':'hideLabels')+'</button>';
    $('zoom').innerHTML = [['plus','zoomIn','+'],['minus','zoomOut','−'],['fit','whole',icon('fit')]].map(([a,l,x]) => '<button aria-label="' + t(l) + '" data-act="' + a + '">' + x + '</button>').join('');
    if(sel&&!target&&campaign&&!lessonMode){
      $('mapView').insertAdjacentHTML('beforeend','<button data-act="planView" class="planKey" hidden></button><button data-act="stroll" class="walkKey" hidden></button><button data-act="town" class="townKey"></button>');updateZoomKey();
    }else if(sel)$('zoom').innerHTML += '<button data-act="focus" aria-label="'+t('focus')+'" title="'+t('focus')+'">'+icon('focus')+'</button>';
    const s = game.s; $('tools').innerHTML = s.over ? '' : '<button data-act="cards">' + icon('cards') + t('cardsT') + ' <b>' + s.hand.length + '</b></button>' + (s.goals.length ? '<button data-act="goals">' + icon('goals') + t('goalsT') + ' <b>' + s.goals.filter(x => x.done).length + '/' + s.goals.length + '</b></button>' : '');
    if(campaign&&!s.over)$('tools').insertAdjacentHTML('afterbegin',gameBtn('scout',lang('Context','상황 설명'),'mapHint'));
    $('legend').classList.toggle('independent',s.player==='lord');$('legend').innerHTML = scn.factions.slice().sort((a, b) => (b.id === s.player) - (a.id === s.player)).map(f => '<button data-act="side" data-v="' + f.id + '" title="'+nm(f)+' · '+game.owned(f.id).length+'" aria-label="'+nm(f)+' '+game.owned(f.id).length+'" data-me="' + t('youTag') + '" class="' + (f.id === s.player ? 'me' : '') + (s.fac[f.id].alive ? '' : ' dead') + '">'+W.factionMark(f)+'<span>' +(f.id==='lord'?lang('You','나'):f.neutral?nm(f):esc(W.kingdomName(f.name,true)))+'</span>'+
      // In the grand campaign every kingdom's city count is on its chip: yours runs to 24, a rival's to 19.
      (s.path?.grand&&!f.neutral?'<b class="held'+(f.id!==s.player&&game.rules.rivalShare&&game.owned(f.id).length>=Math.ceil(game.ids.length*game.rules.rivalShare)-3?' near':'')+'">'+game.owned(f.id).length+'</b>':'')+'</button>').join('');
  }
  function brief(first) {
    const s = game.s, me = s.player, f = game.F[me], others = scn.factions.filter(x => x.id !== me).map(x => sideCard(x.id, false)).join('');
    const focus=campaign&&W.campaignFocus(game,sel);
    modal('<h2>' + esc(game.date()) + ' · ' + t('brief') + '</h2>' +
      (focus?W.campaignOverview(game,focus,false,fill)+'<p class="seasonRule">'+seasonRule()+' '+seasonEnd()+'</p>':'') + ((game.start.story || scn.story) ? '<p>' + fill(game.start.story || scn.story) + '</p>' : '') +
      '<h4>' + t('you') + '</h4><div class="side" style="--c:' + f.color + '"><b>' + W.factionMark(f) + nm(f) + '</b> <small>· ' + t('holds', game.owned(me).length, num(game.troops(me))) + '</small>' + (((game.start.intro && game.start.intro[me]) || f.intro) ? '<p>' + fill((game.start.intro && game.start.intro[me]) || f.intro) + '</p>' : '') + '</div>' +
      '<h4>' + t('others') + '</h4>' + others +
      '<h4>' + t('yourGens') + '</h4>' + (s.gens.filter(g => g.alive && !g.away && g.fac === me).map(g => genLine(g, true)).join('') || '<p><small>' + t('noGens') + '</small></p>') +
      '<div class="row" style="margin-top:14px"><button class="btn gold" data-act="' + (first ? 'help' : 'close') + '">' + t(first ? 'how' : 'ok') + '</button>' + (first ? '<button class="btn plain" data-act="close">' + t('start') + '</button>' : '') + '</div>');
    if(focus)W.paintOverview($('box').querySelector('.openingMap canvas'),game,focus);
  }
  function who() { modal('<h2>' + t('who') + '</h2>' + (!lessonMode?gameBtn('navy',lang('River fleet','수군')):'') + scn.factions.map(f => sideCard(f.id, true)).join('') + '<button class="btn gold" data-act="close">' + t('ok') + '</button>'); }
  // Offers preview an order, so a player can inspect the route before committing troops.
  function advisory(){
    if(!campaign||lessonMode||game.s.over)return '';
    const q=W.turnAdvice(game);if(!q)return '';
    const face=q.advisor?campaign.face(q.advisor):'';
    return '<section class="advisory">'+face+'<div><b>'+lang('Advice','조언')+' · '+
      (q.advisor?nm(q.advisor):lang('Military council','군사 회의'))+'</b><p>'+esc(q.line)+'</p></div>'+
      '<footer>'+gameBtn('adviceOrder',lang('Review order','명령 검토'))+gameBtn('offers',lang('Bribe or negotiate','매수와 협상'))+'</footer></section>';
  }
  function offers(){
    const s=game.s,me=s.player,gold=s.fac[me].gold;
    const deal=(a,id,label,cost)=>gameBtn(a,label,'btn','data-v="'+id+'"'+(gold<cost?' disabled':''));
    const choices=s.gens.flatMap((g,i)=>{
      if(!game.canBribe(me,g)||!game.bribeOdds(me,g))return [];
      const cost=game.bribeCost(g),place=g.held===me?lang('Prisoner','포로'):nm(game.P[g.at]);
      return ['<div>'+campaign.face(g)+'<div><b>'+nm(g)+'</b> · '+place+' · '+Math.round(100*game.bribeOdds(me,g))+'%'+deal('bribe',i,t(g.held===me?'persuade':'bribe',cost),cost)+'</div></div>'];
    });
    const other=game.ids.flatMap(id=>{
      if(game.secured()||!game.F[s.prov[id].owner].neutral||!game.touches(me,id))return [];
      const c=game.tributeCost(me,id);
      return ['<div><div><b>'+nm(game.P[id])+'</b>'+deal('tribute',id,t('tributeBtn',c),c)+'</div></div>'];
    });
    for(const f of game.kingdoms()){
      if(f===me||game.pact(me,f)||game.blocked(me,f))continue;
      const c=game.truceCost(me,f);
      other.push('<div><div><b>'+nm(game.F[f])+'</b>'+deal('truce',f,t('buyTruce',c,game.rules.truceTurns),c)+'</div></div>');
    }
    modal('<h2>'+lang('Negotiations','협상')+' · '+gold+lang(' gold',' 금')+'</h2>'+gameBtn('close',W.nav.back())+
      '<p>'+lang('A bribe recruits an officer. If they refuse, you still spend the gold.','장수를 매수하면 아군에 합류합니다. 거절해도 금은 돌려받지 못합니다.')+'</p>'+
      '<section class="offerList">'+(choices.join('')||'<p>'+lang('No nearby officer will consider a bribe this season.','이번 계절에는 매수할 수 있는 장수가 없습니다.')+'</p>')+
      (other.length?'<h4>'+lang('Other deals','다른 제안')+'</h4>'+other.join(''):'')+'</section>');
  }
  function fieldReports() {
    const s = game.s, me = s.player, own = game.owned(me);
    const attacks = [], threats = [];
    for (const a of own) for (const b of game.adj[a]) {
      const owner = s.prov[b].owner;
      if (owner === me || game.pact(me, owner)) continue;
      const n = game.maxSend(a, b);
      if (n&&!game.secured()) attacks.push({a, b, ratio: game.forecast(a, b, n)});
      const enemy = Math.min(game.known(b) - 1, game.command(b));
      if (enemy >= 1 && game.isKingdom(owner)) threats.push({a, b, ratio: game.forecast(b, a, enemy)});
    }
    const best = list => list.sort((a, b) => b.ratio - a.ratio)[0];
    const strike = best(attacks), danger = best(threats);
    let rows = '';
    if (strike && strike.ratio >= .65) {
      const {a,b,ratio} = strike, word = oddsWord(ratio);
      rows += '<button class="order" data-act="route" data-from="' + a + '" data-v="' + b + '">' + icon('attack') +
        '<span>' + nm(game.P[a]) + ' → ' + nm(game.P[b]) + '<small style="color:' + word[1] + '">' + t(word[0]) + '</small></span>' + icon('arrow') + '</button>';
    }
    if (danger || strike) {
      const {a,b} = danger || strike;
      rows += '<button class="order" data-act="locate" data-v="' + a + '">' + icon('hold') +
        '<span>' + t('defend', nm(game.P[a])) + '<small>' + (danger ? t('threaten', nm(game.P[b]), nm(game.P[a])) : t('recruitHint')) + '</small></span>' + icon('arrow') + '</button>';
    }
    const need = Math.ceil(game.ids.length * game.rules.winShare);
    const goal = s.goals.find(x => !x.done && !x.lost);
    return advisory()+'<div class="leader">' + rulerPortrait(me) + '<span><div class="eyebrow">' + nm(game.F[me]) + ' · ' + t('you') +
      '</div><h3>' + esc(game.rulerName(me)) + '</h3></span></div>' +
      '<div class="territories"><span>' + t('progress') + '</span><b>' + own.length + ' / ' + need + '</b></div><div class="meter"><i style="width:' +
      Math.min(100, own.length / need * 100) + '%"></i></div>' +
      (goal ? '<button class="mission" data-act="goals">' + icon('goals') + '<span><small>' + t('next') + ' · ' +
        t('reward', game.goalDef(goal.id).reward) + '</small>' + fill(game.goalDef(goal.id).text) + '</span></button>' : '<p>' + (s.path?.grand?W.grandRule():t('keys',need)) + '</p>') +
      (rows ? '<h4>' + t('advice') + '</h4>' + rows : '') +
      (game.plan() ? '<div class="edict current"><i>' + glyphs[game.plan()] + '</i><span><b>' + t(game.plan()) + '</b><small>' + t(game.plan()+'D') + '</small></span></div>' : '') +
      '<p class="hint">' + t('hintNone') + '</p>'+(campaign?gameBtn('explore',icon('book')+guideLabel(),'guide'):'<button class="guide" data-act="help">'+icon('book')+t('how')+'</button>');
  }
  function missionLine(){
    const s=game.s, active=s.goals.find(q=>!q.done&&!q.lost);
    const caption=game.secured()?W.securedRule():active?fill(game.goalDef(active.id).text):t('progress')+' · '+game.owned(s.player).length+' / '+Math.ceil(game.ids.length*game.rules.winShare);
    return '<button class="objective" data-act="goals"><span class="goalBadge">'+lang('Goal','목표')+'</span><span>'+caption+'</span></button>';
  }
  // Two cities can be walked today. Their quest shows here and on the map, and one tap leads to it.
  const questAt=id=>campaign&&!lessonMode&&game&&is3d()&&m3.enterWalk&&m3.cities?.site(id)?W.town.offer(game,id):'';
  W.questAt=id=>!!questAt(id);
  let questing=null;
  function questLine(){
    const text=questAt(sel);
    return text?'<div class="missionRow questRow"><button class="objective" data-act="quest"><span class="goalBadge">'+lang('Quest','의뢰')+'</span><span>'+esc(text)+'</span><i aria-hidden="true">›</i></button></div>':'';
  }
  function portraitLink(g,f){
    if(!campaign)return '';
    const image=campaign.face(g);
    if(!image)return f?W.insignia(f):'';
    return '<button class="seeMask" data-act="officers" data-v="'+game.s.gens.indexOf(g)+'" aria-label="'+nm(g)+'">'+image+'</button>';
  }
  // An officer's portrait is independent of the current year, captivity, and
  // recruitment. Only the city action depends on the live state.
  function characterList(){
    if(characterCache)return characterCache;
    const stories=[
      ['dianwei','Dian Wei','전위','典韋','Jeon Wi','Ten I','At the gate, he buys time for {g:caocao} to escape.','문을 지켜 {g:caocao}가 피할 시간을 벌어 줍니다.'],
      ['lubu','Lü Bu','여포','呂布','Yeo Po','Ryo Fu','A single well-aimed arrow helps him settle a quarrel between two armies.','정확한 화살 한 발로 두 군대의 다툼을 중재합니다.'],
      ['masu','Ma Su','마속','馬謖','Ma Sok','Ba Shoku','He takes the high ground but leaves his troops cut off from water.','높은 곳에 진을 쳤지만 병사들이 물을 구할 길을 잃었습니다.']
    ].map(([id,zh,hangul,hanja,ko,ja,en,kr])=>({id,name:{zh,hangul,hanja,ko,ja,kanji:hanja,hanzi:W.simplify(hanja)},bio:{en,ko:kr},story:true}));
    return characterCache=W.castProfiles([...W.scenarios[zhWar].generals,...stories]);
  }
  function profileArt(g){
    if(['zhangfei','caocao','guanyu'].includes(g.id))return '<i class="maskArt openingFace '+g.id+'" aria-hidden="true"></i>';
    return W.campaign?.face(g)||W.castFace(g);
  }
  W.storyPortrait=key=>{
    const g=characterList().find(who=>who.name.hanja===key);
    return g?'<button type="button" data-character="'+esc(key)+'" aria-haspopup="dialog">'+profileArt(g)+'<span>'+esc(W.nm(g))+'</span></button>':'';
  };
  // Native dialogs can sit above both the book and a running story.
  function readProfile(key,source,onClose){
    const g=characterList().find(who=>who.name.hanja===key);
    if(!g){onClose?.();return;}
    const d=document.createElement('dialog');
    d.className='readerProfile';
    d.nameSample=()=>g.name;
    const host=source.closest('dialog');
    const scrollPage=host?.id==='bookReader'?host.querySelector('main'):null,top=scrollPage?.scrollTop;
    if(host?.id==='bookReader'&&source.dataset.character){
      d.classList.add('readingPeek');
      const pos=source.getBoundingClientRect();
      if(pos.bottom>innerHeight*.53)d.classList.add('aboveLine');
      d.addEventListener('click',event=>{
        if(event.target!==d)return;
        const r=d.getBoundingClientRect();
        if(event.clientY<r.top||event.clientY>r.bottom||event.clientX<r.left||event.clientX>r.right)d.close();
      });
    }
    d.openMenu=button=>{
      const list=host&&W.castShortcut(host,host.querySelector('[data-pick=menu]')||source)[0];
      W.nav.menuList(button,[
        ...(list?[[list[0],()=>{d.close();list[1]();}]]:[]),
        [lang('Main menu','메인 메뉴'),W.nav.leave]
      ]);
    };
    d.refreshNames=()=>{
      const title=lang('Character','인물'),names=[...new Set([W.nm(g),g.name.hanja,g.name.zh,g.name.hangul])];
      const bio=g.bio?W.profileText(fill(g.bio,W.scenarios[zhWar]),g):'';
      const courtesy=g.courtesy?[...new Set([W.nm(g.courtesy),g.courtesy.hanja])].join(' · '):'';
      const chapters=g.chapters?.slice(0,6).join(', ');
      const role=characterRole(g);
      const portrait=profileArt(g);
      d.setAttribute('aria-label',title+' · '+W.nm(g));
      d.innerHTML='<header>'+W.nav.menu()+'<span>'+title+'</span><button type="button" class="navKey navBack">'+W.nav.back()+'</button></header>'+
        '<section><div class="profilePortrait">'+portrait+'</div><div class="identity"><h2>'+esc(names.shift())+'</h2>'+
        '<p class="scripts">'+names.map(esc).join(' · ')+'</p><strong>'+esc(role)+'</strong></div>'+
        '<div class="profileNotes">'+(courtesy?'<p>'+lang('Courtesy name','자')+' · '+esc(courtesy)+'</p>':'')+
        (bio?'<p>'+bio+'</p>':g.tag?'<p>'+esc(W.profileTag(g.tag))+'</p>':'')+
        (chapters?'<small>'+lang('Appears in','등장 회차')+' · '+chapters+(g.chapters.length>6?' …':'')+'</small>':'')+'</div></section>';
      W.markNames(d.querySelector('.profileNotes'));
    };
    d.onclick=e=>{e.stopPropagation();if(e.target.closest('.navBack'))d.close();};
    d.onkeydown=e=>e.stopPropagation();
    d.onclose=()=>{d.remove();if(source.isConnected){source.focus({preventScroll:true});if(scrollPage)scrollPage.scrollTop=top;}onClose?.();};
    d.refreshNames();document.body.append(d);d.showModal();
  }
  function officers(value,prior){
    const data=W.scenarios[zhWar],s=game?.s;
    const entries=characterList();
    const favorite=['guanyu','zhangfei','liubei','zhugeliang','caocao','sunquan','zhaoyun','lubu','zhouyu','simayi','dianwei','masu'];
    const byId=new Map(entries.map((g,i)=>[g.id,i]));
    const order=[...new Set([...favorite.map(id=>byId.get(id)),...entries.keys()])];
    const active=i=>!!(s?.gens[i]&&game.active(s.gens[i])&&game.P[s.gens[i].at]);
    const normalize=t=>String(t).toLowerCase().normalize('NFD').replace(/[\p{M}\s’'-]/gu,'');
    const role=characterRole;
    const levels=[lang('Main cast','주요 인물'),lang('Supporting','조연'),lang('Brief roles','단역')];
    const full=(g,detail=false)=>{
      const {primary,note}=W.mapName(g,detail),n=g.family;
      const first=W.familyOf(primary)??(primary.includes(' ')?primary.split(' ')[0]:primary.slice(0,n));
      const family=n&&!/^(Lady |Empress |Elder |Consort |District )/.test(primary);
      return '<span class="person">'+(family?'<span class="surname">'+esc(first)+'</span>'+esc(primary.slice(first.length)):esc(primary))+'</span>'+(note?' <span class="mapReading">'+esc(note)+'</span>':'');
    };
    const face=g=>campaign.face(g)||W.castFace(g);
    const marker=g=>g.tag?'<small class="tag">'+esc(W.profileTag(g.tag))+'</small>':'';
    const fav=id=>favorite.includes(id)?favorite.indexOf(id):-1;
    order.sort((a,b)=>{const x=entries[a],y=entries[b];const score=z=>fav(z.id)>=0?fav(z.id):z.art>=0?20+z.art:z.tier===0?75:100;return score(x)-score(y)||x.name.zh.localeCompare(y.name.zh,'en');});
    const terms=entries.map(g=>[role(g),...Object.values(g.name),...Object.values(g.courtesy||{}),...g.alias.split(' '),g.alias,g.tag,g.id,...(W.armory?.terms(g.id)||[]),...(g.id==='guanyu'?['Guanu','Kwan Yu','Guan Yü','Wanu','Gwanu']:g.id==='zhangfei'?['Changbi','Chang Bi','Jangbi','Chang Fei']:[])].map(normalize));
    const count=order.filter(active).length;
    const search=lang('Search all names or weapons','전체 이름 또는 무기 검색');
    const match=terms.findIndex(names=>value&&names.includes(normalize(value)));
    const start=prior?.current??byId.get(value)??(match>=0?match:value!==undefined&&entries[Number(value)]?Number(value):order[0]);
    let mode=prior?.mode??entries[start].tier,current=start,visible=[],shown=0;
    modal('<section class="roll"><header><h2>'+t('officers')+'</h2>'+gameBtn('close',W.nav.back())+'</header>'+
      '<section id="officerDetail" aria-live="polite" aria-atomic="true"></section>'+
      '<div class="castFilter"><div class="officerTools"><input type="search" id="findOfficer" autocomplete="off" spellcheck="false" placeholder="'+search+'" aria-label="'+search+'">'+
      '<button type="button" data-tier="3" id="allOfficers">'+lang('All','전체')+' '+entries.length.toLocaleString()+'</button>'+
      (game?'<button type="button" data-tier="4" id="onMap">'+lang('On map','지도')+' '+count+'</button>':'')+'</div>'+
      '<div class="castTabs">'+levels.map((label,k)=>'<button type="button" data-tier="'+k+'">'+label+'<small>'+entries.filter(g=>g.tier===k).length+'</small></button>').join('')+'</div></div>'+
      '<div class="maskTiles" aria-label="'+t('officers')+'"></div></section>');
    const grid=$('box').querySelector('.maskTiles'),detail=$('officerDetail'),input=$('findOfficer');
    function more(until=0){
      const batch=visible.slice(shown,Math.max(shown+48,until));
      grid.querySelector('.castMore')?.remove();
      grid.insertAdjacentHTML('beforeend',batch.map(i=>'<button data-officer="'+i+'" aria-pressed="'+(i===current)+'" type="button">'+face(entries[i])+full(entries[i])+marker(entries[i])+'</button>').join(''));
      shown+=batch.length;
      if(shown<visible.length)grid.insertAdjacentHTML('beforeend','<button class="castMore" type="button">'+lang('Show more','더 보기')+' · '+shown+' / '+visible.length+'</button>');
    }
    function clue(g){
      const c=g.courtesy;
      let line=c?'<div class="alsoCalled">'+lang('Courtesy name','자')+' · '+annotated({name:c})+'</div>':'';
      if(g.chapters?.length){
        const cs=g.chapters;
        line+='<div class="chapterClue">'+lang(cs.length>1?'Look in chapters ':'Look in chapter ','관련 회차 · ')+cs.slice(0,6).join(', ')+(cs.length>6?' …':'')+'</div>';
      }
      return line;
    }
    function select(i){
      if(!entries[i])return;
      current=i;
      const def=entries[i],hero=s?.gens[i]||def,f=data.factions.find(o=>o.id===hero.fac);
      const p=active(i)&&game.P[hero.at],years=def.story?[]:data.starts.filter(y=>W.hereAt(def,y.year)).map(y=>y.year);
      const status=def.story?lang('Story character','이야기 인물'):p?annotated(p):
        hero.held?lang('Captive','포로'):s?lang('Off map in ','지도에 없음 · ')+game.year():'';
      const where=years.length?lang('Starts in ','시작 연도 ')+years.join(' · '):def.from?lang('Joins from ','등장 연도 ')+def.from:'';
      const ranks=def.story?'':'<div class="ranks">'+t('gen',stars(hero.atk),stars(hero.def))+'</div><div class="talents">'+(hero.skills||[]).map(k=>t('sk_'+k)).join(' · ')+'</div>';
      const action=p&&!lessonMode?gameBtn('goCity',t('showCity')+' · '+nm(p),'btn gold','data-v="'+p.id+'"'):(where?'<span class="yearNote">'+where+'</span>':'');
      detail.innerHTML='<div class="officerCard">'+face(def)+'<div><h3>'+full(def,true)+'</h3><small>'+[levels[def.tier],role(def),f?nm(f):'',def.tag?esc(W.profileTag(def.tag)):'',!def.story?status:''].filter(Boolean).join(' · ')+'</small>'+ranks+'</div></div>'+
        (W.armory?.card(def.id)||'')+(def.bio?'<p>'+W.profileText(fill(def.bio,data),def)+'</p>':'')+clue(def)+action+(!W.stageRoles?.includes(def.id)?'<small class="inkNote">'+lang('Original game portrait','게임 창작 초상화')+'</small>':'');
      W.markNames(detail);
      detail.scrollTop=0;
      grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      grid.querySelector('[data-officer="'+i+'"]')?.setAttribute('aria-pressed','true');
    }
    grid.addEventListener('click',e=>{
      const card=e.target.closest('[data-officer]');
      if(card)select(+card.dataset.officer);
      if(e.target.closest('.castMore'))more();
    });
    function filter(init=false){
      const q=normalize(input.value);
      visible=order.filter(i=>q?terms[i].some(term=>term.includes(q)):mode===4?active(i):mode===3||entries[i].tier===mode);
      if(q)visible.sort((a,b)=>Number(terms[b].includes(q))-Number(terms[a].includes(q)));
      for(const btn of $('box').querySelectorAll('[data-tier]'))btn.setAttribute('aria-pressed',String(+btn.dataset.tier===(q?3:mode)));
      shown=0;grid.replaceChildren();grid.scrollTop=0;
      if(!visible.length){
        detail.innerHTML='';grid.innerHTML='<p id="noOfficer">'+lang('No match. Try a shorter name.','검색 결과가 없습니다. 다른 이름을 입력하세요.')+'</p>';return;
      }
      const next=init&&visible.includes(start)?start:visible[0];current=next;more(visible.indexOf(next)+1);select(next);
    }
    input.addEventListener('input',()=>filter());
    for(const btn of $('box').querySelectorAll('[data-tier]'))btn.onclick=()=>{input.value='';mode=+btn.dataset.tier;filter();};
    $('box').readSheet=()=>({current,mode,query:input.value,shown,grid:grid.scrollTop,detail:detail.scrollTop});
    if(prior)input.value=prior.query;
    filter(true);
    if(prior){
      if(shown<prior.shown)more(prior.shown);
      grid.scrollTop=prior.grid;detail.scrollTop=prior.detail;return;
    }
    const chosen=grid.querySelector('[aria-pressed="true"]');
    if(chosen)grid.scrollTop=Math.max(0,chosen.getBoundingClientRect().top-grid.getBoundingClientRect().top-4);
  }
  // Reuse the same forecasts, scouting costs and route checks as the panel.
  // Choosing a gate never commits an attack or spends any resources.
  function placeLine(id){
    const place=W.placeNote(id,game.year());
    return place&&!place.early?'<p><b>'+esc(lang(...place.title))+'.</b> '+esc(lang(...place.note))+'</p>':'';
  }
  function cityOrders(action){
    const mine=game.owns(game.s.player,sel),p=game.P[sel];
    let title,content;
    if(action==='gateRoads'){
      title=mine?lang('South gate','남문'):lang('Plan an attack','공격 준비');
      content=mine?(game.maxSend(sel)?routes():
        '<p>'+t(game.s.prov[sel].troops===1?'stayGuard':'hintSpent')+'</p>'+gatherButton()+front()):attackFrom(sel);
    }else if(action==='gateIntel'){
      title=lang('Defenses','수비 정보');
      content=reportLine(sel)+'<p>'+t('defence',(game.defMult(sel)*game.rules.homeGround).toFixed(2))+
        ' · '+esc(W.tx(game.terrain[p.terrain||'plain'].name))+'</p>'+attackFrom(sel);
    }else{
      const form=W.cityForm(p,game.year());
      title=esc(lang(...form.title));
      const officers=game.gensAt(sel).map(g=>portraitLink(g)+'<b>'+annotated(g)+'</b><small>'+
        t('gen',stars(g.atk),stars(g.def))+'</small>');
      content=placeLine(sel)+'<p>'+esc(lang(...form.note))+'</p>'+officers.map(s=>'<div class="hallOfficer">'+s+'</div>').join('')+
        (mine?gameBtn('advisors',lang('Ask the council','군사 회의'),'btn gold'):treatyBtn(game.s.prov[sel].owner));
    }
    modal('<article class="cityOrders"><h2>'+title+'</h2>'+gameBtn('close',W.nav.back())+
      '<div class="gateTitle">'+annotated(p)+' · '+t('troops',force(sel))+'</div>'+content+'</article>');
  }
  function cityCard(){
    const f=game.F[game.s.prov[sel].owner],g=campaign.leader(game,sel);
    const face=g&&campaign.face(g)?portraitLink(g):'';
    const mine=game.owns(game.s.player,sel),cap=game.s.fac[f.id].capital===sel;
    const owner=mine?lang('Yours','아군'):nm(f);
    return '<div class="cityCard selectedTown" style="--ink:'+f.color+'">'+face+
      '<div><h3>'+annotated(game.P[sel])+'</h3>'+garrison(sel)+
      '<div class="cityOwner"><span>'+W.factionMark(f)+owner+(cap?lang(' · Capital',' · 수도'):'')+'</span>'+(g?'<span class="townOfficer">'+annotated(g)+'</span>':'')+'</div>'+
      '<div class="meta">'+t('cityYield',game.P[sel].income)+' · '+t('defence',(game.defMult(sel)*game.rules.homeGround).toFixed(2))+'</div></div></div>';
  }
  function front(chooseCity=false){
    // Only suggest an actual attack if the player has a viable route left this season.
    const me=game.s.player;
    let best;
    for(const a of game.owned(me)){
      if(!game.maxSend(a))continue;
      for(const b of game.adj[a]){
        const f=game.s.prov[b].owner,n=game.maxSend(a,b);
        if(f===me||game.pact(me,f)||!n)continue;
        const r=game.forecast(a,b,n);
        if(r>=.68&&(!best||r>best.r))best={a,b,r};
      }
    }
    if(game.secured())best=null;
    if(chooseCity)return best?.a;
    return best?'<button class="order" data-act="route" data-from="'+best.a+'" data-v="'+best.b+'">'+icon('attack')+
      '<span>'+t('newFront')+'<small>'+annotated(game.P[best.a])+' → '+annotated(game.P[best.b])+'</small></span>'+icon('arrow')+'</button>':
      '<button class="order" data-act="overview">'+icon('arrow')+'<span>'+t('nextCity')+'<small>'+t('spendSeason')+'</small></span></button>';
  }
  function isObjective(id) {
    const active=game.s.goals.find(q=>!q.done&&!q.lost);
    return !!active&&W.tx(game.goalDef(active.id).text).includes('{p:'+id+'}');
  }
  function routes() {
    const s = game.s, me = s.player, n = game.maxSend(sel);
    if (!n) return campaign?front():'';
    const destinations=game.adj[sel].slice();
    if(campaign&&!lessonMode){
      const rank=id=>isObjective(id)?0:s.prov[id].owner===me?2:1;
      destinations.sort((a,b)=>rank(a)-rank(b));
    }
    return '<h4>' + t('routes') + '</h4><div class="routes">' + destinations.map(id => {
      const p = s.prov[id], own = p.owner === me, blocked = !own && (game.secured()||game.pact(me,p.owner));
      const send=own?n:game.maxSend(sel,id),r=game.forecast(sel,id,send),odds=oddsWord(r);
      return '<button class="order'+(campaign&&isObjective(id)?' goalTown':'')+'" data-act="' + (blocked ? 'locate' : 'route') + '" data-from="' + sel + '" data-v="' + id +
        '">'+W.factionMark(game.F[p.owner])+'<span><b>' + annotated(game.P[id]) + '</b><span class="garrisonSize">' + force(id) + '</span>'+
        '<small style="color:' + (own || blocked ? 'var(--dim)' : odds[1]) + '">' + (own ? t('march') : blocked ? game.secured()?lang('Next season','다음 계절'):t('pact') : campaign?t('attack')+' · '+chanceOf(sel,id,send).replace('%–','–'):t(odds[0])) +
        '</small></span></button>';
    }).join('') + '</div>';
  }
  // Why an attack along this road is impossible right now. Null when it can go ahead.
  function barred(from,to){
    const s=game.s,me=s.player,f=s.prov[to].owner,pact=game.pact(me,f),A=annotated(game.P[from]),B=annotated(game.P[to]);
    if(game.secured())return {why:'limit',text:W.securedRule()};
    if(pact){
      const end=pact.until-s.turn<24?game.date(pact.until):'';
      return {why:'pact',side:f,text:pact.ally?lang('You are allied with '+nm(game.F[f])+(end?' until '+end:'')+', so you can’t attack '+B+'.',B+' · 동맹 관계인 '+nm(game.F[f])+'의 성이라 공격할 수 없습니다.'+(end?' 동맹 종료 · '+end:'')):
        lang('You have a truce with '+nm(game.F[f])+(end?' until '+end:'')+', so you can’t attack '+B+'.',B+' · 휴전 중인 '+nm(game.F[f])+'의 성이라 공격할 수 없습니다.'+(end?' 휴전 종료 · '+end:''))};
    }
    if(!game.adj[from].includes(to))return {why:'road',text:lang('No road joins '+A+' and '+B+'. Armies can only attack the next city along a road.',A+' · '+B+' 사이에는 길이 없습니다. 길로 바로 이어진 성만 공격할 수 있습니다.')};
    if(!game.maxSend(from,to))return s.prov[from].troops-1>=1?{why:'rest',text:lang('The troops at '+A+' have just marched or enlisted. They can attack next season.',A+' 병력은 방금 이동했거나 새로 모집되었습니다. 다음 계절부터 공격할 수 있습니다.')}:
      {why:'few',text:lang('Only the city guard is left at '+A+'. Recruit or bring troops there first.',A+'에는 수비대만 남아 있습니다. 먼저 병력을 모집하거나 보내세요.')};
    return null;
  }
  // The first city to take on the way to one you cannot reach yet.
  function wayTo(id){
    const me=game.s.player,back={},queue=[id],seen=new Set(queue);
    for(const a of queue)if(a===id||!game.pact(me,game.s.prov[a].owner))for(const b of game.adj[a]){
      if(seen.has(b))continue;if(game.owns(me,b))return a;seen.add(b);back[b]=a;queue.push(b);
    }
    return null;
  }
  const noWay=(text,extra='')=>'<div class="noWay" role="status"><b>'+lang('Can’t attack yet','지금은 공격할 수 없습니다')+'</b><p>'+text+'</p>'+extra+'</div>';
  const treatyBtn=f=>gameBtn('side',lang('Relations with '+nm(game.F[f]),nm(game.F[f])+' 외교'),'btn','data-v="'+f+'"');
  // On a rival's city: every city of yours that can attack it, or the reason none can.
  function attackFrom(id){
    const s=game.s,me=s.player,near=game.adj[id].filter(a=>game.owns(me,a)),open=near.filter(a=>!barred(a,id));
    const first=near[0]&&barred(near[0],id),whole=first&&(first.why==='pact'||first.why==='limit')?first:null;
    const note=tried?.to===id?barred(tried.from,id):null;
    let h='';
    if(whole)return noWay(whole.text,whole.side?treatyBtn(whole.side):'');
    if(note)h+=noWay(note.text);
    if(open.length)h+='<h4>'+lang('Attack from','공격할 성')+'</h4><div class="routes">'+open.map(a=>{
      const n=game.maxSend(a,id);
      return '<button class="order" data-act="route" data-from="'+a+'" data-v="'+id+'">'+icon('attack')+'<span>'+annotated(game.P[a])+'<small style="color:'+oddsWord(game.forecast(a,id,n))[1]+'">'+lang(num(n)+' ready',num(n)+' 출전 가능')+' · '+chanceOf(a,id,n)+'</small></span></button>';
    }).join('')+'</div>';
    else if(!note){
      if(near.length)h+=noWay(near.map(a=>barred(a,id).text).join('<br>'));
      else{const step=wayTo(id),other=game.pact(me,s.prov[id].owner);if(other)return noWay(barred(game.owned(me)[0],id).text,treatyBtn(s.prov[id].owner));
        h+=noWay(lang('None of your cities is next to '+annotated(game.P[id])+'.',annotated(game.P[id])+'에 바로 이어진 아군 성이 없습니다.')+(step&&step!==id?' '+lang(annotated(game.P[step])+' is the first step on the way.','먼저 '+annotated(game.P[step])+'부터 차지하세요.'):''),
          step&&step!==id?gameBtn('locate',lang('Show ','보기 · ')+annotated(game.P[step]),'btn','data-v="'+step+'"'):'');}
    }
    return h;
  }
  function locate(id, from, animate=true) {
    tried=null;
    survey(false);
    if(from && (game.pact(game.s.player,game.s.prov[id].owner)||(game.secured()&&!game.owns(game.s.player,id))))from=null;
    sel = from || id; target = from ? id : null;
    sendN = game.maxSend(sel, target);
    focusRoute(animate);
    refresh();
  }
  function focusRoute(paint=true) {
    region=null;
    if (!sel) return;
    const a=game.P[sel], b=game.P[target||sel], x=(a.x+b.x)/2, y=(a.y+b.y)/2;
    if (is3d()) {
      const dist=target?Math.max(320,Math.min(620,ch*1.1),(Math.abs(b.x-a.x)+130)*ch/cw*1.75,(Math.abs(b.y-a.y)+165)*1.6)
        : Math.max(370,ch/Math.min(1.22,cw/335,ch/300)*1.51);
      if(!paint||lessonMode){m3.focus(x,y+(target?12:-13),Math.min(m3.maxD,dist));m3.place();}
      else m3.glide(x,y+(target?12:-13),Math.min(m3.maxD,dist));
    } else {
      const k=Math.max(minK,Math.min(1.86,cw/(Math.abs(b.x-a.x)+(target?195:320)),ch/(Math.abs(b.y-a.y)+(target?190:300))));
      if(paint&&!lessonMode)return flatGlide(x,y,k);
      cancelFlat();view.k=k;view.x=cw/2-x*k;view.y=ch/2-y*k;clamp();
    }
    if(paint)draw();
  }
  function chartView(){
    W.guideFeature=null;
    if(is3d()){m3.glide(615,357,Math.min(m3.worldD,Math.max(1930,1.6*1460*ch/cw)));m3.place();return;}
    flatGlide(615,357,Math.min(cw/1460,Math.max(ch-90,100)/1020));
  }
  function survey(on){
    if($('game').classList.contains('charted')===on)return;
    W.guideFeature=null;$('game').classList.toggle('charted',on);resize();legend();
  }
  // One continuous board. On devices without WebGL the same controls and
  // geographic annotations use the canvas renderer.
  function troopControls(max){
    const label=t('send',num(sendN),num(max));
    const slider='<input aria-label="'+t('troopTitle')+'" type="range" id="slider" min="1" step="1" max="'+Math.ceil(max)+'" value="'+Math.ceil(sendN)+'">';
    if(!campaign)return '<div class="send"><span>'+label+'</span>'+slider+'<small id="left"></small></div>';
    const step=(delta,key,symbol)=>'<button type="button" class="troopStep" data-act="troopStep" data-v="'+delta+'" aria-label="'+t(key)+'">'+symbol+'</button>';
    return '<div class="send troopControl"><button class="pickAmount" data-act="troopPicker" aria-haspopup="dialog">'+label+' ▾</button>'+
      '<small id="left" aria-live="polite"></small><div class="troopSteps">'+step(-1,'removeTroops','−')+slider+step(1,'addTroops','+')+'</div></div>';
  }
  function setTroops(value){
    const slider=$('slider');
    if(!slider||!target||!Number.isInteger(value))return;
    sendN=Math.max(1,Math.min(value,game.maxSend(sel,target)));
    slider.value=Math.ceil(sendN);odds();
  }
  const gatherLabel=()=>lang('Gather troops','병력 집결');
  function gatherButton(){
    if(!campaign||lessonMode||!game.owns(game.s.player,sel))return '';
    const max=game.gatherPlan(sel,Infinity,target).max;
    return max?gameBtn('gather',gatherLabel()+' · +'+num(max),'btn gatherBtn','aria-haspopup="dialog"'):'';
  }
  function gatherTroops(state){
    const s=game.s,me=s.player,max=game.gatherPlan(sel,Infinity,target).max,ready=game.maxSend(sel);
    const foe=target&&!game.owns(me,target);
    // Calculate the attack preview on a copy so Back never changes the board.
    const trial=foe?new W.Game(scn,me,JSON.parse(JSON.stringify(s)),()=>.5):null;
    const oddsAfter=n=>{
      const p=trial.s.prov[sel];
      p.troops=s.prov[sel].troops+n;p.ready=game.rests()?p.troops:s.prov[sel].ready+n;   // resting troops are all ready by next season
      return trial.forecast(sel,target,trial.maxSend(sel,target));
    };
    let n=Math.min(max,5);
    if(foe&&W.captureChance(oddsAfter(max))>=.85){
      n=1;while(n<max&&W.captureChance(oddsAfter(n))<.85)n=Math.min(max,n+1);
    }
    if(state)n=state.n;
    const step=(delta,key,symbol)=>'<button type="button" class="navKey" data-step="'+delta+'" aria-label="'+t(key)+'">'+symbol+'</button>';
    modal('<section class="gather"><header><h2>'+gatherLabel()+'</h2>'+gameBtn('close',W.nav.back())+'</header>'+
      '<p>'+lang('Total army','총병력')+' · '+num(game.troops(me))+'</p>'+
      '<h3>'+annotated(game.P[sel])+'</h3><div id="gatherPreview" aria-live="polite"></div>'+
      '<div class="gatherSteps">'+step(-1,'removeTroops','−')+
      '<input type="range" min="1" max="'+Math.ceil(max)+'" step="1" value="'+Math.ceil(n)+'" id="gatherRange" aria-label="'+gatherLabel()+'">'+
      step(1,'addTroops','+')+'<button type="button" class="navKey" data-step="'+max+'">'+lang('Max','최대')+'</button>'+'</div>'+
      gameBtn('gatherNow','','btn gold')+
      '<p>'+lang('Each city keeps at least 1,000 guards. Officers stay in place.','각 성에 최소 1,000명의 수비대가 남습니다. 장수는 이동하지 않습니다.')+'</p>'+
      '<table><thead><tr><th>'+lang('From','출발지')+'</th><th>'+lang('Send','이동')+'</th><th>'+lang('Left','잔류')+'</th></tr></thead><tbody></tbody></table></section>');
    const range=$('gatherRange'),box=$('box');
    function preview(){
      n=Math.min(max,Number(range.value));
      const plan=game.gatherPlan(sel,n,target);
      range.setAttribute('aria-valuetext',num(n));
      const rest=game.rests();
      const report=rest?lang('Ready to march next season','다음 계절 출전 가능')+' · <b>'+num(Math.max(0,s.prov[sel].troops+n-1))+'</b><br><small>'+lang('They defend at once. Troops that arrive this season cannot attack until the next.','도착한 병력은 바로 수비합니다. 공격은 다음 계절부터 할 수 있습니다.')+'</small>':
        lang('Ready to march','출전 가능')+' · '+num(ready)+' → <b>'+num(Math.max(0,Math.min(s.prov[sel].ready+n,s.prov[sel].troops+n-1)))+'</b>';
      $('gatherPreview').innerHTML=report+(foe?'<br>'+(rest?lang('Next season','다음 계절')+' · ':'')+t('base')+' · '+annotated(game.P[target])+' · '+(game.report(target).exact?'':lang('about ','약 '))+campaign.chance(oddsAfter(n)):'');
      box.querySelector('[data-act=gatherNow]').textContent=lang('Gather '+num(n)+' troops',num(n)+' 집결');
      box.querySelector('tbody').innerHTML=plan.orders.map(o=>'<tr><td>'+annotated(game.P[o.from])+
        (o.front?'<small>'+lang('Border','접경지')+'</small>':'')+'</td><td>'+num(o.n)+'</td><td>'+num(o.left)+'</td></tr>').join('');
      for(const b of box.querySelectorAll('[data-step]'))b.disabled=+b.dataset.step<0?n===1:n===max;
    }
    for(const b of box.querySelectorAll('[data-step]'))b.onclick=()=>{range.value=Math.ceil(n)+Math.ceil(Number(b.dataset.step));preview();};
    range.oninput=preview;
    box.readSheet=()=>({n});
    preview();
  }
  function troopPicker(){
    if(!sel||!target)return;
    const p=game.s.prov[sel],max=game.maxSend(sel,target);
    const amounts=Array.from({length:Math.ceil(max)},(_,i)=>'<button class="btn" data-act="troopSet" data-v="'+(i+1)+'" aria-pressed="'+(i+1===Math.ceil(sendN))+'">'+num(Math.min(max,i+1))+'</button>').join('');
    const why=p.ready<p.troops-1?t('waitSeason',num(p.ready)):t('stayGuard');
    modal('<div class="troopPicker"><header><h2>'+t('troopTitle')+'</h2><button class="btn" data-act="close">'+t('cancel')+'</button></header>'+
      '<div>'+annotated(game.P[sel])+' → '+annotated(game.P[target])+'</div><p>'+t('canSend',num(max),num(p.troops))+' '+why+'</p>'+
      (gatherButton()||(campaign&&!lessonMode?'<p>'+lang('Total army','총병력')+' · '+num(game.troops(game.s.player))+'<br>'+
        lang('No reinforcements are ready along friendly roads. Recruit here or wait until next season.','아군 도로를 통해 모을 수 있는 병력이 없습니다. 이곳에서 징병하거나 다음 계절까지 기다리세요.')+'</p>':''))+
      '<div class="troopList">'+amounts+'</div></div>');
    $('box').querySelector('.troopList [aria-pressed=true]')?.focus({preventScroll:true});
  }
  // Why the army is not larger, and who will help the defenders.
  function limitNote(max){
    if(!game.guile())return '';
    const lead=game.gensAt(sel,game.s.player),free=game.maxSend(sel),help=game.relief(target,sel,x=>game.known(x));
    const cap=free>max+.5?(lead.length?lang(lead.map(annotated).join(', ')+' can lead '+num(max)+' in one attack. Bring more officers here to send more.',lead.map(annotated).join(', ')+' 휘하로는 한 번에 '+num(max)+'까지 공격할 수 있습니다. 장수를 더 모으면 늘어납니다.'):
      lang('Without an officer only '+num(max)+' can attack. March a general here to send more.','장수가 없으면 '+num(max)+'까지만 공격할 수 있습니다. 장수를 이곳으로 보내면 늘어납니다.')):'';
    const aid=help>=.5?lang('Neighbouring cities would send the defenders about '+num(Math.round(help))+'.','이웃한 성이 수비군에 약 '+num(Math.round(help))+'을 보탤 것입니다.'):'';
    return cap||aid?'<p class="hint limits">'+[cap,aid].filter(Boolean).join(' ')+'</p>':'';
  }
  function orderInfo() {
    const s=game.s, defender=s.prov[target], foe=defender.owner!==s.player, max=game.maxSend(sel,target);
    const plan=game.planBonus(sel,target), p=game.P[target], f=game.F[defender.owner];
    const cap=s.fac[f.id].capital===target;
    sendN=Math.max(1,Math.min(sendN,max));
    const side=(fac,name,label,value)=>'<div class="force">'+(campaign&&foe?
      '<div class="officerFace" id="'+label+'Face"></div>':W.insignia(fac))+
      '<span><small>'+nm(fac)+' · '+t(label)+'</small><b>'+annotated(name)+'</b>'+
      (campaign&&foe?'<span class="fieldName" id="'+label+'Name"></span>':'')+'</span>'+value+'</div>';
    return '<div class="routeHead"><div class="eyebrow">'+icon(foe?'attack':'arrow')+t(foe?'attack':'march')+
      '</div><h3>'+annotated(p)+'</h3><small>'+esc(W.tx(game.terrain[p.terrain||'plain'].name))+
      (cap?t('capital'):'')+' · '+t('defence',(game.defMult(target)*game.rules.homeGround).toFixed(2))+'</small></div>'+
      '<div class="forces">'+side(game.F[s.player],game.P[sel],'fieldArmy',campaign?'<button class="pickCommit" data-act="troopPicker" aria-haspopup="dialog"><strong id="commit"></strong></button>':'<strong id="commit"></strong>')+
      side(f,p,'homeGuard','<strong>'+force(target)+'</strong>')+'</div>'+
      troopControls(max)+marchButtons()+
      (foe?'<div class="forecast"><div class="territories"><strong id="odds"></strong><b id="ratio"></b></div>'+
        '<div class="meter"><i id="balance"></i></div>'+
        (plan.a>1?'<small>'+t(game.plan())+' +25%</small>':'')+'</div>':'')+
      (foe&&campaign?
      '<div class="choices"><button class="btn gold" data-act="go">'+t('mapHit')+'</button>'+
      '<button class="btn fieldLead" data-act="lead">'+icon('attack')+t('fieldHit')+'</button></div>'+
      '<button class="rewardInfo" data-act="fieldRules">'+t('fieldBonus')+' <i>?</i></button>':
      '<div class="row deploy"><button class="btn '+(foe?'red':'gold')+'" data-act="go">'+icon(foe?'attack':'arrow')+t(foe?'toBattle':'march')+
        '</button></div>')+
      (foe?reportLine(target):'')+
      (foe&&campaign&&!lessonMode?W.riverOption(game,sel,target):'')+
      gatherButton()+(foe?limitNote(max):'')+
      '<aside id="scoutLine" aria-live="polite"></aside>'+
      '<p id="leads" class="hint"></p><small>'+t('income',p.income)+'</small>'+
      game.gensAt(target).map(g=>genLine(g)).join('');
  }
  function battleReport(ev){
    const win=ev.kind==='win', L=W.local, city=annotated(game.P[ev.to]), back=annotated(game.P[ev.from]);
    const total=ev.n-ev.aLoss;
    const head=win?L('You took ','점령 성공 · ','攻下','占領 · ')+city:city+L(' held out',' 방어 성공','守住了','は陥落せず');
    const troops=win?L(num(total)+' troops now guard '+city+'.',city+' 주둔 병력 '+num(total),'駐軍 '+num(total),'守備兵 '+num(total)):
      total?L(num(total)+' retreated to '+back+'.',back+' 퇴각 병력 '+num(total),'撤回'+back+'的部隊 '+num(total),back+'へ撤退 '+num(total)):
      L('No troops returned to ','복귀 병력 없음 · ','沒有部隊返回','帰還兵なし · ')+back;
    const bonus=(ev.reward||0)+ev.goalsGold;
    const reward=bonus?'<div class="spoils">+'+bonus+L(' gold',' 금',' 金',' 金')+' · '+
      [ev.reward?L('Field','야전','野戰','野戦')+' +'+ev.reward:'',ev.goalsGold?L('Goal','목표','目標','目標')+' +'+ev.goalsGold:''].filter(Boolean).join(' / ')+'</div>':'';
    const options=game.owned(game.s.player).filter(id=>game.maxSend(id)>0&&game.adj[id].some(n=>!game.pact(game.s.player,game.s.prov[n].owner))).sort((a,b)=>game.maxSend(b)-game.maxSend(a));
    const next=game.secured()?null:options[0];
    const action=next?'<button class="btn gold" data-act="nextReady" data-v="'+next+'">'+L('Orders at ','명령 · ','下令 · ','命令 · ')+annotated(game.P[next])+'</button>':
      '<button class="btn gold" data-act="end">'+t('end')+'</button>';
    const advice=game.secured()?W.securedRule():next?L(num(game.maxSend(next))+' ready at '+annotated(game.P[next])+'.',annotated(game.P[next])+' 출전 가능 '+num(game.maxSend(next)),annotated(game.P[next])+' 可出征 '+num(game.maxSend(next)),annotated(game.P[next])+' 出陣可能 '+num(game.maxSend(next))):
      L('End the turn to ready your troops.','턴을 종료하면 병력이 준비됩니다.','結束回合即可整軍。','ターンを終えて兵を整えよう。');
    return '<section class="battleReport" role="status"><div class="cityCard" style="--ink:'+game.F[win?ev.att:ev.def].color+'">'+
      portraitLink(campaign.leader(game,ev.city),game.F[game.s.player])+'<div><h3>'+head+'</h3><div class="meta">'+troops+'</div></div></div>'+
      '<div class="losses"><span>'+L('Your losses','아군 손실','我軍損失','自軍の損失')+'<b>'+num(ev.aLoss)+'</b></span><span>'+L('Enemy losses','적군 손실','敵軍損失','敵軍の損失')+'<b>'+num(ev.dLoss)+'</b></span></div>'+
      (ev.review?.report&&!ev.review.report.exact?'<p class="report">'+W.reportCheck(ev.review.report,ev.was)+'</p>':'')+(ev.loot?'<div class="spoils">+'+ev.loot+L(' gold plundered',' 금 약탈',' 金',' 金')+'</div>':'')+
      reward+gameBtn('recapStage',lang('Battle review','전투 분석'),'btn reviewLink')+missionLine()+'<p>'+advice+'</p><div class="reportActions">'+action+
      '<button class="btn" data-act="review">'+L('View city','도시 보기','查看城池','都市を見る')+'</button></div></section>';
  }
  function clearReport(){
    if(game?.s.debrief){delete game.s.debrief;save();}
  }
  function orders() {
    const s = game.s, me = s.player, F = s.fac[me];
    const tools=boardOnly?'':gameBtn(target?'cancel':'overview',W.nav.back(),'navKey navBack');
    let h=tools?'<div class="provinceTools">'+tools+'</div>':'';
    if (target) return h + orderInfo();
    if(campaign&&s.debrief?.city===sel)return h+battleReport(s.debrief);
    h += campaign?cityCard()+'<div class="missionRow">'+missionLine()+'</div>'+questLine():provInfo(sel, true);
    // Give orders before asking a player to manage the city's defences.
    if(campaign&&s.prov[sel].owner===me)h+=routes()+gatherButton();
    if(campaign&&!lessonMode){
      const form=W.cityForm(game.P[sel],game.year()),place=W.placeNote(sel,game.year());
      h+='<details class="cityPlan"><summary>'+esc(lang(...(place&&!place.early?place.title:form.title)))+
        '</summary>'+(place&&!place.early?'<p>'+esc(lang(...place.note))+'</p>':'')+'<p>'+esc(lang(...form.note))+'</p></details>';
    }
    const theirs=s.prov[sel].owner!==me;
    if(campaign&&!theirs)h+=reportLine(sel);
    if(campaign&&!lessonMode&&!s.over){
      if(theirs)h+=attackFrom(sel);
      else if(tried?.from===sel){const no=barred(sel,tried.to);if(no)h+=noWay(no.text,no.side?treatyBtn(no.side):'');}
    }
    if(campaign&&theirs)h+=reportLine(sel);
    if (s.prov[sel].owner === me) {
      h+=bannerCard(sel);
      if(campaign&&!lessonMode&&game.s.acts?.at(-1)?.turn!==s.turn)h+=advisory();
      const m = game.recruitMax(me), c = game.rules.recruitCost;
      if(campaign&&!lessonMode)h+=gameBtn('guardCity',game.fed(sel)?lang('Reinforce · Grain delivered','지원 · 군량 도착'):lang('Defend · Grain & troops','수비 · 군량과 지원군'),'btn cityWatch');
      h += (campaign?'':routes()) + '<div class="row raise"><button class="btn" data-act="rec" data-v="1"' + (m < 1 ? ' disabled' : '') + '>' + t('raise1', c) + '</button>' +
        '<button class="btn" data-act="rec" data-v="5"' + (m < 5 ? ' disabled' : '') + '>' + t('raise5', c*5) + '</button></div>' +
        (game.hireMax(me) >= 1 ? '<div class="row raise">' + [1, 5].filter(k => k === 1 || game.hireMax(me) >= k).map(k => '<button class="btn" data-act="hire" data-v="' + k + '">' +
          lang('Hire ' + k + ',000 mercenaries (' + k * game.rules.hireCost + ' gold)', '용병 ' + k + ',000명 고용 (금 ' + k * game.rules.hireCost + ')') + '</button>').join('') + '</div>' +
          '<p class="hint">' + lang('Your land can feed no more troops. Mercenaries cost double, up to half as many again.', '영토가 더 많은 병력을 먹일 수 없습니다. 용병은 값이 두 배이며, 군량 한도의 절반만큼 더 둘 수 있습니다.') + '</p>' : '') +
        '<p class="hint">' + t(game.maxSend(sel)?'train':campaign&&s.prov[sel].troops===1?'stayGuard':'hintSpent') + (m < 1 ? t(F.gold < c ? 'noGold' : 'noFood') : '') + '</p>';
    } else if (!game.secured()&&game.F[s.prov[sel].owner].neutral && game.touches(me, sel)) {
      const c = game.tributeCost(me, sel);
      h += '<button class="btn" data-act="tribute" data-v="' + sel + '"' + (F.gold < c ? ' disabled' : '') + '>' + t('tributeBtn', c) + '</button>';
    }
    return h + game.gensAt(sel).map(g => genLine(g)).join('');
  }
  function refresh(paint=true) {
    if (!game) return;
    legend();
    if(!sel||target||busy)street.setView(game,null);
    const s = game.s, me = s.player, F = s.fac[me];
    $('tSide').querySelector('i,.factionMark').outerHTML=W.factionMark(game.F[me]);
    $('tMe').textContent = me==='lord'?lang('You','나'):W.kingdomName(game.F[me].name,true); $('tSide').style.setProperty('--c', game.F[me].color); $('tSide').dataset.act = 'side'; $('tSide').dataset.v = me;
    const years=Math.floor(s.turn/4),months=(s.turn%4)*3;
    const elapsed=W.say(years+'y '+months+'mo',years+'년 '+months+'개월');
    const timeLabel=W.say(years+' year'+(years===1?'':'s')+' and '+months+' months elapsed',elapsed+' 경과');
    $('tDate').innerHTML='<span>'+esc(game.date())+'</span><small id="elapsed" aria-label="'+timeLabel+'">'+'+'+elapsed+'<span>'+W.say(' elapsed',' 경과')+'</span></small>';
    $('tSide').title=timeLabel;
    $('tGold').textContent = F.gold; $('tInc').textContent = t('perSeason', game.income(me)); $('tArmy').textContent = W.shortArmy(game.troops(me)); $('tArmy').title=num(game.troops(me)); $('tCap').textContent = '/ ' + W.shortArmy(game.supply(me));
    if (lastGold !== null && lastGold !== F.gold) { const g = $('tGold'); g.classList.remove('bump'); void g.offsetWidth; g.classList.add('bump'); } lastGold = F.gold;
    $('endBtn').disabled = !!s.over;
    $('endBtn').title=game.date()+' → '+game.date(s.turn+1)+' · '+seasonEnd();
    let h = '';
    if (s.over) h = '<h3>' + t(s.over.won ? 'victory' : 'defeat') + ' · ' + t('scoreT', game.score()) + ' · ' + rank() + '</h3><div class="meta">' + esc(game.text(s.over.m)) + (scn.history ? '<br><small>' + fill(scn.history) + '</small>' : '') + '</div><div class="row"><button class="btn gold" data-act="again">' + t('again') + '</button><button class="btn plain" data-act="home">' + t('wars') + '</button></div>';
    else if (pendCard >= 0) {
      const c = s.hand[pendCard];
      h = '<h3>' + t('c_' + c) + '</h3><p class="hint">' + t('pickTarget', t('d_' + c)) + '</p><button class="btn plain" data-act="cardno">' + t('cancel') + '</button>';
    } else h = sel ? orders() : fieldReports();
    $('panel').classList.toggle('marchOrders',!!target&&!s.over);
    $('panel').scrollTop = 0;
    $('panel').innerHTML = h;W.markNames($('panel'));
    if (target && !s.over && $('slider')) {
      const sl=$('slider');
      sl.oninput=()=>setTroops(+sl.value);
      sl.onchange=()=>{if(+sl.value!==sendN)setTroops(+sl.value);};
      odds();
    }
    if(paint)draw();
  }
  function odds() {
    if($('scoutLine')){
      $('scoutLine').innerHTML='<strong>'+lang('Scout report','정찰 보고')+'</strong> '+scoutLine();
    }
    $('left').textContent = t('remaining',num(game.s.prov[sel].troops-sendN));
    const gs = game.gensAt(sel,game.s.player);
    $('leads').innerHTML = !gs.length ? '' : game.rides(sel,sendN) ?
      t('leaders') + ' · ' + gs.map(annotated).join(', ') : t('stay',num(Math.ceil(game.s.prov[sel].troops/2)));
    W.markNames($('leads'));
    $('commit').textContent=num(sendN);
    if(campaign){
      const max=game.maxSend(sel,target),sl=$('slider');
      sl.disabled=max<=1;sl.setAttribute('aria-valuetext',num(sendN));
      sl.style.setProperty('--fraction',((Math.ceil(sendN)-1)/Math.max(1,Math.ceil(max)-1))*100+'%');
      $('panel').querySelector('.pickCommit').setAttribute('aria-label',t('troopTitle')+' · '+num(sendN));
      for(const preset of $('panel').querySelectorAll('.amountKey')){
        preset.setAttribute('aria-pressed',String(+preset.dataset.v===Math.ceil(sendN)));
      }
      marchPreview();
      for(const step of $('panel').querySelectorAll('.troopStep'))step.disabled=step.dataset.v==='1'?sendN>=max:sendN<=1;
    }
    $('sendN').textContent = num(sendN); const o = $('odds'); if (!o) return;
    const r = game.forecast(sel, target, sendN), w = oddsWord(r);
    if(campaign){
      for(const [id,city,n] of [['fieldArmy',sel,sendN],['homeGuard',target,null]]){
        const g=campaign.leader(game,city,n);
        const el=$(id+'Face');
        el.innerHTML=portraitLink(g,game.F[game.s.prov[city].owner]);
        const title=el.title=g?W.nm(g):t('captain');
        $(id+'Name').textContent=title; W.markNames($(id+'Name'));
        el.setAttribute('aria-label',el.title);
      }
    }
    if(!campaign)$('ratio').textContent=t('boost') + ' ×' + r.toFixed(2);
    $('balance').style.width = 100*r/(1+r) + '%'; o.textContent = t(w[0]); o.style.color = w[1];
    if(campaign){
      o.textContent=game.report(target).exact?lang('Map odds','지도 승률'):lang('Map odds · Estimate','지도 승률 · 추정');
      $('ratio').textContent=chanceOf(sel,target,sendN);
      const range=game.outlook(sel,target,sendN);
      const lo=100*W.captureChance(range.low),hi=100*W.captureChance(range.high);
      $('balance').style.width=lo+'%';
      $('balance').parentElement.style.setProperty('--upper',hi+'%');
      const alert=r<.3;   // too few even for a well-fought battle
      const row=$('panel').querySelector('.rewardInfo');
      row.firstChild.textContent=t(alert?'noChance':'fieldBonus')+' ';
      row.classList.toggle('alert',alert);
    }
  }
  let toastT = 0;
  function toast(x) { const e = $('toast'); e.textContent = x; W.markNames(e); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), campaign?3600:2800); }
  // Keep the route, not a copy of the campaign. Redraw each parent with the
  // current language and data, then restore its focus and scroll position.
  let sheetPath=[],drawingSheet=false;
  function rememberSheet(){
    const page=sheetPath.at(-1);
    if(!page)return;
    page.scroll=$('box').scrollTop;
    page.focus=document.activeElement?.dataset.act;
    page.open=[...$('box').querySelectorAll('details')].map(el=>el.open);
    page.state=$('box').readSheet?.();
  }
  function drawSheet(){
    const page=sheetPath.at(-1);
    drawingSheet=true;
    try{page.draw(page.state);}finally{drawingSheet=false;}
    $('box').querySelectorAll('details').forEach((el,i)=>{el.open=!!page.open?.[i];});
    $('box').scrollTop=page.scroll||0;
    if(page.focus)$('box').querySelector('[data-act="'+page.focus+'"]')?.focus({preventScroll:true});
  }
  function redrawSheet(){rememberSheet();drawSheet();}
  function visit(draw){
    if(!$('modal').classList.contains('on'))sheetPath=[];
    rememberSheet();
    const opener=document.activeElement;
    sheetPath.push({draw,opener});
    drawSheet();
  }
  function route(a,v){
    const pages={
      menu:()=>menu(),settings:()=>menu('settings'),explore:()=>menu('explore'),
      quick:quickGuide,primer,officers:state=>officers(v,state),help:()=>help(v||zhWar),scout,offers,
      advisors:()=>modal('<h2>'+lang('Council','군사 회의')+' · '+game.date()+'</h2>'+gameBtn('close',W.nav.back())+advisory()),
      brief:()=>brief(false),who,goals,cards,log:()=>chronicle(game.s.log.slice(-60)),
      side:()=>modal('<h2>'+nm(game.F[v])+'</h2>'+sideCard(v,true)+gameBtn('close',W.nav.back())),
      fieldRules:()=>modal('<h2>'+t('fieldBtn')+'</h2><p>'+t('fieldInfo')+'</p>'+gameBtn('close',W.nav.back()))
    };
    if(!Object.hasOwn(pages,a))return false;
    visit(pages[a]);return true;
  }
  function modal(html) {
    if(!drawingSheet)sheetPath=[];
    const box = $('box'), dialog = $('modal');
    box.readSheet=null;
    box.innerHTML = html;
    const exits=box.querySelectorAll('[data-act="close"]');
    if(exits.length){
      const heading=box.querySelector('h2');
      let header=heading.closest('header');
      if(!header){
        header=document.createElement('header');heading.before(header);header.append(heading);
      }
      header.classList.add('sheetHead');
      if(box.querySelector('.menuSheet,.practiceMenu'))heading.insertAdjacentHTML('beforeend',W.nav.version());
      for(const button of exits)button.remove();
      header.insertAdjacentHTML('beforeend',(sheetPath.length&&!box.querySelector('.menuSheet.menu')&&!lessonMode?W.nav.menu():'')+gameBtn('close',W.nav.back(),'navKey navBack'));
    }
    if(!exits.length&&dialog.dataset.lock){
      // A turn decision must stay pending when the player changes the script.
      box.insertAdjacentHTML('afterbegin','<div class="decisionNav">'+W.nav.menu()+gameBtn('leaveDecision',W.nav.back(),'navKey navBack')+'</div>');
    }
    W.markNames(box); dialog.classList.add('on');
    const title = box.querySelector('h2'); if (title) title.id = 'dialogTitle';
    box.scrollTop = 0;
    box.focus({preventScroll:true});
  }
  function help(id) {
    const g = game || new W.Game(W.scenarios[id], null);
    modal('<h2>' + t('how') + '</h2><ul><li>' + ((game?g.s.path?.grand:grandChoice())?W.grandRule():t('h1', Math.ceil(g.ids.length * g.rules.winShare), g.ids.length)) + '</li><li>' + t('h2') + '</li><li>' + t('h3') + '</li><li>' + t('h4') + '</li><li>' + t('h5') + '</li><li>' + t('h8') + '</li><li>' + t('howLive') + '</li><li>' + t('h10') + '</li><li>' + t('h6') + '</li><li>' + t('h9') + '</li><li>' + t('h7') + '</li></ul><button class="btn gold" data-act="close">' + t('ok') + '</button>');
  }
  // This introduction always describes the historical founders. A later start
  // can have different rulers and a saved campaign may have changed owners.
  const primerTitle=()=>W.say('What were the Three Kingdoms?','삼국 시대란?');
  function primerButton(){
    return '<button class="primerLink" data-act="primer">'+primerTitle()+'</button>';
  }
  const museumLabel=()=>lang('Museum','박물관');
  const historyLabel=()=>lang('History','역사');
  function primer(){modal(historyArticle());}
  function historyArticle(){
    const data=W.scenarios['three-kingdoms'];
    const rulers=[
      ['wei','caocao','In the north, $ united rival armies. His son became the first emperor of {kingdom}.','북쪽을 통일한 $의 아들이 첫 황제가 되었어요.'],
      ['shu','liubei','In the southwest, $ built {kingdom} behind mountain passes and vowed to carry on the Han dynasty.','서남쪽에 나라를 세운 $의 꿈은 한 왕조를 잇는 것이었어요.'],
      ['wu','sunquan','In the southeast, $ ruled {kingdom}. His fleet guarded the great Yangtze River.','동남쪽을 다스린 $의 수군은 장강을 지켰어요.']
    ].map(([fid,gid,en,ko])=>{
      const f=data.factions.find(o=>o.id===fid),g=data.generals.find(o=>o.id===gid);
      const short=W.say(en,ko);
      const name=annotated(g),label=annotated(f);
      const sentence=short.replace('$',name).replace('{kingdom}',esc(W.nm(f))).replace('the Han dynasty','the '+W.historyName('han')+' dynasty');
      return '<div class="historyRow" style="--king:'+f.color+'">'+campaign.face(g,f)+'<div><h3>'+label+'</h3><p>'+sentence+'</p></div></div>';
    }).join('');
    const [intro,record,romance]=W.historyText();
    return '<article class="historyCard"><header><h2>'+primerTitle()+'</h2>'+gameBtn('close',W.nav.back())+'</header><p>'+intro+'</p>'+rulers+
      '<h3>'+lang('The history','역사서')+' · 三國志</h3><p>'+record+'</p><h3>'+lang('The novel','소설')+' · 三國演義</h3><p>'+romance+'</p></article>';
  }
  function guideLabel(){return W.say('Help','도움말');}
  function helpKey(){return '<button type="button" class="navKey helpKey" data-act="explore" aria-haspopup="dialog">'+guideLabel()+'</button>';}
  function menuArt(){
    const symbols={chart:'atlas',brief:'table',advisors:'people',offers:'feather',goals:'goals',who:'hold',navy:'ship',log:'scroll',recapStage:'replay',
      courier:'feather',instant:'attack',novel:'film',readBook:'book',explore:'help',help:'book',quick:'focus',
      officers:'people',primer:'scroll',river:'ship',roles:'hold',settings:'settings',home:'home'};
    for(const item of $('box').querySelectorAll('.menuContents [data-act],.menuContents a')){
      const mark=symbols[item.dataset.act]||(item.tagName==='A'?'cards':null);
      if(mark)item.insertAdjacentHTML('afterbegin',icon(item.getAttribute('href')==='gallery.html'?'museum':mark));
    }
  }
  W.openMenu=button=>{
    if($('modal').dataset.lock&&$('modal').classList.contains('on')){
      W.nav.menuList(button,[
        [lang('Story mode','이야기 모드'),()=>W.watchNovel(button)],
        [lang('Read the novel','원작 읽기'),()=>W.readChapter()],
        [lang('Main menu','메인 메뉴'),()=>{save();$('modal').dataset.lock='';$('modal').classList.remove('on');home();}]
      ]);
      return;
    }
    route('menu');
  };
  function menu(tab='menu'){
    const main=tab==='menu',guide=tab==='explore';
    const title=main?lang('Menu','메뉴'):guide?guideLabel():lang('Settings','설정');
    const group=(title,items)=>items?'<section><h4>'+title+'</h4><div class="menuItems">'+items+'</div></section>':'';
    const link=(href,label)=>'<a class="btn" href="'+href+'">'+label+'</a>';
    const instant=()=>gameBtn('instant',lang('Mini-games','미니 게임'));
    let page;
    if(main){
      // One list in three parts. What you play, what you follow or read, and what you look at.
      // A running campaign puts its own tools first. Rules live under Help, switches under Settings.
      const films=location.protocol!=='file:'?link('gallery.html#films',lang('Films','영상')):'';
      const campaignLinks=game?group(lang('This campaign','이번 캠페인'),
        gameBtn('chart',$('game').classList.contains('charted')?lang('Orders','명령'):lang('Full map','전체 지도'))+gameBtn('goals',lang('Goals','목표'))+
        gameBtn('brief',lang('Briefing','작전 개요'))+
        (!game.s.over&&!lessonMode?gameBtn('offers',lang('Negotiations','협상')):'')+
        gameBtn('who',t('who'))+gameBtn('navy',lang('River fleet','수군'))+
        gameBtn('log',lang('Turn history','진행 기록'))+
        (game.s.acts?.length?gameBtn('recapStage',lang('Recent orders','최근 명령')):'')):'';
      // The mini-games are no longer offered: the menu keeps the campaign's tutorial, the story and the library.
      const play=group(lang('Play','플레이'),W.fullGame?gameBtn('quick',lessonMode?lang('Quick rules','기본 규칙'):lang('Campaign tutorial','캠페인 튜토리얼')):riverButton());
      const story=group(lang('Story','이야기'),storyButton()+readButton()+gameBtn('officers',t('officers'))+gameBtn('primer',historyLabel()));
      // One door to the museum: its own tabs lead on to the opera art, the films and the game art.
      const library=group(lang('Library','자료실'),link('gallery.html',lang('Museum & opera art','박물관 · 경극 그림'))+films);
      page=campaignLinks+play+story+library+
        '<div class="menuItems utilities">'+gameBtn('explore',guideLabel())+gameBtn('settings',lang('Settings','설정'))+
          (game||scn?gameBtn('home',game&&!game.s.over?lang('Save & exit','저장 후 나가기'):lang('Main menu','메인 메뉴')):'')+'</div>';
    }else if(guide){
      // Help is the rules and nothing else. Everything you can open is in the menu.
      const factions= (game?.scn||W.scenarios[zhWar]).factions.map(f=>'<span>'+W.factionMark(f)+'<span class="placeName">'+esc(nm(f))+'</span></span>').join('');
      const rule=(head,body)=>'<div class="seasonRule"><b>'+head+'</b> '+body+'</div>';
      page='<div class="helpIntro"><h4>'+lang('City symbols','도시 기호')+'</h4><div>'+factions+'</div><p>'+
        lang('Pick a city with your symbol, then a connected city. March to an ally or attack a rival. End turn when you’re ready.',
          '내 세력 기호가 붙은 성을 고르고 길로 연결된 성을 누르세요. 아군에게 이동하거나 적을 공격하고 준비가 되면 턴을 끝내세요.')+'</p></div>'+
        rule(lang('Troops.','병력.'),lang('Numbers show thousands of troops. Your cities have underlined numbers. A “?” marks an estimate. Red warns of a possible attack. At least 1,000 must stay to guard a city.',
          '숫자는 천 명 단위의 병력입니다. 아군의 성에는 숫자 밑에 줄이 있습니다. “?”는 추정치이고, 빨간 숫자는 공격당할 수 있는 성입니다. 성마다 최소 천 명은 남아 지켜야 합니다.'))+
        rule(lang('Seasons.','계절.'),seasonRule()+' '+seasonEnd())+
        rule(lang('Deception.','속임수.'),lang('Up to three border cities can fly false banners. Many banners make a thin garrison look strong. Few banners bait a rival into an ambush. Cautious generals fear strength, bold ones charge at weakness and cunning ones are the hardest to fool. Each time you are caught, that kingdom grows warier.',
          '접경지의 성 세 곳까지 거짓 깃발을 세울 수 있습니다. 깃발이 많으면 약한 수비도 강해 보이고, 적으면 적을 매복으로 끌어들입니다. 신중한 장수는 강한 성을 두려워하고, 맹장은 약한 성에 달려들며, 지략가는 가장 속이기 어렵습니다. 들킬 때마다 그 나라는 더 조심스러워집니다.'))+
        rule(lang('Losses.','손실.'),lang('Rivals raid cities that look weak. A lost city costs a fifth of your gold, half for a capital, and generals in a badly outnumbered garrison may be captured. You can ransom them.',
          '적은 약해 보이는 성을 습격합니다. 성을 잃으면 금의 5분의 1(수도는 절반)을 빼앗기고, 병력이 크게 밀린 성의 장수는 사로잡힐 수 있습니다. 몸값을 내면 돌아옵니다.'))+
        rule(lang('Officers.','장수.'),lang('An attack can be only as large as its officers can lead: 15,000 without one, plus 5,000 for each officer and 4,000 for each of their attack stars.',
          '공격 병력은 장수가 이끌 수 있는 만큼입니다. 장수가 없으면 15,000명, 장수마다 5,000명, 공격 별 하나마다 4,000명이 늘어납니다.'))+
        rule(lang('Battles.','전투.'),lang('Resolve on map rolls the odds shown. Lead on field puts you in command of your companies, sometimes after a duel. Zoom out to give orders, or zoom all the way in to fight as your general. That battle decides the city. When a rival attacks, you can lead the defence too.',
          '지도에서 해결을 고르면 표시된 확률로 결정됩니다. 직접 출전하면 때로 일기토를 벌인 뒤 부대를 지휘합니다. 멀리서 보며 명령하고, 가까이 확대하면 장수로 직접 싸웁니다. 그 전투로 성의 주인이 정해집니다. 적이 쳐들어오면 수비도 직접 지휘할 수 있습니다.'))+
        group(lang('Learn more','더 알아보기'),gameBtn('help',lang('Campaign rules','캠페인 규칙'),'btn','data-v="'+zhWar+'"'));
    }else{
      page=group(lang('Language & names','언어와 이름'),W.nav.language()+W.nav.names(true))+
        (matchMedia('(prefers-reduced-motion: reduce)').matches?group(lang('Camera','카메라'),'<button class="btn" data-act="fly" data-v="'+(W.calm()?1:0)+'" aria-pressed="'+!W.calm()+'">'+(W.calm()?lang('Flights are off. Turn on','비행 장면 꺼짐 · 켜기'):lang('Flights are on. Turn off','비행 장면 켜짐 · 끄기'))+'</button>'):'')+
        group(lang('Sound','소리'),soundBtn());   // full screen is the icon at the top of the menu
    }
    modal('<h2>'+title+'</h2>'+(main?'<span class="menuScreen">'+W.screenButton()+'</span>':'')+gameBtn('close',W.nav.back())+'<section class="menuSheet '+tab+'"><div class="menuContents">'+page+'</div></section>');
    menuArt();
  }
  function campaignProgress(){
    const count=game.owned(game.s.player).length,goal=Math.ceil(game.ids.length*game.rules.grandShare);
    return '<div class="seasonProgress"><b>'+lang('Year '+(Math.floor(game.s.turn/4)+1)+' · '+game.date(),(Math.floor(game.s.turn/4)+1)+'년 차 · '+game.date())+'</b><b>'+count+' / '+goal+'</b></div>'+
      '<div class="meter"><i style="width:'+Math.min(100,100*count/goal)+'%"></i></div>';
  }
  function chronicle(list, title) {
    const rows = list.slice().reverse().map(e => '<li>'+W.factionMark(game.F[e.f]) + (title ? '' : '<small>' + game.date(e.t) + ':</small> ') + (e.kind === 'event' || e.kind === 'guile' ? '<b style="color:#ffe9a8">' + esc(game.text(e.m)) + '</b>' : esc(game.text(e.m))) + '</li>').join('');
    modal('<h2>' + (title || t('chronicle')) + '</h2>' + (title&&!game.plans().length?advisory():'')+(game.s.path?.grand?campaignProgress()+
      (title&&game.s.turn%4===0?'<p>'+lang('A year has passed. Resume here next time or plan the new year.','한 해를 마쳤습니다. 다음에 이어 하거나 새해를 준비하세요.')+'</p>'+gameBtn('home',lang('Save & exit','저장 후 나가기')):''):'')+(rows ? '<ul style="list-style:none;padding-left:0">' + rows + '</ul>' : '<p>' + t('quiet') + '</p>') + '<button class="btn gold" data-act="close">' + t('ok') + '</button>');
  }
  function rank() { const p = game.score(); return t(p >= 450 ? 'rank4' : p >= 300 ? 'rank3' : p >= 180 ? 'rank2' : p >= 90 ? 'rank1' : 'rank0'); }
  function goals() {
    modal('<h2>' + t('goalsT') + ' · ' + t('scoreT', game.score()) + '</h2>' + (game.s.path?.grand?'<p>'+W.grandRule()+'</p>'+campaignProgress():'') + game.s.goals.map(x => { const d = game.goalDef(x.id); return '<div class="side" style="--c:' + (x.done ? 'var(--jade)' : x.lost ? 'var(--line)' : 'var(--lamp)') + ';opacity:' + (x.lost ? .55 : 1) + '"><b style="font-size:15px">' + fill(d.text) + '</b><br><small>' + t('reward', d.reward) + (x.done ? ' · ' + t('gDone') : x.lost ? ' · ' + t('gLost') : '') + '</small></div>'; }).join('') +
      '<p><small>' + rank() + '</small></p><button class="btn gold" data-act="close">' + t('ok') + '</button>');
  }
  // A short film before the board. 0 is Tianshui (chapter 93), 1 is Jieting (chapter 95). It always ends by
  // itself, can be skipped, and never blocks the game if the picture cannot play.
  // A film that belongs to the campaign: a title card, the picture between black bars, then a fade to the board.
  // id 0 = the gate of Tianshui, 1 = the road to Jieting, null = the title card alone.
  function interlude(id, then, card) {
    const film = id != null && W.chapterText, text = film ? W.chapterText(id) : null, times = [[.26, 4], [4.28, 7.36], [7.68, 10.52], [10.91, 14.37]];
    const lines = text ? text.lines.map(x => W.nameText(x)) : [];
    if (id === 1) lines[3] = lang('Now the armies meet.', '이제 두 군대가 맞선다.');
    const plate = W.surfaces?.bastion?.src || 'media/Gate-Poster.jpg';
    const el = document.createElement('div'); el.id = 'interlude'; if (!film) el.className = 'cardOnly';
    el.innerHTML = '<div class="plate" style="background-image:url(' + plate + ')"></div>' +
      (film ? '<video playsinline webkit-playsinline preload="auto"></video><div class="filmTitle"><small>' + esc(text.label) + '</small><b>' + esc(W.nameText(text.title)) + '</b></div><p class="filmLine" role="status"></p>' : '') +
      (card ? '<div class="filmCard"><small>' + esc(card[0]) + '</small><b>' + esc(card[1]) + '</b><i></i><span>' + esc(card[2]) + '</span></div>' : '') +
      '<span class="bar top"></span><span class="bar bottom"></span><button type="button">' + lang('Skip', '건너뛰기') + ' ›</button>';
    document.body.append(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    const v = el.querySelector('video'), line = el.querySelector('.filmLine'); let done = false, voice = null, guard = 0, rolling = false, wait = 0;
    const end = () => {
      if (done) return; done = true; clearTimeout(guard); clearTimeout(wait); voice?.pause(); v?.pause();
      try { then(); } finally { el.classList.remove('in'); el.classList.add('out'); setTimeout(() => { if (v) { v.removeAttribute('src'); v.load(); } el.remove(); }, 900); }
    };
    const roll = () => {
      if (rolling || done) return; rolling = true; clearTimeout(wait); if (!film) return end();
      el.classList.add('rolling');
      guard = setTimeout(() => { if (v.readyState < 2 || v.currentTime === 0) end(); }, 9000);
      v.play().catch(end);
    };
    if (film) {
      v.ontimeupdate = () => { const i = times.findIndex(([a, b]) => v.currentTime >= a && v.currentTime < b), say = i < 0 ? '' : lines[i]; if (line.textContent !== say) { line.textContent = say; line.classList.toggle('on', !!say); } };
      v.onplaying = () => { if (W.sound && W.filmTracks && !voice) { voice = new Audio(W.filmTracks[id]); voice.volume = .84; voice.play().catch(() => {}); } };
      v.onended = () => setTimeout(end, 700); v.onerror = end; v.muted = true;
      v.src = document.getElementById(id ? 'crossingMotion' : 'gateMotion')?.content || ['media/Tianshui-Intro.mp4', 'media/Jieting-Intro.mp4'][id];
    }
    el.querySelector('button').onclick = e => { e.stopPropagation(); end(); };
    el.onclick = () => { if (!rolling) roll(); };   // a tap moves on from the title card
    if (card) wait = setTimeout(roll, film ? 3400 : 4200); else roll();
  }
  function cards() {
    const h = game.s.hand;
    // A stratagem that needs a city offers its possible cities right here, each with what it would do,
    // so there is no hunting on the map and no silent miss. One with nowhere to go says why.
    const me = game.s.player;
    const where = c => game.ids.filter(id => game.cardFits(c, id));
    const effect = (c, id) => { const p = game.s.prov[id];
      return c === 'rumour' ? !game.report(id).exact ? force(id) + ' → −25%' : num(p.troops) + ' → ' + num(p.troops - Math.max(1, Math.round(p.troops * 0.25))) :
        c === 'levy' ? num(p.troops) + ' → ' + num(p.troops + 3) :
        c === 'march' ? lang('ready ', '출전 가능 ') + num(p.ready) + ' → ' + num(p.troops) :
        c === 'discord' ? (game.gensAt(id).filter(g => g.loyal < 5).length ? game.gensAt(id).filter(g => g.loyal < 5).map(g => W.nm(g)).join(', ') : lang('no general to turn', '흔들 장수 없음')) :
        num(p.troops) + lang(' troops', ''); };
    const none = c => W.CARDS[c] === 'foe' ? lang('No enemy city borders yours right now (a kingdom you have a truce with does not count).', '지금은 내 영토와 맞닿은 적의 성이 없습니다. 휴전 중인 나라는 대상이 아닙니다.') : lang('You hold no city to use this on.', '사용할 내 성이 없습니다.');
    const row = (c, i) => { const kind = W.CARDS[c], spots = kind ? where(c) : [];
      const head = '<div><b>' + t('c_' + c) + '</b><br><small>' + t('d_' + c) + '</small></div>';
      if (!kind) return '<div class="card2">' + head + '<button class="btn gold" data-act="card" data-v="' + i + '">' + t('useCard') + '</button></div>';
      if (!spots.length) return '<div class="card2 idle">' + head + '<small class="cardWhy">' + none(c) + '</small></div>';
      return '<div class="card2 aimed">' + head + '<small class="cardWhy">' + (kind === 'foe' ? lang('Choose the enemy city:', '적의 성을 고르세요:') : lang('Choose your city:', '내 성을 고르세요:')) + '</small><div class="cardSpots">' +
        spots.map(id => '<button class="btn" data-act="cardAt" data-v="' + i + ':' + id + '"><b>' + esc(nm(game.P[id])) + '</b><small>' + effect(c, id) + '</small></button>').join('') + '</div></div>'; };
    modal('<h2>' + t('cardsT') + '</h2>' + (h.length ? h.map(row).join('') : '<p>' + t('noCards') + '</p>') +
      '<button class="btn plain" data-act="close">' + t('ok') + '</button>');
  }
  const theatre = html => {
    $('box').classList.add('combat');
    $('box').innerHTML = html;
    $('box').querySelector('h2').id = 'dialogTitle';
    $('modal').classList.add('on');
    $('box').focus({preventScroll:true});
  };
  function battle(b, then, campaign=game) {
    if((b.campaignField||b.defence)&&W.WingView&&!b.quickBattle)return openField(b,then);
    W.play('battle'); busy = false;
    if(b.campaignField)document.body.classList.add('episode','onField');
    if (m3) m3.stop();
    fight = new W.Combat(campaign, b, then, theatre, soundBtn);
  }
  // A battle you lead yourself: perhaps a duel, then the open field.
  function openField(b, then) {
    W.play('battle'); busy = false; if (m3) m3.stop();
    document.body.classList.add('episode','onField');
    // One field from any height. A device that cannot draw it in three dimensions gets the older view of three wings.
    const lines = () => {
      try { fight = new W.FrayView(game, b, then, theatre, soundBtn); }
      catch (err) { console.warn('The open field needs 3D', err); fight = new W.WingView(game, b, then, theatre, soundBtn); }
    };
    let mine = b.duel.A; const his = b.duel.D;
    // Single combat needs a champion on each side, and a general may refuse it.
    if (b.defence || mine === null || his === null) return lines();
    const g = i => game.s.gens[i], card = (i, f) => '<div>' + (campaign.face(g(i)) || W.insignia(game.F[f])) + '<b>' + annotated(g(i)) + '</b><small>' + t('gen', stars(g(i).atk), stars(g(i).def)) + '</small></div>';
    // You choose who rides out. The strongest is offered, but each general brings his own signature move.
    const paint = () => {
    const art = W.duelArt(g(mine)), wits = game.wits(g(his));
    $('modal').dataset.lock = '1';
    modal('<div class="challengeCard"><h2>' + lang('A challenge', '일기토 신청') + '</h2><p>' + lang(nm(g(his)) + ' rides out before ' + nm(game.P[b.to]) + ' and calls for single combat.', W.josa(nm(g(his)) + '{이/가}') + ' ' + nm(game.P[b.to]) + ' 앞으로 말을 몰고 나와 일기토를 청합니다.') + '</p>' +
      '<div class="versus">' + card(mine, b.att) + '<i>' + lang('vs', '대') + '</i>' + card(his, b.def) + '</div>' +
      (b.gA.length > 1 ? '<div class="champions" role="group" aria-label="' + lang('Who rides out?', '누가 나갈까요?') + '">' + b.gA.map(i => '<button class="btn" data-act="champion" data-v="' + i + '" aria-pressed="' + (i === mine) + '">' + esc(nm(g(i))) + '</button>').join('') + '</div>' : '') +
      '<p class="know"><b>' + annotated(g(his)) + ' · ' + witsWord(wits) + '</b><br>' + W.duelStyle(wits) + '</p><p class="know"><b>' + art.name + '</b><br>' + lang('Signature move: ', '필살기: ') + art.does + '<br>' + W.duelArmName(g(mine)) + '</p><div class="pair">' +
      '<button class="btn gold" data-act="duelYes">' + lang('Accept the duel', '일기토에 응한다') + '<small>' + lang('The winner’s army fights up to 25% stronger.', '이긴 쪽 군대가 최대 25% 강해집니다.') + '</small></button>' +
      '<button class="btn" data-act="duelNo">' + lang('Refuse and give battle', '거절하고 전투에 나선다') + '<small>' + lang('Your men lose a little heart: −5%.', '아군의 사기가 조금 떨어집니다. −5%') + '</small></button>' +
      '<button class="btn plain" data-act="duelBack">' + lang('Back to the map', '지도로 돌아가기') + '</button></div></div>');
    $('box').querySelector('.decisionNav')?.remove(); };
    paint();
    fight = { b, game, then, close() { $('modal').classList.remove('on'); $('modal').dataset.lock = ''; }, act(a, v) {
      if (a === 'champion' && b.gA.includes(+v)) { mine = b.duel.A = +v; paint(); $('box').querySelector('[data-act=champion][data-v="' + v + '"]')?.focus({ preventScroll: true }); }
      if (a === 'duelNo') { this.close(); b['mod' + (b.att === game.s.player ? 'A' : 'D')] *= 1 - W.wingRules.refuse; lines(); }
      if (a === 'duelYes') { this.close(); fight = new W.Combat(game, b, then, theatre, soundBtn); fight.onArmies = () => { fight.close(); lines(); }; }
    } };
  }
  // A rival is at one of your cities. Lead the defence, or leave it to the garrison and the odds.
  function atTheGates(b, then) {
    const p = game.power(b), r = p.a / p.d, garrison = () => then(game.assault(b.from, b.to, b.n));
    if (!campaign || !W.WingView || r > 3.2 || r < .4 || b.D < 1.5) return garrison();   // no contest either way
    busy = false; const who = game.reader(b.from), face = who && campaign.face(who), hold = campaign.chance(1 / r);
    $('modal').dataset.lock = '1'; W.play('drums');
    modal('<div class="challengeCard"><h2>' + lang(nm(game.P[b.to]) + ' is under attack', nm(game.P[b.to]) + ' 피습') + '</h2><div class="versus"><div>' + (face || W.insignia(game.F[b.att])) + '<b>' + (who ? annotated(who) : t('captain')) + '</b><small>' + num(b.n) + '</small></div><i>→</i><div>' +
      (campaign.face(campaign.leader(game, b.to)) || W.insignia(game.F[b.def])) + '<b>' + annotated(game.P[b.to]) + '</b><small>' + num(b.D) + (b.help >= .5 ? ' + ' + num(Math.round(b.help)) + lang(' help', ' 지원') : '') + '</small></div></div>' +
      (b.duped ? '<p>' + lang('He expects a weak garrison. Your men are waiting in ambush: +35%.', '적은 수비가 약하다고 믿고 있습니다. 매복한 아군이 35% 더 강하게 싸웁니다.') + '</p>' : '') +
      '<div class="pair"><button class="btn gold" data-act="defYes">' + lang('Lead the defence', '직접 수비를 지휘한다') + '<small>' + lang('Give the orders, or fight in person.', '명령을 내리거나 직접 싸웁니다.') + '</small></button>' +
      '<button class="btn" data-act="defNo">' + lang('Leave it to the garrison', '수비대에 맡긴다') + '<small>' + lang('About ' + hold + ' to hold.', '사수 확률 약 ' + hold) + '</small></button></div></div>');
    $('box').querySelector('.decisionNav')?.remove();
    fight = { b, game, then, close() { $('modal').classList.remove('on'); $('modal').dataset.lock = ''; }, act(a) {
      if (a === 'defNo') { this.close(); fight = null; garrison(); }
      if (a === 'defYes') { this.close(); b.defence = true; openField(b, then); }
    } };
  }
  /* after the other sides have moved: history's choices first, then offers, then the news of the season */
  function flow() {
    if (!game) return; const s = game.s; $('modal').dataset.lock = '';
    if (s.over) { $('modal').classList.remove('on'); return refresh(); }
    if (s.pending.length) {
      const e = game.EV[s.pending[0]]; $('modal').dataset.lock = '1';
      return modal('<h2>' + esc(game.date()) + ' · ' + fill(e.title) + '</h2>' + (e.text ? '<p>' + fill(e.text) + '</p>' : '') + e.options.map((o, k) =>
        '<p><button class="btn ' + (k ? '' : 'gold') + '" style="width:100%;text-align:left" data-act="opt" data-v="' + k + '">' + fill(o.label) + (k === (e.ai || 0) ? ' <small style="color:inherit;opacity:.8">(' + t('asHistory') + ')</small>' : '') + '</button></p>').join(''));
    }
    if (s.offers.length) {
      const o = s.offers[0]; $('modal').dataset.lock = '1';
      return modal('<h2>' + t('offerT', nm(game.F[o.from])) + '</h2><p>' + t('offerP', nm(game.F[o.from]), nm(game.F[o.against]), game.rules.pactTurns) + '</p><div class="row"><button class="btn gold" data-act="offer" data-v="y">' + t('accept') + '</button><button class="btn plain" data-act="offer" data-v="n">' + t('decline') + '</button></div>');
    }
    const me = 'f:' + s.player, news = s.log.slice(s.log.indexOf(newsFrom)+1).filter(x => x.kind !== 'battle' || x.m.indexOf(me) >= 0); newsFrom = s.log.at(-1);
    refresh();
    if ((news.length||game.s.path?.grand&&s.turn%4===0) && newsTitle){const title=newsTitle;$('modal').classList.remove('on');visit(()=>chronicle(news,title));}
    else if (game.plans().length) council(); else { $('modal').classList.remove('on'); if (newsTitle) toast(t('yourMove', game.date())); else if (campaign&&!lessonMode&&game.guile()&&!store.get('guileIntro')) visit(guileIntro); }
    newsTitle = '';
  }

  // The lesson borrows only the renderer. Keep the live Game object (including any
  // pending order) untouched. No demo actions go through the saving click handler.
  let lessonMode=null;
  function beginLesson(fromHome=false){
    if(lessonMode||!campaign||!game||busy||fight||$('modal').dataset.lock)return;
    if(!fromHome)rememberSheet();
    const priorPath=sheetPath;sheetPath=[];
    const keep={game,sel,target,sendN,pendCard,lastGold,view:{...view},scroll:$('panel').scrollTop,
      hide:W.hideMapLabels,charted:$('game').classList.contains('charted'),focus:document.activeElement,
      w:innerWidth,h:innerHeight,cam:is3d()?[m3.tx,m3.tz,m3.d]:null};
    const board=$('game'),panel=$('panel'),host=document.createElement('section');
    // Only the sample orders are read-only. Keep Menu and full screen usable.
    const lock=on=>{for(const id of ['tSide','endBtn','wrap'])$(id).inert=on;};
    $('modal').classList.remove('on');
    host.id='lesson';host.setAttribute('aria-label',W.watchTurn());board.append(host);
    board.classList.remove('charted');board.classList.add('teaching');lock(true);
    W.hideMapLabels=false;pendCard=-1;pts.clear();
    const lesson=W.firstTurn(W.scenarios[zhWar]);
    const trail=document.createElement('div');trail.id='lessonPath';board.append(trail);
    function stopMarch(){
      if(flash){cancelAnimationFrame(flash.frame);flash=null;}
      if(is3d()){
        m3.finish();m3.ownOv=null;m3.floats=[];m3.shake=0;
      }
    }
    function position(center=false){
      if(!lessonMode)return;
      resize(false);
      const [a,b]=lessonMode.camera;
      const x=sel,y=target;
      sel=a;target=a===b?null:b;
      focusRoute(false);sel=x;target=y;draw();
      if(lessonMode.guide){
        const point=id=>is3d()?m3.cityScreen(id):[view.x+view.k*game.P[id].x,view.y+view.k*game.P[id].y];
        W.lessonRoad(trail,point(a),point(b),game.P[a],game.P[b],cw,ch);
      }else trail.replaceChildren();
      const lit=panel.querySelector('.demoLit');
      if(center&&lit)panel.scrollTop=Math.max(0,panel.scrollTop+lit.getBoundingClientRect().top-panel.getBoundingClientRect().top-(panel.clientHeight-lit.offsetHeight)/2);
    }
    function present(f){
      stopMarch();
      lessonMode.camera=f.camera;lessonMode.guide=f.guide;W.hideMapLabels=!!f.guide;

      $('endBtn').classList.remove('demoLit');
      W.game=game=f.g;sel=f.city;target=f.to;sendN=f.n;
      refresh(false);
      const marker=document.querySelector('#game '+f.highlight);
      if(marker)marker.classList.add('demoLit');
      $('endBtn').inert=marker!==$('endBtn');
      for(const el of panel.querySelectorAll('button,a,input,select')){
        if(f.guide&&el.dataset.act==='route'&&el.dataset.v===f.guide[1])el.classList.add('practiceTarget');
        else if(el.dataset.act!=='officers'){
          el.setAttribute('aria-disabled','true');el.tabIndex=-1;
          if(el.matches('input,select'))el.disabled=true;
        }
      }
      position(true);
      if(f.event)showMarch(f.event);
    }
    // The orders remain a native scroll container, even when issuing orders
    // is disabled. Never re-center a step while someone is reading it.
    const browse=new AbortController();
    const hold=()=>lessonMode?.action('read');
    for(const k of ['pointerdown','wheel','keydown'])panel.addEventListener(k,hold,{passive:true,signal:browse.signal});
    function returnToGuide(){
      if(!priorPath.length)return;
      sheetPath=priorPath;drawSheet();
    }
    board.holdPicker=()=>{
      if(lessonMode.menu)return;
      lessonMode.action('menu');return ()=>lessonMode?.action('dismiss');
    };
    function leave(){
      delete board.holdPicker;
      browse.abort();
      stopMarch();lessonMode=null;board.inert=false;$('modal').classList.remove('on');lock(false);host.remove();trail.remove();board.classList.remove('teaching');
      $('endBtn').classList.remove('demoLit');
      board.classList.toggle('charted',keep.charted);
      W.game=game=keep.game;sel=keep.sel;target=keep.target;sendN=keep.sendN;
      pendCard=keep.pendCard;lastGold=keep.lastGold;view=keep.view;W.hideMapLabels=keep.hide;
      if(fromHome){panel.replaceChildren();home();return returnToGuide();}
      resize(false);refresh(false);
      if(keep.cam)m3.focus(...keep.cam);
      if(keep.w!==innerWidth||keep.h!==innerHeight){
        if(keep.charted)chartView();else if(sel)focusRoute();
      }
      draw();panel.scrollTop=keep.scroll;
      if(keep.focus?.isConnected&&keep.focus.closest('#game'))keep.focus.focus({preventScroll:true});
      else $('menuBtn').focus({preventScroll:true});
      returnToGuide();
    }
    function lessonMenu(){
      const title=lang('Tutorial','튜토리얼')+' · '+host.dataset.step+' / '+lesson.count;
      modal('<h2>'+title+'</h2><p>'+esc(host.querySelector('.lessonHead b').textContent)+'</p>'+
        '<div class="practiceMenu">'+W.screenButton(true)+W.nav.names()+gameBtn('explore',guideLabel())+
        gameBtn('lessonRestart',lang('Restart tutorial','처음부터 다시 보기'))+
        gameBtn('lessonLeave',fromHome?lang('Main menu','메인 메뉴'):lang('Return to campaign','캠페인으로 돌아가기'))+
        gameBtn('close',W.nav.back())+'</div>');
    }
    function menuAction(a,v,b){
      if(['menu','scout','officers','explore','primer','quick','help'].includes(a)){
        if(!lessonMode.menu){lessonMode.menu=true;lessonMode.action('menu');}
        board.inert=true;
        if(a==='menu')visit(lessonMenu);else route(a,v);
        return;
      }
      if(a==='readBook'&&lessonMode.menu)return W.readChapter();
      if((a==='novel'||a==='roles')&&lessonMode.menu)return W.watchNovel?.(b,a==='roles'?'changban-play':null);
      if(!lessonMode.menu)return;
      if(a==='lessonLeave'||a==='lessonTitle'){
        priorPath.length=0;lessonMode.action('exit');
        if(a==='lessonTitle')home();
        return;
      }
      const key={close:'dismiss',lessonResume:'resume',lessonRestart:'restart'}[a];
      if(!key)return;
      $('modal').classList.remove('on');board.inert=false;lessonMode.menu=false;
      lessonMode.action(key);
      if(a==='close')$('menuBtn').focus({preventScroll:true});
    }
    lessonMode={position,menuAction,menu:false};
    lessonMode.action=W.lessonControls(host,lesson,present,leave);
  }

  // Overlay the collection so Back restores the same menu, chapter or scene.
  function showExcursion(source,href,title){
    const resume=source.closest('dialog')?.holdPicker?.();
    const pop=document.createElement('dialog');pop.id='excursion';
    const legacy=href.includes('scene=')||/\/(media|gallery)\.html(?:[?#]|$)/.test(href);
    pop.innerHTML=(legacy?'':'<header><button class="navKey navBack">'+W.nav.back()+'</button></header>')+'<iframe allowfullscreen></iframe>';
    if(legacy)pop.classList.add('embeddedGame');
    const frame=pop.querySelector('iframe');
    // Standalone game views implement Back themselves. If a link leads to
    // a reference page, provide the outer return control there instead.
    frame.addEventListener('load',()=>{
      const doc=frame.contentDocument;
      if(!doc)return;
      const inner=doc.body.classList.contains('episode')||!!doc.querySelector('.collectionNav');
      pop.classList.toggle('embeddedGame',inner);
      if(inner)pop.querySelector('header')?.remove();
      else if(!pop.querySelector('header')){
        pop.insertAdjacentHTML('afterbegin','<header><button class="navKey navBack">'+W.nav.back()+'</button></header>');
        pop.querySelector('button').onclick=()=>pop.close();
      }
    });
    frame.title=title;frame.src=href;
    if(!legacy)pop.querySelector('button').onclick=()=>pop.close();
    pop.onkeydown=e=>e.stopPropagation();
    pop.onclose=()=>{
      pop.remove();
      const script=W.sharedScript();
      if(script&&script!==W.lang)W.applyPreference('names',script);
      source.focus({preventScroll:true});
      resume?.();
    };
    document.body.append(pop);pop.showModal();
  }
  W.readingReferences=source=>[
    [museumLabel(),()=>showExcursion(source,'gallery.html',museumLabel())],
    [historyLabel(),()=>{
      const resume=source.closest('dialog').holdPicker?.();
      const d=document.createElement('dialog');
      d.className='readingHistory';d.setAttribute('aria-label',historyLabel());
      d.innerHTML=historyArticle();
      const back=d.querySelector('button');
      back.removeAttribute('data-act');back.className='navKey navBack';back.onclick=()=>d.close();
      d.onkeydown=e=>e.stopPropagation();
      d.onclose=()=>{d.remove();source.focus({preventScroll:true});resume?.();};
      document.body.append(d);W.markNames(d);d.showModal();
    }]
  ];
  /* ---------- buttons ---------- */
  // Until the map pictures have arrived, only what needs no map opens at once. Anything else shows the
  // progress and goes ahead by itself as soon as they are in.
  const noMapNeeded=new Set(['close','settings','explore','help','sound','readBook','officers','primer','home','again','scn','year']);
  function waitForArt(b){
    const show=()=>W.loading.set(.3*W.artProgress(),['Bringing the paints','물감을 가져오는 중']);
    W.loading.show();show();addEventListener('artprogress',show);
    W.whenArt(()=>{removeEventListener('artprogress',show);if(b.isConnected)b.click();if(!opening)W.loading.hide();});
  }
  document.addEventListener('click', e => {
    if(!W.artReady){
      const b=e.target.closest('[data-act]');
      if(b&&!noMapNeeded.has(b.dataset.act)&&!b.closest('#bookReader')){e.preventDefault();e.stopImmediatePropagation();waitForArt(b);return;}
    }
    const link=e.target.closest('#modal.on .menuSheet a[href],#modal.on .roll a.viewStage,.battlePicker a[href]');
    if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
      e.preventDefault();
      return showExcursion(link,link.href,link.textContent);
    }
    if(lessonMode){
      const b=e.target.closest('[data-act]');
      if(!lessonMode.menu&&b?.id==='endBtn'&&!b.inert){lessonMode.action('next');return;}
      if(!lessonMode.menu&&lessonMode.guide&&(b?.dataset.act==='tryRoad'||b?.classList.contains('practiceTarget'))){
        lessonMode.action('tryRoad');return;
      }
      if(b?.dataset.act==='close'||e.target===$('modal'))return dismiss();
      if(b?.dataset.act==='scout'||b?.id==='menuBtn'||b?.matches('#top .helpKey')||b?.closest('#modal.on')||b?.matches('#panel [data-act="officers"]'))lessonMode.menuAction(b.dataset.act,b.dataset.v,b);
      else if(b?.closest('#panel'))e.preventDefault();

      return;
    }
    const b = e.target.closest('[data-act]'); if (!b) { if (e.target.id === 'modal' && !$('modal').dataset.lock) dismiss(); return; }
    const a = b.dataset.act, v = b.dataset.v; if (b.tagName === 'A') e.preventDefault();
    if (busy) { skip = true; if (m3) m3.finish(); return; }           // any button during a replay skips it
    if (a === 'sound') {
      W.sound = !W.sound; store.set('sound', W.sound);
      if (W.sound) W.play('plan'); else W.silence();
      document.querySelectorAll('.sound').forEach(x => { x.outerHTML = soundBtn(); });
      return;
    }
    if(a==='leaveDecision'&&game&&!fight&&$('modal').dataset.lock){
      save();$('modal').dataset.lock='';$('modal').classList.remove('on');home();return;
    }
    if (fight) {
      if(a==='duelBack'&&fight.b.campaignField&&!fight.b.over){
        fight.close();fight=null;
        document.body.classList.remove('episode','onField');
        refresh();focusRoute();$('panel').querySelector('[data-act=lead]')?.focus({preventScroll:true});return;
      }
      const leave=a==='onMap'&&fight.b.campaignField&&!fight.b.over;
      if (leave||a === 'bdone' && fight.b.over) {
        const f = fight;
        fight = null;
        f.close();
        if(f.b.campaignField||f.b.defence)document.body.classList.remove('episode','onField');
        const ev=leave?f.game.finishField(f.b,true):f.game.conclude(f.b);
        if(ev)f.then(ev);else refresh();
      } else fight.act(a,v);
      return;
    }
    if(a==='end'&&campaign&&game&&!game.s.turn&&!game.s.over)return visit(explainEnd);
    if(a==='keepPlaying')return dismiss();
    if(a==='advanceSeason'){$('modal').classList.remove('on');sheetPath=[];}
    W.play(({ advanceSeason:'end', start:'start', resume:'start', adopt:'plan', end:'end', rec:'recruit', route:'select', go:'march', duel:'hit' })[a] || 'click');
    if(b.closest('.cityOrders')&&['route','locate','overview','spy'].includes(a)){
      $('modal').classList.remove('on');sheetPath=[];
    }
    if(a==='planView'&&sel){
      street.toggle();if(street.built){if(street.plan)m3.overlook(sel);else m3.swoop(sel);return;}
      if(!street.plan)inspectCity(sel,null);draw();return;
    }
    if(a!=='quest')questing=null;
    if(a==='quest'&&sel&&is3d()){questing=sel;if(street.plan)street.toggle();if(!nearCity(sel)||m3.high()>=60)inspectCity(sel);updateZoomKey();return;}
    if(a==='stroll'&&is3d()){if(m3.me&&m3.walkTo){const id=m3.me.s.id;m3.leaveWalk();m3.swoop(id);}else{if(street.plan)street.toggle();m3.over=0;m3.enterWalk?.();}updateZoomKey();return;}
    if(a==='cityWalk'&&sel)return openWalk(sel);
    if(sel&&['cityHall','gateIntel','gateRoads'].includes(a))return visit(()=>cityOrders(a));
    if(a==='mapBack'){
      if(!game)return;
      if($('game').classList.contains('charted')){
        survey(false);if(!sel)fit(false);else focusRoute();
      }else if(pendCard!==-1)pendCard=-1;
      else if(target)target=null;
      else if(sel){if(nearCity(sel))leaveCity();sel=null;clearReport();}
      else {save();home();return;}
      refresh();return;
    }
    if(['overview','route','end','advanceSeason','review','nextReady','adopt','card','rec','go','lead'].includes(a))survey(false);
    if(['overview','locate','route','end','advanceSeason','review','nextReady','adopt','card','rec','go','lead'].includes(a))clearReport();
    if(a==='novel'||a==='roles')return W.watchNovel(b,a==='roles'?'changban-play':null);
    if(a==='river')return W.riverBattle();
    if(a==='adviceOrder'&&game&&!game.s.over&&!lessonMode){
      const q=W.turnAdvice(game);if(!q)return;
      $('modal').classList.remove('on');sheetPath=[];clearReport();pendCard=-1;
      locate(q.to||q.city,q.to?q.city:null);
      if(q.action==='gather')visit(gatherTroops);
      if(q.action==='banner')$('panel').querySelector('.bannerCard')?.scrollIntoView({block:'start'});
      if(q.action==='guard')$('panel').querySelector('[data-act=guardCity]')?.click();
      return;
    }
    if(a==='navy'&&game&&!lessonMode)return W.fleetOrders(game,sel,target,()=>{save();refresh();},(from,to)=>{
      sheetPath=[];$('modal').classList.remove('on');pendCard=-1;
      clearReport();locate(to,from);
    });
    if(a==='instant')return W.battleMenu();
    if(a==='recapStage'&&game)return b.classList.contains('reviewLink')?W.reviewBattle(game,game.s.debrief):W.reviewOrders(game,b);
    if(a==='guardCity'&&game&&sel&&!target&&!game.s.over){
      const to=sel;
      return W.defenseCouncil(game,to,false,order=>{
        if(!game.guardCity(to,order))return false;
        const hero=campaign.leader(game,to)?.name.hanja;
        game.s.acts=[...(game.s.acts||[]),{kind:'guard',hero,to,...order,turn:game.s.turn}].slice(-12);
        save();refresh();toast(lang('Watch posted at ','수비 배치 · ')+W.nm(game.P[to]));return true;
      });
    }
    if(a==='banner'&&game&&sel&&!lessonMode){if(game.setFlag(sel,v)){W.play('plan');save();const y=$('panel').scrollTop;refresh();$('panel').scrollTop=y;$('panel').querySelector('.bannerPick [aria-pressed=true]')?.focus({preventScroll:true});}return;}
    if(a==='spy'&&game&&!lessonMode){if(game.spy(v)){save();if(target)sendN=Math.min(sendN,game.maxSend(sel,target));refresh();toast(nm(game.P[v])+' · '+lang('counted: ','정찰 결과 ')+num(game.s.prov[v].troops));}return;}
    if(a==='courier'&&game&&!lessonMode&&!game.s.over)return W.courier(game,()=>{save();refresh(false);});
    if(a==='preview')return preview();
    if(a==='readBook')return W.readChapter();
    if(route(a,v))return;
    if(a==='pick'){$('modal').classList.remove('on');return setup(zhWar);}
    if(a==='tutorial')return beginLesson();
    if(a==='review'){refresh();focusRoute();}
    else if(a==='nextReady'){locate(v);}
    else if (a === 'guide') help(v);
    else if (a === 'practice') {
      // A fresh campaign object and no calls to save, even when a save exists.
      const example=W.scenarios[v].practice;
      W.lang=boardScript(v);
      const demo=new W.Game(W.scenarios[v],example.side,null,null,example.year);
      demo.adopt(demo.F[example.side].plan);
      // The novel's Tianshui encounter happens before Jiang Wei joins Shu.
      // Only the throwaway practice game uses this earlier allegiance.
      if(example.chapter===93){
        Object.assign(demo.s.gens[demo.GI.jiangwei],{fac:'wei',at:example.to});
        demo.s.prov[example.to].troops=3;
      }
      const b=demo.fight(example.from,example.to,example.chapter===93?5:demo.maxSend(example.from));
      if(example.chapter===93){
        b.duel.A=demo.GI.zhaoyun;b.duel.D=demo.GI.jiangwei;
        b.story=93;b.ambush=true;
      }
      battle(b,()=>home(),demo);
    }
    else if (a === 'scn') setup(v);
    else if (a === 'resume'&&campaign)resumeCampaign();
    else if (a === 'resume') { setup(v); const sv = store.get('save:' + v); if (canResume(scn,sv)) withMap(()=>start(sv.player,sv)); }
    else if (a === 'fly') { setFly(v==='1');if(b.dataset.city){dismiss();$('modal').classList.remove('on');inspectCity(b.dataset.city,null);}else menu('settings'); }
    else if (a === 'overview') { sel = target = null; refresh(); }
    else if (a === 'adopt') { if (game.adopt(v)) {
      save();flow();
      if(campaign&&!game.s.turn){
        const city=b.dataset.city||W.campaignFocus(game).home;
        if(city){locate(city);store.set('city',city);}
      }
    } }
    else if (a === 'locate' || a === 'route') locate(v, b.dataset.from);
    else if (a === 'plus' || a === 'minus') zoom(a === 'plus' ? 1.7 : 1/1.7,cw/2,ch/2);
    else if (a === 'home') { if(game&&!lessonMode&&!game.s.over){if(sel&&game.owns(game.s.player,sel))store.set('city',sel);save();} $('modal').classList.remove('on'); home(); }
    else if (a === 'ui') W.applyPreference('language',v);
    else if (a === 'lang') { W.lang = v; chooseScript(scn.id,v);boardTitle(); if (game) { menu('settings'); refresh(); } else setup(scn.id); }
    else if(a==='today')W.locator();
    else if(a==='findLand')findLand(v);
    else if (a === 'labels') { W.hideMapLabels=!W.hideMapLabels; draw(); if(is3d())m3.draw(); legend(); }
    else if (a === 'chart') {
      $('modal').classList.remove('on');sheetPath=[];
      const expand=!$('game').classList.contains('charted');survey(expand);
      if(expand)chartView();else if(!sel)fit(false);else focusRoute();refresh();
    }
    else if(a==='town'&&sel){
      if(street.visible||nearCity(sel))leaveCity();else inspectCity(sel);
    }
    else if (a === 'focus') {survey(false);focusRoute();refresh();}
    else if(a==='pace'){store.set('pace',v);campaignOptions(scn,startId);}
    else if (a === 'year') {
      startId = v; store.set('start:' + scn.id, v);
      // Keep the other cards and the reading position stable on small screens.
      const y=window.scrollY;setup(scn.id);
      $('years').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});window.scrollTo(0,y);
    }
    else if (a === 'start' || a === 'replace') {
      const sv = store.get('save:' + scn.id);
      if (a === 'start' && canResume(scn,sv)) return visit(()=>confirmCampaign(v, sv,b.dataset.city));
      const city=b.dataset.city,go=()=>withMap(()=>{if(campaign)store.del('city');start(v,null,city); save();});
      // The northern expeditions open with their film: Zhao Yun at the gate of Tianshui.
      const first=scn.starts.find(x=>String(x.id)===String(startId))||scn.starts[0],north=String(first.id)==='228';
      store.del('film0:'+scn.id);store.del('film1:'+scn.id);if(north)store.set('film0:'+scn.id,1);
      if(campaign)interlude(north?0:null,go,[lang('Three Kingdoms','삼국지'),first.year+(W.ui==='en'?' CE':W.ui==='ko'?'년':'年'),W.tx(first.name)]);else go();
    }
    else if(a==='firstGame'){
      const first=scn.starts.find(x=>String(x.year)==='208');
      const sv=store.get('save:'+scn.id);
      store.set('start:'+scn.id,first.id);setup(scn.id);
      if(canResume(scn,sv))return visit(()=>confirmCampaign('wei',sv));
      withMap(()=>{if(campaign)store.del('city');start('wei',null);save();});
    }
    else if(a==='continue'&&campaign)resumeCampaign();
    else if (a === 'continue') { const sv = store.get('save:' + scn.id); withMap(()=>start(sv.player, sv)); }
    else if (a === 'again') { $('modal').classList.remove('on'); setup(scn.id); }
    else if (a === 'close') dismiss();
    else if(a==='goCity'){$('modal').classList.remove('on');locate(v);focusRoute();}
    else if (a === 'card') { const i = +v, c = game.s.hand[i]; $('modal').classList.remove('on');
      if (W.CARDS[c]) { pendCard = i; sel = target = null; refresh(); }
      else if (game.playCard(i)) { save(); refresh(); toast(t('cardUsed', t('c_' + c))); } }
    else if (a === 'cardAt') { const [i, id] = v.split(':'), c = game.s.hand[+i], p = game.s.prov[id], before = p.troops;
      $('modal').classList.remove('on');
      if (game.playCard(+i, id)) { pendCard = -1; sel = id; target = null; save(); refresh(); locate?.(id);
        toast(t('c_' + c) + ' · ' + nm(game.P[id]) + (p.troops !== before && !game.report(id).exact ? ' · −25%' : p.troops !== before ? ' · ' + num(before) + ' → ' + num(p.troops) : '')); }
      else toast(t('cardBad')); }
    else if (a === 'cardno') { pendCard = -1; refresh(); }
    else if (a === 'opt') { game.choose(game.s.pending[0], +v); save(); flow(); }
    else if (a === 'offer') { game.answer(0, v === 'y'); save(); flow(); }
    else if (a === 'bribe') { const g = game.s.gens[+v], res = game.bribe(game.s.player, +v); if (res) { save(); $('modal').classList.remove('on'); refresh(); toast(t(res.ok ? 'bribeYes' : 'bribeNo', W.nm(g))); } }
    else if (a === 'ransom') { if (game.ransom(+v)) { save(); refresh(); who(); } }
    else if (a === 'tribute') { const nmP = W.nm(game.P[v]); if (game.tribute(game.s.player, v)) { save(); $('modal').classList.remove('on');sheetPath=[]; refresh(); toast(t('tributeDone', nmP)); } }
    else if (a === 'truce') { if (game.buyTruce(game.s.player, v)) { save(); refresh(); visit(()=>modal('<h2>' + nm(game.F[v]) + '</h2>' + sideCard(v, true) + '<button class="btn gold" data-act="close">' + t('ok') + '</button>')); } }
    else if (a === 'break') { if (game.breakPact(game.s.player, v)) { save(); refresh(); visit(()=>modal('<h2>' + nm(game.F[v]) + '</h2>' + sideCard(v, true) + '<button class="btn gold" data-act="close">' + t('ok') + '</button>')); } }
    else if (a === 'fit') { $('modal').classList.remove('on'); fit(false); draw(); }
    else if (a === 'allocation')setTroops(Number(v));
    else if (a === 'troopStep')setTroops(Math.ceil(sendN)+Number(v));
    else if (a === 'gather')visit(gatherTroops);
    else if (a === 'gatherNow'){
      const n=Math.min(game.gatherPlan(sel,Infinity,target).max,Number($('gatherRange')?.value));
      if(!game.gather(sel,n,target))return;
      $('modal').classList.remove('on');sheetPath=[];
      if(target)sendN=game.maxSend(sel,target);
      clearReport();save();refresh();
      toast(lang('Ready to march','출전 가능')+' · '+num(game.maxSend(sel)));
    }
    else if (a === 'troopPicker')visit(troopPicker);
    else if (a === 'troopSet'){
      setTroops(Number(v));$('modal').classList.remove('on');
      $('panel').querySelector('.pickAmount')?.focus({preventScroll:true});
    }
    else if (a === 'cancel') { target = null; refresh(); }
    else if (a === 'rec') { if (game.recruit(game.s.player, sel, +v)) { save(); refresh(); } }
    else if (a === 'hire') { if (game.hire(game.s.player, sel, +v)) { save(); refresh(); } }
    else if (a === 'go'||a==='lead'&&campaign) {
      if(!sel||!target||game.s.over)return;
      // Leading the fight for Tianshui yourself begins with the same film, once.
      if(a==='lead'&&campaign&&W.chapterText){
        // The first battle you lead in the northern expeditions opens on the road to Jieting; any campaign that reaches Tianshui sees its gate.
        const k=String(startId)==='228'&&!store.get('film1:'+scn.id)?1:target==='tianshui'&&!store.get('film0:'+scn.id)?0:null;
        if(k!=null){store.set('film'+k+':'+scn.id,1);return interlude(k,()=>b.click());}
      }
      skip = false;
      const was = {}; game.ids.forEach(id => { was[id] = game.s.prov[id].owner; });
      const hero=campaign?.leader(game,sel,sendN)?.name.hanja,naval=game.fleetActive(sel,target);
      const first = game.march(sel, target, sendN, { fight: !boardOnly,field:a==='lead' }); if (!first) return;
      if (first.kind === 'pact') { target = null; refresh(); return toast(t('pactBars', W.nm(game.F[first.with]))); }
      const after = ev => {
        const next=ev.kind==='lose'?ev.from:ev.to;
        if(campaign){
          const me=game.s.fac[game.s.player],gold=me.gold;
          const territory=game.ids.map(id=>game.s.prov[id].owner);
          game.s.acts=[...(game.s.acts||[]),{hero,from:ev.from,to:ev.to,att:ev.att,kind:ev.kind,naval,
            trap:ev.trap,field:ev.field,n:ev.n,aLoss:ev.aLoss||0,turn:game.s.turn,was:ev.was,
            dLoss:ev.dLoss,def:ev.def,review:ev.review,territory}].slice(-12);
          if(ev.kind==='win'){game.checkGoals();game.checkOver();}
          if(ev.kind==='win'||ev.kind==='lose')game.s.debrief={...ev,hero,naval,city:next,goalsGold:me.gold-gold};
          // Commit before the optional map animation in case the tab closes mid-march.
          store.set('city',next);save();
        }
        const done = () => {
          busy=false;if(m3)m3.ownOv=null;
          sel=next;target=null;
          if(!campaign&&ev.kind!=='move'){
            const notice=t(ev.kind==='win'?'won':'lost',W.nm(game.P[ev.to]),num(ev.aLoss),num(ev.dLoss));
            const extra=ev.reward?t('fieldReward'):ev.field?t(ev.field==='won'?'fieldWon':'baseOdds'):'';
            toast(notice+(extra?' · '+extra:''));
          }
          save();refresh();if(campaign&&ev.kind!=='move')focusRoute();
        };
        if (is3d()) { busy = true; target = null; sel = null; m3.ownOv = was; replaying(); draw(); play(ev, done); }   // the town changes hands when the squad arrives
        else { done(); showMarch(ev); }
      };
      if (first.kind === 'battle') battle(first.b, after); else after(first);
    }
    else if (a === 'end'||a==='advanceSeason') {
      const before = game.s.turn, owners = {}, log0 = game.s.log.at(-1); game.ids.forEach(id => { owners[id] = game.s.prov[id].owner; });
      sel = target = null; pendCard = -1; skip = false;
      const finish = () => { if(campaign)store.del('city');busy = false; if (m3) m3.ownOv = null; save(); newsFrom = log0; newsTitle = t('happened', game.date(before)); flow(); };
      const turn = r => {
        if(!r.paused)save();                               // replay what the others did; when they attack you, stop and fight
        const list = is3d() ? r.marches.slice(0, 12) : []; let i = 0;
        const next = () => {
          if (i < list.length && !skip) { const ev = list[i++]; if (!m3.sees(ev.to)) m3.glide(game.P[ev.to].x, game.P[ev.to].y + 40);
            return setTimeout(() => play(ev, () => { if (ev.kind === 'win') owners[ev.to] = ev.att; draw(); setTimeout(next, 120); }), m3.goal ? 380 : 0); }
          r.marches.forEach(ev => { if (ev.kind === 'win') owners[ev.to] = ev.att; });
          if (!r.paused) return finish();
          if (is3d()) m3.glide(game.P[r.battle.to].x, game.P[r.battle.to].y + 40);
          (campaign?atTheGates:battle)(r.battle, ev => { const go = () => { if (ev.kind === 'win') owners[ev.to] = ev.att; busy = true; draw(); turn(game.resume()); }; if (is3d()) { busy = true; play(ev, go); } else go(); });
        };
        next();
      };
      busy = true; if (m3) m3.ownOv = owners; replaying(); draw(); turn(game.endTurn({ fight: !!campaign||!boardOnly }));
    }
  });
  function replaying() {
    $('panel').innerHTML = '<div class="replay"><button class="btn" data-act="skip">' + t('skip') + '</button></div>';
  }
  function dismiss() {
    if($('modal').dataset.lock)return;
    const current=sheetPath.pop();
    if(sheetPath.length)return drawSheet();
    if(lessonMode)return lessonMode.menuAction('close');
    $('modal').classList.remove('on');
    if(current?.opener?.isConnected)current.opener.focus({preventScroll:true});
    else if(current?.opener?.dataset.act)document.querySelector('.screen.on [data-act="'+current.opener.dataset.act+'"]')?.focus({preventScroll:true});
    if(game&&(game.s.pending.length||game.s.offers.length||game.plans().length))flow();
  }
  for(const [kind,down] of [['keydown',true],['keyup',false]])document.addEventListener(kind,e=>{
    if(!thumbs?.on||e.ctrlKey||e.metaKey||e.altKey||$('modal').classList.contains('on')||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
    if(down&&meet?.key(e.code)){e.preventDefault();e.stopImmediatePropagation();}
    else if(thumbs.key(e.code,down)){e.preventDefault();e.stopImmediatePropagation();}else if(down&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();$('mapView').querySelector('[data-act=stroll]')?.click();}
  },true);
  window.addEventListener('blur',()=>m3?.held?.clear());
  document.addEventListener('keydown', e => {
    if(lessonMode&&!lessonMode.menu){
      const key=({Escape:'exit',ArrowLeft:'back',ArrowRight:'next'})[e.key];
      if(key){e.preventDefault();if(!e.repeat)lessonMode.action(key);}
      return;
    }
    const dialog = $('modal');
    if (!dialog.classList.contains('on')) {
      if(e.key==='Escape'&&!e.repeat&&!game&&scn)return home();
      if (e.key === 'Escape' && game && !busy) { if (!target) {if(nearCity(sel))leaveCity();sel=null;} target = null; pendCard = -1; refresh(); }
      return;
    }
    if (e.key === 'Escape'&&!e.repeat){
      e.preventDefault();
      const leave=dialog.querySelector('[data-act=leaveDecision],[data-act=duelBack]');
      if(leave)leave.click();else dismiss();
    }
    if (e.key === 'Tab') {
      const items = [...dialog.querySelectorAll('button:not(:disabled),input,select,a[href],summary')].filter(b=>b.getClientRects().length);
      const i = items.indexOf(document.activeElement);
      if (i < 0 || (e.shiftKey ? i === 0 : i === items.length-1)) {
        e.preventDefault(); items[e.shiftKey ? items.length-1 : 0]?.focus();
      }
    }
  });
  function play(ev, done) {
    const texts = ev.kind === 'move' ? {} : { a: '−' + num(ev.aLoss), d: '−' + num(ev.dLoss), mid: ev.att === game.s.player ? t(ev.kind === 'win' ? 'win' : 'lose') : '' };
    m3.flash(ev, game.F[ev.att].color, texts, done);
  }
  // Fit a selected order to the new aspect ratio after a phone rotation.
  // Keep both the troop selection and an in-progress battle untouched.
  let lastWide=innerWidth>innerHeight;
  window.addEventListener('resize',()=>{
    const wide=innerWidth>innerHeight,rotated=wide!==lastWide;
    lastWide=wide;
    const roads=document.querySelector('#modal.on .roadMap');
    if(roads)W.paintRoadMap(roads,game);
    if(lessonMode)return lessonMode.position();
    const close=game&&sel&&nearCity(sel);
    resize();
    if(close&&rotated&&!busy&&!fight&&!target){region=null;inspectCity(sel,null);return;}
    if($('game').classList.contains('charted')&&rotated){chartView();draw();return;}
    if(campaign&&rotated&&game&&sel&&!busy&&!fight&&$('game').classList.contains('on')){
      if(target||is3d()||view.k>minK+.01)focusRoute();
    }
  });
  home();
  const q = new URLSearchParams(location.search).get('war');
  if(q && W.scenarios[q])setup(q);
  else if(boardOnly&&campaign&&!directBoard){
    const url=new URL(location.href);
    if(url.searchParams.get('ride')==='hare'){
      W.battleMenu(true);url.searchParams.delete('ride');try{history.replaceState(history.state,'',url.href);}catch{}
    }else if(url.searchParams.has('story')&&W.novelOrder)W.watchNovel(null,url.searchParams.get('story'));
    else if(url.searchParams.has('explore')){route('explore');url.searchParams.delete('explore');try{history.replaceState(history.state,'',url.href);}catch{}}
    else if(url.searchParams.has('officers'))route('officers',url.searchParams.get('officers')||'guanyu');
    else if(url.searchParams.get('history')==='1')route('primer');
    if(url.searchParams.get('tutorial')==='1')preview();
    if(['xiangyang','luoyang'].includes(url.searchParams.get('try')))tryCity(url.searchParams.get('try'));
    if(url.searchParams.has('story')||url.searchParams.has('history')||url.searchParams.has('tutorial')||url.searchParams.has('officers')){
      url.searchParams.delete('story');
      url.searchParams.delete('officers');
      url.searchParams.delete('history');url.searchParams.delete('tutorial');
      try{history.replaceState(history.state,'',url.href);}catch{}
    }
  }else if(boardOnly){
    setup('three-kingdoms');
    withMap(()=>{
    const sv=store.get('save:'+scn.id);
    if(canResume(scn,sv)){
      start(sv.player,sv);
      const last=store.get('city');
      if(campaign&&game.s.prov[last]?.owner===sv.player)locate(last,null,false);
      else if(campaign&&!sv.turn&&sv.player==='shu'&&sv.start==='228')locate('hanzhong');
    }
    else{
      startId='228';start('shu');
      game.adopt('passes');flow();
      if(campaign){store.set('city','hanzhong');save();}
      locate('hanzhong');

    }
    if(campaign&&new URL(location.href).searchParams.get('history')==='1'){
      const clean=new URL(location.href);clean.searchParams.delete('history');
      try{history.replaceState(history.state,'',clean.href);}catch{}
      primer();
    }else if(campaign&&new URL(location.href).searchParams.get('tutorial')==='1'){
      const clean=new URL(location.href);clean.searchParams.delete('tutorial');
      try{history.replaceState(history.state,'',clean.href);}catch{}
      beginLesson();
    }else if(campaign&&['1','himalayas','coast'].includes(openAtlas)){
      survey(true);chartView();refresh();
      if(openAtlas==='himalayas')findLand('hills');
      else if(openAtlas==='coast'&&is3d()){m3.focus(1161,158,Math.max(910,ch/cw*910));}
      else if(openAtlas==='coast'){
        view.k=Math.min(1.9,cw/581,Math.max(140,ch-64)/493);
        view.x=cw*.5-1161*view.k;view.y=ch*.5-158*view.k;clamp();draw();
      }
    }
    });
  }
})();
