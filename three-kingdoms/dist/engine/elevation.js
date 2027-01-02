/* Shaded relief and tabletop heights from the same regional ETOPO1 samples.
   Board coordinates are schematic, heights are in metres until the last step. */
(function(W){
  'use strict';
  const {x:x0,y:y0,step,w,h,data}=W.grid;
  const decoded=atob(data),z=new Uint16Array(w*h);
  for(let i=0;i<z.length;i++){const v=decoded.charCodeAt(i);z[i]=Math.round(v*v/8);}
  delete W.grid;
  const clamp=x=>Math.max(0,Math.min(1,x));
  function metres(x,y){
    const s=(x-x0)/step,t=(y-y0)/step,i=Math.floor(s),j=Math.floor(t),k=i+j*w;
    if(i<0||i>=w-1||j<0||j>=h-1)return 0;
    return (1-t+j)*((1-s+i)*z[k]+(s-i)*z[k+1])+(t-j)*((1-s+i)*z[k+w]+(s-i)*z[k+w+1]);
  }
  W.metres=metres;
  let cache;
  W.reliefSteps=function*(){
    if(!cache){
      const plate=document.createElement('canvas');plate.width=w;plate.height=h;
      const g=plate.getContext('2d'),rgba=g.createImageData(w,h),pix=rgba.data;
      // NW light at local and regional scales. Colder highlights require
      // both high elevation and a ridge, so the plateau keeps its own texture.
      for(let j=0;j<h;j++){if(j%12===11)yield;for(let i=0;i<w;i++){
        const q=j*w+i,p=q*4,m=z[q],x=x0+step*i,y=y0+step*j;
        const l=Math.min(1,i,j,w-i-1,h-j-1),b=l*Math.min(i,4,j,w-1-i,h-1-j);
        const dx=(z[q+l]-z[q-l])+.51*(z[q+b]-z[q-b]);
        const dy=(z[q+w*l]-z[q-w*l])+.51*(z[q+w*b]-z[q-w*b]);
        const light=(dx*.64+dy*.77)/Math.sqrt(dx*dx+dy*dy+370*370);
        const ridge=m-(z[q-b]+z[q+b]+z[q-b*w]+z[q+b*w])*.25;
        // Broad climate transitions follow the land. Warped contours avoid a
        // horizontal seam between the steppe, farmland and river country.
        const drift=20*Math.sin(x*.027+y*.014)+11*Math.sin(y*.044-x*.019);
        const north=clamp((246-y+drift)/164);
        const dry=clamp((325-y+drift)/160)*clamp((402-x+drift)/210);
        const south=clamp((y-377+drift)/254);
        const forest=clamp((m-145+drift*3)/660);
        const rock=clamp((m-1430)/2150),ice=clamp((m+ridge*.7-4350)/1180);
        const fleck=5*Math.sin(i*.058+j*.074)+4*Math.sin(j*.14-i*.036)+3*Math.sin(i*.21+j*.09);
        // Silvery uplands in the northeast, limestone and cool blue shadows
        // above the passes. Reserve warm earth for the northwest.
        let r=244+3*north-21*south,g=234+4*north-9*south,b0=205+8*north+3*south;
        r+=(202-r)*forest;g+=(210-g)*forest;b0+=(180-b0)*forest;
        r+=(201-r)*rock;g+=(199-g)*rock;b0+=(176-b0)*rock;
        r+=(235-r)*dry;g+=(205-g)*dry;b0+=(164-b0)*dry;
        const grain=(Math.imul(q^(q>>>8),1597334677)>>>24)*.065-8;
        const v=light*(13+rock*9)+Math.min(10,Math.max(-14,ridge*.028))+fleck*.74+grain*.69;
        const shade=Math.max(0,-v);
        pix[p]=r+(215-r)*ice+v*(1.15-.45*ice);
        pix[p+1]=g+(230-g)*ice+v*(1-.42*ice);
        pix[p+2]=b0+(239-b0)*ice+v*(.84-.38*ice)+shade*.24;
        pix[p+3]=255;
      }}
      g.putImageData(rgba,0,0);cache=plate;
    }
  };
  W.drawRelief=function(c){
    if(!cache)for(const _ of W.reliefSteps());
    c.drawImage(cache,x0,y0,w*step,h*step);
  };
})(window.WARFARE);
