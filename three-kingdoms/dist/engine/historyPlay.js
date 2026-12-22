// A historical turn may span several campaign roads. Play the encounter on
// a two-position scenario so a pass or ford need not become a permanent city.
// The strength units are game pieces, not estimates of historical headcounts.
(function(W){
'use strict';
// Cast, order, moving side, opposing side. Separate turns can cite one chapter.
const actions={
 1:['皇甫嵩 張角','take','court','free'],2:['劉備 關羽 張飛','rally','shu'],3:['董卓 劉協','court','court'],
 4:['曹操 董卓','rally','wei'],'5-xingyang':['曹操 徐榮','repulse','wei','court'],
 '5-changan':['董卓 劉協','evacuate','court'],6:['孫堅','enter','wu'],
 8:['呂布 董卓','court','free'],9:['李傕 呂布','court','court'],10:['曹操 陶謙','withdraw','wei'],
 11:['劉備 陶謙','court','shu'],14:['曹操 劉協','escort','wei'],16:['曹操 典韋','repulse','wei','free'],
 19:['曹操 呂布','take','wei','free'],25:['袁紹 曹操','block','yuan','wei'],30:['曹操 袁紹','raid','wei','yuan'],
 32:['曹操','take','wei','yuan'],33:['曹操','take','wei','yuan'],38:['諸葛亮 劉備','council','shu'],
 41:['曹操 劉備','pursue','wei'],42:['張飛 劉備','escape','shu'],44:['諸葛亮 孫權','ally','shu'],
 49:['黃蓋 周瑜','burn','wu','wei'],50:['曹操','retreat','wei'],53:['劉備 周瑜','enter','shu'],
 59:['曹操 馬超','take','wei','free'],60:['劉璋 劉備','assist','shu'],65:['劉備 劉璋','enter','shu'],
 66:['孫權 劉備','divide','wu'],67:['曹操 張魯','take','wei','free'],72:['劉備 曹操','take','shu','wei'],
 75:['呂蒙 關羽','fleet','wu','shu'],'80-xuchang':['曹丕 劉協','court','wei'],'80-chengdu':['劉備','court','shu'],
 84:['劉備 陸遜','ambush','shu','wu'],85:['劉禪 諸葛亮','escort','shu'],90:['諸葛亮','take','shu','free'],
 91:['諸葛亮','supply','shu'],93:['諸葛亮 姜維','enter','shu'],95:['馬謖 張郃','cut','shu','wei'],
 98:['孫權','court','wu'],104:['諸葛亮 司馬懿','block','shu','wei'],107:['司馬懿 曹爽','court','wei'],
 115:['鍾會 姜維','take','wei','shu'],118:['鄧艾 劉禪','enter','wei'],119:['司馬炎','court','jin'],
 120:['王濬 孫皓','sail','jin']
};
const orders={
 take:['Advance','진군'],repulse:['Advance','진군'],block:['Approach the line','전선 접근'],ambush:['Advance into camp','진영 진입'],
 cut:['Secure the pass','길목 확보'],burn:['Launch fire ships','화공선 출격'],raid:['Raid the supplies','군량 기습'],
 fleet:['Sail upriver','상류로 진격'],sail:['Fleet advances','함대 진격'],rally:['Rally volunteers','의병 모집'],
 evacuate:['Move the court','조정 이전'],court:['Change of power','권력 이동'],escort:['Escort the court','황실 호위'],
 enter:['Enter the city','입성'],council:['Plan the alliance','동맹 논의'],ally:['Send an envoy','사신 파견'],
 withdraw:['Withdraw','철군'],escape:['Guard the crossing','나루 방어'],pursue:['Cavalry pursuit','기병 추격'],
 retreat:['Fleet withdraws','함대 철수'],assist:['Reinforce','원군 파견'],divide:['Transfer control','영토 인계'],supply:['Move supplies','군량 운송']
};
const results={
 take:['Position taken','거점 점령'],repulse:['Attack repelled','공격 격퇴'],block:['Advance halted','진격 저지'],
 ambush:['Camps burned','진영 화재'],cut:['Water supply cut','식수 차단'],burn:['Enemy fleet breaks','적 함대 퇴각'],
 raid:['Grain depot burned','군량고 소실'],fleet:['River port taken','강변 거점 점령'],sail:['Surrender','항복'],
 rally:['Volunteers assembled','의병 집결'],evacuate:['Court relocated','조정 이전 완료'],court:['New leadership','새 지배자'],
 escort:['Court arrives','조정 도착'],enter:['Gates opened','성문 개방'],council:['Strategy agreed','계책 결정'],
 ally:['Alliance formed','동맹 성립'],withdraw:['Army withdraws','철군 완료'],escape:['Civilians reach safety','백성 피신'],
 pursue:['Rear guard reached','후위 부대 도달'],retreat:['Fleet regroups','함대 재집결'],assist:['Reinforcements arrive','원군 도착'],
 divide:['Territory divided','영토 분할'],supply:['Supplies delivered','군량 도착']
};
const tactics={flank:['Flank','우회'],charge:['Charge','돌격'],hold:['Hold','방어'],fire:['Fire','화공']};
W.storyOrder=function(replay,index){
 const {game,series,word}=replay,item=series[index],{from,to,chapter,year}=item;
 const [cast,kind,att,def]=actions[chapter+'-'+to]||actions[chapter],people=cast.split(' ');
 const loss=['repulse','block','ambush','cut'].includes(kind),local=from===to;
 const water=['fleet','sail','retreat','burn'].includes(kind);
 const style=water?'boat':({pursue:'hero',escape:'people',evacuate:'people',supply:'wagon',escort:'wagon',ally:'hero',council:'hero'})[kind]||'men';
 const color=side=>game.F[side||'free'].color;
 const a=local?'camp':from,b=to;
 const province=(id,f,n)=>({...game.P[id],id,owner:f,troops:n,income:2,terrain:game.P[id]?.terrain||'plain'});
 const factions=[att,...(def?[def]:[])].map(id=>({id,color:color(id)}));
 const scn={id:'story',startYear:year,factions,links:[[a,b]],terrain:game.scn.terrain,
    provinces:[province(a,att,9),province(b,def||att,5)],generals:[]};
 // Deploy only the participating officers. Never move a save's generals.
 for(const [j,key] of people.entries()){
   const officer=game.scn.generals.find(g=>g.name.hanja===key);
   if(!officer)continue;
   const guard=j&&def&&kind!=='burn'&&chapter!==16;
   scn.generals.push({...officer,fac:guard?def:att,at:guard?b:a,from:year,died:year+1});
 }
 const engine=new W.Game(scn,att,null,()=>.5),s=engine.s;
 const mode={kind,people,style,local,engine,att,def,loss,palette:[color(att),color(def)],
   label:word(...orders[kind]),result:word(...results[kind]),tactic:k=>W.shapeName(k)};
 if(def){
   // Balance the opening lines against this position's terrain and officers.
   const force=Math.max(3,Math.round(8/engine.forecast(a,b,8)));
   s.prov[a].ready=s.prov[a].troops=force+1;
   const {b:battle}=engine.march(a,b,force,{fight:true});
   battle.duel.won='tie'; // Formations are already in contact.
   mode.battle=battle;
   mode.round=choice=>{
     if(battle.over)return;
     const t=battle.round;
     let attack=['flank','charge','hold'][t],defend=['hold','flank','charge'][t];
     if(loss)[attack,defend]=[defend,attack];
     if(!t&&['burn','raid'].includes(kind))attack='fire';
     if(!t&&kind==='ambush')defend='fire';
     if(choice){attack=choice;defend=battle.aiNext;mode.last=defend;mode.previous=attack;}
     engine.clash(battle,attack,defend);
     if(battle.over)mode.event=engine.conclude(battle);
     else if(mode.manual)mode.readLine();
   };
   // Once per battle, spend your scout to see an actual order. Otherwise read the line.
   // The historical playback above does not consult this RNG.
   mode.vary=(random=Math.random)=>{
     mode.manual=battle.formations=true;engine.rnd=random;
     mode.scout=-1;mode.last=null;battle.fireD=false;
     mode.readLine=()=>{
       const lean=engine.lean(battle,'D');
       mode.likely=Object.keys(lean).sort((a,b)=>lean[b]-lean[a])[0];
       mode.chance=Math.round(100*lean[mode.likely]/Object.values(lean).reduce((a,b)=>a+b,0));
     };
     battle.aiNext=engine.aiTactic(battle,'D');mode.readLine();
   };
   mode.scoutNow=()=>{if(mode.manual&&!battle.over&&mode.scout===-1)mode.scout=battle.round;};
 }else if(kind!=='court'&&kind!=='council'){
   mode.move=()=>{if(!mode.event)mode.event=engine.march(a,b,6);};
 }
 return mode;
};
})(window.WARFARE);

