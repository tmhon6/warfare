/* Illustrations made for the cast index. Reuse named plates only for their
   own subjects. Supporting characters have a stable original ink design. */
(function(W){
'use strict';
const asName=([zh,hangul,hanja,hanzi,kanji,ko,ja])=>({zh,hangul,hanja,hanzi,kanji,ko,ja,...W.namesake(hanja,zh)});
// Resolve references in the extra biographies and affiliations with the same
// forms as the cast index. Replace once, so a surname inside a name stays intact.
const labels=new Map();
for(const [,forms] of W.castIndex){
 const n=asName(forms);
 // In Guan Xing's note the rival is Zhang Fei's son, not the rebel 張寶.
 if(!labels.has(n.zh)||n.hanja==='張苞')labels.set(n.zh,n);
 if(!labels.has(n.hangul))labels.set(n.hangul,n);
}
for(const [zh,hangul,hanja,ko,ja,hanzi,kanji] of [
 ['Huang Yueying','황월영','黃月英','Hwang Woryeong','Kō Getsuei','黄月英','黄月英'],
 ['Emperor Xian','헌제','獻帝','Heonje','Kentei','献帝','献帝'],
 ['Fallen Phoenix Slope','낙봉파','落鳳坡','Nakbongpa','Rakuhōha','落凤坡'],
 ['Boma','백마','白馬','Baengma','Hakuba','白马'],
 ['Maicheng','맥성','麥城','Maekseong','Bakujō','麦城','麦城'],
 ['Jing','형주','荊州','Hyeongju','Keishū','荆州'],
 ['Yizhou','익주','益州','Ikju','Ekishū'],
 ['Hulao','호로관','虎牢關','Horogwan','Korōkan','虎牢关','虎牢関'],
 ['Ruxu','유수','濡須','Yusu','Jushu','濡须'],
 ['Chencang','진창','陳倉','Jinchang','Chinsō','陈仓'],
 ['Qiao','교씨','喬','Gyo','Kyō','乔'],
 ['Sun','손씨','孫','Son','Son','孙']
]){
 const n={zh,hangul,hanja,ko,ja,hanzi:hanzi||hanja,kanji:kanji||hanja,...W.namesake(hanja,zh)};
 labels.set(zh,n);labels.set(hangul,n);
}
W.profileTag=key=>{
 const n=labels.get(key)||W.bookForm(key);
 return !n?key:['魏','蜀','吳'].includes(n.hanja)?W.kingdomName(n):W.nm(n);
};
const refs=[
 'Lü Bu','Dong Zhuo','Liu Bei','Guan Yu','Cao Cao','Sun Ce','Zhou Yu','Huang Chengyan',
 'Zhuge Liang','Zhao Yun','Ma Chao','Yan Liang','Zhang Bao','Zhang Fei','Yuan Shao',
 'Huang Yueying','Emperor Xian','Fallen Phoenix Slope','Boma','Maicheng','Sun','Qiao'
].flatMap(key=>[key,labels.get(key)?.hangul]).filter(Boolean);
refs.push('Wuchao','오소','Jing Province','형주','Changban','장판','Red Cliffs','적벽','Wu','오나라');
const mentions=new RegExp(refs.sort((a,b)=>b.length-a.length).map(x=>/^[A-Z]/.test(x)?'\\b'+x+'\\b':x).join('|'),'gu');
W.profileText=(text,g)=>!g.id.startsWith('novel-')?text:text.replace(mentions,key=>{
 if(key==='백마'&&g.name.hanja==='公孫瓚')return key;
 if(key==='오나라')return W.profileTag('Wu')+'나라';
 return W.profileTag(key);
});
W.castProfiles=base=>{
 const players=new Map(base.map(g=>[g.name.hanja,g]));
 const all=base.map(g=>({...g}));
 const used=new Map(all.map(g=>[g.id,g]));
 for(const [code,forms,courtesy,chapters,tier,art,type,alias,tag,family] of W.castIndex){
  const name=asName(forms),key=name.hanja,old=players.get(key);
  const g=old?used.get(old.id):{name,id:'novel-'+code,story:true};
  Object.assign(g,{code,chapters,tier,art,type,alias,tag,family,courtesy:courtesy.length?asName(courtesy):null});
  if(!old){
   const row=W.castNotes[key];
   if(row)g.bio={en:row[1],ko:row[2]};
   all.push(g);
  }
 }
 return all;
};
function ink(g){
 let state=Math.imul(g.code+803,2654435761)>>>0;
 const rand=n=>((state=Math.imul(state,1664525)+1013904223>>>0)>>>8)%n;
 const pick=a=>a[rand(a.length)];
 const black='#211d22',gold='#d3a057',cream='#ffe6b6';
 const robe=pick(['#884134','#364e66','#315658','#704254','#5a4b38','#392f43','#3f536e','#803637','#5a6648']);
 const wash=pick(['#a8432c','#296474','#364873','#776438','#672f46','#302932']);
 const paper=pick(['#e9cd99','#dbc09b','#d1ba9e','#e5ccb1','#d4c6a9']),skin=pick(['#edb97f','#e4ab7a','#efc096','#f3c899','#dea372','#ffce9e']);
 const female=g.type==='F',elder=g.type==='M'||!female&&rand(6)===0,helmet=g.type==='G'||g.type==='N'&&rand(3)===0;
 const hair=elder?'#d8c7ae':pick(['#211e22','#322829','#1f1d23','#312728']);
 const beard=!female&&(elder||rand(4)>0),paint=helmet&&rand(3)!==0,cap=rand(4);
 const w=female?26+rand(4):26+rand(9),jaw=female?15:15+rand(12),chin=78+rand(9),rise=rand(7)-2,smile=rand(8)-4;
 const brow=rand(6)-2,eye=43+rand(4),turn=rand(9)-4,tilt=rand(15)-7;
 const P=(d,f=black,s=black,k=1.25)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+k+'"/>';
 const E=(x,y,a,b,f,s=black,k=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+k+'"/>';
 const pair=f=>[1,-1].map(d=>'<g transform="scale('+d+' 1)">'+f(d)+'</g>').join('');
 const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
 '<rect width="100" height="100" fill="'+paper+'"/>'+E(rand(2)?86:15,29+rand(28),34,34,wash,'none')+
 '<g opacity=".3">'+many(12,i=>P('M0 '+(100-i*5)+'l100 -42','none',cream,.7))+'</g>'+
 '<g transform="translate('+(48+rand(6))+' 0) rotate('+tilt+' 0 49)">'+
 P('M-34 83Q-52 18 -14 7Q5 -4 30 13Q43 23 37 89Z',hair)+
 P('M-13 60L-18 79L-56 91L-66 120H68L54 93L18 77L13 61',skin)+
 P('M-20 71L12 96L-20 119L-68 120L-58 85Z',robe)+P('M19 69L-17 107H72L51 84Z',robe)+
 P('M-27 74L2 99M29 75L-5 111','none',cream,4)+P('M-36 79L-8 102M36 78L7 111','none',gold,2)+
 pair(()=>E(w-1,53,6,11,skin))+
 P('M0 12Q'+(w+8)+' 9 '+w+' 48L'+(w-2)+' 61L'+jaw+' '+(chin-8)+'Q0 '+(chin+9)+' '+(-jaw)+' '+(chin-8)+'L'+(2-w)+' 60L'+(-w)+' 43Q'+(-w-4)+' 13 0 12Z',skin,black,2)+
 P('M'+(-w)+' 30Q-8 22 28 34L5 34L-4 43L-14 42L-23 50L-16 62L-21 67L'+(2-w)+' 59Z','#a45538','none')+
 P('M1 41L-5 58L2 62L7 60L0 58Z','#be674a','none');
 if(paint)s+=pair(()=>P('M1 32Q19 41 31 25Q25 42 10 43L23 46Q12 50 30 54L17 66Q20 53 7 48Z',wash,'none')+P('M9 33Q25 29 26 20L17 26Z',cream,'none'));
 s+='<g transform="translate('+turn+' 0)">'+pair(d=>{
   const a=eye+d*.7;
   return P('M4 '+a+' Q13 '+(a-rise-6)+' 23 '+(a-rise)+' Q13 '+(a+5)+' 4 '+a+'Z','#fff6de')+
    E(12-d*2,a-1,2.75,2.75,black)+E(12-d*2,a-2,.72,.72,'#fff','none')+
    P('M3 '+(a-4)+' Q10 '+(a-8-brow)+' 26 '+(a-9-rise-brow)+' Q20 '+(a-6-rise)+' 4 '+(a-1)+'Z',hair,black,female?.8:1.7)+
    P('M6 '+a+'L25 '+(a-rise-1)+'M9 '+(a+5)+'l11 -2','none',black,.8)+
    many(6,i=>P('M'+(16+i*1.7)+' 52l-4 '+(2+i%3),'none','#754032',.45))+
    (elder?P('M8 58q7 3 10 14M6 31l14 -2','none','#80533e',.8):'');
  })+P('M1 46L-3 57L2 60L6 59','none',black,1.25)+
  P('M-10 67Q-1 '+(66+smile)+' 10 66Q0 '+(70+smile)+' -10 67',female?'#b7392f':'#954933',female?'#812d22':black,.9)+
  P('M-3 72l6 -1','none','#995133',.8);
 if(beard){
  const width=6+rand(14),len=11+rand(26),curl=rand(18);
  s+=P('M-'+width+' 72Q-1 77 '+width+' 72Q'+width+' 92 '+(curl-7)+' '+(78+len)+'Q-'+(width+6)+' 90 -'+width+' 72',hair)+
   pair(()=>P('M0 62Q7 58 14 65Q18 69 26 '+(59+curl)+'Q14 74 8 66L0 65Z',hair)+many(4,i=>P('M'+(1+i*2)+' 79l'+(i-4)+' '+(5+i),'none',elder?'#897667':'#847262',.6)));
 }
 s+='</g>';
 if(female){
  s+=pair(()=>E(33,60,1.8,5,gold))+P('M-32 55Q-44 16 -9 8Q35 1 34 43Q10 32 6 18Q-7 42 -24 34L-31 55',hair)+
   P('M-31 27Q-13 22 2 11M12 10Q23 21 33 32','none','#957767',1.25)+E(8,7,19,11,hair)+
   P('M-26 22L36 5','none',gold,2.5)+many(6,i=>E(-24+7*Math.cos(i*1.047),18+7*Math.sin(i*1.047),5,5,i%2?cream:wash))+E(-24,18,4,4,gold);
 }else if(helmet){
  s+=pair(()=>P('M28 22L40 18L44 59L32 69L31 42Z',robe)+many(6,i=>P('M33 '+(28+i*6)+'l8 -6','none',gold,1)))+
   P('M-40 33Q-27 -17 0 -7Q29 -13 40 33L27 29Q0 19 -27 30Z',cap%2?robe:'#554c47')+
   pair(()=>P('M0 27Q10 14 40 20L29 34Q14 26 0 32Z',gold)+P('M4 24Q6 9 21 0L11 18Z',cream)+many(4,i=>E(8+5*i,24-i*.25,1.4,1.4,black)))+
   P('M0 5L9 19L0 35L-9 19Z',gold)+E(0,20,4,7,wash);
 }else{
  s+=cap===0?P('M-36 21Q-44 -1 0 9L34 2L38 34Q0 19 -35 36Z',robe)+P('M-32 24Q-12 12 30 15M-14 26L25 18','none',cream,1.5):
    P('M-32 29L-'+(26+cap*4)+' -10H'+(24+cap*5)+'L33 28Q0 20 -32 29Z',cap===2?robe:black)+
    many(5,i=>P('M'+(i*10-20)+' 0L'+(i*9-18)+' 19','none',gold,.8))+
    P('M-33 22Q0 14 33 22L32 32Q0 23 -32 32Z',robe)+P('M-32 24Q0 16 32 24','none',gold,1.8)+
    P('M0 12L8 21L0 29L-8 21Z',gold)+E(0,21,3,3,wash);
 }
 return s+'</g></svg>';
}
W.castFace=g=>g.art>=0?'<i class="maskArt storyPrint '+(g.art<25?'firstPrint':'lastPrint')+'" aria-hidden="true" style="--mx:'+(g.art%5*25)+'%;--my:'+(Math.floor(g.art%25/5)*25)+'%"></i>':
 '<i class="maskArt engraved" aria-hidden="true">'+ink(g)+'</i>';
})(window.WARFARE);
