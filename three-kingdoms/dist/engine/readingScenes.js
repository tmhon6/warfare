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

// What each scene means for the story: the picture shows where and how, this says why it matters.
const why={
 '0-0':['This first fight turns three strangers into commanders. Their small band beats a Yellow Turban force many times its size, and their names begin to spread.','이 첫 싸움에서 세 사람은 처음으로 군사를 이끕니다. 적은 수로 훨씬 많은 황건적을 물리치면서 이름이 알려지기 시작합니다.'],
 '102-0':['Liu Bei gives up his first post rather than bribe an inspector. Meanwhile the quarrel at court over who rules for the boy emperor opens the door to Dong Zhuo.','유비는 감찰관에게 뇌물을 주느니 첫 벼슬을 버립니다. 그사이 어린 황제를 둘러싼 조정의 다툼이 동탁에게 길을 열어 줍니다.'],
 '103-0':['Dong Zhuo wins over Lü Bu with gold and the horse Red Hare. With the best warrior of the age beside him, no one in Luoyang can stop him.','동탁은 황금과 적토마로 여포를 자기 편으로 만듭니다. 당대 최고의 무장을 얻은 그를 낙양에서는 아무도 막지 못합니다.'],
 '104-0':['Cao Cao fails to kill Dong Zhuo and flees east. At home in Chenliu he raises the army that begins the war against Dong Zhuo.','조조는 동탁 암살에 실패하고 동쪽으로 달아납니다. 고향 진류에서 모은 군사가 동탁 토벌의 시작이 됩니다.'],
 '10-0':['Guan Yu is still an unknown mounted archer when he kills Hua Xiong, the champion no ally could beat. It is the moment the lords first notice the three brothers.','아직 이름 없는 마궁수였던 관우가 연합군 누구도 이기지 못한 화웅을 벱니다. 제후들이 세 형제를 처음 눈여겨보는 순간입니다.'],
 '105-0':['Lü Bu on Red Hare is too much for any one man. It takes all three brothers together to drive him back at Hulao Pass.','적토마를 탄 여포는 혼자서는 당해 낼 수 없습니다. 호로관에서 세 형제가 함께 덤벼서야 그를 물러나게 합니다.'],
 '106-0':['Sun Jian finds the imperial seal in a well in the ruined capital and hides it. The alliance against Dong Zhuo falls apart over it.','손견은 폐허가 된 도성의 우물에서 옥새를 찾아 숨깁니다. 이 일로 반동탁 연합은 깨지고 맙니다.'],
 '107-0':['With Dong Zhuo out of reach, the allies turn on each other. Yuan Shao takes the north, and Sun Jian dies in an ambush near Xiangyang.','동탁을 잡지 못한 제후들은 서로 싸우기 시작합니다. 원소는 북쪽을 차지하고, 손견은 양양 근처에서 매복에 걸려 죽습니다.'],
 '108-0':['Wang Yun uses Diaochan to set Dong Zhuo and Lü Bu against each other. A plot inside the palace does what armies could not.','왕윤은 초선을 이용해 동탁과 여포를 갈라놓습니다. 대군도 하지 못한 일을 궁궐 안의 계책이 해냅니다.'],
 '109-0':['Lü Bu kills Dong Zhuo, but Dong Zhuo’s generals storm the capital. The emperor is a hostage again and the realm has no centre.','여포가 동탁을 죽이지만 동탁의 부하들이 도성을 함락합니다. 황제는 다시 인질이 되고 천하는 중심을 잃습니다.'],
 '110-0':['Cao Cao’s father is murdered on the road by the escort Tao Qian sent. Cao Cao marches on Xuzhou for revenge, and Liu Bei will come to its defence.','조조의 아버지가 도겸이 보낸 호위병에게 길에서 살해됩니다. 조조는 복수를 위해 서주로 진군하고, 유비가 서주를 도우러 옵니다.'],
 '111-0':['Taishi Ci breaks out of besieged Beihai to fetch Liu Bei. Liu Bei’s help here leads Tao Qian to offer him Xuzhou, his first real base.','태사자는 포위된 북해를 뚫고 나가 유비를 부릅니다. 이 일을 계기로 도겸은 유비에게 서주를 맡기려 하고, 유비는 처음으로 근거지를 얻습니다.'],
 '9-0':['Lü Bu hits the tip of a halberd at a hundred and fifty paces to stop a battle. It saves Liu Bei for now, and shows that Lü Bu keeps the peace only while it suits him.','여포는 백오십 보 밖에서 창끝을 맞혀 싸움을 멈춥니다. 유비는 일단 살아나지만, 여포의 화해는 자기에게 이로울 때뿐임을 보여 줍니다.'],
 '8-0':['Cao Cao is surprised at Wan and loses his eldest son, a nephew and his guard Dian Wei. It is one of his worst defeats, and he mourns Dian Wei above all.','조조는 완성에서 기습을 당해 맏아들과 조카, 호위 장수 전위를 잃습니다. 그의 가장 뼈아픈 패배 가운데 하나이며, 그는 누구보다 전위를 슬퍼합니다.'],
 '11-0':['Cao Cao has just called Liu Bei the only other hero in the realm. Liu Bei uses this errand to leave with an army, and never comes back.','조조는 방금 유비를 천하에 둘뿐인 영웅이라 했습니다. 유비는 이 임무를 핑계로 군사를 이끌고 떠나 다시 돌아오지 않습니다.'],
 '12-0':['Cut off and surrounded, Guan Yu agrees to serve Cao Cao on three conditions. The third is that he leaves the moment he learns where Liu Bei is.','고립되어 포위된 관우는 세 가지 조건으로 조조에게 몸을 맡깁니다. 세 번째 조건은 유비가 있는 곳을 알면 곧바로 떠난다는 것입니다.'],
 '13-0':['Guan Yu repays Cao Cao by killing Yan Liang, then returns every gift and leaves. Nothing Cao Cao offers outweighs his oath to Liu Bei.','관우는 안량을 베어 조조에게 은혜를 갚고, 받은 선물을 모두 돌려준 뒤 떠납니다. 조조가 준 어떤 것도 유비와의 맹세보다 무겁지 않습니다.'],
 '1-0':['The battle of Guandu is decided here. Cao Cao burns Yuan Shao’s grain at Wuchao, and the far larger northern army collapses within days.','관도 대전의 승부가 여기서 갈립니다. 조조가 오소의 군량을 불태우자 훨씬 많던 원소의 군대가 며칠 만에 무너집니다.'],
 '14-0':['Liu Bei escapes a plot at a banquet by leaping his horse across the stream. On the far bank he meets the hermit who first tells him of Zhuge Liang.','유비는 잔치에서 꾸민 음모를 피해 말을 타고 시내를 뛰어넘습니다. 건너편에서 그는 제갈량을 처음 알려 주는 은자를 만납니다.'],
 '2-0':['Liu Bei finally meets Zhuge Liang, who lays out the plan for a third kingdom: take Jing and Yi provinces, ally with Wu and resist Cao Cao.','유비는 마침내 제갈량을 만납니다. 제갈량은 형주와 익주를 차지하고 오와 손잡아 조조에 맞서는, 천하를 셋으로 나누는 계책을 내놓습니다.'],
 '15-0':['Zhao Yun rides back alone through Cao Cao’s army to save Liu Bei’s infant son. The child he carries out will one day be the second emperor of Shu.','조운은 홀로 조조의 대군 속으로 되돌아가 유비의 어린 아들을 구합니다. 그가 품고 나온 아이는 훗날 촉의 두 번째 황제가 됩니다.'],
 '16-0':['Zhang Fei has about twenty riders against an army. The dust in the trees makes them look like a hidden force.','장비에게는 스무 명 남짓한 기병뿐입니다. 숲속의 흙먼지가 그들을 숨은 대군처럼 보이게 합니다.'],
 '16-1':['The bluff works because Cao Cao has been warned about Zhang Fei, and because he has learned to fear Zhuge Liang’s ambushes.','이 허세가 통하는 것은 조조가 장비의 용맹을 들은 바 있고, 제갈량의 매복을 두려워하기 때문입니다.'],
 '16-2':['Tearing down the bridge is a mistake. It tells Cao Cao that there was no ambush after all.','다리를 끊은 것은 실수입니다. 매복이 없었다는 것을 조조에게 알려 준 셈입니다.'],
 '16-3':['The chase begins again, but the delay has bought Liu Bei the time to reach the river and his ships.','추격은 다시 시작되지만, 그사이 유비는 강가의 배에 닿을 시간을 벌었습니다.'],
 '17-0':['Wu must choose between surrender and war. Zhuge Liang goads Zhou Yu into fighting, and the alliance against Cao Cao is made.','오는 항복과 전쟁 가운데 하나를 골라야 합니다. 제갈량이 주유를 자극해 싸우게 만들고, 조조에 맞서는 동맹이 맺어집니다.'],
 '3-0':['Zhou Yu has set Zhuge Liang an impossible task: a hundred thousand arrows in ten days. He collects them from the enemy in one foggy morning.','주유는 제갈량에게 열흘 안에 화살 십만 개라는 불가능한 일을 맡겼습니다. 제갈량은 안개 낀 하루아침에 적에게서 화살을 얻어 옵니다.'],
 '18-0':['The south-east wind carries Huang Gai’s fire ships into Cao Cao’s chained fleet. The fire ends his drive south and makes three kingdoms possible.','동남풍을 탄 황개의 화공선이 사슬로 묶인 조조의 함대를 덮칩니다. 이 불로 조조의 남하가 끝나고 천하 삼분의 길이 열립니다.'],
 '4-0':['Guan Yu lets the beaten Cao Cao pass, repaying an old kindness. Zhuge Liang had expected it, and Cao Cao lives to rule the north.','관우는 옛 은혜를 갚아 패한 조조를 놓아줍니다. 제갈량은 이미 그렇게 될 줄 알았고, 조조는 살아 돌아가 북쪽을 다스립니다.'],
 '19-0':['Wu invites Guan Yu to a feast to force him to give back Jing Province. He goes with a single blade and walks out holding his host by the arm.','오는 형주를 돌려받으려고 관우를 잔치에 부릅니다. 관우는 칼 한 자루만 들고 가서 주인의 팔을 붙든 채 걸어 나옵니다.'],
 '20-0':['Cao Cao’s password, chicken ribs, gives away his thoughts: Hanzhong is hard to keep and a pity to leave. He withdraws, and Liu Bei becomes King of Hanzhong.','조조의 암호 계륵은 그의 속마음을 드러냅니다. 한중은 지키기는 어렵고 버리기는 아깝습니다. 조조가 물러나자 유비는 한중왕이 됩니다.'],
 '21-0':['While Guan Yu besieges Fan, Wu takes Jing Province behind him without a battle. Shu loses its eastern half, and soon Guan Yu himself.','관우가 번성을 포위한 사이 오는 싸우지도 않고 그의 등 뒤에서 형주를 차지합니다. 촉은 동쪽 절반을 잃고, 곧 관우마저 잃습니다.'],
 '22-0':['Zhuge Liang has captured and freed Meng Huo seven times. Winning the loyalty of the south, and not only its land, frees him to march north.','제갈량은 맹획을 일곱 번 잡고 일곱 번 놓아주었습니다. 땅만이 아니라 남쪽의 마음을 얻었기에 북벌에 나설 수 있게 됩니다.'],
 '5-0':['Jiang Wei sees through Zhuge Liang’s trick and beats Zhao Yun. Zhuge Liang wins him over instead, and Jiang Wei becomes his successor.','강유는 제갈량의 계책을 꿰뚫어 보고 조운을 물리칩니다. 제갈량은 그를 자기 편으로 만들고, 강유는 훗날 그의 뒤를 잇습니다.'],
 '6-0':['Ma Su ignores his orders and camps on a hill with no water. The loss of Jieting ruins the first northern campaign.','마속은 명령을 어기고 물이 없는 산 위에 진을 칩니다. 가정을 잃으면서 첫 번째 북벌은 실패로 돌아갑니다.'],
 '7-0':['With no troops left, Zhuge Liang opens the gates and plays the zither on the wall. Sima Yi is sure it is a trap and withdraws.','군사가 남지 않은 제갈량은 성문을 열어 두고 성루에서 거문고를 탑니다. 사마의는 함정이라 여기고 물러갑니다.'],
 '23-0':['The wooden oxen carry grain over the mountain roads. When Sima Yi copies them, Zhuge Liang uses a hidden lock to seize his grain as well.','목우유마는 험한 산길로 군량을 나릅니다. 사마의가 이를 본떠 만들자 제갈량은 숨겨 둔 장치로 그의 군량까지 빼앗습니다.'],
 '24-0':['Jin’s fleet reaches Jianye and Wu surrenders in 280 CE. After nearly a century of war the land is one again, under none of the three kingdoms.','진의 함대가 건업에 이르고 오는 280년에 항복합니다. 백 년 가까운 전란 끝에 천하는 다시 하나가 되지만, 세 나라 어느 쪽의 것도 아닙니다.']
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
    clip:id===5?'gateMotion':id===6?'crossingMotion':null,why:why[id+'-'+i]?W.nameText(L(...why[id+'-'+i])):'',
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
  const caption=find('figcaption');
  // Two labelled lines under every scene: what the map shows, and why it matters to the story.
  const explain=text=>{
   caption.replaceChildren();
   for(const [label,body] of [[L('On the map','지도에서'),text],[L('Why it matters','왜 중요한가'),scene.why]]){
    if(!body)continue;
    const row=document.createElement('span');row.className='sceneNote';
    const b=document.createElement('b');b.textContent=label;row.append(b,' '+body);caption.append(row);
   }
   W.markNames(caption);W.linkCharacters(caption);
  };
  explain(scene.caption);
  const src=scene.clip&&document.getElementById(scene.clip)?.content;
  const seconds=scene.ride?10.5:scene.board.atlas?5:7;
  // Place the chapter-five fighting on the campaign map. The second
  // illustration (the mounted pursuit) belongs to the novel alone.
  const campaign=scene.key==='10-0'?W.historicalCampaign():null;
  if(campaign){
    const at=campaign.series.findIndex(t=>t.chapter===5);
    campaign.seek(at);find('.sceneName').textContent=W.nameText(campaign.series[at].title);
    explain(W.nameText(campaign.series[at].line));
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
