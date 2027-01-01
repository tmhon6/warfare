// Timber, tile and stone. A small building kit for cities that are seen from
// the sky and from the gate. Everything is measured in map units: a person
// stands .15 tall. Pieces are merged by surface, so a whole city takes a few
// draw calls, and each carries a second set of normals for its ink outline.
(function(W){
'use strict';
const {min,max,abs,sin,cos,PI,hypot,round,floor}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const shades=new Map(),paint=c=>{if(Array.isArray(c))return c;let v=shades.get(c);if(!v)shades.set(c,v=rgb(c));return v};
// How much of the surface one repeat of a texture covers.
const SPAN={plain:3,tile:.62,brick:1.5,bay:1,thatch:.8,door:1,earth:2.2,plank:.9};

class Kit{
  constructor(){this.parts={};this.shadows=[];this.blocks=[];this.at=[{x:0,y:0,z:0,c:1,s:0,k:1}]}
  // Work in the local frame of a building.
  put(x,y,z,turn,fn,k=1){
    const o=this.at.at(-1),c=cos(turn),s=sin(turn);
    this.at.push({x:o.x+o.k*(x*o.c+z*o.s),y:o.y+o.k*y,z:o.z+o.k*(z*o.c-x*o.s),c:o.c*c-o.s*s,s:o.s*c+o.c*s,k:o.k*k});
    fn(this);this.at.pop();return this;
  }
  to(p){const o=this.at.at(-1);return [o.x+o.k*(p[0]*o.c+p[2]*o.s),o.y+o.k*p[1],o.z+o.k*(p[2]*o.c-p[0]*o.s)]}
  bin(mat){return this.parts[mat]??={pos:[],nor:[],soft:[],uv:[],col:[],shade:[],idx:[]}}
  // A closed piece. Its corners share one outline direction.
  piece(mat,fn){
    const b=this.bin(mat),from=b.pos.length/3;fn(b);
    const n=b.pos.length/3,sum=new Map(),key=i=>round(b.pos[3*i]*400)+','+round(b.pos[3*i+1]*400)+','+round(b.pos[3*i+2]*400);
    for(let i=from;i<n;i++){const k=key(i),s=sum.get(k)||[0,0,0];s[0]+=b.nor[3*i];s[1]+=b.nor[3*i+1];s[2]+=b.nor[3*i+2];sum.set(k,s)}
    for(let i=from;i<n;i++){const s=sum.get(key(i)),l=hypot(...s)||1;b.soft.push(s[0]/l,s[1]/l,s[2]/l)}
    return this;
  }
  face(b,pts,uv,col,shade=[1,1,1,1]){
    const q=pts.map(p=>this.to(p)),n0=b.pos.length/3,c=paint(col);
    let ax=q[1][0]-q[0][0],ay=q[1][1]-q[0][1],az=q[1][2]-q[0][2],e=q[3]||q[2],bx=e[0]-q[0][0],by=e[1]-q[0][1],bz=e[2]-q[0][2];
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    q.forEach((p,i)=>{b.pos.push(...p);b.nor.push(nx,ny,nz);b.uv.push(...uv[i]);b.col.push(...c);b.shade.push(shade[i])});
    b.idx.push(n0,n0+1,n0+2);if(q[3])b.idx.push(n0,n0+2,n0+3);
  }
  // A curved sheet, f(u,v) for u and v between 0 and 1. Counter-clockwise from outside.
  sheet(b,f,nu,nv,us,vs,col,shade=()=>1){
    const n0=b.pos.length/3,c=paint(col),h=.002,o=this.at.at(-1);
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const u=i/nu,v=j/nv,p=f(u,v),a=f(min(1,u+h),v),a0=f(max(0,u-h),v),d=f(u,min(1,v+h)),d0=f(u,max(0,v-h));
      const ax=a[0]-a0[0],ay=a[1]-a0[1],az=a[2]-a0[2],bx=d[0]-d0[0],by=d[1]-d0[1],bz=d[2]-d0[2];
      let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=hypot(x,y,z)||1;x/=l;y/=l;z/=l;
      b.pos.push(...this.to(p));b.nor.push(x*o.c+z*o.s,y,z*o.c-x*o.s);b.uv.push(u*us,v*vs);b.col.push(...c);b.shade.push(shade(u,v));
    }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=n0+j*(nu+1)+i,d=a+nu+1;b.idx.push(a,a+1,d+1,a,d+1,d)}
  }
  // y is the foot of the box. lean draws the top in on every side.
  box(x,y,z,w,h,d,{mat='plain',col='#ffffff',top=col,topMat,lean=0,nx,nz,low=.76,bottom=false}={}){
    const a=w/2,e=d/2,A=a-lean,E=e-lean,s=SPAN[mat],u=nx||w/s,q=nz||d/s,v=mat==='bay'||mat==='door'?1:h/s;
    const P=(i,j,k)=>[x+i*(j?A:a),y+j*h,z+k*(j?E:e)],dark=[low,low,1,1];
    const sides=b=>{
      this.face(b,[P(-1,0,1),P(1,0,1),P(1,1,1),P(-1,1,1)],[[0,0],[u,0],[u,v],[0,v]],col,dark);
      this.face(b,[P(1,0,1),P(1,0,-1),P(1,1,-1),P(1,1,1)],[[0,0],[q,0],[q,v],[0,v]],col,dark);
      this.face(b,[P(1,0,-1),P(-1,0,-1),P(-1,1,-1),P(1,1,-1)],[[0,0],[u,0],[u,v],[0,v]],col,dark);
      this.face(b,[P(-1,0,-1),P(-1,0,1),P(-1,1,1),P(-1,1,-1)],[[0,0],[q,0],[q,v],[0,v]],col,dark);
    };
    const lid=b=>{const q=mat==='plank'?SPAN.plank:3;this.face(b,[P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1)],[[0,0],[w/q,0],[w/q,d/q],[0,d/q]],top)};
    if(topMat===null)return this.piece(mat,sides);
    if(!topMat||topMat===mat&&mat!=='bay'&&mat!=='door'&&mat!=='brick')return this.piece(mat,b=>{sides(b);lid(b);if(bottom)this.face(b,[P(-1,0,-1),P(1,0,-1),P(1,0,1),P(-1,0,1)],[[0,0],[1,0],[1,1],[0,1]],col,[.5,.5,.5,.5])});
    this.piece(mat,sides);return this.piece(topMat,lid);
  }
  cyl(x,y,z,r,R,h,n,{mat='plain',col='#ffffff',cap=true,low=.8}={}){
    return this.piece(mat,b=>{
      this.sheet(b,(u,v)=>{const a=u*2*PI,q=mix(r,R,v);return [x+q*sin(a),y+h*v,z+q*cos(a)]},n,1,2*PI*r/SPAN[mat],h/SPAN[mat],col,(u,v)=>mix(low,1,v));
      if(cap&&R>.001)for(let i=0;i<n;i++){const a=i/n*2*PI,e=(i+1)/n*2*PI;this.face(b,[[x,y+h,z],[x+R*sin(a),y+h,z+R*cos(a)],[x+R*sin(e),y+h,z+R*cos(e)]],[[0,0],[.1,0],[.1,.1]],col)}
    });
  }
  // A bar that follows a line: ridges, copings, kerbs, bridges and fences.
  bar(line,w,h,{mat='plain',col='#ffffff',shut=false}={}){
    const pts=shut?[...line,line[0]]:line,n=pts.length;
    const side=i=>{const a=pts[shut&&i===0?n-2:max(0,i-1)],c=pts[shut&&i===n-1?1:min(n-1,i+1)],dx=c[0]-a[0],dz=c[2]-a[2],l=hypot(dx,dz)||1;return [-dz/l*w/2,dx/l*w/2]};
    return this.piece(mat,b=>{
      let run=0;const s=SPAN[mat];
      for(let i=1;i<n;i++){
        const p=pts[i-1],q=pts[i],[a,c]=side(i-1),[d,e]=side(i),len=hypot(q[0]-p[0],q[2]-p[2]),u=run/s,U=(run+len)/s;run+=len;
        const L=[p[0]-a,p[1],p[2]-c],R=[p[0]+a,p[1],p[2]+c],L2=[q[0]-d,q[1],q[2]-e],R2=[q[0]+d,q[1],q[2]+e],up=v=>[v[0],v[1]+h,v[2]];
        const uv=[[u,0],[U,0],[U,h/s],[u,h/s]],k=[.82,.82,1,1];
        this.face(b,[R,R2,up(R2),up(R)],uv,col,k);this.face(b,[L2,L,up(L),up(L2)],uv,col,k);
        this.face(b,[up(R),up(R2),up(L2),up(L)],[[u,0],[U,0],[U,w/s],[u,w/s]],col);
        if(!shut&&i===1)this.face(b,[L,R,up(R),up(L)],[[0,0],[w/s,0],[w/s,h/s],[0,h/s]],col,k);
        if(!shut&&i===n-1)this.face(b,[R2,L2,up(L2),up(R2)],[[0,0],[w/s,0],[w/s,h/s],[0,h/s]],col,k);
      }
    });
  }
  // Swept roofs. hip: four slopes. gable: two slopes and plastered ends. court: a gable
  // standing on a hipped skirt. (x,y,z) is the middle of the eaves, w and d include them.
  roof(x,y,z,w,d,h,{kind='hip',col='#5f7078',mat='tile',fine=4,lift=.12*h,ridge=col,wall='#e7dcc3',trim='#4a382c',skirt=0}={}){
    const a=w/2,e=d/2,t0=kind==='court'?.46:1,R=kind==='gable'?a:kind==='court'?a-e*.52:max(a-e*.94,a*.14);
    const wide=t=>kind==='gable'?a:kind==='court'?(t<t0?mix(a,R,t/t0):R):mix(a,R,t);
    const top=skirt?1-skirt:1,rise=t=>h*(.4*t+.6*t*t),up=(u,t)=>lift*abs(u)**3*(1-t)**2;
    const s=SPAN[mat],long=max(1,round(fine*min(2,w/d))),nv=max(1,round(fine*.8));
    this.piece(mat,b=>{
      for(const g of [1,-1])this.sheet(b,(u,v)=>{const t=v*top,q=(2*u-1)*g;return [x+q*wide(t),y+rise(t)+up(q,t),z+g*e*(1-t)]},long,nv,w/s,hypot(e,h)*top/s,col,(u,v)=>.86+.14*v);
      if(kind!=='gable')for(const g of [1,-1])this.sheet(b,(u,v)=>{const t=v*min(t0,top),q=(1-2*u)*g;return [x+g*wide(t),y+rise(t)+up(q,t),z+q*e*(1-t)]},max(1,round(fine*.8)),nv,d/s,hypot(e,h)*min(t0,top)/s,col,(u,v)=>.86+.14*v);
    });
    // The thickness of the eaves and the shadow beneath them.
    const edge=max(.018,.05*h);
    this.piece('plain',b=>{
      for(const g of [1,-1]){
        this.sheet(b,(u,v)=>{const q=(2*u-1)*g;return [x+q*a,y+up(q,0)-edge*(1-v),z+g*e]},long,1,1,.05,trim,()=>.95);
        this.sheet(b,(u,v)=>{const q=(1-2*u)*g;return [x+g*a,y+up(q,0)-edge*(1-v)+(kind==='gable'?rise(1-abs(q)):0),z+q*e]},kind==='gable'?2:fine,1,1,.05,trim,()=>.95);
      }
      this.face(b,[[x-a,y-edge,z-e],[x+a,y-edge,z-e],[x+a,y-edge,z+e],[x-a,y-edge,z+e]],[[0,0],[1,0],[1,1],[0,1]],trim,[.5,.5,.5,.5]);
    });
    if(kind!=='hip'&&!skirt)this.piece('plain',b=>{
      const t=kind==='gable'?0:t0,E=e*(1-t)*(kind==='gable'?.86:.97),X=kind==='gable'?a*.9:R*.995,y0=y+rise(t)*(kind==='gable'?1:.97),y1=y+h*.985;
      for(const g of [1,-1])this.face(b,[[x+g*X,y0,z+g*E],[x+g*X,y0,z-g*E],[x+g*X,y1,z]],[[0,0],[.4,0],[.2,.3]],wall,[.8,.8,.9]);
    });
    if(skirt)return this;
    const q=max(.03,min(.13,.085*h+.012));
    if(fine>2){
      const n=6,line=Array.from({length:n+1},(_,i)=>{const u=2*i/n-1;return [x+u*R*1.01,y+h-.01+q*.9*u**4,z]});
      this.bar(line,q,q*1.25,{col:ridge});
      for(const g of [-1,1])this.box(x+g*R*.985,y+h+q*.9,z,q*1.1,q*2.1,q*1.25,{col:ridge,lean:q*.18});
      if(kind!=='gable')for(const g of [-1,1])for(const k of [-1,1])
        this.bar(Array.from({length:5},(_,i)=>{const t=i/4*min(t0,1);return [x+g*wide(t),y+rise(t)+up(1,t),z+k*e*(1-t)]}),q*.75,q*.7,{col:ridge});
    }else if(fine>1)this.bar([[x-R,y+h-.012,z],[x+R,y+h-.012,z]],q,q,{col:ridge});
    return this;
  }
  // A paper lantern, hung by its top.
  lantern(x,y,z,s=.1){
    this.piece('plain',b=>this.sheet(b,(u,v)=>{const a=u*2*PI,q=s*(.56+.44*sin(PI*v));return [x+q*sin(a),y-s*2*(1-v),z+q*cos(a)]},8,4,1,1,'#e0562c',(u,v)=>.86+.3*sin(PI*v)));
    this.box(x,y-.01,z,s*.9,s*.24,s*.9,{col:'#d9a656'});return this.box(x,y-s*2.2,z,s*.9,s*.22,s*.9,{col:'#d9a656'});
  }
  // A balcony rail along the front or back of a storey.
  rail(w,y,z,{col='#a04027',top='#dca458',h=.13}={}){
    this.bar([[-w/2,y+h,z],[w/2,y+h,z]],.03,.026,{col:top});this.bar([[-w/2,y+h*.5,z],[w/2,y+h*.5,z]],.02,.018,{col});
    const n=max(2,round(w/.3));for(let i=0;i<=n;i++)this.box(w*(i/n-.5),y,z,.03,h*1.05,.03,{col});return this;
  }
  // The ground shadow is painted once into the earth around the city.
  cast(x,z,w,d,h,foot=0){
    const p=this.to([x,0,z]),o=this.at.at(-1);
    this.shadows.push({x:p[0],z:p[2],w:w*o.k,d:d*o.k,c:o.c,s:o.s,h:h*o.k,foot});
    this.blocks.push({x:p[0],z:p[2],w:w*o.k,d:d*o.k,c:o.c,s:o.s,h:h*o.k+p[1]});return this;
  }
  house(x,z,w,d,turn,{roof='#66747a',wall='#ffffff',h=.34,kind='gable',bays,mat='tile',fine=2}={}){
    return this.put(x,0,z,turn,()=>{
      this.box(0,0,0,w,h,d,{mat:'bay',topMat:null,col:wall,nx:bays||max(1,round(w/.42)),nz:max(1,round(d/.5)),low:.72});
      this.roof(0,h,0,w+.2,d+.24,.2+d*.24,{kind,col:roof,mat,fine,lift:.02,wall:'#d8ccb2'});
      this.cast(0,0,w+.1,d+.14,h+.2);
    });
  }
  // A timber hall on a stone terrace, facing +z.
  hall(x,z,w,d,turn,{roof='#566a73',ridge='#3d4b52',stone='#c9c4b4',wall='#ffffff',h=.7,base=.24,levels=1,kind='court',steps=1,post='#8d4332',over=.42,rise=.9,terraces=1,fine=5,bays,upper=.66}={}){
    return this.put(x,0,z,turn,()=>{
      let y=0;
      for(let i=0;i<terraces;i++){
        const g=(terraces-1-i)*.55+.3,hh=base;
        this.box(0,y,0,w+2*g,hh,d+2*g,{mat:'brick',topMat:'plain',col:stone,top:stone,lean:.02});
        if(terraces>1)this.bar([[-w/2-g,y+hh,d/2+g],[w/2+g,y+hh,d/2+g],[w/2+g,y+hh,-d/2-g],[-w/2-g,y+hh,-d/2-g]].map(p=>[p[0]*.985,p[1],p[2]*.985]),.05,.09,{col:'#eee7d6',shut:true});
        y+=hh;
      }
      const run=.3*terraces+.35,sw=min(1.5,w*.34);
      for(let s=-(steps-1)/2;s<=(steps-1)/2;s++)for(let i=0;i<5*terraces;i++)this.box(s*w*.34,0,d/2+(terraces-1)*.55+.3+run*(1-(i+.5)/(5*terraces)),sw,y*(i+1)/(5*terraces),run/(5*terraces)+.012,{col:stone,low:.9});
      const n=bays||max(3,round(w/.62)),grow=over;
      let W0=w,D0=d,H=h;
      for(let l=0;l<levels;l++){
        this.box(0,y,0,W0*.94,H,D0*.8,{mat:'bay',topMat:null,col:wall,nx:n-(l?1:0),nz:max(2,round(D0*.8/.62)),low:.7});
        if(fine>3)for(let i=0;i<=n;i++)for(const g of (l?[1]:[1,-1]))this.cyl(-W0*.47+W0*.94*i/n,y,g*D0*.48,.045,.04,H,6,{col:post,cap:false});
        const last=l===levels-1;
        if(last)this.roof(0,y+H,0,W0+2*grow,D0+2*grow,rise,{kind,col:roof,ridge,fine,trim:'#5b3326'});
        else this.roof(0,y+H,0,W0+2*grow,D0+2*grow,rise*.8,{kind:'hip',col:roof,ridge,fine,skirt:.5,trim:'#5b3326'});
        y+=H+(last?0:rise*.8*.36);W0*=.74;D0*=.7;H=h*upper;
      }
      this.cast(0,0,w+.9,d+.9,y+rise*.5,base*terraces);
    });
  }
  // A block of wall with real passages through it, facing +z.
  arch(w,h,d,{mat='brick',col='#b9bab0',ways=[[0,.72,.78]],lean=.09,top='#cfc9b8'}={}){
    const s=SPAN[mat],n=10,a=w/2,A=a-lean,E=d/2-lean,edge=(x,y)=>abs(x)>a-.001?Math.sign(x)*(a-lean*y/h):x;
    const line=(X,aw,ah)=>{const r=aw/2,y0=ah-r;return [[X-r,0],...Array.from({length:n+1},(_,i)=>{const q=PI*i/n;return [X-r*cos(q),y0+r*sin(q)]}),[X+r,0]]};
    this.piece(mat,b=>{
      for(const g of [1,-1])this.put(0,0,0,g>0?0:PI,()=>{
        const P=(x,y)=>[edge(x,y),y,d/2-lean*y/h],uv=(x,y)=>[(x+a)/s,y/s],quad=(x0,y0,x1,y1)=>this.face(b,[P(x0,y0),P(x1,y1),P(x1,h),P(x0,h)],[uv(x0,y0),uv(x1,y1),uv(x1,h),uv(x0,h)],col,[mix(.74,1,y0/h),mix(.74,1,y1/h),1,1]);
        let from=-a;for(const [x,aw,ah] of ways.map(q=>[q[0]*g,q[1],q[2]]).sort((p,q)=>p[0]-q[0])){quad(from,0,x-aw/2,0);const p=line(x,aw,ah);for(let i=1;i<p.length-2;i++)quad(p[i][0],p[i][1],p[i+1][0],p[i+1][1]);from=x+aw/2}quad(from,0,a,0);
      });
      for(const g of [1,-1])this.face(b,[[g*a,0,g*d/2],[g*a,0,-g*d/2],[g*A,h,-g*E],[g*A,h,g*E]],[[0,0],[d/s,0],[d/s,h/s],[0,h/s]],col,[.74,.74,1,1]);
      // The vault: dim inside, brighter toward either mouth.
      for(const [x,aw,ah] of ways){const p=line(x,aw,ah);let run=0;for(let i=0;i<p.length-1;i++){const q=p[i],r=p[i+1],l=hypot(r[0]-q[0],r[1]-q[1]),z=y=>d/2-lean*y/h;
        for(const g of [1,-1]){const f=[[q[0],q[1],g*z(q[1])],[q[0],q[1],0],[r[0],r[1],0],[r[0],r[1],g*z(r[1])]],k=[.78,.44,.44,.78],t=[[run/s,0],[run/s,d/2/s],[(run+l)/s,d/2/s],[(run+l)/s,0]];if(g<0){f.reverse();k.reverse();t.reverse()}this.face(b,f,t,col,k)}run+=l}}
    });
    this.piece('plain',b=>this.face(b,[[-A,h,E],[A,h,E],[A,h,-E],[-A,h,-E]],[[0,0],[w/3,0],[w/3,d/3],[0,d/3]],top));
    for(const [x,aw,ah] of ways)for(const g of [1,-1])this.put(0,0,0,g>0?0:PI,()=>{
      // A rim of cut stone, and the leaves of the gate standing open.
      const X=g*x,y0=ah-aw/2,pts=line(X,aw,ah),zz=y=>d/2-lean*y/h+.02;
      this.piece('brick',b=>{for(let i=0;i<pts.length-1;i++){const k=1.17,o=p=>[X+(p[0]-X)*k,p[1]>y0?y0+(p[1]-y0)*k:p[1]],A=pts[i],B=pts[i+1],C=o(B),D=o(A);
        this.face(b,[[A[0],A[1],zz(A[1])],[B[0],B[1],zz(B[1])],[C[0],C[1],zz(C[1])],[D[0],D[1],zz(D[1])]].reverse(),[[0,0],[.2,0],[.2,.2],[0,.2]],'#ddd7c6')}});
      if(g>0)for(const k of [-1,1])this.put(X+k*aw*.5,0,d/2-.2,k*1.42,()=>this.box(-k*aw*.22,0,0,aw*.44,ah*.72,.03,{mat:'door',col:'#a5563c',nx:1,nz:1}));
    });
    return this;
  }
  merlons(x0,z0,x1,z1,y,{col='#b9bab0',size=.15,gap=.13,h=.16,t=.09}={}){
    const l=hypot(x1-x0,z1-z0),n=max(1,floor(l/(size+gap))),turn=-Math.atan2(z1-z0,x1-x0);
    for(let i=0;i<n;i++){const u=(i+.5)/n;this.put(mix(x0,x1,u),y,mix(z0,z1,u),turn,()=>this.box(0,0,0,size,h,t,{col}))}
    return this;
  }
  // City wall between two corners. The outside is on the left of the walk.
  rampart(x0,z0,x1,z1,{h=1,t=.9,mat='brick',col='#b9bab0',top='#d2ccba',lean=.12,teeth=true}={}){
    const l=hypot(x1-x0,z1-z0),turn=-Math.atan2(z1-z0,x1-x0);
    this.put((x0+x1)/2,0,(z0+z1)/2,turn,()=>{
      this.box(0,0,0,l,h,t,{mat,topMat:'plain',col,top,lean,low:.72});
      if(teeth)this.merlons(-l/2,-t/2+lean+.05,l/2,-t/2+lean+.05,h,{col});
      this.bar([[-l/2,h,t/2-lean-.05],[l/2,h,t/2-lean-.05]],.06,.07,{col});
      this.cast(0,0,l,t,h);
    });
    return this;
  }
  geometry(mat){
    const T=window.THREE,b=this.parts[mat],g=new T.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));
    f('position',b.pos,3);f('normal',b.nor,3);f('soft',b.soft,3);f('uv',b.uv,2);f('color',b.col,3);f('shade',b.shade,1);
    g.setIndex(b.pos.length/3>65535?new T.Uint32BufferAttribute(b.idx,1):new T.Uint16BufferAttribute(b.idx,1));return g;
  }
  get triangles(){return Object.values(this.parts).reduce((n,b)=>n+b.idx.length/3,0)}
}

