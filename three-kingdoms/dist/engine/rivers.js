// The water of the realm: where each river runs and how wide it is at every bend.
(function(W){
'use strict';
// One course for relief, paint, bridges and the built cities. A river swells and
// narrows along its way, so every point carries its own width.
const watercourses=new WeakMap();
const sway=(x,s)=>Math.sin(x*1.7+s)*.5+Math.sin(x*.73+s*2.3)*.34+Math.sin(x*3.1+s*.7)*.24;
W.riverLines=scn=>{
 if(watercourses.has(scn.decor))return watercourses.get(scn.decor);
 const lines=[...(scn.decor?.streams||[]),...(scn.decor?.rivers||[])].map((raw,n)=>{
   const out=[],ws=[],wide=raw.wide||1,K=12,big=9*wide;let run=0;
   for(let j=1;j<raw.length;j++){
     const a=raw[j-2]||raw[j-1],b=raw[j-1],d=raw[j],e=raw[j+1]||d,L=Math.hypot(d[0]-b[0],d[1]-b[1])||1,px=-(d[1]-b[1])/L,py=(d[0]-b[0])/L;
     for(let m=0;m<K;m++){
       const t=m/K,u=t*t,s=run+L*t,k=Math.sin(t*Math.PI)*(1.5+wide)*sway(s*.11,n*1.9);
       out.push([0,1].map(i=>b[i]+.5*((d[i]-a[i])*t+(2*a[i]-5*b[i]+4*d[i]-e[i])*u+(3*b[i]-a[i]-3*d[i]+e[i])*u*t)+k*(i?py:px)));
       ws.push(big*(1+.3*sway(s*.083+4,n*2.7)));
     }
     run+=L;
   }
   out.push(raw.at(-1));ws.push(ws.at(-1));
   // Springs are narrow. Only tributaries that end in another river keep their width.
   const head=Math.min(26,ws.length>>2);for(let i=0;i<head;i++)ws[i]*=.35+.65*i/head;
   return Object.assign(out,{wide,ws,silt:raw.silt||0});
 });
 watercourses.set(scn.decor,lines);return lines;
};
// The two banks as one closed outline. grow widens both sides; rough adds the
// small bites and bars that only show from close by.
W.riverBanks=(line,grow=0,part=1,rough=0)=>{
 const left=[],right=[],n=line.length;
 for(let i=0;i<n;i++){
   const a=line[Math.max(0,i-1)],b=line[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/l,y=(b[0]-a[0])/l,w=line.ws[i]*part/2+grow/2,[u,v]=line[i];
   const p=w+rough*sway(u*.9+v*.6,1),q=w+rough*sway(u*.7-v*.8,5);left.push([u+x*p,v+y*p]);right.push([u-x*q,v-y*q]);
 }
 return left.concat(right.reverse());
};
// Gravel bars lie on the inside of each bend, and in midstream where the water spreads.
W.riverBars=line=>{
 const bars=[],n=line.length;
 for(let i=4;i<n-4;i+=3){
   const a=line[i-4],b=line[i],c=line[i+4],u=Math.atan2(b[1]-a[1],b[0]-a[0]),v=Math.atan2(c[1]-b[1],c[0]-b[0]);let t=v-u;t=Math.atan2(Math.sin(t),Math.cos(t));
   const w=line.ws[i],mid=w>9*line.wide*1.16&&i%2,h=.5+.5*sway(i*1.3,line.wide*9);if(Math.abs(t)<.16&&!mid||h<.34)continue;
   const g=mid?0:(t>0?1:-1)*w*.36,m=(u+v)/2;bars.push({x:b[0]-Math.sin(m)*g,y:b[1]+Math.cos(m)*g,t:m,l:w*(.42+.5*h),w:w*(mid?.085:.11)*(.7+h)});
 }
 return bars;
};
})(window.WARFARE);
