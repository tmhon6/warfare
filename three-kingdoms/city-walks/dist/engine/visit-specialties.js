// Craft and fishing are optional. One traveling seal and three fish prints
// span both towns and all seasons. Opening a shop never changes a save.
(function(W){
'use strict';
const ink='#ad301e',paper='#fff1cc';
const fishNames=['Golden carp','Silver bream','Jade perch'];
const emblems=['Crane','Hare','Tiger'];
const cuts=['Red lines','White lines'],edges=['Double rim','Corner knots','Pearls'];
const valid=n=>Number.isInteger(n)&&n>=0&&n<18;
const kept=book=>(book.keepsakes?.fish|0)&7;
const current=book=>valid(book.keepsakes?.stamp)?book.keepsakes.stamp:null;
const count=mask=>(mask&1)+(mask>>1&1)+(mask>>2&1);

// Cut strokes and uncut ground share the same paths in both printing styles.
const designs=[
  '<path d="M53 43Q47 33 51 24T63 21L76 23L64 26Q56 24 57 30L65 43Q73 58 56 64L36 63L21 71L32 56Q38 48 53 43ZM43 61L41 77H34M55 64L61 76H69"/><path d="M55 50Q28 53 24 26L33 34L33 25L41 35L42 24L50 39M36 59L25 62M42 54L30 47"/><circle cx="60" cy="22" r="2" fill="currentColor" stroke="none"/>',
  '<path d="M38 43Q13 44 25 65L21 74H47Q47 69 42 67L59 63L67 74H77Q78 70 72 68L64 55Q82 52 74 42L65 36Q59 19 44 21L52 35Q32 18 22 25L48 44M43 67Q54 57 40 52L34 57M22 61Q14 54 21 50M55 45L49 53M63 44H65"/> <path d="M76 34A7 7 0 1 1 70 22Q68 31 76 34Z"/>',
  '<path d="M30 43L24 27Q33 20 42 31H58Q67 20 76 27L70 43L75 54Q69 76 50 77Q31 76 25 54ZM37 37H63M50 31V43M41 43H59M34 49L41 53M66 49L59 53M45 56H55L50 61ZM50 61Q46 69 39 64M50 61Q54 69 61 64M25 52L36 58M75 52L64 58M30 63L36 62M70 63L64 62"/>'
];
function stamp(n){
  const shape=n%3,frame=Math.floor(n/3)%3,reverse=n>=9;
  const rim=frame===0?'<rect x="11" y="11" width="78" height="78" rx="5" stroke-width="2.4"/>':
    frame===1?[0,90,180,270].map(a=>'<path transform="rotate('+a+' 50 50)" d="M30 11H11V24H17V17H22" stroke-width="3.1"/>').join(''):
    '<rect x="11" y="11" width="78" height="78" rx="6" stroke-dasharray=".2 6.8" stroke-width="4"/>';
  return '<svg class="carving" viewBox="0 0 100 100" role="img" aria-label="'+emblems[shape]+' seal">'+
    '<rect x="2" y="2" width="96" height="96" rx="8" fill="'+(reverse?ink:paper)+'" stroke="'+ink+'" stroke-width="4"/>'+
    '<g color="'+(reverse?paper:ink)+'" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round">'+rim+designs[shape]+'</g></svg>';
}
function fish(i,print=false){
  const [back,belly,fin]=print?['#224a4a','#fff0ce','#44756d']:
    [['#ba4219','#ffda71','#f18b24'],['#496583','#f7f3d0','#9fd2ce'],['#144442','#aad583','#2fa792']][i];
  return '<g transform="scale('+(i===1?'.89 1.22':i===2?'1.07 .92':'1 1')+')" stroke="#1e3938" stroke-width="1.4" stroke-linejoin="round">'+
    '<path fill="'+fin+'" d="M-22 -3Q-33 -17 -44 -14Q-32 -3 -45 16L-21 4M-19 -6Q-10 -22 10 -14L17 -6M-13 8L-6 19L0 10"/>'+
    '<path fill="'+belly+'" d="M-26 -3C-15 -10 8 -23 30 -3L33 2Q9 22 -26 4Z"/>'+
    '<path fill="'+back+'" stroke="none" d="M-26 -3C-15 -10 8 -23 30 -3Q11 -7 -5 0Q-16 3 -26 -3Z"/>'+
    '<path fill="'+fin+'" d="M10 4L-3 14L0 7ZM10 -9Q7 1 13 9"/>'+
    '<circle cx="21" cy="-3" r="3.4" fill="#fff4bf"/><circle cx="22" cy="-3" r="1.6" fill="#162021"/>'+
    '<path fill="none" d="M32 2L26 3M-17 -1Q-12 6 -9 -1Q-5 6 -1 -2Q4 5 7 -3" stroke="'+back+'"/>'+
    (i===0?'<path d="M29 3Q38 8 41 5M27 4Q32 11 39 10" fill="none"/>':i===2?'<path d="M-17 -5L-13 3M-7 -10L-3 1M3 -12L6 -4" stroke-width="3"/>':'')+'</g>';
}
function impression(i,n){
  return '<div class="impression"><svg viewBox="0 0 116 62" aria-hidden="true"><g transform="translate(56 33) rotate(-10) scale(1.14)">'+fish(i,true)+'</g></svg>'+
    (n===null?'':stamp(n))+'<span>'+fishNames[i]+'</span></div>';
}
W.travelPrints=function(book){
  const n=current(book),mask=kept(book);
  if(n===null&&!mask)return '';
  return '<section class="prints"><strong>Travel prints</strong><div class="proofs">'+
    (n===null?'':'<div class="sealProof">'+stamp(n)+'<span>'+emblems[n%3]+' · Luoyang</span></div>')+
    fishNames.map((_,i)=>mask&(1<<i)?impression(i,n):'').join('')+'</div>'+
    (!mask?'Fish at Xiangyang’s bridge to use your seal.':n===null?'Make a seal in Luoyang to sign your prints.':'Signed with your Luoyang seal.')+'</section>';
};
const option=(label,run,primary=false)=>({label,run,primary});
function water(i){
  return '<svg class="pool" viewBox="0 0 344 176" aria-label="A '+fishNames[i].toLowerCase()+' swimming towards a round net" role="img">'+
    '<defs><linearGradient id="current" x1="0" x2=".15" y1="0" y2="1"><stop stop-color="#356562"/><stop offset=".46" stop-color="#187675"/><stop offset="1" stop-color="#142f3a"/></linearGradient></defs>'+
    '<rect width="344" height="176" fill="url(#current)"/>'+
    '<path fill="#254e4e" d="M0 0H344V52L228 19L171 39L70 16L30 29L0 19Z"/>'+
    '<g stroke="#a5d5b8" stroke-width="1.4" fill="none" opacity=".58">'+
    Array.from({length:16},(_,j)=>'<path d="M'+(j*107%340-27)+' '+(18+j*53%145)+'q18 -5 32 0t39 0"/>').join('')+'</g>'+
    '<g fill="#072a32" opacity=".78"><path d="M0 75L14 63L34 83L1 94ZM344 115L322 125L302 113L322 104L344 111Z"/></g>'+
    '<path fill="none" stroke="#83ac81" stroke-width="3" d="M-1 0Q32 24 72 7M18 0Q26 41 78 43M24 0Q55 15 51 38"/>'+
    '<path fill="#b5ce82" d="M12 1Q26 40 65 44Q33 30 12 1M40 12Q47 31 72 26ZM33 32Q39 68 61 61ZM60 10Q87 31 103 16Z"/>'+
    '<g fill="#6c9964" stroke="#a8c985" stroke-width="1.5"><path d="M272 143a19 11 -6 1 1 2 5l19 -6Z"/><path d="M312 128a24 15 0 1 1 2 6l21 -7Z"/></g>'+
    '<path fill="#ffd6c3" d="M298 138Q285 135 281 122L294 126Q294 116 299 112L305 126L316 120Q314 135 298 138Z"/>'+
    '<path stroke="#d39954" stroke-width="7" d="M210 178L189 127"/><circle fill="#09272f" fill-opacity=".3" cx="172" cy="89" r="43"/>'+
    '<g opacity=".33" stroke="#d3f8db" fill="none">'+[-2,-1,0,1,2].map(j=>'<path d="M'+(172+j*13)+' 59v60M142 '+(89+j*13)+'h60"/>').join('')+'</g>'+
    '<g data-swimmer="" transform="translate(54 89)">'+fish(i)+'</g><circle data-hoop="" cx="172" cy="89" r="43" fill="none" stroke="#ffe9a0" stroke-width="4"/>'+
    '<path d="M167 35l5 6 5 -6M167 143l5 -6 5 6" fill="none" stroke="#ffe9a0" stroke-width="3"/></svg>';
}
W.visitSpecialty=function({book,river,season,save,close,show,journal,reduced}){
  const record=fields=>{book.keepsakes={...book.keepsakes,...fields};save()};
  const back=option('Keep walking',close),album=option('Journal',journal);
  function carver(value=current(book)??0){
    const motif=value%3,frame=Math.floor(value/3)%3,cut=Math.floor(value/9);
    const print=()=>{
      record({stamp:value});
      show({title:'Your '+emblems[motif].toLowerCase()+' seal',body:kept(book)?
        'The carver lifts the block. Your mark now sits beside every fish print from the Han River.':
        'You tuck the seal into your sleeve. Catch a fish in Xiangyang and your mark will appear on its print.',
        markup:W.travelPrints(book),actions:[album,option('Carve another',()=>carver()),back]});
    };
    const swap=(list,index,step)=>option(list[index]+'  ›',()=>carver(value+((index+1)%list.length-index)*step));
    show({title:'The seal carver',body:'“Choose the figure, rim and cut. I’ll grind the red ink.” Tap a choice to change it, then press your seal.',
      markup:'<div class="sealDesk"><div class="trialSeal">'+stamp(value)+'</div></div>',
      actions:[swap(emblems,motif,1),swap(edges,frame,3),swap(cuts,cut,9),option('Ink & press',print,true),back]});
  }
  function fishAtBridge(i,manual=reduced,pos=0,miss=false){
    const mask=kept(book),period=[5200,4300,3700][i],name=fishNames[i];
    let phase=pos;
    const catchFish=()=>{
      if(Math.abs(phase-.5)>.139)return fishAtBridge(i,manual,0,true);
      const first=!(mask&(1<<i));
      record({fish:mask|(1<<i)});
      const next=[1,2,3].map(j=>(i+j)%3).find(k=>!(kept(book)&(1<<k)))??(i+1)%3;
      show({title:first?name+' · New print':name+' · Released',body:'The fisher brushes a likeness onto paper and slips the fish back into the river. '+
        (count(kept(book))===3?'All three prints are yours.':count(kept(book))+' of 3 river prints collected.'),
        markup:W.travelPrints(book),actions:[option('Keep fishing',()=>fishAtBridge(next,manual),true),album,back]});
    };
    show({title:'Fish the Han',body:(miss?'It slipped away. ':'')+(manual?'Move the fish into the hoop, then lift the net.':'Lift the net when the fish is in the hoop. Choose step mode to play at your own pace.'),
      markup:water(i)+'<div class="catchLabel"><strong>'+name+'</strong><span>'+count(mask)+' / 3 prints</span></div>',
      actions:[option('Lift net',catchFish,true),manual?option('Move fish',()=>fishAtBridge(i,true,phase>=1?0:phase+.125)):option('Step mode',()=>fishAtBridge(i,true)),
        option('Next fish',()=>fishAtBridge((i+1)%3,manual)),manual?option('Auto swim',()=>fishAtBridge(i,false)):back,...(manual?[back]:[])],
      mount(panel){
        const swimmer=panel.querySelector('[data-swimmer]'),hoop=panel.querySelector('[data-hoop]');
        if(!swimmer||!hoop)return;
        let start;
        function draw(ms){
          if(!swimmer.isConnected||!panel.open)return;
          if(!manual){
            start??=ms;
            const t=((ms-start)%period)/period;
            phase=t<.5?2*t:2-2*t;
          }
          const x=45+254*phase,y=89+10*Math.sin(phase*2*Math.PI);
          const flip=manual||(ms-start)%period<period/2?1:-1;
          swimmer.setAttribute('transform','translate('+x+' '+y+') scale('+flip+' 1)');
          hoop.setAttribute('stroke',Math.abs(phase-.5)<=.139?'#faffef':'#ffe9a0');
          if(!manual)requestAnimationFrame(draw);
        }
        if(manual)draw(0);else requestAnimationFrame(draw);
      }});
  }
  if(!river)return carver();
  const order=[season%3,(season+1)%3,(season+2)%3];
  fishAtBridge(order.find(i=>!(kept(book)&(1<<i)))??order[0]);
};
})(window.WARFARE);
