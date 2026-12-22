/* Opening council and the live overview share the same city positions,
   objectives and ownership. A suggestion never issues an order. */
(function(W){
'use strict';
const L=(en,ko)=>W.ui==='ko'?ko:en;
W.campaignFocus=(game,selected)=>{
 const s=game.s,me=s.player,ours=id=>game.owns(me,id);
 const goal=s.goals.find(g=>!g.done&&!g.lost);
 const def=goal&&game.goalDef(goal.id);
 const goals=Array.from((def?.text.en||'').matchAll(/\{p:(\w+)\}/g),m=>m[1]);
 if(me==='lord'&&!s.turn&&!game.secured()&&!goals.length){
  const base=s.fac[me].capital;
  const target=base&&game.adj[base].filter(id=>!ours(id)&&!game.pact(me,s.prov[id].owner))
    .sort((a,b)=>game.forecast(base,b,game.maxSend(base))-game.forecast(base,a,game.maxSend(base)))[0];
  if(target)goals.push(target);
 }
 const goalCity=goals.find(id=>!ours(id))||goals.slice().sort((a,b)=>s.prov[a].troops-s.prov[b].troops)[0];
 let home=selected&&s.prov[selected]?.owner===me?selected:null;
 if(!home&&goalCity){
  const bases=game.adj[goalCity].filter(ours);
  home=ours(goalCity)?goalCity:bases.sort((a,b)=>game.maxSend(b)-game.maxSend(a))[0];
 }
 home??=game.owned(me).find(id=>s.fac[me].capital===id)||game.owned(me)[0];
 const city=id=>W.nm(game.P[id]);
 let advice='',action='';
 if(home&&!s.over&&goalCity){
  const rival=game.adj[home].filter(id=>!ours(id)&&!game.pact(me,s.prov[id].owner))
    .sort((a,b)=>s.prov[b].troops-s.prov[a].troops)[0];
  if(goals.includes(home)&&ours(home)){
   action='guard';
   const threat=rival?L(city(rival)+' is nearby. ',city(rival)+' 방면을 경계하세요. '):'';
   advice=threat+(s.grainWatch?.turn!==s.turn&&s.fac[me].gold>=game.guardPrice()?
    L('Choose Defend and send '+(game.guardPrice()?'grain for 2 gold':'1 grain')+' to raise defense by 50% this turn.','수비에서 '+(game.guardPrice()?'금 2로 군량을':'군량 1을')+' 보내면 이번 턴 방어력이 50% 올라요.'):
    L('Keep troops here to protect the city.','병력을 남겨 성을 지키세요.'));
  }else if(!ours(goalCity)&&game.pact(me,s.prov[goalCity].owner)){
   const pact=game.pact(me,s.prov[goalCity].owner);
   action='pact';
   advice=L('A pact protects '+city(goalCity)+' until '+game.date(pact.until)+'. Gather troops at '+city(home)+' while you wait.',
    game.date(pact.until)+'까지 협약으로 '+city(goalCity)+' 공격이 제한됩니다. 그동안 이곳에 병력을 모으세요.');
  }else if(!ours(goalCity)&&game.adj[home].includes(goalCity)){
   const n=game.maxSend(home);
   if(n&&W.captureChance(game.forecast(home,goalCity,n))>=.5){
    action='attack';
    advice=L('Tap '+city(goalCity)+' to check the odds. Leave enough troops to guard '+city(home)+'.',
      city(goalCity)+' 방면의 승산을 확인하고 '+city(home)+' 수비 병력을 남기세요.');
   }else if(game.gatherPlan(home,Infinity,goalCity).max){
    action='gather';
    advice=L('Use Gather troops in '+city(home)+' before attacking '+city(goalCity)+'. Check the odds again next season.',
     '먼저 병력 집결을 누르세요. 다음 계절에 '+city(goalCity)+'의 승산을 확인하세요.');
   }else advice=L('Build up your army before attacking.','공격하기 전에 병력을 더 모으세요.');
  }
 }
 if(action==='gather'&&s.prov[home].ready<s.prov[home].troops-1){
   action='city';
   advice=L('Reinforcements in '+city(home)+' are resting. End the season, then check the odds at '+city(goalCity)+'.',
   city(home)+'의 지원군이 쉬고 있습니다. 이번 계절을 마치고 '+city(goalCity)+'의 승산을 확인하세요.');
 }
 if(game.secured()){advice=W.securedRule();action='city';}
 if(me==='lord'&&home&&goalCity&&action===''&&!game.secured()){
  advice=L('Recruit at '+city(home)+' before challenging '+city(goalCity)+'.',city(home)+'에서 병력을 모집해 '+city(goalCity)+' 공략을 준비하세요.');
 }
 return {home,goals,goalCity,def,advice,action};
};
W.campaignOverview=(g,focus,first,fill)=>{
 const s=g.s,me=s.player,{home,def,goals,advice}=focus;
 const name=id=>W.nm(g.P[id]),count=g.owned(me).length;
 const total=g.scn.provinces.length,win=g.targetCities();
 const where=home?name(home):'',king=W.nm(g.F[me]);
 const title=me==='lord'?g.rulerName(me)+' · '+king:L('You lead ','내 세력 · ')+king;
 const key=g.scn.factions.filter(f=>!s.path?.branch||f.neutral||s.fac[f.id].alive).sort((a,b)=>(b.id===me)-(a.id===me)).map(f=>
  '<span class="'+(f.id===me?'mine':'')+'">'+W.factionMark(f)+(f.neutral?W.nm(f):W.kingdomName(f.name,true))+' <b>'+g.owned(f.id).length+'</b></span>').join('');
 const goal=def?fill(def.text):L('Unite the land','천하 통일');
 return '<section class="openingMap"><div class="openingWho"><strong>'+W.factionMark(g.F[me])+title+'</strong><span>'+g.date()+'</span></div>'+
  (s.path?.branch?'<p class="openingWin">'+L('Rewrite history · Chapter ','새 역사 · 제')+s.path.branch.chapter+L(' · Separate save','회 · 별도 저장')+'</p>':'')+
  '<canvas width="1000" height="700" role="img" aria-label="'+title+' · '+where+' · '+goals.map(name).join(', ')+'"></canvas>'+
  '<div class="openingKey">'+key+'</div>'+
  '<p class="openingWin">'+(s.path?.grand?L(count+' cities · Hold 24 of '+total+' to win, before a rival holds 19. Take up to two per season.',count+'개 성 · 다른 나라가 19개를 차지하기 전에 '+total+'개 가운데 24개를 차지하세요. 한 계절에 두 성까지 얻을 수 있습니다.'):L('You hold '+count+' of '+total+' cities. Win by holding '+win+' or defeating both rivals.',
    '전체 성 '+total+'개 중 '+count+'개를 보유합니다. '+win+'개를 차지하거나 다른 두 나라를 멸망시키면 승리합니다.'))+'</p>'+
  '<div class="openingGoal"><strong>'+L(first?'First goal':'Goal',first?'첫 목표':'목표')+'</strong> '+goal+'</div>'+
  (home?'<p class="openingTip"><b>'+L(first?'First move':'Focus on '+where,first?'첫 행동':'거점 · '+where)+'</b> '+advice+'</p>':'')+'</section>';
};
W.paintOverview=(canvas,g,{home,goals,goalCity})=>{
 const c=canvas.getContext('2d'),{prov,player}=g.s,ps=g.scn.provinces;
 // Use the story relief as a base. All markers sit on campaign coordinates.
 c.save();c.scale(1,700/820);c.fillStyle='#214651';c.fillRect(0,0,1000,820);W.outlands(c,.5);
 c.drawImage(W.storyTerrain(),0,0,1000,820);
 c.fillStyle='#10202770';c.fillRect(0,0,1000,820);
 for(const [a,b] of g.scn.links){
  const front=home&&[a,b].includes(home),route=front&&[a,b].includes(goalCity)&&home!==goalCity;
  c.beginPath();c.moveTo(g.P[a].x,g.P[a].y);c.lineTo(g.P[b].x,g.P[b].y);
  c.lineWidth=route?10:front?5:3;c.strokeStyle=route?'#ffd475':front?'#ffe7a0bd':'#ffe4ae57';c.stroke();
 }
 c.restore();
 const point=p=>[p.x,p.y*700/820];
 for(const p of ps){
  const [x,y]=point(p),f=g.F[prov[p.id].owner];
  const hit=p.id===home,goal=goals.includes(p.id);
  if(hit||goal){
   c.beginPath();c.arc(x,y,31,0,Math.PI*2);c.fillStyle='#151921';c.fill();
   c.lineWidth=6;c.strokeStyle=hit?'#ffcf63':'#fff7dd';c.stroke();
  }
  c.save();c.translate(x,y);c.scale(2.35,2.35);
  W.factionPin(c,0,0,(hit||goal?19:f.id===player?17:14)/2.35,f,hit);c.restore();
 }
 // Place callouts in the empty margins to keep neighbors and roads visible.
 function tag(id,isBase){
  const p=g.P[id],[x,y]=point(p),side=x<500?-1:1;
  const label=W.mapName(p,false).primary+' '+W.mapArmy(prov[id].troops);
  c.font='bold 43px sans-serif';c.textBaseline='middle';c.textAlign='center';
  const w=Math.min(339,c.measureText(label).width+36),h=62;
  const bx=side<0?9:991-w;
  let best=0,score=Infinity;
  for(let by=8;by<=630;by+=8){
   let cost=Math.abs(y-by-h/2);
   for(const city of ps){
    const [px,py]=point(city);
    if(px>bx-25&&px<bx+w+25&&py>by-25&&py<by+h+25)cost+=city.id===id?9000:300;
   }
   if(tags.some(t=>bx<t.x+t.w+6&&bx+w>t.x-6&&Math.abs(by-t.y)<h+10))cost+=9000;
   if(cost<score){score=cost;best=by;}
  }
  tags.push({x:bx,y:best,w});
  const gold=isBase?'#ffda85':'#fff7e3',end=side<0?bx+w:bx,angle=Math.atan2(best+h/2-y,end-x);
  c.beginPath();c.moveTo(x+31*Math.cos(angle),y+31*Math.sin(angle));c.lineTo(end,best+h/2);
  c.strokeStyle='#121417';c.lineWidth=11;c.stroke();c.strokeStyle=gold;c.lineWidth=5;c.stroke();
  c.lineJoin='round';c.strokeStyle='#161b1cdb';c.lineWidth=9;c.strokeText(label,bx+w/2,best+h/2+2,w-20);
  c.fillStyle=gold;c.fillText(label,bx+w/2,best+h/2+2,w-20);
 }
 const tags=[];
 if(home)tag(home,true);
 for(const id of goals)if(id!==home)tag(id,false);
};
// North stays up. The terrain, roads and cities share one transform. Only
// the captions move to make room for other cities or longer name spellings.
function roadLayout(points,w,h){
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const west=Math.min(...xs),east=Math.max(...xs),north=Math.min(...ys),south=Math.max(...ys);
 const k=Math.min(1.7,(w-54)/(east-west),(h-68)/(south-north));
 const left=(w-(west+east)*k)/2,top=(h-(north+south)*k)/2;
 const towns=points.map(p=>({...p,x:left+k*p.x,y:top+k*p.y}));
 const [base,...near]=towns;
 const marks=towns.map(({x,y})=>({x:x-17,y:y-17,w:34,h:34}));
 const overlaps=(a,b)=>a.x<b.x+b.w+3&&b.x<a.x+a.w+3&&a.y<b.y+b.h+3&&b.y<a.y+a.h+3;
 const clamp=(x,max)=>Math.max(4,Math.min(max-4,x));
 // Try the open side of each city first, away from its roads.
 const options=towns.map(({x,y,width:tw,height:th})=>{
   const spots=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1],[1.25,.4],[-1.25,.4],[1.25,-.4],[-1.25,-.4]];
   for(const dx of [0,.65,-.65,1.65,-1.65])for(const dy of [1.35,-1.35])spots.push([dx,dy]);
   return spots.map(([dx,dy],j)=>{
     const gap=22;
     const a=x+dx*(gap+tw/2)-tw/2,b=y+dy*(gap+th/2)-th/2;
     const box={x:clamp(a,w-tw),y:clamp(b,h-th),w:tw,h:th};
     let cost=j+Math.abs(a-box.x)+Math.abs(b-box.y);
     const center=[box.x+tw/2,box.y+th/2],ownDist=Math.hypot(center[0]-x,center[1]-y);
     for(const mark of marks){
       if(overlaps(box,mark))cost+=1000;
       const dist=Math.hypot(center[0]-mark.x-17,center[1]-mark.y-17);
       if(dist+2<ownDist)cost+=45+ownDist-dist;
     }
     for(const end of near){
       const u=end.x-base.x,v=end.y-base.y;
       const t=Math.max(0,Math.min(1,((box.x+tw/2-base.x)*u+(box.y+th/2-base.y)*v)/(u*u+v*v)));
       if(overlaps(box,{x:base.x+u*t,y:base.y+v*t,w:0,h:0}))cost+=35;
     }
     return {...box,cost};
   }).sort((a,b)=>a.cost-b.cost).slice(0,14);
 });
 // Bound the search by the lowest remaining cost, even for large fonts.
 const remaining=Array(towns.length+1).fill(0);
 for(let i=towns.length-1;i>=0;i--)remaining[i]=remaining[i+1]+options[i][0].cost;
 let best=[],score=Infinity,trials=0;
 function place(labels,cost){
   if(++trials>18000||cost+remaining[labels.length]>=score)return;
   if(labels.length===towns.length){best=labels;score=cost;return;}
   for(const box of options[labels.length]){
     if(cost+box.cost+remaining[labels.length+1]>=score)break;
     place([...labels,box],cost+box.cost+(labels.some(a=>overlaps(a,box))?1000:0));
   }
 }
 place([],0);
 // On a particularly narrow map, use a free patch of terrain and
 // connect the displaced label back to the town with a thin leader.
 if(score>=1000)best.forEach((box,i)=>{
   if(!marks.some(mark=>overlaps(box,mark))&&!best.some((q,j)=>i!==j&&overlaps(q,box)))return;
   let min=Infinity;
   for(let y=4;y<h-box.h-3;y+=5)for(let x=4;x<w-box.w-3;x+=5){
     const slot={x,y,w:box.w,h:box.h};
     if(marks.some(q=>overlaps(q,slot))||best.some((q,j)=>i!==j&&overlaps(q,slot)))continue;
     const dist=Math.hypot(x+box.w/2-towns[i].x,y+box.h/2-towns[i].y);
     if(dist<min){min=dist;best[i]=slot;}
   }
 });
 return {k,left,top,towns,labels:best};
}
W.paintRoadMap=(map,g)=>{
 const dense=map.querySelectorAll('.roadStop small').length;
 map.style.height=Math.min(470,320+Math.max(0,dense-2)*17)+'px';
 const w=map.clientWidth,h=map.clientHeight;
 if(!w||!h)return;
 const points=Array.from(map.querySelectorAll('.roadStop'),el=>{
   const city=g.P[el.dataset.v],caption=el.querySelector('span');
   return {x:city.x,y:city.y,el,caption,width:caption.offsetWidth,height:caption.offsetHeight};
 });
 const {k,left,top,towns,labels}=roadLayout(points,w,h);
 const canvas=map.querySelector('canvas'),ratio=Math.min(window.devicePixelRatio||1,2);
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
 const c=canvas.getContext('2d');
 c.scale(ratio,ratio);c.fillStyle='#214651';c.fillRect(0,0,w,h);
 c.save();c.translate(left,top);c.scale(k,k);
 W.outlands(c,k);c.drawImage(W.storyTerrain(),0,0,1000,820);c.restore();
 c.fillStyle='#0e1b20a1';c.fillRect(0,0,w,h);
 const [base,...near]=towns;
 for(const end of near){
   const picked=end.el.classList.contains('picked');
   c.beginPath();c.moveTo(base.x,base.y);c.lineTo(end.x,end.y);
   c.strokeStyle='#161712b3';c.lineWidth=picked?5:3.5;c.stroke();
   c.strokeStyle=picked?'#ffca5f':'#ffedbc';c.lineWidth=picked?3:1.65;c.stroke();
 }
 towns.forEach(({x,y,el,caption},i)=>{
   const box=labels[i],u=Math.max(box.x,Math.min(x,box.x+box.w)),v=Math.max(box.y,Math.min(y,box.y+box.h));
   if(Math.hypot(u-x,v-y)>25){
     c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=1;c.strokeStyle='#ffe8abdb';c.stroke();
   }
   const art=W.cityTile(el.dataset.v);
   if(art)c.drawImage(art,x-17,y-21,34,34);
   el.classList.toggle('hasTown',!!art);
   el.style.left=x+'px';el.style.top=y+'px';
   caption.style.left=(22+labels[i].x-x)+'px';caption.style.top=(22+labels[i].y-y)+'px';
 });
};
})(window.WARFARE);
