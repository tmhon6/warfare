/* The local map is the actual ground under the buildings. All shadows,
   roads, field boundaries and water are drawn in the same coordinates. */
(function(W){
  'use strict';
  const {seeded,tint,blend}=W.wash;
  W.paintValley=function(T,p,solid,land) {
    const rnd=seeded(p.seed),river=!!p.river,pi=Math.PI;
    const canvas=document.createElement('canvas'),sz=2048,span=940,s=sz/span;
    canvas.width=canvas.height=sz;
    const c=canvas.getContext('2d',{alpha:false});
    c.setTransform(s,0,0,s,sz/2,sz/2+s*65);
    c.fillStyle=p.earth;c.fillRect(-470,-535,940,940);
    function patch(x,z,w,d,col,a=1){
      c.globalAlpha=a;c.fillStyle=col;c.fillRect(x-w/2,z-d/2,w,d);c.globalAlpha=1;
    }
    function line(a,width,col,alpha=1,close=false){
      c.globalAlpha=alpha;c.beginPath();
      for(const pt of a)c.lineTo(...pt);
      if(close)c.closePath();
      if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
      else{c.fillStyle=col;c.fill()}
      c.globalAlpha=1;
    }
    const pool=(x,z,w,h,col,alpha)=>{
      c.fillStyle=col;c.globalAlpha=alpha;c.beginPath();c.ellipse(x,z,w,h,0,0,2*pi);
      c.fill();c.globalAlpha=1;
    };
    const ochre=river?['#859a64','#ccba7d','#97ae77','#a0af88','#ccbc86']:
      ['#c79752','#dfaf57','#a9a05a','#b89f69','#d3ae76'];
    for(let z=-540;z<420;z+=24){
      for(let x=-490;x<475;){
        const width=16+Math.floor(42*rnd()),k=ochre[Math.floor(rnd()*5)];
        patch(x+width*.5,z,width-.72,23,k,.7);
        for(let i=0;i<12;i++)patch(x+width*.5,z-11+i*2,width-.6,.55,'#fff6c0',.21);
        patch(x,z,.9,23,'#403636',.32);x+=width;
      }
    }
    for(let i=0;i<2400;i++)pool(rnd()*940-470,rnd()*940-535,8+rnd()*36,5+rnd()*16,
      i%2?'#365837':'#fff9c8',rnd()*.14);
    function stream(path,w){
      c.save();c.lineJoin='round';
      for(const [width,col] of [[w+6,'#737958'],[w+4,'#efe3b2'],[w+2,'#43635a'],[w,p.water]])
        line(path,width,col);
      // Water flecks follow the direction of each reach.
      for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1],[a,b]=path[i],d=Math.hypot(a-x,b-z);
        c.save();c.translate(x,z);c.rotate(Math.atan2(b-z,a-x));
        for(let j=0;j<w*d*.4;j++){
          const t=rnd()-.5;
          patch(rnd()*d,w*t,.9+5*rnd(),.2+rnd()*.62,Math.abs(t)>.39?'#183d39':j%3?'#d1f3df':'#26575e',.08+rnd()*.36);
        }
        c.restore();
      }
      c.restore();
    }
    if(river){
      stream(p.moat,15);stream(p.river,71);
      // Mooring paths, garden plots and short low brush lines on the banks.
      line([[62,5],[87,-12],[96,-37],[86,-78],[65,-111]],3,p.road);
      for(let i=0;i<510;i++){
        const x=rnd()*160-80;
        pool(x,17-.043*x-rnd()*4,1.7,.3,i%2?'#153823':'#f3e8b9',.25);
        pool(x,31.5-.043*x+rnd()*4,2,.5,i%2?'#284d32':'#e9d696',.32);
      }
      patch(5,-283,111,42,p.road);
    }else{
      stream([[-510,-320],[-105,-276],[150,-293],[490,-231]],20);
      // The three ceremonial thresholds share a single processional axis.
      patch(0,-145,121,83,p.road);
    }
    line(p.wall,0,river?'#cbbb91':'#dfbe8b',1,true);
    for(const [x,z,w,d,n] of p.wards){
      patch(x,z,w+2,d+2,'#ae855c',.66);patch(x,z,w,d,'#e9cf9b');
      for(let k=0;k<n;k++)patch(x,z+(k/n-.5)*d,w,.65,'#fff5be');
    }
    if(river){
      patch(-29,-105,30,34,'#997352');patch(-29,-105,29,33,'#f8e6b6');
      patch(9,-71,35,22,'#726f4d');patch(9,-71,34,21,'#d3a775');
      pool(-61,-53,16,6,'#75865f',.82);
    }else {
      for(const x of [-38,38])patch(x,-117,37,15,'#9eaf78');
    }
    for(const [i,path] of p.walks.entries()){
      const w=i?5:river?8:20;
      line(path,w+2,'#76634a',.5);line(path,w+1,'#ffedbc');line(path,w,p.road);
    }
    if(river)line([[0,47],[0,74],[50,169],[31,261],[68,420]],7,p.road);
    const w=river?7:16;
    for(let z=-42;z<102;z+=1.8){
      patch(0,z,w,.09,'#776447',.61);
      for(let x=-w/2;x<w/2;x+=2)patch(x,z+.9,.09,1.8,'#705941',.55);
    }
    if(!river){
      for(const x of [-10,10])for(const z of [-74,-24,46])patch(x,z,2,40,'#ae5940',.65);
      for(const z of [-155,-113,-66,-25,13,48]){
        for(let i=0;i<3;i++){
          c.beginPath();c.arc(0,z,2.5+i*.4,0,2*pi);c.strokeStyle='#b48b52';c.lineWidth=.13;c.stroke();
        }
      }
    }
    // Stippled fields soften edges between neighbouring washes.
    for(let i=0;i<18000;i++){
      const x=rnd()*590-295,z=rnd()*555-340;
      pool(x,z,1+rnd()*5,.38+rnd()*1.6,i%2?'#544a30':'#fff7cf',.025+rnd()*.10);
    }
    function shadow(x,z,w,d,h){
      const a=x-w/2,b=x+w/2,v=z-d/2,u=z+d/2;
      line([[a,v],[b,v],[b+h*.58,v+h*.38],[b+h*.58,u+h*.38],[a+h*.58,u+h*.38],[a,u]],0,'#302829',.28);
      patch(x,z,w+.6,d+.7,'#29282a',.28);
    }
    function trees(x,z,r){pool(x+r*.23,z+r*.16,r*.55,r*.27,'#233829',.34)}
    // The land opens out into a plain on the south and east. Keep all
    // silhouettes behind the far bank, with a lower saddle over the water.
    const ridge=seeded(483);
    for(let band=0;band<3;band++){
      const prev=[];
      for(let i=0;i<=184;i++){
        const u=(i-92)*9, a=u*.013+band*1.7;
        const reach=387+band*133+21*Math.sin(a*.78);
        const offset=Math.sin(1.7*a)*.14+.32*Math.sin(a)+.09*Math.cos(a*4)+.12*ridge();
        const height=(river?49+band*32:26+band*22)*(.84+offset);
        let last;
        for(let j=0;j<=6;j++){
          const f=j/6;
          const x=u+Math.sin(a*6+f)*7;
          const y=height*(.68*f+.32*f*f)*(.96+.1*ridge())-1;
          const pt=[x,y,-reach+(1-f)*66];
          if(i&&j){
            const shade=blend(p.hill,p.mist,.11+.17*band+.38*(1-f));
            solid.face(prev[j-1],last,pt,prev[j],tint(shade,.9+ridge()*.11),1,1,tint(shade,.91+ridge()*.09));
          }
          if(j)prev[j-1]=last;
          last=pt;
        }
        prev[6]=last;
      }
    }
    land.face([-470,0,405],[470,0,405],[470,0,-535],[-470,0,-535],'#ffffff');
    const texture=new T.CanvasTexture(canvas);
    texture.anisotropy=4;
    return {texture,shadow,trees,patch,line};
  };
})(window.WARFARE);
