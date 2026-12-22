/* Third battlefield. Units use the same joint rigs, armour and light as the duel. */
(function(W,T){
'use strict';
W.bridgeStage=function(f,{equipment,pose,put,rider,rand,vec,texture,CLOTH,METAL,PLATE,black,trim,iron}){
 const {sin,cos,PI,max,min}=Math,sc=f.scene,cam=f.cam,[home,away]=f.armies;
 f.riverPlate=true;
 for(const a of [home,away])f.mounts(a,false);
 const plank=0x96867b,wood=0x4c4744;
 const mesh=new T.Mesh(equipment(({box,tube,ball})=>{
   for(let j=-23;j<=44;j++){
     const x=.42*j;
     box(CLOTH,j%5?plank:0x88796b,x,-.097+rand(j+56)*.016,0,.413,.16,6.85+rand(j)*.13,0,(rand(j)-.5)*.003);
     for(const z of [-2.78,2.78])tube(METAL,black,x,-.005,z,.038,.038,.024,7);
     for(let k=0;k<6;k++){
       const z=rand(55*j+k)*5.5-2.75;
       box(CLOTH,k%2?0x655851:0xc7c2bf,x+.32*(rand(j*k+12)-.5),-.008,z,.009,.008,.18+rand(j+13*k)*1.08,0,.014*sin(k+j));
     }
   }
   for(const a of [-1,1]){
    const z=a*3.2;
    for(let j=-4;j<=8;j++){
     const x=j*2.25;
     box(CLOTH,wood,x,-1.66,z,.209,5.34,.21);
     box(CLOTH,wood,x+1,-1.6,z,.15,2.74,.16,0,0,-.78);
     tube(METAL,iron,x,.99,z,.16,.171,.166,8);
     tube(METAL,trim,x,1.101,z,.085,.171,.079,8);
     for(let i=0;i<3;i++)tube(CLOTH,0x978a79,x,.59+i*.045,z,.165,.165,.038,7);
     for(let k=1;k<5;k++)box(CLOTH,wood,x+k*.45,.31,z,.063,.617,.065);
     if(j%2===0){box(CLOTH,wood,x,-.26,0,.24,.31,7.64);}
    }
    for(const h of [.19,.79])box(CLOTH,wood,4.3,h,z,29,.128,.155);
    box(CLOTH,0xae9c85,4.3,.855,z,29,.027,.151);
    for(let j=0;j<31;j++){
     const r=.34+.26*rand(j*17);
     box(CLOTH,j%3?0xe2d9ce:black,2.24,.006,(j-15)*.19,.101,.015,.154);
     if(j<10)ball(CLOTH,wood,18+rand(j)*3,-.3,a*(5+j*1.32),2.4,1.1+r,1.7);
    }
   }
   box(CLOTH,plank,22,-.36,0,7.2,.66,44);
 }),f.lit);
 mesh.castShadow=mesh.receiveShadow=true;sc.add(mesh);
 const water=new T.Mesh(new T.PlaneGeometry(96,142).rotateX(-PI/2),
   new T.ShaderMaterial({uniforms:{clock:{value:0}},vertexShader:'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float clock;
     void main(){float u=v.y+clock*1.63;
       float trace=sin(u*8.+sin(3.4*v.x+clock)+1.2*sin(v.x-u*4.))+cos(u*10.5+v.x*2.+1.4*sin(u*2.+clock));
       float w=.206+.054*trace+.073*sin(v.y*.8+v.x*1.55)+.6*smoothstep(1.59,1.93,trace);
       gl_FragColor=vec4(vec3(mix(w,.90,smoothstep(12.,37.,length(v)))),1.);}`}));
 water.position.y=-2.1;sc.add(water);
 const p={mounted:true,x:0,z:0,yaw:0,run:0,step:0,wind:0,guard:0,stun:0,cut:0,dodge:0,follow:0};
 const q={...p,x:9,yaw:PI,z:1.9};const army={actors:[p,q]};
 const duel={arena:army,move:['',''],impact:0};
 f.roam=army;f.cineInk=new T.Vector4();
 const hoop=new T.Mesh(new T.RingGeometry(.91,1,68),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,opacity:1,depthWrite:false}));
 hoop.rotation.x=-PI/2;sc.add(hoop);
 const light=new T.Mesh(new T.PlaneGeometry(1.62,2.04),new T.MeshBasicMaterial({color:0xeafcfe,transparent:true,opacity:.35,depthWrite:false}));
 light.rotation.x=-PI/2;sc.add(light);
 const xyz=vec();
 f.projectPoint=(x,y,z)=>{
   xyz.set(x,y,z).project(cam);
   return [(xyz.x+1)/2,(1-xyz.y)/2];
 };
 f.spanFrame=(g,t)=>{
   for(const m of f.instances)m.count=0;
   for(const line of f.trails||[])line.visible=false;
   const portrait=cam.aspect<1.02,blast=g.echo/.85,shake=f.reduced?0:blast;
   const pull=portrait?max(6.9,5.65/cam.aspect):max(5.65,8.65/cam.aspect);
   cam.fov=portrait?59:46;
   cam.position.set(-pull-.42*shake,portrait?4.84:4.27,.16*g.z+.048*shake*sin(48*t));
   cam.lookAt(4.6,portrait?.72:.31,.106*g.z);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   water.material.uniforms.clock.value=t;
   home.banners.forEach((wave,i)=>wave(t,[2.5,2.5,-6][i],i===0?-3.32:3.32,true));
   away.banners.forEach((wave,i)=>wave(t,16.2+i*1.51,i%2?2.96:-2.96,true));
   for(let i=0;i<10;i++){
     const a=away.units[i];a.x=17.65+rand(i)*3.31;a.z=(i%2?1:-1)*(1.45+rand(i+6)*2.32);
     a.yaw=-PI/2;a.stride=a.phase+t;pose(away.mesh,a,t,f.shade,false,.1);
   }
   p.z=g.z;p.yaw=g.turn*.33;p.step=g.steps;p.ride=g.mount.ride;
   p.run=min(1,Math.abs(g.turn));p.cut=g.swing;p.follow=g.swing*.5;
   p.guard=.34*blast;p.stun=blast*.61;p.bank=-g.turn*.38;
   p.special=g.swing?'sweep':null;p.motion=g.swing;
   const lead=g.list.find(o=>!o.back&&!o.escaped);
   q.x=lead?lead.x:10;q.z=lead?lead.lane*1.92:g.z;
   rider(home,0,duel,t,f);
   for(const line of f.trails||[])line.visible=true;
   for(const o of g.list){
     const u=away.units[10+o.id%16];
     u.x=o.x;u.z=o.lane*1.92+sin(4*t+o.id)*.044;
     u.yaw=-PI/2+(o.back?min(1,o.age*4)*PI:0);
     u.attack=!o.back&&o.x<3.4?.77:0;u.flinch=o.back?max(0,1-o.age*2.5):0;
     u.run=o.back?.92:1;u.tall=o.captain?1.16:1.02;u.stride=t*(o.captain?12:10)+o.id;
     u.sword=!!(o.id%3);u.tower=!!(o.id%2);
     if(o.captain){
       const captain={...q,x:u.x,z:u.z,run:1,strideMetres:o.back?4.1:3.88,step:2*PI*(16-u.x)/(o.back?4.1:3.88),yaw:o.back?PI*(1-min(1,o.age*3)):PI,stun:.47*u.flinch,cut:u.attack*.33};
       rider(away,1,{...duel,arena:{actors:[p,captain]}},t,f);
     }else pose(away.mesh,u,t,f.shade,false,0);
     if(!f.reduced&&o.x>3){
       const s=(t*2.4+o.id*.213)%1;
       put(f.dust,null,u.x+.4+s,.17+s*.31,u.z,0,-1.52,0,1.67*s,.86*s,1);
     }
   }
   light.position.set(1.13,.026,g.lane*1.92);
   hoop.visible=blast>0;hoop.position.set(0,.071,g.z);
   hoop.scale.setScalar(.66+(1-blast)*15);hoop.material.opacity=blast;
   f.cineInk.set(shake*.98,g.spark*2.2,0,0);
   if(g.spark>0)for(let k=0;k<21;k++){
     const r=(.51-g.spark)*(2.13+rand(k)*3.);
     put(f.spark,null,2.1+r*.69*cos(k),1.24+r*.74*sin(k),g.hitLane*1.92+r*sin(3*k),.27,k*.96,k,.028,.38*g.spark,.025);
   }
   if(!f.reduced)for(let i=0;i<28;i++){
     const u=(t*.33+rand(i)*1.7)%1;
     const sz=.81+u*3.9;
     put(f.dust,null,1.89+rand(i+2)*10,u*2.63-.66,(i%2?1:-1)*(3.3+rand(i*5)*1.84),0,-1.56,0,sz*1.54,sz,1);
   }
   for(const m of f.instances)m.instanceMatrix.needsUpdate=true;
   if(f.ink)f.ink.draw();else f.r.render(sc,cam);
 };
};
// Keep the same targets, collision line and clock if the browser loses WebGL.
W.drawBridgeFlat=function(view,g,clock){
 const {ctx:c,w,h}=view,span=Math.min(w,1.18*h),scale=x=>8/(8+x);
 view.projectPoint=(x,y,z)=>[.5+.154*span/w*z*scale(x),.249+(.517-y*.112)*scale(x)];
 const point=(x,y,z)=>{const a=view.projectPoint(x,y,z);return [w*a[0],h*a[1]];};
 function path(points,fill,stroke,line=1){
   c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
   if(fill){c.closePath();c.fillStyle=fill;c.fill();}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
 }
 const bank=W.surfaces.peaks;
 c.save();c.fillStyle='#e9e9e9';c.fillRect(0,0,w,h);
 if(bank.naturalWidth){const bw=Math.max(w,h*1.12);c.drawImage(bank,(w-bw)/2,0,bw,h*.56);}
 c.fillStyle='#777';c.fillRect(0,h*.441,w,h);
 for(let i=0;i<98;i++){
   const x=(i*.2367+.017*clock*(1+i%4))%1*w,y=(.445+.55*((i*451)%99)/99)*h;
   path([[x,y],[x+12+i%73,y]],null,i%4?'#444':'#f6f6f6',i%4?1:2);
 }
 for(let j=42;j>=-6;j--){
   const x=j*.43;
   path([point(x,0,-3.28),point(x,0,3.28),point(x+.43,0,3.28),point(x+.43,0,-3.28)],j%3?'#e9e7e4':'#d7d6d3','#4e4e4f');
   for(let k=0;k<4;k++){const z=2.5*Math.sin(8*j+5*k);path([point(x+.09*k,0,z),point(x+.09*k+.02,0,z+.6)],null,'#818181');}
 }
 for(const sign of [1,-1]){
   for(let i=9;i>=-1;i--){
     path([point(i*2,0,sign*3.12),point(i*2,.98,sign*3.12)],null,'#212126',7*scale(2*i));
     path([point(i*2,1,sign*3.12),point(i*2-2,1,sign*3.12)],null,'#18191a',4*scale(i*2));
   }
 }
 path([point(2.24,0,-3.12),point(2.24,0,3.12)],null,'#111',4);
 c.setLineDash([8,4]);path([point(2.24,0,-3.12),point(2.24,0,3.12)],null,'white',3);c.setLineDash([]);
 path([point(2.24,0,g.lane*1.92-.7),point(2.24,0,g.lane*1.92+.7),point(0,0,g.lane*1.92+.7),point(0,0,g.lane*1.92-.7)],'#75e1fb88');
 const hero={x:0,lane:g.z/1.92,hero:true};
 for(const o of [...g.list,hero].sort((a,b)=>b.x-a.x)){
   if(o.x< -2.6)continue;
   const [x,y]=point(o.x,0,o.lane*1.92),k=scale(o.x)*Math.min(.00059*h,.00066*span);
   const sign=o.hero?(g.z>0?-1:1):o.back?1:-1;
   if(o.hero||o.captain){
     W.caravan.horse(c,o.hero?0:1,x,y,k*1.08,o.hero?g.steps*.088:clock,sign,o.hero&&Math.abs(g.turn)<.065);
     if(o.hero)path([[x-28*k,y-172*k],[x+14*k,y-172*k],[x+62*k,y-166*k],[x-26*k,y-150*k]],'#72d7f1');
   }else{
     c.save();c.translate(x,y);c.scale(sign*k,k);
     const step=Math.sin(clock*13+o.id);
     for(const b of [-1,1])path([[0,-124],[b*41,-59],[b*72*step,-6]],null,'#252629',23);
     path([[-57,-214],[18,-219],[55,-96],[-48,-102]],'#383938','#121316',6);
     path([[-41,-211],[-28,-261],[16,-266],[47,-220]],'#1f2024','#eee',4);
     for(let i=0;i<6;i++)path([[-46,-204+16*i],[22,-211+16*i]],null,'#eee',2);
     path([[40,-12],[-67,-304]],null,'#121216',8);
     path([[-67,-304],[-92,-350],[-78,-298]],'white','#111',4);
     c.restore();
   }
 }
 if(g.echo>0){c.beginPath();c.ellipse(...point(0,0,g.z),span*(1-g.echo),h*.31*(1-g.echo),0,0,Math.PI*2);c.strokeStyle='#fff';c.lineWidth=6;c.stroke();}
 c.restore();
};
})(window.WARFARE,window.THREE);
