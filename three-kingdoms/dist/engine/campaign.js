/* Shared entry point. A deep link to a stage never opens or overwrites the campaign save. */
(function(W){
  'use strict';
  const params=new URLSearchParams(location.search);
  W.fullGame=!document.body.hasAttribute('data-compact');
  if (W.fullGame&&(params.has('scene') || ['#strategy','#wan','#tales'].includes(location.hash))){
    document.body.classList.add('episode');
    document.getElementById('folio').hidden=false;
    for (const id of ['home','game','setup']){
      const el=document.getElementById(id);el.hidden=true;el.replaceChildren();
    }
    return;
  }
  W.tianshui=null;
  document.body.classList.add('campaign');
  const lex={
    troopTitle:['Choose troops','출전 병력 선택'],
    addTroops:['Send more troops','출전 병력 늘리기'],removeTroops:['Send fewer troops','출전 병력 줄이기'],
    canSend:['Up to $1 of $2 can march.','총 $2 중 최대 $1이 진군할 수 있습니다.'],
    stayGuard:['At least 1,000 must stay to guard the city.','도시를 지키려면 최소 1,000명이 남아야 합니다.'],
    waitSeason:['$1 are ready this turn. Resting troops can march next turn.','이번 턴에 출전할 수 있는 병력은 $1입니다. 휴식 중인 병력은 다음 턴에 출전할 수 있습니다.'],
    chance:['Capture chance','점령 확률'], noChance:['Send more troops to have a chance.','더 많은 병력이 필요합니다.'],
    stats:['$1 troops · $2 ready','$1 · 출전 가능 $2'], cityYield:['+$1 gold per turn','매 턴 금 +$1'], base:['Map','지도'],
    officers:['Characters','인물 도감'], showCity:['Show city','도시 보기'],
    mapHit:['Resolve on map','지도에서 해결'], fieldHit:['Lead on field','직접 출전'],
    fieldSkip:['Resolve on map','지도에서 해결'],fieldWon:['Battle won','야전 승리'],
    baseOdds:['Normal map odds','기본 전력으로 공격'],baseHint:['Your army can still take the city.','도시를 점령할 기회가 남아 있습니다.'],
    goldIfTaken:['Capture the city for 4 extra gold.','점령하면 금 4를 추가로 받습니다.'],
    fieldBonus:['Lead on field: win the battle to take the city · +4 gold','직접 출전: 전투에서 이기면 성 점령 · 금 +4'],
    fieldReward:['Battle won · +4 gold','야전 승리 · 금 +4'],
    fieldInfo:['If both sides have a general, he may be challenged to a duel, first to five hits. The winner’s army fights up to 25% stronger. Refusing costs your men 5%. Then you form a left wing, a centre and a right wing, and may keep a reserve. For up to four rounds each wing attacks, holds or lures. A broken wing leaves the next one open to a flank attack. Break two wings, or have the upper hand at dusk, and the city is yours with 4 extra gold. Otherwise your survivors fall back. Resolve on map rolls the map odds instead.','양쪽에 장수가 있으면 다섯 번 먼저 맞히는 일기토를 벌일 수 있습니다. 이긴 쪽 군대는 최대 25% 강해집니다. 거절하면 아군이 5% 약해집니다. 그다음 좌익, 중군, 우익을 세우고 예비대를 남길 수 있습니다. 최대 네 합 동안 부대마다 공격, 방어, 유인을 고릅니다. 부대가 무너지면 옆 부대의 측면이 드러납니다. 두 부대를 무너뜨리거나 해 질 때 우세하면 성을 차지하고 금 4를 더 받습니다. 그러지 못하면 남은 병력이 물러납니다. 지도에서 해결을 고르면 표시된 확률로 결정됩니다.'],
    cityBack:['Change orders','작전 변경'],onVictory:['On the field your battle decides','야전은 전투 결과로 결정'],battleHall:['Battles & tales','전투와 이야기'],
    nextCity:['Choose another city','다른 도시 선택'], newFront:['Next attack','다음 공격'],
    spendSeason:['End the turn to march again.','다음 턴에 다시 진군할 수 있습니다.'], fieldBtn:['Field rules','야전 규칙']
  };
  for(const [k,[en,ko]] of Object.entries(lex)){W.STR.en[k]=en;W.STR.ko[k]=ko;}
  // Only show a named portrait for the matching officer. Other armies use their standard.
  const roles={'Zhao Yun':0,'Zhuge Liang':1,'Wei Yan':2,'Jiang Wei':3,'Sima Yi':4,'Guo Huai':5,
     'Sun Quan':6,'Lu Xun':7,'Huang Zhong':8,'Guan Yu':9,'Zhang Fei':10,'Cao Cao':11};
  ['Zhang He','Ling Tong','Meng Huo','Cao Rui','Cao Zhen','Deng Ai','Sima Zhao','Zhong Hui',
   'Liu Shan','Wang Ping','Zhu Ran','Ding Feng','Zhuge Ke','Lu Kang','Sun Liang','Gongsun Yuan'].forEach((name,i)=>roles[name]=12+i);
  const stage={'Jiang Wei':0,'Dian Wei':1,'Sun Quan':2,'Ma Su':3,'Zhang He':4,'Zhao Yun':5,'Lü Bu':6,'Zhuge Liang':7,'Zhou Yu':8};
  const more=['Zhang Liao','Cao Ren','Xu Huang','Cao Zhang','Xiahou Dun','Xiahou Yuan','Xun Yu','Cao Pi',
    'Ma Chao','Pang Tong','Lü Meng','Gan Ning','Zhou Tai','Lu Su','Huang Gai','Gongsun Kang','Shi Xie','Liu Zhang','Zhang Lu'];
  function face(g,f){
    const indexMore=more.indexOf(g?.name?.zh);
    if(indexMore>=0)return '<i class="maskArt moreInk" aria-hidden="true" style="--mx:'+indexMore%4*100/3+'%;--my:'+Math.floor(indexMore/4)*25+'%"></i>';
    if(g?.name?.zh==='Liu Bei')return '<i class="maskArt liuBeiInk" aria-hidden="true"></i>';
    const slot=stage[g?.name?.zh];
    const i=roles[g?.name?.zh];
    if(slot!==undefined)return '<i class="maskArt '+(i===undefined?'':('m'+i+' '))+'stageInk art'+slot+'" aria-hidden="true"></i>';
    if(i===undefined)return f?W.insignia(f):'';
    const old=i>=9&&i<12, columns=i>=12?4:3, index=i>=12?i-12:i, step=100/(columns-1);
    return '<i class="maskArt m'+i+(columns===4?' extraCast':'')+'" aria-hidden="true" style="--mx:'+index%columns*step+'%;--my:'+(old?14:Math.floor(index/columns)*step)+'%"></i>';
  }
  function leader(game,id,n){
    const p=game.s.prov[id];
    if(n!=null&&!(game.rides?game.rides(id,n):n*2>=p.troops))return null;
    const ix=game.champion(game.gensAt(id,p.owner).map(g=>game.s.gens.indexOf(g)));
    return game.s.gens[ix]||null;
  }
  function links(){
    if(!W.fullGame)return '';
    const title=(en,ko)=>W.ui==='ko'?ko:en;
    const go=(url,label)=>'<a class="btn" href="'+url+'">'+label+'</a>';
    return go('?scene=battles',title('Hidden Tiger','숨은 호랑이'))+go('?scene=duel',title('Practice duel','일기토 연습'));
  }
  function chance(r){
    const p=W.captureChance(r);
    return (p===0?0:p===1?100:Math.max(1,Math.min(99,Math.round(100*p))))+'%';
  }
  W.campaign={face,leader,links,chance};
})(window.WARFARE);
