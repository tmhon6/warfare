/* Small, self-contained material set for the art study. Pigments are specified
   in display sRGB. No lighting pass, screen-space outlines or shadow maps. */
(function(W){
  'use strict';
  const cache=new Map();
  function rgb(hex) {
    if (Array.isArray(hex)) return hex;
    if (!cache.has(hex)) cache.set(hex,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));
    return cache.get(hex);
  }
  function tint(c,k) {return rgb(c).map(v=>v*k)}
  function blend(a,b,f){return rgb(a).map((v,i)=>v*(1-f)+rgb(b)[i]*f)}
  function seeded(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
  // Fixed paper grain on the surface. The channels have different wash scales.
  function paper(T) {
    const size=256, bytes=new Uint8Array(size*size*4),rand=seeded(40);
    for(let i=0;i<size*size;i++){
      const x=i%size,y=Math.floor(i/size);
      bytes.set([rand()*255,rand()*255,128+63*Math.sin((y+x*.5)*Math.PI/4)+32*Math.cos(y*Math.PI/2),255],i*4);
    }
    const t=new T.DataTexture(bytes,size,size);
    t.wrapT=t.wrapS=T.RepeatWrapping;t.magFilter=T.LinearFilter;
    t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
  }
  function inks(T,p) {
    const texture=paper(T);
    const params={
      grain:{value:texture},mist:{value:rgb(p.mist)},warm:{value:rgb(p.wash)},
      sky:{value:rgb(p.sky)},sun:{value:rgb(p.sun)},veil:{value:0}
    };
    const vert=`
      varying vec3 pigment,world;
      varying vec2 st;
      varying float depth;
      attribute vec3 paint;
      void main(){
        pigment=paint;st=uv;
        vec4 global=modelMatrix*vec4(position,1.);
        world=global.xyz;
        vec4 eye=viewMatrix*global;
        #ifdef CANOPY
          // Let the crowns spread over their roots as the view rises.
          float vertical=abs(viewMatrix[1][2]);
          eye.x+=(uv.x-.5)*paint.x;
          eye.y+=(uv.y-.075-.41*vertical)*paint.y;
          eye.z+=.32*paint.y*vertical;
          st=(vec2(mod(paint.z,4.),1.-floor(paint.z/4.))+uv)/vec2(4.,2.);
          pigment=paint.z>4.5?vec3(.81,.87,.82):vec3(.95,.95,.86);
        #endif
        depth=-eye.z;
        gl_Position=projectionMatrix*eye;
      }`;
    const frag=`
      varying vec3 pigment,world;
      varying vec2 st;
      varying float depth;
      uniform float veil;
      uniform vec3 warm,sky,mist,sun;
      uniform sampler2D grain,atlas;
      void main(){
        vec3 c=pigment;
        #ifdef CANOPY
          vec4 leaf=texture2D(atlas,st);
          if(leaf.a<.37)discard;
          vec3 plant=mix(leaf.rgb,vec3(dot(leaf.rgb,vec3(.3,.55,.15))),pigment.r<.9?.63:.31);
          c*=plant;
        #endif
        #ifdef LAND
          c=texture2D(atlas,st).rgb;
          #ifdef AVENUE
            // Cut stone slabs and narrow bands of ochre along the central avenue.
            if (abs(world.x)<8. && world.z>0. && world.z<93.){
              vec2 s=world.xz/vec2(2.,1.22);
              s.x+=.5*mod(floor(s.y),2.);
              vec2 edge=abs(fract(s)-.5);
              float seam=smoothstep(.46,.5,max(edge.x,edge.y));
              c*=1.-.21*seam+.13*(texture2D(grain,(floor(s)+.5)/256.).g-.5);
              if(abs(abs(world.x)-5.73)<.13)c*=vec3(.86,.69,.59);
            }
          #endif
        #endif
        #ifdef SKY
          vec3 d=normalize(world-cameraPosition);
          vec2 uv=d.xy*vec2(.26,1.);
          float clouds=texture2D(grain,uv*.17).g*.058+texture2D(grain,uv*.05).r*.125;
          float wisp=texture2D(grain,uv*vec2(.053,.29)).g;
          c=mix(warm,sky,smoothstep(.03,.55,d.y+clouds-.073));
          float r=distance(d,normalize(vec3(-.22,.49,-1.)));
          c=mix(c,sun,.82*(1.-smoothstep(.050,.052,r)));
          c=mix(c,warm,(.13+.43*wisp)*smoothstep(.072,.123,clouds));
        #else
          vec2 q=world.xz+world.y*vec2(.42,.94);
          vec3 wash=texture2D(grain,q*.0031).rgb;
          float dry=texture2D(grain,q*.086).g;
          #ifdef WOOD
            if(world.z>=10. && world.z<38. && world.y<1.7 && abs(world.x)<4.0)
              c*=.89+.22*texture2D(grain,world.xz*vec2(.012,.25)).r;
          #endif
          c*=.84+.16*wash.g+.16*dry;
          #ifdef TILES
            float thread=fract(st.x);
            float rib=smoothstep(.0,.075,thread)*(1.-smoothstep(.12,.32,thread));
            c+=vec3(.15,.143,.12)*(rib-.2)*(1.-smoothstep(40.,180.,depth));
            c*=1.-.24*(1.-smoothstep(.0,.08,fract(st.y)))*(1.-smoothstep(45.,145.,depth));
          #endif
          #ifdef WALLS
            vec2 brick=fract(vec2(st.x+mod(floor(st.y),2.)*.5,st.y));
            float seam=min(brick.x*2.,brick.y);
            float patina=texture2D(grain,(floor(st)+.5)/256.).r;
            c*=1.+(.16*(patina-.5)-.18*(1.-smoothstep(.0,.073,seam)))*(1.-smoothstep(55.,180.,depth));
          #endif
          float away=max(0.,depth-veil);
          float haze=1.-exp(-away*.00225);
          c=mix(c,mix(mist,warm,.24),haze);
          c=mix(c,warm,smoothstep(440.,770.,away));
          #ifdef LAND
            c=mix(c,warm,smoothstep(339.,463.,length(world.xz+vec2(0.,55.))));
          #endif
        #endif
        c+=.046*(texture2D(grain,gl_FragCoord.xy/256.).r-.5);
        gl_FragColor=vec4(c,1.);
      }`;
    const materials=[];
    return {
      make(kind,atlas){
        const m=new T.ShaderMaterial({
          side:T.DoubleSide,uniforms:{...params,atlas:{value:atlas||null}},
          defines:{[kind]:1,...(kind==='LAND'&&!p.river?{AVENUE:1}:{})},vertexShader:vert,fragmentShader:frag
        });materials.push(m);return m;
      },
      setDistance(d){params.veil.value=Math.max(0,d-70)*.93},
      dispose(){texture.dispose();materials.forEach(m=>m.dispose())}
    };
  }
  // Batch static primitives by pigment type for the whole district.
  function batch(T,material,name) {
    let points=[],colors=[],indices=[],uv=[];
    function face(a,b,c,d,color,width=1,height=1,low=color) {
      const n=points.length/3;
      points.push(...a,...b,...c);
      colors.push(...rgb(low),...rgb(low),...rgb(color));
      uv.push(0,0,width,0,width,height);indices.push(n,n+1,n+2);
      if(d){points.push(...d);colors.push(...rgb(color));uv.push(0,height);indices.push(n,n+2,n+3)}
    }
    function mesh(){
      const geo=new T.BufferGeometry();
      for(const [key,arr,k] of [['position',points,3],['paint',colors,3],['uv',uv,2]])
        geo.setAttribute(key,new T.Float32BufferAttribute(arr,k));
      geo.setIndex(indices);
      const obj=new T.Mesh(geo,material);obj.name=name;
      points=colors=indices=uv=null;
      return obj;
    }
    return {face,mesh};
  }
  W.wash={rgb,tint,blend,seeded,inks,batch};
})(window.WARFARE);
