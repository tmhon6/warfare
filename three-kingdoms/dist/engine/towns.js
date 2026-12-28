/* Watercolour plans of the campaign cities. Each plan is drawn in map units,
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
  return c.getContext('2d');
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
function town(p,capital,colour,large){
  const cache=plans[+large];
  const key=p.id+capital+colour;
  if(cache.has(key)){
    const tile=cache.get(key);cache.delete(key);cache.set(key,tile);return tile;
  }
  const r=seed(p.id), c=sheet(large?1536:384),size=c.canvas.width;
  const ink='#413832',dark='#302d2b',ivory='#f5e2b9',red='#963e26',gold='#dda44c';
  const wet=p.terrain==='river'||['jiaozhi','nanhai','wu','kuaiji'].includes(p.id);
  const high=p.terrain==='mountain', sand=p.x<300&&p.y<310;
  const wall=wet?'#a4a69a':high?'#a79e89':'#c5af88';
  const tile=wet?'#415965':high?'#505660':'#535450';
  const tilt=(r()-.5)*.36, lean=tilt>0?.29:-.29;
  const accents=[tile,'#624637','#595961','#52625a','#775744'];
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
  const fields=wet?['#98b4a0','#bdd1ac','#9cb7a2','#e3cf86','#c6cc95']:
    sand?['#d7b776','#e4c894','#e8dbab','#beb27c']:['#cad195','#a9bb87','#e3ca7f','#d0d3a8','#bed0a8','#a3b792'];
  wash(0,0,39,40,wet?'#bfd3b4':'#d9d2a5');
  const fieldNode=(x,y)=>[x+.64*Math.sin(y*.51+x*.2)+.3*Math.sin(y*.18),y+1.21*Math.sin(x*.26+y*.07)];
  for(let j=-35;j<35;j+=2.8){
    for(let i=-39;i<36;){
      const w=2.4+r()*4.2;
      if((Math.abs(i)>13||Math.abs(j)>10)&&r()>.09){
        const a=fieldNode(i,j),b=fieldNode(i+w,j),d=fieldNode(i,j+2.8),e=fieldNode(i+w,j+2.8);
        poly([a,b,e,d],fields[Math.floor(r()*fields.length)],'#5f6947a8',.085);
        for(let u=.12;u<1;u+=.106){
          line([[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u+.14],[d[0]+(e[0]-d[0])*u,d[1]+(e[1]-d[1])*u-.16]],r()<.35?'#fff7c47a':'#59643752',.058);
        }
        wash(i+r()*w,j+1,w*.7,2,r()<.55?'#577e57':'#ffedb2',.28);
      }
      i+=w;
    }
  }
  for(let j=0;j<200;j++)wash(r()*62-31,r()*58-29,1+r()*6,.7+r()*3,r()<.5?'#fff4cf':'#688667',.17);
  fade(19,34);
  function tree(x,y,s=1,pine=false){
    c.save();c.translate(x,y);c.scale(s,s);
    oval(.24,.07,.68,.26,'#383e2f50');line([[0,0],[.05,-.75],[-.14,-1.3]],ink,.1);
    const ochre=r()<.11;
    const tones=ochre?['#9b4d23','#c97830','#f5b447','#f5d476']:
      pine?['#203f40','#335a52','#567766','#869866']:['#365649','#59805d','#83985a','#bcba69'];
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
    poly(skirt,col,ink,.11);
    const fold=[[-a,edge(1)],[-b+lean*d,ridge],[-b,edge(.54)]];
    poly(fold,'#e7f5e33b','#27241f8c');
    poly([[a,edge(1)],[b+lean*d,ridge],[b,edge(.54)]],'#1f1a1860');
    for(let i=0;i<w*5;i++){
      const t=i/(w*5)*2-1, foot=edge(t),top=ridge+.04;
      line([[b*t+lean*d,top],[(b*.59+a*.41)*t+lean*d*.49,top+(foot-top)*.58],[a*t,foot]],i%3===0?'#26242688':'#fff7d561',.046);
    }
    const lip=[];
    for(let j=-16;j<=16;j++)lip.push([a*j/16,edge(j/16)]);
    line(lip,dark,.137);line(lip.map(([u,v])=>[u,v-.048]),'#cabe9a',.048);
    line([[-b-.13+lean*d,ridge-.11],[-b+lean*d,ridge],[b+lean*d,ridge],[b+.13+lean*d,ridge-.11]],ink,.15);
    line([[-b+lean*d,ridge-.05],[b+lean*d,ridge-.05]],'#d4bc8d',.055);
    for(const side of [-1,1])oval(b*side+lean*d,ridge-.12,.06,.109,gold);
    c.restore();
  }
  function hall(x,y,w,h,colour,levels=1,fine=false){
    wash(x+.24,y+.06,w*.94,h*1.34,'#38342b',.6);
    const base=w*.84;
    box(x-base/2,y-.21,base,.24,'#736454');
    box(x-base/2,y-.26,base,.13,'#f3dfad');
    y-=.26;
    for(let j=0;j<levels;j++){
      const b=w*.36;
      box(x-b,y-h,b*2,h,ink);
      box(x-b+.06,y-h+.05,2*b-.12,h-.12,fine?'#944027':'#d9c6a1');
      const n=fine?7:3;
      for(let z=0;z<n;z++){
        const xx=x-b+z*b*2/n;
        box(xx+.064,y-h*.78,b*2/n-.13,h*.58,z===Math.floor(n/2)?dark:fine?'#e4b768':'#564737');
        if(fine){
          box(xx+.04,y-h*.43,b*2/n-.08,.044,ink);
          box(xx+b/n,y-h*.83,.045,h*.72,ink);
          box(xx-.03,y-h,.08,h,'#692819');box(xx-.02,y-h,.026,h,'#ef9954');
        }
      }
      box(x-b,y-h,b*2,h*.22,'#2219129f');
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
  // The wet southern towns have a broad moat, the passes a stone glacis.
  const X=15,Y=11;
  function circuit(s){
    const a=X+s,b=Y+s;
    return [[-a+2,-b],[a-2,-b],[a,-b+2],[a,b-2],[a-2,b],[-a+2,b],[-a,b-2],[-a,-b+2]];
  }
  const moat=wet?3:high?1.14:2;
  poly(circuit(moat+1),'#c9b889','#7a734d',.1);
  poly(circuit(moat+.7),high?'#a6997b':wet?'#78a2a2':'#87aaa5','#405d59',.14);
  line([...circuit(moat+.54),circuit(moat+.54)[0]],'#f5efd998',.1);
  for(let n=0;n<450;n++){
    const x=(r()-.5)*2*(X+moat),y=(r()-.5)*2*(Y+moat);
    if(Math.abs(x)>X+.4||Math.abs(y)>Y+.4)line([[x,y],[x+.12+r()*.55,y-.06]],'#fff7db86',.058);
  }
  for(let j=0;j<4;j++){
    c.save();c.rotate(j*Math.PI/2);
    const y=j%2?X:Y;
    line([[0,y],[0,y+4],[lean*7,y+9],[lean*11,y+14]],'#a2845a',1.35);
    line([[0,y],[0,y+4],[lean*7,y+9],[lean*11,y+14]],'#efdaac',1.05);
    box(-.87,y,1.74,moat+1.36,'#965833');
    for(let k=0;k<moat+1.36;k+=.21)box(-.84,y+k,1.68,.16,'#dab679');
    for(const s of [-1,1])line([[s*.89,y],[s*.89,y+moat+1.38]],ink,.13);
    c.restore();
  }
  poly(circuit(.52),'#746f60');
  poly(circuit(-.4),'#d7c396');
  for(let i=0;i<230;i++)wash(r()*28-14,r()*19-10,1+r()*2,.5+r(),r()>.5?'#fff1c6':'#a08e63',.33);
  for(const x of [-10,-5,0,5,10])line([[x,-10],[x,10]],'#f2dfb7',x?1:2.2);
  for(const y of [-6,0,5])line([[-15,y],[15,y]],'#f5e2ba',y?1:1.7);
  function wallLine(x,y,n){
    box(x,y-1.63,n,1.63,'#5b5347');box(x,y-1.6,n,1.34,wall);
    for(let j=0;j<n*3;j++){
      const u=x+r()*(n-.45),v=y-1.4+Math.floor(r()*4)*.26;
      box(u,v,.17+r()*.37,.18,r()<.5?'#67573c54':'#f2e0be66');
    }
    box(x,y-1.76,n,.21,ink);box(x,y-1.79,n,.14,'#d5c5a3');
    for(let j=0;j<n-.45;j+=.74){
      box(x+j,y-2.1,.47,.48,ink);box(x+j+.02,y-2.06,.39,.38,wall);
      box(x+j+.02,y-2.09,.4,.12,'#f9eaca');
    }
  }
  function gate(x,y,w,front){
    box(x-w*.41,y-2,w*.82,2.12,'#524b41');box(x-w*.38,y-1.96,w*.76,2,wall);
    if(front){
      box(x-.74,y-1.15,1.48,1.22,dark);oval(x,y-1.1,.74,.62,dark);
      box(x-.55,y-.95,1.1,.92,'#632f22');
      line([[x,y-1.5],[x,y]],'#c59252',.05);
    }
    hall(x,y-1.64,w,.95,tile,front?2:1,true);
    if(front)for(const side of [-1,1])flag(x+side*w*.38,y-1.8,2.38);
  }
  wallLine(-X,-Y,X*2);gate(0,-Y,4.3,false);
  for(const s of [-1,1]){
    box(s*X-.68,-Y,1.36,2*Y,'#61594b');box(s*X-.56,-Y,1.11,2*Y,wall);
    for(let j=-Y;j<Y;j+=.64)box(s*X-.52,j,.86,.38,'#f3ddb4');
    gate(s*X,-Y,3.4,false);
  }
  // Subdivided residential blocks, a market, a tower and a parade yard.
  const flipped=r()>.5?1:-1;
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const y=-7.9+i*3.23,x=side*(10+r()*.58);
      box(x-3.36,y-2.38,6.72,2.86,'#79644368');
      box(x-3.29,y-2.32,6.58,2.69,i%2?'#e9d3a3':'#cbbe96');
      if(i===3&&side===flipped){
        for(let m=0;m<12;m++){
          const u=x-2.48+(m%6)*.96,v=y-.15-Math.floor(m/6)*1.06;
          box(u,v-.46,.19,.5,red);oval(u+.093,v-.51,.16,.16,dark);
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
        oval(x,y-.86,2.18,.91,'#649694');
        line([[x-2,y-1.05],[x-1.1,y-1.32],[x+.26,y-1.18]],'#d3e4ce',.08);
        for(let j=0;j<6;j++)tree(x+(j%2?1:-1)*(1.65+r()),y-1.64+j*.31,.56+r()*.65);
        box(x-.18,y-1.86,.36,1.98,'#ac6236');
        for(let j=0;j<10;j++)box(x-.16,y-1.8+j*.18,.32,.11,'#efca82');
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
      hall(side*3.44,-7.9+3.58*j,4.35,1.28,j===2?'#80402c':tile,1,true);
    }
    for(const y of [1.54,4.59,8.1])for(const x of [2.7,5.54]){
      if(x>5&&y<2)tree(side*x,y,1.43,true);
      else hall(side*x,y,2.73,.91,side===flipped?tile:'#825036');
    }
    gate(side*X,0,3.85,false);
  }
  // Audience hall on a stepped stone terrace.
  for(let i=0;i<4;i++)box(-5.63+i*.24,-5.8,11.26-i*.48,6.15-i*.21,i%2?'#f0dbb8':'#9d8f74');
  for(let i=0;i<10;i++)box(-1.3,-.5+.128*i,2.6,.088,i%2?'#968671':'#f1dfbf');
  hall(0,-.65,9.94,1.53,capital?'#b36924':wet?'#385766':'#763e2c',capital?3:2,true);
  for(const s of [-1,1]){flag(s*4.94,-.38,3.24);tree(s*5,3,1.13,true)}
  for(let i=0;i<5;i++){
    const x=flipped*(7.51+1.41*i),y=5.37;
    box(x-.53,y-.56,1.06,.76,ink);box(x-.47,y-.37,.94,.48,'#c28d49');
    poly([[x-.6,y-.55],[x-.4,y-1.26],[x+.4,y-1.26],[x+.6,y-.55]],i%2?'#b84025':'#e7bf75');
  }
  for(let j=0;j<46;j++){
    const x=(r()-.5)*2.04,y=r()*8+.64;
    oval(x+.05,y,.19,.082,'#533a2780');box(x-.067,y-.24,.145,.24,j%3?ink:red);
    oval(x,y-.29,.103,.1,j%4?dark:gold);
  }
  wallLine(-X,Y,2*X);
  for(const s of [-1,1])gate(s*X,Y,3.67,false);
  gate(0,Y,5.81,true);
  for(const side of [-1,1])for(let i=0;i<11;i++){
    const x=side*(3.7+r()*12.5),y=Y+moat+1.8+r()*3.15;
    if(i%4===0)hall(x,y,2.14,.66,tile);
    else tree(x,y,.44+r()*.72,high);
  }
  for(const side of [-1,1]){
    for(let j=0;j<36;j++){
      const u=side*(X+moat+1.68+r()*2.72),v=-13+j*.79;
      if(Math.abs(v)>2.12&&r()<.72)tree(u,v,.55+r()*.92,high);
    }
    if(wet)for(let i=0;i<3;i++){
      const x=side*(X+1.91),y=-8.5+i*2.4;
      poly([[x,y-1],[x+.29,y-.6],[x+.25,y+.69],[x,y+1],[x-.25,y+.68],[x-.27,y-.58]],'#784932');
      box(x-.22,y-.51,.44,.84,'#e0c48a');
      line([[x-.35,y+.12],[x+.61,y+.65]],ink,.064);
    }
  }
  c.restore();
  pigment(c,.095);
  if(cache.size>=(large?3:32))cache.delete(cache.keys().next().value);
  const plan={image:c.canvas,tilt,flipped};cache.set(key,plan);return plan;
}

// Screen-space paint over the relief, like the small map miniatures. Scale
// around the ground anchor, never the top of a sprite. Fade before swapping.
W.cityBlend=k=>smooth((k-3.1)/1.95);
W.cityStudy=function(c,game,p,f,x,y,k,rects,blocks,w,h,selected,capital){
  const mix=W.cityBlend(k);
  if(!mix||x<-36*k||x>w+36*k||y<-35*k||y>h+35*k)return false;
  // Reserve the largest sheets for cities occupying the centre of the viewport.
  const sharp=k>6.4&&Math.abs(x-w/2)<30*k&&Math.abs(y-h/2)<26*k;
  const {image,tilt,flipped}=town(p,capital,f.color,sharp);
  c.save();c.globalAlpha=mix;
  c.drawImage(image,x-36*k,y-36*k,k*72,k*72);
  c.restore();
  const id=p.id;
  if(mix<.51)return false;
  const city={id,x:x-16*k,y:y-14*k,w:32*k,h:27*k};
  rects.push(city);blocks.push(city);
  const showNames=!W.hideMapLabels;
  const mx=Math.min(1,(k-3.9)/1.25);
  c.save();c.globalAlpha=clamp(mx);c.lineJoin='round';
  c.font='bold 14px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
  const name=W.mapName(p,false).primary, n=game.badge?game.badge(id):W.mapArmy(game.s.prov[id].troops);
  const label=name+'  ·  '+n;
  const width=c.measureText(label).width+39;
  const top=Math.max(68,y-17*k-12);
  if(x>0&&x<w&&y>-5*k&&top<h-38){
    const dx=Math.max(width*.5+6,Math.min(w-width*.5-(selected&&top<119?99:6),x));
    if(showNames){
      const box={id,x:dx-width*.5,y:top-13,w:width,h:26};
      c.fillStyle='#fcf1d6f5';c.strokeStyle=selected?'#a4482b':'#665442';c.lineWidth=1.4;
      c.beginPath();if(c.roundRect)c.roundRect(box.x,box.y,width,26,3);else c.rect(box.x,box.y,width,26);
      c.fill();c.stroke();c.fillStyle='#31291c';c.fillText(label,dx+9,top+.6);
      blocks.push(box);rects.push(box);
    }
    W.factionPin(c,showNames?dx-width*.5+14:dx,top,7,f,capital);
  }
  if(showNames&&k>=9.6){
    const local=(a,b)=>W.ui==='ko'?b:a;
    const points=[[0,-.4,local('Great hall','정청')],[10*flipped,2.6,local('Drill yard','연무장')],
      [-10*flipped,-4.8,local('Tower','누각')],[0,12,local('South gate','남문')],[10*flipped,6.5,local('Market','시장')]];
    c.font='600 12px Georgia,serif';c.globalAlpha=smooth((k-9.6)/2.8);
    const tags=[];
    for(const [a,b,title] of points){
      const u=x+k*(a*Math.cos(tilt)-b*Math.sin(tilt)),v=y+k*(b*Math.cos(tilt)+a*Math.sin(tilt))+9;
      const span=c.measureText(title).width+11;
      if(u<span/2+5||u>w-span/2-5||v<96||v>h-58||u<63&&v>h-160||u+span/2>w-98&&v<109||
        tags.some(t=>Math.abs(u-t.u)<(span+t.span)/2+3&&Math.abs(v-t.v)<23))continue;
      tags.push({u,v,span});
      c.fillStyle='#fff2cfe8';c.fillRect(u-span/2,v-9,span,18);
      c.fillStyle='#9d4025';c.fillRect(u-span/2,v-9,2,18);c.fillStyle='#372b20';c.fillText(title,u,v+.5);
    }
  }
  c.restore();return true;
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
