/* Shared artwork, sound and bilingual labels for the campaign and battle screens. */
(function (W) {
  'use strict';
  const words = {
    practice:['Quick battle','바로 전투'],
    warTable:['3D table', '3D 지도'], atlas:['Atlas','평면 지도'], focus:['Focus on route','진군로 확대'],
    noTable:['3D map unavailable on this device. Showing the atlas.', '3D 지도를 표시할 수 없어 평면 지도를 엽니다.'],
    fieldArmy:['Field army','출진 병력'],  toBattle:['Enter battle','전투 시작'],
    homeGuard:['Garrison','수비군'],
    newWar: ['New campaign', '새 전쟁 시작'], open: ['Begin campaign', '출정하기'],
    line: ['The Han dynasty is falling. Lead one of three rival kingdoms and unite the realm.', '한나라가 무너지고 있습니다. 위, 촉, 오 중 한 나라를 이끌고 천하를 통일하세요.'],
    names: ['Names', '이름 표기'], replacing: ['Replace your campaign?', '기존 전쟁을 덮어쓸까요?'],
    replace: ['This will replace your saved game as $1 in $2.', '$2에 저장한 $1의 기록이 사라집니다.'],
    sound: ['Sound', '소리'], zoomIn: ['Zoom in', '확대'], zoomOut: ['Zoom out', '축소'],
    council: ['War council', '군사 회의'], choosePlan: ['Choose a strategy for the year', '올해의 전략을 정하세요'],
    first: ['First objective', '첫 번째 목표'], next: ['Next objective', '다음 목표'],
    advice: ['Field reports', '전선 보고'], routes: ['Choose a destination', '진군할 곳을 선택하세요'],
    inspect: ['Inspect', '살펴보기'], front: ['Front lines', '전선'], retreat: ['Back to overview', '전체 상황으로'],
    scouted: ['Enemy will use $1', '적의 전술은 $1입니다'], winWith: ['Counters $1', '$1에 강함'],
    fireOnce: ['Once per battle', '전투당 한 번'], drums: ['War drums', '진군의 북'],
    stake: ['Both armies take 60% more damage this round. Once per battle.', '이번 합에 양쪽 피해가 60% 증가합니다. 전투당 한 번.'],
    drumsUsed: ['The drums have sounded', '북을 울렸습니다'], boost: ['Strength', '전력'],
    leaders: ['Marching with you', '출진 장수'], stay: ['Send at least $1 to bring your generals.', '장수를 동행시키려면 $1 이상 보내세요.'],
    remaining: ['$1 left behind', '남는 병력 $1'], terrain: ['Terrain', '지형'], progress: ['Provinces', '영토'],
    pact: ['Pact', '협약'], active: ['This year', '올해의 전략'], ready: ['Ready to march', '출진 가능'],
    cavalry: ['Tiger cavalry', '호표기'], passes: ['Mountain ambush', '산악 매복'], fleet: ['River fleet', '수군 함대'],
    scouts: ['Hidden scouts', '정찰대'], treasury: ['Imperial treasury', '국고 개방'], walls: ['Reinforced walls', '성벽 보강'],
    cavalryD: ['+25% attack from or into plains or hills.', '평야나 구릉에서 출발하거나 공격할 때 공격력 25% 증가.'],
    passesD: ['+25% attack from your capital or when marching into or out of mountains.', '수도나 산악에서 출발하거나 산악을 공격할 때 공격력 25% 증가.'],
    fleetD: ['+25% attack from or into river provinces.', '강가에서 출발하거나 강가를 공격할 때 공격력 25% 증가.'],
    scoutsD: ['See the enemy’s first tactic in every battle.', '모든 전투에서 적의 첫 전술을 알아냅니다.'],
    treasuryD: ['Receive 10 gold immediately.', '금 10을 즉시 얻습니다.'],
    wallsD: ['+20% defense in every province.', '모든 영토의 방어력 20% 증가.'],
    train: ['New recruits can march next season.', '새 병력은 다음 계절부터 출진할 수 있습니다.'],
    replay: ['Rival kingdoms are moving', '다른 세력이 이동 중입니다'], skip: ['Skip moves', '이동 건너뛰기'],
    armyUnit: ['Troops in thousands', '병력 단위는 천 명입니다'], garrison: ['Garrison', '주둔군'],
    h10: ['<b>War council</b> meets each spring. Pick one plan for the year. In battle, the drums raise the stakes for both armies. Sound them when you expect to counter the enemy.', '<b>군사 회의</b>에서 매년 봄 전략을 정하세요. 전투 중 적의 전술을 간파했다면 북을 울려 양쪽의 피해를 키울 수 있습니다.'],
    how: ['How to play', '게임 방법'], threaten: ['$1 threatens $2', '$1에서 $2 공격 가능'],
    defend: ['Strengthen $1', '$1 보강'], marchFrom: ['March from $1', '$1에서 출진'],
    recruitHint: ['Build up this front before you attack.', '공격하기 전에 이곳에 병력을 모으세요.'],
    edit: ['Change orders', '명령 변경'], combat: ['Clash at $1', '$1 전투'], turn: ['Round $1', '제$1합'],
    keys: ['Victory requires $1 provinces or the fall of all rivals.', '영토 $1곳을 차지하거나 경쟁국을 모두 무너뜨리세요.']
  };
  for (const [id, pair] of Object.entries(words)) [W.STR.en[id], W.STR.ko[id]] = pair;

  const paths = {
    museum:'M2 9h20L12 3 2 9ZM5 12v6m5-6v6m4-6v6m5-6v6M3 18h18M2 21h20',
    ship:'M2 13l10-4 10 4-3 5m-14 0-3-5m5-2V6h10v5M10 6V3h4v3M2 20q2 2 5 0 2 2 5 0 2 2 5 0 3 2 5 0',
    scroll:'M5 17V5q0-2 2-2h12v14m-12 4H5a3 3 0 0 1-3-3v-1h15v1a3 3 0 0 0 3 3H7m3-13h5m-5 4h4',
    people:'M15 21v-2a6 5 0 0 0-12 0v2M9 4a4 4 0 1 0 .01 0M16 5a3.5 3.5 0 0 1 0 7m1 3q5 1 5 6',
    replay:'M3 11a9 9 0 1 1 2 7M3 4v7h6M12 7v5l3 2',
    feather:'M2 22 17 7M5 19l2-9 7-7a5 5 0 0 1 7 7l-4 4h-5l2 2-3 3H5',
    film:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M10 8l6 4-6 4Z',
    help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 4.3 2.7Q12 12.3 12 14m0 3v.1',
    home:'M2 11 12 3l10 8m-17-2v12h5v-7h4v7h5V9',
    settings:'M3 7h4m5 0h9M3 17h9m5 0h4M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m5 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',

    thrust:'M4 20L19 5M20 4l-7 2 5 5 2-7M3 16l5 5M7 12l5 5',
    parry:'M5 4l7-2 7 2v8q0 6-7 10-7-4-7-10zM8 12l3 3 6-7',
    feint:'M3 19h6C18 19 9 5 20 5M16 2l4 3-4 4M3 5h4M16 19h5M18 16l3 3-3 3',
    bow:'M3 3q20 1 18 18L3 3M4 21L19 6M14 6h5v5M3 17l4 4',
    table:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
    atlas:'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15M15 6v15',
    focus:'M12 2v4m0 12v4M2 12h4m12 0h4M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    sound:'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 5q7 7 0 14',
    mute:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m-5 0 5-5',
    attack:'M4 3l3 1 12 13-2 2L4 6z M15 20l5-5m-2 3 3 3 M14 8l3-4 4-1-1 4-4 3M8 14l-3 3 2 2 3-3M4 15l5 5m-3-2-3 3',
    book:'M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5Q18 3 12 6v14',
    arrow:'M3 12h18m-6-6 6 6-6 6', fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 12h8m-4-4v8',
    goals:'M5 22V3m0 1q4-2 8 0t7 0v10q-3 2-7 0t-8 0',
    cards:'M8 5l11-2 3 15-11 2zM5 7H2l3 15 4-1M12 10l3-3 3 3-2 4z',
    charge:'M12 22V4M6 11l6-9 6 9-6-2zM6 19l6-4 6 4',
    hold:'M4 5l8-3 8 3v7q-1 6-8 10-7-4-8-10zM12 5v13',
    flank:'M4 20V11q0-5 6-5h9m-4-4 5 4-5 4M10 20v-4q0-3 3-3h7',
    fire:'M13 2q1 6-4 10l-2-5Q-2 19 12 22q12-3 6-15l-1 4zM12 21q-4-2 1-7 4 5-1 7',
    drums:'M3 11c0-4 18-4 18 0v7c0 4-18 4-18 0zM3 11c0 4 18 4 18 0M3 3l6 5m12-6-6 6M6 14l3 6 3-6 3 6 3-6'
  };
  W.icon = id => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[id] + '"/></svg>';
  W.portrait = (id, emblem = '') => {
    const faces = ['caocao', 'liubei', 'sunquan', 'caorui', 'liushan', 'zhugeliang'];
    const i = faces.indexOf(id);
    return i < 0 ? '<i class="portrait sigil">' + emblem + '</i>' :
      '<i aria-hidden="true" class="portrait ' + (i > 2 ? 'heirs' : '') + '" style="--pos:' + (i % 3) * 50 + '%"></i>';
  };

})(window.WARFARE);
