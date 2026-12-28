/* A single self-contained episode. No campaign state or saves are read or written.
   Story source: Romance of the Three Kingdoms, ch. 93. Dialogue is adapted.
   Pass scoring, troop counts for the returning column and other
   branching tactics are rules of this game. */
(function(W){
  'use strict';
  const $=id=>document.getElementById(id), t=W.t,icon=W.icon;
  const lex={
    strategyTitle:['Strategy · Jieting','전략 · 가정'],strategySub:['Defend the supply road','보급로를 지켜라'],
    talesTitle:['Tales &amp; Lessons','삼국지 이야기와 교훈'],talesSub:[W.taleCount+' illustrated choices from the novel','직접 선택하는 이야기 '+W.taleCount+'편'],
    hero:['General','장수'],command:['Commander','지휘관'],both:['Both','둘 다'],
    heroInfo:['Ride or run in first person. Your army handles the rest.','1인칭으로 말을 타거나 직접 달리세요. 부대는 자동으로 움직입니다.'],
    commandInfo:['The duel ends level. You lead the archers and infantry.','일기토는 무승부로 끝납니다. 궁병과 보병을 지휘하세요.'],
    bothInfo:['Fight the duel. If it’s a draw, lead your troops.','직접 일기토를 하고 비기면 부대를 지휘합니다.'],
    leadTroops:['Take command','부대 지휘하기'],jumpTroops:['Jump to the armies','부대 지휘 바로 시작'],
    chooseRole:['Choose your role','역할 선택'],saddle:['First person','1인칭'],sideView:['Side view','측면 시점'],
    tapHint:['Tap to thrust, hold to parry or swipe to feint. Counter the move above to score.','짧게 누르면 찌르기, 길게 누르면 막기, 옆으로 밀면 속임수입니다. 위에 보이는 기술에 대응하세요.'],
    heroGuide:['Land three touches to win. Block three attacks at a level score for a draw. Your army handles the rest.','세 번 맞히면 승리합니다. 동점에서 세 번 막으면 무승부가 되고 아군이 알아서 싸웁니다.'],
    orderGuide:['Neither general can break through. Your archers have two volleys. Send them first for a stronger opening, or move the infantry in now.','두 장수가 승부를 가리지 못합니다. 궁병은 두 번 쏠 수 있습니다. 먼저 화살을 쏘거나 바로 보병을 보내세요.'],
    returnAuto:['Your duel was a draw. As the governor returned, your troops followed the signal to withdraw.','일기토가 무승부로 끝나자 태수가 돌아왔고 아군은 신호에 맞춰 철수했습니다.'],
    mode:['Battle Only · Tianshui','전투 전용 · 천수'],
    jump:['Jump to the duel','일기토 바로 시작'],jumpInfo:['Skip the opening scenes','도입 장면 건너뛰기'],
    backCamp:['The council tent','군영으로 돌아와'],continueBook:['What happens next?','그 다음 이야기'],
    afterWin:['You bring Zhuge Liang news of a victory. He studies the route Jiang Wei chose. How had one young officer seen through the entire plan?','제갈량에게 승전보를 전했습니다. 제갈량은 강유가 택한 길을 살핍니다. 젊은 장수가 어떻게 모든 계책을 꿰뚫었을까요?'],
    afterLoss:['Zhuge Liang listens as you describe how Jiang Wei stopped you. He wants to meet the officer who saw through his plan.','제갈량은 강유가 어떻게 아군을 막았는지 귀 기울여 듣습니다. 자신의 계책을 간파한 장수를 만나고 싶어 합니다.'],
    afterEscape:['Your riders reach camp together. You praise the young officer who turned the tables. Zhuge Liang wants to know more about him.','기병과 함께 진영에 돌아왔습니다. 당신이 위기를 뒤집은 젊은 장수를 칭찬하자 제갈량은 그를 더 알고 싶어 합니다.'],
    reunion:['From rival to pupil','적장에서 제자로'],later:['Later in Chapter 93','제93회의 뒷이야기'],
    laterText:['Zhuge Liang sends a look-alike to make it seem that Jiang Wei has changed sides. When Jiang Wei tries to return, his own commanders refuse to open their gates.','제갈량은 강유와 닮은 병사를 보내 강유가 촉에 항복한 것처럼 꾸밉니다. 강유가 돌아오자 위나라 장수들은 성문을 열어 주지 않습니다.'],
    laterText2:['On the road, Zhuge Liang steps down from his carriage to welcome Jiang Wei. He hopes to teach the young man who once outwitted him.','길에서 제갈량은 수레에서 내려 강유를 맞이합니다. 한때 자신을 이겼던 젊은 장수에게 가르침을 전하고 싶었습니다.'],
    familyKey:['Family names are in bold.','성은 굵은 글씨로 표시됩니다.'],
    campTitle:['A worthy rival','눈여겨볼 상대'],
    titleBook:['Three Kingdoms','삼국지'],bookLine:['Romance of the Three Kingdoms · Chapter 93','삼국지연의 · 제93회'],
    storyTitle:['Hidden Tiger','숨은 호랑이'],atGate:['Outside Tianshui','천수성 밖'],
    chapterLine:['The gates of Tianshui','천수성의 문'],
    cueGate:['Zhao Yun · Shu','촉군 · 조운'],cueJiang:['Jiang Wei · Wei','위군 · 강유'],
    open:['Shu’s strategist Zhuge Liang has drawn the governor out of Tianshui. You are Zhao Yun. With 5,000 soldiers waiting in the hills, you can see all the way to the gate.','촉의 군사 제갈량이 천수 태수를 성 밖으로 유인했습니다. 당신은 조운입니다. 산속에 병사 오천 명을 숨겨 두고 성문을 바라봅니다.'],
    whisper:['The governor has left. Why is the gate so quiet?','태수는 떠났다. 그런데 어째서 성문이 이리도 조용할까?'],
    follow:['Ride to the gate','성문으로 달려간다'],
    followTip:['Follow the novel','소설을 따라가기'],
    ambushTitle:['The trap turns','뒤집힌 계책'],
    road:['At the wall','성벽 아래'],
    trapStory:['Only a few officials stand on the wall. One calls down that you are the one in a trap. Signal fires flare. A rider bursts from the hills.','성벽 위에는 문관 몇 명뿐입니다. 한 사람이 오히려 조운이 함정에 빠졌다고 외칩니다. 신호 불길이 오르자 산에서 장수 한 명이 달려 나옵니다.'],
    scheme:['Jiang Wei guessed Zhuge Liang’s plan. He hid 3,000 men and arranged for the governor to turn back at his signal.','강유는 제갈량의 계책을 꿰뚫고 삼천 명을 숨겼습니다. 신호가 오르면 태수가 돌아오기로 했습니다.'],
    cry:['I am Jiang Wei of Tianshui!','나는 천수의 강유다!'],
    face:['Meet Jiang Wei','강유와 맞서기'],duelTitle:['An equal match','막상막하'],
    clashQuote:['He reads every move I make.','내 수를 모두 읽고 있구나.'],
    master:['Their horses close. Zhao Yun expects a quick victory. Then the young officer turns his spear aside.','두 말이 가까워집니다. 조운은 금세 이길 줄 알았지만 젊은 장수는 그의 창을 받아넘깁니다.'],
    matchHint:['Match Jiang Wei’s move on all four passes to draw. Counter it to win.','네 합 모두 강유와 같은 기술을 내면 비깁니다. 상대 기술을 이기는 수를 내면 득점합니다.'],
    teach:['The novel leaves their duel undecided. Block three attacks while the score is level to bring in the armies. Land three touches to win the field yourself.','소설에서 두 사람은 승부를 가리지 못합니다. 동점에서 세 번 막으면 양군이 나섭니다. 세 번 맞히면 직접 이길 수 있습니다.'],
    ride:['Play as Zhao Yun','조운으로 출전'],backToPlan:['Back to the gate','성문으로 돌아가기'],
    volleyHint:['Start with archers while the armies are apart, or send your infantry forward.','양군이 멀리 있을 때 활을 쏘거나 보병을 전진시키세요.'],
    storyHint:['Hold the line to follow the novel, or Flank to block the returning riders.','소설을 따르려면 수비를 선택하세요. 우회하면 돌아오는 기병을 막을 수 있습니다.'],
    escapeHint:['You can still break away to bring your soldiers back.','지금도 병사들을 이끌고 빠져나갈 수 있습니다.'],
    storyRestart:['Restart','처음부터'],breakAway:['Withdraw','철수'],safeReturn:['Back to camp','무사 귀환'],
    decision:['A rider brings news','전령의 소식'],cornered:['Riders behind us!','뒤에 기병이!'],
    caught:['Ma Zun and Liang Qian have turned back. Jiang Wei holds the front. Your friends Zhang Yi and Gao Xiang can help you escape if you signal now.','마준과 양건이 돌아왔고 앞에는 강유가 버티고 있습니다. 지금 신호를 보내면 장익과 고상이 탈출을 도와줄 수 있습니다.'],
    clear:['The pass is clear','열린 퇴로'],outfoxed:['Your soldiers took the side path and stopped the returning force. The way back to camp is clear. Will you use it?','아군이 샛길로 우회해 돌아오는 적군을 막았습니다. 진영으로 돌아가는 길이 열렸습니다. 이제 돌아가겠습니까?'],
    leadOut:['Lead everyone out','병사들과 함께 탈출'],standFast:['Stand and fight','계속 맞선다'],
    together:['Keep the ranks together!','대열을 지켜라!'],keepGate:['We have the pass. What now?','산길을 지켰다. 이제 어떻게 할까?'],
    returnTitle:['The road home','귀환길'],fieldTitle:['The field is yours','전장을 차지하다'],foeTitle:['Jiang Wei holds','강유의 수비'],
    own:['Your ending','나의 결말'],book:['In the novel','소설 속 결말'],
    returnCopy:['You called your troops back together and rode out with them.','병사들을 다시 모아 함께 빠져나왔습니다.'],
    closeCall:['You slipped past the returning riders with help from your friends. That’s how Zhao Yun gets away.','지원군의 도움으로 돌아오는 기병을 피해 탈출했습니다. 소설 속 조운의 선택과 같습니다.'],
    blockCopy:['Your flanking move kept the returning troops out of the pass.','우회 작전으로 적의 증원군을 산길에서 막았습니다.'],
    singleWin:['You won the duel. Jiang Wei yielded the field before either army had to advance.','일기토에서 이겨 어느 쪽도 진군하기 전에 강유가 물러났습니다.'],
    singleLoss:['Jiang Wei won the duel. You returned to camp before the armies met.','강유가 일기토에서 이겼습니다. 양군이 맞붙기 전에 진영으로 돌아왔습니다.'],
    battleWin:['Your formation prevailed and Jiang Wei fell back.','아군의 진형이 우세해 강유가 물러났습니다.'],
    battleLoss:['Jiang Wei held the road. Your soldiers regrouped outside the city.','강유가 길을 지켰습니다. 아군은 성 밖에서 다시 모였습니다.'],
    bookEnd:['Neither rider wins the duel. Ma Zun and Liang Qian return. Zhao Yun leads his soldiers out, then praises Jiang Wei’s skill back at camp.','일기토의 승부가 나기 전에 마준과 양건이 돌아옵니다. 조운은 병사들을 이끌고 빠져나온 뒤 진영에서 강유의 솜씨를 칭찬합니다.'],
    question:['How did Jiang Wei turn the trap around?','강유는 어떻게 계책을 뒤집었을까요?'],
    guessA:['He guessed what Shu expected to see.','촉군이 무엇을 기대하는지 알아냈다.'],
    guessB:['He had more soldiers than Zhao Yun.','조운보다 병사가 많았다.'],
    explainA:['Exactly. Jiang Wei let Shu see the governor leave. He kept the return journey a secret.','맞습니다. 강유는 태수가 떠나는 모습은 보여 주고 돌아올 계획은 숨겼습니다.'],
    explainB:['Jiang Wei hid 3,000 men against Zhao Yun’s 5,000. His advantage was knowing what Shu expected to see.','강유가 숨긴 병사는 삼천 명, 조운의 군사는 오천 명입니다. 강유의 강점은 촉군이 무엇을 기대하는지 안다는 점이었습니다.'],
    againScene:['Replay scene','다시 도전'],novelPath:['Novel path','소설의 길'],otherPath:['Another path','다른 길'],
    rewind:['Back to the gate','성문으로 돌아가기'],stageN:['Scene $1 of 4','장면 $1 / 4'],
    recheck:['Restart this scene?','이 장면을 다시 시작할까요?'],noRestart:['Keep playing','계속하기'],
    sourceNote:['Adapted from the novel. Dialogue and game rules are original.','소설을 바탕으로 대사와 게임 규칙을 각색했습니다.']
  };
  for(const [id,pair] of Object.entries(lex))[W.STR.en[id],W.STR.ko[id]]=pair;
  W.tianshui=function(soundBtn){
    const folio=$('folio'),modal=$('modal'),box=$('box');
    W.edition();
    const strategy=W.jieting(folio,soundBtn,opening,()=>ride(true),cross);
    function cross(){
      W.finishFilm();guided=false;plan=null;
      W.changban(folio,soundBtn,opening,()=>strategy('convoy'));
    }
    let guided=false,plan=null,role='both',fight=null,page=1,finalBattle=null,wasPaused=false,epilogue=false,campAnswer=null;
    const stamp=(n)=>'<div class="marks" aria-label="'+t('stageN',n)+'">'+[1,2,3,4].map(i=>'<i class="'+(i<=n?'lit':'')+'"></i>').join('')+'</div>';
    const btn=(action,word,tip='',gold=false,mark='arrow')=>'<button class="choice '+(gold?'bright':'')+'" data-act="'+action+'">'+
      '<span>'+t(word)+(tip?'<small>'+t(tip)+'</small>':'')+'</span>'+icon(mark)+'</button>';
    const art=(n)=>'<div class="ink frame'+n+'" aria-hidden="true"><div class="print"></div></div>';
    const flecks=()=>'<div class="embers" aria-hidden="true">'+Array.from({length:18},(_,i)=>'<i style="--x:'+((i*47+3)%100)+'%;--d:-'+(i*.31)+'s;--t:'+(3.5+(i%7)*.37)+'s"></i>').join('')+'</div>';
    const panel=(image,quote,who,extra)=>'<div class="artboard">'+art(image)+flecks()+
      (extra?'<div class="cutin">'+art(extra)+'</div>':'')+
      (quote?'<div class="caption"><b><i aria-hidden="true" class="crest '+(who==='cueJiang'?'wei':'shu')+'"></i>'+t(who)+'</b><div>“'+t(quote)+'”</div></div>':'')+'</div>';
    function show(n,artwork,subtitle,title,body,options,footer='sourceNote'){
      page=n;document.documentElement.lang=W.ui;document.title=W.gameTitle()+' · '+W.nameText(t('chapterLine'));
      if(fight){fight.panelOpen=true;modal.inert=true;modal.setAttribute('aria-hidden','true');}
      const cover=title==='storyTitle',brand=W.brandFor();
      const heading=cover?'<div class="titleMark"><h1 lang="en">'+brand.main+'</h1>'+
        (brand.sub?'<div class="titleSub" lang="'+brand.lang+'">'+brand.sub+'</div>':'')+'</div>':
        '<div class="eyebrow">'+t(subtitle)+'</div><h1>'+t(title)+'</h1>';
      folio.hidden=false;folio.className='scene s'+n+(cover?' cover':'');
      folio.innerHTML='<div class="bookbar"><div class="brand">'+icon('book')+t('titleBook')+'</div>'+(cover?'':stamp(n))+
        '<div class="reading">'+(!fight?W.readingPicker():'')+soundBtn()+'</div>'+
        (!fight?'<button class="navKey navBack" data-act="sceneBack">'+W.nav.back()+'</button>':'')+'</div>'+
        '<article>'+artwork+'<section class="storyCopy">'+heading+body+
        '<div class="decide">'+options+'</div></section></article>'+
        (cover?'':'<div class="colophon"><span>'+t('bookLine')+'</span><span>'+t(footer)+'</span></div>');
      W.markNames(folio,true);
      if(cover){
        const place=document.createElement('span');place.className='fieldLocation';place.setAttribute('data-gloss','');
        place.textContent=W.local('Tianshui','천수','天水','天水');
        folio.querySelector('.artboard').append(place);W.markNames(place,true);
      }
      if(n===1&&!fight){W.splashWind(folio.querySelector(".artboard>.frame1 .print"));W.introButton(folio.querySelector(".artboard"),0);}
      folio.scrollTop=0;folio.focus({preventScroll:true});
    }
    const p=k=>'<p>'+t(k)+'</p>';
    const label=k=>'<h4>'+t(k)+'</h4>';
    const roleSelect=()=>'<div class="rolePick" role="group" aria-label="'+t('chooseRole')+'">'+
      ['hero','command','both'].map(id=>'<button data-act="role" data-v="'+id+'" aria-pressed="'+(id===role)+'">'+t(id)+'</button>').join('')+
      '</div><div id="roleInfo" role="status" hidden>'+t(role+'Info')+'</div>';
    const jump=()=>role==='command'?'jumpTroops':'jump';
    const library=W.tales(folio,soundBtn,opening,()=>{role='both';opening();signal();});
    const browse=()=>btn('t-list','talesTitle','talesSub',false,'book');
    const L=W.local;
    const primary=(a,name)=>'<button class="choice bright" data-act="'+a+'"><span>'+name+'</span>'+icon('arrow')+'</button>';
    const order=(id,mark,name,hint)=>'<button class="choice warPlan" data-act="ride" data-v="'+id+'">'+icon(mark)+'<span>'+name+'<small>'+hint+'</small></span></button>';
    function opening(){
      guided=false;plan=null;
      finalBattle=null;epilogue=false;campAnswer=null;
      const menu='<div class="playLinks">'+primary('gate',L('Play the story','이야기 시작','體驗故事','物語を遊ぶ'))+
         primary('t-list',L('Interactive tales','선택 이야기','故事','物語'))+
         primary('readChapter',L('Read chapter 93','제93회 읽기','閱讀第九十三回','第93回を読む'))+
         primary('jump',t(jump()))+roleSelect()+'</div>';
      const goal='<p class="battleGoal">'+L('Land three hits to win.<br>On a draw, lead your troops.',
        '세 번 맞히면 승리합니다. 비기면 부대를 지휘하세요.',
        '先擊中三次者勝。平手時由你指揮部隊。','先に三撃を決めれば勝利。引き分けなら部隊を指揮。')+'</p>';
      const attack=order('gate','charge',L('Charge the gate','성문 돌격','突襲城門','城門へ突撃'),
        L('More time to break their guard','방어를 뚫을 시간이 늘어납니다','破防時機更長','攻め崩せる時間が延びる'));
      const defend=order('pass','hold',L('Hold the pass','산길 방어','扼守山口','峠を守る'),
        L('Longer blocks. Stop reinforcements.','방어 시간이 늘고 적의 증원을 막습니다','格擋更久，攔下援軍','防御が長続きし、敵の援軍を防ぐ'));
      show(1,panel(1,'','',''),'mode','storyTitle',goal,
        '<div class="openOrders">'+attack+defend+'</div><div class="otherBattles">'+
        '<button data-act="s-convoy"><i>2</i>'+L('Jieting','가정','街亭','街亭')+'</button>'+
        '<button data-act="bridgeRun"><i>3</i>'+L('Changban Bridge','장판교','長坂橋','長坂橋')+'</button></div>'+
        menu);
    }
    function signal(){
      guided=true;
      role='both';plan=null;
      const scene=L(
        'You are Zhao Yun. Zhuge Liang has lured the governor away so you can take Tianshui. Then a signal fire flares behind you.',
        '당신은 조운입니다. 제갈량이 태수를 유인해 낸 사이에 천수를 차지해야 합니다. 그때 등 뒤에서 봉화가 오릅니다.',
        '你是趙雲。諸葛亮已將太守引出城，要你趁機奪取天水。忽然，身後燃起烽火。',
        'あなたは趙雲。諸葛亮が太守を誘い出した隙に天水を奪う。ところが背後でのろしが上がった。');
      show(2,panel(2,'cry','cueJiang',1),'road','ambushTitle','<p>'+scene+'</p>',
        primary('face',L('Give your orders','작전 지시','下達軍令','指示を出す')));
    }
    function rivals(){
      const situation=L(
        'Jiang Wei has called the governor back. Where will your 5,000 soldiers wait while you duel?',
        '강유가 태수를 다시 불러들였습니다. 일기토를 벌이는 동안 오천 병사를 어디에 배치하시겠습니까?',
        '姜維已召太守回援。你與他單挑時，五千兵馬該埋伏在哪裡？',
        '姜維は太守を呼び戻した。一騎討ちの間、五千の兵をどこに待機させる？');
      const heading=L('Before the duel','일기토를 앞두고','單挑之前','一騎討ちの前に');
      show(3,panel(3,'clashQuote','cueGate'),'chapterLine','duelTitle','<p>'+situation+'</p>',
        order('gate','charge',L('At the gate','성문 앞','城門前','城門の前'),
          L('More time to break his guard. Your rear is exposed.','상대의 방어를 뚫기 쉬워지지만 후방이 비게 됩니다.','破防時間更長，但後方無人把守。','敵の守りを崩しやすいが、背後が手薄になる。'))+
        order('pass','hold',L('In the pass','산길','山口','峠'),
          L('Your block lasts longer. Your men cut off reinforcements.','더 오래 막을 수 있습니다. 아군이 지원군을 차단합니다.','格擋時間更長。士兵攔截援軍。','防御が長く続き、兵が援軍を足止めする。')));
      folio.querySelector('h1').textContent=heading;
    }
    function release(){
      folio.hidden=true;folio.replaceChildren();
      modal.inert=false;modal.removeAttribute('aria-hidden');
      if(fight){fight.panelOpen=false;fight.frameAt=0;box.focus({preventScroll:true});}
    }
    function ride(rescue=false,rematch=false){
      release();finalBattle=null;epilogue=false;campAnswer=null;
      const g=new W.Game(W.scenarios['three-kingdoms'],'shu',null,null,'228');
      // Jiang Wei still serves Wei here. Isolate this cast from the campaign.
      const hero=g.GI[rescue?'wangping':'zhaoyun'],foe=g.GI[rescue?'zhanghe':'jiangwei'];
      if(rescue)Object.assign(g.s.gens[hero],{fac:'shu',at:'hanzhong'});
      Object.assign(g.s.gens[foe],{fac:'wei',at:'tianshui'});
      g.s.prov.tianshui.troops=3;
      const b=g.fight('hanzhong','tianshui',5);
      Object.assign(b,{rematch,practiceDuel:!rescue&&new URLSearchParams(location.search).get('scene')==='duel',story:rescue?95:93,quickBattle:!guided&&!rescue,lesson:true,role:rescue?'rescue':role,ambush:!rescue,rescue,gA:[hero],gD:[foe],fireA:false,fireD:false,council});
      // Planning in the story changes the opening duel and the first
      // formation on a draw. Practice and the rescue are independent.
      if(!rescue&&plan)b.plan=plan;
      b.duel.A=hero;b.duel.D=foe;
      b.aiNext=g.aiTactic(b,'D');g.setPeek(b);
      W.play('battle');
      fight=new W.Combat(g,b,()=>{},html=>{
        box.classList.add('combat');box.innerHTML=html;W.markNames(box);
        box.querySelector('h2').id='dialogTitle';modal.classList.add('on');box.focus({preventScroll:true});
      },soundBtn);
    }
    function council(c){
      const caught=c.b.reserves==='arrived';
      show(4,panel(4,caught?'together':'keepGate','cueGate',2),'decision',caught?'cornered':'clear',
        p(caught?'caught':'outfoxed')+W.wordNote(['Reinforcements','원군','援軍','援軍','援军'],['Withdrawal','철수','撤收']),
        btn('withdraw','leadOut',caught?'followTip':'',true,'goals')+
        btn('fightOn','standFast','',false,'attack'));
      W.play('march');
    }
    function closeFight(){
      if(fight){fight.close();fight=null;}
      release();
    }
    function result(b){
      finalBattle=b;
      const win=b.over==='win',tied=b.duel.won==='tie',returned=b.withdrew;
      const escaped=returned&&b.reserves==='arrived';
      const path=escaped?'novelPath':'otherPath';
      const word=tied&&b.role==='hero'?'returnAuto':!tied?(win?'singleWin':'singleLoss'):returned?(escaped?'closeCall':'returnCopy'):win?'battleWin':'battleLoss';
      const story=label('own')+p(word)+(b.reserves==='blocked'?p('blockCopy'):'')+label('book')+p('bookEnd');
      epilogue=false;
      show(4,panel(returned||!win?4:1,returned?'together':'','cueGate',3),path,returned?'returnTitle':win?'fieldTitle':'foeTitle',
        story+W.wordNote(['General','장수','將帥','武将','将领'],['Camp','군영','軍營']),btn('camp','backCamp','',true)+(b.plan?'':btn('again','againScene','',false,'goals')));
    }
    function camp(){
      epilogue='camp';
      const b=finalBattle;
      show(4,'<div class="pages">'+art(5)+art(3)+'</div>','backCamp','campTitle',
        p(b.withdrew?'afterEscape':b.over==='win'?'afterWin':'afterLoss')+
        W.wordNote(['Stratagem','계책','計策','計略'])+'<div id="question">'+label('question')+'</div>',btn('answerA','guessA')+btn('answerB','guessB')+(b.plan?'':btn('later','continueBook','',true)));
      if(campAnswer!==null)answer(campAnswer,true);
    }
    function later(){
      epilogue='later';
      show(4,'<div class="pages farewell">'+art(5)+art(6)+'</div>','later','reunion',p('laterText')+
        '<p class="insight">'+t('laterText2')+'</p>'+W.wordNote(['Pupil','제자','弟子','弟子']),finalBattle?.plan?
         primary('s-convoy',L('Chapter 95 · Jieting','제95회 · 가정','第九十五回 · 街亭','第95回 · 街亭')):
         btn('again','againScene','',true,'goals')+btn('jump',jump(),'',false,'attack')+browse());
    }
    function answer(correct,restored=false){
      const q=$('question');if(!q)return;
      campAnswer=correct;
      q.innerHTML='<div role="status" class="insight">'+t(correct?'explainA':'explainB')+'</div>';
      folio.querySelector('.decide').innerHTML=btn('later','continueBook','',true);
      if(!restored)W.play(correct?'plan':'select');
      W.markNames(q);
      if(!restored)q.scrollIntoView({block:'nearest'});
    }
    function restart(){
      wasPaused=fight.paused;fight.paused=true;fight.arena?.clearInputs();
      if(fight.b.quickBattle){
        show(1,panel(1,'',''),'chapterLine','recheck','',btn('cancelRestart','noRestart','',true)+
          primary('confirmRestart',L('Change orders','작전 변경','更改部署','作戦を変更')));
        folio.querySelector('h1').textContent=L('Leave the battle?','전투를 그만두시겠습니까?','離開戰鬥？','戦闘を離れますか？');
        folio.querySelector('.marks')?.remove();folio.querySelector('.colophon')?.remove();
      }else show(1,panel(1,'',''),'chapterLine','recheck','',btn('cancelRestart','noRestart','',true)+btn('confirmRestart','rewind'));
    }
    function redrawReading(id){
      if(folio.classList.contains('bridgeGame'))return folio.refreshBridge?.();
      const pos=folio.scrollTop;
      const film=W.filmState();
      W.finishFilm();
      if(folio.classList.contains('planning'))strategy('redraw');
      else if(folio.classList.contains('libraryPage'))library('redraw');
      else if(epilogue==='later')later();
      else if(epilogue==='camp')camp();
      else if(finalBattle)result(finalBattle);
      else if(page===1)opening();
      else if(page===2)signal();
      else rivals();
      folio.scrollTop=pos;
      if(film)W.openFilm(film.id,film);
      if(id)$(id)?.focus({preventScroll:true});
    }
    // The browser may restore a cached page after a board visit.
    window.addEventListener('pageshow',event=>{
      if(!event.persisted||fight)return;
      const pair=W.readingPreference();
      if(pair&&(pair[0]!==W.readingMode||pair[1]!==W.nameStyle)){
        W.setReading(...pair,false);redrawReading();
      }
    });
    W.applyPreference=(key,value)=>{
      if(fight)return;
      W.setReading(key==='language'?value:W.readingMode,key==='names'?value:W.nameStyle);
      redrawReading();
      folio.querySelector('[data-pick="'+key+'"]')?.focus({preventScroll:true});
    };
    function back(){
      if(page===1)return W.nav.leave();
      if(page===3)return signal();
      if(epilogue==='later')return camp();
      if(epilogue==='camp')return result(finalBattle);
      opening();
    }
    document.addEventListener('click',e=>{
      const el=e.target.closest('[data-act]');if(!el)return;
      const a=el.dataset.act;
      if(a==='sceneBack')return back();
      if(a==='readChapter')return W.readChapter(93);
      if(a==='sound'){
        W.sound=!W.sound;
        if(W.filmState())W.filmSound();else if(W.sound)W.play('plan');else W.silence();
        document.querySelectorAll('.sound').forEach(node=>node.outerHTML=soundBtn());return;
      }
      if(fight&&modal.contains(el)){
        if(fight.panelOpen)return;
        if(a==='duelBack'){
          const {rescue,practiceDuel}=fight.b;
          closeFight();
          if(practiceDuel)W.nav.leave();
          else if(rescue)strategy('cancelRescue');
          else if(guided)rivals();
          else opening();
          return;
        }
        if(a==='rematch'&&fight.b.over&&!fight.b.rescue){closeFight();ride(false,true);return;}
        if(a==='battleHome'&&fight.b.over){const title=fight.b.practiceDuel;closeFight();if(title)W.nav.leave();else opening();return;}
        if(a==='bdone'&&fight.b.over){
          const b=fight.b;closeFight();
          if(b.rescue)strategy(b.over==='win'?'returnWin':'returnLoss');
          else if(b.quickBattle)strategy('convoy');
          else result(b);
        }
        else if(a==='restart'&&fight.b.rescue){const won=fight.b.over==='win';closeFight();strategy(won?'returnWin':'returnLoss');}
        else if(a==='restart')restart();
        else fight.act(a,el.dataset.v);
        return;
      }
      if(!folio.contains(el))return;
      if(a!=='role')W.finishFilm();
      if(a.startsWith('s-'))return strategy(a.slice(2),el.dataset.v);
      if(a.startsWith('t-')){library(a.slice(2),el.dataset.v);return;}
      if(a==='role'){
        role=el.dataset.v;
        folio.querySelectorAll('[data-act=role]').forEach(option=>option.setAttribute('aria-pressed',option===el));
        $('roleInfo').hidden=false;$('roleInfo').textContent=t(role+'Info');
        folio.querySelector('[data-act=jump] span').textContent=t(jump());
        W.markNames($('roleInfo'));W.markNames(folio.querySelector('[data-act=jump]'));
        if(!W.filmState())W.play('select');return;
      }
      if(a==='again'||a==='confirmRestart'){closeFight();opening();W.play('plan');}
      if(a==='jump'){guided=false;plan=null;ride();}
      if(a==='bridgeRun')return cross();
      if(a==='gate'){signal();W.play('drums');}
      if(a==='face'){rivals();W.play('steel');}
      if(a==='ride'){plan=el.dataset.v;role='both';ride();}
      if(a==='camp'){camp();W.play('plan');}
      if(a==='later'){later();W.play('recruit');}
      if(a==='answerA'||a==='answerB')answer(a==='answerA');
      if(a==='cancelRestart'){release();fight.paused=wasPaused;fight.sync();}
      if(a==='withdraw'||a==='fightOn'){
        release();fight.paused=false;fight.sync();
        if(a==='withdraw')fight.act('bquit');else W.play('drums');
      }
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!e.repeat&&!fight&&!document.querySelector('dialog[open]')&&!W.filmState()){
        folio.querySelector('.bookbar .navBack,.bookbar .taleBtn,.bookbar .toFight')?.click();return;
      }
      if(e.key==='Escape'&&!document.querySelector('#combos[open]')&&fight&&!fight.panelOpen&&fight.live)fight.act('pause');
    });
    if(new URL(location.href).searchParams.get("scene")==="intro"){opening();W.openFilm(0);}
    else if(new URL(location.href).searchParams.get("scene")==="crossing"){strategy('convoy');W.openFilm(1);}
    else if(location.hash==='#strategy'||new URL(location.href).searchParams.get('scene')==='strategy')strategy('open');
    else if(new URL(location.href).searchParams.get('scene')==='changban')cross();
    else if(new URL(location.href).searchParams.get('scene')==='convoy')strategy('convoy');
    else if(new URL(location.href).searchParams.get('scene')==='story')signal();
    else if(new URL(location.href).searchParams.get('scene')==='duel'){opening();role=new URL(location.href).searchParams.get('role')==='command'?'command':'both';ride();}
    else if(new URL(location.href).searchParams.get('scene')==='bridge')library('open','16');
    else if(new URL(location.href).searchParams.get('scene')==='opera'){
      const who=new URL(location.href).searchParams.get('cast');
      location.replace('gallery.html'+(W.stageRoles.includes(who)?'?cast='+who:'')+'#opera');
    }
    else if(location.hash==='#wan')library('wan');
    else if(location.hash==='#tales')library('list');
    else opening();
  };
})(window.WARFARE);
