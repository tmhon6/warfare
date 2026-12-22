/* Illustrated choices from the 120-chapter novel. The second option in the data is
   always the imagined path. Mix their display order, keeping the text stable
   across languages. The shelf has its own local progress, separate from saves. */
(function(W){
 'use strict';
 const stories=[
 [1,'桃園結義',
 ['The peach garden','Loyalty','You are Liu Bei. You have just met Guan Yu and Zhang Fei. You come from three different families. What promise will you make under the peach blossoms?',
 'Swear to live as brothers and help people in trouble.','Promise to serve together until this one campaign ends.',
 'A short pledge gives each man a way home. Will they still stand by one another when the campaign ends?',
 'The three swear to be brothers and protect people in danger. They take on a duty to strangers as well as to one another.',
 'Who else benefits when friends keep a promise?'],
 ['도원결의','의리','당신은 유비입니다. 성이 다른 관우와 장비를 처음 만났습니다. 복숭아꽃 아래에서 어떤 약속을 할까요?',
 '의형제가 되어 어려운 사람들을 돕는다.','이번 싸움이 끝날 때까지만 힘을 합친다.',
 '짧은 약속이라면 각자 집으로 돌아갈 수 있습니다. 싸움이 끝난 뒤에도 서로를 지켜 줄까요?',
 '세 사람은 의형제가 되어 위기에 처한 백성을 돕기로 맹세합니다. 서로를 넘어 이웃까지 생각한 약속입니다.',
 '친구끼리 약속을 지키면 또 누가 도움을 받을까요?']],
 [30,'烏巢',
 ['The grain at Wuchao','Supplies','You are Yuan Shao. A fire lights up the night over Wuchao, where you keep your grain. Cao Cao has left his camp. Two advisers disagree. Where do you send your main force?',
 'Strike Cao Cao’s camp while he is away.','Send the main force to save the grain.',
 'You might save the food, but Cao Cao would have time to return. How long could your army stay here if the food was lost?',
 'Yuan Shao sends the main force against the camp and fewer men to Wuchao. The camp holds. His grain burns and his army loses heart.',
 'What supplies should you protect before a long journey?'],
 ['오소의 군량','보급','당신은 원소입니다. 군량을 보관한 오소에 불길이 솟습니다. 조조는 진영을 비웠습니다. 두 참모의 의견이 다릅니다. 주력 부대를 어디로 보낼까요?',
 '조조가 없는 틈에 적진을 공격한다.','주력 부대를 보내 군량을 지킨다.',
 '군량을 구할 수 있지만 조조도 돌아올 시간을 벌게 됩니다. 군량을 잃으면 며칠이나 버틸 수 있을까요?',
 '원소는 주력 부대로 조조의 진영을 치고 오소에는 적은 병력만 보냅니다. 적진은 무너지지 않고 군량은 불타서 병사들의 사기가 떨어집니다.',
 '먼 길을 떠날 때 가장 먼저 챙길 것은 무엇일까요?']],
 [38,'三顧草廬',
 ['Three visits to the cottage','Respect','You are Liu Bei. Twice you came looking for Zhuge Liang. Today he is finally at home, fast asleep. Your companions are tired. What do you ask the boy at the door?',
 'Let him sleep. I will wait.','Please wake him. We have a long way home.',
 'You might save an hour. What impression would a hurried introduction leave on a person you hope to learn from?',
 'Liu Bei waits quietly. When Zhuge Liang wakes, they talk about the future of the realm. Three visits to the cottage came to mean seeking someone’s help with real sincerity.',
 'How could you show that you value someone’s time?'],
 ['삼고초려','존중','당신은 유비입니다. 제갈량을 만나러 두 번이나 허탕을 쳤습니다. 세 번째로 찾아온 오늘은 마침 집에 있지만 깊이 잠들었습니다. 동자에게 무슨 말을 할까요?',
 '그냥 주무시게 하거라. 내가 기다리마.','깨워 주렴. 돌아갈 길이 멀단다.',
 '시간은 아낄지 모릅니다. 하지만 가르침을 청할 사람에게 어떤 첫인상을 남길까요?',
 '유비는 조용히 기다립니다. 잠에서 깬 제갈량과 천하의 앞날을 의논하지요. 삼고초려는 인재를 얻으려고 여러 번 정성을 다한다는 뜻으로 쓰입니다.',
 '누군가의 시간을 소중히 여긴다는 걸 어떻게 보여 줄까요?']],
 [46,'草船借箭',
 ['Borrowing arrows in the fog','Resourcefulness','You are Zhuge Liang. You promised 100,000 arrows in three days. You have boats, straw, drums and a thick river fog. How will you get the arrows?',
 'Line the boats with straw and beat the drums near the other bank.','Stay ashore and put every available worker to work making arrows.',
 'More hands could help. But would you have enough wood, feathers and time?',
 'Cao Cao’s archers hear the drums in the fog and fire. The arrows catch in the straw. Zhuge Liang turns the boats to fill the other side, then sails home.',
 'Which part of the plan depends on knowing what another person will do?'],
 ['초선차전','기지','당신은 제갈량입니다. 사흘 안에 화살 십만 개를 마련하기로 했습니다. 배와 짚, 북이 있고 강에는 안개가 자욱합니다. 어떻게 할까요?',
 '배에 짚단을 두르고 건너편에서 북을 친다.','일할 수 있는 사람을 모두 모아 화살을 만든다.',
 '손이 많으면 빨라지겠지요. 나무와 깃털, 시간도 충분할까요?',
 '안개 속에서 북소리가 들리자 조조의 궁병들이 활을 쏩니다. 화살이 짚단에 꽂히자 제갈량은 배를 돌려 반대쪽에도 화살을 받은 뒤 돌아옵니다.',
 '상대의 행동을 예상해야만 성공할 수 있는 부분은 어디일까요?']],
 [50,'華容道',
 ['A debt on Huarong Road','Gratitude','You are Guan Yu. Your orders are to stop Cao Cao, but he was once kind to you. Now his tired soldiers wait behind him on a narrow road. What do you do?',
 'Open a path and let the travelers pass.','Keep the road closed as you promised your commander.',
 'You keep your military promise. What would you say to the person who once helped you?',
 'Guan Yu remembers past kindness and sees the exhausted soldiers. He turns his horse aside. He will have to answer to his commander.',
 'When two promises pull you in different directions, how do you decide?'],
 ['화용도','은혜','당신은 관우입니다. 조조를 막으라는 명령을 받았습니다. 하지만 조조는 예전에 당신에게 은혜를 베풀었습니다. 좁은 길에 지친 병사들이 서 있습니다. 어떻게 할까요?',
 '길을 열어 일행을 보내 준다.','약속한 대로 길을 막아선다.',
 '군사와의 약속을 지켰습니다. 예전에 도움을 준 사람에게는 무슨 말을 건넬까요?',
 '관우는 지난 은혜를 떠올리고 지친 병사들을 봅니다. 결국 말머리를 돌려 길을 내줍니다. 돌아가면 그 까닭을 설명해야 합니다.',
 '소중한 약속 두 가지가 서로 어긋날 때 어떻게 결정할까요?']],
 [93,'天水',
 ['Hidden Tiger','Recognizing talent','You are Zhao Yun. At Tianshui, a young officer named Jiang Wei sees through your plan and matches you in a duel. What will you tell Zhuge Liang when you get back?',
 'Describe the young officer’s skill, even though he stopped you.','Report the route home and leave out the rival’s skill.',
 'Your report helps the army travel safely. But the strategist might miss a chance to meet a gifted rival.',
 'Zhao Yun praises Jiang Wei. Zhuge Liang becomes interested in the young officer and later welcomes him into his own ranks.',
 'What did your toughest opponent teach you?'],
 ['숨은 호랑이','인재를 보는 눈','당신은 조운입니다. 천수에서 젊은 장수 강유가 아군의 계책을 꿰뚫고 당신과 대등하게 싸웠습니다. 제갈량에게 무엇을 보고할까요?',
 '나를 막은 상대라도 뛰어난 솜씨를 칭찬한다.','귀환 경로만 보고하고 상대의 실력은 말하지 않는다.',
 '안전한 길은 알려 주었지만 군사가 뛰어난 인재를 만날 기회를 놓칠 수도 있습니다.',
 '조운은 강유의 재주를 칭찬합니다. 제갈량은 젊은 장수에게 관심을 갖게 되고 훗날 그를 맞이합니다.',
 '가장 힘겨웠던 상대에게 무엇을 배웠나요?']],
 [95,'街亭',
 ['The hill at Jieting','Listening','You are Ma Su. A hill offers a clear view. Wang Ping points out that the water lies below and the road is what you came to guard. Where will you camp?',
 'Take the hill for a better view.','Guard the crossroads near the water.',
 'You could keep the route to water open, but you would give up the view. How could scouts help?',
 'Ma Su takes the hill. The other army surrounds it and cuts off the path to water. Wang Ping had spotted a weakness the view could not solve.',
 'What did the quieter voice notice?'],
 ['가정의 언덕','경청','당신은 마속입니다. 산 위에서는 멀리까지 잘 보입니다. 왕평은 물이 산 아래에 있고 지켜야 할 곳은 길이라고 합니다. 어디에 진을 칠까요?',
 '시야가 넓은 산 위로 올라간다.','물과 가까운 길목을 지킨다.',
 '물을 길어 올 길을 지킬 수 있지만 시야가 좁아집니다. 정찰병에게 어떤 도움을 청할까요?',
 '마속은 산 위에 진을 칩니다. 적군은 산을 포위하고 물을 길으러 가는 길을 끊습니다. 왕평은 높은 곳에서도 해결할 수 없는 약점을 본 것입니다.',
 '귀 기울여 듣지 않았던 사람은 무엇을 발견했나요?']],
 [95,'空城計',
 ['The empty city','Reading a rival','You are Zhuge Liang. Few soldiers remain in the city. Sima Yi is approaching. He knows you always plan carefully. What should he see when he arrives?',
 'Open gates, people sweeping and you calmly playing music.','Closed gates and every soldier visible on the wall.',
 'The walls might slow him down, but he could count your soldiers. What would he suspect if everything looked peaceful?',
 'Zhuge Liang plays the qin above the open gates. Sima Yi thinks such a careful opponent must have set a trap. He turns back.',
 'Would this trick work against a stranger?'],
 ['공성계','상대의 마음 읽기','당신은 제갈량입니다. 성 안에는 병사가 얼마 없습니다. 평소 당신이 신중하다는 것을 아는 사마의가 다가옵니다. 어떤 광경을 보여 줄까요?',
 '성문을 열고 길을 쓸게 한 뒤 태연히 금을 탄다.','성문을 닫고 병사들을 모두 성벽 위에 세운다.',
 '성벽으로 시간을 벌 수 있지만 적에게 병사의 수가 드러납니다. 오히려 평온해 보이면 무엇을 의심할까요?',
 '제갈량은 성문을 활짝 열고 성루에서 금을 탑니다. 사마의는 신중한 제갈량이 복병을 숨겼을 것이라 생각하고 돌아갑니다.',
 '처음 만난 상대에게도 이 계책이 통할까요?']],
 [16,'典韋守寨門',
 ['The gate at Wan','Courage','You are Dian Wei. Drums wake you in the night. Your two halberds are gone. Flames light the camp entrance. Cao Cao needs time to get to the horses behind the tents. Where will you go?',
 'Take a guard’s sword and hold the front gate.','Go with Cao Cao to guard the way to the horses.',
 'You could guide him through the smoke. With the gate open, the pursuers might reach the horses first.',
 'Dian Wei holds the gate even as arrows rain down. Cao Cao rides out the back. Dian Wei dies defending the gate. Later, Cao Cao weeps for him in front of his officers.',
 'How would you tell this story if you were one of the people who got away?'],
 ['완성의 수문장','용기','당신은 전위입니다. 한밤중에 북소리에 깨어 보니 쌍극이 사라졌습니다. 진영 입구에 불길이 솟습니다. 조조가 막사 뒤에서 말에 오를 시간이 필요합니다. 어디로 갈까요?',
 '보병의 칼을 받아 앞문을 지킨다.','조조와 함께 가서 말이 있는 곳까지 호위한다.',
 '연기 속에서 길을 안내할 수 있습니다. 하지만 앞문이 뚫리면 추격대가 말이 있는 곳에 먼저 닿을지도 모릅니다.',
 '화살이 비처럼 쏟아져도 전위는 진영의 문을 지킵니다. 조조는 뒤로 빠져나가고 전위는 문을 지키다 목숨을 잃습니다. 훗날 조조는 장수들 앞에서 전위를 그리며 눈물을 흘립니다.',
 '그날 무사히 빠져나온 사람이라면 전위의 이야기를 어떻게 전할까요?']],
 [16,'轅門射戟',
 ['One arrow for peace','Mediation','You are Lü Bu. Two commanders have come to your tent. Each fears looking weak if he calls off the fight. A halberd stands far away at the camp gate. How could you give both men a way out?',
 'Ask both to withdraw if you hit the tiny side blade with one arrow.','Ask the commander with the larger army to withdraw first.',
 'The stronger side could afford to step back. But would its commander risk losing face in front of his soldiers?',
 'Both men accept the wager. Lü Bu hits the small blade. He even writes a letter so one commander can explain the truce to his lord.',
 'Why might the letter matter as much as the shot?'],
 ['원문에서 극을 쏘다','중재','당신은 여포입니다. 두 장수가 막사에 왔습니다. 먼저 물러나면 약해 보일까 봐 둘 다 망설입니다. 저 멀리 진영 문에 극이 하나 서 있습니다. 어떻게 두 사람의 체면을 살려 줄까요?',
 '화살 한 발로 극의 곁날을 맞히면 둘 다 물러나자고 한다.','병력이 더 많은 장수에게 먼저 물러나 달라고 한다.',
 '강한 쪽은 한발 물러설 여유가 있습니다. 하지만 부하들 앞에서 체면을 잃어도 좋다고 할까요?',
 '두 장수가 내기에 동의하자 여포는 작은 곁날을 맞힙니다. 한 장수가 주군에게 휴전한 까닭을 설명할 수 있도록 편지까지 써 줍니다.',
 '화살 한 발 못지않게 편지가 중요했던 까닭은 무엇일까요?']],
 [5,'溫酒斬華雄',
 ['While the cup is warm','Judging talent','You are Cao Cao. The generals in the tent have run out of ideas. Guan Yu volunteers to face Hua Xiong. A lord protests that a man of such low rank will embarrass the army. Whom will you back?',
 'Give Guan Yu a chance to ride out.','Wait for a higher-ranking volunteer.',
 'A famous name might reassure the men in the tent. The soldiers outside would still be waiting.',
 'Cao Cao offers a cup of warm wine. Guan Yu asks him to set it aside. He goes out, wins the duel and returns while the wine is still warm.',
 'Why does the storyteller show us a cup instead of a clock?'],
 ['술이 식기 전에','인재를 알아보는 눈','당신은 조조입니다. 장수들이 대책을 찾지 못하자 관우가 화웅과 겨루겠다고 나섭니다. 한 제후가 직급이 낮은 사람을 내보내면 망신이라고 합니다. 누구 편을 들까요?',
 '관우에게 나설 기회를 준다.','지위가 더 높은 장수가 나설 때까지 기다린다.',
 '이름난 장수라면 막사 안 사람들은 안심하겠지요. 하지만 밖의 병사들은 계속 기다려야 합니다.',
 '조조가 따뜻한 술 한 잔을 건넵니다. 관우는 잠시 두라고 하고 말을 달려 나갑니다. 일기토에서 이기고 돌아왔을 때도 술은 아직 따뜻했습니다.',
 '이야기꾼은 왜 시간 대신 술잔을 보여 주었을까요?']],
 [21,'煮酒論英雄',
 ['Thunder and chopsticks','Composure','You are Liu Bei. Over green plums, Cao Cao says the only heroes in the world are you and him. Have you given away your plans? Your chopsticks slip. Thunder rolls. What will you say?',
 'Say the thunder startled you.','Ask what made him think you were a hero.',
 'His answer could tell you how much he knows. Your interest might also make him more curious.',
 'Liu Bei bends down for his chopsticks and blames the thunder. Cao Cao laughs. For now, he stops wondering about his guest’s ambitions.',
 'What did the host see? What did he only guess?'],
 ['청매실과 천둥','침착함','당신은 유비입니다. 청매실을 앞에 두고 조조가 천하의 영웅은 당신과 자신뿐이라고 합니다. 속마음을 들켰을까요? 젓가락을 떨어뜨린 순간 천둥이 칩니다. 뭐라고 할까요?',
 '천둥에 놀랐다고 말한다.','어째서 나를 영웅이라 생각하는지 묻는다.',
 '상대가 어디까지 아는지 알아낼 수 있습니다. 하지만 호기심을 드러내면 오히려 의심을 살지도 모릅니다.',
 '유비는 몸을 숙여 젓가락을 주우며 천둥에 놀랐다고 말합니다. 조조는 웃어넘기고 유비의 큰 뜻을 의심하지 않습니다.',
 '조조가 직접 본 것과 짐작한 것은 각각 무엇일까요?']],
 [25,'土山約三事',
 ['Three conditions','Keeping faith','You are Guan Yu. You are surrounded on a hill. Liu Bei is missing and his family needs protection. Zhang Liao asks you to join Cao Cao. What needs to be settled first?',
 'Set out three conditions before you agree.','Accept for now and explain your duties later.',
 'You could return to the family sooner. Your new commander might have a different idea of what you promised.',
 'Guan Yu will serve the Han emperor, keep Liu Bei’s family safe and leave when he learns where Liu Bei is. Cao Cao agrees to all three.',
 'Which condition would be hardest for Cao Cao to accept?'],
 ['흙산에서 한 세 가지 약속','신의','당신은 관우입니다. 산에서 포위됐고 유비의 행방은 알 수 없습니다. 유비의 가족도 지켜야 합니다. 장료가 조조에게 오라고 권합니다. 먼저 무엇을 정할까요?',
 '받아들이기 전에 세 가지 조건을 내건다.','우선 받아들이고 내 사정은 나중에 설명한다.',
 '가족에게 더 빨리 돌아갈 수 있습니다. 하지만 새 지휘관은 약속의 뜻을 다르게 받아들일 수도 있습니다.',
 '관우는 한나라 황제를 섬기고 유비의 가족을 보살피며 유비의 소식을 들으면 떠나겠다고 합니다. 조조는 세 가지를 모두 받아들입니다.',
 '조조가 받아들이기 가장 어려웠던 조건은 무엇이었을까요?']],
 [26,'掛印封金',
 ['The seal in the hall','Integrity','You are Guan Yu. At last, a letter tells you where Liu Bei is. Cao Cao has given you a title and gold, but your attempts to say goodbye have failed. What will you leave behind?',
 'Leave a letter, hang up the seal of office and lock away the gold.','Take the gifts for the journey and send thanks from the road.',
 'The gold could buy provisions. Anyone finding the empty storeroom might wonder what the gifts meant to you.',
 'Guan Yu writes his farewell, seals up the gold and silver and hangs his official seal in the hall. He escorts the family north.',
 'What could someone learn just by walking into the empty hall?'],
 ['인장을 걸고 금을 봉하다','청렴','당신은 관우입니다. 드디어 유비가 있는 곳을 알리는 편지가 왔습니다. 작위와 금을 준 조조에게 작별 인사를 하려 했지만 만나지 못했습니다. 떠날 때 무엇을 남길까요?',
 '편지를 쓰고 인장을 걸어 둔 뒤 금을 창고에 봉해 둔다.','노자로 선물을 챙기고 길에서 감사 편지를 보낸다.',
 '금으로 양식을 살 수 있습니다. 빈 창고를 본 사람은 선물이 당신에게 어떤 의미였다고 생각할까요?',
 '관우는 작별 편지를 쓰고 금은을 창고에 봉한 뒤 관직의 인장을 대청에 걸어 둡니다. 그리고 가족을 모시고 북쪽으로 떠납니다.',
 '텅 빈 대청에 들어선 사람은 무엇을 알 수 있었을까요?']],
 [34,'馬躍檀溪',
 ['The leap at Tan Creek','Superstition','You are Liu Bei. A friend warns that a white mark on your horse Dilu means bad luck for the rider. The horse has carried you well. Will you keep him?',
 'Keep Dilu. A marking cannot decide your fate.','Trade horses before the next journey.',
 'A new horse might calm your fears. You would have to learn how it responds when frightened.',
 'Liu Bei keeps Dilu. Later, with riders at his heels, he is trapped at a rushing stream. The supposedly unlucky horse makes an extraordinary leap and carries him to safety.',
 'What is the difference between a warning based on experience and a superstition?'],
 ['단계를 뛰어넘은 적로','미신','당신은 유비입니다. 한 사람이 말 적로의 흰 무늬가 주인에게 불운을 부른다고 경고합니다. 지금까지는 잘 타고 다녔습니다. 계속 적로를 탈까요?',
 '무늬가 운명을 정할 수는 없다. 계속 탄다.','다음 길을 떠나기 전에 다른 말로 바꾼다.',
 '말을 바꾸면 마음이 놓일 수 있습니다. 하지만 새 말이 놀랐을 때 어떻게 행동할지 다시 알아 가야 합니다.',
 '유비는 적로를 계속 탑니다. 훗날 추격대를 피해 달아나다 거센 물살의 단계에 가로막힙니다. 불운을 부른다던 적로가 크게 뛰어올라 유비를 구합니다.',
 '경험에서 나온 경고와 미신은 어떻게 구별할까요?']],
 [41,'單騎救主',
 ['A child at Changban','Responsibility','You are Zhao Yun. In the confusion of a retreat, you have lost sight of Liu Bei’s little son. The road ahead is clear. Behind you, families are still searching for one another. Which way do you ride?',
 'Turn back and ask the families where they last saw the child.','Ride ahead for help and return with more riders.',
 'A larger search party could cover more ground. By the time you return, the families might have scattered.',
 'Zhao Yun goes back. He finds the baby, loosens his armor and tucks the child safely against his chest. Now he must get them both to the bridge.',
 'What might someone watching from far away misunderstand about his turn back?'],
 ['장판에서 아이를 구하다','책임감','당신은 조운입니다. 피란길에 유비의 어린 아들이 보이지 않습니다. 앞길은 열렸지만 뒤에서는 아직도 가족을 찾는 사람들이 있습니다. 어느 쪽으로 갈까요?',
 '돌아가서 아이를 마지막으로 본 곳을 묻는다.','앞서 가서 지원군을 데려온다.',
 '여럿이 찾으면 더 넓은 곳을 살필 수 있습니다. 하지만 돌아올 때쯤에는 사람들이 흩어져 버릴지도 모릅니다.',
 '조운은 길을 되돌아갑니다. 아이를 찾자 갑옷 끈을 풀고 품에 꼭 안습니다. 이제 둘이 함께 다리까지 가야 합니다.',
 '멀리서 본 사람은 조운이 돌아가는 모습을 어떻게 오해할 수 있을까요?']],
 [42,'長坂橋',
 ['Dust behind the bridge','Bluffing','You are Zhang Fei. Zhao Yun has just crossed the bridge with the baby. Your few riders are stirring up dust in the woods behind you. The pursuing army stops. What will you do?',
 'Stand alone on the bridge and call out a challenge.','Call the riders out of the trees to form a visible line.',
 'A line of riders could help you guard the bridge. The pursuers could also count exactly how few you have.',
 'The dust comes from branches tied to the horses’ tails. Zhang Fei faces the pursuers alone and shouts. Fearing an ambush, they turn back.',
 'What did the riders do that made one man look like an army?'],
 ['장판교의 외침','허장성세','당신은 장비입니다. 조운이 아이를 안고 다리를 건넜습니다. 뒤쪽 숲에서 몇 안 되는 기병들이 먼지를 일으키고 있습니다. 추격대가 멈췄습니다. 어떻게 할까요?',
 '혼자 다리를 지키며 큰 소리로 도전한다.','기병들을 숲에서 불러내 한 줄로 세운다.',
 '기병들이 함께 다리를 지켜 줄 수 있습니다. 하지만 추격대도 기병이 몇 명 안 된다는 걸 알게 됩니다.',
 '먼지는 말꼬리에 묶은 나뭇가지가 일으킨 것입니다. 장비는 홀로 추격대 앞에서 호통을 칩니다. 복병이 있다고 의심한 적은 달아납니다.',
 '한 사람이 대군처럼 보이도록 기병들은 무엇을 했나요?']],
 [44,'孫權斫案',
 ['A corner of the table','Leadership','You are Sun Quan. Some advisers urge surrender. Zhou Yu explains why your sailors have an advantage on the river. The officers are watching you. When does the discussion end?',
 'Make the decision now and give Zhou Yu command.','Give the advisers one more day to check the numbers.',
 'New reports might change your mind. Meanwhile the fleet would lose a day of preparation.',
 'Sun Quan cuts a corner off the table with his sword. He puts Zhou Yu in command and warns everyone to stop speaking of surrender.',
 'How could you make a clear decision while still letting people bring you bad news?'],
 ['탁자 모서리를 벤 손권','결단','당신은 손권입니다. 항복하자는 신하들이 있습니다. 주유는 강에서 아군이 유리한 까닭을 설명합니다. 모두 당신을 바라봅니다. 언제 토론을 끝낼까요?',
 '지금 결정을 내리고 주유에게 지휘를 맡긴다.','하루 더 시간을 주고 병력 수를 확인하게 한다.',
 '새 보고가 들어오면 생각이 바뀔 수 있습니다. 그동안 수군은 준비할 하루를 잃습니다.',
 '손권은 칼로 탁자 모서리를 벱니다. 주유에게 지휘를 맡기고 다시는 항복을 말하지 말라고 경고합니다.',
 '분명하게 결정하면서도 나쁜 소식을 전할 수 있게 하려면 어떻게 할까요?']],
 [49,'火燒赤壁',
 ['The ships at Red Cliffs','Timing','You are Huang Gai. Your boats are sailing toward Cao Cao’s fleet. His ships are chained together. A strong wind is finally blowing your way. What signal will you give?',
 'Wait until the boats are close, then signal together.','Signal early while you are still far away.',
 'Your crews would have more time to get clear. The other fleet would also have more time to see what was coming.',
 'Huang Gai gives the signal close to the fleet. The wind drives the fire ships forward. The chains that steadied Cao Cao’s ships now keep them from moving apart.',
 'When could a solution to one problem become a problem of its own?'],
 ['적벽의 불길','때를 읽는 눈','당신은 황개입니다. 조조의 함대를 향해 배를 몰고 갑니다. 적선들은 쇠사슬로 묶여 있고 마침내 순풍이 붑니다. 언제 신호를 보낼까요?',
 '배들이 가까이 가면 한꺼번에 신호를 보낸다.','아직 거리가 멀 때 일찍 신호를 보낸다.',
 '아군이 피할 시간을 더 벌 수 있습니다. 상대도 무슨 일이 일어날지 더 일찍 알아차릴 수 있습니다.',
 '황개가 적선 가까이에서 신호를 보냅니다. 바람을 탄 불배가 나아갑니다. 조조의 배가 흔들리지 않게 해 주던 쇠사슬 때문에 배들이 흩어질 수 없습니다.',
 '한 가지 문제를 해결한 방법이 언제 다른 문제를 낳을 수 있을까요?']],
 [66,'單刀赴會',
 ['A blade at the banquet','Calculated risk','You are Guan Yu. Lu Su invites you across the river to discuss who should hold Jing Province. Your advisers fear a trap. How large a party will you take?',
 'Go in a small boat with just a few attendants.','Ask to meet halfway with equal escorts.',
 'A neutral meeting place could settle nerves. Lu Su might take the change as a sign that you distrust him.',
 'Guan Yu brings a handful of attendants and his blade. He keeps Lu Su beside him as he walks back to the boat. The waiting soldiers cannot act without endangering their own commander.',
 'What does the title leave out about the people who helped Guan Yu?'],
 ['칼 한 자루로 연회에 가다','위험을 헤아리기','당신은 관우입니다. 노숙이 형주 문제를 의논하자며 강 건너로 초대했습니다. 참모들은 함정을 걱정합니다. 몇 명이나 데리고 갈까요?',
 '작은 배에 수행원 몇 명만 태우고 간다.','양쪽이 같은 수의 호위병을 데리고 중간에서 만나자고 한다.',
 '중간에서 만나면 마음이 놓일 수 있습니다. 노숙은 자신을 믿지 못해서 장소를 바꾼다고 생각할 수도 있습니다.',
 '관우는 칼 한 자루를 들고 수행원 몇 명과 갑니다. 배로 돌아갈 때 노숙을 곁에 바짝 붙여 걷습니다. 대기하던 병사들은 자기 지휘관이 다칠까 봐 움직이지 못합니다.',
 '제목만 들으면 관우를 도운 누구를 잊기 쉬울까요?']],
 [72,'雞肋',
 ['Chicken ribs','Inference','You are Yang Xiu. The army is stuck. Tonight Cao Cao gives a strange password, “chicken ribs.” There is little meat on a rib, yet throwing it away feels wasteful. What do you tell your men?',
 'Start packing. You think a retreat is coming.','Keep the password and wait for a clear order.',
 'You avoid spreading a guess as an order. If the army leaves at dawn, you may have to pack in a hurry.',
 'Yang Xiu guesses that Cao Cao wants to leave. He tells his men to pack. The news spreads before any order is given. Cao Cao punishes him severely. The army does leave later.',
 'How can you share a good guess without making it sound like an order?'],
 ['계륵','추론','당신은 양수입니다. 군대가 오도 가도 못합니다. 오늘 밤 조조가 정한 암호는 닭의 갈비뼈라는 뜻의 계륵입니다. 먹을 살은 적고 버리기는 아깝지요. 부하들에게 뭐라고 할까요?',
 '철수할 듯하니 짐을 싸라고 한다.','암호만 전하고 분명한 명령을 기다린다.',
 '짐작이 명령으로 퍼지는 일을 피할 수 있습니다. 새벽에 떠나게 되면 서둘러 짐을 싸야 할지도 모릅니다.',
 '양수는 조조가 철수하고 싶어 한다고 짐작해 짐을 싸라고 합니다. 명령이 나오기도 전에 말이 퍼집니다. 조조는 양수를 엄하게 벌합니다. 훗날 군대는 결국 철수합니다.',
 '좋은 추측을 명령처럼 들리지 않게 전하려면 어떻게 해야 할까요?']],
 [75,'白衣渡江',
 ['White robes on the river','Observation','You are a lookout. Boatmen dressed in white say they are merchants sheltering from the wind. They ask to tie up at your bank. You see no military flags. What do you do?',
 'Let the boats tie up at the bank.','Offer shelter a little farther off while you check the cargo.',
 'A check might reveal hidden passengers. How could you do it without treating every traveler as an enemy?',
 'The lookout lets them dock. The rowers are Lü Meng’s men in disguise. Soldiers hidden aboard take the watch posts before the signal fires can be lit.',
 'Which clue did you trust, and what could you have checked?'],
 ['흰옷을 입고 강을 건너다','관찰','당신은 망을 보는 병사입니다. 흰옷 입은 뱃사공들이 바람을 피하러 온 상인이라며 배를 대게 해 달라고 합니다. 군기는 보이지 않습니다. 어떻게 할까요?',
 '강가에 배를 대도록 허락한다.','조금 떨어진 곳에서 쉬게 하고 짐을 확인한다.',
 '숨은 사람을 발견할 수도 있습니다. 모든 나그네를 적으로 대하지 않으면서 어떻게 확인할 수 있을까요?',
 '망을 보던 병사들은 배를 대게 합니다. 뱃사공은 변장한 여몽의 부하들입니다. 배 안에 숨은 병사들이 봉화를 올리기도 전에 초소를 차지합니다.',
 '무엇을 보고 믿었나요? 직접 확인할 수 있는 것은 무엇이었나요?']],
 [90,'七擒七縱',
 ['The seventh offer','Winning trust','You are Meng Huo. Zhuge Liang has captured you seven times. Six times you went home to try again. Now a messenger offers you another chance to leave. What do you say?',
 'Ask to meet Zhuge Liang and make peace.','Go home to consult your people before giving an answer.',
 'The people who have lived through the fighting could help decide what peace should look like. Would the offer still stand when you returned?',
 'Meng Huo asks for peace. Zhuge Liang lets him govern his own people. When an adviser asks why, the strategist explains how hard it would be to supply and maintain a distant garrison.',
 'How did the needs of the people and the problem of supplies point toward the same decision?'],
 ['칠종칠금','마음을 얻는 법','당신은 맹획입니다. 제갈량에게 일곱 번 잡혔습니다. 여섯 번은 집으로 돌아가 다시 도전했습니다. 이번에도 사자가 와서 돌아가도 좋다고 합니다. 무슨 말을 할까요?',
 '제갈량을 만나 화친을 청한다.','고향에 돌아가 사람들과 의논한 뒤 답한다.',
 '싸움을 겪은 사람들이 평화의 조건을 함께 정할 수 있습니다. 돌아왔을 때도 제안이 유효할까요?',
 '맹획이 화친을 청하자 제갈량은 그가 고향을 계속 다스리게 합니다. 그 까닭을 묻는 참모에게 먼 곳에 군대를 두면 군량을 대기 어렵다고 설명합니다.',
 '백성의 바람과 군량 문제가 어떻게 같은 결론으로 이어졌을까요?']],
 [102,'木牛流馬',
 ['The wooden oxen','Supply lines','You are Zhuge Liang. Your wooden carriers move grain through the mountains. Sima Yi’s scouts have seized a few. An officer expects you to be angry. What is your plan?',
 'Let the rival copy the carriers. You know how to stop them.','Change the design so no one can copy the new carriers.',
 'A new design might help later. The people waiting for grain still need to eat today.',
 'Sima Yi copies the wooden oxen and flowing horses. In the novel, turning a wooden tongue stops each one. Wang Ping’s men use the secret to bring back a whole shipment of grain.',
 'What would you need to teach someone besides how to build the machine?'],
 ['목우유마','보급로','당신은 제갈량입니다. 산길로 군량을 실어 나르는 나무 운반 기구 몇 대를 사마의의 군대에 빼앗겼습니다. 장수는 당신이 화를 낼 줄 압니다. 어떤 계획이 있나요?',
 '멈추는 비결을 아니까 상대가 그대로 만들게 둔다.','새 기구는 따라 만들지 못하도록 설계를 바꾼다.',
 '새 설계는 나중에 도움이 될지 모릅니다. 하지만 군량을 기다리는 사람들은 오늘도 먹어야 합니다.',
 '사마의는 목우와 유마를 본떠 만듭니다. 소설에서는 나무로 된 혀를 돌리면 기구가 멈춥니다. 왕평의 병사들은 이 비결로 군량을 통째로 가져옵니다.',
 '기구를 만드는 법 말고도 어떤 것을 가르쳐 주어야 할까요?']]
 ];
 // The reader shows a tale at the head of its chapter: everything it needs, in the current language.
 // Row: title, theme, the decision, the novel's choice, the imagined choice, what the imagined choice leads to,
 // what happens in the novel, a question to think about.
 W.talesFor=chapter=>stories.map((s,i)=>({i,chapter:s[0],flip:[0,3,5,7,8,11,12,14,16,19,21,22].includes(i),
   row:(W.taleLanguages&&W.taleLanguages[W.ui]&&W.taleLanguages[W.ui][i])||s[W.ui==='ko'?3:2]})).filter(x=>x.chapter===chapter);
 // One expression, place or idea from each scene, keyed by its stable story ID.
 // These are vocabulary notes, not literal translations of the English titles.
 const terms=[
  ['Peach Garden Oath','도원결의','桃園結義'],
  ['Army provisions','군량','軍糧'],
  ['Three visits to the cottage','삼고초려','三顧草廬'],
  ['Borrowing arrows with straw boats','초선차전','草船借箭'],
  ['A debt of gratitude','은혜','恩惠'],
  ['A person of talent','인재','人材'],
  ['Water source','수원','水源'],
  ['Empty Fort Strategy','공성계','空城計'],
  ['Courage','용기','勇氣'],
  ['Halberd','극','戟'],
  ['Warrior','무사','武士'],
  ['Hero','영웅','英雄'],
  ['Promise','약속','約束'],
  ['Official seal','관인','官印'],
  ['Superstition','미신','迷信'],
  ['Rescue','구출','救出'],
  ['A false show of strength','허장성세','虛張聲勢'],
  ['Decisive action','결단','決斷'],
  ['Fire attack','화공','火攻'],
  ['Banquet','연회','宴會'],
  ['Chicken ribs','계륵','雞肋'],
  ['Disguise','변장','變裝'],
  ['Seven releases and seven captures','칠종칠금','七縱七擒'],
  ['Wooden oxen and flowing horses','목우유마','木牛流馬']
 ];
 // Keep the first eight storage IDs, but take readers through the novel in
 // chapter order. The archery contest precedes the night attack in chapter 16.
 const order=stories.map((_,i)=>i).sort((a,b)=>stories[a][0]-stories[b][0]||(a===9?-1:b===9?1:a-b));
 W.taleCount=stories.length;
 W.novelOrder=()=>order.map(id=>{
   const row=stories[id],words=W.taleLanguages[W.ui]?.[id]||row[W.ui==='ko'?3:2];
   return {id,chapter:row[0],title:words[0],outcome:words[6]};
 });
 W.tales=function(root,sound,home,play){
  const storage='tiger:tales:read:v1';
  const read=new Set();
  try{for(const n of JSON.parse(localStorage.getItem(storage)||'[]'))if(Number.isInteger(n)&&stories[n])read.add(n);}catch{}
  const lang=W.local;
  const tag=(n)=>lang('Chapter '+n,'제'+n+'회','第'+n+'回','第'+n+'回');
  function museum(){
   const alt=lang('Zhang Fei holds the crest of the bridge on a black horse. His spear points down toward the pursuers.',
    '장비가 검은 말을 타고 다리 위에서 추격대를 향해 창을 겨눕니다.',
    '張飛騎著黑馬守在橋上，長矛指向追兵。','黒馬に乗った張飛が橋の上で追手に矛を向けている。');
   const label=lang('View the full print','판화 크게 보기','放大版畫','版画を拡大');
   const title=lang('Changban Bridge','장판교','長坂橋',W.mixed?'長坂橋':'三国志長坂橋の圖');
   const by=lang('Utagawa Kuniyoshi','우타가와 구니요시','歌川國芳','歌川国芳');
   const medium=lang('Japanese woodblock triptych','일본 목판화 세 폭','日本三聯木版畫','日本の錦絵三枚続');
   const note=lang('This artist imagined the scene centuries later. What makes the lone rider seem so powerful?',
    '수백 년 뒤에 화가가 상상해 그린 모습입니다. 혼자인 장수가 왜 이렇게 강해 보일까요?',
    '這是幾百年後畫家想像的場面。孤身一騎為何顯得如此有威力？',
    '数百年後に絵師が想像して描いた場面です。たった一騎がなぜこんなに強く見えるのでしょう。');
   const rider=lang('Zhang Fei','장비','張飛','張飛');
   const close=W.nav.back();
   return '<figure class="museum"><button type="button" class="viewPrint" aria-label="'+label+'"><span class="bridgePrint" role="img" aria-label="'+alt+'"></span></button>'+
    '<figcaption><div>'+medium+' · 1852　<a href="https://www.metmuseum.org/art/collection/search/893320" rel="noopener noreferrer" target="_blank">'+lang('Museum record','작품 정보','館藏資料','作品情報')+' ↗</a></div>'+
    '<div>'+by+' · <cite>'+title+'</cite></div><div class="credit" lang="en">The Metropolitan Museum of Art, New York · Gift of Harold de Raasloff, 1918 · JP1115.4a–c · Public Domain</div></figcaption>'+
    '<dialog aria-label="'+rider+' · '+title+'"><div class="printHead"><span data-gloss>'+rider+' · '+title+'</span><button class="closePrint">'+close+'</button></div><div class="scrollPrint"><span class="bridgePrint" role="img" aria-label="'+alt+'"></span></div><p>'+note+'</p></dialog></figure>';
  }
  const plate=i=>'<div aria-hidden="true" class="stampArt sheet'+Math.floor(i/8)+'" style="--tx:'+i%2*100+'%;--ty:'+Math.floor(i%8/2)*100/3+'%"></div>';
  // A motif follows the featured character's story thread, not formal
  // historical allegiance on the date of an early chapter.
  const thread=['shu',null,'shu','shu','shu','shu','shu','shu','wei',null,'shu','shu',
    'shu','shu','shu','shu','shu','wu','wu','shu','wei','wu',null,'shu'];
  const crest=id=>id?'<i aria-hidden="true" class="crest '+id+'"></i>':'';
  const legend=()=>'<div class="threadKey">'+['shu','wei','wu'].map((id,i)=>'<span>'+crest(id)+lang(['Shu','Wei','Wu'][i],['촉','위','오'][i],['蜀','魏','吳'][i],['蜀','魏','呉'][i])+'</span>').join('')+'</div>';
  const word=i=>W.taleLanguages[W.ui]?.[i]||stories[i][W.ui==='ko'?3:2];
  const vocab=i=>[...terms[i],W.taleVocabulary[i]];
  const link=(a,label,v='')=>'<button class="taleBtn" data-act="t-'+a+'" data-v="'+v+'">'+label+'</button>';
  const han=i=>W.mixed?'<span class="term" lang="'+W.scriptLang+'">'+W.termText(vocab(i))+'</span>':W.taleLanguages[W.ui]?'':
    '<span class="hanja" lang="zh-Hant"> ('+stories[i][1]+')</span>';
  let index=-1,choice=null,query='',top=0;
  const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f ]/g,'').toLocaleLowerCase();
  const lookup=stories.map((row,i)=>clean([row.flat().join(' '),...vocab(i),...Object.values(W.termForms(vocab(i))),...Object.values(W.taleLanguages).map(l=>l[i].join(' ')),W.simplify(terms[i][2]),W.nameSearchText(row[2].join(' '))].join(' ')));
  function search(){
   const key=clean(query);
   let count=0;
   for(const card of root.querySelectorAll('.binding')){
     card.hidden=!!key&&!lookup[card.dataset.v].includes(key);
     if(!card.hidden)count++;
   }
   root.querySelector('.noTales').hidden=!!count;
  }
  function render(){
   const i=index,list=i<0;
   document.documentElement.lang=W.ui;
   root.hidden=false;root.className='libraryPage';
   const heading=lang('Tales &amp; Lessons','삼국지 이야기와 교훈','故事與啟示','逸話と教訓');
   const initial=new URL(location.href);
   const fromTales=initial.hash==='#tales';
   const bar=action=>'<div class="bookbar"><div class="reading">'+W.readingPicker()+sound()+'</div>'+link(action,W.nav.back())+'</div>';
   let html=bar(list?fromTales?'exit':'home':'list');
   if(list){
    html+='<header class="shelfTitle"><div><div class="eyebrow">'+lang('Romance of the Three Kingdoms','삼국지연의','三國演義','三国志演義')+'</div><h1>'+heading+'</h1></div>'+
      '<span>'+lang(read.size+' of '+stories.length+' explored',read.size+' / '+stories.length+' 읽음','已讀 '+read.size+' / '+stories.length,read.size+' / '+stories.length+' 既読')+'</span></header>'+
      '<p>'+lang('Pick a story and make a choice. Then see what happened in the novel.','이야기를 골라 직접 결정하고 소설에서는 어떤 일이 일어났는지 알아보세요.','選一則故事，親自做決定，再看看小說裡的結果。','物語を選んで決断し、原作と比べてみよう。')+'</p>'+
      legend()+'<div class="findTales"><input type="search" maxlength="60" aria-label="'+lang('Search tales','이야기 검색','搜尋故事','物語を検索','搜索故事')+'" placeholder="'+lang('Search by name, chapter or theme','이름, 회차, 주제로 찾기','搜尋姓名、回目或主題','名前・回・テーマで検索','按姓名、章节或主题搜索')+'">'+
       link('wan',lang('Dian Wei at the gate','전위가 지킨 문','典韋守門','典韋が守った門'))+'</div>'+
      '<div class="noTales" hidden>'+lang('No matches. Try a name or a chapter number.','결과가 없습니다. 이름이나 회차로 찾아보세요.','查無結果，請試試姓名或回目。','見つかりません。名前か回で探してください。')+'</div><div class="shelf">'+
      order.map(j=>'<button class="binding" data-act="t-open" data-v="'+j+'">'+plate(j)+
        '<div><small>'+crest(thread[j])+tag(stories[j][0])+' · '+word(j)[1]+'</small><strong>'+word(j)[0]+han(j)+'</strong></div>'+
        (read.has(j)?'<em aria-label="'+lang('Read','읽음','已讀','既読')+'">✓</em>':'')+'</button>').join('')+'</div>';
   }else{
    const [name,topic,scene,real,alt,whatIf,novel,ask]=word(i),done=choice!==null;
    const opts=[link('choose',real,0),link('choose',alt,1)];
    const next=order[order.indexOf(i)+1];
    if([0,3,5,7,8,11,12,14,16,19,21,22].includes(i))opts.reverse();
    html+='<article class="readingPage"><div>'+(i===16?museum():plate(i))+'<span class="eyebrow">'+crest(thread[i])+tag(stories[i][0])+' · '+topic+'</span><h1>'+name+(W.mixed?'':han(i))+'</h1>'+W.wordNote(vocab(i))+'</div>'+
      '<section>'+(done?'<div class="eyebrow">'+lang('Your choice','나의 선택','你的選擇','あなたの選択')+'</div><p>'+(choice?alt:real)+'</p>'+
       (choice?'<div class="eyebrow">'+lang('A different possibility','다른 가능성','另一種可能','別の可能性')+'</div><p>'+whatIf+'</p>':'')+
       '<div class="eyebrow">'+lang('In the novel','소설 속 이야기','小說裡','原作では')+'</div><p>'+novel+'</p><blockquote>'+ask+'</blockquote>'+
       '<div class="leafNav">'+link('retry',lang('Choose again','다시 선택','重新選擇','選び直す'))+
       (next!==undefined?link('open',lang('Next tale ›','다음 이야기 ›','下一則 ›','次の話 ›'),next):'')+'</div>':
       '<div class="eyebrow">'+lang('Your decision','나의 결정','請做決定','あなたの決断')+'</div><p>'+scene+'</p>'+opts.join(''))+
       (i===6?'<button class="taleBtn" data-act="s-open">'+W.t('strategyTitle')+'</button>':'')+(i===5?link('play',lang('Play the Tianshui battle','천수 전투 시작','天水之戰','天水の戦いへ')):'')+'</section></article>';
   }
   root.innerHTML=html;W.markNames(root,true);
   document.title=W.nameText(list?root.querySelector('h1').textContent:word(i)[0]);
   const d=root.querySelector('dialog');
   if(d){
    root.querySelector('.viewPrint').onclick=()=>{
      d.showModal();const view=d.querySelector('.scrollPrint');
      view.scrollLeft=(view.scrollWidth-view.clientWidth)/2;
    };
    d.querySelector('button').onclick=()=>d.close();
    d.onclick=e=>{if(e.target===d)d.close();};
   }
   if(list){
    const input=root.querySelector('input');
    input.value=query;
    input.oninput=()=>{query=input.value;search();};
    search();
   }
   root.scrollTop=list?top:0;root.focus({preventScroll:true});
  }
  return (a,v)=>{
   if(a==='exit')return W.nav.leave();
   if(a==='home'){query='';top=0;return home();}
   if(a==='wan'){a='open';v='8';}
   if(index<0&&root.classList.contains('libraryPage'))top=root.scrollTop;
   if(a==='play')return play();
   if(a==='list'){index=-1;choice=null;}
   if(a==='open'&&stories[+v]){index=+v;choice=null;}
   if(a==='retry')choice=null;
   if(a==='choose'){
     choice=+v;read.add(index);W.play('plan');
     try{localStorage.setItem(storage,JSON.stringify([...read]));}catch{}
   }
   render();
  };
 };
})(window.WARFARE);
