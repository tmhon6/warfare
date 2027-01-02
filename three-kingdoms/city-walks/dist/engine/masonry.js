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
const SPAN={plain:3,tile:.5,brick:1.5,bay:1,thatch:.8,door:1,earth:2.2,plank:.64,eave:.6,soffit:.4,floor:.9,chart:1,dragon:1,coffer:.6,leaf:1,screen:1,rug:.6,shop:1};

class Kit{
  // '~' marks detail that is only drawn close by, '^' the inside of a hall.
  constructor(){this.parts={};this.shadows=[];this.blocks=[];this.hard=[];this.at=[{x:0,y:0,z:0,c:1,s:0,k:1}];this.kind='';this.soft=false}
  close(fn){return this.as('~',fn)}
  indoors(fn){return this.as('^',fn)}
  as(kind,fn){const old=this.kind;this.kind=kind;fn(this);this.kind=old;return this}
  // Without weight: nothing in here stops a walker.
  light(fn){const old=this.soft;this.soft=true;fn(this);this.soft=old;return this}
  // What a walker bumps into, or steps up on.
  hull(x,y,z,w,h,d){if(this.soft)return this;const o=this.at.at(-1),p=this.to([x,y,z]);if(p[1]>1.3)return this;this.hard.push([p[0],p[2],w*o.k/2,d*o.k/2,o.c,o.s,p[1],p[1]+h*o.k]);return this}
  // Work in the local frame of a building.
  put(x,y,z,turn,fn,k=1){
    const o=this.at.at(-1),c=cos(turn),s=sin(turn);
    this.at.push({x:o.x+o.k*(x*o.c+z*o.s),y:o.y+o.k*y,z:o.z+o.k*(z*o.c-x*o.s),c:o.c*c-o.s*s,s:o.s*c+o.c*s,k:o.k*k});
    fn(this);this.at.pop();return this;
  }
  to(p){const o=this.at.at(-1);return [o.x+o.k*(p[0]*o.c+p[2]*o.s),o.y+o.k*p[1],o.z+o.k*(p[2]*o.c-p[0]*o.s)]}
  // Close detail is kept in squares of the city, so only what is near is drawn.
  bin(mat){let kind=this.kind;if(kind==='~'&&mat==='plain'){const o=this.at.at(-1);kind+=floor((o.x+45)/9)+','+floor((o.z+45)/9)}return this.parts[mat+kind]??={pos:[],nor:[],soft:[],uv:[],col:[],shade:[],idx:[]}}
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
      const u=i/nu,v=j/nv,p=f(u,v);let x,y,z,l;
      // Where a sheet closes to a point, take the slope from just beside it.
      for(const w of [v,v<.5?v+.04:v-.04]){
        const a=f(min(1,u+h),w),a0=f(max(0,u-h),w),d=f(u,min(1,w+h)),d0=f(u,max(0,w-h)),ax=a[0]-a0[0],ay=a[1]-a0[1],az=a[2]-a0[2],bx=d[0]-d0[0],by=d[1]-d0[1],bz=d[2]-d0[2];
        x=ay*bz-az*by;y=az*bx-ax*bz;z=ax*by-ay*bx;l=hypot(x,y,z);if(l>1e-10)break;
      }
      if(l>1e-10){x/=l;y/=l;z/=l}else{x=z=0;y=1}
      b.pos.push(...this.to(p));b.nor.push(x*o.c+z*o.s,y,z*o.c-x*o.s);b.uv.push(u*us,v*vs);b.col.push(...c);b.shade.push(shade(u,v));
    }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=n0+j*(nu+1)+i,d=a+nu+1;b.idx.push(a,a+1,d+1,a,d+1,d)}
  }
  // y is the foot of the box. lean draws the top in on every side.
  box(x,y,z,w,h,d,{mat='plain',col='#ffffff',top=col,topMat,lean=0,nx,nz,low=.76,bottom=false}={}){
    if(max(w,d)>.05)this.hull(x,y,z,w,h,d);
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
    if(r>.02)this.hull(x,y,z,r*1.8,h,r*1.8);
    return this.piece(mat,b=>{
      this.sheet(b,(u,v)=>{const a=u*2*PI,q=mix(r,R,v);return [x+q*sin(a),y+h*v,z+q*cos(a)]},n,1,2*PI*r/SPAN[mat],h/SPAN[mat],col,(u,v)=>mix(low,1,v));
      if(cap&&R>.001)for(let i=0;i<n;i++){const a=i/n*2*PI,e=(i+1)/n*2*PI;this.face(b,[[x,y+h,z],[x+R*sin(a),y+h,z+R*cos(a)],[x+R*sin(e),y+h,z+R*cos(e)]],[[0,0],[.1,0],[.1,.1]],col)}
    });
  }
  // A bar that follows a line: ridges, copings, kerbs, bridges and fences.
  bar(line,w,h,{mat='plain',col='#ffffff',shut=false}={}){
    const pts=shut?[...line,line[0]]:line,n=pts.length;
    for(let i=1;i<n;i++){const p=pts[i-1],q=pts[i],l=hypot(q[0]-p[0],q[2]-p[2]);if(l>.04)this.put((p[0]+q[0])/2,min(p[1],q[1]),(p[2]+q[2])/2,-Math.atan2(q[2]-p[2],q[0]-p[0]),()=>this.hull(0,0,0,l,h+abs(q[1]-p[1]),w))}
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
  roof(...a){return this.light(()=>this.cover(...a))}
  cover(x,y,z,w,d,h,{kind='hip',col='#5f7078',mat='tile',fine=4,lift=.12*h,ridge=col,wall='#e7dcc3',trim='#4a382c',skirt=0}={}){
    const a=w/2,e=d/2,t0=kind==='court'?.46:1,R=kind==='gable'?a:kind==='court'?a-e*.52:max(a-e*.94,a*.14);
    const wide=t=>kind==='gable'?a:kind==='court'?(t<t0?mix(a,R,t/t0):R):mix(a,R,t);
    const top=skirt?1-skirt:1,rise=t=>h*(.4*t+.6*t*t),up=(u,t)=>lift*abs(u)**3*(1-t)**2;
    const s=SPAN[mat],long=max(1,round(fine*min(2,w/d))),nv=max(1,round(fine*.8));
    this.piece(mat,b=>{
      for(const g of [1,-1])this.sheet(b,(u,v)=>{const t=v*top,q=(2*u-1)*g;return [x+q*wide(t),y+rise(t)+up(q,t),z+g*e*(1-t)]},long,nv,w/s,hypot(e,h)*top/s,col,(u,v)=>.86+.14*v);
      if(kind!=='gable')for(const g of [1,-1])this.sheet(b,(u,v)=>{const t=v*min(t0,top),q=(1-2*u)*g;return [x+g*wide(t),y+rise(t)+up(q,t),z+q*e*(1-t)]},max(1,round(fine*.8)),nv,d/s,hypot(e,h)*min(t0,top)/s,col,(u,v)=>.86+.14*v);
    });
    // Round tile ends over a row of rafters, and the rafters seen from below.
    const fancy=mat==='tile'||mat==='plain'&&fine>1,edge=fancy?max(.034,min(.085,.075*h)):max(.018,.05*h);
    this.piece(fancy?'eave':'plain',b=>{
      const k=fancy?'#ffffff':trim,S=fancy?SPAN.eave:1;
      for(const g of [1,-1]){
        this.sheet(b,(u,v)=>{const q=(2*u-1)*g;return [x+q*a,y+up(q,0)-edge*(1-v),z+g*e]},long,1,fancy?max(1,round(w/S)):1,fancy?1:.05,k,()=>1);
        if(kind==='gable')this.sheet(b,(u,v)=>{const q=(1-2*u)*g;return [x+g*a,y+up(q,0)-edge*(1-v)+rise(1-abs(q)),z+q*e]},2,1,fancy?max(1,round(hypot(d,h)/S)):1,fancy?1:.05,k,()=>1);
        else this.sheet(b,(u,v)=>{const q=(1-2*u)*g;return [x+g*a,y+up(q,0)-edge*(1-v),z+q*e]},fine,1,fancy?max(1,round(d/S)):1,fancy?1:.05,k,()=>1);
      }
    });
    if(fancy&&fine>2)this.piece('soffit',b=>{const i=min(a,e)*.8,Y=y-edge*.9,s=SPAN.soffit,A=a-i,E=e-i,up2=.03*h;
      for(const [p,q,r,o,l,m] of [[[-a,e],[a,e],[A,E],[-A,E],a,A],[[a,-e],[-a,-e],[-A,-E],[A,-E],a,A],[[a,e],[a,-e],[A,-E],[A,E],e,E],[[-a,-e],[-a,e],[-A,E],[-A,-E],e,E]])
        this.face(b,[[x+q[0],Y,z+q[1]],[x+p[0],Y,z+p[1]],[x+o[0],Y+up2,z+o[1]],[x+r[0],Y+up2,z+r[1]]],[[l/s,0],[-l/s,0],[-m/s,i/s],[m/s,i/s]],'#ffffff',[.95,.95,.4,.4]);
      if(A>.02&&E>.005)this.face(b,[[x-A,Y+up2,z-E],[x+A,Y+up2,z-E],[x+A,Y+up2,z+E],[x-A,Y+up2,z+E]],[[0,0],[1,0],[1,1],[0,1]],'#ffffff',[.36,.36,.36,.36])});
    else this.piece('plain',b=>this.face(b,[[x-a,y-edge,z-e],[x+a,y-edge,z-e],[x+a,y-edge,z+e],[x-a,y-edge,z+e]],[[0,0],[1,0],[1,1],[0,1]],trim,[.5,.5,.5,.5]));
    if(kind!=='hip'&&!skirt)this.piece('plain',b=>{
      const t=kind==='gable'?0:t0,E=e*(1-t)*(kind==='gable'?.86:.97),X=kind==='gable'?a*.9:R*.995,y0=y+rise(t)*(kind==='gable'?1:.97),y1=y+h*.985;
      for(const g of [1,-1])this.face(b,[[x+g*X,y0,z+g*E],[x+g*X,y0,z-g*E],[x+g*X,y1,z]],[[0,0],[.4,0],[.2,.3]],wall,[.8,.8,.9]);
    });
    if(skirt)return this;
    const q=max(.03,min(.13,.085*h+.012));
    if(fine>2){
      const n=6,line=Array.from({length:n+1},(_,i)=>{const u=2*i/n-1;return [x+u*R*1.01,y+h-.01+q*.9*u**4,z]});
      this.bar(line,q,q*1.25,{col:ridge});
      this.light(()=>{for(const g of [-1,1]){
        const Y=y+h+q*.6;this.piece('plain',b=>{const c=[[R*1.0,0,1.5],[R*1.04,q*1.1,1.35],[R*1.02,q*2.2,1.05],[R*.95,q*2.9,.7],[R*.86,q*3.0,.28]];for(const e of [1,-1])for(let i=1;i<c.length;i++){const [X,A,m]=c[i-1],[U,B,n]=c[i],w=q*.55,o=e*g,P=(r,h,s,k)=>[x+g*(r-k*q*s*.8),Y+h,z+e*w];const f=[P(X,A,m,0),P(U,B,n,0),P(U,B,n,1),P(X,A,m,1)];this.face(b,o>0?f:[...f].reverse(),[[0,0],[.1,0],[.1,.1],[0,.1]],ridge)}for(let i=1;i<c.length;i++){const [X,A]=c[i-1],[U,B]=c[i],w=q*.55,f=[[x+g*X,Y+A,z+w],[x+g*X,Y+A,z-w],[x+g*U,Y+B,z-w],[x+g*U,Y+B,z+w]];this.face(b,g>0?f:f.reverse(),[[0,0],[.1,0],[.1,.1],[0,.1]],ridge)}});
      }
      if(fine>4&&kind!=='gable')this.close(()=>{for(const g of [-1,1])for(const k of [-1,1])for(let i=0;i<4;i++){const t=.05+i*.075,X=x+g*wide(t),Z=z+k*e*(1-t),Y=y+rise(t)+up(1,t)+q*.6;this.box(X,Y,Z,q*.38,q*(i?.6:.85),q*.38,{col:ridge,lean:q*.1});this.box(X,Y+q*(i?.57:.8),Z,q*.28,q*.32,q*.28,{col:ridge,lean:q*.07})}
        for(const g of [-1,1])for(const k of [-1,1])this.cyl(x+g*a*.985,y+up(1,0)-edge-.05,z+k*e*.985,.016,.007,.035,6,{col:'#c79a45'})})});
      if(kind!=='gable')for(const g of [-1,1])for(const k of [-1,1])
        this.bar(Array.from({length:5},(_,i)=>{const t=i/4*min(t0,1);return [x+g*wide(t),y+rise(t)+up(1,t),z+k*e*(1-t)]}),q*.75,q*.7,{col:ridge});
    }else if(fine>1)this.bar([[x-R,y+h-.012,z],[x+R,y+h-.012,z]],q,q,{col:ridge});
    return this;
  }
  // A paper lantern, hung by its top.
  lantern(x,y,z,s=.1){
    // Silk around a ribbed wooden frame. Hand-spun caps and the hanging cord
    // stay within the original envelope so walking clearance is unchanged.
    const r=rand(round(x*7841+z*29311+y*52431)),tint=r()>.38?'#b6452e':'#a03422';
    this.piece('lantern',b=>this.sheet(b,(u,v)=>{
      const a=u*2*PI,q=s*(.49+.44*sin(PI*v)**.68)*(1+.009*sin(5*a));
      return [x+q*sin(a),y-s*1.96*(1-v),z+q*cos(a)];
    },14,8,1,1,tint,(u,v)=>.61+.54*sin(PI*v)));
    this.light(()=>{
      for(const o of [-2.08,-.08]){
        this.cyl(x,y+o*s,z,.54*s,.56*s,.15*s,12,{col:'#47332a'});
        this.cyl(x,y+(o+.055)*s,z,.57*s,.57*s,.052*s,12,{col:'#ae7942'});
      }
      this.cyl(x,y+.065*s,z,.042*s,.036*s,.31*s,5,{col:'#594530',cap:false});
      this.cyl(x,y-2.35*s,z,.03*s,.032*s,.27*s,5,{col:'#533527'});
      this.cyl(x,y-2.88*s,z,.128*s,.049*s,.56*s,7,{col:'#782b1f'});
      this.cyl(x,y-2.38*s,z,.092*s,.082*s,.13*s,7,{col:'#bc8b49'});
    });
    return this;
  }
  // A cluster of arms and blocks that carries the eaves, facing +z.
  bracket(x,y,z,s=1,col='#a04027',pale='#d9a656'){return this.light(()=>this.put(x,y,z,0,()=>{this.box(0,0,0,.075,.03,.075,{col:pale,lean:-.008});this.box(0,.03,0,.2,.028,.035,{col});this.box(0,.03,.04,.035,.028,.15,{col});for(const g of [-1,0,1])this.box(g*.082,.058,0,.045,.02,.045,{col:pale});this.box(0,.058,.09,.045,.02,.045,{col:pale});this.box(0,.078,.05,.28,.026,.034,{col});this.box(0,.078,.1,.17,.026,.034,{col})},s))}
  // A name board in a gilt frame, leaning out a little.
  board(text,x,y,z,w,h){return this.light(()=>this.put(x,y,z,0,()=>{
    // Model the gilt frame without a coplanar backing behind the letters.
    const trim={col:'#c8973f',top:'#f5d386',bottom:true};
    for(const side of [-1,1])this.box(side*(w/2+.0175),0,0,.035,h+.07,.055,trim);
    for(const at of [0,h+.035])this.box(0,at,0,w,.035,.055,trim);
    this.piece('sign'+text,b=>this.face(b,[[-w/2,.035,.011],[w/2,.035,.011],[w/2,h+.035,.023],[-w/2,h+.035,.023]],[[0,0],[1,0],[1,1],[0,1]],'#ffffff'));
  }))}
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
      let height=.2+d*.24,lift=.02,over=.2,extra=.24,ridge=roof;
      if(this.houseStyle){
        // A kiln batch belongs to a house, independent of the simulation RNG.
        const at=this.at.at(-1),style=this.houseStyle;
        const r=rand(round(at.x*37823+at.z*73517+w*5791)),roll=r(),straw=mat==='thatch';
        if(!straw&&w>d*.86)kind=roll<style.hip?'hip':roll<style.hip+style.court?'court':'gable';
        over=.14+.14*r();extra=.17+.1*r();
        height=clamp((d+extra)*style.slope*(.78+.45*r())*(straw?1.13:1),.19,.56);
        lift=straw?.006:style.lift*(.4+r());
        const firing=.88+.29*r(),earth=r()-.5,bleach=.025+.15*r();
        roof=paint(roof).map((a,i)=>clamp(a*(firing+(.12-i*.12)*earth)));
        ridge=roof.map((a,i)=>mix(a,[.77,.70,.56][i],bleach));
        const fade=.78+r()*.21;
        wall=paint(wall).map((a,i)=>a*fade*(1-.04*i*earth));
      }
      this.box(0,0,0,w,h,d,{mat:'bay',topMat:null,col:wall,nx:bays||max(1,round(w/.42)),nz:max(1,round(d/.5)),low:.72});
      this.roof(0,h,0,w+over,d+extra,height,{kind,col:roof,ridge,mat,fine,lift,wall:'#d8ccb2'});
      this.close(()=>this.light(()=>{const n=bays||max(1,round(w/.42)),x=n%2?0:-w/n/2,z=d/2;
        this.box(x,0,z,.2,min(.265,h*.84),.03,{col:'#5a3d2a'});this.box(x,.012,z+.012,.16,min(.235,h*.74),.016,{mat:'leaf',col:'#c08a5c',nx:1,nz:1});this.box(x,0,z+.06,.26,.028,.1,{col:'#c9c2ae',lean:.006});
        for(const g of [-1,1])this.cyl(g*(w/2-.02),0,z+.005,.02,.017,h,5,{col:'#6d4a35',cap:false});this.bar([[-w/2,h*.93,z+.01],[w/2,h*.93,z+.01]],.03,.026,{col:'#5a4030'});
      }));
      this.cast(0,0,w+.1,d+.14,h+height*.68);
    });
  }
  // A timber hall on a stone terrace, facing +z.
  hall(x,z,w,d,turn,{roof='#566a73',ridge='#3d4b52',stone='#c9c4b4',wall='#ffffff',h=.7,base=.24,levels=1,kind='court',steps=1,post='#8d4332',over=.42,rise=.9,terraces=1,fine=5,bays,upper=.66,open=null,room=null,name,ground='floor',tint='#ffffff',inner='#ffffff'}={}){
    return this.put(x,0,z,turn,()=>{
      let y=0;
      for(let i=0;i<terraces;i++){
        const g=(terraces-1-i)*.55+.3,hh=base;
        this.box(0,y,0,w+2*g,hh,d+2*g,{mat:'brick',topMat:'plain',col:stone,top:stone,lean:.02});
        // Balustrades leave room for the stairs.
        if(terraces>1)this.light(()=>{const X=(w/2+g)*.985,Z=(d/2+g)*.985,sw=min(1.5,w*.34),cut=[];for(let s=-(steps-1)/2;s<=(steps-1)/2;s++)cut.push([s*w*.34-sw/2,s*w*.34+sw/2]);
          const runs=[[[X,Z],[X,-Z],[-X,-Z],[-X,Z]]];let from=-X;for(const [p,q] of [...cut,[X,X]]){if(p-from>.12)runs.push([[from,Z],[p,Z]]);from=q}
          for(const line of runs)this.bar(line.map(([a,b])=>[a,y+hh+.1,b]),.045,.035,{col:'#eee7d6'});
          this.close(()=>{for(const line of runs)for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[p,q]=line[i],l=hypot(p-a,q-b),m=max(1,round(l/.27));for(let j=0;j<=m;j++)this.box(mix(a,p,j/m),y+hh,mix(b,q,j/m),.05,.165,.05,{col:'#f4eddc',lean:.006});this.bar([[a,y+hh,b],[p,y+hh,q]],.03,.075,{col:'#ddd4bf'})}})});
        y+=hh;
      }
      // A flight of five low steps up each terrace, and down the back of a gate hall.
      const sw=min(1.5,w*.34),run=.42;
      for(const back of open==='through'?[1,-1]:[1])for(let q=0;q<terraces;q++){const g=(terraces-1-q)*.55+.3;for(let s=-(steps-1)/2;s<=(steps-1)/2;s++)for(let i=0;i<5;i++)this.box(s*w*.34,q*base,back*(d/2+g+run*(1-(i+.5)/5)),sw,base*(i+1)/5,run/5+.012,{mat:'brick',topMat:'plain',col:stone,top:stone,low:.9})}
      const n=bays||max(3,round(w/.62)),grow=over;
      let W0=w,D0=d,H=h;
      for(let l=0;l<levels;l++){
        const W1=W0*.94,D1=D0*.8,nz=max(2,round(D1/.62));
        if(open&&!l){
          const gw=W1/n*(open==='room'&&n>8?1:1)*1.0,gh=min(H*.8,.66),th=.05,side=(W1-gw)/2,half=(n-1)/2;
          for(const g of open==='room'?[1]:[1,-1]){
            for(const e of [-1,1])this.box(e*(gw+side)/2,y,g*(D1-th)/2,side,H,th,{mat:'bay',topMat:null,col:wall,nx:half,nz:.1,low:.7});
            this.box(0,y+gh,g*(D1-th)/2,gw+.02,H-gh,th,{col:post});this.light(()=>{for(const e of [-1,1])this.put(e*gw/2,y,g*D1/2,e*g*-1.25,()=>this.box(-e*gw*.24,0,0,gw*.46,gh*.97,.02,{mat:'leaf',col:'#b0563c',nx:1,nz:1}))});
          }
          if(open==='room')this.box(0,y,-(D1-th)/2,W1,H,th,{mat:'bay',topMat:null,col:wall,nx:n,nz:.1,low:.7});
          for(const e of [-1,1])this.box(e*(W1-th)/2,y,0,th,H,D1,{mat:'bay',topMat:null,col:wall,nx:.1,nz,low:.7});
          // The inside has its own, warmer light.
          this.indoors(()=>this.light(()=>{const a=W1/2-th-.002,e=D1/2-th-.002;
            this.piece(ground,b=>this.face(b,[[-a-th,y+.004,e+th],[a+th,y+.004,e+th],[a+th,y+.004,-e-th],[-a-th,y+.004,-e-th]],[[0,0],[W1/SPAN[ground],0],[W1/SPAN[ground],D1/SPAN[ground]],[0,D1/SPAN[ground]]],tint));
            this.piece('coffer',b=>this.face(b,[[-a,y+H-.01,-e],[a,y+H-.01,-e],[a,y+H-.01,e],[-a,y+H-.01,e]],[[0,0],[W1/.6,0],[W1/.6,D1/.6],[0,D1/.6]],'#ffffff'));
            this.piece('bay',b=>{for(const g of [1,-1])this.face(b,[[-g*a,y,g*e],[-g*a,y,-g*e],[-g*a,y+H,-g*e],[-g*a,y+H,g*e]],[[0,0],[nz,0],[nz,1],[0,1]],inner,[.8,.8,1,1]);
              if(open==='room')this.face(b,[[-a,y,-e],[a,y,-e],[a,y+H,-e],[-a,y+H,-e]],[[0,0],[n,0],[n,1],[0,1]],inner,[.8,.8,1,1]);
              for(const g of open==='room'?[1]:[1,-1])for(const q of [-1,1]){const x0=q*gw/2,x1=q*a,f=[[x1,y,g*e],[x0,y,g*e],[x0,y+H,g*e],[x1,y+H,g*e]];this.face(b,q*g>0?f:[f[1],f[0],f[3],f[2]],[[0,0],[half,0],[half,1],[0,1]],inner,[.8,.8,1,1])}});
          }));
          if(room)this.put(0,y+.004,0,0,()=>room(this,{w:W1-2*th,d:D1-2*th,h:H,gw}));
        }else this.box(0,y,0,W1,H,D1,{mat:'bay',topMat:null,col:wall,nx:n-(l?1:0),nz,low:.7});
        if(fine>3)for(let i=0;i<=n;i++)for(const g of (l?[1]:[1,-1]))this.cyl(-W0*.47+W0*.94*i/n,y,g*D0*.48,.045,.04,H,6,{col:post,cap:false});
        if(fine>4)this.close(()=>{for(let i=0;i<=n;i++)for(const g of [1,-1])this.put(0,0,0,g>0?0:PI,()=>this.bracket(-W0*.47+W0*.94*i/n,y+H-.115,D0*.48+.02,1.05,post))});
        const last=l===levels-1;if(name&&last)this.board(name,0,y+H*.34,D0*.48+.08,min(.8,W0*.24),.26);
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
    {let from=-a;for(const [x,aw] of [...ways].sort((p,q)=>p[0]-q[0])){this.hull((from+x-aw/2)/2,0,0,x-aw/2-from,h,d);from=x+aw/2}this.hull((from+a)/2,0,0,a-from,h,d)}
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
        const col=['#c6b799','#aaa189','#d2c5ab','#979488','#b8b39b'][(i*7+floor(abs(X)*5))%5];
        const joint=.021,pt=(a,b)=>{const x=mix(a[0],b[0],joint),y=mix(a[1],b[1],joint);return [x,y,zz(y)+.005*sin(7*i)]};
        this.face(b,[pt(A,B),pt(B,A),pt(C,D),pt(D,C)],[[0,0],[.13,0],[.13,.09],[0,.09]],col,[.75,.78,1,.94])}});
      if(g>0)for(const k of [-1,1])this.put(X+k*aw*.5,0,d/2-.2,k*1.42,()=>this.light(()=>{this.box(-k*aw*.23,0,0,aw*.46,ah*.76,.035,{mat:'door',col:'#a5563c',nx:1,nz:1});this.close(()=>{for(const e of [-1,1]){this.cyl(-k*aw*.38,ah*.36,e*.018-.006,.03,.03,.012,8,{col:'#d9a94e'});this.box(-k*aw*.38,ah*.3,e*.026,.05,.06,.008,{col:'#c08f3a',lean:.006})}})}));
    });
    return this;
  }
  merlons(x0,z0,x1,z1,y,{col='#b9bab0',size=.15,gap=.13,h=.16,t=.09,mat='plain'}={}){
    const l=hypot(x1-x0,z1-z0),n=max(1,floor(l/(size+gap))),turn=-Math.atan2(z1-z0,x1-x0);
    const at=this.to([x0,y,z0]),r=rand(round(at[0]*28943+at[2]*3153));
    for(let i=0;i<n;i++){
      const u=(i+.5)/n;
      // A gap in the parapet lets a climber step onto the wall walk.
      if(this.wallAccess){
        const q=this.to([mix(x0,x1,u),y,mix(z0,z1,u)]),ladder=this.wallAccess;
        if(abs(q[0]-ladder.x)<.11+size/2&&abs(q[1]-ladder.h)<.08&&abs(q[2]-ladder.wall)<.65)continue;
      }
      this.put(mix(x0,x1,u),y,mix(z0,z1,u),turn,()=>{
        if(mat==='plain')return this.box(0,0,0,size,h,t,{col});
        const H=h*(.93+.09*r()-(r()<.14?.28:0)),shade=.84+.23*r();
        this.box(0,0,0,size,H,t,{col:paint(col).map(c=>c*shade),mat,lean:.002+r()*.009});
      });
    }
    return this;
  }
  // City wall between two corners. The outside is on the left of the walk.
  rampart(x0,z0,x1,z1,{h=1,t=.9,mat='brick',col='#b9bab0',top='#d2ccba',lean=.12,teeth=true}={}){
    const l=hypot(x1-x0,z1-z0),turn=-Math.atan2(z1-z0,x1-x0);
    this.put((x0+x1)/2,0,(z0+z1)/2,turn,()=>{
      this.box(0,0,0,l,h,t,{mat,topMat:'plain',col,top,lean,low:.72});
      if(teeth)this.merlons(-l/2,-t/2+lean+.05,l/2,-t/2+lean+.05,h,{col,mat});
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
  get triangles(){return this.count(k=>!/[~^]/.test(k))}
  count(ok){return Object.entries(this.parts).reduce((n,[k,b])=>n+(ok(k)?b.idx.length/3:0),0)}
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
// Original narrative beams. The river crossing and the riders are local
// motifs, with the blue-green ground showing through the worn gilding.
function paintedBeam(river){
  const c=canvas(1024,160),g=c.getContext('2d'),r=rand(river?795:427);
  g.scale(1.6,1.6);g.lineJoin='round';g.lineCap='round';
  const ink='#342b25',red='#9a3823',teal='#365e58',gold='#d1a15f',lime='#e5c899';
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  function path(col,w,...p){
    g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    if(w){g.lineWidth=w;g.strokeStyle=col;g.stroke()}
    else{g.closePath();g.fillStyle=col;g.fill();g.strokeStyle=ink;g.lineWidth=.72;g.stroke()}
  }
  function dot(x,y,w,h,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()}
  rect(0,0,640,100,teal);
  for(const y of [4,92]){rect(0,y,640,4,ink);rect(0,y+1,640,1.7,gold)}
  rect(20,10,600,80,'#dbc393');
  const sky=g.createLinearGradient(0,10,0,86);sky.addColorStop(0,'#a59d78');sky.addColorStop(.5,'#dfce9d');sky.addColorStop(1,river?'#568481':'#978759');
  rect(22,11,596,78,sky);dot(river?348:228,28,10,10,'#bd5633');
  for(let j=0;j<3;j++){
    let a=[22,66];
    for(let x=22;x<620;x+=4)a.push(x,37+10*j+sin(x*.084-j*4)*6+9*cos(x*.053+j*9)-6*r());
    a.push(618,68);path(['#a59166','#758271','#48665c'][j],0,...a);
    for(let i=0;i<95;i++){
      const x=26+586*r(),y=45+10*j+sin(x*.084-j*4)*6+9*cos(x*.053+j*9);
      path('#e0c79e66',.72,x,y,x-7,y+6);
    }
  }
  for(let i=0;i<34;i++){
    const x=24+540*r(),y=55+r()*11;
    path('#f6e1b677',1,x,y,x+12+32*r(),y-1);
  }
  rect(22,65,596,24,river?'#508482':'#a98e58');
  for(let i=0;i<240;i++){
    const x=25+571*r(),y=66+22*r();path(r()>.4?'#eee5b88c':'#2339368c',.72,x,y,x+6,y-r()*2,x+8+r()*10,y);
  }
  function rider(x,y,s,col){
    g.save();g.translate(x,y);g.scale(s,s);
    path(ink,2.3,-16,-1,-23,-5,-29,-3,-32,-4);
    path(ink,2,-12,0,-15,8,-25,12);path(ink,2,-9,0,-7,7,-16,16);
    path(ink,2,10,1,18,6,20,14);path(ink,2,12,-1,23,-3,27,3);
    path(col,0,-19,0,-16,-6,-11,-8,7,-7,16,-20,21,-19,22,-24,24,-18,30,-12,27,-9,19,-12,15,1,11,5,-6,4,-12,1,-15,5);
    path(ink,1.3,8,-9,15,-20,20,-20);path(red,.9,18,-15,25,-12,10,-8,6,-13);
    path(ink,1.4,9,-19,-23,-39);path(ink,0,-23,-39,-28,-45,-19,-39);
    path(red,0,2,-24,-5,-21,-13,-16,-24,-15,-14,-10,-6,-12);
    path(teal,0,2,-24,-5,-19,-6,-11,-11,-6,7,-4,5,-17,13,-14,12,-17);
    path(gold,1.5,-5,-11,6,-10);path(ink,2,2,-8,0,1,5,3);
    dot(2,-26,3.9,4.5,lime);path(ink,0,-3,-26,-2,-31,1,-33,5,-31,7,-28,1,-28,0,-24);
    path(red,1.7,1,-32,-6,-35,-12,-32);g.restore();
  }
  function boat(x,y,s){
    g.save();g.translate(x,y);g.scale(s,s);
    path('#6c3927',0,-48,-12,-31,-6,31,-6,48,-17,34,0,-33,0);
    path(ink,1.6,-9,-5,-9,-56);path(red,0,-9,-56,-36,-53,-24,-50,-34,-48,-9,-49);
    path(lime,0,-7,-46,8,-43,18,-33,18,-22,10,-11,-7,-8);
    for(let j=0;j<6;j++)path(ink,.84,-6,-12-j*6,10+8*sin(PI*j/5),-15-j*5);
    for(let j=0;j<7;j++){
      const u=j*9-30;dot(u,-11,2,2,ink);
      path(j%2?red:teal,0,u-2,-9,u+2,-9,u+4,-5,u-3,-5);
      path(gold,.98,u,-6,u-10,5);
    }
    path(lime,1,25,1,38,0,44,-3,48,-2,52,-4);g.restore();
  }
  if(river){boat(148,76,.87);boat(297,81,1.15);boat(415,71,.63);boat(488,77,.84)}
  else [110,172,245,321,397,479,547].forEach((x,i)=>rider(x,i%2?72:66,i%2?1.01:.82,['#673627','#e5cb92','#402e27'][i%3]));
  // Old pines, framed by cloud scrolls on the ends.
  for(const sign of [1,-1]){
    g.save();if(sign<0){g.translate(640,0);g.scale(-1,1)}
    path('#624433',0,26,87,42,74,55,55,50,32,58,23,55,40,63,46,72,35,79,35,60,57,50,78,58,87);
    for(const [x,y] of [[54,25],[74,33],[40,42],[90,28],[37,61]]){
      path(ink,1.5,55,55,x,y);for(let i=0;i<18;i++)dot(x+r()*24-12,y-r()*8,5,2.4,r()>.35?teal:'#374839');
    }
    path(ink,0,0,7,59,7,40,14,36,25,26,33,33,56,27,77,50,92,0,92);
    path(teal,0,0,7,51,7,34,15,32,24,20,32,28,56,20,74,38,92,0,92);
    for(let i=0;i<4;i++){const x=12+(i%2)*4,y=17+i*21;g.strokeStyle=gold;g.lineWidth=1.5;g.beginPath();g.arc(x,y,6.7,.22,5.9);g.stroke();dot(x,y,3,3,red)}
    g.restore();
  }
  for(let i=0;i<1950;i++){
    const x=r()*640,y=r()*100;rect(x,y,r()*3.8,.21+r()*.85,r()<.5?'#f1cf9077':'#553b2390');
  }
  for(let j=0;j<55;j++){
    const x=640*r(),y=r()<.6?100-r()*11:r()*100;
    for(let i=0;i<13;i++)rect(x+9*r(),y+3*r(),.52+2*r(),1.6*r(),'#8c694c85');
  }
  return c;
}

function surface(kind,look){
  if(kind==='crossing'||kind==='riders')return paintedBeam(kind==='crossing');
  const n=256,c=canvas(kind==='plain'?256:512),g=c.getContext('2d'),r=rand(kind.length*977+kind.charCodeAt(0)),fill=(col,x=0,y=0,w=n,h=n)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const ink=(a,w=1)=>{g.strokeStyle='rgba(38,29,24,'+a+')';g.lineWidth=w},line=(x,y,u,v)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()};
  const wash=(k,a)=>{for(let i=0;i<k;i++){const x=r()*n,y=r()*n,q=10+r()*46,h=g.createRadialGradient(x,y,0,x,y,q),v=r()>.5?'255,250,235':'60,48,44';h.addColorStop(0,'rgba('+v+','+a*r()+')');h.addColorStop(1,'rgba('+v+',0)');for(const dx of [-n,0,n])for(const dy of [-n,0,n])if(x+dx+q>0&&x+dx-q<n&&y+dy+q>0&&y+dy-q<n){g.save();g.translate(dx,dy);g.fillStyle=h;g.fillRect(x-q,y-q,2*q,2*q);g.restore()}}};
  g.scale(c.width/n,c.width/n);
  if(kind==='plain'){fill('#f2ecde');wash(60,.27)}
  if(kind==='eave'){
    // Painted rafters, then a row of round tile ends over them.
    fill('#3a2019');for(let i=0;i<9;i++){const x=i*n/9+3;fill('#9c4a33',x,118,19,n-118);fill('#c98a4c',x+2,166,15,44);fill('#e5c184',x+5,172,9,30);fill('rgba(20,10,8,.5)',x+19,118,4,n-118);fill('rgba(20,10,8,.42)',x,112,23,20)}
    fill('#4a4f52',0,0,n,112);for(let i=0;i<9;i++){const x=i*n/9+n/18;g.fillStyle='#2a2d30';g.beginPath();g.ellipse(x,66,14,52,0,0,7);g.fill();g.fillStyle='#8d9696';g.beginPath();g.ellipse(x,64,11.6,45,0,0,7);g.fill();g.strokeStyle='#4f5759';g.lineWidth=1.6;g.beginPath();g.ellipse(x,64,7.5,29,0,0,7);g.stroke();g.fillStyle='#b9bfba';g.beginPath();g.ellipse(x,64,3.2,13,0,0,7);g.fill()}
  }
  if(kind==='soffit'){fill('#9a5a34');wash(14,.2);for(let i=0;i<4;i++){const x=i*64+12,h=g.createLinearGradient(x,0,x+38,0);h.addColorStop(0,'#9c4a2e');h.addColorStop(.35,'#e0a258');h.addColorStop(1,'#a04f30');fill(h,x,0,38,n);fill('rgba(50,20,12,.45)',x+38,0,9,n)}for(let j=0;j<3;j++)fill('rgba(50,20,12,.3)',0,j*86+30,n,9)}
  if(kind==='floor'){fill('#b48a68');for(let j=0;j<4;j++)for(let i=0;i<4;i++){const v=r();fill(v>.5?'rgba(255,232,196,'+.14*r()+')':'rgba(50,28,22,'+.2*r()+')',i*64,j*64,64,64);ink(.5,1.6);g.strokeRect(i*64+.5,j*64+.5,63,63);fill('rgba(255,240,214,.13)',i*64+3,j*64+3,58,3)}wash(34,.22)}
  if(kind==='coffer'){fill('#5c2c20');fill('#2f4a4a',22,22,212,212);g.strokeStyle='#d5a550';g.lineWidth=5;g.strokeRect(22,22,212,212);g.lineWidth=2.4;g.strokeRect(40,40,176,176);g.strokeStyle='#e8c983';for(let k=0;k<8;k++){g.save();g.translate(128,128);g.rotate(k*PI/4);g.beginPath();g.ellipse(0,-38,15,30,0,0,7);g.stroke();g.restore()}g.fillStyle='#c9543c';g.beginPath();g.arc(128,128,17,0,7);g.fill();g.stroke();wash(12,.2)}
  if(kind==='rug'){fill('#8e2b24');wash(20,.24);fill('#c9973f',0,0,n,8);fill('#c9973f',0,n-8,n,8);fill('#3b1b1a',0,14,n,5);fill('#3b1b1a',0,n-19,n,5);g.strokeStyle='#d9ac57';g.lineWidth=4;for(let i=0;i<4;i++){const x=i*64+32;g.beginPath();g.moveTo(x-24,128);g.quadraticCurveTo(x-12,86,x,128);g.quadraticCurveTo(x+12,170,x+24,128);g.stroke();g.beginPath();g.arc(x,64,9,0,7);g.arc(x+18,196,9,0,7);g.stroke()}}
  if(kind==='leaf'){
    // Door leaves: lattice above, a carved panel below.
    fill('#e9dcc4');wash(12,.2);for(const x of [0,128]){ink(.75,5);g.strokeRect(x+3,3,122,n-6);fill('#af9f82',x+18,20,92,128);ink(.8,3);g.strokeRect(x+18,20,92,128);ink(.72,2.4);for(let i=1;i<6;i++)line(x+18+i*15.3,20,x+18+i*15.3,148);for(let i=1;i<8;i++)line(x+18,20+i*16,x+110,20+i*16);ink(.55,3);g.strokeRect(x+18,166,92,70);ink(.4,2);g.strokeRect(x+27,175,74,52);g.beginPath();g.arc(x+64,201,15,0,7);g.stroke()}fill('#8d6a2e',119,132,5,26);fill('#8d6a2e',132,132,5,26)
  }
  if(kind==='screen'){
    // A folding screen with the mountains of the realm in ink and gold.
    const h=g.createLinearGradient(0,0,0,n);h.addColorStop(0,'#e6c987');h.addColorStop(1,'#caa052');fill(h);wash(40,.2);g.fillStyle='#b8432f';g.beginPath();g.arc(190,56,19,0,7);g.fill();
    for(const [y,a,s] of [[150,.3,3],[176,.5,11],[206,.78,23]]){g.fillStyle='rgba(42,62,62,'+a+')';g.beginPath();g.moveTo(0,n);for(let x=0;x<=n;x+=4)g.lineTo(x,y-46*abs(sin(x*.021+s))-22*abs(sin(x*.057+s*2))-5*r());g.lineTo(n,n);g.fill()}
    g.strokeStyle='rgba(255,246,220,.7)';g.lineWidth=5;for(let i=0;i<5;i++){const y=150+i*17;g.beginPath();g.moveTo(r()*80,y);g.bezierCurveTo(90,y-9,150,y+9,180+r()*70,y);g.stroke()}
    for(let i=1;i<6;i++){ink(.5,2.6);line(i*n/6,0,i*n/6,n)}g.strokeStyle='#6b2a20';g.lineWidth=12;g.strokeRect(4,4,n-8,n-8);g.strokeStyle='#e3bd68';g.lineWidth=2.4;g.strokeRect(13,13,n-26,n-26)
  }
  if(kind==='dragon'){
    // Gold leaf, rolling clouds and two dragons turned toward the sun.
    const h=g.createLinearGradient(0,0,0,n);h.addColorStop(0,'#d9a94a');h.addColorStop(.5,'#f0cf7c');h.addColorStop(1,'#b98430');fill(h);wash(50,.22);for(let i=0;i<16;i++)for(let j=0;j<16;j++){ink(.05+.05*r(),.6);g.strokeRect(i*16,j*16,16,16)}
    g.fillStyle='#b8322a';g.beginPath();g.arc(128,92,24,0,7);g.fill();g.strokeStyle='#7c2018';g.lineWidth=2;g.stroke();
    g.lineCap='round';const cloud=(x,y,s,c)=>{g.strokeStyle=c;g.lineWidth=3.4*s;for(const [a,b,q] of [[0,0,11],[15,-5,9],[-14,-3,8]]){g.beginPath();g.arc(x+a*s,y+b*s,q*s,PI*.8,PI*2.6);g.stroke();g.beginPath();g.arc(x+a*s,y+b*s,q*s*.45,PI,PI*2.5);g.stroke()}g.beginPath();g.moveTo(x-28*s,y+9*s);g.lineTo(x+32*s,y+9*s);g.stroke()};
    for(const [x,y,s] of [[40,226,1],[106,236,1.1],[176,228,1],[232,238,.9],[28,34,.8],[228,30,.8],[128,206,.8]])cloud(x,y,s,'rgba(46,92,92,.72)');
    for(const m of [1,-1]){g.save();if(m<0){g.translate(n,0);g.scale(-1,1)}const P=[[20,196],[52,214],[72,176],[44,146],[36,108],[66,90],[88,112]],path=w=>{g.beginPath();g.moveTo(...P[0]);for(let i=1;i<P.length-1;i++)g.quadraticCurveTo(...P[i],(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2);g.lineTo(...P.at(-1));g.lineWidth=w;g.stroke()};
      g.strokeStyle='#5c1a14';path(19);g.strokeStyle='#a53023';path(14);g.setLineDash([2.5,4]);g.strokeStyle='#f0cf7c';path(8);g.setLineDash([]);g.strokeStyle='#d9a441';path(2.4);
      g.fillStyle='#a53023';g.strokeStyle='#5c1a14';g.lineWidth=2.4;g.beginPath();g.ellipse(95,110,14,9,.35,0,7);g.fill();g.stroke();g.beginPath();g.ellipse(106,115,8,5,.3,0,7);g.fill();g.stroke();g.fillStyle='#fff3cf';g.beginPath();g.arc(97,107,2.6,0,7);g.fill();g.strokeStyle='#5c1a14';for(const [x,y] of [[78,84],[88,80]]){g.beginPath();g.moveTo(90,102);g.quadraticCurveTo(x+6,92,x,y);g.stroke()}g.beginPath();g.moveTo(108,118);g.quadraticCurveTo(120,126,112,136);g.stroke();
      g.lineWidth=5;for(const [x,y,u,v] of [[56,190,76,202],[40,128,20,136]]){g.strokeStyle='#a53023';g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();g.lineWidth=2;g.strokeStyle='#5c1a14';for(const e of [-.6,0,.6]){g.beginPath();g.moveTo(u,v);g.lineTo(u+9*cos(e+(u>x?0:PI)),v+9*sin(e));g.stroke()}g.lineWidth=5}g.restore()}
    g.strokeStyle='#4b1a14';g.lineWidth=13;g.strokeRect(5,5,n-10,n-10);g.strokeStyle='#f3d68a';g.lineWidth=2.4;g.strokeRect(14,14,n-28,n-28);for(const x of [89,167]){fill('rgba(60,24,16,.55)',x,12,2.4,n-24)}
  }
  if(kind==='chart'){
    // A commander's river chart: water, hills, roads and forts.
    fill('#e9dcb8');wash(50,.26);g.lineCap=g.lineJoin='round';
    const run=(pts,w,c)=>{g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length-1;i++)g.quadraticCurveTo(...pts[i],(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2);g.lineTo(...pts.at(-1));g.strokeStyle=c;g.lineWidth=w;g.stroke()};
    const big=[[-10,176],[40,160],[84,190],[136,170],[184,196],[226,168],[266,180]],han=[[30,-10],[56,40],[110,64],[128,104],[176,126],[190,186]];for(const [l,w] of [[big,17],[han,10]]){run(l,w+3,'#3c6a70');run(l,w,'#7fb0b2');run(l,w*.3,'#d9ece2')}
    for(let i=0;i<34;i++){const x=r()*n,y=r()<.6?r()*60+10:200+r()*50,q=7+r()*9;g.fillStyle='rgba(96,112,88,.5)';g.beginPath();g.moveTo(x-q,y+q*.7);g.lineTo(x,y-q);g.lineTo(x+q,y+q*.7);g.fill();ink(.5,1.2);g.beginPath();g.moveTo(x-q,y+q*.7);g.lineTo(x,y-q);g.lineTo(x+q,y+q*.7);g.stroke()}
    g.setLineDash([5,5]);run([[20,110],[90,118],[128,98],[210,70],[250,90]],2,'#8a3b2a');run([[128,100],[120,150],[150,226]],2,'#8a3b2a');g.setLineDash([]);
    for(const [x,y,s] of [[128,98,9],[56,126,6],[212,70,6],[150,222,6],[86,208,6],[226,206,6],[70,64,6]]){g.fillStyle=s>8?'#a52d21':'#31505a';g.fillRect(x-s,y-s,2*s,2*s);ink(.8,1.6);g.strokeRect(x-s,y-s,2*s,2*s)}
    g.strokeStyle='#5a3a26';g.lineWidth=6;g.strokeRect(3,3,n-6,n-6);
  }
  if(kind.startsWith('sign')){const s=kind.slice(4);fill('#1f2d33');wash(20,.2);g.strokeStyle='#c9973f';g.lineWidth=5;g.strokeRect(10,16,n-20,n-32);g.fillStyle='#f0cf7c';g.textAlign='center';g.textBaseline='middle';g.save();g.scale(1,2.1);g.font='700 '+(s.length>2?74:98)+'px "STKaiti","KaiTi","Noto Serif CJK TC","Noto Serif TC","Songti TC",serif';[...s].reverse().forEach((q,i,a)=>g.fillText(q,n*(i+.5)/a.length*.92+n*.04,n/4.2+2));g.restore()}
  if(kind==='shop'){['酒','馬','米','布','藥','鐵','茶','書'].forEach((q,i)=>{const x=i%4*64,y=(i>>2)*128;fill(['#9c3527','#31505a','#b98433','#5a6a45','#73402c','#8a2f2a','#3d4f6b','#6a5a3c'][i],x,y,64,128);g.strokeStyle='#f1dfb2';g.lineWidth=2.4;g.strokeRect(x+5,y+5,54,118);g.fillStyle='#f7ead0';g.textAlign='center';g.textBaseline='middle';g.font='700 46px "STKaiti","KaiTi","Noto Serif CJK TC","Noto Serif TC",serif';g.fillText(q,x+32,y+66)})}
  if(kind==='tile'){
    // Runs of half-round tiles from ridge to eaves.
    fill('#e9e6df');
    for(let i=0;i<8;i++){
      const x=i*32,h=g.createLinearGradient(x,0,x+32,0);
      h.addColorStop(0,'#514f49');h.addColorStop(.15,'#b3b2a6');h.addColorStop(.23,'#ddd8cd');h.addColorStop(.69,'#adafa5');h.addColorStop(1,'#68675e');fill(h,x,0,32,n);
      for(let j=-1;j<11;j++){
        const y=(j+.5*(i%2))*n/11,age=r();
        fill(age<.22?'rgba(85,61,43,.17)':age>.85?'rgba(99,126,104,.19)':'rgba(255,240,203,.04)',x+1,y,30,n/11);
        ink(.44+.22*r(),1.5+r());g.beginPath();g.moveTo(x+1,y);g.quadraticCurveTo(x+16,y+5,x+31,y);g.stroke();
        if(r()<.13){ink(.38,1.7);const a=x+8+15*r();line(a,y+1,a-3,y+7);line(a-3,y+7,a+2,y+11)}
      }
      ink(.62,2.2);line(x+.5,0,x+.5,n);
    }
    wash(42,.25);
    for(let i=0;i<160;i++){const a=r()*n,b=r()*n;ink(.035+.11*r(),r()*2+.5);line(a,b,a+.3,b+2+r()*17)}
  }
  if(kind==='brick'||kind==='earth'){
    fill('#f1ede3');wash(50,.2);
    if(kind==='brick'){
      const rows=22,h=n/rows,w=n/10;
      for(let j=0;j<rows;j++){
        ink(.3+.12*r(),.9);line(0,j*h,n,j*h);
        for(let i=-1;i<10;i++){const x=i*w+(j%2?w/2:0),v=r();if(v>.5)fill('rgba(70,64,66,'+(.03+.15*r())+')',x,j*h,w,h);else if(v<.25)fill('rgba(255,250,236,.4)',x,j*h,w,h);if(v>.86)fill('rgba(92,112,84,.16)',x,j*h,w,h);ink(.34,.9);line(x,j*h,x,(j+1)*h);fill('rgba(255,252,240,.3)',x+.8,j*h+.9,w-1.6,.8)}
      }
      // Broken mortar at the ends of stones, pale chips along the top.
      for(let j=0;j<rows;j++)for(let i=0;i<10;i++){
        const x=w*(i+(j%2)*.5),y=j*h,chip=1+r()*3;
        if(r()<.4){ink(.42,1.2);line(x,y+chip,x+chip,y)}
        if(r()<.12){ink(.35,.92);line(x+9,y,x+12,y+5);line(x+12,y+5,x+11,y+7)}
        for(let m=0;m<5;m++)fill(m%2?'#342f292e':'#ffffe846',x+r()*w,y+r()*h,.5+r()*2,.45+r()*.7);
      }
    }else{
      // Rammed earth keeps the lines of its boards and the holes of its beams.
      for(let j=0;j<24;j++){ink(.1+.17*r(),.7+r()*1.1);const y=j*n/24;g.beginPath();g.moveTo(0,y);for(let x=32;x<=n;x+=32)g.lineTo(x,y+(x===n?0:(r()-.5)*2.4));g.stroke()}
      for(let j=0;j<4;j++)for(let i=0;i<5;i++){fill('rgba(50,34,26,.46)',i*51.2+(j%2?28:5),j*64+22,3.4,3.4)}for(let i=0;i<260;i++){fill(r()>.5?'rgba(60,40,28,.2)':'rgba(255,240,214,.26)',r()*n,r()*n,1+r()*1.6,1+r())}
      for(let i=0;i<40;i++){ink(.05+.1*r(),1);const x=r()*n,y=r()*n;line(x,y,x+(r()-.5)*8,min(n,y+10+r()*40))}
    }
  }
  if(kind==='brick'||kind==='earth'){
    // Spalling, hairline cracks and remnants of older limewash.
    for(let j=0;j<9;j++){
      let x=r()*n,y=r()*n;
      const dx=(r()-.5)*3;
      for(let i=0;i<18;i++){
        const u=x+dx+4*r()-2,v=y+r()*3;
        ink(.21+.22*r(),.54+.62*(1-i/18));line(x,y,u,v);
        if(r()<.18)line(x,y,x-dx*3,y+r()*7);
        x=u;y=v;
      }
    }
    for(let i=0;i<155;i++){
      const x=r()*n,y=r()*n,col=r()<.4?'#faf6df56':'#42372232';
      for(let j=0;j<9;j++)fill(col,x+r()*6,y+r()*9,.4+r()*1.8,.4+r()*2.5);
    }
  }
  if(kind==='brick'||kind==='earth'){
    // Larger breaks and old repairs follow the mortar beds in brick, but
    // branches of erosion cut across layers of packed earth.
    const rock=kind==='brick',row=n/(rock?22:24),ash=rock?'#463a31':'#674329';
    for(let i=0;i<5;i++){
      const start=2+floor(r()*13),steps=3+floor(r()*4);
      let x=36+174*r(),y=row*start;
      const trace=[];
      for(let j=0;j<steps;j++){
        const sign=r()<.5?-1:1;
        const X=rock?(floor(x/25.6)+((start+j)%2)*.5)*25.6:x+sign*r()*9;
        trace.push([x,y],[X,y+.7*r()],[X+sign*2,y+row*.41],[X+sign*r(),y+row]);
        x=X+sign*(rock?12.8:2)*r();y+=row;
      }
      for(const [offset,color,w] of [[1.4,'#ffefd69c',1.4],[0,ash+'76',2.1],[-.2,ash+'ce',.95]]){
        g.strokeStyle=color;g.lineWidth=w;g.beginPath();for(const [u,v] of trace)g.lineTo(u+offset,v);g.stroke();
      }
    }
    for(let j=0;j<15;j++){
      const x=r()*n,y=r()*n,a=5+18*r(),b=a*(rock?.34:.78);
      g.beginPath();
      for(let i=0;i<22;i++){const t=i*2*PI/22,d=.53+.61*r();g.lineTo(x+a*d*cos(t),y+b*d*sin(t))}
      g.closePath();g.fillStyle=ash+'49';g.fill();g.lineWidth=.9;g.strokeStyle=ash+'5b';g.stroke();
    }
  }
  if(kind==='thatch'){fill('#efe6cf');wash(20,.24);for(let i=0;i<900;i++){ink(.06+.2*r(),.8+r());const x=r()*n,y=r()*n,l=12+22*r();for(const dy of [0,-n])line(x,y+dy,x+(r()-.5)*5,y+dy+l)}for(let j=0;j<3;j++){ink(.28,3);line(0,j*85+12,n,j*85+12)}}
  if(kind==='bay'){
    const {post='#6d4a35',wall='#e8ddc4',beam='#5a4030',frame='#4d3728',glow='#d9b877'}=look||{};
    fill(wall);wash(26,.16);
    fill(beam,0,0,n,32);fill('rgba(255,236,190,.28)',0,3,n,3);fill('rgba(20,12,10,.45)',0,32,n,9);
    // painted beam: cloud scrolls between gilt lines
    fill('#2f5a5c',34,7,n-68,19);g.strokeStyle='#e6c479';g.lineWidth=1.6;g.strokeRect(34,7,n-68,19);for(let i=0;i<7;i++){const x=48+i*26.6;g.beginPath();g.arc(x,17,5,PI*.9,PI*2.3);g.arc(x+9,15,3.4,PI,PI*2.4);g.stroke()}fill('#b0402e',118,6,20,21);g.strokeRect(118,6,20,21);
    for(let i=0;i<5;i++){const x=i*51.2+25.6;fill(post,x-5,56,10,6);fill(beam,x-10,50,20,6);fill(post,x-15,44,30,6);fill('#d9b46a',x-15,44,5,4);fill('#d9b46a',x+10,44,5,4);fill(beam,x-20,38,40,6)}
    fill(beam,0,194,n,62);fill('rgba(255,240,205,.2)',0,198,n,3);for(let i=0;i<4;i++){const x=20+i*55;fill('rgba(20,10,8,.34)',x,208,50,38);fill('rgba(255,226,180,.16)',x+4,212,42,30);ink(.5,1.4);g.strokeRect(x+4,212,42,30)}
    fill(frame,44,68,168,124);fill('rgba(255,230,190,.3)',46,70,164,2.4);
    for(const x of [51,131]){const h=g.createLinearGradient(0,76,0,186);h.addColorStop(0,'#4d433a');h.addColorStop(.22,'#93806a');h.addColorStop(.82,'#d2bf9e');h.addColorStop(1,'#907e68');fill(h,x,76,74,110);g.strokeStyle=frame;g.lineWidth=2.2;for(let i=1;i<7;i++)line(x+i*10.6,76,x+i*10.6,186);for(let i=1;i<10;i++)line(x,76+i*11,x+74,76+i*11);g.lineWidth=3.4;g.strokeRect(x+21,98,32,44);g.fillStyle='#95826b';g.fillRect(x+23,100,28,40);g.lineWidth=1.8;g.beginPath();g.moveTo(x+37,100);g.lineTo(x+51,120);g.lineTo(x+37,140);g.lineTo(x+23,120);g.closePath();g.stroke()}
    fill('#c79a4a',122,124,4,16);fill('#c79a4a',130,124,4,16);
    for(const x of [-15,n-15]){const h=g.createLinearGradient(x,0,x+30,0);h.addColorStop(0,'rgba(20,10,8,.3)');h.addColorStop(.3,'rgba(255,235,205,.28)');h.addColorStop(.6,'rgba(255,235,205,0)');h.addColorStop(1,'rgba(20,10,8,.42)');fill(post,x,26,30,n);fill(h,x,26,30,n);fill('#d2a95a',x,34,30,4);fill('#8b8478',x-2,238,34,18)}
  }
  if(kind==='lantern'){
    fill('#ecdbbf');wash(18,.18);
    for(let j=0;j<20;j++){
      const y=j*n/20;
      fill('rgba(69,32,19,.42)',0,y,n,1.75);
      fill('rgba(255,244,214,.55)',0,y+2,n,1.6);
    }
    for(let j=0;j<12;j++)fill('rgba(78,45,22,.32)',j*n/12,0,1.6,n);
    for(let i=0;i<640;i++){
      const x=r()*n,y=r()*n;ink(.05+.15*r(),.45);line(x,y,x+1,y+5*r());
    }
  }
  if(kind==='plank'){
    fill('#645244');
    for(let i=0;i<8;i++){
      const x=i*32,age=r(),knot=12+r()*9,at=45+r()*159;
      fill(['#c6bba6','#f0ddbf','#d4c6ac','#b6b4a6','#dec9aa'][floor(5*age)],x+1.2,0,30.1,n);
      fill('#fcf6d974',x+1.4,0,1.2,n);
      // Knots push growth rings aside, with checking from the board ends.
      for(let j=0;j<32;j++){
        const dx=j-knot;ink(.04+.18*r(),.35+.9*r());g.beginPath();
        for(let y=0;y<=n;y+=3){
          const d=dx*dx+(y-at)**2*.073;
          const v=x+j+dx*1.7*Math.exp(-d*.034)+.92*sin(y*.065+i*5)+.33*sin(y*.11+i*4+j);
          g.lineTo(v,y);
        }
        g.stroke();
      }
      ink(.45,1.1);g.beginPath();g.ellipse(x+knot,at,1.5,5.3,.08,0,PI*2);g.stroke();
      for(let j=0;j<5;j++){
        const a=x+3+r()*25,y=r()>.5?0:n;ink(.2+.25*r(),.54+r());
        g.beginPath();g.moveTo(a,y);g.lineTo(a+1,y*.92+10);g.lineTo(a-.6,y*.8+25);g.stroke();
      }
      for(const y of [19,n-19]){
        fill('#46393165',x+13,y-2,6,6);fill('#352f29',x+14,y-2,4,4);fill('#cab08b',x+14,y-2,3,.8);
      }
    }
    wash(40,.21);
  }
  if(kind==='bay'){
    // Worn plaster, soot on the beam ends, flakes where wood meets lime.
    wash(26,.22);
    for(let i=0;i<540;i++){
      const x=r()*n,y=r()*n;
      const trim=x<20||x>236||y<32||y>196;
      if(!trim&&x>43&&x<211)continue;
      fill(trim?'#bea57c75':'#49392950',x,y,.24+2.1*r(),.46+4.1*r());
    }
  }
  if(kind==='bay'||kind==='plank'){
    for(let i=0;i<115;i++){
      const x=r()*n,y=r()*n;
      ink(.06+r()*.18,.5+.6*r());line(x,y,x+r()-.5,y+2+20*r());
    }
  }
  if(kind==='plank'){
    // Stained fastenings, long checks and pale splintered grain in the worn deck.
    for(let j=0;j<8;j++){
      const x=32*j,age=r();
      fill(age>.7?'#c3b09a38':'#53382432',x,0,32,n);
      for(const y of [23,233]){
        const X=x+10+9*r();
        const stain=g.createRadialGradient(X,y,1,X,y,12);
        stain.addColorStop(0,'#321b11e6');stain.addColorStop(.42,'#71361883');stain.addColorStop(1,'#733f1400');
        fill(stain,X-12,y-12,24,24);
        fill('#2c2420',X-2,y-1.5,4,3);fill('#afa087',X-1.5,y-1,3,.65);
        let u=X,v=y;
        for(let a=0;a<9;a++){
          const k=u+(r()-.5)*3,j=v+(y===23?1:-1)*r()*12;
          g.lineWidth=1.4-a*.11;g.strokeStyle='#291d18b5';line(u,v,k,j);
          g.strokeStyle='#ffe1b278';line(u+1.3,v,k+1.3,j);u=k;v=j;
        }
      }
    }
  }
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
