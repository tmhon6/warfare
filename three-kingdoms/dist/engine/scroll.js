// Original short readings of chapters 1–11. The full editions live in bookText.
(function(W){
'use strict';
W.openingScroll=series=>{
 const t=(en,ko)=>W.ui==='ko'?ko:en;
 for(const s of series){
   if(s.chapter===1)s.more=t('A notice calls for volunteers. Liu Bei reads it and sighs. Zhang Fei hears him and asks what good a sigh can do. By the time they meet Guan Yu at an inn, a sigh has turned into a plan. In the garden they bow together. They cannot choose the day they were born, but they can choose to be brothers.','의용병을 모은다는 방 앞에서 유비가 한숨을 쉽니다. 장비가 한숨만 쉬면 무슨 소용이냐고 묻습니다. 주막에서 관우까지 만나자 한숨이 계획으로 바뀝니다. 세 사람은 복숭아밭에서 함께 절합니다. 태어난 날은 달라도 형제가 되기로 한 날은 같습니다.');
   if(s.chapter===5)s.more=t('The commanders want to know what rank Guan Yu holds. He tends the horses. Some laugh at the idea of sending him out against Hua Xiong. Cao Cao takes a better look at him and orders a cup of hot wine. Guan Yu asks him to keep it for his return. Listen to the drums. The wine is our clock.','장수들이 관우의 벼슬을 묻습니다. 말을 돌보는 사람이라고 하자 몇몇은 비웃습니다. 조조는 관우를 유심히 보더니 따뜻한 술을 내옵니다. 관우는 돌아와서 마시겠다고 합니다. 북소리에 귀를 기울여 보세요. 술잔이 시계가 됩니다.');
 }
 function tale(chapter,tile,title,people,points,start,caption,more,end){
   const [left,right]=people,board={atlas:true,points,left,right,caption};
   series.push({id:100+chapter,chapter,title,tile,more,lines:[start,end],cuts:[{line:start,ride:chapter===5},{board,line:caption},{line:end}]});
 }
 tale(2,0,t('The seal goes back','돌려준 인장'),['Liu Bei','Zhang Fei'],['Zhuo','Luoyang'],
 t('An inspector expects a gift. Liu Bei has no bribe to give. Outside the gate, Zhang Fei hears the elders crying.','감찰관이 선물을 바라지만 유비는 뇌물을 줄 수 없습니다. 문밖에서 장비가 어른들의 울음소리를 듣습니다.'),
 t('The brothers are serving north of Luoyang, near their home region of Zhuo. In the capital, a struggle over the throne is beginning.','세 형제는 낙양 북쪽, 고향 탁군 근처에서 일합니다. 수도에서는 황위를 둘러싼 싸움이 시작됩니다.'),
 t('The elders have come to speak up for their magistrate. The guards turn them away. Zhang Fei rushes in and drags the inspector outside. Liu Bei stops him. Then Guan Yu asks why anyone should have to put up with this to keep a little job.','고을 어른들은 유비를 변호하러 왔지만 문지기가 쫓아냅니다. 장비가 뛰어들어 감찰관을 끌어냅니다. 유비가 장비를 말리자 관우가 묻습니다. 작은 벼슬 하나 때문에 이런 일을 참아야 할까요?'),
 t('Liu Bei hangs his seal around the inspector’s neck. The brothers walk away from the job together.','유비가 감찰관의 목에 인장을 걸어 줍니다. 세 형제는 함께 벼슬을 버리고 떠납니다.'));
 tale(3,1,t('A horse at the tent','막사 앞의 명마'),['Lü Bu','Li Su · Dong Zhuo'],['Luoyang','Chang’an'],
 t('Dong Zhuo wants control of the court. One rider bars his way. To win Lü Bu over, Li Su brings a horse called Red Hare.','조정을 장악하려는 동탁 앞에 여포가 버티고 있습니다. 여포의 마음을 사려고 이숙이 적토마를 데려옵니다.'),
 t('The court is still at Luoyang. Look west toward Chang’an, the old capital. Soon the court will have to move there.','조정은 아직 낙양에 있습니다. 서쪽의 옛 수도 장안을 보세요. 머지않아 조정은 그곳으로 옮겨 갑니다.'),
 t('Li Su knows his old friend. He does not start with gold or a speech. He lets Lü Bu look at the horse. Its coat glows like a coal from nose to tail. Only after Lü Bu asks how he can repay him does Li Su say whose gift it is.','이숙은 옛 친구의 마음을 잘 압니다. 금이나 말솜씨 대신 말을 먼저 보여 줍니다. 코부터 꼬리까지 털이 숯불처럼 빛납니다. 여포가 어떻게 보답할지 묻고 나서야 이숙은 선물을 보낸 사람을 밝힙니다.'),
 t('Lü Bu betrays Ding Yuan, the lord who treated him like a son. He rides into Dong Zhuo’s camp and calls him father.','여포는 아들처럼 아껴 준 정원을 배신합니다. 동탁의 진영에 들어가 그를 아버지라 부릅니다.'));
 tale(4,2,t('The mirror','거울 속의 칼'),['Cao Cao','Dong Zhuo · Chen Gong'],['Luoyang','Chenliu'],
 t('Cao Cao draws a jeweled blade behind Dong Zhuo. Across the room a mirror catches the glint. Dong Zhuo turns.','조조가 동탁 뒤에서 보검을 뽑습니다. 방 건너편 거울에 빛이 번뜩입니다. 동탁이 돌아봅니다.'),
 t('Cao Cao needs to get out of Luoyang before the guards catch on. His family home lies east at Chenliu.','경비병이 눈치채기 전에 조조는 낙양을 빠져나가야 합니다. 가족이 있는 진류는 동쪽입니다.'),
 t('There are seven jewels in the blade that Wang Yun lent him. A moment ago that blade was meant to end Dong Zhuo’s rule. Now Cao Cao kneels and lifts it in both hands. A fine gift, he says. At the door stands Lü Bu, back from fetching a horse.','왕윤이 빌려준 칼에는 보석 일곱 개가 박혀 있습니다. 방금 전까지 동탁의 지배를 끝내려던 칼입니다. 조조는 무릎을 꿇고 두 손으로 칼을 바치며 선물이라고 합니다. 말을 가지러 갔던 여포가 문 앞에 와 있습니다.'),
 t('A gift! The excuse buys just enough time. Cao Cao rides away. A magistrate named Chen Gong catches him, then lets him go.','선물이라니! 조조는 그 말로 시간을 벌어 달아납니다. 현령 진궁이 그를 붙잡지만 결국 풀어 줍니다.'));
 tale(5,-1,t('Red Hare gives chase','적토마의 추격'),['Gongsun Zan','Lü Bu · Zhang Fei'],['Luoyang','Hulao Pass'],
 t('Gongsun Zan leans over his saddle. Behind him, four swift hoofbeats and a breath of silence. Red Hare carries Lü Bu ever closer.','공손찬이 몸을 숙입니다. 뒤에서 네 번의 빠른 발굽 소리와 짧은 정적이 번갈아 들립니다. 적토마를 탄 여포가 다가옵니다.'),
 t('Hulao Pass guards the eastern approach to Luoyang. The allies have to get past Lü Bu to reach the capital.','호로관은 낙양으로 들어가는 동쪽 길목입니다. 연합군이 수도에 닿으려면 여포를 넘어야 합니다.'),
 t('A shout rolls across the road. Zhang Fei is here! He draws Lü Bu away from the tired horse. Fifty bouts go by without a winner. Guan Yu rides in next. Still Lü Bu holds his ground. Finally Liu Bei draws his pair of swords and joins his brothers.','길 위로 우렁찬 외침이 울립니다. 장비입니다! 장비가 지친 말에서 여포를 떼어 놓습니다. 오십 합이 지나도 승부가 나지 않습니다. 관우까지 나서도 여포는 버팁니다. 마침내 유비도 쌍검을 뽑고 두 동생에게 달려갑니다.'),
 t('Zhang Fei cuts in. Gongsun Zan escapes. All three brothers circle Lü Bu, but he finds a gap and Red Hare carries him back to the pass.','장비가 앞을 막아 공손찬이 벗어납니다. 세 형제가 여포를 에워싸지만 여포는 틈을 찾아 적토마를 타고 관문으로 돌아갑니다.'));
 const capitals=['Luoyang','Chang’an'];
 tale(6,3,t('Light in the well','우물 속의 빛'),['Sun Jian','Yuan Shao'],capitals,
 t('Under the broken roofs of Luoyang, Sun Jian sees a strange glow. A soldier climbs down a palace well and brings up a little box.','무너진 낙양의 지붕 아래에서 손견이 이상한 빛을 봅니다. 병사가 궁궐 우물로 내려가 작은 상자를 건져 올립니다.'),
 t('Dong Zhuo has forced the emperor and the people west to Chang’an. The allies find Luoyang in ruins.','동탁은 황제와 백성을 서쪽 장안으로 강제로 옮겼습니다. 연합군이 찾은 낙양은 폐허가 되었습니다.'),
 t('Inside is a jade seal. A corner broke long ago and someone patched it with gold. That tiny repair helps the men recognize it. This is the seal emperors have used to mark their orders. Sun Jian’s advisers see it as a sign that he could rule one day.','안에는 옥새가 있습니다. 오래전에 깨진 모서리를 누군가 금으로 메웠습니다. 그 작은 흔적 덕분에 병사들은 황제가 명령을 내릴 때 찍던 옥새임을 알아봅니다. 참모들은 손견이 언젠가 천하를 다스릴 징조라고 여깁니다.'),
 t('Sun Jian hides the seal. Someone tells Yuan Shao. The two allies part in anger, each wondering whom he can trust.','손견이 옥새를 숨기지만 누군가 원소에게 알립니다. 두 동맹은 누구를 믿어야 할지 모른 채 화가 나서 헤어집니다.'));
 tale(7,4,t('Two pursuits','두 번의 추격'),['Zhao Yun · Gongsun Zan','Sun Jian · Sun Ce'],['Ye','Xiangyang'],
 t('A horse stumbles on a slope. Gongsun Zan is trapped again. A young spearman rides out of the grass to help. His name is Zhao Yun.','비탈에서 말이 넘어집니다. 공손찬이 또 궁지에 빠집니다. 풀숲에서 젊은 장수가 창을 들고 달려옵니다. 조운입니다.'),
 t('The book jumps between two fronts. Yuan Shao holds Ye in the north. Far to the southwest, Sun Jian attacks Xiangyang.','이야기는 두 전선을 오갑니다. 북쪽 업성은 원소가 차지했습니다. 멀리 남서쪽에서는 손견이 양양을 공격합니다.'),
 t('Zhao Yun holds off the pursuer long enough for help to arrive. Later Liu Bei meets this young rider and can hardly bear to part with him. In the south it is the pursuer who is in danger. Sun Jian follows a retreating enemy past the reach of his own men.','조운이 추격을 막는 사이 지원군이 도착합니다. 뒤에 유비는 이 젊은 장수를 만나 헤어지기 아쉬워합니다. 남쪽에서는 쫓는 쪽이 위험합니다. 손견은 물러나는 적을 따라가다 아군과 멀어집니다.'),
 t('The chase leads into an ambush. Sun Jian dies, and his young son Sun Ce must bring his father home.','추격 끝에는 매복이 기다리고 있었습니다. 손견이 숨지자 어린 아들 손책이 아버지를 고향으로 모셔 갑니다.'));
 tale(8,5,t('A chain of promises','이어진 약속'),['Diao Chan · Wang Yun','Dong Zhuo · Lü Bu'],capitals,
 t('Wang Yun hears a sigh in the moonlit garden. Diao Chan has noticed how worried he is. Together they plan to divide two powerful allies.','달빛 아래 정원에서 왕윤이 한숨 소리를 듣습니다. 초선이 왕윤의 근심을 눈치챘습니다. 둘은 강한 두 사람을 갈라놓을 꾀를 냅니다.'),
 t('The story returns west to Chang’an. Inside the capital, the garden of a pavilion will become as dangerous as a battlefield.','이야기는 서쪽 장안으로 돌아갑니다. 수도 안의 정자가 전쟁터만큼 위험한 곳이 됩니다.'),
 t('Wang Yun promises Lü Bu that he can marry Diao Chan, then sends her to live with Dong Zhuo. Diao Chan must make each believe the other has wronged him. At the pavilion she watches the path behind Lü Bu. Everything depends on who comes down it.','왕윤은 여포에게 초선과 혼인시켜 주겠다고 약속하고는 초선을 동탁에게 보냅니다. 초선은 두 사람이 서로에게 속았다고 믿게 해야 합니다. 정자에서 초선은 여포 뒤의 길을 살핍니다. 누가 나타나느냐에 모든 것이 달렸습니다.'),
 t('Dong Zhuo finds them together. He hurls a halberd at Lü Bu, who dodges it. Neither man will quite trust the other again.','동탁이 두 사람을 발견합니다. 여포에게 창을 던지지만 여포가 피합니다. 둘은 다시는 서로를 온전히 믿지 못합니다.'));
 tale(9,6,t('The gates of Chang’an','장안의 성문'),['Wang Yun · Lü Bu','Li Jue · Guo Si'],capitals,
 t('Dong Zhuo rides to the palace expecting a crown. At the gate he calls for his guard. This time Lü Bu stands with Wang Yun.','동탁은 황제가 될 꿈을 안고 궁으로 갑니다. 문 앞에서 호위를 부르지만 이번에는 여포가 왕윤의 편에 섭니다.'),
 t('The emperor is still in Chang’an, west of Luoyang. Dong Zhuo’s former soldiers turn toward the city.','황제는 여전히 낙양 서쪽의 장안에 있습니다. 동탁을 따르던 병사들이 장안으로 향합니다.'),
 t('After Dong Zhuo falls, his frightened officers ask for a pardon. Wang Yun refuses. Li Jue and Guo Si think they have nothing left to lose. As they march, scattered troops join them. At the walls, men on the inside open a gate.','동탁이 쓰러지자 겁에 질린 부하들이 용서를 구합니다. 왕윤이 거절하자 이각과 곽사는 잃을 것이 없다고 생각합니다. 흩어진 병사들이 합류합니다. 성에 다다르자 안에 있던 이들이 문을 엽니다.'),
 t('Lü Bu escapes. Wang Yun stays beside the emperor and loses his life. The capital has changed hands again.','여포는 탈출합니다. 왕윤은 황제 곁에 남아 목숨을 잃습니다. 수도의 주인이 또 바뀝니다.'));
 tale(10,7,t('An escort goes wrong','어긋난 호위'),['Tao Qian','Cao Cao · Cao Song'],['Chenliu','Xuzhou'],
 t('Tao Qian offers guards to see Cao Cao’s father safely on his way. But the officer leading them has his eye on the family’s carts.','도겸은 조조의 아버지에게 호위병을 붙여 줍니다. 그런데 호위를 맡은 장수는 가족의 수레에 실린 재물에 눈독을 들입니다.'),
 t('East of Chenliu lies Xuzhou, the region Tao Qian governs. Soon its roads fill with people looking for safety.','진류 동쪽에는 도겸이 다스리는 서주가 있습니다. 곧 피란길에 오른 백성들이 길을 메웁니다.'),
 t('Rain beats down. The travelers take shelter at a temple while the guards wait outside. During the night the escort turns on the family. Cao Song dies. When the news reaches Cao Cao, he blames the governor who chose the guards.','비가 쏟아집니다. 일행은 절에 들어가고 호위병들은 밖에 남습니다. 밤중에 호위병들이 일행을 덮쳐 조숭이 숨집니다. 소식을 들은 조조는 호위병을 고른 도겸을 원망합니다.'),
 t('Cao Cao sends an army for revenge. Families who had nothing to do with the attack are in danger. Tao Qian sends out pleas for help.','조조는 복수를 위해 군대를 보냅니다. 사건과 관계없는 가족들까지 위험에 빠집니다. 도겸은 곳곳에 도움을 청합니다.'));
 tale(11,8,t('The archer’s trick','궁수의 꾀'),['Taishi Ci · Kong Rong','Liu Bei · Tao Qian'],['Beihai','Xuzhou'],
 t('Kong Rong wants to help Tao Qian, but his own city is surrounded. Taishi Ci rides out with a bow and a target. Then he does it again.','공융은 도겸을 돕고 싶지만 자신의 성도 포위되었습니다. 태사자가 활과 과녁을 들고 성 밖으로 나갑니다. 다음 날도 똑같이 합니다.'),
 t('Beihai lies northeast of Xuzhou. If the archer can get a message to Liu Bei, help may reach both places.','북해는 서주의 북동쪽입니다. 궁수가 유비에게 소식을 전하면 두 곳 모두 도움을 받을 수 있습니다.'),
 t('On the first morning the soldiers outside the walls rush for their weapons. All they see is archery practice. The next day fewer of them bother to watch. On the third morning Taishi Ci rides straight through their lines with a letter.','첫날 아침 성 밖 병사들이 무기를 들고 달려옵니다. 보이는 것은 활쏘기 연습뿐입니다. 다음 날은 지켜보는 병사가 줄어듭니다. 사흘째 아침 태사자는 편지를 품고 적진을 곧장 빠져나갑니다.'),
 t('Liu Bei helps Beihai, then Xuzhou. Tao Qian offers him the whole province. Liu Bei declines and stations his men at Xiaopei instead.','유비는 북해를 돕고 이어 서주로 갑니다. 도겸이 서주를 넘기려 하지만 유비는 사양하고 소패에 군사를 둡니다.'));
 series.sort((a,b)=>a.chapter-b.chapter);
};
// Approximate reference points. Use the same north-up Natural Earth projection
// as the campaign locator. Labels show relative positions, never inferred paths.
const towns={Zhuo:[116,39.5],Luoyang:[112.45,34.62],'Chang’an':[108.94,34.27],Chenliu:[114.53,34.66],'Hulao Pass':[113.18,34.84],Ye:[114.4,36.3],Xiangyang:[112.14,32],Xuzhou:[117.2,34.26],Beihai:[119.4,36.7]};
let coast;
W.scrollMap=(map,{points},progress=1)=>{
 const w=map.clientWidth,h=map.clientHeight;if(!w||!h)return;
 const r=Math.min(2,devicePixelRatio||1,1600/w);
 map.width=Math.round(w*r);map.height=Math.round(h*r);
 const c=map.getContext('2d'),size=Math.min(23,Math.max(14,w/24));
 c.scale(r,r);c.fillStyle='#1a3a40';c.fillRect(0,0,w,h);
 const [[a,b],[d,e]]=points.map(k=>towns[k]),mx=(a+d)/2,my=(b+e)/2;
 const scale=Math.min(w/Math.max(1.9,Math.abs(a-d)*2.1),h/Math.max(1.45,Math.abs(b-e)*2.85));
 c.save();c.translate(w/2,h/2);c.scale(scale/16,scale/16);c.translate((95-mx)*16,(my-50)*20);
 coast??=W.hanCoast();const wash=c.createRadialGradient((mx-95)*16,(50-my)*20,0,(mx-95)*16,(50-my)*20,Math.hypot(w,h)*9/scale);
 wash.addColorStop(0,'#f6e6bd');wash.addColorStop(.7,'#dec99e');wash.addColorStop(1,'#ad865d');
 c.fillStyle=wash;c.fill(coast);c.strokeStyle='#fff1cf';c.lineWidth=20/scale;c.stroke(coast);c.clip(coast);
 c.strokeStyle='#41372526';c.lineWidth=12/scale;
 for(let i=0;i<820;i+=20){c.beginPath();c.moveTo(i,0);c.lineTo(i,700);c.moveTo(0,i);c.lineTo(816,i);c.stroke();}
 c.restore();
 const dx=(d-a)*scale/2,dy=(b-e)*scale*.625;
 c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px Georgia,serif';
 c.fillStyle='#211c1b';c.fillText('N',23,18);c.fill(new Path2D('M23 28L30 53L23 46L16 53Z'));
 // The small coastline gives a common frame of reference across zoom levels.
 const side=Math.min(112,w*.21,h*.29),ix=w-side-8,iy=8;
 c.save();c.fillStyle='#1d4045';c.fillRect(ix,iy,side,side);
 c.beginPath();c.rect(ix,iy,side,side);c.clip();
 c.translate(ix,iy);c.scale(side/400,side/400);c.translate(-125,-90);
 c.fillStyle='#e0cba0';c.fill(coast);
 c.beginPath();c.arc((mx-95)*16,(50-my)*20,19,0,Math.PI*2);c.fillStyle='#a03020';c.fill();
 c.lineWidth=6;c.strokeStyle='#fff3d3';c.stroke();c.restore();
 c.strokeStyle='#433524';c.lineWidth=1.5;c.strokeRect(ix,iy,side,side);
 points.forEach((p,i)=>{
   const x=w/2+(i?dx:-dx),y=h/2+(i?dy:-dy),text=W.nameText(p),width=Math.min(w*.54,c.measureText(text).width+20);
   const below=(dy===0?i:i?dy:-dy)>0;
   let boxY=y+(below?1:-1)*(size+16);
   if(x+width/2>ix-3&&boxY-size<iy+side+4)boxY=y+size+16;
   const bx=Math.max(width/2+6,Math.min(w-width/2-6,x));
   c.fillStyle='#231f1b';c.fillRect(bx-width/2,boxY-size*.8,width,size*1.6);
   c.fillStyle='#fff4da';c.fillText(text,bx,boxY+1,width-12);
   c.save();c.translate(x,y);c.scale(size/16,size/16);
   // Light up each location in turn without inventing a route.
   const pulse=progress*2-i;
   if(pulse>0&&pulse<1){
     c.save();c.globalAlpha=Math.sin(pulse*Math.PI);c.beginPath();c.arc(0,0,15+15*pulse,0,Math.PI*2);
     c.strokeStyle='#932f18';c.lineWidth=3;c.stroke();c.restore();
   }
   c.fillStyle='#792618';c.strokeStyle='#fff5d6';c.lineWidth=2.5;c.lineJoin='round';
   const gate=new Path2D('M-14 8V0H-8V-5L-15 -9Q-5 -7 0 -14Q5 -7 15 -9L8 -5V0H14V8H3V4Q0 -1 -3 4V8Z');
   c.stroke(gate);c.fill(gate);c.fillStyle='#fbe3ac';c.fillRect(-6,-5,12,1.5);c.restore();
 });
 c.textAlign='right';c.font='12px sans-serif';c.fillStyle='#27231f';c.fillRect(w-108,h-20,108,20);c.fillStyle='#f3e4bf';c.fillText('Natural Earth',w-8,h-10);
};
})(window.WARFARE);
