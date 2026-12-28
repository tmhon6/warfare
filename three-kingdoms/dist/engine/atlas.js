/* Aerial terrain, cached borders and live army positions. */
(function (W) {
  'use strict';
  let atlas, sea;
  const TAU = Math.PI * 2, ink = '#322a20', cream = '#fff0c6';
  function layer(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    return canvas.getContext('2d');
  }
  function line(c, path, colour, width) {
    c.strokeStyle = colour; c.lineWidth = width; c.stroke(path);
  }
  function disk(c, x, y, r, colour) {
    c.fillStyle = colour; c.beginPath(); c.arc(x,y,r,0,TAU); c.fill();
  }
  // Wrap the ocean texture at the edges. Very small highlights read as
  // wind streaks at campaign scale, without obscuring the routes.
  function waves() {
    const c=layer(512,512), tile=c.createImageData(512,512);
    const wave=(x,y)=>Math.sin(x*6.283185/512)*Math.cos(y*6.283185/512);
    for(let y=0,i=0;y<512;y++)for(let x=0;x<512;x++){
      const roll=wave(x,y*2)+wave(x*3,y*4);
      const chop=wave(x*25+42*Math.sin(y),y*93)+wave(x*16,y*66)+wave(x*105,y*245);
      const v=roll*2.6+chop*4+Math.sin(39872*x+4374*y)*2;
      tile.data.set([117+v,163+v,173+v*1.16,255],i);i+=4;
    }
    c.putImageData(tile,0,0);
    c.strokeStyle='#c2eef626';c.lineWidth=2;
    for(let j=0;j<8;j++)for(let i=0;i<6;i++){
      const x=8+i*85+28*(j%2),y=15+j*64;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+9,y-10,x+18,y);c.quadraticCurveTo(x+27,y-10,x+36,y);c.stroke();
    }
    return c.canvas;
  }
  W.ocean = () => sea || (sea=waves());
  // Use the same nearest-city partition as the 3D board. A shared distortion
  // field gives adjacent territories matching, slightly ragged boundaries.
  function cell(p, ps, w, h) {
    let poly = [[-30,-30],[w+30,-30],[w+30,h+30],[-30,h+30]];
    for (const q of ps) {
      if (p === q) continue;
      const dist = ([x,y]) => (x-(p.x+q.x)/2)*(q.x-p.x) + (y-(p.y+q.y)/2)*(q.y-p.y);
      const out = [];
      poly.forEach((a,i) => {
        const b = poly[(i+1)%poly.length], da = dist(a), db = dist(b);
        if (da <= 0) out.push(a);
        if (da*db < 0) out.push(a.map((n,k) => n+(b[k]-n)*da/(da-db)));
      });
      poly = out;
    }
    return poly;
  }
  function trail(points, closed, strength) {
    const path = new Path2D();
    for (let i=0; i<points.length-(closed ? 0 : 1); i++) {
      const a = points[i], b = points[(i+1)%points.length];
      const count = Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/3));
      for (let j=0; j<=count; j++) {
        const x = a[0]+(b[0]-a[0])*j/count, y = a[1]+(b[1]-a[1])*j/count;
        const warp = (u,v) => strength * (4*Math.sin(u*.095+v*.03)+2*Math.sin(v*.21-u*.17)+Math.sin(u*.48));
        path.lineTo(x+warp(y,x), y+warp(x,-y));
      }
    }
    if (closed) path.closePath();
    return path;
  }

  function build(game) {
    const scn = game.scn, {w,h} = scn.map, ps = scn.provinces, decor = scn.decor || {};
    const scale = Math.min(window.innerWidth < 620 ? 1.25 : 1.6,3072/Math.max(w,h)), margin = 24;
    const c = layer((w+margin*2)*scale, (h+margin*2)*scale);
    c.scale(scale,scale); c.translate(margin,margin); c.lineJoin = c.lineCap = 'round';
    const coast = trail(decor.land || [[0,0],[w,0],[w,h],[0,h]],true,1.4);

    W.paintLand(c,scn,coast,false);
    const borders = ps.map(p => trail(cell(p,ps,w,h),true,1));
    for (const path of borders) {
      line(c,path,'#23383a45',.8);
    }
    for (const pts of W.riverLines(scn)) {
      const river = trail(pts,false,.12);
      line(c,river,'#e3f0e4b0',7); line(c,river,'#44686c',5.2); line(c,river,'#8bb9bc',4);
    }
    for (const [a,b] of scn.links) {
      W.road(c,game.P[a],game.P[b]);
    }
    W.crossings(c,scn);
    line(c,coast,'#36311e26',13);

    const paint = layer(c.canvas.width,c.canvas.height);
    const edges=[];
    for(const p of ps) {
      const pts=cell(p,ps,w,h);
      pts.forEach((start,i)=>{
        const end=pts[(i+1)%pts.length],x=(start[0]+end[0])/2,y=(start[1]+end[1])/2;
        const q=ps.find(q=>q!==p&&Math.abs(Math.hypot(q.x-x,q.y-y)-Math.hypot(p.x-x,p.y-y))<.001);
        if(q && p.id<q.id)edges.push([p.id,q.id,trail([start,end],false,1)]);
      });
    }
    return {scn, art:W.paintReady(), paint, paper:c.canvas, margin, coast, borders, scale, edges};
  }

  // Only the faction washes have to change on capture.
  function colour(game, key) {
    const {paper, paint:c, scale, margin, coast, borders} = atlas;
    c.clearRect(0,0,paper.width,paper.height);

    c.save(); c.scale(scale,scale); c.translate(margin,margin);
    c.lineJoin='round'; c.fillStyle = '#867e5b'; c.fill(coast);
    W.drawRelief(c);
    game.scn.provinces.forEach((p,i) => {
      const f = game.F[game.s.prov[p.id].owner];
      const wash = c.createRadialGradient(p.x,p.y,10,p.x,p.y,104);
      wash.addColorStop(0,f.color+(f.neutral ? '08' : '3c'));
      wash.addColorStop(1,f.color+(f.neutral ? '10' : '69'));
      c.fillStyle = wash; c.fill(borders[i]);
      line(c,borders[i],f.color+'35',1.7);
    });
    c.save(); c.resetTransform(); c.drawImage(paper,0,0); c.restore();
    for(const [a,b,path] of atlas.edges) {
      if(game.s.prov[a].owner===game.s.prov[b].owner)continue;
      line(c,path,'#22373fc4',2.8);line(c,path,'#fff6e1',1.15);
    }
    // A single mask is much cheaper than clipping every tiny brush stroke.
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = '#fff'; c.fill(coast);
    c.globalCompositeOperation = 'source-over';
    line(c,coast,'#0e4a61',2.5);line(c,coast,'#ceece9',1.1);
    c.globalCompositeOperation = 'destination-over';
    c.shadowColor='#429aabbd'; c.shadowBlur=16*scale;
    line(c,coast,'#81c5b497',3);
    c.shadowBlur=5*scale;line(c,coast,'#b6dacf73',2);
    c.restore();
    atlas.key = key;
  }

  // Every garrison has a map indicator. Context names are added
  // sparingly at close zoom and must fit without covering another city.
  function counters(c,game,view,cw,ch,dpr,sel,target,reach,valid){
    const {x,y,k}=view,s=game.s;
    W.atlasRects=[];W.geoHits=[];
    const pins=game.scn.provinces.map(p=>{
      const id=p.id,st=s.prov[id],f=game.F[st.owner],here=id===sel||id===target;
      const capital=s.fac[f.id].capital===id,near=!target&&reach.includes(id),playable=valid?.includes(id);
      const u=x+p.x*k,v=y+p.y*k;
      const rank=here?0:near?1:2;
      const r=(k<.52?3.1:k<.92?4.8:6.5)+(here?3:near||playable?1:0)+(capital?1:0);
      return {p,id,here,near,capital,playable,f,u,v,r,rank,d:Math.hypot(u-cw/2,v-ch/2)};
    }).filter(o=>{
      const pad=k>2?54*k:40;return o.u>=-pad&&o.v>=-pad&&o.u<cw+pad&&o.v<ch+pad;
    }).sort((a,b)=>a.rank-b.rank||a.d-b.d);
    c.save();c.setTransform(dpr,0,0,dpr,0,0);c.textAlign='center';c.textBaseline='middle';
    const reserved=[];
    for(const marker of pins){
      const {u,v,r,here,f,p,capital,near,playable}=marker;
      const lit=here||playable||near&&k>.57;
      const scale=k*W.cityScale(p,capital),mix=W.cityBlend(scale);
      if(mix&&W.cityStudy(c,game,p,f,u,v,scale,W.atlasRects,reserved,cw,ch,here,capital))continue;
      const tile=k>.44&&W.cityTile(p.id);
      if(tile){
        const w=Math.min(119,k*44*W.cityScale(p,capital));
        if(lit){
          c.beginPath();c.ellipse(u,v+w*.08,w*.51,w*.23,0,0,TAU);
          c.lineWidth=2.6;c.strokeStyle='#1a2f3bac';c.stroke();
          c.lineWidth=1.32;c.strokeStyle=here||playable?'#ffdf75':'#fffdf4';c.stroke();
        }
        c.globalAlpha=1-mix;c.drawImage(tile,u-w*.5,v-w*.88,w,w);c.globalAlpha=1;
        const dx=u-.36*w,dy=v-.27*w;
        c.fillStyle='#25333c';c.fillRect(dx-.7,dy-9,1.4,13);
        marker.anchor={id:p.id,x:dx,y:dy-7,r:6};
        W.factionPin(c,dx,dy-7,5.5,f,here||capital);
      }else{
        const radius=Math.max(3.45,Math.min(5.3,k*16));
        marker.anchor={id:p.id,x:u,y:v,r:radius+1};
        W.factionPin(c,u,v,radius+(capital?.6:0)+(here?1:0),f,here||capital);
      }
    }
    if(W.hideMapLabels){c.restore();return;}
    let extra=target||document.getElementById('lesson')||k<.5?0:k<1?5:16;
    const far=pins.filter(p=>p.anchor);
    const busy=reserved.concat(far.map(o=>({x:o.u-o.r-3,y:o.v-o.r-3,w:o.r*2+6,h:o.r*2+6})));
    if(!document.getElementById('lesson'))busy.push(...W.armyPins(c,game,far.map(p=>p.anchor),W.atlasRects,k<.75));
    for(const {anchor:a} of far)W.atlasRects.push({id:a.id,x:a.x-8,y:a.y-8,w:16,h:16});
    if(W.peakRect){
      const p=W.peakRect;busy.push({x:p.left,y:p.top,w:p.right-p.left,h:p.bottom-p.top});
    }
    const overlap=(a,b)=>a.x<b.x+b.w+3&&a.x+a.w+3>b.x&&a.y<b.y+b.h+3&&a.y+a.h+3>b.y;
    for(const {p,id,here,u,v,r,f} of far){
      if(!here&&!extra||v<36||u<0||u>cw||v>ch)continue;
      const close=here&&k>=.69;
      const {primary,note}=W.mapName(p,close);
      const size=here?15:13, font=(here?'600 ':'500 ')+size+'px sans-serif';
      c.font=font;
      const digits=game.badge?game.badge(id):W.mapArmy(s.prov[id].troops),count=document.getElementById('lesson')&&here?c.measureText(digits).width+15:0;
      const w=Math.ceil(Math.max(c.measureText(primary).width,note?c.measureText(note).width*.8:0)+14+count);
      const h=note?40:here?25:21;
      const dx=r+w/2+6,dy=r+h/2+6;
      const spots=[[u,v+dy],[u,v-dy-(k>.53?Math.min(86,38*k):0)],[u+dx,v],[u-dx,v]];
      const options=spots.map(([a,b])=>({id,x:Math.round(a-w/2),y:Math.round(b-h/2),w,h})).filter(t=>
        t.x>=3&&t.y>42&&t.x+w<cw-3&&t.y+h<ch-4&&!(t.x<56&&t.y+h>ch-160)&&!(sel&&!target&&t.x+w>cw-98&&t.y<103)&&!(t.x+w>cw-212&&t.y+h>ch-47));
      const box=options.find(t=>!busy.some(b=>overlap(t,b)))||
        (here&&close&&options.find(t=>!W.atlasRects.some(b=>overlap(t,b))));
      if(!box)continue;
      busy.push(box);W.atlasRects.push(box);
      if(!here)extra--;
      const left=box.x,top=box.y,tx=left+(w-count)/2,ty=top+h/2;
      c.save();c.beginPath();if(c.roundRect)c.roundRect(left,top,w,h,4);else c.rect(left,top,w,h);
      c.fillStyle=here?'#ffe2ac':'#fff3d6f2';c.fill();
      if(here){c.strokeStyle='#493625';c.lineWidth=1.3;c.stroke();}
      if(count){
        c.save();c.clip();c.fillStyle=f.color;c.fillRect(left+w-count,top,count,h);
        c.restore();
        c.fillStyle=f.id==='wei'?'#fff':'#07141c';c.fillText(digits,left+w-count/2,ty+.5);
      }
      c.fillStyle=here?'#211a10':'#372b1e';c.fillText(primary,tx,ty+(note?-6:0));
      if(note){c.font='12px sans-serif';c.fillText(note,tx,ty+9);}
      c.restore();
    }
    W.chartNames(c,k,cw,ch,(a,b)=>[x+a*k,y+b*k],busy);
    c.restore();
  }

  W.drawAtlas = function (c, game, view, cw, ch, dpr, sel, target, reach, validTargets, terrainOnly=false) {
    const {x,y,k}=view, {w,h}=game.scn.map;
    const key=game.ids.map(id=>game.s.prov[id].owner).join(',');
    if (!atlas || atlas.scn!==game.scn || atlas.art!==W.paintReady()) atlas=build(game);
    if (atlas.key!==key) colour(game,key);
    W.ocean();
    const pad=atlas.margin;
    c.setTransform(dpr*.5,0,0,dpr*.5,0,0);
    c.fillStyle=c.createPattern(sea,'repeat'); c.fillRect(0,0,cw*2,ch*2);
    const fall=c.createRadialGradient(cw,ch,0,cw,ch,Math.max(ch,cw)*1.23);
    fall.addColorStop(0,'#17333c11');fall.addColorStop(1,'#03080b42');
    c.fillStyle=fall;c.fillRect(0,0,cw*2,ch*2);
    c.setTransform(dpr*k,0,0,dpr*k,dpr*x,dpr*y);
    c.save(); c.lineJoin=c.lineCap='round';
    W.outlands(c,k);
    c.drawImage(atlas.paint.canvas,-pad,-pad,w+pad*2,h+pad*2);

    if (sel && target) {
      const a=game.P[sel],b=game.P[target];
      const mask=c.createRadialGradient((a.x+b.x)/2,(a.y+b.y)/2,80,(a.x+b.x)/2,(a.y+b.y)/2,480);
      mask.addColorStop(0,'#ffda7025');mask.addColorStop(.45,'#07252b04');mask.addColorStop(1,'#06252a26');
      c.fillStyle=mask;c.fillRect(-x/k,-y/k,cw/k,ch/k);
    }
    if(sel&&target)W.road(c,game.P[sel],game.P[target],true);
    if(!terrainOnly)counters(c,game,view,cw,ch,dpr,sel,target,reach,validTargets);
    c.restore();
  };
})(window.WARFARE);
