// Anchors are one-based paragraphs AFTER the chapter heading, before the
// reading view converts names. English and Chinese have different breaks.
(function(W){
'use strict';
const L=(en,ko)=>W.ui==='ko'?ko:en;
const anchors={
 // Episode id: [English paragraph, Chinese paragraph]. Multiple movements
 // in the same episode follow the order of the Story player.
 0:[37,16],102:[53,12],103:[109,21],104:[81,17],10:[95,18],105:[120,24],
 106:[55,14],107:[31,9],108:[79,17],109:[123,31],110:[56,16],111:[30,7],
 9:[39,9],8:[150,36],11:[80,16],12:[5,3],13:[105,25],1:[93,22],
 14:[96,26],2:[14,3],15:[90,29],16:[[11,17,22,31],[4,7,10,11]],
 17:[3,1],3:[48,10],18:[114,35],4:[60,19],19:[70,16],20:[60,18],
 21:[76,21],22:[104,44],5:[8,2],6:[49,7],7:[83,12],23:[115,45],24:[121,41]
};
W.passageScenes=(n,zh)=>{
 const out=[];
 for(const item of W.readingStories(n)){
  const {id,title,cuts}=item,at=anchors[id]?.[zh?1:0];
  if(!at)continue;
  const ride=cuts?.find(c=>c.ride);
  const maps=ride?[null]:cuts?[cuts.find(c=>c.board).board]:W.marches(id);
  maps.forEach((board,i)=>{
   const bridge=id===16&&[L('Dust in the woods','숲속의 흙먼지'),L('One rider on the bridge','다리 위의 한 기병'),
    L('The bridge falls','끊어진 다리'),L('Three floating bridges','세 개의 부교')][i];
   out.push({key:id+'-'+i,after:Array.isArray(at)?at[i]:at,board,ride:!!ride,
    clip:id===5?'gateMotion':id===6?'crossingMotion':null,
    title:W.nameText(id===10?L('The road to Luoyang','Luoyang으로 가는 길'):bridge||title),caption:W.nameText(ride?.line||board.caption)});
  });
 }
 return out.sort((a,b)=>a.after-b.after);
};

W.inlineStories=function(host,page,chapter,zh){
 const scenes=W.passageScenes(chapter,zh);
 if(!scenes.length)return;
 const rows=page.querySelectorAll(':scope > p'),players=new Map(),main=page.parentNode;
 let current=null;
 const pause=()=>current?.pause();
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries){
   const player=players.get(e.target);
   if(!player)continue;
   player.visible=e.isIntersecting;
   if(player.visible)player.paint();
  }
 },{root:main});
 const size=new ResizeObserver(entries=>entries.forEach(e=>{
  const p=players.get(e.target);if(p?.visible)p.paint();
 }));
 for(const scene of scenes){
  const row=rows[scene.after-1];if(!row)continue;
  const figure=document.createElement('figure');figure.className='inlineStory';figure.dataset.scene=scene.key;
  figure.innerHTML='<button type="button"><span class="sceneFrame"><canvas aria-hidden="true"></canvas></span>'+
   '<span class="sceneTrack"><i></i></span><span class="sceneBar"><span class="sceneAction"></span><span class="sceneName"></span>'+
   '<span class="sceneTime" aria-hidden="true"></span></span></button><figcaption></figcaption>';
  const find=s=>figure.querySelector(s),button=find('button'),canvas=find('canvas'),bar=find('.sceneTrack i'),clock=find('.sceneTime');
  find('.sceneName').textContent=scene.title;
  const caption=find('figcaption');caption.textContent=scene.caption;W.markNames(caption);W.linkCharacters(caption);
  const src=scene.clip&&document.getElementById(scene.clip)?.content;
  const seconds=scene.ride?10.5:scene.board.atlas?5:7;
  // Place the chapter-five fighting on the campaign map. The second
  // illustration (the mounted pursuit) belongs to the novel alone.
  const campaign=scene.key==='10-0'?W.historicalCampaign():null;
  if(campaign){
    const at=campaign.series.findIndex(t=>t.chapter===5);
    campaign.seek(at);find('.sceneName').textContent=W.nameText(campaign.series[at].title);
    caption.textContent=W.nameText(campaign.series[at].line);W.markNames(caption);W.linkCharacters(caption);
  }
  let film,video,raf=0,time=0,last=0,intro=!!src,ended=false;
  function paint(){
   if(campaign)campaign.paint(canvas,false,time/seconds);
   else if(scene.ride){film??=W.pursuitFilm(canvas);film.paint(time);}
   else if(scene.board.atlas)W.scrollMap(canvas,scene.board,time/seconds);
   else W.storyMap(canvas,scene.board,.04+.96*time/seconds);
   track();
  }
  function track(){
   const length=src?(video?.duration||15):0;
   const pos=intro?(video?.currentTime||0):time+length;
   const fraction=Math.min(1,pos/(length+seconds));
   bar.style.transform='scaleX('+fraction+')';
   const label=Math.ceil(Math.max(0,length+seconds-pos))+'s';
   if(clock.textContent!==label)clock.textContent=label;
  }
  function controls(){
   const running=current===player;
   const action=running?L('Pause','일시 정지'):ended?L('Replay','다시 재생'):time||video?.currentTime?L('Resume','계속 재생'):L('Play','재생');
   button.setAttribute('aria-label',action+' · '+scene.title);
   find('.sceneAction').textContent=action;
   button.dataset.state=running?'playing':ended?'ended':'ready';
  }
  function tick(now){
   if(current!==player)return;
   if(intro)track();
   else if(!last||now-last>=32){
    time=Math.min(seconds,time+(last?Math.max(0,now-last)/1000:0));last=now;
    paint();
    if(time>=seconds){ended=true;stop();return;}
   }
   raf=requestAnimationFrame(tick);
  }
  function stop(){
   cancelAnimationFrame(raf);video?.pause();last=0;
   if(current===player)current=null;
   controls();
  }
  function mapAfterClip(){
   if(!intro)return;
   intro=false;video.hidden=true;last=0;paint();
  }
  function play(){
   if(current===player)return stop();
   pause();
   if(ended){ended=false;time=0;film=null;intro=!!src;}
   host.pauseNarration?.();
   current=player;
   if(intro){
    if(!video){
     video=document.createElement('video');video.muted=true;video.playsInline=true;
     video.setAttribute('aria-hidden','true');video.hidden=true;
     video.onplaying=()=>{if(intro)video.hidden=false;};
     video.onended=mapAfterClip;video.onerror=mapAfterClip;
     video.src=src;find('.sceneFrame').append(video);
    }
    if(video.ended)video.currentTime=0;
    video.play().catch(e=>{if(e.name!=='AbortError'&&current===player)mapAfterClip();});
   }
   controls();paint();raf=requestAnimationFrame(tick);
  }
  const player={figure,pause:stop,paint,visible:false,resetClock(){last=0;},dispose(){
   stop();if(video){video.onplaying=video.onended=video.onerror=null;video.removeAttribute('src');video.load();}
  }};
  button.onclick=e=>{e.stopPropagation();play();};
  row.after(figure);controls();track();players.set(figure,player);observer.observe(figure);size.observe(figure);
 }
 // The shortcut lives in the existing byline. Keep older paragraph bookmarks
 // valid even when an edition gains more illustrated scenes.
 const jump=document.createElement('button');jump.type='button';jump.className='sceneJump';
 jump.textContent=L('Scenes in this chapter','이 회의 장면')+' · '+scenes.length;
 page.querySelector('aside').append(jump);
 const go=key=>{
  const b=page.querySelector('[data-scene="'+key+'"] button');
  b?.scrollIntoView({block:'center'});b?.focus({preventScroll:true});
 };
 jump.onclick=()=>{
  if(scenes.length===1)return go(scenes[0].key);
  let selected;
  W.nav.choose(jump,L('Scenes in this chapter','이 회의 장면'),scenes.map(s=>[s.key,s.title]),null,
   key=>selected=key,{kind:'episodes',finish:()=>{if(selected)requestAnimationFrame(()=>go(selected));}});
 };
 const outside=e=>{if(!e.target.closest('.inlineStory button:not(.bookPerson)'))pause();};
 host.addEventListener('click',outside,true);
 // A chapter can be taller than the intersection observer's backing layer.
 // Use intersection for painting only. Stop playback on a real scroll away.
 const scroll=()=>{
   if(!current)return;
   const bounds=main.getBoundingClientRect(),scene=current.figure.getBoundingClientRect();
   if(scene.bottom<=bounds.top||scene.top>=bounds.bottom)pause();
 };
 const reset=()=>current?.resetClock();
 document.addEventListener('visibilitychange',reset);
 main.addEventListener('scroll',scroll,{passive:true});
 return {pause,dispose(){
  observer.disconnect();size.disconnect();players.forEach(p=>p.dispose());players.clear();
  host.removeEventListener('click',outside,true);main.removeEventListener('scroll',scroll);
  document.removeEventListener('visibilitychange',reset);
 }};
};
})(window.WARFARE);
