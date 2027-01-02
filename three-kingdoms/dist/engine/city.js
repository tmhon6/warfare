/* A view north from the southern approach. This is another projection of
   the campaign, never a new game state. Keep the measured plan underneath. */
(function(W){
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const ink='#201d1b',paper='#f3e8d0',gold='#d9a459',red='#932f20';
function stream(name){
  let n=17;
  for(const ch of name)n=Math.imul(n,31)+ch.charCodeAt(0);
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
}
// The plan determines the skyline, the line of approach and the riverfront.
// Nothing here should reveal a hidden enemy garrison.
W.cityApproach=function(p,year,capital){
  const {kind,stage}=W.cityForm(p,year);
  const port=['port','wu','jianye'].includes(kind);
  const mountain=['pass','hanzhong'].includes(kind);
  // The court stands away from the landmark, so no two skylines balance alike.
  const place=W.placeOf?.(p.id,year);let turn=0;for(const ch of p.id)turn=(turn*7+ch.charCodeAt(0))%53;
  const court=({chengdu:65,xuchang:-72,jianye:48,luoyang:22,changan:0})[kind]??(place?-place.side*(26+turn):0);
  const tiers=kind==='jianye'?stage===2?3:2:capital||kind==='luoyang'||kind==='ye'?3:mountain||turn%3?2:1;
  const fleet=port||kind==='hanzhong'||p.terrain==='river';
  return {kind,stage,port,mountain,court,tiers,fleet,water:place?W.placeWater(p.id):fleet,year};
};
W.cityZoom=(w,h)=>Math.max(5.4,Math.min((w-48)/40,(h-90)/32,22));
function pen(c){
  function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
  function path(a,fill,stroke=ink,width=1){
    c.beginPath();
    for(const v of a)if(v.length===2)c.lineTo(...v);else c.quadraticCurveTo(...v);
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function oval(x,y,w,h,fill){
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fillStyle=fill;c.fill();
  }
  function tone(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
  }
  function glow(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');rect(x-r,y-r,2*r,2*r,g);
  }
  return {rect,path,oval,tone,glow};
}
// Paint once per visit or season. All geometry uses 800 vertical units,
// x=0 on the bridge. The outer wards continue past narrow phone screens.
function paint(c,scene,span){
  const {id,form,season,dye}=scene,{court,kind,mountain,port,water,stage,tiers}=form;
  const rand=stream(id),dry=stream('brush'+id),{rect,path,oval,tone,glow}=pen(c);
  const site=W.placeStreet({c,span,ink,rect,path,oval,tone,glow,line,roof,hall,masonry,tower,grove,pine,flag:(...a)=>flag(...a),smoke:scene.smoke=[],dye,season,narrow:span<520},id,scene.form.year,null,season);
  const place=site.place,air=site.k.air,skin=place.skin,warm=['palm','orange'].includes(place.trees);
  const frost=season===3&&!warm||!!air.snow,fall=season===2&&!warm;
  const tile=skin.tile,wood=skin.wood,stone=frost?'#d3d6d0':skin.stone;
  const ropes=scene.flags=[],smoke=scene.smoke;
  const flag=(x,y,h,sign=1)=>ropes.push([x,y,h,sign]);
  c.lineCap=c.lineJoin='round';
  function line(x,y,u,v,col,w=1){path([[x,y],[u,v]],null,col,w)}
  function picture(sheet,sx,sy,sw,sh,x,y,w,h,alpha=1){
    if(!sheet?.naturalWidth)return;
    c.save();c.globalAlpha*=alpha;c.drawImage(sheet,sx,sy,sw,sh,x-w/2,y-h,w,h);c.restore();
  }
  function copse(x,y,w,variant){
    const n=variant??(mountain?3:5);
    const h=w*.64;
    oval(x,y-3,w*.39,h*.086,'#281f1636');
    picture(W.biomes,512*(n%3)+2,[0,336,663][Math.floor(n/3)],507,314,x,y+h*.13,w,h,.95);
  }
  function pine(x,y,w){
    c.save();c.translate(x,y);if(x>0)c.scale(-1,1);
    picture(W.landmarks,5,422,402,341,0,4,w,w*.84);c.restore();
  }
  // Ink stippling breaks up the silhouettes of the treetops.
  function grove(x,y,s){
    const colors=frost?['#373d40','#646d68','#c9c7b7','#fcf4e2']:
      fall?['#4c3321','#884121','#bf5823','#eca747']:['#253533','#4a5942','#737a42','#b1a85c'];
    for(let i=0;i<18;i++){
      const u=x+(rand()-.5)*s,v=y-rand()*s*.19;
      oval(u,v,s*.095,s*.105,colors[0]);
      for(let j=0;j<13;j++)oval(u+(rand()-.5)*s*.17,v-j*s*.009,rand()*s*.06+1,rand()*s*.04+1,colors[j<6?1:j<11?2:3]);
    }
  }
  function lantern(x,y,s){
    rect(x-.5,y-6,1,15*s,ink);oval(x,y,4.3*s,5.8*s,'#822815');
    oval(x-.4*s,y,3*s,5*s,'#d83d1a');oval(x-1*s,y-1,1.25*s,3.7*s,'#ffad45');
    rect(x-2*s,y+5*s,4*s,1.6*s,gold);glow(x,y,13*s,'#ff913c4d');
  }
  // Curved roof planes, ridge beasts, bracket ends and tiled eaves.
  function roof(x,y,w,h,hero,straw=false){
    c.save();c.translate(x,y);
    const a=w/2,b=a*(hero?.62:.71),up=h*.36;
    const arch=i=>-up*i*i*i*i;
    const peak=i=>-h*(1+.10*i**6);
    const face=straw?tone(-h,h,frost?paper:'#c79858','#826742','#463220'):
      tone(-h,h,frost?'#fbf6e5':'#837d66',tile,'#151617');
    path([[-a,-up],[-b,peak(1)],[0,-h*.91,b,peak(1)],[a,-up],[a*.77,2,0,1],[-a*.77,2,-a,-up]],face,ink,1.6);
    path([[-a,-up],[-b,peak(1)],[-.28*a,-2]],'#fce0a437',null);
    path([[a,-up],[b,peak(1)],[.36*a,-2]],'#11131373',null);
    const n=Math.ceil(w/(hero?5:7));
    for(let j=-n;j<n;j+=2){
      const i=j/n;
      path([[i*b,peak(i)],[i*(a+b)*.49,-h*.4+arch(i)*.63,i*a,arch(i)]],null,rand()<.43?'#191c1bb5':'#eadfc589',hero?1.45:1);
    }
    // Uneven ink collects beneath the overlap of each row of tiles.
    for(let j=0;j<Math.floor(h*.24);j++){
      const t=j/(h*.24);
      const i=dry()*.9-.45,u=(b+(a-b)*t),v=-h+h*t;
      line(i*u,v,(.8*dry()+i)*u,v-.4,'#d3b68257',1);
    }
    for(const side of [-1,1]){
      const eave=[[0,0],[side*a*.76,1,side*a,-up],[side*(a+4),-up-4]];
      path(eave,null,ink,hero?7:4);
      path(eave,null,frost?'#fffbea':hero?'#d79749':'#b6a387',hero?2:1);
      path([[0,-h],[side*b*.84,-h,side*b,-h*1.13],[side*(b+3),-h*1.31]],null,ink,hero?5:3);
      path([[0,-h-1],[side*b*.84,-h-1,side*b,-h*1.13-1],[side*(b+3),-h*1.31-1]],null,hero?'#f5bc62':'#ecdbb9',1.5);
      if(hero){
        path([[side*(a-2),-up],[side*(a+9),-up-5,side*(a+6),-up-13],[side*(a+3),-up-8]],gold,ink,1);
        for(let j=0;j<4;j++)oval(side*(a-11-j*6),-up-9-j*3.8,2.7,3.6,gold);
      }
    }
    c.restore();
  }
  function hall(x,y,w,levels,hero=false,straw=false){
    const unit=w*(hero?.123:.165),bays=hero?9:w>67?5:3;
    oval(x+w*.055,y-1,w*.47,w*.054,'#251d1866');
    for(let j=0;j<levels;j++){
      const width=w*(1-j*(hero?.13:.095)),a=width*.38,h=unit*(1-j*.065),step=2*a/bays;
      rect(x-a-3,y-h,2*a+6,h+1,ink);
      for(let i=0;i<bays;i++){
        const u=x-a+i*step;
        const panel=i===Math.floor(bays/2)&&!j;
        rect(u+1,y-h*.82,step-2,h*.8,panel?'#171513':tone(y-h*.8,h*.8,'#302423',hero?'#e39a44':'#ffe4ac',wood));
        if(!panel){
          for(let k=1;k<4;k++)rect(u+step*k/4-.7,y-h*.86,1.35,h*.86,ink);
          rect(u,y-h*.49,step,1.6,ink);rect(u,y-h*.24,step,h*.24,hero?wood:'#d2b88d');
        }
      }
      for(let i=0;i<=bays;i++){
        const u=x-a+i*step;
        rect(u-2.7,y-h,5.4,h,ink);rect(u-1.9,y-h,3.7,h,wood);
        rect(u-1.8,y-h*.74,1.1,h*.71,'#e27940');rect(u-3.4,y-2,6.8,2,'#b4a07c');
        if(hero){
          rect(u-6,y-h+2,12,3,'#433f2f');rect(u-4,y-h+5,8,2,gold);
          if(i%2===0||i===bays)lantern(u+4,y-h*.57,.82);
        }
      }
      rect(x-a-4,y-h,2*a+8,h*.28,tone(y-h,h*.28,'#191614','#1f1b1999'));
      if(hero||levels>1){
        rect(x-a-6,y,2*a+12,4,ink);rect(x-a-6,y,2*a+12,1.4,gold);
        if(j)for(let i=-a;i<=a;i+=8)rect(x+i,y-6,1.8,7,wood);
        if(j)rect(x-a-2,y-6,2*a+4,2,red);
      }
      y-=h;
      const rise=width*(j===levels-1?.176:.104);
      roof(x,y,width,rise,hero,straw);
      y-=rise*.82;
    }
  }
  function masonry(x,y,w,h,battlements=true){
    rect(x,y,w,h,tone(y,h,'#8e7962',stone,'#ad9575','#65594a'));
    const rows=Math.ceil(h/7),dh=h/rows;
    for(let j=0;j<rows;j++){
      const v=y+j*dh;
      for(let a=x-(j%2)*7;a<x+w;a+=15){
        const u=Math.max(x,a),b=Math.min(x+w,a+15)-u;
        rect(u,v,b,dh,rand()<.4?'#2f21151f':'#fcf2d824');
        rect(u,v,.9,dh,'#24190f78');rect(u,v,b,1,'#2a201453');
        line(u+1,v+2,u+b*.74,v+2,'#fff5d66c',.8);
      }
    }
    for(let i=0;i<w*.85;i++){
      const u=x+dry()*w,v=y+dry()**2*h;
      line(u,v,u-dry()*3,v+dry()*Math.min(19,h+y-v),dry()<.68?'#301b116b':'#fff2c997',dry()*1.4);
    }
    rect(x,y-3,w,5,ink);rect(x,y-2,w,2,'#ead8ae');rect(x,y+h-3,w,3,ink);
    if(battlements)for(let i=x;i<x+w-10;i+=17){
      rect(i,y-12,11,11,ink);rect(i+1,y-11,8,9,stone);rect(i,y-11,10,2,paper);
    }
  }
  function tower(x,y,w,levels=1){
    masonry(x-w*.36,y-w*.4,w*.72,w*.4,false);hall(x,y-w*.4-1,w,levels);
  }
  function steps(x,y,w,h){
    for(let i=0;i<h;i+=4){
      const b=(w+i*.58)/2;
      rect(x-b,y+i,b*2,4,stone);rect(x-b,y+i,b*2,1,paper);rect(x-b,y+i+2,b*2,1.8,'#6f5746');
    }
  }
  // Distant wash and the band of roofs behind the court.
  const sky=port?W.surfaces?.ridge:W.surfaces?.peaks;
  const skyW=Math.max(1290,span*2);
  rect(-span,-160,span*2,1110,paper);
  picture(sky,0,0,sky?.naturalWidth,sky?.naturalHeight,0,340,skyW,Math.max(415,skyW/3),.3);
  rect(-span,-160,span*2,540,tone(-100,480,...air.sky));
  const sun=-place.side*(118+place.gate*26);
  if(air.night)for(let i=0;i<90;i++)oval((rand()*2-1)*span,rand()*210-80,.7+rand(),.7+rand(),'#fff8dcb0');
  if(air.sun){const [disc,halo,high,size]=air.sun;glow(sun,high,size*3.8,halo);oval(sun,high,size,size,disc)}
  for(let i=0;i<28;i++){
    const x=sun+(rand()-.5)*230,y=(air.sun?air.sun[2]:120)+4+(rand()-.36)*100;
    oval(x,y,10+rand()*95,.35+rand()*2,air.night?'#8d94b454':'#fff2d789');
  }
  // Every city has a horizon of its own: see places.js.
  c.save();site.far();c.restore();
  for(let j=0;j<3;j++){
    for(let i=-span-60;i<span+80;i+=47+rand()*48){
      const y=274+j*39+rand()*40-Math.min(55,Math.abs(i)*.085);
      if(rand()<.4)grove(i,y,98);
      if(rand()<.12)tower(i,y,58,2);
      else hall(i,y,61+rand()*64,rand()<.15?2:1);
    }
    rect(-span,118,2*span,282,air.night?tone(118,282,'#1d274500','#26315022','#2b37567c','#39446099'):air.fog?tone(118,282,'#f1f1ea00','#eeeee622','#ecece09c','#e6e4d6c8'):tone(118,282,'#fff0d400','#ffdfac11','#f7e4c188','#efdbb0b8'));
  }
  rect(-span,351,span*2,600,tone(351,310,'#e1c698','#f0d7ac','#a98861'));
  for(let i=0;i<span*1.4;i++){
    const x=rand()*span*2-span,y=364+rand()*266;
    line(x,y,x+rand()*15,y-1,rand()>.4?'#33211238':'#ffedc3ba');
  }
  masonry(-span,337,2*span,33);
  for(const s of [-1,1]){
    const x=court+s*202;
    if(s===place.side&&!place.near)continue;
    tower(x,363,80+rand()*18,2);site.k.plant(x+s*46,372,84);site.k.plant(x+s*92,376,70);
  }
  // A tower, a river commandery and a court have different silhouettes.
  const palaceWidth=mountain?198:tiers===3?270:port?220:249;
  c.save();site.mark();c.restore();
  if(kind==='changan'){
    for(const s of [-1,1]){
      masonry(121*s-87,312,174,57,false);hall(121*s,312,180,2,true);steps(121*s,311,42,60);
    }
  }else{
    masonry(court-137,307,274,64,false);
    for(const side of [-1,1]){
      if(mountain)tower(court+side*118,315,75,2);
      else hall(court+side*112,309,84,1);
    }
    hall(court,304,palaceWidth,tiers+(mountain?1:0),true);
    steps(court,307,58,64);
    for(const s of [-1,1]){flag(court+s*99,310,59,s);if(s!==place.side||place.near)site.k.plant(court+s*144,368,74)}
  }
  // Banks of light lift the upper court away from the nearer roofs.
  rect(-span,284,2*span,108,tone(284,108,'#ffe2ac00','#ffe2ac37','#ffe2ac00'));
  // An avenue in perspective. Each ward has its own roofline and trade.
  const avenue=y=>court*clamp((546-y)/179);
  const edge=y=>34+(y-367)*.34;
  for(let j=0;j<24;j++){
    const y=369+6.6*j+j*j*.119,x=avenue(y),b=edge(y);
    const u=avenue(y+8),v=edge(y+8);
    path([[x-b,y],[x+b,y],[u+v,y+10],[u-v,y+10]],j%3?'#e5c99c':'#edd6b2','#856e5566',1);
    for(let k=-3;k<=3;k++)line(x+b*(k+j%2*.5)/4,y,u+v*(k+j%2*.5)/4,y+8,'#7c63464a');
  }
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const y=403+j*57,base=avenue(y)+s*(edge(y)+5);
      for(let a=0;a<span;){
        const w=84+rand()*86,x=base+s*(a+w*.46),b=y+rand()*15;
        if(a&&rand()<.24)for(let q=-1;q<2;q++)site.k.plant(x+q*w*.3,b+4+q*3,62+rand()*26);
        else{
          // The side streets recede toward the palace. Shorter, pitched
          // market roofs get long shadows, with wood and plaster ends.
          c.save();c.translate(x,b);c.transform(1,s*(.05+dry()*.14),0,1,0,0);
          const upper=rand()<.12+.05*place.gate,tw=w*(upper?.84:1);
          path([[-tw*.4,0],[tw*.4,0],[tw*.6,18],[-tw*.29,12]],'#43322554',null);
          rect(-tw*.4,-tw*.2,tw*.8,tw*.2,'#eed4a2');
          if(upper)hall(0,0,tw,2);
          else{
            const rows=Math.max(2,Math.floor(tw/32));
            for(let k=0;k<rows;k++){
              const tx=-tw*.4+tw*.8/rows*k;
              rect(tx,-tw*.2,3,tw*.2,ink);rect(tx+6,-tw*.113,tw*.45/rows,tw*.077,wood);
              rect(tx+6,-tw*.107,tw*.45/rows,tw*.033,ink);
            }
            rect(-tw*.4,-tw*.2,tw*.8,tw*.06,'#281b11a9');
            roof(0,-tw*.19,tw,tw*(.19+dry()*.12),false,dry()<.37);
          }
          c.restore();
          if(rand()<.42)smoke.push([x+w*.29,b-w*.45]);
          if(rand()<.6)grove(x-s*w*.43,b+6,65);
        }
        a+=w*.93;
      }
    }
    const x=s*268;
        if(s>0&&kind==='wu')picture(W.citySheets?.[1],834,4,273,264,260,505,161,150);
    if(kind==='chengdu'&&s<0){
      tower(-215,491,88);masonry(-193,434,32,108);
    }
    if(kind==='xuchang'&&s>0)tower(255,506,164,2);
    if(kind==='wu'&&s>0)masonry(189,459,160,47);
    for(let j=0;j<4;j++){
      const u=s*(119+j*45),v=531+rand()*11;
      rect(u-19,v-20,38,20,'#523220');
      path([[u-18,v-30],[u+18,v-30],[u+23,v-12],[u-23,v-12]],j%2?paper:s<0?'#b04a2f':dye);
      for(const k of [-1,1])rect(u+k*16,v-15,1.8,20,ink);
      line(u-22,v-12,u+22,v-12,gold,2);
      for(let k=0;k<6;k++)oval(u-14+rand()*27,v-4-rand()*5,4,3,rand()<.4?'#db9b33':'#c6753a');
    }
    for(const [d,h] of [[38,118],[76,96],[112,112]])site.k.plant(s*(268+d),556,h);
    if(!frost&&place.trees!=='none')grove(s*167,468,54);
  }
  if(kind==='luoyang'&&stage)for(const y of [400,460])tower(0,y,91);
  if(kind==='pass')tower(-30,419,85);
  // The south wall, gatehouse and banks below it.
  const riverY=628;
  masonry(-span,542,span*2,73);
  for(let x=-Math.ceil(span/430);x<=Math.ceil(span/430);x++)if(x)tower(385*x,618,123,2);
  for(const s of [-1,1]){
    const x=235*s;
    tower(x,618,116);flag(x-s*60,542,87,-1);
    if(place.trees!=='none')for(let j=0;j<4;j++)grove(s*(110+rand()*305),627,69+rand()*50);
    if(water)rect(s*80-(s<0?span:0),619,span,9,'#43392a');
  }
  // The upper storeys cast shadows over the wall.
  for(const x of [-235,235])path([[x-49,552],[x+45,549],[x+88,612],[x-16,612]],'#2b241c53',null);
  path([[-83,524],[91,524],[159,613],[-30,613]],'#281c125c',null);
  masonry(-91,523,182,96,false);
  if(place.arches)for(const s of [-1,1]){masonry(s*132-46,536,92,82);hall(s*132,534,116,1,true);path([[s*132-15,618],[s*132-15,588],[s*132-13,566,s*132,566],[s*132+13,566,s*132+15,588],[s*132+15,618]],'#221c18',stone,5)}
  hall(0,521,place.arches?224:211,place.gate,true);
  rect(-90,520,180,27,tone(520,27,'#231d17cb','#2f281500'));
  for(const s of [-1,1]){flag(s*92,527,88,s);lantern(s*54,555,1.65)}
  path([[-35,620],[-35,578],[-33,534,0,535],[34,535,35,578],[35,620]],'#221c18',stone,7);
  path([[-23,619],[-23,574],[0,534,24,574],[24,619]],tone(560,54,'#3c2c1c','#e9b664','#f7db9d'),ink,2);
  for(let i=0;i<13;i++){
    const a=i/12*Math.PI;
    line(Math.cos(a)*34,573-35*Math.sin(a),Math.cos(a)*41,573-42*Math.sin(a),ink,1.4);
  }
  rect(-24,519,48,14,ink);rect(-24,518,48,1,gold);
  for(let i=-1;i<=1;i++)oval(i*12,526,2.2,2.1,gold);
  if(site.dry)site.front();
  else if(water){
    rect(-span,riverY-1,span*2,390,air.night?tone(626,257,'#0d1526','#2b3b5c','#1f2d4a','#101a30','#0a1120'):air.fog?tone(626,257,'#4b5f5e','#a3bab4','#86a19c','#4c6a69','#2f4848'):tone(626,257,'#253d3a','#6d9690','#537c7a','#1d3e42','#192d2f'));
    // Paint a rippled reflection from the actual gate and its towers.
    c.save();c.globalAlpha=.34;
    const m=c.getTransform();
    for(let j=0;j<196;j+=3){
      const v=riverY-j*1.1-5;
      c.drawImage(c.canvas,0,m.d*v+m.f,c.canvas.width,4*m.d,-span+rand()*j*.095,riverY+j,2*span,3.1);
    }
    c.restore();
    for(let i=0;i<span*2;i++){
      const x=rand()*span*2-span,y=riverY+rand()*246;
      line(x,y,x+rand()*37,y+rand()*1.8,Math.abs(x-sun)<rand()*115?'#fbd584c5':rand()<.4?'#fffac05a':'#141d2539',.44+rand()*1.6);
    }
  }else{
    rect(-span,616,2*span,350,tone(616,350,'#4c4031','#9a8854','#c0925e','#483022'));
    for(let i=0;i<span*3;i++){
      const x=dry()*span*2-span,y=618+dry()*217;
      line(x,y,x+dry()*21,y+dry()*2,dry()>.52?'#f9ddac92':'#2e271ba3',.8);
    }
    for(const s of [-1,1]){
      picture(W.biomes,514,664,508,327,s*212,731,290,121);
      for(let i=0;i<12;i++){
        const x=s*(177+rand()*span),y=653+rand()*88;
        if(i%3===0)for(let q=-1;q<2;q++)site.k.plant(x+q*44,y+q*4,92+rand()*40);
        else hall(x,y,85+rand()*105,1);
      }
    }
  }
  if(water)site.afloat();
  c.save();site.mark(true);c.restore();
  for(let j=0;j<29;j++){
    const y=614+j*10,w=29+2.98*j;
    rect(-w,y,2*w,11,j%3?'#c3a47a':'#ebc58d');
    line(-w,y,w,y,'#77553f',2);
    for(let k=-2;k<=2;k++)line(w*(k+j%2*.5)/3,y,(w+3)*(k+j%2*.5)/3,y+10,'#6b5741a3');
  }
  for(const s of [-1,1]){
    line(s*32,608,s*106,868,ink,10);
    line(s*32,605,s*106,865,stone,7);
    for(let i=0;i<9;i++){
      const u=i*19+i*i*2.35,x=s*(32+u*.3),y=614+u;
      line(x,y,x,y-20-i*2,ink,7+i);
      line(x-1,y,x-1,y-19-i*2,stone,4+i);
      oval(x,y-21-i*2,5+i*.42,4+i*.4,paper);
    }
    if(!water&&!site.dry){
      site.k.plant(s*152,745,126);
      hall(s*175,719,147,1,false,true);
      for(let j=0;j<3;j++){
        const u=s*(101+39*j),v=732+14*j;
        rect(u-18,v,36,27,'#392a1b');path([[u-25,v],[u-17,v-14],[u+12,v-14],[u+20,v]],j%2?paper:dye);
        lantern(u-12,v+9,1);
      }
    }
    if(['jiangling','jiangxia'].includes(id)&&s===1)picture(W.cityIcons,714,412,367,294,357,702,199,158);
    const side=Math.min(span*.76,495);
    if((place.trees==='pine'||place.trees==='fir')&&!(place.near&&s===place.side))pine(s*side,812,323);
    else if(place.trees==='pine'||place.trees==='fir');
    else if(place.trees!=='none')for(const [d,h] of place.near&&s===place.side?[[90,170]]:[[0,250],[-86,196],[74,210]])site.k.plant(s*(side+d),838,h);
    if((!water||s<0)&&!site.dry)roof(s*(side-20),864,353,104,false);
  }
  if(scene.fed){
    for(let i=0;i<7;i++){
      const x=-179+i%4*21,y=608-13*Math.floor(i/4);
      oval(x,y,13,10,ink);oval(x,y-1,12,9,'#d69d54');line(x-6,y-4,x+4,y-5,paper);
    }
    flag(-119,608,58,-1);
  }
  // Paper tooth, warm side light, cool ink in the near corners.
  if(air.sun)glow(sun,air.sun[2]+9,294,air.night?'#dfe6ff22':'#ffcc6642');
  c.save();c.globalCompositeOperation='multiply';
  rect(-span,air.night?-160:170,span*2,air.night?1100:630,tone(air.night?-160:170,air.night?1100:630,...air.shade));
  c.restore();
  // Rim light and pools of lantern light in the gate shadows.
  for(const s of [-1,1])glow(s*54,555,air.night?70:40,'#ffa32f8e');
  if(air.night)for(let i=0;i<70;i++){const x=(rand()*2-1)*span*.9,y=300+rand()*280;rect(x,y,4,5,'#ffd27acc');glow(x+2,y+2,17,'#ffab4570')}
  if(air.fog)for(let i=0;i<16;i++){const y=250+rand()*430,w=160+rand()*300;c.save();c.translate((rand()*2-1)*span,y);c.scale(w/60,.42);glow(0,0,60,air.rain?'#c3ccce3c':'#f6f5ed5e');c.restore()}
  const shade=c.createRadialGradient(0,374,209,0,373,Math.max(603,span*.8));
  shade.addColorStop(0,'#291d1000');shade.addColorStop(.63,'#211a160d');shade.addColorStop(1,'#17141883');
  rect(-span,-100,2*span,1020,shade);
  rect(-span,-100,2*span,300,tone(-100,300,'#fff6dd','#ffedd3a4','#fff0da00'));
  W.paperGrain(c,.074);
}
function life(c,scene,t){
  const {season,form:{water,court,kind,port},f,dye,flags,smoke,rank}=scene,place=W.placeOf(scene.id,scene.form.year),air=place.air;
  const {rect,path,oval,glow}=pen(c);
  const tau=Math.PI*2;
  c.lineJoin=c.lineCap='round';
  for(const [x,y,h,sign] of flags){
    c.save();c.translate(x,y);c.scale(sign*h/88,h/88);
    path([[0,0],[0,-94]],null,ink,3.4);oval(0,-95,2,4,gold);
    const a=4*Math.sin(4*t+x),b=5*Math.sin(4*t+x-1.1);
    path([[1,-90],[18,-89+a,34,-86+b],[28,-64+b],[33,-42+b],[16,-47+a,1,-48]],dye,ink,1.5);
    path([[1,-87],[17,-87+a,30,-84+b],[25,-64+b],[29,-47+b],[16,-50+a,1,-51]],null,'#f4cf83',1.2);
    c.scale(sign,1);W.sealMark(c,sign*14,-69+a*.32,9.4,f);
    c.restore();
  }
  for(const [x,y] of smoke)for(let j=0;j<5;j++){
    const v=(t*.22+j*.2+Math.abs(x))%1;
    c.globalAlpha=(1-v)*.52;
    glow(x-v*28+Math.sin(v*7+x)*5,y-v*54,9+v*22,'#f9efd8af');
  }
  c.globalAlpha=1;
  function walk(x,y,s,phase,armored){
    c.save();c.translate(x,y);c.scale(s,s);
    const stride=Math.sin(phase),step=Math.abs(stride);
    oval(2,0,6,1.45,'#271e186b');
    for(const d of [-1,1])path([[d,-5],[d*stride*3,-.5]],null,ink,2);
    c.translate(0,-step);
    path([[-2.5,-12],[2.6,-12],[4,-4],[-4,-4]],armored?dye:'#aa5a35',ink,1.35);
    rect(-3,-9,6,1.2,gold);oval(0,-14,2.5,2.55,ink);
    if(armored){
      rect(-3.6,-14.5,7.2,1.2,ink);rect(3,-21,1.1,20,ink);rect(3,-23,1.1,4,'#eee5c3');
      rect(2,-18,3,3,red);
    }else path([[-5,-14],[0,-18],[5,-14]],'#dba04f');
    c.restore();
  }
  for(let j=0;j<rank;j++){
    const n=(t*.097+j/rank)%1;
    for(const d of [-1,1])walk(d*(9+n*20)+n*court,428-n*54,.74-n*.2,t*7+j,true);
  }
  // Partial occlusion at the arch as the watch comes down the bridge.
  for(let j=0;j<rank;j++){
    const v=(t*.081+j/rank)%1;
    for(const d of [-1,1]){
      c.globalAlpha=ease(v*9)*ease((1-v)*7);
      walk(d*(9+v*34),607+v*248,.77+v*1.2,8*t+j*1.7,true);
    }
  }
  c.globalAlpha=1;
  for(let j=0;j<7;j++){
    const x=(j*87+t*12)%377-189;
    if(Math.abs(x)<123||Math.abs(x)>179)continue;
    walk(x,538+(j%3),.82,t*6+j,false);
  }
  if(water)for(const d of [-1,1]){
    const u=(t*.044+(d<0?.14:.61))%1,x=d*(104+u*267),y=(d<0?677:741)+Math.sin(t*2+d)*2;
    c.save();c.globalAlpha=ease(u*7)*ease((1-u)*3.6);
    c.save();c.translate(x,y);c.scale(d,d<0?.71:1);
    path([[-73,2],[-22,-1],[76,4]],null,'#ffe6b2a6',1.9);
    path([[-46,-12],[-20,-7,52,-15],[34,0],[-30,0]],'#543323',ink,2);
    rect(-32,-9,65,2,gold);
    path([[-21,-10],[-18,-25],[12,-25],[20,-10]],'#b58a5a');
    for(let j=-18;j<17;j+=6)rect(j,-23,3,10,ink);
    if(port){
      rect(13,-91,2,80,ink);
      path([[12,-91],[44,-70,42,-34],[5,-28],[17,-62,12,-91]],'#cc582d');
      for(let i=0;i<5;i++)path([[12,-37-i*10],[41-i*2,-41-i*9]],null,'#662818',1);
    }
    c.restore();c.restore();
  }
  // Birds cross the valley. Blossoms, leaves and snow mark the season.
  for(let j=0;j<7;j++){
    const x=(t*36+22*j+515)%1110-555,y=88+Math.abs(j-4)*9+8*Math.sin(j*3+t*.84);
    const v=4*Math.sin(t*5+j);
    path([[x-7,y+v],[x-3,y-1,x,y+2],[x+4,y-1,x+8,y+v]],null,'#382d23',1.6);
  }
  if(air.rain){c.strokeStyle='#e6eef096';c.lineWidth=1.1;c.beginPath();for(let i=0;i<150;i++){const y=(i*97.3+t*760)%980-110,x=((i*223.7-y*.16)%1500+1500)%1500-750;c.moveTo(x,y);c.lineTo(x-4,y+24)}c.stroke()}
  const drift=air.snow||season===3&&!['palm','orange'].includes(place.trees)?3:season===0&&['peach','plum'].includes(place.trees)?0:season===2&&!['palm','orange','none'].includes(place.trees)?2:-1;
  if(drift>=0&&!air.rain)for(let i=0;i<(drift===3?116:34);i++){
    const y=(i*147.7+t*(33+i%6*3))%902-50;
    const x=((i*351.81+2200-y*.46)%1390)-675+23*Math.sin(t*1.56+i);
    oval(x,y,1+i%3,drift===3?2:1+Math.sin(t*4+i)*.83,drift===3?'#fffefaeb':drift===2?'#cf491d':'#ffded2e6');
  }
}
W.paintStreet=paint;
W.cityHit=function(form,x,y){
  if(y>106&&y<380&&Math.abs(x-form.court)<(form.kind==='changan'?200:135))return 'cityHall';
  if(y>388&&y<686&&Math.abs(x)<100)return 'gateRoads';
  if(y>=700&&y<815&&Math.abs(x)<92)return 'cityWalk';
  if(y>428&&y<623&&x< -162&&x> -311)return 'guardCity';
  if((form.fleet??form.water)&&y>560&&x>127&&x<450)return 'navy';
  return '';
};
// The atlas and WebGL cameras both supply a centre and pixels per map unit.
// Never spin the terrain renderer for city motion. Only the transparent
// foreground is repainted, and only while the city is visible.
W.cityStreet=function(wrap){
  const root=document.createElement('div');
  root.id='street';root.hidden=true;
  root.innerHTML='<div class="vista"><canvas aria-hidden="true"></canvas><canvas aria-hidden="true"></canvas><div class="places"></div></div><div class="citySign"></div>';
  wrap.insertBefore(root,wrap.querySelector('#mapBar'));
  const [back,front]=root.querySelectorAll('canvas'),vista=root.firstChild,places=vista.lastChild;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let scene,key,frame,last=0,plan=false,active='',legendKey,built=null;
  function animate(now){
    frame=0;
    if(root.hidden||plan)return;
    if(!still.matches)frame=requestAnimationFrame(animate);
    if(now-last<50&&!still.matches)return;
    last=now;
    if(document.hidden||!wrap.offsetWidth||(!still.matches&&document.querySelector('#modal.on,dialog[open],#folio:not([hidden])')))return;
    const c=front.getContext('2d');
    c.resetTransform();c.clearRect(0,0,front.width,front.height);
    c.setTransform(...scene.matrix);life(c,scene,still.matches?1:now/1000);
  }
  still.addEventListener?.('change',()=>{if(!frame)animate(performance.now())});
  function hide(){
    if(!root.hidden){
      root.hidden=true;cancelAnimationFrame(frame);frame=0;built=null;
      wrap.classList.remove('atGate');root.classList?.remove('built');
    }
  }
  function setView(game,id,w,h,k,x,y){
    if(!id){active='';plan=false;return hide()}
    const view=W.view,site=view?.cities?.site(id);
    if(site)return stand(game,id,view,site,w,h);
    if(built){built=null;legendKey='';root.classList.remove('built')}
    const goal=W.cityZoom(w,h),ratio=k/goal;
    const dx=(x-w/2)/w,dy=(y-h/2)/h;
    if(active!==id||ratio<.48)plan=false;
    active=id;
    const opacity=ease((ratio-.48)/.46)*ease((.63-Math.max(Math.abs(dx),Math.abs(dy)))/.37);
    if(plan||!(opacity>0))return hide();
    const s=game.s,owner=s.prov[id].owner,f=game.F[owner],dye=W.sealInk(f),mine=owner===s.player;
    const form=W.cityApproach(game.P[id],game.year(),s.fac[owner].capital===id);
    const season=s.turn%4;
    // Include a 100-unit bleed above and below the frame so the camera
    // keeps moving as the aerial drawing dissolves into the gate.
    const scale=h/800,flat=Math.min(scale,w/775),width=1.25*w/flat;
    const signature=[w,h,id,owner,season,form.stage,form.tiers,game.fed(id),
      W.surfaces?.peaks?.naturalWidth,W.surfaces?.ridge?.naturalWidth,W.biomes?.naturalWidth,
      W.cityIcons?.naturalWidth,W.citySheets?.[0]?.naturalWidth,W.citySheets?.[1]?.naturalWidth,W.landmarks?.naturalWidth].join(':');
    if(signature!==key){
      const dpr=Math.min(2.25,devicePixelRatio||1,1760/w,1440/h);
      const a=Math.round(1.25*w*dpr),b=Math.round(1.25*h*dpr);
      for(const canvas of [back,front]){canvas.width=a;canvas.height=b}
      scene={id,form,f,dye,season,fed:game.fed(id),matrix:[a/width,0,0,b/1000,a/2,b/10]};
      const c=back.getContext('2d');
      c.setTransform(...scene.matrix);paint(c,scene,width/2);
      key=signature;last=-Infinity;
    }
    // Enemy patrols have a fixed size regardless of their concealed strength.
    scene.rank=mine?Math.max(2,Math.min(9,Math.ceil(s.prov[id].troops/2))):4;
    const text=(en,ko)=>W.ui==='ko'?ko:en;
    const legend=[signature,W.ui,W.lang,W.hideMapLabels,mine,game.fed(id)].join(':');
    if(legend!==legendKey){
      legendKey=legend;
      root.lastChild.innerHTML=W.factionMark(f)+'<span></span>';
      root.lastChild.lastChild.textContent=W.mapName(game.P[id]).primary;
      places.replaceChildren();
      function tag(action,name,x,y){
        const b=document.createElement('button');
        b.type='button';b.dataset.act=action;
        b.style.left=50+x*100/width+'%';b.style.top=(y+100)/10+'%';
        b.textContent=name;places.append(b);
      }
      const hall=({hanzhong:text('Citadel','내성'),luoyang:text('Palace','궁성'),
        ye:text('Palace','궁성'),chengdu:text('Great city','대성'),pass:text('High court','산성 관아')})[form.kind]||text('Great hall','정청');
      tag('cityHall',hall,form.court,form.tiers===3?308:326);
      if(mine)tag('guardCity',game.fed(id)?text('Reinforce','지원'):text('Defend','수비'),-235,470);
      else tag('gateIntel',text('Defenses','수비 정보'),-235,470);
      tag('gateRoads',mine?text('March','출정'):text('Attack','공격'),0,635);
      if(mine&&W.canMuster?.(game,id))tag('cityWalk',text('Troops','병영'),0,756);
      if(form.fleet&&mine)tag('navy',text('Fleet','수군'),235,615);
      places.hidden=!!W.hideMapLabels;
    }
    root.hidden=false;
    wrap.classList.toggle('atGate',opacity>.54);
    // Mist closes over the map first, then the city comes out of it, so the two pictures never overlap.
    root.style.opacity=String(ease(opacity/.46));vista.style.opacity=String(ease((opacity-.36)/.64));
    places.inert=opacity<.8;
    places.style.opacity=ease((ratio-.76)/.24);
    const magnify=Math.min(2.7,Math.max(.8,1+(ratio-1)*.62));
    const shift=v=>Math.min((magnify-.8)*50,Math.abs(v)*56)*Math.sign(v);
    vista.style.transform='translate('+shift(dx)+'%,'+shift(dy)+'%) scale('+magnify+')';
    places.style.setProperty('--counter',1/magnify);
    if(!frame)animate(performance.now());
  }
  // A city that stands in the world needs no picture over the map. Only its
  // signs are laid on top, each pinned to the roof or road it names.
  function stand(game,id,view,site,w,h){
    if(active!==id)plan=false;
    active=id;const low=view.cities.who===site?view.cities.low:0;
    if(low<.04&&!plan)return hide();
    const s=game.s,owner=s.prov[id].owner,f=game.F[owner],mine=owner===s.player,text=(en,ko)=>W.ui==='ko'?ko:en;
    const troops=mine&&!!W.canMuster?.(game,id),legend=['built',id,owner,W.ui,W.lang,W.hideMapLabels,mine,troops,game.fed(id)].join(':');
    if(legend!==legendKey||built!==site){
      legendKey=legend;built=site;key='';root.classList.add('built');
      root.lastChild.innerHTML=W.factionMark(f)+'<span></span>';root.lastChild.lastChild.textContent=W.mapName(game.P[id]).primary;
      const signs=[['cityHall','cityHall',id==='luoyang'?text('Palace','궁성'):text('Great hall','정청')],
        [mine?'guardCity':'gateIntel','guardCity',mine?(game.fed(id)?text('Reinforce','지원'):text('Defend','수비')):text('Defenses','수비 정보')],
        ['gateRoads','gateRoads',mine?text('March','출정'):text('Attack','공격')]];
      if(troops)signs.push(['cityWalk','cityWalk',text('Troops','병영')]);
      if(mine&&site.anchors.navy)signs.push(['navy','navy',text('Fleet','수군')]);
      places.replaceChildren(...signs.map(([act,at,name])=>{const b=document.createElement('button');b.type='button';b.dataset.act=act;b.dataset.at=at;b.textContent=name;return b}));
      places.hidden=!!W.hideMapLabels;
    }
    root.hidden=false;root.style.opacity='1';vista.style.opacity='1';wrap.classList.toggle('atGate',low>.54||plan);
    root.lastChild.style.opacity=ease((low-.3)/.5);
    const shown=plan?1:ease((low-.35)/.45);places.style.opacity=shown;places.inert=shown<.8;
    const taken=[{x:w-46,y:44,w:96,h:128}];       // the map's own buttons
    for(const b of places.children){
      const me=view.walkTo&&view.me,inHall=me&&site.hallAt&&Math.hypot(me.x-site.hallAt[0],me.z-site.hallAt[2])<3.4;
      const at=me&&b.dataset.at==='cityHall'&&site.hallAt?(inHall?site.throneAt:[site.hallAt[0],site.hallAt[1]+.75,site.hallAt[2]+1.1]):site.anchors[b.dataset.at];let [x,y,z]=view.spot(site,at);
      // On foot only what is near carries a sign.
      if(me&&(b.dataset.at!=='cityHall'||inHall||Math.hypot(me.x-at[0],me.z-at[2])>30))z=2;
      if(b.dataset.at==='cityHall'&&!me)y=Math.min(y,y+(view.spot(site,site.anchors.gateTop)[1]-y)*low);const bw=b.offsetWidth||70,bh=b.offsetHeight||28;
      const out=z>1||x<-bw*.2||x>w+bw*.2||y<-10||y>h+20;b.style.visibility=out?'hidden':'';if(out)continue;if(b.dataset.at==='cityHall'){const name=id==='luoyang'?text('Palace','궁성'):text('Great hall','정청');if(b.textContent!==name)b.textContent=name;}
      x=Math.max(bw/2+6,Math.min(w-bw/2-6,x));y=Math.max(58,Math.min(h-bh/2-10,y-bh*.6));
      for(const q of taken)if(Math.abs(q.x-x)<(q.w+bw)/2+6&&Math.abs(q.y-y)<(q.h+bh)/2+8)y=q.y+((q.h+bh)/2+8)*(y<q.y?-1:1);
      taken.push({x,y,w:bw,h:bh});b.style.left=x+'px';b.style.top=y+'px';
    }
  }
  // Work in the same coordinates as the painter, including pinch and pan.
  function tap(x,y){
    if(root.hidden||places.inert)return false;
    if(built){
      let best=54,hit=null;
      for(const b of places.children){if(b.style.visibility)continue;const d=Math.hypot(parseFloat(b.style.left)-x,(parseFloat(b.style.top)-y)*.8);if(d<best){best=d;hit=b}}
      hit?.click();return true;
    }
    const r=vista.getBoundingClientRect(),v=wrap.getBoundingClientRect();
    const u=(x+v.left-r.left-r.width/2)/scene.matrix[0]*back.width/r.width;
    const b=(y+v.top-r.top)*1000/r.height-100;
    const action=W.cityHit(scene.form,u,b);
    const button=places.querySelector('[data-act="'+action+'"]')||
      (action==='guardCity'&&places.querySelector('[data-act="gateIntel"]'))||
      (action==='navy'&&places.querySelector('[data-act="gateRoads"]'));
    if(!button)return false;
    button.click();return true;
  }
  return {setView,hide,tap,get plan(){return plan},toggle(){plan=!plan},
    get built(){return !!built},
    get opaque(){return !root.hidden&&root.style.opacity==='1'},
    get visible(){return !root.hidden&&wrap.classList.contains('atGate')}};
};
})(window.WARFARE);
