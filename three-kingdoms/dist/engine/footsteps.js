// Walking through a built city at eye level. The left thumb moves, the right
// one looks. Walls, furniture and water stop you, low steps lift you.
(function(W){
'use strict';
const M=W.Map3D.prototype,{min,max,hypot,sin,cos,exp,floor,ceil,abs,PI}=Math,clamp=(x,a,b)=>max(a,min(b,x));
const TALL=.163,STEP=.078,GIRTH=.042;

M.enterWalk=function(){
  const s=this.cities?.who;if(!s?.cells||this.close<.6)return false;if(this.me&&this.walkTo)return true;
  const [x,z]=s.arrive.start,foot=ground(this.cities,s,x,z,.05);
  this.me={s,x,z,foot,y:foot,yaw:0,pitch:.03,toYaw:0,toPitch:.03,vx:0,vz:0,run:0,far:0};this.stick={x:0,y:0};this.held=new Set();
  this.goal=null;this.press=0;this.walkTo=1;this.draw();return true;
};
M.leaveWalk=function(){if(!this.me)return;this.walkTo=0;this.stick.x=this.stick.y=0;this.held.clear();this.press=0;this.draw();};
M.turnHead=function(dx,dy){const me=this.me;if(!me)return;me.toYaw+=dx*.0052;me.toPitch=clamp(me.toPitch-dy*.0042,-.85,.95);this.draw();};
// Where the walker's eyes are, and what they look at, in map units.
M.sight=function(){const me=this.me,s=me.s,c=cos(me.pitch),bob=this.reduce?0:.0022*abs(sin(me.far/.16*PI))*min(1,hypot(me.vx,me.vz)*2.4),e=[s.p.x+me.x,me.y+TALL+bob,s.p.y+me.z];return {eye:e,look:[e[0]+sin(me.yaw)*c,e[1]+sin(me.pitch),e[2]-cos(me.yaw)*c]};};

function around(s,x,z,fn){const seen=new Set();for(const a of [-.07,.07])for(const b of [-.07,.07]){const k=floor(x+a)*1000+floor(z+b);if(seen.has(k))continue;seen.add(k);for(const i of s.cells.get(k)||[])fn(s.hard[i]);}}
// The floor under a spot: earth, a bridge, or anything low enough to step on.
function ground(c,s,x,z,foot){
  const deck=c.deck(s,x,z);let y=c.floor?c.floor(s,x,z):.05+max(deck,s.rise(x,z)),dry=deck>0;
  around(s,x,z,h=>{if(h[7]>foot+STEP||h[7]<=y)return;const dx=x-h[0],dz=z-h[1];if(abs(dx*h[4]-dz*h[5])<=h[2]+.012&&abs(dx*h[5]+dz*h[4])<=h[3]+.012){y=h[7];dry=true;}});
  ground.dry=dry;return y;
}
W.groundAt=ground;
function settle(s,p,foot){
  for(let n=0;n<4;n++){let hit=false;
    around(s,p.x,p.z,h=>{
      if(h[7]<=foot+STEP||h[6]>=foot+.15)return;
      const dx=p.x-h[0],dz=p.z-h[1],u=dx*h[4]-dz*h[5],v=dx*h[5]+dz*h[4],a=u-clamp(u,-h[2],h[2]),b=v-clamp(v,-h[3],h[3]),d=hypot(a,b);let U=0,V=0;
      if(d>=GIRTH)return;
      if(d>1e-6){const k=(GIRTH-d)/d+1e-4;U=a*k;V=b*k;}
      else if(h[2]-abs(u)<h[3]-abs(v))U=(h[2]-abs(u)+GIRTH)*(u<0?-1:1);else V=(h[3]-abs(v)+GIRTH)*(v<0?-1:1);
      p.x+=U*h[4]+V*h[5];p.z+=V*h[4]-U*h[5];hit=true;
    });if(!hit)break;}
  return p;
}
M.stride=function(dt){
  const me=this.me,s=me.s,c=this.cities,k=this.held,q=1-exp(-dt*26);dt=min(dt,.06);
  // The arrow keys turn your head, the letters move your feet.
  const turn=(k.has('lookRight')?1:0)-(k.has('lookLeft')?1:0),tip=(k.has('lookUp')?1:0)-(k.has('lookDown')?1:0);
  me.spin=(me.spin||0)+(turn-(me.spin||0))*(1-exp(-dt*12));me.nod=(me.nod||0)+(tip-(me.nod||0))*(1-exp(-dt*12));if(!turn&&abs(me.spin)<.01)me.spin=0;if(!tip&&abs(me.nod)<.01)me.nod=0;
  me.toYaw+=me.spin*dt*1.9;me.toPitch=clamp(me.toPitch+me.nod*dt*1.1,-.85,.95);
  me.yaw+=(me.toYaw-me.yaw)*q;me.pitch+=(me.toPitch-me.pitch)*q;
  let x=this.stick.x+(k.has('right')?1:0)-(k.has('left')?1:0),y=this.stick.y+(k.has('up')?1:0)-(k.has('down')?1:0);const n=hypot(x,y),go=min(1,n);if(n>1){x/=n;y/=n;}
  if(!this.walkTo)x=y=0;
  // A firm push for a moment turns the walk into a run.
  me.run=go>.9?min(1,me.run+dt/.9):max(0,me.run-dt*3);
  const pace=.5+.68*me.run,f=sin(me.yaw),g=-cos(me.yaw),vx=(f*y-g*x)*pace,vz=(g*y+f*x)*pace,e=1-exp(-dt*9);
  me.vx+=(vx-me.vx)*e;me.vz+=(vz-me.vz)*e;
  const len=hypot(me.vx,me.vz)*dt;me.moving=len>1e-5||me.spin||me.nod||turn||tip||abs(me.toYaw-me.yaw)>.0006||abs(me.toPitch-me.pitch)>.0006||abs(me.y-me.foot)>.0004;
  if(len>1e-6){
    const m=ceil(len/.02),sx=me.vx*dt/m,sz=me.vz*dt/m;
    const fits=(a,b)=>{const p=settle(s,{x:a,z:b},me.foot),y=ground(c,s,p.x,p.z,me.foot);if(!ground.dry&&s.wet(p.x,p.z,-.06)||hypot(p.x,p.z)>43||y>me.foot+.16)return false;me.x=p.x;me.z=p.z;me.foot=y;return true;};
    const ax=me.x,az=me.z;for(let i=0;i<m;i++)if(!fits(me.x+sx,me.z+sz)&&!fits(me.x+sx,me.z)&&!fits(me.x,me.z+sz))break;
    const real=hypot(me.x-ax,me.z-az);me.far+=real;
    if(real<len*.5){me.vx=(me.x-ax)/dt;me.vz=(me.z-az)/dt;}                 // slide along a wall, do not push into it
  }
  me.y+=(me.foot-me.y)*(1-exp(-dt*13));
};

/* ---- thumbs ---- */
W.thumbs=function(wrap,map,tap){
  const box=document.createElement('div');box.id='thumbs';box.hidden=true;box.setAttribute('aria-hidden','true');
  box.innerHTML='<div class="stick"><i></i></div><div class="look"><svg viewBox="0 0 48 48"><path d="M24 7v34M7 24h34M24 7l-5 6M24 7l5 6M24 41l-5-6M24 41l5-6M7 24l6-5M7 24l6 5M41 24l-6-5M41 24l-6 5"/></svg></div><p class="hintMove"></p><p class="hintLook"></p>';
  wrap.append(box);const stick=box.firstChild,nub=stick.firstChild,R=52;let left=null,right=null;
  const home=()=>{stick.style.left=stick.style.top='';nub.style.transform='';stick.classList.remove('held')};
  const api={
    get on(){const m=map();return !!(m?.me&&m.walkTo)},
    show(on){if(box.hidden===!on)return;box.hidden=!on;left=right=null;home();if(!on){const m=map();if(m?.stick)m.stick.x=m.stick.y=0;}if(on){const ko=W.ui==='ko';const keys=matchMedia('(hover:hover) and (pointer:fine)').matches;box.classList.toggle('keys',keys);box.querySelector('.hintMove').innerHTML=(ko?'걷기':'Move')+(keys?'<kbd>W A S D</kbd>':'');box.querySelector('.hintLook').innerHTML=(ko?'둘러보기':'Look around')+(keys?'<kbd>← ↑ ↓ →</kbd>':'');if(!api.met){api.met=true;box.classList.remove('moved','looked')}}},
    down(e){
      const r=wrap.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,mouse=e.pointerType==='mouse';
      if(!left&&!mouse&&x<r.width*.48){left={id:e.pointerId,x,y,sx:x,sy:y,t:performance.now(),far:0};stick.style.left=x+'px';stick.style.top=y+'px';stick.classList.add('held')}
      else if(!right)right={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),far:0,sx:x,sy:y};
    },
    move(e){
      const m=map();if(!m?.me)return;
      if(left?.id===e.pointerId){const r=wrap.getBoundingClientRect();let x=e.clientX-r.left-left.x,y=e.clientY-r.top-left.y;const d=hypot(x,y);left.far=max(left.far,d);if(d>R){const k=(d-R)/d;left.x+=x*k;left.y+=y*k;x*=R/d;y*=R/d;stick.style.left=left.x+'px';stick.style.top=left.y+'px'}
        nub.style.transform='translate('+x+'px,'+y+'px)';const q=min(1,d/R),t=q<.14?0:(q-.14)/.86,a=d||1;m.stick.x=x/min(R,a)*t;m.stick.y=-y/min(R,a)*t;if(t>.3)box.classList.add('moved');m.draw()}
      else if(right?.id===e.pointerId){const dx=e.clientX-right.x,dy=e.clientY-right.y;right.x=e.clientX;right.y=e.clientY;right.far+=hypot(dx,dy);m.turnHead(dx,dy);if(right.far>50)box.classList.add('looked')}
    },
    up(e){
      const m=map(),q=left?.id===e.pointerId?left:right?.id===e.pointerId?right:null;if(!q)return;
      if(q===left){left=null;home();if(m?.stick)m.stick.x=m.stick.y=0;m?.draw()}else right=null;
      if(e.type==='pointerup'&&q.far<9&&performance.now()-q.t<320)tap(q.sx,q.sy);
    },
    key(code,down){const name={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowUp:'lookUp',ArrowDown:'lookDown',ArrowLeft:'lookLeft',ArrowRight:'lookRight'}[code],m=map();if(!name||!m?.held)return false;down?m.held.add(name):m.held.delete(name);if(down)box.classList.add(name.startsWith('look')?'looked':'moved');m.draw();return true}
  };
  return api;
};
})(window.WARFARE);
