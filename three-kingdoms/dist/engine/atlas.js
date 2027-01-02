/* Aerial terrain, cached borders and live army positions. */
(function (W) {
  'use strict';
  let sea;
  function layer(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    return canvas.getContext('2d');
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
      tile.data.set([158+v,188+v,172+v*1.05,255],i);i+=4;
    }
    c.putImageData(tile,0,0);
    c.strokeStyle='#f4f3dc70';c.lineWidth=2;
    for(let j=0;j<8;j++)for(let i=0;i<6;i++){
      const x=8+i*85+28*(j%2),y=15+j*64;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+9,y-10,x+18,y);c.quadraticCurveTo(x+27,y-10,x+36,y);c.stroke();
    }
    return c.canvas;
  }
  W.ocean = () => sea || (sea=waves());
  W.drawAtlas = function (c, game, view, cw, ch, dpr, sel, target, reach, validTargets, terrainOnly=false) {
    const {x,y,k}=view, {w,h}=game.scn.map;
    const scroll=W.campaignPaper(game.scn,window.innerWidth<620?1.6:2);
    const paper=scroll.render(game.scn.provinces.map(p=>game.s.prov[p.id].owner));
    W.ocean();
    c.setTransform(dpr*.5,0,0,dpr*.5,0,0);
    c.fillStyle=c.createPattern(sea,'repeat'); c.fillRect(0,0,cw*2,ch*2);
    const fall=c.createRadialGradient(cw,ch,0,cw,ch,Math.max(ch,cw)*1.23);
    fall.addColorStop(0,'#17333c11');fall.addColorStop(1,'#03080b42');
    c.fillStyle=fall;c.fillRect(0,0,cw*2,ch*2);
    c.setTransform(dpr*k,0,0,dpr*k,dpr*x,dpr*y);
    c.save(); c.lineJoin=c.lineCap='round';
    W.outlands(c,k);
    c.imageSmoothingQuality=k<1?'medium':'low';
    c.drawImage(paper,0,0,w,h);
    c.imageSmoothingQuality='low';

    if(!terrainOnly){
      c.setTransform(dpr,0,0,dpr,0,0);
      const project=(u,v)=>[x+u*k,y+v*k];
      if(sel&&target)W.routeStroke(c,game.P[sel],game.P[target],project);
      W.atlasRects=W.paintCities(c,game,cw,ch,k,project,sel,target,validTargets||reach,id=>game.s.prov[id].owner);
    }
    c.restore();
  };
})(window.WARFARE);
