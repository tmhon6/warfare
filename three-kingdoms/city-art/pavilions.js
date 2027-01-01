/* Reference assembly of the art pieces. Render by pigment, never per house.
   The wall socket centred on [0,0] stays open under the gate at every distance. */
(function(W) {
  'use strict';
  const {seeded,tint,inks,batch}=W.wash;
  const ink='#201d1c',tea='#45322a',cream='#f5e6bc';
  const sides=[-1,1],pi=Math.PI;
  W.cityStudy=function(T,p,sheets){
    const group=new T.Group(),paint=inks(T,p);
    const batches={};
    function layer(name,kind,texture) {
      const m=paint.make(kind,texture);
      return batches[name]=batch(T,m,name);
    }
    const rng=seeded(p.seed+1),river=!!p.river;
    const body=layer('Timber and stone','WOOD'),tile=layer('Glazed tiles','TILES');
    const walls=layer('Earth walls','WALLS'),land=layer('Painted ground','LAND');
    const ground=W.paintValley(T,p,body,land);
    const face=body.face;
    // A square timber, lit from the left. Exclude hidden bottoms.
    function block(x,y,z,w,h,d,col,roof=col) {
      const a=x-w/2,b=x+w/2,l=z-d/2,f=z+d/2,v=y+h;
      face([a,y,f],[b,y,f],[b,v,f],[a,v,f],col,1,1,tint(col,.84));
      face([b,y,l],[a,y,l],[a,v,l],[b,v,l],tint(col,.68));
      face([a,y,l],[a,y,f],[a,v,f],[a,v,l],tint(col,1.1));
      face([b,y,f],[b,y,l],[b,v,l],[b,v,f],tint(col,.67));
      face([a,v,f],[b,v,f],[b,v,l],[a,v,l],roof);
    }
    // Square ridge beams also serve as railings along the bridge.
    function beam(a,b,r,col){
      const dx=b[0]-a[0],dz=b[2]-a[2],k=r/(Math.hypot(dx,dz)||1);
      function pt([x,y,z],s,h){return [x+dz*k*s,y+r*h,z-dx*k*s]}
      const topA=pt(a,1,1),topB=pt(b,1,1),farA=pt(a,-1,1),farB=pt(b,-1,1);
      face(topA,topB,farB,farA,col);
      face(pt(a,1,-1),pt(b,1,-1),topB,topA,tint(col,.73));
      face(pt(a,-1,-1),pt(b,-1,-1),farB,farA,tint(col,.62));
    }
    // Four curved roof planes meet along continuous hip ridges.
    function roof(x,y,z,w,d,color,fine=false){
      const rise=fine?w*p.gate.slope:Math.min(w,d)*.29;
      const lift=fine?w*p.gate.lift*.54:rise*.2;
      const ridge=Math.max(w*.14,(w-d*.84)/2),n=fine?10:2,m=fine?4:1;
      function point(t,u,sign,side){
        const a=ridge*u+w/2*(1-u),b=d/2*(1-u);
        const height=y+rise*(.6*u*u+.4*u)+lift*Math.abs(t)**3*(1-u)**2;
        return [x+(side?a*sign:a*t),height,z+(side?b*t:b*sign)];
      }
      for(const sign of sides)for(const side of [true,false]){
        for(let j=0;j<n;j++){
          const t=j*2/n-1,v=t+2/n;
          const k=side?(sign<0?1.16:.67):sign<0?.81:1;
          const a=point(t,0,sign,side),b=point(v,0,sign,side);
          const down=([x,y,z])=>[x,y-(fine?.43:.24),z];
          face(down(a),down(b),b,a,ink);
          if(fine)beam(a,b,.08,p.ridge);
          for(let i=0;i<m;i++){
            const lo=i/m,hi=(i+1)/m;
            const ca=point(t,lo,sign,side),cb=point(v,lo,sign,side);
            const cc=point(v,hi,sign,side),cd=point(t,hi,sign,side);
            tile.face(ca,cb,cc,cd,tint(color,k*(1.1+.16*hi)),
              Math.max(1,Math.round((side?d:w)/n/.26)),Math.max(1,Math.round(d/m/.7)),tint(color,k*(.9+lo*.2)));
          }
          if(fine)face(down(a),down(b),[x,y-.6,z],null,tea);
        }
        if(fine&&!side)for(let i=0;i<m;i++){
          const a=point(1,i/m,sign,side),b=point(1,(i+1)/m,sign,side);
          // Mirror the four corner ridges.
          for(const s of sides){
            beam([x+s*(a[0]-x),a[1],a[2]],[x+s*(b[0]-x),b[1],b[2]],.111,p.ridge);
          }
        }
      }
      if(fine){
        const high=y+rise;
        block(x,high-.14,z,ridge*2+.58,.34,.42,p.ridge,p.gilt);
        for(const s of sides){
          const a=x+s*ridge;
          beam([a-s*.35,high,z],[a+s*.63,high+.82,z],.16,p.ridge);
          block(a+s*.43,high+.14,z,.35,.56,.45,p.gilt);
        }
      }
    }
    function rail(x,y,z,width,steps){
      block(x,y+.58,z,width,.13,.15,p.wood,p.gilt);
      block(x,y+.16,z,width,.1,.12,p.wood);
      for(let i=0;i<=steps;i++)block(x+width*(i/steps-.5),y,z,.13,.83,.14,p.beam,p.gilt);
    }
    function lantern(x,y,z,h=1) {
      const seg=(a,b)=>[Math.sin(a)*b,Math.cos(a)*b];
      for(let i=0;i<8;i++){
        const make=(n,j)=>{
          const [a,b]=seg(n*pi/4,h*(j===0||j===3?.22:.39));
          return [x+a,y+j*h/3,z+b];
        };
        for(let j=0;j<3;j++)face(make(i,j),make(i+1,j),make(i+1,j+1),make(i,j+1),
          i%2?'#bf331a':'#d84a21',1,1,j===1?'#fb8530':'#bd361c');
      }
      block(x,y-.08,z,h*.61,.11,h*.61,p.gilt);
      block(x,y-.52,z,.055,.46,.055,p.gilt);
      block(x,y+h,z,.055,h*.56,.055,ink);
    }
    // Raised halls: broad lower verandas, a band of clerestories, tapering upper floors.
    function hall(x,y,z,w,d,levels,fine=false,col=p.roof) {
      const H=Math.min(fine?5.2:3.65,w*(fine?.24:.32));
      for(let tier=0;tier<levels;tier++){
        const h=H*(1-tier*.083),wide=w*.77,deep=d*.72;
        block(x,y,z,wide,h,deep,fine?p.wood:p.plaster,tea);
        block(x,y+h*.73,z,wide*1.09,h*.23,deep*1.08,tea);
        const count=fine?Math.max(5,Math.floor(w/3)|1):3;
        const front=z+deep/2+.04;
        for(let j=0;j<count;j++){
          const u=x+wide*((j+.5)/count-.5),a=wide/count*.36;
          const win=fine?(j%2?'#e7a054':'#efc890'):j===1?tea:'#584032';
          const flat=(cx,cy,wid,t,f,dz)=>face([cx-wid/2,cy,front+dz],[cx+wid/2,cy,front+dz],
            [cx+wid/2,cy+t,front+dz],[cx-wid/2,cy+t,front+dz],f);
          flat(u,y+h*.13,a*2,h*.58,win,0);
          if(fine){
            for(let n=-2;n<=2;n++)flat(u+n*a*.34,y+h*.12,.063,h*.62,tea,.02);
            for(const f of [.19,.46,.62])flat(u,y+h*f,a*2,.085,ink,.03);
          }
        }
        if(fine){
          // Paired cantilever brackets and the painted lintel under the eaves.
          const near=front+deep*.133;
          block(x,y+h*.86,near,wide*1.09,.17,.23,p.wood,p.gilt);
          for(let i=0;i<=count;i++){
            const u=x+wide*(i/count-.5);
            block(u,y+h*.76,near-.06,.46,.38,.55,p.beam,p.gilt);
            block(u,y+h*.76+.25,near,1.09,.19,.64,p.wood,p.gilt);
          }
          block(x,y+h*.68,z,wide*1.06,.16,deep*1.08,p.gilt);
          block(x,y+h*.76,z,wide*1.19,.32,deep*1.19,p.beam);
          for(let j=0;j<=count;j++){
            const u=x+wide*(j/count-.5);
            block(u,y,front+.32,.35,h*.91,.42,p.beam);
            block(u,y+h*.62,front+.32,.54,.25,.59,p.gilt);
            block(u,y+h*.82,front+.36,1.23,.34,1.63,p.wood);
          }
          for(const s of sides)lantern(x+s*wide*.48,y+h*.35,front+.9,.82);
          block(x,y-.18,z,wide*1.18,.29,deep*1.34,p.wood,p.gilt);
          rail(x,y,front+.85,wide*1.08,count*3);
        }
        roof(x,y+h,z,w,d,col,fine);
        y+=h+(fine?w*p.gate.slope*.72:Math.min(w,d)*.22);
        w*=.78;d*=.8;
      }
      return y;
    }
    function banner(x,y,z,h) {
      block(x,y,z,.123,h,.123,tea,p.gilt);
      const width=h*.32;
      block(x,y+h,z,.22,.37,.22,p.gilt);
      for(let i=0;i<4;i++){
        const u=i/4,v=(i+1)/4;
        const at=(t,k)=>[x+t*width,y+h*(.94-.06*t+.023*Math.sin(t*7)-k),z+.38*Math.sin(t*5)];
        face(at(u,.44),at(v,.44),at(v,0),at(u,0),p.banner);
        face(at(u,.48),at(v,.48),at(v,.44),at(u,.44),p.gilt);
        face(at(u,.046),at(v,.046),at(v,.015),at(u,.015),p.gilt);
      }
    }
    function wall(a,b,h=7,d=4,teeth=true){
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      const pt=(i,y,j)=>[a[0]+(dx*i-dz*j)/len,y,a[1]+(dz*i+dx*j)/len];
      for(const sign of sides){
        const v=sign*d*.5;
        walls.face(pt(0,0,v+sign*.9),pt(len,0,v+sign*.9),pt(len,h,v),pt(0,h,v),
          p.stone,len/1.57,h/.69,tint(p.stone,.67));
        face(pt(0,h-.4,v),pt(len,h-.4,v),pt(len,h,v),pt(0,h,v),p.coping);
      }
      face(pt(0,h,-d*.5),pt(len,h,-d*.5),pt(len,h,d*.5),pt(0,h,d*.5),p.coping);
      if(teeth){
        const n=Math.floor(len/2.5);
        for(let i=0;i<n;i++){
          const [x,,z]=pt((i+.5)*len/n,h,d*.5-.4);
          block(x,h,z,Math.abs(dx)>Math.abs(dz)?1.62:.83,1.04,Math.abs(dx)>Math.abs(dz)?.83:1.62,p.stone,p.coping);
        }
      }
      const s=pt(0,0,-d*.5),t=pt(len,0,-d*.5);
      ground.line([s,t,[t[0]+h*.67,0,t[2]+h*.63],[s[0]+h*.67,0,s[2]+h*.63]].map(v=>[v[0],v[2]]),0,'#443125',.26);
    }
    function tower(x,z,count,w=11){
      block(x,0,z,w,7.7,w*.85,p.stone,p.coping);
      hall(x,7.8,z,w*1.13,w,count);
      ground.shadow(x,z,w,w,12);
      banner(x+w*.45,7.7,z+w*.47,5.3);
    }
    function gateway(z,outer){
      const w=p.gate.width*(outer?1:.76),d=w*p.gate.depth;
      const h=outer?8:6.4;
      const open=p.gate.opening*(outer?1:.91);
      const spans=river||!outer?[[0,open]]:[[-10.4,5.1],[0,open],[10.4,5.1]];
      let cursor=-w*.5;
      function pier(a,b){
        const x=(a+b)/2,l=b-a;
        block(x,0,z,l,h,d*.78,tint(p.stone,.69));
        const f=z+d*.39+.015;
        walls.face([a,0,f],[b,0,f],[b,h,f],[a,h,f],p.stone,l/1.45,h/.64,tint(p.stone,.76));
        block(x,0,z,l+.19,.4,d*.8,tint(p.stone,.71));
        ground.shadow(x,z,l,d*.8,h*1.2);
      }
      for(const [x,gap] of spans){
        pier(cursor,x-gap*.5);cursor=x+gap*.5;
        for(const side of sides){
          const u=x+side*gap*.5;
          block(u,0,z+d*.395,.44,h,.64,p.wood);
          block(u,0,z,.42,h,d*.7,tea);
          block(u,0,z+d*.401,.64,.92,.68,p.coping);
          if(outer){
            lantern(u+side*.9,h-3.06,z+d*.45,1.35);

          }
        }
        block(x,h-1.22,z,gap+.01,1.28,d*.78,tea);
        block(x,h-1.38,z+d*.39,gap+1.6,.82,.58,p.beam);
        block(x,h-1.42,z+d*.39,gap+1.7,.1,.63,p.gilt);
        // Gilded lintel medallions echo the shape of a coin.
        if(outer){
          const f=z+d*.39+.37;
          const radius=x===0?.56:.42;
          const coin=(i,r)=>[x+Math.cos(i*pi/8)*r,h-.88+Math.sin(i*pi/8)*r,f];
          for(let i=0;i<16;i++){
            face(coin(i,radius),coin(i+1,radius),coin(i+1,.35*radius),coin(i,.35*radius),p.gilt);
          }
          for(const sign of sides)for(let j=1;j<=3;j++){
            block(x+sign*gap*.125*j,h-.93,f,.12,.12,.04,p.gilt);
          }
        }
        ground.patch(x,z,gap,d*.92,'#473125',.68);
      }
      pier(cursor,w*.5);
      block(0,h-.59,z,w+1.1,.89,d*.85,p.coping);
      block(0,h-.21,z,w+1.2,.26,d*.86,tea);
      hall(0,h+.25,z,w,d,outer?p.gate.tiers:1,true);
      if(outer)for(const sign of sides){
        const x=sign*(w/2+2.6);
        banner(x,h,z+1,6);
        block(x,0,z+6,.34,7.6,.34,p.wood);
        block(x,7.4,z+6,.91,.5,.91,p.coping);
        lantern(x,5.2,z+6.44,1.21);
      }
    }
    // The same tree illustrations as the campaign. Pack the transparent
    // silhouettes once so an entire grove is a single draw call.
    const foliage=document.createElement('canvas');
    foliage.width=1024;foliage.height=512;
    const g=foliage.getContext('2d');
    const clips=[[sheets.landmarks,0,419,414,354],[sheets.landmarks,432,418,394,350],
      [sheets.biomes,4,347,501,303],[sheets.biomes,517,349,503,305],
      [sheets.biomes,1031,342,489,316],
      [sheets.biomes,518,5,499,315],[sheets.biomes,4,6,499,313]];
    for(const [i,[img,x,y,w,h]] of clips.entries()){
      if(img?.naturalWidth)g.drawImage(img,x,y,w,h,i%4*256+2,Math.floor(i/4)*256+2,252,252);
    }
    const leaves=new T.CanvasTexture(foliage),trees=layer('Trees','CANOPY',leaves);
    function tree(x,z,w,index){
      if(index==null)index=river?(rng()<.46?2:rng()<.5?4:0):(rng()<.52?1:0);
      const o=[x,0,z];
      trees.face(o,o,o,o,[w,w*(index>=2?.72:.86),index]);
      ground.trees(x,z,w);
    }
    const wood=seeded(p.seed+5);
    for(let i=0;i<245;i++){
      const x=wood()*600-300,z=-303+wood()*89;
      if(river&&x<70&&z>-253||!river&&Math.abs(z+287)<20)continue;
      tree(x,z,12+wood()*25,wood()<.35?2:0);
    }
    for(let i=0;i<130;i++){
      const x=-156-wood()*145,z=wood()*347-188;
      tree(x,z,10+wood()*25,wood()<.42?2:0);
    }
    for(let i=0;i<12;i++){
      const w=river?74+wood()*96:48+wood()*97;
      const o=[(i-6)*79+wood()*30,0,-362+wood()*58];
      trees.face(o,o,o,o,[w,w*(river?.58:.43),river?5:6]);
    }
    if(river)for(const [x,z,w] of [[-232,-125,114],[-207,-75,100],[-218,-34,92],[-306,-119,124]]){
      const o=[x,0,z];trees.face(o,o,o,o,[w,w*.62,5]);
    }
    // The civic architecture is local. Never repeat the capital's axial
    // courtyard to fill the open land inside the bend of the Han.
    const rim=p.wall;
    for(let i=1;i<rim.length;i++)wall(rim[i-1],rim[i]);
    wall(rim[rim.length-1],[p.gate.width/2,0]);
    wall([-p.gate.width/2,0],rim[0]);
    p.towers.forEach((i,j)=>tower(...rim[i],p.heights[j]));
    gateway(0,true);
    for(const [x,z,w,d,n] of p.wards) {
      const cols=Math.max(1,Math.round(w/13));
      for(let i=0;i<n;i++){
        for(let j=0;j<cols;j++){
          const u=x+((j+.5)/cols-.5)*w, v=z+((i+.5)/n-.5)*d;
          if(river&&(u<-61&&v< -122||u>53&&v< -67||u>66&&v>-25))continue;
          if(rng()<.17){tree(u,v,13+rng()*7);continue}
          const a=Math.min(14,w/cols)*(.68+.27*rng()),b=Math.min(8,d/n*.68);
          const high=rng()<.14?2:1;
          hall(u,.08,v,a,b,high,false,p.roofAccents[Math.floor(rng()*5)]);
          ground.shadow(u,v,a,b,high*4);
          if(rng()<.55)tree(u+a*.43,v+b*.52,5+rng()*7);
        }
      }
    }
    function skiff(x,z,h,slant=1){
      const w=h*.74;
      block(x,.18,z,w,1.21,h*.27,tea,p.stone);
      for(const sign of sides){
        const u=x+sign*w*.5;
        const bow=[x+sign*w*.85,h*.169,z];
        face([u,.1,z-h*.13],[u,.1,z+h*.13],bow,null,tea);
        face([u,.08,z+h*.135],[u,1.28,z+h*.135],bow,null,p.wood);
        face([u,.08,z-h*.135],[u,1.28,z-h*.135],bow,null,ink);
        face([u,1.24,z+h*.135],[u,1.24,z-h*.135],bow,null,p.stone);
      }
      block(x,.98,z,w*1.14,.32,h*.31,tea,p.wood);
      block(x,1,z,.22,h<11?2.6:h,.22,tea);
      if(h<11){
        roof(x-.45,1.91,z,w*.65,h*.33,p.roof);
        block(x-.45,1,z,w*.57,1,h*.22,p.stone);return;
      }
      const cloth=slant===1?'#e1b678':cream;
      for(let i=0;i<6;i++){
        const point=(q,j)=>[x+q*w*(.34-.13*j/6),1.8+j*h*.142+q*.56,z+.33+Math.sin(j*pi/6)*h*.09];
        face(point(-1,i),point(1,i),point(1,i+1),point(-1,i+1),cloth,1,1,tint(cloth,.82));
        beam(point(-1,i),point(1,i),.08,tea);
      }
      ground.patch(x,z+1,w*1.14,h*.24,'#234940',.63);
    }
    if(river){
      // A market south of the inner court, with offset stalls and a small grove.
      for(let i=0;i<12;i++){
        const x=-4+i%6*5.3,z=i<6?-77:-66;
        block(x,0,z,3,1.05,2,tea,p.stone);
        for(const side of sides)block(x+side*1.55,0,z,.14,2.34,.14,p.wood);
        roof(x,2.42,z,4.85,3.3,i%3===0?p.beam:i%2?cream:p.banner);
      }
      for(const u of [-44,-14])for(const z of [-90,-96,-103,-110,-117])tree(u,z,8,0);
      for(const i of [-65,-54,-75])tree(i,-51,10,4);
      for(const [x,z] of [[36,-61],[54,-57],[30,-95],[51,-76],[24,-119],[5,-124],[-10,-130],[-20,-130],[-41,-132]])
        tree(x,z,12,2);
      for(const z of [-118,-87])wall([-44,z],[-14,z],1.5,.7,false);
      // Two banks, with a shipping channel and a smaller district across it.
      wall([-53,-271],[60,-271],5,3);
      for(const u of [-52,-23,7,35,59])hall(u,5,-271,12,9,2);
      for(let i=0;i<18;i++)hall((i%9-4)*12,.1,-283-13*(i%2),10,7,1);
      for(const [x,z] of [[-33,-207],[15,-183],[136,-99],[158,-61],[190,16],[109,-6]])skiff(x,z,18+rng()*8,-1);
      block(96,.02,-46,18,.75,6,tea,p.stone);
      for(let i=0;i<4;i++)block(103,.06,-46-i*4,5,.7,2,tea);
      skiff(119,-46,13);
      hall(-29,1,-101,20,13,3,true);
      block(-29,0,-101,26,1,20,p.stone,p.coping);
      ground.shadow(-29,-101,24,17,20);
      for(const u of [-1,1]){
        tower(46*u,0,1,9);
        for(let i=0;i<5;i++){
          const x=u*(42+7.8*i);
          tree(x,10+rng()*4,11+rng()*7,i%2?4:0);
        }
      }
      for(const u of [-8,8])for(let i=0;i<7;i++)tree(u,-13-i*5.15,6+rng()*3.2,4);
      // An arched wooden deck. The screen can track its centre from overhead.
      for(let i=0;i<=14;i++){
        const z=10+i*2,level=j=>.17+1.48*Math.sin(j*pi/14);
        if(i===0||i===14)for(const side of sides){
          block(4.4*side,0,z,.25,5.21,.25,p.wood,p.gilt);
          beam([4.4*side,5.1,z],[3.21*side,5.1,z],.12,tea);
          lantern(3.57*side,3.55,z,1);
        }
        if(i<14){
          const at=(x,j,h)=>[x,level(j)+h,10+j*2];
          face(at(-4,i,0),at(4,i,0),at(4,i+1,0),at(-4,i+1,0),i%2?'#b79062':'#cda578');
          for(let j=0;j<4;j++){
            const v=i+j/4;
            beam(at(-4,v,.004),at(4,v,.004),.017,'#866047');
            if(j%2===0)for(const side of sides){
              const [x,y,z]=at(3.52*side,v,.006);
              face([x-.055,y,z],[x+.055,y,z],[x+.055,y+.02,z+.1],[x-.055,y+.02,z+.1],tea);
            }
          }
          for(const u of [-4,4]){
            beam(at(u,i,-.18),at(u,i+1,-.18),.22,tea);
            beam(at(u,i,1.05),at(u,i+1,1.05),.088,p.beam);
            beam(at(u,i,.48),at(u,i+1,.48),.075,p.wood);
          }
        }
        for(const u of [-4,4]){
          block(u,0,z,.25,level(i)+1.42,.25,p.wood,p.gilt);
          if(i%7===0)block(u,level(i)+1.44,z,.42,.32,.42,p.coping);
        }
      }
      for(const x of [-23,19])skiff(x,x<0?24:21,x<0?10:8,x<0?1:-1);
      for(const u of sides){
        for(let i=0;i<10;i++){
          const x=u*(11+rng()*35),z=39+rng()*14;
          tree(x,z,7+rng()*11,i%3?2:4);
        }
        tree(22*u,9,18,0);tree(u*36,7,15,4);
      }
    }else{
      for(const side of sides){
        for(const z of [-131,-162,-185])for(const x of [25,36]){
          tree(side*x,z,13,3);
        }
        for(const x of [24,38,52])tree(side*x,-114,12,0);
        for(const i of [16,42,65])tree(side*(i+17),-207,13,1);
      }
      for(const z of [-48,-96]){
        for(const side of sides)wall([side*12,z],[side*(z===-48?99:61),z],3.8,2.8,false);
        gateway(z,false);
      }
      for(const sign of sides){
        wall([sign*61,-96],[sign*61,-191],4,3,false);
        for(const z of [-117,-146,-172])hall(sign*47,.1,z,19,14,2);
        for(const z of [-110,-98,-84,-68,-54,-36,-19,12,32,51,70]){
          tree(sign*16,z,10,z%3?3:1);
          if(z>-48)banner(sign*11.5,0,z,6.5);
        }
        // Smaller roadside lanterns establish a human scale beneath the outer towers.
        for(const z of [8,19,30,41,52,63,74]){
          const x=sign*8.5;
          block(x,.01,z,1.52,.32,1.52,tea,p.coping);
          block(x,.32,z,.84,1.64,.84,p.stone);
          block(x,1.8,z,1.2,.24,1.2,p.wood,p.gilt);
          block(x,2.04,z,.91,.86,.91,'#f3ab58');
          roof(x,2.98,z,1.73,1.73,p.roof);
          block(x,3.4,z,.22,.37,.22,p.gilt);
          ground.shadow(x,z,1.52,1.52,3.6);
        }
        for(const z of [21,61]){
          const x=sign*22;
          block(x,0,z,6.5,8,6.5,p.stone,p.coping);
          block(x,7.3,z,7.8,1.04,7.8,p.wood,p.gilt);
          hall(x,8.45,z,10,9,1,true);
          ground.shadow(x,z,7,7,9);
        }
        for(const x of [58,88])tower(x*sign,0,1,9);
        for(let i=0;i<18;i++)tree(sign*(29+rng()*67),7+rng()*26,8+rng()*12,i%3===0?3:1);
      }
      // A raised palace terrace and the outer courts to either side.
      for(let i=0;i<4;i++)block(0,i*1.22,-155,74-i*4,1.23,50-i*4,p.stone,p.coping);
      for(let i=0;i<12;i++)block(0,i*.41,-124-1.24*i,18,.47,1.28,p.stone,cream);
      hall(0,4.9,-155,46,26,3,true);
      ground.shadow(0,-155,70,44,24);
    }
    const outdoors=seeded(p.seed+6);
    for(let i=0;i<125;i++){
      const x=(outdoors()<.5?-1:1)*(river?135+outdoors()*46:112+outdoors()*101);
      const z=outdoors()*364-228;
      if(river&&(x>0||z< -157||z< -54&&x< -150))continue;
      tree(x,z,11+outdoors()*19);
    }
    for(let i=0;i<46;i++){
      const sign=outdoors()>.5?1:-1;
      const x=sign*(21+outdoors()*108),z=65+outdoors()*86;
      tree(x,z,11+outdoors()*12);
    }
    // Distant ink swallows. Keep this tiny silhouette in world space.
    for(let i=0;i<7;i++){
      const x=35+i*8,z=-231+12*Math.sin(i*1.94),y=(river?116:103)+Math.sin(i*2.76)*8+i*3;
      for(const sign of sides){
        const h=Math.cos(i*2.03)*2;
        face([x,y,z],[x+2*sign,y+1.1,z],[x+5*sign,y+h,z],[x+2*sign,y+1.8,z],ink);
      }
    }
    for(const b of Object.values(batches))group.add(b.mesh());
    group.name=p.id;
    const earth=group.children.find(o=>o.name==='Painted ground');
    earth.material.uniforms.atlas.value=ground.texture;
    const sky=new T.Mesh(new T.SphereGeometry(1650,28,16),paint.make('SKY'));
    sky.name='Rice paper sky';sky.renderOrder=5;group.add(sky);
    return {group,anchors:p.anchors,update(distance){paint.setDistance(distance)},
      dispose(){
        group.children.forEach(m=>m.geometry.dispose());paint.dispose();
        leaves.dispose();ground.texture.dispose();group.removeFromParent();
      }};
  };
})(window.WARFARE);