/* ---- hand-painted surfaces ---- */
function canvas(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rand(seed){let n=seed>>>0;return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
function paper(n=256){
  const c=canvas(n),g=c.getContext('2d'),r=rand(77),im=g.createImageData(n,n),a=new Float32Array(n*n);
  for(const [cells,amp] of [[4,.34],[9,.26],[22,.18],[64,.22]]){
    const v=Array.from({length:cells*cells},()=>r()-.5);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x/n*cells,w=y/n*cells,i=floor(u),j=floor(w),f=u-i,q=w-j,s=f*f*(3-2*f),t=q*q*(3-2*q),at=(i,j)=>v[(j%cells)*cells+i%cells];
      a[y*n+x]+=amp*mix(mix(at(i,j),at(i+1,j),s),mix(at(i,j+1),at(i+1,j+1),s),t);
    }
  }
  for(let i=0;i<n*n;i++){const v=255*clamp(.5+a[i]*1.25);im.data.set([v,v,v,255],4*i)}
  g.putImageData(im,0,0);return c;
}
function surface(kind,look){
  const n=256,c=canvas(n),g=c.getContext('2d'),r=rand(kind.length*977+kind.charCodeAt(0)),fill=(col,x=0,y=0,w=n,h=n)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const ink=(a,w=1)=>{g.strokeStyle='rgba(38,29,24,'+a+')';g.lineWidth=w},line=(x,y,u,v)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()};
  const wash=(k,a)=>{for(let i=0;i<k;i++){const x=r()*n,y=r()*n,q=10+r()*46,h=g.createRadialGradient(x,y,0,x,y,q),v=r()>.5?'255,250,235':'60,48,44';h.addColorStop(0,'rgba('+v+','+a*r()+')');h.addColorStop(1,'rgba('+v+',0)');for(const dx of [-n,0,n])for(const dy of [-n,0,n])if(x+dx+q>0&&x+dx-q<n&&y+dy+q>0&&y+dy-q<n){g.save();g.translate(dx,dy);g.fillStyle=h;g.fillRect(x-q,y-q,2*q,2*q);g.restore()}}};
  if(kind==='plain'){fill('#f7f3ea');wash(60,.2)}
  if(kind==='tile'){
    // Runs of half-round tiles from ridge to eaves.
    fill('#e9e6df');
    for(let i=0;i<8;i++){
      const x=i*32,h=g.createLinearGradient(x,0,x+32,0);h.addColorStop(0,'#77716c');h.addColorStop(.16,'#b5b0a8');h.addColorStop(.42,'#fbf8f0');h.addColorStop(.7,'#d3cec5');h.addColorStop(1,'#77716c');fill(h,x,0,32,n);
      for(let j=0;j<11;j++){ink(.16+.2*r(),1.2);const y=(j+.5*(i%2))*n/11;g.beginPath();g.moveTo(x+4,y);g.quadraticCurveTo(x+16,y+7,x+28,y);g.stroke()}
      ink(.62,2.2);line(x+.5,0,x+.5,n);
    }
    wash(26,.2);
  }
  if(kind==='brick'||kind==='earth'){
    fill('#f1ede3');wash(50,.2);
    if(kind==='brick'){
      const rows=9,h=n/rows;
      for(let j=0;j<rows;j++){
        let x=j%2?-26:0;ink(.34,1.5);line(0,j*h,n,j*h+(r()-.5));
        while(x<n){const w=j%2?51.2:51.2;const v=r();if(v>.62)fill('rgba(70,64,66,'+(.05+.13*r())+')',x,j*h,w,h);else if(v<.2)fill('rgba(255,250,236,.45)',x,j*h,w,h);if(r()>.2){ink(.3,1.3);line(x,j*h,x,(j+1)*h)}x+=w}
      }
    }else{
      // Rammed earth keeps the lines of its boards and the holes of its beams.
      for(let j=0;j<13;j++){ink(.1+.16*r(),1+r()*1.6);const y=j*n/13;g.beginPath();g.moveTo(0,y);for(let x=32;x<=n;x+=32)g.lineTo(x,y+(x===n?0:(r()-.5)*2.4));g.stroke()}
      for(let j=0;j<3;j++)for(let i=0;i<4;i++){fill('rgba(50,34,26,.42)',i*64+(j%2?36:6),j*85+30,5,5)}
      for(let i=0;i<40;i++){ink(.05+.1*r(),1);const x=r()*n,y=r()*n;line(x,y,x+(r()-.5)*8,min(n,y+10+r()*40))}
    }
  }
  if(kind==='thatch'){fill('#efe6cf');wash(20,.24);for(let i=0;i<900;i++){ink(.06+.2*r(),.8+r());const x=r()*n,y=r()*n,l=12+22*r();for(const dy of [0,-n])line(x,y+dy,x+(r()-.5)*5,y+dy+l)}for(let j=0;j<3;j++){ink(.28,3);line(0,j*85+12,n,j*85+12)}}
  if(kind==='bay'){
    const {post='#6d4a35',wall='#e8ddc4',beam='#5a4030',frame='#4d3728',glow='#d9b877'}=look||{};
    fill(wall);wash(26,.16);
    fill(beam,0,0,n,30);fill('rgba(255,236,190,.28)',0,6,n,4);fill('rgba(20,12,10,.45)',0,30,n,10);
    for(let i=0;i<5;i++){fill(beam,i*51.2+10,38,30,11);fill(post,i*51.2+18,49,14,8)}
    fill(beam,0,196,n,60);fill('rgba(255,240,205,.14)',0,202,n,5);ink(.5,2);for(let i=1;i<6;i++)line(i*42.6,200,i*42.6,n);
    fill(frame,48,72,160,118);fill(glow,55,79,146,104);g.strokeStyle=frame;g.lineWidth=3.6;
    for(let i=1;i<9;i++)line(55+i*16.2,79,55+i*16.2,183);for(let i=1;i<6;i++)line(55,79+i*17.4,201,79+i*17.4);
    fill(frame,124,72,8,118);
    for(const x of [-15,n-15]){fill(post,x,26,30,n);fill('rgba(255,235,205,.22)',x+6,26,6,n);fill('rgba(20,10,8,.3)',x+22,26,8,n)}
  }
  if(kind==='plank'){fill('#f0e6d2');wash(30,.24);for(let i=0;i<8;i++){const x=i*32;fill('rgba(70,46,28,'+(.04+.16*r())+')',x,0,32,n);ink(.55,2);line(x,0,x,n);for(let j=0;j<4;j++){ink(.08+.12*r(),1);const a=x+4+r()*24;line(a,0,a+(r()-.5)*3,n)}for(const y of [22,n-22]){g.fillStyle='rgba(40,28,20,.6)';g.beginPath();g.arc(x+16,y,2.2,0,7);g.fill()}}}
  if(kind==='door'){fill('#e6d9c6');wash(12,.2);ink(.5,2.4);for(let i=0;i<6;i++)line(i*42.6,0,i*42.6,n);for(let j=0;j<5;j++)for(let i=0;i<6;i++){g.beginPath();g.arc(21+i*42.6,30+j*49,6,0,7);g.fillStyle='#e8c069';g.fill();ink(.6,1.6);g.stroke()}}
  return c;
}
// Foliage is dabbed on in clusters, so a tree stays a brush drawing up close.
function dabs(seed=3,leaf='round'){
  const n=128,c=canvas(n),g=c.getContext('2d'),r=rand(seed*71+5);g.translate(n/2,n/2);
  const many=leaf==='needle'?86:leaf==='hang'?60:120;
  for(let pass=0;pass<2;pass++)for(let i=0;i<many;i++){
    const a=r()*2*PI,q=Math.sqrt(r())*(pass?46:50),x=q*cos(a),y=q*sin(a)*(leaf==='hang'?1:.86),l=255-round((pass?.02+.34*r():.4+.16*r())*190*(y>6?1.2:.75));
    g.save();g.translate(x,y);g.rotate(leaf==='hang'?(r()-.5)*.5:leaf==='needle'?a+(r()-.5):r()*3);g.fillStyle='rgb('+l+','+l+','+l+')';g.beginPath();
    if(leaf==='needle')g.ellipse(0,0,11,1.9,0,0,7);else if(leaf==='hang')g.ellipse(0,6,2.3,13,0,0,7);else g.ellipse(0,0,6.4,3.9,0,0,7);g.fill();g.restore();
  }
  return c;
}
W.Kit=Kit;W.kitArt={canvas,rand,paper,surface,dabs,paint,SPAN};
})(window.WARFARE);
