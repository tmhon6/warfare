// The private two-city study. The same meshes carry the camera from the
// painted valley to the gate, through the market and into the palace.
(async function(W,T){
  'use strict';
  const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
  const notice=$('#notice'),stats=$('output'),canvas=$('canvas'),slider=$('input'),skip=$('#skip');
  const {max,min,sin,cos,PI,pow,hypot}=Math,clamp=(v,l=0,h=1)=>max(l,min(h,v));
  const mix=(a,b,t)=>a+(b-a)*t,smooth=x=>x*x*x*(10+x*(-15+6*x));
  const names=['Spring','Summer','Autumn','Winter'];
  const card=$('#flyTitle');
  function caption(river,trial){
    $('#seal').textContent=river?'襄陽':'洛陽';
    $('#cityTitle').textContent=river?'Xiangyang':'Luoyang';
    $('#verse').textContent=(river?['Fishing beneath the blossoms','Jade sails on the Han','Ferry at dusk','Snow on the river']:
      ['Silk on the imperial avenue','The seal carver’s court','Gold at the palace','Bells in the snow'])[trial.s.turn];
  }
  try{
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
    const camera=new T.PerspectiveCamera(45,1,.018,2900),scene=new T.Scene();
    await W.biomes.decode();
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const scn=W.scenarios['three-kingdoms'];
    const map=Object.assign(new W.Map3D(),{scn,T,cam:camera,r:renderer,scene,small:false,
      walk:0,at:()=>3.4,own:()=>'wei',reduce:reduce.matches,draw:request});
    const trial={s:{turn:0,player:'wei'},F:Object.fromEntries(scn.factions.map(f=>[f.id,f]))};
    scene.fog=new T.Fog(0xe0dac0,42,110);scene.background=new T.Color();
    const towns=map.cities=new W.Cities3D(map);
    let district,city,position=.72,goal=.72,turn=0,aspect=1,frame=0,idle=0,previous=0,clock=1.8;
    let sharpAt=0,flight=null,ratio,maxRatio,budget=W.motionBudget(),lastActive=false,loading=false,frameMs=0;
    const pointers=new Map(),eye=new T.Vector3(),look=new T.Vector3();
    const visit=W.cityVisit({map,towns,camera,trial,canvas,reduce,request,leave,changeSeason});
    // Continue the painted ground beyond the city's torn outer margin. All
    // crests are fixed in world space. Their parallax is real as we descend.
    function countryside(site){
      const river=site.id==='xiangyang';
      const geometry=new T.PlaneGeometry(1,1,136,32);
      const points=geometry.getAttribute('position'),tints=[];
      const n=site.noise;
      // Height and bank pigment saturate within 10.5 units of the shore.
      // Cache segment bounds once instead of projecting every ridge sample
      // onto the whole river.
      const reaches=[];
      for(const water of site.waters){
        if(!water.river)continue;
        const {line}=water,half=water.w*.5,pad=half+11;
        for(let i=1;i<line.length;i++){
          const [a,b]=line[i-1],[c,d]=line[i],u=c-a,v=d-b;
          reaches.push({a,b,u,v,half,l2:u*u+v*v||1,left:min(a,c)-pad,
            right:max(a,c)+pad,front:min(b,d)-pad,back:max(b,d)+pad});
        }
      }
      function waterDistance(x,z){
        let best=11;
        for(const q of reaches){
          if(x<q.left||x>q.right||z<q.front||z>q.back)continue;
          const dx=x-q.a,dz=z-q.b,t=clamp((dx*q.u+dz*q.v)/q.l2);
          best=min(best,hypot(dx-t*q.u,dz-t*q.v)-q.half);
        }
        return best;
      }
      for(let i=0;i<points.count;i++){
        const angle=(i%137)/136*2*PI,r=32+Math.floor(i/137)**1.44*.94;
        const x=r*cos(angle),z=r*sin(angle),a=n(x*.026,z*.026,5);
        const wet=waterDistance(x,z),flank=n(x*.06,z*.046,4);
        const ridge=1-Math.abs(n(x*.048+11,z*.04-6,4));
        const rising=smooth(clamp((r-40)/18))*smooth(clamp((wet-.5)/10));
        const k=max(0,.34+.94*a+flank*.42)*ridge**2;
        const y=(river?16.4:11)*rising*k*(.65+.9*smooth(clamp((r-48)/48)));
        points.setXYZ(i,x,y-.23,z);
        tints.push(clamp(k),clamp(.5+flank),clamp(.5-wet*.083));
      }
      // Preserve broad brush contours instead of angular spikes on a distant ridge.
      const row=137,heights=new Float32Array(points.count);
      for(let pass=0;pass<3;pass++){
        for(let i=0;i<points.count;i++)heights[i]=points.getY(i);
        for(let i=row;i<points.count-row;i++){
          const j=i%row,k=j===136?i-136:i;
          const left=j===0||j===136?k+135:i-1,right=k+1;
          const edges=(heights[left]+heights[right])*.235+(heights[k-row]+heights[k+row])*.1;
          points.setY(i,.33*heights[k]+edges);
        }
      }
      geometry.setAttribute('wash',new T.Float32BufferAttribute(tints,3));
      geometry.computeVertexNormals();geometry.computeBoundingSphere();
      const material=new T.ShaderMaterial({
        side:T.DoubleSide,uniforms:{...towns.shared,uVale:{value:new T.Vector3(...(river?[.29,.44,.388]:[.46,.481,.376]))}},
        vertexShader:`
          attribute vec3 wash;
          varying vec3 p,vN,vWash;
          void main(){
            p=position;vN=normal;vWash=wash;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader:`
          uniform sampler2D uPaper,uGrain;
          uniform vec3 uHaze,uVale,uSilk,uWater,uBeam,uAmbient;
          uniform float uSnow,uTime;
          varying vec3 p,vN,vWash;
          void main(){
            vec2 uv=p.xz*.009;
            float r=length(p.xz);
            float cloud=texture2D(uPaper,uv*vec2(.84,1.7)+vec2(uTime*.0012,0.)).r-.5;
            float fibre=texture2D(uPaper,p.xz*.138).r-.5;
            float g=texture2D(uGrain,p.xz*.053).g-.5;
            vec3 N=normalize(vN)*sign(vN.y);
            float sun=dot(N,vec3(-.75,.44,.49));
            vec3 light=mix(uAmbient,uBeam,smoothstep(.23,.9,sun));
            vec3 ink=uVale*(.91+sun*.19+g*.094+fibre*.12+.14*vWash.y)*light;
            ink=mix(ink,vec3(.839,.858,.872),uSnow*smoothstep(.27,.86,N.y+fibre*.18));
            ink=mix(ink,vec3(.404,.676,.706)*uWater,smoothstep(.36,.7,vWash.z));
            float bank=smoothstep(33.,46.,r);
            float far=1.-smoothstep(68.,165.,r);
            float mist=clamp(.24+.56*smoothstep(.15,9.,p.y+cloud*3.)+.09*vWash.y+.17*cloud,.1,.94);
            vec3 haze=uHaze+.09*cloud+.038*fibre;
            vec3 color=mix(haze,ink,bank*far*mist);
            gl_FragColor=vec4(mix(color,uHaze,smoothstep(115.,170.,r)),1.);
          }`
      });
      const m=new T.Mesh(geometry,material);m.renderOrder=-5;
      site.group.add(m);return m;
    }
    // River birds cross in front of the ridge. One dynamic mesh with a
    // shoulder, a trailing wrist and separate dark primary feathers per wing.
    function flightBirds(){
      const rig=new T.BufferGeometry(),positions=[],colors=[];
      const dark=[.105,.126,.13],ash=[.325,.34,.324],pearl=[.86,.835,.745];
      const roots=[[0,0,0],[-.61,-.14,.47],[-.93,.18,-.71],[-1.52,.22,-1],[-1.37,-.26,1.02]];
      const riverLine=new T.Mesh(rig,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false}));
      riverLine.frustumCulled=false;riverLine.visible=false;scene.add(riverLine);
      let vertices;
      function fly(t,site){
        riverLine.position.copy(site.group.position);
        const river=site.id==='xiangyang',dir=river?1:-1,gate=site.gates.find(q=>q.main).z;
        const side=(t-.603)*12.6,range=river?1:1.19;
        const altitude=(river?4.24:5.11)+(t-.6)*.86;
        const phase=t*(river?5.35:5.7),length=.14;
        let i=0;
        for(const [j,[dx,dy,dz]] of roots.entries()){
          const theta=phase*(11.6+j*.32)+j*3.9;
          const glide=sin(phase*1.9+j*3);
          const beat=.58*max(.24,.6+glide*.55),span=sin(theta)*beat+.15;
          const bank=.3*sin(phase*1.6+j*.12);
          const x=(side+dx)*dir*range,y=altitude+dy+.032*sin(theta-1.4),z=gate+(river?3:4.2)+dz-(t-.6)*4.1;
          const point=(u,v,w)=>[x+dir*(u*.94+w*.342)*length,y+(v+bank*w)*length,z+(w*.94-u*.342)*length];
          const tri=(a,b,c,col)=>{
            for(const v of [a,b,c])if(vertices){vertices.set(v,i);i+=3}
            else {positions.push(...v);colors.push(...col)}
          };
          const head=point(.77,.06,0),tail=point(-.61,.05,0),back=point(0,.143,0),chest=point(.15,-.102,0);
          for(const sign of [-1,1]){
            const root=point(0,0,sign*.083),elbow=point(.087,span*.58,sign*.6);
            const joint=point(-.25,span*.52,sign*.54),rib=point(-.315,.03,0);
            tri(head,root,back,ash);tri(back,root,tail,dark);tri(root,chest,tail,dark);
            tri(head,chest,root,pearl);tri(tail,rib,point(-.74,.09,.12*sign),dark);
            tri(point(.25,0,0),rib,elbow,pearl);tri(rib,joint,elbow,ash);
            const wrist=sin(theta-.68)*beat+.15;
            for(let m=0;m<4;m++){
              const tip=point(-.12-.11*m,span*.58+wrist*(.54-.06*m),sign*(1.16-.09*m-.17*span*span));
              tri(m?joint:elbow,tip,m?point(.04-.08*m,span*.57,sign*.65):joint,dark);
            }
          }
        }
        if(!vertices){
          const v=new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
          rig.setAttribute('position',v);rig.setAttribute('color',new T.Float32BufferAttribute(colors,3));vertices=v.array;
        }else rig.attributes.position.needsUpdate=true;
      }
      return (t,site)=>{
        riverLine.visible=t!=null;
        if(riverLine.visible)fly(t,site);
      };
    }
    const birds=flightBirds();
    function label(){
      slider.value=Math.round(position*1000);
      for(const b of all('[data-view]'))b.setAttribute('aria-pressed',Math.abs(+b.dataset.view-goal)<.138);
    }
    function view(pos,yaw){
      const u=min(1,pos/.72),v=max(0,(pos-.72)/.28),river=city==='xiangyang';
      const gate=district.gates.find(g=>g.main),p=district.p;
      // Sweep from opposite banks, then line up with the last stretch of road.
      const curve=(1-u)*(1+u);
      // Bleed off the orbit before tracking the walker, so the gate
      // never swings across the bridge and back on a portrait screen.
      const orbit=flight?.cinematic?1-smooth(clamp((u-.29)/.67)):1;
      const az=orbit*(flight?.cinematic&&!river ? .71 : 1)*(yaw*(1-.7*u**5)+(river?1:-1)*(.365*curve+.055*sin(u*PI)));
      const pitch=(1.14-1.03*u-.225*u**6)*(1-v*.88);
      const base=river?59:72,close=river?7.1:9.4;
      const last=(river?1.42:1.78)/max(.76,.828*aspect)*1.15;
      const d=(base*pow(close/base,u)+sin(u*PI)*(river?4:5))*pow(last/close,v);
      // Reveal the Han fleet or western temple first. Translate the whole
      // camera rig so the bridge leads the eye back to the gate.
      const east=flight?.cinematic?(river?6:-3.15)*(1-smooth(clamp((u-.05)/.43))):0;
      const x=p.x+east,z=p.y+gate.z*pow(u,1.28)+(river?.75:.95)*v;
      const y=3.4+(.64+(river?.74:1.23)*u**2)*(1-v)+(river?1.05:1.32)*v;
      eye.set(x+sin(az)*d*cos(pitch),y+d*sin(pitch),z+cos(az)*d*cos(pitch));
      look.set(x,y,z);
      if(flight?.cinematic){
        // Track toward the walker before the dolly reaches arm’s length.
        // Otherwise the orbit swings the avatar across the narrow screen.
        const along=eye.z-p.y-map.me.z;
        const align=smooth(clamp((u-.65)/.34));
        const shift=(p.x+.33+Math.tan(az)*along-eye.x)*align;
        eye.x+=shift;look.x+=shift;
      }
      return {d,pitch,u,fov:2*Math.atan(max(.414,.38/aspect))*180/PI};
    }
    // Render the city into a packed 24-bit depth / 8-bit stencil attachment.
    // A phone's default surface can have only 16 depth bits. At street scale
    // that puts thin inlays, screens and their supporting walls at equal depth.
    // The final pass is confined to the canvas, leaving all UI at native size.
    function cityFrame(){
      const gl=renderer.getContext?.();
      const direct=()=>renderer.render(scene,camera);
      if(!gl||!renderer.capabilities.isWebGL2)return direct;
      const samples=min(4,renderer.capabilities.maxSamples);
      const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:true,
        samples,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
      const pass=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
      const size=new T.Vector2(),pixel=new T.Vector2();
      const surface=new T.ShaderMaterial({
        uniforms:{image:{value:target.texture},pixel:{value:pixel}},
        vertexShader:`varying vec2 vUv;
          void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader:`varying vec2 vUv;
          uniform vec2 pixel;
          uniform sampler2D image;
          void main(){
            vec3 c=texture2D(image,vUv).rgb;
            vec3 x=texture2D(image,vUv+vec2(pixel.x,0.)).rgb+texture2D(image,vUv-vec2(pixel.x,0.)).rgb;
            vec3 y=texture2D(image,vUv+vec2(0.,pixel.y)).rgb+texture2D(image,vUv-vec2(0.,pixel.y)).rgb;
            // Subpixel highlights can switch on and off as an edge
            // crosses a sample. Only blend high contrast deviations.
            vec3 avg=(x+y)*.25;
            vec3 d=abs(avg-c);
            float edge=smoothstep(.024,.125,max(max(d.r,d.g),d.b));
            gl_FragColor=vec4(mix(c,avg,.52*edge),1.);
          }`,
        depthWrite:false,depthTest:false,toneMapped:false
      });
      const quad=new T.Mesh(new T.PlaneGeometry(2,2),surface);
      quad.frustumCulled=false;pass.add(quad);
      let fallback=false;
      return ()=>{
        if(fallback)return direct();
        renderer.getDrawingBufferSize(size);
        const resize=target.width!==size.x||target.height!==size.y;
        if(resize){
          target.setSize(size.x,size.y);
          pixel.set(1/size.x,1/size.y);
        }
        renderer.setRenderTarget(target);
        if(resize&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
          renderer.setRenderTarget(null);
          target.dispose();quad.geometry.dispose();surface.dispose();
          fallback=true;return direct();
        }
        direct();
        const r=renderer.info.render,calls=r.calls,triangles=r.triangles;
        renderer.setRenderTarget(null);
        renderer.render(pass,ortho);
        r.calls+=calls;r.triangles+=triangles;
      };
    }
    const present=cityFrame();
    function paint(dt,blend=visit.active?1:0){
      const a=view(position,turn);
      let {fov,d,pitch,u}=a,crop;
      if(visit.active){
        const b=visit.pose(dt);crop=b.crop;
        if(blend<1)look.sub(eye).normalize();
        // Hover ends higher and farther back than the usual hero shot.
        // Approach that shoulder from above instead of dipping below it
        // and having to back up over the bridge at the last second.
        if(flight?.cinematic&&b.eye.y>4.2){
          const high=smooth(clamp((u-.58)/.35));
          eye.y+=high*(city==='xiangyang'?.89:.71);
          eye.z+=high*(city==='xiangyang'?.78:.16);
        }
        eye.lerp(b.eye,blend);
        // Luoyang crosses a long pontoon. Xiangyang lands just short of its bridge.
        if(city==='luoyang')eye.y+=sin(PI*blend)*.072;
        // Blend unit forward vectors so the last few metres do not whip.
        if(blend<1){
          look.lerp(b.look.clone().sub(b.eye).normalize(),blend);
          look.add(eye);
        }else look.copy(b.look);
        fov=mix(fov,b.fov,blend);d=mix(d,5,blend);pitch=mix(pitch,0,blend);u=mix(u,1,blend);
      }
      camera.fov=fov;camera.aspect=aspect;
      // A longer near distance also helps the direct WebGL fallback. Stay
      // inside the .028 camera clearance while walking under a lintel.
      camera.near=mix(clamp(d*.008,.038,.5),.025,blend);
      visit.project(crop);camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld();
      // A slim foreground corridor keeps hats and carts out of the tracking shot.
      map.eyeCorridor=visit.active&&blend>.08;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      const sight=map.visitVisibility=(district.sight??=W.visitSight(district));
      sight.update(camera,district.paletteRevision);
      towns.update({near:1,d,low:u,pitch,px:w/d},clock,w,h,ratio);
      sight.limitCrowds();
      towns.shared.uFar.value.set(d+10+blend*4,d+44+blend*31);
      scene.background.copy(towns.shared.uHaze.value);
      if(visit.active&&!flight)visit.renderHUD();
      present();
    }
    function size(){
      const w=max(1,canvas.clientWidth),h=max(1,canvas.clientHeight);
      aspect=w/h;
      maxRatio=min(devicePixelRatio||1,Math.sqrt(2600000/(w*h)));
      ratio=maxRatio;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
      previous=0;budget=W.motionBudget();request();
    }
    function report(){
      const r=renderer.info.render;
      stats.textContent=(frameMs?max(.1,Math.round(10000/frameMs)*.1).toFixed(1)+' fps · '+Math.round(100*budget.scale)+'% while moving':'Zoom to sample frames')+
        ' · '+r.calls+' draws · '+r.triangles.toLocaleString()+' triangles';
    }
    function resolution(scale){
      const next=maxRatio*scale;
      if(Math.abs(next-ratio)>.001){ratio=next;renderer.setPixelRatio(ratio)}
    }
    function request(){
      clearTimeout(idle);
      if(!frame&&!document.hidden)frame=requestAnimationFrame(render);
    }
    function render(now){
      frame=0;
      if(!district||loading||document.hidden)return;
      const elapsed=previous?max(0,(now-previous)/1000):0;
      const moving=!!(flight||pointers.size||visit.moving);
      const dt=clamp(elapsed,1/180,moving&&!lastActive?1/60:.18);
      // Count a missed vsync as load, but exclude idle, loading and hidden time.
      if(previous&&lastActive&&moving&&elapsed>0){
        budget.step(min(elapsed*1000,220));
        frameMs=frameMs?mix(frameMs,elapsed*1000,.16):elapsed*1000;
      }
      previous=now;lastActive=moving;
      if(!visit.paused&&(!reduce.matches||moving))clock+=min(.25,elapsed);
      if(moving)sharpAt=now+300;
      const settling=!moving&&ratio<maxRatio-.001&&now<sharpAt;
      resolution(moving||settling?budget.scale:1);
      let blend=visit.active?1:0;
      if(flight){
        const f=flight;
        // Bound camera travel across a stalled frame. Tab switches freeze the shot.
        if(f.started)f.elapsed+=min(elapsed,frameMs>240?.245:.095)*1000;
        else {f.started=true;f.elapsed=0}
        const elapsedPart=clamp(f.elapsed/f.ms);
        // Borrow a little time from the broad, distant arc for the last
        // steps of the approach. Endpoint speeds still ease to zero.
        const t=f.cinematic?elapsedPart+.36*(elapsedPart-.34)*elapsedPart*(1-elapsedPart):elapsedPart;
        // A longer cruise distributes the downhill pitch over the whole shot.
        // Cross-fade the camera poses while the descent still has momentum.
        // No cut or second ease-in at the gate. Keep the flock on the
        // original clock, clearing the near plane before the low pass.
        const pass=f.cinematic?clamp(t/(city==='xiangyang'?.92:.85)):t;
        const u=f.cinematic?mix(smooth(pass),pass*pass*(3-2*pass),.84):smooth(t);
        if(f.cinematic){
          const tail=city==='xiangyang'?.59:.54;
          blend=smooth(clamp((t-tail)/(1-tail)));
          birds(pass<.94?pass:null,district);
          card.style.opacity=String(smooth(clamp(pass/.083))*(1-smooth(clamp((pass-.48)/.25))));
          card.style.transform='translateY('+((1-u)*9)+'px)';
        }
        if(f.into)blend=u;
        else{position=mix(f.from,goal,u);turn=mix(f.spin,f.toSpin,u);label()}
        if(t===1){const change=f.walkNext;finish();if(change)blend=0}
      }else if(visit.active)visit.advance(dt);
      paint(dt,blend);
      if(!stats.hidden)report();
      if(flight||visit.moving||pointers.size)request();
      else if(settling)idle=setTimeout(request,max(1,sharpAt-now));
      else if(lastActive||!reduce.matches&&!visit.paused)idle=setTimeout(request,lastActive?55:frameMs>240?700:visit.active?86:180);
    }
    function finish(){
      if(!flight)return;
      card.hidden=true;birds(null);
      const toWalk=flight.walkNext;
      if(!flight.into){position=goal;turn=flight.toSpin;label()}
      flight=null;skip.hidden=true;document.body.classList.remove('airborne');if(toWalk)enter();request();
    }
    function fly(ms,into=false){
      flight={into,ms,from:position,spin:turn,toSpin:0,cinematic:!into};
      if(!into){
        caption(city==='xiangyang',trial);
        card.style.opacity='0';card.hidden=false;
      }
      if(reduce.matches)return finish();
      skip.hidden=false;document.body.classList.add('airborne');request();
    }
    function enter(){
      if(visit.active||loading||!district)return;
      finish();document.body.classList.remove('clean');
      stats.hidden=true;$('#stats').setAttribute('aria-expanded',false);
      if(position<.69){
        // First fly down to the open approach. The walker waits at the gate.
        goal=.72;
        move(.72,true,0);
        const f=flight;
        if(!f){enter();return}
        f.walkNext=true;skip.hidden=false;document.body.classList.add('airborne');
      }else{visit.begin(district);fly(clamp(820+hypot(eye.x-district.p.x-.33,eye.y-3.83,eye.z-district.p.y-map.me.z)*190,950,2200),true)}
    }
    function leave(){
      if(!visit.active)return;
      finish();visit.end();position=goal=.72;turn=0;label();request();
    }
    function move(to,animate=false,spin=turn){
      if(flight){flight=null;skip.hidden=true;card.hidden=true;birds(null);document.body.classList.remove("airborne")}
      goal=clamp(to);
      if(animate&&!reduce.matches){
        flight={start:0,ms:550+Math.abs(position-goal)*1950,from:position,spin:turn,toSpin:spin};
      }else{position=goal;turn=spin}
      label();request();
    }
    function arrival(){
      if(!district||loading||visit.active)return;
      document.body.classList.remove('clean');
      stats.hidden=true;$('#stats').setAttribute('aria-expanded',false);
      goal=.72;position=.035;turn=city==='xiangyang'?.137:-.145;
      // Stage the player and street traffic before the first visible
      // frame so nobody materializes mid-bridge.
      visit.begin(district);
      label();fly(city==='xiangyang'?6480:7400);
    }
    $('#again').onclick=arrival;
    async function choose(id,opening=false){
      if(id===city||loading)return;
      loading=true;finish();
      const fresh=!towns.sites.find(s=>s.id===id).ready;
      if(fresh){
        document.body.classList.add('preparing');
        notice.hidden=false;
        notice.textContent=id==='xiangyang'?'Xiangyang · The river gate':'Luoyang · The imperial avenue';
        await new Promise(r=>requestAnimationFrame(r));
      }
      const next=towns.sites.find(s=>s.id===id);
      if(!next.ready){

        let then=performance.now();
        for(const step of towns.raise(next)){
          if(performance.now()-then>20){
            await new Promise(r=>requestAnimationFrame(r));then=performance.now();
          }
        }
      }
      city=id;district=towns.who=next;towns.dress(trial);
      if(id==='xiangyang')document.body.classList.add('han');else document.body.classList.remove('han');
      if(fresh){
        next.ranges=countryside(next);
        // Prime the skyline, fog, figure and roof shaders under the paper cover.
        const keep=position;position=.72;turn=0;
        birds(0,next);paint(0);birds(null);position=keep;
        await new Promise(r=>requestAnimationFrame(r));
      }
      previous=turn=frameMs=0;budget=W.motionBudget();notice.hidden=true;loading=false;
      for(const b of all('[data-town]'))b.setAttribute('aria-pressed',b.dataset.town===id);
      if(opening||Math.abs(position-.72)<.01)arrival();
      else move(position);
      paint(0,flight?.cinematic?0:visit.active?1:0);document.body.classList.remove('preparing');
    }
    function changeSeason(){
      trial.s.turn=(trial.s.turn+1)%4;
      $('#season').textContent=names[trial.s.turn];towns.dress(trial);visit.dressGates();request();
    }
    $('#season').onclick=changeSeason;
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&flight){e.preventDefault();e.stopPropagation();skipFlight()}
    },true);
    $('#enter').onclick=enter;
    const skipFlight=()=>{const finishBoth=flight?.walkNext;finish();if(finishBoth)finish()};
    skip.onclick=skipFlight;
    for(const b of all('[data-town]'))b.onclick=()=>choose(b.dataset.town);
    for(const b of all('[data-view]'))b.onclick=()=>move(+b.dataset.view,true,0);
    slider.oninput=()=>move(+slider.value/1000);
    $('#stats').onclick=()=>{stats.hidden=!stats.hidden;$('#stats').setAttribute('aria-expanded',!stats.hidden);report()};
    function toggle(){document.body.classList.toggle('clean')}
    $('#hide').onclick=()=>{toggle();canvas.focus()};
    let before,origin,tapped;
    function separation(){const [a,b]=pointers.values();return hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
    canvas.onpointerdown=e=>{
      if(loading)return;
      if(flight){skipFlight();return}
      if(visit.active)return visit.down(e);
      canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
      tapped=pointers.size===1;origin=e;
      if(pointers.size===2)before=separation();
    };
    canvas.onpointermove=e=>{
      if(visit.active)return visit.drag(e);
      const old=pointers.get(e.pointerId);if(!old)return;pointers.set(e.pointerId,e);
      if(hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>5)tapped=false;
      if(pointers.size===1&&!tapped){
        turn=clamp(turn-(e.clientX-old.clientX)*.004,-.73,.73);
        move(position+(old.clientY-e.clientY)/canvas.clientHeight*.92);
      }else if(pointers.size===2){
        const d=separation();if(d>5&&before>5)move(position+Math.log(d/before)*.45);before=d;
      }
    };
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      if(visit.active)return visit.up(e);
      if(!pointers.delete(e.pointerId))return;
      if(!pointers.size)request();if(tapped&&e.type==='pointerup')toggle();tapped=false;
    };
    canvas.addEventListener('wheel',e=>{
      if(loading||flight?.cinematic)return;
      if(visit.active)return visit.wheel(e);
      e.preventDefault();move(goal-clamp(e.deltaY*(e.deltaMode?16:1)*.00092,-.17,.17),true);
    },{passive:false});
    canvas.onkeydown=e=>{
      if(visit.active||loading||flight?.cinematic)return;
      if(e.key==='Escape')toggle();
      if(['ArrowUp','ArrowDown','+','-'].includes(e.key))move(goal+(['+','ArrowUp'].includes(e.key)?.1:-.1),true);
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        turn=clamp(turn+(e.key==='ArrowLeft'?-.09:.09),-.73,.73);request();
      }
    };
    window.addEventListener('resize',size);
    document.addEventListener('visibilitychange',()=>{previous=0;visit.release();if(!document.hidden)request()});
    canvas.addEventListener('webglcontextrestored',request);
    size();await choose('xiangyang',true);
  }catch(e){
    console.error(e);document.body.classList.remove('preparing');notice.hidden=false;notice.textContent='The 3D view could not start. Open in a browser with WebGL enabled. '+e.message;
  }
})(window.WARFARE,window.THREE);
