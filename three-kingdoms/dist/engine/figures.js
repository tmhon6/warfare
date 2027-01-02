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
const P={long:1,short:2,armour:3,cap:5,straw:6,knot:7,scarf:8,buns:9,helmet:10,pole:12,basket:13,parasol:14,bundle:15,spear:16,beard:18,shawl:19,guan:20,hoe:21};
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
  m.add(k=>{k.bar([[-.12,1.16,.1],[.1,1.03,.62],[.26,.95,1.2]],.03,.03,{col:WOOD});k.box(.27,.83,1.2,.15,.17,.02,{col:'#7f8b8c',lean:.004})},{part:P.hoe});
  m.add(k=>{k.cyl(.3,.02,.26,.016,.015,2.16,5,{col:'#6b4a30',cap:false});k.cyl(.3,2.18,.26,.032,.002,.24,4,{col:'#e3e8e8'});k.cyl(.3,2.1,.26,.05,.02,.1,6,{col:'#b43a2c'})},{part:P.spear});
  return m;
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

// A curved plough behind an ox, and the man who leans on it.
function plough(){
  const m=new Model();beast(m,true);
  m.add(k=>{k.bar([[0,1.2,.52],[0,1.02,-.5],[0,.66,-1.5],[0,.3,-1.95]],.07,.07,{col:WOOD});k.bar([[-.3,1.26,.56],[0,1.33,.56],[.3,1.26,.56]],.09,.07,{col:'#5e412a'});k.bar([[0,.1,-1.62],[0,.34,-1.95],[0,.78,-2.26],[0,1.0,-2.5]],.07,.06,{col:WOOD});k.box(0,-.02,-1.6,.17,.16,.3,{col:'#6d787a',lean:.03});k.bar([[-.2,1.0,-2.5],[.2,1.0,-2.5]],.05,.05,{col:'#5e412a'})});
  const man=new Model();dress(man);m.join(man,0,0,-2.86);return m.geometry();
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
 float robe=wear.x<1.5?1.:0.,work=step(1.5,gait.w),bent=step(2.5,gait.w),hold=mix(gait.w,mix(.75,.1,bent),work);
 if(robe>.5&&j>.5&&j<2.5&&p.y>.022){p.x=mix(p.x,p.x>0.?.006:-.006,.6);p.z*=.35;}
 if(j>.5&&j<2.5)a=(j<1.5?w:-w)*gait.y*mix(.62,.34,robe);
 else if(j>2.5&&j<4.5){if(wear.z<13.5||wear.z>14.5){float k=clamp((limb.y-p.y)/.05,0.,1.)*hold;p.x*=1.-.6*k;}a=(j<3.5?-w*gait.y*.5:w*gait.y*.5)*(1.-hold)-hold*hold;}
 else if(j>4.5&&j<5.5){float k=clamp(1.-p.y/max(limb.y,.001),0.,1.);float s=p.x>0.?-1.:1.;s*=smoothstep(0.,.008,abs(p.x));p.z+=w*s*gait.y*k*mix(.006,.013,robe);p.x*=1.+k*.05*abs(w)*gait.y;}
 else if(j>5.5&&j<6.5){a=gait.z;z=limb.w;}
 else if(j>6.5)a=.03*cos(gait.x*2.)*gait.y;
 if(a!=0.){p=turn(p,limb.y,z,a);n=turn(n,0.,0.,a);}
 // Field work: the whole upper body swings from the hip, with the hoe or down to the seedlings.
 if(work>.5&&(j<.5&&(p.y>.092||limb.z>20.5)||j>2.5&&j<4.5||j>6.5)){float lean=bent>.5?-1.12-.1*w:-.34-.42*w;if(j<.5)lean*=smoothstep(.092,.104,p.y+(limb.z>20.5?.05:0.));p=turn(p,.098,0.,-lean);n=turn(n,0.,0.,-lean);}
 if(j<.5||j>2.5&&j<5.5||j>6.5)p.y+=.0022*abs(cos(gait.x))*gait.y;
}`;

/* ---- who is who ---- */
// A walker's clothes come from one number, so nobody changes dress between visits.
function outfit(p,i){
  const a=(p.c*977.7+i*.618)%1,b=(a*13.31)%1,c=(a*71.7)%1;
  if(p.role==='magistrate')return {wear:[P.long,P.guan,0,P.beard],hold:1,dye:'#3d4f6b',sash:'#c9a04a'};
  if(p.role==='partyA'||p.role==='partyB')return {wear:[P.short,p.role==='partyA'?P.straw:P.knot,0,P.beard],hold:0,dye:p.role==='partyA'?'#9a8468':'#7d5a48',sash:'#5d4634'};
  if(p.role==='traveler')return {wear:[P.short,P.straw,P.basket,P.beard],hold:0,dye:'#7b6a58',sash:'#a4432f'};
  if(p.role==='attendant')return {wear:[P.long,P.buns,0,P.shawl],hold:.7,dye:'#d8c48f',sash:'#8e2b24'};
  if(p.role==='officer')return {wear:[P.armour,p.c>.5?P.knot:P.scarf,0,P.beard],hold:p.c>.6?.9:0,dye:'#3d5a60',sash:'#2f4b56'};
  if(p.kind==='plough')return {wear:[P.short,P.straw,0,c>.4?P.beard:0],hold:.55,dye:'#8a7a5c',sash:'#6b4a36'};
  if(p.role==='farmer'){const w=!!p.farmwife||a>.62;return {wear:[w&&!p.work?P.long:P.short,p.farmwife?P.scarf:P.straw,p.farmwife?P.basket:p.work===1?P.hoe:0,!w&&b>.45?P.beard:0],hold:p.work?p.work+1:0,woman:w,dye:['#a08a62','#7f8f86','#b59a72','#6f7f8a','#94765a'][floor(c*5)],sash:['#a4432f','#5d6f4e','#e0cfa4','#2f4b56'][floor(b*4)]}}
  if(p.kind==='soldier')return {wear:[P.armour,P.helmet,c>.35?P.spear:0,b>.6?P.beard:0],hold:c>.35?.35:0,sash:'#7b2c24',dye:'#8c3a30'};
  if(p.kind==='ruler')return {wear:[P.long,P.guan,0,P.beard],hold:.95,dye:p.dye||'#8d2c22',sash:'#d8a945'};
  if(p.kind==='court')return {wear:[P.long,c>.4?P.guan:P.cap,0,b>.35?P.beard:0],hold:1,dye:['#2c4a5c','#5a2f35','#33513f','#6a4a28'][floor(c*4)],sash:'#c9a04a'};
  if(p.kind==='rider')return {wear:[P.long,c>.66?P.guan:c>.33?P.cap:P.helmet,0,b>.4?P.beard:0],hold:.85};
  const woman=a>.6,load=woman?(b>.74?P.parasol:b>.5?P.bundle:b>.4?P.basket:0):(b>.78?P.pole:b>.62?P.basket:b>.52?P.bundle:0),work=load===P.pole||load===P.basket;
  return {wear:[work&&!woman?P.short:P.long,woman?(c>.8?P.scarf:P.buns):work||c<.24?P.straw:c<.5?P.scarf:c<.72?P.knot:c<.88?P.cap:P.guan,load,woman?(b<.3?P.shawl:0):c>.3?P.beard:0],hold:load===P.parasol||load===P.bundle?1:load===P.pole?.3:!work&&c>.6?.9:0,woman};
}
const SASH=['#a4432f','#2f4b56','#e0cfa4','#5d6f4e','#b98a3c','#5a3a4b','#7fa39a','#3a3532'];
const COATS=['#9a6a42','#5e4130','#c9a177','#2f2622','#b7a88e'];

W.figures={TALL,WALK,outfit,SASH,COATS,P,plough,folk:()=>{const m=new Model();dress(m);return m.geometry()},rider,cart,kneel,
  // A horse or an ox standing still, built straight into a city.
  stand:(k,ox,coat)=>beast({add(fn){k.put(0,0,0,0,()=>fn(k),TALL);return this}},ox,coat)};
})(window.WARFARE);
