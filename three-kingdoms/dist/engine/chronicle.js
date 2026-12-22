// Selected historical turns. The chapter is a cross-reference to the novel.
// Chronology checked against Rafe de Crespigny, Generals of the South,
// chronological tables, and the Timeline of the Three Kingdoms period.
// Places between provinces use the same schematic coordinates as the board.
(function(W){
'use strict';
const places={
 zhuo:[657,125,'Zhuo'],xingyang:[541,313,'Xingyang'],guandu:[568,342,'Guandu'],
 wuchao:[577,285,'Wuchao'],changban:[486,535,'Changban'],cliffs:[553,582,'Red Cliffs'],
 yiling:[430,562,'Yiling'],jieting:[260,262,'Jieting'],wuzhang:[300,320,'Wuzhang Plains'],
 julu:[633,172,'Julu'],yangren:[493,365,'Yangren'],tong:[402,312,'Tong Pass']
};
// Control changes attach to the turn that produced them. A single place is
// a court decision or a local event, never a march from an invented origin.
const turns=[
[184,1,'julu','The Yellow Turbans rise','황건의 난',
 'Rebellion spreads across the Han empire. At Julu, imperial troops face one of the largest rebel armies. Local leaders begin raising forces of their own.',
 'Han 곳곳에서 반란이 일어납니다. Julu에서 관군이 황건군 주력과 맞서고, 각지의 호족도 군사를 모읍니다.'],
[184,2,'zhuo','Volunteers in the north','북쪽의 의용군',
 'In the north, Liu Bei joins the fight against the rebels. Guan Yu and Zhang Fei serve alongside him. The three will stay together long after the uprising.',
 '북쪽에서 Liu Bei가 의병을 모아 반란을 진압합니다. Guan Yu와 Zhang Fei도 합류해 오랫동안 함께 싸웁니다.'],
[189,3,'luoyang','A new emperor','황제가 바뀌다',
 'Dong Zhuo seizes power at Luoyang. He replaces the young emperor with his younger brother and controls the court.',
 'Dong Zhuo이 Luoyang에서 권력을 잡습니다. 어린 황제를 폐위하고 동생을 새 황제로 세웁니다.','court:luoyang'],
[189,4,'luoyang chenliu','Raising an army','병사를 모으다',
 'Cao Cao leaves the capital. Around Chenliu he recruits soldiers to fight Dong Zhuo.',
 'Cao Cao가 수도를 떠나 Chenliu 일대에서 Dong Zhuo과 싸울 병력을 모읍니다.','wei:chenliu'],
[190,5,'chenliu xingyang','The road to Luoyang','Luoyang으로 가는 길',
 'A coalition forms against Dong Zhuo. Cao Cao marches west from Chenliu. At Xingyang, Xu Rong defeats him before he can reach Luoyang.',
 '제후들이 연합해 Dong Zhuo에 맞섭니다. Chenliu에서 서쪽으로 진군한 Cao Cao는 Luoyang에 이르기 전 Xingyang에서 Xu Rong에게 패합니다.','court:changan'],
[190,5,'luoyang changan','The court moves west','서쪽으로 옮겨 간 조정',
 'Under pressure from the coalition, Dong Zhuo forces the court and population west to Chang’an. His forces burn much of Luoyang.',
 '연합군의 압박 속에 Dong Zhuo이 조정과 백성을 Chang’an으로 강제 이주시킵니다. 군대는 Luoyang 곳곳에 불을 지릅니다.'],
[191,6,'yangren luoyang','A ruined capital','폐허가 된 수도',
 'After winning at Yangren, Sun Jian enters Luoyang. He finds the capital in ruins. The emperor is already far to the west.',
 'Yangren에서 승리한 Sun Jian이 Luoyang에 입성합니다. 수도는 이미 폐허가 되었고 황제는 서쪽 멀리 떠난 뒤입니다.','wu:luoyang'],
[192,8,'changan','The ruler of the court falls','권력자의 죽음',
 'Lü Bu kills Dong Zhuo at Chang’an. For a short time, the court is free of his army.',
 'Lü Bu가 Chang’an에서 Dong Zhuo을 죽입니다. 조정이 잠시 그의 군대에서 벗어납니다.','free:luoyang,changan'],
[192,9,'changan','The generals return','반격에 나선 장수들',
 'Former commanders of Dong Zhuo retake Chang’an. Lü Bu flees and the emperor is once more under guard.',
 'Dong Zhuo의 옛 부하들이 Chang’an을 되찾습니다. Lü Bu는 달아나고 황제는 다시 군대의 감시를 받습니다.','court:changan'],
[193,10,'chenliu xiapi','War in Xuzhou','Xuzhou의 전란',
 'Cao Cao invades Xuzhou after the death of his father. Towns suffer heavy losses, but he fails to take the whole province.',
 '아버지가 죽자 Cao Cao가 Xuzhou를 침공합니다. 많은 주민이 희생되지만 주 전체를 차지하지는 못합니다.'],
[194,11,'xiapi','A province changes hands','새로운 주인',
 'Tao Qian dies. Local leaders invite Liu Bei to govern Xuzhou. Holding this eastern province will prove harder than taking office.',
 'Tao Qian이 죽자 지역 유력자들이 Liu Bei에게 Xuzhou를 맡깁니다. 자리를 지키는 일은 훨씬 어려웠습니다.','shu:xiapi'],
[196,14,'luoyang xuchang','A seat for the emperor','황제를 맞이하다',
 'Cao Cao brings the emperor to his base near present-day Xuchang. He can now issue orders in the name of the Han court.',
 'Cao Cao가 황제를 오늘날의 Xuchang 일대로 모셔 옵니다. 이제 Han 조정의 이름으로 명령을 내릴 수 있습니다.','wei:luoyang,xuchang free:changan,xiapi'],
[197,16,'xuchang wan','An attack at night','한밤의 기습',
 'A sudden attack at Wan forces Cao Cao to retreat. Dian Wei dies defending the camp.',
 'Wan에서 기습을 당한 Cao Cao가 물러납니다. Dian Wei는 진영을 지키다가 전사합니다.'],
[199,19,'xuchang xiapi','The siege ends','포위전의 끝',
 'The siege of Xiapi ends in surrender. Cao Cao captures Lü Bu and gains a strong position in the east.',
 'Xiapi가 항복하면서 포위전이 끝납니다. Cao Cao는 Lü Bu를 붙잡고 동쪽에 거점을 확보합니다.','wei:xiapi yuan:ye,jinyang,beiping'],
[200,25,'ye guandu','A northern offensive','북쪽에서 밀려오는 대군',
 'Yuan Shao advances south. Cao Cao blocks the road to Xuchang at Guandu. Each side needs a steady supply of grain.',
 'Yuan Shao가 남쪽으로 진격합니다. Cao Cao는 Guandu에서 Xuchang으로 가는 길을 막습니다. 양쪽 모두 군량 보급이 절실합니다.','wei:wan'],
[200,30,'guandu wuchao','The grain depot burns','불타는 군량 창고',
 'Cao Cao raids the supply depot at Wuchao. With their grain burning behind them, the forces of Yuan Shao break and retreat.',
 'Cao Cao가 Wuchao의 보급 기지를 급습합니다. 후방의 군량이 불타자 Yuan Shao의 군대가 무너져 퇴각합니다.'],
[204,32,'guandu ye','A northern foothold','북쪽의 거점',
 'After the death of Yuan Shao, his sons fight over their inheritance. Cao Cao captures Ye and makes it his northern base.',
 'Yuan Shao가 죽고 아들들이 후계 자리를 다툽니다. Cao Cao는 Ye을 점령해 북방의 거점으로 삼습니다.','wei:ye'],
[207,33,'ye beiping','The north is secured','북방을 평정하다',
 'Cao Cao defeats the northern allies of the heirs of Yuan Shao. He can now turn south toward Jing Province.',
 'Cao Cao가 북방의 적을 물리칩니다. 이제 남쪽의 Jing Province로 눈을 돌릴 수 있습니다.','wei:jinyang,beiping,beihai'],
[207,38,'xiangyang','An alliance in the making','동맹을 구상하다',
 'Near Xiangyang, Zhuge Liang advises Liu Bei to find a base in the west and seek an alliance with Sun Quan.',
 'Xiangyang 부근에서 Zhuge Liang은 Liu Bei에게 서쪽에 기반을 마련하고 Sun Quan과 동맹을 맺으라고 권합니다.','wu:jianye,wu,kuaiji,chaisang'],
[208,41,'xiangyang changban','The pursuit south','남쪽으로 이어진 추격',
 'Cao Cao takes Xiangyang. His cavalry catches up with Liu Bei and the people travelling with him at Changban. The column scatters.',
 'Xiangyang을 차지한 Cao Cao의 기병이 Changban에서 Liu Bei 일행을 따라잡습니다. 함께 피란하던 백성들이 흩어집니다.','@208 free:jiangling'],
[208,42,'changban jiangxia','A rear guard holds','후위를 지키다',
 'Zhang Fei guards the crossing while Liu Bei escapes. The survivors regroup in Jiangxia, where they can reach the river fleet.',
 'Zhang Fei가 길목을 막아 Liu Bei의 퇴각을 돕습니다. 살아남은 이들이 수군과 만날 수 있는 Jiangxia로 모입니다.','wei:jiangling'],
[208,44,'jiangxia chaisang','An ally downstream','강 하류의 동맹',
 'Zhuge Liang seeks help from Sun Quan. The allies agree to resist Cao Cao together. Zhou Yu brings a fleet upstream.',
 'Zhuge Liang이 Sun Quan에게 원군을 청합니다. 두 세력은 함께 Cao Cao에 맞서기로 하고 Zhou Yu가 함대를 이끌고 강을 거슬러 오릅니다.'],
[208,49,'chaisang cliffs','Fire at Red Cliffs','Red Cliffs의 화공',
 'Huang Gai sends fire ships into the fleet of Cao Cao. Fire spreads among the ships and reaches the camps on shore.',
 'Huang Gai가 불붙은 배를 Cao Cao의 함대로 보냅니다. 불길이 배에서 배로 옮겨붙고 강가의 진영까지 번집니다.'],
[208,50,'cliffs jiangling','The fleet withdraws','물러나는 함대',
 'Cao Cao retreats toward Jiangling and returns north. The allies keep the lower river open.',
 'Cao Cao가 Jiangling으로 물러난 뒤 북쪽으로 돌아갑니다. 연합군은 강 하류를 지켜 냅니다.'],
[209,53,'jiangxia changsha','A southern base','남쪽의 근거지',
 'Liu Bei gains the southern districts of Jing Province. After a long siege Zhou Yu takes Jiangling from the northern army.',
 'Liu Bei가 Jing Province 남부를 차지합니다. 오랜 포위전 끝에 Zhou Yu는 북쪽 군대로부터 Jiangling을 빼앗습니다.','shu:changsha,wuling,lingling,guiyang wu:jiangling'],
[211,59,'changan tong','The western pass','서쪽의 관문',
 'Cao Cao defeats the western coalition at Tong Pass, securing the route toward Chang’an.',
 'Cao Cao가 Tong Pass에서 서쪽 연합군을 물리치고 Chang’an으로 이어지는 길을 확보합니다.','wei:changan,tianshui shu:jiangling'],
[211,60,'jiangling jiangzhou','An invitation west','서쪽에서 온 초청',
 'Liu Zhang invites Liu Bei into his territory to help defend it. The guest brings his own army up the river.',
 'Liu Zhang이 영토를 지켜 달라며 Liu Bei를 초대합니다. Liu Bei는 군사를 이끌고 강을 거슬러 서쪽으로 갑니다.'],
[214,65,'zitong chengdu','The gates open','열리는 성문',
 'The alliance breaks down. Liu Bei surrounds Chengdu and Liu Zhang surrenders. The western basin becomes the heart of a new power.',
 '동맹이 깨지고 Liu Bei가 Chengdu를 포위합니다. Liu Zhang이 항복하면서 서쪽 분지가 새로운 세력의 중심이 됩니다.','shu:chengdu,zitong,jiangzhou,yongan'],
[215,66,'jiangling changsha','Dividing the riverlands','강을 경계로 나누다',
 'Liu Bei and Sun Quan settle their dispute over Jing Province for now. Changsha goes to the east. Jiangling stays in western hands.',
 'Liu Bei와 Sun Quan이 Jing Province 분쟁을 일단락합니다. Changsha는 동쪽에 넘어가고 Jiangling은 서쪽 세력이 지킵니다.','wu:jiangxia,changsha,guiyang'],
[215,67,'changan hanzhong','Through the mountains','산맥을 넘다',
 'Cao Cao takes Hanzhong. From this valley his army can threaten the northern approaches to Chengdu.',
 'Cao Cao가 Hanzhong을 차지합니다. 이 골짜기에서 Chengdu로 이어지는 북쪽 길을 위협할 수 있습니다.','wei:hanzhong'],
[219,72,'zitong hanzhong','A shield for the west','서쪽의 방패',
 'After a long contest, Cao Cao withdraws. Liu Bei takes Hanzhong and holds the mountain passes north of his capital.',
 '오랜 싸움 끝에 Cao Cao가 물러납니다. Liu Bei가 Hanzhong을 얻고 수도 북쪽의 고갯길을 지킵니다.','@219'],
[219,75,'jiangxia jiangling','The undefended rear','비어 버린 후방',
 'While Guan Yu fights in the north, Lü Meng moves upriver and takes Jiangling. Guan Yu loses his base and is captured during the retreat.',
 'Guan Yu가 북쪽에서 싸우는 사이 Lü Meng이 강을 거슬러 Jiangling을 차지합니다. 근거지를 잃은 Guan Yu는 물러나다 붙잡힙니다.','wu:jiangling,wuling,lingling'],
[220,80,'xuchang','The end of Han','Han의 마지막',
 'Cao Pi accepts the abdication of the last Han emperor and establishes Wei. Luoyang becomes the capital.',
 'Cao Pi가 Han의 마지막 황제에게서 제위를 넘겨받아 Wei를 세웁니다. 수도는 Luoyang입니다.'],
[221,80,'chengdu','An emperor in the west','서쪽의 황제',
 'Liu Bei declares himself emperor at Chengdu. He claims to continue Han. Historians call his state Shu.',
 'Liu Bei가 Chengdu에서 황제로 즉위해 Han의 뒤를 잇는다고 선포합니다. 후대에는 이 나라를 Shu이라고 부릅니다.'],
[222,84,'yongan yiling','Camps in flames','불타는 진영',
 'At Yiling, Lu Xun waits until the invading army is stretched thin, then burns its camps. Liu Bei retreats west.',
 'Yiling에서 Lu Xun은 적의 전선이 길어질 때까지 기다렸다가 진영에 불을 지릅니다. Liu Bei는 서쪽으로 물러납니다.'],
[223,85,'yongan chengdu','A young successor','어린 후계자',
 'Liu Bei dies. His son Liu Shan succeeds him at Chengdu, with Zhuge Liang directing the government.',
 'Liu Bei가 세상을 떠납니다. 아들 Liu Shan이 Chengdu에서 뒤를 잇고 Zhuge Liang이 정사를 맡습니다.'],
[225,90,'chengdu jianning','The southern campaign','남쪽 원정',
 'Zhuge Liang leads an expedition to restore control in the southwest. A more secure rear makes a northern campaign possible.',
 'Zhuge Liang이 남서쪽으로 원정을 떠나 질서를 회복합니다. 후방이 안정되면서 북쪽 원정을 준비할 수 있게 됩니다.','shu:jianning'],
[227,91,'chengdu hanzhong','The army moves north','북쪽으로 옮긴 본진',
 'Zhuge Liang moves his headquarters to Hanzhong. Food and soldiers must now cross the mountains to reach the front.',
 'Zhuge Liang이 본영을 Hanzhong으로 옮깁니다. 병력과 군량을 전선에 보내려면 험한 산을 넘어야 합니다.'],
[228,93,'hanzhong tianshui','The first expedition','첫 번째 북벌',
 'The western advance catches Wei by surprise. Tianshui is among the districts that turn toward Shu. The army must hold its supply route.',
 '서쪽에서 갑자기 진군하자 Wei가 허를 찔립니다. Tianshui 등 여러 지역이 Shu에 호응합니다. 보급로를 지키는 일이 급해집니다.','@228 shu:tianshui'],
[228,95,'tianshui jieting','A road is lost','끊어진 보급로',
 'At Jieting, Ma Su is cut off from water and defeated. Zhuge Liang abandons the advance and withdraws to Hanzhong.',
 'Jieting에서 Ma Su이 물길을 차단당해 패합니다. Zhuge Liang은 진격을 포기하고 Hanzhong으로 물러납니다.','wei:tianshui'],
[229,98,'jianye','Three imperial courts','세 황제의 시대',
 'Sun Quan declares himself emperor of Wu. Later that year he moves his capital to Jianye. The three kingdoms now each have an emperor.',
 'Sun Quan이 Wu의 황제로 즉위하고 그해 수도를 Jianye으로 옮깁니다. 이제 세 나라에 각각 황제가 있습니다.'],
[234,104,'hanzhong wuzhang','The final expedition','마지막 북벌',
 'Zhuge Liang faces Sima Yi at the Wuzhang Plains. When Zhuge Liang dies in camp, the army of Shu withdraws.',
 'Zhuge Liang과 Sima Yi가 Wuzhang Plains에서 대치합니다. Zhuge Liang이 진중에서 세상을 떠나자 Shu 군대가 물러납니다.'],
[249,107,'luoyang','Power changes hands','실권을 잡다',
 'Sima Yi seizes control of the government in Luoyang. The emperors of Wei keep their titles, but his family holds the power.',
 'Sima Yi가 Luoyang에서 정권을 잡습니다. Wei 황제는 자리를 지키지만 실권은 Sima Yi 일가에 넘어갑니다.','wei:xiangping'],
[263,115,'changan hanzhong','The passes give way','무너진 관문',
 'Wei launches a major invasion of Shu. Zhong Hui enters Hanzhong, drawing the defenders toward the main road.',
 'Wei가 대군을 보내 Shu을 공격합니다. Zhong Hui가 Hanzhong에 들어서자 수비군이 큰길에 집중합니다.','wei:hanzhong'],
[263,118,'tianshui chengdu','A road around the defenses','험로를 돌아 기습하다',
 'Deng Ai crosses difficult mountain country and approaches Chengdu from an unexpected direction. Liu Shan surrenders. Shu falls.',
 'Deng Ai가 험한 산길을 넘어 뜻밖의 방향에서 Chengdu에 다가섭니다. Liu Shan이 항복하고 Shu이 멸망합니다.','shu>wei'],
[266,119,'luoyang','A new dynasty','새 왕조',
 'Sima Yan replaces the last emperor of Wei and establishes Jin. Only the kingdom of Wu remains independent in the south.',
 'Sima Yan이 Wei의 마지막 황제를 대신해 Jin를 세웁니다. 남쪽에는 Wu만 남았습니다.','wei>jin'],
[280,120,'jiangling jianye','One realm again','다시 하나가 된 천하',
 'The fleets and armies of Jin converge on Jianye. Sun Hao surrenders, ending Wu and the division of the realm.',
 'Jin의 수군과 육군이 Jianye으로 모여듭니다. Sun Hao가 항복하고 Wu가 무너지면서 천하가 다시 하나가 됩니다.','*>jin']
];
const isSite=id=>Object.hasOwn(places,id);
function location(g,id){
 if(!isSite(id))return {...g.P[id],label:W.nm(g.P[id])};
 const [x,y,key]=places[id];return {id,x,y,label:W.nameText(key)};
}
function framing(g,from,to,wide,w,h){
 const a=location(g,from),b=location(g,to);
 const k=wide?Math.min(w/1050,h/951):Math.min(2,w/Math.max(343,Math.abs(a.x-b.x)+154),h/Math.max(217,Math.abs(a.y-b.y)+120));
 const cx=wide?500:(a.x+b.x)/2,cy=wide?452:(a.y+b.y)/2;
 return {x:w/2-cx*k,y:h/2-cy*k,cx,cy,k,w,h};
}
const mix=(a,b,u)=>a+(b-a)*u;
const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
// Rasterize relief once. During travel both endpoints and the wider board
// share world coordinates, even if the user retargets halfway through a pan.
W.mapFlight=function(canvas,g,item,wide){
 const w=canvas.clientWidth,h=canvas.clientHeight,old=canvas.turnPose;
 if(!old||!w||!h||old.w!==w||old.h!==h)return null;
 const dest=framing(g,item.from,item.to,wide,w,h);
 const dx=Math.abs(dest.cx-old.cx),dy=Math.abs(dest.cy-old.cy),dist=Math.hypot(dx,dy);
 if(dist<1&&Math.abs(dest.k-old.k)<.001)return null;
 const base=Math.min(old.k,dest.k),zoomOnly=dist<1;
 const far=zoomOnly?base:Math.min(base*.72,w/(dx+282),h/(dy+211));
 const duration=zoomOnly||wide?1050:Math.min(2420,1520+dist*1.65);
 const left=Math.min(old.cx,dest.cx)-w/(2*far)-2,top=Math.min(old.cy,dest.cy)-h/(2*far)-2;
 const width=dx+w/far+4,height=dy+h/far+4;
 const s=Math.min(2,2680/width,2170/height,Math.sqrt(3500000/(width*height)));
 const paper=document.createElement('canvas');paper.width=Math.ceil(width*s);paper.height=Math.ceil(height*s);
 const ctx=paper.getContext('2d');
 W.drawAtlas(ctx,g,{x:-left*s,y:-top*s,k:s},paper.width,paper.height,1,null,null,[],[],true);
 ctx.resetTransform();ctx.fillStyle='#06182545';ctx.fillRect(0,0,paper.width,paper.height);
 const before=document.createElement('canvas');before.width=canvas.width;before.height=canvas.height;before.getContext('2d').drawImage(canvas,0,0);
 W.turnMap(canvas,g,item.from,item.to,wide);
 const after=canvas.turnPaper,c=canvas.getContext('2d');
 const anchors=[...new Set([item.from,item.to,...g.ids])].map(id=>location(g,id));
 let first;
 function paint(now){
   first??=now;
   const t=Math.max(0,(now-first)/duration);
   if(t>=1||w!==canvas.clientWidth||h!==canvas.clientHeight)return false;
   const pan=ease((t-.14)/.72),cx=mix(old.cx,dest.cx,pan),cy=mix(old.cy,dest.cy,pan);
   const k=zoomOnly||wide?mix(old.k,dest.k,ease(t)):
     Math.exp(mix(Math.log(old.k),Math.log(far),ease(t/.5))+Math.log(dest.k/far)*ease((t-.5)/.5));
   const x=w/2-cx*k,y=h/2-cy*k;
   canvas.turnPose={x,y,cx,cy,k,w,h};
   c.save();c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   c.drawImage(paper,x+left*k,y+top*k,paper.width*k/s,paper.height*k/s);
   for(const p of anchors){
     const px=x+p.x*k,py=y+p.y*k;
     if(px<-24||py<-24||px>w+24||py>h+24)continue;
     const focus=p.id===item.to||p.id===item.from;
     const r=focus?9:Math.min(7,3+k*3);
     c.fillStyle=focus?'#fed680':g.F[g.s.prov[p.id]?.owner||'free'].color;
     c.strokeStyle='#152026';c.lineWidth=1.7;c.beginPath();c.arc(px,py,r,0,2*Math.PI);c.fill();c.stroke();
     if(focus){
       c.textAlign='center';c.font='bold 13px sans-serif';c.lineWidth=4;c.lineJoin='round';
       const ty=py+(p.id===item.to?25:-15);
       c.strokeText(p.label,px,ty);c.fillStyle='#fff2ca';c.fillText(p.label,px,ty);
     }
   }
   function blend(img,view,opacity){
     c.globalAlpha=opacity;
     const scale=k/view.k;
     c.drawImage(img,x-view.x*scale,y-view.y*scale,w*scale,h*scale);
   }
   if(t<.25)blend(before,old,1-ease(t/.25));
   if(t>.7)blend(after,dest,ease((t-.7)/.3));
   c.restore();return true;
 }
 return {paint,duration};
};
W.boardPosition=(canvas,g,id)=>{
 const {x,y,k}=canvas.turnPose,p=location(g,id);return {x:x+p.x*k,y:y+p.y*k};
};
// Draw the same roads, relief, city artwork and holdings as the strategy board.
// Keep a separate set of labels. Replay has no access to campaign hit targets.
// Frame several routes at once, for a map that offers a choice between them.
function fitting(g,routes,w,h){
 const pts=routes.flatMap(r=>[location(g,r.from),location(g,r.to)]),xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const k=Math.min(2,w/Math.max(343,x1-x0+170),h/Math.max(217,y1-y0+150)),cx=(x0+x1)/2,cy=(y0+y1)/2;
 return {x:w/2-cx*k,y:h/2-cy*k,cx,cy,k,w,h};
}
// many: every route on offer. The one from → to is drawn in gold, the others pale, and canvas.turnSpots says where each lies.
W.turnMap=function(canvas,g,from,to,wide=false,progress=1,many=null){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const dpi=Math.min(devicePixelRatio||1,2,2400/w),cw=Math.round(w*dpi),ch=Math.round(h*dpi);
 const {x,y,k}=canvas.turnPose=many?fitting(g,many,w,h):framing(g,from,to,wide,w,h);
 const key=[cw,ch,W.lang,W.ui,wide,from,to,W.paintReady(),...W.citySheets.map(s=>s.naturalWidth),...g.ids.map(j=>g.s.prov[j].owner),(many||[]).map(r=>r.from+'>'+r.to).join()].join('/');
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
 const c=canvas.getContext('2d');
 const at=id=>{const p=location(g,id);return {...p,x:p.x*k+x,y:p.y*k+y,hot:id===from||id===to||!!many&&many.some(r=>r.from===id||r.to===id)};};
 const start=at(from),end=at(to);
 if(canvas.turnKey!==key){
   const surface=document.createElement('canvas');surface.width=cw;surface.height=ch;
   const pen=surface.getContext('2d');
   W.drawAtlas(pen,g,{x,y,k},w,h,dpi,null,null,[],[],true);
   pen.setTransform(dpi,0,0,dpi,0,0);pen.fillStyle='#06182545';pen.fillRect(0,0,w,h);
   pen.lineCap=pen.lineJoin='round';
   const pins=[...new Set([to,from,...g.ids])].map(at).filter(p=>p.x>=2&&p.x<=w-2&&p.y>=4&&p.y<=h-2);
   const small=wide||k<.67;
   const size=p=>p.hot?(small?11:17):(small?5:Math.min(14,8+4*k));
   const blocked=pins.map(p=>({x:p.x-size(p),y:p.y-size(p),w:size(p)*2,h:size(p)*2}));
   for(const r of many?[...many.filter(q=>q.from!==from||q.to!==to),{from,to}]:[{from,to}]){
     const a=at(r.from),b=at(r.to),main=r.from===from&&r.to===to;
     const arrow=Math.atan2(b.y-a.y,b.x-a.x),dist=Math.hypot(b.y-a.y,b.x-a.x);
     if(dist<=16)continue;
     pen.save();pen.translate(a.x,a.y);pen.rotate(arrow);
     const point=dist-Math.min(dist*.26,size(b)+2);
     for(const [color,line] of [['#372611',main?6:5],[main?'#ffcb61':'#d5f1ea',main?3.2:2.4]]){
       pen.beginPath();pen.moveTo(0,0);pen.lineTo(point,0);pen.moveTo(point-7,-5);pen.lineTo(point,0);pen.lineTo(point-7,5);
       pen.lineWidth=line;pen.strokeStyle=color;pen.stroke();
     }
     pen.restore();
   }
   for(const p of pins.slice().reverse()){
     const r=size(p),site=isSite(p.id),art=!site&&W.cityTile(p.id);
     if(p.hot){
       pen.beginPath();pen.arc(p.x,p.y,r,0,Math.PI*2);pen.fillStyle='#0e1928c7';pen.fill();
       pen.strokeStyle=p.id===to?'#ffce63':'#fffbdf';pen.lineWidth=2;pen.stroke();
     }
     if(site){
       pen.fillStyle='#ffcf7e';pen.beginPath();pen.moveTo(p.x,p.y-7);pen.lineTo(p.x+6,p.y);pen.lineTo(p.x,p.y+7);pen.lineTo(p.x-6,p.y);pen.fill();
     }else{
       if(art&&r>=9)pen.drawImage(art,p.x-r,p.y-r,r*2,r*2);
       const f=g.F[g.s.prov[p.id].owner];
       if(r<9||!art||f.id!=='free')W.factionPin(pen,p.x-(r>=9&&art?r*.66:0),p.y-(r>=9&&art?r*.67:0),r<9?3.3:5.8,f);
     }
   }
   const overlaps=(p,q)=>p.x<q.x+q.w+2&&p.x+p.w+2>q.x&&p.y<q.y+q.h+1&&p.y+p.h+1>q.y;
   pen.textAlign='center';pen.textBaseline='middle';
   for(const p of pins){
     const font=p.hot?(small?12:15):(small?11:13);
     pen.font='bold '+font+'px sans-serif';
     const tw=Math.min(pen.measureText(p.label).width+10,w*.46),th=font+8,r=size(p)+3;
     let winner;
     for(const [u,v] of [[0,1],[0,-1],[-1,0],[1,0],[-.68,1],[.68,1],[-.68,-1],[.68,-1]]){
       const rect={x:Math.max(2,Math.min(w-tw-2,p.x-tw/2+u*(r+tw/2))),y:p.y-th/2+v*(r+th/2),w:tw,h:th};
       if(rect.y<2||rect.y+th>h-2)continue;
       const score=blocked.filter(b=>overlaps(b,rect)).length;
       if(!winner||score<winner.score)winner={...rect,score};
       if(!score)break;
     }
     if(!winner||winner.score&&!p.hot)continue;
     blocked.push(winner);
     const cx=winner.x+tw/2,cy=winner.y+th/2;
     if(p.hot){
       pen.fillStyle=p.id===to?'#ffe2a4':'#192326ed';pen.strokeStyle='#edcf92';pen.lineWidth=1;
       pen.beginPath();pen.roundRect(winner.x,winner.y,tw,th,4);pen.fill();pen.stroke();
     }else{
       pen.strokeStyle='#101e22';pen.lineWidth=3;pen.strokeText(p.label,cx,cy,tw-6);
     }
     pen.fillStyle=p.id===to?'#211a0f':'#fff9ec';pen.fillText(p.label,cx,cy,tw-6);
   }
   canvas.turnPaper=surface;canvas.turnKey=key;
 }
 c.setTransform(1,0,0,1,0,0);c.drawImage(canvas.turnPaper,0,0);
 canvas.turnSpots=many?many.map(r=>{const a=at(r.from),b=at(r.to);return {from:r.from,to:r.to,ax:a.x,ay:a.y,bx:b.x,by:b.y};}):null;
 if(progress<1&&from!==to){
   c.setTransform(dpi,0,0,dpi,0,0);
   const u=start.x+(end.x-start.x)*progress,v=start.y+(end.y-start.y)*progress;
   c.beginPath();c.arc(u,v,6,0,Math.PI*2);c.fillStyle='#ffeda3';c.fill();c.lineWidth=2;c.strokeStyle='#472b17';c.stroke();
 }
};
// Non-kingdom sides still need names in all seven scripts.
W.earlySides={
 court:{id:'court',emblem:'漢',color:'#be5050',name:{zh:'Han court',hangul:'한(漢) 조정',ko:'Han jojeong',hanja:'漢廷',hanzi:'汉廷',kanji:'漢朝',ja:'Kan chō'}},
 yuan:{id:'yuan',emblem:'袁',color:'#c89842',name:{zh:'Yuan Shao',hangul:'원소(袁紹)',ko:'Won So',hanja:'袁紹',hanzi:'袁绍',kanji:'袁紹',ja:'En Shō'}},
 rebels:{id:'rebels',emblem:'黃',color:'#ca9a41',name:{zh:'Yellow Turbans',hangul:'황건군',ko:'Hwanggeongun',hanja:'黃巾軍',hanzi:'黄巾军',kanji:'黄巾軍',ja:'Kōkingun'}}
};
W.historicalCampaign=function(){
 const K=W.ui==='ko',word=(en,ko)=>K?ko:en;
 const g=new W.Game(W.scenarios['three-kingdoms'],'shu',null,()=>.5,'208');
 g.s.year0=184;
 Object.assign(g.F,W.earlySides,{jin:{id:'jin',color:'#ba82c8',name:{zh:'Jin',hangul:'진(晉)',ko:'Jin',hanja:'晉',hanzi:'晋',kanji:'晋',ja:'Shin'}}});
 const held=Object.fromEntries(g.ids.map(id=>[id,'free']));
 const series=turns.map(([year,chapter,move,en,ko,detail,text,changes=''],i)=>{
   const [from,to=from]=move.split(' ');
   for(const order of changes.split(' ').filter(Boolean)){
     if(order.startsWith('@')){
       const start=W.startOf(g.scn,order.slice(1));
       for(const id of g.ids)held[id]=W.ownerAt(g.scn,start,g.P[id]);
     }else if(order.includes('>')){
       const [a,b]=order.split('>');for(const id of g.ids)if(a==='*'||held[id]===a)held[id]=b;
     }else{
       const [owner,ids]=order.split(':');for(const id of ids.split(','))held[id]=owner;
     }
   }
   const id=chapter===41?15:chapter===42?16:year+'-'+chapter+'-'+to;
   return {year,chapter,id,from,to,title:word(en,ko),line:word(detail,text),owners:{...held}};
 });
 let current;
 function seek(n){
   current=series[n];g.s.turn=4*(current.year-184);
   for(const id of g.ids)g.s.prov[id].owner=current.owners[id];
 }
 function paint(canvas,wide=false,progress=1){
   W.turnMap(canvas,g,current.from,current.to,wide,progress);
 }
 function route(){return [...new Set([current.from,current.to])].map(id=>location(g,id).label).join(' → ');}
 seek(0);return {K,word,series,game:g,seek,paint,route};
};
})(window.WARFARE);
