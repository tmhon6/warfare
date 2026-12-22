// Chapter 95. The three shipments and enemy strengths are game rules.
(function(W){
'use strict';
W.jieting=function(root,sound,home,rideOut,bridgeRun){
 const L=W.local;
 const words={
  tips:['How to play','게임 방법','玩法','遊び方'],
  sackLoss:['Each rider who reaches a cart takes a sack.','기병이 닿을 때마다 한 자루씩 잃습니다.','每名抵達的騎兵奪走一袋糧食。','騎兵に追いつかれるたび、兵糧を一袋失う。'],
  seeArt:['Browse 52 museum photos','박물관 사진 52장 보기','瀏覽52張館藏照片','収蔵写真52点を見る'],
  routeOnly:['Cart route','수레 경로','糧車路線','荷車の道'],
  watch:['Watchtower','망루','瞭望樓','物見櫓'],grain:['Granary','곳간','糧倉','穀倉'],well:['Well','우물','水井','井戸'],
  perk0:['Archers reach 20% farther','궁병 사거리 20% 증가','弓兵射程增加兩成','弓兵の射程が二割延長'],
  perk1:['Carry one extra sack','자루 한 개 추가','多載一袋糧食','兵糧を一袋追加'],
  perk2:['Orders recharge 30% faster','명령 대기 시간 30% 단축','號令冷卻時間縮短三成','指示の待ち時間を三割短縮'],
  relic:['Choose one advantage','도움 하나 선택','選一種助力','助けを一つ選ぶ'],
  han:['Eastern Han · 25–220 CE','후한 · 25~220년','東漢 · 25–220年','後漢 · 25〜220年'],
  fact0:['Four archers peer out from the upper floor of this model. Can you spot their bows?','망루 모형 위층의 궁수 네 명을 찾아보세요.','模型上層有四名弓手。能找到他們的弓嗎？','模型の上階に弓兵が四人。弓は見えるかな？'],
  fact1:['This pottery model shows a tower for storing grain. Imagine having grain here but no safe road to the army.','군량을 저장하던 곳간 모형입니다. 군량이 있어도 보급로가 막히면 어떻게 될까요?','這是儲糧的陶倉樓。糧草充足，卻沒有安全的道路，怎麼辦？','穀物を貯蔵する倉の模型。食料があっても道が塞がれたら？'],
  fact2:['Look for the bucket inside this pottery well. Why did Wang Ping worry about access to water?','우물 모형 안의 두레박을 보세요. 왕평은 왜 물길을 걱정했을까요?','找找陶井裡的水桶。王平為什麼擔心水源？','陶製の井戸のつるべを探そう。王平はなぜ水の確保を心配したのだろう？'],
  museum:['Examine the object','유물 살펴보기','查看文物','実物を見る'],
  rule:['In this game','게임 효과','遊戲效果','ゲームの効果'],
  live:['Convoy defense','수레 방어전','護糧戰','輸送隊防衛'],
  orders:['Plan by watch','시간대별 배치','按時部署','時間別の配置'],
  tdgoal:['Deliver two carts, including the last.','마지막 수레를 포함해 두 대를 보내세요.','護送兩車通過，必須包括最後一車。','最後の荷車を含めて二台を通そう。'],
  pad:['Choose a post on the map, then build. Archers shoot passing riders. Guards slow them down.','지도에서 지점을 고르세요. 궁병은 적을 쏘고 보병은 진격을 늦춥니다.','選擇地點再布防。弓兵射擊來敵，步兵拖慢騎兵。','地図で陣地を選ぼう。弓兵は射撃し、歩兵は敵の足を止める。'],
  defend:['Send the cart','수레 출발','糧車出發','兵糧車を出す'],
  wood:['Timber','목재','木材','木材'],sacks:['Grain','군량','糧草','兵糧'],point:['Post','초소','哨點','陣地'],
  bow:['Archer tower','궁병 망루','箭樓','弓櫓'],guard:['Foot guards','보병','步兵','歩兵'],remove:['Dismantle','철거','拆除','撤去'],
  Go:['Resume','계속','繼續','再開'],pause:['Pause','일시 정지','暫停','一時停止'],
  volley:['Arrow volley','일제 사격','齊射','一斉射撃'],shield:['Shield cart','수레 방어','護盾','防御'],
  threat:['Riders left','남은 기병','剩餘騎兵','残りの騎兵'],
  normal:['Standard','일반','普通','標準'],hard:['Veteran','숙련','精銳','精鋭'],
  reserve:['Cavalry','기병 돌격','騎兵突擊','騎馬突撃'],attackers:['riders','기병','名騎兵','騎'],
  warning0:['Choose a post. Archers cover the road. Guards slow riders and strip armor.','초소를 고르세요. 궁병은 길을 지키고 보병은 기병을 늦추고 갑옷을 벗깁니다.','選擇哨點。弓兵守路，步兵減速破甲。','陣地を選ぼう。弓兵は道を守り、歩兵は騎兵を遅らせ鎧を崩す。'],
  warning1:['Riders circle behind the cart. Keep a guard near the bridge.','기병이 뒤를 노립니다. 다리 근처에 보병을 두세요.','騎兵繞到後方，留步兵守橋。','後ろからの襲撃に備え、橋の近くに歩兵を残そう。'],
  warning2:['The captain takes two sacks. Keep your cavalry for his charge.','적장은 두 자루를 빼앗습니다. 기병을 아껴 두세요.','敵將會奪走兩袋，留下騎兵截擊。','敵将は二袋奪う。騎兵を温存しよう。'],
  chief:['Captain approaching · two sacks at risk','적장이 다가옵니다 · 두 자루 위험','敵將來襲 · 留意兩袋糧','敵将接近 · 二袋に注意'],
  east:['East road','동쪽 길','東路','東の道'],north:['North ridge','북쪽 능선','北嶺','北の尾根'],south:['South bank','남쪽 강가','南岸','南岸'],west:['West woods','서쪽 숲','西林','西の森'],
  covering:['Shields raised','방패로 방어 중','正在防禦','防御中'],danger:['Riders closing in!','기병 접근!','騎兵逼近！','騎兵接近！'],
  ready:['Ready','준비','就緒','準備完了'],cancelAim:['Cancel','취소','取消','取消'],
  target:['Tap a group to fire','적을 눌러 사격','點擊騎兵齊射','敵をタップして斉射'],
  lastStand:['Hold the road','길을 지켜라','守住要道','道を守れ'],
  active:['Tap riders to fire. Arrow volley slows time to aim. Raise shields at contact or send cavalry once to sweep riders near the cart.','기병을 누르면 사격합니다. 일제 사격을 누르면 시간이 느려집니다. 접근하면 방패를 들거나 한 번뿐인 기병으로 수레 주변을 지키세요.','點擊騎兵射擊。按齊射減速瞄準。敵近時舉盾，或用一次騎兵突擊掃清車旁敵軍。','敵をタップして射撃。斉射で時間を遅くして狙う。接近したら盾を構えるか、一度だけ騎兵で荷車の周りを守ろう。'],
  lossTD:['The riders took the last sack. Try a tower farther up the road or save your shields for a close call.','마지막 자루를 빼앗겼습니다. 망루를 옮기거나 방패를 아껴 두세요.','最後一袋糧被奪走了。把箭樓往前移，危急時再舉盾。','最後の一袋を奪われた。櫓を前に出すか、盾を温存しよう。'],
  wave0:['Scouts on the road','길목의 정찰대','前方斥候','街道の斥候'],wave1:['Fast cavalry','기병의 기습','輕騎突襲','騎兵の急襲'],wave2:['The final charge','마지막 돌격','最後的衝鋒','最後の突撃'],

  hide:['Hide labels','표시 숨기기','隱藏標記','表示を隠す'],show:['Show labels','표시 켜기','顯示標記','表示を戻す'],
  zoom:['Inspect bridge','다리 확대','放大橋面','橋を拡大'],fit:['Whole map','지도 전체','全圖','全体図'],done:['Close','닫기','關閉','閉じる'],
  moving:['The convoy sets out','수레가 출발합니다','糧車出發','兵糧車が出発'],crossing:['Crossing the river','강을 건너는 중','正在渡河','渡河中'],
  stop:['The cart turns back','수레가 돌아갑니다','糧車折返','兵糧車が引き返す'],clear:['The road is clear','길이 열렸습니다','道路暢通','街道が開いた'],
  skip:['Skip','건너뛰기','略過','スキップ'],again:['Replay','다시 보기','重播','もう一度見る'],
  charge:['One chance to save a cart','한 번뿐인 수레 구출 기회','只有一次救援機會','救援は一度だけ'],
  duel:['Ride out as Wang Ping','왕평으로 출진','扮演王平出戰','王平として出陣'],
  explain:['Score two hits against Zhang He to save the cart. On a draw, the outnumbered escort retreats.','장합을 이기면 수레가 통과합니다. 비기면 부대의 전력으로 결정합니다.','擊退張郃就能護送糧車。若打平，由守軍決定結果。','張郃を退ければ兵糧車が通る。引き分けなら配置した兵で決まる。'],
  barrier:['Build a barricade (+1)','목책 쌓기 (+1)','築木柵 (+1)','柵を築く（+1）'],
  saved:['Wang Ping drove Zhang He back. The cart slipped past.','왕평이 장합을 몰아내고 수레가 통과했습니다.','王平擊退張郃，糧車順利通過。','王平が張郃を退け、兵糧車が通過した。'],
  fenced:['The wooden barrier bought the cart time to pass.','목책 덕분에 수레가 지나갈 시간을 벌었습니다.','木柵擋住了追兵，糧車得以通過。','柵で敵を足止めし、兵糧車を通した。'],
  spent:['Wang Ping had to fall back. The cart is still stranded.','왕평은 물러나야 했습니다. 수레가 통과하지 못했습니다.','王平只好撤退，糧車仍然受阻。','王平は退き、兵糧車は足止めされた。'],
  roadRaid:['Wei saw your bridge guard and shifted troops to the road.','위군은 다리의 수비병을 보고 병력을 길목으로 옮겼습니다.','魏軍見橋頭守備森嚴，改攻要道。','魏軍は橋の守りを見て街道に兵を移した。'],
  bridgeRaid:['Wei saw your road guard and shifted troops to the bridge.','위군은 길목의 수비병을 보고 병력을 다리로 옮겼습니다.','魏軍見要道守備森嚴，改攻橋頭。','魏軍は街道の守りを見て橋に兵を移した。'],
  scouts:['Scouts saw the next attack','정찰대가 본 다음 공격','斥候探得下一輪攻勢','斥候が見た次の攻撃'],
  purpose:['Keep Zhuge Liang’s army supplied. Deliver two carts and hold the road at dusk.','제갈량의 군량을 지키세요. 수레 두 대를 보내고 해 질 녘 길목을 지키세요.','保住諸葛亮的補給。送達兩車糧草，黃昏守住要道。','諸葛亮の軍に兵糧を二台届け、日暮れに街道を守ろう。'],
  perfect:['Every cart arrived','수레가 모두 도착했습니다','糧車全部抵達','全車が到着した'],
  clean:['You kept the road and the water supply open all day. The army can stay in the field.','하루 종일 길과 수원을 지켰습니다. 아군은 진지를 지킬 수 있습니다.','整天糧道與水源都安全無虞，大軍得以留守。','一日中、街道と水源を守り抜き、全軍が陣地に残れた。'],
  adapted:['Wang Ping faces Zhang He in Chapter 95. The convoy and rescue are game inventions.','왕평과 장합의 대결은 소설에 나옵니다. 구출과 수송은 게임 규칙입니다.','王平迎戰張郃出自小說，救援和運糧規則是遊戲改編。','王平と張郃の戦いは原作に登場。救援と輸送はゲーム用の設定。'],
  finalFail:['The last cart turned back at dusk. Without a safe road, Zhuge Liang orders a retreat.','해 질 녘 마지막 수레가 돌아왔습니다. 안전한 길이 없어 제갈량은 철수를 명합니다.','黃昏時最後一輛糧車折返。糧道不保，諸葛亮下令撤軍。','日暮れに最後の兵糧車が引き返した。街道を失い、諸葛亮は撤退を命じた。'],
  hunger:['Only one cart made it. The army has too little grain to stay.','수레 한 대만 도착해 군량이 부족합니다.','只有一車抵達，軍糧不足以支撐大軍。','届いたのは一台だけ。兵糧が足りず、撤退する。'],

  title:['Jieting','가정','街亭','街亭'], strategy:['Strategy','전략','策略','戦略'],battle:['Battle','전투','戰鬥','戦闘'],
  ch:['Chapter 95','제95회','第九十五回','第九十五回'],goal:['Get two grain carts through and hold the road at dusk.','군량 수레 두 대를 보내고 해 질 녘까지 길을 지키세요.','護送兩輛糧車，並在黃昏守住要道。','兵糧車を二台通し、日暮れに街道を守ろう。'],
  dawn:['Dawn','새벽','清晨','夜明け'],noon:['Noon','정오','正午','正午'],dusk:['Dusk','해 질 녘','黃昏','夕暮れ'],
  hill:['Hill','언덕','山頂','山頂'],road:['Road','길목','要道','街道'],bridge:['Bridge','다리','橋頭','橋'],depot:['Granary','군량고','糧倉','兵糧庫'],enemy:['Wei','위','魏','魏'],
  title2:['Hold the supply road','보급로를 지켜라','守住糧道','補給路を守れ'],
  scout:['Scouts','정찰대','斥候','斥候'],team:['Your troops','아군 병력','我軍','味方'],cart:['Delivered','수송 완료','已運抵','輸送済み'],
  who:['Wang Ping','왕평','王平','王平'],ma:['Ma Su','마속','馬謖','馬謖'],
  message:['You are Ma Su. Zhuge Liang sent you with 25,000 men to guard this road. Where will you camp?','당신은 마속입니다. 제갈량이 병사 2만 5천 명을 맡기며 길을 지키라고 했습니다. 어디에 진을 칠까요?','你是馬謖。諸葛亮派你率兩萬五千人守住要道。你要在哪裡紮營？','あなたは馬謖。諸葛亮から二万五千の兵を託された。どこに陣を敷く？'],
  say:['“We can see for miles up there. But if they take the bridge, how will we get water?”','“산 위에서는 멀리 보이지만 적이 다리를 차지하면 물은 어디서 얻겠습니까?”','「山上看得遠，但敵人若奪橋，我們到哪裡取水？」','「山頂なら遠くまで見えます。ですが橋を奪われたら、水はどこから？」'],
  help:['One unit is 5,000 men. Use − then + to move one. Match or beat both enemy numbers.','한 부대는 5천 명입니다. −와 +로 옮겨 길목과 다리에 각각 적군 이상의 병력을 두세요.','每隊五千人。先按 − 再按 + 調兵。要道與橋頭的兵力都要至少與敵軍相同。','一隊は五千人。−と＋で移動。街道と橋の両方で敵と同数以上の兵を置こう。'],
  early:['A unit on the hill reveals the next attack.','언덕에 한 부대를 남겨 두면 다음 공격을 미리 알 수 있습니다.','留一隊在山頂，就能看清下次攻勢。','山に一隊残せば次の敵の動きが分かる。'],
  late:['Last cart. The scouts can come down now.','마지막 수레입니다. 이제 정찰대도 내려올 수 있습니다.','最後一輛車，山上的斥候也可以下來了。','最後の一台だ。もう斥候も山を下りてよい。'],
  blind:['No lookout. Move a unit uphill to scout.','정찰대가 없습니다. 한 부대를 언덕으로 보내세요.','無人放哨。調一隊上山偵察。','見張りがいない。一隊を山に送って偵察しよう。'],
  free:['Reserve','예비대','預備隊','予備隊'],moves:['Moves left','이동 가능','可調動','移動可能'],send:['Send grain cart','군량 수레 보내기','派出糧車','兵糧車を送る'],
  undo:['Undo orders','명령 취소','重下命令','配置を戻す'],resolve:['Next watch','다음 시간','下一時段','次へ'],report:['See outcome','결과 보기','查看結果','結果を見る'],
  delivered:['The cart got through','수레가 통과했습니다','糧車順利通過','兵糧車が通った'],dry:['The bridge fell','다리를 빼앗겼습니다','橋頭失守','橋を奪われた'],cut:['The road was cut','길이 막혔습니다','糧道被截斷','街道を断たれた'],
  dryWhy:['The men lost access to the river. The cart turned back.','병사들이 강물을 구할 수 없어 수레가 돌아왔습니다.','士兵無法取水，糧車只好折返。','水をくめず、兵糧車は引き返した。'],
  cutWhy:['The enemy slipped past your camp and blocked the grain road.','적이 진영을 지나 군량 수송로를 막았습니다.','敵軍繞過營地，封住了運糧的路。','敵は陣の脇を抜け、兵糧の道を塞いだ。'],
  ok:['Water carriers reached the river and the escort kept the road open.','병사들이 강물을 긷고 호위대는 길목을 지켰습니다.','士兵從河裡取了水，護衛也守住了要道。','川で水をくみ、護衛も街道を守り通した。'],
  held:['The pass holds','길목을 지켰습니다','守住街亭','街亭を守り抜いた'],loss:['Withdrawal','철수','撤軍','撤退'],
  winCopy:['Your convoy reached the army. With the road still open, Zhuge Liang can stay in the field.','수레가 아군에 도착했습니다. 보급로를 지켜 제갈량은 작전을 계속할 수 있습니다.','糧車抵達大營。糧道仍通，諸葛亮可以繼續進軍。','兵糧が届き、道も無事だ。諸葛亮は進軍を続けられる。'],
  loseCopy:['The last supply route needs both water and a clear road. Your army falls back to regroup.','마지막 보급에는 물과 길이 모두 필요합니다. 아군은 물러나 재정비합니다.','運糧需要水源和暢通的道路。大軍只好撤回整頓。','水と道の両方が必要だ。軍は退いて態勢を立て直す。'],
  novel:['In the novel','소설에서는','小說裡','物語では'],
  book:['Ma Su camps on the hill despite Wang Ping’s warning. Sima Yi cuts off the water. The loss of Jieting forces Zhuge Liang to retreat.','마속은 왕평의 충고에도 산 위에 진을 칩니다. 사마의가 물길을 끊고 가정을 잃은 제갈량은 물러납니다.','馬謖不聽王平勸告，在山上紮營。司馬懿切斷水源。街亭失守，諸葛亮只得退兵。','馬謖は王平の忠告を聞かず山上に布陣。司馬懿が水の道を断ち、街亭を失った諸葛亮は撤退した。'],
  fiction:['Map, carts and strength values are game rules. Dialogue is adapted.','지도와 수레, 전력 수치는 게임 설정이며 대사는 각색했습니다.','地圖、糧車與兵力數值為遊戲設定，對話經改寫。','地図・荷車・戦力の数値はゲーム用の設定で、台詞は翻案です。'],
  retry:['Try another plan','다시 계획하기','重擬策略','作戦を練り直す'],advice:['Ask Wang Ping','왕평의 조언','請教王平','王平に相談'],close:['Back to orders','명령으로','返回布陣','配置に戻る'],
  plan:['Use his plan','조언 따르기','採用建議','案を採用'],need:['Enemy strength','적군 병력','敵軍兵力','敵の兵力'],
  advice1:['Keep scouts on the hill until dusk. Use the rest to protect the road and the bridge, starting with the larger threat.','해 질 녘까지 언덕에 정찰병을 두고 나머지는 길과 다리를 지키게 하십시오. 적이 많은 곳이 먼저입니다.','留斥候在山上直到黃昏。其餘兵力守要道和橋頭，先顧敵軍較多的一邊。','夕方まで山に斥候を置き、残りで街道と橋を守りましょう。敵が多い方を優先します。'],
  more:['Deploy reserves first','예비대를 배치하세요','先部署預備隊','予備隊を配置しよう'],
  why:['What good is a view of the valley if no one can reach the river?','강으로 내려갈 수 없다면 계곡이 다 보인들 무슨 소용일까요?','若到不了河邊，看得見整座山谷又有何用？','川へ下りられないなら、谷を見渡せても何の役に立つだろう？']
 };
 const tr=k=>L(...words[k]),sites=['hill','road','bridge'];
 let state;
 const button=(a,label,cls='',v='',off=false)=>'<button type="button" data-act="s-'+a+'" data-v="'+v+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>';
 const total=a=>a.reduce((x,y)=>x+y,0);
 // Coordinates follow the painted road. The river runs under the span at (388,383).
 const track='M136 493 C195 474 228 470 245 425 S309 398 353 387 L420 374 C457 360 436 337 498 330 S595 330 621 301 C639 257 650 275 708 238 S703 198 786 153 L810 132';
 const SVG=body=>'<svg class="trail" viewBox="0 0 900 600" aria-hidden="true">'+body+'</svg>';
 const route='<path id="roadTrack" d="'+track+'"/>';
 const guides='<g class="guides"><path id="callouts" d="M235 73 L307 73 L406 93 M595 192 L595 250 L554 309 M369 529 L369 453 L391 410"/><use href="#callouts"/>'+
   [[406,93],[554,309],[391,410]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="5"/>').join('')+'</g>';
 const cartIcon='<svg viewBox="0 0 28 22" aria-hidden="true"><path d="M2 5h18l-2 9H5ZM19 8l7-5M7 4V2h8v2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="18" r="2.5"/><circle cx="16" cy="18" r="2.5"/></svg>';
 const glass='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M6 10h8M10 6v8"/></svg>';
 const eye='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.6"/></svg>';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0,hidden=false;
 function board(badges,moving,report){
   const labels=!hidden&&!moving;
   const trace='<defs>'+route+'<clipPath id="supplySide"><rect width="344" height="600"/><rect x="429" width="185" height="600"/></clipPath><clipPath id="raidSide"><rect x="614" width="286" height="600"/></clipPath></defs><g class="lines"><g clip-path="url(#supplySide)"><use href="#roadTrack" class="backline"/><use href="#roadTrack" class="flow"/></g><g clip-path="url(#raidSide)"><use href="#roadTrack" class="backline"/><use href="#roadTrack" class="advance"/></g></g>';
   const scene='<g class="actors"><circle class="ripple" r="20"/></g>';
   const canvas='<div class="terrainBoard'+(!labels?' bare':'')+(moving?' rolling':'')+'">'+
     SVG(trace+guides+(moving||report?scene:''))+(moving||report?'<canvas class="escorts" width="1350" height="900" aria-hidden="true"></canvas>':'')+
     '<div class="placeTags"'+(labels?'':' hidden')+'>'+badges+
     '<span class="storehouse">'+tr('depot')+'</span><span class="invader"><i class="crest wei"></i>'+tr('enemy')+'</span></div></div>';
   const tools='<div class="mapTools">'+(moving?
     '<span class="motionText" role="status">'+tr('moving')+'</span>'+button('skip',tr('skip')+' ›','mapAction'):
     button('labels',eye+tr(hidden?'show':'hide'),'mapAction')+button('zoom',glass+tr('zoom'),'mapAction')+(!report&&!state.td&&state.day===0?button('convoy',tr('live')+' →','mapAction'):'' )+(report?button('replay','↻ '+tr(state.td?'routeOnly':'again'),'mapAction'):''))
     +'</div>';
   return '<div class="mapStage">'+canvas+tools+'</div>';
 }
 function inspect(){
   const d=document.createElement('dialog');d.className='inspectMap';d.setAttribute('aria-label',tr('title'));
   d.innerHTML='<div><span data-gloss>'+tr('title')+'</span><button class="mapAction" id="inspectScale">'+tr('fit')+'</button><button class="mapAction" id="inspectClose">'+W.nav.back()+'</button></div><div class="panMap"><div role="img" aria-label="'+tr('bridge')+'"></div></div>';
   root.append(d);W.markNames(d,true);d.showModal();
   const viewport=d.querySelector('.panMap'),photo=viewport.firstChild,toggle=d.querySelector('#inspectScale');
   let enlarged=true;
   const size=()=>{
    const w=Math.min(viewport.clientWidth,viewport.clientHeight*1.5);
    photo.style.width=(enlarged?Math.max(w*1.86,920):w)+'px';
    viewport.scrollLeft=photo.offsetWidth*.43-viewport.clientWidth/2;
    viewport.scrollTop=photo.offsetHeight*.64-viewport.clientHeight/2;
    toggle.textContent=tr(enlarged?'fit':'zoom');
   };
   const resize=new ResizeObserver(size);resize.observe(viewport);
   toggle.onclick=()=>{enlarged=!enlarged;size();};
   d.querySelector('#inspectClose').onclick=()=>d.close();
   d.onclose=()=>{resize.disconnect();d.remove();root.querySelector('[data-act=s-zoom]')?.focus({preventScroll:true});};
   let start;
   viewport.onpointerdown=e=>{if(e.pointerType==='touch')return;start=[e.clientX+viewport.scrollLeft,e.clientY+viewport.scrollTop];viewport.setPointerCapture(e.pointerId);};
   viewport.onpointermove=e=>{if(start){viewport.scrollLeft=start[0]-e.clientX;viewport.scrollTop=start[1]-e.clientY;}};
   viewport.onlostpointercapture=()=>{start=null;};size();
 }
 function animateMap(s,active){
   const svg=root.querySelector('.trail'),path=svg.querySelector('#roadTrack'),len=path.getTotalLength();
   const place=(el,x,flip,scale,dy=0)=>{
    const pt=path.getPointAtLength(Math.max(0,Math.min(1,x))*len);
    el.setAttribute('transform','translate('+pt.x+' '+(pt.y+dy)+') scale('+(flip?-scale:scale)+' '+scale+')');
   };
   const brush=root.querySelector('.escorts').getContext('2d'),ring=svg.querySelector('.ripple');
   const at=u=>path.getPointAtLength(Math.max(0,Math.min(1,u))*len);
   const status=root.querySelector('.motionText'),success=s.reason==='delivered';
   const stop=s.reason==='dry'?.358:s.reason==='cut'?.658:.76;
   const scale=Math.max(.9,Math.min(1.48,585/Math.max(1,svg.getBoundingClientRect().width)));
   const impact=stop+.056;
   const origin=performance.now()-(s.elapsed||0);
   const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
   function paint(now){
     if(s!==state||!svg.isConnected)return;
     const time=active?Math.min(1,(now-origin)/3850):1;
     s.elapsed=time*3850;
     const advance=smooth(time/.66),back=smooth((time-.69)/.31);
     const pos=stop*advance+back*(success?.21:-stop+.027);
     const routed=time>.7&&!success;
     brush.setTransform(1.5,0,0,1.5,0,0);brush.clearRect(0,0,900,600);
     const cargo=at(pos),clk=time*3.85;
     V.cart(brush,cargo.x,cargo.y,.137*scale,clk,routed?-1:1,!active);
     for(let i=0;i<3;i++){
       const u=1.01-(1.01-impact)*smooth((time-.07)/.56)+.049*i+(success?.29:-.025)*back;
       const rider=at(u);brush.save();
       brush.globalAlpha=smooth((time-.04*i)/.13)*(1-(success?1:.07)*back);
       V.horse(brush,0,rider.x,rider.y+12*i,(.158-.012*i)*scale,clk+.22*i,!success||time<.69?-1:1,!active);brush.restore();
     }
     place(ring,impact,false,1);ring.setAttribute('r',String(11+smooth((time-.56)/.32)*70));
     ring.style.opacity=String(Math.max(0,1-Math.abs(time-.67)*8));
     if(!active)return;
     const caption=tr(time<.28?'moving':time<.62?(s.reason==='dry'?'bridge':'crossing'):success?'clear':'stop');
     if(status.textContent!==caption)status.textContent=caption;
     if(time<1)frame=requestAnimationFrame(paint);else complete();
   }
   V.load().then(()=>paint(performance.now()));
 }
 function complete(){
   const s=state;if(!s||s.view!=='march')return;
   cancelAnimationFrame(frame);
   s.view='report';s.elapsed=0;
   if(!s.replay){
    s.log[s.day]=s.reason;
    s.score=s.log.filter(x=>x==='delivered').length;
    s.seen=true;W.play(s.reason==='delivered'?'recruit':'drums');
   }
   s.replay=false;render();
   root.querySelector('.mapStage')?.scrollIntoView({block:'nearest'});
 }
 function dispatch(reason,replay=false){
   const s=state;s.pick=-1;s.reason=reason;s.elapsed=0;s.view='march';s.replay=replay;
   if(reduce.matches&&!replay){complete();return;}
   W.play('march');render();
   root.querySelector('.mapStage').scrollIntoView({block:'nearest'});
   root.querySelector('[data-act=s-skip]').focus({preventScroll:true});
 }
 // Real-time escort. Fixed step mechanics use distance along the painted route.
 const pads=W.escort.pads;
 const objects=['watch','grain','well'];
 const museum=[
  ['Watchtower with Four Archers','2000.662.4a–c',49521],
  ['Granary Tower','13.100.11',52010],
  ['Model of Wellhead with Bucket','2000.662.12a, b',49532]
 ];
 function exhibit(){
  const n=state.td.perk,[catalogue,num,id]=museum[n];
  const title=[
   W.local(catalogue,'궁수 네 명이 있는 망루','四弓手望樓','四人の弓兵がいる望楼'),
   W.local(catalogue,'곡창 모형','穀倉樓','穀倉の模型'),
   W.local(catalogue,'두레박이 있는 우물 모형','帶桶井口模型','つるべのある井戸の模型')
  ][n];
  const term=[['Watchtower','망루','望樓','望楼'],['Granary','곡창','穀倉','穀倉'],['Well','우물','水井','井戸']][n];
  const d=document.createElement('dialog');d.className='exhibit';
  d.innerHTML='<div class="compare"><div class="artifact pic'+n+'" role="img"  aria-label="'+title+'"></div><div class="painted artX'+n+'" aria-hidden="true"></div></div><div><div class="eyebrow">'+tr('han')+'</div><h2>'+title+'</h2>'+W.wordNote(term)+'<p>'+tr('fact'+n)+'</p><p>'+tr('rule')+' · '+tr('perk'+n)+'</p><a href="https://www.metmuseum.org/art/collection/search/'+id+'" target="_blank" rel="noopener">The Metropolitan Museum of Art ↗</a><small>'+num+' · Open Access · CC0</small><button class="navKey navBack">'+W.nav.back()+'</button></div>';
  if(location.protocol!=='file:')d.querySelector('button').insertAdjacentHTML('beforebegin','<a class="browseObjects" href="gallery.html" target="_blank" rel="noopener">'+tr('seeArt')+' ↗</a>');
  const head=document.createElement('header');head.append(d.querySelector('button'));d.prepend(head);
  root.append(d);W.markNames(d,true);d.showModal();d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();
 }
 function newConvoy(hard=false){
  newGame();state.td={build:[0,0,0,0,0],pick:1,wood:6,perk:0,raiders:[],fx:[],time:0,hard};
 }
 const V=W.caravan,Q=W.escort;
 const sourceLink=()=>'<a href="https://zh.wikisource.org/wiki/三國演義/第095回" target="_blank" rel="noopener noreferrer">'+
   W.local('The novel · Chapter 95 (Chinese)','원작 소설 · 제95회 (중국어)','原著小說 · 第九十五回','原作小説 · 第95回（中国語）')+'</a>';
 function renderDefense(header,title,progress){
   const s=state,t=s.td,active=s.view==='defending',chosen=t.build[t.pick],y=root.scrollTop;
   const stations=pads.map(([x,y],i)=>'<button style="left:'+x/9+'%;top:'+y/6+'%" data-act="s-pad" data-v="'+i+'" aria-label="'+tr('point')+' '+(i+1)+(t.build[i]?' · '+tr(t.build[i]===1?'bow':'guard'):'')+'" aria-pressed="'+(t.pick===i)+'" class="pad '+(t.build[i]?'built':'')+'">'+(i+1)+'</button>').join('');
   const map='<div class="terrainBoard defenseMap">'+SVG('<defs>'+route+'</defs>')+'<canvas class="escorts" width="1350" height="900" '+(active?'role="button" tabindex="0" aria-label="'+tr('target')+'"':'aria-hidden="true"')+'></canvas>'+
    (active||hidden?'':stations)+'</div>';
   const tools='<div class="mapTools">'+(active?
     '<span class="cargo"></span><span class="raids"></span>'+button('pause',tr(t.paused?'Go':'pause'),'mapAction'):
     button('labels',eye+tr(hidden?'show':'hide'),'mapAction')+button('zoom',glass+tr('zoom'),'mapAction')+(s.day===0?button('classic',tr('orders'),'mapAction'):''))+'</div>';
   const cards=objects.map((key,i)=>button('perk','<span class="artifact pic'+i+'"></span>'+tr(key),t.perk===i?'picked':'',i)).join('');
   const challenge=s.day?'':'<div class="challenge">'+button('normal',tr('normal'),t.hard?'':'selected')+button('hard',tr('hard'),t.hard?'selected':'')+'</div>';
   const count=Q.raids[s.day].reduce((n,[,,s])=>n+s.length+(t.hard&&s.length===2?1:0),0);
   const components='<div class="defHead"><h2>'+tr('wave'+s.day)+'</h2><span>'+tr('wood')+'　'+t.wood+'</span></div>'+challenge+
    '<details class="ordersNote"><summary>'+count+' '+tr('attackers')+' · '+tr('tips')+'</summary><p>'+tr('warning'+s.day)+' '+tr('sackLoss')+'</p></details>'+
    '<div class="builds"><span>'+tr('point')+' '+(t.pick+1)+'</span>'+
     (chosen?button('sell',tr(chosen===1?'bow':'guard')+' · '+tr('remove')+' +'+(chosen===1?3:2)):
      button('bow',tr('bow')+' · 3','','',t.wood<3)+button('guard',tr('guard')+' · 2','','',t.wood<2))+'</div>'+
     '<div class="hanRow"><span>'+tr('relic')+'</span>'+button('artifact',tr('museum')+' ↗')+'</div>'+
     '<div class="artifacts">'+cards+'</div><p class="bonus">'+tr('perk'+t.perk)+'</p>'+button('start',tr('defend'),'send','',!t.build.some(Boolean));
   const during='<div class="raidNotice" aria-live="polite"></div><div class="distance"><i></i></div><div class="abilities">'+
     ['volley','shield','charge'].map((a,i)=>button(a,'<span>'+tr(i===2?'reserve':a)+'</span><small></small>')).join('')+
     '</div><div class="liveHelp"><canvas width="768" height="390" class="liveEscort" aria-hidden="true"></canvas><details class="ordersNote"><summary>'+tr('tips')+'</summary><p>'+tr('active')+' '+tr('sackLoss')+'</p></details></div>';
   root.innerHTML=header+'<div class="commandPost escort">'+title+'<div class="sGrid'+(active?' liveGrid':'')+'"><section><div class="mapStage">'+map+tools+'</div>'+progress+'</section><section class="orders">'+(active?during:components)+'</section></div></div><div class="credits">'+sourceLink()+'</div>';
   if(active)root.querySelector('.credits')?.remove();
   W.markNames(root,true);
   if(!active&&!s.day)W.introButton(root.querySelector('.mapTools'),1);
   playDefense(s,active);root.scrollTop=y;
 }
 function defendOrder(a,i){
  const s=state,t=s.td;
  if(s.view==='orders'){
   if(a==='artifact')return exhibit();
   if(a==='normal'||a==='hard')t.hard=a==='hard';
   if(a==='pad'){t.pick=i;W.play('click');}
   if(a==='perk'){t.perk=i;W.play('click');}
   if(a==='sell'&&t.build[t.pick]){t.wood+=t.build[t.pick]===1?3:2;t.build[t.pick]=0;}
   if(a==='bow'||a==='guard'){
    const cost=a==='bow'?3:2;
    if(!t.build[t.pick]&&t.wood>=cost){
     t.wood-=cost;t.build[t.pick]=cost===3?1:2;hidden=false;W.play('march');
     const open=[2,3,4,0,1].find(j=>!t.build[j]);if(open!=null)t.pick=open;
    }
   }
   if(a==='start'&&t.build.some(Boolean)){Q.start(t,s.day);s.view='defending';W.play('drums');}
  }else if(s.view==='defending'){
   if(a==='pause')t.paused=!t.paused;
   if(['volley','shield','charge'].includes(a)){
    Q.orders(t,a==='volley'?'aim':a,null,W.play);return;
   }
  }
  render();
  if(a==='start'||a==='pause')root.querySelector('.defenseMap').scrollIntoView({block:innerWidth<850?'start':'nearest'});
 }
 function playDefense(s,active){
  const t=s.td,q=k=>root.querySelector(k),path=q('#roadTrack'),len=path.getTotalLength(),canvas=q('.escorts'),c=canvas.getContext('2d');
  const live=q('.liveEscort'),side=live?.getContext('2d');
  const list=Array.from({length:1201},(_,i)=>path.getPointAtLength(i/1200*len));
  const at=u=>list[Math.max(0,Math.min(1200,Math.round(u*1200)))];
  const acts=['volley','shield','charge'].map(n=>q('[data-act=s-'+n+']'));
  const dir=['east','west','south','north'],tau=Math.PI*2;
  const small=canvas.clientWidth<510,z=small?1.25:1;
  const circle=(x,y,r,col,fill,w=3)=>{
   c.beginPath();c.arc(x,y,r,0,tau);
   if(fill){c.fillStyle=fill;c.fill();}if(col){c.lineWidth=w;c.strokeStyle=col;c.stroke();}
  };
  const pointer=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*900/b.width,(e.clientY-b.top)*600/b.height]};
  const fire=p=>Q.orders(t,'fire',p,W.play);
  if(active){
   canvas.onclick=e=>fire(pointer(e));
   canvas.onpointermove=e=>{if(t.aim)t.focus=pointer(e);};
   canvas.onpointerleave=()=>{t.focus=null};
   canvas.onkeydown=e=>{
    if(!t.raiders.length||t.paused)return;
    if(['ArrowRight','ArrowLeft',' ','Enter'].includes(e.key)){
     e.preventDefault();const targets=t.raiders.slice().sort((a,b)=>a.x-b.x);
     t.sel=((t.sel||0)+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)+targets.length)%targets.length;
     const r=targets[t.sel];if(e.key==='Enter'||e.key===' ')fire([r.x,r.y-20]);else if(!t.volley){t.aim=true;t.focus=[r.x,r.y-20];}
    }
   };
  }
  const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
  function paint(){
   const {time}=t,cart=active?t.cart||at(0):at(0),clk=reduce.matches?0:time;
   c.setTransform(1.5,0,0,1.5,0,0);c.clearRect(0,0,900,600);
   const wash=c.createLinearGradient(0,0,0,600);
   wash.addColorStop(0,['#ffe7aa21','#e8f2fa05','#1019314b'][s.day]);wash.addColorStop(.76,'#efebdb15');wash.addColorStop(1,'#29273543');
   c.fillStyle=wash;c.fillRect(0,0,900,600);
   const next=active?t.plan.slice(t.next).find(r=>r.first):null;
   if(!active&&!hidden||next&&next.at-time<3.6){
    for(const k of active?[next.lane]:[0,1,2,3]){
     const f=Q.flank[k],p=f?at(f.join):at(.81),[x,y]=f?.from||[812,132];
     c.save();c.setLineDash([8,7]);c.beginPath();c.moveTo(x,y);
     c.quadraticCurveTo(...(f?.bend||[733,183]),p.x,p.y);c.lineWidth=active?5:3;c.strokeStyle=active?'#6f440e':'#502b09a0';c.stroke();
     c.restore();c.save();c.translate(x,y);c.rotate(Math.atan2(p.y-y,p.x-x));
     c.fillStyle='#31241f';c.strokeStyle='#f4c477';c.lineWidth=3;
     const flag=new Path2D('M23 0L-17 -18L-9 0L-17 18Z');c.fill(flag);c.stroke(flag);c.restore();
    }
   }
   if(!active&&!hidden){
    const p=pads[t.pick],r=t.build[t.pick]===2?125:t.perk===0?204:170;
    c.setLineDash([7,6]);circle(...p,r,'#193a3fbf','#3baeb624');c.setLineDash([]);
   }
   c.save();c.shadowColor='#fff9e8';c.shadowBlur=6;
   for(const [i,p] of pads.entries())if(t.build[i])V.post(c,...p,t.build[i],clk);
   c.restore();
   if(active&&t.ward>0){
    circle(cart.x+21,cart.y-17,62*z,'#131c24','#61e1fa44',7);
    circle(cart.x+21,cart.y-17,62*z,'#9cfaff',null,4);
   }
   V.cart(c,cart.x,cart.y,.15*z,clk,1,!active,t.ward>0);
   if(!active)return;
   if(t.charge>0){
    const k=(2.2-t.charge)/2.2;
    for(let j=0;j<3;j++){
     const x=at(.84*t.time/t.duration-.2+.49*k-.05*j);
     V.horse(c,1,x.x,x.y+j*18-12,.156*z,clk+j*.22);
    }
   }
   const sorted=t.raiders.slice().sort((a,b)=>a.y-b.y);
   for(let r of sorted){
    const scale=(r.boss?.194:r.armour?.164:.128)*z;
    c.save();c.globalAlpha=r.blink>.055?.58:1;
    V.horse(c,0,r.x,r.y,scale,clk+r.k*.27,r.front);c.restore();
    const y=r.y-scale*459;
    c.fillStyle='#14151b';c.fillRect(r.x-21,y-8,42,9);
    c.fillStyle=r.armour?'#fffadb':'#ffc05a';c.fillRect(r.x-19,y-6,38*r.life/r.max,5);
    if(r.armour)for(let j=0;j<(r.boss?2:1);j++){
     c.save();c.translate(r.x+24+j*11,y-7);c.fillStyle='#222';c.strokeStyle='#e4cda0';c.lineWidth=2;
     const s=new Path2D('M-7 -5H7V4L0 11L-7 4Z');c.fill(s);c.stroke(s);c.restore();
    }
   }
   for(const f of t.fx){
    if(f.age<0)continue;const k=f.age/f.life;
    c.save();c.globalAlpha=1-k*.6;
    if(f.ring)circle(f.x,f.y,t.radius,'#173c45','#d7fafd70',3);
    else if(f.burst){
     for(let j=0;j<16;j++){
      const a=2.4*j,d=k*(35+j*1.9);
      c.translate(f.x,f.y);c.rotate(a);c.fillStyle=j%2?'#ffecb2':'#29282b';c.fillRect(d,0,(1-k)*19,3);c.rotate(-a);c.translate(-f.x,-f.y);
     }
    }else{
     const dx=f.to[0]-f.from[0],dy=f.to[1]-f.from[1];
     c.translate(f.from[0]+k*dx,f.from[1]+k*dy-43*Math.sin(Math.PI*k));
     c.rotate(Math.atan2(dy-136*Math.cos(Math.PI*k),dx));
     c.fillStyle='#10131b';c.fillRect(-44,-3,46,6);c.fillStyle='#eefaff';c.fillRect(-42,-1,40,2);
     const a=new Path2D('M-6 -6L12 0L-6 6Z');c.fill(a);c.strokeStyle='#111';c.lineWidth=2;c.stroke(a);
    }c.restore();
   }
   if(t.aim&&!t.paused){
    const r=t.raiders.slice().sort((a,b)=>a.gap-b.gap)[0];
    if(r){const p=t.focus||[r.x,r.y-25];circle(...p,t.radius,'#122428','#92dee95a',7);circle(...p,t.radius,'#d2ffff',null,3);}
   }
   if(t.hit){c.strokeStyle='#f8b649';c.lineWidth=18*t.hit/.34;c.strokeRect(0,0,900,600);}
   const left=t.count-t.next+t.raiders.length;
   const close=t.raiders.some(r=>r.gap<(t.hard?135:170)),boss=t.raiders.some(r=>r.boss);
   const note=t.paused?tr('pause'):t.aim?tr('target'):t.ward?tr('covering'):close?tr('danger'):boss?tr('chief'):next?tr(dir[next.lane])+' · '+Math.ceil(next.at-time)+'s':tr('lastStand');
   set(q('.raidNotice'),note);
   q('.raidNotice').classList.toggle('urgent',close&&!t.ward);
   q('.distance i').style.width=Math.min(100,t.time*100/t.duration)+'%';
   set(q('.cargo'),tr('sacks')+'  '+Math.max(0,t.hp)+' / '+t.capacity);
   set(q('.raids'),tr('threat')+'  '+left);
   acts.forEach((b,i)=>{
    const remaining=i===0?t.volley:i===1?t.shield:t.charge;
    b.disabled=!!(t.paused||remaining>0||(!i&&!t.raiders.length)||i===2&&t.spent);
    b.classList.toggle('arming',!i&&t.aim);
    set(b.querySelector('small'),remaining>0?remaining.toFixed(1)+'s':i===2?t.spent?'—':'× 1':!i&&t.aim?tr('cancelAim'):tr('ready'));
   });
   if(live&&(!reduce.matches||!live.dataset.painted)){
    side.setTransform(.6,0,0,.6,0,-22);V.crossing(side,clk,time/t.duration,false,t);live.dataset.painted='1';
   }
  }
  let last=performance.now(),bank=0,drawn=-999;
  function tick(now){
   if(!canvas.isConnected||s!==state)return;
   if(!t.paused&&!document.hidden)bank+=Math.min(.2,Math.max(0,(now-last)/1000))*(t.aim?(t.hard?.26:.19):1);
   last=now;
   while(bank>=1/60&&t.hp>0&&t.time<t.duration){Q.advance(t,1/60,at,len,W.play);bank-=1/60;}
   if(!t.paused&&(t.hp<=0||t.time>=t.duration)){
    s.reason=t.hp<=0?'cut':'delivered';s.view='march';complete();root.scrollTop=0;return;
   }
   if(now-drawn>=32||t.paused){paint();drawn=now;}
   if(!t.paused)frame=requestAnimationFrame(tick);
  }
  V.load().then(()=>{if(canvas.isConnected&&s===state){last=performance.now();if(active)tick(last);else paint();}});
 }
 function newGame(){
  state={day:0,forces:[4,0,1],threats:[[3,1]],score:0,log:[],used:false};begin();
 }
 const deficit=s=>s.threats[s.day].reduce((n,v,i)=>n+Math.max(0,v-s.forces[i+1]),0);
 function begin(){
  const s=state;s.response=null;s.reason=null;s.elapsed=0;s.start=s.forces.slice();s.seen=s.forces[0]>0;s.view='orders';s.suggest=false;s.pick=-1;
 }
 const moved=(s,a)=>total(a.map((n,i)=>max(0,s.start[i]-n)));
 const max=Math.max;
 function change(i,n){
  const s=state,arr=s.forces.slice();
  arr[i]+=n;
  if(arr[i]<0||total(arr)>5||moved(s,arr)>(s.day?2:5))return false;
  return arr;
 }
 function apply(arr){state.forces=arr;state.pick=-1;if(arr[0])state.seen=true;W.play('select');}
 function send(){
  const s=state,[r,b]=s.threats[s.day];
  if(total(s.forces)!==5)return;
  const reason=s.forces[2]<b?'dry':s.forces[1]<r?'cut':'delivered';
  // Wei shifts towards the less defended approach. At dusk both posts come under pressure.
  const base=s.day+1;
  if(s.day<2)s.threats[s.day+1]=s.forces[1]>s.forces[2]?[base,3]:[3,base];
  dispatch(reason);
 }
 const sheet=n=>'<div class="stratArt art'+n+'" aria-hidden="true"></div>';
 function render(){
  cancelAnimationFrame(frame);
  const s=state,final=s.view==='end',orders=s.view==='orders',reason=s.reason||s.log.at(-1);
  const moving=s.view==='march',report=s.view==='report';
  const win=s.score>=2&&reason==='delivered',need=s.threats[s.day]||[0,0],left=5-total(s.forces);
  const maxMoves=s.day?2:5,possible=maxMoves-moved(s,s.forces);
  const mark=i=>s.seen?need[i]:'?';
  const name=tr('title');
  root.hidden=false;root.className='planning';document.title=W.nameText(tr('strategy')+' · '+name);
  const header='<div class="bookbar">'+button('home',W.nav.back(),'toFight')+
   '<div class="stratBrand">'+tr(s.td?'live':'strategy')+'</div><div class="reading">'+W.readingPicker()+sound()+'</div></div>';
  const progress='<div class="milestones">'+[0,1,2].map((k)=>'<span class="'+(k===s.day?'now':'')+'">'+(s.log[k]?s.log[k]==='delivered'?'✓ ':'× ':['Ⅰ ','Ⅱ ','Ⅲ '][k])+tr(['dawn','noon','dusk'][k])+'</span>').join('')+'</div>';
  const cart='<span class="delivered">'+cartIcon+' '+tr('cart')+' '+Math.min(s.score,2)+' / 2</span>';
  const title='<div class="planHeading"><div><h1 data-gloss>'+name+'</h1><p>'+tr(s.td?'tdgoal':'purpose')+'</p></div>'+cart+'</div>';
  const panel=()=>'<div class="memo">'+sheet(0)+'<div><div class="eyebrow">'+tr('who')+'</div><div>'+tr(s.day===0?'say':!s.seen?'blind':s.day===1?'early':'late')+'</div></div></div>';
  const badges=sites.map((site,i)=>button('pin','<i class="crest shu"></i>'+tr(site)+' <span>'+s.forces[i]+'</span>','post '+site+(s.pick===i?' chosen':''),i,!orders||s.suggest)).join('');
  if(s.td&&(orders||s.view==='defending'))return renderDefense(header,title,progress);
  const map=board(s.td?'':badges,moving,report);
  const threat='<div class="pressure"><span><i class="crest wei"></i>'+tr('need')+'</span><span>'+tr('road')+' '+mark(0)+'　'+tr('bridge')+' '+mark(1)+'</span></div>';
  const rows=sites.map((key,i)=>'<div class="deployrow"><span>'+tr(key)+'</span><div class="diamonds" aria-hidden="true">'+[0,1,2,3,4].map(n=>'<i class="crest shu '+(s.forces[i]>n?'':'empty')+'"></i>').join('')+'</div>'+
    button('take','−<span class="sr">'+tr(key)+'</span>','stepper',i,!change(i,-1))+'<output>'+s.forces[i]+'</output>'+button('give','+<span class="sr">'+tr(key)+'</span>','stepper',i,!change(i,1))+'</div>').join('');
  let detail='';
  if(final){
   detail='<div class="verdict"><div>'+sheet(win?2:3)+progress+'</div><div><div class="eyebrow">'+name+'　'+s.score+' / 3</div><h1>'+tr(s.score===3?'perfect':win?'held':'loss')+'</h1><p>'+tr(s.score===3?'clean':win?'winCopy':reason==='delivered'?'hunger':'finalFail')+'</p><div class="sActions">'+(bridgeRun?button('changban',L('Level 3 · Changban Bridge','3단계 · 장판교','第三關 · 長坂橋','第三戦 · 長坂橋'),'send'):'')+button('reset',tr('retry'),bridgeRun?'':'send')+button('home',tr('battle'))+'</div></div></div>';
  }else{
   let aside;
   if(moving)aside='<div class="dispatch liveReport">'+sheet(1)+'<h2>'+tr(['dawn','noon','dusk'][s.day])+'</h2>'+threat+'</div>';
   else if(report){
    const raid=s.threats[s.day+1],short=s.td?null:deficit(s);
    const forecast=raid&&s.forces[0]?'<div class="forecast">'+tr(raid[1]===3?'bridgeRaid':'roadRaid')+
      '<div>'+tr('scouts')+'　'+tr('road')+' '+raid[0]+' · '+tr('bridge')+' '+raid[1]+'</div></div>':'';
    const rescue=reason!=='delivered'&&!s.used?'<div class="rescue"><h3>'+tr('charge')+'</h3><p>'+tr('explain')+'</p><div class="sActions">'+
      button('duel',tr('duel'),'rideOut')+(short===1?button('barrier',tr('barrier')):'')+'</div></div>':'';
    aside='<div class="dispatch" role="status">'+sheet(reason==='delivered'?2:3)+'<h2>'+tr(reason)+'</h2><p>'+tr(s.response||(reason==='delivered'?'ok':s.td?'lossTD':reason+'Why'))+'</p>'+
      (reason==='delivered'||s.td?'':threat+'<div class="pressure"><span><i class="crest shu"></i>'+tr('team')+'</span><span>'+tr('road')+' '+s.forces[1]+'　'+tr('bridge')+' '+s.forces[2]+'</span></div>')+
      rescue+forecast+button('next',tr(s.day<2?'resolve':'report')+'　→',rescue?'decline':'send')+'</div>';
   }
   else if(s.suggest)aside='<div class="dispatch">'+sheet(0)+'<h2>'+tr('who')+'</h2><p>'+tr(s.day===2?'late':'advice1')+'</p>'+threat+W.wordNote(['Scouts','정찰병','斥候','斥候','侦察兵'],['Provisions','군량','軍糧','兵糧'])+'<div class="sActions">'+button('ask',tr('close'))+(s.seen?button('plan',tr('plan'),'send'):'')+'</div></div>';
   else aside=panel()+threat+'<div class="values"><span>'+tr('free')+' '+left+'</span><span>'+tr('moves')+' '+possible+'</span></div>'+rows+'<p class="how">'+tr('help')+'</p><div class="sActions">'+button('undo',tr('undo'))+button('ask',tr('advice'))+'</div>'+button('send',left?tr('more'):tr('send')+'　→','send','',!!left);
   detail=title+'<div class="sGrid"><section>'+map+progress+'<p class="sIntro">'+tr('message')+'</p>'+W.wordNote(['Grain','군량','軍糧','兵糧'],['Water source','수원','水源','水源'])+'</section><section class="orders">'+aside+'</section></div>';
  }
  root.innerHTML=header+'<div class="commandPost">'+detail+'</div><div class="credits">'+sourceLink()+'</div>';
  if(final)root.querySelector('.credits').innerHTML='<details class="ordersNote"><summary>'+tr('novel')+'</summary><p>'+tr('book')+'</p><p>'+tr('why')+'</p>'+sourceLink()+'</details>';
  W.markNames(root,true);
  if(report||moving)animateMap(s,moving);
 }
 return (a,v)=>{
  const s=state,i=Number(v);
  if(a==='changban'&&bridgeRun){cancelAnimationFrame(frame);state=null;return bridgeRun();}
  if(a==='home'){cancelAnimationFrame(frame);state=null;return home();}
  if(a==='convoy'||(a==='reset'&&s?.td)){newConvoy(a==='reset'&&s?.td?.hard);hidden=false;render();root.scrollTop=0;return;}
  if(a==='classic'){newGame();hidden=false;render();root.scrollTop=0;return;}
  if(a==='labels')hidden=!hidden;
  if(a==='zoom')return inspect();
  if(a==='skip')return complete();
  if(a!=='open'&&s?.td&&(s.view==='orders'||s.view==='defending'))return defendOrder(a,i);
  if(s?.view==='report'){
    if(a==='replay')return dispatch(s.reason,true);
    if(s.reason!=='delivered'&&!s.used){
      if(a==='duel'){s.used=true;s.response='dueling';return rideOut();}
      if(a==='barrier'&&!s.td&&deficit(s)===1){s.used=true;s.response='fenced';return dispatch('delivered');}
    }
    if(s.response==='dueling'){
     if(a==='returnWin'){s.response='saved';return dispatch('delivered');}
     if(a==='returnLoss')s.response='spent';
     if(a==='cancelRescue'){s.used=false;s.response='';}
    }
  }
  if(a==='open'||a==='reset'||!s)newGame();
  else if(a==='next'&&s.view==='report'){
    if(s.day===2)s.view='end';else{s.day++;if(s.td)s.td.wood+=2;begin();}W.play('plan');
  }else if(s.view==='orders'){
    if(a==='ask')s.suggest=!s.suggest;
    if(a==='plan'&&s.seen){
     const [r,b]=s.threats[s.day],dest=[5-r-b,r,b],next=s.start.slice();
     for(let k=0;k<(s.day?2:5);k++){
      const from=next.findIndex((n,j)=>n>dest[j]),to=next.findIndex((n,j)=>n<dest[j]);
      if(from<0||to<0)break;
      next[from]--;next[to]++;
     }
     apply(next);s.suggest=false;
    }
    if(a==='undo')apply(s.start.slice());
    if(a==='take'||a==='give'){const arr=change(i,a==='take'?-1:1);if(arr)apply(arr);}
    if(a==='pin'){
     if(s.pick===i)s.pick=-1;
     else if(total(s.forces)<5)apply(change(i,1));
     else if(s.pick<0&&change(i,-1))s.pick=i;
     else if(s.pick>=0){const arr=change(s.pick,-1);if(arr){arr[i]++;apply(arr);}}
    }
    if(a==='send')return send();
  }
  const y=root.scrollTop;
  render();
  if(['open','reset','next','home','returnLoss'].includes(a))root.scrollTop=0;else root.scrollTop=y;
  if(a==='ask'||a==='plan')root.querySelector('.orders')?.scrollIntoView({block:'nearest'});
  if(['take','give','pin'].includes(a))root.querySelector('[data-act="s-'+a+'"][data-v="'+i+'"]')?.focus({preventScroll:true});
 };
};
})(window.WARFARE);
