// Build variants from the chosen year without changing the shared scenario.
// Save only the choice. City ownership, officers and orders stay in game.s.
(function(W){
'use strict';
const L=(en,ko)=>W.ui==='ko'?ko:en;
W.lordChoices=(data,start)=>{
 const test=new W.Game(data,null,null,()=>.5,start);
 return test.owned('free').flatMap(city=>test.gensAt(city,'free').map(officer=>{
   const person=data.generals[test.s.gens.indexOf(officer)];
   return {city,hero:person.id,person,base:test.P[city]};
 })).sort((a,b)=>b.base.income-a.base.income);
};
W.withPath=(data,path)=>{
 if(!path)return data;
 const {grand,city,hero,year}=path;
 const rules={...data.rules,...(grand?{winShare:1}:{})};
 const result={...data,path,rules};
 if(!city)return result;
 const p=data.provinces.find(a=>a.id===city),r=data.generals.find(g=>g.id===hero);
 const lord={id:'lord',color:'#a775cf',emblem:'旗',name:p.name,ruler:r.name,line:[hero],capital:city,gold:18,
   plan:'walls',about:{en:'An independent force from a single city.',ko:'성 하나에서 일어난 독립 세력입니다.'}};
 result.factions=[...data.factions,lord];
 // The independent timeline cannot coexist with scripted historical
 // transfers of the local lords, their capitals or their officers.
 result.events=[];
 result.starts=data.starts.map(st=>st.id!==year?st:{
  ...st,own:{...st.own,[city]:'lord'},fac:{...st.fac,[hero]:'lord'},at:{...st.at,[hero]:city}
 });
 const goals=[2,5,10,18,24,30].filter(n=>n<=Math.ceil(data.provinces.length*(grand?.68:.66))).map((n,i)=>({
   id:'lord'+n,reward:[10,14,18,20,22,25][i],
   text:{en:'Hold '+n+' cities',ko:'성 '+n+'개 확보'},test:g=>g.owned('lord').length>=n
 }));
 result.goals={...data.goals,[year]:{...data.goals[year],lord:goals}};
 return result;
};
W.grandRule=()=>L('Hold 24 of the 35 cities to win. A rival kingdom that reaches 19 wins instead. Take up to two cities per season by conquest or tribute. Rival garrisons are estimates, and thinly held cities get raided, so use false banners. Historical events can transfer more cities. You can still recruit, move troops and defend.',
  '성 35개 가운데 24개를 차지하면 승리합니다. 다른 나라가 먼저 19개를 차지하면 패배합니다. 정복이나 조공으로 한 계절에 성 두 개까지 얻을 수 있습니다. 적의 병력은 추정치이고 수비가 약한 성은 습격당하니 거짓 깃발을 활용하세요. 역사 사건으로 더 많은 성을 얻기도 합니다. 모집, 이동, 수비는 계속할 수 있어요.');
W.securedRule=()=>L('Two cities taken this season. Reinforce or defend, then end the turn to expand again.',
  '이번 계절에 성 두 개를 얻었어요. 병력을 보충하거나 수비한 뒤 턴을 끝내면 다시 진격할 수 있어요.');
// A live recommendation. No side effects, random rolls or forecasts from
// imaginary recruits. A tap only opens the appropriate order preview.
W.turnAdvice=g=>{
 const {s}=g,me=s.player,own=g.owned(me),p=s.prov,place=id=>W.nm(g.P[id]);
 const ruler=s.gens[s.fac[me].ruler];
 const advisor=g.gensOf(me).filter(x=>x!==ruler).sort((a,b)=>b.def+b.atk-a.def-a.atk)[0];
 const goal=s.goals.find(x=>!x.lost&&!x.done);
 const text=goal?g.goalDef(goal.id).text.en:'';
 const options=[],offer=(score,city,line,to=null,action='city')=>options.push({score,city,line,to,action});
 for(const a of own){
  const home=place(a),watch=g.fed(a),key=text.includes('{p:'+a+'}');
  for(const b of g.adj[a]){
   const f=p[b].owner;
   if(f===me||g.pact(me,f))continue;
   const town=place(b),objective=text.includes('{p:'+b+'}');
   const foe=Math.min(g.known(b)-1,g.command(b)),threat=g.isKingdom(f)&&foe>=1?g.forecast(b,a,foe):0;
   const n=g.maxSend(a,b),view=g.outlook(a,b,n);
   if(!watch&&(threat>.82||key)&&s.fac[me].gold>=2&&s.grainWatch?.turn!==s.turn){
    offer(65+(key?35:0)+Math.min(40,threat*15),a,L('Protect '+home+' from '+town+'. Spend 2 gold on grain for 50% more defense this season.',
     town+' 방면에 대비해 '+home+'에 군량을 보내세요. 금 2로 이번 계절 방어력이 50% 증가합니다.'),null,'guard');
   }
   if(g.secured(me))continue;
   const odds=n?W.captureChance(view.sure?view.mid:Math.sqrt(view.low*view.mid)):0;
   if(odds>=.60){
    const pct=view.sure?W.campaign.chance(view.mid):W.campaign.chance(view.low)+'–'+W.campaign.chance(view.high);
    offer(50+odds*30+(objective?65:0)+g.P[b].income*2,a,L('March from '+home+' to '+town+'. Sending '+Math.round(n*1000).toLocaleString('en-US')+' gives us a '+pct+' chance on the map.',
     home+'에서 '+town+' 방면으로 '+Math.round(n*1000).toLocaleString('en-US')+'명을 보내면 지도상 승산은 '+pct+'입니다.'),b,'attack');
   }else if(g.F[f].neutral&&s.fac[me].gold>=g.tributeCost(me,b)){
    offer(61,b,L('Offer '+g.tributeCost(me,b)+' gold to bring '+town+' over without a battle.',town+'에 금 '+g.tributeCost(me,b)+'를 주고 싸움 없이 합류시키세요.'));
   }else if(g.gatherPlan(a,Infinity,b).max){
    offer((objective?98:36)+odds*8,a,L('Gather troops at '+home+' before attacking '+town+'. Check what remains at each border city.',
     home+'에 병력을 모은 뒤 '+town+' 공략을 준비하세요. 각 성에 남을 수비병도 확인하세요.'),n?b:null,'gather');
   }else if(g.recruitMax(me)>0){
    offer(objective?82:33,a,L('Recruit at '+home+' before marching on '+town+'. New recruits can march next season.',
      home+'에서 병력을 모집한 뒤 '+town+' 진격을 준비하세요. 신병은 다음 계절부터 출전할 수 있습니다.'));
   }
  }
 }
 // A thin border city can be defended with false banners when there are no troops to spare.
 if(g.guile()&&g.flagsUp().length<g.rules.banners)for(const a of own){
  const worst=g.risks(a).filter(x=>x.could).sort((x,y)=>y.r-x.r)[0];
  if(!worst||g.flag(a)||g.fed(a))continue;
  offer(70+g.P[a].income*3+(a===s.fac[me].capital?20:0),a,L(place(a)+' looks weak to '+place(worst.from)+'. Raise many banners there to make a rival think twice, or send troops.',
   place(worst.from)+'에서 보기에 '+place(a)+'의 수비가 약합니다. 깃발을 많이 세워 적을 망설이게 하거나 병력을 보내세요.'),null,'banner');
 }
 const city=own.find(id=>g.adj[id].some(b=>!g.owns(me,b)))||own[0];
 if(city)offer(0,city,g.secured(me)?W.securedRule():L('Keep a reserve at '+place(city)+'. End the turn when you’re ready to collect income.',place(city)+'에 예비 병력을 남기고 턴을 마치면 수입이 들어옵니다.'));
 const choice=options.sort((a,b)=>b.score-a.score)[0];
 return choice&&{...choice,advisor};
};
})(window.WARFARE);
