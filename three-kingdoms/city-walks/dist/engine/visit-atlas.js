// The visitor's folding street plan. All coordinates come from the open city.
(function(W,T){
'use strict';
const R=W.walkRoutes;
const {atan2,max,min,hypot,round}=Math;
const ink='#283b38',red='#992b1b',paper='#fff3d5';
// Widen the alleys on paper and lead the numbered seals away from the roads.
// The little dot at the end of each leader is the actual arrival point.
function plan(s,m,ids,dst,points){
  const river=s.id==='xiangyang',dx=river?5.65:4.9,dz=river?10.1:6.95;
  const X=x=>round(80+x*dx),Y=z=>round((river?143:153)+z*dz);
  const line=l=>l.map(([x,z])=>X(x)+','+Y(z)).join(' ');
  const pins=river?{
    local:[125,268],magistrate:[122,310],ladder:[29,246],partyA:[119,230],second:[37,199],
    shop:[26,147],traveler:[125,169],partyB:[112,125],table:[113,77],instrument:[37,70]
  }:{
    local:[119,193],magistrate:[121,315],ladder:[29,300],partyA:[119,274],second:[44,245],
    shop:[31,201],traveler:[135,228],partyB:[115,156],table:[40,81],instrument:[123,79]
  };
  const house=(x,z,k)=>`<g transform="translate(${X(x)} ${Y(z)}) scale(${k})">
    <path fill="#963b24" d="M-10 0H10V8H-10Z"/><path fill="${paper}" d="M-2 8V2H2V8"/>
    <path fill="${ink}" d="M-16 -3Q-9 -1 -5 -8H5Q10 -1 16 -3L13 1H-13Z"/>
    <path stroke="#ebbe76" d="M-9 -2H10"/></g>`;
  let art=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 350" aria-hidden="true" font-family="system-ui" text-anchor="middle">
    <path d="M0 25L16 9L26 16L42 3L59 20L69 15L89 28H0" fill="#687e6d" opacity=".44"/>
    <path d="M0 23L14 16L28 26L48 12L61 21L82 15L100 29H0" fill="#446862" opacity=".38"/>
    <path d="M141 6L135 23L141 19L147 23Z" fill="${ink}"/><text x="124" y="20" font-size="13" fill="${ink}">N</text>
    <polygon points="${line(s.wall)}" fill="#dec79f" stroke="#6d5744" stroke-width="5" stroke-linejoin="round"/>
    <polygon points="${line(s.wall)}" fill="none" stroke="#fce6b6" stroke-width="1.6" stroke-dasharray="3 2"/>`;
  for(const q of s.waters){
    if(q.river&&!river)continue;
    art+=`<polyline points="${line(q.line)}" fill="none" stroke="#619593" stroke-width="${min(19,q.w*dx)}" stroke-linejoin="round" opacity=".65"/>`;
  }
  for(const q of s.streets)art+=`<polyline points="${line(q.line)}" fill="none" stroke="${paper}" stroke-width="${q.w*dx}" stroke-linejoin="round"/>`;
  if(!river)art+='<path d="M48 38H112V140H48Z" fill="#c59468" stroke="#664132" stroke-width="2"/><path d="M80 142V85M57 106H103" stroke="#fce5bc" stroke-width="9"/>';
  else art+='<path d="M55 55H96V117H55Z" stroke="#6b5741" fill="#ba936b"/><path d="M76 116V81" stroke="#fce5bc" stroke-width="7"/>';
  for(const g of s.gates)art+=house(g.x,g.z,g.main?.79:.35);
  art+=house(s.hallAt[0],s.hallAt[2],river?.9:1.36)+house(s.shopDoor.insideX,s.shopDoor.insideZ,.48);
  const way=line([m,...points].map(p=>[p.x,p.z]));
  art+=`<polyline points="${way}" stroke="${red}" fill="none" stroke-linejoin="round" stroke-width="2.6" stroke-dasharray="4 2"/>`;
  ids.forEach((id,i)=>{
    const [x,y]=pins[id],p=s.visits.targets[id],color=p===dst?red:ink;
    art+=`<path d="M${x} ${y}L${X(p.x)} ${Y(p.z)}" stroke="${color}" stroke-width="1.2"/>
      <circle cx="${X(p.x)}" cy="${Y(p.z)}" r="2.5" fill="${color}"/>
      <g data-stop="${i}" transform="translate(${x} ${y})"><circle r="18" fill="transparent"/>${p===dst?'<circle r="15" fill="'+paper+'" stroke="'+red+'" stroke-width="2"/>':''}
      <circle r="12" fill="${color}"/><text y="5.1" fill="${paper}" font-size="15" font-weight="700">${i+1}</text></g>`;
  });
  if(river){
    const y=Y(s.visits.gift.z);
    art+=`<g data-landing="" transform="translate(0 ${y})">
      <path d="M49 0H80" stroke="#fff9df" stroke-width="5"/><path d="M49 0H80" stroke="#006940" stroke-width="2"/>
      <circle cx="64" r="10" fill="#006940" stroke="white" stroke-width="1.8"/>
      <path d="M58-1H70M59 2H69M60-5V5M68-5V5" stroke="white" stroke-width="1.7"/>
      <rect x="6" y="-13" width="46" height="26" rx="5" fill="#ae271d" stroke="#fff8dd" stroke-width="2"/>
      <text x="29" y="4.5" font-size="13" font-weight="bold" fill="white">Ferry</text></g>`;
  }
  const pointer='<path d="M0 -10L7 7L0 4L-7 7Z" fill="#0b686b" stroke="white" stroke-width="2" stroke-linejoin="round"/>';
  return art+`<g transform="translate(${max(8,min(152,X(m.x)))} ${max(11,min(323,Y(m.z)))}) rotate(${m.yaw*180/Math.PI})">${pointer}</g>
    <g transform="translate(53 338)">${pointer}<text x="28" y="4" font-size="13" fill="${ink}" font-weight="700">You</text></g></svg>`;
}
W.streetAtlas=function({drawing,buttons,s,m,ids,dst,points,mode,select,landing}){
  buttons.classList.add('stops');
  const chart=document.createElement('div');
  chart.className='atlas';chart.innerHTML=plan(s,m,ids,dst,points);buttons.append(chart);
  // The list remains the full-size keyboard and screen reader control.
  chart.onclick=e=>{
    if(landing&&e.target.closest('[data-landing]'))return landing(mode===1);
    const seal=e.target.closest('[data-stop]');
    if(seal)buttons.children[Number(seal.dataset.stop)].click();
  };
  ids.forEach((id,i)=>{
    const b=buttons.children[i];
    b.dataset.no=i+1;b.setAttribute('aria-label',b.textContent);
    if(id===dst.role)b.setAttribute('aria-current','step');
  });
  const row=document.createElement('div');row.className='travel';
  const modes=['Guide me','Walk myself'].map((label,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.onclick=()=>change(i);row.append(b);return b;
  });
  const note=document.createElement('div');note.className='hint';note.setAttribute('role','status');
  function change(i){
    select(i);modes.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    note.textContent=i?'Choose a stop. Follow the marks on foot.':'Choose a stop. Steer to take over.';
  }
  change(mode);drawing.append(row);drawing.append(note);
};

// One batch, created only when someone chooses to follow a trail on foot.
// Keep depth testing on so the marks never show through a building.
function makeMarks(s){
  const c=W.kitArt.canvas(96),ctx=c.getContext('2d');
  ctx.beginPath();ctx.moveTo(11,61);ctx.lineTo(48,21);ctx.lineTo(85,61);
  ctx.lineJoin='round';ctx.lineCap='round';
  for(const [color,size] of [[ink,21],['#ffe599',12]]){
    ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();
  }
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(.144,.215),mat,12);
  mesh.name='Walking trail';mesh.frustumCulled=false;mesh.visible=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  s.town.add(mesh);return mesh;
}
const dot=new T.Object3D();
function draw(mesh,towns,s,m,points){
  let start=m,foot=m.foot,i=0,run=0;
  // Space the arrows backwards from each bend to keep them planted. Walk
  // the intervening steps at foot height, including the bridge and dais.
  for(const p of points){
    const d=R.gap(start,p);
    if(d<.01)continue;
    const dx=(p.x-start.x)/d,dz=(p.z-start.z)/d;
    const yaw=-atan2(dx,-dz);
    let at=0;
    for(let t=d-.12-Math.floor((d-.12)/.39)*.39;t<=d;t+=.39){
      if(run+t<.33||t<.06)continue;
      while(at<t){
        at=min(t,at+.055);
        foot=W.groundAt(towns,s,start.x+dx*at,start.z+dz*at,foot);
      }
      const x=start.x+dx*t,z=start.z+dz*t;
      // Follow the camber of the timber deck, including the far slope.
      const slope=towns.deck(s,x,z)>0?atan2(towns.deck(s,x+.05*dx,z+.05*dz)-towns.deck(s,x-.05*dx,z-.05*dz),.1):0;
      dot.rotation.set(-Math.PI/2+max(-.3,min(.3,slope)),yaw,0,'YXZ');
      dot.position.set(x,foot+.022,z);dot.updateMatrix();
      mesh.setMatrixAt(i++,dot.matrix);
      if(i===12)break;
    }
    if(i===12)break;
    run+=d;start=p;
  }
  mesh.count=i;mesh.visible=i>0;mesh.instanceMatrix.needsUpdate=true;
}
W.walkTrail=function(towns,s,m,to,history,points,marked=true){
  const mesh=marked?(s.marks??=makeMarks(s)):null;
  const loc=()=>({x:m.x,z:m.z});
  let origin=loc(),last=null;
  return {
    to,get points(){return points},
    hide(){if(mesh)mesh.visible=false;last=null},
    update(){
      if(last&&R.gap(last,m)<.085&&R.gap(m,points[0])>.11)return true;
      last=loc();
      while(points.length>1&&R.gap(m,points[0])<.11)origin=points.shift();
      const first=points[0],dx=first.x-origin.x,dz=first.z-origin.z;
      const t=max(0,min(1,((m.x-origin.x)*dx+(m.z-origin.z)*dz)/max(.0001,dx*dx+dz*dz)));
      if(hypot(m.x-origin.x-t*dx,m.z-origin.z-t*dz)>.19){
        const route=R.route(towns,m,s.visits,to,history);
        if(!route)return false;
        origin=last;points=route;
      }
      if(mesh)draw(mesh,towns,s,m,points);return true;
    }
  };
};
})(window.WARFARE,window.THREE);
