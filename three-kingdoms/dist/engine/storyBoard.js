// A short tabletop reconstruction between the two painted panels of each tale.
// These are local diagrams, not geographic tracks. No campaign Game is created.
(function(W){
'use strict';
if(!W.novelOrder)return;
const {sin,cos,PI,min,max,abs,hypot}=Math;
const clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
const text=(a,b)=>W.ui==='ko'?b:a;
const route=(side,pts,kind='men',start=.07,end=.9)=>({side,pts,kind,start,end});
const allies=(...args)=>route(0,...args),foes=(...args)=>route(1,...args);
const east=[17,68,35,65,51,50,74,43],west=[79,44,57,46,43,62,22,67];
const fleet=[16,61,33,56,50,50,78,44],up=[82,43,62,48,45,51,18,61];
const field=(x,y,a,b,left,right,moves,features={},koLeft,koRight)=>({
 x,y,caption:text(a,b),left:text(left,koLeft||left),right:text(right,koRight||right),moves,...features
});
function crossing(key){
 const chase=foes([14,51,27,51,37,51,31,51,14,43],'men',.05,.92);
 const guard=allies([49,51,49,51],'hero');
 const escape=allies([14,64,38,53,58,51,85,73],'people');
 const roadHome=[16,63,35,53,56,51,81,70];
 const routes={
  search:[escape,allies([64,51,41,50,25,41,16,63,35,53,56,51,81,70],'hero')],
  escort:[escape,allies(roadHome,'hero')],
  initial:[escape,allies([36,53,36,53],'hero')],
  lost:[escape,allies([36,53,52,51,65,55,83,70],'hero')],
  hold:[chase,guard,allies([67,45,77,35,88,42,75,52,67,45,77,35,88,42],'dust')],
  bluff:[chase,guard],
  reveal:[allies([81,38,68,42,57,51],'men'),foes([9,51,24,51,39,51],'men'),guard],
  stalled:[foes([9,51,27,51,37,51],'men'),allies([16,63,28,56,23,64],'hero')],
  inspect:[foes([15,45,25,49,39,51],'hero')],
  wait:[foes([31,51,23,50,15,44],'men')],
  break:[allies([54,51,67,52,86,71],'hero',.03,.52),foes([15,45,28,49,39,51],'hero',.55,.96)],
  rebuild:[foes([16,46,39,51,59,51,82,69],'men',.36,.95)],
  leave:[chase,allies([54,51,67,52,86,71],'hero',.35,.92)]
 };
 return {x:480,y:535,key,bridge:true,left:['initial','search','lost','escort'].includes(key)?text('Refugees','피란민'):text('Pursuit','추격군'),
 right:text('Woods','숲'),moves:routes[key]};
}
W.marches=function(id){
 const single=(...a)=>[field(...a)];
 switch(id){
 case 0:return single(642,125,'Five hundred volunteers follow the brothers into the hills. Their first task is to stop a much larger force.','의용병 500명이 삼 형제를 따라 산으로 향합니다. 훨씬 큰 적을 막아야 합니다.','Volunteers','Hills',[allies(east),foes([90,35,83,39,77,42])],{camp:0,hill:1},'의용병','산길');
 case 10:return single(510,310,'Guan Yu rides out alone. Can he make it back before the wine cools?','관우가 홀로 달려 나갑니다. 술이 식기 전에 돌아올까요?','Camp','Pass',[allies([...east,51,50,35,65,17,68],'hero'),foes([84,37,78,42],'hero')],{camp:0,hill:1},'진영','관문');
 case 9:return single(709,338,'Lü Bu stands between the armies. A single shot sends both forces home.','두 군대 사이에 선 여포가 화살 한 발로 양쪽을 물러나게 합니다.','Liu Bei','Rival camp',[allies([41,47,27,53,11,61]),foes([61,48,76,51,90,60])],{gate:1},null,'적진');
 case 8:return single(490,410,'Dian Wei holds the entrance. Behind him, Cao Cao slips out through the rear of the camp.','전위가 입구를 지키는 동안 조조는 진영 뒤로 빠져나갑니다.','Gate','Escape',[foes([9,59,21,56,31,53]),allies([36,53,36,53],'hero'),allies([52,54,68,62,87,45],'hero')],{gate:1},'입구','퇴로');
 case 11:return single(660,362,'Liu Bei gets orders to intercept a rival. At last he can march away from Cao Cao’s watchful eye.','유비는 적을 막으라는 명을 받아 조조의 감시에서 벗어나 동쪽으로 떠납니다.','Xuchang','East road',[allies(east)],{city:['xuchang',0]},null,'동쪽 길');
 case 12:return single(753,350,'Guan Yu follows the retreating force. Another column closes the road behind him.','관우가 물러나는 적을 쫓자 다른 부대가 귀로를 막습니다.','Xiapi','Hill',[foes([43,55,66,53,89,34],'men',0,.54),allies([24,63,42,59,65,51],'hero',.04,.67),foes([32,23,38,40,45,60],'men',.43,.88)],{city:['xiapi',0],hill:1},null,'언덕');
 case 13:return single(590,361,'Guan Yu leaves the gifts behind. He escorts the family north to look for Liu Bei.','관우는 선물을 남겨 두고 형수들을 모시고 북쪽으로 유비를 찾아갑니다.','Xuchang','North road',[allies([19,67,44,65,60,46,79,32],'wagon')],{city:['xuchang',0]},null,'북쪽 길');
 case 1:return single(565,310,'Cao Cao takes 5,000 men to the grain depot. Yuan Shao strikes at the camp they left behind.','조조가 5천 명을 이끌고 군량 창고로 향합니다. 원소는 그들이 떠난 진영을 공격합니다.','Camp','Wuchao',[allies(east,'men',.02,.76),foes([35,22,30,43,19,65],'men',.37,.96)],{camp:0,grain:1},'진영');
 case 14:return single(480,490,'Pursuers close in behind Liu Bei. The only way out is a leap across the stream.','유비의 뒤를 적군이 바짝 쫓습니다. 시내를 뛰어넘어야 합니다.','Tan Creek','Xiangyang',[allies([78,46,55,50,32,55,15,64],'hero'),foes([90,63,75,58,57,50])],{river:true,city:['xiangyang',1]});
 case 2:return single(472,484,'Twice the riders return without meeting Zhuge Liang. On their third visit, Liu Bei decides to wait.','두 번이나 제갈량을 만나지 못하고 돌아간 유비가 세 번째 방문에서는 기다리기로 합니다.','Road','Cottage',[allies([16,67,44,49,74,43,44,49,16,67,44,49,74,43,44,49,16,67,44,49,74,43],'hero')],{hut:1},'산길','초가');
 case 15:return [{...crossing('search'),caption:text('Zhao Yun turns back through the crowd. Once he finds the child, he heads for the bridge.','조운이 피란민을 거슬러 달립니다. 아이를 찾은 뒤 다리로 향합니다.')}];
 case 16:return [
  {...crossing('hold'),caption:text('Zhang Fei sends a handful of riders into the woods. Branches tied to the horses kick up clouds of dust.','장비가 기병을 숲으로 보냅니다. 말꼬리에 묶은 나뭇가지가 먼지를 일으킵니다.')},
  {...crossing('bluff'),caption:text('Across the water, Cao Cao’s men see one rider and a cloud of dust. How many more are hidden?','물 건너 조조군에게 보이는 건 기병 한 명과 흙먼지뿐입니다. 숨어 있는 군사는 몇 명일까요?')},
  {...crossing('break'),caption:text('The pursuers pull back. Zhang Fei has the bridge torn down. When Zhang Liao returns, he sees the gap.','추격군이 물러나자 장비가 다리를 끊습니다. 다시 온 장료가 끊어진 다리를 봅니다.')},
  {...crossing('rebuild'),caption:text('Why destroy a bridge if an ambush is waiting? Cao Cao orders three floating bridges and resumes the chase.','매복했다면 왜 다리를 끊었을까요? 조조는 부교 세 개를 놓게 하고 다시 추격합니다.')}];
 case 17:return single(671,586,'Zhou Yu sails back from training. The court is waiting for his judgment on the coming battle.','수군 훈련을 하던 주유가 돌아옵니다. 조정은 싸울지 말지 그의 판단을 기다립니다.','Training fleet','Chaisang',[allies(fleet,'boat')],{water:true,city:['chaisang',1]},'훈련선');
 case 3:return single(547,576,'Straw boats approach in the fog. Archers loose their arrows. The boats turn and carry the arrows back.','안개 속 짚단을 실은 배에 화살이 쏟아집니다. 배가 돌아서 화살을 싣고 돌아갑니다.','Allies','Archers',[allies([14,61,42,51,64,47,42,51,14,61],'boat'),foes([83,42,83,42],'boat')],{water:true,fog:true},'연합군','궁수');
 case 18:return single(545,578,'Huang Gai’s twenty ships run with the wind. The chained fleet ahead cannot scatter.','황개의 배 스무 척이 바람을 타고 달립니다. 쇠사슬로 묶인 적선들은 흩어질 수 없습니다.','Fire ships','Red Cliffs',[allies(fleet,'fire'),foes([84,43,84,43],'boat')],{water:true},'화공선');
 case 4:return single(495,565,'Guan Yu moves aside. Cao Cao and his exhausted riders slip past him on the narrow road.','관우가 길을 비킵니다. 조조와 지친 기병들이 좁은 길로 빠져나갑니다.','Huarong Road','Retreat',[foes(west),allies([45,60,42,39],'hero',.19,.55)],{hill:0},null,'퇴각');
 case 19:return single(507,567,'Guan Yu walks to the shore with Lu Su beside him. The waiting soldiers cannot risk a shot.','관우가 노숙과 나란히 강가로 향합니다. 매복한 군사들은 함부로 쏠 수 없습니다.','Banquet','Boat',[allies([13,61,32,56,47,51],'hero',.02,.49),allies([46,51,62,47,84,43],'boat',.48,.96)],{shore:true,camp:0},'연회','배');
 case 20:return single(331,378,'Soldiers pack up in secret. Before long, Cao Cao gives the order to leave Hanzhong.','군사들이 몰래 짐을 쌉니다. 곧 조조가 한중에서 철수하라고 명령합니다.','Hanzhong','Pass',[foes(east)],{city:['hanzhong',0],hill:1},null,'관문');
 case 21:return single(479,575,'Lü Meng’s soldiers dress as merchants. They seize the watch posts before a signal can travel upriver.','여몽의 군사들이 상인으로 변장합니다. 봉화가 오르기 전에 강가 초소를 차지합니다.','Jing Province','Boats',[foes(up,'boat')],{water:true,camp:0},null,'상선');
 case 22:return single(215,669,'Meng Huo stays to govern the south. Zhuge Liang turns his army homeward.','맹획이 남쪽에 남아 다스리고 제갈량은 군사를 이끌고 돌아갑니다.','Meng Huo','Homeward',[allies([27,62,46,58,52,41,74,29]),foes([18,69,18,69],'hero')],{hill:1},null,'귀환');
 case 5:return single(230,300,'Zhao Yun reaches the silent gate with 5,000 men. Jiang Wei’s force appears behind them.','조운이 5천 명을 이끌고 조용한 성문 앞에 섭니다. 뒤에서 강유의 군사가 나타납니다.','Hills','Tianshui',[allies(east,'men',0,.61),foes([15,35,31,37,41,57],'men',.46,.96)],{hill:0,city:['tianshui',1]},'산길');
 case 6:return single(273,318,'Ma Su climbs above the road. The enemy seals the path down to the water.','마속이 길 위의 산으로 올라갑니다. 적은 물로 내려가는 길을 막습니다.','Jieting','Water',[allies([47,65,39,49,23,34],'men',.05,.56),foes([14,78,48,72,55,51,39,46],'men',.36,.93)],{hill:0,shore:true},null,'수원');
 case 7:return single(285,358,'The gates are open. Sima Yi stops his army just outside, then gives the signal to withdraw.','성문이 열려 있습니다. 사마의가 성 앞에서 멈춘 뒤 철수를 명령합니다.','City gates','Road',[foes([...west,43,62,57,46,79,44])],{gate:0},'성문','길');
 case 23:return single(306,350,'Wang Ping’s men turn the captured grain carriers around and take the supplies back through the pass.','왕평의 군사들이 빼앗은 수레를 돌려 관문을 지나 군량을 가져갑니다.','Camp','Grain',[allies(west,'wagon'),foes([79,44,82,29],'men',.01,.37)],{camp:0,grain:1},'진영','군량');
 case 24:return single(756,520,'A fleet sails downriver toward Jianye, the capital of Wu. The final campaign is almost over.','함대가 강을 따라 오의 수도 건업으로 향합니다. 마지막 원정이 끝나 갑니다.','Fleet','Jianye',[foes(fleet,'boat')],{water:true,city:['jianye',1]},'함대');
 }
};
const ink='#231e1b',colors=['#87f5f4','#ffcd64','#fff5cf'];
const seed=i=>(sin(i*932.18+18)*147.5%1+1)%1;
function line(c,color,width,...pts){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(pts[0],pts[1]);
 for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke();
}
const shape=(c,color,...pts)=>{line(c,ink,1.1,...pts,pts[0],pts[1]);c.fillStyle=color;c.fill()};
function disk(c,x,y,r,color,ry=r){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,ry,0,0,2*PI);c.fill();
}
const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
let paper;
W.storyTerrain=terrain;
function terrain(){
 if(paper&&paper.art===W.landmarks.naturalWidth)return paper;
 const data=W.scenarios['three-kingdoms'],k=2;
 const coast=new Path2D();for(const point of data.decor.land)coast.lineTo(...point);coast.closePath();
 paper=make(2000,1640);paper.art=W.landmarks.naturalWidth;
 const c=paper.getContext('2d');c.scale(k,k);c.fillStyle='#c5af85';c.fillRect(0,0,1000,820);
 W.drawRelief(c);W.paintLand(c,data,coast,false);return paper;
}
function tree(c,x,y,size){
 c.save();c.translate(x,y);c.scale(size,size);
 disk(c,0,0,9,'#241c1580',3);line(c,'#281d17',2,0,-17,0,0);
 for(let i=0;i<3;i++){
  const w=9-i*2,y=-4-i*5;
  shape(c,i===0?'#243d37':i===1?'#45583f':'#677256',-w,y,0,y-10,w,y+1,1,y+2);
  line(c,'#e3d7a483',1,-w+1,y,0,y-9);
 }
 c.restore();
}
function river(c,s,w,h){
 const vertical=s.river||s.bridge||s.shore;
 if(!vertical&&!s.water)return;
 c.save();c.scale(w/100,h/100);
 const bed=new Path2D(s.shore?'M64 -5 Q77 21 65 43 T60 108':vertical?'M48 -5 C31 17 57 23 50 51 S49 81 58 108':'M-5 65 C29 63 44 49 60 48 S80 45 105 36');
 const depth=s.water?30:s.shore?28:14;
 for(const [width,col] of [[depth+3,'#392d22ab'],[depth+1.8,'#eed398'],[depth,'#244a4e'],[depth-1.2,'#497678'],[depth-3,'#355965']]){
  c.lineWidth=width;c.strokeStyle=col;c.stroke(bed);
 }
 c.restore();
}
function baseScene(c,s,w,h,k){
 const tw=255,th=min(238,tw*h/w),x=max(0,min(1000-tw,s.x-tw/2)),y=max(0,min(820-th,s.y-th/2));
 c.fillStyle='#bda980';c.fillRect(0,0,w,h);
 c.drawImage(terrain(),2*x,2*y,tw*2,th*2,0,0,w,h);
 c.fillStyle='#43311a38';c.fillRect(0,0,w,h);
 c.lineJoin=c.lineCap='round';
 if(s.bridge){
  const pts=[0,h*.54,w*.32,h*.51,w*.65,h*.51,w,h*.8];
  line(c,'#5139238c',13*k,...pts);line(c,'#d5b584',10*k,...pts);
  for(let i=0;i<168;i++){
   const x=seed(i+3)*w,y=(i/168)*h;
   if((x<w*.29&&(y<h*.31||y>h*.7))||(x>w*.61&&y<h*(.32+.43*seed(i+38)))||(y>h*.88&&x>w*.78))
    tree(c,x,y,k*(.6+.78*seed(i+1)));
  }
 }
 river(c,s,w,h);
 function piece(index,type){
  const r=index===1,n=100*k;
  c.save();c.translate(w*(r?.8:.18),h*(r?.39:.63));
  if(Array.isArray(type)){
   const art=W.cityTile(type[0]);if(art)c.drawImage(art,-.61*n,-.95*n,n*1.22,n*1.22);
  }else{
   c.scale(k,k);
   if(type==='hill'){
    for(let i=0;i<10;i++){
     const a=(seed(i+11)-.5)*83,b=(seed(i+74)-.5)*28,h=19+seed(i+24)*27;
     shape(c,'#5a5e4e',a-26,b,a,b-h,a+24,b+4);
     shape(c,'#aeab8d',a-26,b,a-8,b-h*.82,a,b-h,a-3,b-6);
    }
   }else if(type==='camp'){
    for(const [x,y] of [[-25,-13],[13,-17],[-5,-4]]){
     shape(c,'#f6e2b4',x-19,y,x,y-27,x+19,y);shape(c,'#876245',x+2,y,x,y-27,x+19,y);
     shape(c,ink,x-6,y,x-2,y-12,x+2,y);
    }
   }else for(let i=0;i<(type==='grain'?3:1);i++){
    const a=(i-1)*(type==='grain'?25:0),b=type==='grain'&&i===1?-12:1;
    c.fillStyle='#6d432a';c.fillRect(a-11,b-18,22,20);
    c.fillStyle='#b59365';c.fillRect(a-9,b-17,16,15);
    shape(c,type==='grain'?'#d6ab5b':'#333131',a-17,b-17,a,b-32,a+17,b-17);
    if(type!=='grain'){c.fillStyle=ink;c.fillRect(a-4,b-14,8,16);}
   }
  }
  c.restore();
 }
 for(const name of ['camp','hill','grain','hut','city'])if(s[name]!==undefined)piece(name==='city'?s.city[1]:s[name],name==='city'?s.city:name);
 if(s.gate!==undefined){
  const x=w*(s.gate?.4:.16),y=h*.53;
  c.save();c.translate(x,y);c.scale(k,k);
  for(let i=-6;i<=6;i++)if(abs(i)>1){c.fillStyle='#302a25';c.fillRect(-9,i*6-3,19,6);c.fillStyle='#ab916b';c.fillRect(-8,i*6-2,16,4);}
  for(const y of [-15,15]){c.fillStyle=ink;c.fillRect(-12,y-10,24,20);shape(c,'#614435',-18,y-9,0,y-22,18,y-9);}
  c.restore();
 }
 const shade=c.createRadialGradient(w*.5,h*.48,min(w,h)*.26,w*.5,h*.5,hypot(w,h)*.53);
 shade.addColorStop(0,'#17120d00');shade.addColorStop(1,'#120f096e');c.fillStyle=shade;c.fillRect(0,0,w,h);
}
function bridge(c,s,t,w,h,k){
 if(!s.bridge)return;
 const build=s.key==='rebuild',cut=s.key==='break'?clamp((t-.21)*3):['inspect','wait'].includes(s.key)?1:0;
 function deck(y,thick,amount){
  const width=w*.206,x=w*.5-width*.5;
  c.save();c.translate(x,h*y);c.scale(width/100,thick);
  c.fillStyle='#291f19';c.fillRect(0,-9,100*amount,20);
  for(let i=0;i<amount*100;i+=5){c.fillStyle=i%10?'#c5a173':'#deb985';c.fillRect(i,-8,4.35,16);}
  for(const v of [-9,8]){
   line(c,'#51301a',3,0,v,100*amount,v);line(c,'#f2d8a3',1,0,v-1,100*amount,v-1);
   for(let i=0;i<=amount*100;i+=20)disk(c,i,v-2,2.6,ink);
  }
  c.restore();
 }
 if(build){for(let i=0;i<3;i++)deck(.51+(i-1)*.098,k*.62,clamp((t-.09*i)*2.8));}
 else if(cut<1)deck(.51,k*1.21,1-cut);
 if(cut>0||build)for(const i of [-1,1])line(c,ink,4*k,w*(.5+.10*i),h*.51-9*k,w*(.5+.10*i),h*.51+10*k);
}
function flag(c,x,y,color,side,t){
 c.save();c.translate(x,y);
 const wave=2.4*sin(t*32+x);
 line(c,ink,3,0,1,0,-41);line(c,'#fadd9f',1,-.5,1,-.5,-40);
 shape(c,color,0,-47,-2,-41,2,-41);
 if(!side)shape(c,color,1,-39,24,-32+wave,1,-23);
 else shape(c,color,1,-39,23,-38+wave,18,-31+wave,24,-23+wave,1,-22);
 if(side)line(c,ink,2,5,-34,15,-33,10,-28,5,-29);
 else disk(c,8,-31,2.6,ink);
 c.restore();
}
function mover(c,x,y,kind,k,side,t,rank,palette){
 const color=palette?.[side]||colors[side];
 c.save();c.translate(x,y);c.scale(k,k);
 disk(c,0,2,kind==='men'?5:10,'#1c171377',3);
 if(kind==='boat'||kind==='fire'){
  line(c,'#b7dce1',1.4,-23,4,18,4);shape(c,'#6c4027',-21,-9,20,-9,13,1,-14,1);
  line(c,ink,2,-4,-10,-4,-31);shape(c,side?'#af9b77':'#fff5d3',-2,-30,11,-28,14,-13,-2,-13);
  line(c,color,2,-16,-6,16,-6);
  if(kind==='fire'&&t>.46)for(let i=0;i<6;i++){
   const a=i*5-14;shape(c,i%2?'#ffbc41':'#ec762a',a-4,-7,a,-19-10*sin(i+t*46),a+4,-7);
  }
 }else if(kind==='wagon'){
  shape(c,'#a76a37',-12,-14,12,-14,10,-4,-9,-4);
  for(let j=-1;j<=1;j+=2){disk(c,6*j,-3,5,ink);disk(c,6*j,-3,2,'#d7b984');}
 }else if(kind==='hero'||kind==='dust'){
  disk(c,0,-9,12,ink,6);disk(c,9,-15,4.8,ink);
  for(const j of [-1,1])line(c,ink,2.4,j*7,-7,j*9+sin(t*85+j)*3,0);
  disk(c,0,-18,5,ink,7);disk(c,0,-17,3,color);line(c,'#fff0cf',1.6,-5,-12,14,-25);
 }else{
  const step=rank===0?0:sin(t*77+rank)*1.7;
  for(const j of [-1,1])line(c,ink,1.7,j,-6,j*(1.9+step),0);
  disk(c,0,-8,3.9,ink,5.4);disk(c,-.5,-8,2.5,kind==='people'?'#e5c89b':color,3.2);
  disk(c,0,-14,3.3,ink);line(c,ink,1.4,-4,-13,4,-13);
  if(kind!=='people')line(c,ink,1.25,3,-5,5,-22);
 }
 if(!rank&&kind!=='people'&&kind!=='dust')flag(c,-5,-8,color,side,t);
 c.restore();
}
W.storyPiece=mover;
function march(c,s,m,t,w,h,k){
 const {side,kind,pts,start,end}=m,color=kind==='people'?colors[2]:(s.palette||colors)[side],p=clamp((t-start)/(end-start));
 if(!p&&start>.1)return;
 let total=0;const points=[];
 for(let i=0;i<pts.length;i+=2){
  const x=w*pts[i]/100,y=h*pts[i+1]/100,last=points.at(-1);
  if(last)total+=hypot(x-last.x,y-last.y);points.push({x,y,d:total});
 }
 function at(d){
  const i=max(1,points.findIndex(o=>o.d>=d)),a=points[i-1],b=points[i],f=clamp((d-a.d)/max(.1,b.d-a.d));
  return [mix(a.x,b.x,f),mix(a.y,b.y,f),Math.atan2(b.y-a.y,b.x-a.x)];
 }
 const distance=p*total;
 if(total>k*12){
  const coords=points.flatMap(o=>[o.x,o.y]);
  c.setLineDash([3*k,6*k]);line(c,'#27180bd4',4*k,...coords);line(c,'#f7f0d5',1.8*k,...coords);c.setLineDash([]);
  const trail=points.filter(o=>o.d<distance).flatMap(o=>[o.x,o.y]).concat(at(distance).slice(0,2));
  if(trail.length>=4){line(c,ink,6*k,...trail);line(c,color,3.1*k,...trail);}
  const [x,y,a]=at(min(total,distance+19*k));c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
  shape(c,color,6,0,-6,-6,-3,0,-6,6);c.restore();
 }
 const rows=({hero:1,boat:3,fire:4,dust:4,wagon:3,people:6})[kind]||5;
 const wide=kind==='men'?3:kind==='people'?2:1;
 for(let r=rows-1;r>=0;r--){
  const stride=({boat:33,fire:30,wagon:27,dust:18})[kind]||10;
  const d=distance-r*stride*k;
  const [x,y,a]=at(max(0,d));
  for(let j=0;j<wide;j++){
   const b=(j-(wide-1)*.5)*10*k,fx=x+cos(a)*min(0,d)-b*sin(a),fy=y+sin(a)*min(0,d)+b*cos(a);
   mover(c,fx,fy,kind,k,side,p,3*r+(j===Math.floor(wide/2)?0:j+1),s.palette);
  }
 }
}
function mist(c,x,y,w,h,t,thick){
 for(let i=0;i<40;i++){
  const f=(t*.9+seed(i))%1,r=w*(.07+seed(i+43)*.14);
  const u=x+(seed(i+70)-.5)*w-f*w*.15,v=y+h*(.5-f)*.92;
  const a=c.createRadialGradient(u,v,0,u,v,r);
  a.addColorStop(0,thick?'#efe4cce0':'#fff4db75');a.addColorStop(1,'#fff4db00');
  c.fillStyle=a;c.fillRect(u-r,v-r,2*r,2*r);
 }
}
function label(c,x,y,s,k,w){
 const size=max(13,15*k);c.font='600 '+size+'px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';
 const width=min(w*.45,c.measureText(s).width+20),height=size+12;
 x=max(width/2+6,min(w-width/2-6,x));
 c.fillStyle='#15181af0';c.strokeStyle='#dcc592';c.lineWidth=1;
 c.beginPath();c.roundRect(x-width/2,y-height/2,width,height,3);c.fill();c.stroke();
 c.fillStyle='#fff2d3';c.fillText(s,x,y,width-12);
}
// Cache the detailed terrain at device resolution, then animate a few counters.
W.storyMap=(canvas,s,t)=>{
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const dpi=min(2,devicePixelRatio,2200/w),k=max(.65,min(1.6,w/480,h/300));
 const cw=Math.round(w*dpi),ch=Math.round(h*dpi);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;canvas.base=null;}
 const c=canvas.getContext('2d'),ready=W.citySheets.map(o=>o.naturalWidth).join('/')+W.landmarks.naturalWidth;
 if(canvas.current!==s||!canvas.base||canvas.ready!==ready){
  canvas.current=s;canvas.ready=ready;canvas.base=make(cw,ch);
  const bg=canvas.base.getContext('2d');bg.scale(dpi,dpi);baseScene(bg,s,w,h,k);
 }
 c.setTransform(1,0,0,1,0,0);c.drawImage(canvas.base,0,0);
 c.scale(dpi,dpi);c.lineCap=c.lineJoin='round';
 bridge(c,s,t,w,h,k);
 if(s.bridge&&['bluff','inspect','wait','break','leave'].includes(s.key)){
  mist(c,.78*w,.42*h,.35*w,.31*h,t,true);
 }
 for(const move of s.moves)march(c,s,move,t,w,h,k);
 if(s.key==='hold')mist(c,.79*w,.36*h,.27*w,.28*h,t,false);
 if(s.fog)mist(c,.5*w,.44*h,.97*w,.21*h,t,false);
 label(c,w*.19,h*.865,W.nameText(s.left),k,w);
 label(c,w*.8,h*.12,W.nameText(s.right),k,w);
 if(s.bridge)label(c,w*.5,h*.73,W.nameText('Changban Bridge'),k,w);
};
// Reconstruct the orders in a campaign save. The left and right cities
// are the actual origin and destination, with a schematic road between them.
W.orderMap=(g,event,phase)=>{
 const a=g.P[event.from]||g.P[event.to],b=g.P[event.to];
 const guard=event.kind==='guard',friendly=guard||event.kind==='move';
 const water=!guard&&event.naval;
 const foot=water?'boat':'men',column=water?fleet:east;
 const local=guard&&(!event.n||a===b);
 const left=local?text('Garrison','수비대'):W.nm(a),right=W.nm(b);
 const moves=[];
 if(guard){
  if(event.grain)moves.push(allies([15,61,37,58,52,47,78,40],'wagon',.02,.88));
  if(event.n)moves.push(allies(local?[63,68,72,53,78,44]:east,'men',.01,.95));
  if(event.held===false)moves.push(foes([88,73,84,55,78,46]));
 }else if(phase==='march'){
  moves.push(allies(column.slice(0,friendly?8:6),foot,.02,.91));
  if(!friendly)moves.push(foes([82,43,71,47,61,49],foot,.23,.85));
 }else if(phase==='field'){
  moves.push(allies([22,65,45,51,51,47,45,52,54,50],'hero'),foes([80,44,58,46,49,51,56,47,49,50],'hero'));
 }else if(event.kind==='lose'){
  moves.push(allies([50,50,45,54,35,62,17,68],foot,.07,.89),foes([65,48,56,52,60,49],foot));
 }else{
  moves.push(allies(friendly?[51,53,68,48,77,42]:[49,50,65,47,78,44],foot));
  if(!friendly)moves.push(foes([62,45,78,46,93,68],foot,.04,.72));
 }
 return {x:b.x,y:b.y,left,right,city:[b.id,1],camp:local?0:undefined,water,
  palette:[g.F[g.s.player].color,'#efad6c'],moves};
};
// Optional side scene. Each officer acts on different information. The book
// timeline freezes until the reader returns, including during a replay.
W.bridgeRoles=function(){
 const protagonists=['Zhao Yun','Zhang Fei','Zhang Liao'];
 const orders=[
  text('Find the child','아이 구출'),text('Buy time','시간 벌기'),text('Read the bluff','허세 간파')
 ];
 const scenes={};
 const choice=(key,label,ko)=>({key,name:text(label,ko)});
 function scene(id,role,map,en,ko,a,b){
  scenes[id]={id,role,board:crossing(map),desc:text(en,ko),options:[a,b].filter(Boolean)};
 }
 scene('find',0,'initial','The crowd is running for the bridge. Liu Bei’s child is missing. Where will you ride?','사람들이 다리로 몰려가고 유비의 아이가 보이지 않습니다. 어디로 달릴까요?',
  choice('empty','Guard the crossing','다리 지키기'),choice('found','Ride back through the crowd','인파를 거슬러 가기'));
 scene('found',0,'search','You find the child beside a well. Riders are closing in. Where do you take him?','우물 곁에서 아이를 찾았습니다. 기병이 다가옵니다. 어디로 갈까요?',
  choice('safe','Head for Zhang Fei’s spear','장비의 창을 향해 달리기'),choice('delay','Wait for the escort','호위대 기다리기'));
 scene('empty',0,'lost','You reach the bridge safely, but the family is still searching. The child was behind you.','무사히 건넜지만 가족은 여전히 아이를 찾습니다. 아이는 뒤쪽에 남았습니다.');
 scene('delay',0,'stalled','The escort cannot get through. You lose your chance to reach the bridge before the pursuers.','호위대는 포위망을 뚫지 못합니다. 추격군보다 먼저 건널 기회를 놓쳤습니다.');
 scene('safe',0,'escort','The child is safe. Zhang Fei holds the crossing behind you. Saving one life was worth the ride back.','아이는 무사합니다. 장비가 뒤에서 다리를 지킵니다. 되돌아가 한 생명을 구했습니다.');
 scene('stand',1,'escort','The last families need time. You have just over twenty riders and a wood full of dry branches.','마지막 피란민에게 시간이 필요합니다. 기병은 스무 명 남짓이고 숲에는 마른 가지가 많습니다.',
  choice('dust','Drag branches in the woods','숲에서 나뭇가지 끌기'),choice('seen','Line up at the river','강가에 늘어서기'));
 scene('dust',1,'hold','The pursuers turn back. When you leave, what should they find?','추격군이 물러납니다. 떠나면서 다리를 어떻게 할까요?',
  choice('intact','Leave the bridge intact','다리를 남겨 두기'),choice('gone','Tear down the bridge','다리 끊기'));
 scene('seen',1,'reveal','They can count your riders. The pursuers press forward before the last families are clear.','적에게 기병 수가 드러났습니다. 마지막 피란민이 떠나기 전에 적이 다가옵니다.');
 scene('intact',1,'leave','The scouts hesitate. A bridge left open might be a trap. The families gain a longer head start.','다리를 그대로 두니 함정일지도 모릅니다. 정찰대가 주저하는 사이 피란민이 더 멀리 갑니다.');
 scene('gone',1,'break','The families get away. But the gap gives away your bluff. Cao Cao sends for bridge builders.','피란민은 떠났지만 끊어진 다리를 보고 허세였다는 걸 눈치챈 조조가 부교를 놓게 합니다.');
 scene('scout',2,'bluff','One rider. Dust behind the trees. Your army has fallen back. What will you tell Cao Cao?','기병 하나, 나무 뒤의 흙먼지. 아군은 물러섰습니다. 조조에게 뭐라고 보고할까요?',
  choice('guess','Report a hidden army','매복한 대군이 있다고 보고'),choice('check','Ride back for evidence','돌아가서 단서 찾기'));
 scene('check',2,'inspect','The rider is gone. So is the bridge. Would a man with an ambush waiting want to block your way?','기병도 다리도 사라졌습니다. 매복해 둔 군사가 있다면 길을 막았을까요?',
  choice('report','Report the broken bridge','다리가 끊어졌다고 보고'),choice('guess','Wait for the dust to clear','먼지가 가라앉길 기다리기'));
 scene('report',2,'rebuild','Cao Cao takes the broken bridge as a sign of retreat. His men build three floating bridges. The chase resumes.','조조는 끊어진 다리를 후퇴의 증거로 봅니다. 부교 세 개를 놓고 추격을 재개합니다.');
 scene('guess',2,'wait','The dust settles. There was no army. Your delay gave the other side exactly what it needed.','먼지가 가라앉았지만 대군은 없었습니다. 적에게 가장 필요한 시간을 내어 주었습니다.');
 const cast=protagonists.map((name,i)=>({person:W.scenarios['three-kingdoms'].generals.find(g=>g.name.zh===name),name,goal:orders[i],start:['find','stand','scout'][i]}));
 return {cast,scenes};
};
})(window.WARFARE);
