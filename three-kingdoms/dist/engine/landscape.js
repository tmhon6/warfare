/* The campaign scroll. Paper, ownership and ink use the same world
   coordinates on the relief and the atlas. Only the dyes change on capture. */
(function(W){
'use strict';
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function sheet(w,h){
  const el=document.createElement('canvas');
  el.width=w; el.height=h; return el.getContext('2d');
}
const lattice=Float32Array.from({length:65536},random(188));
function grain(x,y){
  const i=Math.floor(x),j=Math.floor(y),q=(i&255)+((j&255)<<8);
  const a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
  return (1-v)*((1-u)*lattice[q]+u*lattice[(q+1)&65535])+
    v*((1-u)*lattice[(q+256)&65535]+u*lattice[(q+257)&65535])-.5;
}
const clamp=t=>Math.max(0,Math.min(1,t));
const atlas=new WeakMap();
const dyes={wei:[46,76,128],shu:[39,146,108],wu:[203,74,45],free:[211,157,79],lord:[139,87,138],
  jin:[136,85,152],court:[161,59,70],yuan:[170,119,37]};
const paints={wei:'#2c4670',shu:'#236754',wu:'#ab4027',free:'#795a35',lord:'#684574'};
W.sealInk=f=>paints[f.id]||f.color;
W.routeStroke=function(c,a,b,project){
  if(!a||!b)return;
  const line=path([project(a.x,a.y),project(b.x,b.y)]);
  c.save();c.lineCap='round';stroke(c,line,'#563726',5);stroke(c,line,'#ffda79',3);c.restore();
};
// Separate the shape of the frontier from political ownership. Warp the
// shared coordinates at three scales, then record the two closest garrisons.
function* frontier(scn){
  const {w,h}=scn.map,n=w*h,ps=scn.provinces;
  const first=new Uint8Array(n),second=new Uint8Array(n),distance=new Uint8Array(n);
  const depth=new Float32Array(n),tone=new Float32Array(n);
  const c=sheet(w,h),image=c.createImageData(w,h),rgba=image.data;
  const r=random(823);
  for(let y=0,k=0;y<h;y++){if(y%8===7)yield;for(let x=0;x<w;x++,k++){
    const a=grain(x/52,y/52),b=grain(y/43,x/43+12),u=grain(x/13,y/12),v=grain(y/9,x/9);
    const m=grain(x*.49,y*.49),p=x+27*a+9*u+3*m,q=y+25*b+8*v+3*grain(y*.56,x*.51);
    let s=Infinity,t=Infinity,i=0,j=0;
    for(let l=0;l<ps.length;l++){
      const town=ps[l],d=(p-town.x)**2+(q-town.y)**2;
      if(d<s){t=s;j=i;s=d;i=l}else if(d<t){t=d;j=l}
    }
    first[k]=i;second[k]=j;
    distance[k]=Math.min(255,(Math.sqrt(t)-Math.sqrt(s))*3.8);
    const fleck=r()-.5;
    depth[k]=.68+(.13*a+.14*b+.095*v+.085*m+.055*fleck);
    tone[k]=18*u+10*v+14*m+11*fleck+19*grain(x*.03+7,y*.04);
  }}
  return function(ids){
    const palette=ids.map(id=>dyes[id]||dyes.free);
    // How far each spot is from land of another color: two sweeps over the sheet.
    const away=new Float32Array(n).fill(99);
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
      const ink=palette[first[i]];
      if(x+1<w&&palette[first[i+1]]!==ink)away[i]=away[i+1]=0;
      if(y+1<h&&palette[first[i+w]]!==ink)away[i]=away[i+w]=0;
    }
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){let d=away[i];if(x)d=Math.min(d,away[i-1]+1);if(y){d=Math.min(d,away[i-w]+1);if(x)d=Math.min(d,away[i-w-1]+1.41);if(x+1<w)d=Math.min(d,away[i-w+1]+1.41)}away[i]=d}
    for(let y=h-1,i=n-1;y>=0;y--)for(let x=w-1;x>=0;x--,i--){let d=away[i];if(x+1<w)d=Math.min(d,away[i+1]+1);if(y+1<h){d=Math.min(d,away[i+w]+1);if(x)d=Math.min(d,away[i+w-1]+1.41);if(x+1<w)d=Math.min(d,away[i+w+1]+1.41)}away[i]=d}
    // Color gathers along the frontier, as on an old atlas. Inside it is a thin
    // glaze, so hills, rivers, fields and towns keep their own detail.
    for(let i=0,k=0;i<n;i++,k+=4){
      const ink=palette[first[i]],d=away[i],rim=Math.exp(-((d/15)**1.5)),line=Math.exp(-((d/2.2)**2));
      const light=tone[i]*.7-line*46;
      rgba[k]=ink[0]+light;rgba[k+1]=ink[1]+light;rgba[k+2]=ink[2]+light;
      rgba[k+3]=clamp((.19+.46*rim+.16*line)*(.55+.66*depth[i]))*255;
    }
    c.putImageData(image,0,0);
    return c.canvas;
  };
}
function path(points,closed=false){
  const f=new Path2D();for(const [x,y] of points)f.lineTo(x,y);
  if(closed)f.closePath();return f;
}
function tint(c,x,y,w,h,col,alpha=1){
  c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=alpha;
  const fade=c.createRadialGradient(0,0,.09,0,0,1);
  fade.addColorStop(0,col);fade.addColorStop(1,col+'00');
  c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore();
}
function stroke(c,p,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.stroke(p);
}
function fill(c,p,color){
  c.fillStyle=color;c.fill(p);
}
// Small, broken brush marks divided into a wet dark mass, a light tip
// and dry ink at the trunk. Group them in the folds of the landscape.
function grove(c,x,y,size,r){
  c.save();c.translate(x,y);c.scale(size,size);
  c.fillStyle='#eee5bd47';c.fillRect(-1.9,-1.8,4,1.6);
  c.fillStyle='#223f39a8';c.fillRect(-.23,-2.7,.47,2.87);
  const green=r()>.17;
  c.beginPath();
  for(let i=0;i<9;i++){
    const dx=(r()-.5)*2.86,dy=r()*1.74-2.98;
    c.moveTo(dx,dy);c.ellipse(dx,dy,.42+r()*.52,.46+r()*.69,dx*.3,0,6.29);
  }
  c.fillStyle=green?'#17393598':'#67473691';c.fill();
  c.fillStyle=green?'#a6b577af':'#e2b067bd';
  for(let i=0;i<6;i++)c.fillRect((r()-.6)*2.78,-3.8+r()*1.69,.6+r()*.57,.37+r()*.35);
  c.restore();
}
// A mountain is painted from the shoulder down. The shaded flank uses
// longer strokes than the lit face, with gaps for exposed paper and mist.
function crag(c,x,y,width,h,r,fog){
  const left=.32+.28*r(),axis=r()*200,lean=(r()-.52)*.32;
  const crest=[],teeth=Math.ceil(width*1.9),side=r()<.8;
  const offset=r()*19;
  for(let i=0;i<=teeth;i++){
    const t=i/teeth,dx=t-left;
    const shoulder=Math.max(0,1-Math.abs(dx)/(t<left?left:1-left));
    const high=shoulder**(.92+.64*grain(axis,19)+.46*Math.sin(axis))*(.84+.14*Math.sin(10*t+axis));
    const crinkle=.56*grain(7*t,axis)+.21*grain(25*t,axis)+.11*grain(51*t,axis)+.086*(r()-.5);
    const height=Math.max(.01,high+Math.sqrt(high)*crinkle);
    crest.push([x+dx*width,y-h*height]);
  }
  const bottom=y+.09*h,mask=path([...crest,[crest[teeth][0],bottom],[crest[0][0],bottom]],true);
  const g=c.createLinearGradient(0,y-h,0,bottom);
  g.addColorStop(0,'#5d8f96');g.addColorStop(.3,'#6fa394');g.addColorStop(.58,'#a3bb95ef');
  g.addColorStop(.82,'#d9c48fa8');g.addColorStop(1,'#dcc99600');
  c.save();c.globalAlpha*=fog;fill(c,mask,g);c.clip(mask);
  const shade=c.createLinearGradient(0,y-h*1.1,0,bottom);
  shade.addColorStop(0,'#16384a');shade.addColorStop(.5,'#245048e0');shade.addColorStop(1,'#6b6a4400');
  const snow=c.createLinearGradient(0,y-h,0,y);
  snow.addColorStop(0,'#dcead0');snow.addColorStop(.45,'#f2e9c4c0');snow.addColorStop(1,'#feeccc00');
  for(let i=1;i<teeth;i++){
    const [u,v]=crest[i],d=y-v,a=i/teeth;
    const slope=(crest[Math.min(i+2,teeth)][1]-crest[Math.max(i-2,0)][1])/3;
    const dark=clamp(.33+(side?1:-1)*(slope*.58+(a>left?.26:-.15))+.76*grain(i*.12,axis+3));
    const drift=(lean+(a-left)*.59+grain(a*11,axis+6)*.42)*d;
    const z=r(),length=(.49+.74*r())*d;
    c.globalAlpha=fog*(.32+.65*z);
    c.fillStyle=r()<dark?shade:snow;
    c.beginPath();c.moveTo(u-.34,v);c.lineTo(u+1.1,v-.46);
    c.quadraticCurveTo(u+drift*.25+1.25,v+length*.61,u+drift+1.3*grain(i,offset),v+length);
    c.lineTo(u+drift*.52-.34,v+length*.67);c.lineTo(u+drift*.19-.92,v+length*.32);c.fill();
  }
  c.restore();
  c.save();c.globalAlpha*=fog;
  for(let i=1;i<teeth-2;i++){
    const [u,v]=crest[i];
    if(v>y-.17*h||r()>.8)continue;
    stroke(c,path([crest[i-1],[u,v+.3*r()],crest[i+1]]),'#182d32af',.21+.81*r());
    if(r()<.23)grove(c,u,v+.91,.31+r()*.39,r);
  }
  c.restore();
}
function* ridges(c,ps,r){
  const ranges=[
    // Western ramparts, the Hexi corridor, Qinling and Daba passes
    [48,354,126,244,12,57],[74,440,186,353,10,41],[76,547,170,395,10,49],
    [95,654,146,557,8,38],[64,177,238,168,9,31],[179,188,271,247,6,24],
    [118,318,201,302,5,34],[124,358,292,363,9,46],[255,368,453,349,12,35],
    [260,448,432,430,11,31],[340,501,424,485,7,35],
    // Northern marches and the eastern edge of the Loess Plateau
    [267,211,454,109,10,36],[450,88,670,55,13,32],[532,120,542,228,8,34],
    [377,262,530,206,8,26],[714,137,852,67,9,29],[716,262,819,233,6,22],
    // The gorges, lake country and the ranges of the south
    [258,525,378,565,8,32],[509,501,650,474,7,24],[123,616,251,669,9,40],
    [187,713,377,650,11,37],[252,750,375,697,6,26],[395,709,663,691,13,28],
    [481,772,583,769,6,23],[695,746,850,619,12,38],[698,668,807,593,8,27]
  ];
  const hills=[];
  for(const [ax,ay,bx,by,n,e] of ranges){
    for(let i=0;i<n;i++){
      const t=i/n,x=ax+t*(bx-ax)+r()*13,y=ay+t*(by-ay)+r()*15;
      let h=e*(.54+r()*.68),w=h*(1+r()*.98);
      if(ps.some(p=>Math.abs(x-p.x)<w*.46+14&&Math.abs(y-h*.39-p.y)<h*.47+13))continue;
      hills.push([x,y,w,h]);
    }
  }
  hills.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,w,h] of hills){
    tint(c,x,y-.38*h,w*.89,h*.83,'#fff0cd',.66);
    crag(c,x-9,y-h*.28,w*1.38,h*.8,r,.42);yield;
  }
  for(const [x,y,w,h] of hills){
    yield;crag(c,x,y,w,h,r,.86+.1*Math.sin(x+y));
    tint(c,x+3,y-2,w*.83,h*.17,'#fff1d4',.56);
    for(let i=0;i<7;i++)grove(c,x+w*(r()-.5),y-7*r(),.62+r()*.76,r);
    // Thin seams of mist along the valley floor.
    for(let j=0;j<3;j++){
      const u=x+(r()-.5)*w,v=y-r()*h*.37;
      tint(c,u,v,w*(.44+r()*.58),1+r()*2.22,'#fff7e5',.34);
    }
  }
}
function* lowlands(c,ps,r){
  // Carry the same fields seen outside each gate into the valley.
  for(const p of ps){
    const dry=p.x<301&&p.y<315;
    c.save();c.translate(p.x,p.y);c.rotate((r()-.5)*.65);
    const node=(x,y)=>[x+2*grain(y/8,x/31),y+5*grain(x/25,y/18)];
    for(let j=-8;j<8;j++)for(let i=-6;i<6;i++){
      const x=i*8,y=j*4.9,f=1-Math.hypot((x+4)/51,(y+2)/42);
      if(f<0||f<r()*.41)continue;
      const patch=path([node(x,y),node(x+8,y),node(x+8,y+4.9),node(x,y+4.9)],true);
      c.globalAlpha=.11+f*.45;
      fill(c,patch,r()<.31||dry?'#f1d993':r()<.48?'#bbcc82':'#8fb395');
      stroke(c,patch,'#5547228a',.36);
    }
    c.restore();yield;
  }
  for(let i=0;i<610;i++){
    if(i%5===4)yield;
    const x=50+r()*878,y=18+r()*780;
    if((x<340&&y<260&&r()>.27)||ps.some(p=>(p.x-x)**2+(p.y-y)**2<940))continue;
    const n=6+Math.floor(r()*(y>600?25:17));
    const size=.79+r()*.77;
    tint(c,x,y,15*size,10*size,'#334e39',.21);
    for(let j=0;j<n;j++){
      const u=(r()+r()-1)*19*size,v=(r()+r()-1)*9+u*.28;
      grove(c,x+u,y+v,size*(.38+r()*.77),r);
    }
  }
}
// Water as a court painter laid it: a pale shore, a broken ink line, a clear wash that
// deepens under the far bank, and fine ripples drawn along the flow.
W.silted=(clear,silt)=>{const a=[1,3,5].map(i=>parseInt(clear.slice(i,i+2),16)),b=[201,183,132];return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*silt*.62))+')'};
function* waters(c,scn,r){
  // Lines follow the same river centreline as bridges and marching units.
  const lines=W.riverLines(scn),lay=(line,grow,part,col)=>fill(c,path(W.riverBanks(line,grow,part),true),col);
  // Every shore first, then every wash, so rivers run into each other without a seam.
  for(const line of lines){yield;lay(line,3.2*Math.sqrt(line.wide),1,'#efe3bd4d');lay(line,1.7*Math.sqrt(line.wide),1,'#f3e9c9b0')}
  for(const line of lines)lay(line,.62,1,'#3d4b46c4');
  for(const line of lines){yield;lay(line,0,1,W.silted('#4f8483',line.silt));lay(line,0,.8,W.silted('#6fa29e',line.silt));lay(line,0,.46,W.silted('#98c0b6',line.silt))}
  for(const line of lines){
    yield;if(line.wide>.34)for(const b of W.riverBars(line)){c.save();c.translate(b.x,b.y);c.rotate(b.t);c.beginPath();c.ellipse(0,0,b.l,b.w+.22,0,0,7);c.fillStyle='#4f5c5066';c.fill();c.beginPath();c.ellipse(0,-.08,b.l*.94,b.w,0,0,7);c.fillStyle='#e6dab2';c.fill();c.restore()}
    c.lineCap='round';
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i-1],[a,b]=line[i],l=Math.hypot(a-x,b-y)||1,nx=-(b-y)/l,ny=(a-x)/l,w=line.ws[i];
      for(let j=0;j<Math.ceil(w*.8);j++){
        const t=r(),g=(r()-.5)*w*.82,u=x+(a-x)*t+nx*g,v=y+(b-y)*t+ny*g,q=.5+r()*1.7,k=(r()-.5)*.5;
        c.strokeStyle=j%3?'#f5f3dd8c':'#3e696a66';c.lineWidth=.16+.16*r();
        c.beginPath();c.moveTo(u-(a-x)/l*q,v-(b-y)/l*q);c.quadraticCurveTo(u+nx*k,v+ny*k,u+(a-x)/l*q,v+(b-y)/l*q);c.stroke();
      }
    }
  }
  for(const [x,y,w,h] of [[508,611,24,12],[645,571,13,26],[800,573,18,9],[738,450,14,6]]){
    const lake=path(Array.from({length:61},(_,j)=>{
      const a=j*Math.PI/30,t=1+.21*Math.cos(a*5)+.14*r();
      return [x+w*t*Math.cos(a),y+h*t*Math.sin(a)];
    }),true);
    stroke(c,lake,'#f3e9c9a8',3.2);stroke(c,lake,'#3d4b46b0',1);fill(c,lake,'#86b0a7');
    for(let i=0;i<50;i++){
      c.fillStyle='#f5f2d88f';c.fillRect(x-w*.6+r()*w*1.08,y+(r()-.5)*h*1.42,1+3*r(),.58);
    }
  }
}
function* ink(scn,coast,scale){
  const {w,h}=scn.map,ps=scn.provinces,r=random(2209);
  const c=sheet(Math.round(w*scale),Math.round(h*scale));
  c.scale(scale,scale);c.lineJoin=c.lineCap='round';c.clip(coast);
  yield;yield* lowlands(c,ps,r);
  yield* ridges(c,ps,r);
  const towns=Object.fromEntries(ps.map(p=>[p.id,p]));
  let n=0;for(const [a,b] of scn.links){W.road(c,towns[a],towns[b]);if(++n%6===0)yield}
  yield* waters(c,scn,r);yield;W.crossings(c,scn);yield;
  return c.canvas;
}
// Cache the translucent landscape separately from the colour of the ground.
// The same brushwork sits on either side of a change of owner.
W.campaignPaper=(scn,scale)=>W.drain(W.campaignPaperSteps(scn,scale));
// The same land serves every campaign year, so it is painted once per visit.
W.campaignPaperSteps=function*(scn,scale){
  const {w,h}=scn.map;
  const prior=atlas.get(scn.provinces);
  if(prior&&prior.scale>=scale)return prior;
  const outline=scn.decor?.land||[[0,0],[w,0],[w,h],[0,h]],coast=new Path2D();
  for(let i=0;i<outline.length;i++){
    const [x,y]=outline[i],[u,v]=outline[(i+1)%outline.length],n=Math.ceil(Math.hypot(u-x,v-y)/1.5);
    if(i%12===11)yield;
    for(let j=0;j<n;j++){
      const a=x+(u-x)*j/n,b=y+(v-y)*j/n;
      coast.lineTo(a+12*grain(a/23,b/24)+6*grain(a/5,b/6)+2*grain(a,b),
                   b+13*grain(b/24,a/19)+6*grain(b/5,a/5)+2*grain(b,a));
    }
  }
  coast.closePath();
  const brush=yield* ink(scn,coast,scale),dye=yield* frontier(scn);
  const plate=sheet(brush.width,brush.height);
  let key='';
  const paper={scale,
  // Only the kingdoms' colors, for the relief map. Rivers keep their own.
  tint(c,owners){
    c.save();c.clip(coast);c.drawImage(dye(owners),0,0);c.globalCompositeOperation='destination-out';
    for(const line of W.riverLines(scn)){c.globalAlpha=.8;c.fill(path(W.riverBanks(line,.5),true))}c.restore();
  },render(owners){
    const id=owners?owners.join('|'):'bare';
    if(id!==key){
      key=id;
      const c=plate;c.clearRect(0,0,c.canvas.width,c.canvas.height);
      c.save();c.scale(scale,scale);c.lineJoin='round';
      c.save();c.clip(coast);
      W.drawRelief(c);
      if(owners)c.drawImage(dye(owners),0,0);
      c.drawImage(brush,0,0,w,h);
      c.restore();
      stroke(c,coast,'#56452b3a',5);
      stroke(c,coast,'#3d443a99',1.75);
      stroke(c,coast,'#fff1cb9c',.81);
      c.restore();W.paperGrain(c,.12);
    }
    return plate.canvas;
  }};
  atlas.set(scn.provinces,paper);
  return paper;
};
})(window.WARFARE);
