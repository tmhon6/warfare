/* A reproducible first campaign lesson. Replay the engine's own rules, with one
   consistent roll, so going back always shows exactly the same consequences. */
(function(W){
 'use strict';
 const text=(en,ko)=>W.ui==='ko'?ko:en;
 W.watchTurn=()=>text('Tutorial','튜토리얼');
 W.firstTurn=function(scn){
   const home='hanzhong',pass='tianshui',flank='changan';
   const newBoard=()=>{
     const g=new W.Game(scn,'shu',null,()=>.5,'228');
     g.scripted=true;g.adopt('passes');
     return g;
   };
   const board=newBoard(),place=id=>W.mapName(board.P[id],false).primary;
   const a=place(home),b=place(pass),c=place(flank);
   const odds=n=>W.campaign.chance(board.forecast(home,pass,n));
   const button=(action,n)=>'[data-act="'+action+'"][data-v="'+n+'"]';
   const steps=[
    ['.objective',text('Your first goal','첫 목표'),
     text('Start at '+a+'. Capture '+b+' by the end of 230 for 12 gold. Follow the gold road to the flag.',a+'에서 출발해 230년 말까지 '+b+' 점령에 성공하면 금 12를 얻어요. 금빛 길을 따라 깃발까지 가세요.')],
    [button('route',pass),text('Plan the attack','공격 계획'),
     text('Tap '+b+' on the map or in the gold box to plan the attack. This is practice. You can also keep watching.', '지도나 금빛 칸에서 '+b+' 이름을 눌러 공격을 계획해 보세요. 연습이니 그대로 지켜봐도 돼요.')],
    ['.troopControl',text('Try a smaller force','출전 병력 조절'),
     text('The slider sets the size of the army. Sending 6,000 leaves 3,000 at home. Our chance is only '+odds(6)+'.','병력을 6천으로 줄이면 본성에 3천이 남습니다. 점령 확률은 '+odds(6)+'에 불과합니다.')],
    ['.forecast',text('Weigh the risk','승산 비교'),
     text('With 8,000, our chance rises to '+odds(8)+'. Only 1,000 will guard '+a+'.','8천을 보내면 점령 확률이 '+odds(8)+'까지 오릅니다. 하지만 '+a+' 수비대는 1천만 남습니다.')],
    ['.choices',text('Choose how to fight','전투 방식 선택'),
     text('A field win boosts the attack. We’ll choose Resolve on map and let the generals fight.','야전에서 이기면 공격력이 올라갑니다. 이번에는 지도에서 해결을 눌러 장수에게 맡깁니다.')],
    ['.cityCard',text('Take the pass','관문 점령'),
     text('We took '+b+' and earned 12 gold for the goal. The 4,000 who made it there must rest this turn.',b+' 점령으로 보상금 12를 받았습니다. 살아남은 4천은 이번 턴에 더 이동할 수 없습니다.')],
    ['#endBtn',text('What if we stop here?','지금 턴을 끝내면?'),
     text('End turn lets rivals move. Look at the road from '+c+' to '+a+'. We left it almost unguarded.','턴을 끝내면 상대가 움직입니다. '+c+'에서 '+a+'까지 오는 길을 보세요. 수비가 비었습니다.')],
    ['.cityCard',text('The counterattack','적의 반격'),
     text('Troops from '+c+' just captured '+a+'. We won the pass but lost our base. Let’s rewind.',c+'의 적군이 '+a+' 점령에 성공했습니다. 관문을 얻고 본성을 잃었습니다. 시간을 되돌려 봅시다.')],
    ['.cityCard',text('Rewind','되돌리기'),text('Can you save '+a+'? Try sending 2,000 from '+place('zitong')+'. Compare the risk with and without grain.',a+'을 지킬 수 있을까요? '+place('zitong')+'에서 2천 명을 보내고 군량 유무에 따른 위험도를 비교하세요.')],
    ['#endBtn',text('Now end the turn','이제 턴 종료'),''],
    ['.cityCard','','']
   ];
   let defense=null;
   function frame(i){
     const g=newBoard();
     let city=home,to=i>=2&&i<=4?pass:null,event=null;
     if(i>=5){
       const win=g.march(home,pass,8,{fight:false});
       g.checkGoals();
       if(i===5){city=pass;event=win;}
       if(i>=9&&defense)g.guardCity(home,defense);
       if(i===7||i===10){
         const {marches}=g.endTurn({fight:false});
         event=marches.find(m=>m.to===home);
       }
     }
     let [highlight,title,message]=steps[i];
     if(i===9){
       const n=(g.s.prov[home].troops*1000).toLocaleString('en-US');
       message=text(n+' guard '+a+'. '+(g.fed(home)?'Grain adds 50% defense. ':'No grain this turn. ')+'Let the rivals move.',a+' 수비대 '+n+'명. '+(g.fed(home)?'군량으로 수비력 +50%. ':'군량 없음. ')+'상대의 차례입니다.');
     }
     if(i===10){
       const safe=g.owns('shu',home);
       title=safe?text('The watch held','수비 성공'):text('The gate fell','수비 실패');
       message=safe?text((event?'The guards repelled the attack. ':'The stronger guard kept the rival away. ')+(defense?.grain?'The grain bonus has ended.':'Try a different order to compare.'),event?'수비대가 공격을 막았습니다.':'수비가 강해지자 적이 물러났습니다.'):
        text(a+' fell. Try 2,000 with grain, or recruit 5,000 locally.',a+'을 잃었습니다. 군량과 2천 명을 보내거나 현지에서 5천 명을 모집하세요.');
     }
     const camera=i===6||i===7?[home,flank]:i===8||i===9?[home,home]:[home,pass];
     return {g,city,to,n:i===2?6:g.maxSend(city),event,camera,highlight,title,message,guide:i<2?[home,pass]:null};
   }
   return {frame,count:steps.length,plan(accept){
     const g=frame(8).g;
     W.defenseCouncil(g,home,true,order=>{
       if(!g.guardCity(home,order))return false;
       defense=order;accept();return true;
     });
   }};
 };
 // A single overlay uses the same projected city centers in both views.
 W.lessonRoad=function(host,start,end,from,to,w,h){
   const [ax,ay]=start,[bx,by]=end;
   const a=W.mapName(from,false).primary,b=W.mapName(to,false).primary;
   const flag='<svg aria-hidden="true" viewBox="0 0 24 26"><path d="M4 24V2M5 3Q10 0 14 3T22 3V14Q18 17 14 14T5 14Z" fill="currentColor" stroke="currentColor" stroke-width="2.2"/></svg>';
   const d=Math.hypot(bx-ax,by-ay),short=d<80,r=short?11:16;
   host.innerHTML='<svg class="course" aria-hidden="true" width="100%" height="100%">'+
    [[ax,ay,'#89eeec'],[bx,by,'#ffdb68']].map(([x,y,color])=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="#191717" stroke-width="3.2"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+color+'" stroke-width="1.6"/>').join('')+
    '</svg><div class="pathLabel origin"><small>'+text('Start','출발')+'</small><strong></strong></div>'+
    '<button type="button" data-act="tryRoad" class="pathLabel destination">'+flag+'<span><small>'+text('Goal','목표')+'</small><strong></strong></span></button>';
   const place=(type,name,x,y,side)=>{
     const el=host.querySelector(type);el.querySelector('strong').textContent=name;
     const width=el.offsetWidth,height=el.offsetHeight;
     const left=side<0?x-r-4-width:x+r+4;
     el.style.left=Math.max(3,Math.min(w-width-3,left))+'px';
     el.style.top=Math.max(3,Math.min(h-height-3,y-height*.5))+'px';
   };
   place('.origin',a,ax,ay,1);place('.destination',b,bx,by,-1);
   const hit=document.createElement('button');
   hit.dataset.act='tryRoad';hit.className='roadHit';hit.tabIndex=-1;
   hit.setAttribute('aria-label',text('Plan attack on ','공격 계획 · ')+b);
   hit.style.cssText='left:'+(bx-23)+'px;top:'+(by-23)+'px';host.append(hit);
 };
 // Keep controls mounted during playback for keyboard focus and touch.
 W.lessonControls=function(host,lesson,show,leave){
   let index=0,auto=true,timer,deadline,remaining,suspended=false,done=false;
   const $=sel=>host.querySelector(sel),last=lesson.count-1;
   const back=text('Previous','이전'),next=text('Next','다음'),exit=W.nav.back();
   host.innerHTML='<div class="lessonTrack"><i></i></div><div class="lessonHead"><span></span><b></b><button class="navKey navBack" data-lesson="exit">'+exit+'</button></div>'+
      '<p aria-live="polite" aria-atomic="true"></p><div class="lessonNav"><button data-lesson="back">'+back+'</button>'+
      '<button data-lesson="toggle"></button><button data-lesson="next"></button></div>';
   const toggle=$('[data-lesson=toggle]'),advance=$('[data-lesson=next]');
   function schedule(){
     clearTimeout(timer);
     toggle.textContent=index===8?text('Restart','처음부터'):index===last?text('Retry','다시 도전'):auto?text('Ⅱ Pause','Ⅱ 일시 정지'):text('▶ Play','▶ 재생');
     if(auto&&!suspended&&index<last&&!done){
       deadline=performance.now()+remaining;
       timer=setTimeout(()=>{if(!suspended&&!done&&auto&&index<last){index++;present();}},remaining);
     }
   }
   function present(){
     if(index===8)auto=false;
     const frame=lesson.frame(index);
     host.dataset.step=index+1;
     $('.lessonHead span').textContent=W.watchTurn()+'  '+(index+1)+' / '+lesson.count;
     $('.lessonHead b').textContent=frame.title;
     $('p').textContent=frame.message;
     $('.lessonTrack i').style.width=(index+1)/lesson.count*100+'%';
     $('[data-lesson=back]').disabled=index===0;
     advance.textContent=index===8?text('Defend','수비'):index===9?text('End turn','턴 종료'):index===last?text('Finish','마치기'):next;
     show(frame);
     remaining=Math.max(5600,frame.message.length*(W.ui==='ko'?119:69))+(frame.event?1100:0);
     schedule();
   }
   // A menu suspends the clock independently of the player's Play/Pause choice.
   function action(key){
     if(done)return;
     if(key==='exit'||key==='next'&&index===last){
       done=true;clearTimeout(timer);host.onclick=null;document.removeEventListener('visibilitychange',pause);leave();return;
     }
     if(key==='redraw'){present();return;}
     if(key==='read'){
       if(!suspended&&auto&&index<last)action('toggle');
       return;
     }
     if(key==='menu'){
       if(!suspended&&auto&&index<last)remaining=Math.max(1200,deadline-performance.now());
       suspended=true;schedule();return;
     }
     if(key==='dismiss'||key==='resume'||key==='restart'){
       suspended=false;
       if(key==='restart'){index=0;auto=true;present();}
       else{if(key==='resume'&&index<last&&index!==8)auto=true;schedule();}
       toggle.focus({preventScroll:true});return;
     }
     if(suspended)return;
     if(key==='tryRoad'&&index<2){index=2;auto=false;present();return;}
     if(key==='next'&&index===8){
       lesson.plan(()=>{index=9;auto=false;present();advance.focus({preventScroll:true});});return;
     }
     if(key==='toggle'&&index===last){index=8;present();return;}
     if(key==='toggle'&&index===8){index=0;auto=true;present();return;}
     if(key==='toggle'&&index!==last){
       if(auto)remaining=Math.max(900,deadline-performance.now());
       auto=!auto;schedule();return;
     }
     index=Math.max(0,Math.min(last,index+(key==='back'?-1:1)));auto=false;
     present();
   }
   function pause(){if(document.hidden&&auto&&index<last){if(suspended){auto=false;schedule();}else action('toggle');}}
   document.addEventListener('visibilitychange',pause);
   host.onclick=e=>{const b=e.target.closest('[data-lesson]');if(b){e.stopPropagation();action(b.dataset.lesson);}};
   present();toggle.focus({preventScroll:true});
   return action;
 };
})(window.WARFARE);