// Synchronize a local, playable encounter with the dated campaign snapshots.
// Only a finished historical order advances ownership on the chronicle map.
(function(W){
'use strict';
const clip=t=>Math.min(1,Math.max(0,t));
const smooth=t=>clip(t)*clip(t)*(3-2*clip(t));
W.historyBoard=function(replay,canvas,strip,controls,reduced){
 const {series,game,word}=replay,status=strip.querySelector('span'),command=strip.querySelector('button');
 let order,index,wide=false,flight,manual=false,finished=false,lastFrame=-1,progress=0;
 function load(n,travel){
   index=n;manual=false;finished=false;progress=0;
   replay.seek(n);order=W.storyOrder(replay,n);
   if(n>0)for(const id of game.ids)game.s.prov[id].owner=series[n-1].owners[id];
   command.hidden=!order.battle;
   command.textContent=word('Take command','직접 지휘');
   controls.hidden=true;controls.replaceChildren();lastFrame=-1;
   status.textContent=order.label;
   flight=!reduced&&travel?W.mapFlight(canvas,game,series[n],wide):null;
   return order.people;
 }
 function extent(value){
   wide=value;flight=!reduced?W.mapFlight(canvas,game,series[index],wide):null;
 }
 function describe(){
   const b=order.battle;
   let s=order.label;
   if(manual&&order.event)s=order.event.kind==='win'?word('You broke through','돌파 성공'):word('Your attack was repelled','공격 실패');
   else if(finished)s=order.result;
   else if(b?.round){
     const {tA,tD}=b.log.at(-1);
     s=word('Round ','교전 ')+b.round+' · '+order.tactic(tA)+' / '+order.tactic(tD);
   }
   if(status.textContent!==s)status.textContent=s;
 }
 function controlsForRound(){
   const b=order.battle;
   const button=(action,label)=>'<button data-order="'+action+'">'+label+'</button>';
   const side=W.nm(game.F[order.att]),seen=order.last?
     order.tactic(order.previous)+' / '+order.tactic(order.last)+' · '+W.formationReason(order.previous,order.last)+'<br>':'';
   if(b.over){
     const won=order.event?.kind==='win';
     // Keep a record of the story battles won, on this device.
     let wins=[];try{wins=JSON.parse(localStorage.getItem('warfare.story.wins')||'[]');}catch{}
     if(won&&!wins.includes(index)){wins.push(index);try{localStorage.setItem('warfare.story.wins',JSON.stringify(wins));}catch{}}
     const verdict=won?(order.loss?word('Victory! In history this attack failed. You changed the day.','승리! 역사에서는 실패한 공격입니다. 결과를 바꾸었습니다.'):word('Victory, as in history.','승리! 역사와 같은 결과입니다.')):
       (order.loss?word('Beaten back, as in history.','패배. 역사와 같은 결과입니다.'):word('Beaten back. In history this attack succeeded.','패배. 역사에서는 성공한 공격입니다.'));
     controls.innerHTML='<p>'+seen+'<b>'+verdict+'</b> '+word('Story battles won: ','이긴 이야기 전투: ')+wins.length+
       '<br><small>'+word('Rewrite history starts a separate campaign. Your original save is safe.','새 역사는 별도의 캠페인에 저장됩니다. 기존 세이브는 유지됩니다.')+'</small></p><div>'+
       button('history',word('Continue history','역사 계속'))+button('rewrite',word('Rewrite history','역사 바꾸기'))+button('retry',word('Retry','재도전'))+'</div>';
   }else{
     const intel=order.scout===b.round?word('Confirmed · ','정찰 확인 · ')+order.tactic(b.aiNext):
       word('Likely · ','예상 · ')+order.tactic(order.likely)+' '+order.chance+'%';
     const hint=side+' · '+(b.round+1)+'/3 · '+intel+'<br>'+seen;
     controls.innerHTML='<p>'+hint+'</p><div>'+['charge','hold','flank'].map(k=>
       button(k,order.tactic(k)+'<small>'+word('Beats ','우세 · ')+order.tactic(W.counterTo[W.counterTo[k]])+'</small>')).join('')+
       '</div>'+(order.scout<0?button('scout',word('Scout once','정찰 1회')):'');
   }
   controls.hidden=false;
 }
 function take(){
   order=W.storyOrder(replay,index);order.vary?.();manual=true;finished=false;progress=.48;flight=null;
   if(index>0)for(const id of game.ids)game.s.prov[id].owner=series[index-1].owners[id];
   command.hidden=true;controlsForRound();
 }
 function choice(action){
   if(action==='retry')take();
   else if(action==='scout'&&manual){order.scoutNow();controlsForRound();}
   else if(manual&&!order.battle.over&&['charge','hold','flank'].includes(action)){
     order.round(action);progress=order.event?1:.48+.12*order.battle.round;controlsForRound();
   }
 }
 function render(now,time,dirty){
   if(flight){
     if(flight.paint(now))return;
     flight=null;dirty=true;
   }
   if(!dirty&&!manual&&now-lastFrame<32)return;
   lastFrame=now;
   if(!manual){
     progress=time;
     const b=order.battle;
     while(b&&!b.over&&progress>=.43+.145*b.round)order.round();
     if(progress>=.65)order.move?.();
     if(!finished&&progress>=.81){
       finished=true;replay.seek(index);
     }
   }
   describe();replay.paint(canvas,wide);
   if(canvas.turnPose)pieces(reduced&&!manual?(progress<.43?0:progress<.81?.5:1):progress);
 }
 function pieces(t){
   const {from,to}=series[index],b=order.battle;
   const c=canvas.getContext('2d'),{w,h}=canvas.turnPose;
   const a=W.boardPosition(canvas,game,from),z=W.boardPosition(canvas,game,to);
   if(!w||!h)return;
   const u=wide ? .62 : Math.min(1.25,Math.max(.78,w/455));
   c.save();c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   if(order.local){a.x-=Math.min(w*.33,120);a.y+=39*u;}
   const dx=z.x-a.x,dy=z.y-a.y,d=Math.max(1,Math.hypot(dx,dy)),vx=dx/d,vy=dy/d;
   const count=b?Math.max(1,Math.ceil(6*b.A/b.A0)):order.style==='hero'?1:5;
   const approach=smooth(t/(b ? .43 : .64));
   const resolved=manual?(order.event?1:0):smooth((t-.735)/.22);
   const win=order.event?.kind==='win';
   const water=order.style==='boat';
   const contact=Math.max(0,d-47*u),front=b?contact*approach+(win?d-contact:-contact)*resolved:d*approach;
   const action=b?.log.at(-1);
   const mark=(distance,side,unit,rank,offset=0)=>{
     const x=a.x+distance*vx-vy*offset,y=a.y+distance*vy+vx*offset;
     W.storyPiece(c,x,y,unit,u,side,t*1.7,rank,order.palette);
   };
   c.globalAlpha=reduced?1:Math.min(1,.7+5*t);
   if(b){
     const defenders=Math.max(1,Math.ceil(5*b.D/b.D0));
     c.save();if(win)c.globalAlpha*=1-resolved;
     for(let i=defenders-1;i>=0;i--){
       const offset=i%2?13:-11;
       mark(d-13*u+Math.floor(i/2)*12*u,1,water?'boat':'men',i,i===0?0:u*offset);
     }
     c.restore();
   }
   if(resolved>.7&&!manual)c.globalAlpha*=1-smooth((resolved-.7)/.3);
   if(order.kind!=='court'&&order.kind!=='council'){
     for(let i=(water?Math.min(count,2):count)-1;i>=0;i--){
       const off=action?.tA==='flank'?18*u*Math.sin(Math.PI*clip(t/.85)):0;
       const step=water?i*38:Math.floor(i/2)*12;
       const unit=order.kind==='burn'&&!resolved?'fire':order.style;
       mark(front-step*u,0,unit,i,(i&&!water?(i%2?9:-9)*u:0)+off);
     }
   }else{
     // A court decision has no invented march. Mark the seat of power.
     c.beginPath();c.arc(z.x,z.y,u*(22+9*smooth(t/.7)),0,Math.PI*2);
     c.strokeStyle='#ffdb92';c.lineWidth=2;c.stroke();
   }
   c.restore();
 }
 return {load,extent,render,take,choice,get outcome(){return manual&&order?.event?order.event.kind:null;},get traveling(){return !!flight;},get manual(){return manual;}};
};
})(window.WARFARE);
