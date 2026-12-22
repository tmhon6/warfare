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
// Turn an isolated encounter into an optional alternate campaign. Off-map passes
// affect a nearby campaign city. These opening stakes are a game interpretation.
const district={1:'ye',5:'luoyang',25:'xuchang',30:'ye',49:'jiangling',59:'changan',84:'jiangling',95:'tianshui',104:'changan'};
const castName=key=>{
 const entry=W.castIndex.find(row=>row[1][2]===key);
 if(!entry)return {zh:key,hanja:key};
 return Object.fromEntries(['zh','hangul','hanja','hanzi','kanji','ko','ja'].map((lang,i)=>[lang,entry[1][i]]));
};
W.rewritePath=(index,won)=>{
 const replay=W.historicalCampaign(),event=replay.series[index],order=W.storyOrder(replay,index);
 if(!order.battle)throw Error('This chapter has no battle');
 const {chapter,year,id,owners}=event;
 return {grand:true,year:'alt-'+id,branch:{id,chapter,year,won,player:order.att,
   rival:chapter===1?'rebels':order.def,hero:order.people[0],city:district[chapter]||event.to,
   owners:{...owners}}};
};
function alternate(data,path){
 const {id,chapter,year,won,player,rival,hero,city,owners}=path.branch;
 const own={...owners},troops={},at={},fac={},capital={},gold={};
 if(chapter===1)Object.assign(own,{luoyang:'court',chenliu:'court',jinyang:'rebels',beiping:'rebels'});
 if(year>=197&&year<=199)Object.assign(own,{ye:'yuan',jinyang:'yuan',beiping:'yuan'});
 if(year===207)own.jinyang='yuan';
 own[city]=won?player:rival;
 const held=f=>Object.keys(own).filter(k=>own[k]===f);
 // An outpost must remain even after a lost last stand.
 if(!held(player).length)own[chapter===5?'chenliu':'hanzhong']=player;
 if(rival!=='free'&&!held(rival).length){
   const port=data.provinces.find(p=>p.id!==city&&own[p.id]==='free');
   if(port)own[port.id]=rival;
 }
 const generals=data.generals.slice(),factions=data.factions.slice();
 for(const [f,key] of [['court',chapter===1?'皇甫嵩':'董卓'],['rebels','張角'],['yuan','袁紹']]){
   if(!held(f).length)continue;
   const ruler=castName(key),base=held(f)[0];
   factions.push({...W.earlySides[f],plan:'walls',ruler,line:['story-'+f],capital:base,gold:14,
     intro:{en:'An alternate campaign.',ko:'새 역사를 시작합니다.'},about:{en:'An independent army.',ko:'독립 세력입니다.'}});
   generals.push({id:'story-'+f,name:ruler,fac:f,at:base,atk:3,def:3,loyal:5,skills:['rally']});
 }
 for(const f of factions){
   const cities=held(f.id);
   if(!cities.length||f.neutral)continue;
   capital[f.id]=cities.includes(f.capital)?f.capital:cities[0];
   gold[f.id]=f.id===player?16:12;
 }
 const base=won?city:capital[player];
 let officer=generals.find(g=>g.name.hanja===hero);
 if(!officer){
   officer={id:'story-hero',name:castName(hero),fac:player,at:base,atk:3,def:3,skills:['wall']};
   generals.push(officer);
 }
 at[officer.id]=base;fac[officer.id]=player;
 troops[city]=won?7:5;
 if(!won)troops[base]=10;
 const start={id:path.year,year,own,at,fac,capital,gold,troops,main:true,name:{en:'Rewrite history',ko:'새 역사'}};
 const goal={id:'turningPoint',reward:10,keep:won,by:won?year:year+5,text:won?
   {en:'Hold {p:'+city+'} through the first year',ko:'첫해 동안 {p:'+city+'} 지키기'}:
   {en:'Capture {p:'+city+'}',ko:'{p:'+city+'} 점령'},
   test:g=>g.owns(player,city)};
 return {...data,path,factions,generals,events:[],starts:[start],goals:{[path.year]:{[player]:[goal]}}};
}
W.withPath=(data,path)=>{
 if(!path)return data;
 if(path.branch)return alternate(data,path);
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
W.grandRule=()=>L('Hold 24 of the 35 cities to win. A rival kingdom that reaches 19 wins instead. Take up to two cities per season by conquest or tribute. Historical events can transfer more cities. You can still recruit, move troops and defend.',
  '성 35개 가운데 24개를 차지하면 승리합니다. 다른 나라가 먼저 19개를 차지하면 패배합니다. 정복이나 조공으로 한 계절에 성 두 개까지 얻을 수 있습니다. 역사 사건으로 더 많은 성을 얻기도 합니다. 모집, 이동, 수비는 계속할 수 있어요.');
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
  const n=g.maxSend(a),home=place(a),watch=g.fed(a),key=text.includes('{p:'+a+'}');
  for(const b of g.adj[a]){
   const f=p[b].owner;
   if(f===me||g.pact(me,f))continue;
   const town=place(b),objective=text.includes('{p:'+b+'}');
   const threat=g.isKingdom(f)&&p[b].troops>1?g.forecast(b,a,p[b].troops-1):0;
   if(!watch&&(threat>.82||key)&&s.fac[me].gold>=g.guardPrice()&&s.grainWatch?.turn!==s.turn){
    offer(65+(key?35:0)+Math.min(40,threat*15),a,L('Protect '+home+' from '+town+'. Send '+(g.guardPrice()?'grain for 2 gold':'1 grain')+' for 50% more defense this season.',
     town+' 방면에 대비해 '+home+'에 군량을 보내세요. 이번 계절 방어력이 50% 증가합니다.'),null,'guard');
   }
   if(g.secured(me))continue;
   const odds=n?W.captureChance(g.forecast(a,b,n)):0;
   if(odds>=.60){
    const pct=W.campaign.chance(g.forecast(a,b,n));
    offer(50+odds*30+(objective?65:0)+g.P[b].income*2,a,L('March from '+home+' to '+town+'. Sending '+Math.round(n*1000).toLocaleString('en-US')+' gives us a '+pct+' chance on the map.',
     home+'에서 '+town+' 방면으로 '+Math.round(n*1000).toLocaleString('en-US')+'명을 보내면 지도상 승산은 '+pct+'입니다.'),b,'attack');
   }else if(g.F[f].neutral&&s.fac[me].gold>=g.tributeCost(me,b)){
    offer(61,b,L('Offer '+g.tributeCost(me,b)+' gold to bring '+town+' over without a battle.',town+'에 금 '+g.tributeCost(me,b)+'를 주고 싸움 없이 합류시키세요.'));
   }else if(g.gatherPlan(a,Infinity,b).max){
    offer((objective?98:36)+odds*8,a,L('Gather troops at '+home+' before attacking '+town+'. Check the odds next season.',
     home+'에 병력을 모은 뒤 '+town+' 공략을 준비하세요. 다음 계절에 승산을 확인하세요.'),n?b:null,'gather');
   }else if(g.recruitMax(me)>0){
    offer(objective?82:33,a,L('Recruit at '+home+' before marching on '+town+'. They defend now and march next season.',
      home+'에서 병력을 모집한 뒤 '+town+' 진격을 준비하세요. 신병은 바로 수비하고 다음 계절에 출진합니다.'));
   }
  }
 }
 const city=own.find(id=>g.adj[id].some(b=>!g.owns(me,b)))||own[0];
 if(city)offer(0,city,g.secured(me)?W.securedRule():L('Keep a reserve at '+place(city)+'. End the turn when you’re ready to collect income.',place(city)+'에 예비 병력을 남기고 턴을 마치면 수입이 들어옵니다.'));
 // Give the council and the briefing the same objective and staging city.
 const focus=W.campaignFocus?.(g);
 if(focus?.action&&focus.goalCity&&focus.home&&!g.secured()){
   const {home,goalCity,action,advice}=focus;
   const specific=options.find(o=>o.city===home&&o.action===action&&o.to===goalCity);
   return {advisor,city:home,action,to:['gather','attack'].includes(action)&&g.maxSend(home)?goalCity:null,
     line:action==='attack'&&specific?specific.line:advice};
 }
 const choice=options.sort((a,b)=>b.score-a.score)[0];
 return choice&&{...choice,advisor};
};
})(window.WARFARE);
