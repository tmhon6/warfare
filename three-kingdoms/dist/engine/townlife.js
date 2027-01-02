// What you can do on foot in a city: talk, buy and help. No drawing in here.
// Everything people say is read from the campaign, every price is paid from the
// campaign's gold, and every reward is something the campaign already has.
(function(W){
'use strict';
const L=(en,ko)=>W.say(en,ko),{max,min,floor}=Math;
const lot=(...k)=>{let h=0x9e3779b9|0;for(const c of k.join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15;return (h>>>0)/4294967296};
const pick=(list,...k)=>list[floor(lot(...k)*list.length)%list.length];
const thousand=n=>(Math.round(n*1000)).toLocaleString('en-US');

/* ---- the season's notebook, kept in the save ---- */
function book(g){
  const s=g.s;if(!s.town||s.town.turn!==s.turn)s.town={turn:s.turn,bought:{},talk:{},errand:{},done:s.town?.done||0};
  return s.town;
}
const seed=g=>g.s.guile?.seed||g.s.year0;
const mine=(g,id)=>g.owns(g.s.player,id),purse=g=>g.s.fac[g.s.player];
const rivals=(g,id)=>g.adj[id].filter(x=>!mine(g,x)&&g.isKingdom(g.s.prov[x].owner)&&!g.pact(g.s.player,g.s.prov[x].owner)?.ally);
// Rival cities a traveller could know about: next door first, then one road further.
function heard(g,id){
  const near=rivals(g,id),far=[...new Set(g.adj[id].flatMap(x=>rivals(g,x)))].filter(x=>x!==id&&!near.includes(x));
  // Travellers come from everywhere, nearest first.
  const here=g.P[id],rest=g.ids.filter(x=>!near.includes(x)&&!far.includes(x)&&x!==id&&!mine(g,x)&&g.isKingdom(g.s.prov[x].owner)).sort((a,b)=>Math.hypot(g.P[a].x-here.x,g.P[a].y-here.y)-Math.hypot(g.P[b].x-here.x,g.P[b].y-here.y));
  return [...near,...far,...rest].filter(x=>!g.report(x).exact);
}
const count=(g,id)=>{if(g.s.guile)g.s.guile.spied[id]=g.s.turn+1;return thousand(g.s.prov[id].troops)};

/* ---- shops ---- */
// Each sells one thing that matters, once a season in each city.
const CARD={rumour:6,discord:5,levy:9,fort:8,empty:8,fire:4,march:8};
const SHOPS={
  grain:{sign:'米',name:['Grain seller','곡물상'],hello:['Millet, wheat and rice. Feed the men on the wall and they will stand all night.','조와 밀, 쌀이 있습니다. 성벽의 군사들을 배불리 먹이면 밤새 버틸 것입니다.'],
    item:['Grain for the wall','성벽 수비 군량'],price:2,effect:['This city defends 50% better until next season.','다음 계절까지 이 성의 수비력이 50% 오릅니다.'],
    bar:g=>g.s.grainWatch?.turn===g.s.turn?L('The army has already bought its grain this season.','이번 계절 군량은 이미 사 갔습니다.'):'',
    buy:(g,id)=>g.guardCity(id,{from:id,n:0,grain:true}),thanks:['The carts are on their way to the wall.','수레가 성벽으로 떠났습니다.']},
  horse:{sign:'馬',name:['Horse trader','말 장수'],hello:['Fresh horses from the north. With these your men can leave again today.','북방에서 온 말입니다. 이 말이면 군사들이 오늘 다시 떠날 수 있습니다.'],
    item:['Fresh horses','새 군마'],price:8,effect:['Resting troops in this city can march again this season.','이 성에서 쉬던 병력이 이번 계절에 다시 진군할 수 있습니다.'],
    bar:(g,id)=>{const p=g.s.prov[id];return p.ready>=p.troops?L('Your men here are rested. Come back when they are tired.','이곳 군사들은 지치지 않았습니다. 지쳤을 때 다시 오십시오.'):''},
    buy:(g,id)=>{purse(g).gold-=8;g.s.prov[id].ready=g.s.prov[id].troops;return true},thanks:['The stable boys are saddling them now.','마부들이 안장을 얹고 있습니다.']},
  smith:{sign:'鐵',name:['Blacksmith','대장장이'],hello:['Iron for the gates, bolts for the towers. Good work lasts a year.','성문에 쓸 쇠와 망루에 쓸 화살입니다. 제대로 만들면 1년은 갑니다.'],
    item:['Iron gates and crossbows','철문과 쇠뇌'],price:8,effect:['This city defends far better for a year.','1년 동안 이 성의 수비력이 크게 오릅니다.'],
    bar:(g,id)=>(g.s.fx.fort[id]||0)>g.s.turn?L('The walls already have our iron.','성벽에는 이미 저희 쇠를 둘렀습니다.'):'',
    buy:(g,id)=>{purse(g).gold-=8;g.s.fx.fort[id]=g.s.turn+4;return true},thanks:['My sons will start on the gate today.','아들들이 오늘부터 성문을 고칠 것입니다.']},
  books:{sign:'書',name:['Bookseller','책 장수'],hello:['An old strategist sold me this scroll. He needed the money for wine.','늙은 책사가 판 두루마리입니다. 술값이 급했다더군요.'],
    card:g=>pick(Object.keys(CARD),seed(g),'scroll',g.s.turn),item:g=>[W.STR.en['c_'+SHOPS.books.card(g)]+' (stratagem)',(W.STR.ko['c_'+SHOPS.books.card(g)]||'')+' (계책)'],price:g=>CARD[SHOPS.books.card(g)],effect:g=>{const c='d_'+SHOPS.books.card(g);return [W.STR.en[c],W.STR.ko[c]]},
    bar:g=>g.s.hand.length>=4?L('You already hold four stratagems. Use one first.','계책을 이미 네 개 가지고 있습니다. 하나를 먼저 쓰십시오.'):'',
    buy:g=>{const c=SHOPS.books.card(g);purse(g).gold-=CARD[c];g.s.hand.push(c);return true},thanks:['Read it under Stratagems on the map.','지도의 계책에서 볼 수 있습니다.']},
  wine:{sign:'酒',name:['Wine seller','술장수'],hello:['Travelers drink here and talk too much. Buy them a round and listen.','나그네들이 여기서 술을 마시고 말이 많아집니다. 한 잔 사고 들어 보십시오.'],
    item:['A round for the travelers','나그네들에게 술 한 잔'],price:1,effect:['They tell you the exact garrison of one rival city.','적의 성 한 곳의 정확한 병력을 알려 줍니다.'],
    bar:(g,id)=>!g.guile()||!heard(g,id).length?L('No one here has been near a rival city lately.','요즘 적의 성 근처에 다녀온 사람이 없습니다.'):'',
    buy:(g,id)=>{const at=heard(g,id)[0];purse(g).gold-=1;const n=count(g,at);return g.fill({en:'“I slept in {p:'+at+'} ten days ago. I counted the cooking fires. There are '+n+' soldiers.”',ko:'“열흘 전에 {p:'+at+'}에서 묵었습니다. 밥 짓는 불을 세어 보니 군사가 '+n+'명이었습니다.”'})}},
  silk:{sign:'布',name:['Silk merchant','비단 상인'],hello:['A robe like this tells an officer that you remember him.','이런 옷 한 벌이면 장수는 주공이 자신을 잊지 않았음을 압니다.'],
    who:(g,id)=>g.gensAt(id,g.s.player).filter(q=>q.loyal<4&&g.s.fac[q.fac].ruler!==g.s.gens.indexOf(q)).sort((a,b)=>a.loyal-b.loyal||b.atk+b.def-a.atk-a.def)[0],
    item:(g,id)=>{const q=SHOPS.silk.who(g,id);return q?['A silk robe for '+W.nm(q),W.nm(q)+'에게 줄 비단옷']:['A silk robe for an officer','장수에게 줄 비단옷']},price:3,effect:['His loyalty rises by 1. Loyal officers are hard to bribe.','그 장수의 충성이 1 오릅니다. 충성이 높으면 매수하기 어렵습니다.'],
    bar:(g,id)=>!SHOPS.silk.who(g,id)?L('Every officer here is already loyal to you.','이곳 장수들은 이미 충성스럽습니다.'):'',
    buy:(g,id)=>{const q=SHOPS.silk.who(g,id);purse(g).gold-=3;q.loyal=min(4,q.loyal+1);return true},thanks:['I will have it delivered tonight.','오늘 밤에 보내 드리겠습니다.']}
};
const of=(v,...a)=>typeof v==='function'?v(...a):v;
function shop(g,id,kind){
  const q=SHOPS[kind],b=book(g),key=id+':'+kind,price=of(q.price,g,id),own=mine(g,id);
  const why=!own?L('The guards are watching. I can’t sell to strangers today.','군사들이 지켜보고 있습니다. 오늘은 낯선 분께 팔 수 없습니다.'):b.bought[key]?L('Sold out. I’ll have more next season.','다 팔렸습니다. 다음 계절에 또 들여오겠습니다.'):q.bar?.(g,id)||(purse(g).gold<price?L('You have '+floor(purse(g).gold)+' gold. This costs '+price+'.','가진 금은 '+floor(purse(g).gold)+'입니다. 값은 '+price+'입니다.'):'');
  return {kind,sign:q.sign,name:L(...q.name),hello:L(...q.hello),item:L(...of(q.item,g,id)),price,effect:L(...of(q.effect,g,id)),why,own,
    buy(){if(why)return null;const r=q.buy(g,id);if(!r)return null;b.bought[key]=1;return typeof r==='string'?r:L(...q.thanks)}};
}

/* ---- who people are, by what they wear ---- */
const COLORS={'#b5503a':['red','붉은'],'#c99a53':['yellow-brown','황갈색'],'#e2d3ae':['cream','미색'],'#6f7f86':['gray-blue','청회색'],'#8b5b46':['brown','갈색'],'#d6b98a':['tan','베이지색'],
  '#7d9a94':['blue-green','청록색'],'#8a7f66':['olive','올리브색'],'#cfc8ae':['cream','미색'],'#5f7480':['dark blue','남색'],'#9a8468':['tan','베이지색'],'#a8b49b':['pale green','연두색']};
function looks(p){
  const P=W.figures.P,w=p.wear||[],has=k=>w.includes(P[k]);
  // [short form, as a sentence] in both languages
  const hat=has('straw')?['straw hat','밀짚모자','wore a straw hat','밀짚모자를 썼고']:has('scarf')?['head cloth','머릿수건','wore a head cloth','머릿수건을 둘렀고']:has('cap')?['black cap','검은 두건','wore a black cap','검은 두건을 썼고']:has('guan')?['tall cap','높은 관','wore a scholar’s tall cap','선비의 높은 관을 썼고']:has('buns')?['hair in buns','쪽 찐 머리','had hair tied in buns','머리를 쪽 쪘고']:['topknot, no hat','맨 상투','wore no hat, only a topknot','모자 없이 상투만 틀었고'];
  const load=has('pole')?['baskets on a pole','멜대 바구니','carried baskets on a pole','멜대로 바구니를 메고 있었습니다']:has('basket')?['basket on his back','등에 진 바구니','carried a basket on his back','등에 바구니를 지고 있었습니다']:has('parasol')?['parasol','양산','carried a parasol','양산을 들고 있었습니다']:has('bundle')?['wrapped bundle','보따리','carried a wrapped bundle','보따리를 들고 있었습니다']:['empty hands','빈손','carried nothing','빈손이었습니다'];
  return {hat,load,coat:COLORS[p.dye0]||['plain','수수한'],woman:has('buns'),key:hat[0]+'|'+load[0]};
}
function role(p){
  if(p.role)return p.role;if(p.kind==='ruler')return 'commander';if(p.kind==='court')return 'minister';if(p.kind==='soldier')return 'soldier';
  const P=W.figures.P,w=p.wear||[];
  return p.size<.7?'child':w.includes(P.pole)||w.includes(P.basket)?'porter':w.includes(P.guan)||w.includes(P.cap)?'scholar':w.includes(P.buns)?'woman':w.includes(P.straw)?'farmer':'townsman';
}
const ROLE={child:['Child','아이'],porter:['Porter','짐꾼'],scholar:['Scholar','선비'],woman:['Townswoman','아낙'],farmer:['Farmer','농부'],townsman:['Townsman','주민'],soldier:['Soldier','병사'],minister:['Minister','대신'],commander:['Commander','사령관'],magistrate:['City magistrate','현령'],rider:['Rider','기수'],
  traveler:['Traveler','나그네'],attendant:['Attendant','시녀'],officer:['Officer','장수'],partyA:['',''],partyB:['','']};

/* ---- small talk that is true ---- */
function news(g,id,p){
  const r=role(p),own=mine(g,id),f=g.s.prov[id].owner,out=[],add=(en,ko,weight=1)=>{for(let i=0;i<weight;i++)out.push({en,ko})},season=g.s.turn%4,risk=own?g.risks(id).filter(q=>q.could)[0]:null,foes=rivals(g,id),boss=W.campaign?.leader(g,id),goal=g.s.goals.find(q=>!q.done&&!q.lost);
  const big=foes.slice().sort((a,b)=>g.known(b)-g.known(a))[0],place=W.placeNote?.(id,g.year());
  if(r==='child'){add('Are you a general? My father says generals are taller.','장군님이세요? 아버지는 장군들이 더 크다고 하셨는데.');add('I can run from the gate to the palace without stopping!','저는 성문에서 궁까지 쉬지 않고 달릴 수 있어요!');add('We play attackers and defenders. I am always the wall.','우리는 공성 놀이를 해요. 저는 늘 성벽이에요.');}
  if(r==='soldier'){
    if(risk)add('Sir, {p:'+risk.from+'} could attack us. We need more men or more grain.','주공, {p:'+risk.from+'}에서 쳐들어올 수 있습니다. 군사나 군량이 더 필요합니다.',3);
    else if(own)add('No rival near us is strong enough to attack this season. The men are sleeping well.','이번 계절에는 쳐들어올 만한 적이 가까이 없습니다. 군사들이 편히 잡니다.',2);
    if(own)add('We are '+thousand(g.s.prov[id].troops)+' in this city. '+(g.s.prov[id].ready>1?thousand(max(0,min(g.s.prov[id].ready,g.s.prov[id].troops-1)))+' can march today.':'Everyone who marched is resting.'),'이 성의 병력은 '+thousand(g.s.prov[id].troops)+'명입니다. '+(g.s.prov[id].ready>1?'오늘 출전할 수 있는 병력은 '+thousand(max(0,min(g.s.prov[id].ready,g.s.prov[id].troops-1)))+'명입니다.':'다녀온 병력은 모두 쉬고 있습니다.'),2);
    if(boss)add(W.nm(boss)+' walks the wall every evening. We stand straighter when he passes.',W.nm(boss)+' 장군께서 저녁마다 성벽을 도십니다. 그때는 모두 자세를 고쳐 섭니다.');
    else add('We have no general here, only a captain. He is doing his best.','이곳에는 장군이 없고 부장뿐입니다. 그래도 애쓰고 있습니다.');
    if(!own)add('Move along. This city belongs to {f:'+f+'}.','지나가시오. 이곳은 {f:'+f+'} 땅이오.',3);
  }
  if(r==='officer'){if(risk)add('I would send more men here. {p:'+risk.from+'} is too close and too strong.','이곳에 군사를 더 보내겠습니다. {p:'+risk.from+'}{은/는} 너무 가깝고 너무 강합니다.',2);if(big)add('If we strike {p:'+big+'}, count them first. A guess costs lives.','{p:'+big+'}{을/를} 치려거든 먼저 병력을 세십시오. 짐작은 목숨을 앗아갑니다.',2);add('Whoever holds the river moves twice as fast as whoever holds the road.','강을 쥔 쪽은 길을 쥔 쪽보다 두 배 빨리 움직입니다.');add('A wall is only as strong as the supper of the men on it.','성벽은 그 위에 선 군사의 저녁밥만큼만 튼튼합니다.');}
  if(r==='attendant'){add('We change the incense every two hours, my lord, even in war.','전쟁 중에도 두 시간마다 향을 갈아 드립니다.');add('The ministers argue until the lamps go out. Then they argue in the dark.','신하들은 등불이 꺼질 때까지 다툽니다. 그다음에는 어둠 속에서 다툽니다.');}
  if(r==='porter'){add('Grain, salt, firewood. I carry what the city eats.','곡식, 소금, 장작. 이 성이 먹는 것은 다 제가 나릅니다.');if(own)add('The tax office takes in '+g.P[id].income+' gold a season here. I know, because I carry it.','이 성은 계절마다 금 '+g.P[id].income+'을 거둡니다. 제가 나르니 압니다.',2);if(big)add('The road to {p:'+big+'} is full of soldiers. I go the long way now.','{p:'+big+'}{으로/로} 가는 길에 군사가 가득합니다. 요즘은 돌아서 다닙니다.');}
  if(r==='scholar'){
    if(place&&!place.early)add(place.note[0],place.note[1],2);if(goal)add('The whole court is talking about one thing. '+W.tx({en:g.goalDef(goal.id).text.en||g.goalDef(goal.id).text,ko:''}),'조정에서는 모두 한 가지만 이야기합니다. '+(g.goalDef(goal.id).text.ko||g.goalDef(goal.id).text));
    add('An army that knows the numbers wins before it marches. Have you counted theirs?','적의 수를 아는 군대는 떠나기 전에 이긴 것입니다. 적의 수를 세어 보셨습니까?');
    const strong=g.kingdoms().filter(k=>k!==g.s.player).sort((a,b)=>g.owned(b).length-g.owned(a).length)[0];if(strong)add('{f:'+strong+'} holds '+g.owned(strong).length+' cities. At '+Math.ceil(g.ids.length*g.rules.rivalShare)+', the war is lost.','{f:'+strong+'}{은/는} 성 '+g.owned(strong).length+'곳을 차지했습니다. '+Math.ceil(g.ids.length*g.rules.rivalShare)+'곳이 되면 전쟁은 끝입니다.');
  }
  if(r==='woman'){if(risk)add('We are filling the water jars. People say {p:'+risk.from+'} will attack.','물독을 채우고 있습니다. {p:'+risk.from+'}에서 쳐들어온다고들 합니다.',2);add('My husband is in the garrison. Please don’t send him far.','남편이 이 성의 군사입니다. 먼 곳으로는 보내지 말아 주세요.');add(['The plum trees are out. My mother would have loved them.','Too hot to cook at noon. We eat after sunset.','The harvest is in. This is the good time of year.','Firewood is dear this winter.'][season],['매화가 피었습니다. 어머니가 보셨다면 좋아하셨을 텐데요.','한낮에는 더워서 밥을 못 짓습니다. 해가 져야 먹지요.','추수가 끝났습니다. 한 해 중 가장 좋은 때입니다.','올겨울은 장작값이 비쌉니다.'][season],2);}
  if(r==='farmer'){add(['We sow this month. Armies and fields don’t mix.','The fields need rain, not soldiers.','A good harvest. Take what you need, but leave the seed.','The ground is frozen. We mend tools and wait.'][season],['이달에 씨를 뿌립니다. 군대와 논밭은 어울리지 않지요.','밭에 필요한 것은 군사가 아니라 비입니다.','풍년입니다. 필요한 만큼 가져가시되 씨앗은 남겨 주십시오.','땅이 얼었습니다. 연장을 고치며 기다립니다.'][season],2);const room=own?floor(g.supply(g.s.player)-g.troops(g.s.player)):0;if(own)add(room>0?'The fields can feed '+(room*1000).toLocaleString('en-US')+' more soldiers. No more than that.':'The fields can’t feed one more soldier.',room>0?'이 땅은 군사 '+(room*1000).toLocaleString('en-US')+'명을 더 먹일 수 있습니다. 그 이상은 안 됩니다.':'이 땅으로는 군사 한 명도 더 먹일 수 없습니다.',2);}
  if(r==='townsman'||r==='rider'||r==='traveler'||!out.length){if(big)add('My cousin trades in {p:'+big+'}. He says it has '+(g.report(big).exact?thousand(g.known(big)):'between '+thousand(g.report(big).lo)+' and '+thousand(g.report(big).hi))+' soldiers.','사촌이 {p:'+big+'}에서 장사를 합니다. 군사가 '+(g.report(big).exact?thousand(g.known(big))+'명':thousand(g.report(big).lo)+'명에서 '+thousand(g.report(big).hi)+'명 사이')+'이라더군요.',2);
    add(own?'Prices are fair and the gate opens on time. Keep it that way.':'We sell to whoever holds the gate. This year it is {f:'+f+'}.',own?'물가는 적당하고 성문은 제때 열립니다. 계속 이랬으면 합니다.':'우리는 성문을 쥔 쪽에 물건을 팝니다. 올해는 {f:'+f+'}입니다.');add('Looking for the hall? Follow the main street north to the end.','관아를 찾으십니까? 큰길을 따라 북쪽 끝까지 가십시오.');}
  return out;
}
function counsel(g,id,p){
  const me=g.s.player,q=g.s.fac[me],own=mine(g,id),which=floor((p.c*97.3)%1*5);
  if(!own)return [{en:'You should not be in this hall. Leave before the guards notice.',ko:'여기 계시면 안 됩니다. 군사들이 알아채기 전에 나가십시오.'}];
  const room=floor(g.supply(me)-g.troops(me)),strong=g.kingdoms().filter(k=>k!==me).sort((a,b)=>g.knownTroops(b)-g.knownTroops(a))[0],weak=g.owned(me).filter(x=>g.adj[x].some(y=>rivals(g,x).includes(y))).sort((a,b)=>g.s.prov[a].troops-g.s.prov[b].troops)[0];
  return [[{en:'I keep the treasury. We have '+floor(q.gold)+' gold and earn '+g.income(me)+' a season.',ko:'국고를 맡고 있습니다. 금은 '+floor(q.gold)+'이고 계절마다 '+g.income(me)+'씩 들어옵니다.'}],
    [{en:room>0?'I count the granaries. We can feed '+(room*1000).toLocaleString('en-US')+' more soldiers. Recruiting costs '+g.rules.recruitCost+' gold for each thousand.':'I count the granaries. They can’t feed a larger army. Take another city first.',ko:room>0?'곳간을 맡고 있습니다. 군사 '+(room*1000).toLocaleString('en-US')+'명을 더 먹일 수 있습니다. 모병에는 천 명마다 금 '+g.rules.recruitCost+'이 듭니다.':'곳간을 맡고 있습니다. 더 큰 군대는 먹일 수 없습니다. 먼저 성을 더 얻으십시오.'}],
    [strong?{en:'I read the scouts’ reports. {f:'+strong+'} has about '+thousand(g.knownTroops(strong))+' soldiers. We have '+thousand(g.troops(me))+'.',ko:'정찰 보고를 읽습니다. {f:'+strong+'}의 군사는 '+thousand(g.knownTroops(strong))+'명쯤입니다. 아군은 '+thousand(g.troops(me))+'명입니다.'}:{en:'I read the scouts’ reports. No kingdom is left to fear.',ko:'정찰 보고를 읽습니다. 두려워할 나라가 남지 않았습니다.'}],
    [weak?{en:'I plan the border. {p:'+weak+'} worries me. Only '+thousand(g.s.prov[weak].troops)+' soldiers face the enemy there.',ko:'국경을 살핍니다. {p:'+weak+'}{이/가} 걱정입니다. 적을 마주한 군사가 '+thousand(g.s.prov[weak].troops)+'명뿐입니다.'}:{en:'I plan the border. No rival touches our land today.',ko:'국경을 살핍니다. 오늘은 우리 땅에 맞닿은 적이 없습니다.'}],
    [{en:'I build the walls. Here a defender is worth '+(g.defMult(id)*g.rules.homeGround).toFixed(1)+' attackers.',ko:'성벽을 짓습니다. 이 성에서는 수비병 한 명이 공격병 '+(g.defMult(id)*g.rules.homeGround).toFixed(1)+'명 몫을 합니다.'}]][which];
}

/* ---- errands: one for each city each season ---- */
// A case has two people, one thing to look at, and a ruling that the facts support.
const CASES=[
  {id:'ox',title:['Whose ox?','누구의 소인가'],ask:['A farmer and a soldier both claim one ox. Hear them both, then tell me who owns it.','농부와 병사가 소 한 마리를 두고 다툽니다. 둘의 말을 듣고 누구의 소인지 정해 주십시오.'],
    a:['Farmer with the ox','소를 잃은 농부'],b:['Soldier with the ox','소를 끄는 병사'],
    A:['That soldier took my ox this morning. It is my only one. It limps on its left hind leg, so I never work it hard.','저 병사가 오늘 아침 제 소를 끌고 갔습니다. 하나뿐인 소입니다. 왼쪽 뒷다리를 절어서 힘든 일은 시키지 않습니다.'],
    B:['The ox is mine. It has pulled my cart to camp every day this month. It has never limped once.','제 소입니다. 이달 내내 매일 진영까지 제 수레를 끌었습니다. 한 번도 전 적이 없습니다.'],
    look:['Ask to see the ox walk','소를 걷게 해 본다'],seen:['The ox walks across the yard. It limps on its left hind leg, and the scar is old.','소가 마당을 걷습니다. 왼쪽 뒷다리를 절고, 흉터는 오래되었습니다.'],
    rule:[['Give the ox to the farmer','소를 농부에게 준다'],['Give the ox to the soldier','소를 병사에게 준다'],['Sell the ox and split the money','소를 팔아 돈을 나눈다']],right:0,
    good:['The farmer bows until his hat falls off. By evening his village has sent its sons to join the army.','농부가 모자가 떨어지도록 절합니다. 저녁이 되자 마을에서 아들들을 군대에 보냅니다.'],bad:['The farmer walks away without a word. People on the street stop talking when you pass.','농부가 말없이 돌아섭니다. 주공이 지나가자 거리의 사람들이 입을 다뭅니다.']},
  {id:'purse',title:['The lost purse','잃어버린 돈주머니'],ask:['A merchant says a porter stole from his purse. Hear them both, then decide.','상인이 짐꾼이 돈을 훔쳤다고 합니다. 둘의 말을 듣고 판결해 주십시오.'],
    a:['Angry merchant','화난 상인'],b:['Honest-looking porter','정직해 보이는 짐꾼'],
    A:['I lost a purse with thirty coins. This porter brought it back with twenty. He owes me ten!','서른 냥이 든 돈주머니를 잃었습니다. 이 짐꾼이 가져왔는데 스무 냥뿐입니다. 열 냥을 물어내야 합니다!'],
    B:['I found it on the road with twenty coins inside. If I were a thief, why would I bring it back?','길에서 주웠을 때 스무 냥이 들어 있었습니다. 제가 도둑이면 왜 돌려드렸겠습니까?'],
    look:['Look inside the purse','돈주머니를 살핀다'],seen:['The purse is small. Twenty coins fill it to the top. Thirty could never fit.','돈주머니가 작습니다. 스무 냥이면 가득 찹니다. 서른 냥은 들어갈 수 없습니다.'],
    rule:[['The porter must pay ten coins','짐꾼이 열 냥을 물어낸다'],['This isn’t the merchant’s purse. The porter keeps it','상인의 것이 아니다. 짐꾼이 갖는다'],['Each pays half','반씩 부담한다']],right:1,
    good:['The crowd laughs at the merchant. The porters’ guild sends men to carry spears for you.','구경꾼들이 상인을 보고 웃습니다. 짐꾼들이 창을 들겠다며 군대에 들어옵니다.'],bad:['The porter pays and says nothing. No one will return a lost purse in this city again.','짐꾼이 말없이 돈을 냅니다. 이제 이 성에서는 아무도 주운 돈을 돌려주지 않을 것입니다.']},
  {id:'silk',title:['One roll of silk','비단 한 필'],ask:['Two people claim the same roll of silk, and no one saw who brought it. Hear them both, then decide.','두 사람이 같은 비단 한 필을 두고 다툽니다. 누가 가져왔는지 본 사람은 없습니다. 둘의 말을 듣고 판결해 주십시오.'],
    a:['First silk owner','첫 번째 비단 주인'],b:['Second silk owner','두 번째 비단 주인'],
    A:['I was carrying it home in the rain. He asked to shelter under it with me. Now he says it’s his!','비가 와서 비단을 쓰고 집에 가던 길이었습니다. 저 사람이 같이 비를 피하자더니 이제는 자기 것이랍니다!'],
    B:['I was carrying it home in the rain. He asked to shelter under it with me. Now he says it’s his!','비가 와서 비단을 쓰고 집에 가던 길이었습니다. 저 사람이 같이 비를 피하자더니 이제는 자기 것이랍니다!'],
    look:['Order the silk cut in half, and listen','비단을 반으로 자르라 하고 듣는다'],seen:['The first one cries out that you have ruined his work. The second one thanks you for being fair.','첫 번째 사람은 비단을 망쳤다며 울부짖습니다. 두 번째 사람은 공평하다며 고마워합니다.'],
    rule:[['The silk belongs to the one who cried out','울부짖은 사람의 것이다'],['The silk belongs to the one who thanked you','고마워한 사람의 것이다'],['Keep it for the treasury','국고에 넣는다']],right:0,
    good:['The false owner confesses. The story is told in every teahouse, and young men come to serve you.','가짜 주인이 자백합니다. 이 이야기가 찻집마다 퍼지고 젊은이들이 찾아옵니다.'],bad:['The one who cried out leaves in tears. The other one is smiling.','울부짖던 사람이 눈물을 흘리며 떠납니다. 다른 사람은 웃고 있습니다.'],source:true},
  {id:'sacks',title:['The missing grain','사라진 곡식'],ask:['Twenty sacks of army grain are gone. The storekeeper blames rats, and the driver blames the storekeeper. Decide.','군량 스무 자루가 사라졌습니다. 창고지기는 쥐 탓을 하고 마부는 창고지기 탓을 합니다. 판결해 주십시오.'],
    a:['Storekeeper','창고지기'],b:['Cart driver','마부'],
    A:['A hundred sacks came in and I locked the door myself. Rats ate twenty. No one else has a key.','백 자루가 들어왔고 제가 직접 문을 잠갔습니다. 쥐가 스무 자루를 먹었습니다. 열쇠는 저만 가지고 있습니다.'],
    B:['I delivered a hundred sacks. He counted them and signed. After that I never went inside.','백 자루를 날랐습니다. 창고지기가 세고 서명했습니다. 그 뒤로는 들어간 적이 없습니다.'],
    look:['Check the floor of the store','창고 바닥을 살핀다'],seen:['The floor is swept clean. There are no droppings and no torn sacks. Something heavy was dragged to the back door.','바닥이 깨끗합니다. 쥐똥도 찢어진 자루도 없습니다. 무거운 것을 뒷문으로 끌고 간 자국이 있습니다.'],
    rule:[['It was the rats. Buy a cat','쥐의 짓이다. 고양이를 산다'],['The driver delivered too few','마부가 덜 날랐다'],['The storekeeper stole it','창고지기가 훔쳤다']],right:2,
    good:['The sacks are under his bed. The men eat well tonight, and word spreads that this army feeds its soldiers.','그의 침상 아래에서 자루가 나옵니다. 오늘 밤 군사들이 배불리 먹고, 이 군대는 밥을 굶기지 않는다는 소문이 퍼집니다.'],bad:['More grain disappears that night. The storekeeper looks pleased.','그날 밤 곡식이 또 사라집니다. 창고지기는 만족스러워 보입니다.']}
];
const DRESS={ox:[['short','straw',0,'beard'],['armour','helmet',0,0]],purse:[['long','cap','bundle','beard'],['short','scarf','basket',0]],silk:[['long','knot',0,0],['long','scarf',0,'beard']],sacks:[['long','cap',0,'beard'],['short','straw',0,0]]};
const KINDS=['spy','case','supper','traveler'];
// What the errand needs from the street is chosen by encounter.js and kept by number.
function errand(g,id){
  const b=book(g);if(b.errand[id])return b.errand[id];
  const own=mine(g,id),n=floor(seed(g)%97)+g.s.turn+(id==='luoyang'?0:1);let kind=KINDS[(g.s.turn+(id==='luoyang'?0:1))%4];
  if(!own)kind='count';else if(kind==='traveler'&&(!g.guile()||!heard(g,id).length))kind='case';else if(kind==='spy'&&!g.guile())kind='case';
  return b.errand[id]={kind,step:0,case:kind==='case'?n%CASES.length:undefined};
}
const gift=(g,id)=>{g.addTroops(id,1);return L('1,000 volunteers join the garrison.','지원병 1,000명이 수비대에 들어옵니다.')};
function title(g,id,e){
  return e.kind==='case'?L(...CASES[e.case].title):{spy:L('Find the spy','첩자 찾기'),supper:L('Supper for the guards','수비병의 저녁'),traveler:L('The traveler at the well','우물가의 나그네'),count:L('Count the garrison','수비 병력 세기')}[e.kind];
}
// One line for the corner of the screen: what to do next.
function task(g,id,e,clue){
  if(!e||e.over||!e.step)return '';
  if(e.kind==='case')return !e.a||!e.b?L('Hear both sides','양쪽의 말을 듣기'):L('Go back to the magistrate and decide','현령에게 돌아가 판결하기');
  if(e.kind==='supper')return e.step===1?L('Buy wine for the gate guards (1 gold)','성문 수비병에게 줄 술 사기 (금 1)'):L('Take the wine to a guard at the gate','성문 수비병에게 술 가져다주기');
  if(e.kind==='traveler')return L('Find the traveler by a well. Ask about the enemy','우물가의 나그네를 찾아 적의 소식 묻기');
  if(e.kind==='count')return L('Ask a porter, a soldier and a merchant','짐꾼, 병사, 상인에게 묻기')+' ('+['porter','soldier','vendor'].filter(k=>e[k]).length+'/3)';
  if(e.kind==='spy')return clue?L('The spy: ','첩자: ')+clue:'';
  return '';
}
// The same quest seen from the map, before you walk in. Nothing when it is finished for the season.
function offer(g,id){
  const q=g.s.town?.turn===g.s.turn&&g.s.town.errand[id];
  if(q&&q.over)return '';
  if(!mine(g,id))return L('Walk in and count the garrison','성에 들어가 수비 병력 세기');
  return q&&q.step?title(g,id,q):L('The magistrate needs your help','현령이 도움을 청합니다');
}
function thank(g,id,e,good){e.over=good?'done':'failed';if(good)book(g).done++;}

// What the chart in a war room shows: the front as it stands today.
function front(){
  const g=W.game,me=g.s.player,line=g.owned(me).map(x=>({x,foe:rivals(g,x).sort((a,b)=>g.known(b)-g.known(a))[0]})).filter(q=>q.foe).sort((a,b)=>(g.known(b.foe)-g.s.prov[b.x].troops)-(g.known(a.foe)-g.s.prov[a.x].troops))[0];
  if(!line)return L('Every border is quiet. No rival touches your land.','모든 국경이 조용합니다. 맞닿은 적이 없습니다.');
  return g.fill({en:'You hold '+g.owned(me).length+' of '+g.ids.length+' cities. The weakest point is {p:'+line.x+'}: '+thousand(g.s.prov[line.x].troops)+' of yours face about '+thousand(g.known(line.foe))+' at {p:'+line.foe+'}.',ko:'성 '+g.ids.length+'곳 가운데 '+g.owned(me).length+'곳을 차지했습니다. 가장 약한 곳은 {p:'+line.x+'}입니다. 아군 '+thousand(g.s.prov[line.x].troops)+'명이 {p:'+line.foe+'}의 적 '+thousand(g.known(line.foe))+'명쯤과 마주하고 있습니다.'});
}
W.town={L,lot,front,DRESS,pick,book,shop,SHOPS,CASES,looks,role,ROLE,news,counsel,errand,offer,title,task,thank,gift,mine,heard,count,thousand,purse,rivals};
})(window.WARFARE);
