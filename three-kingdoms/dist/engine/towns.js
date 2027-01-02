/* Ink plans of the campaign cities. Each plan is drawn in map units,
   so a gate, its approach and the neighbouring fields keep the same address.
   The 3D board and the fallback atlas share the same illustrations. */
(function(W){
'use strict';
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const plans=[new Map(),new Map()];
function seed(id){
  let n=73;
  for(const letter of id)n=(n*31+letter.charCodeAt(0))>>>0;
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
function sheet(size){
  const c=document.createElement('canvas');c.width=c.height=size;
  // Rasterize each cached stamp once, including the fine pen strokes.
  return c.getContext('2d',{willReadFrequently:true});
}
let grain;
function pigment(c,opacity){
  if(!grain){
    const pen=sheet(256),pixels=pen.createImageData(256,256),d=pixels.data,random=seed('mulberry');
    for(let i=0;i<d.length;i+=4){
      const value=random()*210+22;
      d[i]=value+8;d[i+1]=value;d[i+2]=value-12;d[i+3]=255;
    }
    pen.putImageData(pixels,0,0);grain=pen.canvas;
  }
  c.save();c.resetTransform();c.globalAlpha=opacity;
  c.globalCompositeOperation='source-atop';c.fillStyle=c.createPattern(grain,'repeat');
  c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore();
}
W.paperGrain=pigment;
W.townSteps=function*(game,built){
  for(const p of game.scn.provinces){
    if(built?.site(p.id))continue;const owner=game.s.prov[p.id].owner,f=game.F[owner];
    town(p,game.s.fac[owner]?.capital===p.id,W.sealInk(f),false,game.year?.());yield;
  }
};
// Archaeological cues, deliberately compressed to the same playable footprint.
// See CITY-PLANS.md for references and the limits of the date changes.
const forms={
  ye:[['Palace avenue','궁성 대로'],
    ['Follow the east–west road. The court stood to the north and the residential wards to the south. The northwest terrace appears from 210.','동서 대로 북쪽에는 궁성, 남쪽에는 주거지가 있었습니다. 210년부터 서북쪽에 동작대가 나타납니다.']],
  luoyang:[['Palace axis','궁성 중심축'],
    ['The two palace sites of the Eastern Han give way to a single northern court. Follow the three gates north to the audience hall in the Wei layout.','후한의 남궁과 북궁 터는 위나라 때 북쪽의 궁성 하나로 통합되었습니다. 위나라 배치에서는 세 문을 따라 북쪽 정전까지 갈 수 있습니다.']],
  chengdu:[['Twin enclosures','대성과 소성'],
    ['A smaller trading quarter adjoins a larger administrative city. Look for the dividing wall and the market awnings on its west side. This pairing dates back to the Qin and Han.','진·한 시대부터 관청이 있던 대성 서쪽에 상업 지구인 소성이 붙어 있었습니다. 두 성을 나누는 성벽과 그 서쪽의 시장 차양을 찾아보세요.']],
  hanzhong:[['Citadel by the river','강변의 내성'],
    ['An early account of this district describes a smaller fort inside the outer town with water to the south. Trace the approach from the bridge through both walls.','옛 남정에 대한 기록에는 외성 안에 작은 성이 있고 남쪽에 물이 흐른다고 합니다. 다리에서 두 겹의 성벽을 지나는 길을 따라가 보세요.']],
  xuchang:[['Raised inner city','높은 내성'],
    ['Surveys found a square inner city on higher ground in the southeast. Its platform rose about three metres above the surrounding land.','조사 결과 동남쪽에는 주변보다 약 3미터 높은 정사각형 내성이 있었습니다.']],
  jianye:[['River defences','강변 방어선'],
    ['A western bluff guards the approach by water. Stone City appears there from 212. The court to the north represents the later capital of Wu.','서쪽 언덕이 물길을 지킵니다. 212년부터 이곳에 석두성이 나타나며, 북쪽 궁성은 훗날 오나라의 수도를 본뜬 모습입니다.']],
  wu:[['Land and water gates','육문과 수문'],
    ['Local tradition describes gates for roads and gates for boats. Trace the canal beneath the bridges and out through the wall.','옛 기록에는 육문과 배가 다니는 수문이 따로 나옵니다. 다리 아래에서 성벽 밖으로 이어지는 수로를 따라가 보세요.']],
  changan:[['Old palace grounds','옛 궁궐 터'],
    ['The winding walls recall the Han capital. Two low enclosures mark the former palace sites in its southern half. The buildings are imagined.','굴곡진 성벽은 한나라 도성의 모습을 본떴습니다. 남쪽의 낮은 담 두 곳은 옛 궁궐 터를 표시합니다. 건물은 상상해 그렸습니다.']],
  pass:[['Mountain stronghold','산성'],
    ['An imagined hill fort. A narrow approach bends between staggered walls to reach the upper court.','산지에 어울리게 상상한 성입니다. 좁은 길이 엇갈린 성벽 사이로 굽어 위쪽 관아로 이어집니다.']],
  port:[['Trading port','나루터'],
    ['An imagined river town. Look for the landing outside the walls and the market beside the gate.','강변을 상상해 그린 도시입니다. 성벽 밖의 나루와 성문 옆 시장을 찾아보세요.']],
  plain:[['Walled town','평지 성곽'],
    ['An imagined town with enclosed wards, a market and a drill yard. Its main road leads straight to the hall.','구획을 나눈 주거지, 시장과 연무장이 있는 상상의 도시입니다. 큰길은 정청으로 곧장 이어집니다.']]
};
W.cityForm=function(p,year=228){
  const kind=forms[p.id]?p.id:p.terrain==='mountain'||p.terrain==='hills'?'pass':
    p.terrain==='river'||['jiaozhi','nanhai','kuaiji'].includes(p.id)?'port':'plain';
  const [title,note]=forms[kind];
  const stage=kind==='ye'?+(year>=210):kind==='luoyang'?+(year>=220):
    kind==='jianye'?+(year>=212)+ +(year>=229):0;
  return {kind,title,note,stage};
};
// Wall vertices are clockwise from the northern face. The south gate
// shares the same anchor so a player can always find the main approach.
const rims={
  ye:[[-17,-11],[17,-11],[17,11],[-17,11]],
  luoyang:[[-13,-13],[13,-13],[13,11],[-13,11]],
  chengdu:[[-15,-7],[-5,-7],[-5,-12],[15,-12],[15,11],[-15,11]],
  hanzhong:[[-12,-11],[11,-11],[15,-6],[15,8],[11,11],[-11,11],[-15,8],[-15,-6]],
  xuchang:[[-15,-11],[15,-11],[15,11],[-15,11]],
  jianye:[[-9,-11],[11,-11],[15,-5],[15,6],[11,11],[-7,11],[-9,6]],
  wu:[[-15,-11],[15,-11],[15,11],[-15,11]],
  changan:[[-15,-9],[-8,-9],[-8,-12],[4,-12],[4,-9],[12,-9],[15,-6],[15,8],[11,8],[11,11],[-15,11]],
  pass:[[-7,-12],[6,-12],[10,-8],[10,-4],[14,-4],[14,5],[10,5],[10,11],[-9,11],[-9,7],[-14,7],[-14,-3],[-10,-3],[-10,-9]],
  port:[[-14,-11],[13,-11],[15,-8],[15,7],[10,11],[-11,11],[-15,7],[-15,-8]],
  plain:[[-15,-11],[15,-11],[15,11],[-15,11]]
};
function town(p,capital,colour,large,year){
  const {kind,stage}=W.cityForm(p,year);
  const cache=plans[+large];
  const key=p.id+capital+colour+stage+(W.placeOf?.(p.id,year)?.early||'');
  if(cache.has(key)){
    const tile=cache.get(key);cache.delete(key);cache.set(key,tile);return tile;
  }
  const r=seed(p.id), c=sheet(large?1536:320),size=c.canvas.width;
  const ink='#1c1916',dark='#1c1916',ivory='#f3e8d0',gold='#d9cfb9';
  const wet=p.terrain==='river'||['jiaozhi','nanhai','wu','kuaiji'].includes(p.id);
  const high=p.terrain==='mountain',sand=p.x<300&&p.y<310;
  const wall=high?'#aaa392':'#d9cfb9',tile='#302d29';
  const tilt=(r()-.5)*.36, lean=tilt>0?.29:-.29;
  const accents=[tile,'#454139','#1c1916','#615c53','#454139'];
  // Dry strokes use their own stream so adding tile detail never shifts
  // a tree or a building between the miniature and the full drawing.
  const brush=seed(p.id+'ink');
  const wash=(x,y,w,h,col,alpha=1)=>{
    c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=alpha;
    const g=c.createRadialGradient(0,0,.04,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  };
  function line(points,col=ink,width=.06,fill=null){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
  }
  function poly(a,fill,stroke=ink,w=.045){line(a,stroke,w,fill)}
  function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function oval(x,y,w,h,col){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill();
  }
  function fade(a,b){const g=c.createRadialGradient(0,0,a,0,0,b);
    g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');
    c.globalCompositeOperation='destination-in';box(-40,-40,80,80,g);c.globalCompositeOperation='source-over'}
  c.translate(size/2,size/2);c.scale(size/72,size/72);
  c.lineCap=c.lineJoin='round';
  // Patchwork fields and small copses. The gaps between the paddies are dikes.
  c.save();c.rotate(tilt);
  const soil=W.placeSoil?.(p.id);
  const fields=soil?[...soil,soil[0]]:wet?['#c2bba9','#e7dcc5','#c2bba9','#e7dcc5','#e7dcc5']:
    sand?['#d9cfb9','#e7dcc5','#f3e8d0','#d9cfb9']:['#e7dcc5','#d9cfb9','#e7dcc5','#e7dcc5','#e7dcc5','#c2bba9'];
  wash(0,0,39,40,soil?soil[1]:wet?'#e7dcc5':'#f3e8d0');
  const fieldNode=(x,y)=>[x+.64*Math.sin(y*.51+x*.2)+.3*Math.sin(y*.18),y+1.21*Math.sin(x*.26+y*.07)];
  for(let j=-35;j<35;j+=2.8){
    for(let i=-39;i<36;){
      const w=2.4+r()*4.2;
      if((Math.abs(i)>13||Math.abs(j)>10)&&r()>.09){
        const a=fieldNode(i,j),b=fieldNode(i+w,j),d=fieldNode(i,j+2.8),e=fieldNode(i+w,j+2.8);
        poly([a,b,e,d],fields[Math.floor(r()*fields.length)],'#615c53a8',.085);
        for(let u=.12;u<1;u+=.106){
          if(!large){r();continue;}
          line([[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u+.14],[d[0]+(e[0]-d[0])*u,d[1]+(e[1]-d[1])*u-.16]],r()<.35?'#fff7e47a':'#45413952',.058);
        }
        wash(i+r()*w,j+1,w*.7,2,r()<.55?'#615c53':'#fff7e4',.28);
      }
      i+=w;
    }
  }
  for(let j=0;j<200;j++)wash(r()*62-31,r()*58-29,1+r()*6,.7+r()*3,r()<.5?'#fff7e4':'#787366',.17);
  fade(15,32);
  function tree(x,y,s=1,pine=false){
    c.save();c.translate(x,y);c.scale(s,s);
    oval(.24,.07,.68,.26,'#302d2950');line([[0,0],[.05,-.75],[-.14,-1.3]],ink,.1);
    if(large)for(let i=0;i<6;i++){
      const sign=i%2?-1:1;
      line([[0,-.2],[sign*.12,-.5],[sign*(.36+brush()*.47),-.72-brush()]],ink,.052);
    }
    const ochre=r()<.11;
    const tones=ochre?['#454139','#8f8a7c','#d9cfb9','#f3e8d0']:
      pine?['#1c1916','#454139','#615c53','#8f8a7c']:['#302d29','#787366','#8f8a7c','#d9cfb9'];
    for(let i=0;i<3;i++){
      const X=(r()-.5)*.36,Y=-.57-i*.38,rad=(pine?.62:.7)*(1-i*(pine?.25:.1));
      for(let q=0;q<11;q++){
        const a=r()*6.28,l=rad*r();
        oval(X+l*Math.sin(a),Y+l*Math.cos(a)*.7,rad*(.22+r()*.56),rad*.49,tones[i]);
      }
      for(let q=0;q<9;q++)oval(X+(r()-.61)*rad*1.65,Y+(r()-.73)*rad*.96,.09+r()*.14,.065,tones[i+1]);
    }
    c.restore();
  }
  function flag(x,y,h=2.6){
    line([[x,y],[x,y-h]],dark,.075);
    line([[x-.055,y],[x-.055,y-h]],ivory,.03);
    oval(x,y-h,.09,.12,gold);
    poly([[x,y-h+.12],[x+.55,y-h+.09],[x+1.34,y-h+.3],[x+1.04,y-h+.53],[x+1.4,y-h+.89],[x+.5,y-h+.73],[x,y-h+.82]],colour);
    line([[x+.06,y-h+.19],[x+.5,y-h+.15],[x+1.25,y-h+.33]],ivory,.05);
    line([[x+.29,y-h+.26],[x+.29,y-h+.65]],gold,.09);
  }
  // Tiled hip roofs. A deep central pitch turns up at the four eaves.
  function roof(x,y,w,h,col){
    const a=w*.5,b=a*.54,d=h*.35;
    c.save();c.translate(x,y);
    const edge=t=>.09*h-.4*h*Math.pow(Math.abs(t),3);
    const ridge=-h;
    const skirt=[[-a,edge(1)],[-b+lean*d,ridge],[b+lean*d,ridge],[a,edge(1)]];
    for(let t=.9;t>-.99;t-=.12)skirt.push([a*t,edge(t)]);
    poly(skirt,col,ink,.16);
    // Broad black strokes under the eaves, broken dry ridges on top.
    for(const s of [-1,1]){
      const tip=s*(a+.055*w);
      poly([[s*a*.38,edge(.38)],[tip,edge(1)-.06*h],[s*a*.76,edge(.76)+.13*h]],ink,ink,.045);
      line([[s*b+lean*d,ridge],[s*a*.72,ridge*.48],[s*a,edge(1)]],ink,.105);
    }
    const fold=[[-a,edge(1)],[-b+lean*d,ridge],[-b,edge(.54)]];
    poly(fold,'#fff7e43b','#1c19168c');
    poly([[a,edge(1)],[b+lean*d,ridge],[b,edge(.54)]],'#1c191660');
    if(large)for(let i=0;i<w*5;i++){
      const t=i/(w*5)*2-1, foot=edge(t),top=ridge+.04;
      const u=b*t+lean*d,v=a*t;
      const mid=(u+v)*.5+(brush()-.5)*.072;
      line([[u,top],[mid,top+(foot-top)*.56],[v,foot]],i%3===0?ink:'#f3e8d064',.026+.045*brush());
      if(i%4===0)line([[u+.06,top],[mid+.04,top+(foot-top)*.45]],'#f3e8d0b0',.036);
    }
    const lip=[];
    for(let j=-16;j<=16;j++)lip.push([a*j/16,edge(j/16)]);
    line(lip,dark,.192);line(lip.map(([u,v])=>[u,v-.048]),'#d9cfb9',.048);
    line([[-b-.13+lean*d,ridge-.11],[-b+lean*d,ridge],[b+lean*d,ridge],[b+.13+lean*d,ridge-.11]],ink,.15);
    line([[-b+lean*d,ridge-.05],[b+lean*d,ridge-.05]],'#d9cfb9',.055);
    for(const side of [-1,1])oval(b*side+lean*d,ridge-.12,.06,.109,gold);
    c.restore();
  }
  function hall(x,y,w,h,colour,levels=1,fine=false){
    wash(x+.24,y+.06,w*.94,h*1.34,'#1c1916',.6);
    if(large)for(let i=0;i<w*3.2;i++){
      const u=x+(brush()-.5)*w*.95;
      line([[u,y-.14],[u+.52*brush(),y+.08+brush()*.24]],'#1c19166b',.045);
    }
    const base=w*.84;
    box(x-base/2,y-.21,base,.24,'#615c53');
    box(x-base/2,y-.26,base,.13,'#f3e8d0');
    y-=.26;
    for(let j=0;j<levels;j++){
      const b=w*.36;
      box(x-b,y-h,b*2,h,ink);
      box(x-b+.06,y-h+.05,2*b-.12,h-.12,fine?'#454139':'#e7dcc5');
      const n=fine?7:3;
      for(let z=0;z<n;z++){
        const xx=x-b+z*b*2/n;
        box(xx+.064,y-h*.78,b*2/n-.13,h*.58,z===Math.floor(n/2)?dark:fine?'#d9cfb9':'#302d29');
        if(fine&&large){
          box(xx+.04,y-h*.43,b*2/n-.08,.044,ink);
          box(xx+b/n,y-h*.83,.045,h*.72,ink);
          box(xx-.03,y-h,.08,h,'#1c1916');box(xx-.02,y-h,.026,h,'#c2bba9');
        }
      }
      box(x-b,y-h,b*2,h*.22,'#1c19169f');
      if(fine)box(x-b-.12,y-.09,2*b+.24,.08,gold);
      roof(x,y-h,w,w*.206,colour);
      y-=h+w*.15;w*=.82;h*=.9;
    }
  }
  for(let n=0;n<32;n++){
    const x=r()*49-25,y=r()*43-22;
    if(Math.abs(x)<19&&Math.abs(y)<15)continue;
    for(let j=0;j<5;j++)tree(x+r()*3,y+j*.34,.38+r()*.49,high);
  }
  const rim=W.placeRim?.(p.id)||rims[kind],X=Math.max(...rim.map(q=>q[0])),Y=11;
  const north=Math.min(...rim.map(q=>q[1])),west=Math.min(...rim.map(q=>q[0]));
  const southWater=['hanzhong','port','jianye'].includes(kind);
  function circuit(s){return rim.map(([x,y])=>[x*(1+s/15),y*(1+s/11)])}
  function channel(points,width){
    line(points,'#454139',width+.8);line(points,'#d9cfb9',width+.53);
    line(points,'#4f7274',width);line(points,'#93b5b2',width-.52);
    line(points.map(([x,y])=>[x,y-.36]),'#c9dcd67a',width*.56);
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[u,v]=points[i];
      for(let j=0;j<Math.hypot(u-x,v-y)*width*1.3;j++){
        const t=r(),a=x+(u-x)*t,b=y+(v-y)*t+(r()-.5)*width*.82;
        line([[a,b],[a+.12+r()*.62,b-.05]],r()<.5?'#fff7e499':'#45413977',.068);
      }
    }
  }
  function skiff(x,y){
    poly([[x-1.5,y-.36],[x+.26,y-.29],[x+1.52,y-.68],[x+.89,y],[x-.91,y+.2]],'#302d29');
    box(x-.7,y-.9,1.36,.61,'#d9cfb9');box(x-.66,y-.56,1.28,.09,ink);
    line([[x-.8,y-.24],[x-1.4,y+.4]],ink,.092);
  }
  function bridge(x,y,len){
    box(x-.87,y,1.74,len,'#454139');
    for(let k=0;k<len;k+=.21)box(x-.84,y+k,1.68,.16,'#d9cfb9');
    for(const s of [-1,1]){
      line([[x+s*.89,y],[x+s*.89,y+len]],ink,.16);
      for(let k=0;k<len;k+=.84)oval(x+s*.89,y+k,.105,.105,ivory);
    }
  }
  if(southWater){
    channel([[-30,11],[-17,16.5],[-8,17],[2,16.5],[13,15.5],[26,11.5]],4.1);
    if(kind!=='hanzhong')for(const x of [-9,5,10]){
      bridge(x,12.1,3.4);skiff(x+.25,x<0?17.7:16.5);
    }
  }
  if(kind==='jianye'){
    channel([[-12,-22],[-19,-13],[-22,-4],[-21,6],[-16,16]],5.6);
    channel([[-20,9],[-18,13],[-16,16.4],[-11,16.6]],4);
    poly([[-17,-9],[-11,-9],[-8,-4],[-10,6],[-17,4],[-19,-2]],'#787366');
    for(let i=0;i<28;i++)tree(-18+r()*6,-7+r()*11,.62+r()*.76,true);
    if(stage){
      poly([[-17,-6],[-12,-7],[-11,1],[-16,2]],'#d9cfb9',dark,.52);
      wallLine(-16.5,2.3,5.7);hall(-14,-.16,5.5,1.2,tile,2,true);
      flag(-16,-.7,4);flag(-11.8,-1);
    }
  }
  // The one thing the city is known for stands outside the walls: see places.js.
  W.placePlan?.({c,line,poly,box,oval,tree,hall,flag,channel,skiff,wash,large},p.id,year);
  const moat=wet?2.72:high?1.14:2;
  poly(circuit(moat+.94),'#d9cfb9','#615c53',.19);
  poly(circuit(moat+.7),W.placeWater?.(p.id)?'#86a9a6':high?'#aaa392':'#a39c86','#454139',.21);
  line([...circuit(moat+.54),circuit(moat+.54)[0]],'#fff7e498',.1);
  for(let n=0;n<450;n++){
    const x=(r()-.5)*2*(X+moat),y=(r()-.5)*2*(Y+moat);
    if(Math.abs(x)>X+.4||Math.abs(y)>Y+.4)line([[x,y],[x+.12+r()*.55,y-.06]],'#fff7e486',.058);
  }
  for(let j=0;j<4;j++){
    c.save();c.rotate(j*Math.PI/2);
    const y=[Y,-west,-north,X][j],len=j===0&&southWater?8.12:moat+1.36;
    if(j!==1||kind!=='jianye'){
      const road=[[0,y],[0,y+len],[lean*7,y+len+5],[lean*11,y+len+9]];
      if(j%2&&W.placeSide?.(p.id)===(j===1?-1:1))road.length=2;
      line(road,'#8f8a7c',1.35);line(road,'#f3e8d0',1.05);
    }
    bridge(0,y,len);c.restore();
  }
  poly(circuit(.52),'#615c53');
  poly(circuit(-.4),'#e7dcc5');
  c.save();c.clip();
  for(let i=0;i<230;i++)wash(r()*28-14,r()*19-10,1+r()*2,.5+r(),r()>.5?'#fff7e4':'#8f8a7c',.33);
  for(const x of [-10,-5,0,5,10])line([[x,-13],[x,10]],'#f3e8d0',x?1:2.2);
  for(const y of [-6,0,5])line([[-17,y],[17,y]],'#f3e8d0',y?1:1.7);
  c.restore();
  function wallLine(x,y,n){
    box(x,y-1.63,n,1.63,'#454139');box(x,y-1.6,n,1.34,wall);
    if(large)for(let i=0;i<n*4;i++){
      const u=x+.245*i,v=y-1.48;
      line([[u,v],[u+.27,v+.19+.76*brush()]],'#1c191675',.035+.023*brush());
    }
    for(let j=0;j<n*3;j++){
      const u=x+r()*(n-.45),v=y-1.4+Math.floor(r()*4)*.26;
      box(u,v,.17+r()*.37,.18,r()<.5?'#45413954':'#f3e8d066');
    }
    box(x,y-1.76,n,.21,ink);box(x,y-1.79,n,.14,'#e7dcc5');
    for(let j=0;j<n-.45;j+=.74){
      box(x+j,y-2.1,.47,.48,ink);box(x+j+.02,y-2.06,.39,.38,wall);
      box(x+j+.02,y-2.09,.4,.12,'#fff7e4');
    }
  }
  function gate(x,y,w,front,open=front){
    box(x-w*.41,y-2,w*.82,2.12,'#302d29');box(x-w*.38,y-1.96,w*.76,2,wall);
    for(let i=0;i<4;i++){
      const a=x-w*.37,b=y-1.56+i*.36;
      box(a,b,w*.74,.032,'#4541394d');
      for(let dx=i%2?.4:.8;dx<w*.7;dx+=.87)box(a+dx,b,.035,.35,'#45413959');
    }
    if(open){
      box(x-.74,y-1.15,1.48,1.22,dark);oval(x,y-1.1,.74,.62,dark);
      for(const s of [-1,1]){
        box(x+(s<0?-.65:.38),y-1.29,.27,1.28,'#302d29');
        for(let k=0;k<4;k++)oval(x+s*.51,y-.22-k*.27,.044,.044,gold);
      }
      poly([[x-.46,y+.04],[x-.28,y-.34],[x+.28,y-.34],[x+.46,y+.04]],'#e7dcc5');
    }
    hall(x,y-1.64,w,.95,tile,front?2:1,true);
    if(front)for(const side of [-1,1])flag(x+side*w*.38,y-1.8,2.38);
  }
  const tags=[];
  const tag=(...point)=>tags.push(point);
  const roofInk=capital?ink:'#302d29';
  // A continuous ink perimeter stays legible even as a tiny thumbnail.
  const closed=[...rim,rim[0]];
  line(closed,'#1c1916',1.96);line(closed,wall,1.32);
  c.setLineDash([.47,.33]);line(closed,ivory,.59);c.setLineDash([]);
  for(let i=0;i<rim.length;i++){
    const [x,y]=closed[i],[u,v]=closed[i+1];
    if(y===v&&u>x)wallLine(x,y,u-x);
    if(y<0&&i%2===0)gate(x,y,2.98,false);
  }
  gate(0,north,4.1,false,true);
  function ward(x,y,w,h,rows=2){
    const cols=Math.max(1,Math.round(w/3.4));
    box(x,y,w,h,'#615c5386');box(x+.13,y+.12,w-.26,h-.24,'#e7dcc5');
    for(let j=0;j<rows;j++){
      const v=y+h*(j+.88)/rows;
      for(let i=0;i<cols;i++){
        const u=x+w*(i+.5)/cols;
        hall(u,v,w/cols*(.78+.19*r()),.72+r()*.37,accents[Math.floor(r()*5)]);
        if(r()>.43)tree(u+w/cols*.4,v+.22,.6+r()*.55,high);
      }
    }
  }
  function market(x,y,n){
    for(let i=0;i<n;i++){
      const u=x+i*1.43;
      box(u-.56,y-.56,1.12,.81,ink);box(u-.48,y-.38,.97,.49,'#c2bba9');
      poly([[u-.65,y-.55],[u-.4,y-1.46],[u+.4,y-1.46],[u+.65,y-.55]],i%2?'#454139':'#e7dcc5');
      line([[u-.6,y-.58],[u+.6,y-.58]],ivory,.096);
    }
  }
  function garden(x,y,w,h){
    oval(x,y,w*.49,h*.49,'#615c53');oval(x,y,w*.45,h*.44,'#aaa392');
    for(let i=0;i<11;i++){
      const u=x+Math.sin(i*1.28)*w*.42,v=y+Math.cos(i*1.28)*h*.42;
      if(Math.abs(u-x)>.87)tree(u,v,.61+r()*.66);
    }
    bridge(x,y-h*.54,h*1.08);
  }
  function court(x,y,w,h,levels=2){
    // The front edge faces south. Houses sit on a lighter earthen terrace.
    const a=x-w/2;
    box(a-.14,y-h,w+.34,h+.35,'#454139');
    box(a,y-h,w,h,'#aaa392');
    box(a+.25,y-h+.24,w-.5,h-.65,'#f3e8d0');
    box(a+.5,y-h+.5,w-1,h-1.33,'#d9cfb9');
    box(a+.64,y-h+.65,w-1.28,h-1.64,'#f3e8d0');
    hall(x,y-1.54,Math.min(w*.79,10.1),1.31,roofInk,levels,true);
    for(const s of [-1,1]){
      flag(x+s*(w*.42),y-1.04,3.18);
      if(w>11)hall(x+s*w*.39,y-.53,2.49,.79,tile);
    }
    for(let j=0;j<8;j++)box(x-1,y-1.4+.23*j,2,.14,j%2?'#787366':ivory);
  }
  function precinct(x,y,w,h){
    box(x,y,w,h,'#f3e8d0');
    const a=[[x,y+h],[x,y],[x+w,y],[x+w,y+h]];
    line(a,ink,.84);line(a,wall,.57);line(a,ivory,.18);
    wallLine(x,y+h,w);
    gate(x+w/2,y+h,3.7,false,true);
  }
  function street(x,y,u,v,width){
    line([[x,y],[u,v]],'#8f8a7c',width+.4);
    line([[x,y],[u,v]],'#fff7e4',width);
  }
  switch(kind){
    case 'ye':
      ward(-15.8,2,14,6.62);ward(1.8,2,14,6.62);market(4,3.6,7);
      ward(9,-10,6.5,8.6,3);court(0,-1.6,15,8.4);
      if(stage){
        court(-12,-2,6.5,7,3);flag(-14.7,-7.2,3.6);
        tag(-12,-2,'Bronze Bird Terrace','동작대');
      }else garden(-12,-5,6,6);
      street(-17,0,17,0,2.79);
      tag(0,-1.65,'Palace','궁성');tag(9,3.9,'Market','시장');tag(-8,6,'Wards','주거지');
      break;
    case 'luoyang':
      for(const s of [-1,1])ward(s<0?-12:7.6,-11.5,4.5,19.9,6);
      if(stage){
        street(0,-11,0,10,4.3);court(0,-5.6,13.6,6.72);
        for(const y of [-2,1.7,5.4]){
          for(const s of [-1,1]){hall(4.88*s,y,3.65,.85,tile);tree(6.19*s,y,.77,true)}
          gate(0,y,4.65,false,true);
        }
        tag(0,-5.6,'Audience hall','정전');tag(0,5.6,'Three gates','삼문');
      }else{
        court(0,-3.6,13,8,1);court(0,6.5,12,7.45,1);
        tag(0,-3.6,'North palace site','북궁 터');tag(0,6.5,'South palace site','남궁 터');
      }
      break;
    case 'chengdu':
      ward(-14,-6,8,5.3);ward(-14,5.3,8,3.5,1);
      market(-13,1.4,5);market(-13,3.8,5);
      line([[-5,-7],[-5,10]],ink,1.44);line([[-5,-7],[-5,10]],wall,1.1);
      gate(-5,1.8,3.1,false,true);gate(-5,-7,3.2,false);
      court(4.8,-.63,16.6,9.82,3);ward(2,1,11.96,7.6);ward(-4.2,1,3,7.6);
      tag(5,-.8,'Great city','대성');tag(-10,3.9,'West market','소성 시장');
      break;
    case 'hanzhong':
      ward(-10.8,-10,21.6,3.12,1);
      for(const s of [-1,1])ward(s<0?-13.8:9,-5.8,4.8,13.82,4);
      precinct(-7.65,-6.1,15.3,10.9);court(0,1.95,13,7.1);
      market(-7,7.68,4);market(3,7.68,4);
      tag(0,1.93,'Citadel','내성');tag(-10.9,6.54,'Outer town','외성');tag(5,15,'River crossing','강나루');
      break;
    case 'xuchang':
      ward(-14,-10,12.7,9.1,3);ward(1.5,-10,12.4,6.4);market(2,-1.57,7);
      garden(-8,4.6,10.3,7.6);
      precinct(2,-2,11,11);court(7.5,5.8,9.7,7.3);
      tag(7.5,5.8,'High citadel','높은 내성');tag(-8,-2,'Outer town','외성');
      break;
    case 'jianye':
      if(stage===2)court(2,-.6,15,9.63,3);
      else{court(1,-.8,11,8.4);garden(9,-5,5,6)}
      ward(-7.7,1,6.3,7.14);ward(1.5,1,10.57,7.14);market(3,2.58,6);
      tag(-14,2.15,stage?'Stone City':'River bluff',stage?'석두성':'강변 언덕');
      tag(2,-.66,stage===2?'Palace':'Hall',stage===2?'궁성':'정청');tag(7,15.8,'Landing','나루');
      break;
    case 'wu':
      ward(-14,-10,6.8,9.2,3);ward(7.2,-10,6.8,9.2,3);
      court(0,-1.1,12,8.7);ward(-14,4.6,12.44,4,1);ward(1.5,4.6,12.44,4,1);
      channel([[-17,2.9],[17,2.9]],2.55);
      for(const x of [-9,0,9])bridge(x,1.1,3.58);
      for(const s of [-1,1]){
        hall(s*15,3.44,3.5,1.37,tile,1,true);skiff(s*5.14,3.27);
      }
      tag(0,-1.1,'Great hall','정청');tag(12.9,3.5,'Water gate','수문');tag(-8,3.91,'Canal','수로');
      break;
    case 'changan':
      ward(-14,-8,11.7,6.8);ward(2,-7.66,11.3,6.22);market(-12,-1,6);
      court(-7.87,8.3,11.62,7.3,1);court(6.42,7.36,9.55,6.68,1);
      for(const s of [-1,1])tree(s*10,4.84,1.24,true);
      tag(-7.87,8.3,'West palace site','서쪽 궁터');tag(6.42,7.36,'East palace site','동쪽 궁터');
      break;
    case 'pass':
      court(0,-2.6,15.6,8.23);ward(-13,-1.6,7.73,7.5);ward(6,-2.68,6.95,6.95);
      street(0,8,0,4,1.5);street(0,4,3,2.42,1.5);street(3,2.42,3,-2.6,1.5);
      wallLine(-5,2.6,6.28);wallLine(4.7,2.6,2);gate(3,2.6,4,false,true);
      for(const s of [-1,1])hall(6*s,7.9,4,1,tile,2,true);
      tag(0,-2.62,'High court','산성 관아');tag(3,2.67,'Inner gate','내문');
      break;
    case 'port':
      court(0,-.8,12.7,8.99);
      for(const s of [-1,1]){
        ward(s<0?-13.74:7,-7.7,6.74,7);ward(s<0?-12.6:1.6,1,11.1,4,1);
        market(s<0?-9:3,7.45,5);
      }
      tag(0,-.8,'Great hall','정청');tag(-6,7.6,'Market','시장');tag(7,15.6,'Landing','나루');
      break;
    default:{
      const flipped=r()>.5?1:-1;
      tag(0,-.4,'Great hall','정청');tag(10*flipped,2.6,'Drill yard','연무장');
      tag(-10*flipped,-4.8,'Tower','누각');tag(10*flipped,6.5,'Market','시장');
      for(const side of [-1,1]){
        for(let i=0;i<6;i++){
          const y=-7.9+i*3.23,x=side*(10+r()*.58);
          box(x-3.36,y-2.38,6.72,2.86,'#615c5368');
          box(x-3.29,y-2.32,6.58,2.69,i%2?'#f3e8d0':'#d9cfb9');
          if(i===3&&side===flipped){
            for(let m=0;m<12;m++){
              const u=x-2.48+(m%6)*.96,v=y-.15-Math.floor(m/6)*1.06;
              box(u,v-.46,.19,.5,ink);oval(u+.093,v-.51,.16,.16,dark);
              line([[u+.25,v],[u+.25,v-1]],ink,.035);
            }
            flag(x+2.64,y-.8);continue;
          }
          if(i===1&&side!==flipped){
            tree(x+2.3,y-.64,1.4,true);
            hall(x-.4,y,4.4,.78,tile,capital||wet?4:3,true);continue;
          }
          if(i===4&&side===flipped)continue;
          if(i===2&&side!==flipped || i===5&&r()<.38){
            oval(x,y-.86,2.18,.91,'#8f8a7c');
            line([[x-2,y-1.05],[x-1.1,y-1.32],[x+.26,y-1.18]],'#f3e8d0',.08);
            for(let j=0;j<6;j++)tree(x+(j%2?1:-1)*(1.65+r()),y-1.64+j*.31,.56+r()*.65);
            box(x-.18,y-1.86,.36,1.98,'#615c53');
            for(let j=0;j<10;j++)box(x-.16,y-1.8+j*.18,.32,.11,'#e7dcc5');
            continue;
          }
          if(r()<.26) {
            hall(x-.47,y,4.49,.98,tile,1,true);
            tree(x+2.27,y-.21,1.35,high);
            continue;
          }
          for(const a of [-1,1])hall(x+a*1.53,y-.19+r()*.31,2.36+r()*.61,.64+r()*.41,accents[Math.floor(r()*5)]);
          tree(x+(r()-.51)*1.2,y+.2,.46+r()*.44,high);
        }
        for(let j=0;j<3;j++){
          hall(side*3.44,-7.9+3.58*j,4.35,1.28,j===2?'#302d29':tile,1,true);
        }
        for(const y of [1.54,4.59,8.1])for(const x of [2.7,5.54]){
          if(x>5&&y<2)tree(side*x,y,1.43,true);
          else hall(side*x,y,2.73,.91,side===flipped?tile:'#454139');
        }
      }
      // Audience hall on a stepped stone terrace.
      for(let i=0;i<4;i++)box(-5.63+i*.24,-5.8,11.26-i*.48,6.15-i*.21,i%2?'#f3e8d0':'#aaa392');
      for(let i=0;i<10;i++)box(-1.3,-.5+.128*i,2.6,.088,i%2?'#8f8a7c':'#f3e8d0');
      hall(0,-.65,9.94,1.53,capital?'#787366':wet?'#454139':'#302d29',capital?3:2,true);
      for(const s of [-1,1]){flag(s*4.94,-.38,3.24);tree(s*5,3,1.13,true)}
      for(let i=0;i<5;i++){
        const x=flipped*(7.51+1.41*i),y=5.37;
        box(x-.53,y-.56,1.06,.76,ink);box(x-.47,y-.37,.94,.48,'#aaa392');
        poly([[x-.6,y-.55],[x-.4,y-1.26],[x+.4,y-1.26],[x+.6,y-.55]],i%2?'#454139':'#e7dcc5');
      }
      break;
    }
  }
  tag(0,11.65,'South gate','남문');
  for(let j=0;j<34;j++){
    const x=(r()-.5)*1.68,y=r()*(kind==='luoyang'?2:kind==='hanzhong'?2.86:5.44);
    const v=8.96-y;
    oval(x+.05,v,.19,.082,'#302d2980');box(x-.067,v-.24,.145,.24,ink);
    oval(x,v-.29,.103,.1,j%4?dark:gold);
  }
  gate(west,0,3.85,false,true);gate(X,0,3.85,false,true);
  for(let i=0;i<rim.length;i++){
    const [x,y]=closed[i],[u,v]=closed[i+1];
    if(y===v&&y===Y){
      wallLine(u,Y,x-u);gate(u,Y,3.48,false);gate(x,Y,3.48,false);
    }
  }
  gate(0,Y,5.81,true);
  if(!southWater)for(const side of [-1,1])for(let i=0;i<11;i++){
    const x=side*(3.7+r()*12.5),y=Y+moat+1.8+r()*3.15;
    if(i%4===0)hall(x,y,2.14,.66,tile);
    else tree(x,y,.44+r()*.72,high);
  }
  for(const side of [-1,1]){
    if(kind==='jianye'&&side<0)continue;
    for(let j=0;j<(southWater?31:36);j++){
      const u=side*(X+moat+1.68+r()*2.72),v=-13+j*.79;
      if(Math.abs(v)>2.12&&r()<.72&&!(side===W.placeSide?.(p.id)&&v<10))tree(u,v,.55+r()*.92,high);
    }
    if(wet&&kind!=='jianye')for(let i=0;i<3;i++){
      const x=side*(X+1.91),y=-8.5+i*2.4;
      poly([[x,y-1],[x+.29,y-.6],[x+.25,y+.69],[x,y+1],[x-.25,y+.68],[x-.27,y-.58]],'#454139');
      box(x-.22,y-.51,.44,.84,'#e7dcc5');
      line([[x-.35,y+.12],[x+.61,y+.65]],ink,.064);
    }
  }
  c.restore();
  if(large){
    // Broken washes soften the masonry and tile edges at street scale.
    // Keep the dabs inside the opaque city core so they can be composited normally.
    const dab=seed(p.id+'wash');
    for(let i=0;i<210;i++){
      wash(dab()*32-16,dab()*26-13,.73+dab()*3,.24+dab()*1.6,
        dab()<.47?'#fff7e4':'#302d29',.04+.12*dab());
    }
    pigment(c,.078);
  }
  if(cache.size>=(large?4:42))cache.delete(cache.keys().next().value);
  // Prefilter once. A browser shrinking hundreds of roof tiles directly
  // into ten pixels would make the walls sparkle while the camera moves.
  const images=[c.canvas];
  if(!large)for(let size=160;size>=20;size/=2){
    const pen=sheet(size);
    pen.drawImage(images[images.length-1],0,0,size,size);images.push(pen.canvas);
  }
  const plan={images,tilt,tags,rim};cache.set(key,plan);return plan;
}

// Story maps use a miniature of the same plan inside their route markers.
W.townPlan=town;
W.townStamp=function(c,game,id,x,y,r){
  const owner=game.s.prov[id].owner;
  const capital=game.s.fac[owner]?.capital===id;
  const image=town(game.P[id],capital,W.sealInk(game.F[owner]),false,game.year()).images[1];
  const half=image.width*.28;
  c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
  c.drawImage(image,image.width/2-half,image.height/2-half,2*half,2*half,x-r,y-r,2*r,2*r);
  c.restore();
};

// Scale one plan around the same point at every height. The lowest
// resolution is cached for the entire map, higher resolutions only nearby.
function landmarks(c,o,w,h){
  const {x,y,k,plan:{tags:points,tilt}}=o;
  c.save();c.font='600 12px Georgia,serif';c.globalAlpha=smooth((k-6.1)/1.85);
  const tags=[];
  for(const [a,b,en,ko] of points){
    const title=W.say(en,ko);
    const u=x+k*(a*Math.cos(tilt)-b*Math.sin(tilt)),v=y+k*(b*Math.cos(tilt)+a*Math.sin(tilt))+9;
    const span=c.measureText(title).width+11;
    if(u<span/2+5||u>w-span/2-5||v<96||v>h-58||u<63&&v>h-160||u+span/2>w-98&&v<109||
      tags.some(t=>Math.abs(u-t.u)<(span+t.span)/2+3&&Math.abs(v-t.v)<23))continue;
    tags.push({u,v,span});
    c.fillStyle='#f3e8d0ed';c.fillRect(u-span/2,v-9,span,18);
    c.fillStyle='#a32a1c';c.fillRect(u-span/2,v-9,2,18);c.fillStyle='#1c1916';c.fillText(title,u,v+.5);
  }
  c.restore();
}
function plaque(c,city,r,text,number,note){
  const {f,chosen,risk,mine}=city;
  const shade=W.sealInk(f),stamp=Math.min(21,r.h);
  const {x,y,w,h}=r,cy=y+h/2;
  c.save();
  if(chosen){
    c.fillStyle='#fff0cd';c.fillRect(x,y,w,h);
    c.strokeStyle='#a32a1c';c.lineWidth=1.6;c.strokeRect(x+.5,y+.5,w-1,h-1);
    c.fillStyle=shade;c.fillRect(x,y,stamp,h);
  }else{
    // Let the brushwork run between place names. Keep a pale keyline
    // under each letter and an opaque seal for the faction shape.
    c.beginPath();c.arc(x+stamp/2,cy,stamp*.46,0,Math.PI*2);
    c.fillStyle=shade;c.fill();c.strokeStyle='#f3e8d0';c.lineWidth=1.2;c.stroke();
    c.lineJoin='round';c.strokeStyle='#fff3daf2';c.lineWidth=3.9;
  }
  W.sealMark(c,x+stamp/2,cy,stamp*.31,f);
  const col=number?Math.ceil(c.measureText(number).width)+9:0;
  if(text){
    c.fillStyle='#1c1916';const tx=x+(w+stamp-col)/2;
    if(!chosen)c.strokeText(text,tx,cy+.5);
    c.fillText(text,tx,cy+(note?-6:.5));
    if(note){c.save();c.font='12px Georgia,serif';c.fillStyle='#61513e';c.fillText(note,tx,cy+8);c.restore()}
    if(chosen){c.fillStyle='#79684f68';c.fillRect(x+w-col,cy-6,1,12)}
  }
  if(number){
    if(!chosen)c.strokeText(number,x+w-col/2,cy+.5);
    c.fillStyle=risk?'#8c1f15':mine?'#64350f':'#2a2a2a';c.fillText(number,x+w-col/2,cy+.5);
    if(mine){
      c.fillStyle='#fff3da';c.fillRect(x+w-col+2,y+h-4,col-4,3);
      c.fillStyle=risk?'#a32a1c':'#89511f';c.fillRect(x+w-col+2,y+h-3,col-4,1.7)
    }
  }
  c.restore();
}
// A wall pushed outward by the same distance on every side.
function halo(wall,by){
  const n=wall.length;let area=0;for(let i=0;i<n;i++){const a=wall[i],b=wall[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1]}
  const s=area>0?1:-1;
  return wall.map((p,i)=>{const a=wall[(i+n-1)%n],b=wall[(i+1)%n],u=Math.atan2(p[1]-a[1],p[0]-a[0]),v=Math.atan2(b[1]-p[1],b[0]-p[0]),x=Math.sin(u)+Math.sin(v),y=-Math.cos(u)-Math.cos(v),l=Math.hypot(x,y)||1,k=by/Math.max(.55,Math.sqrt((1+Math.cos(u-v))/2));return [p[0]+s*x/l*k,p[1]+s*y/l*k]});
}
const overlap=(a,b)=>a.x<b.x+b.w+2&&a.x+a.w+2>b.x&&a.y<b.y+b.h+2&&a.y+a.h+2>b.y;
W.paintCities=function(c,game,w,h,px,project,sel,target,reach,own,quiet=false){
  const rects=[],blocked=[],list=[],me=game.s.player;
  W.geoHits=[];
  c.save();c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
  c.imageSmoothingEnabled=true;
  for(const p of game.scn.provinces){
    const {id}=p,owner=own(id),f=game.F[owner],capital=game.s.fac[owner].capital===id;
    const [x,y,z=0,pixels=px]=project(p.x,p.y);
    // A city that stands in the world itself needs only its name and ring here.
    const built=W.view?.cities?.site(id);
    const actual=pixels*(built?built.size/17:W.cityScale(p,capital));
    // Give the smallest towns a readable footprint without changing their centres.
    const k=Math.max(.245,actual*(.68+.32*smooth((actual-1.2)/3.3)));
    if(z< -1||z>1||x<-36*k||x>w+36*k||y<-36*k||y>h+36*k)continue;
    const chosen=id===sel||id===target,near=reach.includes(id),mine=me===owner;
    const sharp=k>5.2&&Math.abs(x-w/2)<28*k&&Math.abs(y-h/2)<24*k;
    const plan=built?null:town(p,capital,W.sealInk(f),sharp,game.year?.());
    const o={id,p,x,y,k,chosen,mine,capital,near,plan,f};
    list.push(o);
    const ghost=plan&&W.view?.cities?1-smooth(W.view.cities.wild*1.3):1;
    if(plan&&ghost>.01){
    c.save();c.globalAlpha*=ghost;
    const size=72*k*c.getTransform().a;
    let image=plan.images[0];
    for(const img of plan.images){if(img.width<size*.86)break;image=img}
    c.drawImage(image,x-36*k,y-36*k,72*k,72*k);c.restore();
    }
    if((chosen||(!sel&&near))&&k<5){
      // The mark follows the walls themselves, a step outside them.
      c.save();c.globalAlpha*=1-smooth((k-(plan?2.6:1.5))/(plan?2.4:1.2));c.lineJoin='round';
      const ring=plan?halo(plan.rim,2.6).map(([a,b])=>[x+k*(a*Math.cos(plan.tilt)-b*Math.sin(plan.tilt)),y+k*(b*Math.cos(plan.tilt)+a*Math.sin(plan.tilt))]):
        halo(built.wall,1.9).map(([a,b])=>project(p.x+a,p.y+b));
      c.beginPath();ring.forEach(q=>c.lineTo(q[0],q[1]));c.closePath();
      c.strokeStyle='#573424bd';c.lineWidth=3.8;c.stroke();c.strokeStyle='#ffe49d';c.lineWidth=2.2;c.stroke();c.restore();
    }
    const half=Math.max(7,17*k),tall=Math.max(6,14*k);
    rects.push({id,x:x-half,y:y-tall,w:half*2,h:tall*2});
    blocked.push({id,x:x-half*.88,y:y-tall,w:half*1.76,h:tall*1.88});
  }
  if(quiet){c.restore();return rects;}
  // Leave the centre of the selected road clear for the marching column.
  const source=target&&list.find(o=>o.id===sel),dest=target&&list.find(o=>o.id===target);
  if(source&&dest){
    const halfX=27+Math.abs(dest.x-source.x)*.10,halfY=17+Math.abs(dest.y-source.y)*.10;
    blocked.push({x:(source.x+dest.x)/2-halfX,y:(source.y+dest.y)/2-halfY-10,w:halfX*2,h:halfY*2});
  }
  const priority=o=>o.chosen?50:o.near?20:o.capital?14:o.mine?7:1;
  list.sort((a,b)=>priority(b)-priority(a));
  const edge=r=>r.x<4||r.x+r.w>w-4||r.y<51||r.y+r.h>h-5||
    (r.y+r.h>h-48&&r.x+r.w>w-290)||(r.x<52&&r.y+r.h>h-157)||
    (sel&&!target&&r.x+r.w>w-98&&r.y<105);
  let names=px>=1.04?35:px>=.69?22:px>=.53?11:3;
  for(const o of list){
    const {id,p,x,y,k,chosen,near,capital,f,mine}=o;
    if(x<0||x>w||y<0||y>h)continue;
    if(W.hideMapLabels){
      W.factionPin(c,x,Math.max(5,y-17*k),Math.max(4,Math.min(7,k*5)),f,chosen);
      continue;
    }
    const {primary,note}=W.mapName(p,chosen&&k>1.05&&k<4);
    const amount=String(game.badge?game.badge(id):W.mapArmy(game.s.prov[id].troops));
    const size=chosen||k>2.3?15:k>=.92?14:12;
    c.font='bold '+size+'px Georgia,serif';
    const full=chosen||capital||px>=.53&&(near||names>0);
    const cc=chosen&&k>3.3;
    const nWidth=Math.ceil(c.measureText(amount).width)+9;
    o.risk=mine&&game.risks?.(id).some(v=>v.could);
    // At the smallest scales let the territory carry the colour. Reserve
    // full names for the selection and capitals. Keep the troop estimates.
    if(!full&&px<.53){
      const tiny=px<.295;
      const u=x,v=y-15*k-7;
      const pin={id,x:u-nWidth/2,y:v-6,w:nWidth,h:12};
      if(!tiny&&!edge(pin)&&!blocked.some(b=>b.id!==id&&overlap(pin,b))){
        c.lineWidth=2.8;c.strokeStyle='#fff6daeb';c.strokeText(amount,u,v);
        c.fillStyle=o.risk?'#8f231b':'#292821';c.fillText(amount,u,v);
        blocked.push(pin);rects.push(pin);
      }
      if(!tiny)W.factionPin(c,x-12*k,y+6*k,3.6,f,false);
      else W.factionPin(c,x,y,4,f,false);
      continue;
    }
    let placed=false;
    for(const text of (full?[primary,'']:[''])){
      const extra=text&&note;
      const height=(text?size+7:17)+(extra?14:0);
      const width=nWidth+Math.min(21,height)+(text?Math.ceil(Math.max(c.measureText(text).width,extra?c.measureText(note).width*.82:0))+10:0);
      const top=y-15.5*k-height-2;
      const left=Math.max(5,Math.min(w-width-5,x-width/2));
      const variants=[[left,top],[left,y+14*k+2],[x-width-18*k-1,y-height/2],[x+18*k+1,y-height/2]];
      if(chosen||near)for(const dx of [-.26,.26])variants.push([left+width*dx,top],[left+width*dx,y+14*k+2]);
      if(cc)variants.unshift([top<106?Math.min(left,w-101-width):left,Math.max(55,top)]);
      const choices=variants.map(([a,b])=>({id,x:Math.round(a),y:Math.round(b),w:width,h:height})).filter(t=>!edge(t));
      const r=choices.find(t=>!blocked.some(b=>(!cc||b.id!==id)&&overlap(t,b)))||
        (chosen&&text&&choices.find(t=>!rects.some(b=>b.id!==id&&overlap(t,b))));
      if(!r)continue;
      plaque(c,o,r,text,amount,extra);
      if(W.questAt?.(id)){
        // A quest waits in this city.
        blocked.push({id,x:r.x+r.w-7,y:r.y-8,w:17,h:17});
        const qx=r.x+r.w+1,qy=r.y+1;c.save();c.beginPath();c.arc(qx,qy,7.5,0,Math.PI*2);c.fillStyle='#a3281c';c.fill();c.strokeStyle='#fff0cd';c.lineWidth=1.6;c.stroke();
        c.fillStyle='#fff3d6';c.font='bold 12px Georgia,serif';c.fillText('!',qx,qy+.5);c.restore();
      }
      rects.push(r);blocked.push(r);placed=true;
      if(text)names--;
      break;
    }
    if(!placed&&k<3.3){
      const pin={id,x:x-8,y:y-13*k-11,w:16,h:14};
      if(!blocked.some(b=>b.id!==id&&overlap(pin,b))){
        W.factionPin(c,x,pin.y+7,5.1,f,chosen);rects.push(pin);blocked.push(pin);
      }
    }
    if(k>6.1&&o.plan)landmarks(c,o,w,h);
  }
  c.restore();
  if(!W.hideMapLabels&&px<4.3)W.chartNames(c,px,w,h,project,blocked);
  return rects;
};

// In a large pan the landscape pulls back before approaching the new city.
// Depth changes geometrically so speed on screen stays even at street scale.
W.boardFlight=function(x,y,d,toX,toY,toD,quick=false,depthScale=1){
  const dist=Math.hypot(toX-x,toY-y);
  const rise=quick?0:Math.max(0,dist*1.86/depthScale-Math.max(d,toD));
  const duration=quick ? .21 : Math.min(1.48,.37+.232*Math.abs(Math.log(d/toD))+.47*Math.min(1,dist/500));
  let elapsed=0;
  return {x:toX,z:toY,d:toD,quick,step(dt){
    elapsed+=dt;
    const u=clamp(elapsed/duration);
    if(u===1)return {x:toX,z:toY,d:toD,done:true};
    const t=quick?1-(1-u)**3:smooth(u);
    const depth=d*(toD/d)**t;
    const part=rise>0||Math.abs(toD-d)<.001?t:(depth-d)/(toD-d);
    return {x:x+(toX-x)*part,z:y+(toY-y)*part,d:depth+rise*4*t*(1-t)};
  }};
};
})(window.WARFARE);
