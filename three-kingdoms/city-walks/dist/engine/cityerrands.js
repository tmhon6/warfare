// Two short street errands. Only plain data lives in the caller's save.
// All routes and scores are deterministic within one visit, even after reload.
(function(W){
  'use strict';
  const ferry=[
    ['The seed ferry','A spring flood scattered the seed stores.',[0,0],[2]],
    ['The high-water run','The Han is rising. The ferry has one crossing left.',[1,0],[2]],
    ['The lantern supper','The harvest feast is tonight. The ferry cook is still waiting.',[0,0],[0,1]],
    ['A fire for the watch','The river is icing over. The night watch needs a fire.',[2],[1,1]]
  ];
  const tunes=[
    ['Swallows at dawn',[1,2,1,0,1]],['Thunder over the palace',[0,0,2,1,0]],
    ['Geese flying south',[2,1,0,1,0]],['The first frost',[2,0,1,2,2]]
  ];
  const notes=['Low','Mid','High'],goods=['Rice','Herbs','Timber'],ports=['Reed Bank','West Jetty'];
  const ink='#1c1916',red='#a32a1c',teal='#315e56',brass='#946131';
  const art=[
    '<path d="M12 5h8l-2 5c8 7 11 16 1 17h-6C3 26 6 17 14 10zM12 10h8M16 14v10m0-5-3-3m3 6 3-3"/>',
    '<path d="M8 26 23 6M14 18C6 17 5 13 6 8c6 2 9 4 8 10ZM17 15c-3-6 1-10 8-11 0 6-2 10-8 11Zm-5 7c4-7 8-6 15-5-2 6-8 8-15 5Z"/>',
    '<path d="m4 17 17-11 6 4-17 11zM4 17v6l6 4 17-11v-6m-17 11v6m2-15 6 4v6m-4-11 6 4v5"/>'
  ];
  const svg=(drawing,height=28)=>`<svg aria-hidden="true" viewBox="0 0 32 32" width="${height}" height="${height}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">${drawing}</svg>`;
  const bell=i=>svg('<path d="M13 7V5a3 3 0 0 1 6 0v2M10 7h12l2 16 3 3H5l3-3zM9 20h14M11 12h10m-5 14v4m-2 0h4"/><path d="M13 15v2m3-2v2m3-2v2"/>',39-i*6);
  const action=(label,run,primary=false,disabled=false)=>({label,run,primary,disabled});
  const mark=(text,col=teal)=>`<div role="status" style="text-align:center;font-size:14px;line-height:1.35;color:${col};font-weight:bold;margin:7px 0">${text}</div>`;
  const row=html=>`<div style="display:flex;gap:6px;align-items:stretch;justify-content:center;margin:6px 0">${html}</div>`;
  const field=(html,bind)=>({
    markup:`<div data-errand style="color:${ink};line-height:1.28;margin:7px auto;max-width:420px">${html}</div>`,
    mount(panel){
      const root=panel.querySelector('[data-errand]');
      if(!root)return;
      for(const key of root.querySelectorAll('button[data-pick]'))key.onclick=ev=>{
        ev.preventDefault();ev.stopPropagation();
        if(!key.disabled&&root.contains(key))bind(Number(key.dataset.pick));
      };
    }
  });
  function key(index,icon,label,options={}){
    const {disabled=false,color=ink,span=1,name=label}=options;
    return `<button type="button" data-pick="${index}" aria-label="${name}" ${disabled?'disabled':''} style="box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;flex:${span} 1 0;min-width:0;min-height:48px;padding:5px 1px;gap:2px;border:1px solid ${color}88;border-radius:6px;background:#fffbec92;color:${color};opacity:${disabled?.47:1};font:600 14px/1.23 Georgia,serif;cursor:pointer;touch-action:manipulation">${icon}${label}</button>`;
  }

  // Tiny synthesized bronze and hide sounds. Each call starts with a user gesture.
  // The note names, lit keys and written score also work with sound off.
  let audio,ring=[];
  function play(sequence,drum=false){
    try{
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      if(!audio||audio.state==='closed')audio=new Context();
      if(audio.state==='suspended')audio.resume()?.catch(()=>{});
      const now=audio.currentTime;
      for(const gain of ring){
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(.00001,now,.009);
      }
      ring=[];
      sequence.forEach((note,j)=>{
        const start=now+.014+j*.44;
        const base=drum?100:[294,392,494][note];
        for(const [multiple,strength] of [[1,.093],[drum?1.6:2.04,.038],[drum?2.5:3.09,.014]]){
          const osc=audio.createOscillator(),gain=audio.createGain();
          osc.frequency.setValueAtTime(base*multiple,start);
          if(drum)osc.frequency.exponentialRampToValueAtTime(base*.51*multiple,start+.15);
          gain.gain.setValueAtTime(0,start);
          gain.gain.linearRampToValueAtTime(strength,start+.008);
          gain.gain.exponentialRampToValueAtTime(.00001,start+(drum?.44:1.28));
          osc.connect(gain);gain.connect(audio.destination);
          osc.start(start);osc.stop(start+(drum?.47:1.3));ring.push(gain);
        }
      });
    }catch(_){/* Quiet browsers still get every visual cue. */}
  }
  const slots=item=>item===2?2:1;
  const list=items=>goods.flatMap((name,i)=>{
    const n=items.filter(v=>v===i).length;
    return n?[(n>1?n+' × ':'')+name.toLowerCase()]:[];
  }).join(' + ');
  const missing=(wanted,have)=>{
    const left=wanted.slice();
    for(const item of have){const i=left.indexOf(item);if(i>=0)left.splice(i,1)}
    return left;
  };
  const song=melody=>melody.map(i=>notes[i]).join(' · ');
  // The captain's chart has three rows of five stops. The docks are 5 and 9.
  // Each season has a stranded skiff, spray and currents. Either fitting can
  // reach both docks AND the skiff in nine strokes, via different channels.
  const channels=[
    [2,[0,1,8,13],[3,4,6,11]],
    [1,[0,10,11,13],[3,4,6,14]],
    [3,[4,7,10,13],[0,1,11,14]],
    [2,[0,1,8,11],[4,7,10,14]]
  ];
  const neighbors=Array.from({length:15},(_,i)=>[i-5,i-1,i+1,i+5].filter(j=>
    j>=0&&j<15&&Math.abs(i%5-j%5)<=1));
  // Find a first move on the least costly route to all remaining stops.
  // Track which stops are still owed so that doubling back is legal.
  function pilot(at,left,stops,cost){
    const queue=Array.from({length:left+1},()=>[]),seen=new Set();
    queue[0].push({at,stops});
    for(let used=0;used<=left;used++)for(const p of queue[used]){
      if(!p.stops.length)return p.first;
      const key=p.at+'/'+p.stops.join(',');
      if(seen.has(key))continue;
      seen.add(key);
      for(const n of neighbors[p.at]){
        const next=used+cost(n);
        if(next<=left)queue[next].push({at:n,first:p.first??n,stops:p.stops.filter(i=>i!==n)});
      }
    }
  }
  // A painted river under transparent, finger-sized keys. Use an unbroken
  // vermilion line for the planned journey and dashed ink for open channels.
  function riverChart(path,skiff,cost,hint,replay=false,left=Infinity){
    const x=i=>30+60*(i%5),y=i=>30+60*Math.floor(i/5),here=path.at(-1);
    const land=i=>i===5?ports[0]:i===9?ports[1]:i===skiff?'Skiff':'';
    const boat=`<path fill="#653724" d="M-23 3Q-3 9 23 1L14 10H-15Z"/>
      <path d="M-3 5V-25L-14-23-3-20" fill="${red}"/><path d="M-2-18Q14-16 14 2L-2 4Z" fill="${red}"/>
      <path d="M-1-12L7-11M-1-6H11M-1 0L13-1M-18 14q6 2 12 0m8 0q7 2 14-1" stroke="#fff7db" stroke-width="1" fill="none"/>`;
    const skiffMark=`<g stroke="${ink}" stroke-width="1.6" fill="none">
      <path d="M-9-1l-3-13 10 10m7 2v-9m-6-4 6 7 6-7"/><circle cx="5" cy="-14" r="2.3" fill="${ink}"/>
      <path d="M-18-4Q0 1 19-5L13 2H-11Z" fill="#bb905a"/></g>
      <path d="M-19 5q6-3 12 0t12 0t12 0" stroke="#fffbe7" fill="none" stroke-width="2"/>`;
    const scarlet='#bd251d',green='#007248',paper='#fff9df',navy='#16333f';
    let marks='',buttons='';
    neighbors.forEach((_,i)=>{
      const name=land(i),visited=!replay&&path.includes(i),aboard=i===here&&!replay;
      const near=!replay&&neighbors[here].includes(i),move=near&&cost(i)<=left;
      const label=aboard?'Ferry':name||'Water';
      const spoken=(i===hint?'Suggested stop, ':'')+(move?'Can row here, ':'')+label+', row '+(1+Math.floor(i/5))+', column '+(1+i%5)+(visited&&name?', visited':'')+(aboard?'':', '+cost(i)+' stroke'+(cost(i)>1?'s':''));
      buttons+=`<button type="button" data-pick="${i}" aria-label="${spoken}" style="position:absolute;left:${i%5*20}%;top:${Math.floor(i/5)*100/3}%;width:20%;height:33.34%;min-height:0;padding:0;background:none;border:none"></button>`;
      marks+=`<g transform="translate(${x(i)} ${y(i)})">`;
      if(aboard){
        marks+=`<g data-ferry="here"><rect x="-26" y="-26" width="52" height="53" rx="9" fill="${scarlet}" stroke="${paper}" stroke-width="3"/>
          <path fill="white" d="M-3-21V0H-17ZM0-18Q12-15 15-1H0ZM-19 2H19L12 8H-12Z"/>
          <text y="22" fill="white" font-size="12.5">Ferry</text></g>`;
      }else{
        if(move){
          marks+=`<g data-ferry="move"><circle r="24" fill="${green}" stroke="${navy}" stroke-width="1.5"/><circle r="21.7" stroke="${paper}" stroke-width="2" fill="none"/></g>`;
        }
        if(name){
          const caption=visited?(i===skiff?'✓ Safe':'✓ Sent'):i===skiff?'Skiff':i===5?'Reeds':'Jetty';
          marks+=`<g transform="translate(0 -5) scale(.84)"><circle r="20" fill="${paper}" stroke="${move?green:navy}" stroke-width="${move?3:1.6}"/>`;
          marks+=i===skiff?skiffMark:
            `<path d="M-11 8V-6H11V8M-5 8V-3H5V8" stroke="${navy}" stroke-width="2.4" fill="#ffc25d"/><path d="M-17-8Q-8-8 0-16Q8-8 17-8L12-5H-12Z" fill="${navy}"/><path d="M-15 9H15M-10 12H10" stroke="${navy}" stroke-width="2"/>`;
          marks+=`</g><rect x="-26" y="9" width="52" height="18" rx="4" fill="${move?green:navy}" stroke="${paper}" stroke-width="1.5"/><text y="22.4" font-size="12.5" fill="white">${caption}</text>`;
          if(move)marks+=`<circle cx="-16" cy="-15" r="9" fill="${green}" stroke="white" stroke-width="1.5"/><text x="-16" y="-10" font-size="14" fill="white">${cost(i)}</text>`;
        }else if(move){
          marks+=`<text y="7.5" font-size="22" fill="white">${cost(i)}</text>`;
        }else if(cost(i)===2){
          marks+=`<circle r="12" fill="${paper}" stroke="${navy}" stroke-width="1.5"/><text y="5.3" font-size="16" fill="${navy}">2</text>`;
        }else marks+=`<circle r="5.5" fill="${visited?scarlet:'#486477'}" stroke="white" stroke-width="2"/>`;
        if(i===hint&&move)marks+=`<path data-ferry="hint" transform="translate(17 -17)" d="M0-11L3-4 11-3 5 2 7 10 0 6 -7 10 -5 2 -11-3 -3-4Z" fill="#ffd04c" stroke="#5b300c" stroke-width="1.6"/>`;
      }
      marks+='</g>';
    });
    const waves=Array.from({length:22},(_,i)=>`<path d="M${i*77%300} ${17+i*29%150}q7-3 14 0t13-1m-19 4h11"/>`).join('');
    return `<div data-river-chart style="position:relative;width:100%;max-width:340px;aspect-ratio:5/3;margin:auto;min-height:144px">
      <svg viewBox="0 0 300 180" preserveAspectRatio="none" aria-hidden="true" style="position:absolute;width:100%;height:100%;left:0;top:0;border-radius:7px">
        <rect width="300" height="180" fill="#c6e2ee"/>
        <path fill="#679cbe" opacity=".32" d="M-7 64Q70-16 138 37T304 27V85Q218 128 133 81T0 114Z"/>
        <path d="M0 46Q12 22 46 18L88 11 102 0H0ZM300 38L274 19 232 14 201 0H300ZM0 152L55 168 107 175 116 180H0ZM300 148Q288 168 212 180H300Z" fill="#d5bf89" stroke="#737d58"/>
        <path d="M0 31L10 7 18 15 35 3 46 8 67 0H0ZM245 0L262 12 274 6 300 28V0ZM0 161L20 170 33 165 58 180H0ZM248 180L278 166 281 171 300 158V180Z" fill="#526c55"/>
        <g fill="none" stroke="#fffade" opacity=".62">${waves}</g>
        <path d="M30 30H270M30 90H270M30 150H270M30 30V150M90 30V150M150 30V150M210 30V150M270 30V150" stroke="#3c5c73" stroke-width="1.5" stroke-dasharray="3 4" opacity=".72"/>
        <polyline class="route" points="${path.map(i=>x(i)+','+y(i)).join(' ')}" fill="none" stroke="${scarlet}" stroke-linejoin="round" stroke-width="4.5"/>
        <g font-family="system-ui,sans-serif" text-anchor="middle" font-weight="bold" stroke-linejoin="round">${marks}</g>
        ${replay?'<g class="voyage" stroke="'+ink+'" stroke-width="1.5">'+boat+'</g>':''}
      </svg>${replay?'':buttons}</div>`;
  }
  // One finished performance or crossing per city and season. Keep the
  // completed page when a new errand starts. Never store HTML or audio.
  function snapshot(s,river,season){
    if(!s.won)return null;
    const round=Math.max(0,s.round|0);
    if(!river){
      const notes=tunes[season][1].map(n=>(n+round)%3);
      return {score:s.reversed?notes.reverse():notes,echo:!!s.reversed,misses:s.misses|0};
    }
    return {chart:s.chart,channel:(season+round)%channels.length,oar:s.smith==='oar',cargo:s.cargo,kitten:!!s.traveler};
  }
  function readPage(s,river,season){
    const a=s?.page||snapshot(s||{},river,season);
    if(!a)return null;
    const valid=items=>Array.isArray(items)&&items.every(n=>[0,1,2].includes(n));
    if(!river)return valid(a.score)&&a.score.length===5?a:null;
    if(!Number.isInteger(a.channel)||!channels[a.channel]||!valid(a.cargo)||a.cargo.length>4)return null;
    const path=a.chart;
    if(!Array.isArray(path)||path.length>11||![5,9].every(n=>path.includes(n)))return null;
    return path.every((n,i)=>neighbors[i?path[i-1]:12].includes(n))?a:null;
  }
  W.readVisitPage=readPage;
  W.skiffAt=i=>channels[i][0];
  W.playVisitSignal=play;
  function bronzeStand(){
    const bells=notes.map((label,i)=>{
      const studs=[-1,0,1].map(j=>[24,33,42].map(y=>'<circle cx="'+(j*10)+'" cy="'+y+'" r="2.9" fill="#f6cf7d" stroke="#584121"/>').join('')).join('');
      return `<g transform="translate(${68+i*82} 40)">
        <g class="chime" data-tone="${i}">
          <g transform="scale(${1-i*.15})">
            <path d="M-6 10V-4Q0-12 6-4V9" fill="none" stroke="#935424" stroke-width="5"/>
            <path d="M-18 10Q0 4 18 10L26 64Q1 54-26 64Z" fill="url(#cast)" stroke="#53361d" stroke-width="2"/>
            <path d="M-18 14H18M-23 49H23M-24 54Q0 50 24 54" stroke="#ffda89" stroke-width="3" fill="none"/>
            ${studs}
          </g>
          <path class="strike" d="M-33 11l-10-8m12 21h-13m77-13 10-8M31 24h13" stroke="#ffde87" stroke-linecap="round" stroke-width="3"/>
        </g>
        <text y="88" text-anchor="middle" fill="#fff1cb" font-size="14" font-weight="bold">${label}</text></g>`;
    }).join('');
    return `<svg viewBox="0 0 300 148" aria-hidden="true">
      <defs><linearGradient id="cast"><stop stop-color="#58462e"/><stop offset=".3" stop-color="#ba9550"/><stop offset=".6" stop-color="#717b54"/><stop offset="1" stop-color="#343d35"/></linearGradient></defs>
      <rect width="300" height="148" rx="6" fill="#283032"/>
      <path d="M24 133V18M276 133V18M9 28H291" stroke="#9d4531" stroke-width="10"/>
      <path d="M24 133V18M276 133V18M9 30H291M17 133H31M269 133H283" stroke="#dfa24f" stroke-width="2"/>
      <path d="M9 16Q65 22 108 15T199 16T291 16" fill="none" stroke="#dfb163" stroke-width="3"/>${bells}</svg>`;
  }
  W.visitReplay=function({page:a,river,season,show,back,close}){
    const steps=river?[12,...a.chart]:a.score,last=steps.length-1;
    const [skiff,spray,current]=river?channels[a.channel]:[];
    const cost=n=>(a.oar?spray:current).includes(n)?2:1;
    const where=n=>n===5?ports[0]:n===9?ports[1]:n===skiff?'Skiff rescued':cost(n)===2?(a.oar?'Spray':'Current'):'Open water';
    const journey=river?[a.oar?'Spare oar':'Canvas cover',list(a.cargo),...(a.kitten?['Kitten aboard']:[])].join(' · '):
      (a.echo?'Reversed':'As written')+' · '+(a.misses?'Encore':'Five clear notes');
    const drawing=river?riverChart(steps,skiff,cost,null,true):bronzeStand();
    show({title:(river?ferry:tunes)[season][0],body:journey,
      markup:`<div class="recital">${drawing}
        <div class="sequence">${steps.map((n,i)=>`<span>${river?i||'⚑':notes[n]}</span>`).join('')}</div>
        <input type="range" aria-label="${river?'Ferry route':'Performance'}" min="0" max="${last}" step="1" value="0">
        <div role="status"></div>
        <div class="transport"><button type="button">Previous</button><button type="button">Play</button><button type="button">Next</button></div></div>`,
      actions:[action('Journal',back),action('Keep exploring',close)],mount(panel){
        const root=panel.querySelector('.recital');
        if(!root)return;
        const slider=root.querySelector('input'),caption=root.querySelector('[role=status]');
        const [prev,toggle,next]=root.querySelectorAll('button');
        const cells=root.querySelectorAll('.sequence span'),chimes=root.querySelectorAll('.chime');
        const boat=root.querySelector('.voyage'),course=root.querySelector('.route');
        const xy=n=>[30+n%5*60,30+Math.floor(n/5)*60];
        let at=0,timer=0;
        function stop(){clearTimeout(timer);timer=0;toggle.textContent=at===last?'Replay':'Play'}
        function seek(i,sound){
          at=i;slider.value=i;
          const n=steps[i];
          cells.forEach((cell,j)=>cell.classList.toggle('current',j===i));
          prev.disabled=i===0;next.disabled=i===last;
          if(river){
            const [x,y]=xy(n);
            boat.style.transform='translate('+x+'px,'+y+'px)';
            course.setAttribute('points',steps.slice(0,i+1).map(k=>xy(k).join(',')).join(' '));
            const used=steps.slice(1,i+1).reduce((v,k)=>v+cost(k),0);
            caption.textContent=i?where(n)+' · '+used+(used===1?' stroke':' strokes')+(i===last?' · Done':''):'Cast off · '+(steps.includes(skiff)?'Skiff on route':'Two deliveries');
          }else{
            chimes.forEach((b,j)=>b.classList.toggle('ringing',j===n));
            caption.textContent='Note '+(i+1)+' of 5 · '+notes[n];
          }
          slider.setAttribute('aria-valuetext',caption.textContent);
          if(sound)play([river?0:n],river);
          if(i===last)stop();
        }
        function run(i){
          if(!root.isConnected||!panel.open||document.hidden){stop();return}
          seek(i,true);
          if(i<last){toggle.textContent='Pause';timer=setTimeout(()=>run(i+1),river?790:530)}
        }
        toggle.onclick=()=>timer?stop():run(at===last?0:at);
        slider.oninput=()=>{stop();seek(Number(slider.value),true)};
        prev.onclick=()=>{stop();seek(at-1,true)};
        next.onclick=()=>{stop();seek(at+1,true)};
        seek(0,false);
      }});
  };
  const logFields=['started','smith','shop','cargo','traveler','table','sent','chart','rescued','reversed','hits','hint','misses','won'];
  W.cityErrands=function({state:s,river,season,show,changed,done,close,lead=close,findTraveler=close}){
    const save=()=>{s.started=true;changed()};
    const leave=()=>{save();close()};
    const round=()=>Math.max(0,s.round|0);
    const title=()=>river?ferry[season][0]:tunes[season][0];
    const needs=()=>{
      if(Number.isInteger(s.manifest)&&ferry[s.manifest])return ferry[s.manifest].slice(2);
      const ports=ferry[season].slice(2).map(items=>items.map(i=>i===2?i:(i+Math.floor(round()/2))%2));
      return round()%2?ports.reverse():ports;
    };
    const tune=()=>tunes[season][1].map(i=>(i+round())%3);
    const score=()=>s.reversed?tune().reverse():tune();
    const cargo=()=>Array.isArray(s.cargo)?s.cargo.filter(i=>i===0||i===1||i===2):[];
    const aim=(role,label)=>({role,label});
    function goal(){
      if(s.won)return aim('magistrate','Play again at the gate');
      if(!s.started)return aim('magistrate','Meet the gate magistrate');
      if(!s.smith)return aim('second',river?'Choose gear at the smith':'Tune the smith’s bells');
      if(!s.shop)return aim('shop',river?'Pack at the grain shop':'Find the bookseller’s score');
      if(!s.table)return aim('table',river?'Plan at the war map':'Visit the palace court');
      return aim('instrument',river?'Sound the ferry drum':'Play the court bells');
    }
    function restart(){
      if(!s.page&&s.won)s.page=snapshot(s,river,season);
      const previous=list(needs().flat());
      for(const key of logFields)delete s[key];
      s.round=round()+1;
      if(river){
        s.manifest=(season+round())%4;
        if(list(needs().flat())===previous)s.manifest=(s.manifest+1)%4;
      }
      save();briefing();
    }
    function briefing(){
      const body=river?
        ferry[season][1]+' Choose gear from the smith. Pack four spaces at the grain shop, then take the boat plan to the war map.':
        'Our court musicians have lost the tune. Try the smith’s bells and collect the score at the bookshop. The palace is waiting for a performance.';
      show({title:title(),body,actions:[action('Guide me there',lead,true),action('A local tip',()=>{
        show({title:'A helpful stranger',body:river?
          'Look near the well at the crossroads. A traveler can help you row a little farther.':
          'A traveler east of the avenue will teach you a way to remember the notes. You can also read the score at the bells.',
          actions:[action('Find the traveler',findTraveler,true),action('Back to the street',close)]});
      })]});
    }
    function smith(){
      if(river){
        const choose=gear=>{
          if(gear!==s.smith){delete s.chart;delete s.rescued;s.table=false}
          s.smith=gear;play([0],true);leave();
        };
        show({title:'A gift from the smith',body:'Rough water takes two strokes. The spare oar cuts through currents in one. The canvas cover does the same for spray.'+
          (s.chart?.length?' Changing gear clears your route.':''),
          actions:[action('Take the spare oar',()=>choose('oar'),s.smith!=='cover'),action('Take the cover',()=>choose('cover'),s.smith==='cover')]});
        return;
      }
      const target=(season+round())%3;
      const strike=i=>{
        play([i]);
        const right=i===target;
        if(right){s.smith='tuned';save()}
        show({title:right?'The bronze rings clear':'Try another size',body:right?
          'That’s the '+notes[i].toLowerCase()+' bell. The smith wraps the mallet in a scrap of silk for your journey.':
          'That was the '+notes[i].toLowerCase()+' bell. '+(i>target?'Try a larger bell for a deeper sound.':'Try a smaller bell for a higher sound.'),
          actions:[right?action('Take the mallet',close,true):action('Try again',smith,true)]});
      };
      show({title:'Three bronze bells',body:'Strike the '+['lowest','middle','highest'][target]+' note. A larger bell has a deeper voice.',
        ...field(row(['Large','Medium','Small'].map((l,i)=>key(i,bell(i),l,{color:brass})).join('')),strike),actions:[]});
    }
    function traveler(){
      s.traveler=true;save();
      const body=river?'A dock kitten leaps aboard. Its owner offers to help row if you bring it home. You get one extra stroke on the war map.':
        'The traveler taps the beat on a saddlebag. At court you can follow a guiding light above each bell. Try the tune now.';
      show({title:river?'A tiny passenger':'A musician in disguise',body,
        ...(!river?{markup:mark(song(score()))}:{}),
        actions:[...(!river?[action('Hear the tune',()=>play(score()))]:[]),action('Continue',close,true)]});
    }
    function orders(){
      return needs().map((order,i)=>`<div style="font-size:14px;margin:3px"><strong>${ports[i]}</strong> · ${list(order)}</div>`).join('');
    }
    function load(){
      const items=cargo(),free=4-items.reduce((a,i)=>a+slots(i),0);
      const wanted=needs().flat(),more=missing(wanted,items),extra=missing(items,wanted);
      const holds=items.map((i,j)=>key(j,svg(art[i],22),goods[i],{color:teal,span:slots(i),name:'Unload '+goods[i]})).join('')+
        '<span style="flex:1 1 0;border:1px dashed #70512b7a;min-height:45px;border-radius:5px"></span>'.repeat(Math.max(0,free));
      const rack=goods.map((label,i)=>{
        const cost=i===2?'2 spaces':'1 space';
        return key(10+i,svg(art[i]),label+'<small>'+cost+'</small>',{color:brass,disabled:free<slots(i),name:'Load '+label+', '+cost});
      }).join('');
      const hint=extra.length?'Tap to unload extra '+list(extra)+'.':more.length?'Still needed · '+list(more):'Ready for both landings';
      function pick(k){
        if(k<10)items.splice(k,1);
        else if(slots(k-10)<=free)items.push(k-10);
        play([k<10?0:1],true);s.cargo=items;s.shop=false;s.table=false;save();load();
      }
      show({title:'Load the ferry',body:'Fit both orders in four spaces. Tap supplies to pack. Tap cargo below to take it back.'+
        (s.chart?.length?' Repacking keeps your chart. Approve it again after sealing.':''),
        ...field(orders()+row(rack)+row(holds)+mark(hint,extra.length?red:teal),pick),
        actions:[action('Seal the cargo',()=>{if(more.length||extra.length)return;s.shop=true;leave()},true,!!(more.length||extra.length))]});
    }
    function books(){
      const melody=tune();
      show({title:'The missing score',body:'The bookseller unrolls a strip of silk. Five notes stand between two ink swallows. You can read it again at court.',
        markup:mark(song(melody)),actions:[action('Hear it',()=>play(melody)),action('Take the score',()=>{s.shop=true;leave()},true)]});
    }
    function table(){
      if(!s.shop||!s.smith)return show({title:'A little preparation',body:goal().label+' first. You can return to this hall when you’re ready.',
        actions:[action('Back to the street',close,true)]});
      if(!river){
        const choose=reverse=>{
          if(!s.table||!!s.reversed!==reverse){s.hits=0;s.misses=0}
          s.reversed=reverse;s.table=true;save();play(score());close();
        };
        show({title:'An audience at court',body:'The court asks for '+title()+'. Play it as written or turn it into an echo by playing the notes backwards.'+
          (s.table&&(s.hits||s.misses)?' Your '+(s.reversed?'reversed':'original')+' arrangement is saved. Changing it resets the performance.':''),
          markup:mark(song(tune())),actions:[action('As written',()=>choose(false),true),action('Reverse the tune',()=>choose(true)),...myCall()]});
        return;
      }
      plan();
    }
    // Ledge discoveries belong to this season, independently of the
    // current errand. Finding one must not skip the gate briefing.
    function box(){
      const found=!!s.ledge;
      if(!river&&found)return compose();
      const knot=svg('<path d="M2 26Q3 11 11 19T24 12T30 6M5 19Q1 5 12 14T16 19M18 13Q14 1 25 7T26 13"/><circle cx="5" cy="25" r="2"/>',54);
      show({title:river?'The pilot’s cord':'Five bamboo slips',
        body:river?'A ferryman tied a knot for every turn past the shoals. At the war map, follow the cord to supply both docks and rescue the skiff.':
          'The watch keeps five blank slips for a new tune. Write a call for the palace bells and hear it again at court.',
        markup:row(river?knot:[0,1,2].map(bell).join('')),
        actions:[action(river?(found?'Keep the cord':'Take the cord'):'Write a tune',()=>{
          s.ledge=true;changed();if(river)close();else compose();
        },true),action('Leave the box',close)]});
    }
    const recorded=()=>Array.isArray(s.encore)&&s.encore.length===5&&s.encore.every(i=>[0,1,2].includes(i));
    function compose(draft=recorded()?s.encore.slice():[]){
      const full=draft.length===5;
      const slips=Array.from({length:5},(_,i)=>`<span style="flex:1;text-align:center;padding:9px 0;border-block:3px double #89643a;border-radius:3px;background:#e5c58b;font-weight:bold">${notes[draft[i]]||'·'}</span>`).join('');
      const keys=notes.map((n,i)=>key(i,bell(i),n,{color:teal,disabled:full})).join('');
      show({title:'A call for the watch',body:'Tap five notes. Save your call to play it on the palace bells this season.',
        ...field(row(slips)+row(keys)+mark(full?'Five slips filled':draft.length+' of 5 notes'),i=>{
          if(!full){play([i]);compose(draft.concat(i))}
        }),actions:[action('Undo',()=>compose(draft.slice(0,-1)),false,!draft.length),
          action('Hear it',()=>play(draft),false,!draft.length),
          action('Save call',()=>{if(full){s.encore=draft.slice();changed();play(draft);close()}},true,!full)]});
    }
    function myCall(){
      return !river&&recorded()?[action('Play my call',()=>{play(s.encore);show({
        title:'The watch answers',body:'Your call rolls from the palace to the south gate.',
        markup:mark(song(s.encore)),actions:[action('Hear again',()=>play(s.encore)),action('Change notes',()=>compose([])),action('Return',close,true)]
      })})]:[];
    }
    function plan(message='',hint){
      const [skiff,spray,current]=channels[(season+round())%channels.length];
      const oar=s.smith==='oar',cost=i=>(oar?spray:current).includes(i)?2:1;
      // Rebuild from saved moves so undo restores the crew and deliveries too.
      const path=[12];let left=9+(s.traveler?1:0)+(s.raised?1:0);
      if(Array.isArray(s.chart))for(const i of s.chart){
        if(!neighbors[path.at(-1)].includes(i)||cost(i)>left)break;
        path.push(i);left-=cost(i);
      }
      const here=path.at(-1),owed=[5,9].filter(i=>!path.includes(i));
      const rescued=path.includes(skiff),ready=!owed.length;
      const next=ready?undefined:pilot(here,left,owed,cost);
      const stuck=!ready&&next===undefined;
      function change(moves){
        s.chart=moves;s.table=false;delete s.rescued;save();plan();
      }
      function steer(i){
        if(!neighbors[here].includes(i))return plan('Choose a numbered circle beside the ferry. No diagonals.');
        if(cost(i)>left)return plan('Too few strokes. Undo once or start over.');
        play([i===skiff||owed.includes(i)?2:0],true);
        change(path.slice(1).concat(i));
      }
      // Replan from the actual ferry after every decision, including undo.
      const directionOf=step=>step>here?(step===here+1?'right':'down'):(step===here-1?'left':'up');
      let cord='';
      if(s.ledge&&!stuck&&!ready&&!message){
        const rescue=rescued?next:pilot(here,left,owed.concat(skiff),cost);
        hint=rescue??next;
        cord=rescue===undefined?'Skiff out of reach · Undo or row '+directionOf(next):'Pilot cord · Row '+directionOf(hint);
      }
      function suggest(){
        const rescue=rescued?undefined:pilot(here,left,owed.concat(skiff),cost);
        const step=rescue??next;
        const direction=directionOf(step);
        plan('★ Row '+direction+(rescue!==undefined?' to include the skiff.':' to reach the docks.'),step);
      }
      const status=ready?(rescued?'Both docks supplied. The crew is safe!':'Both docks supplied. Ready for the drum.'):
        stuck?'Too far to finish. Undo a move or start over.':
        (owed.length===2?'Reed Bank + West Jetty':owed[0]===5?'Next · Reed Bank':'Next · West Jetty')+(rescued?' · Crew saved':'');
      const header=`<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:3px;color:${ink};font-size:14px;margin:0 0 6px"><b>${left} stroke${left===1?'':'s'} left</b><span>${oar?'Oar · Spray':'Cover · Current'} costs 2</span></div>`;
      show({title:'The ferry route',body:'Move the red ferry to both docks. Tap a green circle to row. The number is its cost in strokes. Saving the skiff is optional.',
        ...field(header+riverChart(path,skiff,cost,hint,false,left)+mark(message||status,stuck?red:teal)+(cord?mark(cord):''),steer),
        actions:[action('Undo',()=>change(path.slice(1,-1)),false,path.length===1),
          action('Start over',()=>change([]),false,path.length===1),
          ready?action('Approve the route',()=>{s.table=true;s.rescued=rescued;leave()},true):
          action('Hint',suggest,false,stuck)]});
    }
    function finish(){
      if(s.won)return;
      s.won=true;s.page=snapshot(s,river,season);save();
      const outcome=river?
        'Reed Bank and West Jetty received '+list(cargo())+'. '+(s.smith==='oar'?'The extra oar brought the crew home before dusk.':'Every bundle arrived dry under its cover.')+(s.rescued?' The rescued sailors named their skiff after you.':'')+(s.traveler?' The kitten was promoted to captain.':''):
        'You played '+title()+(s.reversed?' in reverse':'')+'. '+(s.misses?'The court applauds your encore.':'Five clear notes. Even the gate guards bow.');
      done(outcome);
    }
    function concert(){
      const melody=score(),n=s.hits||0,guide=s.traveler||s.hint||s.misses>=2;
      const watch=s.raised&&!guide&&n<2;
      const track=melody.map((note,i)=>`<span style="font:bold 14px/32px Georgia,serif;flex:1;text-align:center;background:${i<n?teal:i===n?red:'#e9d6b2'};border-radius:4px;color:${i<=n?'#fff9e7':ink}">${i<n||guide||watch&&i===n?notes[note]:i===n?'?':'·'}</span>`).join('');
      const bars=notes.map((l,i)=>key(i,bell(i),l,{color:(guide||watch)&&melody[n]===i?red:brass})).join('');
      function hit(i){
        if(s.won||n!==(s.hits||0))return;
        play([i]);
        if(i===melody[n]){
          s.hits=n+1;
          if(s.hits===melody.length)return finish();
        }else{
          s.misses=(s.misses||0)+1;
          const encouragement=n===0?'Take it from the top. ':n===1?'Your first note is safe. ':'Your first '+n+' notes are safe. ';
          show({title:'A little off key',body:encouragement+'Try '+notes[melody[n]].toLowerCase()+' next.',
            actions:[action('Continue',concert,true),action('Hear the next note',()=>play([melody[n]]))]});
          save();return;
        }
        save();concert();
      }
      show({title:title(),body:(s.reversed?'Play the echo. ':'')+'Ring the five notes in order. Listen again or uncover the score at any time.',
        ...field(row(track)+row(bars)+mark(watch?'Watch signal · '+notes[melody[n]]:guide?'Next · '+notes[melody[n]]:'Note '+(n+1)+' of 5'),hit),
        actions:[action('Hear the tune',()=>play(melody)),action(guide?'Hear next note':'Show score',()=>{if(guide)play([melody[n]]);else{s.hint=true;save();concert()}}),...myCall()]});
    }
    function instrument(){
      if(!s.table){
        show({title:river?'The ferry drum':'The court bells',body:goal().label+(river?' before signaling the crew.':' before the performance.')+' You can try the instrument now.',
          actions:[action(river?'Test the drum':'Try the bells',()=>play(river?[0,0]:[0,1,2],river)),action('Continue',close,true),...myCall()]});
      }else if(!river)concert();
      else show({title:'Cast off',body:'One deep beat and the ferry will leave for both landings.',
        markup:`<div style="color:${red};text-align:center">${svg('<circle cx="16" cy="16" r="14"/><circle cx="16" cy="16" r="11" stroke-dasharray="1 2"/><path d="M7 16q9 3 18 0l-3 5H11zm8 0V7l6 7h-6m-6 10q3-2 6 0t6 0"/>',54)}</div>`+orders(),
        actions:[action('Beat the drum',()=>{play([0],true);finish()},true)]});
    }
    function interact(role){
      if(s.won&&role==='magistrate'){
        show({title:'A new errand',body:river?'The next ferry has a different manifest. Take charge again?':'The musicians have a new arrangement. Play again?',
          actions:[action('Play again',restart,true),action('Keep exploring',close)]});
        return;
      }
      if(s.won){
        const tuneText=(river?{
          second:s.smith==='oar'?'See the notch on my spare oar? That’s where it caught the last eddy.':'The boatmen brought my canvas back. Not a drop underneath.',
          traveler:s.traveler?'The kitten sleeps in the captain’s basket now.':'Next time you sail, come find me first. I know a shortcut.',
          shop:'Both landings sent their tally sticks back. Every bundle accounted for.',
          table:s.rescued?'Both crews made it home. The skiff is moored beside the ferry.':'The skiff was still out when the ferry docked. Try the outer channel next time.'
        }:{
          second:'Hear the bronze singing after the last strike? A little silk saves the edge of the bell.',
          shop:s.reversed?'I copied your echo from the last note to the first. Now the scroll reads both ways.':'I’ve added your performance to the bookshop copy.',
          traveler:'I heard it from the road. Even the mule kept time.',
          table:s.misses?'The court asked for your encore again.':'Five clear notes. The palace watch still hums them.'
        })[role]||(river?'The boat is safe.':'The court is still humming.');
        show({title:title(),body:tuneText+' Visit the gate magistrate to play again.',
          actions:[action(river?'Sound the drum':'Play the tune',()=>play(river?[0,0]:score(),river)),action('Keep exploring',close,true),...(['instrument','table'].includes(role)?myCall():[])]});
        return;
      }
      const roles={magistrate:briefing,shop:river?load:books,second:smith,traveler,table,instrument};
      if(!Object.prototype.hasOwnProperty.call(roles,role))return;
      if(!s.started)save();
      roles[role]();
    }
    return {interact,goal,box};
  };
})(window.WARFARE);
