// The people of a city, seen from a few steps away: townsfolk, porters, women
// with parasols, scholars, soldiers, riders and ox carts. One model holds every
// dress, hat and load. Each walker wears some of it, and the limbs swing in the
// shader, so a whole street is drawn in a handful of calls.
(function(W){
'use strict';
const {sin,cos,PI,min,max,abs,hypot,floor}=Math,mix=(a,b,t)=>a+(b-a)*t;
const TALL=.168/1.7;                                     // the models are drawn in metres
// What a vertex can belong to.
const J={still:0,legL:1,legR:2,armL:3,armR:4,skirt:5,wheel:6,head:7};
const P={long:1,short:2,armour:3,cap:5,straw:6,knot:7,scarf:8,buns:9,helmet:10,pole:12,basket:13,parasol:14,bundle:15,spear:16,beard:18,shawl:19,guan:20};
const SKIN='#e3b48d',HAIR='#231d1b',STRAW='#d8b56c',WOOD='#7b5636',CREAM='#f3ead4';

class Model{
  constructor(){this.k=new W.Kit();this.limb=[]}
  // Everything drawn in fn moves with one joint, and may be one piece of dress.
  add(fn,{joint=0,pivot=0,part=0,dye=0}={}){
    const b=this.k.bin('plain'),from=b.pos.length/3;this.k.put(0,0,0,0,()=>fn(this.k),TALL);
    for(let i=from;i<b.pos.length/3;i++)this.limb.push(joint,pivot*TALL,part,dye);return this;
  }
  // Take another model in, moved: a rider into the saddle, a driver beside his ox.
  join(m,x=0,y=0,z=0,loose=true){
    const b=m.k.bin('plain'),B=this.k.bin('plain'),n=B.pos.length/3;
    for(let i=0;i<b.pos.length;i+=3)B.pos.push(b.pos[i]+x*TALL,b.pos[i+1]+y*TALL,b.pos[i+2]+z*TALL);
    for(const q of ['nor','soft','uv','col','shade'])for(const v of b[q])B[q].push(v);for(const v of b.idx)B.idx.push(v+n);
    for(let i=0;i<m.limb.length;i+=4){const j=m.limb[i];this.limb.push(!loose&&j===J.skirt?0:j,m.limb[i+1]+y*TALL,m.limb[i+2],m.limb[i+3])}return this;
  }
  geometry(){const g=this.k.geometry('plain');g.setAttribute('limb',new window.THREE.Float32BufferAttribute(this.limb,4));return g}
}
// A round, closed sleeve of cloth through a few rings: [height, width, depth, forward].
const tube=(k,rings,n,col,{x=0,z=0,fold=0,shade}={})=>k.piece('plain',b=>k.sheet(b,(u,v)=>{
  const a=u*2*PI,q=v*(rings.length-1),i=min(rings.length-2,floor(q)),t=q-i,r=rings[i],s=rings[i+1],w=1+fold*(1-v)*cos(a*7);
  return [x+mix(r[1],s[1],t)*w*sin(a),mix(r[0],s[0],t),z+(r[3]||0)*(1-t)+(s[3]||0)*t+mix(r[2],s[2],t)*w*cos(a)];
},n,rings.length-1,1,1,col,shade||((u,v)=>.72+.28*v)));
const ball=(k,x,y,z,rx,ry,rz,col,n=8,m=6)=>k.piece('plain',b=>k.sheet(b,(u,v)=>{const a=u*2*PI,q=sin(PI*v);return [x+rx*q*sin(a),y-ry*cos(PI*v),z+rz*q*cos(a)]},n,m,1,1,col,(u,v)=>.8+.2*v));
// An arm or a leg through points, thicker where the cloth is wide.
const limb=(k,line,col,n=6)=>k.piece('plain',b=>k.sheet(b,(u,v)=>{
  const q=v*(line.length-1),i=min(line.length-2,floor(q)),t=q-i,A=line[i],B=line[i+1],a=u*2*PI;let dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2];const l=hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l;
  const s=hypot(dy,dz)||1,ux=s,uy=-dx*dy/s,uz=-dx*dz/s,vx=0,vy=dz/s,vz=-dy/s,r=mix(A[3],B[3],t),c=cos(a)*r,d=sin(a)*r;
  return [mix(A[0],B[0],t)+ux*c+vx*d,mix(A[1],B[1],t)+uy*c+vy*d,mix(A[2],B[2],t)+uz*c+vz*d];
},n,line.length-1,1,1,col,(u,v)=>1-.2*v));

function dress(m,{seated=false}={}){
  /* legs and shoes */
  if(!seated)for(const g of [-1,1]){
    const o={joint:g<0?J.legL:J.legR,pivot:.86};
    m.add(k=>limb(k,[[g*.085,.88,0,.085],[g*.095,.48,.01,.078],[g*.1,.09,-.01,.058]],'#ffffff'),{...o,dye:2});
    m.add(k=>{k.box(g*.1,0,.045,.1,.085,.27,{col:'#3a2c26',lean:.012});k.box(g*.1,.0,.165,.085,.055,.07,{col:'#5b463a'})},o);
  }
  /* long robe, or a working man's tunic */
  if(!seated){
    m.add(k=>tube(k,[[.1,.27,.25],[.42,.235,.21],[.75,.2,.16],[1.02,.165,.125]],14,'#ffffff',{fold:.07}),{joint:J.skirt,pivot:1,part:P.long,dye:1});
    m.add(k=>tube(k,[[.085,.275,.255],[.13,.272,.252]],14,CREAM,{fold:.07,shade:()=>.95}),{joint:J.skirt,pivot:1,part:P.long});
    for(const p of [P.short,P.armour])m.add(k=>tube(k,[[.56,.225,.19],[.8,.2,.155],[1.02,.168,.125]],12,'#ffffff',{fold:.06}),{joint:J.skirt,pivot:1,part:p,dye:1});
  }
  /* trunk, crossed collar and sash */
  m.add(k=>tube(k,[[.98,.168,.126],[1.14,.178,.13],[1.3,.2,.128],[1.42,.165,.1],[1.475,.07,.066]],12,'#ffffff',{shade:(u,v)=>.84+.16*v}),{dye:1});
  m.add(k=>{for(const g of [-1,1])k.bar([[g*.075,1.455,.07],[g*.035,1.33,.128],[-g*.045,1.17,.137],[-g*.085,1.07,.13]],.045,.012,{col:CREAM})});
  m.add(k=>tube(k,[[.985,.176,.134],[1.065,.178,.136]],12,'#ffffff',{shade:()=>1}),{dye:2});
  m.add(k=>k.box(.05,.78,.142,.05,.24,.012,{col:'#ffffff'}),{dye:2,joint:J.skirt,pivot:1});
  /* sleeves and hands */
  for(const g of [-1,1]){
    const o={joint:g<0?J.armL:J.armR,pivot:1.39};
    m.add(k=>limb(k,[[g*.17,1.41,0,.07],[g*.245,1.2,-.015,.083],[g*.245,1.0,.05,.105],[g*.235,.9,.1,.125]],'#ffffff',7),{...o,dye:1});
    m.add(k=>{limb(k,[[g*.235,.915,.095,.128],[g*.234,.885,.108,.131]],CREAM,7)},o);
    m.add(k=>k.piece('plain',b=>{const c=[g*.234,.9,.102],n=7,at=i=>{const a=i/n*2*PI;return [c[0]+.122*cos(a),c[1]+.122*.45*sin(a)*1.0,c[2]+.122*.9*sin(a)]};for(let i=0;i<n;i++)k.face(b,[c,at(i),at(i+1)],[[0,0],[.1,0],[.1,.1]],'#ffffff',[.42,.5,.5]);}),{...o,dye:1});
    m.add(k=>ball(k,g*.235,.865,.125,.042,.06,.045,SKIN,6,4),o);
  }
  /* neck, head, hair and face */
  m.add(k=>{k.cyl(0,1.45,.005,.05,.048,.09,7,{col:SKIN,cap:false});ball(k,0,1.625,.012,.096,.128,.108,SKIN,10,7);k.box(0,1.6,.118,.022,.045,.02,{col:'#d9a57e',lean:.005});
    for(const g of [-1,1]){k.box(g*.04,1.632,.107,.026,.014,.01,{col:'#1d1714'});k.box(g*.041,1.662,.106,.038,.009,.01,{col:HAIR});ball(k,g*.096,1.615,.005,.015,.03,.02,SKIN,5,3)}k.box(0,1.557,.108,.036,.01,.008,{col:'#a8604c'})},{joint:J.head,pivot:1.5});
  m.add(k=>k.piece('plain',b=>k.sheet(b,(u,v)=>{const a=mix(-.02,1.02,u)*PI*1.36+PI*.32,q=sin(PI*mix(.36,1,v));return [.108*q*sin(a),1.635-.136*cos(PI*mix(.36,1,v)),.008+.119*q*cos(a)]},9,5,1,1,HAIR,()=>1)),{joint:J.head,pivot:1.5});
  m.add(k=>k.piece('plain',b=>k.sheet(b,(u,v)=>{const a=u*2*PI,q=sin(PI*mix(.72,1,v));return [.106*q*sin(a),1.632-.14*cos(PI*mix(.72,1,v)),.008+.117*q*cos(a)]},9,3,1,1,HAIR,()=>1)),{joint:J.head,pivot:1.5});
  const head=part=>({joint:J.head,pivot:1.5,part});
  m.add(k=>{k.box(0,1.49,.1,.06,.075,.035,{col:HAIR,lean:-.012});k.box(0,1.415,.112,.03,.085,.02,{col:HAIR});for(const g of [-1,1])k.box(g*.03,1.57,.114,.035,.01,.01,{col:HAIR})},head(P.beard));
  m.add(k=>{k.cyl(0,1.735,-.03,.05,.034,.075,7,{col:HAIR});k.cyl(0,1.745,-.03,.052,.052,.022,7,{col:'#8d3b2b'})},head(P.knot));
  m.add(k=>{k.cyl(0,1.69,0,.113,.1,.085,9,{col:'#26221f'});k.box(0,1.765,-.035,.13,.07,.1,{col:'#1e1b19',lean:.01});k.box(0,1.62,-.125,.15,.17,.014,{col:'#26221f'})},head(P.cap));
  m.add(k=>{k.cyl(0,1.72,-.01,.06,.05,.09,8,{col:'#1b1817'});k.box(0,1.765,-.01,.25,.018,.03,{col:'#c89b45'});k.box(0,1.8,-.02,.07,.07,.13,{col:'#1b1817',lean:.008})},head(P.guan));
  m.add(k=>{k.piece('plain',b=>{k.sheet(b,(u,v)=>{const a=u*2*PI,q=mix(.3,.012,v**.9);return [q*sin(a),1.67+.2*v,q*cos(a)]},14,3,1,1,STRAW,(u,v)=>.8+.24*((v*9|0)%2)*.5+.1*v);k.sheet(b,(u,v)=>{const a=-u*2*PI,q=mix(.3,.06,v);return [q*sin(a),1.668+.1*v,q*cos(a)]},14,1,1,1,'#8d6f3c',()=>.62)})},head(P.straw));
  m.add(k=>{k.piece('plain',b=>k.sheet(b,(u,v)=>{const a=u*2*PI,q=sin(PI*mix(.57,1,v));return [.114*q*sin(a),1.632-.15*cos(PI*mix(.57,1,v)),.008+.125*q*cos(a)]},10,4,1,1,'#ffffff'));k.box(.0,1.6,-.135,.05,.1,.05,{col:'#ffffff',lean:.01})},{...head(P.scarf),dye:2});
  m.add(k=>{ball(k,0,1.79,-.045,.06,.06,.05,HAIR,7,5);for(const g of [-1,1])ball(k,g*.095,1.7,-.05,.045,.06,.045,HAIR,6,4);k.box(0,1.78,.005,.2,.012,.012,{col:'#d9ab4b'});ball(k,.1,1.786,.006,.018,.018,.018,'#c9473b',5,4);k.box(0,1.45,-.12,.07,.2,.03,{col:HAIR,lean:.01})},head(P.buns));
  m.add(k=>{k.cyl(0,1.655,.004,.122,.1,.07,9,{col:'#555f63',cap:false});k.cyl(0,1.725,.004,.1,.02,.075,9,{col:'#646f73'});k.cyl(0,1.79,.0,.012,.006,.06,5,{col:'#b8894a'});ball(k,0,1.87,-.015,.022,.05,.03,'#b8382b',6,4);k.box(0,1.56,-.1,.2,.11,.03,{col:'#4c5559',lean:-.01});for(const g of [-1,1])k.box(g*.108,1.555,.01,.016,.12,.1,{col:'#4c5559'})},head(P.helmet));
  /* armour of small plates, a shoulder cloth */
  m.add(k=>{for(let i=0;i<5;i++)tube(k,[[1.0+i*.075,.196-.002*i,.15],[1.088+i*.075,.19-.002*i,.144]],12,i%2?'#4d4a46':'#5d5a54',{shade:(u,v)=>.66+.42*v});for(let i=0;i<4;i++)tube(k,[[.62+i*.09,.245-.014*i,.208-.014*i],[.73+i*.09,.226-.014*i,.19-.014*i]],12,i%2?'#4d4a46':'#5d5a54',{shade:(u,v)=>.66+.42*v});
    for(const g of [-1,1])for(let i=0;i<3;i++)k.box(g*(.215+.016*i),1.33-i*.075,0,.1,.085,.18,{col:i%2?'#4d4a46':'#5d5a54',lean:.008});k.box(0,1.0,.15,.34,.05,.02,{col:'#7c3026'})},{part:P.armour});
  m.add(k=>{tube(k,[[1.18,.235,.175],[1.34,.222,.15],[1.47,.1,.085]],12,'#ffffff',{fold:.05})},{part:P.shawl,dye:2});
  /* things carried */
  const basket=(k,x,y,z,r=.2,h=.2,fill='#a9b56a')=>{k.cyl(x,y,z,r*.8,r,h,9,{col:'#b88e50',cap:false});k.cyl(x,y+h*.86,z,r*.95,r*.5,.05,8,{col:fill});k.cyl(x,y+h-.015,z,r*1.05,r*1.05,.025,9,{col:'#8d6836',cap:false});for(const a of [0,2.1,4.2])k.bar([[x+r*sin(a),y+h,z+r*cos(a)],[x,y+.86,z]],.012,.012,{col:'#6c5436'})};
  m.add(k=>{k.bar([[.13,1.435,-.86],[.13,1.475,-.4],[.13,1.485,0],[.13,1.475,.4],[.13,1.435,.86]],.045,.035,{col:WOOD});basket(k,.13,.56,-.8);basket(k,.13,.56,.8,.2,.2,'#d9793f')},{part:P.pole});
  m.add(k=>{k.cyl(0,.92,-.26,.13,.19,.42,9,{col:'#b28a4e',cap:false});k.cyl(0,1.3,-.26,.17,.08,.09,8,{col:'#8ca05c'});k.cyl(0,1.32,-.26,.196,.196,.03,9,{col:'#8a6434',cap:false});for(const g of [-1,1])k.bar([[g*.1,1.0,.135],[g*.12,1.3,.13],[g*.11,1.46,0],[g*.1,1.3,-.15]],.03,.015,{col:'#6a4a30'})},{part:P.basket});
  m.add(k=>{k.cyl(.2,.98,.3,.013,.011,1.06,5,{col:WOOD,cap:false})},{part:P.parasol});
  m.add(k=>{k.piece('plain',b=>{k.sheet(b,(u,v)=>{const a=u*2*PI,q=mix(.52,.012,v);return [.2+q*sin(a),1.84+.22*v**1.25,.3+q*cos(a)]},16,3,1,1,'#ffffff',(u,v)=>.82+.18*((u*16|0)%2)+.06*v);k.sheet(b,(u,v)=>{const a=-u*2*PI,q=mix(.52,.02,v);return [.2+q*sin(a),1.835+.2*v**1.25,.3+q*cos(a)]},16,2,1,1,'#ffffff',()=>.6)})},{part:P.parasol,dye:2});
  m.add(k=>{k.box(0,1.03,.3,.34,.2,.22,{col:'#ffffff',lean:.03});k.box(0,1.215,.3,.1,.06,.08,{col:'#ffffff',lean:.02});k.bar([[-.17,1.12,.3],[.17,1.12,.3]],.235,.02,{col:CREAM})},{part:P.bundle,dye:2});
  m.add(k=>{k.cyl(.3,.02,.26,.016,.015,2.16,5,{col:'#6b4a30',cap:false});k.cyl(.3,2.18,.26,.032,.002,.24,4,{col:'#e3e8e8'});k.cyl(.3,2.1,.26,.05,.02,.1,6,{col:'#b43a2c'})},{part:P.spear});
  return m;
}

// Speaking figures share the citizens' body measurements. The atlas is also
// the dialogue art. Landmarks are [nose x, eyes y, temple radius, brow to
// hairline from eyes, eyes to chin] in the source sheet, in pixels.
const portraits=[
  {table:[214,145,93,83,137],second:[606,128,110,56,137],
   magistrate:[992,139,89,59,142],shop:[1394,143,95,65,137],traveler:[1792,159,91,78,142]},
  {table:[212,528,93,62,144],second:[610,538,96,58,144],
   magistrate:[993,539,91,70,142],shop:[1408,573,88,85,131],traveler:[1797,529,91,78,142]}
];
const travelers=[
  {hero:[282,231,112,100,179],partyA:[780,242,110,110,164],partyB:[1287,206,121,98,176]},
  {hero:[280,722,111,87,183],partyA:[781,690,126,87,188],partyB:[1285,708,121,94,190]}
];
function opera(role,river,model){
  const hero=role==='hero',witness=role==='partyA'||role==='partyB',extra=hero||witness;
  const kite=role==='partyA'&&river,poet=role==='partyB'&&!river;
  const k=model?.k||new W.Kit(),king=role==='table',smith=role==='second',guide=role==='magistrate';
  const traveler=role==='traveler',lady=kite||role==='shop'&&!river,merchant=role==='shop'&&river||witness&&!kite&&!poet;
  const old=river?king:guide,formal=king||guide||poet;
  const ink='#252025',jet='#1a171a',gold='#cd9c52',red='#a4432e',pearl='#f1dfbf';
  const silk=witness?(kite?'#993553':poet?'#375348':river?'#485e3d':'#a23e2b'):king?(river?'#36575a':'#822b24'):smith?(river?'#a44f36':'#414863'):
    guide?(river?'#354967':'#782b32'):traveler?'#654455':lady?'#875565':'#975832';
  const trim=formal?gold:traveler?(river?'#426469':'#a13b2a'):lady?'#ebc595':merchant?'#73836b':'#61412e';
  const hair=old?'#d9cbb5':ink,skin=lady?'#f0c19c':smith?'#d59a6d':SKIN;
  const [cx,cy,rx,above,below]=(extra?travelers:portraits)[river?0:1][role];
  const eye=1.632,R=smith?.109:merchant?.103:lady?.09:.096;
  const bead=(x,y,z,r,col)=>ball(k,x,y,z,r,r,r,col,7,5);
  const band=(y,r,d,h,col)=>tube(k,[[y,r,d],[y+h,r,d]],16,col,{shade:()=>1});
  const edge=(path,r,col)=>limb(k,path.map(p=>[...p,r]),col,7);
  function head(){
    k.cyl(0,1.445,.005,.054,.05,.131,10,{col:skin});
    ball(k,0,eye+.011,-.037,R+.009,.129,.101,old?'#756358':ink,18,12);
    for(const g of [-1,1])ball(k,g*R,eye-.019,.008,.014,.03,.018,skin);
    // Sweep the jaw up into the cheekbones. Give the nose its own profile
    // while keeping the eyes and mouth at their drawn positions.
    k.piece('plain',b=>{
      const start=b.pos.length/3;
      const width=v=>1-.63*Math.pow(max(0,1-v/.435),2.35)-.31*Math.pow(max(0,(v-.74)/.26),2);
      const nose=(a,y)=>.024*Math.exp(-a*a*27- (y+.042)**2/.00047)+.009*Math.exp(-a*a*46-y*y/.0018);
      k.sheet(b,(u,v)=>{
        const a=(u-.5)*PI,y=(v-.5)*.266,chin=max(0,-y/.133);
        const z=.009+.057*chin**3+(.109-.076*chin**3-.053*max(0,y/.133)**3)*cos(a);
        return [R*width(v)*sin(a),eye+y,z+nose(a,y)];
      },24,20,1,1,'#ffffff',()=>1);
      for(let i=start;i<b.pos.length/3;i++){
        const u=b.uv[2*i],v=b.uv[2*i+1],t=v*2-1;
        b.uv[2*i]=(cx+rx*width(v)*sin((u-.5)*PI))/(extra?1536:1983);
        b.uv[2*i+1]=1-(cy-t*(t<0?below:min(above*1.84,cy-(river?3:extra?515:399))))/(extra?1024:793);
      }
      b.faceRange=[start,b.pos.length/3];
    });
    for(const g of [-1,1]){
      const lock=old?'#96816c':ink;
      limb(k,[[g*R*.81,eye+.068,.045,.022],[g*R*.98,eye+.016,.026,.01],
        [g*R*.93,eye-.049,.031,.004]],lock);
    }
    if(hero){
      // Sweep ink-black locks up into the tie, with loose tapered strands at the ears.
      ball(k,0,1.696,-.018,.115,.099,.129,ink,18,10);
      for(const g of [-1,1]){
        for(let j=0;j<5;j++){
          const a=j*.31+.08;
          limb(k,[[g*.109*cos(a),1.574,-.125*sin(a)-.012,.004],
            [g*.108*cos(a),1.642,-.122*sin(a)-.016,.021],
            [g*.092*cos(a),1.726,-.11*sin(a)-.018,.027],
            [g*.016,1.79,-.047,.009]],j%2?'#343038':'#211e27',8);
        }
        limb(k,[[g*.067,1.746,.067,.024],[g*.097,1.686,.055,.024],
          [g*.108,1.601,.062,.012],[g*.094,1.524,.08,.001]],ink,8);
        limb(k,[[g*.071,1.75,.062,.018],[g*.069,1.702,.091,.017],
          [g*.046,1.657,.114,.001]],jet);
      }
      limb(k,[[-.054,1.759,.071,.021],[-.02,1.715,.104,.016],[.01,1.671,.117,.001]],ink,8);
    }else if(formal){
      if(!poet){
      const w=old?.062:king?.04:.031,L=king?.218:.168;
      tube(k,[[1.512-L,.005,.011,.187],[1.511-L*.65,w*.65,.036,.168],
        [1.495,w,.048,.098],[1.531,w*.59,.011,.095]],15,hair,{fold:.075});
      for(const sign of [-1,1]){
        const line=old?'#96816c':'#58433a';
        limb(k,[[sign*w*.45,1.505,.146,.0035],[sign*w*.39,1.503-L*.65,.201,.003],
          [sign*.004,1.519-L,.195,.001]],line,5);
        if(old)limb(k,[[sign*.047,1.553,.104,.009],[sign*.068,1.483,.131,.007],
          [sign*.062,1.425,.17,.002]],hair);
      }
      }
      // Court caps, lacquer, brass edging and the emperor's bead strands.
      k.cyl(0,1.69,0,.118,.143,.148,16,{col:ink});
      k.cyl(0,1.691,0,.12,.121,.011,16,{col:gold,cap:false});
      for(let j=-2;j<=2;j++)k.put(0,0,0,j*.51,()=>edge([[0,1.709,.122],[0,1.84,.145]],j?.003:.008,gold));
      k.box(0,1.712,.128,.057,.062,.019,{col:gold});
      bead(0,1.743,.141,.016,red);
      if(king&&!river){
        k.box(0,1.833,0,.346,.024,.325,{col:jet,bottom:true});
        k.box(0,1.857,0,.348,.008,.327,{col:gold});
        for(const g of [-1,1])for(const x of [.126,.151]){
          k.cyl(g*x,1.565,.157,.002,.002,.273,5,{col:gold});
          for(let i=0;i<10;i++)bead(g*x,1.811-i*.027,.157,.008,i===9?red:gold);
        }
      }
    }else if(smith||witness&&!kite){
      ball(k,0,1.73,-.008,.129,.078,.129,silk,14,8);
      band(1.685,.125,.128,.034,silk);
      edge([[-.108,1.696,.068],[-.064,1.712,.114],[0,1.719,.129],[.063,1.712,.113],[.106,1.696,.069]],.007,witness?trim:river?'#c36d4a':'#5b6481');
      for(const g of [0,1])limb(k,[[-.077,1.71,-.091,.024],[-.163,1.664-g*.048,-.119,.033],
        [-.221+g*.044,1.704-g*.15,-.121,.016]],silk);
    }else if(traveler){
      const straw='#c99f60';
      k.cyl(0,1.702,-.01,.312,.041,.155,22,{col:straw});
      k.cyl(0,1.693,-.01,.315,.312,.012,22,{col:'#80603b'});
      k.piece('plain',b=>k.sheet(b,(u,v)=>{
        const a=-u*2*PI,q=mix(.313,.072,v);return [q*sin(a),1.694+.119*v,-.01+q*cos(a)];
      },22,1,1,1,'#8b663c'));
      for(let i=0;i<12;i++)k.put(0,0,-.01,i*PI/6,()=>edge([[0,1.704,.31],[0,1.858,.041]],.003,'#946938'));
      for(const g of [-1,1])edge([[g*.109,1.731,.049],[g*.094,1.47,.111],[0,1.341,.174]],.004,'#986636');
    }else if(lady){
      if(kite)for(const g of [-1,1])ball(k,g*.116,1.73,-.037,.062,.059,.063,ink,12,8);
      ball(k,0,1.752,-.057,.11,.093,.103,ink,14,9);
      ball(k,0,1.558,-.099,.078,.13,.062,ink);
      k.box(0,1.777,-.005,.31,.009,.011,{col:gold});
      for(const g of [-1,1]){
        k.cyl(g*.105,1.507,.037,.003,.003,.086,6,{col:gold});
        bead(g*.105,1.503,.037,.012,red);
      }
      for(let i=0;i<6;i++)bead(.105+.022*cos(i*PI/3),1.771+.022*sin(i*PI/3),.068,.019,'#bb5740');
      bead(.105,1.771,.085,.014,gold);
      k.cyl(-.143,1.682,0,.004,.004,.1,6,{col:gold});
    }else{
      ball(k,0,1.717,-.013,.108,.076,.126,ink,14,8);
      bead(0,1.805,-.045,.063,ink);
      band(1.694,.113,.126,.043,trim);
      k.cyl(0,1.775,-.047,.055,.06,.018,10,{col:gold});
    }
  }
  // The collar, belt, shoulder and neck sit at the same heights as in dress().
  // The court uses the same kneeling offset as the officials at the low tables.
  function coat(){
    tube(k,[[.98,.168,.126],[1.14,.18,.13],[1.32,smith?.22:.197,.131],
      [1.42,.164,.103],[1.473,.067,.066],[1.482,.052,.045]],16,silk);
    for(const g of [-1,1]){
      const lapel=(offset,lift)=>[[g*(.077+offset),1.457,.068+lift],[g*(.049+offset),1.342,.134+lift],
        [g*(-.03+offset),1.206,.138+lift],[g*(-.123+offset),1.04,.103+lift]];
      edge(lapel(0,g>0?.01:0),.024,formal?ink:pearl);
      edge(lapel(.019,g>0?.023:.013),.008,trim);
      if(formal){
        edge(lapel(-.018,g>0?.02:.009),.005,pearl);
        for(let j=0;j<5;j++){
          const a=j*.055+.031;
          bead(g*(.071-a*.42),1.416-a,.148+.012*(g>0)-.4*max(0,.086-a),.009,gold);
        }
      }
    }
    band(.982,.182,.143,.082,ink);
    band(1.044,.184,.145,.013,trim);
    k.box(0,.992,.142,.098,.055,.018,{col:gold,lean:.004});
    k.box(0,1.002,.151,.067,.035,.012,{col:merchant?trim:red});
    if(traveler||lady){
      tube(k,[[1.263,.219,.153],[1.353,.222,.154],[1.471,.091,.093]],16,trim,{fold:.048});
      edge([[-.174,1.409,.075],[-.04,1.334,.156],[.154,1.42,.101]],.015,lady?pearl:'#ab9373');
    }
    // Ease each sleeve round the elbow. Each ring stores center, width,
    // hanging depth, bend angle and the amount the palms turn inward.
    for(const g of [-1,1]){
      const working=smith||traveler,arm=smith?.206:.178;
      const x=working?.229:king?.001:guide?.068:.133,
        y=working?(g>0?1.019:.871):formal?1.112:1.061,
        z=working?(g>0?.192:.104):formal?.264:.231;
      const w=working?.063:formal?.108:.082,d=working?.063:formal?.146:.114;
      const fold=working?.05:king?1.54:guide?.96:.475;
      const turn=working?(g<0?.62:1.19):1.58;
      const end=(s,r=1)=>[x+s*sin(fold),y-(d-w)*1.17-s*.16,z-s*cos(fold),w*r,d*r,turn,fold];
      function sleeve(rings,col){
        k.piece('plain',b=>k.sheet(b,(u,v)=>{
          const p=v*(rings.length-1),i=min(rings.length-2,floor(p)),t=p-i;
          const [X,Y,Z,W,D,bend,curl]=rings[i].map((a,j)=>mix(a,rings[i+1][j],t));
          const a=u*2*PI,l=W*cos(a),h=D*sin(a);
          return [g*X+l*cos(curl)-g*h*cos(bend)*sin(curl),
            Y+h*sin(bend),Z+h*cos(bend)*cos(curl)+g*l*sin(curl)];
        },16,rings.length-1,1,1,col,(u,v)=>.91+.09*sin(u*2*PI)));
      }
      sleeve([[arm-.083,1.451,0,.036,.063,0,0],[arm-.014,1.427,0,.079,.091,0,0],
        [arm+.029,1.379,0,.088,.099,0,0],[arm+.073,1.211,-.007,.089,.087,.06,0],
        [arm+.084,working?1.09:1.079,.001,.086,.099,.37,0],
        working?[.271,g>0?1.037:.96,.048,.078,.084,turn*.7,0]:[.255,1.016,.067,.103,.132,1.04,.1],
        working?end(.055):[.204,1.018,.175,.102,d,1.55,.46],end(working?.029:.058),end(.036)],silk);
      sleeve([end(.037,1.015),end(.009,1.012)],formal?ink:trim);
      sleeve([end(.027,1.023),end(.021,1.02)],formal?gold:pearl);
      sleeve([end(.01,1.01),end(.001),end(0,.924)],pearl);
      sleeve([end(.001,.93),end(.005,.001)],working?'#52392e':silk);
      if(!king){
        const X=g*(x-.026*sin(fold)),Z=z+.038*cos(fold);
        ball(k,X,y,Z,.042,.049,.054,skin,10,6);
        ball(k,X-g*.026,y+.022,Z+.033,.018,.02,.033,skin);
      }
    }
    if(smith){
      for(const g of [-1,1]){
        edge([[g*.167,1.432,.026],[g*.139,1.333,.109],[g*.113,1.216,.153]],.018,'#62432c');
      }
      k.piece('plain',b=>k.sheet(b,(u,v)=>{
        const x=(u-.5)*mix(.391,.271,v);
        return [x,.605+.64*v,.207-.044*v+.009*sin(v*PI)-1.69*x*x];
      },14,6,1,1,'#6c412c'));
      for(const g of [-1,1])bead(g*.111,1.219,.149,.012,gold);
      k.cyl(.215,.814,.249,.015,.017,.435,8,{col:'#8f5b36'});
      k.box(.215,1.171,.249,.208,.076,.074,{col:'#414047',lean:.007,bottom:true});
      k.box(.314,1.172,.249,.039,.078,.079,{col:'#848078'});
    }else if(traveler){
      k.cyl(0,.844,-.239,.139,.2,.511,12,{col:'#ac7d48'});
      for(const h of [.87,1.087,1.337]){
        const r=.15+(h-.87)*.118;
        k.cyl(0,h,-.239,r,r,.021,12,{col:'#765136'});
      }
      for(const g of [-1,1])edge([[g*.129,1.112,.11],[g*.133,1.337,.144],[g*.12,1.466,0],
        [g*.12,1.269,-.197]],.013,'#725031');
      k.cyl(.215,0,.243,.014,.013,1.387,8,{col:'#745035'});
      k.cyl(.215,1.237,.243,.016,.016,.131,8,{col:'#b28851'});
    }else if(lady||merchant){
      k.box(0,1.084,.293,.304,.047,.106,{col:pearl});
      for(const y of [1.078,1.13])k.box(0,y,.293,.313,.01,.113,{col:lady?'#344252':'#814337'});
      k.box(-.06,1.074,.293,.016,.07,.119,{col:lady?red:trim});
    }else if(guide){
      k.box(0,1.068,.286,.081,.316,.022,{col:'#dfc59a',lean:.006});
    }
  }
  function lower(){
    if(king){
      tube(k,[[.005,.35,.425,.1],[.14,.35,.436,.1],[.3,.27,.32,.06],[.46,.177,.152]],18,silk,{fold:.028});
      tube(k,[[.009,.366,.454,.1],[.041,.366,.454,.1]],18,gold);
    }else{
      for(const g of [-1,1]){
        limb(k,[[g*.085,.875,0,.083],[g*.094,.476,.01,.077],[g*.1,.075,-.008,.054]],'#403332',9);
        k.box(g*.1,0,.046,.103,.074,.268,{col:ink,lean:.009});
        k.box(g*.1,0,.05,.108,.018,.275,{col:'#735842'});
        if(smith||merchant)for(const y of [.145,.31])k.cyl(g*.097,y,0,.069,.068,.024,9,{col:'#67513d'});
      }
      const hem=smith||merchant?.554:traveler?.225:.096;
      const w=hem>.4?.227:.269,d=hem>.4?.192:.247;
      tube(k,[[hem,w,d],[mix(hem,.98,.43),mix(w,.17,.43),mix(d,.13,.43)],[.82,.189,.152],
        [1.016,.169,.125]],18,silk,{fold:.058});
      tube(k,[[hem-.006,w+.007,d+.007],[hem+.021,w+.004,d+.004]],18,trim,{fold:.049,shade:()=>1});
    }
    if(formal||lady){
      const panel=(u,v)=>{
        const x=(u-.5)*(king?.327:.221)*mix(1,.56,v);
        const z=king?.577-.207*max(0,v-.23)-.245*max(0,v-.59)*2.1:.26-.097*v;
        return [x,mix(king?.053:.144,king?.429:.993,v),z-x*x*1.36];
      };
      k.piece('plain',b=>{
        k.sheet(b,panel,8,10,1,1,trim);
        k.sheet(b,(u,v)=>{
          const [x,y,z]=panel(.062+.876*u,.035+.965*v);return [x,y,z+.006];
        },8,10,1,1,king?ink:silk);
      });
      if(king){
        for(let j=0;j<4;j++)for(const g of [-1,1]){
          const mark=[[.16,.005],[.27,.064],[.15,.134],[.08,.077],[.163,.045],[.199,.072]];
          const path=mark.map(([dx,dy])=>{
            const [x,y,z]=panel(.5+dx*g,.184*j+.22+dy);
            return [x,y,z+.011];
          });
          edge(path,.005,gold);
        }
      }
      const [,y,z]=panel(.5,king?.129:.32);
      const r=king?.032:.035;
      for(const g of [-1,1])edge([[0,y+r,z-.55*r+.013],[g*r,y,z+.012],[0,y-r,z+.55*r+.01]],.006,gold);
      bead(0,y,z+.016,.012,trim);
    }
  }
  k.put(0,0,0,0,()=>{
    if(hero)return head();
    lower();
    k.put(0,king?-.56:0,0,0,()=>{coat();head()});
  },TALL);
  // Negative U selects undyed texture (the same vertex paint as townsfolk).
  const b=k.bin('plain'),[a,z]=b.faceRange;
  for(let i=0;i<b.uv.length/2;i++)if(i<a||i>=z){b.uv[i*2]=-1;b.uv[i*2+1]=0}
  if(hero){
    for(let i=model.limb.length/4;i<b.pos.length/3;i++)model.limb.push(J.head,1.5*TALL,0,0);
    return model.geometry();
  }
  return k.geometry('plain');
}

// A courier in a split riding coat. All cloth and fittings share the walker
// mesh so the line pass, the lighting and the stride stay in sync.
function hero(){
  const m=new Model(),ink='#242331',boot='#34282a',bronze='#b88342',gold='#f3c56a',red='#c53827';
  const dye={dye:1},white='#ffffff',head={joint:J.head,pivot:1.5};
  const cord=(k,line,r,col)=>limb(k,line.map(p=>[...p,r]),col,8);
  const band=(k,y,r,d,h,col)=>tube(k,[[y,r,d],[y+h,r,d]],24,col,{shade:()=>1});
  m.add(k=>{
    tube(k,[[.948,.174,.132],[1.072,.167,.13],[1.308,.21,.143],[1.414,.181,.12],[1.475,.072,.066]],22,white);
    tube(k,[[1.388,.198,.118],[1.461,.123,.103],[1.5,.087,.082]],22,white);
  },dye);
  m.add(k=>{
    for(const g of [-1,1]){
      const path=(x,y)=>[[g*(.08+x),1.47,.073+y],[g*(.05+x),1.35,.143+y],
        [g*(-.04+x),1.213,.151+y],[g*(-.136+x),1.035,.096+y]];
      cord(k,path(0,g*.012),.024,CREAM);
      cord(k,path(.025,g*.012+.006),.009,gold);
    }
    band(k,.962,.184,.145,.111,boot);
    for(const y of [.96,1.063])band(k,y,.187,.148,.012,bronze);
    k.box(0,.977,.147,.127,.076,.015,{col:gold});
    k.box(0,.988,.159,.099,.051,.013,{col:ink});
    ball(k,0,1.014,.17,.019,.02,.01,'#58b3a1');
    k.box(-.182,.87,-.043,.078,.139,.147,{col:'#633d2e',lean:.018,bottom:true});
    k.box(-.19,.93,-.045,.084,.048,.152,{col:bronze});
  });
  const tails={joint:J.skirt,pivot:1.008};
  m.add(k=>tube(k,[[.52,.255,.205],[.731,.221,.175],[.981,.174,.131]],24,white,{fold:.046}),{...tails,...dye});
  m.add(k=>{
    band(k,.511,.27,.22,.047,ink);band(k,.552,.266,.216,.013,gold);
    cord(k,[[.124,.97,.103],[.082,.74,.177],[.056,.524,.218]],.009,gold);
    for(const g of [-1,1])limb(k,[[.115,.998,.126,.021],[.164,.92,.145,.024],
      [.17+.041*g,.811,.149,.02],[.183+.048*g,.68+.073*g,.166,.008]],red);
  },tails);
  for(const g of [-1,1]){
    const leg={joint:g<0?J.legL:J.legR,pivot:.86};
    m.add(k=>{
      limb(k,[[g*.087,.9,0,.089],[g*.096,.48,.01,.088],[g*.099,.45,.01,.081],
        [g*.102,.32,0,.064]],ink,12);
      tube(k,[[.037,.064,.112,.039],[.11,.064,.084,.013],[.23,.066,.069],[.378,.077,.08]],14,boot,{x:g*.102});
      for(const y of [.135,.308,.357])k.cyl(g*.102,y,0,y>.3?.078:.071,y>.3?.08:.071,.022,14,{col:y>.35?bronze:'#835137'});
      ball(k,g*.102,.062,.07,.072,.054,.14,boot,14,8);
      tube(k,[[.006,.065,.126,.066],[.028,.074,.146,.064],[.046,.072,.143,.064]],16,'#201b23',{x:g*.102});
    },leg);
    const arm={joint:g<0?J.armL:J.armR,pivot:1.39};
    m.add(k=>limb(k,[[g*.148,1.425,0,.067],[g*.216,1.36,0,.096],[g*.258,1.16,-.02,.086],
      [g*.27,1.071,.001,.096],[g*.273,1.024,.021,.059]],white,14),{...arm,...dye});
    m.add(k=>{
      for(let i=0;i<3;i++){
        const h=1.391-i*.068,x=g*(.194+i*.023);
        tube(k,[[h-.048,.113,.131],[h+.038,.089,.107],[h+.077,.04,.063]],16,i===1?'#424552':ink,{x});
        tube(k,[[h-.055,.115,.133],[h-.037,.112,.131]],16,i?bronze:gold,{x});
        for(const q of [-1,1])ball(k,x+g*.036,h-.01,q*.122,.011,.011,.008,gold);
      }
      limb(k,[[g*.27,1.071,0,.072],[g*.283,.962,.034,.062],[g*.286,.825,.09,.046]],boot,12);
      for(const h of [1.016,.972,.858]){
        const r=h>.95?.069:.057;
        limb(k,[[g*.284,h,.09-(h-.83)*.38,r],[g*.284,h-.02,.098-(h-.83)*.38,r]],bronze,12);
      }
      ball(k,g*.284,.798,.102,.044,.065,.054,SKIN,12,8);
      ball(k,g*.252,.813,.133,.019,.033,.026,SKIN);
    },arm);
  }
  // A scalloped mantle. The swallow, piping and hem follow the very same
  // surface and wind weights as the cloth beneath them.
  const cape={joint:8,pivot:1.45};
  const fabric=(u,v,lift=0)=>{
    const t=u*2-1,h=.97-.19*t*t+.038*cos(t*PI*2);
    return [t*(.144+.11*v+.052*sin(v*PI)),1.456-.035*t*t-h*v,
      -.076-.218*Math.pow(v,.56)+.077*t*t+.017*v*cos(t*PI*3)-lift];
  };
  m.add(k=>k.piece('plain',b=>k.sheet(b,fabric,30,22,1,1,white,(u,v)=>.92+.08*cos(u*PI*6)-.08*v)),{...cape,...dye});
  m.add(k=>k.piece('plain',b=>{
    for(const [lo,hi,c] of [[.917,1.006,ink],[.915,.932,gold],[.98,.998,bronze]])
      k.sheet(b,(u,v)=>fabric(u,mix(lo,hi,v),c===ink?.005:.009),30,2,1,1,c,()=>1);
    for(const x of [.015,.963])k.sheet(b,(u,v)=>fabric(x+u*.022,v*.926,.005),1,22,1,1,gold,()=>1);
    for(const g of [-1,1]){
      const feather=(u,v)=>{
        const x=.5+g*u*.39;
        return fabric(x,.401-.175*u+.08*sin(PI*u)+v*.096*(1-u),.009);
      };
      k.sheet(b,(u,v)=>feather(g<0?1-u:u,v),14,3,1,1,gold,()=>1);
      k.sheet(b,(u,v)=>fabric(.5+g*((g<0?1-u:u)*.083*(1-v)+v*v*.215),
        .464+v*.189,.01),3,12,1,1,CREAM,()=>1);
      cord(k,[[0,1.456,-.089],[g*.164,1.41,-.091],[g*.231,1.371,-.077]],.019,gold);
    }
    ball(k,0,1.056,-.239,.026,.054,.015,CREAM);
  }),cape);
  m.add(k=>{
    ball(k,0,1.839,-.064,.073,.082,.069,ink,15,10);
    k.cyl(0,1.768,-.056,.068,.062,.045,16,{col:red});
    k.cyl(0,1.797,-.056,.067,.066,.011,16,{col:gold});
    k.box(0,1.826,-.051,.23,.013,.018,{col:bronze});
    ball(k,-.116,1.832,-.051,.014,.014,.014,gold);
  },{...head,part:P.knot});
  m.add(k=>{
    k.cyl(0,1.702,-.008,.136,.117,.12,18,{col:ink});
    k.cyl(0,1.71,-.008,.137,.135,.017,18,{col:gold});
    k.box(0,1.79,-.052,.165,.091,.16,{col:ink,lean:.018});
  },{...head,part:P.cap});
  m.add(k=>{
    ball(k,0,1.742,-.012,.131,.083,.134,red,18,12);
    band(k,1.685,.127,.136,.05,red);band(k,1.698,.129,.139,.011,gold);
  },{...head,part:P.scarf});
  for(const g of [-1,1])m.add(k=>limb(k,[[.011,1.785,-.113,.016],[.073*g,1.728,-.166,.022],
    [.119*g,1.61,-.181,.019],[.146*g-.015,1.49+g*.052,-.176,.017],
    [.114*g-.064,1.365+g*.075,-.197,.004]],red,9),{joint:9,pivot:1.79});
  return opera('hero',true,m);
}

/* ---- animals ---- */
function beast(m,ox=false,coat='#ffffff'){
  const c=ox?'#7c5a3e':'#8a5a38',dark=ox?'#4a3526':'#2a1f1a',y=ox?.98:1.12,o={dye:ox?0:3};
  m.add(k=>{k.piece('plain',b=>k.sheet(b,(u,v)=>{const a=u*2*PI,z=mix(-.72,.66,v),q=(ox?.33:.27)*Math.pow(max(0,1-abs(2*v-1)**3.4),.5)*(1-.1*cos(v*6.3));return [q*sin(a),y+q*1.12*cos(a)+(ox&&v>.7?.08*sin((v-.7)*10):0),z]},11,9,1,1,ox?c:coat,(u)=>.8+.2*cos(u*2*PI)))},o);
  m.add(k=>{limb(k,[[0,y+.06,.5,.19],[0,y+(ox?.1:.34),.78,.125],[0,y+(ox?.1:.56),.95,.1]],ox?c:coat,8);limb(k,[[0,y+(ox?.16:.66),.9,.1],[0,y+(ox?.0:.52),1.14,.082],[0,y+(ox?-.1:.42),1.28,.06]],ox?c:coat,8)},o);
  m.add(k=>{for(const g of [-1,1]){k.cyl(g*.06,y+(ox?.22:.72),.9,.028,.004,.1,4,{col:dark});k.box(g*.085,y+(ox?.06:.56),1.07,.016,.03,.03,{col:'#14100e'})}k.box(0,y+(ox?-.1:.4),1.31,.085,.05,.03,{col:dark});
    if(ox)for(const g of [-1,1])k.bar([[g*.08,y+.2,.92],[g*.22,y+.26,.95],[g*.27,y+.42,1.0]],.04,.035,{col:'#e5dcc4'});
    else{k.bar([[0,y+.18,.5],[0,y+.5,.72],[0,y+.76,.88]],.05,.12,{col:dark});limb(k,[[0,y+.16,-.7,.05],[0,y-.1,-.86,.085],[0,y-.52,-.86,.03]],dark,6)}});
  if(ox)m.add(k=>limb(k,[[0,y+.15,-.7,.03],[0,y-.3,-.8,.02],[0,y-.46,-.8,.045]],dark,5));
  for(const [x,z,j] of [[-.15,.46,J.legL],[.15,.46,J.legR],[-.15,-.52,J.legR],[.15,-.52,J.legL]]){
    m.add(k=>limb(k,[[x,y-.04,z,.13],[x,y*.52,z+(z<0?-.05:.02),.07],[x,.16,z,.045],[x,.07,z,.055]],ox?c:coat,6),{...o,joint:j,pivot:y});
    m.add(k=>k.cyl(x,0,z+.01,.07,.055,.09,6,{col:dark}),{joint:j,pivot:y});
  }
}
function rider(){
  const m=new Model();beast(m);const y=.5;
  m.add(k=>{k.box(0,1.36,-.05,.5,.05,.62,{col:'#8f2f26',lean:.05});for(const g of [-1,1])k.box(g*.275,1.02,-.05,.02,.38,.5,{col:'#8f2f26'});k.box(0,1.4,-.06,.3,.08,.44,{col:'#4b3022',lean:.04});for(const g of [-1,1])k.bar([[g*.07,1.62,1.22],[g*.16,1.58,.7],[g*.1,1.66,.2]],.018,.018,{col:'#3a271d'})});
  // The rider sits: the walker's upper half, with the legs astride.
  const top=new Model();dress(top,{seated:true});m.join(top,0,y,-.06,false);
  for(const g of [-1,1]){m.add(k=>limb(k,[[g*.1,1.5,-.04,.13],[g*.29,1.3,.16,.11],[g*.31,.86,.06,.075]],'#ffffff',7),{dye:1});m.add(k=>k.box(g*.31,.74,.11,.09,.12,.26,{col:'#2e231e',lean:.012}))}
  return m.geometry();
}
function cart(){
  const m=new Model(),z0=-1.9;beast(m,true);
  m.add(k=>{for(const g of [-1,1])k.bar([[g*.36,.86,z0-.6],[g*.36,.95,-.6],[g*.3,1.14,.62]],.05,.05,{col:WOOD});k.bar([[-.34,1.24,.56],[0,1.33,.56],[.34,1.24,.56]],.09,.07,{col:'#5e412a'});
    k.box(0,.84,z0,1.0,.06,1.5,{col:'#a67b4c'});for(const g of [-1,1]){k.box(g*.5,.88,z0,.04,.3,1.5,{col:'#8c6239'});for(let i=0;i<5;i++)k.box(g*.52,.86,z0-.7+i*.35,.05,.4,.05,{col:'#6b4729'})}k.box(0,.88,z0-.74,1.0,.3,.04,{col:'#8c6239'});
    for(const [x,y,z,r] of [[-.25,.9,z0-.42,.24],[.24,.9,z0-.45,.25],[-.02,.9,z0+.02,.26],[.27,.9,z0+.42,.22],[-.27,.9,z0+.4,.23],[.02,1.24,z0-.24,.23]])k.piece('plain',b=>k.sheet(b,(u,v)=>{const a=u*2*PI,q=r*sin(PI*(.12+.8*v))**.6;return [x+q*sin(a),y+.44*v,z+q*cos(a)]},8,5,1,1,'#d9c79c',(u,v)=>.74+.26*v));
  });
  for(const g of [-1,1])m.add(k=>k.put(g*.62,.52,z0,PI/2,()=>{const n=16,at=(i,r)=>[r*cos(i/n*2*PI),r*sin(i/n*2*PI)];
    k.piece('plain',b=>{for(let i=0;i<n;i++){const [a,c]=at(i,.52),[d,e]=at(i+1,.52),[p,q]=at(i,.43),[r,s]=at(i+1,.43),w=.035,uv=[[0,0],[.1,0],[.1,.1],[0,.1]];k.face(b,[[p,q,w],[a,c,w],[d,e,w],[r,s,w]],uv,'#7b5535');k.face(b,[[r,s,-w],[d,e,-w],[a,c,-w],[p,q,-w]],uv,'#7b5535');k.face(b,[[a,c,w],[a,c,-w],[d,e,-w],[d,e,w]],uv,'#4a3524');k.face(b,[[r,s,w],[r,s,-w],[p,q,-w],[p,q,w]],uv,'#5b3f29')}});
    for(let i=0;i<8;i++){const a=i/8*2*PI;k.piece('plain',b=>{const c=cos(a),s=sin(a),w=.022,f=(r,t,z)=>[r*c-t*s,r*s+t*c,z];for(const e of [1,-1])k.face(b,e>0?[f(.05,-w,w),f(.44,-w,w),f(.44,w,w),f(.05,w,w)]:[f(.05,w,-w),f(.44,w,-w),f(.44,-w,-w),f(.05,-w,-w)],[[0,0],[.1,0],[.1,.1],[0,.1]],'#8f673f')})}
    k.box(0,-.08,0,.16,.16,.16,{col:'#4a3524'})}),{joint:J.wheel,pivot:.52,dye:z0*TALL});
  // The driver walks at the ox's shoulder.
  const man=new Model();dress(man);m.join(man,-.72,0,.3);
  return m.geometry();
}

// Seated on the heels at a low table, as at court.
function kneel(){
  const m=new Model(),top=new Model();dress(top,{seated:true});m.join(top,0,-.56,0,false);
  m.add(k=>tube(k,[[0,.35,.43,.1],[.14,.35,.44,.1],[.3,.27,.32,.06],[.46,.18,.15]],12,'#ffffff',{fold:.05}),{dye:1});
  m.add(k=>tube(k,[[0,.358,.44,.1],[.03,.356,.44,.1]],12,CREAM,{shade:()=>.95}));return m.geometry();
}

/* ---- the walk, shared by the color and the outline of a figure ---- */
const WALK=`attribute vec4 limb,wear,gait;attribute vec3 sash;
vec3 turn(vec3 p,float y,float z,float a){float c=cos(a),s=sin(a);p.y-=y;p.z-=z;return vec3(p.x,p.y*c-p.z*s+y,p.y*s+p.z*c+z);}
bool worn(){return limb.z<.5||any(lessThan(abs(wear-limb.z),vec4(.5)));}
void walk(inout vec3 p,inout vec3 n){float j=limb.x,w=sin(gait.x),a=0.,z=0.;
 float robe=wear.x<1.5?1.:0.;
 if(robe>.5&&j>.5&&j<2.5&&p.y>.022){p.x=mix(p.x,p.x>0.?.006:-.006,.6);p.z*=.35;}
 if(j>.5&&j<2.5)a=(j<1.5?w:-w)*gait.y*mix(.62,.34,robe);
 else if(j>2.5&&j<4.5){if(wear.z<13.5||wear.z>14.5){float k=clamp((limb.y-p.y)/.05,0.,1.)*gait.w;p.x*=1.-.6*k;}a=(j<3.5?-w*gait.y*.5:w*gait.y*.5)*(1.-gait.w)-gait.w*gait.w;}
 else if(j>4.5&&j<5.5){float k=clamp(1.-p.y/max(limb.y,.001),0.,1.);float s=p.x>0.?-1.:1.;s*=smoothstep(0.,.008,abs(p.x));p.z+=w*s*gait.y*k*mix(.006,.013,robe);p.x*=1.+k*.05*abs(w)*gait.y;}
 else if(j>5.5&&j<6.5){a=gait.z;z=limb.w;}
 else if(j>6.5)a=.03*cos(gait.x*2.)*gait.y;
#ifdef HERO
 // Bend the trailing knee. During climbs the hand on the opposite side
 // reaches up, and the player leans forward from the hips.
 float stride=gait.y,climbing=step(1.,gait.w);
 if(j>.5&&j<2.5){
   float side=j<1.5?1.:-1.;
   float bend=max(0.,-side*cos(gait.x))*stride*.66;
   if(p.y<.046){p=turn(p,.046,.001,bend);n=turn(n,0.,0.,bend);}
   a=side*w*stride*.51-bend*.52-.33*climbing;
 }else if(j>2.5&&j<4.5){
   float swing=(j<3.5?-w:w)*stride;
   a=mix(swing*.47-.06,swing*.45-2.51,climbing);
 }else if(j>7.5){
   a=0.;
   float ribbon=step(8.5,j);
   float hem=clamp((limb.y-p.y)*mix(12.,21.,ribbon),0.,1.);
   float breeze=sin(3.7*gait.z-hem*3.+p.x*62.);
   p.x+=hem*hem*(.0025+.005*ribbon)*breeze;
   p.z-=hem*hem*(.014*stride+.0023*sin(gait.z*3.-hem*4.)+.012*climbing);
 }else if(j>6.5)a+=.021*sin(gait.z*2.);
 p.y+=smoothstep(.096,.15,p.y)*.0009*sin(gait.z*2.);
#endif
 if(a!=0.){p=turn(p,limb.y,z,a);n=turn(n,0.,0.,a);}
 if(j<.5||j>2.5&&j<5.5||j>6.5)p.y+=.0022*abs(cos(gait.x))*gait.y;
}`;

/* ---- who is who ---- */
// A walker's clothes come from one number, so nobody changes dress between visits.
function outfit(p,i){
  const a=(p.c*977.7+i*.618)%1,b=(a*13.31)%1,c=(a*71.7)%1;
  if(p.role==='magistrate')return {wear:[P.long,P.guan,0,P.beard],hold:1,dye:'#3d4f6b',sash:'#c9a04a'};
  if(p.role==='partyA'||p.role==='partyB')return {wear:[P.short,p.role==='partyA'?P.straw:P.knot,0,P.beard],hold:0,dye:p.role==='partyA'?'#9a8468':'#7d5a48',sash:'#5d4634'};
  if(p.role==='traveler')return {wear:[P.short,P.straw,P.basket,P.beard],hold:0,dye:'#7b6a58',sash:'#a4432f'};
  if(p.role==='boatman')return {wear:[P.short,P.straw,0,P.beard],hold:.45,dye:'#14656e',sash:'#ebab5f'};
  if(p.role==='carver')return {wear:[P.long,P.cap,0,P.beard],hold:.75,dye:'#704255',sash:'#e6b24b'};
  if(p.role==='attendant')return {wear:[P.long,P.buns,0,P.shawl],hold:.7,dye:'#d8c48f',sash:'#8e2b24'};
  if(p.role==='officer')return {wear:[P.armour,p.c>.5?P.knot:P.scarf,0,P.beard],hold:p.c>.6?.9:0,dye:'#3d5a60',sash:'#2f4b56'};
  if(p.kind==='soldier')return {wear:[P.armour,P.helmet,c>.35?P.spear:0,b>.6?P.beard:0],hold:c>.35?.35:0,sash:'#7b2c24',dye:'#8c3a30'};
  if(p.kind==='ruler')return {wear:[P.long,P.guan,0,P.beard],hold:.95,dye:p.dye||'#8d2c22',sash:'#d8a945'};
  if(p.kind==='court')return {wear:[P.long,c>.4?P.guan:P.cap,0,b>.35?P.beard:0],hold:1,dye:['#2c4a5c','#5a2f35','#33513f','#6a4a28'][floor(c*4)],sash:'#c9a04a'};
  if(p.kind==='rider')return {wear:[P.long,c>.66?P.guan:c>.33?P.cap:P.helmet,0,b>.4?P.beard:0],hold:.85};
  const woman=a>.6,load=woman?(b>.74?P.parasol:b>.5?P.bundle:b>.4?P.basket:0):(b>.78?P.pole:b>.62?P.basket:b>.52?P.bundle:0),work=load===P.pole||load===P.basket;
  return {wear:[work&&!woman?P.short:P.long,woman?(c>.8?P.scarf:P.buns):work||c<.24?P.straw:c<.5?P.scarf:c<.72?P.knot:c<.88?P.cap:P.guan,load,woman?(b<.3?P.shawl:0):c>.3?P.beard:0],hold:load===P.parasol||load===P.bundle?1:load===P.pole?.3:!work&&c>.6?.9:0,woman};
}
const SASH=['#a4432f','#2f4b56','#e0cfa4','#5d6f4e','#b98a3c','#5a3a4b','#7fa39a','#3a3532'];
const COATS=['#9a6a42','#5e4130','#c9a177','#2f2622','#b7a88e'];

W.figures={TALL,WALK,opera,hero,outfit,SASH,COATS,P,folk:()=>{const m=new Model();dress(m);return m.geometry()},rider,cart,kneel,
  // A horse or an ox standing still, built straight into a city.
  stand:(k,ox,coat)=>beast({add(fn){k.put(0,0,0,0,()=>fn(k),TALL);return this}},ox,coat)};
})(window.WARFARE);
